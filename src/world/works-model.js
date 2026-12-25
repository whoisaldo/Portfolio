// src/world/works-model.js: what stands along the works street, as one mesh:
// pipe bridges, a chimney, two tanks, a noodle stall with people at it, a car
// on blocks, scrap, and a run of pipe along a wall.
//
// World metres. A face is one of INKS (its paint by day, and out of and in
// the lamps' light at night) and a KIND, what else is painted on it
// (works.js). Everything round is one sweep of rings along a path: a pipe, a
// tank, an arm, a head.
import * as THREE from "three";
import { BRIDGES, CABINETS, CLEAR, HUT, LEGS, RUN, SCRAP, SPHERE, STACK, STALL, TOWER, WRECK } from "./works-places.js";

// By day; at night out of the light, and in it.
export const INKS = {
  STEEL: ["#5b5a55", "#23180f", "#a8622a"], DARK: ["#3a3a3c", "#150e0a", "#6b3c1c"], RUST: ["#a5522c", "#3b1c10", "#d9701f"],
  CREAM: ["#d9cda4", "#4a3520", "#f0b057"], RED: ["#b8382a", "#43130f", "#e2561f"], OCHRE: ["#d79a2c", "#4f3110", "#f7a52a"],
  TEAL: ["#3f8a82", "#16302f", "#8f8a45"], CONCRETE: ["#a9a190", "#33261a", "#c98a45"], TYRE: ["#2b2b2e", "#0f0b0a", "#4a2c18"],
  WOOD: ["#8c6238", "#32200f", "#c97a2c"], CLOTH: ["#c43a2c", "#5c1a14", "#f0642a"], GLASS: ["#24343a", "#0e1417", "#4a3a24"],
  BODY: ["#5d7f9c", "#1c2530", "#9a7340"], CRUSH_A: ["#8d9a4a", "#2c2a12", "#c79a34"], CRUSH_B: ["#b0563c", "#3c1a12", "#dd6b28"], CRUSH_C: ["#7e8b93", "#25211c", "#b98040"],
  SKIN: ["#c98f66", "#5c3626", "#f2b070"], SKIN_B: ["#7d5136", "#33201a", "#c27c44"], HAIR: ["#2a2326", "#120c0b", "#573420"], COAT: ["#4c5a4a", "#1b1d15", "#94783c"],
  VEST: ["#e07a24", "#63300e", "#ff9d33"], JEAN: ["#3f5570", "#171b24", "#7d6444"], WHITE: ["#e6e0cf", "#6a5138", "#ffd18a"], LIGHT: ["#ffe6b0", "#ffcf7a", "#ffe2a4"],
};
const NAMES = Object.keys(INKS);
export const I = Object.fromEntries(NAMES.map((n, i) => [n, i]));
/** What is painted on a face, or how it moves. */
export const KINDS = ["plain", "worn", "hazard", "ribbed", "bands", "plates", "person", "cloth", "lit"];
const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));

function kit() {
  const position = [];
  const normal = [];
  const ink = [];
  const index = [];
  const v = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  const turn = new THREE.Matrix3();
  let phase = 0;
  const put = (p, n, i, k) => {
    v.set(...p).applyMatrix4(basis);
    position.push(v.x, v.y, v.z);
    v.set(...n).applyMatrix3(turn).normalize();
    normal.push(Math.round(v.x * 127), Math.round(v.y * 127), Math.round(v.z * 127), 0);
    ink.push(i, k, phase, 0);
  };
  const m = {
    /** Work from here, turned `yaw`; `beat` tells who moves apart from whom. */
    at([x, y, z] = [0, 0, 0], yaw = 0, beat = 0) {
      basis.makeRotationY(yaw).setPosition(x, y, z);
      turn.setFromMatrix4(basis);
      phase = beat;
    },
    quad(p, q, r, s, i, k = 0) {
      const base = position.length / 3;
      const a = new THREE.Vector3(...q).sub(v.set(...p));
      const n = a.cross(new THREE.Vector3(...s).sub(v)).toArray();
      for (const c of [p, q, r, s]) put(c, n, i, k);
      index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    },
    box([x0, y0, z0], [x1, y1, z1], i, k = 0) {
      m.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], i, k);
      m.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], i, k);
      m.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], i, k);
      m.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], i, k);
      m.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], i, k);
      m.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], i, k);
    },
    /** Rings along `path`, [x, y, z, r, r2 = r] each, shut at both ends. */
    sweep(path, i, n = 8, k = 0) {
      const at = path.map(([x, y, z]) => new THREE.Vector3(x, y, z));
      const base = position.length / 3;
      const side = new THREE.Vector3();
      const deep = new THREE.Vector3();
      path.forEach(([, , , r, r2 = r], j) => {
        const way = at[Math.min(j + 1, at.length - 1)].clone().sub(at[Math.max(j - 1, 0)]).normalize();
        if (!j) side.set(...(Math.abs(way.x) > 0.8 ? [0, 0, 1] : [1, 0, 0]));
        side.addScaledVector(way, -side.dot(way)).normalize();
        deep.crossVectors(way, side);
        // (How it narrows tilts what it faces.)
        const [a, b] = [path[Math.max(j - 1, 0)], path[Math.min(j + 1, path.length - 1)]];
        const lean = (a[3] - b[3]) / Math.max(at[Math.max(j - 1, 0)].distanceTo(at[Math.min(j + 1, at.length - 1)]), 1e-4);
        for (let q = 0; q < n; q++) {
          const [c, s] = [Math.cos((q / n) * Math.PI * 2), Math.sin((q / n) * Math.PI * 2)];
          const out = side.clone().multiplyScalar(c).addScaledVector(deep, s);
          put(at[j].clone().addScaledVector(side, c * r).addScaledVector(deep, s * r2).toArray(), out.addScaledVector(way, Math.max(-3, Math.min(3, lean))).toArray(), i, k);
        }
      });
      for (let j = 0; j + 1 < path.length; j++) {
        for (let q = 0; q < n; q++) {
          const [a, b] = [base + j * n + q, base + j * n + ((q + 1) % n)];
          index.push(a, b, b + n, a, b + n, a + n);
        }
      }
      for (const [j, s] of [[0, -1], [path.length - 1, 1]]) {
        if (path[j][3] < 0.004) continue;
        const cap = position.length / 3;
        const way = at[Math.min(j + 1, at.length - 1)].clone().sub(at[Math.max(j - 1, 0)]).multiplyScalar(s).toArray();
        for (let q = 0; q < n; q++) {
          v.fromArray(position, (base + j * n + q) * 3);
          position.push(v.x, v.y, v.z);
          v.set(...way).applyMatrix3(turn).normalize();
          normal.push(Math.round(v.x * 127), Math.round(v.y * 127), Math.round(v.z * 127), 0);
          ink.push(i, k, phase, 0);
        }
        for (let q = 1; q + 1 < n; q++) index.push(cap, cap + (s > 0 ? q : q + 1), cap + (s > 0 ? q + 1 : q));
      }
    },
    /** A straight member, square cut, from a to b. */
    beam: (a, b, t, i, k = 0) => m.sweep([[...a, t * 0.7], [...b, t * 0.7]], i, 4, k),
    ball([x, y, z], [rx, ry, rz], i, n = 10, k = 0, rows = 6) {
      m.sweep(Array.from({ length: rows + 1 }, (_, j) => {
        const a = (j / rows) * Math.PI;
        return [x, y - Math.cos(a) * ry, z, Math.sin(a) * rx, Math.sin(a) * rz];
      }), i, n, k);
    },
    done() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(normal), 4, true));
      g.setAttribute("aInk", new THREE.BufferAttribute(new Uint8Array(ink), 4));
      g.setIndex(index);
      return g;
    },
  };
  m.at();
  return m;
}

