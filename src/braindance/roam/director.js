// src/braindance/roam/director.js: the show's camera, for free roam.
//
// Where chase.js follows the car, this cuts between four set-ups, as a
// chase is shot in an animated show, and never blends from one to the next:
//
//   tail    the lens at bumper height behind the car, wide. It goes down the
//           road's line and not the car's: it turns to where the car is
//           going most of a second late, and is dragged sideways after it,
//           so the car slides across the picture and shows its flank.
//   nose    the same lens ahead of the car, looking back at it.
//   over    from up and ahead, down onto the car and the road rushing by.
//   wheel   on the road beside the front wheel the car is leaning on.
//
// Tail is home. What the car does calls the others (a slide, two wheels in
// the air, a long straight, more than 150 km/h), and a set-up is held long
// enough to be read. Slow, backing up or against a wall it is tail, raised,
// so that the player can see.
//
// The lens is never in a wall, under a bridge or in another car. Before it
// is used, a place for it is tried on the map (nav.sight) and against every
// car near it for the next moment; tail moves over, in or up until there is
// room, and a set-up with none is not cut to, or is cut away from at once.
// With reduced motion there is only tail, and a hit does not shake it.
import { createKick } from "./chase.js";
import { CAR, WALK } from "./nav.js";

const DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const KMH = 1 / 3.6;

export const HOLD = 2.4; // seconds a set-up is kept, at least
export const SOON = 1; // and when it is a crash or a lift that wants another
export const SHOTS = {
  tail: { fov: 74, high: 0.42, off: 5.2 },
  nose: { fov: 74, high: 0.42, off: 5.5 },
  over: { fov: 40, high: 11, off: 9, side: 6, most: 3.5 },
  wheel: { fov: 62, high: 0.3, off: 2.4, most: 2 },
};
export const ACROSS = 3.75; // metres the car slides over: 0.3 of the frame
const HORIZON = 0.58; // of the way down the frame
const LATE = 0.39; // seconds: nine tenths of the way round in 0.9
const DRAG = 1.1; // seconds it is dragged sideways after the car
const RAISED = 1.2;
const LONG = 8; // seconds of tail on a straight, and then nose
const FAST = 150 * KMH;
const SLOW = 15 * KMH;
const SLIDING = 30 * KMH; // slower than this, a slide is only a tight turn
const SLIDE = 14 * DEG;
const WIDE = 25 * DEG;
const WHEEL = [1.4, 0.78]; // the front wheel, ahead and out from the middle
const NEAREST = 0.45; // the lens and any car's side
const CROWDED = 1.5; // and at a crawl, a tall one's: it fills half the picture
const TALL = 1.65; // metres: over a lower one the street is still to be seen
const LOOKOUT = 1.5; // seconds it stays up over a crowd once it has gone up
// How far up a lens has to look for the horizon to be that far down.
const tilt = (fov) => Math.atan((2 * HORIZON - 1) * Math.tan((fov * DEG) / 2));

/** Whether a point standing with the S4, which is going (vx, vz), comes
 *  within `r` of a car (yield.js's `around`) in the next `time` seconds. */
export function meets(o, x, y, z, vx, vz, time, r = NEAREST) {
  if (y > o.y + 2.6 || y < o.y - 1) return false;
  const dx = x - o.x;
  const dz = z - o.z;
  const wx = (vx - o.vx) * time;
  const wz = (vz - o.vz) * time;
  let from = 0;
  let to = 1;
  // In the car's own frame: along it, and across it.
  for (const [p, d, half] of [[dx * o.fx + dz * o.fz, wx * o.fx + wz * o.fz, o.hl + r], [dz * o.fx - dx * o.fz, wz * o.fx - wx * o.fz, o.hw + r]]) {
    if (Math.abs(d) < 1e-6) {
      if (Math.abs(p) > half) return false;
      continue;
    }
    const a = (-half - p) / d;
    const b = (half - p) / d;
    from = Math.max(from, Math.min(a, b));
    to = Math.min(to, Math.max(a, b));
  }
  return from <= to;
}

