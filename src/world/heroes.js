// src/world/heroes.js: David and Lucy on the roof over the avenue.
//
// They sit side by side on the parapet, legs over, their faces to
// the moon that hangs east of the city. He nurses a can, the wind has her
// hair and the straps of her jacket; now and then she looks round at him,
// and he back.
//
// Painted as the crowd is (crowd-cel.js): each thing one colour in the
// moon's light and one out of it, a hard edge between the two, and a dark
// line round every piece (the same mesh once more, inside out and a line's
// width larger). Cloth creases in tapered folds, each a hard shape of shade
// with a line down it (heroes-model.js says where). The neon behind them is
// the second light, a broad hard edge: green on him, magenta on her. What is
// drawn on them, the faces, the plates at his temples, the jacket's pockets
// and piping, are shapes laid on in the shader, so they stay flat and sharp.
//
// By day and at dusk the sun takes the moon's place and the neon is out.
//
// Two draws, and none from further off than anyone could make them out.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { pot, shadowOf } from "./cel-paint.js";
import { HEATED, heatTable } from "./body-heat.js";
import { MOONS } from "./painted-sky.js";
import { createTalk, hears } from "./speech.js";
import { HEAD, JOINTS, K, KINDS, LIFT, P, PART_COUNT, SEAT, SETTING, heroesModel } from "./heroes-model.js";

/** The parapet's top, as the kit draws it: a metre over the roof, its face
 *  to the avenue at x -14. */
export const PERCH = [-14.27, 24, -63];
// Where they may be: that, facing the moon that hangs east of the city; and
// on the page also the top of the lift house on the garage's roof (8 metres
// up), before the moon its last section looks at. They are at whichever is
// nearer the camera, so there are never two of either. (`not`: from right
// behind and below, the loose straps of her jacket are only two dark marks.)
const AVENUE = { at: PERCH, faces: Math.PI / 2, moon: [Math.cos(MOONS.east.azimuth), Math.tan(MOONS.east.elevation), Math.sin(MOONS.east.azimuth)], has: ["ledge", "terrace"] };
const GARAGE = { at: [457.06, 8 + LIFT, -201.86], faces: 0.64, moon: [0.4319, 0.45, 0.921], has: ["ledge", "house"], not: ["strap"] };
const FAR = 150;

// In the moon's light, and out of it. It turns skin and hair blue.
const PAINT = {
  SKIN_D: ["#d39c84", "#5e3c50"], FACE_D: ["#d39c84", "#5e3c50"], EAR_D: ["#d39c84", "#5e3c50"], HAIR_D: ["#33262f", "#150f1c"],
  SKIN_L: ["#ece1ee", "#8c93d2"], FACE_L: ["#ece1ee", "#8c93d2"], HAIR_L: ["#dedef8", "#9189d2"],
  YELLOW: ["#f4e30d", "#94640f"], BAND: ["#dfe9ea", "#7c8a9c"], PANEL: ["#67898e", "#30425a"], TROUSER: ["#46304a", "#1f142a"], SHIRT: ["#2b2637", "#131020"], BOOT: ["#453d50", "#1a1522"],
  WHITE: ["#efedf8", "#9391c8"], HOOD: ["#2f2a44", "#151125"], TOP: ["#383350", "#181428"], LEG: ["#554d70", "#262040"], BAND_L: ["#1f1b2e", "#0f0c18"], RED: ["#e2393c", "#7c1730"],
  WALL: ["#34405a"], STEEL: ["#6c7890"], CAN: ["#c8d3dc", "#5f6c88"], FLASK: ["#b8433c"], BULB: ["#ffd48a", "#ffd48a"], WIRE: ["#1a1d2c"],
};
const vec = (c) => `vec3(${c.map((v) => v.toFixed(5)).join(", ")})`;
const ink = (hex) => vec(pot(hex));
const INK = ink("#0b0d24");

