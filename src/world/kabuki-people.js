// src/world/kabuki-people.js: who is at Kabuki Market: somebody behind every
// counter, whoever has sat down to eat or stopped to look, and three leaning on
// the bridge's rail.
//
// Forty of them, so each is made of little and none has a matrix: where they
// stand is a list the shader has, and it moves their arms and heads itself.
// Painted as the crew is: two flat values and a line.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { pot } from "./cel-paint.js";
import { HEATED, heatTable } from "./body-heat.js";
import { STROKES } from "./heroes.js";
import { ball, box, limb, sheet } from "./heroes-model.js";
import { BODIES, arrived, standIn } from "./stand-in.js";
import { FOLK } from "./kabuki-places.js";

const KINDS = ["SKIN", "HAIR", "TOP", "LEGS", "SHOE", "APRON", "HAT", "CHROME"];
const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const roll = (i, q) => { const v = Math.sin(i * 127.1 + q * 311.7) * 43758.5453; return v - Math.floor(v); };
const SKINS = [["#f0c4a4", "#8f6a80"], ["#c08a66", "#66465a"], ["#8a5a40", "#432c3c"], ["#e8b898", "#86607c"]];
const TOPS = ["#c8402c", "#e8a02c", "#3f7f8a", "#7a4a9a", "#d8d2c4", "#38405c", "#4f7a3c", "#c85a86", "#2a2c38", "#8a6a4a"];
const HAIRS = ["#24222e", "#4a3228", "#e8e2d2", "#c8404a", "#3fb8a8", "#8a5cd0", "#d89a3a"];
const TROUSERS = ["#2c3040", "#4a4450", "#3a4a5c", "#54483c"];

