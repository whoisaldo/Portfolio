// src/world/inside/katsuo.js: Katsuo Tanaka in his seat at Arasaka Academy: a
// blue bowl of hair, long behind; the good wreath, its lenses down; metal let into
// the right side of his face; the blazer, and the look on him. (Whoever David
// fights is made to be hit: brawlers-cast.js.)
import { skull } from "../crew-model.js";
import { ball, head, limb, spike } from "../heroes-model.js";
import { NECK, sitter, wreath } from "./class-folk.js";
import { ink } from "./kit.js";
import { blinks } from "./figure.js";

const CHIN = [0, NECK[1] + 0.06, NECK[2] + 0.05];
const ROUND = 17;

function* model(m, K, P) {
  sitter(m, K, P.still, 1.2);
  yield;
  const [x, y, z] = CHIN;
  head(m, K.FACE, P.head, [x, y, z], skull(0.0725, 0.093, 1.02), [0.061, 0.075, 0.123, 0.0225, 0.0108], 38, 4);
  for (const s of [1, -1]) ball(m, K.SKIN, P.head, [s * 0.076, y + 0.09, z - 0.01], [0.011, 0.027, 0.018], 9);
  wreath(m, K, P.head, [x, y, z]);
  // The bowl, cut dead level over the brows; and what is left long behind.
  ball(m, K.HAIR, P.head, [x, y + 0.15, z - 0.008], [0.094, 0.118, 0.118], 26, 0.5, 1);
  limb(m, K.HAIR, P.head, [[x, y + 0.2, z - 0.004, 0.0935, 0.117], [x, y + 0.158, z - 0.004, 0.0955, 0.1195], [x, y + 0.146, z - 0.004, 0.094, 0.118]], 30);
  for (let i = 0; i < 9; i++) { const a = -1.15 + i * 0.2875; spike(m, K.HAIR, P.head, [x + 0.088 * Math.sin(a), y + 0.156, z - 0.004 + 0.112 * Math.cos(a)], [0.02 * Math.sin(a), -1, 0.05], 0.03 + 0.012 * (i % 3), 0.016, 0); }
  limb(m, K.HAIR, P.head, [[x, y + 0.17, z - 0.06, 0.092, 0.07], [x, y + 0.06, z - 0.075, 0.09, 0.05], [x, y - 0.06, z - 0.08, 0.076, 0.034], [x, y - 0.17, z - 0.07, 0.05, 0.02], [x, y - 0.22, z - 0.06, 0.02, 0.008]], 18, true);
  for (const s of [1, -1]) limb(m, K.HAIR, P.head, [[s * 0.088, y + 0.15, z - 0.02, 0.022, 0.05], [s * 0.094, y + 0.06, z - 0.04, 0.018, 0.034], [s * 0.088, y - 0.05, z - 0.03, 0.018, 0.024], [s * 0.078, y - 0.14, z - 0.0, 0.004]], 10, true);
}

export const katsuoOf = (rim) => ({
  name: "katsuo",
  kinds: ["SKIN", "FACE", "HAIR", "BLAZER", "RED", "SHIRT", "LEGS", "SHOE", "WREATH", "LAMP"],
  paint: {
    SKIN: ["#7fe0d4", "#1f5c66"], FACE: ["#7fe0d4", "#1f5c66"], HAIR: ["#35b8ec", "#125a94"], BLAZER: ["#22504c", "#0a2024"], RED: ["#c23a4c", "#4a1424"], SHIRT: ["#c4f4f0", "#4a9098"], LEGS: ["#1c4442", "#091b1e"], SHOE: ["#12282a", "#060f12"],
    WREATH: ["#7fa8a8", "#26484e"], LAMP: ["#9ffcff", "#9ffcff"],
  },
  limbs: ["still", "head"],
  from: { head: "still" },
  joints: { head: NECK },
  chin: CHIN,
  mouth: [0, 0.0395, 0.0155],
  key: [0.3, 0.72, -0.62],
  edge: 0.16,
  rim,
  sees: 6,
  close: 4.2,
  model,
  helpers: () => "uniform float uCrash;",
  glsl: (K) => /* glsl */ `
    if (k == ${K.FACE} && vHead.z > 0.0) {
      vec2 m = vec2(abs(vHead.x), vHead.y);
      lit *= 1.0 - in_(0.139 - vHead.y + 0.004 * sin(vHead.x * 90.0));
      col = mix(shade, LIT[k], clamp(lit, 0.0, 1.0));
      col = mix(col, shade, in_(max(max(vHead.x - 0.008, -vHead.x - 0.004), max(vHead.y - 0.076 + 0.35 * m.x, 0.067 - vHead.y))));
      // Eyes that have seen what you are wearing.
      col = eye(col, vec2(m.x - 0.0325, vHead.y - 0.1045), vec2(0.0168, 0.0074), 0.16, (1.0 - uShut) * 0.72, 0.0034, ${ink("#5a3a2a")}, ${ink("#e2fffc")}, ${ink("#8fd0cc")});
      col = line_(col, stroke(m, vec2(0.013, 0.1175), vec2(0.036, 0.126), 0.0021));
      col = line_(col, stroke(m, vec2(0.036, 0.126), vec2(0.054, 0.1215), 0.0013));
      col = line_(col, stroke(vHead.xy, vec2(-0.017, 0.0395), vec2(0.012, 0.0395), 0.0013));
      col = line_(col, stroke(vHead.xy, vec2(0.012, 0.0395), vec2(0.0225, 0.0445 + 0.003 * uNear), 0.0012));
      // The metal on his right cheek: a plate, two seams, three dots.
      float plate = max(max(-vHead.x - 0.066, vHead.x + 0.034), max(vHead.y - 0.086 - 0.3 * (vHead.x + 0.05), 0.052 - vHead.y + 0.5 * (vHead.x + 0.066)));
      col = mix(col, mix(${ink("#2a5a64")}, ${ink("#a8dce0")}, lit), in_(plate));
      col = line_(col, abs(plate) - 0.0008);
      col = line_(col, max(abs(vHead.y - 0.07) - 0.0006, plate));
    } else if (k == ${K.HAIR}) {
      col = line_(col, max(abs(fract(vHead.x * 34.0) - 0.5) / 34.0 - 0.0005, vHead.y - 0.17));
      col = mix(col, ${ink("#b8f0ff")}, in_(abs(vHead.y - 0.205 + 1.3 * vHead.x * vHead.x) - 0.007 - 0.004 * sin(vHead.x * 170.0)) * lit * 0.8);
    } else if (k == ${K.LAMP}) {
      glow = 1.0;
      col = mix(col, ${ink("#ff3a30")}, uCrash);
    }
    if (k != ${K.LAMP}) col = mix(col, vec3(dot(col, vec3(0.3, 0.5, 0.2))) * vec3(2.0, 0.35, 0.3), uCrash * 0.8);
  `,
  pose(clock, { look, near }) {
    const t = ((clock % ROUND) + ROUND) % ROUND;
    const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
    // Somebody behind him, or beside: he looks round, and up, and down his nose.
    const to = Math.abs(look) > 0.03 ? look * 0.85 : 0.6 * near;
    return { head: [-0.34 + 0.2 * near + 0.015 * w(4), to + 0.05 * w(2) * (1 - near), 0.08 * near], shut: blinks(t, [2.2, 7.4, 12.8]) };
  },
});
