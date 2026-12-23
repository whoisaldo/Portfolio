// src/world/inside/low-tide.js: the Low Tide, the bar down in Pump Station 6:
// low-tide-room.js is what is in it, low-tide-bartender.js who pours,
// low-tide-folk.js who drinks, low-tide-paint.js its pictures; kit.js the paint
// and the light.
//
// Embers in deep water: the walls are the blue of the tunnels, wet up to where
// the water last stood; everything anyone has polished is copper, and the only
// cold light is the water's own, through the floor and the round windows.
import * as THREE from "three";
import { FACES, arrived, standIn } from "../stand-in.js";
import { createFigure } from "./figure.js";
import { housed, ink, roomGlow, roomPaint, shadeOf } from "./kit.js";
import { bartenderOf } from "./low-tide-bartender.js";
import { folkOf } from "./low-tide-folk.js";
import { drawLowTide } from "./low-tide-paint.js";
import { BOOTHS, K, KINDS, STOOLS, STOOL_Z, SUMP, lowTideRoom } from "./low-tide-room.js";

const PAINT = {
  WALL: ["#2c5c7c", "#12263f"], FLOOR: ["#3c5a72", "#152438"], CEILING: ["#1d3a54", "#0f1e34"], TRIM: ["#3f6c86", "#162c46"], DARK: ["#232c42", "#0c1324"], METAL: ["#8fb0c0", "#334e6a"], COPPER: ["#d6703c", "#5c2434"], BRASS: ["#f4ba5c", "#8c4a34"], TOP: ["#a8502e", "#481c2c"],
  PIC: ["#ffffff", "#ffffff"], GLOW: ["#ffffff", "#ffffff"], SIGN: ["#ffffff", "#ffffff"], LAMP: ["#ffe2a8", "#ffe2a8"], NEON: ["#ff6a48", "#ff6a48"], COOL: ["#6fe0f4", "#6fe0f4"], PORT: ["#ffffff", "#ffffff"], SUMP: ["#ffffff", "#ffffff"], FAN: ["#ffffff", "#ffffff"], WINDOW: ["#ffffff", "#ffffff"], GAUGE: ["#ffffff", "#ffffff"], BACK: ["#ffffff", "#ffffff"],
  DRAIN: ["#7a6a78", "#2c2c48"], LEATHER: ["#a83a34", "#421a32"], SEAT: ["#2f7484", "#15304c"], RUST: ["#a85a3a", "#44223a"], AMBER: ["#ffaa40", "#b04e2a"], TEAL: ["#34a4a8", "#174a66"], RED: ["#e4463c", "#681c38"], CLEAR: ["#cfeaf0", "#6690ac"], CLOTH: ["#dccaa8", "#665870"], RUBBER: ["#262a38", "#0e1220"], STEP: ["#5c86a0", "#1c3650"],
};
// What stands on the floor: [x0, x1, z0, z1].
const STANDS = [[-4.8, 3.55, -5.5, -2.5], ...STOOLS.concat([-0.55]).map((x) => [x - 0.2, x + 0.2, STOOL_Z - 0.2, STOOL_Z + 0.2]), [-7.3, -2.5, 4.6, 5.5], [-7.3, -6.4, 3.2, 5.5], [-5.2, -4.3, 3.3, 4.2], [7.3, 8, 1.27, 2.23], [4.4, 5.0, -1.2, -0.6], [3.3, 3.9, 1.4, 2.0], [4.4, 7.2, -5.35, -4.7], [1.6, 8, 4.1, 5.5], [3.96, 5.0, -2.18, -2.08], ...BOOTHS.map((z) => [-8, -6.45, z - 1.1, z + 1.1])];

