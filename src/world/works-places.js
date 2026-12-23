// src/world/works-places.js: where the works street's own pieces stand (the
// south street between x 190 and 420), and what of them is solid. Plain
// numbers: the map's baker, the crowd and the tests read them.

/** Pipe bridges over the road: where along it, and what each carries. */
export const BRIDGES = [
  { x: 226, carries: "pipes" },
  { x: 280, carries: "duct" },
  { x: 395.8, carries: "loop" },
];
/** Every bridge's legs: how far each side of its middle, and the two lines
 *  they stand on, clear of both pavements' walkers. */
export const LEGS = { out: 1, north: -10.55, south: 11.7 };
/** The underside of a bridge, metres: over the lamps and any lorry. */
export const CLEAR = 7.7;
/** The chimney, the round tank on its legs, and the water tower. */
export const STACK = { at: [343.5, -18], r: 1.9, tall: 44 };
export const SPHERE = { at: [215.5, -20], r: 5, up: 9.4 };
export const TOWER = { at: [259, 17], legs: 2.3, r: 3, from: 15, to: 20.6 };
/** The noodle stall on the south pavement: its middle, and half its counter. */
export const STALL = { at: [234, 10.3], half: 2.3 };
/** The car up on blocks, and the heap of scrap across from it. */
export const WRECK = { at: [238.9, -8.75] };
export const SCRAP = { at: [246.4, 14] };
/** Behind the fence across from Doc's: the container yard's guard in a lit
 *  hut, and the substation's cabinets under a lamp. Their middles, and half
 *  how long and deep each is. */
export const HUT = { at: [326, 15.1], half: [1.5, 1.05] };
export const CABINETS = { at: [359, 17.2], half: [3.3, 0.45] };
/** The run of pipe along the north wall. */
export const RUN = { x: [345.5, 361.2], z: -11.75 }; // (to Doc's corner)
/** The street's sodium lamps, one every thirty metres a side (they are the
 *  city's own; only their pools are drawn here). */
export const LAMP_ROWS = [{ from: 185, z: -4.9 }, { from: 200, z: 6.9 }];
export const LAMP_EVERY = 30;

const round = (x, z, hx, hz, tall) => ({ min: [x - hx, 0, z - hz], max: [x + hx, tall, z + hz] });
export const WORKS_SOLIDS = [
  ...BRIDGES.flatMap(({ x }) => [LEGS.north, LEGS.south].flatMap((z) => [-1, 1].map((s) => round(x + s * LEGS.out, z, 0.26, 0.26, CLEAR)))),
  round(...STACK.at, 2.3, 2.3, STACK.tall),
  ...Array.from({ length: 8 }, (_, i) => {
    const a = (i + 0.5) * (Math.PI / 4);
    return round(SPHERE.at[0] + Math.cos(a) * SPHERE.r * 0.9, SPHERE.at[1] + Math.sin(a) * SPHERE.r * 0.9, 0.3, 0.3, SPHERE.up);
  }),
  ...[-1, 1].flatMap((a) => [-1, 1].map((b) => round(TOWER.at[0] + a * TOWER.legs, TOWER.at[1] + b * TOWER.legs, 0.25, 0.25, TOWER.from))),
  round(STALL.at[0], STALL.at[1], STALL.half + 0.35, 1.45, 3),
  round(WRECK.at[0], WRECK.at[1], 2.45, 1.05, 1.7),
  round(SCRAP.at[0], SCRAP.at[1], 3.5, 1.6, 3.4),
  round(...HUT.at, ...HUT.half, 2.9),
  round(...CABINETS.at, ...CABINETS.half, 2.5),
];
