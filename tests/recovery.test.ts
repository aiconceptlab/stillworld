import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { JobInput } from "../domain/schema.ts";
import { Store } from "../server/store.ts";
import { parseStructured, type Providers } from "../server/providers.ts";
import {
  createJob,
  Runner,
  reserve,
  remaining,
  enough,
} from "../server/worker.ts";
import { fixturePlan } from "../fixtures/index.ts";
const store = new Store(mkdtempSync(join(tmpdir(), "stillworld-recovery-")));
after(() => store.db.close());
const cfg = {
  configured: true,
  image: 0.1,
  gemini: 0.12,
  estimate: 0.9,
  model: "text",
  draw: "draw",
  edit: "edit",
};
const fresh = () =>
  createJob(
    JobInput.parse({
      genre: "horror",
      mode: "live",
      budgetUsd: 0.9,
      idempotencyKey: crypto.randomUUID(),
      difficulty: "standard",
      confirm: true,
    }),
    cfg,
  );
const unreachable = async (): Promise<never> => {
  throw new Error("unexpected remote call");
};
const mock: Providers = {
  structured: unreachable,
  submit: unreachable,
  result: unreachable,
  cancel: unreachable,
};
test("recover fenced structured records but never silently complete a partial story", () => {
  assert.deepEqual(
    parseStructured('\uFEFF```json\n{"ready":true}\n```', "STOP"),
    { ready: true },
  );
  assert.throws(
    () => parseStructured('{"ready":true}', "MAX_TOKENS"),
    /token limit/,
  );
  assert.throws(() => parseStructured('{"answer":'), /complete game record/);
  assert.throws(() => parseStructured("[]"));
  assert.throws(() => parseStructured("{}", "SAFETY"));
});
test("an incomplete plan cannot consume the rest of an insufficient budget", async () => {
  const j = fresh();
  let calls = 0;
  const r = new Runner(store, cfg, {
    ...mock,
    async structured() {
      calls++;
      return parseStructured('{"answer":');
    },
  });
  await r.run(j);
  assert.equal(j.status, "failed");
  assert.equal(j.reservedCost, 0.12);
  assert.equal(remaining(j), 0.9);
  assert.equal(enough(j), false);
  await r.run(j);
  assert.equal(calls, 1);
  assert.equal(j.reservedCost, 0.12);
});
test("no automatic repair when the remaining budget cannot complete the job", async () => {
  const j = fresh();
  let calls = 0;
  const r = new Runner(store, cfg, {
    ...mock,
    async structured() {
      return ++calls === 1
        ? fixturePlan("horror")
        : { safe: true, consistent: false, reason: "needs repair" };
    },
  });
  await r.run(j);
  assert.equal(calls, 2);
  assert.equal(j.status, "failed");
  assert.match(j.error!, /repair/);
});
test("local asset failure reuses the saved remote ID on resume", async () => {
  const j = fresh();
  j.plan = fixturePlan("horror");
  j.critique = { safe: true, consistent: true, reason: "ok" };
  j.stage = "Art 1";
  reserve(j, true, cfg.draw);
  j.calls[0].request = "still-available";
  let reads = 0,
    submits = 0;
  const r = new Runner(store, cfg, {
    ...mock,
    async result(m, id) {
      reads++;
      assert.equal(id, "still-available");
      return Buffer.from("not an image");
    },
    async submit() {
      submits++;
      return "other";
    },
  });
  await r.run(j);
  const loaded = store.get(j.id)!;
  assert.equal(loaded.pending, 0);
  await r.run(loaded);
  assert.equal(submits, 0);
  assert.equal(reads, 2);
  assert.equal(loaded.reservedCost, 0.1);
});
test("unknown charge status always blocks an automatic resubmission", async () => {
  const j = fresh();
  j.uncertain = true;
  const r = new Runner(store, cfg, mock);
  await r.run(j);
  assert.equal(j.calls.length, 0);
});
