// src/world/inside/rogue.js: Rogue Amendiares, whose place Afterlife is: on the
// last stool with the bar at her back and both elbows on it, one leg over the
// other. Silver hair thrown over to one side and shaved on the other, two dark
// cuts in each cheek, a high black collar, and a yellow top cut short that says
// SURVIVE across it.
//
// At the origin on the floor under her stool, facing +z, the left hand at +x.
import { crease, skull } from "../crew-model.js";
import { ball, head, limb } from "../heroes-model.js";
import { ink } from "./kit.js";
import { blinks } from "./figure.js";

const CHIN = [0, 1.49, -0.02];
const ROUND = 29;

function* model(m, K, P) {
  const { still, torso, head: top, right, left } = P;
  // Hips on the seat; the right leg over the left one's knee.
  limb(m, K.LEG, still, [[0, 0.81, -0.02, 0.15, 0.13], [0, 0.93, -0.03, 0.132, 0.1]], 18);
  limb(m, K.BELT, still, [[0, 0.915, -0.03, 0.137, 0.105], [0, 0.95, -0.03, 0.128, 0.1]], 18);
  const leg = (h, k, a) => {
    const mid = (u, v, t) => u.map((c, i) => c + (v[i] - c) * t);
    limb(m, K.LEG, still, [[...h, 0.094], [...mid(h, k, 0.5), 0.083], [...k, 0.06]], 15, true, [crease(0.05, [0, 1, 0.4], 0.04, 0.26)]);
    limb(m, K.PLATE, still, [[...mid(h, k, 0.84), 0.067], [...k, 0.066], [...mid(k, a, 0.14), 0.06]], 13, true);
    limb(m, K.LEG, still, [[...k, 0.058], [...mid(k, a, 0.35), 0.056], [...mid(k, a, 0.8), 0.038]], 14, true);
    limb(m, K.BOOT, still, [[...mid(k, a, 0.62), 0.05], [...mid(k, a, 0.9), 0.042], [...a, 0.042]], 13);
  };
  leg([0.075, 0.84, 0.02], [0.1, 0.86, 0.44], [0.09, 0.38, 0.4]);
  leg([-0.075, 0.88, 0.02], [0.05, 1.0, 0.42], [0.2, 0.62, 0.62]);
  for (const [x, y, z, dy] of [[0.09, 0.345, 0.4, 0], [0.205, 0.585, 0.63, 0.04]]) {
    limb(m, K.BOOT, still, [[x, y + 0.01, z - 0.045, 0.036, 0.034], [x + 0.005, y + 0.01 + dy * 0.4, z + 0.05, 0.038, 0.034], [x + 0.012, y + dy, z + 0.15, 0.028, 0.018]], 11, true);
    limb(m, K.BOOT, still, [[x, y - 0.045, z - 0.05, 0.012], [x, y + 0.0, z - 0.045, 0.02]], 7);
  }
  yield;
  // Leant back: her own skin at the waist, with the metal let into it.
  limb(m, K.SKIN, torso, [[0, 0.92, -0.03, 0.12, 0.09], [0, 1.03, -0.045, 0.102, 0.078], [0, 1.13, -0.055, 0.112, 0.086], [0, 1.2, -0.06, 0.12, 0.09]], 20);
  limb(m, K.PLATE, torso, [[0, 0.99, 0.035, 0.02, 0.014], [0, 1.06, 0.032, 0.03, 0.014], [0, 1.13, 0.034, 0.022, 0.014]], 8);
  limb(m, K.YELLOW, torso, [[0, 1.12, -0.056, 0.134, 0.106], [0, 1.15, -0.056, 0.14, 0.114], [0, 1.27, -0.055, 0.152, 0.122], [0, 1.36, -0.066, 0.158, 0.1], [0, 1.4, -0.07, 0.13, 0.076]], 26, false, [crease(0.08, [0.3, 0.6, 1], 0.05, 0.22)]);
  limb(m, K.SKIN, torso, [[0, 1.36, -0.058, 0.098, 0.088], [0, 1.41, -0.06, 0.09, 0.068], [0, 1.43, -0.06, 0.056, 0.05]], 18);
  limb(m, K.COLLAR, torso, [[0, 1.41, -0.058, 0.056, 0.052], [0, 1.47, -0.052, 0.052, 0.05], [0, 1.5, -0.05, 0.054, 0.052]], 18);
  limb(m, K.PLATE, torso, [[0, 1.33, 0.05, 0.034, 0.01], [0, 1.37, 0.034, 0.052, 0.01], [0, 1.395, 0.018, 0.03, 0.01]], 8);
  yield;
  // Elbows back on the bar, the hands let hang.
  for (const [s, p, e, w] of [[-1, right, [-0.36, 1.17, -0.22], [-0.4, 1.12, 0.05]], [1, left, [0.36, 1.17, -0.2], [0.42, 1.14, 0.06]]]) {
    const on = (t) => e.map((v, i) => v + (w[i] - v) * t);
    limb(m, K.YELLOW, p, [[s * 0.14, 1.365, -0.066, 0.06], [s * 0.25, 1.28, -0.13, 0.066], [...e, 0.06]], 15, true, [crease(0.92, [0, 1, 0.6], 0.045, 0.3)]);
    limb(m, K.YELLOW, p, [[...e, 0.06], [...on(0.4), 0.063], [...on(0.72), 0.05]], 15, true, [crease(0.1, [0, 1, 0.6], 0.045, 0.3), crease(0.85, [0, 1, 0.2], 0.035, 0.3)]);
    limb(m, K.COLLAR, p, [[...on(0.7), 0.044], [...on(0.8), 0.04]], 12);
    limb(m, K.SKIN, p, [[...on(0.78), 0.024], [...on(0.98), 0.022, 0.02], [...on(1.14), 0.034, 0.018], [...on(1.3), 0.03, 0.013]], 11, true);
    for (let i = 0; i < 4; i++) limb(m, K.SKIN, p, [[w[0] + (i - 1.5) * 0.016, w[1] - 0.008, w[2] + 0.075, 0.0095], [w[0] + (i - 1.5) * 0.018, w[1] - 0.034, w[2] + 0.108, 0.0088], [w[0] + (i - 1.5) * 0.017, w[1] - 0.07, w[2] + 0.108, 0.0075]], 6, true);
  }
  yield;
  const [, y, z] = CHIN;
  head(m, K.FACE, top, [0, y, z], skull(0.071, 0.091, 1.02), [0.061, 0.075, 0.124, 0.023, 0.0112], 38, 4);
  for (const s of [1, -1]) {
    ball(m, K.SKIN, top, [s * 0.075, y + 0.09, z - 0.008], [0.011, 0.026, 0.017], 8);
    limb(m, K.RINGS, top, [[s * 0.08, y + 0.066, z - 0.004, 0.0042], [s * 0.083, y + 0.03, z - 0.002, 0.0042], [s * 0.081, y - 0.02, z, 0.0075], [s * 0.081, y - 0.06, z, 0.005]], 6);
  }
  // Shaved on her left; all the rest of it over to her right and down her front.
  ball(m, K.SHAVED, top, [0.002, y + 0.142, z - 0.036], [0.08, 0.108, 0.096], 20, 0.36, 1);
  ball(m, K.HAIR, top, [-0.016, y + 0.165, z - 0.004], [0.08, 0.116, 0.112], 20, 0.62, 1);
  limb(m, K.HAIR, top, [[0.05, y + 0.225, z + 0.03, 0.034, 0.03], [0.02, y + 0.262, z + 0.044, 0.05, 0.036], [-0.05, y + 0.24, z + 0.056, 0.05, 0.036], [-0.1, y + 0.16, z + 0.05, 0.036, 0.034], [-0.112, y + 0.04, z + 0.042, 0.038, 0.034], [-0.115, y - 0.1, z + 0.062, 0.034, 0.03], [-0.095, y - 0.2, z + 0.074, 0.02, 0.018], [-0.085, y - 0.25, z + 0.07, 0.004]], 14, true);
  limb(m, K.HAIR, top, [[0.036, y + 0.235, z - 0.03, 0.05, 0.05], [-0.036, y + 0.23, z - 0.024, 0.062, 0.07], [-0.092, y + 0.13, z - 0.03, 0.044, 0.066], [-0.112, y - 0.02, z - 0.03, 0.044, 0.05], [-0.125, y - 0.14, z + 0.0, 0.034, 0.036], [-0.12, y - 0.24, z + 0.016, 0.006]], 14, true);
  limb(m, K.HAIR, top, [[-0.02, y + 0.262, z + 0.07, 0.03, 0.018], [-0.066, y + 0.21, z + 0.094, 0.026, 0.016], [-0.09, y + 0.11, z + 0.084, 0.018, 0.014], [-0.098, y + 0.02, z + 0.074, 0.005]], 9, true);
}

