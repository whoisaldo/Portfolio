// src/world/crew-places.js: where Maine's crew and Faraday stand, and what of
// that is solid. Plain numbers: the map's baker, the crowd and the tests read them.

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
/** Faraday, at the plaza's edge, facing the street: the car behind him and
 *  the ringed tower behind that. */
export const PLAZA = { at: [95.5, 0.15, -191.9], faces: 0 };
/** D, of 2078, at the south end of the far crossing where the avenue's south
 *  street meets the plaza's, before the petrol station: facing the road, half
 *  turned from the city. `road`: which way along z the crossing runs. */
export const CROSSING = { at: [137.1, 0.15, 10.0], faces: 2.66, road: -1 };
/** Where nobody walks or waits, so the two of them can be seen. */
export const KEPT_CLEAR = { min: [130.5, 0, 9.05], max: [142.5, 2, 13.5] };
export const CREW_SOLIDS = [
  { min: [-13.3, 0, -194.6], max: [-12.0, 2, -189.65] },
  { min: [93.1, 0, -194.8], max: [98.6, 2, -191.6] },
  { min: [91.5, 0, -197.9], max: [94.0, 6, -195.4] },
  { min: [136.75, 0, 9.7], max: [137.45, 2, 10.3] },
];