/** A flange round a pipe that runs along z (or up, `up`). */
const flange = (m, [x, y, z], r, up = false) => m.sweep(up ? [[x, y - 0.07, z, r * 1.28], [x, y + 0.07, z, r * 1.28]] : [[x, y, z - 0.07, r * 1.28], [x, y, z + 0.07, r * 1.28]], I.DARK, 10);
/** A hand wheel, facing along x. */
function wheel(m, [x, y, z], r) {
  for (let i = 0; i < 8; i++) {
    const [a, b] = [i, i + 1].map((q) => (q / 8) * Math.PI * 2);
    m.beam([x, y + Math.sin(a) * r, z + Math.cos(a) * r], [x, y + Math.sin(b) * r, z + Math.cos(b) * r], 0.045, I.RED);
  }
  for (const a of [0.4, 1.97]) m.beam([x, y + Math.sin(a) * r, z + Math.cos(a) * r], [x, y - Math.sin(a) * r, z - Math.cos(a) * r], 0.035, I.RED);
}

function bridge(m, { x, carries }) {
  m.at([x, 0, 0]);
  const { out, north, south } = LEGS;
  const top = CLEAR + 1.7;
  for (const z of [north, south]) {
    for (const s of [-1, 1]) {
      m.box([s * out - 0.16, 0, z - 0.16], [s * out + 0.16, top, z + 0.16], I.STEEL, K.worn);
      m.box([s * out - 0.26, 0, z - 0.26], [s * out + 0.26, 0.5, z + 0.26], I.CONCRETE, K.worn);
      m.box([s * out - 0.19, 0.5, z - 0.19], [s * out + 0.19, 1.7, z + 0.19], I.OCHRE, K.hazard);
    }
    for (let y = 1.9; y + 1.9 < CLEAR + 0.1; y += 1.95) {
      m.beam([-out, y, z], [out, y + 1.95, z], 0.09, I.STEEL);
      m.beam([out, y, z], [-out, y + 1.95, z], 0.09, I.STEEL);
      m.beam([-out, y, z], [out, y, z], 0.1, I.STEEL);
    }
  }
  // Two trusses across, a painted lip along the foot of each.
  const [a, b] = [north - 0.5, south + 0.5];
  const bays = 9;
  for (const s of [-1, 1]) {
    m.box([s * out - 0.12, CLEAR, a], [s * out + 0.12, CLEAR + 0.32, b], I.OCHRE, K.hazard);
    m.box([s * out - 0.09, top - 0.18, a], [s * out + 0.09, top, b], I.STEEL, K.worn);
    for (let i = 0; i < bays; i++) {
      const [p, q] = [a + ((b - a) * i) / bays, a + ((b - a) * (i + 1)) / bays];
      m.beam([s * out, CLEAR + 0.3, i % 2 ? q : p], [s * out, top - 0.1, i % 2 ? p : q], 0.09, I.STEEL);
      m.beam([s * out, CLEAR + 0.3, q], [s * out, top - 0.1, q], 0.075, I.STEEL);
    }
  }
  for (let i = 0; i <= bays; i++) {
    const z = a + ((b - a) * i) / bays;
    m.beam([-out, CLEAR + 0.16, z], [out, CLEAR + 0.16, z], 0.12, I.DARK);
    m.beam([-out, top - 0.08, z], [out, top - 0.08, z], 0.09, I.DARK);
  }
  const over = (px, y, r, ink, kind = K.worn, ends = true) => {
    m.sweep([[px, ends ? 0.2 : y, a - 0.7, r], [px, y - r * 1.4, a - 0.7, r], [px, y - r * 0.4, a - 0.7 + r * 0.6, r], [px, y, a + r * 1.2, r], [px, y, b - r * 1.2, r], [px, y - r * 0.4, b + 0.7 - r * 0.6, r], [px, y - r * 1.4, b + 0.7, r], [px, ends ? 0.2 : y, b + 0.7, r]], ink, 10, kind);
    for (let i = 1; i < 5; i++) flange(m, [px, y, a + ((b - a) * i) / 5], r);
  };
  if (carries === "pipes") {
    over(-0.62, CLEAR + 0.72, 0.3, I.RUST);
    over(0.08, CLEAR + 0.66, 0.24, I.CREAM);
    over(0.68, CLEAR + 0.7, 0.28, I.TEAL);
    over(-0.3, top + 0.28, 0.26, I.STEEL);
    m.sweep([[0.5, top + 0.12, a, 0.09], [0.5, top + 0.12, b, 0.09]], I.RED, 6);
    wheel(m, [-1.02, top + 0.75, -2.6], 0.34);
    m.beam([-0.3, top + 0.3, -2.6], [-1.02, top + 0.75, -2.6], 0.07, I.DARK);
  } else if (carries === "duct") {
    // One fat duct on top, ringed, and a cowl that stands up out of it.
    over(0, top + 0.86, 0.84, I.CREAM, K.worn, false);
    for (let i = 0; i < 12; i++) {
      const z = a + 0.9 + ((b - a - 1.8) * i) / 11;
      m.sweep([[0, top + 0.86, z - 0.05, 0.92], [0, top + 0.86, z + 0.05, 0.92]], I.DARK, 12);
    }
    m.sweep([[0, top + 1.5, 4.6, 0.42], [0, top + 3.1, 4.6, 0.42]], I.RUST, 10, K.worn);
    m.sweep([[0, top + 3.35, 4.6, 0.72], [0, top + 3.75, 4.6, 0.12]], I.DARK, 10);
    over(-0.6, CLEAR + 0.66, 0.22, I.RUST);
    over(0.6, CLEAR + 0.66, 0.22, I.OCHRE);
  } else {
    // Two pipes that go up and over in a square loop, to take the heat.
    for (const [px, r, ink, high] of [[-0.5, 0.3, I.CREAM, 3.3], [0.45, 0.26, I.RUST, 2.7]]) {
      const y = top + r + 0.05;
      const [p, q] = [-3.1 - px, 3.3 + px];
      m.sweep([[px, y, a, r], [px, y, p - r * 1.4, r], [px, y + r * 0.45, p - r * 0.4, r], [px, y + r * 1.5, p, r], [px, y + high - r, p, r], [px, y + high, p + r, r], [px, y + high, q - r, r], [px, y + high - r, q, r], [px, y + r * 1.5, q, r], [px, y + r * 0.45, q + r * 0.4, r], [px, y, q + r * 1.4, r], [px, y, b, r]], ink, 10, K.worn);
      for (const z of [a + 1.6, b - 1.6]) flange(m, [px, y, z], r);
      for (const z of [p, q]) flange(m, [px, y + high * 0.5, z], r, true);
    }
    for (const z of [-2.4, 2.4]) m.beam([0, top, z], [0, top + 2.9, z], 0.12, I.STEEL);
    over(0, CLEAR + 0.7, 0.32, I.TEAL);
  }
  // A lamp slung under it over each half of the road.
  for (const z of [-3, 5]) {
    m.box([-0.5, CLEAR - 0.12, z - 0.12], [0.5, CLEAR + 0.02, z + 0.12], I.DARK);
    m.box([-0.44, CLEAR - 0.16, z - 0.08], [0.44, CLEAR - 0.12, z + 0.08], I.LIGHT, K.lit);
  }
}

