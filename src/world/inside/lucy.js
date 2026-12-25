// src/world/inside/lucy.js: Lucy, on her feet: the silver bob, the dark top to
// the collar bones, the white jacket off both shoulders, shorts, long leggings,
// boots with a red edge. Her head and her face are the ones she has on the roof
// (heroes-model.js lucyHead, heroes.js LUCY).
//
// At the origin, facing +z, the left hand at +x, in metres.
import { crease } from "../crew-model.js";
import { LUCY } from "../heroes.js";
import { ball, limb, lucyHead, wrap } from "../heroes-model.js";
import { ink } from "./kit.js";
import { blinks } from "./figure.js";

const CHIN = [0, 1.45, 0.026];
const ROUND = 23;

function* model(m, K, P) {
  const { still, torso, head: top, right, left } = P;
  // Her weight is on the right leg, the left one crossed before it.
  const legs = [[-1, [-0.066, 0.92, -0.02], [-0.074, 0.52, 0.01], [-0.082, 0.1, -0.015]], [1, [0.066, 0.92, -0.01], [0.05, 0.54, 0.085], [-0.03, 0.12, 0.13]]];
  for (const [s, h, k, a] of legs) {
    const mid = (u, v, t) => u.map((c, i) => c + (v[i] - c) * t);
    limb(m, K.LEG, still, [[...h, 0.078], [...mid(h, k, 0.5), 0.069], [...k, 0.05]], 16, true, [crease(0.97, [0, 0.2, -1], 0.03, 0.26)]);
    limb(m, K.TOP, still, [[h[0], h[1] + 0.02, h[2], 0.084], [...mid(h, k, 0.42), 0.077]], 16);
    limb(m, K.BAND_L, still, [[...mid(h, k, 0.56), 0.0705], [...mid(h, k, 0.62), 0.068]], 16);
    limb(m, K.LEG, still, [[...k, 0.05], [...mid(k, a, 0.32), 0.052], [...a, 0.032]], 16, true);
    limb(m, K.TOP, still, [[a[0], a[1] + 0.08, a[2], 0.047], [a[0], a[1] - 0.02, a[2], 0.04]], 12);
    const [fx, fz] = [a[0] + s * 0.005, a[2]];
    limb(m, K.TOP, still, [[fx, 0.06, fz - 0.035, 0.034, 0.036], [fx + s * 0.008, 0.058, fz + 0.04, 0.038, 0.038], [fx + s * 0.016, 0.04, fz + 0.13, 0.03, 0.022]], 12, true);
    limb(m, K.RED, still, [[fx, 0.013, fz - 0.045, 0.038, 0.013], [fx + s * 0.008, 0.013, fz + 0.05, 0.043, 0.013], [fx + s * 0.017, 0.013, fz + 0.14, 0.034, 0.012]], 12, true);
  }
  limb(m, K.TOP, still, [[0, 0.87, -0.01, 0.13, 0.098], [0, 0.99, -0.01, 0.12, 0.092]], 20);
  yield;
  // The body, with what heroes-model.js lucy() has on it.
  const y = 0.85;
  limb(m, K.TOP, torso, [[0, 0.1 + y, -0.014, 0.118, 0.09], [0, 0.24 + y, -0.012, 0.094, 0.074], [0, 0.36 + y, -0.004, 0.112, 0.09], [0, 0.43 + y, -0.006, 0.12, 0.084]], 20);
  limb(m, K.SKIN_L, torso, [[0, 0.42 + y, -0.006, 0.121, 0.08], [0, 0.485 + y, -0.004, 0.128, 0.064], [0, 0.52 + y, 0, 0.07, 0.05]], 20);
  limb(m, K.TOP, torso, [[0, 0.52 + y, 0.002, 0.05, 0.047], [0, 0.565 + y, 0.007, 0.046, 0.046]], 16);
  limb(m, K.TOP, torso, [[0, 0.42 + y, 0.07, 0.028, 0.012], [0, 0.53 + y, 0.044, 0.022, 0.012]], 8);
  ball(m, K.RED, torso, [0, 0.522 + y, 0.054], [0.021, 0.012, 0.01], 8);
  wrap(m, K.WHITE, torso, [0, -0.02], [[0.13 + y, 0.142, 0.112], [0.23 + y, 0.152, 0.118], [0.33 + y, 0.168, 0.12], [0.4 + y, 0.176, 0.118]], 1.1, 0.012, (f) => -0.03 * Math.max(-f, 0));
  wrap(m, K.HOOD, torso, [0, -0.022], [[0.325 + y, 0.172, 0.13], [0.37 + y, 0.186, 0.15], [0.425 + y, 0.178, 0.132]], 1.2, 0.03, (f) => -0.028 * Math.max(-f, 0));
  limb(m, K.SKIN_L, torso, [[0, 0.51 + y, 0.004, 0.038], [0, 0.63 + y, 0.016, 0.037]], 14);
  yield;
  // One arm folded over her, the other hand up by her chin.
  const arms = [[-1, right, [-0.19, 0.25 + y, 0.05], [0.03, 0.24 + y, 0.145]], [1, left, [0.17, 0.25 + y, 0.09], [0.085, 0.47 + y, 0.15]]];
  for (const [s, p, e, w] of arms) {
    limb(m, K.SKIN_L, p, [[s * 0.112, 0.475 + y, -0.004, 0.042], [s * 0.152, 0.4 + y, 0.01, 0.04], [...e, 0.032]], 14, true);
    const on = (t) => e.map((v, i) => v + (w[i] - v) * t);
    limb(m, K.WHITE, p, [[s * 0.166, 0.375 + y, 0.014, 0.056], [s * 0.182, 0.31 + y, 0.034, 0.064], [...e, 0.057]], 18, true, [crease(0.95, [-s * 0.3, 0.2, 1], 0.055, 0.3)]);
    limb(m, K.HOOD, p, [[s * 0.158, 0.4 + y, 0.006, 0.057], [s * 0.165, 0.38 + y, 0.012, 0.067], [s * 0.174, 0.35 + y, 0.022, 0.062]], 16);
    limb(m, K.WHITE, p, [[...e, 0.057], [...on(0.45), 0.058], [...on(0.74), 0.045]], 18, true, [crease(0.05, [-s * 0.3, 0.2, 1], 0.055, 0.3), crease(0.9, [s, 0, 0.7], 0.04, 0.32)]);
    limb(m, K.HOOD, p, [[...on(0.72), 0.042], [...on(0.88), 0.036]], 12);
    limb(m, K.SKIN_L, p, [[...on(0.86), 0.024, 0.02], [...on(1.04), 0.03, 0.017], [...on(1.2), 0.024, 0.012]], 10, true);
    if (s > 0) for (let i = 0; i < 3; i++) limb(m, K.SKIN_L, p, [[w[0] - 0.018 + i * 0.016, w[1] + 0.05, w[2] + 0.002, 0.0085], [w[0] - 0.03 + i * 0.015, w[1] + 0.075, w[2] - 0.006, 0.008], [w[0] - 0.046 + i * 0.013, w[1] + 0.068, w[2] - 0.018, 0.007]], 6, true);
  }
  yield;
  lucyHead(m, K, top, CHIN);
}

