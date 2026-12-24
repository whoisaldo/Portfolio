// test/roam-sandevistan.test.mjs: the Sandevistan in free roam: what is in
// it and when it may start, how fast the world and the S4 go meanwhile,
// where the copies of the car are and in which colours, and the camera's way
// out to the side.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { AFTER_IMPACT, BACK, CAR, LASTS, OUT, REFILL, WORLD, createCharge } from "../src/braindance/roam/sandevistan.js";
import { GREENS } from "../src/braindance/roam/tones.js";
import { CALM_COPIES, COLOURS, COPIES, RUN_IN, SPACING, colourOf, createTrail } from "../src/braindance/roam/fan.js";
import { createChase } from "../src/braindance/roam/chase.js";
import { VERTEBRAE, spineLit } from "../src/braindance/roam/dash.js";
import { readPad } from "../src/braindance/roam/analog.js";

const DT = 1 / 60;
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b} (${e})`);
const run = (charge, seconds, asked, dt = DT) => {
  const said = [];
  for (let t = 0; t < seconds - 1e-9; t += dt) {
    const s = charge.step(dt, asked);
    if (s) said.push([s, t]);
  }
  return said;
};

test("a full charge lasts four seconds, ends by itself and fills in ten", () => {
  const s = createCharge();
  const said = run(s, 6, { held: true });
  assert.deepEqual(said.map(([w]) => w), ["on", "off"], "still held, it does not come back");
  near(said[1][1] - said[0][1], LASTS, 2 * DT);
  s.step(DT, { held: false });
  const left = s.charge;
  run(s, (1 - left) * REFILL - 0.1, {});
  assert.ok(s.charge < 1);
  run(s, 0.2, {});
  assert.equal(s.charge, 1);
});

test("letting go ends it, and what was left is still there", () => {
  const s = createCharge();
  run(s, 1, { held: true });
  assert.ok(s.on);
  assert.equal(s.step(DT, {}), "off");
  near(s.charge, 1 - 1 / LASTS, 0.01);
  s.clear();
  near(s.charge, 1 - 1 / LASTS, 0.01);
});

test("not on foot, and not within half a second of an impact frame", () => {
  const s = createCharge();
  assert.equal(run(s, 1, { held: true, can: false }).length, 0);
  s.step(DT, { held: true, can: true, hit: true });
  assert.equal(s.on, false);
  const [[said, t]] = run(s, 1, { held: true });
  assert.equal(said, "on");
  assert.ok(t >= AFTER_IMPACT - 2 * DT, `${t}`);
  assert.equal(s.step(DT, { held: true, hit: true }), "off", "one drawn meanwhile ends it");
  run(s, 2, {});
  run(s, 0.6, { held: true });
  assert.equal(s.step(DT, { held: true, can: false }), "off", "and so does getting out");
});

test("however the key is tapped the green comes less than once a second", () => {
  for (const gap of [1, 2, 3, 7, 15]) {
    const s = createCharge();
    const on = [];
    for (let n = 0; n < 60 * 20; n++) if (s.step(DT, { held: n % (2 * gap) < gap }) === "on") on.push(n * DT);
    assert.ok(on.length > 1);
    for (let i = 1; i < on.length; i++) assert.ok(on[i] - on[i - 1] >= 1, `${on[i] - on[i - 1]}`);
  }
});

test("the world goes to 8 % of its pace and the S4 stays near its own", () => {
  const s = createCharge();
  assert.deepEqual([s.world, s.car], [1, 1]);
  run(s, OUT + DT, { held: true });
  assert.equal(s.k, 1, "all of the frame in 0.22 s");
  near(s.world, WORLD);
  near(s.car, CAR);
  assert.equal(WORLD, 0.08);
  assert.ok(CAR > 0.8);
  let was = s.world;
  run(s, 0.3, { held: true });
  s.step(DT, {});
  for (let t = DT; t < BACK - DT; t += DT) {
    s.step(DT, {});
    assert.ok(s.world >= was);
    was = s.world;
    assert.ok(s.k > 0);
  }
  run(s, 3 * DT, {});
  assert.deepEqual([s.k, s.world, s.car], [0, 1, 1]);
});

/** A trail of a car going round a bend at `v`, its nose turned further. */
function bend({ v = 18, r = 20, fps = 60, seconds = 3, ...options } = {}) {
  const trail = createTrail(options);
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  let a = 0;
  const go = (time) => {
    for (let t = 0; t < time - 1e-9; t += 1 / fps) {
      a += v / r / fps;
      trail.frame(1 / fps, p.set(r * Math.cos(a), 0, r * Math.sin(a)), q.setFromAxisAngle(up, -a + 0.4));
    }
  };
  go(0.2);
  trail.start();
  go(seconds);
  return { trail, go, p, r };
}
const copyAt = (trail, n) => {
  const out = { s: 0, p: new THREE.Vector3(), q: new THREE.Quaternion() };
  return trail.copy(n, out) ? out : null;
};

test("a copy every 0.45 m, on the car's way, turned as it was, at any frame rate", () => {
  assert.equal(SPACING, 0.45);
  assert.ok(COPIES >= 40 && COPIES <= 60);
  for (const fps of [30, 60, 144]) {
    for (const v of [6, 18, 40]) {
      const { trail, r } = bend({ fps, v, seconds: 5 });
      assert.equal(trail.count, COPIES);
      for (let n = 0; n < COPIES; n++) {
        const c = copyAt(trail, n);
        near(Math.hypot(c.p.x, c.p.z), r, 0.02);
        const next = n + 1 < COPIES && copyAt(trail, n + 1);
        if (next) near(c.p.distanceTo(next.p), SPACING, 0.02);
        // Its slide is kept: the same turn past its own way.
        const turned = 2 * Math.atan2(c.q.y, c.q.w);
        const off = turned + Math.atan2(c.p.z, c.p.x) - 0.4;
        near(Math.atan2(Math.sin(off), Math.cos(off)), 0, 0.02);
      }
    }
  }
});

test("at the end the copies run on into the car, the oldest gone first", () => {
  const { trail, go, p } = bend();
  trail.stop();
  let was = Infinity;
  for (let t = 0; t < RUN_IN - 0.02; t += DT) {
    go(DT);
    const left = Array.from({ length: trail.count }, (_, n) => copyAt(trail, n));
    const there = left.filter(Boolean).length;
    assert.ok(there <= was);
    was = there;
    // None there is older than one that has gone.
    const oldest = left.findLastIndex(Boolean);
    assert.ok(left.slice(0, oldest + 1).every(Boolean));
    for (const c of left) if (c) assert.ok(c.p.distanceTo(p) < COPIES * SPACING + 1);
  }
  assert.ok(was < COPIES / 2, `${was} are left`);
  go(0.05);
  assert.equal(trail.count, 0);
});

test("set down somewhere else, it leaves no copies on the way there", () => {
  const { trail } = bend();
  trail.frame(DT, new THREE.Vector3(300, 0, 0), new THREE.Quaternion());
  assert.equal(trail.count, 0);
  assert.ok(trail.laying);
});

test("with reduced motion eight copies, which stay where they are", () => {
  const { trail, go } = bend({ copies: CALM_COPIES, calm: true });
  assert.equal(trail.count, 8);
  const at = copyAt(trail, 7).p.clone();
  trail.stop();
  go(0.2);
  near(copyAt(trail, 7).p.distanceTo(at), 0, 1e-6);
  go(0.2);
  assert.equal(trail.count, 0);
});

test("the colours go from yellow at the oldest to deep blue at the car", () => {
  const rgb = (c) => [1, 3, 5].map((n) => parseInt(c.slice(n, n + 2), 16));
  assert.deepEqual(COLOURS, ["#ffe14a", "#9dff2e", "#2dffa0", "#23e6ee", "#2b9bff", "#1b3fd6"]);
  assert.deepEqual(colourOf(0, COPIES), rgb(COLOURS[5]));
  assert.deepEqual(colourOf(COPIES - 1, COPIES), rgb(COLOURS[0]));
  // Every one of them is met, in that order.
  const met = COLOURS.map((c) => {
    const to = rgb(c);
    const far = Array.from({ length: COPIES }, (_, n) => Math.hypot(...colourOf(n, COPIES).map((v, i) => v - to[i])));
    const best = Math.min(...far);
    assert.ok(best < 25, `${c}: ${best}`);
    return far.indexOf(best);
  });
  assert.deepEqual(met, [...met].sort((a, b) => b - a));
  // The first few copies are blue, not the whole range at once.
  assert.ok(colourOf(2, 3)[2] > 200);
});

test("the greens go from near black to the neon, each lighter than the last", () => {
  const light = GREENS.map((c) => 0.2126 * parseInt(c.slice(1, 3), 16) + 0.7152 * parseInt(c.slice(3, 5), 16) + 0.0722 * parseInt(c.slice(5), 16));
  assert.deepEqual(light, [...light].sort((a, b) => a - b));
  for (const c of GREENS) assert.ok(parseInt(c.slice(3, 5), 16) >= Math.max(parseInt(c.slice(1, 3), 16), parseInt(c.slice(5), 16)));
});

test("the spine has nine bars and the pad's left shoulder holds it, at the wheel", () => {
  assert.equal(VERTEBRAE, 9);
  assert.equal(spineLit(1), 9);
  assert.ok(spineLit(0) === 0);
  for (let c = 0; c < 1; c += 0.01) assert.ok(spineLit(c + 0.01) >= spineLit(c));
  const pad = { axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, n) => ({ pressed: n === 4, value: n === 4 ? 1 : 0 })) };
  assert.equal(readPad(pad, false).implant, true);
  assert.equal(readPad(pad, true).implant, false);
});

test("the camera goes out to the side, looks back and then on ahead, and comes back; not with reduced motion", () => {
  const nav = { sight: () => 1, ground: () => 0, floor: () => 0 };
  const side = (reduced) => {
    const chase = createChase(nav, { reduced });
    const car = { x: 0, y: 0, z: 0, heading: 0, v: 20, slide: 0, across: 0, gear: 3, vx: 0, vz: 20, slip: 0, yawRate: 0, pitch: 0, roll: 0, steer: 0 };
    const pose = { position: new THREE.Vector3(), target: new THREE.Vector3() };
    const go = (seconds) => {
      let most = 0;
      for (let t = 0; t < seconds; t += DT) {
        car.z += car.v * DT;
        chase.frame(DT, car, pose);
        most = Math.max(most, Math.abs(Math.atan2(pose.position.x - car.x, car.z - pose.position.z)) * 180 / Math.PI);
      }
      return most;
    };
    go(1);
    const before = go(1);
    chase.aside(true, car);
    let on = go(0.5);
    const back = pose.target.z - car.z;
    on = Math.max(on, go(1.5));
    const ahead = pose.target.z - car.z;
    chase.aside(false, car);
    go(2.5);
    return { before, on, back, ahead, after: go(0.5) };
  };
  const { before, on, back, ahead, after } = side(false);
  assert.ok(back < 0 && ahead > 5, `${back} ${ahead}`);
  assert.ok(before < 1 && after < 1, `${before} ${after}`);
  assert.ok(on > 10 && on < 20, `${on}`);
  assert.ok(side(true).on < 1);
});
