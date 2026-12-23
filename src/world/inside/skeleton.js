// src/world/inside/skeleton.js: the Cyberskeleton, Arasaka's, made for Adam
// Smasher and worn by David Martinez ("Humanity"): two shoulders as big as cars,
// two arms that hang from them to the ground, three hands on each; two long legs
// that could not carry any of it if it weighed what it weighs. In the middle, very
// small, what there is left of him: his chest and his head, strapped in with
// orange, green glass at either ear.
//
// At the origin, facing +z, the left hand at +x, in metres; 3.8 to its shoulders.
// `say`: `lift` 0 to 1, both arms up, `slam` 0 to 1, both of them down, `walk`
// how far it has gone and `pace` 0 to 1, `turn` his head, `trail` 0 to 1 the arms
// as they are when it falls. `empty`: nobody is in it
// (the truck); `uWild` his eyes, white; `uCharge` its seams, lit.
import * as THREE from "three";
import { DAVID } from "../heroes.js";
import { davidHead, limb } from "../heroes-model.js";
import { TINTED, blinks } from "./figure.js";
import { ink } from "./kit.js";

const CHIN = [0, 2.585, 0.075];
const M = new THREE.Matrix4();
const v = new THREE.Vector3();
const e = new THREE.Euler();
const q = new THREE.Quaternion();
const one = new THREE.Vector3(1, 1, 1);

/** A cut block: `rows` from its foot up, each [y, half wide, half deep, how much
 *  is off its corners, and how far it is moved, x and z]; turned by [a, b, c] and
 *  put at `at`. Every face of it flat. `edge`: a kind for a line down its corners. */
export function block(m, k, p, at, rows, turn = [0, 0, 0], edge = null) {
  M.compose(v.set(...at), q.setFromEuler(e.set(...turn, "YXZ")), one);
  const ring = ([y, w, d, c = 0, x = 0, z = 0]) => [[w - c, d], [w, d - c], [w, -d + c], [w - c, -d], [-w + c, -d], [-w, -d + c], [-w, d - c], [-w + c, d]].map(([a, b]) => v.set(a + x, y, b + z).applyMatrix4(M).toArray());
  const rings = rows.map(ring);
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < 8; j++) {
    const n = (j + 1) % 8;
    m.flat([rings[i][j], rings[i][n], rings[i + 1][n], rings[i + 1][j]], k, p);
  }
  m.flat([...rings[0]].reverse(), k, p);
  m.flat(rings.at(-1), k, p);
  if (edge === null) return;
  for (let j = 0; j < 8; j += 2) for (let i = 0; i + 1 < rings.length; i++) limb(m, edge, p, [[...rings[i][j], 0.011], [...rings[i + 1][j], 0.011]], 4);
}

function leg(m, K, p, s) {
  // A thigh, a knee that stands out, a long shin, a foot with two toes and a heel.
  block(m, K.HULL, p, [s * 0.4, 1.28, 0], [[0, 0.17, 0.2, 0.05], [0.28, 0.21, 0.24, 0.07], [0.5, 0.17, 0.2, 0.06]], [0.04, 0, s * 0.05], K.EDGE);
  limb(m, K.JOINT, p, [[s * 0.4 - 0.2, 1.23, 0.02, 0.13], [s * 0.4 + 0.2, 1.23, 0.02, 0.13]], 14);
  block(m, K.HULL2, p, [s * 0.43, 1.08, 0.17], [[0, 0.1, 0.05, 0.03], [0.16, 0.15, 0.09, 0.04], [0.32, 0.09, 0.05, 0.03]]);
  block(m, K.HULL, p, [s * 0.45, 0.3, -0.03], [[0, 0.15, 0.17, 0.04], [0.42, 0.2, 0.25, 0.06, 0, -0.03], [0.84, 0.14, 0.16, 0.04]], [-0.03, 0, s * 0.03], K.EDGE);
  block(m, K.HULL2, p, [s * 0.45, 0.42, 0.18], [[0, 0.07, 0.03, 0.02], [0.5, 0.1, 0.05, 0.03]]);
  limb(m, K.JOINT, p, [[s * 0.46 - 0.17, 0.26, -0.02, 0.09], [s * 0.46 + 0.17, 0.26, -0.02, 0.09]], 12);
  for (const a of [-0.13, 0.13]) block(m, K.HULL, p, [s * 0.46 + a, 0, 0.2], [[0, 0.1, 0.26, 0.03], [0.1, 0.1, 0.25, 0.04], [0.24, 0.07, 0.1, 0.03, 0, -0.12]]);
  block(m, K.HULL, p, [s * 0.46, 0, -0.22], [[0, 0.14, 0.13, 0.03], [0.22, 0.09, 0.08, 0.03, 0, 0.06]]);
}

