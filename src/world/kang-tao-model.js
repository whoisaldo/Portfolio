// src/world/kang-tao-model.js: Kang Tao's tower, as the city knows it: two
// dark ribbed slabs standing open like a book, an orange spine of ribbed
// panels down the fold, the name in white across the foot of it, tall windows
// lit gold to either side, palms and two pillars at the kerb.
//
// Built over the block at the end of the boulevard, which it hides.
import { sheet } from "./trauma.js";
import { CUTS, SHEET } from "./kang-tao-paint.js";
import { DOOR, FOOT, PALMS, PILLARS, SIGN, SLAB, SPINE, TOWER, place } from "./kang-tao-places.js";

export const KINDS = ["RIB", "SPINE", "ORANGE", "GOLD", "STEEL", "HALL", "DARK", "WORD", "LINE", "SCREEN_GUN", "SCREEN_SAYS", "LAMP", "TRUNK", "FROND"];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));

const cut = (name) => {
  const [x, y, w, h] = CUTS[name];
  const [u0, u1, v0, v1] = [x / SHEET[0], (x + w) / SHEET[0], 1 - (y + h) / SHEET[1], 1 - y / SHEET[1]];
  return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
};
export const shapeOf = (name) => CUTS[name][2] / CUTS[name][3];

function kit() {
  const m = sheet();
  /** A face in the front's own terms, seen from the road; `s` -1 for the same
   *  on the north side. */
  const put = (pts, k, lines = true, uv = pts.map(([u, v]) => [u, v]), s = 1) => {
    if (s < 0) {
      pts = [...pts].reverse().map(([u, v, w]) => [-u, v, w]);
      uv = [...uv].reverse();
      if (Array.isArray(lines)) lines = [lines[2], lines[1], lines[0], lines[3]];
    }
    m.face(pts.map((p) => place(...p)), k, lines, uv);
  };
  const wall = (u0, u1, v0, v1, w, k, lines, uv, s) => put([[u0, v0, w], [u1, v0, w], [u1, v1, w], [u0, v1, w]], k, lines, uv, s);
  /** A box: its front, two sides, top and underside. */
  const block = (u0, u1, v0, v1, w0, w1, k, { lines = true, under = k, side = k } = {}) => {
    wall(u0, u1, v0, v1, w1, k, lines);
    const at = (a, b) => [[a, v0], [b, v0], [b, v1], [a, v1]];
    put([[u1, v0, w1], [u1, v0, w0], [u1, v1, w0], [u1, v1, w1]], side, lines, at(w1, w0));
    put([[u0, v0, w0], [u0, v0, w1], [u0, v1, w1], [u0, v1, w0]], side, lines, at(w0, w1));
    put([[u0, v1, w1], [u1, v1, w1], [u1, v1, w0], [u0, v1, w0]], side, lines, [[u0, w1], [u1, w1], [u1, w0], [u0, w0]]);
    put([[u0, v0, w0], [u1, v0, w0], [u1, v0, w1], [u0, v0, w1]], under, lines, [[u0, w0], [u1, w0], [u1, w1], [u0, w1]]);
  };
  const picture = (name, u, v, w, tall, k = K.WORD) => {
    const [a, b] = [(tall * shapeOf(name)) / 2, tall / 2];
    wall(u - a, u + a, v - b, v + b, w, k, false, cut(name));
  };
  return { m, put, wall, block, picture };
}

