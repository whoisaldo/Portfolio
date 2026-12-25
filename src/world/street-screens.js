// src/world/street-screens.js: the adverts the show hangs over its streets.
//
// Under the deck, where the avenue passes below it, two long screens stand on
// a concrete wall behind a planter and two benches, facing the road: STRONG
// ARMS, a face and a chrome fist in flat yellow over red and brown, and REAL
// WATER, a man in an armchair in greys on pale mint. A pole between them
// carries two cameras and a small rotor; the deck's underside is dark panels
// with a worn yellow beam bent across it; three tall soft lamps, green,
// orange, green, hang behind. Everything there throws a flat patch of its own
// colour on the pavement.
//
// And posters on the city's party walls (street-places.js), each in two or three places
// that no one eye takes in together, and two signs in tube: KIROSHI over its
// own board, and HOテル in cyan and pink.
//
// The pictures are paintings brought down to a few flat inks each
// (scripts/pack-screens.mjs), fetched once the city is up; every word is drawn
// here. The corner bar (jacked.js) is built into the same three meshes:
// what is painted, what is a picture, and what glows. Three draws.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { TAKEN } from "./takeover.js";
import { bitmapTexture, fallbackTexture } from "./pictures.js";
import { painter, PAINT_FRAGMENT, PAINT_VERTEX, STANDING } from "./street-paint.js";
import { WORDS, lettering } from "./street-words.js";
import { jackedModel } from "./jacked.js";
import { PLACES } from "./street-places.js";
import { worldScreens } from "../data/world-screens.js";

const ink = worldScreens.inks;
const TURN = Math.PI / 2;

// Each advert: its shape (width over height), and how lively it is (1 a
// screen: it pans, cuts and tears; 0 a poster).
const ADS = {
  arms: { shape: 3.125, live: 1, near: [0.36, 0.3, 0.42, 0.42] },
  water: { shape: 3.125, live: 1, near: [0.08, 0, 0.34, 0.34] },
  eye: { shape: 1.86, live: 1, near: [0.5, 0.25, 0.4, 0.4] },
  tales: { shape: 2.76, live: 1, near: [0.02, 0.05, 0.36, 0.36] },
  medics: { shape: 2 / 3, live: 0 },
  mil: { shape: 2 / 3, live: 0 },
  moon: { shape: 1, live: 0 },
};

// The place under the deck: the wall's face, its middle, the way it faces.
const UNDER = { x: 15.35, z: -80, yaw: -TURN };

// Its two screens, each turned a little to whoever drives up the avenue: the
// middle of each one's face.
const LEAN = Math.PI / 12;
const PAIR = [["arms", 15.8, -83.05], ["water", 15.8, -76.95]];

