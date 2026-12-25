// src/world/inside/moon.js: the Moon: Lucy's braindance of it, where she takes
// David Martinez in "Like a Boy", and where she goes by herself in the end.
//
// Grey dust under a black sky, a crater's edge to sit on, and the Earth over it,
// as wide as three hands. A buggy with wheels to the waist, seen parked and then
// going (a plain of its own, whose ground runs past under it: moon-places.js).
// Shafts of light stand across it that belong to the braindance and not to the
// Moon: at the end, when it is the Moon, there are none.
import * as THREE from "three";
import { createHeroes } from "../heroes.js";
import { FACES, arrived, standIn } from "../stand-in.js";
import { createFigure } from "./figure.js";
import { build, housed, ink, roomGlow, roomPaint } from "./kit.js";
import { lucyOf } from "./lucy.js";
import { BOULDERS, FLAG, LANDER, PARKED, PLAIN, RIM, SEATS, SIT, WAITS } from "./moon-places.js";

const KINDS = ["SKY", "DUST", "ROCK", "RUN", "FRAME", "TYRE", "HOOD", "LAMP", "GREEN", "SEAT", "FOIL", "STEEL", "FLAG", "PACK"];
const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const PAINT = {
  SKY: ["#000000", "#000000"], DUST: ["#b3ab9b", "#3a3630"], ROCK: ["#aca494", "#2b2824"], RUN: ["#aca494", "#2b2824"], FRAME: ["#8fa0a8", "#28323a"], TYRE: ["#5d625e", "#191c1e"], HOOD: ["#a7b4b8", "#3a474f"], LAMP: ["#ffffff", "#ffffff"],
  GREEN: ["#3fae86", "#14443c"], SEAT: ["#4a4650", "#1b1a24"], FOIL: ["#e8b23a", "#6e4214"], STEEL: ["#b8bcc0", "#454b55"], FLAG: ["#e8e4da", "#8a8478"], PACK: ["#7d8a90", "#262f38"],
};
const SUN = [0.42, 0.4, 0.62]; // behind one's right shoulder, looking at the Earth
const EARTH = { way: [0.0, 0.5, -0.92], wide: 0.6 }; // radians across, half of it
const f = (v) => v.toFixed(4);
const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const roll = (i) => { const s = Math.sin(i * 91.7 + 4.3) * 43758.5453; return s - Math.floor(s); };

/** How high the ground is. Nearly flat where one walks. */
export function height(x, z) {
  const bump = (cx, cz, r, h) => h * Math.max(0, 1 - ((x - cx) ** 2 + (z - cz) ** 2) / (r * r)) ** 2;
  const out = Math.max(0, Math.hypot(x / 1.25, (z - 4) / 0.8) - 21) / 20; // how far outside the walk
  const rough = 0.5 * Math.sin(x * 0.31 + 1.3) * Math.sin(z * 0.27) + 0.3 * Math.sin(x * 0.71 - z * 0.53);
  let y = 0.035 * Math.sin(x * 0.9) * Math.sin(z * 0.8 + 0.6) + Math.min(out, 1.6) * (1.1 + rough);
  // Hills to either side and behind; none before the Earth.
  if (z < 60) y += bump(-62, -18, 34, 11) + bump(66, -26, 38, 13) + bump(-40, 44, 26, 7) + bump(52, 42, 30, 8) + bump(-96, -70, 50, 16) + bump(110, -90, 52, 15);
  if (z > 60) y = 0.12 * rough + (Math.abs(z - 92) > 24 ? (Math.abs(z - 92) - 24) * 0.12 : 0) + bump(-90, 150, 44, 15) + bump(80, 156, 50, 18) + bump(0, 170, 40, 12);
  // Over the edge: down, and then a floor that runs to the horizon.
  const over = RIM - 0.3 + 0.5 * Math.sin(x * 0.42) + 0.22 * Math.sin(x * 1.3 + 1) - z;
  if (Math.abs(x) < 34 && over > 0) y = Math.min(y, 0.02 - 5.2 * Math.min(1, over / 3.2) ** 0.8);
  else if (over > 0) y -= Math.min(5.2, over * 0.5) * Math.max(0, 1 - (Math.abs(x) - 34) / 20);
  return y;
}

