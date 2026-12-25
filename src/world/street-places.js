// src/world/street-places.js: where the show's posters hang, and what of its
// screens is solid. Plain numbers, so the free roam map's baker and the tests
// read them without a browser; street-screens.js draws what stands here.
const TURN = Math.PI / 2;

/** Where the city's posters hang: which, its middle in world metres, the way
 *  it faces (0 is +z, a quarter turn +x), and how wide it is. */
export const PLACES = [
  { ad: "medics", at: [-16.9, 10.6, -8.5], yaw: 0, w: 4.5 },
  { ad: "medics", at: [17.6, 11.4, -470.3], yaw: 2 * TURN, w: 4.6 },
  { ad: "eye", at: [17.5, 9.6, -187.5], yaw: 0, w: 5.6, sign: "kiroshi" },
  { ad: "eye", at: [103.9, 9.8, -168.4], yaw: 2 * TURN, w: 6.6, sign: "kiroshi" },
  { ad: "tales", at: [137, 10.6, -9.4], yaw: 0, w: 7.4 },
  { ad: "tales", at: [-61.7, 11.6, -168.4], yaw: 2 * TURN, w: 7.8 },
  { ad: "mil", at: [-97.2, 15, -78.2], yaw: 0, w: 4.4 },
  { ad: "mil", at: [17.2, 11.6, -9.1], yaw: 0, w: 4.4 },
  { ad: "moon", at: [-12.8, 14, 19.5], yaw: TURN, w: 5 },
  { ad: "moon", at: [-63, 17, -343.6], yaw: 2 * TURN, w: 5.2 },
  { sign: "hotel", at: [20.5, 12.5, -513.7], yaw: 0, w: 8.6 },
  { sign: "hotel", at: [103.2, 9.3, -9.6], yaw: 0, w: 7.6 },
];

/** Where the walls stand from the first, before the districts are in: round
 *  the corner bar, and under the deck. Only what is in here is shown so soon. */
export const EARLY = [
  { x: [-40, -5], z: [-215, -165] },
  { x: [-32, 32], z: [-100, -60] },
];

/** What is solid here to somebody on foot, for free roam's map
 *  (scripts/bake-nav.mjs): the walls, the planter, the benches. */
export const SCREEN_SOLIDS = [
  { min: [15.05, 0, -85.8], max: [16.95, 3.1, -80.3] },
  { min: [15.05, 0, -79.7], max: [16.95, 3.1, -74.2] },
  { min: [14.25, 0, -81.75], max: [16.4, 1.3, -78.25] },
  { min: [14.85, 0, -84.15], max: [15.7, 0.6, -82.0] },
  { min: [14.85, 0, -78.05], max: [15.7, 0.6, -75.9] },
];
