// test/roam-shove.test.mjs: the throttle held against a car that does not
// give (roam/yield.js `shoulder`, roam/vehicle.js `press`): the S4 pushes it
// along and aside, and is by it.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { createVehicle } from "../src/braindance/roam/vehicle.js";
import { createYield } from "../src/braindance/roam/yield.js";
import { createStance } from "../src/braindance/roam/stance.js";
import { LEAN, SHOVED } from "../src/braindance/roam/collide.js";
import { CAR } from "../src/braindance/roam/nav.js";

const HL = 2.3;
const HW = 0.95;
const NOSE = 2.36; // of the S4, ahead of its middle

/** The S4 at the foot of a road going +z (its left is +x), `fps` frames a
 *  second. `moving` cars [{ x, z, v }] on their lines, `parked` ones
 *  [{ x, z, yaw }]; `walls`: [x0, x1, z0, z1] each; `kerbs` the same, which
 *  only a car's wheels mind. */
function street({ moving = [], parked = [], walls = [], kerbs = [], fps = 60, nearest } = {}) {
  let clock = 0;
  const box = new THREE.Box3(new THREE.Vector3(-HW, 0, -HL), new THREE.Vector3(HW, 1.5, HL));
  const slots = [
    // (across: along x, on the line at its z.)
    ...moving.map(({ x, z, v, across }) => ({ kind: 1, lamps: { box }, path: { P: { v, len: 4000, x, z: across ? z : null }, phase: ((across ? x : z) + 2000) / 4000 } })),
    ...parked.map(({ x, z, yaw = 0 }) => ({ kind: 1, lamps: { box }, at: new THREE.Vector3(x, 0, z), parked: { x, z, yaw } })),
  ];
  const off = (w, x, z) => [x - Math.min(w[1], Math.max(w[0], x)), z - Math.min(w[3], Math.max(w[2], z))];
  const fits = (x, z, r, y, bit) => (bit === CAR ? [...walls, ...kerbs] : walls).every((w) => Math.hypot(...off(w, x, z)) >= r);
  const wall = (p, r) => {
    let hit = 0;
    for (const w of walls) {
      const [dx, dz] = off(w, p.x, p.z);
      const d = Math.hypot(dx, dz);
      if (d >= r || !d) continue;
      p.x += (dx / d) * (r - d);
      p.z += (dz / d) * (r - d);
      hit = 1;
    }
    return hit;
  };
  const nav = { ground: () => 0, floor: () => 0, fits, nearest };
  const yielding = createYield({ cars: () => ({ slots, net: { cycle: 40 }, onPath: (P, d, out) => (P.z === null ? out.set(P.x, 0, d - 2000) : out.set(d - 2000, 0, P.z)), time: () => clock }) }, nav);
  const vehicle = createVehicle({ ...nav, resolve: (p, r, y) => Math.max(wall(p, r), yielding.push(p, r, y, true) ? 1 : 0), strike: yielding.strike, shoving: yielding.shoving, around: yielding.around });
  const { car } = vehicle;
  const player = { afoot: false, x: 0, y: 0, z: 0, vx: 0, vz: 0, car };
  const going = { x: 0, z: 0 };
  const where = (n) => {
    const s = slots[n];
    const z = s.path ? s.path.phase * 4000 + (clock - (s.late || 0)) * s.path.P.v - 2000 : s.at.z;
    return { x: (s.path?.P.x ?? s.at.x) + (s.shove?.x ?? 0), z: z + (s.shove?.z ?? 0), yaw: (s.parked?.yaw ?? 0) + (s.shove?.yaw ?? 0) };
  };
  const s = {
    car,
    slots,
    walls,
    where,
    yielding,
    vehicle,
    player,
    time: 0,
    /** Hold `input` for so long; `each` sees every frame. */
    run(seconds, input = {}, each = () => {}) {
      for (let n = 0; n < Math.round(seconds * fps); n++) {
        clock += 1 / fps;
        yielding.frame(1 / fps, player);
        vehicle.step(1 / fps, { throttle: 0, brake: 0, steer: 0, hand: false, ...input });
        vehicle.velocity(going);
        Object.assign(player, { x: car.x, z: car.z, vx: going.x, vz: going.z });
        s.time += 1 / fps;
        if (each(s.time) === false) return;
      }
    },
  };
  vehicle.place(0, 0, 0);
  s.run(0.1);
  return s;
}
const corners = ({ x, z, yaw }, hl, hw) => [[hl, hw], [hl, -hw], [-hl, -hw], [-hl, hw]].map(([l, w]) => [x + Math.sin(yaw) * l + Math.cos(yaw) * w, z + Math.cos(yaw) * l - Math.sin(yaw) * w]);
/** How far two boxes on the ground are in each other, metres. */
const depth = (a, b) => {
  let least = Infinity;
  for (const p of [a, b]) for (let k = 0; k < 2; k++) {
    const nx = p[k + 1][0] - p[k][0];
    const nz = p[k + 1][1] - p[k][1];
    const l = Math.hypot(nx, nz);
    const on = (q) => q.map(([x, z]) => (x * nx + z * nz) / l);
    const [pa, pb] = [on(a), on(b)];
    least = Math.min(least, Math.max(...pa) - Math.min(...pb), Math.max(...pb) - Math.min(...pa));
  }
  return least;
};
const s4 = (s) => corners({ x: s.car.x, z: s.car.z, yaw: s.car.heading }, NOSE, 0.92);
/** The deepest anything is in anything else. */
const cut = (s) => {
  const cars = s.slots.map((_, n) => corners(s.where(n), HL, HW));
  let most = 0;
  cars.forEach((a, n) => {
    most = Math.max(most, depth(a, s4(s)) - 0.12);
    for (const b of cars.slice(n + 1)) most = Math.max(most, depth(a, b));
    for (const w of s.walls) most = Math.max(most, depth(a, [[w[0], w[2]], [w[1], w[2]], [w[1], w[3]], [w[0], w[3]]]));
  });
  return most;
};

