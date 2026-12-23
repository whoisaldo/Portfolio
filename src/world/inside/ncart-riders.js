// src/world/inside/ncart-riders.js: everybody else in the carriage: five in
// suits with a chip behind the ear, asleep on their feet or on their way to it,
// and the ones nobody would bother to rob. One draw and its line.
//
// Each is four parts: what stands still, the head, the arms, and the mark that
// hangs over whoever Lucy is after: blue while they sleep, red while they do
// not. Where they are and how awake is a list the shader has.
import * as THREE from "three";
import { COMMON } from "../glsl.js";
import { HEATED, heatTable } from "../body-heat.js";
import { skull } from "../crew-model.js";
import { STROKES } from "../heroes.js";
import { ball, box, head, limb, sheet, wrap } from "../heroes-model.js";
import { BODIES, arrived, standIn } from "../stand-in.js";
import { ink } from "./kit.js";
import { RIDERS } from "./ncart-places.js";

const KINDS = ["SKIN", "FACE", "HAIR", "COAT", "SHIRT", "LEGS", "SHOE", "CASE", "CHROME", "CHIP", "MARKER", "STRAP"];
const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const N = RIDERS.length;
const LOOKS = [
  // skin, hair, coat, legs
  ["#e6b496", "#2a2430", "#5a68a0", "#454e7c"], ["#c98f6e", "#1c1822", "#8a3a5c", "#5a3a58"], ["#f0c8b0", "#c8a24a", "#5c6580", "#474e66"], ["#8e5e48", "#14101a", "#6f7ca4", "#4c5678"], ["#e8bca0", "#7a3a2a", "#48579a", "#38447c"],
  ["#e0b298", "#b8b4c8", "#8a5a3a", "#3a3444"], ["#d8a284", "#ff4fa0", "#2fa08a", "#3a3f66"], ["#a87458", "#2a2028", "#e08a2a", "#3f4c70"], ["#e6b496", "#4a3428", "#c8742a", "#3c4460"], ["#c89a80", "#8a8698", "#5c4a6e", "#322c44"],
];
const dark = (hex, k = 0.42) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k + [14, 10, 34][(i - 1) / 2]).toString(16).padStart(2, "0")).join("")}`;

function rider(m, i, { sits, what }) {
  const p = (part) => i * 4 + part;
  const suit = what === "suit";
  // (Sat, all of it over the hips is so much lower.)
  const y = sits ? -0.44 : 0;
  const z = sits ? -0.06 : 0;
  for (const s of [1, -1]) {
    if (sits) {
      const wide = i % 3 === 1 ? 0.17 : 0.11;
      limb(m, K.LEGS, p(0), [[s * 0.085, 0.585, -0.05, 0.095, 0.085], [s * (wide - 0.01), 0.59, 0.2, 0.082], [s * wide, 0.57, 0.38, 0.07], [s * wide, 0.5, 0.43, 0.064], [s * wide, 0.28, 0.4, 0.055], [s * wide, 0.09, 0.38, 0.056]], 11, true);
      limb(m, K.SHOE, p(0), [[s * wide, 0.05, 0.33, 0.044, 0.048], [s * (wide + 0.008), 0.045, 0.45, 0.047, 0.042], [s * (wide + 0.016), 0.032, 0.56, 0.032, 0.024]], 9, true);
    } else {
      limb(m, K.LEGS, p(0), [[s * 0.082, 0.96, 0, 0.098], [s * 0.1, 0.72, 0.01, 0.083], [s * 0.106, 0.5, 0.016, 0.066], [s * 0.112, 0.1, -0.012, 0.056]], 11);
      limb(m, K.SHOE, p(0), [[s * 0.112, 0.05, -0.06, 0.044, 0.048], [s * 0.118, 0.045, 0.07, 0.047, 0.042], [s * 0.126, 0.032, 0.18, 0.032, 0.024]], 9, true);
    }
  }
  // A jacket, open on a shirt; or a coat, or whatever they have.
  limb(m, suit ? K.SHIRT : K.COAT, p(0), [[0, 0.98 + y, z, 0.15, 0.105], [0, 1.16 + y, z, 0.148, 0.108], [0, 1.34 + y, z, 0.168, 0.115], [0, 1.44 + y, z - 0.004, 0.13, 0.085], [0, 1.49 + y, z - 0.004, 0.07, 0.065]], 16);
  if (suit) wrap(m, K.COAT, p(0), [0, z], [[(sits ? 1.0 : 0.82) + y, 0.182, 0.138], [1.16 + y, 0.166, 0.124], [1.35 + y, 0.192, 0.134], [1.45 + y, 0.175, 0.108], [1.5 + y, 0.09, 0.08]], 0.3, 0.018);
  else limb(m, K.COAT, p(0), [[0, (sits ? 0.96 : 0.7) + y, z, 0.18, 0.14], [0, 1.2 + y, z, 0.168, 0.128], [0, 1.4 + y, z, 0.182, 0.122], [0, 1.47 + y, z, 0.1, 0.09]], 14);
  limb(m, K.SKIN, p(0), [[0, 1.46 + y, z, 0.05], [0, 1.58 + y, z + 0.012, 0.047]], 10);
  // Hands in the lap, on a case, round a strap, on a phone.
  const way = !sits ? [[[-0.27, 1.6 + y, 0.06], [-0.2, 1.82 + y, 0.1]], [[0.27, 1.14, -0.03], [0.2, 0.96, 0.09]]]
    : what === "kid" ? [[[-0.25, 1.1 + y, 0.02], [-0.06, 1.14 + y, 0.27]], [[0.25, 1.1 + y, 0.02], [0.06, 1.14 + y, 0.27]]]
      : [[[-0.25, 1.12 + y, -0.01], [-0.09, 1.05 + y, 0.22]], [[0.25, 1.12 + y, -0.01], [0.08, 1.06 + y, 0.24]]];
  for (const [s, [e, w]] of [[-1, way[0]], [1, way[1]]]) {
    limb(m, K.COAT, p(2), [[s * 0.18, 1.41 + y, z, 0.07], [(s * 0.2 + e[0]) / 2, (1.38 + y + e[1]) / 2, (z + e[2]) / 2, 0.066], [...e, 0.056]], 11, true);
    limb(m, K.COAT, p(2), [[...e, 0.056], [(e[0] + w[0]) / 2, (e[1] + w[1]) / 2, (e[2] + w[2]) / 2, 0.052], [...w, 0.041]], 11, true);
    limb(m, K.SHIRT, p(2), [[...w, 0.0425], [...w.map((v, q) => v + (w[q] - e[q]) * 0.08), 0.0425]], 10);
    limb(m, K.SKIN, p(2), [[...w.map((v, q) => v + (w[q] - e[q]) * 0.08), 0.032, 0.026], [...w.map((v, q) => v + (w[q] - e[q]) * 0.28), 0.04, 0.024], [...w.map((v, q) => v + (w[q] - e[q]) * 0.46), 0.028, 0.016]], 8, true);
  }
  if (!sits) {
    // A strap of their own, from the rail.
    limb(m, K.STRAP, p(0), [[-0.2, 1.93, 0.1, 0.012, 0.006], [-0.2, 2.42, 0.1, 0.012, 0.006]], 5);
    limb(m, K.STRAP, p(0), Array.from({ length: 9 }, (_, q) => [-0.2, 1.87 + 0.065 * Math.cos((q / 8) * Math.PI * 2), 0.1 + 0.065 * Math.sin((q / 8) * Math.PI * 2), 0.011]), 6);
  }
  if (i === 1 || i === 3) {
    box(m, K.CASE, p(0), [-0.2, 0.655, 0.12], [0.2, 0.93, 0.2]);
    limb(m, K.CHROME, p(0), [[-0.05, 0.93, 0.16, 0.009], [-0.045, 0.965, 0.16, 0.009], [0.045, 0.965, 0.16, 0.009], [0.05, 0.93, 0.16, 0.009]], 5);
  } else if (what === "kid") box(m, K.CHROME, p(2), [-0.045, 1.15 + y, 0.31], [0.045, 1.29 + y, 0.32]);
  // The head.
  const [hy, hz] = [1.545 + y, z + 0.03];
  head(m, K.FACE, p(1), [0, hy, hz], skull(0.076, 0.094, 1), [0.061, 0.074, 0.121, 0.022, 0.0118], 26, 2);
  for (const s of [1, -1]) ball(m, K.SKIN, p(1), [s * 0.078, hy + 0.09, hz - 0.01], [0.011, 0.026, 0.017], 7);
  if (what === "worker") {
    limb(m, K.COAT, p(1), [[0, hy + 0.135, hz - 0.004, 0.084, 0.1], [0, hy + 0.2, hz - 0.006, 0.085, 0.1], [0, hy + 0.25, hz - 0.012, 0.05, 0.062]], 14);
    limb(m, K.COAT, p(1), [[0, hy + 0.146, hz + 0.07, 0.064, 0.01], [0, hy + 0.138, hz + 0.15, 0.05, 0.007]], 8);
  } else {
    // To a hairline, and combed over from a parting.
    const s = i % 2 ? 1 : -1;
    ball(m, K.HAIR, p(1), [0, hy + 0.148, hz - 0.004], [0.089, 0.113, 0.112], 18, 0.5, 1);
    ball(m, K.HAIR, p(1), [0, hy + 0.12, hz - 0.036], [0.087, 0.1, 0.088], 14, 0.34, 0.7);
    limb(m, K.HAIR, p(1), [[s * 0.05, hy + 0.225, hz + 0.05, 0.03, 0.024], [s * 0.01, hy + 0.206, hz + 0.092, 0.034, 0.02], [s * -0.045, hy + 0.17, hz + 0.082, 0.03, 0.016], [s * -0.082, hy + 0.125, hz + 0.04, 0.014, 0.012]], 9, true);
    if (what === "kid") for (const [a, b] of [[-0.05, 0.05], [0, 0.07], [0.05, 0.05], [-0.04, -0.03], [0.04, -0.03]]) limb(m, K.HAIR, p(1), [[a, hy + 0.21, hz + b * 0.8, 0.034], [a * 1.5, hy + 0.31, hz + b * 1.2, 0.006]], 6);
  }
  if (i % 2 === 0 || what === "coat") limb(m, K.HAIR, p(1), [[0, hy + 0.17, hz - 0.045, 0.084, 0.07], [0, hy + 0.06, hz - 0.055, 0.08, 0.05], [0, hy + (what === "coat" ? -0.05 : 0.02), hz - 0.05, 0.066, 0.034]], 12);
  if (what === "kid") { ball(m, K.CHROME, p(1), [0.086, hy + 0.09, hz], [0.022, 0.04, 0.034], 9); ball(m, K.CHROME, p(1), [-0.086, hy + 0.09, hz], [0.022, 0.04, 0.034], 9); limb(m, K.CHROME, p(1), [[-0.09, hy + 0.12, hz, 0.01], [-0.07, hy + 0.23, hz, 0.01], [0, hy + 0.268, hz, 0.01], [0.07, hy + 0.23, hz, 0.01], [0.09, hy + 0.12, hz, 0.01]], 5, true); }
  if (!suit) return;
  // Behind the ear: a socket, and what is in it. And over them, the mark.
  box(m, K.CHROME, p(1), [-0.09, hy + 0.045, hz - 0.066], [-0.066, hy + 0.115, hz - 0.036]);
  box(m, K.CHIP, p(1), [-0.112, hy + 0.055, hz - 0.062], [-0.086, hy + 0.105, hz - 0.04]);
  const [my, r] = [hy + 0.46, 0.055];
  const ring = [[r, 0], [0, r], [-r, 0], [0, -r]];
  for (let j = 0; j < 4; j++) { const [a, b] = [ring[j], ring[(j + 1) % 4]]; m.flat([[a[0], my, a[1]], [0, my + 0.085, 0], [b[0], my, b[1]]], K.MARKER, p(3)); m.flat([[b[0], my, b[1]], [0, my - 0.085, 0], [a[0], my, a[1]]], K.MARKER, p(3)); }
}

const listed = (name, of) => `const vec3 ${name}[${N}] = vec3[](${LOOKS.map((l) => ink(of(l))).join(", ")});`;
const INK = ink("#0a0a1c");
const PLACE = /* glsl */ `
  attribute float aKind;
  attribute float aPart;
  uniform vec4 uSpots[${N}];
  uniform vec4 uMood[${N}]; // awake, their chip gone, sat, what is marked
  uniform float uClock;
  mat2 turned(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
  void posed(inout vec3 p, inout vec3 n) {
    int who = int(aPart + 0.5) / 4;
    int part = int(aPart + 0.5) - who * 4;
    float w = float(who);
    vec4 mood = uMood[who];
    // The carriage sways, and all of them with it.
    float sway = 0.012 * sin(uClock * 2.1 + w * 0.4) + 0.007 * sin(uClock * 5.3);
    float neck = mood.z > 0.5 ? 1.1 : 1.54;
    if (part == 1) {
      float nod = mix(0.46 + 0.05 * sin(uClock * 0.9 + w), -0.03, mood.x);
      float turn_ = mood.x * 0.75 * sin(uClock * 1.7 + w * 2.0);
      p -= vec3(0.0, neck, -0.02);
      p.yz = turned(-nod) * p.yz;
      n.yz = turned(-nod) * n.yz;
      p.xz = turned(turn_) * p.xz;
      n.xz = turned(turn_) * n.xz;
      p += vec3(0.0, neck, -0.02);
    } else if (part == 3) {
      p.xz = turned(uClock * 1.6 + w) * p.xz;
      n.xz = turned(uClock * 1.6 + w) * n.xz;
      p.y += 0.025 * sin(uClock * 2.6 + w);
      p *= step(0.5, mood.w) * (1.0 - step(0.5, mood.y));
    }
    p.x += sway * max(p.y - 0.5, 0.0);
    if (int(aKind + 0.5) == ${K.CHIP} && mood.y > 0.5) p *= 0.0;
    vec4 at = uSpots[who];
    p.xz = turned(at.w) * p.xz;
    n.xz = turned(at.w) * n.xz;
    p += at.xyz;
  }
`;
const VERTEX = /* glsl */ `
  ${PLACE}
  varying float vKind;
  varying vec3 vBody;
  varying vec3 vWorld;
  varying vec3 vN;
  flat varying int vWho;
  void main() {
    vKind = aKind;
    vBody = position;
    vWho = int(aPart + 0.5) / 4;
    vec3 p = position;
    vec3 n = normal;
    posed(p, n);
    vWorld = p;
    vN = n;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
const FRAGMENT = (rim) => /* glsl */ `
  ${COMMON}
  uniform vec4 uMood[${N}];
  uniform float uSweep;
  uniform float uSlow;
  varying float vKind;
  varying vec3 vBody;
  varying vec3 vWorld;
  varying vec3 vN;
  flat varying int vWho;
  ${heatTable(KINDS)}
  ${listed("SKIN_", (l) => l[0])}
  ${listed("SKIND", (l) => dark(l[0], 0.5))}
  ${listed("HAIR_", (l) => l[1])}
  ${listed("COAT_", (l) => l[2])}
  ${listed("COATD", (l) => dark(l[2]))}
  ${listed("LEGS_", (l) => l[3])}
  ${STROKES}
  void main() {
    int k = int(floor(vKind + 0.5));
    vec3 n = normalize(vN);
    float lit = in_(0.3 - dot(n, normalize(vec3(-0.62 * sign(vWorld.x - ${rim.mid.toFixed(2)}), 0.66, 0.34))));
    vec3 light = k == ${K.SKIN} || k == ${K.FACE} ? SKIN_[vWho] : k == ${K.HAIR} ? HAIR_[vWho] : k == ${K.COAT} ? COAT_[vWho] : k == ${K.LEGS} ? LEGS_[vWho] : k == ${K.SHIRT} ? ${ink("#e4e4f2")} : k == ${K.CASE} ? ${ink("#8a4a34")} : k == ${K.STRAP} ? ${ink("#e8b84a")} : k == ${K.CHROME} ? ${ink("#b8c4e0")} : ${ink("#2a2638")};
    vec3 shade = k == ${K.SKIN} || k == ${K.FACE} ? SKIND[vWho] : k == ${K.COAT} ? COATD[vWho] : light * vec3(0.32, 0.3, 0.5);
    vec3 SHADE[1] = vec3[](shade);
    float hy = uMood[vWho].z > 0.5 ? 1.105 : 1.545;
    vec2 h = vec2(vBody.x, vBody.y - hy);
    if (k == ${K.FACE}) lit *= 1.0 - in_(fringed(h.x, 0.148, 0.014, 15.0) - h.y);
    vec3 col = mix(shade, light, lit);
    float glow = 0.3;
    if (k == ${K.FACE} && vBody.z > 0.02) {
      float open = smoothstep(0.35, 0.65, uMood[vWho].x);
      vec2 m = vec2(abs(h.x), h.y);
      col = mix(col, shade, in_(max(max(h.x - 0.008, -h.x - 0.005), max(h.y - 0.075 + 0.35 * m.x, 0.067 - h.y))));
      col = eye(col, vec2(m.x - 0.034, h.y - 0.1035), vec2(0.0174, 0.0092), 0.12, open, 0.0026, ${ink("#5a7a9a")}, ${ink("#f0f0f6")}, ${ink("#aeb0ca")});
      if (open < 0.4) col = mix(col, ${INK}, in_(stroke(m, vec2(0.018, 0.099), vec2(0.051, 0.0995), 0.002)));
      col = mix(col, ${INK}, in_(stroke(m, vec2(0.015, 0.121), vec2(0.055, 0.127), 0.0025)));
      col = mix(col, ${INK}, in_(stroke(h, vec2(-0.017, 0.0405), vec2(0.018, 0.0405 - 0.003 * open), 0.0013)));
    } else if (k == ${K.SHIRT} && abs(vBody.x) < 0.07 && vBody.z > 0.04) {
      // The tie.
      float t = max(abs(vBody.x) - 0.012 - 0.05 * max(hy - 0.12 - vBody.y, 0.0) * step(abs(hy - 0.12 - vBody.y), 0.26), vBody.y - hy + 0.075);
      col = mix(col, mix(${ink("#5c1030")}, ${ink("#c8283c")}, lit), in_(t));
    } else if (k == ${K.COAT} && vBody.z > 0.05) {
      col = mix(col, ${INK}, in_(max(abs(abs(vBody.x) - 0.075 - 0.22 * abs(vBody.y - hy + 0.3)) - 0.0016, abs(vBody.y - hy + 0.2) - 0.13)));
    } else if (k == ${K.CHIP}) {
      glow = 1.0;
      col = mix(${ink("#35e6ff")}, ${ink("#e8ffff")}, in_(abs(fract(vBody.y * 46.0) - 0.5) - 0.2));
    } else if (k == ${K.MARKER}) {
      glow = 1.0;
      col = mix(${ink("#35e6ff")}, ${ink("#ff3148")}, step(0.4, uMood[vWho].x));
      col *= mix(0.62, 1.0, step(0.0, n.y));
    }
    if (glow < 0.65) {
      // What goes by outside, over them in bars; and the boards' red.
      col = mix(col, max(col, light * vec3(1.15, 0.72, 1.05)), in_(abs(fract((vWorld.z) / 7.5 - uSweep) - 0.5) - 0.07) * 0.6 * step(-0.2, n.y));
      vec3 v = normalize(uCam - vWorld);
      float d = 0.56 + dot(n, v) - max(dot(n, normalize(vec3(sign(vWorld.x - ${rim.mid.toFixed(2)}) * 0.9, 0.55, 0.0))), 0.0);
      col = mix(col, ${ink("#ff4f9e")}, in_(d) * (1.0 - smoothstep(0.16, 0.3, fwidth(d))) * 0.85);
      col = mix(col, vec3(dot(col, vec3(0.3, 0.6, 0.1))) * vec3(0.5, 1.15, 1.2), uSlow * 0.7);
    }
    col = cityFog(col, vWorld, glow);
    gl_FragColor = vec4(col, ${HEATED.replaceAll("SHADE[k]", "SHADE[0]")});
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const HULL = /* glsl */ `
  ${PLACE}
  uniform vec2 uScreen;
  void main() {
    vec3 p = position;
    vec3 n = normal;
    posed(p, n);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    n = mat3(projectionMatrix) * mat3(viewMatrix) * n;
    float px = uScreen.y / 900.0 * mix(1.6, 0.6, smoothstep(5.0, 30.0, gl_Position.w));
    vec2 way = n.xy * uScreen;
    gl_Position.xy += way / max(length(way), 1e-5) * px * 2.0 / uScreen * gl_Position.w;
  }
`;

export function* ridersModel() {
  const m = sheet();
  for (const [i, r] of RIDERS.entries()) {
    rider(m, i, r);
    if (i % 2) yield;
  }
  return m.done();
}

/** `mood`: a list the caller keeps, a vec4 each (see uMood). */
export function createRiders(scene, uniforms, { at }) {
  const own = {
    ...uniforms,
    uSpots: { value: RIDERS.map(({ at: [x, y, z], yaw }) => new THREE.Vector4(at[0] + x, at[1] + y, at[2] + z, yaw)) },
    uMood: { value: RIDERS.map((r) => new THREE.Vector4(0, 0, r.sits ? 1 : 0, 0)) },
    uScreen: { value: new THREE.Vector2(1440, 900) },
  };
  const drawn = new THREE.Mesh(standIn(BODIES), new THREE.ShaderMaterial({ name: "ncart_riders", uniforms: own, vertexShader: VERTEX, fragmentShader: FRAGMENT({ mid: at[0] }) }));
  const line = new THREE.Mesh(drawn.geometry, new THREE.ShaderMaterial({
    name: "ncart_riders_line",
    uniforms: own,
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
  line.onBeforeRender = (renderer) => renderer.getDrawingBufferSize(own.uScreen.value);
  const making = ridersModel();
  let made = false;
  return {
    meshes: [drawn, line],
    mood: own.uMood.value,
    make() {
      if (made) return true;
      const step = making.next();
      if (step.done) arrived(step.value, drawn, line);
      made = Boolean(step.done);
      return made;
    },
  };
}
