// src/world/inside/doc-house.js: Doc's clinic: a narrow tiled house in the
// yard, its shutter up day and night. Under the shutter one room: the chair
// under its lamp, an arm of a machine over it, a wall of screens, a bench,
// a rail of arms nobody came back for, a cold case, a neon box, and cables down
// from everywhere.
//
// Told from the middle of its front (doc-places.js): x east, y up, z out to
// the street.
import { build } from "./kit.js";
import { CUTS, SHEET } from "./doc-paint.js";
import { CHAIR, GAP, HOUSE, LAMP, PANEL, ROOM, SPOT } from "./doc-places.js";

export const KINDS = [
  "FACADE", "ROOF", "SIGN", "NEON", "DOOR", "SHUTTER", "CONCRETE",
  "FLOOR", "TILES", "CEILING", "STEEL", "DARK", "LEATHER", "SCREEN", "LAMP", "TUBE", "CHROME", "SPINE", "CASE", "PIPE", "CABLE", "JAR", "BENCH", "CLOTH", "PAPER", "RED",
];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));

const cut = (name) => {
  const [x, y, w, h] = CUTS[name];
  return [[x / SHEET, 1 - (y + h) / SHEET], [(x + w) / SHEET, 1 - (y + h) / SHEET], [(x + w) / SHEET, 1 - y / SHEET], [x / SHEET, 1 - y / SHEET]];
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** A picture on a wall that looks along +z (or, turned, along ±x). */
function picture(m, name, [x, y, z], wide, k = K.SIGN, looks = "z") {
  const [, , w, h] = CUTS[name];
  const [a, b] = [wide / 2, (wide * h) / w / 2];
  const pts = looks === "z" ? [[x - a, y - b, z], [x + a, y - b, z], [x + a, y + b, z], [x - a, y + b, z]]
    : looks === "x" ? [[x, y - b, z + a], [x, y - b, z - a], [x, y + b, z - a], [x, y + b, z + a]]
      : [[x, y - b, z - a], [x, y - b, z + a], [x, y + b, z + a], [x, y + b, z - a]];
  m.quad(pts, k, cut(name));
}

function* outside(m) {
  const { half: h, deep, tall } = HOUSE;
  const { x0, x1 } = ROOM;
  const top = 3.35; // of the way in
  // The front: a pier, the wall over the shutter, and the narrow side by the door.
  m.face([[-h, 0, 0], [x0, 0, 0], [x0, top, 0], [-h, top, 0]], K.FACADE);
  m.face([[x1, 0, 0], [h, 0, 0], [h, top, 0], [x1, top, 0]], K.FACADE);
  m.face([[-h, top, 0], [h, top, 0], [h, tall, 0], [-h, tall, 0]], K.FACADE);
  m.face([[h, 0, 0], [h, 0, -deep], [h, tall, -deep], [h, tall, 0]], K.FACADE);
  m.face([[-h, 0, -deep], [-h, 0, 0], [-h, tall, 0], [-h, tall, -deep]], K.FACADE);
  m.face([[h, 0, -deep], [-h, 0, -deep], [-h, tall, -deep], [h, tall, -deep]], K.FACADE);
  m.face([[-h, tall, 0], [h, tall, 0], [h, tall, -deep], [-h, tall, -deep]], K.ROOF);
  m.block([-h - 0.12, tall, -0.2], [h + 0.12, tall + 0.32, 0.14], K.CONCRETE);
  m.block([-h - 0.1, 4.98, -0.05], [h + 0.1, 5.12, 0.12], K.CONCRETE);
  // The jambs, as deep as the wall.
  m.quad([[x0, 0, 0], [x0, 0, -0.3], [x0, top, -0.3], [x0, top, 0]], K.CONCRETE);
  m.quad([[x1, 0, -0.3], [x1, 0, 0], [x1, top, 0], [x1, top, -0.3]], K.CONCRETE);
  // The shutter: its box, what hangs down of it, and a rail each side.
  m.block([x0, top - 0.42, -0.36], [x1, top + 0.02, 0.1], K.STEEL);
  const [sx, , sw, sh] = CUTS.tag;
  void sx;
  m.quad([[x0, 2.55, -0.12], [x1, 2.55, -0.12], [x1, top - 0.4, -0.12], [x0, top - 0.4, -0.12]], K.SHUTTER);
  m.block([x0, 2.47, -0.16], [x1, 2.57, -0.07], K.STEEL);
  void sw;
  void sh;
  for (const x of [x0 + 0.05, x1 - 0.05]) m.block([x - 0.05, 0, -0.2], [x + 0.05, 2.95, -0.06], K.STEEL, { sides: "xXZ" });
  yield;
  // A tin lid over it, a tube of light under that.
  m.slab([(x0 + x1) / 2, 3.52, 1.25], [(x0 + x1) / 2, 3.82, 0], x1 - x0 + 0.5, 0.06, K.DARK);
  m.block([-4.6, 3.44, 0.5], [1.7, 3.5, 0.62], K.TUBE);
  for (const x of [x0 + 0.1, -1.45, x1 - 0.1]) m.tube([[x, 4.6, 0.02], [x, 3.6, 1.15]], 0.02, K.DARK, 5);
  // Its name, a blade of neon, an eye, and small print.
  m.block([-5.0, 3.95, 0.02], [1.16, 4.96, 0.2], K.DARK);
  picture(m, "name", [-1.92, 4.455, 0.215], 5.9);
  m.block([3.0, 5.2, 0.3], [3.14, 8.35, 1.5], K.DARK);
  for (const s of [-1, 1]) {
    const [[a, b], [c], , [, d]] = cut("blade");
    const x = 3.07 + s * 0.085;
    m.quad(s > 0 ? [[x, 5.28, 1.44], [x, 5.28, 0.36], [x, 8.27, 0.36], [x, 8.27, 1.44]] : [[x, 5.28, 0.36], [x, 5.28, 1.44], [x, 8.27, 1.44], [x, 8.27, 0.36]], K.SIGN, [[a, b], [c, b], [c, d], [a, d]]);
  }
  for (const y of [5.6, 7.9]) m.tube([[3.07, y, 0.0], [3.07, y, 0.36]], 0.035, K.STEEL, 6);
  picture(m, "optic", [-4.35, 6.3, 0.06], 1.15);
  picture(m, "chrome", [4.78, 2.05, 0.02], 1.1, K.PAPER);
  picture(m, "refunds", [2.94, 2.62, 0.02], 0.82, K.PAPER);
  picture(m, "open24", [3.78, 3.05, 0.03], 1.2);
  // The door up to where he sleeps, a step before it, a lamp over it.
  m.block([3.3, 0, -0.02], [4.22, 2.32, 0.05], K.DOOR, { sides: "Zx" });
  m.block([3.2, 0, 0.0], [4.32, 0.14, 0.6], K.CONCRETE, { sides: "xXYZ" });
  m.block([3.62, 2.42, 0], [3.92, 2.52, 0.18], K.TUBE);
  yield;
  // What a house like this has hung on it.
  for (const [x, y] of [[-2.6, 5.35], [0.9, 6.55], [4.6, 5.4]]) {
    m.block([x - 0.42, y, 0.02], [x + 0.42, y + 0.6, 0.42], K.STEEL);
    m.tube([[x + 0.3, y, 0.3], [x + 0.3, y - 0.3, 0.3], [x + 0.3, y - 0.36, 0.06]], 0.025, K.PIPE, 5);
  }
  m.tube([[5.2, 0, 0.12], [5.2, 7.7, 0.12]], 0.07, K.PIPE, 7);
  m.tube([[-5.3, 0, 0.1], [-5.3, 3.3, 0.1], [-5.3, 3.62, 0.1], [-5.3, 7.7, 0.1]], 0.05, K.PIPE, 7);
  m.tube([[2.6, 0, 0.08], [2.6, 5.0, 0.08], [2.2, 5.25, 0.08], [2.2, 7.6, 0.08]], 0.035, K.PIPE, 6);
  for (const [a, b, sag] of [[[-5.2, 7.2, 0.1], [2.9, 7.4, 0.4], 0.5], [[-5.0, 5.3, 0.08], [2.1, 5.32, 0.08], 0.18], [[1.6, 7.9, 0], [-0.2, 12.0, -3], 0.4], [[4.9, 7.9, -1], [-0.2, 11.6, -3], 0.5]]) m.tube(Array.from({ length: 9 }, (_, i) => { const p = mix(a, b, i / 8); return [p[0], p[1] - sag * 4 * (i / 8) * (1 - i / 8), p[2]]; }), 0.022, K.CABLE, 4);
  // The street's wires come to a bracket of its own: the pole that had them
  // stood in its door.
  m.tube([[-1.3, 6.9, 0.08], [-1.3, 9.0, 0.2]], 0.05, K.STEEL, 6);
  m.tube([[-2.3, 8.5, 0.2], [-0.3, 8.5, 0.2]], 0.045, K.STEEL, 6);
  for (const x of [-2.1, -1.3, -0.5]) m.tube([[x, 8.52, 0.2], [x, 8.66, 0.2]], 0.035, K.DARK, 6);
  // On the roof: a mast of dishes and a tank.
  for (const [x, z] of [[-0.45, -3.2], [0.05, -3.2], [-0.2, -2.8]]) m.tube([[x, tall, z], [-0.2, 12.2, -3.05]], 0.035, K.STEEL, 5);
  for (const y of [9, 10.2, 11.3]) m.tube([[-0.45 + (y - 7.8) * 0.05, y, -3.1], [0.05 - (y - 7.8) * 0.05, y, -3.1]], 0.02, K.STEEL, 4);
  m.ball([-0.5, 10.8, -2.75], [0.5, 0.5, 0.14], K.STEEL, 12, 6);
  m.ball([0.35, 9.7, -2.8], [0.36, 0.36, 0.12], K.STEEL, 12, 6);
  m.ball([-0.2, 12.25, -3.05], [0.09, 0.09, 0.09], K.RED, 8, 5);
  m.tube([[-3.6, tall + 0.3, -4], [-3.6, tall + 2.2, -4]], 0.95, K.PIPE, 14);
  m.tube([[-3.6, tall + 2.2, -4, 0.98], [-3.6, tall + 2.5, -4, 0.2]], 0.9, K.DARK, 14);
  m.block([-4.3, tall, -4.7], [-2.9, tall + 0.3, -3.3], K.DARK);
  m.block([2.2, tall, -5.6], [4.6, tall + 1.7, -3.2], K.FACADE);
  // And the yard's own wall, from the clinic's corner on.
  const w = [GAP[1] - SPOT[0], 384 - SPOT[0]];
  m.block([w[0], -0.15, -0.4], [w[1], 0.75, 0], K.CONCRETE, { sides: "xXYzZ" });
}

function* room(m) {
  const { x0, x1, back, tall } = ROOM;
  m.quad([[x0, 0.015, 0], [x1, 0.015, 0], [x1, 0.015, back], [x0, 0.015, back]], K.FLOOR);
  m.quad([[x0, 0, back], [x1, 0, back], [x1, tall, back], [x0, tall, back]], K.TILES);
  m.quad([[x0, 0, 0], [x0, 0, back], [x0, tall, back], [x0, tall, 0]], K.TILES);
  m.quad([[x1, 0, back], [x1, 0, 0], [x1, tall, 0], [x1, tall, back]], K.TILES);
  m.quad([[x0, tall, back], [x1, tall, back], [x1, tall, 0], [x0, tall, 0]], K.CEILING);
  m.quad([[x0, 3.35, -0.3], [x1, 3.35, -0.3], [x1, 2.9, -0.3], [x0, 2.9, -0.3]].reverse(), K.DARK);
  for (const z of [-1.9, -4.4]) m.block([x0, tall - 0.22, z - 0.09], [x1, tall, z + 0.09], K.DARK, { sides: "zZy" });
  yield;

  // ---- the chair, leaned back, its feet to the street
  const [cx, , cz] = CHAIR;
  const pad = (a, b, wide, thick) => {
    m.slab([cx, a[0], cz + a[1]], [cx, b[0], cz + b[1]], wide, thick, K.LEATHER);
    m.slab([cx, a[0] - 0.09, cz + a[1]], [cx, b[0] - 0.09, cz + b[1]], wide * 0.8, 0.06, K.STEEL);
  };
  pad([0.5, 1.28], [0.86, 0.66], 0.52, 0.12);
  pad([0.86, 0.62], [0.8, -0.02], 0.62, 0.15);
  pad([0.82, -0.08], [1.24, -0.86], 0.64, 0.15);
  pad([1.3, -0.95], [1.4, -1.2], 0.34, 0.12);
  m.slab([cx, 0.33, cz + 1.36], [cx, 0.52, cz + 1.3], 0.5, 0.05, K.STEEL);
  for (const s of [-1, 1]) {
    m.slab([cx + s * 0.44, 1.02, cz + 0.42], [cx + s * 0.44, 1.1, cz - 0.36], 0.13, 0.09, K.LEATHER);
    m.tube([[cx + s * 0.36, 0.72, cz - 0.05], [cx + s * 0.44, 0.98, cz + 0.02]], 0.03, K.STEEL, 6);
    // A strap at each wrist, open.
    m.slab([cx + s * 0.44, 1.12, cz + 0.32], [cx + s * 0.44, 1.12, cz + 0.22], 0.17, 0.04, K.RED);
    m.tube([[cx + s * 0.14, 1.4, cz - 1.05], [cx + s * 0.2, 1.52, cz - 1.02], [cx + s * 0.2, 1.6, cz - 0.9]], 0.022, K.CHROME, 5);
  }
  m.tube([[cx, 0.02, cz], [cx, 0.12, cz]], 0.42, K.DARK, 14);
  m.tube([[cx, 0.1, cz], [cx, 0.5, cz], [cx, 0.72, cz - 0.02]], 0.13, K.STEEL, 10);
  m.tube([[cx - 0.2, 0.06, cz + 0.5], [cx - 0.3, 0.1, cz + 0.72]], 0.04, K.DARK, 6);
  yield;

  // ---- the lamp over it, on its arm
  const [lx, ly, lz] = LAMP;
  m.tube([[lx - 0.4, tall, lz - 1], [lx - 0.4, tall - 0.12, lz - 1]], 0.16, K.DARK, 10);
  m.tube([[lx - 0.4, tall, lz - 1], [lx - 0.4, 2.98, lz - 1], [lx - 0.05, 2.86, lz - 0.45], [lx, 2.62, lz - 0.1]], 0.035, K.STEEL, 7);
  m.ball([lx - 0.4, 2.98, lz - 1], [0.07, 0.07, 0.07], K.DARK, 8, 5);
  m.ball([lx, 2.6, lz - 0.08], [0.08, 0.08, 0.08], K.DARK, 8, 5);
  // (Tipped a little to the street, so it is seen from there.)
  const tip = 0.42;
  const on = (a, r, d) => { const [u, v] = [Math.cos(a) * r, Math.sin(a) * r]; return [lx + u, ly + v * Math.sin(tip) - d * Math.cos(tip), lz + v * Math.cos(tip) + d * Math.sin(tip)]; };
  const N = 20;
  for (let i = 0; i < N; i++) {
    const [a, b] = [(i / N) * Math.PI * 2, ((i + 1) / N) * Math.PI * 2];
    const n = [0, -Math.cos(tip), Math.sin(tip)];
    m.quad([on(a, 0, 0), on(a, 0.56, 0), on(b, 0.56, 0), on(b, 0, 0)], K.LAMP, [[0, 0], [Math.cos(a) * 0.56, Math.sin(a) * 0.56], [Math.cos(b) * 0.56, Math.sin(b) * 0.56], [0, 0]], n);
    m.quad([on(a, 0.56, 0.02), on(a, 0.62, -0.02), on(b, 0.62, -0.02), on(b, 0.56, 0.02)], K.STEEL);
    m.quad([on(a, 0.62, -0.02), on(a, 0.4, -0.18), on(b, 0.4, -0.18), on(b, 0.62, -0.02)], K.STEEL);
    m.quad([on(a, 0.4, -0.18), on(a, 0, -0.24), on(b, 0, -0.24), on(b, 0.4, -0.18)], K.STEEL);
  }
  for (const s of [-1, 1]) m.tube([on(s > 0 ? 0.3 : 2.84, 0.6, 0), on(s > 0 ? 0.3 : 2.84, 0.72, 0.14), on(s > 0 ? 0.7 : 2.44, 0.72, 0.14), on(s > 0 ? 0.7 : 2.44, 0.6, 0)], 0.02, K.CHROME, 5);

  // ---- the arm: a column, two reaches, and a hand of needles over the chair
  const J = [[-3.4, 1.35, -4.45], [-3.05, 2.5, -4.3], [-2.05, 2.3, -3.9], [-1.86, 1.85, -3.75]];
  m.block([-3.72, 0, -4.8], [-3.06, 0.5, -4.1], K.DARK);
  m.tube([[-3.4, 0.5, -4.45], [-3.4, 1.3, -4.45]], 0.17, K.STEEL, 10);
  J.slice(0, 3).forEach((p) => m.ball(p, [0.19, 0.19, 0.19], K.DARK, 10, 6));
  m.tube([J[0], mix(J[0], J[1], 0.5), J[1]].map((p, i) => [...p, [0.12, 0.15, 0.1][i]]), 0.12, K.STEEL, 8);
  m.tube([J[1], mix(J[1], J[2], 0.4), J[2]].map((p, i) => [...p, [0.1, 0.12, 0.07][i]]), 0.1, K.STEEL, 8);
  m.tube([J[2], J[3]], 0.075, K.STEEL, 8);
  m.tube([J[3], [-1.83, 1.77, -3.72]], 0.11, K.DARK, 8);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    m.tube([[-1.83, 1.77, -3.72], [-1.8 + Math.cos(a) * 0.13, 1.66, -3.7 + Math.sin(a) * 0.13], [-1.79 + Math.cos(a) * 0.05, 1.46 - (i % 2) * 0.07, -3.68 + Math.sin(a) * 0.05]].map((p, j) => [...p, [0.022, 0.02, 0.005][j]]), 0.02, K.CHROME, 5);
  }
  m.tube([[-3.5, 1.5, -4.6], [-3.6, 2.3, -4.7], [-3.1, 2.75, -4.45], [-2.4, 2.62, -4.1], [-2.0, 2.45, -3.95]], 0.03, K.CABLE, 5);
  m.ball([-1.83, 1.82, -3.62], [0.03, 0.03, 0.03], K.RED, 6, 4);
  yield;

  // ---- the back wall: screens over a bench
  for (const [name, x, y, wide, tilt] of [["spine", -2.85, 2.24, 1.5, 0], ["vitals", -4.42, 2.62, 1.2, 0], ["load", -4.42, 1.58, 1.2, 0], ["hand", -1.3, 2.52, 1.3, 0], ["reject", -1.3, 1.5, 1.3, 0]]) {
    const [, , w, h] = CUTS[name];
    const tall_ = (wide * h) / w;
    void tilt;
    m.block([x - wide / 2 - 0.05, y - tall_ / 2 - 0.05, back + 0.03], [x + wide / 2 + 0.05, y + tall_ / 2 + 0.05, back + 0.2], K.DARK);
    picture(m, name, [x, y, back + 0.215], wide, K.SCREEN);
  }
  m.block([x0, 0.9, back], [1.35, 0.98, back + 0.8], K.STEEL);
  m.block([x0 + 0.05, 0.05, back], [1.3, 0.9, back + 0.7], K.BENCH, { sides: "XZ" });
  // On it: a head with half its work done, jars, an arm in a clamp, a wreath.
  const by = 0.98;
  const bz = back + 0.42;
  m.tube([[-0.35, by, bz], [-0.35, by + 0.1, bz]], 0.12, K.DARK, 10);
  m.tube([[-0.35, by + 0.08, bz, 0.065], [-0.35, by + 0.24, bz, 0.06]], 0.06, K.CHROME, 8);
  m.ball([-0.35, by + 0.4, bz + 0.01], [0.115, 0.165, 0.135], K.CHROME, 14, 9);
  m.ball([-0.31, by + 0.42, bz + 0.12], [0.03, 0.03, 0.02], K.RED, 8, 5);
  for (const [x, hh] of [[0.12, 0.34], [0.4, 0.26], [0.66, 0.4]]) {
    m.tube([[x, by, bz - 0.1], [x, by + hh, bz - 0.1]], 0.1, K.JAR, 12);
    m.tube([[x, by + hh, bz - 0.1], [x, by + hh + 0.05, bz - 0.1]], 0.105, K.DARK, 12);
  }
  m.block([-3.4, by, bz - 0.05], [-3.2, by + 0.2, bz + 0.12], K.DARK);
  m.tube([[-3.75, by + 0.26, bz + 0.02, 0.055], [-3.3, by + 0.24, bz + 0.03, 0.07], [-2.86, by + 0.2, bz + 0.1, 0.045]], 0.06, K.CHROME, 8);
  for (let i = 0; i < 4; i++) m.tube([[-2.86, by + 0.22 - i * 0.02, bz + 0.07 + i * 0.022], [-2.7, by + 0.22 - i * 0.03, bz + 0.05 + i * 0.045], [-2.6, by + 0.15 - i * 0.02, bz + 0.05 + i * 0.05]], 0.014, K.CHROME, 5);
  m.tube(Array.from({ length: 15 }, (_, i) => { const a = 0.5 + (i / 14) * 5.3; return [-1.75 + Math.cos(a) * 0.15, by + 0.05, bz + 0.1 + Math.sin(a) * 0.13]; }), 0.022, K.CHROME, 6);
  for (let i = 0; i < 6; i++) m.block([-4.9 + i * 0.13, by, bz + 0.05 + (i % 2) * 0.06], [-4.84 + i * 0.13, by + 0.02, bz + 0.3 - (i % 3) * 0.05], K.CHROME, { sides: "XYZ" });
  yield;

  // ---- a Sandevistan, on the wall, lit: the one he did not get
  const sx = 0.62;
  m.block([sx - 0.34, 1.62, back + 0.01], [sx + 0.34, 3.12, back + 0.12], K.DARK);
  m.block([sx - 0.28, 3.02, back + 0.12], [sx + 0.28, 3.07, back + 0.2], K.TUBE, { lined: false });
  for (let i = 0; i < 13; i++) {
    const y = 2.94 - i * 0.096;
    const w = 0.075 + 0.05 * Math.sin((i / 12) * Math.PI);
    m.block([sx - w, y - 0.034, back + 0.14], [sx + w, y + 0.034, back + 0.24], K.SPINE);
    for (const s of [-1, 1]) m.slab([sx + s * (w + 0.05), y - 0.02, back + 0.15], [sx + s * (w + 0.05), y + 0.03, back + 0.21], 0.09, 0.025, K.CHROME);
  }

  // ---- the left wall: a neon box, and a rail of arms
  picture(m, "panel", [PANEL[0], PANEL[1], PANEL[2]], 1.36, K.SIGN, "x");
  m.block([x0, PANEL[1] - 1.02, PANEL[2] - 0.75], [x0 + 0.09, PANEL[1] + 1.02, PANEL[2] + 0.75], K.DARK);
  m.tube([[x0 + 0.24, 2.72, -3.35], [x0 + 0.24, 2.72, -6.5]], 0.025, K.STEEL, 6);
  for (const z of [-3.4, -4.9, -6.45]) m.tube([[x0, 2.78, z], [x0 + 0.24, 2.72, z]], 0.022, K.STEEL, 5);
  for (let i = 0; i < 6; i++) {
    const z = -3.65 - i * 0.5;
    const x = x0 + 0.24;
    const kind = i % 3 === 1 ? K.LEATHER : K.CHROME;
    m.tube([[x, 2.72, z], [x, 2.6, z]], 0.01, K.DARK, 4);
    m.tube([[x, 2.6, z, 0.07], [x, 2.44, z, 0.075], [x + 0.01, 2.2, z, 0.05]], 0.06, kind, 8);
    m.ball([x + 0.01, 2.18, z], [0.06, 0.06, 0.06], K.DARK, 8, 5);
    m.tube([[x + 0.01, 2.18, z, 0.05], [x + 0.04, 2.0, z, 0.052], [x + 0.08, 1.8, z, 0.034]], 0.05, kind, 8);
    m.tube([[x + 0.08, 1.8, z, 0.04], [x + 0.1, 1.7, z, 0.042]], 0.04, kind, 7);
    for (let j = 0; j < 4; j++) m.tube([[x + 0.1, 1.71, z - 0.036 + j * 0.024], [x + 0.14, 1.62, z - 0.05 + j * 0.033], [x + 0.13, 1.54, z - 0.044 + j * 0.029]], 0.0105, kind, 5);
  }
  picture(m, "poster", [x0 + 0.02, 1.0, -4.3], 0.72, K.PAPER, "x");
  picture(m, "shards", [x0 + 0.03, 1.1, -5.6], 1.5, K.PAPER, "x");

  // ---- the right wall: a cold case, a rack of what he sells, a curtain
  m.block([1.55, 0, -6.6], [x1, 2.15, -5.1], K.STEEL);
  m.quad([[1.535, 0.2, -6.48], [1.535, 0.2, -5.22], [1.535, 2.02, -5.22], [1.535, 2.02, -6.48]], K.CASE, [[0, 0], [1.26, 0], [1.26, 1.82], [0, 1.82]]);
  picture(m, "refunds", [x1 - 0.02, 2.5, -4.3], 1.2, K.PAPER, "X");
  const folds = 12;
  for (let i = 0; i < folds; i++) {
    const [a, b] = [-0.5 - i * 0.16, -0.5 - (i + 1) * 0.16];
    const [u, v] = [x1 - 0.1 - (i % 2) * 0.12, x1 - 0.1 - ((i + 1) % 2) * 0.12];
    m.quad([[u, 0.25, a], [v, 0.25, b], [v, 2.75, b], [u, 2.75, a]].reverse(), K.CLOTH);
  }
  m.tube([[x1 - 0.16, 2.78, -0.4], [x1 - 0.16, 2.78, -3.4]], 0.02, K.STEEL, 5);
  yield;

  // ---- by the chair: a trolley, a bag on its stand, a stool, a bucket
  m.block([-0.42, 0.84, -4.88], [0.08, 0.88, -4.38], K.STEEL);
  m.block([-0.42, 0.34, -4.88], [0.08, 0.37, -4.38], K.STEEL);
  for (const x of [-0.4, 0.06]) for (const z of [-4.86, -4.4]) m.tube([[x, 0.03, z], [x, 1.0, z]], 0.014, K.STEEL, 5);
  for (let i = 0; i < 5; i++) m.tube([[-0.34 + i * 0.09, 0.895, -4.5 - (i % 2) * 0.05], [-0.36 + i * 0.09, 0.895, -4.76]], 0.009, K.CHROME, 4);
  m.block([-0.36, 0.38, -4.8], [-0.1, 0.56, -4.5], K.RED);
  m.tube([[-2.5, 0.03, -5.2], [-2.5, 2.3, -5.2], [-2.36, 2.36, -5.2]], 0.017, K.STEEL, 5);
  for (let i = 0; i < 3; i++) { const a = i * 2.1; m.tube([[-2.5, 0.12, -5.2], [-2.5 + Math.cos(a) * 0.28, 0.03, -5.2 + Math.sin(a) * 0.28]], 0.015, K.STEEL, 5); }
  m.ball([-2.36, 2.14, -5.2], [0.09, 0.15, 0.04], K.JAR, 10, 7);
  m.tube([[-2.36, 1.99, -5.2], [-2.3, 1.6, -5.0], [-2.1, 1.3, -4.5], [-1.98, 1.2, -4.1]], 0.008, K.CABLE, 4);
  m.tube([[-0.55, 0.52, -1.75], [-0.55, 0.58, -1.75]], 0.2, K.LEATHER, 14);
  m.tube([[-0.55, 0.05, -1.75], [-0.55, 0.52, -1.75]], 0.035, K.STEEL, 7);
  m.tube([[-0.55, 0.02, -1.75], [-0.55, 0.06, -1.75]], 0.2, K.DARK, 12);
  m.tube([[-2.7, 0.02, -2.3, 0.13], [-2.7, 0.36, -2.3, 0.16]], 0.15, K.DARK, 12);
  m.tube([[-2.72, 0.3, -2.3], [-2.62, 0.62, -2.24], [-2.5, 0.7, -2.2]], 0.045, K.CHROME, 7);

  // ---- overhead and underfoot: cables
  const drop = (pts, r) => m.tube(pts, r, K.CABLE, 5);
  for (let i = 0; i < 7; i++) {
    const s = i * 0.11;
    drop([[1.9 - s, 3.4, -7.4], [0.9 - s, 3.0 - (i % 3) * 0.12, -6.4 + s], [-0.6, 2.95 - (i % 2) * 0.16, -5.2 + s], [-1.8 - s * 0.6, 3.3, -4.3]], 0.022 + (i % 3) * 0.009);
  }
  for (const [x, z] of [[-4.6, -6.2], [-4.2, -6.6], [-3.9, -6.3]]) drop([[x, 3.5, z], [x + 0.1, 3.1, z - 0.4], [x - 0.1, 2.95, z - 1.1]], 0.028);
  drop([[-3.4, 0.03, -4.1], [-2.9, 0.03, -3.0], [-3.6, 0.03, -2.2], [-5.1, 0.03, -2.0]], 0.026);
  drop([[-1.2, 0.03, -3.9], [-0.2, 0.03, -5.4], [0.4, 0.03, -6.7]], 0.024);
  m.block([x0, 3.0, -7.4], [x0 + 0.5, 3.4, -0.6], K.STEEL, { sides: "Xy" });
  for (const z of [-1.6, -3.4, -5.2]) m.block([x0, 2.97, z - 0.05], [x0 + 0.54, 3.43, z + 0.05], K.DARK, { sides: "XyzZ" });
}

/** The clinic, a part at a time. */
export function* docHouse() {
  const m = build(SPOT);
  yield* outside(m);
  yield;
  yield* room(m);
  return m.done();
}
