// src/world/megabuilding.js: Megabuilding H4, David's, at the avenue's end.
//
// The kit has the block itself: its flats, its decks, the well through it.
// This is what makes it the one in Edgerunners. Great boxes of concrete hang
// off its face over the street, each a storey or three thick, with worn
// yellow along every edge and a coffered underside for whoever stands below;
// strings of red warning triangles come down from their corners; its name is
// on the one that looks down the avenue. And in the well, looking up from
// the court: orange plates down one wall, a ledge with a row of amber dashes,
// and at the top the light, white and violet, coming down in flat steps.
//
// Painted as the train is (ncart.js): two values to a paint and a line of
// ink, and the sun's own by day. Two draws: what is built, and the light.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { pot } from "./cel-paint.js";

const FACE = -745; // the block's face to the street,
export const STREET = -732; // and where the street begins
// The boxes: across, up, and how far out over the pavement each comes. Clear
// of the four long signs up the face (x -30, -9, 14 and 33).
export const BOXES = [
  { x: [-6.6, 11.8], y: [27, 43.5], z: -734.6, name: true },
  { x: [-28, -11.6], y: [47, 61], z: -736.4 },
  { x: [16.2, 30.6], y: [40, 57], z: -735.4 },
  { x: [-6.6, 11.8], y: [66, 79], z: -738 },
  { x: [-47.5, -31.8], y: [25, 42], z: -735.2 },
  { x: [-47.5, -31.8], y: [64, 82], z: -737.4 },
  { x: [35.4, 47.8], y: [22, 35], z: -734.8 },
  { x: [35.4, 47.8], y: [58, 76], z: -736.8 },
];
// Where a string of triangles hangs from, and how many are on it.
const STRINGS = [[-12.6, 47, -736.1, 5], [17.4, 40, -735.1, 5], [-46.4, 25, -734.9, 3], [36.6, 58, -736.5, 6]];
export const WELL = { x: [-13, 13], z: [-786, -763], top: 88.6 };
// The light in it: how high each step is, and how much of it.
const STEPS = [[WELL.top, 1], [79, 0.42], [68, 0.27], [56, 0.17], [43, 0.1], [30, 0.06]];

const KINDS = ["FRONT", "SIDE", "UNDER", "TOP", "ORANGE", "LAMP", "SIGN", "NAME", "WASH", "POOL", "INK"];
const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));

function sheet() {
  const data = { position: [], normal: [], aKind: [], aAt: [], aSize: [], aSeed: [] };
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const face = (corners, k, size, seed, at) => {
    a.fromArray(corners[1]).sub(b.fromArray(corners[0]));
    b.fromArray(corners[2]).sub(new THREE.Vector3(...corners[0]));
    a.cross(b).normalize();
    for (let i = 1; i + 1 < corners.length; i++) {
      for (const n of [0, i, i + 1]) {
        data.position.push(...corners[n]);
        data.normal.push(a.x, a.y, a.z);
        data.aKind.push(k);
        data.aAt.push(...at[n]);
        data.aSize.push(...size);
        data.aSeed.push(seed);
      }
    }
  };
  return {
    /** Corners counter-clockwise from outside, the first its lower left. */
    quad(p, q, r, s, k, seed = 0) {
      const w = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
      const h = Math.hypot(s[0] - p[0], s[1] - p[1], s[2] - p[2]);
      face([p, q, r, s], k, [w, h], seed, [[0, 0], [w, 0], [w, h], [0, h]]);
    },
    poly: face,
    box([x0, x1], [y0, y1], [z0, z1], { front = K.INK, side = front, under = side, top = side, seed = 0 }) {
      this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], front, seed);
      this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], side, seed + 0.31);
      this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], side, seed + 0.47);
      this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], under, seed);
      this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top, seed);
    },
    done() {
      const g = new THREE.BufferGeometry();
      for (const [name, v] of Object.entries(data)) g.setAttribute(name, new THREE.Float32BufferAttribute(v, v.length / (data.aKind.length)));
      g.computeBoundingSphere();
      return g;
    },
  };
}

