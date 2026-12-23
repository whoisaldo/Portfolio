// src/world/inside/flat-room.js: David and Gloria's flat, high up in
// Megabuilding H4: one room for two. The sofa she sleeps on under two boards
// that sell things all night; the window and its broken blind; a kitchen the
// width of a person; his bed in a hole in the wall; and by the door the washing
// machines, that want paying, and what is hung up to dry.
//
// Told from its middle (plans.js FLAT): x to the right as you come in, y up, z
// toward the door.
import { CUTS } from "./flat-paint.js";
import { build } from "./kit.js";
import { cornersOf } from "./sheet.js";

export const KINDS = [
  "WALL", "FLOOR", "CEILING", "TRIM", "DARK", "METAL", "WOOD", "PIC", "GLOW", "VIEW", "BLIND", "SOFA", "PILLOW", "TILES", "WASHER", "DRUM", "JACKET", "CLOTH", "BLUE", "WHITE", "RED", "BAG", "BED", "CABLE", "LEAF", "PAPER", "RUG",
];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const TALL = 2.7;

/** A picture flat on a wall: it looks along +x, -x (`X`), or +z. */
function picture(m, name, [x, y, z], wide, looks = "z", k = K.PIC) {
  const [, , w, h] = CUTS[name];
  const [a, b] = [wide / 2, (wide * h) / w / 2];
  m.quad(looks === "z" ? [[x - a, y - b, z], [x + a, y - b, z], [x + a, y + b, z], [x - a, y + b, z]]
    : looks === "Z" ? [[x + a, y - b, z], [x - a, y - b, z], [x - a, y + b, z], [x + a, y + b, z]]
      : looks === "x" ? [[x, y - b, z + a], [x, y - b, z - a], [x, y + b, z - a], [x, y + b, z + a]]
        : [[x, y - b, z - a], [x, y - b, z + a], [x, y + b, z + a], [x, y + b, z - a]], k, cornersOf(CUTS, name));
}

