// src/world/crowd-cel.js: the people as cel animation draws them.
//
// Where the city is drawn as cel animation (uCel, glsl.js) a person is flat
// shapes with a line round them and nothing modelled: every garment, the
// skin and the hair one colour in the light and one in shadow (45 % of it,
// toward the night's blue), one hard edge between the two. The edge follows
// one light a person, on the side of them the brightest sign near them is
// on, over the smooth form of a whole sleeve, coat or head and not over its
// folds, so it falls as one shape down one side. The lit side has a pixel
// or two of the scene's second colour along its edge close to, and everyone
// within forty metres a dark line round every piece of them (the same
// figures drawn once more, inside out and a line's width larger).
//
// Here: the wardrobe (fourteen colours, dealt so that nobody has a
// neighbour's top), the pots they are mixed in (cel-paint.js), the figure's
// smooth form, and the shaders' own lines (crowd.js puts them in where it
// is made with uCel on: CEL, and HULL for the line's draw).
import * as THREE from "three";
import { pot, shadowOf } from "./cel-paint.js";
import { PART, SEG, TAG, RIG, CARRIED } from "./crowd-people.js";

// ---- the wardrobe ------------------------------------------------------------
export const CLOTH = ["#e9dfc4", "#a8483c", "#9fbf8f", "#5a3560", "#d9a521", "#4b5a78", "#2f8f8a", "#ef6a5a", "#e8ecf4", "#1c2550", "#a99be0", "#6f7436", "#6fb2e0", "#2a2d3a"];
const [CREAM, BRICK, SAGE, PLUM, MUSTARD, SLATE, TEAL, CORAL, WHITE, NAVY, LILAC, OLIVE, SKY, CHARCOAL] = CLOTH.keys();
const SKIN = ["#e3ae8a", "#b97a58", "#efc7a6", "#7d5140", "#d39a74", "#9c6748"];
const HAIR = ["#1b1d2e", "#3b2a33", "#6e4836", "#e8d08a", "#e86aa6", "#4cc3cf", "#c8442e", "#c5cad8", "#68bf6a", "#7a50b8"];
const BAG = ["#2a2d3a", "#8a5a3a", "#a8483c", "#e8ecf4", "#d9a521", "#4b5a78"];
const NEON = ["#19e6ff", "#ff2e88", "#e8ecf4", "#fcee0a"];
const HELMET = ["#d9a521", "#e8ecf4", "#ef6a5a"];
const CANOPY = ["#2a2d3a", "#1c2550", "#a8483c", "#2f8f8a", "#5a3560", "#6fb2e0", "#d9a521", "#4b5a78"];
const INK = "#0b0d24";
export const POT = { cloth: 0, skin: 14, hair: 20, bag: 30, neon: 36, helmet: 40, canopy: 43, ink: 51, steel: 52, crate: 53, size: 54 };

/** Every colour as it is written to land in the light, and in shadow. */
export function pots() {
  const list = [...CLOTH, ...SKIN, ...HAIR, ...BAG, ...NEON, ...HELMET, ...CANOPY, INK, "#9aa4b8", "#8a6238"];
  return { lit: new Float32Array(list.flatMap((c) => pot(c))), shade: new Float32Array(list.flatMap((c) => pot(shadowOf(c)))) };
}

// How a place wears them: [colour, odds].
const TOPS = {
  street: [[CREAM, 6], [BRICK, 7], [SAGE, 6], [PLUM, 6], [MUSTARD, 5], [SLATE, 7], [TEAL, 7], [CORAL, 5], [WHITE, 5], [NAVY, 6], [LILAC, 5], [OLIVE, 6], [SKY, 5], [CHARCOAL, 6]],
  corpo: [[SLATE, 9], [NAVY, 9], [CHARCOAL, 9], [CREAM, 6], [PLUM, 5], [WHITE, 5], [OLIVE, 3], [TEAL, 3], [LILAC, 3], [BRICK, 2]],
  santo: [[MUSTARD, 9], [CORAL, 7], [OLIVE, 6], [SLATE, 6], [BRICK, 6], [SAGE, 4], [NAVY, 4], [CREAM, 3], [CHARCOAL, 3], [SKY, 3]],
};
const BOTTOMS = [[CHARCOAL, 7], [NAVY, 7], [SLATE, 9], [OLIVE, 4], [PLUM, 4], [CREAM, 5], [BRICK, 2], [TEAL, 2], [SAGE, 2], [WHITE, 2]];
const UNDER = [[WHITE, 8], [CREAM, 6], [SKY, 4], [CORAL, 4], [MUSTARD, 4], [CHARCOAL, 5], [LILAC, 3], [SAGE, 3]];
const tone = CLOTH.map((hex) => [0.3, 0.5, 0.2].reduce((sum, k, i) => sum + (k * parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16)) / 255, 0));
const apart = (a, b) => a !== b && Math.abs(tone[a] - tone[b]) > 0.13;

