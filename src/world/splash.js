// src/world/splash.js: what a heavy shower brings to the drawn city besides
// more rain (rain.js): where it lands, what drips, and the mist between the
// buildings. Two draws, and none while it does not pour.
//
//   splashes   on whatever lies highest at a spot (cover.js knows): a crown
//              of three strokes and a flat ring, each opened in three
//              drawings, thickest near the lens. A thin row of white ticks
//              jumps along the upper edges of the S4, of the cars near it,
//              and of the awnings and the deck; and off the lower edges of
//              those hang long strokes of falling water.
//   mist       broad flat sheets across the streets from thirty metres on, in
//              two values with hard edges, sliding slowly sideways. Each
//              stands still in the city, so the camera goes through them.
//
// All of it is drawn twelve times a second. Where the edges are is read off
// free roam's map of the ground (roam/nav.js knows the headroom over every
// quarter of a metre), a tile at a time round the lens.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { VNOISE } from "./ground.js";
import { LINES } from "./car-lines.js";
import { COVER, STROKE, STROKE_EDGE, coverUniforms, pots, setCover } from "./rain.js";

const CROWNS = 1200;
const RINGS = 620;
// The cars near the lens that have ticks, and how many each.
const CARS = 10;
const TICKS = 44;
// The map is read in tiles this wide, this far round the lens.
const TILE = 16;
const REACH = 48;
const EDGES = 5000;
const CELL = 0.25;
const WALK = 32; // nav-build.js: the floors a walker stands on

/**
 * The edges of what hangs over the ground in a square of the map: `nav` is
 * free roam's (roam/nav.js), (x0, z0) its corner. Each is a place a quarter
 * of a metre long with a roof on one side and the sky on the other:
 * { x, z, floor, under (the roof's lower side), ox, oz (the way out) }.
 */
export function edgesIn(nav, x0, z0, size = TILE) {
  const n = Math.round(size / CELL);
  const w = n + 2;
  const floor = new Float32Array(w * w);
  const room = new Float32Array(w * w);
  for (let k = 0; k < w; k++) for (let i = 0; i < w; i++) {
    const h = nav.floor(x0 + (i - 0.5) * CELL, z0 + (k - 0.5) * CELL, 0, WALK, 1.2);
    floor[k * w + i] = h;
    room[k * w + i] = h === h ? nav.room : NaN;
  }
  const found = [];
  for (let k = 1; k <= n; k++) for (let i = 1; i <= n; i++) {
    const at = k * w + i;
    if (!(room[at] < 9)) continue;
    let ox = 0;
    let oz = 0;
    if (room[at + 1] === Infinity) ox++;
    if (room[at - 1] === Infinity) ox--;
    if (room[at + w] === Infinity) oz++;
    if (room[at - w] === Infinity) oz--;
    const l = Math.hypot(ox, oz);
    if (l) found.push({ x: x0 + (i - 0.5) * CELL, z: z0 + (k - 0.5) * CELL, floor: floor[at], under: floor[at] + room[at], ox: ox / l, oz: oz / l });
  }
  return found;
}

/** The places along a car's upper edges, in its own metres: `h` its height,
 *  `hw` and `hl` half its width and its length. */
export function carEdges(h, hw, hl, count = TICKS) {
  const runs = h > 1.9
    ? [[0.88, 1, -0.9, 0.6], [0.9, 0.5, 0.72, 0.96]]
    : [[0.79, 0.985, -0.36, 0.02], [0.9, 0.61, 0.32, 0.84], [0.88, 0.635, -0.95, -0.78]];
  const long = runs.reduce((sum, r) => sum + r[3] - r[2], 0);
  const out = [];
  for (let i = 0; i < count; i++) {
    let along = (((i >> 1) + 0.5) / (count >> 1)) * long;
    const run = runs.find((r) => (along -= r[3] - r[2]) <= 0) ?? runs.at(-1);
    out.push([(i & 1 ? 1 : -1) * run[0] * hw, run[1] * h, (run[3] + along) * hl]);
  }
  return out;
}