export function* flatRoom(at) {
  const m = build(at);
  // ---- the shell, with a hole for the window
  const [wx0, wx1, wy0, wy1] = [-3.05, 0.95, 0.85, 2.35];
  m.quad([[-4, 0, 3.2], [4, 0, 3.2], [4, 0, -3.2], [-4, 0, -3.2]], K.FLOOR);
  m.quad([[-4, TALL, -3.2], [4, TALL, -3.2], [4, TALL, 3.2], [-4, TALL, 3.2]], K.CEILING);
  const wall = (x0, x1, y0, y1) => m.quad([[x0, y0, -3.2], [x1, y0, -3.2], [x1, y1, -3.2], [x0, y1, -3.2]], K.WALL);
  wall(-4, wx0, 0, TALL);
  wall(wx1, 4, 0, TALL);
  wall(wx0, wx1, 0, wy0);
  wall(wx0, wx1, wy1, TALL);
  m.quad([[-4, 0, 3.2], [-4, 0, -3.2], [-4, TALL, -3.2], [-4, TALL, 3.2]], K.WALL);
  m.quad([[4, 0, -3.2], [4, 0, 3.2], [4, TALL, 3.2], [4, TALL, -3.2]], K.WALL);
  m.quad([[4, 0, 3.2], [-4, 0, 3.2], [-4, TALL, 3.2], [4, TALL, 3.2]], K.WALL);
  for (const [a, b] of [[[-4, 0, -3.2], [4, 0.09, -3.16]], [[-4, 0, -3.2], [-3.96, 0.09, 3.2]], [[3.96, 0, -3.2], [4, 0.09, 3.2]]]) m.block(a, b, K.TRIM);
  // The window: the city a little way behind it, a sill, bars, and a blind come
  // down at one end.
  m.quad([[-4.6, -0.1, -4.1], [2.6, -0.1, -4.1], [2.6, 2.75, -4.1], [-4.6, 2.75, -4.1]], K.VIEW, cornersOf(CUTS, "view"));
  for (const [a, b] of [[[wx0, wy0 - 0.06, -3.42], [wx1, wy0, -3.05]], [[wx0, wy1, -3.42], [wx1, wy1 + 0.05, -3.14]], [[wx0 - 0.05, wy0, -3.42], [wx0, wy1, -3.14]], [[wx1, wy0, -3.42], [wx1 + 0.05, wy1, -3.14]]]) m.block(a, b, K.TRIM);
  for (const x of [-1.72, -0.38]) m.block([x - 0.03, wy0, -3.34], [x + 0.03, wy1, -3.28], K.DARK);
  m.block([wx0, 1.86, -3.34], [wx1, 1.9, -3.28], K.DARK);
  for (let i = 0; i < 9; i++) {
    const y = 2.31 - i * 0.062;
    const fall = i > 5 ? (i - 5) * 0.06 : 0;
    m.quad([[wx0 + 0.02, y - fall * 1.6, -3.2], [wx1 - 0.02, y, -3.2], [wx1 - 0.02, y + 0.034, -3.155], [wx0 + 0.02, y + 0.034 - fall * 1.6, -3.155]], K.BLIND);
  }
  for (const x of [-2.6, 0.5]) m.tube([[x, 2.35, -3.17], [x, 1.72, -3.17]], 0.006, K.CABLE, 4);
  yield;

  // ---- the sofa, and what sells to whoever is asleep on it
  m.block([-3.98, 0.1, -2.0], [-3.08, 0.44, 0.75], K.SOFA);
  for (const [a, b] of [[-1.92, -0.66], [-0.62, 0.66]]) m.block([-3.74, 0.42, a], [-3.04, 0.56, b], K.SOFA);
  for (const [a, b] of [[-1.92, -0.66], [-0.62, 0.66]]) m.face([[-3.7, 0.5, b], [-3.7, 0.5, a], [-3.84, 1.02, a], [-3.84, 1.02, b]], K.SOFA);
  m.block([-3.99, 0.44, -1.96], [-3.83, 1.03, 0.7], K.SOFA);
  for (const z of [-2.06, 0.66]) m.block([-3.98, 0.1, z], [-3.02, 0.72, z + 0.16], K.SOFA);
  for (const [x, z] of [[-3.85, -1.9], [-3.2, -1.9], [-3.85, 0.65], [-3.2, 0.65]]) m.block([x - 0.03, 0, z - 0.03], [x + 0.03, 0.1, z + 0.03], K.DARK, { lined: false });
  m.ball([-3.55, 0.7, -1.62], [0.14, 0.2, 0.26], K.PILLOW, 12, 8);
  for (const [name, z, wide] of [["foods", -1.36, 0.98], ["water", -0.08, 0.72]]) {
    const [, , w, h] = CUTS[name];
    const tall = (wide * h) / w;
    m.block([-4, 1.82 - tall / 2 - 0.05, z - wide / 2 - 0.05], [-3.93, 1.82 + tall / 2 + 0.05, z + wide / 2 + 0.05], K.DARK);
    picture(m, name, [-3.92, 1.82, z], wide, "x", K.GLOW);
    m.tube([[-3.97, 1.82 + tall / 2, z], [-3.97, 2.66, z]], 0.012, K.CABLE, 4);
  }
  // The table: two cups of noodles, a glass, a shard; and her bag.
  m.block([-2.35, 0.36, -1.35], [-1.55, 0.41, 0.15], K.WOOD);
  for (const [x, z] of [[-2.28, -1.28], [-1.62, -1.28], [-2.28, 0.08], [-1.62, 0.08]]) m.tube([[x, 0, z], [x, 0.36, z]], 0.02, K.METAL, 6);
  for (const [x, z] of [[-1.8, -0.28], [-2.12, -0.1]]) {
    m.tube([[x, 0.41, z, 0.04], [x, 0.52, z, 0.052]], 0.05, K.RED, 10);
    m.tube([[x, 0.52, z, 0.055], [x, 0.527, z, 0.055]], 0.05, K.WHITE, 10);
    m.tube([[x + 0.02, 0.53, z], [x + 0.1, 0.62, z + 0.08]], 0.004, K.WOOD, 4);
  }
  m.tube([[-1.72, 0.41, 0.02, 0.026], [-1.72, 0.51, 0.02, 0.031]], 0.03, K.METAL, 9);
  m.block([-2.2, 0.41, -1.22], [-1.72, 0.66, -0.78], K.BAG);
  m.face([[-2.2, 0.66, -0.78], [-1.72, 0.66, -0.78], [-1.78, 0.75, -0.95], [-2.14, 0.75, -0.95]], K.BAG);
  m.face([[-1.72, 0.66, -1.22], [-2.2, 0.66, -1.22], [-2.14, 0.75, -1.05], [-1.78, 0.75, -1.05]], K.BAG);
  m.block([-2.06, 0.48, -0.775], [-1.86, 0.6, -0.765], K.WHITE);
  m.tube([[-2.1, 0.7, -0.96], [-2.05, 0.82, -1.0], [-1.87, 0.82, -1.0], [-1.82, 0.7, -0.96]], 0.014, K.DARK, 5);
  m.quad([[-3.0, 0.012, 0.75], [-1.05, 0.012, 0.55], [-1.05, 0.012, -1.85], [-2.95, 0.012, -1.95]], K.RUG);
  yield;

  // ---- under the window: a shelf, the photograph, a plant that is alive
  m.block([-0.6, 0, -3.19], [0.6, 0.78, -2.78], K.WOOD);
  for (const y of [0.26, 0.52]) m.block([-0.54, y, -2.785], [0.54, y + 0.012, -2.77], K.DARK, { lined: false });
  m.block([-0.32, 0.78, -2.98], [0.06, 0.81, -2.86], K.METAL);
  picture(m, "photo", [-0.13, 1.08, -2.92], 0.38, "z", K.GLOW);
  m.tube([[0.36, 0.78, -2.98, 0.06], [0.36, 0.92, -2.98, 0.08]], 0.07, K.WHITE, 9);
  for (let i = 0; i < 7; i++) { const a = i * 0.9; const r = 0.11 + (i % 3) * 0.04; m.face([[0.36, 0.92, -2.98], [0.36 + Math.cos(a) * r - 0.02, 1.1 + (i % 2) * 0.05, -2.98 + Math.sin(a) * r * 0.7], [0.36 + Math.cos(a) * r * 1.5, 1.07 + (i % 3) * 0.05, -2.98 + Math.sin(a) * r], [0.36 + Math.cos(a) * r + 0.02, 1.05, -2.98 + Math.sin(a) * r * 0.7 + 0.02]], K.LEAF); }
  for (let i = 0; i < 6; i++) m.block([-0.52 + i * 0.05, 0.55, -2.79], [-0.485 + i * 0.05, 0.72 - (i % 3) * 0.02, -2.76], [K.RED, K.BLUE, K.WHITE, K.WASHER][i % 4], { lined: false });
  // The news, on a wall that shakes when the train goes by.
  m.block([1.35, 1.22, -3.19], [2.55, 1.98, -3.13], K.DARK);
  picture(m, "news", [1.95, 1.6, -3.12], 1.1, "z", K.GLOW);

  // ---- the kitchen
  m.block([3.38, 0, -3.2], [4, 0.9, -1.12], K.TRIM);
  for (const z of [-2.55, -1.85]) m.block([3.365, 0.08, z - 0.012], [3.385, 0.84, z + 0.012], K.DARK, { lined: false });
  m.block([3.33, 0.9, -3.2], [4, 0.95, -1.1], K.METAL);
  m.quad([[3.985, 0.95, -3.2], [3.985, 0.95, -1.1], [3.985, 1.55, -1.1], [3.985, 1.55, -3.2]], K.TILES);
  m.block([3.58, 1.55, -3.2], [4, 2.25, -1.1], K.TRIM);
  for (const z of [-2.5, -1.8]) m.block([3.565, 1.58, z - 0.01], [3.585, 2.22, z + 0.01], K.DARK, { lined: false });
  m.block([3.62, 1.52, -3.05], [3.7, 1.55, -1.25], K.PAPER, { lined: false });
  m.block([3.5, 0.955, -2.05], [3.86, 0.965, -1.62], K.DARK);
  m.tube([[3.9, 0.95, -1.84], [3.9, 1.2, -1.84], [3.84, 1.27, -1.84], [3.72, 1.25, -1.84], [3.7, 1.19, -1.84]], 0.016, K.METAL, 6);
  m.block([3.52, 0.95, -3.12], [3.96, 1.24, -2.6], K.DARK);
  m.quad([[3.515, 1.0, -3.08], [3.515, 1.0, -2.76], [3.515, 1.2, -2.76], [3.515, 1.2, -3.08]], K.GLOW, [[0.42, 0.3], [0.43, 0.3], [0.43, 0.31], [0.42, 0.31]]);
  for (let i = 0; i < 4; i++) m.tube([[3.62, 0.952 + i * 0.016, -2.32, 0.09 - i * 0.006], [3.62, 0.966 + i * 0.016, -2.32, 0.1 - i * 0.006]], 0.1, i % 2 ? K.WHITE : K.BLUE, 12);
  for (const [z, k] of [[-1.35, K.RED], [-1.25, K.WHITE], [-1.42, K.WASHER]]) m.tube([[3.78, 0.95, z], [3.78, 1.08, z]], 0.036, k, 8);
  m.block([3.3, 0, -1.06], [4, 1.95, -0.48], K.METAL);
  m.block([3.285, 1.28, -1.03], [3.3, 1.3, -0.51], K.DARK, { lined: false });
  for (const y of [1.0, 1.45]) m.block([3.25, y, -0.62], [3.29, y + 0.2, -0.58], K.DARK, { lined: false });
  picture(m, "moon", [3.288, 1.62, -0.84], 0.2, "X", K.PIC);
  yield;

  // Between it and his bed: what the school sent, a hook with his bag on it, and
  // boxes nobody has opened since they moved in.
  m.block([3.955, 1.28, -0.28], [3.99, 1.78, 0.12], K.WOOD);
  picture(m, "photo", [3.95, 1.53, -0.08], 0.3, "X", K.PIC);
  for (const [x0, y0, z0, x1, y1, z1] of [[3.42, 0, -0.42, 3.98, 0.42, 0.14], [3.48, 0.42, -0.36, 3.94, 0.74, 0.06]]) {
    m.block([x0, y0, z0], [x1, y1, z1], K.WOOD);
    m.block([x0 - 0.004, y0 + (y1 - y0) * 0.55, z0], [x0 + 0.002, y0 + (y1 - y0) * 0.72, z1], K.WHITE, { lined: false });
  }
  // The window's side: a rail with her other uniform on it, a fan that does not go.
  m.tube([[-3.5, 2.52, -3.12], [-3.5, 2.52, -2.3]], 0.012, K.METAL, 5);
  m.block([-3.62, 0, -3.1], [-3.2, 0.5, -2.62], K.DARK);
  m.tube([[-3.41, 0.5, -2.86], [-3.41, 0.72, -2.86]], 0.025, K.METAL, 6);
  m.tube([[-3.41, 0.9, -2.86], [-3.41, 0.9, -2.78]], 0.2, K.METAL, 14);
  m.tube([[-3.41, 0.9, -2.78], [-3.41, 0.9, -2.74]], 0.06, K.RED, 8);
  // ---- his bed, in the wall by the door
  m.block([2.72, 0, 0.36], [2.8, TALL, 0.5], K.TRIM);
  m.block([2.72, 2.05, 0.36], [2.8, TALL, 3.2], K.TRIM);
  m.block([2.74, 0, 0.42], [4, 0.36, 3.2], K.WOOD);
  m.block([2.78, 0.36, 0.5], [3.98, 0.56, 3.16], K.BED);
  m.ball([3.5, 0.63, 2.86], [0.34, 0.1, 0.2], K.PILLOW, 12, 6);
  // (The blanket, kicked down to the end of it.)
  m.face([[2.8, 0.6, 1.7], [3.9, 0.58, 1.55], [3.86, 0.76, 1.1], [2.86, 0.72, 1.2]], K.BLUE);
  m.face([[2.86, 0.72, 1.2], [3.86, 0.76, 1.1], [3.94, 0.62, 0.62], [2.8, 0.6, 0.6]], K.BLUE);
  m.face([[2.76, 0.4, 1.66], [2.8, 0.6, 1.7], [2.86, 0.72, 1.2], [2.8, 0.6, 0.6], [2.76, 0.42, 0.66]], K.BLUE);
  // A wreath, still on; his shoes; the shelf over it, too full.
  m.tube(Array.from({ length: 15 }, (_, i) => { const a = 0.5 + (i / 14) * 5.3; return [3.2 + Math.cos(a) * 0.13, 0.59, 2.18 + Math.sin(a) * 0.11]; }), 0.02, K.METAL, 6);
  m.ball([3.32, 0.6, 2.13], [0.022, 0.022, 0.022], K.RED, 6, 4);
  m.block([3.6, 1.72, 0.5], [4, 1.76, 3.2], K.WOOD);
  for (let i = 0; i < 11; i++) { const z = 0.62 + i * 0.22; m.block([3.68, 1.76, z], [3.96, 1.92 + ((i * 7) % 4) * 0.05, z + 0.12 + (i % 3) * 0.03], [K.DARK, K.RED, K.BLUE, K.WHITE, K.WASHER][(i * 3) % 5]); }
  picture(m, "jk", [3.985, 1.24, 1.05], 0.44, "X", K.PIC);
  picture(m, "moon", [3.985, 1.24, 1.68], 0.44, "X", K.PIC);
  m.block([3.62, 1.7, 0.7], [3.68, 1.72, 3.0], K.PAPER, { lined: false });
  for (const [x, z, a] of [[2.5, 1.2, 0.3], [2.36, 1.42, 0.7]]) { m.block([x - 0.05, 0, z - 0.13], [x + 0.05, 0.05 + 0.02 * a, z + 0.13], K.WHITE); m.block([x - 0.045, 0.05, z - 0.13], [x + 0.045, 0.12, z + 0.0], K.RED); }
  yield;

  // ---- by the door: the machines, and the line across the corner
  for (const y of [0, 0.88]) {
    m.block([-3.98, y + 0.02, 2.02], [-3.24, y + 0.86, 2.98], K.WASHER);
    const [cy, cz] = [y + 0.4, 2.5];
    for (let i = 0; i < 18; i++) {
      const [a, b] = [(i / 18) * Math.PI * 2, ((i + 1) / 18) * Math.PI * 2];
      const p = (t, r, x) => [x, cy + Math.sin(t) * r, cz - Math.cos(t) * r];
      m.quad([p(a, 0.31, -3.22), p(b, 0.31, -3.22), p(b, 0.25, -3.17), p(a, 0.25, -3.17)], K.METAL);
      m.quad([p(a, 0.25, -3.17), p(b, 0.25, -3.17), p(b, 0, -3.2), p(a, 0, -3.2)], K.DRUM, [[Math.cos(a), Math.sin(a) + (y ? 9 : 0)], [Math.cos(b), Math.sin(b) + (y ? 9 : 0)], [0, y ? 9 : 0], [0, y ? 9 : 0]]);
      m.quad([p(a, 0.33, -3.24), p(b, 0.33, -3.24), p(b, 0.31, -3.22), p(a, 0.31, -3.22)], K.DARK);
    }
    picture(m, "funds", [-3.232, y + 0.78, 2.5], 0.72, "x", K.GLOW);
  }
  m.block([-3.2, 0, 1.5], [-2.72, 0.34, 1.9], K.WHITE);
  for (const [x, y, z, k] of [[-3.05, 0.36, 1.7, K.BLUE], [-2.88, 0.38, 1.64, K.CLOTH], [-2.95, 0.4, 1.78, K.RED]]) m.ball([x, y, z], [0.14, 0.09, 0.12], k, 9, 5);
  const line = [[-3.98, 2.22, 1.25], [-0.55, 2.3, 3.18]];
  const on = (t, down = 0) => { const s = 0.09 * 4 * t * (1 - t); return [line[0][0] + (line[1][0] - line[0][0]) * t, line[0][1] + (line[1][1] - line[0][1]) * t - s - down, line[0][2] + (line[1][2] - line[0][2]) * t]; };
  m.tube(Array.from({ length: 11 }, (_, i) => on(i / 10)), 0.008, K.CABLE, 4);
  // What is hung on it: along the line by `t`, `u` along the cloth, down by v.
  const along = [(line[1][0] - line[0][0]) / Math.hypot(line[1][0] - line[0][0], line[1][2] - line[0][2]), (line[1][2] - line[0][2]) / Math.hypot(line[1][0] - line[0][0], line[1][2] - line[0][2])];
  const cloth = (t, shape, k, thick = 0.05) => {
    const [x, y, z] = on(t);
    const p = ([u, v], s) => [x + along[0] * u - along[1] * thick * s, y - v, z + along[1] * u + along[0] * thick * s];
    m.face(shape.map((q) => p(q, 1)), k, shape.map(([u, v]) => [u, -v]));
    m.face([...shape].reverse().map((q) => p(q, -1)), k, [...shape].reverse().map(([u, v]) => [u, -v]));
    shape.forEach((q, i) => { const r = shape[(i + 1) % shape.length]; m.quad([p(r, 1), p(q, 1), p(q, -1), p(r, -1)], k, [[0.2, -0.3], [0.21, -0.3], [0.21, -0.31], [0.2, -0.31]]); });
  };
  cloth(0.24, [[-0.17, 0.74], [0.17, 0.74], [0.19, 0.02], [-0.19, 0.02]], K.BLUE, 0.02);
  cloth(0.42, [[-0.2, 0.62], [0.2, 0.62], [0.2, 0.24], [0.33, 0.4], [0.4, 0.31], [0.2, 0.04], [0.07, 0.02], [0, 0.08], [-0.07, 0.02], [-0.2, 0.04], [-0.4, 0.31], [-0.33, 0.4], [-0.2, 0.24]], K.CLOTH, 0.02);
  // His jacket: the yellow, the pale bands, the collar that stands.
  cloth(0.7, [[-0.27, 0.8], [0.27, 0.8], [0.26, 0.34], [0.37, 0.72], [0.48, 0.68], [0.33, 0.13], [0.15, 0.03], [-0.15, 0.03], [-0.33, 0.13], [-0.48, 0.68], [-0.37, 0.72], [-0.26, 0.34]], K.JACKET, 0.07);
  cloth(0.7, [[-0.13, 0.12], [0.13, 0.12], [0.17, -0.1], [0.08, -0.08], [-0.08, -0.08], [-0.17, -0.1]], K.JACKET, 0.045);
  cloth(0.88, [[-0.1, 0.34], [0.1, 0.34], [0.1, 0.02], [-0.1, 0.02]], K.WHITE, 0.012);
  yield;

  // ---- the door, what it says beside it, and the ceiling
  m.block([0.48, 0, 3.1], [1.52, 2.12, 3.19], K.METAL);
  m.block([0.4, 0, 3.06], [0.48, 2.2, 3.2], K.DARK);
  m.block([1.52, 0, 3.06], [1.6, 2.2, 3.2], K.DARK);
  m.block([0.4, 2.12, 3.06], [1.6, 2.2, 3.2], K.DARK);
  m.block([0.66, 1.5, 3.08], [1.34, 1.56, 3.1], K.DARK, { lined: false });
  m.block([1.36, 1.0, 3.05], [1.42, 1.2, 3.1], K.DARK);
  m.block([1.66, 1.12, 3.14], [2.36, 1.48, 3.19], K.DARK);
  picture(m, "rent", [2.01, 1.3, 3.13], 0.62, "Z", K.GLOW);
  for (const [x, k] of [[-0.1, K.RED], [-0.28, K.DARK]]) { m.block([x - 0.07, 0, 2.86], [x + 0.07, 0.1, 3.12], k); }
  m.block([-0.2, TALL - 0.07, -0.55], [0.8, TALL, 1.05], K.DARK);
  m.quad([[-0.14, TALL - 0.075, -0.49], [0.74, TALL - 0.075, -0.49], [0.74, TALL - 0.075, 0.99], [-0.14, TALL - 0.075, 0.99]], K.PAPER);
  m.tube([[-3.9, 2.58, -3.1], [-3.9, 2.58, 3.1]], 0.05, K.METAL, 7);
  m.tube([[-3.76, 2.6, -3.1], [-3.76, 2.6, 1.4], [-3.4, 2.6, 1.8], [-3.4, 2.6, 3.1]], 0.03, K.RED, 6);
  m.tube([[0.8, 2.66, 0.3], [2.0, 2.62, 0.2], [3.9, 2.64, 0.1]], 0.014, K.CABLE, 4);
  m.block([1.1, 2.3, -3.18], [2.0, 2.62, -2.82], K.METAL);
  for (let i = 0; i < 5; i++) m.block([1.14, 2.35 + i * 0.05, -2.825], [1.96, 2.37 + i * 0.05, -2.81], K.DARK, { lined: false });
  return m.done();
}