function* moonModel(at) {
  const m = build(at);
  // The sky, a ball round all of it.
  m.ball([0, 0, 20], [420, 420, 420], K.SKY, 28, 16);
  yield;
  // The ground: fine where one is, coarser out.
  const lines = (from, to, near, far, edge) => {
    const out = [from];
    while (out.at(-1) < to) out.push(Math.min(to, out.at(-1) + (Math.abs(out.at(-1)) < edge ? near : far)));
    return out;
  };
  const xs = lines(-190, 190, 0.8, 8, 26);
  const zs = [...lines(-190, -26, 8, 8, 0), ...lines(-26, 24, 0.8, 0.8, 90).slice(1), ...lines(24, 210, 6, 6, 0).slice(1)];
  let n = 0;
  for (let j = 0; j + 1 < zs.length; j++) {
    for (let i = 0; i + 1 < xs.length; i++) {
      const c = [[xs[i], zs[j + 1]], [xs[i + 1], zs[j + 1]], [xs[i + 1], zs[j]], [xs[i], zs[j]]].map(([x, z]) => [x, height(x, z), z]);
      m.quad(c, K.DUST, c.map(([x, , z]) => [x, z]));
    }
    if (++n % 6 === 0) yield;
  }
  // Boulders: lumps with their corners knocked off.
  const boulder = (x, z, r, k, seed) => {
    const y = height(x, z);
    const lean = (roll(seed + 3) - 0.5) * 0.5;
    const ring = (u_, v) => { const u = u_ % 9; const q = 0.72 + 0.5 * roll(seed * 7.1 + u * 3.7 + v * 11.3); const [w, h] = [[1.12, -0.15], [1.02, 0.3], [0.8, 0.66], [0.36, 0.92]][v]; return [x + (Math.cos((u / 9) * Math.PI * 2) * q * w + lean * h) * r, y + r * h * (0.8 + 0.35 * roll(seed + u * 5.3 + v)), z + Math.sin((u / 9) * Math.PI * 2) * q * w * r * 0.85]; };
    for (let v = 0; v < 3; v++) for (let u = 0; u < 9; u++) { m.quad([ring(u + 1, v), ring(u, v), ring(u, v + 1), ring(u + 1, v + 1)], k); }
    for (let u = 1; u < 8; u++) m.quad([ring(0, 3), ring(u + 1, 3), ring(u, 3), ring(0, 3)], k);
  };
  BOULDERS.forEach(([x, z, r], i) => boulder(x, z, r, K.ROCK, i + 1));
  for (let i = 0; i < 26; i++) boulder(-60 + roll(i) * 120, -30 - roll(i + 50) * 70, 0.8 + 2.6 * roll(i + 90) ** 2, K.ROCK, i + 20);
  for (let i = 0; i < 22; i++) { const z = PLAIN.at[2] + (i % 2 ? 1 : -1) * (3.4 + 15 * roll(i + 7)); boulder(-40 + (i * 80) / 22 + roll(i) * 3, z, 0.18 + 0.75 * roll(i + 31) ** 2, K.RUN, i + 60); }
  yield;
  for (const { at: [x, , z] } of [PARKED, PLAIN]) buggy(m, x, height(x, z), z);
  yield;

  // ---- what somebody left: the bottom half of a lander, and a flag
  const [lx, , lz] = LANDER.at;
  const ly = height(lx, lz);
  const eight = (r, y) => Array.from({ length: 8 }, (_, i) => [lx + r * Math.cos(((i + 0.5) / 8) * Math.PI * 2), ly + y, lz + r * Math.sin(((i + 0.5) / 8) * Math.PI * 2)]);
  const [low, high] = [eight(1.75, 1.0), eight(1.75, 2.35)];
  for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; m.face([low[j], low[i], high[i], high[j]], i % 2 ? K.FOIL : K.PACK); }
  m.face([...high].reverse(), K.STEEL);
  m.face(low, K.FOIL);
  m.tube([[lx, ly + 1.0, lz, 0.3], [lx, ly + 0.45, lz, 0.55]], 0.5, K.STEEL, 14);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    m.tube([[lx + c * 1.6, ly + 2.1, lz + s * 1.6], [lx + c * 2.75, ly + 0.2, lz + s * 2.75]], 0.07, K.FOIL, 8);
    for (const q of [-0.5, 0.5]) m.tube([[lx + Math.cos(a + q) * 1.7, ly + 1.1, lz + Math.sin(a + q) * 1.7], [lx + c * 2.5, ly + 0.6, lz + s * 2.5]], 0.035, K.STEEL, 6);
    m.tube([[lx + c * 2.78, ly + 0.02, lz + s * 2.78, 0.4], [lx + c * 2.78, ly + 0.12, lz + s * 2.78, 0.44], [lx + c * 2.78, ly + 0.2, lz + s * 2.78, 0.12]], 0.4, K.FOIL, 12);
  }
  for (let i = 0; i < 6; i++) m.tube([[lx + 2.05, ly + 0.4 + i * 0.3, lz + 0.42 + 0.1 * i * 0.2], [lx + 2.05, ly + 0.4 + i * 0.3, lz + 0.95]], 0.022, K.STEEL, 5);
  const [fx, fz] = FLAG;
  const fy = height(fx, fz);
  m.tube([[fx, fy, fz], [fx + 0.03, fy + 2.1, fz]], 0.018, K.STEEL, 6);
  m.tube([[fx + 0.03, fy + 2.08, fz], [fx + 1.12, fy + 2.1, fz]], 0.012, K.STEEL, 5);
  const wave = (u) => [fx + 0.04 + u * 1.08, fz + 0.05 * Math.sin(u * 9)];
  for (let i = 0; i < 9; i++) { const [a, b] = [wave(i / 9), wave((i + 1) / 9)]; m.quad([[a[0], fy + 1.42, a[1]], [b[0], fy + 1.42, b[1]], [b[0], fy + 2.08, b[1]], [a[0], fy + 2.08, a[1]]], K.FLAG, [[i / 9, 0], [(i + 1) / 9, 0], [(i + 1) / 9, 1], [i / 9, 1]]); }
  return m.done();
}

