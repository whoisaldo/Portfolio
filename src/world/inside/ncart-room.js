// src/world/inside/ncart-room.js: the inside of an NCART carriage: orange outside
// and worn blue within, a bench under every window, doors in pairs, poles and
// straps, boards over all of it, and the city going by.
//
// Told from its middle (plans.js NCART): x across it, z along it.
import { CUTS } from "./ncart-paint.js";
import { build } from "./kit.js";
import { cornersOf } from "./sheet.js";

export const KINDS = ["WALL", "FLOOR", "CEILING", "TRIM", "DARK", "METAL", "ORANGE", "SEAT", "VIEW", "PIC", "GLOW", "TUBE", "TAG", "STRAP", "RUBBER", "LITTER"];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const [W, L, H] = [1.6, 7.2, 2.36];
const DOORS = [-4.2, 0, 4.2];
const BENCHES = [[-6.95, -5.15], [-3.3, -0.85], [0.85, 3.3], [5.15, 6.95]];

/** A picture on a side wall (`s` 1 the right one, -1 the left) or an end. */
function side(m, name, s, [y, z], wide, k = K.PIC, out = 0.012) {
  const [, , w, h] = CUTS[name];
  const [a, b] = [wide / 2, (wide * h) / w / 2];
  const x = s * (W - out);
  m.quad(s < 0 ? [[x, y - b, z + a], [x, y - b, z - a], [x, y + b, z - a], [x, y + b, z + a]] : [[x, y - b, z - a], [x, y - b, z + a], [x, y + b, z + a], [x, y + b, z - a]], k, cornersOf(CUTS, name));
}

