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

export const KINDS = ["SKIN_D", "SKIN_L", "FACE_D", "FACE_L", "EAR_D", "HAIR_D", "HAIR_L", "YELLOW", "BAND", "PANEL", "TROUSER", "SHIRT", "BOOT", "WHITE", "HOOD", "TOP", "LEG", "BAND_L", "RED", "WALL", "STEEL", "CAN", "FLASK", "BULB", "WIRE"];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));

const PARTS = ["still", "torsoD", "headD", "armDL", "foreDL", "armDR", "foreDR", "shinDL", "shinDR", "torsoL", "headL", "armLL", "foreLL", "armLR", "foreLR", "shinLL", "shinLR", "strap", "ledge", "terrace", "house"];
/** What is not the two of them: the board they sit on, the roof over the
 *  avenue, and the lift house on the garage's. */
export const SETTING = ["ledge", "terrace", "house"];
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
  ledge: [[0, 0, 0], null], terrace: [[0, 0, 0], null], house: [[0, 0, 0], null],
};

export function sheet() {
  const position = [];
  const normal = [];
  const kind = [];
  const part = [];
  const fold = [];
  const index = [];
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  /** A tube of points, rings of `n` round, with smooth normals. `folds`,
   *  ring by ring: how wide a fold is there, and where in it the point is. */
  const grid = (rings, k, p, folds = null) => {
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
    if (volume < 0) {
      rings = rings.map((r) => [...r].reverse());
      folds &&= folds.map((r) => [...r].reverse());
    }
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
      fold.push(...(folds ? folds[i][j] : [0, 0]));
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
    /** One flat face, its corners counter-clockwise from outside. */
    flat(corners, k, p) {
      const base = position.length / 3;
      a.fromArray(corners[1]).sub(c.fromArray(corners[0]));
      b.fromArray(corners[2]).sub(c);
      a.cross(b).normalize();
      for (const v of corners) {
        position.push(...v);
        normal.push(a.x, a.y, a.z);
        kind.push(k);
        part.push(p);
        fold.push(0, 0);
      }
      for (let i = 1; i + 1 < corners.length; i++) index.push(base, base + i, base + i + 1);
    },
    done() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
      g.setAttribute("aKind", new THREE.Float32BufferAttribute(kind, 1));
      g.setAttribute("aPart", new THREE.Float32BufferAttribute(part, 1));
      g.setAttribute("aFold", new THREE.Float32BufferAttribute(fold, 2));
      g.setIndex(index);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.2, 0), 3.2);
      return g;
    },
  };
}