function shoulder(m, K, p, s) {
  // All of it leans out and up, away from his head.
  const turn = [0.02, 0, s * -0.36];
  block(m, K.HULL, p, [s * 1.4, 2.12, -0.12], [[0, 0.46, 0.56, 0.1, s * -0.12], [0.34, 0.8, 0.82, 0.15, s * -0.02], [1.16, 0.88, 0.88, 0.17, s * 0.03], [1.5, 0.66, 0.7, 0.14, s * 0.1]], turn, K.EDGE);
  // Plates laid on it: over the top, down the outside, one before.
  block(m, K.HULL2, p, [s * 1.72, 2.66, -0.12], [[0, 0.66, 0.96, 0.12], [0.16, 0.74, 1.0, 0.14], [0.78, 0.62, 0.84, 0.13, s * 0.08], [0.98, 0.36, 0.56, 0.1, s * 0.16]], turn, K.EDGE);
  block(m, K.HULL2, p, [s * 1.3, 2.36, 0.7], [[0, 0.3, 0.12, 0.04], [0.42, 0.56, 0.17, 0.05], [0.62, 0.5, 0.1, 0.04]], turn);
  for (const [x, y, z, w, h] of [[1.18, 2.86, 0.83, 0.035, 0.12], [1.9, 2.8, 0.87, 0.13, 0.03], [1.56, 3.2, 0.8, 0.035, 0.1], [0.98, 2.58, 0.84, 0.1, 0.026]]) block(m, K.MARK, p, [s * x, y, z], [[0, w, 0.03, 0.005], [h * 2, w, 0.03, 0.005]], turn);
  // Behind: the vents of what holds it up.
  block(m, K.HULL2, p, [s * 1.36, 2.36, -0.98], [[0, 0.44, 0.14, 0.08], [0.94, 0.5, 0.16, 0.08]], turn, K.EDGE);
  for (let i = 0; i < 5; i++) block(m, K.VENT, p, [s * (1.36 + 0.055 * i), 2.46 + i * 0.16, -1.13], [[0, 0.32, 0.03, 0.01], [0.075, 0.32, 0.03, 0.01]], turn);
  // And in to the middle.
  limb(m, K.JOINT, p, [[s * 0.42, 2.44, -0.16, 0.17], [s * 0.86, 2.5, -0.14, 0.2]], 14);
  limb(m, K.JOINT, p, [[s * 1.72, 2.2, -0.05, 0.26], [s * 1.78, 1.94, -0.02, 0.24]], 16);
}

function arm(m, K, p, s) {
  // A drum, longer than he is tall, flat before and behind.
  const turn = [0, 0, s * 0.045];
  limb(m, K.JOINT, p, [[s * 1.77, 2.06, -0.02, 0.22], [s * 1.8, 1.8, 0, 0.2]], 16);
  block(m, K.HULL, p, [s * 1.84, 0.52, 0], [[0, 0.42, 0.5, 0.1], [0.24, 0.58, 0.68, 0.13], [1.14, 0.62, 0.7, 0.13], [1.4, 0.46, 0.52, 0.1]], turn, K.EDGE);
  block(m, K.HULL2, p, [s * 2.2, 0.6, 0], [[0, 0.18, 0.52, 0.07], [0.2, 0.3, 0.6, 0.08], [1.0, 0.33, 0.6, 0.08, s * 0.03], [1.3, 0.16, 0.44, 0.06]], turn, K.EDGE);
  block(m, K.HULL2, p, [s * 1.8, 0.8, 0.58], [[0, 0.3, 0.08, 0.05], [0.4, 0.36, 0.12, 0.06], [0.76, 0.26, 0.07, 0.04]], turn);
  for (const [x, y, z] of [[2.54, 1.44, 0.16], [2.545, 1.14, 0.16], [2.53, 0.84, 0.14]]) limb(m, K.MARK, p, [[s * (x - 0.02), y, z, 0.075, 0.075], [s * (x + 0.012), y, z, 0.06, 0.06]], 10);
  for (const [x, y, w, h] of [[1.62, 1.44, 0.03, 0.1], [2.0, 0.92, 0.1, 0.026]]) block(m, K.MARK, p, [s * x, y, 0.715], [[0, w, 0.02, 0.004], [h * 2, w, 0.02, 0.004]], turn);
  // Three hands to each, of three fingers.
  for (const [a, z, f] of [[-0.24, 0.3, 0.25], [0.24, 0.26, 0.1], [0.0, -0.3, -0.35]]) {
    const [hx, hz] = [s * (1.84 + a), z];
    limb(m, K.JOINT, p, [[hx, 0.6, hz, 0.12], [hx, 0.4, hz + f * 0.1, 0.1]], 10);
    block(m, K.HULL2, p, [hx, 0.24, hz + f * 0.12], [[0, 0.12, 0.1, 0.03], [0.18, 0.14, 0.12, 0.04]]);
    for (const c of [-1, 0, 1]) limb(m, K.HULL, p, [[hx + c * 0.085, 0.27, hz + f * 0.12 + 0.03, 0.042], [hx + c * 0.12, 0.13, hz + f * 0.2 + 0.1, 0.038], [hx + c * 0.1, 0.02, hz + f * 0.2 + 0.1, 0.012]], 6);
    limb(m, K.HULL, p, [[hx, 0.27, hz + f * 0.12 - 0.08, 0.042], [hx, 0.12, hz + f * 0.12 - 0.15, 0.036], [hx, 0.02, hz + f * 0.12 - 0.12, 0.012]], 6);
  }
}

