// src/world/inside/wreck-places.js: where things are on the road the evening
// Gloria Martinez drove her son home from school. From the overturned car,
// metres: the road runs along x, its rail to the north (-z).
export const ROAD = { x: 17, z0: -6.2, z1: 6.4 };
/** Her car, on its roof; and the one it was thrown into. */
export const GALENA = { at: [0.6, 0, 0.4], turned: 0.42 };
export const OTHER = { at: [6.6, 0, -3.9], turned: -0.7 };
/** Gloria, on her side, the fire behind her. */
export const GLORIA_LIES = { at: [-5.1, 0.2, -1.2], faces: -0.3 };
export const FIRES = [[0.9, 0.4, 0.1, 2.0], [1.7, 0.5, 0.2, 1.3], [-0.3, 0.35, -0.2, 1.3], [6.4, 0.5, -3.7, 2.8], [7.6, 0.3, -3.0, 1.9], [5.3, 0.3, -4.6, 1.7], [-2.4, 0.0, -3.6, 1.1], [-3.5, 0.0, -4.1, 0.8], [3.4, 0.0, -1.5, 0.8]];
/** Trauma Team: where it comes down to, and the two who get out. */
export const CRAFT = { from: [-9, 19, -26], at: [-9.4, 4.9, -8.8], yaw: 0.25 };
export const MEDICS = [{ at: [-7.3, 0, -2.6], faces: 0.95 }, { at: [-6.0, 0, 0.9], faces: 2.9 }];
