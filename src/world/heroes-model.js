// src/world/heroes-model.js: David and Lucy, sitting on the roof over the
// avenue, and what they brought up with them.
//
// David is in his mother's paramedic jacket, yellow with pale bands and a
// collar to his jaw, his dark hair swept up in spikes off shaved sides. Lucy
// has the silver bob, straight over the brow, its long front locks running
// to blue and pink, and a white jacket off her shoulders. Either is told
// from the other, and from anyone, by the outline alone.
//
// Metres, y up from the seat, facing +z, the left hand at +x. Every piece
// belongs to one part (aPart), which heroes.js turns about its joint.
import * as THREE from "three";

export const KINDS = ["SKIN_D", "SKIN_L", "FACE_D", "FACE_L", "HAIR_D", "HAIR_L", "YELLOW", "BAND", "PANEL", "TROUSER", "SHIRT", "BOOT", "WHITE", "HOOD", "TOP", "LEG", "RED", "WALL", "STEEL", "CAN", "FLASK", "BULB", "WIRE"];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));

const PARTS = ["still", "torsoD", "headD", "armDL", "foreDL", "armDR", "foreDR", "shinDL", "shinDR", "torsoL", "headL", "armLL", "foreLL", "armLR", "foreLR", "shinLL", "shinLR", "strap"];
export const P = Object.fromEntries(PARTS.map((p, i) => [p, i]));
export const PART_COUNT = PARTS.length;

/** Where each sits along the edge. */
export const SEAT = { D: -0.31, L: 0.27 };
/** The chin's height, and how far forward the head is. */
export const HEAD = { D: [0.65, 0.03], L: [0.6, 0.026] };
const [D, L] = [SEAT.D, SEAT.L];

// Each part's joint, and the part it hangs from.
export const JOINTS = {
  still: [[0, 0, 0], null],
  torsoD: [[D, 0.1, 0], "still"], headD: [[D, 0.67, 0.015], "torsoD"],
  armDL: [[D + 0.215, 0.55, 0], "torsoD"], foreDL: [[D + 0.3, 0.29, -0.05], "armDL"],
  armDR: [[D - 0.215, 0.55, 0], "torsoD"], foreDR: [[D - 0.27, 0.29, 0.03], "armDR"],
  shinDL: [[D + 0.13, 0.1, 0.47], "still"], shinDR: [[D - 0.12, 0.1, 0.47], "still"],
  torsoL: [[L, 0.09, 0], "still"], headL: [[L, 0.6, 0.015], "torsoL"],
  armLL: [[L + 0.155, 0.49, 0], "torsoL"], foreLL: [[L + 0.2, 0.26, 0.05], "armLL"],
  armLR: [[L - 0.155, 0.49, 0], "torsoL"], foreLR: [[L - 0.19, 0.26, 0.05], "armLR"],
  shinLL: [[L + 0.09, 0.09, 0.45], "still"], shinLR: [[L - 0.09, 0.09, 0.45], "still"],
  strap: [[L, 0.3, -0.06], "torsoL"],
};