/** The two screens' place, everything of it that is painted. */
function underDeck(m, pictures, glow) {
  const wall = [ink.wall, ink.wallLit, ink.wallDark];
  for (const [ad, x, z] of PAIR) {
    m.at([x, 0, z], UNDER.yaw + LEAN);
    m.box(-2.72, 0.14, -0.5, 2.72, 1.2, 0, wall, 1);
    m.box(-2.78, 1.1, -0.55, 2.78, 1.22, 0.05, [ink.wallLit, ink.planter, ink.wallDark]);
    m.frame(0, 2.22, 5.2, 1.664, { bar: 0.19, deep: 0.36, out: 0.1, notch: true });
    pictures.push({ ad, at: [0, 2.22, 0.1], w: 5.2, base: m.basis() });
    // Its bench: a slab with a lit top, on dark feet.
    m.box(-1.05, 0.44, 0.2, 1.05, 0.56, 0.66, [ink.bench, ink.benchLit, ink.benchDark]);
    for (const u of [-0.9, 0, 0.9]) m.box(u - 0.05, 0.14, 0.26, u + 0.05, 0.44, 0.6, [ink.base, ink.frame, ink.ink]);
  }
  m.at([UNDER.x, 0, UNDER.z], UNDER.yaw);
  // The planter, its leaves two tones and a dark.
  m.box(-1.75, 0.14, -1.05, 1.75, 0.96, 1.08, [ink.planter, ink.wallLit, ink.planterDark], 1);
  m.box(-1.82, 0.9, -1.05, 1.82, 1.0, 1.15, [ink.frame, ink.planterDark, ink.ink]);
  let seed = 7;
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) {
    const [u, d] = [-1.65 + 3.3 * roll(), -0.4 + 1.4 * roll()];
    const [a, tall, wide] = [roll() * 6.28, 0.16 + 0.2 * roll(), 0.07 + 0.07 * roll()];
    const [du, dd] = [Math.cos(a), Math.sin(a)];
    const lean = 0.12 + 0.16 * roll();
    m.leaf([u, 0.98, d], [u + du * lean, 0.98 + tall, d + dd * lean], wide, [ink.leaf, ink.leafLit, ink.leafDark, ink.leaf][i % 4]);
  }
  // The pole: a sleeve, a box of switches, two cameras on arms, the rotor.
  const pole = [ink.pole, ink.poleLit, ink.poleDark];
  m.tube([0, 0.95, 0.5], [0, 2.5, 0.5], 0.1, pole);
  m.tube([0, 2.5, 0.5], [0, 2.62, 0.5], 0.14, [ink.poleDark, ink.pole, ink.ink]);
  m.tube([0, 2.62, 0.5], [0, 4.3, 0.5], 0.08, pole);
  m.tube([0, 5.0, 0.5], [0, 5.9, 0.5], 0.055, pole);
  m.box(-0.15, 4.2, 0.36, 0.15, 5.05, 0.66, pole);
  for (const [v, h] of [[4.86, 0.06], [4.7, 0.03], [4.56, 0.03], [4.36, 0.07]]) m.box(-0.06, v - h / 2, 0.66, 0.06, v + h / 2, 0.67, [ink.poleDark, ink.poleDark, ink.ink]);
  m.box(-0.17, 5.02, 0.34, 0.17, 5.12, 0.68, [ink.poleDark, ink.pole, ink.ink]);
  for (const s of [-1, 1]) {
    m.bar([s * 0.12, 4.55, 0.55], [s * 0.42, 4.72, 0.72], 0.05, [ink.poleDark, ink.pole, ink.ink]);
    m.bar([s * 0.3, 4.86, 0.66], [s * 0.82, 4.68, 0.98], 0.17, [ink.frame, ink.poleDark, ink.ink]);
    m.bar([s * 0.8, 4.69, 0.97], [s * 0.86, 4.665, 1.01], 0.12, [ink.glassLit, ink.poleLit, ink.ink]);
  }
  m.bar([0, 5.88, 0.42], [0, 5.88, 0.82], 0.16, [ink.poleDark, ink.pole, ink.ink]);
  m.rotor([0, 5.88, 0.84], 0.85, [ink.poleDark, ink.poleLit]);
  // What closes the place off behind: a dark beam wall over head height, the
  // lamps hung on it, and under it the light of the street behind.
  m.box(-5.95, 3.75, -1.05, 5.95, 7.1, -0.95, [ink.deckDark, ink.deck, ink.ink]);
  m.box(-5.95, 3.5, -1.1, 5.95, 3.78, -0.8, [ink.deck, ink.deckLit, ink.ink]);
  for (const [u, v, w, h, c] of [[0.95, 5.3, 0.62, 2.0, "green"], [2.05, 5.4, 0.74, 2.3, "amber"], [4.1, 5.5, 1.05, 2.6, "green"]]) {
    glow.push({ kind: 1, at: [u, v, -0.9], size: [w * 2.4, h * 1.5], color: ink[c], base: m.basis() });
  }

  // Overhead, in the world's own metres.
  m.at([0, 0, 0], 0);
  const under = 7.13;
  m.quad([-17.4, under, -84.95], [20, under, -84.95], [20, under, -75.05], [-17.4, under, -75.05], ink.deck, 4);
  // The beam: in from the road's side of the deck, round, and away under it.
  const bend = (a, b, c, wide, drop, lit) => {
    const N = 18;
    const P = (t) => [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1]];
    const edge = (t) => {
      const [x, z] = P(t);
      const [nx, nz] = P(Math.min(1, t + 0.01));
      const [px, pz] = P(Math.max(0, t - 0.01));
      const l = Math.hypot(nx - px, nz - pz);
      const [sx, sz] = [(-(nz - pz) / l) * wide, ((nx - px) / l) * wide];
      return [[x + sx, z + sz], [x - sx, z - sz]];
    };
    let far = 0;
    for (let i = 0; i < N; i++) {
      const [[ax, az], [bx, bz]] = edge(i / N);
      const [[cx, cz], [dx, dz]] = edge((i + 1) / N);
      const step = Math.hypot(cx - ax, cz - az);
      const [y0, y1] = [under - drop, under - 0.01];
      const uv = [[far, 0], [far + step, 0], [far + step, 1], [far, 1]];
      const flat = [[far, 0], [far, 1], [far + step, 1], [far + step, 0]];
      m.quad([ax, y0, az], [cx, y0, cz], [cx, y1, cz], [ax, y1, az], lit[0], 2, uv);
      m.quad([dx, y0, dz], [bx, y0, bz], [bx, y1, bz], [dx, y1, dz], lit[1], 2, uv);
      m.quad([ax, y0, az], [bx, y0, bz], [dx, y0, dz], [cx, y0, cz], lit[2], 2, flat);
      far += step;
    }
  };
  bend([-2, -83.9], [15.5, -84.2], [19.6, -75.4], 0.42, 0.72, [ink.yellowLit, ink.ochre, ink.yellow]);
  bend([4, -76.0], [11, -76.4], [13.6, -84.6], 0.2, 0.34, [ink.yellow, ink.ochre, ink.ochre]);

  // The flat light on the pavement, and a little of it over the kerb.
  const patch = (x, z, w, d, c, strength) => glow.push({ kind: 2, at: [x, 0.17, z], size: [w, d], color: ink[c], flat: true, strength });
  patch(12.6, -83.1, 3.5, 4.8, "titleGold", 0.5);
  patch(12.6, -76.9, 3.5, 4.8, "mint", 0.42);
  patch(11.2, -79.6, 1.7, 1.5, "green", 0.5);
  patch(11.0, -78.2, 1.5, 1.1, "amber", 0.55);
  patch(11.1, -75.2, 1.8, 1.7, "green", 0.5);
}