const SPLASH_VERT = /* glsl */ `
  ${COMMON}
  ${COVER}
  ${STROKE}
  // Where it is (or its dice), what it is, which way is out of an edge, how
  // low its water falls, and a number of its own.
  attribute vec4 aAt;
  attribute vec4 aWay;
  uniform mat4 uS4;
  uniform float uS4On;
  varying float vA;
  varying float vRing;
  void main() {
    float kind = aAt.w;
    float own = aWay.w;
    float drawing = floor(uTime * 12.0);
    vA = 0.0;
    vRing = 0.0;
    vAt = vec2(0.0);
    vHalf = vec2(0.5);
    gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
    // Fewer of all of it while the shower builds and dies.
    if (own > uRain * 1.02) return;
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);

    if (kind < 1.5) {
      // A crown (its strokes: aWay.x -1, 0 and 1) or a ring, on a spot of
      // its own each time: three drawings, and three of nothing.
      float n = drawing + floor(own * 577.0);
      float turn = floor(n / 6.0);
      float f = n - turn * 6.0;
      if (f > 2.5) return;
      vec2 dice = vec2(hash12(vec2(turn, own * 913.0)), hash12(vec2(own * 517.0, turn + 3.0)));
      float box = fract(own * 37.0) < 0.42 ? 15.0 : 46.0;
      // (Most of the box lies ahead of the lens.)
      vec2 ahead = -vec2(viewMatrix[0][2], viewMatrix[2][2]);
      vec2 middle = uCam.xz + ahead / max(length(ahead), 0.3) * box * 0.42;
      vec2 at = mod(dice * box * 7.0 - middle + box * 0.5, box) - box * 0.5 + middle;
      float y = roofAt(at);
      if (y < -2.0 || y > uCam.y + 5.0) return;
      vec3 p = vec3(at.x, y + 0.015, at.y);
      float far = distance(p, uCam);
      if (far < 1.4 || far > (kind < 0.5 ? 36.0 : 24.0)) return;
      float big = 0.55 + 0.95 * fract(own * 71.0) * fract(own * 71.0);
      vA = far < 9.0 ? 0.82 : far < 19.0 ? 0.4 : 0.15;
      if (kind < 0.5) {
        // (Out from its middle, up, and off the ground; each stroke its own
        // height, and all of them a little to one side.)
        vec3 a = f < 0.5 ? vec3(0.0, 0.0, 0.05) : f < 1.5 ? vec3(0.018, 0.01, 0.12) : vec3(0.07, 0.085, 0.125);
        float skew = (fract(own * 97.0) - 0.5) * 0.05;
        float lean = (f < 0.5 ? 0.02 : f < 1.5 ? 0.075 : 0.1) + skew * aWay.x;
        float tall = 0.55 + 0.75 * fract(own * 211.0 + aWay.x * 0.37);
        stroke(p + (right * aWay.x * a.x + vec3(0.0, a.y * tall, 0.0)) * big, p + (right * aWay.x * lean + vec3(0.0, a.z * tall, 0.0)) * big, far < 9.0 ? 2.6 : far < 19.0 ? 1.8 : 1.2);
        return;
      }
      float r = (f < 0.5 ? 0.035 : f < 1.5 ? 0.08 : 0.125) * big;
      vRing = r;
      vAt = position.xy * 2.0 * (r + 0.05);
      vA *= f < 1.5 ? 0.8 : 0.5;
      gl_Position = projectionMatrix * viewMatrix * vec4(p + vec3(vAt.x, 0.0, vAt.y), 1.0);
      return;
    }

    // The ticks: each there in half of the drawings, each time another.
    float h = hash12(vec2(drawing, own * 731.0));
    float g = fract(h * 57.0 + own);
    if (kind < 4.5) {
      if (h > 0.55) return;
      vec3 p = aAt.xyz;
      vec3 out_ = vec3(0.0);
      float tall = 0.014 + 0.045 * g * g;
      if (kind < 2.5) {
        if (uS4On < 0.5) return;
        p += (vec3(fract(g * 7.0), 0.6 * fract(g * 31.0), fract(g * 19.0)) - vec3(0.5, 0.2, 0.5)) * 0.06;
        p = (uS4 * vec4(p, 1.0)).xyz;
      } else if (kind > 3.5) {
        // (An edge's top is the cover's, just inside of it, if that is the
        // same roof; else a hand over its lower side.)
        out_ = vec3(aWay.x, 0.0, aWay.y);
        float top = roofAt(p.xz - out_.xz * 0.3);
        if (top > p.y - 0.4 && top < p.y + 2.6) p.y = top;
        else p.y += 0.1;
        p += vec3(-out_.z, 0.0, out_.x) * (g - 0.5) * 0.25 + out_ * 0.14;
        tall *= 2.6;
      }
      float far = distance(p, uCam);
      if (far > 55.0 || (kind < 3.5 && roofAt(p.xz) > p.y + 0.35)) return;
      // (Never less than a few pixels high, or a far row is not there.)
      tall = max(tall, far * 0.0022 * (0.8 + g));
      vA = far < 14.0 ? 0.88 : far < 30.0 ? 0.55 : 0.3;
      vec3 tip = (right * (fract(g * 13.0) - 0.5) * 1.1 + vec3(0.0, 1.0, 0.0) + out_ * 0.5) * tall;
      if (!stroke(p + tip * 0.15, p + tip, far < 14.0 ? 1.7 : 1.3)) vA = 0.0;
      return;
    }

    // The drips: long strokes falling from an edge, each faster as it goes.
    vec3 p = aAt.xyz + vec3(aWay.x, 0.0, aWay.y) * 0.16;
    float drop = p.y - aWay.z;
    float t = fract(drawing / 12.0 * (0.95 + 0.5 * fract(own * 91.0)) + own * 17.0);
    float top = p.y - drop * t * (0.55 + 0.6 * t) + 0.1;
    float bottom = max(top - (0.35 + 0.9 * t) * (0.6 + 0.5 * fract(own * 53.0)), aWay.z);
    top = min(top, p.y);
    float far = distance(p, uCam);
    if (top - bottom < 0.05 || far > 50.0) return;
    vA = far < 14.0 ? 0.7 : far < 30.0 ? 0.45 : 0.22;
    if (!stroke(vec3(p.x, bottom, p.z), vec3(p.x, top, p.z), far < 14.0 ? 2.2 : 1.4)) vA = 0.0;
  }
`;
const SPLASH_FRAG = /* glsl */ `
  ${STROKE_EDGE}
  varying float vA;
  varying float vRing;
  void main() {
    float a;
    if (vRing > 0.0) {
      // (A line a pixel and a half wide, whichever way the ground tilts.)
      float r = length(vAt);
      a = clamp(1.1 - abs(r - vRing) / max(fwidth(r), 1e-4), 0.0, 1.0);
    } else a = strokeEdge();
    if (a * vA < 0.01) discard;
    gl_FragColor = vec4(${pots("#e4f3f4")}, a * vA);
  }
`;

