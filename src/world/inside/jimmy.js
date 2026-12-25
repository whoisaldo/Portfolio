// src/world/inside/jimmy.js: Jimmy Kurosaki, who signs JK: he cuts the last
// minutes of people who went under the chrome, and sells them. Tall and thin; a
// long dark coat with pale fur all round its collar and down its front, a chest
// of blue metal with one gold seam, hands of it; blue-black hair to his ribs,
// shaved to steel at the sides, and gold set in his face: down the nose, forked
// up on the brow, and on the chin.
//
// At the origin, facing +z, the left hand at +x, in metres. `say`: `arms`, how
// far they are thrown open (0 to 1), `lean`, how far he bends, `turn`, his head.
// `uDark`: the power is out, and there is only what comes down the stairs.
import { crease, legs } from "../crew-model.js";
import { ball, fingers, head, limb, spike, wrap } from "../heroes-model.js";
import { ink } from "./kit.js";
import { blinks } from "./figure.js";

const CHIN = [0, 1.655, 0.055];
const ROUND = 19;
const any = (i) => { const s = Math.sin(i * 57.3 + 2.9) * 43758.5453; return s - Math.floor(s); };

function* model(m, K, P) {
  const { still, torso, head: top, right, left } = P;
  legs(m, still, { hip: 0.98, knee: 0.54, out: 0.1, r: 0.085, cloth: K.TROUSER, boot: K.BOOT, sole: K.BOOT, high: 0.32 });
  limb(m, K.TROUSER, still, [[0, 0.92, 0, 0.15, 0.11], [0, 1.06, 0, 0.142, 0.105]], 20);
  yield;
  // The chest: plates, bare to the belt; the neck.
  limb(m, K.PLATE, torso, [[0, 1.0, 0, 0.138, 0.1], [0, 1.16, 0.004, 0.142, 0.104], [0, 1.34, 0.01, 0.178, 0.118], [0, 1.46, 0.002, 0.17, 0.1], [0, 1.53, 0, 0.11, 0.074]], 26);
  limb(m, K.SKIN, torso, [[0, 1.5, 0.004, 0.078, 0.066], [0, 1.58, 0.012, 0.056, 0.055], [0, 1.72, 0.022, 0.055, 0.056]], 20);
  // What Tanaka had for him: in his throat, and not there before it is.
  limb(m, K.NEEDLE, torso, [[0.02, 1.6, 0.05, 0.004], [0.055, 1.625, 0.19, 0.006], [0.06, 1.63, 0.21, 0.001]], 6);
  // The coat, to the shin, open all the way down.
  wrap(m, K.COAT, torso, [0, -0.01], [[0.3, 0.3, 0.25], [0.66, 0.25, 0.205], [1.0, 0.205, 0.165], [1.22, 0.226, 0.172], [1.42, 0.27, 0.172], [1.5, 0.23, 0.145], [1.56, 0.13, 0.11]], 0.5, 0.02);
  yield;
  // Its collar stands, wide, away from his neck; fur all round the inside of it.
  wrap(m, K.COAT, torso, [0, -0.03], [[1.47, 0.225, 0.14], [1.57, 0.25, 0.185], [1.68, 0.272, 0.21]], 0.72, 0.016, (f) => 0.1 * Math.max(-f, 0) - 0.06 * Math.max(f, 0));
  wrap(m, K.FUR, torso, [0, -0.024], [[1.49, 0.196, 0.125], [1.58, 0.224, 0.164], [1.68, 0.258, 0.196]], 0.74, 0.03, (f) => 0.11 * Math.max(-f, 0) - 0.05 * Math.max(f, 0));
  const tuft = (at, way, long, wide) => spike(m, K.FUR, torso, at, way, long, wide, 0.3);
  for (let i = 0; i <= 54; i++) {
    const u = Math.PI / 2 + 0.7 + (i / 54) * (Math.PI * 2 - 1.4);
    const [c, s] = [Math.cos(u), Math.sin(u)];
    const y = 1.67 + 0.11 * Math.max(-s, 0) - 0.05 * Math.max(s, 0);
    const [j, h] = [any(i), any(i + 90)];
    tuft([c * 0.252, y - 0.006, -0.024 + s * 0.192], [c * (0.5 + 1.2 * j) - s * (h - 0.5), 1.1 - 0.9 * j, s * (0.5 + 1.2 * j) + c * (h - 0.5)], 0.028 + 0.03 * h, 0.017 + 0.006 * j);
    if (i % 2) tuft([c * 0.262, y - 0.03 - 0.02 * h, -0.024 + s * 0.2], [c * 1.2 - s * (j - 0.5), -0.5 + 0.7 * j, s * 1.2 + c * (j - 0.5)], 0.03 + 0.02 * h, 0.018);
  }
  yield;
  // The fur down both edges of it: a strip, and what sticks out of that.
  for (const s of [1, -1]) {
    const edge = [[s * 0.15, 1.6, 0.118], [s * 0.142, 1.5, 0.142], [s * 0.128, 1.36, 0.16], [s * 0.106, 1.2, 0.158], [s * 0.1, 1.02, 0.146], [s * 0.112, 0.8, 0.168], [s * 0.128, 0.58, 0.196], [s * 0.142, 0.34, 0.222]];
    limb(m, K.FUR, torso, edge.map(([x, y, z], i) => [x, y, z, i < 5 ? 0.036 - 0.003 * i : 0.02, 0.018]), 9, true);
    for (let i = 0; i < 64; i++) {
      const t = (i / 64) * 6.9;
      const [a, b] = [edge[Math.floor(t)], edge[Math.floor(t) + 1]];
      const at = a.map((v, q) => v + (b[q] - v) * (t % 1));
      const [j, h] = [any(i + 200), any(i + 300)];
      tuft(at, [s * (i % 2 ? 1 : -1) * (0.35 + 0.7 * j), -1 + 0.5 * h, 0.15 + 0.5 * h], (t < 4 ? 0.036 : 0.026) + 0.022 * h, t < 4 ? 0.0145 : 0.011);
    }
  }
  yield;
  // His arms, the sleeves of the coat; a cuff of fur; hands of blue steel, open.
  for (const [s, p] of [[1, left], [-1, right]]) {
    const [a, e, w] = [[s * 0.236, 1.455, -0.012], [s * 0.316, 1.19, -0.03], [s * 0.3, 1.02, 0.175]];
    const on = (u, v, t) => u.map((c, i) => c + (v[i] - c) * t);
    limb(m, K.COAT, p, [[s * 0.17, 1.47, -0.012, 0.075], [...a, 0.09], [...on(a, e, 0.6), 0.08], [...e, 0.071]], 18, true, [crease(0.95, [-s * 0.4, 0.2, 1], 0.06, 0.32)]);
    limb(m, K.COAT, p, [[...e, 0.071], [...on(e, w, 0.55), 0.073], [...on(e, w, 0.95), 0.08]], 18, true, [crease(0.06, [-s * 0.4, 0.2, 1], 0.06, 0.32)]);
    limb(m, K.FUR, p, [[...on(e, w, 0.9), 0.088], [...on(e, w, 1.04), 0.09]], 14, true);
    limb(m, K.CHROME, p, [[...on(e, w, 0.96), 0.03, 0.026], [...on(e, w, 1.2), 0.038, 0.022], [...on(e, w, 1.42), 0.042, 0.018]], 12, true);
    const palm = on(e, w, 1.4);
    const way = [w[0] - e[0], w[1] - e[1], w[2] - e[2]].map((v) => v / Math.hypot(...w.map((c, i) => c - e[i])));
    fingers(m, K.CHROME, p, 0.0105, [-1.5, -0.5, 0.5, 1.5].map((f) => [0, 0.34, 0.68, 1].map((t) => [palm[0] + f * (0.019 + 0.006 * t), palm[1] + way[1] * 0.095 * t + 0.012 * t * t, palm[2] + way[2] * (0.095 - 0.008 * Math.abs(f)) * t])));
    fingers(m, K.CHROME, p, 0.012, [[[palm[0] - s * 0.03, palm[1] + 0.03, palm[2] - 0.03], [palm[0] - s * 0.066, palm[1] + 0.016, palm[2] - 0.006], [palm[0] - s * 0.076, palm[1] + 0.01, palm[2] + 0.028]]]);
  }
  yield;
  const [, y, z] = CHIN;
  // A long face, all bone.
  head(m, K.FACE, top, [0, y, z], [[0, 0, 0, 0], [0.003, 0.026, 0.086, 0.008], [0.02, 0.041, 0.096, 0.032], [0.05, 0.057, 0.098, 0.064], [0.084, 0.0725, 0.099, 0.09], [0.128, 0.0765, 0.098, 0.104], [0.18, 0.079, 0.095, 0.11], [0.226, 0.071, 0.081, 0.1], [0.256, 0.041, 0.049, 0.057], [0.267, 0, 0, 0]], [0.071, 0.085, 0.134, 0.029, 0.0115], 44, 4);
  for (const s of [1, -1]) {
    limb(m, K.EAR, top, [[s * 0.075, y + 0.078, z - 0.008, 0.008, 0.01], [s * 0.084, y + 0.103, z - 0.016, 0.009, 0.019], [s * 0.088, y + 0.128, z - 0.02, 0.008, 0.021], [s * 0.081, y + 0.142, z - 0.013, 0.006, 0.012]], 12, true);
    // A ring in each.
    limb(m, K.GOLD, top, Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [s * (0.086 + 0.003 * Math.cos(a)), y + 0.056 + 0.019 * Math.sin(a), z - 0.006 + 0.019 * Math.cos(a), 0.0034]; }), 6);
  }
  yield;
  // The hair: flat back over the top, and straight down, to his ribs.
  ball(m, K.HAIR, top, [0, y + 0.176, z - 0.014], [0.086, 0.109, 0.122], 30, 0.645, 1);
  limb(m, K.HAIR, top, [[0, y + 0.27, z + 0.03, 0.03, 0.014], [0, y + 0.283, z - 0.02, 0.05, 0.02], [0, y + 0.262, z - 0.08, 0.066, 0.028], [0, y + 0.19, z - 0.126, 0.074, 0.028], [0, y + 0.08, z - 0.13, 0.08, 0.026], [0, y - 0.06, z - 0.12, 0.094, 0.024], [0, y - 0.22, z - 0.15, 0.1, 0.02]], 18, true);
  for (const s of [1, -1]) {
    for (const [o, d, long, wide] of [[0, 0, 0.56, 0.024], [0.022, -0.016, 0.5, 0.023], [-0.016, 0.02, 0.44, 0.017], [0.034, -0.036, 0.36, 0.021]]) {
      limb(m, K.HAIR, top, [[s * 0.05, y + 0.225, z - 0.07, wide * 0.7, 0.012], [s * 0.084, y + 0.13, z - 0.074 + d, wide, 0.011], [s * (0.097 + o * 0.5), y + 0.0, z - 0.03 + d, wide, 0.01], [s * (0.112 + o * 0.6), y - 0.13, z + 0.052 + d, wide, 0.01], [s * (0.11 + o * 0.7), y - long * 0.62, z + 0.086 + d * 0.8, wide * 0.92, 0.009], [s * (0.1 + o * 0.7), y - long, z + 0.09 + d * 0.8, 0.003, 0.003]], 9, true);
    }
  }
}

