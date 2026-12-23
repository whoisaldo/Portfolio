// src/world/inside/odalys.js: Odalys Brandt, who mended cables on the sea floor
// for thirty years and does not go down any more: broad, brown, past sixty,
// white hair cropped close, copper goggles pushed up on her brow out of habit,
// a rust jumper with a neck to it, green waders. Sat on a crate with a mug; she
// watches the harbour's light go round until somebody comes near.
//
// Sat facing +z on a seat 0.46 m high, the left hand at +x, in metres.
import { crease, skull } from "../crew-model.js";
import { ball, head, limb, wrap } from "../heroes-model.js";
import { blinks } from "./figure.js";
import { ink } from "./kit.js";

const CHIN = [0, 1.07, -0.03];
const ROUND = 23;

function* model(m, K, P) {
  const { still, torso, head: top, arms } = P;
  // Knees apart, boots flat: waders, turned down at the waist.
  for (const s of [1, -1]) {
    const x = s * 0.12;
    limb(m, K.WADER, still, [[x, 0.555, -0.1, 0.122, 0.112], [x + s * 0.06, 0.56, 0.14, 0.11], [x + s * 0.1, 0.55, 0.36, 0.093], [x + s * 0.105, 0.48, 0.44, 0.086], [x + s * 0.11, 0.3, 0.42, 0.082], [x + s * 0.11, 0.13, 0.4, 0.079]], 15, true, [crease(0.06, [0, 1, 0.2], 0.055), crease(0.6, [0, -1, -0.4], 0.05, 0.34)]);
    limb(m, K.BOOT, still, [[x + s * 0.11, 0.075, 0.36, 0.068, 0.07], [x + s * 0.125, 0.07, 0.47, 0.07, 0.062], [x + s * 0.14, 0.055, 0.58, 0.058, 0.044]], 11, true);
    limb(m, K.SOLE, still, [[x + s * 0.11, 0.016, 0.33, 0.07, 0.016], [x + s * 0.125, 0.016, 0.47, 0.075, 0.016], [x + s * 0.14, 0.016, 0.61, 0.062, 0.015]], 10, true);
  }
  limb(m, K.WADER, still, [[0, 0.47, -0.1, 0.215, 0.16], [0, 0.66, -0.1, 0.215, 0.155]], 22);
  yield;
  // The jumper, heavy, and its neck rolled twice.
  const knit = (u, y) => [0.2 * Math.max(0, 1 - Math.abs(y - 0.68) / 0.14), u * 1.6 + y * 13];
  wrap(m, K.WOOL, torso, [0, -0.1], [[0.6, 0.225, 0.172], [0.68, 0.226, 0.174], [0.82, 0.222, 0.165], [0.93, 0.212, 0.145], [1.0, 0.13, 0.1], [1.02, 0.07, 0.07]], 0.02, 0.02, null, knit);
  limb(m, K.WOOL, torso, [[0, 0.58, -0.1, 0.2, 0.168], [0, 0.7, -0.1, 0.208, 0.169], [0, 0.82, -0.1, 0.205, 0.16], [0, 0.93, -0.1, 0.19, 0.14], [0, 1.0, -0.1, 0.11, 0.09]], 24);
  for (const s of [1, -1]) limb(m, K.STRAP, torso, [[s * 0.1, 0.62, 0.075, 0.021, 0.012], [s * 0.112, 0.82, 0.07, 0.021, 0.012], [s * 0.12, 0.965, 0.015, 0.021, 0.014], [s * 0.12, 0.985, -0.1, 0.021, 0.014]], 8);
  limb(m, K.WOOL, torso, [[0, 0.99, -0.085, 0.098, 0.09], [0, 1.045, -0.07, 0.092, 0.088]], 18, true);
  limb(m, K.WOOL, torso, [[0, 1.03, -0.075, 0.086, 0.083], [0, 1.085, -0.062, 0.079, 0.077]], 18, true);
  yield;
  // Both hands round the mug.
  for (const s of [1, -1]) {
    const e = [s * 0.315, 0.735, 0.03];
    const w = [s * 0.085, 0.79, 0.235];
    ball(m, K.WOOL, arms, [s * 0.195, 0.925, -0.1], [0.09, 0.076, 0.088], 14);
    limb(m, K.WOOL, arms, [[s * 0.205, 0.912, -0.1, 0.08], [s * 0.272, 0.825, -0.045, 0.08], [...e, 0.074]], 14, true, [crease(0.9, [s, -0.2, 0.6], 0.05, 0.34)]);
    limb(m, K.WOOL, arms, [[...e, 0.074], [s * 0.21, 0.76, 0.14, 0.07], [...w, 0.053]], 14, true, [crease(0.1, [s, -0.2, -0.6], 0.05, 0.34)]);
    limb(m, K.CUFF, arms, [[s * 0.115, 0.783, 0.21, 0.057], [s * 0.088, 0.79, 0.234, 0.055]], 12);
    limb(m, K.SKIN, arms, [[s * 0.09, 0.79, 0.232, 0.034, 0.03], [s * 0.062, 0.795, 0.27, 0.036, 0.024], [s * 0.022, 0.795, 0.3, 0.032, 0.016]], 10, true);
  }
  limb(m, K.MUG, arms, [[0, 0.745, 0.262, 0.037], [0, 0.845, 0.262, 0.04]], 16);
  limb(m, K.TEA, arms, [[0, 0.844, 0.262, 0.034], [0, 0.847, 0.262, 0.034]], 14);
  yield;
  // A broad head, the hair close to it, the goggles on her brow.
  const [, hy, hz] = CHIN;
  head(m, K.FACE, top, [0, hy, hz], skull(0.083, 0.094, 0.98), [0.054, 0.07, 0.116, 0.021, 0.0165], 38, 3);
  for (const s of [1, -1]) {
    ball(m, K.SKIN, top, [s * 0.085, hy + 0.09, hz - 0.012], [0.012, 0.028, 0.019], 10);
    ball(m, K.BRASS, top, [s * 0.09, hy + 0.058, hz - 0.006], [0.007, 0.007, 0.007], 8);
  }
  ball(m, K.HAIR, top, [0, hy + 0.15, hz - 0.014], [0.094, 0.108, 0.111], 24, 0.4, 1);
  wrap(m, K.HAIR, top, [0, hz - 0.016], [[hy + 0.05, 0.076, 0.096], [hy + 0.11, 0.089, 0.108], [hy + 0.17, 0.095, 0.112]], 1.4, 0.014);
  wrap(m, K.STRAP, top, [0, hz - 0.012], [[hy + 0.178, 0.099, 0.116], [hy + 0.2, 0.097, 0.114]], 0.5, 0.012);
  for (const s of [1, -1]) {
    limb(m, K.BRASS, top, [[s * 0.037, hy + 0.186, hz + 0.075, 0.034], [s * 0.039, hy + 0.192, hz + 0.112, 0.033]], 18);
    limb(m, K.PANE, top, [[s * 0.039, hy + 0.192, hz + 0.111, 0.026], [s * 0.039, hy + 0.1925, hz + 0.1145, 0.025]], 18);
  }
  limb(m, K.BRASS, top, [[-0.012, hy + 0.19, hz + 0.1, 0.007], [0.012, hy + 0.19, hz + 0.1, 0.007]], 8);
}

