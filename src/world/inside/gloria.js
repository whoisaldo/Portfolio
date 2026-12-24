// src/world/inside/gloria.js: Gloria Martinez, David's mother, home off a
// double shift and asleep sitting up: red hair out of its bun, two red squares
// under one eye, the yellow of an ambulance jacket with its collar up, jeans,
// boots she did not take off. She wakes when somebody comes up to her.
//
// Sat facing +z on a seat 0.46 m high, the left hand at +x, in metres.
import { crease, skull } from "../crew-model.js";
import { ball, fingers, head, limb, spike, wrap } from "../heroes-model.js";
import { ink } from "./kit.js";
import { blinks } from "./figure.js";

const CHIN = [0, 1.075, -0.05];
const ROUND = 19;

function* model(m, K, P) {
  const { still, leg, torso, head: top, arms } = P;
  for (const s of [1, -1]) {
    const x = s * 0.1;
    const p = s > 0 ? leg : still; // (the one can be moved: wreck.js)
    limb(m, K.JEANS, p, [[x, 0.55, -0.12, 0.105, 0.098], [x + s * 0.02, 0.555, 0.14, 0.094], [x + s * 0.03, 0.545, 0.36, 0.078], [x + s * 0.03, 0.49, 0.43, 0.072], [x + s * 0.035, 0.3, 0.41, 0.064], [x + s * 0.035, 0.16, 0.39, 0.056]], 14, true, [crease(0.05, [0, 1, 0.2], 0.05), crease(0.6, [0, -1, -0.4], 0.045, 0.34)]);
    limb(m, K.BOOT, p, [[x + s * 0.035, 0.24, 0.395, 0.064], [x + s * 0.035, 0.08, 0.385, 0.056]], 12);
    limb(m, K.BOOT, p, [[x + s * 0.035, 0.065, 0.35, 0.05, 0.06], [x + s * 0.045, 0.06, 0.46, 0.053, 0.052], [x + s * 0.055, 0.045, 0.57, 0.042, 0.034]], 10, true);
    limb(m, K.SOLE, p, [[x + s * 0.035, 0.014, 0.33, 0.052, 0.014], [x + s * 0.045, 0.014, 0.46, 0.057, 0.014], [x + s * 0.055, 0.014, 0.59, 0.045, 0.013]], 10, true);
  }
  limb(m, K.JEANS, still, [[0, 0.47, -0.12, 0.17, 0.13], [0, 0.62, -0.12, 0.165, 0.12]], 20);
  yield;
  // A black top; the jacket over it, open, too big, a pale band at its foot.
  limb(m, K.TOP, torso, [[0, 0.56, -0.115, 0.142, 0.105], [0, 0.72, -0.12, 0.136, 0.105], [0, 0.87, -0.12, 0.158, 0.116], [0, 0.975, -0.125, 0.155, 0.095], [0, 1.03, -0.125, 0.075, 0.066]], 22);
  const loose = (u, y) => [0.22 * Math.max(0, 1 - Math.abs(y - 0.7) / 0.2), u * 2.4 + y * 9];
  wrap(m, K.YELLOW, torso, [0, -0.12], [[0.53, 0.205, 0.15], [0.66, 0.196, 0.146], [0.82, 0.2, 0.15], [0.95, 0.205, 0.136], [1.015, 0.135, 0.1]], 0.46, 0.018, null, loose);
  wrap(m, K.BAND, torso, [0, -0.12], [[0.585, 0.208, 0.153], [0.635, 0.205, 0.151]], 0.45, 0.02);
  // The collar stands to her ears, a pale edge to it and a light inside.
  wrap(m, K.YELLOW, torso, [0, -0.125], [[0.99, 0.132, 0.104], [1.06, 0.124, 0.114], [1.135, 0.13, 0.128]], 0.62, 0.014);
  wrap(m, K.LINING, torso, [0, -0.125], [[1.0, 0.118, 0.09], [1.065, 0.11, 0.1], [1.133, 0.117, 0.115]], 0.64, 0.008);
  wrap(m, K.BAND, torso, [0, -0.125], [[1.13, 0.132, 0.13], [1.148, 0.134, 0.132]], 0.61, 0.02);
  limb(m, K.SKIN, torso, [[0, 0.98, -0.105, 0.05], [0, 1.12, -0.085, 0.047]], 12);
  yield;
  // Her arms, folded over herself.
  for (const [s, e, w] of [[-1, [-0.275, 0.74, -0.02], [0.05, 0.725, 0.105]], [1, [0.275, 0.72, -0.03], [-0.07, 0.765, 0.13]]]) {
    ball(m, K.YELLOW, arms, [s * 0.19, 0.945, -0.12], [0.086, 0.078, 0.082], 14);
    limb(m, K.YELLOW, arms, [[s * 0.2, 0.935, -0.12, 0.078], [s * 0.25, 0.84, -0.075, 0.078], [...e, 0.068]], 13, true, [crease(0.9, [s, -0.2, 0.6], 0.05, 0.34)]);
    limb(m, K.YELLOW, arms, [[...e, 0.068], [(e[0] + w[0]) / 2, (e[1] + w[1]) / 2, (e[2] + w[2]) / 2 + 0.02, 0.066], [...w, 0.055]], 13, true, [crease(0.08, [s, -0.2, -0.6], 0.05, 0.34)]);
    limb(m, K.BAND, arms, [[e[0] + (w[0] - e[0]) * 0.72, e[1] + (w[1] - e[1]) * 0.72, e[2] + (w[2] - e[2]) * 0.72 + 0.012, 0.066], [e[0] + (w[0] - e[0]) * 0.86, e[1] + (w[1] - e[1]) * 0.86, e[2] + (w[2] - e[2]) * 0.86 + 0.006, 0.063]], 13);
    // (The one hand is under the other arm; the other lies on that sleeve.)
    if (s < 0) continue;
    limb(m, K.SKIN, arms, [[...w, 0.034, 0.026], [w[0] - 0.05, w[1] + 0.004, w[2] + 0.024, 0.042, 0.022], [w[0] - 0.088, w[1] + 0.008, w[2] + 0.026, 0.04, 0.019]], 9, true);
    fingers(m, K.SKIN, arms, 0.0112, [-1.5, -0.5, 0.5, 1.5].map((f) => [0, 0.4, 0.8, 1.1].map((t) => [w[0] - 0.085 - 0.056 * t, w[1] + 0.008 + f * 0.0195, w[2] + 0.034 - 0.012 * t - 0.022 * t * t])));
  }
  yield;
  // The head: hair parted at the left and across the brow, a long lock at
  // each side of it, and a bun coming down behind.
  const [, hy, hz] = CHIN;
  head(m, K.FACE, top, [0, hy, hz], skull(0.075, 0.093, 1), [0.06, 0.073, 0.12, 0.021, 0.0105], 38, 3);
  for (const s of [1, -1]) ball(m, K.SKIN, top, [s * 0.077, hy + 0.09, hz - 0.012], [0.011, 0.026, 0.017], 10);
  ball(m, K.HAIR, top, [0, hy + 0.152, hz - 0.018], [0.089, 0.1, 0.108], 22, 0.44, 1);
  wrap(m, K.HAIR, top, [0, hz - 0.018], [[hy + 0.03, 0.072, 0.092], [hy + 0.1, 0.085, 0.106], [hy + 0.17, 0.09, 0.11]], 1.22, 0.016);
  ball(m, K.HAIR, top, [0.012, hy + 0.255, hz - 0.085], [0.052, 0.045, 0.05], 12);
  const lock = (at, way, long, wide, bend = 0) => spike(m, K.HAIR, top, [at[0], hy + at[1], hz + at[2]], way, long, wide, bend);
  for (const [x, way, long, wide] of [[0.03, [-0.9, -0.55, 0.28], 0.13, 0.036], [0.018, [-1, -0.3, 0.2], 0.125, 0.034], [0.036, [-0.62, -0.85, 0.34], 0.12, 0.028], [0.04, [0.5, -0.9, 0.2], 0.12, 0.03]]) lock([x, 0.225, 0.07], way, long, wide, 0.04);
  lock([-0.078, 0.18, 0.05], [-0.12, -1, 0.16], 0.24, 0.026, -0.05);
  lock([0.08, 0.18, 0.044], [0.16, -1, 0.12], 0.27, 0.028, -0.05);
  lock([0.045, 0.27, -0.1], [0.7, -0.3, -0.5], 0.09, 0.013);
  lock([-0.03, 0.285, -0.095], [-0.6, 0.12, -0.8], 0.07, 0.011);
}