function* model(m, K, P, { empty }) {
  const { torso, head: top } = P;
  for (const [s, l] of [[1, P.legL], [-1, P.legR]]) leg(m, K, l, s);
  yield;
  // ---- the middle: a hip, a spine of plates, a cage open in front
  block(m, K.HULL, torso, [0, 1.6, -0.06], [[0, 0.22, 0.2, 0.06], [0.16, 0.42, 0.26, 0.08], [0.34, 0.3, 0.24, 0.06]], [0, 0, 0], K.EDGE);
  block(m, K.HULL2, torso, [0, 1.42, 0.12], [[0, 0.09, 0.06, 0.03], [0.3, 0.15, 0.1, 0.04]]);
  block(m, K.HULL, torso, [0, 1.9, -0.3], [[0, 0.3, 0.16, 0.06], [0.4, 0.4, 0.2, 0.08], [0.72, 0.34, 0.18, 0.06], [0.86, 0.22, 0.14, 0.05]], [0, 0, 0], K.EDGE);
  for (let i = 0; i < 7; i++) block(m, K.HULL2, torso, [0, 1.84 + i * 0.125, -0.5], [[0, 0.12, 0.05, 0.02], [0.1, 0.12, 0.05, 0.02]]);
  // Either side of his head a box, and glass in it.
  for (const s of [1, -1]) {
    block(m, K.HULL, torso, [s * 0.29, 2.52, -0.16], [[0, 0.12, 0.2, 0.04], [0.34, 0.14, 0.22, 0.05], [0.5, 0.1, 0.17, 0.04, s * 0.02]], [0, 0, s * -0.12], K.EDGE);
    limb(m, K.VIAL, torso, [[s * 0.235, 2.6, 0.075, 0.021], [s * 0.255, 2.76, 0.07, 0.021]], 8);
    for (const t of [0, 1]) limb(m, K.EDGE, torso, [[s * (0.233 + 0.024 * t), 2.585 + 0.17 * t, 0.075, 0.026], [s * (0.235 + 0.024 * t), 2.61 + 0.17 * t, 0.075, 0.026]], 8);
    limb(m, K.HULL2, torso, [[s * 0.17, 2.5, -0.1, 0.05], [s * 0.34, 2.46, 0.04, 0.05], [s * 0.42, 2.36, 0.08, 0.05]], 8);
  }
  if (empty) {
    // What goes into his back: fourteen needles, and a bed for it.
    block(m, K.HULL2, torso, [0, 1.94, -0.1], [[0, 0.15, 0.05, 0.03], [0.3, 0.19, 0.06, 0.03], [0.6, 0.15, 0.05, 0.03]]);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) limb(m, K.VIAL, torso, [[s * 0.055, 1.98 + i * 0.082, -0.06, 0.013], [s * 0.055, 1.99 + i * 0.082, 0.06, 0.009], [s * 0.055, 1.992 + i * 0.082, 0.085, 0.002]], 6);
  }
  yield;
  // The straps: a frame of orange at each hip, a tube up from it, one over the
  // shoulder, two fingers of it across his ribs.
  for (const s of [1, -1]) {
    const turn = [0.1, s * 0.34, s * 0.24];
    const at = (x, y, z) => v.set(x, y, z).applyMatrix4(M.compose(new THREE.Vector3(s * 0.32, 1.86, 0.2), q.setFromEuler(e.set(...turn, "YXZ")), one)).toArray();
    const loop = [[-0.1, -0.13], [0.06, -0.15], [0.11, -0.09], [0.11, 0.1], [0.05, 0.16], [-0.09, 0.14], [-0.12, 0.06], [-0.12, -0.08], [-0.1, -0.13]];
    for (let i = 0; i + 1 < loop.length; i++) limb(m, K.STRAP, torso, [[...at(loop[i][0], loop[i][1], 0), 0.032, 0.024], [...at(loop[i + 1][0], loop[i + 1][1], 0), 0.032, 0.024]], 6);
    limb(m, K.STRAP, torso, [[...at(-0.11, 0.0, 0.004), 0.026, 0.02], [...at(0.1, 0.02, 0.004), 0.026, 0.02]], 6);
    limb(m, K.STRAP, torso, [[s * 0.4, 2.02, 0.17, 0.034], [s * 0.45, 2.2, 0.12, 0.034], [s * 0.455, 2.21, 0.12, 0.042], [s * 0.49, 2.34, 0.06, 0.042]], 9);
    limb(m, K.STRAP, torso, [[s * 0.2, 2.4, 0.1, 0.026], [s * 0.31, 2.35, 0.15, 0.028], [s * 0.4, 2.4, 0.12, 0.028], [s * 0.46, 2.48, 0.02, 0.028]], 8, true);
    limb(m, K.STRAP, torso, [[s * 0.13, 1.99, 0.1, 0.03], [s * 0.15, 1.8, 0.14, 0.032], [s * 0.155, 1.79, 0.14, 0.04], [s * 0.17, 1.66, 0.12, 0.04]], 9);
    if (!empty) for (const [a, b] of [[2.3, 0], [2.24, 0.03]]) limb(m, K.STRAP, torso, [[s * 0.06, a, 0.142 - b * 0.4, 0.007, 0.005], [s * 0.15, a - 0.03, 0.12, 0.011, 0.007], [s * 0.24, a - 0.08, 0.08, 0.009, 0.006]], 5);
  }
  yield;
  for (const [s, a, b] of [[1, P.shL, P.arL], [-1, P.shR, P.arR]]) {
    shoulder(m, K, a, s);
    yield;
    arm(m, K, b, s);
    yield;
  }
  if (empty) return;
  // ---- him: from the belt up, and no arms
  limb(m, K.SKIN_D, torso, [[0, 1.92, 0.02, 0.105, 0.078], [0, 2.04, 0.026, 0.108, 0.08], [0, 2.16, 0.03, 0.128, 0.09], [0, 2.3, 0.034, 0.156, 0.102], [0, 2.4, 0.026, 0.168, 0.096], [0, 2.47, 0.016, 0.14, 0.076], [0, 2.52, 0.012, 0.075, 0.062]], 30, true);
  limb(m, K.SKIN_D, torso, [[0, 2.46, 0.02, 0.066, 0.06], [0, 2.56, 0.045, 0.057, 0.055], [0, 2.65, 0.055, 0.055, 0.054]], 20);
  for (const s of [1, -1]) limb(m, K.JOINT, torso, [[s * 0.15, 2.415, 0.02, 0.058], [s * 0.21, 2.42, 0.01, 0.07], [s * 0.26, 2.42, 0, 0.066]], 12);
  yield;
  davidHead(m, K, top, CHIN);
}