const PLACE = /* glsl */ `
  attribute float aKind;
  attribute float aPart;
  uniform mat4 uParts[${PART_COUNT}];
  uniform float uClock;
  uniform float uWind;
  // The straps run with the wind, more the further out they are, and her
  // hair swings from the jaw down.
  vec3 blown(vec3 p) {
    if (int(aKind + 0.5) == ${K.HAIR_L}) {
      float low = max(${(HEAD.L[0] + 0.07).toFixed(3)} - p.y, 0.0);
      return p + vec3(sin(uClock * 2.1 + p.z * 9.0), 0.0, 0.7 * sin(uClock * 1.7 + p.x * 11.0) - 0.4) * low * 0.13 * uWind;
    }
    if (int(aPart + 0.5) != ${P.strap}) return p;
    float out_ = max(-p.z - 0.12, 0.0);
    float t = uClock * 5.2 - out_ * 9.0;
    return p + vec3(0.09 * sin(t), 0.075 * sin(t * 0.83 + 1.3) + 0.03, 0.0) * out_ * 1.5 * uWind;
  }
`;

const VERTEX = /* glsl */ `
  ${PLACE}
  varying float vKind;
  varying vec3 vHead;
  varying vec3 vWorld;
  varying vec3 vN;
  varying float vHer;
  varying vec2 vFold;
  varying vec3 vBody;
  flat varying int vPart;
  flat varying vec3 vFrom;
  uniform vec3 uMoonAt;
  attribute vec2 aFold;
  void main() {
    vHer = step(0.0, position.x);
    vFold = aFold;
    vPart = int(aPart + 0.5);
    vBody = position - vec3(position.x < 0.0 ? ${SEAT.D.toFixed(4)} : ${SEAT.L.toFixed(4)}, 0.0, 0.0);
    vKind = aKind;
    vHead = position - (int(aPart + 0.5) == ${P.headD} ? vec3(${[SEAT.D, ...HEAD.D].map((v) => v.toFixed(4)).join(", ")}) : vec3(${[SEAT.L, ...HEAD.L].map((v) => v.toFixed(4)).join(", ")}));
    mat4 m = modelMatrix * uParts[int(aPart + 0.5)];
    vec4 w = m * vec4(blown(position), 1.0);
    vWorld = w.xyz;
    vN = mat3(m) * normal;
    vFrom = transpose(mat3(m)) * uMoonAt;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

/** How a face is drawn on a head in the shader: hard edges, ovals, strokes
 *  and an eye. (crew.js draws with them too.) */
export const STROKES = /* glsl */ `
  float in_(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }
  float oval(vec2 p, vec2 r) { return (length(p / r) - 1.0) * min(r.x, r.y); }
  float stroke(vec2 p, vec2 a, vec2 b, float w) {
    vec2 d = b - a;
    return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)) - w;
  }
  float block(vec2 p, vec2 r, float c) {
    vec2 q = abs(p) - r + c;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - c;
  }
  // An eye: its white with the lid's shade across the top, a small iris, a
  // glint, and the lid's line, heavy and drawn out past the corner.
  // open: 1, or 0 shut. up: how far its outer corner lifts.
  vec3 eye(vec3 col, vec2 p, vec2 r, float up, float open, float heavy, vec3 iris, vec3 white, vec3 dim) {
    p.y -= up * p.x;
    float lid = r.y * (1.7 * open - 0.85) * (1.0 - 0.7 * pow(p.x / r.x, 2.0)) + 0.0012 * open;
    float d = max(oval(p, r), p.y - lid);
    vec3 ball = mix(white, dim, in_(lid - 0.0042 - p.y));
    vec2 q = p - vec2(-0.0012, 0.0006);
    ball = mix(ball, ${INK}, in_(oval(q, vec2(r.y * 0.72, r.y * 1.02))));
    ball = mix(ball, iris, in_(oval(q, vec2(r.y * 0.72, r.y * 1.02) - 0.0013)));
    ball = mix(ball, ${INK}, in_(oval(q, vec2(r.y * 0.3, r.y * 0.46))));
    ball = mix(ball, ${ink("#ffffff")}, in_(oval(q - vec2(0.0026, 0.0036), vec2(0.0021, 0.0025))));
    col = mix(col, ball, in_(d) * step(0.25, open));
    float along = p.x / r.x;
    float line = max(abs(p.y - lid) - heavy * (0.62 + 0.38 * along), abs(along - 0.06) * r.x - r.x * 1.12);
    // The lower lid only at its outer half.
    float under = max(abs(oval(p, r)) - 0.0007, max(0.1 * r.x - p.x, p.y + r.y * 0.25));
    return mix(col, ${INK}, in_(min(line, under + 1.0 - step(0.25, open))));
  }
  // The light on a face: one hard edge down it, in under the brow, round the
  // nose and under the lip, and a little of it over on the dark cheek. k is
  // where it comes from as the head has it. 1 lit, 0 not.
  float facelit(vec2 p, vec3 k) {
    float s = k.x < 0.0 ? -1.0 : 1.0;
    float at = 0.078 * sin(atan(abs(k.x), k.z) - 1.28);
    vec2 q = vec2(p.x * s, p.y);
    float e = q.y > 0.133 ? mix(-0.004, -0.014, clamp((q.y - 0.133) / 0.06, 0.0, 1.0))
      : q.y > 0.112 ? mix(0.011, -0.004, (q.y - 0.112) / 0.021)
      : q.y > 0.094 ? mix(0.0035, 0.011, (q.y - 0.094) / 0.018)
      : q.y > 0.0715 ? mix(-0.006, 0.0035, (q.y - 0.0715) / 0.0225)
      : q.y > 0.0585 ? mix(0.003, 0.0125, (q.y - 0.0585) / 0.013)
      : q.y > 0.036 ? mix(-0.002, 0.003, (q.y - 0.036) / 0.0225)
      : q.y > 0.0275 ? 0.0075 : -0.003;
    float is = in_(at + e * (1.0 - smoothstep(0.018, 0.05, abs(at))) - q.x);
    // (The cheek: a corner of light, point down.)
    vec2 c = q - vec2(at - 0.0315, 0.0745);
    float cheek = max(abs(c.x + 0.12 * c.y) - 0.013 - 0.5 * c.y, max(c.y - 0.0125, -c.y - 0.024));
    return max(is, in_(cheek) * step(abs(at), 0.03));
  }
  // A mouth that is saying something, over the one that is drawn shut: 1
  // open, 2 wide; r how far to each side it goes; bare the skin there.
  vec3 mouth(vec3 col, vec2 p, float says, float r, vec3 bare) {
    if (says < 0.5) return col;
    vec2 w = says > 1.5 ? vec2(r * 0.9, r * 0.8) : vec2(r, r * 0.38);
    col = mix(col, bare, in_(oval(p, vec2(r * 1.75, r * 0.42))));
    p.y += w.y * 0.45;
    // (Flat along the top, and round below.)
    float d = max(oval(p, w), p.y - w.y * 0.62);
    col = mix(col, ${INK}, in_(d - 0.0015));
    vec3 in_side = mix(${ink("#4a0f24")}, ${ink("#c2415a")}, in_(oval(p + vec2(0.0, w.y * 0.95), w * vec2(0.7, 0.62))) * step(1.5, says));
    col = mix(col, in_side, in_(d));
    return mix(col, ${ink("#f3f2f8")}, in_(max(d + 0.0004, w.y * (says > 1.5 ? 0.22 : -0.05) - p.y)));
  }
  // What the hair and the jaw keep the light off, in hard shapes.
  float fringed(float x, float at, float deep, float n) { return at - deep * abs(fract(x * n) - 0.5) * 2.0; }
