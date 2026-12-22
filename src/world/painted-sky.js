// src/world/painted-sky.js: the sky and the far city as a painting.
//
// Where the city is drawn as cel animation (uCel 1, glsl.js) what stands
// above and behind the street is what a background painter would put there:
// a sky of five flat bands with cut edges, a large flat moon in a pool of
// brighter blue, a few stars, flat clouds with lit undersides, and the far
// city as three rows of silhouettes, each paler and bluer than the one in
// front of it. It takes the place of the lit dome, its cloud deck and the
// thousands of far buildings (skyline.js), which are then not drawn at all.
//
// Two draws. The dome is a few lines of shader: the bands, the pool, the
// moon and the ground. Everything else is some eighty cards in one mesh, in
// the order a painter lays them down: stars, clouds, the far row to the near
// one, the lamps on their masts. A row's cards stand where they are, 850,
// 1400 and 2200 m from the city's middle, so the rows slide against each
// other as the car moves; the stars and the clouds go with the eye.
//
// The pictures are masks (scripts/pack-sky.mjs) and the edges are cut here,
// so they are hard at any size. They are fetched after the first frame is
// up, at low priority, and only by this file: until they land there is the
// sky without its clouds or its far rows.
import * as THREE from "three";
import { CLOUDS, INKS, STRIPS, worldPaintedSkyUrl } from "../data/world-sky.js";
import { DRAWN_MOON } from "./moon.js";
import { bitmapTexture } from "./pictures.js";

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

/** Half the moon's width: far more than a real one's, as it is drawn. */
export const MOON_RADIUS = 7 * DEG;
/** Where it hangs, everywhere but over the Contact shot (moon.js). A
 *  background painter puts the moon where the street ends, so it has two
 *  places: north over the avenue, behind ARASAKA's tower, for whoever stands
 *  in the avenue; and for everyone else due east and a little south, over
 *  the end of the streets that run that way (the plaza's deck, Corpo Row's
 *  boulevard and Santo Domingo's road). It changes place only while neither
 *  is in the picture, or on a cut. */
export const MOONS = {
  avenue: { azimuth: -84.5 * DEG, elevation: 15.5 * DEG },
  east: { azimuth: 17 * DEG, elevation: 17 * DEG },
};
/** Which of them an eye at x, y, z is given. */
export const moonFor = (x, y, z) => (Math.abs(x) < 40 && z > -520 && z < 90 && y < 7 ? "avenue" : "east");
const CONTACT_EYE = new THREE.Vector3(456, 10.4, -203);

// The kit's middle, and the three rows round it, nearest first: how far off,
// how tall a strip stands, in metres, and the strips it is dealt from. A
// card is as wide as its picture is at that height, and a row's cards lie a
// little over each other, so where one ends another is already standing.
const MIDDLE = [167, -337];
const ROWS = [
  { r: 850, tall: 262, foot: -6, strips: ["near1", "near2"], turn: 0.21 },
  { r: 1400, tall: 500, foot: -30, strips: ["mid1", "mid2"], turn: 0.5 },
  { r: 2200, tall: 700, foot: -40, strips: ["far1", "far2"], turn: 0.33 },
];
const LAMPS_A_CARD = 5;

// The clouds: which (CLOUDS, widest first), where its middle is and how high
// its foot, in degrees, how wide, and which of the two layers it drifts
// with. Over the moons (north, east, and south-east for Contact's) there are
// only low ones: at a fortieth of a degree a second none of the great ones comes
// there in a visit.
const SKY = [
  // The far layer: long and low.
  [1, -108, 4.5, 50, 0], [2, -40, 7, 38, 0], [5, 22, 5.5, 26, 0], [0, 78, 6.5, 48, 0], [3, 132, 9, 38, 0],
  [6, 178, 7, 34, 0], [1, -138, 6, 40, 0], [7, -8, 21, 20, 0], [10, 48, 14, 20, 0], [9, 104, 22, 24, 0],
  // The near one: the great heaped ones, and scraps of them.
  [4, -40, 15, 42, 1], [8, -128, 17, 34, 1], [4, 158, 12, 46, 1], [8, 208, 10, 36, 1], [11, -28, 17, 15, 1],
  [12, 14, 26, 8, 1], [13, -50, 34, 6, 1], [11, 128, 27, 18, 1], [2, -96, 36, 40, 1], [3, 70, 37, 34, 1],
];
const DRIFT = [0.022 * DEG, 0.045 * DEG];
const STARS = 60;

