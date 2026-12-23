// src/braindance/roam/chase-bikers.js: Roadworks, two bikers, on the S4's tail.
//
// They ride where the S4 has been: its own way down the street is kept as a
// line of crumbs, and each of them steers for a point on it a little ahead
// of himself and off to his side, with a lean and a grip of his own. So they
// come round every corner it came round, off every wall (nav.js) and past
// every car (yield.js), and lose ground where it was driven better than they
// can ride. Beside the S4 the line is run on past its nose.
//
// createPursuit is the riding: plain numbers, no drawing. createChaseBikers
// is that with the two of them drawn (src/world/bikers.js) and heard
// (bike-sounds.js), and the rear-view screen (rear.js).
import * as THREE from "three";
import { SCRAPE, SHADOW, SPARK, createBikers } from "../../world/bikers.js";
import { set } from "../store.js";
import { createBikeSounds } from "./bike-sounds.js";
import { CAR } from "./nav.js";
import { createRear } from "./rear.js";
import { groundStreets } from "./guide.js";

const G = 9.81;
const DEG = Math.PI / 180;
const TWOS = 1 / 12;
export const TOP = 190 / 3.6; // m/s, the most they do
export const LEAN = 40 * DEG;
const PULL = 11; // m/s2, away
const STOP = 15; // and on the brakes
const HOLD = 12.5; // m/s2 across, all their tyres have
const BENDS = 10; // and what they take a corner at
export const FIRST = 45; // seconds over FAST before they first come
const FAST = 70 / 3.6;
export const AGAIN = [180, 240]; // seconds between one chase and the next
export const LONGEST = 75;
export const LOST = { far: 120, for: 4 };
const GAPS = [10.5, 14]; // metres behind it, Tug's and Heron's
const HOME = [-1, 1]; // the side each fights from: its left, its right
const WIDE = 2.4; // metres off its line they ride
const BESIDE = 2.2; // and when level
// The S4 as they can touch it: half its length and width and half a bike's.
const TOUCH = { along: 3.1, across: 1.34 };
const SHOVED = 1.9; // m/s across that puts him down
const RAMMED = 7; // and along
const REACT = 0.5; // seconds before he sees it turn

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const toward = (v, to, step) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));

/** Where the S4 has been, by the metre. */
export function createTrail(nav) {
  const pts = [];
  const way = { x: 0, z: 1 };
  let head = 0;
  let car = null;
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const raw = (s, out) => {
    const last = pts[pts.length - 1];
    if (s >= last.s) {
      const e = s - last.s;
      const d = head - last.s;
      if (e < d) {
        const t = e / d;
        out.x = last.x + (car.x - last.x) * t;
        out.y = last.y + (car.y - last.y) * t;
        out.z = last.z + (car.z - last.z) * t;
      } else {
        out.x = car.x + way.x * (e - d);
        out.y = car.y;
        out.z = car.z + way.z * (e - d);
      }
      return out;
    }
    let lo = 0;
    let hi = pts.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (pts[mid].s <= s) lo = mid;
      else hi = mid;
    }
    const a = pts[lo];
    const b = pts[hi];
    const t = Math.max(0, (s - a.s) / (b.s - a.s || 1));
    out.x = a.x + (b.x - a.x) * t;
    out.y = a.y + (b.y - a.y) * t;
    out.z = a.z + (b.z - a.z) * t;
    return out;
  };
  const one = { x: 0, y: 0, z: 0 };
  const two = { x: 0, y: 0, z: 0 };
  const trail = {
    get head() {
      return head;
    },
    get tail() {
      return pts[0].s;
    },
    /** A fresh line: straight back from where it stands, as far as there is
     *  road. */
    reset(at) {
      car = at;
      way.x = Math.sin(at.heading);
      way.z = Math.cos(at.heading);
      pts.length = 0;
      let y = at.y;
      const back = [];
      for (let d = 1; d <= 110; d++) {
        const x = at.x - way.x * d;
        const z = at.z - way.z * d;
        const h = nav.floor(x, z, y, CAR, 0.75);
        if (h !== h) break;
        y = h;
        back.push({ x, y, z, s: -d });
      }
      pts.push(...back.reverse(), { x: at.x, y: at.y, z: at.z, s: 0 });
      head = 0;
    },
    /** One frame of the car, going (vx, vz). False if it was picked up and
     *  put down somewhere else. */
    follow(at, vx, vz) {
      if (!pts.length || far(at, pts[pts.length - 1]) > 14) {
        trail.reset(at);
        return false;
      }
      car = at;
      const v = Math.hypot(vx, vz);
      const back = vx * Math.sin(at.heading) + vz * Math.cos(at.heading) < 0;
      way.x = v > 4 && !back ? vx / v : Math.sin(at.heading);
      way.z = v > 4 && !back ? vz / v : Math.cos(at.heading);
      // Backing up takes the line in again.
      while (pts.length > 3 && far(at, pts[pts.length - 2]) < far(pts[pts.length - 1], pts[pts.length - 2]) - 0.4) pts.pop();
      const last = pts[pts.length - 1];
      const d = far(at, last);
      head = last.s + d;
      if (d >= 1) pts.push({ x: at.x, y: at.y, z: at.z, s: head });
      if (pts.length > 420) pts.splice(0, 60);
      return true;
    },
    /** The line `s` metres along: where, and which way it runs. */
    at(s, out) {
      raw(s + 1.5, one);
      raw(s - 1.5, two);
      const l = far(one, two) || 1;
      out.tx = (one.x - two.x) / l;
      out.tz = (one.z - two.z) / l;
      return raw(s, out);
    },
  };
  return trail;
}

