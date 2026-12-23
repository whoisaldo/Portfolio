// src/world/inside/totentanz-staff.js: the two who work in the Totentanz, both
// Maelstrom's.
//
// At the decks: long and thin in a coat with its collar up, a face that is one
// row of red lenses from brow to chin, a crest of blades, and four arms: two on
// the plates, and two more over the shoulders for everything else. And with a saw,
// at the benches: wide, in a butcher's apron, a rack of lenses swung down before
// the eyes and a saw where the right hand was.
//
// Each stands at the origin facing +z, the left hand at +x, in metres.
import { skull } from "../crew-model.js";
import { ball, box, head, wrap } from "../heroes-model.js";
import { blinks } from "./figure.js";
import { ink } from "./kit.js";
import { rod } from "./totentanz-crowd.js";
import { BEATS } from "./totentanz-places.js";

const PAINT = {
  SKIN: ["#c07468", "#3e1020"], FACE: ["#c07468", "#3e1020"], COAT: ["#2e1620", "#0d060a"], TROUSER: ["#26121b", "#0b0508"], BOOT: ["#24111a", "#090407"], BLACK: ["#170c12", "#070305"],
  CHROME: ["#c8a2a8", "#40141f"], PLATE: ["#5e3846", "#180a11"], OPTIC: ["#ff3a26", "#ff3a26"], CABLE: ["#6a1420", "#1c050c"], RED: ["#d81e26", "#4a0816"], APRON: ["#b08c84", "#3c1620"], BLADE: ["#f4e4e0", "#6e2a38"],
};
const KINDS = Object.keys(PAINT);
/** A lens in its ring, on the front of a face. */
function lens(m, K, p, [x, y, z], r) {
  limb(m, K.PLATE, p, [[x, y, z - 0.03, r * 1.4], [x, y, z + 0.006, r * 1.32]], 11);
  limb(m, K.OPTIC, p, [[x, y, z + 0.003, r], [x, y, z + 0.013, r * 0.84], [x, y, z + 0.018, r * 0.36]], 11);
}
/** What is drawn on what they are made of. */
const COMMON_GLSL = (K) => /* glsl */ `
    if (k == ${K.OPTIC}) { glow = 1.0; col = mix(LIT[k], ${ink("#ffe0d0")}, in_(0.9 - dot(n, normalize(uCam - vWorld)))); }
    else if (k == ${K.CHROME} || k == ${K.BLADE}) {
      float s = dot(n, normalize(uCam - vWorld));
      col = mix(col, shade * 0.55, in_(abs(s - 0.5) - 0.1) * lit);
      col = mix(col, ${ink("#ffffff")}, in_(abs(s - 0.9) - 0.035) * lit);
      if (k == ${K.CHROME}) col = line_(col, abs(fract(vBody.y * 10.0 + vBody.z * 6.0) - 0.5) / 11.0 - 0.0016);
    } else if (k == ${K.PLATE}) col = line_(col, abs(fract(vBody.y * 9.0 + 0.3) - 0.5) / 9.0 - 0.0015);
    if (k != ${K.OPTIC}) col = mix(col, ${ink("#b8101c")}, in_(0.5 + n.y) * 0.7);`;
const limb = (m, k, p, path, n) => rod(m, k, p, path, n, true);
const spike = (m, k, p, [x, y, z], [dx, dy, dz], long, wide) => { const l = long / Math.hypot(dx, dy, dz); rod(m, k, p, [[x, y, z, wide, wide * 0.7], [x + dx * l * 0.5, y + dy * l * 0.5, z + dz * l * 0.5, wide * 0.72, wide * 0.5], [x + dx * l, y + dy * l, z + dz * l, 0.0015]], 5); };
const twos = (clock) => Math.floor((clock * BEATS * 6) / 60) / 6;

