// src/world/inside/doc-figure.js: Doc: long and lean, no shirt on him, white
// hair to the chin, a goatee, white cargo trousers and sandals; a surgeon's
// visor with one great round eye and four small ones, a cigarette, and a hand
// of needles.
//
// Built and painted as the crew is (crew-model.js, crew.js): at the origin,
// facing +z, the left hand at +x, in metres. The visor is down and lit while
// he works; come up to him and it goes up on his brow, and those are his eyes:
// red, with a pale ring in them.
import * as THREE from "three";
import { COMMON } from "../glsl.js";
import { pot } from "../cel-paint.js";
import { HEATED, heatTable } from "../body-heat.js";
import { STROKES } from "../heroes.js";
import { createTalk, hears } from "../speech.js";
import { arm, crease, fist, skull } from "../crew-model.js";
import { ball, box, head, limb, sheet, spike } from "../heroes-model.js";
import { BODIES, arrived, standIn } from "../stand-in.js";
import { DOC, PANEL, place } from "./doc-places.js";

const LIMBS = ["still", "torso", "head", "right", "left", "visor"];
const P = Object.fromEntries(LIMBS.map((l, i) => [l, i]));
const KINDS = ["SKIN_BODY", "FACE", "HAIR", "TROUSERS", "SANDAL", "VISOR", "LENS", "CHROME", "PAPER", "EMBER", "CABLE", "BELT"];
const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const CHIN = [0, 1.6, 0.035];
const JOINTS = { torso: [0, 1.0, 0], head: [0, 1.6, 0.005], right: [-0.205, 1.45, 0], left: [0.205, 1.45, 0], visor: [0, 1.72, 0.02] };
// In the lamp's light, and out of it: all of it green, as his room is.
const PAINT = {
  SKIN_BODY: ["#2ba888", "#0f3f46"], FACE: ["#2ba888", "#0f3f46"], HAIR: ["#9dfbe4", "#2f8f8c"], TROUSERS: ["#8ff2dc", "#24706f"], SANDAL: ["#1f5a58", "#0b2830"],
  VISOR: ["#3fb0a4", "#0d2c38"], LENS: ["#10c8ff", "#10c8ff"], CHROME: ["#a6efe6", "#2a6a78"], PAPER: ["#e6fff4", "#7fc8b8"], EMBER: ["#ff9a2a", "#ff9a2a"], CABLE: ["#123a40", "#08202a"], BELT: ["#1a4a4e", "#0a262e"],
};
const vec = (c) => `vec3(${c.map((v) => v.toFixed(5)).join(", ")})`;
const ink = (hex) => vec(pot(hex));
const INK = ink("#061418");

