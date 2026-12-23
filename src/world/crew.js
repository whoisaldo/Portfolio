// src/world/crew.js: Maine's crew, outside Jacked and Coke.
//
// Maine, Dorio, Rebecca, Kiwi and Pilar, on the pavement at the avenue's
// corner with their backs to the bar, where everybody driving north goes by.
// Painted and lined as David and Lucy are (heroes.js): two flat values a
// thing, drawn folds, faces laid on in the shader; the sign over them is
// their second light, a hard pink edge. They breathe, look about, and now
// and then at the road. Two draws, and none from too far off to know them.
//
// And Faraday, by himself, on the plaza: the same paint and the same line, two
// draws more, his car and his light with him.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { pot } from "./cel-paint.js";
import { HEATED, heatTable } from "./body-heat.js";
import { STROKES } from "./heroes.js";
import { createTalk, hears } from "./speech.js";
import { CORNER, CROSSING, GANG, PLAZA, STANDS, TURF } from "./crew-places.js";
import { OFFICERS } from "./ncpd-places.js";
import { NCPD_GLSL } from "./ncpd-letters.js";
import { MAELSTROM_FACES } from "./maelstrom-paint.js";
import { maelstromModel } from "./maelstrom-model.js";
import { ALL, HEADS, JOINTS, KINDS, MAELSTROM, PARTS, POLICE, RIDE, TOWER, WHO, crewModel, dModel, faradayModel, pistolModel, policeModel } from "./crew-model.js";

const FAR = 130;
const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
// In the street's light, and out of it.
const PAINT = {
  FACE_M: ["#a8703f", "#4c2a3e"], SKIN_M: ["#a8703f", "#4c2a3e"], FACE_O: ["#f3dcd0", "#8a7fae"], SKIN_O: ["#f3dcd0", "#8a7fae"],
  FACE_R: ["#dff5ee", "#7fa9c4"], SKIN_R: ["#dff5ee", "#7fa9c4"], FACE_K: ["#dfe6f6", "#7d86bd"], FACE_P: ["#ecd2b4", "#8a6c80"], SKIN_P: ["#ecd2b4", "#8a6c80"],
  BLOND: ["#ecd58c", "#94704c"], WHITE_HAIR: ["#f6f1e4", "#9fb4cc"], MINT: ["#b9efd8", "#5fa3a8"], CREAM: ["#f8efcf", "#a88f86"], RUST: ["#b4431f", "#5a1d22"],
  VISOR_M: ["#12101f", "#0a0814"], VISOR_P: ["#5b2a1c", "#2b141a"], MASK: ["#c25aa6", "#7a1440"],
  VEST: ["#4a5046", "#1e2230"], AMBER: ["#ff9b2e", "#a34a1c"], SCARF: ["#d8261f", "#741527"], CHROME: ["#b9c4d2", "#525c7c"], TROUSER: ["#51434b", "#241c2d"], PAD: ["#3b3d4c", "#191b29"], BOOT: ["#39323d", "#17131f"], BUCKLE: ["#e3e6ea", "#8088a2"],
  COAT: ["#5f2a1d", "#2a1320"], QUILT: ["#8c3420", "#421824"], PINK: ["#c4628f", "#6d2f62"], CYAN: ["#7df0ff", "#7df0ff"], GLOVE: ["#b06a48", "#5b3040"],
  ROUGE: ["#cf4526", "#6d1c2b"], MAROON: ["#7c1f33", "#380f26"], LEGGING: ["#6a3d86", "#2f1c4c"], GOLD: ["#f3c62c", "#94651a"], PATTERN: ["#e0602c", "#74271f"], OLIVE: ["#5d6a4c", "#262f34"],
  BLACK: ["#2b2538", "#110e1b"], LIME: ["#c9ff3a", "#7fb52a"], GUN: ["#e0529c", "#7f2563"], CRATE: ["#3f7d74", "#1c3947"],
  FACE_F: ["#f0cdb0", "#3c1430"], SKIN_F: ["#f0cdb0", "#3c1430"], GREY_HAIR: ["#b9b4cc", "#4b3560"], RED_COAT: ["#9c1420", "#2a0716"], LAPEL: ["#5d1238", "#25081f"], SHIRT: ["#ded3ea", "#7c5f98"],
  CAR: ["#33131f", "#12060f"], GLASS: ["#20101f", "#120814"], DOOR: ["#7a1420", "#3c0a18"], TAIL: ["#ff3355", "#ff3355"], TYRE: ["#1b1420", "#0d0a12"], RING: ["#ffd93a", "#ffd93a"], DRUM: ["#3a1a4c", "#1a0c2a"], POOL: ["#ff4fa8", "#ff4fa8"],
  FACE_1: ["#e8c9ad", "#6f5f78"], SKIN_1: ["#e8c9ad", "#6f5f78"], FACE_2: ["#f0d8c6", "#7c7391"], SKIN_2: ["#f0d8c6", "#7c7391"], FACE_3: ["#9a6644", "#3f2c44"], SKIN_3: ["#9a6644", "#3f2c44"],
  HELMET: ["#2f4f59", "#12232f"], ARMOUR: ["#28454f", "#101f2b"], SLEEVE: ["#6f8f9c", "#304858"], SLACKS: ["#a3b1c2", "#4d5b78"], KIT: ["#27313d", "#10151f"], RIFLE: ["#3a4350", "#141a25"], WAND: ["#ff4a3c", "#ff4a3c"],
  FACE_D: ["#ecdcc8", "#a5789a"], SKIN_D: ["#ecdcc8", "#a5789a"], HAIR_D: ["#22344a", "#0f1428"], DENIM: ["#3f6fc4", "#1d2c66"], COLLAR: ["#e6e8ea", "#8a90b0"], SUIT: ["#272838", "#0f0f1a"], SEAM: ["#d0433c", "#7a1f2c"], JAW: ["#1b1a24", "#0a0910"],
  FACE_T: ["#f2b684", "#a5606a"], SKIN_T: ["#f2b684", "#a5606a"], HAIR_T: ["#f7b3c4", "#b95a7c"], PALE_T: ["#fcdbe4", "#d98aa8"], MASK_T: ["#3d3a4c", "#17151f"], PLATE_T: ["#b1add8", "#5f5890"], JACKET_T: ["#2b2936", "#100e17"], SLEEVE_T: ["#85849a", "#44425a"], VIOLET_T: ["#6a4cf0", "#352198"], RED_T: ["#e0323e", "#7a1328"], TAG_T: ["#4a9af0", "#275aa0"],
  LEATHER: ["#2d2731", "#0e0b13"], SKIN_X: ["#c9b2ad", "#5c4358"], SKIN_Y: ["#a7806e", "#47303f"], OPTIC: ["#ff2620", "#ff2620"], CABLE: ["#1d1a24", "#0a0910"], BLADE: ["#dfe5ee", "#77809c"],
};
const vec = (c) => `vec3(${c.map((v) => v.toFixed(5)).join(", ")})`;
const ink = (hex) => vec(pot(hex));
const INK = ink("#0b0d24");