`;

/** Lucy's face and her hair, for whoever draws her: `K` has FACE_L and HAIR_L,
 *  `open` is the GLSL of how open her eyes are. (inside/lucy.js too.) */
export const LUCY = (K, open) => /* glsl */ `
  vec3 lucyFace(vec3 col, vec2 p, inout float lit) {
    vec2 m = vec2(abs(p.x), p.y);
    vec3 dark = SHADE[${K.FACE_L}];
    float shade = fringed(p.x + 0.004, 0.113, 0.013, 26.0) - p.y;
    shade = min(shade, max(max(p.x - 0.0062, -p.x - 0.0045), max(p.y - 0.0672 + 0.35 * abs(p.x), 0.0612 - p.y)));
    lit *= 1.0 - in_(shade);
    col = mix(col, dark, in_(shade));
    // Red all round the eye, broad beneath it and out past its corner.
    vec2 q = vec2(m.x - 0.0345, p.y - 0.095);
    vec2 w = q - vec2(0.002, 0.2 * q.x - 0.0016);
    float red = min(oval(w, vec2(0.0212, 0.0152)), max(stroke(m, vec2(0.047, 0.0985), vec2(0.0665, 0.1085), 0.0034 - 0.12 * max(m.x - 0.05, 0.0)), 0.0));
    col = mix(col, mix(${ink("#a02a55")}, ${ink("#e8323f")}, lit), in_(red));
    col = eye(col, q, vec2(0.0182, 0.0126), 0.2, ${open}, 0.0026, ${ink("#7fa3c4")}, ${ink("#f7f7fd")}, ${ink("#b3b3dc")});
    // Lashes, two, off the corner.
    col = mix(col, ${INK}, in_(min(stroke(m, vec2(0.05, 0.1055), vec2(0.0622, 0.1135), 0.0013), stroke(m, vec2(0.047, 0.1085), vec2(0.0565, 0.1165), 0.001))));
    col = mix(col, ${ink("#8d86c8")}, in_(stroke(m, vec2(0.017, 0.1175), vec2(0.05, 0.1235), 0.0015)));
    // Her lips, a shine on the lower, the corners turned up.
    float lips = min(oval(p - vec2(0.0, 0.0385), vec2(0.0118, 0.0052)), oval(vec2(m.x - 0.0045, p.y - 0.0412), vec2(0.0058, 0.0026)));
    col = mix(col, mix(${ink("#8f3a62")}, ${ink("#ee6a5e")}, lit), in_(lips));
    col = mix(col, ${ink("#ffd9d2")}, in_(oval(p - vec2(0.003, 0.0362), vec2(0.0036, 0.0011))) * lit);
    float mouth = min(stroke(m, vec2(0.0, 0.0398), vec2(0.011, 0.0402), 0.0009), stroke(m, vec2(0.011, 0.0402), vec2(0.0152, 0.0422), 0.0008));
    return mix(col, ${INK}, in_(mouth));
  }
  // Her hair: silver, a hard band of light round the crown, and down the
  // long locks blue, then teal, then pink.
  vec3 lucyHair(vec3 col, vec3 p, float lit) {
    float turn = atan(p.x, p.z);
    float jag = 0.004 * abs(fract(turn * 5.0) - 0.5) + 0.004 * abs(fract(turn * 11.0 + 0.3) - 0.5);
    float band = abs(p.y - 0.196 + 0.02 * cos(turn)) - 0.0055 - jag;
    col = mix(col, ${ink("#ffffff")}, in_(band) * lit);
    float e = 0.012 * abs(fract(turn * 7.0) - 0.5);
    col = mix(col, mix(${ink("#4d7fd0")}, ${ink("#9ad2ff")}, lit), in_(p.y - 0.034 - e));
    col = mix(col, mix(${ink("#2b8fae")}, ${ink("#4fe0cf")}, lit), in_(p.y + 0.026 - e));
    return mix(col, mix(${ink("#b0438c")}, ${ink("#ff86a8")}, lit), in_(p.y + 0.062 - e));
  }
