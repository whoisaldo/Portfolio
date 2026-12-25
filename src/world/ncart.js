// src/world/ncart.js: the NCART, Night City's rapid transit, as Edgerunners
// season 1 draws it by day over the rooftops and by night over the street.
//
// It hangs: a twin teal girder, worn pale in patches, carries the train
// under it. The cars are yellow over brown, split at the windows' middle;
// dark glass in yellow frames, a double door between two windows, three
// vents under each; a black zigzag for a joint between cars; and a faceted
// black nose at both ends with an upright bar of white light on each side
// (red at the end that is leaving).
//
// The line crosses the avenue over the deck (z -80, the one slot between
// the blocks that is open from the west street to the x 120 road), seven
// metres over the deck's own traffic, and runs into the blocks at both
// ends. It is modelled here from scratch: two draws, one program, no
// texture. The train is only drawn between the two portals.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { pot } from "./cel-paint.js";

/** A day colour as the shader wants it, to come out as its hex. */
const day = (hex) => `vec3(${pot(hex).map((v) => v.toFixed(4)).join(", ")})`;

const LINE = { z: -80, floor: 15.6, x0: -92.6, x1: 134.6 };
const CARS = 4;
const CAR = 10.6; // metres, joint to joint
const HALF = 1.55; // half its width
const TALL = 4.2;
const NOSE = 2.9;
const BODY = CARS * CAR;
const SPEED = 9;
const REST = 2.5; // seconds out of sight before it comes back

// What a face is painted as (aKind).
const SIDE = 0;
const DARK = 1;
const ROOF = 2;
const LIGHT = 3;
const TEAL = 4;
const SLOT = 5;
const CREAM = 6;
const GREY = 7;
const BELLY = 8;

function builder() {
  const position = [];
  const normal = [];
  const kind = [];
  const at = [];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const tri = (p, q, r, k, uv) => {
    a.subVectors(q, p);
    b.subVectors(r, p);
    a.cross(b).normalize();
    [p, q, r].forEach((v, i) => {
      position.push(v.x, v.y, v.z);
      normal.push(a.x, a.y, a.z);
      kind.push(k);
      const c = uv ? uv[i] : [v.x, v.y];
      at.push(c[0], c[1]);
    });
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  return {
    /** Four corners, counter-clockwise seen from outside. */
    quad(p, q, r, s, k) {
      tri(V(...p), V(...q), V(...r), k);
      tri(V(...p), V(...r), V(...s), k);
    },
    box(x0, y0, z0, x1, y1, z1, k) {
      const q = (...c) => this.quad(...c, k);
      q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
      q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
      q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
      q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
      q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
      q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    },
    done() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
      g.setAttribute("aKind", new THREE.Float32BufferAttribute(kind, 1));
      g.setAttribute("aAt", new THREE.Float32BufferAttribute(at, 2));
      g.computeBoundingSphere();
      return g;
    },
  };
}