function* tower({ put, wall, block, picture }) {
  const [iu, iw] = SLAB.inner;
  const [ou, ow] = SLAB.outer;
  const long = Math.hypot(ou - iu, ow - iw);
  for (const s of [-1, 1]) {
    const top = SLAB.tall[(s + 1) / 2];
    const f = (pts, k, lines, uv) => put(pts, k, lines, uv, s);
    // The face toward the road, its outer side, the inner one over the spine,
    // and its back.
    f([[iu, SLAB.from, iw], [ou, SLAB.from, ow], [ou, top, ow], [iu, top, iw]], K.RIB, true, [[0, SLAB.from], [long, SLAB.from], [long, top], [0, top]]);
    f([[ou, 0, ow], [ou, 0, SLAB.back], [ou, top, SLAB.back], [ou, top, ow]].map(([u, v, w]) => [u, Math.max(v, SLAB.from), w]), K.RIB, true, [[0, SLAB.from], [ow - SLAB.back, SLAB.from], [ow - SLAB.back, top], [0, top]]);
    f([[ou, 0.15, FOOT.w], [ou, 0.15, SLAB.back], [ou, SLAB.from, SLAB.back], [ou, SLAB.from, FOOT.w]], K.DARK);
    f([[ou, FOOT.tall, FOOT.w], [ou, SLAB.from, FOOT.w], [ou, SLAB.from, ow]], K.DARK, false);
    f([[iu, SPINE.to, SLAB.back], [iu, SPINE.to, iw], [iu, top, iw], [iu, top, SLAB.back]], K.RIB, true, [[0, SPINE.to], [iw - SLAB.back, SPINE.to], [iw - SLAB.back, top], [0, top]]);
    f([[ou, 20, SLAB.back], [iu, 20, SLAB.back], [iu, top, SLAB.back], [ou, top, SLAB.back]], K.RIB, true, [[0, 20], [ou - iu, 20], [ou - iu, top], [0, top]]);
    f([[iu, top, iw], [ou, top, ow], [ou, top, SLAB.back], [iu, top, SLAB.back]], K.DARK);
    // A line of light round its head, and a mast.
    const at = (u, d = 0.06) => iw + ((u - iu) / (ou - iu)) * (ow - iw) + d;
    f([[iu, top - 2.6, at(iu)], [ou, top - 2.6, at(ou)], [ou, top - 1.7, at(ou)], [iu, top - 1.7, at(iu)]], K.LINE, false);
    f([[ou + 0.06, top - 2.6, ow], [ou + 0.06, top - 2.6, SLAB.back], [ou + 0.06, top - 1.7, SLAB.back], [ou + 0.06, top - 1.7, ow]], K.LINE, false);
    // It leans in to the wall it stands over; its edge is lit.
    f([[iu, FOOT.tall, FOOT.w], [ou, FOOT.tall, FOOT.w], [ou, SLAB.from, ow], [iu, SLAB.from, iw]], K.STEEL);
    f([[iu, SLAB.from, at(iu, 0.03)], [ou, SLAB.from, at(ou, 0.03)], [ou, SLAB.from + 0.28, at(ou, 0.03)], [iu, SLAB.from + 0.28, at(iu, 0.03)]], K.LINE, false);
    // The fold: what shows of the slab's side beside the spine.
    f([[iu, 8, SPINE.w - 0.1], [iu, 8, iw], [iu, SPINE.to, iw], [iu, SPINE.to, SPINE.w - 0.1]], K.DARK, false);
    f([[iu, 0.15, FOOT.w], [ou, 0.15, FOOT.w], [ou, FOOT.tall, FOOT.w], [iu, FOOT.tall, FOOT.w]], K.DARK, [true, true, false, true]);
    // The windows lit gold beside the shaft, from over the door to the name.
    f([[3.2, FOOT.tall, DOOR.w], [iu, FOOT.tall, DOOR.w], [iu, SIGN.from, DOOR.w], [3.2, SIGN.from, DOOR.w]], K.GOLD, true, [[3.2, FOOT.tall], [iu, FOOT.tall], [iu, SIGN.from], [3.2, SIGN.from]]);
    yield;
  }
  wall(-SPINE.half, SPINE.half, SPINE.from, SPINE.to, SPINE.w, K.SPINE, [false, true, true, true]);
  put([[-SPINE.half, SPINE.to, SPINE.w], [SPINE.half, SPINE.to, SPINE.w], [SPINE.half, SPINE.to, SLAB.back], [-SPINE.half, SPINE.to, SLAB.back]], K.ORANGE);
  // The name, on a panel that stands out over the fold; and the spine's tongue
  // under it, narrower.
  block(-SIGN.half, SIGN.half, SIGN.from, SIGN.to, 1.5, SIGN.w, K.ORANGE);
  picture("name", 0, (SIGN.from + SIGN.to) / 2 - 0.12, SIGN.w + 0.05, 2.62);
  block(-3.2, 3.2, 23, SIGN.from, DOOR.w - 0.1, 2.75, K.SPINE, { side: K.ORANGE, under: K.LAMP });
  // The shaft: steel, a cross of it a storey.
  wall(-3.2, 3.2, FOOT.tall, 23, DOOR.w, K.STEEL, true, [[-3.2, 100 + FOOT.tall], [3.2, 100 + FOOT.tall], [3.2, 123], [-3.2, 123]]);
  yield;
  // The door: a hall you see into, a canopy, the line under the name on it.
  wall(-DOOR.half, DOOR.half, TOWER[1], DOOR.tall, DOOR.w, K.HALL, [false, true, false, true]);
  for (const s of [-1, 1]) put([[DOOR.half, 0.15, FOOT.w], [6.6, 0.15, FOOT.w], [6.6, FOOT.tall, FOOT.w], [DOOR.half, FOOT.tall, FOOT.w]], K.DARK, true, undefined, s);
  for (const u of [-5.4, -1.85, 1.85, 5.4]) block(u - 0.09, u + 0.09, TOWER[1], DOOR.tall, DOOR.w, DOOR.w + 0.2, K.STEEL, { lines: false });
  block(-6.1, 6.1, DOOR.tall, 7.15, DOOR.w - 0.1, 3.5, K.ORANGE, { under: K.LAMP });
  wall(-6.6, 6.6, DOOR.tall, FOOT.tall, DOOR.w + 0.01, K.DARK);
  picture("tag", 0, 6.69, 3.54, 0.62);
  // A screen to either side: the pistol, and what they say of themselves.
  for (const [s, k] of [[-1, K.SCREEN_GUN], [1, K.SCREEN_SAYS]]) {
    const u = s * 11.05;
    block(u - 3.15, u + 3.15, 2.0, 6.3, FOOT.w - 0.1, FOOT.w + 0.16, K.STEEL, { lines: true });
    wall(u - 3, u + 3, 2.16, 6.14, FOOT.w + 0.2, k, false, [[-3.32, -2.202], [3.32, -2.202], [3.32, 2.202], [-3.32, 2.202]]);
    wall(u - 3.15, u + 3.15, 0.55, 0.75, FOOT.w + 0.03, K.LINE, false);
  }
  yield;
  // The pillars: a character over the other, on both of their broad sides.
  for (const [u, w] of PILLARS) {
    block(u - 0.5, u + 0.5, 0.15, 0.5, w - 0.3, w + 0.3, K.STEEL);
    block(u - 0.44, u + 0.44, 0.5, 5.7, w - 0.22, w + 0.22, K.ORANGE);
    picture("kang", u, 4.6, w + 0.25, 0.82);
    picture("tao", u, 3.55, w + 0.25, 0.82);
    block(u - 0.44, u + 0.44, 5.7, 5.8, w - 0.22, w + 0.22, K.LAMP, { lines: false });
  }
}