const vec = (c) => `vec3(${c.map((v) => v.toFixed(5)).join(", ")})`;

const SKY_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
    gl_Position.z = gl_Position.w;
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 uCam;
  uniform vec3 uMoonTo;
  uniform float uMoonSize;
  uniform float uPool;
  uniform vec3 uContactTo;
  uniform float uContactSize;
  uniform float uContact;
  varying vec3 vDir;
  ${DRAWN_MOON}
  float dice(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  // An edge cut by hand: straight snips of a knife from one mark to the
  // next, n of them round the sky, and it meets itself behind you.
  float cut(float turn, float n, float seed) {
    float x = turn * n;
    float i = floor(x);
    return mix(dice(mod(i, n) + seed), dice(mod(i + 1.0, n) + seed), fract(x)) - 0.5;
  }
  // One edge between two flats: hard, and a pixel of softness.
  float over(float edge, float v) {
    return clamp((v - edge) / max(fwidth(v), 1e-5) + 0.5, 0.0, 1.0);
  }
  // The brighter blue round a moon, in three flat steps.
  vec3 pool(vec3 col, vec3 dir, vec3 to, float size, float k) {
    vec3 side = normalize(cross(to, vec3(0.0, 1.0, 0.0)));
    vec2 q = vec2(dot(dir, side), dot(dir, cross(side, to))) / size;
    float turn = atan(q.y, q.x) / ${TAU.toFixed(6)} + 0.5;
    float r = dot(dir, to) > 0.0 ? length(q) : 1e3;
    for (int i = 0; i < 3; i++) {
      float f = float(i);
      float edge = (5.4 - 1.35 * f) * (1.0 + 0.09 * cut(turn, 17.0 - 3.0 * f, 40.0 + f * 9.0));
      col = mix(col, ${vec(INKS.pool)}, (1.0 - over(edge, r)) * k * (i == 0 ? 0.34 : i == 1 ? 0.5 : 1.0));
    }
    return col;
  }
  void main() {
    vec3 dir = normalize(vDir);
    float el = asin(clamp(dir.y, -1.0, 1.0)) * 57.29578;
    float turn = atan(dir.z, dir.x) / ${TAU.toFixed(6)} + 0.5;
    vec3 col = ${vec(INKS.bands[0])};
    ${[[3.4, 1.0, 23], [9, 2.2, 19], [16.5, 3.2, 17], [27, 4.4, 13], [43, 5.6, 11]].map(([at, deep, n], i) => `col = mix(col, ${vec(INKS.bands[i + 1])}, over(${at.toFixed(1)}, el + ${deep.toFixed(1)} * cut(turn, ${n}.0, ${i * 31 + 3}.0) + ${(deep * 0.4).toFixed(2)} * cut(turn, ${n * 3 + 1}.0, ${i * 17 + 5}.0)));`).join("\n    ")}
    col = pool(col, dir, uMoonTo, uMoonSize, uPool * (1.0 - uContact));
    col = pool(col, dir, uContactTo, uContactSize, uContact);
    // The moon itself (over the Contact shot it is the card's, moon.js).
    if (uContact < 1.0 && dot(dir, uMoonTo) > 0.95) {
      vec3 side = normalize(cross(uMoonTo, vec3(0.0, 1.0, 0.0)));
      vec4 moon = drawnMoon(vec2(dot(dir, side), dot(dir, cross(side, uMoonTo))) / uMoonSize);
      col = mix(col, moon.rgb, moon.a * (1.0 - uContact));
    }
    // Below the horizon, what is past the last building: the ground, flat,
    // and the streets across it while they are more than a line.
    if (dir.y < 0.0) {
      float away = uCam.y / max(-dir.y, 1e-4);
      vec2 p = (uCam.xz + dir.xz * away + vec2(877.0, 1677.0)) / 46.0;
      vec2 off = abs(fract(p + 0.5) - 0.5) * 46.0;
      float street = 1.0 - over(6.0, min(off.x, off.y));
      vec3 ground = mix(${vec(INKS.ground)}, ${vec(INKS.road)}, street * (1.0 - smoothstep(500.0, 800.0, away)));
      col = mix(col, ground, over(0.0, -dir.y));
    }
    gl_FragColor = vec4(col, 1.0);
  }
`;

const CARD_VERTEX = /* glsl */ `
  // What it is: 0 a star, 1 a cloud, 2 a row of the city, 3 a lamp.
  attribute vec4 aKind;
  // A star's or a cloud's place: its azimuth, its foot as a tangent, its
  // drift, and its middle's azimuth. A lamp's corner, for a lamp.
  attribute vec4 aAt;
  uniform vec3 uCam;
  uniform float uTime;
  uniform float uMotion;
  varying vec2 vUv;
  varying vec4 vKind;
  varying float vK;
  void main() {
    vUv = uv;
    vKind = aKind;
    vK = 1.0;
    float t = uTime * uMotion;
    // Drawn on twos: twelve pictures a second.
    float two = floor(uTime * 12.0) / 12.0 * uMotion;
    vec3 w = position;
    if (aKind.x < 1.5) {
      float a = aAt.x + aAt.z * t;
      w = uCam + vec3(cos(a), aAt.y, sin(a)) * 1000.0;
      if (aKind.x < 0.5) {
        vec3 right = vec3(-sin(a), 0.0, cos(a));
        vec3 up = normalize(cross(right, vec3(cos(a), aAt.y, sin(a))));
        w += (right * (uv.x - 0.5) + up * (0.5 - uv.y)) * aKind.y * 1000.0;
        // A dozen of them twinkle, each at its own time.
        vK = aKind.w > 0.5 ? step(0.32, fract(two * (0.5 + 0.4 * aKind.z) + aKind.z * 7.0)) : 1.0;
      } else {
        // Toward downtown the city lights its foot violet, elsewhere blue.
        float mid = aAt.w + aAt.z * t;
        vec2 to = normalize(vec2(-8.0, -640.0) - uCam.xz + 1e-3);
        vK = smoothstep(0.35, 0.5, dot(vec2(cos(mid), sin(mid)), to));
      }
    } else if (aKind.x > 2.5) {
      // Two pixels and more, however far off it stands.
      float size = max(2.2, distance(w, uCam) * 0.0021);
      w += (vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * aAt.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * aAt.y) * size;
      vK = mix(1.0, step(0.45, fract(two * 0.28 + aKind.z)), uMotion);
    }
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    // Never past the far plane, which is nearer than the furthest of it.
    gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99999);
  }
