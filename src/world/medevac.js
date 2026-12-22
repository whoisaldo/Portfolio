// src/world/medevac.js: Kestrel Medevac, the city's own air ambulance.
//
// A slim plum spindle with a marigold back and a glass nose, slung between
// two wide ring fans, on long skids, with a tall split tail. Its mark is a
// wing over a pulse. It rides on the warm wash of the two rings.
//
// Metres, x along it (the nose at +4.3), y up from the middle of the door, z
// across. One mesh for the craft and one for its wash, two programs, and one
// small picture for the lettering.
//
// It keeps the train's time (ncart.js): on every other crossing it comes
// down the avenue, turns side on in front of the train, drifts along it the
// same way, then climbs over the girder and leaves up the canyon. On the
// round between it answers a call on Corpo Plaza.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { TRAIN_ROUND, trainClock } from "./ncart.js";

const SCALE = 1.12;

// What a face is painted as (aKind), and its two pots: in the light, and
// turned from it (linear colour).
const PAINT = {
  PLUM: [[0.16, 0.03, 0.14], [0.03, 0.007, 0.04]],
  MARIGOLD: [[0.86, 0.4, 0.02], [0.24, 0.075, 0.012]],
  BONE: [[0.78, 0.7, 0.56], [0.13, 0.1, 0.13]],
  NIGHT: [[0.012, 0.01, 0.024], [0.004, 0.0035, 0.01]],
  STEEL: [[0.2, 0.19, 0.24], [0.05, 0.046, 0.07]],
  GLASS: [[0.07, 0.17, 0.2], [0.025, 0.06, 0.08]],
  GLINT: [[0.42, 0.62, 0.6], [0.2, 0.32, 0.33]],
  LAMP: [[1.5, 0.16, 0.2], [1.5, 0.16, 0.2]],
  PALE: [[1.25, 1.1, 0.85], [1.25, 1.1, 0.85]],
  HOT: [[2.2, 0.8, 0.45], [2.2, 0.8, 0.45]],
  DECAL: [[0.16, 0.03, 0.14], [0.1, 0.02, 0.09]],
};
const KINDS = Object.keys(PAINT);
const K = Object.fromEntries(KINDS.map((name, i) => [name, i]));
const NONE = 99; // an edge with no line on it

/** Faces with their own ink: every triangle is a face's middle and one of
 *  its edges, and carries how far it is from that edge in metres. */
function sheet() {
  const position = [];
  const normal = [];
  const kind = [];
  const at = [];
  const ink = [];
  const n = new THREE.Vector3();
  return {
    /** Corners counter-clockwise seen from outside. `lines`: true, false,
     *  or one flag an edge (edge i runs from corner i to the next). */
    face(points, k, lines = true, uv = null) {
      const c = [0, 0, 0];
      n.set(0, 0, 0);
      points.forEach((p, i) => {
        const q = points[(i + 1) % points.length];
        n.x += (p[1] - q[1]) * (p[2] + q[2]);
        n.y += (p[2] - q[2]) * (p[0] + q[0]);
        n.z += (p[0] - q[0]) * (p[1] + q[1]);
        for (let j = 0; j < 3; j++) c[j] += p[j] / points.length;
      });
      n.normalize();
      const mid = uv ? uv.reduce((s, u) => [s[0] + u[0] / uv.length, s[1] + u[1] / uv.length], [0, 0]) : [c[0], c[1]];
      points.forEach((p, i) => {
        const q = points[(i + 1) % points.length];
        const edge = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
        if (edge < 1e-5) return;
        const drawn = Array.isArray(lines) ? lines[i] : lines;
        const u = [(q[0] - p[0]) / edge, (q[1] - p[1]) / edge, (q[2] - p[2]) / edge];
        const w = [c[0] - p[0], c[1] - p[1], c[2] - p[2]];
        const along = u[0] * w[0] + u[1] * w[1] + u[2] * w[2];
        const off = Math.sqrt(Math.max(w[0] ** 2 + w[1] ** 2 + w[2] ** 2 - along ** 2, 0));
        [[p, 0, uv?.[i]], [q, 0, uv?.[(i + 1) % points.length]], [c, off, mid]].forEach(([v, d, t]) => {
          position.push(...v);
          normal.push(n.x, n.y, n.z);
          kind.push(k);
          at.push(...(t ?? [v[0], v[1]]));
          ink.push(drawn ? d : NONE);
        });
      });
    },
    done() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
      g.setAttribute("aKind", new THREE.Float32BufferAttribute(kind, 1));
      g.setAttribute("aAt", new THREE.Float32BufferAttribute(at, 2));
      g.setAttribute("aInk", new THREE.Float32BufferAttribute(ink, 1));
      g.computeBoundingSphere();
      return g;
    },
  };
}

