// src/world/inside/totentanz-room.js: the Totentanz, Maelstrom's club, in what
// was a hotel's hall. A floor lit from under; the decks on a stage, in a cage
// they have bent open, between two walls of loudspeakers; a gallery on steel legs
// down the left and over the door; the front desk, plated over, that sells
// something red; and against the left wall the benches, before a wall of what
// has been taken off people and what is put on instead.
//
// Told from its middle (plans.js TOTENTANZ): x to the right as you come in, y
// up, z toward the door.
import { build } from "./kit.js";
import { cornersOf } from "./sheet.js";
import { CUTS } from "./totentanz-paint.js";
import { BENCHES, LIT, STOOLS } from "./totentanz-places.js";

export const KINDS = [
  "WALL", "PANEL", "FLOOR", "TILE", "CEILING", "STEEL", "DARK", "RUST", "CHROME", "PLATE", "CABINET", "CONE", "PIC", "NEON", "SPRAY", "TUBE", "WHITE", "CHAIN", "MESH", "HUNG", "CABLE", "BOTTLE", "WINDOW", "FIRE", "SPARK", "LEATHER", "BRASS", "SCREEN", "DISC", "PAPER", "BLOOD",
];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
export const TALL = 6.4;
const DECK = 3.2; // the gallery's floor
const roll = (i, q = 1) => { const v = Math.sin(i * 127.1 + q * 311.7) * 43758.5453; return v - Math.floor(v); };

/** A picture flat on something: it looks along z, Z (-z), x or X (-x). */
function picture(m, name, [x, y, z], wide, looks = "z", k = K.PIC, lean = 0) {
  const [, , w, h] = CUTS[name];
  const [a, b] = [wide / 2, (wide * h) / w / 2];
  m.quad(looks === "z" ? [[x - a, y - b - lean, z], [x + a, y - b + lean, z], [x + a, y + b + lean, z], [x - a, y + b - lean, z]]
    : looks === "Z" ? [[x + a, y - b, z], [x - a, y - b, z], [x - a, y + b, z], [x + a, y + b, z]]
      : looks === "x" ? [[x, y - b, z + a], [x, y - b, z - a], [x, y + b, z - a], [x, y + b, z + a]]
        : [[x, y - b, z - a], [x, y - b, z + a], [x, y + b, z + a], [x, y + b, z - a]], k, cornersOf(CUTS, name));
}
/** A loudspeaker's cone, looking along +z. Told by where on it one is: 0 in
 *  the middle, 1 at its rim (the shader throws it out on the beat). */
function cone(m, [x, y, z], r, n = r > 0.3 ? 14 : 10) {
  const rows = [[1, 0.012], [0.86, 0.03], [0.74, 0.0], [0.3, -0.11 * Math.min(1, r * 3)], [0.16, -0.05 * Math.min(1, r * 3)]];
  const p = ([o, d], j) => { const a = (j / n) * Math.PI * 2; return [[x + Math.cos(a) * r * o, y + Math.sin(a) * r * o, z + d], [Math.cos(a) * o, Math.sin(a) * o]]; };
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < n; j++) {
    const q = [p(rows[i], j), p(rows[i], j + 1), p(rows[i + 1], j + 1), p(rows[i + 1], j)];
    m.quad(q.map((v) => v[0]), K.CONE, q.map((v) => v[1]));
  }
  const mid = [[x, y, z - 0.04 * Math.min(1, r * 3)], [0, 0]];
  for (let j = 0; j < n; j += 2) {
    const q = [mid, p(rows.at(-1), j), p(rows.at(-1), j + 1), p(rows.at(-1), j + 2)];
    m.quad(q.map((v) => v[0]), K.CONE, q.map((v) => v[1]));
  }
}
/** One loudspeaker: its box, its cones. */
function speaker(m, [x0, y0], [x1, y1], z, cones, back = -6) {
  m.block([x0, y0, back], [x1, y1, z], K.CABINET, { sides: "xXYZ" });
  const [w, h] = [x1 - x0, y1 - y0];
  for (const [u, v, r] of cones) cone(m, [x0 + w * u, y0 + h * v, z + 0.004], r);
}
/** Something on a chain from the ceiling: two crossed strips. */
function chain(m, x, z, low, high = TALL, w = 0.045) {
  m.quad([[x - w, low, z], [x + w, low, z], [x + w, high, z], [x - w, high, z]], K.CHAIN, [[0, low], [1, low], [1, high], [0, high]]);
  m.quad([[x, low, z + w], [x, low, z - w], [x, high, z - w], [x, high, z + w]], K.CHAIN, [[0, low + 0.07], [1, low + 0.07], [1, high + 0.07], [0, high + 0.07]]);
}
/** An arm, or a leg, of chrome, hung by its top at `at` before a wall or on a
 *  chain; `out` which way its hand goes. */
function limbOf(m, [x, y, z], leg, k, [ox, oz] = [1, 0], bend = 0.12) {
  const s = leg ? 1.45 : 1;
  const at = (d, o, r) => [x + ox * o, y - d * s, z + oz * o, r];
  m.tube([at(-0.02, 0, 0.03), at(0.03, 0, 0.062 * s), at(0.24, 0.01, 0.05 * s)], 0.05, k, 6);
  m.tube([at(0.235, 0.012, 0.036 * s), at(0.285, 0.012, 0.036 * s)], 0.04, K.DARK, 6);
  m.tube([at(0.28, 0.012, 0.052 * s), at(0.4, bend * 0.5, 0.045 * s), at(0.53, bend, 0.028 * s)], 0.04, k, 6);
  if (leg) m.tube([at(0.53, bend, 0.04), at(0.58, bend + 0.06, 0.05), at(0.59, bend + 0.2, 0.03)], 0.04, k, 6);
  else {
    m.tube([at(0.53, bend, 0.026), at(0.61, bend + 0.012, 0.04)], 0.03, k, 6);
    for (let i = 0; i < 3; i++) m.tube([[...at(0.6, bend + 0.012, 0.012).slice(0, 2), z + oz * (bend + 0.012) + (i - 1) * 0.026, 0.012], [at(0.72, bend + 0.05, 0).at(0), y - 0.7 * s - (i % 2) * 0.02, z + oz * (bend + 0.05) + (i - 1) * 0.034, 0.005]], 0.01, k, 4);
  }
}
/** A beam of steel from `a` to `b`, drawn as an I. */
function girder(m, [x0, y0, z0], [x1, y1, z1], w = 0.09) {
  if (Math.abs(y1 - y0) > 1) {
    for (const s of [-1, 1]) m.block([x0 - w, y0, z0 + s * w - 0.012], [x0 + w, y1, z0 + s * w + 0.012], K.STEEL);
    m.block([x0 - 0.014, y0, z0 - w], [x0 + 0.014, y1, z0 + w], K.STEEL, { sides: "xX" });
  } else m.block([Math.min(x0, x1) - w, y0 - w, Math.min(z0, z1) - w], [Math.max(x0, x1) + w, y0 + w, Math.max(z0, z1) + w], K.STEEL);
}

