// src/world/inside/studio-model.js: Jimmy Kurosaki's studio, and one of the two
// drones that mind it: the chair with its straps, two arms with a panel of light
// on each, the wall of light, the shelves, a desk of screens, the stairs.
import { build } from "./kit.js";
import { BREAKER, CHAIR, DESK, HALL, HITS_, LIGHT, STAIRS, TAPE } from "./studio-places.js";

export const KINDS = ["WALL", "FLOOR", "CEIL", "BEAM", "LIGHT", "PANEL", "CHAIR", "PAD", "STRAP", "SHELF", "CASES", "STRIP", "STEP", "LIME", "DESK", "SCREEN", "KEYS", "POSTER", "BOX", "LEVER", "CABLE", "TAPE", "DOOR", "HULL", "EYE", "BEAMER", "ROTOR", "WREATH", "LENS", "CRATE", "FACE", "SHOT", "HIT", "NEEDLE"];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const roll = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };

/** What hangs on the walls (studio.js paints them): [wall, along, y, wide, tall]. */
export const POSTERS = { runners: ["e", 2.35, 2.05, 1.15, 1.65], death: ["e", 3.85, 2.05, 1.15, 1.65], alive: ["s", 3.98, 2.2, 0.86, 1.3] };

export function* studioModel(at, cutOf) {
  const m = build(at);
  const { x: X, z0: Z0, z1: Z1, tall: H } = HALL;
  const floor = (y, x0, x1, z0, z1, k) => m.quad([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], k);
  floor(0, -X, X, Z0, Z1, K.FLOOR);
  m.quad([[-X, H, Z0], [X, H, Z0], [X, H, Z1], [-X, H, Z1]], K.CEIL);
  m.quad([[-X, 0, Z0], [X, 0, Z0], [X, H, Z0], [-X, H, Z0]], K.WALL);
  m.quad([[X, 0, Z1], [-X, 0, Z1], [-X, H, Z1], [X, H, Z1]], K.WALL);
  m.quad([[-X, 0, Z1], [-X, 0, Z0], [-X, H, Z0], [-X, H, Z1]], K.WALL);
  m.quad([[X, 0, Z0], [X, 0, Z1], [X, H, Z1], [X, H, Z0]], K.WALL);
  // Beams over it, and ducts.
  for (const z of [-4.2, -1.4, 1.4, 4.2]) m.block([-X, H - 0.42, z - 0.13], [X, H - 0.02, z + 0.13], K.BEAM, { sides: "yzZ" });
  for (const [x, y, r] of [[-2.9, H - 0.62, 0.17], [-2.4, H - 0.56, 0.09], [3.7, H - 0.64, 0.21]]) { m.tube([[x, y, Z0], [x, y, Z1]], r, K.BEAM, 12); for (const z of [-5, -2.2, 0.6, 3.4]) m.tube([[x, y, z], [x, y, z + 0.1]], r + 0.03, K.BEAM, 12); }
  for (const [x, z] of [[-X + 0.2, Z1 - 0.2], [X - 0.2, Z1 - 0.2], [4.35, Z0 + 0.2], [LIGHT.x + 0.32, Z1 - 0.2], [-LIGHT.x - 0.32, Z1 - 0.2]]) m.block([x - 0.2, 0, z - 0.2], [x + 0.2, H, z + 0.2], K.BEAM, { sides: "xXzZ" });
  yield;
  // The wall of light: a frame, six boxes by three.
  const { x: L, y0, y1, z: LZ } = LIGHT;
  m.quad([[L, y0, LZ - 0.02], [-L, y0, LZ - 0.02], [-L, y1, LZ - 0.02], [L, y1, LZ - 0.02]], K.LIGHT, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  for (let i = 0; i <= 6; i++) { const x = -L + (i / 6) * L * 2; m.block([x - 0.045, y0, LZ - 0.12], [x + 0.045, y1, LZ], K.BEAM, { sides: "xXz" }); }
  for (let i = 0; i <= 3; i++) { const y = y0 + (i / 3) * (y1 - y0); m.block([-L, y - 0.045, LZ - 0.14], [L, y + 0.045, LZ], K.BEAM, { sides: "yYz" }); }
  yield;
  // ---- the chair
  const { x: cx, z: cz, seat } = CHAIR;
  m.tube([[cx, 0, cz, 0.44], [cx, 0.05, cz, 0.42], [cx, 0.09, cz, 0.16]], 0.4, K.CHAIR, 18);
  m.tube([[cx, 0.05, cz], [cx, seat - 0.12, cz]], 0.1, K.CHAIR, 12);
  m.block([cx - 0.3, seat - 0.16, cz - 0.34], [cx + 0.3, seat - 0.08, cz + 0.42], K.CHAIR);
  m.block([cx - 0.27, seat - 0.08, cz - 0.28], [cx + 0.27, seat - 0.005, cz + 0.4], K.PAD);
  m.slab([cx, seat - 0.08, cz - 0.29], [cx, seat + 0.72, cz - 0.5], 0.52, 0.09, K.CHAIR);
  for (let i = 0; i < 4; i++) m.slab([cx, seat + 0.0 + i * 0.17, cz - 0.235 - i * 0.0445], [cx, seat + 0.155 + i * 0.17, cz - 0.275 - i * 0.0445], 0.42, 0.06, K.PAD);
  m.slab([cx, seat - 0.1, cz + 0.43], [cx, 0.13, cz + 0.62], 0.36, 0.05, K.CHAIR);
  m.block([cx - 0.24, 0.08, cz + 0.5], [cx + 0.24, 0.12, cz + 0.86], K.CHAIR);
  // The rest for his head, and what holds it.
  m.slab([cx, seat + 0.68, cz - 0.5], [cx, seat + 0.98, cz - 0.44], 0.17, 0.05, K.CHAIR);
  for (const s of [-1, 1]) {
    m.tube([[cx + s * 0.07, seat + 0.9, cz - 0.47], [cx + s * 0.145, seat + 0.9, cz - 0.45], [cx + s * 0.155, seat + 0.9, cz - 0.36]], 0.018, K.CHAIR, 8);
    // An arm of it, a pad, and two straps, shut.
    const [a, b] = [cx + s * 0.29, cx + s * 0.4].sort((u, v) => u - v);
    m.block([a, seat + 0.17, cz - 0.3], [b, seat + 0.225, cz + 0.36], K.CHAIR);
    m.block([a + 0.02, seat - 0.12, cz + 0.1], [b - 0.02, seat + 0.17, cz + 0.18], K.CHAIR, { sides: "xXzZ" });
    for (const z of [-0.02, 0.2]) m.tube([[cx + s * 0.345 - 0.075, seat + 0.2, cz + z], [cx + s * 0.345 - 0.062, seat + 0.315, cz + z], [cx + s * 0.345, seat + 0.345, cz + z], [cx + s * 0.345 + 0.062, seat + 0.315, cz + z], [cx + s * 0.345 + 0.075, seat + 0.2, cz + z]], 0.024, K.STRAP, 6);
  }
  m.tube([[cx - 0.27, seat + 0.42, cz - 0.24], [cx - 0.19, seat + 0.42, cz - 0.02], [cx, seat + 0.41, cz + 0.035], [cx + 0.19, seat + 0.42, cz - 0.02], [cx + 0.27, seat + 0.42, cz - 0.24]], 0.03, K.STRAP, 6);
  yield;
  // Two arms down out of the ceiling, each with a panel of small lamps, close to
  // whoever sits there.
  for (const s of [-1, 1]) {
    const [px, py, pz] = [cx + s * 0.86, seat + 0.7, cz + 1.42];
    const joints = [[cx + s * 1.9, H - 0.4, cz + 0.7], [cx + s * 2.0, 2.9, cz + 0.8], [cx + s * 1.55, 1.95, cz + 1.15], [px + s * 0.2, py + 0.12, pz + 0.12]];
    m.tube(joints.slice(0, 2), 0.05, K.BEAM, 10);
    m.tube(joints.slice(1, 3), 0.042, K.BEAM, 10);
    m.tube(joints.slice(2, 4), 0.034, K.BEAM, 10);
    for (const j of joints.slice(1, 3)) m.ball(j, [0.085, 0.085, 0.085], K.CHAIR, 10, 6);
    m.tube([joints[1], [joints[1][0] - s * 0.1, 2.4, joints[1][2] + 0.2], [joints[2][0] + s * 0.12, 1.7, joints[2][2] + 0.1], [px + s * 0.24, py - 0.2, pz + 0.2], [px + s * 0.1, py - 0.12, pz + 0.06]], 0.014, K.CABLE, 6);
    // (Turned in and back, at his face.)
    const [ux, uz] = [Math.cos(0.62), s * Math.sin(0.62)]; // along its width
    const at_ = (u, v, d) => [px + ux * u + Math.sin(0.62) * -s * d * 1, py + v, pz + uz * u * -1 - Math.cos(0.62) * d];
    const [w, h] = [0.25, 0.135];
    const face = (d, k, t, rev) => { const q = [at_(w, -h, d), at_(-w, -h, d), at_(-w, h, d), at_(w, h, d)]; (t ? m.quad : m.face)(rev ? q.reverse() : q, k, t); };
    face(0.0, K.PANEL, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    face(-0.07, K.CHAIR, null, true);
    for (const [a, b] of [[[w, -h], [w, h]], [[-w, h], [-w, -h]], [[w, h], [-w, h]], [[-w, -h], [w, -h]]]) m.face([at_(...a, 0.02), at_(...a, -0.07), at_(...b, -0.07), at_(...b, 0.02)], K.CHAIR);
  }
  yield;
  // ---- the shelves: all of the left wall, and behind him up to the stairs
  const bay = (a, b, put) => {
    for (const y of [0.18, 0.86, 1.54, 2.22, 2.9, 3.58]) {
      put([a, y - 0.03, 0], [b, y, 0.42], K.SHELF);
      put([a, y - 0.05, 0.4], [b, y - 0.028, 0.435], K.STRIP, true);
    }
    for (let x = a; x <= b + 0.01; x += (b - a) / Math.max(1, Math.round((b - a) / 1.9))) put([x - 0.025, 0, 0], [x + 0.025, 3.66, 0.42], K.SHELF);
  };
  bay(-5.3, 4.1, ([a, b, c], [d, e, f], k, small) => m.block([-X + c, b, a], [-X + f, e, d], k, { sides: small ? "XyY" : "XYyzZ", lined: !small }));
  bay(-6.4, 4.1, ([a, b, c], [d, e, f], k, small) => m.block([a, b, Z0 + c], [d, e, Z0 + f], k, { sides: small ? "ZyY" : "ZYyxX", lined: !small }));
  for (let i = 0; i < 5; i++) {
    const y = 0.18 + i * 0.68;
    m.quad([[-X + 0.34, y, 4.1], [-X + 0.34, y, -5.3], [-X + 0.34, y + 0.5, -5.3], [-X + 0.34, y + 0.5, 4.1]], K.CASES, [[0, i], [9.4, i], [9.4, i + 0.999], [0, i + 0.999]]);
    m.quad([[-6.4, y, Z0 + 0.34], [4.1, y, Z0 + 0.34], [4.1, y + 0.5, Z0 + 0.34], [-6.4, y + 0.5, Z0 + 0.34]], K.CASES, [[20, i], [30.5, i], [30.5, i + 0.999], [20, i + 0.999]]);
  }
  yield;
  // One of them faces out, by itself, with a lamp on it.
  const [tx, ty, tz] = TAPE;
  m.block([tx - 0.24, ty - 0.215, tz - 0.42], [tx + 0.02, ty + 0.3, tz + 0.42], K.SHELF, { sides: "XyYzZ" });
  m.quad([[tx + 0.045, ty - 0.19, tz + 0.15], [tx + 0.045, ty - 0.19, tz - 0.15], [tx + 0.04, ty + 0.23, tz - 0.15], [tx + 0.04, ty + 0.23, tz + 0.15]], K.TAPE, cutOf("tape"));
  m.block([tx + 0.02, ty - 0.2, tz - 0.155], [tx + 0.044, ty + 0.236, tz + 0.155], K.SHELF, { sides: "yYzZ" });
  m.block([tx - 0.02, ty + 0.3, tz - 0.2], [tx + 0.12, ty + 0.33, tz + 0.2], K.STRIP, { lined: false });
  // ---- the desk, and what he watches
  const { x0, x1, z: dz } = DESK;
  m.block([x0, 0.72, dz], [x1, 0.78, Z1], K.DESK, { sides: "xXyYz" });
  for (const x of [x0 + 0.05, x1 - 0.1]) m.block([x, 0, dz + 0.08], [x + 0.06, 0.72, Z1], K.DESK, { sides: "xXz" });
  m.block([x0 + 0.6, 0.78, dz + 0.1], [x1 - 0.7, 0.81, dz + 0.36], K.KEYS);
  m.tube([[x1 - 0.35, 0.8, dz + 0.25], [x1 - 0.35, 0.83, dz + 0.25]], 0.13, K.KEYS, 20);
  const screens = [[x0 + 0.02, 0.98, 0.92, 0.52], [x0 + 0.98, 0.98, 0.92, 0.52], [x0 + 1.94, 0.98, 0.76, 0.43], [x0 + 0.02, 1.56, 0.92, 0.52], [x0 + 0.98, 1.56, 1.24, 0.7]];
  screens.forEach(([x, y, w, h], i) => {
    m.block([x - 0.03, y - 0.03, Z1 - 0.26], [x + w + 0.03, y + h + 0.03, Z1 - 0.2], K.DESK, { sides: "xXyYz" });
    m.quad([[x + w, y, Z1 - 0.265], [x, y, Z1 - 0.265], [x, y + h, Z1 - 0.265], [x + w, y + h, Z1 - 0.265]], K.SCREEN, [[i * 2, 0], [i * 2 + 1, 0], [i * 2 + 1, 1], [i * 2, 1]]);
  });
  // A stool before it; cans; crates by the wall.
  m.tube([[-5.0, 0, 4.3, 0.24], [-5.0, 0.04, 4.3, 0.22], [-5.0, 0.06, 4.3, 0.04], [-5.0, 0.44, 4.3, 0.04]], 0.2, K.CHAIR, 12);
  m.tube([[-5.0, 0.44, 4.3], [-5.0, 0.52, 4.3]], 0.22, K.PAD, 16);
  for (let i = 0; i < 7; i++) m.tube([[x0 + 0.3 + roll(i) * 2.0, 0.78, dz + 0.42 + roll(i + 9) * 0.16], [x0 + 0.3 + roll(i) * 2.0, 0.9, dz + 0.42 + roll(i + 9) * 0.16]], 0.032, i % 3 ? K.LEVER : K.CRATE, 10);
  for (const [x, y, z, w, h, d] of [[3.55, 0, -5.0, 0.9, 0.55, 0.7], [3.6, 0.55, -4.95, 0.66, 0.42, 0.55], [6.2, 0, 3.0, 0.75, 0.6, 1.1], [6.3, 0.6, 3.2, 0.6, 0.36, 0.7]]) m.block([x - w / 2, y, z - d / 2], [x + w / 2, y + h, z + d / 2], K.CRATE);
  yield;
  // ---- the stairs, up to where they came in
  const { x0: a, x1: b, z0: s0, step, rise, count } = STAIRS;
  for (let i = 0; i < count; i++) {
    const [z, y] = [s0 - i * step, i * rise];
    m.block([a, y + rise - 0.05, z - step - 0.02], [b, y + rise, z], K.STEP, { sides: "ZYyx" });
    m.quad([[a, y, z - 0.03], [b, y, z - 0.03], [b, y + rise - 0.05, z - 0.03], [a, y + rise - 0.05, z - 0.03]], K.STEP);
    m.block([a, y + rise - 0.012, z - 0.03], [b, y + rise + 0.006, z + 0.006], K.LIME, { lined: false, sides: "ZY" });
  }
  m.slab([a - 0.05, 0.1, s0 + 0.1], [a - 0.05, count * rise + 0.1, s0 - count * step], 0.06, 0.3, K.BEAM);
  m.tube([[a - 0.05, 0, s0 + 0.12], [a - 0.05, 1.0, s0 + 0.12], [a - 0.05, count * rise + 1.0, s0 - count * step]], 0.028, K.BEAM, 8);
  m.quad([[a, count * rise - 0.05, Z0 + 0.04], [b, count * rise - 0.05, Z0 + 0.04], [b, H, Z0 + 0.04], [a, H, Z0 + 0.04]], K.DOOR, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  yield;
  // ---- the breaker, and everything that hangs on it
  const [bx, by, bz] = BREAKER;
  m.block([bx - 0.36, by - 0.5, bz - 0.2], [bx + 0.36, by + 0.5, bz], K.BOX);
  m.block([bx - 0.05, by - 0.16, bz - 0.24], [bx + 0.05, by + 0.2, bz - 0.2], K.BEAM);
  m.block([bx - 0.03, by + 0.02, bz - 0.36], [bx + 0.03, by + 0.09, bz - 0.22], K.BEAM);
  m.tube([[bx - 0.14, by + 0.055, bz - 0.38], [bx + 0.14, by + 0.055, bz - 0.38]], 0.036, K.LEVER, 10);
  for (let i = 0; i < 6; i++) m.tube([[bx - 0.25 + i * 0.1, by - 0.5, bz - 0.1], [bx - 0.25 + i * 0.1, 0.3, bz - 0.12], [bx - 0.4 + i * 0.06, 0.04, bz - 0.4 - i * 0.07], [2.6 - i * 0.1, 0.03, 3.4 - i * 0.05], [0.8 + i * 0.07, 0.03, 0.8 + 0.3 * Math.sin(i)], [0.35 - i * 0.09, 0.04, cz + 0.2]], 0.024 + 0.008 * (i % 3), K.CABLE, 6);
  for (let i = 0; i < 4; i++) m.tube([[bx - 0.2 + i * 0.13, by + 0.5, bz - 0.08], [bx - 0.2 + i * 0.13, H, bz - 0.08]], 0.03, K.CABLE, 6);
  HITS_.forEach(([x, y, z], i) => {
    const r = 0.34;
    const t = [[i * 4 - 1, -1], [i * 4 + 1, -1], [i * 4 + 1, 1], [i * 4 - 1, 1]];
    if (y) m.quad([[x + r, y - r, z - 0.015], [x - r, y - r, z - 0.015], [x - r, y + r, z - 0.015], [x + r, y + r, z - 0.015]], K.HIT, t);
    else {
      m.quad([[x - r * 0.6, 0.012, z + r * 0.6], [x + r * 0.6, 0.012, z + r * 0.6], [x + r * 0.6, 0.012, z - r * 0.6], [x - r * 0.6, 0.012, z - r * 0.6]], K.HIT, t);
      // (On the floor it stands up as well: what comes off it.)
      m.quad([[x - r, -0.12, z], [x + r, -0.12, z], [x + r, 0.9, z], [x - r, 0.9, z]], K.HIT, [[i * 4 + 200 - 1, -0.3], [i * 4 + 200 + 1, -0.3], [i * 4 + 200 + 1, 1.4], [i * 4 + 200 - 1, 1.4]]);
    }
  });
  for (const [name, [wall, u, y, w, h]] of Object.entries(POSTERS)) {
    const t = cutOf(name);
    if (wall === "e") m.face([[X - 0.02, y - h / 2, u - w / 2], [X - 0.02, y - h / 2, u + w / 2], [X - 0.02, y + h / 2, u + w / 2], [X - 0.02, y + h / 2, u - w / 2]], K.POSTER, t);
    else m.face([[u + w / 2, y - h / 2, Z1 - 0.02], [u - w / 2, y - h / 2, Z1 - 0.02], [u - w / 2, y + h / 2, Z1 - 0.02], [u + w / 2, y + h / 2, Z1 - 0.02]], K.POSTER, t);
  }
  return m.done();
}

/** The wreath he has on (shown while it is on him): round the head at `head`
 *  ([x, y, z], the chin), a plate over one eye, arms to the other. */
export function wreathModel(at) {
  const m = build(at);
  const ring = (y, r, w, k, a0 = 0, a1 = Math.PI * 2, n = 18) => m.tube(Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [Math.sin(a) * r[0], y, -0.004 + Math.cos(a) * r[1]]; }), w, k, 6);
  ring(0.142, [0.1, 0.126], 0.0115, K.WREATH, 0.35, Math.PI * 2 - 1.05);
  ring(0.108, [0.098, 0.122], 0.008, K.WREATH, 0.9, Math.PI * 2 - 0.9);
  for (const s of [-1, 1]) {
    m.block([s * 0.092 - 0.014, 0.06, -0.055], [s * 0.092 + 0.014, 0.17, 0.04], K.WREATH);
    m.block([s * 0.107 - 0.008, 0.085, -0.03], [s * 0.107 + 0.008, 0.125, 0.015], K.LENS, { lined: false });
  }
  // Over his right eye a plate; under the left a bracket, that keeps it open.
  m.slab([-0.036, 0.083, 0.109], [-0.036, 0.137, 0.115], 0.062, 0.014, K.WREATH);
  m.slab([-0.036, 0.094, 0.118], [-0.036, 0.124, 0.122], 0.04, 0.006, K.LENS);
  m.tube([[0.094, 0.1, 0.03], [0.082, 0.084, 0.075], [0.055, 0.078, 0.1], [0.03, 0.082, 0.112]], 0.0055, K.WREATH, 6);
  m.tube([[0.094, 0.14, 0.03], [0.08, 0.146, 0.074], [0.05, 0.146, 0.102], [0.03, 0.14, 0.112]], 0.0055, K.WREATH, 6);
  // And what it does to his face: the eye it holds open, and his mouth.
  m.quad([[-0.027, 0.02, 0.0975], [0.027, 0.02, 0.0975], [0.027, 0.064, 0.0975], [-0.027, 0.064, 0.0975]], K.FACE, [[-1, -1], [1, -1], [1, 1], [-1, 1]]);
  m.quad([[0.012, 0.09, 0.1005], [0.06, 0.09, 0.0845], [0.06, 0.13, 0.0845], [0.012, 0.13, 0.1005]], K.FACE, [[4, -1], [6, -1], [6, 1], [4, 1]]);
  for (let i = 0; i < 5; i++) m.tube([[-0.05 + i * 0.025, 0.15, -0.125], [-0.06 + i * 0.03, 0.11, -0.2], [-0.05 + i * 0.03, -0.1, -0.27], [-0.1 + i * 0.05, -0.5, -0.33]], 0.008, K.CABLE, 5);
  return m.done();
}

/** Tanaka's needles, in the air: out of both his palms, at everybody. */
export function needlesModel(at, from, to) {
  const m = build(at);
  for (let i = 0; i < 34; i++) {
    const a = from.map((v, j) => v + (j === 2 ? (i % 2 ? 0.3 : -0.3) : 0) + 0.06 * (roll(i * 3 + j) - 0.5));
    const b = to.map((v, j) => v + [0.2, 0.9, 1.9][j] * (roll(i * 5 + j + 200) - 0.5));
    const d = b.map((v, j) => v - a[j]);
    const l = Math.hypot(...d);
    const go = 0.12 + 0.8 * roll(i + 700);
    const p = (t) => a.map((v, j) => v + (d[j] / l) * t);
    m.tube([[...p(l * go), 0.0025], [...p(l * go + 0.13), 0.006], [...p(l * go + 0.2), 0.001]], 0.005, K.NEEDLE, 5);
    // (And the way it came, for a drawing or two.)
    m.tube([[...p(Math.max(0.05, l * go - 0.9)), 0.0004], [...p(l * go), 0.0022]], 0.002, K.NEEDLE, 4);
  }
  return m.done();
}

/** One of Militech's Wyverns: a wedge with an eye in it, four fans on arms, and
 *  what it aims with. Its nose to +z. */
export function droneModel() {
  const m = build();
  const ring = (z, w, h, y = 0) => [[-w, y - h * 0.4, z], [w, y - h * 0.4, z], [w * 0.72, y + h, z], [-w * 0.72, y + h, z]];
  const rows = [ring(-0.4, 0.09, 0.05, 0.03), ring(-0.16, 0.19, 0.11), ring(0.16, 0.17, 0.11), ring(0.42, 0.05, 0.03, -0.03)];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) m.face([rows[i][j], rows[i][(j + 1) % 4], rows[i + 1][(j + 1) % 4], rows[i + 1][j]].reverse(), K.HULL);
  m.face([...rows[0]].reverse(), K.HULL);
  m.face(rows[3], K.HULL);
  for (const [x, z] of [[-1, 0.26], [1, 0.26], [-1, -0.3], [1, -0.3]]) {
    const c = [x * 0.47, 0.06, z * 1.25];
    m.tube([[x * 0.14, 0.03, z * 0.5, 0.034], [c[0], c[1], c[2], 0.022]], 0.03, K.HULL, 6);
    m.tube([[c[0], 0.02, c[2]], [c[0], 0.1, c[2]]], 0.17, K.HULL, 16);
    m.quad([[c[0] - 0.15, 0.103, c[2] + 0.15], [c[0] + 0.15, 0.103, c[2] + 0.15], [c[0] + 0.15, 0.103, c[2] - 0.15], [c[0] - 0.15, 0.103, c[2] - 0.15]], K.ROTOR, [[-1, -1], [1, -1], [1, 1], [-1, 1]]);
    m.quad([[c[0] - 0.15, 0.017, c[2] - 0.15], [c[0] + 0.15, 0.017, c[2] - 0.15], [c[0] + 0.15, 0.017, c[2] + 0.15], [c[0] - 0.15, 0.017, c[2] + 0.15]], K.ROTOR, [[-1, -1], [1, -1], [1, 1], [-1, 1]]);
  }
  // Under it a gun; the eye.
  m.ball([0, -0.09, 0.08], [0.075, 0.06, 0.075], K.HULL, 12, 7);
  for (const s of [-1, 1]) m.tube([[s * 0.03, -0.1, 0.1], [s * 0.03, -0.1, 0.42]], 0.014, K.HULL, 6);
  // (What comes out of it: a star at each mouth, and where that goes.)
  for (const s of [-1, 1]) {
    for (const a of [0, 1.05, 2.1]) m.quad([[s * 0.03 - 0.16 * Math.cos(a), -0.1 - 0.16 * Math.sin(a), 0.46], [s * 0.03 + 0.03 * Math.sin(a), -0.1 - 0.03 * Math.cos(a), 0.46], [s * 0.03 + 0.16 * Math.cos(a), -0.1 + 0.16 * Math.sin(a), 0.46], [s * 0.03 - 0.03 * Math.sin(a), -0.1 + 0.03 * Math.cos(a), 0.46]], K.SHOT, [[0, 0], [0, 0], [0, 0], [0, 0]]);
    m.tube([[s * 0.03, -0.1, 0.46], [s * 0.05, 0, 7.0]], 0.011, K.SHOT, 4);
  }
  m.ball([0, 0.035, 0.31], [0.07, 0.035, 0.06], K.EYE, 12, 7);
  m.tube([[0, 0.0, 0.36, 0.0028], [0, 0.0, 7.0, 0.0036]], 0.003, K.BEAMER, 5);
  return m.done();
}