`;
/** David's face, his temples and his jacket, for whoever draws him: `K` has
 *  FACE_D, and SHADE is what each is in the shade. `jacket` is told from the
 *  seat of his trousers. */
export const DAVID = (K, open) => /* glsl */ `
  vec3 davidFace(vec3 col, vec2 p, inout float lit) {
    vec2 m = vec2(abs(p.x), p.y);
    vec3 dark = SHADE[${K.FACE_D}];
    // The hair's shade over the brow.
    float shade = fringed(p.x + 0.011, 0.1655, 0.017, 21.0) - p.y;
    // Beside the nose and under its tip.
    shade = min(shade, max(max(p.x - 0.0085, -p.x - 0.0062), max(p.y - 0.0785 + 0.35 * abs(p.x), 0.0708 - p.y)));
    lit *= 1.0 - in_(shade);
    col = mix(col, dark, in_(shade));
    // Narrow eyes under straight heavy brows, a tired mark beneath each.
    vec2 e = vec2(m.x - 0.0345, p.y - 0.1085);
    col = eye(col, e, vec2(0.0174, 0.0086), 0.19, ${open}, 0.0026, ${ink("#8a5a38")}, ${ink("#eef0f6")}, ${ink("#a9a6bd")});
    col = mix(col, ${ink("#8d4b4c")}, in_(stroke(m, vec2(0.026, 0.0945), vec2(0.045, 0.0962), 0.0011)));
    float brow = stroke(m, vec2(0.0135, 0.1232), vec2(0.034, 0.1335), 0.0038);
    brow = min(brow, stroke(m, vec2(0.034, 0.1335), vec2(0.0575, 0.136), 0.0026));
    col = mix(col, ${ink("#21151f")}, in_(brow));
    // The mouth: level, one corner up a little.
    col = mix(col, ${INK}, in_(min(stroke(p, vec2(-0.0165, 0.0425), vec2(0.011, 0.0428), 0.0013), stroke(p, vec2(0.011, 0.0428), vec2(0.0195, 0.0458), 0.0011))));
    return mix(col, dark, in_(stroke(p, vec2(-0.006, 0.0335), vec2(0.0075, 0.0335), 0.0013)));
  }
  // His temples: a steel plate where the hair is shaved, waved white lines
  // across it that step up and back over the ear, two small plates before
  // the ear. (p: how far forward, and up.)
  vec3 davidSide(vec3 col, vec2 p, float lit) {
    float plate = max(0.106 + 0.32 * max(p.x - 0.006, 0.0) + 0.1 * max(-p.x, 0.0) - p.y, p.x - 0.05 - 0.22 * (p.y - 0.14) - 0.006 * step(0.146, p.y));
    float small = min(block(p - vec2(0.022, 0.09), vec2(0.0085, 0.0062), 0.0015), block(p - vec2(0.019, 0.074), vec2(0.0068, 0.0058), 0.0015));
    float all = min(plate, small);
    vec3 steel = mix(${ink("#4d4c6c")}, ${ink("#a3a7b6")}, lit);
    col = mix(col, ${INK}, in_(all - 0.0012));
    col = mix(col, steel, in_(all));
    float d = 1.0;
    for (int i = 0; i < 4; i++) {
      vec2 q = p - vec2(-0.004, 0.0145) * float(i);
      d = min(d, stroke(q, vec2(0.046, 0.121), vec2(0.026, 0.123), 0.0024));
      d = min(d, stroke(q, vec2(0.026, 0.123), vec2(0.014, 0.134), 0.0024));
      d = min(d, stroke(q, vec2(0.014, 0.134), vec2(-0.012, 0.137), 0.0024));
      d = min(d, stroke(q, vec2(-0.012, 0.137), vec2(-0.026, 0.148), 0.0024));
      d = min(d, stroke(q, vec2(-0.026, 0.148), vec2(-0.06, 0.15), 0.0024));
    }
    d = max(d, plate + 0.002);
    return mix(col, mix(${ink("#9aa3c8")}, ${ink("#f0f3f6")}, lit), in_(d));
  }
  // His jacket: piping round the shoulder, a pocket low on each side with its
  // flap, a line of stitching by the opening; behind, a yoke and one seam.
  vec3 jacket(vec3 col, vec3 p, float lit) {
    vec3 grey = mix(${ink("#4d5a70")}, ${ink("#a9b6bd")}, lit);
    vec3 line = mix(${ink("#4a2f12")}, ${ink("#7c5a08")}, lit);
    vec2 m = vec2(abs(p.x), p.y);
    if (p.z > -0.03) {
      float pocket = block(m - vec2(0.128, 0.128), vec2(0.044, 0.046), 0.008);
      col = mix(col, grey, in_(abs(pocket) - 0.0042));
      col = mix(col, ${INK}, in_(abs(abs(pocket) - 0.0042) - 0.0009));
      col = mix(col, line, in_(max(abs(p.y - 0.15) - 0.001, pocket + 0.004)));
      float pipe = min(stroke(m, vec2(0.088, 0.565), vec2(0.128, 0.505), 0.0052), stroke(m, vec2(0.128, 0.505), vec2(0.128, 0.42), 0.0052));
      pipe = min(pipe, stroke(m, vec2(0.128, 0.42), vec2(0.168, 0.385), 0.0052));
      col = mix(col, ${INK}, in_(pipe - 0.0014));
      col = mix(col, grey, in_(pipe));
      return mix(col, line, in_(abs(m.x - 0.078 - 0.05 * max(p.y - 0.45, 0.0)) - 0.001));
    }
    float yoke = abs(p.y - 0.455 - 0.16 * p.x * p.x) - 0.001;
    col = mix(col, line, in_(yoke));
    return mix(col, line, in_(max(abs(p.x) - 0.001, p.y - 0.455)));
  }