/** A shell drawn as ribs: each rib is its x and its half section from the
 *  crown down, [y, z] pairs. `skin(i, j)` says what the strip between ribs
 *  i and i + 1, under point j, is painted, or null for a hole. */
function shell(m, ribs, skin) {
  for (const s of [1, -1]) {
    for (let i = 0; i + 1 < ribs.length; i++) {
      const [xa, ...a] = ribs[i];
      const [xb, ...b] = ribs[i + 1];
      for (let j = 0; j + 1 < a.length; j++) {
        const painted = skin(i, j);
        if (!painted) continue;
        const [k, lines] = painted;
        const c = [[xa, a[j + 1][0], a[j + 1][1] * s], [xb, b[j + 1][0], b[j + 1][1] * s], [xb, b[j][0], b[j][1] * s], [xa, a[j][0], a[j][1] * s]];
        const l = lines ?? [false, false, false, false];
        // Edges in the order below, front, above, behind.
        if (s > 0) m.face(c, k, l);
        else m.face([c[1], c[0], c[3], c[2]], k, [l[0], l[3], l[2], l[1]]);
      }
    }
  }
}

// The hull's ribs: crown, shoulder, waist, tuck, keel.
const HULL = [
  [-3.7, [0.46, 0], [0.4, 0.16], [0.24, 0.24], [0.06, 0.16], [0, 0]],
  [-2.4, [0.8, 0], [0.66, 0.48], [0.2, 0.7], [-0.35, 0.48], [-0.5, 0]],
  [-0.9, [1.05, 0], [0.85, 0.7], [0.2, 1.0], [-0.65, 0.7], [-0.85, 0]],
  [1.5, [1.1, 0], [0.9, 0.74], [0.2, 1.04], [-0.7, 0.74], [-0.9, 0]],
  [2.6, [0.96, 0], [0.76, 0.66], [0.14, 0.92], [-0.6, 0.62], [-0.76, 0]],
  [3.7, [0.5, 0], [0.38, 0.4], [0.02, 0.58], [-0.36, 0.38], [-0.46, 0]],
  [4.3, [0.02, 0], [0, 0.08], [-0.06, 0.12], [-0.12, 0.08], [-0.14, 0]],
];
const RING = { x: -1.75, y: 0.78, z: 2.36, out: 1.08, in: 0.9, tall: 0.34 };

/** A face turned to look along `way`, whichever way round it was given. */
function facing(m, pts, [wx, wy, wz], k, lines = true) {
  let [x, y, z] = [0, 0, 0];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    x += (p[1] - q[1]) * (p[2] + q[2]);
    y += (p[2] - q[2]) * (p[0] + q[0]);
    z += (p[0] - q[0]) * (p[1] + q[1]);
  });
  m.face(x * wx + y * wy + z * wz < 0 ? [...pts].reverse() : pts, k, lines);
}

/** Both sides of a flat thing: `pts` are [x, y], `z` a number or a function
 *  of them. */
