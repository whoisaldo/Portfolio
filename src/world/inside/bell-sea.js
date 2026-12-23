// src/world/inside/bell-sea.js: the sea floor the bell takes one down to: pale
// silt in ripples out to where it is too dark to see, the two ends of a cable
// that parted, chimneys that smoke, weed, things that carry their own light,
// and a whale that goes round over all of it and is in no hurry.
//
// One mesh, out of sight until the bell is struck. It lies under and round the
// room the whole time; the room is what goes (bell.js, uSea).
import * as THREE from "three";
import { HELP, build, ink } from "./kit.js";

const KINDS = ["BED", "WATER", "WHALE", "FIN", "ROCK", "WEED", "CABLE", "CORE", "CHIMNEY", "PLUME", "JELLY", "SNOW"];
const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const TAU = Math.PI * 2;
const dice = (n) => Math.abs(Math.sin(n * 91.345 + 4.1) * 47453.5453) % 1;

function* sea() {
  const m = build();
  m.quad([[-60, -0.012, 60], [60, -0.012, 60], [60, -0.012, -60], [-60, -0.012, -60]], K.BED);
  m.ball([0, 0, 0], [58, 58, 58], K.WATER, 32, 16);
  yield;
  // The whale, its nose at +z, its own middle at nought. (It
  // bends as it swims in the vertex shader.)
  m.tube([[0, -0.1, 7.1, 0.12], [0, -0.05, 6.8, 0.62], [0, 0, 6.0, 1.12], [0, 0.04, 4.6, 1.5], [0, 0.08, 2.8, 1.72], [0, 0.1, 0.8, 1.7], [0, 0.12, -1.4, 1.4], [0, 0.14, -3.4, 0.95], [0, 0.16, -5.2, 0.52], [0, 0.18, -6.6, 0.24], [0, 0.18, -7.2, 0.12]], 1, K.WHALE, 28);
  for (const s of [-1, 1]) {
    m.ball([s * 2.7, -0.7, 2.7], [1.6, 0.13, 0.55], K.FIN, 14, 7);
    m.ball([s * 1.05, 0.18, -7.3], [1.25, 0.09, 0.55], K.FIN, 14, 7);
  }
  m.ball([0, 1.42, -2.2], [0.09, 0.42, 0.5], K.FIN, 10, 6);
  yield;
  // Stones, none of them where the room is.
  for (let i = 0; i < 54; i++) {
    const [a, r] = [dice(i) * TAU, 7.5 + dice(i + 60) ** 1.4 * 30];
    const s = 0.2 + dice(i + 120) * 0.75 + r * 0.012;
    m.ball([Math.cos(a) * r, s * 0.12, Math.sin(a) * r], [s * (0.8 + dice(i + 9)), s * (0.4 + dice(i + 3) * 0.6), s], K.ROCK, 8, 5);
  }
  yield;
  // The cable that parted: in from both sides, its ends up off the bed.
  const line = (pts) => pts.map(([x, z, y = 0.1]) => [x, y, z]);
  m.tube(line([[-52, -22], [-34, -17], [-22, -15], [-14, -11.5], [-9.5, -10], [-6.6, -9.2, 0.18], [-5.0, -8.8, 0.62], [-4.1, -8.5, 1.15]]), 0.2, K.CABLE, 10);
  m.tube(line([[50, -30], [32, -21], [19, -14.5], [11, -11], [6.4, -9.8, 0.14], [3.9, -9.4, 0.4], [2.6, -9.0, 0.85]]), 0.2, K.CABLE, 10);
  for (const [x, y, z, way] of [[-4.1, 1.15, -8.5, 1], [2.6, 0.85, -9.0, -1]]) for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; m.tube([[x, y, z], [x + way * 0.3, y + 0.24 + Math.sin(a) * 0.09, z + Math.cos(a) * 0.09], [x + way * (0.55 + dice(i) * 0.2), y + 0.34 + Math.sin(a) * 0.32, z + Math.cos(a) * 0.32]], 0.022, K.CORE, 5); }
  yield;
  // Chimneys, and what comes out of them.
  for (const [x, z, h] of [[-13, 3.5, 3.4], [-14.6, 5.2, 2.2], [-12.2, 5.4, 1.5], [15.5, -4, 4.2], [17, -2.2, 2.6], [5, 17, 2.8], [-2, -21, 4.6], [0.4, -22.5, 3.0]]) {
    m.tube(Array.from({ length: 7 }, (_, i) => [x + (dice(i + x) - 0.5) * 0.3, (h * i) / 6, z + (dice(i + z) - 0.5) * 0.3, 0.75 - i * 0.075 + dice(i * 3 + h) * 0.16]), 0.5, K.CHIMNEY, 9);
    m.tube(Array.from({ length: 12 }, (_, i) => [x, h + i * 0.75, z, 0.2 + i * 0.13]), 0.3, K.PLUME, 9);
  }
  yield;
  for (let i = 0; i < 70; i++) {
    const [a, r] = [dice(i + 200) * TAU, 6.6 + dice(i + 260) ** 1.2 * 17];
    const [x, z, h] = [Math.cos(a) * r, Math.sin(a) * r, 0.7 + dice(i + 300) * 2.4];
    for (let j = 0; j < 3; j++) { const b = j * 2.1 + i; const w = 0.09 + dice(i + j) * 0.05; const [cx, cz] = [Math.cos(b), Math.sin(b)]; for (let q = 0; q < 5; q++) { const [y0, y1] = [(h * q) / 5, (h * (q + 1)) / 5]; const [w0, w1] = [w * (1 - q / 5.5), w * (1 - (q + 1) / 5.5)]; m.quad([[x + cx * 0.1 - cz * w0, y0, z + cz * 0.1 + cx * w0], [x + cx * 0.1 + cz * w0, y0, z + cz * 0.1 - cx * w0], [x + cx * 0.1 + cz * w1, y1, z + cz * 0.1 - cx * w1], [x + cx * 0.1 - cz * w1, y1, z + cz * 0.1 + cx * w1]], K.WEED, [[-1, y0], [1, y0], [1, y1], [-1, y1]]); } }
  }
  yield;
  for (let i = 0; i < 22; i++) {
    const [a, r] = [dice(i + 400) * TAU, 5.8 + dice(i + 430) * 15];
    const [x, y, z, s] = [Math.cos(a) * r, 1.4 + dice(i + 460) * 5, Math.sin(a) * r, 0.13 + dice(i + 490) * 0.2];
    m.ball([x, y, z], [s, s * 0.72, s], K.JELLY, 10, 6);
    for (let j = 0; j < 4; j++) { const b = (j / 4) * TAU; m.tube([[x + Math.cos(b) * s * 0.5, y - s * 0.4, z + Math.sin(b) * s * 0.5], [x + Math.cos(b) * s * 0.7, y - s * 1.7, z + Math.sin(b) * s * 0.7], [x + Math.cos(b + 0.6) * s * 0.4, y - s * 3, z + Math.sin(b + 0.6) * s * 0.4]], 0.012, K.JELLY, 4); }
  }
  yield;
  // What falls down here all the time: each a speck that faces whoever looks.
  for (let i = 0; i < 900; i++) {
    const p = [(dice(i + 600) - 0.5) * 34, dice(i + 1700) * 11, (dice(i + 2800) - 0.5) * 34];
    const s = 0.012 + dice(i + 3900) * 0.017;
    m.quad([p, p, p, p], K.SNOW, [[-s, -s], [s, -s], [s, s], [-s, s]], [0, 1, 0]);
  }
  return m.done();
}

