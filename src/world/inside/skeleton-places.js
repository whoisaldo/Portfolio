// src/world/inside/skeleton-places.js: the last job, out in the Badlands: the
// inside of Arasaka's truck, and the plain it stopped on. Metres; the truck from
// the middle of its floor at the door, its load at -z; the plain from where the
// Cyberskeleton stands up, Night City and the sun behind it at -z.
export const TUBE = { w: 2.6, tall: 4.4, z0: -14, z1: 2.4 };
/** Across it, from the floor round (x, y): eight corners. */
export const ROUND_ = [[1.75, 0], [2.6, 1.0], [2.6, 3.2], [1.5, 4.4], [-1.5, 4.4], [-2.6, 3.2], [-2.6, 1.0], [-1.75, 0]];
export const CELL = { r: 4.3, z: -17.6, tall: 5.6 }; // the round end of it, and its middle
export const CRADLE = { at: [0, 0.32, -18.7], faces: 0 };
export const CREW_IN = { rebecca: { at: [1.35, 0, -10.6], faces: -2.62 }, kiwi: { at: [-1.6, 0, -7.4], faces: 1.35 }, falco: { at: [1.5, 0, -3.2], faces: -2.66 } };
export const DAVID_IN = { at: [0.75, 0, -13.7], faces: Math.PI + 0.12 };
export const RIBS = [0.6, -3, -6.6, -10.2, -13.8];

/** Where it is seen from while it is walked about: how high, how far behind,
 *  and how far to its right. */
export const OVER = 4.3;
export const BACK = 6.6;
export const ASIDE = 3.7;
export const FIELD = { x: 40, z0: -46, z1: 24 };
export const SUN_B = [-0.42, 0.13, -0.9];
export const ROAD_B = 7.5; // the road's middle (x), and half of it
export const HAULER = { at: [10.5, 0, 9], faces: 0.32, long: 15, r: 2.3 };
/** After it: where it stands; who is looking, by the truck; and close to, she
 *  on his arm. */
export const STILL = { at: [1.0, 0, -7], faces: 0.36 };
export const SEES = { rebecca: { at: [5.95, 0, 2.3], faces: Math.PI + 0.5 }, falco: { at: [7.0, 0, 2.1], faces: Math.PI + 0.62 } };
export const NEAR_ = { rebecca: { at: [1.85, 0.72, -5.38], faces: Math.PI + 0.42 }, falco: { at: [3.2, 0, -4.3], faces: Math.PI + 0.62 } };

/** Militech, as they come: [what, from x, z, to x, z]. Who is a "man", a "tank"
 *  (their Basilisk: it takes a whole pull) or a "bird" (their Manticore: looked
 *  at, and pulled down). */
export const WAVES = [
  [["man", -7, -28, -4.2, -8.5], ["man", -3, -29, -1.4, -9.6], ["man", 1, -28, 1.6, -8.2], ["man", 5, -29, 4.4, -9.4], ["man", 9, -27, 7.2, -8.4], ["man", -11, -27, -7.4, -10.2]],
  [["tank", -26, -42, -8.5, -15.5], ["man", 16, -22, 10.4, -4.5], ["man", 19, -20, 12.6, -2.8], ["man", 15, -27, 9.2, -8], ["man", -20, -16, -10.4, -4.4], ["man", -23, -14, -12.2, -2.4], ["tank", 24, -44, 8.5, -17]],
  [["bird", -34, -40, -9.5, -14], ["man", -6, -36, -3.4, -10.5], ["man", 0, -37, 0.4, -9], ["man", 6, -36, 3.8, -10.8], ["bird", 36, -36, 11, -13], ["tank", 2, -48, 1.5, -18.5], ["man", -15, -30, -8.2, -8.6], ["man", 13, -30, 7.8, -9]],
  [["tank", -30, -44, -7.5, -17], ["bird", 2, -48, -1.5, -15], ["man", -12, -30, -5.6, -9.4], ["man", -3, -34, -2.2, -8.4], ["man", 4, -34, 2.6, -9.8], ["man", 11, -28, 6.4, -8.2], ["man", 20, -22, 10.6, -6.2]],
];
export const MANY = WAVES.flat().length;
