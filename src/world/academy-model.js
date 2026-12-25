// src/world/academy-model.js: Arasaka Academy's front, its forecourt and its
// two gates over the boulevard, and what stands along the street: masts with
// the corporations' names, trees in stone beds, Arasaka's cars.
//
// Cold and clean: black walls leaning back, pale fins, one white hall seen
// through a mouth nineteen metres wide, blue stone steps with light let into
// them, and red only where the name is.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { boxAt, sheet } from "./trauma.js";
import { CUTS, SHEET } from "./academy-paint.js";
import { ACADEMY, BEDS, CARS, GATES, KERB, LANDING, LEGS, MASTS, NEWELS, PILLARS, STEPS, place } from "./academy-places.js";

export const KINDS = [
  "STONE", "STRIP", "SLAB", "FIN", "FRAME", "EDGE", "MOUTH", "CLASS", "WORD", "MARK", "BANNER", "BLACK", "METAL", "LAMP", "LINE",
  "LEAF", "TRUNK", "SOIL", "BODY", "GLASS", "TYRE", "HUB", "TAIL", "HEAD", "BADGE",
];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));

/** The mouth of the hall, and the classroom's window over it: u0, u1, v0, v1,
 *  w. (The shader draws the rooms behind them.) */
export const MOUTH = [-9.7, 9.7, LANDING, 5.9, 1.3];
export const CLASS = [-9.7, 9.7, 10.0, 12.7, 1.42];
const TOWER = [11.7, 17.05, 15.4]; // each side's black tower: u0, u1, height
const TOP = 23.4;

const cut = (name) => {
  const [x, y, w, h] = CUTS[name];
  const [u0, u1, v0, v1] = [x / SHEET, (x + w) / SHEET, 1 - (y + h) / SHEET, 1 - y / SHEET];
  return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
};
const shapeOf = (name) => CUTS[name][2] / CUTS[name][3];

function kit() {
  const m = sheet();
  const own = {
    m,
    /** A face given in the front's own terms. */
    put: (pts, k, lines = true, uv = pts.map(([u, v]) => [u, v])) => m.face(pts.map((p) => place(...p)), k, lines, uv),
    wall: (u0, u1, v0, v1, w, k, lines = true, uv) => own.put([[u0, v0, w], [u1, v0, w], [u1, v1, w], [u0, v1, w]], k, lines, uv),
    block: (u0, u1, v0, v1, w0, w1, k, lines) => boxAt(m, ACADEMY[0] - u1, v0, ACADEMY[2] - w1, ACADEMY[0] - u0, v1, ACADEMY[2] - w0, k, lines),
    /** A picture off the sheet, `tall` metres high, on a wall that looks
     *  "north" (at u), or "west" or "east" (at z): its middle there. */
    picture: (name, looks, at, y, face, tall, k, wide = tall * shapeOf(name)) => {
      const [a, b] = [wide / 2, tall / 2];
      const corners = [[-a, -b], [a, -b], [a, b], [-a, b]];
      if (looks === "north") return own.put(corners.map(([p, q]) => [at + p, y + q, face]), k, false, cut(name));
      const s = looks === "west" ? 1 : -1;
      return m.face(corners.map(([p, q]) => [face, y + q, at + s * p]), k, false, cut(name));
    },
  };
  return own;
}

