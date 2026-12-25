// src/world/trauma.js: the Trauma Team flyer, as Edgerunners season 1 draws
// it drifting past the hanging train.
//
// A hunched white shell over a beige flank, a slate band between them; a
// barrel of a door on each side with the name and the mark on it, two
// portholes over it; a low white cockpit slung off the front under an amber
// lamp; four teal pods hanging at the corners, each with an orange shield
// and a dark nozzle; a gun on an arm each side of the nose. It rides on four
// ragged cyan jets.
//
// Its outline is measured in metres, x along it (the nose at +4.7), y up
// from the middle of the door, z across. One mesh for the craft and one for
// its jets, two programs, and one small picture for the lettering.
//
// It keeps the train's time (ncart.js): on every other crossing it comes
// down the avenue, turns side on in front of the train, drifts along it the
// same way, then climbs over the girder and leaves up the canyon.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { TRAIN_ROUND, trainClock } from "./ncart.js";

const SCALE = 1.12;

// What a face is painted as (aKind), and its two pots: in the light, and
// turned from it (linear colour).
const PAINT = {
  WHITE: [[0.94, 0.93, 0.8], [0.09, 0.094, 0.14]],
  SLATE: [[0.078, 0.082, 0.122], [0.043, 0.046, 0.07]],
  BEIGE: [[0.5, 0.46, 0.32], [0.085, 0.08, 0.085]],
  TEAL: [[0.03, 0.4, 0.33], [0.006, 0.035, 0.05]],
  DEEP: [[0.008, 0.05, 0.065], [0.003, 0.012, 0.022]],
  NAVY: [[0.006, 0.0065, 0.018], [0.003, 0.0032, 0.009]],
  ORANGE: [[0.85, 0.27, 0.045], [0.11, 0.03, 0.012]],
  RUST: [[0.11, 0.03, 0.012], [0.07, 0.02, 0.01]],
  GREY: [[0.11, 0.105, 0.1], [0.03, 0.03, 0.036]],
  STEEL: [[0.4, 0.41, 0.37], [0.09, 0.095, 0.1]],
  GLASS: [[0.04, 0.043, 0.045], [0.02, 0.022, 0.03]],
  SILL: [[0.46, 0.45, 0.3], [0.2, 0.2, 0.15]],
  YELLOW: [[0.85, 0.6, 0.02], [0.4, 0.26, 0.01]],
  LAMP: [[1.5, 0.52, 0.03], [1.5, 0.52, 0.03]],
  PALE: [[1.2, 1.25, 1.2], [1.2, 1.25, 1.2]],
  HOT: [[0.5, 2.1, 2.6], [0.5, 2.1, 2.6]],
  DECAL: [[0.55, 0.018, 0.018], [0.4, 0.012, 0.014]],
};
const KINDS = Object.keys(PAINT);
const K = Object.fromEntries(KINDS.map((name, i) => [name, i]));
const NONE = 99; // an edge with no line on it

/** Faces with their own ink: every triangle is a face's middle and one of
 *  its edges, and carries how far it is from that edge in metres. */
export function sheet() {
  const position = [];
  const normal = [];
  const kind = [];
  const at = [];
  const ink = [];
  const n = new THREE.Vector3();
  return {
    /** Corners counter-clockwise seen from outside. `lines`: true, false,
     *  or one flag an edge (edge i runs from corner i to the next). */
    face(points, k, lines = true, uv = null) {
      const c = [0, 0, 0];
      n.set(0, 0, 0);
      points.forEach((p, i) => {
        const q = points[(i + 1) % points.length];
        n.x += (p[1] - q[1]) * (p[2] + q[2]);
        n.y += (p[2] - q[2]) * (p[0] + q[0]);
        n.z += (p[0] - q[0]) * (p[1] + q[1]);
        for (let j = 0; j < 3; j++) c[j] += p[j] / points.length;
      });
      n.normalize();
      const mid = uv ? uv.reduce((s, u) => [s[0] + u[0] / uv.length, s[1] + u[1] / uv.length], [0, 0]) : [c[0], c[1]];
      points.forEach((p, i) => {
        const q = points[(i + 1) % points.length];
        const edge = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
        if (edge < 1e-5) return;
        const drawn = Array.isArray(lines) ? lines[i] : lines;
        const u = [(q[0] - p[0]) / edge, (q[1] - p[1]) / edge, (q[2] - p[2]) / edge];
        const w = [c[0] - p[0], c[1] - p[1], c[2] - p[2]];
        const along = u[0] * w[0] + u[1] * w[1] + u[2] * w[2];
        const off = Math.sqrt(Math.max(w[0] ** 2 + w[1] ** 2 + w[2] ** 2 - along ** 2, 0));
        [[p, 0, uv?.[i]], [q, 0, uv?.[(i + 1) % points.length]], [c, off, mid]].forEach(([v, d, t]) => {
          position.push(...v);
          normal.push(n.x, n.y, n.z);
          kind.push(k);
          at.push(...(t ?? [v[0], v[1]]));
          ink.push(drawn ? d : NONE);
        });
      });
    },
    done() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
      g.setAttribute("aKind", new THREE.Float32BufferAttribute(kind, 1));
      g.setAttribute("aAt", new THREE.Float32BufferAttribute(at, 2));
      g.setAttribute("aInk", new THREE.Float32BufferAttribute(ink, 1));
      g.computeBoundingSphere();
      return g;
    },
  };
}

const mix = (a, b, t) => a + (b - a) * t;

/** A shell drawn as ribs: each rib is its x and its half section from the
 *  crown down, [y, z] pairs. `skin(i, j)` says what the strip between ribs
 *  i and i + 1, under point j, is painted, or null for a hole. */
