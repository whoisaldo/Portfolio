import test from "node:test";
import assert from "node:assert/strict";
import { CLASS, KINDS, MOUTH, academyModel } from "../src/world/academy-model.js";
import { CUTS, SHEET } from "../src/world/academy-paint.js";
import { ACADEMY, ACADEMY_SOLIDS, CARS, GATES, MASTS, PEOPLE, PILLARS, STEPS, place, seenFrom } from "../src/world/academy-places.js";
import { KINDS as WORN, STUDENTS, WHO, studentsModel } from "../src/world/students-model.js";
import { ROUND, studentsAt } from "../src/world/students.js";

const all = (steps) => {
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
};
const inside = (x, z, { min, max }, by = 0) => x > min[0] - by && x < max[0] + by && z > min[2] - by && z < max[2] + by;
const front = all(academyModel());
const people = all(studentsModel());

test("Arasaka Academy, its gates and its street are whole, on the ground, and inside what walkers and wheels go round", () => {
  const { position, normal, aKind, aAt } = front.attributes;
  for (const v of [...position.array, ...normal.array, ...aAt.array]) assert.ok(Number.isFinite(v));
  for (const k of aKind.array) assert.ok(k >= 0 && k < KINDS.length);
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    assert.ok(y > -0.02 && y < 24);
    // (What is behind the front's own wall is inside the block.)
    if (y < 1.7 && z < ACADEMY[2] - 1.3) assert.ok(ACADEMY_SOLIDS.some((s) => inside(x, z, s, 0.2)), `${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`);
  }
});

test("both are within what the section may draw", () => {
  assert.ok(front.attributes.position.count / 3 + people.index.count / 3 < 45000);
});

test("the lanes, the way along the pavement and the way under the gates are open", () => {
  for (const { min, max } of ACADEMY_SOLIDS) {
    for (const z of [-323.25, -327.75, -332.25]) assert.ok(max[2] < z - 1.1 || min[2] > z + 1.1, `something stands in the lane at ${z}`);
  }
  for (let x = 180; x < 360; x += 0.5) {
    // A walker's width somewhere between the front and the kerb.
    let free = false;
    for (let z = -321; z <= -316.3; z += 0.1) free ||= ACADEMY_SOLIDS.every((s) => !inside(x, z, s, 0.3));
    assert.ok(free, `nobody could pass at ${x}`);
  }
  const { position } = front.attributes;
  for (let i = 0; i < position.count; i++) {
    const [y, z] = [position.getY(i), position.getZ(i)];
    if (y > 0.1 && y < 7.6 && z < -322 && z > -336) assert.ok(Math.abs(z + 330) < 0.5, `${position.getX(i)}, ${y}, ${z} hangs low over the road`);
  }
});

test("it is not drawn from the avenue, and is from its own street", () => {
  for (const [x, z] of [[0, -330], [1.85, -152], [40, -330], [62, -181], [0, -490]]) assert.ok(!seenFrom(x, z), `${x}, ${z}`);
  for (const [x, z] of [[120, -326], [200, -326], [330, -334], [229, -319]]) assert.ok(seenFrom(x, z), `${x}, ${z}`);
});

test("every name on the street is on the sheet, and nothing on it lies over anything else", () => {
  for (const name of [...MASTS.flatMap(([, ...n]) => n), ...PILLARS.map(([, n]) => n), "ACADEMY"]) assert.ok(CUTS[name.toLowerCase()], name);
  const cuts = Object.values(CUTS);
  cuts.forEach(([x, y, w, h], i) => {
    assert.ok(x >= 0 && y >= 0 && x + w <= SHEET && y + h <= SHEET);
    for (const [a, b, c, d] of cuts.slice(i + 1)) assert.ok(x + w <= a || a + c <= x || y + h <= b || b + d <= y);
  });
  assert.ok(MOUTH[3] < CLASS[2] && GATES[0] < ACADEMY[0] && GATES[1] > ACADEMY[0] && CARS.length > 2);
});

test("five students and two of Arasaka's guards are whole, on their feet, apart, and move without a jump", () => {
  assert.deepEqual(Object.keys(PEOPLE), WHO);
  assert.equal(STUDENTS.length, 5);
  const { position, normal, aPart, aKind } = people.attributes;
  for (const v of [...position.array, ...normal.array]) assert.ok(Number.isFinite(v));
  for (const k of aKind.array) assert.ok(k >= 0 && k < WORN.length);
  const low = WHO.map(() => Infinity);
  for (let i = 0; i < position.count; i++) low[Math.floor(aPart.getX(i) / 5)] = Math.min(low[Math.floor(aPart.getX(i) / 5)], position.getY(i));
  WHO.forEach((who, i) => who !== "wreath" && assert.ok(Math.abs(low[i]) < 0.03, `${who} is ${low[i]} off the ground`));
  const at = WHO.map((who) => place(...PEOPLE[who]));
  at.forEach(([x, , z], i) => at.slice(i + 1).forEach(([a, , b]) => assert.ok(Math.hypot(a - x, b - z) > 0.8)));
  for (const who of ["bag", "tablet", "talker", "folded", "guard"]) assert.ok(Math.abs(PEOPLE[who][0]) < STEPS.half);
  let before = studentsAt(0).turns;
  for (let t = 1 / 60; t < ROUND * 2; t += 1 / 60) {
    const now = studentsAt(t).turns;
    for (const [who, limbs] of Object.entries(now)) for (const [l, turn] of Object.entries(limbs)) turn.forEach((v, i) => assert.ok(Math.abs(v - before[who][l][i]) < 0.06, `${who}'s ${l} at ${t.toFixed(2)}`));
    before = now;
  }
});
