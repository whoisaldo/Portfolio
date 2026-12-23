// The two bikers of free roam: how they come, ride, strike, fall and go
// (src/braindance/roam/chase-bikers.js), on the city's own map and streets.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import test from "node:test";
import { createNav, CAR } from "../src/braindance/roam/nav.js";
import { unpackNav } from "../src/braindance/roam/nav-pack.js";
import { createVehicle } from "../src/braindance/roam/vehicle.js";
import { navUrl } from "../src/data/nav-asset.js";
import { AGAIN, FIRST, LEAN, LONGEST, TOP, createPursuit, streets } from "../src/braindance/roam/chase-bikers.js";
import { BARS, OUTLINE, REAR, barsLit, dropAt } from "../src/braindance/roam/rear-shape.js";
import { COMING, HITS, LIFTS, LOST, WORDS, wordShape } from "../src/braindance/roam/shouts.js";
import { ROAM, ROAM_CONTROLS } from "../src/braindance/roam/words.js";
import { JOINTS, KINDS, PARTS, TIPS, bikersModel } from "../src/world/bikers.js";

const nav = createNav(unpackNav(Uint8Array.from(gunzipSync(readFileSync(new URL(`../public${navUrl.split("?")[0]}`, import.meta.url)))).buffer));
nav.open(~0);
const graph = JSON.parse(readFileSync(new URL("../public/scenes/world/road-graph.json", import.meta.url), "utf8"));
const DT = 1 / 60;

/** The same luck every time. */
const dice = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

// Round the block, always turning right: up the avenue, along to x120, down
// and back. As pieces of a metre: where, which way, and whether it bends.
const lap = (() => {
  const corners = [[1.85, -3], [1.85, -177], [122, -177], [122, 3.5], [1.85, 3.5]];
  const R = 9;
  const out = [];
  for (let i = 0; i < 4; i++) {
    const [a, b, c] = [corners[i], corners[i + 1], corners[i + 2] ?? corners[1]];
    const h = Math.atan2(b[0] - a[0], b[1] - a[1]);
    const h2 = Math.atan2(c[0] - b[0], c[1] - b[1]);
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let d = R; d < long - R; d++) out.push({ x: a[0] + Math.sin(h) * d, z: a[1] + Math.cos(h) * d, h, bend: false });
    let round = h2 - h;
    round = Math.atan2(Math.sin(round), Math.cos(round));
    const mid = [b[0] - Math.sin(h) * R + Math.sin(h2) * R, b[1] - Math.cos(h) * R + Math.cos(h2) * R];
    for (let d = 0; d < 14; d++) {
      const t = d / 14;
      const at = h + round * t;
      out.push({ x: mid[0] - Math.sin(h2) * R * Math.cos((t * Math.PI) / 2) + Math.sin(h) * R * Math.sin((t * Math.PI) / 2), z: mid[1] - Math.cos(h2) * R * Math.cos((t * Math.PI) / 2) + Math.cos(h) * R * Math.sin((t * Math.PI) / 2), h: at, bend: true });
    }
  }
  return out;
})();

// And the avenue, end to end.
const avenue = Array.from({ length: 690 }, (_, i) => ({ x: 1.85, z: -6 - i, h: Math.PI, bend: false }));

/** The S4 driven down it, and the bikers after it. `speed(t)` on the
 *  straights, `each` is told every frame. */