const HELD = { throttle: 1 };
const AHEAD = 4.8; // nose to tail: the other's middle, from the S4's
/** Hold W until the S4's middle is past the first car's: when that was, and
 *  how far the car had been moved. */
const through = (s, seconds = 4) => {
  let at = NaN;
  let worst = 0;
  s.run(seconds, HELD, (t) => {
    worst = Math.max(worst, cut(s));
    if (at !== at && s.car.z > s.where(0).z) at = t;
  });
  assert.ok(worst < 0.12, `${worst} m into each other`);
  return at;
};
const moved = (s, n = 0) => Math.hypot(s.slots[n].shove?.x ?? 0, s.slots[n].shove?.z ?? 0);

test("held against a standing car, W has the S4 past it in about two seconds", () => {
  for (const x of [0, 0.6, -0.6]) {
    const s = street({ parked: [{ x, z: AHEAD }] });
    let fastest = 0;
    s.run(2.1, HELD, () => {
      const { shove } = s.slots[0];
      if (shove?.phase === "push") fastest = Math.max(fastest, Math.hypot(shove.vx, shove.vz));
    });
    assert.ok(s.car.v > 4, `${s.car.v} m/s after 2.1 s, ${x} m off centre`);
    assert.ok(fastest > 1.5 && fastest < 4.1, `shoved at ${fastest}`);
    // Off centre, it goes the way it was pushed.
    if (x) assert.equal(Math.sign(s.slots[0].shove.x), Math.sign(x));
    const at = through(s, 2);
    assert.ok(at < 2.6, `past it at ${at}`);
    assert.ok(moved(s) > 1.5 && moved(s) <= SHOVED.far + 1e-6, `${moved(s)} m`);
    assert.ok(Math.abs(s.where(0).yaw) > 0.1);
    // And it stays there.
    const left = s.where(0);
    s.run(8);
    assert.deepEqual(s.where(0), left);
  }
});

