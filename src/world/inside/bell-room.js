// src/world/inside/bell-room.js: what is in the Bell Loft: a riveted tank of a
// room that was a pump house once. Round windows over the harbour; a glass tank
// of things that light themselves; a desk of receivers on lines nobody else
// listens to; a bunk, a stove, a drum of cable, the suit; and in the middle,
// under the one lamp, a ship's bell on its own frame.
//
// Told from its middle (plans.js BELL): x to the right as you come in, y up, z
// toward the door.
import { CUTS } from "./bell-paint.js";
import { build } from "./kit.js";
import { cornersOf } from "./sheet.js";

export const KINDS = [
  "WALL", "CEILING", "VIEW", "FLOOR", "FRAME", "DARK", "METAL", "COPPER", "WOOD", "PIC", "GLOW", "WATER", "WOOL", "CANVAS", "ROPE", "GLASS", "LAMP", "EMBER", "RED", "WHITE", "RUG", "BRASS", "LEAF",
];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const TALL = 3.1;
/** The round windows: x, y, how wide. */
export const ROUNDS = [[-2.75, 1.75, 0.62], [0, 1.75, 0.92], [2.55, 1.75, 0.62]];
const TAU = Math.PI * 2;

function picture(m, name, [x, y, z], wide, looks = "z", k = K.PIC) {
  const [, , w, h] = CUTS[name];
  const [a, b] = [wide / 2, (wide * h) / w / 2];
  // Which way is across it, from where it is looked at.
  const [ax, az] = { z: [1, 0], Z: [-1, 0], x: [0, -1], X: [0, 1] }[looks];
  m.quad([[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [x + ax * u, y + v, z + az * u]), k, cornersOf(CUTS, name));
}
/** A ring of tube, facing along `axis`. */
const hoop = (m, [x, y, z], r, thick, k, axis = "z", n = 28, round = 6) => m.tube(Array.from({ length: n + 1 }, (_, i) => {
  const [c, s] = [Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r];
  return axis === "z" ? [x + c, y + s, z] : axis === "x" ? [x, y + s, z + c] : [x + c, y, z + s];
}), thick, k, round);
/** Something turned on a wheel: [height, how wide] from the foot up. */
const turned = (m, [x, y, z], rows, k, n = 16) => m.tube(rows.map(([h, r]) => [x, y + h, z, r]), 0.1, k, n);
/** A line that hangs between two places. */
const slack = (a, b, drop, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * t - (j === 1 ? drop * 4 * t * (1 - t) : 0)); });