function plate(m, pts, z, k, lines = true) {
  const at = typeof z === "function" ? z : () => z;
  for (const s of [1, -1]) {
    const c = pts.map(([x, y]) => [x, y, at(x, y) * s]);
    if (s > 0) m.face(c, k, lines);
    else m.face(c.reverse(), k, lines);
  }
}

function boxAt(m, x0, y0, z0, x1, y1, z1, k, lines = true) {
  const f = (...c) => m.face(c, k, lines);
  f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
  f([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
  f([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
  f([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
  f([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
  f([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
}

// Where each picture sits on the lettering's sheet, [u0, v0, u1, v1].
const NAME = [0, 0.5, 1, 1];
const MARK = [0.125, 0, 0.375, 0.5];

/** A picture laid on a face: `o` its lower left corner, `r` and `u` its
 *  whole width and height as vectors. */
function decal(m, o, r, u, [u0, v0, u1, v1]) {
  const p = (a, b) => o.map((c, i) => c + r[i] * a + u[i] * b);
  m.face([p(0, 0), p(1, 0), p(1, 1), p(0, 1)], K.DECAL, false, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
}

export const NOZZLES = [
  [RING.x, RING.y - 0.3, RING.z],
  [RING.x, RING.y - 0.3, -RING.z],
];

function craftModel() {
  const m = sheet();
  const N = false;
  // Marigold over the back, plum down the flank, dark below; the nose from
  // the fourth rib on is one bubble of glass.
  shell(m, HULL, (i, j) => {
    const nose = i >= 4;
    const seam = i === 4;
    if (j === 0) return [nose ? K.GLASS : K.MARIGOLD, [N, N, N, seam]];
    if (j === 1) return [nose ? K.GLASS : K.PLUM, [nose, N, !nose, seam]];
    if (j === 2) return [K.PLUM, [true, N, nose, seam]];
    return [K.NIGHT, [N, N, N, N]];
  });
  plate(m, [[2.75, 0.3], [3.35, 0.24], [3.2, 0.44], [2.8, 0.58]], (x, y) => 1.03 - 0.36 * (x - 2.4) - 0.36 * (y - 0.14), K.GLINT, N);

  // The sliding door, bone, with the name and the mark; a lamp strip on it.
  plate(m, [[-1.05, -0.5], [1.55, -0.5], [1.75, -0.3], [1.75, 0.42], [1.6, 0.56], [-1.05, 0.56]], 1.09, K.BONE);
  for (const s of [1, -1]) {
    facing(m, [[-1.05, 0.56, 1.09 * s], [1.6, 0.56, 1.09 * s], [1.6, 0.6, 0.85 * s], [-1.05, 0.6, 0.85 * s]], [0, 1, 0], K.BONE, N);
    facing(m, [[-1.05, -0.5, 1.09 * s], [1.55, -0.5, 1.09 * s], [1.55, -0.62, 0.7 * s], [-1.05, -0.62, 0.7 * s]], [0, -1, 0], K.NIGHT, N);
    facing(m, [[-1.05, -0.5, 1.09 * s], [-1.05, 0.56, 1.09 * s], [-1.05, 0.6, 0.6 * s], [-1.05, -0.6, 0.6 * s]], [-1, 0, 0], K.PLUM, N);
    facing(m, [[1.75, -0.3, 1.09 * s], [1.75, 0.42, 1.09 * s], [1.75, 0.5, 0.6 * s], [1.75, -0.5, 0.6 * s]], [1, 0, 0], K.PLUM, N);
  }
  plate(m, [[-0.95, -0.42], [1.5, -0.42], [1.5, -0.35], [-0.95, -0.35]], 1.1, K.MARIGOLD, N);
  decal(m, [-0.92, -0.2, 1.105], [1.66, 0, 0], [0, 0.42, 0], NAME);
  decal(m, [0.92, -0.24, 1.105], [0.66, 0, 0], [0, 0.66, 0], MARK);
  decal(m, [0.74, -0.2, -1.105], [-1.66, 0, 0], [0, 0.42, 0], NAME);
  decal(m, [1.58, -0.24, -1.105], [-0.66, 0, 0], [0, 0.66, 0], MARK);

  // The two rings: a deep hoop each, five blades in it, a hub, and the pair
  // of struts that carry it off the shoulder.
  const n = 22;
  for (const s of [1, -1]) {
    const [cx, cz, y0, y1] = [RING.x, RING.z * s, RING.y - RING.tall / 2, RING.y + RING.tall / 2];
    const at = (u, r, y) => [cx + Math.cos(u) * r, y, cz + Math.sin(u) * r];
    for (let i = 0; i < n; i++) {
      const [u, v] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
      const mid = (u + v) / 2;
      const way = [Math.cos(mid), 0, Math.sin(mid)];
      const { out, in: inn } = RING;
      facing(m, [at(u, out, y0), at(v, out, y0), at(v, out, y1), at(u, out, y1)], way, i % 11 < 2 ? K.MARIGOLD : K.PLUM, [true, N, true, N]);
      facing(m, [at(u, inn, y0), at(v, inn, y0), at(v, inn, y1), at(u, inn, y1)], way.map((c) => -c), K.NIGHT, N);
      facing(m, [at(u, out, y1), at(v, out, y1), at(v, inn, y1), at(u, inn, y1)], [0, 1, 0], K.BONE, [N, N, true, N]);
      facing(m, [at(u, out, y0), at(v, out, y0), at(v, inn, y0), at(u, inn, y0)], [0, -1, 0], K.HOT, N);
    }
    for (let i = 0; i < 5; i++) {
      const u = (i / 5) * Math.PI * 2 + 0.3;
      const c = [at(u - 0.5, 0.14, RING.y), at(u - 0.12, 0.88, RING.y + 0.03), at(u + 0.12, 0.88, RING.y - 0.03), at(u + 0.5, 0.14, RING.y)];
      facing(m, c, [0, 1, 0], K.STEEL);
      facing(m, c, [0, -1, 0], K.STEEL);
    }
    boxAt(m, cx - 0.14, RING.y - 0.1, cz - 0.14, cx + 0.14, RING.y + 0.14, cz + 0.14, K.BONE);
    for (const x of [RING.x - 0.5, RING.x + 0.45]) boxAt(m, x, 0.68, s > 0 ? 0.6 : -1.5, x + 0.16, 0.82, s > 0 ? 1.5 : -0.6, K.STEEL);
  }

  // The tail: two tall fins leaning out, a red lamp at each tip.
  for (const s of [1, -1]) {
    const fin = [[-2.5, 0.6, 0.3 * s], [-3.6, 0.36, 0.14 * s], [-4.35, 1.72, 0.92 * s], [-3.85, 1.76, 0.94 * s]];
    const off = fin.map(([x, y, z]) => [x, y + 0.02, z + 0.07 * s]);
    facing(m, off, [0, 0, s], K.PLUM);
    facing(m, fin, [0, 0, -s], K.MARIGOLD);
    fin.forEach((_, i) => {
      const j = (i + 1) % 4;
      const way = [[0, -1, 0], [-1, 0, 0], [0, 1, 0], [1, 0, 0]][i];
      facing(m, [fin[i], fin[j], off[j], off[i]], way, i === 2 ? K.LAMP : K.BONE, N);
    });
  }

  // Long skids on raked legs, and two lamps under the chin.
  for (const s of [1, -1]) {
    const z = 0.98 * s;
    boxAt(m, -2.1, -2.06, z - 0.07, 2.5, -1.94, z + 0.07, K.BONE);
    plate(m, [[2.5, -2.06], [2.95, -1.78], [2.88, -1.7], [2.5, -1.94]], 0.98, K.BONE);
    for (const x of [-1.2, 1.4]) {
      const leg = [[x, -1.96, z], [x + 0.14, -1.96, z], [x + 0.14, -0.6, 0.55 * s], [x, -0.6, 0.55 * s]];
      facing(m, leg, [0, 0, s], K.STEEL);
      facing(m, leg, [0, 0, -s], K.STEEL);
      const side = leg.map(([a, b, c]) => [a, b, c - 0.1 * s]);
      facing(m, [leg[0], leg[3], side[3], side[0]], [-1, 0, 0], K.STEEL);
      facing(m, [leg[1], leg[2], side[2], side[1]], [1, 0, 0], K.STEEL);
    }
    boxAt(m, 2.7, -0.86, s > 0 ? 0.16 : -0.36, 3.05, -0.66, s > 0 ? 0.36 : -0.16, K.PALE);
  }
  // Under the belly, for whoever it passes over: a bone plate, the mark on
  // it; and the same mark on its back.
  boxAt(m, -1.4, -1.0, -0.62, 1.4, -0.86, 0.62, K.BONE);
  decal(m, [-0.6, -1.01, -0.6], [1.2, 0, 0], [0, 0, 1.2], MARK);
  boxAt(m, -0.7, 1.02, -0.5, 0.7, 1.14, 0.5, K.BONE);
  decal(m, [-0.48, 1.15, 0.48], [0.96, 0, 0], [0, 0, -0.96], MARK);
  boxAt(m, -1.35, 1.0, -0.12, -1.05, 1.2, 0.12, K.LAMP);
  return m.done();
}

const CRAFT_VERTEX = /* glsl */ `
  attribute float aKind;
  attribute vec2 aAt;
  attribute float aInk;
  varying float vKind;
  varying vec2 vAt;
  varying float vInk;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  void main() {
    vKind = aKind;
    vAt = aAt;
    vInk = aInk;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const vec = (c) => `vec3(${c.map((x) => x.toFixed(4)).join(", ")})`;

const CRAFT_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform sampler2D uSheet;
  varying float vKind;
  varying vec2 vAt;
  varying float vInk;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  const vec3 LIT[${KINDS.length}] = vec3[](${KINDS.map((k) => vec(PAINT[k][0])).join(", ")});
  const vec3 SHADE[${KINDS.length}] = vec3[](${KINDS.map((k) => vec(PAINT[k][1])).join(", ")});
  void main() {
    int k = int(floor(vKind + 0.5));
    vec3 n = normalize(vNormalW);
    // Two pots a part, as the train is painted: in the light unless it is
    // turned down from it.
    float lit = step(-0.34, n.y);
    vec3 col = mix(SHADE[k], LIT[k], lit);
    bool lamp = k >= ${K.LAMP} && k <= ${K.HOT};
    if (k == ${K.DECAL}) {
      if (texture2D(uSheet, vAt).a < 0.36) discard;
    }
    if (!lamp) {
      // The street lays a little of its hue over what faces it.
      vec3 spill = spillAt(vWorld);
      float street = dot(spill, vec3(0.2126, 0.7152, 0.0722));
      vec3 hue = spill / max(max(spill.r, max(spill.g, spill.b)), 1e-3);
      col *= mix(vec3(1.0), 0.55 + 0.75 * hue, min(street * 0.5, 0.35) * lit);
      // Its ink: a line of its own width near, a pixel far, gone with
      // distance before it can crowd the paint out.
      float px = fwidth(vInk);
      float w = max(0.016, px * 0.75);
      float line = (1.0 - smoothstep(w - px * 0.5, w + px * 0.5, vInk)) * (1.0 - smoothstep(0.05, 0.16, px));
      col = mix(col, vec3(0.0022, 0.0022, 0.005), line);
    } else if (k == ${K.LAMP}) {
      // The amber lamps turn over, a slow beat, never a flash.
      col *= 0.62 + 0.38 * step(0.5, fract(uTime * 0.9));
    }
    col = cityFog(col, vWorld, lamp ? 1.0 : 0.3);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// The wash. Each is a card turned round its own axis to face the lens, one
// under each ring, drawn on twos: ragged ribbons of coral falling off it
// into violet, a loose thread or two.
function jetModel() {
  const position = [];
  const root = [];
  const index = [];
  NOZZLES.forEach((p, i) => {
    for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
      position.push(a, b, i);
      root.push(...p);
    }
    const o = i * 4;
    index.push(o, o + 1, o + 2, o, o + 2, o + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("aRoot", new THREE.Float32BufferAttribute(root, 3));
  g.setIndex(index);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -2, 0), 9);
  return g;
}

const JET_VERTEX = /* glsl */ `
  attribute vec3 aRoot;
  uniform vec3 uTrail;
  uniform float uPush;
  uniform vec3 uEye;
  varying vec2 vP;
  varying float vSeed;
  varying vec3 vWorld;
  void main() {
    vP = position.xy;
    vSeed = position.z;
    vec3 root = (modelMatrix * vec4(aRoot, 1.0)).xyz;
    vec3 axis = normalize(uTrail);
    vec3 side = normalize(cross(axis, uEye - root));
    float reach = mix(0.6, 1.9, min(uPush * 3.0, 1.0)) + 1.7 * uPush;
    // The heart stands a little over the nozzle's mouth.
    vec3 w = root + axis * (position.y * (reach + 0.5) - 0.5) + side * position.x * 1.5;
    vWorld = w;
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }
`;

const JET_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform float uPush;
  varying vec2 vP;
  varying float vSeed;
  varying vec3 vWorld;
  void main() {
    float beat = floor(uTime * 12.0);
    float seed = vSeed * 7.13 + beat * 1.37;
    float y = vP.y;
    float x = vP.x;
    // Torn into tongues: each has its own place, lean and length this beat.
    float body = 0.0;
    float pale = 0.0;
    for (int i = 0; i < 5; i++) {
      float f = float(i);
      vec2 h = vec2(hash12(vec2(f, seed)), hash12(vec2(f + 9.0, seed)));
      float lean = (h.x - 0.5) * 0.7;
      float long_ = mix(0.5, 1.0, h.y);
      float mid = (f - 2.0) * 0.13 + lean * y + 0.05 * (hash12(vec2(floor(y * 9.0), seed + f)) - 0.5);
      float wide = mix(0.17, 0.0, smoothstep(0.08, long_, y)) * (0.8 + 0.4 * hash12(vec2(floor(y * 7.0) + f, seed)));
      float d = abs(x - mid) - wide;
      float e = fwidth(d) + 1e-4;
      float in_ = 1.0 - smoothstep(-e, e, d);
      in_ *= step(0.1, y);
      body = max(body, in_);
      pale = max(pale, in_ * step(d, -wide * 0.55) * step(y, long_ * 0.6));
    }
    // The heart, a hard burst with a tight halo.
    vec2 q = vec2(x * 0.85, (y - 0.14) * mix(2.2, 4.1, uPush));
    float a = atan(q.y, q.x);
    float burst = 0.24 + 0.07 * hash12(vec2(floor(a * 3.2), seed));
    float r = length(q);
    float heart = 1.0 - smoothstep(burst - 0.02, burst + 0.02, r);
    float halo = pow(clamp(1.0 - r / 0.8, 0.0, 1.0), 2.0) * 0.4;
    vec3 col = mix(vec3(0.42, 0.08, 0.85), vec3(1.5, 0.36, 0.3), 1.0 - smoothstep(0.35, 0.36, y)) * body * mix(0.85, 0.5, step(0.62, y));
    col = mix(col, vec3(2.0, 1.2, 0.75), pale);
    col = mix(col, vec3(2.4, 1.9, 1.5), heart) + vec3(0.8, 0.2, 0.18) * halo;
    float cover = max(max(body * mix(0.8, 0.45, step(0.62, y)), pale), heart);
    if (cover + halo < 0.004) discard;
    float far = 1.0 - exp(-pow(distance(uCam, vWorld) * uFogDensity, 2.0));
    gl_FragColor = vec4(col * (1.0 - far * 0.6), cover * 0.75);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** The lettering: the name across the top half, the mark in the lower left. */
function lettering() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const c = canvas.getContext("2d");
  c.fillStyle = "#fff";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "italic 800 190px Arial, Helvetica, 'Liberation Sans', sans-serif";
  c.save();
  c.translate(512, 92);
  c.scale(960 / c.measureText("KESTREL").width, 0.86);
  c.fillText("KESTREL", 0, 0);
  c.restore();
  c.font = "600 74px Arial, Helvetica, 'Liberation Sans', sans-serif";
  c.save();
  c.translate(512, 216);
  c.scale(940 / c.measureText("M E D E V A C").width, 1);
  c.fillText("M E D E V A C", 0, 0);
  c.restore();
  // The mark: a wing of three feathers swept up, over one beat of a pulse.
  c.translate(256, 384);
  const shape = (pts) => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  };
  for (const [y, l] of [[-104, 1], [-62, 0.8], [-20, 0.58]]) {
    shape([[-96, y + 54], [-96 + 196 * l, y], [-96 + 150 * l, y + 34], [-84, y + 80]]);
    c.closePath();
    c.fill();
  }
  c.strokeStyle = "#fff";
  c.lineWidth = 18;
  c.lineJoin = "miter";
  shape([[-112, 88], [-34, 88], [-8, 46], [24, 116], [48, 88], [112, 88]]);
  c.stroke();
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// The ways it goes: second, x, y, z, the way it faces (0 along +x, a quarter
// turn to the north), nose up, how hard the jets push. The first is beside
// the train from 14 to 23.
const PASS = [
  [0, 3, 66, 84, 1.57, -0.05, 0.4],
  [5, 3.5, 36, 14, 1.57, -0.09, 0.4],
  [9, 0, 23, -36, 1.4, -0.03, 0.75],
  [12, -5.5, 19, -60, 0.6, 0.03, 0.8],
  [14.5, -6.5, 18.2, -68, 0.06, -0.05, 0.55],
  [19, 0, 18.4, -69.2, 0, -0.09, 0.45],
  [23, 5.5, 19.6, -69.2, 0, -0.03, 0.75],
  [26, 8, 25.5, -70.5, 0.1, 0.07, 1],
  [29, 8.6, 33, -80, 0.6, 0.06, 1],
  [33, 5, 43, -112, 1.4, 0, 0.8],
  [40, 0, 66, -205, 1.57, -0.07, 0.6],
  [50, 0, 118, -400, 1.57, -0.09, 0.5],
];
// The second is a call: in along the plaza's street, down onto the paving
// in front of Corpo Plaza, on its skids with the fans still, and away east.
const STAND = [84, 2.5, -194.5];
const CALL = [
  [0, -34, 62, -172, 0, -0.05, 0.4],
  [6, 30, 34, -179, 0, -0.06, 0.4],
  [10, 62, 20, -184, -0.05, 0.05, 0.8],
  [14, 80, 10.5, -192.5, 0, 0.04, 0.9],
  [17, 83.7, 3.7, -194.5, 0, 0.01, 0.7],
  [19, ...STAND, 0, 0, 0.12],
  [20, ...STAND, 0, 0, 0],
  [39, ...STAND, 0, 0, 0],
  [40.5, ...STAND, 0, 0, 0.6],
  [44, 84, 9, -194, 0, 0.03, 1],
  [48, 90, 22, -189, 0.08, 0.05, 1],
  [53, 124, 42, -181, 0, -0.02, 0.7],
  [62, 260, 78, -179, 0, -0.07, 0.5],
];
// Set so the train's own pass over the avenue falls in the middle of it.
const AFTER = 6;

/** Where it is at `clock`, or null while it is out of the city. */
export function medevacAt(clock, out = {}) {
  const round = (trainClock(clock) + AFTER) / TRAIN_ROUND;
  const t = (round - Math.floor(round)) * TRAIN_ROUND;
  const WAY = Math.floor(round) % 2 ? CALL : PASS;
  if (t >= WAY.at(-1)[0]) return null;
  let i = 0;
  while (i < WAY.length - 2 && WAY[i + 1][0] <= t) i++;
  const [a, b] = [WAY[i], WAY[i + 1]];
  const h = b[0] - a[0];
  const u = (t - a[0]) / h;
  // Through every mark without stopping: a cubic whose slope at a mark is
  // the way from the one before to the one after.
  const slope = (j, c) => {
    const p = WAY[Math.max(j - 1, 0)];
    const q = WAY[Math.min(j + 1, WAY.length - 1)];
    return (q[c] - p[c]) / (q[0] - p[0]);
  };
  const [h0, h1, h2, h3] = [2 * u ** 3 - 3 * u * u + 1, u ** 3 - 2 * u * u + u, -2 * u ** 3 + 3 * u * u, u ** 3 - u * u];
  const at = (c) => h0 * a[c] + h1 * h * slope(i, c) + h2 * b[c] + h3 * h * slope(i + 1, c);
  out.t = t;
  out.x = at(1);
  // Never lower than its feet: the curve into a stop swings a little past it.
  out.y = Math.max(at(2), STAND[1]);
  out.z = at(3);
  out.yaw = at(4);
  out.pitch = at(5);
  out.push = Math.min(1, Math.max(0, at(6)));
  // It leans into a turn.
  const turn = ((6 * u * u - 6 * u) / h) * (a[4] - b[4]) + (3 * u * u - 4 * u + 1) * slope(i, 4) + (3 * u * u - 2 * u) * slope(i + 1, 4);
  out.roll = Math.max(-0.22, Math.min(0.22, -turn * 0.5));
  return out;
}

export function createMedevac(scene, shared, { reduced = false, reflectLayer = 2 } = {}) {
  const sheetMap = lettering();
  const craft = new THREE.Mesh(
    craftModel(),
    new THREE.ShaderMaterial({ uniforms: { ...shared, uSheet: { value: sheetMap } }, vertexShader: CRAFT_VERTEX, fragmentShader: CRAFT_FRAGMENT }),
  );
  craft.name = "medevac_craft";
  craft.material.name = "medevac";
  craft.rotation.order = "YZX";
  craft.scale.setScalar(SCALE);
  craft.layers.enable(reflectLayer);
  const trail = new THREE.Vector3(0, -1, 0);
  const jets = new THREE.Mesh(
    jetModel(),
    new THREE.ShaderMaterial({
      uniforms: { ...shared, uTrail: { value: trail }, uPush: { value: 0.5 }, uEye: shared.uCam },
      vertexShader: JET_VERTEX,
      fragmentShader: JET_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    }),
  );
  jets.name = "medevac_jets";
  jets.material.name = "medevac_jets";
  craft.add(jets);
  scene.add(craft);
  const place = {};
  return {
    craft,
    jets,
    update() {
      const clock = shared.uTime.value;
      // For a reader who asked for no motion it hangs beside the train.
      const at = reduced ? medevacAt(-trainClock(0) - AFTER + 19, place) : medevacAt(clock, place);
      craft.visible = Boolean(at);
      if (!at) return;
      const bob = reduced ? 0 : Math.min(1, at.push * 2);
      jets.visible = at.push > 0.02;
      craft.position.set(at.x, at.y + 0.12 * bob * Math.sin(clock * 1.7), at.z);
      craft.rotation.set(at.roll + 0.012 * bob * Math.sin(clock * 1.1), at.yaw, at.pitch + 0.01 * bob * Math.sin(clock * 1.35));
      // The jets fall away behind it, further back the harder it goes.
      trail.set(-0.34 - 0.25 * at.push, -1, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, at.yaw).normalize();
      jets.material.uniforms.uPush.value = at.push;
    },
    dispose() {
      scene.remove(craft);
      for (const mesh of [craft, jets]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      sheetMap.dispose();
    },
  };
}