function stack(m) {
  const { at: [x, z], r, tall } = STACK;
  m.at([x, 0, z]);
  m.sweep([[0, 0, 0, r * 1.18], [0, 1.4, 0, r * 1.18], [0, 1.6, 0, r]], I.CONCRETE, 16, K.worn);
  m.sweep([[0, 1.5, 0, r], [0, tall * 0.5, 0, r * 0.84], [0, tall, 0, r * 0.7]], I.CREAM, 16, K.bands);
  m.sweep([[0, tall - 0.5, 0, r * 0.86], [0, tall + 0.35, 0, r * 0.86]], I.DARK, 16);
  // A ring to stand on at three heights, railed, and the ladder up to them.
  for (const [y, wide] of [[14, 2.6], [27, 2.4], [40.5, 2.2]]) {
    m.sweep([[0, y, 0, wide], [0, y + 0.14, 0, wide]], I.STEEL, 14);
    for (let i = 0; i < 14; i++) {
      const [p, q] = [i, i + 1].map((j) => (j / 14) * Math.PI * 2);
      const on = (s, h) => [Math.cos(s) * wide, y + h, Math.sin(s) * wide];
      m.beam(on(p, 0.1), on(p, 1.15), 0.05, I.STEEL);
      m.beam(on(p, 1.15), on(q, 1.15), 0.06, I.STEEL);
    }
  }
  for (const s of [-0.24, 0.24]) m.beam([s, 2.5, r + 0.3], [s, 40, r * 0.72 + 0.3], 0.06, I.DARK);
  for (let y = 3; y < 40; y += 0.9) m.beam([-0.24, y, r + 0.3 - (y / tall) * r * 0.29], [0.24, y, r + 0.3 - (y / tall) * r * 0.29], 0.04, I.DARK);
  // Two shorter flues beside it.
  for (const [dx, dz, h] of [[3.6, -1.2, 19], [5.2, -0.6, 15]]) {
    m.sweep([[dx, 0, dz, 0.5], [dx, h, dz, 0.46]], I.RUST, 10, K.worn);
    m.sweep([[dx, h - 0.1, dz, 0.62], [dx, h + 0.25, dz, 0.62]], I.DARK, 10);
    m.beam([dx, h * 0.7, dz], [1.2, h * 0.7 + 0.8, 0], 0.1, I.STEEL);
  }
}

function sphere(m) {
  const { at: [x, z], r, up } = SPHERE;
  m.at([x, 0, z]);
  m.ball([0, up, 0], [r, r, r], I.CREAM, 22, K.plates, 14);
  m.sweep([[0, up - 0.12, 0, r + 0.1], [0, up + 0.12, 0, r + 0.1]], I.STEEL, 22);
  for (let i = 0; i < 8; i++) {
    const [a, b] = [i + 0.5, i + 1.5].map((j) => (j * Math.PI) / 4);
    const on = (s, y, w = 0.9) => [Math.cos(s) * r * w, y, Math.sin(s) * r * w];
    m.sweep([[...on(a, 0), 0.2], [...on(a, up - 0.6), 0.2]], I.STEEL, 8, K.worn);
    m.beam(on(a, 0.6), on(b, up - 2.2), 0.06, I.DARK);
    m.beam(on(b, 0.6), on(a, up - 2.2), 0.06, I.DARK);
  }
  // Round the top a rail, and a stair that winds up its side.
  m.sweep([[0, up + r - 0.1, 0, 1.3], [0, up + r + 0.12, 0, 1.3]], I.STEEL, 12);
  m.sweep([[0, up + r, 0, 0.3], [0, up + r + 1.1, 0, 0.3]], I.RUST, 8);
  let last = null;
  for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    const lat = -0.05 + t * 1.42;
    const lon = 0.5 + t * 2.7;
    const on = (w, h = 0) => [Math.cos(lon) * Math.cos(lat) * w, up + Math.sin(lat) * r + h, Math.sin(lon) * Math.cos(lat) * w];
    const [step, rail] = [on(r + 0.42), on(r + 0.75, 1)];
    m.beam(on(r - 0.05), on(r + 0.8), 0.1, I.DARK);
    if (last) m.beam(last, rail, 0.05, I.OCHRE);
    if (i % 2 === 0) m.beam(step, rail, 0.04, I.OCHRE);
    last = rail;
  }
  m.sweep([[0, up - r + 0.1, 0, 0.3], [0, 1.2, 0, 0.3], [0.3, 0.7, 0.3, 0.3], [2.2, 0.6, 5.2, 0.3]], I.RUST, 8, K.worn);
}