/** A line of points laid down once (a side street), read as the trail is. */
function fixedWay(points) {
  let s = 0;
  const pts = points.map((p, i) => {
    if (i) s += Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z);
    return { ...p, s };
  });
  return {
    end: s,
    at(at, out) {
      let i = 1;
      while (i < pts.length - 1 && pts[i].s < at) i++;
      const [a, b] = [pts[i - 1], pts[i]];
      const l = b.s - a.s || 1;
      const t = (at - a.s) / l;
      out.x = a.x + (b.x - a.x) * t;
      out.y = NaN;
      out.z = a.z + (b.z - a.z) * t;
      out.tx = (b.x - a.x) / l;
      out.tz = (b.z - a.z) / l;
      return out;
    },
  };
}

/** The streets that meet at each junction, on the ground. */
export function streets(graph) {
  const nodes = new Map((graph?.nodes ?? []).map((n) => [n.id, { x: n.x, z: n.z, out: [] }]));
  for (const e of graph ? groundStreets(graph) : []) {
    for (const [a, b] of [[e.from, e.to], [e.to, e.from]]) {
      const [from, to] = [nodes.get(a), nodes.get(b)];
      if (!from || !to) continue;
      const long = Math.hypot(to.x - from.x, to.z - from.z);
      const [dx, dz] = [(to.x - from.x) / long, (to.z - from.z) / long];
      // Its lane going that way: how far to the right of the middle.
      const lane = e.lanes.find((l) => l.toward === b);
      const right = Math.abs(lane?.offset ?? 2);
      from.out.push({ dx, dz, long, right });
    }
  }
  return [...nodes.values()].filter((n) => n.out.length > 1);
}

/**
 * The chase. `nav` the ground, `yielding` the traffic (or null), `graph` the
 * roads. What happened in a frame is in `events`: "begin", "lost", "strike",
 * "down", each with where.
 */