test("the same behind one that stopped in the road, which goes home after", () => {
  const s = street({ moving: [{ x: 0, z: AHEAD + 0.4, v: 0 }] });
  let lamps = true;
  let at = NaN;
  s.run(4, HELD, (t) => {
    const { shove } = s.slots[0];
    if (shove?.phase === "push") lamps &&= s.slots[0].held === 1;
    if (at !== at && s.car.z > s.where(0).z) at = t;
  });
  assert.ok(at < 2.8, `past it at ${at}`);
  assert.ok(lamps && s.slots[0].shove.hazard);
  s.run(10, HELD);
  assert.equal(s.slots[0].shove, null);
});

test("its tyres spin and its nose goes down from a quarter of a second", () => {
  const s = street({ parked: [{ x: 0, z: AHEAD }] });
  const stance = createStance();
  s.run(0.3, HELD); // up against it
  let since = NaN;
  let dip = 0;
  let revs = 0;
  s.run(0.8, HELD, (t) => {
    stance.frame(1 / 60, s.car, false);
    if (s.car.sliding && since !== since) since = s.car.press;
    dip = Math.max(dip, stance.s.pitch);
    revs = Math.max(revs, s.car.rpm);
  });
  assert.ok(since > LEAN && since < LEAN + 0.03, `${since} s`);
  assert.ok(dip > 0.03, `${dip} rad`);
  assert.ok(revs > 4500, `${revs} rpm`);
});

test("a centred one goes to the side with room, or out of the way of the wheel", () => {
  const s = street({ parked: [{ x: 0, z: AHEAD }], walls: [[1.4, 4, -20, 60]] });
  assert.ok(through(s) < 2.7);
  assert.ok(s.where(0).x < -1.5);
  const t = street({ parked: [{ x: 0, z: AHEAD }] });
  t.run(1.6, { throttle: 1, steer: 1 });
  assert.ok(t.where(0).x < -0.5);
});

test("a row of three gives one after another, slower", () => {
  const s = street({ parked: [0, 5, 10].map((z) => ({ x: 0, z: AHEAD + z })) });
  const began = [NaN, NaN, NaN];
  const passed = [NaN, NaN, NaN];
  let worst = 0;
  s.run(8, HELD, (t) => {
    worst = Math.max(worst, cut(s));
    for (let n = 0; n < 3; n++) {
      if (began[n] !== began[n] && moved(s, n) > 0.02) began[n] = t;
      if (passed[n] !== passed[n] && s.car.z > s.where(n).z) passed[n] = t;
    }
  });
  assert.ok(worst < 0.12, `${worst} m into each other`);
  assert.ok(began[0] < began[1] && began[1] < began[2], `${began}`);
  assert.ok(passed[0] > 2.4 && passed[0] < 4.2 && passed[1] > passed[0] + 1 && passed[2] > passed[1], `${passed}`);
});

test("one with a wall behind it goes aside, and one walled in stays, with the tyres spinning", () => {
  const back = [-20, 20, AHEAD + 2.6, AHEAD + 4];
  const s = street({ parked: [{ x: 0, z: AHEAD }], walls: [back] });
  s.run(3, HELD);
  assert.ok(Math.abs(s.where(0).x) > 2 && s.car.z > 1.2, `${s.where(0).x}, ${s.car.z}`);
  const t = street({ parked: [{ x: 0, z: AHEAD }], walls: [back, [1.05, 3, -10, AHEAD + 3], [-3, -1.05, -10, AHEAD + 3]] });
  t.run(4, HELD, () => assert.ok(cut(t) < 0.12));
  assert.ok(moved(t) < 0.4 && t.car.z < 0.6);
  assert.ok(t.car.sliding && t.car.spin > 0.9);
  // And a wall by itself: its nose comes round, and it goes off along it.
  const u = street({ walls: [[-20, 20, 2.6, 4]] });
  u.run(2, HELD);
  assert.ok(Math.abs(u.car.x) > 3 && u.car.v > 4, `${u.car.x}, ${u.car.v}`);
});

