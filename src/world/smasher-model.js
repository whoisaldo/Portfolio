// src/world/smasher-model.js: Adam Smasher, three metres of black plate with
// what is left of a face: a bone-white mask cracked down the middle, red in
// its sockets, a black respirator for a jaw, sunk between shoulders wider than
// a door. A gun is built into the right arm and a rack of missiles folds up
// from behind the right shoulder.
//
// Metres, y up from the ground he stands on, facing +z, his left at +x. All
// flat faces, each with its own edge to draw a line on (aInk), in fourteen parts
// that smasher.js turns about the joints below.
import * as THREE from "three";

export const KINDS = ["PLATE", "FRAME", "STEEL", "BONE", "JAW", "HOSE", "RED", "GLOW", "MARK", "EYE"];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
export const PARTS = ["pelvis", "torso", "head", "upperR", "foreR", "upperL", "foreL", "thighR", "shinR", "thighL", "shinL", "pod", "footR", "footL"];
export const P = Object.fromEntries(PARTS.map((p, i) => [p, i]));
/** The joints as he is modelled: standing. */
export const JOINT = {
  waist: [0, 1.5, 0], neck: [0, 2.44, 0.08], pod: [-0.36, 2.5, -0.42],
  shoulderR: [-0.68, 2.36, 0], elbowR: [-0.93, 1.86, -0.05], wristR: [-0.96, 1.28, 0.12],
  shoulderL: [0.68, 2.36, 0], elbowL: [0.93, 1.86, -0.05], wristL: [0.96, 1.28, 0.12],
  hipR: [-0.25, 1.4, 0], kneeR: [-0.34, 0.8, 0.08], ankleR: [-0.4, 0.2, -0.04],
  hipL: [0.25, 1.4, 0], kneeL: [0.34, 0.8, 0.08], ankleL: [0.4, 0.2, -0.04],
};
/** The chin, and how much larger than anyone else's his head is. */
export const FACE = [0, 2.46, 0.2];
export const SKULL = 1.62;

const add = (a, b, s = 1) => a.map((v, i) => v + b[i] * s);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };

function bench() {
  const position = [];
  const normal = [];
  const kind = [];
  const part = [];
  const ink = [];
  const at = [];
  /** Corners counter-clockwise from outside; `lines`: whether its edges are
   *  inked, or a flag an edge; `uv`: where on its drawing each corner is. */
  const face = (pts, k, p, lines = true, uv = null) => {
    const c = pts.reduce((s, q) => add(s, q, 1 / pts.length), [0, 0, 0]);
    let n = [0, 0, 0];
    pts.forEach((a, i) => { n = add(n, cross(sub(a, c), sub(pts[(i + 1) % pts.length], c))); });
    n = unit(n);
    const mid = uv && uv.reduce((s, q) => [s[0] + q[0] / uv.length, s[1] + q[1] / uv.length], [0, 0]);
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length];
      const long = Math.hypot(...sub(b, a));
      if (long < 1e-5) return;
      const e = unit(sub(b, a));
      const w = sub(c, a);
      const off = Math.sqrt(Math.max(dot(w, w) - dot(w, e) ** 2, 0));
      [[a, 0, uv?.[i]], [b, 0, uv?.[(i + 1) % pts.length]], [c, off, mid]].forEach(([v, d, t]) => {
        position.push(...v);
        normal.push(...n);
        kind.push(k);
        part.push(p);
        ink.push((Array.isArray(lines) ? lines[i] : lines) ? d : 9);
        at.push(...(t ?? [9, 9]));
      });
    });
  };
  return {
    face,
    /** Rings of as many points each, joined up and closed at both ends.
     *  (`hoops`: lines round its two ends and down every fifth seam.) */
    solid(rings, k, p, lines = true) {
      const n = rings[0].length;
      const c = rings.flat().reduce((s, q) => add(s, q, 1 / (n * rings.length)), [0, 0, 0]);
      let volume = 0;
      for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) volume += dot(sub(rings[i][j], c), cross(sub(rings[i][(j + 1) % n], rings[i][j]), sub(rings[i + 1][j], rings[i][j])));
      if (volume < 0) rings = rings.map((r) => [...r].reverse());
      for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) face([rings[i][j], rings[i][(j + 1) % n], rings[i + 1][(j + 1) % n], rings[i + 1][j]], k, p, lines === "hoops" ? [i === 0, false, i === rings.length - 2, j % 5 === 0] : lines);
      face([...rings[0]].reverse(), k, p, !!lines);
      face(rings.at(-1), k, p, !!lines);
    },
    done() {
      // Which way each corner is pushed out for the line round him: the mean
      // of the faces that meet there, so the line does not break at an edge.
      const sum = new Map();
      const key = (i) => `${part[i]}|${[0, 1, 2].map((c) => Math.round(position[i * 3 + c] * 400)).join()}`;
      for (let i = 0; i < kind.length; i++) sum.set(key(i), add(sum.get(key(i)) ?? [0, 0, 0], normal.slice(i * 3, i * 3 + 3)));
      const out = [];
      for (let i = 0; i < kind.length; i++) out.push(...unit(sum.get(key(i))));
      const g = new THREE.BufferGeometry();
      for (const [name, list, n] of [["position", position, 3], ["normal", normal, 3], ["aOut", out, 3], ["aKind", kind, 1], ["aPart", part, 1], ["aInk", ink, 1], ["aAt", at, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
      return g;
    },
  };
}

/** A rectangle with its corners cut, `w` and `d` its halves along u and v. */
const ring = (c, u, v, w, d, cut) => {
  const h = Math.min(cut, w * 0.9, d * 0.9);
  return [[w - h, d], [w, d - h], [w, -d + h], [w - h, -d], [-w + h, -d], [-w, -d + h], [-w, d - h], [-w + h, d]].map(([a, b]) => add(add(c, u, a), v, b));
};
const X = [1, 0, 0];
const Y = [0, 1, 0];
const Z = [0, 0, 1];

export function smasherModel() {
  const m = bench();
  /** Level rings one over another: [y, half width, half depth, cut, x, z]. */
  const stack = (k, p, list, lines) => m.solid(list.map(([y, w, d, h = 0.04, x = 0, z = 0]) => ring([x, y, z], X, Z, w, d, h)), k, p, lines);
  /** Rings along a bone: [how far along, half width, half depth, cut, aside, forward]. */
  const along = (k, p, a, b, list, lines) => {
    const n = unit(sub(b, a));
    const u = unit(add(X, n, -dot(X, n)));
    const v = cross(n, u).map((c) => -c); // forward
    m.solid(list.map(([t, w, d, h = 0.03, ou = 0, ov = 0]) => ring(add(add(add(a, sub(b, a), t), u, ou), v, ov), u, v, w, d, h)), k, p, lines);
  };
  /** A plate: an outline laid on a surface `at(x, y)`, `thick` proud of it,
   *  its edge bevelled. Mirrored by s. */
  const plate = (k, p, s, pts, at, thick, inset = 0.86, uv = null) => {
    const c = pts.reduce((q, r) => [q[0] + r[0] / pts.length, q[1] + r[1] / pts.length], [0, 0]);
    const lay = (q, up) => { const [x, y, z, n = Z] = at(...q); const r = add([x, y, z], n, up); return [r[0] * s, r[1], r[2]]; };
    const small = pts.map(([x, y]) => [c[0] + (x - c[0]) * inset, c[1] + (y - c[1]) * inset]);
    const rings = [pts.map((q) => lay(q, -0.02)), pts.map((q) => lay(q, thick * 0.55)), small.map((q) => lay(q, thick))];
    const flip = s < 0;
    const r = flip ? rings.map((l) => [...l].reverse()) : rings;
    const o = flip ? [...small].reverse() : small;
    for (let i = 0; i < 2; i++) for (let j = 0; j < pts.length; j++) m.face([r[i][j], r[i][(j + 1) % pts.length], r[i + 1][(j + 1) % pts.length], r[i + 1][j]], k, p);
    m.face(r[2], uv ? K.MARK : k, p, true, uv && o.map(([x, y]) => uv(x, y)));
  };
  const tube = (k, p, path, n = 8) => {
    const rings = path.map(([x, y, z, r], i) => {
      const a = path[Math.max(i - 1, 0)];
      const b = path[Math.min(i + 1, path.length - 1)];
      const t = unit(sub(b.slice(0, 3), a.slice(0, 3)));
      const u = unit(cross(Math.abs(t[1]) > 0.9 ? X : Y, t));
      const v = cross(t, u);
      return Array.from({ length: n }, (_, j) => add(add([x, y, z], u, Math.cos((j / n) * Math.PI * 2) * r), v, Math.sin((j / n) * Math.PI * 2) * r));
    });
    m.solid(rings, k, p, false);
  };
  const box = (k, p, [x0, y0, z0], [x1, y1, z1], cut = 0.012) => stack(k, p, [[y0, (x1 - x0) / 2, (z1 - z0) / 2, cut, (x0 + x1) / 2, (z0 + z1) / 2], [y1, (x1 - x0) / 2, (z1 - z0) / 2, cut, (x0 + x1) / 2, (z0 + z1) / 2]]);

  // ---- the hips ----
  stack(K.FRAME, P.pelvis, [[1.24, 0.13, 0.13, 0.04], [1.36, 0.27, 0.18, 0.06], [1.5, 0.24, 0.17, 0.05], [1.56, 0.17, 0.13, 0.04]]);
  plate(K.PLATE, P.pelvis, 1, [[0, 1.0], [0.1, 1.12], [0.17, 1.42], [0.1, 1.52], [-0.1, 1.52], [-0.17, 1.42], [-0.1, 1.12]], (x, y) => [x, y, 0.17 + (y - 1.0) * 0.06], 0.06);
  stack(K.GLOW, P.pelvis, [[1.36, 0.045, 0.012, 0.01, 0, 0.262], [1.385, 0.045, 0.012, 0.01, 0, 0.264]], false);
  for (const s of [1, -1]) {
    // Skirts of plate over each hip.
    const n = unit([1, 0.12, 0.25]);
    plate(K.PLATE, P.pelvis, s, [[-0.12, 1.06], [0.1, 1.02], [0.16, 1.3], [0.12, 1.54], [-0.12, 1.56], [-0.17, 1.32]], (x, y) => [0.4 - (y - 1.02) * 0.2 - Math.abs(x) * 0.18, y, x + 0.02, n], 0.05);
    plate(K.PLATE, P.pelvis, s, [[0.12, 1.14], [0.27, 1.16], [0.33, 1.44], [0.2, 1.5]], (x, y) => [x, y, 0.21 - (x - 0.1) * 0.2], 0.05);
    tube(K.HOSE, P.pelvis, [[s * 0.16, 1.52, 0.1, 0.026], [s * 0.22, 1.42, 0.17, 0.026], [s * 0.3, 1.32, 0.12, 0.026]]);
  }

  // ---- the waist: a spine of steel rings, hoses round it ----
  for (let i = 0; i < 4; i++) stack(i % 2 ? K.STEEL : K.FRAME, P.torso, [[1.5 + i * 0.072, 0.16 + i * 0.012, 0.13 + i * 0.008, 0.05], [1.53 + i * 0.072, 0.185 + i * 0.012, 0.15 + i * 0.008, 0.05], [1.566 + i * 0.072, 0.16 + i * 0.012, 0.13 + i * 0.008, 0.05]]);
  for (const s of [1, -1]) {
    tube(K.HOSE, P.torso, [[s * 0.17, 1.5, 0.1, 0.03], [s * 0.25, 1.62, 0.15, 0.03], [s * 0.27, 1.74, 0.16, 0.03], [s * 0.24, 1.84, 0.18, 0.03]]);
    tube(K.HOSE, P.torso, [[s * 0.08, 1.5, 0.15, 0.022], [s * 0.1, 1.64, 0.2, 0.022], [s * 0.1, 1.8, 0.24, 0.022]]);
  }
  // ---- the chest ----
  stack(K.FRAME, P.torso, [[1.74, 0.24, 0.19, 0.06, 0, 0.02], [1.92, 0.42, 0.27, 0.08, 0, 0.02], [2.2, 0.56, 0.33, 0.1, 0, 0.01], [2.44, 0.58, 0.31, 0.1, 0, -0.01], [2.56, 0.4, 0.23, 0.08, 0, -0.03]]);
  for (const s of [1, -1]) {
    // Two slabs for a chest; ribs under them with the furnace showing.
    plate(K.PLATE, P.torso, s, [[0.05, 2.04], [0.3, 1.99], [0.53, 2.12], [0.57, 2.36], [0.38, 2.5], [0.08, 2.46]], (x, y) => [x, y, 0.35 - Math.max(x - 0.2, 0) * 0.22 - Math.max(y - 2.3, 0) * 0.35], 0.1, 0.84);
    plate(K.PLATE, P.torso, s, [[0.2, 2.17], [0.42, 2.2], [0.44, 2.33], [0.22, 2.36]], (x, y) => [x, y, 0.44 - Math.max(x - 0.2, 0) * 0.22], 0.035, 0.8, s > 0 ? (x, y) => [(x - 0.325) / 0.1, (y - 2.265) / 0.1] : null);
    for (let i = 0; i < 3; i++) {
      const y = 1.79 + i * 0.07;
      const w = 0.23 + i * 0.045;
      m.solid([0, 1].map((t) => [[0.07, 0.0], [w, 0.022], [w, 0.046], [0.07, 0.028]].map(([x, h]) => [s * x, y + h, 0.27 + i * 0.025 - (x - 0.07) * 0.26 + t * 0.018])), K.GLOW, P.torso, false);
      m.solid([0, 1].map((t) => [[0.06, 0.028], [w + 0.03, 0.05], [w + 0.03, 0.074], [0.06, 0.07]].map(([x, h]) => [s * x, y + h, 0.25 + i * 0.025 - (x - 0.07) * 0.26 + t * 0.07])), K.PLATE, P.torso);
    }
    // The collar: plates that stand up round the head.
    plate(K.PLATE, P.torso, s, [[0.17, 2.5], [0.4, 2.48], [0.42, 2.66], [0.3, 2.82], [0.19, 2.72]], (x, y) => [x + (y - 2.5) * 0.16, y, 0.03 + (0.42 - x) * 0.2, unit([0.5, 0.35, 0.8])], 0.06);
    plate(K.PLATE, P.torso, s, [[-0.28, 2.5], [0.06, 2.5], [0.02, 2.74], [-0.24, 2.84]], (x, y) => [0.4 + (y - 2.5) * 0.12, y, x, X], 0.05);
  }
  box(K.STEEL, P.torso, [-0.05, 2.0, 0.33], [0.05, 2.47, 0.405]);
  stack(K.GLOW, P.torso, [[2.06, 0.016, 0.012, 0.006, 0, 0.415], [2.42, 0.016, 0.012, 0.006, 0, 0.415]], false);
  // The back: a hump of plate, two stacks burning red inside.
  stack(K.FRAME, P.torso, [[1.86, 0.26, 0.1, 0.05, 0, -0.3], [2.05, 0.4, 0.2, 0.08, 0, -0.36], [2.5, 0.42, 0.2, 0.08, 0, -0.38], [2.68, 0.3, 0.13, 0.06, 0, -0.34]]);
  plate(K.PLATE, P.torso, -1, [[-0.3, 1.98], [0.3, 1.98], [0.36, 2.3], [0.24, 2.56], [-0.24, 2.56], [-0.36, 2.3]], (x, y) => [x, y, -0.57, [0, 0, -1]], 0.05);
  for (const x of [0.1, 0.27]) {
    tube(K.STEEL, P.torso, [[x, 2.56, -0.4, 0.062], [x, 2.84, -0.47, 0.07], [x, 2.86, -0.475, 0.055]], 8);
    tube(K.GLOW, P.torso, [[x, 2.85, -0.472, 0.05], [x, 2.866, -0.476, 0.05]], 8);
  }

  // ---- the shoulders ----
  for (const s of [1, -1]) {
    const dome = (list, k, n = 15) => m.solid(list.map(([y, rx, rz, x]) => Array.from({ length: n }, (_, j) => { const a = ((j + 0.5) / n) * Math.PI * 2; return [s * (x + Math.cos(a) * rx), y - Math.cos(a) * rx * 0.16, Math.sin(a) * rz]; })), k, P.torso, "hoops");
    dome([[2.2, 0.24, 0.27, 0.74], [2.27, 0.38, 0.42, 0.8], [2.33, 0.39, 0.43, 0.8]], K.PLATE);
    dome([[2.33, 0.365, 0.405, 0.8], [2.375, 0.365, 0.405, 0.8]], K.RED);
    dome([[2.37, 0.43, 0.47, 0.82], [2.56, 0.42, 0.455, 0.81], [2.73, 0.33, 0.36, 0.78], [2.84, 0.17, 0.19, 0.73]], K.PLATE);
    dome([[2.1, 0.2, 0.24, 0.8], [2.13, 0.31, 0.36, 0.83], [2.22, 0.33, 0.38, 0.82]], K.FRAME);
    // A smaller plate bolted on over that, open toward the front.
    m.solid([[2.44, 0.45, 0.8], [2.6, 0.425, 0.79], [2.66, 0.4, 0.785]].map(([y, rr, x]) => [...Array.from({ length: 6 }, (_, j) => -0.95 + j * 0.3).map((a) => [s * (x + Math.cos(a) * rr), y - Math.cos(a) * rr * 0.16, Math.sin(a) * rr * 1.08]), ...Array.from({ length: 6 }, (_, j) => 0.55 - j * 0.3).map((a) => [s * (x + Math.cos(a) * rr * 0.86), y - Math.cos(a) * rr * 0.16, Math.sin(a) * rr * 0.93])]), K.PLATE, P.torso, "hoops");
    // A blade along the top of each, and his master's mark on the left.
    m.solid([[-0.32, 2.7], [0.02, 2.94], [0.2, 2.9], [0.32, 2.68]].map(([z, y]) => [[s * 0.72, y - 0.12, z], [s * 0.755, y - 0.1, z], [s * 0.745, y, z], [s * 0.73, y, z]]), K.STEEL, P.torso);
    if (s > 0) {
      const c = [1.262, 2.5, 0.22];
      const n = unit([1, 0.2, 0.42]);
      const u = unit(cross(Y, n));
      const v = cross(n, u);
      const pts = Array.from({ length: 12 }, (_, j) => [Math.cos((j / 12) * Math.PI * 2), Math.sin((j / 12) * Math.PI * 2)]);
      m.face(pts.map(([a, b]) => add(add(c, u, a * 0.13), v, b * 0.13)), K.MARK, P.torso, false, pts);
    }
  }

  // ---- the arms ----
  for (const s of [1, -1]) {
    const [up, fo] = s > 0 ? [P.upperL, P.foreL] : [P.upperR, P.foreR];
    const [a, b, c] = ["shoulder", "elbow", "wrist"].map((j) => JOINT[j + (s > 0 ? "L" : "R")]);
    along(K.FRAME, up, a, b, [[0, 0.13, 0.13, 0.05], [0.5, 0.15, 0.15, 0.05], [1, 0.11, 0.11, 0.04]]);
    along(K.PLATE, up, a, b, [[0.34, 0.09, 0.15, 0.04, s * 0.1], [0.5, 0.1, 0.18, 0.05, s * 0.11], [0.86, 0.075, 0.13, 0.04, s * 0.1]]);
    tube(K.STEEL, up, [[...add(add(a, sub(b, a), 0.3), Z, 0.15), 0.028], [...add(add(a, sub(b, a), 0.9), Z, 0.13), 0.028]]);
    // The elbow, and a forearm like a breech block.
    const n = unit(sub(c, b));
    tube(K.STEEL, fo, [[b[0] - 0.15, b[1], b[2], 0.095], [b[0] + 0.15, b[1], b[2], 0.095]], 10);
    along(K.FRAME, fo, b, c, [[0, 0.1, 0.1, 0.04], [0.5, 0.13, 0.14, 0.04], [1.02, 0.085, 0.09, 0.03]]);
    along(K.PLATE, fo, b, c, [[0.12, 0.13, 0.15, 0.05, s * 0.03], [0.3, 0.19, 0.22, 0.07, s * 0.05], [0.72, 0.18, 0.2, 0.07, s * 0.04], [0.92, 0.125, 0.14, 0.05, s * 0.02]]);
    along(K.RED, fo, b, c, [[0.74, 0.186, 0.206, 0.07, s * 0.04], [0.79, 0.172, 0.19, 0.065, s * 0.037]]);
    m.solid([0, 1].map((t) => [[0.05, 0.2], [0.34, 0.33], [0.62, 0.3], [0.8, 0.2]].map(([l, o]) => add(add(add(b, sub(c, b), l), X, s * (0.02 + t * 0.03)), Z, -o))), K.STEEL, fo);
    if (s < 0) {
      // The gun along the right one: two barrels past the knuckles.
      along(K.PLATE, fo, b, c, [[0.26, 0.09, 0.09, 0.03, 0.02, 0.26], [0.9, 0.085, 0.085, 0.03, 0.02, 0.24]]);
      for (const x of [-0.03, 0.06]) {
        const from = add(add(b, sub(c, b), 0.88), [x, 0, 0]);
        const f = unit(cross(n, X)).map((q) => -q);
        const lift = (t, r) => [...add(add(from, n, t), f, f[2] > 0 ? 0.24 : -0.24), r];
        tube(K.STEEL, fo, [lift(0, 0.03), lift(0.38, 0.03), lift(0.39, 0.042), lift(0.47, 0.042)], 8);
        tube(K.GLOW, fo, [lift(0.462, 0.024), lift(0.474, 0.024)], 8);
      }
    }
    // The hand: half shut, each finger as thick as a wrist.
    along(K.FRAME, fo, c, add(c, n, 0.2), [[0, 0.075, 0.08, 0.02], [0.4, 0.075, 0.115, 0.03], [1, 0.06, 0.11, 0.03]]);
    plate(K.PLATE, fo, 1, [[-0.09, -0.16], [0.09, -0.16], [0.1, -0.02], [-0.1, -0.02]], (x, y) => [c[0] + s * 0.07, c[1] + y - 0.01, c[2] + x + 0.02 - y * 0.2, [s, 0, 0]], 0.03);
    for (let i = 0; i < 4; i++) {
      const z = c[2] + 0.115 - i * 0.058;
      const r = 0.03 - Math.abs(i - 1.3) * 0.002;
      tube(K.STEEL, fo, [[c[0] + s * 0.03, c[1] - 0.18, z + 0.03, r], [c[0] + s * 0.03, c[1] - 0.28, z + 0.05, r]], 6);
      tube(K.PLATE, fo, [[c[0] + s * 0.03, c[1] - 0.27, z + 0.05, r * 1.08], [c[0] - s * 0.025, c[1] - 0.355, z + 0.06, r], [c[0] - s * 0.08, c[1] - 0.37, z + 0.055, r * 0.5]], 6);
    }
    tube(K.PLATE, fo, [[c[0] - s * 0.04, c[1] - 0.06, c[2] + 0.12, 0.034], [c[0] - s * 0.08, c[1] - 0.16, c[2] + 0.18, 0.033], [c[0] - s * 0.1, c[1] - 0.25, c[2] + 0.19, 0.016]], 6);
  }

  // ---- the legs ----
  for (const s of [1, -1]) {
    const [th, sh, ft] = s > 0 ? [P.thighL, P.shinL, P.footL] : [P.thighR, P.shinR, P.footR];
    const [a, b, c] = ["hip", "knee", "ankle"].map((j) => JOINT[j + (s > 0 ? "L" : "R")]);
    along(K.FRAME, th, a, b, [[0, 0.15, 0.16, 0.05], [0.4, 0.16, 0.17, 0.06], [1, 0.11, 0.12, 0.04]]);
    along(K.PLATE, th, a, b, [[0.2, 0.13, 0.08, 0.04, s * 0.03, 0.12], [0.45, 0.16, 0.1, 0.05, s * 0.03, 0.12], [0.85, 0.115, 0.08, 0.04, s * 0.02, 0.1]]);
    along(K.STEEL, th, a, b, [[0.25, 0.035, 0.035, 0.012, s * 0.02, -0.17], [0.95, 0.035, 0.035, 0.012, 0, -0.13]]);
    // The knee: a wedge, a red bar on it.
    tube(K.STEEL, sh, [[b[0] - 0.14, b[1], b[2], 0.1], [b[0] + 0.14, b[1], b[2], 0.1]], 10);
    stack(K.PLATE, sh, [[0.66, 0.1, 0.05, 0.03, b[0], b[2] + 0.12], [0.8, 0.13, 0.09, 0.04, b[0], b[2] + 0.16], [0.93, 0.09, 0.05, 0.03, b[0], b[2] + 0.12]]);
    stack(K.RED, sh, [[0.795, 0.09, 0.012, 0.008, b[0], b[2] + 0.248], [0.82, 0.085, 0.012, 0.008, b[0], b[2] + 0.246]], false);
    // A shin that widens like a boot, and the boot.
    along(K.FRAME, sh, b, c, [[0.05, 0.1, 0.1, 0.04], [0.5, 0.13, 0.15, 0.05], [1.05, 0.1, 0.12, 0.04]]);
    along(K.PLATE, sh, b, c, [[0.16, 0.12, 0.09, 0.04, 0, 0.06], [0.4, 0.17, 0.15, 0.06, s * 0.01, 0.03], [0.78, 0.18, 0.18, 0.06, s * 0.01, 0.01], [0.98, 0.15, 0.17, 0.05, 0, 0.02]]);
    along(K.RED, sh, b, c, [[0.8, 0.186, 0.186, 0.06, s * 0.01, 0.01], [0.84, 0.18, 0.184, 0.06, s * 0.008, 0.012]]);
    m.solid([0, 1].map((t) => [[0.12, 0.13], [0.4, 0.26], [0.75, 0.27], [0.95, 0.18]].map(([l, o]) => add(add(add(b, sub(c, b), l), X, -0.02 + t * 0.04), Z, -o))), K.STEEL, sh);
    const foot = (list, k) => m.solid(list.map(([z, w, y, h, x = 0]) => ring([c[0] + x * s, y, c[2] + z], X, Y, w, h, 0.03)), k, ft);
    foot([[-0.22, 0.1, 0.09, 0.075], [-0.1, 0.15, 0.13, 0.115], [0.08, 0.17, 0.14, 0.125], [0.22, 0.18, 0.1, 0.085], [0.36, 0.17, 0.07, 0.055]], K.PLATE);
    foot([[-0.26, 0.12, 0.025, 0.024], [0.1, 0.19, 0.025, 0.024], [0.36, 0.19, 0.025, 0.024]], K.FRAME);
    for (const x of [-0.11, 0, 0.11]) m.solid([[0.32, 0.05, 0.055, 0.05], [0.42, 0.045, 0.045, 0.042], [0.51, 0.014, 0.014, 0.012]].map(([z, w, y, h]) => ring([c[0] + x + x * (z - 0.32) * 0.6, y, c[2] + z], X, Y, w, h, 0.012)), K.STEEL, ft);
  }

  // ---- the rack ----
  // (As it stands, open; folded, it lies down his back.)
  const [px, py, pz] = JOINT.pod;
  box(K.STEEL, P.pod, [px - 0.07, py - 0.04, pz - 0.05], [px + 0.07, py + 0.3, pz + 0.05]);
  const rack = (list, k, lines) => m.solid(list.map(([z, w, h, y = 0]) => ring([px - 0.12, py + 0.42 + y, pz + z], X, Y, w, h, 0.04)), k, P.pod, lines);
  rack([[-0.22, 0.19, 0.12], [-0.16, 0.24, 0.165], [0.34, 0.24, 0.165], [0.4, 0.21, 0.14]], K.PLATE);
  rack([[0.24, 0.247, 0.172], [0.28, 0.247, 0.172]], K.RED);
  for (const x of [-0.11, 0.11]) for (const y of [-0.068, 0.068]) {
    const at = [px - 0.12 + x, py + 0.42 + y];
    tube(K.STEEL, P.pod, [[...at, pz + 0.38, 0.056], [...at, pz + 0.43, 0.056]], 8);
    tube(K.FRAME, P.pod, [[...at, pz + 0.42, 0.045], [...at, pz + 0.434, 0.045]], 8);
    tube(K.RED, P.pod, [[...at, pz + 0.425, 0.026], [...at, pz + 0.455, 0.008]], 6);
  }

  // ---- the head ----
  const [, fy, fz] = FACE;
  const S = SKULL;
  // The mask: a skull cut in planes, wide at the brow, its cheeks hollow.
  // (height, half width, how far forward the middle, the corner and the side
  // of it are, and how far back it goes.)
  const rows = [
    [0.05, 0.058, 0.09, 0.076, 0.03, 0.05], [0.074, 0.072, 0.1, 0.09, 0.035, 0.07], [0.094, 0.08, 0.099, 0.084, 0.03, 0.09],
    [0.121, 0.085, 0.101, 0.086, 0.03, 0.1], [0.137, 0.088, 0.114, 0.1, 0.035, 0.105], [0.165, 0.089, 0.106, 0.09, 0.03, 0.108],
    [0.197, 0.079, 0.086, 0.072, 0.02, 0.1], [0.222, 0.052, 0.052, 0.042, 0.005, 0.068], [0.232, 0.02, 0.018, 0.014, 0, 0.026],
  ];
  const loop = ([h, w, f, c2, sd, b]) => [[0.2, f], [0.62, c2], [1, sd], [0.98, -b * 0.35], [0.6, -b], [-0.6, -b], [-0.98, -b * 0.35], [-1, sd], [-0.62, c2], [-0.2, f]].map(([x, z]) => [x * w * S, fy + h * S, fz + z * S]);
  m.solid(rows.map(loop), K.BONE, P.head, false);
  // Its nose: a wedge, and the ridge of the brow over each socket.
  const at3 = (x, y, z) => [x * S, fy + y * S, fz + z * S];
  m.solid([[at3(-0.008, 0.128, 0.1), at3(0.008, 0.128, 0.1), at3(0.008, 0.128, 0.114), at3(-0.008, 0.128, 0.114)], [at3(-0.02, 0.078, 0.09), at3(0.02, 0.078, 0.09), at3(0.011, 0.08, 0.13), at3(-0.011, 0.08, 0.13)], [at3(-0.017, 0.066, 0.09), at3(0.017, 0.066, 0.09), at3(0.008, 0.07, 0.112), at3(-0.008, 0.07, 0.112)]], K.BONE, P.head, false);
  for (const s of [1, -1]) {
    m.solid([[0.01, 0.126, 0.106], [0.045, 0.138, 0.102], [0.08, 0.124, 0.066]].map(([x, y, z]) => [at3(s * x, y - 0.006, z - 0.01), at3(s * x, y - 0.007, z + 0.014), at3(s * x, y + 0.012, z + 0.012), at3(s * x, y + 0.016, z - 0.01)]), K.BONE, P.head, false);
    // The eyes: a red point far back in the dark.
    m.solid([0, 1].map((t) => Array.from({ length: 8 }, (_, j) => at3(s * 0.037 + Math.cos((j / 8) * Math.PI * 2) * 0.0085, 0.1075 + Math.sin((j / 8) * Math.PI * 2) * 0.0062, 0.0905 + t * 0.0035))), K.EYE, P.head, false);
    // The hinge of the jaw and the hoses off it.
    tube(K.STEEL, P.head, [[s * 0.082 * S, fy + 0.07 * S, fz - 0.01, 0.034], [s * 0.1 * S, fy + 0.07 * S, fz - 0.01, 0.03]], 8);
    for (const [y, z] of [[0.03, 0.075], [0.008, 0.06]]) tube(K.HOSE, P.head, [[s * 0.035 * S, fy + y * S, fz + z * S, 0.02], [s * 0.085 * S, fy + (y - 0.01) * S, fz + (z - 0.03) * S, 0.022], [s * 0.1 * S, fy + (y - 0.05) * S, fz - 0.03, 0.022]], 7);
  }
  // The respirator: a black muzzle in ribs, over where a mouth was.
  m.solid([[-0.018, 0.034, 0.062, 0.02], [0.0, 0.05, 0.1, 0.03], [0.03, 0.058, 0.121, 0.04], [0.055, 0.05, 0.117, 0.05], [0.068, 0.03, 0.108, 0.05]].map(([y, w, f, b]) => [[-0.45, f], [0.45, f], [1, f * 0.62], [1, -b], [-1, -b], [-1, f * 0.62]].map(([x, z]) => at3(x * w, y, z))), K.JAW, P.head);
  for (let i = 0; i < 3; i++) m.solid([0.1, 0.131].map((z) => [[-0.03, 0.006 + i * 0.017], [0.03, 0.006 + i * 0.017], [0.034, 0.015 + i * 0.017], [-0.034, 0.015 + i * 0.017]].map(([x, y]) => at3(x, y, z - i * 0.001))), K.FRAME, P.head);
  stack(K.FRAME, P.head, [[2.36, 0.12, 0.12, 0.04, 0, 0.04], [2.54, 0.1, 0.11, 0.04, 0, 0.1]]);
  return m.done();
}