/** The train: x along it, 0 in its middle; y from its floor; z across. */
function trainModel() {
  const m = builder();
  const h = BODY / 2;
  const sill = 0.42; // the flank's foot turns in under it
  const eave = TALL - 0.36;
  for (const s of [1, -1]) {
    const side = (x0, x1, [y0, z0], [y1, z1], k) => {
      const c = [[x0, y0, z0 * s], [x1, y0, z0 * s], [x1, y1, z1 * s], [x0, y1, z1 * s]];
      m.quad(...(s > 0 ? c : [c[1], c[0], c[3], c[2]]), k);
    };
    side(-h, h, [0, HALF - 0.4], [sill, HALF], SIDE);
    side(-h, h, [sill, HALF], [eave, HALF], SIDE);
    side(-h, h, [eave, HALF], [TALL, HALF - 0.42], SIDE);
  }
  m.quad([-h, TALL, HALF - 0.42], [h, TALL, HALF - 0.42], [h, TALL, 0.42 - HALF], [-h, TALL, 0.42 - HALF], ROOF);
  m.quad([-h, 0, 0.4 - HALF], [h, 0, 0.4 - HALF], [h, 0, HALF - 0.4], [-h, 0, HALF - 0.4], BELLY);
  // The noses. Its outline from the side, roof to belly: out along the
  // brow, down to a jutting edge, back into the face, out to the jaw and
  // away under it. Each point has its own half width, so it narrows ahead.
  const outline = [
    [0, TALL, HALF - 0.42],
    [0.95, TALL - 0.12, 1.12],
    [NOSE, TALL - 1.25, 1.0],
    [NOSE - 0.42, TALL - 1.62, 1.02],
    [NOSE - 0.42, 1.5, 1.06],
    [NOSE - 0.08, 1.16, 1.02],
    [1.5, 0.12, 1.05],
    [0, 0, HALF - 0.4],
  ];
  // The flank each side: from the car's own edge to that outline.
  const root = [[0, TALL, HALF - 0.42], [0, eave, HALF], [0, sill, HALF], [0, 0, HALF - 0.4]];
  for (const e of [1, -1]) {
    const X = (x) => e * (h + x);
    for (let i = 0; i < outline.length - 1; i++) {
      const [ax, ay, az] = outline[i];
      const [bx, by, bz] = outline[i + 1];
      const c = [[X(ax), ay, az], [X(ax), ay, -az], [X(bx), by, -bz], [X(bx), by, bz]];
      m.quad(...(e > 0 ? [c[3], c[2], c[1], c[0]] : c), DARK);
    }
    for (const s of [1, -1]) {
      const flip = e * s > 0;
      const face = (p, q, r, t) => m.quad(...(flip ? [p, q, r, t] : [q, p, t, r]), DARK);
      const P = ([x, y, z]) => [X(x), y, z * s];
      // Four panels down the flank, meeting at the cheek's ridge.
      face(P(root[1]), P(outline[2]), P(outline[1]), P(root[0]));
      face(P(root[2]), P(outline[4]), P(outline[3]), P(root[1]));
      face(P(root[1]), P(outline[3]), P(outline[2]), P(outline[2]));
      face(P(root[3]), P(outline[6]), P(outline[5]), P(root[2]));
      face(P(root[2]), P(outline[5]), P(outline[4]), P(outline[4]));
      // The bars of light: one up the face, one along the cheek behind it.
      const lx = NOSE - 0.4;
      const b = [X(lx), 1.62, 0.62 * s, X(lx + 0.06), TALL - 1.72, 0.8 * s];
      m.box(Math.min(b[0], b[3]), b[1], Math.min(b[2], b[5]), Math.max(b[0], b[3]), b[4], Math.max(b[2], b[5]), LIGHT);
      const c0 = X(NOSE - 1.05);
      const c1 = X(NOSE - 0.95);
      m.box(Math.min(c0, c1), 1.7, 1.27 * s - 0.05, Math.max(c0, c1), TALL - 1.7, 1.27 * s + 0.05, LIGHT);
    }
  }
  // What it hangs by: two hangers to a car, up into the girder's slot.
  for (let i = 0; i < CARS; i++) {
    for (const k of [0.24, 0.76]) {
      const x = -h + (i + k) * CAR;
      m.box(x - 0.75, TALL, -0.5, x + 0.75, TALL + 0.3, 0.5, DARK);
      m.box(x - 0.34, TALL + 0.3, -0.18, x + 0.34, TALL + 0.95, 0.18, DARK);
    }
  }
  return m.done();
}

