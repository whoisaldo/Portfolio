// src/world/kang-tao-guards.js: Kang Tao's own, before their tower: grey
// digital camouflage under heavy orange plate, a great round helmet with an
// orange brow, a smart rifle; and one with his head bare and a breather on,
// reading something off a slate.
//
// Built and painted as the crew is (crew-model.js, crew.js): each on their own
// spot at the origin, facing +z, the left hand at +x, in metres.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { pot } from "./cel-paint.js";
import { HEATED, heatTable } from "./body-heat.js";
import { STROKES } from "./heroes.js";
import { skull } from "./crew-model.js";
import { ball, box, head, limb, sheet } from "./heroes-model.js";
import { POSTS, TOWER, place } from "./kang-tao-places.js";
import { BODIES, arrived, standIn } from "./stand-in.js";

export const WHO = ["left", "right", "medic"];
const LIMBS = ["still", "torso", "head", "right", "left"];
const P = Object.fromEntries(WHO.flatMap((who, i) => LIMBS.map((l, j) => [`${who}_${l}`, i * 5 + j])));
const KINDS = ["CLOTH_CAMO", "PLATE_ORANGE", "CLOTH_BLACK", "SKIN_HEAD", "MASK", "VISOR", "RIFLE", "CLOTH_DOME", "SLATE"];
const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const COUNT = WHO.length * LIMBS.length;
const CHIN = 1.6;
const JOINTS = { torso: [0, 1.05, 0], head: [0, CHIN, 0], right: [-0.2, 1.46, 0], left: [0.2, 1.46, 0] };

