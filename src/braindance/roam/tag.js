// src/braindance/roam/tag.js: where the mark over whoever is looked for may
// stand in the picture (hud/Guide.jsx).
import { Vector3 } from "three";

const v = new Vector3();
const WIDE = 0.08; // half the mark's own width, of half the picture's
const EASE = 0.08; // over how much more it comes down again
const GAP = 0.03;
const HALF = [0.95, 2.3]; // the S4's, metres
const ROOF = 1.45;

/** How high (-1 to 1) a mark at (x, y) stands so as not to be over the S4:
 *  `car` as `camera` sees it. Down the sides of it, it comes down to y. */
export function clearOf(x, y, car, camera) {
  const s = Math.sin(car.heading);
  const c = Math.cos(car.heading);
  let left = Infinity;
  let right = -Infinity;
  let top = -Infinity;
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      const [across, along] = [a * HALF[0], b * HALF[1]];
      v.set(car.x + c * across + s * along, car.y + ROOF, car.z - s * across + c * along).applyMatrix4(camera.matrixWorldInverse);
      if (v.z > -0.5) return y;
      v.applyMatrix4(camera.projectionMatrix);
      left = Math.min(left, v.x);
      right = Math.max(right, v.x);
      top = Math.max(top, v.y);
    }
  }
  const out = Math.max(left - x, x - right, 0);
  const k = Math.min(1, Math.max(0, 1 - (out - WIDE) / EASE));
  return Math.max(y, y + (top + GAP - y) * k);
}