export function createDirector(nav, { reduced = false } = {}) {
  const kick = createKick(reduced);
  let shot = "tail";
  let held = 0;
  let straight = 0; // seconds it has been going straight
  let wall = 0; // and against something
  let crashed = false;
  let overRest = 0;
  let hidden = 0; // and that something has been over the car
  let tried = 0; // seconds since room for `over` was last looked for
  let wheelRest = 0;
  let sideOf = 1; // which side `over` and `wheel` are on (1 right)
  let line = 0; // the road's line, as an angle
  let over = 0; // how far the car is to the right of it, metres
  let up = 0; // 0..1, how far tail is raised
  let lookout = 0; // seconds left up over the cars that crowded it
  let turned = 0; // where `wheel` stands from its wheel, as an angle,
  let out = SHOTS.wheel.off; // how far,
  let tall = SHOTS.wheel.high; // and how high
  let fresh = true;
  // Tail's and nose's place: how far to the right of the car, how far off
  // along the line, how high over the road; and the road's height there.
  const at = { side: 0, off: 0, high: 0, road: 0 };
  const pos = { x: 0, y: 0, z: 0 };
  const focus = { x: 0, y: 0, z: 0 };
  const probe = { x: 0, y: 0, z: 0 };
  const look = { x: 0, y: 0, z: 1 };
  // Photo mode: the picture as it was, and how far a drag has swung it.
  const kept = { x: 0, y: 0, z: 0 };
  const swung = { yaw: 0, pitch: 0 };

  let near = [];
  let car = null;
  let vx = 0;
  let vz = 0;

  const roadAt = (x, z) => {
    const h = nav.ground(x, z, car.y, CAR | WALK, 1.2);
    return h === h ? h : car.y;
  };
  // (One the S4 is about to hit stops it, and the lens with it: only where
  // that car is now counts.)
  const comes = (o, p, time, room) => meets(o, p.x, p.y, p.z, vx, vz, time && meets(o, car.x, car.y, car.z, vx, vz, time, 0.8) ? 0 : time, room);
  /** Whether o, a tall car, is in the picture within `room` of a lens at p
   *  that is not over its roof. (One behind the lens is not in it.) */
  const crowds = (o, p, room) => {
    if (room <= NEAREST || !(o.tall > TALL) || p.y > o.y + o.tall + 0.35 || !comes(o, p, 0, room)) return false;
    const fx = Math.sin(line);
    const fz = Math.cos(line);
    return (o.x - p.x) * fx + (o.z - p.z) * fz + Math.abs(o.fx * fx + o.fz * fz) * o.hl + Math.abs(o.fz * fx - o.fx * fz) * o.hw >= 0.5;
  };
  /** Whether the lens may be at p: seen from the car with nothing between,
   *  a little air to both sides, and no car coming through it for `time`,
   *  or crowding it (`room`). */
  const clear = (p, time, room = NEAREST) => {
    if (nav.sight(focus, p, 0.2) < 1) return false;
    const fx = Math.sin(line);
    const fz = Math.cos(line);
    for (const s of [0.3, -0.3]) if (!nav.air(p.x - fz * s, p.y, p.z + fx * s, 0.12)) return false;
    for (const o of near) if (comes(o, p, time) || crowds(o, p, room)) return false;
    return true;
  };
  const put = (p, side, off, high, road = null) => {
    const fx = Math.sin(line);
    const fz = Math.cos(line);
    p.x = car.x + fx * off - fz * side;
    p.z = car.z + fz * off + fx * side;
    p.y = (road ?? roadAt(p.x, p.z)) + high;
    return p;
  };
  // Where tail or nose would like to be, and then where else they may.
  const tries = { sides: [0, 0, 0, 0, 0], tail: [1, 0.8, 0.62], nose: [1, 0.84] };
  const place = (name, side, high, time, rise = name === "tail", room = NEAREST) => {
    const way = name === "tail" ? -1 : 1;
    const off = SHOTS[name].off;
    // Beside whatever is in the way: just clear of its nearer flank.
    let beside = side;
    put(probe, side, way * off, high);
    for (const o of near) {
      if (!comes(o, probe, time) && !crowds(o, probe, room)) continue;
      const fx = Math.sin(line);
      const fz = Math.cos(line);
      const b = (o.z - car.z) * fx - (o.x - car.x) * fz;
      const half = Math.abs(o.fx * fx + o.fz * fz) * o.hw + Math.abs(o.fz * fx - o.fx * fz) * o.hl + room + 0.05;
      const edge = b - Math.sign(b) * half;
      if (b * edge > 0 && Math.abs(edge) < Math.abs(beside)) beside = edge;
    }
    Object.assign(tries.sides, [side, beside, side * 0.5, 0, -side * 0.4]);
    const heights = rise ? [high, Math.max(high, RAISED), 2.4, 3.6] : [high];
    for (const h of heights) {
      for (const k of tries[name]) {
        for (const s of tries.sides) {
          put(probe, s, way * off * k, h);
          if (clear(probe, time, room)) return { side: s, off: way * off * k, high: h };
        }
      }
    }
    return null;
  };
  // Up and ahead: room for it for the next `time` seconds of road.
  const overAt = (p, side, ahead = 0) => {
    put(p, side * SHOTS.over.side, SHOTS.over.off + ahead, SHOTS.over.high, car.y);
    return p;
  };
  // Whether p, going where the S4 is, stays in the open air for `time`.
  const airy = (p, time) => {
    const reach = Math.hypot(vx, vz) * time;
    for (let s = 0; s <= reach; s += 0.25) {
      const t = reach ? (s / reach) * time : 0;
      if (!nav.air(p.x + vx * t, p.y, p.z + vz * t, 0.15)) return false;
    }
    return true;
  };
  // (Nothing over the car on the way there: not the deck, not a bridge.)
  const overClear = (side, time) => {
    const reach = Math.hypot(vx, vz) * time;
    if (!airy(overAt(probe, side), time)) return false;
    const from = { ...focus };
    for (let s = 0; s <= reach; s += 1.5) {
      from.x = focus.x + Math.sin(line) * s;
      from.z = focus.z + Math.cos(line) * s;
      if (nav.sight(from, overAt(probe, side, s), 0.3) < 1) return false;
    }
    return true;
  };
  // Beside the front wheel, `turned` round from it.
  const wheelAt = (p, side, angle, off = out, high = tall) => {
    const fx = Math.sin(car.heading);
    const fz = Math.cos(car.heading);
    p.x = car.x + fx * WHEEL[0] - fz * WHEEL[1] * side + Math.sin(angle) * off;
    p.z = car.z + fz * WHEEL[0] + fx * WHEEL[1] * side + Math.cos(angle) * off;
    p.y = roadAt(p.x, p.z) + high;
    return p;
  };
  // Out from its side and a little ahead. (Its right is a smaller heading.)
  const outside = (side) => car.heading - side * 58 * DEG;
  // Round the wheel to where there is room, from where it would rather be;
  // then in closer, and then up over whatever it is (a kerb, its planters).
  const roundWheel = (time, any = true) => {
    const best = outside(sideOf);
    for (const high of any ? [SHOTS.wheel.high, 0.8, 1.6] : [SHOTS.wheel.high]) {
      for (const off of any ? [SHOTS.wheel.off, 1.8] : [SHOTS.wheel.off]) {
        for (const by of [0, 20, 40, -18, 60]) {
          const angle = best + sideOf * by * DEG;
          if (clear(wheelAt(probe, sideOf, angle, off, high), time) && airy(probe, Math.min(time, 0.3))) return { angle, off, high };
        }
      }
    }
    return null;
  };

  const start = (name) => {
    shot = name;
    held = hidden = 0;
    fresh = true;
    crashed = false;
  };
  /** Cut to `name` if there is room for it. */
  const cut = (name, time) => {
    if (name === "tail") {
      start(name);
      return true;
    }
    if (name === "nose") {
      const to = !car.touching && place(name, -ACROSS * Math.tanh(over / ACROSS), SHOTS.nose.high, time);
      if (!to || !airy(put(probe, to.side, to.off, to.high), time)) return false;
    } else if (name === "over") {
      sideOf = Math.sign(over) || 1;
      // (All the way down the road: not looked for each frame.)
      if (tried < 0.1) return false;
      tried = 0;
      if (!overClear(sideOf, HOLD * 1.1)) sideOf = -sideOf;
      if (!overClear(sideOf, HOLD * 1.1)) return false;
    } else {
      sideOf = Math.sign(-car.across) || 1;
      const to = !car.touching && roundWheel(0.5, false);
      if (!to) return false;
      turned = to.angle;
      out = to.off;
      tall = to.high;
    }
    start(name);
    return true;
  };

  return {
    /** Which set-up it is (dev, and the tests). */
    get shot() {
      return shot;
    },
    /** 0 to 1, how far it has settled low behind a car going nowhere. */
    get settled() {
      return shot === "tail" ? up : 0;
    },
    reset() {
      start("tail");
      held = HOLD;
      straight = wall = over = up = lookout = overRest = wheelRest = 0;
      swung.yaw = swung.pitch = 0;
      line = NaN;
      kick.clear();
    },
    kick(nx, nz, k) {
      kick.kick(nx, nz, k);
      if (k > 0.5) crashed = true;
    },
    /** Photo mode only: round the car, where it is held. */
    drag(dx, dy) {
      swung.yaw -= dx * 0.005;
      swung.pitch = clamp(swung.pitch + dy * 0.004, -0.2, 1);
    },
    /**
     * This frame's pose for `car` (vehicle.js's) going (vx, vz) over the
     * ground, with `cars` near it (yield.js's `around`). `lift`: two of its
     * wheels are in the air. `lean`: -1 to 1, the side (1 right) another car
     * is about to go by on, which tail leans to. `still` holds the picture.
     * Returns the roll to give it, radians.
     */
    frame(dt, given, pose, { cars = [], velocity = null, lift = false, lean = 0, still = false } = {}) {
      car = given;
      near = cars;
      vx = velocity?.x ?? 0;
      vz = velocity?.z ?? 0;
      focus.x = car.x;
      focus.y = car.y + 0.95;
      focus.z = car.z;
      if (still && !Number.isNaN(line)) {
        // The same picture, or swung round the car by hand.
        const f = SHOTS[shot].fov;
        pose.fov = f;
        pose.shift = 0;
        const yaw = Math.atan2(kept.x, kept.z) + swung.yaw;
        const far = Math.hypot(kept.x, kept.y - 0.95, kept.z);
        const pitch = clamp(Math.asin((kept.y - 0.95) / far) + swung.pitch, -0.12, 1.3);
        probe.x = focus.x + Math.sin(yaw) * Math.cos(pitch) * far;
        probe.y = Math.max(car.y + 0.3, focus.y + Math.sin(pitch) * far);
        probe.z = focus.z + Math.cos(yaw) * Math.cos(pitch) * far;
        if (!swung.yaw && !swung.pitch) {
          pose.position.set(car.x + kept.x, car.y + kept.y, car.z + kept.z);
          pose.target.set(pose.position.x + look.x * 10, pose.position.y + look.y * 10, pose.position.z + look.z * 10);
        } else {
          const k = nav.sight(focus, probe, 0.2);
          pose.position.set(focus.x + (probe.x - focus.x) * k, focus.y + (probe.y - focus.y) * k, focus.z + (probe.z - focus.z) * k);
          pose.target.set(focus.x, focus.y, focus.z);
        }
        return 0;
      }
      swung.yaw = swung.pitch = 0;

      const pace = Math.hypot(car.v, car.slide);
      const travel = pace > 2 && car.v > -1 ? car.heading - Math.atan2(car.slide, car.v) : car.heading;
      if (Number.isNaN(line)) line = travel;
      // The line it follows, and the car's way off it.
      line = wrap(line + wrap(travel - line) * (1 - Math.exp(-dt / LATE)));
      over += (pace * Math.sin(line - travel) - over / DRAG) * dt;
      const slid = ACROSS * Math.tanh(over / ACROSS);

      held += dt;
      tried += dt;
      overRest = Math.max(0, overRest - dt);
      wheelRest = Math.max(0, wheelRest - dt);
      straight = Math.abs(car.across) < 2.5 && car.slip < 5 * DEG && pace > 11 ? straight + dt : 0;
      wall = car.touching ? wall + dt : Math.max(0, wall - dt);
      const calm = car.v < -0.3 || pace < SLOW || wall > 0.25;
      up += ((calm ? 1 : 0) - up) * (1 - Math.exp(-dt / 0.35));

      // ---- which set-up ----
      if (reduced) shot = "tail";
      else {
        const most = shot === "nose" ? (car.slip > SLIDE / 2 ? 6 : 3) : SHOTS[shot].most ?? Infinity;
        if (shot !== "tail" && (held >= most || ((calm || crashed) && held >= SOON) || (shot === "nose" && held >= HOLD && !(straight > 0) && car.slip < SLIDE / 2))) {
          if (shot === "over") overRest = 9;
          if (shot === "wheel") wheelRest = 3;
          // (Out of the wheel with the slide still going, it is seen whole.)
          if (!(shot === "wheel" && car.slip > SLIDE && !calm && !crashed && cut("nose", 0.7))) cut("tail");
        }
        if (!calm && shot !== "wheel" && wheelRest <= 0) {
          if (lift && held >= SOON) cut("wheel");
          else if (car.slip > WIDE && pace > SLIDING && held >= HOLD) cut("wheel");
        }
        if (!calm && shot === "tail" && held >= HOLD) {
          if (car.slip > SLIDE) pace > SLIDING && cut("nose", 0.7);
          else {
            // (Fast enough for it, the one from above comes first.)
            const above = pace > FAST && overRest <= 0;
            if (!(above && straight > 0.3 && cut("over")) && held > LONG + (above ? 4 : 0) && straight > 1) cut("nose", 2);
          }
        }
        crashed = false;
      }

      // ---- where that is ----
      let dir = line;
      let pitch = tilt(SHOTS[shot].fov);
      if (shot === "nose" || shot === "wheel") {
        // No room for it any more: home, now.
        let ok = false;
        if (shot === "nose") {
          const to = place("nose", -slid, SHOTS.nose.high, 0.4, true);
          ok = Boolean(to);
          if (ok) ease(to, dt);
          dir = line + Math.PI;
        } else {
          const to = roundWheel(0.3) ?? roundWheel(0.05);
          ok = Boolean(to);
          if (ok) {
            const k = 1 - Math.exp(-dt / 0.2);
            turned += wrap(to.angle - turned) * k;
            out += (to.off - out) * k;
            tall += (to.high - tall) * k;
            if (!clear(wheelAt(pos, sideOf, turned), 0)) {
              turned = to.angle;
              out = to.off;
              tall = to.high;
            }
          }
          wheelAt(pos, sideOf, turned);
          // At the car's flank just behind that wheel.
          const back = 0.55;
          dir = Math.atan2(car.x + Math.sin(car.heading) * back - pos.x, car.z + Math.cos(car.heading) * back - pos.z);
        }
        if (!ok) {
          start("tail");
          dir = line;
          pitch = tilt(SHOTS.tail.fov);
        }
      } else if (shot === "over") {
        overAt(pos, sideOf);
        // (A wire across the view for a moment is nothing.)
        hidden = nav.sight(focus, pos, 0.3) < 1 ? hidden + dt : 0;
        if (airy(pos, 0.1) && hidden < 0.1) {
          // A little off the middle, and slowly further, toward the corner.
          const gone = held / SHOTS.over.most;
          dir = Math.atan2(car.x - pos.x, car.z - pos.z) - sideOf * (3 + 7 * gone) * DEG;
          pitch = -(42 - 2.5 * gone) * DEG;
        } else {
          start("tail");
          pitch = tilt(SHOTS.tail.fov);
        }
      }
      if (shot === "tail") {
        const high = SHOTS.tail.high + (RAISED - SHOTS.tail.high) * up;
        const side = -slid + (reduced ? 0 : lean * 0.5);
        // Stopped among cars, beside a van's flank or behind its tail, it
        // looks on from over them, and does not bob as each goes by.
        lookout = calm ? Math.max(0, lookout - dt) : 0;
        const find = (from) => place("tail", side, from, 0.45, true, CROWDED);
        let room = calm ? find(high) : null;
        if (room?.high > RAISED + 0.1) lookout = LOOKOUT;
        else if (lookout > 0) room = find(at.high) ?? room;
        ease(room ?? place("tail", side, high, 0.45) ?? { side: 0, off: -2.9, high: 2.4 }, dt, calm ? 5 : 11);
      }
      // (Up over what was in its way, it looks down at the car.)
      if ((shot === "tail" || shot === "nose") && at.high > RAISED + 0.1) pitch = -Math.atan((at.high - 1) / Math.abs(at.off)) * clamp((at.high - RAISED) / 1.2, 0, 1);
      fresh = false;
      look.x = Math.sin(dir) * Math.cos(pitch);
      look.y = Math.sin(pitch);
      look.z = Math.cos(dir) * Math.cos(pitch);
      kept.x = pos.x - car.x;
      kept.y = pos.y - car.y;
      kept.z = pos.z - car.z;
      pose.position.set(pos.x, pos.y, pos.z);
      pose.target.set(pos.x + look.x * 10, pos.y + look.y * 10, pos.z + look.z * 10);
      pose.fov = SHOTS[shot].fov;
      pose.shift = 0;
      return kick.shake(dt, pose);
    },
  };

  // Toward a place that is clear, quickly; and if where that leaves it on
  // the way is not, there at once.
  function ease(to, dt, rate = 11) {
    const k = fresh ? 1 : 1 - Math.exp(-dt * rate);
    at.side += (to.side - at.side) * k;
    at.off += (to.off - at.off) * k;
    at.high += (to.high - at.high) * k;
    if (fresh || at.off * to.off < 0) Object.assign(at, to);
    put(pos, at.side, at.off, at.high);
    if (!clear(pos, 0)) {
      Object.assign(at, to);
      put(pos, at.side, at.off, at.high);
    }
    const road = pos.y - at.high;
    at.road = fresh ? road : at.road + (road - at.road) * (1 - Math.exp(-dt * 14));
    pos.y = Math.max(pos.y - 0.12, at.road + at.high);
  }
}
