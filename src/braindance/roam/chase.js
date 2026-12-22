// src/braindance/roam/chase.js: the camera behind the car.
//
// It sits low and close behind the S4, looking past its roof down the
// road. Under way it follows where the car is going and not where it
// points, a moment late, so a turn shows the car's flank and a drift shows
// its whole side. It leans into a slide and nods as the gears go up. A drag swings it round the car by hand and it comes back
// behind when the hand lets go and the car moves on.
//
// It never goes through anything. Each frame the line from the car to
// where the camera wants to be is walked through the map (nav.sight): if a
// wall, a roof or the underside of the deck is in the way the camera comes
// in along the line to just short of it, and if that would put it inside
// the car it goes up instead, over the roof, until the line is clear. It
// comes in at once and goes back out slowly, so a lamp post passing between
// is not a jolt.
//
// With reduced motion the lens does not open with speed, a knock does not
// shake it, and it neither leans nor nods.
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
const WIDEN = 14; // degrees the lens opens, all of it at WIDE_AT
const WIDE_AT = 60; // m/s
const LEAN = 2.5 * DEG; // into a slide, all of it at LEAN_AT of slip
const LEAN_AT = 30 * DEG;
const NOD = 0.5 * DEG; // on each upshift, over NOD_FOR seconds
const NOD_FOR = 0.32;

export function createChase(nav, { reduced = false } = {}) {
  const hand = { yaw: 0, pitch: PITCH, held: false, idle: 9 };
  let yaw = 0;
  let radius = RADIUS;
  let out = RADIUS;
  let lift = 0;
  let shake = 0;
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
      shake = lean = 0;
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
    /** A knock, metres a second into the wall: the camera feels it. */
    knock(speed) {
      if (!reduced) shake = Math.max(shake, clamp(speed / 14, 0, 1));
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
      focus.x = car.x + fx * 0.3;
      focus.y = car.y + FOCUS;
      focus.z = car.z + fz * 0.3;
      const reach = radius + (reduced ? 0 : Math.min(1.4, speed * 0.03));
      // The first pitch, from the hand's up, whose line stays clear far
      // enough out; the last if none does.
      let best = 0;
      let bestAt = 0;
      const az = yaw + hand.yaw;
      for (const more of STEEPER) {
        const pitch = Math.min(80 * DEG, hand.pitch + more);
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
      const pitch = Math.min(80 * DEG, hand.pitch + lift);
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
      pose.target.set(car.x + fx * lead, car.y + 1.05, car.z + fz * lead);
      pose.fov = 55 + (reduced ? 0 : WIDEN * Math.min(1, pace / WIDE_AT));
      pose.shift = 0;
      if (reduced) return 0;
      if (car.gear > gear && gear > 0) nod = 0;
      gear = car.gear;
      nod = Math.min(NOD_FOR, nod + dt);
      pose.target.y -= Math.sin((nod / NOD_FOR) * Math.PI) * NOD * pose.position.distanceTo(pose.target);
      lean += (LEAN * clamp((Math.sign(car.slide) * car.slip) / LEAN_AT, -1, 1) * moving - lean) * (1 - Math.exp(-dt * 5));
      shake *= Math.exp(-dt * 9);
      return lean + (shake > 0.01 ? Math.sin(performance.now() * 0.09) * shake * 0.012 : 0);
    },
  };
}
