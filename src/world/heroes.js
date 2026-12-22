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
// width larger). The neon behind them is the second light, a thin hard rim:
// green on him, magenta on her. The faces are drawn on: eyes, brows and
// mouths, the implant lines on his temples, are shapes laid on the head in
// the shader, so they stay flat and sharp.
//
// Two draws, and none from further off than anyone could make them out.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { pot, shadowOf } from "./cel-paint.js";
import { MOONS } from "./painted-sky.js";
import { HEAD, JOINTS, K, KINDS, P, PART_COUNT, SEAT, heroesModel } from "./heroes-model.js";

/** The parapet's top, as the kit draws it: a metre over the roof, its face
 *  to the avenue at x -14. */
export const PERCH = [-14.27, 24, -63];
const FAR = 150;

// In the moon's light, and out of it. It turns skin and hair blue.
const PAINT = {
  SKIN_D: ["#a9786a", "#3f3558"], FACE_D: ["#a9786a", "#3f3558"], HAIR_D: ["#3a2b38", "#120d1c"],
  SKIN_L: ["#e6dcea", "#8390cf"], FACE_L: ["#e6dcea", "#8390cf"], HAIR_L: ["#dcdcf6", "#8d84cf"],
  YELLOW: ["#f2e20c", "#8f6212"], BAND: ["#dfe9ea", "#7c8a9c"], PANEL: ["#5e8085", "#2c3d50"], TROUSER: ["#33233a", "#170f22"], SHIRT: ["#262233", "#110e1b"], BOOT: ["#3a3444", "#17131f"],
  WHITE: ["#eceaf6", "#8f8fc4"], HOOD: ["#2c2740", "#131022"], TOP: ["#35304a", "#171326"], LEG: ["#4a4362", "#221c36"], RED: ["#e2393c", "#7c1730"],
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
  void main() {
    vHer = step(0.0, position.x);
    vKind = aKind;
    vHead = position - (int(aPart + 0.5) == ${P.headD} ? vec3(${[SEAT.D, ...HEAD.D].map((v) => v.toFixed(4)).join(", ")}) : vec3(${[SEAT.L, ...HEAD.L].map((v) => v.toFixed(4)).join(", ")}));
    mat4 m = modelMatrix * uParts[int(aPart + 0.5)];
    vec4 w = m * vec4(blown(position), 1.0);
    vWorld = w.xyz;
    vN = mat3(m) * normal;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform vec3 uMoonAt;
  uniform vec3 uLampAt;
  uniform vec2 uBlink;
  varying float vKind;
  varying vec3 vHead;
  varying vec3 vWorld;
  varying vec3 vN;
  varying float vHer;
  const vec3 LIT[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][0])).join(", ")});
  const vec3 SHADE[${KINDS.length}] = vec3[](${KINDS.map((k) => (PAINT[k][1] ? ink(PAINT[k][1]) : vec(pot(shadowOf(PAINT[k][0]))))).join(", ")});

  float in_(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }
  float oval(vec2 p, vec2 r) { return (length(p / r) - 1.0) * min(r.x, r.y); }
  float stroke(vec2 p, vec2 a, vec2 b, float w) {
    vec2 d = b - a;
    return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)) - w;
  }
  // An eye: its white, its iris, a glint, and the heavy line of its lid.
  // open: 1, or 0 shut. up: how far its outer corner lifts.
  vec3 eye(vec3 col, vec2 p, vec2 r, float up, float open, vec3 iris, vec3 white) {
    p.y -= up * p.x;
    float d = max(oval(p, r), p.y - r.y * (1.5 * open - 0.75));
    vec2 q = p - vec2(-0.001, 0.0005);
    vec3 in_eye = mix(white, iris, in_(oval(q, vec2(r.y * 0.92, r.y * 1.05))));
    in_eye = mix(in_eye, ${INK}, in_(oval(q, vec2(r.y * 0.42, r.y * 0.55))));
    in_eye = mix(in_eye, ${ink("#f4f7ff")}, in_(oval(q - vec2(0.003, 0.0035), vec2(0.0021))));
    col = mix(col, in_eye, in_(d) * step(0.25, open));
    float lid = r.y * (1.5 * open - 0.75) * (1.0 - 0.75 * pow(p.x / r.x, 2.0));
    return mix(col, ${INK}, in_(max(abs(p.y - lid) - 0.0022 - 0.0012 * p.x / r.x, abs(p.x) - r.x * 1.1)));
  }
  vec3 davidFace(vec3 col, vec2 p, float lit) {
    vec2 m = vec2(abs(p.x), p.y);
    col = eye(col, vec2(m.x - 0.034, p.y - 0.112), vec2(0.0165, 0.0094), 0.1, uBlink.x, ${ink("#7d5136")}, ${ink("#e4e6f0")});
    // Straight heavy brows, low at the nose.
    col = mix(col, ${ink("#1d131c")}, in_(stroke(m, vec2(0.014, 0.1285), vec2(0.05, 0.1405), 0.0036)));
    col = mix(col, ${ink("#1d131c")}, in_(stroke(m, vec2(0.05, 0.1405), vec2(0.06, 0.137), 0.0022)));
    col = mix(col, ${INK}, in_(stroke(p, vec2(-0.015, 0.0445), vec2(0.017, 0.0465), 0.0014)));
    col = mix(col, mix(SHADE[${K.FACE_D}], LIT[${K.FACE_D}], 0.0), in_(oval(p - vec2(0.001, 0.0365), vec2(0.011, 0.0022))));
    return mix(col, ${ink("#4b2f3a")}, in_(stroke(p, vec2(0.009, 0.077), vec2(-0.006, 0.0745), 0.0013)));
  }
  // His temples: shaved to grey, three pale lines of an implant stepping up
  // and back over the ear. (p: how far forward, and up.)
  vec3 davidSide(vec3 col, vec2 p, float lit) {
    float shaved = max(0.088 + 0.5 * max(p.x - 0.012, 0.0) - p.y, p.x - 0.056 - 0.25 * (p.y - 0.13));
    col = mix(col, mix(${ink("#2b2740")}, ${ink("#80788c")}, lit), in_(shaved));
    float d = 1.0;
    for (int i = 0; i < 3; i++) {
      vec2 q = p - vec2(-0.013, 0.014) * float(i);
      d = min(d, stroke(q, vec2(0.034, 0.129), vec2(0.014, 0.137), 0.0026));
      d = min(d, stroke(q, vec2(0.014, 0.137), vec2(0.004, 0.156), 0.0026));
      d = min(d, stroke(q, vec2(0.004, 0.156), vec2(-0.022, 0.163), 0.0026));
    }
    col = mix(col, ${INK}, in_(d - 0.0014));
    return mix(col, mix(${ink("#8f9bbd")}, ${ink("#e3e8ee")}, lit), in_(d));
  }
  vec3 lucyFace(vec3 col, vec2 p, float lit) {
    vec2 m = vec2(abs(p.x), p.y);
    // Red round the eye, out past its corner, then the eye.
    vec2 q = vec2(m.x - 0.034, p.y - 0.099);
    vec2 r = q - vec2(0.0025, 0.2 * q.x - 0.0012);
    col = mix(col, ${ink("#e0303f")}, in_(min(oval(r, vec2(0.0205, 0.0142)), stroke(m, vec2(0.048, 0.1035), vec2(0.0625, 0.1105), 0.0026))));
    col = eye(col, q, vec2(0.0172, 0.0116), 0.2, uBlink.y, ${ink("#6f8fb4")}, ${ink("#f1f1fa")});
    col = mix(col, ${INK}, in_(stroke(m, vec2(0.049, 0.1085), vec2(0.06, 0.115), 0.0018)));
    col = mix(col, ${ink("#8d86c8")}, in_(stroke(m, vec2(0.018, 0.1225), vec2(0.05, 0.1285), 0.0017)));
    col = mix(col, mix(${ink("#8f3a62")}, ${ink("#ee6a5e")}, lit), in_(oval(p - vec2(0.0, 0.0385), vec2(0.0125, 0.0054))));
    col = mix(col, ${INK}, in_(stroke(p, vec2(-0.0135, 0.0402), vec2(0.0135, 0.0406), 0.0011)));
    return mix(col, ${ink("#9b7ea8")}, in_(stroke(p, vec2(0.006, 0.0665), vec2(-0.004, 0.065), 0.0011)));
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

  void main() {
    int k = int(floor(vKind + 0.5));
    vec3 n = normalize(vN);
    float l = dot(n, uMoonAt);
    float lit = in_(0.12 - l);
    vec3 col = mix(SHADE[k], LIT[k], lit);
    if (k == ${K.FACE_D}) {
      if (vHead.z > 0.0) col = davidFace(col, vHead.xy, lit);
      if (abs(vHead.x) > 0.035 || vHead.z < 0.0) col = davidSide(col, vHead.zy, lit);
    }
    if (k == ${K.FACE_L} && vHead.z > 0.0) col = lucyFace(col, vHead.xy, lit);
    if (k == ${K.HAIR_L}) col = lucyHair(col, vHead, lit);
    if (k != ${K.BULB}) {
      // The neon behind: a thin hard rim, on what turns from the eye.
      vec3 v = normalize(uCam - vWorld);
      float rim = in_(0.66 + dot(n, v) - max(dot(n, normalize(uLampAt - vWorld)), 0.0) * 1.1);
      bool theirs = k < ${K.WALL};
      vec3 neon = mix(${ink("#52ff8e")}, ${ink("#ff3fd8")}, vHer);
      col = mix(col, theirs ? neon : ${ink("#ffb45e")}, rim * (theirs ? 1.0 : 0.25));
    }
    col = cityFog(col, vWorld, k == ${K.BULB} ? 1.0 : 0.3);
    gl_FragColor = vec4(col, 1.0);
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

const ROUND = 23; // seconds, the whole of it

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

export function createHeroes(scene, shared, { reduced = false } = {}) {
  const geometry = heroesModel();
  const parts = Array.from({ length: PART_COUNT }, () => new THREE.Matrix4());
  const { azimuth, elevation } = MOONS.east;
  const uniforms = {
    ...shared,
    uParts: { value: parts },
    uClock: { value: 0 },
    uWind: { value: reduced ? 0 : 1 },
    uBlink: { value: new THREE.Vector2(1, 1) },
    uMoonAt: { value: new THREE.Vector3(Math.cos(azimuth), Math.tan(elevation) + 0.35, Math.sin(azimuth)).normalize() },
    uLampAt: { value: new THREE.Vector3() },
    uScreen: { value: new THREE.Vector2(1440, 900) },
  };
  const figures = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT }));
  const line = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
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
  group.position.set(...PERCH);
  group.rotation.y = Math.PI / 2;
  group.add(figures, line);
  scene.add(group);
  group.updateMatrixWorld(true);
  uniforms.uLampAt.value.set(0, 1.3, -0.62).applyMatrix4(group.matrixWorld);

  const turn = new THREE.Matrix4();
  const euler = new THREE.Euler(0, 0, 0, "YXZ");
  const pose = (clock) => {
    const { turns, eyes } = poseAt(clock);
    for (const [name, [[x, y, z], from]] of Object.entries(JOINTS)) {
      const m = parts[P[name]].makeTranslation(x, y, z);
      const r = turns[name];
      if (r) m.multiply(turn.makeRotationFromEuler(euler.set(...r)));
      m.multiply(turn.makeTranslation(-x, -y, -z));
      if (from) m.premultiply(parts[P[from]]);
    }
    uniforms.uBlink.value.fromArray(eyes);
  };
  pose(0);
  return {
    group,
    update() {
      group.visible = shared.uCam.value.distanceTo(group.position) < FAR;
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