function front(own) {
  const { put, wall, block, picture } = own;
  // The steps: blue stone, light let into the risers in short lengths.
  const { half, foot, deep, rise, count } = STEPS;
  const tubes = [[[-7.9, -5.6], [0.4, 3.1], [7.2, 8.3]], [[-3.6, -1.2], [5.6, 6.5]], [[-8.4, -7.4], [-0.9, 0.9], [3.4, 6.2]], [[-6.1, -3.9], [1.9, 2.7], [6.8, 8.4]]];
  for (let i = 0; i < count; i++) {
    const [v, w] = [ACADEMY[1] + rise * i, foot - deep * i];
    wall(-half, half, v, v + rise, w, K.STONE, [i === 0, false, true, false]);
    put([[-half, v + rise, w], [half, v + rise, w], [half, v + rise, w - deep - 0.3], [-half, v + rise, w - deep - 0.3]], K.STONE, [true, false, false, false]);
    for (const [a, b] of tubes[i]) wall(a, b, v + rise * 0.42, v + rise * 0.8, w + 0.012, K.STRIP, false);
  }
  // A block at each end, its top cut back all round, a tube under its lip.
  for (const [u0, u1, w0, w1, tall] of NEWELS) {
    const [y0, y1, y2] = [ACADEMY[1], ACADEMY[1] + tall - 0.24, ACADEMY[1] + tall];
    block(u0 + 0.06, u1 - 0.06, y0, y1 - 0.3, w0, w1 - 0.06, K.STONE);
    block(u0, u1, y1 - 0.3, y1, w0, w1, K.STONE);
    const c = 0.16;
    const [a, b] = [[[u0, w1], [u1, w1], [u1, w0], [u0, w0]], [[u0 + c, w1 - c], [u1 - c, w1 - c], [u1 - c, w0 + c], [u0 + c, w0 + c]]];
    a.forEach(([p, q], i) => {
      const j = (i + 1) % 4;
      put([[p, y1, q], [a[j][0], y1, a[j][1]], [b[j][0], y2, b[j][1]], [b[i][0], y2, b[i][1]]], K.STONE);
    });
    put(b.map(([p, q]) => [p, y2, q]), K.STONE);
    wall(u0 + 0.12, u1 - 0.12, y1 - 0.42, y1 - 0.35, w1 - 0.045, K.STRIP, false);
  }
  // The mouth, and pale piers across it.
  const [m0, m1, v0, v1, mw] = MOUTH;
  wall(m0, m1, v0, v1, mw, K.MOUTH, [false, true, false, true], [[m0, v0], [m1, v0], [m1, v1], [m0, v1]]);
  for (const s of [-1, 1]) wall(s > 0 ? m1 : -TOWER[0], s > 0 ? TOWER[0] : m0, ACADEMY[1], v1, mw, K.SLAB, false);
  for (const u of [-9.45, -5.7, -1.9, 1.9, 5.7, 9.45]) block(u - 0.17, u + 0.17, LANDING, v1, mw, mw + 0.24, K.FIN);
  // The great lintel, the name on it, a red line under it and light over it.
  block(-TOWER[0], TOWER[0], v1, 8.7, 0.6, 2.15, K.FRAME);
  wall(-TOWER[0], TOWER[0], v1 - 0.11, v1, 2.17, K.EDGE, false);
  put([[-9.7, v1 - 0.02, 1.35], [9.7, v1 - 0.02, 1.35], [9.7, v1 - 0.02, 1.6], [-9.7, v1 - 0.02, 1.6]].reverse(), K.LAMP, false);
  picture("arasaka", "north", -6.2, 7.3, 2.19, 1.36, K.WORD);
  picture("academy", "north", 6.2, 7.3, 2.19, 1.36, K.WORD);
  picture("mark", "north", 0, 7.3, 2.19, 2.3, K.MARK);
  // Over it: a bare slab, pale fins up it, the classroom's window across.
  wall(-TOWER[0], TOWER[0], 8.7, TOP, 1.3, K.SLAB, [false, false, true, false]);
  put([[-TOWER[0], TOP, 1.3], [TOWER[0], TOP, 1.3], [TOWER[0], TOP, -2], [-TOWER[0], TOP, -2]], K.SLAB);
  const [c0, c1, d0, d1, cw] = CLASS;
  wall(c0, c1, d0, d1, cw, K.CLASS, false);
  block(c0 - 0.2, c1 + 0.2, d0 - 0.18, d0, 1.3, 1.75, K.FIN);
  block(c0 - 0.2, c1 + 0.2, d1, d1 + 0.18, 1.3, 1.75, K.FIN);
  for (let i = 0; i < 11; i++) {
    const u = -9.7 + i * 1.94;
    block(u - 0.1, u + 0.1, d1 + 0.18, TOP - 0.6 - 0.35 * Math.abs(i - 5), 1.3, 1.85, K.FIN);
    if (i % 2 === 0) block(u - 0.05, u + 0.05, d0, d1, 1.42, 1.52, K.METAL);
    block(u - 0.1, u + 0.1, 8.7, d0 - 0.18, 1.3, 1.85, K.FIN);
  }
  // Its two towers: black, leaning back as they climb, a pale edge toward the
  // hall, and down each a red banner with the mark on it.
  for (const s of [-1, 1]) {
    const [a, b, tall] = TOWER;
    const [n0, n1] = [2.35, 1.95];
    const f = (pts, k, lines, uv) => (s > 0 ? put(pts, k, lines, uv) : put([...pts].reverse().map(([u, v, w]) => [-u, v, w]), k, Array.isArray(lines) ? [lines[2], lines[1], lines[0], lines[3]] : lines, uv && [...uv].reverse()));
    f([[a, 0.15, n0], [b, 0.15, n0], [b, tall, n1], [a, tall, n1]], K.SLAB);
    f([[a, tall, n1], [b, tall, n1], [b, tall + 0.5, 0], [a, tall + 0.5, 0]], K.SLAB);
    f([[a, 0.15, 0.2], [a, 0.15, n0], [a, tall, n1], [a, tall, 0.2]], K.SLAB);
    f([[b, 0.15, n0], [b, 0.15, -1], [b, tall, -1], [b, tall, n1]], K.SLAB);
    f([[a - 0.42, 0.15, n0 + 0.12], [a, 0.15, n0 + 0.12], [a, tall + 0.7, n1 + 0.12], [a - 0.42, tall + 0.7, n1 + 0.12]], K.FIN);
    f([[a - 0.42, 0.15, 0.4], [a - 0.42, 0.15, n0 + 0.12], [a - 0.42, tall + 0.7, n1 + 0.12], [a - 0.42, tall + 0.7, 0.4]], K.FIN);
    const out = (v) => n0 + ((n1 - n0) * (v - 0.15)) / (tall - 0.15) + 0.1;
    const mid = (a + b) / 2;
    const flag = [[mid - 1.35, 5.1], [mid, 4.35], [mid + 1.35, 5.1], [mid + 1.35, 13.6], [mid - 1.35, 13.6]];
    f(flag.map(([u, v]) => [u, v, out(v)]), K.BANNER, true, flag.map(([u, v]) => [u - mid, v - 11]));
    picture("mark", "north", s * mid, 11.1, out(9.9) + 0.03, 2.1, K.BADGE);
    f([[mid - 1.5, 13.6, out(13.6) + 0.1], [mid + 1.5, 13.6, out(13.6) + 0.1], [mid + 1.5, 13.76, out(13.76) + 0.1], [mid - 1.5, 13.76, out(13.76) + 0.1]], K.LAMP, false);
  }
}