function drive({ map = nav, line = lap, seconds, speed = () => 27, seed = 7, call = false, allowed = () => true, bidden = false, reduced = false, each = () => {}, shove = null, look = 1, yielding = null }) {
  const pursuit = createPursuit({ nav: map, graph, yielding, reduced, random: dice(seed) });
  const car = { x: line[0].x, y: 0, z: line[0].z, heading: line[0].h, v: 0, across: 0 };
  const pose = { position: { x: 0, y: 1.9, z: 0 }, target: { x: 0, y: 1, z: 0 } };
  pursuit.enter(car);
  let s = 0;
  let aside = 0;
  const seen = { begin: [], lost: [], strike: [], down: [] };
  for (let f = 0; f < seconds / DT; f++) {
    const t = f * DT;
    // (Off the throttle for a corner in good time.)
    let to = 0;
    while (to < 400 && !line[Math.floor(s + to) % line.length].bend) to++;
    const want = Math.min(speed(t), Math.sqrt(90 + 18 * Math.max(0, to - 3)));
    car.v += Math.max(-11 * DT, Math.min(9 * DT, want - car.v));
    s += car.v * DT;
    const [a, b] = [line[Math.floor(s) % line.length], line[(Math.floor(s) + 1) % line.length]];
    const k = s % 1;
    const was = { x: car.x, z: car.z };
    aside = shove ? shove(t, pursuit, aside) : 0;
    car.x = a.x + (b.x - a.x) * k - Math.cos(a.h) * aside;
    car.z = a.z + (b.z - a.z) * k + Math.sin(a.h) * aside;
    car.heading = a.h;
    const [fx, fz] = [Math.sin(a.h) * look, Math.cos(a.h) * look];
    Object.assign(pose.position, { x: car.x - fx * 6.5, z: car.z - fz * 6.5 });
    Object.assign(pose.target, { x: car.x + fx * 4, z: car.z + fz * 4 });
    if (call && f === 60) pursuit.call();
    pursuit.frame(DT, { car, vx: (car.x - was.x) / DT, vz: (car.z - was.z) / DT, pose, allowed: allowed(t), bidden });
    for (const e of pursuit.events) seen[e.what].push({ ...e, t });
    each(t, pursuit, car, pose);
  }
  return { pursuit, car, seen };
}
function there(p) {
  return p.riders.filter((r) => r.mode !== "gone");
}
/** In front of the lens, whether or not a wall stands between. */
const inView = (r, { position: p, target: q }) => {
  const [dx, dz, lx, lz] = [r.x - p.x, r.z - p.z, q.x - p.x, q.z - p.z];
  return (dx * lx + dz * lz) / (Math.hypot(dx, dz) * Math.hypot(lx, lz)) > 0.6;
};


test("they come by themselves after forty five seconds of fast driving, and not again for three minutes", () => {
  const { seen } = drive({ seconds: 400, speed: () => 27 });
  assert.equal(seen.begin.length, 2, JSON.stringify(seen.begin));
  // (Corners are taken slower than 70 km/h and do not count.)
  assert.ok(seen.begin[0].t > FIRST && seen.begin[0].t < FIRST * 2.2, `first at ${seen.begin[0].t}`);
  const rest = seen.begin[1].t - seen.lost[0].t;
  assert.ok(rest > AGAIN[0] - 1 && rest < AGAIN[1] + 25, `again after ${rest}`);
});

test("slow driving never brings them, B does at once", () => {
  assert.equal(drive({ seconds: 120, speed: () => 15 }).seen.begin.length, 0);
  const { seen } = drive({ seconds: 8, call: true });
  assert.ok(seen.begin[0].t < 3);
});

test("in the story they come only when they are called", () => {
  assert.equal(drive({ seconds: 200, bidden: true }).seen.begin.length, 0);
  const { seen } = drive({ seconds: 8, call: true, bidden: true });
  assert.equal(seen.begin.length, 1);
  assert.ok(seen.begin[0].t < 3);
});

test("never on foot or in the garage: B is not heard, and a chase is called off", () => {
  assert.equal(drive({ seconds: 20, call: true, allowed: () => false }).seen.begin.length, 0);
  const { seen, pursuit } = drive({ seconds: 60, call: true, allowed: (t) => t < 12 });
  assert.equal(seen.begin.length, 1);
  assert.equal(seen.lost.length, 0, "no word for a chase the player walked away from");
  assert.equal(there(pursuit).length, 0);
});

