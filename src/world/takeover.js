// src/world/takeover.js: D, on every screen.
//
// The city's billboards, the avenue's two big screens and the show's own under
// the deck all read one thing: which ground has been taken. A zone is a place
// and how far it has got from it; a board inside one shows D's face
// (d-art.js) in place of its advert, its rows slipping and some of them down
// to two tones of pink, as the show draws a picture that has been broken
// into. The edge of a zone is seen to cross a board as it goes by.
//
// Each time a screen is taken D is thrown across the street ahead as well,
// fifteen metres wide and high enough to drive under, for a few seconds.
//
// And the amber rain that comes with it: one number (uAmber), read by the
// rain (rain.js) and the grade (post.js).
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { CUTS, SHEET } from "./d-art.js";

export const MOST = 8; // zones
const REACH = 58; // metres round a screen that go with it,
const SPREADS = 70; // and how fast, m/s
const WAVE = 190; // and how fast the whole city does
const CITY = 1100; // metres that are all of it
const WIDE = 15; // metres D is, across a street,
const TALL = 10;
const UP = 10.6; // and its middle over the road,
const AHEAD = 46; // so far in front,
const HOLDS = 3.4; // for so many seconds
const cell = (name) => {
  const [x, y, w, h] = CUTS[name];
  return `vec4(${[x / SHEET[0], 1 - (y + h) / SHEET[1], w / SHEET[0], h / SHEET[1]].map((v) => v.toFixed(5)).join(", ")})`;
};
const shape = (name) => (CUTS[name][2] / CUTS[name][3]).toFixed(4);

export const TAKEN = /* glsl */ `
  uniform sampler2D uDee;
  uniform vec4 uTaken[${MOST}];
  uniform float uTakenClock;
  /** Whether the ground at p has been taken. */
  bool takenAt(vec3 p) {
    if (uTaken[0].w < 0.5) return false;
    for (int i = 0; i < ${MOST}; i++) if (distance(p.xz, uTaken[i].xy) < uTaken[i].z) return true;
    return false;
  }
  /** A board's face as somebody before it sees it, whichever way its uv
   *  runs: across from the left and up from the foot, and how much wider it
   *  is than tall. */
  vec3 faceOf(vec3 w, vec2 uv) {
    vec3 dpx = dFdx(w), dpy = dFdy(w);
    vec2 dux = dFdx(uv), duy = dFdy(uv);
    float det = dux.x * duy.y - dux.y * duy.x;
    if (abs(det) < 1e-12) return vec3(uv, 1.0);
    vec3 pu = (dpx * duy.y - dpy * dux.y) / det;
    vec3 pv = (dpy * dux.x - dpx * duy.x) / det;
    vec3 n = normalize(cross(dpx, dpy));
    if (dot(n, uCam - w) < 0.0) n = -n;
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), n) + 1e-6);
    vec2 st = vec2(dot(pu, right) < 0.0 ? 1.0 - uv.x : uv.x, pv.y < 0.0 ? 1.0 - uv.y : uv.y);
    return vec3(st, length(pu) / max(length(pv), 1e-5));
  }
  /** D, on a face so wide for its height; d is st's own step a pixel. */
  vec3 deeOn(vec2 st, vec2 d, float wide, float seed) {
    float drawing = floor(uTakenClock * 6.0 + seed * 9.0);
    float worse = step(hash12(vec2(floor(uTakenClock * 0.5 + seed * 7.0), seed * 13.0 + 1.0)), 0.45);
    float row = floor(st.y * 34.0 + 2.0 * hash12(vec2(floor(st.y * 9.0), drawing)));
    float a = hash12(vec2(row, drawing));
    float b = hash12(vec2(row + 37.0, drawing));
    float band = hash12(vec2(floor(st.y * 7.0 + seed * 3.0), floor(uTakenClock * 0.7 + seed)));
    if (a < mix(0.05, 0.28, worse)) st.x += (b - 0.5) * mix(0.12, 0.34, worse);
    vec4 cut = ${cell("wide")};
    float s = ${shape("wide")};
    if (wide < 0.95) { cut = ${cell("tall")}; s = ${shape("tall")}; }
    else if (wide > 2.2) { cut = ${cell("strip")}; s = ${shape("strip")}; }
    if (wide > s) { st.y = 0.5 + (st.y - 0.5) * s / wide; d.y *= s / wide; }
    else { st.x = 0.5 + (st.x - 0.5) * wide / s; d.x *= wide / s; }
    vec3 c = textureGrad(uDee, cut.xy + clamp(st, 0.004, 0.996) * cut.zw, vec2(d.x * cut.z, 0.0), vec2(0.0, d.y * cut.w)).rgb;
    // Some of it down to two pinks and a black.
    float l = dot(c, vec3(0.3, 0.55, 0.15));
    vec3 two = l < 0.045 ? vec3(0.03, 0.004, 0.03) : l < 0.24 ? vec3(0.42, 0.01, 0.16) : vec3(1.0, 0.24, 0.46);
    if (band < mix(0.14, 0.4, worse)) c = two;
    // A row with nothing left in it but its colour.
    if (a > 0.982) c = b > 0.6 ? vec3(0.03, 0.8, 0.16) : vec3(1.0, 0.03, 0.22);
    return c;
  }
`;

