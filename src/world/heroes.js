// src/world/heroes.js: Bram and Oona on the roof over the avenue.
//
// They sit side by side on the parapet, legs over, their faces to
// the moon that hangs east of the city. He nurses a cup, she has a scarf
// that will not lie down; now and then she looks round at him, and he back.
//
// Painted as the crowd is (crowd-cel.js): each thing one colour in the
// moon's light and one out of it, a hard edge between the two, and a dark
// line round every piece (the same mesh once more, inside out and a line's
// width larger). The string of lamps behind them is the second light, a thin
// amber rim. The faces are drawn on: eyes, brows, nose, mouth and his beard
// are shapes laid on the head in the shader, so they stay flat and sharp.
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

// In the light; its shadow is shadowOf it unless a second is given.
const PAINT = {
  SKIN_B: ["#b9805c"], FACE_B: ["#b9805c"], SKIN_O: ["#83503a"], FACE_O: ["#83503a"],
  KNIT: ["#c98a2b"], PHONES: ["#39415c"], VEST: ["#5f7d3a"], CREAM: ["#ddd3bb"], RUST: ["#8d452b"], BOOT: ["#33303c"],
  HAIR: ["#33293f", "#15111f"], COPPER: ["#e08a4c"], CORAL: ["#e8604c"], PLUM: ["#5b2c56"], SCARF: ["#1fa295"],
  WALL: ["#34405a"], STEEL: ["#6c7890"], CAN: ["#d8a13a"], FLASK: ["#b8433c"], BULB: ["#ffd48a", "#ffd48a"], WIRE: ["#1a1d2c"],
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
  // The scarf's loose end runs with the wind, more the further out it is.
  vec3 blown(vec3 p) {
    if (int(aPart + 0.5) != ${P.scarf}) return p;
    float out_ = max(-p.z - 0.07, 0.0);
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
  void main() {
    vKind = aKind;
    vHead = position - (int(aPart + 0.5) == ${P.headB} ? vec3(${[SEAT.B, ...HEAD.B].map((v) => v.toFixed(4)).join(", ")}) : vec3(${[SEAT.O, ...HEAD.O].map((v) => v.toFixed(4)).join(", ")}));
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
  vec3 bramFace(vec3 col, vec2 p, float lit) {
    vec2 m = vec2(abs(p.x), p.y);
    vec3 beard = mix(${ink("#1d1420")}, ${ink("#4a2d24")}, lit);
    // The beard: up the jaw to the ears, a bar over the lip, clear of the mouth.
    float d = p.y - 0.052 - 0.9 * max(m.x - 0.04, 0.0) + 0.012 * (1.0 - smoothstep(0.0, 0.03, m.x));
    d = min(d, stroke(m, vec2(0.0, 0.0675), vec2(0.026, 0.0635), 0.0058));
    d = min(d, stroke(m, vec2(0.026, 0.0635), vec2(0.034, 0.04), 0.0062));
    d = max(d, -oval(p - vec2(0.0, 0.051), vec2(0.019, 0.0058)));
    col = mix(col, beard, in_(d));
    col = mix(col, ${INK}, in_(stroke(p, vec2(-0.016, 0.0515), vec2(0.017, 0.053), 0.0014)));
    col = eye(col, vec2(m.x - 0.036, p.y - 0.116), vec2(0.0155, 0.0082), 0.02, uBlink.x, ${ink("#7a5a2c")}, ${ink("#dfe3ee")});
    col = mix(col, ${ink("#2a1a1c")}, in_(stroke(m, vec2(0.018, 0.1335), vec2(0.054, 0.1385), 0.0042)));
    return mix(col, ${ink("#5a3428")}, in_(stroke(p, vec2(0.011, 0.082), vec2(-0.008, 0.0795), 0.0014)));
  }
  vec3 oonaFace(vec3 col, vec2 p, float lit) {
    vec2 m = vec2(abs(p.x), p.y);
    col = eye(col, vec2(m.x - 0.034, p.y - 0.1), vec2(0.0165, 0.0108), 0.16, uBlink.y, ${ink("#c9903a")}, ${ink("#e9ebf4")});
    col = mix(col, ${INK}, in_(stroke(m, vec2(0.049, 0.108), vec2(0.057, 0.113), 0.0016)));
    col = mix(col, ${ink("#21151f")}, in_(stroke(m, vec2(0.018, 0.1245), vec2(0.052, 0.13), 0.0024)));
    // Freckles, three a side, and a full mouth.
    for (int i = 0; i < 3; i++) col = mix(col, ${ink("#4f2a22")}, in_(length(m - vec2(0.03 + 0.011 * float(i), 0.076 + 0.005 * float(i == 1))) - 0.0016));
    col = mix(col, mix(${ink("#4d1c2a")}, ${ink("#a83f46")}, lit), in_(oval(p - vec2(0.0, 0.0405), vec2(0.0165, 0.0062))));
    col = mix(col, ${INK}, in_(stroke(p, vec2(-0.018, 0.0425), vec2(0.018, 0.043), 0.0012)));
    return mix(col, ${ink("#47261f")}, in_(stroke(p, vec2(0.009, 0.0705), vec2(-0.007, 0.0685), 0.0013)));
  }

  void main() {
    int k = int(floor(vKind + 0.5));
    vec3 n = normalize(vN);
    float l = dot(n, uMoonAt);
    float lit = in_(0.12 - l);
    vec3 col = mix(SHADE[k], LIT[k], lit);
    if (k == ${K.KNIT}) col = mix(col, SHADE[k], 0.55 * in_(abs(fract(atan(vHead.x, vHead.z) * 4.4563) - 0.5) - 0.07));
    if (vHead.z > 0.0) {
      if (k == ${K.FACE_B}) col = bramFace(col, vHead.xy, lit);
      if (k == ${K.FACE_O}) col = oonaFace(col, vHead.xy, lit);
    }
    if (k != ${K.BULB}) {
      // The lamps behind: a thin hard rim, on what turns from the eye.
      vec3 v = normalize(uCam - vWorld);
      float rim = in_(0.66 + dot(n, v) - max(dot(n, normalize(uLampAt - vWorld)), 0.0) * 1.1);
      col = mix(col, ${ink("#ffb45e")}, rim * (k == ${K.WALL} || k == ${K.WIRE} ? 0.25 : 0.85));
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
      torsoB: [0.035 + 0.012 * w(6), 0, -0.05],
      headB: [-0.13 + 0.05 * he - 0.12 * sip + 0.015 * w(6, 0.1), 0.1 + 0.62 * he, -0.03],
      armBR: [-0.3 * sip, 0, 0], foreBR: [-0.95 * sip, 0.12 * sip, 0],
      shinBL: [0.03 * w(3), 0, 0], shinBR: [0.03 * w(3, 0.4), 0, 0],
      torsoO: [0.03 + 0.014 * w(7, 0.3), 0, 0.085],
      headO: [-0.15 + 0.06 * she + 0.015 * w(7, 0.4), -0.08 - 0.78 * she, 0.06 + 0.05 * she],
      shinOL: [0.2 * w(9), 0, 0], shinOR: [0.05 + 0.03 * w(4), 0, 0],
      scarf: [0.05 * w(5), 0.12 * w(3, 0.2), 0],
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