export const skeletonOf = (rim, { key = [-0.45, 0.5, 0.74], name = "skeleton", empty = false, edge = 0.24, paint = {}, tint = null, uWild = { value: 0 }, uCharge = { value: 0 }, glow = "#ff5a24" } = {}) => ({
  name,
  kinds: ["HULL", "HULL2", "EDGE", "JOINT", "STRAP", "MARK", "VENT", "VIAL", "SKIN_D", "FACE_D", "EAR_D", "HAIR_D"],
  paint: {
    HULL: ["#5c4034", "#1c1216"], HULL2: ["#74503c", "#281a1c"], EDGE: ["#d0a07c", "#4e3230"], JOINT: ["#4a3a36", "#140e14"], STRAP: ["#ff6a2a", "#b0301a"], MARK: ["#ff7a4a", "#d0402a"], VENT: ["#ff5a2a", "#c8321e"], VIAL: ["#a8f04a", "#7cc83a"],
    SKIN_D: ["#d8a07c", "#6a3a3c"], FACE_D: ["#d8a07c", "#6a3a3c"], EAR_D: ["#d8a07c", "#6a3a3c"], HAIR_D: ["#4a3038", "#1b121e"], ...paint,
  },
  limbs: ["still", "legL", "legR", "torso", "head", "shL", "shR", "arL", "arR"],
  from: { legL: "still", legR: "still", torso: "still", head: "torso", shL: "torso", shR: "torso", arL: "shL", arR: "shR" },
  joints: { legL: [0.4, 1.74, 0], legR: [-0.4, 1.74, 0], torso: [0, 1.74, -0.05], head: [0, 2.62, 0.05], shL: [0.62, 2.46, -0.15], shR: [-0.62, 2.46, -0.15], arL: [1.77, 2.02, -0.02], arR: [-1.77, 2.02, -0.02] },
  chin: CHIN,
  mouth: [0.001, 0.0425, 0.0145],
  key,
  edge,
  rim,
  sees: 0,
  model: (m, K, P) => model(m, K, P, { empty }),
  uniforms: { uWild, uCharge },
  helpers: (K) => `uniform float uWild; uniform float uCharge; ${DAVID(K, "(1.0 - uShut)")}`,
  glsl: (K, P) => /* glsl */ `
    if (k == ${K.HULL} || k == ${K.HULL2}) {
      // Hatched where it is dark, as with a pen that is nearly dry; and lighter
      // on whatever looks up.
      float h_ = abs(fract((vBody.x * 0.8 + vBody.y * 0.35 + vBody.z * 0.6) * 26.0) - 0.5);
      float far_ = 1.0 - smoothstep(0.12, 0.35, fwidth((vBody.x + vBody.y) * 26.0));
      col = mix(col, shade * 0.5, in_(h_ - 0.16) * step(0.42, fract(sin(floor((vBody.x * 0.8 + vBody.y * 0.35 + vBody.z * 0.6) * 26.0) * 12.9) * 43758.5) - 0.35 * vBody.y * 0.3) * (1.0 - lit) * far_ * 0.7);
      col = mix(col, LIT[k] * 1.12, step(0.72, n.y) * lit * 0.6);
      // It hums: what is in its seams, when it pulls.
      vec2 c_ = abs(fract(vBody.yz * vec2(1.35, 0.8) + vec2(0.31, 0.62)) - 0.5) / vec2(1.35, 0.8);
      float seam_ = min(c_.x, mix(9.0, c_.y, step(0.55, abs(n.x))));
      col = line_(col, seam_ - 0.0035);
      col = mix(col, ${ink(glow)}, in_(seam_ - 0.0035 - 0.006 * uCharge) * step(0.02, uCharge));
      glow = 0.3;
    } else if (k == ${K.VIAL}) { glow = 0.9; col = mix(col, ${ink("#f0ffb0")}, in_(abs(vBody.x - 0.24 * sign(vBody.x)) - 0.006)); }
    else if (k == ${K.VENT}) { glow = 0.8; col = mix(col, ${ink("#ffd08a")}, uCharge); }
    else if (k == ${K.MARK}) glow = 0.7;
    else if (k == ${K.STRAP}) col = mix(col, ${ink("#ffb07a")}, in_(0.93 - dot(n, normalize(vec3(-0.3, 0.75, 0.6)))) * lit);
    else if (k == ${K.SKIN_D} && vPart == ${P.torso}) {
      // Muscle, and the seams of what is under it: black, and square at the turns.
      vec2 b = vec2(abs(vBody.x), vBody.y);
      if (vBody.z > 0.0) {
        col = mix(col, shade, in_(max(abs(b.x - 0.07) - 0.062, abs(b.y - 2.31 + 0.24 * abs(b.x - 0.07)) - 0.009)));
        for (int i = 0; i < 3; i++) col = mix(col, shade, in_(max(abs(b.x - 0.04) - 0.034, abs(b.y - 2.2 + 0.07 * float(i)) - 0.0065)));
        col = mix(col, shade, in_(max(b.x - 0.0045, abs(b.y - 2.16) - 0.2)));
        float w_ = min(stroke(b, vec2(0.03, 2.43), vec2(0.075, 2.4), 0.0028), stroke(b, vec2(0.075, 2.4), vec2(0.07, 2.345), 0.0028));
        w_ = min(w_, min(stroke(b, vec2(0.07, 2.345), vec2(0.115, 2.32), 0.0028), stroke(b, vec2(0.115, 2.32), vec2(0.1, 2.24), 0.0028)));
        w_ = min(w_, min(stroke(b, vec2(0.085, 2.18), vec2(0.05, 2.12), 0.0028), stroke(b, vec2(0.05, 2.12), vec2(0.075, 2.05), 0.0028)));
        w_ = min(w_, stroke(b, vec2(0.0, 2.445), vec2(0.03, 2.43), 0.0028));
        col = line_(col, w_);
      }
    } else if (k == ${K.FACE_D}) {
      if (vHead.z > 0.0) {
        col = davidFace(col, vHead.xy, lit);
        vec2 e_ = vec2(abs(vHead.x) - 0.0345, vHead.y - 0.1085);
        // A crack down from each eye, that turns twice; and the eyes, gone white.
        vec2 b = vec2(abs(vHead.x), vHead.y);
        float w_ = min(stroke(b, vec2(0.042, 0.096), vec2(0.046, 0.078), 0.0013), min(stroke(b, vec2(0.046, 0.078), vec2(0.036, 0.068), 0.0013), stroke(b, vec2(0.036, 0.068), vec2(0.04, 0.044), 0.0013)));
        w_ = min(w_, min(stroke(b, vec2(0.05, 0.142), vec2(0.036, 0.158), 0.0013), stroke(b, vec2(0.036, 0.158), vec2(0.04, 0.178), 0.0013)));
        col = line_(col, w_);
        e_.y -= 0.19 * e_.x;
        float d_ = oval(e_, vec2(0.0165, 0.0075));
        if (uWild > 0.5) {
          col = mix(col, ${ink("#ffffff")}, in_(d_ - 0.0012));
          // Teeth.
          vec2 t_ = vHead.xy - vec2(0.0, 0.043);
          float mo = oval(t_, vec2(0.026, 0.0095));
          col = line_(col, mo - 0.0014);
          col = mix(col, ${ink("#f4f0e0")}, in_(mo));
          col = line_(col, max(min(abs(t_.y) - 0.0007, abs(fract(t_.x * 130.0) - 0.5) / 130.0 - 0.0006), mo));
          glow = in_(d_) > 0.5 ? 1.0 : glow;
        }
      }
      if (abs(vHead.x) > 0.035 || vHead.z < 0.0) col = davidSide(col, vHead.zy, lit);
    }
    ${TINTED}${tint ? `if (glow < 0.65) col = mix(col, vec3(dot(col, vec3(0.35, 0.5, 0.15))), 0.25) * vec3(${tint.map((c) => c.toFixed(3)).join(", ")});` : ""}
  `,
  pose(clock, { lift = 0, slam = 0, walk = 0, pace = 0, turn = 0, look: nod = 0, trail = 0, away = null }) {
    const w = (f, off = 0) => Math.sin(clock * f + off);
    const step = Math.sin(walk * 1.15);
    const up = lift * (1 - slam);
    // (None of it is heavy to itself: it hangs in the air a little, and breathes.)
    const float = 0.012 * w(1.3);
    // (`trail`: falling, they are above him, and out.)
    const swing = (s) => [-0.62 * up + 0.24 * slam + 0.05 * step * s * pace, 0, s * (0.3 * up + 0.62 * trail + (0.012 + 0.04 * trail) * w(0.9 + 1.6 * trail, s))];
    const fore = (s) => [-0.95 * up + 0.12 * slam - 0.1 * step * s * pace + 0.02 * w(1.1, s * 2), 0, s * (0.16 * up - 0.05 * slam + 0.5 * trail)];
    return {
      legL: [0.42 * step * pace + 0.12 * slam, 0, 0.03 * slam],
      legR: [-0.42 * step * pace + 0.12 * slam, 0, -0.03 * slam],
      torso: [0.05 + float - 0.12 * up + 0.2 * slam, 0.05 * step * pace, 0.025 * step * pace],
      head: [0.04 + nod + 0.03 * w(0.7), turn + 0.05 * w(0.43), 0.02 * w(0.9)],
      shL: swing(1),
      shR: swing(-1),
      arL: fore(1),
      arR: fore(-1),
      away,
      shut: empty ? 0 : blinks(clock % 7, [2.2, 5.1]),
    };
  },
});
