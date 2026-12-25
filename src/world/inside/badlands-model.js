// src/world/inside/badlands-model.js: the Badlands at the end of the day, where
// Arasaka's truck went over: the plain, the road, Joshua trees and dry grass, the
// truck on its side, two of Militech's Behemoths burning that were there before
// David got up.
import { build } from "./kit.js";
import { HAULER, ROAD_B } from "./skeleton-places.js";

export const KINDS = ["SKY", "SAND", "TUFT", "TREE", "CRATE", "STRIPE", "IRON", "OLIVE", "LAMP", "PANE", "JET", "FIRE_", "ROCK", "BURN", "TYRE"];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const roll = (i) => { const s = Math.sin(i * 67.3 + 5.1) * 43758.5453; return s - Math.floor(s); };
/** Where something has burnt since before: [x, z, how wide, how high]. */
const BURNS = [[-19, -33, 6, 8.5], [-16.5, -31, 4, 5.5], [27, -38, 6, 9], [29.5, -36, 4, 6], [17.4, 11.6, 3, 3.6]];

export function* badlandsModel(at) {
  const m = build(at);
  m.ball([0, 0, 0], [260, 260, 260], K.SKY, 32, 18);
  m.quad([[-255, 0, 255], [255, 0, 255], [255, 0, -255], [-255, 0, -255]], K.SAND, [[-255, 255], [255, 255], [255, -255], [-255, -255]]);
  yield;
  // Dry grass, in tufts, wherever nobody fights; a few where they do.
  for (let i = 0; i < 420; i++) {
    const near = i < 90;
    const a = roll(i) * 6.283;
    const d = near ? 5 + 26 * roll(i + 500) : 26 + 75 * roll(i + 500) ** 1.4;
    const [x, z] = [Math.cos(a) * d, Math.sin(a) * d - 10];
    if (Math.abs(x - ROAD_B) < 5.4) continue;
    const [w, h] = [0.5 + 0.5 * roll(i + 900), (near ? 0.4 : 0.6) + 0.6 * roll(i + 1300)];
    for (const t of [roll(i + 1700) * 3, roll(i + 1700) * 3 + 1.5]) {
      const [c, s] = [Math.cos(t) * w, Math.sin(t) * w];
      m.quad([[x - c, -0.02, z - s], [x + c, -0.02, z + s], [x + c, h, z + s], [x - c, h, z - s]], K.TUFT, [[i * 3, 0], [i * 3 + 1, 0], [i * 3 + 1, 1], [i * 3, 1]]);
    }
    if (i % 90 === 89) yield;
  }
  // Joshua trees: a trunk that forks, and forks, and a fist of blades on each end.
  const bough = (from, way, long, r, n, seed) => {
    const to = from.map((v, i) => v + way[i] * long);
    m.tube([[...from, r], [...to, r * 0.8]], r, K.TREE, 6);
    if (n === 0) {
      for (let i = 0; i < 9; i++) {
        const [a, b] = [roll(seed + i) * 6.283, -0.3 + 1.6 * roll(seed + i + 40)];
        const o = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
        const side = [-Math.sin(a) * 0.08, 0, Math.cos(a) * 0.08];
        m.face([to.map((v, j) => v - side[j]), to.map((v, j) => v + side[j]), to.map((v, j) => v + o[j] * (0.5 + 0.3 * roll(seed + i + 80)))], K.TREE);
      }
      return;
    }
    for (let i = 0; i < 2 + (roll(seed) > 0.6 ? 1 : 0); i++) {
      const a = roll(seed + i * 7 + 3) * 6.283;
      const o = [Math.cos(a) * 0.62, 0.62 + 0.2 * roll(seed + i), Math.sin(a) * 0.62];
      bough(to, o, long * (0.55 + 0.25 * roll(seed + i + 11)), r * 0.72, n - 1, seed * 1.7 + i * 13 + 1);
    }
  };
  for (const [i, [x, z]] of [[-24, -9], [-31, -24], [26, -8], [33, -19], [-14, 17], [22, 20], [-38, 4], [41, 3], [-8, -58], [16, -62], [-46, -40], [48, -44]].entries()) {
    bough([x, 0, z], [0.06 * (roll(i) - 0.5), 1, 0.06 * (roll(i + 5) - 0.5)], 1.6 + roll(i + 9), 0.17, 2, i * 31 + 7);
    if (i % 3 === 2) yield;
  }
  for (let i = 0; i < 46; i++) { const [a, d] = [roll(i + 60) * 6.283, 12 + 48 * roll(i + 160)]; const r = 0.16 + 0.5 * roll(i + 260) ** 3; m.ball([Math.cos(a) * d, r * 0.3, Math.sin(a) * d - 8], [r * 1.3, r * 0.7, r], K.ROCK, 6, 4); }
  yield;
  // ---- Arasaka's truck: over on its side, across the road, its doors torn off
  const [hx, , hz] = HAULER.at;
  const [c, s] = [Math.cos(HAULER.faces), Math.sin(HAULER.faces)];
  const P = ([x, y, z]) => [hx + x * c + z * s, y, hz - x * s + z * c];
  const F = (pts, k, t = null) => m.face(pts.map(P), k, t);
  const slab = ([x0, y0, z0], [x1, y1, z1], k, cut) => {
    const r = (x) => [[x, y0 + cut, z0], [x, y0, z0 + cut], [x, y0, z1 - cut], [x, y0 + cut, z1], [x, y1 - cut, z1], [x, y1, z1 - cut], [x, y1, z0 + cut], [x, y1 - cut, z0]];
    const [a, b] = [r(x0), r(x1)];
    a.forEach((_, i) => { const j = (i + 1) % a.length; F([a[i], a[j], b[j], b[i]].reverse(), k); });
    F(a, k);
    F([...b].reverse(), k);
  };
  slab([-7.5, 0.0, -2.2], [6.2, 4.5, 2.2], K.CRATE, 0.7);
  for (let i = 0; i < 5; i++) slab([-7.2 + i * 2.9, 0.1, -2.32], [-6.75 + i * 2.9, 4.62, 2.32], K.CRATE, 0.78);
  // Red along it, on a slant; and it is still on.
  for (const [a, b] of [[-5.4, -3.9], [-0.2, 1.3], [3.0, 4.5]]) F([[a, 4.515, -1.3], [b, 4.515, 1.2], [b + 0.22, 4.515, 1.2], [a + 0.22, 4.515, -1.3]].reverse(), K.STRIPE);
  for (const x of [-7.3, 5.9]) for (const y of [1.0, 3.2]) F([[x, y, -2.26], [x + 0.3, y, -2.26], [x + 0.3, y + 0.1, -2.26], [x, y + 0.1, -2.26]].reverse(), K.STRIPE);
  slab([6.5, 0.0, -1.9], [10.2, 3.6, 1.7], K.CRATE, 0.8);
  F([[10.24, 0.9, -1.2], [10.24, 0.9, 1.0], [10.24, 2.5, 1.0], [10.24, 2.5, -1.2]].reverse(), K.PANE);
  // (Its wheels are to the sky side: what was under it is now behind.)
  for (const x of [-6.2, -4.9, -3.6, 3.4, 4.7, 8.4]) for (const y of [0.7, 3.5]) m.tube([P([x, y, 2.25]), P([x, y, 2.95])], 0.62, K.TYRE, 14);
  yield;
  // What it had round it. Two Behemoths, black, down on their rims.
  for (const [x, z, a] of [[-18, -33, 0.5], [28, -38, -0.7]]) {
    const [u, w] = [Math.cos(a), Math.sin(a)];
    const Q = (p) => [x + p[0] * u + p[2] * w, p[1], z - p[0] * w + p[2] * u];
    const rows = [[-3.6, 1.3, 1.1, 0.4, 2.5], [1.2, 1.35, 1.2, 0.35, 2.7], [1.9, 1.3, 1.0, 0.35, 2.5], [2.6, 1.2, 0.9, 0.35, 1.6], [4.0, 1.1, 0.8, 0.45, 1.35]];
    const rings = rows.map(([e, p, q, y0, y1]) => [[-p, y0, e], [p, y0, e], [q, y1, e], [-q, y1, e]].map(Q));
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < 4; j++) m.face([rings[i][j], rings[i + 1][j], rings[i + 1][(j + 1) % 4], rings[i][(j + 1) % 4]].reverse(), K.IRON);
    m.face([...rings[0]].reverse(), K.IRON);
    m.face(rings.at(-1), K.IRON);
    for (const e of [-2.6, -0.9, 2.7]) for (const k of [-1, 1]) m.tube([Q([k * 1.05, 0.5, e]), Q([k * 1.5, 0.5, e])], 0.5, K.TYRE, 10);
  }
  for (const [i, [x, z, w, h]] of BURNS.entries()) for (const t of [0.2, 1.25]) { const [u, v] = [Math.cos(t) * w * 0.5, Math.sin(t) * w * 0.5]; m.quad([[x - u, 0, z - v], [x + u, 0, z + v], [x + u, h, z + v], [x - u, h, z - v]], K.BURN, [[i * 3 + t, 0], [i * 3 + t + 1, 0], [i * 3 + t + 1, 1], [i * 3 + t, 1]]); }
  yield;
  return m.done();
}
