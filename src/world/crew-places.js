// src/world/crew-places.js: where Maine's crew stands, and what of that is
// solid. Plain numbers: the map's baker, the crowd and the tests read them.

/** The pavement outside Jacked and Coke, their backs to its wall: the middle
 *  of them, and the way they face (the avenue). */
export const CORNER = { at: [-12.55, 0.15, -192.3], faces: Math.PI / 2 };
/** Who, how far along the wall (north is more), out from it, and turned. */
export const STANDS = {
  rebecca: [-2.2, 0.14, -0.46],
  maine: [-1.16, 0.0, -0.36],
  dorio: [0.0, 0.0, -0.26],
  kiwi: [0.88, 0.16, -0.34],
  pilar: [1.84, 0.1, -0.52],
};
export const CREW_SOLIDS = [{ min: [-13.3, 0, -194.6], max: [-12.0, 2, -189.65] }];
