// The works street (src/world/works.js): its pieces are whole, stand on the
// ground, leave the road and the pavements open, and are inside what walkers
// and wheels go round.
import assert from "node:assert/strict";
import test from "node:test";
import { INKS, KINDS, worksModel } from "../src/world/works-model.js";
import { BRIDGES, CLEAR, LEGS, WORKS_SOLIDS } from "../src/world/works-places.js";
import { seenFrom } from "../src/world/works.js";

const model = worksModel();
const { position, normal, aInk } = model.attributes;

test("every corner is a number, in a paint and a kind there is", () => {
  for (const v of position.array) assert.ok(Number.isFinite(v));
  for (let i = 0; i < aInk.count; i++) {
    assert.ok(aInk.getX(i) < Object.keys(INKS).length && aInk.getY(i) < KINDS.length);
    assert.ok(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) > 0.9, `no normal at ${i}`);
  }
});

test("it keeps to its budget", () => {
  assert.ok(model.index.count / 3 < 45_000, `${model.index.count / 3} triangles`);
});

test("nothing hangs in the road under the bridges, and the kerb lanes are open", () => {
  let low = Infinity;
  for (let i = 0; i < position.count; i++) {
    const [y, z] = [position.getY(i), position.getZ(i)];
    if (z > -6 && z < 8) low = Math.min(low, y);
  }
  assert.ok(low > 7, `something hangs at ${low}`);
  for (const { min, max } of WORKS_SOLIDS) assert.ok(max[2] < -6 || min[2] > 8);
  assert.ok(LEGS.north < -10.1 && LEGS.south > 11.2 && CLEAR > 7.3 && BRIDGES.length === 3);
});

test("the avenue, where the film flies, never draws it, and its own street always does", () => {
  for (const [x, z] of [[0, -190], [0, 1], [12, -40], [40, 5], [95, -192]]) assert.ok(!seenFrom(x, z), `${x}, ${z}`);
  for (const x of [120, 200, 300, 440]) assert.ok(seenFrom(x, 2));
});