function* doc(m) {
  const { still, torso, head: top, right, left, visor } = P;
  // Trousers, wide, a pocket on each thigh, gathered over bare feet.
  for (const s of [1, -1]) {
    const [hx, kx, fx] = [s * 0.082, s * 0.128, s * 0.155];
    limb(m, K.TROUSERS, still, [[hx, 1.0, 0, 0.112], [kx, 0.76, 0.02, 0.112], [kx * 1.02, 0.52, 0.03, 0.1], [fx, 0.3, 0.0, 0.102], [fx, 0.14, -0.012, 0.096], [fx, 0.1, -0.012, 0.074]], 16, true, [crease(0.08, [-s, 0.2, 0.7], 0.05), crease(0.5, [0, 0, -1], 0.05, 0.34), crease(0.93, [s * 0.4, 0, 1], 0.04, 0.4)]);
    box(m, K.TROUSERS, still, [kx + s * 0.118 - 0.022, 0.56, -0.05], [kx + s * 0.118 + 0.022, 0.75, 0.1]);
    box(m, K.TROUSERS, still, [kx + s * 0.122 - 0.026, 0.715, -0.056], [kx + s * 0.122 + 0.026, 0.765, 0.106]);
    limb(m, K.SKIN_BODY, still, [[fx, 0.12, -0.012, 0.04], [fx, 0.075, 0.0, 0.042, 0.045], [fx + s * 0.012, 0.058, 0.09, 0.044, 0.03], [fx + s * 0.02, 0.046, 0.17, 0.04, 0.02]], 10, true);
    limb(m, K.SANDAL, still, [[fx, 0.016, -0.075, 0.046, 0.016], [fx + s * 0.01, 0.016, 0.05, 0.053, 0.016], [fx + s * 0.02, 0.016, 0.2, 0.046, 0.015]], 10, true);
    limb(m, K.SANDAL, still, [[fx - 0.05, 0.05, 0.075, 0.014, 0.022], [fx + s * 0.01, 0.096, 0.08, 0.014, 0.024], [fx + s * 0.02 + 0.045, 0.05, 0.075, 0.014, 0.022]], 6, true);
  }
  limb(m, K.TROUSERS, still, [[0, 0.93, 0, 0.158, 0.115], [0, 1.02, 0, 0.144, 0.105]], 22);
  limb(m, K.BELT, still, [[0, 1.0, 0, 0.149, 0.11], [0, 1.035, 0, 0.147, 0.108]], 22);
  // Two ends of a cord, hanging.
  for (const s of [1, -1]) limb(m, K.PAPER, still, [[s * 0.012, 1.005, 0.112, 0.006], [s * 0.02, 0.92, 0.122, 0.006], [s * 0.026, 0.84, 0.12, 0.006]], 5);

  yield;
  // The body: narrow at the waist, broad over it, drawn tight.
  limb(m, K.SKIN_BODY, torso, [[0, 0.98, 0, 0.136, 0.1], [0, 1.09, 0.002, 0.13, 0.1], [0, 1.2, 0.006, 0.15, 0.112], [0, 1.32, 0.012, 0.184, 0.124], [0, 1.42, 0.006, 0.198, 0.112], [0, 1.485, -0.004, 0.15, 0.09], [0, 1.53, -0.008, 0.075, 0.07]], 30);
  for (const s of [1, -1]) {
    ball(m, K.SKIN_BODY, torso, [s * 0.088, 1.365, 0.082], [0.09, 0.062, 0.05], 16);
    limb(m, K.SKIN_BODY, torso, [[s * 0.06, 1.55, -0.02, 0.035], [s * 0.13, 1.5, -0.014, 0.045], [s * 0.2, 1.465, -0.006, 0.05]], 10, true);
  }
  limb(m, K.SKIN_BODY, torso, [[0, 1.48, -0.002, 0.066], [0, 1.6, 0.012, 0.058], [0, 1.67, 0.018, 0.056]], 16);

  // The left hand on his hip; the right up, a glove of needles on it.
  ball(m, K.SKIN_BODY, left, [0.212, 1.44, 0], [0.08, 0.08, 0.082], 16);
  arm(m, left, K.SKIN_BODY, [[0.225, 1.42, 0], [0.39, 1.2, -0.075], [0.2, 1.035, 0.055]], [0.07, 0.054, 0.038], false);
  limb(m, K.SKIN_BODY, left, [[0.2, 1.035, 0.055, 0.034, 0.028], [0.155, 1.0, 0.085, 0.044, 0.024], [0.105, 0.965, 0.108, 0.036, 0.018]], 10, true);
  ball(m, K.SKIN_BODY, right, [-0.212, 1.44, 0], [0.08, 0.08, 0.082], 16);
  const [e, w] = [[-0.335, 1.17, 0.03], [-0.245, 1.335, 0.25]];
  arm(m, right, K.SKIN_BODY, [[-0.225, 1.42, 0], e, w], [0.07, 0.056, 0.04], false);
  const on = (t, up = 0, out = 0) => [e[0] + (w[0] - e[0]) * t + out, e[1] + (w[1] - e[1]) * t + up, e[2] + (w[2] - e[2]) * t];
  limb(m, K.CHROME, right, [[...on(0.42), 0.056], [...on(0.72), 0.058], [...on(0.95), 0.05]], 8, false);
  limb(m, K.VISOR, right, [[...on(0.5, 0.045), 0.024, 0.03], [...on(0.85, 0.05), 0.024, 0.03]], 6, false);
  fist(m, right, K.SKIN_BODY, [w[0] + 0.012, w[1] + 0.05, w[2] + 0.03], 0.05, -1);
  for (let i = 0; i < 4; i++) {
    const x = w[0] - 0.045 + i * 0.03;
    limb(m, K.CHROME, right, [[x, w[1] + 0.075, w[2] + 0.02, 0.0085], [x - 0.012 + i * 0.008, w[1] + 0.12, w[2] + 0.045, 0.0065], [x - 0.006 + i * 0.004, w[1] + 0.15 + (i % 3) * 0.022, w[2] + 0.025, 0.0012]], 5);
  }

  yield;
  // The head: long, hollow in the cheek; ears; a goatee brought to a point.
  const [, hy, hz] = CHIN;
  head(m, K.FACE, top, [0, hy, hz], skull(0.076, 0.1, 1.07), [0.062, 0.076, 0.126, 0.03, 0.0145], 38, 3);
  for (const s of [1, -1]) ball(m, K.FACE, top, [s * 0.079, hy + 0.1, hz - 0.008], [0.012, 0.03, 0.02], 10);
  limb(m, K.HAIR, top, [[0, hy + 0.024, hz + 0.09, 0.022, 0.013], [0, hy - 0.004, hz + 0.09, 0.018, 0.014], [0, hy - 0.026, hz + 0.087, 0.0095, 0.008], [0, hy - 0.044, hz + 0.084, 0.0015, 0.0015]], 8, true);
  // White hair, parted in the middle and straight down either side to the
  // jaw, cut by himself; and a curtain of it behind.
  ball(m, K.HAIR, top, [0, hy + 0.168, hz - 0.016], [0.092, 0.104, 0.116], 22, 0.4, 1);
  limb(m, K.HAIR, top, [[0, hy + 0.2, hz - 0.045, 0.093, 0.082], [0, hy + 0.1, hz - 0.064, 0.1, 0.066], [0, hy + 0.02, hz - 0.064, 0.1, 0.05], [0, hy - 0.015, hz - 0.06, 0.094, 0.036]], 14);
  const lock = (at, way, long, wide, bend = 0) => spike(m, K.HAIR, top, [at[0], hy + at[1], hz + at[2]], way, long, wide, bend);
  for (const s of [1, -1]) {
    lock([s * 0.02, 0.268, 0.05], [s * 0.62, -0.5, 0.18], 0.15, 0.036);
    lock([s * 0.08, 0.23, 0.045], [s * 0.2, -1, 0.06], 0.245, 0.046, -0.05);
    lock([s * 0.092, 0.21, 0.012], [s * 0.22, -1, 0.0], 0.265, 0.052, -0.05);
    lock([s * 0.095, 0.2, -0.028], [s * 0.18, -1, -0.06], 0.27, 0.052, -0.04);
    lock([s * 0.072, 0.242, 0.066], [s * 0.18, -1, 0.14], 0.2, 0.018, -0.04);
    lock([s * 0.06, 0.05, -0.1], [s * 0.14, -1, -0.12], 0.115, 0.036);
  }
  lock([0, 0.04, -0.106], [0, -1, -0.12], 0.12, 0.04);
  // The cigarette, in the corner of it.
  limb(m, K.PAPER, top, [[0.017, hy + 0.041, hz + 0.092, 0.0042], [0.04, hy + 0.03, hz + 0.15, 0.0042]], 6);
  limb(m, K.EMBER, top, [[0.04, hy + 0.03, hz + 0.15, 0.0047], [0.0435, hy + 0.0285, hz + 0.158, 0.0042]], 6);

  yield;
  // The visor: a band from ear to ear, a plate before the eyes of him, one
  // great lens over the right of them and four small over the left.
  limb(m, K.VISOR, visor, [[0, hy + 0.078, hz + 0.006, 0.084, 0.112], [0, hy + 0.1, hz + 0.008, 0.088, 0.119], [0, hy + 0.136, hz + 0.008, 0.088, 0.118], [0, hy + 0.158, hz + 0.004, 0.084, 0.11]], 26);
  limb(m, K.VISOR, visor, [[-0.07, hy + 0.118, hz + 0.066, 0.016, 0.03], [-0.038, hy + 0.118, hz + 0.1, 0.02, 0.042], [0.0, hy + 0.12, hz + 0.114, 0.02, 0.036], [0.04, hy + 0.12, hz + 0.1, 0.018, 0.034], [0.072, hy + 0.118, hz + 0.064, 0.014, 0.028]], 10, true);
  const eyes = [[-0.036, 0.118, 0.034, 0.05], [0.042, 0.137, 0.0088, 0.022], [0.042, 0.099, 0.0088, 0.022], [0.026, 0.118, 0.0088, 0.022], [0.058, 0.118, 0.0088, 0.016]];
  for (const [x, y, r, out] of eyes) {
    const z = hz + 0.098 - Math.abs(x) * 0.32;
    limb(m, K.VISOR, visor, [[x, hy + y, z, r * 1.18], [x, hy + y, z + out * 0.8, r * 1.18], [x, hy + y, z + out, r * 1.04]], 16);
    limb(m, K.LENS, visor, [[x, hy + y, z + out * 0.9, r * 0.86], [x, hy + y, z + out + 0.0025, r * 0.8]], 16);
  }
  // A cord from it, down behind his shoulder.
  limb(m, K.CABLE, visor, [[-0.09, hy + 0.12, hz - 0.01, 0.007], [-0.115, hy + 0.05, hz - 0.03, 0.006], [-0.12, hy - 0.06, hz - 0.05, 0.006], [-0.1, hy - 0.16, hz - 0.075, 0.006]], 5, true);
}