function sheet() {
  const position = [];
  const normal = [];
  const kind = [];
  const part = [];
  const index = [];
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  /** A tube of points, rings of `n` round, with smooth normals. */
  const grid = (rings, k, p) => {
    const n = rings[0].length;
    // Whichever way round it was given, its faces look outward.
    const mid = rings.flat().reduce((s, v) => s.map((c, i) => c + v[i] / (rings.length * n)), [0, 0, 0]);
    let volume = 0;
    for (let i = 0; i + 1 < rings.length; i++) {
      for (let j = 0; j < n; j++) {
        const [q, r, s] = [rings[i][j], rings[i][(j + 1) % n], rings[i + 1][j]];
        volume += a.fromArray(q).sub(c.fromArray(mid)).dot(b.fromArray(r).sub(c.fromArray(q)).cross(new THREE.Vector3(...s).sub(c)));
      }
    }
    if (volume < 0) rings = rings.map((r) => [...r].reverse());
    const base = position.length / 3;
    const at = (i, j) => rings[Math.min(Math.max(i, 0), rings.length - 1)][(j + n) % n];
    rings.forEach((ring, i) => ring.forEach((v, j) => {
      position.push(...v);
      a.fromArray(at(i, j + 1)).sub(c.fromArray(at(i, j - 1)));
      b.fromArray(at(i + 1, j)).sub(c.fromArray(at(i - 1, j)));
      a.cross(b);
      if (a.lengthSq() < 1e-14) {
        // A closed end: straight out along the piece.
        const heart = (r) => r.reduce((s, q) => s.map((x, m) => x + q[m] / n), [0, 0, 0]);
        a.fromArray(heart(ring)).sub(b.fromArray(heart(rings[i ? i - 1 : 1])));
      }
      a.normalize();
      normal.push(a.x, a.y, a.z);
      kind.push(k);
      part.push(p);
    }));
    for (let i = 0; i + 1 < rings.length; i++) {
      for (let j = 0; j < n; j++) {
        const q = (j + 1) % n;
        const [w, x, y, z] = [base + i * n + j, base + i * n + q, base + (i + 1) * n + q, base + (i + 1) * n + j];
        index.push(w, x, y, w, y, z);
      }
    }
  };
  return {
    grid,
    done() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
      g.setAttribute("aKind", new THREE.Float32BufferAttribute(kind, 1));
      g.setAttribute("aPart", new THREE.Float32BufferAttribute(part, 1));
      g.setIndex(index);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.2, 0), 3.2);
      return g;
    },
  };
}

/** A limb, a fold or a roll of cloth: `path` is [x, y, z, across, deep]
 *  from one end to the other. `soft`: it bends in curves through its points
 *  and its ends are round; or it is cut straight. */
function limb(m, k, p, path, n = 14, soft = false) {
  path = path.map(([x, y, z, w, d = w]) => [x, y, z, w, d]);
  if (soft) {
    const at = (i) => path[Math.min(Math.max(i, 0), path.length - 1)];
    const curve = [];
    for (let i = 0; i + 1 < path.length; i++) {
      for (let s = 0; s < 4; s++) {
        const u = s / 4;
        curve.push(path[i].map((_, c) => {
          const [a, b, d, e] = [at(i - 1)[c], at(i)[c], at(i + 1)[c], at(i + 2)[c]];
          return b + 0.5 * u * (d - a + u * (2 * a - 5 * b + 4 * d - e + u * (3 * (b - d) + e - a)));
        }));
      }
    }
    curve.push(path.at(-1));
    const end = (from, to) => [0.45, 0.78, 0.95].map((h) => {
      const way = [0, 1, 2].map((c) => from[c] - to[c]);
      const long = Math.hypot(...way);
      const r = Math.sqrt(1 - h * h);
      return [...from.slice(0, 3).map((v, c) => v + (way[c] / long) * h * Math.min(from[3], from[4])), from[3] * r, from[4] * r];
    });
    path = [...end(curve[0], curve[1]).reverse(), ...curve, ...end(curve.at(-1), curve.at(-2))];
  }
  const pts = path.map((q) => new THREE.Vector3(...q));
  const tangent = pts.map((_, i) => pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize());
  const across = new THREE.Vector3(1, 0, 0);
  if (Math.abs(tangent[0].x) > 0.8) across.set(0, 0, 1);
  const rings = [];
  path.forEach(([, , , w, d = w], i) => {
    const t = tangent[i];
    across.addScaledVector(t, -across.dot(t)).normalize();
    const deep = new THREE.Vector3().crossVectors(t, across);
    const ring = (s) => Array.from({ length: n }, (_, j) => {
      const u = (j / n) * Math.PI * 2;
      return pts[i].clone().addScaledVector(across, Math.cos(u) * w * s).addScaledVector(deep, Math.sin(u) * d * s).toArray();
    });
    if (i === 0) rings.push(ring(0));
    rings.push(ring(1));
    if (i === path.length - 1) rings.push(ring(0));
  });
  m.grid(rings, k, p);
}