/** Everything of it that is built, in the world's own metres. */
export function megabuildingModel() {
  const m = sheet();
  const paint = { front: K.FRONT, side: K.SIDE, under: K.UNDER, top: K.TOP };
  BOXES.forEach(({ x, y, z, name }, i) => {
    const seed = 0.13 + i * 0.117;
    m.box(x, y, [FACE - 6, z], { ...paint, seed });
    if (name) m.quad([x[0] + 0.9, y[1] - 9.3, z + 0.06], [x[1] - 0.9, y[1] - 9.3, z + 0.06], [x[1] - 0.9, y[1] - 1.1, z + 0.06], [x[0] + 0.9, y[1] - 1.1, z + 0.06], K.NAME);
    // A step in it: a thinner box on its lower half, further out.
    const w = x[1] - x[0];
    if (!name && i % 2) m.box([x[0] + w * 0.12, x[0] + w * 0.62], [y[0] - 2.6, y[0] + 3.4], [FACE - 4, z + 1.1], { ...paint, seed: seed + 0.05 });
    // Lamps along the front of its underside, and brackets into the face.
    for (let u = x[0] + 1.6; u < x[1] - 1; u += 4.6) m.box([u, u + 1.5], [y[0] - 0.22, y[0] - 0.06], [z - 1.5, z - 1.24], { front: K.LAMP, seed: 0.1 });
    for (const u of [x[0] + 0.5, x[1] - 1.3]) m.poly([[u + 0.8, y[0], FACE + 1], [u + 0.8, y[0] - 4.4, FACE + 1], [u + 0.8, y[0], z - 2.4]], K.SIDE, [8, 4], 0.9, [[0, 4], [0, 0], [8, 4]]);
    // Rails and a tank on top.
    m.box([x[0] + 0.3, x[1] - 0.3], [y[1] + 1.02, y[1] + 1.12], [z - 0.4, z - 0.3], { front: K.INK });
    for (let u = x[0] + 0.3; u < x[1]; u += 2.2) m.box([u, u + 0.09], [y[1], y[1] + 1.1], [z - 0.4, z - 0.3], { front: K.INK });
    if (i % 3 === 1) m.box([x[0] + 2, x[0] + 6], [y[1], y[1] + 2.6], [z - 5, z - 2], { ...paint, seed: seed + 0.2 });
  });
  for (const [x, y, z, n] of STRINGS) {
    m.box([x - 0.05, x + 0.05], [y - n * 3.5 - 0.4, y], [z - 0.12, z - 0.06], { front: K.INK });
    for (let i = 0; i < n; i++) {
      const low = y - 3.6 - i * 3.5;
      const lean = [0.05, -0.07, 0.03, -0.04, 0.08, -0.02][i];
      const p = [[-1.55, 0], [1.55, 0], [0, 2.75]].map(([u, v]) => [x + u + v * lean, low + v - u * lean, z + 0.02 * i]);
      m.poly(p, K.SIGN, [3.1, 2.75], i / 7, [[0, 0], [3.1, 0], [1.55, 2.75]]);
      m.poly([p[1], p[0], p[2]], K.INK, [3, 3], 0, [[0, 0], [3, 0], [1.5, 3]]);
    }
  }

  // The well's east wall: orange plates, their corners cut, each standing a
  // little further off it than the last, a tube of light on each.
  const [east, south] = [WELL.x[1], WELL.z[1]];
  [[21, 37, 2.6], [40, 57, 3.4], [60, 80, 2.4]].forEach(([y0, y1, out], i) => {
    const x = east - out;
    const [z0, z1] = [south - 20.6 + i * 1.6, south - 3.4 - i * 0.8];
    const ring = [[z0 + 3.2, y0], [z1 - 1.2, y0 + 1.5], [z1, y0 + 5.5], [z1, y1 - 4.4], [z1 - 3.6, y1], [z0 + 1.4, y1 - 1.8], [z0, y1 - 6.2], [z0, y0 + 4.2]];
    const at = ring.map(([z, y]) => [z - z0, y - y0]);
    m.poly(ring.map(([z, y]) => [x, y, z]), K.ORANGE, [z1 - z0, y1 - y0], 0.2 + i * 0.3, at);
    ring.forEach(([z, y], n) => {
      const [zn, yn] = ring[(n + 1) % ring.length];
      m.quad([x, y, z], [east + 0.4, y, z], [east + 0.4, yn, zn], [x, yn, zn], K.ORANGE, 0.95);
    });
    m.box([x - 0.12, x - 0.02], [y0 + 7, y0 + 7.22], [z0 + 3, z0 + 5.4], { front: K.LAMP, seed: 0.1 });
    m.box([x - 0.12, x - 0.02], [y1 - 5.6, y1 - 5.38], [z1 - 6, z1 - 3.4], { front: K.LAMP, seed: 0.1 });
  });
  // And across from it a ledge with its row of dashes, a pink light or two.
  const west = WELL.x[0];
  for (const [y, tone] of [[24.4, 0.1], [47.2, 0.1], [66, 0.1]]) {
    m.box([west - 0.2, west + 1.1], [y - 0.7, y], [WELL.z[0], south], { front: K.SIDE, under: K.UNDER, top: K.TOP, seed: 0.6 });
    for (let z = WELL.z[0] + 1.2; z < south - 1; z += 2.1) m.box([west + 1.1, west + 1.16], [y - 0.42, y - 0.24], [z, z + 1.05], { front: K.LAMP, seed: tone });
  }
  for (const [y, z] of [[31, -770], [35.6, -779], [53, -768.6], [72, -776]]) m.box([west, west + 0.35], [y, y + 2.2], [z, z + 0.7], { front: K.LAMP, seed: 0.5 });
  // The way in under it: green tubes along the ceiling and caged amber lamps
  // down both walls, each with its own flat light on the wall and the floor.
  for (let i = 0; i < 6; i++) {
    const z = -745.4 - i * 2.5;
    const x = i % 2 ? 1.5 : -1.5;
    m.box([x - 0.07, x + 0.07], [3.72, 3.84], [z - 1.5, z], { front: K.LAMP, seed: 0.9 });
    m.quad([x - 1.7, 0.168, z + 0.5], [x + 1.7, 0.168, z + 0.5], [x + 1.7, 0.168, z - 2.1], [x - 1.7, 0.168, z - 2.1], K.POOL, 0.9 + i * 0.01);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const z = -746.4 - i * 3.3;
      const x = s * 4.9;
      m.box([Math.min(x, x - s * 0.16), Math.max(x, x - s * 0.16)], [2.5, 2.72], [z - 0.24, z + 0.24], { front: K.LAMP, seed: -0.5 });
      const [a, b] = s > 0 ? [z - 1.5, z + 1.5] : [z + 1.5, z - 1.5];
      m.quad([x + s * 0.03, 0.2, a], [x + s * 0.03, 0.2, b], [x + s * 0.03, 3.5, b], [x + s * 0.03, 3.5, a], K.WASH, 0.1 + i * 0.07);
      m.quad([x - s * 0.1 - (s > 0 ? 2.2 : 0), 0.166, z + 1.3], [x - s * 0.1 + (s > 0 ? 0 : 2.2), 0.166, z + 1.3], [x - s * 0.1 + (s > 0 ? 0 : 2.2), 0.166, z - 1.3], [x - s * 0.1 - (s > 0 ? 2.2 : 0), 0.166, z - 1.3], K.POOL, 0.1 + i * 0.07);
    }
  }
  return m.done();
}