/** Lucy, afraid for somebody: what is over the smile of heroes.js (LUCY), and what
 *  has run from her eye. GLSL, after lucyOf's own (tower.js, fall.js). */
export const AFRAID = (K) => /* glsl */ `
  if (k == ${K.FACE_L} && vHead.z > 0.0) {
    vec2 q_ = vHead.xy - vec2(0.0, 0.04);
    col = mix(col, mix(shade, LIT[k], lit), in_(max(abs(q_.x) - 0.022, abs(q_.y) - 0.0125)));
    float o_ = length(q_ / vec2(0.0125 - 0.18 * q_.y, 0.0088)) - 1.0;
    col = line_(col, (o_ - 0.12) * 0.009);
    col = mix(col, ${ink("#7c1f3c")}, in_(o_ * 0.009));
    col = mix(col, ${ink("#f4f0fa")}, in_(max(o_ * 0.009, 0.0036 - q_.y)));
    vec2 e_ = vec2(-vHead.x, vHead.y);
    float t_ = min(stroke(e_, vec2(0.036, 0.0965), vec2(0.039, 0.074), 0.0022), stroke(e_, vec2(0.039, 0.074), vec2(0.035, 0.05), 0.0012));
    col = mix(col, ${ink("#f0486a")}, in_(t_));
  }
`;

