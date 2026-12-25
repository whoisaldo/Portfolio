// src/world/academy.js: Arasaka Academy, the school David Martinez goes to
// when season 1 begins, on the corporate boulevard; the forecourt before it,
// its gates over the road, and the street to either side.
//
// The show never draws its front, only its classrooms and David in its
// uniform on the city's steps: the stone, the lights let into the risers and
// the uniform are from there, and the rest is Arasaka's own hand, as on its
// tower (arasaka.js). Flat paint in two values, a line of ink, red for the
// name and nothing else. The hall behind the doors and the classroom over
// them are drawn by the shader: a ray goes in through the wall.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { pot } from "./cel-paint.js";
import { CLASS, K, KINDS, MOUTH, academyModel } from "./academy-model.js";
import { CUTS, SHEET, drawAcademy } from "./academy-paint.js";
import { ACADEMY, GATES, LANDING, MASTS, KERB, CARS, seenFrom } from "./academy-places.js";
import { FACES, arrived, standIn } from "./stand-in.js";
import { createStudents } from "./students.js";

// By night in the light and out of it; by day.
const PAINT = {
  STONE: ["#4b7f92", "#152a3b", "#aebfc2"], STRIP: ["#b9fbff", "#b9fbff", "#e8ffff"], SLAB: ["#151a2a", "#0c0f1b", "#3b4551"], FIN: ["#93a3c2", "#39456a", "#e4e2d4"],
  FRAME: ["#0d111d", "#0a0c16", "#252c37"], EDGE: ["#ff2338", "#ff2338", "#f02a3c"], MOUTH: ["#cfe6f0", "#cfe6f0", "#cfe6f0"], CLASS: ["#5f9fe0", "#5f9fe0", "#5f9fe0"],
  WORD: ["#eefaff", "#eefaff", "#ffffff"], MARK: ["#ff2338", "#ff2338", "#ff3044"], BANNER: ["#c4142a", "#6f0d20", "#d92a38"], BLACK: ["#1c2136", "#0c0e1a", "#414a56"],
  METAL: ["#2c3350", "#10131f", "#59636e"], LAMP: ["#eafaff", "#eafaff", "#ffffff"], LINE: ["#58e6ff", "#58e6ff", "#9ff0ff"],
  LEAF: ["#4f9a55", "#173c40", "#7fae4c"], TRUNK: ["#4a4f5e", "#1a2030", "#7d7466"], SOIL: ["#0f1a1c", "#0f1a1c", "#3a3a30"],
  BODY: ["#363d5a", "#0e101b", "#2b303b"], GLASS: ["#4a6fa0", "#0b1322", "#5d7f92"], TYRE: ["#0b0c14", "#0b0c14", "#1c1d22"], HUB: ["#7d8aa8", "#303a56", "#a9aca8"], TAIL: ["#ff2338", "#ff2338", "#d8202f"], HEAD: ["#dff6ff", "#dff6ff", "#f4fbff"],
  BADGE: ["#14060c", "#14060c", "#1c0a10"],
};
const vec = (c) => `vec3(${c.map((v) => v.toFixed(5)).join(", ")})`;
const ink = (hex) => vec(pot(hex));
const INK = ink("#080a16");
const f = (v) => v.toFixed(4);
const cutOf = (name) => {
  const [x, y, w, h] = CUTS[name];
  return `vec4(${[x / SHEET, 1 - (y + h) / SHEET, w / SHEET, h / SHEET].map(f).join(", ")})`;
};
const GLOWS = ["STRIP", "EDGE", "WORD", "MARK", "LAMP", "LINE", "TAIL", "HEAD"];
const glows = GLOWS.map((k) => `k == ${K[k]}`).join(" || ");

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
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), f.x), f.y);
  }
  // Lines every so many metres, gone before they can shimmer.
  float ruled(float v, float every, float w) {
    float px = fwidth(v);
    return clamp(0.5 - (abs(fract(v / every) - 0.5) * every - w) / max(px, 1e-5), 0.0, 1.0) * (1.0 - smoothstep(0.12, 0.3, px / every));
  }
  // Something off the sheet, sharp however near it is; 'uv' within its cut.
  vec2 off(vec4 cut, vec2 uv, vec2 dx, vec2 dy) {
    if (uv.y < 0.0 || uv.y > 1.0) return vec2(0.0);
    uv.x = fract(uv.x);
    return smoothstep(0.36, 0.64, textureGrad(uSheet, cut.xy + clamp(uv, 0.002, 0.998) * cut.zw, dx * cut.zw, dy * cut.zw).rg);
  }
  float hard(float d, float w) { return clamp(0.5 - d / w, 0.0, 1.0); }

  // The hall: a long white room, light let into its ceiling, the mark as big
  // as a door on its far wall, a line of gates, and students crossing it. 'o'
  // is a point of it (u, v, w: w falls going in), 'd' the way looked, 'px'
  // how much of the hall a pixel is. Hard edges, no fall of light.
  const float DEEP = 15.0;
  vec3 hall(vec3 o, vec3 d, float px, vec2 dx, vec2 dy, bool floor_) {
    float tu = (sign(d.x) * ${f(MOUTH[1])} - o.x) / (abs(d.x) < 1e-4 ? 1e-4 : d.x);
    float tv = ((d.y > 0.0 ? 6.4 : ${f(LANDING)}) - o.y) / (abs(d.y) < 1e-4 ? 1e-4 : d.y);
    float tw = (${f(MOUTH[4])} - DEEP - o.z) / min(d.z, -1e-4);
    if (!floor_ && d.y < 0.0) tv = 1e4;
    float t = min(tu, min(tv, tw));
    vec3 p = o + d * t;
    float into = ${f(MOUTH[4])} - p.z;
    float w = px * (1.0 + t * 0.12);
    vec3 c;
    if (t == tw) {
      // The far wall: a white panel lit from behind, the mark on it.
      c = ${ink("#a9cfe4")};
      c = mix(c, ${ink("#e4f6fc")}, hard(max(abs(p.x) - 4.4, abs(p.y - 3.55) - 2.3), w));
      vec2 q = (p.xy - vec2(0.0, 3.6)) / 3.9 + 0.5;
      if (q.x > 0.0 && q.x < 1.0) c = mix(c, ${ink("#e01c34")}, off(${cutOf("mark")}, q, dx / 3.9, dy / 3.9).x);
      c = mix(c, ${ink("#3d6787")}, hard(abs(abs(p.x) - 4.4) - 0.05, w));
      c = mix(c, ${ink("#1c3550")}, hard(abs(abs(p.x) - 7.1) - 0.75, w) * hard(p.y - 3.3, w));
    } else if (t == tu) {
      // Its sides: tall pale panels, a slot of light between every two.
      float bay = abs(fract(into / 2.5) - 0.5) * 2.5;
      c = mix(${ink("#5f8daa")}, ${ink("#86b2ca")}, step(0.5, fract(into / 5.0)));
      c = mix(c, ${ink("#f0fbff")}, hard(bay - 0.09, w * 1.5) * hard(p.y - 5.2, w));
      c = mix(c, ${ink("#20405c")}, hard(p.y - 1.5, w));
    } else if (d.y > 0.0) {
      c = ${ink("#2c4a66")};
      c = mix(c, ${ink("#f2fcff")}, hard(abs(abs(abs(p.x) - 4.0) - 2.2) - 0.26, w) * step(0.7, into));
      c = mix(c, ${ink("#18304a")}, hard(abs(fract(into / 2.5) - 0.5) * 2.5 - 0.06, w));
    } else {
      c = ${ink("#33566f")};
      c = mix(c, ${ink("#27455d")}, step(0.5, fract(floor(p.x / 1.6) * 0.5 + floor(into / 1.6) * 0.5)));
    }
    // Who is about, in two files, one each way, before the far wall and
    // behind the gates; and the gates.
    for (int i = 0; i < 2; i++) {
      float z = i == 0 ? 9.5 : 5.2;
      float s = (${f(MOUTH[4])} - z - o.z) / min(d.z, -1e-4);
      if (s <= 0.0 || s > t) continue;
      vec3 q = o + d * s;
      if (abs(q.x) > ${f(MOUTH[1])}) continue;
      float go = uTime * uMotion * (i == 0 ? 0.42 : -0.55) + (i == 0 ? 3.0 : 0.0);
      vec2 uv = vec2((q.x + go) / 11.2, (q.y - ${f(LANDING)}) / 1.92);
      float on = off(${cutOf("hall")}, uv, dx / vec2(11.2, 1.92), dy / vec2(11.2, 1.92)).x;
      c = mix(c, i == 0 ? ${ink("#38597a")} : ${ink("#16243c")}, on);
    }
    float s = (${f(MOUTH[4])} - 3.4 - o.z) / min(d.z, -1e-4);
    vec3 q = o + d * s;
    if (s > 0.0 && s < t && abs(q.x) < 9.4) {
      float post = abs(fract(q.x / 1.9) - 0.5) * 1.9;
      float h = q.y - ${f(LANDING)};
      c = mix(c, ${ink("#101a2c")}, hard(max(post - 0.13, h - 1.02), w));
      c = mix(c, ${ink("#ff2338")}, hard(max(post - 0.13, abs(h - 0.94) - 0.035), w));
      c = mix(c, ${ink("#7fc6e6")}, hard(max(abs(h - 0.62) - 0.24, 0.17 - post), w) * 0.35);
    }
    return c;
  }
  // The classroom: a blue dark, the lesson hanging in the air, and a row of
  // them under their wreaths.
  vec3 lesson(vec3 o, vec3 d, float px, vec2 dx, vec2 dy) {
    float t = -5.0 / min(d.z, -1e-4);
    vec3 p = o + d * t;
    vec3 c = ${ink("#2f6fb4")};
    if (p.y > 13.2) c = mix(${ink("#17355c")}, ${ink("#e8f8ff")}, hard(abs(fract(p.x / 3.2) - 0.5) * 3.2 - 0.5, px * 2.0));
    float bay = floor(p.x / 6.5 + 0.5);
    vec2 q = vec2(p.x - bay * 6.5, p.y - 11.75);
    c = mix(c, ${ink("#8fd8ff")}, hard(max(abs(q.x) - 2.3, abs(q.y) - 1.05), px * 1.5));
    if (bay == 0.0) c = mix(c, ${ink("#d61c34")}, off(${cutOf("mark")}, q / 1.9 + 0.5, dx / 1.9, dy / 1.9).x * step(abs(q.x), 0.95));
    else {
      // (A wave, and a column of figures, that go slowly by.)
      float g = 0.5 * sin(q.x * 2.3 + uTime * uMotion * 0.7 + bay) * cos(q.x * 0.9);
      c = mix(c, ${ink("#1f5fae")}, hard(abs(q.y - 0.2 - g) - 0.05, px * 2.0) * step(abs(q.x), 2.1));
      c = mix(c, ${ink("#2b74c4")}, step(0.5, fract(q.x * 1.7)) * hard(abs(q.y + 0.78) - 0.07, px * 1.5) * step(abs(q.x), 2.0));
    }
    t = -0.35 / min(d.z, -1e-4);
    p = o + d * t;
    vec2 size = vec2(16.0, 2.12);
    vec2 on = off(${cutOf("class")}, vec2(p.x / size.x + 0.31, (p.y - 9.85) / size.y), dx / size, dy / size);
    c = mix(c, ${ink("#0c1730")}, on.x);
    return mix(c, ${ink("#ff4a5a")}, on.y);
  }

  void main() {
    int k = int(floor(vKind + 0.5));
    vec3 n = normalize(vN);
    float sun = sunOut(vWorld);
    vec2 p = vAt;
    vec3 here = vec3(${f(ACADEMY[0])} - vWorld.x, vWorld.y, ${f(ACADEMY[2])} - vWorld.z); // (u, v, w)
    vec3 to = vWorld - uCam;
    vec3 look = normalize(vec3(-to.x, to.y, -to.z));
    float far_ = length(to);
    float px = max(fwidth(vWorld.x) + fwidth(vWorld.y), 1e-4);
    float lit = step(0.18, dot(n, sun > 0.5 ? uSunTo : normalize(vec3(-0.42, 0.62, -0.66))));
    vec3 night = LIT[k];
    vec3 dim = SHADE[k];
    vec3 day = DAY[k];
    vec3 dayDim = day * vec3(0.5, 0.53, 0.66);
    float glow = 0.25;
    bool own = false; // drawn whole below: neither lit nor lined
    if (k == ${K.STONE}) {
      if (n.y > 0.8) { lit = 1.0; night = ${ink("#7fb6c4")}; }
      else {
        // Rubbed pale along the top of a face, as the show's newels are, in
        // broken strokes.
        float worn = noise(vec2((here.x + here.z) * 2.6, here.y * 21.0));
        dim = mix(dim, ${ink("#2b4d60")}, step(0.74, worn) * (1.0 - smoothstep(0.02, 0.05, px)));
      }
      float joint = ruled(vWorld.x + 0.4, 1.6, 0.012) * step(0.4, abs(n.y) + abs(n.z));
      night = mix(night, ${ink("#2b4d60")}, joint);
      dim = mix(dim, ${INK}, joint);
      day = mix(day, ${ink("#7b8d92")}, joint);
    } else if (k == ${K.SLAB}) {
      // Great plates, their joints on the slant, as the tower over the
      // plaza has them (season 1).
      float a = ruled(here.x * 0.82 + here.y * 0.57 + 0.6, 4.6, 0.03);
      float b = ruled(here.x * 0.5 - here.y * 0.86, 7.4, 0.03);
      float c = max(a, b);
      lit = step(0.5, fract(floor((here.x * 0.82 + here.y * 0.57 + 0.6) / 4.6 + 0.5) * 0.5 + floor((here.x * 0.5 - here.y * 0.86) / 7.4 + 0.5) * 0.5 + 0.25));
      // The hall's light on what is near it.
      dim = mix(dim, ${ink("#1c2c4c")}, in_(abs(here.x) + max(here.y - 3.0, 0.0) * 0.6 - 13.4));
      night = mix(night, ${ink("#263a60")}, in_(abs(here.x) + max(here.y - 3.0, 0.0) * 0.6 - 12.6));
      night = mix(night, ${ink("#3c4c74")}, c);
      dim = mix(dim, ${ink("#303c5e")}, c);
      day = mix(day, ${ink("#1f262f")}, c);
      dayDim = mix(${ink("#2c343f")}, ${ink("#1f262f")}, c);
    } else if (k == ${K.FIN}) {
      lit = step(0.5, abs(n.z));
      if (here.y > 8.0 && here.y < 23.0) night = mix(night, ${ink("#5a6a92")}, step(16.0, here.y));
    } else if (k == ${K.MOUTH} || k == ${K.CLASS}) {
      own = true;
      vec3 o = vec3(p, k == ${K.MOUTH} ? ${f(MOUTH[4])} : ${f(CLASS[4])});
      vec2 dx = dFdx(p);
      vec2 dy = dFdy(p);
      float w = max(length(dx), length(dy));
      if (k == ${K.CLASS}) night = lesson(o, look, w, dx, dy);
      else {
        night = hall(o, look, w, dx, dy, true);
        if (look.y < 0.0) {
          // The floor is polished: the hall again, upside down and darker.
          float t = (${f(LANDING)} - o.y) / look.y;
          vec3 q = o + look * t;
          if (q.z > ${f(MOUTH[4])} - DEEP && abs(q.x) < ${f(MOUTH[1])}) night = mix(night, hall(q, vec3(look.x, -look.y, look.z), w, dx, dy, false), 0.5);
        }
      }
      day = night * vec3(0.7, 0.74, 0.78);
      glow = 0.8;
    } else if (k == ${K.WORD} || k == ${K.MARK} || k == ${K.BADGE}) {
      float on = texture2D(uSheet, p).r;
      float soft = max(0.14, fwidth(p.x) * 512.0);
      if (on < (k == ${K.BADGE} ? 0.5 : 0.28)) discard;
      on = smoothstep(0.5 - soft, 0.5 + soft, on);
      // A light goes along the name now and then.
      float run = 1.0 - smoothstep(0.0, 0.9, abs(mod((abs(n.z) > 0.5 ? here.x : here.z * n.x) - uTime * uMotion * 7.0, 60.0) - 30.0));
      if (k == ${K.WORD}) night *= 1.12 + 0.3 * run;
      if (k == ${K.MARK}) night *= 1.25;
      night *= mix(0.3, 1.0, on);
      if (k == ${K.BADGE}) { own = true; glow = 0.2; }
    } else if (k == ${K.BANNER}) {
      // Cloth: a fold or two the length of it, and a black hem.
      float fold = p.x * 3.1 + 0.25 * sin(p.y * 0.7 + uTime * uMotion * 0.9);
      lit = in_(0.12 - abs(fract(fold) - 0.5));
      float hem = in_(abs(p.x) * 0.55 - p.y - (p.y < -4.0 ? 6.15 : 2.1));
      night = mix(night, ${ink("#ff2f44")}, in_(abs(abs(p.x) - (abs(n.z) > 0.5 ? 1.2 : 0.8)) - 0.02));
      dim = mix(dim, ${ink("#ff2f44")}, in_(abs(abs(p.x) - (abs(n.z) > 0.5 ? 1.2 : 0.8)) - 0.02) * hem);
      glow = 0.55;
    } else if (k == ${K.LEAF}) {
      // Clumps: ragged at the edge, lit from over the hall's side in two
      // tones, with holes of dark in them.
      vec3 v = normalize(uCam - vWorld);
      vec2 g = vec2(vWorld.x + vWorld.z * 0.7, vWorld.y) + p.x;
      float grain = noise(g * 11.0) * 0.6 + noise(g * 27.0) * 0.4;
      float near_ = 1.0 - smoothstep(26.0, 44.0, far_);
      if (dot(n, v) < 0.62 * grain * grain * near_) discard;
      float up = dot(n, normalize(vec3(-0.3, 0.8, -0.5))) + (grain - 0.5) * 1.3 * near_;
      lit = step(0.32, up);
      night = mix(night, ${ink("#a8d066")}, step(0.86, up));
      day = mix(day, ${ink("#b9d85e")}, step(0.86, up));
      dim = mix(dim, ${ink("#0c2228")}, step(up, -0.25));
      dayDim = mix(${ink("#37683e")}, ${ink("#23482f")}, step(up, -0.25));
    } else if (k == ${K.BODY}) {
      // Polished black: the sky along its top, a street's light down its side.
      lit = step(0.3, n.y);
      float side = abs(n.y) < 0.6 ? in_(abs(vWorld.y - 0.74) - 0.022) : 0.0;
      dim = mix(dim, ${ink("#5b78a8")}, side);
      night = mix(night, ${ink("#6f8fc0")}, in_(abs(fract((vWorld.x + vWorld.z * 0.8) / 3.3) - 0.5) - 0.09));
      // (Its doors, along it: vAt.)
      if (abs(n.z) > 0.8) dim = mix(dim, ${INK}, in_(min(abs(p.x + 0.35), min(abs(p.x - 0.95), abs(p.x + 1.6))) - 0.011));
      dayDim = mix(day * 0.55, ${ink("#8fa3ae")}, side);
    } else if (k == ${K.GLASS}) {
      lit = in_(abs(fract((vWorld.x + vWorld.y * 1.3) / 1.7) - 0.5) - 0.12);
    } else if (k == ${K.BLACK}) {
      lit = max(step(0.6, n.y), step(0.7, -n.z));
    }
    if (${glows}) glow = 1.0;
    if (k == ${K.EDGE} || k == ${K.STRIP}) night *= 1.2;
    vec3 col = glow > 0.75 || own ? night : mix(dim, night, lit);
    if (sun > 0.0) {
      vec3 d = glow > 0.75 || own ? mix(day, day * vec3(1.0, 0.86, 0.8), duskOf()) : sunKept(mix(dayDim, day, lit), vWorld);
      col = mix(col, d, sun);
    }
    if (glow < 0.75 && k != ${K.LEAF}) {
      float e = fwidth(vInk);
      float w = max(0.014, e * 0.9);
      col = mix(col, ${INK}, (1.0 - smoothstep(w - e * 0.5, w + e * 0.5, vInk)) * (1.0 - smoothstep(0.12, 0.3, e)));
    }
    col = cityFog(col, vWorld, glow);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** What it throws: light on the ground, and round its tubes; and the glass
 *  along its beds. Cards: kind, corners, how strong. */
function glowMesh(uniforms) {
  const cards = [];
  const [X, Y, Z] = ACADEMY;
  // On the ground: kind 0 the hall's white, 1 Arasaka's red, 2 the cyan of a
  // bed's light.
  const pool = (kind, x, z, w, d, seed) => cards.push([kind, [[x - w, Y + 0.02, z + d], [x + w, Y + 0.02, z + d], [x + w, Y + 0.02, z - d], [x - w, Y + 0.02, z - d]], seed]);
  pool(0, X, Z - 4.0, 10.5, 1.25, 1);
  for (const x of GATES) cards.push([1, [[x - 3.4, 0.03, -321.2], [x + 3.4, 0.03, -321.2], [x + 3.4, 0.03, -338.8], [x - 3.4, 0.03, -338.8]], x]);
  for (const x of KERB) pool(2, x, -319.55, 1.7, 0.5, x);
  for (const [x, z] of CARS) cards.push([1, [[x + 2.7, 0.03, z + 1.1], [x + 4.6, 0.03, z + 1.1], [x + 4.6, 0.03, z - 1.1], [x + 2.7, 0.03, z - 1.1]], x]);
  // Under a mast's arms, on the road.
  for (const [x] of MASTS) for (const s of [-1, 1]) cards.push([3, [[x - 2.6, 0.03, -330 + s * 3.8 + 2.6], [x + 2.6, 0.03, -330 + s * 3.8 + 2.6], [x + 2.6, 0.03, -330 + s * 3.8 - 2.6], [x - 2.6, 0.03, -330 + s * 3.8 - 2.6]], x + s]);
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
        // Ragged, as a brush leaves it, broken once more at its rim.
        float torn = noise(w * 1.7 + vWhat.y) * 0.3 + noise(w * 6.1) * 0.14 + noise(w * 17.0) * 0.06 - 0.26;
        float d = kind == 0 ? max(abs(vC.x) - 0.08, abs(vC.y)) : length(vC);
        if (kind == 1) d = max(abs(vC.x), abs(vC.y) * 0.96);
        d += torn;
        float a = max(in_(d - 0.6), in_(d - 0.86) * 0.42);
        vec3 c = kind == 0 ? ${ink("#a8dcf0")} : kind == 1 ? ${ink("#d4142c")} : kind == 2 ? ${ink("#4fd8e8")} : ${ink("#8fc4e8")};
        a *= (kind == 0 ? 0.4 : kind == 1 ? 0.2 : kind == 2 ? 0.3 : 0.08) * (1.0 - sun * mix(1.0, 0.5, duskOf()));
        if (a < 0.004) discard;
        vec3 col = cityFog(c, vWorld, 1.0);
        gl_FragColor = vec4(col * a, a * 0.6);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.name = mesh.material.name = "academy_glow";
  mesh.renderOrder = 2;
  return mesh;
}

export function createAcademy(scene, shared, { reduced = false, reflectLayer = 2 } = {}) {
  const motion = { value: reduced ? 0 : 1 };
  const students = createStudents(scene, shared, { reduced });
  const paint = new THREE.CanvasTexture(drawAcademy());
  paint.anisotropy = 8;
  paint.minFilter = THREE.LinearMipmapLinearFilter;
  const material = new THREE.ShaderMaterial({ uniforms: { ...shared, uSheet: { value: paint }, uMotion: motion }, vertexShader: VERTEX, fragmentShader: FRAGMENT });
  const front = new THREE.Mesh(standIn(FACES), material);
  front.name = material.name = "academy";
  const glow = glowMesh({ ...shared });
  const meshes = [front, glow];
  for (const mesh of meshes) {
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    mesh.layers.enable(reflectLayer);
    scene.add(mesh);
  }
  const making = academyModel();
  let made = null;
  return {
    students,
    meshes,
    /** `here`: its district is in, and nobody's film is being shown. */
    update(here = true) {
      const near = here && seenFrom(shared.uCam.value.x, shared.uCam.value.z);
      // (A step of it a frame, once there is a street to stand it on.)
      if (here && !made) {
        const step = making.next();
        if (step.done) arrived(made = step.value, front);
      } else if (here) students.make();
      const seen = near && Boolean(made);
      front.visible = glow.visible = seen;
      students.update(seen);
    },
    dispose() {
      students.dispose();
      for (const mesh of meshes) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      paint.dispose();
    },
  };
}
