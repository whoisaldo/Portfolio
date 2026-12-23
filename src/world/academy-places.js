// src/world/academy-places.js: where Arasaka Academy stands on the corporate
// boulevard, and what dresses the street to either side of it. Plain numbers:
// the crowd, the map's baker and the tests read them.

/** The middle of its front on the lots' line, on the south pavement. Its
 *  front looks north, over the road. */
export const ACADEMY = [229, 0.15, -316];
/** From how far along the front (`u`, to the right of whoever faces it), how
 *  high and how far out of it, to the world. */
export const place = (u, v, w) => [ACADEMY[0] - u, v, ACADEMY[2] - w];

/** The steps: half their length, the foot's distance out, and each one's
 *  depth and height. */
export const STEPS = { half: 8.6, foot: 2.83, deep: 0.32, rise: 0.17, count: 4 };
export const LANDING = ACADEMY[1] + STEPS.rise * STEPS.count;
/** The stone block at each end of them: [u0, u1, w0, w1, height]. */
export const NEWELS = [-1, 1].map((s) => [s > 0 ? 8.6 : -9.65, s > 0 ? 9.65 : -8.6, 1.5, 2.95, 1.3]);
/** The beds before its two towers: the same. */
export const BEDS = [-1, 1].map((s) => [s > 0 ? 11.2 : -17, s > 0 ? 17 : -11.2, 2.3, 3.15, 0.85]);

/** The gates over the boulevard, one at each end of the front, and where
 *  their legs stand. */
export const GATES = [213.4, 244.6];
export const LEGS = [-320.5, -339.75];
/** Masts down the median; what each has written over the lanes, to whoever
 *  drives east and west. (Nothing on the two next to the gates: it would hide
 *  the school's name from down the road.) */
export const MASTS = [[186.6], [264.6], [294, "KIROSHI", "MILITECH"], [315.5, "PETROCHEM", "NOKOTA"], [334, "ZETATECH", "KIROSHI"]];
/** Beds with a tree in them along the south kerb. */
export const KERB = [186, 197, 258, 269, 300, 311, 333, 344];
/** Pillars between them, and whose name is up each. */
export const PILLARS = [[205.5, "ARASAKA"], [263.5, "KIROSHI"], [305.5, "MILITECH"], [322, "ZETATECH"], [338.5, "PETROCHEM"]];
/** Arasaka's cars at the north kerb, noses west as the lane runs. */
export const CARS = [[218.6, -337.7], [225.6, -337.7], [232.6, -337.7], [272, -337.7]];

/** Who stands there: u, height, w, and how far each is turned from facing the
 *  road. Five of the Academy's students, and two of Arasaka's guards. */
const tread = (i) => [ACADEMY[1] + STEPS.rise * (i + 1), STEPS.foot - STEPS.deep * (i + 0.42)];
export const PEOPLE = {
  bag: [-3.4, ...tread(3), 0.25],
  tablet: [0.9, ...tread(1), -0.35],
  talker: [6.5, ...tread(0), -0.95],
  folded: [7.45, ...tread(1), 1.15],
  wreath: [-9.12, NEWELS[0][4] + ACADEMY[1] - 0.86, 2.6, 0.2],
  guard: [-7.7, ...tread(3), 0],
  post: [10.6, ACADEMY[1], 4.4, -0.5],
};

const box = (x0, x1, z0, z1, tall) => ({ min: [Math.min(x0, x1), 0, Math.min(z0, z1)], max: [Math.max(x0, x1), tall, Math.max(z0, z1)] });
const local = ([u0, u1, w0, w1, tall]) => box(ACADEMY[0] - u0, ACADEMY[0] - u1, ACADEMY[2] - w0, ACADEMY[2] - w1, tall);
export const ACADEMY_SOLIDS = [
  // (In two strips: the crowd takes no solid for more than a metre across.)
  local([-STEPS.half, STEPS.half, 0, 1.75, LANDING]),
  local([-STEPS.half, STEPS.half, 1.75, STEPS.foot, 0.5]),
  ...NEWELS.map(local),
  ...BEDS.flatMap(([u0, u1, w0, w1, tall]) => [local([u0, u1, 0, w0, 14]), local([u0, u1, w0, w1, tall])]),
  ...GATES.flatMap((x) => LEGS.map((z) => box(x - 0.55, x + 0.55, z - 0.5, z + 0.5, 12))),
  ...MASTS.map(([x]) => box(x - 0.3, x + 0.3, -330.3, -329.7, 9)),
  ...KERB.map((x) => box(x - 1.5, x + 1.5, -320.87, -320.03, 0.75)),
  ...PILLARS.map(([x]) => box(x - 0.24, x + 0.24, -320.97, -319.93, 4.9)),
  ...CARS.map(([x, z]) => box(x - 2.9, x + 2.9, z - 1.02, z + 1.02, 1.5)),
  local([PEOPLE.post[0] - 0.32, PEOPLE.post[0] + 0.32, PEOPLE.post[2] - 0.32, PEOPLE.post[2] + 0.32, 1.9]),
];

/** Whether any of it can be seen from (x, z): from the boulevard, or close
 *  by. Not from the avenue, where the film goes: the towers are between. */
export const seenFrom = (x, z) => (x > 104 && x < 470 && z > -346 && z < -314) || Math.hypot(x - ACADEMY[0], z + 328) < 62;