function* shell(m) {
  const [X, Z] = [7.5, 6];
  m.quad([[-X, 0, Z], [X, 0, Z], [X, 0, -Z], [-X, 0, -Z]], K.FLOOR);
  m.quad([[-X, TALL, -Z], [X, TALL, -Z], [X, TALL, Z], [-X, TALL, Z]], K.CEILING);
  // Below, the hotel's own panels and paper, what is left; over it, concrete.
  for (const [y0, y1, k] of [[0, 3.0, K.PANEL], [3.0, TALL, K.WALL]]) {
    m.quad([[-X, y0, -Z], [X, y0, -Z], [X, y1, -Z], [-X, y1, -Z]], K.WALL);
    m.quad([[-X, y0, Z], [-X, y0, -Z], [-X, y1, -Z], [-X, y1, Z]], k);
    m.quad([[X, y0, -Z], [X, y0, Z], [X, y1, Z], [X, y1, -Z]], k);
    m.quad([[X, y0, Z], [-X, y0, Z], [-X, y1, Z], [X, y1, Z]], k);
  }
  for (const [a, b] of [[[-X, 2.96, -Z], [-X + 0.07, 3.08, Z]], [[X - 0.07, 2.96, -Z], [X, 3.08, Z]]]) m.block(a, b, K.BRASS);
  // The floor to dance on, up out of the other by a hand's thickness of light.
  const y = 0.035;
  m.quad([[-LIT.x, y, LIT.z], [LIT.x, y, LIT.z], [LIT.x, y, -LIT.z], [-LIT.x, y, -LIT.z]], K.TILE);
  for (const s of [-1, 1]) {
    m.block([-LIT.x - 0.12, 0, s * (LIT.z + 0.06) - 0.06], [LIT.x + 0.12, y + 0.012, s * (LIT.z + 0.06) + 0.06], K.STEEL);
    m.block([s * (LIT.x + 0.06) - 0.06, 0, -LIT.z], [s * (LIT.x + 0.06) + 0.06, y + 0.012, LIT.z], K.STEEL);
  }
  // The piers, and high up on the right three windows on the brown night.
  for (const z of [-4.2, -1.1, 2.0, 5.1]) for (const s of [-1, 1]) m.block([s * X - 0.16, 3.08, z - 0.2], [s * X + 0.16, TALL, z + 0.2], K.WALL);
  for (const z of [-2.65, 0.45, 3.55]) {
    m.quad([[X - 0.03, 3.7, z - 0.95], [X - 0.03, 3.7, z + 0.95], [X - 0.03, 5.5, z + 0.95], [X - 0.03, 5.5, z - 0.95]], K.WINDOW, [[z * 10, 0], [z * 10 + 1.9, 0], [z * 10 + 1.9, 1.8], [z * 10, 1.8]]);
    for (const u of [-0.97, -0.32, 0.32, 0.97]) m.block([X - 0.09, 3.7, z + u - 0.025], [X - 0.02, 5.5, z + u + 0.025], K.DARK);
    for (const v of [3.68, 4.3, 4.9, 5.5]) m.block([X - 0.09, v - 0.025, z - 0.97], [X - 0.02, v + 0.025, z + 0.97], K.DARK);
  }
  yield;

  // ---- overhead: beams, a truss with the lamps on it, ducts, and what hangs
  for (const z of [-4.2, -1.1, 2.0, 5.1]) girder(m, [-X, TALL - 0.16, z], [X, TALL - 0.16, z], 0.13);
  for (const z of [-2.7, 3.0]) {
    const [lo, hi] = [5.05, 5.4];
    for (const [yy, zz] of [[lo, z - 0.17], [lo, z + 0.17], [hi, z]]) m.tube([[-6.9, yy, zz], [7.2, yy, zz]], 0.026, K.STEEL, 5);
    for (let i = 0; i < 20; i++) { const x = -6.9 + i * 0.705; m.tube([[x, lo, z + (i % 2 ? 0.17 : -0.17)], [x + 0.35, hi, z], [x + 0.705, lo, z + (i % 2 ? -0.17 : 0.17)]], 0.012, K.STEEL, 3); }
    for (const x of [-6.2, -2.1, 2.1, 6.4]) chain(m, x, z, hi, TALL);
    for (const [x, dx] of [[-4.6, 0.5], [-1.5, 0.22], [1.5, -0.22], [4.6, -0.5]]) {
      const dz = z < 0 ? 0.28 : -0.3;
      m.tube([[x, lo - 0.03, z, 0.1], [x + dx * 0.36, lo - 0.3, z + dz * 0.5, 0.12]], 0.1, K.DARK, 9);
      m.tube([[x + dx * 0.37, lo - 0.306, z + dz * 0.51, 0.1], [x + dx * 0.38, lo - 0.312, z + dz * 0.52, 0.1]], 0.1, K.TUBE, 9);
    }
  }
  m.tube([[5.9, 5.75, -5.9], [5.9, 5.75, 5.9]], 0.3, K.RUST, 10);
  for (const z of [-4, -2, 0, 2, 4]) m.tube([[5.9, 5.75, z - 0.05], [5.9, 5.75, z + 0.05]], 0.325, K.STEEL, 10);
  m.tube([[-6.9, 5.9, -5.9], [-6.9, 5.9, 2.4], [-6.3, 5.9, 3.0], [-6.3, 5.9, 5.9]], 0.07, K.TUBE, 6);
  m.tube([[-6.6, 6.05, -5.9], [-6.6, 6.05, 5.9]], 0.11, K.DARK, 7);
  yield;
  // Chains over the floor: some with a hook, some with what is left of somebody.
  for (const [x, z, low] of [[-4.6, -2.9, 3.1], [-3.4, 1.9, 3.5], [-1.9, -1.7, 4.2], [-0.7, 2.4, 3.9], [1.2, -0.5, 4.5], [2.5, 2.1, 3.3], [4.3, -2.2, 3.4], [4.7, 1.4, 3.7], [0.5, -3.2, 4.1], [-4.9, 0.9, 4.0], [3.3, -3.6, 4.2]]) {
    chain(m, x, z, low);
    m.tube([[x, low + 0.03, z], [x, low - 0.08, z], [x + 0.07, low - 0.15, z], [x + 0.11, low - 0.09, z], [x + 0.1, low - 0.04, z, 0.004]], 0.016, K.HUNG, 5);
  }
  for (const [x, z, y, a] of [[-2.7, 0.5, 4.55, 0.5], [3.1, 0.3, 4.3, -0.4], [0.2, -1.9, 4.75, 0.1]]) {
    // A chest of chrome, with a spine and no arms; a head on it, looking down.
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (u, v, w, r) => [x + u * c + w * s, y + v, z - u * s + w * c, r];
    for (const q of [-0.16, 0.16]) chain(m, x + q * c, z - q * s, y + 0.02, TALL, 0.032);
    m.tube([at(-0.27, -0.03, 0, 0.05), at(-0.16, 0.02, 0, 0.075), at(0.16, 0.02, 0, 0.075), at(0.27, -0.03, 0, 0.05)], 0.07, K.HUNG, 7);
    m.ball([x, y - 0.15, z], [0.2, 0.24, 0.13], K.HUNG, 10, 7);
    for (let i = 0; i < 6; i++) m.tube([at(0, -0.37 - i * 0.055, 0, 0.034), at(0, -0.405 - i * 0.055, 0, 0.034)], 0.03, K.HUNG, 5);
    m.ball(at(0, 0.17, 0.09).slice(0, 3), [0.08, 0.125, 0.095], K.HUNG, 9, 6);
    for (const q of [-0.035, 0.035]) m.ball(at(q, 0.16, 0.175).slice(0, 3), [0.02, 0.02, 0.02], K.TUBE, 5, 3);
    m.tube([at(0.08, -0.33, 0.04), at(0.1, -0.6, 0.06), at(0.05, -0.82, 0.05)], 0.012, K.CABLE, 4);
  }
  // Cable, slung from beam to beam and down to the stage.
  const slung = (a, b, dip, r = 0.022) => m.tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - dip * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; }), r, K.CABLE, 5);
  for (const [a, b, dip] of [[[-6.8, 5.9, -1.1], [2.2, 6.2, -4.2], 0.8], [[-5.5, 6.2, 2.0], [5.6, 6.2, -1.1], 1.0], [[5.6, 6.1, 5.1], [-2.0, 6.2, 2.0], 0.75], [[-1.2, 6.2, -1.1], [-2.6, 4.3, -5.3], 0.5], [[1.4, 6.2, -1.1], [2.75, 4.5, -5.3], 0.45], [[0.4, 6.2, -4.2], [0.6, 2.9, -5.7], 0.2]]) slung(a, b, dip);
}