export function* bellRoom(at) {
  const m = build(at);
  // ---- the shell. (Its windows are cut out of it in the paint: bell.js.)
  const [X, Z] = [4.5, 3.5];
  m.quad([[-X, 0, Z], [X, 0, Z], [X, 0, -Z], [-X, 0, -Z]], K.FLOOR);
  m.quad([[-X, TALL, -Z], [X, TALL, -Z], [X, TALL, Z], [-X, TALL, Z]], K.CEILING);
  m.quad([[-X, 0, -Z], [X, 0, -Z], [X, TALL, -Z], [-X, TALL, -Z]], K.WALL);
  m.quad([[-X, 0, Z], [-X, 0, -Z], [-X, TALL, -Z], [-X, TALL, Z]], K.WALL);
  m.quad([[X, 0, -Z], [X, 0, Z], [X, TALL, Z], [X, TALL, -Z]], K.WALL);
  m.quad([[X, 0, Z], [-X, 0, Z], [-X, TALL, Z], [X, TALL, Z]], K.WALL);
  m.quad([[-6.2, -0.3, -5.2], [6.2, -0.3, -5.2], [6.2, 4.06, -5.2], [-6.2, 4.06, -5.2]], K.VIEW, cornersOf(CUTS, "view"));
  for (const [x, y, r] of ROUNDS) {
    hoop(m, [x, y, -3.46], r + 0.04, 0.075, K.COPPER, "z", 36, 8);
    hoop(m, [x, y, -3.5], r - 0.03, 0.03, K.DARK, "z", 36, 5);
    const bolts = Math.round(r * 16);
    for (let i = 0; i < bolts; i++) { const a = (i / bolts) * TAU; m.ball([x + Math.cos(a) * (r + 0.16), y + Math.sin(a) * (r + 0.16), -3.49], [0.024, 0.024, 0.02], K.FRAME, 6, 4); }
    if (r < 0.8) m.tube([[x, y - r, -3.5], [x, y + r, -3.5]], 0.018, K.DARK, 5);
  }
  yield;
  // Ribs up the walls and across, as in a hull.
  for (const x of [-4.35, -1.45, 1.35, 4.35]) {
    m.block([x - 0.07, TALL - 0.2, -Z], [x + 0.07, TALL, Z], K.FRAME, { sides: "xXy" });
    m.block([x - 0.07, 0, -Z], [x + 0.07, TALL, -Z + 0.1], K.FRAME, { sides: "xXZ" });
  }
  for (const s of [-1, 1]) for (const z of [-1.3, 1.6]) m.block([s * X - 0.09, 0, z - 0.06], [s * X + 0.09, TALL, z + 0.06], K.FRAME, { sides: "xXzZ" });
  for (const [a, b] of [[[-X, 0, -Z], [X, 0.12, -Z + 0.05]], [[-X, 0, -Z], [-X + 0.05, 0.12, Z]], [[X - 0.05, 0, -Z], [X, 0.12, Z]], [[-X, 0, Z - 0.05], [X, 0.12, Z]]]) m.block(a, b, K.DARK);
  yield;

  // ---- the bell: a frame of old timber, the bell in it, a rope to strike it by
  turned(m, [0, 0, 0], [[0, 0.41], [0.07, 0.41], [0.075, 0.36], [0.13, 0.36]], K.WOOD, 20);
  for (const s of [-1, 1]) {
    m.block([s * 0.33 - 0.035, 0.12, -0.05], [s * 0.33 + 0.035, 1.55, 0.05], K.WOOD);
    m.tube([[s * 0.33, 0.55, 0.03], [s * 0.33, 0.14, 0.3]], 0.022, K.WOOD, 6);
    m.tube([[s * 0.33, 0.55, -0.03], [s * 0.33, 0.14, -0.3]], 0.022, K.WOOD, 6);
  }
  m.block([-0.42, 1.55, -0.06], [0.42, 1.64, 0.06], K.WOOD);
  turned(m, [0, 0.86, 0], [[0, 0.265], [0.03, 0.262], [0.07, 0.225], [0.16, 0.185], [0.32, 0.165], [0.43, 0.145], [0.5, 0.1], [0.53, 0.04]], K.BRASS, 26);
  hoop(m, [0, 0.98, 0], 0.206, 0.009, K.COPPER, "y", 26, 5);
  hoop(m, [0, 1.26, 0], 0.158, 0.008, K.COPPER, "y", 24, 5);
  hoop(m, [0, 1.45, 0], 0.055, 0.017, K.METAL, "z", 14, 6);
  m.ball([0, 0.83, 0], [0.05, 0.055, 0.05], K.DARK, 10, 6);
  m.tube([[0, 0.8, 0], [0.01, 0.62, 0.02], [-0.01, 0.42, 0.01]], 0.014, K.ROPE, 6);
  m.ball([-0.01, 0.4, 0.01], [0.032, 0.05, 0.032], K.RED, 8, 5);
  // The lamp over it.
  m.tube([[0, TALL, 0], [0, 2.5, 0]], 0.012, K.DARK, 5);
  turned(m, [0, 2.27, 0], [[0, 0.33], [0.012, 0.33], [0.14, 0.12], [0.24, 0.07]], K.COPPER, 20);
  m.ball([0, 2.27, 0], [0.105, 0.08, 0.105], K.LAMP, 12, 7);
  // Her rug, plaited, round.
  m.quad([[-1.55, 0.012, 1.55], [1.55, 0.012, 1.55], [1.55, 0.012, -1.55], [-1.55, 0.012, -1.55]], K.RUG);
  yield;

  // ---- the tank: glass on a stand of pipe, weed and stones, a pump
  m.block([-4.46, 0.5, -2.5], [-3.6, 0.6, 0.7], K.DARK);
  for (const z of [-2.42, -0.9, 0.62]) for (const x of [-4.38, -3.68]) m.tube([[x, 0, z], [x, 0.5, z]], 0.035, K.METAL, 7);
  m.block([-4.4, 0.6, -2.44], [-3.66, 1.62, 0.64], K.WATER, { lined: false, sides: "XzZY" });
  for (const [x, z] of [[-3.65, -2.45], [-3.65, 0.65], [-4.42, -2.45], [-4.42, 0.65]]) m.block([x - 0.025, 0.6, z - 0.025], [x + 0.025, 1.68, z + 0.025], K.COPPER);
  m.block([-4.46, 1.62, 0.6], [-3.6, 1.7, 0.7], K.COPPER);
  m.block([-4.46, 1.62, -2.5], [-3.6, 1.7, -2.4], K.COPPER);
  m.block([-3.7, 1.62, -2.5], [-3.6, 1.7, 0.7], K.COPPER);
  m.block([-3.7, 0.58, -2.5], [-3.6, 0.65, 0.7], K.COPPER);
  yield;
  for (const [z, r] of [[-2.1, 0.14], [-1.1, 0.11], [0.2, 0.16]]) m.ball([-3.9, 0.22, z], [r, 0.2, r * 1.2], K.CANVAS, 9, 6);
  m.block([-4.3, 0, -0.65], [-3.85, 0.36, -0.2], K.METAL);
  m.tube([[-4.1, 0.36, -0.42], [-4.1, 0.44, -0.42], [-3.55, 0.46, -0.42], [-3.55, 1.6, -0.42], [-3.75, 1.78, -0.42], [-3.95, 1.6, -0.42]], 0.02, K.RED, 6);
  m.block([-4.44, 2.08, -2.3], [-4.14, 2.12, 0.5], K.WOOD);
  for (let i = 0; i < 9; i++) {
    const z = -2.12 + i * 0.3;
    if (i % 3 === 1) turned(m, [-4.29, 2.12, z], [[0, 0.075], [0.16, 0.08], [0.2, 0.05], [0.24, 0.055]], K.GLASS, 10);
    else if (i % 3 === 2) { m.ball([-4.29, 2.19, z], [0.11, 0.07, 0.09], K.WHITE, 9, 5); m.tube([[-4.22, 2.2, z], [-4.1, 2.18, z + 0.05, 0.004]], 0.022, K.WHITE, 6); }
    else for (let j = 0; j < 4; j++) m.block([-4.4, 2.12, z - 0.09 + j * 0.05], [-4.18, 2.33 + ((i + j * 3) % 4) * 0.03, z - 0.05 + j * 0.05], [K.RED, K.COPPER, K.WOOL, K.WHITE][(i + j) % 4], { lined: false });
  }
  yield;

  // ---- her desk by the door: what she listens with
  m.block([-4.5, 0.78, 2.7], [-1.9, 0.84, 3.5], K.WOOD);
  for (const x of [-4.4, -2.0]) for (const z of [2.78, 3.42]) m.block([x - 0.035, 0, z - 0.035], [x + 0.035, 0.78, z + 0.035], K.WOOD);
  m.block([-4.36, 0.1, 2.85], [-3.5, 0.72, 3.46], K.METAL);
  for (const y of [0.3, 0.52]) m.block([-4.34, y, 2.835], [-3.52, y + 0.014, 2.85], K.DARK, { lined: false });
  const set = (x0, x1, y1, k = K.METAL) => m.block([x0, 0.84, 2.98], [x1, y1, 3.46], k);
  set(-4.4, -3.5, 1.36);
  picture(m, "scope", [-3.95, 1.13, 2.97], 0.72, "Z", K.GLOW);
  set(-3.42, -2.86, 1.2, K.DARK);
  for (let i = 0; i < 3; i++) m.tube([[-3.3 + i * 0.16, 1.06, 2.98], [-3.3 + i * 0.16, 1.06, 2.94]], 0.05, i === 1 ? K.RED : K.COPPER, 10);
  for (let i = 0; i < 8; i++) m.block([-3.36 + i * 0.058, 0.9, 2.965], [-3.33 + i * 0.058, 0.95, 2.98], i % 3 ? K.WHITE : K.LAMP, { lined: false });
  set(-2.78, -2.1, 1.3);
  picture(m, "gauge", [-2.6, 1.08, 2.97], 0.27, "Z");
  picture(m, "gauge", [-2.28, 1.08, 2.97], 0.27, "Z");
  m.block([-3.42, 1.2, 3.02], [-2.86, 1.42, 3.4], K.COPPER);
  for (let i = 0; i < 5; i++) m.tube([[-3.34 + i * 0.12, 1.42, 3.2, 0.032], [-3.34 + i * 0.12, 1.53, 3.2, 0.03], [-3.34 + i * 0.12, 1.57, 3.2, 0.008]], 0.03, K.LAMP, 8);
  yield;
  picture(m, "tide", [-3.95, 1.78, 3.43], 0.86, "Z", K.GLOW);
  m.block([-4.42, 1.53, 3.44], [-3.48, 2.03, 3.5], K.DARK);
  picture(m, "snap", [-2.45, 1.75, 3.47], 0.46, "Z");
  // The log, her pencil, the headphones, an ashtray for shells.
  m.quad([[-3.3, 0.846, 2.72], [-3.82, 0.846, 2.74], [-3.8, 0.846, 2.96], [-3.29, 0.846, 2.95]], K.PIC, cornersOf(CUTS, "log"));
  m.tube([[-3.44, 0.856, 2.76], [-3.26, 0.856, 2.86]], 0.006, K.RED, 5);
  m.tube(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI; return [-2.44 + Math.cos(a) * 0.1, 0.87, 2.76 + Math.sin(a) * 0.13]; }), 0.012, K.DARK, 6);
  for (const s of [-1, 1]) m.ball([-2.44 + s * 0.1, 0.88, 2.77], [0.026, 0.045, 0.045], K.RED, 9, 6);
  turned(m, [-4.2, 0.84, 2.8], [[0, 0.09], [0.03, 0.1]], K.WHITE, 12);
  turned(m, [-2.62, 0, 2.2], [[0.5, 0.22], [0.56, 0.22]], K.WOOL, 16);
  for (let i = 0; i < 3; i++) { const a = i * 2.1; m.tube([[-2.62 + Math.cos(a) * 0.12, 0.5, 2.2 + Math.sin(a) * 0.12], [-2.62 + Math.cos(a) * 0.23, 0, 2.2 + Math.sin(a) * 0.23]], 0.018, K.METAL, 5); }
  yield;

  // ---- the right wall: what she spliced with, hung on a board by size
  m.block([4.44, 1.2, 1.72], [4.5, 2.4, 3.3], K.WOOD);
  for (let i = 0; i < 6; i++) {
    const z = 1.9 + i * 0.24;
    const long = 0.62 - i * 0.055;
    m.tube([[4.4, 2.3, z], [4.4, 2.3 - long * 0.45, z]], 0.026, i % 2 ? K.RED : K.LEAF, 7);
    if (i % 3 === 0) { m.block([4.385, 2.3 - long, z - 0.02], [4.415, 2.3 - long * 0.45, z + 0.02], K.METAL); m.block([4.375, 2.24 - long, z - 0.07], [4.425, 2.32 - long, z + 0.07], K.METAL); }
    else if (i % 3 === 1) { m.tube([[4.4, 2.3 - long * 0.45, z], [4.4, 2.3 - long, z, 0.004]], 0.018, K.METAL, 7); }
    else { m.tube([[4.4, 2.3 - long * 0.45, z], [4.4, 2.34 - long, z]], 0.012, K.METAL, 5); hoop(m, [4.4, 2.3 - long, z], 0.05, 0.013, K.METAL, "x", 12, 5); }
  }
  for (const [z, r] of [[2.0, 0.13], [2.36, 0.16], [2.78, 0.12]]) for (let i = 0; i < 2; i++) hoop(m, [4.38 - i * 0.04, 1.42, z], r - i * 0.015, 0.02, i ? K.ROPE : K.DARK, "x", 16, 5);
  yield;
  // Over the bunk: a lamp on an arm, a coat of flags off boats that are gone,
  // and two oars across.
  m.tube([[4.46, 1.95, -1.05], [4.2, 2.08, -1.05], [3.98, 1.98, -1.05]], 0.014, K.COPPER, 6);
  turned(m, [3.96, 1.78, -1.05], [[0, 0.13], [0.012, 0.13], [0.1, 0.06], [0.18, 0.03]], K.RED, 14);
  m.ball([3.96, 1.78, -1.05], [0.05, 0.045, 0.05], K.LAMP, 9, 6);
  for (const [y0, y1] of [[1.72, 2.42], [2.42, 1.72]]) {
    m.tube([[4.45, y0, -3.2], [4.45, y1, -1.75]], 0.02, K.WOOD, 6);
    m.ball([4.45, y1 + (y1 - y0) * 0.09, -1.62], [0.022, 0.09, 0.2], K.RED, 9, 5);
  }
  const string = slack([4.42, 2.96, -1.2], [4.42, 2.98, 1.55], 0.07, 11);
  m.tube(string, 0.006, K.ROPE, 4);
  for (let i = 1; i < 11; i++) { const [x, y, z] = string[i]; const k = [K.RED, K.WHITE, K.COPPER, K.LEAF, K.WOOL][i % 5]; m.quad([[x, y, z - 0.09], [x, y, z + 0.09], [x + 0.01, y - 0.2, z + (i % 2 ? 0.02 : 0.08)], [x + 0.01, y - 0.2, z - (i % 2 ? 0.02 : 0.08)]], k); }
  yield;
  // On the floor along there: a chest, a pair of fins, weights in a row.
  m.block([3.95, 0, 1.4], [4.44, 0.42, 2.05], K.LEAF);
  for (const z of [1.55, 1.88]) m.block([3.94, 0, z - 0.03], [4.45, 0.43, z + 0.03], K.COPPER, { lined: false });
  for (let i = 0; i < 4; i++) turned(m, [4.18 - (i % 2) * 0.1, 0.42, 1.5 + i * 0.14], [[0, 0.05], [0.09, 0.05], [0.11, 0.02]], K.METAL, 9);
  yield;

  // ---- the stove, its kettle, its pipe out through the roof
  m.block([-1.72, 0.12, -3.4], [-0.98, 0.78, -2.78], K.DARK);
  m.block([-1.77, 0.78, -3.44], [-0.93, 0.83, -2.73], K.METAL);
  for (const x of [-1.64, -1.06]) for (const z of [-3.32, -2.86]) m.tube([[x, 0, z], [x, 0.12, z]], 0.03, K.DARK, 6);
  m.quad([[-1.56, 0.3, -2.77], [-1.14, 0.3, -2.77], [-1.14, 0.58, -2.77], [-1.56, 0.58, -2.77]], K.EMBER, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  for (let i = 0; i < 5; i++) m.block([-1.54 + i * 0.095, 0.29, -2.765], [-1.52 + i * 0.095, 0.59, -2.755], K.DARK, { lined: false });
  m.tube([[-1.35, 0.83, -3.28], [-1.35, 2.75, -3.28], [-1.35, TALL, -3.28]], 0.075, K.DARK, 10);
  for (const y of [1.3, 2.2]) hoop(m, [-1.35, y, -3.28], 0.08, 0.014, K.COPPER, "y", 14, 5);
  turned(m, [-1.2, 0.83, -2.96], [[0, 0.11], [0.05, 0.125], [0.12, 0.1], [0.16, 0.05], [0.18, 0.018], [0.2, 0.02]], K.COPPER, 16);
  m.tube([[-1.09, 0.9, -2.96, 0.024], [-1.0, 0.96, -2.94, 0.014], [-0.97, 1.0, -2.93, 0.012]], 0.02, K.COPPER, 7);
  m.tube(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [-1.2 + Math.cos(a) * 0.09, 0.95 + Math.sin(a) * 0.12, -2.96]; }), 0.01, K.DARK, 5);
  for (const [x, k] of [[-1.62, K.WHITE], [-1.5, K.RED]]) turned(m, [x, 0.83, -2.88], [[0, 0.036], [0.08, 0.042]], k, 10);
  m.block([-0.78, 0, -3.42], [-0.4, 0.3, -3.06], K.WOOD);
  for (let i = 0; i < 7; i++) m.tube([[-0.74 + (i % 4) * 0.1, 0.32 + Math.floor(i / 4) * 0.08, -3.4], [-0.72 + (i % 4) * 0.1, 0.34 + Math.floor(i / 4) * 0.08, -3.04]], 0.042, K.WOOD, 7);
  picture(m, "slow", [-3.95, 1.45, -3.46], 0.72, "z");
  yield;

  // ---- her bunk: boards, one blanket, a net over it with the floats in
  m.block([3.2, 0, -3.42], [4.46, 0.34, -1.2], K.WOOD);
  for (const z of [-2.68, -1.94]) m.block([3.188, 0.05, z - 0.01], [3.2, 0.3, z + 0.01], K.DARK, { lined: false });
  for (const z of [-3.05, -2.31, -1.57]) hoop(m, [3.18, 0.18, z], 0.035, 0.008, K.COPPER, "x", 10, 4);
  m.block([3.26, 0.34, -3.38], [4.42, 0.5, -1.26], K.WHITE);
  m.block([3.22, 0.44, -2.75], [4.44, 0.545, -1.22], K.WOOL);
  m.quad([[3.215, 0.2, -2.6], [3.215, 0.24, -1.35], [3.215, 0.53, -1.3], [3.215, 0.53, -2.7]], K.WOOL);
  m.ball([3.85, 0.58, -3.08], [0.4, 0.11, 0.21], K.WHITE, 13, 7);
  m.ball([3.55, 0.6, -1.5], [0.24, 0.09, 0.16], K.RED, 10, 6);
  m.block([4.18, 1.18, -3.3], [4.46, 1.22, -1.4], K.WOOD);
  for (let i = 0; i < 8; i++) m.block([4.24, 1.22, -3.2 + i * 0.09], [4.42, 1.42 + ((i * 5) % 4) * 0.03, -3.13 + i * 0.09], [K.WOOL, K.RED, K.WHITE, K.COPPER, K.DARK][(i * 2) % 5]);
  turned(m, [4.32, 1.22, -1.75], [[0, 0.07], [0.1, 0.09]], K.COPPER, 10);
  for (let i = 0; i < 9; i++) { const a = i * 0.7; const r = 0.12 + (i % 3) * 0.05; m.face([[4.32, 1.31, -1.75], [4.32 + Math.cos(a) * r - 0.02, 1.5 + (i % 2) * 0.07, -1.75 + Math.sin(a) * r], [4.32 + Math.cos(a) * r * 1.5 - 0.03, 1.4 - (i % 3) * 0.06, -1.75 + Math.sin(a) * r * 1.6]], K.LEAF); }
  yield;
  // The net, slung from the ceiling, and five glass floats in it.
  for (let i = 0; i < 7; i++) m.tube(slack([2.3 + i * 0.32, 3.04, -3.35], [2.3 + i * 0.32, 3.04, -0.9], 0.42 * Math.sin(((i + 0.5) / 7) * Math.PI), 10), 0.006, K.ROPE, 4);
  for (let i = 0; i < 8; i++) { const t = (i + 0.5) / 8; m.tube(slack([2.25, 3.05, -3.35 + t * 2.45], [4.4, 3.05, -3.35 + t * 2.45], 0.42 * 4 * t * (1 - t), 10), 0.006, K.ROPE, 4); }
  for (const [x, y, z, r] of [[3.1, 2.83, -2.4, 0.16], [3.45, 2.8, -2.05, 0.19], [3.0, 2.85, -1.85, 0.12], [3.62, 2.86, -2.5, 0.13], [3.75, 2.88, -1.75, 0.11]]) m.ball([x, y, z], [r, r, r], K.GLASS, 14, 9);
  yield;

  // ---- the drum of cable, and the chart over it
  for (const x of [3.42, 4.36]) {
    m.tube([[x - 0.03, 0.62, 0.5], [x + 0.03, 0.62, 0.5]], 0.61, K.WOOD, 26);
    hoop(m, [x + (x < 4 ? -0.035 : 0.035), 0.62, 0.5], 0.56, 0.016, K.METAL, "x", 26, 5);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; m.ball([x - 0.035, 0.62 + Math.sin(a) * 0.34, 0.5 + Math.cos(a) * 0.34], [0.014, 0.028, 0.028], K.METAL, 6, 4); }
  }
  for (let i = 0; i < 10; i++) hoop(m, [3.49 + i * 0.09, 0.62, 0.5], 0.43 + (i % 2) * 0.012, 0.047, i === 6 ? K.RED : K.DARK, "x", 24, 6);
  yield;
  m.tube([[3.38, 0.62, 0.5], [3.34, 0.62, 0.5]], 0.09, K.COPPER, 12);
  m.tube([[3.7, 0.2, 0.75], [3.55, 0.06, 1.25], [3.1, 0.03, 1.55], [2.6, 0.03, 1.5], [2.5, 0.03, 1.75], [2.85, 0.03, 1.95]], 0.034, K.DARK, 7);
  m.tube([[2.85, 0.03, 1.95], [2.96, 0.035, 1.98]], 0.022, K.COPPER, 7);
  picture(m, "chart", [4.46, 1.98, 0.42], 1.7, "X");
  for (const y of [1.36, 2.6]) m.tube([[4.44, y, -0.48], [4.44, y, 1.32]], 0.022, K.WOOD, 6);
  for (const z of [-0.3, 1.14]) m.tube([[4.45, 2.6, z], [4.45, 2.8, z]], 0.005, K.ROPE, 4);
  yield;

  // ---- the suit, stood on its own two feet by the door: canvas, a collar of
  // brass, a cage of a helmet with one wide pane
  const [sx, sz] = [3.75, 2.7];
  for (const s of [-1, 1]) {
    const x = sx + s * 0.17;
    m.tube([[x, 0.12, sz, 0.12], [x, 0.4, sz, 0.135], [x, 0.62, sz, 0.12], [sx + s * 0.13, 0.95, sz, 0.17]], 0.13, K.CANVAS, 12);
    m.block([x - 0.12, 0, sz - 0.24], [x + 0.12, 0.13, sz + 0.14], K.DARK);
    m.block([x - 0.13, 0.03, sz - 0.25], [x + 0.13, 0.06, sz + 0.15], K.COPPER, { lined: false });
    hoop(m, [x, 0.6, sz], 0.125, 0.02, K.DARK, "y", 14, 5);
    m.tube([[sx + s * 0.24, 1.42, sz, 0.13], [sx + s * 0.4, 1.2, sz, 0.125], [sx + s * 0.42, 0.92, sz - 0.08, 0.1], [sx + s * 0.4, 0.8, sz - 0.12, 0.085]], 0.11, K.CANVAS, 12);
    m.ball([sx + s * 0.4, 0.72, sz - 0.14], [0.075, 0.1, 0.08], K.DARK, 10, 7);
    hoop(m, [sx + s * 0.4, 0.82, sz - 0.11], 0.09, 0.018, K.COPPER, "y", 14, 5);
  }
  yield;
  turned(m, [sx, 0.85, sz], [[0, 0.24], [0.2, 0.27], [0.42, 0.3], [0.58, 0.27], [0.66, 0.2]], K.CANVAS, 18);
  turned(m, [sx, 1.44, sz], [[0, 0.3], [0.04, 0.29], [0.09, 0.21], [0.13, 0.2]], K.BRASS, 20);
  m.ball([sx, 1.76, sz], [0.235, 0.25, 0.235], K.BRASS, 20, 12);
  m.block([sx - 0.17, 1.67, sz - 0.26], [sx + 0.17, 1.87, sz - 0.16], K.COPPER);
  m.quad([[sx + 0.14, 1.695, sz - 0.263], [sx - 0.14, 1.695, sz - 0.263], [sx - 0.14, 1.845, sz - 0.263], [sx + 0.14, 1.845, sz - 0.263]], K.GLASS);
  for (const d of [-0.07, 0.07]) m.tube([[sx + d, 1.68, sz - 0.275], [sx + d, 1.86, sz - 0.275]], 0.008, K.COPPER, 5);
  m.tube([[sx + 0.2, 1.86, sz + 0.06], [sx + 0.42, 1.95, sz + 0.2], [sx + 0.5, 1.4, sz + 0.35], [sx + 0.45, 0.4, sz + 0.4]], 0.035, K.RED, 8);
  m.block([sx - 0.13, 1.12, sz - 0.32], [sx + 0.13, 1.34, sz - 0.24], K.DARK);
  picture(m, "plate", [sx, 1.24, sz - 0.325], 0.22, "Z");
  m.tube([[sx - 0.29, 0.98, sz], [sx, 0.95, sz - 0.27], [sx + 0.29, 0.98, sz]], 0.03, K.DARK, 6);

  yield;

  // ---- the door
  m.block([0.6, 0, 3.42], [1.6, 2.14, 3.5], K.METAL);
  for (const [a, b] of [[[0.5, 0, 3.36], [0.6, 2.24, 3.5]], [[1.6, 0, 3.36], [1.7, 2.24, 3.5]], [[0.5, 2.14, 3.36], [1.7, 2.24, 3.5]]]) m.block(a, b, K.COPPER);
  hoop(m, [1.1, 1.12, 3.33], 0.17, 0.02, K.RED, "z", 20, 6);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; m.tube([[1.1, 1.12, 3.35], [1.1 + Math.cos(a) * 0.17, 1.12 + Math.sin(a) * 0.17, 3.33]], 0.014, K.RED, 5); }
  picture(m, "plate", [1.1, 1.78, 3.41], 0.56, "Z");
  m.block([2.0, 1.72, 3.44], [2.9, 1.8, 3.5], K.WOOD);
  for (const [x, k] of [[2.18, K.WOOL], [2.62, K.RED]]) {
    m.tube([[x, 1.76, 3.44], [x, 1.72, 3.34]], 0.012, K.METAL, 5);
    m.tube([[x, 1.7, 3.38, 0.05], [x, 1.5, 3.36, 0.16], [x, 1.1, 3.36, 0.17], [x, 0.82, 3.36, 0.2]], 0.1, k, 10);
  }
  for (const x of [2.1, 2.34]) { m.tube([[x, 0, 3.24, 0.055], [x, 0.36, 3.24, 0.068]], 0.06, K.LEAF, 9); m.ball([x, 0.05, 3.16], [0.055, 0.05, 0.11], K.LEAF, 9, 5); }
  yield;

  // ---- overhead: pipes, wheels on them, and the lines in from the sea
  m.tube([[-4.2, 2.72, -3.4], [-4.2, 2.72, 3.4]], 0.08, K.COPPER, 9);
  m.tube([[-3.95, 2.82, -3.4], [-3.95, 2.82, 1.2], [-3.6, 2.82, 1.5], [-3.6, 2.82, 3.4]], 0.045, K.METAL, 7);
  m.tube([[-4.4, 2.6, 3.36], [0.2, 2.6, 3.36], [0.35, 2.45, 3.36], [0.35, 0, 3.36]], 0.045, K.COPPER, 8);
  hoop(m, [-4.08, 2.72, -0.8], 0.13, 0.016, K.RED, "x", 16, 5);
  hoop(m, [0.35, 1.3, 3.27], 0.09, 0.013, K.RED, "z", 14, 5);
  for (const [z0, dip] of [[2.9, 0.35], [3.0, 0.5], [3.1, 0.24]]) m.tube(slack([-3.1, 2.98, z0], [4.3, 2.96, 0.6], dip, 16), 0.014, K.DARK, 5);
  for (const x of [-3.2, -2.95, -2.7]) m.tube(slack([x, 1.36, 3.42], [-3.1, 2.98, 3.0], 0.16, 9), 0.012, K.DARK, 5);

  // ---- where Odalys sits: a crate by the windows; and what is by her on the floor
  m.block([1.52, 0, -2.86], [2.14, 0.43, -2.3], K.WOOD);
  for (const y of [0.13, 0.28]) m.block([1.515, y, -2.295], [2.145, y + 0.014, -2.29], K.DARK, { lined: false });
  m.block([1.5, 0.43, -2.88], [2.16, 0.47, -2.28], K.WOOL);
  turned(m, [1.2, 0, -2.75], [[0, 0.13], [0.26, 0.15]], K.METAL, 14);
  hoop(m, [1.2, 0.27, -2.75], 0.15, 0.012, K.COPPER, "y", 14, 5);
  for (let i = 0; i < 3; i++) hoop(m, [2.62, 0.035 + i * 0.055, -2.75], 0.2 - i * 0.012, 0.032, K.ROPE, "y", 18, 6);
  return m.done();
}
