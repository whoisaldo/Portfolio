// src/world/inside/afterlife-places.js: where things and people are in
// Afterlife, for what is walked round (plans.js) and what is drawn.
//
// Told from the room's middle, metres: the bar is along the north (-z), its
// front at BAR.z, round a corner at BAR.x and back to the wall; the booths are up
// one step along the south; the door in is at the east end (+x).
export const ROOM = { x: 9, back: -5, front: 6, tall: 4.6 };
export const BAR = { x: 4.6, z: -1.7, r: 0.9, deep: 0.72, top: 1.12 };
/** The step up to the booths, and the middle of each booth. */
export const STEP = { z: 3, high: 0.3 };
export const BOOTHS = [-6.1, -0.9, 4.3];
/** The stools, along the bar. */
export const STOOLS = [-7.5, -6.4, -5.3, -4.3, -3.2, -2.1, -1.0, 0.1, 1.2, 2.3, 3.6];
export const STOOL_Z = -1.02;
export const TANK = { at: [7.5, -3.3], r: 0.62 };

// Who drinks here. `how`: "drinks" (a bottle to the mouth now and then), "leans"
// (on their elbows), "sleeps" (their head on the bar), "talks" (turned to the
// next one), "sits" (in a booth); `look` is which clothes (afterlife-folk.js).
const seat = 0.8;
export const FOLK = [
  { at: [-2.1, seat, STOOL_Z], yaw: Math.PI + 0.12, how: "drinks", look: "big" },
  { at: [-5.3, seat, STOOL_Z], yaw: Math.PI / 2 + 0.5, how: "talks", look: "crest" },
  { at: [-4.3, seat, STOOL_Z], yaw: Math.PI + 0.55, how: "leans", look: "curls" },
  { at: [0.1, seat, STOOL_Z], yaw: Math.PI, how: "sleeps", look: "tired" },
  { at: [2.3, seat, STOOL_Z], yaw: Math.PI - 0.2, how: "leans", look: "straps" },
  { at: [-7.5, seat, STOOL_Z], yaw: Math.PI - 0.1, how: "leans", look: "hood" },
  { at: [-7.0, 0.74, 5.35], yaw: Math.PI - 0.25, how: "sits", look: "long" },
  { at: [-5.6, 0.74, 5.35], yaw: Math.PI + 0.35, how: "sits", look: "visor" },
  { at: [4.9, 0.74, 5.35], yaw: Math.PI + 0.2, how: "sits", look: "hat" },
  { at: [3.35, 0.74, 5.35], yaw: Math.PI - 0.4, how: "sits", look: "curls2" },
];
/** Claire, behind the bar; Rogue, on the last stool with the bar at her back;
 *  Emmerick, by the door; Maine and his crew, up before the middle booth. */
export const CLAIRE_AT = { at: [1.35, 0, -3.0], faces: 0.1 };
export const ROGUE_AT = { at: [3.6, 0, STOOL_Z], faces: 0.62 };
export const EMMERICK_AT = { at: [7.95, 0, 2.55], faces: -Math.PI / 2 - 0.5 };
export const CREW_AT = { at: [-0.9, STEP.high, 3.75], faces: Math.PI - 0.35 };
/** Along, out and turned, as crew-places.js has them on their corner. */
export const CREW_STANDS = { rebecca: [-1.55, 0.05, 0.35], maine: [-0.5, 0, 0.1], dorio: [0.62, 0, -0.12], pilar: [1.6, 0.05, -0.4] };
