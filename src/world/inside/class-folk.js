// src/world/inside/class-folk.js: a class at Arasaka Academy, lying back in their
// seats with a wreath over their eyes, breathing as they are told: eighteen of
// them, one model and its line, each with their own hair and their own time.
// When the class goes down it goes down in all of them at once.
//
// The model sits at its seat's leg, the teacher before it (+z), in metres.
import * as THREE from "three";
import { COMMON } from "../glsl.js";
import { HEATED, heatTable } from "../body-heat.js";
import { skull } from "../crew-model.js";
import { ball, head, limb, sheet, spike } from "../heroes-model.js";
import { STROKES } from "../heroes.js";
import { BODIES, arrived, standIn } from "../stand-in.js";
import { PAN, STUDENTS } from "./class-places.js";
import { ink } from "./kit.js";

const KINDS = ["SKIN", "FACE", "HAIR", "BLAZER", "RED", "SHIRT", "LEGS", "SHOE", "WREATH", "LAMP"];
const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const N = STUDENTS.length;
const SKINS = ["#e8c4a4", "#c98f6e", "#f2d6c0", "#8e5e48", "#dab08c"];
const HAIRS = ["#2a2430", "#c8a24a", "#7a3a8c", "#3a5ac0", "#7a3a2a", "#e0dcec", "#2f8f7a", "#1c1822"];
/** Where the head is: thrown back on the seat. (z is back from the leg.) */
export const NECK = [0, PAN + 0.64, -0.58];
export const TILT = -0.5;

/** Somebody in a seat, from the neck down; `m`'s kinds are `k`. */
export function sitter(m, k, part, fine = 1) {
  const n = (q) => Math.max(5, Math.round(q * fine));
  for (const s of [1, -1]) {
    limb(m, k.LEGS, part, [[s * 0.085, PAN + 0.13, -0.1, 0.092, 0.084], [s * 0.11, PAN + 0.14, 0.16, 0.078], [s * 0.12, PAN + 0.11, 0.4, 0.064], [s * 0.12, PAN + 0.02, 0.5, 0.056], [s * 0.115, PAN - 0.24, 0.68, 0.045]], n(12), true);
    limb(m, k.SHOE, part, [[s * 0.115, PAN - 0.28, 0.67, 0.036, 0.036], [s * 0.118, PAN - 0.3, 0.75, 0.04, 0.034], [s * 0.124, PAN - 0.29, 0.86, 0.028, 0.02]], n(10), true);
  }
  // Leant back with the seat: hips, waist, chest, shoulders.
  const at = (t) => [0, PAN + 0.12 + 0.46 * t, -0.12 - 0.42 * t];
  const row = (t, w, d) => [...at(t), w, d];
  limb(m, k.SHIRT, part, [row(0.0, 0.14, 0.1), row(0.5, 0.142, 0.1), row(0.86, 0.15, 0.09), row(1.0, 0.07, 0.06)], n(16));
  limb(m, k.BLAZER, part, [row(-0.12, 0.17, 0.12), row(0.3, 0.158, 0.118), row(0.7, 0.182, 0.122), row(0.9, 0.17, 0.1), row(1.02, 0.09, 0.07)], n(18));
  for (const s of [1, -1]) {
    limb(m, k.RED, part, [[s * 0.15, at(0.1)[1], at(0.1)[2] + 0.04, 0.026, 0.05], [s * 0.158, at(0.6)[1], at(0.6)[2] + 0.04, 0.024, 0.045]], n(7));
    // Arms along the rests.
    const [sx, sy, sz] = [s * 0.19, at(0.84)[1], at(0.84)[2]];
    limb(m, k.BLAZER, part, [[sx, sy, sz, 0.066], [s * 0.29, PAN + 0.36, -0.3, 0.06], [s * 0.33, PAN + 0.29, -0.16, 0.052]], n(11), true);
    limb(m, k.BLAZER, part, [[s * 0.33, PAN + 0.29, -0.16, 0.052], [s * 0.345, PAN + 0.285, 0.04, 0.046]], n(11), true);
    limb(m, k.SHIRT, part, [[s * 0.345, PAN + 0.285, 0.035, 0.0445], [s * 0.346, PAN + 0.284, 0.055, 0.043]], n(10));
    limb(m, k.SKIN, part, [[s * 0.346, PAN + 0.284, 0.05, 0.03, 0.024], [s * 0.35, PAN + 0.29, 0.12, 0.04, 0.02], [s * 0.35, PAN + 0.275, 0.19, 0.03, 0.013]], n(9), true);
  }
  // The shirt between its lapels, and the tie.
  const front = (t, x, out = 0) => { const [, y, z] = at(t); return [x, y + 0.075 + out * 0.7, z + 0.082 + out]; };
  m.flat([front(0.96, -0.05), front(0.42, 0), front(0.96, 0.05)], k.SHIRT, part);
  m.flat([front(0.95, -0.013, 0.004), front(0.5, -0.022, 0.004), front(0.42, 0, 0.004), front(0.5, 0.022, 0.004), front(0.95, 0.013, 0.004)], k.RED, part);
  limb(m, k.SKIN, part, [[...at(0.96), 0.05], [NECK[0], NECK[1] + 0.03, NECK[2] + 0.0, 0.046]], n(11));
}
/** The wreath: round the brow, two arms down before the eyes, a lamp. */
export function wreath(m, k, part, [x, y, z]) {
  limb(m, k.WREATH, part, Array.from({ length: 11 }, (_, i) => { const a = -2.5 + (i / 10) * 5.0; return [x + 0.087 * Math.sin(a), y + 0.135 + 0.012 * Math.cos(a), z - 0.008 + 0.106 * Math.cos(a), 0.0085, 0.012]; }), 5, true);
  for (const s of [1, -1]) {
    limb(m, k.WREATH, part, [[x + s * 0.088, y + 0.12, z + 0.0, 0.013, 0.02], [x + s * 0.092, y + 0.1, z + 0.03, 0.011, 0.016]], 6, true);
    limb(m, k.WREATH, part, [[x + s * 0.088, y + 0.112, z + 0.03, 0.006], [x + s * 0.076, y + 0.106, z + 0.074, 0.0055], [x + s * 0.05, y + 0.1, z + 0.098, 0.0055]], 5, true);
    limb(m, k.LAMP, part, [[x + s * 0.058, y + 0.094, z + 0.094, 0.003, 0.011], [x + s * 0.036, y + 0.093, z + 0.107, 0.003, 0.012], [x + s * 0.017, y + 0.093, z + 0.112, 0.003, 0.01]], 6, true);
  }
}