const helpers = (K) => /* glsl */ `
  // Her face: heavy lids, white brows, lines out from the eyes from a life of
  // squinting at water, a wide mouth that is about to be rude.
  vec3 odalys(vec3 col, vec2 p, float lit, float open) {
    vec2 m = vec2(abs(p.x), p.y);
    vec3 dark = SHADE[${K.FACE}];
    col = mix(col, dark, in_(max(max(p.x - 0.013, -p.x - 0.009), max(p.y - 0.069 + 0.3 * m.x, 0.06 - p.y))));
    col = eye(col, vec2(m.x - 0.036, p.y - 0.1), vec2(0.0165, 0.0088), -0.08, open, 0.0027, ${ink("#3f8f84")}, ${ink("#efe8dc")}, ${ink("#a89a9c")});
    if (open < 0.3) col = line_(col, stroke(m, vec2(0.02, 0.0975), vec2(0.053, 0.0955), 0.002));
    col = mix(col, dark, in_(min(stroke(m, vec2(0.02, 0.0865), vec2(0.046, 0.0845), 0.0014), min(stroke(m, vec2(0.0585, 0.1), vec2(0.068, 0.105), 0.0009), stroke(m, vec2(0.0585, 0.0955), vec2(0.0685, 0.0945), 0.0009)))));
    col = mix(col, ${ink("#efe6d6")}, in_(stroke(m, vec2(0.017, 0.1195), vec2(0.056, 0.1235), 0.0038)));
    col = mix(col, dark, in_(stroke(m, vec2(0.023, 0.062), vec2(0.036, 0.042), 0.0012)));
    col = mix(col, ${ink("#7c3340")}, in_(oval(p - vec2(0.0, 0.0355), vec2(0.0215, 0.0062))));
    col = line_(col, min(stroke(p, vec2(-0.024, 0.0365), vec2(0.006, 0.0355), 0.0013), stroke(p, vec2(0.006, 0.0355), vec2(0.027, 0.0405), 0.0012)));
    // Where a line parted once: a pale nick down her chin.
    return mix(col, ${ink("#d9a07c")}, in_(stroke(p, vec2(-0.017, 0.0265), vec2(-0.0125, 0.012), 0.0014)));
  }
`;

