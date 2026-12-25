// src/world/inside/studio-places.js: where Jimmy Kurosaki cuts his braindances:
// the back of a dock hall in Watson. The chair looks at a wall of light (+z);
// stairs up and out on the right as one sits, everything he ever sold on shelves
// to the left and behind. And the reel: what the wreath plays, a long wet hall
// hung with it. Metres, from the chair's side of the middle of either.
export const HALL = { x: 7, z0: -6, z1: 6, tall: 4.8 };
export const CHAIR = { x: 0, z: -1.5, seat: 0.56 };
export const LIGHT = { x: 3.3, y0: 0.35, y1: 4.35, z: 5.86 };
/** The stairs: their foot at z0, up and away from there. */
export const STAIRS = { x0: 4.7, x1: 6.9, z0: -0.7, step: 0.3, rise: 0.24, count: 16 };
export const stairAt = (z) => Math.max(0, Math.ceil((STAIRS.z0 - z) / STAIRS.step)) * STAIRS.rise;
export const DESK = { x0: -6.5, x1: -3.75, z: 4.95 };
export const BREAKER = [5.1, 1.55, 5.86];
export const TAPE = [-6.33, 1.4, -0.9];
/** Jimmy Kurosaki: before the chair; at its side; by his shelves; at the stairs. */
export const JK_AT = { before: { at: [0, 0, 0.72], faces: Math.PI }, beside: { at: [-0.68, 0, -1.95], faces: 0.75 }, shelves: { at: [-5.0, 0, -1.2], faces: Math.PI / 2 }, stairs: { at: [5.8, 0, -0.3], faces: 0 } };
export const LUCY_AT = { chair: { at: [-0.62, 0, -0.42], faces: Math.PI - 0.55 }, after: { at: [-1.7, 0, -0.5], faces: 0.9 }, stairs: { at: [3.6, 0, 1.0], faces: 1.5 } };
export const DORIO_AT = { at: [5.45, stairAt(-2.5), -2.5], faces: 0 };
/** When Tanaka comes for what he was promised: him, his back to the stairs; Jimmy
 *  Kurosaki before him, and where he falls; and who was behind the shelves. */
export const DEAL = {
  tanaka: { at: [2.2, 0, 1.2], faces: -Math.PI / 2 },
  jimmy: { at: [-0.95, 0, 1.2], faces: Math.PI / 2 },
  dead: { at: [0.45, 0.3, 1.5], faces: 0.08, roll: 1.44 },
  dorio: { at: [4.35, 0, 0.1], faces: -Math.PI / 2 - 0.2 },
  david: { at: [4.15, 0, 2.35], faces: -Math.PI / 2 + 0.35 },
  maine: { at: [-0.7, 0, 3.5], faces: 2.35 },
};
/** Two of Militech's, up; and where they come down. */
export const DRONES = [{ up: [-2.7, 2.75, 1.5], down: [-2.5, 0.2, 2.3], roll: 0.5 }, { up: [2.75, 2.95, 0.7], bars: [3.55, 2.2, 3.5], down: [2.6, 0.2, 1.5], roll: -2.4 }];
/** Where their shots land, if one is slow: [x, y, z], on the floor (y 0) before
 *  whoever goes for the breaker, and on the wall round it. */
export const HITS_ = [[2.3, 0, 0.5], [2.75, 0, 1.0], [2.5, 0, 1.7], [3.15, 0, 1.9], [3.5, 0, 2.6], [4.0, 0, 3.0], [3.9, 0, 3.9], [4.6, 0, 4.2], [5.7, 1.05, 6], [5.95, 1.7, 6], [5.62, 2.25, 6], [6.2, 2.0, 6], [4.62, 2.5, 6], [6.35, 1.2, 6]];

/** The reel: its frames, one after another down the hall, left and right of the
 *  way; `pic`, which of reel.webp's twelve (four across). */
export const REEL = { x: 3.4, z0: -36, z1: 4, tall: 4.6, wide: 3.1, high: 1.95 };
export const FRAMES = Array.from({ length: 11 }, (_, i) => ({ pic: i, side: i % 2 ? 1 : -1, z: -1.2 - i * 2.75 }));
export const LAST = { at: [0, 0, -33.2], faces: Math.PI };
export const END_ = -31.4; // so far down it is all there is of it