function* studentModel() {
  const m = sheet();
  sitter(m, K, 0, 0.62);
  yield;
  const [x, y, z] = [0, NECK[1] + 0.06, NECK[2] + 0.05];
  head(m, K.FACE, 1, [x, y, z], skull(0.074, 0.092, 1), [0.061, 0.074, 0.121, 0.021, 0.0112], 18, 2);
  for (const s of [1, -1]) ball(m, K.SKIN, 1, [s * 0.076, y + 0.09, z - 0.01], [0.011, 0.026, 0.017], 7);
  wreath(m, K, 1, [x, y, z]);
  yield;
  // Six heads of hair (parts 2 to 7), and each of them wears one.
  const cap = (p, r = 1, from = 0.5) => ball(m, K.HAIR, p, [x, y + 0.148, z - 0.008], [0.089 * r, 0.112 * r, 0.112 * r], 16, from, 1);
  const back = (p, low, w = 0.086) => limb(m, K.HAIR, p, [[x, y + 0.18, z - 0.045, w, 0.074], [x, y + 0.09, z - 0.058, w * 0.98, 0.056], [x, y + low, z - 0.05, w * 0.8, 0.034]], 11);
  cap(2); back(2, 0.03);
  for (const [a, b] of [[-0.05, 0.05], [0, 0.08], [0.05, 0.05], [-0.03, -0.02], [0.03, -0.02]]) spike(m, K.HAIR, 2, [a, y + 0.22, z + b * 0.7], [a * 1.4, 1, b * 2], 0.1, 0.036, 0.1);
  cap(3, 1.03); back(3, -0.02, 0.098);
  for (const s of [1, -1]) limb(m, K.HAIR, 3, [[s * 0.05, y + 0.23, z + 0.05, 0.034], [s * 0.09, y + 0.14, z + 0.045, 0.028], [s * 0.095, y + 0.03, z + 0.02, 0.026], [s * 0.078, y - 0.05, z + 0.0, 0.008]], 8, true);
  cap(4); limb(m, K.HAIR, 4, [[0.05, y + 0.225, z + 0.05, 0.034, 0.026], [0, y + 0.21, z + 0.095, 0.036, 0.022], [-0.05, y + 0.165, z + 0.085, 0.03, 0.016]], 8, true); back(4, 0.04);
  cap(5, 1.02); back(5, 0.0);
  limb(m, K.HAIR, 5, [[0, y + 0.17, z - 0.11, 0.03], [0, y + 0.12, z - 0.17, 0.045], [0, y - 0.04, z - 0.16, 0.036], [0, y - 0.14, z - 0.12, 0.006]], 9, true);
  yield;
  for (const [a, b, c, r] of [[0, 0.21, 0, 0.082], [0.055, 0.2, 0.04, 0.055], [-0.055, 0.2, 0.045, 0.056], [0, 0.215, 0.07, 0.05], [0.075, 0.16, -0.01, 0.052], [-0.075, 0.155, -0.01, 0.053], [0.045, 0.12, -0.07, 0.06], [-0.045, 0.12, -0.07, 0.06]]) ball(m, K.HAIR, 6, [a, y + b, z + c], [r, r * 0.92, r], 9);
  cap(7, 0.985, 0.56);
  return m.done();
}