/** The line it runs on, in the world's own metres. */
function lineModel() {
  const m = builder();
  const { z, x0, x1 } = LINE;
  const foot = LINE.floor + TALL + 0.55;
  // Two girders, one over the other, with the dark gap the show draws
  // between them; the lower one split underneath for the hangers.
  m.box(x0, foot, z - 1.15, x1, foot + 0.95, z - 0.26, TEAL);
  m.box(x0, foot, z + 0.26, x1, foot + 0.95, z + 1.15, TEAL);
  m.box(x0, foot + 0.6, z - 0.26, x1, foot + 0.95, z + 0.26, SLOT);
  m.box(x0, foot + 0.95, z - 0.95, x1, foot + 1.2, z + 0.95, SLOT);
  m.box(x0, foot + 1.2, z - 1.15, x1, foot + 2.3, z + 1.15, TEAL);
  // Between the blocks it is carried from wall to wall...
  for (const x of [-41, -28.5, -15.6, 15.6, 28.5, 41]) {
    m.box(x - 0.8, foot + 0.25, z - 6, x + 0.8, foot + 2.75, z - 1.15, CREAM);
    m.box(x - 0.8, foot + 0.25, z + 1.15, x + 0.8, foot + 2.75, z + 6, CREAM);
    m.box(x - 0.8, foot + 2.3, z - 1.15, x + 0.8, foot + 2.75, z + 1.15, CREAM);
  }
  // ...and past them on posts beside the deck, cream over grey.
  for (const x of [-84, -58, 58, 80, 102, 124]) {
    m.box(x - 0.75, 9, z - 7.3, x + 0.75, foot + 2.75, z - 5.8, CREAM);
    m.box(x - 0.85, 0, z - 7.4, x + 0.85, 9, z - 5.7, GREY);
    m.box(x - 0.6, foot + 2.3, z - 5.8, x + 0.6, foot + 2.75, z + 1.15, CREAM);
  }
  // Where it goes into the block at each end: a frame round a dark mouth.
  for (const [x, s] of [[x0, -1], [x1, 1]]) {
    const a = Math.min(x, x + s * 1.6);
    const b = Math.max(x, x + s * 1.6);
    const y0 = LINE.floor - 0.7;
    const y1 = foot + 2.9;
    m.box(a, y0 - 0.7, z - 3.1, b, y0, z + 3.1, CREAM);
    m.box(a, y1, z - 3.1, b, y1 + 0.7, z + 3.1, CREAM);
    m.box(a, y0, z - 3.1, b, y1, z - 2.4, CREAM);
    m.box(a, y0, z + 2.4, b, y1, z + 3.1, CREAM);
    m.box(x + s * 1.2 - 0.05, y0, z - 2.4, x + s * 1.2 + 0.05, y1, z + 2.4, SLOT);
  }
  return m.done();
}