function tower(m) {
  const { at: [x, z], legs, r, from, to } = TOWER;
  m.at([x, 0, z]);
  const lean = 0.72;
  const on = (a, b, y) => {
    const s = legs * (1 - (1 - lean) * (y / from));
    return [a * s, y, b * s];
  };
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  corners.forEach(([a, b], i) => {
    const [c, d] = corners[(i + 1) % 4];
    m.beam(on(a, b, 0), on(a, b, from), 0.24, I.STEEL, K.worn);
    for (const [y0, y1] of [[0.4, 5.2], [5.2, 10], [10, 14.6]]) {
      m.beam(on(a, b, y0), on(c, d, y1), 0.07, I.DARK);
      m.beam(on(c, d, y0), on(a, b, y1), 0.07, I.DARK);
      m.beam(on(a, b, y1), on(c, d, y1), 0.1, I.STEEL);
    }
  });
  m.sweep([[0, from - 0.16, 0, r + 0.7], [0, from, 0, r + 0.7]], I.STEEL, 16);
  m.sweep([[0, from, 0, r], [0, to, 0, r]], I.RUST, 18, K.ribbed);
  for (const y of [from + 0.5, (from + to) / 2, to - 0.5]) m.sweep([[0, y - 0.07, 0, r + 0.05], [0, y + 0.07, 0, r + 0.05]], I.DARK, 18);
  m.sweep([[0, to, 0, r + 0.22], [0, to + 1.35, 0, 0.3], [0, to + 1.7, 0, 0.1]], I.DARK, 18);
  for (let i = 0; i < 12; i++) {
    const [a, b] = [i, i + 1].map((j) => (j / 12) * Math.PI * 2);
    const at = (s, h) => [Math.cos(s) * (r + 0.62), from + h, Math.sin(s) * (r + 0.62)];
    m.beam(at(a, 0), at(a, 1), 0.05, I.STEEL);
    m.beam(at(a, 1), at(b, 1), 0.055, I.STEEL);
  }
  m.sweep([[0, from, 0, 0.22], [0, 0, 0, 0.22]], I.RUST, 8, K.worn);
}

/** Somebody: standing, or on a stool. All in a pose of their own. `face` is
 *  drawn only on whoever looks toward the road. */
function person(m, { sits = 0, top, trim = I.DARK, legs, skin = I.SKIN, hair = I.HAIR, style = "short", hat = null, pack = false, bands = false, apron = false, face = false, arms, lean = 0.1 }) {
  const k = K.person;
  const hip = sits || 0.94;
  const y = (h) => hip + h;
  const z = (h) => lean * h;
  for (const s of [-1, 1]) {
    const foot = sits ? [s * 0.15, 0.26, 0.34] : [s * 0.13, 0.05, 0.02];
    m.sweep(sits ? [[s * 0.1, hip, 0, 0.115], [s * 0.15, hip + 0.03, 0.4, 0.09], [s * 0.15, hip - 0.06, 0.45, 0.08], [s * 0.15, 0.4, 0.34, 0.066]] : [[s * 0.09, hip, 0, 0.12], [s * 0.12, hip * 0.55, 0.03, 0.088], [s * 0.13, 0.12, -0.01, 0.07]], legs, 9, k);
    m.sweep([[foot[0], foot[1] + 0.16, foot[2] - 0.04, 0.074], [foot[0], foot[1] + 0.02, foot[2] - 0.03, 0.066, 0.07]], I.DARK, 8, k);
    m.sweep([[foot[0], foot[1], foot[2] - 0.09, 0.058, 0.045], [foot[0], foot[1], foot[2] + 0.06, 0.066, 0.055], [foot[0], foot[1] - 0.01, foot[2] + 0.19, 0.05, 0.034]], I.DARK, 8, k);
  }
  // A jacket: hem, belt line, shoulders, a collar that stands up.
  m.sweep([[0, y(-0.1), -0.01, 0.17, 0.13], [0, y(0.02), z(0.02), 0.158, 0.122], [0, y(0.14), z(0.14), 0.16, 0.124], [0, y(0.34), z(0.34), 0.208, 0.14], [0, y(0.47), z(0.47), 0.2, 0.12], [0, y(0.54), z(0.54), 0.11, 0.088]], top, 14, k);
  m.sweep([[0, y(-0.115), -0.01, 0.176, 0.136], [0, y(-0.06), -0.005, 0.172, 0.133]], trim, 14, k);
  m.sweep([[0, y(0.5), z(0.5), 0.105, 0.095], [0, y(0.6), z(0.6) - 0.012, 0.088, 0.09], [0, y(0.612), z(0.6) - 0.013, 0.07, 0.072]], trim, 10, k);
  if (bands) for (const h of [0.1, 0.27]) m.sweep([[0, y(h), z(h), 0.176 + h * 0.13, 0.135 + h * 0.05], [0, y(h + 0.045), z(h + 0.045), 0.18 + h * 0.13, 0.137 + h * 0.05]], I.WHITE, 14, k);
  if (apron) {
    m.sweep([[0, y(-0.42), 0.09, 0.17, 0.05], [0, y(0.0), 0.075, 0.165, 0.07], [0, y(0.3), z(0.3) + 0.075, 0.12, 0.078]], I.CLOTH, 8, k);
    for (const s of [-1, 1]) m.beam([s * 0.09, y(0.3), z(0.3) + 0.14], [s * 0.07, y(0.55), z(0.55) + 0.05], 0.022, I.CLOTH, k);
  }
  if (pack) {
    m.sweep([[0, y(0.05), z(0.05) - 0.2, 0.13, 0.075], [0, y(0.2), z(0.2) - 0.215, 0.145, 0.09], [0, y(0.46), z(0.46) - 0.19, 0.11, 0.06]], trim, 8, k);
    m.box([-0.08, y(0.14), z(0.14) - 0.32], [0.08, y(0.26), z(0.14) - 0.27], I.RUST, k);
  }
  const neck = [0, y(0.53), z(0.55)];
  m.sweep([[...neck, 0.056], [0, neck[1] + 0.1, neck[2] + 0.02, 0.054]], skin, 8, k);
  const h = [0, neck[1] + 0.185, neck[2] + 0.04];
  const on = (dx, dy, dz, ...r) => [h[0] + dx, h[1] + dy, h[2] + dz, ...r];
  m.sweep([on(0, -0.125, 0.04, 0.032, 0.036), on(0, -0.085, 0.018, 0.068, 0.08), on(0, -0.02, 0.004, 0.086, 0.1), on(0, 0.06, -0.004, 0.086, 0.102), on(0, 0.12, -0.012, 0.045, 0.055)], skin, 14, k);
  for (const s of [-1, 1]) m.ball(on(s * 0.09, -0.02, -0.008), [0.014, 0.03, 0.02], skin, 6, k, 4);
  if (face) {
    m.sweep([on(0, 0.03, 0.095, 0.01), on(0, -0.022, 0.122, 0.016), on(0, -0.034, 0.096, 0.012)], skin, 6, k);
    for (const s of [-1, 1]) {
      m.ball(on(s * 0.034, 0.006, 0.088), [0.017, 0.0095, 0.01], I.WHITE, 8, k, 4);
      m.ball(on(s * 0.032, 0.005, 0.0965), [0.007, 0.0088, 0.005], I.TYRE, 6, k, 4);
      m.beam(on(s * 0.014, 0.027, 0.1), on(s * 0.056, 0.034, 0.082), 0.0085, I.TYRE, k);
    }
    m.beam(on(-0.024, -0.066, 0.09), on(0.026, -0.062, 0.09), 0.006, I.TYRE, k);
    m.sweep([on(-0.03, -0.05, 0.088, 0.008), on(0, -0.045, 0.104, 0.011), on(0.03, -0.05, 0.088, 0.008)], hair, 6, k);
  }
  if (style !== "bald") m.sweep([on(0, -0.07, -0.05, 0.066, 0.05), on(0, -0.02, -0.034, 0.09, 0.082), on(0, 0.05, -0.022, 0.097, 0.1), on(0, 0.115, -0.012, 0.075, 0.094), on(0, 0.142, -0.012, 0.03, 0.04)], hair, 12, k);
  if (style === "crest") for (let i = 0; i < 6; i++) m.sweep([on(0, 0.1 - Math.max(0, i - 2) * 0.035, 0.075 - i * 0.034, 0.012, 0.024), on(0, 0.235 - Math.max(0, i - 2) * 0.042, 0.06 - i * 0.05, 0.002)], trim, 5, k);
  if (style === "bun") {
    m.ball(on(0, 0.12, -0.1), [0.05, 0.048, 0.05], hair, 9, k, 6);
    for (const s of [-1, 1]) m.beam(on(s * 0.07, 0.17, -0.1), on(-s * 0.06, 0.07, -0.1), 0.008, I.OCHRE, k);
  }
  if (hat !== null) {
    m.sweep([on(0, 0.035, -0.004, 0.103, 0.114), on(0, 0.115, -0.012, 0.096, 0.108), on(0, 0.155, -0.012, 0.045, 0.055)], hat, 12, k);
    if (!apron) m.sweep([on(0, 0.04, 0.08, 0.085, 0.012), on(0, 0.03, 0.18, 0.064, 0.01)], hat, 7, k);
  }
  arms.forEach(([elbow, hand], i) => {
    const s = i ? 1 : -1;
    const place = ([a, b, c]) => [s * a, y(b), c];
    const [e, w] = [place(elbow), place(hand)];
    const cuff = e.map((v, j) => v + (w[j] - v) * 0.74);
    m.sweep([[s * 0.15, y(0.47), z(0.47), 0.07], [s * 0.215, y(0.44), z(0.45), 0.078], [...e, 0.062], [...cuff, 0.052]], top, 9, k);
    m.sweep([[...e.map((v, j) => v + (w[j] - v) * 0.68), 0.057], [...cuff, 0.057]], trim, 9, k);
    m.sweep([[...cuff, 0.036], [...w, 0.034]], skin, 7, k);
    m.ball(w, [0.042, 0.046, 0.05], skin, 7, k, 5);
  });
}

