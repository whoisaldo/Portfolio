// src/braindance/roam/chase.js: the camera behind the car.
//
// It sits low and close behind the S4, looking past its roof down the
// road. Under way it follows where the car is going and not where it
// points, a moment late, so a turn shows the car's flank and a drift shows
// its whole side. It leans into a slide and nods as the gears go up. The
// faster it goes the lower the camera gets, down to about the boot lid's
// height, and the wider the lens; and in a turn it looks into the turn, so
// the car swings out across the picture. Hard on the throttle the car pulls
// away from it and hard on the brakes it closes in; and the shove a slide
// pays out (vehicle.js `fired`) leaves it behind and opens the lens. A drag swings it round the car by
// hand and it comes back behind when the hand lets go and the car moves on.
//
// It never goes through anything. Each frame the line from the car to
// where the camera wants to be is walked through the map (nav.sight): if a
// wall, a roof or the underside of the deck is in the way the camera comes
// in along the line to just short of it, and if that would put it inside
// the car it goes up instead, over the roof, until the line is clear. It
// comes in at once and goes back out slowly, so a lamp post passing between
// is not a jolt.
//
// With reduced motion the lens does not open with speed, a hit does not
// kick it, it neither drops, swings, leans nor nods, and it keeps its
// distance whatever the car does.
const DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// How steeply it looks down, by default and at its steepest when the city
// crowds it, and the nearest it comes to the car's middle.
const PITCH = 9 * DEG;
const RADIUS = 6.2;
const LEVEL = 3 * DEG;
const UP = 34 * DEG; // how far the hand can look up over the road
const FOCUS = 1; // metres over the ground
const STEEPER = [0, 14 * DEG, 30 * DEG, 48 * DEG, 66 * DEG];
const NEAR = 3.4;
const WIDEN = 12; // degrees the lens opens, all of it at WIDE_AT
const WIDE_AT = 56; // m/s
const LOW = 7.2 * DEG; // how much flatter it looks by then
const SINK = 0.3; // and how much lower down the car, metres, mostly at the last
const SWING = 1.5; // metres it looks into a turn, all of it at SWING_AT
const SWING_AT = 10; // m/s2 across
const HAUL = [0.8, 1.1]; // metres it closes in under braking, is left behind by the throttle
const HAUL_AT = 13; // m/s2 along the car, for all of it
const SHOT = 1.3; // metres a whole shove leaves it behind besides,
const SHOT_WIDE = 9; // and the degrees the lens opens for it
const KICK = 0.22; // metres a hit throws it, and the roll with it
const KICKED = 1.2 * DEG;
export const SETTLES = 0.4; // seconds
// While the Sandevistan is on it moves out to one side of the car's way and
// back from it, low, and looks at what is left behind the car as well: for as
// long as it takes to see it, and then on ahead, where there is a road to be
// steered down.
export const ASIDE = 14 * DEG;
const ASIDE_BACK = 6; // metres
const ASIDE_LOW = 3.5 * DEG;
const ASIDE_LOOK = 5; // metres behind the car
const TRAILED = 0.6; // seconds of that,
const ASIDE_ON = 9; // and metres ahead of it after
const ONWARD = 4; // 1/s it goes from one to the other
const ASIDE_EASE = 3.4; // 1/s
// In a turn the fan behind it opens into an arc: further round, further off
// and up, to see the whole of it.
const ARC = 12 * DEG;
const ARC_BACK = 3.5;
const ARC_UP = 10 * DEG;
const ARC_LOOK = 2.5;
const LEAN = 2.5 * DEG; // into a slide, all of it at LEAN_AT of slip
const LEAN_AT = 30 * DEG;
const NOD = 0.5 * DEG; // on each upshift, over NOD_FOR seconds
const NOD_FOR = 0.32;

/** A hit's shake of the lens, for both of free roam's cameras. */
export function createKick(reduced) {
  const kicked = { x: 0, z: 0, k: 0, t: SETTLES };
  return {
    /** A hit that pushed the car along (nx, nz), `k` 0..1 how hard: the
     *  camera is thrown on the way it was going, and comes back. */
    kick(nx, nz, k) {
      if (reduced || (kicked.t < SETTLES && k < kicked.k)) return;
      Object.assign(kicked, { x: -nx, z: -nz, k: clamp(k, 0, 1), t: 0 });
    },
    clear() {
      kicked.t = SETTLES;
    },
    /** This frame's, `much` of it, put into `pose`; returns the roll with it. */
    shake(dt, pose, much = 1) {
      if (kicked.t >= SETTLES) return 0;
      // Out at once, back through where it was, and still.
      const left = 1 - kicked.t / SETTLES;
      const swung = Math.cos(kicked.t * 26) * left * left * kicked.k * much;
      for (const at of [pose.position, pose.target]) {
        at.x += kicked.x * KICK * swung;
        at.z += kicked.z * KICK * swung;
      }
      const roll = KICKED * Math.cos(kicked.t * 34) * left * left * kicked.k * much;
      kicked.t += dt;
      return roll;
    },
  };
}

