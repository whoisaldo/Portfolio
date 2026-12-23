// src/world/students.js: who stands before Arasaka Academy
// (students-model.js), painted as the crew is (crew.js): two flat values and
// a line, faces drawn on in the shader. One draw for the seven, and one for
// their outline.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { pot } from "./cel-paint.js";
import { HEATED, heatTable } from "./body-heat.js";
import { STROKES } from "./heroes.js";
import { HEADS, JOINTS, K, KINDS, LIMBS, STUDENTS, WHO, studentsModel } from "./students-model.js";
import { ACADEMY, PEOPLE, place } from "./academy-places.js";

const FAR = 90;
// In the street's light, and out of it.
const PAINT = {
  FACE_A: ["#ecc9ae", "#8d6f88"], SKIN_A: ["#ecc9ae", "#8d6f88"], FACE_B: ["#f4dfd2", "#9886a8"], SKIN_B: ["#f4dfd2", "#9886a8"], FACE_C: ["#a5714e", "#54394e"], SKIN_C: ["#a5714e", "#54394e"],
  HAIR_INK: ["#353447", "#13121f"], HAIR_BROWN: ["#5c4438", "#271b22"], HAIR_FAIR: ["#ead9a4", "#9a7f72"], HAIR_ASH: ["#b9c0d0", "#636a8c"], HAIR_RUST: ["#a8482c", "#512030"],
  BLAZER: ["#4d4b58", "#23222f"], SLEEVE: ["#4d4b58", "#23222f"], COLLAR: ["#971b2c", "#4f0d1f"], SHIRT: ["#25232e", "#100f18"], SLACKS: ["#3a3946", "#191823"], SKIRT: ["#42404d", "#1c1b27"], TIGHTS: ["#23212c", "#0f0e16"],
  SHOE: ["#2c2832", "#110f17"], SOLE: ["#0f0e14", "#0a090e"], BAG: ["#2c3350", "#121627"], TABLET: ["#8ff3ff", "#8ff3ff"], WREATH: ["#aeb7c8", "#4a5270"], LENS: ["#ff3a4c", "#ff3a4c"],
  PLATE: ["#2b3044", "#0e111c"], CLOTH: ["#1f2230", "#0c0d15"], STRAP: ["#191a25", "#0a0a11"], VISOR: ["#ff2338", "#ff2338"], RIFLE: ["#454c60", "#181b28"],
};
const vec = (c) => `vec3(${c.map((v) => v.toFixed(5)).join(", ")})`;
const ink = (hex) => vec(pot(hex));
const INK = ink("#0b0d24");
const COUNT = WHO.length * LIMBS.length;