// The sheets of mist: eight across each of the plan's two ways, every forty
// metres, and only those the lens looks through.
const SHEETS = 8;
const MIST_VERT = /* glsl */ `
  ${COMMON}
  varying vec2 vOn;
  varying float vSeed;
  varying float vA;
  void main() {
    int n = gl_InstanceID % ${SHEETS};
    bool acrossX = gl_InstanceID < ${SHEETS};
    vec3 look = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
    float eye = acrossX ? uCam.z : uCam.x;
    float side = acrossX ? uCam.x : uCam.z;
    float ahead = acrossX ? look.z : look.x;
    float cell = floor(eye / 40.0) + float(n) - ${SHEETS / 2 - 1}.0;
    float at = (cell + 0.5 + 0.5 * (hash12(vec2(cell, acrossX ? 5.0 : 9.0)) - 0.5)) * 40.0;
    float far = (at - eye) * sign(ahead);
    vSeed = hash12(vec2(cell, acrossX ? 2.0 : 3.0));
    // From thirty metres, thinning as the lens comes to it, and none edge on.
    vA = smoothstep(26.0, 40.0, far) * mix(1.0, 0.6, smoothstep(80.0, 110.0, far)) * (1.0 - smoothstep(130.0, 155.0, far)) * smoothstep(0.5, 0.75, abs(ahead) / max(length(look.xz), 0.2)) * uRain;
    vOn = vec2(side + position.x * 260.0, -0.5 + (position.y + 0.5) * 34.0);
    vec3 p = acrossX ? vec3(vOn.x, vOn.y, at) : vec3(at, vOn.y, vOn.x);
    gl_Position = vA > 0.0 ? projectionMatrix * viewMatrix * vec4(p, 1.0) : vec4(0.0, 0.0, 2.0, 1.0);
  }
`;
const MIST_FRAG = /* glsl */ `
  ${COMMON}
  ${VNOISE}
  varying vec2 vOn;
  varying float vSeed;
  varying float vA;
  void main() {
    // Torn along the rain's lean, thick low down and gone by thirty metres.
    float slide = floor(uTime * 12.0) / 12.0 * (vSeed > 0.5 ? 1.3 : -1.0);
    vec2 q = vec2(vOn.x + slide + vOn.y * 0.35, vOn.y) + vSeed * 311.0;
    float n = vnoise(q * vec2(0.055, 0.1)) * 0.7 + vnoise(q * vec2(0.15, 0.27) + 7.0) * 0.3;
    float d = n - mix(0.37, 0.76, smoothstep(3.0, 33.0, vOn.y)) - 0.3 * (1.0 - smoothstep(0.0, 3.0, vOn.y));
    float soft = max(fwidth(d), 1e-4);
    float sheet = clamp(0.5 + d / soft, 0.0, 1.0);
    if (sheet <= 0.0) discard;
    float paler = clamp(0.5 + (d - 0.14) / soft, 0.0, 1.0);
    gl_FragColor = vec4(mix(${pots("#2b6470")}, ${pots("#3f818c")}, paler), sheet * mix(0.44, 0.7, paler) * vA);
  }
`;

