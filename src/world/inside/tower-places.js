// src/world/inside/tower-places.js: the last hour of "My Moon My Man": the top
// floor of Arasaka Tower, where Faraday has brought Lucy to be paid for her; and
// the air outside it. Metres; the floor from its middle, the great window and the
// Moon at -z, what David came in by behind him at +z.
export const HALL_T = { x: 13, z0: -17, z1: 21, tall: 9 };
export const PANE = 3.25; // one of its windows, across
/** Where the Moon is, from up there. */
export const MOON_T = [0.1, 0.235, -0.96];
/** The step on the right, that they stand on who have paid. */
export const DAIS = { x: 6.2, z0: -14, z1: -4.5, high: 0.85 };
export const LUCY_T = { at: [-1.6, 0, -12.6], faces: 0.12 };
export const FARADAY_T = { at: [-2.35, 0, -13.15], faces: 0.2, down: [1.3, 0, -8.8] };
export const DOUGLAS_T = { at: [8.2, DAIS.high, -11.6], faces: -0.7 };
export const SMASHER_T = { at: [8.4, DAIS.high, -8.6], faces: -0.95 };
/** Where the Cyberskeleton stops, before them. */
export const HERE_T = { at: [-1.5, 0, -5.4], faces: Math.PI };
/** Arasaka's, on the way to them. */
export const GUARDS = [
  [["man", -6, -10, -4.5, -1], ["man", -2, -11, -1.8, -2.4], ["man", 3, -10, 2.2, -1.2], ["man", 9, -9, 5.4, -0.4]],
  [["man", -11, -12, -7.4, 1.2], ["man", 11, -13, 7.8, 0.6], ["man", -8, -13, -5.4, -3.6], ["man", 7, -13, 4.6, -4.2], ["man", 1, -12, 0.8, -4.6]],
  [["man", -10.5, -6, -6.6, 2.6], ["man", 10.8, -5, 7.4, 2.4], ["man", -4, -13, -3.2, -3.2], ["man", 3, -13, 3.4, -3.4], ["man", 0, -13.5, -0.4, -1.6]],
];
export const MANY_T = GUARDS.flat().length;

/** The two of them, going down past it: him where he is, her against him. */
export const FALLS_ = { him: [0, 0, 0], her: [0.02, 1.03, 0.4] };