const PLACE = /* glsl */ `
  attribute float aKind;
  attribute float aPart;
  uniform mat4 uParts[${PARTS.length}];
`;
const VERTEX = /* glsl */ `
  ${PLACE}
  attribute vec2 aFold;
  uniform vec3 uHeads[${ALL.length}];
  varying float vKind;
  varying vec3 vHead;
  varying vec3 vBody;
  varying vec3 vWorld;
  varying vec3 vN;
  varying vec2 vFold;
  flat varying int vPart;
  flat varying vec3 vFrom;
  uniform vec3 uKey;
  void main() {
    vPart = int(aPart + 0.5);
    vKind = aKind;
    vFold = aFold;
    vBody = position;
    vHead = position - uHeads[vPart / 5];
    mat4 m = modelMatrix * uParts[vPart];
    vec4 w = m * vec4(position, 1.0);
    vWorld = w.xyz;
    vN = mat3(m) * normal;
    vFrom = transpose(mat3(m)) * uKey;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const FACES = KINDS.filter((k) => k.startsWith("FACE")).map((k) => `k == ${K[k]}`).join(" || ");
// Where each one's mouth is: across, up from the chin, and how far it goes to a side.
const MOUTHS = { maine: [0.004, 0.05, 0.03], dorio: [-0.001, 0.042, 0.0135], rebecca: [0, 0.041, 0.016], pilar: [0.004, 0.038, 0.027], faraday: [0, 0.04, 0.019], d: [0, 0.041, 0.016] };
const FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform vec3 uKey;
  uniform vec3 uSign;
  uniform float uShut[${ALL.length}];
  uniform vec3 uNeon;
  uniform float uGrim; // nobody is smiling now
  uniform vec4 uRoom; // the light of a room they are in, and how much of it
  varying float vKind;
  varying vec3 vHead;
  varying vec3 vBody;
  varying vec3 vWorld;
  varying vec3 vN;
  varying vec2 vFold;
  flat varying int vPart;
  flat varying vec3 vFrom;
  uniform float uSays[${ALL.length}];
  const vec3 MOUTHS[${ALL.length}] = vec3[](${ALL.map((n) => `vec3(${(MOUTHS[n] ?? [0, 0.041, 0.015]).map((v) => v.toFixed(4)).join(", ")})`).join(", ")});
  ${heatTable(KINDS)}
  const vec3 LIT[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][0])).join(", ")});
  const vec3 SHADE[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][1])).join(", ")});
  ${STROKES}
  ${NCPD_GLSL}
  vec3 line_(vec3 col, float d) { return mix(col, ${INK}, in_(d)); }
  // Maine: under the visor, a wide grin, a line down each cheek.
  vec3 maine(vec3 col, vec2 p, float lit) {
    vec2 m = vec2(abs(p.x), p.y);
    if (uGrim > 0.5) {
      col = line_(col, stroke(m, vec2(0.0, 0.047), vec2(0.024, 0.044), 0.0021));
      col = line_(col, stroke(m, vec2(0.024, 0.044), vec2(0.034, 0.036), 0.0017));
      col = line_(col, stroke(m, vec2(0.036, 0.078), vec2(0.05, 0.05), 0.0014));
      return line_(col, stroke(m, vec2(0.012, 0.158), vec2(0.048, 0.17), 0.003));
    }
    float grin = max(oval(p - vec2(0.004, 0.052), vec2(0.046, 0.021)), p.y - 0.054 - 2.2 * p.x * p.x);
    col = line_(col, grin - 0.0035);
    col = mix(col, ${ink("#eef0f4")}, in_(grin));
    col = line_(col, max(abs(p.y - 0.043) - 0.0011, grin));
    col = line_(col, max(abs(fract(p.x * 62.0) - 0.5) / 62.0 - 0.0006, grin));
    col = line_(col, stroke(m, vec2(0.055, 0.075), vec2(0.064, 0.036), 0.0015));
    return line_(col, stroke(m, vec2(0.014, 0.166), vec2(0.048, 0.16), 0.0022));
  }
  // Dorio: level grey-green eyes under the fringe, half a smile, a small
  // broken line on one cheek.
  vec3 dorio(vec3 col, vec2 p, float open) {
    vec2 m = vec2(abs(p.x), p.y);
    col = eye(col, vec2(m.x - 0.035, p.y - 0.108), vec2(0.0185, 0.0104), 0.14, open, 0.0026, ${ink("#7fa7a0")}, ${ink("#f4f6f8")}, ${ink("#b4b3cd")});
    col = line_(col, stroke(m, vec2(0.016, 0.124), vec2(0.056, 0.131), 0.0021));
    col = line_(col, uGrim > 0.5 ? min(stroke(m, vec2(0.0, 0.0425), vec2(0.013, 0.0415), 0.0014), stroke(m, vec2(0.013, 0.0415), vec2(0.02, 0.0375), 0.0011)) : min(stroke(p, vec2(-0.017, 0.043), vec2(0.012, 0.0415), 0.0013), stroke(p, vec2(0.012, 0.0415), vec2(0.022, 0.046), 0.0011)));
    return line_(col, min(stroke(p, vec2(-0.052, 0.088), vec2(-0.058, 0.076), 0.0011), stroke(p, vec2(-0.058, 0.076), vec2(-0.053, 0.068), 0.0011)));
  }
  // Rebecca: eyes half her face, red round green round red; a cat's grin; a
  // plate drawn at each temple.
  vec3 rebecca(vec3 col, vec2 p, float open) {
    vec2 m = vec2(abs(p.x), p.y);
    vec2 q = m - vec2(0.0405, 0.09);
    float d = oval(q, vec2(0.0225, 0.0265 * max(open, 0.06)));
    col = line_(col, d - 0.0024);
    vec3 e = mix(${ink("#e23b34")}, ${ink("#b3e92e")}, in_(oval(q - vec2(0.0, 0.001), vec2(0.0165, 0.018))));
    e = mix(e, ${ink("#3f9a3a")}, in_(oval(q - vec2(0.0, 0.006), vec2(0.0155, 0.0125))));
    e = mix(e, ${ink("#a5264f")}, in_(oval(q - vec2(0.0, 0.002), vec2(0.0085, 0.0095))));
    e = mix(e, ${ink("#ffffff")}, in_(oval(q - vec2(-0.008, 0.011), vec2(0.004, 0.005))));
    col = mix(col, e, in_(d) * step(0.3, open));
    col = line_(col, max(abs(d) - 0.0024, 0.082 + 0.014 * step(open, 0.3) - p.y));
    col = mix(col, ${ink("#5f9fa8")}, in_(stroke(m, vec2(0.024, 0.129), vec2(0.056, 0.134), 0.0014)));
    if (uGrim > 0.5) {
      // All of it red; the brows down; the mouth as wide open as it goes.
      col = mix(col, ${ink("#ff3a30")}, in_(oval(q, vec2(0.0185, 0.021))) * 0.75);
      col = mix(col, ${ink("#7a0c18")}, in_(oval(q, vec2(0.006, 0.0068))));
      col = line_(col, stroke(m, vec2(0.012, 0.112), vec2(0.06, 0.131), 0.0042));
      float yell = oval(p - vec2(0.0, 0.033), vec2(0.0165, 0.0195));
      col = line_(col, yell - 0.0018);
      col = mix(col, ${ink("#8a1c34")}, in_(yell));
      return mix(col, ${ink("#ffffff")}, in_(max(yell, 0.0435 - p.y)));
    }
    float smile = max(oval(p - vec2(0.0, 0.042), vec2(0.021, 0.015)), p.y - 0.043);
    col = line_(col, smile - 0.0016);
    col = mix(col, ${ink("#e0708c")}, in_(smile));
    col = mix(col, ${ink("#ffffff")}, in_(max(max(abs(p.x - 0.011) - 0.0035, 0.036 - p.y), smile)));
    return mix(col, ${ink("#7fb4bd")}, in_(min(stroke(m, vec2(0.071, 0.118), vec2(0.078, 0.096), 0.0009), stroke(m, vec2(0.078, 0.096), vec2(0.07, 0.07), 0.0009))));
  }
  // Kiwi: what the mask leaves: narrow eyes, blue, a point of amber in each.
  vec3 kiwi(vec3 col, vec2 p, float open) {
    vec2 m = vec2(abs(p.x), p.y);
    col = mix(col, SHADE[${K.FACE_K}], step(0.102, p.y));
    col = eye(col, vec2(m.x - 0.034, p.y - 0.106), vec2(0.0195, 0.0098), 0.2, open, 0.0027, ${ink("#ff9a1e")}, ${ink("#5f7fe0")}, ${ink("#3f55b0")});
    return line_(col, stroke(m, vec2(0.01, 0.117), vec2(0.056, 0.13), 0.0018));
  }
  // Pilar: teeth in the beard.
  vec3 pilar(vec3 col, vec2 p) {
    float grin = max(oval(p - vec2(0.0, 0.066), vec2(0.036, 0.016)), 0.05 - p.y);
    return line_(col, grin - 0.003);
  }
  // Faraday: one eye on the left of his face, yellow; three down the right.
  vec3 faraday(vec3 col, vec2 p, float open) {
    vec3 white = ${ink("#efeaf2")};
    if (p.x > 0.0) {
      col = eye(col, vec2(p.x - 0.0345, p.y - 0.107), vec2(0.0178, 0.0086), 0.15, open, 0.0027, ${ink("#ffc21e")}, white, ${ink("#a894b4")});
      col = mix(col, SHADE[${K.FACE_F}], in_(max(max(stroke(p, vec2(0.05, 0.072), vec2(0.066, 0.05), 0.011), 0.03 - p.x), p.y - 0.082)));
    } else {
      for (int i = 0; i < 3; i++) {
        float f = float(i);
        col = eye(col, vec2(-p.x - 0.037 - f * 0.0015, p.y - 0.116 + f * 0.0205), vec2(0.0165 - f * 0.0008, 0.0072), 0.2, open, 0.0024, ${ink("#c9b8dc")}, white, ${ink("#9a83b4")});
      }
    }
    col = line_(col, p.x > 0.0 ? stroke(p, vec2(0.012, 0.1225), vec2(0.056, 0.136), 0.0033) : stroke(vec2(-p.x, p.y), vec2(0.012, 0.131), vec2(0.058, 0.146), 0.003));
    vec2 m = vec2(abs(p.x), p.y);
    col = line_(col, stroke(m, vec2(0.021, 0.071), vec2(0.036, 0.046), 0.0012));
    col = line_(col, min(stroke(p, vec2(-0.026, 0.0385), vec2(0.024, 0.041), 0.0016), min(stroke(p, vec2(0.024, 0.041), vec2(0.03, 0.034), 0.0013), stroke(p, vec2(-0.026, 0.0385), vec2(-0.032, 0.032), 0.0013))));
    // Where the plates of his face meet.
    col = line_(col, min(stroke(p, vec2(0.012, 0.176), vec2(0.03, 0.158), 0.0009), stroke(p, vec2(0.03, 0.158), vec2(0.027, 0.143), 0.0009)));
    return line_(col, min(stroke(p, vec2(-0.066, 0.07), vec2(-0.05, 0.052), 0.0009), stroke(p, vec2(-0.05, 0.052), vec2(-0.054, 0.03), 0.0009)));
  }
  // An officer: level eyes in the peak's shade, a straight mouth. (soft: a
  // finer brow, and lips.)
  vec3 officer(vec3 col, vec2 p, float open, float soft, vec3 dark, vec3 iris) {
    vec2 m = vec2(abs(p.x), p.y);
    col = mix(col, dark, in_(0.127 - 0.12 * m.x - p.y));
    col = mix(col, dark, in_(max(max(p.x - 0.009, -p.x - 0.006), max(p.y - 0.077 + 0.35 * m.x, 0.068 - p.y))));
    col = eye(col, vec2(m.x - 0.034, p.y - 0.105), vec2(0.0172, mix(0.0082, 0.0098, soft)), 0.15, open, 0.0026, iris, ${ink("#eef0f6")}, ${ink("#a9a6bd")});
    col = line_(col, stroke(m, vec2(0.014, 0.121), vec2(0.055, 0.129), mix(0.003, 0.0019, soft)));
    if (soft > 0.5) col = mix(col, ${ink("#a8505c")}, in_(oval(p - vec2(0.0, 0.041), vec2(0.016, 0.0052))));
    col = line_(col, stroke(p, vec2(-0.016, 0.041), vec2(0.017, 0.0415), 0.0012));
    return mix(col, dark, in_(stroke(p, vec2(-0.007, 0.031), vec2(0.007, 0.031), 0.0012)));
  }
  // D: a stain, crimson, over the brow and both eyes and down one cheek to the
  // jaw, its edge torn; green eyes, ringed; the mouth level.
  float stain(vec2 p) {
    float jag = (fract(sin(floor(p.x * 260.0) * 12.9898) * 43758.5453) - 0.5) * 0.007 + (fract(p.x * 74.0) - 0.5) * 0.006;
    float foot = p.x < -0.034 ? mix(0.088, 0.024, clamp((-0.034 - p.x) / 0.034, 0.0, 1.0)) : p.x < 0.012 ? 0.09 : mix(0.083, 0.094, clamp((p.x - 0.03) / 0.03, 0.0, 1.0));
    float bare = max(0.026 - p.x + (p.y - 0.15) * 0.35, 0.137 - p.y);
    return max(foot + jag - p.y, -bare);
  }
  vec3 dee(vec3 col, vec2 p, float lit, float open) {
    col = mix(col, mix(${ink("#7c1f30")}, ${ink("#cf3a50")}, lit), in_(stain(p)));
    vec2 m = vec2(abs(p.x), p.y);
    vec3 under = mix(${ink("#5a1526")}, ${ink("#8e2536")}, lit);
    col = mix(col, under, in_(oval(m - vec2(0.034, 0.1045), vec2(0.0225, 0.0145))));
    vec2 q = vec2(m.x - 0.0345, p.y - 0.1055);
    col = eye(col, q, vec2(0.0186, 0.0078), 0.08, open, 0.003, ${ink("#63e23c")}, ${ink("#eef1f4")}, ${ink("#a9b0c4")});
    vec2 e = q - vec2(-0.0012 , 0.0006 + 0.1 * q.x);
    float ring_ = abs(length(e) - 0.0044) - 0.0006;
    col = mix(col, ${ink("#2b8f2c")}, in_(max(ring_, oval(q, vec2(0.0186, 0.0075)))) * step(0.6, open) * step(q.y, 0.003));
    col = line_(col, stroke(m, vec2(0.013, 0.1195), vec2(0.057, 0.1315), 0.0023));
    col = line_(col, min(stroke(m, vec2(0.018, 0.0945), vec2(0.046, 0.0935), 0.0007), stroke(m, vec2(0.022, 0.0895), vec2(0.041, 0.089), 0.0005)));
    col = line_(col, max(abs(p.x) + abs(p.y - 0.0655) * 1.5 - 0.0085, p.y - 0.0665));
    col = line_(col, stroke(p, vec2(-0.0215, 0.0405), vec2(0.023, 0.0415), 0.0012));
    return line_(col, min(stroke(p, vec2(0.004, 0.034), vec2(0.0055, 0.0315), 0.0006), stroke(p, vec2(0.0095, 0.034), vec2(0.011, 0.032), 0.0006)));
  }
  ${MAELSTROM_FACES}
  float grit(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), f.x), f.y);
  }
  void main() {
    int k = int(floor(vKind + 0.5));
    int who = vPart / 5;
    vec3 n = normalize(vN);
    float sun = uRoom.w > 0.0 ? 0.0 : sunOut(vWorld);
    float lit = in_(0.06 - dot(n, sun > 0.5 ? uSunTo : uKey));
    bool face_ = ${FACES};
    if (face_ && vHead.z > 0.0 && abs(vHead.x) < 0.062 && sun < 0.5) lit = facelit(vHead.xy, vFrom);
    // The jaw's shade on the neck.
    if ((k == ${K.SKIN_M} || k == ${K.SKIN_O} || k == ${K.SKIN_P} || k == ${K.SKIN_R}) && vPart % 5 == 1) lit *= 1.0 - in_(-0.035 + 0.4 * vHead.x - vHead.y) ;
    float off = abs(fract(vFold.y) - 0.5);
    float wide = vFold.x * mix(0.62, 1.38, fract(sin(floor(vFold.y) * 12.9898 + float(vPart) * 4.1) * 43758.5453));
    lit *= 1.0 - in_(off - wide + 0.012) * smoothstep(0.015, 0.03, vFold.x);
    vec3 shade = SHADE[k];
    vec3 light = LIT[k];
    if (sun > 0.0) {
      float dusk = duskOf();
      shade = mix(shade, light * mix(vec3(0.52, 0.46, 0.6), vec3(0.56, 0.4, 0.42), dusk), sun);
      light = mix(light, light * mix(vec3(1.12, 1.08, 0.98), vec3(1.22, 0.86, 0.6), dusk), sun);
    }
    vec3 col = mix(shade, light, lit);
    float thick = 0.03 * smoothstep(0.03, 0.16, wide);
    float px = max(fwidth(vFold.y), 1e-5);
    if (px < 0.3 && vFold.x > 0.03) col = mix(col, mix(shade * 0.55, ${INK}, 0.35), clamp(0.5 - (off - thick) / px, 0.0, 1.0) * min(thick * 2.0 / px, 1.0));
    float open = 1.0 - uShut[who];
    vec3 bare = col;
    if (vHead.z > 0.0) {
      if (k == ${K.FACE_M}) col = maine(col, vHead.xy, lit);
      else if (k == ${K.FACE_O}) col = dorio(col, vHead.xy, open);
      else if (k == ${K.FACE_R}) col = rebecca(col, vHead.xy, open);
      else if (k == ${K.FACE_K}) col = kiwi(col, vHead.xy, open);
      else if (k == ${K.FACE_P}) col = pilar(col, vHead.xy);
      else if (k == ${K.FACE_F}) col = faraday(col, vHead.xy, open);
      else if (k == ${K.FACE_D}) col = dee(col, vHead.xy, lit, open);
      else if (k == ${K.FACE_T}) col = taliaFace(col, vHead.xy, lit, open);
      else if (k == ${K.FACE_1}) col = officer(col, vHead.xy, open, who == ${ALL.indexOf("radio")} ? 1.0 : 0.0, SHADE[k], ${ink("#7f9fb8")});
      else if (k == ${K.FACE_2}) col = officer(col, vHead.xy, open, 1.0, SHADE[k], ${ink("#6f9a6a")});
      else if (k == ${K.FACE_3}) col = officer(col, vHead.xy, open, 0.0, SHADE[k], ${ink("#8a5a38")});
    }
    vec2 h = vHead.xy;
    if (face_ && vHead.z > 0.0 && k != ${K.FACE_K} && k != ${K.FACE_P} && k != ${K.FACE_T}) col = mouth(col, h - MOUTHS[who].xy, uSays[who], MOUTHS[who].z, bare);
    if (k == ${K.VISOR_M} && vHead.z > 0.03) {
      // Two lenses, the light caught in one of them.
      float lens = max(abs(abs(h.x) - 0.045) - 0.035 + 0.25 * abs(h.y - 0.122), abs(h.y - 0.122) - 0.0185);
      col = mix(col, h.x < 0.0 ? ${ink("#ff2f43")} : ${ink("#8c1530")}, in_(lens));
      col = mix(col, ${ink("#ff9aa0")}, in_(max(lens + 0.003, abs(h.x + 0.052 + (h.y - 0.122) * 0.6) - 0.004)));
    } else if (k == ${K.VISOR_P} && vHead.z > 0.0) {
      col = mix(col, ${ink("#ffb01e")}, in_(abs(h.y - 0.136 + 0.12 * abs(h.x)) - 0.0042));
    } else if (k == ${K.RUST} && who == 4 && vPart % 5 == 2 && vHead.z > 0.06) {
      float grin = max(oval(h - vec2(0.004, 0.036), vec2(0.036, 0.017)), h.y - 0.04);
      col = line_(col, grin - 0.003);
      col = mix(col, ${ink("#f2ead8")}, in_(grin));
      col = line_(col, max(abs(h.y - 0.031) - 0.001, grin));
      col = mouth(col, h - MOUTHS[who].xy, uSays[who], MOUTHS[who].z, bare);
    } else if (k == ${K.MASK}) {
      col = h.x < 0.004 ? mix(${ink("#8a2f78")}, ${ink("#d26ab4")}, lit) : mix(${ink("#4a0c2c")}, ${ink("#94143c")}, lit);
      col = line_(col, abs(h.x - 0.004) - 0.0013);
      for (int i = 0; i < 3; i++) col = line_(col, stroke(vec2(abs(h.x - 0.004), h.y), vec2(0.014, 0.03 - float(i) * 0.011), vec2(0.034, 0.034 - float(i) * 0.011), 0.0014));
    } else if (k == ${K.SKIN_M} && vPart % 5 == 1 && vBody.z > 0.0 && vBody.y < 1.66) {
      // His front: the breastbone, the ribs of muscle, three ports a side.
      vec2 b = vec2(abs(vBody.x), vBody.y);
      float cut = min(max(b.x - 0.0022, vBody.y - 1.6), stroke(b, vec2(0.012, 1.475), vec2(0.13, 1.5), 0.0028));
      cut = min(cut, stroke(b, vec2(0.01, 1.405), vec2(0.075, 1.412), 0.0022));
      cut = min(cut, stroke(b, vec2(0.01, 1.345), vec2(0.07, 1.35), 0.0022));
      col = mix(col, SHADE[k] * 0.7, in_(cut));
      for (int i = 0; i < 3; i++) col = line_(col, stroke(b, vec2(0.05, 1.565 - float(i) * 0.024), vec2(0.075, 1.57 - float(i) * 0.024), 0.0038));
    } else if (k == ${K.VEST} && vPart % 5 == 1 && vBody.z > 0.0 && vBody.y < 1.7) {
      vec2 b = vec2(abs(vBody.x), vBody.y);
      col = line_(col, abs(block(b - vec2(0.225, 1.2), vec2(0.04, 0.05), 0.008)) - 0.0016);
      col = line_(col, max(abs(b.y - 1.225) - 0.0016, block(b - vec2(0.225, 1.2), vec2(0.04, 0.05), 0.008)));
      col = mix(col, ${ink("#d8261f")}, in_(abs(length(vBody.xy - vec2(0.245, 1.5)) - 0.026) - 0.006) * step(vBody.x, 0.262));
    } else if (k == ${K.QUILT}) {
      vec2 g = vec2(vBody.y + vBody.z, vBody.y - vBody.z) * 26.0;
      col = mix(col, ${INK}, in_((min(abs(fract(g.x) - 0.5), abs(fract(g.y) - 0.5)) - 0.05) / 26.0) * 0.8);
    } else if (k == ${K.PATTERN}) {
      vec2 g = vec2(vBody.x * 13.0 + 0.5, vBody.y * 13.0);
      vec2 f = fract(g);
      float tri = mod(floor(g.x) + floor(g.y), 2.0) > 0.5 ? f.x - f.y : f.x + f.y - 1.0;
      col = mix(col, mix(${ink("#2a1420")}, ${ink("#3a2430")}, lit), in_(tri / 13.0));
    } else if (k == ${K.LEGGING}) {
      col = mix(col, ${ink("#e58a6a")}, in_(abs(abs(vBody.x) - 0.09) - 0.0022) * step(0.0, vBody.z));
    } else if (k == ${K.CREAM} && vHead.z > 0.05) {
      col = line_(col, max(min(abs(h.x + 0.03 + (h.y - 0.16) * 0.1) - 0.0009, abs(h.x - 0.022) - 0.0009), h.y - 0.165));
    } else if (k == ${K.SKIN_R} && vPart % 5 == 1 && vBody.z > 0.0 && vBody.y > 1.345) {
      // Ink on her neck and chest.
      col = mix(col, ${ink("#d94f86")}, step(abs(vBody.x), 0.05) * step(0.35, fract(vBody.y * 21.0 + abs(vBody.x) * 14.0)));
    } else if (k == ${K.ARMOUR}) {
      // The force's name across the back and on a tab on the chest; the
      // plate's edge.
      if (vBody.z < 0.0) {
        col = mix(col, ${ink("#c9f4ee")}, ncpdInk(vec2(-vBody.x, vBody.y - 1.37) / 0.068));
        col = line_(col, abs(block(vBody.xy - vec2(0.0, 1.27), vec2(0.128, 0.155), 0.03)) - 0.0018);
      } else {
        vec2 b = vBody.xy - vec2(-0.082, 1.375);
        col = mix(col, ${ink("#0f1a24")}, in_(block(b, vec2(0.056, 0.0185), 0.003)));
        col = mix(col, ${ink("#c9f4ee")}, ncpdInk(b / 0.0245));
        col = line_(col, min(abs(vBody.y - 1.21) - 0.0016, max(abs(vBody.x) - 0.0014, 1.21 - vBody.y)));
      }
    } else if (k == ${K.HELMET} && vPart % 5 == 2 && vHead.z > 0.0) {
      // A badge on its brow.
      col = mix(col, ${ink("#ffd45a")}, in_(max(abs(h.x) * 1.5 + abs(h.y - 0.2) - 0.02, -1.0)));
    } else if (k == ${K.SUIT}) {
      // Plates, each edged in ink; a red tick here and there where they meet.
      vec2 b = vec2(abs(vBody.x), vBody.y);
      float cut = min(abs(abs(b.y - 1.16) - 0.05) - 0.0013, min(abs(b.y - 0.96 - b.x * 0.3) - 0.0013, abs(b.y - 0.3 - b.x * 0.5) - 0.0013));
      cut = min(cut, max(b.x - 0.0012, 1.21 - b.y));
      cut = min(cut, stroke(b, vec2(0.0, 1.355), vec2(0.075, 1.4), 0.0013));
      // (And down the legs: the thigh's plate, the knee's, the greave's.)
      float x = b.x - 0.115;
      cut = min(cut, max(min(abs(b.y - 0.87 + x * 1.4) - 0.0013, min(abs(b.y - 0.625 + abs(x) * 0.7) - 0.0013, min(abs(b.y - 0.44 - abs(x) * 0.6) - 0.0013, abs(b.y - 0.165) - 0.0013))), b.y - 0.9));
      cut = min(cut, max(abs(x + 0.004) - 0.0011, max(abs(b.y - 0.3) - 0.11, -0.2)));
      col = line_(col, max(cut, -vBody.z));
      col = mix(col, ${ink("#d0433c")}, in_(max(min(stroke(b, vec2(0.05, 1.2), vec2(0.07, 1.12), 0.0022), min(stroke(b, vec2(0.085, 0.72), vec2(0.082, 0.68), 0.0026), stroke(b, vec2(0.145, 0.37), vec2(0.143, 0.32), 0.0024))), -vBody.z)));
    } else if (k == ${K.DENIM} && vPart % 5 < 2) {
      // Its seams, stitched pale.
      vec2 b = vec2(abs(vBody.x), vBody.y);
      float seam = min(abs(b.y - 1.345) - 0.0013, abs(b.y - 1.02) - 0.0013);
      if (vBody.z < 0.0) seam = min(seam, abs(b.x - 0.085) - 0.0013);
      col = line_(col, seam);
    } else if (k == ${K.HAIR_D} && vPart % 5 == 2) {
      // A pale edge where the light runs down a lock.
      col = mix(col, ${ink("#3a5876")}, step(0.86, fract(atan(vHead.x, vHead.z + 0.02) * 5.5 + vHead.y * 2.0)) * lit * 0.8);
    } else if (k == ${K.MASK_T}) {
      col = vPart % 5 == 2 && vHead.y < 0.1 ? taliaMask(col, vHead, lit) : taliaPlate(col, vBody);
    } else if (k == ${K.CHROME} && who == ${ALL.indexOf("brute")} && vPart % 5 > 2) {
      // His arms: plates down them, a bolt to each, a stripe of warning.
      float y = vBody.y;
      float cut = min(abs(abs(fract(y * 7.4) - 0.5) / 7.4) - 0.0022, max(abs(abs(vBody.x) - 0.57 + (y - 1.3) * 0.08) - 0.0022, 0.0 - vBody.z));
      col = line_(col, cut);
      col = line_(col, max(abs(length(vec2(abs(vBody.x) - 0.52, (fract(y * 7.4) - 0.5) / 7.4 - 0.035)) - 0.011) - 0.003, -vBody.z));
      if (y > 1.1 && y < 1.2) col = mix(col, mix(${ink("#7a1328")}, ${ink("#e0323e")}, lit), step(0.5, fract((vBody.x + vBody.y) * 16.0)));
    } else if (k == ${K.OPTIC}) {
      col = optic(col, vHead, who == ${ALL.indexOf("brute")} && vHead.y > 0.2 || who == ${ALL.indexOf("blades")});
    } else if (k == ${K.CRATE}) {
      col = line_(col, min(abs(abs(vBody.x) - 0.12) - 0.004, abs(abs(vBody.z) - 0.1) - 0.004));
    }
    float glow = k == ${K.CYAN} || k == ${K.TAIL} || k == ${K.WAND} || k == ${K.OPTIC} ? 1.0 : 0.3;
    vec2 c = vec2(vBody.x - ${RIDE.at[0].toFixed(3)}, vBody.y);
    if (k == ${K.CAR} && vBody.z > ${(RIDE.at[1] + 0.7).toFixed(3)} && vBody.y < 1.42 && abs(n.y) < 0.6) {
      // Its side: glass, the door's opening with its red seats, a line of
      // light along the sill, the arches.
      float glass = max(max(c.y - 1.325, 0.99 - c.y), max(-c.x - 1.86 + (c.y - 0.99) * 1.1, c.x - 0.52 + (c.y - 0.99) * 1.7));
      col = mix(col, mix(${ink("#2b1636")}, ${ink("#8e3f86")}, step(abs(fract((c.x - c.y * 0.8) / 0.9) - 0.5), 0.08)), in_(glass));
      float hole = block(c - vec2(0.68, 0.82), vec2(0.62, 0.5), 0.1);
      col = line_(col, abs(hole) - 0.008);
      float seat = min(block(c - vec2(0.42, 0.62), vec2(0.26, 0.12), 0.04), block(c - vec2(0.18, 0.88), vec2(0.07, 0.24), 0.04));
      col = mix(col, ${ink("#240812")}, in_(hole));
      col = mix(col, ${ink("#b5202f")}, in_(max(hole, seat)));
      col = mix(col, ${ink("#ff5a7a")}, in_(max(abs(c.y - 0.34) - 0.012, abs(c.x) - 1.3)));
      col = line_(col, min(length(vec2(c.x + 1.72, c.y - 0.345)), length(vec2(c.x - 1.78, c.y - 0.345))) - 0.42);
      col = mix(col, ${ink("#7b2a44")}, in_(abs(c.y - 0.8 - 0.03 * c.x) - 0.007) * step(0.0, hole));
    } else if (k == ${K.RING}) {
      // The bands: picture run together into gold and white, always moving.
      float a = atan(vBody.x - ${TOWER.at[0].toFixed(3)}, vBody.z - ${TOWER.at[1].toFixed(3)});
      float g = grit(vec2(a * 1.6 + floor(uTime * 4.0) * 0.07, vBody.y * 13.0)) * 0.7 + grit(vec2(a * 4.3 - floor(uTime * 4.0) * 0.05, vBody.y * 31.0)) * 0.3;
      col = mix(${ink("#ffc21c")}, ${ink("#fff6c4")}, step(0.5, g));
      col = mix(col, ${ink("#ff9a2a")}, step(g, 0.3));
      float edge = abs(fract((vBody.y - 0.5) / 1.8) * 1.8 - 0.6);
      col = mix(col, ${ink("#ff5fc0")}, step(0.53, edge));
      glow = 1.0;
    } else if (k == ${K.DOOR}) {
      // Its lining: a slant of shade, a seam round it, a pull.
      col = mix(col, ${ink("#a81c2c")}, in_(c.y - 2.0 + (c.x - 0.6) * 0.9));
      col = line_(col, min(abs(c.y - 1.62) - 0.008, abs(c.x - 0.36 - (c.y - 1.36) * 0.12) - 0.007));
      col = line_(col, block(c - vec2(0.72, 1.5), vec2(0.16, 0.03), 0.02) - 0.008);
      col = mix(col, ${ink("#e9c04a")}, in_(block(c - vec2(0.72, 1.5), vec2(0.16, 0.03), 0.02)));
    } else if (k == ${K.DRUM}) {
      float a = atan(vBody.x - ${TOWER.at[0].toFixed(3)}, vBody.z - ${TOWER.at[1].toFixed(3)});
      col = mix(col, ${ink("#ff9fd6")}, step(0.62, hash12(vec2(floor(a * 7.0), floor(vBody.y * 6.0)))) * step(abs(fract(a * 7.0) - 0.5), 0.3) * step(abs(fract(vBody.y * 6.0) - 0.5), 0.25) * (1.0 - sun));
    } else if (k == ${K.POOL}) {
      vec2 g = vBody.xz - vec2(-0.6, -2.1);
      float d = length(g / vec2(3.9, 3.7)) + (grit(g * 1.6) - 0.5) * 0.3 + (grit(g * 6.0) - 0.5) * 0.1;
      if (d > 0.88 || sun > 0.5) discard;
      vec3 near_ = length(g - vec2(-2.0, -1.4)) < 2.3 + grit(g * 2.0) * 0.5 ? ${ink("#d9962e")} : ${ink("#b02f86")};
      col = mix(near_ * 0.5, near_, step(d, 0.66));
      glow = 0.7;
    }
    if (glow < 0.65) col = mix(col, mix(col * 0.9, vec3(dot(col, vec3(0.35, 0.5, 0.15))), 0.6) * uRoom.rgb, uRoom.w);
    if (sun < 0.5 && glow < 0.65) {
      vec3 v = normalize(uCam - vWorld);
      float d = 0.56 + dot(n, v) - max(dot(n, normalize(uSign - vWorld)), 0.0) * 1.05;
      col = mix(col, uNeon, in_(d) * (1.0 - smoothstep(0.16, 0.3, fwidth(d))));
    }
    col = cityFog(col, vWorld, glow);
    gl_FragColor = vec4(col, ${HEATED});
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const HULL = /* glsl */ `
  ${PLACE}
  uniform vec2 uScreen;
  void main() {
    mat4 m = modelMatrix * uParts[int(aPart + 0.5)];
    vec4 w = m * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewMatrix * w;
    vec3 n = mat3(projectionMatrix) * mat3(viewMatrix) * mat3(m) * normal;
    float px = uScreen.y / 900.0 * mix(1.6, 0.5, smoothstep(12.0, 60.0, gl_Position.w));
    vec2 way = n.xy * uScreen;
    gl_Position.xy += way / max(length(way), 1e-5) * px * 2.0 / uScreen * gl_Position.w;
  }