/** `{ mesh, make(), swim(clock) }`: `uniforms` are the room's (uSea, uClock). */
export function createSea(shared, uniforms, at) {
  const whale = { value: new THREE.Matrix4() };
  const material = new THREE.ShaderMaterial({
    name: "bell_sea",
    side: THREE.DoubleSide,
    uniforms: { ...uniforms, uCam: shared.uCam, uWhale: whale, uAt: { value: new THREE.Vector3(...at) } },
    vertexShader: /* glsl */ `
      attribute float aKind;
      attribute vec2 aAt;
      uniform float uClock;
      uniform mat4 uWhale;
      uniform vec3 uAt;
      varying float vKind;
      varying vec2 vAt;
      varying vec3 vP;
      varying vec3 vOwn;
      varying vec3 vN;
      void main() {
        int k = int(aKind + 0.5);
        vec3 p = position;
        vec3 n = normal;
        vOwn = position;
        if (k == ${K.WHALE} || k == ${K.FIN}) {
          if (k == ${K.FIN}) {
            float out_ = max(abs(p.x) - 0.9, 0.0);
            p.z -= out_ * (p.z < -5.0 ? 0.42 : 0.62);
            if (p.z > -5.0) p.y += out_ * (0.22 * sin(uClock * 0.8) - 0.12);
          }
          // It bends from the shoulder back, more the nearer the tail.
          float back = max(2.0 - p.z, 0.0) / 9.0;
          p.y += back * back * 1.5 * sin(uClock * 1.1 + p.z * 0.24);
          p = (uWhale * vec4(p, 1.0)).xyz;
          n = mat3(uWhale) * n;
        } else if (k == ${K.WEED}) p.xz += vec2(sin(uClock * 0.9 + position.x + aAt.y * 0.8), cos(uClock * 0.7 + position.z + aAt.y)) * 0.075 * aAt.y * aAt.y;
        else if (k == ${K.PLUME}) p.xz += vec2(sin(uClock * 1.3 - aAt.y * 1.1), cos(uClock * 1.1 - aAt.y * 0.9)) * 0.07 * aAt.y;
        else if (k == ${K.JELLY}) p.y += 0.35 * sin(uClock * 0.5 + floor(position.x * 0.7) * 1.9);
        else if (k == ${K.SNOW}) {
          p.y = mod(p.y - uClock * 0.16, 11.0);
          p.x += 0.3 * sin(uClock * 0.3 + p.z * 3.0);
        }
        vKind = aKind;
        vAt = aAt;
        vP = p;
        vN = n;
        vec4 v = viewMatrix * vec4(p + uAt, 1.0);
        if (k == ${K.SNOW}) v.xy += aAt;
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uClock;
      uniform vec3 uCam;
      uniform vec3 uAt;
      varying float vKind;
      varying vec2 vAt;
      varying vec3 vP;
      varying vec3 vOwn;
      varying vec3 vN;
      float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      ${HELP}
      void main() {
        int k = int(vKind + 0.5);
        vec3 n = normalize(vN);
        vec3 v = normalize(uCam - uAt - vP);
        if (dot(n, v) < 0.0) n = -n;
        float far = length(vP.xz);
        // How much of the bell's lamp gets to it, in two steps and torn.
        float torn = noise(vP.xz * 0.9) * 1.7 + noise(vP.xz * 3.7) * 0.5;
        float warm = max(in_(far - 1.7 - torn), in_(far - 3.9 - torn * 1.3) * 0.45);
        float up = in_(0.35 - dot(n, normalize(vec3(0.25, 1.0, 0.15))));
        vec3 deep = ${ink("#06222c")};
        vec3 col = deep;
        float gone = smoothstep(10.0, 44.0, far);
        bool lines = true;
        if (k == ${K.WATER}) {
          // Three steps of dark, and what is left of the day in shafts.
          float h = normalize(vP).y + 0.05 * noise(vP.xz * 0.06);
          col = mix(deep, ${ink("#0a3a44")}, in_(0.3 - h));
          col = mix(col, ${ink("#115660")}, in_(0.62 - h));
          col = mix(col, ${ink("#2a8a88")}, in_(0.88 - h));
          float a = atan(vP.x, vP.z);
          float shaft = step(0.66, noise(vec2(a * 5.0 + 0.05 * uClock, 2.0))) * in_(0.12 - h);
          col = mix(col, col * 1.5, shaft * 0.7);
          gone = 0.0;
          lines = false;
        } else if (k == ${K.BED}) {
          // Silt: ripples, bent, wider apart the further one looks.
          vec2 p = vP.xz;
          float wave = p.y * 1.5 + 0.9 * noise(p * 0.5) + 0.35 * sin(p.x * 0.6);
          float f = fwidth(wave);
          float hold = 1.0 - smoothstep(0.25, 0.7, f);
          float crest = in_(0.3 - abs(fract(wave) - 0.5) - 0.12 * noise(p * 2.3)) * hold;
          vec3 base = mix(${ink("#1c5a5c")}, ${ink("#17494f")}, step(0.55, noise(p * 0.32)));
          vec3 lamp = ${ink("#d9a45e")};
          col = mix(base, base * 0.66, crest);
          col = mix(col, mix(lamp, lamp * vec3(0.62, 0.55, 0.52), crest), warm * 0.85);
          float speck = step(0.93, hash12(floor(p * 9.0))) * in_(length(fract(p * 9.0) - 0.5) - 0.22) * (1.0 - smoothstep(0.3, 0.8, length(fwidth(p * 9.0))));
          col = mix(col, ${ink("#e8dcb8")}, speck * (0.25 + 0.6 * warm));
          lines = false;
        } else if (k == ${K.WHALE} || k == ${K.FIN}) {
          float belly = in_(vOwn.y + 0.28 + 0.12 * sin(vOwn.z * 0.9) + 0.12 * noise(vOwn.xz * 2.0));
          if (k == ${K.FIN}) belly = 0.0;
          col = mix(${ink("#0f3c48")}, ${ink("#2b7f86")}, up);
          vec3 pale = mix(${ink("#8fc4b8")}, ${ink("#d8ecd8")}, in_(0.2 - noise(vOwn.xz * 1.3)));
          float groove = in_(abs(fract(atan(vOwn.x, -vOwn.y) * 7.0) - 0.5) - 0.09) * step(0.2, vOwn.z);
          col = mix(col, mix(pale, ${ink("#3f8088")}, groove), belly);
          // Pale spots along its back; its eye; the line of its mouth.
          vec2 c = vec2(vOwn.z * 1.6, atan(vOwn.x, vOwn.y) * 2.4);
          float spot = in_(length(fract(c) - 0.5) - 0.1 - 0.17 * hash12(floor(c))) * step(0.45, hash12(floor(c) + 7.0));
          if (k == ${K.WHALE}) {
            col = mix(col, ${ink("#7fd0c4")}, spot * (1.0 - belly) * 0.8);
            vec2 e = vec2(vOwn.z - 4.7, vOwn.y + 0.12);
            col = mix(col, ${ink("#04141a")}, max(in_(length(e) - 0.17), in_(abs(e.y + 0.1 - 0.1 * (e.x - 0.4)) - 0.035) * step(0.35, e.x)));
            col = mix(col, ${ink("#ffd89a")}, in_(length(e - vec2(0.04, 0.05)) - 0.05));
          }
          gone = 0.0;
        } else if (k == ${K.ROCK}) {
          col = mix(${ink("#0c2e38")}, ${ink("#2f6c6a")}, up);
          col = mix(col, ${ink("#b0764a")}, warm * in_(0.2 - dot(n, normalize(vec3(-vP.x, 1.5, -vP.z)))) * 0.8);
        } else if (k == ${K.WEED}) {
          col = mix(${ink("#0f4a44")}, ${ink("#2f8a5c")}, step(0.0, vAt.x));
          lines = false;
        } else if (k == ${K.CABLE}) {
          col = mix(${ink("#0a1c24")}, ${ink("#3c5c60")}, up);
          col = mix(col, ${ink("#c8553a")}, in_(abs(fract(vAt.y / 2.4) - 0.5) - 0.045));
        } else if (k == ${K.CORE}) {
          col = mix(${ink("#8a4a24")}, ${ink("#ffb35a")}, up);
          gone = 0.0;
        } else if (k == ${K.CHIMNEY}) {
          col = mix(${ink("#10242c")}, ${ink("#4a5c58")}, up * step(0.4, noise(vP.xy * 3.0 + vP.z)));
          col = mix(col, ${ink("#ff7a3a")}, step(0.68, noise(vec2(vAt.x * 14.0, vAt.y * 2.2))) * step(0.8, vAt.y));
          gone *= 0.6;
        } else if (k == ${K.PLUME}) {
          float hole = noise(vec2(vAt.x * 6.0, vAt.y * 1.1 - uClock * 0.9));
          if (hole < 0.34 + vAt.y * 0.045) discard;
          col = mix(${ink("#123640")}, ${ink("#2c5a5e")}, step(0.62, hole));
          gone *= 0.6;
          lines = false;
        } else if (k == ${K.JELLY}) {
          // Clear in the middle, so lit where one looks along it.
          col = mix(${ink("#d8fff0")}, ${ink("#2fa89c")}, in_(0.42 - dot(n, v)));
          col = mix(col, ${ink("#7fe0cc")}, in_(0.1 - abs(dot(n, v) - 0.72)));
          gone *= 0.5;
          lines = false;
        } else {
          if (length(vAt) > 0.03) discard;
          col = mix(${ink("#4a9a94")}, ${ink("#ffe2ac")}, warm);
          gone = 0.0;
          lines = false;
        }
        if (lines) { float d = dot(n, v) - 0.2; col = mix(col, ${ink("#04141a")}, in_(d) * (1.0 - smoothstep(0.2, 0.5, fwidth(d)))); }
        // (In three steps, not a haze.)
        gone = clamp(floor(gone * 4.0 + 0.5 * noise(vP.xz * 0.35)) / 4.0, 0.0, 1.0);
        col = mix(col, deep, gone);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  const making = sea();
  const spin = new THREE.Matrix4();
  return {
    mesh,
    /** A step of making it: its geometry once it is all there. */
    make: () => making.next(),
    /** Round it goes, well out and low enough to be looked up at. */
    swim(clock) {
      const a = clock * 0.075 + 3.9;
      whale.value.makeTranslation(Math.cos(a) * 11.5, 7.6 + Math.sin(a * 2) * 0.8, Math.sin(a) * 11.5 - 3);
      whale.value.multiply(spin.makeRotationY(-a)).multiply(spin.makeRotationZ(0.24));
    },
  };
}
