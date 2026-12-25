// test/overhead.test.mjs: a hard crash seen from over the road
// (roam/overhead.js): when it may be, what the drawn car does in it, and
// where the lens is.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { APART, BOUNCE, CLOSING, FAST, FOV, HIGH, LASTS, PACE, SLAM, TAIL, createOverhead, lensSpeed, mayStart, poseAt } from "../src/braindance/roam/overhead.js";
import { PARKED, THROWN, createShove, launch, moveShove } from "../src/braindance/roam/collide.js";
import { createSparks } from "../src/braindance/roam/sparks.js";
import { createPicture } from "../src/braindance/roam/picture.js";

const DEG = Math.PI / 180;
const FPS = 60;
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b} (${e})`);

test("it takes 70 km/h and 45 of it into the hit, and nothing else going on", () => {
  const hard = { came: FAST, closing: CLOSING };
  assert.ok(mayStart(hard), "the first of a visit counts");
  assert.ok(!mayStart({ ...hard, came: FAST - 0.1 }));
  assert.ok(!mayStart({ ...hard, closing: CLOSING - 0.1 }));
  assert.ok(!mayStart({ ...hard, since: APART - 0.01 }));
  assert.ok(mayStart({ ...hard, since: APART }));
  for (const what of ["reduced", "afoot", "photo", "garage", "sandevistan"]) assert.ok(!mayStart({ ...hard, [what]: true }), what);
});

test("the drawn car begins and ends where the simulation has it", () => {
  for (const t of [0, 1.6, 2, LASTS]) {
    const p = poseAt(t, 16 * DEG);
    for (const k of ["pitch", "yaw", "roll", "up"]) near(p[k], 0, 1e-9);
  }
});

test("its tail comes up fast to 58 degrees, hangs, drops faster and faster, and bounces once", () => {
  near(poseAt(0.75, 0).pitch, TAIL, 1e-9);
  assert.ok(poseAt(0.45, 0).pitch > TAIL * 0.5, "fast at first");
  for (let t = 0.75; t <= 0.95; t += 0.01) assert.ok(Math.abs(poseAt(t, 0).pitch - TAIL) <= 2 * DEG, `it hangs at ${t}`);
  const fell = (a, b) => poseAt(a, 0).pitch - poseAt(b, 0).pitch;
  assert.ok(fell(0.95, 1.05) < fell(1.05, 1.15) && fell(1.05, 1.15) < fell(1.15, 1.25));
  near(poseAt(SLAM, 0).pitch, 0, 1e-9);
  let most = 0;
  for (let t = SLAM; t < 1.6; t += 0.005) most = Math.max(most, poseAt(t, 0).pitch);
  near(most, BOUNCE, 1e-3);
  // And no jump anywhere in it.
  for (let t = 0; t < LASTS; t += 1 / 240) assert.ok(Math.abs(poseAt(t + 1 / 240, 0.3).pitch - poseAt(t, 0.3).pitch) < 6 * DEG, `at ${t}`);
});

test("none of it is ever in the road", () => {
  const point = new THREE.Vector3();
  const box = [];
  // Its underside, its corners, and round the bottoms of its tyres.
  for (const x of [-0.85, 0.85]) {
    for (const [y, z] of [[0.17, 1.9], [0.2, 2.2], [0.42, 2.36], [0.75, 2.1], [0.15, 0], [0.2, -2.3], [1.4, 0], [1, -2.3]]) box.push([x, y, z]);
    for (const axle of [1.405, -1.405]) for (let a = 0; a < 6.3; a += 0.3) box.push([x, 0.34 + 0.34 * Math.sin(a), axle + 0.34 * Math.cos(a)]);
  }
  const m = new THREE.Matrix4();
  const k = new THREE.Matrix4();
  for (let t = 0; t <= LASTS; t += 1 / 120) {
    const p = poseAt(t, 0.3);
    m.makeRotationY(p.yaw).setPosition(0, p.up, 0).multiply(k.makeTranslation(0, 0.34, 1.405)).multiply(k.makeRotationX(p.pitch)).multiply(k.makeRotationZ(p.roll)).multiply(k.makeTranslation(0, -0.34, -1.405));
    let low = Infinity;
    for (const at of box) low = Math.min(low, point.set(...at).applyMatrix4(m).y);
    assert.ok(low > -0.02, `${low} m at ${t}`);
    assert.ok(low < 0.25, `nor off it: ${low} m at ${t}`);
  }
});

/** A crash on an open road, the S4 left going `kmh` along +z. */
function crash({ over = () => true, kmh = 60, reduced = false } = {}) {
  const picture = createPicture();
  const heard = [];
  const overhead = createOverhead({
    parts: { scene: new THREE.Scene(), camera: { aspect: 1.6 } },
    picture,
    nav: { air: (x, y, z) => over(x, y, z), sight: (a, b) => (over(b.x, b.y, b.z) ? 1 : 0) },
    sparks: createSparks(picture),
    crunch: { thump: (k) => heard.push(k) },
    reduced,
  });
  const car = { x: 0, y: 0, z: 0, heading: 0, slope: 0, camber: 0, rear: [{ x: 0.8, y: 0, z: -1.4 }, { x: -0.8, y: 0, z: -1.4 }] };
  const pose = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 0, shift: 0 };
  const hit = { x: 0.6, y: 0.5, z: 2.3, nx: 0, nz: -1, closing: 18 };
  const v = kmh / 3.6;
  const strike = () => {
    overhead.hit(hit, car, 30, 0, 30, {});
    return overhead.begin(car, 0, v, "night");
  };
  const step = () => {
    car.z += (v * PACE) / FPS;
    overhead.wait(1 / FPS);
    return overhead.frame(1 / FPS, car, 0, v, pose);
  };
  return { overhead, car, pose, heard, strike, step };
}

test("the lens hangs straight over the road and does not turn; the car crosses it from a third to two thirds", () => {
  const c = crash();
  assert.ok(c.strike());
  const wide = 2 * HIGH * Math.tan((FOV / 2) * DEG) * 1.6;
  const seen = [];
  let x = null;
  let frames = 0;
  while (c.step()) {
    frames++;
    const { position: p, target: to } = c.pose;
    x ??= p.x;
    near(p.x, x, 1e-9);
    near(p.y, HIGH, 1e-9);
    assert.ok(Math.hypot(to.x - p.x, to.z - p.z) < 0.01 && to.y < p.y, "straight down");
    near(to.z, p.z, 1e-9);
    assert.ok(to.x > p.x, "the left of the car's way is up the picture");
    seen.push(0.5 + (c.car.z - p.z) / wide);
  }
  near(frames / FPS, LASTS, 2 / FPS);
  near(seen[0], 1 / 3, 0.02);
  near(seen.at(-1), 2 / 3, 0.02);
  assert.deepEqual(c.heard, [1], "it slams once");
  assert.ok(!c.overhead.on);
});

test("a car that is stopped dead stays in it, and the lens never backs up", () => {
  const c = crash({ kmh: 0 });
  assert.ok(c.strike());
  let last = -Infinity;
  while (c.step()) {
    assert.ok(c.pose.position.z >= last);
    last = c.pose.position.z;
    assert.ok(Math.abs(c.car.z - last) < 8);
  }
  for (const ahead of [-9, 0, 9]) assert.ok(lensSpeed(1, ahead, 0, 25) >= 0);
});

test("never twice inside 40 s, never with something over the car, never with reduced motion", () => {
  const c = crash();
  assert.ok(c.strike());
  while (c.step());
  assert.ok(!c.strike(), "at once");
  c.overhead.wait(APART - LASTS - 0.5);
  assert.ok(!c.strike(), "inside 40 s");
  c.overhead.wait(1);
  assert.ok(c.strike(), "after it");
  assert.ok(!crash({ over: () => false }).strike(), "under the deck");
  assert.ok(!crash({ reduced: true }).strike());
  // A hit there was no room for does not use the 40 s up.
  let open = false;
  const d = crash({ over: () => open });
  assert.ok(!d.strike());
  open = true;
  assert.ok(d.strike());
});

test("it hangs only as far to the side as there is room", () => {
  const c = crash({ over: (x) => x > -6.5 });
  assert.ok(c.strike());
  c.step();
  near(c.pose.position.x, -6, 1e-9);
});

test("the car that was struck goes 3 to 6 m and round by what it is told", () => {
  for (const v of [5, 10, 20]) {
    const s = createShove();
    launch(s, 0, v, 0.1);
    s.most = THROWN;
    launch(s, 0, 0, 60 * DEG);
    for (let n = 0; n < 400 && s.phase === "slide"; n++) moveShove(s, 1 / FPS, () => true, () => true);
    const far = Math.hypot(s.x, s.z);
    assert.ok(far >= 2.9 && far <= 6.01, `${far} m`);
    near(s.yaw / DEG, 60, 1);
  }
  // A parked one stays where it was left.
  const p = createShove({ ...THROWN, stays: PARKED.stays });
  launch(p, 0, 10, 0.8);
  for (let n = 0; n < 900; n++) moveShove(p, 1 / FPS, () => true, () => true);
  assert.equal(p.phase, "rest");
});