const PLACE = /* glsl */ `
  attribute float aKind;
  attribute float aPart;
  attribute vec4 aSeat; // where, and which of them this is
  uniform float uClock;
  uniform float uCrash;
  flat varying float vOne;
  mat2 turned(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
  void posed(inout vec3 p, inout vec3 n) {
    int part = int(aPart + 0.5);
    vOne = aSeat.w;
    if (part > 1 && part != 2 + int(mod(aSeat.w * 7.0, 6.0))) { p = vec3(0.0); return; }
    float t = uClock + aSeat.w * 0.13;
    // In, and out: all of them together, as they are told.
    float breath = sin(uClock * 0.9);
    p.y += 0.007 * breath * smoothstep(${(PAN + 0.1).toFixed(2)}, ${(PAN + 0.5).toFixed(2)}, p.y);
    float jerk = uCrash * (0.6 + 0.4 * sin(aSeat.w * 5.0));
    if (part >= 1) {
      vec3 c = vec3(${NECK.map((v) => v.toFixed(3)).join(", ")});
      float nod = ${TILT.toFixed(2)} + 0.03 * sin(t * 0.7 + aSeat.w) + jerk * 0.5 * sin(t * 31.0 + aSeat.w * 3.0);
      float turn_ = 0.12 * sin(aSeat.w * 2.3) + jerk * 0.6 * sin(t * 23.0 + aSeat.w);
      p -= c;
      p.yz = turned(-nod) * p.yz;
      n.yz = turned(-nod) * n.yz;
      p.xz = turned(turn_) * p.xz;
      n.xz = turned(turn_) * n.xz;
      p += c;
    } else p.z += jerk * 0.02 * sin(t * 40.0 + aSeat.w * 2.0) * smoothstep(${(PAN + 0.2).toFixed(2)}, ${(PAN + 0.5).toFixed(2)}, p.y);
    // They face the teacher: away from the doors.
    p.xz = -p.xz;
    n.xz = -n.xz;
    p += aSeat.xyz;
  }
`;
const list = (hexes) => `vec3[](${hexes.map((h) => ink(h)).join(", ")})`;
const FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform float uCrash;
  varying float vKind;
  varying vec3 vBody;
  varying vec3 vWorld;
  varying vec3 vN;
  flat varying float vOne;
  ${heatTable(KINDS)}
  const vec3 SKINS[${SKINS.length}] = ${list(SKINS)};
  const vec3 HAIRS[${HAIRS.length}] = ${list(HAIRS)};
  ${STROKES}
  void main() {
    int k = int(floor(vKind + 0.5));
    vec3 n = normalize(vN);
    float lit = in_(0.22 - dot(n, normalize(vec3(0.0, 0.7, -0.7))));
    int one = int(vOne + 0.5);
    vec3 light = k == ${K.SKIN} || k == ${K.FACE} ? SKINS[(one * 3) % ${SKINS.length}] : k == ${K.HAIR} ? HAIRS[(one * 5 + 2) % ${HAIRS.length}] : k == ${K.BLAZER} ? ${ink("#4c545c")} : k == ${K.RED} ? ${ink("#c8283c")} : k == ${K.SHIRT} ? ${ink("#e6ecf0")} : k == ${K.LEGS} ? ${ink("#3f474f")} : k == ${K.WREATH} ? ${ink("#8f9aa4")} : ${ink("#20262c")};
    // The hall's light is the teacher's: all of them in its blue-green.
    vec3 tone = vec3(dot(light, vec3(0.35, 0.5, 0.15)));
    light = mix(light * vec3(0.5, 0.95, 0.95), tone * vec3(0.42, 1.18, 1.2), 0.55);
    vec3 SHADE[1] = vec3[](light * vec3(0.16, 0.3, 0.36) + vec3(0.002, 0.008, 0.012));
    vec3 col = mix(SHADE[0], light, lit);
    float glow = 0.3;
    vec2 h = vec2(vBody.x, vBody.y - ${(NECK[1] + 0.06).toFixed(4)});
    if (k == ${K.FACE} && vBody.z > ${(NECK[2] + 0.05).toFixed(4)}) {
      vec2 m = vec2(abs(h.x), h.y);
      col = mix(col, SHADE[0], in_(max(max(h.x - 0.008, -h.x - 0.005), max(h.y - 0.075 + 0.35 * m.x, 0.067 - h.y))));
      col = mix(col, ${ink("#04161a")}, in_(stroke(m, vec2(0.018, 0.098), vec2(0.051, 0.0985), 0.0018)));
      col = mix(col, ${ink("#04161a")}, in_(stroke(m, vec2(0.015, 0.121), vec2(0.055, 0.127), 0.0024)));
      col = mix(col, ${ink("#04161a")}, in_(uCrash > 0.5 ? oval(h - vec2(0.0, 0.038), vec2(0.014, 0.011)) : stroke(h, vec2(-0.017, 0.0405), vec2(0.018, 0.0405), 0.0013)));
    } else if (k == ${K.LAMP}) {
      glow = 1.0;
      col = mix(${ink("#9ffcff")}, ${ink("#ff3a30")}, uCrash);
    } else if (k == ${K.HAIR}) col = mix(col, light * 1.7, in_(abs(h.y - 0.2 + 1.4 * h.x * h.x) - 0.006) * 0.6 * lit);
    if (glow < 0.65) {
      vec3 v = normalize(uCam - vWorld);
      float d = 0.54 + dot(n, v) - max(dot(n, normalize(vec3(0.0, 0.45, -0.9))), 0.0);
      col = mix(col, mix(${ink("#8ff8ff")}, ${ink("#ff4a3a")}, uCrash), in_(d) * (1.0 - smoothstep(0.16, 0.3, fwidth(d))) * 0.9);
      col = mix(col, vec3(dot(col, vec3(0.3, 0.5, 0.2))) * vec3(2.0, 0.35, 0.3), uCrash * 0.7);
    }
    col = cityFog(col, vWorld, glow);
    gl_FragColor = vec4(col, ${HEATED.replaceAll("SHADE[k]", "SHADE[0]")});
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createClassmates(scene, uniforms, { at }) {
  const own = { ...uniforms, uScreen: { value: new THREE.Vector2(1440, 900) } };
  const vertexShader = /* glsl */ `
    ${PLACE}
    varying float vKind;
    varying vec3 vBody;
    varying vec3 vWorld;
    varying vec3 vN;
    void main() {
      vKind = aKind;
      vBody = position;
      vec3 p = position;
      vec3 n = normal;
      posed(p, n);
      vWorld = p;
      vN = n;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`;
  const drawn = new THREE.Mesh(standIn(BODIES), new THREE.ShaderMaterial({ name: "class_folk", uniforms: own, vertexShader, fragmentShader: FRAGMENT }));
  const line = new THREE.Mesh(drawn.geometry, new THREE.ShaderMaterial({
    name: "class_folk_line",
    uniforms: own,
    side: THREE.BackSide,
    polygonOffset: true,
    polygonOffsetFactor: 1.5,
    polygonOffsetUnits: 4,
    vertexShader: /* glsl */ `
      ${PLACE}
      uniform vec2 uScreen;
      void main() {
        vec3 p = position;
        vec3 n = normal;
        posed(p, n);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        n = mat3(projectionMatrix) * mat3(viewMatrix) * n;
        float px = uScreen.y / 900.0 * mix(1.5, 0.6, smoothstep(4.0, 22.0, gl_Position.w));
        vec2 way = n.xy * uScreen;
        gl_Position.xy += way / max(length(way), 1e-5) * px * 2.0 / uScreen * gl_Position.w;
      }`,
    fragmentShader: `void main() {
      gl_FragColor = vec4(${ink("#020c10")}, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  line.onBeforeRender = (renderer) => renderer.getDrawingBufferSize(own.uScreen.value);
  for (const mesh of [drawn, line]) {
    mesh.name = mesh.material.name;
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    scene.add(mesh);
  }
  const making = studentModel();
  let made = false;
  return {
    meshes: [drawn, line],
    make() {
      if (made) return true;
      const step = making.next();
      if (step.done) {
        // One of them, eighteen times over.
        const g = new THREE.InstancedBufferGeometry();
        for (const [name, a] of Object.entries(step.value.attributes)) g.setAttribute(name, a);
        if (step.value.index) g.setIndex(step.value.index);
        g.setAttribute("aSeat", new THREE.InstancedBufferAttribute(new Float32Array(STUDENTS.flatMap(([x, z], i) => [at[0] + x, at[1], at[2] + z, i])), 4));
        g.instanceCount = N;
        g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...at), 40);
        arrived(g, drawn, line);
      }
      made = Boolean(step.done);
      return made;
    },
    update(seen) {
      drawn.visible = line.visible = made && seen;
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