test("neither ever appears or goes while the lens is on him", () => {
  // Looking ahead, and the view dragged right round to look back at them.
  for (const look of [1, -1]) for (const seed of [1, 2, 3, 4]) {
    let was = [];
    drive({ seconds: 100, call: true, seed, look, each: (t, p, car, pose) => {
      const now = there(p);
      for (const r of now) if (!was.includes(r)) assert.ok(!inView(r, pose) || nav.sight(pose.position, { x: r.x, y: r.y + 1.2, z: r.z }, 0.2) < 0.98, `appears in view at ${t.toFixed(1)}`);
      for (const r of was) if (!now.includes(r)) assert.ok(!inView(r, pose) || nav.sight(pose.position, { x: r.x, y: r.y + 1.2, z: r.z }, 0.2) < 0.98 || Math.hypot(r.x - pose.position.x, r.z - pose.position.z) > 90, `goes in view at ${t.toFixed(1)}`);
      was = now;
    } });
  }
});

test("behind it they sit 9 to 16 metres off, one a side, on the street and never too fast", () => {
  for (const speed of [18, 27, 40]) {
    const gaps = [];
    let sides = 0;
    let frames = 0;
    let lean = 0;
    drive({ seconds: 75, call: true, seed: speed, speed: () => speed, each: (t, p) => {
      for (const r of there(p)) {
        assert.ok(r.v <= TOP + 1e-6, `${r.v * 3.6} km/h`);
        assert.ok(Math.abs(r.lean) <= LEAN + 1e-6 || r.mode === "down");
        assert.ok(nav.fits(r.x, r.z, 0.25, r.y, CAR, 0.8), `in a wall at ${r.x},${r.z}`);
        if (r.mode === "ride" && p.clock > 8) gaps.push(r.gap);
        lean = Math.max(lean, Math.abs(r.lean));
      }
      const [a, b] = p.riders;
      if (p.phase !== "on" || p.clock < 8 || a.mode !== "ride" || b.mode !== "ride") return;
      frames++;
      if (a.want * b.want < 0) sides++;
    } });
    gaps.sort((a, b) => a - b);
    const within = gaps.filter((g) => g >= 8.5 && g <= 17).length / gaps.length;
    assert.ok(within > 0.6, `at ${speed} m/s only ${within.toFixed(2)} of the time (${gaps[gaps.length >> 1].toFixed(1)} m)`);
    assert.ok(sides / frames > 0.8, `one a side ${(sides / frames).toFixed(2)} of the time`);
    assert.ok(lean > LEAN * 0.9, "they lean hard into a corner");
  }
});

test("each comes level from his own side and strikes its flank once", () => {
  let blows = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    let levels = 0;
    let was = null;
    const { seen } = drive({ line: avenue, seconds: 34, call: true, seed, speed: () => 20, each: (t, p) => {
      const now = p.riders.find((r) => r.mode === "level") ?? null;
      if (now && now !== was) levels++;
      was = now;
    } });
    blows += seen.strike.length;
    assert.ok(seen.strike.length <= levels, "more than one blow a pass");
    for (const e of seen.strike) {
      // (Up the avenue its left is -x: Tug from there, Heron from the other.)
      assert.equal(Math.sign(e.x - 1.85), e.n === 0 ? -1 : 1);
      assert.equal(Math.sign(e.nx), e.n === 0 ? 1 : -1, "it is pushed away from him");
    }
    for (let i = 1; i < seen.strike.length; i++) assert.ok(seen.strike[i].t - seen.strike[i - 1].t > 6);
  }
  assert.ok(blows >= 8, `${blows} blows in six drives`);
});

test("behind slow traffic, dabbing its brakes, it is still struck, and by the other where one is boxed in", () => {
  // (Forty two, and off it for a frame every second.)
  const dabs = (t) => (t % 1 < 0.04 ? 9 : 11.6);
  const { seen } = drive({ line: avenue, seconds: 45, speed: dabs, call: true });
  assert.ok(seen.strike.length >= 3, `${seen.strike.length} blows`);
  // A row of cars all along its left: every blow is from its right.
  const car = { x: 1.85 };
  const yielding = { overlaps: (x) => x < car.x - 1.4, push: () => false };
  const boxed = drive({ line: avenue, seconds: 45, speed: dabs, call: true, yielding });
  assert.ok(boxed.seen.strike.length >= 2, `${boxed.seen.strike.length} blows, boxed in`);
  assert.ok(boxed.seen.strike.every((e) => e.n === 1));
});

