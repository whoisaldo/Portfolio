// src/world/inside/afterlife-room.js: Afterlife, under the garage street: a
// morgue once, and the mercs' bar since. The bar goes the length of it and round
// a corner, in three steps with a line of green light between them; the cold
// doors are still in the wall behind it; over it hangs a ring with the sign on
// it, and over that a ceiling of lit yellow glass. Booths up a step across the
// floor from it.
//
// Told from the room's middle (afterlife-places.js). What goes round the bar
// goes by `edge`: so far out from its front, along it and round the corner.
import { BAR, BOOTHS, ROOM, STEP, STOOLS, STOOL_Z, TANK } from "./afterlife-places.js";
import { CUTS } from "./afterlife-paint.js";
import { build } from "./kit.js";
import { cornersOf } from "./sheet.js";

export const KINDS = ["WALL", "FLOOR", "CEILING", "BODY", "TOP", "STUD", "STEEL", "SHELF", "DARK", "TUBE", "LINE", "GRID", "LIGHTBOX", "FASCIA", "SIGN", "PIC", "SCREEN", "TAPE", "BOTTLE", "TANK", "SEAT", "METAL", "RISER", "CURTAIN", "PANE", "RED", "RACK", "DRINKS", "CUP"];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const { x: X, back: Z0, front: Z1, tall: H } = ROOM;
/** What of the ring over the bar the floor shows again (afterlife.js). */
export const RING = { under: 2.5, sign: [-2.75, 0.85, 2.4, 3.57], canopy: [0.2, 1.75, 3.92] };

const ARC = 9;
const corner = [BAR.x - BAR.r, BAR.z - BAR.r];
/** Points `d` out from the front of the bar: [x, z, how far along]. */
export function edge(d) {
  const r = Math.max(BAR.r + d, 0.04);
  const arc = (BAR.r * Math.PI) / 2;
  const straight = corner[0] + X;
  const pts = [[-X, BAR.z + d, 0]];
  for (let i = 0; i <= ARC; i++) {
    const a = (i / ARC) * (Math.PI / 2);
    pts.push([corner[0] + r * Math.sin(a), corner[1] + r * Math.cos(a), straight + (arc * i) / ARC]);
  }
  pts.push([BAR.x + d, Z0, straight + arc + corner[1] - Z0]);
  return pts;
}

