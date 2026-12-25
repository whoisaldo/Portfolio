// src/world/inside/doc-places.js: where Doc's clinic is: Arroyo, Santo
// Domingo, on the works street, in a gap opened in the yard's low wall. Plain
// numbers: the map's baker, the crowd, the city's own walls and the tests read
// them. The clinic is told from the middle of its front, x to the east and z
// out to the street.
export const SPOT = [369.3, 0.15, -12.2];
export const place = ([x, y, z]) => [SPOT[0] + x, SPOT[1] + y, SPOT[2] + z];

/** The house: half its front, how deep, how tall. */
export const HOUSE = { half: 5.5, deep: 8.2, tall: 7.8 };
/** The room behind its shutter. */
export const ROOM = { x0: -5.2, x1: 2.3, back: -7.6, tall: 3.5 };
/** Doc, by the chair: where, and turned how far from the street. */
export const DOC = { at: [0.35, 0, -2.75], faces: -0.3 };
export const CHAIR = [-1.6, 0, -3.6];
export const LAMP = [-1.5, 2.42, -3.15];
/** The neon box on its left wall. */
export const PANEL = [-5.1, 2.1, -2.1];

/** The yard's wall comes to here, and no further (openings.js). */
export const GAP = [363.7, 374.9];

const box = (x0, x1, z0, z1, tall, low = 0) => {
  const [a, b] = [place([Math.min(x0, x1), low, Math.min(z0, z1)]), place([Math.max(x0, x1), tall, Math.max(z0, z1)])];
  return { min: [a[0], low, a[2]], max: [b[0], tall, b[2]] };
};
export const DOC_SOLIDS = [
  // Its walls, but for the way in; what stands along them; the chair; Doc.
  box(-5.5, -5.2, 0, -8.2, 4),
  box(-5.5, 5.5, -7.55, -8.2, 4),
  box(2.3, 5.5, 0, -8.2, 4),
  box(-5.2, 1.4, -6.75, -7.6, 1.1),
  box(1.35, 2.3, -4.4, -6.9, 2.2),
  box(-2.15, -1.05, -2.3, -5.1, 1.3),
  box(-3.75, -3.0, -4.0, -4.9, 2.2),
  box(-0.45, 0.1, -4.35, -4.9, 1.1),
  box(0.05, 0.65, -2.45, -3.05, 1.9),
  // And the wall past it, that the gap took with it.
  { min: [374.9, 0, -12.55], max: [384, 2.1, -12.25] },
];
/** Whether somebody of the city's own would stand in it, or in its door. */
export const inClinic = (x, z) => x > 361.8 && x < 377 && z < -9.4 && z > -22;

export const seenFrom = (x, z) => x > 236 && x < 476 && z > -120 && z < 74;
export const nearIt = (x, z) => Math.hypot(x - SPOT[0], z - SPOT[2]) < 62;