/** The buggy: a cage of pipe on four wheels as high as one's waist, its nose to
 *  +x, two seats side by side in it, two white lamps, green crates on its roof. */
function buggy(m, x, y, z) {
  const P = (a, b, c) => [x + a, y + b, z + c];
  const pipe = (pts, r = 0.032, k = K.FRAME) => m.tube(pts.map((p) => P(...p)), r, k, 7);
  for (const [wx, s] of [[1.32, 1], [1.32, -1], [-1.25, 1], [-1.25, -1]]) {
    const c = s * 1.18;
    // Tread to tread; the hub let into it, five bolts.
    m.tube([P(wx, 0.62, c - s * 0.3), P(wx, 0.62, c - s * 0.24), P(wx, 0.62, c + s * 0.18), P(wx, 0.62, c + s * 0.25)].map((p, i) => [...p, [0.5, 0.62, 0.62, 0.5][i]]), 0.62, K.TYRE, 20);
    m.tube([P(wx, 0.62, c + s * 0.2), P(wx, 0.62, c + s * 0.262)], 0.3, K.HOOD, 12);
    m.tube([P(wx, 0.62, c + s * 0.255), P(wx, 0.62, c + s * 0.3)], 0.09, K.FRAME, 8);
    pipe([[wx, 0.62, c - s * 0.3], [wx * 0.86, 0.7, s * 0.45]], 0.05);
    pipe([[wx * 0.98, 0.74, c - s * 0.32], [wx * 0.8, 1.22, s * 0.5]], 0.06, K.GREEN); // the spring
  }
  // The tub, the nose, a grille, a rail before it.
  m.block(P(-1.5, 0.56, -0.62), P(0.75, 0.66, 0.62), K.HOOD);
  m.face([P(0.7, 1.12, 0.52), P(1.72, 0.86, 0.4), P(1.72, 0.86, -0.4), P(0.7, 1.12, -0.52)], K.HOOD);
  m.face([P(1.72, 0.52, 0.4), P(1.72, 0.52, -0.4), P(1.72, 0.86, -0.4), P(1.72, 0.86, 0.4)], K.PACK);
  for (const s of [1, -1]) m.face(s > 0 ? [P(0.7, 0.58, 0.52), P(1.72, 0.52, 0.4), P(1.72, 0.86, 0.4), P(0.7, 1.12, 0.52)] : [P(1.72, 0.52, -0.4), P(0.7, 0.58, -0.52), P(0.7, 1.12, -0.52), P(1.72, 0.86, -0.4)], K.HOOD);
  for (let i = 0; i < 6; i++) m.block(P(1.72, 0.56, -0.3 + i * 0.11), P(1.735, 0.82, -0.26 + i * 0.11), K.FRAME, { lined: false });
  pipe([[1.86, 0.42, -0.72], [1.98, 0.62, -0.5], [1.98, 0.62, 0.5], [1.86, 0.42, 0.72]], 0.04);
  pipe([[1.98, 0.62, -0.3], [1.7, 0.9, -0.3]], 0.03);
  pipe([[1.98, 0.62, 0.3], [1.7, 0.9, 0.3]], 0.03);
  for (const s of [1, -1]) {
    m.block(P(1.5, 0.9, s * 0.52 - 0.16), P(1.68, 1.14, s * 0.52 + 0.16), K.FRAME, { sides: "xyYzZ" });
    m.quad([P(1.69, 0.925, s * 0.52 + 0.135), P(1.69, 0.925, s * 0.52 - 0.135), P(1.69, 1.115, s * 0.52 - 0.135), P(1.69, 1.115, s * 0.52 + 0.135)], K.LAMP);
    // The cage.
    pipe([[0.78, 1.1, s * 0.62], [0.36, 2.28, s * 0.56], [-1.1, 2.3, s * 0.56], [-1.5, 1.2, s * 0.62], [-1.5, 0.62, s * 0.62]], 0.036);
    pipe([[0.75, 0.62, s * 0.64], [0.78, 1.1, s * 0.62], [-1.5, 1.2, s * 0.62]], 0.03);
    pipe([[-0.55, 0.64, s * 0.64], [-0.62, 2.29, s * 0.56]], 0.03);
    // Seats: a pan and a back.
    m.block(P(SEATS.back - 0.2, 0.66, s * 0.29 - 0.24), P(SEATS.back + 0.32, 0.94, s * 0.29 + 0.24), K.SEAT);
    m.face([P(SEATS.back - 0.2, 0.94, s * 0.29 + 0.24), P(SEATS.back - 0.2, 0.94, s * 0.29 - 0.24), P(SEATS.back - 0.36, 1.66, s * 0.29 - 0.22), P(SEATS.back - 0.36, 1.66, s * 0.29 + 0.22)].reverse(), K.SEAT);
    m.face([P(SEATS.back - 0.26, 0.94, s * 0.29 + 0.24), P(SEATS.back - 0.26, 0.94, s * 0.29 - 0.24), P(SEATS.back - 0.42, 1.66, s * 0.29 - 0.22), P(SEATS.back - 0.42, 1.66, s * 0.29 + 0.22)], K.SEAT);
  }
  for (const [a, b] of [[0.36, 2.28], [-0.62, 2.29], [-1.1, 2.3], [0.78, 1.1]]) pipe([[a, b, -0.57], [a, b, 0.57]], 0.034);
  pipe([[0.54, 1.72, -0.59], [0.54, 1.72, 0.59]], 0.024);
  for (const s of [1, -1]) m.block(P(-0.98, 2.33, s * 0.3 - 0.25), P(0.1, 2.56, s * 0.3 + 0.25), K.GREEN);
  // The wheel, before the left-hand seat (its own left is -z).
  m.tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return P(0.36 + 0.1 * Math.cos(a), 1.3 + 0.16 * Math.cos(a), -0.27 + 0.18 * Math.sin(a)); }), 0.018, K.SEAT, 6);
  pipe([[0.36, 1.3, -0.27], [0.66, 1.0, -0.27]], 0.022, K.SEAT);
  // Behind: a pack, two bottles, a dish on a mast.
  m.block(P(-1.52, 0.68, -0.5), P(-1.02, 1.16, 0.5), K.PACK);
  for (const s of [0.22, -0.22]) m.tube([P(-1.62, 0.76, s), P(-1.62, 1.3, s)], 0.12, K.STEEL, 10);
  pipe([[-1.3, 2.3, 0.4], [-1.34, 3.0, 0.42]], 0.02);
  m.tube([[...P(-1.34, 3.0, 0.42), 0.04], [...P(-1.26, 3.08, 0.42), 0.26]], 0.2, K.STEEL, 14);
}

