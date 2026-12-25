// src/world/inside/claire.js: Claire Russell, who pours in Afterlife: dark hair in
// waves to the jaw, a dark shirt with its sleeves short and its collar open, a
// fine chain; at a glass with a cloth, whoever she listens to.
//
// At the origin, facing +z, the left hand at +x, in metres.
import { crease, skull } from "../crew-model.js";
import { ball, head, limb, wrap } from "../heroes-model.js";
import { ink } from "./kit.js";
import { blinks } from "./figure.js";

const CHIN = [0, 1.5, 0.034];
const ROUND = 19;

function* model(m, K, P) {
  const { still, torso, head: top, right, left } = P;
  limb(m, K.JEANS, still, [[0, 0.92, 0, 0.15, 0.11], [0, 1.03, 0, 0.13, 0.1]], 18);
  for (const s of [1, -1]) limb(m, K.JEANS, still, [[s * 0.075, 0.94, 0, 0.09], [s * 0.09, 0.5, 0.02, 0.062], [s * 0.095, 0.06, 0, 0.05]], 12);
  yield;
  limb(m, K.SHIRT, torso, [[0, 0.98, 0, 0.128, 0.098], [0, 1.1, 0.002, 0.112, 0.088], [0, 1.24, 0.012, 0.136, 0.108], [0, 1.35, 0.004, 0.142, 0.092], [0, 1.42, -0.002, 0.1, 0.066]], 24, false, [crease(0.2, [0.4, 0.3, 1], 0.05, 0.24)]);
  limb(m, K.SKIN, torso, [[0, 1.39, 0.004, 0.066, 0.06], [0, 1.43, 0.002, 0.05], [0, 1.54, 0.014, 0.043]], 14);
  wrap(m, K.SHIRT, torso, [0, -0.004], [[1.38, 0.1, 0.084], [1.435, 0.084, 0.076], [1.475, 0.092, 0.08]], 0.95, 0.01, (f) => -0.05 * Math.max(f, 0));
  yield;
  // Both hands before her: a glass in one, the cloth in the other.
  for (const [s, p, e, w] of [[-1, right, [-0.2, 1.12, 0.09], [-0.05, 1.17, 0.27]], [1, left, [0.2, 1.11, 0.08], [0.05, 1.14, 0.26]]]) {
    const on = (t) => e.map((v, i) => v + (w[i] - v) * t);
    limb(m, K.SHIRT, p, [[s * 0.135, 1.38, 0, 0.054], [s * 0.165, 1.3, 0.012, 0.058], [s * 0.18, 1.235, 0.03, 0.053]], 14, true, [crease(0.9, [-s, 0.1, 0.6], 0.03, 0.3)]);
    limb(m, K.SKIN, p, [[s * 0.176, 1.25, 0.026, 0.037], [...e, 0.032], [...on(0.5), 0.03], [...w, 0.022]], 13, true);
    limb(m, K.SKIN, p, [[...on(0.98), 0.024, 0.02], [...on(1.16), 0.032, 0.02], [...on(1.34), 0.026, 0.014]], 10, true);
    for (let i = 0; i < 4; i++) limb(m, K.SKIN, p, [[w[0] - s * 0.012, w[1] + 0.034 - i * 0.018, w[2] + 0.062, 0.0095], [w[0] - s * 0.045, w[1] + 0.03 - i * 0.018, w[2] + 0.066, 0.009], [w[0] - s * 0.052, w[1] + 0.026 - i * 0.018, w[2] + 0.044, 0.008]], 6, true);
    if (s < 0) limb(m, K.GLASS, p, [[0.0, 1.12, 0.32, 0.03], [0.0, 1.235, 0.325, 0.037]], 12);
    else {
      limb(m, K.CLOTH, p, [[0.012, 1.215, 0.345, 0.03, 0.02], [0.04, 1.17, 0.35, 0.042, 0.022], [0.055, 1.08, 0.34, 0.034, 0.012], [0.06, 1.0, 0.33, 0.02, 0.008]], 10, true);
      limb(m, K.BAND, p, [[...on(0.8), 0.028], [...on(0.88), 0.027]], 10);
    }
  }
  yield;
  const [, y, z] = CHIN;
  head(m, K.FACE, top, [0, y, z], skull(0.072, 0.09, 1), [0.06, 0.073, 0.12, 0.02, 0.0112], 34, 3);
  for (const s of [1, -1]) {
    ball(m, K.SKIN, top, [s * 0.075, y + 0.088, z - 0.006], [0.01, 0.024, 0.016], 8);
    limb(m, K.RING, top, [[s * 0.081, y + 0.066, z - 0.002, 0.0035], [s * 0.083, y + 0.03, z - 0.002, 0.0035]], 5);
  }
  // The hair: parted on the left, and in waves down to the jaw either side.
  ball(m, K.HAIR, top, [0, y + 0.145, z - 0.01], [0.09, 0.118, 0.116], 22, 0.48, 1);
  limb(m, K.HAIR, top, [[0, y + 0.19, z - 0.05, 0.09, 0.076], [0, y + 0.1, z - 0.07, 0.096, 0.066], [0, y + 0.02, z - 0.066, 0.092, 0.05], [0, y - 0.03, z - 0.055, 0.06, 0.03]], 16);
  for (const [s, wide] of [[-1, 1], [1, 0.82]]) {
    limb(m, K.HAIR, top, [[s * 0.018, y + 0.245, z + 0.045, 0.03, 0.026], [s * 0.066, y + 0.205, z + 0.066, 0.034 * wide, 0.024], [s * 0.094, y + 0.13, z + 0.046, 0.03 * wide, 0.026], [s * 0.086, y + 0.07, z + 0.036, 0.03 * wide, 0.028], [s * 0.1, y + 0.015, z + 0.02, 0.032 * wide, 0.026], [s * 0.078, y - 0.035, z + 0.016, 0.012, 0.012]], 11, true);
    limb(m, K.HAIR, top, [[s * 0.07, y + 0.2, z + 0.0, 0.04, 0.05], [s * 0.1, y + 0.09, z - 0.02, 0.032, 0.046], [s * 0.104, y + 0.01, z - 0.022, 0.034, 0.04], [s * 0.084, y - 0.04, z - 0.02, 0.014, 0.018]], 10, true);
  }
}

