import test from "node:test";
import assert from "node:assert/strict";
import { JOINTS, KINDS, P, PART_COUNT, heroesModel } from "../src/world/heroes-model.js";
import { poseAt } from "../src/world/heroes.js";
import { createRiders } from "../src/world/heroes-car.js";

test("the two on the roof are whole: every point finite, every face painted and jointed", () => {
  const g = heroesModel();
  const { position, normal, aKind, aPart, aFold } = g.attributes;
  for (const v of [...position.array, ...normal.array, ...aFold.array]) assert.ok(Number.isFinite(v));
  for (const k of aKind.array) assert.ok(k >= 0 && k < KINDS.length);
  for (const p of aPart.array) assert.ok(p >= 0 && p < PART_COUNT);
  assert.ok(g.index.count / 3 < 60000);
});

test("a joint comes after the one it hangs from, so one pass poses them all", () => {
  const seen = new Set();
  for (const [name, [at, from]] of Object.entries(JOINTS)) {
    assert.ok(name in P);
    assert.equal(at.length, 3);
    assert.ok(from === null || seen.has(from), name);
    seen.add(name);
  }
  assert.equal(seen.size, PART_COUNT);
});

test("their loop has no jump in it, not even where it begins again", () => {
  let before = poseAt(0);
  for (let t = 1 / 60; t < 47; t += 1 / 60) {
    const now = poseAt(t);
    for (const [name, turn] of Object.entries(now.turns)) {
      turn.forEach((v, i) => assert.ok(Math.abs(v - before.turns[name][i]) < 0.04, `${name} at ${t.toFixed(2)}`));
    }
    before = now;
  }
  assert.ok(poseAt(9).turns.headL[1] < -0.7, "she looks round at him");
  assert.ok(poseAt(10).turns.headD[1] > 0.6, "and he at her");
});

test("in the car they are thrown to the outside of a turn, and gone when nobody drives", () => {
  const riders = createRiders();
  const car = { heading: 0, v: 20 };
  for (let i = 0; i < 60; i++) {
    car.heading += 1 / 60;
    riders.frame(1 / 60, car);
  }
  const v = riders.uniform.value;
  assert.equal(v.x, 1);
  assert.ok(v.y < -0.04 && v.z < -0.02, "a left turn throws them right");
  assert.ok(v.w > 0.3, "and he turns the wheel into it");
  riders.frame(1 / 60, null);
  assert.deepEqual(v.toArray(), [0, 0, 0, 0]);
});