function stall(m) {
  const { at: [x, z], half } = STALL;
  const here = (yaw = 0, dx = 0, dz = 0, beat = 0) => m.at([x + dx, 0.15, z + dz], yaw, beat);
  here();
  // The cart: a counter toward the road, a hatch, a slatted roof over it all.
  m.box([-half, 0.12, -0.55], [half, 0.98, 0.0], I.TEAL, K.ribbed);
  m.box([-half - 0.12, 0.98, -0.78], [half + 0.12, 1.06, 0.1], I.WOOD);
  m.box([-half, 0.12, 1.15], [half, 2.35, 1.27], I.DARK, K.ribbed);
  m.box([-half, 0.12, 0.0], [-half + 0.1, 1.3, 1.15], I.TEAL, K.ribbed);
  m.box([half - 0.1, 0.12, 0.0], [half, 1.3, 1.15], I.TEAL, K.ribbed);
  for (const s of [-1, 1]) {
    m.box([s * half - 0.05, 0, -0.6], [s * half + 0.05, 2.62, -0.5], I.STEEL);
    m.sweep([[s * 1.5, 0.28, -0.42, 0.28], [s * 1.5, 0.28, -0.3, 0.28]], I.TYRE, 12);
  }
  // The roof tips to the road, its valance cut in tongues.
  const [f, b] = [[2.5, -1.35], [2.86, 1.45]];
  m.quad([-half - 0.35, f[0], f[1]], [half + 0.35, f[0], f[1]], [half + 0.35, b[0], b[1]], [-half - 0.35, b[0], b[1]], I.DARK, K.ribbed);
  m.quad([-half - 0.35, b[0] + 0.07, b[1]], [half + 0.35, b[0] + 0.07, b[1]], [half + 0.35, f[0] + 0.07, f[1]], [-half - 0.35, f[0] + 0.07, f[1]], I.CLOTH, K.ribbed);
  const n = 11;
  for (let i = 0; i < n; i++) {
    const w = (half * 2 + 0.7) / n;
    const u = -half - 0.35 + w * i;
    m.quad([u, 2.2, f[1] - 0.01], [u + w * 0.94, 2.2, f[1] - 0.01], [u + w * 0.94, f[0] + 0.07, f[1] - 0.01], [u, f[0] + 0.07, f[1] - 0.01], i % 2 ? I.WHITE : I.CLOTH, K.cloth);
    m.quad([u + w * 0.94, 2.2, f[1] + 0.01], [u, 2.2, f[1] + 0.01], [u, f[0] + 0.07, f[1] + 0.01], [u + w * 0.94, f[0] + 0.07, f[1] + 0.01], i % 2 ? I.WHITE : I.CLOTH, K.cloth);
  }
  // The sign's board on top, a tube of light under the roof, lanterns.
  m.box([-1.75, 2.86, -0.62], [1.75, 3.52, -0.5], I.DARK);
  for (const s of [-1.3, 1.3]) m.beam([s, 2.6, -0.56], [s, 2.95, -0.56], 0.07, I.STEEL);
  m.box([-1.6, 2.42, -0.1], [1.6, 2.48, 0.0], I.LIGHT, K.lit);
  for (const s of [-1, 1]) {
    m.beam([s * 2.5, 2.45, -1.2], [s * 2.5, 2.2, -1.2], 0.02, I.DARK);
    m.ball([s * 2.5, 2.0, -1.2], [0.17, 0.22, 0.17], I.LIGHT, 10, K.lit);
    for (const h of [1.79, 2.21]) m.sweep([[s * 2.5, h - 0.03, -1.2, 0.09], [s * 2.5, h + 0.03, -1.2, 0.09]], I.DARK, 8);
  }
  // Two pots on the boil, bowls, bottles, a gas bottle at the end.
  for (const [u, r] of [[-1.35, 0.27], [-0.72, 0.22]]) {
    m.sweep([[u, 1.06, 0.34, r], [u, 1.44, 0.34, r]], I.STEEL, 12);
    m.sweep([[u, 1.4, 0.34, r * 1.08], [u, 1.45, 0.34, r * 1.08]], I.CREAM, 12);
    m.sweep([[u, 1.2, 0.34, r * 1.03], [u, 1.23, 0.34, r * 1.03]], I.DARK, 12);
    for (const s of [-1, 1]) m.beam([u + s * r * 0.9, 1.34, 0.34], [u + s * r * 1.35, 1.34, 0.34], 0.05, I.DARK);
  }
  m.box([-1.75, 0.9, 0.05], [-0.3, 1.07, 0.65], I.DARK);
  for (const u of [-1.5, -0.05, 1.35]) m.sweep([[u, 1.06, -0.52, 0.05], [u, 1.14, -0.52, 0.12], [u, 1.13, -0.52, 0.1]], I.WHITE, 10);
  for (const [u, ink] of [[0.62, I.RED], [0.74, I.OCHRE], [0.86, I.RED], [2.05, I.OCHRE]]) m.sweep([[u, 1.06, -0.22, 0.04], [u, 1.22, -0.22, 0.04], [u, 1.3, -0.22, 0.015]], ink, 7);
  m.sweep([[half + 0.42, 0, 0.5, 0.17], [half + 0.42, 0.75, 0.5, 0.17], [half + 0.42, 0.9, 0.5, 0.06]], I.RED, 10, K.worn);
  // Stools, three of the four taken.
  for (const u of [-1.5, -0.05, 1.35, 2.05]) {
    m.sweep([[u, 0.6, -1.15, 0.17], [u, 0.67, -1.15, 0.17]], I.RED, 10);
    m.beam([u, 0, -1.15], [u, 0.6, -1.15], 0.06, I.STEEL);
    m.sweep([[u, 0, -1.15, 0.17], [u, 0.03, -1.15, 0.17]], I.DARK, 10);
  }
  const eats = [[0.27, 0.27, 0.32], [0.1, 0.42, 0.5]];
  const rests = [[0.3, 0.22, 0.28], [0.16, 0.34, 0.52]];
  here(0.08, -1.5, -1.15, 1);
  person(m, { sits: 0.76, top: I.VEST, trim: I.DARK, legs: I.JEAN, hat: I.OCHRE, bands: true, arms: [rests, eats], lean: 0.42 });
  here(-0.1, -0.05, -1.15, 2);
  person(m, { sits: 0.76, top: I.COAT, trim: I.TYRE, legs: I.DARK, skin: I.SKIN_B, style: "bun", pack: true, arms: [eats, rests], lean: 0.3 });
  here(0.35, 1.35, -1.15, 3);
  person(m, { sits: 0.76, top: I.JEAN, trim: I.CLOTH, legs: I.DARK, hair: I.TYRE, style: "crest", arms: [rests, [[0.34, 0.2, 0.1], [0.3, 0.45, 0.36]]], lean: 0.16 });
  // Whoever cooks, facing them, a ladle over the pot.
  here(Math.PI, -0.3, 0.66, 4);
  person(m, { top: I.WHITE, trim: I.JEAN, legs: I.DARK, hat: I.CLOTH, apron: true, face: true, arms: [[[0.31, 0.2, 0.14], [0.2, 0.17, 0.38]], [[0.33, 0.24, 0.14], [0.42, 0.42, 0.32]]], lean: 0.12 });
  m.beam([0.44, 1.42, 0.34], [0.46, 1.2, 0.3], 0.014, I.STEEL, K.person);
}