export function createPursuit({ nav, graph = null, yielding = null, reduced = false, random = Math.random }) {
  const trail = createTrail(nav);
  const junctions = streets(graph);
  const events = [];
  const rider = (n) => ({
    n, mode: "gone", x: 0, y: 0, z: 0, h: 0, v: 0, vx: 0, vz: 0, s: 0, gap: 0, off: 0, want: 0, side: HOME[n], lean: 0, turn: 0, slope: 0,
    raise: 0, swing: 0, look: 0, t: 0, held: 0, struck: false, way: null, wobble: 9, fall: 0, spin: 0, drop: 1, rest: 0, unseen: 0, astray: false,
  });
  const riders = [rider(0), rider(1)];
  const at = { x: 0, y: 0, z: 0, tx: 0, tz: 1 };
  const on_ = { ...at };
  const p = { x: 0, z: 0 };
  let phase = "off"; // "off" | "on" | "leaving"
  let clock = 0; // of this chase
  let fast = 0;
  let wait = Infinity;
  let asked = 0; // seconds a call is still waited on
  let away = 0;
  let attack = 0;
  let turnOf = 0;
  let swap = 0;
  let swapped = false;
  let facing = null; // the way it pointed a frame ago
  let straight = 0; // seconds it has held a straight line for
  let slowing = 0; // and been hard on its brakes
  let turning = 0; // or turned for
  let before = 0; // and the way it was going until then
  let pace = 0; // and how fast it went
  let met = false; // they have been on its tail
  const between = ([a, b]) => a + (b - a) * random();

  const fits = (x, z, y) => nav.fits(x, z, 0.55, y, CAR, 0.7) && !yielding?.overlaps(x, z, 0.7, y);
  /** Whether he could be `off` metres to the right of the line at `s`. */
  const roomAt = (way, s, off, y) => {
    way.at(s, on_);
    const x = on_.x - on_.tz * off;
    const z = on_.z + on_.tx * off;
    const near = on_.y === on_.y ? on_.y : y;
    return fits(x, z, near);
  };
  const out = [0, 0, 0, 0, 0, 0];
  /** The nearest to `want` he can be all the way ahead, or null. */
  const pick = (r, way, want, limit) => {
    out[0] = want;
    out[1] = want * 0.55;
    out[2] = want + Math.sign(want || 1) * 1.7;
    out[3] = 0;
    out[4] = -want * 0.6;
    out[5] = -want;
    for (const off of out) {
      let clear = true;
      for (const t of [0.12, 0.3, 0.55, 0.85]) {
        const d = Math.max(t * 5, r.v * t);
        if (d > limit) break;
        if (!roomAt(way, r.s + d, off, r.y)) {
          clear = false;
          break;
        }
      }
      if (clear) return off;
    }
    return null;
  };

  /** The camera can see him there. */
  const seen = (x, y, z, pose) => {
    if (!pose) return false;
    const dx = x - pose.position.x;
    const dz = z - pose.position.z;
    const far = Math.hypot(dx, dz);
    if (far > 170) return false;
    const lx = pose.target.x - pose.position.x;
    const lz = pose.target.z - pose.position.z;
    const l = Math.hypot(lx, lz) || 1;
    if (far > 4 && (dx * lx + dz * lz) / (far * l) < 0.5) return false;
    return nav.sight ? nav.sight(pose.position, { x, y: y + 1.2, z }, 0.2) >= 0.98 : true;
  };

  const put = (r, x, y, z, h, s, v) => {
    Object.assign(r, { mode: "ride", x, y, z, h, s, v, gap: trail.head - s, vx: Math.sin(h) * v, vz: Math.cos(h) * v, side: HOME[r.n], off: HOME[r.n] * WIDE, want: 0, lean: 0, turn: 0, slope: 0, raise: 0, swing: 0, look: 0, t: 0, held: 0, struck: false, way: null, wobble: 9, fall: 0, spin: 0, rest: 0, unseen: 0, astray: false });
  };
  /** Both of them behind it, out of sight: round a corner it has passed if
   *  there is one, else back down its own line. False if there is nowhere. */
  const arrive = (pose, v4) => {
    const v = clamp(v4 + 6, 10, TOP);
    for (const j of junctions) {
      // Where its line passes this junction, if it does.
      let best = -1;
      for (let s = Math.max(trail.tail + 2, trail.head - 85); s < trail.head - 32; s += 3) {
        trail.at(s, at);
        if (Math.hypot(at.x - j.x, at.z - j.z) < 9) best = s;
      }
      if (best < 0) continue;
      trail.at(best, at);
      for (const e of j.out) {
        if (Math.abs(e.dx * at.tx + e.dz * at.tz) > 0.4) continue;
        // Coming the other way down it, two abreast.
        const places = riders.map((r, i) => {
          const d = 24 + i * 5;
          const side = 1.4 + i * 1.6;
          return { x: j.x + e.dx * d + e.dz * side, z: j.z + e.dz * d - e.dx * side };
        });
        const y = places.map((q) => nav.floor(q.x, q.z, at.y, CAR, 0.9));
        if (!places.every((q, i) => y[i] === y[i] && fits(q.x, q.z, y[i]) && !seen(q.x, y[i], q.z, pose))) continue;
        riders.forEach((r, i) => put(r, places[i].x, y[i], places[i].z, Math.atan2(-e.dx, -e.dz), best - 16 - i * 5, 13));
        return true;
      }
    }
    for (let back = 46; back < 108; back += 6) {
      const spots = riders.map((r, i) => {
        const s = trail.head - back - i * 5;
        if (s < trail.tail + 1) return null;
        trail.at(s, at);
        const off = HOME[i] * 1.6;
        const spot = { x: at.x - at.tz * off, y: at.y, z: at.z + at.tx * off, h: Math.atan2(at.tx, at.tz), s };
        return fits(spot.x, spot.z, spot.y) && !seen(spot.x, spot.y, spot.z, pose) ? spot : null;
      });
      if (!spots.every(Boolean)) continue;
      riders.forEach((r, i) => put(r, spots[i].x, spots[i].y, spots[i].z, spots[i].h, spots[i].s, v));
      return true;
    }
    return false;
  };

  /** Off down the next side street, if he is coming to one the S4 did not
   *  take. */
  const peel = (r, car) => {
    const fx = Math.sin(r.h);
    const fz = Math.cos(r.h);
    for (const j of junctions) {
      const ahead = (j.x - r.x) * fx + (j.z - r.z) * fz;
      const aside = (j.x - r.x) * -fz + (j.z - r.z) * fx;
      if (ahead < 5 || ahead > 40 || Math.abs(aside) > 12) continue;
      const ways = j.out.filter((e) => Math.abs(e.dx * fx + e.dz * fz) < 0.4 && e.long > 40 && (car.x - j.x) * e.dx + (car.z - j.z) * e.dz < 9);
      if (!ways.length) continue;
      const e = ways[(r.n + (random() < 0.5 ? 1 : 0)) % ways.length];
      // His lane there (right of its way), and the corner between.
      const lx = j.x - e.dz * e.right;
      const lz = j.z + e.dx * e.right;
      const turn = (lx - r.x) * fx + (lz - r.z) * fz;
      const cx = r.x + fx * turn;
      const cz = r.z + fz * turn;
      const cut = Math.min(9, Math.max(1, turn - 1));
      const points = [{ x: r.x, z: r.z }];
      for (let t = 0; t <= 1.001; t += 0.125) {
        const [a, b, c] = [(1 - t) * (1 - t), 2 * t * (1 - t), t * t];
        points.push({ x: a * (cx - fx * cut) + b * cx + c * (cx + e.dx * cut), z: a * (cz - fz * cut) + b * cz + c * (cz + e.dz * cut) });
      }
      points.push({ x: cx + e.dx * Math.min(e.long - 10, 150), z: cz + e.dz * Math.min(e.long - 10, 150) });
      r.way = fixedWay(points);
      r.s = 0;
      return true;
    }
    return false;
  };

  const down = (r, nx, nz, closing) => {
    r.mode = "down";
    r.t = 0;
    r.fall = 0;
    r.rest = 0;
    // Over away from what hit him, and thrown a little that way.
    r.drop = nx * Math.cos(r.h) - nz * Math.sin(r.h) >= 0 ? 1 : -1;
    r.vx += nx * closing * 0.7;
    r.vz += nz * closing * 0.7;
    r.spin = -r.drop * (1.3 + random());
    events.push({ what: "down", n: r.n, x: r.x, y: r.y, z: r.z });
  };

  /** He and the S4: whether they touch, and what comes of it. */
  const meet = (r, car, vx, vz) => {
    if (Math.abs(r.y - car.y) > 2) return;
    const fx = Math.sin(car.heading);
    const fz = Math.cos(car.heading);
    const dx = r.x - car.x;
    const dz = r.z - car.z;
    const along = dx * fx + dz * fz;
    const across = dx * -fz + dz * fx;
    const inA = TOUCH.along - Math.abs(along);
    const inB = TOUCH.across - Math.abs(across);
    if (inA <= 0 || inB <= 0) return;
    const flank = inB < inA;
    const nx = flank ? -fz * Math.sign(across || 1) : fx * Math.sign(along);
    const nz = flank ? fx * Math.sign(across || 1) : fz * Math.sign(along);
    const depth = flank ? inB : inA;
    r.x += nx * depth;
    r.z += nz * depth;
    const closing = (vx - r.vx) * nx + (vz - r.vz) * nz;
    if (r.mode !== "down" && closing > (flank ? SHOVED : RAMMED)) down(r, nx, nz, closing);
    else if (r.mode !== "down" && r.wobble > 1) r.wobble = 0;
  };

  /** Riding, by himself or level with it. */
  const ride = (r, dt, car, v4) => {
    const way = r.way ?? trail;
    // How far along the line he is.
    let best = Infinity;
    let s0 = r.s;
    for (let d = -2; d <= 6; d += 0.5) {
      way.at(r.s + d, at);
      const far = (at.x - r.x) ** 2 + (at.z - r.z) ** 2;
      if (far < best) {
        best = far;
        s0 = r.s + d;
      }
    }
    r.s = Math.max(s0, r.way ? 0 : trail.tail);
    r.gap = trail.head - r.s;

    // Where he wants to be: how far back, and how far to which side.
    const level = r.mode === "level";
    const weave = reduced || level ? 0 : 0.75 * Math.sin(clock * (0.9 + 0.23 * r.n) + r.n * 2.4);
    // (Beside it he keeps to the side he is on: nobody cuts in under it.)
    const beside = !r.way && r.mode !== "down" && Math.abs(r.gap) < 5.5 && Math.abs(r.y - car.y) < 2;
    const hand = Math.sign((r.x - car.x) * -Math.cos(car.heading) + (r.z - car.z) * Math.sin(car.heading)) || 1;
    const want = r.way ? 0 : level ? HOME[r.n] * BESIDE : beside ? hand * (turning > REACT ? 4 : BESIDE + 0.3) : r.side * WIDE + weave;
    const back = level ? 0.35 : THREE.MathUtils.lerp(6 + r.n * 3, GAPS[r.n] + (reduced ? 0 : 1.6 * Math.sin(clock * 0.37 + r.n)), clamp(v4 / 14, 0, 1));
    // (Not every frame: the road ahead is looked at fifteen times a second.)
    r.t += dt;
    r.held -= dt;
    if (r.held <= 0) {
      r.held = 0.066;
      let free = pick(r, way, want, r.way ? r.way.end - r.s : Infinity);
      if (beside && free !== null && free * hand < 1.6) free = null;
      r.stopped = free === null;
      if (free !== null) r.want = free;
    } else if (!r.stopped && Math.abs(r.want - want) < 0.8) r.want = want;
    r.off += (r.want - r.off) * (1 - Math.exp(-dt * 3.2));

    // How fast: its speed and what he has to make up, no more than the
    // corner ahead of him will hold, nor than he has.
    let most = TOP;
    for (let d = 1; d < 4 + (r.v * r.v) / (2 * STOP); d += 7) {
      way.at(r.s + d, at);
      way.at(r.s + d + 7, on_);
      const bend = Math.abs(wrap(Math.atan2(on_.tx, on_.tz) - Math.atan2(at.tx, at.tz))) / 7;
      most = Math.min(most, Math.sqrt(BENDS / Math.max(bend, 1e-3) + 1.7 * STOP * Math.max(0, d - 3)));
    }
    let to = r.way ? Math.min(26, Math.sqrt(16 * Math.max(0, r.way.end - 6 - r.s))) : v4 + clamp((r.gap - back) * (r.gap > back ? (level ? 1.3 : 0.75) : 1.1), -14, 17);
    if (phase === "leaving" && !r.way) to = Math.min(to, v4 * 0.55);
    if (r.stopped) to = Math.min(to, 5);
    // (Off down his own street he still does not ride into the back of it.)
    const ahead = (car.x - r.x) * Math.sin(r.h) + (car.z - r.z) * Math.cos(r.h);
    if (r.way && ahead > 0 && Math.hypot(car.x - r.x, car.z - r.z) < ahead + 1.2) to = Math.min(to, Math.max(0, v4 + (ahead - 6) * 1.3));
    to = clamp(to, 0, most);

    // The point he steers for.
    const far = clamp(r.v * 0.42, 4.5, 17);
    way.at(r.s + far, at);
    const off = Math.atan2(at.x - at.tz * r.off - r.x, at.z + at.tx * r.off - r.z);
    // (Beside it he goes straight on until he has seen it turn.)
    const caught = beside && turning > 0 && turning < REACT;
    const round = wrap((caught ? before : off) - r.h);
    // (Facing the wrong way: all but stopped, and round.)
    r.astray = Math.abs(round) > 1.2;
    if (r.astray) to = Math.min(to, 2.5);
    r.v = toward(r.v, to, (to > r.v ? (clock < 8 ? 1.5 : 1) * PULL * clamp(1.6 - r.v / TOP, 0.5, 1) : beside && !turning ? STOP * 1.6 : STOP) * dt);
    const hold = Math.min(2.6, HOLD / Math.max(r.v, 1));
    const turn = clamp((2 * Math.max(r.v, 5) * Math.sin(clamp(round, -1.5, 1.5))) / far, -hold, hold);
    r.turn += (turn - r.turn) * (1 - Math.exp(-dt * 11));
    r.h = wrap(r.h + r.turn * dt);
    r.wobble += dt;
    const shake = r.wobble < 0.9 ? 0.3 * Math.sin(r.wobble * 21) * (1 - r.wobble / 0.9) : 0;
    const lean = clamp(Math.atan((r.v * r.turn) / G) * 1.25, -LEAN, LEAN) * (reduced ? 0.6 : 1);
    r.lean = clamp(r.lean + (lean + shake - r.lean) * (1 - Math.exp(-dt * 9)), -LEAN, LEAN);
    r.vx = Math.sin(r.h) * r.v;
    r.vz = Math.cos(r.h) * r.v;
    r.x += r.vx * dt;
    r.z += r.vz * dt;
  };

  /** Down, and sliding on his side. */
  const slide = (r, dt) => {
    r.t += dt;
    // A wobble first, then over.
    if (r.t < 0.32) r.lean += (0.55 * Math.sin(r.t * 24) - r.lean) * (1 - Math.exp(-dt * 20));
    else {
      r.fall = Math.min(1, r.fall + dt * 3.2);
      r.lean += (r.drop * 84 * DEG - r.lean) * (1 - Math.exp(-dt * 11));
    }
    const v = Math.hypot(r.vx, r.vz);
    const left = Math.max(0, v - (r.fall ? 7.5 : 3) * dt);
    if (v > 0) {
      r.vx *= left / v;
      r.vz *= left / v;
    }
    r.v = left;
    r.h = wrap(r.h + r.spin * r.fall * Math.min(1, left / 9) * dt);
    r.x += r.vx * dt;
    r.z += r.vz * dt;
    r.raise = toward(r.raise, 0.35, dt * 3);
    r.swing = 0;
    if (left < 0.1) r.rest += dt;
  };

  /** Off the walls and the cars, and on the ground. */
  const settle = (r, dt) => {
    p.x = r.x;
    p.z = r.z;
    let hit = nav.resolve(p, 0.42, r.y, CAR, 0.7);
    if (yielding?.push(p, 0.45, r.y)) hit = Math.max(hit, nav.resolve(p, 0.42, r.y, CAR, 0.7) === 2 ? 2 : 1);
    if (hit) {
      const nx = p.x - r.x;
      const nz = p.z - r.z;
      const l = Math.hypot(nx, nz);
      if (hit === 2 || l > 2) {
        r.x -= r.vx * dt;
        r.z -= r.vz * dt;
        r.v *= Math.exp(-dt * 12);
        r.vx *= 0.5;
        r.vz *= 0.5;
      } else {
        r.x = p.x;
        r.z = p.z;
        if (l > 1e-5) {
          const into = Math.min(0, (r.vx * nx + r.vz * nz) / l);
          r.vx -= (into * nx) / l;
          r.vz -= (into * nz) / l;
          r.v = Math.min(r.v, Math.max(Math.hypot(r.vx, r.vz), r.mode === "down" ? 0 : 3));
          // Along it, not into it.
          if (r.mode !== "down" && !r.astray && into < -0.5) r.h = wrap(r.h + wrap(Math.atan2(r.vx, r.vz) - r.h) * (1 - Math.exp(-dt * 10)));
        }
      }
    }
    const g = nav.ground(r.x, r.z, r.y, CAR, 0.9);
    if (g === g) r.y += (g - r.y) * (1 - Math.exp(-dt * 20));
    const fx = Math.sin(r.h) * 0.75;
    const fz = Math.cos(r.h) * 0.75;
    const a = nav.ground(r.x + fx, r.z + fz, r.y, CAR, 0.9);
    const b = nav.ground(r.x - fx, r.z - fz, r.y, CAR, 0.9);
    const slope = a === a && b === b ? -Math.atan2(a - b, 1.5) : 0;
    r.slope += (slope - r.slope) * (1 - Math.exp(-dt * 12));
  };

  const finish = (at_, said = true) => {
    if (phase !== "on") return;
    phase = "leaving";
    clock = 0;
    wait = between(AGAIN);
    if (said) events.push({ what: "lost", x: at_.x, y: at_.y, z: at_.z });
    for (const r of riders) if (r.mode === "level") r.mode = "ride";
  };

  return {
    riders,
    trail,
    events,
    get phase() {
      return phase;
    },
    /** Seconds of this chase. */
    get clock() {
      return clock;
    },
    /** B: they come now, or as soon as there is somewhere to come from. */
    call() {
      if (phase === "off") asked = 6;
    },
    /** Nobody there. (They will not be back at once.) */
    clear() {
      phase = "off";
      asked = away = 0;
      for (const r of riders) r.mode = "gone";
      events.length = 0;
      wait = fast < FIRST ? Infinity : Math.max(Number.isFinite(wait) ? wait : 0, 60);
    },
    /** From the start: a new visit to free roam. */
    enter(car) {
      phase = "off";
      asked = away = fast = 0;
      wait = Infinity;
      for (const r of riders) r.mode = "gone";
      events.length = 0;
      trail.reset(car);
    },
    /**
     * One frame. `car` going (vx, vz), the camera's `pose`; `allowed` false
     * on foot and in the garage; `bidden` true where they only come when they
     * are called, and never by themselves.
     */
    frame(dt, { car, vx = 0, vz = 0, pose = null, allowed = true, bidden = false }) {
      events.length = 0;
      if (dt <= 0) return;
      const v4 = Math.max(0, vx * Math.sin(car.heading) + vz * Math.cos(car.heading));
      if (!trail.follow(car, vx, vz) && phase !== "off") {
        // It was put down somewhere else: they are somewhere behind there.
        if (phase !== "on" || !arrive(pose, v4)) this.clear();
      }
      if (phase === "off") {
        asked = Math.max(0, asked - dt);
        if (!allowed || (bidden && !asked)) return;
        if (v4 > FAST) fast += dt;
        wait -= dt;
        const due = wait === Infinity ? fast >= FIRST : wait <= 0 && v4 > FAST * 0.7;
        if (!(asked > 0 || due) || !arrive(pose, v4)) return;
        phase = "on";
        clock = asked = away = 0;
        fast = Math.max(fast, FIRST);
        attack = 6 + 4 * random();
        swap = 9 + 5 * random();
        turnOf = random() < 0.5 ? 0 : 1;
        swapped = met = false;
        events.push({ what: "begin", x: car.x, y: car.y, z: car.z });
      }
      clock += dt;
      const bend = Math.abs(wrap(car.heading - (facing ?? car.heading))) / dt;
      facing = car.heading;
      straight = bend < 0.12 ? straight + dt : 0;
      // (How long it has turned for: a rider beside it is slower to see
      // that than it is to do.)
      if (bend <= 0.3) before = car.heading;
      turning = bend > 0.3 ? turning + dt : 0;
      // (And on its brakes: not for a dab, as behind slow traffic.)
      slowing = (pace - v4) / dt > 6 ? slowing + dt : 0;
      const braking = slowing > 0.25;
      pace = v4;

      const riding = riders.filter((r) => r.mode === "ride" || r.mode === "level");
      if (phase === "on") {
        if (!allowed || clock > LONGEST) finish(car, allowed);
        else if (!riding.length) finish(car);
        else {
          met ||= clock > 15 || riding.some((r) => r.gap < 25);
          away = met && riding.every((r) => r.gap > LOST.far) ? away + dt : 0;
          if (away > LOST.for) finish(car);
        }
      }
      if (phase === "on") {
        // Swapping sides now and then, and back before either fights.
        swap -= dt;
        if (swap <= 0 && !riders.some((r) => r.mode === "level")) {
          swapped = !swapped;
          swap = swapped ? 3 + 2 * random() : 9 + 6 * random();
          for (const r of riders) r.side = HOME[r.n] * (swapped ? -1 : 1);
        }
        attack -= dt;
        if (attack <= 0 && !riders.some((r) => r.mode === "level")) {
          // The one whose turn it is, or the other where a car is in his way.
          // (As much of the road beside it clear as a second takes it down.)
          const ready = v4 > 7 && v4 < TOP - 3 && straight > 0.6 && !braking;
          const long = Math.min(24, v4);
          const r = ready && [riders[turnOf], riders[1 - turnOf]].find((r) => r.mode === "ride" && r.gap < 24 && r.side === HOME[r.n]
            && [0, 1 / 3, 2 / 3, 1].every((k) => roomAt(trail, trail.head + long * k, HOME[r.n] * BESIDE, car.y)));
          if (r) {
            Object.assign(r, { mode: "level", t: 0, beside: 0, stay: 1.5 + random(), struck: false });
            turnOf = 1 - r.n;
          } else attack = 0.3;
        }
      }

      for (const r of riders) {
        if (r.mode === "gone") continue;
        if (r.mode === "down") slide(r, dt);
        else {
          ride(r, dt, car, v4);
          let raise = 0;
          let look = 0;
          if (r.mode === "level") {
            const close = Math.abs(r.gap) < 1.9;
            if (close) r.beside += dt;
            raise = r.gap < 5 ? 1 : 0;
            look = 1;
            const blow = 0.4;
            if (r.beside > blow) {
              r.swing = Math.min(1, r.swing + dt * 6.5);
              if (r.swing > 0.72 && !r.struck) {
                r.struck = true;
                const fx = Math.sin(car.heading);
                const fz = Math.cos(car.heading);
                const side = HOME[r.n];
                const along = clamp((r.x - car.x) * fx + (r.z - car.z) * fz + 0.25, -1.8, 1.8);
                const across = (r.x - car.x) * -fz + (r.z - car.z) * fx;
                if (across * side > 0 && Math.abs(across) < 3.1 && close) {
                  events.push({ what: "strike", n: r.n, x: car.x + fx * along - fz * side * 0.95, y: car.y + 0.78, z: car.z + fz * along + fx * side * 0.95, nx: fz * side, nz: -fx * side });
                }
              }
              if (r.beside > blow + 0.35) raise = 0;
            }
            // (It turns, or he has had his time: he drops back.)
            if (r.beside > r.stay || turning > REACT || braking || v4 < 5 || r.t > 6 || (r.t > 1 && r.gap > 30)) {
              r.mode = "ride";
              // (Not let up to it, he tries again soon.)
              attack = r.struck ? 6 + 4 * random() : 1.5;
            }
          }
          r.raise = toward(r.raise, raise, dt * 3.4);
          if (r.mode !== "level") r.swing = toward(r.swing, 0, dt * 3);
          r.look += (look - r.look) * (1 - Math.exp(-dt * 8));
        }
        settle(r, dt);
        meet(r, car, vx, vz);
        r.gap = r.way ? Math.hypot(r.x - car.x, r.z - car.z) : r.mode === "down" ? Math.max(0, (car.x - r.x) * Math.sin(car.heading) + (car.z - r.z) * Math.cos(car.heading)) : r.gap;

        // Gone once nobody can see him go.
        const gone = r.mode === "down" ? r.t > 1 : phase === "leaving" && clock > 1.2;
        if (phase === "leaving" && r.mode === "ride" && !r.way) peel(r, car);
        const far = Math.hypot(r.x - car.x, r.z - car.z);
        r.unseen = gone && !seen(r.x, r.y, r.z, pose) ? r.unseen + dt : 0;
        if (r.unseen > 0.5 && (r.mode === "down" ? far > 25 || r.rest > 1 : far > 28 || clock > 6)) r.mode = "gone";
        // Still looked at where he lies: he picks it up and rides off.
        else if (r.mode === "down" && r.rest > 2.6) {
          r.lean += (0 - r.lean) * (1 - Math.exp(-dt * 4));
          r.fall = Math.max(0, r.fall - dt * 1.6);
          if (r.rest > 3.8) {
            const x = Math.sin(r.h);
            const z = Math.cos(r.h);
            if (!peel(r, car)) r.way = fixedWay([{ x: r.x, z: r.z }, { x: r.x + x * 90, z: r.z + z * 90 }]);
            r.mode = "ride";
            r.s = 0;
            r.fall = 0;
          }
        }
      }
      // The two of them keep apart.
      const [a, b] = riders;
      if (a.mode !== "gone" && b.mode !== "gone") {
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dz) || 1;
        if (d < 1.7) {
          const k = ((1.7 - d) / 2) * Math.min(1, dt * 6);
          a.x -= (dx / d) * k;
          a.z -= (dz / d) * k;
          b.x += (dx / d) * k;
          b.z += (dz / d) * k;
        }
      }
      if (riders.every((r) => r.mode === "gone")) {
        if (phase === "on") finish(car);
        phase = "off";
      }
    },
  };
}