function* stage(m) {
  // ---- two walls of loudspeakers, none of them quite in line
  for (const s of [-1, 1]) {
    const col = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
    const put = (a, b, y0, y1, z, cones) => { const [x0, x1] = col(a, b); speaker(m, [x0, y0], [x1, y1], z, cones); };
    put(2.8, 4.3, 0, 1.45, -4.42, [[0.5, 0.5, 0.62]]);
    put(4.34, 5.84, 0, 1.45, -4.5, [[0.5, 0.5, 0.62]]);
    put(5.88, 7.4, 0, 1.45, -4.44, [[0.5, 0.5, 0.62]]);
    put(2.86, 3.98, 1.45, 2.75, -4.62, [[0.5, 0.6, 0.45], [0.18, 0.13, 0.1], [0.5, 0.12, 0.1], [0.82, 0.13, 0.1]]);
    put(4.02, 5.6, 1.45, 2.35, -4.56, [[0.27, 0.5, 0.34], [0.73, 0.5, 0.34]]);
    put(5.64, 7.36, 1.45, 2.75, -4.7, [[0.36, 0.5, 0.5], [0.84, 0.72, 0.16], [0.84, 0.3, 0.16]]);
    put(2.82, 4.1, 2.75, 3.75, -4.8, [[0.28, 0.5, 0.24], [0.72, 0.5, 0.24]]);
    put(4.1, 5.52, 2.35, 3.75, -4.74, [[0.5, 0.5, 0.58]]);
    put(5.6, 7.3, 2.75, 3.65, -4.84, [[0.26, 0.5, 0.34], [0.74, 0.5, 0.34]]);
    put(3.0, 4.4, 3.75, 4.55, -4.9, [[0.25, 0.5, 0.26], [0.75, 0.5, 0.26]]);
    put(4.6, 5.5, 3.75, 4.6, -4.95, [[0.5, 0.5, 0.34]]);
    // The cuts of white between them, and straps that hold the lot.
    for (const [x, y0, y1, z] of [[4.32, 0.05, 1.4, -4.56], [5.62, 1.5, 2.7, -4.78], [5.55, 2.8, 3.7, -4.9]]) m.block([s * x - 0.012, y0, z], [s * x + 0.012, y1, z + 0.03], K.WHITE, { lined: false, sides: "Z" });
    m.tube([[s * 2.8, 4.62, -4.86], [s * 2.8, 0.1, -4.38]], 0.018, K.CABLE, 4);
  }
  yield;

  // ---- the stage: plate, a lit slot along the front, steps nobody uses
  m.block([-2.7, 0, -6], [2.7, 0.9, -3.8], K.PLATE, { sides: "xXYZ" });
  m.block([-2.72, 0.8, -3.81], [2.72, 0.92, -3.74], K.STEEL);
  m.block([-2.6, 0.7, -3.8], [2.6, 0.745, -3.785], K.WHITE, { lined: false, sides: "Z" });
  picture(m, "rent", [-1.45, 0.36, -3.79], 1.7, "z", K.SPRAY, 0.02);
  for (const x of [0.75, 1.45, 2.15]) cone(m, [x, 0.36, -3.795], 0.27, 12);
  // Behind it: the name in red tube, on black steel; the mark over that.
  m.block([-2.62, 3.95, -5.98], [2.62, 5.12, -5.86], K.DARK);
  picture(m, "name", [0, 4.54, -5.85], 5.05, "z", K.NEON);
  m.block([-0.82, 5.12, -5.98], [0.82, 6.36, -5.88], K.DARK);
  picture(m, "mark", [0, 5.74, -5.87], 1.2, "z", K.NEON);
  for (const x of [-2.2, 2.2]) girder(m, [x, 0.9, -5.8], [x, 3.95, -5.8], 0.08);
  for (let i = 0; i < 7; i++) m.block([-2.1, 1.2 + i * 0.38, -5.97], [2.1, 1.36 + i * 0.38, -5.9], i % 3 === 1 ? K.RUST : K.DARK);
  picture(m, "tanz", [0, 2.75, -5.89], 2.5, "z", K.SPRAY);
  // The cage: bars from floor to a ring of plate, bent apart in front.
  const top = 3.55;
  for (const [a, b] of [[[-1.95, top, -5.75], [1.95, top + 0.09, -5.65]], [[-1.95, top, -3.98], [1.95, top + 0.09, -3.88]], [[-1.95, top, -5.75], [-1.85, top + 0.09, -3.88]], [[1.85, top, -5.75], [1.95, top + 0.09, -3.88]]]) m.block(a, b, K.STEEL);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) m.tube([[s * 1.9, 0.9, -5.6 + i * 0.27], [s * 1.9, top, -5.6 + i * 0.27]], 0.018, K.CHROME, 5);
    // (The front ones go round whoever put their shoulder to them.)
    for (const [x, off, at] of [[1.86, 0, 1], [1.62, 0.02, 1], [1.38, 0.1, 1], [1.14, 0.3, 0.9]]) m.tube([[s * x, 0.9, -3.92], [s * x, 1.5, -3.92], [s * (x + off), 2.1, -3.88 + off * 0.4], [s * (x + off * 0.9), 2.7, -3.88 + off * 0.3], [s * x, 3.2 * at + 0.35 * (1 - at), -3.92], [s * x, top, -3.92]], 0.02, K.CHROME, 5);
    chain(m, s * 1.9, -5.7, top, TALL);
    chain(m, s * 1.9, -3.93, top, TALL);
  }
  yield;
  // The decks: a slab of plate on two engine blocks; two plates that turn, a
  // desk of faders between, a screen, bottles, and the leads going down.
  m.block([-1.25, 1.72, -4.62], [1.25, 1.84, -4.02], K.PLATE);
  for (const s of [-1, 1]) {
    m.block([s * 0.92 - 0.24, 0.9, -4.55], [s * 0.92 + 0.24, 1.72, -4.1], K.RUST);
    for (let i = 0; i < 5; i++) m.block([s * 0.92 - 0.26, 1.0 + i * 0.14, -4.1], [s * 0.92 + 0.26, 1.05 + i * 0.14, -4.06], K.STEEL);
    m.tube([[s * 0.86, 1.84, -4.32], [s * 0.86, 1.88, -4.32]], 0.25, K.DARK, 18);
    const n = 18;
    for (let j = 0; j < n; j += 1) {
      const p = (a) => [[s * 0.86 + Math.cos(a) * 0.23, 1.884, -4.32 - Math.sin(a) * 0.23], [Math.cos(a), Math.sin(a)]];
      const [a, b] = [p((j / n) * Math.PI * 2), p(((j + 1) / n) * Math.PI * 2)];
      m.quad([[s * 0.86, 1.884, -4.32], a[0], b[0], [s * 0.86, 1.884, -4.32]], K.DISC, [[0, 0], a[1], b[1], [0, 0]]);
    }
    m.tube([[s * 0.86 + 0.2, 1.93, -4.5], [s * 0.86 + 0.17, 1.92, -4.3], [s * 0.86 + 0.09, 1.9, -4.22]], 0.008, K.CHROME, 4);
  }
  m.block([-0.46, 1.84, -4.56], [0.46, 1.93, -4.1], K.DARK);
  for (let i = 0; i < 8; i++) { m.block([-0.4 + i * 0.105, 1.93, -4.2 - 0.16 * roll(i, 5)], [-0.36 + i * 0.105, 1.955, -4.16 - 0.16 * roll(i, 5)], i % 3 ? K.CHROME : K.TUBE, { lined: false }); m.tube([[-0.38 + i * 0.105, 1.93, -4.48], [-0.38 + i * 0.105, 1.97, -4.48]], 0.016, i % 2 ? K.TUBE : K.CHROME, 5); }
  m.quad([[-0.62, 1.14, -4.045], [0.62, 1.14, -4.045], [0.62, 1.66, -4.045], [-0.62, 1.66, -4.045]], K.SCREEN, [[0, 0], [1.24, 0], [1.24, 0.52], [0, 0.52]]);
  m.block([-0.67, 1.09, -4.1], [0.67, 1.71, -4.05], K.DARK, { sides: "xXyYZ" });
  m.block([0.98, 1.84, -4.62], [1.22, 1.86, -4.52], K.DARK);
  m.tube([[1.17, 1.84, -4.12, 0.035], [1.17, 1.98, -4.12, 0.035], [1.17, 2.02, -4.12, 0.013], [1.17, 2.07, -4.12, 0.013]], 0.03, K.BOTTLE, 7);
  for (const [x, dx] of [[-0.5, -0.5], [-0.3, -0.9], [0.1, 0.3], [0.4, 0.9], [0.6, 1.3]]) m.tube([[x, 1.74, -4.6], [x + dx * 0.3, 1.2, -4.7], [x + dx, 0.93, -4.9], [x + dx * 1.7, 0.93, -5.5]], 0.018, K.CABLE, 5);
}