const VERTEX = /* glsl */ `
  attribute float aKind;
  attribute float aPart;
  attribute vec2 aFold;
  uniform mat4 uParts[${LIMBS.length}];
  varying float vKind;
  varying vec3 vHead;
  varying vec3 vBody;
  varying vec3 vWorld;
  varying vec3 vN;
  varying vec2 vFold;
  flat varying int vPart;
  flat varying vec3 vFrom;
  void main() {
    vPart = int(aPart + 0.5);
    vKind = aKind;
    vFold = aFold;
    vBody = position;
    vHead = position - vec3(${CHIN.map((v) => v.toFixed(4)).join(", ")});
    vec4 w = uParts[vPart] * vec4(position, 1.0);
    vWorld = w.xyz;
    vN = mat3(uParts[vPart]) * normal;
    vFrom = transpose(mat3(uParts[vPart])) * vec3(-0.5, 0.5, 0.7);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform float uUp;
  uniform float uShut;
  uniform float uSays;
  flat varying vec3 vFrom;
  varying float vKind;
  varying vec3 vHead;
  varying vec3 vBody;
  varying vec3 vWorld;
  varying vec3 vN;
  varying vec2 vFold;
  flat varying int vPart;
  ${heatTable(KINDS)}
  const vec3 LIT[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][0])).join(", ")});
  const vec3 SHADE[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][1])).join(", ")});
  ${STROKES}
  vec3 line_(vec3 col, float d) { return mix(col, ${INK}, in_(d)); }
  // His face: heavy brows, eyes red to the lid with a pale ring in each, the
  // cheek cut in, a mouth that goes up at one end round what is in it.
  vec3 face(vec3 col, vec2 p, float lit, float open) {
    vec2 m = vec2(abs(p.x), p.y);
    vec3 dark = SHADE[${K.FACE}];
    col = mix(col, dark, in_(oval(m - vec2(0.035, 0.114), vec2(0.027, 0.017))));
    col = mix(col, dark, in_(max(stroke(m, vec2(0.06, 0.082), vec2(0.036, 0.03), 0.009), 0.02 - m.x)));
    col = mix(col, dark, in_(max(max(p.x - 0.008, -p.x - 0.013), max(p.y - 0.078 + 0.35 * m.x, 0.067 - p.y))));
    vec2 q = vec2(m.x - 0.0355, p.y - 0.109) / 1.18;
    q.y -= 0.12 * q.x;
    float lid = 0.0105 * (1.7 * open - 0.85) * (1.0 - 0.7 * pow(q.x / 0.0195, 2.0));
    float d = max(oval(q, vec2(0.0195, 0.0112)), q.y - lid);
    vec3 ball = mix(${ink("#ff4a6c")}, ${ink("#b01e44")}, in_(lid - 0.0045 - q.y));
    vec2 e = q - vec2(-0.0012, 0.0004);
    ball = mix(ball, ${ink("#0a2a34")}, in_(length(e) - 0.0079));
    ball = mix(ball, ${ink("#9ff6ff")}, in_(abs(length(e) - 0.0056) - 0.0013));
    ball = mix(ball, ${ink("#dffcff")}, in_(length(e) - 0.0019));
    col = mix(col, ball, in_(d) * step(0.25, open));
    col = line_(col, max(abs(q.y - lid) - 0.0026, abs(q.x) - 0.0215));
    col = line_(col, min(stroke(m, vec2(0.013, 0.1275), vec2(0.036, 0.137), 0.0036), stroke(m, vec2(0.036, 0.137), vec2(0.061, 0.131), 0.0026)));
    col = line_(col, stroke(m, vec2(0.016, 0.0965), vec2(0.045, 0.094), 0.0008));
    col = line_(col, stroke(m, vec2(0.018, 0.07), vec2(0.033, 0.046), 0.0012));
    col = line_(col, min(stroke(p, vec2(-0.027, 0.0375), vec2(0.004, 0.039), 0.0019), stroke(p, vec2(0.004, 0.039), vec2(0.033, 0.0475), 0.0017)));
    col = mix(col, ${ink("#d8fff2")}, in_(max(stroke(p, vec2(0.006, 0.0415), vec2(0.027, 0.0475), 0.0022), 0.0)));
    // The plates of him: over the brow and down the jaw.
    col = line_(col, min(stroke(m, vec2(0.0, 0.176), vec2(0.022, 0.156), 0.0007), stroke(m, vec2(0.066, 0.076), vec2(0.05, 0.02), 0.0007)));
    return line_(col, max(abs(m.x - 0.0) - 0.0006, 0.15 - p.y));
  }
  // His front: drawn tight over what is under it, and seamed.
  vec3 chest(vec3 col, vec3 b, float lit) {
    vec2 m = vec2(abs(b.x), b.y);
    vec3 dark = mix(SHADE[${K.SKIN_BODY}] * 0.62, SHADE[${K.SKIN_BODY}], lit);
    float cut = max(m.x - 0.0024, b.y - 1.47);
    cut = min(cut, min(stroke(m, vec2(0.01, 1.312), vec2(0.09, 1.3), 0.0034), stroke(m, vec2(0.09, 1.3), vec2(0.158, 1.335), 0.0026)));
    for (int i = 0; i < 3; i++) cut = min(cut, stroke(m, vec2(0.012, 1.244 - float(i) * 0.056), vec2(0.062 - float(i) * 0.004, 1.25 - float(i) * 0.056), 0.0024));
    cut = min(cut, stroke(m, vec2(0.074, 1.28), vec2(0.066, 1.06), 0.0022));
    cut = min(cut, min(stroke(m, vec2(0.09, 1.09), vec2(0.03, 1.02), 0.0026), stroke(m, vec2(0.012, 1.462), vec2(0.12, 1.478), 0.0028)));
    for (int i = 0; i < 3; i++) cut = min(cut, stroke(m, vec2(0.112, 1.252 - float(i) * 0.036), vec2(0.142, 1.268 - float(i) * 0.036), 0.0026));
    col = mix(col, dark, in_(cut));
    // The seams of what is not skin.
    float seam = min(stroke(m, vec2(0.03, 1.44), vec2(0.07, 1.4), 0.0009), stroke(m, vec2(0.07, 1.4), vec2(0.172, 1.41), 0.0009));
    seam = min(seam, min(stroke(m, vec2(0.05, 1.28), vec2(0.112, 1.215), 0.0009), stroke(m, vec2(0.112, 1.215), vec2(0.1, 1.05), 0.0009)));
    return line_(col, seam);
  }
  void main() {
    int k = int(floor(vKind + 0.5));
    vec3 n = normalize(vN);
    float lit = in_(0.4 - dot(n, normalize(vec3(-0.5, 0.5, 0.7))));
    if (k == ${K.FACE} && vHead.z > 0.0 && abs(vHead.x) < 0.06) lit = facelit(vHead.xy, vFrom);
    // The jaw's shade on the neck, the brow's and the hair's on the face.
    if (k == ${K.SKIN_BODY} && vPart == 1 && vBody.y > 1.5) lit *= 1.0 - in_(-0.03 + 0.5 * vHead.x - vHead.y);
    if (k == ${K.FACE}) lit *= 1.0 - in_(fringed(vHead.x, 0.163, 0.02, 21.0) - vHead.y);
    float off = abs(fract(vFold.y) - 0.5);
    lit *= 1.0 - in_(off - vFold.x + 0.012) * smoothstep(0.015, 0.03, vFold.x);
    vec3 shade = SHADE[k];
    vec3 col = mix(shade, LIT[k], lit);
    float px = max(fwidth(vFold.y), 1e-5);
    if (px < 0.3 && vFold.x > 0.05) col = mix(col, mix(shade * 0.55, ${INK}, 0.35), clamp(0.5 - (off - 0.03) / px, 0.0, 1.0));
    float glow = 0.3;
    vec3 bare = col;
    if (k == ${K.FACE} && vHead.z > 0.0) col = mouth(face(col, vHead.xy, lit, 1.0 - uShut), vHead.xy - vec2(-0.005, 0.0395), uSays, 0.0165, bare);
    else if (k == ${K.SKIN_BODY} && vPart == 1 && vBody.z > 0.0) col = chest(col, vBody, lit);
    else if (k == ${K.SKIN_BODY} && vPart > 2) col = line_(col, min(abs(fract(vBody.y * 6.2 + vBody.x * 2.0) - 0.5) / 6.2 - 0.0009, 1.0) + step(0.0, abs(vBody.x) - 0.31) * 0.0);
    else if (k == ${K.HAIR}) {
      col = line_(col, max(abs(fract(atan(vHead.x, vHead.z + 0.03) * 6.0 + vHead.y * 0.8) - 0.5) / 26.0 - 0.0011, vHead.y - 0.2) + (vPart == 2 && vHead.z > 0.075 && vHead.y < 0.03 ? 1.0 : 0.0));
      if (vHead.y < 0.035 && vHead.z > 0.06) col = line_(mix(shade, LIT[k], 0.35 * lit), abs(fract(vHead.x * 95.0) - 0.5) / 95.0 - 0.0008);
    } else if (k == ${K.VISOR} && vPart == 5) {
      vec2 h = vHead.xy;
      col = line_(col, min(abs(h.y - 0.0985 - 0.1 * abs(h.x)) - 0.0011, max(abs(h.x - 0.012) - 0.0011, abs(h.y - 0.118) - 0.03)));
      col = mix(col, ${ink("#d8fff6")}, in_(stroke(h, vec2(0.012, 0.149), vec2(0.056, 0.146), 0.0022)) * lit);
    } else if (k == ${K.LENS}) {
      // The great one is lit while it is down, and looks; dark on his brow.
      bool great = vHead.x < 0.0;
      vec2 c = great ? vHead.xy - vec2(-0.036, 0.118) : vec2(0.0);
      float r = length(c);
      vec3 on_ = great ? mix(${ink("#10b8ff")}, ${ink("#eaffff")}, in_(r - 0.012)) : ${ink("#5fe6ff")};
      if (great) on_ = mix(on_, ${ink("#0a4a86")}, in_(abs(r - 0.021) - 0.0022));
      vec3 off_ = mix(${ink("#08202c")}, ${ink("#7fe8de")}, great ? in_(abs(c.x + c.y * 0.6) - 0.004) : 0.0);
      col = mix(on_, off_, step(0.5, uUp));
      glow = mix(1.0, 0.3, step(0.5, uUp));
    } else if (k == ${K.EMBER}) glow = 1.0;
    if (glow < 0.65) {
      // The neon box on the wall by him: a hard pink edge.
      vec3 v = normalize(uCam - vWorld);
      float d = 0.52 + dot(n, v) - max(dot(n, normalize(vec3(${place(PANEL).map((q) => q.toFixed(3)).join(", ")}) - vWorld)), 0.0) * 1.05;
      col = mix(col, ${ink("#ff2a78")}, in_(d) * (1.0 - smoothstep(0.16, 0.3, fwidth(d))));
    }
    col = cityFog(col, vWorld, glow);
    gl_FragColor = vec4(col, ${HEATED});
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const HULL = /* glsl */ `
  attribute float aPart;
  uniform mat4 uParts[${LIMBS.length}];
  uniform vec2 uScreen;
  void main() {
    mat4 m = uParts[int(aPart + 0.5)];
    gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.0);
    vec3 n = mat3(projectionMatrix) * mat3(viewMatrix) * mat3(m) * normal;
    float px = uScreen.y / 900.0 * mix(1.6, 0.5, smoothstep(10.0, 50.0, gl_Position.w));
    vec2 way = n.xy * uScreen;
    gl_Position.xy += way / max(length(way), 1e-5) * px * 2.0 / uScreen * gl_Position.w;
  }