/** A tree: clumps of leaves on a bent trunk, `tall` over its foot. */
function tree(leaves, m, [x, y, z], tall, seed) {
  const roll = (i) => {
    const s = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    return s - Math.floor(s);
  };
  const crown = tall * 0.36;
  const heart = [x + (roll(1) - 0.5) * 0.3, y + tall - crown, z + (roll(2) - 0.5) * 0.2];
  // The trunk, in two bends, and two limbs off it.
  const bar = ([ax, ay, az], [bx, by, bz], r0, r1) => {
    const ring = (cx, cy, cz, r) => [[cx - r, cy, cz + r], [cx + r, cy, cz + r], [cx + r, cy, cz - r], [cx - r, cy, cz - r]];
    const [a, b] = [ring(ax, ay, az, r0), ring(bx, by, bz, r1)];
    a.forEach((p, i) => m.face([p, a[(i + 1) % 4], b[(i + 1) % 4], b[i]], K.TRUNK, [false, true, false, true]));
  };
  const fork = [x + (roll(3) - 0.5) * 0.25, y + tall * 0.42, z];
  bar([x, y, z], fork, 0.075, 0.055);
  bar(fork, heart, 0.05, 0.03);
  bar(fork, [heart[0] - crown * 0.6, heart[1] - 0.1, heart[2]], 0.035, 0.02);
  bar(fork, [heart[0] + crown * 0.62, heart[1] + 0.1, heart[2]], 0.035, 0.02);
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4 + roll(i + 4) * 0.8;
    const far = i ? crown * (0.42 + 0.3 * roll(i + 11)) : 0;
    const r = crown * (i ? 0.44 + 0.2 * roll(i + 21) : 0.66);
    leaves.push([heart[0] + Math.cos(a) * far, heart[1] + (roll(i + 31) - 0.35) * crown * 0.75, heart[2] + Math.sin(a) * far * 0.62, r, seed * 7 + i]);
  }
}

