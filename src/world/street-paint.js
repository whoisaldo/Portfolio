// src/world/street-paint.js: the brush the street's own screens, posters and
// corner bar are built with (street-screens.js, jacked.js).
//
// Everything is a flat colour a face, picked where the face is made: a front,
// a lit top and a dark for what turns away. `kind` says what else is painted
// on a face, all of it in metres on the face itself so its edges stay hard
// from a hand away: stains, wear, seams, slats, bars, a fan.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { worldScreens } from "../data/world-screens.js";
import { EARLY } from "./street-places.js";

const c = new THREE.Color();
const glsl = (name) => {
  c.set(worldScreens.inks[name]);
  return `vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(5)).join(", ")})`;
};

export function painter() {
  const position = [];
  const color = [];
  const kinds = [];
  const at = [];
  const basis = new THREE.Matrix4();
  const v = new THREE.Vector3();
  const hub = new THREE.Vector3();
  const vertex = (p, hex, kind, uv) => {
    v.set(...p).applyMatrix4(basis);
    position.push(v.x, v.y, v.z);
    c.set(hex);
    color.push(c.r, c.g, c.b);
    kinds.push(kind);
    at.push(uv[0], uv[1]);
  };
  const m = {
    hub,
    basis: () => basis.clone(),
    /** Work from here: an origin, and the way its front faces (0 is +z). */
    at([x, y, z], yaw) {
      basis.makeRotationY(yaw).setPosition(x, y, z);
    },
    /** Four corners in order round the face, and where each is on it, metres. */
    quad(p, q, r, s, hex, kind = 0, uv = [p, q, r, s]) {
      for (const i of [0, 1, 2, 0, 2, 3]) vertex([p, q, r, s][i], hex, kind, uv[i]);
    },
    box(u0, v0, d0, u1, v1, d1, [front, top, dark], kind = 0) {
      const side = [[d0, v0], [d1, v0], [d1, v1], [d0, v1]];
      m.quad([u0, v0, d1], [u1, v0, d1], [u1, v1, d1], [u0, v1, d1], front, kind);
      m.quad([u1, v0, d1], [u1, v0, d0], [u1, v1, d0], [u1, v1, d1], front, kind, [side[1], side[0], side[3], side[2]]);
      m.quad([u0, v0, d0], [u0, v0, d1], [u0, v1, d1], [u0, v1, d0], dark, kind, side);
      m.quad([u1, v0, d0], [u0, v0, d0], [u0, v1, d0], [u1, v1, d0], dark);
      m.quad([u0, v1, d1], [u1, v1, d1], [u1, v1, d0], [u0, v1, d0], top);
      m.quad([u0, v0, d0], [u1, v0, d0], [u1, v0, d1], [u0, v0, d1], dark);
    },
    /** A square rod from a to b, t thick. */
    bar(a, b, t, [front, top, dark]) {
      const A = new THREE.Vector3(...a);
      const way = new THREE.Vector3(...b).sub(A);
      const side = new THREE.Vector3(0, 1, 0).cross(way).normalize().multiplyScalar(t / 2);
      const up = way.clone().cross(side).normalize().multiplyScalar(t / 2);
      const P = (s, h, end) => A.clone().addScaledVector(side, s).addScaledVector(up, h).addScaledVector(way, end).toArray();
      m.quad(P(-1, 1, 0), P(1, 1, 0), P(1, 1, 1), P(-1, 1, 1), top);
      m.quad(P(-1, -1, 0), P(1, -1, 0), P(1, -1, 1), P(-1, -1, 1), dark);
      m.quad(P(1, -1, 0), P(1, 1, 0), P(1, 1, 1), P(1, -1, 1), front);
      m.quad(P(-1, -1, 0), P(-1, 1, 0), P(-1, 1, 1), P(-1, -1, 1), dark);
      m.quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), front);
      m.quad(P(-1, -1, 0), P(1, -1, 0), P(1, 1, 0), P(-1, 1, 0), dark);
    },
    /** An upright post, eight sided, in three flat bands. */
    tube([u, v0, d], [, v1], r, [base, lit, dark]) {
      const P = (i, y) => [u + r * Math.cos((i * Math.PI) / 4 + 0.39), y, d + r * Math.sin((i * Math.PI) / 4 + 0.39)];
      for (let i = 0; i < 8; i++) {
        const way = Math.cos((i * Math.PI) / 4 + 0.785);
        m.quad(P(i, v0), P(i + 1, v0), P(i + 1, v1), P(i, v1), way < -0.5 ? lit : way > 0.5 ? dark : base);
      }
      for (let i = 1; i < 7; i++) m.quad(P(0, v1), P(i, v1), P(i + 1, v1), P(i + 1, v1), lit);
    },
    /** A leaf from its root to its tip. */
    leaf(a, b, wide, hex) {
      const mid = a.map((x, i) => x + (b[i] - x) * 0.55);
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
      const s = [((b[2] - a[2]) / l) * wide, 0.02, (-(b[0] - a[0]) / l) * wide];
      m.quad(a, mid.map((x, i) => x + s[i]), b, mid.map((x, i) => x - s[i]), hex);
    },
    /** Three blades round a hub; the shader turns them (kind 5). */
    rotor(o, r, [dark, lit]) {
      hub.set(...o).applyMatrix4(basis);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        const P = (l, w, d) => [o[0] + l * Math.cos(a) - w * Math.sin(a), o[1] + l * Math.sin(a) + w * Math.cos(a), o[2] + d];
        m.quad(P(0.05, -0.05, 0), P(r * 0.45, -0.1, 0.02), P(r, 0, 0.05), P(0.05, 0.05, 0), dark, 5);
        m.quad(P(0.05, 0.05, 0), P(r * 0.45, 0.02, 0.03), P(r, 0, 0.05), P(r * 0.45, -0.03, 0.03), lit, 5);
      }
    },
    /** A heavy frame round a w by h opening whose floor is at `out`: cut
     *  corners, a bevel in to the opening, a deep body behind. */
    frame(u, y, w, h, { bar, deep, out, back = worldScreens.inks.ink, notch = false }) {
      const ink = worldScreens.inks;
      const [a, b] = [w / 2, h / 2];
      const [A, B] = [a + bar, b + bar];
      const k = bar * 1.3;
      const face = out + 0.07;
      const outer = [[-A + k, B], [A - k, B], [A, B - k], [A, -B + k], [A - k, -B], [-A + k, -B], [-A, -B + k], [-A, B - k]];
      const inner = [[-a, b], [a, b], [a, b], [a, -b], [a, -b], [-a, -b], [-a, -b], [-a, b]];
      const P = ([x, z], d) => [u + x, y + z, d];
      outer.forEach((p, i) => {
        const q = outer[(i + 1) % 8];
        const [s, t] = [inner[i], inner[(i + 1) % 8]];
        m.quad(P(s, face), P(t, face), P(q, face), P(p, face), i === 0 || i === 7 ? ink.frameLit : i === 4 || i === 3 ? ink.frameDark : ink.frame);
        m.quad(P(s.map((x) => x * 0.996), out - 0.005), P(t.map((x) => x * 0.996), out - 0.005), P(t, face), P(s, face), i === 4 ? ink.frameLit : ink.ink);
        m.quad(P(p, face), P(q, face), P(q, out - deep), P(p, out - deep), i === 0 ? ink.frameLit : i === 4 ? ink.ink : ink.frameDark);
      });
      m.quad(P([-a, -b], out - 0.02), P([a, -b], out - 0.02), P([a, b], out - 0.02), P([-a, b], out - 0.02), back);
      m.quad(P([A, -B], out - deep), P([-A, -B], out - deep), P([-A, B], out - deep), P([A, B], out - deep), ink.frameDark);
      if (!notch) return;
      // The lips along its top and foot, and a clamp at each corner.
      for (const s of [-1, 1]) {
        m.box(u + (s < 0 ? -A + k : A - k - 0.55), y + B - 0.02, out - deep * 0.7, u + (s < 0 ? -A + k + 0.55 : A - k), y + B + 0.045, face + 0.02, [ink.frame, ink.frameLit, ink.ink]);
        m.box(u + s * A - 0.05, y - B * 0.35, out - deep * 0.6, u + s * A + 0.05, y + B * 0.35, face + 0.02, [ink.frame, ink.frameLit, ink.ink]);
      }
      m.box(u - A + k, y - B - 0.03, out - deep * 0.7, u + A - k, y - B + 0.02, face + 0.02, [ink.frameDark, ink.frame, ink.ink]);
    },
    done() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
      g.setAttribute("aColor", new THREE.Float32BufferAttribute(color, 3));
      g.setAttribute("aKind", new THREE.Float32BufferAttribute(kinds, 1));
      g.setAttribute("aAt", new THREE.Float32BufferAttribute(at, 2));
      g.computeBoundingSphere();
      return g;
    },
  };
  return m;
}