`;

const FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform vec3 uMoonAt;
  uniform vec3 uLampAt;
  uniform vec2 uBlink;
  uniform vec4 uEdge; // what lights their edge somewhere else, and whether it does
  varying float vKind;
  varying vec3 vHead;
  varying vec3 vWorld;
  varying vec3 vN;
  varying float vHer;
  varying vec2 vFold;
  varying vec3 vBody;
  flat varying int vPart;
  flat varying vec3 vFrom;
  uniform vec2 uSays; // his mouth, and hers
  ${heatTable(KINDS)}
  const vec3 LIT[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][0])).join(", ")});
  const vec3 SHADE[${KINDS.length}] = vec3[](${KINDS.map((k) => (PAINT[k][1] ? ink(PAINT[k][1]) : vec(pot(shadowOf(PAINT[k][0]))))).join(", ")});

  ${STROKES}
  ${DAVID(K, "uBlink.x")}
  ${LUCY(K, "uBlink.y")}
  // Her top: seams that follow her, and red piping at the neck.
  vec3 fitted(vec3 col, vec3 p, float lit) {
    if (p.z < 0.0) return col;
    vec2 m = vec2(abs(p.x), p.y);
    float seam = min(stroke(m, vec2(0.052, 0.42), vec2(0.036, 0.27), 0.0009), stroke(m, vec2(0.036, 0.27), vec2(0.056, 0.12), 0.0009));
    col = mix(col, ${INK}, in_(seam));
    float red = min(stroke(m, vec2(0.03, 0.417), vec2(0.066, 0.404), 0.0026), stroke(m, vec2(0.066, 0.404), vec2(0.098, 0.418), 0.0026));
    return mix(col, mix(${ink("#7c1730")}, ${ink("#e2393c")}, lit), in_(red));
  }

  void main() {
    int k = int(floor(vKind + 0.5));
    vec3 n = normalize(vN);
    bool theirs = k < ${K.WALL};
    bool his = vHer < 0.5;
    float sun = uEdge.w > 0.5 ? 0.0 : sunOut(vWorld);
    float l = dot(n, sun > 0.5 ? uSunTo : uMoonAt);
    float lit = in_(0.12 - l);
    if ((k == ${K.FACE_D} || k == ${K.FACE_L}) && vHead.z > 0.0 && abs(vHead.x) < 0.06 && sun < 0.5) lit = facelit(vHead.xy, vFrom);
    // The jaw's shade down the neck, cut on a slant; the collar's inside.
    if ((k == ${K.SKIN_D} && vPart == ${P.torsoD}) || (k == ${K.SKIN_L} && vPart == ${P.torsoL} && vBody.y > 0.535)) {
      lit *= 1.0 - in_((his ? 0.598 : 0.562) + (his ? 0.55 : 0.4) * vBody.x - vBody.y);
    }
    // The folds.
    // No two alike: each its own width.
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
    // A line down each fold, thinning out where its shade does; what would
    // be less than a pixel wide only tints it.
    float thick = 0.03 * smoothstep(0.03, 0.16, wide);
    float px = max(fwidth(vFold.y), 1e-5);
    if (px < 0.3 && vFold.x > 0.03) col = mix(col, mix(shade * 0.55, ${INK}, 0.35), clamp(0.5 - (off - thick) / px, 0.0, 1.0) * min(thick * 2.0 / px, 1.0));
    if (k == ${K.YELLOW} && vPart == ${P.torsoD} && vBody.y < 0.6) col = jacket(col, vBody, lit);
    if (k == ${K.TOP} && vPart == ${P.torsoL}) col = fitted(col, vBody, lit);
    if (k == ${K.FACE_D}) {
      vec3 bare = col;
      if (vHead.z > 0.0) col = mouth(davidFace(col, vHead.xy, lit), vHead.xy - vec2(0.001, 0.0425), uSays.x, 0.0135, bare);
      if (abs(vHead.x) > 0.035 || vHead.z < 0.0) col = davidSide(col, vHead.zy, lit);
    }
    if (k == ${K.EAR_D}) col = mix(col, shade, in_(stroke(vHead.zy, vec2(-0.02, 0.124), vec2(-0.012, 0.1), 0.0045)));
    if (k == ${K.FACE_L} && vHead.z > 0.0) { vec3 bare = col; col = mouth(lucyFace(col, vHead.xy, lit), vHead.xy - vec2(0.0, 0.0405), uSays.y, 0.0112, bare); }
    if (k == ${K.HAIR_L}) col = lucyHair(col, vHead, lit);
    if (k != ${K.BULB} && sun < 0.5) {
      // The neon behind: a broad hard edge, on what turns from the eye. None
      // on a thing so small that it would only be a speck.
      vec3 v = normalize(uCam - vWorld);
      float d = 0.52 + dot(n, v) - max(dot(n, normalize(uLampAt - vWorld)), 0.0) * 1.1;
      float rim = in_(d) * (1.0 - smoothstep(0.16, 0.3, fwidth(d)));
      vec3 neon = uEdge.w > 0.5 ? uEdge.rgb : his ? ${ink("#52ff8e")} : ${ink("#ff3fd8")};
      col = mix(col, theirs ? neon : ${ink("#ffb45e")}, rim * (theirs ? (k == ${K.HAIR_D} ? 0.0 : 1.0) : 0.25));
    }
    col = cityFog(col, vWorld, k == ${K.BULB} ? 1.0 : 0.3);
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
    vec4 w = m * vec4(blown(position), 1.0);
    gl_Position = projectionMatrix * viewMatrix * w;
    vec3 n = mat3(projectionMatrix) * mat3(viewMatrix) * mat3(m) * normal;
    // 1.6 pixels on a screen 900 tall, thinner from fifteen metres off.
    float px = aKind == ${K.BULB}.0 ? 0.0 : uScreen.y / 900.0 * mix(1.6, 0.5, smoothstep(15.0, 70.0, gl_Position.w));
    vec2 way = n.xy * uScreen;
    gl_Position.xy += way / max(length(way), 1e-5) * px * 2.0 / uScreen * gl_Position.w;
  }
`;

