// src/world/kabuki-model.js: Kabuki Market, as Night City knows it: tiled roofs
// that turn up at their corners with a line of pink along them, a red
// gatehouse with a ring of screens going round over it, paper lanterns, and
// under all of that stalls packed side by side beneath their tarpaulins.
import * as THREE from "three";
import { CUTS, SHEET } from "./kabuki-paint.js";
import { GATE, LINES, PAVE, RING, ROOFS, STALLS, TRADES, WALL, at } from "./kabuki-places.js";

export const KINDS = ["TILE", "NEON", "WALL", "TEAL", "STEEL", "UNDER", "SIGN", "RING", "TARP", "WOOD", "FRONT", "BACK", "GOODS", "TANK", "PAPER", "RED", "BULB", "CABLE", "CURTAIN"];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const NONE = 40; // (as far from an edge as makes no line)

const cutOf = (name) => {
  const [x, y, w, h] = CUTS[name];
  return [x / SHEET, 1 - (y + h) / SHEET, (x + w) / SHEET, 1 - y / SHEET];
};
const corners = ([a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]];

function sheet() {
  const [position, normal, kind, uv, ink] = [[], [], [], [], []];
  const push = (p, n, k, t, d) => { position.push(...p); normal.push(...n); kind.push(k); uv.push(...t); ink.push(d); };
  const normalOf = (pts) => {
    const n = [0, 0, 0];
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; n[0] += (p[1] - q[1]) * (p[2] + q[2]); n[1] += (p[2] - q[2]) * (p[0] + q[0]); n[2] += (p[0] - q[0]) * (p[1] + q[1]); });
    const l = Math.hypot(...n) || 1;
    return n.map((v) => v / l);
  };
  const flatUv = (pts) => pts.map((p) => [p[0], p[1]]);
  return {
    /** Four corners, counter-clockwise from outside, no line round them. */
    quad(pts, k, t = flatUv(pts), n = normalOf(pts)) {
      for (const i of [0, 1, 2, 0, 2, 3]) push(pts[i], n, k, t[i], NONE);
    },
    /** The same with a line along each of its edges. */
    face(pts, k, t = flatUv(pts)) {
      const n = normalOf(pts);
      const mid = [0, 1, 2].map((j) => pts.reduce((s, p) => s + p[j] / pts.length, 0));
      const tm = [0, 1].map((j) => t.reduce((s, p) => s + p[j] / t.length, 0));
      pts.forEach((p, i) => {
        const j = (i + 1) % pts.length;
        const q = pts[j];
        const edge = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
        if (edge < 1e-5) return;
        const along = [0, 1, 2].reduce((s, a) => s + ((q[a] - p[a]) / edge) * (mid[a] - p[a]), 0);
        const off = Math.sqrt(Math.max([0, 1, 2].reduce((s, a) => s + (mid[a] - p[a]) ** 2, 0) - along ** 2, 0));
        push(p, n, k, t[i], 0);
        push(q, n, k, t[j], 0);
        push(mid, n, k, tm, off);
      });
    },
    count: () => kind.length / 3,
    done() {
      const g = new THREE.BufferGeometry();
      for (const [name, data, size] of [["position", position, 3], ["normal", normal, 3], ["aKind", kind, 1], ["aAt", uv, 2], ["aInk", ink, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
      g.computeBoundingSphere();
      return g;
    },
  };
}

/** A box between two corners of the world. */
function block(m, [x0, y0, z0], [x1, y1, z1], k, { lined = true, under = k, sides = "xXzZtb" } = {}) {
  const f = lined ? m.face : m.quad;
  const w = (a, b) => [[a, y0], [b, y0], [b, y1], [a, y1]];
  if (sides.includes("Z")) f([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], k, w(x0, x1));
  if (sides.includes("z")) f([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], k, w(x1, x0));
  if (sides.includes("X")) f([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], k, w(z1, z0));
  if (sides.includes("x")) f([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], k, w(z0, z1));
  if (sides.includes("t")) f([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], k, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]);
  if (sides.includes("b")) f([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], under, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
}

/** A hipped roof of tiles between a line of eaves and what it climbs to, in
 *  the round: its corners turn up, and a line of pink goes along its edge. */
function hip(m, [cx, cz], [ex, ez], y0, [tx, tz], y1, lift) {
  const N = 12;
  const M = 4;
  const sides = [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]];
  for (const [a, b] of sides) {
    const long = Math.hypot((b[0] - a[0]) * ex, (b[1] - a[1]) * ez);
    const p = (i, j) => {
      const s = (i / N) * 2 - 1;
      const t = j / M;
      const u = i / N;
      const eave = [(a[0] + (b[0] - a[0]) * u) * (ex + 0.4 * Math.abs(s) ** 5), (a[1] + (b[1] - a[1]) * u) * (ez + 0.4 * Math.abs(s) ** 5)];
      const top = [(a[0] + (b[0] - a[0]) * u) * tx, (a[1] + (b[1] - a[1]) * u) * tz];
      return [cx + eave[0] + (top[0] - eave[0]) * t, y0 + (y1 - y0) * (0.5 * t + 0.5 * t * t) + lift * Math.abs(s) ** 4 * (1 - t) ** 2, cz + eave[1] + (top[1] - eave[1]) * t];
    };
    const deep = Math.hypot(ex - tx, y1 - y0);
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < M; j++) m.quad([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], K.TILE, [[(i / N) * long, (j / M) * deep], [((i + 1) / N) * long, (j / M) * deep], [((i + 1) / N) * long, ((j + 1) / M) * deep], [(i / N) * long, ((j + 1) / M) * deep]]);
      const [q, r] = [p(i, 0), p(i + 1, 0)];
      const low = (v, d) => [v[0], v[1] - d, v[2]];
      m.quad([low(q, 0.2), low(r, 0.2), r, q], K.STEEL);
      m.quad([low(q, 0.31), low(r, 0.31), low(r, 0.17), low(q, 0.17)], K.NEON, [[0, 0], [1, 0], [1, 1], [0, 1]]);
      // Its underside, back to the wall.
      const inn = (v) => [cx + (v[0] - cx) * 0.7, y0 + 0.1, cz + (v[2] - cz) * 0.62];
      m.quad([low(r, 0.31), low(q, 0.31), inn(q), inn(r)], K.UNDER);
    }
    // The hip itself, a rib of tiles up the corner.
    for (let j = 0; j < M; j++) {
      const [q, r] = [p(0, j), p(0, j + 1)];
      const o = 0.16;
      m.quad([[q[0] - o, q[1] + 0.02, q[2]], [q[0], q[1] + 0.2, q[2]], [r[0], r[1] + 0.2, r[2]], [r[0] - o, r[1] + 0.02, r[2]]], K.STEEL);
      m.quad([[q[0], q[1] + 0.2, q[2]], [q[0] + o, q[1] + 0.02, q[2]], [r[0] + o, r[1] + 0.02, r[2]], [r[0], r[1] + 0.2, r[2]]], K.STEEL);
    }
  }
}