export function createSplash(scene, shared, cover) {
  const card = new THREE.PlaneGeometry(1, 1);
  const cards = () => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = card.index;
    g.setAttribute("position", card.attributes.position);
    return g;
  };
  const own = (i) => {
    const v = Math.sin((i + 1) * 12.9898) * 43758.5453;
    return v - Math.floor(v);
  };

  // What never changes comes first: the crowns, the rings and the S4's own
  // ticks. Then the cars', and the edges round the lens.
  const s4 = [0, 1, 3].flatMap((l) => LINES[l].slice(1).flatMap((b, i) => {
    const a = LINES[l][i];
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.03));
    return Array.from({ length: n }, (_, k) => a.map((v, j) => v + (b[j] - v) * ((k + 0.5) / n))).flatMap(([x, y, z]) => [[x, y, z], [-x, y, z]]);
  }));
  const carsFrom = CROWNS + RINGS + s4.length;
  const edgesFrom = carsFrom + CARS * TICKS;
  const total = edgesFrom + EDGES;
  const at = new THREE.InstancedBufferAttribute(new Float32Array(total * 4), 4);
  const way = new THREE.InstancedBufferAttribute(new Float32Array(total * 4), 4);
  at.setUsage(THREE.DynamicDrawUsage);
  way.setUsage(THREE.DynamicDrawUsage);
  // (A crown's three strokes have one number between them.)
  for (let i = 0; i < CROWNS; i++) { at.setXYZW(i, 0, 0, 0, 0); way.setXYZW(i, (i % 3) - 1, 0, 0, own(Math.floor(i / 3))); }
  for (let i = 0; i < RINGS; i++) { at.setXYZW(CROWNS + i, 0, 0, 0, 1); way.setXYZW(CROWNS + i, 0, 0, 0, own(i)); }
  s4.forEach((p, i) => { at.setXYZW(CROWNS + RINGS + i, ...p, 2); way.setXYZW(CROWNS + RINGS + i, 0, 0, 0, own(i + 7000)); });
  const geometry = cards();
  geometry.setAttribute("aAt", at);
  geometry.setAttribute("aWay", way);
  geometry.instanceCount = edgesFrom;
  const material = new THREE.ShaderMaterial({
    name: "splash",
    uniforms: { ...shared, ...coverUniforms(), uViewHeight: { value: 900 }, uS4: { value: new THREE.Matrix4() }, uS4On: { value: 0 } },
    vertexShader: SPLASH_VERT,
    fragmentShader: SPLASH_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  setCover(material.uniforms, cover);
  const splash = new THREE.Mesh(geometry, material);
  splash.name = "splash";
  splash.renderOrder = 7;

  const sheets = cards();
  sheets.instanceCount = SHEETS * 2;
  const mist = new THREE.Mesh(sheets, new THREE.ShaderMaterial({
    name: "mist",
    uniforms: shared,
    vertexShader: MIST_VERT,
    fragmentShader: MIST_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  mist.name = "mist";
  mist.renderOrder = 5;
  for (const m of [splash, mist]) {
    m.frustumCulled = false;
    m.visible = false;
    scene.add(m);
  }

  // ---- the edges round the lens ----
  const tiles = new Map();
  let nav = null;
  let cars = [];
  let here = "";
  let edges = 0;
  // (load) Drawn with the city's two warm-up frames, dry and so empty, or
  // the first shower's first frame made both programs ready: 50 ms.
  let unseen = 2;
  const put = (i, p, kind, w) => {
    at.setXYZW(i, ...p, kind);
    way.setXYZW(i, ...w);
  };
  const readEdges = ({ x, z }) => {
    const cx = Math.floor(x / TILE);
    const cz = Math.floor(z / TILE);
    const r = REACH / TILE;
    // One new tile a frame, the nearest first.
    let next = null;
    let best = Infinity;
    for (let i = cx - r; i <= cx + r; i++) for (let k = cz - r; k <= cz + r; k++) {
      const d = (i - cx) ** 2 + (k - cz) ** 2;
      if (d < best && !tiles.has(`${i},${k}`)) { best = d; next = [i, k]; }
    }
    if (next) tiles.set(next.join(), edgesIn(nav, next[0] * TILE, next[1] * TILE));
    const now = `${cx},${cz},${tiles.size}`;
    if (now === here) return;
    here = now;
    edges = 0;
    // (Nearest tiles first, so what does not fit is the furthest.)
    const near = [];
    for (let i = cx - r; i <= cx + r; i++) for (let k = cz - r; k <= cz + r; k++) near.push([(i - cx) ** 2 + (k - cz) ** 2, tiles.get(`${i},${k}`) ?? []]);
    near.sort((a, b) => a[0] - b[0]);
    for (const [, found] of near) for (let i = 0; i < found.length; i++) {
      const e = found[i];
      const p = [e.x, e.under, e.z];
      const n = e.x * 3.7 + e.z * 7.3;
      if (edges < EDGES) put(edgesFrom + edges++, p, 4, [e.ox, e.oz, e.floor, own(n)]);
      for (const more of [0.5, 0.7]) if (edges < EDGES) put(edgesFrom + edges++, p, 5, [e.ox, e.oz, e.floor, own(n + more)]);
    }
    for (const a of [at, way]) { a.addUpdateRange(edgesFrom * 4, edges * 4); a.needsUpdate = true; }
  };
  const boxes = new WeakMap();
  const readCars = () => {
    let n = 0;
    for (const m of cars) {
      if (n === CARS) break;
      const h = m.slot.lamps?.box?.max.y ?? 0;
      // (Not a bike, a leaf or a lid.)
      if (m.hw < 0.6 || h < 1) continue;
      let spots = boxes.get(m);
      if (!spots) boxes.set(m, (spots = carEdges(h, m.hw, m.hl)));
      for (let i = 0; i < TICKS; i++) {
        const [x, y, z] = spots[i];
        put(carsFrom + n * TICKS + i, [m.x + m.fz * x + m.fx * z, m.y + y, m.z - m.fx * x + m.fz * z], 3, [0, 0, 0, own(n * TICKS + i)]);
      }
      n++;
    }
    for (let i = carsFrom + n * TICKS; i < edgesFrom; i++) at.setXYZW(i, 0, -500, 0, 3);
    for (const a of [at, way]) { a.addUpdateRange(carsFrom * 4, CARS * TICKS * 4); a.needsUpdate = true; }
  };

  return {
    /** Free roam's map and the cars near the player, for the edges. A map
     *  with more of the city in it is read again. */
    around(map, near) {
      if (map !== nav) tiles.clear();
      nav = map;
      cars = near;
    },
    forget() {
      tiles.clear();
      here = "";
    },
    /** Once a frame: `on` while it pours, `car` the S4 (or null). */
    update(camera, on, car) {
      splash.visible = mist.visible = on || unseen > 0;
      if (unseen) unseen--;
      if (!on) return;
      material.uniforms.uS4On.value = car?.visible ? 1 : 0;
      if (car) material.uniforms.uS4.value.copy(car.matrixWorld);
      readCars();
      if (nav) readEdges(camera.position);
      geometry.instanceCount = edgesFrom + edges;
    },
    setViewHeight(h) {
      material.uniforms.uViewHeight.value = h;
    },
    dispose() {
      for (const m of [splash, mist]) {
        scene.remove(m);
        m.geometry.dispose();
        m.material.dispose();
      }
      card.dispose();
    },
  };
}
