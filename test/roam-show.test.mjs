// test/roam-show.test.mjs: free roam's other camera (roam/director.js) and
// the cars that whip past (roam/passes.js), driven through the real map with
// the real traffic: what it cuts to and for how long, and that the lens is
// never in a wall or in a car.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as THREE from "three";
import { unpackNav } from "../src/braindance/roam/nav-pack.js";
import { createNav } from "../src/braindance/roam/nav.js";
import { createVehicle } from "../src/braindance/roam/vehicle.js";
import { createYield } from "../src/braindance/roam/yield.js";
import { createStance } from "../src/braindance/roam/stance.js";
import { ACROSS, HOLD, SHOTS, SOON, createDirector } from "../src/braindance/roam/director.js";
import { NUDGE, createPasses } from "../src/braindance/roam/passes.js";
import { createNetwork } from "../src/world/traffic-net.js";
import { createStanding } from "../src/world/traffic-park.js";
import { navUrl } from "../src/data/nav-asset.js";

const FPS = 60;
const DEG = Math.PI / 180;
const map = () => {
  const bytes = gunzipSync(readFileSync(new URL(`../public${navUrl.split("?")[0]}`, import.meta.url)));
  const nav = createNav(unpackNav(Uint8Array.from(bytes).buffer));
  nav.open(0xffff);
  return nav;
};
const nav = map();

/** The city's streets with their traffic, and the S4 with the show's camera
 *  on it. */
function city({ reduced = false, traffic = true, from = 0 } = {}) {
  let clock = from;
  const net = createNetwork({ perPlatoon: 5 });
  const box = new THREE.Box3(new THREE.Vector3(-0.95, 0, -2.3), new THREE.Vector3(0.95, 1.5, 2.3));
  const slots = traffic ? [
    ...net.cars.map((car) => ({ kind: 1, lamps: { box }, car })),
    ...createStanding({ rows: net.rows }).filter((c) => c.kind < 6).map((c) => ({ kind: c.kind, lamps: { box }, at: new THREE.Vector3(c.x, 0, c.z), parked: c })),
  ] : [];
  const yielding = createYield({ cars: () => ({ slots, net, onPath: null, time: () => clock }) }, nav);
  const ground = Object.assign(Object.create(nav), {
    strike: yielding.strike,
    resolve: (p, r, y, bit, tol, feet) => {
      const hit = nav.resolve(p, r, y, bit, tol, feet);
      return hit === 2 || !yielding.push(p, r, y, true) ? hit : 1;
    },
  });
  const vehicle = createVehicle(ground);
  const { car } = vehicle;
  const stance = createStance();
  const director = createDirector(nav, { reduced });
  const heard = [];
  const passes = createPasses({ reduced, crunch: { pass: (k, side) => heard.push(side) } });
  const pose = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 0, shift: 0 };
  const player = { afoot: false, x: 0, y: 0, z: 0, vx: 0, vz: 0, car };
  const v = { x: 0, z: 0 };
  const cuts = [];
  let held = 0;
  let was = "tail";
  director.reset();
  return {
    car,
    cuts,
    director,
    heard,
    passes,
    pose,
    vehicle,
    yielding,
    going(x, z, heading, kmh) {
      vehicle.place(x, z, heading);
      vehicle.push(Math.sin(heading) * kmh / 3.6, Math.cos(heading) * kmh / 3.6);
      director.reset();
    },
    run(seconds, input, each = () => {}) {
      for (let n = 0; n < Math.round(seconds * FPS); n++) {
        const dt = 1 / FPS;
        clock += dt;
        yielding.frame(dt, player);
        const now = { throttle: 0, brake: 0, steer: 0, hand: false, ...(typeof input === "function" ? input(n * dt) : input) };
        vehicle.step(dt, now);
        stance.frame(dt, car, now.hand, 4 / 3);
        vehicle.velocity(v);
        const cars = yielding.around(car.x, car.z, car.y, 60);
        const by = passes.watch(dt, car, v.x, v.z, cars, 5.2, true);
        const roll = director.frame(dt, car, pose, { cars, velocity: v, lift: stance.s.up, lean: passes.lean });
        const lens = pose.position.clone();
        passes.show(dt, car, by, pose);
        if (car.knock > 7.5) director.kick(car.hit.nx, car.hit.nz, 1);
        Object.assign(player, { x: car.x, y: car.y, z: car.z, vx: v.x, vz: v.z });
        held += dt;
        if (director.shot !== was) {
          cuts.push({ from: was, to: director.shot, held });
          was = director.shot;
          held = 0;
        }
        if (each({ t: n * dt, v, lens, roll, stance: stance.s }) === false) return;
      }
    },
  };
}
/** Where the S4's middle is in the frame, 0..1 across and down. */
const inFrame = ({ position, target, fov }, { x, y, z }, aspect = 1.6) => {
  const camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 100);
  camera.position.copy(position);
  camera.lookAt(target);
  camera.updateMatrixWorld();
  const p = new THREE.Vector3(x, y, z).project(camera);
  return { x: p.x / 2 + 0.5, y: 0.5 - p.y / 2, behind: p.z > 1 };
};
// A driver for the real streets: down the middle of a lane, by its nose.
const keep = (car, axis, at, heading, gain = 0.25) => {
  const off = axis === "x" ? (car.x - at) * -Math.cos(heading) : (car.z - at) * Math.sin(heading);
  return Math.max(-1, Math.min(1, off * gain - Math.atan2(Math.sin(car.heading - heading), Math.cos(car.heading - heading)) * 2.2));
};
const SOUTH = 0;
const NORTH = Math.PI;

