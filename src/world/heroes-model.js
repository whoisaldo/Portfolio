// src/world/heroes-model.js: Bram and Oona, the two who sit on the roof over
// the avenue, and what they brought up with them.
//
// Bram drives: broad, a short beard, a rolled knit cap with big headphones
// over it, a quilted vest on a roll-neck. Oona is slighter, her hair tied up
// in one great cloud to the side of her crown, a flight suit let down to the
// waist and a long scarf. Either is told from the other by the outline alone.
//
// Metres, y up from the seat, facing +z, the left hand at +x. Every piece
// belongs to one part (aPart), which heroes.js turns about its joint.
import * as THREE from "three";

export const KINDS = ["SKIN_B", "SKIN_O", "FACE_B", "FACE_O", "KNIT", "PHONES", "VEST", "CREAM", "RUST", "BOOT", "HAIR", "COPPER", "CORAL", "PLUM", "SCARF", "WALL", "STEEL", "CAN", "FLASK", "BULB", "WIRE"];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));

const PARTS = ["still", "torsoB", "headB", "armBL", "foreBL", "armBR", "foreBR", "shinBL", "shinBR", "torsoO", "headO", "armOL", "foreOL", "armOR", "foreOR", "shinOL", "shinOR", "scarf"];
export const P = Object.fromEntries(PARTS.map((p, i) => [p, i]));
export const PART_COUNT = PARTS.length;

/** Where each sits along the edge. */
export const SEAT = { B: -0.33, O: 0.31 };
/** The chin's height, and how far forward the head is. */
export const HEAD = { B: [0.66, 0.03], O: [0.6, 0.026] };
const [B, O] = [SEAT.B, SEAT.O];