// ---- drawn -------------------------------------------------------------------
export function createChaseBikers({ parts, nav, graph, yielding, audio = null, reduced = false }) {
  const pursuit = createPursuit({ nav, graph, yielding, reduced });
  const { riders } = pursuit;
  const pair = createBikers(parts.scene, parts.shared, { reduced });
  const rear = createRear(pair, { reduced });
  const sounds = createBikeSounds(audio);
  const { road } = pair;
  const tip = new THREE.Vector3();
  const hook = { x: 0, y: 0, z: 0, on: false };
  // The sparks, a drawing of them at a time; and the scrapes on the road.
  const sparks = Array.from({ length: 34 }, () => ({ x: 0, y: 0, z: 0, half: 0, dx: 0, dy: 0, dz: 0 }));
  let lit = 0;
  const scrapes = Array.from({ length: 48 }, () => ({ x: 0, y: 0, z: 0, dx: 0, dz: 0, half: 0, till: 0, seed: 0 }));
  let next = 0;
  const lastScrape = [null, null];
  let clock = 0;
  let drawing = -1;
  let shown = false;

  const spray = (x, y, z, vx, vz, many, big) => {
    const v = Math.hypot(vx, vz) || 1;
    for (let i = 0; i < many && lit < sparks.length; i++) {
      const long = big * (0.35 + Math.random() ** 1.6);
      const side = (Math.random() - 0.5) * 0.9;
      const up = 0.08 + 0.75 * Math.random() ** 1.5;
      const [bx, bz] = [-vx / v - (vz / v) * side, -vz / v + (vx / v) * side];
      Object.assign(sparks[lit++], { x: x + bx * long * 0.5, y: y + up * long * 0.5, z: z + bz * long * 0.5, half: 0.009 + 0.01 * Math.random(), dx: bx * long * 0.5, dy: up * long * 0.5, dz: bz * long * 0.5 });
    }
  };

  const pose = (r) => {
    // Tug drags his sign, has it up and out, and brings it across. Heron
    // carries the barrier arm upright, draws it back, and lays it over.
    const up = r.raise * (1 - r.swing);
    const over = r.raise * r.swing;
    const arm = r.n ? [-0.3 * up + 0.25 * over, 0, 0.32 * up - 0.75 * over] : [0.25 * up - 0.5 * over, 0, -1.75 * up - 1.02 * over];
    const fore = r.n ? [-0.12 * up + 0.3 * over, 0, 0.12 * up - 0.7 * over] : [0, 0, -0.35 * up];
    const beat = reduced ? 0 : Math.sin(clock * 41 + r.n * 2) * Math.min(1, r.v / 20);
    const at = { x: r.x, y: r.y, z: r.z, heading: r.h, slope: r.slope, lean: r.lean, lift: 0.012 * beat + 0.16 * r.fall };
    const turns = {
      steer: [0, clamp(r.turn * 0.35, -0.3, 0.3) + r.drop * 0.5 * r.fall, 0],
      torso: [0.05 + 0.02 * beat, 0, -r.lean * 0.22 * (1 - r.fall)],
      // (He looks at the S4 as he draws level: to his right, or his left.)
      head: [0, HOME[r.n] * 0.85 * r.look, r.lean * 0.35 * (1 - r.fall)],
      arm,
      fore,
      loose: [0, 0.06 * Math.sin(clock * 3.1), 0],
    };
    pair.pose(r.n, at, turns);
    if (r.n) return;
    hook.on = r.raise < 0.05 && !r.fall;
    if (!hook.on) return;
    // The sign's corner stays on the road however far over he is.
    for (let i = 0; i < 2; i++) {
      pair.tip(0, tip);
      arm[2] += clamp((tip.y - r.y - 0.045) / 1.05, -0.6, 0.6);
      pair.pose(0, at, turns);
    }
    pair.tip(0, tip);
    hook.on = r.v > 5;
    Object.assign(hook, { x: tip.x, y: r.y + 0.03, z: tip.z });
  };

  /** What lies on the road and flies off it, this frame. */
  const ground = () => {
    const n = Math.floor(clock / TWOS);
    if (n !== drawing) {
      drawing = n;
      lit = 0;
      if (hook.on) spray(hook.x, hook.y, hook.z, riders[0].vx, riders[0].vz, reduced ? 3 : 9, reduced ? 0.4 : 0.85);
      for (const r of riders) {
        if (r.mode !== "down" || r.fall < 0.4 || r.v < 1) continue;
        const k = clamp(r.v / 22, 0.25, 1);
        spray(r.x, r.y + 0.05, r.z, r.vx, r.vz, Math.round((reduced ? 4 : 12) * k), (reduced ? 0.7 : 2) * k);
      }
    }
    for (const r of riders) {
      const sliding = r.mode === "down" && r.fall > 0.4 && r.v > 0.8;
      const last = lastScrape[r.n];
      if (!sliding) lastScrape[r.n] = null;
      else if (!last) lastScrape[r.n] = { x: r.x, z: r.z };
      else if (Math.hypot(r.x - last.x, r.z - last.z) > 1.1) {
        const dx = (r.x - last.x) / 2;
        const dz = (r.z - last.z) / 2;
        Object.assign(scrapes[next++ % scrapes.length], { x: last.x + dx, y: r.y + 0.02, z: last.z + dz, dx: dx * 1.15, dz: dz * 1.15, half: 0.2 + 0.14 * Math.random(), till: clock + 9, seed: Math.random() });
        lastScrape[r.n] = { x: r.x, z: r.z };
      }
    }
    road.begin();
    for (const s of scrapes) if (s.till > clock) road.put(SCRAPE, s.x, s.y, s.z, s.half, s.dx, 0, s.dz, s.seed);
    for (const r of riders) {
      if (r.mode === "gone") continue;
      const fx = Math.sin(r.h);
      const fz = Math.cos(r.h);
      // (Longer to one side, as the show throws it, and wider the further
      // over he is.)
      const over = Math.sin(Math.abs(r.lean)) * Math.sign(r.lean) * 0.8;
      road.put(SHADOW, r.x + fz * (over + 0.16), r.y + 0.025, r.z - fx * (over + 0.16), 0.52 + 0.55 * Math.abs(over), fx * 1.38, -Math.tan(r.slope) * 1.38, fz * 1.38, 0.3 + 0.4 * r.n);
    }
    for (let i = 0; i < lit; i++) {
      const s = sparks[i];
      road.put(SPARK, s.x, s.y, s.z, s.half, s.dx, s.dy, s.dz);
    }
    road.end();
  };

  return {
    pursuit,
    pair,
    rear,
    events: pursuit.events,
    get on() {
      return shown;
    },
    call: () => pursuit.call(),
    enter(car) {
      pursuit.enter(car);
      this.hide();
    },
    hide() {
      pursuit.clear();
      pair.group.visible = false;
      shown = false;
      hook.on = false;
      for (const s of scrapes) s.till = 0;
      rear.clear();
      sounds.hide();
      set({ chase: false });
    },
    /** One frame of the world, `dt` 0 while it is held; `own` is the S4's
     *  own seconds, which the rear-view screen keeps to (and which say how
     *  slow the world is heard). */
    frame(dt, own, now) {
      clock += dt;
      pursuit.frame(dt, now);
      const there = riders.some((r) => r.mode !== "gone");
      if (there !== shown) {
        shown = there;
        set({ chase: there });
        if (!there) this.hide();
      }
      let ahead = false;
      if (there) {
        pair.clock(clock);
        // Drawn only when the lens has one of them ahead of it.
        const { position: from, target: to } = now.pose;
        const l = Math.hypot(to.x - from.x, to.z - from.z) || 1;
        for (const r of riders) {
          if (r.mode === "gone") {
            pair.hide(r.n);
            if (!r.n) hook.on = false;
            continue;
          }
          pose(r);
          ahead ||= ((r.x - from.x) * (to.x - from.x) + (r.z - from.z) * (to.z - from.z)) / l > -2.6;
        }
        ground();
      }
      pair.group.visible = ahead;
      sounds.frame(dt, own, { riders, hook, camera: now.pose.position });
      rear.frame(own, { car: now.car, riders, nav, out: there && !(pursuit.phase === "leaving" && pursuit.clock > 1.6) });
    },
    /** The rear-view screen, over the finished picture. */
    over: (renderer, plain) => rear.draw(renderer, plain),
    async warm(renderer) {
      pair.group.visible = true;
      riders.forEach((r) => pair.pose(r.n, { x: 0, y: -50, z: 0, heading: 0 }));
      try {
        await rear.warm(renderer, pair.group, parts);
      } finally {
        pair.group.visible = false;
      }
    },
    dispose() {
      rear.dispose();
      sounds.dispose();
      pair.dispose();
      set({ chase: false });
    },
  };
}