/** All the clumps as one geometry, to go with the faces. */
function foliage(leaves) {
  const ball = new THREE.IcosahedronGeometry(1, 1).attributes.position;
  const n = leaves.length * ball.count;
  const [position, normal, aKind, aAt, aInk] = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n).fill(K.LEAF), new Float32Array(n * 2), new Float32Array(n).fill(99)];
  leaves.forEach(([x, y, z, r, seed], i) => {
    for (let j = 0; j < ball.count; j++) {
      const at = (i * ball.count + j) * 3;
      const [a, b, c] = [ball.getX(j), ball.getY(j), ball.getZ(j)];
      const rough = r * (0.92 + 0.16 * Math.abs(Math.sin(a * 5.1 + b * 7.3 + c * 3.7 + seed)));
      position.set([x + a * rough, y + b * rough * 0.82, z + c * rough], at);
      normal.set([a, b, c], at);
      aAt.set([seed, b], (at / 3) * 2);
    }
  });
  const g = new THREE.BufferGeometry();
  for (const [name, data, size] of [["position", position, 3], ["normal", normal, 3], ["aKind", aKind, 1], ["aAt", aAt, 2], ["aInk", aInk, 1]]) g.setAttribute(name, new THREE.BufferAttribute(data, size));
  return g;
}

function beds(own, leaves) {
  const { m, block, wall } = own;
  // Before the towers, in two steps, a tube along the foot of each.
  for (const [u0, u1, w0, w1, tall] of BEDS) {
    const [y0, y1] = [ACADEMY[1], ACADEMY[1] + tall];
    block(u0, u1, y0, y1, w1 - 0.16, w1, K.STONE);
    for (const u of [u0, u1 - 0.16]) block(u, u + 0.16, y0, y1, w0, w1 - 0.16, K.STONE);
    block(u0 + 0.16, u1 - 0.16, y0, y1 - 0.12, w0, w1 - 0.16, K.SOIL, false);
    wall(u0 + 0.3, u0 + 2.1, y0 + 0.07, y0 + 0.13, w1 + 0.012, K.STRIP, false);
    wall(u1 - 1.2, u1 - 0.3, y0 + 0.07, y0 + 0.13, w1 + 0.012, K.STRIP, false);
    [0.24, 0.76].forEach((t, i) => tree(leaves, m, place(u0 + (u1 - u0) * t, y1 - 0.12, (w0 + w1) / 2 + 0.1), 3.3 + 0.7 * i, u0 + 20 + i));
    for (let i = 0; i < 7; i++) leaves.push([...place(u0 + 0.45 + (i * (u1 - u0 - 0.9)) / 6, y1 + 0.02, w1 - 0.38 - 0.14 * (i % 2)), 0.33 + 0.07 * (i % 3), i + u0]);
  }
  // Down the kerb: a stone trough, its light, a tree.
  KERB.forEach((x, i) => {
    const [y, z] = [ACADEMY[1], -320.45];
    boxAt(m, x - 1.5, y, z - 0.42, x + 1.5, y + 0.6, z + 0.42, K.STONE);
    boxAt(m, x - 1.36, y + 0.6, z - 0.28, x + 1.36, y + 0.61, z + 0.28, K.SOIL, false);
    for (const s of [-1, 1]) boxAt(m, x - 1.1, y + 0.08, z + s * 0.43 - 0.005, x + 1.1 - 0.5 * (i % 3), y + 0.14, z + s * 0.43 + 0.005, K.STRIP, false);
    tree(leaves, m, [x + 0.2, y + 0.55, z], 3.6 + 0.35 * (i % 3), x);
    for (const a of [-1.0, -0.45, 0.85]) leaves.push([x + a, y + 0.66, z, 0.25 + 0.05 * ((i + a * 4) % 2), a + x]);
  });
}

/** A gate over the boulevard at `x`: two legs, a tie, a great beam that
 *  stands out past them, and the name hung between for either way. */