// ---- at the decks
const CHIN = [0, 1.68, 0.05];
function* decksModel(m, K, P) {
  for (const s of [1, -1]) rod(m, K.TROUSER, P.still, [[s * 0.09, 1.02, 0, 0.1], [s * 0.15, 0.53, 0.03, 0.07], [s * 0.17, 0.05, 0, 0.06]], 7); // (behind the decks)
  yield;
  limb(m, K.SKIN, P.torso, [[0, 0.98, 0, 0.135, 0.1], [0, 1.14, 0.0, 0.125, 0.095], [0, 1.34, 0.012, 0.165, 0.115], [0, 1.48, 0.0, 0.17, 0.1], [0, 1.56, -0.008, 0.07, 0.062]], 18);
  // Ribs of chrome bolted on, and what runs between them.
  for (const [y, w] of [[1.12, 0.1], [1.2, 0.12], [1.28, 0.138], [1.36, 0.145]]) limb(m, K.CHROME, P.torso, [[-w, y + 0.03, 0.06, 0.012], [-w * 0.45, y, 0.122, 0.012], [0, y - 0.01, 0.134, 0.012], [w * 0.45, y, 0.122, 0.012], [w, y + 0.03, 0.06, 0.012]], 5);
  limb(m, K.OPTIC, P.torso, [[0, 1.09, 0.124, 0.013], [0, 1.42, 0.134, 0.013]], 6);
  wrap(m, K.COAT, P.torso, [0, -0.012], [[0.96, 0.18, 0.14], [1.2, 0.18, 0.148], [1.42, 0.226, 0.158], [1.54, 0.2, 0.136], [1.6, 0.12, 0.1]], 0.72, 0.018);
  wrap(m, K.COAT, P.torso, [0, -0.03], [[1.54, 0.14, 0.12], [1.68, 0.152, 0.138], [1.8, 0.19, 0.17]], 0.95, 0.016, (f) => 0.07 * Math.max(-f, 0));
  yield;
  for (const s of [1, -1]) {
    const [up, fore] = s > 0 ? [P.left, P.foreL] : [P.right, P.foreR];
    ball(m, K.COAT, up, [s * 0.215, 1.47, 0], [0.078, 0.074, 0.08], 12);
    limb(m, K.COAT, up, [[s * 0.23, 1.45, 0, 0.074], [s * 0.36, 1.34, 0.1, 0.062], [s * 0.47, 1.22, 0.2, 0.054]], 9);
    limb(m, K.CHROME, fore, [[s * 0.47, 1.22, 0.2, 0.048], [s * 0.57, 1.15, 0.33, 0.05], [s * 0.68, 1.08, 0.46, 0.03]], 9);
    // Spread on the plate, five of them.
    limb(m, K.CHROME, fore, [[s * 0.67, 1.085, 0.45, 0.034, 0.024], [s * 0.72, 1.055, 0.52, 0.046, 0.018]], 8);
    for (let i = 0; i < 4; i++) limb(m, K.PLATE, fore, [[s * (0.7 + i * 0.022), 1.055, 0.53 + 0.01 * (i % 2), 0.011], [s * (0.72 + i * 0.034), 1.06, 0.585, 0.01], [s * (0.73 + i * 0.044), 1.01, 0.63, 0.005]], 5);
    // The other two: out of the back, up and over.
    const [boom, hook] = s > 0 ? [P.boomL, P.hookL] : [P.boomR, P.hookR];
    limb(m, K.PLATE, P.torso, [[s * 0.09, 1.46, -0.12, 0.055], [s * 0.14, 1.52, -0.2, 0.05]], 8);
    ball(m, K.PLATE, boom, [s * 0.14, 1.52, -0.2], [0.062, 0.062, 0.062], 9);
    limb(m, K.CHROME, boom, [[s * 0.14, 1.52, -0.2, 0.034], [s * 0.34, 1.76, -0.2, 0.042], [s * 0.54, 1.98, -0.16, 0.03]], 7);
    limb(m, K.CABLE, boom, [[s * 0.12, 1.56, -0.24, 0.012], [s * 0.3, 1.84, -0.27, 0.012], [s * 0.53, 2.03, -0.18, 0.012]], 5);
    ball(m, K.OPTIC, hook, [s * 0.54, 1.98, -0.16], [0.04, 0.04, 0.04], 8);
    limb(m, K.CHROME, hook, [[s * 0.54, 1.98, -0.16, 0.03], [s * 0.56, 1.86, 0.06, 0.036], [s * 0.52, 1.74, 0.26, 0.022]], 7);
    for (const [dx, dy] of [[-0.05, 0.02], [0.05, 0.02], [0, -0.05]]) limb(m, K.BLADE, hook, [[s * 0.52, 1.74, 0.25, 0.014], [s * 0.52 + dx, 1.71 + dy, 0.33, 0.013], [s * 0.52 + dx * 0.4, 1.65 + dy * 0.4, 0.41, 0.003]], 5);
  }
  yield;
  const [, hy, hz] = CHIN;
  limb(m, K.CABLE, P.torso, [[0, 1.52, 0, 0.056], [0, 1.7, 0.022, 0.05]], 10);
  head(m, K.SKIN, P.head, [0, hy, hz], skull(0.075, 0.095, 1.06), [0.06, 0.074, 0.12, 0.003, 0.012], 22, 2);
  limb(m, K.PLATE, P.head, [[0, hy - 0.01, hz + 0.06, 0.03, 0.036], [0, hy + 0.05, hz + 0.052, 0.05, 0.056], [0, hy + 0.13, hz + 0.044, 0.06, 0.064], [0, hy + 0.2, hz + 0.03, 0.046, 0.058], [0, hy + 0.225, hz + 0.02, 0.02, 0.04]], 6);
  for (const [y, r, z] of [[0.028, 0.012, 0.1], [0.068, 0.0165, 0.112], [0.116, 0.024, 0.116], [0.168, 0.0165, 0.104]]) lens(m, K, P.head, [0, hy + y, hz + z], r);
  for (const s of [1, -1]) {
    // Cups over the ears, a lead from each into the collar.
    limb(m, K.CHROME, P.head, [[s * 0.07, hy + 0.105, hz - 0.012, 0.05], [s * 0.108, hy + 0.105, hz - 0.012, 0.044]], 11);
    limb(m, K.OPTIC, P.head, [[s * 0.106, hy + 0.105, hz - 0.012, 0.026], [s * 0.113, hy + 0.105, hz - 0.012, 0.022]], 9);
    limb(m, K.CABLE, P.head, [[s * 0.09, hy + 0.06, hz - 0.03, 0.01], [s * 0.12, hy - 0.03, hz - 0.05, 0.01], [s * 0.08, hy - 0.1, hz - 0.03, 0.01]], 5);
  }
  limb(m, K.CHROME, P.head, [[-0.085, hy + 0.14, hz - 0.012, 0.012, 0.02], [-0.06, hy + 0.24, hz - 0.012, 0.012, 0.02], [0, hy + 0.275, hz - 0.012, 0.012, 0.02], [0.06, hy + 0.24, hz - 0.012, 0.012, 0.02], [0.085, hy + 0.14, hz - 0.012, 0.012, 0.02]], 5);
  for (const [z, long] of [[0.045, 0.13], [0.0, 0.2], [-0.045, 0.22], [-0.09, 0.18]]) spike(m, K.RED, P.head, [0, hy + 0.23 - Math.max(0, -z) * 0.5, hz + z - 0.01], [0, 1, -0.3 + z * 4], long, 0.03, 0);
}
export const decksOf = (rim) => ({
  name: "totentanz_decks",
  kinds: KINDS,
  paint: PAINT,
  limbs: ["still", "torso", "head", "right", "left", "foreR", "foreL", "boomR", "boomL", "hookR", "hookL"],
  from: { torso: "still", head: "torso", right: "torso", left: "torso", foreR: "right", foreL: "left", boomR: "torso", boomL: "torso", hookR: "boomR", hookL: "boomL" },
  joints: { torso: [0, 1.0, 0], head: [0, 1.68, 0.01], right: [-0.22, 1.47, 0], left: [0.22, 1.47, 0], foreR: [-0.47, 1.22, 0.2], foreL: [0.47, 1.22, 0.2], boomR: [-0.14, 1.52, -0.2], boomL: [0.14, 1.52, -0.2], hookR: [-0.54, 1.98, -0.16], hookL: [0.54, 1.98, -0.16] },
  chin: CHIN,
  key: [0.3, 0.5, 0.8],
  edge: 0.28,
  rim,
  sees: 7,
  close: 3.2,
  model: decksModel,
  glsl: COMMON_GLSL,
  /** On the plates with two hands, and the beat with everything else. Stops for
   *  nobody; the head comes round. */
  pose(clock, { look, near }) {
    const b = twos(clock);
    const f = b - Math.floor(b);
    const hit = (1 - f) ** 2;
    const odd = Math.floor(b) % 2;
    const sway = Math.sin(b * Math.PI);
    const raised = Math.floor(b / 8) % 2; // every other eight, the hooks go up
    const scratch = (s) => 0.11 * Math.sin(b * Math.PI * 4 + s) * (Math.floor(b / 2) % 2 ? 1 : 0.2);
    return {
      torso: [0.1 + 0.12 * hit, 0.14 * sway, -0.05 * sway],
      head: [0.1 + 0.34 * hit * (1 - near * 0.7), look * 0.9, 0.08 * sway],
      right: [-0.06 * hit, scratch(0), 0], left: [-0.06 * hit, scratch(2), 0],
      foreR: [0.06 * hit, scratch(1), 0], foreL: [0.06 * hit, scratch(3), 0],
      boomR: [raised ? -0.1 : 0.08 * hit, 0, raised ? 0.35 : 0.05 * sway], boomL: [raised ? -0.1 : 0.08 * hit, 0, raised ? -0.35 : 0.05 * sway],
      hookR: [raised ? -1.35 + 0.5 * hit * odd : 0.25 + 0.35 * hit * odd, 0.2, 0], hookL: [raised ? -1.35 + 0.5 * hit * (1 - odd) : 0.25 + 0.35 * hit * (1 - odd), -0.2, 0],
    };
  },
});