export function createChase(nav, { reduced = false } = {}) {
  const hand = { yaw: 0, pitch: PITCH, held: false, idle: 9, wait: 1.2 };
  let yaw = 0;
  let radius = RADIUS;
  let out = RADIUS;
  let lift = 0;
  // How far into its rush the car is, 0..1, and how far it swings, eased.
  let rush = 0;
  let swing = 0;
  // How far the car has pulled away (or it has closed in), -1..1; the shove
  // going on, 0..1, and what of it the lens has.
  let haul = 0;
  let shove = 0;
  let shot = 0;
  const kick = createKick(reduced);
  let lean = 0;
  let nod = NOD_FOR;
  let gear = 1;
  let fresh = true;
  // How far aside it is, -1 (to the left) to 1, and where it is going.
  let aside = 0;
  let asideTo = 0;
  let trailed = 0; // seconds it has been there, and how far it looks on, 0..1
  let onward = 0;
  const focus = { x: 0, y: 0, z: 0 };
  const want = { x: 0, y: 0, z: 0 };

  return {
    /** Behind the car, now (a spawn, a reset, getting back in). */
    reset(radiusNow = RADIUS) {
      hand.yaw = 0;
      hand.pitch = PITCH;
      hand.idle = 9;
      radius = radiusNow;
      lift = 0;
      lean = rush = swing = haul = shove = shot = aside = asideTo = trailed = onward = 0;
      kick.clear();
      nod = NOD_FOR;
      fresh = true;
    },
    drag(dx, dy) {
      hand.yaw -= dx * 0.005;
      hand.pitch = clamp(hand.pitch + dy * 0.004, -UP, 62 * DEG);
      hand.idle = 0;
      hand.wait = 1.2;
    },
    /** The mouse, held by nothing: the same, finer, and it is left where it
     *  was put a while longer before the road has the picture again. */
    look(dx, dy) {
      hand.yaw -= dx * 0.0024;
      hand.pitch = clamp(hand.pitch + dy * 0.002, -UP, 62 * DEG);
      if (Math.abs(dx) + Math.abs(dy) > 0) hand.idle = 0;
      hand.wait = 2.4;
    },
    hold(held) {
      hand.held = held;
    },
    zoom(delta) {
      radius = clamp(radius * Math.exp(delta * 0.001), 5, 13);
    },
    kick: kick.kick,
    /** Out to one side of `car`'s way (the outside of its turn, or the side
     *  with more room), or back behind it. */
    aside(on, car) {
      asideTo = 0;
      if (!on || reduced) return;
      const turning = car.across ?? 0;
      if (Math.abs(turning) > 1.5) {
        asideTo = Math.sign(turning);
        return;
      }
      const room = (side) => {
        const az = (fresh ? car.heading + Math.PI : yaw) + side * ASIDE;
        focus.x = car.x;
        focus.y = car.y + FOCUS;
        focus.z = car.z;
        want.x = car.x + Math.sin(az) * (radius + ASIDE_BACK);
        want.y = car.y + 1.6;
        want.z = car.z + Math.cos(az) * (radius + ASIDE_BACK);
        return nav.sight(focus, want, 0.3);
      };
      asideTo = room(1) >= room(-1) ? 1 : -1;
    },
    /**
     * This frame's pose for `car` (vehicle.js's). `still` holds the
     * camera where the hand has it (photo mode). Returns the roll to give
     * the picture, radians.
     */
    frame(dt, car, pose, still = false) {
      const speed = Math.abs(car.v);
      // The hand's swing goes back to nothing once the car is under way.
      hand.idle = hand.held || still ? 0 : hand.idle + dt;
      if (!still && !hand.held && hand.idle > hand.wait && speed > 1.5) {
        const back = Math.exp(-dt * 2.4);
        hand.yaw = wrap(hand.yaw) * back;
        hand.pitch = PITCH + (hand.pitch - PITCH) * back;
      }
      // The way it is going, as an angle off its nose, once it is going
      // fast enough to have one (backing up, it is still the nose's).
      const pace = Math.hypot(car.v, car.slide);
      const moving = car.v > -1 ? clamp((pace - 7) / 2, 0, 1) : 0;
      const travel = car.heading - (moving ? Math.atan2(car.slide, car.v) * moving : 0);
      const behind = travel + Math.PI;
      if (fresh || dt <= 0) yaw = behind;
      else yaw += wrap(behind - yaw) * (1 - Math.exp(-dt * (reduced ? 9 : 5 - 1.5 * moving + 6 * Math.abs(aside))));
      const fx = Math.sin(travel);
      const fz = Math.cos(travel);
      if (!reduced) {
        const ease = fresh ? 1 : 1 - Math.exp(-dt * 3);
        rush += (Math.min(1, pace / WIDE_AT) - rush) * ease;
        swing += (clamp((car.across ?? 0) / SWING_AT, -1, 1) * clamp((pace - 5) / 12, 0, 1) - swing) * ease;
        haul += (clamp((car.surge ?? 0) / HAUL_AT, -1, 1) - haul) * (fresh ? 1 : 1 - Math.exp(-dt * 4.5));
        if (car.fired > 0) shove = Math.max(car.fired, shove * (car.boost > 0 ? 1 : 0));
        const pushed = shove * clamp((car.boost ?? 0) * 2, 0, 1);
        shot += (pushed - shot) * (1 - Math.exp(-dt * (pushed > shot ? 12 : 3.5)));
      }
      const low = rush * rush * (3 - 2 * rush);
      // (Thrown into a turn the other way, it goes round to its outside.)
      if (asideTo && Math.abs(car.across ?? 0) > 5) asideTo = Math.sign(car.across);
      aside += (asideTo - aside) * (1 - Math.exp(-dt * ASIDE_EASE));
      if (!asideTo && Math.abs(aside) < 1e-3) aside = 0;
      trailed = asideTo ? trailed + dt : 0;
      onward += ((trailed > TRAILED ? 1 : 0) - onward) * (1 - Math.exp(-dt * ONWARD));
      const off = Math.abs(aside);
      const arc = off * Math.abs(swing);
      focus.x = car.x + fx * 0.3;
      focus.y = car.y + FOCUS - SINK * low * low;
      focus.z = car.z + fz * 0.3;
      const reach = radius + 1.1 * rush + (HAUL[haul > 0 ? 1 : 0] * haul + SHOT * shot) * (1 - off) + ASIDE_BACK * off + ARC_BACK * arc;
      // The first pitch, from the hand's up, whose line stays clear far
      // enough out; the last if none does.
      let best = 0;
      let bestAt = 0;
      const az = yaw + hand.yaw + (ASIDE + ARC * Math.abs(swing)) * aside;
      for (const more of STEEPER) {
        const pitch = Math.min(80 * DEG, Math.max(1 * DEG, Math.max(hand.pitch, LEVEL) - LOW * low - ASIDE_LOW * off + ARC_UP * arc) + more);
        want.x = focus.x + Math.sin(az) * Math.cos(pitch) * reach;
        want.y = focus.y + Math.sin(pitch) * reach;
        want.z = focus.z + Math.cos(az) * Math.cos(pitch) * reach;
        const clear = nav.sight(focus, want, 0.3) * reach - 0.3;
        if (clear > best) {
          best = clear;
          bestAt = more;
        }
        if (clear >= Math.min(reach - 0.3, NEAR + more * 3)) break;
      }
      const k = fresh || dt <= 0 ? 1 : 1 - Math.exp(-dt * 6);
      lift += (bestAt - lift) * (bestAt > lift ? 1 - Math.exp(-dt * 14) : k * 0.5);
      if (fresh || dt <= 0) lift = bestAt;
      const pitch = Math.min(80 * DEG, Math.max(1 * DEG, Math.max(hand.pitch, LEVEL) - LOW * low - ASIDE_LOW * off + ARC_UP * arc) + lift);
      // The line again at the pitch it is at, for how far out it may be.
      want.x = focus.x + Math.sin(az) * Math.cos(pitch) * reach;
      want.y = focus.y + Math.sin(pitch) * reach;
      want.z = focus.z + Math.cos(az) * Math.cos(pitch) * reach;
      const far = Math.max(1.2, nav.sight(focus, want, 0.3) * reach - 0.3);
      // In at once, out slowly.
      if (fresh || far < out) out = far;
      else out += (far - out) * (1 - Math.exp(-dt * 2.8));
      fresh = false;
      pose.position.set(focus.x + Math.sin(az) * Math.cos(pitch) * out, focus.y + Math.sin(pitch) * out, focus.z + Math.cos(az) * Math.cos(pitch) * out);
      // Looking a little ahead of the car, so it sits low in the frame.
      const lead = (1.6 + Math.min(3, speed * 0.06)) * (1 - off) + (ASIDE_ON * onward - ASIDE_LOOK * (1 - onward)) * off - ARC_LOOK * arc * (1 - onward);
      pose.target.set(car.x + fx * lead + fz * swing * SWING * (1 - off), car.y + 1.05 + 0.12 * low, car.z + fz * lead - fx * swing * SWING * (1 - off));
      // Looked up past level, it stays where it is over the road and tips.
      if (hand.pitch < LEVEL) pose.target.y += Math.tan(LEVEL - hand.pitch) * pose.position.distanceTo(pose.target);
      pose.fov = 55 + WIDEN * rush + SHOT_WIDE * shot * (1 - off);
      pose.shift = 0;
      if (reduced) return 0;
      if (car.gear > gear && gear > 0) nod = 0;
      gear = car.gear;
      nod = Math.min(NOD_FOR, nod + dt);
      pose.target.y -= Math.sin((nod / NOD_FOR) * Math.PI) * NOD * pose.position.distanceTo(pose.target);
      lean += (LEAN * clamp((Math.sign(car.slide) * car.slip) / LEAN_AT, -1, 1) * moving - lean) * (1 - Math.exp(-dt * 5));
      return lean + kick.shake(dt, pose, 1 - off);
    },
  };
}
