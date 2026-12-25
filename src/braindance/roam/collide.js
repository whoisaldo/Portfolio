// src/braindance/roam/collide.js: the sums of a collision in free roam.
//
// What a hit takes off the S4 and gives the car it hit, how far that turns
// either of them, and the hit car's own slide away and its way back to its
// line. Plain numbers, no three.js and no map: whoever asks says what is in
// the way (yield.js for the traffic, vehicle.js for the walls).
const DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// A traffic car's, over the S4's: about half, so that the S4 goes through a
// street and is not stopped by it. (How hard a hit looks and sounds is how
// fast the two met, whatever they weigh.)
export const MASS = 0.55;
export const BOUNCE = 0.3;
export const WALL_BOUNCE = 0.15;
const STEEP = Math.SQRT1_2; // a wall met more squarely than 45 degrees
export const NOSE = 12 * DEG; // the most a hit turns the S4

/** Two cars closing at `closing` m/s along the line between them: what
 *  comes off the S4 and what the other is given, m/s along that line. */
export function share(closing) {
  const off = ((1 + BOUNCE) * closing * MASS) / (1 + MASS);
  return { off, given: off / MASS };
}

/** What a wall takes: all that went into it, and a little back if it was
 *  met squarely (and not merely leant on). */
export const offWall = (closing, speed) => (closing > 2 && closing > STEEP * speed ? 1 + WALL_BOUNCE : 1) * closing;

/** The turning a push along (nx, nz) at (rx, rz) from the middle gives, in
 *  metres of lever: positive to the left, as a heading grows. */
export const lever = (rx, rz, nx, nz) => rz * nx - rx * nz;

/** How far a hit that took `off`, `right` metres to the right of the S4's
 *  middle, turns its nose: away from what it hit. */
export const noseTurn = (right, off) => NOSE * clamp(right / 0.6, -1, 1) * clamp(off / 8, 0, 1);

// How far a car can be sent off its line, metres and radians.
export const MOVING = { far: 6, turn: 35 * DEG };
export const PARKED = { far: 4, turn: 35 * DEG, stays: true };
// And one hit so hard that it is seen from over the road (overhead.js).
export const THROWN = { near: 3, far: 6, turn: 70 * DEG };
// One the S4 leans on with the throttle held (yield.js `shoulder`): how long
// that takes to begin, how far one hold of it can push a car on from where it
// was, how far round, how fast along and what share of that it goes aside at.
// Boxed in: how long the S4 is held up before all of it gives, and how far
// round a car goes then; and how long it leans in all, going back and forth
// over the same metre and a half, before they go up over the kerb as well.
export const LEAN = 0.25; // seconds
export const SHOVED = { far: 4.4, turn: 14 * DEG, most: 3.1, gains: 6, aside: 0.8, waits: 0.6, boxed: 60 * DEG, wedged: 2 };
export const GRIP = 40; // m/s2 it scrubs its shove off at
export const BACK = 3; // seconds it takes to come back to its line
export const SETTLE = 3.5; // and stands, its hazards on, before it does

/** A car's shove: how far off its line it is (x, z, yaw), as traffic.js
 *  draws it, and how it is getting on with that. */
export function createShove(most = MOVING) {
  return { x: 0, z: 0, yaw: 0, vx: 0, vz: 0, spin: 0, slow: 0, still: 0, brake: 0, hazard: false, phase: "", back: 0, from: { x: 0, z: 0, yaw: 0 }, most };
}

/** Send it off at (vx, vz) more than it had, turning `by` before it stops. */
export function launch(s, vx, vz, by) {
  s.vx += vx;
  s.vz += vz;
  const v = Math.hypot(s.vx, s.vz);
  if (v < 1e-3) return;
  const far = clamp((v * v) / (2 * GRIP), s.most.near ?? 0, s.most.far);
  s.slow = (v * v) / (2 * far);
  const time = v / s.slow;
  s.spin = (2 * clamp(by, -s.most.turn, s.most.turn)) / time;
  s.still = Math.abs(s.spin) / time;
  s.phase = "slide";
  s.back = 0;
}

/**
 * One frame of it. `clear(x, z, yaw)` is whether the car could stand that
 * far off its line, `open(x, z, yaw)` the same with the player and the rest
 * of the traffic counted, for the way back. Returns the speed it was
 * stopped at by something in its way, or 0.
 */
export function moveShove(s, dt, clear, open) {
  if (dt <= 0 || !s.phase || s.phase === "push" || s.phase === "aside") return 0;
  if (s.phase === "slide") {
    const v = Math.hypot(s.vx, s.vz);
    const left = Math.max(0, v - s.slow * dt);
    const k = v > 0 ? (v + left) / (2 * v) : 0;
    let x = s.x + s.vx * k * dt;
    let z = s.z + s.vz * k * dt;
    const spun = Math.sign(s.spin) * Math.max(0, Math.abs(s.spin) - s.still * dt);
    const yaw = clamp(s.yaw + ((s.spin + spun) / 2) * dt, -s.most.turn, s.most.turn);
    s.spin = spun;
    const far = Math.hypot(x, z);
    if (far > s.most.far) {
      x *= s.most.far / far;
      z *= s.most.far / far;
      s.vx = s.vz = 0;
    } else {
      s.vx *= v > 0 ? left / v : 0;
      s.vz *= v > 0 ? left / v : 0;
    }
    let stopped = 0;
    if (clear(x, z, yaw)) {
      s.x = x;
      s.z = z;
      s.yaw = yaw;
    } else {
      stopped = v;
      s.vx = s.vz = s.spin = 0;
    }
    if (Math.hypot(s.vx, s.vz) < 0.05) {
      s.vx = s.vz = s.spin = 0;
      s.phase = "rest";
      s.back = 0;
    }
    return stopped;
  }
  if (s.most.stays) {
    s.back += dt;
    return 0;
  }
  if (s.phase === "rest") {
    s.back += dt;
    if (s.back < SETTLE) return 0;
    for (let k = 0.25; k <= 1; k += 0.25) if (!open(s.x * (1 - k), s.z * (1 - k), s.yaw * (1 - k))) return 0;
    Object.assign(s.from, { x: s.x, z: s.z, yaw: s.yaw });
    s.phase = "back";
    s.back = 0;
  }
  // Easing home, and waiting where it is for whoever gets in the way.
  const t = Math.min(1, s.back + dt / BACK);
  const k = 1 - t * t * (3 - 2 * t);
  if (t < 1 && !open(s.from.x * k, s.from.z * k, s.from.yaw * k)) return 0;
  s.back = t;
  s.x = s.from.x * k;
  s.z = s.from.z * k;
  s.yaw = s.from.yaw * k;
  if (t === 1) s.phase = "";
  return 0;
}

/** The room people give the S4 at `v` m/s: a circle this far ahead of its
 *  middle and this wide, which has the whole of the car in it. `lens`: 0 to
 *  1, how far the show's camera has settled behind it (director.js), which
 *  has them out from between the two as well. */
export function berth(v, lens = 0) {
  const ahead = clamp(v * 0.08 - 1.3 * lens, -1.3, 1.3);
  return { ahead, side: 2.65 + Math.abs(ahead) };
}