function tube(m, k, p, path, n = 10) {
  const past = ([x, y, z, w, d = w], from) => {
    const way = [x - from[0], y - from[1], z - from[2]];
    const by = (0.5 * Math.min(w, d)) / Math.hypot(...way);
    return [x + way[0] * by, y + way[1] * by, z + way[2] * by, w * 0.62, d * 0.62];
  };
  limb(m, k, p, [past(path[0], path[1]), ...path, past(path.at(-1), path.at(-2))], n);
}
const mid = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function guard(m, who) {
  const [still, torso, top, right, left] = LIMBS.map((l) => P[`${who}_${l}`]);
  const medic = who === "medic";
  // Trousers full at the thigh, tucked into boots; a pad at each knee.
  for (const s of [1, -1]) {
    const [hx, kx, fx] = [s * 0.105, s * 0.155, s * 0.19];
    limb(m, K.CLOTH_CAMO, still, [[hx, 0.99, 0, 0.118], [kx * 0.95, 0.77, 0.015, 0.114], [kx, 0.6, 0.03, 0.1], [kx, 0.5, 0.02, 0.094], [fx, 0.38, -0.005, 0.1], [fx, 0.31, -0.01, 0.086]], 14);
    limb(m, K.CLOTH_BLACK, still, [[fx, 0.35, -0.012, 0.082], [fx, 0.2, -0.016, 0.07], [fx, 0.06, -0.014, 0.074]], 12);
    tube(m, K.CLOTH_BLACK, still, [[fx, 0.075, -0.07, 0.068, 0.068], [fx + s * 0.02, 0.085, 0.07, 0.074, 0.07], [fx + s * 0.04, 0.055, 0.19, 0.06, 0.046]]);
    tube(m, K.CLOTH_BLACK, still, [[kx, 0.64, 0.095, 0.062, 0.03], [kx + s * 0.004, 0.55, 0.108, 0.072, 0.036], [kx + s * 0.01, 0.45, 0.085, 0.052, 0.028]], 8);
  }
  // The great plate over the right thigh, belt to knee, and a short one left.
  tube(m, K.PLATE_ORANGE, still, [[-0.155, 1.02, 0.075, 0.105, 0.06], [-0.175, 0.86, 0.1, 0.135, 0.058], [-0.18, 0.72, 0.105, 0.12, 0.046], [-0.18, 0.66, 0.1, 0.085, 0.034]], 12);
  tube(m, K.PLATE_ORANGE, still, [[0.155, 1.01, 0.08, 0.09, 0.055], [0.17, 0.88, 0.1, 0.1, 0.05]], 12);
  limb(m, K.CLOTH_BLACK, still, [[0, 0.95, 0, 0.19, 0.142], [0, 1.03, 0, 0.196, 0.15]], 18);
  // The jacket, a black carrier over it, orange on the breast and the ribs.
  limb(m, K.CLOTH_CAMO, torso, [[0, 0.98, 0, 0.18, 0.135], [0, 1.15, 0, 0.184, 0.138], [0, 1.34, 0, 0.21, 0.144], [0, 1.47, -0.005, 0.205, 0.122], [0, 1.53, -0.008, 0.12, 0.09]], 20);
  limb(m, K.CLOTH_BLACK, torso, [[0, 1.1, 0.006, 0.194, 0.156], [0, 1.24, 0.01, 0.2, 0.17], [0, 1.4, 0.008, 0.196, 0.166], [0, 1.47, 0.0, 0.16, 0.13]], 18);
  if (!medic) for (const s of [1, -1]) {
    tube(m, K.PLATE_ORANGE, torso, [[s * 0.088, 1.435, 0.135, 0.07, 0.036], [s * 0.092, 1.35, 0.162, 0.082, 0.034], [s * 0.088, 1.29, 0.162, 0.066, 0.026]], 10);
    tube(m, K.PLATE_ORANGE, torso, [[s * 0.176, 1.27, 0.07, 0.034, 0.07], [s * 0.182, 1.16, 0.065, 0.034, 0.07]], 8);
  } else {
    for (const s of [1, -1]) tube(m, K.PLATE_ORANGE, torso, [[s * 0.115, 1.5, 0.02, 0.03, 0.012], [s * 0.12, 1.42, 0.14, 0.03, 0.01], [s * 0.115, 1.24, 0.175, 0.03, 0.01]], 6);
    box(m, K.PLATE_ORANGE, torso, [-0.075, 1.13, 0.15], [0.06, 1.23, 0.215]);
  }
  for (const x of [-0.11, 0.01, 0.12]) box(m, K.CLOTH_BLACK, torso, [x - 0.05, 1.05, 0.12], [x + 0.045, 1.17, 0.195 - Math.abs(x) * 0.2]);
  // A pack on his back.
  tube(m, K.CLOTH_BLACK, torso, [[0, 1.44, -0.16, 0.15, 0.07], [0, 1.25, -0.185, 0.16, 0.085], [0, 1.1, -0.17, 0.15, 0.07]], 12);
  limb(m, K.CLOTH_BLACK, torso, [[0, 1.5, 0, 0.1, 0.1], [0, 1.6, 0.004, 0.086, 0.088]], 14);

  const way = medic
    ? { right: [[-0.3, 1.2, 0.04], [-0.13, 1.2, 0.27]], left: [[0.3, 1.2, 0.04], [0.12, 1.16, 0.26]] }
    : { right: [[-0.33, 1.18, 0.03], [-0.13, 1.14, 0.27]], left: [[0.35, 1.2, 0.05], [0.17, 1.08, 0.33]] };
  for (const [s, p, [e, w]] of [[-1, right, way.right], [1, left, way.left]]) {
    const a = [s * 0.235, 1.43, 0];
    ball(m, K.CLOTH_CAMO, p, [s * 0.225, 1.445, 0], [0.088, 0.082, 0.09], 12);
    tube(m, K.PLATE_ORANGE, p, [[s * 0.268, 1.49, 0, 0.05, 0.085], [s * 0.312, 1.42, 0.002, 0.052, 0.09], [s * 0.32, 1.33, 0.006, 0.038, 0.07]], 10);
    tube(m, K.CLOTH_CAMO, p, [[...a, 0.082], [...mid(a, e, 0.55), 0.078], [...mid(a, e, 0.93), 0.066], [...mid(e, w, 0.14), 0.068], [...mid(e, w, 0.6), 0.06], [...mid(e, w, 0.88), 0.048]], 12);
    // Orange from the elbow down the forearm.
    tube(m, K.PLATE_ORANGE, p, [[...mid(a, e, 0.9).map((v, i) => v + (i === 0 ? s * 0.02 : i === 2 ? -0.012 : 0)), 0.062, 0.062], [...mid(e, w, 0.3).map((v, i) => v + (i === 0 ? s * 0.022 : 0)), 0.06, 0.056], [...mid(e, w, 0.66).map((v, i) => v + (i === 0 ? s * 0.014 : 0)), 0.046, 0.046]], 10);
    tube(m, K.CLOTH_BLACK, p, [[...mid(e, w, 0.9), 0.042, 0.05], [...mid(e, w, 1.08), 0.044, 0.052], [...mid(e, w, 1.24), 0.03, 0.044]], 8);
  }
  if (medic) {
    const slate = [[-0.13, 1.17, 0.27], [0.13, 1.17, 0.27], [0.13, 1.33, 0.36], [-0.13, 1.33, 0.36]];
    m.flat([...slate].reverse(), K.SLATE, torso);
    m.flat(slate.map(([a, b, c]) => [a, b - 0.012, c + 0.012]), K.CLOTH_BLACK, torso);
  } else {
    // The rifle, held low across him: a slab of a body, orange down its flank.
    const line = (t, up = 0) => [-0.24 + t * 0.62, 1.2 - t * 0.24 + up, 0.27 + t * 0.12];
    const bar = (a, b, up, r, deep, k) => limb(m, k, torso, [[...line(a, up), r, deep], [...line(b, up), r, deep]], 8);
    bar(-0.12, 0.2, -0.01, 0.05, 0.024, K.RIFLE);
    bar(0.16, 0.74, 0, 0.058, 0.032, K.RIFLE);
    bar(0.24, 0.6, 0.012, 0.022, 0.036, K.PLATE_ORANGE);
    bar(0.72, 1.12, 0.01, 0.018, 0.018, K.RIFLE);
    bar(0.3, 0.58, 0.078, 0.024, 0.02, K.RIFLE);
    limb(m, K.RIFLE, torso, [[...line(0.42, -0.04), 0.03, 0.022], [...line(0.36, -0.2), 0.034, 0.022]], 8);
  }
  const [y, z] = [CHIN, 0.03];
  if (medic) {
    head(m, K.SKIN_HEAD, top, [0, y, z], skull(0.079, 0.093, 0.98), [0.062, 0.075, 0.12, 0.02, 0.0112], 24, 2);
    for (const s of [1, -1]) ball(m, K.SKIN_HEAD, top, [s * 0.08, y + 0.092, z - 0.012], [0.011, 0.025, 0.017], 6);
    ball(m, K.SKIN_HEAD, top, [0, y + 0.128, z - 0.014], [0.0825, 0.092, 0.099], 16, 0.42, 1);
    // The breather, a can at each cheek, and dark glasses.
    tube(m, K.MASK, top, [[-0.076, y + 0.05, z + 0.03, 0.02, 0.034], [-0.036, y + 0.045, z + 0.09, 0.03, 0.042], [0, y + 0.042, z + 0.108, 0.034, 0.046], [0.036, y + 0.045, z + 0.09, 0.03, 0.042], [0.076, y + 0.05, z + 0.03, 0.02, 0.034]], 10);
    for (const s of [1, -1]) ball(m, K.PLATE_ORANGE, top, [s * 0.05, y + 0.03, z + 0.105], [0.022, 0.022, 0.018], 8);
    tube(m, K.MASK, top, [[-0.08, y + 0.108, z + 0.03, 0.01, 0.017], [-0.04, y + 0.106, z + 0.086, 0.01, 0.018], [0, y + 0.107, z + 0.094, 0.008, 0.012], [0.04, y + 0.106, z + 0.086, 0.01, 0.018], [0.08, y + 0.108, z + 0.03, 0.01, 0.017]], 8);
  } else {
    // The helmet: a great dome, its brow a block of orange out over the visor,
    // a cup at each ear, the jaw shut in black.
    limb(m, K.CLOTH_BLACK, top, [[0, y - 0.015, z + 0.02, 0.055, 0.07], [0, y + 0.03, z + 0.02, 0.085, 0.108], [0, y + 0.09, z + 0.008, 0.1, 0.122]], 16);
    ball(m, K.CLOTH_DOME, top, [0, y + 0.13, z - 0.018], [0.135, 0.158, 0.162], 20, 0.42, 1);
    tube(m, K.VISOR, top, [[-0.108, y + 0.1, z + 0.045, 0.016, 0.03], [-0.062, y + 0.096, z + 0.112, 0.018, 0.034], [0, y + 0.094, z + 0.134, 0.018, 0.036], [0.062, y + 0.096, z + 0.112, 0.018, 0.034], [0.108, y + 0.1, z + 0.045, 0.016, 0.03]], 8);
    tube(m, K.PLATE_ORANGE, top, [[-0.13, y + 0.165, z + 0.03, 0.026, 0.045], [-0.08, y + 0.168, z + 0.12, 0.034, 0.042], [0, y + 0.17, z + 0.152, 0.036, 0.044], [0.08, y + 0.168, z + 0.12, 0.034, 0.042], [0.13, y + 0.165, z + 0.03, 0.026, 0.045]], 10);
    for (const s of [1, -1]) {
      ball(m, K.PLATE_ORANGE, top, [s * 0.132, y + 0.1, z - 0.02], [0.03, 0.058, 0.05], 10);
      ball(m, K.CLOTH_BLACK, top, [s * 0.155, y + 0.1, z - 0.02], [0.014, 0.034, 0.03], 8);
    }
    tube(m, K.CLOTH_BLACK, top, [[0.15, y + 0.12, z - 0.05, 0.006], [0.155, y + 0.3, z - 0.07, 0.004]], 5);
  }
}

