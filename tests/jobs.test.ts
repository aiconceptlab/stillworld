import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import { Plan, rooms } from "../domain/compile.ts";
import { JobInput } from "../domain/schema.ts";
import { fixturePlan, sample } from "../fixtures/index.ts";
import { Store } from "../server/store.ts";
import { createJob, Runner, reserve } from "../server/worker.ts";
import {
  Mapping,
  Review,
  Problem,
  download,
  type Providers,
} from "../server/providers.ts";

const store = new Store(mkdtempSync(join(tmpdir(), "stillworld-test-")));
after(() => store.db.close());
const cfg = {
  configured: true,
  image: 0.1,
  gemini: 0.03,
  estimate: 0.45,
  model: "text",
  draw: "draw",
  edit: "edit",
};
const input = (budgetUsd = 1) =>
  JobInput.parse({
    genre: "fantasy",
    mode: "live",
    budgetUsd,
    idempotencyKey: crypto.randomUUID(),
    difficulty: "standard",
    confirm: true,
  });
function mock(): Providers {
  let images = 0,
    ground = 0;
  const a = sample("fantasy");
  return {
    async structured(prompt, schema, img) {
      if (schema === Plan) return fixturePlan("fantasy");
      if (schema === Review)
        return { safe: true, consistent: true, reason: "approved" };
      assert.equal(schema, Mapping);
      assert.ok(img);
      return {
        objects: rooms[ground++].map((k) => {
          const [x, y, r, b] = a.hotspots.find((h) => h.id === k)!.region.rect;
          return {
            id: k,
            visible: true,
            confidence: 0.9,
            description: k,
            box_2d: [y, x, b, r].map((x) => x * 1000),
          };
        }),
      };
    },
    async submit(model, prompt, img) {
      assert.equal(!!img, images > 0);
      return "request-" + images++;
    },
    async result(model, id) {
      return store.bytes(a.assets[Number(id.at(-1))]);
    },
    async cancel() {},
  };
}
test("simulated providers to immutable edition, checksums and manual approvals", async () => {
  const j = createJob(input(), cfg),
    r = new Runner(store, cfg, mock());
  await r.run(j);
  assert.equal(j.status, "awaiting_review", j.error);
  assert.equal(j.calls.length, 8);
  assert.equal(j.reservedCost, 0.45);
  assert.ok(j.calls.every((c) => c.done));
  assert.equal(j.pending, undefined);
  assert.equal(store.get(j.input.idempotencyKey)?.id, j.id);
  const a = j.draft!;
  assert.equal(
    (await store.validate(a)).errors.filter((e) => e.code === "REVIEW").length,
    14,
  );
  a.hotspots.forEach((h) => (h.confirmed = true));
  j.proof = await store.validate(a);
  assert.ok(j.proof.ok);
  store.publish(j);
  assert.throws(() => store.publish(j));
  a.assets[0].hash = "0".repeat(64);
  assert.equal((await store.validate(a)).errors[0].code, "ASSET");
  assert.notEqual(store.library()[0].assets[0].hash, a.assets[0].hash);
});
test("rate limit, ambiguous timeout, malformed responses do not leak raw messages or auto retry", async () => {
  for (const [kind, uncertain] of [
    ["quota", false],
    ["timeout", true],
    ["shape", false],
    ["json", false],
  ] as const) {
    const j = createJob(input(), cfg);
    await new Runner(store, cfg, {
      ...mock(),
      async structured() {
        if (kind === "shape") return {};
        if (kind === "json") throw new Problem("Invalid structured response.");
        throw Object.assign(Error("sensitive raw data"), {
          status: kind === "quota" ? 429 : undefined,
        });
      },
    }).run(j);
    assert.equal(j.status, "failed");
    assert.equal(!!j.uncertain, uncertain);
    assert.doesNotMatch(j.error!, /sensitive/);
    assert.equal(j.calls.length, 1);
  }
});
test("resume an interrupted poll using the original art request", async () => {
  const j = createJob(input(), cfg),
    svc = mock(),
    result = svc.result;
  svc.result = async () => {
    throw Error("poll interrupted");
  };
  const r = new Runner(store, cfg, svc);
  await r.run(j);
  assert.equal(j.status, "failed");
  assert.equal(j.calls[j.pending!].request, "request-0");
  svc.result = result;
  const loaded = store.get(j.id)!;
  await r.run(loaded);
  assert.equal(loaded.status, "awaiting_review", loaded.error);
  assert.equal(loaded.calls.length, 8);
});
test("stop work after cancellation and do not spend beyond cap", async () => {
  const j = createJob(input(), cfg),
    svc = mock(),
    r = new Runner(store, cfg, svc);
  svc.structured = async () => {
    await r.cancel(j.id);
    return fixturePlan("fantasy");
  };
  await r.run(j);
  assert.equal(j.status, "cancelled");
  assert.equal(j.calls.length, 1);
  assert.throws(() => createJob(input(0.4), cfg));
  assert.throws(() => createJob(input(), { ...cfg, configured: false }));
  const capped = createJob(input(0.45), cfg);
  capped.stage = "Art 1";
  for (let i = 0; i < 4; i++) reserve(capped, true, "draw");
  assert.throws(() => reserve(capped, true, "draw"));
  assert.equal(capped.reservedCost, 0.4);
  const limit = createJob(input(1.5), cfg);
  limit.stage = "Art 2";
  for (let i = 0; i < 8; i++) reserve(limit, true, "edit");
  assert.throws(() => reserve(limit, true, "edit"));
});
test("art with missing objects cannot produce playable boxes", async () => {
  const svc = mock(),
    j = createJob(input(), cfg),
    ask = svc.structured;
  svc.structured = async (p, s, b) =>
    s === Mapping ? { objects: [] } : ask(p, s, b);
  await new Runner(store, cfg, svc).run(j);
  assert.equal(j.status, "failed");
  assert.equal(j.stage, "Compiling");
  assert.equal(j.draft, undefined);
});
test("interrupt during unknown submission is frozen on reboot", () => {
  const j = createJob(input(), cfg);
  j.status = "running";
  reserve(j, false, cfg.model);
  store.save(j);
  new Runner(store, cfg, mock()).recover();
  assert.equal(store.get(j.id)?.uncertain, true);
});
test("schemas serialise for provider and off-domain URLs are refused", async () => {
  for (const schema of [Plan, Mapping, Review])
    assert.equal(z.toJSONSchema(schema, { target: "draft-7" }).type, "object");
  for (const url of [
    "https://fal.media.test/img.png",
    "http://fal.media/img",
    "https://user@fal.media/img",
  ])
    await assert.rejects(download(url), /host/);
});
