// src/world/inside/wreck-model.js: the road after the crash: Gloria's yellow
// Thorton Galena on its roof, the car it was thrown into, the rail it tore, what
// fell off them; a flyover against the smoke.
//
// Metres, from the overturned car (wreck-places.js).
import * as THREE from "three";
import { build } from "./kit.js";
import { GALENA, OTHER, ROAD } from "./wreck-places.js";

export const KINDS = ["SKY", "ROAD", "KERB", "RAIL", "YELLOW", "GREY", "GLASS", "CHROME", "TYRE", "UNDER", "LAMP", "SHARD", "CONCRETE", "PAPER", "HOLE", "BLOOD"];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const roll = (i) => { const s = Math.sin(i * 91.7 + 2.9) * 43758.5453; return s - Math.floor(s); };

/** A Thorton Galena, its nose to +x, put where `M` says: panels with their
 *  corners bent in, five windows, four wheels, bumpers, its lamps. */
function galena(m, M, paint, hurt, seed) {
  const v = new THREE.Vector3();
  // (Whatever is near where it was hit has gone in, and not evenly.)
  const P = (x, y, z) => {
    const h = Math.max(0, 1 - Math.hypot(x - hurt[0], (y - hurt[1]) * 1.2, z - hurt[2]) / hurt[3]);
    const q = 0.5 + 0.7 * roll(seed + Math.round(x * 7) * 3 + Math.round(y * 9) * 5 + Math.round(z * 5));
    v.set(x - Math.sign(hurt[0]) * h * q * 0.55, y - h * q * 0.24 * Math.sign(y - 0.7), z - Math.sign(z) * h * q * 0.18).applyMatrix4(M);
    return [v.x, v.y, v.z];
  };
  const W = 0.82;
  const T = 0.66; // half the roof's width
  const side = (s, k, ...pts) => m.face((s > 0 ? pts : [...pts].reverse()).map(([x, y, z]) => P(x, y, s * z)), k);
  // Bands over its length, so there is something to bend.
  const xs = [-2.05, -1.5, -0.9, -0.3, 0.3, 0.95, 1.45, 2.0];
  const low = 0.34;
  const belt = (x) => (x > 0.95 ? 0.9 - (x - 0.95) * 0.06 : 0.92);
  for (const s of [1, -1]) for (let i = 0; i + 1 < xs.length; i++) {
    const [a, b] = [xs[i], xs[i + 1]];
    side(s, paint, [a, low, W], [b, low, W], [b, 0.62, W + 0.02], [a, 0.62, W + 0.02]);
    side(s, paint, [a, 0.62, W + 0.02], [b, 0.62, W + 0.02], [b, belt(b), W - 0.03], [a, belt(a), W - 0.03]);
  }
  for (let i = 5; i + 1 < xs.length; i++) for (const [z0, z1] of [[-W + 0.03, 0], [0, W - 0.03]]) m.face([P(xs[i], belt(xs[i]), z1), P(xs[i + 1], belt(xs[i + 1]), z1), P(xs[i + 1], belt(xs[i + 1]), z0), P(xs[i], belt(xs[i]), z0)], paint);
  m.face([P(2.0, low, W), P(2.0, low, -W), P(2.0, belt(2), -W + 0.03), P(2.0, belt(2), W - 0.03)], K.UNDER);
  m.face([P(-2.05, low, -W), P(-2.05, low, W), P(-2.05, 0.92, W - 0.03), P(-2.05, 0.92, -W + 0.03)], paint);
  // The roof, its posts, and the glass between them, some of it gone.
  const roof = [[-1.72, 1.4], [-1.0, 1.44], [-0.2, 1.44], [0.42, 1.4]];
  for (let i = 0; i + 1 < roof.length; i++) for (const [z0, z1] of [[-T, 0], [0, T]]) m.face([P(roof[i][0], roof[i][1], z1), P(roof[i + 1][0], roof[i + 1][1], z1), P(roof[i + 1][0], roof[i + 1][1], z0), P(roof[i][0], roof[i][1], z0)], paint);
  const pane = (pts, i) => m.face(pts.map((p) => P(...p)), roll(seed * 3 + i) > 0.42 ? K.HOLE : K.GLASS);
  for (const s of [1, -1]) {
    const w = (x, y) => [x, y, s * (y > 1.2 ? T : W - 0.03)];
    const post = (a, b, c, d) => m.face((s > 0 ? [a, b, c, d] : [d, c, b, a]).map((q) => P(...q)), paint);
    const win = (a, b, c, d, i) => pane(s > 0 ? [a, b, c, d] : [d, c, b, a], i + (s > 0 ? 0 : 7));
    post(w(-2.0, 0.92), w(-1.84, 0.92), w(-1.6, 1.4), w(-1.72, 1.4));
    win(w(-1.84, 0.93), w(-1.06, 0.93), w(-1.0, 1.4), w(-1.6, 1.38), 1);
    post(w(-1.06, 0.92), w(-0.98, 0.92), w(-0.92, 1.43), w(-1.0, 1.43));
    win(w(-0.98, 0.93), w(-0.16, 0.93), w(-0.12, 1.41), w(-0.92, 1.41), 2);
    post(w(-0.16, 0.92), w(-0.06, 0.92), w(-0.04, 1.43), w(-0.12, 1.43));
    win(w(-0.06, 0.93), w(0.82, 0.92), w(0.34, 1.38), w(-0.04, 1.41), 3);
    post(w(0.82, 0.92), w(0.95, 0.92), w(0.42, 1.4), w(0.34, 1.4));
  }
  pane([[0.95, 0.92, W - 0.03], [0.95, 0.92, -W + 0.03], [0.42, 1.38, -T], [0.42, 1.38, T]], 5);
  pane([[-2.02, 0.94, -W + 0.05], [-2.02, 0.94, W - 0.05], [-1.74, 1.38, T - 0.02], [-1.74, 1.38, -T + 0.02]], 6);
  // Under it: what nobody is meant to see.
  m.face([P(-2.05, low, W), P(-2.05, low, -W), P(2.0, low, -W), P(2.0, low, W)].reverse(), K.UNDER);
  const pipe = (pts, r, k) => m.tube(pts.map((p) => P(...p)), r, k, 7);
  pipe([[1.2, 0.3, 0.3], [0.2, 0.28, 0.32], [-0.7, 0.29, 0.3], [-1.3, 0.27, 0.45], [-2.12, 0.3, 0.45]], 0.035, K.CHROME);
  pipe([[-0.9, 0.29, 0.31], [-0.4, 0.29, 0.31]], 0.085, K.CHROME);
  pipe([[1.35, 0.3, 0], [-1.25, 0.3, 0]], 0.05, K.UNDER);
  for (const x of [1.35, -1.25]) {
    pipe([[x, 0.32, -W + 0.05], [x, 0.32, W - 0.05]], 0.045, K.UNDER);
    for (const s of [1, -1]) {
      m.tube([[...P(x, 0.31, s * (W - 0.2)), 0.27], [...P(x, 0.31, s * (W - 0.18)), 0.31], [...P(x, 0.31, s * (W - 0.01)), 0.31], [...P(x, 0.31, s * (W + 0.02)), 0.27]], 0.3, K.TYRE, 18);
      m.tube([P(x, 0.31, s * (W - 0.02)), P(x, 0.31, s * (W + 0.03))], 0.18, K.CHROME, 12);
    }
  }
  for (const [x, s] of [[2.07, 1], [-2.12, -1]]) {
    const f = [P(x, 0.4, W), P(x, 0.4, -W), P(x, 0.54, -W), P(x, 0.54, W)];
    m.face(s > 0 ? f : f.reverse(), K.CHROME);
    const t = [P(x, 0.54, W), P(x, 0.54, -W), P(x - s * 0.1, 0.54, -W), P(x - s * 0.1, 0.54, W)];
    m.face(s > 0 ? t : t.reverse(), K.CHROME);
    for (const z of [0.6, -0.6]) { const l = [P(x - s * 0.05, 0.6, z + 0.15), P(x - s * 0.05, 0.6, z - 0.15), P(x - s * 0.05, 0.8, z - 0.15), P(x - s * 0.05, 0.8, z + 0.15)]; m.quad(s > 0 ? l : l.reverse(), K.LAMP, [[s, 0], [s, 0], [s, 1], [s, 1]]); }
  }
}