const GLSL = (at) => /* glsl */ `
  vec3 o_ = vWorld - vec3(${at.map(f).join(", ")});
  const vec3 SUN_ = vec3(${unit(SUN).map(f).join(", ")});
  bool plain = o_.z > 60.0;
  if (k == ${K.SKY}) {
    own = true;
    vec3 d = normalize(vWorld - uCam);
    // Brown-black, a little lighter toward the ground; stars.
    lit = mix(${ink("#050406")}, ${ink("#1a120e")}, smoothstep(0.55, -0.05, d.y));
    vec2 s = vec2(atan(d.x, -d.z) * 60.0, asin(clamp(d.y, -1.0, 1.0)) * 60.0);
    vec2 c = floor(s);
    vec2 q = fract(s) - 0.5 - 0.6 * (vec2(hash12(c), hash12(c + 7.0)) - 0.5);
    float big = hash12(c + 3.0);
    lit = mix(lit, mix(${ink("#8fb0d8")}, ${ink("#fff4e0")}, hash12(c + 9.0)), in_(length(q) - 0.03 - 0.05 * step(0.96, big)) * step(0.72, big));
    // The Earth: half of it in the night, its cities lit.
    const vec3 E = vec3(${unit(EARTH.way).map(f).join(", ")});
    const vec3 ER = vec3(${unit([-EARTH.way[2], 0, EARTH.way[0]]).map(f).join(", ")});
    vec3 EU = cross(ER, E);
    vec2 e = vec2(dot(d, ER), dot(d, EU)) / ${f(Math.sin(EARTH.wide))};
    float r = length(e);
    if (dot(d, E) > 0.0 && r < 1.16) {
      if (r < 1.0) {
        vec3 b = vec3(e, sqrt(max(1.0 - r * r, 0.0)));
        // Where on it: turned slowly, tipped over.
        float tip = 0.41;
        vec3 g = vec3(cos(tip) * b.x - sin(tip) * b.y, sin(tip) * b.x + cos(tip) * b.y, b.z);
        vec2 u = vec2(atan(g.x, g.z) + 0.9 + uClock * 0.0016, asin(clamp(g.y, -1.0, 1.0)));
        float land = noise(u * 2.1 + 3.0) * 0.55 + noise(u * 5.3) * 0.3 + noise(u * 13.0) * 0.15;
        // Weather: drawn out along the way it goes, and wound up here and there.
        vec2 w = u * vec2(3.2, 6.4) + 1.1 * vec2(noise(u * 3.1), noise(u * 3.1 + 5.0));
        float cloud = noise(w + 2.0 * noise(w * 0.7)) * 0.55 + noise(w * 2.7 + 9.0) * 0.28 + noise(w * 7.1) * 0.17;
        lit = mix(${ink("#0d1a26")}, ${ink("#16303f")}, step(0.44, land));
        lit = mix(lit, ${ink("#33281c")}, step(0.55, land));
        lit = mix(lit, ${ink("#4c3a24")}, step(0.62, land));
        lit = mix(lit, ${ink("#7d6846")}, step(0.55, cloud));
        lit = mix(lit, ${ink("#cdb88c")}, step(0.63, cloud));
        lit = mix(lit, ${ink("#f4e6c4")}, step(0.71, cloud));
        // The day comes in from below and to the right.
        float day_ = dot(b, normalize(vec3(0.34, -0.56, 0.6)));
        float dark_ = max(in_(day_ - 0.1 + 0.05 * (cloud - 0.5)), 0.55 * in_(day_ - 0.42 + 0.12 * (cloud - 0.5)));
        float city_ = step(0.86, noise(u * 90.0)) * step(0.45, noise(u * 9.0 + 2.0)) * step(0.53, land) * (1.0 - step(0.55, cloud));
        lit = mix(lit, lit * 0.2 + city_ * ${ink("#ffb45e")}, dark_);
        float glint = day_ + 0.05 * (cloud - 0.5) + 0.02 * noise(u * 40.0);
        lit = mix(lit, ${ink("#ffe9bd")}, max(in_(0.985 - glint) * 0.9, in_(0.945 - glint) * 0.35 * step(cloud, 0.63)));
        // And the air round its edge.
        lit = mix(lit, ${ink("#6fd0ee")}, in_(0.965 - r) * (0.35 + 0.65 * (1.0 - dark_)));
        lit = mix(lit, ${ink("#d8f8ff")}, in_(0.988 - r) * (1.0 - dark_));
      } else lit = mix(lit, ${ink("#2f86b0")}, (1.0 - smoothstep(1.0, 1.1, r)) * 0.5 * smoothstep(-0.9, 0.5, dot(normalize(e), vec2(0.5, -0.8))));
    }
    // What the braindance stands across it: long shafts, their edges in colours.
    if (uReal < 0.5) for (int i = 0; i < 5; i++) {
      float a = 0.62 + 0.05 * float(i);
      vec2 v = vec2(atan(d.x, -d.z), d.y);
      float along = v.x * cos(a) + v.y * sin(a);
      float off = -v.x * sin(a) + v.y * cos(a) - (float(i) * 0.33 - 0.62) - 0.012 * sin(uClock * 0.3 + float(i));
      float w_ = 0.006 + 0.012 * fract(float(i) * 0.37);
      vec3 hue = 0.55 + 0.45 * cos(6.2832 * (off / w_ * 0.22 + along * 0.9 + vec3(0.0, 0.33, 0.67)));
      lit = max(lit, mix(vec3(0.0), mix(hue, vec3(1.0, 0.94, 0.86), 0.55) * (r < 1.0 && dot(d, E) > 0.0 ? 0.3 : 0.55), in_(abs(off) - w_) * smoothstep(-0.3, 0.7, along + 0.4 * float(i - 2))));
      lit += in_(abs(off) - w_ * 3.2) * ${ink("#3a2a20")} * 0.35;
    }
  } else if (k == ${K.DUST} || k == ${K.ROCK} || k == ${K.RUN}) {
    bare = k == ${K.DUST};
    vec2 g = k == ${K.DUST} ? o_.xz + vec2(plain ? uDrive : 0.0, 0.0) : p;
    float l = dot(n, SUN_);
    if (k == ${K.DUST}) {
      // Holes of three sizes: each dark on the side the sun comes from, its far
      // lip bright.
      float dark_ = 0.0;
      float pale = 0.0;
      for (int i = 0; i < 3; i++) {
        float s = i == 0 ? 7.5 : i == 1 ? 2.3 : 0.62;
        if (px > s * 0.12) continue;
        vec2 c = floor(g / s);
        float has = step(0.52, hash12(c + float(i) * 13.0));
        float rr = s * (0.16 + 0.2 * hash12(c + 21.0));
        vec2 q = g - (c + 0.5 + 0.3 * (vec2(hash12(c + 2.0), hash12(c + 5.0)) - 0.5)) * s;
        float torn = 0.12 * (noise(g * 5.0 / s) - 0.5);
        float dd = length(q) / rr + torn;
        float side = dot(q / rr, normalize(SUN_.xz));
        dark_ = max(dark_, has * in_(dd - 1.0) * in_(0.28 - side - 0.3 * (1.0 - dd)));
        pale = max(pale, has * in_(abs(dd - 1.04) - 0.13) * step(side, -0.1));
      }
      // Chunks and ripples, and what is out of the light.
      float coarse = noise(g * 1.9) * 0.5 + noise(g * 4.7) * 0.32 + noise(g * 11.0) * 0.18;
      // (Far off its grain would only flicker.)
      coarse = mix(0.5, coarse, 1.0 - smoothstep(0.12, 0.4, px));
      on = in_(0.4 - l - 0.62 * (coarse - 0.5));
      lit = mix(lit, ${ink("#d9d1c0")}, max(pale, step(0.62, coarse) * 0.5));
      lit = mix(lit, ${ink("#857e70")}, step(coarse, 0.4) * 0.6);
      dim = mix(dim, ${ink("#25231f")}, step(coarse, 0.44));
      on *= 1.0 - dark_;
      // Over the edge, and far off, it goes to black and a few lit crowns.
      if (o_.y < -1.0) on *= step(0.5, coarse) * 0.8;
      if (!plain) {
        // Where they walked, from here to the edge and to the buggy; its wheels.
        for (int i = 0; i < 2; i++) {
          vec2 a = i == 0 ? vec2(1.5, 13.0) : vec2(5.2, 3.6);
          vec2 b = i == 0 ? vec2(4.9, 3.4) : vec2(0.6, ${f(RIM + 0.9)});
          vec2 dir = normalize(b - a);
          vec2 q = vec2(dot(g - a, dir), dot(g - a, vec2(-dir.y, dir.x)) + 0.12 * sin(dot(g - a, dir) * 0.7));
          float n_ = floor(q.x / 0.42);
          vec2 foot = vec2(q.x - (n_ + 0.5) * 0.42, q.y - (mod(n_, 2.0) - 0.5) * 0.26);
          float print = length(foot / vec2(0.15, 0.062)) - 1.0;
          float is = in_(print * 0.06) * step(0.0, q.x) * step(q.x, length(b - a));
          on = mix(on, step(0.5, fract(foot.x * 26.0)) * 0.5, is);
        }
        vec2 q = vec2(length(g - vec2(7.4, -26.8)) - 30.0, atan(g.x - 7.4, g.y + 26.8));
        float rut = abs(abs(q.x) - 1.18) - 0.24;
        on = mix(on, step(0.42, fract(q.y * 62.0 + 0.25 * sign(q.x) * abs(fract(q.x * 4.0) - 0.5))), in_(rut) * step(g.x, 7.4) * step(-0.62, q.y) * 0.85);
      } else {
        float rut = abs(abs(o_.z - ${f(PLAIN.at[2])}) - 1.18) - 0.24;
        on = mix(on, step(0.42, fract(g.x * 3.1 + 0.4 * abs(fract(o_.z * 4.0) - 0.5))), in_(rut) * step(o_.x, 1.3) * 0.85);
      }
      // Their shadows: what stands on it, long, away from the sun.
      vec2 s_ = -SUN_.xz / SUN_.y;
      ${BOULDERS.map(([x, z, r]) => `on *= 1.0 - in_(bar(o_.xz, vec2(${f(x)}, ${f(z)}), vec2(${f(x)}, ${f(z)}) + s_ * ${f(r * 0.8)}, ${f(r * 0.85)}) - 0.1 * noise(g * 6.0));`).join("\n      ")}
      for (int i = 0; i < 2; i++) {
        vec2 b = i == 0 ? vec2(${f(PARKED.at[0])}, ${f(PARKED.at[2])}) : vec2(${f(PLAIN.at[0])}, ${f(PLAIN.at[2])});
        for (int j = 0; j < 4; j++) {
          vec2 w = b + vec2(j < 2 ? 1.3 : -1.25, j % 2 == 0 ? 1.18 : -1.18);
          on *= 1.0 - in_(bar(o_.xz, w, w + s_ * 1.1, 0.42));
        }
        on *= 1.0 - in_(rect(o_.xz, b + s_ * 0.8, vec2(1.45, 0.66)));
        for (int j = 0; j < 3; j++) on *= 1.0 - in_(bar(o_.xz, b + vec2(0.36 - 0.75 * float(j), -0.56) + s_ * 2.28, b + vec2(0.36 - 0.75 * float(j), 0.56) + s_ * 2.28, 0.05));
      }
      on *= 1.0 - in_(length(o_.xz - vec2(${f(LANDER.at[0])}, ${f(LANDER.at[2])}) - s_ * 1.5) - 1.9);
      on *= 1.0 - in_(bar(o_.xz, vec2(${FLAG.map(f).join(", ")}), vec2(${FLAG.map(f).join(", ")}) + s_ * 2.0, 0.025));
    } else {
      bare = true;
      float torn = 0.7 * (noise(p * 3.0 + 9.0) - 0.5) + 0.3 * (noise(p * 9.0) - 0.5);
      on = in_(0.42 - l - torn);
      lit = mix(lit, ${ink("#d9d1c0")}, step(0.6, noise(p * 4.0)) * 0.5);
      lit = mix(lit, ${ink("#857e70")}, step(noise(p * 6.0 + 4.0), 0.36) * 0.6);
      dim = mix(dim, ${ink("#171512")}, step(0.55, noise(p * 5.0)));
    }
  } else {
    on = in_(0.12 - dot(n, SUN_));
    float grime = step(0.6, noise(p * 7.0 + 2.0));
    if (k == ${K.LAMP}) {
      own = true;
      glow = 1.0;
      lit = mix(${ink("#cfe8ff")}, ${ink("#ffffff")}, step(0.3, fract(p.x * 14.0)));
    } else if (k == ${K.TYRE}) {
      // Lugs round it, that run back as it goes.
      vec2 c = plain ? vec2(${f(PLAIN.at[0])}, ${f(PLAIN.at[2])}) : vec2(${f(PARKED.at[0])}, ${f(PARKED.at[2])});
      vec2 w = vec2(o_.x - c.x - (o_.x > c.x ? 1.32 : -1.25), o_.y - 0.64);
      float turn_ = atan(w.y, w.x) + (plain ? uDrive / 0.62 : 0.0);
      float lug = step(0.5, fract(turn_ * 3.18 + (abs(n.z) > 0.5 ? 0.0 : 0.6 * abs(fract(o_.z * 3.4) - 0.5))));
      lit = mix(lit, ${ink("#2c3030")}, lug);
      dim = mix(dim, ${ink("#0b0d0e")}, lug);
      lit = mix(lit, ${ink("#c4bcaa")}, step(0.62, noise(vec2(turn_ * 2.0, o_.z * 6.0))) * 0.6);
    } else if (k == ${K.FOIL}) {
      vec2 c = floor(p * 7.0 + 0.6 * vec2(noise(p * 5.0), noise(p * 5.0 + 4.0)));
      lit = mix(${ink("#c8862a")}, ${ink("#ffe28a")}, step(0.5, hash12(c)));
      dim = mix(${ink("#4a2a10")}, ${ink("#a8641c")}, step(0.72, hash12(c + 3.0)));
    } else if (k == ${K.FLAG}) {
      // Bleached white: whatever was on it, only its lines are left.
      own = true;
      lit = mix(${ink("#cfcabd")}, ${ink("#f2eee2")}, step(0.0, sin(p.x * 28.0)));
      lit = mix(lit, ${ink("#b8b2a4")}, in_(abs(fract(p.y * 6.0) - 0.5) - 0.2) * 0.35);
    } else {
      lit = mix(lit, ${ink("#c9c0ae")}, grime * step(o_.y, 1.4) * 0.5);
      dim = mix(dim, dim * 0.7, grime);
    }
    // The Earth's light, on what looks at it.
    dim = mix(dim, ${ink("#3f7f9c")}, in_(0.62 - dot(n, vec3(${unit(EARTH.way).map(f).join(", ")}))) * 0.6);
  }
`;

