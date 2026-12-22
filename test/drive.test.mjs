// test/drive.test.mjs: how the S4 drives in free roam
// (src/braindance/roam/vehicle.js), on a flat road with nothing on it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createVehicle } from "../src/braindance/roam/vehicle.js";

const open = { ground: () => 0, floor: () => 0, resolve: () => 0 };
const DEG = 180 / Math.PI;
const KMH = 3.6;
const keys = (o = {}) => ({ throttle: 0, brake: 0, steer: 0, hand: false, ...o });

/** A car on the open road and a clock: `run` holds an input for so long,
 *  `each` seeing the car every frame. */
function drive(fps = 60) {
  const vehicle = createVehicle(open);
  vehicle.place(0, 0, 0);
  const { car } = vehicle;
  const d = {
    car,
    run(seconds, input, each = () => {}) {
      const from = car.heading;
      for (let n = 1; n <= Math.round(seconds * fps); n++) {
        vehicle.step(1 / fps, keys(input));
        if (each(n / fps, (car.heading - from) * DEG) === false) return n / fps;
      }
      return seconds;
    },
    /** Holds an input until `value` passes `to`: the seconds it took, read
     *  between the two frames it happened in. */
    until(to, input, value) {
      let at = NaN;
      let was = value(0);
      let t0 = 0;
      const way = Math.sign(to - was);
      d.run(60, input, (t, turned) => {
        const is = value(turned);
        if ((is - to) * way >= 0) {
          at = t0 + ((t - t0) * (to - was)) / (is - was);
          return false;
        }
        was = is;
        t0 = t;
        return true;
      });
      return at;
    },
    upTo(kmh) {
      return d.until(kmh, { throttle: 1 }, () => car.v * KMH);
    },
  };
  return d;
}

// Each number the car is held to, measured at a frame rate.
const MEASURES = {
  "0 to 100 km/h, s": (fps) => drive(fps).upTo(100),
  "top speed, km/h": (fps) => {
    const d = drive(fps);
    d.run(40, { throttle: 1 });
    return d.car.v * KMH;
  },
  "100 to 0 km/h, m": (fps) => {
    const d = drive(fps);
    d.upTo(100);
    const from = d.car.z;
    d.run(10, { brake: 1 }, () => d.car.v > 0.4);
    return d.car.z - from;
  },
  "most slip cornering at 60 km/h, deg": (fps) => {
    let most = 0;
    for (const throttle of [0, 0.5, 1]) {
      const d = drive(fps);
      d.upTo(60);
      d.run(2.5, { steer: 1, throttle }, () => void (most = Math.max(most, d.car.slip * DEG)));
    }
    return most;
  },
  "Space at 80 km/h to 25 deg of slip, s": (fps) => {
    const d = drive(fps);
    d.upTo(80);
    return d.until(25, { steer: 1, hand: true }, () => d.car.slip * DEG);
  },
  "Space at 80 km/h to turned 90 deg, s": (fps) => {
    const d = drive(fps);
    d.upTo(80);
    return d.until(90, { steer: 1, hand: true }, (turned) => turned);
  },
  "a held drift's least slip, deg": (fps) => held(fps).least,
  "a held drift's most slip, deg": (fps) => held(fps).most,
  "let go, straight in, s": (fps) => {
    const { d } = held(fps);
    return d.until(2, {}, () => d.car.slip * DEG);
  },
};

function held(fps, steer = -1) {
  const d = drive(fps);
  d.upTo(80);
  d.run(0.6, { throttle: 1, steer: 1, hand: true });
  let least = Infinity;
  let most = 0;
  d.run(4, { throttle: 1, steer }, () => {
    least = Math.min(least, d.car.slip * DEG);
    most = Math.max(most, d.car.slip * DEG);
  });
  return { d, least, most };
}

const at60 = Object.fromEntries(Object.entries(MEASURES).map(([name, f]) => [name, f(60)]));
const between = (name, a, b) => test(`${name}: ${a} to ${b}`, () => assert.ok(at60[name] >= a && at60[name] <= b, `${name} is ${at60[name]}`));

between("0 to 100 km/h, s", 4.6, 5.2);
between("top speed, km/h", 213, 219);
between("100 to 0 km/h, m", 0, 38);
between("most slip cornering at 60 km/h, deg", 0, 6);
between("Space at 80 km/h to 25 deg of slip, s", 0, 0.6);
between("Space at 80 km/h to turned 90 deg, s", 0, 1.3);
between("a held drift's least slip, deg", 15, 45);
between("a held drift's most slip, deg", 15, 45);
between("let go, straight in, s", 0, 0.8);