const PLACE = /* glsl */ `
  attribute float aKind;
  attribute float aPart;
  uniform mat4 uParts[${COUNT}];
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
    vHead = position - uHeads[vPart / 5];
    vBody = vec3(position.x, vHead.y + 1.47, position.z); // (as if all were one height)
    vec4 w = uParts[vPart] * vec4(position, 1.0);
    vWorld = w.xyz;
    vN = mat3(uParts[vPart]) * normal;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform float uShut[${WHO.length}];
  varying float vKind;
  varying vec3 vHead;
  varying vec3 vBody;
  varying vec3 vWorld;
  varying vec3 vN;
  varying vec2 vFold;
  flat varying int vPart;
  ${heatTable(KINDS)}
  const vec3 LIT[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][0])).join(", ")});
  const vec3 SHADE[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][1])).join(", ")});
  ${STROKES}
  vec3 line_(vec3 col, float d) { return mix(col, ${INK}, in_(d)); }
  vec3 face(vec3 col, vec2 p, float open, float girl, vec3 dark, vec3 iris) {
    vec2 m = vec2(abs(p.x), p.y);
    // The fringe's shade, the nose's, and under the lip.
    col = mix(col, dark, in_(0.139 - 0.1 * m.x - p.y));
    col = mix(col, dark, in_(max(max(p.x - 0.008, -p.x - 0.005), max(p.y - 0.076 + 0.35 * m.x, 0.069 - p.y))));
    col = eye(col, vec2(m.x - 0.0335, p.y - 0.104), mix(vec2(0.0172, 0.0096), vec2(0.0186, 0.0128), girl), 0.14, open, mix(0.0024, 0.0029, girl), iris, ${ink("#eef0f6")}, ${ink("#a9a6bd")});
    col = line_(col, stroke(m, vec2(0.014, 0.1235), vec2(0.053, 0.131), mix(0.0026, 0.0015, girl)));
    if (girl > 0.5) col = mix(col, ${ink("#a8505c")}, in_(oval(p - vec2(0.0, 0.0405), vec2(0.013, 0.0045))));
    col = line_(col, stroke(p, vec2(-0.013, 0.0405), vec2(0.014, 0.0415), 0.0011));
    return mix(col, dark, in_(stroke(p, vec2(-0.006, 0.031), vec2(0.006, 0.031), 0.0011)));
  }
  void main() {
    int k = int(floor(vKind + 0.5));
    int who = vPart / 5;
    vec3 n = normalize(vN);
    float sun = sunOut(vWorld);
    // The street's cold light from over the road; the hall's from behind
    // them comes after, along their edge.
    float lit = in_(0.06 - dot(n, sun > 0.5 ? uSunTo : normalize(vec3(-0.5, 0.5, -0.72))));
    if ((k == ${K.SKIN_A} || k == ${K.SKIN_B} || k == ${K.SKIN_C}) && vPart % 5 == 1) lit *= 1.0 - in_(-0.03 + 0.4 * vHead.x - vHead.y);
    float off = abs(fract(vFold.y) - 0.5);
    float wide = vFold.x * mix(0.62, 1.38, fract(sin(floor(vFold.y) * 12.9898 + float(vPart) * 4.1) * 43758.5453));
    lit *= 1.0 - in_(off - wide + 0.012) * smoothstep(0.015, 0.03, vFold.x);
    vec3 shade = SHADE[k];
    vec3 light = LIT[k];
    vec3 b = vec3(abs(vBody.x), vBody.y, vBody.z);
    float girl = who == 1 || who == 2 ? 1.0 : 0.0;
    float ink_ = 1.0;
    if (k == ${K.BLAZER}) {
      // Dark red down each flank from under the arm, wider as it falls, and
      // the same in two short cuts at the back's seams.
      float red = b.z > 0.0 ? max(0.104 + (b.y - 0.86) * 0.05 - b.x, b.y - 1.2 - (b.x - 0.105) * 1.3) : max(0.122 + (b.y - 0.86) * 0.06 - b.x, b.y - 1.17);
      if (b.z < 0.0) red = min(red, stroke(b.xy, vec2(0.128, 1.18), vec2(0.108, 1.29), 0.011));
      float r = in_(red);
      light = mix(light, ${ink("#a32436")}, r);
      shade = mix(shade, ${ink("#560f22")}, r);
      ink_ = abs(red) - 0.0016;
      if (b.z > 0.0) {
        // The lapels: turned back red to the button, the black shirt between.
        float open = b.x - max((b.y - 1.13) * 0.27, 0.0);
        float lapel = max(b.x - 0.03 - max((b.y - 1.13) * 0.42, 0.0) - 0.012 * step(1.3, b.y), 1.15 - b.y);
        light = mix(light, mix(${ink("#5a5866")}, ${ink("#971b2c")}, step(1.275, b.y)), in_(lapel));
        shade = mix(shade, mix(${ink("#2c2a39")}, ${ink("#4f0d1f")}, step(1.275, b.y)), in_(lapel));
        ink_ = min(ink_, abs(lapel) - 0.0014);
        light = mix(light, ${ink("#25232e")}, in_(open) * step(1.13, b.y));
        shade = mix(shade, ${ink("#100f18")}, in_(open) * step(1.13, b.y));
        ink_ = min(ink_, max(abs(open) - 0.0014, 1.13 - b.y));
        ink_ = min(ink_, max(b.x - 0.0013, b.y - 1.13)); // where it closes
        ink_ = min(ink_, length(vec2(vBody.x + 0.018, abs(b.y - 1.045) - 0.045)) - 0.0065);
        ink_ = min(ink_, max(abs(b.y - 0.955 - 0.1 * b.x) - 0.0013, abs(b.x - 0.1) - 0.042));
      } else ink_ = min(ink_, max(b.x - 0.0012, b.y - 1.36));
    } else if (k == ${K.SLEEVE}) {
      // Two buttons at the cuff.
      ink_ = 1.0;
    } else if (k == ${K.SKIRT}) {
      float hem = in_(abs(b.y - 0.645) - 0.009);
      light = mix(light, ${ink("#a32436")}, hem);
      shade = mix(shade, ${ink("#560f22")}, hem);
    }
    vec3 dim = shade;
    if (sun > 0.0) {
      float dusk = duskOf();
      shade = mix(shade, light * mix(vec3(0.52, 0.46, 0.6), vec3(0.56, 0.4, 0.42), dusk), sun);
      light = mix(light, light * mix(vec3(1.12, 1.08, 0.98), vec3(1.22, 0.86, 0.6), dusk), sun);
    }
    vec3 col = mix(shade, light, lit);
    float thick = 0.03 * smoothstep(0.03, 0.16, wide);
    float px = max(fwidth(vFold.y), 1e-5);
    if (px < 0.3 && vFold.x > 0.03) col = mix(col, mix(shade * 0.55, ${INK}, 0.35), clamp(0.5 - (off - thick) / px, 0.0, 1.0) * min(thick * 2.0 / px, 1.0));
    if (k == ${K.BLAZER} && b.z > 0.0) {
      // The school's shield on the left breast, cream, the mark on it in red.
      vec2 q = vBody.xy - vec2(0.098, 1.262);
      float shield = max(abs(q.x) - 0.0235 + max(-q.y - 0.012, 0.0) * 0.8, abs(q.y) - 0.036);
      col = line_(col, shield - 0.0022);
      col = mix(col, mix(${ink("#a89c86")}, ${ink("#f0e6c8")}, max(lit, sun)), in_(shield));
      float sign_ = min(abs(length(q - vec2(0.0, 0.004)) - 0.0145) - 0.0024, max(min(abs(q.x) - 0.0022, abs(abs(q.x) - 0.0075) - 0.0018), abs(q.y - 0.004) - 0.0085 + abs(q.x) * 0.4));
      col = mix(col, ${ink("#b01c30")}, in_(sign_));
    }
    col = line_(col, ink_);
    float open = 1.0 - uShut[who];
    if (vHead.z > 0.0) {
      if (k == ${K.FACE_A}) col = face(col, vHead.xy, open, girl, dim, who == 0 ? ${ink("#6f8fb8")} : ${ink("#7f7a9c")});
      else if (k == ${K.FACE_B}) col = face(col, vHead.xy, open, girl, dim, ${ink("#4fa8b8")});
      else if (k == ${K.FACE_C}) col = face(col, vHead.xy, open, girl, dim, ${ink("#b87a3a")});
    }
    if (k == ${K.HAIR_FAIR} || k == ${K.HAIR_RUST} || k == ${K.HAIR_INK} || k == ${K.HAIR_BROWN}) {
      // A lock or two picked out.
      float strand = abs(fract(atan(vHead.x, vHead.z + 0.02) * 4.2 + vHead.y * 1.4) - 0.5);
      col = mix(col, mix(shade * 0.7, ${INK}, 0.3), in_(strand - 0.035) * 0.7);
    } else if (k == ${K.PLATE}) {
      // Plates, edged; Arasaka's red on the shoulder and the breast.
      if (vPart % 5 == 1 && vBody.z > 0.0) {
        col = line_(col, min(abs(b.y - 1.13) - 0.0018, max(b.x - 0.0016, b.y - 1.34)));
        col = mix(col, ${ink("#ff2338")}, in_(max(abs(vBody.x - 0.11) - 0.03, abs(b.y - 1.265) - 0.005)));
      } else if (vPart % 5 > 2 && b.y > 1.15) col = mix(col, ${ink("#d01c32")}, in_(abs(b.y - 1.225) - 0.008));
      else if (vPart % 5 == 2) col = line_(col, min(abs(vHead.y - 0.066 - abs(vHead.x) * 0.3) - 0.0016, max(b.x - 0.0016, vHead.y - 0.06)));
    } else if (k == ${K.BAG}) {
      col = line_(col, abs(b.y - 0.8 - vBody.z * 0.1) - 0.002);
    } else if (k == ${K.TABLET}) {
      col = mix(col, ${ink("#1f7f9c")}, step(0.45, fract(b.y * 42.0)) * step(abs(vBody.x + 0.03), 0.07));
    }
    float glow = k == ${K.TABLET} || k == ${K.LENS} || k == ${K.VISOR} ? 1.0 : 0.3;
    if (sun < 0.5 && glow < 0.65) {
      // The hall behind them, white along an edge.
      vec3 v = normalize(uCam - vWorld);
      float d = 0.5 + dot(n, v) - max(dot(n, normalize(vec3(${ACADEMY[0].toFixed(1)}, 3.6, ${(ACADEMY[2] + 1).toFixed(1)}) - vWorld)), 0.0) * 1.0;
      col = mix(col, ${ink("#cdeeff")}, in_(d) * (1.0 - smoothstep(0.16, 0.3, fwidth(d))));
    }
    col = cityFog(col, vWorld, glow);
    gl_FragColor = vec4(col, ${HEATED});
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const HULL = /* glsl */ `
  ${PLACE}
  uniform vec2 uScreen;
  void main() {
    mat4 m = uParts[int(aPart + 0.5)];
    gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.0);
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
/** 1 between two moments of the round, eased in and out over `by`. */
const spell = (t, from, to, by) => smooth(from, from + by, t) * (1 - smooth(to - by, to, t));