const helpers = (K) => /* glsl */ `
  // Her face: level brown eyes, tired under them; two red squares; a mouth
  // that is nearly smiling.
  vec3 gloria(vec3 col, vec2 p, float lit, float open) {
    vec2 m = vec2(abs(p.x), p.y);
    vec3 dark = SHADE[${K.FACE}];
    col = mix(col, dark, in_(max(max(p.x - 0.008, -p.x - 0.005), max(p.y - 0.074 + 0.35 * m.x, 0.066 - p.y))));
    col = mix(col, dark, in_(max(stroke(m, vec2(0.02, 0.0885), vec2(0.044, 0.087), 0.0022), 0.0)));
    col = eye(col, vec2(m.x - 0.034, p.y - 0.1035), vec2(0.0186, 0.0112), 0.15, open, 0.0027, ${ink("#7a4a2a")}, ${ink("#f4f2f6")}, ${ink("#b8aac4")});
    if (open < 0.3) col = line_(col, stroke(m, vec2(0.018, 0.0985), vec2(0.052, 0.101), 0.0021));
    col = line_(col, stroke(m, vec2(0.014, 0.1215), vec2(0.055, 0.129), 0.0023));
    vec2 q = p - vec2(-0.05, 0.075);
    col = mix(col, ${ink("#d8202e")}, in_(min(block(q, vec2(0.006), 0.0005), block(q - vec2(-0.0085, -0.0125), vec2(0.006), 0.0005))));
    col = mix(col, ${ink("#b0485a")}, in_(oval(p - vec2(0.0, 0.0395), vec2(0.0165, 0.0056))));
    col = line_(col, min(stroke(p, vec2(-0.018, 0.041), vec2(0.004, 0.0402), 0.0012), stroke(p, vec2(0.004, 0.0402), vec2(0.0205, 0.044), 0.0011)));
    return mix(col, dark, in_(stroke(p, vec2(-0.006, 0.0305), vec2(0.007, 0.0305), 0.0011)));
  }
`;

