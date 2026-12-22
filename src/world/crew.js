// src/world/crew.js: Maine's crew, outside Jacked and Coke.
//
// Maine, Dorio, Rebecca, Kiwi and Pilar, on the pavement at the avenue's
// corner with their backs to the bar, where everybody driving north goes by.
// Painted and lined as David and Lucy are (heroes.js): two flat values a
// thing, drawn folds, faces laid on in the shader; the sign over them is
// their second light, a hard pink edge. They breathe, look about, and now
// and then at the road. Two draws, and none from too far off to know them.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { pot } from "./cel-paint.js";
import { STROKES } from "./heroes.js";
import { CORNER, STANDS } from "./crew-places.js";
import { HEADS, JOINTS, KINDS, PARTS, WHO, crewModel } from "./crew-model.js";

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
  uniform vec3 uHeads[${WHO.length}];
  varying float vKind;
  varying vec3 vHead;
  varying vec3 vBody;
  varying vec3 vWorld;
  varying vec3 vN;
  varying vec2 vFold;
  flat varying int vPart;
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
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform vec3 uKey;
  uniform vec3 uSign;
  uniform float uShut[${WHO.length}];
  varying float vKind;
  varying vec3 vHead;
  varying vec3 vBody;
  varying vec3 vWorld;
  varying vec3 vN;
  varying vec2 vFold;
  flat varying int vPart;
  const vec3 LIT[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][0])).join(", ")});
  const vec3 SHADE[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][1])).join(", ")});
  ${STROKES}
  vec3 line_(vec3 col, float d) { return mix(col, ${INK}, in_(d)); }
  // Maine: under the visor, a wide grin, a line down each cheek.
  vec3 maine(vec3 col, vec2 p, float lit) {
    vec2 m = vec2(abs(p.x), p.y);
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
    col = line_(col, min(stroke(p, vec2(-0.017, 0.043), vec2(0.012, 0.0415), 0.0013), stroke(p, vec2(0.012, 0.0415), vec2(0.022, 0.046), 0.0011)));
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
  void main() {
    int k = int(floor(vKind + 0.5));
    int who = vPart / 5;
    vec3 n = normalize(vN);
    float sun = sunOut(vWorld);
    float lit = in_(0.06 - dot(n, sun > 0.5 ? uSunTo : uKey));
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
    if (vHead.z > 0.0) {
      if (k == ${K.FACE_M}) col = maine(col, vHead.xy, lit);
      else if (k == ${K.FACE_O}) col = dorio(col, vHead.xy, open);
      else if (k == ${K.FACE_R}) col = rebecca(col, vHead.xy, open);
      else if (k == ${K.FACE_K}) col = kiwi(col, vHead.xy, open);
      else if (k == ${K.FACE_P}) col = pilar(col, vHead.xy);
    }
    vec2 h = vHead.xy;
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
    } else if (k == ${K.CRATE}) {
      col = line_(col, min(abs(abs(vBody.x) - 0.12) - 0.004, abs(abs(vBody.z) - 0.1) - 0.004));
    }
    if (sun < 0.5) {
      vec3 v = normalize(uCam - vWorld);
      float d = 0.56 + dot(n, v) - max(dot(n, normalize(uSign - vWorld)), 0.0) * 1.05;
      col = mix(col, ${ink("#ff5f86")}, in_(d) * (1.0 - smoothstep(0.16, 0.3, fwidth(d))));
    }
    col = cityFog(col, vWorld, k == ${K.CYAN} ? 1.0 : 0.3);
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
    shut: [0, shut(3.4, 12.1, 21.3), shut(5.2, 16.4, 24.8), shut(2.2, 10.6, 19.7), 0],
  };
}

export function createCrew(scene, shared, { reduced = false } = {}) {
  const geometry = crewModel();
  const parts = PARTS.map(() => new THREE.Matrix4());
  const uniforms = {
    ...shared,
    uParts: { value: parts },
    uHeads: { value: WHO.map((who) => new THREE.Vector3(...HEADS[who])) },
    uShut: { value: new Array(WHO.length).fill(0) },
    uKey: { value: new THREE.Vector3(0.36, 0.46, 0.8).normalize() },
    uSign: { value: new THREE.Vector3(-13.6, 4.2, -191) },
    uScreen: { value: new THREE.Vector2(1440, 900) },
  };
  const figures = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT }));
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
  figures.name = figures.material.name = "crew";
  line.name = line.material.name = "crew_line";
  line.onBeforeRender = (renderer) => renderer.getDrawingBufferSize(uniforms.uScreen.value);
  const group = new THREE.Group();
  group.name = "crew_corner";
  group.position.set(...CORNER.at);
  group.rotation.y = CORNER.faces;
  group.add(figures, line);
  scene.add(group);
  const places = Object.fromEntries(WHO.map((who) => {
    const [along, out, turn] = STANDS[who];
    return [who, new THREE.Matrix4().makeRotationY(turn).setPosition(along, 0, out)];
  }));
  const turn = new THREE.Matrix4();
  const euler = new THREE.Euler(0, 0, 0, "YXZ");
  const part = Object.fromEntries(PARTS.map((p, i) => [p, parts[i]]));
  const pose = (clock) => {
    const { turns, shut } = crewAt(clock);
    for (const who of WHO) {
      part[`${who}_still`].copy(places[who]);
      for (const name of ["torso", "head", "right", "left"]) {
        const [x, y, z] = JOINTS[who][name];
        const m = part[`${who}_${name}`].makeTranslation(x, y, z);
        m.multiply(turn.makeRotationFromEuler(euler.set(...turns[`${who}_${name}`])));
        m.multiply(turn.makeTranslation(-x, -y, -z)).premultiply(part[`${who}_${name === "torso" ? "still" : "torso"}`]);
      }
    }
    uniforms.uShut.value = shut;
  };
  pose(0);
  group.traverse((o) => { o.frustumCulled = false; });
  return {
    group,
    update() {
      group.visible = shared.uCam.value.distanceTo(group.position) < FAR;
      if (group.visible && !reduced) pose(shared.uTime.value);
    },
    dispose() {
      scene.remove(group);
      geometry.dispose();
      figures.material.dispose();
      line.material.dispose();
    },
  };
}
