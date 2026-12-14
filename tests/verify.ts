import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { genres, sample } from "../fixtures/index.ts";
import { dispatch, start, solve } from "../domain/game.ts";
import { generate, signature } from "../domain/campaign.ts";
import { Store } from "../server/store.ts";

const store = new Store(
  mkdtempSync(join(tmpdir(), "stillworld-verification-")),
);
try {
  for (const g of genres) {
    const a = sample(g),
      proof = await store.validate(a);
    assert.ok(proof.ok, JSON.stringify(proof.errors));
    console.log(a.title, proof.states, "states", proof.trace.length, "steps");
    const count = Number(process.env.CAMPAIGNS_PER_GENRE ?? 50);
    const paths = new Set(),
      origins = new Set(),
      puzzles = new Set();
    let states = 0;
    for (let i = 0; i < count; i++) {
      const b = generate(g, "qa-" + i),
        solution = solve(b);
      assert.ok(solution.ok);
      states += solution.states;
      paths.add(signature(b));
      origins.add(b.startSceneId);
      puzzles.add(b.clues.find((c) => c.id === "cipher")!.text);
      let s = start(b);
      for (const x of solution.trace) {
        const r = dispatch(b, s, x);
        assert.ok(r.ok);
        s = r.state;
      }
      assert.equal(s.ended, "end");
      assert.equal(s.completedObjectives.length, 3);
    }
    assert.ok(
      paths.size >= count * 0.9 &&
        origins.size === 2 &&
        puzzles.size >= count * 0.9,
    );
    console.log(
      g,
      count,
      "solved campaigns,",
      paths.size,
      "unique routes,",
      puzzles.size,
      "unique ciphers,",
      states,
      "reachable states",
    );
  }
} finally {
  store.db.close();
}
