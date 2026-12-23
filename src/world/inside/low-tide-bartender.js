// src/world/inside/low-tide-bartender.js: the bartender at the Low Tide: sixty
// or near it, broad, grey hair cropped at the sides and rolled up on top, round
// amber glasses, a diver's rust-red apron over a striped jersey, a brass
// forearm where the pump had the other one. Pours without looking; looks up at
// whoever comes to the bar.
//
// Stood facing +z behind a counter 1.1 m high, the left hand at +x, in metres.
import { skull } from "../crew-model.js";
import { ball, head, limb as cut, spike, wrap } from "../heroes-model.js";
import { blinks } from "./figure.js";
import { ink } from "./kit.js";

const CHIN = [0, 1.5, 0.045];
const ROUND = 14;
/** Where the glass stands that is being filled. */
export const POUR = [-0.24, 1.1, 0.72];

/** A limb in few corners, for a full room: `cut` as it is, or, soft, bent
 *  through its points with `per` between each two and its ends drawn in. */
export const limbs = (most, per) => (m, k, p, path, n = 12, soft = false) => {
  const full = path.map(([x, y, z, w, d = w]) => [x, y, z, w, d]);
  if (!soft) return cut(m, k, p, full, Math.min(n, most));
  const at = (i) => full[Math.min(Math.max(i, 0), full.length - 1)];
  const through = full.slice(1).flatMap((_, i) => Array.from({ length: per }, (__, s) => {
    const u = s / per;
    return full[0].map((___, c) => { const [a, b, d, e] = [at(i - 1)[c], at(i)[c], at(i + 1)[c], at(i + 2)[c]]; return b + 0.5 * u * (d - a + u * (2 * a - 5 * b + 4 * d - e + u * (3 * (b - d) + e - a))); });
  }));
  const end = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); const r = Math.min(a[3], a[4]) * 0.7; return [...[0, 1, 2].map((c) => a[c] + ((a[c] - b[c]) / l) * r), a[3] * 0.66, a[4] * 0.66]; };
  return cut(m, k, p, [end(full[0], full[1]), ...through, full.at(-1), end(full.at(-1), full.at(-2))], Math.min(n, most));
};
const limb = limbs(11, 3);