export const claireOf = (rim) => ({
  name: "claire",
  kinds: ["SKIN", "FACE", "HAIR", "SHIRT", "JEANS", "CLOTH", "GLASS", "BAND", "RING"],
  paint: {
    SKIN: ["#b6ecc4", "#4b9a83"], FACE: ["#b6ecc4", "#4b9a83"], HAIR: ["#2c4a44", "#0c1a1a"], SHIRT: ["#23413c", "#0c1a1a"], JEANS: ["#1f3a40", "#0b181c"],
    CLOTH: ["#d8f5dc", "#6fae96"], GLASS: ["#c8fff0", "#5fc0ac"], BAND: ["#12211f", "#081010"], RING: ["#e6f08a", "#8a9a3a"],
  },
  limbs: ["still", "torso", "head", "right", "left"],
  from: { torso: "still", head: "torso", right: "torso", left: "torso" },
  joints: { torso: [0, 1.0, 0], head: [0, 1.5, 0.01], right: [-0.14, 1.36, 0], left: [0.14, 1.36, 0] },
  chin: CHIN,
  mouth: [0.0015, 0.039, 0.0145],
  key: [-0.3, 0.7, 0.62],
  edge: 0.2,
  rim,
  sees: 6,
  close: 3,
  model,
  glsl: (K, P) => /* glsl */ `
    vec2 m = vec2(abs(vHead.x), vHead.y);
    if (k == ${K.SKIN} && vPart == ${P.torso}) { lit *= 1.0 - in_(-0.028 + 0.4 * vHead.x - vHead.y); col = mix(shade, LIT[k], lit); col = mix(col, ${ink("#e6f08a")}, in_(abs(vHead.y + 0.085 - 1.4 * vHead.x * vHead.x) - 0.0014)); }
    if (k == ${K.FACE} && vHead.z > 0.0) {
      lit *= 1.0 - in_(0.158 - 0.42 * abs(vHead.x - 0.016) - vHead.y);
      col = mix(shade, LIT[k], clamp(lit, 0.0, 1.0));
      col = mix(col, shade, in_(max(max(vHead.x - 0.008, -vHead.x - 0.004), max(vHead.y - 0.072 + 0.35 * m.x, 0.064 - vHead.y))));
      col = eye(col, vec2(m.x - 0.031, vHead.y - 0.1015), vec2(0.0172, 0.0098), 0.16, 1.0 - uShut, 0.0034, ${ink("#2c5a4a")}, ${ink("#eafff0")}, ${ink("#a8d8c4")});
      col = line_(col, stroke(m, vec2(0.013, 0.1185), vec2(0.034, 0.1265), 0.0022));
      col = line_(col, stroke(m, vec2(0.034, 0.1265), vec2(0.052, 0.12), 0.0016));
      col = mix(col, ${ink("#7a4a44")}, in_(oval(vHead.xy - vec2(0.001, 0.0385), vec2(0.0165, 0.0056 + 0.0015 * uNear))));
      col = line_(col, stroke(vHead.xy, vec2(-0.015, 0.0388), vec2(0.018, 0.0395 + 0.002 * uNear), 0.0011));
    } else if (k == ${K.HAIR}) {
      float s = abs(fract(vHead.x * 15.0 + 0.5 * sin(vHead.y * 40.0)) - 0.5);
      col = line_(col, (s - 0.03) / 15.0);
      col = mix(col, ${ink("#4f9a88")}, in_(abs(vHead.y - 0.205 + 2.2 * vHead.x * vHead.x) - 0.007 - 0.005 * sin(vHead.x * 210.0)) * step(0.4, fract(vHead.x * 9.0 + 0.2)) * 0.8);
    } else if (k == ${K.SHIRT} && vPart == ${P.torso} && vBody.z > 0.03) {
      col = line_(col, max(abs(vBody.x) - 0.0014, vBody.y - 1.36));
      col = mix(col, ${ink("#6fae96")}, in_(max(abs(vBody.x) - 0.004, abs(fract(vBody.y * 13.0) - 0.5) / 13.0 - 0.005)));
      col = line_(col, max(abs(abs(vBody.x) - 0.07) - 0.036, abs(vBody.y - 1.25) - 0.0012));
    } else if (k == ${K.GLASS}) { col = mix(col, ${ink("#ffffff")}, in_(abs(dot(n, normalize(vec3(-0.6, 0.1, 0.8))) - 0.9) - 0.03)); }
  `,
  pose(clock, { look, near }) {
    const t = ((clock % ROUND) + ROUND) % ROUND;
    const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
    const rubs = 0.55 + 0.45 * Math.sign(w(2, 0.1));
    return {
      torso: [0.05 + 0.01 * w(5), 0.14 * look + 0.05 * w(2), 0.02 * w(1)],
      head: [0.2 - 0.17 * near + 0.02 * w(5, 0.2), look * 0.75, -0.06 - 0.05 * near],
      right: [0.02 * w(5, 0.1), 0, 0],
      left: [0.035 * rubs * w(26), 0.03 * rubs * w(26, 0.25), 0],
      shut: blinks(t, [2.1, 6.8, 11.4, 12.0, 16.9]),
    };
  },
});
