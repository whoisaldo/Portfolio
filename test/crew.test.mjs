import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { HEADS, JOINTS, KINDS, PARTS, WHO, crewModel } from "../src/world/crew-model.js";
import { ROUND, createCrew, crewAt } from "../src/world/crew.js";
import { CORNER, CREW_SOLIDS, STANDS } from "../src/world/crew-places.js";
import { JACKED_SOLIDS } from "../src/world/jacked.js";

test("the five are whole: every point finite, every face painted and jointed, their feet on the ground", () => {
  const { position, normal, aKind, aPart } = crewModel().attributes;
  for (const v of [...position.array, ...normal.array]) assert.ok(Number.isFinite(v));
  for (const k of aKind.array) assert.ok(k >= 0 && k < KINDS.length);
  const low = new Array(WHO.length).fill(Infinity);
  const high = new Array(WHO.length).fill(-Infinity);
  for (let i = 0; i < position.count; i++) {
    const who = Math.floor(aPart.getX(i) / 5);
    low[who] = Math.min(low[who], position.getY(i));
    high[who] = Math.max(high[who], position.getY(i));
  }
  low.forEach((y, i) => assert.ok(Math.abs(y) < 0.03, `${WHO[i]} stands at ${y}`));
  const tall = Object.fromEntries(WHO.map((who, i) => [who, HEADS[who][1] + 0.24]));
  assert.ok(tall.maine > tall.dorio && tall.dorio > tall.kiwi && tall.rebecca - 0.46 < 1.4, "Maine the tallest, Rebecca the smallest");
  assert.ok(high.every((y) => y < 2.6));
  assert.equal(PARTS.length, WHO.length * 5);
  for (const who of WHO) assert.deepEqual(Object.keys(JOINTS[who]), ["torso", "head", "right", "left"]);
});

test("their loop has no jump in it, not even where it begins again", () => {
  let before = crewAt(0).turns;
  for (let t = 1 / 60; t < ROUND * 2; t += 1 / 60) {
    const now = crewAt(t).turns;
    for (const [name, turn] of Object.entries(now)) turn.forEach((v, i) => assert.ok(Math.abs(v - before[name][i]) < 0.04, `${name} at ${t.toFixed(2)}`));
    before = now;
  }
});

test("they stand apart, clear of the bar's wall and off the kerb, inside what the walkers go round", () => {
  const [{ min, max }] = CREW_SOLIDS;
  const at = WHO.map((who) => [CORNER.at[0] + STANDS[who][1], CORNER.at[2] - STANDS[who][0]]);
  at.forEach(([x, z], i) => {
    assert.ok(x > min[0] + 0.3 && x < max[0] && z > min[2] && z < max[2], WHO[i]);
    for (const s of JACKED_SOLIDS) assert.ok(x < s.min[0] || x > s.max[0] || z < s.min[2] || z > s.max[2], WHO[i]);
    at.slice(i + 1).forEach(([a, b]) => assert.ok(Math.hypot(a - x, b - z) > 0.75));
  });
  assert.ok(max[0] < -11.4, "a walker still gets by, before the posts");
});

test("they are drawn only from where they can be known", () => {
  const shared = { uCam: { value: new THREE.Vector3(1.85, 1.6, -180) }, uTime: { value: 4 } };
  const crew = createCrew(new THREE.Scene(), shared);
  crew.update();
  assert.equal(crew.group.visible, true);
  shared.uCam.value.set(460, 2, -200);
  crew.update();
  assert.equal(crew.group.visible, false);
});
