// test/drive-corner.test.mjs: Space takes a street corner, and W with the
// wheel held is not carried off for ever (src/braindance/roam/vehicle.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createNav } from "../src/braindance/roam/nav.js";
import { unpackNav } from "../src/braindance/roam/nav-pack.js";
import { navUrl } from "../src/data/nav-asset.js";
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
    assert.ok(q.along < 34 && q.across < 24, `${kmh}: ${q.along.toFixed(0)} m along, ${q.across.toFixed(0)} across`);
    assert.ok(q.kmh > kmh * 0.7 && q.kmh < kmh * 1.1, `${kmh}: ${q.kmh.toFixed(0)} out`);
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

const nav = createNav(unpackNav(Uint8Array.from(gunzipSync(readFileSync(new URL(`../public${navUrl.split("?")[0]}`, import.meta.url)))).buffer));
nav.open(~0);

/** East off the avenue at the bazaar at `kmh`, by a driver who holds the
 *  wheel hard over till the S4 is round, thrown 20 to 40 m before: the throws
 *  that hit nothing, each with how far over it came once out of the corner
 *  (metres to its own side of the middle, at the least). */
const thrown = (kmh) => {
  const clean = [];
  for (let early = 20; early <= 40; early++) {
    const vehicle = createVehicle(nav);
    const { car } = vehicle;
    vehicle.place(1.85, -124, Math.PI, 0);
    vehicle.push(0, -kmh / 3.6);
    let stage = 0;
    let knock = 0;
    let own = Infinity;
    for (let n = 0; n < 360 && car.x < 40; n++) {
      if (!stage && car.z < -179 + early) stage = 1;
      if (stage === 1 && car.slip > 0.45) stage = 2;
      const travel = Math.PI - (car.heading - Math.atan2(car.slide, car.v));
      if (stage === 2 && Math.PI / 2 - travel < 0.24) stage = 3;
      const off = Math.PI / 2 - car.heading;
      const steer = !stage ? 0 : stage < 3 ? -1 : car.slip > 0.16 ? 0 : Math.max(-1, Math.min(1, off * 3));
      vehicle.step(1 / 60, { throttle: 1, brake: 0, steer, hand: stage === 1 });
      knock = Math.max(knock, car.knock);
      if (car.x > 14) own = Math.min(own, car.z + 179);
    }
    if (knock < 1.5 && car.x >= 40) clean.push({ early, own });
  }
  return clean;
};

test("on the city's own map, a corner thrown early or late is still taken clean", () => {
  const clean = thrown(95);
  assert.ok(clean.length >= 10, `clean from ${clean.map((q) => q.early)}`);
});

test("a fast one comes out on its own side of the street, and not among the cars coming the other way", () => {
  for (const kmh of [95, 110, 130]) {
    const own = thrown(kmh).filter((q) => q.own > 0);
    assert.ok(own.length >= 12, `${kmh}: ${own.length} of 21`);
  }
});

/** East off the avenue at the south junction with W held and the wheel alone,
 *  turned this many metres before it: the hardest knock, the least speed and
 *  how often its brakes came on, or null if it never got round. */
const onTyres = (kmh, early) => {
  const vehicle = createVehicle(nav);
  const { car } = vehicle;
  vehicle.place(1.85, -54, 0, 0);
  vehicle.push(0, kmh / 3.6);
  let [knock, least, brakes, was] = [0, 999, 0, 0];
  for (let n = 0; n < 480 && car.x < 40; n++) {
    const off = Math.PI / 2 - car.heading;
    vehicle.step(1 / 60, { throttle: 1, brake: 0, steer: car.z < 1 - early ? 0 : off > 0.2 ? 1 : Math.max(-1, Math.min(1, off * 3)), hand: false });
    knock = Math.max(knock, car.knock);
    least = Math.min(least, car.v * 3.6);
    if (car.brake && !was) brakes++;
    was = car.brake;
  }
  return car.x >= 40 ? { knock, least, brakes } : null;
};

test("W and the wheel held take a street corner clean at any speed: one dab of its brakes, and round", () => {
  for (const kmh of [50, 80, 110]) {
    const clean = [];
    for (let early = 18; early <= 40; early++) {
      const q = onTyres(kmh, early);
      if (q && q.knock < 1.5 && q.least > 40 && q.brakes <= 1) clean.push(early);
    }
    assert.ok(clean.length >= 8, `${kmh}: clean from ${clean}`);
  }
});

test("a change of lane is never braked for, and nor is a street with no way off it", () => {
  const brakes = (z, held) => {
    const vehicle = createVehicle(nav);
    vehicle.place(1.85, z, Math.PI, 0);
    vehicle.push(0, -28);
    let on = false;
    for (let n = 0; n < 45; n++) {
      vehicle.step(1 / 60, { throttle: 1, brake: 0, steer: n < held ? 1 : 0, hand: false });
      on ||= Boolean(vehicle.car.brake);
    }
    return on;
  };
  // (A tap, all down the avenue; and held for longer, well short of the bazaar.)
  for (let z = -20; z > -500; z -= 6) assert.ok(!brakes(z, 7), `a tap at ${z}`);
  for (let z = -40; z > -100; z -= 6) assert.ok(!brakes(z, 20), `held at ${z}`);
});

