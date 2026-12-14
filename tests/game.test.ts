import test from "node:test";
import assert from "node:assert/strict";
import { sample, genres } from "../fixtures/index.ts";
import { check, dispatch, restore, solve, start } from "../domain/game.ts";
import { generate, newWorld, signature } from "../domain/campaign.ts";
import { fromBox } from "../domain/compile.ts";
import type { Adventure } from "../domain/schema.ts";

for (const g of genres) {
  test(g + " • solve, replay and restore each authored story", () => {
    const a = sample(g),
      proof = solve(a);
    assert.ok(proof.ok);
    let s = start(a);
    for (const x of proof.trace) {
      const before = JSON.stringify(s);
      const r = dispatch(a, s, x);
      assert.equal(JSON.stringify(s), before);
      assert.ok(r.ok);
      s = r.state;
      assert.deepEqual(restore(a, JSON.parse(JSON.stringify(s))), s);
    }
    assert.ok(s.ended);
    assert.equal(s.completedObjectives.length, 3);
    assert.equal(dispatch(a, s, proof.trace[0]).ok, false);
    assert.equal(restore({ ...a, version: 2 }, s), null);
    assert.equal(restore(a, { ...s, inventory: ["pass", "pass"] }), null);
  });
  test(g + " • stable seed, fresh cases and distinct routes", () => {
    assert.deepEqual(generate(g, "test-42"), generate(g, "test-42"));
    const history: Adventure[] = [];
    for (let i = 0; i < 8; i++) {
      const a = newWorld(g, history),
        last = history[0];
      if (last) {
        assert.notEqual(a.id, last.id);
        assert.notEqual(a.premise, last.premise);
        assert.notEqual(signature(a), signature(last));
        assert.notEqual(a.items[0].name, last.items[0].name);
      }
      history.unshift(a);
    }
  });
}
test("wrong object, hidden hotspot, wrong room and repeated take have no effects", () => {
  const a = sample("fantasy"),
    s = start(a);
  const item = dispatch(a, s, { eventId: "ev-key-take" }).state;
  assert.deepEqual(item.inventory, ["pass"]);
  for (const action of [
    { eventId: "ev-key-take" },
    { eventId: "ev-lock-use", itemId: "pass" },
    { eventId: "ev-source-inspect", itemId: "pass" },
  ]) {
    const r = dispatch(a, item, action);
    assert.ok(!r.ok);
    assert.equal(r.state, item);
  }
  const vault = dispatch(a, item, { eventId: "ev-onward-move" }).state;
  assert.equal(
    dispatch(a, vault, { eventId: "ev-lock-use", itemId: "token" }).state,
    vault,
  );
  assert.equal(dispatch(a, vault, { eventId: "ev-cache-take" }).state, vault);
  a.hotspots.find((h) => h.id === "lock")!.visibilityConditions = [
    { op: "flagEquals", id: "opened" },
  ];
  assert.equal(
    dispatch(a, vault, { eventId: "ev-lock-use", itemId: "pass" }).state,
    vault,
  );
});
test("proof rejects an optional trap even when a solution exists", () => {
  const a = sample("fantasy");
  const e = a.events.find((e) => e.id === "ev-detail-inspect")!;
  e.conditions = [{ op: "hasItem", id: "pass" }];
  e.effects.push({ op: "removeItem", id: "pass" });
  assert.equal(solve(a).errors[0].code, "SOFTLOCK");
});
test("unreachable endings and exhausted search cannot pass", () => {
  const a = sample("comedy");
  assert.equal(solve(a, start(a), 3).errors[0].code, "INCONCLUSIVE");
  a.events
    .find((e) => e.id === "ev-key-take")!
    .conditions.push({ op: "hasItem", id: "pass" });
  assert.equal(solve(a).errors[0].code, "UNREACHABLE");
});
test("reject inconsistent references, unconfirmed art and invalid geometry", () => {
  const a = sample("horror");
  assert.deepEqual(fromBox([100, 300, 700, 600]), [0.3, 0.1, 0.6, 0.7]);
  assert.throws(() => fromBox([400, 500, 700, 400]));
  a.hotspots[0].confirmed = false;
  assert.equal(check(a, true)[0].code, "REVIEW");
  a.hotspots[0].assetId = a.assets[1].id;
  assert.ok(check(a).length);
  a.hotspots[0].region.rect = [0, 0, 1.1, 0.5];
  assert.equal(check(a)[0].code, "SCHEMA");
});