function ball(m, k, p, [x, y, z], [rx, ry, rz], n = 16, from = 0, to = 1) {
  const rows = 9;
  m.grid(Array.from({ length: rows + 1 }, (_, i) => {
    const v = Math.PI * (1 - (from + (to - from) * (i / rows)));
    return Array.from({ length: n }, (_, j) => {
      const u = (-j / n) * Math.PI * 2;
      return [x + Math.sin(v) * Math.cos(u) * rx, y + Math.cos(v) * ry, z + Math.sin(v) * Math.sin(u) * rz];
    });
  }), k, p);
}

/** A head from the chin up: [height, half width, how far forward, back]. */
function head(m, k, p, [x, y, z], rows, n = 28) {
  m.grid(rows.map(([h, w, f, b]) => Array.from({ length: n }, (_, j) => {
    const u = (-j / n) * Math.PI * 2;
    const s = Math.sin(u);
    return [x + Math.cos(u) * w, y + h, z + s * (s > 0 ? f : b)];
  })), k, p);
}

const box = (m, k, p, [x0, y0, z0], [x1, y1, z1]) => {
  const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const ring = (y, s) => [[x1, z0], [x0, z0], [x0, z1], [x1, z1]].reverse().map(([a, c]) => [x + (a - x) * s, y, z + (c - z) * s]).reverse();
  m.grid([ring(y0, 0), ring(y0, 1), ring(y1, 1), ring(y1, 0)], k, p);
};

/** Cloth round a body and open in front: `rows` are [height, half width,
 *  half depth], `gap` how far round each side of the front stays open
 *  (radians), `rise(u)` lifts its top edge by the way round. */
function wrap(m, k, p, [x, z], rows, gap, thick = 0.014, rise = null) {
  const n = 18;
  const ring = ([y, w, d], top) => {
    const at = (i, inn) => {
      const u = Math.PI / 2 + gap + (i / n) * (Math.PI * 2 - gap * 2);
      return [x + Math.cos(u) * (w - inn), y + (top && rise ? rise(Math.sin(u)) : 0), z + Math.sin(u) * (d - inn)];
    };
    return [...Array.from({ length: n + 1 }, (_, i) => at(i, 0)), ...Array.from({ length: n + 1 }, (_, i) => at(n - i, thick))];
  };
  const mid = (r) => {
    const half = r.length / 2;
    return r.map((v, i) => v.map((c, a) => (c + r[(i < half ? r.length - 1 - i : r.length - 1 - i)][a]) / 2));
  };
  const all = rows.map((r, i) => ring(r, i === rows.length - 1));
  m.grid([mid(all[0]), ...all, mid(all.at(-1))], k, p);
}

/** A lock of hair, thick at its root and drawn out to a point. */
const spike = (m, k, p, [x, y, z], [dx, dy, dz], long, wide, bend = 0.12) => {
  const l = Math.hypot(dx, dy, dz);
  const at = (u, w) => [x + (dx / l) * long * u, y + (dy / l) * long * u - bend * long * u * u * 0.5, z + (dz / l) * long * u + bend * long * u * u, w, w * 0.72];
  limb(m, k, p, [at(-0.12, wide * 0.8), at(0.2, wide), at(0.6, wide * 0.6), at(1, 0.0012)], 6);
};

