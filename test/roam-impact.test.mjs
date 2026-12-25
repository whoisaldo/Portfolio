// test/roam-impact.test.mjs: what happens in free roam when the S4 hits
// something: the momentum and the bounce, the hit car's shove and its way
// back, the camera's kick, the speed lines, and how often the picture may go
// from light to dark.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { createVehicle } from "../src/braindance/roam/vehicle.js";
import { createYield } from "../src/braindance/roam/yield.js";
import { MASS, NOSE, PARKED, berth, createShove, launch, moveShove, share } from "../src/braindance/roam/collide.js";
import { SHOTS } from "../src/braindance/roam/director.js";
import { APART, DRAWN, FELT, HARD, HOLD, SLOW, TAP, createBeats, lightOf } from "../src/braindance/roam/beats.js";
import { SETTLES, createChase } from "../src/braindance/roam/chase.js";
import { LINES, createPicture, linesAt } from "../src/braindance/roam/picture.js";
import { HEEL, LIFT, createRide, createStance } from "../src/braindance/roam/stance.js";
import { HITS, LIFTS, ROOM, WORDS, cabinIn, createShouts } from "../src/braindance/roam/shouts.js";
import { clearOf } from "../src/braindance/roam/tag.js";
import { createSparks } from "../src/braindance/roam/sparks.js";

