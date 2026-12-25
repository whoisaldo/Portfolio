// src/world/inside/pull-marks.js: what a pull of the Cyberskeleton's is seen by
// (roam/heavy.js), on any floor: the ring where it is pointed, the ground it broke,
// and the stones and dust that go up. badlands.js and tower.js each have it in
// their own colours.
import * as THREE from "three";
import { COMMON } from "../glsl.js";
import { HELP, ink } from "./kit.js";

const HOLES = 14; // how many places it has been are still to be seen
const roll = (i) => { const s = Math.sin(i * 67.3 + 5.1) * 43758.5453; return s - Math.floor(s); };
const EARTH = { stone: ["#6a3626", "#d8924c"], dust: ["#c8824a", "#ffd890", "#ffeec0"], crown: ["#5a2c22", "#a8663a"] };
const f = (v) => v.toFixed(4);

/** For a floor's own GLSL, with `p` in the room's metres: what it needs declared,
 *  where it has been (`marks`, into `lit`; `way`: where shadows go), and where it
 *  is pointed (`LOOK`). */
export const MARKS = `uniform vec4 uPull; uniform vec3 uHoles[${HOLES}];`;
export const marks = ({ way: [ax, az], low, lit, gap, edge, crack }) => /* glsl */ `
    for (int i = 0; i < ${HOLES}; i++) {
      vec3 h = uHoles[i];
      if (h.z < 0.1) continue;
      vec2 q = p - h.xy;
      float l = length(q);
      if (l > h.z * 1.7) continue;
      float a_ = atan(q.y, q.x);
      float jag = 0.16 * h.z * (noise(vec2(a_ * 3.0, float(i))) - 0.5);
      float in_h = in_(l - h.z * 0.92 + jag);
      vec3 b = mix(${ink(lit)}, ${ink(low)}, step(0.0, dot(q, vec2(${f(-ax)}, ${f(-az)})) - h.z * 0.12 + jag));
      // Plates of it, broken, and what is between them.
      float spoke = abs(fract(a_ * 1.75 + 0.3 * noise(q * 0.9)) - 0.5) / 1.75 * l;
      float round_ = abs(fract(l / h.z * 3.0 + 0.3 * noise(q * 1.1)) - 0.5) / 3.0 * h.z;
      b = mix(b, ${ink(gap)}, in_(min(spoke, round_) - 0.05));
      lit = mix(lit, b, in_h);
      lit = mix(lit, ${ink(edge)}, in_(abs(l - h.z * 0.95 + jag) - 0.09) * step(0.0, dot(q, vec2(${f(ax)}, ${f(az)}))));
      float crack = abs(fract(a_ * 1.1 + 0.12 * sin(l * 3.0) + float(i) * 0.37) - 0.5) / 1.1 * l;
      lit = mix(lit, ${ink(crack)}, in_(crack - 0.07 * (1.0 - (l - h.z) / (h.z * 0.7))) * (1.0 - in_h));
    }
`;
export const LOOK = /* glsl */ `
    {
      vec2 m_ = p - uPull.xy;
      float l_ = length(m_);
      if (uPull.z > 0.1) {
        float c_ = uPull.w;
        float turn_ = atan(m_.y, m_.x) + uClock * (0.5 + 5.0 * c_);
        float wb = max(0.05, px);
        lit = mix(lit, mix(lit * vec3(0.42, 0.34, 0.62), ${ink("#1c0f24")}, 0.55 * c_), in_(l_ - uPull.z) * (0.18 + 0.82 * smoothstep(0.0, 0.2, c_)));
        float ring_ = abs(l_ - uPull.z) - wb * (0.7 + 1.5 * c_);
        float dash_ = step(0.5 - 0.5 * step(0.05, c_), fract(turn_ * 2.5465));
        lit = mix(lit, mix(${ink("#fffbe8")}, ${ink("#d8c8ff")}, c_), in_(ring_) * dash_);
        float inner = abs(l_ - uPull.z * (1.0 - fract(uClock * 2.2))) - wb * 0.7;
        lit = mix(lit, ${ink("#b8a0ff")}, in_(inner) * step(0.05, c_) * 0.8);
      }
    }
`;