function david(m) {
  const x = D;
  // Dark trousers, a grey-teal panel on each thigh, a pale band at the shin.
  limb(m, K.TROUSER, P.still, [[x, 0.05, -0.05, 0.165, 0.12], [x, 0.15, -0.03, 0.16, 0.115]]);
  for (const [s, shin] of [[1, P.shinDL], [-1, P.shinDR]]) {
    const k = x + s * 0.12;
    limb(m, K.TROUSER, P.still, [[x + s * 0.085, 0.085, -0.04, 0.088], [x + s * 0.105, 0.095, 0.2, 0.084], [k, 0.095, 0.45, 0.07]], 16, true);
    limb(m, K.PANEL, P.still, [[x + s * 0.1, 0.0955, 0.13, 0.089], [x + s * 0.113, 0.0965, 0.32, 0.081]], 16);
    limb(m, K.TROUSER, shin, [[k, 0.095, 0.462, 0.069], [k, -0.08, 0.485, 0.068], [k, -0.34, 0.478, 0.074]], 16, true);
    limb(m, K.BAND, shin, [[k, -0.13, 0.485, 0.074], [k, -0.2, 0.484, 0.075]], 16);
    // High shoes on a thick white sole.
    limb(m, K.BOOT, shin, [[k, -0.33, 0.475, 0.054], [k, -0.41, 0.47, 0.056], [k, -0.45, 0.48, 0.054]]);
    limb(m, K.BOOT, shin, [[k, -0.428, 0.43, 0.047, 0.044], [k, -0.426, 0.52, 0.053, 0.047], [k, -0.438, 0.612, 0.046, 0.034]], 16, true);
    limb(m, K.BAND, shin, [[k, -0.466, 0.425, 0.05, 0.022], [k, -0.466, 0.53, 0.058, 0.022], [k, -0.466, 0.622, 0.05, 0.022]], 16, true);
  }
  // A dark shirt, and over it his mother's jacket: a paramedic's, two sizes
  // too big, a pale band round it, its collar standing up to his jaw.
  limb(m, K.SHIRT, P.torsoD, [[x, 0.1, -0.03, 0.14, 0.1], [x, 0.32, -0.02, 0.145, 0.105], [x, 0.5, -0.01, 0.16, 0.09], [x, 0.58, 0, 0.1, 0.07]], 20);
  wrap(m, K.YELLOW, P.torsoD, [x, -0.026], [[0.045, 0.186, 0.146], [0.1, 0.2, 0.152], [0.26, 0.2, 0.146], [0.44, 0.216, 0.138], [0.53, 0.2, 0.12], [0.585, 0.13, 0.1]], 0.3);
  wrap(m, K.BAND, P.torsoD, [x, -0.026], [[0.2, 0.206, 0.153], [0.262, 0.207, 0.153]], 0.31, 0.01);
  wrap(m, K.YELLOW, P.torsoD, [x, -0.012], [[0.545, 0.118, 0.104], [0.6, 0.108, 0.106], [0.67, 0.122, 0.124]], 0.42, 0.018, (f) => 0.03 - 0.035 * Math.max(f, 0));
  wrap(m, K.TROUSER, P.torsoD, [x, -0.012], [[0.56, 0.099, 0.086], [0.66, 0.103, 0.105]], 0.44, 0.006, (f) => 0.028 - 0.035 * Math.max(f, 0));
  // The left arm props him from behind; the right hand holds a can.
  for (const [s, arm, fore, elbow, wrist] of [[1, P.armDL, P.foreDL, [0.3, 0.29, -0.05], [0.31, 0.055, -0.12]], [-1, P.armDR, P.foreDR, [0.27, 0.29, 0.03], [0.13, 0.225, 0.25]]]) {
    const e = [x + s * elbow[0], elbow[1], elbow[2]];
    const w = [x + s * wrist[0], wrist[1], wrist[2]];
    const top = [x + s * 0.165, 0.535, -0.01];
    const between = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
    limb(m, K.YELLOW, arm, [[...top, 0.074], [x + s * 0.225, 0.465, -0.012, 0.079], [...e, 0.066]], 16, true);
    const hi = [x + s * 0.238, 0.425, -0.012];
    limb(m, K.BAND, arm, [[...hi, 0.092], [...between(hi, e, 0.42), 0.09]], 20);
    limb(m, K.YELLOW, fore, [[...e, 0.066], [...between(e, w, 0.45), 0.066], [...between(e, w, 0.86), 0.052]], 16, true);
    limb(m, K.PANEL, fore, [[...between(e, w, 0.84), 0.046], [...between(e, w, 0.96), 0.043]], 14);
    ball(m, K.SKIN_D, fore, [w[0], w[1] - (s > 0 ? 0.02 : 0), w[2] + 0.03], [0.038, 0.029, 0.052]);
  }
  limb(m, K.CAN, P.foreDR, [[x - 0.12, 0.2, 0.285, 0.027], [x - 0.12, 0.21, 0.285, 0.031], [x - 0.12, 0.305, 0.285, 0.031], [x - 0.12, 0.315, 0.285, 0.026]]);
  // His head: lean, a sharp chin, shaved at the sides (the shader's grey).
  const [hy, hz] = HEAD.D;
  limb(m, K.SKIN_D, P.torsoD, [[x, 0.58, 0.01, 0.05], [x, 0.7, 0.018, 0.05]]);
  head(m, K.FACE_D, P.headD, [x, hy, hz], [[0, 0, 0, 0], [0.002, 0.026, 0.082, 0.012], [0.028, 0.052, 0.094, 0.042], [0.065, 0.071, 0.096, 0.078], [0.115, 0.081, 0.097, 0.1], [0.165, 0.083, 0.095, 0.106], [0.21, 0.075, 0.082, 0.097], [0.24, 0.042, 0.05, 0.055], [0.25, 0, 0, 0]]);
  limb(m, K.FACE_D, P.headD, [[x, hy + 0.12, hz + 0.09, 0.007, 0.005], [x, hy + 0.086, hz + 0.114, 0.011, 0.009], [x, hy + 0.077, hz + 0.1, 0.011, 0.006]], 8);
  for (const s of [1, -1]) ball(m, K.SKIN_D, P.headD, [x + s * 0.082, hy + 0.1, hz - 0.012], [0.013, 0.03, 0.02], 10);
  // One thick mass of it off a shaved head, heavier in front and leaning
  // forward over the brow; only its edge breaks into short points.
  ball(m, K.HAIR_D, P.headD, [x, hy + 0.214, hz - 0.014], [0.079, 0.066, 0.104], 18);
  ball(m, K.HAIR_D, P.headD, [x + 0.004, hy + 0.248, hz + 0.034], [0.067, 0.05, 0.078], 18);
  const H = (a, b, c, way, long, wide, bend) => spike(m, K.HAIR_D, P.headD, [x + a, hy + b, hz + c], way, long, wide, bend);
  // The front, over the brow and out.
  H(0.004, 0.252, 0.07, [0.1, 0.34, 1], 0.105, 0.043, -0.1);
  H(0.04, 0.244, 0.058, [0.5, 0.3, 0.85], 0.09, 0.038, -0.1);
  H(-0.036, 0.244, 0.06, [-0.42, 0.3, 0.9], 0.092, 0.038, -0.1);
  H(0.022, 0.268, 0.05, [0.24, 0.85, 0.7], 0.092, 0.042, 0.25);
  H(-0.024, 0.268, 0.046, [-0.22, 0.9, 0.62], 0.098, 0.042, 0.25);
  // The top, up and forward.
  H(0.004, 0.268, 0.014, [0.05, 1, 0.42], 0.108, 0.046, 0.3);
  H(0.044, 0.25, 0.004, [0.6, 0.82, 0.3], 0.085, 0.04, 0.2);
  H(-0.044, 0.25, 0.002, [-0.6, 0.82, 0.3], 0.088, 0.04, 0.2);
  H(-0.006, 0.262, -0.03, [-0.05, 1, -0.05], 0.092, 0.044, 0.2);
  // And back off the crown.
  H(0.036, 0.236, -0.054, [0.45, 0.6, -0.62], 0.084, 0.038, 0);
  H(-0.036, 0.236, -0.056, [-0.45, 0.6, -0.64], 0.086, 0.038, 0);
  H(0.002, 0.232, -0.08, [0.02, 0.42, -0.9], 0.088, 0.04, -0.08);
  H(0, 0.196, -0.09, [0, 0.02, -1], 0.06, 0.036, -0.12);
}