`;

const smooth = (a, b, v) => {
  const u = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const spell = (t, on, off, ease) => smooth(on, on + ease, t) * (1 - smooth(off - ease, off, t));
export const ROUND = 27; // seconds, the whole of it

/** How they stand at `clock`: each part's turn about its joint, [x, y, z]
 *  radians, and who has their eyes shut. */
export function crewAt(clock) {
  const t = ((clock % ROUND) + ROUND) % ROUND;
  const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
  // Pilar says something, and they look round at him; Rebecca looks last.
  const said = spell(t, 8, 15, 0.8);
  const late = spell(t, 9.2, 14.2, 0.7);
  const nod = spell(t, 17, 20, 0.5);
  const shut = (...at) => at.reduce((s, b) => Math.max(s, spell(t, b, b + 0.2, 0.08)), 0);
  return {
    turns: {
      maine_torso: [0.012 * w(6), 0, 0.02], maine_head: [0.06 + 0.02 * w(5), -0.12 + 0.5 * said, 0], maine_right: [0.02 * w(6, 0.1), 0, 0], maine_left: [0, 0, 0.02 * w(6, 0.3)],
      dorio_torso: [0.012 * w(7, 0.3), 0, -0.03], dorio_head: [-0.02 + 0.09 * nod, 0.1 + 0.55 * said, -0.05], dorio_right: [-0.05 * nod + 0.015 * w(7), 0, 0], dorio_left: [0, 0, 0.015 * w(7, 0.2)],
      rebecca_torso: [0.02 * w(9), 0.05 * w(3), 0.05 * w(4)], rebecca_head: [-0.03 + 0.03 * w(9, 0.2), -0.1 + 0.6 * late, 0.1 * w(4, 0.1)], rebecca_right: [0.03 * w(9), 0, 0], rebecca_left: [0.03 * w(9, 0.4), 0, 0],
      kiwi_torso: [-0.05 + 0.01 * w(5, 0.6), 0, 0], kiwi_head: [0.08, -0.2 + 0.45 * late, 0.03], kiwi_right: [0, 0, 0], kiwi_left: [0, 0, 0],
      pilar_torso: [0.02 + 0.03 * said * w(24), 0, 0.04], pilar_head: [-0.06 - 0.06 * said + 0.05 * said * w(30), -0.1 - 0.35 * said, 0.06 * w(6)], pilar_right: [-0.12 * said + 0.07 * said * w(26), 0, 0], pilar_left: [0, 0, 0.02 * w(6)],
    },
    shut: [0, shut(3.4, 12.1, 21.3), shut(5.2, 16.4, 24.8), shut(2.2, 10.6, 19.7), 0, 0],
  };
}

/** How Faraday stands at `clock`: hardly at all moved; he looks up the street,
 *  and then at whoever is there. */
export function faradayAt(clock) {
  const t = ((clock % ROUND) + ROUND) % ROUND;
  const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
  const away = spell(t, 6, 13, 1.4);
  const shut = [4.1, 14.6, 15.1, 22.8].reduce((s, b) => Math.max(s, spell(t, b, b + 0.2, 0.08)), 0);
  return {
    turns: { faraday_torso: [0.008 * w(5), 0.02 * w(2), 0], faraday_head: [0.05 + 0.01 * w(5, 0.2), -0.06 - 0.62 * away, 0.02], faraday_right: [0.012 * w(5, 0.1), 0, 0], faraday_left: [0, 0, 0.008 * w(5)] },
    shut: [0, 0, 0, 0, 0, shut],
  };
}

/** How D stands at `clock`, `look` how far the head is turned to whoever is
 *  near, radians: still; the weight goes over, the fingers shut and open. */
export function dAt(clock, look = 0) {
  const t = ((clock % ROUND) + ROUND) % ROUND;
  const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
  const down = spell(t, 15, 20, 1.1);
  const shut = [2.8, 9.7, 16.2, 23.4].reduce((s, b) => Math.max(s, spell(t, b, b + 0.2, 0.08)), 0);
  return {
    turns: { d_torso: [0.012 * w(6), 0.02 * w(2), 0.012], d_head: [0.03 + 0.12 * down + 0.01 * w(6, 0.2), look, -0.03], d_right: [0.016 * w(6, 0.1), 0, 0.012 * w(3)], d_left: [0.02 * w(3, 0.4), 0, 0.012 * w(6)] },
    shut: ALL.map((n) => (n === "d" ? shut : 0)),
  };
}

/** How Maelstrom stand at `clock`: Talia with her weight on one leg, looking
 *  about and then at whoever is near (`look`, radians); the lenses that never
 *  quite keep still; the big one breathing; the blades flexing. */
export function maelstromAt(clock, look = 0) {
  const t = ((clock % ROUND) + ROUND) % ROUND;
  const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
  const jerk = (n, off) => Math.sin(Math.floor((t / ROUND) * n * 27 + off) * 12.9898) * 0.5;
  const tap = spell(t, 7, 12, 0.6);
  const test = spell(t, 16, 21, 0.7);
  const shut = [3.7, 8.9, 14.4, 22.1].reduce((s, b) => Math.max(s, spell(t, b, b + 0.2, 0.08)), 0);
  return {
    turns: {
      talia_torso: [0.012 * w(6), 0.03 * w(2), -0.035], talia_head: [0.02 + 0.012 * w(6, 0.2), look, 0.05], talia_right: [0.02 * w(6, 0.1) - 0.1 * tap * (0.5 + 0.5 * w(40)), 0, 0], talia_left: [0, 0, 0.01 * w(6)],
      optics_torso: [0.012 * w(5, 0.3), 0, 0], optics_head: [0.05, -0.1 + 0.22 * jerk(1, 0), 0.12 * jerk(0.6, 3)], optics_right: [0.02 * w(5, 0.4), 0, 0], optics_left: [0, 0, 0.015 * w(5)],
      brute_torso: [0.022 * w(5, 0.6), 0, 0], brute_head: [0.06, 0.16 * w(2), 0], brute_right: [0.02 * w(5, 0.7) - 0.2 * test, 0, 0], brute_left: [0.02 * w(5, 0.7) - 0.2 * test, 0, 0],
      blades_torso: [0.07 + 0.03 * w(8), 0.1 * w(3), 0], blades_head: [-0.04, 0.3 * jerk(1.4, 1), 0.2 * jerk(0.9, 5)], blades_right: [-0.1 + 0.1 * w(8, 0.2), 0, -0.06 * w(4)], blades_left: [-0.06 + 0.1 * w(8, 0.5), 0, 0.06 * w(4)],
    },
    shut: ALL.map((n) => (n === "talia" ? shut : 0)),
  };
}

/** How the police stand at `clock`. `looks` is how far each has turned
 *  their head to whoever is near, radians. */
export function policeAt(clock, looks = {}) {
  const t = ((clock % ROUND) + ROUND) % ROUND;
  const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
  const shut = [3.1, 9.4, 15.2, 20.7, 25.6];
  const said = spell(t, 4, 11, 0.7);
  const back = spell(t, 14, 21, 0.7);
  const wave = 0.5 + 0.5 * w(18);
  const look = (n) => looks[n] ?? 0;
  const turns = {
    waver_torso: [0.01 * w(6), 0.05 * w(3), 0], waver_head: [0.04, 0.12 * w(3, 0.2) + look("waver"), 0], waver_right: [-0.05 - 0.2 * wave, 0, 0.34 - 0.62 * wave], waver_left: [0.03 * w(9), 0, 0],
    rifle_torso: [0.012 * w(5, 0.4), 0.07 * w(2), 0], rifle_head: [0.03, 0.3 * w(2, 0.15) + look("rifle"), 0], rifle_right: [0, 0, 0], rifle_left: [0, 0, 0],
    talker_torso: [0.012 * w(6, 0.2), 0, 0.02], talker_head: [0.02 + 0.05 * said * w(16), 0.1 + look("talker"), 0.03], talker_right: [0, 0, 0], talker_left: [-0.16 * said - 0.12 * said * w(16), 0.1 * said * w(8), 0],
    radio_torso: [0.012 * w(7, 0.6), 0, -0.03], radio_head: [0.05 + 0.05 * back * w(14), -0.08 + look("radio"), 0.09], radio_right: [0, 0, 0], radio_left: [0, 0, 0],
    watcher_torso: [0.012 * w(5, 0.8), 0.03 * w(2, 0.5), 0], watcher_head: [0.02, 0.35 * w(2, 0.4) + look("watcher"), 0], watcher_right: [0, 0, 0], watcher_left: [0, 0, 0],
  };
  return { turns, shut: ALL.map((n) => (POLICE.includes(n) ? spell(t, shut[POLICE.indexOf(n)], shut[POLICE.indexOf(n)] + 0.2, 0.08) : 0)) };
}

function figures(scene, shared, { name, who, geometry, spot, stands, poseOf, key, sign, neon, room = [1, 1, 1, 0], reduced }) {
  const parts = PARTS.map(() => new THREE.Matrix4());
  const uniforms = {
    ...shared,
    uParts: { value: parts },
    uHeads: { value: ALL.map((n) => new THREE.Vector3(...HEADS[n])) },
    uShut: { value: new Array(ALL.length).fill(0) },
    uSays: { value: new Array(ALL.length).fill(0) },
    uKey: { value: new THREE.Vector3(...key).normalize() },
    uSign: { value: new THREE.Vector3(...sign) },
    uNeon: { value: new THREE.Vector3(...pot(neon)) },
    uGrim: { value: 0 },
    uRoom: { value: new THREE.Vector4(...room) },
    uScreen: { value: new THREE.Vector2(1440, 900) },
  };
  const drawn = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT }));
  const line = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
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
  drawn.name = drawn.material.name = name;
  line.name = line.material.name = `${name}_line`;
  line.onBeforeRender = (renderer) => renderer.getDrawingBufferSize(uniforms.uScreen.value);
  const group = new THREE.Group();
  group.name = `${name}_spot`;
  group.position.set(...spot.at);
  group.rotation.y = spot.faces;
  group.add(drawn, line);
  scene.add(group);
  group.updateMatrixWorld(true);
  const places = Object.fromEntries(who.map((n) => {
    const [along, out, turned, up = 0] = stands[n];
    return [n, new THREE.Matrix4().makeRotationY(turned).setPosition(along, up, out)];
  }));
  const turn = new THREE.Matrix4();
  const euler = new THREE.Euler(0, 0, 0, "YXZ");
  const part = Object.fromEntries(PARTS.map((p, i) => [p, parts[i]]));
  let gone = []; // who is not here now
  const talks = Object.fromEntries(who.map((n) => [n, createTalk(n)]));
  const face = new THREE.Vector3();
  const pose = (clock) => {
    const { turns, shut } = poseOf(clock);
    // (Nobody's thumb is up either; and what Rebecca holds is pointed at him.)
    if (uniforms.uGrim.value && poseOf === crewAt) Object.assign(turns, { dorio_right: [1.05, 0, 0], maine_head: [0.02, -0.1, 0], dorio_head: [0.1, 0.1, 0], kiwi_head: [0.05, 0, 0], rebecca_head: [-0.12, 0, 0], rebecca_right: [1.15, 0, 0] });
    for (const n of who) {
      if (gone.includes(n)) {
        for (const limb of ["still", "torso", "head", "right", "left"]) part[`${n}_${limb}`].makeScale(0, 0, 0);
        continue;
      }
      part[`${n}_still`].copy(places[n]);
      const talk = talks[n];
      const [hx, hy, hz] = HEADS[n];
      face.set(hx, hy + 0.1, hz).applyMatrix4(places[n]).applyMatrix4(group.matrixWorld);
      hears(n, face.x, face.y, face.z, clock);
      talk.step(clock, face.x, face.z, spot.faces + stands[n][2]);
      uniforms.uSays.value[ALL.indexOf(n)] = talk.mouth;
      turns[`${n}_head`] = talk.head(turns[`${n}_head`], clock);
      turns[`${n}_torso`] = talk.torso(turns[`${n}_torso`], clock);
      turns[`${n}_right`] = talk.arm(turns[`${n}_right`], clock, 0.12);
      for (const limb of ["torso", "head", "right", "left"]) {
        const [x, y, z] = JOINTS[n][limb];
        const m = part[`${n}_${limb}`].makeTranslation(x, y, z);
        m.multiply(turn.makeRotationFromEuler(euler.set(...turns[`${n}_${limb}`])));
        m.multiply(turn.makeTranslation(-x, -y, -z)).premultiply(part[`${n}_${limb === "torso" ? "still" : "torso"}`]);
      }
    }
    uniforms.uShut.value = shut;
  };
  pose(0);
  group.traverse((o) => { o.frustumCulled = false; });
  return {
    group,
    uniforms,
    /** Something has happened to one of them (inside/yard.js). */
    grim(is) {
      uniforms.uGrim.value = is ? 1 : 0;
    },
    /** Without these of them (the story: some of them do not come back). */
    without(names) {
      if (names.join() === gone.join()) return;
      gone = names;
      if (reduced) pose(0);
    },
    update(here = true) {
      group.visible = here && shared.uCam.value.distanceTo(group.position) < FAR;
      if (group.visible && !reduced) pose(shared.uTime.value);
    },
    dispose() {
      scene.remove(group);
      geometry.dispose();
      drawn.material.dispose();
      line.material.dispose();
    },
  };
}

export const createCrew = (scene, shared, { reduced = false } = {}) => figures(scene, shared, {
  name: "crew", who: WHO, geometry: crewModel(), spot: CORNER, stands: STANDS, poseOf: crewAt, reduced,
  key: [0.36, 0.46, 0.8], sign: [-14.2, 3.4, -189.4], neon: "#ff3f9a",
});

/** Some of the crew, somewhere else: `who`, at a `spot`, by its own light. */
export const createSome = (scene, shared, { name, who, spot, stands, key, sign, neon, room, poseOf = crewAt, thumb = true, reduced = false }) => figures(scene, shared, {
  name, who, geometry: crewModel(who, { thumb }), spot, stands, poseOf, key, sign, neon, room, reduced,
});

/** Rebecca's pistol, where she is not. */
export const createPistol = (scene, shared, { name, spot, key, sign, neon, room }) => figures(scene, shared, {
  name, who: ["rebecca"], geometry: pistolModel(), spot, stands: { rebecca: [0, 0, 0] }, poseOf: () => crewAt(0), key, sign, neon, room, reduced: true,
});

/** Faraday, without his car, in a room (`turns` over his own bearing). */
export const createFaradayIn = (scene, shared, { name, spot, key, sign, neon, room, poseOf = faradayAt, reduced = false }) => figures(scene, shared, {
  name, who: ["faraday"], geometry: faradayModel({ alone: true }), spot, stands: { faraday: [0, 0, 0] }, poseOf, key, sign, neon, room, reduced,
});

/** Faraday, at the plaza's edge by his car, lit pink on one side by the ringed
 *  tower and gold on the other. */
export const createFaraday = (scene, shared, { reduced = false } = {}) => figures(scene, shared, {
  name: "faraday", who: ["faraday"], geometry: faradayModel(), spot: PLAZA, stands: { faraday: [0, 0, 0] }, poseOf: faradayAt, reduced,
  key: [0.86, 0.3, 0.42], sign: [PLAZA.at[0] - 3.4, 2.6, PLAZA.at[2] - 1.6], neon: "#ff3fae",
});

/** The police at their post, who look round at whoever comes near them. Their
 *  edge is lit by the cars' bars, red or blue as those are (`neon`). */
export function createOfficers(scene, shared, { reduced = false } = {}) {
  const [x0, z0] = [12, -491];
  const looks = {};
  const [red, blue] = ["#ff3448", "#4f8dff"].map((hex) => new THREE.Vector3(...pot(hex)));
  let before = null;
  const poseOf = (clock) => {
    const dt = before === null ? 1 : Math.min(Math.max(clock - before, 0), 0.1);
    before = clock;
    const eye = shared.uCam.value;
    for (const n of POLICE) {
      const [x, , z, yaw] = OFFICERS[n];
      const [dx, dz] = [eye.x - x, eye.z - z];
      const turn = ((((Math.atan2(dx, dz) - yaw) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const want = Math.hypot(dx, dz) < 13 && Math.abs(turn) < 1.75 ? Math.max(-1.05, Math.min(1.05, turn)) : 0;
      looks[n] = (looks[n] ?? 0) + (want - (looks[n] ?? 0)) * (1 - Math.exp(-dt * 4.5));
    }
    return policeAt(clock, looks);
  };
  const made = figures(scene, shared, {
    name: "ncpd_officers", who: POLICE, geometry: policeModel(), spot: { at: [x0, 0, z0], faces: 0 }, reduced, poseOf,
    stands: Object.fromEntries(POLICE.map((n) => [n, [OFFICERS[n][0] - x0, OFFICERS[n][2] - z0, OFFICERS[n][3], OFFICERS[n][1]]])),
    key: [-0.5, 0.62, 0.5], sign: [12.4, 2.2, -492.4], neon: "#ff3448",
  });
  return { ...made, neon: (isRed) => made.uniforms.uNeon.value.copy(isRed ? red : blue) };
}

/** D at the crossing, who looks round at whoever comes near; the petrol station's
 *  tall orange sign is the second light. */
export function createD(scene, shared, { reduced = false } = {}) {
  const [x, , z] = CROSSING.at;
  let before = null;
  let look = 0;
  return figures(scene, shared, {
    name: "d", who: ["d"], geometry: dModel(), spot: CROSSING, stands: { d: [0, 0, 0] }, reduced,
    poseOf: (clock) => {
      const dt = before === null ? 1 : Math.min(Math.max(clock - before, 0), 0.1);
      before = clock;
      const eye = shared.uCam.value;
      const [dx, dz] = [eye.x - x, eye.z - z];
      const turn = ((((Math.atan2(dx, dz) - CROSSING.faces) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const want = Math.hypot(dx, dz) < 15 && Math.abs(turn) < 1.7 ? Math.max(-0.95, Math.min(0.95, turn)) : 0;
      look += (want - look) * (1 - Math.exp(-dt * 3.2));
      return dAt(clock, look);
    },
    key: [0.4, 0.5, 0.78], sign: [x - 2.6, 3.4, z + 1.4], neon: "#ff8a2e",
  });
}

/** Maelstrom, before the Totentanz, its red sign their second light. */
export function createGang(scene, shared, { reduced = false } = {}) {
  const [along, out, yaw] = GANG.talia;
  const [x, z] = [TURF.at[0] + along, TURF.at[2] + out];
  let before = null;
  let look = 0;
  return figures(scene, shared, {
    name: "maelstrom", who: MAELSTROM, geometry: maelstromModel(), spot: TURF, stands: GANG, reduced,
    poseOf: (clock) => {
      const dt = before === null ? 1 : Math.min(Math.max(clock - before, 0), 0.1);
      before = clock;
      const eye = shared.uCam.value;
      const [dx, dz] = [eye.x - x, eye.z - z];
      const turn = ((((Math.atan2(dx, dz) - TURF.faces - yaw) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const want = Math.hypot(dx, dz) < 16 && Math.abs(turn) < 1.7 ? Math.max(-0.95, Math.min(0.95, turn)) : 0.4 * Math.sin(clock * 0.31);
      look += (want - look) * (1 - Math.exp(-dt * 3.4));
      return maelstromAt(clock, look);
    },
    key: [-0.34, 0.5, 0.8], sign: [TURF.at[0], 5.4, TURF.at[2] - 1.4], neon: "#ff2420",
  });
}