test("let go of, both stop at once", () => {
  for (const moving of [false, true]) {
    const s = street(moving ? { moving: [{ x: 0, z: AHEAD + 0.4, v: 0 }] } : { parked: [{ x: 0, z: AHEAD }] });
    s.run(moving ? 1.3 : 1.05, HELD);
    assert.equal(s.slots[0].shove.phase, "push");
    const from = s.where(0);
    const z = s.car.z;
    let knock = 0;
    s.run(0.2, {}, () => void (knock = Math.max(knock, s.car.knock)));
    assert.ok(Math.abs(s.car.v) < 1e-6, `still at ${s.car.v}`);
    assert.ok(!s.car.sliding && s.car.z - z < 0.25, `${s.car.z - z} m on`);
    assert.ok(Math.hypot(s.where(0).x - from.x, s.where(0).z - from.z) < 0.3);
    assert.ok(knock < 2.5, `a knock of ${knock}`);
    const rest = s.where(0);
    s.run(0.5);
    assert.deepEqual(s.where(0), rest);
    // And S backs away from it.
    s.run(1, { brake: 1 });
    assert.ok(s.car.v < -2);
    assert.deepEqual(s.where(0), rest);
  }
});

test("a tap of W moves nothing", () => {
  const s = street({ parked: [{ x: 0, z: AHEAD }] });
  s.run(0.3, HELD); // up to it
  s.run(0.5);
  for (let n = 0; n < 4; n++) {
    s.run(0.2, HELD, () => assert.ok(!s.car.sliding));
    s.run(0.2);
  }
  assert.ok(moved(s) < 0.01);
});

test("nothing is shoved while the crash is seen from over the road", () => {
  const s = street({ parked: [{ x: 0, z: AHEAD }] });
  s.run(2, { throttle: 1, above: true });
  assert.ok(!s.slots[0].shove);
  assert.ok(!s.car.sliding);
});

test("the same at 30, 60 and 144 frames a second, within a tenth", () => {
  const roads = {
    centred: { parked: [{ x: 0, z: AHEAD }] },
    "off centre": { parked: [{ x: 0.6, z: AHEAD }] },
    stopped: { moving: [{ x: 0, z: AHEAD + 0.4, v: 0 }] },
    across: { parked: [{ x: 0, z: 3.5, yaw: Math.PI / 2 }] },
    "a row": { parked: [0, 5, 10].map((z) => ({ x: 0, z: AHEAD + z })) },
  };
  for (const [name, road] of Object.entries(roads)) {
    const seen = [30, 60, 144].map((fps) => {
      const s = street({ ...road, fps });
      const at = through(s, 5);
      return { at, far: moved(s) };
    });
    for (const k of ["at", "far"]) {
      const all = seen.map((o) => o[k]);
      assert.ok(Math.max(...all) <= 1.1 * Math.min(...all), `${name}, ${k}: ${all}`);
    }
  }
});

// Four cars as a crash left them round it, each [x, z, yaw].
const BOXES = {
  "a neighbour in the way of the one ahead": [[0.35, 4.94, 0.12], [2.24, 1.64, 0.1], [-2.31, -0.02, 0.1], [-2.15, 6.89, 0.61]],
  "one across the nose": [[1.14, 4.57, -0.58], [2.29, -0.52, 0.11], [-2.34, 1.08, -0.11], [2.22, 8.16, -0.72]],
  "one as far as a shove goes": [[-0.4, 5.11, 0.55], [2.33, 1.26, -0.05], [-2.37, 0.39, -0.07], [-1.81, 7.79, 0.38]],
};
test("boxed in, whatever is round the S4 gives as well, and W has it out", () => {
  for (const [name, box] of Object.entries(BOXES)) {
    const s = street({ parked: box.map(([x, z, yaw]) => ({ x, z, yaw })) });
    s.run(6, HELD);
    assert.ok(Math.hypot(s.car.x, s.car.z) > 5, `${name}: ${Math.hypot(s.car.x, s.car.z)} m on after 6 s`);
  }
});