/** A lantern of paper on its hook: `r` its waist, `tall` its height. */
function lantern(m, [x, y, z], r, tall, k) {
  const N = 8;
  const rings = [[0.5, 0], [0.96, 0.2], [1, 0.5], [0.96, 0.8], [0.5, 1]];
  const p = (i, j) => { const [q, v] = rings[j]; const a = (i / N) * Math.PI * 2; return [x + Math.cos(a) * r * q, y - tall + tall * v, z + Math.sin(a) * r * q]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) {
    const a = ((i + 0.5) / N) * Math.PI * 2;
    m.quad([p(i + 1, j), p(i, j), p(i, j + 1), p(i + 1, j + 1)], k, [[(i + 1) / N, rings[j][1]], [i / N, rings[j][1]], [i / N, rings[j + 1][1]], [(i + 1) / N, rings[j + 1][1]]], [Math.cos(a), 0, Math.sin(a)]);
  }
  block(m, [x - r * 0.42, y - 0.02, z - r * 0.42], [x + r * 0.42, y + 0.07, z + r * 0.42], K.STEEL, { lined: false, sides: "xXzZb" });
  block(m, [x - r * 0.4, y - tall - 0.06, z - r * 0.4], [x + r * 0.4, y - tall + 0.02, z + r * 0.4], K.STEEL, { lined: false, sides: "xXzZb" });
}
const cable = (m, a, b, sag, n = 10, thick = 0.035) => {
  const p = (i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; };
  for (let i = 0; i < n; i++) { const [q, r] = [p(i), p(i + 1)]; m.quad([[q[0], q[1] - thick, q[2]], [r[0], r[1] - thick, r[2]], [r[0], r[1] + thick, r[2]], [q[0], q[1] + thick, q[2]]], K.CABLE); }
  return p;
};
/** A sign: a box with a picture on each of the sides asked for. */
function sign(m, name, [x, y, z], wide, looks, { deep = 0.22, back = false } = {}) {
  const [, , w, h] = CUTS[name];
  const tall = (wide * h) / w;
  const [a, b] = [wide / 2, tall / 2];
  const t = corners(cutOf(name));
  if (looks === "z") {
    block(m, [x - a - 0.07, y - b - 0.07, z - deep / 2], [x + a + 0.07, y + b + 0.07, z + deep / 2], K.STEEL);
    m.quad([[x - a, y - b, z + deep / 2 + 0.02], [x + a, y - b, z + deep / 2 + 0.02], [x + a, y + b, z + deep / 2 + 0.02], [x - a, y + b, z + deep / 2 + 0.02]], K.SIGN, t);
    if (back) m.quad([[x + a, y - b, z - deep / 2 - 0.02], [x - a, y - b, z - deep / 2 - 0.02], [x - a, y + b, z - deep / 2 - 0.02], [x + a, y + b, z - deep / 2 - 0.02]], K.SIGN, t);
    return;
  }
  // (Looks over the road: "x" from the west side, "X" from the east.)
  const s = looks === "x" ? 1 : -1;
  block(m, [x - deep / 2, y - b - 0.07, z - a - 0.07], [x + deep / 2, y + b + 0.07, z + a + 0.07], K.STEEL);
  const f = x + s * (deep / 2 + 0.02);
  m.quad([[f, y - b, z + s * a], [f, y - b, z - s * a], [f, y + b, z - s * a], [f, y + b, z + s * a]], K.SIGN, t);
}

