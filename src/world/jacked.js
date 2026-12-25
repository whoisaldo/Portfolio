// src/world/jacked.js: JACKED AND COKE, the show's corner bar.
//
// It fronts the plain ground floor at the avenue's north-west corner with
// the plaza's street (x -14, z -188), where everybody driving up the avenue
// looks across the crossing at it: a wall a stride proud of the building's
// own, grey plaster over a near-black foot, a worn orange band over that, a
// sloping orange awning over an open door that lets a flat green light out on
// the pavement; air conditioners, round fans and barred windows along the
// avenue; long white lamps in the kerb, and brass-topped posts. And the sign:
// two rows of block capitals climbing inside one stepped line of pink tube
// (street-words.js). Built into street-screens.js's meshes.
import { worldScreens } from "../data/world-screens.js";

const ink = worldScreens.inks;
// The corner: the two walls it fronts, and how far along each it goes.
const X = -13.28; // its face on the avenue
const Z = -187.36; // its face on the plaza's street
const WEST = -19.05;
const NORTH = -195.35;
const POSTS = [[-10.95, -190.2], [-10.95, -192.4], [-10.95, -196.4], [-15.9, -186.62], [-17.6, -186.62]];

/** What of it stands in a walker's way (scripts/bake-nav.mjs). */
export const JACKED_SOLIDS = [
  { min: [WEST, 0, -188], max: [X, 4.5, Z] },
  { min: [-14, 0, NORTH], max: [X, 4, -187.4] },
  ...POSTS.map(([x, z]) => ({ min: [x - 0.1, 0, z - 0.1], max: [x + 0.1, 1, z + 0.1] })),
];

const plaster = [ink.plaster, ink.plasterLit, ink.plasterDark];
const base = [ink.base, ink.baseLit, ink.ink];
const orange = [ink.orange, ink.orangeLit, ink.orangeDark];
const metal = [ink.metal, ink.plasterLit, ink.metalDark];

/** An air conditioner on its bracket: slats in front, a fan's ring, a pipe. */
function cooler(m, u, v, w, h) {
  m.box(u - w / 2, v - h / 2, 0, u + w / 2, v + h / 2, 0.36, metal);
  m.quad([u - w / 2 + 0.06, v - h / 2 + 0.06, 0.37], [u + w / 2 - 0.06, v - h / 2 + 0.06, 0.37], [u + w / 2 - 0.06, v + h / 2 - 0.06, 0.37], [u - w / 2 + 0.06, v + h / 2 - 0.06, 0.37], ink.metal, 7);
  m.box(u - w / 2 + 0.05, v - h / 2 - 0.05, 0, u + w / 2 - 0.05, v - h / 2, 0.32, [ink.postDark, ink.postDark, ink.ink]);
  m.bar([u + w / 2 - 0.1, v - h / 2, 0.08], [u + w / 2 - 0.16, v - h / 2 - 0.5, 0.05], 0.04, [ink.postDark, ink.post, ink.ink]);
}
/** A barred window in a dark reveal. */
function window_(m, u, v, w, h) {
  m.box(u - w / 2 - 0.07, v - h / 2 - 0.09, 0, u + w / 2 + 0.07, v + h / 2 + 0.07, 0.05, base);
  m.quad([u - w / 2, v - h / 2, 0.06], [u + w / 2, v - h / 2, 0.06], [u + w / 2, v + h / 2, 0.06], [u - w / 2, v + h / 2, 0.06], ink.glass, 8);
}
/** A run of wall from u0 to u1: foot, plaster, band, with a gap for a door. */
function wall(m, u0, u1, top, deep, door = null) {
  const runs = door ? [[u0, door[0]], [door[1], u1]] : [[u0, u1]];
  for (const [a, b] of runs) {
    m.box(a, 0.02, -deep, b, 0.72, 0.03, base);
    m.box(a, 0.72, -deep, b, 2.66, 0, plaster, 1);
  }
  if (door) m.box(door[0], 2.2, -deep, door[1], 2.66, 0, plaster, 1);
  m.box(u0, 2.66, -deep, u1, top, 0.1, orange, 3);
  m.box(u0, 2.6, -deep, u1, 2.7, 0.14, [ink.orangeDark, ink.orangeLit, ink.ink]);
}
/** A sheet of awning, from the wall down and out, with its sides and edge. */
function awning(m, u0, u1, high, low, out) {
  m.quad([u0, low, out], [u1, low, out], [u1, high, 0.1], [u0, high, 0.1], ink.orangeLit, 3, [[u0, 0], [u1, 0], [u1, out], [u0, out]]);
  m.quad([u0, low - 0.03, out], [u1, low - 0.03, out], [u1, high - 0.05, 0.1], [u0, high - 0.05, 0.1], ink.orangeDark);
  m.box(u0, low - 0.13, out - 0.03, u1, low + 0.01, out + 0.02, orange);
  for (const u of [u0, u1]) m.quad([u, low - 0.1, out], [u, low - 0.1, 0.1], [u, high, 0.1], [u, high, 0.1], ink.orangeDark);
}