/** What somebody wears: the top, the trousers and what is under the top (as
 *  indices into CLOTH). `near`: whoever is dressed beside them, the nearest
 *  last, each with the `top` this gave them. */
export function outfit(place, near, r) {
  const draw = (list, ok) => {
    const fit = list.filter(([v]) => ok(v));
    let x = r() * fit.reduce((sum, [, odds]) => sum + odds, 0);
    for (const [v, odds] of fit) if ((x -= odds) < 0) return v;
    return fit[fit.length - 1][0];
  };
  const taken = near.slice(-6).map((n) => n.top);
  const top = draw(TOPS[place], (v) => !taken.includes(v));
  return [top, draw(BOTTOMS, (v) => apart(v, top)), draw(UNDER, (v) => apart(v, top))];
}

// ---- the form ----------------------------------------------------------------
/** The figure's form, two more normals a vertex: aForm, what a painter
 *  shades (a trunk, a limb, a head: round, whatever the cloth does), and
 *  aHull, the way out of the solid it is part of, for its line. */
export function withForm(geometry) {
  if (geometry.attributes.aForm) return geometry;
  const P = geometry.attributes.position.array;
  const N = geometry.attributes.normal.array;
  const R = geometry.attributes.aRig.array;
  const I = geometry.index.array;
  const n = P.length / 3;
  const key = (i) => `${Math.round(P[i * 3] * 5000)},${Math.round(P[i * 3 + 1] * 5000)},${Math.round(P[i * 3 + 2] * 5000)}`;
  const keys = Array.from({ length: n }, (_, i) => key(i));
  const faces = new Map();
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3];
    const u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]];
    const v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (let k = 0; k < 3; k++) {
      const id = keys[I[t + k]];
      (faces.get(id) ?? faces.set(id, []).get(id)).push(f);
    }
  }
  const unit = (x, y, z) => {
    const l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  };
  const hull = new Float32Array(n * 3);
  const form = new Float32Array(n * 3);
  const { torso, head, upper, fore, thigh, shin } = SEG;
  const BODY = [PART.jacket, PART.coat, PART.trousers, PART.shirt, PART.fasten, PART.seam, PART.band, PART.tie, PART.trim, PART.hood, PART.lapel];
  for (let i = 0; i < n; i++) {
    const own = unit(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]);
    // Every face that meets here, but not the back of a sheet drawn twice.
    const sum = [0, 0, 0];
    for (const f of faces.get(keys[i]) ?? []) {
      if ((f[0] * own[0] + f[1] * own[1] + f[2] * own[2]) / (Math.hypot(...f) || 1) > -0.25) for (let k = 0; k < 3; k++) sum[k] += f[k];
    }
    const weld = Math.hypot(...sum) > 1e-12 ? unit(...sum) : own;
    hull.set(weld, i * 3);
    const [x, y, z] = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
    const [seg, part, tag] = [R[i * 4], R[i * 4 + 1], R[i * 4 + 2]];
    const s = Math.sign(x) || 1;
    // The solid it stands for: out from the trunk's middle, a limb's, or
    // the head's.
    let round = null;
    let much = 0;
    if (tag === TAG.umbrella || tag === CARRIED) much = 0;
    else if (seg <= torso && BODY.includes(part)) [round, much] = [[x / 0.17, 0, (z - 0.004) / 0.11], 0.85];
    else if (seg === thigh || seg === shin) [round, much] = [[(x - s * RIG.hipX) / 0.06, 0, z / 0.066], 0.85];
    else if ((seg === upper || seg === fore) && y > 0.93) [round, much] = [[(x - s * (0.206 - 0.05 * Math.max(0, y - 1.15))) / 0.042, 0, z / 0.046], y > 1.4 ? 0.4 : 0.85];
    else if (seg === head && y > 1.545 && part !== PART.brim) [round, much] = [[x / 0.0064, (y - 1.655) / 0.0135, (z + 0.008) / 0.0098], part === PART.skin || part === PART.scalp ? 0.92 : 0.75];
    if (round && Math.hypot(...round) > 1e-6) {
      round = unit(...round);
      // (Upright solids keep some of the surface's own lean, for a
      // shoulder's top and a hem.)
      if (seg !== head) round = unit(round[0], weld[1] * 0.8, round[2]);
      form.set(unit(...weld.map((v, k) => v * (1 - much) + round[k] * much)), i * 3);
    } else form.set(weld, i * 3);
  }
  geometry.setAttribute("aForm", new THREE.BufferAttribute(form, 3));
  geometry.setAttribute("aHull", new THREE.BufferAttribute(hull, 3));
  return geometry;
}

