// src/world/inside/class-room.js: a class at Arasaka Academy: a black hall as high
// as a house, ribbed, glass down both sides of it; the dark floor let into the
// middle with a line of light round it, and twenty seats lying back on that,
// all of them toward the teacher.
//
// Told from the open floor behind the seats (class-places.js).
import { DAVIDS, GLASS, HALL, PAN, PIT, SEATS } from "./class-places.js";
import { CUTS } from "./class-paint.js";
import { build } from "./kit.js";
import { cornersOf } from "./sheet.js";

export const KINDS = ["FLOOR", "PIT", "STEP", "EDGE", "WALL", "RIB", "ROOF", "VIEW", "FRAME", "SHELL", "PAD", "METAL", "LIGHT", "MARK", "NAME", "SCREEN", "DOOR", "HOLO"];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const { x: X, back: Z0, front: Z1, tall: H } = HALL;

/** The pit's outline, `d` further out: its corners, the way round. */
export function outline(d = 0) {
  const [x, z0, z1, c] = [PIT.x + d, PIT.z0 - d, PIT.z1 + d, PIT.cut + d * 0.41];
  // (A step in at the middle of its near side, as if there were a way in.)
  return [[-x, z1 - c], [-x + c, z1], [-2.2 - d * 0.4, z1], [-1.5 - d * 0.4, z1 + 0.7], [1.5 + d * 0.4, z1 + 0.7], [2.2 + d * 0.4, z1], [x - c, z1], [x, z1 - c], [x, z0 + c], [x - c, z0], [-x + c, z0], [-x, z0 + c]];
}