export function jackedModel(m, glow) {
  // The face to the crossing: the door by the corner, the awning over it,
  // the sign over that and up past the building's own ledge.
  const mid = (WEST + X) / 2;
  const half = (X - WEST) / 2;
  m.at([mid, 0, Z], 0);
  const door = [half - 2.05, half - 0.75];
  wall(m, -half, half, 4.5, 0.62, door);
  // Inside the door: a lit green passage, the leaf stood open.
  m.quad([door[0], 0.16, -0.6], [door[1], 0.16, -0.6], [door[1], 2.2, -0.6], [door[0], 2.2, -0.6], ink.doorway, 9);
  m.quad([door[1], 0.16, 0], [door[1], 0.16, -0.6], [door[1], 2.2, -0.6], [door[1], 2.2, 0], ink.doorLit, 9);
  m.quad([door[0], 0.16, 0], [door[0], 0.16, -0.6], [door[0], 2.2, -0.6], [door[0], 2.2, 0], ink.doorway, 9);
  m.quad([door[0], 0.17, 0.02], [door[1], 0.17, 0.02], [door[1], 0.17, -0.6], [door[0], 0.17, -0.6], ink.doorLit, 9);
  m.box(door[0] + 0.12, 0.2, -0.57, door[0] + 0.72, 2.05, -0.53, [ink.glass, ink.glassLit, ink.base]);
  m.box(door[0] + 0.6, 1.02, -0.52, door[0] + 0.66, 1.3, -0.48, [ink.brass, ink.brass, ink.post]);
  for (const u of door) m.box(u - 0.06, 0.02, -0.05, u + 0.06, 2.26, 0.07, [ink.frame, ink.frameLit, ink.ink]);
  m.box(door[1] + 0.2, 1.3, 0, door[1] + 0.38, 1.6, 0.05, [ink.frame, ink.frameLit, ink.ink]);
  awning(m, -0.5, half + 0.04, 2.98, 2.42, 0.92);
  window_(m, -half + 1.15, 1.62, 1.3, 1.0);
  cooler(m, -half + 2.55, 1.98, 0.74, 0.6);
  // The parapet, higher at the corner, with a hood and a lamp over the sign.
  m.box(-half, 4.5, -0.4, half, 4.62, 0.16, [ink.orangeLit, ink.orangeLit, ink.orangeDark]);
  glow.push({ kind: 0, at: [-0.18, 4.02, 0.4], size: [4.9, 3.02], word: "jacked", base: m.basis() });
  for (const u of [-1.6, 1.3]) m.bar([u, 4.1, 0.1], [u, 4.1, 0.38], 0.07, [ink.postDark, ink.post, ink.ink]);

  // The face to the avenue, under the building's own canopy.
  const long = (Z - NORTH) / 2;
  m.at([X, 0, (Z + NORTH) / 2], Math.PI / 2);
  wall(m, -long, long, 4.04, 0.7);
  // (One long awning, high up, over the one the building has there.)
  awning(m, -long - 0.02, long - 0.7, 4.03, 3.44, 1.02);
  window_(m, -0.55, 1.62, 1.7, 1.0);
  window_(m, 2.55, 1.62, 1.35, 1.0);
  cooler(m, -0.7, 2.5, 0.95, 0.66);
  cooler(m, 1.05, 1.9, 0.7, 0.58);
  cooler(m, 3.0, 2.82, 0.9, 0.62);
  for (const u of [-2.6, 0.6, 1.62]) {
    const r = 0.44;
    m.box(u - r, 2.72, 0.1, u + r, 3.66, 0.24, metal);
    m.quad([u - r, 2.75, 0.25], [u + r, 2.75, 0.25], [u + r, 3.63, 0.25], [u - r, 3.63, 0.25], ink.metal, 6, [[-1, -1], [1, -1], [1, 1], [-1, 1]]);
  }
  // Its pipes and wires.
  m.bar([-1.9, 2.5, 0.06], [-1.9, 0.7, 0.06], 0.07, [ink.post, ink.metal, ink.ink]);
  m.bar([1.9, 2.6, 0.06], [1.9, 0.74, 0.06], 0.06, [ink.post, ink.metal, ink.ink]);
  m.bar([-0.2, 2.3, 0.1], [1.9, 2.42, 0.06], 0.035, [ink.postDark, ink.post, ink.ink]);
  // Boxes stood on the pavement against it.
  m.box(3.2, 0.14, 0.02, 3.85, 1.1, 0.5, [ink.plasterDark, ink.plaster, ink.postDark]);

  // The kerb's long lamps and the posts, in the world's own metres.
  m.at([0, 0, 0], 0);
  const lamp = (x0, z0, x1, z1) => {
    const [cx, cz, hx, hz] = [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2];
    m.box(x0 - 0.05, 0.02, z0 - 0.05, x1 + 0.05, 0.2, z1 + 0.05, [ink.post, ink.metalDark, ink.postDark]);
    m.box(x0, 0.1, z0, x1, 0.27, z1, [ink.strip, ink.strip, ink.strip], 9);
    glow.push({ kind: 2, at: [cx + (hx < hz ? 0.7 : 0), 0.03, cz + (hx < hz ? 0 : 0.7)], size: hx < hz ? [1.5, hz * 2.1] : [hx * 2.1, 1.5], color: ink.strip, flat: true, strength: 0.16 });
  };
  lamp(-10.36, -193.6, -10.12, -190.6);
  lamp(-10.36, -200.4, -10.12, -195.2);
  lamp(-18.0, -186.3, -14.9, -186.08);
  for (const [x, z] of POSTS) {
    m.tube([x, 0.14, z], [x, 0.86, z], 0.085, [ink.post, ink.metalDark, ink.postDark]);
    m.tube([x, 0.86, z], [x, 0.98, z], 0.09, [ink.brass, ink.titleGold, ink.metalDark]);
    m.tube([x, 0.7, z], [x, 0.75, z], 0.092, [ink.brass, ink.brass, ink.metalDark]);
  }
  // The door's green on the pavement, yellow where it meets the kerb lamp.
  const at = mid + (door[0] + door[1]) / 2;
  glow.push({ kind: 2, at: [at, 0.17, -186.7], size: [2.9, 1.7], color: ink.doorGreen, flat: true, strength: 0.72 });
  glow.push({ kind: 2, at: [at + 0.3, 0.03, -184.9], size: [2.9, 2.6], color: ink.lemon, flat: true, strength: 0.22 });
}