test("tail: bumper high, 5.2 m back, the horizon at 58 % and the car sliding across", () => {
  const c = city({ traffic: false });
  c.going(0, -680, SOUTH, 90);
  let most = 0;
  c.run(6, (t) => ({ throttle: 0.35, steer: t < 1 ? keep(c.car, "x", 0, SOUTH) : t < 1.7 ? 0.7 : t < 3 ? -0.7 : keep(c.car, "x", 0, SOUTH) }), ({ t }) => {
    if (c.director.shot !== "tail") return false;
    if (t < 1) {
      assert.ok(Math.abs(c.pose.position.y - c.car.y - 0.42) < 0.06, `${c.pose.position.y}`);
      assert.ok(Math.abs(Math.hypot(c.pose.position.x - c.car.x, c.pose.position.z - c.car.z) - 5.2) < 0.15);
      assert.equal(c.pose.fov, 74);
      const far = { x: c.pose.position.x + (c.pose.target.x - c.pose.position.x) * 8, y: c.pose.position.y, z: c.pose.position.z + (c.pose.target.z - c.pose.position.z) * 8 };
      assert.ok(Math.abs(inFrame(c.pose, far).y - 0.58) < 0.005);
    }
    most = Math.max(most, Math.abs(inFrame(c.pose, c.car).x - 0.5));
  });
  assert.ok(most > 0.12 && most < 0.34, `slid ${most} of the frame`);
  assert.ok(ACROSS < 4);
});

test("tail stays low behind it when it is about to hit the car in front", () => {
  const c = city({ traffic: false });
  c.going(0, -680, SOUTH, 120);
  c.run(1, {});
  const ahead = { x: c.car.x + 0.4, y: c.car.y, z: c.car.z + 11, fx: 0, fz: 1, hl: 2.3, hw: 0.95, vx: 0, vz: 5 };
  const velocity = { x: 0, z: 33 };
  for (let n = 0; n < 6; n++) c.director.frame(1 / FPS, c.car, c.pose, { cars: [ahead], velocity });
  assert.ok(c.pose.position.y - c.car.y < 0.6, `${c.pose.position.y - c.car.y}`);
});

test("a handbrake turn cuts to the wheel within a tenth of a second, and back", () => {
  const c = city({ traffic: false });
  c.going(0, -560, SOUTH, 95);
  c.run(2.6, () => ({ throttle: 0.4, steer: keep(c.car, "x", 0, SOUTH) }));
  assert.equal(c.director.shot, "tail");
  let lifted = null;
  let cut = null;
  c.run(4, (t) => (t < 0.55 ? { steer: 1, hand: true } : { throttle: 0.6 }), ({ t, stance }) => {
    if (stance.up) lifted ??= t;
    if (c.director.shot === "wheel") cut ??= t;
  });
  assert.ok(lifted !== null && cut !== null && cut - lifted <= 0.1, `lifted ${lifted}, cut ${cut}`);
  const wheel = c.cuts.find((k) => k.from === "wheel");
  assert.ok(wheel && wheel.held >= SOON - 0.02 && wheel.held <= SHOTS.wheel.most + 0.05, JSON.stringify(c.cuts));
});