/** A saloon's shell from its side view: what is over each point of it. */
function shell(m, body, { tall = 1, hood = false } = {}) {
  const half = (y) => (y < 0.62 ? 0.84 : 0.8);
  const rows = [
    // [x, sill, belt, roof (or null)]
    [-2.2, 0.34, 0.66, null], [-2.05, 0.22, 0.8, null], [-1.25, 0.2, 0.86, null], [-0.72, 0.2, 0.88, 1.3], [0.45, 0.2, 0.88, 1.33], [1.18, 0.2, 0.86, null], [1.95, 0.22, 0.78, null], [2.18, 0.34, 0.6, null],
  ];
  rows.forEach(([x0, s0, b0], i) => {
    if (i + 1 === rows.length) return;
    const [x1, s1, b1] = rows[i + 1];
    for (const s of [-1, 1]) {
      const face = [[x0, s0 * tall, s * half(s0)], [x1, s1 * tall, s * half(s1)], [x1, b1 * tall, s * half(b1)], [x0, b0 * tall, s * half(b0)]];
      m.quad(...(s > 0 ? face : face.reverse()), body, K.worn);
    }
    if (!(hood && i >= 5)) m.quad([x0, b0 * tall, 0.8], [x1, b1 * tall, 0.8], [x1, b1 * tall, -0.8], [x0, b0 * tall, -0.8], body, K.worn);
    m.quad([x0, s0 * tall, -0.84], [x1, s1 * tall, -0.84], [x1, s1 * tall, 0.84], [x0, s0 * tall, 0.84], I.DARK);
  });
  for (const [x, a, b, s] of [[-2.2, 0.34, 0.66, -1], [2.18, 0.34, 0.6, 1]]) m.quad([x, a * tall, s * 0.82], [x, a * tall, -s * 0.82], [x, b * tall, -s * 0.8], [x, b * tall, s * 0.8], body);
  // The house on it: glass all round between thin posts.
  const [w, t] = [0.74, 0.6];
  const foot = [[-1.25, 0.86], [1.18, 0.86]];
  const roof = [[-0.72, 1.3], [0.45, 1.33]];
  const P = ([x, y], z) => [x, y * tall, z];
  for (const s of [-1, 1]) {
    const face = [P(foot[0], s * w), P(foot[1], s * w), P(roof[1], s * t), P(roof[0], s * t)];
    m.quad(...(s > 0 ? face : face.reverse()), I.GLASS);
    for (const [a, b] of [[foot[0], roof[0]], [[-0.1, 0.88], [-0.1, 1.32]], [foot[1], roof[1]]]) m.beam(P(a, s * (w + 0.01)), P(b, s * (t + 0.01)), 0.06, body);
    m.beam(P(roof[0], s * t), P(roof[1], s * t), 0.06, body);
  }
  m.quad(P(foot[0], -w), P(foot[0], w), P(roof[0], t), P(roof[0], -t), I.GLASS);
  m.quad(P(foot[1], w), P(foot[1], -w), P(roof[1], -t), P(roof[1], t), I.GLASS);
  m.quad(P(roof[0], t), P(roof[1], t), P(roof[1], -t), P(roof[0], -t), body, K.worn);
}

