// src/world/inside/moon-places.js: where things are on the Moon, for what is
// walked round (plans.js) and what is drawn (moon.js).
//
// It is Lucy's braindance of it, and at the end of everything the Moon itself.
// Told from the middle of the flat piece one walks about on: the Earth stands
// over the edge of a crater to the north (-z), and that edge is where they sit.
export const RIM = -9; // z: the ground ends here, and starts again far down
export const WALK_ = { x: 24, z0: RIM, z1: 17 };
/** Where they sit, their legs over it. */
export const SIT = { at: [0, 0.03, RIM + 0.05], faces: Math.PI };
/** The buggy, waiting; and where it is driven: a plain a long way behind, whose
 *  ground runs past under it. */
export const PARKED = { at: [7.4, 0, 3.2] };
export const PLAIN = { at: [0, 0, 92] };
/** The two seats, from the buggy's middle: how high, and how far back. */
export const SEATS = { high: 0.98, back: -0.34 };
/** Lucy, by the wheel of it, before they go. */
export const WAITS = { at: [5.4, 0, 2.7], faces: -0.35 };
/** What somebody left here once. */
export const LANDER = { at: [-14.5, 0, -2.5], r: 2.5 };
export const FLAG = [-10.2, 1.8];
export const BOULDERS = [[-5.6, 7.6, 0.75], [-7.0, 8.7, 0.42], [12.8, -4.6, 1.15], [14.4, -3.4, 0.6], [-18.5, 8.8, 1.3], [17.6, 9.6, 0.95], [3.4, 11.9, 0.36], [-2.9, -6.9, 0.3]];
/** Pull, metres a second a second; and what a pair of legs makes of it. */
export const PULL = 1.62;
export const LEAP = 2.9;