function* benches(m) {
  // ---- the wall of what can be had instead: rails, hooks, arms and legs
  for (const y of [2.72, 1.72]) m.tube([[-7.36, y, -3.7], [-7.36, y, 3.4]], 0.022, K.BRASS, 5);
  for (let i = 0; i < 15; i++) {
    const z = -3.55 + i * 0.48;
    m.tube([[-7.36, 2.72, z], [-7.3, 2.68, z], [-7.3, 2.6, z]], 0.01, K.STEEL, 4);
    limbOf(m, [-7.3, 2.6, z], i % 4 === 2, i % 5 === 3 ? K.DARK : K.CHROME, [1, 0], 0.06 + 0.1 * roll(i));
    if (i % 5 === 0) for (const q of [0, 0.05]) m.block([-7.34, 1.5, z + 0.18 + q], [-7.32, 1.68, z + 0.2 + q], K.BLOOD, { lined: false });
  }
  for (let i = 0; i < 11; i++) if (i % 4 !== 3) limbOf(m, [-7.3, 1.66, -3.4 + i * 0.66], false, i % 4 === 1 ? K.HUNG : K.CHROME, [1, 0], 0.05 + 0.1 * roll(i, 3));
  yield;
  for (const [i, z] of BENCHES.entries()) {
    const [x0, x1, z0, z1] = [-6.5, -5.9, z - 0.92, z + 0.92];
    m.block([x0, 0.74, z0], [x1, 0.86, z1], K.LEATHER);
    m.block([x0 - 0.03, 0.68, z0 - 0.03], [x1 + 0.03, 0.745, z1 + 0.03], K.STEEL);
    m.block([-6.32, 0.1, z - 0.24], [-6.08, 0.68, z + 0.24], K.RUST);
    m.block([-6.44, 0, z - 0.45], [-5.96, 0.1, z + 0.45], K.STEEL);
    for (const q of [-0.5, 0.25]) m.tube([[x0 - 0.02, 0.78, z + q], [x0 + 0.03, 1.02, z + q], [-6.31, 1.14, z + q], [-6.09, 1.14, z + q], [x1 - 0.03, 1.02, z + q], [x1 + 0.02, 0.78, z + q]], 0.024, K.BLOOD, 5);
    // What it runs into, under it.
    m.tube([[-5.98, 0, z + 0.62, 0.12], [-5.98, 0.24, z + 0.62, 0.15]], 0.14, K.STEEL, 9);
    m.tube([[-5.98, 0.2, z + 0.62, 0.135], [-5.98, 0.205, z + 0.62, 0.135]], 0.13, K.BLOOD, 9);
    // The lamp on its arm, and the red in its bag.
    m.tube([[-6.95, DECK - 0.15, z - 0.1], [-6.75, 2.75, z + 0.1], [-6.25, 2.62, z + 0.05], [-6.2, 2.34, z]], 0.022, K.CHROME, 6);
    m.tube([[-6.2, 2.36, z, 0.05], [-6.2, 2.3, z, 0.2], [-6.2, 2.25, z, 0.22]], 0.2, K.DARK, 12);
    m.tube([[-6.2, 2.248, z], [-6.2, 2.24, z]], 0.19, K.WHITE, 12);
    m.tube([[-5.86, 0.7, z - 0.86], [-5.86, 1.98, z - 0.86]], 0.014, K.CHROME, 5);
    m.block([-5.93, 1.66, z - 0.88], [-5.79, 1.94, z - 0.84], K.BOTTLE);
    m.tube([[-5.86, 1.66, z - 0.86], [-5.84, 1.3, z - 0.7], [-5.95, 1.08, z - 0.45], [-6.12, 1.12, z - 0.3]], 0.009, K.BLOOD, 4);
    if (i !== 1) {
      // Arms that work by themselves, and where the blade meets.
      m.tube([[-6.75, DECK - 0.1, z + 0.5], [-6.7, 2.4, z + 0.55, 0.06], [-6.35, 2.0, z + 0.3, 0.05]], 0.07, K.STEEL, 7);
      m.ball([-6.35, 2.0, z + 0.3], [0.075, 0.075, 0.075], K.TUBE, 8, 5);
      m.tube([[-6.35, 2.0, z + 0.3, 0.045], [-6.25, 1.5, z + 0.18, 0.035], [-6.22, 1.32, z + 0.16, 0.006]], 0.04, K.CHROME, 6);
    }
    m.block([-7.2, 0.8, z + 0.55], [-6.8, 0.84, z + 1.0], K.STEEL);
    m.tube([[-7.0, 0, z + 0.78], [-7.0, 0.8, z + 0.78]], 0.02, K.CHROME, 5);
    for (let q = 0; q < 5; q++) m.tube([[-7.12, 0.855, z + 0.6 + q * 0.08], [-6.9 + 0.05 * roll(q, i), 0.855, z + 0.6 + q * 0.085]], 0.008, q % 3 ? K.CHROME : K.BLOOD, 4);
  }
  // (Sparks, off the middle one.)
  for (const a of [0, 1]) m.quad(a ? [[-6.2, 1.0, -1.02], [-6.2, 1.0, -0.22], [-6.2, 1.65, -0.22], [-6.2, 1.65, -1.02]] : [[-6.6, 1.0, -0.62], [-5.8, 1.0, -0.62], [-5.8, 1.65, -0.62], [-6.6, 1.65, -0.62]], K.SPARK, [[-1, 0], [1, 0], [1, 1], [-1, 1]]);
  // Somebody's insides, lit up at the end of the row, and what it costs.
  m.block([-7.48, 1.1, 3.55], [-7.38, 2.15, 4.55], K.DARK);
  picture(m, "ribs", [-7.37, 1.62, 4.05], 0.9, "x", K.PIC);
}

