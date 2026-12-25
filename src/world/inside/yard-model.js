// src/world/inside/yard-model.js: the container yard in Watson: stacks of them on
// every side, a crane over it, wires, two lamps on poles, a barrel with a fire
// gone out in it, a mattress and what he had up on his container; and, for after,
// what was left of Pilar on the ground.
import * as THREE from "three";
import { build } from "./kit.js";
import { BARREL, FELL, LAMPS, PERCH, STACKS } from "./yard-places.js";

export const KINDS = ["SKY", "GROUND", "CONT", "END", "FRAME", "DARK", "LAMP", "TUBE", "RUST", "CLOTH", "BOTTLE", "FENCE", "GOLD", "VISOR", "CREST", "DROP", "BLOOD"];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const roll = (i) => { const s = Math.sin(i * 77.3 + 5.1) * 43758.5453; return s - Math.floor(s); };
/** Rows of names on the containers' sheet (yard.js). */
export const NAMES = ["kaukaz", "petro", "bio", "watson"];

export function* yardModel(at) {
  const m = build(at);
  m.ball([0, 0, 0], [170, 170, 170], K.SKY, 26, 14);
  m.quad([[-60, 0, 60], [60, 0, 60], [60, 0, -60], [-60, 0, -60]], K.GROUND);
  yield;
  // The containers: ribs in the shader; a frame of square pipe, corner castings;
  // doors at one end.
  const v = new THREE.Vector3();
  for (const [n, [x, up, z, turned, paint, name]] of STACKS.entries()) {
    const M = new THREE.Matrix4().makeTranslation(x, up * 2.6, z).multiply(new THREE.Matrix4().makeRotationY(turned));
    const P = (a, b, c) => { v.set(a, b, c).applyMatrix4(M); return [v.x, v.y, v.z]; };
    const [L, W, H] = [3.05, 1.22, 2.6];
    const tag = paint + 4 * NAMES.indexOf(name) + 16 * (n % 8); // read back in the shader
    const side = (pts, k, u) => m.quad(pts, k, u.map(([a, b]) => [a + tag * 10, b]));
    side([P(-L, 0, W), P(L, 0, W), P(L, H, W), P(-L, H, W)], K.CONT, [[0.95, 0], [7.05, 0], [7.05, H], [0.95, H]]);
    side([P(L, 0, -W), P(-L, 0, -W), P(-L, H, -W), P(L, H, -W)], K.CONT, [[0.95, 0], [7.05, 0], [7.05, H], [0.95, H]]);
    side([P(L, 0, W), P(L, 0, -W), P(L, H, -W), P(L, H, W)], K.END, [[0.78, 0], [3.22, 0], [3.22, H], [0.78, H]]);
    side([P(-L, 0, -W), P(-L, 0, W), P(-L, H, W), P(-L, H, -W)], K.END, [[0.78, 0], [3.22, 0], [3.22, H], [0.78, H]]);
    side([P(-L, H, W), P(L, H, W), P(L, H, -W), P(-L, H, -W)], K.CONT, [[0.95, -3], [7.05, -3], [7.05, -0.6], [0.95, -0.6]]);
    const bar = (a, b, t = 0.07) => { const o = (q, s) => q + s * t; const [x0, y0, z0] = a; const [x1, y1, z1] = b; const c = [[Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)]]; const [p, q] = [c[0].map((w) => o(w, -1)), c[1].map((w) => o(w, 1))]; const f = (...w) => m.face(w.map((e) => P(...e)), K.FRAME, w.map(() => [tag * 10 + 5, 1])); f([p[0], p[1], q[2]], [q[0], p[1], q[2]], [q[0], q[1], q[2]], [p[0], q[1], q[2]]); f([q[0], p[1], p[2]], [p[0], p[1], p[2]], [p[0], q[1], p[2]], [q[0], q[1], p[2]]); f([p[0], q[1], q[2]], [q[0], q[1], q[2]], [q[0], q[1], p[2]], [p[0], q[1], p[2]]); f([q[0], p[1], q[2]], [q[0], p[1], p[2]], [q[0], q[1], p[2]], [q[0], q[1], q[2]]); f([p[0], p[1], p[2]], [p[0], p[1], q[2]], [p[0], q[1], q[2]], [p[0], q[1], p[2]]); };
    for (const s of [1, -1]) { bar([-L, 0.07, s * W], [L, 0.07, s * W]); bar([-L, H - 0.06, s * W], [L, H - 0.06, s * W], 0.06); for (const e of [1, -1]) bar([e * L, 0, s * W], [e * L, H, s * W], 0.075); }
    if (n % 2) yield;
  }
  yield;
  // The lamps, on poles; the crane behind, its beam over all of it; wires.
  for (const [x, y, z] of LAMPS) {
    m.tube([[x, 0, z], [x, y, z]], 0.09, K.DARK, 7);
    m.block([x - 0.5, y, z - 0.22], [x + 0.5, y + 0.3, z + 0.22], K.DARK);
    m.quad([[x - 0.44, y - 0.005, z - 0.17], [x + 0.44, y - 0.005, z - 0.17], [x + 0.44, y - 0.005, z + 0.17], [x - 0.44, y - 0.005, z + 0.17]], K.LAMP);
  }
  for (const x of [-15, 15]) for (const z of [-19, -13]) m.tube([[x, 0, z], [x * 0.94, 15, z]], 0.4, K.DARK, 6);
  m.block([-24, 14.6, -17.4], [26, 16.4, -14.6], K.DARK, { sides: "yzZ" });
  for (let i = 0; i < 12; i++) m.tube([[-22 + i * 4, 14.7, -14.5], [-20 + i * 4, 16.3, -14.5], [-18 + i * 4, 14.7, -14.5]], 0.12, K.FRAME, 4);
  for (const [x, z] of [[-3, -16], [-1, -16]]) m.tube([[x, 14.6, z], [x, 10.6, z]], 0.05, K.DARK, 4);
  m.block([-5.2, 10.1, -17.2], [0.9, 10.6, -14.8], K.DARK);
  for (const x of [-14.2, 13.9]) m.block([x - 0.05, 6, -12.9], [x + 0.05, 12.5, -12.8], K.TUBE, { lined: false });
  for (const [a, b, h] of [[-26, 26, 12.5], [-26, 26, 13.4], [-24, 28, 11.6]]) m.tube(Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [a + (b - a) * u, h - 2.6 * Math.sin(u * Math.PI), 4 - 9 * u + (h - 12) * 2]; }), 0.025, K.DARK, 4);
  yield;
  // The fence behind them, and its gate, open.
  for (const s of [-1, 1]) { m.quad([[s * 1.8, 0, 8.4], [s * 14, 0, 8.4], [s * 14, 2.7, 8.4], [s * 1.8, 2.7, 8.4]], K.FENCE); for (let i = 0; i < 6; i++) m.tube([[s * (1.8 + i * 2.4), 0, 8.4], [s * (1.8 + i * 2.4), 2.85, 8.4]], 0.04, K.FRAME, 6); m.quad([[s * 1.8, 0.05, 8.4], [s * 2.5, 0.05, 10.6], [s * 2.5, 2.6, 10.6], [s * 1.8, 2.6, 8.4]], K.FENCE); }
  // His barrel; and up there, where he lives: a mattress, a sheet on two poles,
  // bags, bottles, a chair with three legs.
  const [bx, bz] = BARREL;
  m.tube([[bx, 0, bz, 0.29], [bx, 0.28, bz, 0.29], [bx, 0.3, bz, 0.305], [bx, 0.32, bz, 0.29], [bx, 0.58, bz, 0.29], [bx, 0.6, bz, 0.305], [bx, 0.62, bz, 0.29], [bx, 0.88, bz, 0.29]], 0.29, K.RUST, 18);
  m.tube([[bx, 0.86, bz, 0.26], [bx, 0.885, bz, 0.26]], 0.26, K.DARK, 18);
  const [, top, pz] = PERCH.at;
  m.block([-2.3, top, pz - 1.3], [-0.5, top + 0.16, pz - 0.4], K.CLOTH);
  m.ball([-2.0, top + 0.22, pz - 0.86], [0.24, 0.1, 0.34], K.CLOTH, 10, 6);
  for (const [x, z] of [[-2.5, -1.45], [-2.5, 0.2], [-0.2, -1.45]]) m.tube([[x, top, pz + z], [x, top + 1.6, pz + z]], 0.025, K.FRAME, 5);
  m.quad([[-2.6, top + 1.35, pz + 0.25], [-0.1, top + 1.2, pz + 0.1], [-0.15, top + 1.65, pz - 1.5], [-2.55, top + 1.62, pz - 1.5]], K.CLOTH);
  for (const [x, z, r] of [[2.3, -0.9, 0.3], [2.75, -0.5, 0.24], [2.5, -0.3, 0.17]]) m.ball([x, top + r * 0.8, pz + z], [r, r * 0.9, r * 0.9], K.DARK, 9, 6);
  for (let i = 0; i < 9; i++) { const [x, z, y] = i < 5 ? [1.5 + 0.17 * i, pz + 0.55 - 0.3 * roll(i), top] : [-1.7 + i * 0.35, -3.3 + roll(i) * 0.5, 0]; m.tube([[x, y, z, 0.034], [x, y + 0.17, z, 0.034], [x, y + 0.21, z, 0.013], [x, y + 0.28, z, 0.013]], 0.03, K.BOTTLE, 7); }
  // A pallet, tyres, a spool: a yard.
  for (let i = 0; i < 4; i++) m.block([-7.6, 0.02 + i * 0.13, -2.6], [-6.4, 0.1 + i * 0.13, -1.4], K.RUST);
  for (let i = 0; i < 3; i++) m.tube([[6.9 + 0.05 * i, 0.02 + i * 0.22, 2.2, 0.34], [6.9 + 0.05 * i, 0.08 + i * 0.22, 2.2, 0.42], [6.9 + 0.05 * i, 0.17 + i * 0.22, 2.2, 0.42], [6.9 + 0.05 * i, 0.22 + i * 0.22, 2.2, 0.34]], 0.4, K.DARK, 16);
  yield;

  // ---- after: his hands, gold, half again as big as hands are; the visor; the
  // crest; and all of it that is still in the air.
  const [fx, fz] = FELL;
  const hand = (x, z, yaw, open) => {
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    const p = (a, b, d, r) => [x + a * c - d * s, b, z + a * s + d * c, r];
    m.tube([p(0, 0.075, 0.2, 0.052), p(0, 0.07, 0.1, 0.058)], 0.055, K.DARK, 10);
    m.tube([p(0, 0.075, 0.1, 0.062), p(0, 0.08, 0.02, 0.082), p(0, 0.075, -0.07, 0.088), p(0, 0.06, -0.12, 0.07)], 0.08, K.GOLD, 10);
    for (let i = 0; i < 4; i++) { const a = (i - 1.5) * 0.045; const w = (i - 1.5) * 0.16; const l = 0.9 + 0.12 * (i === 1 || i === 2); m.tube([p(a, 0.08, -0.1, 0.024), p(a + w * 0.07, 0.1 - open * 0.03, -0.1 - 0.085 * l, 0.024), p(a + w * 0.12, 0.09 - open * 0.05, -0.1 - 0.15 * l, 0.022), p(a + w * 0.15, 0.03, -0.1 - (0.15 + 0.045 * open) * l, 0.018)], 0.022, K.GOLD, 7); }
    m.tube([p(0.07, 0.07, 0.0, 0.026), p(0.13, 0.06, -0.06, 0.025), p(0.15, 0.03, -0.12, 0.018)], 0.024, K.GOLD, 7);
  };
  hand(fx - 0.34, fz - 0.5, 0.5, 1);
  hand(fx + 0.42, fz - 0.34, -0.9, 0.2);
  m.tube(Array.from({ length: 12 }, (_, i) => { const a = -2.2 + (i / 11) * 4.4; return [fx + 0.05 + 0.12 * Math.sin(a), 0.045 + 0.02 * Math.cos(a), fz - 0.75 + 0.13 * Math.cos(a)]; }), 0.036, K.VISOR, 7);
  for (let i = 0; i < 5; i++) m.tube([[fx - 0.1 + i * 0.05, 0.03, fz - 0.05, 0.03], [fx - 0.16 + i * 0.09, 0.05, fz + 0.12, 0.024], [fx - 0.2 + i * 0.12, 0.02, fz + 0.3 + 0.03 * (i % 2), 0.003]], 0.03, K.CREST, 6);
  m.quad([[fx - 1.2, 0.014, fz + 0.8], [fx + 1.2, 0.014, fz + 0.8], [fx + 1.2, 0.014, fz - 1.4], [fx - 1.2, 0.014, fz - 1.4]], K.BLOOD, [[-1, -1], [1, -1], [1, 1], [-1, 1]]);
  yield;
  for (let i = 0; i < 90; i++) {
    if (i === 45) yield;
    const [a, b, d] = [roll(i) * 6.28, (roll(i + 100) - 0.42) * 2.2, 0.12 + 1.5 * roll(i + 200) ** 1.3];
    const r = 0.008 + 0.034 * roll(i + 300) ** 2.2;
    const c = [fx + Math.cos(a) * d * Math.cos(b), 1.86 + Math.sin(b) * d * 0.62, fz + 0.15 + Math.sin(a) * d * Math.cos(b)];
    if (c[1] < 0.12) continue;
    m.ball(c, [r, r * (0.8 + 0.6 * roll(i + 400)), r], i % 11 === 4 ? K.GOLD : K.DROP, 7, 5);
  }
  return m.done();
}