test("swerved into, he goes down in a slide and is gone once out of sight", () => {
  // Straight at whoever draws level.
  let at = 0;
  const shove = (t, p, aside) => {
    const r = p.riders.find((q) => q.mode === "level" && Math.abs(q.gap) < 1.5);
    if (r && !at) at = t;
    return at && t - at < 0.5 ? aside + (p.riders.find((q) => q.mode === "level" || q.mode === "down")?.n ? 1 : -1) * 4.5 * DT : aside;
  };
  let slid = 0;
  const { seen, pursuit } = drive({ line: avenue, seconds: 34, call: true, seed: 2, speed: () => 20, shove, each: (t, p) => {
    for (const r of p.riders) if (r.mode === "down") slid = Math.max(slid, Math.abs(r.lean));
  } });
  assert.ok(seen.down.length >= 1);
  assert.ok(slid > 1.2, "right over on his side");
  assert.equal(pursuit.riders[seen.down[0].n].mode, "gone");
  assert.ok(!seen.strike.some((e) => e.n === seen.down[0].n && e.t > seen.down[0].t));
});

test("steered into with the S4's own steering, either of them goes down", () => {
  for (const n of [0, 1]) for (const speed of [14, 23, 33]) {
    const vehicle = createVehicle(nav);
    const { car } = vehicle;
    const pursuit = createPursuit({ nav, graph, random: dice(5) });
    const pose = { position: { x: 0, y: 2, z: 0 }, target: { x: 0, y: 1, z: 0 } };
    const v = { x: 0, z: 0 };
    vehicle.place(0, -230, Math.PI, 0);
    pursuit.enter(car);
    let from = 0;
    let down = false;
    for (let t = 0; t < 14 && !down; t += DT) {
      const r = pursuit.riders[n];
      if (pursuit.phase === "on" && r.mode === "ride" && r.gap < 16 && !from) Object.assign(r, { mode: "level", t: 0, beside: 0, stay: 2.2, struck: false });
      if (r.mode === "level" && Math.abs(r.gap) < 1) from ||= t;
      const straight = -3 * Math.atan2(Math.sin(car.heading - Math.PI), Math.cos(car.heading - Math.PI));
      vehicle.step(DT, { throttle: car.v < speed ? 0.8 : 0.2, brake: 0, steer: from ? (n ? -0.7 : 0.7) : Math.max(-1, Math.min(1, straight)), hand: false });
      vehicle.velocity(v);
      pose.position.z = car.z + 6.5;
      pose.target.z = car.z - 4;
      if (t > 1.5 && t < 1.5 + DT) pursuit.call();
      pursuit.frame(DT, { car, vx: v.x, vz: v.z, pose });
      down = pursuit.events.some((e) => e.what === "down" && e.n === n);
    }
    assert.ok(down, `${n ? "Heron" : "Tug"} at ${speed} m/s`);
  }
});

test("it ends after seventy five seconds, and with both of them gone", () => {
  for (const seed of [3, 4, 5]) {
    const { seen, pursuit } = drive({ seconds: 100, call: true, seed });
    assert.equal(seen.lost.length, 1);
    assert.ok(seen.lost[0].t - seen.begin[0].t <= LONGEST + 0.1);
    assert.equal(there(pursuit).length, 0);
    assert.equal(pursuit.phase, "off");
  }
});

test("left 120 metres behind for four seconds, they are lost", () => {
  // (Far faster than they can ride, over a plain with nothing on it.)
  const plain = { fits: () => true, floor: () => 0, ground: () => 0, resolve: () => 0, sight: () => 1 };
  const line = Array.from({ length: 4000 }, (_, i) => ({ x: 0, z: i, h: 0, bend: false }));
  const { seen } = drive({ map: plain, line, seconds: 40, call: true, speed: (t) => (t < 9 ? 25 : 80) });
  assert.equal(seen.lost.length, 1);
  assert.ok(seen.lost[0].t > 13 && seen.lost[0].t < 30);
});