test("lifting off in a fast corner tightens the line and never spins", () => {
  const d = drive();
  d.upTo(150);
  d.run(1.5, { steer: 1, throttle: 1 });
  // Metres of road a radian of turn takes, over half a second.
  let slip = 0;
  const radius = (throttle) => {
    let far = 0;
    let was = { x: d.car.x, z: d.car.z };
    const from = d.car.heading;
    d.run(0.5, { steer: 1, throttle }, () => {
      far += Math.hypot(d.car.x - was.x, d.car.z - was.z);
      was = { x: d.car.x, z: d.car.z };
      slip = Math.max(slip, d.car.slip * DEG);
    });
    return far / (d.car.heading - from);
  };
  const on = radius(1);
  const line = [on, ...Array.from({ length: 6 }, () => radius(0))];
  line.slice(1).forEach((r) => assert.ok(r < on * 0.85, `the line: ${line}`));
  assert.ok(slip < 8, `slip ${slip}`);
  if (process.env.DRIVE_TABLE) console.log("lift-off radius, m", line.map(Math.round), "most slip", slip.toFixed(1));
});

test("letting go straightens it out of a handbrake turn too", () => {
  const d = drive();
  d.upTo(80);
  d.run(0.9, { steer: 1, hand: true });
  assert.ok(d.car.slip * DEG > 30);
  assert.ok(d.until(2, {}, () => d.car.slip * DEG) <= 0.8);
});

test("Space and the wheel the other way swing the slide across", () => {
  const { d } = held(60);
  assert.ok(d.car.slide > 0);
  d.run(1, { throttle: 1, steer: -1, hand: true });
  assert.ok(d.car.slide < 0 && d.car.slip * DEG > 15, `${d.car.slide}, ${d.car.slip * DEG}`);
});

test("the same at 30, 60 and 120 frames a second, within 3 %", () => {
  for (const [name, measure] of Object.entries(MEASURES)) {
    for (const fps of [30, 120]) {
      const got = measure(fps);
      assert.ok(Math.abs(got / at60[name] - 1) <= 0.03, `${name}: ${got} at ${fps}, ${at60[name]} at 60`);
    }
  }
});

test("the gearbox: up through six, down again, and reverse", () => {
  const d = drive();
  const seen = [];
  let last = d.car.gear;
  let peak = 0;
  let took = 0;
  d.run(30, { throttle: 1 }, () => {
    const { gear, rpm, shifting } = d.car;
    assert.ok(rpm >= 900 && rpm <= 7000);
    if (gear !== last) {
      seen.push(gear);
      last = gear;
      took = 0;
    }
    if (shifting > 0) took += 1 / 60;
    peak = Math.max(peak, rpm);
  });
  assert.deepEqual(seen, [2, 3, 4, 5, 6]);
  assert.ok(peak > 6700 && peak <= 6810, `shifted at ${peak}`);
  assert.ok(Math.abs(took - 0.18) < 0.02, `took ${took}`);
  assert.equal(d.car.throttle, 1);
  d.run(8, { brake: 1 }, () => d.car.v > 0.5);
  assert.equal(d.car.gear, 1);
  d.run(2, { brake: 1 });
  assert.equal(d.car.gear, 0);
  assert.ok(d.car.v < -4);
  d.run(3, { throttle: 1 });
  assert.ok(d.car.gear >= 1 && d.car.v > 5);
});

test("half a throttle and half a wheel are half as much", () => {
  const full = drive();
  const half = drive();
  full.run(2, { throttle: 1 });
  half.run(2, { throttle: 0.5 });
  assert.ok(half.car.v > full.car.v * 0.35 && half.car.v < full.car.v * 0.65);
  const turn = (steer) => {
    const d = drive();
    d.upTo(40);
    let turned = 0;
    d.run(1, { steer, throttle: 0.3 }, (_, deg) => void (turned = deg));
    return turned;
  };
  assert.ok(turn(0.4) < turn(1) * 0.85 && turn(0.4) > turn(1) * 0.25, `${turn(0.4)} of ${turn(1)}`);
});

if (process.env.DRIVE_TABLE) console.table(Object.fromEntries(Object.entries(MEASURES).map(([n, f]) => [n, { 30: +f(30).toFixed(3), 60: +at60[n].toFixed(3), 120: +f(120).toFixed(3) }])));