export function* afterlifeRoom(at) {
  const m = build(at);
  const flat = (y, x0, x1, z0, z1, k, up = true) => m.quad(up ? [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]] : [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], k);
  /** From `d0` out at `y0` to `d1` out at `y1`, all along the bar. */
  const band = (d0, y0, d1, y1, k) => {
    const [a, b] = [edge(d0), edge(d1)];
    const v = y0 === y1 ? [d0, d1] : [y0, y1];
    for (let i = 0; i + 1 < a.length; i++) m.quad([[a[i][0], y0, a[i][1]], [a[i + 1][0], y0, a[i + 1][1]], [b[i + 1][0], y1, b[i + 1][1]], [b[i][0], y1, b[i][1]]], k, [[a[i][2], v[0]], [a[i + 1][2], v[0]], [a[i + 1][2], v[1]], [a[i][2], v[1]]]);
  };
  /** A picture facing the floor (+z), `wide`, its middle at x, y, z. */
  const hung = (name, x, y, z, wide, k = K.PIC, lean = 0) => {
    const [, , w, h] = CUTS[name];
    const [a, b] = [wide / 2, (wide * h) / w / 2];
    m.quad([[x - a, y - b, z], [x + a, y - b, z], [x + a, y + b, z + lean], [x - a, y + b, z + lean]], k, cornersOf(CUTS, name));
  };

  // ---- the shell
  flat(0, -X, X, Z0, STEP.z, K.FLOOR);
  flat(STEP.high, -X, X, STEP.z, Z1, K.FLOOR);
  m.quad([[X, 0, STEP.z], [-X, 0, STEP.z], [-X, STEP.high, STEP.z], [X, STEP.high, STEP.z]], K.RISER);
  flat(H, -X, X, Z0, Z1, K.CEILING, false);
  m.quad([[X, 0, Z1], [-X, 0, Z1], [-X, H, Z1], [X, H, Z1]], K.WALL);
  m.quad([[-X, 0, Z1], [-X, 0, Z0 - 0.36], [-X, H, Z0 - 0.36], [-X, H, Z1]], K.WALL);
  m.quad([[X, 0, Z0], [X, 0, Z1], [X, H, Z1], [X, H, Z0]], K.WALL);
  m.quad([[BAR.x - 0.6, 0, Z0], [X, 0, Z0], [X, H, Z0], [BAR.x - 0.6, H, Z0]], K.WALL);
  // Behind the bar the wall is set back, for the cold doors to stand in.
  m.quad([[-X, 0, Z0 - 0.36], [BAR.x - 0.6, 0, Z0 - 0.36], [BAR.x - 0.6, H, Z0 - 0.36], [-X, H, Z0 - 0.36]], K.SHELF);
  m.quad([[BAR.x - 0.6, 0, Z0 - 0.36], [BAR.x - 0.6, 0, Z0], [BAR.x - 0.6, H, Z0], [BAR.x - 0.6, H, Z0 - 0.36]], K.STEEL);
  yield;

  // ---- the bar
  band(-0.12, 0, -0.12, 0.05, K.DARK);
  band(0, 0.04, 0, 0.26, K.BODY);
  band(0, 0.26, -0.07, 0.29, K.STUD);
  band(-0.07, 0.29, -0.07, 0.6, K.BODY);
  band(-0.07, 0.6, 0.02, 0.6, K.DARK);
  band(0.02, 0.6, 0.02, 0.665, K.LINE);
  band(0.02, 0.665, -0.1, 0.665, K.DARK);
  band(-0.1, 0.665, -0.1, 1.0, K.BODY);
  band(-0.1, 1.0, 0.13, 1.0, K.DARK);
  band(0.13, 1.0, 0.13, BAR.top, K.STUD);
  band(0.13, BAR.top, -BAR.deep, BAR.top, K.TOP);
  yield;
  // ---- the ring over it: the sign's board, the lit glass, the lit ceiling
  band(-1.2, RING.under, 0.3, RING.under, K.DARK);
  band(0.3, RING.under, 0.42, 3.42, K.FASCIA);
  band(0.42, 3.42, 0.2, 3.46, K.STUD);
  band(0.2, 3.46, 0.2, 3.92, K.LIGHTBOX);
  band(0.2, 3.92, 1.75, 3.92, K.GRID);
  band(1.75, 3.92, 1.8, 4.0, K.LINE);
  band(1.8, 4.0, 1.9, H, K.FASCIA);
  const [sx0, sx1, sy0, sy1] = RING.sign;
  m.quad([[sx0, sy0, BAR.z + 0.44], [sx1, sy0, BAR.z + 0.44], [sx1, sy1, BAR.z + 0.56], [sx0, sy1, BAR.z + 0.56]], K.SIGN, cornersOf(CUTS, "sign"));
  // The tubes that hang under it, two and two, and what holds them.
  for (const [x0, x1, z] of [[-3.1, 0.4, 0.22], [-2.7, 0.9, 0.06], [-7.6, -5.6, 0.2], [-7.2, -5.0, 0.04], [1.7, 3.3, 0.16]]) {
    m.tube([[x0, RING.under - 0.09, BAR.z + z], [x1, RING.under - 0.09, BAR.z + z]], 0.026, K.TUBE, 7);
    for (const x of [x0 + 0.15, x1 - 0.15]) m.block([x - 0.02, RING.under - 0.09, BAR.z + z - 0.02], [x + 0.02, RING.under, BAR.z + z + 0.02], K.METAL, { sides: "xXzZ" });
  }
  // Boards and screens along it.
  hung("drinks", 2.35, 2.96, BAR.z + 0.47, 1.5, K.DRINKS, 0.05);
  for (const [name, x, y, wide] of [["news", -5.7, 2.98, 1.5], ["ui1", -4.35, 3.05, 0.86], ["ui3", -7.35, 3.02, 0.98]]) {
    const t = (wide * CUTS[name][3]) / CUTS[name][2] / 2 + 0.05;
    m.block([x - wide / 2 - 0.05, y - t, BAR.z + 0.33], [x + wide / 2 + 0.05, y + t, BAR.z + 0.47], K.DARK, { sides: "xXyYZ" });
    hung(name, x, y, BAR.z + 0.476, wide, K.SCREEN);
  }
  // One that is swung down over the bar, and a box of fuses with its wires.
  m.slab([1.35, 2.42, BAR.z + 0.34], [1.35, 2.2, BAR.z + 0.02], 0.94, 0.05, K.DARK);
  m.quad([[0.92, 2.17, BAR.z + 0.05], [1.78, 2.17, BAR.z + 0.05], [1.78, 2.39, BAR.z + 0.37], [0.92, 2.39, BAR.z + 0.37]], K.SCREEN, cornersOf(CUTS, "ui2"));
  m.block([3.35, 2.72, BAR.z + 0.34], [3.62, 3.14, BAR.z + 0.5], K.DARK, { sides: "xXyYZ" });
  m.block([3.42, 2.98, BAR.z + 0.5], [3.56, 3.05, BAR.z + 0.515], K.RED, { lined: false, sides: "Z" });
  for (const [x, dx] of [[3.4, 0.05], [3.47, -0.02], [3.55, 0.1]]) m.tube([[x, 3.14, BAR.z + 0.42], [x + dx, 3.3, BAR.z + 0.5], [x + dx * 2, 3.44, BAR.z + 0.45]], 0.012, K.DARK, 5);
  yield;

  // ---- the cold doors behind it, some of them open on what is drunk
  const OPEN = { "2,0": 7, "3,0": 6, "6,1": 0, "8,0": 7, "10,0": 6, "10,1": 5 };
  const z = Z0;
  for (let c = 0; c < 13; c++) for (let r = 0; r < 2; r++) {
    const [x0, y0] = [-X + 0.12 + c * 0.985, r ? 1.86 : 1.13];
    const [x1, y1] = [x0 + 0.95, y0 + 0.69];
    if (c === 9) continue; // (the tall one)
    const bottles = OPEN[`${c},${r}`];
    if (bottles === undefined) {
      m.block([x0, y0, z - 0.3], [x1, y1, z + 0.06 + 0.012 * ((c * 7 + r) % 3)], K.STEEL, { sides: "xXyYZ" });
      const h = x0 + (c % 2 ? 0.12 : 0.8);
      m.tube([[h, y0 + 0.2, z + 0.07], [h, y0 + 0.22, z + 0.125], [h, y0 + 0.46, z + 0.125], [h, y0 + 0.48, z + 0.07]], 0.016, K.METAL, 6);
      for (const y of [y0 + 0.12, y1 - 0.12]) m.block([x0 + (c % 2 ? 0.88 : 0.01), y - 0.05, z + 0.06], [x0 + (c % 2 ? 0.94 : 0.07), y + 0.05, z + 0.1], K.METAL, { sides: "xXyYZ" });
      continue;
    }
    // Its sides, its floor and a tube at the back of it.
    m.quad([[x0, y0, z], [x0, y0, z - 0.35], [x0, y1, z - 0.35], [x0, y1, z]], K.STEEL);
    m.quad([[x1, y0, z - 0.35], [x1, y0, z], [x1, y1, z], [x1, y1, z - 0.35]], K.STEEL);
    flat(y0 + 0.02, x0, x1, z - 0.35, z, K.STEEL);
    flat(y1, x0, x1, z - 0.35, z, K.STEEL, false);
    for (const y of bottles ? [y1 - 0.1] : [y0 + 0.16, y0 + 0.34, y0 + 0.52]) m.tube([[x0 + 0.08, y, z - 0.3], [x1 - 0.08, y, z - 0.3]], 0.016, K.TUBE, 6);
    for (let i = 0; i < bottles; i++) {
      const bx = x0 + 0.1 + (i * 0.76) / Math.max(bottles - 1, 1);
      const [t, w] = [0.3 + 0.1 * ((i * 5 + c) % 3), 0.034 + 0.008 * ((i + c) % 3)];
      const bz = z - 0.14 - 0.05 * (i % 2);
      m.tube([[bx, y0 + 0.02, bz, w], [bx, y0 + t * 0.6, bz, w], [bx, y0 + t * 0.74, bz, 0.014], [bx, y0 + t, bz, 0.014]], w, K.BOTTLE, 7);
    }
  }
  // The tall one, white once, that stays shut.
  const tx = -X + 0.12 + 9 * 0.985;
  m.block([tx, 0.3, z - 0.3], [tx + 0.95, 2.44, z + 0.13], K.STEEL, { sides: "xXyYZ" });
  hung("cold", tx + 0.45, 1.72, z + 0.137, 0.5);
  m.tube([[tx + 0.84, 1.25, z + 0.14], [tx + 0.84, 1.27, z + 0.2], [tx + 0.84, 1.62, z + 0.2], [tx + 0.84, 1.64, z + 0.14]], 0.02, K.METAL, 6);
  // Tape over two of them, and one more length of it, low.
  const tape = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, ny] = [(-(b[1] - a[1]) / l) * 0.042, ((b[0] - a[0]) / l) * 0.042];
    m.quad([[a[0] - nx, a[1] - ny, z + 0.13], [b[0] - nx, b[1] - ny, z + 0.15], [b[0] + nx, b[1] + ny, z + 0.15], [a[0] + nx, a[1] + ny, z + 0.13]], K.TAPE, [[0, 0], [l, 0], [l, 1], [0, 1]]);
  };
  tape([-3.95, 1.16], [-2.4, 2.5]);
  tape([-4.0, 2.42], [-2.35, 1.22]);
  tape([-4.1, 1.32], [-1.1, 1.24]);
  tape([1.9, 2.5], [3.6, 1.5]);
  yield;

  // ---- what stands on it
  const y = BAR.top;
  const bottle = (x, zz, t = 0.31, w = 0.038) => m.tube([[x, y, zz, w], [x, y + t * 0.6, zz, w], [x, y + t * 0.74, zz, 0.014], [x, y + t, zz, 0.014]], w, K.BOTTLE, 8);
  const glass = (x, zz) => m.tube([[x, y, zz, 0.032], [x, y + 0.1, zz, 0.04]], 0.04, K.CUP, 10);
  for (const [x, zz, t] of [[-5.0, -1.86, 0.3], [-3.95, -1.8, 0.27], [0.62, -1.82, 0.32], [-6.95, -1.9, 0.3], [2.75, -1.95, 0.33], [-1.1, -2.2, 0.34], [-0.95, -2.24, 0.29]]) bottle(x, zz, t);
  for (const [x, zz] of [[2.05, -1.78], [-4.6, -1.8], [-0.3, -1.86], [1.72, -2.12], [1.6, -2.16], [-7.2, -1.84], [3.25, -1.86]]) glass(x, zz);
  // The taps, at the corner.
  m.tube([[3.62, y, -2.35, 0.05], [3.62, y + 0.34, -2.35, 0.045]], 0.05, K.METAL, 10);
  m.tube([[3.3, y + 0.34, -2.35], [3.94, y + 0.34, -2.35]], 0.05, K.METAL, 10);
  for (const x of [3.38, 3.54, 3.7, 3.86]) {
    m.tube([[x, y + 0.34, -2.3], [x, y + 0.33, -2.22], [x, y + 0.24, -2.2]], 0.014, K.METAL, 6);
    m.tube([[x, y + 0.38, -2.35, 0.014], [x + 0.02, y + 0.6, -2.31, 0.02]], 0.02, K.DARK, 6);
  }
  m.block([-1.62, y, -2.34], [-1.28, y + 0.3, -2.06], K.DARK); // the till
  m.quad([[-1.59, y + 0.05, -2.055], [-1.31, y + 0.05, -2.055], [-1.31, y + 0.27, -2.055], [-1.59, y + 0.27, -2.055]], K.SCREEN, cornersOf(CUTS, "ui3"));
  hung("guns", -0.55, 1.79, z + 0.14, 0.86);
  // The stools.
  for (const [i, x] of STOOLS.entries()) {
    m.tube([[x, 0.0, STOOL_Z, 0.22], [x, 0.03, STOOL_Z, 0.21], [x, 0.07, STOOL_Z, 0.045], [x, 0.7, STOOL_Z, 0.034]], 0.03, K.METAL, 10);
    m.tube(Array.from({ length: 11 }, (_, q) => [x + 0.15 * Math.sin((q / 10) * Math.PI * 2), 0.32, STOOL_Z + 0.15 * Math.cos((q / 10) * Math.PI * 2)]), 0.012, K.METAL, 5);
    m.block([x - 0.2, 0.7, STOOL_Z - 0.2], [x + 0.2, 0.78, STOOL_Z + 0.19], K.SEAT);
    if (i === STOOLS.length - 1) continue; // (Rogue's has none: the bar is the back of it)
    m.slab([x, 0.74, STOOL_Z + 0.17], [x, 1.03, STOOL_Z + 0.27], 0.4, 0.045, K.SEAT);
  }
  yield;

  // ---- the booths, up the step
  for (const [i, cx] of BOOTHS.entries()) {
    const [f, s] = [STEP.high, 1.95];
    m.block([cx - s, f, 5.12], [cx + s, f + 0.44, 5.8], K.SEAT, { sides: "xXYz" });
    m.block([cx - s, f, 5.72], [cx + s, f + 1.12, Z1], K.SEAT, { sides: "xXYz" });
    for (const q of [-1, 1]) {
      const [a, b] = [cx + q * s, cx + q * (s - 0.62)];
      m.block([Math.min(a, b), f, 4.1], [Math.max(a, b), f + 0.44, 5.14], K.SEAT, { sides: "xXYz" });
      m.block([Math.min(a, a - q * 0.2), f, 4.1], [Math.max(a, a - q * 0.2), f + 1.12, 5.74], K.SEAT, { sides: "xXYz" });
    }
    // Seams of light along the foot of it, a table with a lit rim, a lamp.
    m.block([cx - s + 0.64, f + 0.02, 5.1], [cx + s - 0.64, f + 0.06, 5.12], K.LINE, { lined: false, sides: "z" });
    m.tube([[cx, f, 4.72, 0.26], [cx, f + 0.05, 4.72, 0.24], [cx, f + 0.1, 4.72, 0.06], [cx, f + 0.66, 4.72, 0.06]], 0.06, K.METAL, 10);
    m.tube([[cx, f + 0.66, 4.72, 0.5], [cx, f + 0.7, 4.72, 0.52]], 0.52, K.LINE, 16);
    m.tube([[cx, f + 0.7, 4.72, 0.5], [cx, f + 0.73, 4.72, 0.5]], 0.5, K.TOP, 16);
    m.tube([[cx, H, 4.72], [cx, 2.62, 4.72]], 0.014, K.DARK, 5);
    m.tube([[cx, 2.62, 4.72, 0.05], [cx, 2.5, 4.72, 0.26]], 0.2, K.DARK, 12);
    m.tube([[cx, 2.495, 4.72, 0.22], [cx, 2.49, 4.72, 0.22]], 0.2, K.TUBE, 12);
    for (const [bx, bz, t] of [[0.18, 0.1, 0.3], [-0.22, -0.05, 0.27], [0.02, -0.2, 0]]) t ? m.tube([[cx + bx, f + 0.73, 4.72 + bz, 0.036], [cx + bx, f + 0.73 + t * 0.6, 4.72 + bz, 0.036], [cx + bx, f + 0.73 + t * 0.74, 4.72 + bz, 0.013], [cx + bx, f + 0.73 + t, 4.72 + bz, 0.013]], 0.036, K.BOTTLE, 7) : m.tube([[cx + bx, f + 0.73, 4.72 + bz, 0.03], [cx + bx, f + 0.82, 4.72 + bz, 0.038]], 0.04, K.CUP, 10);
    // What hangs over it.
    if (i === 1) continue;
    const names = i ? ["black", "silver"] : ["silver", "black"];
    names.forEach((name, q) => {
      const x = cx - 0.62 + q * 1.24;
      const [a, b] = [0.4, (0.4 * CUTS[name][3]) / CUTS[name][2]];
      m.block([x - a - 0.04, 2.35 - b - 0.04, Z1 - 0.05], [x + a + 0.04, 2.35 + b + 0.04, Z1], K.METAL, { sides: "xXyYz" });
      m.quad([[x + a, 2.35 - b, Z1 - 0.056], [x - a, 2.35 - b, Z1 - 0.056], [x - a, 2.35 + b, Z1 - 0.056], [x + a, 2.35 + b, Z1 - 0.056]], K.PIC, cornersOf(CUTS, name));
    });
  }
  // A wide screen over the crew's.
  m.block([BOOTHS[1] - 1.35, 1.62, Z1 - 0.1], [BOOTHS[1] + 1.35, 3.24, Z1], K.DARK, { sides: "xXyYz" });
  m.quad([[BOOTHS[1] + 1.29, 1.68, Z1 - 0.106], [BOOTHS[1] - 1.29, 1.68, Z1 - 0.106], [BOOTHS[1] - 1.29, 3.18, Z1 - 0.106], [BOOTHS[1] + 1.29, 3.18, Z1 - 0.106]], K.SCREEN, cornersOf(CUTS, "news"));
  // Panes between them, a green tube at the end of each.
  for (const x of [-8.45, -3.5, 1.7, 6.7]) {
    m.block([x - 0.03, STEP.high, 4.0], [x + 0.03, 2.5, Z1], K.PANE, { sides: "xXYz" });
    m.block([x - 0.07, STEP.high, 3.86], [x + 0.07, 2.62, 4.0], K.DARK, { sides: "xXYzZ" });
    m.tube([[x, STEP.high + 0.1, 3.84], [x, 2.5, 3.84]], 0.022, K.LINE, 7);
  }
  yield;

  // ---- the far end: the plastic curtain, two red lamps over it
  for (let i = 0; i < 13; i++) {
    const [a, b] = [2.7 - i * 0.3, 2.7 - (i + 1) * 0.3];
    const out = (q) => -X + 0.1 + 0.09 * (q % 2) + 0.03 * Math.sin(q * 2.3);
    m.quad([[out(i), 0.02, a], [out(i + 1), 0.02, b], [out(i + 1), 3.0, b], [out(i), 3.0, a]], K.CURTAIN);
  }
  m.tube([[-X + 0.14, 3.02, 2.9], [-X + 0.14, 3.02, -1.4]], 0.035, K.METAL, 7);
  for (const zz of [2.2, -0.6]) {
    m.block([-X + 0.04, 3.14, zz - 0.05], [-X + 0.16, 3.62, zz + 0.05], K.DARK);
    m.block([-X + 0.16, 3.18, zz - 0.03], [-X + 0.19, 3.58, zz + 0.03], K.RED, { lined: false });
  }
  // ---- the near end: the tank, the racks behind it, the door out
  const [ax, az] = TANK.at;
  m.tube([[ax, 0, az, TANK.r + 0.22], [ax, 0.3, az, TANK.r + 0.2], [ax, 0.34, az, TANK.r + 0.08], [ax, 0.62, az, TANK.r + 0.08]], 0.6, K.METAL, 20);
  m.tube([[ax, 0.6, az, TANK.r], [ax, 3.2, az, TANK.r]], TANK.r, K.TANK, 24);
  m.tube([[ax, 3.14, az, TANK.r + 0.08], [ax, 3.5, az, TANK.r + 0.1], [ax, 3.56, az, TANK.r + 0.26], [ax, H, az, TANK.r + 0.26]], 0.6, K.METAL, 20);
  for (const a of [0.4, 1.5, 2.7, 4.4]) m.tube([[ax + Math.cos(a) * (TANK.r + 0.06), 0.6, az + Math.sin(a) * (TANK.r + 0.06)], [ax + Math.cos(a) * (TANK.r + 0.06), 3.2, az + Math.sin(a) * (TANK.r + 0.06)]], 0.026, K.METAL, 6);
  for (const [x, w] of [[5.35, 0.62], [6.05, 0.5]]) {
    m.block([x, 0, Z0], [x + w, 2.3, Z0 + 0.5], K.RACK, { sides: "xXYZ" });
    m.tube([[x + 0.1, 2.3, Z0 + 0.2], [x + 0.12, 2.9, Z0 + 0.3], [x + 0.4, 3.6, Z0 + 0.16], [x + 0.42, H, Z0 + 0.12]], 0.03, K.DARK, 6);
    m.tube([[x + 0.3, 2.3, Z0 + 0.25], [x + 0.34, 3.2, Z0 + 0.2], [x + 0.24, H, Z0 + 0.22]], 0.022, K.RED, 5);
  }
  m.block([X - 0.12, 0, 0.35], [X, 2.75, 2.3], K.METAL, { sides: "xyYzZ" });
  for (const [a, b] of [[0.45, 1.3], [1.35, 2.2]]) {
    m.block([X - 0.17, 0.02, a], [X - 0.12, 2.6, b], K.STEEL, { sides: "xYzZ" });
    m.quad([[X - 0.176, 1.5, a + 0.2], [X - 0.176, 1.5, b - 0.2], [X - 0.176, 2.15, b - 0.2], [X - 0.176, 2.15, a + 0.2]], K.PANE);
  }
  for (const zz of [1.2, 1.45]) m.tube([[X - 0.18, 0.95, zz], [X - 0.24, 0.97, zz], [X - 0.24, 1.35, zz], [X - 0.18, 1.37, zz]], 0.018, K.METAL, 6);
  m.quad([[X - 0.13, 2.86, 0.95], [X - 0.13, 2.86, 1.7], [X - 0.13, 3.235, 1.7], [X - 0.13, 3.235, 0.95]], K.SCREEN, cornersOf(CUTS, "exit"));
  yield;

  // ---- overhead: ducts, trays of cable, and the lamps nobody turns on
  for (const [zz, yy, r] of [[2.1, 4.24, 0.2], [2.66, 4.36, 0.11], [3.6, 4.2, 0.24], [5.5, 4.3, 0.16]]) {
    m.tube([[-X, yy, zz], [X, yy, zz]], r, K.DARK, 10);
    for (let x = -7.6; x < X; x += 3.1) m.tube([[x, yy, zz, r + 0.03], [x + 0.12, yy, zz, r + 0.03]], r, K.METAL, 10);
  }
  for (const x of [-7.4, -3.1, 1.2, 5.6]) {
    m.block([x - 0.1, 4.05, 0.3], [x + 0.1, 4.2, 5.95], K.DARK, { sides: "xXy" });
    m.block([x - 0.5, 3.86, 2.98], [x + 0.5, 3.92, 3.2], K.TUBE, { lined: false, sides: "y" });
    m.block([x - 0.54, 3.86, 2.94], [x + 0.54, 4.05, 3.24], K.DARK, { sides: "xXzZ" });
  }
  return m.done();
}