`;

export const ROUND = 24;
const spell = (t, from, to, ease) => Math.min(1, Math.max(0, (t - from) / ease)) * (1 - Math.min(1, Math.max(0, (t - to + ease) / ease)));
/** How he stands at `clock`: `look` how far round to whoever is near, `up` how
 *  far the visor is (0 down, 1 on his brow). */
export function docAt(clock, look = 0, up = 0) {
  const t = ((clock % ROUND) + ROUND) % ROUND;
  const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
  const works = spell(t, 5, 11, 0.8) * (1 - up);
  return {
    torso: [0.012 * w(6), 0.03 * w(2) + 0.12 * look, 0.02],
    head: [0.05 + 0.12 * works - 0.05 * up + 0.012 * w(6, 0.2), look * 0.85 - 0.35 * works, -0.06 - 0.05 * up],
    right: [-0.05 + 0.05 * w(4) - 0.12 * works * (0.5 + 0.5 * w(48)), 0, 0.02 * w(3)],
    left: [0, 0, 0.012 * w(6, 0.3)],
    visor: [-0.95 * up, 0, 0],
    shut: [3.4, 9.1, 15.8, 21.2].reduce((s, b) => Math.max(s, spell(t, b, b + 0.22, 0.08)), 0),
  };
}

/** Doc, a part at a time. */
export function* docFigure() {
  const m = sheet();
  yield* doc(m);
  yield;
  return m.done();
}

export function createDocFigure(scene, shared, { reduced = false } = {}) {
  const parts = LIMBS.map(() => new THREE.Matrix4());
  const uniforms = { ...shared, uParts: { value: parts }, uUp: { value: 0 }, uShut: { value: 0 }, uSays: { value: 0 }, uScreen: { value: new THREE.Vector2(1440, 900) } };
  const drawn = new THREE.Mesh(standIn(BODIES), new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT }));
  const line = new THREE.Mesh(drawn.geometry, new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    polygonOffset: true,
    polygonOffsetFactor: 1.5,
    polygonOffsetUnits: 4,
    vertexShader: HULL,
    fragmentShader: `void main() {
      gl_FragColor = vec4(${INK}, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  drawn.name = drawn.material.name = "doc";
  line.name = line.material.name = "doc_line";
  line.onBeforeRender = (renderer) => renderer.getDrawingBufferSize(uniforms.uScreen.value);
  for (const mesh of [drawn, line]) {
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    scene.add(mesh);
  }
  const at = place(DOC.at);
  const spot = new THREE.Matrix4().makeRotationY(DOC.faces).setPosition(...at);
  let faces = DOC.faces;
  const turn = new THREE.Matrix4();
  const euler = new THREE.Euler(0, 0, 0, "YXZ");
  const talk = createTalk("doc");
  const mouth = new THREE.Vector3(CHIN[0], CHIN[1] + 0.1, CHIN[2]).applyMatrix4(spot);
  let before = null;
  let look = 0;
  let up = 0;
  const pose = (clock) => {
    const dt = before === null ? 1 : Math.min(Math.max(clock - before, 0), 0.1);
    before = clock;
    const { x, y, z } = shared.uCam.value;
    const [dx, dz] = [x - at[0], z - at[2]];
    const far = Math.hypot(dx, dz);
    // (Whoever is that low, and in there with him, is in the chair.)
    faces = far < 2.4 && dz < 0 && y - at[1] < 1.3 ? Math.atan2(dx, dz) : DOC.faces;
    spot.makeRotationY(faces).setPosition(...at);
    const way = ((((Math.atan2(dx, dz) - faces) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    look += ((far < 14 && Math.abs(way) < 1.7 ? Math.max(-0.9, Math.min(0.9, way)) : 0) - look) * (1 - Math.exp(-dt * 3.2));
    // Somebody has come right up to him: he takes a look with his own eyes.
    const near = far < 4.6 ? 1 : 0;
    up += Math.sign(near - up) * Math.min(Math.abs(near - up), dt * 4.2);
    const turns = docAt(clock, look, up * up * (3 - 2 * up));
    uniforms.uUp.value = up;
    uniforms.uShut.value = turns.shut;
    hears("doc", mouth.x, mouth.y, mouth.z, clock);
    talk.step(clock, mouth.x, mouth.z, faces);
    uniforms.uSays.value = talk.mouth;
    turns.head = talk.head(turns.head, clock);
    turns.torso = talk.torso(turns.torso, clock);
    turns.right = talk.arm(turns.right, clock, 0.14);
    parts[0].copy(spot);
    for (const limb_ of LIMBS.slice(1)) {
      const [a, b, c] = JOINTS[limb_];
      const m = parts[P[limb_]].makeTranslation(a, b, c);
      m.multiply(turn.makeRotationFromEuler(euler.set(...turns[limb_])));
      m.multiply(turn.makeTranslation(-a, -b, -c)).premultiply(parts[limb_ === "torso" ? 0 : limb_ === "visor" ? P.head : P.torso]);
    }
  };
  pose(0);
  const making = docFigure();
  let made = false;
  return {
    meshes: [drawn, line],
    make() {
      if (made) return true;
      const step = making.next();
      if (step.done) arrived(step.value, drawn, line);
      made = Boolean(step.done);
      return made;
    },
    update(seen = true) {
      drawn.visible = line.visible = made && seen;
      if (made && seen && !reduced) pose(shared.uTime.value);
    },
    dispose() {
      for (const mesh of [drawn, line]) {
        scene.remove(mesh);
        mesh.material.dispose();
      }
      drawn.geometry.dispose();
    },
  };
}