// ---- at the benches
const JAW = [0, 1.6, 0.13];
function* sawModel(m, K, P) {
  for (const s of [1, -1]) {
    rod(m, K.TROUSER, P.still, [[s * 0.12, 0.98, 0, 0.13], [s * 0.19, 0.74, 0.02, 0.122], [s * 0.21, 0.5, 0.03, 0.09], [s * 0.23, 0.3, 0, 0.09], [s * 0.24, 0.2, 0, 0.08]], 9);
    rod(m, K.BOOT, P.still, [[s * 0.235, 0.34, 0, 0.1], [s * 0.24, 0.06, 0, 0.08]], 9);
    rod(m, K.BOOT, P.still, [[s * 0.24, 0.05, -0.12, 0.03], [s * 0.24, 0.06, -0.08, 0.074, 0.06], [s * 0.25, 0.06, 0.1, 0.082, 0.06], [s * 0.26, 0.04, 0.24, 0.04, 0.02]], 8);
  }
  limb(m, K.TROUSER, P.still, [[0, 0.86, 0, 0.205, 0.155], [0, 1.02, 0, 0.21, 0.155]], 16);
  yield;
  limb(m, K.SKIN, P.torso, [[0, 0.98, 0.0, 0.205, 0.15], [0, 1.14, 0.02, 0.225, 0.172], [0, 1.34, 0.045, 0.26, 0.175], [0, 1.5, 0.05, 0.25, 0.14], [0, 1.6, 0.055, 0.12, 0.1]], 20);
  // The apron: from the chest to the knee, stiff with what is on it.
  limb(m, K.APRON, P.torso, [[0, 0.98, 0.05, 0.19, 0.142], [0, 1.14, 0.07, 0.205, 0.146], [0, 1.32, 0.09, 0.2, 0.15], [0, 1.44, 0.09, 0.15, 0.115]], 14);
  limb(m, K.APRON, P.torso, [[-0.15, 1.42, 0.165, 0.02, 0.01], [-0.12, 1.58, 0.06, 0.02, 0.012]], 5);
  limb(m, K.APRON, P.torso, [[0.15, 1.42, 0.165, 0.02, 0.01], [0.12, 1.58, 0.06, 0.02, 0.012]], 5);
  limb(m, K.APRON, P.still, [[0, 1.0, 0.13, 0.2, 0.04], [0, 0.76, 0.17, 0.21, 0.024], [0, 0.46, 0.185, 0.2, 0.012]], 8);
  limb(m, K.BLACK, P.torso, [[0, 1.0, 0.012, 0.236, 0.186], [0, 1.045, 0.014, 0.238, 0.188]], 20);
  for (const x of [-0.13, -0.05, 0.05, 0.13]) limb(m, K.CHROME, P.torso, [[x, 1.06, 0.2, 0.012], [x, 0.9, 0.205, 0.008]], 5);
  yield;
  // The left arm is still theirs, to the elbow; it holds on.
  const [lE, lW] = [[0.37, 1.24, 0.16], [0.2, 1.13, 0.42]];
  ball(m, K.SKIN, P.left, [0.27, 1.46, 0.04], [0.105, 0.098, 0.1], 13);
  rod(m, K.SKIN, P.left, [[0.27, 1.47, 0.04, 0.09], [0.33, 1.35, 0.1, 0.096], [...lE, 0.08]], 10);
  limb(m, K.RED, P.left, [[0.325, 1.36, 0.1, 0.094], [0.34, 1.32, 0.11, 0.094]], 11);
  limb(m, K.CHROME, P.left, [[...lE, 0.086], [0.3, 1.19, 0.28, 0.074], [...lW, 0.052]], 9);
  limb(m, K.CHROME, P.left, [[lW[0], lW[1], lW[2], 0.045], [lW[0] - 0.03, lW[1] - 0.02, lW[2] + 0.07, 0.062, 0.05], [lW[0] - 0.05, lW[1] - 0.05, lW[2] + 0.12, 0.05, 0.034]], 8);
  for (let i = 0; i < 4; i++) limb(m, K.PLATE, P.left, [[lW[0] - 0.09 + i * 0.03, lW[1] - 0.03, lW[2] + 0.12, 0.016], [lW[0] - 0.1 + i * 0.034, lW[1] - 0.05, lW[2] + 0.18, 0.014], [lW[0] - 0.095 + i * 0.032, lW[1] - 0.12, lW[2] + 0.19, 0.008]], 5);
  // The right is a motor from the shoulder down, and a saw.
  ball(m, K.CHROME, P.right, [-0.28, 1.47, 0.04], [0.12, 0.112, 0.115], 13);
  limb(m, K.PLATE, P.right, [[-0.3, 1.45, 0.05, 0.075], [-0.39, 1.27, 0.14, 0.085]], 9);
  limb(m, K.CHROME, P.right, [[-0.39, 1.29, 0.12, 0.1], [-0.37, 1.25, 0.26, 0.106], [-0.32, 1.22, 0.36, 0.07]], 10);
  limb(m, K.OPTIC, P.right, [[-0.372, 1.262, 0.22, 0.109], [-0.37, 1.258, 0.235, 0.109]], 10);
  limb(m, K.PLATE, P.right, [[-0.32, 1.22, 0.36, 0.04], [-0.22, 1.18, 0.54, 0.034]], 7);
  const n = 18;
  const [cx, cy, cz] = [-0.2, 1.155, 0.62];
  const rim = (r, x) => Array.from({ length: n }, (_, j) => { const a = (j / n) * Math.PI * 2; const q = r * (j % 2 ? 1 : 0.84); return [cx + x, cy + Math.cos(a) * q, cz + Math.sin(a) * q]; });
  m.grid([rim(0.001, 0.007), rim(0.16, 0.006), rim(0.16, -0.006), rim(0.001, -0.007)], K.BLADE, P.right);
  limb(m, K.PLATE, P.right, [[cx - 0.03, cy, cz, 0.045], [cx + 0.03, cy, cz, 0.045]], 9);
  limb(m, K.CHROME, P.right, [[cx, cy + 0.1, cz - 0.12, 0.03, 0.05], [cx, cy + 0.175, cz - 0.02, 0.024, 0.02], [cx, cy + 0.16, cz + 0.1, 0.018, 0.014]], 6);
  limb(m, K.CABLE, P.right, [[-0.3, 1.52, -0.08, 0.018], [-0.46, 1.4, -0.02, 0.018], [-0.44, 1.26, 0.12, 0.018]], 6);
  yield;
  const [, hy, hz] = JAW;
  limb(m, K.SKIN, P.torso, [[0, 1.52, 0.055, 0.092], [0, 1.67, 0.105, 0.08]], 12);
  head(m, K.FACE, P.head, [0, hy, hz], skull(0.088, 0.102, 0.98), [0.058, 0.074, 0.12, 0.018, 0.013], 26, 2);
  for (const s of [1, -1]) ball(m, K.SKIN, P.head, [s * 0.09, hy + 0.1, hz - 0.012], [0.012, 0.028, 0.018], 8);
  // Lenses on a band, swung down over one eye; the other is a hole with a light.
  limb(m, K.BLACK, P.head, [[0, hy + 0.158, hz - 0.002, 0.095, 0.112], [0, hy + 0.186, hz - 0.004, 0.092, 0.108]], 16);
  box(m, K.PLATE, P.head, [-0.075, hy + 0.142, hz + 0.09], [0.01, hy + 0.19, hz + 0.128]);
  for (const [z, r] of [[0.118, 0.026], [0.146, 0.022], [0.17, 0.018]]) limb(m, K.PLATE, P.head, [[-0.036, hy + 0.106, hz + z - 0.012, r * 1.25], [-0.036, hy + 0.106, hz + z + 0.004, r * 1.25]], 11);
  lens(m, K, P.head, [-0.036, hy + 0.106, hz + 0.178], 0.016);
  lens(m, K, P.head, [0.036, hy + 0.106, hz + 0.094], 0.02);
  limb(m, K.CHROME, P.head, [[0, hy - 0.018, hz + 0.05, 0.044, 0.05], [0, hy + 0.02, hz + 0.05, 0.074, 0.064], [0, hy + 0.05, hz + 0.044, 0.08, 0.068]], 7);
  for (const x of [-0.045, -0.015, 0.015, 0.045]) spike(m, K.BLADE, P.head, [x, hy + 0.024, hz + 0.11 - Math.abs(x) * 0.35], [0, 1, 0.1], 0.036, 0.011, 0);
  for (const [z, long] of [[-0.02, 0.09], [-0.06, 0.1], [-0.095, 0.09]]) spike(m, K.CHROME, P.head, [0, hy + 0.235 + z * 0.3, hz + z], [0, 1, -0.4 + z * 3], long, 0.018, 0);
}
export const sawOf = (rim) => ({
  name: "totentanz_saw",
  kinds: KINDS,
  paint: PAINT,
  limbs: ["still", "torso", "head", "right", "left"],
  from: { torso: "still", head: "torso", right: "torso", left: "torso" },
  joints: { torso: [0, 1.0, 0], head: [0, 1.62, 0.08], right: [-0.28, 1.47, 0.04], left: [0.27, 1.46, 0.04] },
  chin: JAW,
  key: [0.35, 0.75, 0.56],
  edge: 0.3,
  rim,
  sees: 4.6,
  close: 2.6,
  model: sawModel,
  glsl: (K) => /* glsl */ `${COMMON_GLSL(K)}
    if (k == ${K.APRON}) {
      // It has been a long night.
      vec2 q = vBody.xy;
      float d = min(length((q - vec2(0.07, 1.24)) * vec2(1.0, 0.8)) - 0.07, length((q - vec2(-0.08, 0.98)) * vec2(1.0, 0.6)) - 0.085);
      d = min(d, min(length(q - vec2(-0.12, 1.3)) - 0.02, stroke(q, vec2(0.08, 1.2), vec2(0.085, 0.72), 0.011)));
      d = min(d, stroke(q, vec2(-0.1, 0.96), vec2(-0.11, 0.6), 0.014));
      col = mix(col, mix(${ink("#4a0612")}, ${ink("#a81420")}, lit), in_(d + 0.012 * sin(q.y * 90.0) * sin(q.x * 70.0)));
    } else if (k == ${K.FACE} && vHead.z > 0.0) {
      col = line_(col, stroke(vHead.xy, vec2(0.052, 0.17), vec2(0.06, 0.06), 0.0018));
      for (int i = 0; i < 4; i++) col = line_(col, stroke(vHead.xy, vec2(0.046, 0.082 + float(i) * 0.022), vec2(0.066, 0.08 + float(i) * 0.022), 0.0016));
    }`,
  /** Bent to it, the saw going in and out; up, and round, when somebody comes. */
  pose(clock, { look, near }) {
    const t = Math.floor(clock * 12) / 12;
    const up = near * near * (3 - 2 * near);
    const mix = (a, b) => a + (b - a) * up;
    const w = (s, off = 0) => Math.sin(t * s + off);
    return {
      torso: [mix(0.3 + 0.02 * w(1.3), 0.08), 0.12 * look * up, 0.02 * w(0.7)],
      head: [mix(0.34, 0.02) + 0.02 * w(1.1), mix(0.05 * w(0.5), look * 0.9), mix(0.08, 0.1 * w(0.4))],
      right: [mix(0.02 + 0.06 * w(2.1) + 0.008 * w(47), -0.42), mix(0.08 * w(0.9), 0.2), 0],
      left: [mix(0.05, -0.05) + 0.015 * w(1.7), 0, 0],
      shut: blinks(t % 7, [3]),
    };
  },
});