const PAINT = {
  CLOTH_CAMO: ["#6d7888", "#343c50"], CLOTH_DOME: ["#7d8898", "#3d465c"], PLATE_ORANGE: ["#f57a26", "#a1400f"], CLOTH_BLACK: ["#2b2d3a", "#11121b"], SKIN_HEAD: ["#d9ab86", "#7c566c"],
  MASK: ["#23242e", "#0e0f16"], VISOR: ["#141824", "#07090f"], RIFLE: ["#3c4252", "#171a26"], SLATE: ["#ffb060", "#ffb060"],
};
const vec = (c) => `vec3(${c.map((v) => v.toFixed(5)).join(", ")})`;
const ink = (hex) => vec(pot(hex));
const INK = ink("#0b0d1c");

const PLACE = /* glsl */ `
  attribute float aKind;
  attribute float aPart;
  uniform mat4 uParts[${COUNT}];
`;
const VERTEX = /* glsl */ `
  ${PLACE}
  varying float vKind;
  varying vec3 vBody;
  varying vec3 vWorld;
  varying vec3 vN;
  flat varying int vPart;
  void main() {
    vPart = int(aPart + 0.5);
    vKind = aKind;
    vBody = position;
    vec4 w = uParts[vPart] * vec4(position, 1.0);
    vWorld = w.xyz;
    vN = mat3(uParts[vPart]) * normal;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const FRAGMENT = /* glsl */ `
  ${COMMON}
  varying float vKind;
  varying vec3 vBody;
  varying vec3 vWorld;
  varying vec3 vN;
  flat varying int vPart;
  ${heatTable(KINDS)}
  const vec3 LIT[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][0])).join(", ")});
  const vec3 SHADE[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][1])).join(", ")});
  ${STROKES}
  void main() {
    int k = int(floor(vKind + 0.5));
    vec3 n = normalize(vN);
    float sun = sunOut(vWorld);
    float lit = in_(0.05 - dot(n, sun > 0.5 ? uSunTo : normalize(vec3(-0.62, 0.5, -0.6))));
    vec3 shade = SHADE[k];
    vec3 light = LIT[k];
    if (k == ${K.CLOTH_CAMO} || k == ${K.CLOTH_DOME}) {
      // Digital: squares of it, three greys, in runs along.
      vec2 q = vec2(vBody.x + vBody.z * 0.8, vBody.y) / 0.026;
      vec2 c = floor(q);
      float a = hash12(floor(c / vec2(3.0, 2.0)) + float(vPart)) * 0.62 + hash12(c + 7.0) * 0.38;
      float fine = 1.0 - smoothstep(0.25, 0.6, fwidth(q.x) + fwidth(q.y));
      vec3 lo = k == ${K.CLOTH_DOME} ? ${ink("#4a5364")} : ${ink("#434b5c")};
      light = mix(light, lo, step(0.57, a) * mix(0.4, 1.0, fine));
      light = mix(light, ${ink("#a9b2ba")}, step(a, 0.26) * fine);
      shade = mix(shade, ${ink("#20263a")}, step(0.57, a) * mix(0.4, 1.0, fine));
      shade = mix(shade, ${ink("#4c566c")}, step(a, 0.26) * fine);
    }
    if (sun > 0.0) {
      float dusk = duskOf();
      shade = mix(shade, light * mix(vec3(0.52, 0.46, 0.6), vec3(0.56, 0.4, 0.42), dusk), sun);
      light = mix(light, light * mix(vec3(1.12, 1.08, 0.98), vec3(1.22, 0.86, 0.6), dusk), sun);
    }
    vec3 col = mix(shade, light, lit);
    float line_ = 1.0;
    if (k == ${K.PLATE_ORANGE} && vPart % 5 == 0 && vBody.x < 0.0) {
      // Three black strips down the great plate.
      float s = max(abs(abs(vBody.x + 0.175) - 0.05) - 0.012, abs(vBody.y - 0.85) - 0.11);
      s = min(s, max(abs(vBody.x + 0.175) - 0.012, abs(vBody.y - 0.85) - 0.11));
      col = mix(col, ${INK}, in_(s));
      line_ = min(line_, abs(vBody.y - 1.0) - 0.0025);
    } else if (k == ${K.PLATE_ORANGE} && vPart % 5 == 1) line_ = min(line_, abs(abs(vBody.x) - 0.088) - 0.0022);
    else if (k == ${K.PLATE_ORANGE} && vPart % 5 == 2) line_ = min(line_, abs(abs(vBody.x) - 0.046) - 0.0022);
    else if (k == ${K.VISOR}) {
      col = mix(col, ${ink("#ff9a4a")}, in_(abs(vBody.y - ${(CHIN + 0.104).toFixed(3)}) - 0.004));
      col = mix(col, ${ink("#5c7fa8")}, in_(abs(vBody.x + vBody.y * 0.6 - ${(CHIN * 0.6 + 0.02).toFixed(3)}) - 0.012) * 0.7);
    } else if (k == ${K.SLATE}) col = mix(col, ${ink("#a1400f")}, step(0.5, fract(vBody.y * 46.0)) * step(abs(vBody.x + 0.02), 0.08));
    col = mix(col, ${INK}, in_(line_));
    float glow = k == ${K.SLATE} ? 1.0 : 0.3;
    if (sun < 0.5 && glow < 0.65) {
      // The door's light behind them, warm along an edge.
      vec3 v = normalize(uCam - vWorld);
      float d = 0.5 + dot(n, v) - max(dot(n, normalize(vec3(${(TOWER[0] - 1).toFixed(1)}, 3.4, ${TOWER[2].toFixed(1)}) - vWorld)), 0.0);
      col = mix(col, ${ink("#ffd9a8")}, in_(d) * (1.0 - smoothstep(0.16, 0.3, fwidth(d))));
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

function* model() {
  const m = sheet();
  for (const who of WHO) {
    guard(m, who);
    yield;
  }
  return m.done();
}

export const ROUND = 22;
/** How each part of each is turned at a moment; `looks`, how far round to
 *  whoever is near. */
export function guardsAt(clock, looks = {}) {
  const t = ((clock % ROUND) + ROUND) % ROUND;
  const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
  return {
    left: { torso: [0.01 * w(5, 0.6), 0.05 * w(2), 0], head: [0.02, 0.45 * w(2, 0.1) + (looks.left ?? 0), 0] },
    right: { torso: [0.01 * w(5, 0.1), 0.05 * w(2, 0.4), 0], head: [0.02, 0.45 * w(2, 0.62) + (looks.right ?? 0), 0] },
    medic: { torso: [0.03 + 0.01 * w(4), 0.03 * w(2), 0], head: [0.28 + 0.05 * w(5) - 0.24 * Math.min(1, Math.abs(looks.medic ?? 0) * 3), 0.05 * w(3) + (looks.medic ?? 0), 0.03] },
  };
}

export function createGuards(scene, shared, { reduced = false } = {}) {
  const parts = Array.from({ length: COUNT }, () => new THREE.Matrix4());
  const uniforms = { ...shared, uParts: { value: parts }, uScreen: { value: new THREE.Vector2(1440, 900) } };
  const drawn = new THREE.Mesh(standIn(BODIES), new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT }));
  const line = new THREE.Mesh(drawn.geometry, new THREE.ShaderMaterial({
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
  drawn.name = drawn.material.name = "kang_tao_guards";
  line.name = line.material.name = "kang_tao_guards_line";
  line.onBeforeRender = (renderer) => renderer.getDrawingBufferSize(uniforms.uScreen.value);
  for (const mesh of [drawn, line]) {
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    scene.add(mesh);
  }
  const stands = WHO.map((n) => {
    const [u, w, turned] = POSTS[n];
    return { at: place(u, TOWER[1], w), yaw: -Math.PI / 2 - turned };
  });
  const spots = stands.map(({ at, yaw }) => new THREE.Matrix4().makeRotationY(yaw).setPosition(...at));
  const turn = new THREE.Matrix4();
  const euler = new THREE.Euler(0, 0, 0, "YXZ");
  const looks = {};
  let before = null;
  const pose = (clock) => {
    // They look round at whoever comes near.
    const dt = before === null ? 1 : Math.min(Math.max(clock - before, 0), 0.1);
    before = clock;
    const turns = guardsAt(clock, looks);
    WHO.forEach((n, i) => {
      const { at, yaw } = stands[i];
      const [dx, dz] = [shared.uCam.value.x - at[0], shared.uCam.value.z - at[2]];
      const way = ((((Math.atan2(dx, dz) - yaw) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const want = Math.hypot(dx, dz) < 12 && Math.abs(way) < 1.7 ? Math.max(-0.95, Math.min(0.95, way)) : 0;
      looks[n] = (looks[n] ?? 0) + (want - (looks[n] ?? 0)) * (1 - Math.exp(-dt * 3));
      parts[i * 5].copy(spots[i]);
      LIMBS.slice(1).forEach((limb_, j) => {
        const [x, y, z] = JOINTS[limb_];
        const m = parts[i * 5 + 1 + j].makeTranslation(x, y, z);
        m.multiply(turn.makeRotationFromEuler(euler.set(...(turns[n][limb_] ?? [0, 0, 0]))));
        m.multiply(turn.makeTranslation(-x, -y, -z)).premultiply(parts[i * 5 + (limb_ === "torso" ? 0 : 1)]);
      });
    });
  };
  pose(0);
  const making = model();
  let made = false;
  return {
    meshes: [drawn, line],
    make() {
      if (made) return true;
      const step = making.next();
      if (step.done) arrived(step.value, drawn, line);
      made = Boolean(step.done);
      return made;
    },
    update(seen = true) {
      drawn.visible = line.visible = made && seen;
      if (!made || !seen || reduced) return;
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