const VERTEX = /* glsl */ `
  attribute float aKind;
  attribute vec2 aAt;
  varying float vKind;
  varying vec2 vAt;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  void main() {
    vKind = aKind;
    vAt = aAt;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform vec2 uClip;
  uniform float uDir;
  varying float vKind;
  varying vec2 vAt;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  const float CAR = ${CAR.toFixed(2)};
  const float BODY = ${BODY.toFixed(2)};
  // A box with its corners cut, as the show cuts every window: under 0 in.
  float cut(vec2 p, vec2 h, float c) {
    p = abs(p);
    return max(max(p.x - h.x, p.y - h.y), (p.x + p.y - h.x - h.y + c) * 0.7071);
  }
  float ink(float d, float w) { return 1.0 - smoothstep(-w, w, d); }
  void main() {
    if (vWorld.x < uClip.x || vWorld.x > uClip.y) discard;
    float dist = distance(uCam, vWorld);
    vec3 n = normalize(vNormalW);
    vec3 spill = spillAt(vWorld);
    float k = floor(vKind + 0.5);
    // Painted, as the show paints it: every part has a pot for the light
    // and a pot for the shade and nothing between, so a yellow stays that
    // yellow whatever sign it passes (celLit would lift the blacks and burn
    // the yellow). The street's own light only tips a face from one to the
    // other, or lays a little of its hue over the lit one.
    float street = dot(spill, vec3(0.2126, 0.7152, 0.0722));
    float key = 0.5 * n.y + 0.42 * abs(n.x) + 0.3 * abs(n.z) + min(street * 0.35, 0.3);
    float lit = step(0.3, key);
    vec3 shade = vec3(0.0035, 0.004, 0.0085);
    vec3 paint = vec3(0.012, 0.014, 0.028);
    float glow = 0.0;
    vec3 own = vec3(0.0);
    const vec3 INK = vec3(0.0022, 0.0022, 0.005);
    // By day (and at dusk, under its own brown light) each pot has another
    // beside it, the show's own in the sun.
    float sun = sunOut(vWorld);
    if (k < 0.5) {
      // The flank. u: metres along the train; y: metres over its floor.
      float u = vAt.x + BODY * 0.5;
      float y = vAt.y;
      float w = max(fwidth(u) + fwidth(y), 0.012) * 0.6;
      vec3 YELLOW = mix(vec3(0.68, 0.38, 0.014), ${day("#f2d038")}, sun);
      vec3 BROWN = mix(vec3(0.07, 0.031, 0.013), ${day("#6a4735")}, sun);
      vec3 TRIM = mix(vec3(0.78, 0.46, 0.03), ${day("#f6d93f")}, sun);
      float upper = smoothstep(2.08 - w, 2.08 + w, y);
      paint = mix(BROWN, YELLOW, upper);
      // The girder's shadow, a hard edge along the top of the flank, and
      // the turn under at its foot.
      paint *= mix(1.0, 0.42, smoothstep(3.52 - w, 3.52 + w, y));
      paint *= mix(0.45, 1.0, smoothstep(0.42 - w, 0.42 + w, y));
      float x = mod(u, CAR);
      float black = 0.0;
      // Three vents under each window, short dark lines.
      float mid = min(abs(x - CAR * 0.215), abs(x - CAR * 0.785));
      float rows = abs(fract((y - 0.5) / 0.17) - 0.5) * 0.17;
      black = max(black, ink(mid - 0.88, w) * ink(rows - 0.03, w) * step(0.5, y) * step(y, 1.01));
      // A window each side of the doors, and a tall one in each leaf: glass,
      // an ink line, the yellow frame, and an ink line round that.
      vec2 at = vec2(x < CAR * 0.5 ? x - CAR * 0.215 : x - CAR * 0.785, y - 2.3);
      float win = cut(at, vec2(1.02, 0.86), 0.34);
      float leaf = cut(vec2(abs(x - CAR * 0.5) - 0.52, y - 2.18), vec2(0.29, 0.98), 0.2);
      float door = cut(vec2(x - CAR * 0.5, y - 1.86), vec2(1.14, 1.5), 0.26);
      float glass = min(win, leaf);
      float frame = min(glass, abs(door + 0.02) - 0.03);
      black = max(black, ink(frame - 0.2, w));
      float trim = ink(frame - 0.13, w);
      paint = mix(paint, TRIM, trim);
      black *= 1.0 - trim;
      black = max(black, ink(glass - 0.045, w));
      black = max(black, ink(abs(x - CAR * 0.5) - 0.03, w) * ink(door, w));
      float pane = ink(glass + 0.02, w);
      // The glass: dark teal, a paler band at its foot where the seats'
      // light is, and one hard slash of the sky.
      vec3 room = mix(vec3(0.008, 0.034, 0.038), vec3(0.02, 0.085, 0.085), step(y, 1.86));
      room = mix(room, vec3(0.07, 0.19, 0.18), step(abs(fract((u - y * 0.55) / 2.65) - 0.5), 0.055));
      // The joint: black, down, across and down again, like a bolt.
      float j = floor(u / CAR + 0.5);
      float seam = 0.0;
      if (j > 0.5 && j < ${CARS}.0 - 0.5) {
        float bend = mix(-0.5, 0.5, smoothstep(1.7, 2.5, y));
        seam = ink(abs(u - j * CAR - bend) - 0.27, w);
      }
      black = max(black, ink(abs(y - 0.42) - 0.022, w));
      // (In the sun: slate, and the bright street in its top edge.)
      if (sun > 0.0) room = mix(room, mix(${day("#2c3d47")}, ${day("#a8c9c4")}, max(step(2.84, y), step(abs(fract((u - y * 0.55) / 2.65) - 0.5), 0.04))), sun);
      paint = mix(paint, INK, black);
      paint = mix(paint, room, pane);
      paint = mix(paint, INK, seam);
      shade = paint * 0.55;
      lit = 1.0;
    } else if (k < 1.5) {
      // The nose: three values of black, by which way a facet looks.
      paint = mix(vec3(0.016, 0.02, 0.042), vec3(0.05, 0.064, 0.115), step(0.46, key));
      shade = vec3(0.005, 0.006, 0.014);
      paint = mix(paint, mix(${day("#231f42")}, ${day("#3b3763")}, step(0.46, key)), sun);
    } else if (k < 2.5) {
      paint = vec3(0.4, 0.2, 0.012);
      shade = vec3(0.16, 0.075, 0.01);
      paint = mix(paint, ${day("#d9a531")}, sun);
    } else if (k < 3.5) {
      float ahead = step(0.0, vAt.x * uDir);
      own = mix(vec3(2.0, 0.04, 0.07), vec3(1.7, 1.8, 1.95), ahead);
      paint = shade = vec3(0.0);
      glow = 1.0;
    } else if (k < 4.5) {
      // Teal, worn through to a pale primer in flat ragged patches.
      vec2 p = vec2(vWorld.x * 0.4, (vWorld.y + vWorld.z) * 1.1);
      vec2 cell = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float worn = mix(mix(hash12(cell), hash12(cell + vec2(1.0, 0.0)), f.x), mix(hash12(cell + vec2(0.0, 1.0)), hash12(cell + 1.0), f.x), f.y);
      // (Two sizes of tear together, thickest along its edges.)
      vec2 q = vWorld.xy * vec2(1.7, 3.1) + vWorld.z * 3.1;
      vec2 c2 = floor(q);
      vec2 g = fract(q);
      g = g * g * (3.0 - 2.0 * g);
      float torn = mix(mix(hash12(c2), hash12(c2 + vec2(1.0, 0.0)), g.x), mix(hash12(c2 + vec2(0.0, 1.0)), hash12(c2 + 1.0), g.x), g.y);
      worn = worn * 0.66 + torn * 0.34 + 0.05 * hash12(floor(q * 5.0));
      float bare = step(mix(0.72, 0.64, sun), worn);
      float bolt = step(abs(fract(vWorld.x / 6.4) - 0.5), 0.006);
      paint = mix(mix(vec3(0.035, 0.2, 0.17), vec3(0.24, 0.32, 0.2), bare), INK, bolt);
      shade = mix(mix(vec3(0.008, 0.055, 0.055), vec3(0.05, 0.085, 0.065), bare), INK, bolt);
      lit = step(0.24, key);
      paint = mix(paint, mix(mix(${day("#62bfa2")}, ${day("#cfdcae")}, bare), ${day("#1f3d4c")}, bolt), sun);
    } else if (k < 5.5) {
      paint = shade = INK;
    } else if (k < 6.5) {
      paint = mix(vec3(0.36, 0.31, 0.19), ${day("#f0e6c4")}, sun);
      shade = vec3(0.06, 0.055, 0.05);
    } else if (k < 7.5) {
      paint = mix(vec3(0.075, 0.08, 0.085), ${day("#8d9c98")}, sun);
      shade = vec3(0.02, 0.022, 0.03);
    } else {
      // Its belly, which is what a driver on the deck sees: brown pans
      // between ribs, a dark spine down the middle, and a lamp strip each
      // side of it, broken at every rib.
      float across = abs(vWorld.z - ${LINE.z.toFixed(1)});
      float along = vAt.x + BODY * 0.5;
      float w = max(fwidth(along) + fwidth(across), 0.01) * 0.6;
      float rib = ink(abs(fract(along / 1.325 + 0.5) - 0.5) * 1.325 - 0.05, w);
      paint = mix(vec3(0.045, 0.021, 0.011), vec3(0.016, 0.009, 0.007), step(across, 0.38));
      paint = mix(paint, mix(${day("#5b4030")}, ${day("#33251f")}, step(across, 0.38)), sun);
      paint = mix(paint, INK, max(rib, ink(abs(across - 0.38) - 0.025, w)));
      float lamp = ink(abs(across - 0.78) - 0.055, w) * (1.0 - rib) * step(0.24, abs(fract(along / CAR + 0.5) - 0.5));
      own = vec3(1.25, 0.86, 0.36) * lamp;
      glow = lamp;
      shade = paint;
    }
    vec3 hue = spill / max(max(spill.r, max(spill.g, spill.b)), 1e-3);
    vec3 col = mix(shade, paint * mix(vec3(1.0), 0.55 + 0.75 * hue, min(street * 0.5, 0.35)), lit) + own;
    if (sun > 0.0) {
      col = mix(col, sunKept(paint, vWorld) + own, sun);
    }
    col = cityFog(col, vWorld, max(glow, 0.2));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const LEG = (LINE.x1 - LINE.x0 + BODY + NOSE * 2) / SPEED + REST;
/** Seconds from one crossing to the next one the same way. */
export const TRAIN_ROUND = 2 * LEG;
/** The train's own second at the city's `clock` (0: about to set off along
 *  +x). What shares its scene keeps the same one (trauma.js). */
export const trainClock = (clock) => clock - 5;

/** Where the train's middle is at `clock`, or null while it is out of
 *  sight: across one way, a rest in the block, and back the other. */
export function trainAt(clock, out = { x: 0, dir: 1 }) {
  const long = BODY + NOSE * 2;
  const span = LINE.x1 - LINE.x0 + long;
  const leg = LEG;
  const t = ((clock % (2 * leg)) + 2 * leg) % (2 * leg);
  const gone = (t % leg) * SPEED;
  if (gone > span) return null;
  out.dir = t < leg ? 1 : -1;
  out.x = out.dir > 0 ? LINE.x0 - long / 2 + gone : LINE.x1 + long / 2 - gone;
  return out;
}

export function createNcart(scene, shared, { reduced = false, reflectLayer = 2 } = {}) {
  const make = (geometry, clip) => {
    const material = new THREE.ShaderMaterial({
      uniforms: { ...shared, uClip: { value: clip }, uDir: { value: 1 } },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
    });
    material.name = "ncart";
    const mesh = new THREE.Mesh(geometry, material);
    mesh.layers.enable(reflectLayer);
    scene.add(mesh);
    return mesh;
  };
  const line = make(lineModel(), new THREE.Vector2(-1e4, 1e4));
  line.name = "ncart_line";
  line.matrixAutoUpdate = false;
  const train = make(trainModel(), new THREE.Vector2(LINE.x0, LINE.x1));
  train.name = "ncart_train";
  train.position.set(0, LINE.floor, LINE.z);
  const place = { x: 0, dir: 1 };
  return {
    train,
    line,
    /** The film has it at { x, dir }, or null. */
    held: null,
    update() {
      // Held over the avenue for a reader who asked for no motion.
      const at = this.held ?? (reduced ? place : trainAt(trainClock(shared.uTime.value), place));
      train.visible = Boolean(at);
      if (!at) return;
      train.position.x = at.x;
      train.material.uniforms.uDir.value = at.dir;
    },
    dispose() {
      for (const mesh of [line, train]) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
