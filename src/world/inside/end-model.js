// src/world/inside/end-model.js: a pump hall under Santo Domingo where Maine's
// crew had Tanaka: a tub of gel with cables in it, a chair with its straps cut, a
// sofa, a loudspeaker; and in the middle every round and every can of it they had,
// heaped as high as a man, for Dorio to lie on. And the road: desert, eight lanes
// of it to the horizon, and a heap of driftwood where the other one is.
import * as THREE from "three";
import { build } from "./kit.js";
import { CHAIR_, GRILLE, HALL_, PYRE, RED_AT, ROAD_Z, TUB, WAY } from "./end-places.js";

export const KINDS = ["WALL", "FLOOR", "CEIL", "PIPE", "CAN", "CAP", "STUD", "GRILLE", "TUBE", "TUB", "GEL", "DARK", "SOFA", "FLUFF", "SPEAKER", "RED", "DOOR", "SHELL", "PEN", "SKY", "SAND", "WOOD", "SHEET"];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const roll = (i) => { const s = Math.sin(i * 83.1 + 7.7) * 43758.5453; return s - Math.floor(s); };

export function* endModel(at) {
  const m = build(at);
  const { x: X, z0: Z0, z1: Z1, tall: H } = HALL_;
  const { x: W, z1: E, tall: T } = WAY;
  const flat = (y, x0, x1, z0, z1, k, up = true) => m.quad(up ? [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]] : [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], k);
  const east = (x, y0, y1, z0, z1, k = K.WALL) => m.quad([[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], k); // (seen from its west)
  const west = (x, y0, y1, z0, z1, k = K.WALL) => m.quad([[x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]], k);
  const south = (z, x0, x1, y0, y1, k = K.WALL) => m.quad([[x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z]], k);
  flat(0, -X, X, Z0, Z1, K.FLOOR);
  flat(H, -X, X, Z0, Z1, K.CEIL, false);
  m.quad([[-X, 0, Z0], [X, 0, Z0], [X, H, Z0], [-X, H, Z0]], K.WALL);
  east(X, 0, H, Z0, Z1);
  west(-X, 0, H, Z0, Z1);
  south(Z1, -X, -W, 0, H);
  south(Z1, W, X, 0, H);
  south(Z1, -W, W, T, H);
  // The passage, and the steps up at the end of it to a door that is not there.
  flat(0, -W, W, Z1, E, K.FLOOR);
  flat(T, -W, W, Z1, E, K.CEIL, false);
  east(W, 0, T, Z1, E);
  west(-W, 0, T, Z1, E);
  for (let i = 0; i < 5; i++) m.block([-W, 0, E + i * 0.32], [W, 0.17 * (i + 1), E + 0.32 + i * 0.32], K.PIPE, { sides: "zY" });
  m.quad([[W, 0.8, E + 1.7], [-W, 0.8, E + 1.7], [-W, T + 0.6, E + 1.7], [W, T + 0.6, E + 1.7]], K.DOOR, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  for (const s of [-1, 1]) (s > 0 ? east : west)(s * W, 0, T + 0.6, E, E + 1.7);
  flat(T + 0.6, -W, W, E, E + 1.7, K.CEIL, false);
  yield;
  // Frames down the passage, pipes, a tube every few metres that may be on.
  for (let i = 0; i < 6; i++) {
    const z = Z1 + 0.2 + i * 3.6;
    for (const s of [-1, 1]) m.block([s > 0 ? W - 0.16 : -W, 0, z], [s > 0 ? W : -W + 0.16, T, z + 0.26], K.PIPE, { sides: "xXzZ" });
    m.block([-W, T - 0.2, z], [W, T, z + 0.26], K.PIPE, { sides: "yzZ" });
    m.block([-0.7, T - 0.07, z + 1.7], [0.7, T - 0.03, z + 1.82], K.TUBE, { lined: false });
  }
  for (const [x, y, r] of [[-1.16, 2.5, 0.09], [-1.2, 2.24, 0.06], [1.2, 2.55, 0.07]]) m.tube([[x, y, Z1], [x, y, E]], r, K.PIPE, 8);
  for (const [x, y, r] of [[-4.6, 5.6, 0.24], [-3.7, 5.9, 0.12], [3.2, 5.7, 0.3], [4.4, 5.9, 0.14]]) { m.tube([[x, y, Z0], [x, y, Z1]], r, K.PIPE, 10); for (let z = -6.6; z < 5; z += 2.7) m.tube([[x, y, z, r + 0.04], [x, y, z + 0.14, r + 0.04]], r, K.PIPE, 10); }
  for (const [x, z] of [[-6.1, -7.4], [6.1, -7.4], [-6.1, -1.5], [6.1, -1.5], [-6.1, 4.4], [6.1, 4.4]]) m.block([x - 0.4, 0, z - 0.4], [x + 0.4, H, z + 0.4], K.PIPE, { sides: "xXzZ" });
  yield;
  // The grille over the heap: slats, and what is behind them.
  const [gx, gy, gz] = GRILLE;
  m.block([gx - 1.5, gy, gz - 0.7], [gx + 1.5, gy + 0.2, gz + 0.7], K.PIPE, { sides: "xXzZ" });
  for (let i = 0; i < 9; i++) m.block([gx - 1.4 + i * 0.32, gy - 0.02, gz - 0.62], [gx - 1.18 + i * 0.32, gy + 0.02, gz + 0.62], K.GRILLE, { lined: false, sides: "y" });
  // The lamp by the way in: a cage, red.
  const [rx, ry, rz] = RED_AT;
  m.block([rx - 0.3, ry - 0.3, rz - 0.14], [rx - 0.06, ry + 0.3, rz + 0.14], K.PIPE);
  m.ball([rx, ry, rz], [0.12, 0.19, 0.12], K.RED, 10, 7);
  yield;

  // ---- the heap. A canister: a long box, both its ends shod, a stud on each.
  const v = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const M = new THREE.Matrix4();
  const one = new THREE.Vector3(1, 1, 1);
  const place = (x, y, z, a, b, c) => M.compose(v.set(x, y, z), q.setFromEuler(e.set(a, b, c, "YXZ")), one);
  const P = (x, y, z) => { v.set(x, y, z).applyMatrix4(M); return [v.x, v.y, v.z]; };
  const brick = ([x0, y0, z0], [x1, y1, z1], k) => {
    const [cx, cy, cz] = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    const f = (pts, u) => m.face(pts.map((p) => P(...p)), k, pts.map((p) => u(p)));
    const [xy, zy, xz] = [(p) => [p[0] - cx, p[1] - cy], (p) => [p[2] - cz, p[1] - cy], (p) => [p[0] - cx, p[2] - cz]];
    f([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], xy);
    f([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], xy);
    f([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], zy);
    f([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], zy);
    f([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], xz);
    f([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], xz);
  };
  const canister = (long = 0.62) => {
    const [h, w] = [0.13, 0.095];
    brick([-long / 2, -h, -w], [long / 2, h, w], K.CAN);
    for (const s of [-1, 1]) { brick([s > 0 ? long / 2 - 0.02 : -long / 2 - 0.1, -h - 0.018, -w - 0.018], [s > 0 ? long / 2 + 0.1 : -long / 2 + 0.02, h + 0.018, w + 0.018], K.CAP); }
    m.ball(P(long / 2 + 0.12, 0.06, 0), [0.035, 0.035, 0.035], K.STUD, 6, 4);
  };
  const [px, pz] = PYRE.at;
  // Rings of them stood on end and leant in, each ring shorter and higher; and a
  // bed of them on the top, laid flat.
  let n = 0;
  for (const [r, y, count, lean] of [[2.05, 0.28, 23, 0.55], [1.7, 0.62, 21, 0.6], [1.32, 0.96, 17, 0.7], [0.92, 1.26, 12, 0.85]]) for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.2 * roll(n) + y;
    const d = r * (0.94 + 0.14 * roll(n + 50));
    place(px + Math.cos(a) * d * 1.12, y + 0.12 * (roll(n + 9) - 0.4), pz + Math.sin(a) * d * 0.94, 0, -a, Math.PI / 2 + lean * (0.55 + 0.75 * roll(n + 70)) + (roll(n + 30) > 0.8 ? 1.1 : 0));
    canister(0.5 + 0.24 * roll(n + 20));
    if (++n % 9 === 0) yield;
  }
  for (let i = 0; i < 12; i++) { place(px + (roll(i + 3) - 0.5) * 1.7, 1.38 + 0.1 * roll(i + 13), pz + (i % 4 - 1.5) * 0.24, 0.1 * (roll(i) - 0.5), 0.35 * (roll(i + 33) - 0.5), 0.16 * (roll(i + 43) - 0.5)); canister(0.66); }
  yield;
  for (let i = 0; i < 15; i++) { const a = roll(i + 200) * 6.28; const d = 2.6 + 1.5 * roll(i + 230); const [x, z] = [px + Math.cos(a) * d * 1.1, pz + Math.sin(a) * d]; if (z < Z0 + 0.4 || x < -5.8) continue; place(x, 0.13, z, 0, roll(i + 260) * 6, 0); canister(0.6); }
  yield;

  // ---- what they had down here: the tub, Tanaka's chair, a sofa, the speaker
  const [tx, tz] = TUB.at;
  m.block([tx - 0.5, 0.14, tz - 0.95], [tx + 0.5, 0.66, tz + 0.95], K.TUB, { sides: "xXzZ" });
  m.block([tx - 0.56, 0.62, tz - 1.01], [tx + 0.56, 0.7, tz - 0.84], K.TUB);
  m.block([tx - 0.56, 0.62, tz + 0.84], [tx + 0.56, 0.7, tz + 1.01], K.TUB);
  for (const s of [-1, 1]) m.block([tx + (s > 0 ? 0.4 : -0.56), 0.62, tz - 0.86], [tx + (s > 0 ? 0.56 : -0.4), 0.7, tz + 0.86], K.TUB);
  flat(0.56, tx - 0.42, tx + 0.42, tz - 0.85, tz + 0.85, K.GEL);
  for (let i = 0; i < 26; i++) { const [x, z, r] = [tx + (roll(i + 60) - 0.5) * 0.74, tz + (roll(i + 90) - 0.5) * 1.56, 0.04 + 0.05 * roll(i + 120)]; place(x, 0.58, z, roll(i) * 3, roll(i + 5) * 3, 0); const c = [P(-r, 0, -r * 0.7), P(r, 0, -r * 0.7), P(r * 0.7, 0, r), P(-r * 0.7, 0, r)]; const top = P(0, r * 1.5, 0); for (let j = 0; j < 4; j++) m.face([c[j], c[(j + 1) % 4], top], K.GEL, [[9, 0], [9, 1], [9.5, 1]]); }
  for (let i = 0; i < 5; i++) m.tube([[tx - 0.3 + i * 0.12, 0.6, tz - 0.7], [tx - 0.4 + i * 0.1, 1.0, tz - 1.1], [tx - 0.9, 0.7 + i * 0.1, tz - 1.5], [tx - 1.2, 0.05, tz - 1.2 + i * 0.1], [tx - 1.9, 0.04, tz + 0.2 + i * 0.12]], 0.018, K.DARK, 5);
  const [cx, cz] = CHAIR_;
  place(cx, 0.24, cz, 0, 0.7, Math.PI / 2);
  brick([-0.24, -0.03, -0.24], [0.24, 0.03, 0.24], K.PIPE);
  brick([-0.24, 0.0, -0.27], [0.24, 0.62, -0.23], K.PIPE);
  for (const [a, b] of [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]) brick([a - 0.02, -0.46, b - 0.02], [a + 0.02, 0, b + 0.02], K.PIPE);
  for (let i = 0; i < 4; i++) m.tube(Array.from({ length: 6 }, (_, j) => [cx - 0.5 + i * 0.22 + 0.12 * Math.sin(j * 1.3 + i), 0.02, cz + 0.5 + j * 0.1]), 0.014, K.DARK, 4);
  yield;
  m.block([-6.0, 0, 2.7], [-5.1, 0.42, 4.6], K.SOFA, { sides: "XYzZ" });
  m.block([-6.3, 0, 2.6], [-5.75, 0.95, 4.7], K.SOFA, { sides: "XYzZ" });
  for (const [z, r] of [[3.1, 0.14], [3.9, 0.2], [4.35, 0.12]]) m.ball([-5.6, 0.48, z], [r, r * 0.5, r], K.FLUFF, 8, 5);
  m.block([-6.3, 1.5, 3.3], [-5.7, 2.5, 4.0], K.SPEAKER, { sides: "XyYzZ" });
  m.tube([[-5.7, 2.0, 3.65, 0.25], [-5.66, 2.0, 3.65, 0.27]], 0.25, K.DARK, 14);
  m.tube([[-5.67, 2.0, 3.65, 0.19], [-5.7, 2.0, 3.65, 0.05]], 0.2, K.SPEAKER, 14);
  // Empties, everywhere; and the pens she had been giving him, all of them used.
  for (let i = 0; i < 120; i++) { const u = roll(i + 400); const [x, z] = i < 60 ? [(roll(i + 500) - 0.5) * 9, -1.5 + 6 * u] : [(roll(i + 500) - 0.5) * 2.2, 5 + 19 * u]; const a = roll(i + 600) * 6; m.tube([[x, 0.016, z], [x + 0.05 * Math.cos(a), 0.016, z + 0.05 * Math.sin(a)]], 0.012, K.SHELL, 5); }
  for (let i = 0; i < 14; i++) { const [x, z, a] = [1.0 + roll(i + 700) * 1.9, -2.3 + roll(i + 720) * 1.9, roll(i + 740) * 6]; m.tube([[x, 0.024, z], [x + 0.13 * Math.cos(a), 0.024, z + 0.13 * Math.sin(a)]], 0.02, K.PEN, 6); m.tube([[x + 0.13 * Math.cos(a), 0.024, z + 0.13 * Math.sin(a)], [x + 0.19 * Math.cos(a), 0.024, z + 0.19 * Math.sin(a)]], 0.006, K.SHELL, 4); }
  yield;

  // ---- the road
  const D = ROAD_Z;
  m.ball([0, 0, D], [230, 230, 230], K.SKY, 30, 16);
  m.quad([[-225, 0, D + 225], [225, 0, D + 225], [225, 0, D - 225], [-225, 0, D - 225]], K.SAND, [[-225, 225], [225, 225], [225, -225], [-225, -225]]);
  // Driftwood, stood on end and leant in: planks, and branches out of it.
  for (let i = 0; i < 96; i++) {
    const ring = i % 4;
    const a = roll(i + 800) * 6.283;
    const d = [2.1, 1.65, 1.2, 0.75][ring] * (0.9 + 0.2 * roll(i + 830));
    const long = [1.5, 1.9, 2.2, 2.2][ring] * (0.75 + 0.4 * roll(i + 860));
    place(px + Math.cos(a) * d * 1.12, long * 0.36, D + pz + Math.sin(a) * d * 0.94, 0.3 * (roll(i + 990) - 0.5), -a + 0.6 * (roll(i + 890) - 0.5), 0.34 + 0.3 * roll(i + 920));
    const w = 0.045 + 0.05 * roll(i + 950);
    brick([-w, -long / 2, -w * 0.6], [w, long / 2, w * 0.6], K.WOOD);
    if (i % 24 === 23) yield;
  }
  for (let i = 0; i < 16; i++) { place(px + (roll(i + 3) - 0.5) * 1.5, 1.4 + 0.12 * roll(i + 13), D + pz + (i % 4 - 1.5) * 0.22, 0, 0.5 * (roll(i + 33) - 0.5), 0.12 * (roll(i + 43) - 0.5)); brick([-0.95, -0.05, -0.06], [0.95, 0.05, 0.06], K.WOOD); }
  for (let i = 0; i < 9; i++) { const a = 2.2 + i * 0.36; const b = [px + Math.cos(a) * 1.9, 0.5, D + pz + Math.sin(a) * 1.6]; const o = [Math.cos(a) * 0.9, Math.sin(a) * 0.7]; m.tube([[...b, 0.05], [b[0] + o[0] * 0.5, 1.4, b[2] + o[1] * 0.4, 0.035], [b[0] + o[0], 2.1 + 0.4 * roll(i), b[2] + o[1], 0.008]], 0.04, K.WOOD, 5); m.tube([[b[0] + o[0] * 0.5, 1.4, b[2] + o[1] * 0.4, 0.028], [b[0] + o[0] * 1.3, 1.7, b[2] + o[1] * 0.2, 0.006]], 0.03, K.WOOD, 4); }
  for (let i = 0; i < 60; i++) { const [x, z, r, a] = [(roll(i + 40) - 0.45) * 26, D + (roll(i + 140) - 0.6) * 30, 0.08 + 0.16 * roll(i + 240), roll(i + 340) * 6]; if (i % 3) { const c = [Math.cos(a) * r, Math.sin(a) * r]; const y = i % 7 === 0 ? 0.5 + roll(i) : 0.03; m.quad([[x - c[0] - c[1], y, z - c[1] + c[0]], [x + c[0] - c[1], y + 0.04, z + c[1] + c[0]], [x + c[0] + c[1], y, z + c[1] - c[0]], [x - c[0] + c[1], y + 0.05, z - c[1] - c[0]]], K.SHEET); } else { place(x, 0.05, z, 0, a, 0); brick([-r * 3, -0.045, -0.05], [r * 3, 0.045, 0.05], K.WOOD); } }
  return m.done();
}
