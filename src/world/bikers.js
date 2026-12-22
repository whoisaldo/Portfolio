// src/world/bikers.js: the two bikers who come after the S4 in free roam.
//
// They are Roadworks, a crew of two who ride with what they have pulled up
// off the street. Tug lies low and wide: fat tyres, a shovel of a nose, a
// quilted work jacket, a round helmet like a bubble, and a road sign on its
// post, one corner of it scraping along the road. Heron stands tall and thin
// on a courier's bike with legs like stilts: a beaked helmet with a crest, a
// long coat whose two tails fly out behind, and a striped barrier arm carried
// upright. One is all width and the other all height, so an outline is
// enough to tell them apart.
//
// Metres, y up from the road, facing +z, the left hand at +x. Everything is
// flat-sided pieces, each one colour in the light and one out of it, a hard
// edge between; the ink is a line along every fold (aInk, how far a point is
// from one) and a dark shell a line's width larger round every piece. The
// sign, the stripes and the glass are painted on in the shader. Every piece
// belongs to one part (aPart), which chase-bikers.js turns about its joint.
//
// Three draws for the pair: the paint, the shell, and what lies on the road
// (their shadows, the sparks, a slide's trail). The rear-view screen
// (rear.js) draws the first two again, small, with a plain copy of the same
// shader.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { pot } from "./cel-paint.js";

const INK = "#0b0d24";
const TWOS = 1 / 12;

// In the light, and out of it.
const PAINT = {
  SLATE: ["#5b6076", "#2a2c44"],
  TYRE: ["#41454e", "#15121f"],
  BLACK: ["#20213a", "#0e0f20"],
  STEEL: ["#8d95a6", "#434a60"],
  COBALT: ["#2f66d8", "#1b357f"],
  CREAM: ["#f0e8d2", "#a59cae"],
  ORANGE: ["#f5782c", "#b03c30"],
  BAND: ["#eef4e6", "#9fb0bb"],
  TEAL: ["#1f7f86", "#12435a"],
  YELLOW: ["#f6d532", "#bf8a2c"],
  // Lamps: one colour, lit or not.
  AMBER: ["#ffc94a", "#ffc94a"],
  STOP: ["#ff4436", "#ff4436"],
  ICE: ["#d4fbff", "#d4fbff"],
  // Painted in the shader.
  HUB: ["#2f66d8", "#1b357f"],
  SPOKE: ["#20213a", "#0e0f20"],
  BUBBLE: ["#f0e8d2", "#a59cae"],
  VISOR: ["#20213a", "#0e0f20"],
  HAZARD: ["#f6d532", "#bf8a2c"],
  SIGN: ["#f6d532", "#bf8a2c"],
  ARM: ["#eef4e6", "#9fb0bb"],
  // Cloth, which moves, and draws its own edge.
  TAPE: ["#f6d532", "#bf8a2c"],
  TAIL: ["#1f7f86", "#12435a"],
};
export const KINDS = Object.keys(PAINT);
const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
export const NAMES = ["Tug", "Heron"];

// Seven parts a bike, and the joint each turns about.
export const PARTS = ["bike", "steer", "torso", "head", "arm", "fore", "loose"];
const P = Object.fromEntries(PARTS.map((p, i) => [p, i]));
const N = PARTS.length;
/** Each part's joint: Tug's, then Heron's. */
export const JOINTS = [
  { steer: [0, 0.8, 0.6], torso: [0, 0.74, -0.36], head: [0, 1.12, 0.06], arm: [-0.36, 1.07, -0.02], fore: [-0.55, 0.9, -0.06], loose: [0, 1.02, -0.36] },
  { steer: [0, 1.2, 0.52], torso: [0, 1.18, -0.32], head: [0, 1.7, 0], arm: [0.24, 1.59, -0.1], fore: [0.43, 1.36, -0.16], loose: [0, 1.22, -0.36] },
];
const HANGS = { steer: "bike", torso: "bike", head: "torso", arm: "torso", fore: "arm", loose: "torso" };
/** The sign's corner on the road, and the end of the barrier arm. */
export const TIPS = [new THREE.Vector3(-0.98, 0.045, -0.78), new THREE.Vector3(0.74, 2.62, -0.62)];

// ---- how it is built -------------------------------------------------------
const NONE = 99;
const V = (p) => new THREE.Vector3(p[0], p[1], p[2]);
const key = (p) => `${Math.round(p[0] * 2000)},${Math.round(p[1] * 2000)},${Math.round(p[2] * 2000)}`;