function gate(own, x) {
  const { m, picture } = own;
  const [south, north] = LEGS;
  for (const [z, s] of [[south, 1], [north, -1]]) {
    // (Leaning in a little as they climb.)
    const ring = (y, r, d, lean) => [[x - r, y, z - s * lean + d], [x + r, y, z - s * lean + d], [x + r, y, z - s * lean - d], [x - r, y, z - s * lean - d]];
    const [a, b] = [ring(0.05, 0.52, 0.46, 0), ring(12, 0.4, 0.36, 0.22)];
    a.forEach((p, i) => m.face([p, a[(i + 1) % 4], b[(i + 1) % 4], b[i]], K.BLACK));
    for (const t of [-1, 1]) {
      const face = [[x + t * 0.53, 0.9, z - 0.07], [x + t * 0.53, 0.9, z + 0.07], [x + t * 0.455, 8.5, z + 0.07 - s * 0.15], [x + t * 0.455, 8.5, z - 0.07 - s * 0.15]];
      m.face(t < 0 ? face : face.reverse(), K.EDGE, false);
    }
    boxAt(m, x - 0.62, 0.05, z - 0.56, x + 0.62, 0.62, z + 0.56, K.STONE);
  }
  const [z0, z1] = [north, south];
  boxAt(m, x - 0.26, 8.55, z0 - 0.9, x + 0.26, 9.0, z1 + 0.9, K.BLACK);
  boxAt(m, x - 0.2, 9.0, z0 + 0.6, x + 0.2, 11.7, z1 - 0.6, K.FRAME);
  // The beam: its ends cut on the slant, a pale cap along its top.
  const beam = (r, y0, y1, a, b, k) => {
    const [p, q] = [[z0 - a, z1 + a], [z0 - b, z1 + b]];
    m.face([[x - r, y0, p[0]], [x - r, y0, p[1]], [x - r, y1, q[1]], [x - r, y1, q[0]]], k);
    m.face([[x + r, y0, p[1]], [x + r, y0, p[0]], [x + r, y1, q[0]], [x + r, y1, q[1]]], k);
    m.face([[x - r, y0, p[1]], [x + r, y0, p[1]], [x + r, y1, q[1]], [x - r, y1, q[1]]], k);
    m.face([[x + r, y0, p[0]], [x - r, y0, p[0]], [x - r, y1, q[0]], [x + r, y1, q[0]]], k);
    m.face([[x - r, y1, q[1]], [x + r, y1, q[1]], [x + r, y1, q[0]], [x - r, y1, q[0]]], k);
    m.face([[x + r, y0, p[1]], [x - r, y0, p[1]], [x - r, y0, p[0]], [x + r, y0, p[0]]], k);
  };
  beam(0.58, 11.7, 12.7, 1.5, 2.1, K.BLACK);
  beam(0.68, 12.7, 12.95, 2.1, 2.3, K.FIN);
  for (const t of [-1, 1]) {
    boxAt(m, x + t * 0.59 - 0.02, 11.74, z0 - 1.2, x + t * 0.59 + 0.02, 11.86, z1 + 1.2, K.EDGE, false);
    const looks = t < 0 ? "west" : "east";
    const mid = (z0 + z1) / 2;
    picture("mark", looks, mid, 10.35, x + t * 0.23, 2.3, K.MARK);
    // (The name to whoever is coming; the mark alone to whoever is between.)
    if (t < 0 !== x < ACADEMY[0]) continue;
    picture("arasaka", looks, mid + (t < 0 ? -5.35 : 5.35), 10.35, x + t * 0.23, 1.55, K.WORD, 7.4);
    picture("academy", looks, mid + (t < 0 ? 5.35 : -5.35), 10.35, x + t * 0.23, 1.55, K.WORD, 7.4);
  }
}

