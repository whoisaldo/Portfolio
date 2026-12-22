// test/roam-chase.test.mjs: what the camera behind the car makes of the car's
// weight and of the shove a slide pays out (src/braindance/roam/chase.js).
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { createChase } from "../src/braindance/roam/chase.js";

const open = { sight: () => 1 };
const DT = 1 / 60;

/** The camera's distance and lens over `seconds` of `drive(t)`, from a car
 *  holding 25 m/s. */
function filmed(drive, { reduced = false, seconds = 2, nav = open } = {}) {
  const chase = createChase(nav, { reduced });
  const car = { x: 0, y: 0, z: 0, heading: 0, v: 25, slide: 0, slip: 0, across: 0, gear: 4, surge: 0, boost: 0, fired: 0 };
  const pose = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 55, shift: 0 };
  chase.reset();
  for (let i = 0; i < 180; i++) chase.frame(DT, car, pose);
  const read = () => ({ away: Math.hypot(pose.position.x, pose.position.z), fov: pose.fov });
  const from = read();
  const out = [];
  for (let t = 0; t < seconds; t += DT) {
    Object.assign(car, { surge: 0, boost: 0, fired: 0 }, drive(t));
    chase.frame(DT, car, pose);
    out.push(read());
  }
  return { from, out };
}
const shove = (k) => (t) => ({ boost: Math.max(0, 1 - t / 0.9), fired: t === 0 ? k : 0, surge: t < 0.9 ? 9 * k : 0 });

test("the car pulls away from it on the throttle and it closes in on the brakes", () => {
  const go = filmed(() => ({ surge: 9 }), { seconds: 1 });
  assert.ok(go.out.at(-1).away > go.from.away + 0.4);
  const stop = filmed(() => ({ surge: -11 }), { seconds: 1 });
  assert.ok(stop.out.at(-1).away < stop.from.away - 0.4);
  assert.ok(stop.out.every((f) => f.away > 4), "and is never in the car");
});

test("a shove leaves it behind and opens the lens, a big one more than a small, and both come back", () => {
  const big = filmed(shove(1), { seconds: 3 });
  const small = filmed(shove(0.3), { seconds: 3 });
  const most = (run, k) => Math.max(...run.out.map((f) => f[k] - run.from[k]));
  assert.ok(most(big, "fov") > 5 && most(big, "fov") < 10);
  assert.ok(most(big, "fov") > 2 * most(small, "fov"));
  assert.ok(most(big, "away") > most(small, "away") + 0.4);
  assert.ok(Math.abs(big.out.at(-1).fov - big.from.fov) < 0.3 && Math.abs(big.out.at(-1).away - big.from.away) < 0.15);
});

test("it never jumps: no frame moves it by more than a hand or the lens by more than two degrees", () => {
  for (const drive of [shove(1), () => ({ surge: -11 }), (t) => ({ surge: t < 0.5 ? 9 : -11 })]) {
    const { from, out } = filmed(drive);
    let was = from;
    for (const f of out) {
      assert.ok(Math.abs(f.away - was.away) < 0.12, `${Math.abs(f.away - was.away)}`);
      assert.ok(Math.abs(f.fov - was.fov) < 2);
      was = f;
    }
  }
});

test("reduced motion keeps its distance and its lens", () => {
  for (const drive of [shove(1), () => ({ surge: -11 })]) {
    const { from, out } = filmed(drive, { reduced: true });
    assert.ok(out.every((f) => Math.abs(f.away - from.away) < 0.02 && f.fov === from.fov));
  }
});
