// src/world/inside/totentanz-places.js: who stands where in the Totentanz, for
// what is walked round there (plans.js) and what is drawn (totentanz-crowd.js).
//
// Told from the hall's middle, metres: x to the right as you come in, z toward
// the door. The middle of the floor, two metres round, is kept clear: it is
// where Maelstrom settle things.

/** Everything in there goes by it: beats a minute. */
export const BEATS = 125;
/** The floor to dance on: ten by nine of its tiles. */
export const LIT = { x: 4, z: 3.6, tile: 0.8 };

// [x, z, which way (0 is toward the door), how they dance]. A ring round the
// middle, most of them turned in to it.
export const DANCERS = [
  [-1.25, -2.85, 0.35, 0], [0.15, -3.0, -0.1, 1], [1.45, -2.75, -0.5, 2],
  [-2.65, -2.2, 0.8, 3], [-3.5, -1.35, 1.2, 0], [-2.65, -0.75, 1.5, 1], [-3.45, 0.15, 1.7, 2], [-2.75, 0.95, 1.9, 0], [-3.5, 1.75, 2.1, 1], [-2.35, 2.35, 2.5, 3],
  [2.65, -1.95, -0.9, 1], [3.5, -1.1, -1.3, 3], [2.7, -0.3, -1.5, 0], [3.45, 0.65, -1.8, 2], [2.6, 1.45, -2.1, 3], [3.4, 2.3, -2.3, 0], [2.0, 2.85, -2.6, 1],
];
/** The benches along the left wall, by the middle of each. */
export const BENCHES = [-2.8, -0.5, 1.8];
export const STOOLS = [-2.3, -1.3, 0.55, 1.5, 2.3];
// And those who do not dance: { at, yaw, how: "lies" | "sits" | "stands", arms:
// the shoulder and the elbow of the left and then of the right, in radians }.
export const OTHERS = [
  ...BENCHES.map((z, i) => ({ at: [-6.2, 0.99, z + 0.86], yaw: 0, how: "lies", arms: [[0.05, 0.1, 0.1, 0.3], [0.0, 0.05, 0.6, 1.3], [0.2, 0.7, 0.05, 0.1]][i] })),
  { at: [6.72, 0, 0.1], yaw: -Math.PI / 2, how: "stands", arms: [0.75, 0.75, 0.45, 1.2] },
  { at: [5.12, -0.2, -2.3], yaw: Math.PI / 2, how: "sits", arms: [0.7, 1.0, 0.85, 0.6] },
  { at: [5.12, -0.2, 1.5], yaw: 1.05, how: "sits", arms: [0.5, 1.5, 0.75, 0.9] },
  { at: [-5.98, 3.2, -2.3], yaw: Math.PI / 2, how: "stands", arms: [0.9, 0.7, 0.9, 0.7] },
  { at: [-5.98, 3.2, 1.0], yaw: 1.25, how: "stands", arms: [0.85, 0.8, 0.3, 1.9] },
  { at: [2.7, 3.2, 4.92], yaw: Math.PI, how: "stands", arms: [0.9, 0.7, 0.9, 0.75] },
];
/** The one at the decks, and the one who works on them. */
export const DECKS = { at: [0, 0.9, -4.98], faces: 0 };
export const SAW = { at: [-7.0, 0, -0.72], faces: Math.PI / 2 };
