// src/world/inside/low-tide-room.js: the Low Tide, a bar in a pump station
// under the street: the couriers and divers who keep the tunnels drink there.
// The pump still goes, up through the middle of the bar; the water it holds
// down is under the grille in the floor and behind every round window. The
// booths are lengths of drain.
//
// Told from its middle (plans.js LOW_TIDE): x to the right, y up, z toward the
// front wall, that the stair comes down along.
import { CUTS } from "./low-tide-paint.js";
import { build } from "./kit.js";
import { cornersOf } from "./sheet.js";

export const KINDS = [
  "WALL", "FLOOR", "CEILING", "TRIM", "DARK", "METAL", "COPPER", "BRASS", "TOP", "PIC", "GLOW", "SIGN", "LAMP", "NEON", "COOL", "PORT", "SUMP", "FAN", "DRAIN", "LEATHER", "SEAT", "RUST", "AMBER", "TEAL", "RED", "CLEAR", "BACK", "CLOTH", "RUBBER", "STEP", "WINDOW", "GAUGE",
];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
export const TALL = 4.2;
export const HIGH = 1.6; // the landing, over the floor
export const SUMP = [-0.6, 1.15, 1.45]; // the grille: x, z, how big
export const BOOTHS = [-4.15, -1.6, 0.95]; // z
export const STOOLS = [-4.05, -3.0, -1.95, 0.85, 1.95]; // x
export const STOOL_Z = -1.82;
const [W, D] = [8, 5.5];
const TAU = Math.PI * 2;

function picture(m, name, [x, y, z], wide, looks = "z", k = K.PIC) {
  const [, , w, h] = CUTS[name];
  const [a, b] = [wide / 2, (wide * h) / w / 2];
  const [ax, az] = { z: [1, 0], Z: [-1, 0], x: [0, -1], X: [0, 1] }[looks];
  m.quad([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [x + ax * a * s, y + b * t, z + az * a * s]), k, cornersOf(CUTS, name));
}
/** A round, its middle (0, 0) and its edge 1 from there, `id` told in tens. */
function round(m, [x, y, z], r, looks, k, id = 0, n = 24) {
  const p = (a, s) => {
    const [u, v] = [Math.cos(a) * r * s, Math.sin(a) * r * s];
    return { z: [x + u, y + v, z], Z: [x - u, y + v, z], x: [x, y + v, z - u], X: [x, y + v, z + u], y: [x + u, y, z - v] }[looks];
  };
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
    m.quad([p(a, 1), p(b, 1), p(b, 0), p(a, 0)], k, [[Math.cos(a) + id * 10, Math.sin(a)], [Math.cos(b) + id * 10, Math.sin(b)], [id * 10, 0], [id * 10, 0]], { z: [0, 0, 1], Z: [0, 0, -1], x: [1, 0, 0], X: [-1, 0, 0], y: [0, 1, 0] }[looks]);
  }
}
/** A ring of pipe, stood up (`looks` as a round) or laid down ("y"). */
function hoop(m, [x, y, z], r, thick, looks, k, n = 24, sides = 6) {
  m.tube(Array.from({ length: n + 1 }, (_, i) => {
    const [u, v] = [Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r];
    return looks === "y" ? [x + u, y, z + v] : looks === "x" ? [x, y + v, z + u] : [x + u, y + v, z];
  }), thick, k, sides);
}
/** Something turned: [height, how thick] up from (x, y, z). */
const turned = (m, [x, y, z], rows, k, n = 10) => m.tube(rows.map(([h, r]) => [x, y + h, z, r]), 0.03, k, n);
const glass = (m, x, y, z, k = K.AMBER) => {
  turned(m, [x, y, z], [[0, 0.03], [0.055, 0.034]], k, 8);
  turned(m, [x, y, z], [[0.055, 0.034], [0.1, 0.038]], K.CLEAR, 8);
};
const bottle = (m, x, y, z, k, tall = 0.3, r = 0.04) => turned(m, [x, y, z], [[0, r], [tall * 0.58, r], [tall * 0.72, r * 0.4], [tall, r * 0.36]], k, 5);

/** The bar's line, `off` in from its front: along, round the end, and back. */
export const barLine = (off) => {
  const r = 1.3 - off;
  return [[-4.8, -2.4 - off], ...Array.from({ length: 11 }, (_, i) => { const a = Math.PI / 2 - (i / 10) * (Math.PI / 2); return [2.3 + Math.cos(a) * r, -3.7 + Math.sin(a) * r]; }), [3.6 - off, -D]];
};