export const ROUND = 24; // seconds, the whole of it

/** How each part of each of them is turned at a moment, and whose eyes are
 *  shut. `looks`: how far each has looked round at whoever is near. */
export function studentsAt(clock, looks = {}) {
  const t = ((clock % ROUND) + ROUND) % ROUND;
  const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
  const look = (n) => looks[n] ?? 0;
  const says = spell(t, 2, 11, 0.8);
  const reads = 1 - spell(t, 14, 18, 0.8);
  const turns = {
    bag: { torso: [0.012 * w(5), 0.05 * w(2), 0.02], head: [0.03 + 0.03 * w(3), 0.3 * w(2, 0.2) + look("bag"), 0.03] },
    tablet: { torso: [0.03, 0.02 * w(3), 0], head: [0.1 + 0.24 * reads, 0.05 * w(4) + look("tablet") * (1 - reads * 0.6), -0.03], right: [0.03 * w(7), 0, 0], left: [0, 0, 0] },
    talker: { torso: [0.012 * w(6), 0.04 * w(3), -0.03], head: [0.02 + 0.04 * says * w(14), 0.12 + look("talker"), 0.04], right: [-0.14 * says - 0.14 * says * w(12), 0.12 * says * w(6), 0] },
    folded: { torso: [0.012 * w(5, 0.3), 0.02 * w(2), 0.02], head: [0.03 + 0.05 * says * w(8, 0.2), -0.1 + look("folded"), -0.04] },
    // (Nobody home: a slow sway, the head back.)
    wreath: { torso: [-0.06 + 0.02 * w(4), 0, 0.03 * w(3)], head: [-0.2 + 0.05 * w(4, 0.1), 0.1 * w(3, 0.3), 0.06 * w(3, 0.1)] },
    guard: { torso: [0.01 * w(5, 0.6), 0.03 * w(2), 0], head: [0, 0.42 * w(2, 0.1) + look("guard"), 0] },
    post: { torso: [0.01 * w(5, 0.1), 0.03 * w(2, 0.4), 0], head: [0, 0.42 * w(2, 0.6) + look("post"), 0] },
  };
  return { turns, shut: WHO.map((n, i) => (n === "wreath" ? 1 : spell(t, 2.6 + i * 3.7, 2.8 + i * 3.7, 0.08))) };
}