function wreck(m) {
  const { at: [x, z] } = WRECK;
  m.at([x, 0.5, z], 0.05);
  shell(m, I.BODY, { hood: true });
  // No wheels: dark arches, a bare hub in each, and blocks under the sills.
  for (const u of [-1.38, 1.4]) {
    for (const s of [-1, 1]) {
      m.sweep([[u, 0.3, s * 0.8, 0.37], [u, 0.3, s * 0.848, 0.37]], I.TYRE, 14);
      m.sweep([[u, 0.28, s * 0.84, 0.05], [u, 0.28, s * 0.9, 0.045]], I.STEEL, 8);
      m.beam([u - 0.2, 0.42, s * 0.852], [u, 0.28, s * 0.86], 0.05, I.STEEL);
      m.box([u * 0.72 - 0.2, -0.35, s * 0.62 - 0.12], [u * 0.72 + 0.2, -0.08, s * 0.62 + 0.12], I.CONCRETE, K.worn);
      m.box([u * 0.72 - 0.17, -0.08, s * 0.6 - 0.12], [u * 0.72 + 0.23, 0.2, s * 0.6 + 0.12], I.CONCRETE, K.worn);
    }
  }
  // The bonnet up on its stay, the engine out on the ground before it.
  m.quad([1.14, 0.9, 0.78], [1.62, 1.72, 0.74], [1.62, 1.72, -0.74], [1.14, 0.9, -0.78], I.BODY, K.worn);
  m.quad([1.1, 0.92, -0.78], [1.58, 1.74, -0.74], [1.58, 1.74, 0.74], [1.1, 0.92, 0.78], I.DARK);
  m.beam([2.0, 0.72, 0.6], [1.56, 1.62, 0.6], 0.03, I.STEEL);
  m.quad([1.18, 0.6, 0.76], [2.1, 0.56, 0.76], [2.1, 0.56, -0.76], [1.18, 0.6, -0.76], I.TYRE);
  // One door off and leant on its side; tyres, a jack, a case of tools.
  m.quad([-0.62, 0.24, 0.853], [0.42, 0.24, 0.853], [0.42, 0.84, 0.815], [-0.62, 0.84, 0.815], I.TYRE);
  m.quad([-1.95, -0.33, 1.2], [-0.95, -0.33, 1.2], [-0.95, 0.5, 0.93], [-1.95, 0.5, 0.93], I.RED, K.worn);
  m.box([0.75, -0.35, 1.1], [1.3, -0.1, 1.38], I.RED);
  for (const [u, h, w] of [[2.72, 0, 0.1], [2.76, 1, 0.05]]) m.sweep([[u, -0.35 + h * 0.21, w, 0.32], [u, -0.15 + h * 0.21, w, 0.32]], I.TYRE, 12);
  // Somebody down by the open side, at work on it.
  m.at([x + 0.1, 0.15, z + 1.32], Math.PI - 0.2, 5);
  person(m, { sits: 0.42, top: I.VEST, legs: I.JEAN, bands: true, hat: I.WHITE, arms: [[[0.26, 0.2, 0.26], [0.12, 0.2, 0.52]], [[0.28, 0.24, 0.24], [0.1, 0.34, 0.5]]], lean: 0.36 });
}

function scrap(m) {
  const { at: [x, z] } = SCRAP;
  // Three saloons pressed flat and stacked, none square to another.
  for (const [i, ink, yaw, dx] of [[0, I.CRUSH_A, 0.06, 0], [1, I.CRUSH_B, Math.PI - 0.09, 0.15], [2, I.CRUSH_C, 0.13, -0.12]]) {
    m.at([x - 1.05 + dx, 0.15 + i * 0.62, z], yaw);
    shell(m, ink, { tall: 0.56 });
    for (const u of [-1.38, 1.4]) for (const s of [-1, 1]) m.sweep([[u, 0.17, s * 0.8, 0.27, 0.15], [u, 0.17, s * 0.88, 0.27, 0.15]], I.TYRE, 12);
  }
  // A heap beside them: sheet, pipe and girder thrown every way.
  m.at([x + 2.35, 0.15, z]);
  m.sweep([[0, -0.1, 0, 1.2, 1.1], [0.05, 0.32, 0, 1.05, 0.95], [-0.05, 0.7, 0.05, 0.62, 0.56], [0, 0.95, 0, 0.15]], I.RUST, 9, K.worn);
  let seed = 7;
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const inks = [I.RUST, I.STEEL, I.CREAM, I.RUST, I.TEAL, I.OCHRE];
  for (let i = 0; i < 46; i++) {
    const a = roll() * Math.PI * 2;
    const h = roll();
    const r = 1.15 * (1 - h * 0.75);
    const c = [Math.cos(a) * r, 0.12 + h * 1.15, Math.sin(a) * r * 0.9];
    const way = [roll() - 0.5, roll() * 0.7, roll() - 0.5].map((v) => v * (0.7 + roll()));
    const ends = [c.map((v, j) => v - way[j] * 0.7), c.map((v, j) => v + way[j] * 0.7)];
    if (i % 3) m.beam(...ends, 0.05 + roll() * 0.07, inks[i % 6]);
    else m.sweep([[...ends[0], 0.24, 0.03], [...ends[1], 0.2, 0.03]], inks[i % 6], 6, K.worn);
  }
  m.sweep([[0.5, 0.9, 0.72, 0.3], [0.62, 1.0, 0.9, 0.3]], I.TYRE, 12);
}