/** The zones and the rain's colour, as uniforms on `shared`. */
export function createTakeover(scene, shared, { reduced = false } = {}) {
  const uniforms = { ...shared, uShow: { value: 0 }, uSeed: { value: 0 } };
  const face = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, TALL), new THREE.ShaderMaterial({
    name: "broadcast",
    side: THREE.DoubleSide,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      ${TAKEN}
      uniform float uShow;
      uniform float uSeed;
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        // Its rows come and go one by one, and no two are as long.
        float drawing = floor(uTakenClock * 6.0);
        float row = floor(vUv.y * 46.0);
        float a = hash12(vec2(row, uSeed));
        if (a > uShow * 1.02) discard;
        float bit = floor(vUv.x * 90.0);
        float ragged = 0.012 + 0.05 * hash12(vec2(row, drawing)) + 0.03 * hash12(vec2(bit, row));
        if (min(vUv.x, 1.0 - vUv.x) < ragged) discard;
        if (min(vUv.y, 1.0 - vUv.y) < 0.03 * hash12(vec2(bit, drawing))) discard;
        vec2 st = gl_FrontFacing ? vUv : vec2(1.0 - vUv.x, vUv.y);
        vec3 col = deeOn(st, fwidth(vUv), ${(WIDE / TALL).toFixed(3)}, uSeed);
        // What is near its edge is black, in flecks.
        float rim = min(vUv.x, 1.0 - vUv.x);
        if (rim < ragged + 0.03 && hash12(vec2(bit, row + drawing)) > 0.45) col = vec3(0.02, 0.004, 0.02);
        gl_FragColor = vec4(cityFog(col, vWorld, 1.0), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  face.name = "broadcast";
  face.frustumCulled = false;
  face.visible = false;
  scene.add(face);
  let shown = 0; // seconds it has left
  const zones = shared.uTaken.value;
  const list = []; // { x, z, r, to, speed }
  let amber = 0;
  let falls = 0; // seconds the rain has left
  const write = () => {
    zones.forEach((v, i) => {
      const q = list[i];
      v.set(q?.x ?? 0, q?.z ?? 0, q?.r ?? -1, list.length ? 1 : 0);
    });
  };
  write();
  return {
    /** What throws D over the street, for whoever warms its program. */
    face,
    /** D across the street ahead of somebody at (x, z) going `heading`: the
     *  street's own way, whichever of the four that is. */
    broadcast(x, z, heading, seconds = HOLDS) {
      const way = Math.round(heading / (Math.PI / 2)) * (Math.PI / 2);
      const [dx, dz] = [Math.round(Math.sin(way)), Math.round(Math.cos(way))];
      face.position.set(x + dx * AHEAD, UP, z + dz * AHEAD);
      face.rotation.y = way + Math.PI;
      uniforms.uSeed.value = (uniforms.uSeed.value + 0.381) % 1;
      shown = seconds;
    },
    /** The screens round (x, z). */
    take(x, z) {
      if (list.length >= MOST - 1) return;
      list.push({ x, z, r: reduced ? REACH : 0, to: REACH, speed: SPREADS });
    },
    /** Every one there is, outward from (x, z), and the rain with it. */
    all(x, z, seconds = 90) {
      if (list.length >= MOST) list.pop();
      list.push({ x, z, r: reduced ? CITY : 0, to: CITY, speed: WAVE });
      falls = seconds;
    },
    /** Every screen, outward from (x, z), and no rain: the intro's. */
    turn(x, z) {
      list.length = 0;
      list.push({ x, z, r: 0, to: CITY, speed: WAVE });
    },
    /** Give them back: each zone draws in to where it began. */
    free() {
      falls = 0;
      for (const q of list) {
        q.to = -1;
        q.r = Math.min(q.r, 420);
        q.speed = Math.max(WAVE, q.speed);
        if (reduced) q.r = -1;
      }
    },
    /** All of it off at once, for another go. */
    clear() {
      list.length = 0;
      falls = shown = 0;
      write();
    },
    get any() {
      return list.length > 0;
    },
    /** 0 to 1: how amber it is. */
    get amber() {
      return amber;
    },
    update(dt) {
      if (falls > 0) {
        falls -= dt;
        if (falls <= 0) this.free();
      }
      const want = falls > 0 ? 1 : 0;
      amber = want > amber ? Math.min(want, amber + dt / 2.6) : Math.max(want, amber - dt / 4);
      shared.uAmber.value = amber * amber * (3 - 2 * amber);
      shown = Math.max(0, shown - dt);
      const show = uniforms.uShow;
      const full = shown > 0.35 ? 1 : 0;
      show.value = reduced ? full : full > show.value ? Math.min(1, show.value + dt / 0.22) : Math.max(full, show.value - dt / 0.35);
      face.visible = show.value > 0.01;
      if (!list.length) return;
      shared.uTakenClock.value += reduced ? 0 : dt;
      for (const q of list) q.r = q.to > q.r ? Math.min(q.to, q.r + q.speed * dt) : Math.max(q.to, q.r - q.speed * dt);
      for (let i = list.length - 1; i >= 0; i--) if (list[i].to < 0 && list[i].r <= 0) list.splice(i, 1);
      write();
    },
    dispose() {
      scene.remove(face);
      face.geometry.dispose();
      face.material.dispose();
    },
  };
}