export const rogueOf = (rim, label) => ({
  name: "rogue",
  kinds: ["SKIN", "FACE", "HAIR", "SHAVED", "YELLOW", "COLLAR", "LEG", "PLATE", "BELT", "BOOT", "RINGS"],
  paint: {
    SKIN: ["#aef0c0", "#43957a"], FACE: ["#aef0c0", "#43957a"], HAIR: ["#8fe0d2", "#357f80"], SHAVED: ["#5f9a86", "#2a5a50"], YELLOW: ["#c6f03a", "#5a8a1c"], COLLAR: ["#1a302a", "#0a1513"],
    LEG: ["#2f5a50", "#10231f"], PLATE: ["#7fae9e", "#2f554c"], BELT: ["#1a2f28", "#0a1512"], BOOT: ["#22413a", "#0c1a18"], RINGS: ["#1c2f2a", "#0b1413"],
  },
  limbs: ["still", "torso", "head", "right", "left"],
  from: { torso: "still", head: "torso", right: "still", left: "still" },
  joints: { torso: [0, 0.95, -0.03], head: [0, 1.5, -0.045], right: [-0.36, 1.17, -0.22], left: [0.36, 1.17, -0.2] },
  chin: CHIN,
  mouth: [0.0015, 0.041, 0.0165],
  key: [0.5, 0.66, 0.56],
  edge: 0.18,
  rim,
  sees: 7,
  close: 3.2,
  model,
  helpers: () => "uniform sampler2D uSheet;",
  glsl: (K, P) => /* glsl */ `
    vec2 m = vec2(abs(vHead.x), vHead.y);
    if (k == ${K.SKIN} && vPart == ${P.torso} && vBody.y < 1.2) {
      col = line_(col, max(abs(vBody.x) - 0.001, abs(vBody.y - 1.02) - 0.05));
    }
    if (k == ${K.FACE} && vHead.z > 0.0) {
      // The hair's shade down one side of it, and a jaw like a blade.
      lit *= 1.0 - in_(vHead.x + 0.036 + 0.35 * (vHead.y - 0.1) + 0.008 * step(0.13, vHead.y));
      col = mix(shade, LIT[k], clamp(lit, 0.0, 1.0));
      col = mix(col, shade, in_(max(max(vHead.x - 0.009, -vHead.x - 0.004), max(vHead.y - 0.078 + 0.35 * m.x, 0.068 - vHead.y))));
      col = eye(col, vec2(m.x - 0.0315, vHead.y - 0.1045), vec2(0.0176, 0.0082), 0.2, (1.0 - uShut) * 0.86, 0.0036, ${ink("#3f8a70")}, ${ink("#eafff0")}, ${ink("#a0d8c0")});
      col = line_(col, stroke(m, vec2(0.011, 0.1165), vec2(0.036, 0.1285), 0.0025));
      col = line_(col, stroke(m, vec2(0.036, 0.1285), vec2(0.054, 0.1255), 0.0014));
      for (int i = 0; i < 2; i++) { float o = float(i) * 0.0085; col = line_(col, stroke(m, vec2(0.0445 + o, 0.07 - o * 0.3), vec2(0.0545 + o * 0.7, 0.0885 - o * 0.3), 0.0017)); }
      col = mix(col, line_(col, 0.0), in_(stroke(m, vec2(0.033, 0.0905), vec2(0.03, 0.062), 0.0006)) * 0.6);
      col = mix(col, ${ink("#7f9a86")}, in_(oval(vHead.xy - vec2(0.0, 0.0405), vec2(0.0185, 0.0056))));
      col = line_(col, stroke(vHead.xy, vec2(-0.018, 0.04), vec2(0.021, 0.0428 + 0.002 * uNear), 0.0012));
      col = line_(col, stroke(m, vec2(0.022, 0.058), vec2(0.0275, 0.041), 0.0008));
    } else if (k == ${K.HAIR}) {
      float s = abs(fract(vHead.x * 26.0 + vHead.z * 12.0 + 1.6 * sin(vHead.y * 9.0)) - 0.5);
      col = mix(col, shade, in_((s - 0.06) / 26.0) * 0.7);
      col = line_(col, (s - 0.018) / 26.0);
      col = mix(col, ${ink("#e2fff4")}, in_(abs(vHead.y - 0.215 + 0.9 * vHead.x) - 0.008 - 0.006 * sin(vHead.x * 130.0)) * lit);
      col = mix(col, ${ink("#3f8fa0")}, in_(vHead.y + 0.06 + 0.03 * sin(vHead.x * 90.0)) * 0.55);
    } else if (k == ${K.SHAVED}) {
      col = mix(shade, LIT[k], lit * 0.6);
      col = line_(col, abs(vHead.y - 0.17 - 0.5 * vHead.z) - 0.0012);
    } else if (k == ${K.YELLOW} && vPart == ${P.torso} && vBody.z > 0.0) {
      vec2 q = vec2(vBody.x / 0.2 + 0.5, (vBody.y - 1.205) / 0.062);
      if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) {
        const vec4 cut = ${label};
        col = pow(texture2D(uSheet, cut.xy + q * cut.zw).rgb, vec3(2.2)) * mix(0.55, 1.0, lit);
      }
    } else if (k == ${K.PLATE}) {
      col = line_(col, abs(fract(vBody.y * 24.0 + vBody.z * 9.0) - 0.5) / 24.0 - 0.001);
    } else if (k == ${K.LEG}) {
      float s = in_(abs(dot(n, normalize(vec3(0.3, 0.8, 0.5))) - 0.93) - 0.03);
      col = mix(col, ${ink("#8fd8b8")}, s * 0.8);
    }
  `,
  pose(clock, { look, near }) {
    const t = ((clock % ROUND) + ROUND) % ROUND;
    const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
    return {
      torso: [-0.05 + 0.01 * w(7), 0.05 * look, 0.02],
      head: [0.09 - 0.05 * near + 0.015 * w(7, 0.2), look * 0.85 + 0.3 * w(2) * (1 - near), 0.1 + 0.04 * near],
      right: [0.02 * w(5), 0, 0.03 * w(3)],
      left: [0.03 * w(4, 0.4), 0, 0],
      shut: blinks(t, [4.1, 9.7, 15.2, 21.8, 26.0]),
    };
  },
});