const VERTEX = /* glsl */ `
  attribute float aKind;
  attribute vec2 aAt;
  attribute vec2 aSize;
  attribute float aSeed;
  varying float vKind;
  varying vec2 vAt;
  varying vec2 vSize;
  varying float vSeed;
  varying vec3 vWorld;
  varying vec3 vN;
  void main() {
    vKind = aKind;
    vAt = aAt;
    vSize = aSize;
    vSeed = aSeed;
    vWorld = position;
    vN = normal;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;
const ink = (hex) => `vec3(${pot(hex).map((v) => v.toFixed(5)).join(", ")})`;
const FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform sampler2D uName;
  varying float vKind;
  varying vec2 vAt;
  varying vec2 vSize;
  varying float vSeed;
  varying vec3 vWorld;
  varying vec3 vN;
  const vec3 INK = ${ink("#0a0c18")};
  float in_(float d, float w) { return 1.0 - smoothstep(-w, w, d); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), f.x), f.y);
  }
  float torn(vec2 p) { return noise(p) * 0.62 + noise(p * 2.9 + 7.0) * 0.38; }
  void main() {
    int k = int(floor(vKind + 0.5));
    vec2 p = vAt;
    float w = max(fwidth(p.x) + fwidth(p.y), 0.004) * 0.6;
    // (What is drawn on a face goes before it is thinner than a pixel.)
    float fine = 1.0 - smoothstep(0.1, 0.3, w);
    float sun = sunOut(vWorld);
    float glow = 0.0;
    vec3 col;
    if (k <= ${K.TOP}) {
      vec3 conc = mix(${ink("#5b6684")}, ${ink("#ece5cc")}, sun);
      vec3 dark = mix(${ink("#2c3452")}, ${ink("#b9b6a4")}, sun);
      vec3 yellow = mix(${ink("#e3aa1e")}, ${ink("#f3c92f")}, sun);
      vec3 old = mix(${ink("#7d5a1e")}, ${ink("#a98a45")}, sun);
      float edge = min(min(p.x, vSize.x - p.x), min(p.y, vSize.y - p.y));
      if (k == ${K.UNDER}) {
        // From below: a yellow border, and in it deep coffers in two rows.
        col = mix(${ink("#434d6b")}, ${ink("#a6a797")}, sun);
        vec2 room = vSize - 2.4;
        vec2 many = max(floor(room / vec2(2.7, 4.4)), 1.0);
        vec2 q = (p - 1.2) / room * many;
        vec2 f = (fract(q) - 0.5) * room / many;
        float hole = max(abs(f.x) - room.x / many.x * 0.31, abs(f.y) - room.y / many.y * 0.4);
        float inside = step(1.2, edge) * in_(hole, w);
        col = mix(col, mix(${ink("#10152a")}, ${ink("#39434d")}, sun), inside);
        // (One side of each hole has the light on it.)
        col = mix(col, mix(${ink("#69749a")}, ${ink("#d3d0bd")}, sun), inside * step(f.x, -room.x / many.x * 0.31 + 0.34));
        float n = torn(p * 0.9 + vSeed * 40.0);
        float rim = in_(edge - 0.85, w);
        col = mix(col, mix(yellow * 0.72, old * 0.7, step(0.6, n)), rim);
        col = mix(col, INK, in_(abs(edge - 0.85) - 0.07, w) * fine);
      } else if (k == ${K.TOP}) {
        col = conc;
      } else {
        col = conc;
        // Rain down it from the top, a paler patch or two.
        float lane = floor(p.x * 2.6) + vSeed * 173.0;
        float far = (0.1 + 0.75 * hash12(vec2(lane, 3.0)) * hash12(vec2(floor(lane / 4.0), 9.0))) * vSize.y;
        float side_ = abs(fract(p.x * 2.6) - 0.5 + 0.16 * sin(p.y * 1.3 + lane)) - 0.34 * (1.0 - (vSize.y - p.y) / max(far, 0.1));
        col = mix(col, col * 0.76, in_(side_, w * 2.6) * step(vSize.y - p.y, far) * step(0.45, hash12(vec2(lane, 5.0))));
        // One hard slant of shade, and all of it below is a step down.
        col = mix(col, col * 0.86, in_(p.y - vSize.y * (0.34 + 0.3 * vSeed) - (p.x - vSize.x * 0.5) * 0.42, w));
        // Panels, a storey each.
        float row = (p.y - 1.5) / 4.1;
        float bay = p.x / vSize.x * max(floor(vSize.x / 5.2), 1.0);
        float bw = vSize.x / max(floor(vSize.x / 5.2), 1.0);
        col = mix(col, INK, in_(abs(fract(row + 0.5) - 0.5) * 4.1 - 0.05, w) * fine * 0.8);
        // Its windows: long, two or three panes, deep in a dark frame.
        vec2 cell = vec2(floor(bay), floor(row));
        vec2 f = vec2((fract(bay) - 0.5) * bw, (fract(row) - 0.5) * 4.1);
        float pick = hash12(cell + vSeed * 91.0);
        float there = step(1.5, p.y) * step(p.y, vSize.y - 1.6) * step(0.2, pick) * (k == ${K.FRONT} ? 1.0 : step(0.55, pick));
        #define NAMED (vWorld.x > -6.7 && vWorld.x < 11.9 && vWorld.y > 33.6 && vWorld.y < 43.4 && vWorld.z > -735.0)
        if (NAMED) there = 0.0;
        float hole = max(abs(f.x) - bw * 0.36, abs(f.y) - 1.12);
        float pane = max(hole + 0.2, 0.07 - abs(fract(f.x / bw * 2.8 + 0.5) - 0.5) * bw / 2.8);
        float lit = step(0.56, fract(pick * 7.3)) * (1.0 - sun);
        vec3 glass = mix(${ink("#172c46")}, ${ink("#41606b")}, sun);
        glass = mix(glass, mix(${ink("#2a4a68")}, ${ink("#a9cdc8")}, sun), step(abs(fract((f.x - f.y * 0.6) / 3.4) - 0.5), 0.08));
        vec3 lamp = fract(pick * 13.1) > 0.62 ? ${ink("#ff5fae")} : fract(pick * 13.1) > 0.2 ? ${ink("#ffb545")} : ${ink("#7fe3e0")};
        lamp *= f.y > 0.55 ? 0.72 : 1.0;
        col = mix(col, INK, in_(hole, w) * there);
        col = mix(col, mix(glass, lamp, lit), in_(pane, w) * there);
        glow = in_(pane, w) * there * lit;
        // Yellow along its foot and up its corners, worn through.
        float low = min(p.y - 1.15, max(min(p.x, vSize.x - p.x) - 0.5, 0.0 * p.y));
        low = min(low, vSize.y - p.y - 0.4);
        float wear = torn(p * vec2(1.1, 1.7) + vSeed * 23.0);
        float rim = in_(low, w);
        col = mix(col, mix(yellow, old, step(0.6, wear)), rim);
        col = mix(col, dark, rim * step(0.71, wear));
        col = mix(col, INK, in_(abs(low) - 0.06, w) * fine);
        glow *= 1.0 - rim;
      }
      if (sun < 1.0) {
        // Two values by night: the street's side of it, and the rest.
        float key = k == ${K.UNDER} || k == ${K.TOP} ? 1.0 : step(0.5, vN.z) + step(0.5, abs(vN.x)) * 0.52;
        col = mix(col * mix(mix(0.5, 1.0, key), 1.0, glow), col, sun);
      }
    } else if (k == ${K.ORANGE}) {
      vec3 body = mix(${ink("#c9571b")}, ${ink("#e0813a")}, sun);
      vec3 under_ = mix(${ink("#7a3216")}, ${ink("#b5622f")}, sun);
      col = mix(body, under_, in_(p.y - vSize.y * (0.3 + 0.25 * vSeed) - (p.x - vSize.x * 0.5) * 0.9, w));
      col = mix(col, mix(${ink("#ef7d2c")}, ${ink("#f29a50")}, sun), in_(abs(p.y - vSize.y * 0.8 - (p.x - vSize.x * 0.5) * 0.9) - 0.7, w) * (1.0 - step(vSeed, 0.3)));
      float chip = torn(p * vec2(1.9, 0.8) + vSeed * 30.0);
      float near_ = min(min(p.x, vSize.x - p.x), min(p.y, vSize.y - p.y));
      col = mix(col, mix(${ink("#3a1a16")}, ${ink("#7b4a35")}, sun), step(0.66 + near_ * 0.07, chip));
      col = mix(col, INK, in_(min(abs(fract(p.y / 6.4 + vSeed) - 0.5) * 6.4 - 0.06, abs(fract(p.x / 8.2 + 0.3) - 0.5) * 8.2 - 0.05), w) * fine);
      if (vSeed > 0.9) col = mix(${ink("#4c1d12")}, ${ink("#7d4022")}, sun);
    } else if (k == ${K.LAMP}) {
      col = vSeed > 0.8 ? ${ink("#7dffb0")} : vSeed > 0.4 ? ${ink("#ff4fb4")} : ${ink("#ffd05a")};
      glow = 1.0;
    } else if (k == ${K.SIGN}) {
      // A warning triangle: red, a line inside its edge, and the mark.
      vec2 q = vec2(abs(p.x - 1.55), p.y);
      float e = min(q.y, dot(vec2(1.55, 0.0) - q, vec2(0.8712, 0.4910)));
      col = mix(${ink("#ff3b26")}, ${ink("#e8432e")}, sun);
      col = mix(col, INK, in_(abs(e - 0.3) - 0.055, w));
      float mark = max(q.x - 0.13 - 0.05 * (q.y - 0.95), abs(q.y - 1.35) - 0.42);
      mark = min(mark, max(q.x - 0.14, abs(q.y - 0.66) - 0.13));
      col = mix(col, INK, in_(mark, w));
      col = mix(col, INK, in_(e - 0.06, w));
      glow = 0.6 * (1.0 - sun);
    } else if (k == ${K.WASH}) {
      // The lamp's light on the wall: a cone cut in two flat steps, over
      // green tile to the height of a hand.
      vec2 q = vec2(abs(p.x - vSize.x * 0.5), p.y);
      float cone = max(q.x - 0.34 - (2.55 - p.y) * 0.42, p.y - 2.6);
      if (cone > 0.0) discard;
      vec3 tile = p.y < 1.25 ? ${ink("#1f7a68")} : ${ink("#7d6a4c")};
      col = mix(tile, tile * vec3(1.75, 1.4, 0.85), in_(cone + 0.32, w));
      col = mix(col, INK, max(in_(abs(p.y - 1.25) - 0.03, w), in_(abs(fract(p.x * 1.6) - 0.5) / 1.6 - 0.012, w) * step(p.y, 1.25) * fine));
      glow = 0.4 * (1.0 - sun);
    } else if (k == ${K.POOL}) {
      vec2 q = (p / vSize - 0.5) * 2.0;
      float d = length(q) + (torn(p * 1.7 + vSeed * 50.0) - 0.5) * 0.5;
      if (d > 0.82) discard;
      vec3 hue = vSeed > 0.8 ? ${ink("#1f9c63")} : ${ink("#c98322")};
      col = mix(hue * 0.45, hue, step(d, 0.55));
      glow = 0.5 * (1.0 - sun);
    } else if (k == ${K.NAME}) {
      vec4 t = texture2D(uName, p / vSize);
      float wear = torn(p * vec2(1.3, 1.9) + 4.0);
      if (t.a * step(wear, 0.8) < 0.5) discard;
      col = mix(${ink("#f2bb2a")}, ${ink("#e2a51c")}, sun);
      col = mix(col, INK, 1.0 - step(0.5, t.r));
    } else {
      col = INK;
    }
    if (sun > 0.0 && glow < 0.5) col = mix(col, sunKept(col, vWorld), sun);
    col = cityFog(col, vWorld, max(glow, 0.25));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Its name, as it is stencilled on: ink behind, paint before (red). */
function nameplate() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 506;
  const c = canvas.getContext("2d");
  c.textBaseline = "alphabetic";
  c.lineJoin = "round";
  const line = (text, x, y, px, wide) => {
    c.save();
    c.font = `700 ${px}px "Chakra Petch", Arial, sans-serif`;
    c.translate(x, y);
    c.scale(wide / c.measureText(text).width, 1);
    c.strokeStyle = "#000";
    c.lineWidth = 14;
    c.strokeText(text, 0, 0);
    c.fillStyle = "#fff";
    c.fillText(text, 0, 0);
    c.restore();
  };
  line("MEGABUILDING", 14, 122, 138, 996);
  line("H4", 172, 488, 440, 680);
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 8;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  return map;
}

/** The light down the well: a sheet for each step of it, seen from below. */
function lightModel() {
  const position = [];
  const step = [];
  const at = [];
  for (const [y, much] of STEPS) {
    const c = [[WELL.x[0], WELL.z[0]], [WELL.x[1], WELL.z[0]], [WELL.x[1], WELL.z[1]], [WELL.x[0], WELL.z[1]]];
    for (const n of [0, 1, 2, 0, 2, 3]) {
      position.push(c[n][0], y, c[n][1]);
      step.push(much);
      at.push(n === 1 || n === 2 ? 1 : -1, n > 1 ? 1 : -1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("aStep", new THREE.Float32BufferAttribute(step, 1));
  g.setAttribute("aAt", new THREE.Float32BufferAttribute(at, 2));
  return g;
}

export function createMegabuilding(scene, shared, { reflectLayer = 2 } = {}) {
  const name = nameplate();
  const built = new THREE.Mesh(megabuildingModel(), new THREE.ShaderMaterial({ uniforms: { ...shared, uName: { value: name } }, vertexShader: VERTEX, fragmentShader: FRAGMENT }));
  const light = new THREE.Mesh(lightModel(), new THREE.ShaderMaterial({
    uniforms: shared,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */ `
      attribute float aStep;
      attribute vec2 aAt;
      varying float vStep;
      varying vec2 vAt;
      void main() {
        vStep = aStep;
        vAt = aAt;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      varying float vStep;
      varying vec2 vAt;
      void main() {
        float day = min(uSun.x + uSun.y, 1.0);
        vec3 col = mix(mix(${ink("#8b4dff")}, ${ink("#7fe6f2")}, uSun.x), ${ink("#ff9a52")}, uSun.y);
        float a = vStep;
        if (vStep > 0.9) {
          // The top: all light, whitest in the middle, in hard steps.
          float d = max(abs(vAt.x + 0.08), abs(vAt.y - 0.05)) + 0.05 * vAt.x * vAt.y;
          col = mix(col, ${ink("#d9b8ff")}, step(d, 0.93));
          col = mix(col, mix(${ink("#f6ecff")}, ${ink("#ffffff")}, day), step(d, 0.76));
          col *= mix(1.5, 1.0, day);
        } else {
          a *= mix(1.0, 0.55, day);
        }
        gl_FragColor = vec4(col * a, a * 0.75);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  built.name = built.material.name = "megabuilding";
  light.name = light.material.name = "megabuilding_light";
  for (const mesh of [built, light]) {
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
  }
  light.frustumCulled = false;
  built.layers.enable(reflectLayer);
  return {
    built,
    light,
    update() {
      // (From the street there is nothing of the well's light to see.)
      const { x, y, z } = shared.uCam.value;
      light.visible = y < WELL.top && x > WELL.x[0] - 2 && x < WELL.x[1] + 2 && z < WELL.z[1] + 22 && z > WELL.z[0] - 2;
    },
    dispose() {
      for (const mesh of [built, light]) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      name.dispose();
    },
  };
}
