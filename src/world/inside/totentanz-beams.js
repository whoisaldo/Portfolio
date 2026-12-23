// src/world/inside/totentanz-beams.js: the lasers in the Totentanz, and the
// smoke they cut. One draw: each is told by where it comes from and which way it
// swings, and the shader finds the wall it ends on. They go from one drawing to
// the next with the beat, as all in there does.
import * as THREE from "three";
import { COMMON } from "../glsl.js";
import { ink } from "./kit.js";
import { BEATS } from "./totentanz-places.js";

const HEADS = [[-2.45, 3.75, -4.3], [2.45, 3.75, -4.3], [-6.4, 5.0, 3.0], [6.6, 5.0, 3.0]];

/** `at`: the room's middle in the city. */
export function createBeams(shared, uClock, at) {
  const data = { position: [], aFrom: [], aWay: [], aWhat: [] };
  const index = [];
  // `way`: how it points: round (0 is +z), down, how far it swings, how wide it
  // is spread (a sheet) or 0 (a line). `kind`: 0 red, 1 white, for a cut.
  const lay = (from, way, kind, seed) => {
    const n = data.position.length / 3;
    for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
      data.position.push(u, v, 0);
      data.aFrom.push(...from.map((q, i) => q + at[i]));
      data.aWay.push(...way);
      data.aWhat.push(kind, seed);
    }
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  HEADS.forEach((from, h) => {
    const [front, side] = [h < 2, h % 2 ? -1 : 1];
    const round = front ? side * 0.35 : Math.PI - side * 0.75;
    lay(from, [round, front ? 0.16 : 0.5, 0.3, front ? 0.62 : 0.4], 0, h);
    for (let i = 0; i < 4; i++) lay(from, [round + (i - 1.5) * 0.3, (front ? 0.02 : 0.42) + 0.05 * ((i * 3) % 4), 0.42, 0], i === 2 && h === 1 ? 1 : 0, h * 5 + i);
  });
  const g = new THREE.BufferGeometry();
  for (const [name, size] of [["position", 3], ["aFrom", 3], ["aWay", 4], ["aWhat", 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data[name], size));
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    name: "totentanz_beams",
    uniforms: { ...shared, uClock, uMid: { value: new THREE.Vector3(...at) } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */ `
      attribute vec3 aFrom;
      attribute vec4 aWay;
      attribute vec2 aWhat;
      uniform float uClock;
      uniform vec3 uMid;
      uniform vec3 uCam;
      varying vec2 vC;
      varying vec3 vWorld;
      flat varying vec3 vWhat;
      vec3 toward(float round_, float down) { return vec3(sin(round_) * cos(down), -sin(down), cos(round_) * cos(down)); }
      // How far to the hall's walls, that way.
      float reach(vec3 from, vec3 way) {
        vec3 p = from - uMid - vec3(0.0, 3.2, 0.0);
        vec3 t = (vec3(7.48, 3.19, 5.98) * sign(way) - p) / (way + step(abs(way), vec3(1e-4)) * 1e-3);
        return min(t.x, min(t.y, t.z));
      }
      void main() {
        float beat = floor(uClock * ${(BEATS / 60).toFixed(5)} * 6.0) / 6.0;
        float s = aWhat.y;
        float swing = aWay.z * sin(beat * 0.3927 + s * 0.7);
        float dip = 0.12 * sin(beat * 0.7854 + s * 1.9);
        float wide = aWay.w;
        vec3 way = toward(aWay.x + swing + position.x * wide, aWay.y + dip);
        float far = reach(aFrom, way);
        vec3 p = aFrom + way * far * position.y;
        if (wide == 0.0) p += normalize(cross(way, uCam - p)) * position.x * (0.008 + 0.0014 * distance(uCam, p));
        vC = vec2(position.x, position.y);
        vWorld = p;
        // (The white one only for the first beat in eight.)
        vWhat = vec3(aWhat.x, wide, aWhat.x > 0.5 ? step(mod(beat, 8.0), 0.99) : step(0.3, fract(s * 0.37 + floor(beat / 4.0) * 0.29)));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform float uClock;
      varying vec2 vC;
      varying vec3 vWorld;
      flat varying vec3 vWhat;
      float in_(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 g = fract(p);
        g = g * g * (3.0 - 2.0 * g);
        return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), g.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), g.x), g.y);
      }
      void main() {
        if (vWhat.z < 0.5) discard;
        vec3 col = vWhat.x > 0.5 ? ${ink("#fff0ea")} : ${ink("#ff2018")};
        float a;
        if (vWhat.y == 0.0) {
          float x = abs(vC.x);
          a = max(in_(x - 0.34), 0.3 * in_(x - 0.95));
          col = mix(col, ${ink("#ffd8c8")}, in_(x - 0.12) * 0.7);
        } else {
          // Smoke, where the sheet of it goes through: cut out flat, drifting.
          float t = floor(uClock * 8.0) / 8.0;
          vec2 q = vWorld.xz * 0.62 + vec2(t * 0.17, -t * 0.11);
          float s = noise(q) * 0.62 + noise(q * 2.7 + 5.0) * 0.28 + noise(q * 7.0) * 0.1;
          float edge = abs(abs(vC.x) - 0.985) - 0.012;
          a = 0.04 * in_(0.53 - s) + 0.1 * in_(0.65 - s);
          a = max(a, 0.4 * in_(edge)) * (1.0 - 0.45 * vC.y);
        }
        col = cityFog(col, vWorld, 0.95);
        gl_FragColor = vec4(col * a, a * 0.5);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = 3;
  return mesh;
}
