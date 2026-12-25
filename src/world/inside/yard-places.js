// src/world/inside/yard-places.js: a container yard in Watson, the night Maine's
// crew walked back through it. From the middle of the open ground, metres: they
// come up it from the south (+z), and he is on top of the container at the far
// side.
export const YARD = { x: 8.4, z0: -3.3, z1: 6.6 };
export const PERCH = { at: [0.8, 2.6, -5.0], faces: -0.12 };
export const BARREL = [1.05, -3.75];
/** The crew: their backs to where they came from (crew.js: along, out, turned,
 *  and up: Rebecca's crate is under the ground here). */
export const WALKERS = { at: [0, 0, 1.2], faces: Math.PI };
export const STEPS_ = { maine: [1.6, 0, -0.12], dorio: [2.7, -0.2, -0.25], rebecca: [-0.6, 0.3, 0.1, -0.505], kiwi: [-2.0, -0.1, 0.3], pilar: [0.4, 1.6, -0.1] };
export const LUCY_WALKS = { at: [3.3, 0, 0.4], faces: Math.PI + 0.35 };
/** Where Pilar stood. */
export const FELL = [-0.4, -0.4];
/** Containers: [x, y (which row up), z, turned, paint, its name]. Each 6.1 by 2.44. */
export const STACKS = [
  [0.4, 0, -5.4, 0, 3, "petro"], [6.9, 0, -5.6, 0.04, 0, "kaukaz"], [6.6, 1, -5.7, -0.03, 2, "bio"], [-6.2, 0, -5.5, -0.05, 1, "bio"], [-6.4, 1, -5.6, 0.02, 0, "watson"], [-6.1, 2, -5.6, 0, 3, "kaukaz"],
  [-9.9, 0, -0.6, Math.PI / 2, 2, "kaukaz"], [-9.9, 1, -0.4, Math.PI / 2, 3, "petro"], [-9.8, 0, 5.8, Math.PI / 2 + 0.05, 0, "petro"],
  [9.9, 0, -0.8, Math.PI / 2, 1, "petro"], [9.9, 0, 5.6, Math.PI / 2, 3, "watson"], [9.95, 1, 5.4, Math.PI / 2 + 0.04, 2, "kaukaz"], [9.9, 2, 5.5, Math.PI / 2, 0, "bio"],
  [0.6, 0, -9.2, 0.02, 2, "kaukaz"], [0.2, 1, -9.3, 0, 1, "watson"], [7.0, 0, -9.4, 0, 3, "bio"], [7.2, 1, -9.4, 0, 0, "petro"], [7.0, 2, -9.4, 0.03, 1, "kaukaz"], [-6.5, 0, -9.4, 0, 2, "petro"], [-6.5, 1, -9.4, 0, 0, "bio"], [-6.4, 2, -9.5, 0, 1, "watson"], [-6.4, 3, -9.5, 0.02, 2, "kaukaz"],
];
export const LAMPS = [[-7.3, 6.2, 2.6], [7.4, 6.2, -3.0]];
