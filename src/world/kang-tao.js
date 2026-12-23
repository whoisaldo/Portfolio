// src/world/kang-tao.js: Kang Tao's tower, at the end of the corporate
// boulevard: "This is Kang Tao. This is intelligence."
//
// Smart guns are what they make, so that is what the building does: every few
// seconds a volley of white lines goes up its orange spine, each on a way of
// its own, and all of them come round to the one mark near the top. Flat
// paint in two values and a line of ink; orange, white, and the grey of the
// slabs, and nothing else.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { pot } from "./cel-paint.js";
import { K, KINDS, kangTaoModel } from "./kang-tao-model.js";
import { CUTS, SHEET, drawKangTao } from "./kang-tao-paint.js";
import { DOOR, PALMS, SPINE, TOWER, nearIt, place, seenFrom } from "./kang-tao-places.js";
import { FACES, arrived, standIn } from "./stand-in.js";
import { createGuards } from "./kang-tao-guards.js";

// By night in the light and out of it; by day.
const PAINT = {
  RIB: ["#2f3954", "#151b2e", "#59636c"], SPINE: ["#f2621c", "#a63410", "#e8672b"], ORANGE: ["#f2621c", "#8f2d10", "#e8672b"], GOLD: ["#ffc46a", "#ffc46a", "#c99a55"],
  STEEL: ["#2a324a", "#121727", "#4c555e"], HALL: ["#ffe6c4", "#ffe6c4", "#d8c8b0"], DARK: ["#1c2338", "#0d111e", "#3b434d"], WORD: ["#fff6ea", "#fff6ea", "#ffffff"],
  LINE: ["#ff7a2a", "#ff7a2a", "#ff7a2a"], SCREEN_GUN: ["#1a0c0c", "#1a0c0c", "#241414"], SCREEN_SAYS: ["#f2621c", "#f2621c", "#e8672b"], LAMP: ["#ffe2bd", "#ffe2bd", "#efe2cf"],
  TRUNK: ["#6b5a55", "#2a2434", "#a08a72"], FROND: ["#5f9a54", "#17393b", "#86a94a"],
};
const vec = (c) => `vec3(${c.map((v) => v.toFixed(5)).join(", ")})`;
const ink = (hex) => vec(pot(hex));
const INK = ink("#080a16");
const f = (v) => v.toFixed(4);
const cutOf = (name) => {
  const [x, y, w, h] = CUTS[name];
  return `vec4(${[x / SHEET[0], 1 - (y + h) / SHEET[1], w / SHEET[0], h / SHEET[1]].map(f).join(", ")})`;
};
const MARK = 104; // how high the volley's mark is
const GO = 47; // and where it starts

