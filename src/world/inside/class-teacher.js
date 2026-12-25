// src/world/inside/class-teacher.js: who teaches at Arasaka Academy: nobody; a
// bald head and shoulders of light, seven metres high, over the class. It looks
// at whoever comes in, and is patient. When the class goes down it comes apart
// in slices, and is red.
import * as THREE from "three";
import { COMMON } from "../glsl.js";
import { STROKES } from "../heroes.js";
import { ball, head, limb, sheet } from "../heroes-model.js";
import { mouthOf } from "../speech.js";
import { BODIES, arrived, standIn } from "../stand-in.js";
import { HELP, ink } from "./kit.js";
import { TEACHER } from "./class-places.js";

const CHIN = [0, 0.34, 0.06];
const K = { HEAD: 0, NECK: 1, BODY: 2 };

function* teacherModel() {
  const m = sheet();
  const [, y, z] = CHIN;
  head(m, K.HEAD, 0, [0, y, z], [[0, 0, 0, 0], [0.003, 0.03, 0.08, 0.01], [0.022, 0.047, 0.09, 0.034], [0.06, 0.063, 0.094, 0.07], [0.11, 0.074, 0.095, 0.098], [0.165, 0.079, 0.095, 0.108], [0.21, 0.073, 0.086, 0.1], [0.243, 0.046, 0.056, 0.064], [0.253, 0, 0, 0]], [0.062, 0.076, 0.124, 0.022, 0.0105], 64, 7);
  for (const s of [1, -1]) ball(m, K.HEAD, 0, [s * 0.078, y + 0.092, z - 0.008], [0.009, 0.028, 0.018], 12);
  yield;
  limb(m, K.NECK, 0, [[0, 0.2, 0, 0.066, 0.06], [0, 0.28, 0.012, 0.05, 0.05], [0, 0.37, 0.022, 0.049, 0.05], [0, 0.42, 0.024, 0.044, 0.046]], 40, true);
  limb(m, K.BODY, 0, [[0, -0.08, 0, 0.13, 0.09], [0, 0.02, 0.012, 0.15, 0.108], [0, 0.12, 0.01, 0.168, 0.105], [0, 0.185, 0, 0.15, 0.08], [0, 0.225, -0.002, 0.07, 0.062]], 52, true);
  for (const s of [1, -1]) limb(m, K.BODY, 0, [[s * 0.13, 0.17, 0, 0.062], [s * 0.19, 0.13, 0, 0.056], [s * 0.215, 0.03, 0.01, 0.045], [s * 0.225, -0.08, 0.02, 0.036]], 26, true);
  return m.done();
}