function shell(m, ribs, skin) {
  for (const s of [1, -1]) {
    for (let i = 0; i + 1 < ribs.length; i++) {
      const [xa, ...a] = ribs[i];
      const [xb, ...b] = ribs[i + 1];
      for (let j = 0; j + 1 < a.length; j++) {
        const painted = skin(i, j);
        if (!painted) continue;
        const [k, lines] = painted;
        const c = [[xa, a[j + 1][0], a[j + 1][1] * s], [xb, b[j + 1][0], b[j + 1][1] * s], [xb, b[j][0], b[j][1] * s], [xa, a[j][0], a[j][1] * s]];
        const l = lines ?? [false, false, false, false];
        // Edges in the order below, front, above, behind.
        if (s > 0) m.face(c, k, l);
        else m.face([c[1], c[0], c[3], c[2]], k, [l[0], l[3], l[2], l[1]]);
      }
    }
  }
}

/** Where a shell's side stands (z) at x and y, between section points j and
 *  j + 1. */
function sideOf(ribs, x, y, j) {
  let i = 0;
  while (i < ribs.length - 2 && ribs[i + 1][0] < x) i++;
  const t = (x - ribs[i][0]) / (ribs[i + 1][0] - ribs[i][0]);
  const [ya, za] = [0, 1].map((c) => mix(ribs[i][j + 1][c], ribs[i + 1][j + 1][c], t));
  const [yb, zb] = [0, 1].map((c) => mix(ribs[i][j + 2][c], ribs[i + 1][j + 2][c], t));
  return mix(za, zb, (y - ya) / (yb - ya || 1));
}

// The hull's ribs: crown, roof's edge, top of the slate band, its foot (the
// belt), foot of the beige, the tuck under it, the keel.
const HULL = [
  [-4.2, [0.8, 0], [0.78, 0.6], [0.74, 0.88], [0.68, 0.98], [0.2, 0.98], [-0.45, 0.7], [-0.45, 0]],
  [-3.6, [1.26, 0], [1.2, 0.76], [1.05, 1.1], [1.0, 1.18], [0.52, 1.22], [-0.95, 0.88], [-0.95, 0]],
  [-2.9, [1.57, 0], [1.5, 0.84], [1.31, 1.17], [1.12, 1.27], [0.7, 1.31], [-1.3, 1.0], [-1.3, 0]],
  [-1.8, [1.88, 0], [1.8, 0.86], [1.4, 1.23], [1.14, 1.33], [0.71, 1.37], [-1.35, 1.0], [-1.35, 0]],
  [0.4, [1.9, 0], [1.82, 0.84], [1.38, 1.22], [1.15, 1.33], [0.66, 1.37], [-1.3, 1.0], [-1.3, 0]],
  [1.4, [1.84, 0], [1.76, 0.8], [1.28, 1.12], [1.09, 1.26], [0.34, 1.32], [-1.2, 0.95], [-1.2, 0]],
  [2.0, [1.72, 0], [1.64, 0.7], [1.02, 0.94], [0.88, 1.04], [0.3, 1.2], [-1.1, 0.9], [-1.1, 0]],
  [2.54, [1.56, 0], [1.5, 0.56], [1.34, 0.62], [1.2, 0.62], [0.3, 0.8], [-0.9, 0.8], [-0.9, 0]],
];

// The cockpit's: crown, the roof's edge, the sill, the chin, its foot.
const CAB = [
  [1.95, [1.32, 0], [1.28, 0.52], [0.92, 0.93], [0.76, 0.96], [-0.5, 0.92]],
  [3.05, [1.42, 0], [1.36, 0.5], [0.56, 0.93], [0.4, 0.94], [-0.53, 0.86]],
  [3.9, [1.11, 0], [1.06, 0.47], [0.32, 0.84], [0.12, 0.8], [-0.47, 0.72]],
  [4.72, [0.58, 0], [0.55, 0.4], [0.42, 0.52], [0.28, 0.5], [0.27, 0.42]],
];

/** Both sides of a flat thing: `pts` are [x, y], `z` a number or a function
 *  of them. */
function plate(m, pts, z, k, lines = true) {
  const at = typeof z === "function" ? z : () => z;
  for (const s of [1, -1]) {
    const c = pts.map(([x, y]) => [x, y, at(x, y) * s]);
    if (s > 0) m.face(c, k, lines);
    else m.face(c.reverse(), k, lines);
  }
}

/** An outline ([x, y], counter-clockwise) drawn through several depths:
 *  `levels` are [z, how large]; `skin(level, edge)` paints its rims. The
 *  outermost level is closed with `cap`. */
function block(m, pts, levels, skin, cap) {
  const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const ring = levels.map(([z, grow]) => pts.map(([x, y]) => [mx + (x - mx) * grow, my + (y - my) * grow, z]));
  for (const s of [1, -1]) {
    const put = (c, k, l) => {
      const v = c.map(([x, y, z]) => [x, y, z * s]);
      if (s > 0) m.face(v, k, l);
      else m.face(v.reverse(), k, l);
    };
    for (let i = 0; i + 1 < ring.length; i++) {
      for (let j = 0; j < pts.length; j++) {
        const q = (j + 1) % pts.length;
        put([ring[i][j], ring[i][q], ring[i + 1][q], ring[i + 1][j]], skin(i, j), true);
      }
    }
    if (cap !== undefined) put(ring.at(-1), cap, true);
  }
}

/** A short drum across the craft, both sides of it. */
function drum(m, x, y, r, z0, z1, k, cap, n = 12) {
  const ring = Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * r, y + Math.sin((i / n) * Math.PI * 2) * r]);
  for (const s of [1, -1]) {
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % n];
      const c = [[...p, z0 * s], [...q, z0 * s], [...q, z1 * s], [...p, z1 * s]];
      m.face(s > 0 ? c : c.reverse(), k, s > 0 ? [true, false, true, false] : [true, false, true, false]);
    });
    const c = ring.map((p) => [...p, z1 * s]);
    m.face(s > 0 ? c : c.reverse(), cap);
  }
}