function run(m) {
  const { x: [a, b], z } = RUN;
  m.at([0, 0, z]);
  for (const [y, r, ink, dz] of [[2.75, 0.24, I.RUST, 0], [3.3, 0.18, I.CREAM, 0.06], [3.74, 0.12, I.OCHRE, -0.02]]) {
    // (One of them steps up and over on its way.)
    const up = y === 3.3 && b > 368 ? 0.95 : 0;
    m.sweep([[a, 0.2, dz, r], [a, y - r, dz, r], [a + r, y, dz, r], ...(up ? [[362, y, dz, r], [362.2, y + 0.2, dz, r], [362.2, y + up - 0.2, dz, r], [362.4, y + up, dz, r], [366.6, y + up, dz, r], [366.8, y + up - 0.2, dz, r], [366.8, y + 0.2, dz, r], [367, y, dz, r]] : []), [b - r, y, dz, r], [b, y - r, dz, r], [b, 0.2, dz, r]], ink, 8, K.worn);
  }
  for (let x = a + 3; x < b; x += 5.6) {
    m.box([x - 0.08, 0, -0.3], [x + 0.08, 3.95, -0.14], I.STEEL, K.worn);
    for (const y of [2.42, 3.06, 3.56]) m.box([x - 0.07, y, -0.3], [x + 0.07, y + 0.08, 0.32], I.STEEL);
  }
  for (const x of [352.4, 371.2].filter((q) => q < b - 1)) {
    m.sweep([[x, 2.75, 0, 0.34], [x + 0.34, 2.75, 0, 0.34]], I.DARK, 10);
    m.beam([x + 0.17, 2.75, 0], [x + 0.17, 2.75, 0.62], 0.06, I.DARK);
    m.at([x + 0.17, 0, z + 0.62], Math.PI / 2);
    wheel(m, [0, 2.75, 0], 0.27);
    m.at([0, 0, z]);
  }
}

/** The yard guard's hut, its window to the street: whoever is on tonight is
 *  a dark shape against the lit wall behind them. */
function hut(m) {
  const { at: [x, z], half: [w, d] } = HUT;
  m.at([x, 0.15, z], 0, 6);
  m.box([-w, 0, -d], [w, 0.12, d], I.CONCRETE, K.worn);
  m.box([-w, 0.12, -d], [w, 1.05, -d + 0.08], I.TEAL, K.worn);
  m.box([-w, 0.8, -d - 0.03], [w, 0.98, -d], I.OCHRE, K.hazard);
  for (const s of [-1, 1]) {
    m.box([s * w - 0.05, 0.12, -d], [s * w + 0.05, 2.45, -d + 0.1], I.TEAL);
    m.box([s * w - 0.05, 0.12, -d + 0.1], [s * w + 0.05, 1.05, d], I.TEAL, K.worn);
    m.box([s * w - 0.05, 0.12, d - 0.1], [s * w + 0.05, 2.45, d], I.TEAL);
  }
  m.box([0.52, 1.05, -d], [0.6, 2.45, -d + 0.08], I.TEAL);
  m.box([-w, 0.12, d - 0.08], [w, 2.45, d], I.TEAL, K.worn);
  m.quad([w - 0.06, 1.0, d - 0.1], [-w + 0.06, 1.0, d - 0.1], [-w + 0.06, 2.4, d - 0.1], [w - 0.06, 2.4, d - 0.1], I.LIGHT, K.lit);
  m.box([-w - 0.3, 2.45, -d - 0.4], [w + 0.3, 2.62, d + 0.2], I.DARK, K.worn);
  m.box([0.9, 2.62, -0.2], [1.4, 2.95, 0.3], I.STEEL);
  // On the wall in there: a board of keys, a sheet.
  m.box([-1.2, 1.5, d - 0.14], [-0.85, 2.05, d - 0.11], I.RUST);
  m.box([0.85, 1.6, d - 0.14], [1.15, 2.0, d - 0.11], I.DARK);
  m.box([-w + 0.1, 0.98, -d + 0.08], [w - 0.1, 1.05, -d + 0.45], I.WOOD);
  m.at([x - 0.35, 0.27, z + 0.12], Math.PI + 0.35, 6);
  person(m, { top: I.COAT, trim: I.DARK, legs: I.DARK, hat: I.DARK, arms: [[[0.3, 0.22, 0.12], [0.2, 0.1, 0.34]], [[0.3, 0.22, 0.12], [0.16, 0.2, 0.36]]], lean: 0.16 });
}

/** The substation's cabinets, a lamp on an arm over them (works.js lights
 *  their faces): what the fence's pickets are dark against. */
function cabinets(m) {
  const { at: [x, z], half: [w, d] } = CABINETS;
  m.at([x, 0.15, z]);
  m.box([-w - 0.1, 0, -d - 0.1], [w + 0.1, 0.16, d + 0.1], I.CONCRETE, K.worn);
  const wide = (2 * w) / 4;
  [2.3, 2.3, 1.95, 2.3].forEach((tall, i) => {
    const u = -w + i * wide;
    m.box([u + 0.02, 0.16, -d], [u + wide - 0.02, tall, d], i === 2 ? I.TEAL : I.CREAM, K.worn);
    m.box([u + 0.14, 0.34, -d - 0.02], [u + wide - 0.14, 0.62, -d], I.DARK, K.ribbed);
    m.box([u + wide - 0.3, 1.05, -d - 0.05], [u + wide - 0.24, 1.4, -d], I.DARK);
    m.box([u + 0.3, tall - 0.62, -d - 0.02], [u + 0.72, tall - 0.3, -d], i % 2 ? I.OCHRE : I.RED, i % 2 ? K.hazard : 0);
  });
  m.beam([0, 0.16, d + 0.12], [0, 3.35, d + 0.12], 0.08, I.STEEL);
  m.beam([0, 3.35, d + 0.12], [0, 3.35, -d - 0.75], 0.07, I.STEEL);
  m.box([-0.34, 3.22, -d - 1.0], [0.34, 3.36, -d - 0.6], I.DARK);
  m.box([-0.28, 3.17, -d - 0.96], [0.28, 3.22, -d - 0.64], I.LIGHT, K.lit);
}

export function worksModel() {
  const m = kit();
  for (const b of BRIDGES) bridge(m, b);
  stack(m);
  sphere(m);
  tower(m);
  stall(m);
  wreck(m);
  scrap(m);
  run(m);
  hut(m);
  cabinets(m);
  return m.done();
}