const HEAD = /* glsl */ `
  // The water behind a round of glass, \`q\` from its middle: two of the
  // surface's lines going across, what drifts in it, and the glass's shine.
  vec3 water(vec2 q, float id, float level) {
    float t = uClock * 0.7 + id * 2.3;
    float top = level + 0.09 * sin(q.x * 4.0 + t) + 0.05 * sin(q.x * 9.0 - t * 1.6);
    vec3 c = mix(${ink("#124a6c")}, ${ink("#2a9cbc")}, in_(q.y - top));
    c = mix(c, ${ink("#1a6a90")}, in_(q.y - top + 0.55 + 0.1 * sin(q.x * 5.0 - t)));
    c = mix(c, ${ink("#c4f6f4")}, in_(abs(q.y - top) - 0.05));
    for (int i = 0; i < 3; i++) {
      float f = float(i);
      vec2 b = vec2(sin(id * 5.0 + f * 2.1) * 0.55 + 0.05 * sin(t * 2.0 + f), fract(t * (0.11 + 0.04 * f) + f * 0.37) * 1.5 - 1.05);
      if (b.y < top - 0.08) c = mix(c, ${ink("#a4ecf0")}, in_(abs(length(q - b) - 0.07 - 0.02 * f) - 0.022));
    }
    c = mix(c, ${ink("#e6ffff")}, in_(max(abs(length(q) - 0.8) - 0.035, -min(-q.x - 0.25, q.y - 0.25))) * 0.8);
    return mix(c, ${ink("#0a1c30")}, in_(0.93 - length(q)));
  }
`;
const GLSL = /* glsl */ `
  float highWater = 1.32 + 0.05 * noise(vec2(p.x * 1.3, 4.0));
  if (k == ${K.WALL}) {
    // Tiles, the station's, up to where a person could reach; over them
    // concrete. Dark and stained under the line the water left.
    bare = true;
    float up = in_(2.02 - p.y);
    float row = floor(p.y / 0.16);
    float g = max(seam(p.x + 0.16 * mod(row, 2.0), 0.32, 0.006), seam(p.y, 0.16, 0.006)) * far_(px, 0.16) * (1.0 - up);
    float tone = 0.16 * hash12(vec2(row, floor((p.x + 0.16 * mod(row, 2.0)) / 0.32))) * (1.0 - up);
    lit *= 1.0 - tone;
    dim *= 1.0 - tone;
    float gone_ = step(0.955, hash12(vec2(floor((p.x + 0.16 * mod(row, 2.0)) / 0.32), row + 7.0))) * (1.0 - up);
    lit = mix(lit, ${ink("#1c3c54")}, max(g, gone_));
    dim = mix(dim, ${ink("#0c1a2e")}, max(g, gone_));
    float cap = in_(abs(p.y - 2.05) - 0.04);
    lit = mix(lit, ${ink("#d6703c")}, cap);
    dim = mix(dim, ${ink("#5c2434")}, cap);
    float wet = in_(p.y - highWater);
    lit = mix(lit, lit * vec3(0.62, 0.74, 0.74), wet);
    dim = mix(dim, dim * vec3(0.7, 0.86, 0.84), wet);
    float mark = in_(abs(p.y - highWater) - 0.013);
    lit = mix(lit, ${ink("#8fc4bc")}, mark * 0.8);
    dim = mix(dim, ${ink("#2f5a6c")}, mark * 0.8);
    float run = step(0.64, noise(vec2(p.x * 2.6, p.y * 0.3))) * step(0.5, noise(vec2(p.x * 11.0, 2.0))) * up;
    lit *= 1.0 - 0.2 * run;
    dim *= 1.0 - 0.22 * run;
    float s = seam(p.x, 1.85, 0.008) * up;
    lit *= 1.0 - 0.4 * s;
    dim *= 1.0 - 0.4 * s;
  } else if (k == ${K.FLOOR}) {
    // Plate, a tread stamped on it, wet here and there, worn to the bar.
    bare = true;
    vec2 id = floor(p / vec2(1.6, 1.1));
    float gap = max(seam(p.x, 1.6, 0.01), seam(p.y, 1.1, 0.01));
    vec2 c = p / 0.13;
    float odd = mod(floor(c.x) + floor(c.y), 2.0);
    vec2 u = fract(c) - 0.5;
    float tread = in_((odd > 0.5 ? bar(u, vec2(-0.25), vec2(0.25), 0.075) : bar(u, vec2(-0.25, 0.25), vec2(0.25, -0.25), 0.075)) * 0.13) * far_(px, 0.13);
    float d = length((p - vec2(${SUMP[0].toFixed(2)}, ${SUMP[1].toFixed(2)})) * vec2(0.8, 1.0)) + 0.32 * noise(p * 2.6);
    vec3 base = mix(${ink("#16283e")}, ${ink("#28465e")}, in_(d - 3.9));
    base = mix(base, ${ink("#47708a")}, in_(d - 2.45));
    float crew = length(p - vec2(-4.75, 3.75)) + 0.25 * noise(p * 4.0);
    base = mix(base, ${ink("#7a4a4c")}, in_(crew - 1.35));
    float board = length((p - vec2(6.6, -2.4)) * vec2(1.0, 0.6)) + 0.3 * noise(p * 3.0);
    base = mix(base, ${ink("#3a5470")}, in_(board - 1.2));
    lit = base * (1.0 - 0.13 * hash12(id));
    lit = mix(lit, lit * 1.32, tread * (1.0 - 0.6 * step(0.55, noise(p * 1.3))));
    lit = mix(lit, lit * 0.42, gap);
    // What is wet gives back the sign and the ring, in bars.
    float pool = in_(0.72 - noise(p * 1.1 + 9.0));
    float bars = step(0.55, noise(vec2(p.x * 1.4, p.y * 9.0 + 0.4 * sin(uClock * 0.8 + p.x))));
    lit = mix(lit, mix(${ink("#122a44")}, p.y < 0.2 ? ${ink("#c4583c")} : ${ink("#3a93ac")}, bars * 0.55), pool * 0.7);
    lit = mix(lit, ${ink("#0a1424")}, 0.78 * ${shadeOf(STANDS, [SUMP[0], SUMP[1]])});
    own = true;
  } else if (k == ${K.CEILING}) {
    bare = true;
    float s = max(seam(p.x, 1.85, 0.012), seam(p.y, 0.9, 0.008));
    dim *= 1.0 - 0.4 * s;
    float drip = step(0.7, noise(p * 1.9));
    dim *= 1.0 - 0.2 * drip;
    on = 0.0;
    caught = 0.35;
  } else if (k == ${K.TRIM} || k == ${K.STEP}) {
    float wear = step(0.7, noise(p * 6.0));
    lit = mix(lit, ${ink("#a85a3a")}, wear * 0.55);
    dim = mix(dim, ${ink("#3a2238")}, wear * 0.55);
    if (k == ${K.STEP} && n.y > 0.7) { float g = max(in_(0.022 - abs(fract(p.x / 0.055) - 0.5) * 0.055), 0.0) * far_(px, 0.055); lit = mix(lit, lit * 0.5, g); dim = mix(dim, dim * 0.6, g); }
  } else if (k == ${K.COPPER}) {
    // Sheet copper: green where the water got to it, a hard shine across.
    float green = in_(0.69 - noise(p * vec2(4.2, 3.4) + 2.0));
    lit = mix(lit, ${ink("#4aa08c")}, green * 0.8);
    dim = mix(dim, ${ink("#1f4c5c")}, green * 0.8);
    float shine = in_(abs(fract((p.x * 0.8 + p.y * 0.5) * 0.9) - 0.5) - 0.045) * step(0.3, noise(p * 3.0 + 5.0));
    lit = mix(lit, ${ink("#ffb47a")}, shine * 0.75);
    dim = mix(dim, ${ink("#8a3c40")}, shine * 0.7);
  } else if (k == ${K.BRASS}) {
    lit = mix(lit, ${ink("#fff0c4")}, in_(abs(dot(n, normalize(vec3(0.2, 0.8, 0.5))) - 0.86) - 0.07));
  } else if (k == ${K.TOP}) {
    // Old boat's planks under varnish, rings where glasses stood.
    float g = seam(p.y, 0.155, 0.004) * far_(px, 0.155);
    float grain = step(0.6, noise(p * vec2(3.0, 42.0)));
    lit = mix(lit, ${ink("#d87a44")}, grain * 0.5);
    lit *= 1.0 - 0.4 * g;
    dim *= 1.0 - 0.4 * g;
    vec2 cell = floor(p / 0.6);
    vec2 c = (cell + 0.3 + 0.4 * vec2(hash12(cell), hash12(cell + 5.0))) * 0.6;
    float ring_ = in_(abs(length(p - c) - 0.042) - 0.004) * step(0.45, hash12(cell + 9.0));
    lit = mix(lit, ${ink("#5c2430")}, ring_ * 0.7);
    if (n.y > 0.7) { float s = in_(abs(fract(p.x * 0.31 + p.y * 0.5) - 0.5) - 0.06); lit = mix(lit, ${ink("#ffc890")}, s * 0.6); }
  } else if (k == ${K.PIC}) {
    own = true;
    lit = pic(p) * mix(${ink("#4a6a8c")}, ${ink("#fff0dc")}, on);
  } else if (k == ${K.GLOW}) {
    own = true;
    glow = 0.85;
    lit = pic(p) * (1.05 + 0.3 * in_(abs(fract(p.y * 3.0 + uClock * 0.07) - 0.5) - 0.01));
    lit *= 1.0 - 0.45 * step(0.975, fract(sin(floor(uClock * 6.0)) * 71.3)) * step(0.4, p.x);
  } else if (k == ${K.SIGN}) {
    lit = pic(p);
    if (max(lit.r, max(lit.g, lit.b)) < 0.06) discard;
    own = true;
    glow = 0.95;
    // (The D has been going since the spring.)
    lit *= 1.12 - 0.7 * step(0.485, p.x) * step(p.x, 0.545) * step(0.9, fract(sin(floor(uClock * 8.0)) * 43.7));
  } else if (k == ${K.LAMP} || k == ${K.NEON} || k == ${K.COOL}) {
    own = true;
    glow = 1.0;
    if (k == ${K.NEON}) lit = mix(lit, ${ink("#ffd8c0")}, in_(0.72 - dot(n, normalize(uCam - vWorld))));
  } else if (k == ${K.PORT}) {
    own = true;
    glow = 0.8;
    float id = floor((p.x + 5.0) / 10.0);
    lit = water(vec2(p.x - id * 10.0, p.y), id, 0.32);
  } else if (k == ${K.WINDOW}) {
    // The water outside, a pier or two in it, somebody's lamp going by.
    own = true;
    glow = 0.75;
    lit = mix(${ink("#0e3856")}, ${ink("#165a7c")}, in_(abs(p.x + 0.12 * p.y - 0.15) - 0.34 - 0.05 * noise(vec2(p.y * 3.0, uClock * 0.3))));
    lit = mix(lit, ${ink("#2a86a4")}, in_(abs(p.x + 0.12 * p.y - 0.15) - 0.13 - 0.04 * noise(vec2(p.y * 4.0, uClock * 0.4))));
    for (int i = 0; i < 3; i++) { float x = -0.72 + 0.62 * float(i); lit = mix(lit, ${ink("#0a2238")}, in_(max(abs(p.x - x) - 0.07, abs(p.y + 0.1) - 0.95))); lit = mix(lit, ${ink("#0a2238")}, in_(max(abs(p.y - 0.42) - 0.045, abs(p.x) - 0.99))); }
    float go = fract(uClock * 0.045) * 3.4 - 1.7;
    vec2 d = p - vec2(go, -0.18 + 0.07 * sin(uClock * 0.6));
    lit = mix(lit, ${ink("#3f9cb4")}, in_(max(abs(d.y) - 0.05 - 0.32 * d.x, max(-d.x, d.x - 0.7))) * 0.75);
    lit = mix(lit, ${ink("#071626")}, in_(min(length((d + vec2(0.17, 0.0)) * vec2(0.55, 1.0)) - 0.085, bar(d, vec2(-0.3, 0.0), vec2(-0.46, 0.05 * sin(uClock * 5.0)), 0.025))));
    lit = mix(lit, ${ink("#fff0b8")}, in_(length(d) - 0.05));
    for (int i = 0; i < 7; i++) { float f = float(i); vec2 b = vec2(fract(f * 0.37 + 0.02 * sin(uClock + f)) * 1.8 - 0.9, fract(uClock * (0.03 + 0.008 * f) + f * 0.23) * 2.0 - 1.0); lit = mix(lit, ${ink("#9ee4ec")}, in_(abs(length(p - b) - 0.022 - 0.006 * mod(f, 3.0)) - 0.006)); }
    lit = mix(lit, ${ink("#d4fbfa")}, in_(max(abs(length(p) - 0.86) - 0.018, -min(p.x - 0.25, p.y - 0.2))) * 0.7);
  } else if (k == ${K.SUMP}) {
    // A grille; the water under it, lit from below; its bars over that.
    own = true;
    glow = 0.7;
    vec2 q = p * ${SUMP[2].toFixed(2)};
    float t = uClock * 0.5;
    float w = noise(q * 2.4 + vec2(t, -t * 0.6)) + 0.5 * noise(q * 5.0 - vec2(t * 0.8, t)) - 0.75;
    lit = mix(${ink("#11506e")}, ${ink("#25a0b8")}, in_(-w - 0.02));
    lit = mix(lit, ${ink("#b8f8f0")}, in_(abs(w) - 0.03));
    float bars = max(in_(abs(fract(q.x / 0.11) - 0.5) * -0.11 + 0.036), in_(abs(fract(q.y / 0.44) - 0.5) * -0.44 + 0.196));
    float ribs = in_(min(abs(length(q) - 0.75) - 0.03, min(abs(q.x), abs(q.y)) - 0.04));
    lit = mix(lit, ${ink("#1a3248")}, bars * mix(0.55, 1.0, far_(px * ${SUMP[2].toFixed(2)}, 0.11)));
    lit = mix(lit, ${ink("#4f7c94")}, ribs);
  } else if (k == ${K.FAN}) {
    // Five blades and a light behind them.
    own = true;
    glow = 0.6;
    float r = length(p);
    float a = atan(p.y, p.x) + uClock * 1.9 + r * 0.7;
    lit = mix(${ink("#ff9a4c")}, ${ink("#c4502e")}, step(0.62, r));
    float blade = (abs(fract(a / 6.2831853 * 5.0) - 0.5) - 0.31) * r * 1.25;
    lit = mix(lit, ${ink("#141a30")}, in_(min(blade, r - 0.19)));
    lit = mix(lit, ${ink("#3a3048")}, in_(max(blade + 0.05, r - 0.9)) * step(0.2, r));
    lit = mix(lit, ${ink("#f4ba5c")}, in_(r - 0.09));
    lit = mix(lit, ${ink("#0c1324")}, in_(0.94 - r));
  } else if (k == ${K.GAUGE}) {
    own = true;
    glow = 0.7;
    float r = length(p);
    float a = atan(p.x, p.y);
    lit = ${ink("#ffecc8")};
    lit = mix(lit, ${ink("#f0664a")}, in_(max(abs(r - 0.72) - 0.1, abs(a - 1.75) - 0.5)));
    lit = mix(lit, ${ink("#28324a")}, in_(max(abs(r - 0.78) - 0.07, (abs(fract(a * 3.0) - 0.5) - 0.06) * 0.3)) * step(abs(a), 2.3));
    float to = 0.9 + 0.12 * sin(uClock * 1.3) + 0.05 * sin(uClock * 7.0);
    lit = mix(lit, ${ink("#28324a")}, in_(min(bar(p, vec2(0.0), 0.72 * vec2(sin(to), cos(to)), 0.035), r - 0.12)));
  } else if (k == ${K.BACK}) {
    // The light behind the bottles, in three steps up from each shelf.
    own = true;
    glow = 0.9;
    float h = fract((p.y - 1.16) / 0.6);
    lit = mix(${ink("#ffc468")}, ${ink("#f4823c")}, in_(0.3 - h + 0.03 * noise(p * 6.0)));
    lit = mix(lit, ${ink("#b44430")}, in_(0.68 - h + 0.04 * noise(p * 5.0)));
  } else if (k == ${K.DRAIN}) {
    float s = max(seam(p.y, 0.8, 0.01), step(0.74, noise(p * vec2(5.0, 1.6))) * 0.6);
    lit *= 1.0 - 0.35 * s;
    dim *= 1.0 - 0.3 * s;
    float patch_ = step(0.6, noise(p * 2.1 + 8.0));
    lit = mix(lit, ${ink("#94706a")}, patch_ * 0.6);
  } else if (k == ${K.LEATHER} || k == ${K.SEAT}) {
    float crack = step(0.8, noise(p * vec2(8.0, 19.0)));
    lit = mix(lit, lit * 1.35, crack * 0.7);
    dim *= 1.0 - 0.25 * step(0.62, noise(p * 3.4));
    float s = seam(p.x, 0.46, 0.006) * far_(px, 0.46);
    lit *= 1.0 - 0.35 * s;
    dim *= 1.0 - 0.35 * s;
  } else if (k == ${K.AMBER} || k == ${K.TEAL} || k == ${K.CLEAR}) {
    // Glass: light through it as well as on it.
    dim = mix(dim, lit, in_(0.5 - abs(dot(n, normalize(uCam - vWorld)))) * 0.55);
    lit = mix(lit, ${ink("#fff6e0")}, in_(abs(p.x - 0.22) - 0.035));
  } else if (k == ${K.RUBBER}) bare = true;
`;