export function createStudents(scene, shared, { reduced = false } = {}) {
  const parts = Array.from({ length: COUNT }, () => new THREE.Matrix4());
  const uniforms = {
    ...shared,
    uParts: { value: parts },
    uHeads: { value: WHO.map((n) => new THREE.Vector3(...HEADS[n])) },
    uShut: { value: new Array(WHO.length).fill(0) },
    uScreen: { value: new THREE.Vector2(1440, 900) },
  };
  const drawn = new THREE.Mesh(undefined, new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT }));
  const line = new THREE.Mesh(undefined, new THREE.ShaderMaterial({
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
  drawn.name = drawn.material.name = "students";
  line.name = line.material.name = "students_line";
  line.onBeforeRender = (renderer) => renderer.getDrawingBufferSize(uniforms.uScreen.value);
  for (const mesh of [drawn, line]) {
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    scene.add(mesh);
  }
  const stands = WHO.map((n) => {
    const [u, v, w, turned] = PEOPLE[n];
    return { at: place(u, v, w), yaw: Math.PI + turned };
  });
  const spots = stands.map(({ at, yaw }) => new THREE.Matrix4().makeRotationY(yaw).setPosition(...at));
  const turn = new THREE.Matrix4();
  const euler = new THREE.Euler(0, 0, 0, "YXZ");
  const looks = {};
  let before = null;
  /** They look round at whoever comes near. */
  const watch = (clock) => {
    const dt = before === null ? 1 : Math.min(Math.max(clock - before, 0), 0.1);
    before = clock;
    const eye = shared.uCam.value;
    WHO.forEach((n, i) => {
      if (n === "wreath") return;
      const { at, yaw } = stands[i];
      const [dx, dz] = [eye.x - at[0], eye.z - at[2]];
      const way = ((((Math.atan2(dx, dz) - yaw) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const want = Math.hypot(dx, dz) < (STUDENTS.includes(n) ? 6 : 12) && Math.abs(way) < 1.7 ? Math.max(-0.95, Math.min(0.95, way)) : 0;
      looks[n] = (looks[n] ?? 0) + (want - (looks[n] ?? 0)) * (1 - Math.exp(-dt * 3.2));
    });
  };
  const pose = (clock) => {
    const { turns, shut } = studentsAt(clock, looks);
    WHO.forEach((n, i) => {
      parts[i * 5].copy(spots[i]);
      LIMBS.slice(1).forEach((limb, j) => {
        const [x, y, z] = JOINTS[n][limb];
        const m = parts[i * 5 + 1 + j].makeTranslation(x, y, z);
        m.multiply(turn.makeRotationFromEuler(euler.set(...(turns[n][limb] ?? [0, 0, 0]))));
        m.multiply(turn.makeTranslation(-x, -y, -z)).premultiply(parts[i * 5 + (limb === "torso" ? 0 : 1)]);
      });
    });
    uniforms.uShut.value = shut;
  };
  pose(0);
  const making = studentsModel();
  let made = false;
  return {
    meshes: [drawn, line],
    /** The next step of making them; true once they are. */
    make() {
      if (made) return true;
      const step = making.next();
      if (step.done) drawn.geometry = line.geometry = step.value;
      made = Boolean(step.done);
      return made;
    },
    update(seen = true) {
      const near = made && seen && Math.hypot(shared.uCam.value.x - ACADEMY[0], shared.uCam.value.z - ACADEMY[2]) < FAR;
      drawn.visible = line.visible = near;
      if (!near || reduced) return;
      watch(shared.uTime.value);
      pose(shared.uTime.value);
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