test("with reduced motion they ride straight and still draw level", () => {
  let level = false;
  let weave = 0;
  drive({ line: avenue, seconds: 34, call: true, seed: 3, speed: () => 20, reduced: true, each: (t, p) => {
    for (const r of p.riders) {
      if (r.mode === "level") level = true;
      if (r.mode === "ride" && p.clock > 6 && Math.abs(r.gap) > 6 && Math.abs(r.want) > 0.1) weave = Math.max(weave, Math.abs(Math.abs(r.want) - 2.4));
    }
  } });
  assert.ok(level);
  assert.ok(weave < 1.4, `${weave}`);
});

test("the two are one model of few triangles, every part on its joint", () => {
  const g = bikersModel();
  const { position, aPart, aKind, aHull } = g.attributes;
  assert.ok(position.count / 3 < 11000, `${position.count / 3} triangles`);
  assert.equal(JOINTS.length, 2);
  const box = [0, 1].map(() => ({ x: 0, top: 0, long: [0, 0] }));
  for (let i = 0; i < position.count; i++) {
    const part = aPart.getX(i);
    assert.ok(part >= 0 && part < PARTS.length * 2 && aKind.getX(i) < KINDS.length);
    assert.ok(Number.isFinite(aHull.getX(i)));
    const b = box[Math.floor(part / PARTS.length)];
    if (part % PARTS.length > 1) {
      if (part % PARTS.length < 4) b.top = Math.max(b.top, position.getY(i));
      continue;
    }
    b.x = Math.max(b.x, Math.abs(position.getX(i)));
    b.long = [Math.min(b.long[0], position.getZ(i)), Math.max(b.long[1], position.getZ(i))];
  }
  const [tug, heron] = box;
  for (const b of box) assert.ok(b.long[1] - b.long[0] > 2 && b.long[1] - b.long[0] < 2.6, "about 2.3 m long");
  // Told apart by outline: one wide and low, the other narrow and tall.
  assert.ok(heron.top > tug.top * 1.4, `${heron.top} over ${tug.top}`);
  assert.ok(tug.x > heron.x * 1.2, `${tug.x} beside ${heron.x}`);
  assert.ok(TIPS[0].y < 0.1, "the sign's corner is on the road");
  assert.ok(TIPS[1].y > heron.top, "the barrier arm stands over the crest");
});

test("the screen's outline is closed inside its own size, and its bars fill as they close in", () => {
  for (const [x, y] of OUTLINE) assert.ok(x >= 0 && x <= REAR.width && y >= 0 && y <= REAR.height);
  assert.equal(REAR.width, 420);
  assert.equal(barsLit(99), 0);
  assert.equal(barsLit(2), BARS);
  for (let far = 3; far < 24; far++) assert.ok(barsLit(far) >= barsLit(far + 1));
  assert.equal(dropAt(1), REAR.top);
  assert.ok(dropAt(0) + REAR.height < 0, "put away it is clear of the picture");
});

test("they have words of their own to come and go with, and a key", () => {
  for (const list of [COMING, LOST]) {
    assert.ok(list.length > 1);
    for (const word of list) {
      assert.ok(WORDS[word] && wordShape(word).getAttribute("position").count > 0);
      assert.ok(!HITS.includes(word) && !LIFTS.includes(word));
    }
  }
  assert.equal(ROAM.fight, "Fight");
  assert.ok(ROAM_CONTROLS.some((c) => c.keys.includes("B")));
});

test("every street they can peel off down has room for them, all the way they ride it", () => {
  const ways = streets(graph);
  assert.ok(ways.length >= 8, `${ways.length} junctions`);
  const shut = [];
  for (const j of ways) {
    for (const e of j.out) {
      // (peel: his lane, right of its way, to ten metres short of its end.)
      let bad = 0;
      let n = 0;
      for (let d = 12; d < Math.min(e.long - 10, 150); d++) {
        const x = j.x + e.dx * d - e.dz * e.right;
        const z = j.z + e.dz * d + e.dx * e.right;
        n++;
        if (!nav.fits(x, z, 0.6, 0, CAR, 0.8)) bad++;
      }
      if (bad > n * 0.05) shut.push(`${j.x},${j.z} going ${e.dx.toFixed(0)},${e.dz.toFixed(0)}: ${bad} of ${n} m`);
    }
  }
  assert.deepEqual(shut, []);
});