/** The posters' boards and brackets, and the tube over them. */
function posters(m, pictures, glow) {
  for (const { ad, sign, at, yaw, w } of PLACES) {
    m.at(at, yaw);
    let top = 0;
    if (ad) {
      const h = w / ADS[ad].shape;
      m.frame(0, 0, w, h, { bar: 0.14, deep: 0.3, out: 0.05 });
      pictures.push({ ad, at: [0, 0, 0.05], w, base: m.basis() });
      for (const s of [-0.3, 0.3]) m.box(s * w - 0.07, -h / 2 - 0.5, -0.28, s * w + 0.07, -h / 2 - 0.12, -0.1, [ink.frameDark, ink.frame, ink.ink]);
      top = h / 2;
    }
    if (!sign) continue;
    const { size } = WORDS[sign];
    const h = (w * size[1]) / size[0];
    const v = ad ? top + 0.2 + h / 2 : 0;
    // What it stands on: a rail under it, or a dark back for a wall of its own.
    if (ad) m.box(-w / 2, v - h / 2 - 0.02, -0.12, w / 2, v - h / 2 + 0.1, 0.02, [ink.frame, ink.frameLit, ink.ink]);
    else m.frame(0, 0, w, h, { bar: 0.12, deep: 0.26, out: 0.02, back: ink.deckDark });
    glow.push({ kind: 0, at: [0, v, 0.16], size: [w, h], word: sign, base: m.basis() });
  }
}

