// src/braindance/roam/yield.js: the traffic and the player, to each other.
//
// The city's cars run to a timetable (src/world/traffic-net.js): where each
// one is at any second is looked up, which is what lets the recording run
// them backwards. Free roam puts something in the road no timetable knew
// of. So here every moving car looks down its own line a couple of dozen
// metres, and when the S4 or the player on foot is in it (or a car already
// held up, or for a held-up car anything at all) it brakes for them: it is
// made late, by as many seconds as it has to lose, and its place is its
// timetable's that many seconds ago. Nothing is in its way any more and it
// makes the time up, a quarter faster than its table and by standing less
// at the next red light, until it is on time again and is the recording's
// car once more. A late car has no slot at the lights, so it reads them
// for itself: it crosses a stop line only on a green with time left to
// clear the box.
//
// And the other way: every car near the player, moving or parked, is a box
// the S4's circles and the walker's are pushed out of, as the map pushes
// them out of a wall (nav.js `resolve`). The S4 hits it hard enough and it
// moves (`strike`): it is sent off its line, brakes on, into whatever is
// behind it, and comes back to its line once the way is clear; a parked one
// stays where it was left.
//
// Leant on with the throttle held it gives too (`shoulder`): it is pushed
// along and swung aside until the S4 is by, and in a row each pushes the one
// ahead of it.
//
// One the S4 bears down on does not wait to be hit: at the last moment its
// driver swerves out of the way (`pullOver`), if there is road to swerve to.
//
// traffic.js gives the cars (`cars()`); this sets `late` and `held` on the
// ones it holds up and `shove` on the ones it has moved, and nothing else of
// theirs. On the way back to the recording every car is put on time and in
// its place.
import * as THREE from "three";
import { KINDS, BIKES, FIXED } from "../../world/traffic-park.js";
import { CAR, WALK } from "./nav.js";
import { GRIP, LEAN, MOVING, PARKED, SETTLE, SHOVED, THROWN, createShove, launch, lever, moveShove, offWall, share } from "./collide.js";

const SPACING = 2; // metres between the places a car looks at down its line
const LOOKS = 14;
const FAR = 44; // further off than this and a thing is not looked for
const HARD = 7; // m/s2 a car brakes at for what is in its way
const EASY = 3.5; // and for a red light
const FLANK = 0.35; // what a car leaves between its flank and a thing it passes
const STAND = 4.4; // something this near along its line, and it stands
const CATCH = 1.25; // how fast a late car goes after its timetable
const WAITED = 6; // and how fast its waits at lights are used up
const LEFT = 6; // seconds of green a late car needs left to cross
const TOUCH = 16; // cars within this of the player are solid to them
const LEANT = 1.5; // m/s of closing under which a car is only leant on
// A car that pulls over for the S4: from what pace of the S4's, how much faster
// than the car, how many seconds off; what it leaves between them, how far it
// goes at most, how fast sideways, how far round, and how long it then waits.
const OVER = { from: 6, closing: 4, sees: 0.8, room: 0.4, most: 2.8, pace: 4.5, gains: 14, turn: 0.14, after: 0.5 };
const CROSSING = { sees: 1, room: 1.2, most: 4.6, pace: 7, after: 1.4 }; // and one going across the S4's way
const TURNING = 0.25; // rad/s the S4's way turns by, and nobody swerves: it has picked its way round them
const BUS_STOP = KINDS.length + BIKES.length + FIXED.indexOf("stop"); // it does not move

const wrap = (x, m) => ((x % m) + m) % m;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// The S4's three big circles, as vehicle.js has them: metres along its nose.
const S4 = [1.42, 0, -1.42];
// How fast a car heading (fx, fz) may go with something `k` looks down its
// line that is itself going (vx, vz): what it can lose before it is there.
const cap = (allow, fx, fz, k, vx, vz) => {
  const along = Math.max(0, vx * fx + vz * fz);
  return Math.min(allow, Math.sqrt(along * along + 2 * HARD * Math.max(0, k * SPACING - STAND)));
};

