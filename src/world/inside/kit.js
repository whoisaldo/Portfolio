// src/world/inside/kit.js: what every room is built and painted with.
//
// A room is one mesh. Its maker (`build`) lays flat faces, boxes, tubes and
// balls, each of a KIND; its paint (`roomPaint`) gives a kind two colours, in
// the lamp's light and out of it, and a few lines of GLSL say what else is
// drawn on it. The light is the show's: one lamp that is on or off a face with
// a hard edge between, and neon that only catches what looks at it. A line of
// ink goes round whatever was laid with a line.
//
// Metres; y up; a face's corners go counter-clockwise from where it is seen.
import * as THREE from "three";
import { COMMON } from "../glsl.js";
import { pot } from "../cel-paint.js";

const NONE = 40; // as far from an edge as makes no line

export function build([ox, oy, oz] = [0, 0, 0]) {
  const [position, normal, kind, uv, ink] = [[], [], [], [], []];
  const push = (p, n, k, t, d) => {
    position.push(p[0] + ox, p[1] + oy, p[2] + oz);
    normal.push(...n);
    kind.push(k);
    uv.push(...t);
    ink.push(d);
  };
  const normalOf = (pts) => {
    const n = [0, 0, 0];
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      n[0] += (p[1] - q[1]) * (p[2] + q[2]);
      n[1] += (p[2] - q[2]) * (p[0] + q[0]);
      n[2] += (p[0] - q[0]) * (p[1] + q[1]);
    });
    const l = Math.hypot(...n) || 1;
    return n.map((v) => v / l);
  };
  // (What a pattern is laid out by: metres across and up the way it faces.)
  const metres = (pts, n) => pts.map(([x, y, z]) => (Math.abs(n[1]) > 0.7 ? [x, z] : Math.abs(n[0]) > 0.7 ? [z, y] : [x, y]));
  const m = {
    /** Four corners, no line round them. */
    quad(pts, k, t = null, n = normalOf(pts)) {
      const at = t ?? metres(pts, n);
      for (const i of [0, 1, 2, 0, 2, 3]) push(pts[i], n, k, at[i], NONE);
    },
    /** Any flat shape, a line of ink along each of its edges. */
    face(pts, k, t = null) {
      const n = normalOf(pts);
      const at = t ?? metres(pts, n);
      const mid = [0, 1, 2].map((j) => pts.reduce((s, p) => s + p[j] / pts.length, 0));
      const tm = [0, 1].map((j) => at.reduce((s, p) => s + p[j] / at.length, 0));
      pts.forEach((p, i) => {
        const j = (i + 1) % pts.length;
        const q = pts[j];
        const edge = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
        if (edge < 1e-5) return;
        const along = [0, 1, 2].reduce((s, a) => s + ((q[a] - p[a]) / edge) * (mid[a] - p[a]), 0);
        const off = Math.sqrt(Math.max([0, 1, 2].reduce((s, a) => s + (mid[a] - p[a]) ** 2, 0) - along ** 2, 0));
        push(p, n, k, at[i], 0);
        push(q, n, k, at[j], 0);
        push(mid, n, k, tm, off);
      });
    },
    /** A box between two corners. `sides`: which of them are laid (x X y Y z Z,
     *  the capital the far one). */
    block([x0, y0, z0], [x1, y1, z1], k, { lined = true, sides = "xXyYzZ" } = {}) {
      const f = lined ? m.face : m.quad;
      if (sides.includes("Z")) f([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], k);
      if (sides.includes("z")) f([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], k);
      if (sides.includes("X")) f([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], k);
      if (sides.includes("x")) f([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], k);
      if (sides.includes("Y")) f([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], k);
      if (sides.includes("y")) f([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], k);
    },
    /** A slab from `a` to `b`, `wide` across (along x) and `thick`: a rest, a
     *  lid, an arm's plate. */
    slab(a, b, wide, thick, k) {
      const d = [b[1] - a[1], b[2] - a[2]];
      const l = Math.hypot(...d) || 1;
      const up = [(-d[1] / l) * (thick / 2), (d[0] / l) * (thick / 2)]; // (y, z) off its middle
      const c = (p, s, t) => [p[0] + s * (wide / 2), p[1] + up[0] * t, p[2] + up[1] * t];
      const f = (...pts) => m.face(pts, k);
      f(c(a, -1, 1), c(a, 1, 1), c(b, 1, 1), c(b, -1, 1));
      f(c(b, -1, -1), c(b, 1, -1), c(a, 1, -1), c(a, -1, -1));
      f(c(a, 1, -1), c(b, 1, -1), c(b, 1, 1), c(a, 1, 1));
      f(c(b, -1, -1), c(a, -1, -1), c(a, -1, 1), c(b, -1, 1));
      f(c(a, -1, -1), c(a, 1, -1), c(a, 1, 1), c(a, -1, 1));
      f(c(b, 1, -1), c(b, -1, -1), c(b, -1, 1), c(b, 1, 1));
    },
    /** A pipe, a cable, a limb: through `path` ([x, y, z] or [x, y, z, r]), `r`
     *  thick, `n` round, its ends shut. Laid out by how far round (0 to 1) and
     *  how many metres along. */
    tube(path, r, k, n = 8) {
      const pts = path.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
      const rad = path.map((p) => p[3] ?? r);
      const side = new THREE.Vector3();
      const up = new THREE.Vector3();
      const way = new THREE.Vector3();
      let run = 0;
      const rings = pts.map((p, i) => {
        way.subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize();
        if (i === 0) side.set(Math.abs(way.y) > 0.9 ? 1 : 0, Math.abs(way.y) > 0.9 ? 0 : 1, 0);
        else run += p.distanceTo(pts[i - 1]);
        side.addScaledVector(way, -side.dot(way)).normalize();
        up.crossVectors(way, side);
        return { run, at: Array.from({ length: n }, (_, j) => {
          const a = (j / n) * Math.PI * 2;
          const out = [0, 1, 2].map((c) => side.getComponent(c) * Math.cos(a) + up.getComponent(c) * Math.sin(a));
          return [[p.x + out[0] * rad[i], p.y + out[1] * rad[i], p.z + out[2] * rad[i]], out];
        }) };
      });
      for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) {
        const [a, b] = [rings[i], rings[i + 1]];
        const q = (j + 1) % n;
        for (const [ring, s, u] of [[a, j, j], [a, q, j + 1], [b, q, j + 1], [a, j, j], [b, q, j + 1], [b, j, j]]) push(ring.at[s][0], ring.at[s][1], k, [u / n, ring.run], NONE);
      }
      for (const [ring, back] of [[rings[0], true], [rings.at(-1), false]]) {
        const corners = ring.at.map(([p]) => p);
        const n_ = normalOf(back ? [...corners].reverse() : corners);
        for (let j = 1; j + 1 < n; j++) for (const s of back ? [0, j + 1, j] : [0, j, j + 1]) push(corners[s], n_, k, [0, ring.run], NONE);
      }
    },
    /** A ball or an egg. */
    ball([x, y, z], [rx, ry, rz], k, n = 12, rows = 7) {
      const at = (i, j) => {
        const v = (i / rows) * Math.PI;
        const u = (j / n) * Math.PI * 2;
        const o = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)];
        const w = [o[0] / rx, o[1] / ry, o[2] / rz];
        const l = Math.hypot(...w);
        return [[x + o[0] * rx, y + o[1] * ry, z + o[2] * rz], w.map((c) => c / l), [j / n, i / rows]];
      };
      for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) for (const [a, b] of [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]]) push(at(a, b)[0], at(a, b)[1], k, at(a, b)[2], NONE);
    },
    get count() {
      return kind.length / 3;
    },
    done() {
      const g = new THREE.BufferGeometry();
      for (const [name, data, size] of [["position", position, 3], ["normal", normal, 3], ["aKind", kind, 1], ["aAt", uv, 2], ["aInk", ink, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
      g.computeBoundingSphere();
      return g;
    },
  };
  return m;
}

const vec = (c) => `vec3(${c.map((v) => v.toFixed(5)).join(", ")})`;
export const ink = (hex) => vec(pot(hex));
const f = (v) => v.toFixed(4);
const at3 = (p) => `vec3(${p.map(f).join(", ")})`;

/** What a room's own lines of GLSL can call. */
export const HELP = /* glsl */ `
  float in_(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }
  float far_(float px, float every) { return 1.0 - smoothstep(0.2, 0.5, px / every); }
  // A line of grout or ink every \`every\` metres, \`w\` half its width.
  float seam(float x, float every, float w) { return in_(every * 0.5 - abs(fract(x / every) - 0.5) * every - w); }
  float bar(vec2 p, vec2 a, vec2 b, float w) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)) - w; }
  float rect(vec2 p, vec2 c, vec2 r) { vec2 q = abs(p - c) - r; return max(q.x, q.y); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 g = fract(p);
    g = g * g * (3.0 - 2.0 * g);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), g.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), g.x), g.y);
  }
`;

/**
 * A room's paint. `kinds`: its KINDS in order. `paint`: for each, [in the
 * light, out of it], and a third colour if it is outside, for the day. `lamps`:
 * { at, reach } each, the light that is on or off. `neons`: { at, reach, hex,
 * most } each, what only catches a face that looks at it. `glsl`: what is drawn
 * on each kind, given k, n, p (where on the face, metres or a picture's own), px
 * (how much of p a pixel is), and free to change `lit`, `dim`, `day`, `own`
 * (drawn whole: neither lit nor lined), `bare` (no line), `caught` (how much of
 * the neon it shows), `glow` (0 to 1). `p` is told in the room's own metres,
 * `vWorld` in the city's.
 */
export function roomPaint({ kinds, paint, lamps, neons = [], glsl = "", head = "", uniforms, name }) {
  const list = (i) => kinds.map((k) => ink(paint[k][i] ?? paint[k][0])).join(", ");
  const material = new THREE.ShaderMaterial({
    name,
    uniforms,
    vertexShader: /* glsl */ `
      attribute float aKind;
      attribute vec2 aAt;
      attribute float aInk;
      varying float vKind;
      varying vec2 vAt;
      varying float vInk;
      varying vec3 vWorld;
      varying vec3 vN;
      void main() {
        vKind = aKind;
        vAt = aAt;
        vInk = aInk;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        vN = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform sampler2D uSheet;
      uniform float uClock;
      varying float vKind;
      varying vec2 vAt;
      varying float vInk;
      varying vec3 vWorld;
      varying vec3 vN;
      const vec3 LIT[${kinds.length}] = vec3[](${list(0)});
      const vec3 DIM[${kinds.length}] = vec3[](${list(1)});
      const vec3 DAY[${kinds.length}] = vec3[](${list(2)});
      const float OUT[${kinds.length}] = float[](${kinds.map((k) => (paint[k][2] ? "1.0" : "0.0")).join(", ")});
      ${HELP}
      ${head}
      vec3 pic(vec2 uv) { return pow(texture2D(uSheet, uv).rgb, vec3(2.2)); }
      float lamp(vec3 n, vec3 at, float reach) {
        vec3 v = at - vWorld;
        float d = length(v);
        return dot(n, v / d) - 1.1 * max(d / reach - 0.55, 0.0);
      }
      void main() {
        int k = int(floor(vKind + 0.5));
        vec3 n = normalize(vN);
        vec2 p = vAt;
        float px = max(length(dFdx(p)), length(dFdy(p)));
        float sun = OUT[k] > 0.5 ? sunOut(vWorld) : 0.0;
        vec3 lit = LIT[k];
        vec3 dim = DIM[k];
        vec3 day = DAY[k];
        float glow = 0.3;
        bool own = false;
        bool bare = false;
        float caught = 1.0; // of the neon
        float on = 0.0;
        ${lamps.map(({ at, reach }) => `on = max(on, in_(0.14 - lamp(n, ${at3(at)}, ${f(reach)})));`).join("\n        ")}
        if (sun > 0.5) on = step(0.12, dot(n, uSunTo));
        ${glsl}
        vec3 col = own ? lit : mix(dim, lit, on);
        if (!own) {
// (On a wall it is torn at its edge and weaker further out: two steps of
          // it, or it is a spotlight.)
          float torn = bare ? (noise(p * 1.5 + 3.0) - 0.5) * 0.5 + (noise(p * 5.0) - 0.5) * 0.16 : 0.0;
          float near_;
          ${neons.map(({ at, reach, hex, most = 0.6 }) => `near_ = lamp(n, ${at3(at)}, ${f(reach)}) + torn;\n          col = mix(col, max(col, ${ink(hex)} * mix(0.5, 1.0, on)), max(in_(0.62 - near_), in_(0.3 - near_) * 0.42) * ${f(most)} * caught);`).join("\n          ")}
        }
        if (sun > 0.0) {
          vec3 d = own ? mix(day, day * vec3(1.02, 0.88, 0.8), duskOf()) : sunKept(mix(day * vec3(0.52, 0.54, 0.66), day, on), vWorld);
          col = mix(col, d, sun);
        }
        if (!own && !bare) {
          float e = fwidth(vInk);
          float w = max(0.009, e * 0.9);
          col = mix(col, ${ink("#060a14")}, (1.0 - smoothstep(w - e * 0.5, w + e * 0.5, vInk)) * (1.0 - smoothstep(0.1, 0.3, e)));
        }
        col = cityFog(col, vWorld, glow);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return material;
}

/** What stands on a floor, for its shade on it: GLSL, how dark `p` is (0 to 1)
 *  under and beside each of `boxes` ([x0, x1, z0, z1]), torn at the edge, longer
 *  away from where the light hangs. */
export const shadeOf = (boxes, [lx, lz]) => `max(0.0, max(${boxes.map(([x0, x1, z0, z1]) => {
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const l = Math.hypot(cx - lx, cz - lz) || 1;
  const [dx, dz] = [((cx - lx) / l) * 0.16, ((cz - lz) / l) * 0.16];
  return `in_(rect(p, vec2(${f(cx + dx)}, ${f(cz + dz)}), vec2(${f((x1 - x0) / 2 + 0.07)}, ${f((z1 - z0) / 2 + 0.07)})) - 0.07 * noise(p * 5.0))`;
}).reduce((a, b) => `${a}, max(${b}`)}, 0.0${")".repeat(boxes.length)})`;

/** The light that lies on things and hangs in the air: flat shapes laid over
 *  what is there. `cards`: { pts, hex, most, shape }: "pool" (a torn round),
 *  "sheet" (all of it, fading up its v), "smoke". */
export function roomGlow(cards, uniforms, name) {
  const data = { position: [], uv: [], aHex: [], aWhat: [] };
  const index = [];
  const SHAPES = ["pool", "sheet", "smoke"];
  cards.forEach(({ pts, hex, most = 0.3, shape = "pool", seed = 1 }, i) => {
    const c = pot(hex);
    pts.forEach((p, j) => {
      data.position.push(...p);
      data.uv.push(...[[0, 0], [1, 0], [1, 1], [0, 1]][j]);
      data.aHex.push(...c, most);
      data.aWhat.push(SHAPES.indexOf(shape), seed);
    });
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  for (const [key, size] of [["position", 3], ["uv", 2], ["aHex", 4], ["aWhat", 2]]) g.setAttribute(key, new THREE.Float32BufferAttribute(data[key], size));
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    name,
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */ `
      attribute vec4 aHex;
      attribute vec2 aWhat;
      varying vec2 vC;
      varying vec4 vHex;
      varying vec2 vWhat;
      varying vec3 vWorld;
      void main() {
        vC = uv;
        vHex = aHex;
        vWhat = aWhat;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform float uClock;
      varying vec2 vC;
      varying vec4 vHex;
      varying vec2 vWhat;
      varying vec3 vWorld;
      ${HELP}
      void main() {
        int shape = int(vWhat.x + 0.5);
        vec2 q = vC * 2.0 - 1.0;
        float a;
        if (shape == 0) {
          float torn = noise(vWorld.xz * 1.7 + vWhat.y) * 0.3 + noise(vWorld.xz * 6.1) * 0.13 + noise(vWorld.xz * 17.0) * 0.05 - 0.24;
          float d = length(q) + torn;
          a = max(in_(d - 0.62), in_(d - 0.88) * 0.42);
        } else if (shape == 1) a = (1.0 - vC.y) * 0.75 + 0.25 * step(vC.y, 0.5);
        else {
          // A thread of smoke, held for two drawings and let go wavering.
          float t = floor(uClock * 8.0) / 8.0;
          float x = q.x - 0.5 * vC.y * sin(vC.y * 7.0 - t * 2.2 + vWhat.y) - 0.2 * vC.y * sin(vC.y * 17.0 - t * 3.7);
          a = in_(abs(x) - 0.02 - 0.09 * vC.y) * (1.0 - smoothstep(0.55, 1.0, vC.y));
        }
        a *= vHex.w;
        if (a < 0.004) discard;
        vec3 col = cityFog(vHex.rgb, vWorld, 0.9);
        gl_FragColor = vec4(col * a, a * 0.6);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = 2;
  return mesh;
}

/** The meshes of a room: in the scene, still, and out of sight till asked. */
export function housed(scene, meshes) {
  for (const mesh of meshes) {
    mesh.name = mesh.material.name;
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    scene.add(mesh);
  }
  return () => {
    for (const mesh of meshes) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  };
}