test("over 150 km/h is seen from above, for 3.5 s at the most, and a straight from ahead", () => {
  const c = city({ traffic: false });
  c.going(1.85, 60, NORTH, 140);
  c.run(13, () => ({ throttle: 1, steer: keep(c.car, "x", 1.85, NORTH) }), () => c.car.z > -690 || false);
  const over = c.cuts.find((k) => k.from === "over");
  assert.ok(over && over.held <= 3.55 && over.held >= HOLD - 0.02, JSON.stringify(c.cuts));
  const slow = city({ traffic: false });
  slow.going(1.85, 60, NORTH, 100);
  slow.run(14, () => ({ throttle: slow.car.v < 28 ? 0.6 : 0.1, steer: keep(slow.car, "x", 1.85, NORTH) }));
  assert.ok(slow.cuts.some((k) => k.to === "nose" && k.held >= 8 - HOLD), JSON.stringify(slow.cuts));
});

test("slow, backing up or against a wall it is tail, raised", () => {
  const c = city({ traffic: false });
  c.going(0, -400, SOUTH, 0);
  c.run(2, {});
  assert.equal(c.director.shot, "tail");
  assert.ok(Math.abs(c.pose.position.y - c.car.y - 1.2) < 0.05, `${c.pose.position.y - c.car.y}`);
  c.run(2, { brake: 1 });
  assert.equal(c.director.shot, "tail");
  assert.ok(c.pose.position.y - c.car.y > 1.1);
});

test("reduced motion: tail and nothing else, no lean and no nudge", () => {
  const c = city({ reduced: true });
  c.going(1.85, 60, NORTH, 150);
  c.run(6, () => ({ throttle: 1, steer: keep(c.car, "x", 1.85, NORTH) }), ({ lens, roll }) => {
    assert.equal(c.director.shot, "tail");
    assert.ok(lens.distanceTo(c.pose.position) < 1e-9);
    assert.equal(roll, 0);
    assert.equal(c.passes.shown, false);
  });
  assert.ok(c.heard.length > 0);
});

test("a car going by is heard on its side, and nudges the lens away for an eighth of a second", () => {
  const passes = createPasses({ crunch: { pass: (k, side) => heard.push(side) } });
  const heard = [];
  const car = { x: 0, y: 0, z: 0 };
  // One coming the other way on the S4's right (its way is +z: right is -x).
  const other = { slot: {}, x: -3.4, y: 0, z: 30, fx: 0, fz: -1, hl: 2.3, hw: 0.95, vx: 0, vz: -11, v: 11 };
  let most = 0;
  let frames = 0;
  let leant = 0;
  for (let n = 0; n < 90; n++) {
    const pose = { position: new THREE.Vector3(0, 0.42, -5.2), target: new THREE.Vector3(0, 0.42, 5) };
    const by = passes.watch(1 / FPS, car, 0, 28, [other], 5.2);
    leant = Math.max(leant, passes.lean);
    passes.show(1 / FPS, car, by, pose);
    if (Math.abs(pose.position.x) > 1e-9) frames++;
    most = Math.max(most, pose.position.x);
    assert.ok(pose.position.x >= 0);
    other.z -= (28 + 11) / FPS;
  }
  assert.deepEqual(heard, [1]);
  assert.equal(leant, 1);
  assert.ok(most > 0.08 && most <= NUDGE, `${most}`);
  assert.ok(frames <= NUDGE * FPS + 1, `${frames} frames`);
  assert.equal(passes.shown, false, "the streaks stay");
  // The same car at the S4's own pace, or a lane further off, is nothing.
  for (const change of [{ vz: 20, z: 6 }, { x: -7, z: 30 }]) {
    const calm = { ...other, slot: {}, vz: -11, x: -3.4, ...change };
    for (let n = 0; n < 60; n++) {
      assert.equal(passes.watch(1 / FPS, car, 0, 28, [calm], 5.2).length, 0);
      calm.z -= (28 - calm.vz) / FPS;
    }
  }
});