export const odalysOf = (rim) => ({
  name: "odalys",
  kinds: ["SKIN", "FACE", "HAIR", "WOOL", "CUFF", "STRAP", "WADER", "BOOT", "SOLE", "BRASS", "PANE", "MUG", "TEA"],
  paint: {
    SKIN: ["#b06c44", "#55303c"], FACE: ["#b06c44", "#55303c"], HAIR: ["#f0ece0", "#7f9a9c"], WOOL: ["#c8552a", "#5c2430"], CUFF: ["#e08a4a", "#7a3a34"], STRAP: ["#24423c", "#0e1e22"],
    WADER: ["#4f7a4c", "#1d3c3a"], BOOT: ["#2e4a3c", "#122422"], SOLE: ["#161e1e", "#0a1012"], BRASS: ["#e0a04a", "#74432c"], PANE: ["#8fe0cc", "#2c6e70"], MUG: ["#e8e0cc", "#7c8c88"], TEA: ["#7a4020", "#3c1f18"],
  },
  limbs: ["still", "torso", "head", "arms"],
  from: { torso: "still", head: "torso", arms: "torso" },
  joints: { torso: [0, 0.6, -0.1], head: [0, 1.05, -0.07], arms: [0, 0.93, -0.1] },
  chin: CHIN,
  key: [-0.45, 0.6, 0.66],
  edge: 0.26,
  rim,
  sees: 5,
  close: 3.2,
  model,
  helpers,
  glsl: (K, P) => /* glsl */ `
    if (k == ${K.FACE}) { if (vHead.z > 0.0) col = odalys(col, vHead.xy, lit, 1.0 - uShut); }
    else if (k == ${K.HAIR}) {
      // Close curls: short hooks of shade, no two alike.
      vec2 q = vec2(atan(vHead.x, vHead.z + 0.02) * 0.1, vHead.y) * 62.0;
      vec2 c = floor(q);
      vec2 g = fract(q) - 0.5 - (vec2(hash12(c), hash12(c + 9.0)) - 0.5) * 0.45;
      float d = max(abs(length(g) - 0.24) - 0.045, g.x * (hash12(c + 3.0) - 0.5) + g.y * 0.6);
      col = mix(col, mix(shade, LIT[k], 0.35 * lit), in_(d) * (1.0 - smoothstep(0.3, 0.7, fwidth(q.y))));
    } else if (k == ${K.WOOL}) {
      // Ribs, knitted, down the body of it, and stitches on the sleeves; a darn
      // at one elbow that does not match.
      if (vPart == ${P.torso}) {
        float r = atan(vBody.x, vBody.z + 0.1) * 11.0;
        col = mix(col, shade, 0.55 * lit * in_(0.2 - abs(fract(r) - 0.5)) * (1.0 - smoothstep(0.2, 0.5, fwidth(r))));
      } else {
        vec2 q = vec2(vBody.x + vBody.z, vBody.y - vBody.z * 0.4) * vec2(40.0, 52.0);
        q.x += 0.5 * mod(floor(q.y), 2.0);
        vec2 g = fract(q) - 0.5;
        col = mix(col, shade, 0.5 * lit * in_(abs(g.y - abs(g.x) + 0.2) - 0.09) * step(abs(g.x), 0.3) * (1.0 - smoothstep(0.2, 0.5, length(fwidth(q)))));
      }
      if (vPart == ${P.arms}) col = mix(col, mix(${ink("#2a4a58")}, ${ink("#5a9aa0")}, lit), in_(length(vBody - vec3(0.35, 0.74, 0.05)) - 0.062));
    } else if (k == ${K.PANE}) {
      glow = 0.6;
      col = mix(col, ${ink("#e8fff4")}, in_(abs(vHead.x + vHead.y - 0.2 - 0.078 * sign(vHead.x) * 0.5) - 0.004));
    } else if (k == ${K.MUG}) col = mix(col, mix(shade, ${ink("#2f7f86")}, 0.4 + 0.6 * lit), in_(abs(vBody.y - 0.822) - 0.007));
  `,
  /** Watching the water, a sip now and then; then round to whoever it is. */
  pose(clock, { look, near }) {
    const t = ((clock % ROUND) + ROUND) % ROUND;
    const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
    const up = near * near * (3 - 2 * near);
    const mix = (a, b) => a + (b - a) * up;
    const hump = (a, b, c, d) => Math.min(1, Math.max(0, (t - a) / (b - a))) * (1 - Math.min(1, Math.max(0, (t - c) / (d - c))));
    const sip = hump(9, 10.2, 11.6, 12.8) ** 1.5 * (1 - up);
    return {
      torso: [0.05 + 0.012 * w(6), mix(0.32, 0.12 * look), 0],
      head: [mix(0.02, 0.03) + 0.012 * w(6, 0.2) - 0.08 * sip, mix(0.75, look * 0.85) * (1 - sip), 0.04 * w(1)],
      arms: [-0.5 * sip + 0.012 * w(6, 0.1), 0, 0],
      shut: Math.max(blinks(t, [1.9, 6.4, 14.2, 19.5]), sip > 0.9 ? 1 : 0),
    };
  },
});