/** What those are told by, kept from `hands` (heavy.js), blow by blow. */
export function createMarks() {
  const uPull = { value: new THREE.Vector4() };
  const uSlams = { value: Array.from({ length: SLAMS }, () => new THREE.Vector4(0, 0, 1, 99)) };
  const uHoles = { value: Array.from({ length: HOLES }, () => new THREE.Vector3()) };
  let last = 0; // the last blow there is a mark of
  return {
    uniforms: { uPull, uSlams, uHoles },
    clear() {
      last = 0;
      uPull.value.set(0, 0, 0, 0);
      for (const s of uSlams.value) s.w = 99;
      for (const h of uHoles.value) h.set(0, 0, 0);
    },
    /** `you`: whose hand is on it now, or null. */
    update(dt, hands, you) {
      if (you) uPull.value.set(you.aim[0], you.aim[2], you.on ? 0 : hands.wide, you.charge); // (nothing on the ground, for one in the air)
      else uPull.value.set(0, 0, 0, 0);
      for (const s of uSlams.value) s.w = Math.min(99, s.w + dt);
      for (const b of hands?.blows.slice(last) ?? []) {
        uSlams.value[last % SLAMS].set(b.at[0], b.at[1], b.r, 0);
        uHoles.value[last % HOLES].set(b.at[0], b.at[1], b.r);
        last += 1;
      }
    },
  };
}

export const SLAMS = 6;
/** What a pull takes up and what a blow throws: stones that lift and turn round
 *  where he looks, and for each of the last six blows a crown of earth and a ring
 *  of dust. `uSlams`: [x, z, how wide, seconds since]; `uPull`: [x, z, wide, 0..1]. */
