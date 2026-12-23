// src/world/inside/medic.js: one of Trauma Team: a white shell of armour over
// teal, a helmet with no face to it, only a slot of green light; the cross and
// the name on the chest; a scanner held out in the left hand, a gun slung low.
// They have eleven minutes for whoever pays.
//
// At the origin, facing +z, the left hand at +x, in metres.
import { arm, fist, legs } from "../crew-model.js";
import { ball, box, limb, wrap } from "../heroes-model.js";
import { ink } from "./kit.js";

const CHIN = [0, 1.6, 0.04];

function* model(m, K, P) {
  const { still, torso, head: top, right, left } = P;
  legs(m, still, { hip: 0.98, knee: 0.52, out: 0.16, r: 0.095, cloth: K.SUIT, boot: K.PLATE, sole: K.BLACK, high: 0.34 });
  for (const s of [1, -1]) {
    limb(m, K.PLATE, still, [[s * 0.145, 0.84, 0.03, 0.105, 0.1], [s * 0.15, 0.66, 0.045, 0.096, 0.09]], 10);
    limb(m, K.PLATE, still, [[s * 0.155, 0.6, 0.06, 0.07, 0.07], [s * 0.157, 0.5, 0.075, 0.078, 0.066], [s * 0.16, 0.42, 0.05, 0.068, 0.062]], 10);
  }
  limb(m, K.SUIT, still, [[0, 0.92, 0, 0.17, 0.13], [0, 1.06, 0, 0.165, 0.128]], 18);
  limb(m, K.BLACK, still, [[0, 1.03, 0, 0.178, 0.138], [0, 1.09, 0, 0.176, 0.136]], 18);
  for (const x of [-0.15, -0.05, 0.06, 0.15]) box(m, K.BLACK, still, [x - 0.035, 0.98, 0.11], [x + 0.035, 1.08, 0.17]);
  yield;
  limb(m, K.SUIT, torso, [[0, 1.05, 0, 0.165, 0.125], [0, 1.26, 0.01, 0.19, 0.142], [0, 1.44, 0.006, 0.2, 0.135], [0, 1.53, -0.004, 0.12, 0.09], [0, 1.6, 0, 0.07, 0.07]], 20);
  // The shell, before and behind, cut high under the arms.
  wrap(m, K.PLATE, torso, [0, 0], [[1.13, 0.186, 0.152], [1.28, 0.21, 0.168], [1.44, 0.212, 0.16], [1.52, 0.15, 0.116]], 0.001, 0.03);
  box(m, K.PLATE, torso, [-0.13, 1.14, -0.3], [0.13, 1.5, -0.14]);
  for (const s of [1, -1]) limb(m, K.LAMP, torso, [[s * 0.09, 1.2, -0.31, 0.012], [s * 0.09, 1.44, -0.31, 0.012]], 6);
  yield;
  // One arm down with the gun; the other out, and what it has to say in its hand.
  arm(m, right, K.SUIT, [[-0.24, 1.45, 0], [-0.32, 1.18, 0.02], [-0.25, 1.0, 0.2]], [0.074, 0.062, 0.05]);
  arm(m, left, K.SUIT, [[0.24, 1.45, 0], [0.31, 1.2, 0.1], [0.2, 1.22, 0.38]], [0.074, 0.062, 0.05]);
  fist(m, right, K.BLACK, [-0.245, 0.97, 0.23], 0.05, -1);
  fist(m, left, K.BLACK, [0.19, 1.225, 0.42], 0.048, 1);
  box(m, K.PLATE, left, [0.125, 1.25, 0.4], [0.265, 1.29, 0.6]);
  box(m, K.LAMP, left, [0.14, 1.291, 0.42], [0.25, 1.295, 0.58]);
  box(m, K.BLACK, right, [-0.275, 0.86, 0.0], [-0.215, 1.0, 0.62]);
  box(m, K.BLACK, right, [-0.265, 0.74, 0.1], [-0.225, 0.88, 0.17]);
  for (const [s, p] of [[1, left], [-1, right]]) {
    ball(m, K.PLATE, p, [s * 0.25, 1.48, 0], [0.112, 0.092, 0.112], 14);
    limb(m, K.PLATE, p, s > 0 ? [[0.3, 1.2, 0.14, 0.074], [0.24, 1.215, 0.29, 0.066]] : [[-0.315, 1.13, 0.05, 0.074], [-0.275, 1.04, 0.15, 0.066]], 11);
  }
  yield;
  // The helmet: a long shell, a slot, a light at each side, a filter under it.
  const [, y, z] = CHIN;
  limb(m, K.PLATE, top, [[0, y - 0.02, z - 0.03, 0.074, 0.088], [0, y + 0.05, z - 0.02, 0.105, 0.122], [0, y + 0.14, z - 0.02, 0.116, 0.138], [0, y + 0.22, z - 0.028, 0.104, 0.128], [0, y + 0.28, z - 0.035, 0.066, 0.088], [0, y + 0.3, z - 0.035, 0.02, 0.03]], 22, true);
  limb(m, K.VISOR, top, Array.from({ length: 9 }, (_, i) => { const a = -1.2 + (i / 8) * 2.4; return [0.113 * Math.sin(a), y + 0.125, z - 0.024 + 0.138 * Math.cos(a), 0.012, 0.036]; }), 6, true);
  limb(m, K.BLACK, top, [[0, y + 0.02, z + 0.07, 0.05, 0.03], [0, y + 0.03, z + 0.13, 0.036, 0.026]], 10);
  for (const s of [1, -1]) { ball(m, K.BLACK, top, [s * 0.116, y + 0.12, z - 0.03], [0.02, 0.046, 0.05], 10); ball(m, K.LAMP, top, [s * 0.112, y + 0.22, z + 0.02], [0.014, 0.014, 0.022], 7); }
}