function* gallery(m) {
  // ---- the gallery: down the left, and across over the door
  const [y0, y1] = [DECK - 0.16, DECK];
  m.block([-7.5, y0, -4.15], [-5.6, y1, 6], K.STEEL, { sides: "yYXz" });
  m.block([-5.6, y0, 4.5], [7.5, y1, 6], K.STEEL, { sides: "yYz" });
  m.block([-5.62, y0 - 0.05, -4.15], [-5.5, y1 + 0.04, 4.5], K.RUST);
  m.block([-5.6, y0 - 0.05, 4.42], [7.5, y1 + 0.04, 4.54], K.RUST);
  for (const [x, z] of [[-5.62, -3.98], [-5.62, 4.57], [-1.9, 4.55], [1.9, 4.55], [5.6, 4.55]]) {
    girder(m, [x, 0, z], [x, y0, z], 0.075);
    m.block([x - 0.16, 0, z - 0.16], [x + 0.16, 0.03, z + 0.16], K.STEEL);
  }
  for (const [a, b] of [[-3.98, -1.2], [1.8, 4.5]]) m.tube([[-5.6, y0, a], [-5.6, 2.5, (a + b) / 2 + (a < 0 ? -0.9 : 0.9)]], 0.02, K.STEEL, 5);
  for (const x of [-1.9, 1.9, 5.6]) for (const s of [-1, 1]) if (x + s * 0.6 < 7) m.tube([[x, 2.55, 4.55], [x + s * 0.6, y0, 4.55]], 0.022, K.STEEL, 5);
  // Its rail: tube, and mesh between.
  for (const y of [0.55, 1.08]) { m.tube([[-5.56, DECK + y, -4.15], [-5.56, DECK + y, 4.48], [7.45, DECK + y, 4.48]], y > 1 ? 0.034 : 0.018, K.STEEL, 6); }
  for (let z = -4.15; z < 4.6; z += 1.44) m.tube([[-5.56, DECK, z], [-5.56, DECK + 1.08, z]], 0.02, K.STEEL, 5);
  for (let x = -4.1; x < 7.5; x += 1.44) m.tube([[x, DECK, 4.48], [x, DECK + 1.08, 4.48]], 0.02, K.STEEL, 5);
  m.quad([[-5.55, DECK, 4.48], [-5.55, DECK, -4.15], [-5.55, DECK + 1.08, -4.15], [-5.55, DECK + 1.08, 4.48]], K.MESH);
  m.quad([[7.45, DECK, 4.49], [-5.55, DECK, 4.49], [-5.55, DECK + 1.08, 4.49], [7.45, DECK + 1.08, 4.49]], K.MESH);
  yield;
  // What they have hung on it: the hotel's own sign, half of it dead; a skull
  // of a hoarding; red tube under all of it.
  m.block([-1.35, DECK + 0.05, 4.36], [1.35, DECK + 1.0, 4.42], K.DARK);
  picture(m, "hotel", [0, DECK + 0.53, 4.352], 2.45, "Z", K.NEON);
  picture(m, "tag", [-5.485, DECK + 0.58, 0.1], 2.5, "x", K.SPRAY);
  for (const [z, name] of [[-2.9, "skull"], [3.0, "free"]]) picture(m, name, [-5.49, DECK + 0.52, z], 0.68, "x", K.PAPER);
  picture(m, "arm", [4.2, DECK + 0.52, 4.43], 0.66, "Z", K.PAPER);
  for (const [z0, z1] of [[-3.8, -1.0], [-0.6, 1.4], [1.9, 4.2]]) m.tube([[-5.72, y0 - 0.05, z0], [-5.72, y0 - 0.05, z1]], 0.024, K.TUBE, 6);
  for (const [x0, x1] of [[-4.8, -2.3], [2.3, 5.1]]) m.tube([[x0, y0 - 0.05, 4.7], [x1, y0 - 0.05, 4.7]], 0.024, K.TUBE, 6);
  // Up there, against the wall: what is not needed.
  for (const [x, z, s, k] of [[-7.0, -3.4, 0.7, K.RUST], [-7.1, -0.7, 0.55, K.DARK], [-7.0, 2.6, 0.8, K.CABINET], [-3.6, 5.6, 0.7, K.CABINET], [5.9, 5.5, 0.85, K.RUST]]) m.block([x - s / 2, DECK, z - s / 2], [x + s / 2, DECK + s * 0.9, z + s / 2], k);
  // A ladder, for whoever is let up it.
  for (const z of [-4.22, -3.84]) m.tube([[-5.4, 0, z], [-5.4, DECK + 0.9, z]], 0.02, K.STEEL, 5);
  for (let i = 0; i < 9; i++) m.tube([[-5.4, 0.3 + i * 0.34, -4.22], [-5.4, 0.3 + i * 0.34, -3.84]], 0.014, K.STEEL, 4);
}