function lucy(m) {
  const x = L;
  // Black shorts, long dark leggings, ankle boots with a red edge.
  limb(m, K.TOP, P.still, [[x, 0.04, -0.05, 0.138, 0.108], [x, 0.14, -0.03, 0.125, 0.098]]);
  for (const [s, shin] of [[1, P.shinLL], [-1, P.shinLR]]) {
    const k = x + s * 0.085;
    limb(m, K.LEG, P.still, [[x + s * 0.066, 0.075, -0.04, 0.074], [x + s * 0.076, 0.085, 0.2, 0.068], [k, 0.085, 0.435, 0.053]], 16, true);
    limb(m, K.TOP, P.still, [[x + s * 0.066, 0.076, -0.03, 0.08], [x + s * 0.074, 0.084, 0.13, 0.077]], 16);
    limb(m, K.LEG, shin, [[k, 0.085, 0.442, 0.052], [k, -0.1, 0.472, 0.052], [k, -0.34, 0.462, 0.036]], 16, true);
    limb(m, K.TOP, shin, [[k, -0.29, 0.462, 0.047], [k, -0.39, 0.46, 0.041], [k, -0.43, 0.465, 0.04]]);
    limb(m, K.TOP, shin, [[k, -0.415, 0.43, 0.035, 0.034], [k, -0.416, 0.505, 0.039, 0.036], [k, -0.428, 0.585, 0.032, 0.024]], 16, true);
    limb(m, K.RED, shin, [[k, -0.448, 0.425, 0.037, 0.013], [k, -0.448, 0.51, 0.043, 0.013], [k, -0.448, 0.592, 0.035, 0.012]], 16, true);
  }
  // A fitted dark top to the collar bones; bare shoulders.
  limb(m, K.TOP, P.torsoL, [[x, 0.1, -0.026, 0.118, 0.09], [x, 0.24, -0.018, 0.094, 0.074], [x, 0.36, -0.008, 0.112, 0.09], [x, 0.43, -0.006, 0.12, 0.084]], 20);
  limb(m, K.SKIN_L, P.torsoL, [[x, 0.42, -0.006, 0.121, 0.08], [x, 0.485, -0.004, 0.128, 0.064], [x, 0.52, 0, 0.07, 0.05]], 20);
  // The top's high neck, a red clasp at the throat.
  limb(m, K.TOP, P.torsoL, [[x, 0.52, 0.002, 0.05, 0.047], [x, 0.565, 0.007, 0.046, 0.046]], 16);
  limb(m, K.TOP, P.torsoL, [[x, 0.42, 0.07, 0.028, 0.012], [x, 0.53, 0.044, 0.022, 0.012]], 8);
  ball(m, K.RED, P.torsoL, [x, 0.522, 0.054], [0.021, 0.012, 0.01], 8);
  // The white jacket, cropped, worn off both shoulders: it hangs from her
  // elbows across her back, its dark hood fallen in folds behind.
  wrap(m, K.WHITE, P.torsoL, [x, -0.02], [[0.17, 0.136, 0.106], [0.23, 0.15, 0.116], [0.33, 0.168, 0.12], [0.4, 0.176, 0.118]], 0.95, 0.012, (f) => -0.03 * Math.max(-f, 0));
  wrap(m, K.HOOD, P.torsoL, [x, -0.022], [[0.325, 0.172, 0.13], [0.37, 0.186, 0.15], [0.425, 0.178, 0.132]], 1.25, 0.03, (f) => -0.028 * Math.max(-f, 0));
  for (const [s, arm, fore] of [[1, P.armLL, P.foreLL], [-1, P.armLR, P.foreLR]]) {
    const e = [x + s * (s > 0 ? 0.2 : 0.19), 0.26, 0.05];
    const w = [x + s * 0.175, 0.055, 0.12];
    limb(m, K.SKIN_L, arm, [[x + s * 0.112, 0.475, -0.004, 0.042], [x + s * 0.152, 0.42, 0.002, 0.04], [...e, 0.032]], 14, true);
    limb(m, K.WHITE, arm, [[x + s * 0.166, 0.385, 0.01, 0.056], [x + s * 0.186, 0.32, 0.03, 0.064], [...e, 0.056]], 14, true);
    limb(m, K.HOOD, arm, [[x + s * 0.158, 0.408, 0.004, 0.057], [x + s * 0.163, 0.392, 0.008, 0.066], [x + s * 0.174, 0.357, 0.018, 0.071], [x + s * 0.178, 0.342, 0.022, 0.064]], 18);
    limb(m, K.WHITE, fore, [[...e, 0.056], [...e.map((v, i) => v + (w[i] - v) * 0.45), 0.058], [...e.map((v, i) => v + (w[i] - v) * 0.8), 0.045]], 14, true);
    limb(m, K.HOOD, fore, [[...e.map((v, i) => v + (w[i] - v) * 0.8), 0.041], [...e.map((v, i) => v + (w[i] - v) * 0.93), 0.036]], 12);
    ball(m, K.SKIN_L, fore, [w[0], w[1] - 0.02, w[2] + 0.025], [0.029, 0.022, 0.044]);
  }
  // Two loose straps of it, out on the wind.
  for (const [a, y] of [[-0.05, 0.2], [0.04, 0.24]]) {
    limb(m, K.HOOD, P.strap, Array.from({ length: 12 }, (_, i) => {
      const u = i / 11;
      return [x + a + u * 0.05, y - 0.1 * u * u, -0.12 - u * 0.36, 0.013, 0.004];
    }), 6);
  }
  limb(m, K.SKIN_L, P.torsoL, [[x, 0.51, 0.004, 0.038], [x, 0.63, 0.016, 0.037]]);
  // Her head: a small pointed chin.
  const [hy, hz] = HEAD.L;
  head(m, K.FACE_L, P.headL, [x, hy, hz], [[0, 0, 0, 0], [0.002, 0.018, 0.074, 0.012], [0.028, 0.047, 0.087, 0.042], [0.065, 0.07, 0.09, 0.078], [0.11, 0.08, 0.091, 0.096], [0.16, 0.08, 0.089, 0.098], [0.2, 0.068, 0.072, 0.082], [0.225, 0.034, 0.038, 0.042], [0.232, 0, 0, 0]]);
  limb(m, K.FACE_L, P.headL, [[x, hy + 0.1, hz + 0.086, 0.005, 0.004], [x, hy + 0.075, hz + 0.101, 0.0085, 0.007], [x, hy + 0.068, hz + 0.09, 0.0085, 0.005]], 8);
  // The bob: one smooth cap, cut straight over the brows, to the jaw at the
  // sides and to the nape behind, its edge in points.
  const n = 44;
  const foot = (u) => {
    const face = Math.sin(u); // 1 straight ahead
    const open = Math.min(Math.max((face - 0.58) / 0.1, 0), 1);
    return mix(0.004 + 0.014 * Math.max(-face, 0), 0.128, open * open * (3 - 2 * open));
  };
  const cap = (v, inn) => Array.from({ length: n }, (_, j) => {
    const u = (-j / n) * Math.PI * 2;
    const low = foot(-u + Math.PI * 2) + (v > 0.99 ? (Math.sin(-u) > 0.55 ? 0.002 : 0.011) * (j % 2 ? 1 : -1) : 0);
    // Over the crown to its widest, then straight down and a little in.
    const a = Math.min(v / 0.5, 1) * (Math.PI / 2);
    const drop = Math.max((v - 0.5) / 0.5, 0);
    const wide = Math.sin(a) * (1 + 0.05 * Math.sin(drop * Math.PI) - 0.1 * drop * drop);
    const y = v <= 0.5 ? 0.142 + Math.cos(a) * 0.118 : mix(0.142, low, drop);
    const f = Math.sin(-u);
    return [x + Math.cos(-u) * wide * (0.104 - inn), hy + y - (v < 0.5 ? inn * Math.cos(a) : 0), hz - 0.004 + f * wide * ((f > 0 ? 0.108 : 0.116) - inn)];
  });
  const steps = [0.001, 0.1, 0.2, 0.3, 0.4, 0.5, 0.62, 0.74, 0.86, 1];
  m.grid([...steps.map((v) => cap(v, 0)), ...[...steps].reverse().map((v) => cap(v, 0.013))], K.HAIR_L, P.headL);
  // A longer lock before each ear, past the jaw, where the colour is.
  for (const s of [1, -1]) {
    limb(m, K.HAIR_L, P.headL, [[x + s * 0.085, hy + 0.15, hz + 0.052, 0.013, 0.02], [x + s * 0.094, hy + 0.06, hz + 0.06, 0.012, 0.021], [x + s * 0.088, hy - 0.02, hz + 0.064, 0.011, 0.018], [x + s * 0.076, hy - 0.075, hz + 0.06, 0.007, 0.011], [x + s * 0.066, hy - 0.115, hz + 0.052, 0.001, 0.0015]], 8, false);
  }
  // The fringe breaks into five broad flat locks that grow out of the cap,
  // the middle ones longest.
  for (const [a, w, tip] of [[-0.064, 0.017, 0.118], [-0.036, 0.022, 0.109], [-0.002, 0.024, 0.106], [0.033, 0.022, 0.111], [0.062, 0.017, 0.12]]) {
    const z = (y) => hz + y - a * a * 9;
    limb(m, K.HAIR_L, P.headL, [[x + a * 0.96, hy + 0.188, z(0.084), w * 0.7, 0.008], [x + a, hy + 0.158, z(0.097), w, 0.01], [x + a * 1.01 - 0.003, hy + 0.134, z(0.104), w * 0.78, 0.008], [x + a - 0.01, hy + tip, z(0.105), 0.001, 0.001]], 10);
  }
}