/** `nav`: the map, for what a car sent off its line may stand on. */
export function createYield(traffic, nav = null) {
  const given = traffic?.cars?.();
  if (!given) return null;
  const { slots, net, onPath, time } = given;
  const green = net.cycle / 2 - 1;

  const movers = [];
  const parked = [];
  for (const x of slots) {
    const b = x.lamps.box;
    const hl = Math.max(b.max.z, -b.min.z);
    const hw = Math.max(b.max.x, -b.min.x);
    const tall = b.max.y;
    const home = { x: x.at?.x ?? 0, z: x.at?.z ?? 0, fx: Math.sin(x.parked?.yaw ?? 0), fz: Math.cos(x.parked?.yaw ?? 0) };
    if (x.parked) parked.push({ slot: x, home, ...home, y: 0, hl, hw, tall, shove: null, fixed: x.kind === BUS_STOP, of: x.lidOf ?? null });
    else movers.push({ slot: x, home, ...home, y: 0, hl, hw, tall, shove: null, late: 0, rate: 1, v: 0, u: 0, lead: 0, lane: 0, there: true, solid: false, behind: false });
  }
  // (A door or a lid left open is its car's.)
  for (const c of parked) if (c.of) c.of = parked.find((o) => o.slot === c.of) ?? null;
  // The S4 where it stands while the player is on foot.
  const own = { x: 0, y: 0, z: 0, fx: 0, fz: 1, hl: 2.36, hw: 0.92 };

  const w = { v: 0, lead: 0, u: 0, lane: 0 };
  const pose = { x: 0, z: 0, fx: 0, fz: 1, brake: 0 };
  const pt = [0, 0];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();

  /** Where a car is at its own second of the clock. */
  const locate = (m, clock) => {
    const x = m.slot;
    const at = clock - m.late;
    if (x.car) {
      net.where(x.car, at, w);
      m.u = w.u;
      m.lead = w.lead;
      m.lane = w.lane;
      m.v = w.v;
      net.place(x.car, at, pose);
      m.x = pose.x;
      m.z = pose.z;
      m.fx = pose.fx;
      m.fz = pose.fz;
      return;
    }
    const { P, phase } = x.path;
    const t = wrap(phase + (at * P.v) / P.len, 1);
    m.u = t * P.len;
    m.v = P.v;
    onPath(P, m.u - 1.35, a);
    onPath(P, m.u + 1.35, b);
    m.x = (a.x + b.x) / 2;
    m.y = (a.y + b.y) / 2;
    m.z = (a.z + b.z) / 2;
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    m.fx = (b.x - a.x) / len;
    m.fz = (b.z - a.z) / len;
    // (It comes and goes at its line's ends through a dither: there for
    // the player once it is mostly drawn.)
    m.there = Math.min(t, 1 - t) * P.len > 3;
  };
  // Where a car would stand (x, z) off its line, turned `yaw`: into `at`.
  const at = { x: 0, y: 0, z: 0, fx: 0, fz: 1, hl: 0, hw: 0 };
  const offLine = (m, x, z, yaw, into) => {
    const s = Math.sin(yaw);
    const c = Math.cos(yaw);
    const h = m.home;
    into.x = h.x + x;
    into.z = h.z + z;
    into.fx = h.fx * c + h.fz * s;
    into.fz = h.fz * c - h.fx * s;
    return into;
  };
  const boxes = (one, other) => {
    // Two cars: one's circles in the other's box.
    if (Math.abs(one.x - other.x) > 12 || Math.abs(one.z - other.z) > 12 || Math.abs(one.y - other.y) > 2) return false;
    for (let k = -1; k <= 1; k++) {
      const d = k * (one.hl - one.hw);
      if (clear(other, one.x + one.fx * d, one.z + one.fz * d, one.hw * 0.95)) return true;
    }
    return false;
  };
  const others = (m, near = null) => {
    for (const all of [movers, parked]) for (const o of all) if (o !== m && o !== near && !o.of && o.there !== false && o.of !== m && boxes(at, o)) return o;
    return null;
  };
  /** Whether a corner of the car at `at` is in another's side: the circles
   *  above leave them out, and one thrown right round shows it. */
  const corners = (m, near) => {
    for (const all of [movers, parked]) for (const o of all) {
      if (o === m || o === near || o.of || o.there === false || Math.abs(at.x - o.x) > 12 || Math.abs(at.z - o.z) > 12 || Math.abs(at.y - o.y) > 2) continue;
      for (const l of [-m.hl, m.hl]) for (const w of [-m.hw, m.hw]) if (clear(o, at.x + at.fx * l + at.fz * w, at.z + at.fz * l - at.fx * w, 0.12)) return true;
    }
    return false;
  };
  // Whether the map has `m` stand at `at`.
  const onRoad = (m) => {
    if (!nav) return true;
    for (let k = -1; k <= 1; k++) {
      const d = k * (m.hl - m.hw);
      if (!nav.fits(at.x + at.fx * d, at.z + at.fz * d, m.hw * 0.9, m.y, lean.wedged ? WALK : CAR, 0.6)) return false;
    }
    return true;
  };
  /** Carry a car on with its shove, and put it where that has it. */
  const carry = (m, dt) => {
    const s = m.shove;
    at.y = m.y;
    at.hl = m.hl;
    at.hw = m.hw;
    let ran = null;
    // (Two that already touched, as in a queue, may part.)
    const stuck = offLine(m, s.x, s.z, s.yaw, at) && s.phase === "slide" ? others(m) : null;
    const goingX = s.vx;
    const goingZ = s.vz;
    const stopped = moveShove(s, dt, (x, z, yaw) => {
      ran = null;
      offLine(m, x, z, yaw, at);
      if (!onRoad(m)) return false;
      ran = others(m, stuck);
      return !ran && !(s.most.near && corners(m, stuck));
    }, (x, z, yaw) => {
      offLine(m, x, z, yaw, at);
      for (let n = 0; n < nThings; n++) if (Math.abs(things[n].y - m.y) < 2 && clear(at, things[n].x, things[n].z, things[n].r + 0.4)) return false;
      return !others(m);
    });
    // Into the one behind it, which goes on with most of what it had.
    if (stopped > 3 && ran) send(ran, goingX * 0.6, goingZ * 0.6, 0);
    s.brake = m.v !== undefined && s.phase && s.phase !== "back" && !s.to?.on ? 1 : 0;
    s.hazard = Boolean(s.phase) && (m.v !== undefined || (Boolean(s.pushed) && s.back < SETTLE));
    if (!s.phase) m.shove = m.slot.shove = null;
    offLine(m, s.x, s.z, s.yaw, m);
  };
  const send = (m, vx, vz, by) => {
    if (m.fixed) return;
    m.shove ??= m.slot.shove = createShove(m.v === undefined ? PARKED : MOVING);
    launch(m.shove, vx, vz, by);
    m.shove.hazard = m.v !== undefined;
  };

  // What the S4 leans on: the car, where they meet, seconds since they last
  // did, and how fast it is being pushed. `held`: seconds the S4 has got
  // nowhere from (atX, atZ) for all that; `boxed`: for so long that whatever
  // is round it gives as well, until it is out. `tried`: seconds it has leant
  // on things in all without getting away from (inX, inZ), reversing or not;
  // `wedged`: for so long that they go over the kerb.
  const lean = { m: null, x: 0, z: 0, since: 0, v: 0, held: 0, atX: 0, atZ: 0, boxed: false, tried: 0, inX: 0, inZ: 0, wedged: false };
  let pushed = [];
  // The S4 and two metres of road ahead of it.
  const way = { x: 0, y: 0, z: 0, fx: 0, fz: 1, hl: 3.36, hw: 1 };
  // And the S4 itself, which one beside it is not pushed into.
  const s4 = { x: 0, z: 0, fx: 0, fz: 1, hl: 2.36, hw: 0.92 };
  const cornerIn = (one, o) => {
    for (const l of [-one.hl, one.hl]) for (const w of [-one.hw, one.hw]) if (clear(o, one.x + one.fx * l + one.fz * w, one.z + one.fz * l - one.fx * w, 0.05)) return true;
    return false;
  };
  const meet = (one, o) => boxes(one, o) || cornerIn(one, o) || cornerIn(o, one);
  // (How many of a car's corners are off the road.)
  const kerbed = (c) => {
    let n = 0;
    if (nav) for (const l of [-c.hl, c.hl]) for (const w of [-c.hw, c.hw]) if (!nav.fits(c.x + c.fx * l + c.fz * w, c.z + c.fz * l - c.fx * w, 0.05, c.y, lean.wedged ? WALK : CAR, 0.6)) n++;
    return n;
  };
  /** The car in the way of `m` standing at `at`; "wall" if it is not a car,
   *  null if nothing is. (One it already touches may be left, not entered.) */
  const inWay = (m) => {
    if (!onRoad(m) || kerbed(at) > kerbed(m)) return "wall";
    for (const all of [movers, parked]) for (const o of all) {
      if (o === m || o.of || o.there === false || Math.abs(at.x - o.x) > 12 || Math.abs(at.z - o.z) > 12 || Math.abs(at.y - o.y) > 2 || !meet(at, o)) continue;
      if (Math.hypot(at.x - o.x, at.z - o.z) < Math.hypot(m.x - o.x, m.z - o.z) || !meet(m, o)) return o;
    }
    return null;
  };
  /**
   * Push a car on along (dx, dz) at `v` m/s for `dt`, `aside` as fast again
   * to the side it has room on (0: only on, as the next one in a row). It
   * turns about where it is pushed, (rx, rz) from its middle. Returns how
   * fast it went along.
   */
  const shoulder = (m, dx, dz, v, dt, aside, rx = 0, rz = 0, steer = 0, row = 0) => {
    const s = (m.shove ??= m.slot.shove = createShove(m.v === undefined ? PARKED : MOVING));
    const stand = (x, z, yaw) => {
      Object.assign(at, { y: m.y, hl: m.hl, hw: m.hw });
      offLine(m, x, z, yaw, at);
      if (row && meet(at, s4) && Math.hypot(at.x - s4.x, at.z - s4.z) < Math.hypot(m.x - s4.x, m.z - s4.z)) return "wall";
      return inWay(m);
    };
    if (s.phase !== "push") {
      s.most = { ...s.most, far: Math.max(s.most.far, Math.hypot(s.x, s.z) + SHOVED.far), turn: Math.max(s.most.turn, SHOVED.turn) };
      Object.assign(s, { phase: "push", pushed: true, side: 0, round: Math.max(Math.abs(s.yaw), SHOVED.turn), crossed: false, spin: 0, back: 0 });
    }
    if (lean.boxed) {
      s.most.far = Math.max(s.most.far, Math.hypot(s.x, s.z) + 1);
      s.round = Math.max(s.round, SHOVED.boxed);
    }
    if (aside) {
      // Off centre it goes the way it is pushed; else out of the way the S4
      // is steering, and where there is room for it.
      const arm = lever(rx, rz, dx, dz);
      const room = (w) => stand(s.x + dx * 1.2 + dz * 2.2 * w, s.z + dz * 1.2 - dx * 2.2 * w, s.yaw) === null;
      const steered = Math.abs(steer) > 0.2 && Math.abs(arm) < 0.5 ? -Math.sign(steer) : 0;
      if (!s.side) {
        const to = steered || (arm < -0.12 ? -1 : 1);
        s.side = room(to) || !room(-to) ? to : -to;
      } else if (steered === -s.side && !s.crossed && room(steered)) {
        s.crossed = true;
        s.side = steered;
      }
    }
    pushed.push(m);
    let met = null;
    const go = (on, w) => {
      const across = w * aside * v;
      let x = s.x + (dx * on + dz * across) * dt;
      let z = s.z + (dz * on - dx * across) * dt;
      // (As far as it goes it can still go round.)
      const over = Math.max(1, Math.hypot(x, z) / s.most.far);
      x /= over;
      z /= over;
      const turned = clamp(s.yaw + (across / Math.max(1.2, Math.hypot(rx, rz))) * dt, -s.round, s.round);
      for (const yaw of [turned, s.yaw]) {
        met = stand(x, z, yaw);
        if (met) continue;
        Object.assign(s, { vx: (x - s.x) / dt, vz: (z - s.z) / dt, x, z, yaw });
        offLine(m, x, z, yaw, m);
        return true;
      }
      s.vx = s.vz = 0;
      return false;
    };
    if (go(v, s.side)) return v;
    // The next in the row is pushed on before it, slower. (Boxed in, so is
    // one beside it, away from it.)
    let on = 0;
    const tox = met?.hl ? met.x - m.x : 0;
    const toz = met?.hl ? met.z - m.z : 0;
    const to = Math.hypot(tox, toz) || 1;
    const next = tox * dx + toz * dz > 0.7 * to;
    if (met?.hl && !met.fixed && row < 4 && (next || lean.boxed)) {
      on = shoulder(met, next ? dx : tox / to, next ? dz : toz / to, v * 0.75, dt, 0, 0, 0, 0, row + 1);
      if (on && go(on, s.side)) return on;
    }
    if (aside) {
      if (go(0, s.side)) return 0;
      if (!s.crossed) {
        // No more room that side: the other, once.
        s.crossed = true;
        s.side = -s.side;
        if (go(on || v, s.side)) return on || v;
      }
    }
    if (go(v, 0)) return v;
    return on && go(on, 0) ? on : 0;
  };
  const line = { dx: 0, dz: 0, turning: 0 };
  const met = { left: 0, same: 0, half: 0 };
  /** Whether `m` and the S4 going `pace` along (dx, dz), (x, z) from it,
   *  meet if both go on as they are: how, into `met`. */
  const meeting = (m, x, z, dx, dz, pace) => {
    const v = m.v * m.rate;
    const same = m.fx * dx + m.fz * dz;
    const cross = Math.abs(m.fx * dz - m.fz * dx);
    const half = m.hl * cross + m.hw * Math.abs(same);
    const long = m.hl * Math.abs(same) + m.hw * cross + 2.36;
    if (pace - v * same < OVER.closing) return false;
    for (let t = 0.1; t < CROSSING.sees + 0.05; t += 0.1) {
      const px = x + (m.fx * v - dx * pace) * t;
      const pz = z + (m.fz * v - dz * pace) * t;
      const left = px * dz - pz * dx;
      if (Math.abs(left) > half + 0.92 + OVER.room || Math.abs(px * dx + pz * dz) > long) continue;
      Object.assign(met, { left, same, half });
      return true;
    }
    return false;
  };
  /**
   * The S4 comes up on a car, from behind or head on, faster than it goes:
   * its driver sees it in the mirror and pulls over, brakes on, as far as
   * lets the S4 by, if there is road for that. Off the S4's own line, or
   * for one dead ahead, away from the way the S4 is steering. One going
   * across the S4's way stops short, or gets on out of it. (In a bend they
   * all keep on: the S4 has picked its way round them as they go, and one
   * that swerved was in it.)
   */
  const pullOver = (dt, player) => {
    const { car, vx, vz } = player;
    const pace = player.afoot || player.rams ? 0 : Math.hypot(vx, vz);
    const dx = pace > 1 ? vx / pace : 0;
    const dz = pace > 1 ? vz / pace : 0;
    const turned = pace > OVER.from && (line.dx || line.dz) ? Math.atan2(dx * line.dz - dz * line.dx, dx * line.dx + dz * line.dz) / dt : 0;
    line.turning += (clamp(turned, -3, 3) - line.turning) * (1 - Math.exp(-dt * 12));
    Object.assign(line, { dx, dz });
    const straight = pace >= OVER.from && Math.abs(line.turning) < TURNING;
    for (const m of movers) {
      let s = m.shove;
      const over = s?.phase === "aside";
      if (!over && (s?.phase || pace < OVER.from || !m.there || !m.solid)) continue;
      const x = m.x - car.x;
      const z = m.z - car.z;
      const on = x * dx + z * dz;
      const left = x * dz - z * dx;
      const same = m.fx * dx + m.fz * dz;
      const closing = pace - m.v * m.rate * same;
      const near = straight && on > 0 && on < FAR && Math.abs(m.y - car.y) < 2;
      let due = near;
      if (near && Math.abs(same) > 0.85) {
        Object.assign(met, { left, same, half: m.hw });
        due = Math.abs(left) < m.hw + 0.92 + OVER.room && closing > OVER.closing && on - m.hl - 2.36 < closing * OVER.sees;
      } else if (near) due = meeting(m, x, z, dx, dz, pace);
      const stand = (ox, oz, yaw) => {
        Object.assign(at, { y: m.y, hl: m.hl, hw: m.hw });
        offLine(m, ox, oz, yaw, at);
        return !inWay(m) && !(meet(at, s4) && !meet(m, s4));
      };
      if (!over) {
        if (!due) continue;
        const how = Math.abs(met.same) > 0.85 ? OVER : CROSSING;
        const need = met.half + 0.92 + how.room;
        const first = Math.abs(met.left) > 0.3 ? Math.sign(met.left) : Math.abs(car.steer) > 0.2 ? -Math.sign(car.steer) : met.same > 0 ? -1 : 1;
        let to = null;
        for (const [side, k] of [[first, 1], [-first, 1], [first, 0.6]]) {
          const by = (need - met.left * side) * k * side;
          if (Math.abs(by) > how.most || !stand(dz * by, -dx * by, 0)) continue;
          to = { x: dz * by, z: -dx * by, turn: Math.sign(by) * (how === OVER ? Math.sign(met.same) : met.same), on: how === CROSSING && (m.fx * dz - m.fz * dx) * by > 0 };
          break;
        }
        if (!to) continue;
        s = m.shove = m.slot.shove = createShove(MOVING);
        Object.assign(s, { phase: "aside", hazard: true, to, still: 0, by: how });
        stats.over = m;
      }
      // (Until the S4 is by, or has thought better of it.)
      s.still = due ? 0 : s.still + dt;
      if (s.still > s.by.after) {
        Object.assign(s, { phase: "rest", to: null, vx: 0, vz: 0, still: 0, back: SETTLE - 0.4 });
        continue;
      }
      const gx = s.to.x - s.x;
      const gz = s.to.z - s.z;
      const go = Math.hypot(gx, gz);
      const v = Math.min(s.by.pace, Math.hypot(s.vx, s.vz) + OVER.gains * dt, Math.sqrt(2 * OVER.gains * go));
      const k = go > 0.01 ? Math.min(1, (v * dt) / go) : 0;
      const yaw = s.yaw + (s.to.turn * OVER.turn * Math.min(1, go / 0.8) - s.yaw) * (1 - Math.exp(-dt * 8));
      if (stand(s.x + gx * k, s.z + gz * k, yaw)) Object.assign(s, { vx: dt ? (gx * k) / dt : 0, vz: dt ? (gz * k) / dt : 0, x: s.x + gx * k, z: s.z + gz * k, yaw });
      else s.vx = s.vz = 0;
      offLine(m, s.x, s.z, s.yaw, m);
    }
  };
  /** The S4 has the throttle held against a car, ahead of it or backing up
   *  behind it, or has let go of it. */
  const leaning = (dt, player, nx, nz) => {
    const before = pushed;
    pushed = [];
    lean.since += dt;
    // It has the throttle held against it for long enough; and from then on
    // it goes for as long as it is in the S4's way.
    const { car } = player;
    const end = car.leans ?? 1;
    const fx = nx * end;
    const fz = nz * end;
    Object.assign(way, { x: car.x + fx, y: car.y, z: car.z + fz, fx, fz });
    Object.assign(s4, { x: car.x, z: car.z, fx, fz });
    if (lean.m && lean.since > 0.12 && !(lean.v && meet(way, lean.m))) lean.m = null;
    if (Math.hypot(car.x - lean.inX, car.z - lean.inZ) > 1.5) Object.assign(lean, { inX: car.x, inZ: car.z, tried: 0, wedged: false });
    if (!lean.m || !(car.press > LEAN) || player.afoot) {
      lean.v = lean.held = 0;
      lean.boxed = false;
    } else {
      // (Out is a car's width and more from where it was held.)
      const got = Math.hypot(car.x - lean.atX, car.z - lean.atZ);
      if (!lean.held || got > (lean.boxed ? 2 : 0.3)) {
        Object.assign(lean, { atX: car.x, atZ: car.z, held: 0, boxed: false });
      }
      lean.held += dt;
      lean.tried += dt;
      if (lean.tried > SHOVED.wedged) lean.wedged = true;
      if (lean.held > SHOVED.waits || lean.wedged) lean.boxed = true;
      const was = lean.v;
      lean.v = Math.min(SHOVED.most, was + SHOVED.gains * dt);
      // (One that is across the road has further to go.)
      const across = (lean.m.fx * fz - lean.m.fz * fx) ** 2;
      shoulder(lean.m, fx, fz, (was + lean.v) / 2, dt, SHOVED.aside * (1 + 0.45 * across), lean.x - lean.m.x, lean.z - lean.m.z, car.steer * end);
    }
    // One no longer pushed stops where it is.
    for (const { shove: s } of before) if (s?.phase === "push" && !pushed.some((m) => m.shove === s)) Object.assign(s, { phase: "slide", slow: GRIP, spin: 0 });
  };
  // The places a car looks at: `s` metres on down its line.
  const lx = new Float32Array(LOOKS);
  const ly = new Float32Array(LOOKS);
  const lz = new Float32Array(LOOKS);
  const lookDown = (m) => {
    const x = m.slot;
    for (let k = 0; k < LOOKS; k++) {
      if (x.car) {
        net.point(x.car.route, m.lane, wrap(m.u + k * SPACING, x.car.route.length), pt);
        lx[k] = pt[0];
        ly[k] = 0;
        lz[k] = pt[1];
      } else {
        onPath(x.path.P, m.u + k * SPACING, a);
        lx[k] = a.x;
        ly[k] = a.y;
        lz[k] = a.z;
      }
    }
  };
  // What is in the road: circles, each with how fast it is going.
  const things = [];
  let nThings = 0;
  const thing = (x, y, z, r, vx, vz) => {
    const t = things[nThings] ?? (things[nThings] = { x: 0, y: 0, z: 0, r: 0, vx: 0, vz: 0 });
    nThings++;
    t.x = x;
    t.y = y;
    t.z = z;
    t.r = r;
    t.vx = vx;
    t.vz = vz;
  };
  // The first of its looks a circle is in the way of a car `half` wide at,
  // or -1.
  const meets = (x, y, z, r, half) => {
    const reach = (r + half + FLANK) * (r + half + FLANK);
    for (let k = 0; k < LOOKS; k++) {
      if (Math.abs(ly[k] - y) > 2.5) continue;
      const dx = lx[k] - x;
      const dz = lz[k] - z;
      if (dx * dx + dz * dz < reach) return k;
    }
    return -1;
  };

  // Who the player touches this frame.
  const bodies = [];
  const lates = [];
  const stats = { late: 0, held: 0, most: 0, over: null }; // over: one that began to pull over this frame

  /**
   * One frame. `player`: where the S4 is (car: x, y, z, heading), whether
   * the player is out of it (afoot, and then x, y, z are the walker's),
   * and the ground velocity of whichever the player is (vx, vz). `rams`: he
   * is out to hit them, and nobody swerves.
   */
  const frame = (dt, player) => {
    const clock = time();
    const car = player.car;
    const fx = Math.sin(car.heading);
    const fz = Math.cos(car.heading);
    nThings = 0;
    for (const d of S4) thing(car.x + fx * d, car.y, car.z + fz * d, 0.95, player.afoot ? 0 : player.vx, player.afoot ? 0 : player.vz);
    if (player.afoot) thing(player.x, player.y, player.z, 0.35, player.vx, player.vz);
    const px = player.afoot ? player.x : car.x;
    const pz = player.afoot ? player.z : car.z;

    bodies.length = 0;
    lates.length = 0;
    for (const m of movers) {
      locate(m, clock);
      m.home.x = m.x;
      m.home.z = m.z;
      m.home.fx = m.fx;
      m.home.fz = m.fz;
      if (m.shove) carry(m, dt);
      m.behind = m.late > 0.05 || m.rate < 0.99;
      if (m.behind) lates.push(m);
      // A car is solid to the player from the first moment it is there and
      // clear of him: one that comes onto its line where he already is (the
      // deck's cars come and go at the ramp's foot and the deck's end), or
      // that he is set down in, waits as a ghost and never shoves him.
      if (!m.there) m.solid = false;
      else if (!m.solid && Math.abs(m.x - px) < TOUCH && Math.abs(m.z - pz) < TOUCH) {
        let apart = true;
        for (let n = 0; n < nThings && apart; n++) apart = Math.abs(things[n].y - m.y) > 2 || !clear(m, things[n].x, things[n].z, things[n].r + 0.3);
        m.solid = apart;
      } else m.solid = true;
      if (m.solid && Math.abs(m.x - px) < TOUCH && Math.abs(m.z - pz) < TOUCH) bodies.push(m);
    }
    for (const c of parked) {
      if (c.shove) carry(c, dt);
      else if (c.of?.shove) {
        // An open door goes with its car.
        const o = c.of;
        const s = Math.sin(o.shove.yaw);
        const k = Math.cos(o.shove.yaw);
        const rx = c.home.x - o.home.x;
        const rz = c.home.z - o.home.z;
        offLine(c, o.home.x + o.shove.x + rx * k + rz * s - c.home.x, o.home.z + o.shove.z + rz * k - rx * s - c.home.z, o.shove.yaw, c);
      }
    }
    for (const c of parked) if (Math.abs(c.x - px) < TOUCH && Math.abs(c.z - pz) < TOUCH) bodies.push(c);
    if (player.afoot) {
      own.x = car.x;
      own.y = car.y;
      own.z = car.z;
      own.fx = fx;
      own.fz = fz;
      bodies.push(own);
    }
    stats.late = lates.length;
    stats.held = 0;
    stats.most = 0;
    stats.over = null;
    if (dt <= 0) return;
    leaning(dt, player, fx, fz);
    pullOver(dt, player);

    for (const m of movers) {
      const x = m.slot;
      // (One that gets on out of the S4's way does not brake.)
      if (m.shove?.phase === "aside" && m.shove.to.on) continue;
      if (m.shove && m.shove.phase !== "back") {
        // Sent off its line: it stands on its brakes until it can go home.
        m.rate = Math.max(0, m.rate - (HARD * dt) / Math.max(m.v, 1));
        m.late += dt * (1 - m.rate);
        x.late = m.late;
        x.held = 1;
        stats.held++;
        continue;
      }
      // Is there anything it could meet? The player's, and whoever is late
      // (for a late car, everyone).
      const nearPlayer = (Math.abs(m.x - car.x) < FAR && Math.abs(m.z - car.z) < FAR) || (Math.abs(m.x - px) < FAR && Math.abs(m.z - pz) < FAR);
      const others = m.behind ? movers : lates;
      if (!nearPlayer && !m.behind && !lates.length) continue;
      let looked = false;
      // How fast it may go for what is in its way.
      let allow = Infinity;
      if (nearPlayer) {
        lookDown(m);
        looked = true;
        // How far its line moves over in its next 6 m (to its left, +).
        const drift = (lz[3] - m.z) * m.fx - (lx[3] - m.x) * m.fz;
        for (let n = 0; n < nThings; n++) {
          const t = things[n];
          const k = meets(t.x, t.y, t.z, t.r, m.hw);
          if (k < 0) {
            // Moving over, with the player beside it on the side it moves
            // to, or behind it there nearer than 0.6 s of his pace, or
            // further back coming up faster: it waits for him to go by, as
            // a driver looks in his mirror, and does not cut in across his
            // nose. (Only while he is moving: one standing behind it, as in
            // a queue behind a car turning, is waiting for it to go.)
            if (Math.abs(drift) > 0.4 && Math.abs(t.y - m.y) < 2) {
              const along = (t.x - m.x) * m.fx + (t.z - m.z) * m.fz;
              const side = (t.z - m.z) * m.fx - (t.x - m.x) * m.fz;
              const pace = t.vx * m.fx + t.vz * m.fz;
              if (pace > 1 && side * drift > 0 && Math.abs(side) < 4.5 && along < m.hl && (along > -m.hl - Math.max(3, 0.6 * pace) || (along > -m.hl - 10 && pace > m.v * 0.8 + 1))) allow = 0;
            }
            continue;
          }
          // (A ghost stands until the player is well clear of it.)
          if (!m.solid && k <= 2) {
            allow = 0;
            continue;
          }
          // Beside it, not ahead: its line comes into the player from the
          // side, as a car moving over from the lane beside the ramp meets
          // the S4 coming down it. Keeping the S4's pace would carry it on
          // into the S4's flank, and dropping back while still moving over
          // puts its nose across the S4's: it stands where it is, short of
          // the S4's flank, until the S4 is by, and goes in behind it.
          const along = (t.x - m.x) * m.fx + (t.z - m.z) * m.fz;
          if (along > -m.hl && along < m.hl + t.r) allow = 0;
          else allow = cap(allow, m.fx, m.fz, k, t.vx, t.vz);
        }
      }
      for (const o of others) {
        if (o === m || !o.there || Math.abs(o.x - m.x) > FAR || Math.abs(o.z - m.z) > FAR) continue;
        if (!looked) {
          lookDown(m);
          looked = true;
        }
        // (Not the one beside or behind it: only what its nose is coming to.
        // At its first look, its own middle, the other counts only when it
        // is ahead of this one's middle and this one is behind its middle:
        // a follower whose line runs into a car already that near, as two
        // late cars come into one lane out of a junction, keeps behind it
        // and does not drive on through it. Of two cars only one can be
        // behind the other, so they never stand waiting for each other.)
        const k = meets(o.x, o.y, o.z, 0.9, m.hw);
        if (k < 0) continue;
        if (k === 0 && ((o.x - m.x) * m.fx + (o.z - m.z) * m.fz <= 0 || (m.x - o.x) * o.fx + (m.z - o.z) * o.fz >= 0)) continue;
        const speed = o.v * Math.min(1, o.rate);
        allow = cap(allow, m.fx, m.fz, k, o.fx * speed, o.fz * speed);
      }
      const vt = m.v;
      // A late car and the lights: no line crossed but on a green with time
      // to clear the box, unless it is too near to stop.
      if (x.car && m.late > 0.3 && vt >= 0.05) {
        const r = x.car.route;
        const going = vt * m.rate;
        for (const s of r.stops) {
          const gap = wrap(s.u - m.lead, r.length);
          if (gap > 30) continue;
          const into = wrap(clock - s.green, net.cycle);
          if (into > 0.6 && into < green - LEFT) continue;
          if ((going * going) / (2 * HARD) > gap + 0.3) continue;
          allow = Math.min(allow, Math.sqrt(2 * EASY * gap));
        }
      }
      // What that makes of its clock: how many of its own seconds go by in
      // one of the city's. It stops as hard as it must and pulls away
      // gently.
      const want = vt < 0.05 ? (m.late > 0 ? WAITED : 1) : Math.min(m.late > 0.05 ? CATCH : 1, allow / vt);
      m.rate = want < m.rate ? want : Math.min(want, m.rate + dt * 0.45);
      m.late = Math.max(0, m.late + dt * (1 - m.rate));
      if (m.late === 0 && m.rate > 1) m.rate = 1;
      x.late = m.late;
      x.held = vt > 0.3 && m.rate < 0.9 ? 1 : 0;
      stats.held += x.held;
      if (m.late > stats.most) stats.most = m.late;
    }
  };

  // A circle and a car's box, in the box's own frame: how far the circle
  // has to move to be clear, into `out` (x, z); false if it is clear.
  const out = { x: 0, z: 0 };
  const clear = (body, x, z, r) => {
    const dx = x - body.x;
    const dz = z - body.z;
    const along = dx * body.fx + dz * body.fz;
    const across = dz * body.fx - dx * body.fz;
    const ol = along - clamp(along, -body.hl, body.hl);
    const os = across - clamp(across, -body.hw, body.hw);
    const d2 = ol * ol + os * os;
    if (d2 >= r * r) return false;
    let nl = 0;
    let ns = 0;
    let depth = 0;
    if (d2 > 1e-8) {
      const d = Math.sqrt(d2);
      nl = ol / d;
      ns = os / d;
      depth = r - d;
    } else {
      // Its middle is in the car: out by the nearer side.
      const toEnd = body.hl - Math.abs(along);
      const toSide = body.hw - Math.abs(across);
      if (toSide < toEnd) {
        ns = across < 0 ? -1 : 1;
        depth = r + toSide;
      } else {
        nl = along < 0 ? -1 : 1;
        depth = r + toEnd;
      }
    }
    out.x = (nl * body.fx - ns * body.fz) * depth;
    out.z = (nl * body.fz + ns * body.fx) * depth;
    return true;
  };

  const hit = { off: 0, closing: 0, x: 0, z: 0, nx: 0, nz: 0 };
  /**
   * The S4 going (vx, vz) has a circle against a car (`push` says which,
   * and moved the circle to (x, z) clear of it). Shares what they were
   * carrying and sends the car off. Returns what comes off the S4 and
   * where: { off, closing, x, z, nx, nz }, or null if they are already parting.
   */
  const strike = (body, x, z, vx, vz, heading = Math.atan2(vx, vz)) => {
    const { nx, nz } = body;
    const m = body.of ?? body;
    const own_ = (m.v ?? 0) * (m.rate ?? 0);
    const mx = own_ * m.fx + (m.shove?.vx ?? 0);
    const mz = own_ * m.fz + (m.shove?.vz ?? 0);
    const closing = -((vx - mx) * nx + (vz - mz) * nz);
    if (closing <= 0) return null;
    // Where they meet: the middle of what overlaps of the S4's width and
    // the side of the box it is against.
    const end = Math.abs(nx * body.fx + nz * body.fz) > 0.7;
    const l = (x - body.x) * body.fx + (z - body.z) * body.fz;
    const a = (z - body.z) * body.fx - (x - body.x) * body.fz;
    const mid = (v, half) => (Math.max(-half, v - 0.92) + Math.min(half, v + 0.92)) / 2;
    const atL = end ? Math.sign(l) * body.hl : clamp(mid(l, body.hl), -body.hl, body.hl);
    const atA = end ? clamp(mid(a, body.hw), -body.hw, body.hw) : Math.sign(a) * body.hw;
    Object.assign(hit, { closing, nx, nz, x: body.x + body.fx * atL - body.fz * atA, z: body.z + body.fz * atL + body.fx * atA });
    // (Nor is one it is already shoving struck again.)
    const ahead = m !== own && !m.fixed && nx * Math.sin(heading) + nz * Math.cos(heading) < -0.15;
    if (ahead && (closing < LEANT || m === lean.m)) Object.assign(lean, { m, x: hit.x, z: hit.z, since: 0 });
    if (closing < (m === lean.m ? 4 : LEANT) || m === own || m.fixed) {
      hit.off = m === own || m.fixed ? offWall(closing, Math.hypot(vx, vz)) : closing;
      return hit;
    }
    const { off, given } = share(closing);
    hit.off = off;
    const arm = lever(hit.x - m.x, hit.z - m.z, -nx, -nz);
    // Which way it is thrown aside, so that the S4 has somewhere to go: the
    // way it is off the S4's own line, or for one met dead centre, the way
    // there is road.
    let side = Math.sign(arm);
    if (Math.abs(arm) < 0.12) {
      Object.assign(at, { y: m.y, hl: m.hl, hw: m.hw });
      const room = (w) => !nav || nav.fits(m.x - nx * 3 - nz * 2.4 * w, m.z - nz * 3 + nx * 2.4 * w, 1.1, m.y, CAR, 0.6);
      side = room(1) || !room(-1) ? 1 : -1;
    }
    // (One already swerving goes on the way it was going.)
    if (m.shove?.phase === "aside") side = Math.sign(m.shove.to.z * nx - m.shove.to.x * nz) || side;
    const aside = given > 5 ? 0.56 * given * side : 0;
    const by = MOVING.turn * clamp(Math.abs(arm) < 0.12 ? side * 0.4 : arm / 0.9, -1, 1) * clamp(given / 12, 0, 1);
    send(m, -nx * given - nz * aside, -nz * given + nx * aside, by);
    return hit;
  };

  const found = [];
  return {
    frame,
    stats,
    strike,
    /** The side of the S4 the car it is shoving goes off to (1 left, -1
     *  right), or 0 if it is shoving none. */
    shoving: () => (lean.v && lean.m?.shove?.side) || 0,
    /** The car just sent off at (x, y, z) goes 3 to 6 m, and 40 to 70 degrees
     *  round. */
    throw(x, y, z) {
      let m = null;
      for (const c of this.around(x, z, y, 4)) if (c.shove?.phase === "slide" && !(m && Math.hypot(c.x - x, c.z - z) > Math.hypot(m.x - x, m.z - z))) m = c;
      if (!m) return;
      m.shove.most = { ...THROWN, stays: m.shove.most.stays };
      launch(m.shove, 0, 0, (Math.sign(m.shove.spin) || 1) * (40 + 30 * Math.random()) * (Math.PI / 180));
    },
    /** Every car within `reach` of (x, z) on its level: each with where it
     *  is, the way it points, its half length and width (hl, hw), its
     *  height (tall), and how fast it is going over the ground (vx, vz). For this frame only. */
    around(x, z, y, reach) {
      found.length = 0;
      for (const all of [movers, parked]) {
        for (const m of all) {
          if (m.of || m.there === false || Math.abs(m.x - x) > reach || Math.abs(m.z - z) > reach || Math.abs(m.y - y) > 2.5) continue;
          const v = (m.v ?? 0) * (m.rate ?? 0);
          m.vx = v * m.fx + (m.shove?.vx ?? 0);
          m.vz = v * m.fz + (m.shove?.vz ?? 0);
          found.push(m);
        }
      }
      return found;
    },
    /** Move the circle at p (radius r, standing at height y) out of every
     *  car it is in (`self`: one of the S4's own, not out of the S4). True
     *  if it was in one: p.body is the car, and has the way out (nx, nz). */
    push(p, r, y, self = false) {
      let hit = false;
      for (const body of bodies) {
        if ((self && body === own) || Math.abs(body.y - y) > 2 || !clear(body, p.x, p.z, r)) continue;
        const depth = Math.hypot(out.x, out.z) || 1;
        p.x += out.x;
        p.z += out.z;
        body.nx = out.x / depth;
        body.nz = out.z / depth;
        p.body = body;
        hit = true;
      }
      return hit;
    },
    /** Whether a circle at (x, z), radius r, height y, is in a car: any
     *  car there is (where the player is about to be put, not where he is). */
    overlaps(x, z, r, y) {
      for (const all of [movers, parked]) for (const body of all) if (Math.abs(body.x - x) < 6 && Math.abs(body.z - z) < 6 && Math.abs(body.y - y) <= 2 && body.there !== false && clear(body, x, z, r)) return true;
      return false;
    },
    /** Every car on time and in its place again (the recording's cars). */
    reset() {
      for (const m of [...movers, ...parked]) {
        m.shove = m.slot.shove = null;
        Object.assign(m, m.home);
      }
      for (const m of movers) {
        m.late = 0;
        m.rate = 1;
        m.solid = false;
        m.slot.late = 0;
        m.slot.held = 0;
      }
      bodies.length = 0;
      pushed = [];
      lean.m = null;
    },
  };
}