export function createHeave(scene, shared, { at, uSlams, uPull, uClock, sun = [-0.42, 0.3, -0.9], tones = EARTH }) {
  const data = { position: [], normal: [], aSeed: [], aWho: [], uv: [] };
  const tri = (a, b, c, seed, who, uv = [[0, 0], [1, 0], [0, 1]]) => {
    const n = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a)).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...c), new THREE.Vector3(...a))).normalize();
    [a, b, c].forEach((p, i) => { data.position.push(...p); data.normal.push(n.x, n.y, n.z); data.aSeed.push(...seed); data.aWho.push(who); data.uv.push(...uv[i]); });
  };
  const stone = (r, seed, who) => {
    const p = [[r, 0, 0], [-0.4 * r, 0, 0.9 * r], [-0.5 * r, 0, -0.8 * r], [0.1 * r, 0.9 * r, 0.1 * r], [0, -0.8 * r, 0]];
    for (const [a, b, c] of [[0, 3, 1], [1, 3, 2], [2, 3, 0], [1, 4, 0], [2, 4, 1], [0, 4, 2]]) tri(p[a], p[b], p[c], seed, who);
  };
  const S = (i) => [roll(i * 3 + 1), roll(i * 3 + 2), roll(i * 3 + 3)];
  for (let i = 0; i < 54; i++) stone(0.06 + 0.3 * roll(i + 700) ** 2.4, S(i), -1);
  for (let w = 0; w < SLAMS; w++) {
    for (let i = 0; i < 18; i++) stone(0.12 + 0.3 * roll(i + 800 + w * 20) ** 2, S(i + 100 + w * 40), w);
    // The crown: tall splinters of ground, stood round the edge of it.
    for (let i = 0; i < 16; i++) tri([-0.5, 0, 0], [0.5, 0, 0], [0.1, 1, 0.3], [i / 16, roll(i + 60 + w), roll(i + 90 + w)], w + 10);
    // The dust: a wall that goes out and thins.
    for (let i = 0; i < 18; i++) { const seed = [i / 18, roll(i + 160 + w), roll(i + 190 + w)]; tri([-0.5, 0, 0], [0.5, 0, 0], [0.5, 1, 0], seed, w + 20, [[0, 0], [1, 0], [1, 1]]); tri([-0.5, 0, 0], [0.5, 1, 0], [-0.5, 1, 0], seed, w + 20, [[0, 0], [1, 1], [0, 1]]); }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, size] of [["position", 3], ["normal", 3], ["aSeed", 3], ["aWho", 1], ["uv", 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data[name], size));
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    name: "heave",
    uniforms: { ...shared, uSlams, uPull, uClock },
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec3 aSeed;
      attribute float aWho;
      uniform vec4 uSlams[${SLAMS}];
      uniform vec4 uPull;
      uniform float uClock;
      varying vec3 vN;
      varying vec3 vWorld;
      varying vec2 vC;
      varying float vWhat;
      varying float vAge;
      varying float vSeed;
      mat2 rot(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
      void main() {
        vec3 p = position;
        vec3 n = normal;
        vC = uv;
        vSeed = aSeed.y;
        vAge = 0.0;
        float gone = 0.0;
        if (aWho < -0.5) {
          vWhat = 0.0;
          float c = uPull.w;
          float r = uPull.z * sqrt(aSeed.x);
          float a = aSeed.y * 6.283 + uClock * (0.8 + aSeed.z) * c;
          float up = c * (0.3 + 3.0 * aSeed.z) * smoothstep(0.0, 0.25, c);
          p.xy = rot(uClock * (1.0 + 3.0 * aSeed.x)) * p.xy;
          n.xy = rot(uClock * (1.0 + 3.0 * aSeed.x)) * n.xy;
          p += vec3(uPull.x + cos(a) * r, up + 0.05, uPull.y + sin(a) * r);
          gone = step(c, 0.02);
        } else {
          int i = int(mod(aWho, 10.0) + 0.5);
          vec4 s = uSlams[i];
          float t = s.w;
          vAge = t;
          float a = aSeed.x * 6.283;
          if (aWho < 9.5) {
            vWhat = 0.0;
            a = aSeed.y * 6.283;
            float out_ = s.z * (0.3 + 0.7 * aSeed.x) + t * (2.0 + 5.0 * aSeed.x);
            float v = 5.0 + 8.0 * aSeed.z;
            float y = v * t - 13.0 * t * t;
            p.xy = rot(t * 9.0 * (aSeed.x - 0.5)) * p.xy;
            p += vec3(s.x + cos(a) * out_, max(y, 0.0), s.y + sin(a) * out_);
            gone = step(1.2, t) + step(y, -0.2);
          } else {
            bool dust = aWho > 19.5;
            vWhat = dust ? 2.0 : 1.0;
            float w = s.z * (dust ? 0.5 : 0.4);
            float h = dust ? (0.9 + 1.1 * aSeed.y) * (1.0 - exp(-t * 6.0)) * (0.6 + 0.12 * s.z) * 1.5 : (0.7 + 1.5 * aSeed.y) * (0.4 + 0.16 * s.z) * min(1.0, t * 14.0) * (1.0 - smoothstep(0.35, 0.75, t));
            float r = s.z * (dust ? 0.9 + 0.75 * (1.0 - exp(-t * 3.0)) : 0.86 + 0.1 * aSeed.z);
            p = vec3(p.x * w * (dust ? 1.15 + 0.6 * t : 1.0), p.y * h, p.z);
            p.z += p.y * (dust ? 0.2 : 0.5);
            float b = a + 1.5708;
            p.xz = vec2(p.x * cos(b) + p.z * cos(a), p.x * sin(b) + p.z * sin(a));
            n = vec3(cos(a), 0.4, sin(a));
            p += vec3(s.x + cos(a) * r, 0.0, s.y + sin(a) * r);
            gone = step(dust ? 1.3 : 0.78, t);
          }
        }
        if (gone > 0.5) p = vec3(0.0, -80.0, 0.0);
        vN = n;
        vec4 w = modelMatrix * vec4(p, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      varying vec3 vN;
      varying vec3 vWorld;
      varying vec2 vC;
      varying float vWhat;
      varying float vAge;
      varying float vSeed;
      ${HELP}
      void main() {
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
        float lit = step(0.05, dot(n, vec3(${sun.map((c) => c.toFixed(3)).join(", ")})));
        vec3 col = mix(${ink(tones.stone[0])}, ${ink(tones.stone[1])}, lit);
        if (vWhat > 1.5) {
          // Dust: torn along its top, eaten away as it goes; two flat tones.
          vec2 q = vC;
          float e = q.y - 0.86 + 0.5 * noise(vec2(q.x * 3.0 + vSeed * 40.0, q.y * 2.0 - vAge * 2.0)) + 0.7 * abs(q.x - 0.5) + smoothstep(0.35, 1.3, vAge) * (0.3 + 0.9 * noise(q * 5.0 + vSeed * 20.0));
          if (e > 0.36) discard;
          col = mix(${ink(tones.dust[0])}, ${ink(tones.dust[1])}, in_(noise(vec2(q.x * 2.6 + vSeed * 9.0, q.y * 2.6 - vAge)) - 0.44));
          col = mix(col, ${ink(tones.dust[2])}, in_(0.26 - e) * 0.8);
        } else if (vWhat > 0.5) col = mix(${ink(tones.crown[0])}, ${ink(tones.crown[1])}, lit);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.name = "heave";
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.matrix.makeTranslation(...at);
  mesh.visible = false;
  scene.add(mesh);
  return { mesh, dispose() { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); } };
}