function* gate(m) {
  const { z, deep, leg, legs, clear } = GATE;
  // Four legs, red to the height of a hand over your head and then teal.
  for (const s of [-1, 1]) for (const d of legs) {
    const [x, q] = [s * leg, z + d];
    block(m, [x - 0.3, PAVE, q - 0.3], [x + 0.3, 0.7, q + 0.3], K.STEEL);
    block(m, [x - 0.24, 0.7, q - 0.24], [x + 0.24, clear, q + 0.24], K.TEAL);
    // Brackets, two to each, up under the bridge.
    for (const [dx, tall] of [[-s * 1.9, 1.9], [s * 1.3, 1.3]]) m.face([[x, clear - tall, q + 0.12], [x, clear - tall + 0.34, q + 0.12], [x + dx, clear, q + 0.12], [x + dx * 0.8, clear, q + 0.12]].slice(0, 4), K.TEAL);
  }
  // The bridge.
  block(m, [-WALL, clear, z - deep], [WALL, clear + 0.5, z + deep], K.TEAL, { under: K.UNDER, sides: "zZtb" });
  for (const x of [-7.5, -2.5, 2.5, 7.5]) block(m, [x - 0.12, clear - 0.22, z - deep], [x + 0.12, clear, z + deep], K.TEAL, { sides: "xXb" });
  for (const x of [-5, 0, 5]) block(m, [x - 1.5, clear - 0.1, z - 0.16], [x + 1.5, clear - 0.01, z + 0.16], K.BULB, { lined: false, sides: "xXzZb" });
  for (const s of [-1, 1]) for (const f of [-1, 1]) {
    // Its rails, from the name to the houses.
    const q = z + f * (deep - 0.08);
    for (const v of [0.95, 1.35, 1.75]) block(m, [Math.min(s * 8.9, s * WALL), clear + v - 0.05, q - 0.04], [Math.max(s * 8.9, s * WALL), clear + v + (v > 1.6 ? 0.06 : 0.01), q + 0.04], K.TEAL, { lined: false, sides: "zZtb" });
    for (let x = 9; x < WALL; x += 1.25) block(m, [s * x - 0.05, clear + 0.5, q - 0.05], [s * x + 0.05, clear + 1.75, q + 0.05], K.TEAL, { lined: false, sides: "xXzZ" });
  }
  yield;
  sign(m, "name", [0, clear + 1.32, z + deep + 0.16], 17.2, "z", { deep: 0.3 });
  const [, , nw, nh] = CUTS.name;
  const [a, b] = [8.6, (8.6 * nh) / nw];
  block(m, [-a - 0.07, clear + 1.32 - b - 0.07, z - deep - 0.31], [a + 0.07, clear + 1.32 + b + 0.07, z - deep - 0.01], K.STEEL);
  m.quad([[a, clear + 1.32 - b, z - deep - 0.33], [-a, clear + 1.32 - b, z - deep - 0.33], [-a, clear + 1.32 + b, z - deep - 0.33], [a, clear + 1.32 + b, z - deep - 0.33]], K.SIGN, corners(cutOf("name")));
  // The house on it, its two roofs, and the ridge.
  block(m, [-7.6, clear + 0.5, z - 2.1], [7.6, 11.7, z + 2.1], K.WALL, { sides: "xXzZ" });
  hip(m, [0, z], [9.9, 4.3], 11.2, [5.3, 1.7], 13.3, 0.95);
  yield;
  block(m, [-5.2, 13.2, z - 1.6], [5.2, 15.2, z + 1.6], K.WALL, { sides: "xXzZ" });
  hip(m, [0, z], [7.3, 3.5], 14.9, [2.9, 0.12], 17.3, 0.85);
  block(m, [-3.2, 17.2, z - 0.2], [3.2, 17.62, z + 0.2], K.STEEL);
  for (const s of [-1, 1]) m.face([[s * 3.2, 17.2, z], [s * 3.75, 17.5, z], [s * 3.6, 18.2, z], [s * 3.1, 17.62, z]], K.STEEL);
  yield;
  // The mast, and the ring of screens.
  for (const x of [-0.7, 0.7]) for (const d of [-0.7, 0.7]) block(m, [x - 0.12, 16.4, z + d - 0.12], [x + 0.12, RING.to + 1.6, z + d + 0.12], K.STEEL, { lined: false, sides: "xXzZ" });
  for (let y = 18; y < RING.from; y += 1.3) for (const d of [-0.7, 0.7]) {
    m.quad([[-0.7, y, z + d], [-0.7, y + 0.12, z + d], [0.7, y + 1.3, z + d], [0.7, y + 1.18, z + d]], K.STEEL);
    m.quad([[d, y, z - 0.7], [d, y + 0.12, z - 0.7], [d, y + 1.3, z + 0.7], [d, y + 1.18, z + 0.7]], K.STEEL);
  }
  const N = 40;
  const around = Math.PI * 2 * RING.r;
  const on = (i, r, y) => { const t = (i / N) * Math.PI * 2; return [Math.sin(t) * r, y, z + Math.cos(t) * r]; };
  for (let i = 0; i < N; i++) {
    const { r, from, to } = RING;
    const strip = (r0, y0, r1, y1, k, t) => m.quad([on(i, r0, y0), on(i + 1, r0, y0), on(i + 1, r1, y1), on(i, r1, y1)], k, t);
    strip(r, from + 0.45, r, to - 0.3, K.RING, [[(i / N) * around, 0], [((i + 1) / N) * around, 0], [((i + 1) / N) * around, 1], [(i / N) * around, 1]]);
    strip(r + 0.14, to - 0.3, r + 0.14, to, K.STEEL);
    strip(r + 0.14, to, r - 0.5, to + 0.12, K.STEEL);
    strip(r + 0.14, from + 0.14, r + 0.14, from + 0.45, K.STEEL);
    strip(r + 0.1, from, r + 0.16, from + 0.14, K.NEON, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    // Its dish, in to the mast.
    m.quad([on(i + 1, r + 0.1, from), on(i, r + 0.1, from), on(i, 0.9, from - 0.9), on(i + 1, 0.9, from - 0.9)], K.UNDER);
    m.quad([on(i + 1, r - 0.5, to + 0.12), on(i + 1, r - 0.5, from), on(i, r - 0.5, from), on(i, r - 0.5, to + 0.12)], K.STEEL);
  }
}

function roofs(m) {
  for (const side of [-1, 1]) for (const [z0, z1] of ROOFS) {
    const N = Math.round((z1 - z0) / 1.3);
    const line = [[3.02, 5.1], [2.3, 5.36], [1.4, 5.9], [0.1, 6.95]];
    const lift = (z) => 0.6 * Math.max(0, 1 - Math.min(z - z0, z1 - z) / 2.6) ** 2;
    const p = (i, j) => { const z = z0 + ((z1 - z0) * i) / N; const [w, y] = line[j]; return [side * (WALL - w), y + lift(z) * (1 - j / 3) ** 2, z]; };
    for (let i = 0; i < N; i++) {
      const [a, b] = side > 0 ? [i, i + 1] : [i + 1, i];
      for (let j = 0; j < 3; j++) m.quad([p(a, j), p(b, j), p(b, j + 1), p(a, j + 1)], K.TILE, [[p(a, j)[2], j * 0.85], [p(b, j)[2], j * 0.85], [p(b, j)[2], (j + 1) * 0.85], [p(a, j)[2], (j + 1) * 0.85]]);
      const low = (v, d) => [v[0], v[1] - d, v[2]];
      const [q, r] = [p(a, 0), p(b, 0)];
      m.quad([low(q, 0.15), low(r, 0.15), r, q], K.STEEL);
      m.quad([low(q, 0.25), low(r, 0.25), low(r, 0.12), low(q, 0.12)], K.NEON, [[0, 0], [1, 0], [1, 1], [0, 1]]);
      m.quad([low(r, 0.25), low(q, 0.25), [side * WALL, 4.95, q[2]], [side * WALL, 4.95, r[2]]], K.UNDER);
    }
    // Its two ends, shut.
    for (const [i, turned] of [[0, side > 0], [N, side < 0]]) {
      const pts = [...line.map((_, j) => p(i, j)), [side * (WALL - 0.1), 4.95, p(i, 0)[2]]];
      m.face(turned ? pts : pts.reverse(), K.WALL, (turned ? pts : pts).map((v) => [v[2] * 0 + v[0], v[1]]));
    }
  }
}

const GOODS = { knj: "gKnj", edgenet: "gEdge", gunorama: "gGun", buckaslice: "gBuck", roasters: "gCoffee", fish: "gFish", noodles: "gNoodles", yakitori: "gYaki", fruit: "gFruit", wreaths: "gWreath", chrome: "gArms", papers: "gPapers", bunraku: "gYaki" };
const TARPS = { knj: 0, edgenet: 1, gunorama: 2, buckaslice: 3, roasters: 4, fish: 5, noodles: 0, yakitori: 4, fruit: 2, wreaths: 6, chrome: 6, papers: 1, clinic: 5, bunraku: 3 };

function stall(m, { side, z, wide, trade }, n) {
  const put = (pts) => pts.map((p) => at(side, z, p));
  const roll = (i) => { const v = Math.sin((n + 1) * 37.7 + i * 12.9898) * 43758.5453; return v - Math.floor(v); };
  const h = wide / 2;
  const kind = TRADES.indexOf(trade);
  const box = (a0, a1, v0, v1, w0, w1, k, opts) => {
    const [p, q] = [at(side, z, [a0, v0, w0]), at(side, z, [a1, v1, w1])];
    block(m, [0, 1, 2].map((i) => Math.min(p[i], q[i])), [0, 1, 2].map((i) => Math.max(p[i], q[i])), k, opts);
  };
  // What is behind it: shelves, lit, or a curtain.
  m.quad(put([[-h, PAVE, 0.24], [h, PAVE, 0.24], [h, 3.5, 0.24], [-h, 3.5, 0.24]]), trade === "clinic" ? K.CURTAIN : K.BACK, [[-h + kind * 100, 0], [h + kind * 100, 0], [h + kind * 100, 3.35], [-h + kind * 100, 3.35]]);
  for (const s of [-1, 1]) {
    const x = s * (h - 0.03);
    const f = put([[x, PAVE, 0.24], [x, PAVE, 1.05], [x, 3.2, 1.05], [x, 3.5, 0.24]]);
    m.quad(s > 0 ? f : [...f].reverse(), K.WOOD, [[0.24, 0], [1.05, 0], [1.05, 3], [0.24, 3]]);
  }
  if (trade !== "clinic") {
    // The counter, boards or tin, a lip over it; and what is on it, tipped
    // up toward whoever goes by.
    box(-h, h, PAVE, 0.98, 1.05, 1.68, K.FRONT, { sides: side > 0 ? "xzZ" : "XzZ" });
    box(-h - 0.05, h + 0.05, 0.98, 1.05, 0.95, 1.8, K.WOOD, { under: K.WOOD });
    const half = (h - 0.1) / Math.max(1, Math.round(wide / 1.7));
    for (let a = -h + 0.1; a < h - 0.2; a += half * 2) {
      const t = corners(cutOf(GOODS[trade]));
      const e = Math.min(a + half * 2 - 0.05, h - 0.1);
      m.face(put([[a, 1.09, 1.76], [e, 1.09, 1.76], [e, 1.4, 1.08], [a, 1.4, 1.08]]), K.GOODS, t);
      m.quad(put([[a, 1.05, 1.76], [e, 1.05, 1.76], [e, 1.09, 1.76], [a, 1.09, 1.76]]), K.WOOD);
    }
    if (trade === "fish") for (const a of [-h + 0.62, h - 0.62]) {
      box(a - 0.55, a + 0.55, 1.42, 2.08, 0.75, 1.15, K.TANK, { sides: side > 0 ? "xzZt" : "XzZt" });
    } else if (["knj", "noodles", "yakitori", "bunraku", "buckaslice"].includes(trade)) {
      // A pot, a grill's hood, something that steams.
      box(h - 0.75, h - 0.2, 1.4, 1.86, 0.82, 1.2, K.STEEL);
      box(h - 0.82, h - 0.13, 1.86, 1.92, 0.76, 1.26, K.STEEL);
    } else for (let i = 0; i < 2; i++) box(i ? h - 0.62 : -h + 0.2, i ? h - 0.2 : -h + 0.62, 1.38, 1.62 + 0.18 * roll(i + 5), 0.72, 1.08, i ? K.WOOD : K.STEEL);
  }
  // Two poles, and the tarpaulin from the wall out over whoever stands there.
  for (const s of [-1, 1]) box(s * h - 0.03, s * h + 0.03, 1.05, 3.0, 1.7, 1.76, K.STEEL, { lined: false, sides: "xXzZ" });
  const c = TARPS[trade] * 100;
  const o = h + 0.22;
  const top = (a) => 3.6 + 0.05 * Math.cos((a / o) * 3);
  const edge = (a) => 2.76 - 0.1 * Math.cos((a / o) * 1.57);
  const M = 6;
  for (let i = 0; i < M; i++) {
    const [a, b] = [-o + (2 * o * i) / M, -o + (2 * o * (i + 1)) / M];
    m.quad(put([[a, edge(a), 2.45], [b, edge(b), 2.45], [b, top(b), 0.2], [a, top(a), 0.2]]), K.TARP, [[a + c, 0], [b + c, 0], [b + c, 2.4], [a + c, 2.4]]);
    m.quad(put([[a, edge(a) - 0.26, 2.47], [b, edge(b) - 0.26, 2.47], [b, edge(b), 2.45], [a, edge(a), 2.45]]), K.TARP, [[a + c, -0.26], [b + c, -0.26], [b + c, 0], [a + c, 0]]);
    // A bulb under it.
    const [x, y, q] = at(side, z, [(a + b) / 2, edge((a + b) / 2) - 0.16, 2.28]);
    block(m, [x - 0.045, y - 0.06, q - 0.045], [x + 0.045, y + 0.06, q + 0.045], K.BULB, { lined: false });
  }
  // Its sign, on the tarpaulin's back, over the heads.
  const [, , w, tall] = CUTS[trade];
  const long = Math.min(wide * 0.94, (0.78 * w) / tall);
  sign(m, trade, at(side, z, [0, 3.62, 1.9]), long, side > 0 ? "X" : "x", { deep: 0.14 });
}

/** Everything of it that stands still, a part a step. */
export function* kabukiModel() {
  const m = sheet();
  yield* gate(m);
  yield;
  roofs(m);
  yield;
  for (const [i, s] of STALLS.entries()) {
    stall(m, s, i);
    if (i % 4 === 3) yield;
  }
  // Stools before whoever has food.
  for (const { side, z, trade } of STALLS) if (["knj", "buckaslice", "noodles", "yakitori", "bunraku", "roasters"].includes(trade)) for (const a of [-0.75, 0, 0.7]) {
    const [x, , q] = at(side, z, [a, 0, 2.2]);
    block(m, [x - 0.03, PAVE, q - 0.03], [x + 0.03, 0.6, q + 0.03], K.STEEL, { lined: false, sides: "xXzZ" });
    block(m, [x - 0.17, 0.6, q - 0.17], [x + 0.17, 0.67, q + 0.17], K.RED, { lined: false });
  }
  yield;
  // The big signs, over the roofs: what you see from down the road.
  for (const [name, side, z, y, wide] of [["gunorama", -1, -353.6, 8.6, 6], ["knj", -1, -326.4, 8.4, 5], ["edgenet", 1, -366, 8.6, 6.2], ["roasters", 1, -331.8, 8.3, 4.8], ["h24", -1, -366.6, 7.9, 5], ["bunraku", 1, -320.4, 8.3, 4.4], ["open", 1, -355.4, 7.8, 2.4]]) sign(m, name, [side * (WALL - 0.5), y, z], wide, side > 0 ? "X" : "x", { deep: 0.4 });
  // And two that stand out over the pavement, read from up and down it.
  for (const [side, z] of [[1, -352.6], [-1, -375.4]]) sign(m, "hotel", [side * (WALL - 1.55), 11.2, z], 1.35, "z", { deep: 0.3, back: true });
  // Lanterns: along the eaves, white and red, and over the road.
  let n = 0;
  for (const side of [-1, 1]) for (const [z0, z1] of ROOFS) for (let z = z0 + 1.6; z < z1 - 1; z += 2.65) lantern(m, [side * (WALL - 2.86), 4.82, z], 0.24, 0.62, n++ % 2 ? K.RED : K.PAPER);
  yield;
  for (const [i, z] of LINES.entries()) {
    const p = cable(m, [-11.2, 7.5, z], [11.2, 7.5, z + (i % 2 ? 1.4 : -1.2)], 0.85, 12);
    for (let k = 1; k < 12; k += 2) {
      const [x, y, q] = p(k);
      // (None before the middle of the gate, or they hide its name.)
      if (Math.abs(x) < 6 && Math.abs(q - GATE.z) > 9 && Math.abs(q - GATE.z) < 30) continue;
      lantern(m, [x, y - 0.12, q], 0.34, 0.86, (k + i * 2) % 4 === 1 ? K.RED : K.PAPER);
    }
  }
  for (const f of [-1, 1]) for (const x of [-9.3, -6.2, 6.2, 9.3]) lantern(m, [x, GATE.clear - 0.05, GATE.z + f * (GATE.deep - 0.5)], 0.36, 0.95, K.PAPER);
  return m.done();
}
