// test/held.test.mjs: a job won at the wheel is held for a moment
// (roam/held.js): how long, from where, and when it is not.
import { test } from "node:test";
import assert from "node:assert/strict";
import { BACK, FAST, LASTS, PACE, createHeld } from "../src/braindance/roam/held.js";

const open = { sight: () => 1, air: () => true };
const car = { x: 10, y: 2, z: -30 };
const pose = () => {
  const v = () => ({ set(x, y, z) { Object.assign(this, { x, y, z }); } });
  return { position: v(), target: v(), fov: 0, shift: 1 };
};
const other = (x, z) => ({ x, y: 2, z, fx: 0, fz: 1, hl: 2.4, hw: 1, vx: 0, vz: 0, tall: 1.5 });

test("the city all but stops, and is back within a second and a half", () => {
  const held = createHeld(open);
  assert.equal(held.pace(1 / 60), 1, "nothing is slowed before a win");
  assert.ok(held.begin(car, 0, 20));
  let went = 0;
  let t = 0;
  let last = 0;
  for (; t < LASTS + BACK + 0.05; t += 1 / 60) {
    const k = held.pace(1 / 60);
    assert.ok(k >= last - 1e-9 && k <= 1, "never slower again");
    if (held.on) {
      assert.equal(k, PACE);
      went += k / 60;
    }
    last = k;
  }
  assert.equal(last, 1);
  assert.equal(held.on, false);
  // At 200 km/h it goes hardly further, unseen by who drives it, than its length.
  assert.ok(went * 55 < 6.2, `${went * 55} m`);
});

test("it is seen from ahead, low, looking back, and never closer than the car is long", () => {
  const held = createHeld(open);
  held.begin(car, 20, 0);
  const p = pose();
  for (let t = 0; t < LASTS - 0.03; t += 1 / 60) {
    held.pace(1 / 60);
    held.frame(car, p);
    assert.ok(p.position.x > car.x + 4, "ahead of it, the way it goes");
    assert.ok(p.position.y - car.y < 1);
    assert.ok(Math.hypot(p.position.x - car.x, p.position.z - car.z) > 4.5);
    assert.equal(p.target.x, car.x);
    assert.equal(p.shift, 0);
  }
});

test("a car or a wall in the way sends it to the other side, and with no room the picture stays", () => {
  const held = createHeld(open);
  held.begin(car, 0, 20);
  const p = pose();
  held.frame(car, p);
  const side = Math.sign(p.position.x - car.x);
  held.begin(car, 0, 20, [other(p.position.x, p.position.z)]);
  held.frame(car, p);
  assert.equal(Math.sign(p.position.x - car.x), -side);
  const shut = createHeld({ ...open, sight: () => 0.5 });
  assert.ok(shut.begin(car, 0, 20), "the moment is held all the same");
  assert.equal(shut.on, false);
  assert.equal(shut.pace(1 / 60), PACE);
});

test("standing, or with reduced motion, there is nothing held; and it can be let go", () => {
  assert.equal(createHeld(open).begin(car, 0, FAST - 0.1), false);
  const calm = createHeld(open, { reduced: true });
  assert.equal(calm.begin(car, 0, 30), false);
  assert.equal(calm.pace(1 / 60), 1);
  const held = createHeld(open);
  held.begin(car, 0, 30);
  held.stop();
  assert.equal(held.on, false);
  assert.equal(held.pace(1 / 60), 1);
});