// ---- the shaders -------------------------------------------------------------
const f = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));

/** Legs a twentieth longer than built. */
export const LEGS = 1.05;

// Which parts are drawn on another and have no line of their own.
const DRAWN_ON = [PART.rim, PART.phone, PART.ember, PART.eye, PART.mouth, PART.trim, PART.brow, PART.seam, PART.sclera, PART.line, PART.flap, PART.metal, PART.band, PART.tie, PART.socket, PART.sole, PART.stitch, PART.fasten];
const maskOf = (from) => DRAWN_ON.filter((p) => p >= from && p < from + 24).reduce((m, p) => m + 2 ** (p - from), 0);

export const CEL_VERTEX_HEAD = /* glsl */ `
  attribute vec3 aForm;
  attribute vec3 aHull;
  uniform vec3 uPot[${POT.size}];
  uniform vec3 uPotShade[${POT.size}];
  // How wide the line is, in pixels.
  uniform float uLine;
  // The colour in shadow; how far into the light it is (0 its edge), how
  // square on to the eye it is seen, and the rim's width in pixels; the
  // rim's colour; and on a face or a neck where on it (metres, the light's
  // side plus; 1 for skin there, 2 for the front of a face).
  varying vec3 vShade;
  varying vec3 vTurn;
  varying vec3 vRim;
  varying vec3 vFace;
  bool drawnOn(int part) {
    return ((part < 24 ? ${maskOf(0)} >> part : ${maskOf(24)} >> (part - 24)) & 1) == 1;
  }
`;