const PICTURE_VERTEX = /* glsl */ `
  ${STANDING}
  attribute vec4 aArt;
  attribute vec4 aWord;
  attribute vec4 aOn;
  attribute vec4 aNear;
  attribute vec2 aLife;
  varying vec2 vUv;
  varying vec4 vArt;
  varying vec4 vWord;
  varying vec4 vOn;
  varying vec4 vNear;
  varying vec2 vLife;
  varying vec3 vWorld;
  void main() {
    vUv = uv;
    vArt = aArt;
    vWord = aWord;
    vOn = aOn;
    vNear = aNear;
    vLife = aLife;
    vWorld = position;
    gl_Position = standing(position) * projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;

const PICTURE_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform sampler2D uArt;
  uniform sampler2D uWords;
  uniform float uMotion;
  uniform float uHere;
  ${TAKEN}
  varying vec2 vUv;
  varying vec4 vArt;
  varying vec4 vWord;
  varying vec4 vOn;
  varying vec4 vNear;
  varying vec2 vLife;
  varying vec3 vWorld;
  void main() {
    float t = uTime * uMotion + vLife.y * 40.0;
    float live = vLife.x * uMotion;
    vec2 uv = vUv;
    // A tear: for a fifth of a second, every nine or so, one band of the
    // picture stands a little to the side.
    float round_ = floor(t / 9.0);
    float at = hash12(vec2(round_, vLife.y * 31.0));
    float torn = live * step(mod(t, 9.0) - 1.5 - at * 4.0, 0.2) * step(1.5 + at * 4.0, mod(t, 9.0));
    float low = 0.15 + 0.6 * hash12(vec2(round_, 3.0));
    uv.x += torn * step(low, uv.y) * step(uv.y, low + 0.13) * 0.035 * (at > 0.5 ? 1.0 : -1.0);
    // A cut: every sixteen seconds the picture is a closer one, for three.
    float cut = live * step(mod(t, 16.0), 3.0);
    // And a slow pan, there and back, inside the picture's own edge.
    float pan = 0.012 * sin(t * 0.21) * live;
    vec2 p = mix(0.012 + uv * 0.976 + vec2(pan, 0.0), vNear.xy + (uv + vec2(pan * 2.0, 0.0)) * vNear.zw, cut);
    p = clamp(p, 0.004, 0.996);
    // (The derivatives are the face's own: a cut or a tear is not an edge to
    // blur over.)
    vec2 k = vArt.zw * mix(vec2(0.976), vNear.zw, cut);
    vec3 col = texture2DGradEXT(uArt, vArt.xy + p * vArt.zw, dFdx(vUv) * k, dFdy(vUv) * k).rgb;
    vec2 q = (uv - vOn.xy) / vOn.zw;
    vec2 g = vWord.zw / vOn.zw;
    vec4 word = texture2DGradEXT(uWords, vWord.xy + clamp(q, 0.003, 0.997) * vWord.zw, dFdx(vUv) * g, dFdy(vUv) * g);
    word *= step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0) * (1.0 - cut);
    col = mix(vec3(0.03), col, uHere) * (1.0 - word.a) + word.rgb;
    // (Its uv counts down from the top.)
    vec2 step_ = fwidth(vUv);
    float wide = faceOf(vWorld, vUv).z;
    if (takenAt(vWorld)) col = deeOn(vec2(vUv.x, 1.0 - vUv.y), step_, wide, vLife.y);
    col = cityFog(col, vWorld, 1.0);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function pictureMesh(list, uniforms) {
  const n = list.length;
  const position = [];
  const uv = [];
  const extra = { aArt: [], aWord: [], aOn: [], aNear: [], aLife: [] };
  const index = [];
  const v = new THREE.Vector3();
  list.forEach(({ ad, at, w, base }, i) => {
    const { shape, live, near = [0, 0, 1, 1] } = ADS[ad];
    const h = w / shape;
    const { cell, on } = WORDS[ad];
    for (const [a, b] of [[0, 1], [1, 1], [1, 0], [0, 0]]) {
      v.set(at[0] + (a - 0.5) * w, at[1] + (0.5 - b) * h, at[2]).applyMatrix4(base);
      position.push(v.x, v.y, v.z);
      uv.push(a, b);
      extra.aArt.push(...worldScreens.pictures[ad]);
      extra.aWord.push(...cell);
      extra.aOn.push(...on);
      extra.aNear.push(...near);
      extra.aLife.push(live, (i * 0.618) % 1);
    }
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  for (const [name, data] of Object.entries(extra)) g.setAttribute(name, new THREE.Float32BufferAttribute(data, data.length / (n * 4)));
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, vertexShader: PICTURE_VERTEX, fragmentShader: PICTURE_FRAGMENT.replaceAll("texture2DGradEXT", "textureGrad") }));
  mesh.name = "street_screens";
  return mesh;
}

const GLOW_VERTEX = /* glsl */ `
  ${STANDING}
  attribute vec4 aCell;
  attribute vec3 aColor;
  attribute vec2 aGlow;
  varying vec2 vUv;
  varying vec4 vCell;
  varying vec3 vColor;
  varying vec2 vGlow;
  varying vec3 vWorld;
  void main() {
    vUv = uv;
    vCell = aCell;
    vColor = aColor;
    vGlow = aGlow;
    vWorld = position;
    gl_Position = standing(position) * projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;

const GLOW_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform sampler2D uWords;
  varying vec2 vUv;
  varying vec4 vCell;
  varying vec3 vColor;
  varying vec2 vGlow;
  varying vec3 vWorld;
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), f.x), f.y);
  }
  void main() {
    vec4 col;
    if (vGlow.x < 0.5) {
      // Bent tube, its halo with it (premultiplied; street-words.js).
      col = texture2D(uWords, vCell.xy + vUv * vCell.zw);
      col.rgb *= 1.12;
    } else if (vGlow.x < 1.5) {
      // A tall soft lamp: brightest low down, fading up the wall it hangs
      // on, with a halo of its own colour and no edge.
      vec2 p = (vUv - 0.5) * vCell.xy;
      vec2 h = vCell.xy * vec2(0.5 / 2.4, 0.5 / 1.5);
      float up = clamp(0.5 - p.y / (2.0 * h.y), 0.0, 1.0);
      p.y -= clamp(p.y, -h.y + h.x, h.y - h.x);
      float d = length(p) / h.x;
      float body = (1.0 - smoothstep(0.3, 1.35, d)) * mix(1.0, 0.25, smoothstep(0.35, 1.0, up));
      float halo = pow(clamp(1.0 - d / 2.4, 0.0, 1.0), 2.0) * 0.45 * (1.0 - 0.6 * up);
      float a = max(body, halo);
      col = vec4(mix(vColor, vec3(1.0), 0.22 * body * body) * a, a * 0.85);
    } else {
      // Light on the ground: one flat value, its edge ragged as a brush
      // leaves it, and broken once more near the rim.
      vec2 p = abs(vUv - 0.5) * 2.0;
      vec2 w = vWorld.xz;
      float torn = noise(w * 2.1) * 0.3 + noise(w * 7.3) * 0.14 + noise(w * 19.0) * 0.06;
      float d = max(p.x, p.y) + torn - 0.25;
      float e = fwidth(d) + 0.004;
      float inside = 1.0 - smoothstep(0.72 - e, 0.72 + e, d);
      float rim = 1.0 - smoothstep(0.88 - e, 0.88 + e, d + 0.16 * step(0.5, noise(w * 11.0)));
      float a = max(inside, rim * 0.45) * vGlow.y;
      col = vec4(vColor * a, a * 0.8);
    }
    // In the sun a tube is a line of paint with no halo, a lamp is out and
    // throws nothing on the ground; at dusk they are coming on.
    float sun = sunOut(vWorld);
    if (sun > 0.0) {
      float dusk = duskOf();
      vec4 day = vec4(0.0);
      if (vGlow.x < 0.5) {
        float solid = smoothstep(0.62, 0.8, col.a);
        day = vec4(min(col.rgb / max(col.a, 1e-3), vec3(0.9)) * mix(0.8, 1.0, dusk) * solid, solid);
      }
      col = mix(col, mix(day, max(day, col * 0.7), dusk), sun);
    }
    if (col.a < 0.004) discard;
    float k = dot(smoothstep(vec3(118.0, 205.0, 345.0), vec3(122.0, 212.0, 357.0), vec3(distance(uCam, vWorld))), vec3(0.25, 0.2, 0.12));
    gl_FragColor = vec4(mix(col.rgb, mix(vec3(0.03, 0.05, 0.09), vec3(0.28, 0.6, 0.56), uSun.x) * col.a, k), col.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function glowMesh(list, uniforms) {
  const position = [];
  const uv = [];
  const cell = [];
  const color = [];
  const glow = [];
  const index = [];
  const v = new THREE.Vector3();
  const c = new THREE.Color();
  list.forEach(({ kind, at, size: [w, h], word, color: hex = "#ffffff", base, flat = false, strength = 1 }, i) => {
    c.set(hex);
    for (const [a, b] of [[0, 1], [1, 1], [1, 0], [0, 0]]) {
      if (flat) v.set(at[0] + (a - 0.5) * w, at[1], at[2] + (b - 0.5) * h);
      else v.set(at[0] + (a - 0.5) * w, at[1] + (0.5 - b) * h, at[2]);
      if (base) v.applyMatrix4(base);
      position.push(v.x, v.y, v.z);
      uv.push(a, b);
      cell.push(...(word ? WORDS[word].cell : [w, h, 0, 0]));
      color.push(c.r, c.g, c.b);
      glow.push(kind, strength);
    }
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("aCell", new THREE.Float32BufferAttribute(cell, 4));
  g.setAttribute("aColor", new THREE.Float32BufferAttribute(color, 3));
  g.setAttribute("aGlow", new THREE.Float32BufferAttribute(glow, 2));
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms,
    vertexShader: GLOW_VERTEX,
    fragmentShader: GLOW_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  }));
  mesh.name = "street_glow";
  return mesh;
}

export function createStreetScreens(scene, shared, { reduced = false, reflectLayer = 2, maxAnisotropy = 8 } = {}) {
  const m = painter();
  const pictures = [];
  const glow = [];
  underDeck(m, pictures, glow);
  posters(m, pictures, glow);
  jackedModel(m, glow);

  const blank = fallbackTexture([0, 0, 0, 255]);
  const words = lettering(maxAnisotropy);
  const still = { value: reduced ? 0 : 1 };
  const art = { value: blank };
  const here = { value: 0 };
  const all = { value: 0 };
  const paint = new THREE.Mesh(
    m.done(),
    new THREE.ShaderMaterial({ uniforms: { ...shared, uAll: all, uMotion: still, uHub: { value: m.hub } }, vertexShader: PAINT_VERTEX, fragmentShader: PAINT_FRAGMENT }),
  );
  paint.name = "street_paint";
  const meshes = [
    paint,
    pictureMesh(pictures, { ...shared, uAll: all, uArt: art, uWords: { value: words }, uMotion: still, uHere: here }),
    glowMesh(glow, { ...shared, uAll: all, uWords: { value: words } }),
  ];
  for (const mesh of meshes) {
    mesh.material.name = mesh.name;
    mesh.matrixAutoUpdate = false;
    mesh.layers.enable(reflectLayer);
    mesh.visible = false;
    scene.add(mesh);
  }
  let gone = false;
  let asked = null;
  return {
    meshes,
    /** The paintings, once the city is up: until then a screen shows its words on black. */
    load() {
      asked ??= bitmapTexture(worldScreens.url, false, { priority: "low" }).then((map) => {
        if (gone) return map.dispose();
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = maxAnisotropy;
        map.generateMipmaps = true;
        map.minFilter = THREE.LinearMipmapLinearFilter;
        art.value = map;
        here.value = 1;
      }).catch(() => {
        asked = null;
      });
      return asked;
    },
    /** Show them, once the paintings are here and the shaders are made
     *  (`ready`): the bar and the pair under the deck, whose walls stand
     *  from the first, or with `every` the posters too, once the districts
     *  are all in. */
    async show(ready, every = false) {
      await this.load();
      if (!meshes[0].visible) await ready?.(meshes.map((object) => ({ object, geometry: object.geometry })));
      if (gone) return;
      if (every) all.value = 1;
      for (const mesh of meshes) mesh.visible = true;
    },
    dispose() {
      gone = true;
      for (const mesh of meshes) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      words.dispose();
      blank.dispose();
      if (art.value !== blank) art.value.dispose();
    },
  };
}
