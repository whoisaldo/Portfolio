// src/world/kabuki.js: Kabuki Market, Watson: the street market every edge
// runner buys at. A gatehouse over the main road with its name on it and a ring
// of screens going round on top; EdgeNet, Gun-O-Rama, KNJ's and the rest of
// them under tiled roofs to either side.
//
// The street round it is green (cel-key.js), so this is all the other way:
// amber lamps, red paint, pink along the eaves. Flat paint in two values and a
// line of ink, as everything drawn here is.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { pot } from "./cel-paint.js";
import { FACES, arrived, standIn } from "./stand-in.js";
import { CUTS, SHEET, drawKabuki } from "./kabuki-paint.js";
import { K, KINDS, kabukiModel } from "./kabuki-model.js";
import { GATE, RING, STALLS, WALL, nearIt, seenFrom } from "./kabuki-places.js";
import { createFolk } from "./kabuki-people.js";

// By night in the light and out of it; by day.
const PAINT = {
  TILE: ["#4a5670", "#232a42", "#7f8a8e"], NEON: ["#ff4fa0", "#ff4fa0", "#ff7ab4"], WALL: ["#a8281f", "#4a1020", "#b8402e"], TEAL: ["#1f7f80", "#0e3444", "#3a9490"],
  STEEL: ["#3a4258", "#171b2c", "#5a646c"], UNDER: ["#5a2a2c", "#2a1420", "#9a7a6c"], SIGN: ["#ffffff", "#ffffff", "#ffffff"], RING: ["#ffffff", "#ffffff", "#ffffff"],
  TARP: ["#c8402c", "#6a1c20", "#c8402c"], WOOD: ["#9a6238", "#4a2a24", "#a87a4e"], FRONT: ["#7a4a30", "#35202a", "#8a6a4a"], BACK: ["#ffb45a", "#ffb45a", "#b88a5a"],
  GOODS: ["#ffffff", "#ffffff", "#ffffff"], TANK: ["#3fc8e8", "#3fc8e8", "#5fc0d0"], PAPER: ["#ffe6b8", "#ffe6b8", "#f2e6cc"], RED: ["#ff3f2a", "#ff3f2a", "#d8382a"],
  BULB: ["#fff0c8", "#fff0c8", "#fff6e0"], CABLE: ["#0a0c16", "#0a0c16", "#1c1f28"], CURTAIN: ["#bff0e0", "#5aa89a", "#c8e6dc"],
};
const vec = (c) => `vec3(${c.map((v) => v.toFixed(5)).join(", ")})`;
const ink = (hex) => vec(pot(hex));
const INK = ink("#080a16");
const f = (v) => v.toFixed(4);
const cutOf = (name) => {
  const [x, y, w, h] = CUTS[name];
  return `vec4(${[x / SHEET, 1 - (y + h) / SHEET, w / SHEET, h / SHEET].map(f).join(", ")})`;
};
const TARPS = [["#d8402c", "#6a1c20"], ["#2f6fa0", "#152c50"], ["#2f8a7a", "#123c44"], ["#e8a02c", "#7a4420"], ["#e2d6bc", "#7a6a68"], ["#3a5ab0", "#1a2454"], ["#8a3f9a", "#3a1c50"]];

// What is behind each trade (TRADES' order): a kind of back (0 shelves, 1 a
// kitchen with its pots hung up and steaming, 2 a wall of screens, 3 a printed
// curtain), its light and its shade.
const BACKS = [[0, "#ffb84a", "#b0441c"], [2, "#6fe0ff", "#143a68"], [0, "#62dcb0", "#12463e"], [1, "#ff9a5a", "#9a2c1c"], [0, "#f2cc94", "#6e3a28"], [3, "#3f8fd0", "#153a78"], [1, "#ffd26a", "#b05a1e"],
  [3, "#d8321e", "#6e1420"], [0, "#cfe06a", "#4a7a32"], [2, "#ff7ac0", "#5a1660"], [2, "#ac9aff", "#2a2068"], [3, "#ffc83a", "#b06a1a"], [0, "#ffffff", "#ffffff"], [3, "#7a3aa8", "#34164e"]];

