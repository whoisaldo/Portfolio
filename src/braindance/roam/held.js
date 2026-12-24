// src/braindance/roam/held.js: a job won at the wheel, held.
//
// The picture cuts to a lens at bumper height ahead of the S4, off one front
// corner and looking back at it, while the city goes at a tenth of its speed;
// the word lands on that, and it cuts back to where the player was driving.
// The city is in a few flat violets meanwhile and the S4 in its own colours
// (sandevistan.js, hold): `k` is how far that has run out from it.
// About a second, in which the S4 goes no more than a few metres, so
// nothing can happen that is not seen. Time comes back over a moment more.
//
// Only where there is room for it: a lens with a wall or a car between it and
// the S4 is not cut to, and the time is held without it.
import { meets } from "./director.js";

export const LASTS = 1.1; // seconds, of the player's
export const PACE = 0.1; // of the speed of time, meanwhile
export const BACK = 0.3; // seconds it takes to come back
export const FAST = 6; // m/s: standing, there is nothing to hold
export const FOV = 52;
// Ahead of the S4's middle, to its side, and over the road; the first that
// has room. The lens draws in on it a little.
const PLACES = [[6.4, 2.5], [6.4, -2.5], [5.4, 3.1], [5.4, -3.1], [7.4, 0.6]];
const HIGH = 0.55;
const DRAWS = 0.9;
const AIM = 1.75; // metres over the road it looks at: the word goes over the car
const ROOM = 0.5;
const RUNS = 0.14; // seconds the colours take to cross the picture

/** `nav` is the map, for what is in the way. */
export function createHeld(nav, { reduced = false } = {}) {
  let t = Infinity;
  let place = null;
  let fx = 0;
  let fz = 1;
  const eye = { x: 0, y: 0, z: 0 };
  const mid = { x: 0, y: 0, z: 0 };
  const put = ([ahead, side], car, on = 0) => {
    const off = ahead - DRAWS * on;
    eye.x = car.x + fx * off - fz * side;
    eye.y = car.y + HIGH;
    eye.z = car.z + fz * off + fx * side;
  };
  const open = (car, cars) => {
    mid.x = car.x;
    mid.y = car.y + 0.9;
    mid.z = car.z;
    if (nav.sight(mid, eye, 0.2) < 1) return false;
    // (Nor a post, near the lens or beside it: sight looks past those.)
    const [dx, dz] = [mid.x - eye.x, mid.z - eye.z];
    const far = Math.hypot(dx, dz);
    for (let d = 0; d < far - 2.6; d += 0.4) for (const s of [-0.45, 0, 0.45]) if (!nav.air(eye.x + (dx * d - dz * s) / far, eye.y + 0.25, eye.z + (dz * d + dx * s) / far, 0.12)) return false;
    for (const k of [1, 0.6]) {
      const [x, z] = [car.x + (eye.x - car.x) * k, car.z + (eye.z - car.z) * k];
      if (cars.some((o) => meets(o, x, car.y + HIGH, z, 0, 0, 0, ROOM))) return false;
    }
    return true;
  };
  return {
    /** The picture is this one's. */
    get on() {
      return t < LASTS && Boolean(place);
    },
    get k() {
      return this.on ? Math.min(1, t / RUNS) : 0;
    },
    /** Won, by a `car` going (vx, vz) with these `cars` round it. True if it
     *  is held. */
    begin(car, vx, vz, cars = []) {
      const v = Math.hypot(vx, vz);
      if (reduced || v < FAST) return false;
      t = 0;
      [fx, fz] = [vx / v, vz / v];
      place = PLACES.find((p) => (put(p, car), open(car, cars))) ?? null;
      return true;
    },
    /** How much of a frame of `dt` the world goes on for. */
    pace(dt) {
      t += dt;
      return t < LASTS ? PACE : Math.min(1, PACE + ((1 - PACE) * (t - LASTS)) / BACK);
    },
    frame(car, pose) {
      put(place, car, t / LASTS);
      pose.position.set(eye.x, eye.y, eye.z);
      pose.target.set(car.x, car.y + AIM, car.z);
      pose.fov = FOV;
      pose.shift = 0;
    },
    stop() {
      t = Infinity;
    },
  };
}