`;

const CARD_FRAGMENT = /* glsl */ `
  uniform sampler2D uArt;
  uniform float uIn;
  uniform float uLit;
  varying vec2 vUv;
  varying vec4 vKind;
  varying float vK;
  // The mask cut at its middle, whatever size it is drawn at.
  float cutout(float m, float at) {
    return clamp((m - at) / max(fwidth(m), 0.02) + 0.5, 0.0, 1.0);
  }
  float dice(vec2 n) { return fract(sin(dot(n, vec2(12.9898, 78.233))) * 43758.5453); }
  float bristle(float row, float x) {
    return mix(dice(vec2(row, floor(x))), dice(vec2(row, floor(x) + 1.0)), smoothstep(0.0, 1.0, fract(x)));
  }
  void main() {
    if (vKind.x < 0.5) {
      // Four points, their sides drawn in.
      vec2 p = abs(vUv - 0.5) * 2.0;
      float d = sqrt(p.x) + sqrt(p.y);
      float a = 1.0 - smoothstep(0.92, 1.0, d);
      if (vK * a < 0.01) discard;
      gl_FragColor = vec4(${vec(INKS.star)}, a);
      return;
    }
    if (vKind.x > 2.5) {
      vec2 p = vUv * 2.0 - 1.0;
      float a = clamp((0.9 - length(p)) / max(fwidth(p.x) * 1.4, 1e-4) + 0.5, 0.0, 1.0) * vK * uIn;
      if (a < 0.01) discard;
      gl_FragColor = vec4(${vec(INKS.lamp)}, a);
      return;
    }
    vec2 at = vUv;
    if (vKind.x < 1.5) {
      // A cloud's ends are a dry brush's: each hair of it stops a little
      // short of the next or runs on past it.
      float hair = vUv.y * 2048.0 / 5.0;
      float i = floor(hair);
      float run = mix(bristle(i, vUv.x * 60.0), bristle(i + 1.0, vUv.x * 60.0), smoothstep(0.25, 0.75, fract(hair)));
      at.x += (run - 0.5) * 0.0085;
    }
    vec4 m = texture2D(uArt, at);
    // (A mast is thinner than a pixel far off: cut a little under the
    // middle it keeps its line.)
    float a = cutout(m.r, 0.42) * uIn;
    if (a < 0.01) discard;
    vec3 col;
    if (vKind.x < 1.5) {
      col = mix(${vec(INKS.cloud)}, mix(${vec(INKS.underFar)}, ${vec(INKS.under)}, vK), cutout(m.g, 0.5));
      if (abs(vKind.y - uLit) < 0.5) col = ${vec(INKS.flash)};
    } else {
      vec3 front = vKind.y < 0.5 ? ${vec(INKS.city[0])} : vKind.y < 1.5 ? ${vec(INKS.city[1])} : ${vec(INKS.city[2])};
      vec3 side = vKind.y < 0.5 ? ${vec(INKS.side[0])} : vKind.y < 1.5 ? ${vec(INKS.side[1])} : ${vec(INKS.side[2])};
      float window = cutout(m.b, 0.45);
      float second = cutout(m.g, 0.5);
      col = mix(front, side, second * (1.0 - window));
      col = mix(col, mix(${vec(INKS.amber)}, ${vec(INKS.cyan)}, second) * (vKind.y < 0.5 ? 1.0 : 0.8), window);
    }
    gl_FragColor = vec4(col, a);
  }