export function boxAt(m, x0, y0, z0, x1, y1, z1, k, lines = true) {
  const f = (...c) => m.face(c, k, lines);
  f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
  f([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
  f([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
  f([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
  f([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
  f([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
}

// Where each picture sits on the lettering's sheet, [u0, v0, u1, v1].
const NAME = [0, 0.5, 1, 1];
const MARK = [0.125, 0, 0.375, 0.5];

/** A picture laid on a face: `o` its lower left corner, `r` and `u` its
 *  whole width and height as vectors. */
function decal(m, o, r, u, [u0, v0, u1, v1]) {
  const p = (a, b) => o.map((c, i) => c + r[i] * a + u[i] * b);
  m.face([p(0, 0), p(1, 0), p(1, 1), p(0, 1)], K.DECAL, false, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
}

export const NOZZLES = [
  [1.42, -1.96, 1.62],
  [1.42, -1.96, -1.62],
  [-3.36, -1.94, 1.62],
  [-3.36, -1.94, -1.62],
];

function craftModel() {
  const m = sheet();
  const N = false;
  // The hull. The tail's first section is all teal; the lines run where the
  // paint changes and round the tail, not at every rib.
  shell(m, HULL, (i, j) => {
    const tail = i === 0;
    const seam = [N, tail, N, tail];
    if (j < 2) return [tail ? K.TEAL : K.WHITE, seam];
    if (j === 2) return [tail ? K.TEAL : K.SLATE, [true, tail, N, tail]];
    if (j === 3) return [tail ? K.TEAL : K.BEIGE, [true, tail, true, tail]];
    return [K.NAVY, [N, N, N, N]];
  });
  const cap = (rib, k, back) => {
    const [x, ...s] = rib;
    const loop = [...s.slice(1, -1).map(([y, z]) => [x, y, z]), ...s.slice(1, -1).reverse().map(([y, z]) => [x, y, -z])];
    m.face(back ? loop.reverse() : loop, k);
  };
  cap(HULL[0], K.DEEP, true);
  cap(HULL.at(-1), K.NAVY, false);
  // The tail's orange edge, and its lamp.
  plate(m, [[-4.24, 0.12], [-4.12, 0.12], [-4.1, 0.78], [-4.22, 0.7]], (x, y) => sideOf(HULL, Math.max(x, -4.2), Math.min(y, 0.68), 3) + 0.03, K.ORANGE);
  boxAt(m, -4.26, 0.3, -0.62, -4.2, 0.46, 0.62, K.LAMP);

  // The door's side of the craft: a barrel, bulging past the hull and
  // turning under at its foot.
  const barrel = [
    [0.71, -2.2, 0.38, 1.4],
    [0.42, -2.55, 0.62, 1.53],
    [-0.2, -2.48, 0.68, 1.56],
    [-0.56, -2.45, 0.45, 1.56],
    [-1.15, -2.42, 0.36, 1.5],
    [-1.4, -2.34, 0.34, 1.34],
    [-1.57, -2.12, 0.3, 1.02],
  ];
  for (const s of [1, -1]) {
    const put = (c, k, l) => (s > 0 ? m.face(c, k, l) : m.face(c.map(([x, y, z]) => [x, y, -z]).reverse(), k, [l[2], l[1], l[0], l[3]]));
    for (let i = 0; i + 1 < barrel.length; i++) {
      const [ya, a0, a1, za] = barrel[i];
      const [yb, b0, b1, zb] = barrel[i + 1];
      const k = i < 4 ? K.WHITE : i === 4 ? K.SLATE : K.RUST;
      put([[b0, yb, zb], [b1, yb, zb], [a1, ya, za], [a0, ya, za]], k, [i === 5, true, i === 0, true]);
      put([[b1, yb, zb], [b1 + 0.16, yb, 0.95], [a1 + 0.16, ya, 0.95], [a1, ya, za]], i < 1 ? K.BEIGE : K.NAVY, [N, N, N, N]);
      put([[b0 - 0.12, yb, 0.95], [b0, yb, zb], [a0, ya, za], [a0 - 0.12, ya, 0.95]], K.NAVY, [N, N, N, N]);
    }
  }
  const skin = (x, y) => {
    let i = 0;
    while (i < barrel.length - 2 && barrel[i + 1][0] > y) i++;
    return mix(barrel[i][3], barrel[i + 1][3], (y - barrel[i][0]) / (barrel[i + 1][0] - barrel[i][0]));
  };
  // The door itself, its skirt, two teal tabs over it, four slots.
  plate(m, [[-2.28, -0.78], [0.02, -0.78], [0.05, 0.15], [-2.25, 0.15]], (x, y) => skin(x, y) + 0.05, K.WHITE);
  plate(m, [[-2.32, -1.15], [0.06, -1.15], [0.06, -0.79], [-2.32, -0.79]], (x, y) => skin(x, y) + 0.045, K.WHITE);
  plate(m, [[-2.24, 0.15], [-1.42, 0.15], [-1.52, 0.23], [-2.2, 0.23]], (x, y) => skin(x, y) + 0.05, K.TEAL);
  plate(m, [[-0.7, 0.15], [0.05, 0.15], [0.02, 0.24], [-0.58, 0.24]], (x, y) => skin(x, y) + 0.05, K.TEAL);
  for (const [x, y] of [[-2.12, 0.02], [-1.02, 0.02], [-2.12, -0.6], [-1.02, -0.6]]) {
    plate(m, [[x, y - 0.035], [x + 0.17, y - 0.035], [x + 0.17, y + 0.035], [x, y + 0.035]], (a, b) => skin(a, b) + 0.06, K.WHITE);
  }
  for (const x of [-2.36, 0.08]) plate(m, [[x - 0.035, -1.38], [x + 0.035, -1.38], [x + 0.035, -0.78], [x - 0.035, -0.78]], (a, b) => skin(a, b) + 0.05, K.NAVY);
  // The name reads left to right on both sides, the mark always after it.
  decal(m, [-2.13, -0.44, 1.625], [1.42, 0, 0], [0, 0.36, 0], NAME);
  decal(m, [-0.62, -0.6, 1.625], [0.56, 0, 0], [0, 0.56, 0], MARK);
  decal(m, [-0.12, -0.44, -1.625], [-1.42, 0, 0], [0, 0.36, 0], NAME);
  decal(m, [-1.62, -0.6, -1.625], [-0.56, 0, 0], [0, 0.56, 0], MARK);

  // Portholes, the side window with its yellow strut, the shell's lamps.
  for (const x of [-1.61, -0.27]) {
    drum(m, x, 0.74, 0.245, 1.3, 1.6, K.STEEL, K.WHITE, 14);
    drum(m, x + 0.012, 0.74, 0.185, 1.6, 1.606, K.NAVY, K.NAVY, 14);
    plate(m, [[x + 0.03, 0.76], [x + 0.17, 0.74], [x + 0.16, 0.81], [x + 0.03, 0.84]], 1.612, K.GREY, false);
  }
  plate(m, [[1.05, 0.43], [1.27, 0.42], [1.48, 0.66], [1.46, 1.0], [1.34, 1.1], [0.72, 1.1], [0.56, 0.98]], (x, y) => 1.42 - 0.12 * Math.max(y - 0.4, 0), K.GLASS);
  plate(m, [[0.64, 0.98], [1.34, 0.96], [1.32, 1.05], [0.72, 1.05]], (x, y) => 1.43 - 0.12 * (y - 0.4), K.STEEL, false);
  plate(m, [[1.2, 0.5], [1.26, 0.5], [1.26, 0.78], [1.34, 1.04], [1.28, 1.04], [1.2, 0.8]], (x, y) => 1.44 - 0.12 * (y - 0.4), K.YELLOW);
  const pill = (x, y, k) => plate(m, [[x - 0.17, y - 0.04], [x - 0.12, y - 0.075], [x + 0.12, y - 0.075], [x + 0.17, y - 0.04], [x + 0.17, y + 0.04], [x + 0.12, y + 0.075], [x - 0.12, y + 0.075], [x - 0.17, y + 0.04]], (a, b) => sideOf(HULL, a, b, 1) + 0.05, k);
  pill(-1.55, 1.44, K.LAMP);
  pill(0.1, 1.42, K.PALE);
  // The amber lamp across the shell's brow.
  const brow = (x, w, up) => [x, mix(1.77, 1.56, (x - 1.72) / 0.82) + up, w];
  m.face([brow(1.72, 0.6, 0.05), brow(2.48, 0.5, 0.05), brow(2.48, -0.5, 0.05), brow(1.72, -0.6, 0.05)], K.ORANGE);
  m.face([brow(1.84, 0.44, 0.07), brow(2.4, 0.38, 0.07), brow(2.4, -0.38, 0.07), brow(1.84, -0.44, 0.07)], K.LAMP, false);
  m.face([[2.56, 1.3, 0.5], [2.56, 1.3, -0.5], [2.56, 1.52, -0.5], [2.56, 1.52, 0.5]], K.LAMP);
  // The mark on the roof, to be read from the towers, and on its shoulders.
  decal(m, [-1.75, 1.905, 0.62], [1.24, 0, 0], [0, 0.0, -1.24], MARK);
  for (const s of [1, -1]) {
    const lo = (x) => [x, 1.62, s * (sideOf(HULL, x, 1.62, 1) + 0.03)];
    const hi = (x) => [x, 1.77, s * (sideOf(HULL, x, 1.77, 1) + 0.03)];
    const a = lo(s > 0 ? 0.72 : 1.22);
    const b = lo(s > 0 ? 1.22 : 0.72);
    const c = hi(s > 0 ? 0.72 : 1.22);
    decal(m, a, b.map((v, i) => v - a[i]), c.map((v, i) => (v - a[i]) * 1.6), MARK);
  }
  // Aerials.
  for (const [x, z] of [[-1.0, 1.2], [-0.35, -1.2]]) {
    for (const [dx, dz] of [[0.022, 0], [0, 0.022]]) {
      const c = [[x - dx, 1.32, z - dz], [x + dx, 1.32, z + dz], [x - 0.8 + dx, 2.12, z + dz], [x - 0.8 - dx, 2.12, z - dz]];
      m.face(c, K.GREY, false);
      m.face([...c].reverse(), K.GREY, false);
    }
  }

  // Its belly, which is what a driver sees of it going over: a pale plate
  // with the mark on it between two long lamps.
  boxAt(m, -2.1, -1.42, -0.86, 1.5, -1.3, 0.86, K.WHITE);
  decal(m, [-1.05, -1.435, -0.7], [1.4, 0, 0], [0, 0, 1.4], MARK);
  for (const z of [-0.62, 0.62]) boxAt(m, 0.62, -1.46, z - 0.09, 1.36, -1.42, z + 0.09, K.PALE);
  for (const x of [-1.9, -1.5]) boxAt(m, x, -1.45, -0.6, x + 0.16, -1.42, 0.6, K.GREY);

  // The cockpit, its two panes over the top and a leaf of glass each side.
  shell(m, CAB, (i, j) => {
    const nose = i === 2;
    if (j === 0) return [K.WHITE, [N, nose, N, N]];
    if (j === 1) return [K.WHITE, [true, nose, N, N]];
    if (j === 2) return [K.SLATE, [N, nose, true, N]];
    return nose ? [K.SLATE, [true, true, N, N]] : [K.WHITE, [true, i === 1, N, N]];
  });
  m.face([[4.72, 0.28, 0.5], [4.72, 0.28, -0.5], [4.72, 0.42, -0.52], [4.72, 0.55, -0.4], [4.72, 0.55, 0.4], [4.72, 0.42, 0.52]], K.WHITE);
  const top = (x) => (x < 3.9 ? mix(1.42, 1.11, (x - 3.05) / 0.85) : mix(1.11, 0.58, (x - 3.9) / 0.82)) + 0.015;
  const pane = (x0, x1, w0, w1) => {
    m.face([[x0, top(x0), w0], [x1, top(x1), w1], [x1, top(x1), -w1], [x0, top(x0), -w0]], K.GLASS);
    const x = mix(x0, x1, 0.3);
    const w = mix(w0, w1, 0.3);
    m.face([[x0, top(x0) + 0.01, w0], [x, top(x) + 0.01, w], [x, top(x) + 0.01, -w * 0.5], [x0, top(x0) + 0.01, -w0 * 0.2]], K.SILL, false);
  };
  pane(3.02, 3.86, 0.43, 0.41);
  pane(3.94, 4.42, 0.39, 0.36);
  const leaf = (x, y) => sideOf(CAB, x, y, 1) + 0.03;
  plate(m, [[2.4, 0.95], [2.72, 0.74], [2.98, 0.64], [3.5, 0.52], [3.66, 0.56], [3.22, 0.82], [2.52, 1.05]], leaf, K.GLASS);
  plate(m, [[3.06, 0.68], [3.46, 0.56], [3.58, 0.58], [3.2, 0.79]], (x, y) => leaf(x, y) + 0.015, K.SILL, false);
  decal(m, [4.47, top(4.47) + 0.02, -0.16], [0, 0, 0.32], [0.17, top(4.64) - top(4.47), 0], MARK);
  // Under the nose: the ribbed intake.
  for (let i = 0; i < 7; i++) boxAt(m, 3.88, -0.46 + i * 0.1, -0.46, 4.6 - 0.02 * (i % 2), -0.4 + i * 0.1, 0.46, K.GREY);
  boxAt(m, 3.85, -0.62, -0.4, 4.52, 0.26, 0.4, K.NAVY, false);
  boxAt(m, 1.6, -1.05, -0.86, 3.9, -0.5, 0.86, K.NAVY);

  // The beige arch over each front pod, and the dark fairing in it.
  const outer = [[1.4, 0.05], [1.52, 0.46], [2.05, 0.49], [3.24, 0.26], [3.46, -0.19], [3.42, -0.36], [3.08, -0.54]];
  const inner = [[1.5, -0.1], [1.62, 0.3], [2.03, 0.37], [2.98, 0.12], [3.02, -0.1], [2.98, -0.36], [2.9, -0.5]];
  for (let i = 0; i + 1 < outer.length; i++) {
    plate(m, [inner[i], inner[i + 1], outer[i + 1], outer[i]].reverse(), 1.44, K.BEIGE, [true, N, true, N]);
    for (const s of [1, -1]) {
      const c = [[...outer[i], 1.44 * s], [...outer[i + 1], 1.44 * s], [...outer[i + 1], 0.85 * s], [...outer[i], 0.85 * s]];
      m.face(s > 0 ? c : c.reverse(), K.BEIGE, [true, N, N, N]);
    }
  }
  plate(m, [...inner].reverse(), 1.4, K.NAVY);
  plate(m, [[3.1, -0.17], [3.32, -0.14], [3.31, -0.05], [3.09, -0.07]], 1.46, K.GREY);

  // The pods. Each hangs off a dark pylon: a faceted teal body, lit where
  // it turns up, near-black below; a dark panel with the mark; the orange
  // shield, its foot in shade; the pivot's drum; the nozzle.
  const LEVELS = [[1.18, 0.8], [1.42, 1], [1.8, 1], [2.02, 0.84]];
  const pod = ({ body, tops, panel, shield, foot, knob, mark, nozzle }) => {
    block(m, body, LEVELS, (i, j) => tops[j] ?? K.DEEP, K.DEEP);
    plate(m, panel, 2.03, K.NAVY, false);
    plate(m, shield, 2.045, K.ORANGE);
    plate(m, foot, 2.055, K.RUST);
    drum(m, ...knob, 0.19, 1.9, 2.24, K.STEEL, K.GREY, 12);
    const [mx, my, w] = mark;
    decal(m, [mx, my, 2.05], [w, 0, 0], [0, w * 1.15, 0], MARK);
    decal(m, [mx + w, my, -2.05], [-w, 0, 0], [0, w * 1.15, 0], MARK);
    const [nx, ny] = nozzle;
    block(m, [[nx - 0.24, ny - 0.12], [nx + 0.24, ny - 0.12], [nx + 0.36, ny + 0.34], [nx - 0.36, ny + 0.34]], [[1.3, 0.8], [1.45, 1], [1.8, 1], [1.95, 0.8]], () => K.NAVY, K.NAVY);
    for (const s of [1, -1]) m.face([[nx - 0.2, ny - 0.125, 1.42 * s], [nx + 0.2, ny - 0.125, 1.42 * s], [nx + 0.2, ny - 0.125, 1.82 * s], [nx - 0.2, ny - 0.125, 1.82 * s]][s > 0 ? "slice" : "reverse"](), K.HOT, false);
  };
  pod({
    body: [[0.98, -1.62], [1.62, -1.9], [2.12, -1.5], [2.2, -0.75], [2.52, -0.45], [2.4, 0.06], [1.66, 0.32], [1.3, 0.24], [0.86, -0.24], [0.86, -1.05]],
    // From the front of its top round to its back.
    tops: { 5: K.GREY, 6: K.ORANGE, 7: K.TEAL },
    panel: [[1.7, -0.98], [2.02, -0.76], [2.33, -0.45], [2.26, -0.08], [1.56, -0.08], [1.56, -0.8]],
    shield: [[0.98, -1.52], [1.58, -1.78], [1.92, -1.52], [1.84, -1.12], [1.2, -0.42], [0.94, -0.42], [0.93, -1.05]],
    foot: [[0.98, -1.52], [1.58, -1.78], [1.92, -1.52], [1.88, -1.3], [0.94, -1.08]],
    knob: [1.12, -1.2],
    mark: [1.66, -0.68, 0.46],
    nozzle: [1.42, -1.84],
  });
  pod({
    body: [[-3.86, -1.55], [-3.3, -1.88], [-2.6, -1.4], [-2.58, -0.2], [-2.92, 0.22], [-3.42, 0.36], [-4.2, 0.0], [-4.18, -0.55]],
    tops: { 3: K.TEAL, 4: K.WHITE, 5: K.TEAL },
    panel: [[-3.86, -0.94], [-3.6, -0.76], [-3.6, -0.02], [-4.06, -0.12], [-4.05, -0.56]],
    shield: [[-3.74, -1.46], [-3.3, -1.74], [-2.98, -1.52], [-2.98, -0.4], [-3.28, -0.44], [-3.78, -0.98]],
    foot: [[-3.74, -1.46], [-3.3, -1.74], [-2.98, -1.52], [-2.98, -1.4], [-3.78, -1.06]],
    knob: [-3.18, -1.2],
    mark: [-4.02, -0.68, 0.38],
    nozzle: [-3.36, -1.82],
  });
  for (const [x0, x1] of [[1.4, 2.0], [-3.7, -2.95]]) for (const s of [1, -1]) boxAt(m, x0, -0.75, s > 0 ? 0.8 : -1.3, x1, -0.1, s > 0 ? 1.3 : -0.8, K.NAVY);

  // The gun arms: a teal plank forward from the pod, a dark breech at its
  // end, a pale barrel in it.
  for (const s of [1, -1]) {
    const z0 = s > 0 ? 1.12 : -1.6;
    const z1 = s > 0 ? 1.6 : -1.12;
    boxAt(m, 2.1, -1.14, z0, 3.7, -0.76, z1, K.DEEP);
    m.face([[2.1, -0.76, z1], [3.7, -0.76, z1], [4.05, -0.6, z1 - 0.12], [2.1, -0.6, z1 - 0.12]], K.TEAL);
    m.face([[4.05, -0.6, z0 + 0.12], [3.7, -0.76, z0], [2.1, -0.76, z0], [2.1, -0.6, z0 + 0.12]], K.TEAL);
    m.face([[2.1, -0.6, z1 - 0.12], [4.05, -0.6, z1 - 0.12], [4.05, -0.6, z0 + 0.12], [2.1, -0.6, z0 + 0.12]], K.TEAL);
    const mid = 1.36 * s;
    boxAt(m, 3.3, -1.24, mid - 0.2, 4.42, -0.8, mid + 0.2, K.NAVY);
    boxAt(m, 3.85, -1.05, mid - 0.27, 4.5, -0.87, mid + 0.27, K.STEEL);
    boxAt(m, 4.42, -1.12, mid - 0.1, 4.6, -0.92, mid + 0.1, K.GREY);
  }
  return m.done();
}

const CRAFT_VERTEX = /* glsl */ `
  attribute float aKind;
  attribute vec2 aAt;
  attribute float aInk;
  varying float vKind;
  varying vec2 vAt;
  varying float vInk;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  void main() {
    vKind = aKind;
    vAt = aAt;
    vInk = aInk;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const vec = (c) => `vec3(${c.map((x) => x.toFixed(4)).join(", ")})`;

const CRAFT_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform sampler2D uSheet;
  varying float vKind;
  varying vec2 vAt;
  varying float vInk;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  const vec3 LIT[${KINDS.length}] = vec3[](${KINDS.map((k) => vec(PAINT[k][0])).join(", ")});
  const vec3 SHADE[${KINDS.length}] = vec3[](${KINDS.map((k) => vec(PAINT[k][1])).join(", ")});
  void main() {
    int k = int(floor(vKind + 0.5));
    vec3 n = normalize(vNormalW);
    // Two pots a part, as the train is painted: in the light unless it is
    // turned down from it.
    float lit = step(-0.34, n.y);
    vec3 col = mix(SHADE[k], LIT[k], lit);
    bool lamp = k >= ${K.LAMP} && k <= ${K.HOT};
    if (k == ${K.DECAL}) {
      if (texture2D(uSheet, vAt).a < 0.36) discard;
    }
    if (!lamp) {
      // The street lays a little of its hue over what faces it.
      vec3 spill = spillAt(vWorld);
      float street = dot(spill, vec3(0.2126, 0.7152, 0.0722));
      vec3 hue = spill / max(max(spill.r, max(spill.g, spill.b)), 1e-3);
      col *= mix(vec3(1.0), 0.55 + 0.75 * hue, min(street * 0.5, 0.35) * lit);
      // In the sun: its own paint, and a step under it where it turns away.
      float sun = sunOut(vWorld);
      if (sun > 0.0) col = mix(col, sunKept(sunLift(LIT[k]), vWorld), sun);
      // Its ink: a line of its own width near, a pixel far, gone with
      // distance before it can crowd the paint out.
      float px = fwidth(vInk);
      float w = max(0.016, px * 0.75);
      float line = (1.0 - smoothstep(w - px * 0.5, w + px * 0.5, vInk)) * (1.0 - smoothstep(0.05, 0.16, px));
      col = mix(col, vec3(0.0022, 0.0022, 0.005), line);
    } else if (k == ${K.LAMP}) {
      // The amber lamps turn over, a slow beat, never a flash.
      col *= 0.62 + 0.38 * step(0.5, fract(uTime * 0.9));
    }
    col = cityFog(col, vWorld, lamp ? 1.0 : 0.3);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// The jets. Each is a card turned round its own axis to face the lens,
// four to the craft, drawn on twos: a white heart at the nozzle, ragged
// ribbons of cyan falling off it into blue, a loose thread or two.
function jetModel() {
  const position = [];
  const root = [];
  const index = [];
  NOZZLES.forEach((p, i) => {
    for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
      position.push(a, b, i);
      root.push(...p);
    }
    const o = i * 4;
    index.push(o, o + 1, o + 2, o, o + 2, o + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("aRoot", new THREE.Float32BufferAttribute(root, 3));
  g.setIndex(index);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -2, 0), 9);
  return g;
}

const JET_VERTEX = /* glsl */ `
  attribute vec3 aRoot;
  uniform vec3 uTrail;
  uniform float uPush;
  uniform vec3 uEye;
  varying vec2 vP;
  varying float vSeed;
  varying vec3 vWorld;
  void main() {
    vP = position.xy;
    vSeed = position.z;
    vec3 root = (modelMatrix * vec4(aRoot, 1.0)).xyz;
    vec3 axis = normalize(uTrail);
    vec3 side = normalize(cross(axis, uEye - root));
    float reach = mix(0.6, 1.9, min(uPush * 3.0, 1.0)) + 1.7 * uPush;
    // The heart stands a little over the nozzle's mouth.
    vec3 w = root + axis * (position.y * (reach + 0.5) - 0.5) + side * position.x * 0.85;
    vWorld = w;
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }
`;

const JET_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform float uPush;
  varying vec2 vP;
  varying float vSeed;
  varying vec3 vWorld;
  void main() {
    float beat = floor(uTime * 12.0);
    float seed = vSeed * 7.13 + beat * 1.37;
    float y = vP.y;
    float x = vP.x;
    // Torn into tongues: each has its own place, lean and length this beat.
    float body = 0.0;
    float pale = 0.0;
    for (int i = 0; i < 5; i++) {
      float f = float(i);
      vec2 h = vec2(hash12(vec2(f, seed)), hash12(vec2(f + 9.0, seed)));
      float lean = (h.x - 0.5) * 0.7;
      float long_ = mix(0.5, 1.0, h.y);
      float mid = (f - 2.0) * 0.13 + lean * y + 0.05 * (hash12(vec2(floor(y * 9.0), seed + f)) - 0.5);
      float wide = mix(0.17, 0.0, smoothstep(0.08, long_, y)) * (0.8 + 0.4 * hash12(vec2(floor(y * 7.0) + f, seed)));
      float d = abs(x - mid) - wide;
      float e = fwidth(d) + 1e-4;
      float in_ = 1.0 - smoothstep(-e, e, d);
      in_ *= step(0.1, y);
      body = max(body, in_);
      pale = max(pale, in_ * step(d, -wide * 0.55) * step(y, long_ * 0.6));
    }
    // The heart, a hard burst with a tight halo.
    vec2 q = vec2(x * 0.85, (y - 0.14) * mix(2.2, 4.1, uPush));
    float a = atan(q.y, q.x);
    float burst = 0.24 + 0.07 * hash12(vec2(floor(a * 3.2), seed));
    float r = length(q);
    float heart = 1.0 - smoothstep(burst - 0.02, burst + 0.02, r);
    float halo = pow(clamp(1.0 - r / 0.8, 0.0, 1.0), 2.0) * 0.4;
    vec3 col = mix(vec3(0.02, 0.32, 1.0), vec3(0.05, 1.15, 1.6), 1.0 - smoothstep(0.35, 0.36, y)) * body * mix(0.85, 0.5, step(0.62, y));
    col = mix(col, vec3(0.75, 1.9, 2.1), pale);
    col = mix(col, vec3(2.1, 2.4, 2.5), heart) + vec3(0.04, 0.55, 0.8) * halo;
    float cover = max(max(body * mix(0.8, 0.45, step(0.62, y)), pale), heart);
    if (cover + halo < 0.004) discard;
    float far = 1.0 - exp(-pow(distance(uCam, vWorld) * uFogDensity, 2.0));
    gl_FragColor = vec4(col * (1.0 - far * 0.6), cover * 0.75);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** The lettering: the name across the top half, the mark in the lower left. */
function lettering() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const c = canvas.getContext("2d");
  c.fillStyle = "#fff";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "700 170px Arial, Helvetica, 'Liberation Sans', sans-serif";
  const wide = c.measureText("TRAUMA TEAM").width;
  c.save();
  c.translate(512, 132);
  c.scale(990 / wide, 1.18);
  c.fillText("TRAUMA TEAM", 0, 0);
  c.restore();
  // Three bars crossed: one upright, one stroke each way, cut apart by a
  // gap where one passes over the other.
  c.translate(256, 384);
  const bar = (pts) => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
  };
  const upright = [[-24, -114], [24, -114], [24, 114], [-24, 114]];
  const rise = [[-112, 100], [-112, 46], [112, -100], [112, -46]];
  const fall = [[-112, -100], [-112, -46], [112, 100], [112, 46]];
  bar(upright);
  c.fill();
  for (const pts of [rise, fall]) {
    c.globalCompositeOperation = "destination-out";
    c.lineWidth = 16;
    bar(pts);
    c.stroke();
    c.globalCompositeOperation = "source-over";
    bar(pts);
    c.fill();
  }
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// The ways it goes: second, x, y, z, the way it faces (0 along +x, a quarter
// turn to the north), nose up, how hard the jets push. The first is beside
// the train from 14 to 23. As the page's first picture sees it, it comes in
// past the moon and leaves over the head of the hologram up the avenue, and
// is never before her face.
const PASS = [
  [0, -2, 66, 84, 1.57, -0.05, 0.4],
  [5, -7, 36, 14, 1.57, -0.09, 0.4],
  [9, -8.2, 22.5, -36, 1.5, -0.03, 0.75],
  [12, -7.6, 18.6, -60, 0.7, 0.03, 0.8],
  [14.5, -6.5, 18.2, -68, 0.06, -0.05, 0.55],
  [19, 0, 18.4, -69.2, 0, -0.09, 0.45],
  [23, 5.5, 19.6, -69.2, 0, -0.03, 0.75],
  [26, 8, 25.5, -70.5, 0.1, 0.07, 1],
  [29, 8.6, 33, -80, 0.6, 0.06, 1],
  [33, 5, 50, -104, 1.4, 0.03, 0.9],
  [40, 0, 90, -205, 1.57, -0.03, 0.7],
  [50, 0, 166, -400, 1.57, -0.06, 0.6],
];
// The second is a call: in along the plaza's street, down onto the paving
// in front of Corpo Plaza, on its four feet with the jets out, and away east.
const STAND = [84, 2.5, -194.5];
const CALL = [
  [0, -34, 104, -172, 0, -0.1, 0.4],
  [6, 30, 46, -179, 0, -0.1, 0.45],
  [10, 62, 20, -184, -0.05, 0.05, 0.8],
  [14, 80, 10.5, -192.5, 0, 0.04, 0.9],
  [17, 83.7, 3.7, -194.5, 0, 0.01, 0.7],
  [19, ...STAND, 0, 0, 0.12],
  [20, ...STAND, 0, 0, 0],
  [39, ...STAND, 0, 0, 0],
  [40.5, ...STAND, 0, 0, 0.6],
  [44, 84, 9, -194, 0, 0.03, 1],
  [48, 90, 22, -189, 0.08, 0.05, 1],
  [53, 124, 42, -181, 0, -0.02, 0.7],
  [62, 260, 78, -179, 0, -0.07, 0.5],
];
// Set so the train's own pass over the avenue falls in the middle of it.
const AFTER = 6;

/** Where it is at `clock`, or null while it is out of the city. */
export function traumaAt(clock, out = {}) {
  const round = (trainClock(clock) + AFTER) / TRAIN_ROUND;
  const t = (round - Math.floor(round)) * TRAIN_ROUND;
  const WAY = Math.floor(round) % 2 ? CALL : PASS;
  if (t >= WAY.at(-1)[0]) return null;
  let i = 0;
  while (i < WAY.length - 2 && WAY[i + 1][0] <= t) i++;
  const [a, b] = [WAY[i], WAY[i + 1]];
  const h = b[0] - a[0];
  const u = (t - a[0]) / h;
  // Through every mark without stopping: a cubic whose slope at a mark is
  // the way from the one before to the one after.
  const slope = (j, c) => {
    const p = WAY[Math.max(j - 1, 0)];
    const q = WAY[Math.min(j + 1, WAY.length - 1)];
    return (q[c] - p[c]) / (q[0] - p[0]);
  };
  const [h0, h1, h2, h3] = [2 * u ** 3 - 3 * u * u + 1, u ** 3 - 2 * u * u + u, -2 * u ** 3 + 3 * u * u, u ** 3 - u * u];
  const at = (c) => h0 * a[c] + h1 * h * slope(i, c) + h2 * b[c] + h3 * h * slope(i + 1, c);
  out.t = t;
  out.x = at(1);
  // Never lower than its feet: the curve into a stop swings a little past it.
  out.y = Math.max(at(2), STAND[1]);
  out.z = at(3);
  out.yaw = at(4);
  out.pitch = at(5);
  out.push = Math.min(1, Math.max(0, at(6)));
  // It leans into a turn.
  const turn = ((6 * u * u - 6 * u) / h) * (a[4] - b[4]) + (3 * u * u - 4 * u + 1) * slope(i, 4) + (3 * u * u - 2 * u) * slope(i + 1, 4);
  out.roll = Math.max(-0.22, Math.min(0.22, -turn * 0.5));
  return out;
}

export function createTrauma(scene, shared, { reduced = false, reflectLayer = 2 } = {}) {
  const sheetMap = lettering();
  const craft = new THREE.Mesh(
    craftModel(),
    new THREE.ShaderMaterial({ uniforms: { ...shared, uSheet: { value: sheetMap } }, vertexShader: CRAFT_VERTEX, fragmentShader: CRAFT_FRAGMENT }),
  );
  craft.name = "trauma_craft";
  craft.material.name = "trauma";
  craft.rotation.order = "YZX";
  craft.scale.setScalar(SCALE);
  craft.layers.enable(reflectLayer);
  const trail = new THREE.Vector3(0, -1, 0);
  const jets = new THREE.Mesh(
    jetModel(),
    new THREE.ShaderMaterial({
      uniforms: { ...shared, uTrail: { value: trail }, uPush: { value: 0.5 }, uEye: shared.uCam },
      vertexShader: JET_VERTEX,
      fragmentShader: JET_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    }),
  );
  jets.name = "trauma_jets";
  jets.material.name = "trauma_jets";
  craft.add(jets);
  scene.add(craft);
  const place = {};
  return {
    craft,
    jets,
    /** The film has it where it wants it ({ x, y, z, yaw, pitch, roll, push }),
     *  or null: it is its own again. */
    held: null,
    /** Not drawn within so many metres of the lens (the film's way out). */
    clearOf: 0,
    update() {
      const clock = shared.uTime.value;
      // For a reader who asked for no motion it hangs beside the train.
      const at = this.held ?? (reduced ? traumaAt(-trainClock(0) - AFTER + 19, place) : traumaAt(clock, place));
      craft.visible = Boolean(at);
      if (at && this.clearOf && Math.hypot(at.x - shared.uCam.value.x, at.y - shared.uCam.value.y, at.z - shared.uCam.value.z) < this.clearOf) craft.visible = false;
      if (!at) return;
      const bob = reduced ? 0 : Math.min(1, at.push * 2);
      jets.visible = at.push > 0.02;
      craft.position.set(at.x, at.y + 0.12 * bob * Math.sin(clock * 1.7), at.z);
      craft.rotation.set(at.roll + 0.012 * bob * Math.sin(clock * 1.1), at.yaw, at.pitch + 0.01 * bob * Math.sin(clock * 1.35));
      // The jets fall away behind it, further back the harder it goes.
      trail.set(-0.34 - 0.25 * at.push, -1, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, at.yaw).normalize();
      jets.material.uniforms.uPush.value = at.push;
    },
    dispose() {
      scene.remove(craft);
      for (const mesh of [craft, jets]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      sheetMap.dispose();
    },
  };
}