function* model(m, K, P) {
  const { still, torso, head: top, right, left, stream } = P;
  for (const s of [1, -1]) {
    limb(m, K.TROUSER, still, [[s * 0.1, 0.92, 0, 0.11], [s * 0.14, 0.5, 0.03, 0.082], [s * 0.17, 0.12, -0.02, 0.07]], 10, true);
    limb(m, K.BOOT, still, [[s * 0.17, 0.05, -0.06, 0.06, 0.05], [s * 0.18, 0.05, 0.08, 0.064, 0.05], [s * 0.19, 0.035, 0.2, 0.05, 0.034]], 9, true);
  }
  limb(m, K.TROUSER, still, [[0, 0.84, 0, 0.19, 0.14], [0, 1.0, 0, 0.19, 0.145]], 22);
  // The jersey, and the apron over it, tied behind.
  limb(m, K.JERSEY, torso, [[0, 0.94, 0, 0.19, 0.145], [0, 1.1, 0.005, 0.195, 0.15], [0, 1.27, 0.012, 0.215, 0.155], [0, 1.39, 0, 0.2, 0.125], [0, 1.46, -0.008, 0.09, 0.08]], 28);
  wrap(m, K.APRON, torso, [0, 0.004], [[0.72, 0.215, 0.18], [0.95, 0.208, 0.166], [1.12, 0.21, 0.165], [1.14, 0.21, 0.165]], 0.0, 0.012);
  limb(m, K.APRON, torso, [[0, 1.1, 0.146, 0.135, 0.03], [0, 1.24, 0.152, 0.115, 0.03], [0, 1.35, 0.118, 0.085, 0.024]], 16);
  for (const s of [-1, 1]) limb(m, K.STRAP, torso, [[s * 0.075, 1.33, 0.13, 0.014], [s * 0.088, 1.42, 0.075, 0.014], [s * 0.07, 1.47, -0.02, 0.014]], 7, true);
  limb(m, K.STRAP, torso, [[0, 1.06, 0.004, 0.216, 0.172], [0, 1.085, 0.004, 0.216, 0.172]], 26);
  limb(m, K.CLOTH, torso, [[0.13, 1.07, 0.16, 0.045, 0.012], [0.14, 0.95, 0.18, 0.05, 0.012], [0.135, 0.85, 0.18, 0.035, 0.012]], 9, true);
  limb(m, K.SKIN, torso, [[0, 1.43, 0.0, 0.062], [0, 1.53, 0.02, 0.057]], 14);
  limb(m, K.JERSEY, torso, [[0, 1.45, 0, 0.082, 0.076], [0, 1.488, 0.004, 0.074, 0.07]], 18);
  yield;
  // The right: up, a bottle over the glass. Sleeve to the elbow.
  ball(m, K.JERSEY, right, [-0.215, 1.385, 0], [0.085, 0.08, 0.085], 14);
  const [re, rw] = [[-0.36, 1.25, 0.2], [-0.29, 1.42, 0.44]];
  limb(m, K.JERSEY, right, [[-0.22, 1.38, 0, 0.074], [-0.3, 1.31, 0.1, 0.073], [...re, 0.062]], 13, true);
  limb(m, K.JERSEY, right, [[-0.352, 1.262, 0.2, 0.064], [-0.338, 1.295, 0.255, 0.064]], 13);
  limb(m, K.SKIN, right, [[...re, 0.05], [-0.335, 1.32, 0.3, 0.05], [...rw, 0.034]], 13, true);
  limb(m, K.SKIN, right, [[...rw, 0.034], [-0.292, 1.452, 0.47, 0.05, 0.046], [-0.285, 1.475, 0.5, 0.04]], 10, true);
  for (let i = 0; i < 4; i++) limb(m, K.SKIN, right, [[-0.325 + i * 0.008, 1.5 - i * 0.022, 0.445 + i * 0.024, 0.013], [-0.29 + i * 0.008, 1.535 - i * 0.022, 0.475 + i * 0.024, 0.0135], [-0.245 + i * 0.008, 1.51 - i * 0.022, 0.46 + i * 0.024, 0.011]], 6, true);
  // (The bottle, its neck down toward the glass.)
  limb(m, K.BOTTLE, right, [[-0.32, 1.55, 0.34, 0.042], [-0.283, 1.46, 0.5, 0.042], [-0.27, 1.425, 0.56, 0.036], [-0.258, 1.395, 0.61, 0.015], [-0.245, 1.36, 0.67, 0.014]], 12);
  limb(m, K.LABEL, right, [[-0.306, 1.515, 0.402, 0.0435], [-0.29, 1.477, 0.47, 0.0435]], 12);
  // The left, of brass from the elbow, flat on the counter by the glass.
  ball(m, K.JERSEY, left, [0.215, 1.385, 0], [0.085, 0.08, 0.085], 14);
  limb(m, K.JERSEY, left, [[0.22, 1.38, 0, 0.074], [0.3, 1.28, 0.05, 0.073], [0.34, 1.2, 0.12, 0.064], [0.325, 1.19, 0.17, 0.062]], 13, true);
  limb(m, K.BRASS, left, [[0.332, 1.195, 0.15, 0.05], [0.29, 1.17, 0.3, 0.052], [0.24, 1.145, 0.47, 0.036]], 10);
  for (const t of [0.25, 0.5, 0.78]) limb(m, K.DARK, left, [[0.332 - 0.092 * t, 1.195 - 0.05 * t, 0.15 + 0.32 * t, 0.056 - 0.012 * t], [0.332 - 0.092 * (t + 0.05), 1.195 - 0.05 * (t + 0.05), 0.15 + 0.32 * (t + 0.05), 0.056 - 0.012 * t]], 10);
  limb(m, K.BRASS, left, [[0.24, 1.14, 0.46, 0.036, 0.03], [0.22, 1.128, 0.53, 0.045, 0.024], [0.21, 1.12, 0.57, 0.04, 0.018]], 10, true);
  for (let i = 0; i < 4; i++) limb(m, K.BRASS, left, [[0.246 - i * 0.024, 1.124, 0.565, 0.012], [0.24 - i * 0.026, 1.126, 0.61, 0.012], [0.236 - i * 0.027, 1.112, 0.645, 0.01]], 7, true);
  yield;
  // The glass, and what runs into it.
  limb(m, K.GLASS, still, [[POUR[0], POUR[1], POUR[2], 0.034], [POUR[0], POUR[1] + 0.12, POUR[2], 0.043]], 14);
  limb(m, K.BOOZE, still, [[POUR[0], POUR[1] + 0.012, POUR[2], 0.036], [POUR[0], POUR[1] + 0.07, POUR[2], 0.0405]], 14);
  limb(m, K.BOOZE, stream, [[-0.244, 1.362, 0.672, 0.007], [-0.241, 1.31, 0.705, 0.006], [POUR[0], 1.15, POUR[2], 0.005]], 7);
  // The head: a jaw, ears with a ring in one, the hair, the glasses.
  const [, hy, hz] = CHIN;
  head(m, K.FACE, top, [0, hy, hz], skull(0.086, 0.096), [0.06, 0.074, 0.122, 0.025, 0.0135], 28, 2);
  for (const s of [1, -1]) ball(m, K.SKIN, top, [s * 0.087, hy + 0.095, hz - 0.012], [0.012, 0.028, 0.018], 10);
  for (let i = 0; i < 7; i++) { const [a, b] = [(i / 7) * Math.PI * 2, ((i + 1) / 7) * Math.PI * 2]; limb(m, K.BRASS, top, [[0.096, hy + 0.057 + Math.cos(a) * 0.014, hz - 0.012 + Math.sin(a) * 0.014, 0.003], [0.096, hy + 0.057 + Math.cos(b) * 0.014, hz - 0.012 + Math.sin(b) * 0.014, 0.003]], 4); }
  ball(m, K.SIDE, top, [0, hy + 0.15, hz - 0.018], [0.092, 0.098, 0.108], 22, 0.36, 1);
  limb(m, K.HAIR, top, [[-0.05, hy + 0.236, hz + 0.055, 0.03, 0.036], [0.0, hy + 0.252, hz + 0.066, 0.04, 0.042], [0.055, hy + 0.236, hz + 0.05, 0.028, 0.034]], 14, true);
  limb(m, K.HAIR, top, [[0, hy + 0.25, hz + 0.045, 0.064, 0.036], [0, hy + 0.262, hz - 0.03, 0.066, 0.038], [0, hy + 0.215, hz - 0.105, 0.05, 0.036]], 14, true);
  spike(m, K.HAIR, top, [0.04, hy + 0.24, hz + 0.075], [0.5, -0.7, 0.3], 0.07, 0.012);
  for (const s of [1, -1]) {
    limb(m, K.BRASS, top, [[s * 0.036, hy + 0.106, hz + 0.099, 0.0275], [s * 0.036, hy + 0.106, hz + 0.106, 0.0275]], 18);
    limb(m, K.LENS, top, [[s * 0.036, hy + 0.106, hz + 0.105, 0.0235], [s * 0.036, hy + 0.106, hz + 0.1085, 0.0225]], 18);
    limb(m, K.BRASS, top, [[s * 0.062, hy + 0.112, hz + 0.1, 0.003], [s * 0.086, hy + 0.113, hz + 0.03, 0.003], [s * 0.089, hy + 0.11, hz - 0.01, 0.003]], 5);
  }
  limb(m, K.BRASS, top, [[-0.012, hy + 0.112, hz + 0.108, 0.003], [0.012, hy + 0.112, hz + 0.108, 0.003]], 5);
}

