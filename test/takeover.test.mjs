// D's hold on the city's screens, and the amber rain (src/world/takeover.js).
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { createSharedUniforms } from "../src/world/glsl.js";
import { MOST, createTakeover } from "../src/world/takeover.js";
import { GIGS } from "../src/braindance/roam/jobs.js";

const make = (options) => {
  const shared = createSharedUniforms(THREE);
  const it = createTakeover(new THREE.Scene(), shared, options);
  const run = (seconds) => { for (let t = 0; t < seconds; t += 1 / 60) it.update(1 / 60); };
  // (As the shader asks it: TAKEN's takenAt.)
  const taken = (x, z) => shared.uTaken.value[0].w > 0.5 && shared.uTaken.value.some((v) => Math.hypot(x - v.x, z - v.y) < v.z);
  return { shared, it, run, taken };
};

test("nothing is D's until it is taken, and then what is near goes first", () => {
  const { it, run, taken, shared } = make();
  run(1);
  assert.equal(taken(0, 0), false);
  it.take(0, 0);
  run(0.3);
  assert.equal(taken(10, 0), true);
  assert.equal(taken(50, 0), false);
  run(1);
  assert.equal(taken(50, 0), true);
  assert.equal(taken(90, 0), false);
  assert.equal(shared.uAmber.value, 0, "no amber rain for one screen");
});

test("all of them, the amber rain with them, and then all given back", () => {
  const { it, run, taken, shared } = make();
  const { nodes } = GIGS.find((g) => g.screens);
  assert.ok(nodes.length < MOST);
  for (const [x, z] of nodes) it.take(x, z);
  run(1);
  it.all(120, -44, 20);
  run(7);
  assert.equal(taken(440, -720), true, "the far end of the city");
  assert.equal(shared.uAmber.value, 1);
  run(24);
  assert.equal(it.any, false);
  assert.equal(shared.uAmber.value, 0);
  assert.equal(taken(120, -44), false);
});

test("D is thrown across the street ahead, over a car, and is gone in a few seconds", () => {
  const { it, run } = make();
  it.take(0, -104);
  it.broadcast(0, -104, Math.PI - 0.3); // north, not quite straight
  run(0.4);
  assert.equal(it.face.visible, true);
  assert.ok(Math.abs(it.face.position.x) < 1e-6 && it.face.position.z < -140);
  assert.ok(it.face.position.y - 5 > 5, "a car goes under");
  run(5);
  assert.equal(it.face.visible, false);
});

test("with reduced motion the screens do not tear or spread", () => {
  const { it, run, taken, shared } = make({ reduced: true });
  it.take(0, 0);
  run(0.05);
  assert.equal(taken(50, 0), true);
  assert.equal(shared.uTakenClock.value, 0);
});
