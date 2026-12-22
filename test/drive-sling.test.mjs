// test/drive-sling.test.mjs: a slide winds the S4 up and straightening out of
// it lets that go (src/braindance/roam/vehicle.js), on a flat empty road.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createVehicle } from "../src/braindance/roam/vehicle.js";
import { towOf } from "../src/braindance/roam/passes.js";
import { TONES, toneAt } from "../src/braindance/roam/smoke.js";

const road = { ground: () => 0, floor: () => 0, resolve: () => 0 };
const at = (fps = 60) => {
  const vehicle = createVehicle(road);
  vehicle.place(0, 0, 0);
  const { car } = vehicle;
  const run = (seconds, input, each = () => {}) => {
    for (let n = 0; n < Math.round(seconds * fps); n++) {
      vehicle.step(1 / fps, { throttle: 0, brake: 0, steer: 0, hand: false, ...input });
      each(car);
    }
  };
  const pace = () => Math.hypot(car.v, car.slide);
  return { vehicle, car, run, pace };
};
/** Up to 80, Space, a drift held for `seconds`, and out of it on the gas. */
const slung = (seconds, { fps = 60, robbed = false, out = { throttle: 1 } } = {}) => {
  const d = at(fps);
  d.run(3.6, { throttle: 1 });
  d.run(0.5, { throttle: 1, steer: 1, hand: true });
  d.run(seconds, { throttle: 1, steer: 1 });
  const charge = d.car.charge;
  if (robbed) d.car.charge = 0;
  let fired = 0;
  let boost = 0;
  d.run(1.6, out, (c) => {
    if (robbed) c.charge = 0;
    fired += c.fired;
    boost = Math.max(boost, c.boost);
  });
  return { ...d, charge, fired, boost, kmh: d.pace() * 3.6 };
};

test("driving straight winds nothing up", () => {
  const d = at();
  let most = 0;
  d.run(12, { throttle: 1 }, (c) => (most = Math.max(most, c.charge, c.boost, c.fired)));
  assert.equal(most, 0);
});

test("a longer slide winds up more: half in a street corner, all of it in a long one", () => {
  const [a, b, c] = [0.1, 0.5, 1.6].map((s) => slung(s).charge);
  assert.ok(a > 0 && a < b && b < c && b > 0.35 && b < 0.8 && c > 0.95, `${a}, ${b}, ${c}`);
});

test("straightening out on the throttle lets it go once, and it is worth having", () => {
  const with_ = slung(2);
  const without = slung(2, { robbed: true });
  assert.ok(with_.fired > 0.5 && with_.fired <= 1, `fired ${with_.fired}`);
  assert.equal(without.fired, 0);
  const gain = with_.kmh - without.kmh;
  if (process.env.DRIVE_TABLE) console.log("out of a two-second drift, km/h:", with_.kmh.toFixed(0), "against", without.kmh.toFixed(0));
  assert.ok(gain > 14 && gain < 40, `${with_.kmh} against ${without.kmh}`);
});

test("off the throttle there is no shove, and what was wound up runs out", () => {
  const d = slung(2, { out: {} });
  assert.equal(d.fired, 0);
  d.run(2, {});
  assert.equal(d.car.charge, 0);
});

test("it never carries the S4 more than 9 m/s past its top speed", () => {
  const d = at();
  d.run(30, { throttle: 1 });
  const top = d.pace();
  let most = 0;
  for (let i = 0; i < 40; i++) {
    d.car.tow = 1;
    d.run(0.25, { throttle: 1 }, () => (most = Math.max(most, d.pace())));
  }
  assert.ok(most > top + 2 && most < 60 + 9 + 0.5, `${most} from ${top}`);
});

test("the same at 30 and 120 frames a second, within 3 %", () => {
  const want = slung(1.5).kmh;
  for (const fps of [30, 120]) assert.ok(Math.abs(slung(1.5, { fps }).kmh / want - 1) < 0.03, `${fps}`);
});

test("going close by a car pulls a little: closer is more, a parked one less", () => {
  const far = towOf({ gap: 2.8, closing: 25, standing: false });
  const near = towOf({ gap: 0.3, closing: 40, standing: false });
  assert.ok(near > far && near <= 0.35 && towOf({ gap: 0.3, closing: 40, standing: true }) < near / 1.9);
});

test("the smoke says how far it has got, in three hard steps", () => {
  assert.deepEqual([0, 0.34, 0.35, 0.79, 0.8, 1].map(toneAt), [0, 0, 1, 1, 2, 2]);
  assert.equal(TONES.length, 3);
});

test("running into a car or a wall loses it", () => {
  const met = (extra) => {
    let there = false;
    const vehicle = createVehicle({ ...road, ...extra(() => there) });
    vehicle.place(0, 0, 0);
    vehicle.push(0, 20);
    vehicle.car.charge = 1;
    there = true;
    vehicle.step(1 / 60, { throttle: 0, brake: 0, steer: 0, hand: false });
    return vehicle.car;
  };
  const body = { nx: 0, nz: -1 };
  const car = met((on) => ({
    resolve: (p) => (on() ? ((p.body = body), (p.z -= 0.01), 1) : 0),
    strike: () => ({ nx: 0, nz: -1, off: 8, closing: 20, x: 0, z: 2 }),
  }));
  assert.ok(car.charge < 0.05, `a car: ${car.charge}`);
  const wall = met((on) => ({ resolve: (p) => (on() ? ((p.z -= 0.01), 1) : 0) }));
  assert.ok(wall.charge < 0.05, `a wall: ${wall.charge}`);
});
