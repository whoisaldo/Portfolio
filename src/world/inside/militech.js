// src/world/inside/militech.js: Militech, all of it that could be sent in an
// hour: infantry in brown plate with yellow in the visor, the Basilisk, which has
// two guns and no wheels, and the Manticore, that flies. The men are one draw and
// its line, eighteen of them; where each is, how it does and how flat it is comes
// from heavy-rules.js. The machines are made with kit.js, to be painted with the
// plain they are on (badlands.js).
import * as THREE from "three";
import { COMMON } from "../glsl.js";
import { HEATED, heatTable } from "../body-heat.js";
import { STROKES } from "../heroes.js";
import { ball, box, limb, sheet, wrap } from "../heroes-model.js";
import { BODIES, arrived, standIn } from "../stand-in.js";
import { build, ink } from "./kit.js";

const KINDS = ["PLATE", "CLOTH", "VISOR", "GUN", "BAND", "SKIN", "FLASH", "SHOT", "SHADE", "POUCH"];
const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const PAINT = { PLATE: ["#c08a4a", "#4a2c24"], CLOTH: ["#8a6038", "#2e1c1e"], VISOR: ["#fff27a", "#ffd23a"], GUN: ["#5a4038", "#1c1218"], BAND: ["#ffe05a", "#a8701e"], SKIN: ["#e0a070", "#6a3a34"], FLASH: ["#fff6c0", "#fff6c0"], SHOT: ["#fff0a0", "#fff0a0"], SHADE: ["#7a3c1e", "#7a3c1e"], POUCH: ["#a87444", "#3c2420"] };

/** One of them, his rifle at his cheek. Parts: 0 what is over his belt, 1 and 2
 *  his legs, 3 what comes out of the gun, 4 his shadow. */