const mix = (a, b, t) => a + (b - a) * t;

// What is up there with them: a board on the parapet to sit on, a vent on the
// roof behind (FLOOR under the seat), a flask and two cans, and a string of
// lamps between two thin poles.
const FLOOR = -0.97;
function roof(m) {
  box(m, K.WALL, P.still, [-1.35, -0.05, -0.27], [1.35, 0, 0.27]);
  box(m, K.STEEL, P.still, [1.35, FLOOR, -1.75], [2.35, -0.2, -0.85]);
  box(m, K.WIRE, P.still, [1.45, -0.2, -1.65], [2.25, -0.15, -0.95]);
  limb(m, K.FLASK, P.still, [[-0.98, 0, 0.02, 0.05], [-0.98, 0.22, 0.02, 0.05], [-0.98, 0.25, 0.02, 0.034], [-0.98, 0.29, 0.02, 0.034]]);
  for (const [x, z] of [[0.86, 0.08], [1.0, -0.04]]) {
    limb(m, K.CAN, P.still, [[x, 0, z, 0.03], [x, 0.012, z, 0.034], [x, 0.105, z, 0.034], [x, 0.118, z, 0.028]]);
  }
  const poles = [-2.3, 2.3];
  for (const x of poles) limb(m, K.WIRE, P.still, [[x, FLOOR, -0.62, 0.016], [x, 1.75, -0.62, 0.012]], 6);
  for (let i = 0; i + 1 < poles.length; i++) {
    const at = (u) => [poles[i] + (poles[i + 1] - poles[i]) * u, 1.73 - 0.36 * 4 * u * (1 - u), -0.62];
    limb(m, K.WIRE, P.still, Array.from({ length: 25 }, (_, j) => [...at(j / 24), 0.006]), 5);
    for (let j = 1; j < 13; j++) {
      const [x, y, z] = at(j / 13);
      ball(m, K.BULB, P.still, [x, y - 0.04, z], [0.026, 0.034, 0.026], 8);
    }
  }
}

export function heroesModel() {
  const m = sheet();
  david(m);
  lucy(m);
  roof(m);
  return m.done();
}