// Through the real streets with the real traffic, at the kind of driving
// that asks for every set-up: the lens is always in the open air, never in
// a car, the S4 is always in the picture, and no set-up is over in a blink
// unless there was no more room for it.
const DRIVES = [
  ["Kabuki Avenue, north", 1.85, 60, NORTH, "x"],
  ["the avenue, south", -1.85, -690, SOUTH, "x"],
  ["Santo Domingo, east", 135, 2.75, Math.PI / 2, "z"],
  ["the boulevard, west", 430, -332.25, -Math.PI / 2, "z"],
];
for (const [name, x, z, heading, axis] of DRIVES) {
  test(`the lens stays out of the walls and the cars: ${name}`, () => {
    let frames = 0;
    let short = 0;
    const shots = new Set();
    for (const from of [0, 13, 27]) {
      const c = city({ from });
      c.going(x, z, heading, 60);
      const at = axis === "x" ? x : z;
      c.run(12, (t) => {
        const wild = t % 5 > 3.6;
        return { throttle: 1, steer: wild ? (t % 10 > 5 ? 1 : -1) : keep(c.car, axis, at, heading), hand: wild && t % 5 < 4.2 };
      }, () => {
        const { position: p } = c.pose;
        frames++;
        shots.add(c.director.shot);
        assert.ok(nav.air(p.x, p.y, p.z, 0.05), `in a wall at ${p.x.toFixed(1)}, ${p.y.toFixed(2)}, ${p.z.toFixed(1)} (${c.director.shot})`);
        assert.ok(!c.yielding.overlaps(p.x, p.z, 0.12, p.y) || p.y - c.car.y > 1.7, `in a car at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} (${c.director.shot})`);
        const seen = inFrame(c.pose, { x: c.car.x, y: c.car.y + 0.6, z: c.car.z });
        assert.ok(!seen.behind && seen.x > 0.02 && seen.x < 0.98 && seen.y > 0.05 && seen.y < 0.95, `the S4 is out of the picture (${c.director.shot} ${JSON.stringify(seen)})`);
      });
      short += c.cuts.filter((k) => k.held < SOON - 0.02).length;
    }
    assert.ok(frames > 1500);
    assert.ok(shots.size > 1, [...shots].join());
    assert.ok(short <= 2, `${short} set-ups were over in under a second`);
  });
}
test("there is always something to go by: a dozen cars a minute at 100 km/h", () => {
  for (const [name, x, z, heading, axis] of [["Kabuki Avenue", 1.85, 80, NORTH, "x"], ["Santo Domingo", 135, 2.75, Math.PI / 2, "z"]]) {
    let gone = 0;
    let time = 0;
    for (const from of [0, 11, 22, 33]) {
      const c = city({ from });
      c.going(x, z, heading, 100);
      const at = axis === "x" ? x : z;
      c.run(9, () => ({ throttle: c.car.v < 27.8 ? 1 : 0, steer: keep(c.car, axis, at, heading) }), () => {
        time += 1 / FPS;
      });
      gone += c.passes.count;
    }
    const rate = (gone / time) * 60;
    assert.ok(rate >= 12, `${rate.toFixed(1)} a minute on ${name}`);
  }
});

test("stopped beside a van, the lens goes up over it and stays there", () => {
  const director = createDirector(nav);
  const pose = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 0, shift: 0 };
  const c = city({ traffic: false });
  c.going(0, -400, SOUTH, 0);
  c.run(0.1, {});
  const { y } = c.car;
  const car = { x: 0, y, z: -400, heading: SOUTH, v: 0, slide: 0, slip: 0, across: 0, touching: false };
  const box = { y, fx: 0, fz: 1, hl: 2.7, hw: 1, tall: 2, vx: 0, vz: 0 };
  const run = (seconds, cars) => {
    let low = Infinity;
    let high = -Infinity;
    for (let n = 0; n < seconds * FPS; n++) {
      director.frame(1 / FPS, car, pose, { cars, velocity: { x: 0, z: 0 } });
      if (n > FPS) {
        low = Math.min(low, pose.position.y - y);
        high = Math.max(high, pose.position.y - y);
      }
    }
    return [low, high];
  };
  // One on each side, so that there is no going round them.
  const beside = [-2.1, 2.1].map((x) => ({ ...box, x, z: -404 }));
  director.reset();
  const [low] = run(4, beside);
  assert.ok(low > 2.3, `${low}`);
  assert.ok(inFrame(pose, { x: 0, y: y + 0.6, z: -400 }).y < 0.9);
  // Low ones hide nothing, and gone it comes down again; and one behind the lens never sent it up.
  run(4, beside.map((o) => ({ ...o, tall: 1.4 })));
  assert.ok(Math.abs(pose.position.y - y - 1.2) < 0.05, `${pose.position.y - y}`);
  const [, top] = run(3, [{ ...box, x: 0, z: -400 - 5.2 - 1 - 2.7 }]);
  assert.ok(top < 1.3, `${top}`);
});