function man(m, sun, long) {
  for (const s of [1, -1]) {
    const p = s > 0 ? 1 : 2;
    const [h, k, a] = [[s * 0.09, 0.94, 0], [s * 0.15, 0.52, 0.1 * (s > 0 ? 1 : -0.4)], [s * 0.17, 0.12, s > 0 ? 0.08 : -0.16]];
    limb(m, K.CLOTH, p, [[...h, 0.11], [...k, 0.082], [...a, 0.07]], 9, true);
    box(m, K.PLATE, p, [k[0] - 0.075, k[1] - 0.09, k[2] + 0.03], [k[0] + 0.075, k[1] + 0.1, k[2] + 0.11]);
    limb(m, K.PLATE, p, [[k[0], k[1] - 0.12, k[2] + 0.02, 0.078], [a[0], a[1] + 0.1, a[2] + 0.02, 0.08]], 7);
    box(m, K.GUN, p, [a[0] - 0.062, 0, a[2] - 0.1], [a[0] + 0.062, 0.12, a[2] + 0.19]);
  }
  limb(m, K.CLOTH, 0, [[0, 0.88, 0, 0.17, 0.13], [0, 1.1, 0, 0.165, 0.13], [0, 1.34, 0.0, 0.19, 0.14], [0, 1.46, 0, 0.13, 0.1]], 12);
  // The vest: plates before and behind, pouches on a belt, a strip that shines.
  wrap(m, K.PLATE, 0, [0, 0], [[1.02, 0.19, 0.155], [1.2, 0.195, 0.165], [1.4, 0.21, 0.165], [1.48, 0.15, 0.12]], 0.05, 0.03);
  for (const x of [-0.13, -0.045, 0.045, 0.13]) box(m, K.POUCH, 0, [x - 0.037, 0.93, 0.13], [x + 0.037, 1.06, 0.2]);
  box(m, K.BAND, 0, [0.05, 1.3, 0.155], [0.13, 1.335, 0.175]);
  box(m, K.GUN, 0, [-0.16, 1.0, -0.26], [0.16, 1.42, -0.14]);
  for (const s of [1, -1]) {
    ball(m, K.PLATE, 0, [s * 0.225, 1.41, 0], [0.095, 0.1, 0.105], 9);
    const [e, w] = s < 0 ? [[-0.36, 1.26, 0.16], [-0.09, 1.38, 0.3]] : [[0.3, 1.2, 0.26], [0.03, 1.36, 0.52]];
    limb(m, K.CLOTH, 0, [[s * 0.23, 1.4, 0, 0.07], [...e, 0.06]], 8, true);
    limb(m, K.PLATE, 0, [[...e, 0.062], [...w, 0.048]], 7, true);
    ball(m, K.SKIN, 0, w, [0.045, 0.045, 0.05], 7);
  }
  box(m, K.GUN, 0, [-0.045, 1.4, 0.12], [0.02, 1.5, 0.72]);
  limb(m, K.GUN, 0, [[-0.012, 1.46, 0.7, 0.016], [-0.012, 1.46, 0.98, 0.016]], 6);
  box(m, K.GUN, 0, [-0.035, 1.5, 0.26], [0.01, 1.555, 0.42]);
  box(m, K.GUN, 0, [-0.035, 1.22, 0.36], [0.01, 1.4, 0.44]);
  // The helmet, shut, and one line of yellow in it.
  limb(m, K.CLOTH, 0, [[0, 1.46, 0.0, 0.075], [0, 1.56, 0.03, 0.07]], 9);
  ball(m, K.PLATE, 0, [0, 1.67, 0.02], [0.125, 0.135, 0.145], 14);
  box(m, K.GUN, 0, [-0.09, 1.55, 0.09], [0.09, 1.66, 0.165]);
  limb(m, K.VISOR, 0, [[-0.1, 1.665, 0.115, 0.016], [-0.05, 1.655, 0.162, 0.018], [0.05, 1.655, 0.162, 0.018], [0.1, 1.665, 0.115, 0.016]], 6, true);
  box(m, K.BAND, 0, [0.07, 1.745, 0.05], [0.12, 1.765, 0.09]);
  // A star at the mouth of it; what flies (a metre for each it has to go).
  for (const a of [0.2, 1.25, 2.3]) m.flat([[-0.012 - 0.2 * Math.cos(a), 1.46 - 0.2 * Math.sin(a), 1.02], [-0.012 + 0.035 * Math.sin(a), 1.46 - 0.035 * Math.cos(a), 1.02], [-0.012 + 0.2 * Math.cos(a), 1.46 + 0.2 * Math.sin(a), 1.02], [-0.012 - 0.035 * Math.sin(a), 1.46 + 0.035 * Math.cos(a), 1.02]], K.FLASH, 3);
  limb(m, K.SHOT, 3, [[-0.012, 1.46, 1.05, 0.009], [-0.012, 1.46, 2.05, 0.009]], 4);
  // As long again as he is, and again, away from the sun.
  const l = Math.hypot(sun[0], sun[2]);
  const [ax, az] = [-sun[0] / l, -sun[2] / l];
  const at = (u, w) => [ax * u * long - az * w, 0.02, az * u * long + ax * w];
  m.flat([at(-0.1, 0.17), at(3.4, 0.24), at(3.4, -0.24), at(-0.1, -0.17)], K.SHADE, 4);
  m.flat([at(3.4, 0.26), at(4.8, 0.2), at(4.8, -0.2), at(3.4, -0.26)], K.SHADE, 4);
  m.flat([at(4.8, 0.12), at(5.4, 0.1), at(5.4, -0.1), at(4.8, -0.12)], K.SHADE, 4);
}

const VERTEX = /* glsl */ `
  attribute float aKind;
  attribute float aPart;
  attribute vec4 iAt;    // where, and which way
  attribute vec4 iHow;   // flat, firing, how far he has walked, whether he is there
  attribute float iFar;  // to what he shoots at
  uniform float uClock;
  varying float vKind;
  varying vec3 vWorld;
  varying vec3 vBody;
  varying vec3 vN;
  varying float vFlat;
  void posed(inout vec3 p, inout vec3 n) {
    int part = int(aPart + 0.5);
    float who = float(gl_InstanceID);
    if (part == 1 || part == 2) {
      float a = 0.6 * sin(iHow.z * 2.4) * (part == 1 ? 1.0 : -1.0) * (1.0 - iHow.y);
      // (Not standing in his own steps: only as he goes.)
      a *= clamp(iHow.z, 0.0, 1.0);
      p.y -= 0.94;
      p.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.yz;
      p.y += 0.94;
    } else if (part == 3) {
      // Now and then, and only with nothing on him.
      float n_ = floor(uClock * 24.0 + who * 1.7);
      float is = iHow.y * step(iHow.x, 0.0) * step(0.55, fract(sin(n_ * 12.9 + who * 4.1) * 43758.5));
      if (int(aKind + 0.5) == ${K.SHOT}) {
        float go = fract(sin(n_ * 7.3 + who) * 977.0);
        p.z = 1.05 + (p.z - 1.05) * 3.2 + go * max(iFar - 5.0, 0.0);
        p.y += (p.z - 1.05) / max(iFar, 1.0) * 0.75;
      }
      p *= is;
    }
    float s = iHow.x;
    if (part == 4) p *= 1.0 - step(0.5, s);
    else {
      // Off the ground he is laid back in the air; and then he is not there to.
      float up = max(iAt.y, 0.0) * (1.0 - step(0.001, s));
      float a = -0.34 * min(up, 1.6) * (0.6 + 0.4 * sin(who * 3.0));
      p.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.yz;
      n.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * n.yz;
      p.y *= mix(1.0, 0.035, s);
      p.xz *= mix(1.0, 1.75, s);
      n = normalize(mix(n, vec3(0.0, 1.0, 0.0), s * 0.9));
    }
    float c = cos(iAt.w), z = sin(iAt.w);
    mat2 r = mat2(c, -z, z, c);
    if (part != 4) { p.xz = r * p.xz; n.xz = r * n.xz; }
    p += part == 4 ? vec3(iAt.x, 0.0, iAt.z) : iAt.xyz;
    p *= 1.0;
    if (iHow.w < 0.5) p = vec3(0.0, -90.0, 0.0);
  }
`;