export function createTeacher(scene, uniforms, { at }) {
  const own = { ...uniforms, uLook: { value: new THREE.Vector2(0, 0) }, uSays: { value: 0 } };
  const mesh = new THREE.Mesh(standIn(BODIES), new THREE.ShaderMaterial({
    name: "class_teacher",
    uniforms: own,
    vertexShader: /* glsl */ `
      attribute float aKind;
      uniform vec2 uLook;
      uniform float uClock;
      varying float vKind;
      varying vec3 vBody;
      varying vec3 vWorld;
      varying vec3 vN;
      mat2 turned(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
      void main() {
        vKind = aKind;
        vBody = position;
        vec3 p = position;
        vec3 n = normal;
        // The head turns on its neck, and nods; the rest hardly.
        float k = smoothstep(0.26, 0.36, p.y);
        vec3 c = vec3(0.0, 0.32, 0.01);
        p -= c;
        p.yz = turned(-(uLook.y * k + 0.12)) * p.yz;
        n.yz = turned(-(uLook.y * k + 0.12)) * n.yz;
        p.xz = turned(uLook.x * mix(0.25, 1.0, k)) * p.xz;
        n.xz = turned(uLook.x * mix(0.25, 1.0, k)) * n.xz;
        p += c;
        p.y += 0.1 + 0.004 * sin(uClock * 0.9);
        vWorld = p * ${TEACHER.size.toFixed(2)} + vec3(${at.map((v, i) => (v + TEACHER.at[i]).toFixed(3)).join(", ")});
        vN = n;
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      ${STROKES}
      ${HELP.replace(/float in_\(.*\n/, "")}
      uniform float uClock;
      uniform float uCrash;
      uniform float uSays;
      varying float vKind;
      varying vec3 vBody;
      varying vec3 vWorld;
      varying vec3 vN;
      void main() {
        int k = int(vKind + 0.5);
        vec3 n = normalize(vN);
        vec3 v = normalize(uCam - vWorld);
        // Going to pieces: a slice of it is not there, another is too bright.
        float slice = floor(vWorld.y * 3.2);
        float bad = uCrash * step(0.45, fract(sin(slice * 12.9 + floor(uClock * 14.0) * 7.7) * 43758.5));
        if (bad > 0.5 && fract(sin(slice * 3.1 + floor(uClock * 14.0)) * 917.3) > 0.72) discard;
        float line_ = fract(vWorld.y * 7.5 + uClock * 0.12);
        float px = fwidth(vWorld.y * 7.5);
        // Written in lines of light: each fades below the last. Low down, there
        // are fewer of them.
        float low = smoothstep(4.2, 0.6, vWorld.y);
        if (line_ < low * 0.62 && px < 0.7) discard;
        float lit = in_(0.26 - dot(n, normalize(vec3(0.35, 0.8, 0.5))));
        vec3 col = mix(${ink("#7fe6f4")}, ${ink("#eaffff")}, lit);
        col = mix(col, ${ink("#2fa8c4")}, in_(0.02 - dot(n, normalize(vec3(0.35, 0.8, 0.5)))) * 0.8);
        float edge_ = 1.0 - max(dot(n, v), 0.0);
        col = mix(col, ${ink("#ffffff")}, in_(0.62 - edge_));
        if (k == ${K.HEAD} && vBody.z > ${CHIN[2].toFixed(3)}) {
          vec2 h = vec2(vBody.x, vBody.y - ${CHIN[1].toFixed(3)});
          vec2 m = vec2(abs(h.x), h.y);
          vec3 dark = ${ink("#14809c")};
          // Lids nearly down, one line each; a brow that is only a shade; a mouth.
          col = mix(col, ${ink("#7fe8f4")}, in_(oval(m - vec2(0.032, 0.104), vec2(0.021, 0.0135))));
          col = mix(col, dark, in_(stroke(m, vec2(0.0145, 0.101), vec2(0.031, 0.0962), 0.0016)));
          col = mix(col, dark, in_(stroke(m, vec2(0.031, 0.0962), vec2(0.05, 0.1015), 0.0016)));
          col = mix(col, ${ink("#3fb8d0")}, in_(stroke(m, vec2(0.013, 0.121), vec2(0.05, 0.1285), 0.0022)));
          col = mix(col, dark, in_(stroke(h, vec2(-0.017, 0.0395), vec2(0.017, 0.0395), 0.0013)));
          col = mix(col, ${ink("#7fe8f4")}, in_(oval(h - vec2(0.0, 0.0335), vec2(0.0125, 0.0036))));
          if (uSays > 0.5) col = mix(col, ${ink("#0b5a74")}, in_(oval(h - vec2(0.0, 0.0375), vec2(0.0135, 0.0035 * uSays))));
          // Seams: it was assembled.
          col = mix(col, ${ink("#7fe8f4")}, in_(abs(m.x - 0.056 + 0.12 * abs(h.y - 0.09)) - 0.0007));
        }
        col *= mix(1.0, 0.72, smoothstep(0.55, 0.9, line_) * (1.0 - smoothstep(0.3, 0.8, px)));
        vec3 red = vec3(dot(col, vec3(0.3, 0.5, 0.2))) * vec3(2.2, 0.32, 0.26);
        col = mix(col, red, uCrash * (0.75 + 0.25 * bad));
        col += bad * vec3(0.16, 0.02, 0.02);
        col = cityFog(col, vWorld, 1.0);
        gl_FragColor = vec4(col, 0.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.name = "class_teacher";
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.visible = false;
  scene.add(mesh);
  const making = teacherModel();
  let made = false;
  return {
    meshes: [mesh],
    make() {
      if (made) return true;
      const step = making.next();
      if (step.done) arrived(step.value, mesh);
      made = Boolean(step.done);
      return made;
    },
    /** `x`, `z`: whom to look at, in the room's metres. */
    update(seen, dt, [x, z] = [0, 0]) {
      mesh.visible = made && seen;
      if (!mesh.visible) return;
      own.uSays.value = mouthOf("teacher", uniforms.uTime.value);
      const far = z - TEACHER.at[2];
      const to = [Math.max(-0.75, Math.min(0.75, Math.atan2(x, far))), 0.16 + 0.42 / Math.max(far * 0.22, 0.8)];
      const ease = 1 - Math.exp(-dt * 1.6);
      own.uLook.value.x += (to[0] - own.uLook.value.x) * ease;
      own.uLook.value.y += (to[1] - own.uLook.value.y) * ease;
    },
    dispose() {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
}