const DEG = 180 / Math.PI;
const FPS = 60;
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b} (${e})`);

/** A straight empty road with the traffic given: `moving` cars [{ x, z, v }]
 *  going +z, `parked` ones [{ x, z, yaw }]. `road(x, z, r)` is where wheels
 *  may stand. */
function street({ moving = [], parked = [], road = () => true } = {}) {
  let clock = 0;
  const box = new THREE.Box3(new THREE.Vector3(-0.95, 0, -2.3), new THREE.Vector3(0.95, 1.5, 2.3));
  const slots = [
    ...moving.map(({ x, z, v }) => ({ kind: 1, lamps: { box }, path: { P: { v, len: 4000, x }, phase: (z + 2000) / 4000 } })),
    ...parked.map(({ x, z, yaw = 0 }) => ({ kind: 1, lamps: { box }, at: new THREE.Vector3(x, 0, z), parked: { x, z, yaw } })),
  ];
  const onPath = (P, d, out) => out.set(P.x, 0, d - 2000);
  const nav = { ground: () => 0, floor: () => 0, resolve: () => 0, fits: (x, z, r) => road(x, z, r) };
  const yielding = createYield({ cars: () => ({ slots, net: { cycle: 40 }, onPath, time: () => clock }) }, nav);
  const vehicle = createVehicle({ ...nav, resolve: (p, r, y) => yielding.push(p, r, y, true) ? 1 : 0, strike: yielding.strike });
  const { car } = vehicle;
  const player = { afoot: false, x: 0, y: 0, z: 0, vx: 0, vz: 0, car };
  const at = { x: 0, z: 0 };
  /** Where a slot's car is, its shove in it. */
  const where = (n) => {
    const x = slots[n];
    const z = x.path ? (x.path.phase * 4000 + (clock - (x.late || 0)) * x.path.P.v) - 2000 : x.at.z;
    return { x: (x.path?.P.x ?? x.at.x) + (x.shove?.x ?? 0), z: z + (x.shove?.z ?? 0), yaw: (x.shove?.yaw ?? 0) * DEG };
  };
  return {
    car,
    slots,
    yielding,
    where,
    /** The S4 at (x, z) already going `kmh` along `heading`. */
    going(x, z, kmh, heading = 0) {
      vehicle.place(x, z, heading);
      vehicle.push(Math.sin(heading) * kmh / 3.6, Math.cos(heading) * kmh / 3.6);
    },
    run(seconds, input = {}, each = () => {}) {
      for (let n = 0; n < Math.round(seconds * FPS); n++) {
        clock += 1 / FPS;
        yielding.frame(1 / FPS, player);
        vehicle.step(1 / FPS, { throttle: 0, brake: 0, steer: 0, hand: false, ...input });
        vehicle.velocity(at);
        Object.assign(player, { x: car.x, z: car.z, vx: at.x, vz: at.z });
        if (each(n / FPS) === false) return;
      }
    },
  };
}

test("two cars share what they were carrying, and bounce by 0.3", () => {
  for (const closing of [5, 20, 40]) {
    const { off, given } = share(closing);
    // Momentum: the S4 weighs 1, the other about half of it.
    near(off, MASS * given);
    // And they part at 0.3 of what they met at.
    near(given - (closing - off), 0.3 * closing, 1e-9);
  }
});

test("rear-ending a moving car at 180 km/h leaves 55 to 75 % of it", () => {
  for (const v of [9, 11, 15]) {
    const s = street({ moving: [{ x: 0, z: 20, v }] });
    s.going(0, 0, 180);
    let left = NaN;
    s.run(1, {}, () => {
      if (!s.car.knock) return true;
      left = s.car.v / 50;
      return false;
    });
    assert.ok(left > 0.55 && left < 0.75, `${left} of it left, behind a car at ${v}`);
    // And with the throttle still down it is not stopped by hitting it again.
    let least = Infinity;
    s.run(1.5, { throttle: 1 }, () => void (least = Math.min(least, s.car.v)));
    assert.ok(least > 50 * 0.45, `down to ${least} after it, behind a car at ${v}`);
  }
});

test("the car that was hit is sent off its line, brakes on, and comes back over 3 s", () => {
  const s = street({ moving: [{ x: 0, z: 20, v: 11 }] });
  s.going(0.5, 0, 180);
  let far = 0;
  let turned = 0;
  let lamps = false;
  let back = NaN;
  let wasBack = false;
  s.run(16, { throttle: 0.6 }, (t) => {
    const { shove } = s.slots[0];
    if (shove) {
      far = Math.max(far, Math.hypot(shove.x, shove.z));
      turned = Math.max(turned, Math.abs(shove.yaw) * DEG);
      if (shove.phase === "slide") lamps ||= shove.brake === 1 && shove.hazard && s.slots[0].held === 1;
      assert.ok(shove.hazard, "its hazards go off before it is home");
      if (shove.phase === "back" && !wasBack) {
        wasBack = true;
        back = t;
      }
    } else if (wasBack === true) {
      back = t - back;
      wasBack = "home";
    }
  });
  assert.ok(far > 4 && far <= 6.001, `${far} m`);
  assert.ok(turned > 10 && turned <= 35.001, `${turned} degrees`);
  assert.ok(lamps);
  assert.equal(wasBack, "home");
  near(back, 3, 0.1);
});

test("it stays put while something is in its way home", () => {
  const s = street({ moving: [{ x: 0, z: 12, v: 0.5 }] });
  s.going(0.4, 0, 90);
  // The S4 stops where the other stood.
  s.run(6, { brake: 0, hand: true });
  const { shove } = s.slots[0];
  if (Math.hypot(s.car.x, s.car.z - s.where(0).z) < 6) assert.notEqual(shove?.phase, "back");
  s.going(40, -200, 0);
  s.run(9);
  assert.equal(s.slots[0].shove, null);
});

test("it never goes through a wall", () => {
  // A wall along x = 1.6 on one side, and across the road at z = 34.
  const road = (x, z, r) => x + r < 1.6 && z + r < 34;
  const s = street({ moving: [{ x: 0.2, z: 22, v: 3 }], road });
  s.going(-0.4, 0, 180);
  s.run(3, {}, () => {
    const c = s.where(0);
    const yaw = c.yaw / DEG;
    for (const d of [-1.35, 0, 1.35]) assert.ok(road(c.x + Math.sin(yaw) * d, c.z + Math.cos(yaw) * d, 0.85), `${c.x}, ${c.z}`);
  });
});

test("a parked car is shoved 4 m at the most, and stays there until free roam ends", () => {
  const s = street({ parked: [{ x: 0, z: 20 }] });
  s.going(0, 0, 150);
  s.run(6);
  const { shove } = s.slots[0];
  const far = Math.hypot(shove.x, shove.z);
  assert.ok(far > 2.5 && far <= 4.0001, `${far} m`);
  assert.equal(shove.brake, 0);
  assert.equal(shove.hazard, false);
  s.yielding.reset();
  assert.equal(s.slots[0].shove, null);
});

test("a glancing hit keeps its speed along the other's flank and turns the nose", () => {
  // Alongside, heading 12 degrees into its flank.
  const s = street({ parked: [1, 6, 11, 16].map((z) => ({ x: 3.2, z })) });
  s.going(0, 0, 120, 12 / DEG);
  const v0 = s.car.heading;
  let after = NaN;
  let turned = 0;
  s.run(0.8, {}, () => {
    if (s.car.knock > 3 && after !== after) after = Math.hypot(s.car.v, s.car.slide) * 3.6;
    if (after === after) turned = Math.max(turned, Math.abs(s.car.heading - v0) * DEG);
  });
  assert.ok(after > 110, `${after} km/h along the flank`);
  assert.ok(turned > 3 && turned <= 25, `turned ${turned}`);
  assert.ok(NOSE * DEG <= 12.001);
});

test("a wall gives back 0.15 met squarely, and nothing met at a slant", () => {
  const wall = (heading) => {
    const nav = {
      ground: () => 0,
      floor: () => 0,
      resolve(p, r) {
        if (p.z + r <= 20) return 0;
        p.z = 20 - r;
        return 1;
      },
    };
    const v = createVehicle(nav);
    v.place(0, 0, heading);
    v.push(Math.sin(heading) * 25, Math.cos(heading) * 25);
    const out = { x: 0, z: 0 };
    for (let n = 0; n < 120; n++) {
      v.step(1 / 60, { throttle: 0, brake: 0, steer: 0, hand: false });
      if (v.car.knock > 1) return v.velocity(out);
    }
    return null;
  };
  const square = wall(0);
  assert.ok(square.z < -0.1 * 22 && square.z > -0.16 * 25, `${square.z}`);
  const slant = wall(60 / DEG);
  assert.ok(Math.abs(slant.z) < 0.6 && slant.x > 19, `${slant.x}, ${slant.z}`);
});

test("a shove is the same length at 30 and 120 frames a second", () => {
  const far = (fps) => {
    const s = createShove();
    launch(s, 0, 14, 0.3);
    for (let n = 0; n < fps; n++) if (s.phase === "slide") moveShove(s, 1 / fps, () => true, () => false);
    return Math.hypot(s.x, s.z);
  };
  near(far(30), far(120), 0.1);
  near(far(60), (14 * 14) / 80, 0.1);
  const p = createShove(PARKED);
  launch(p, 30, 0, 1);
  for (let n = 0; n < 90; n++) moveShove(p, 1 / 60, () => true, () => true);
  near(p.x, PARKED.far, 0.02);
});

// ---- the picture -----------------------------------------------------------
test("one impact frame every 1.2 s, up for 0.09 s at the most, and the world at a tenth for 0.12 s after", () => {
  for (const fps of [20, 30, 60, 120, 144]) {
    const b = createBeats();
    assert.equal(b.hit(HARD), false);
    assert.ok(Math.abs(HARD * 3.6 - 45) < 1e-9);
    let drawn = 0;
    let up = 0;
    let lost = 0;
    const seconds = 12;
    for (let n = 0; n < seconds * fps; n++) {
      if (b.hit(20)) drawn++;
      if (b.impact) up++;
      lost += 1 / fps - b.step(1 / fps);
    }
    // (To the frame: a hit waits for the first one 1.2 s after the last.)
    assert.ok(drawn <= Math.ceil(seconds / APART - 1e-9) && drawn >= seconds / (APART + 1 / fps) - 1, `${drawn} at ${fps}`);
    assert.ok(up / fps / drawn <= DRAWN + 1e-6 && up / fps / drawn >= 1 / 24, `up ${up / fps / drawn} s at ${fps}`);
    // (Held under the drawing too: all of both but the frame it began in.)
    near(lost / drawn / (1 - SLOW), HOLD + up / fps / drawn, 2.2 / fps);
  }
  const calm = createBeats({ reduced: true });
  assert.equal(calm.hit(30), false);
  assert.equal(calm.step(1 / 60), 1 / 60);
  assert.equal(calm.impact, false);
});

test("an everyday hit holds the world for a moment, and is never drawn", () => {
  const lost = (closing, reduced = false) => {
    const b = createBeats({ reduced });
    let gone = 0;
    // (Along a row of cars, one after another: not one long hold.)
    for (let n = 0; n < 60; n++) {
      assert.equal(b.hit(closing), false);
      assert.equal(b.impact, false);
      gone += 1 / 60 - b.step(1 / 60);
    }
    return gone;
  };
  assert.equal(lost(FELT), 0);
  assert.ok(Math.abs(lost(10) - 2 * TAP * (1 - SLOW)) < 1e-6);
  assert.equal(lost(10, true), 0);
});

test("never more than three light-to-dark changes in a second, whatever is hit", () => {
  // A hit on every frame, and hits in bursts of every length, at 30 to 120
  // frames a second.
  let worst = 0;
  for (const fps of [30, 60, 120]) for (let gap = 1; gap < 90; gap += 4) {
    const b = createBeats();
    const falls = [];
    let peak = 0;
    let low = 1;
    let rising = true;
    for (let n = 0; n < fps * 20; n++) {
      if (n % gap === 0) b.hit(25);
      const l = lightOf(b.impact);
      b.step(1 / fps);
      // A change is one of a tenth of the way to white, or more (WCAG 2.3.1).
      if (rising) {
        peak = Math.max(peak, l);
        if (l < peak - 0.1) {
          falls.push(n / fps);
          rising = false;
          low = l;
        }
      } else {
        low = Math.min(low, l);
        if (l > low + 0.1) {
          rising = true;
          peak = l;
        }
      }
    }
    assert.ok(falls.length > 5);
    for (const t of falls) worst = Math.max(worst, falls.filter((o) => o >= t && o < t + 1).length);
  }
  assert.ok(worst >= 1 && worst <= 3, `${worst} in a second`);
});

test("the lines: none at 60 km/h, all of them at 200", () => {
  assert.equal(linesAt(60 / 3.6), 0);
  assert.ok(linesAt(75 / 3.6) > 0);
  assert.ok(linesAt(120 / 3.6) > 5 && linesAt(120 / 3.6) < linesAt(160 / 3.6));
  assert.equal(linesAt(200 / 3.6), LINES);
  assert.equal(linesAt(280 / 3.6), LINES);
});

test("a hit kicks the camera 0.25 m and 1.5 degrees at the most, for 0.4 s, and the lens does not jump", () => {
  const nav = { sight: () => 1 };
  const flat = { x: 0, y: 0, z: 0, heading: 0, v: 20, slide: 0, slip: 0, gear: 4 };
  const film = (kicked, reduced = false) => {
    const chase = createChase(nav, { reduced });
    const pose = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 0, shift: 0 };
    const shots = [];
    for (let n = 0; n < 90; n++) {
      if (n === 30 && kicked) chase.kick(1, 0, 1);
      const roll = chase.frame(1 / 60, n < 30 ? { ...flat, v: 50 } : flat, pose);
      const look = pose.target.clone().sub(pose.position).normalize();
      shots.push({ at: pose.position.clone(), look, roll, fov: pose.fov });
    }
    return shots;
  };
  const still = film(false);
  let far = 0;
  let turned = 0;
  film(true).forEach((s, n) => {
    const d = s.at.distanceTo(still[n].at);
    const a = Math.hypot(s.look.angleTo(still[n].look), s.roll - still[n].roll) * DEG;
    far = Math.max(far, d);
    turned = Math.max(turned, a);
    if (n >= 31 + SETTLES * 60) assert.ok(d < 1e-6 && a < 1e-3, `${d} m, ${a} degrees, ${n - 30} frames after`);
  });
  assert.ok(far > 0.15 && far <= 0.2501, `${far} m`);
  assert.ok(turned > 0.9 && turned <= 1.501, `${turned} degrees`);
  still.slice(1).forEach((s, n) => assert.ok(Math.abs(s.fov - still[n].fov) < 0.4 && s.at.distanceTo(still[n].at) < 0.05));
  const calm = film(false, true);
  film(true, true).forEach((s, n) => assert.ok(s.at.distanceTo(calm[n].at) === 0 && s.roll === 0));
});

// ---- how it sits -----------------------------------------------------------
/** The S4 on an open road at `kmh`, then `input` for so long, its stance seen
 *  every frame. */
function sat(kmh, seconds, input, each) {
  const s = street();
  const stance = createStance();
  s.going(0, 0, kmh);
  s.run(seconds, input, (t) => {
    stance.frame(1 / FPS, s.car, Boolean(input.hand));
    return each(stance.s, s.car, t);
  });
  return stance;
}

test("the body leans up to 9 degrees out of a turn, nose up under power and down on the brakes", () => {
  let most = 0;
  sat(70, 2, { steer: 1, throttle: 0.4 }, (s, car) => {
    most = Math.max(most, s.roll * DEG);
    assert.ok(Math.abs(s.roll) <= HEEL + 1e-9);
    assert.ok(!s.lift, "two wheels up with no handbrake");
    assert.ok(car.y === 0);
  });
  assert.ok(most > 7, `leaned ${most}`);
  let up = 0;
  sat(20, 1, { throttle: 1 }, (s) => void (up = Math.min(up, s.pitch * DEG)));
  assert.ok(up < -2, `nose up ${up}`);
  let down = 0;
  sat(100, 1, { brake: 1 }, (s) => void (down = Math.max(down, s.pitch * DEG)));
  assert.ok(down > 3, `nose down ${down}`);
});

test("a fast handbrake turn lifts the two inside wheels once, and they come down with a bump", () => {
  for (const way of [1, -1]) {
    let most = 0;
    let lifts = 0;
    let bumps = 0;
    sat(95, 2.4, { steer: way, hand: true }, (s) => {
      if (s.left) lifts++;
      if (s.landed) bumps++;
      if (s.lift) assert.equal(Math.sign(s.lift), way, "the outside wheels came up");
      most = Math.max(most, Math.abs(s.lift));
    });
    assert.equal(lifts, 1);
    assert.equal(bumps, 1);
    assert.ok(most * DEG > 9 && most <= LIFT + 1e-9, `up ${most * DEG}`);
  }
  // Slowly, it slides on all four.
  sat(40, 2, { steer: 1, hand: true }, (s) => assert.equal(s.lift, 0));
});

test("the wheels stay on the road under a leaning body, and the outside pair under a lifted one", () => {
  const model = new THREE.Group();
  model.rotation.order = "YXZ";
  const car = new THREE.Group();
  model.add(car);
  const parts = {};
  for (const [name, x, z] of [["steer_fl", 0.787, 1.395], ["steer_fr", -0.787, 1.395], ["wheel_rl", 0.787, -1.41], ["wheel_rr", -0.787, -1.41]]) {
    parts[name] = new THREE.Group();
    // (As in the car's own file: the rear ones on an axle, and all of it, the
    // body's lamps too, in one group.)
    const hub = name.startsWith("wheel") ? new THREE.Group().add(parts[name]) : parts[name];
    hub.position.set(x, 0.343, z);
    car.add(hub);
  }
  const lamp = new THREE.Group();
  lamp.position.set(0.7, 0.82, -2.3);
  car.add(new THREE.Group().add(lamp));
  model.userData.parts = parts;
  const ride = createRide(model);
  const at = new THREE.Vector3();
  const height = (name) => parts[name].getWorldPosition(at).y;
  const draw = (s) => {
    const p = ride.frame({ x: 3, y: 2, z: -5, heading: 0.7, slope: 0, camber: 0 }, { roll: 0, pitch: 0, lift: 0, ...s });
    model.position.set(p.x, p.y, p.z);
    model.rotation.set(p.pitch, p.heading, p.roll, "YXZ");
    model.updateMatrixWorld(true);
  };
  draw({ roll: HEEL, pitch: -0.05 });
  for (const name of Object.keys(parts)) near(height(name), 2.343, 1e-6);
  near(model.rotation.z, HEEL, 1e-3);
  assert.ok(model.worldToLocal(lamp.getWorldPosition(at)).distanceTo({ x: 0.7, y: 0.82, z: -2.3 }) < 1e-6, "the lamps lean with the body");
  draw({ roll: HEEL, lift: LIFT });
  assert.ok(height("steer_fl") > 2.343 + 0.35 && height("wheel_rl") > 2.343 + 0.35, "the inside pair is not clear");
  assert.ok(Math.abs(height("steer_fr") - 2.343) < 0.05 && Math.abs(height("wheel_rr") - 2.343) < 0.05);
  ride.dispose();
  assert.deepEqual([model.children.length, car.children.length], [1, 5]);
});

// ---- what is drawn of it -----------------------------------------------------
test("sparks are gone in 0.35 s, six to nine of them embers, and a scrape's as soon as it ends", () => {
  const sparks = createSparks(createPicture());
  sparks.strike({ x: 0, y: 0.5, z: 0 }, 1, 0, 1, 0, 10);
  const lines = sparks.mesh.geometry.instanceCount;
  assert.ok(lines >= 26 + 6 && lines <= 26 + 9, `${lines}`);
  let t = 0;
  while (sparks.shown && t < 2) {
    sparks.frame(1 / FPS);
    t += 1 / FPS;
  }
  assert.ok(t > 0.25 && t <= 0.351, `gone in ${t}`);
  const touch = { x: 0, y: 0.3, z: 0, nx: 1, nz: 0 };
  for (let n = 0; n < 60; n++) sparks.frame(1 / FPS, touch, 0.5, 0, 20);
  assert.ok(sparks.shown);
  for (let n = 0; n < 22; n++) sparks.frame(1 / FPS);
  assert.ok(!sparks.shown);
});

test("a sound word is up for half a second, one at a time, never the same twice running", () => {
  const shouts = createShouts(createPicture());
  const pose = { position: new THREE.Vector3(0, 1, -8), target: new THREE.Vector3(0, 1, 0), fov: 60 };
  let last = "";
  for (let n = 0; n < 40; n++) {
    const from = n % 5 === 4 ? LIFTS : HITS;
    assert.ok(shouts.say(from, 1, 2, 3));
    assert.ok(from.includes(shouts.word) && shouts.word !== last, `${shouts.word} after ${last}`);
    last = shouts.word;
    assert.equal(shouts.say(HITS, 0, 0, 0), false);
    let t = 0;
    while (shouts.shown && t < 2) {
      shouts.frame(1 / FPS, pose);
      t += 1 / FPS;
    }
    near(t, 0.5, 2 / FPS);
  }
});

test("a sound word is whole in the picture from every shot, wherever it was said", () => {
  const picture = createPicture();
  const shouts = createShouts(picture);
  const v = new THREE.Vector3();
  for (const aspect of [1.25, 1.6, 2.35]) for (const fov of [40, 62, 74]) {
    const pose = { position: new THREE.Vector3(2, 0.3, 3), target: new THREE.Vector3(-1, 0.6, 1), fov };
    const camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 100);
    camera.position.copy(pose.position);
    camera.lookAt(pose.target);
    camera.updateMatrixWorld();
    for (const word of Object.keys(WORDS)) for (const at of [[2.4, 1.3, 3.2], [2, 0.3, 5], [-9, 6, 1], [-4, 0, -9], [-3, 1, 0]]) {
      shouts.clear();
      shouts.say(Object.keys(WORDS).filter((other) => other !== word), 0, 0, 0); // (never the same twice running)
      shouts.clear();
      assert.ok(shouts.say([word], ...at, { big: 1.25 }) && shouts.word === word);
      for (let n = 0; n < 24; n++) shouts.frame(1 / FPS, pose, aspect); // its settled drawing
      const mesh = picture.over.getObjectByName(`shout_${word}`);
      const p = mesh.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld).project(camera);
        assert.ok(v.z < 1 && v.x > -ROOM.left - 0.03 && v.x < ROOM.right + 0.03 && v.y < ROOM.top + 0.03 && v.y > -ROOM.foot - 0.03, `${word} from ${fov}, ${aspect}: ${v.x.toFixed(2)}, ${v.y.toFixed(2)}`);
      }
    }
  }
});

test("a sound word already in the picture is left where it was said", () => {
  const picture = createPicture();
  const shouts = createShouts(picture);
  const pose = { position: new THREE.Vector3(0, 2, -8), target: new THREE.Vector3(0, 1.6, 0), fov: 58 };
  shouts.say(["ドン"], 1.4, 2.4, 1);
  for (let n = 0; n < 24; n++) shouts.frame(1 / FPS, pose, 1.6);
  const at = picture.over.getObjectByName("shout_ドン").position;
  assert.ok(at.distanceTo(new THREE.Vector3(1.4, 2.4, 1)) < 0.06, `${at.toArray()}`);
});

test("beside the front wheel, a lift's word is over the S4's roof, whole, on whichever side it was said", () => {
  const picture = createPicture();
  const shouts = createShouts(picture);
  const car = { x: 0, y: 0, z: 0, heading: 0 };
  const pose = { position: new THREE.Vector3(-2.8, 0.3, 2.7), target: new THREE.Vector3(0, 0.8, 0.5), fov: 62 };
  const { top } = cabinIn(pose, 1.6, car);
  const camera = new THREE.PerspectiveCamera(62, 1.6, 0.1, 100);
  camera.position.copy(pose.position);
  camera.lookAt(pose.target);
  camera.updateMatrixWorld();
  const v = new THREE.Vector3();
  for (const x of [-2.6, 2.6]) for (const word of LIFTS) {
    shouts.say(HITS, 0, 0, 0);
    shouts.clear();
    assert.ok(shouts.say([word], x, 1.3, 0));
    for (let n = 0; n < 24; n++) shouts.frame(1 / FPS, pose, 1.6, car);
    const mesh = picture.over.getObjectByName(`shout_${word}`);
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld).project(camera);
      assert.ok(v.y > top - 0.04 && v.y < ROOM.top + 0.03 && Math.abs(v.x) < 1, `${word} at ${x}: ${v.x.toFixed(2)}, ${v.y.toFixed(2)} over ${top.toFixed(2)}`);
    }
    shouts.clear();
  }
});

test("the mark over whoever is looked for stands over the S4's roof and not across its tail", () => {
  const camera = new THREE.PerspectiveCamera(74, 1.6, 0.1, 400);
  camera.position.set(0, 0.42, -5.2);
  camera.lookAt(0, 1, 4);
  camera.updateMatrixWorld();
  const car = { x: 0, y: 0, z: 0, heading: 0 };
  const roof = new THREE.Vector3(0, 1.45, -2.3).project(camera).y;
  assert.ok(clearOf(0, -0.1, car, camera) > roof);
  assert.equal(clearOf(0.8, -0.1, car, camera), -0.1, "beside it, it is over them");
  assert.equal(clearOf(0, 0.9, car, camera), 0.9, "and never brought down");
  let was = clearOf(0, -0.1, car, camera);
  for (let x = 0; x < 0.9; x += 0.005) {
    const y = clearOf(x, -0.1, car, camera);
    assert.ok(y <= was + 1e-9 && was - y < 0.06, `${x}`); // no jump
    was = y;
  }
});

test("the room people give the S4 has the whole of it in it, whatever its speed", () => {
  for (const lens of [0, 0.5, 1]) for (let v = -9; v <= 60; v += 0.5) {
    const { ahead, side } = berth(v, lens);
    for (const x of [-0.95, 0.95]) for (const z of [-2.36, 2.36]) assert.ok(Math.hypot(x, z - ahead) < side, `${v} m/s`);
  }
});

test("stopped on the show's camera, nobody is left between the S4 and the lens", () => {
  const { ahead, side } = berth(0, 1);
  for (let back = 0; back <= SHOTS.tail.off; back += 0.2) assert.ok(Math.abs(-back - ahead) < side, `${back} m back`);
});

test("hit square at a street's speed, another car is gone through and not stopped by", () => {
  for (const kmh of [80, 120]) {
    const s = street({ moving: [{ x: 0, z: 14, v: 0 }] });
    s.going(0, 0, kmh);
    let least = Infinity;
    s.run(1.5, { throttle: 1 }, () => void (least = Math.min(least, s.car.v * 3.6)));
    assert.ok(least > kmh * 0.45, `${kmh}: down to ${least}`);
  }
});