export const jimmyOf = (rim, { key = [0, 0.3, 1], name = "jimmy", uDark = { value: 0 }, uDying = { value: 0 }, stairs = [0, 5, 0] } = {}) => ({
  name,
  kinds: ["SKIN", "FACE", "EAR", "HAIR", "COAT", "FUR", "PLATE", "CHROME", "GOLD", "TROUSER", "BOOT", "NEEDLE"],
  paint: {
    SKIN: ["#e6dda8", "#8e8468"], FACE: ["#e6dda8", "#8e8468"], EAR: ["#e6dda8", "#8e8468"], HAIR: ["#34405e", "#12162a"], COAT: ["#40325a", "#150f26"], FUR: ["#f2ecdc", "#7f7c96"], PLATE: ["#6aa4b4", "#234258"], CHROME: ["#b4d2e6", "#40587c"], GOLD: ["#f2d24a", "#8a6420"],
    TROUSER: ["#2a2540", "#0e0c1c"], BOOT: ["#221e34", "#0b0916"], NEEDLE: ["#ffffff", "#c8d0e8"],
  },
  limbs: ["still", "torso", "head", "right", "left"],
  from: { torso: "still", head: "torso", right: "torso", left: "torso" },
  joints: { torso: [0, 1.0, 0], head: [0, 1.66, 0.005], right: [-0.225, 1.455, -0.01], left: [0.225, 1.455, -0.01] },
  chin: CHIN,
  mouth: [0, 0.0415, 0.0185],
  key,
  edge: 0.2,
  rim,
  sees: 7,
  close: 2.4,
  model,
  uniforms: { uDark, uDying },
  helpers: () => /* glsl */ `
    uniform float uDark;
    uniform float uDying;
    vec3 gold_(vec3 col, float d, float lit) {
      col = line_(col, d - 0.0013);
      return mix(col, mix(${ink("#8a6420")}, mix(${ink("#d9ae34")}, ${ink("#fff2a0")}, in_(abs(vHead.x + 0.003) - 0.0022)), lit), in_(d));
    }
  `,
  glsl: (K, P) => /* glsl */ `
    vec2 m = vec2(abs(vHead.x), vHead.y);
    if (k == ${K.SKIN}) {
      lit *= 1.0 - in_(-0.028 + 0.3 * vHead.x - vHead.y);
      col = mix(shade, LIT[k], lit);
      if (vHead.z > -0.04) col = line_(col, min(stroke(m, vec2(0.03, -0.03), vec2(0.018, -0.075), 0.0008), max(abs(vHead.y + 0.105) - 0.0014, m.x - 0.05)));
    } else if (k == ${K.PLATE}) {
      // Plates: a collar, two over the breast, the gold down the middle of them,
      // and a slot in each, on a slant.
      float seam_ = min(abs(vBody.y - 1.485 + 0.5 * m.x) - 0.0016, abs(vBody.y - 1.3 - 0.25 * abs(m.x - 0.07)) - 0.0016);
      seam_ = min(seam_, max(abs(m.x - 0.052 - 0.18 * (1.3 - vBody.y)) - 0.0014, vBody.y - 1.3));
      if (vBody.z > 0.0) {
        col = line_(col, seam_);
        col = mix(col, ${ink("#0e1b2c")}, in_(stroke(vec2(m.x, vBody.y), vec2(0.036, 1.4), vec2(0.056, 1.42), 0.0042)));
        float g = abs(vHead.x) - 0.0052 - 0.004 * step(0.5, fract(vBody.y * 11.0));
        g = max(g, 1.12 - vBody.y);
        g = min(g, stroke(vec2(m.x, vBody.y), vec2(0.0, 1.452), vec2(0.05, 1.492), 0.0036));
        col = gold_(col, g, lit);
      }
    } else if (k == ${K.HAIR}) {
      float s = abs(fract((vHead.x + 0.4 * vHead.z) * 52.0) - 0.5) - 0.06;
      col = mix(col, col * 0.5, in_(s) * (1.0 - smoothstep(0.2, 0.5, fwidth(vHead.x * 52.0))));
      col = mix(col, ${ink("#7f98c4")}, in_(abs(vHead.y - 0.232 + 0.9 * vHead.x * vHead.x) - 0.006) * lit * step(0.0, vHead.y));
    } else if (k == ${K.COAT}) {
      if (vPart == ${P.torso} && vBody.z < 0.0) col = line_(col, abs(vBody.x) - 0.0014);
      col = mix(col, ${ink("#6a5a8c")}, in_(abs(dot(n, normalize(vec3(0.6, 0.6, 0.5))) - 0.95) - 0.012) * lit);
    } else if (k == ${K.CHROME}) col = mix(col, ${ink("#f0fbff")}, in_(0.86 - dot(n, normalize(vec3(0.2, 0.7, 0.6)))) * lit);
    if (k == ${K.FACE}) {
      // Shaved to steel at the sides, behind a line cut straight.
      float steel = max(0.128 + 0.5 * max(vHead.z - 0.006, 0.0) - vHead.y, vHead.z - 0.05 - 0.2 * (vHead.y - 0.16));
      steel = max(steel, 0.045 - m.x);
      col = mix(col, mix(${ink("#48648c")}, ${ink("#a4c6e4")}, lit), in_(steel));
      col = line_(col, abs(steel) - 0.0011);
    }
    if (k == ${K.FACE} && vHead.z > 0.0) {
      vec3 dark = SHADE[k];
      // The hollows: beside the nose, under the brow, a cheek you could cut on.
      col = mix(col, dark, in_(max(m.x - 0.0165, max(vHead.y - 0.081 + 0.35 * m.x, 0.067 - vHead.y))));
      col = mix(col, dark, in_(max(vHead.y - 0.1245, max(0.112 - vHead.y, abs(m.x - 0.034) - 0.02))) * 0.8);
      col = mix(col, dark, in_(max(stroke(m, vec2(0.066, 0.088), vec2(0.036, 0.03), 0.011), 0.02 - m.x)) * 0.75);
      vec2 e = vec2(m.x - 0.0345, vHead.y - 0.1075);
      col = eye(col, e, vec2(0.0172, 0.0074), 0.2, (1.0 - uShut) * 0.84, 0.0022, ${ink("#8fb8f0")}, ${ink("#f2f4f6")}, ${ink("#b4b0c8")});
      col = mix(col, ${ink("#f07ab4")}, in_(length((e - vec2(-0.0012, 0.0006)) * vec2(1.0, 0.8)) - 0.0021) * step(0.4, 1.0 - uShut));
      col = line_(col, stroke(m, vec2(0.015, 0.1245), vec2(0.036, 0.1325), 0.0022));
      col = line_(col, stroke(m, vec2(0.036, 0.1325), vec2(0.058, 0.1295), 0.0015));
      for (int i = 0; i < 2; i++) { float d = length(m - vec2(0.03 + 0.0095 * float(i), 0.1425 + 0.0008 * float(i))) - 0.0022; col = line_(col, d - 0.0009); col = mix(col, ${ink("#e8edf4")}, in_(d)); }
      // The mouth, pleased with itself; a moustache drawn with a pencil.
      col = line_(col, min(stroke(m, vec2(0.0, 0.0415), vec2(0.02, 0.0428), 0.0012), stroke(m, vec2(0.02, 0.0428), vec2(0.0292, 0.0482), 0.0011)));
      col = line_(col, min(stroke(m, vec2(0.004, 0.0592), vec2(0.0155, 0.0578), 0.0011), stroke(m, vec2(0.0155, 0.0578), vec2(0.0262, 0.0588), 0.0007)));
      col = line_(col, stroke(m, vec2(0.0175, 0.075), vec2(0.0338, 0.0535), 0.0008));
      col = mix(col, dark, in_(stroke(m, vec2(0.0, 0.0335), vec2(0.01, 0.034), 0.0014)));
      // Gold: down the nose, two horns of it up the brow; and on the chin.
      float g = max(abs(vHead.x) - 0.0072 - 0.004 * smoothstep(0.1, 0.078, vHead.y), max(0.0795 - vHead.y, vHead.y - 0.152));
      g = min(g, stroke(m, vec2(0.002, 0.148), vec2(0.0145, 0.168), 0.0058));
      g = min(g, stroke(m, vec2(0.0145, 0.168), vec2(0.0165, 0.194), 0.0046));
      g = min(g, stroke(m, vec2(0.0165, 0.194), vec2(0.0095, 0.208), 0.0028));
      g = min(g, stroke(m, vec2(0.0165, 0.19), vec2(0.0265, 0.2), 0.0026));
      col = gold_(col, g, max(lit, 0.0));
      g = max(abs(vHead.x) - 0.0075 - 0.007 * smoothstep(0.016, 0.008, vHead.y), max(vHead.y - 0.0285, 0.0015 - vHead.y));
      g = min(g, max(abs(vHead.x) - 0.0125, abs(vHead.y - 0.0255) - 0.0042));
      col = gold_(col, g, lit);
    }
    if (k == ${K.NEEDLE}) { if (uDying < 0.5) discard; glow = 1.0; }
    if (uDying > 0.5) {
      if (k == ${K.FACE} && vHead.z > 0.0) {
        // Both eyes all the way open, and he is delighted.
        vec2 e_ = vec2(m.x - 0.0345, vHead.y - 0.1085);
        float d_ = oval(e_, vec2(0.0185, 0.0145));
        col = line_(col, d_ - 0.0016);
        col = mix(col, ${ink("#f6f4f2")}, in_(d_));
        col = line_(col, length(e_) - 0.0058);
        col = mix(col, ${ink("#8fb8f0")}, in_(length(e_) - 0.0047));
        col = mix(col, ${ink("#f07ab4")}, in_(length(e_) - 0.0026));
        vec2 q_ = vHead.xy - vec2(0.0, 0.046);
        q_.y -= 7.0 * q_.x * q_.x;
        float g_ = oval(q_, vec2(0.036, 0.0145));
        col = line_(col, g_ - 0.0016);
        col = mix(col, ${ink("#5a0f1c")}, in_(g_));
        float t_ = max(g_ + 0.0012, abs(abs(q_.y) - 0.0085) - 0.0052);
        col = mix(col, ${ink("#f4f0e6")}, in_(t_));
        col = line_(col, max(abs(fract(vHead.x * 120.0) - 0.5) / 120.0 - 0.00045, t_));
        // (What comes with it, down one side.)
        float b_ = max(vHead.y - 0.034 - 0.35 * vHead.x - 0.006 * sin(vHead.x * 300.0), -0.03 - vHead.x);
        col = mix(col, mix(${ink("#4a0a14")}, ${ink("#b01424")}, lit), in_(b_) * (1.0 - in_(g_)));
      } else if (k == ${K.SKIN} && vPart == ${P.torso} && vHead.z > -0.05) col = mix(col, mix(${ink("#4a0a14")}, ${ink("#b01424")}, lit), in_(0.02 * sin(vHead.y * 90.0) - vHead.x - 0.012));
      else if (k == ${K.CHROME} && vPart == ${P.right}) col = mix(col, ${ink("#8a1020")}, in_(sin(vBody.y * 60.0 + vBody.x * 40.0) * 0.5 + 0.1) * 0.8);
    }
    if (uDark > 0.5) {
      // No power: he is dark, and what comes down the stairs cuts his edge out.
      vec3 grey = vec3(dot(col, vec3(0.3, 0.5, 0.2)));
      col = mix(col, grey, 0.25) * vec3(0.3, 0.17, 0.34);
      vec3 v = normalize(uCam - vWorld);
      vec3 l = normalize(vec3(${stairs.map((c) => c.toFixed(2)).join(", ")}) - vWorld);
      l = normalize(l + vec3(0.9, 0.0, 0.0));
      float cut = max(dot(n, v), 0.0) - 0.2 - 0.62 * dot(n, l) - (k == ${K.FUR} ? 0.12 : 0.0);
      vec3 lime = k == ${K.FUR} ? ${ink("#f4ff7a")} : ${ink("#c8f01e")};
      if (k == ${K.FACE} || k == ${K.GOLD}) lime = mix(lime, ${ink("#fff36a")}, 0.4);
      col = mix(col, lime, in_(cut) * (1.0 - smoothstep(0.3, 0.7, fwidth(cut))));
      glow = 0.7;
    }
  `,
  pose(clock, { look, near, arms = 0, lean = 0, turn = 0 }) {
    const t = ((clock % ROUND) + ROUND) % ROUND;
    const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
    return {
      torso: [0.02 + 0.62 * lean + 0.014 * w(5), 0.12 * look, 0.02 * w(3)],
      head: [0.03 - 0.36 * lean + 0.025 * w(7, 0.2), look * 0.7 + turn + 0.05 * w(3), 0.07 * w(2, 0.3) + 0.05 * near],
      right: [-0.16 * arms - 0.75 * lean + 0.03 * w(5), -0.5 * arms, -0.05 - (0.5 + 0.05 * w(4)) * arms],
      left: [-0.26 * arms - 0.5 * lean + 0.03 * w(5, 0.4), 0.5 * arms, 0.05 + (0.56 + 0.05 * w(4, 0.4)) * arms],
      shut: blinks(t, [6.1, 13.4]), // (He hardly does.)
    };
  },
});