function street(own) {
  const { m, picture } = own;
  // Banners from the viaduct, over the pavement before the school.
  for (const x of [224.2, 235.4]) {
    const [z0, z1] = [-319.4, -317.55];
    boxAt(m, x - 0.36, 11.9, z0, x + 0.36, 18.2, z1, K.BLACK);
    for (const t of [-1, 1]) {
      const [a, b] = t < 0 ? [z0, z1] : [z1, z0];
      const mid = (z0 + z1) / 2;
      const pts = [[a, 12.3], [mid, 11.6], [b, 12.3], [b, 16.1], [a, 16.1]];
      m.face(pts.map(([z, y]) => [x + t * 0.4, y, z]), K.BANNER, true, pts.map(([z, y]) => [(z - mid) * -t, y - 14.2]));
      picture("mark", t < 0 ? "west" : "east", mid, 14.3, x + t * 0.43, 1.35, K.BADGE);
    }
  }
  // Pillars at the kerb: black, a name up each for either way, its foot lit.
  for (const [x, name] of PILLARS) {
    const [y, z] = [ACADEMY[1], -320.45];
    boxAt(m, x - 0.24, y, z - 0.52, x + 0.24, y + 0.3, z + 0.52, K.STONE);
    boxAt(m, x - 0.16, y + 0.3, z - 0.46, x + 0.16, y + 4.75, z + 0.46, K.BLACK);
    boxAt(m, x - 0.2, y + 4.75, z - 0.5, x + 0.2, y + 4.83, z + 0.5, name === "ARASAKA" ? K.EDGE : K.LAMP, false);
    for (const t of [-1, 1]) {
      // (Read upward, its head to the left.)
      const [a, b] = [0.27, 1.95];
      const [mid, face] = [y + 2.5, x + t * 0.18];
      const pts = [[a, -b], [a, b], [-a, b], [-a, -b]].map(([p, q]) => [face, mid + q, z - t * p]);
      m.face(pts, K.WORD, false, cut(name.toLowerCase()));
      const line = [[0.41, -2.05], [0.41, 2.05], [0.38, 2.05], [0.38, -2.05]].map(([p, q]) => [face, mid + q, z - t * p]);
      m.face(line, name === "ARASAKA" ? K.EDGE : K.LINE, false);
    }
  }
  // Masts down the median: an arm over each carriageway, a tube under it, and
  // hung from it, to whoever drives at it, whose street it is.
  for (const [x, ...names] of MASTS) {
    boxAt(m, x - 0.3, 0.1, -330.3, x + 0.3, 1.1, -329.7, K.STONE);
    boxAt(m, x - 0.11, 1.1, -330.11, x + 0.11, 9.7, -329.89, K.METAL);
    for (const s of [-1, 1]) {
      const [a, b] = [-330 + s * 0.11, -330 + s * 6.6];
      const pts = [[a, 9.2], [b, 10.15], [b, 10.3], [a, 9.6]];
      const side = (t) => {
        const f = pts.map(([z, y]) => [x + t * 0.09, y, z]);
        m.face(s * t < 0 ? f : f.reverse(), K.METAL);
      };
      side(-1);
      side(1);
      const top = [[x - 0.09, 9.6, a], [x + 0.09, 9.6, a], [x + 0.09, 10.3, b], [x - 0.09, 10.3, b]];
      m.face(s > 0 ? top.reverse() : top, K.METAL);
      const under = [[x - 0.12, 9.3, a + s * 0.7], [x + 0.12, 9.3, a + s * 0.7], [x + 0.12, 10.12, b], [x - 0.12, 10.12, b]];
      m.face(s > 0 ? under : under.reverse(), K.LAMP, false);
      const name = names[s > 0 ? 0 : 1];
      if (!name) continue;
      const [z0, z1] = [-330 + s * 0.75, -330 + s * 6.05].sort((p, q) => p - q);
      boxAt(m, x - 0.1, 7.72, z0, x + 0.1, 8.82, z1, K.BLACK);
      const t = s > 0 ? -1 : 1;
      boxAt(m, x + t * 0.11 - 0.01, 7.74, z0, x + t * 0.11 + 0.01, 7.82, z1, K.LINE, false);
      picture(name.toLowerCase(), s > 0 ? "west" : "east", (z0 + z1) / 2, 8.33, x + t * 0.13, 0.66, K.WORD, 4.6);
      for (const z of [z0 + 0.5, z1 - 0.5]) boxAt(m, x - 0.03, 8.82, z - 0.03, x + 0.03, 9.75, z + 0.03, K.METAL, false);
    }
  }
}