const VERTEX = /* glsl */ `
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
    vWorld = position;
    vN = normal;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;
const FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform sampler2D uSheet;
  uniform float uMotion;
  varying float vKind;
  varying vec2 vAt;
  varying float vInk;
  varying vec3 vWorld;
  varying vec3 vN;
  const vec3 LIT[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][0])).join(", ")});
  const vec3 SHADE[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][1])).join(", ")});
  const vec3 DAY[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][2])).join(", ")});
  float in_(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }
  float hard(float d, float w) { return clamp(0.5 - d / max(w, 1e-5), 0.0, 1.0); }
  // Stripes 'w' wide to a side, one every so many metres; how much of one
  // there is where they are too fine to draw.
  float stripes(float v, float every, float w) {
    float px = fwidth(v);
    float d = (abs(fract(v / every) - 0.5) * every - (every * 0.5 - w)) * -1.0;
    return mix(clamp(0.5 - d / max(px, 1e-5), 0.0, 1.0), 2.0 * w / every, smoothstep(0.25, 0.6, px / every));
  }
  // Something off the sheet; 'uv' within its cut.
  float off(vec4 cut, vec2 uv, vec2 dx, vec2 dy) {
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
    return smoothstep(0.32, 0.68, textureGrad(uSheet, cut.xy + clamp(uv, 0.004, 0.996) * cut.zw, dx * cut.zw, dy * cut.zw).r);
  }
  // One of a volley: from the origin to (0, 1), first out to a side of its
  // own and then round to the mark. 'p' across and along, 'go' how far on it
  // is; x of what comes back is the line's distance, y how old it is there.
  vec2 shot(vec2 p, float i, float go) {
    float s = clamp(p.y, 0.0, 1.0);
    float way = (fract(i * 0.618 + 0.21) - 0.5) * 2.0;
    float bend = way * sin(3.14159 * pow(s, 0.8)) * (1.0 - 0.35 * s) + 0.34 * sin(6.28318 * s + i * 2.1) * (1.0 - s) * s * 2.4;
    return vec2(abs(p.x - bend), go - p.y);
  }

  // The hall behind the door: pale stone, the name on an orange wall at the
  // end of it, what they make lit in niches down both sides.
  const float DEEP = 11.0;
  vec3 hall(vec3 o, vec3 d, float px, vec2 dx, vec2 dy, bool floor_) {
    float tu = (sign(d.x) * ${f(DOOR.half)} - o.x) / (abs(d.x) < 1e-4 ? 1e-4 : d.x);
    float tv = ((d.y > 0.0 ? 5.6 : ${f(TOWER[1])}) - o.y) / (abs(d.y) < 1e-4 ? 1e-4 : d.y);
    float tw = (${f(DOOR.w)} - DEEP - o.z) / min(d.z, -1e-4);
    if (!floor_ && d.y < 0.0) tv = 1e4;
    float t = min(tu, min(tv, tw));
    vec3 p = o + d * t;
    float into = ${f(DOOR.w)} - p.z;
    float w = px * (1.0 + t * 0.12);
    vec3 c;
    if (t == tw) {
      c = mix(${ink("#d9521a")}, ${ink("#ff7a30")}, step(0.5, fract(p.x / 1.8 + 0.5)));
      vec2 size = vec2(7.6, 7.6 * ${f(CUTS.name[3] / CUTS.name[2])});
      c = mix(c, ${ink("#fff6ea")}, off(${cutOf("name")}, (p.xy - vec2(0.0, 3.5)) / size + 0.5, dx / size, dy / size));
      // The desk before it, and who sits at it.
      c = mix(c, ${ink("#1b1a26")}, hard(max(abs(p.x) - 2.6, p.y - 1.3), w));
      c = mix(c, ${ink("#ffd9a8")}, hard(max(abs(p.x) - 2.6, abs(p.y - 1.22) - 0.03), w));
      for (int i = 0; i < 2; i++) {
        vec2 q = p.xy - vec2(i == 0 ? -1.1 : 1.3, 1.3);
        c = mix(c, ${ink("#1b1a26")}, hard(min(length(q - vec2(0.0, 0.52)) - 0.15, max(abs(q.x) - 0.26 + max(q.y - 0.15, 0.0) * 0.5, abs(q.y - 0.17) - 0.19)), w));
      }
    } else if (t == tu) {
      float bay = (fract(into / 2.75) - 0.5) * 2.75;
      c = ${ink("#4a3a3c")};
      float niche = max(abs(bay) - 0.95, abs(p.y - 2.5) - 0.95);
      c = mix(c, ${ink("#ffe9c9")}, hard(niche, w));
      vec2 size = vec2(1.5, 0.83);
      c = mix(c, ${ink("#2a1c20")}, off(${cutOf("gun")}, vec2(bay, p.y - 2.45) / size + 0.5, vec2(w / 1.5, 0.0), vec2(0.0, w / 0.83)));
      c = mix(c, ${ink("#ff7a2a")}, hard(abs(p.y - 0.42) - 0.05, w));
    } else if (d.y > 0.0) {
      c = mix(${ink("#6a4a40")}, ${ink("#fff2dc")}, hard(abs(abs(p.x) - 2.7) - 0.34, w * 1.5));
    } else c = mix(${ink("#3a2e34")}, ${ink("#4c3b3e")}, step(0.5, fract(floor(p.x / 1.8) * 0.5 + floor(into / 1.8) * 0.5)));
    return c;
  }

  void main() {
    int k = int(floor(vKind + 0.5));
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
    float sun = sunOut(vWorld);
    vec2 p = vAt;
    vec3 here = vec3(vWorld.z - ${f(TOWER[2])}, vWorld.y, ${f(TOWER[0])} - vWorld.x); // (u, v, w)
    vec3 to = vWorld - uCam;
    float far_ = length(to);
    vec3 look = normalize(vec3(to.z, to.y, -to.x));
    vec2 dx = dFdx(p);
    vec2 dy = dFdy(p);
    float px = max(length(dx), length(dy));
    float time = uTime * uMotion;
    float lit = sun > 0.5 ? step(0.12, dot(n, uSunTo)) : step(0.55, dot(n, normalize(vec3(-0.6, 0.3, -0.75))));
    vec3 night = LIT[k];
    vec3 dim = SHADE[k];
    vec3 day = DAY[k];
    vec3 dayDim = day * vec3(0.52, 0.54, 0.66);
    float glow = 0.25;
    bool own = false; // drawn whole below: neither lit nor lined
    float volley = 0.0; // how much of a line of the volley is here
    if (k == ${K.RIB}) {
      // Ribs the height of it, dark between; and in the dark a window here and
      // there, a storey's own tone every so often.
      float slot = stripes(p.x, 1.54, 0.3);
      float floors = floor(p.y / 3.4);
      vec2 cell = vec2(floor(p.x / 1.54 + 0.5), floors);
      float on = step(0.6, hash12(cell * vec2(1.0, 1.7) + floor(floors / 7.0) * 3.1)) * step(0.22, hash12(vec2(floors, 9.0)));
      float pane = on * in_(abs(fract(p.y / 3.4) - 0.5) * 3.4 - 0.95) * (1.0 - smoothstep(0.6, 1.6, px));
      vec3 warm = hash12(cell + 4.0) > 0.22 ? ${ink("#ffc774")} : ${ink("#9fd8ff")};
      float band = step(0.5, fract(p.y / 47.6)) ;
      night = mix(night, ${ink("#39466a")}, band);
      // (The spine's light on the ribs next to it.)
      float side = in_(p.x - 1.3) * step(${f(SPINE.from)}, here.y) * step(abs(here.x), 9.5);
      night = mix(night, ${ink("#7a3a2c")}, side);
      dim = mix(dim, ${ink("#4a2328")}, side);
      vec3 gap = ${ink("#080b17")};
      night = mix(night, gap, slot);
      dim = mix(dim, gap, slot);
      day = mix(day, ${ink("#262c33")}, slot);
      dayDim = mix(dayDim, ${ink("#1b2028")}, slot);
      night = mix(night, warm, pane * slot);
      dim = mix(dim, warm * 0.86, pane * slot);
      // Far off, the windows are a tone.
      float speck = smoothstep(0.6, 1.6, px) * 0.16;
      night = mix(night, ${ink("#b98a58")}, speck);
      dim = mix(dim, ${ink("#8a6648")}, speck);
      glow = 0.25 + 0.5 * pane * slot;
    } else if (k == ${K.SPINE}) {
      own = true;
      glow = 0.72;
      // Panels, five to its width, a dark slot down each in lengths.
      float col_ = floor(p.x / 2.2 + 0.5);
      float run = p.y / 9.6 + hash12(vec2(col_, 3.0)) * 0.0;
      float slot = in_(abs(p.x - col_ * 2.2) - 0.2) * in_(abs(fract(run) - 0.5) * 9.6 - 3.9);
      float seam = in_(abs(fract(p.x / 2.2) - 0.5) * 2.2 - 0.05) * (1.0 - smoothstep(0.1, 0.3, px));
      seam = max(seam, in_(abs(fract(run + 0.5) - 0.5) * 9.6 - 0.09) * (1.0 - smoothstep(0.15, 0.5, px)));
      // Lit from its foot: three tones of it, ragged where they meet.
      float up = (p.y - ${f(SPINE.from)}) / ${f(SPINE.to - SPINE.from)} + 0.05 * step(0.5, hash12(vec2(col_, 1.0))) + 0.03 * hash12(vec2(floor(p.x / 0.55), 2.0));
      night = mix(${ink("#ff7426")}, ${ink("#ea5a18")}, step(0.3, up));
      night = mix(night, ${ink("#c94612")}, step(0.72, up));
      night = mix(night, ${ink("#7a240c")}, max(slot, seam * 0.8));
      day = mix(day, ${ink("#8f3414")}, max(slot, seam * 0.7));
      day *= mix(0.62, 1.0, max(lit, 0.0));
      if (p.y > ${f(SPINE.from)}) {
        // The volley: seven of them, up the fold and round to the mark.
        float beat_ = fract(time / 7.4 + 0.35) * 7.4;
        float go = beat_ < 3.0 ? pow(beat_ / 1.9, 1.7) : 9.0;
        vec2 q = vec2(p.x / 5.6, (p.y - ${GO.toFixed(1)}) / ${(MARK - GO).toFixed(1)});
        if (uMotion < 0.5) go = 0.86;
        for (int i = 0; i < 7; i++) {
          vec2 s = shot(q, float(i), go - float(i) * 0.05);
          float trail = step(0.0, s.y) * step(s.y, 0.5) * step(q.y, 1.0) * step(0.0, q.y);
          float thick = mix(0.4, 0.09, clamp(s.y / 0.5, 0.0, 1.0));
          volley = max(volley, trail * hard(s.x * 5.6 - thick, max(px, 0.05) * 1.6));
        }
        // The mark: four corners that close on it as they come, and a ring
        // when they are there.
        vec2 m = abs(vec2(p.x, p.y - ${MARK.toFixed(1)}));
        float open = 4.6 - 1.7 * smoothstep(0.0, 1.0, go) + (go > 1.0 && uMotion > 0.5 ? 0.35 : 0.0);
        float corner = max(abs(max(m.x, m.y) - open) - 0.22, open * 0.52 - min(m.x, m.y));
        volley = max(volley, hard(corner, px * 1.5));
        float hit = beat_ - 1.9;
        float ring = abs(length(m) - 0.7 - max(hit, 0.0) * 3.2) - 0.2;
        volley = max(volley, hard(ring, px * 1.5) * step(0.0, hit) * step(hit, 0.85));
        volley = max(volley, hard(length(m) - 0.5, px * 1.5));
      }
      night = mix(night, ${ink("#fff3e0")}, volley);
      day = mix(day, ${ink("#fff8ee")}, volley);
    } else if (k == ${K.ORANGE}) {
      glow = 0.55;
      lit = sun > 0.5 ? lit : step(0.5, -n.x);
      float seam = in_(abs(fract(here.x / 2.09) - 0.5) * 2.09 - 0.03) * step(0.5, abs(n.x)) * (1.0 - smoothstep(0.05, 0.2, px)) * step(20.0, here.y);
      night = mix(night, ${ink("#b8400f")}, seam);
      day = mix(day, ${ink("#b34a1c")}, seam);
    } else if (k == ${K.GOLD}) {
      // Tall windows, four to the width, floors across them; rooms behind.
      own = true;
      glow = 0.7;
      vec2 cell = floor(vec2((p.x - 3.2) / 0.85, p.y / 1.75));
      float room = hash12(cell + 17.0);
      night = room > 0.82 ? ${ink("#4a3428")} : room > 0.45 ? ${ink("#ffbf62")} : ${ink("#d98f3c")};
      vec2 q = fract(vec2((p.x - 3.2) / 0.85, p.y / 1.75)) - 0.5;
      night = mix(night, ${ink("#ffe0a6")}, in_(abs(q.y - 0.3) - 0.07) * step(room, 0.82));
      float frame = max(in_(0.42 - abs(q.x)), in_(0.455 - abs(q.y)));
      night = mix(night, ${ink("#17131c")}, frame);
      day = mix(night * vec3(0.62, 0.66, 0.72), ${ink("#1d2127")}, frame);
    } else if (k == ${K.STEEL}) {
      float s = 0.0;
      if (p.y > 100.0 && abs(n.x) > 0.7) {
        // The shaft: a cross a storey, lit from within.
        vec2 q = vec2(p.x, fract((p.y - 108.0) / 5.0) * 5.0 - 2.5);
        float cross_ = min(abs(q.x * 0.62 - q.y * 0.78), abs(q.x * 0.62 + q.y * 0.78)) - 0.14;
        cross_ = min(cross_, min(2.36 - abs(q.y), 3.02 - abs(q.x)));
        s = 1.0 - in_(cross_);
        // (A well behind it, dark but for what the windows at its sides give
        // and a lift that goes up and down in it.)
        vec3 well = mix(${ink("#120f1c")}, ${ink("#5a3222")}, max(in_(2.35 - abs(p.x)), 0.55 * step(0.62, hash12(vec2(floor((p.y - 108.0) / 5.0), 5.0)))));
        float lift = 109.5 + 11.0 * (0.5 - 0.5 * cos(time * 0.42));
        well = mix(well, ${ink("#ffcf86")}, in_(max(abs(p.x) - 0.85, abs(p.y - lift) - 1.15)));
        night = mix(${ink("#39435f")}, well, s);
        day = mix(day, ${ink("#20262d")}, s);
        lit = 1.0;
      } else lit = sun > 0.5 ? lit : step(0.3, n.y - 0.2 * n.x);
    } else if (k == ${K.HALL}) {
      own = true;
      vec3 o = vec3(p, ${f(DOOR.w)});
      night = hall(o, look, px, dx, dy, true);
      if (look.y < 0.0) {
        float t = (${f(TOWER[1])} - o.y) / look.y;
        vec3 q = o + look * t;
        if (q.z > ${f(DOOR.w)} - DEEP && abs(q.x) < ${f(DOOR.half)}) night = mix(night, hall(q, vec3(look.x, -look.y, look.z), px, dx, dy, false), 0.42);
      }
      day = night * vec3(0.72, 0.76, 0.8);
      glow = 0.8;
    } else if (k == ${K.WORD}) {
      float on = texture2D(uSheet, p).r;
      float soft = max(0.12, fwidth(p.x) * 420.0);
      if (on < 0.26) discard;
      own = true;
      glow = 1.0;
      night *= mix(0.45, 1.06, smoothstep(0.5 - soft, 0.5 + soft, on));
      day *= mix(0.6, 1.0, smoothstep(0.5 - soft, 0.5 + soft, on));
    } else if (k == ${K.SCREEN_GUN} || k == ${K.SCREEN_SAYS}) {
      own = true;
      glow = 0.8;
      float w = px * 1.4;
      if (k == ${K.SCREEN_GUN}) {
        // The pistol, and what comes out of it: round a corner, to the mark.
        night = mix(night, ${ink("#3a1712")}, max(hard(abs(fract(p.x / 0.83) - 0.5) * 0.83 - 0.012, w), hard(abs(fract(p.y / 0.74) - 0.5) * 0.74 - 0.012, w)));
        vec2 size = vec2(3.5, 1.93);
        night = mix(night, ${ink("#ff7a2a")}, off(${cutOf("gun")}, (p - vec2(-1.35, -0.25)) / size + 0.5, dx / size, dy / size));
        float beat_ = uMotion > 0.5 ? fract(time / 3.6) * 3.6 : 1.2;
        vec2 q = vec2((p.y - 0.42 - (p.x - 0.3) * 0.36) / 0.85, (p.x - 0.3) / 2.3);
        for (int i = 0; i < 4; i++) {
          vec2 s = shot(q, float(i) + 2.0, beat_ * 1.1 - float(i) * 0.12);
          night = mix(night, ${ink("#fff3e0")}, step(0.0, s.y) * step(0.0, q.y) * step(q.y, 1.0) * hard(s.x * 0.85 - 0.022, w));
        }
        vec2 m = p - vec2(2.6, 1.25);
        night = mix(night, ${ink("#fff3e0")}, hard(abs(length(m) - 0.34) - 0.028, w));
        night = mix(night, ${ink("#fff3e0")}, hard(length(m) - 0.09, w));
        night = mix(night, ${ink("#fff3e0")}, hard(max(min(abs(m.x), abs(m.y)) - 0.02, abs(length(m) - 0.44) - 0.12), w));
      } else {
        // What they say of themselves, a line and then the other.
        night = mix(night, ${ink("#c84a14")}, step(0.0, p.y + p.x * 0.24 + 0.2));
        float beat_ = uMotion > 0.5 ? fract(time / 9.0) * 9.0 : 5.0;
        vec2 a = vec2(5.2, 5.2 * 60.0 / 512.0);
        vec2 b = vec2(6.1, 6.1 * 60.0 / 620.0);
        night = mix(night, ${ink("#fff6ea")}, off(${cutOf("slogan1")}, (p - vec2(-0.35, 0.72)) / a + 0.5, dx / a, dy / a) * step(p.x, -3.2 + beat_ * 7.0));
        night = mix(night, ${ink("#fff6ea")}, off(${cutOf("slogan2")}, (p - vec2(0.05, -0.12)) / b + 0.5, dx / b, dy / b) * step(p.x, -3.2 + (beat_ - 1.4) * 7.0));
        night = mix(night, ${ink("#fff6ea")}, hard(max(abs(p.y + 1.25) - 0.03, abs(p.x + 0.05) - 2.9), w));
        night = mix(night, ${ink("#1a0c0c")}, hard(length(p - vec2(-2.95 + 5.8 * smoothstep(0.0, 8.4, beat_), -1.25)) - 0.13, w));
      }
      // (A screen: its lines, up close.)
      night *= 1.0 - 0.13 * step(0.5, fract(p.y * 26.0)) * (1.0 - smoothstep(0.004, 0.02, px));
      day = night * vec3(0.8, 0.82, 0.85);
    } else if (k == ${K.FROND}) {
      // A frond is all fingers: cut in from the edge, each to a point.
      float comb = abs(fract(p.y * 11.0) - 0.5) * 2.0;
      float near_ = 1.0 - smoothstep(26.0, 60.0, far_);
      if (p.x > 0.18 && comb > mix(1.0, 1.12 - p.x, near_)) discard;
      lit = step(0.15, n.y + 0.2 * (0.5 - p.x)) * step(0.12, p.x);
      night = mix(night, ${ink("#a7c867")}, step(0.8, n.y));
      day = mix(day, ${ink("#bcd06a")}, step(0.8, n.y));
    } else if (k == ${K.TRUNK}) {
      lit = step(0.2, dot(n, normalize(vec3(-0.6, 0.0, -0.8))));
      float ring = in_(abs(fract(p.y * 3.6) - 0.5) - 0.12) * (1.0 - smoothstep(0.02, 0.08, px));
      night = mix(night, ${ink("#3b3038")}, ring);
      dim = mix(dim, ${INK}, ring);
      day = mix(day, ${ink("#75624f")}, ring);
    } else if (k == ${K.DARK}) {
      float seam = max(stripes(p.x + here.z * step(0.5, abs(n.z)), 2.57, 0.03), stripes(p.y, 2.6, 0.03)) * (1.0 - smoothstep(0.04, 0.14, px));
      night = mix(night, ${INK}, seam);
      dim = mix(dim, ${INK}, seam);
      day = mix(day, ${ink("#1f252c")}, seam);
      // (The door's light along the wall.)
      float by = in_(length(vec2(max(abs(here.x) - 6.4, 0.0), (here.y - 1.5) * 0.6)) - 2.6) * step(0.4, -n.x);
      dim = mix(dim, ${ink("#4a2a24")}, by);
      night = mix(night, ${ink("#5c3428")}, by);
    }
    if (k == ${K.LINE} || k == ${K.LAMP}) { own = true; glow = 1.0; }
    vec3 col = own ? night : mix(dim, night, lit);
    if (sun > 0.0) {
      vec3 d = own ? mix(day, day * vec3(1.02, 0.86, 0.78), duskOf()) : sunKept(mix(dayDim, day, lit), vWorld);
      col = mix(col, d, sun);
    }
    if (!own && k != ${K.FROND} && k != ${K.TRUNK}) {
      float e = fwidth(vInk);
      float w = max(0.02, e * 0.9);
      col = mix(col, ${INK}, (1.0 - smoothstep(w - e * 0.5, w + e * 0.5, vInk)) * (1.0 - smoothstep(0.2, 0.5, e)));
    }
    col = cityFog(col, vWorld, glow);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** What it throws on the pavement and the road: the door's light, a screen's,
 *  the name's a long way out over the wet. Cards: kind, corners, seed. */
function glowMesh(uniforms) {
  const cards = [];
  const pool = (kind, u0, u1, w0, w1, seed, y = 0.17) => cards.push([kind, [[u0, w0], [u1, w0], [u1, w1], [u0, w1]].map(([u, w]) => { const [x, , z] = place(u, 0, w); return [x, y, z]; }), seed]);
  pool(0, -7, 7, 1.9, 4.6, 1);
  for (const s of [-1, 1]) pool(1, s * 11.05 - 3.8, s * 11.05 + 3.8, 1.9, 4.1, s * 5);
  for (const [u, w] of PALMS) pool(2, u - 1.1, u + 1.1, w - 0.9, w + 0.6, u);
  // On the road, over the kerb.
  pool(1, -9, 9, 4.3, 15, 9, 0.03);
  const data = { position: [], uv: [], aWhat: [] };
  const index = [];
  cards.forEach(([kind, corners, seed], i) => {
    corners.forEach((p, j) => {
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
        vC = uv * 2.0 - 1.0;
        vWhat = aWhat;
        vWorld = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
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
        vec2 w = vWorld.xz;
        float torn = noise(w * 1.7 + vWhat.y) * 0.3 + noise(w * 6.1) * 0.14 + noise(w * 17.0) * 0.06 - 0.26;
        float d = kind == 0 ? max(abs(vC.x) * 0.9, abs(vC.y)) : length(vC);
        d += torn;
        float a = max(in_(d - 0.55), in_(d - 0.84) * 0.42);
        vec3 c = kind == 0 ? ${ink("#ffd9a8")} : kind == 1 ? ${ink("#ff6a22")} : ${ink("#ffb060")};
        a *= (kind == 0 ? 0.42 : kind == 1 ? 0.26 : 0.3) * (1.0 - sun * mix(1.0, 0.5, duskOf()));
        if (a < 0.004) discard;
        vec3 col = cityFog(c, vWorld, 1.0);
        gl_FragColor = vec4(col * a, a * 0.6);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.name = mesh.material.name = "kang_tao_glow";
  mesh.renderOrder = 2;
  return mesh;
}

export function createKangTao(scene, shared, { reduced = false, reflectLayer = 2 } = {}) {
  const guards = createGuards(scene, shared, { reduced });
  const paint = new THREE.CanvasTexture(drawKangTao());
  paint.anisotropy = 8;
  paint.minFilter = THREE.LinearMipmapLinearFilter;
  const material = new THREE.ShaderMaterial({
    uniforms: { ...shared, uSheet: { value: paint }, uMotion: { value: reduced ? 0 : 1 } },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: THREE.DoubleSide,
  });
  const tower = new THREE.Mesh(standIn(FACES), material);
  tower.name = material.name = "kang_tao";
  const glow = glowMesh({ ...shared });
  const meshes = [tower, glow];
  for (const mesh of meshes) {
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    mesh.layers.enable(reflectLayer);
    scene.add(mesh);
  }
  const making = kangTaoModel();
  let made = false;
  return {
    guards,
    meshes,
    /** `here`: the streets round it are in, and nobody's film is being shown. */
    update(here = true) {
      const { x, z } = shared.uCam.value;
      if (here && !made) {
        const step = making.next();
        if (step.done) arrived(step.value, tower);
        made = Boolean(step.done);
      } else if (here) guards.make();
      const seen = here && made && seenFrom(x, z);
      tower.visible = seen;
      glow.visible = seen && nearIt(x, z);
      guards.update(seen && nearIt(x, z));
    },
    dispose() {
      guards.dispose();
      for (const mesh of meshes) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      paint.dispose();
    },
  };
}