export const ease = (a, b, v) => {
  const u = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
/** `path` with `per(a, b)` points put between each two, on a curve through
 *  them all. */
function curved(path, per) {
  const at = (i) => path[Math.min(Math.max(i, 0), path.length - 1)];
  const out = [];
  for (let i = 0; i + 1 < path.length; i++) {
    const steps = per(path[i], path[i + 1]);
    for (let s = 0; s < steps; s++) {
      const u = s / steps;
      out.push(path[i].map((_, c) => {
        const [a, b, d, e] = [at(i - 1)[c], at(i)[c], at(i + 1)[c], at(i + 2)[c]];
        return b + 0.5 * u * (d - a + u * (2 * a - 5 * b + 4 * d - e + u * (3 * (b - d) + e - a)));
      }));
    }
  }
  return [...out, path.at(-1)];
}

/** A limb, a fold or a roll of cloth: `path` is [x, y, z, across, deep]
 *  from one end to the other. `soft`: it bends in curves through its points
 *  and its ends are round; or it is cut straight.
 *
 *  `creases` are where its cloth bunches, each as the show draws it: a few
 *  tapered folds that start on the inside of the bend and run out round the
 *  limb. `at` 0 to 1 along it, `in` which way the inside faces, `reach` how
 *  far along they go, `every` metres one, `wide` their widest (0.5 is all of
 *  it), `round` how far about the limb (1 not at all, -1 the whole way). */
export function limb(m, k, p, path, n = 14, soft = false, creases = null) {
  path = path.map(([x, y, z, w, d = w]) => [x, y, z, w, d]);
  if (soft) {
    const curve = curved(path, (a, b) => (creases ? Math.max(4, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.02)) : 4));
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
  const along = [0];
  for (let i = 1; i < pts.length; i++) along.push(along[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const across = new THREE.Vector3(1, 0, 0);
  if (Math.abs(tangent[0].x) > 0.8) across.set(0, 0, 1);
  const inward = creases?.map((c) => new THREE.Vector3(...c.in).normalize());
  const rings = [];
  const folds = [];
  path.forEach(([, , , w, d = w], i) => {
    const t = tangent[i];
    across.addScaledVector(t, -across.dot(t)).normalize();
    const deep = new THREE.Vector3().crossVectors(t, across);
    // The crease that is nearest has the ring to itself.
    let near = -1;
    let hold = 0;
    creases?.forEach((c, q) => {
      const h = ease(0, 1, 1 - Math.abs(along[i] - c.at * along.at(-1)) / c.reach);
      if (h > hold) [near, hold] = [q, h];
    });
    const crease = creases?.[near];
    const fold = Array.from({ length: n }, (_, j) => {
      if (!crease) return [0, 0];
      const u = (j / n) * Math.PI * 2;
      const facing = across.clone().multiplyScalar(Math.cos(u)).addScaledVector(deep, Math.sin(u)).dot(inward[near]);
      return [crease.wide * hold * ease(crease.round ?? -0.3, 1, facing), along[i] / crease.every + (crease.tilt ?? 0.5) * (1 - facing) + (crease.seed ?? 0)];
    });
    const ring = (s) => Array.from({ length: n }, (_, j) => {
      const u = (j / n) * Math.PI * 2;
      const [deepest, where] = fold[j];
      const h = s * (1 + deepest * 0.3 * Math.cos(where * Math.PI * 2));
      return pts[i].clone().addScaledVector(across, Math.cos(u) * w * h).addScaledVector(deep, Math.sin(u) * d * h).toArray();
    });
    const add = (s) => {
      rings.push(ring(s));
      folds.push(fold);
    };
    if (i === 0) add(0);
    add(1);
    if (i === path.length - 1) add(0);
  });
  m.grid(rings, k, p, folds);
}

export function ball(m, k, p, [x, y, z], [rx, ry, rz], n = 16, from = 0, to = 1) {
  const rows = 9;
  m.grid(Array.from({ length: rows + 1 }, (_, i) => {
    const v = Math.PI * (1 - (from + (to - from) * (i / rows)));
    return Array.from({ length: n }, (_, j) => {
      const u = (-j / n) * Math.PI * 2;
      return [x + Math.sin(v) * Math.cos(u) * rx, y + Math.cos(v) * ry, z + Math.sin(v) * Math.sin(u) * rz];
    });
  }), k, p);
}

/** A head from the chin up: [height, half width, how far forward, back].
 *  `nose` is [its foot, its tip, its bridge, how far out, half its width]. */
export function head(m, k, p, [x, y, z], rows, nose, n = 44, per = 4) {
  const [foot, tip, bridge, out, wide] = nose;
  const rise = (h) => out * (h < tip ? ease(foot, tip, h) : 0.1 + 0.9 * (1 - ease(tip, bridge, h) ** 0.75)) * (1 - ease(bridge, bridge + 0.03, h));
  m.grid(curved(rows, () => per).map(([h, w, f, b]) => Array.from({ length: n }, (_, j) => {
    // Closest together straight ahead, where the nose is.
    const t = (j / n) * 2 - 1;
    const u = Math.PI / 2 - Math.PI * Math.sign(t) * Math.abs(t) ** 1.7;
    const s = Math.sin(u);
    const dx = Math.cos(u) * Math.max(w, 0);
    const slope = wide * (h < tip ? 1 : 1 - 0.45 * ease(tip, bridge, h));
    return [x + dx, y + h, z + s * Math.max(s > 0 ? f : b, 0) + (s > 0 ? rise(h) * Math.exp(-((dx / slope) ** 2)) : 0)];
  })), k, p);
}

/** Fingers: each a list of the points it bends through. */
export const fingers = (m, k, p, r, lists) => lists.forEach((l) => limb(m, k, p, l.map((q, i) => [...q, r * (1 - 0.09 * i)]), 7, true));

export const box = (m, k, p, [x0, y0, z0], [x1, y1, z1]) => {
  const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const ring = (y, s) => [[x1, z0], [x0, z0], [x0, z1], [x1, z1]].reverse().map(([a, c]) => [x + (a - x) * s, y, z + (c - z) * s]).reverse();
  m.grid([ring(y0, 0), ring(y0, 1), ring(y1, 1), ring(y1, 0)], k, p);
};

/** Cloth round a body and open in front: `rows` are [height, half width,
 *  half depth], `gap` how far round each side of the front stays open
 *  (radians), `rise(u)` lifts its top edge by the way round. */
export function wrap(m, k, p, [x, z], rows, gap, thick = 0.014, rise = null, crease = null) {
  const n = crease ? 34 : 24;
  if (crease) rows = curved(rows, (a, b) => Math.max(3, Math.ceil(Math.abs(b[0] - a[0]) / 0.018)));
  const ring = ([y, w, d], top) => {
    const at = (i, inn) => {
      const u = Math.PI / 2 + gap + (i / n) * (Math.PI * 2 - gap * 2);
      const [deepest, where] = crease ? crease(u, y) : [0, 0];
      const h = 1 + deepest * 0.22 * Math.cos(where * Math.PI * 2);
      return [x + Math.cos(u) * (w - inn) * h, y + (top && rise ? rise(Math.sin(u)) : 0), z + Math.sin(u) * (d - inn) * h];
    };
    return [...Array.from({ length: n + 1 }, (_, i) => at(i, 0)), ...Array.from({ length: n + 1 }, (_, i) => at(n - i, thick))];
  };
  const fold = ([y]) => {
    const at = (i) => crease(Math.PI / 2 + gap + (i / n) * (Math.PI * 2 - gap * 2), y);
    return [...Array.from({ length: n + 1 }, (_, i) => at(i)), ...Array.from({ length: n + 1 }, () => [0, 0])];
  };
  const mid = (r) => r.map((v, i) => v.map((c, a) => (c + r[r.length - 1 - i][a]) / 2));
  const all = rows.map((r, i) => ring(r, i === rows.length - 1));
  const folds = crease && rows.map(fold);
  m.grid([mid(all[0]), ...all, mid(all.at(-1))], k, p, folds && [folds[0], ...folds, folds.at(-1)]);
}

/** A lock of hair, thick at its root and drawn out to a point. */
export const spike = (m, k, p, [x, y, z], [dx, dy, dz], long, wide, bend = 0.12) => {
  const l = Math.hypot(dx, dy, dz);
  const at = (u, w) => [x + (dx / l) * long * u, y + (dy / l) * long * u - bend * long * u * u * 0.5, z + (dz / l) * long * u + bend * long * u * u, w, w * 0.72];
  limb(m, k, p, [at(-0.12, wide * 0.8), at(0.2, wide), at(0.6, wide * 0.6), at(1, 0.0012)], 6);
};

/** David's head, on part `p`, his chin at (x, hy, hz): lean, shaved at the sides
 *  (the shader's plates), the hair one tall mass of blades. */
export function davidHead(m, K, p, [x, hy, hz]) {
  head(m, K.FACE_D, p, [x, hy, hz], [[0, 0, 0, 0], [0.002, 0.022, 0.08, 0.008], [0.014, 0.036, 0.089, 0.03], [0.034, 0.054, 0.092, 0.052], [0.065, 0.069, 0.094, 0.08], [0.115, 0.079, 0.095, 0.1], [0.165, 0.083, 0.095, 0.106], [0.21, 0.075, 0.082, 0.097], [0.24, 0.042, 0.05, 0.055], [0.25, 0, 0, 0]], [0.068, 0.081, 0.126, 0.0235, 0.0115]);
  for (const s of [1, -1]) limb(m, K.EAR_D, p, [[x + s * 0.079, hy + 0.076, hz - 0.006, 0.008, 0.01], [x + s * 0.087, hy + 0.1, hz - 0.014, 0.009, 0.019], [x + s * 0.09, hy + 0.122, hz - 0.018, 0.008, 0.02], [x + s * 0.084, hy + 0.134, hz - 0.012, 0.006, 0.012]], 12, true);
  // One tall solid mass of hair, up off the brow and swept back: broad
  // blades fanned from front to nape over a core, so close that only their
  // points come apart.
  limb(m, K.HAIR_D, p, [[x, hy + 0.176, hz - 0.014, 0.079, 0.099], [x, hy + 0.21, hz - 0.012, 0.086, 0.108], [x + 0.002, hy + 0.246, hz - 0.006, 0.08, 0.1], [x + 0.003, hy + 0.276, hz + 0.004, 0.056, 0.074]], 24, true);
  /** A blade: from inside the head, broadest a third of the way, to a point
   *  that bends back. tip and root from the head's own middle. */
  const blade = (root, tip, wide, deep, bow = 0.02) => {
    const at = (u, w) => [0, 1, 2].map((c) => [x, hy, hz][c] + root[c] + ((c === 1 ? 0.2 + (tip[1] - 0.2) * 0.84 : tip[c]) - root[c]) * u + (c === 2 ? bow * Math.sin(u * Math.PI) : 0)).concat([wide * w, deep * w]);
    limb(m, K.HAIR_D, p, [at(0, 0.8), at(0.3, 1), at(0.62, 0.68), at(0.86, 0.27), at(1, 0.012)], 12, false);
  };
  // The front, straight up and a little over.
  blade([0.006, 0.2, 0.03], [0.022, 0.392, 0.112], 0.054, 0.05);
  blade([0.038, 0.2, 0.026], [0.082, 0.362, 0.088], 0.044, 0.046);
  blade([-0.034, 0.2, 0.026], [-0.052, 0.378, 0.092], 0.048, 0.048);
  // The crown, the tallest.
  blade([0.012, 0.205, -0.004], [0.004, 0.418, 0.046], 0.056, 0.052);
  blade([0.036, 0.205, -0.02], [0.062, 0.384, 0.018], 0.046, 0.05);
  blade([-0.03, 0.205, -0.018], [-0.044, 0.398, 0.012], 0.05, 0.05);
  // And down the back, each lower than the last.
  blade([0.01, 0.2, -0.034], [0.018, 0.384, -0.058], 0.056, 0.05, 0.012);
  blade([-0.022, 0.196, -0.044], [-0.03, 0.342, -0.112], 0.05, 0.046, 0.008);
  blade([0.026, 0.19, -0.046], [0.036, 0.312, -0.142], 0.046, 0.042, 0.004);
  blade([-0.004, 0.18, -0.05], [-0.012, 0.256, -0.176], 0.048, 0.042, 0);
  blade([0.004, 0.17, -0.05], [0.01, 0.198, -0.17], 0.042, 0.036, 0);
  // Its edge over the brow.
  for (const [a, long] of [[-0.058, 0.03], [-0.032, 0.042], [0.002, 0.036], [0.03, 0.046], [0.056, 0.03]]) {
    spike(m, K.HAIR_D, p, [x + a, hy + 0.192, hz + 0.088 - a * a * 9], [a * 2.4, -1, 0.16 - Math.abs(a) * 2], long, 0.019, 0);
  }
}

function david(m, drinks = true) {
  const x = D;
  // Dark loose trousers, a grey-teal panel on each thigh, a pale band at the
  // shin; they bunch in the lap, behind the knee and over the shoe.
  limb(m, K.TROUSER, P.still, [[x, 0.05, -0.05, 0.165, 0.12], [x, 0.15, -0.03, 0.16, 0.115]], 24);
  for (const [s, shin] of [[1, P.shinDL], [-1, P.shinDR]]) {
    const k = x + s * 0.12;
    const thigh = (from, to) => [
      { at: from, in: [s * -0.3, 1, 0], reach: 0.17, every: 0.066, wide: 0.28, tilt: 0.9 },
      { at: to, in: [s * -0.8, 0.45, 0], reach: 0.17, every: 0.058, wide: 0.32, round: -0.6, tilt: 0.7 },
    ];
    limb(m, K.TROUSER, P.still, [[x + s * 0.085, 0.085, -0.04, 0.09], [x + s * 0.105, 0.097, 0.2, 0.084], [k, 0.096, 0.4, 0.071], [k, 0.088, 0.462, 0.066]], 20, true, thigh(0.2, 1));
    limb(m, K.PANEL, P.still, [[x + s * 0.098, 0.0965, 0.1, 0.0965, 0.0955], [x + s * 0.106, 0.098, 0.2, 0.0925], [x + s * 0.114, 0.098, 0.305, 0.0865]], 28, false);
    limb(m, K.TROUSER, shin, [[k, 0.088, 0.464, 0.066], [k, 0.0, 0.484, 0.068], [k, -0.16, 0.485, 0.074], [k, -0.31, 0.478, 0.081], [k, -0.375, 0.476, 0.07]], 20, true, [
      { at: 0.12, in: [0, -0.2, -1], reach: 0.13, every: 0.056, wide: 0.32, round: -0.6, tilt: 0.7 },
      { at: 0.93, in: [s * 0.7, 0, 1], reach: 0.15, every: 0.05, wide: 0.34, round: -0.9, tilt: 0.75 },
    ]);
    limb(m, K.BAND, shin, [[k, -0.135, 0.485, 0.0805], [k, -0.198, 0.484, 0.084]], 24);
    // High shoes on a thick white sole.
    limb(m, K.BOOT, shin, [[k, -0.36, 0.474, 0.054], [k, -0.41, 0.47, 0.055], [k, -0.45, 0.478, 0.052]], 16);
    limb(m, K.BOOT, shin, [[k, -0.43, 0.432, 0.046, 0.044], [k, -0.42, 0.505, 0.05, 0.052], [k, -0.436, 0.575, 0.05, 0.038], [k, -0.443, 0.625, 0.044, 0.027]], 18, true);
    limb(m, K.PANEL, shin, [[k, -0.392, 0.535, 0.022, 0.012], [k, -0.41, 0.575, 0.021, 0.011]], 10, true);
    limb(m, K.BAND, shin, [[k, -0.468, 0.425, 0.049, 0.02], [k, -0.468, 0.53, 0.056, 0.02], [k, -0.466, 0.632, 0.047, 0.02]], 18, true);
  }
  // A dark shirt, and over it his mother's jacket: a paramedic's, two sizes
  // too big, a pale band round it, its collar standing up to his jaw.
  limb(m, K.SHIRT, P.torsoD, [[x, 0.1, -0.03, 0.14, 0.1], [x, 0.32, -0.02, 0.145, 0.105], [x, 0.5, -0.01, 0.16, 0.09], [x, 0.58, 0, 0.1, 0.07]], 24);
  // It rides up in the lap and pulls from under the arms.
  const pulls = (u, y) => {
    const side = Math.abs(Math.cos(u));
    const low = ease(0, 1, 1 - Math.abs(y - 0.1) / 0.13);
    const high = ease(0, 1, 1 - Math.abs(y - 0.43) / 0.13);
    return low > high ? [0.28 * low * ease(0.4, 1, side), y / 0.062 + 1.3 * (1 - side)] : [0.28 * high * ease(0.5, 1, side), y / 0.07 - 1.7 * (1 - side)];
  };
  wrap(m, K.YELLOW, P.torsoD, [x, -0.026], [[0.045, 0.186, 0.146], [0.1, 0.203, 0.155], [0.26, 0.2, 0.146], [0.44, 0.216, 0.138], [0.53, 0.2, 0.12], [0.585, 0.13, 0.1]], 0.3, 0.014, null, pulls);
  wrap(m, K.BAND, P.torsoD, [x, -0.026], [[0.205, 0.212, 0.159], [0.265, 0.211, 0.157]], 0.31, 0.012);
  wrap(m, K.YELLOW, P.torsoD, [x, -0.012], [[0.545, 0.118, 0.104], [0.6, 0.108, 0.106], [0.67, 0.122, 0.124]], 0.42, 0.018, (f) => 0.03 - 0.035 * Math.max(f, 0));
  wrap(m, K.TROUSER, P.torsoD, [x, -0.012], [[0.56, 0.099, 0.086], [0.66, 0.103, 0.105]], 0.44, 0.006, (f) => 0.028 - 0.035 * Math.max(f, 0));
  // The left arm props him from behind; the right hand holds a can.
  for (const [s, arm, fore, elbow, wrist] of [[1, P.armDL, P.foreDL, [0.3, 0.29, -0.05], [0.315, 0.06, -0.125]], [-1, P.armDR, P.foreDR, [0.27, 0.29, 0.03], [0.138, 0.25, 0.245]]]) {
    const e = [x + s * elbow[0], elbow[1], elbow[2]];
    const w = [x + s * wrist[0], wrist[1], wrist[2]];
    const top = [x + s * 0.16, 0.528, -0.01];
    const between = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
    const bend = s > 0 ? [-0.5, 0.2, -1] : [0.6, 0.5, 0.8];
    limb(m, K.YELLOW, arm, [[...top, 0.07], [x + s * 0.222, 0.462, -0.012, 0.077], [...between([x + s * 0.225, 0.465, -0.012], e, 0.6), 0.079], [...e, 0.066]], 20, true, [
      { at: 0.12, in: [-s, -0.8, 0.5], reach: 0.1, every: 0.045, wide: 0.28, tilt: 0.9 },
      { at: 0.98, in: bend, reach: 0.15, every: 0.06, wide: 0.32, round: -0.55, tilt: 0.8 },
    ]);
    const hi = [x + s * 0.238, 0.425, -0.012];
    limb(m, K.BAND, arm, [[...hi, 0.093], [...between(hi, e, 0.42), 0.092]], 24);
    limb(m, K.YELLOW, fore, [[...e, 0.066], [...between(e, w, 0.4), 0.07], [...between(e, w, 0.7), 0.066], [...between(e, w, 0.84), 0.053]], 20, true, [
      { at: 0.05, in: bend, reach: 0.12, every: 0.058, wide: 0.32, round: -0.55, tilt: 0.8 },
      { at: 0.9, in: [0, 1, 0.4], reach: 0.09, every: 0.044, wide: 0.28, round: -0.8, tilt: 0.6 },
    ]);
    limb(m, K.PANEL, fore, [[...between(e, w, 0.84), 0.047], [...between(e, w, 0.95), 0.044]], 18);
    limb(m, K.SKIN_D, fore, [[...between(e, w, 0.9), 0.031, 0.027], [...w, 0.03, 0.024]], 12, true);
  }
  // Round the can: the palm outside it, four fingers before it, the thumb
  // behind.
  const can = [x - 0.083, 0.298];
  const round = (deg, y, off) => [can[0] + Math.cos((deg * Math.PI) / 180) * (0.031 + off), y, can[1] + Math.sin((deg * Math.PI) / 180) * (0.031 + off)];
  if (drinks) limb(m, K.CAN, P.foreDR, [[can[0], 0.194, can[1], 0.027], [can[0], 0.204, can[1], 0.031], [can[0], 0.31, can[1], 0.031], [can[0], 0.32, can[1], 0.026]], 20);
  limb(m, K.SKIN_D, P.foreDR, [[x - 0.139, 0.249, 0.252, 0.026, 0.024], [x - 0.131, 0.253, 0.285, 0.018, 0.037], [...round(168, 0.253, 0.012), 0.014, 0.034]], 14, true);
  fingers(m, K.SKIN_D, P.foreDR, 0.0104, [0.283, 0.263, 0.243, 0.224].map((y, i) => [round(176, y, 0.012), round(140 - i * 2, y + 0.001, 0.013), round(92 - i * 3, y - 0.001, 0.012), round(48 + i * 4, y - 0.004, 0.009)]));
  fingers(m, K.SKIN_D, P.foreDR, 0.0118, [[[x - 0.138, 0.268, 0.262], round(238, 0.285, 0.013), round(284, 0.295, 0.01)]]);
  // Flat on the board behind him, spread.
  const palm = [x + 0.322, 0.024, -0.15];
  limb(m, K.SKIN_D, P.still, [[x + 0.312, 0.09, -0.115, 0.03, 0.026], [x + 0.314, 0.05, -0.13, 0.028, 0.022], [...palm, 0.035, 0.015], [palm[0] + 0.01, 0.018, -0.176, 0.034, 0.011]], 14, true);
  fingers(m, K.SKIN_D, P.still, 0.0104, [-1.5, -0.5, 0.5, 1.5].map((i) => {
    const [dx, dz] = [Math.sin(0.28 + i * 0.17), -Math.cos(0.28 + i * 0.17)];
    const [bx, bz] = [palm[0] + 0.01 + i * 0.017, -0.172];
    const long = 1 - Math.abs(i - 0.3) * 0.09;
    return [[bx, 0.017, bz], [bx + dx * 0.03 * long, 0.021, bz + dz * 0.03 * long], [bx + dx * 0.068 * long, 0.009, bz + dz * 0.068 * long]];
  }));
  fingers(m, K.SKIN_D, P.still, 0.0118, [[[palm[0] - 0.024, 0.022, -0.146], [palm[0] - 0.05, 0.018, -0.158], [palm[0] - 0.064, 0.011, -0.176]]]);
  limb(m, K.SKIN_D, P.torsoD, [[x, 0.57, 0.004, 0.056, 0.05], [x, 0.63, 0.012, 0.05, 0.048], [x, 0.71, 0.014, 0.052, 0.05]], 20);
  davidHead(m, K, P.headD, [x, ...HEAD.D]);
}

/** Lucy's head, on part `p`, her chin at (x, hy, hz): the small chin, the bob
 *  cut straight over the brows, the long lock before each ear, the fringe. */
export function lucyHead(m, K, p, [x, hy, hz]) {
  // Her head: a small pointed chin.
  head(m, K.FACE_L, p, [x, hy, hz], [[0, 0, 0, 0], [0.002, 0.015, 0.073, 0.008], [0.013, 0.03, 0.083, 0.028], [0.032, 0.048, 0.087, 0.05], [0.065, 0.069, 0.089, 0.078], [0.11, 0.079, 0.09, 0.096], [0.16, 0.08, 0.089, 0.098], [0.2, 0.068, 0.072, 0.082], [0.225, 0.034, 0.038, 0.042], [0.232, 0, 0, 0]], [0.06, 0.071, 0.11, 0.0175, 0.0092]);
  // The bob: one smooth cap, cut straight over the brows, to the jaw at the
  // sides and to the nape behind, its edge in points.
  const n = 52;
  const foot = (u) => {
    const face = Math.sin(u); // 1 straight ahead
    const open = Math.min(Math.max((face - 0.58) / 0.1, 0), 1);
    return mix(0.004 + 0.014 * Math.max(-face, 0), 0.121, open * open * (3 - 2 * open));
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
  m.grid([...steps.map((v) => cap(v, 0)), ...[...steps].reverse().map((v) => cap(v, 0.013))], K.HAIR_L, p);
  // A longer lock before each ear, past the jaw, where the colour is.
  for (const s of [1, -1]) {
    limb(m, K.HAIR_L, p, [[x + s * 0.064, hy + 0.2, hz + 0.036, 0.004, 0.006], [x + s * 0.08, hy + 0.158, hz + 0.05, 0.011, 0.018], [x + s * 0.091, hy + 0.09, hz + 0.06, 0.013, 0.022], [x + s * 0.092, hy + 0.02, hz + 0.066, 0.012, 0.021], [x + s * 0.084, hy - 0.045, hz + 0.065, 0.009, 0.015], [x + s * 0.072, hy - 0.1, hz + 0.058, 0.0045, 0.007], [x + s * 0.062, hy - 0.14, hz + 0.05, 0.0008, 0.001]], 10, false);
  }
  // The fringe breaks into five broad flat locks that grow out of the cap,
  // the middle ones longest.
  for (const [a, w, tip] of [[-0.066, 0.015, 0.108], [-0.039, 0.0195, 0.099], [-0.004, 0.0225, 0.094], [0.032, 0.0205, 0.1], [0.061, 0.016, 0.107]]) {
    const z = (y) => hz + y - a * a * 9;
    limb(m, K.HAIR_L, p, [[x + a * 0.9, hy + 0.186, z(0.078), w * 0.55, 0.006], [x + a, hy + 0.15, z(0.098), w, 0.009], [x + a * 1.01 - 0.002, hy + 0.126, z(0.1035), w * 0.92, 0.008], [x + a - 0.007, hy + tip, z(0.104), 0.0015, 0.001]], 12, false);
  }
}
function lucy(m) {
  const x = L;
  // Black shorts, long dark leggings, ankle boots with a red edge.
  limb(m, K.TOP, P.still, [[x, 0.04, -0.05, 0.138, 0.108], [x, 0.14, -0.03, 0.125, 0.098]]);
  for (const [s, shin] of [[1, P.shinLL], [-1, P.shinLR]]) {
    const k = x + s * 0.085;
    limb(m, K.LEG, P.still, [[x + s * 0.066, 0.075, -0.04, 0.074], [x + s * 0.076, 0.084, 0.18, 0.069], [x + s * 0.083, 0.085, 0.36, 0.056], [k, 0.082, 0.446, 0.05]], 20, true, [{ at: 0.98, in: [0, -1, -0.2], reach: 0.08, every: 0.03, wide: 0.26, round: -0.1, tilt: 0.6 }]);
    limb(m, K.BAND_L, P.still, [[x + s * 0.0765, 0.0845, 0.2, 0.0705], [x + s * 0.0775, 0.085, 0.222, 0.069]], 20);
    limb(m, K.TOP, P.still, [[x + s * 0.066, 0.076, -0.03, 0.08], [x + s * 0.074, 0.084, 0.13, 0.077]], 20);
    limb(m, K.LEG, shin, [[k, 0.082, 0.446, 0.05], [k, 0.02, 0.466, 0.047], [k, -0.09, 0.464, 0.051, 0.055], [k, -0.22, 0.462, 0.043, 0.044], [k, -0.34, 0.464, 0.032]], 20, true, [{ at: 0.1, in: [0, -0.2, -1], reach: 0.07, every: 0.03, wide: 0.24, round: -0.1, tilt: 0.5 }]);
    limb(m, K.TOP, shin, [[k, -0.29, 0.462, 0.047], [k, -0.39, 0.46, 0.041], [k, -0.43, 0.465, 0.04]]);
    limb(m, K.TOP, shin, [[k, -0.415, 0.432, 0.034, 0.034], [k, -0.408, 0.49, 0.037, 0.04], [k, -0.424, 0.55, 0.038, 0.028], [k, -0.432, 0.596, 0.031, 0.02]], 18, true);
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
  wrap(m, K.WHITE, P.torsoL, [x, -0.02], [[0.17, 0.136, 0.106], [0.23, 0.15, 0.116], [0.33, 0.168, 0.12], [0.4, 0.176, 0.118]], 1.32, 0.012, (f) => -0.03 * Math.max(-f, 0));
  wrap(m, K.HOOD, P.torsoL, [x, -0.022], [[0.325, 0.172, 0.13], [0.37, 0.186, 0.15], [0.425, 0.178, 0.132]], 1.25, 0.03, (f) => -0.028 * Math.max(-f, 0));
  for (const [s, arm, fore] of [[1, P.armLL, P.foreLL], [-1, P.armLR, P.foreLR]]) {
    const e = [x + s * (s > 0 ? 0.2 : 0.19), 0.26, 0.05];
    const w = [x + s * 0.175, 0.055, 0.12];
    limb(m, K.SKIN_L, arm, [[x + s * 0.112, 0.475, -0.004, 0.042], [x + s * 0.152, 0.42, 0.002, 0.04], [...e, 0.032]], 14, true);
    const bend = [-s * 0.3, 0.1, 1];
    limb(m, K.WHITE, arm, [[x + s * 0.166, 0.385, 0.01, 0.056], [x + s * 0.186, 0.32, 0.03, 0.066], [...e, 0.058]], 20, true, [{ at: 1, in: bend, reach: 0.1, every: 0.062, wide: 0.3, round: -0.35, tilt: 0.95 }]);
    limb(m, K.HOOD, arm, [[x + s * 0.158, 0.408, 0.004, 0.057], [x + s * 0.163, 0.392, 0.008, 0.066], [x + s * 0.174, 0.357, 0.018, 0.071], [x + s * 0.178, 0.342, 0.022, 0.064]], 18);
    limb(m, K.WHITE, fore, [[...e, 0.058], [...e.map((v, i) => v + (w[i] - v) * 0.4), 0.061], [...e.map((v, i) => v + (w[i] - v) * 0.66), 0.057], [...e.map((v, i) => v + (w[i] - v) * 0.8), 0.044]], 20, true, [{ at: 0.02, in: bend, reach: 0.08, every: 0.06, wide: 0.3, round: -0.35, tilt: 0.95 }, { at: 0.92, in: [s, 0, 0.7], reach: 0.075, every: 0.042, wide: 0.32, round: -0.7, tilt: 0.85 }]);
    limb(m, K.HOOD, fore, [[...e.map((v, i) => v + (w[i] - v) * 0.8), 0.041], [...e.map((v, i) => v + (w[i] - v) * 0.93), 0.036]], 12);
    // Hands on the board's edge, the fingers over it.
    const px = w[0];
    limb(m, K.SKIN_L, P.still, [[px, 0.1, 0.104, 0.02, 0.02], [px, 0.062, 0.128, 0.021, 0.019], [px, 0.032, 0.168, 0.025, 0.014], [px, 0.024, 0.208, 0.026, 0.011]], 14, true);
    fingers(m, K.SKIN_L, P.still, 0.0082, [-1.5, -0.5, 0.5, 1.5].map((i) => {
      const long = 1 - Math.abs(i * s + 0.3) * 0.1;
      const fx = px + i * 0.0142;
      return [[fx, 0.024, 0.208], [fx + i * 0.001, 0.021, 0.25], [fx + i * 0.0015, 0.011, 0.281], [fx + i * 0.0015, 0.008 - 0.034 * long, 0.2835]];
    }));
    fingers(m, K.SKIN_L, P.still, 0.0092, [[[px - s * 0.018, 0.03, 0.165], [px - s * 0.036, 0.02, 0.192], [px - s * 0.04, 0.011, 0.22]]]);
  }
  // Two loose straps of it, out on the wind.
  for (const [a, y] of [[-0.05, 0.2], [0.04, 0.24]]) {
    limb(m, K.HOOD, P.strap, Array.from({ length: 12 }, (_, i) => {
      const u = i / 11;
      return [x + a + u * 0.05, y - 0.1 * u * u, -0.12 - u * 0.36, 0.013, 0.004];
    }), 6);
  }
  limb(m, K.SKIN_L, P.torsoL, [[x, 0.51, 0.004, 0.038], [x, 0.63, 0.016, 0.037]]);
  lucyHead(m, K, P.headL, [x, ...HEAD.L]);
}

export const mix = (a, b, t) => a + (b - a) * t;

// What is up there with them: a board on the parapet to sit on, a vent on the
// roof behind (FLOOR under the seat), a flask and two cans, and a string of
// lamps between two thin poles.
const FLOOR = -0.97;
function roof(m) {
  box(m, K.WALL, P.ledge, [-1.35, -0.05, -0.27], [1.35, 0, 0.27]);
  box(m, K.STEEL, P.terrace, [1.35, FLOOR, -1.75], [2.35, -0.2, -0.85]);
  box(m, K.WIRE, P.terrace, [1.45, -0.2, -1.65], [2.25, -0.15, -0.95]);
  limb(m, K.FLASK, P.ledge, [[-0.98, 0, 0.02, 0.05], [-0.98, 0.22, 0.02, 0.05], [-0.98, 0.25, 0.02, 0.034], [-0.98, 0.29, 0.02, 0.034]]);
  for (const [x, z] of [[0.86, 0.08], [1.0, -0.04]]) {
    limb(m, K.CAN, P.ledge, [[x, 0, z, 0.03], [x, 0.012, z, 0.034], [x, 0.105, z, 0.034], [x, 0.118, z, 0.028]]);
  }
  const poles = [-2.3, 2.3];
  for (const x of poles) limb(m, K.WIRE, P.terrace, [[x, FLOOR, -0.62, 0.016], [x, 1.75, -0.62, 0.012]], 6);
  for (let i = 0; i + 1 < poles.length; i++) {
    const at = (u) => [poles[i] + (poles[i + 1] - poles[i]) * u, 1.73 - 0.36 * 4 * u * (1 - u), -0.62];
    limb(m, K.WIRE, P.terrace, Array.from({ length: 25 }, (_, j) => [...at(j / 24), 0.006]), 5);
    for (let j = 1; j < 13; j++) {
      const [x, y, z] = at(j / 13);
      ball(m, K.BULB, P.terrace, [x, y - 0.04, z], [0.026, 0.034, 0.026], 6);
    }
  }
}

/** The lift house on the garage's roof, for the end of the page: they sit on
 *  its top, and its back is to whoever looks up at the moon past them. A
 *  door with a lamp over it, slats, a duct. */
export const LIFT = 4.6; // metres, its top over the roof
function liftHouse(m) {
  const p = P.house;
  const back = -0.42;
  box(m, K.WALL, p, [-1.5, -LIFT, back], [1.5, -0.24, 1.7]);
  box(m, K.STEEL, p, [-1.62, -0.26, back - 0.12], [1.62, -0.05, 1.82]);
  box(m, K.WIRE, p, [-1.56, -0.36, back - 0.05], [1.56, -0.26, 1.75]);
  // Slats, in a frame, high on the left as it is seen.
  box(m, K.STEEL, p, [0.24, -1.72, back - 0.05], [1.26, -0.66, back]);
  for (let i = 0; i < 6; i++) box(m, K.WIRE, p, [0.34, -1.62 + i * 0.16, back - 0.08], [1.16, -1.53 + i * 0.16, back - 0.04]);
  // The door, its frame, and the lamp over it.
  box(m, K.STEEL, p, [0.18, -LIFT, back - 0.05], [1.22, -2.32, back]);
  box(m, K.TROUSER, p, [0.28, -LIFT, back - 0.09], [1.12, -2.42, back - 0.04]);
  box(m, K.BULB, p, [0.36, -2.22, back - 0.14], [1.04, -2.12, back - 0.02]);
  box(m, K.WIRE, p, [0.3, -2.12, back - 0.18], [1.1, -2.07, back]);
  // A duct down its corner, and a cable off it.
  limb(m, K.STEEL, p, [[1.38, -LIFT, back - 0.1, 0.075], [1.38, -0.5, back - 0.1, 0.075]], 10);
  for (const y of [-3.4, -1.9, -0.9]) limb(m, K.WIRE, p, [[1.38, y - 0.03, back - 0.1, 0.09], [1.38, y + 0.03, back - 0.1, 0.09]], 10);
  limb(m, K.WIRE, p, [[-1.3, -0.4, back - 0.04, 0.014], [-1.22, -1.6, back - 0.05, 0.014], [-1.34, -LIFT, back - 0.04, 0.014]], 4, true);
}

export function heroesModel({ drinks = true } = {}) {
  const m = sheet();
  david(m, drinks);
  lucy(m);
  roof(m);
  liftHouse(m);
  return m.done();
}