/** A palm: a trunk that leans a little and thickens at its foot, and a head of
 *  fronds that arch out and hang. */
function palm({ m, block }, [u, w, tall], seed) {
  const roll = (i) => { const v = Math.sin(seed * 91.7 + i * 12.9898) * 43758.5453; return v - Math.floor(v); };
  block(u - 0.5, u + 0.5, 0.15, 0.75, w - 0.4, w + 0.4, K.STEEL);
  const [x0, , z0] = place(u, 0, w);
  const lean = [(roll(1) - 0.5) * 0.5, (roll(2) - 0.5) * 0.7];
  const spine = Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [x0 + lean[0] * t * t, 0.7 + (tall - 0.7) * t, z0 + lean[1] * t * t, 0.19 - 0.07 * t + (i ? 0 : 0.06)]; });
  const N = 7;
  for (let i = 0; i < 6; i++) for (let j = 0; j < N; j++) {
    const p = (k, q) => { const [x, y, z, r] = spine[k]; const a = (q / N) * Math.PI * 2; return [x + Math.cos(a) * r, y, z - Math.sin(a) * r]; };
    const h = (k) => spine[k][1];
    m.face([p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)], K.TRUNK, false, [[j, h(i)], [j + 1, h(i)], [j + 1, h(i + 1)], [j, h(i + 1)]]);
  }
  const [hx, hy, hz] = spine[6];
  const fronds = 15;
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 * 2.6 + roll(i + 5) * 0.5;
    const up = 0.95 - 1.15 * (i / fronds); // the young ones stand, the old ones hang
    const long = 1.9 + 0.5 * roll(i + 30);
    const dir = [Math.cos(a), Math.sin(a)];
    const mid = Array.from({ length: 5 }, (_, k) => { const t = k / 4; const out = long * Math.sin(t * 1.35) * (1 - 0.25 * Math.max(up, 0)); return [hx + dir[0] * out, hy + long * (up * t - 0.78 * t * t), hz + dir[1] * out]; });
    const wide = [0.06, 0.34, 0.4, 0.3, 0.03];
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
      const side = (q) => [mid[q][0] - dir[1] * s * wide[q], mid[q][1] - wide[q] * 0.5, mid[q][2] + dir[0] * s * wide[q]];
      const pts = [mid[k], mid[k + 1], side(k + 1), side(k)];
      const uv = [[0, k / 4 + i], [0, (k + 1) / 4 + i], [1, (k + 1) / 4 + i], [1, k / 4 + i]];
      m.face(s > 0 ? pts : [...pts].reverse(), K.FROND, false, s > 0 ? uv : [...uv].reverse());
    }
  }
}

/** All of it in one geometry, a part of it a step. */
export function* kangTaoModel() {
  const own = kit();
  yield* tower(own);
  yield;
  for (const [i, p] of PALMS.entries()) {
    palm(own, p, i + 1);
    yield;
  }
  return own.m.done();
}