export const medicOf = (rim, off = 0) => ({
  name: `medic_${off ? 2 : 1}`,
  kinds: ["SUIT", "PLATE", "BLACK", "VISOR", "LAMP"],
  paint: { SUIT: ["#2f7f7a", "#0c2a30"], PLATE: ["#f0ead8", "#5a4a58"], BLACK: ["#2a2630", "#0c0a12"], VISOR: ["#6affc0", "#6affc0"], LAMP: ["#d8fff0", "#d8fff0"] },
  limbs: ["still", "torso", "head", "right", "left"],
  from: { torso: "still", head: "torso", right: "torso", left: "torso" },
  joints: { torso: [0, 1.04, 0], head: [0, 1.58, 0], right: [-0.24, 1.45, 0], left: [0.24, 1.45, 0] },
  chin: CHIN,
  key: [0.72, 0.42, 0.55],
  edge: 0.2,
  rim,
  sees: 0,
  model,
  glsl: (K, P) => /* glsl */ `
    if (k == ${K.VISOR} || k == ${K.LAMP}) glow = 1.0;
    if (k == ${K.VISOR}) col = mix(${ink("#1f8f6a")}, ${ink("#b8ffe0")}, in_(abs(vHead.y - 0.125 - 0.02 * sin(uClockM * 2.6)) - 0.007));
    if (k == ${K.PLATE} && vPart == ${P.torso} && vBody.z > 0.05) {
      // The cross, and the shield round it.
      vec2 q = vec2(vBody.x, vBody.y - 1.33);
      float sh = max(max(abs(q.x) - 0.082 + 0.35 * max(-q.y - 0.03, 0.0), abs(q.y) - 0.098), -1.0);
      col = mix(col, mix(${ink("#7a2a12")}, ${ink("#f07a28")}, lit), in_(sh));
      col = mix(col, ${ink("#fff4e4")}, in_(min(max(abs(q.x) - 0.017, abs(q.y - 0.006) - 0.056), max(abs(q.x) - 0.056, abs(q.y - 0.006) - 0.017))));
      col = line_(col, abs(sh) - 0.0012);
    } else if (k == ${K.PLATE}) col = line_(col, abs(fract(vBody.y * 7.0 + 0.2) - 0.5) / 7.0 - 0.0011);
  `,
  helpers: () => "uniform float uClockM;",
  pose(clock) {
    const t = clock + off * 3.7;
    // It is held over one, and then the other. It says the same of both.
    return { torso: [0.05 + 0.01 * Math.sin(t * 1.3), 0.16 * Math.sin(t * 0.5), 0], head: [0.34, 0.2 * Math.sin(t * 0.5 + 0.4), 0], right: [0.02 * Math.sin(t), 0, 0], left: [0.24 + 0.05 * Math.sin(t * 1.1), 0.26 * Math.sin(t * 0.9), 0] };
  },
});