function* bar(m) {
  // ---- the front desk: plate welded over it, a tube at its foot
  const [x0, x1, z0, z1] = [5.55, 6.2, -3.2, 2.7];
  m.block([x0 + 0.1, 0, z0], [x1, 1.02, z1], K.PLATE, { sides: "xXzZ" });
  for (let i = 0; i < 8; i++) { const z = z0 + 0.1 + i * 0.72; m.block([x0 + 0.05 - 0.02 * (i % 3), 0.18 + 0.05 * (i % 2), z], [x0 + 0.1, 0.96 - 0.06 * (i % 3), z + 0.66], i % 4 === 2 ? K.RUST : K.PLATE, { sides: "xzZyY" }); }
  m.block([x0 - 0.06, 1.02, z0 - 0.06], [x1 + 0.04, 1.09, z1 + 0.06], K.STEEL);
  m.tube([[x0 + 0.03, 0.09, z0], [x0 + 0.03, 0.09, z1]], 0.022, K.TUBE, 5);
  m.tube([[x0 - 0.05, 0.98, z0], [x0 - 0.05, 0.98, z1]], 0.014, K.WHITE, 5);
  m.tube([[x0 - 0.12, 0.26, z0], [x0 - 0.12, 0.26, z1]], 0.022, K.BRASS, 6);
  for (const [i, z] of STOOLS.entries()) {
    m.tube([[5.12, 0, z, 0.17], [5.12, 0.03, z, 0.15]], 0.16, K.STEEL, 10);
    m.tube([[5.12, 0.03, z], [5.12, 0.72, z]], 0.024, K.CHROME, 6);
    m.tube([[5.12, 0.71, z, 0.15], [5.12, 0.75, z, 0.18], [5.12, 0.78, z, 0.17]], 0.17, i === 3 ? K.RUST : K.LEATHER, 11);
    m.tube([[5.12, 0.3, z - 0.12], [5.12, 0.3, z + 0.12]], 0.012, K.CHROME, 4);
  }
  // On it: what is being drunk, a bell, a hand that somebody left.
  const bottle = (x, y, z, k = K.BOTTLE, s = 1, n = 5) => m.tube([[x, y, z, 0.036 * s], [x, y + 0.15 * s, z, 0.036 * s], [x, y + 0.19 * s, z, 0.013 * s], [x, y + 0.25 * s, z, 0.013 * s]], 0.03, k, n);
  bottle(5.76, 1.09, -0.42, K.BOTTLE, 1.35, 9);
  m.quad([[5.708, 1.13, -0.46], [5.708, 1.13, -0.38], [5.708, 1.25, -0.38], [5.708, 1.25, -0.46]], K.PIC, cornersOf(CUTS, "label"));
  for (const [x, z] of [[5.72, -2.1], [5.8, -1.05], [5.7, 0.0], [5.78, 1.32], [5.86, 1.44]]) { m.tube([[x, 1.09, z, 0.026], [x, 1.17, z, 0.032]], 0.03, K.CHROME, 7); m.tube([[x, 1.171, z], [x, 1.174, z]], 0.028, K.BLOOD, 7); }
  bottle(5.98, 1.09, -1.62);
  bottle(5.92, 1.09, 0.8);
  m.tube([[5.78, 1.09, 2.5, 0.075], [5.78, 1.105, 2.5, 0.075], [5.78, 1.14, 2.5, 0.06], [5.78, 1.165, 2.5, 0.02], [5.78, 1.185, 2.5, 0.012]], 0.07, K.BRASS, 11);
  m.tube([[5.9, 1.12, -2.75, 0.04], [5.8, 1.12, -2.68, 0.045]], 0.04, K.CHROME, 6);
  for (let i = 0; i < 4; i++) m.tube([[5.79, 1.12, -2.72 + i * 0.028, 0.012], [5.72, 1.15, -2.73 + i * 0.034, 0.011], [5.68, 1.1, -2.735 + i * 0.036, 0.008]], 0.01, K.CHROME, 4);
  yield;
  // Behind it, the holes the keys were kept in, with bottles in them.
  m.block([7.08, 0.95, -3.0], [7.48, 1.0, 2.5], K.BRASS);
  m.quad([[7.44, 1.0, -3.0], [7.44, 1.0, 2.5], [7.44, 2.62, 2.5], [7.44, 2.62, -3.0]], K.BLOOD);
  for (let i = 0; i <= 11; i++) m.block([7.1, 1.0, -3.0 + i * 0.5 - 0.015], [7.44, 2.6, -3.0 + i * 0.5 + 0.015], K.BRASS, { sides: "xzZ" });
  for (let j = 0; j <= 4; j++) m.block([7.1, 0.98 + j * 0.405, -3.0], [7.44, 1.01 + j * 0.405, 2.5], K.BRASS, { sides: "xyY" });
  for (let j = 0; j < 4; j++) for (let i = 0; i < 11; i++) {
    const [z, y, q] = [-2.75 + i * 0.5, 1.01 + j * 0.405, roll(i * 5 + j, 2)];
    if (q > 0.86) { m.tube([[7.12, y + 0.28, z], [7.11, y + 0.2, z], [7.11, y + 0.1, z + 0.01]], 0.012, K.CHROME, 4); continue; }
    for (const s of q > 0.4 ? [-0.11, 0.04] : [0]) bottle(7.24, y, z + s, q > 0.62 && s > 0 ? K.CHROME : K.BOTTLE, 0.95 + 0.25 * roll(i + j * 11, 4));
  }
  m.block([7.0, 2.62, -1.75], [7.12, 3.0, 1.25], K.DARK);
  picture(m, "desk", [6.992, 2.81, -0.25], 2.2, "X", K.PIC);
  m.tube([[7.0, 2.58, -1.75], [7.0, 2.58, 1.25]], 0.018, K.TUBE, 5);
  // Two taps, off something the shape of a heart.
  for (const z of [-1.0, -0.75]) m.tube([[6.02, 1.09, z], [6.02, 1.5, z], [5.96, 1.56, z], [5.84, 1.54, z], [5.82, 1.46, z]], 0.02, K.CHROME, 6);
  m.ball([6.02, 1.62, -0.875], [0.09, 0.12, 0.13], K.BOTTLE, 10, 7);
}