export function* lowTideRoom(at) {
  const m = build(at);
  // ---- the shell
  m.quad([[-W, 0, D], [W, 0, D], [W, 0, -D], [-W, 0, -D]], K.FLOOR);
  m.quad([[-W, TALL, -D], [W, TALL, -D], [W, TALL, D], [-W, TALL, D]], K.CEILING);
  m.quad([[-W, 0, -D], [W, 0, -D], [W, TALL, -D], [-W, TALL, -D]], K.WALL);
  m.quad([[W, 0, D], [-W, 0, D], [-W, TALL, D], [W, TALL, D]], K.WALL);
  m.quad([[-W, 0, D], [-W, 0, -D], [-W, TALL, -D], [-W, TALL, D]], K.WALL);
  m.quad([[W, 0, -D], [W, 0, D], [W, TALL, D], [W, TALL, -D]], K.WALL);
  // Ribs, as a tunnel has: up the walls, bent, and over.
  for (const x of [-5.6, -1.9, 1.9, 5.6]) {
    m.block([x - 0.13, TALL - 0.3, -D], [x + 0.13, TALL, D], K.TRIM, { sides: "xXy" });
    for (const s of [-1, 1]) {
      if (s < 0 || x < 1) m.block([x - 0.13, 0, s > 0 ? D - 0.16 : -D], [x + 0.13, TALL, s > 0 ? D : -D + 0.16], K.TRIM);
      m.face([[x + 0.131, TALL - 0.3, s * (D - 0.16)], [x + 0.131, TALL - 0.3, s * (D - 1)], [x + 0.131, TALL - 1.1, s * (D - 0.16)]], K.TRIM);
      m.face([[x - 0.131, TALL - 0.3, s * (D - 1)], [x - 0.131, TALL - 0.3, s * (D - 0.16)], [x - 0.131, TALL - 1.1, s * (D - 0.16)]], K.TRIM);
      m.quad([[x - 0.13, TALL - 0.3, s * (D - 1)], [x + 0.13, TALL - 0.3, s * (D - 1)], [x + 0.13, TALL - 1.1, s * (D - 0.16)], [x - 0.13, TALL - 1.1, s * (D - 0.16)]], K.DARK);
    }
  }
  // Pipes: along the ceiling, down the walls, a wheel on some of them.
  for (const [z, y, r, k] of [[-4.6, 3.72, 0.14, K.COPPER], [-4.2, 3.78, 0.07, K.RUST], [2.9, 3.74, 0.11, K.METAL], [3.25, 3.78, 0.06, K.COPPER], [4.9, 3.7, 0.16, K.RUST]]) {
    m.tube([[-W, y, z], [W, y, z]], r, k, 10);
    for (const x of [-6.8, -3.7, 0, 3.7, 6.8]) m.tube([[x - 0.05, y, z], [x + 0.05, y, z]], r + 0.035, K.DARK, 10);
  }
  for (const [x, y, z, end] of [[7.84, 3.9, 3.2, 0], [7.8, 3.9, 0.35, 0], [7.84, 3.9, 0.1, 2.9], [-7.84, 3.9, 2.4, 0]]) m.tube([[x, y, z], [x, end, z]], 0.075, z > 1 ? K.COPPER : K.RUST, 9);
  for (const [x, y, z, s] of [[7.7, 1.35, 0.35, 1], [-7.7, 1.5, 2.4, -1]]) {
    hoop(m, [x - s * 0.08, y, z], 0.17, 0.018, "x", K.RED, 16);
    m.tube([[x + s * 0.05, y, z], [x - s * 0.1, y, z]], 0.03, K.BRASS, 7);
    m.tube([[x - s * 0.08, y - 0.16, z], [x - s * 0.08, y + 0.16, z]], 0.012, K.RED, 5);
    m.tube([[x - s * 0.08, y, z - 0.16], [x - s * 0.08, y, z + 0.16]], 0.012, K.RED, 5);
  }
  yield;

  // ---- the grille over the sump, and the ring of light over that
  const [sx, sz, sr] = SUMP;
  round(m, [sx, 0.012, sz], sr, "y", K.SUMP, 0, 40);
  hoop(m, [sx, 0.012, sz], sr + 0.03, 0.035, "y", K.BRASS, 40, 6);
  hoop(m, [sx, 3.05, sz], 1.05, 0.06, "y", K.DARK, 36, 6);
  hoop(m, [sx, 2.985, sz], 1.05, 0.042, "y", K.LAMP, 36, 6);
  for (let i = 0; i < 3; i++) { const a = i * (TAU / 3) + 0.4; m.tube([[sx + Math.cos(a) * 1.05, 3.05, sz + Math.sin(a) * 1.05], [sx, TALL - 0.2, sz]], 0.012, K.DARK, 4); }
  turned(m, [sx, TALL - 0.3, sz], [[0, 0.08], [0.3, 0.16]], K.BRASS);

  // ---- the bar: copper, a round window in it every so often, brass to put
  // a foot on, a top worn by elbows
  const strip = (off0, off1, y0, y1, k) => {
    const [a, b] = [barLine(off0), barLine(off1)];
    let run = 0;
    for (let i = 0; i + 1 < a.length; i++) {
      const long = Math.hypot(a[i + 1][0] - a[i][0], a[i + 1][1] - a[i][1]);
      const flat = y0 === y1;
      m.quad([[a[i][0], y0, a[i][1]], [a[i + 1][0], y0, a[i + 1][1]], [b[i + 1][0], y1, b[i + 1][1]], [b[i][0], y1, b[i][1]]], k, flat ? null : [[run, y0], [run + long, y0], [run + long, y1], [run, y1]]);
      run += long;
    }
  };
  strip(0.12, 0.12, 0.14, 1.0, K.COPPER);
  strip(0.2, 0.2, 0, 0.14, K.DARK);
  strip(0.12, 0.2, 0.14, 0.14, K.DARK);
  strip(-0.05, -0.05, 1.03, 1.1, K.BRASS);
  strip(-0.05, 0.12, 1.03, 1.0, K.DARK);
  strip(-0.05, 0.62, 1.1, 1.1, K.TOP);
  strip(0.62, 0.62, 0, 1.1, K.DARK);
  m.block([-4.8, 0, -3.02], [-4.72, 1.1, -2.36], K.COPPER);
  m.block([-4.86, 1.03, -D], [-4.3, 1.1, -2.95], K.TOP); // the flap
  m.block([-4.8, 0, -D], [-4.72, 1.03, -3.02], K.TRIM);
  const rail = barLine(-0.14).slice(0, -1).concat([[3.74, -4.9]]);
  m.tube(rail.map(([x, z]) => [x, 0.2, z]), 0.024, K.BRASS, 7);
  for (const x of [-4.3, -2.6, -0.9, 0.8, 2.3]) m.tube([[x, 0.2, -2.26], [x, 0.24, -2.5]], 0.016, K.BRASS, 5);
  yield;
  for (let i = 0; i < 7; i++) {
    const x = -4.2 + i * 1.06;
    round(m, [x, 0.62, -2.505], 0.27, "z", K.PORT, i + 1, 22);
    hoop(m, [x, 0.62, -2.5], 0.29, 0.032, "z", K.BRASS, 20, 5);
    for (let j = 0; j < 6; j++) { const a = (j / 6) * TAU + 0.3; m.ball([x + Math.cos(a) * 0.29, 0.62 + Math.sin(a) * 0.29, -2.465], [0.014, 0.014, 0.012], K.DARK, 5, 3); }
  }
  for (const [i, z] of [-4.1, -5.0].entries()) { round(m, [3.485, 0.62, z], 0.27, "x", K.PORT, i + 9, 22); hoop(m, [3.48, 0.62, z], 0.29, 0.032, "x", K.BRASS, 22, 6); }
  yield;
  // On it: taps, glasses, a bowl, mats, somebody's gloves, a lamp at its end.
  for (const [x, k] of [[-2.55, K.RED], [-2.4, K.TEAL], [-2.25, K.BRASS]]) { m.tube([[x, 1.1, -2.86], [x, 1.42, -2.86], [x, 1.44, -2.74], [x, 1.38, -2.72]], 0.016, K.BRASS, 6); turned(m, [x, 1.44, -2.86], [[0, 0.014], [0.04, 0.026], [0.13, 0.02]], k, 7); }
  m.block([-2.64, 1.1, -2.94], [-2.16, 1.13, -2.66], K.METAL);
  for (const [x, z, k] of [[-3.98, -2.6, K.AMBER], [-2.8, -2.62, K.TEAL], [-1.72, -2.58, K.AMBER], [1.02, -2.6, K.RED], [2.2, -2.62, K.AMBER], [-1.05, -2.6, K.CLEAR], [2.95, -3.0, K.TEAL], [3.3, -4.4, K.CLEAR]]) { glass(m, x, 1.108, z, k); turned(m, [x, 1.1, z], [[0, 0.055], [0.008, 0.055]], K.RED, 10); }
  for (let i = 0; i < 9; i++) glass(m, 1.35 + (i % 3) * 0.085, 1.11, -2.9 + Math.floor(i / 3) * 0.085, K.CLEAR);
  m.block([1.28, 1.1, -2.98], [1.6, 1.11, -2.66], K.METAL);
  turned(m, [0.2, 1.1, -2.78], [[0, 0.04], [0.02, 0.05], [0.06, 0.1]], K.TEAL, 12);
  for (let i = 0; i < 7; i++) m.ball([0.2 + Math.cos(i * 2.4) * 0.05, 1.165, -2.78 + Math.sin(i * 2.4) * 0.05], [0.026, 0.02, 0.026], K.AMBER, 6, 4);
  m.block([-3.5, 1.1, -2.7], [-3.3, 1.125, -2.56], K.RUBBER);
  m.block([-3.46, 1.125, -2.72], [-3.28, 1.15, -2.6], K.RUBBER);
  turned(m, [3.27, 1.1, -3.7], [[0, 0.09], [0.03, 0.09], [0.04, 0.02], [0.3, 0.02]], K.BRASS, 10);
  turned(m, [3.27, 1.38, -3.7], [[0, 0.15], [0.16, 0.07]], K.LAMP, 12);
  // Stools: a tractor's seat of leather on one thick post, a ring for the feet.
  for (const x of STOOLS.concat([-0.55])) {
    turned(m, [x, 0, STOOL_Z], [[0, 0.21], [0.03, 0.2], [0.06, 0.05], [0.7, 0.045], [0.74, 0.13]], K.COPPER, 12);
    turned(m, [x, 0.72, STOOL_Z], [[0, 0.17], [0.03, 0.2], [0.07, 0.19]], K.LEATHER, 14);
    hoop(m, [x, 0.3, STOOL_Z], 0.18, 0.014, "y", K.BRASS, 14, 4);
  }
  yield;

  // ---- behind the bar: the pump, and the bottles either side of it
  const px = -0.55;
  turned(m, [px, 0, -5.0], [[0, 0.62], [0.3, 0.62], [0.32, 0.5], [2.3, 0.5], [2.32, 0.6], [2.5, 0.6], [2.52, 0.42], [3.1, 0.3], [TALL, 0.3]], K.COPPER, 22);
  for (const y of [0.9, 1.65, 2.42]) for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; m.ball([px + Math.cos(a) * (y > 2 ? 0.6 : 0.5), y, -5 + Math.sin(a) * (y > 2 ? 0.6 : 0.5)], [0.026, 0.026, 0.026], K.BRASS, 6, 4); }
  for (const s of [-1, 1]) m.tube([[px + s * 0.42, 2.0, -5], [px + s * 0.8, 2.0, -5], [px + s * 0.92, 2.15, -5], [px + s * 0.92, 3.7, -4.7]], 0.09, K.BRASS, 9);
  round(m, [px, 1.98, -4.47], 0.24, "z", K.GAUGE, 0, 26);
  hoop(m, [px, 1.98, -4.47], 0.25, 0.034, "z", K.BRASS, 26, 7);
  round(m, [px, 1.28, -4.485], 0.2, "z", K.PORT, 12, 22);
  hoop(m, [px, 1.28, -4.48], 0.21, 0.028, "z", K.BRASS, 22, 6);
  for (const [x0, x1] of [[-4.5, -1.62], [0.52, 2.9]]) {
    m.quad([[x0, 1.15, -5.46], [x1, 1.15, -5.46], [x1, 3.0, -5.46], [x0, 3.0, -5.46]], K.BACK);
    for (const x of [x0, x1]) m.block([x - 0.05, 0.9, -5.48], [x + 0.05, 3.08, -5.1], K.TRIM);
    m.block([x0 - 0.05, 3.0, -5.48], [x1 + 0.05, 3.1, -5.08], K.TRIM);
    m.block([x0 - 0.05, 0, -5.48], [x1 + 0.05, 0.95, -4.95], K.TRIM);
    m.block([x0 - 0.05, 0.95, -5.48], [x1 + 0.05, 1.0, -4.9], K.TOP);
    for (const [row, y] of [1.16, 1.76, 2.36].entries()) {
      m.block([x0, y - 0.04, -5.44], [x1, y, -5.12], K.BRASS);
      for (let x = x0 + 0.12, i = row * 5; x < x1 - 0.1; x += 0.118, i++) if ((i * 7) % 11 !== 3) bottle(m, x, y, -5.27 + ((i * 5) % 3) * 0.04, [K.AMBER, K.TEAL, K.AMBER, K.RED, K.CLEAR, K.AMBER, K.TEAL][(i * 3 + row) % 7], 0.27 + ((i * 13) % 5) * 0.042, 0.034 + ((i * 3) % 4) * 0.006);
    }
    for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.62) { turned(m, [x, 1.0, -5.05], [[0, 0.05], [0.16, 0.055]], K.METAL, 9); m.block([x + 0.16, 1.0, -5.18], [x + 0.36, 1.14, -5.0], K.RUST); }
  }
  yield;
  // Its name, on a frame hung from the ribs, and a wave of tube under it.
  picture(m, "sign", [-0.6, 3.16, -2.5], 3.5, "z", K.SIGN);
  m.tube([[-2.75, 3.72, -2.55], [1.55, 3.72, -2.55]], 0.03, K.COPPER, 7);
  m.tube([[-2.75, 2.66, -2.55], [1.55, 2.66, -2.55]], 0.03, K.COPPER, 7);
  for (const x of [-2.75, 1.55]) { m.tube([[x, 2.66, -2.55], [x, TALL - 0.1, -2.55]], 0.03, K.COPPER, 7); m.ball([x, 2.66, -2.55], [0.05, 0.05, 0.05], K.BRASS, 8, 5); }
  for (const [y, k, off] of [[2.66, K.NEON, 0], [2.55, K.COOL, 1.4]]) m.tube(Array.from({ length: 41 }, (_, i) => [-2.6 + i * 0.1, y + Math.sin(i * 0.784 + off) * 0.05, -2.48]), 0.016, k, 5);
  // Lamps over the counter, each in half a float.
  for (const x of [-3.5, 2.25]) { m.tube([[x, TALL, -2.7], [x, 2.5, -2.7]], 0.01, K.DARK, 4); turned(m, [x, 2.25, -2.7], [[0, 0.2], [0.1, 0.17], [0.2, 0.05], [0.26, 0.03]], K.COPPER, 14); round(m, [x, 2.262, -2.7], 0.17, "y", K.LAMP, 0, 14); m.ball([x, 2.25, -2.7], [0.07, 0.06, 0.07], K.LAMP, 9, 6); }
  yield;

  // ---- the booths: three lengths of drain, let into the wall
  for (const [i, bz] of BOOTHS.entries()) {
    const [r, thick, cy, front] = [1.12, 0.12, 1.12, -6.4];
    const n = 26;
    const [from, to] = [-0.5, Math.PI + 0.5];
    const p = (a, q, x) => [x, Math.max(0, cy + Math.sin(a) * q), bz - Math.cos(a) * q];
    for (let j = 0; j < n; j++) {
      const [a, b] = [from + ((to - from) * j) / n, from + ((to - from) * (j + 1)) / n];
      m.quad([p(a, r, front), p(b, r, front), p(b, r, -W), p(a, r, -W)], K.DRAIN, [[a * r, 0], [b * r, 0], [b * r, 1.6], [a * r, 1.6]]);
      m.quad([p(a, r + thick, -W), p(b, r + thick, -W), p(b, r + thick, front), p(a, r + thick, front)], K.RUST);
      m.quad([p(a, r + thick, front), p(b, r + thick, front), p(b, r, front), p(a, r, front)], K.TRIM);
    }
    m.tube(Array.from({ length: n + 1 }, (_, j) => p(from + ((to - from) * j) / n, r + 0.03, front + 0.02)), 0.022, i === 1 ? K.COOL : K.NEON, 6);
    for (const s of [-1, 1]) {
      m.block([-7.95, 0, bz + s * 0.98 - 0.25], [-6.5, 0.4, bz + s * 0.78 + 0.21], K.TRIM);
      m.block([-7.95, 0.4, bz + s * 0.74 - 0.24], [-6.48, 0.48, bz + s * 0.74 + 0.24], K.SEAT);
      m.face(s > 0 ? [[-6.5, 0.48, bz + 0.94], [-7.95, 0.48, bz + 0.94], [-7.95, 1.12, bz + 1.06], [-6.5, 1.12, bz + 1.06]] : [[-7.95, 0.48, bz - 0.94], [-6.5, 0.48, bz - 0.94], [-6.5, 1.12, bz - 1.06], [-7.95, 1.12, bz - 1.06]], K.SEAT);
    }
    m.block([-7.98, 0.7, bz - 0.33], [-6.72, 0.75, bz + 0.33], K.TOP);
    m.tube([[-7.1, 0, bz], [-7.1, 0.7, bz]], 0.05, K.COPPER, 8);
    m.tube([[-7.2, 2.2, bz], [-7.2, 1.74, bz]], 0.01, K.DARK, 4);
    turned(m, [-7.2, 1.56, bz], [[0, 0.15], [0.14, 0.1], [0.19, 0.03]], K.COPPER, 12);
    round(m, [-7.2, 1.57, bz], 0.13, "y", K.LAMP, 0, 12);
    m.ball([-7.2, 1.555, bz], [0.05, 0.045, 0.05], K.LAMP, 8, 5);
    glass(m, -6.95, 0.75, bz - 0.12, i === 1 ? K.TEAL : K.AMBER);
    glass(m, -7.3, 0.75, bz + 0.16, K.RED);
    if (i !== 1) bottle(m, -7.55, 0.75, bz + 0.05, K.TEAL);
    turned(m, [-6.95, 0.75, bz + 0.16], [[0, 0.05], [0.02, 0.055]], K.METAL, 9);
  }
  picture(m, "divers", [-7.96, 3.2, 0.95 - 1.28], 0.72, "x");
  picture(m, "portrait", [4.75, 2.0, -D + 0.03], 0.66);
  yield;

  // ---- the crew's: a sofa round a corner, a table of empties, a window on
  // the water. Nobody sits here who has not carried for them: it is kept free.
  m.block([-7.3, 0.12, 4.62], [-2.7, 0.42, D - 0.04], K.LEATHER);
  m.block([-7.3, 0.12, 3.2], [-6.4, 0.42, 4.62], K.LEATHER);
  for (let i = 0; i < 4; i++) m.block([-6.36 + i * 0.92, 0.42, 4.56], [-5.48 + i * 0.92, 0.53, 5.2], K.LEATHER);
  for (let i = 0; i < 4; i++) m.face([[-5.48 + i * 0.92, 0.5, 5.12], [-6.36 + i * 0.92, 0.5, 5.12], [-6.36 + i * 0.92, 1.06, 5.32], [-5.48 + i * 0.92, 1.06, 5.32]], K.LEATHER);
  m.block([-7.3, 0.42, 5.3], [-2.7, 1.06, D - 0.04], K.LEATHER);
  m.block([-7.02, 0.42, 3.24], [-6.38, 0.53, 4.56], K.LEATHER);
  m.block([-7.34, 0.42, 3.2], [-7.02, 1.02, 5.4], K.LEATHER);
  m.block([-2.78, 0.12, 4.56], [-2.5, 0.72, D - 0.04], K.LEATHER);
  yield;
  m.ball([-3.3, 0.68, 5.06], [0.2, 0.17, 0.1], K.TEAL, 10, 6);
  m.ball([-6.75, 0.68, 3.55], [0.12, 0.17, 0.2], K.RED, 10, 6);
  const [tx, tz] = [-4.75, 3.75];
  turned(m, [tx, 0, tz], [[0, 0.34], [0.04, 0.32], [0.06, 0.07], [0.42, 0.07]], K.COPPER, 14);
  turned(m, [tx, 0.42, tz], [[0, 0.6], [0.05, 0.62]], K.TOP, 26);
  hoop(m, [tx, 0.445, tz], 0.62, 0.022, "y", K.BRASS, 28, 5);
  for (const [i, [x, z]] of [[-0.35, -0.18], [-0.22, 0.24], [0.05, -0.32], [0.18, 0.1], [0.36, -0.12], [0.3, 0.34], [-0.06, 0.02], [-0.42, 0.06]].entries()) turned(m, [tx + x, 0.47, tz + z], [[0, 0.028], [0.1, 0.037]], i % 3 ? K.CLEAR : K.TEAL, 8);
  bottle(m, tx + 0.1, 0.47, tz + 0.33, K.AMBER, 0.34, 0.044);
  m.tube([[tx - 0.3, 0.51, tz + 0.42, 0.04], [tx - 0.12, 0.51, tz + 0.47, 0.04], [tx - 0.07, 0.51, tz + 0.485, 0.016], [tx, 0.51, tz + 0.5, 0.015]], 0.04, K.TEAL, 8);
  turned(m, [tx - 0.12, 0.47, tz - 0.12], [[0, 0.07], [0.025, 0.08]], K.METAL, 12);
  for (let i = 0; i < 5; i++) m.quad([[tx + 0.2 + i * 0.03, 0.472 + i * 0.001, tz - 0.4], [tx + 0.27 + i * 0.03, 0.472 + i * 0.001, tz - 0.38], [tx + 0.25 + i * 0.03, 0.472 + i * 0.001, tz - 0.28], [tx + 0.18 + i * 0.03, 0.472 + i * 0.001, tz - 0.3]], i % 2 ? K.RED : K.CLOTH);
  round(m, [-3.75, 2.45, D - 0.03], 1.0, "Z", K.WINDOW, 0, 40);
  hoop(m, [-3.75, 2.45, D - 0.03], 1.04, 0.075, "z", K.COPPER, 40, 8);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; m.ball([-3.75 + Math.cos(a) * 1.05, 2.45 + Math.sin(a) * 1.05, D - 0.1], [0.028, 0.028, 0.028], K.BRASS, 6, 4); }
  m.tube([[tx, TALL, tz], [tx, 2.36, tz]], 0.012, K.DARK, 4);
  turned(m, [tx, 2.05, tz], [[0, 0.32], [0.16, 0.24], [0.28, 0.06], [0.34, 0.04]], K.COPPER, 18);
  round(m, [tx, 2.062, tz], 0.29, "y", K.LAMP, 0, 18);
  m.ball([tx, 2.05, tz], [0.09, 0.08, 0.09], K.LAMP, 10, 6);
  // A coat left on the arm of it, a helmet on the floor.
  m.face([[-2.82, 0.74, 4.6], [-2.46, 0.74, 4.6], [-2.46, 0.74, 5.2], [-2.82, 0.74, 5.2]].reverse(), K.CLOTH);
  m.face([[-2.47, 0.24, 5.22], [-2.47, 0.3, 4.58], [-2.47, 0.75, 4.6], [-2.47, 0.75, 5.2]], K.CLOTH);
  m.ball([-2.2, 0.2, 4.9], [0.2, 0.2, 0.21], K.COPPER, 14, 9);
  round(m, [-2.13, 0.2, 4.68], 0.11, "Z", K.PORT, 14, 14);
  hoop(m, [-2.13, 0.2, 4.68], 0.115, 0.02, "z", K.BRASS, 14, 5);
  yield;

  // ---- the stair down along the front wall, its rail; kegs under it
  m.block([5.2, HIGH - 0.12, 4.1], [W, HIGH, D], K.STEP);
  yield;
  const steps = 9;
  for (let i = 0; i < steps; i++) { const y = ((i + 1) / steps) * HIGH; const x = 1.6 + (i / steps) * 3.6; m.block([x, y - 0.05, 4.12], [x + 0.44, y, D - 0.02], K.STEP); m.block([x, y - 0.012, 4.1], [x + 0.04, y + 0.004, D - 0.02], K.AMBER, { lined: false }); }
  for (const z of [4.1, 4.16]) m.face([[1.5, 0, z], [1.86, 0, z], [5.4, HIGH - 0.2, z], [5.4, HIGH, z], [5.1, HIGH, z]], K.TRIM);
  const railAt = (x) => (x > 5.2 ? HIGH : (Math.max(0, x - 1.6) / 3.6) * HIGH);
  for (const x of [1.7, 2.6, 3.5, 4.4, 5.2, 6.1, 7.0, 7.9]) m.tube([[x, railAt(x), 4.08], [x, railAt(x) + 1.0, 4.08]], 0.022, K.COPPER, 6);
  for (const h of [0.5, 1.0]) m.tube([[1.7, railAt(1.7) + h, 4.08], [5.2, HIGH + h, 4.08], [7.95, HIGH + h, 4.08]], h === 1 ? 0.03 : 0.016, h === 1 ? K.BRASS : K.COPPER, 7);
  for (const x of [2.2, 3.6, 5.0]) m.tube([[x, railAt(x) + 0.86, D], [x, railAt(x) + 0.86, D - 0.08]], 0.014, K.BRASS, 5);
  m.tube([[1.8, 0.95, D - 0.08], [5.2, HIGH + 0.86, D - 0.08]], 0.025, K.BRASS, 6);
  m.block([7.92, HIGH, 4.25], [W, HIGH + 2.1, 5.35], K.METAL);
  for (const [a, b] of [[[7.88, HIGH, 4.15], [W, HIGH + 2.2, 4.25]], [[7.88, HIGH, 5.35], [W, HIGH + 2.2, 5.45]], [[7.88, HIGH + 2.1, 4.15], [W, HIGH + 2.2, 5.45]]]) m.block(a, b, K.DARK);
  round(m, [7.91, HIGH + 1.5, 4.8], 0.18, "X", K.PORT, 16, 18);
  hoop(m, [7.91, HIGH + 1.5, 4.8], 0.19, 0.025, "x", K.BRASS, 18, 6);
  m.tube([[7.86, HIGH + 1.02, 4.4], [7.86, HIGH + 1.02, 4.62]], 0.018, K.BRASS, 6);
  picture(m, "station", [4.3, 3.15, D - 0.03], 1.9, "Z");
  for (const [x, z, y] of [[4.9, 4.45, 0], [5.5, 4.45, 0], [6.1, 4.45, 0], [6.7, 4.45, 0], [5.2, 4.5, 0.62], [5.8, 4.5, 0.62]]) { turned(m, [x, y, z], [[0, 0.22], [0.05, 0.25], [0.2, 0.25], [0.22, 0.265], [0.25, 0.25], [0.42, 0.25], [0.55, 0.23], [0.6, 0.18]], y ? K.RUST : K.METAL, 14); }
  m.block([7.1, 0, 4.2], [7.8, 0.5, 4.85], K.RUST);
  m.block([7.16, 0.5, 4.25], [7.72, 0.92, 4.8], K.CLOTH);
  yield;

  // ---- the right wall: what they bet on, and what is playing
  for (const [name, y, z, wide] of [["odds", 2.12, -3.65, 1.75], ["race", 2.12, -2.05, 1.25], ["level", 2.05, -0.7, 0.98]]) {
    const [, , w, h] = CUTS[name];
    const tall = (wide * h) / w;
    m.block([7.88, y - tall / 2 - 0.05, z - wide / 2 - 0.05], [W, y + tall / 2 + 0.05, z + wide / 2 + 0.05], K.DARK);
    picture(m, name, [7.85, y, z], wide, "X", K.GLOW);
    m.tube([[7.94, y + tall / 2, z], [7.94, TALL, z]], 0.015, K.RUBBER, 4);
  }
  m.block([7.45, 1.02, -4.6], [W, 1.08, -0.3], K.TOP);
  for (const z of [-4.4, -2.5, -0.5]) m.tube([[7.95, 0.6, z], [7.52, 1.02, z]], 0.02, K.BRASS, 6);
  for (const [z, k] of [[-4.0, K.AMBER], [-2.9, K.CLEAR], [-1.2, K.TEAL]]) glass(m, 7.68, 1.08, z, k);
  for (let i = 0; i < 6; i++) m.quad([[7.6 + (i % 2) * 0.05, 1.084 + i * 0.001, -2.2 + i * 0.07], [7.76 + (i % 2) * 0.05, 1.084 + i * 0.001, -2.24 + i * 0.07], [7.78, 1.084 + i * 0.001, -2.3 + i * 0.07], [7.6, 1.084 + i * 0.001, -2.27 + i * 0.07]].reverse(), i % 2 ? K.CLOTH : K.AMBER);
  // The jukebox: a drum on its end, its face lit, tubes of colour up its sides.
  const jz = 1.75;
  m.block([7.3, 0, jz - 0.48], [W, 1.12, jz + 0.48], K.COPPER);
  for (let i = 0; i < 14; i++) { const [a, b] = [(i / 14) * Math.PI, ((i + 1) / 14) * Math.PI]; const q = (t, x) => [x, 1.12 + Math.sin(t) * 0.48, jz - Math.cos(t) * 0.48]; m.quad([q(a, W), q(b, W), q(b, 7.3), q(a, 7.3)], K.COPPER); m.quad([q(a, 7.3), q(b, 7.3), [7.3, 1.12, jz], [7.3, 1.12, jz]], K.DARK); }
  picture(m, "juke", [7.26, 0.96, jz], 0.74, "X", K.GLOW);
  for (const [r, k] of [[0.42, K.NEON], [0.465, K.COOL]]) m.tube([[7.28, 0.1, jz - r], ...Array.from({ length: 15 }, (_, i) => [7.28, 1.12 + Math.sin((i / 14) * Math.PI) * r, jz - Math.cos((i / 14) * Math.PI) * r]), [7.28, 0.1, jz + r]], 0.017, k, 6);
  for (let i = 0; i < 6; i++) m.block([7.285, 0.12 + i * 0.05, jz - 0.32], [7.3, 0.14 + i * 0.05, jz + 0.32], K.BRASS, { lined: false });
  // The extractor, in the back wall: it has been going since before the bar.
  round(m, [6.85, 2.75, -D + 0.03], 0.86, "z", K.FAN, 0, 32);
  hoop(m, [6.85, 2.75, -D + 0.06], 0.9, 0.09, "z", K.TRIM, 32, 7);
  for (let i = -2; i <= 2; i++) m.tube([[6.85 + i * 0.3, 2.75 - Math.sqrt(0.8 - (i * 0.3) ** 2), -D + 0.13], [6.85 + i * 0.3, 2.75 + Math.sqrt(0.8 - (i * 0.3) ** 2), -D + 0.13]], 0.012, K.DARK, 5);
  picture(m, "mind", [6.85, 1.5, -D + 0.03], 1.35);
  for (const [x, z, y, k] of [[4.7, -5.0, 0, K.RUST], [5.35, -5.05, 0, K.TEAL], [5.0, -5.02, 0.55, K.CLOTH], [6.9, -5.0, 0, K.METAL]]) { m.block([x - 0.3, y, z - 0.28], [x + 0.3, y + 0.52, z + 0.28], k); m.block([x - 0.31, y + 0.2, z - 0.29], [x + 0.31, y + 0.26, z + 0.29], K.DARK); }
  yield;

  // ---- the middle of the floor: two tables to stand at, and what they hold
  for (const [x, z] of [[4.7, -0.9], [3.6, 1.7]]) {
    turned(m, [x, 0, z], [[0, 0.3], [0.04, 0.28], [0.06, 0.05], [1.02, 0.05]], K.COPPER, 14);
    turned(m, [x, 1.02, z], [[0, 0.36], [0.05, 0.37]], K.TOP, 22);
    hoop(m, [x, 1.045, z], 0.37, 0.018, "y", K.BRASS, 24, 5);
    glass(m, x + 0.15, 1.07, z + 0.12, K.AMBER);
    glass(m, x - 0.16, 1.07, z - 0.08, K.CLEAR);
    turned(m, [x, 1.07, z], [[0, 0.045], [0.1, 0.05]], K.LAMP, 9);
  }
  bottle(m, 4.55, 1.07, -0.72, K.RED);
  // The board with what they pour, on its own legs by the way to the bar.
  m.block([3.98, 0.0, -2.16], [4.02, 1.45, -2.1], K.TRIM);
  m.block([4.94, 0.0, -2.16], [4.98, 1.45, -2.1], K.TRIM);
  m.block([4.0, 0.62, -2.15], [4.96, 1.42, -2.11], K.DARK);
  picture(m, "menu", [4.48, 1.02, -2.085], 0.94, "z", K.GLOW);
  // Cables, and bulbs on them, from rib to rib.
  for (const z of [-0.6, 2.4]) {
    const on = (t) => { const s = (t * 4) % 1; return [-7.4 + t * 14.8, 3.86 - 0.34 * 4 * s * (1 - s), z]; };
    m.tube(Array.from({ length: 33 }, (_, i) => on(i / 32)), 0.009, K.RUBBER, 4);
    for (let i = 1; i < 32; i += 2) { const [x, y, zz] = on(i / 32); m.ball([x, y - 0.045, zz], [0.032, 0.04, 0.032], i % 4 === 1 ? K.LAMP : K.NEON, 5, 4); }
  }
  return m.done();
}