export function createLowTide(scene, shared, { at, reduced = false }) {
  const here = ([x, y, z]) => [at[0] + x, at[1] + y, at[2] + z];
  const clock = { value: 0 };
  const paint = new THREE.CanvasTexture(drawLowTide());
  paint.anisotropy = 8;
  paint.minFilter = THREE.LinearMipmapLinearFilter;
  const uniforms = { ...shared, uSheet: { value: paint }, uClock: clock };
  const room = new THREE.Mesh(standIn(FACES), roomPaint({
    name: "low_tide",
    kinds: KINDS,
    paint: PAINT,
    uniforms,
    head: HEAD,
    glsl: GLSL,
    lamps: [
      { at: here([SUMP[0], 2.95, SUMP[1]]), reach: 7 },
      { at: here([-0.6, 2.6, -2.2]), reach: 5 },
      { at: here([-4.75, 2.0, 3.75]), reach: 3.6 },
      { at: here([5.6, 3.5, -1.2]), reach: 5 },
    ],
    neons: [
      { at: here([-0.6, 2.9, -2.0]), reach: 5.2, hex: "#ff6e44", most: 0.5 },
      { at: here([SUMP[0], 0.1, SUMP[1]]), reach: 4.4, hex: "#2fb4cc", most: 0.5 },
      { at: here([6.9, 1.3, 1.75]), reach: 3, hex: "#ff7a48", most: 0.55 },
      { at: here([-4.75, 2.5, 4.7]), reach: 2.8, hex: "#3ab4d0", most: 0.4 },
    ],
  }));
  room.material.side = THREE.DoubleSide;
  const flat = (x0, x1, z0, z1, y, hex, most, seed) => ({ pts: [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]].map(here), hex, most, seed });
  // (A lamp's light in the air, as two sheets that cross.)
  const cone = (x, z, top, low, wide, hex, most) => [[1, 0], [0, 1]].map(([a, b]) => ({ pts: [[x - a * wide * 0.3, top, z - b * wide * 0.3], [x + a * wide * 0.3, top, z + b * wide * 0.3], [x + a * wide, low, z + b * wide], [x - a * wide, low, z - b * wide]].map(here), hex, most, shape: "sheet" }));
  const smoke = (x, y, z, seed) => ({ pts: [[x - 0.12, y, z], [x + 0.12, y, z], [x + 0.12, y + 0.95, z], [x - 0.12, y + 0.95, z]].map(here), hex: "#c4d8e4", most: 0.4, shape: "smoke", seed });
  const glow = roomGlow([
    flat(-4.6, 3.6, -2.5, -0.7, 0.02, "#ff6a3c", 0.24, 2),
    flat(5.6, 7.6, 0.6, 2.9, 0.021, "#ff7a48", 0.32, 5),
    flat(5.9, 7.9, -4.5, -0.4, 0.02, "#4a9cc4", 0.2, 9),
    ...BOOTHS.map((z, i) => flat(-6.6, -5.1, z - 0.9, z + 0.9, 0.022, i === 1 ? "#40b8d0" : "#ff7a48", 0.26, 3 + i)),
    ...BOOTHS.flatMap((z) => cone(-7.2, z, 1.56, 0.76, 0.32, "#ffb45c", 0.2)),
    ...cone(-4.75, 3.75, 2.04, 0.48, 0.72, "#ffb45c", 0.15),
    smoke(-4.87, 0.5, 3.63, 1),
    smoke(-6.95, 0.77, BOOTHS[0] + 0.16, 4),
  ], uniforms, "low_tide_glow");
  const off = housed(scene, [room, glow]);
  const people = [
    createFigure(scene, shared, bartenderOf({ at: here([-0.6, 2.9, -2.2]), hex: "#ff7a50" }), { at: here([-0.55, 0, -3.62]), faces: 0, reduced }),
    createFigure(scene, shared, folkOf({ at: here([-0.6, 2.9, -2.6]), hex: "#ff7a50" }, () => { const { x, y, z } = shared.uCam.value; return [x - at[0], y - at[1], z - at[2]]; }), { at, reduced }),
  ];
  const making = lowTideRoom(at);
  let made = false;
  return {
    meshes: [room, glow, ...people.flatMap((p) => p.meshes)],
    make() {
      if (made) return people.every((p) => p.make());
      const step = making.next();
      if (step.done) arrived(step.value, room);
      made = Boolean(step.done);
      return false;
    },
    update(is) {
      room.visible = glow.visible = is && made;
      if (!reduced) clock.value = shared.uTime.value % 3600;
      for (const p of people) p.update(is);
    },
    dispose() {
      for (const p of people) p.dispose();
      off();
      paint.dispose();
    },
  };
}