// Out of main() once the figure is posed: what it is made of, from the pots,
// and one light. (What \`glow\` and \`lit\` are for is as in crowd.js.)
export const CEL_VERTEX_PAINT = /* glsl */ `
    int top = int(aWear.x + 0.5);
    int legs = int(mod(aWear.y, 16.0) + 0.5);
    int under = int(floor(aWear.y / 16.0) + 0.5);
    int skin = ${POT.skin} + int(aWear.z + 0.5);
    int hair = ${POT.hair} + int(aWear.w + 0.5);
    int neon = ${POT.neon} + int(mod(aLook.z, 4.0) + 0.5);
    int bagAt = int(floor(aLook.z / 4.0) + 0.5);
    int bag = ${POT.bag} + bagAt;
    int hat = ${POT.helmet} + int(mod(float(bagAt), 3.0) + 0.5);
    float flags = aLook.y;
    bool bare = garment > 2.5 && bit(flags, 5.0) > 0.5;
    bool face3 = seg > 1.5 && seg < 2.5;
    int c = top;
    // Always in shadow: the inside of a hood or a hem, under the chin.
    bool dark = shade < 0.62;
    float glow = 0.0;
    if (part == ${PART.skin}) {
      c = skin;
      if (seg > 3.5 && seg < 4.5 && bit(flags, 9.0) > 0.5) c = 13;
    }
    else if (part == ${PART.hair} || part == ${PART.brow}) { c = hair; dark = dark || part == ${PART.brow}; }
    else if (part == ${PART.scalp}) {
      c = bit(flags, 2.0) > 0.5 ? bag : hair;
      if (uFigure == 0) {
        if (bit(aLook.x, ${f(TAG.hardhat)}) > 0.5) c = hat;
        else if (bit(aLook.x, ${f(TAG.hair)}) < 0.5) c = bit(aLook.x, ${f(TAG.hood)}) > 0.5 ? under : skin;
      }
    }
    else if (part == ${PART.sleeve}) { if (garment > 2.5) c = bare ? skin : under; }
    else if (part == ${PART.cuff}) { c = bare ? 13 : garment > 2.5 ? under : top; dark = false; }
    else if (part == ${PART.hood} || part == ${PART.shirt}) c = under;
    else if (part == ${PART.lapel} || part == ${PART.seam} || part == ${PART.fasten}) dark = true;
    else if (part == ${PART.tie}) c = top == 1 ? 4 : 1;
    else if (part == ${PART.band}) c = 0;
    else if (part == ${PART.helmet}) c = hat;
    else if (part == ${PART.socket} || part == ${PART.mouth}) c = skin;
    else if (part == ${PART.trousers} || part == ${PART.stitch}) c = legs;
    else if (part == ${PART.shoe}) c = bit(flags, 6.0) > 0.5 ? 8 : 13;
    else if (part == ${PART.sole}) c = bit(flags, 6.0) > 0.5 ? 13 : 8;
    else if (part == ${PART.bag} || part == ${PART.brim}) c = bag;
    else if (part == ${PART.flap}) { c = bag; dark = true; }
    else if (part == ${PART.tote}) c = ${POT.bag} + int(mod(float(bagAt) + 3.0, 6.0) + 0.5);
    else if (part == ${PART.dark} || part == ${PART.line} || part == ${PART.eye}) c = ${POT.ink};
    else if (part == ${PART.crate}) c = ${POT.crate};
    else if (part == ${PART.canopy}) {
      // Its cloth: one colour, or two in turns, gore by gore.
      float kind = mod(floor(flags / 128.0), 4.0);
      float k = mod(floor(flags / 32768.0), 8.0);
      float gore = floor(mod(atan(normal.z, normal.x) / 0.7854 + 8.0, 8.0));
      c = ${POT.canopy} + int((kind > 0.5 && kind < 1.5 && mod(gore, 2.0) < 0.5 ? mod(k + 4.0, 8.0) : k) + 0.5);
      dark = normal.y < 0.0;
    }
    else if (part == ${PART.sclera} || part == ${PART.paper}) c = 8;
    else if (part == ${PART.metal}) c = ${POT.steel};
    else if (part == ${PART.visor}) { c = ${POT.ink}; if (rnd(seed * 19.7) > 0.5) { c = neon; glow = 1.0; } }
    else if (part == ${PART.rim} || part == ${PART.trim}) { c = part == ${PART.rim} && neon == ${POT.neon + 2} ? ${POT.neon} : neon; glow = 1.0; }
    if (part == ${PART.eye} && bit(flags, 4.0) > 0.5) { c = neon; glow = 1.0; }
    if (machine) {
      if (part == ${PART.cuff}) { c = neon; glow = 1.0; }
      else if (part == ${PART.sleeve} || part == ${PART.skin} || part == ${PART.shirt} || part == ${PART.seam} || part == ${PART.stitch}) { c = ${POT.steel}; dark = false; }
    }
    vec3 col = uPot[c];
    vec3 low = uPotShade[c];
    if (part == ${PART.phone}) { col = vec3(0.6, 0.85, 1.0) * 1.4 * aux; glow = 1.0; }
    if (part == ${PART.ember}) { col = vec3(1.0, 0.38, 0.08) * (1.2 + 1.8 * drag); glow = 1.0; }
    if (glow > 0.5) low = col;
    else if (dark) col = low;

    // One light: on the side of them the brightest sign round them is, as
    // the eye sees them, and always far enough round to throw a shadow down
    // the other side and never so far that they are all shadow.
    vec3 key;
    vec3 dim;
    vec3 about;
    vec2 dir;
    streetAt(root, key, dim, about, dir);
    vec2 toEye = normalize(uCam.xz - root.xz + 1e-5);
    vec2 across = vec2(toEye.y, -toEye.x);
    float a = dot(dir, across);
    float round_ = a / (abs(a) + 0.12) * mix(0.85, 1.25, 0.5 - 0.5 * dot(dir, toEye));
    vec3 L = normalize(vec3(toEye * cos(round_) + across * sin(round_), 0.3).xzy);
    vec3 V = normalize(uCam - world);
    // (Skin's shadow is the smaller.)
    vTurn = vec3(dot(N, L) + (part == ${PART.skin} && face3 ? 0.12 : 0.05), dot(N, V), glow > 0.5 || dark || drawnOn(part) || part == ${PART.shoe} ? 0.0 : 1.1 * uLine * (1.0 - smoothstep(18.0, 25.0, eye)));
    // The rim is the scene's second colour: lavender, or teal where the
    // light is cyan.
    float peak = max(key.r, max(key.g, key.b));
    vRim = mix(vec3(0.306, 0.286, 0.453), vec3(0.119, 0.731, 0.561), smoothstep(0.25, 0.6, (min(key.g, key.b) - key.r) / max(peak, 1e-3)));
    vFace = vec3(position.x * (dot(L.xz, vec2(face.y, -face.x)) < 0.0 ? -1.0 : 1.0), position.y, part == ${PART.skin} && seg > 0.5 && seg < 2.5 ? (uFigure > 0 && face3 && position.z > 0.0 ? 2.0 : 1.0) : 0.0);
    vShade = cityFog(low, world, glow);
    vColor = cityFog(col, world, glow);
`;