export function createMoon(scene, shared, { at, reduced = false }) {
  const here = ([x, y, z]) => [at[0] + x, at[1] + y, at[2] + z];
  const uClock = { value: 0 };
  const uDrive = { value: 0 };
  const uReal = { value: 0 };
  const uniforms = { ...shared, uSheet: { value: null }, uClock, uDrive, uReal };
  const material = roomPaint({ name: "moon", kinds: KINDS, paint: PAINT, uniforms, glsl: GLSL(at), head: "uniform float uDrive; uniform float uReal;", lamps: [] });
  // No air: nothing goes pale with how far off it is. And the plain runs.
  material.fragmentShader = material.fragmentShader.replace("col = cityFog(col, vWorld, glow);", "");
  material.vertexShader = `uniform float uDrive; uniform float uClock;\n${material.vertexShader}`.replace("vec4 w = modelMatrix * vec4(position, 1.0);", /* glsl */ `
        vec3 q_ = position;
        if (int(aKind + 0.5) == ${K.RUN}) q_.x = ${f(at[0])} + mod(q_.x - ${f(at[0])} + 40.0 - uDrive, 80.0) - 40.0;
        if (q_.z > ${f(at[2] + 60)} && int(aKind + 0.5) >= ${K.FRAME} && uDrive > 0.0) q_.y += ${jolt("uClock")};
        vec4 w = modelMatrix * vec4(q_, 1.0);`);
  material.side = THREE.DoubleSide;
  const room = new THREE.Mesh(standIn(FACES), material);
  // Light in the dust: before its lamps, and what its wheels throw up behind.
  const card = (pts, hex, most, shape, seed = 1) => ({ pts: pts.map(here), hex, most, shape, seed });
  const [px, , pz] = PLAIN.at;
  const glow = roomGlow([PLAIN].flatMap(({ at: [x, , z] }) => [-0.52, 0.52].map((s) => card([[x + 1.7, 0.95, z + s - 0.12], [x + 1.7, 1.12, z + s + 0.12], [x + 8, 1.7, z + s + 1.4], [x + 8, 0.12, z + s - 1.0]], "#eaf4ff", 0.05, "sheet")))
    .concat([-1.18, 1.18].flatMap((s) => [0, 1, 2].map((i) => card([[px - 1.6 - i * 1.2, 0.05, pz + s], [px - 3.6 - i * 1.6, 0.05, pz + s], [px - 3.8 - i * 1.6, 1.3 + i * 0.5, pz + s], [px - 1.4 - i * 1.2, 1.1 + i * 0.4, pz + s]], "#8f887a", 0.16 - 0.04 * i, "pool", i + 3 + s)))), uniforms, "moon_glow");
  glow.material.fragmentShader = glow.material.fragmentShader.replace("cityFog(vHex.rgb, vWorld, 0.9)", "vHex.rgb");
  const off = housed(scene, [room, glow]);
  const light = { moon: SUN, edge: { at: here([0, 40, -80]), hex: "#8fd8f4" }, has: [], not: ["strap"] };
  const rim = { ...light, at: here(SIT.at), faces: SIT.faces };
  // (He is a memory of himself there, at the end: her place is the empty one.)
  const alone = { ...rim, not: ["strap", "torsoL", "headL", "armLL", "foreLL", "armLR", "foreLR", "shinLL", "shinLR"] };
  const hers = { ...rim, not: ["strap", "torsoD", "headD", "armDL", "foreDL", "armDR", "foreDR", "shinDL", "shinDR"] };
  // In the buggy, both to the front: her hands on the wheel.
  const seats = (y) => ({ ...light, at: here([px + SEATS.back, SEATS.high + y, pz]), faces: Math.PI / 2, turns: { armLL: [-0.95, 0, 0.18], foreLL: [-0.5, 0, -0.35], armLR: [-0.95, 0, -0.18], foreLR: [-0.5, 0, 0.35], armDL: [-0.4, 0, 0.5], foreDL: [-1.2, 0, 0.2] } });
  const pair = createHeroes(scene, shared, { reduced, own: rim });
  pair.group.visible = false;
  const lucy = createFigure(scene, shared, lucyOf({ at: here([0, 30, -80]), hex: "#8fd8f4" }, { key: SUN }), { at: here(WAITS.at), faces: WAITS.faces, reduced });
  const making = moonModel(at);
  let made = false;
  let before = null;
  let last_ = false; // it is the Moon itself, and the last of it
  let since = 0; // seconds he has been looked at from close by
  return {
    meshes: [room, glow, pair.group, ...lucy.meshes],
    make() {
      if (made) return lucy.make();
      const step = making.next();
      if (step.done) arrived(step.value, room);
      made = Boolean(step.done);
      return false;
    },
    enter() {
      since = 0;
      before = null;
    },
    has: (id) => id !== "him" || !last_,
    /** At the end nobody has to press a key to come to him. */
    get reached() {
      return last_ && since >= 2.4 ? "him" : null;
    },
    update(is, { wants = null, story: { on = false, chapter = 0 } = {} } = {}) {
      for (const mesh of [room, glow]) mesh.visible = is && made;
      const last = on && chapter === 9;
      last_ = last;
      const rides = wants === "ride";
      const waits = wants === "him" && !last; // she, for him to sit down
      const sits = (wants === "sit" && !last) || waits || !on || (last && since < 2.4);
      lucy.update(is && on && !last && !rides && !sits);
      if (!is || !made) {
        pair.group.visible = false;
        return;
      }
      const now = shared.uTime.value;
      const dt = before === null ? 0 : Math.min(Math.max(now - before, 0), 0.1);
      before = now;
      if (!reduced) uClock.value = now % 3600;
      uReal.value = last ? 1 : 0;
      uDrive.value = rides ? (uDrive.value + dt * 7.5) % 8000 || 0.001 : 0;
      const { x, z } = shared.uCam.value;
      if (last && Math.hypot(x - at[0], z - at[2] - RIM) < 3.4) since += dt;
      pair.group.visible = rides || sits;
      if (!pair.group.visible) return;
      if (rides) {
        const y = joltAt(uClock.value);
        pair.stand(seats(y));
      } else pair.stand(last ? alone : waits ? hers : rim);
      pair.update();
    },
    dispose() {
      lucy.dispose();
      pair.dispose();
      off();
    },
  };
}
/** How the buggy rides: the same in the shader and out of it. */
function jolt(t) {
  return `(0.045 * sin(${t} * 9.1) + 0.03 * sin(${t} * 14.3 + 1.0) + 0.05 * max(sin(${t} * 2.3), 0.0))`;
}
const joltAt = (t) => 0.045 * Math.sin(t * 9.1) + 0.03 * Math.sin(t * 14.3 + 1) + 0.05 * Math.max(Math.sin(t * 2.3), 0);