test("held fast, it saves up no speed", () => {
  const s = street({ parked: [[0.22, 5.01, 1.03], [2.21, -0.31, -0.09], [-2.32, 0.14, -0.06], [-1.05, 8.42, -0.85]].map(([x, z, yaw]) => ({ x, z, yaw })), walls: [[-9, -5.2, -40, 60], [5.2, 9, -40, 60]] });
  let still = 0;
  let was = [0, 0];
  s.run(6, HELD, () => {
    still = Math.hypot(s.car.x - was[0], s.car.z - was[1]) < 0.01 ? still + 1 : 0;
    was = [s.car.x, s.car.z];
    if (still > 15) assert.ok(Math.abs(s.car.v) < 2, `standing still at ${s.car.v} m/s`);
  });
});

test("nose on a wall with a car behind it, S has that car give and lets it out", () => {
  for (const kind of ["parked", "moving"]) {
    // A dead end: walls ahead and on both sides, a car against its tail.
    const s = street({ walls: [[-9, 9, NOSE + 0.3, 8], [-9, -1.5, -30, 8], [1.7, 9, -30, 8]], [kind]: [{ x: 0.3, z: -NOSE - HL - 0.3, v: 0 }] });
    s.run(1, { throttle: 1 });
    const z = s.car.z;
    s.run(3, { brake: 1 });
    assert.ok(z - s.car.z > 1.5, `${kind}: back ${(z - s.car.z).toFixed(2)} m`);
    assert.ok(cut(s) < 0.35, `${kind}: ${cut(s).toFixed(2)} m into it`);
    const at = s.where(0).z;
    s.run(1);
    assert.ok(Math.abs(s.where(0).z - at) < 0.6 && Math.abs(s.car.v) < 0.5, `${kind}: both stop when it lets go`);
  }
});

test("one the S4 bears down on swerves out of its way, from behind and head on, and goes home after", () => {
  for (const v of [0, 8]) for (const x of [0, 0.7, -0.7]) {
    const s = street({ moving: [{ x, z: 60, v }] });
    s.vehicle.push(0, 25);
    let knock = 0;
    let over = 0;
    s.run(6, HELD, () => {
      knock = Math.max(knock, s.car.knock);
      if (s.yielding.stats.over) over++;
      assert.ok(cut(s) < 0.12);
    });
    assert.ok(s.car.z > s.where(0).z, "the S4 is by");
    assert.equal(knock, 0, `${v} m/s, ${x} m off: touched`);
    assert.equal(over, 1, "said once");
    s.run(6);
    assert.equal(s.slots[0].shove, null, "home again");
  }
});

test("one going across the S4's way is out of it in time, by stopping short or by getting on", () => {
  // 80 m on, crossing at 8 m/s: met by its nose, its middle and its tail.
  for (const x of [-26, -24, -22, -21, -20, -18]) {
    const s = street({ moving: [{ x, z: 80, v: 8, across: true }] });
    s.vehicle.push(0, 25);
    let knock = 0;
    let over = 0;
    s.run(5, HELD, () => {
      knock = Math.max(knock, s.car.knock);
      if (s.yielding.stats.over) over++;
    });
    assert.ok(s.car.z > 84, "the S4 is by");
    assert.equal(knock, 0, `from ${x}: touched`);
    assert.ok(over <= 1);
    s.run(6);
    assert.equal(s.slots[0].shove, null, "home again");
  }
});

test("while the S4 is going round a bend nobody swerves into the way it has picked", () => {
  const s = street({ moving: [{ x: -6, z: 40, v: 0 }, { x: 0, z: 46, v: 0 }, { x: 6, z: 40, v: 0 }] });
  s.vehicle.push(0, 16);
  let over = 0;
  s.run(1.2, { throttle: 1, steer: 1 }, () => {
    if (s.yielding.stats.over) over++;
  });
  assert.equal(over, 0);
});

