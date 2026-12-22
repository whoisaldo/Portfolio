import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { ALL, HEADS, JOINTS, KINDS, MAELSTROM, PARTS, WHO, crewModel, dModel, faradayModel } from "../src/world/crew-model.js";
import { ROUND, createCrew, createFaraday, crewAt, dAt, faradayAt, maelstromAt } from "../src/world/crew.js";
import { seenFrom } from "../src/world/maelstrom.js";
import { maelstromModel } from "../src/world/maelstrom-model.js";
import { CORNER, CREW_SOLIDS, CROSSING, GANG, PLAZA, STANDS, TURF } from "../src/world/crew-places.js";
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
  assert.equal(PARTS.length, ALL.length * 5);
  for (const who of ALL) assert.deepEqual(Object.keys(JOINTS[who]), ["torso", "head", "right", "left"]);
});

test("their loop has no jump in it, not even where it begins again", () => {
  for (const at of [crewAt, faradayAt]) {
  let before = at(0).turns;
  for (let t = 1 / 60; t < ROUND * 2; t += 1 / 60) {
    const now = at(t).turns;
    for (const [name, turn] of Object.entries(now)) turn.forEach((v, i) => assert.ok(Math.abs(v - before[name][i]) < 0.04, `${name} at ${t.toFixed(2)}`));
    before = now;
  }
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

test("Faraday, his car and his tower stand inside what the walkers go round, and off where the flyer lands", async () => {
  const { position, aPart } = faradayModel().attributes;
  const boxes = CREW_SOLIDS.slice(1);
  for (let i = 0; i < position.count; i++) {
    assert.ok(Number.isFinite(position.getX(i) + position.getY(i) + position.getZ(i)));
    assert.equal(Math.floor(aPart.getX(i) / 5), ALL.indexOf("faraday"));
    if (position.getY(i) < 0.05 || position.getY(i) > 1.2) continue; // (his light on the ground; the door over it)
    const [x, z] = [PLAZA.at[0] + position.getX(i), PLAZA.at[2] + position.getZ(i)];
    assert.ok(boxes.some(({ min, max }) => x > min[0] - 0.25 && x < max[0] + 0.25 && z > min[2] - 0.25 && z < max[2] + 0.3), `${x.toFixed(2)}, ${z.toFixed(2)}`);
  }
  const { traumaAt } = await import("../src/world/trauma.js");
  for (let c = 0; c < 400; c += 0.25) {
    const at = traumaAt(c, {});
    if (at && at.y < 9) assert.ok(Math.hypot(at.x - PLAZA.at[0], at.z - PLAZA.at[2]) > 7.5, `the flyer at ${at.x}, ${at.z}`);
  }
  const shared = { uCam: { value: new THREE.Vector3(96, 1.6, -180) }, uTime: { value: 4 } };
  const he = createFaraday(new THREE.Scene(), shared);
  he.update();
  assert.equal(he.group.visible, true);
});

test("the flyer is never before the hologram's face, as the page's first picture sees them", async () => {
  const { traumaAt } = await import("../src/world/trauma.js");
  const eye = [0.6, 1.2, 24];
  const up = ([x, y, z]) => (Math.atan2(y - eye[1], Math.hypot(x - eye[0], z - eye[2])) * 180) / Math.PI;
  const across = ([x, , z]) => (Math.atan2(x - eye[0], eye[2] - z) * 180) / Math.PI;
  const her = across([-12.4, 154, -570]);
  for (let c = 0; c < 400; c += 0.25) {
    const at = traumaAt(c, {});
    if (!at || at.z > 10) continue;
    // (Half its width as it is seen from there, and half of her head's.)
    const p = [at.x, at.y, at.z];
    const wide = (Math.atan2(3, Math.hypot(at.x - eye[0], at.z - eye[2])) * 180) / Math.PI;
    if (Math.abs(across(p) - her) < 2.2 + wide) assert.ok(up(p) > 18.2 || up(p) < 12.2, `before her face at ${at.t.toFixed(1)}: ${up(p).toFixed(1)}`);
  }
});

test("D, and Talia and Maelstrom's three, are whole, stand on the ground, and are solid where they stand", () => {
  for (const [model, who, spot, stands, poseOf] of [[dModel, ["d"], CROSSING, { d: [0, 0] }, dAt], [maelstromModel, MAELSTROM, TURF, GANG, maelstromAt]]) {
    const { position, normal, aKind, aPart } = model().attributes;
    for (const v of [...position.array, ...normal.array]) assert.ok(Number.isFinite(v));
    for (const k of aKind.array) assert.ok(k >= 0 && k < KINDS.length);
    const low = {};
    for (let i = 0; i < position.count; i++) {
      const n = ALL[Math.floor(aPart.getX(i) / 5)];
      assert.ok(who.includes(n), n);
      low[n] = Math.min(low[n] ?? 9, position.getY(i));
    }
    for (const n of who) {
      assert.ok(Math.abs(low[n]) < 0.03, `${n}'s feet are at ${low[n]}`);
      const [x, z] = [spot.at[0] + stands[n][0], spot.at[2] + stands[n][1]];
      if (spot === TURF) assert.ok(CREW_SOLIDS.some(({ min, max }) => x > min[0] && x < max[0] && z > min[2] && z < max[2]), n);
    }
    for (const t of [0, 3.8, 11, 19.5, ROUND]) {
      const { turns } = poseOf(t, 0.4);
      for (const n of who) for (const part of ["torso", "head", "right", "left"]) assert.ok(turns[`${n}_${part}`].every(Number.isFinite), `${n}_${part}`);
    }
  }
});

test("the Totentanz is drawn from its own street, and never from the avenue", () => {
  for (const z of [-20, 1, 40, 200]) assert.ok(seenFrom(-78, z), `from its street at ${z}`);
  assert.ok(seenFrom(-60, -40));
  for (let z = -720; z <= 88; z += 8) for (const x of [-12, 0, 12]) assert.equal(seenFrom(x, z), false, `from the avenue at ${x}, ${z}`);
});