// Each part's joint, and the part it hangs from.
export const JOINTS = {
  still: [[0, 0, 0], null],
  torsoB: [[B, 0.1, 0], "still"], headB: [[B, 0.67, 0.015], "torsoB"],
  armBL: [[B + 0.215, 0.55, 0], "torsoB"], foreBL: [[B + 0.3, 0.29, -0.05], "armBL"],
  armBR: [[B - 0.215, 0.55, 0], "torsoB"], foreBR: [[B - 0.27, 0.29, 0.03], "armBR"],
  shinBL: [[B + 0.13, 0.1, 0.47], "still"], shinBR: [[B - 0.12, 0.1, 0.47], "still"],
  torsoO: [[O, 0.09, 0], "still"], headO: [[O, 0.6, 0.015], "torsoO"],
  armOL: [[O + 0.155, 0.49, 0], "torsoO"], foreOL: [[O + 0.2, 0.26, 0.05], "armOL"],
  armOR: [[O - 0.155, 0.49, 0], "torsoO"], foreOR: [[O - 0.19, 0.26, 0.05], "armOR"],
  shinOL: [[O + 0.09, 0.09, 0.45], "still"], shinOR: [[O - 0.09, 0.09, 0.45], "still"],
  scarf: [[O, 0.53, -0.06], "torsoO"],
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

/** A ring lying about the axis `up`. */
function hoop(m, k, p, at, up, R, r, n = 18) {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...up).normalize());
  m.grid(Array.from({ length: n + 1 }, (_, i) => {
    const u = (i / n) * Math.PI * 2;
    return Array.from({ length: 7 }, (_, j) => {
      const v = (j / 7) * Math.PI * 2;
      const d = R + Math.cos(v) * r;
      return new THREE.Vector3(Math.cos(u) * d, Math.sin(v) * r, Math.sin(u) * d).applyQuaternion(q).add(new THREE.Vector3(...at)).toArray();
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

function bram(m) {
  const x = B;
  // Hips and trousers, wide at the knee, turned up over heavy boots.
  limb(m, K.RUST, P.still, [[x, 0.05, -0.05, 0.18, 0.13], [x, 0.15, -0.03, 0.175, 0.125]]);
  for (const [s, shin] of [[1, P.shinBL], [-1, P.shinBR]]) {
    const k = x + s * 0.125;
    limb(m, K.RUST, P.still, [[x + s * 0.09, 0.09, -0.04, 0.095], [x + s * 0.11, 0.1, 0.2, 0.092], [k, 0.1, 0.45, 0.078]], 16, true);
    limb(m, K.RUST, shin, [[k, 0.1, 0.462, 0.077], [k, -0.08, 0.485, 0.074], [k, -0.27, 0.48, 0.07]], 16, true);
    limb(m, K.CREAM, shin, [[k, -0.27, 0.48, 0.078], [k, -0.32, 0.48, 0.078]]);
    limb(m, K.BOOT, shin, [[k, -0.31, 0.475, 0.056], [k, -0.41, 0.47, 0.058], [k, -0.45, 0.48, 0.056]]);
    limb(m, K.BOOT, shin, [[k, -0.44, 0.42, 0.05, 0.045], [k, -0.44, 0.52, 0.056, 0.048], [k, -0.455, 0.64, 0.05, 0.034]]);
  }
  // The roll-neck, and the quilted vest over it: four rolls, open in front.
  limb(m, K.CREAM, P.torsoB, [[x, 0.1, -0.03, 0.155, 0.11], [x, 0.32, -0.02, 0.16, 0.115], [x, 0.5, -0.01, 0.175, 0.1], [x, 0.58, 0, 0.12, 0.08]], 20);
  limb(m, K.CREAM, P.torsoB, [[x, 0.56, 0.004, 0.082, 0.078], [x, 0.61, 0.012, 0.074, 0.074], [x, 0.655, 0.016, 0.07, 0.07]]);
  for (let i = 0; i < 4; i++) {
    const y = 0.13 + i * 0.112;
    const w = [0.192, 0.2, 0.208, 0.212][i];
    limb(m, K.VEST, P.torsoB, [[x, y - 0.066, -0.035, w - 0.022, 0.122], [x, y - 0.03, -0.035, w, 0.142], [x, y + 0.032, -0.033, w, 0.142], [x, y + 0.066, -0.03, w - 0.022, 0.122]], 24);
  }
  limb(m, K.VEST, P.torsoB, [[x, 0.52, -0.025, 0.2, 0.12], [x, 0.575, -0.022, 0.15, 0.105], [x, 0.61, -0.026, 0.108, 0.1]], 20);
  // The left arm props him from behind; the right hand holds the flask's cup.
  for (const [s, arm, fore, elbow, wrist] of [[1, P.armBL, P.foreBL, [0.3, 0.29, -0.05], [0.31, 0.045, -0.12]], [-1, P.armBR, P.foreBR, [0.27, 0.29, 0.03], [0.13, 0.225, 0.25]]]) {
    const e = [x + s * elbow[0], elbow[1], elbow[2]];
    const w = [x + s * wrist[0], wrist[1], wrist[2]];
    limb(m, K.CREAM, arm, [[x + s * 0.18, 0.55, -0.005, 0.075], [x + s * 0.235, 0.47, -0.01, 0.074], [...e, 0.06]], 16, true);
    limb(m, K.CREAM, fore, [[...e, 0.059], [...e.map((v, i) => v + (w[i] - v) * 0.5), 0.055], [...w, 0.042]], 16, true);
    ball(m, K.SKIN_B, fore, [w[0], w[1] - (s > 0 ? 0.02 : 0), w[2] + 0.03], [0.042, 0.032, 0.055]);
  }
  limb(m, K.STEEL, P.foreBR, [[x - 0.12, 0.225, 0.285, 0.026], [x - 0.12, 0.3, 0.285, 0.036]]);
  // His head: a square jaw, ears under the phones, a cap rolled at the brow.
  const [hy, hz] = HEAD.B;
  limb(m, K.SKIN_B, P.torsoB, [[x, 0.6, 0.012, 0.055], [x, 0.7, 0.02, 0.055]]);
  head(m, K.FACE_B, P.headB, [x, hy, hz], [[0, 0, 0, 0], [0.002, 0.045, 0.078, 0.02], [0.03, 0.072, 0.094, 0.05], [0.07, 0.083, 0.097, 0.085], [0.12, 0.088, 0.098, 0.1], [0.17, 0.088, 0.097, 0.105], [0.22, 0.078, 0.082, 0.095], [0.25, 0.04, 0.045, 0.05], [0.26, 0, 0, 0]]);
  limb(m, K.FACE_B, P.headB, [[x, hy + 0.125, hz + 0.09, 0.009, 0.006], [x, hy + 0.092, hz + 0.114, 0.014, 0.011], [x, hy + 0.082, hz + 0.1, 0.014, 0.008]], 8);
  limb(m, K.KNIT, P.headB, [[x, hy + 0.17, hz - 0.006, 0.093, 0.105], [x, hy + 0.215, hz - 0.014, 0.096, 0.107], [x, hy + 0.26, hz - 0.032, 0.086, 0.094], [x, hy + 0.295, hz - 0.056, 0.06, 0.066], [x, hy + 0.312, hz - 0.074, 0.028, 0.032]], 24);
  limb(m, K.KNIT, P.headB, [[x, hy + 0.147, hz - 0.002, 0.095, 0.107], [x, hy + 0.158, hz - 0.003, 0.1015, 0.113], [x, hy + 0.192, hz - 0.008, 0.103, 0.115], [x, hy + 0.205, hz - 0.01, 0.097, 0.108]], 24);
  // The headphones: a band over the cap and two deep cups.
  limb(m, K.PHONES, P.headB, Array.from({ length: 13 }, (_, i) => {
    const u = (i / 12) * Math.PI;
    return [x + Math.cos(u) * 0.112, hy + 0.12 + Math.sin(u) * 0.182, hz - 0.012, 0.0075, 0.015];
  }), 8);
  for (const s of [1, -1]) {
    limb(m, K.PHONES, P.headB, [[x + s * 0.084, hy + 0.1, hz - 0.012, 0.038], [x + s * 0.106, hy + 0.1, hz - 0.012, 0.043], [x + s * 0.126, hy + 0.1, hz - 0.012, 0.036]], 18);
    limb(m, K.COPPER, P.headB, [[x + s * 0.12, hy + 0.1, hz - 0.012, 0.021], [x + s * 0.131, hy + 0.1, hz - 0.012, 0.019]], 14);
  }
}

function oona(m) {
  const x = O;
  limb(m, K.CORAL, P.still, [[x, 0.04, -0.05, 0.15, 0.115], [x, 0.14, -0.03, 0.14, 0.105]]);
  for (const [s, shin] of [[1, P.shinOL], [-1, P.shinOR]]) {
    const k = x + s * 0.09;
    limb(m, K.CORAL, P.still, [[x + s * 0.07, 0.08, -0.04, 0.08], [x + s * 0.08, 0.09, 0.2, 0.076], [k, 0.09, 0.435, 0.062]], 16, true);
    limb(m, K.CORAL, shin, [[k, 0.09, 0.442, 0.061], [k, -0.1, 0.47, 0.06], [k, -0.3, 0.46, 0.063]], 16, true);
    limb(m, K.CREAM, shin, [[k, -0.33, 0.46, 0.036], [k, -0.39, 0.46, 0.036]]);
    limb(m, K.PLUM, shin, [[k, -0.4, 0.41, 0.036, 0.036], [k, -0.405, 0.5, 0.042, 0.038], [k, -0.415, 0.6, 0.038, 0.024]]);
  }
  // The suit's top half let down: a thick roll about the waist, its sleeves
  // knotted in front.
  limb(m, K.CORAL, P.torsoO, [[x, 0.12, -0.025, 0.128, 0.105], [x, 0.155, -0.022, 0.146, 0.122], [x, 0.2, -0.02, 0.124, 0.1]], 20);
  ball(m, K.CORAL, P.torsoO, [x + 0.02, 0.16, 0.1], [0.036, 0.03, 0.028]);
  for (const s of [1, -1]) limb(m, K.CORAL, P.torsoO, [[x + 0.02, 0.16, 0.105, 0.022], [x + 0.02 + s * 0.05, 0.12, 0.14, 0.03, 0.02], [x + 0.02 + s * 0.065, 0.07, 0.16, 0.032, 0.018]], 10);
  // A plain long-sleeved top.
  limb(m, K.PLUM, P.torsoO, [[x, 0.13, -0.02, 0.112, 0.085], [x, 0.28, -0.014, 0.106, 0.082], [x, 0.4, -0.006, 0.128, 0.095], [x, 0.49, -0.004, 0.142, 0.08], [x, 0.54, 0, 0.07, 0.055]], 20);
  // Both hands on the edge beside her knees.
  for (const [s, arm, fore] of [[1, P.armOL, P.foreOL], [-1, P.armOR, P.foreOR]]) {
    const e = [x + s * (s > 0 ? 0.2 : 0.19), 0.26, 0.05];
    const w = [x + s * 0.175, 0.055, 0.12];
    limb(m, K.PLUM, arm, [[x + s * 0.125, 0.49, -0.004, 0.052], [x + s * 0.17, 0.42, 0.005, 0.05], [...e, 0.041]], 14, true);
    limb(m, K.PLUM, fore, [[...e, 0.041], [...e.map((v, i) => v + (w[i] - v) * 0.5), 0.038], [...w, 0.03]], 14, true);
    ball(m, K.SKIN_O, fore, [w[0], w[1] - 0.02, w[2] + 0.025], [0.032, 0.024, 0.046]);
    hoop(m, K.COPPER, fore, [w[0], w[1] + 0.012, w[2] - 0.004], [0, 1, -0.3], 0.034, 0.007, 14);
  }
  limb(m, K.SKIN_O, P.torsoO, [[x, 0.52, 0.004, 0.042], [x, 0.63, 0.016, 0.041]]);
  // The scarf: twice round the neck, and one long end out on the wind.
  hoop(m, K.SCARF, P.torsoO, [x, 0.548, 0.006], [0, 1, 0.14], 0.074, 0.032, 20);
  hoop(m, K.SCARF, P.torsoO, [x, 0.585, 0.01], [0.1, 1, 0.05], 0.064, 0.027, 20);
  limb(m, K.SCARF, P.scarf, Array.from({ length: 16 }, (_, i) => {
    const u = i / 15;
    return [x + 0.05 + u * 0.2, 0.56 - 0.12 * u * u, -0.07 - u * 0.78, 0.014, 0.05 + 0.03 * u];
  }), 8);
  // Her head: round cheeks to a small chin, hair drawn up tight into two buns.
  const [hy, hz] = HEAD.O;
  head(m, K.FACE_O, P.headO, [x, hy, hz], [[0, 0, 0, 0], [0.002, 0.026, 0.07, 0.014], [0.03, 0.056, 0.086, 0.045], [0.07, 0.077, 0.09, 0.08], [0.115, 0.083, 0.091, 0.096], [0.16, 0.082, 0.09, 0.098], [0.2, 0.07, 0.074, 0.084], [0.225, 0.036, 0.04, 0.045], [0.232, 0, 0, 0]]);
  limb(m, K.FACE_O, P.headO, [[x, hy + 0.108, hz + 0.084, 0.007, 0.005], [x, hy + 0.08, hz + 0.102, 0.013, 0.009], [x, hy + 0.072, hz + 0.09, 0.013, 0.007]], 8);
  for (const s of [1, -1]) ball(m, K.SKIN_O, P.headO, [x + s * 0.083, hy + 0.095, hz - 0.012], [0.012, 0.026, 0.017], 10);
  m.grid(Array.from({ length: 11 }, (_, i) => {
    // The hairline: high on the brow, down behind the ears to the nape.
    const v = i / 10;
    return Array.from({ length: 28 }, (_, j) => {
      const u = (-j / 28) * Math.PI * 2;
      const s = Math.sin(u);
      const foot = s > 0 ? 0.35 - 1.02 * s ** 0.7 + 0.42 : 0.77 + 0.75 * -s;
      const a = (1 - v) * (Math.PI / 2 + (foot - 0.77) * 0.72);
      return [x + Math.cos(u) * Math.sin(a) * 0.092, hy + 0.118 + Math.cos(a) * 0.128, hz - 0.004 + s * Math.sin(a) * 0.104];
    });
  }), K.HAIR, P.headO);
  // Tied high on the left with a copper band, and out of it a cloud as big
  // as her head: many soft heaps, so its edge is scalloped and never round.
  const up = [0.3, 0.93, -0.2];
  const puff = [x + 0.062, hy + 0.308, hz - 0.05];
  hoop(m, K.COPPER, P.headO, [x + 0.034, hy + 0.236, hz - 0.03], up, 0.043, 0.012, 20);
  ball(m, K.HAIR, P.headO, puff, [0.108, 0.082, 0.1], 18);
  for (let i = 0; i < 11; i++) {
    // Heaps round it, unequal, none on the side it is tied.
    const u = i * 2.4;
    const v = 0.95 - (i / 10) * 1.25;
    const r = Math.sqrt(Math.max(0, 1 - v * v));
    const size = 0.047 + 0.013 * Math.sin(i * 5.1);
    ball(m, K.HAIR, P.headO, [puff[0] + Math.cos(u) * r * 0.094, puff[1] + v * 0.064, puff[2] + Math.sin(u) * r * 0.082], [size, size * 0.92, size], 12);
  }
  for (const s of [1, -1]) hoop(m, K.COPPER, P.headO, [x + s * 0.088, hy + 0.045, hz - 0.01], [1, 0, 0], 0.021, 0.0035, 14);
}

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
  bram(m);
  oona(m);
  roof(m);
  return m.done();
}
