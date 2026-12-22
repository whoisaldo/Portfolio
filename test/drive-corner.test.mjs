// test/drive-corner.test.mjs: Space takes a street corner, and W with the
// wheel held is not carried off for ever (src/braindance/roam/vehicle.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createVehicle } from "../src/braindance/roam/vehicle.js";

const road = { ground: () => 0, floor: () => 0, resolve: () => 0 };
/** A quarter turn at `kmh`, W held and the wheel hard over: how far along and
 *  across it took, and the km/h left. `thrown`: with Space until the tail is
 *  out, and steered into from there (or `steer`). */
const quarter = (kmh, thrown, { fps = 60, steer = 1 } = {}) => {
  const vehicle = createVehicle(road);
  const { car } = vehicle;
  vehicle.place(0, 0, 0);
  vehicle.push(0, kmh / 3.6);
  let hand = thrown;
  for (let n = 0; n < 12 * fps; n++) {
    if (car.slip > 0.45) hand = false;
    vehicle.step(1 / fps, { throttle: 1, brake: 0, steer: hand || !thrown ? 1 : steer, hand });
    const travel = car.heading - Math.atan2(car.slide, car.v);
    if (travel > Math.PI / 2) return { along: car.z, across: car.x, kmh: Math.hypot(car.v, car.slide) * 3.6, s: n / fps };
  }
  return { along: Infinity, across: Infinity, kmh: 0, s: Infinity };
};

test("Space takes a street corner at any street speed, and most of the speed comes out of it", () => {
  for (const kmh of [50, 65, 80, 95, 110]) {
    const q = quarter(kmh, true);
    assert.ok(q.along < 32 && q.across < 21, `${kmh}: ${q.along.toFixed(0)} m along, ${q.across.toFixed(0)} across`);
    assert.ok(q.kmh > kmh * 0.7 && q.kmh < kmh, `${kmh}: ${q.kmh.toFixed(0)} out`);
  }
});

test("steering out of the slide opens the line again", () => {
  const into = quarter(80, true);
  const out = quarter(80, true, { steer: 0.35 });
  assert.ok(out.along > into.along * 1.15, `${out.along} against ${into.along}`);
});

test("on its tyres, W and the wheel held take a corner at 50", () => {
  const q = quarter(50, false);
  assert.ok(q.along < 17 && q.across < 16 && q.kmh > 45, JSON.stringify(q));
});

test("the same corner at 30 and 120 frames a second, within 4 %", () => {
  const want = quarter(80, true).along;
  for (const fps of [30, 120]) assert.ok(Math.abs(quarter(80, true, { fps }).along / want - 1) < 0.04, `${fps}: ${quarter(80, true, { fps }).along} against ${want}`);
});