/** The corner bar and the place under the deck have their walls from the
 *  first; every other poster waits, folded away, until the districts are in
 *  (uAll 1), or it would hang in the air. A vertex shader's: standing(p) *
 *  its position. */
export const STANDING = /* glsl */ `
  uniform float uAll;
  float standing(vec3 p) { return uAll > 0.5${EARLY.map(({ x, z }) => ` || (p.x > ${x[0].toFixed(1)} && p.x < ${x[1].toFixed(1)} && p.z > ${z[0].toFixed(1)} && p.z < ${z[1].toFixed(1)})`).join("")} ? 1.0 : 0.0; }
`;

export const PAINT_VERTEX = /* glsl */ `
  ${STANDING}
  uniform float uTime;
  uniform float uMotion;
  uniform vec3 uHub;
  attribute vec3 aColor;
  attribute float aKind;
  attribute vec2 aAt;
  varying vec3 vColor;
  varying float vKind;
  varying vec2 vAt;
  varying vec3 vWorld;
  void main() {
    vColor = aColor;
    vKind = aKind;
    vAt = aAt;
    vec3 p = position;
    if (abs(aKind - 5.0) < 0.5) {
      float a = uTime * uMotion * 1.7 + 0.5;
      vec2 q = p.yz - uHub.yz;
      p.yz = uHub.yz + vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
    }
    vWorld = p;
    gl_Position = standing(p) * projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

export const PAINT_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform float uMotion;
  varying vec3 vColor;
  varying float vKind;
  varying vec2 vAt;
  varying vec3 vWorld;
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), f.x), f.y);
  }
  float torn(vec2 p) { return noise(p) * 0.6 + noise(p * 3.1 + 7.0) * 0.27 + noise(p * 9.0 + 3.0) * 0.13; }
  float ink(float d, float w) { return 1.0 - smoothstep(-w, w, d); }
  float every(float x, float step_) { return abs(fract(x / step_ + 0.5) - 0.5) * step_; }
  void main() {
    vec3 col = vColor;
    vec2 p = vAt;
    float k = floor(vKind + 0.5);
    float w = max(fwidth(p.x) + fwidth(p.y), 0.002) * 0.6;
    float dist = distance(uCam, vWorld);
    // (What is painted on a face goes before it is smaller than a pixel.)
    float fine = 1.0 - smoothstep(0.02, 0.06, w);
    float glow = 0.2;
    if (k == 1.0) {
      // Concrete and plaster: rain down from the top in ragged tongues, a
      // paler patch or two, damp along the foot.
      float n = torn(vec2(p.x * 1.6, p.y * 0.7));
      col = mix(col, col * 0.8, step(0.6, n));
      col = mix(col, col * 1.16, step(n, 0.33));
      col = mix(col, col * 0.72, step(p.y, 0.24 + 0.22 * torn(vec2(p.x * 3.0, 1.0))));
    } else if (k == 2.0) {
      // Yellow paint, worn through along both its edges and in patches.
      float edge = min(p.y, 1.0 - p.y);
      float n = torn(vec2(p.x * 1.5, p.y * 1.9));
      col = mix(col, ${glsl("ochre")}, step(0.57 + edge * 0.3, n));
      col = mix(col, ${glsl("rust")}, step(0.63 + edge * 0.34, n));
      col = mix(col, ${glsl("deckDark")}, ink(every(p.x, 5.2) - 0.03, w));
    } else if (k == 3.0) {
      // The bar's orange sheet: seams, two scratched pale lines, chips.
      float n = torn(p * vec2(1.3, 2.2) + 11.0);
      col = mix(col, ${glsl("orangeDark")}, step(0.66, n));
      col = mix(col, ${glsl("plasterDark")}, step(0.75, n) * fine);
      col = mix(col, ${glsl("orangeLit")}, ink(every(p.y + 0.12, 0.62) - 0.012, w) * step(0.35, noise(vec2(p.x * 0.8, 3.0))) * fine);
      col = mix(col, ${glsl("base")}, ink(every(p.x, 2.15) - 0.018, w));
    } else if (k == 4.0) {
      // The deck from under it: wide panels, each its own tone, dark seams.
      vec2 cell = vec2(3.74, 2.475);
      vec2 q = vWorld.xz + vec2(17.4, 84.95);
      float tone = hash12(floor(q / cell) + 5.0);
      w = max(fwidth(q.x) + fwidth(q.y), 0.002) * 0.6;
      col = mix(col, ${glsl("deckLit")}, step(0.62, tone));
      col = mix(col, ${glsl("deckDark")}, step(tone, 0.24) * 0.7);
      col = mix(col, col * 0.82, step(0.62, torn(q * vec2(0.35, 0.8))));
      col = mix(col, ${glsl("ink")}, ink(min(every(q.x, cell.x), every(q.y, cell.y)) - 0.035, w));
    } else if (k == 6.0) {
      // A round fan in its square: rings of wire over slow blades.
      float r = length(p);
      float a = atan(p.y, p.x) + uTime * uMotion * 1.3 * sign(hash12(floor(vWorld.xz)) - 0.5);
      col = mix(${glsl("base")}, ${glsl("metalDark")}, step(0.5, fract(a / 6.2832 * 5.0 + r * 0.6)));
      col = mix(col, ${glsl("metal")}, ink(every(r, 0.24) - 0.022, w) * fine);
      col = mix(col, ${glsl("metal")}, ink(r - 0.16, w));
      col = mix(col, vColor, smoothstep(0.92 - w, 0.92 + w, r));
      col = mix(col, ${glsl("base")}, ink(abs(r - 0.96) - 0.035, w));
    } else if (k == 7.0) {
      // Slats.
      col = mix(col, ${glsl("metalDark")}, ink(every(p.y, 0.075) - 0.018, w) * fine + (1.0 - fine) * 0.35);
    } else if (k == 8.0) {
      // Dark glass behind bars, one hard slash of light across it.
      col = mix(col, ${glsl("glassLit")}, step(abs(fract((p.x - p.y * 0.7) / 1.7) - 0.5), 0.07));
      col = mix(col, ${glsl("base")}, max(ink(every(p.x, 0.17) - 0.02, w), ink(every(p.y, 0.62) - 0.02, w)) * fine + (1.0 - fine) * 0.4);
    } else if (k == 9.0) {
      glow = 1.0;
    }
    float sun = sunOut(vWorld);
    // Behind Maine's crew, by night: the wall is violet, but where the long
    // lamp in the kerb throws one hard-edged light up it.
    if (sun < 1.0 && glow < 0.5 && abs(vWorld.x + 13.2) < 1.2 && abs(vWorld.z + 191.36) < 4.1 && vWorld.y < 4.2) {
      vec2 at = vec2(vWorld.z + 192.0, vWorld.y - 0.3) / vec2(2.7 + 0.35 * vWorld.y, 2.05);
      float in_ = step(length(vec2(at.x, max(at.y, 0.0))) + 0.22 * (torn(vWorld.zy * vec2(0.9, 1.3)) - 0.5), 1.0);
      float grey = dot(col, vec3(0.35, 0.5, 0.15));
      col = mix(col, mix(mix(col, vec3(grey), 0.75) * vec3(0.3, 0.2, 0.62), mix(col, vec3(grey), 0.5) * vec3(0.92, 0.56, 0.92), in_), 1.0 - sun);
    }
    // By day and at dusk it stands in the sun, in its own colours.
    if (sun > 0.0 && glow < 0.5) {
      vec3 paint = sunLift(col);
      // (Concrete is blue only because the night is.)
      float most = max(col.r, max(col.g, col.b));
      float strong = (most - min(col.r, min(col.g, col.b))) / max(most, 1e-4);
      paint = mix(paint, dot(paint, vec3(0.3, 0.5, 0.2)) * vec3(1.12, 1.08, 0.94), 0.85 * step(col.r, col.b) * (1.0 - smoothstep(0.72, 0.84, strong)));
      col = mix(col, sunKept(paint, vWorld), sun);
    }
    col = cityFog(col, vWorld, glow);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