/** One of them, `i`: their parts are 0 what stands, 1 the head, 2 the arms. */
function person(m, i, { kind, sits }) {
  const p = (part) => i * 3 + part;
  const slim = 0.9 + 0.2 * roll(i, 1);
  const woman = roll(i, 2) > 0.5;
  const y = sits ? -0.18 : 0; // (everything over the hips)
  if (sits) {
    for (const s of [1, -1]) {
      limb(m, K.LEGS, p(0), [[s * 0.08, 0.72, -0.02, 0.09], [s * 0.11, 0.73, 0.2, 0.082], [s * 0.115, 0.7, 0.38, 0.072], [s * 0.115, 0.6, 0.42, 0.066], [s * 0.115, 0.3, 0.36, 0.058], [s * 0.115, 0.1, 0.3, 0.05]], 7);
      limb(m, K.SHOE, p(0), [[s * 0.115, 0.07, 0.24, 0.05, 0.05], [s * 0.12, 0.06, 0.36, 0.054, 0.045], [s * 0.125, 0.045, 0.47, 0.03, 0.025]], 7);
    }
  } else for (const s of [1, -1]) {
    limb(m, K.LEGS, p(0), [[s * 0.085, 0.92, 0, 0.095], [s * 0.11, 0.7, 0.01, 0.085], [s * 0.115, 0.48, 0.015, 0.068], [s * 0.125, 0.12, -0.01, 0.055]], 7);
    limb(m, K.SHOE, p(0), [[s * 0.125, 0.07, -0.08, 0.052, 0.055], [s * 0.13, 0.065, 0.06, 0.056, 0.05], [s * 0.14, 0.045, 0.17, 0.034, 0.028]], 7);
  }
  // The coat: some to the hip, some below it.
  const hem = sits ? 0.72 : roll(i, 3) > 0.6 && kind !== "keeper" ? 0.62 : 0.86;
  const w = (woman ? 0.155 : 0.178) * slim;
  limb(m, K.TOP, p(0), [[0, hem, 0, w * (hem < 0.7 ? 1.22 : 1.06), 0.135], [0, 1.08 + y, 0, w * (woman ? 0.86 : 0.98), 0.115], [0, 1.28 + y, 0.005, w * 1.06, 0.125], [0, 1.4 + y, -0.005, w * 1.02, 0.1], [0, 1.455 + y, -0.005, w * 0.5, 0.07]], 11);
  if (kind === "keeper") limb(m, K.APRON, p(0), [[0, 0.62, 0.03, w * 0.9, 0.13], [0, 1.0, 0.025, w * 0.8, 0.12], [0, 1.27, 0.025, w * 0.55, 0.122]], 9);
  limb(m, K.SKIN, p(0), [[0, 1.42 + y, 0, 0.048], [0, 1.53 + y, 0.012, 0.045]], 8);
  // Arms: over the counter, at a bowl, or down in the pockets.
  const chrome = roll(i, 4) > 0.72;
  const elbows = kind === "keeper" ? [[0.27, 1.12, 0.06], [0.15, 1.13, 0.32]] : sits ? [[0.26, 1.0, 0.1], [0.1, 1.12, 0.33]] : roll(i, 5) > 0.5 ? [[0.27, 1.12, 0.02], [0.12, 1.2, 0.26]] : [[0.25, 1.1, -0.05], [0.2, 0.9, 0.08]];
  for (const s of [1, -1]) {
    const [e, h] = elbows;
    limb(m, K.TOP, p(2), [[s * w * 1.02, 1.385 + y, 0, 0.066], [s * (w + e[0]) * 0.52, 1.26 + y, e[2] * 0.4, 0.062], [s * e[0], e[1] + (sits ? 0 : y), e[2], 0.053]], 7);
    limb(m, s > 0 && chrome ? K.CHROME : roll(i, 6) > 0.5 ? K.SKIN : K.TOP, p(2), [[s * e[0], e[1], e[2] - 0.01, 0.05], [s * h[0], h[1], h[2], 0.036]], 7);
    limb(m, s > 0 && chrome ? K.CHROME : K.SKIN, p(2), [[s * h[0] * 1.02, h[1] - 0.005, h[2] - 0.01, 0.034, 0.03], [s * h[0] * 0.92, h[1] + 0.005, h[2] + 0.07, 0.036, 0.026], [s * h[0] * 0.84, h[1], h[2] + 0.11, 0.02, 0.016]], 6);
  }
  // The head: a jaw, a skull, hair; a cap or a cloth round it for a keeper.
  const [hy, hz] = [1.5 + y, 0.028];
  limb(m, K.SKIN, p(1), [[0, hy - 0.002, hz + 0.028, 0.03, 0.034], [0, hy + 0.035, hz + 0.016, 0.062, 0.076], [0, hy + 0.1, hz + 0.006, 0.076, 0.094], [0, hy + 0.16, hz, 0.075, 0.094], [0, hy + 0.215, hz - 0.008, 0.045, 0.06]], 14);
  const style = Math.floor(roll(i, 7) * 4);
  if (kind === "keeper" && roll(i, 8) > 0.35) {
    ball(m, K.HAIR, p(1), [0, hy + 0.13, hz - 0.018], [0.083, 0.09, 0.1], 9, 0.36, 0.72);
    limb(m, K.HAT, p(1), [[0, hy + 0.15, hz - 0.002, 0.084, 0.102], [0, hy + 0.2, hz - 0.004, 0.084, 0.102], [0, hy + 0.255, hz - 0.012, 0.05, 0.066]], 12);
    if (roll(i, 9) > 0.5) limb(m, K.HAT, p(1), [[0, hy + 0.166, hz + 0.07, 0.066, 0.012], [0, hy + 0.158, hz + 0.16, 0.05, 0.008]], 8);
  } else {
    ball(m, K.HAIR, p(1), [0, hy + 0.135, hz - 0.016], [0.086, 0.1, 0.106], 10, style === 0 ? 0.52 : 0.46, 1);
    limb(m, K.HAIR, p(1), [[0, hy + 0.17, hz - 0.035, 0.083, 0.082], [0, hy + 0.08, hz - 0.048, 0.076, 0.06], [0, hy + 0.01, hz - 0.044, 0.056, 0.036]], 9);
    if (style === 1) limb(m, K.HAIR, p(1), [[0, hy + 0.16, hz - 0.04, 0.084, 0.07], [0, hy + 0.05, hz - 0.06, 0.09, 0.056], [0, hy - 0.06, hz - 0.055, 0.075, 0.035]], 9);
    if (style === 2) ball(m, K.HAIR, p(1), [0, hy + 0.27, hz - 0.03], [0.045, 0.045, 0.045], 7);
    if (style === 3) for (const [a, b] of [[-0.05, 0.04], [0, 0.06], [0.05, 0.04], [-0.03, -0.03], [0.03, -0.03]]) limb(m, K.HAIR, p(1), [[a, hy + 0.19, hz + b * 0.8, 0.032], [a * 1.5, hy + 0.285, hz + b * 1.1, 0.006]], 5);
  }
  if (kind === "looks" && roll(i, 10) > 0.5) box(m, K.APRON, p(0), [0.17, 0.72, -0.1], [0.27, 0.98, 0.1]);
}