const VERTEX = /* glsl */ `
  attribute float aKind;
  attribute vec2 aAt;
  attribute float aInk;
  uniform float uClock;
  varying float vKind;
  varying vec2 vAt;
  varying float vInk;
  varying vec3 vWorld;
  varying vec3 vN;
  void main() {
    vKind = aKind;
    vAt = aAt;
    vInk = aInk;
    vec3 p = position;
    // Paper moves in the wind a train or a truck leaves.
    if (aKind > ${f(K.PAPER - 0.5)} && aKind < ${f(K.RED + 0.5)} && p.y > 2.0) p.xz += (1.0 - aAt.y) * 0.05 * vec2(sin(uClock * 1.3 + p.z * 0.7), sin(uClock * 1.7 + p.x));
    vWorld = p;
    vN = normal;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
const FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform sampler2D uSheet;
  uniform float uClock;
  varying float vKind;
  varying vec2 vAt;
  varying float vInk;
  varying vec3 vWorld;
  varying vec3 vN;
  const vec3 LIT[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][0])).join(", ")});
  const vec3 SHADE[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][1])).join(", ")});
  const vec3 DAY[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][2])).join(", ")});
  const vec3 TARP_[${TARPS.length}] = vec3[](${TARPS.map((t) => ink(t[0])).join(", ")});
  const vec3 TARPD[${TARPS.length}] = vec3[](${TARPS.map((t) => ink(t[1])).join(", ")});
  const vec3 BACKHI[${BACKS.length}] = vec3[](${BACKS.map((b) => ink(b[1])).join(", ")});
  const vec3 BACKLO[${BACKS.length}] = vec3[](${BACKS.map((b) => ink(b[2])).join(", ")});
  const float BACKKIND[${BACKS.length}] = float[](${BACKS.map((b) => b[0].toFixed(1)).join(", ")});
  float in_(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }
  float far_(float px, float every) { return 1.0 - smoothstep(0.2, 0.5, px / every); }
  vec3 pic(vec2 uv) { vec3 c = texture2D(uSheet, uv).rgb; return pow(c, vec3(2.2)); }

  // A stall's kitchen: pots on the range below, pans and ladles hung from a
  // rail over whoever cooks, and flat steam going up between them.
  vec3 kitchen(vec2 q, vec3 hi, vec3 lo, float px) {
    const vec3 IRON = ${ink("#2a1a26")};
    vec3 c = mix(lo, hi, step(q.y, 2.02 + 0.1 * step(0.5, fract(q.x * 0.8 + 0.2))));
    vec2 tile = abs(fract(q / 0.17) - 0.5) * 0.17;
    c = mix(c, lo, in_(0.079 - max(tile.x, tile.y)) * 0.45 * far_(px, 0.17));
    // Steam: two flat tones, a new drawing eight times a second.
    float t = floor(uClock * 8.0) / 8.0;
    float rise = q.y - 1.35;
    float w = q.x + 0.14 * sin(q.y * 3.1 - t * 1.4) + 0.06 * sin(q.y * 7.3 - t * 2.3);
    float puff = abs(fract(w / 1.15 + 0.5) - 0.5) * 1.15 - 0.09 - 0.12 * rise - 0.05 * sin(q.y * 11.0 - t * 3.0);
    puff = max(puff, rise - 1.25 - 0.2 * sin(w * 4.0));
    c = mix(c, mix(hi, ${ink("#fff2d8")}, 0.45), in_(puff));
    c = mix(c, ${ink("#fff2d8")}, in_(puff + 0.07) * 0.85);
    // The rail, and what hangs on it: a pan, a pot, a ladle.
    float n = floor(q.x / 0.4);
    float h = hash12(vec2(n, 8.0));
    vec2 b = vec2((fract(q.x / 0.4) - 0.5) * 0.4, q.y - 2.52);
    float drop = 0.2 + 0.1 * hash12(vec2(n, 3.0));
    float r = h < 0.45 ? 0.125 : h < 0.75 ? 0.115 : 0.075;
    vec2 e = b + vec2(0.0, drop + r);
    float hung = h > 0.45 && h < 0.75 ? max(abs(e.x) - 0.118, abs(e.y) - 0.095) : length(e) - r;
    hung = min(hung, max(abs(b.x) - 0.014, max(b.y, -b.y - drop - 0.02)));
    c = mix(c, IRON, in_(hung));
    c = mix(c, hi, in_(max(hung + 0.02, abs(e.x + r * 0.55) - 0.013)) * far_(px, 0.05));
    c = mix(c, IRON, in_(abs(q.y - 2.53) - 0.018));
    // The range, and three great pots of stock on it.
    vec2 g = vec2((fract(q.x / 0.8 + 0.1) - 0.5) * 0.8, q.y - 1.3);
    float pot = max(abs(g.x) - 0.25, max(-g.y - 0.3, g.y - 0.3));
    pot = min(pot, max(abs(g.x) - 0.275, abs(g.y - 0.3) - 0.022));
    c = mix(c, ${ink("#5a5268")}, in_(pot));
    c = mix(c, IRON, in_(max(pot, 0.02 - g.x)));
    c = mix(c, IRON, in_(q.y - 1.0));
    return c;
  }
  // A wall of screens: each a picture in three flat colours, changed every
  // few seconds, no two at once.
  vec3 screens(vec2 q, vec3 hi, vec3 lo, float px) {
    vec2 size = vec2(0.66, 0.46);
    vec2 g = vec2(q.x + 0.33, q.y - 0.36) / size;
    vec2 id = floor(g);
    vec2 s = (fract(g) - 0.5) * size;
    float h = hash12(id + 3.0);
    float n = hash12(id + floor(uClock * 0.22 + h));
    vec3 a = n < 0.3 ? hi : n < 0.55 ? ${ink("#ff4f9a")} : n < 0.75 ? ${ink("#ffd23a")} : lo * 1.4;
    vec3 on = mix(lo, ${ink("#0c1026")}, 0.35);
    float kind = fract(n * 7.0);
    // Bars, a line that climbs, a face, a big round mark, lines of text.
    if (kind < 0.24) on = mix(on, a, in_(max(abs(fract(s.x / 0.09) - 0.5) * 0.09 - 0.03, s.y + 0.15 - 0.3 * hash12(vec2(floor(s.x / 0.09), n)))));
    else if (kind < 0.44) { on = mix(on, a, in_(s.y - 0.1 * sin(s.x * 13.0 + n * 9.0) - 0.05 * sin(s.x * 31.0))); on = mix(on, ${ink("#f4fbff")}, in_(abs(s.y - 0.1 * sin(s.x * 13.0 + n * 9.0) - 0.05 * sin(s.x * 31.0)) - 0.012)); }
    else if (kind < 0.64) {
      on = a;
      vec2 f = s - vec2(0.06, 0.0);
      on = mix(on, ${ink("#141226")}, in_(min(length((f - vec2(0.0, 0.05)) / vec2(1.0, 1.2)) - 0.125, max(abs(f.x) - 0.2 + max(f.y + 0.13, 0.0), f.y + 0.1))));
      on = mix(on, ${ink("#ffd8bc")}, in_(length((f - vec2(0.02, 0.01)) / vec2(1.0, 1.3)) - 0.08));
      on = mix(on, ${ink("#141226")}, in_(max(abs(f.x) - 0.08, abs(f.y - 0.02) - 0.016)));
    } else if (kind < 0.8) { on = mix(on, a, in_(abs(length(s) - 0.12) - 0.032)); on = mix(on, ${ink("#f4fbff")}, in_(length(s) - 0.045)); }
    else on = mix(on, a, in_(max(abs(fract(s.y / 0.075) - 0.5) * 0.075 - 0.018, s.x + 0.24 - 0.46 * hash12(vec2(floor(s.y / 0.075), n)))));
    float rim = max(abs(s.x) - 0.295, abs(s.y) - 0.195);
    on = mix(on, ${ink("#0a0c18")}, 1.0 - in_(rim));
    // (A lead hangs down between some of them.)
    on = mix(on, hi * 0.8, in_(abs(s.x - 0.314) - 0.006) * step(0.55, h) * far_(px, 0.05));
    return on;
  }
  // A printed curtain on its pole, its folds cut hard, slit where they come
  // and go; what is on it is the trade's: waves, flames, checks, diamonds.
  vec3 curtain(vec2 q, float trade, vec3 hi, vec3 lo) {
    const vec3 PALE = ${ink("#fff0cc")};
    float fold = fract(q.x / 0.42 + 0.07 * sin(q.y * 1.7));
    float dark_ = step(0.66 + 0.05 * sin(q.y * 4.0 + q.x), fold);
    float mark;
    vec3 of_ = PALE;
    if (trade == 5.0) {
      // Waves, scale over scale.
      float row = floor(q.y / 0.17);
      float d = 1e3;
      for (int i = 0; i < 2; i++) {
        float y = row - float(i);
        vec2 s = vec2((fract(q.x / 0.52 + 0.5 * mod(y, 2.0)) - 0.5) * 0.52, q.y - y * 0.17);
        float r = length(s);
        if (r < 0.27) { d = min(abs(r - 0.245) - 0.017, min(abs(r - 0.165) - 0.015, r - 0.07)); if (i == 1 || r < 0.27) break; }
      }
      mark = d;
    } else if (trade == 7.0) {
      // Three tongues of fire, one in another, to each width of cloth.
      vec2 s = vec2((fract(q.x / 0.84) - 0.5) * 0.84, q.y - 1.72);
      float x = abs(s.x + 0.05 * sin(s.y * 9.0));
      mark = max(x - 0.3 * sqrt(max(1.0 - s.y / 0.72, 0.0)) * smoothstep(-0.18, 0.2, s.y), -s.y - 0.1);
      float in2 = max(x - 0.17 * sqrt(max(1.0 - s.y / 0.42, 0.0)) * smoothstep(-0.14, 0.12, s.y), -s.y - 0.06);
      of_ = mix(${ink("#ffb43a")}, PALE, in_(in2));
    } else if (trade == 11.0) {
      // Checks, and a plain disc over the middle of them.
      vec2 s = (fract(q / 0.46) - 0.5) * 0.46;
      float r = length(q - vec2(0.0, 1.95));
      mark = max((s.x * s.y > 0.0 ? -1.0 : 1.0) * min(min(abs(s.x), abs(s.y)), 0.23 - max(abs(s.x), abs(s.y))), 0.44 - r);
      mark = min(mark, r - 0.36);
      of_ = mix(${ink("#d8321e")}, PALE, in_(r - 0.36));
    } else {
      // Diamonds, one in another.
      vec2 s = (fract(vec2(q.x / 0.46, q.y / 0.62)) - 0.5) * vec2(0.46, 0.62);
      float d = abs(s.x) / 0.23 + abs(s.y) / 0.31;
      mark = max(d - 0.86, 0.5 - d) * 0.2;
      mark = min(mark, (d - 0.24) * 0.2);
      of_ = ${ink("#ffc23a")};
    }
    vec3 c = mix(hi, of_, in_(mark));
    c = mix(c, mix(lo, of_ * vec3(0.5, 0.34, 0.42), in_(mark)), dark_);
    // Its slits, its hem, the dark behind; the pole and its rings.
    float slit = abs(fract(q.x / 0.84 + 0.5) - 0.5) * 0.84 - 0.012 - 0.03 * max(1.9 - q.y, 0.0);
    c = mix(c, lo * 0.3, max(in_(max(slit, q.y - 1.9)), in_(q.y - 1.16)));
    c = mix(c, ${ink("#3a1c24")}, in_(abs(q.y - 2.74) - 0.026));
    c = mix(c, ${ink("#ffd88a")}, in_(abs(length(vec2((fract(q.x / 0.21) - 0.5) * 0.21, q.y - 2.72)) - 0.042) - 0.01));
    return c;
  }

  void main() {
    int k = int(floor(vKind + 0.5));
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
    float sun = sunOut(vWorld);
    vec2 p = vAt;
    float px = max(length(dFdx(p)), length(dFdy(p)));
    float side = vWorld.x < 0.0 ? -1.0 : 1.0;
    float lit = sun > 0.5 ? step(0.12, dot(n, uSunTo)) : step(0.25, dot(n, normalize(vec3(-side * 0.55, 0.45, 0.7))));
    vec3 night = LIT[k];
    vec3 dim = SHADE[k];
    vec3 day = DAY[k];
    float glow = 0.3;
    bool own = false; // drawn whole below: neither lit nor lined
    bool bare = false; // no line round it
    if (k == ${K.TILE}) {
      // Rolls of tile down the slope, their ends in courses across it.
      bare = true;
      float roll = fract(p.x / 0.34);
      float course = fract(p.y / 0.42 + 0.5 * step(0.5, fract(p.x / 0.68)) * 0.0);
      float edge = max(in_(abs(roll - 0.5) * 0.34 - 0.045) * -1.0 + 1.0, 0.0);
      float ridge = 1.0 - in_(0.105 - abs(roll - 0.5) * 0.34);
      float on = far_(px, 0.34);
      lit = mix(0.45, step(0.5, roll) * ridge + 0.0, on);
      float dark_ = max(in_(abs(roll - 0.02) * 0.34 - 0.02), in_(abs(course - 0.5) * 0.42 - 0.018) * 0.8) * on;
      night = mix(night, ${ink("#151a2e")}, dark_);
      dim = mix(dim, ${ink("#10142a")}, dark_);
      day = mix(day, ${ink("#4a545c")}, dark_);
      // Pink off the neon under its lip, and the lanterns' amber.
      float low = in_(p.y - 0.34 - 0.08 * step(0.5, fract(p.x * 0.7)));
      night = mix(night, ${ink("#a8407a")}, low * 0.7 * (1.0 - dark_));
      dim = mix(dim, ${ink("#5a2050")}, low * 0.7);
      lit = max(lit, step(edge, -1.0));
    } else if (k == ${K.NEON}) {
      own = true;
      glow = 1.0;
      // (One length of it in ten has a fault: it dips, slowly.)
      float len = floor((vWorld.x + vWorld.z) / 2.6);
      float bad = step(0.9, hash12(vec2(len, 3.0))) * step(0.55, fract(sin(floor(uClock * 2.5) + len) * 43.7));
      night *= mix(1.15, 0.35, bad);
    } else if (k == ${K.WALL}) {
      // Red boards between dark posts, a lattice window in each bay.
      vec2 q = vec2(abs(n.z) > 0.5 ? vWorld.x : vWorld.z - ${f(GATE.z)}, vWorld.y);
      float bay = fract(q.x / 1.9) - 0.5;
      float base = q.y > 13.0 ? 13.45 : 9.95;
      float win = max(abs(bay) * 1.9 - 0.72, abs(q.y - base - 0.55) - 0.55);
      float w = in_(win);
      vec2 g = vec2(bay * 1.9 / 0.24, (q.y - base) / 0.22);
      float bars = max(in_(abs(fract(g.x) - 0.5) * 0.24 - 0.02), in_(abs(fract(g.y) - 0.5) * 0.22 - 0.02)) * far_(px, 0.24);
      float post = in_(0.86 - abs(bay) * 1.9);
      night = mix(night, ${ink("#3a0c18")}, post);
      dim = mix(dim, ${ink("#240812")}, post);
      vec3 room = hash12(vec2(floor(q.x / 1.9), base)) > 0.25 ? ${ink("#ffb04a")} : ${ink("#7a3a1c")};
      room = mix(room, ${ink("#2a0c12")}, bars);
      night = mix(night, room, w);
      dim = mix(dim, room, w);
      day = mix(day, ${ink("#3a2420")}, max(w, post * 0.8));
      glow = mix(0.3, 0.7, w);
    } else if (k == ${K.UNDER}) {
      bare = true;
      // Lit from below, warm, rafters across it.
      vec2 q = vWorld.xz;
      float raft = in_(abs(fract((abs(n.x) + abs(vWorld.x) > 11.0 ? q.y : q.x) / 0.8) - 0.5) * 0.8 - 0.09) * far_(px, 0.8);
      lit = 1.0;
      night = mix(night, ${ink("#7a3c30")}, raft);
      day = mix(day, ${ink("#c09a84")}, raft);
      if (vWorld.y > 18.0) {
        // Under the ring: ribs to the mast, a hoop of neon, lamps by the rim.
        vec2 c = vWorld.xz - vec2(0.0, ${f(GATE.z)});
        float r = length(c);
        float turn = atan(c.x, c.y) / 6.28319;
        float rib = in_(abs(fract(turn * 20.0) - 0.5) * r * 0.314 - 0.05);
        night = mix(mix(${ink("#4a1c2c")}, ${ink("#7a2f34")}, step(r, 3.3)), ${ink("#2a1020")}, max(rib, in_(abs(r - 4.35) - 0.05)));
        day = mix(${ink("#a06a5c")}, ${ink("#5a4440")}, rib);
        vec2 b = vec2((fract(turn * 30.0) - 0.5) * r * 0.2094, r - 4.72);
        float lamp = in_(length(b) - 0.13);
        float hoop = in_(abs(r - 3.0) - 0.075);
        night = mix(night, ${ink("#ff4fa0")}, hoop);
        night = mix(night, ${ink("#ffe6b0")}, lamp);
        glow = mix(0.3, 1.0, max(hoop, lamp));
      }
    } else if (k == ${K.SIGN} || k == ${K.GOODS} || k == ${K.RING}) {
      own = true;
      vec2 uv = p;
      if (k == ${K.RING}) {
        // The strip goes round, twice to a turn.
        const vec4 cut = ${cutOf("ring")};
        float u = p.x / ${f(Math.PI * RING.r)} + uClock * 0.012;
        night = pow(textureGrad(uSheet, cut.xy + vec2(clamp(fract(u), 0.002, 0.998), clamp(p.y, 0.02, 0.98)) * cut.zw, dFdx(p) * cut.zw / vec2(${f(Math.PI * RING.r)}, 1.0), dFdy(p) * cut.zw / vec2(${f(Math.PI * RING.r)}, 1.0)).rgb, vec3(2.2));
        night *= 1.0 - 0.16 * step(0.5, fract(p.y * 60.0)) * (1.0 - smoothstep(0.004, 0.012, px));
      } else night = pic(uv);
      glow = k == ${K.GOODS} ? 0.45 : 0.85;
      if (k == ${K.SIGN}) night *= 1.06;
      day = night * (k == ${K.GOODS} ? vec3(0.8) : vec3(0.72, 0.74, 0.78));
    } else if (k == ${K.TARP}) {
      bare = true;
      int c = int(floor((p.x + 50.0) / 100.0));
      float a = p.x - float(c) * 100.0;
      vec3 hi = TARP_[c];
      vec3 lo = TARPD[c];
      // Stripes on half of them; seams on all; a scalloped edge.
      if (p.y < 0.0 && -p.y > 0.17 + 0.08 * abs(sin(a * 9.0))) discard;
      float stripe = c == 0 || c == 3 || c == 5 ? step(0.5, fract(a / 0.62)) : 0.0;
      hi = mix(hi, ${ink("#f2e6cc")}, stripe);
      lo = mix(lo, ${ink("#8a7270")}, stripe);
      float sag = fract(a / 0.55 + 0.25 * sin(p.y * 2.0));
      // From under it, the lamps come through.
      if (gl_FrontFacing) { night = mix(lo, hi, 0.35); dim = lo; lit = step(0.72, sag) * step(0.0, p.y); if (p.y < 0.0) { night = hi; lit = 1.0; } }
      else { night = hi * 1.15; dim = mix(lo, hi, 0.55); lit = step(p.y, 1.5 + 0.12 * sin(a * 7.0)); glow = 0.6; }
      day = hi;
      if (sun > 0.5) lit = gl_FrontFacing ? 1.0 : 0.0;
      float e = abs(p.y) - 0.012;
      night = mix(night, lo * 0.6, in_(e) * far_(px, 0.06));
    } else if (k == ${K.WOOD} || k == ${K.FRONT}) {
      float grain = in_(abs(fract(vWorld.y / 0.21) - 0.5) * 0.21 - 0.006) * step(abs(n.y), 0.5) * far_(px, 0.21);
      if (k == ${K.FRONT}) {
        // Each its own front: boards, painted tin, a cloth hung over it.
        float s = hash12(vec2(floor(vWorld.z / 3.9), side));
        vec3 c = s > 0.7 ? ${ink("#2f6f74")} : s > 0.45 ? ${ink("#a83428")} : s > 0.25 ? ${ink("#c88a34")} : night;
        night = c;
        dim = c * vec3(0.36, 0.3, 0.44);
        day = c * 1.05;
        lit = max(lit, in_(abs(fract(vWorld.z / 0.44) - 0.5) * 0.44 - 0.12) * step(s, 0.7));
      }
      night = mix(night, ${INK}, grain * 0.8);
      dim = mix(dim, ${INK}, grain * 0.8);
      day = mix(day, day * 0.5, grain);
    } else if (k == ${K.BACK}) {
      // Each trade its own; the shelves have the light behind them, and what
      // is on them in its own shapes.
      own = true;
      glow = 0.55;
      float trade = floor((p.x + 50.0) / 100.0);
      vec2 q = vec2(p.x - trade * 100.0, p.y);
      vec3 hi = BACKHI[int(trade)];
      vec3 lo = BACKLO[int(trade)];
      float back_ = BACKKIND[int(trade)];
      if (back_ > 0.5) night = back_ < 1.5 ? kitchen(q, hi, lo, px) : back_ < 2.5 ? screens(q, hi, lo, px) : curtain(q, trade, hi, lo);
      else {
      night = mix(lo, hi, step(1.25, q.y + 0.18 * step(0.5, fract(q.x * 0.9))));
      float shelf = (q.y - 0.4) / 0.56;
      float row = floor(shelf);
      float up = fract(shelf) * 0.56;
      float cell = floor(q.x / 0.19 + row * 0.37);
      float kind_ = hash12(vec2(cell + trade * 3.0, row + 60.0));
      float h = 0.14 + 0.28 * hash12(vec2(cell, row + trade * 7.0));
      vec2 b = vec2((fract(q.x / 0.19 + row * 0.37) - 0.5) * 0.19, up);
      float half_ = mix(0.045, 0.082, hash12(vec2(cell, row + 40.0)));
      // A bottle, a jar with a lid, a stack of boxes, or just a box.
      float thing = kind_ < 0.34 ? min(max(abs(b.x) - 0.04, b.y - h * 0.6), max(abs(b.x) - 0.014, b.y - h))
        : kind_ < 0.55 ? max(length(max(abs(b - vec2(0.0, 0.11)) - vec2(0.045, 0.05), 0.0)) - 0.022, 0.0) + min(max(abs(b.x) - 0.066, abs(b.y - 0.11) - 0.07), 0.0)
        : max(abs(b.x) - half_, b.y - h);
      float shows = in_(thing) * step(0.0, row) * step(0.12, hash12(vec2(cell + 9.0, row)));
      float hue = hash12(vec2(cell, row + 20.0));
      vec3 of_ = hue > 0.8 ? ${ink("#c8342c")} : hue > 0.62 ? ${ink("#2f7f7a")} : hue > 0.45 ? lo * 1.5 : ${ink("#2a1420")};
      // Its label, and the light down one edge of it.
      float label = max(abs(b.x + 0.005) - 0.026, abs(b.y - h * (kind_ < 0.34 ? 0.34 : 0.5)) - 0.035);
      of_ = mix(of_, ${ink("#f2dcae")}, in_(label) * step(kind_, 0.8) * far_(px, 0.03));
      of_ = mix(of_, hi, in_(b.x + (kind_ < 0.34 ? 0.036 : kind_ < 0.55 ? 0.058 : half_ - 0.008)) * 0.7 * far_(px, 0.03));
      night = mix(night, of_, shows);
      if (trade == 0.0 || trade == 4.0) {
        // Where they cook: what there is and what it costs, on paper along the top.
        float n_ = floor(q.x / 0.3);
        float hang = 2.18 + 0.14 * hash12(vec2(n_, 5.0));
        vec2 s = vec2(fract(q.x / 0.3) - 0.5, q.y);
        float slip = max(abs(s.x) * 0.3 - 0.1, max(hang - s.y, s.y - 3.0));
        vec3 paper = mod(n_, 4.0) == 1.0 ? ${ink("#ffd23a")} : ${ink("#fff2d2")};
        float mark = max(abs(s.x * 0.3) - 0.045 * (0.5 + 0.5 * hash12(vec2(floor(s.y / 0.075), n_))), abs(fract(s.y / 0.075) - 0.5) * 0.075 - 0.022);
        mark = max(mark, max(hang + 0.07 - s.y, s.y - 2.9));
        paper = mix(paper, mod(n_, 4.0) == 1.0 ? ${ink("#b81c1c")} : ${ink("#3a1c24")}, in_(mark) * far_(px, 0.05));
        night = mix(night, paper, in_(slip));
      }
      night = mix(night, ${ink("#2a1420")}, in_(up - 0.045) * step(0.0, row));
      }
      day = night * vec3(0.5, 0.52, 0.56);
    } else if (k == ${K.TANK}) {
      own = true;
      glow = 0.7;
      vec2 q = vec2(vWorld.z, vWorld.y - 1.42);
      night = mix(${ink("#1f7fb0")}, ${ink("#5fe0f0")}, step(0.3, q.y + 0.05 * sin(q.x * 9.0 + uClock)));
      for (int i = 0; i < 3; i++) {
        float t = uClock * (0.12 + 0.05 * float(i)) + float(i) * 2.1 + floor(q.x / 1.1);
        vec2 c = vec2(mod(q.x, 1.1) - 0.55 - 0.36 * sin(t), q.y - 0.16 - 0.14 * float(i) - 0.02 * sin(t * 5.0));
        float way = cos(t) > 0.0 ? 1.0 : -1.0;
        c.x *= way;
        float fish = min(length(c / vec2(1.0, 0.5)) - 0.075, max(abs(c.x + 0.1) - 0.04, abs(c.y) - 0.045 * step(c.x, -0.06) * (-c.x / 0.1)));
        night = mix(night, i == 1 ? ${ink("#ffd23a")} : ${ink("#ff5a34")}, in_(fish));
      }
      float rim = min(q.y, 0.66 - q.y);
      night = mix(night, ${ink("#0e2438")}, in_(rim - 0.035));
      day = night * 0.8;
    } else if (k == ${K.PAPER} || k == ${K.RED}) {
      own = true;
      glow = 0.9;
      if (vWorld.y > 1.0) {
        // Brightest at the waist; ribs; and on the paper ones a red mark.
        float belly = 1.0 - abs(p.y - 0.45) * 1.3;
        night = k == ${K.PAPER} ? mix(${ink("#f0a850")}, ${ink("#fff0cc")}, step(0.42, belly)) : mix(${ink("#b81c1c")}, ${ink("#ff5a34")}, step(0.5, belly));
        if (k == ${K.PAPER}) {
          const vec4 cut = ${cutOf("lantern")};
          float mark = 1.0 - textureGrad(uSheet, cut.xy + vec2(fract(p.x * 2.0), clamp(p.y, 0.01, 0.99)) * cut.zw, dFdx(p) * vec2(2.0, 1.0) * cut.zw, dFdy(p) * vec2(2.0, 1.0) * cut.zw).r;
          night = mix(night, ${ink("#d8321e")}, smoothstep(0.35, 0.65, mark));
        }
        float rib = in_(abs(fract(p.y * 9.0) - 0.5) - 0.06) * far_(px, 0.11);
        night = mix(night, night * 0.62, rib);
        day = night * vec3(0.86, 0.88, 0.9);
      } else { own = false; night = ${ink("#c8302c")}; dim = ${ink("#5a1420")}; }
    } else if (k == ${K.BULB}) {
      own = true;
      glow = 1.0;
      night *= 1.1;
    } else if (k == ${K.CURTAIN}) {
      // A clinic's: green cloth in folds, a lamp and somebody behind it.
      own = true;
      glow = 0.55;
      vec2 q = vec2(p.x - 1200.0, p.y);
      float fold = fract(q.x / 0.34 + 0.08 * sin(q.y * 2.0));
      night = mix(${ink("#4fa893")}, ${ink("#b4f2dc")}, step(0.45, fold));
      float lamp = length((q - vec2(0.35, 1.5)) / vec2(1.0, 1.25)) - 0.95;
      night = mix(night, ${ink("#e8fff2")}, in_(lamp) * step(0.45, fold));
      float man = min(length(q - vec2(-0.1, 1.62)) - 0.13, max(abs(q.x + 0.1) - 0.24 + max(q.y - 1.2, 0.0) * 0.5, abs(q.y - 0.9) - 0.58));
      man = min(man, max(abs(q.y - 0.86) - 0.07, abs(q.x - 0.5) - 0.75));
      night = mix(night, ${ink("#1f5a54")}, in_(man));
      day = night * vec3(0.7, 0.74, 0.74);
    } else if (k == ${K.CABLE}) bare = true;
    vec3 dayDim = day * vec3(0.52, 0.54, 0.66);
    vec3 col = own ? night : mix(dim, night, lit);
    if (sun > 0.0) {
      vec3 d = own ? mix(day, day * vec3(1.02, 0.88, 0.8), duskOf()) : sunKept(mix(dayDim, day, lit), vWorld);
      col = mix(col, d, sun);
    }
    if (!own && !bare) {
      float e = fwidth(vInk);
      float w = max(0.012, e * 0.9);
      col = mix(col, ${INK}, (1.0 - smoothstep(w - e * 0.5, w + e * 0.5, vInk)) * (1.0 - smoothstep(0.1, 0.3, e)));
    }
    col = cityFog(col, vWorld, glow);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** What it throws: amber under every stall and out over the kerb, pink under
 *  the gatehouse; and what steams. Cards: kind, corners, a seed. */
function glowMesh(uniforms) {
  const cards = [];
  const flat = (kind, x0, x1, z0, z1, y, seed) => cards.push([kind, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], seed]);
  for (const { side, z, wide } of STALLS) {
    const [a, b] = [side * (WALL - 1.7), side * (WALL - 3.75)];
    flat(0, Math.min(a, b), Math.max(a, b), z - wide * 0.62, z + wide * 0.62, 0.17, z);
  }
  for (const side of [-1, 1]) for (let z = -382; z < -318; z += 13) flat(1, Math.min(side * 5.4, side * 10.2), Math.max(side * 5.4, side * 10.2), z - 6, z + 6.5, 0.03, z);
  for (const [x, z] of [[-6.4, -4.4], [6.1, -3.9], [-5.9, 4.6], [6.6, 4.2], [0.4, -4.8], [-0.5, 5]]) flat(2, x - 3.1, x + 3.1, GATE.z + z - 2.2, GATE.z + z + 2.2, 0.035, x);
  for (const { side, z, wide, trade } of STALLS) if (["knj", "noodles", "yakitori", "bunraku"].includes(trade)) {
    const x = side * (WALL - 1.02);
    const q = z + side * (wide / 2 - 0.47);
    cards.push([3, [[x, 1.9, q + side * -0.45], [x, 1.9, q + side * 0.45], [x, 3.3, q + side * 0.45], [x, 3.3, q + side * -0.45]], z]);
  }
  const data = { position: [], uv: [], aWhat: [] };
  const index = [];
  cards.forEach(([kind, pts, seed], i) => {
    pts.forEach((p, j) => {
      data.position.push(...p);
      data.uv.push(...[[0, 0], [1, 0], [1, 1], [0, 1]][j]);
      data.aWhat.push(kind, seed);
    });
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  for (const [name, size] of [["position", 3], ["uv", 2], ["aWhat", 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data[name], size));
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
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
      attribute vec2 aWhat;
      varying vec2 vC;
      varying vec2 vWhat;
      varying vec3 vWorld;
      void main() {
        vC = uv;
        vWhat = aWhat;
        vWorld = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform float uClock;
      varying vec2 vC;
      varying vec2 vWhat;
      varying vec3 vWorld;
      float in_(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), f.x), f.y);
      }
      void main() {
        int kind = int(vWhat.x + 0.5);
        float sun = sunOut(vWorld);
        vec2 q = vC * 2.0 - 1.0;
        vec3 c;
        float a;
        if (kind == 3) {
          // Steam: a puff over the pot, torn as it goes up; two tones of it.
          vec2 s = vec2(vC.x * 2.2 + vWhat.y, vC.y * 2.4 - uClock * 0.7);
          float puff = noise(s * 1.6) * 0.62 + noise(s * 3.7 + 5.0) * 0.38;
          float body = puff - 0.34 - 0.5 * vC.y - 0.55 * abs(q.x + 0.3 * sin(uClock * 0.6 + vC.y * 3.0) * vC.y) / (0.35 + 0.65 * vC.y);
          a = max(in_(-body - 0.06) * 0.34, in_(-body + 0.07) * 0.6) * smoothstep(0.0, 0.08, vC.y);
          c = mix(${ink("#ffe2b8")}, ${ink("#f2f4f4")}, sun);
          a *= mix(1.0, 0.7, sun);
        } else {
          vec2 w = vWorld.xz;
          float torn = noise(w * 1.7 + vWhat.y) * 0.3 + noise(w * 6.1) * 0.14 + noise(w * 17.0) * 0.06 - 0.26;
          float d = (kind == 0 ? max(abs(q.x), abs(q.y)) : length(q)) + torn;
          a = max(in_(d - 0.6), in_(d - 0.86) * 0.42);
          c = kind == 2 ? ${ink("#ff4f9a")} : ${ink("#ffa040")};
          a *= (kind == 0 ? 0.44 : kind == 1 ? 0.17 : 0.12) * (1.0 - sun * mix(1.0, 0.5, duskOf()));
        }
        if (a < 0.004) discard;
        vec3 col = cityFog(c, vWorld, 0.9);
        gl_FragColor = vec4(col * a, a * (kind == 3 ? 1.0 : 0.6));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.name = mesh.material.name = "kabuki_glow";
  mesh.renderOrder = 2;
  return mesh;
}

export function createKabuki(scene, shared, { reduced = false, reflectLayer = 2 } = {}) {
  const folk = createFolk(scene, shared, { reduced });
  const clock = { value: 0 };
  const paint = new THREE.CanvasTexture(drawKabuki());
  paint.anisotropy = 8;
  paint.minFilter = THREE.LinearMipmapLinearFilter;
  const market = new THREE.Mesh(standIn(FACES), new THREE.ShaderMaterial({ uniforms: { ...shared, uSheet: { value: paint }, uClock: clock }, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide }));
  market.name = market.material.name = "kabuki";
  const glow = glowMesh({ ...shared, uClock: clock });
  const meshes = [market, glow];
  for (const mesh of meshes) {
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    mesh.layers.enable(reflectLayer);
    scene.add(mesh);
  }
  const making = kabukiModel();
  let made = false;
  let shown = false;
  return {
    folk,
    /** What of it stands in the sun (daylight.js). */
    get casts() {
      return shown ? [market.geometry] : [];
    },
    meshes,
    /** `here`: its street is in, and it is nobody's film that is being shown. */
    update(here = true) {
      const { x, z } = shared.uCam.value;
      if (here && !made) {
        const step = making.next();
        if (step.done) arrived(step.value, market);
        made = Boolean(step.done);
      } else if (here) folk.make();
      shown = here && made;
      const seen = shown && seenFrom(x, z);
      if (!reduced) clock.value = shared.uTime.value % 3600;
      market.visible = seen;
      glow.visible = seen && nearIt(x, z);
      folk.update(seen && nearIt(x, z));
    },
    dispose() {
      folk.dispose();
      for (const mesh of meshes) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      paint.dispose();
    },
  };
}