function sheet() {
  const out = { position: [], normal: [], aHull: [], aKind: [], aPart: [], aInk: [], aAt: [] };
  let shift = 0;
  /** One closed piece: faces of { pts, k, inside, uv }, its folds found by
   *  the angle between them. `crease` in degrees (over 180: no line at all);
   *  `soft` shades it round. */
  const piece = (faces, part, { crease = 32, soft = false } = {}) => {
    const n = new THREE.Vector3();
    const welded = new Map();
    const edges = new Map();
    for (const f of faces) {
      f.mid = [0, 1, 2].map((c) => f.pts.reduce((s, p) => s + p[c], 0) / f.pts.length);
      const normal = (pts) => {
        n.set(0, 0, 0);
        pts.forEach((p, i) => {
          const q = pts[(i + 1) % pts.length];
          n.x += (p[1] - q[1]) * (p[2] + q[2]);
          n.y += (p[2] - q[2]) * (p[0] + q[0]);
          n.z += (p[0] - q[0]) * (p[1] + q[1]);
        });
        return n.normalize();
      };
      normal(f.pts);
      if (n.dot(V(f.mid).sub(V(f.inside))) < 0) {
        f.pts = [...f.pts].reverse();
        if (f.uv) f.uv = [...f.uv].reverse();
        normal(f.pts);
      }
      f.n = n.clone();
      f.pts.forEach((p, i) => {
        const a = key(p);
        const b = key(f.pts[(i + 1) % f.pts.length]);
        if (!welded.has(a)) welded.set(a, new THREE.Vector3());
        welded.get(a).add(f.n);
        const e = a < b ? `${a}|${b}` : `${b}|${a}`;
        if (!edges.has(e)) edges.set(e, []);
        edges.get(e).push(f.n);
      });
    }
    const fold = Math.cos((crease * Math.PI) / 180);
    const put = (p, normal, hull, k, ink, at) => {
      out.position.push(p[0], p[1], p[2]);
      out.normal.push(normal.x, normal.y, normal.z);
      out.aHull.push(hull.x, hull.y, hull.z);
      out.aKind.push(k);
      out.aPart.push(part + shift);
      out.aInk.push(ink);
      out.aAt.push(at[0], at[1]);
    };
    for (const v of welded.values()) if (v.lengthSq() > 1e-9) v.normalize();
    for (const f of faces) {
      const uv = f.uv ?? f.pts.map((p) => [p[0], p[1]]);
      const mid = [0, 1].map((c) => uv.reduce((s, u) => s + u[c], 0) / uv.length);
      f.pts.forEach((p, i) => {
        const j = (i + 1) % f.pts.length;
        const q = f.pts[j];
        const a = V(p);
        const along = V(q).sub(a);
        const long = along.length();
        if (long < 1e-5) return;
        along.divideScalar(long);
        const to = V(f.mid).sub(a);
        const off = Math.sqrt(Math.max(0, to.lengthSq() - to.dot(along) ** 2));
        const [ka, kb] = [key(p), key(q)];
        const met = edges.get(ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`);
        const drawn = crease <= 180 && (met.length < 2 || met[0].dot(met[1]) < fold);
        const na = welded.get(ka);
        const nb = welded.get(kb);
        put(p, soft ? na : f.n, na, f.k, drawn ? 0 : NONE, uv[i]);
        put(q, soft ? nb : f.n, nb, f.k, drawn ? 0 : NONE, uv[j]);
        put(f.mid, f.n, f.n, f.k, drawn ? off : NONE, mid);
      });
    }
  };
  /** A skin over rings of as many points each, closed at both ends. `k` is
   *  a colour, or (ring, side) => one. */
  const loft = (rings, k, part, options = {}) => {
    const kind = typeof k === "function" ? k : () => k;
    const n = rings[0].length;
    const heart = rings.map((r) => [0, 1, 2].map((c) => r.reduce((s, p) => s + p[c], 0) / n));
    const faces = [];
    for (let i = 0; i + 1 < rings.length; i++) {
      const inside = heart[i].map((v, c) => (v + heart[i + 1][c]) / 2);
      for (let j = 0; j < n; j++) {
        const m = (j + 1) % n;
        faces.push({ pts: [rings[i][j], rings[i][m], rings[i + 1][m], rings[i + 1][j]], k: kind(i, j), inside });
      }
    }
    const last = rings.length - 1;
    faces.push({ pts: rings[0], k: kind(-1, 0), inside: heart[1] }, { pts: rings[last], k: kind(last, 0), inside: heart[last - 1] });
    // (A ring drawn in to a point leaves faces with no size.)
    piece(faces.filter((f) => new Set(f.pts.map(key)).size > 2), part, options);
  };
  return {
    piece,
    loft,
    /** The parts that follow are the second bike's. */
    second() {
      shift = N;
    },
    done() {
      const g = new THREE.BufferGeometry();
      for (const [name, data] of Object.entries(out)) g.setAttribute(name, new THREE.Float32BufferAttribute(data, name === "aAt" ? 2 : name.startsWith("a") && name !== "aHull" ? 1 : 3));
      return g;
    },
  };
}

/** A tube through `path` ([x, y, z, half width, half depth]), `n` sided. */
function limb(m, k, part, path, n = 6, options = {}) {
  const pts = path.map(V);
  const across = new THREE.Vector3(1, 0, 0);
  const rings = path.map(([, , , w, d = w], i) => {
    const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    if (i === 0 && Math.abs(t.x) > 0.8) across.set(0, 0, 1);
    across.addScaledVector(t, -across.dot(t)).normalize();
    const deep = new THREE.Vector3().crossVectors(t, across);
    return Array.from({ length: n }, (_, j) => {
      const u = ((j + 0.5) / n) * Math.PI * 2;
      return pts[i].clone().addScaledVector(across, Math.cos(u) * w).addScaledVector(deep, Math.sin(u) * d).toArray();
    });
  });
  m.loft(rings, k, part, { crease: 62, ...options });
}

/** Cross sections down the bike: each a z and the left half's outline from
 *  the top down, [x, y] pairs; the right half is its mirror. */
function body(m, k, part, sections, options) {
  m.loft(sections.map(([z, ...half]) => [
    ...half.map(([x, y]) => [x, y, z]),
    ...[...half].reverse().map(([x, y]) => [-x, y, z]),
  ]), k, part, options);
}

/** An upright slab: an outline [x, y] from z0 to z1, its front drawn in to
 *  `lean` of its size round (cx, cy). */
function plate(m, k, part, outline, z0, z1, { cx = 0, cy = 0, lean = 1, tip = 0, ...options } = {}) {
  m.loft([
    outline.map(([x, y]) => [x, y, z0]),
    outline.map(([x, y]) => [cx + (x - cx) * lean, cy + (y - cy) * lean, z1 + tip * (y - cy)]),
  ], k, part, options);
}

/** A wheel: a fat tyre with a rim sunk in each side. aAt is across it and up
 *  it, in its own radius. */
function wheel(m, part, z, r, half, rim) {
  const n = 20;
  const profile = [[-0.62 * half, 0.6, rim], [-half, 0.66, K.TYRE], [-half, 0.84, K.TYRE], [-0.62 * half, 1, K.TYRE], [0.62 * half, 1, K.TYRE], [half, 0.84, K.TYRE], [half, 0.66, K.TYRE], [0.62 * half, 0.6, rim]];
  const at = (x, s, j) => {
    const u = (j / n) * Math.PI * 2;
    return [x, r + Math.sin(u) * r * s, z + Math.cos(u) * r * s];
  };
  const faces = [];
  const uv = (pts) => pts.map(([, y, zz]) => [(zz - z) / r, (y - r) / r]);
  for (let i = 0; i + 1 < profile.length; i++) {
    for (let j = 0; j < n; j++) {
      const [xa, sa] = profile[i];
      const [xb, sb, k] = profile[i + 1];
      const pts = [at(xa, sa, j), at(xa, sa, j + 1), at(xb, sb, j + 1), at(xb, sb, j)];
      const u = ((j + 0.5) / n) * Math.PI * 2;
      const deep = 0.75 * r;
      faces.push({ pts, k: i === 0 ? K.TYRE : k === rim ? K.TYRE : k, inside: [0, r + Math.sin(u) * deep, z + Math.cos(u) * deep], uv: uv(pts) });
    }
  }
  for (const [x, inside] of [[-0.62 * half, 0], [0.62 * half, 0]]) {
    const pts = Array.from({ length: n }, (_, j) => at(x, 0.6, j));
    faces.push({ pts, k: rim, inside: [inside, r, z], uv: uv(pts) });
  }
  m.piece(faces, part, { crease: 50, soft: true });
}

/** A guard over a wheel: from angle `a` to `b` round it (0 ahead, 90 up). */
function guard(m, k, part, z, y, r, half, a, b, thick = 0.035, steps = 5) {
  const rings = Array.from({ length: steps + 1 }, (_, i) => {
    const u = ((a + ((b - a) * i) / steps) * Math.PI) / 180;
    const w = half * (i === 0 || i === steps ? 0.72 : 1);
    const on = (x, s) => [x, y + Math.sin(u) * s, z + Math.cos(u) * s];
    return [on(-w, r - 0.05), on(-w * 0.7, r + thick), on(w * 0.7, r + thick), on(w, r - 0.05), on(w * 0.6, r - 0.02), on(-w * 0.6, r - 0.02)];
  });
  m.loft(rings, k, part, { crease: 40 });
}

function head(m, k, part, [x, y, z], [w, h, d], jaw = 0.62) {
  // Rows from the crown down; aAt is the face's own, across and up.
  const rows = [[1, 0.45], [0.72, 0.86], [0.2, 1], [-0.35, 0.94], [-0.8, jaw], [-1, jaw * 0.6]];
  const n = 10;
  const rings = rows.map(([up, s]) => Array.from({ length: n }, (_, j) => {
    const u = ((j + 0.5) / n) * Math.PI * 2;
    return [x + Math.sin(u) * w * s, y + up * h, z + Math.cos(u) * d * s];
  }));
  const faces = [];
  const uv = (pts) => pts.map((p) => [(p[0] - x) / w + (p[2] < z - 0.02 ? 9 : 0), (p[1] - y) / h]);
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) faces.push([rings[i][j], rings[i][(j + 1) % n], rings[i + 1][(j + 1) % n], rings[i + 1][j]]);
  faces.push(rings[0], rings.at(-1));
  m.piece(faces.map((pts) => ({ pts, k, inside: [x, y, z], uv: uv(pts) })), part, { crease: 200, soft: true });
}

const SIDES = [1, -1];

/** Cloth from a way along it: `at(u, v)` a point, u from where it is held
 *  to its loose end, v across. aAt is (u, v); the shader moves it. */
function cloth(m, k, part, nu, nv, at) {
  const faces = [];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a / nu, b / nv]);
    faces.push({ pts: c.map(([u, v]) => at(u, v)), k, inside: [0, -9, 0], uv: c });
  }
  m.piece(faces, part, { crease: 200, soft: true });
}

/** A quilted sleeve or leg: puffs of `path`'s own widths, drawn in between. */
function quilt(m, k, part, path, puffs, n = 10, band = -1) {
  const at = (t) => {
    const f = t * (path.length - 1);
    const i = Math.min(path.length - 2, Math.floor(f));
    return path[i].map((v, c) => v + (path[i + 1][c] - v) * (f - i));
  };
  const rings = [];
  for (let i = 0; i < puffs; i++) {
    for (const [t, g] of [[0, 0.82], [0.22, 1], [0.78, 1]]) {
      const [x, y, z, w, d = w] = at((i + t) / puffs);
      rings.push([x, y, z, w * g, d * g]);
    }
  }
  const [x, y, z, w, d = w] = path.at(-1);
  rings.push([x, y, z, w * 0.82, d * 0.82]);
  limb(m, (i) => (Math.floor(i / 3) === band ? K.BAND : k), part, rings, n, { crease: 50 });
}

function tug(m) {
  const { bike, steer, torso, arm, fore, loose } = P;
  wheel(m, bike, -0.7, 0.35, 0.2, K.HUB);
  // The hull: black underneath, blue over it.
  body(m, K.BLACK, bike, [[-0.46, [0.16, 0.6], [0.22, 0.46], [0.14, 0.24]], [0.05, [0.2, 0.62], [0.27, 0.42], [0.17, 0.13]], [0.5, [0.16, 0.6], [0.22, 0.46], [0.14, 0.26]]]);
  body(m, (i, j) => (j === 7 ? K.CREAM : K.COBALT), bike, [
    [-0.2, [0.07, 0.76], [0.16, 0.72], [0.2, 0.62], [0.14, 0.54]],
    [0.12, [0.09, 0.9], [0.22, 0.83], [0.27, 0.68], [0.18, 0.54]],
    [0.46, [0.09, 0.92], [0.24, 0.85], [0.32, 0.7], [0.22, 0.56]],
  ]);
  // The nose: a shovel, wider than he is, over the front wheel.
  body(m, (i, j) => (i === 2 ? K.BLACK : j === 7 ? K.CREAM : K.COBALT), bike, [
    [0.4, [0.1, 0.93], [0.36, 0.86], [0.45, 0.72], [0.34, 0.62]],
    [0.78, [0.11, 0.84], [0.42, 0.77], [0.52, 0.65], [0.42, 0.57]],
    [1.14, [0.1, 0.63], [0.38, 0.6], [0.47, 0.53], [0.4, 0.48]],
  ]);
  // Its lamp, one bar the whole width of it.
  plate(m, K.AMBER, bike, [[0.36, 0.585], [0.41, 0.55], [0.36, 0.515], [-0.36, 0.515], [-0.41, 0.55], [-0.36, 0.585]], 1.1, 1.165);
  // The seat, and a broad square tail with its lamp.
  body(m, K.BLACK, bike, [[-0.02, [0.12, 0.74], [0.18, 0.68], [0.12, 0.56]], [-0.52, [0.17, 0.72], [0.24, 0.66], [0.16, 0.56]]]);
  body(m, (i, j) => (j === 5 ? K.CREAM : K.COBALT), bike, [[-0.46, [0.2, 0.8], [0.33, 0.74], [0.27, 0.64]], [-0.98, [0.24, 0.88], [0.4, 0.82], [0.33, 0.7]]]);
  plate(m, K.STOP, bike, [[0.33, 0.82], [0.33, 0.755], [-0.33, 0.755], [-0.33, 0.82]], -1.02, -0.96);
  guard(m, K.BLACK, bike, -0.7, 0.35, 0.42, 0.22, 100, 190);
  for (const s of SIDES) {
    // A gas bottle slung down each side, striped, its neck to the rear.
    limb(m, (i) => (i === 2 || i === 0 ? K.CREAM : K.HAZARD), bike, [[0.4 * s, 0.42, -0.22, 0.05], [0.4 * s, 0.42, -0.28, 0.115], [0.4 * s, 0.42, -0.78, 0.115], [0.4 * s, 0.42, -0.9, 0.05]], 8, { crease: 40 });
    limb(m, K.STEEL, bike, [[0.4 * s, 0.42, -0.88, 0.036], [0.4 * s, 0.42, -1.02, 0.05]], 6);
    // His legs out round it: dark work trousers with a pale band, big boots.
    quilt(m, K.SLATE, bike, [[0.17 * s, 0.76, -0.36, 0.14], [0.36 * s, 0.76, -0.06, 0.145], [0.46 * s, 0.66, 0.14, 0.12]], 2);
    limb(m, (i) => (i === 1 ? K.BAND : K.SLATE), bike, [[0.46 * s, 0.68, 0.12, 0.115], [0.45 * s, 0.53, 0.06, 0.11], [0.44 * s, 0.45, 0.03, 0.108], [0.42 * s, 0.32, -0.03, 0.095]], 7);
    limb(m, K.BLACK, bike, [[0.41 * s, 0.26, -0.14, 0.085, 0.07], [0.42 * s, 0.24, 0.0, 0.095, 0.085], [0.43 * s, 0.21, 0.18, 0.075, 0.055]], 6);
  }

  // What turns with the front wheel.
  wheel(m, steer, 0.76, 0.33, 0.165, K.HUB);
  for (const s of SIDES) {
    m.loft([[0.5, 0.7], [0.74, 0.36]].map(([z, y]) => [[0.2 * s, y + 0.07, z], [0.25 * s, y + 0.05, z], [0.25 * s, y - 0.06, z], [0.2 * s, y - 0.07, z]]), K.STEEL, steer);
    limb(m, K.BLACK, steer, [[0.14 * s, 0.94, 0.46, 0.028], [0.46 * s, 0.98, 0.36, 0.028], [0.62 * s, 0.94, 0.28, 0.03]], 5);
  }

  // The jacket: three fat quilts and a pale band, down over the tank.
  limb(m, K.SLATE, torso, [[0, 0.7, -0.42, 0.21, 0.16], [0, 0.82, -0.36, 0.24, 0.18]], 8);
  limb(m, (i) => (i === 4 ? K.BAND : K.ORANGE), torso, [
    [0, 0.76, -0.42, 0.22, 0.16], [0, 0.79, -0.38, 0.29, 0.21], [0, 0.88, -0.29, 0.31, 0.22], [0, 0.91, -0.27, 0.28, 0.2],
    [0, 0.925, -0.255, 0.335, 0.235], [0, 0.985, -0.2, 0.35, 0.24], [0, 1.0, -0.185, 0.31, 0.215],
    [0, 1.02, -0.17, 0.37, 0.25], [0, 1.13, -0.07, 0.35, 0.22], [0, 1.18, -0.02, 0.24, 0.16],
  ], 12, { crease: 40 });
  // A collar the helmet sits down in.
  limb(m, K.ORANGE, torso, [[0, 1.13, 0.0, 0.17, 0.15], [0, 1.18, 0.04, 0.205, 0.18], [0, 1.25, 0.06, 0.19, 0.17]], 9);
  quilt(m, K.ORANGE, torso, [[0.26, 1.1, -0.06, 0.15], [0.48, 1.06, 0.02, 0.155], [0.6, 0.99, 0.12, 0.125], [0.57, 0.96, 0.24, 0.095]], 3, 10, 1);
  limb(m, K.BLACK, torso, [[0.57, 0.965, 0.22, 0.075], [0.56, 0.96, 0.34, 0.07]], 6);
  // The helmet: a bubble, painted in the shader.
  head(m, K.BUBBLE, P.head, [0, 1.36, 0.09], [0.205, 0.205, 0.215], 0.72);
  for (const s of SIDES) limb(m, K.ORANGE, P.head, [[0.19 * s, 1.34, 0.06, 0.06], [0.235 * s, 1.34, 0.06, 0.05]], 8);

  // The arm that has the sign.
  quilt(m, K.ORANGE, arm, [[-0.3, 1.1, -0.04, 0.15], [-0.46, 1.03, -0.04, 0.155], [-0.55, 0.9, -0.06, 0.125]], 2);
  quilt(m, K.ORANGE, fore, [[-0.54, 0.94, -0.07, 0.125], [-0.63, 0.74, -0.09, 0.09]], 1, 10, 0);
  limb(m, K.BLACK, fore, [[-0.62, 0.77, -0.08, 0.075], [-0.655, 0.65, -0.1, 0.072]], 6);
  {
    // Post and sign: `t` metres down from his fist, `s` across.
    const from = V([-0.645, 0.69, -0.1]);
    const down = TIPS[0].clone().sub(from);
    const long = down.length();
    down.divideScalar(long);
    const across = new THREE.Vector3(1, 0, 0).addScaledVector(down, -down.x).normalize();
    const out = new THREE.Vector3().crossVectors(across, down);
    const at = (t, s, d = 0) => from.clone().addScaledVector(down, t).addScaledVector(across, s).addScaledVector(out, d).toArray();
    limb(m, K.STEEL, fore, [[...at(-0.28, 0), 0.024], [...at(long - 0.12, 0), 0.024]], 6);
    const half = 0.3;
    const mid = long - half;
    const corners = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    const inside = at(mid, 0, 0);
    const ring = (d) => corners.map(([s, t]) => at(mid + t * half, s * half, d));
    const [front, back] = [ring(0.034), ring(-0.012)];
    const faces = corners.map((_, i) => ({ pts: [front[i], front[(i + 1) % 4], back[(i + 1) % 4], back[i]], k: K.BLACK, inside }));
    faces.push({ pts: front, k: K.SIGN, inside, uv: corners }, { pts: back, k: K.SIGN, inside, uv: corners });
    m.piece(faces, fore);
  }

  // Two ends of barrier tape, tied round his back and streaming.
  for (const [x, y, long, way] of [[0.12, 1.02, 1.15, 0.16], [-0.1, 0.94, 0.9, -0.2]]) {
    cloth(m, K.TAPE, loose, 10, 1, (u, v) => [x + way * u + 0.02 * v, y + 0.12 * u + 0.085 * v, -0.36 - long * u]);
  }
}

function heron(m) {
  const { bike, steer, torso, arm, fore, loose } = P;
  wheel(m, bike, -0.7, 0.4, 0.08, K.SPOKE);
  // A small engine hung under a bare frame, and daylight all round it.
  body(m, K.SLATE, bike, [[-0.16, [0.07, 0.86], [0.12, 0.74], [0.1, 0.5]], [0.16, [0.08, 0.88], [0.14, 0.7], [0.1, 0.42]], [0.3, [0.05, 0.8], [0.08, 0.66], [0.05, 0.5]]]);
  body(m, K.CREAM, bike, [
    [-0.14, [0.05, 1.08], [0.09, 1.04], [0.09, 0.96], [0.05, 0.9]],
    [0.16, [0.07, 1.2], [0.13, 1.12], [0.14, 0.96], [0.07, 0.84]],
    [0.46, [0.04, 1.22], [0.08, 1.16], [0.09, 1.02], [0.05, 0.94]],
  ]);
  // One long flat seat, turned up at the end like a tail.
  body(m, K.BLACK, bike, [[0.08, [0.06, 1.15], [0.09, 1.1], [0.06, 1.03]], [-0.5, [0.08, 1.12], [0.11, 1.07], [0.07, 1.0]]]);
  body(m, K.CREAM, bike, [[-0.42, [0.07, 1.14], [0.1, 1.06], [0.06, 0.98]], [-0.8, [0.06, 1.2], [0.09, 1.14], [0.05, 1.08]], [-1.12, [0.01, 1.4], [0.03, 1.37], [0.015, 1.34]]]);
  plate(m, K.STOP, bike, [[0.035, 1.3], [0.035, 1.16], [-0.035, 1.16], [-0.035, 1.3]], -1.0, -0.94, { cy: 1.23, tip: 0.5 });
  // The swing arm, the shock, one high pipe.
  for (const s of SIDES) {
    limb(m, K.STEEL, bike, [[0.11 * s, 0.56, -0.08, 0.034], [0.115 * s, 0.4, -0.72, 0.03]], 5);
    limb(m, K.BLACK, bike, [[0.13 * s, 0.52, -0.06, 0.02], [0.27 * s, 0.5, -0.06, 0.022]], 5);
  }
  limb(m, K.ORANGE, bike, [[0, 0.98, -0.3, 0.045], [0, 0.6, -0.22, 0.045]], 6);
  limb(m, K.STEEL, bike, [[-0.1, 0.6, 0.24, 0.036], [-0.15, 0.8, 0.02, 0.038], [-0.15, 0.98, -0.42, 0.042], [-0.14, 1.06, -0.96, 0.062]], 7);

  wheel(m, steer, 0.84, 0.43, 0.07, K.SPOKE);
  for (const s of SIDES) {
    limb(m, K.STEEL, steer, [[0.105 * s, 0.42, 0.85, 0.03], [0.11 * s, 0.84, 0.69, 0.03]], 6);
    limb(m, K.YELLOW, steer, [[0.11 * s, 0.8, 0.705, 0.042], [0.115 * s, 1.26, 0.5, 0.042]], 6);
    limb(m, K.BLACK, steer, [[0.05 * s, 1.28, 0.48, 0.022], [0.24 * s, 1.38, 0.4, 0.022], [0.42 * s, 1.36, 0.3, 0.024]], 5);
  }
  // A long high beak of a guard, clear of the wheel, and the lamp over it.
  body(m, K.CREAM, steer, [[0.46, [0.05, 1.04], [0.08, 1.02], [0.07, 0.98]], [0.8, [0.06, 1.0], [0.1, 0.98], [0.08, 0.95]], [1.22, [0.006, 0.9], [0.02, 0.89], [0.01, 0.88]]]);
  plate(m, K.BLACK, steer, [[0.06, 1.42], [0.09, 1.34], [0.07, 1.06], [-0.07, 1.06], [-0.09, 1.34], [-0.06, 1.42]], 0.54, 0.62, { cy: 1.24, tip: -0.3 });
  plate(m, K.ICE, steer, [[0.022, 1.38], [0.022, 1.1], [-0.022, 1.1], [-0.022, 1.38]], 0.6, 0.645, { cy: 1.24, tip: -0.3 });

  // Up on the pegs, knees to the tank.
  for (const s of SIDES) {
    limb(m, K.SLATE, bike, [[0.1 * s, 1.24, -0.32, 0.1], [0.19 * s, 1.08, -0.06, 0.09], [0.2 * s, 0.95, 0.12, 0.072]], 7);
    limb(m, K.CREAM, bike, [[0.2 * s, 1.0, 0.13, 0.066], [0.205 * s, 0.9, 0.12, 0.07]], 6);
    limb(m, K.BLACK, bike, [[0.2 * s, 0.93, 0.1, 0.07], [0.205 * s, 0.72, 0.0, 0.066], [0.21 * s, 0.54, -0.08, 0.055]], 7);
    limb(m, K.BLACK, bike, [[0.21 * s, 0.52, -0.14, 0.048, 0.045], [0.215 * s, 0.51, 0.1, 0.045, 0.036]], 6);
  }
  // The coat: narrow, buttoned to the neck, a yellow sash of a band across.
  limb(m, (i) => (i === 2 ? K.YELLOW : K.TEAL), torso, [[0, 1.12, -0.36, 0.15, 0.12], [0, 1.26, -0.31, 0.135, 0.11], [0, 1.38, -0.24, 0.145, 0.115], [0, 1.44, -0.205, 0.155, 0.12], [0, 1.58, -0.12, 0.2, 0.12], [0, 1.66, -0.07, 0.13, 0.09]], 8);
  limb(m, K.YELLOW, torso, [[0, 1.6, -0.08, 0.1, 0.085], [0, 1.72, -0.03, 0.095, 0.085]], 8);
  limb(m, K.TEAL, torso, [[-0.17, 1.6, -0.1, 0.08], [-0.3, 1.5, -0.02, 0.07], [-0.4, 1.4, 0.08, 0.062], [-0.39, 1.39, 0.2, 0.05]], 7);
  limb(m, K.YELLOW, torso, [[-0.39, 1.39, 0.18, 0.056], [-0.38, 1.385, 0.24, 0.052]], 6);
  limb(m, K.BLACK, torso, [[-0.38, 1.385, 0.23, 0.045], [-0.36, 1.38, 0.33, 0.045]], 6);

  // The helmet: a bird's, a long beak ahead and a crest up off the back.
  body(m, (i, j) => (i > 1 && (j === 2 || j === 4) ? K.BLACK : K.YELLOW), P.head, [
    [-0.16, [0.03, 1.94], [0.065, 1.89], [0.07, 1.8], [0.04, 1.73]],
    [-0.07, [0.055, 2.0], [0.115, 1.93], [0.12, 1.8], [0.07, 1.69]],
    [0.07, [0.055, 2.01], [0.125, 1.93], [0.125, 1.81], [0.075, 1.69]],
    [0.18, [0.04, 1.96], [0.085, 1.9], [0.09, 1.81], [0.05, 1.71]],
    [0.34, [0.016, 1.86], [0.035, 1.835], [0.038, 1.79], [0.02, 1.74]],
    [0.54, [0.002, 1.755], [0.005, 1.75], [0.005, 1.74], [0.003, 1.735]],
  ]);
  for (const s of SIDES) m.loft([[-0.02, 0.123, 1.925, 1.845], [0.1, 0.121, 1.92, 1.85], [0.2, 0.082, 1.885, 1.84]].map(([z, x, y1, y0]) => [[x * s, y1, z], [(x + 0.014) * s, (y0 + y1) / 2, z], [x * s, y0, z], [(x - 0.03) * s, (y0 + y1) / 2, z]]), K.VISOR, P.head);
  // (One plume, up and back off the crown, as wide as a hand at its root.)
  m.loft([[0.1, 1.97, 1.93, 0.012], [0.02, 2.13, 1.95, 0.034], [-0.1, 2.27, 1.96, 0.04], [-0.26, 2.37, 2.06, 0.034], [-0.46, 2.41, 2.23, 0.022], [-0.7, 2.37, 2.35, 0.003]].map(([z, top, foot, w]) => [[0, top, z], [w, (top + foot) / 2, z], [0, foot, z], [-w, (top + foot) / 2, z]]), K.ORANGE, P.head);

  // The arm that has the barrier's, and the barrier's: a square boom, red
  // and white, a lamp on the end of it.
  limb(m, K.TEAL, arm, [[0.17, 1.6, -0.1, 0.08], [0.31, 1.5, -0.14, 0.07], [0.43, 1.36, -0.16, 0.062]], 7);
  limb(m, K.TEAL, fore, [[0.42, 1.38, -0.16, 0.064], [0.5, 1.33, -0.02, 0.05]], 7);
  limb(m, K.YELLOW, fore, [[0.49, 1.335, -0.035, 0.056], [0.515, 1.32, 0.02, 0.052]], 6);
  limb(m, K.BLACK, fore, [[0.51, 1.325, 0.01, 0.05], [0.535, 1.31, 0.07, 0.056]], 6);
  {
    const low = V([0.5, 0.96, 0.2]);
    const up = TIPS[1].clone().sub(low);
    const at = (t) => low.clone().addScaledVector(up, t).toArray();
    const n = 8;
    limb(m, (i) => (i < 0 || i >= n ? K.BLACK : K.ARM), fore, Array.from({ length: n + 1 }, (_, i) => [...at(i / n), 0.05 - 0.014 * (i / n), 0.034]), 4, { crease: 30 });
    limb(m, K.STOP, fore, [[...at(0.985), 0.03], [...at(1.02), 0.05], [...at(1.05), 0.03]], 6);
    limb(m, K.BLACK, fore, [[...at(-0.09), 0.066], [...at(0.02), 0.066]], 6);
  }

  // The coat's two tails, split at the back, wide and yellow inside.
  for (const s of SIDES) {
    cloth(m, K.TAIL, loose, 10, 4, (u, v) => {
      const across = 0.03 + (0.15 + 0.26 * u) * v + 0.13 * u;
      return [across * s, 1.2 - 0.12 * v * (1 - u) - 0.16 * u + 0.05 * v * u, -0.42 + 0.14 * v - (0.95 + 0.16 * v) * u];
    });
  }
}

export function bikersModel() {
  const m = sheet();
  tug(m);
  m.second();
  heron(m);
  return m.done();
}

// ---- how it is painted -----------------------------------------------------
const PLACE = /* glsl */ `
  attribute vec3 aHull;
  attribute float aKind;
  attribute float aPart;
  attribute vec2 aAt;
  uniform mat4 uParts[${N * 2}];
  uniform float uTwos;
  uniform float uWind;
  // Tape and coat tails stream, on twos.
  vec3 moved(vec3 p) {
    if (aKind > ${K.TAPE}.0 - 0.5) {
      bool tape = aKind < ${K.TAPE}.5;
      float t = uTwos * 1.9 - aAt.x * (tape ? 8.4 : 4.8) + sign(p.x) * 1.3 + aAt.y * 0.8;
      float far = aAt.x * uWind;
      p += (tape ? vec3(0.13, 0.1, 0.03) : vec3(0.09, 0.13, 0.05)) * vec3(sin(t), sin(t * 0.8 + 1.7), cos(t)) * far;
      p.y += 0.1 * far * sin(uTwos * 0.7);
    }
    return p;
  }
`;

const VERTEX = /* glsl */ `
  ${PLACE}
  attribute float aInk;
  varying float vKind;
  varying float vInk;
  varying vec2 vAt;
  varying vec3 vN;
  varying vec3 vWorld;
  varying vec3 vPart; // where on him it is
  void main() {
    vKind = aKind;
    vInk = aInk;
    vAt = aAt;
    vPart = position;
    mat4 m = uParts[int(aPart + 0.5)];
    vec4 w = m * vec4(moved(position), 1.0);
    vWorld = w.xyz;
    vN = mat3(m) * normal;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const HULL = /* glsl */ `
  ${PLACE}
  uniform vec2 uScreen;
  uniform vec2 uLine;
  void main() {
    mat4 m = uParts[int(aPart + 0.5)];
    gl_Position = projectionMatrix * viewMatrix * m * vec4(moved(position), 1.0);
    vec3 n = mat3(projectionMatrix) * mat3(viewMatrix) * mat3(m) * aHull;
    float px = mix(uLine.x, uLine.y, smoothstep(9.0, 50.0, gl_Position.w));
    vec2 way = n.xy * uScreen;
    gl_Position.xy += way / max(length(way), 1e-5) * px * 2.0 / uScreen * gl_Position.w;
    // (Cloth draws its own edge.)
    if (aKind > ${K.TAPE}.0 - 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

const FRAGMENT = (plain) => {
  const vec = (c) => `vec3(${c.map((v) => v.toFixed(5)).join(", ")})`;
  const srgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const ink = (hex) => vec(plain ? srgb(hex) : pot(hex));
  const list = (i) => KINDS.map((k) => ink(PAINT[k][i])).join(", ");
  return /* glsl */ `
  ${plain ? "" : COMMON}
  uniform float uInkPx;
  uniform float uTwos;
  varying float vKind;
  varying float vInk;
  varying vec2 vAt;
  varying vec3 vN;
  varying vec3 vWorld;
  varying vec3 vPart; // where on him it is
  const vec3 LIT[${KINDS.length}] = vec3[](${list(0)});
  const vec3 SHADE[${KINDS.length}] = vec3[](${list(1)});
  const vec3 LINE = ${ink(INK)};
  float in_(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }
  float rag(float v) { return fract(sin(v * 127.1) * 43758.5453); }
  // A tooth-edged noise down one line.
  float torn(float v) { float i = floor(v); float f = v - i; return mix(rag(i), rag(i + 1.0), f); }

  void main() {
    int k = int(vKind + 0.5);
    vec3 n = normalize(vN);
    // One light: from over the lens's shoulder, high and to one side, so
    // each of them always shows both his colours.
    vec2 eye = normalize(cameraPosition.xz - vWorld.xz + 1e-4);
    vec3 L = normalize(vec3(eye.x * 0.5 + eye.y * 0.55, 0.72, eye.y * 0.5 - eye.x * 0.55));
    float lit = in_(0.36 - dot(n, L));
    vec3 col = mix(SHADE[k], LIT[k], lit);
    if (k == ${K.TYRE}) {
      // The road's rush on it: pale above, black below, the edge between
      // them dragged into streaks.
      float edge = vAt.y + 0.24 - 0.5 * (torn(vWorld.x * 60.0 + vWorld.z * 60.0 + floor(uTwos) * 5.0) - 0.5);
      col = mix(SHADE[k], LIT[k], in_(-edge));
    }
    if (k == ${K.HUB}) {
      // A plain blue disc, a pale ring, and slots that spin.
      float r = length(vAt);
      float turn = atan(vAt.y, vAt.x) + floor(uTwos) * 2.1;
      col = mix(col, LINE, in_(abs(r - 0.34) - 0.075) * step(0.6, fract(turn * 0.4775)));
      col = mix(col, ${ink("#f0e8d2")}, in_(abs(r - 0.53) - 0.03));
      col = mix(col, ${ink("#f0e8d2")}, in_(r - 0.12));
    }
    if (k == ${K.SPOKE}) {
      // Wire, blurred to a few bright arcs.
      float r = length(vAt);
      float turn = atan(vAt.y, vAt.x) + floor(uTwos) * 2.1;
      col = mix(LIT[${K.SLATE}], SHADE[${K.SLATE}], in_(r - 0.5));
      col = mix(col, LIT[${K.STEEL}], in_(abs(fract(turn * 0.955) - 0.5) - 0.07) * step(0.14, r));
      col = mix(col, ${ink("#f6d532")}, in_(r - 0.14));
      col = mix(col, ${ink("#f6d532")}, in_(abs(r - 0.56) - 0.035));
    }
    if (k == ${K.BUBBLE}) {
      // One wide dark window with a flat glint; a stripe over the crown.
      if (vAt.x < 4.0) {
        vec2 q = abs(vAt - vec2(0.0, 0.02)) - vec2(0.62, 0.2);
        float glass = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.22;
        col = mix(col, LINE, in_(glass - 0.07));
        col = mix(col, ${ink("#233a6e")}, in_(glass));
        col = mix(col, ${ink("#ff9a4a")}, in_(max(glass + 0.05, vAt.y + 0.12)));
        col = mix(col, ${ink("#cfeaf2")}, in_(max(glass + 0.05, abs(vAt.x + 0.42 - 0.5 * vAt.y) - 0.08)));
      }
      float mid = vAt.x > 4.0 ? vAt.x - 9.0 : vAt.x;
      if (vAt.x > 4.0 || vAt.y > 0.5) col = mix(col, mix(SHADE[${K.COBALT}], LIT[${K.COBALT}], lit), in_(abs(mid) - 0.2));
    }
    if (k == ${K.VISOR}) col = mix(col, ${ink("#7fe0e6")}, in_(abs(vAt.y - 1.888) - 0.012));
    if (k == ${K.HAZARD} || k == ${K.TAPE}) {
      // Slanted black bars.
      float along = k == ${K.TAPE} ? vAt.x * 7.0 + vAt.y * 0.6 : (vPart.z + vPart.y * 0.8) * 5.4;
      col = mix(col, k == ${K.TAPE} ? LINE : SHADE[${K.BLACK}], in_((abs(fract(along) - 0.5) - 0.24) * 0.2));
    }
    if (k == ${K.SIGN}) {
      // A road sign: a black border, two chevrons, and what the road did to
      // its lowest corner.
      float d = abs(vAt.x) + abs(vAt.y);
      col = mix(col, LINE, in_(abs(d - 0.83) - 0.045));
      float v = vAt.y - abs(vAt.x) * 0.8;
      if (d < 0.74) col = mix(col, LINE, in_(min(abs(v + 0.32), abs(v - 0.06)) - 0.085));
      col = mix(col, LIT[${K.STEEL}], in_(0.78 - vAt.y + 0.1 * torn(vAt.x * 9.0)));
    }
    if (k == ${K.ARM}) {
      float along = dot(vPart - vec3(0.5, 0.96, 0.2), vec3(0.0688, 0.4756, -0.235)) * 4.0;
      col = mix(col, mix(${ink("#8e1f34")}, ${ink("#e8352f")}, lit), in_((abs(fract(along) - 0.5) - 0.25) * 0.2));
    }
    if (k == ${K.TAIL}) {
      // Yellow on the inside; folds down it; its edge drawn, and torn a
      // little at the end.
      float rags = 0.985 - 0.06 * torn(vAt.y * 6.0) - vAt.x;
      if (rags < 0.0) discard;
      bool within = gl_FrontFacing;
      col = within ? mix(SHADE[${K.YELLOW}], LIT[${K.YELLOW}], lit) : col;
      float fold = sin(uTwos * 1.9 - vAt.x * 4.8 + vAt.y * 7.0);
      col = mix(col, within ? SHADE[${K.YELLOW}] : SHADE[k], in_(0.45 - fold));
      col = mix(col, LINE, in_(min(min(vAt.y, 1.0 - vAt.y) - 1.4 * fwidth(vAt.y), rags - 1.4 * fwidth(vAt.x))));
    }
    if (k == ${K.TAPE}) col = mix(col, LINE, in_(min(vAt.y, 1.0 - vAt.y) - 0.9 * fwidth(vAt.y)));
    bool lamp = k == ${K.AMBER} || k == ${K.STOP} || k == ${K.ICE};
    if (vInk < 50.0) {
      // The folds, a pixel wide, lighter the further off he is.
      float w = max(fwidth(vInk), 1e-5);
      float line = clamp(0.5 * uInkPx + 0.5 - vInk / w, 0.0, 1.0);
      col = mix(col, LINE, line * (1.0 - 0.6 * smoothstep(12.0, 45.0, distance(cameraPosition, vWorld))));
    }
    ${plain ? "gl_FragColor = vec4(col, 1.0);" : `
    if (lamp) col *= 1.5;
    col = cityFog(col, vWorld, lamp ? 1.0 : 0.3);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>`}
  }
`;
};

const LINE_FRAGMENT = (plain) => `void main() {
  gl_FragColor = vec4(${(plain ? [1, 3, 5].map((i) => parseInt(INK.slice(i, i + 2), 16) / 255) : pot(INK)).map((v) => v.toFixed(5)).join(", ")}, 1.0);
  ${plain ? "" : "#include <tonemapping_fragment>\n  #include <colorspace_fragment>"}
}`;

/** The paint and its shell as two meshes over `geometry`. `plain`: colours
 *  as they are on screen and no city air, for the rear-view screen. */
export function paintedPair(geometry, uniforms, plain = false) {
  const paint = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT(plain) }));
  const line = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms, vertexShader: HULL, fragmentShader: LINE_FRAGMENT(plain) }));
  for (const [mesh, name] of [[paint, "bikers"], [line, "bikers_line"]]) {
    mesh.name = mesh.material.name = plain ? `${name}_rear` : name;
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
  }
  return [paint, line];
}

// ---- what lies on the road ---------------------------------------------------
// One draw of thin shapes: a shadow lies flat, a scrape lies flat, a spark is
// a sliver turned to the lens. (vShape: which.)
const SHADOW = 0;
const SCRAPE = 1;
const SPARK = 2;
const MOST = 128;

function roadShapes() {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  const attribute = () => new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const place = attribute();
  const along = attribute();
  geometry.setAttribute("aPlace", place);
  geometry.setAttribute("aAlong", along);
  geometry.instanceCount = 0;
  const material = new THREE.ShaderMaterial({
    name: "bikers_road",
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -8,
    vertexShader: /* glsl */ `
      attribute vec4 aPlace;
      attribute vec4 aAlong;
      varying vec2 vAt;
      varying vec2 vSize;
      flat varying int vShape;
      varying float vSeed;
      void main() {
        vShape = int(aAlong.w);
        vSeed = fract(aAlong.w);
        vAt = position.xy;
        vSize = vec2(aPlace.w, length(aAlong.xyz));
        vec3 side = normalize(vec3(-aAlong.z, 0.0, aAlong.x) + 1e-6);
        if (vShape == ${SPARK}) side = normalize(cross(aAlong.xyz, cameraPosition - aPlace.xyz) + 1e-6);
        vec3 at = aPlace.xyz + aAlong.xyz * position.y + side * position.x * aPlace.w;
        gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vAt;
      varying vec2 vSize;
      flat varying int vShape;
      varying float vSeed;
      float rnd(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float grain(vec2 p) {
        vec2 i = floor(p);
        vec2 f = p - i;
        f *= f * (3.0 - 2.0 * f);
        return mix(mix(rnd(i), rnd(i + vec2(1, 0)), f.x), mix(rnd(i + vec2(0, 1)), rnd(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        vec3 col = ${`vec3(${pot(INK).map((v) => v.toFixed(5)).join(", ")})`};
        float a;
        vec2 p = vAt * vSize;
        if (vShape == ${SPARK}) {
          // White where it is struck, then yellow, then orange.
          float t = vAt.y * 0.5 + 0.5;
          a = step(abs(vAt.x), 1.0 - 0.8 * t);
          col = t < 0.22 ? vec3(${pot("#fffbe6").map((v) => v.toFixed(4)).join(", ")}) : t < 0.55 ? vec3(${pot("#ffd83a").map((v) => v.toFixed(4)).join(", ")}) : vec3(${pot("#ff7a12").map((v) => v.toFixed(4)).join(", ")});
          col *= 1.3;
        } else {
          // A dry brush, dragged along the way he goes.
          float edge = max(abs(p.x) - vSize.x * 0.72, abs(p.y) - vSize.y * 0.86);
          edge += (0.42 * (grain(vec2(p.x * 13.0, p.y * 1.3) + vSeed * 40.0) - 0.5) + 0.2 * (grain(p * vec2(4.0, 6.0) + vSeed * 9.0) - 0.5)) * min(1.0, vSize.x * 2.4);
          a = (vShape == ${SHADOW} ? 0.82 : 0.9) * clamp(0.5 - edge / max(fwidth(edge), 1e-4), 0.0, 1.0);
        }
        if (a < 0.01) discard;
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "bikers_road";
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  let n = 0;
  return {
    mesh,
    begin() {
      n = 0;
    },
    /** One shape: its middle, half its width, and half its length as a way. */
    put(shape, x, y, z, half, dx, dy, dz, seed = 0) {
      if (n >= MOST) return;
      place.setXYZW(n, x, y, z, half);
      along.setXYZW(n, dx, dy, dz, shape + seed * 0.98);
      n++;
    },
    end() {
      geometry.instanceCount = n;
      if (!n) return;
      for (const a of [place, along]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * 4);
        a.needsUpdate = true;
      }
    },
  };
}

/** The two of them, in `scene`. chase-bikers.js says where they are. */
export function createBikers(scene, shared, { reduced = false } = {}) {
  const geometry = bikersModel();
  const matrices = Array.from({ length: N * 2 }, () => new THREE.Matrix4().makeScale(0, 0, 0));
  const uniforms = {
    ...shared,
    uParts: { value: matrices },
    uTwos: { value: 0 },
    uWind: { value: reduced ? 0.35 : 1 },
    uScreen: { value: new THREE.Vector2(1440, 900) },
    uLine: { value: new THREE.Vector2(1.7, 0.7) },
    uInkPx: { value: 1.1 },
  };
  const [paint, line] = paintedPair(geometry, uniforms);
  line.onBeforeRender = (renderer) => {
    const size = renderer.getDrawingBufferSize(uniforms.uScreen.value);
    uniforms.uLine.value.set(1.7, 0.7).multiplyScalar(size.y / 900);
  };
  const road = roadShapes();
  const group = new THREE.Group();
  group.name = "bikers_pair";
  group.add(paint, line, road.mesh);
  group.visible = false;
  group.matrixAutoUpdate = false;
  scene.add(group);

  const joint = new THREE.Matrix4();
  const turn = new THREE.Matrix4();
  const euler = new THREE.Euler(0, 0, 0, "YXZ");
  const tip = new THREE.Vector3();

  return {
    group,
    geometry,
    uniforms,
    road,
    /**
     * Put bike `n` (0 Tug, 1 Heron) on the road: x, y, z, `heading`, the
     * road's `slope`, its `lean` (positive to its left) and `spin`; and the
     * turn of each part about its joint (`turns`, [x, y, z] radians).
     */
    pose(n, { x, y, z, heading, slope = 0, lean = 0, lift = 0 }, turns = {}) {
      const base = n * N;
      const root = matrices[base].makeRotationFromEuler(euler.set(slope, heading, -lean)).setPosition(x, y + lift, z);
      for (const name of PARTS.slice(1)) {
        const [jx, jy, jz] = JOINTS[n][name];
        const m = matrices[base + P[name]].makeTranslation(jx, jy, jz);
        const r = turns[name];
        if (r) m.multiply(turn.makeRotationFromEuler(euler.set(r[0], r[1], r[2])));
        m.multiply(joint.makeTranslation(-jx, -jy, -jz));
        m.premultiply(HANGS[name] === "bike" ? root : matrices[base + P[HANGS[name]]]);
      }
    },
    /** Where the sign's corner is, or the barrier arm's end, as last posed. */
    tip(n, out = tip) {
      return out.copy(TIPS[n]).applyMatrix4(matrices[n * N + P.fore]);
    },
    hide(n) {
      for (let i = 0; i < N; i++) matrices[n * N + i].makeScale(0, 0, 0);
    },
    /** The cloth's own clock: twelve drawings a second. */
    clock(t) {
      uniforms.uTwos.value = Math.floor(t / TWOS);
    },
    dispose() {
      group.removeFromParent();
      geometry.dispose();
      road.mesh.geometry.dispose();
      for (const mesh of [paint, line, road.mesh]) mesh.material.dispose();
    },
  };
}

export { SHADOW, SCRAPE, SPARK };
