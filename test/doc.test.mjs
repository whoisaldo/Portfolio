// Doc's clinic: a way in from the pavement and room to walk round the chair,
// the wall before it opened and nothing left in the gap, and cheap enough.
import assert from "node:assert/strict";
import test from "node:test";
import { KINDS, docHouse } from "../src/world/inside/doc-house.js";
import { docFigure } from "../src/world/inside/doc-figure.js";
import { CUTS, SHEET } from "../src/world/inside/doc-paint.js";
import { LETTERS } from "../src/world/inside/doc-letters.js";
import { DOC, DOC_SOLIDS, GAP, HOUSE, ROOM, SPOT, inClinic, nearIt, place, seenFrom } from "../src/world/inside/doc-places.js";
import { GAPS, open, opened } from "../src/world/inside/openings.js";
import { BODIES, FACES, standIn } from "../src/world/stand-in.js";
import { stopOf } from "../src/braindance/roam/people.js";

const built = (making) => { for (;;) { const { value, done } = making.next(); if (done) return value; } };
const [house, doc] = [built(docHouse()), built(docFigure())];

test("nothing of it is broken, or out on the road, or too much", () => {
  const p = house.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    assert.ok([x, y, z].every(Number.isFinite));
    assert.ok(z < -9.6 && z > -21 && y > -0.2 && y < 14, `${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`);
  }
  assert.ok(p.count / 3 < 14_000 && doc.index.count / 3 < 22_000, `${p.count / 3} and ${doc.index.count / 3} triangles`);
  assert.ok(new Set(house.attributes.aKind.array).size >= KINDS.length - 1);
  for (const [shape, g] of [[FACES, house], [BODIES, doc]]) assert.deepEqual(Object.keys(standIn(shape).attributes).sort(), Object.keys(g.attributes).sort());
});

test("somebody can walk in from the pavement and round the chair to him", () => {
  const free = ([x, z]) => !DOC_SOLIDS.some(({ min, max }) => x > min[0] - 0.3 && x < max[0] + 0.3 && z > min[2] - 0.3 && z < max[2] + 0.3);
  // (A flood over the room in steps of 15 cm, from outside the door.)
  const seen = new Set();
  const [sx, sz] = [SPOT[0] - 1, SPOT[2] + 2];
  const next = [[0, 0]];
  while (next.length) {
    const [i, j] = next.pop();
    const at = [sx + i * 0.15, sz + j * 0.15];
    if (seen.has(`${i},${j}`) || Math.abs(i) > 60 || j > 10 || j < -80 || !free(at)) continue;
    seen.add(`${i},${j}`);
    next.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  const reached = (p) => { const [x, , z] = place(p); return [...seen].some((k) => { const [i, j] = k.split(",").map(Number); return Math.hypot(sx + i * 0.15 - x, sz + j * 0.15 - z) < 0.25; }); };
  assert.ok(reached([-0.5, 0, -1.2]), "in at the door");
  assert.ok(reached([DOC.at[0] + 0.1, 0, DOC.at[2] + 0.75]), "before him");
  assert.ok(reached([-2.6, 0, -3.4]), "the far side of the chair");
  assert.ok(reached([0.7, 0, -6.3]), "at the bench, by the spine");
  assert.ok(!reached([4, 0, -4]), "not through the wall");
  assert.ok(ROOM.x1 - ROOM.x0 > 6 && HOUSE.deep > -ROOM.back);
});

test("the yard's wall ends at the clinic, and what stood in its door is gone", () => {
  const wall = [[340, 0, -12.55], [384, 0.9, -12.25], [384, 0, -12.55], [384, 2.7, -12.29], [368.1, 9.1, -11.9], [365.42, 1.35, -12.12], [384, 1.53, -12.4], [340, 2.04, -12.4], [365, 7, -6.7]];
  const to = {};
  assert.equal(open("santo", wall.length, (i) => wall[i], (i, p) => { to[i] = p; }), 5);
  assert.deepEqual([to[1], to[2], to[6]].map((p) => p[0]), [GAP[0], GAP[0], GAP[0]]);
  assert.ok(to[4][1] < -1 && to[5][1] < -1);
  assert.equal(open("corpo", wall.length, (i) => wall[i], () => {}), 0);
  const [box, other] = opened([{ min: [340, 0, -12.55], max: [384, 2.1, -12.25] }, { min: [0, 0, 0], max: [9, 9, 9] }]);
  assert.equal(box.max[0], GAPS[0].gap[0]);
  assert.equal(other.max[0], 9);
});

test("he is on the map, seen from the road, and nobody of the city's stands in his door", () => {
  const stop = stopOf("doc");
  assert.ok(Math.abs(stop.at[0] - SPOT[0]) < 1 && seenFrom(...stop.drop) && nearIt(...stop.at));
  assert.ok(inClinic(SPOT[0], SPOT[2] + 1) && !inClinic(SPOT[0], -6));
  for (const [name, [x, y, w, h]] of Object.entries(CUTS)) assert.ok(x >= 0 && y >= 0 && x + w <= SHEET && y + h <= SHEET, name);
  for (const [name, [wide, line]] of Object.entries(LETTERS)) assert.ok(wide > 40 && /^M/.test(line) && !/NaN/.test(line), name);
});