export function* ncartRoom(at) {
  const m = build(at);
  m.quad([[-W, 0, L], [W, 0, L], [W, 0, -L], [-W, 0, -L]], K.FLOOR);
  m.quad([[-W + 0.28, H, -L], [W - 0.28, H, -L], [W - 0.28, H, L], [-W + 0.28, H, L]], K.CEILING);
  for (const s of [-1, 1]) {
    const q = (y0, y1, z0, z1, k = K.WALL, x = s * W) => m.quad(s < 0 ? [[x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]] : [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], k);
    // The curve of the roof, where the boards are; and the wall under it.
    m.quad(s < 0 ? [[-W, 2.02, L], [-W, 2.02, -L], [-W + 0.28, H, -L], [-W + 0.28, H, L]] : [[W, 2.02, -L], [W, 2.02, L], [W - 0.28, H, L], [W - 0.28, H, -L]], K.TRIM);
    const cuts = [-L, ...DOORS.flatMap((z) => [z - 0.72, z + 0.72]), L];
    for (let i = 0; i < cuts.length; i += 2) {
      const [a, b] = [cuts[i], cuts[i + 1]];
      // Wall round a window: under it, over it, and its two ends.
      const [wa, wb] = [a + 0.22, b - 0.22];
      q(0, 0.95, a, b);
      q(1.86, 2.02, a, b);
      q(0.95, 1.86, a, wa);
      q(0.95, 1.86, wb, b);
      // The glass, set back; rubber round it; what is beyond.
      const x = s * (W + 0.05);
      m.quad(s < 0 ? [[x, 0.95, wb], [x, 0.95, wa], [x, 1.86, wa], [x, 1.86, wb]] : [[x, 0.95, wa], [x, 0.95, wb], [x, 1.86, wb], [x, 1.86, wa]], K.VIEW, s < 0 ? [[-wb, 0], [-wa, 0], [-wa, 1], [-wb, 1]] : [[wa, 0], [wb, 0], [wb, 1], [wa, 1]]);
      for (const [y0, y1, z0, z1] of [[0.92, 0.96, wa, wb], [1.85, 1.89, wa, wb], [0.92, 1.89, wa - 0.02, wa + 0.025], [0.92, 1.89, wb - 0.025, wb + 0.02]]) m.block([Math.min(s * W, s * (W - 0.02)), y0, z0], [Math.max(s * (W + 0.05), s * (W - 0.02)), y1, z1], K.RUBBER, { lined: false });
      const mid = (wa + wb) / 2;
      if (wb - wa > 1.6) m.block([s > 0 ? W - 0.01 : -W - 0.05, 0.95, mid - 0.025], [s > 0 ? W + 0.05 : -W + 0.01, 1.86, mid + 0.025], K.RUBBER, { lined: false });
    }
    yield;
    // The doors: two leaves each, a window in either, yellow where they meet.
    for (const z of DOORS) {
      for (const d of [-1, 1]) {
        const [a, b] = [z + (d < 0 ? -0.72 : 0.015), z + (d < 0 ? -0.015 : 0.72)];
        const x = s * (W + 0.03);
        const leaf = (y0, y1, z0, z1, k) => m.face(s < 0 ? [[x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]] : [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], k);
        leaf(0, 0.9, a, b, K.ORANGE);
        leaf(1.86, 2.02, a, b, K.ORANGE);
        leaf(0.9, 1.86, a, a + 0.12, K.ORANGE);
        leaf(0.9, 1.86, b - 0.12, b, K.ORANGE);
        const gx = s * (W + 0.07);
        m.quad(s < 0 ? [[gx, 0.9, b - 0.12], [gx, 0.9, a + 0.12], [gx, 1.86, a + 0.12], [gx, 1.86, b - 0.12]] : [[gx, 0.9, a + 0.12], [gx, 0.9, b - 0.12], [gx, 1.86, b - 0.12], [gx, 1.86, a + 0.12]], K.VIEW, s < 0 ? [[-b + 0.12, -0.05], [-a - 0.12, -0.05], [-a - 0.12, 1], [-b + 0.12, 1]] : [[a + 0.12, -0.05], [b - 0.12, -0.05], [b - 0.12, 1], [a + 0.12, 1]]);
      }
      m.block([s > 0 ? W - 0.02 : -W, 0, z - 0.78], [s > 0 ? W : -W + 0.02, 2.02, z - 0.72], K.METAL);
      m.block([s > 0 ? W - 0.02 : -W, 0, z + 0.72], [s > 0 ? W : -W + 0.02, 2.02, z + 0.78], K.METAL);
      m.block([s > 0 ? W - 0.03 : -W, 2.0, z - 0.78], [s > 0 ? W : -W + 0.03, 2.06, z + 0.78], K.METAL);
      side(m, "mind", s, [1.93, z], 1.0, K.PIC, -0.02);
      m.block([s > 0 ? W - 0.05 : -W, 2.09, z - 0.05], [s > 0 ? W - 0.02 : -W + 0.03, 2.14, z + 0.05], K.GLOW, { lined: false });
    }
    // The benches: a shell of plastic, seats let into it, a screen of glass by the door.
    for (const [a, b] of BENCHES) {
      const x0 = s * W;
      const X = (d) => x0 - s * d;
      const B = (d0, y0, z0, d1, y1, z1, k, o) => m.block([Math.min(X(d0), X(d1)), y0, z0], [Math.max(X(d0), X(d1)), y1, z1], k, o);
      B(0, 0.16, a, 0.42, 0.4, b, K.TRIM);
      B(0, 0.4, a, 0.54, 0.46, b, K.DARK);
      const n = Math.round((b - a) / 0.6);
      for (let i = 0; i < n; i++) {
        const [z0, z1] = [a + ((b - a) * i) / n + 0.02, a + ((b - a) * (i + 1)) / n - 0.02];
        B(0.06, 0.46, z0, 0.53, 0.5, z1, K.SEAT);
        m.face(s < 0 ? [[X(0.09), 0.5, z1], [X(0.09), 0.5, z0], [X(0.02), 0.93, z0], [X(0.02), 0.93, z1]].reverse().map((p) => p) : [[X(0.09), 0.5, z0], [X(0.09), 0.5, z1], [X(0.02), 0.93, z1], [X(0.02), 0.93, z0]].reverse(), K.SEAT);
      }
      for (const z of [a, b]) if (Math.abs(z) < 6) {
        B(0, 0.3, z - 0.015, 0.5, 1.3, z + 0.015, K.TRIM);
        m.tube([[X(0.5), 0, z], [X(0.5), H - 0.02, z]], 0.02, K.METAL, 7);
      }
      m.tube([[X(0.5), 1.94, a], [X(0.5), 1.94, b]], 0.018, K.METAL, 6);
      for (let i = 0; i < n * 2; i++) {
        const z = a + ((b - a) * (i + 0.5)) / (n * 2);
        m.tube([[X(0.5), 1.93, z], [X(0.5), 1.8, z]], 0.007, K.STRAP, 4);
        m.tube(Array.from({ length: 8 }, (_, j) => { const t = (j / 7) * Math.PI * 2; return [X(0.5), 1.735 + Math.cos(t) * 0.066, z + Math.sin(t) * 0.058]; }), 0.0105, K.STRAP, 5);
      }
    }
    yield;
    // The boards over the windows: they slope with the roof.
    const boards = [["nicola", -6.05], ["kiroshi", -2.1], ["nicola", 2.05], ["kiroshi", 6.0]];
    boards.forEach(([name, z], i) => {
      const n = (i + (s > 0 ? 1 : 0)) % 2 ? "kiroshi" : name === "kiroshi" ? "nicola" : name;
      const half = 0.78;
      const p = (t, d) => [s * (W - 0.02 - 0.26 * t), 2.05 + 0.29 * t, z + d];
      m.quad(s < 0 ? [p(0, half), p(0, -half), p(1, -half), p(1, half)] : [p(0, -half), p(0, half), p(1, half), p(1, -half)], K.GLOW, cornersOf(CUTS, n));
    });
  }
  // Over the doors on the left, the line's map; the Moon, on the right.
  for (const [name, s, z, wide] of [["map", -1, 4.2, 1.36], ["moon", 1, -4.2, 0.62]]) {
    const [, , w, h] = CUTS[name];
    const t1 = Math.min(1, (wide * h) / w / 0.38);
    const p = (t, d) => [s * (W - 0.03 - 0.26 * t), 2.06 + 0.29 * t, z + d];
    m.quad(s < 0 ? [p(0, wide / 2), p(0, -wide / 2), p(t1, -wide / 2), p(t1, wide / 2)] : [p(0, -wide / 2), p(0, wide / 2), p(t1, wide / 2), p(t1, -wide / 2)], name === "moon" ? K.GLOW : K.PIC, cornersOf(CUTS, name));
  }
  // ---- the ends: a door through to the next carriage, its number, a box
  for (const s of [-1, 1]) {
    const z = s * L;
    const f = (x0, y0, x1, y1, k, d = 0) => m.face(s < 0 ? [[x0, y0, z + d], [x1, y0, z + d], [x1, y1, z + d], [x0, y1, z + d]] : [[x1, y0, z - d], [x0, y0, z - d], [x0, y1, z - d], [x1, y1, z - d]], k);
    f(-W, 0, W, H, K.WALL);
    f(-0.46, 0, 0.46, 2.02, K.ORANGE, 0.02);
    f(-0.28, 1.02, 0.28, 1.76, K.DARK, 0.03);
    m.block([0.3, 0.92, s < 0 ? z + 0.02 : z - 0.07], [0.36, 1.12, s < 0 ? z + 0.07 : z - 0.02], K.METAL);
    const pic = (name, x, y, wide, k = K.PIC) => {
      const [, , w, h] = CUTS[name];
      const [a, b] = [wide / 2, (wide * h) / w / 2];
      const d = s < 0 ? z + 0.032 : z - 0.032;
      m.quad(s < 0 ? [[x - a, y - b, d], [x + a, y - b, d], [x + a, y + b, d], [x - a, y + b, d]] : [[x + a, y - b, d], [x - a, y - b, d], [x - a, y + b, d], [x + a, y + b, d]], k, cornersOf(CUTS, name));
    };
    pic("mark", -1.02 * s, 1.68, 0.76);
    pic("number", 0, 2.18, 0.5);
    pic("moon", 1.02 * s, 1.62, 0.96, K.GLOW);
    pic(s < 0 ? "tag" : "tag2", s < 0 ? -1.03 : 1.0, 1.05, 0.72, K.TAG);
    m.block([s < 0 ? -1.5 : 0.85, 0.2, s < 0 ? z : z - 0.12], [s < 0 ? -0.85 : 1.5, 0.72, s < 0 ? z + 0.12 : z], K.METAL);
  }
  yield;
  // ---- poles down the middle, two tubes of light, and what the floor has on it
  for (const z of DOORS) {
    m.tube([[0, 0, z], [0, H, z]], 0.02, K.METAL, 8);
    for (const y of [0.02, H - 0.05]) m.tube([[0, y, z], [0, y + 0.03, z]], 0.06, K.METAL, 10);
  }
  for (const s of [-1, 1]) {
    m.block([s * 0.72 - 0.09, H - 0.05, -L + 0.2], [s * 0.72 + 0.09, H, L - 0.2], K.DARK, { sides: "xXyzZ" });
    for (const [a, b] of [[-6.8, -4.9], [-4.6, -2.7], [-2.4, -0.5], [-0.2, 1.7], [2.0, 3.9], [4.2, 6.1]]) m.quad([[s * 0.72 - 0.05, H - 0.055, a], [s * 0.72 + 0.05, H - 0.055, a], [s * 0.72 + 0.05, H - 0.055, b], [s * 0.72 - 0.05, H - 0.055, b]], K.TUBE);
  }
  m.block([-0.34, H - 0.07, -1.9], [0.34, H, -0.9], K.METAL);
  for (let i = 0; i < 7; i++) m.block([-0.3, H - 0.075, -1.84 + i * 0.13], [0.3, H - 0.068, -1.79 + i * 0.13], K.DARK, { lined: false });
  for (const z of [-5.4, 3.0]) { m.tube([[0.2, H, z], [0.2, H - 0.1, z]], 0.05, K.DARK, 8); m.ball([0.2, H - 0.13, z], [0.05, 0.05, 0.05], K.GLOW, 8, 5); }
  const lit = (x, z, a, w, l, k) => { const [c, s] = [Math.cos(a), Math.sin(a)]; const p = (u, v) => [x + u * c - v * s, 0.012, z + u * s + v * c]; m.quad([p(-w, l), p(w, l), p(w, -l), p(-w, -l)], k); };
  for (const [x, z, a] of [[-0.62, 1.2, 0.4], [0.7, -3.6, 1.2], [0.5, 5.2, 2.1], [-0.4, -5.3, 0.8], [0.84, 0.9, 0.2]]) lit(x, z, a, 0.07, 0.1, K.LITTER);
  m.tube([[-0.86, 0.035, 3.6], [-0.74, 0.035, 3.66]], 0.033, K.ORANGE, 8);
  m.tube([[0.88, 0, -4.86, 0.034], [0.88, 0.11, -4.86, 0.042]], 0.04, K.LITTER, 9);
  // Written on the seats' backs and by a door.
  side(m, "tag", 1, [0.68, -4.9], 0.42, K.TAG);
  side(m, "tag2", -1, [0.62, 0.62], 0.4, K.TAG, 0.014);
  return m.done();
}