const helpers = (K) => /* glsl */ `
  vec3 barFace(vec3 col, vec2 p) {
    vec2 m = vec2(abs(p.x), p.y);
    vec3 dark = SHADE[${K.FACE}];
    col = mix(col, dark, in_(max(max(p.x - 0.009, -p.x - 0.006), max(p.y - 0.076 + 0.35 * m.x, 0.067 - p.y))));
    // A line from the nose to the mouth, one under each cheek; brows, grey.
    col = mix(col, dark, in_(min(stroke(m, vec2(0.024, 0.066), vec2(0.036, 0.046), 0.0014), stroke(m, vec2(0.052, 0.07), vec2(0.064, 0.05), 0.0012))));
    col = mix(col, ${ink("#e6e2dc")}, in_(stroke(m, vec2(0.014, 0.14), vec2(0.058, 0.146), 0.0046)));
    col = line_(col, stroke(m, vec2(0.014, 0.135), vec2(0.06, 0.1415), 0.0011));
    col = line_(col, min(stroke(p, vec2(-0.024, 0.0405), vec2(0.008, 0.038), 0.0015), stroke(p, vec2(0.008, 0.038), vec2(0.029, 0.046), 0.0014)));
    return mix(col, dark, in_(stroke(p, vec2(-0.009, 0.028), vec2(0.01, 0.028), 0.0015)));
  }
`;