test("nose first into a wall, W alone has it off along it", () => {
  let stuck = 0;
  let n = 0;
  for (let z = -40; z > -170; z -= 10) for (const h of [Math.PI / 2, -Math.PI / 2, 2, -2]) {
    const vehicle = createVehicle(nav);
    const { car } = vehicle;
    vehicle.place(1.85, z, h, 0);
    vehicle.push(Math.sin(h) * 14, Math.cos(h) * 14);
    let hit = null;
    for (let f = 0; f < 480; f++) {
      vehicle.step(1 / 60, { throttle: 1, brake: 0, steer: 0, hand: false });
      if (!hit && car.knock > 5) hit = { x: car.x, z: car.z, f };
      if (hit && f - hit.f > 180) break;
    }
    if (!hit) continue;
    n++;
    if (Math.hypot(car.x - hit.x, car.z - hit.z) < 4) stuck++;
  }
  assert.ok(n > 20 && stuck <= n * 0.1, `${stuck} of ${n} still there after 3 s`);
});

test("coming round off a wall, the wheel turned the other way early on is obeyed", () => {
  // The avenue's west side, met nearly square; which way it ends up along it.
  const ends = (first, then) => {
    const vehicle = createVehicle(nav);
    const { car } = vehicle;
    vehicle.place(1.85, -100, -Math.PI / 2, 0);
    vehicle.push(-14, 0);
    let hit = -1;
    for (let f = 0; f < 480; f++) {
      vehicle.step(1 / 60, { throttle: 1, brake: 0, steer: hit < 0 ? 0 : f - hit < 12 ? first : f - hit < 80 ? then : 0, hand: false });
      if (hit < 0 && car.knock > 5) hit = f;
      if (hit >= 0 && f - hit > 110) break;
    }
    assert.ok(hit >= 0, "it met the wall");
    return Math.sign(Math.cos(car.heading));
  };
  assert.equal(ends(1, 1), -ends(-1, -1), "each way as it is held");
  assert.equal(ends(-1, 1), ends(1, 1));
  assert.equal(ends(1, -1), ends(-1, -1));
});

/** W and the wheel held from the right-hand lane of the plaza street, going
 *  east at `kmh` (`hand`: Space as well), until it goes the other way. */
const back = (kmh, { hand = false, hold = Infinity, x = 55, upTo = 4 } = {}) => {
  const vehicle = createVehicle(nav);
  const { car } = vehicle;
  vehicle.place(x, -175.8, Math.PI / 2);
  vehicle.push(kmh / 3.6, 0);
  let knock = 0;
  for (let n = 0; n < upTo * 60; n++) {
    vehicle.step(1 / 60, { throttle: 1, brake: 0, steer: n / 60 < hold ? 1 : 0, hand: hand && n / 60 < 0.8 });
    knock = Math.max(knock, car.knock);
    const by = car.heading - Math.PI / 2;
    if (by > Math.PI - 0.15 && car.v > 7) return { s: n / 60, knock, by };
  }
  return { s: Infinity, knock, by: car.heading - Math.PI / 2 };
};

test("with no corner there, W and the wheel held turn it round in the street, and Space does at a crawl", () => {
  for (const kmh of [20, 45, 60]) {
    const b = back(kmh);
    assert.ok(b.s < 2.2 && b.knock < 1.5, `${kmh}: ${JSON.stringify(b)}`);
  }
  const b = back(25, { hand: true });
  assert.ok(b.s < 2 && b.knock < 1.5, JSON.stringify(b));
  // (Thrown at 80 it slides across the street first, and is not left there.)
  const fast = back(80, { hand: true });
  assert.ok(fast.s < 3 && fast.knock < 6, JSON.stringify(fast));
});

test("held on after it is round, it goes on up the street and not round again", () => {
  const vehicle = createVehicle(nav);
  const { car } = vehicle;
  vehicle.place(55, -175.8, Math.PI / 2);
  vehicle.push(12, 0);
  for (let n = 0; n < 114; n++) vehicle.step(1 / 60, { throttle: 1, brake: 0, steer: 1, hand: false });
  assert.ok(Math.abs(car.heading - 1.5 * Math.PI) < 0.35 && car.v > 6, `${car.heading} at ${car.v}`);
});

test("a change of lane never turns it round", () => {
  for (const kmh of [45, 80, 120]) for (const hold of [0.2, 0.3, 0.4]) {
    const b = back(kmh, { hold, upTo: hold + 0.6 });
    assert.ok(b.by < 0.6, `${kmh} held ${hold}: ${JSON.stringify(b)}`);
  }
});
