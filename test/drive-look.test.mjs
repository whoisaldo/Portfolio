// test/drive-look.test.mjs: what a slide looks like in free roam: the
// camera behind the S4 (chase.js), and what it leaves on the road (marks.js,
// smoke.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { createVehicle } from "../src/braindance/roam/vehicle.js";
import { createChase } from "../src/braindance/roam/chase.js";
import { createMarks } from "../src/braindance/roam/marks.js";
import { createSmoke } from "../src/braindance/roam/smoke.js";

const nav = { ground: () => 0, floor: () => 0, resolve: () => 0, sight: () => 1 };
const DEG = 180 / Math.PI;
const off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) * DEG;

/** Up to 80 km/h, thrown sideways and held there; `each` sees every frame. */
function slide(each, seconds = 3) {
  const vehicle = createVehicle(nav);
  vehicle.place(0, 0, 0);
  const go = (s, input) => {
    for (let n = 0; n < s * 60; n++) each(vehicle.step(1 / 60, { throttle: 1, brake: 0, steer: 0, hand: false, ...input }));
  };
  go(3.7, {});
  go(0.6, { steer: 1, hand: true });
  go(seconds, { steer: -1 });
  return vehicle.car;
}

function filmed(reduced) {
  const chase = createChase(nav, { reduced });
  const pose = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 0, shift: 0 };
  let most = 0;
  let roll = 0;
  const car = slide((c) => {
    roll = chase.frame(1 / 60, c, pose);
    most = Math.max(most, Math.abs(roll) * DEG);
  });
  const looks = Math.atan2(car.x - pose.position.x, car.z - pose.position.z);
  return { car, pose, most, roll, looks, travel: car.heading - Math.atan2(car.slide, car.v) };
}

test("in a drift the camera follows the travel, so the car shows its side", () => {
  const { car, pose, most, roll, looks, travel } = filmed(false);
  assert.ok(car.slip * DEG > 20);
  assert.ok(off(looks, travel) < 12 && off(looks, car.heading) > 12, `${off(looks, travel)} off the travel, ${off(looks, car.heading)} off the nose`);
  assert.ok(roll > 0 && most > 1.5 && most <= 2.5, `leaned ${most}`);
  assert.ok(pose.fov > 55 + 4 && pose.fov <= 69);
  assert.ok(pose.position.y > 1.5 && pose.position.y < 2.4, `eye at ${pose.position.y}`);
});

test("reduced motion: no lean and no lens", () => {
  const { pose, most } = filmed(true);
  assert.equal(most, 0);
  assert.equal(pose.fov, 55);
});

test("two ribbons in one draw, and a clean road until the tyres slide", () => {
  const scene = new THREE.Scene();
  const marks = createMarks(scene);
  const at = marks.mesh.geometry.attributes.position.array;
  const laid = () => at.some((v) => v !== 0);
  let before = false;
  const car = slide((c) => {
    marks.frame(1 / 60, c);
    if (!c.sliding) before ||= laid();
  }, 20);
  assert.equal(before, false);
  assert.ok(car.sliding && laid());
  assert.equal(scene.children.length, 1);
  assert.equal(at.length / 12, 512);
  // The last quad of each ends at its wheel.
  for (const w of car.rear) {
    let near = Infinity;
    for (let v = 0; v < at.length; v += 3) near = Math.min(near, Math.hypot(at[v] - w.x, at[v + 2] - w.z));
    assert.ok(near < 0.3, `${near} m from the wheel`);
  }
  marks.clear();
  assert.ok(!laid());
});

test("the smoke is redrawn twelve times a second, and only while sliding", () => {
  const smoke = createSmoke(new THREE.Scene());
  const { place } = smoke.mesh.geometry.attributes;
  let last = place.version;
  let drawings = 0;
  let frames = 0;
  let early = 0;
  slide((c) => {
    if (!c.slip && !c.sliding && place.array.some((v, n) => n % 4 === 3 && v > 0)) early++;
    smoke.frame(1 / 60, c);
    frames++;
    if (place.version !== last) drawings++;
    last = place.version;
  });
  assert.equal(early, 0);
  assert.ok(Math.abs(drawings / (frames / 60) - 12) < 0.5, `${drawings} in ${frames} frames`);
  assert.ok(place.array.some((v, n) => n % 4 === 3 && v > 0));
  assert.equal(smoke.mesh.geometry.instanceCount, 48);
});