export const bartenderOf = (rim) => ({
  name: "low_tide_bartender",
  kinds: ["SKIN", "FACE", "HAIR", "SIDE", "JERSEY", "APRON", "STRAP", "CLOTH", "TROUSER", "BOOT", "BRASS", "DARK", "LENS", "BOTTLE", "LABEL", "GLASS", "BOOZE"],
  paint: {
    SKIN: ["#c98a62", "#6b3a48"], FACE: ["#c98a62", "#6b3a48"], HAIR: ["#e4e0da", "#7a86a4"], SIDE: ["#8a8c98", "#434c68"], JERSEY: ["#efe4d0", "#7482a0"], APRON: ["#c8502e", "#5e2234"], STRAP: ["#5a2a2a", "#2a1424"], CLOTH: ["#f2ecdc", "#8a94b0"],
    TROUSER: ["#2c3e58", "#141f38"], BOOT: ["#20242e", "#0e121e"], BRASS: ["#f0b85a", "#8a4e34"], DARK: ["#33262c", "#17121e"], LENS: ["#ffb04a", "#d8702e"], BOTTLE: ["#2f9aa0", "#17506a"], LABEL: ["#f0e2c4", "#9a8a90"], GLASS: ["#cfeef2", "#6fa4ba"], BOOZE: ["#ffa63c", "#e8702a"],
  },
  limbs: ["still", "torso", "head", "right", "left", "stream"],
  from: { torso: "still", head: "torso", right: "torso", left: "torso", stream: "still" },
  joints: { torso: [0, 0.95, 0], head: [0, 1.49, 0.01], right: [-0.215, 1.385, 0], left: [0.215, 1.385, 0], stream: [POUR[0], 1.0, POUR[2]] },
  chin: CHIN,
  key: [-0.35, 0.4, 0.85],
  edge: 0.26,
  rim,
  sees: 5,
  close: 2.6,
  model,
  helpers,
  glsl: (K, P) => /* glsl */ `
    if (k == ${K.FACE}) { lit *= 1.0 - in_(vHead.y - 0.012); col = mix(shade, LIT[k], lit); if (vHead.z > 0.0) col = barFace(col, vHead.xy); }
    else if (k == ${K.JERSEY}) {
      vec3 band = mix(${ink("#1c2c4c")}, ${ink("#2f5478")}, lit);
      col = mix(col, band, in_(abs(fract((vPart == ${P.torso} ? vBody.y : length(vBody - vec3(0.0, 1.39, 0.0))) / 0.062) - 0.5) * 0.062 - 0.011));
    } else if (k == ${K.APRON}) {
      col = line_(col, abs(block(vec2(vBody.x, vBody.y - 1.19), vec2(0.055, 0.045), 0.006)) - 0.0014);
      col = mix(col, shade, step(0.7, sin(vBody.x * 41.0 + vBody.y * 23.0) * sin(vBody.y * 37.0)) * 0.6);
    } else if (k == ${K.HAIR}) col = line_(col, abs(fract(vHead.x * 34.0 + vHead.z * 9.0) - 0.5) / 34.0 - 0.0009);
    else if (k == ${K.LENS}) { glow = 0.85; col = mix(LIT[k], ${ink("#fff0cc")}, in_(abs(fract((vHead.x + vHead.y) * 17.0) - 0.5) - 0.1)); }
    else if (k == ${K.BOOZE}) { glow = 0.8; col = LIT[k]; }
    else if (k == ${K.BRASS}) col = mix(col, ${ink("#fff0c0")}, in_(0.12 - abs(dot(n, normalize(vec3(-0.3, 0.8, 0.5))) - 1.0) * 1.0 - 0.06) * lit);
  `,
  pose(clock, { look, near }) {
    const t = ((clock % ROUND) + ROUND) % ROUND;
    const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
    const ramp = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
    // Pours for most of the round; then up with the bottle, and down again.
    const up = ramp(8.4, 9) - ramp(12.4, 13);
    const s = up * up * (3 - 2 * up);
    return {
      torso: [0.03 + 0.008 * w(4), 0.04 * w(1), 0],
      head: [0.2 - 0.17 * Math.max(near, s) + 0.008 * w(4, 0.2), look * 0.85 * Math.max(near, s) - 0.14 * (1 - Math.max(near, s)), 0.03 * w(1, 0.3)],
      right: [-0.22 * s, 0.1 * s, -0.05 * s],
      left: [0.006 * w(4, 0.1), 0, 0],
      // (What runs is turned down into the counter when nothing does.)
      stream: [up > 0.02 ? Math.PI : 0, 0, 0],
      shut: blinks(t, [3.1, 7.2, 11.4]),
    };
  },
});
