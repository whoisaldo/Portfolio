// Kang Tao's tower at the end of the boulevard: over the block it hides, off
// the road, its name spelled right, and cheap enough.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { K, KINDS, kangTaoModel } from "../src/world/kang-tao-model.js";
import { LETTERS } from "../src/world/kang-tao-letters.js";
import { CUTS, SHEET } from "../src/world/kang-tao-paint.js";
import { DOOR, FOOT, KANG_TAO_SOLIDS, PALMS, PILLARS, POSTS, SIGN, SLAB, SPINE, TOWER, nearIt, place, seenFrom } from "../src/world/kang-tao-places.js";
import { guardsAt } from "../src/world/kang-tao-guards.js";
import { BODIES, FACES, standIn } from "../src/world/stand-in.js";
import { studentsModel } from "../src/world/students-model.js";
import { STOPS } from "../src/braindance/roam/people.js";

const KERB = 4.1; // metres out from the lots' line
const BOARDS = 1.96; // how far the block's own boards hang out

const built = () => {
  const making = kangTaoModel();
  let longest = 0;
  for (;;) {
    const from = performance.now();
    const { value, done } = making.next();
    longest = Math.max(longest, performance.now() - from);
    if (done) return { g: value, longest };
  }
};

test("it stands over the block behind it, and nothing low is in the road", () => {
  for (const w of [FOOT.w, DOOR.w]) assert.ok(w > BOARDS, "a board would come through");
  const { g } = built();
  const p = g.attributes.position;
  let top = 0;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    assert.ok([x, y, z].every(Number.isFinite));
    if (y < 4.8) assert.ok(TOWER[0] - x < KERB + 0.01, `${(TOWER[0] - x).toFixed(2)} out at ${y.toFixed(1)}`);
    assert.ok(Math.abs(z - TOWER[2]) < SLAB.outer[0] + 3);
    top = Math.max(top, y);
  }
  assert.equal(top, Math.max(...SLAB.tall));
  assert.ok(p.count / 3 < 16_000, `${p.count / 3} triangles`);
  // Each step of it is a few milliseconds of a frame (a slow machine's more).
  assert.ok(Math.min(...[0, 1, 2].map(() => built().longest)) < 60);
});

test("its name is on it, and every character of it is drawn", () => {
  const text = readFileSync(new URL("../src/world/kang-tao-paint.js", import.meta.url), "utf8");
  assert.match(text, /康陶 Kang Tao/);
  for (const [name, [wide, line]] of Object.entries(LETTERS)) {
    assert.ok(wide > 50 && /^M/.test(line) && !/NaN/.test(line), name);
  }
  for (const [name, [x, y, w, h]] of Object.entries(CUTS)) assert.ok(x >= 0 && y >= 0 && x + w <= SHEET[0] && y + h <= SHEET[1], name);
  const { g } = built();
  const words = Array.from(g.attributes.aKind.array).filter((k) => k === K.WORD).length;
  assert.ok(words >= 6 * 12, "the name, the line under it and both pillars");
  assert.equal(new Set(g.attributes.aKind.array).size, KINDS.length);
  assert.ok(SIGN.w > SPINE.w && SIGN.w > SLAB.inner[1]);
});

test("who and what stands before it is solid, apart, and clear of the door", () => {
  const inside = (x, z) => KANG_TAO_SOLIDS.some(({ min, max }) => x > min[0] && x < max[0] && z > min[2] && z < max[2]);
  const spots = [...PALMS, ...PILLARS, ...Object.values(POSTS)].map(([u, w]) => place(u, 0, w));
  for (const [x, , z] of spots) assert.ok(inside(x, z));
  for (let i = 0; i < spots.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(spots[i][0] - spots[j][0], spots[i][2] - spots[j][2]) > 0.9);
  const [dx, , dz] = place(0, 0, 3);
  assert.ok(!inside(dx, dz));
  for (let t = 0; t < 22; t += 0.5) for (const turns of Object.values(guardsAt(t))) for (const [a, b, c] of Object.values(turns)) assert.ok(Math.abs(a) < 0.6 && Math.abs(b) < 1.2 && Math.abs(c) < 0.2);
});

test("it is seen from down the boulevard and never from the avenue the film flies over", () => {
  for (let x = 130; x < 450; x += 20) assert.ok(seenFrom(x, -326));
  for (let z = -500; z < 100; z += 25) assert.ok(!seenFrom(0, z));
  assert.ok(nearIt(436, -330) && !nearIt(300, -326));
  const stop = STOPS.find((s) => s.id === "kangtao");
  assert.ok(stop && Math.hypot(stop.at[0] - TOWER[0], stop.at[1] - TOWER[2]) < 5);
});

test("a piece that is built later is stood in for by the same numbers a corner", () => {
  const last = (making) => { for (;;) { const { value, done } = making.next(); if (done) return value; } };
  for (const [sizes, real] of [[FACES, built().g], [BODIES, last(studentsModel())]]) {
    const g = standIn(sizes);
    const shape = (q) => Object.fromEntries(Object.entries(q.attributes).map(([n, a]) => [n, [a.itemSize, a.array.constructor.name, a.normalized]]));
    assert.deepEqual(shape(g), shape(real));
    assert.equal(g.index.count, 3);
  }
});