/** `lids`: how far down they are; under nothing, she stares. */
export const lucyOf = (rim, { key = [-0.45, 0.5, 0.74], lids = 0.2 } = {}) => ({
  name: "lucy",
  kinds: ["SKIN_L", "FACE_L", "HAIR_L", "WHITE", "HOOD", "TOP", "LEG", "BAND_L", "RED"],
  paint: {
    SKIN_L: ["#e2d2ec", "#8480cc"], FACE_L: ["#e2d2ec", "#8480cc"], HAIR_L: ["#d8daf8", "#8a84d0"],
    WHITE: ["#eceaf8", "#8a8ac6"], HOOD: ["#2f2a48", "#141026"], TOP: ["#373256", "#17132a"], LEG: ["#544c74", "#251f42"], BAND_L: ["#1f1b2e", "#0f0c18"], RED: ["#e2393c", "#7c1730"],
  },
  limbs: ["still", "torso", "head", "right", "left"],
  from: { torso: "still", head: "torso", right: "torso", left: "torso" },
  joints: { torso: [0, 0.95, -0.01], head: [0, 1.44, 0.01], right: [-0.115, 1.32, 0], left: [0.115, 1.32, 0] },
  chin: CHIN,
  mouth: [0, 0.0405, 0.0112],
  key,
  edge: 0.2,
  rim,
  sees: 12,
  close: 3,
  model,
  helpers: (K) => LUCY(K, "(1.0 - uShut)"),
  glsl: (K, P) => /* glsl */ `
    if (k == ${K.SKIN_L} && vPart == ${P.torso} && vBody.y > 1.385) { lit *= 1.0 - in_(-0.03 + 0.4 * vHead.x - vHead.y); col = mix(shade, LIT[k], lit); }
    if (k == ${K.FACE_L} && vHead.z > 0.0) col = lucyFace(col, vHead.xy, lit);
    else if (k == ${K.HAIR_L}) col = lucyHair(col, vHead, lit);
    else if (k == ${K.TOP} && vPart == ${P.torso} && vBody.z > 0.0) col = mix(col, ${ink("#6a62a0")}, in_(min(abs(abs(vBody.x) - 0.05 - 0.2 * abs(vBody.y - 1.08)) - 0.0016, abs(vBody.y - 1.02) - 0.0016)) * 0.9);
  `,
  pose(clock, { look, near }) {
    const t = ((clock % ROUND) + ROUND) % ROUND;
    const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
    // (Nobody near: she looks along the carriage, and out.)
    const idle = 0.3 * w(2) * (1 - near);
    return {
      torso: [-0.03 + 0.011 * w(6), 0.12 * look, 0.035],
      head: [0.03 + 0.05 * (1 - near) + 0.01 * w(6, 0.2), look * 0.8 + idle, 0.09],
      right: [0.012 * w(6, 0.1), 0, 0],
      left: [0.02 * w(5, 0.3), 0, 0.01 * w(4)],
      // (Her lids are never all the way up; or hardly ever.)
      shut: lids + (1 - lids) * blinks(t, [2.9, 8.8, 13.6, 14.1, 20.3]),
    };
  },
});