export const gloriaOf = (rim) => ({
  name: "gloria",
  kinds: ["SKIN", "FACE", "HAIR", "YELLOW", "BAND", "LINING", "TOP", "JEANS", "BOOT", "SOLE"],
  paint: {
    SKIN: ["#eba98a", "#7d4766"], FACE: ["#eba98a", "#7d4766"], HAIR: ["#d02a34", "#5c1030"], YELLOW: ["#f0d82e", "#8a5f3c"], BAND: ["#eef0dc", "#8c86a4"], LINING: ["#5fe6ff", "#2f9ad0"],
    TOP: ["#2c2638", "#120e1c"], JEANS: ["#5f7fd0", "#2c2f6c"], BOOT: ["#4a3a44", "#1e1622"], SOLE: ["#1c1822", "#0c0a12"],
  },
  limbs: ["still", "leg", "torso", "head", "arms"],
  from: { leg: "still", torso: "still", head: "torso", arms: "torso" },
  joints: { leg: [0.1, 0.55, -0.12], torso: [0, 0.56, -0.12], head: [0, 1.06, -0.09], arms: [0, 0.94, -0.12] },
  chin: CHIN,
  mouth: [0.001, 0.041, 0.0155],
  key: [0.35, 0.55, 0.76],
  edge: 0.3,
  rim,
  sees: 5,
  close: 3.1,
  model,
  helpers,
  glsl: (K, P) => /* glsl */ `
    if (k == ${K.FACE}) { lit *= 1.0 - in_(fringed(vHead.x, 0.15, 0.014, 17.0) - vHead.y); col = mix(shade, LIT[k], lit); if (vHead.z > 0.0) col = gloria(col, vHead.xy, lit, 1.0 - uShut); }
    else if (k == ${K.HAIR}) {
      col = line_(col, max(abs(fract(atan(vHead.x, vHead.z + 0.03) * 5.0 + vHead.y * 1.4) - 0.5) / 24.0 - 0.001, -vHead.y + 0.02));
      col = mix(col, ${ink("#ff6a58")}, in_(abs(vHead.y - 0.205 - 0.25 * vHead.x) - 0.007) * lit * step(0.0, vHead.z));
    } else if (k == ${K.LINING}) glow = 0.8;
    else if (k == ${K.YELLOW} && vPart == ${P.torso} && vBody.z > 0.0) col = line_(col, abs(block(vec2(abs(vBody.x) - 0.135, vBody.y - 0.77), vec2(0.036, 0.042), 0.005)) - 0.0014);
    else if (k == ${K.BAND}) col = mix(col, ${ink("#aab4c4")}, step(0.5, fract(vBody.y * 58.0)) * 0.5);
  `,
  /** Asleep, her head gone over; then up, looking at whoever it is. */
  pose(clock, { look, near }) {
    const t = ((clock % ROUND) + ROUND) % ROUND;
    const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
    const up = near * near * (3 - 2 * near);
    const mix = (a, b) => a + (b - a) * up;
    return {
      leg: [0, 0, 0],
      torso: [mix(-0.14, -0.05) + 0.014 * w(5), 0.1 * look * up, mix(0.12, 0.03)],
      head: [mix(0.42, 0.02) + 0.01 * w(5, 0.2), mix(-0.25, look * 0.85), mix(0.34, 0.07)],
      arms: [0.012 * w(5, 0.1), 0, 0],
      shut: Math.max(1 - up * 1.6, blinks(t, [2.6, 7.9, 12.3, 16.8])),
    };
  },
});
