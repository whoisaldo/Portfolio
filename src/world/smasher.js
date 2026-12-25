// src/world/smasher.js: Adam Smasher, at Arasaka's doors.
//
// He is not there until somebody comes near. Then he steps off the tower and
// lands at the head of its court's steps on one knee and a fist, in a ring of dust
// and broken stone; he gets up, the rack of missiles folds out over his
// shoulder, and the red in the mask comes on. After that he stands there. His
// head follows whoever is about, and at a few steps the gun does too.
//
// Painted as the crew and the cars are: two flat values and a line, the edge
// toward Arasaka's sign lit red. Three draws, and none until he has come.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { pot } from "./cel-paint.js";
import { HEATED, coreOf, heatTable } from "./body-heat.js";
import { STROKES } from "./heroes.js";
import { FACE, JOINT, K, KINDS, P, PARTS, SKULL, smasherModel } from "./smasher-model.js";
import { SMASHER, STEPS } from "./smasher-places.js";

const FAR = 190;
// In the light, out of it, and by day.
const PAINT = {
  PLATE: ["#353e55", "#10131f", "#3d4656"], FRAME: ["#1d2231", "#090b14", "#262d3a"], STEEL: ["#7d889f", "#2a3145", "#99a3ad"], BONE: ["#f0e9cd", "#8f8c8e", "#f3ecd2"], JAW: ["#232a3d", "#0a0d17", "#2b3242"],
  HOSE: ["#3a4256", "#141826", "#444c5a"], RED: ["#c81f31", "#5c0d1d", "#cf2a37"], GLOW: ["#ff3a26", "#ff3a26", "#ff5a3a"], MARK: ["#353e55", "#10131f", "#3d4656"], EYE: ["#ff2430", "#ff2430", "#ff3a3a"],
};
const vec = (c) => `vec3(${c.map((v) => v.toFixed(5)).join(", ")})`;
const ink = (hex) => vec(pot(hex));
const INK = ink("#070914");

// ---- how he moves -------------------------------------------------------------
/** Seconds after he steps off: when he lands, starts to get up, is up, and
 *  has his eyes on; and how far he falls. */
