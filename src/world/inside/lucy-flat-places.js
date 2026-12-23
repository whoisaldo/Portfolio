// src/world/inside/lucy-flat-places.js: where things are in Lucy's flat, for what
// is walked round (plans.js) and what is drawn. From the room's middle, metres:
// the window along the north (-z), the door in at the east end of the south side.
export const ROOM = { x: 4.2, z: 3.2, tall: 3.3 };
export const LEDGE = { x0: -3.5, x1: 1.9, deep: 0.55, high: 0.55 };
export const BED = { x: -4.2, wide: 2.05, z0: -2.45, z1: 0.35, high: 0.42 };
export const CHAIR = [-2.1, 2.0];
export const DESK = { x0: -3.6, x1: -0.4, z: 2.62 };
/** The low table, and the wreath on it. */
export const TABLE = [0.35, 0.15];
export const KITCHEN = { x: 3.55, z0: -3.2, z1: -0.7 };
/** Maine, at the side of the bed. */
export const MAINE_THERE = { at: [-1.35, 0, -0.62], faces: -Math.PI / 2 + 0.1 };
export const LUCY_THERE = { at: [-0.75, 0, -2.12], faces: 0.45 };
/** The slats in the roof the light comes down through: along z, by their x. */
export const SLATS = [-1.9, -1.3, -0.7, -0.1, 0.5, 1.1, 1.7];