// Its line: the same figure's far side, pushed out across the screen by the
// line's width and a little back.
export const CEL_VERTEX_HULL = /* glsl */ `
    float thick = uLine * (1.0 - smoothstep(30.0, 40.0, eye));
    vec4 mv = viewMatrix * vec4(world, 1.0);
    vec3 out_ = mat3(viewMatrix) * N;
    mv.xy += out_.xy / max(length(out_.xy), 0.2) * thick * uPass.y * -mv.z;
    mv.z -= 0.003;
    vColor = cityFog(uPot[${POT.ink}], world, 0.0);
    gl_Position = drawnOn(part) || thick <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
`;

export const CEL_FRAGMENT_HEAD = /* glsl */ `
  varying vec3 vShade;
  varying vec3 vTurn;
  varying vec3 vRim;
  varying vec3 vFace;
`;
export const CEL_FRAGMENT = /* glsl */ `
    float soft = 0.7 * fwidth(vTurn.x) + 1e-4;
    float on = smoothstep(-soft, soft, vTurn.x);
    // A nose is the shape of its shadow, on the side the light is not.
    if (vFace.z > 1.99) {
      vec2 q = vec2(-vFace.x, vFace.y);
      float nose = max(max(1.619 - q.y, -q.x - 0.001), (q.x - 0.0165) + (q.y - 1.619) * 0.36);
      on *= smoothstep(-0.6 * fwidth(vFace.y), 0.6 * fwidth(vFace.y), nose);
    }
    // A neck is in the shadow of the chin.
    if (vFace.z > 0.99) on *= smoothstep(-0.6 * fwidth(vFace.y), 0.6 * fwidth(vFace.y), vFace.y - 1.545);
    vec3 col = mix(vShade, vColor, on);
    // The lit edge: as many pixels in from it as the turn away from the eye
    // says (its square falls evenly to nothing at a round thing's edge).
    if (vTurn.z > 0.0) {
      float square = vTurn.y * vTurn.y;
      col = mix(col, vRim, smoothstep(0.3, 0.36, vTurn.x) * (1.0 - smoothstep(vTurn.z - 0.5, vTurn.z + 0.5, square / max(fwidth(square), 1e-5))));
    }
`;