// A long black saloon in ribs from its nose: x along it, then the sill, the
// belt and the deck, each [half width, height].
const RIBS = [
  [2.85, [0.86, 0.34], [0.93, 0.62], [0.84, 0.7]], [2.5, [0.96, 0.24], [0.99, 0.72], [0.88, 0.79]], [1.15, [0.98, 0.22], [1.0, 0.8], [0.9, 0.9]],
  [-1.75, [0.98, 0.22], [1.0, 0.86], [0.9, 0.96]], [-2.55, [0.97, 0.26], [0.98, 0.84], [0.87, 0.93]], [-2.85, [0.9, 0.36], [0.92, 0.78], [0.82, 0.86]],
];
function car(m, [x, z]) {
  // Its nose to the west: along it is -x, its left flank to the south.
  const put = (pts, k, lines = true) => m.face(pts.map(([a, y, b]) => [x - a, y, z + b]), k, lines, pts.map(([a, y]) => [a, y]));
  const both = (pts, k, lines = true) => {
    put(pts.map(([a, y, b]) => [a, y, -b]), k, lines);
    const n = pts.length;
    put([...pts].reverse(), k, Array.isArray(lines) ? lines.map((_, j) => lines[(2 * n - 2 - j) % n]) : lines);
  };
  const last = RIBS.length - 2;
  for (let i = 0; i <= last; i++) {
    const [a, sa, ba, da] = RIBS[i];
    const [b, sb, bb, db] = RIBS[i + 1];
    const c = (p, q) => [q, p[1], p[0]];
    // (Seen from its right, the nose is on the right.)
    both([c(sb, b), c(sa, a), c(ba, a), c(bb, b)], K.BODY, [true, i === 0, true, i === last]);
    both([c(bb, b), c(ba, a), c(da, a), c(db, b)], K.BODY, [false, i === 0, true, i === last]);
    if (i !== 2) put([[a, da[1], da[0]], [a, da[1], -da[0]], [b, db[1], -db[0]], [b, db[1], db[0]]], K.BODY, [i === 0, false, i === last || i === 1, false]);
  }
  const end = ([a, s, b, d], t, k) => {
    const f = [[a, s[1], s[0]], [a, s[1], -s[0]], [a, b[1], -b[0]], [a, d[1], -d[0]], [a, d[1], d[0]], [a, b[1], b[0]]];
    put(t > 0 ? f.reverse() : f, k);
  };
  end(RIBS[0], 1, K.BODY);
  end(RIBS.at(-1), -1, K.BODY);
  // The cabin: glass all round, a roof with a pale line along it.
  const [f0, f1, r1, r0] = [[1.15, 0.9, 0.86], [0.2, 1.38, 0.66], [-1.35, 1.4, 0.66], [-1.95, 0.95, 0.85]];
  both([r0, f0, f1, r1], K.GLASS);
  const flat = ([a, y, b]) => [a, y, -b];
  put([f0, flat(f0), flat(f1), f1].reverse(), K.GLASS);
  put([r0, flat(r0), flat(r1), r1], K.GLASS);
  put([f1, flat(f1), flat(r1), r1].reverse(), K.BODY);
  const plate = (a0, a1, y0, y1, b0, b1, k, t) => {
    const f = [[a0, y0, b0], [a0, y0, b1], [a1, y1, b1], [a1, y1, b0]];
    put(t > 0 ? f : f.reverse(), k, false);
  };
  plate(2.87, 2.87, 0.53, 0.6, -0.86, 0.86, K.HEAD, 1);
  plate(-2.87, -2.87, 0.64, 0.72, -0.86, 0.86, K.TAIL, -1);
  for (const s of [1, -1]) {
    // Its sill lit red, as Arasaka's are.
    const sill = [[-1.5, 0.255, s * 0.992], [1.3, 0.255, s * 0.992], [1.3, 0.295, s * 0.995], [-1.5, 0.295, s * 0.995]];
    put(s < 0 ? sill : sill.reverse(), K.TAIL, false);
    for (const a of [1.75, -1.85]) {
      const [N, r] = [14, 0.36];
      const ring = Array.from({ length: N }, (_, i) => [Math.cos((i / N) * Math.PI * 2) * r, Math.sin((i / N) * Math.PI * 2) * r]);
      const disc = (b, q, k) => {
        const f = ring.map(([p, y]) => [a + p * q, r + y * q, s * b]);
        put(s < 0 ? f : f.reverse(), k, k === K.TYRE);
      };
      disc(1.005, 1, K.TYRE);
      disc(1.02, 0.62, K.HUB);
    }
  }
}

/** Everything that stands still, in one draw, a piece at a time: it is made
 *  in steps so that no one of them is felt (academy.js). */
export function* academyModel() {
  const own = kit();
  const leaves = [];
  front(own);
  yield;
  beds(own, leaves);
  yield;
  for (const x of GATES) gate(own, x);
  street(own);
  yield;
  for (const at of CARS) car(own.m, at);
  const solid = own.m.done();
  yield;
  const g = mergeGeometries([solid, foliage(leaves)]);
  g.computeBoundingSphere();
  return g;
}