const vec = (c) => `vec3(${c.map((v) => v.toFixed(4)).join(", ")})`;
const ink = (hex) => vec(pot(hex));
const INK = ink("#0b0d1c");
const dark = (hex) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.42 + [16, 10, 30][(i - 1) / 2]).toString(16).padStart(2, "0")).join("")}`;
const N = FOLK.length;
const listed = (name, of) => `const vec3 ${name}[${N}] = vec3[](${FOLK.map((_, i) => ink(of(i))).join(", ")});`;
const of = (list, q) => (i) => list[Math.floor(roll(i, q) * list.length)];
const [skin, top, hair, legs] = [of(SKINS, 20), of(TOPS, 21), of(HAIRS, 22), of(TROUSERS, 23)];
const cloth = of(["#e8e2d4", "#2a2c38", "#c8302c", "#2f6f7a"], 24);

const PLACE = /* glsl */ `
  attribute float aKind;
  attribute float aPart;
  uniform vec4 uSpots[${N}];
  uniform float uClock;
  mat2 turned(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
  // Where a point of somebody is: an arm about its shoulder, a head about its
  // neck, and all of them where they stand.
  void posed(inout vec3 p, inout vec3 n) {
    int who = int(aPart + 0.5) / 3;
    int part = int(aPart + 0.5) - who * 3;
    float w = float(who);
    if (part == 2) {
      float a = 0.1 * sin(uClock * 2.6 + w * 1.7) * max(0.0, sin(uClock * 0.43 + w * 2.3)) + 0.16 * pow(max(0.0, sin(uClock * 0.8 + w * 4.1)), 8.0);
      p.yz = turned(-a) * (p.yz - vec2(1.38, 0.0)) + vec2(1.38, 0.0);
      n.yz = turned(-a) * n.yz;
    } else if (part == 1) {
      float a = 0.34 * sin(uClock * 0.37 + w * 2.1) * smoothstep(0.1, 0.7, abs(sin(uClock * 0.21 + w)));
      p.xz = turned(a) * p.xz;
      n.xz = turned(a) * n.xz;
    }
    vec4 at = uSpots[who];
    mat2 t = turned(at.w);
    p.xz = t * p.xz;
    n.xz = t * n.xz;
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
    vWho = int(aPart + 0.5) / 3;
    vec3 p = position;
    vec3 n = normal;
    posed(p, n);
    vWorld = p;
    vN = n;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
const FRAGMENT = /* glsl */ `
  ${COMMON}
  varying float vKind;
  varying vec3 vBody;
  varying vec3 vWorld;
  varying vec3 vN;
  flat varying int vWho;
  ${heatTable(KINDS)}
  ${listed("SKIN_", (i) => skin(i)[0])}
  ${listed("SKIND", (i) => skin(i)[1])}
  ${listed("TOP_", top)}
  ${listed("TOPD", (i) => dark(top(i)))}
  ${listed("HAIR_", hair)}
  ${listed("LEGS_", legs)}
  ${listed("CLOTH_", cloth)}
  ${STROKES}
  void main() {
    int k = int(floor(vKind + 0.5));
    vec3 n = normalize(vN);
    float sun = sunOut(vWorld);
    float side = sign(vWorld.x);
    // The stalls' lamps are over and before the counters.
    float lit = in_(0.08 - dot(n, sun > 0.5 ? uSunTo : normalize(vec3(-side * 0.5, 0.75, 0.25))));
    vec3 light = k == ${K.SKIN} ? SKIN_[vWho] : k == ${K.TOP} ? TOP_[vWho] : k == ${K.HAIR} ? HAIR_[vWho] : k == ${K.LEGS} ? LEGS_[vWho] : k == ${K.APRON} || k == ${K.HAT} ? CLOTH_[vWho] : k == ${K.CHROME} ? ${ink("#c4cee0")} : ${ink("#2c2832")};
    vec3 shade = k == ${K.SKIN} ? SKIND[vWho] : k == ${K.TOP} ? TOPD[vWho] : light * vec3(0.3, 0.27, 0.42);
    vec3 SHADE[1] = vec3[](shade);
    if (sun > 0.0) {
      float dusk = duskOf();
      shade = mix(shade, light * mix(vec3(0.52, 0.46, 0.6), vec3(0.56, 0.4, 0.42), dusk), sun);
      light = mix(light, light * mix(vec3(1.12, 1.08, 0.98), vec3(1.22, 0.86, 0.6), dusk), sun);
    }
    vec3 col = mix(shade, light, lit);
    float line_ = 1.0;
    if (k == ${K.TOP} && vBody.z > 0.05 && abs(vBody.x) < 0.1) line_ = max(abs(vBody.x) - 0.0022, vBody.y - 1.4);
    if (k == ${K.CHROME}) line_ = abs(fract(vBody.y * 16.0 + vBody.z * 9.0) - 0.5) - 0.06;
    if (k == ${K.SKIN} && vBody.y > 1.3 && vBody.z > 0.05) {
      // A face, of few strokes: brows, eyes, a mouth.
      vec2 p = vec2(vBody.x, vBody.y - (vBody.y > 1.5 && uSpots_[vWho] < 0.5 ? 1.5 : 1.32));
      vec2 m = vec2(abs(p.x), p.y);
      float eye_ = max(abs(m.x - 0.033) - 0.0155, abs(p.y - 0.1) - 0.0075);
      col = mix(col, ${ink("#f2f2f6")}, in_(eye_));
      col = mix(col, ${INK}, in_(length(m - vec2(0.033, 0.1)) - 0.0068));
      line_ = min(line_, stroke(m, vec2(0.016, 0.1085), vec2(0.051, 0.1105), 0.0021));
      line_ = min(line_, stroke(m, vec2(0.015, 0.1245), vec2(0.05, 0.1285), 0.0021));
      line_ = min(line_, stroke(p, vec2(-0.014, 0.04), vec2(0.015, 0.042), 0.0014));
      col = mix(col, shade, in_(max(abs(p.x - 0.004) - 0.0055, abs(p.y - 0.068) - 0.006)));
    }
    col = mix(col, ${INK}, in_(line_));
    if (sun < 0.5) {
      // And the lamps' own colour along the edge that looks at them.
      vec3 v = normalize(uCam - vWorld);
      float d = 0.52 + dot(n, v) - max(dot(n, normalize(vec3(side * 12.4, 2.5, vWorld.z + 0.4) - vWorld)), 0.0);
      col = mix(col, ${ink("#ffd08a")}, in_(d) * (1.0 - smoothstep(0.16, 0.3, fwidth(d))));
    }
    #define SHADE_ SHADE
    col = cityFog(col, vWorld, 0.3);
    gl_FragColor = vec4(col, ${HEATED.replaceAll("SHADE[k]", "SHADE[0]")});
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`.replace("void main() {", `const float uSpots_[${N}] = float[](${FOLK.map((p) => (p.sits ? "1.0" : "0.0")).join(", ")});\n  void main() {`).replace("    #define SHADE_ SHADE\n", "");
const HULL = /* glsl */ `
  ${PLACE}
  uniform vec2 uScreen;
  void main() {
    vec3 p = position;
    vec3 n = normal;
    posed(p, n);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    n = mat3(projectionMatrix) * mat3(viewMatrix) * n;
    float px = uScreen.y / 900.0 * mix(1.5, 0.45, smoothstep(10.0, 50.0, gl_Position.w));
    vec2 way = n.xy * uScreen;
    gl_Position.xy += way / max(length(way), 1e-5) * px * 2.0 / uScreen * gl_Position.w;
  }
`;

export function* folkModel() {
  const m = sheet();
  for (const [i, p] of FOLK.entries()) {
    person(m, i, p);
    if (i % 4 === 3) yield;
  }
  return m.done();
}

export function createFolk(scene, shared, { reduced = false } = {}) {
  const uniforms = {
    ...shared,
    uSpots: { value: FOLK.map(({ at: [x, y, z], yaw }) => new THREE.Vector4(x, y, z, yaw)) },
    uClock: { value: 0 },
    uScreen: { value: new THREE.Vector2(1440, 900) },
  };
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
  drawn.name = drawn.material.name = "kabuki_folk";
  line.name = line.material.name = "kabuki_folk_line";
  line.onBeforeRender = (renderer) => renderer.getDrawingBufferSize(uniforms.uScreen.value);
  for (const mesh of [drawn, line]) {
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    scene.add(mesh);
  }
  const making = folkModel();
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
      if (!reduced) uniforms.uClock.value = shared.uTime.value % 3600;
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