export function* wreckModel(at) {
  const m = build(at);
  m.ball([0, 0, 0], [190, 190, 190], K.SKY, 26, 14);
  // The road, sixty metres of it either way, a kerb, the rail.
  m.quad([[-90, 0, ROAD.z1 + 14], [90, 0, ROAD.z1 + 14], [90, 0, ROAD.z0 - 0.3], [-90, 0, ROAD.z0 - 0.3]], K.ROAD);
  m.block([-90, 0, ROAD.z0 - 0.95], [90, 0.24, ROAD.z0 - 0.35], K.KERB, { sides: "YZ" });
  yield;
  // Torn where the other car went into it: its ends curl out over the drop.
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? 4.0 : 8.9;
    const ends = s < 0 ? [[-88, 0], [2.4, 0], [3.4, 0.35], [4.3, 1.1], [4.7, 1.9]] : [[88, 0], [9.8, 0], [9.0, 0.5], [8.6, 1.3]];
    for (const y of [0.5, 0.74]) m.tube(ends.map(([x, o]) => [x, y + o * 0.16, ROAD.z0 - 0.62 - o * 0.7]), 0.075, K.RAIL, 6);
    for (let i = 0; i < 22; i++) { const x = x0 + s * (1.0 + i * 2.5); m.block([x - 0.05, 0.2, ROAD.z0 - 0.75], [x + 0.05, 0.86, ROAD.z0 - 0.63], K.RAIL, { sides: "xXYZ" }); }
  }
  yield;
  const place = ({ at: [x, , z], turned }, flip) => {
    const M = new THREE.Matrix4().makeTranslation(x, flip ? 1.33 : 0.02, z).multiply(new THREE.Matrix4().makeRotationY(turned));
    return flip ? M.multiply(new THREE.Matrix4().makeRotationX(Math.PI - 0.1)).multiply(new THREE.Matrix4().makeRotationZ(0.05)) : M.multiply(new THREE.Matrix4().makeRotationZ(-0.03));
  };
  galena(m, place(GALENA, true), K.YELLOW, [2.0, 0.8, 0.5, 1.5], 3);
  yield;
  galena(m, place(OTHER, false), K.GREY, [-2.0, 0.7, -0.5, 1.9], 11);
  yield;
  // Glass, in a long fan the way it all went; bits of the two of them.
  for (let i = 0; i < 150; i++) {
    const u = roll(i) ** 0.7;
    const [x, z] = [2.6 - u * 11 + (roll(i + 300) - 0.5) * 2, 0.6 - u * 1.8 + (roll(i + 600) - 0.5) * (1.6 + u * 5)];
    const [a, r] = [roll(i + 900) * 6.28, 0.02 + 0.055 * roll(i + 70) ** 2];
    m.quad([0, 1, 2, 2].map((q) => [x + r * Math.cos(a + q * 2.2), 0.012 + 0.03 * roll(i + q * 13), z + r * Math.sin(a + q * 2.2)]), K.SHARD);
  }
  const lump = (x, z, w, h, d, a, k) => { const c = (u, y, v) => [x + (u * Math.cos(a) - v * Math.sin(a)) * w, y * h, z + (u * Math.sin(a) + v * Math.cos(a)) * d]; m.face([c(-1, 0, 1), c(1, 0, 1), c(0.8, 1, 0.7), c(-0.7, 0.8, 0.8)], k); m.face([c(1, 0, -1), c(-1, 0, -1), c(-0.7, 0.8, -0.6), c(0.8, 1, -0.7)], k); m.face([c(1, 0, 1), c(1, 0, -1), c(0.8, 1, -0.7), c(0.8, 1, 0.7)], k); m.face([c(-1, 0, -1), c(-1, 0, 1), c(-0.7, 0.8, 0.8), c(-0.7, 0.8, -0.6)], k); m.face([c(-0.7, 0.8, 0.8), c(0.8, 1, 0.7), c(0.8, 1, -0.7), c(-0.7, 0.8, -0.6)], k); };
  for (const [x, z, w, h, d, a, k] of [[-2.2, 1.9, 0.5, 0.06, 0.2, 0.7, K.YELLOW], [-3.4, 0.3, 0.12, 0.1, 0.18, 0.2, K.UNDER], [2.9, 2.3, 0.7, 0.09, 0.11, -0.5, K.CHROME], [3.2, -2.6, 0.32, 0.2, 0.22, 1.1, K.UNDER], [4.4, 0.6, 0.45, 0.05, 0.36, 0.3, K.GREY], [-1.3, 3.4, 0.16, 0.05, 0.12, 0.9, K.GLASS], [-6.6, 1.7, 0.14, 0.09, 0.1, 2.0, K.UNDER], [1.2, 3.6, 0.1, 0.08, 0.12, 0.4, K.CHROME]]) lump(x, z, w, h, d, a, k);
  // A wheel that went on by itself. His school bag, and what was in it.
  m.tube([[-8.6, 0.07, 2.6, 0.27], [-8.6, 0.1, 2.6, 0.31], [-8.6, 0.26, 2.62, 0.31], [-8.6, 0.29, 2.62, 0.27]], 0.3, K.TYRE, 18);
  m.tube([[-8.6, 0.27, 2.62], [-8.6, 0.3, 2.62]], 0.18, K.CHROME, 12);
  lump(-1.9, -1.1, 0.24, 0.17, 0.16, 0.5, K.UNDER);
  for (let i = 0; i < 9; i++) { const [x, z, a] = [-2.6 - roll(i + 5) * 2.4, -1.9 + roll(i + 15) * 2.6, roll(i + 25) * 6]; const [c, s] = [Math.cos(a) * 0.15, Math.sin(a) * 0.15]; m.quad([[x - c - s * 0.7, 0.014, z - s + c * 0.7], [x + c - s * 0.7, 0.03, z + s + c * 0.7], [x + c + s * 0.7, 0.014, z + s - c * 0.7], [x - c + s * 0.7, 0.02, z - s - c * 0.7]], K.PAPER, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  m.quad([[-7.1, 0.016, -0.4], [-5.3, 0.016, -0.4], [-5.3, 0.016, -2.0], [-7.1, 0.016, -2.0]], K.BLOOD, [[-1, -1], [1, -1], [1, 1], [-1, 1]]);
  yield;
  // The flyover, over the drop: pillars, a deck, its lamps; all of it black.
  for (const x of [-46, -20, 7, 34, 60]) m.block([x - 1.3, -14, -27], [x + 1.3, 9.4, -24], K.CONCRETE, { sides: "xXZ" });
  m.block([-120, 9.4, -30], [120, 11.6, -21], K.CONCRETE, { sides: "yZY" });
  for (let x = -100; x < 110; x += 17) { m.tube([[x, 11.6, -21.6], [x, 16.4, -21.6], [x + 1.8, 17, -21.6]], 0.09, K.CONCRETE, 5); m.block([x + 1.2, 16.84, -21.75], [x + 2.4, 16.94, -21.45], K.LAMP, { lined: false, sides: "y" }); }
  return m.done();
}