export const FALL = 0.8;
export const RISE = [2.3, 3.7];
export const WAKES = 3.5;
export const HIGH = 46;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const u = clamp((v - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
/** What he is doing `t` seconds after he stepped off: how high he still is,
 *  how far down on one knee, how far out the rack is, how lit his eyes are,
 *  how bowed his head. */
export function arrivalAt(t) {
  if (t < FALL) return { high: HIGH * (1 - (t / FALL) ** 1.7), knee: 0.3, rack: 0, eyes: 0, bowed: 0.35 };
  const since = t - FALL;
  // (The hit goes through him: down past where he stops, and back.)
  const hit = Math.exp(-since * 5) * Math.sin(since * 16) * 0.1;
  return {
    high: 0,
    knee: Math.max(0, Math.min(1, since / 0.07) * 0.7 + 0.3 + hit) * (1 - smooth(RISE[0], RISE[1], t)),
    rack: smooth(RISE[0] + 0.7, RISE[1] + 0.25, t),
    eyes: t < WAKES ? 0 : 1 + 1.6 * Math.exp(-(t - WAKES) * 2.4),
    bowed: 1 - smooth(RISE[0] + 0.5, WAKES + 0.25, t),
  };
}

const V = (a) => new THREE.Vector3(...a);
const JOINTS = Object.fromEntries(Object.entries(JOINT).map(([k, v]) => [k, V(v)]));
const LONG = {
  leg: [JOINTS.hipL.distanceTo(JOINTS.kneeL), JOINTS.kneeL.distanceTo(JOINTS.ankleL)],
  arm: [JOINTS.shoulderL.distanceTo(JOINTS.elbowL), JOINTS.elbowL.distanceTo(JOINTS.wristL)],
};
const turnM = new THREE.Matrix4();
const euler = new THREE.Euler(0, 0, 0, "YXZ");
const [v0, v1, v2, v3] = [0, 1, 2, 3].map(() => new THREE.Vector3());
const quat = new THREE.Quaternion();
/** out = from, then turned about a joint. */
const about = (out, from, joint, x, y, z) => {
  turnM.makeRotationFromEuler(euler.set(x, y, z));
  out.makeTranslation(joint.x, joint.y, joint.z).multiply(turnM).multiply(turnM.makeTranslation(-joint.x, -joint.y, -joint.z));
  return from ? out.premultiply(from) : out;
};
/** A bone that ran from a to b, run from A to B. */
const lay = (out, a, b, A, B) => {
  quat.setFromUnitVectors(v0.copy(b).sub(a).normalize(), v1.copy(B).sub(A).normalize());
  return out.makeRotationFromQuaternion(quat).multiply(turnM.makeTranslation(-a.x, -a.y, -a.z)).premultiply(turnM.makeTranslation(A.x, A.y, A.z));
};
/** Where the joint between two bones is, from A toward B, bent toward `pole`.
 *  B is brought in if it is out of reach. */
const bend = (A, B, [l1, l2], pole, out) => {
  const way = v2.copy(B).sub(A);
  const far = clamp(way.length(), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.004);
  way.normalize();
  B.copy(A).addScaledVector(way, far);
  const along = (l1 * l1 - l2 * l2 + far * far) / (2 * far);
  v3.copy(pole).addScaledVector(way, -pole.dot(way)).normalize();
  return out.copy(A).addScaledVector(way, along).addScaledVector(v3, Math.sqrt(Math.max(l1 * l1 - along * along, 0)));
};
const LAND = { footR: V([-0.12, 0, -0.5]), footL: V([0.16, 0, 0.4]), fistR: V([-0.4, 0.4, 0.86]), backL: V([1.3, 1.25, -0.62]) };
const FALLS = { R: V([-1.15, 2.7, -0.2]), L: V([1.15, 2.7, -0.2]) };
const POLE = { R: V([-0.45, -0.15, -1]), L: V([0.45, -0.15, -1]), aim: V([-0.5, -1, -0.1]), legR: V([-0.25, 0.1, 1]), legL: V([0.3, 0.1, 1]) };

/** Lay his fourteen parts out in `parts` (matrices) for a pose: what
 *  arrivalAt gives, and `yaw` and `nod` (his head), `aim` (0 to 1, the right
 *  arm at `mark`, a point in his own frame) and `breath`. */
export function poseOf(parts, { high = 0, knee = 0, rack = 1, bowed = 0, yaw = 0, nod = 0, aim = 0, mark = null, breath = 0 }) {
  const M = (name) => parts[P[name]];
  const pelvis = M("pelvis");
  about(pelvis, null, JOINTS.hipL.clone().setX(0), 0.3 * knee, 0.12 * knee, 0);
  pelvis.premultiply(turnM.makeTranslation(0, high - 0.84 * knee - 0.008 * breath, -0.12 * knee));
  const torso = about(M("torso"), pelvis, JOINTS.waist, 0.07 + 0.55 * knee + 0.012 * breath, 0.16 * aim - 0.3 * knee + 0.18 * yaw, -0.12 * knee);
  about(M("head"), torso, JOINTS.neck, 0.42 * bowed + nod - 0.07 - 0.75 * knee * (1 - 0.6 * bowed), yaw * 0.82, 0);
  about(M("pod"), torso, JOINTS.pod, -2.0 * (1 - rack), 0, 0);
  for (const s of ["R", "L"]) {
    const hip = JOINTS[`hip${s}`].clone().applyMatrix4(pelvis);
    const step = LAND[`foot${s}`].clone().multiplyScalar(knee);
    const ankle = JOINTS[`ankle${s}`].clone().add(step);
    // The foot behind is up on its toes.
    const heel = s === "R" ? 0.75 * knee : 0;
    ankle.y += high + Math.sin(heel) * 0.3;
    ankle.z += (1 - Math.cos(heel)) * 0.3;
    const joint = bend(hip, ankle, LONG.leg, POLE[`leg${s}`], new THREE.Vector3());
    lay(M(`thigh${s}`), JOINTS[`hip${s}`], JOINTS[`knee${s}`], hip, joint);
    lay(M(`shin${s}`), JOINTS[`knee${s}`], JOINTS[`ankle${s}`], joint, ankle);
    about(M(`foot${s}`), null, JOINTS[`ankle${s}`], heel, 0, 0).premultiply(turnM.makeTranslation(ankle.x - JOINTS[`ankle${s}`].x, ankle.y - JOINTS[`ankle${s}`].y, ankle.z - JOINTS[`ankle${s}`].z));
    const shoulder = JOINTS[`shoulder${s}`].clone().applyMatrix4(torso);
    const wrist = JOINTS[`wrist${s}`].clone().applyMatrix4(torso);
    const pole = POLE[s].clone();
    const down = s === "R" ? LAND.fistR : LAND.backL;
    if (high > 0) wrist.lerp(v0.copy(FALLS[s]).setY(FALLS[s].y + high), 0.8);
    else wrist.lerp(down, Math.min(knee, 1));
    if (s === "R" && aim > 0 && mark) {
      const to = v0.copy(mark).sub(shoulder).normalize().multiplyScalar(1.12).add(shoulder);
      wrist.lerp(to, aim);
      pole.lerp(POLE.aim, aim);
    }
    const elbow = bend(shoulder, wrist, LONG.arm, pole, new THREE.Vector3());
    lay(M(`upper${s}`), JOINTS[`shoulder${s}`], JOINTS[`elbow${s}`], shoulder, elbow);
    lay(M(`fore${s}`), JOINTS[`elbow${s}`], JOINTS[`wrist${s}`], elbow, wrist);
  }
  return parts;
}

// ---- his paint ------------------------------------------------------------------
const VERTEX = /* glsl */ `
  attribute float aKind;
  attribute float aPart;
  attribute float aInk;
  attribute vec2 aAt;
  uniform mat4 uParts[${PARTS.length}];
  varying float vKind;
  varying float vInk;
  varying vec2 vAt;
  varying vec3 vHead;
  varying vec3 vWorld;
  varying vec3 vN;
  void main() {
    vKind = aKind;
    vInk = aInk;
    vAt = aAt;
    vHead = (position - ${vec(FACE)}) / ${SKULL.toFixed(3)};
    mat4 m = modelMatrix * uParts[int(aPart + 0.5)];
    vec4 w = m * vec4(position, 1.0);
    vWorld = w.xyz;
    vN = mat3(m) * normal;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const FRAGMENT = /* glsl */ `
  ${COMMON}
  ${STROKES}
  uniform vec3 uKey;
  uniform vec3 uSign;
  uniform float uEyes;
  varying float vKind;
  varying float vInk;
  varying vec2 vAt;
  varying vec3 vHead;
  varying vec3 vWorld;
  varying vec3 vN;
  ${heatTable(KINDS, coreOf)}
  const vec3 LIT[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][0])).join(", ")});
  const vec3 SHADE[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][1])).join(", ")});
  const vec3 DAY[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][2])).join(", ")});
  vec3 dark_(vec3 col, float d) { return mix(col, ${INK}, in_(d)); }
  // The mask. (p: across, and up from the chin, as on any head.)
  vec3 mask(vec3 col, vec3 h, inout float lit) {
    vec2 p = h.xy;
    vec2 m = vec2(abs(p.x), p.y);
    vec3 grey = ${ink("#77757c")};
    if (h.z > 0.0) {
      // Under the brow, grey; in that, the sockets, black and slanted.
      float hollow = max(max(p.y - 0.139 + 0.34 * abs(m.x - 0.044), 0.088 - p.y + 0.22 * abs(m.x - 0.05)), max(0.0095 - m.x, m.x - 0.081));
      col = mix(col, grey, in_(hollow));
      float socket = max(max(p.y - 0.1235 - 0.12 * (m.x - 0.04), 0.0925 + 0.26 * max(m.x - 0.045, 0.0) + 0.3 * max(0.03 - m.x, 0.0) - p.y), max(0.0175 - m.x, m.x - 0.0735));
      col = dark_(col, socket - 0.0012);
      col = mix(col, ${ink("#10121d")}, in_(socket));
      // A little of the red on the dark round it.
      col = mix(col, ${ink("#4a0c18")} * min(uEyes, 1.4), in_(max(socket, oval(m - vec2(0.037, 0.1075), vec2(0.021, 0.0135)))) * step(0.02, uEyes));
      // The shade beside and under the nose, one line for a nostril.
      col = mix(col, grey, in_(max(max(m.x - 0.0185, 0.0635 - p.y), max(p.y - 0.083, -1.0))));
      col = dark_(col, stroke(m, vec2(0.0085, 0.07), vec2(0.0125, 0.075), 0.0011));
      col = dark_(col, stroke(m, vec2(0.019, 0.083), vec2(0.0225, 0.071), 0.0008));
      // Where it has split: from the crown to between the eyes, wide in the
      // middle; and down each cheek in steps.
      float split = min(min(stroke(p, vec2(0.004, 0.25), vec2(0.0065, 0.212), 0.0022), stroke(p, vec2(0.0065, 0.212), vec2(-0.0035, 0.192), 0.0042)), min(stroke(p, vec2(-0.0035, 0.192), vec2(0.0045, 0.172), 0.0052), min(stroke(p, vec2(0.0045, 0.172), vec2(-0.003, 0.157), 0.0028), stroke(p, vec2(-0.003, 0.157), vec2(-0.0005, 0.138), 0.0036))));
      col = dark_(col, split);
      float cheek = min(min(stroke(m, vec2(0.066, 0.093), vec2(0.052, 0.082), 0.0016), stroke(m, vec2(0.052, 0.082), vec2(0.055, 0.061), 0.0018)), stroke(m, vec2(0.055, 0.061), vec2(0.044, 0.046), 0.0018));
      col = dark_(col, cheek);
      col = dark_(col, min(stroke(p, vec2(0.066, 0.123), vec2(0.07, 0.142), 0.0008), stroke(p, vec2(0.07, 0.142), vec2(0.065, 0.155), 0.0008)));
      // Screw slots about the crown.
      col = dark_(col, min(min(stroke(p, vec2(0.024, 0.208), vec2(0.031, 0.212), 0.0011), stroke(p, vec2(-0.03, 0.196), vec2(-0.024, 0.199), 0.0011)), stroke(p, vec2(0.036, 0.18), vec2(0.044, 0.177), 0.0011)));
    }
    // The side: the edge of the mask, and the black that it is bolted to.
    float side = max(-h.z + 0.004 - 0.35 * (h.y - 0.12), h.y - 0.2);
    col = mix(col, ${ink("#161a28")}, in_(h.z + 0.03 + 0.4 * abs(h.y - 0.13)));
    return dark_(col, abs(h.z + 0.03 + 0.4 * abs(h.y - 0.13)) - 0.0013);
  }
  void main() {
    int k = int(floor(vKind + 0.5));
    vec3 n = normalize(vN);
    float sun = sunOut(vWorld);
    float lit = step(0.12, dot(n, sun > 0.5 ? uSunTo : uKey));
    vec3 light = LIT[k];
    vec3 shade = SHADE[k];
    if (sun > 0.0) {
      float dusk = duskOf();
      vec3 day = DAY[k] * mix(vec3(1.0), vec3(1.05, 0.74, 0.56), dusk);
      light = mix(light, day, sun);
      shade = mix(shade, day * mix(vec3(0.42, 0.4, 0.52), vec3(0.42, 0.32, 0.36), dusk), sun);
    }
    vec3 col = mix(shade, light, lit);
    float glow = 0.3;
    if (k == ${K.BONE}) col = mask(col, vHead, lit);
    if (k == ${K.MARK}) {
      // Arasaka's ring and its three bars, in red.
      vec2 a = vAt / 0.86;
      float mark = min(abs(length(a) - 0.84) - 0.085, min(block(a, vec2(0.085, 0.5), 0.01), block(vec2(abs(a.x) - 0.36, a.y), vec2(0.085, 0.3), 0.01)));
      col = mix(col, mix(${ink("#e02a3a")}, ${ink("#ff3044")}, lit), in_(mark));
    } else if (k == ${K.JAW}) {
      col = dark_(col, max(abs(fract(vHead.y * 58.0) - 0.5) / 58.0 - 0.0011, abs(vHead.x) - 0.06));
    } else if (k == ${K.GLOW}) {
      // What burns in him, brighter as he wakes.
      float beat = 0.86 + 0.14 * sin(uTime * 2.1 + vWorld.y * 3.0);
      col = light * (0.35 + 0.95 * min(uEyes, 1.3)) * beat;
      glow = 1.0;
    } else if (k == ${K.EYE}) {
      col = mix(${ink("#2a0810")}, mix(${ink("#ff1c2c")} * 1.5, ${vec([1.5, 0.75, 0.66])}, in_(oval(vec2(abs(vHead.x) - 0.037, vHead.y - 0.1075), vec2(0.0046, 0.0032)))), min(uEyes, 1.0)) * max(1.0, uEyes);
      glow = min(uEyes, 1.0);
    }
    if (glow < 0.9) {
      // Lines where plates meet, and inside each, on the lit side, a thin
      // pale edge where it has been rubbed to metal.
      float px = fwidth(vInk);
      float w = max(0.0055, px * 0.7);
      float near_ = 1.0 - smoothstep(0.012, 0.045, px);
      if (k == ${K.PLATE} || k == ${K.MARK} || k == ${K.RED}) col = mix(col, light * 1.9 + 0.006, lit * near_ * (1.0 - smoothstep(-px, px, abs(vInk - w - 0.006) - 0.0045)) * 0.75);
      col = mix(col, ${INK}, (1.0 - smoothstep(w - px * 0.5, w + px * 0.5, vInk)) * (1.0 - smoothstep(0.03, 0.1, px)));
      // The sign's red on whatever turns that way, hard edged.
      if (sun < 0.5) {
        vec3 v = normalize(uCam - vWorld);
        vec3 to = normalize(uSign - vWorld);
        float d = 0.62 + 0.55 * dot(n, v) - max(dot(n, to), 0.0) * 1.15;
        col = mix(col, ${ink("#ff2a3c")}, in_(d) * (1.0 - smoothstep(0.16, 0.32, fwidth(d))) * (k == ${K.BONE} ? 0.75 : 0.95));
      }
    }
    col = cityFog(col, vWorld, glow);
    gl_FragColor = vec4(col, ${HEATED});
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const HULL = /* glsl */ `
  attribute float aPart;
  attribute vec3 aOut;
  uniform mat4 uParts[${PARTS.length}];
  uniform vec2 uScreen;
  void main() {
    mat4 m = modelMatrix * uParts[int(aPart + 0.5)];
    vec4 w = m * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewMatrix * w;
    vec3 n = mat3(projectionMatrix) * mat3(viewMatrix) * mat3(m) * aOut;
    float px = uScreen.y / 900.0 * mix(2.0, 0.6, smoothstep(10.0, 70.0, gl_Position.w));
    vec2 way = n.xy * uScreen;
    gl_Position.xy += way / max(length(way), 1e-5) * px * 2.0 / uScreen * gl_Position.w;
  }
`;

// ---- his light, and what he does to the ground ------------------------------------
// (Cards: 0 the red on the stone, 1 an eye's flare, 2 the ring that runs out
// from under him, 3 the broken stone, 4 dust, 5 the streak he comes down in.)
const PUFFS = 16;
function lightModel() {
  const position = [];
  const what = [];
  const index = [];
  const card = (kind, seed) => {
    const o = position.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      position.push(a, b, 0);
      what.push(kind, seed);
    }
    index.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  card(3, 0);
  card(0, 0);
  card(2, 0);
  for (let i = 0; i < PUFFS; i++) card(4, i);
  card(5, 0);
  card(1, 0);
  card(1, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("aWhat", new THREE.Float32BufferAttribute(what, 2));
  g.setIndex(index);
  return g;
}
const LIGHT_VERTEX = /* glsl */ `
  ${COMMON}
  attribute vec2 aWhat;
  uniform vec3 uFeet;
  uniform vec3 uEyeAt[2];
  uniform float uAge;
  uniform float uHigh;
  uniform float uEyes;
  varying vec2 vC;
  varying vec2 vWhat;
  varying vec3 vWorld;
  void main() {
    vC = position.xy;
    vWhat = aWhat;
    int kind = int(aWhat.x + 0.5);
    vec3 w = uFeet;
    if (kind == 0) w.xz += position.xy * 4.6;
    else if (kind == 2) w.xz += position.xy * 9.0;
    else if (kind == 3) w.xz += position.xy * 3.1;
    else {
      vec3 at = uFeet;
      vec2 size = vec2(1.0);
      if (kind == 1) { at = uEyeAt[int(aWhat.y + 0.5)]; size = vec2(1.05, 0.42); }
      else if (kind == 4) {
        // Thrown out low and all round, slowing, rising a little as it goes.
        float a = (aWhat.y + hash12(vec2(aWhat.y, 3.0)) * 0.7) / ${PUFFS}.0 * 6.2832;
        float out_ = (1.0 - exp(-max(uAge, 0.0) * 2.6)) * mix(1.9, 4.4, hash12(vec2(aWhat.y, 7.0)));
        size = vec2(mix(0.45, 1.0, hash12(vec2(aWhat.y, 9.0))) * (0.45 + 0.55 * (1.0 - exp(-max(uAge, 0.0) * 3.0))));
        at += vec3(cos(a) * out_, size.y * 0.62 + 0.24 * max(uAge, 0.0), sin(a) * out_);
      } else { at.y += uHigh + 9.0; size = vec2(1.15, 11.0); }
      vec3 to = normalize(uCam - at);
      vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), to));
      vec3 up = kind == 5 ? vec3(0.0, 1.0, 0.0) : cross(to, side);
      w = at + to * (kind == 1 ? 0.12 : 0.0) + side * position.x * size.x + up * position.y * size.y;
    }
    vWorld = w;
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }
`;
const LIGHT_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform vec3 uFeet;
  uniform float uAge;
  uniform float uHigh;
  uniform float uEyes;
  varying vec2 vC;
  varying vec2 vWhat;
  varying vec3 vWorld;
  float grit(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), f.x), f.y);
  }
  float in_(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }
  void main() {
    int kind = int(vWhat.x + 0.5);
    float sun = sunOut(vWorld);
    // (What lies on the court's floor ends where the steps go down.)
    if ((kind == 0 || kind == 2 || kind == 3) && vWorld.x < ${STEPS.toFixed(2)}) discard;
    vec2 g = vWorld.xz - uFeet.xz;
    vec4 o = vec4(0.0); // (colour already times its cover, and the cover)
    if (kind == 0) {
      float d = length(g) / 3.3 + (grit(g * 1.5) - 0.5) * 0.36 + (grit(g * 6.0) - 0.5) * 0.12;
      o.rgb = vec3(1.0, 0.035, 0.05) * (in_(d - 0.86) * 0.035 + in_(d - 0.5) * 0.06) * min(uEyes, 1.6) * (1.0 - sun);
    } else if (kind == 1) {
      float r = length(vC * vec2(1.0, 0.5));
      float strong = smoothstep(1.25, 2.4, uEyes);
      float line = in_(abs(vC.y) - 0.026 * (1.0 - abs(vC.x) / mix(0.24, 1.0, strong)));
      o.rgb = (vec3(1.0, 0.03, 0.05) * line * 0.75 + vec3(0.8, 0.35, 0.3) * in_(abs(vC.y) - 0.009 * (1.0 - abs(vC.x) / mix(0.12, 0.6, strong)))) * min(uEyes, 2.0) * mix(1.0, 0.55, sun) * (1.0 - smoothstep(60.0, 120.0, distance(uCam, vWorld)));
    } else if (kind == 2) {
      // Two rings, the first thin and white.
      float r = length(g) + (grit(g * 2.0) - 0.5) * 0.5;
      float at = 9.0 * (1.0 - exp(-max(uAge, 0.0) * 4.2));
      float gone = step(0.0, uAge) * (1.0 - smoothstep(0.15, 0.75, uAge));
      o.rgb = (vec3(1.0, 0.85, 0.8) * in_(abs(r - at) - 0.13) + vec3(0.9, 0.08, 0.08) * in_(abs(r - at * 0.86) - 0.3)) * gone * 0.8;
    } else if (kind == 3) {
      if (uAge < 0.0) discard;
      // Stone broken in spokes from where he hit, and a dish of black.
      float r = length(g);
      float a = atan(g.y, g.x);
      float spoke = 9.0;
      float cell = floor(a / 6.2832 * spoke + 0.5);
      float lean = (hash12(vec2(cell, 1.0)) - 0.5) * 0.4 + (grit(vec2(r * 3.0, cell * 5.0)) - 0.5) * 0.35;
      float off = abs(a / 6.2832 * spoke - cell - lean) / spoke * 6.2832 * r;
      float reach = mix(1.5, 2.9, hash12(vec2(cell, 4.0)));
      float crack = in_(max(off - 0.055 * (1.0 - r / reach), r - reach));
      float ring = in_(abs(r - 1.02 - 0.24 * grit(vec2(a * 3.0, 2.0))) - 0.026) * step(0.35, grit(vec2(a * 4.0, 7.0)));
      float dish = in_(r - 0.72 - 0.22 * grit(vec2(a * 2.3, 5.0)));
      float dark = max(max(crack, ring), dish * 0.7);
      vec3 heat = vec3(0.9, 0.08, 0.05) * crack * (0.9 * exp(-uAge * 0.8) + 0.12 * (1.0 - sun)) * (1.0 - r / 3.0);
      o = vec4(${ink("#080a14")} * dark + heat, dark);
    } else if (kind == 4) {
      float life = uAge / mix(0.8, 1.7, hash12(vec2(vWhat.y, 11.0)));
      if (uAge < 0.0 || life > 1.0) discard;
      vec2 c = vC * 1.15;
      float torn = length(c) + (grit(c * 2.6 + vWhat.y * 7.0 + vec2(0.0, -uAge * 0.7)) - 0.5) * 0.75;
      float body = in_(torn - 0.82 * (1.0 - life * life));
      vec2 lean = c + vec2(0.22, -0.26);
      float light = in_(length(lean) + (grit(c * 2.6 + vWhat.y * 7.0) - 0.5) * 0.7 - 0.5 * (1.0 - life));
      vec3 low = mix(${ink("#4a3346")}, ${ink("#a39a86")}, sun);
      vec3 high = mix(${ink("#b8656b")}, ${ink("#d9cfb2")}, sun);
      o = vec4(mix(low, high, light) * body, body) * 0.92;
    } else {
      if (uHigh <= 0.0 || uAge >= 0.0) discard;
      float w = abs(vC.x) - 0.5 * (1.0 - vC.y) * (0.6 + 0.4 * grit(vec2(vC.x * 9.0, vWorld.y * 0.5)));
      o.rgb = vec3(1.0, 0.06, 0.1) * in_(w) * 0.5 + vec3(1.0, 0.8, 0.8) * in_(abs(vC.x) - 0.12 * (1.0 - vC.y)) * 0.6;
    }
    if (max(o.a, max(o.r, max(o.g, o.b))) < 0.004) discard;
    gl_FragColor = o;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** `waits`: he is not there until `arrive`; or he has always been. */
/** (`spot`: somewhere else than at the head of Arasaka's steps: { at, faces }.) */
export function createSmasher(scene, shared, { reduced = false, waits = false, reflectLayer = 2, spot = SMASHER } = {}) {
  const parts = PARTS.map(() => new THREE.Matrix4());
  const feet = new THREE.Vector3(...spot.at);
  const eyeAt = [new THREE.Vector3(), new THREE.Vector3()];
  const uniforms = {
    ...shared,
    uParts: { value: parts },
    uKey: { value: new THREE.Vector3(-0.62, 0.66, 0.42).normalize() },
    uSign: { value: new THREE.Vector3(40.4, 13, -490) },
    uScreen: { value: new THREE.Vector2(1440, 900) },
    uEyes: { value: 1 },
    uEyeAt: { value: eyeAt },
    uFeet: { value: feet.clone().setY(feet.y + 0.02) },
    uAge: { value: 60 },
    uHigh: { value: 0 },
  };
  const geometry = smasherModel();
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
  line.onBeforeRender = (renderer) => renderer.getDrawingBufferSize(uniforms.uScreen.value);
  const light = new THREE.Mesh(lightModel(), new THREE.ShaderMaterial({
    uniforms,
    vertexShader: LIGHT_VERTEX,
    fragmentShader: LIGHT_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -4,
  }));
  drawn.name = drawn.material.name = "smasher";
  line.name = line.material.name = "smasher_line";
  light.name = light.material.name = "smasher_light";
  drawn.layers.enable(reflectLayer);
  const body = new THREE.Group();
  body.name = "smasher_body";
  body.position.copy(feet);
  body.rotation.y = spot.faces;
  body.add(drawn, line);
  const group = new THREE.Group();
  group.name = "smasher_spot";
  group.add(body, light);
  group.traverse((o) => { o.frustumCulled = false; });
  scene.add(group);

  let since = waits ? null : 60; // seconds since he stepped off
  let before = null;
  let court = false;
  let away = false;
  let [yaw, nod, aim] = [0, 0, 0];
  const mark = new THREE.Vector3(0, 1.6, 6);
  const back = new THREE.Matrix4();
  const pose = () => {
    const t = since ?? 0;
    const now = arrivalAt(Math.max(t, 0));
    uniforms.uAge.value = t - FALL;
    uniforms.uHigh.value = now.high;
    uniforms.uEyes.value = now.eyes * (1 + 0.35 * aim);
    const breath = reduced ? 0 : Math.sin(shared.uTime.value * 1.15);
    poseOf(parts, { ...now, yaw: yaw * (1 - now.bowed), nod: nod * (1 - now.bowed), aim, mark, breath });
    body.updateMatrixWorld();
    for (const i of [0, 1]) eyeAt[i].set((i ? -1 : 1) * 0.037 * SKULL, FACE[1] + 0.1075 * SKULL, FACE[2] + 0.096 * SKULL).applyMatrix4(parts[P.head]).applyMatrix4(body.matrixWorld);
  };
  pose();
  return {
    group,
    at: spot.at,
    /** Whether he is there, and how long since he stepped off the tower. */
    get here() {
      return since !== null;
    },
    get since() {
      return since;
    },
    /** Whether the court is there for him to come to. */
    get ready() {
      return court;
    },
    /** Not to be seen, whether he is there or not (inside/court.js has him). */
    set away(is) {
      away = is;
    },
    /** He comes, in `lead` seconds (under nothing: he already has). Once. */
    arrive(lead = 0) {
      if (since === null) since = reduced ? 60 : -lead;
    },
    /** `there`: whether the court he stands in is in the city yet. */
    update(there = true) {
      court = there;
      const eye = shared.uCam.value;
      const clock = shared.uTime.value;
      const dt = before === null ? 0 : clamp(clock - before, 0, 0.1);
      before = clock;
      if (since !== null) since += dt;
      group.visible = court && !away && since !== null && since >= 0 && eye.distanceTo(feet) < FAR;
      if (!group.visible) return;
      // Whoever is looking at him, in his own frame.
      mark.copy(eye).applyMatrix4(back.copy(body.matrixWorld).invert());
      const far = Math.hypot(mark.x, mark.z);
      const turn = Math.atan2(mark.x, mark.z);
      const seen = far < 34 && Math.abs(turn) < 2;
      const ease = 1 - Math.exp(-dt * 2.6);
      yaw += ((seen ? clamp(turn, -1.05, 1.05) : 0.5 * Math.sin(clock * 0.23)) - yaw) * ease;
      nod += ((seen ? clamp(-Math.atan2(mark.y - 2.7, far), -0.32, 0.42) : 0.05) - nod) * ease;
      const close = since > RISE[1] + 2.5 && Math.abs(turn) < 1.15 && far < (aim > 0.5 ? 8.6 : 7.2);
      aim += ((close ? 1 : 0) - aim) * (1 - Math.exp(-dt * (close ? 5 : 2)));
      if (aim < 0.002) aim = 0;
      pose();
    },
    dispose() {
      scene.remove(group);
      geometry.dispose();
      light.geometry.dispose();
      for (const mesh of [drawn, line, light]) mesh.material.dispose();
    },
  };
}