function* byTheDoor(m) {
  // ---- the way out: two leaves of steel, and the hotel's brass round them
  m.block([-0.95, 0, 5.88], [0.95, 2.35, 5.97], K.PLATE);
  m.block([-0.012, 0, 5.86], [0.012, 2.35, 5.89], K.WHITE, { lined: false });
  for (const s of [-1, 1]) { m.block([s * 1.02 - 0.07, 0, 5.82], [s * 1.02 + 0.07, 2.5, 6], K.BRASS); m.tube([[s * 0.16, 0.9, 5.84], [s * 0.16, 1.5, 5.84]], 0.022, K.CHROME, 6); }
  m.block([-1.09, 2.35, 5.82], [1.09, 2.5, 6], K.BRASS);
  picture(m, "hazard", [-0.5, 0.45, 5.87], 0.8, "Z", K.PIC);
  picture(m, "hazard", [0.5, 0.45, 5.87], 0.8, "Z", K.PIC);
  // The names, on a plate bolted over the hotel's mirror; candles under it.
  m.block([2.7, 0.62, 5.93], [4.8, 2.92, 5.99], K.BRASS);
  picture(m, "names", [3.75, 1.77, 5.92], 1.66, "Z", K.PIC);
  m.block([2.95, 0.4, 5.72], [4.55, 0.45, 6], K.STEEL);
  for (let i = 0; i < 9; i++) { const [x, h] = [3.05 + i * 0.175, 0.05 + 0.13 * roll(i, 8)]; m.tube([[x, 0.45, 5.84], [x, 0.45 + h, 5.84]], 0.024, i % 3 ? K.BLOOD : K.CHROME, 6); m.quad([[x + 0.02, 0.45 + h, 5.84], [x - 0.02, 0.45 + h, 5.84], [x - 0.02, 0.53 + h, 5.84], [x + 0.02, 0.53 + h, 5.84]], K.FIRE, [[-1, 0], [1, 0], [1, 1], [-1, 1]]); }
  yield;
  // A drum with a fire in it, as outside.
  const [fx, fz] = [-2.3, 5.32];
  m.tube([[fx, 0, fz], [fx, 0.86, fz]], 0.29, K.RUST, 14);
  for (const y of [0.03, 0.3, 0.57, 0.84]) m.tube([[fx, y, fz], [fx, y + 0.04, fz]], 0.31, K.STEEL, 14);
  for (const [cx, cz] of [[1, 0], [0, 1], [0.7, 0.7]]) m.quad([[fx - cx * 0.34, 0.84, fz - cz * 0.34], [fx + cx * 0.34, 0.84, fz + cz * 0.34], [fx + cx * 0.34, 1.75, fz + cz * 0.34], [fx - cx * 0.34, 1.75, fz - cz * 0.34]], K.FIRE, [[-1, 0], [1, 0], [1, 1], [-1, 1]]);
  // The porter's trolley: brass hoops, and nobody's luggage.
  const [tx0, tx1, tz0, tz1] = [-4.9, -3.5, 5.02, 5.65];
  m.block([tx0, 0.2, tz0], [tx1, 0.28, tz1], K.BLOOD);
  for (const x of [tx0 + 0.06, tx1 - 0.06]) for (const z of [tz0 + 0.06, tz1 - 0.06]) m.tube([[x, 0.09, z - 0.02], [x, 0.09, z + 0.02]], 0.09, K.DARK, 9);
  for (const z of [tz0 + 0.05, tz1 - 0.05]) m.tube([[tx0 + 0.05, 0.28, z], [tx0 + 0.05, 1.45, z], [tx0 + 0.22, 1.78, z], [(tx0 + tx1) / 2, 1.88, z], [tx1 - 0.22, 1.78, z], [tx1 - 0.05, 1.45, z], [tx1 - 0.05, 0.28, z]], 0.02, K.BRASS, 6);
  m.tube([[(tx0 + tx1) / 2, 1.88, tz0 + 0.05], [(tx0 + tx1) / 2, 1.88, tz1 - 0.05]], 0.02, K.BRASS, 6);
  m.block([-4.75, 0.28, 5.12], [-4.12, 0.7, 5.56], K.LEATHER);
  m.block([-4.05, 0.28, 5.15], [-3.62, 0.56, 5.55], K.RUST);
  for (let i = 0; i < 5; i++) limbOf(m, [-4.7 + i * 0.26, 1.62, 5.34], i === 1, i === 3 ? K.DARK : K.CHROME, [0, -1], 0.08);
  m.ball([-3.84, 0.68, 5.35], [0.1, 0.13, 0.11], K.CHROME, 10, 7);
  for (const s of [-0.036, 0.036]) m.ball([-3.84 + s, 0.7, 5.25], [0.019, 0.019, 0.019], K.TUBE, 6, 4);
  yield;
  // The cold box: what is kept, in rows, and lit; crates; cable on the floor.
  m.block([-7.45, 0, 4.98], [-5.78, 2.15, 5.98], K.STEEL);
  m.quad([[-5.77, 0.3, 5.9], [-5.77, 0.3, 5.06], [-5.77, 2.0, 5.06], [-5.77, 2.0, 5.9]], K.BLOOD);
  m.quad([[-5.86, 0.25, 4.97], [-7.36, 0.25, 4.97], [-7.36, 2.0, 4.97], [-5.86, 2.0, 4.97]], K.BLOOD);
  for (let j = 0; j < 3; j++) { m.block([-7.36, 0.3 + j * 0.56, 4.9], [-5.86, 0.33 + j * 0.56, 4.97], K.CHROME); for (let i = 0; i < 6; i++) if (roll(i + j * 6, 9) > 0.2) m.tube([[-7.22 + i * 0.245, 0.33 + j * 0.56, 4.9, 0.07], [-7.22 + i * 0.245, 0.6 + j * 0.56, 4.9, 0.07], [-7.22 + i * 0.245, 0.63 + j * 0.56, 4.9, 0.05]], 0.07, i % 3 === j ? K.CHROME : K.BOTTLE, 8); }
  for (const [x0, y0, z0, s] of [[6.3, 0, 4.75, 0.8], [6.38, 0.72, 4.85, 0.62]]) {
    m.block([x0, y0, z0], [x0 + s, y0 + s * 0.9, z0 + s], K.RUST);
    picture(m, "crate", [x0 + s / 2, y0 + s * 0.45, z0 - 0.006], s * 0.78, "Z", K.PIC);
  }
  for (const [z, name] of [[3.9, "free"], [3.3, "skull"]]) picture(m, name, [7.485, 1.75, z], 0.52, "X", K.PAPER);
  picture(m, "arm", [1.62, 1.75, 5.985], 0.52, "Z", K.PAPER);
  picture(m, "rent", [-4.4, 2.42, 5.985], 2.0, "Z", K.SPRAY);
  picture(m, "skin", [7.32, 3.36, 0.45], 1.7, "X", K.SPRAY);
  for (const pts of [[[-2.8, 0.02, -4.1], [-4.4, 0.02, -3.75], [-5.2, 0.02, -2.0], [-5.45, 0.02, 0.6], [-6.4, 0.02, 0.6]], [[2.8, 0.02, -4.0], [4.5, 0.02, -3.85], [5.45, 0.02, -3.5], [7.3, 0.02, -3.6]], [[4.1, 0.02, 3.65], [4.8, 0.02, 4.1], [6.1, 0.02, 4.2], [7.3, 0.02, 4.3]]]) m.tube(pts, 0.02, K.CABLE, 5);
}

export function* totentanzRoom(at) {
  const m = build(at);
  for (const part of [shell, stage, benches, gallery, bar, byTheDoor]) {
    yield* part(m);
    yield;
  }
  return m.done();
}