const smooth = (a, b, v) => {
  const u = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
/** Up at `on`, down at `off`, each over `ease` seconds. */
const spell = (t, on, off, ease) => smooth(on, on + ease, t) * (1 - smooth(off - ease, off, t));

export const ROUND = 23; // seconds, the whole of it

/** How they sit at `clock`: each part's turn about its joint, [x, y, z]
 *  radians, and how open their eyes are. */
export function poseAt(clock) {
  const t = ((clock % ROUND) + ROUND) % ROUND;
  const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
  const she = spell(t, 6, 12.5, 0.9);
  const he = spell(t, 8, 11.6, 1.1);
  const sip = spell(t, 15.5, 19.5, 1.2);
  const shut = (...at) => 1 - at.reduce((s, b) => Math.max(s, spell(t, b, b + 0.2, 0.08)), 0);
  return {
    turns: {
      torsoD: [0.035 + 0.012 * w(6), 0, -0.05],
      headD: [-0.13 + 0.05 * he - 0.12 * sip + 0.015 * w(6, 0.1), 0.1 + 0.62 * he, -0.03],
      armDR: [-0.3 * sip, 0, 0], foreDR: [-0.95 * sip, 0.12 * sip, 0],
      shinDL: [0.03 * w(3), 0, 0], shinDR: [0.03 * w(3, 0.4), 0, 0],
      torsoL: [0.03 + 0.014 * w(7, 0.3), 0, 0.085],
      headL: [-0.15 + 0.06 * she + 0.015 * w(7, 0.4), -0.08 - 0.78 * she, 0.06 + 0.05 * she],
      shinLL: [0.2 * w(9), 0, 0], shinLR: [0.05 + 0.03 * w(4), 0, 0],
      strap: [0.05 * w(5), 0.12 * w(3, 0.2), 0],
    },
    eyes: [shut(3.1, 9.7, 14.2, 20.4), shut(1.7, 6.1, 12.4, 17.3)],
  };
}

/** Or somewhere else (`own`): { at, faces, moon: where the light comes from,
 *  edge: { at, hex }, drinks: false if he has nothing in his hand, has, not, turns: what of poseAt is held otherwise }. */
export function createHeroes(scene, shared, { reduced = false, page = false, own = null } = {}) {
  const geometry = heroesModel(own ?? {});
  const parts = Array.from({ length: PART_COUNT }, () => new THREE.Matrix4());
  const uniforms = {
    ...shared,
    uParts: { value: parts },
    uClock: { value: 0 },
    uWind: { value: reduced ? 0 : 1 },
    uBlink: { value: new THREE.Vector2(1, 1) },
    uSays: { value: new THREE.Vector2(0, 0) },
    uMoonAt: { value: new THREE.Vector3() },
    uEdge: { value: new THREE.Vector4(...(own ? pot(own.edge.hex) : [0, 0, 0]), own ? 1 : 0) },
    uLampAt: { value: new THREE.Vector3() },
    uScreen: { value: new THREE.Vector2(1440, 900) },
  };
  const figures = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT }));
  const line = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    // (Behind what it runs round, so it never breaks through where two meet.)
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
  figures.name = figures.material.name = "heroes";
  line.name = line.material.name = "heroes_line";
  line.onBeforeRender = (renderer) => renderer.getDrawingBufferSize(uniforms.uScreen.value);
  const group = new THREE.Group();
  group.name = "heroes_roof";
  group.add(figures, line);
  scene.add(group);
  const places = own ? [own] : page ? [AVENUE, GARAGE] : [AVENUE];
  let place = null;
  let gone = false; // in the car, and not up here
  const stand = (where) => {
    place = where;
    group.position.set(...where.at);
    group.rotation.y = where.faces;
    group.updateMatrixWorld(true);
    if (where.edge) uniforms.uLampAt.value.set(...where.edge.at);
    else uniforms.uLampAt.value.set(0, 1.3, -0.62).applyMatrix4(group.matrixWorld);
    const [x, y, z] = where.moon;
    uniforms.uMoonAt.value.set(x, y + 0.35, z).normalize();
  };
  stand(places[0]);
  const _at = new THREE.Vector3();

  const turn = new THREE.Matrix4();
  const euler = new THREE.Euler(0, 0, 0, "YXZ");
  const talks = { D: createTalk("david"), L: createTalk("lucy") };
  const face = new THREE.Vector3();
  const pose = (clock) => {
    const { turns, eyes } = poseAt(clock);
    if (!gone && group.visible) for (const [n, who] of [["D", "david"], ["L", "lucy"]]) {
      if (place.not?.includes(`head${n}`)) continue;
      face.set(SEAT[n], HEAD[n][0] + 0.1, HEAD[n][1]).applyMatrix4(group.matrixWorld);
      hears(who, face.x, face.y, face.z, clock);
      talks[n].step(clock, face.x, face.z, group.rotation.y);
      uniforms.uSays.value.setComponent(n === "D" ? 0 : 1, talks[n].mouth);
    }
    for (const [name, [[x, y, z], from]] of Object.entries(JOINTS)) {
      const m = parts[P[name]].makeTranslation(x, y, z);
      let r = place.turns?.[name] ?? turns[name];
      const talk = talks[name.at(-1)];
      if (r && name.startsWith("head")) r = talk.head(r, clock);
      else if (r && name.startsWith("torso")) r = talk.torso(r, clock);
      if (r) m.multiply(turn.makeRotationFromEuler(euler.set(...r)));
      m.multiply(turn.makeTranslation(-x, -y, -z));
      if (from) m.premultiply(parts[P[from]]);
    }
    uniforms.uBlink.value.fromArray(eyes);
    // What is not here is folded away to a point.
    for (const [name, n] of Object.entries(P)) {
      if (SETTING.includes(name) ? !place.has.includes(name) : gone || place.not?.includes(name)) parts[n].makeScale(0, 0, 0);
    }
  };
  pose(0);
  return {
    group,
    /** Somewhere else again (their own place only). */
    stand(where) {
      if (where === place) return;
      stand((places[0] = where));
      if (reduced) pose(0);
    },
    /** Whether they are off in the car (free roam, at the wheel). */
    away(is) {
      if (is === gone) return;
      gone = is;
      if (reduced) pose(0);
    },
    update() {
      const eye = shared.uCam.value;
      const near = places.reduce((a, b) => (eye.distanceToSquared(_at.set(...b.at)) < eye.distanceToSquared(group.position) && b !== a ? b : a), place);
      const moved = near !== place;
      if (moved) stand(near);
      group.visible = eye.distanceTo(group.position) < FAR;
      if (reduced && moved) pose(0);
      if (!group.visible || reduced) return;
      uniforms.uClock.value = shared.uTime.value;
      pose(shared.uTime.value);
    },
    dispose() {
      scene.remove(group);
      geometry.dispose();
      figures.material.dispose();
      line.material.dispose();
    },
  };
}
