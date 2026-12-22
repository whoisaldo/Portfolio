// src/braindance/roam/chase.js: the camera behind the car.
//
// It sits low and close behind the S4, looking past its roof down the
// road. Under way it follows where the car is going and not where it
// points, a moment late, so a turn shows the car's flank and a drift shows
// its whole side. It leans into a slide and nods as the gears go up. The
// faster it goes the lower the camera gets, down to about the boot lid's
// height, and the wider the lens; and in a turn it looks into the turn, so
// the car swings out across the picture. A drag swings it round the car by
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
// kick it, and it neither drops, swings, leans nor nods.
const DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// How steeply it looks down, by default and at its steepest when the city
// crowds it, and the nearest it comes to the car's middle.
const PITCH = 9 * DEG;
const RADIUS = 6.2;
const FOCUS = 1; // metres over the ground
const STEEPER = [0, 14 * DEG, 30 * DEG, 48 * DEG, 66 * DEG];
const NEAR = 3.4;
const WIDEN = 12; // degrees the lens opens, all of it at WIDE_AT
const WIDE_AT = 56; // m/s
const LOW = 7.2 * DEG; // how much flatter it looks by then
const SINK = 0.3; // and how much lower down the car, metres, mostly at the last
const SWING = 1.5; // metres it looks into a turn, all of it at SWING_AT
const SWING_AT = 10; // m/s2 across
const KICK = 0.22; // metres a hit throws it, and the roll with it
const KICKED = 1.2 * DEG;
export const SETTLES = 0.4; // seconds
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
    /** This frame's, put into `pose`; returns the roll with it. */
    shake(dt, pose) {
      if (kicked.t >= SETTLES) return 0;
      // Out at once, back through where it was, and still.
      const left = 1 - kicked.t / SETTLES;
      const swung = Math.cos(kicked.t * 26) * left * left * kicked.k;
      for (const at of [pose.position, pose.target]) {
        at.x += kicked.x * KICK * swung;
        at.z += kicked.z * KICK * swung;
      }
      const roll = KICKED * Math.cos(kicked.t * 34) * left * left * kicked.k;
      kicked.t += dt;
      return roll;
    },
  };
}

export function createChase(nav, { reduced = false } = {}) {
  const hand = { yaw: 0, pitch: PITCH, held: false, idle: 9 };
  let yaw = 0;
  let radius = RADIUS;
  let out = RADIUS;
  let lift = 0;
  // How far into its rush the car is, 0..1, and how far it swings, eased.
  let rush = 0;
  let swing = 0;
  const kick = createKick(reduced);
  let lean = 0;
  let nod = NOD_FOR;
  let gear = 1;
  let fresh = true;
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
      lean = rush = swing = 0;
      kick.clear();
      nod = NOD_FOR;
      fresh = true;
    },
    drag(dx, dy) {
      hand.yaw -= dx * 0.005;
      hand.pitch = clamp(hand.pitch + dy * 0.004, 3 * DEG, 62 * DEG);
      hand.idle = 0;
    },
    hold(held) {
      hand.held = held;
    },
    zoom(delta) {
      radius = clamp(radius * Math.exp(delta * 0.001), 5, 13);
    },
    kick: kick.kick,
    /**
     * This frame's pose for `car` (vehicle.js's). `still` holds the
     * camera where the hand has it (photo mode). Returns the roll to give
     * the picture, radians.
     */
    frame(dt, car, pose, still = false) {
      const speed = Math.abs(car.v);
      // The hand's swing goes back to nothing once the car is under way.
      hand.idle = hand.held || still ? 0 : hand.idle + dt;
      if (!still && !hand.held && hand.idle > 1.2 && speed > 1.5) {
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
      else yaw += wrap(behind - yaw) * (1 - Math.exp(-dt * (reduced ? 9 : 5 - 1.5 * moving)));
      const fx = Math.sin(travel);
      const fz = Math.cos(travel);
      if (!reduced) {
        const ease = fresh ? 1 : 1 - Math.exp(-dt * 3);
        rush += (Math.min(1, pace / WIDE_AT) - rush) * ease;
        swing += (clamp((car.across ?? 0) / SWING_AT, -1, 1) * clamp((pace - 5) / 12, 0, 1) - swing) * ease;
      }
      const low = rush * rush * (3 - 2 * rush);
      focus.x = car.x + fx * 0.3;
      focus.y = car.y + FOCUS - SINK * low * low;
      focus.z = car.z + fz * 0.3;
      const reach = radius + 1.1 * rush;
      // The first pitch, from the hand's up, whose line stays clear far
      // enough out; the last if none does.
      let best = 0;
      let bestAt = 0;
      const az = yaw + hand.yaw;
      for (const more of STEEPER) {
        const pitch = Math.min(80 * DEG, Math.max(1 * DEG, hand.pitch - LOW * low) + more);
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
      const pitch = Math.min(80 * DEG, Math.max(1 * DEG, hand.pitch - LOW * low) + lift);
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
      const lead = 1.6 + Math.min(3, speed * 0.06);
      pose.target.set(car.x + fx * lead + fz * swing * SWING, car.y + 1.05 + 0.12 * low, car.z + fz * lead - fx * swing * SWING);
      pose.fov = 55 + WIDEN * rush;
      pose.shift = 0;
      if (reduced) return 0;
      if (car.gear > gear && gear > 0) nod = 0;
      gear = car.gear;
      nod = Math.min(NOD_FOR, nod + dt);
      pose.target.y -= Math.sin((nod / NOD_FOR) * Math.PI) * NOD * pose.position.distanceTo(pose.target);
      lean += (LEAN * clamp((Math.sign(car.slide) * car.slip) / LEAN_AT, -1, 1) * moving - lean) * (1 - Math.exp(-dt * 5));
      return lean + kick.shake(dt, pose);
    },
  };
}