test("with no road to swerve to it stays in its lane, and one the S4 passes clear of does not stir", () => {
  const walled = street({ moving: [{ x: 0, z: 60, v: 8 }], walls: [[1.3, 3, -10, 400], [-3, -1.3, -10, 400]] });
  walled.vehicle.push(0, 25);
  let over = 0;
  walled.run(4, HELD, () => (over += walled.yielding.stats.over ? 1 : 0));
  assert.equal(over, 0);
  const beside = street({ moving: [{ x: 3.4, z: 60, v: 8 }] });
  beside.vehicle.push(0, 25);
  beside.run(5, HELD, () => (over += beside.yielding.stats.over ? 1 : 0));
  assert.equal(over, 0);
  // Nor does anybody while the player is out to hit them (Dorio's gig).
  const rams = street({ moving: [{ x: 0, z: 60, v: 8 }] });
  rams.player.rams = true;
  rams.vehicle.push(0, 25);
  let hit = false;
  rams.run(5, HELD, () => {
    over += rams.yielding.stats.over ? 1 : 0;
    hit ||= rams.car.knock > 2.5;
  });
  assert.ok(!over && hit);
});

test("wedged against one at the kerb, going back and forth has it up over the kerb, and never into a wall", () => {
  const round = [[1.1, 3, -4, 20], [-3, -1.1, -4, 20], [-3, 3, AHEAD + HL + 0.1, 20]];
  const rock = (s) => {
    for (let n = 0; n < 9; n++) {
      s.run(1, HELD);
      s.run(0.3, { brake: 1 });
    }
    return moved(s);
  };
  assert.ok(rock(street({ parked: [{ x: 0, z: AHEAD }], kerbs: round })) > 1, "over the kerb");
  assert.ok(rock(street({ parked: [{ x: 0, z: AHEAD }], walls: round })) < 0.3, "not through a wall");
});

test("thrown across the street against a row of cars, W brings its nose round to the open road", () => {
  // Three nose to tail along the kerb to its left, and it is thrown at them.
  const row = [-6, -0.6, 4.8].map((z) => ({ x: 4.6, z }));
  for (const heading of [0.7, 1]) {
    const s = street({ parked: row, walls: [[6, 8, -40, 60], [-9, -7, -40, 60]] });
    s.vehicle.place(1.2, -3, heading);
    s.run(2.5, HELD, () => assert.ok(cut(s) < 0.2));
    assert.ok(s.car.z > 3 && s.car.v > 6, `from ${heading}: ${s.car.z} m on at ${s.car.v} m/s`);
    assert.ok(Math.abs(Math.sin(s.car.heading)) < 0.5);
  }
});

test("in a gap of the map it cannot turn in, W or S for two seconds has it let out to where there is room", () => {
  // A pocket as wide as the S4, shut ahead of it and behind.
  const walls = [[1, 3, -8, 8], [-3, -1, -8, 8], [-3, 3, 2.5, 4], [-3, 3, -4, -2.5]];
  const room = { x: 7, y: 0, z: 1 };
  for (const input of [HELD, { brake: 1 }]) {
    const s = street({ walls, nearest: () => room });
    let most = 0;
    let [x, z] = [s.car.x, s.car.z];
    s.run(1.8, input);
    assert.ok(Math.hypot(s.car.x, s.car.z) < 0.5, "not before it has been tried");
    s.run(2.1, input, () => {
      if (Math.abs(s.car.x - x) > 0.01 && s.car.x < 6.9) most = Math.max(most, Math.hypot(s.car.x - x, s.car.z - z));
      [x, z] = [s.car.x, s.car.z];
    });
    assert.ok(s.car.x > 4.5, `${s.car.x}`);
    assert.ok(most < 0.4, `it goes there and does not jump: ${most} m in a frame`);
  }
  // Nor is it let out of one it is only standing in.
  const still = street({ walls, nearest: () => room });
  still.run(5);
  assert.ok(Math.hypot(still.car.x, still.car.z) < 0.2);
});