`;

/** The cards, in the order they are laid down. */
function layCards() {
  const [position, uv, kind, at, index] = [[], [], [], [], []];
  let n = 0;
  const corner = (p, u, k, a) => {
    position.push(...p);
    uv.push(...u);
    kind.push(...k);
    at.push(...a);
    return n++;
  };
  const face = (a, b, c, d) => index.push(a, b, c, c, b, d);
  let seed = 7;
  const roll = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  for (let i = 0; i < STARS; i++) {
    const az = roll() * TAU;
    const up = Math.tan((15 + 55 * roll() ** 1.2) * DEG);
    const [size, own] = [0.007 + 0.006 * roll() ** 3, roll()];
    const [a, b, c, d] = [[0, 0], [1, 0], [0, 1], [1, 1]].map((u) => corner([0, 0, 0], u, [0, size * Math.hypot(1, up), own, i < 12 ? 1 : 0], [az, up, 0, az]));
    face(a, b, c, d);
  }

  const clouds = [];
  const laid = [...SKY.entries()].sort((a, b) => a[1][4] - b[1][4]);
  for (const [id, [which, az, foot, wide, layer]] of laid) {
    const { rect: [u0, v0, uw, vh], aspect } = CLOUDS[which];
    const SEGMENTS = Math.ceil(wide / 5);
    const low = Math.tan(foot * DEG);
    const high = low + (wide * DEG) / aspect;
    clouds.push({ id, az: az * DEG, drift: DRIFT[layer], wide: wide * DEG });
    let last = null;
    for (let s = 0; s <= SEGMENTS; s++) {
      const a = (az + (s / SEGMENTS - 0.5) * wide) * DEG;
      const pair = [[low, v0], [high, v0 + vh]].map(([y, v]) => corner([0, 0, 0], [u0 + (uw * s) / SEGMENTS, v], [1, id, 0, 0], [a, y, DRIFT[layer], az * DEG]));
      if (last) face(last[0], pair[0], last[1], pair[1]);
      last = pair;
    }
  }

  const lamps = [];
  for (let row = ROWS.length - 1; row >= 0; row--) {
    const { r, tall, foot, strips, turn } = ROWS[row];
    const wide = (strips.reduce((s, name) => s + STRIPS[name].aspect, 0) / strips.length) * tall;
    const many = Math.round((TAU * r) / (wide * 0.94) / 2) * 2;
    for (let i = 0; i < many; i++) {
      const az = ((i + turn) / many) * TAU;
      const strip = STRIPS[strips[i % 2]];
      // Low where the moon stands over the streets' ends, and
      // elsewhere no two of one picture the same height.
      const moonlit = Object.values(MOONS).some((m) => Math.cos(az - m.azimuth) > 0.86);
      const h = tall * (moonlit ? 0.62 : 0.86 + 0.32 * roll());
      const w = Math.max(strip.aspect * h, ((TAU * r) / many) * 1.06);
      // The pictures' lit sides are their right: turned over on the south
      // side, so they face the moon from there too.
      const over = Math.sin(az) > 0;
      const [cx, cz] = [MIDDLE[0] + Math.cos(az) * r, MIDDLE[1] + Math.sin(az) * r];
      const place = (x, y) => [cx - Math.sin(az) * (x - 0.5) * w, foot + y * h, cz + Math.cos(az) * (x - 0.5) * w];
      const [u0, v0, uw, vh] = strip.rect;
      const [a, b, c, d] = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => corner(place(x, y), [u0 + uw * (over ? 1 - x : x), v0 + vh * y], [2, row, 0, 0], [0, 0, 0, 0]));
      face(a, b, c, d);
      if (row === ROWS.length - 1) continue;
      for (const [x, y] of [...strip.lamps].sort((p, q) => q[1] - p[1]).slice(0, LAMPS_A_CARD)) lamps.push([place(over ? 1 - x : x, y), roll()]);
    }
  }
  for (const [p, own] of lamps) {
    const [a, b, c, d] = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => corner(p, [x / 2 + 0.5, y / 2 + 0.5], [3, 0, own, 0], [x, y, 0, 0]));
    face(a, b, c, d);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("aKind", new THREE.Float32BufferAttribute(kind, 4));
  geometry.setAttribute("aAt", new THREE.Float32BufferAttribute(at, 4));
  geometry.setIndex(index);
  return { geometry, clouds };
}

// Lightning, as it is drawn: a cloud's whole shape flat and pale for two
// pictures of the twelve a second, and never a third within a second.
const LIT_FOR = 2 / 12;
const LIT_APART = 0.5;

/**
 * `sky` is the dome, for skyline.js to place and add as it does its own.
 * `moonUniforms` are Contact's moon's (moon.js), and `moonCard` its mesh.
 */
export function createPaintedSky(scene, shared, { reduced = false, moonUniforms = null, moonCard = null } = {}) {
  const places = Object.fromEntries(Object.entries(MOONS).map(([k, m]) => [k, new THREE.Vector3(Math.cos(m.azimuth), Math.tan(m.elevation), Math.sin(m.azimuth)).normalize()]));
  let place = "east";
  const domeUniforms = {
    uCam: shared.uCam,
    uMoonTo: { value: places.east.clone() },
    uPool: { value: 1 },
    uMoonSize: { value: Math.sin(MOON_RADIUS) },
    uContactTo: { value: new THREE.Vector3(1, 0, 0) },
    uContactSize: { value: 1 },
    uContact: { value: 0 },
  };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2200, 32, 16), new THREE.ShaderMaterial({
    uniforms: domeUniforms,
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    side: THREE.BackSide,
    depthWrite: false,
  }));

  const { geometry, clouds } = layCards();
  const uniforms = {
    uCam: shared.uCam,
    uTime: shared.uTime,
    uMotion: { value: reduced ? 0 : 1 },
    uArt: { value: null },
    uIn: { value: 0 },
    uLit: { value: -1 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: CARD_VERTEX,
    fragmentShader: CARD_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  material.name = "painted_cards";
  const cards = new THREE.Mesh(geometry, material);
  cards.name = "painted_cards";
  cards.frustumCulled = false;
  // Over the dome and Contact's moon, under everything else see-through.
  cards.renderOrder = -4;
  scene.add(cards);

  let disposed = false;
  let asked = false;
  let since = 0;
  const fetchArt = () => {
    if (disposed) return;
    bitmapTexture(worldPaintedSkyUrl, true, { priority: "low" }).then((texture) => {
      if (disposed) return texture.dispose();
      texture.generateMipmaps = true;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.anisotropy = 4;
      uniforms.uArt.value = texture;
      since = performance.now();
    }).catch(() => {
      // The sky without them is still a sky; the next visit asks again.
    });
  };

  const contact = new THREE.Vector3();
  const looks = new THREE.Vector3();
  const stood = new THREE.Vector3(Infinity, 0, 0);
  let moved = -Infinity;
  /** Whether a moon hung toward `to` is anywhere in this camera's picture. */
  const framed = (camera, to) => {
    const e = camera.projectionMatrix.elements;
    const corner = Math.atan(Math.hypot((1 + Math.abs(e[8])) / e[0], (1 + Math.abs(e[9])) / e[5]));
    return Math.acos(Math.min(1, Math.max(-1, looks.dot(to)))) < corner + MOON_RADIUS * 1.5;
  };
  const hang = (camera) => {
    const cut = stood.distanceToSquared(camera.position) > 625;
    stood.copy(camera.position);
    const want = moonFor(camera.position.x, camera.position.y, camera.position.z);
    const now = performance.now();
    if (want !== place) {
      camera.getWorldDirection(looks);
      if (cut || (!framed(camera, places[place]) && !framed(camera, places[want]))) {
        place = want;
        domeUniforms.uMoonTo.value.copy(places[want]);
        // (Its pool of brighter sky is wider than it is: it comes up.)
        moved = cut ? -Infinity : now;
      }
    }
    domeUniforms.uPool.value = Math.min(1, (now - moved) / 1500);
  };
  let flash = 0;
  let litAt = -Infinity;
  return {
    sky,
    cards,
    update(camera) {
      if (!asked && typeof window !== "undefined") {
        asked = true;
        (window.requestIdleCallback ?? ((fn) => setTimeout(fn, 200)))(fetchArt);
      }
      if (uniforms.uArt.value && uniforms.uIn.value < 1) uniforms.uIn.value = reduced ? 1 : Math.min(1, (performance.now() - since) / 500);

      hang(camera);
      // Contact's moon is the one in the sky only from its own roof, and on
      // the way up to it; from everywhere else the city has the other.
      let k = 0;
      if (moonUniforms && moonUniforms.uMoonR.value > 0) {
        const { smoothstep } = THREE.MathUtils;
        k = smoothstep(camera.position.y, 4.5, 8) * (1 - smoothstep(camera.position.distanceTo(CONTACT_EYE), 24, 40));
        contact.subVectors(moonUniforms.uMoonC.value, camera.position);
        domeUniforms.uContactSize.value = Math.min(1, (moonUniforms.uMoonR.value * 0.4) / contact.length());
        domeUniforms.uContactTo.value.copy(contact.normalize());
        moonUniforms.uShow.value = k;
        moonCard.visible = k > 0;
      }
      domeUniforms.uContact.value = k;

      // A strike in the cloud (world-scene.js) lights whichever cloud hangs
      // nearest the way it struck.
      const now = performance.now() / 1000;
      const bright = shared.uFlash.value;
      if (!reduced && bright > flash + 0.05 && now - litAt > LIT_APART) {
        const { x, y } = shared.uFlashAt.value;
        const where = Math.atan2(y - camera.position.z, x - camera.position.x);
        const off = (c) => Math.abs(Math.atan2(Math.sin(c.az + c.drift * shared.uTime.value - where), Math.cos(c.az + c.drift * shared.uTime.value - where))) - c.wide / 4;
        uniforms.uLit.value = clouds.reduce((a, b) => (off(b) < off(a) ? b : a)).id;
        litAt = now;
      }
      flash = bright;
      if (now - litAt > LIT_FOR) uniforms.uLit.value = -1;
    },
    dispose() {
      disposed = true;
      scene.remove(cards);
      geometry.dispose();
      material.dispose();
      uniforms.uArt.value?.dispose();
    },
  };
}
