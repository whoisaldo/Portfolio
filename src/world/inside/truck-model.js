// src/world/inside/truck-model.js: the inside of Arasaka's truck: a tube of eight
// sides, a line of blue light down every corner of it, screens that are all red
// and all of them about the same thing; and at the far end of it a round cell with
// the Cyberskeleton in it, hung on its cables, charging.
import { build } from "./kit.js";
import { CELL, CRADLE, RIBS, ROUND_, TUBE } from "./skeleton-places.js";

export const KINDS = ["WALL", "FLOOR", "RIB", "STRIP", "SCREEN", "FRAME", "CELL", "CABLE", "BACK", "CLAMP", "OUT", "CRATE"];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const roll = (i) => { const s = Math.sin(i * 37.7 + 4.4) * 43758.5453; return s - Math.floor(s); };

export function* truckModel(at) {
  const m = build(at);
  const { z0, z1 } = TUBE;
  const n = ROUND_.length;
  // Its eight sides, bay by bay.
  for (let i = 0; i < n; i++) {
    const [a, b] = [ROUND_[i], ROUND_[(i + 1) % n]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    m.quad([[a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1]].reverse(), i === n - 1 ? K.FLOOR : K.WALL, [[i * 10, z1], [i * 10, z0], [i * 10 + long, z0], [i * 10 + long, z1]].reverse());
    // The light, along each corner but the two on the floor: a little in.
    const [cx, cy] = [a[0] * 0.975, 2.2 + (a[1] - 2.2) * 0.965];
    const w = 0.045;
    m.block([cx - w, cy - w, z0], [cx + w, cy + w, z1], K.STRIP, { lined: false, sides: "xXyY" });
  }
  yield;
  for (const z of RIBS) {
    for (let i = 0; i < n; i++) {
      const [a, b] = [ROUND_[i], ROUND_[(i + 1) % n]];
      const inn = ([x, y]) => [x * 0.89, i === n - 1 ? 0.05 : 2.2 + (y - 2.2) * 0.89];
      const [c, d] = i === n - 1 ? [[a[0], 0.05], [b[0], 0.05]] : [inn(a), inn(b)];
      if (i === n - 1) { m.block([b[0], 0, z - 0.22], [a[0], 0.045, z + 0.22], K.RIB, { sides: "YzZ" }); continue; }
      m.face([[c[0], c[1], z + 0.22], [c[0], c[1], z - 0.22], [d[0], d[1], z - 0.22], [d[0], d[1], z + 0.22]].reverse(), K.RIB);
      for (const s of [1, -1]) { const f = [[a[0], a[1], z + s * 0.22], [c[0], c[1], z + s * 0.22], [d[0], d[1], z + s * 0.22], [b[0], b[1], z + s * 0.22]]; m.face(s > 0 ? f.reverse() : f, K.RIB); }
    }
  }
  yield;
  // Screens: on the slopes of it and the walls, no two hung alike.
  let id = 0;
  const screen = (side, z, w, h, up, tilt = 0) => {
    const [a, b] = [ROUND_[side], ROUND_[(side + 1) % n]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const [nx, ny] = [-uy, ux]; // in
    const P = (u, v, o) => [a[0] + ux * (up + v) + nx * (o + tilt * v), a[1] + uy * (up + v) + ny * (o + tilt * v), z + u];
    const f = (o, k, e, t) => m[t ? "quad" : "face"]([P(w / 2 + e, -h / 2 - e, o), P(-w / 2 - e, -h / 2 - e, o), P(-w / 2 - e, h / 2 + e, o), P(w / 2 + e, h / 2 + e, o)].reverse(), k, t && [...t].reverse());
    for (const [p, r] of [[[w / 2 + 0.05, -h / 2 - 0.05], [w / 2 + 0.05, h / 2 + 0.05]], [[-w / 2 - 0.05, h / 2 + 0.05], [-w / 2 - 0.05, -h / 2 - 0.05]], [[w / 2 + 0.05, h / 2 + 0.05], [-w / 2 - 0.05, h / 2 + 0.05]], [[-w / 2 - 0.05, -h / 2 - 0.05], [w / 2 + 0.05, -h / 2 - 0.05]]]) m.face([P(...p, 0.01), P(...p, 0.1), P(...r, 0.1), P(...r, 0.01)], K.FRAME);
    f(0.1, K.FRAME, 0.05);
    const i = id++ * 4;
    f(0.106, K.SCREEN, 0, [[i, 0], [i + 1, 0], [i + 1, 1], [i, 1]]);
  };
  for (const side of [1, 5]) for (const [z, w, h, up] of [[-1.3, 1.5, 0.95, 1.15], [-4.8, 1.1, 1.3, 1.1], [-5.95, 0.7, 0.9, 1.2], [-8.4, 1.7, 0.8, 1.45], [-8.4, 1.7, 0.6, 0.55], [-12, 1.2, 1.3, 1.1]]) screen(side, z, w, h, up);
  for (const side of [2, 4]) for (const [z, w, h] of [[-1.2, 0.9, 0.8], [-4.7, 1.5, 0.9], [-8.6, 0.8, 1.0], [-11.9, 1.6, 0.8]]) screen(side, z, w, h, 0.8, 0.12);
  for (const side of [0, 6]) for (const z of [-2.0, -4.9, -8.3, -12.1]) screen(side, z, 1.3, 0.62, 0.65);
  yield;
  // ---- the cell
  const { r, z: cz, tall } = CELL;
  const N = 20;
  for (let i = 0; i < N; i++) {
    const [a, b] = [(i / N) * Math.PI * 2, ((i + 1) / N) * Math.PI * 2];
    const at_ = (t, y) => [Math.sin(t) * r, y, cz + Math.cos(t) * r];
    const mid = (a + b) / 2;
    // (Open where the tube comes in.)
    const open = Math.cos(mid) > 0.79;
    const y0 = open ? 4.4 : 0;
    m.quad([at_(b, y0), at_(a, y0), at_(a, tall), at_(b, tall)], K.CELL, [[b * r, y0], [a * r, y0], [a * r, tall], [b * r, tall]]);
    m.quad([[0, 0.002, cz], at_(a, 0.002), at_(b, 0.002), [0, 0.002, cz]], K.CELL, [[60, 60], [60 + Math.sin(a) * r, 60 + Math.cos(a) * r], [60 + Math.sin(b) * r, 60 + Math.cos(b) * r], [60, 60]]);
    m.quad([[0, tall, cz], at_(b, tall), at_(a, tall), [0, tall, cz]], K.CELL, [[90, 90], [90 + Math.sin(b) * r, 90 + Math.cos(b) * r], [90 + Math.sin(a) * r, 90 + Math.cos(a) * r], [90, 90]]);
  }
  // Where the tube ends in it.
  for (const s of [1, -1]) m.block([s > 0 ? 1.75 : -2.75, 0, z0 - 0.3], [s > 0 ? 2.75 : -1.75, 4.6, z0], K.RIB, { sides: "xXzZ" });
  yield;
  // What is behind it, white; what holds it; the cables, to the wall and round.
  const [, y0, sz] = CRADLE.at;
  const back = [[0.75, 0.1], [1.35, 0.75], [1.35, 3.1], [0.9, 3.9], [-0.9, 3.9], [-1.35, 3.1], [-1.35, 0.75], [-0.75, 0.1]];
  m.face(back.map(([x, y]) => [x, y, sz - 0.95]), K.BACK);
  m.block([-2.6, 0, sz - 1.0], [2.6, y0, sz + 0.9], K.CLAMP);
  for (const s of [1, -1]) {
    m.block([s * 2.75 - 0.22, 0, sz - 1.2], [s * 2.75 + 0.22, 3.4, sz - 0.6], K.CLAMP);
    m.block([s > 0 ? 2.2 : -2.75, 3.0, sz - 1.1], [s > 0 ? 2.75 : -2.2, 3.35, sz - 0.6], K.CLAMP);
    for (let i = 0; i < 6; i++) {
      const [y, a] = [1.0 + i * 0.6, s * (1.05 + i * 0.16)];
      const w = [Math.sin(a) * r * 0.99, y + 0.7 + 0.5 * roll(i), cz + Math.cos(a) * r * 0.99];
      m.tube([w, [w[0] * 0.86, w[1] - 0.35, w[2] * 0.6 + sz * 0.4], [s * 2.7, y - 0.35, sz + 0.2 - i * 0.07], [s * 2.32, y - 0.1, sz - 0.1]], 0.055, K.CABLE, 8);
    }
  }
  for (let i = 0; i < 5; i++) m.tube([[-0.8 + i * 0.4, tall, sz - 0.6], [-0.7 + i * 0.35, tall - 0.8, sz - 0.4], [-0.3 + i * 0.15, 3.9, sz - 0.45], [-0.16 + i * 0.08, 3.1, sz - 0.4]], 0.05, K.CABLE, 8);
  yield;
  // The way in: what was a door, and the evening outside.
  m.quad([[2.6, 0, z1], [-2.6, 0, z1], [-2.6, 4.4, z1], [2.6, 4.4, z1]], K.OUT, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  for (const [x, y, z, w, h, d] of [[-1.35, 0, -1.6, 0.8, 0.5, 1.1], [1.4, 0, -8.2, 0.7, 0.42, 0.9], [-1.3, 0, -11.6, 0.8, 0.5, 0.8]]) m.block([x - w / 2, y, z - d / 2], [x + w / 2, y + h, z + d / 2], K.CRATE);
  return m.done();
}
