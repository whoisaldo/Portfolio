// src/world/ncpd-places.js: where the Night City Police Department stands on
// the avenue, before Arasaka's court. Plain numbers: the map's baker, the
// crowd, the parked cars and the tests read them.

/** Three cruisers: the middle of each on the ground, and the way its nose
 *  points. Two at the kerb with their noses out in the road, one up on the
 *  apron. */
export const CRUISERS = [
  { at: [8.25, 0, -485.2], yaw: Math.PI + 0.24 },
  { at: [8.35, 0, -503.4], yaw: -0.22 },
  { at: [16.75, 0.15, -497.2], yaw: 0.1 },
];
/** The kerb kept for them (x0, x1, z0, z1): traffic-park.js. */
export const NCPD_KERB = [5, 12, -514, -462];
/** The sign: its pillar's foot, how high its middle is, and the way its face
 *  looks: down the avenue and across it. */
export const SIGN = { at: [16.3, 0.15, -481.8], up: 8.1, yaw: -0.72 };
/** The barrier of light along the apron, with the way in left open. */
export const BARRIER = { up: 1.08, lines: [[[15.0, -471.6], [14.15, -471.6], [14.15, -486.4]], [[14.15, -492.4], [14.15, -511.4], [15.0, -511.4]]] };
/** Where somebody coming by knows them from. */
export const POST = [11, -491];
/** Officers: x, y, z, and the way each faces. */
export const OFFICERS = {
  waver: [7.35, 0, -480.4, 0.06],
  rifle: [9.15, 0, -499.4, -0.42],
  talker: [15.35, 0.15, -492.75, Math.PI - 0.25],
  radio: [15.55, 0.15, -493.95, 0.12],
  watcher: [15.35, 0.15, -484.1, -1.35],
};

const round = ([x, , z], hx, hz, tall) => ({ min: [x - hx, 0, z - hz], max: [x + hx, tall, z + hz] });
export const NCPD_SOLIDS = [
  // (A car as long and as wide as it is, turned as it stands.)
  ...CRUISERS.map(({ at, yaw }) => {
    const [s, c] = [Math.abs(Math.sin(yaw)), Math.abs(Math.cos(yaw))];
    return round(at, s * 2.62 + c, c * 2.62 + s, 1.6);
  }),
  round(SIGN.at, 0.65, 0.65, 6),
  ...Object.values(OFFICERS).map(([x, y, z]) => round([x, y, z], 0.32, 0.32, 1.9)),
  ...BARRIER.lines.flatMap((line) => line.slice(1).map((b, i) => {
    const a = line[i];
    return { min: [Math.min(a[0], b[0]) - 0.08, 0, Math.min(a[1], b[1]) - 0.08], max: [Math.max(a[0], b[0]) + 0.08, 1.15, Math.max(a[1], b[1]) + 0.08] };
  })),
];