export function* classRoom(at) {
  const m = build(at);
  const flat = (y, x0, x1, z0, z1, k, up = true) => m.quad(up ? [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]] : [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], k);
  flat(0, -X, X, Z0, Z1, K.FLOOR);
  flat(H, -X, X, Z0, Z1, K.ROOF, false);
  m.quad([[-X, 0, Z0], [X, 0, Z0], [X, H, Z0], [-X, H, Z0]], K.WALL);
  m.quad([[X, 0, Z1], [-X, 0, Z1], [-X, H, Z1], [X, H, Z1]], K.WALL);
  // The pit: its own floor laid a hair over the hall's, two black steps round it
  // and the light between them.
  const round = (d0, y0, d1, y1, k) => { const [a, b] = [outline(d0), outline(d1)]; a.forEach((p, i) => { const j = (i + 1) % a.length; const q = Math.hypot(a[j][0] - p[0], a[j][1] - p[1]); m.quad([[p[0], y0, p[1]], [a[j][0], y0, a[j][1]], [b[j][0], y1, b[j][1]], [b[i][0], y1, b[i][1]]], k, [[0, 0], [q, 0], [q, 1], [0, 1]]); }); };
  const pit = outline(0);
  for (let i = 1; i + 1 < pit.length; i++) m.quad([[pit[0][0], 0.012, pit[0][1]], [pit[i][0], 0.012, pit[i][1]], [pit[i + 1][0], 0.012, pit[i + 1][1]], [pit[0][0], 0.012, pit[0][1]]], K.PIT, [pit[0], pit[i], pit[i + 1], pit[0]]);
  round(0.09, 0.016, 0, 0.016, K.EDGE);
  round(0.55, 0.014, 0.09, 0.014, K.STEP);
  yield;

  // ---- the glass, down both sides, and what holds it
  for (const s of [-1, 1]) {
    const q = (y0, y1, z0, z1, k, x = X, t = null) => m.quad(s < 0 ? [[-x, y0, z1], [-x, y0, z0], [-x, y1, z0], [-x, y1, z1]] : [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], k, t);
    q(0, GLASS.low, Z0, Z1, K.WALL);
    q(GLASS.high, H, Z0, Z1, K.WALL);
    q(GLASS.low, GLASS.high, Z0, GLASS.z0, K.WALL);
    q(GLASS.low, GLASS.high, GLASS.z1, Z1, K.WALL);
    q(GLASS.low, GLASS.high, GLASS.z0, GLASS.z1, K.VIEW, X + 0.5, s < 0 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[1, 0], [0, 0], [0, 1], [1, 1]]);
    m.quad(s < 0 ? [[-X - 0.5, GLASS.low, GLASS.z1], [-X, GLASS.low, GLASS.z1], [-X, GLASS.low, GLASS.z0], [-X - 0.5, GLASS.low, GLASS.z0]] : [[X, GLASS.low, GLASS.z1], [X + 0.5, GLASS.low, GLASS.z1], [X + 0.5, GLASS.low, GLASS.z0], [X, GLASS.low, GLASS.z0]], K.FRAME);
    for (let i = 0; i <= 5; i++) { const z = GLASS.z0 + ((GLASS.z1 - GLASS.z0) * i) / 5; m.block([Math.min(s * X, s * (X + 0.3)), GLASS.low, z - 0.09], [Math.max(s * X, s * (X + 0.3)), GLASS.high, z + 0.09], K.FRAME); }
    // A shelf of light under it, a rail, and great black ribs over it that lean in.
    m.block([Math.min(s * X, s * (X - 0.5)), 0, Z0], [Math.max(s * X, s * (X - 0.5)), 0.5, Z1], K.RIB, { sides: "xXY" });
    m.block([Math.min(s * (X - 0.5), s * (X - 0.54)), 0.32, GLASS.z0], [Math.max(s * (X - 0.5), s * (X - 0.54)), 0.38, GLASS.z1], K.LIGHT, { lined: false });
    for (let z = Z0 + 0.4; z < Z1; z += 1.9) {
      const [a, b] = [z, z + 1.55];
      const P = (x, y, w) => [s * x, y, w];
      const [p, r] = [[X - 0.02, 6.25], [X - 2.3, H]];
      const face = [P(p[0], p[1], a), P(p[0], p[1], b), P(r[0], r[1], b), P(r[0], r[1], a)];
      m.face(s > 0 ? face : [...face].reverse(), K.RIB);
      for (const w of [a, b]) { const e = [P(p[0], p[1], w), P(r[0], r[1], w), P(X, H, w)]; m.face(w === a ? e : [...e].reverse(), K.RIB); }
    }
  }
  yield;
  // The far wall behind the teacher: panels to the roof, a line of light up each.
  for (let i = 0; i < 9; i++) {
    const x = -X + 0.3 + i * 2.38;
    m.block([x, 0, Z0], [x + 2.0, H, Z0 + 0.35], K.RIB, { sides: "xXZ" });
    m.block([x + 2.12, 0.4, Z0 + 0.02], [x + 2.2, H - 1, Z0 + 0.06], K.LIGHT, { lined: false, sides: "Z" });
  }
  // Where it stands: a round plate, two rings of light let into it.
  m.tube([[0, 0, -13.1, 3.1], [0, 0.16, -13.1, 3.0]], 3, K.RIB, 28);
  m.tube([[0, 0.16, -13.1, 2.7], [0, 0.18, -13.1, 2.7]], 2.7, K.HOLO, 28);
  // Beams overhead, and lamps in them that are kept low.
  for (const z of [-11, -6.4, -1.8, 2.8]) {
    m.block([-X + 2.2, H - 0.7, z - 0.25], [X - 2.2, H, z + 0.25], K.RIB, { sides: "yzZ" });
    for (const x of [-5, 0, 5]) m.block([x - 1.1, H - 0.72, z - 0.05], [x + 1.1, H - 0.7, z + 0.05], K.LIGHT, { lined: false, sides: "y" });
  }
  yield;

  // ---- the seats: a shell on one leg, lying back; a mark on the floor by each
  for (const [i, [x, z]] of SEATS.entries()) {
    m.tube([[x, 0.012, z, 0.36], [x, 0.05, z, 0.34], [x, 0.09, z, 0.08], [x, PAN - 0.1, z, 0.07]], 0.1, K.METAL, 12);
    m.slab([x, PAN - 0.02, z + 0.26], [x, PAN + 0.02, z - 0.3], 0.58, 0.12, K.PAD);
    m.slab([x, PAN + 0.02, z - 0.3], [x, PAN - 0.16, z - 0.86], 0.46, 0.09, K.PAD);
    m.slab([x, PAN - 0.02, z + 0.24], [x, PAN + 0.56, z + 0.66], 0.6, 0.13, K.PAD);
    // The head of it: wide, black, six-sided, a red seam down it.
    const [hy, hz] = [PAN + 0.78, z + 0.84];
    const six = (out) => [[-0.2, -0.3], [0.2, -0.3], [0.34, -0.06], [0.34, 0.2], [0.2, 0.34], [-0.2, 0.34], [-0.34, 0.2], [-0.34, -0.06]].map(([u, v]) => [x + u, hy + v * 0.86 - out * 0.5, hz + v * 0.5 + out * 0.86]);
    const [fr, bk] = [six(0), six(0.1)];
    m.face([...fr].reverse(), K.SHELL);
    m.face(bk, K.SHELL);
    for (let j = 0; j < 8; j++) { const q = (j + 1) % 8; m.quad([fr[j], fr[q], bk[q], bk[j]], K.SHELL); }
    for (const s of [-1, 1]) m.slab([x + s * 0.36, PAN + 0.24, z + 0.36], [x + s * 0.36, PAN + 0.2, z - 0.22], 0.1, 0.06, K.SHELL);
    m.quad([[x - 0.95, 0.02, z + 1.05], [x + 0.95, 0.02, z + 1.05], [x + 0.95, 0.02, z - 1.05], [x - 0.95, 0.02, z - 1.05]], K.MARK, [[-1, 1], [1, 1], [1, -1], [-1, -1]]);
    if (i % 5 === 4) yield;
  }
  // His, that nobody has cleaned: a wreath hung on it, its light on.
  const [dx, dz] = DAVIDS;
  m.tube(Array.from({ length: 13 }, (_, i) => { const a = -2.4 + (i / 12) * 4.8; return [dx + 0.11 * Math.sin(a), PAN + 0.12, dz + 0.02 - 0.12 * Math.cos(a)]; }), 0.016, K.METAL, 6);
  m.ball([dx + 0.1, PAN + 0.13, dz - 0.05], [0.024, 0.024, 0.024], K.LIGHT, 8, 5);

  // ---- the doors, behind one's back, and the Academy's mark over them
  m.block([-1.7, 0, Z1 - 0.2], [1.7, 3.3, Z1], K.FRAME, { sides: "xXYz" });
  for (const [a, b] of [[-1.5, -0.03], [0.03, 1.5]]) m.block([a, 0.02, Z1 - 0.27], [b, 3.1, Z1 - 0.2], K.DOOR, { sides: "xXYz" });
  m.block([-0.02, 0.02, Z1 - 0.24], [0.02, 3.1, Z1 - 0.21], K.LIGHT, { lined: false, sides: "z" });
  const sign = (name, x, y, wide) => { const [, , w, h] = CUTS[name]; const [a, b] = [wide / 2, (wide * h) / w / 2]; m.quad([[x + a, y - b, Z1 - 0.03], [x - a, y - b, Z1 - 0.03], [x - a, y + b, Z1 - 0.03], [x + a, y + b, Z1 - 0.03]], K.NAME, cornersOf(CUTS, name)); };
  sign("mark", 0, 6.4, 2.6);
  sign("arasaka", 0, 4.62, 4.4);
  sign("academy", 0, 3.96, 3.0);
  // Either side of them, what the far wall has: panels to the roof, a line of light
  // up each.
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const [a, b] = [2.75 + i * 2.08, 4.6 + i * 2.08];
    m.block([Math.min(s * a, s * b), 0, Z1 - 0.32], [Math.max(s * a, s * b), H, Z1], K.RIB, { sides: "xXz" });
    m.block([s * (a - 0.13) - 0.04, 0.4, Z1 - 0.06], [s * (a - 0.13) + 0.04, H - 1, Z1 - 0.02], K.LIGHT, { lined: false, sides: "z" });
  }
  // By the doors: where one logs in.
  for (const s of [-1, 1]) {
    m.block([s * 4.1 - 0.25, 0, 5.2], [s * 4.1 + 0.25, 1.05, 5.6], K.RIB);
    m.face([[s * 4.1 - 0.42, 1.05, 5.08], [s * 4.1 + 0.42, 1.05, 5.08], [s * 4.1 + 0.42, 1.36, 5.72], [s * 4.1 - 0.42, 1.36, 5.72]].reverse(), K.FRAME);
    m.quad([[s * 4.1 + 0.36, 1.085, 5.12], [s * 4.1 - 0.36, 1.085, 5.12], [s * 4.1 - 0.36, 1.36, 5.68], [s * 4.1 + 0.36, 1.36, 5.68]].reverse(), K.SCREEN, [...cornersOf(CUTS, "lesson")].reverse());
  }
  return m.done();
}