/** `paint` and `rim` for somebody else's (Arasaka's, tower.js); `long`: how far
 *  their shadows go; `drawn`: how broad a light edge they have all round, where
 *  what is behind them is as dark as they are. */
export function createMen(scene, shared, { many, at, sun, uClock, name = "militech", paint = {}, rim = "#ffe28a", long = 1, drawn: around = 0 }) {
  const worn = { ...PAINT, ...paint };
  const iAt = new THREE.InstancedBufferAttribute(new Float32Array(many * 4), 4);
  const iHow = new THREE.InstancedBufferAttribute(new Float32Array(many * 4), 4);
  const iFar = new THREE.InstancedBufferAttribute(new Float32Array(many), 1);
  for (const a of [iAt, iHow, iFar]) a.setUsage(THREE.DynamicDrawUsage);
  const uniforms = { ...shared, uClock, uScreen: { value: new THREE.Vector2(1440, 900) } };
  const L = Math.hypot(...sun);
  const key = `vec3(${sun.map((c, i) => (i === 1 ? Math.max(c / L, 0.35) : c / L).toFixed(3)).join(", ")})`;
  const drawn = new THREE.Mesh(standIn(BODIES), new THREE.ShaderMaterial({
    name,
    uniforms,
    side: THREE.DoubleSide,
    vertexShader: `${VERTEX}
      void main() {
        vKind = aKind;
        vBody = position;
        vFlat = iHow.x;
        vec3 p = position;
        vec3 n = normal;
        posed(p, n);
        vec4 w = modelMatrix * vec4(p, 1.0);
        vWorld = w.xyz;
        vN = n;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      varying float vKind;
      varying vec3 vWorld;
      varying vec3 vBody;
      varying vec3 vN;
      varying float vFlat;
      ${heatTable(KINDS)}
      const vec3 LIT[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(worn[k][0])).join(", ")});
      const vec3 SHADE[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(worn[k][1])).join(", ")});
      ${STROKES}
      void main() {
        int k = int(floor(vKind + 0.5));
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
        float lit = in_(0.16 - dot(n, normalize(${key})));
        vec3 col = mix(SHADE[k], LIT[k], lit);
        float glow = k == ${K.VISOR} || k == ${K.FLASH} || k == ${K.SHOT} ? 1.0 : 0.3;
        // The sun behind them, all down one side.
        vec3 v = normalize(uCam - vWorld);
        if (glow < 0.5 && k != ${K.SHADE}) {
          float d = 0.5 + dot(n, v) - max(dot(n, normalize(${key})), 0.0) * 1.1;
          col = mix(col, ${ink(rim)}, in_(d) * (1.0 - smoothstep(0.2, 0.4, fwidth(d))));
          ${around ? `col = mix(col, ${ink(rim)}, in_(dot(n, v) - ${around.toFixed(2)}));` : ""}
        }
        if (vFlat > 0.5 && k != ${K.SHADE}) { col = mix(${ink("#4a0c10")}, ${ink("#1c0a0e")}, step(0.5, fract(vBody.x * 6.0 + vBody.y * 3.0))); glow = 0.3; }
        col = cityFog(col, vWorld, glow);
        gl_FragColor = vec4(col, ${HEATED});
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  const line = new THREE.Mesh(drawn.geometry, new THREE.ShaderMaterial({
    name: `${name}_line`,
    uniforms,
    side: THREE.BackSide,
    polygonOffset: true,
    polygonOffsetFactor: 1.5,
    polygonOffsetUnits: 4,
    vertexShader: `${VERTEX}
      uniform vec2 uScreen;
      void main() {
        vec3 p = position;
        vec3 n = normal;
        posed(p, n);
        int k = int(aKind + 0.5);
        if (k == ${K.SHADE} || k == ${K.FLASH} || k == ${K.SHOT}) p = vec3(0.0, -90.0, 0.0);
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
        vec2 way = (mat3(projectionMatrix) * mat3(viewMatrix) * n).xy * uScreen;
        float px = uScreen.y / 900.0 * mix(1.6, 0.5, smoothstep(10.0, 50.0, gl_Position.w));
        gl_Position.xy += way / max(length(way), 1e-5) * px * 2.0 / uScreen * gl_Position.w;
      }`,
    fragmentShader: `void main() {
      gl_FragColor = vec4(${ink("#140a10")}, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  line.onBeforeRender = (renderer) => renderer.getDrawingBufferSize(uniforms.uScreen.value);
  for (const mesh of [drawn, line]) {
    mesh.name = mesh.material.name;
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.matrix.makeTranslation(...at);
    mesh.visible = false;
    scene.add(mesh);
  }
  let made = false;
  return {
    meshes: [drawn, line],
    make() {
      if (made) return true;
      const m = sheet();
      man(m, sun, long);
      const one = m.done();
      const g = new THREE.InstancedBufferGeometry();
      for (const [name, a] of Object.entries(one.attributes)) g.setAttribute(name, a);
      g.setIndex(one.index);
      g.setAttribute("iAt", iAt);
      g.setAttribute("iHow", iHow);
      g.setAttribute("iFar", iFar);
      g.instanceCount = many;
      arrived(g, drawn, line);
      made = true;
      return false;
    },
    /** All of them: [{ x, y, z, yaw, flat, fires, walk, there }], and what they
     *  shoot at ([x, z]). */
    set(men, him) {
      men.forEach((f, i) => {
        iAt.setXYZW(i, f.x, f.y, f.z, f.yaw);
        iHow.setXYZW(i, f.flat, f.fires ? 1 : 0, f.walk, f.there ? 1 : 0);
        iFar.setX(i, Math.hypot(him[0] - f.x, him[1] - f.z) - 0.6);
      });
      for (const a of [iAt, iHow, iFar]) a.needsUpdate = true;
    },
    show(is) {
      drawn.visible = line.visible = is && made;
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

/** A hull through `rows` ([z, half wide at the foot, half wide at the top, foot,
 *  top]), nose to +z. */
const hull = (m, rows, k) => {
  const ring = ([z, a, b, y0, y1]) => [[-a, y0, z], [a, y0, z], [b, y1, z], [-b, y1, z]];
  const rings = rows.map(ring);
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < 4; j++) m.face([rings[i][j], rings[i + 1][j], rings[i + 1][(j + 1) % 4], rings[i][(j + 1) % 4]].reverse(), k);
  m.face([...rings[0]].reverse(), k);
  m.face(rings.at(-1), k);
};

/** The Basilisk: a wedge as wide as a road, four cushions of air under it, a
 *  turret with two guns. On the ground at the origin. K: badlands.js's kinds. */
export function basiliskModel(K) {
  const m = build();
  hull(m, [[-3.4, 1.5, 1.1, 0.75, 1.5], [-2.6, 1.9, 1.45, 0.55, 1.95], [1.2, 1.9, 1.45, 0.55, 1.95], [3.6, 1.3, 1.0, 0.7, 1.05]], K.OLIVE);
  for (const s of [-1, 1]) {
    for (const z of [-1.9, 1.5]) {
      m.block([s * 2.15 - 0.55, 0.35, z - 1.2], [s * 2.15 + 0.55, 1.15, z + 1.2], K.OLIVE);
      m.block([s * 2.15 - 0.45, 0.12, z - 1.05], [s * 2.15 + 0.45, 0.36, z + 1.05], K.IRON);
      m.quad([[s * 2.15 - 0.4, 0.1, z - 1], [s * 2.15 + 0.4, 0.1, z - 1], [s * 2.15 + 0.4, 0.1, z + 1], [s * 2.15 - 0.4, 0.1, z + 1]], K.JET);
      m.block([s * 2.72, 0.7, z - 0.7], [s * 2.76, 0.82, z + 0.7], K.LAMP, { lined: false });
    }
    m.block([s * 0.95 - 0.2, 1.2, 2.55], [s * 0.95 + 0.2, 1.32, 2.95], K.LAMP, { lined: false });
  }
  hull(m, [[-1.9, 0.75, 0.55, 1.9, 2.35], [-1.2, 1.05, 0.75, 1.9, 2.75], [0.5, 1.0, 0.7, 1.9, 2.7], [1.3, 0.55, 0.4, 1.95, 2.3]], K.OLIVE);
  for (const s of [-1, 1]) {
    m.tube([[s * 0.34, 2.3, 0.9], [s * 0.34, 2.36, 4.3]], 0.1, K.IRON, 8);
    m.tube([[s * 0.34, 2.355, 3.9], [s * 0.34, 2.365, 4.5]], 0.15, K.IRON, 8);
    flare(m, K, [s * 0.34, 2.37, 4.6], 0.75, 22, 0.05);
  }
  m.block([-0.5, 2.7, -0.9], [0.3, 2.95, -0.2], K.IRON);
  m.tube([[0.5, 2.7, -1.0], [0.5, 4.2, -1.1]], 0.018, K.IRON, 4);
  return m.done();
}
/** What comes out of a gun: a star, and the way it goes, `long` metres of it. */
const flare = (m, K, [x, y, z], r, long, w) => {
  for (const a of [0.1, 0.9, 1.7, 2.5]) m.quad([[x - r * Math.cos(a), y - r * Math.sin(a), z], [x + r * 0.16 * Math.sin(a), y - r * 0.16 * Math.cos(a), z], [x + r * Math.cos(a), y + r * Math.sin(a), z], [x - r * 0.16 * Math.sin(a), y + r * 0.16 * Math.cos(a), z]], K.FIRE_, [[0, 0], [0, 0], [0, 0], [0, 0]]);
  m.tube([[x, y, z], [x, y - 0.02 * long, z + long]], w, K.FIRE_, 4);
};
/** The Manticore: a long body slung under two pairs of engines. */
export function manticoreModel(K) {
  const m = build();
  hull(m, [[-4.6, 0.5, 0.35, 0.3, 1.2], [-3.2, 1.2, 0.9, -0.5, 1.4], [1.0, 1.3, 1.0, -0.6, 1.5], [3.4, 0.9, 0.55, -0.4, 0.8], [4.7, 0.3, 0.2, -0.2, 0.2]], K.OLIVE);
  m.face([[-0.72, 1.18, 1.9], [0.72, 1.18, 1.9], [0.5, 0.66, 3.7], [-0.5, 0.66, 3.7]].reverse(), K.PANE);
  for (const s of [-1, 1]) {
    for (const z of [-2.5, 1.5]) {
      m.block([s * 1.9 - 0.75, 0.55, z - 0.35], [s * 1.9 + 0.75, 0.75, z + 0.35], K.IRON);
      m.block([s * 3.1 - 0.62, 0.1, z - 1.05], [s * 3.1 + 0.62, 1.25, z + 1.05], K.OLIVE);
      m.block([s * 3.1 - 0.5, -0.12, z - 0.9], [s * 3.1 + 0.5, 0.12, z + 0.9], K.IRON);
      m.quad([[s * 3.1 - 0.46, -0.14, z - 0.85], [s * 3.1 + 0.46, -0.14, z - 0.85], [s * 3.1 + 0.46, -0.14, z + 0.85], [s * 3.1 - 0.46, -0.14, z + 0.85]], K.JET);
      m.quad([[s * 3.1 - 0.36, -0.16, z], [s * 3.1 + 0.36, -0.16, z], [s * 3.1 + 0.1, -2.6, z], [s * 3.1 - 0.1, -2.6, z]], K.JET);
    }
    m.block([s * 1.36, -0.1, -1.6], [s * 1.4, 0.1, 1.2], K.LAMP, { lined: false });
    m.tube([[s * 0.55, -0.62, 1.2], [s * 0.55, -0.66, 3.2]], 0.09, K.IRON, 7);
    flare(m, K, [s * 0.55, -0.66, 3.3], 0.6, 20, 0.04);
  }
  m.block([-0.08, 1.4, -4.6], [0.08, 2.7, -3.4], K.OLIVE);
  return m.done();
}
