// src/world/inside/afterlife.js: Afterlife, down under the garage street: the
// mercs' bar that was a morgue. afterlife-room.js is the room, afterlife-folk.js
// who drinks in it, claire.js, rogue.js and emmerick.js the three who run it,
// afterlife-paint.js what is written there; Maine's crew are the ones who stand
// outside Jacked and Coke (crew.js).
//
// All of it green: lit yellow glass over the bar, a green line round it, tubes of
// cold white under the ring, and the floor wet enough to have it all twice.
import * as THREE from "three";
import { FACES, arrived, standIn } from "../stand-in.js";
import { createSome } from "../crew.js";
import { createFigure } from "./figure.js";
import { claireOf } from "./claire.js";
import { emmerickOf } from "./emmerick.js";
import { rogueOf } from "./rogue.js";
import { createFolk } from "./afterlife-folk.js";
import { isThere } from "./plans.js";
import { housed, ink, roomGlow, roomPaint, shadeOf } from "./kit.js";
import { BAR, BOOTHS, CLAIRE_AT, CREW_AT, CREW_STANDS, EMMERICK_AT, ROGUE_AT, STEP, STOOLS, STOOL_Z, TANK } from "./afterlife-places.js";
import { CUTS, drawAfterlife } from "./afterlife-paint.js";
import { K, KINDS, RING, afterlifeRoom } from "./afterlife-room.js";

const PAINT = {
  WALL: ["#1a463e", "#0a1f1c"], FLOOR: ["#143c34", "#0a1f1c"], CEILING: ["#16352c", "#081612"], BODY: ["#1c4030", "#0a1912"], TOP: ["#1a4a3e", "#0c241e"], STUD: ["#b0a63a", "#3d3f1c"],
  STEEL: ["#5a939a", "#1d454b"], SHELF: ["#1c6a70", "#0f3b40"], DARK: ["#17332a", "#091511"], TUBE: ["#e2ffff", "#e2ffff"], LINE: ["#c2ff5a", "#c2ff5a"], GRID: ["#d8e24e", "#d8e24e"], LIGHTBOX: ["#d8e24e", "#d8e24e"],
  FASCIA: ["#1c4a2e", "#0b2114"], SIGN: ["#ffffff", "#ffffff"], PIC: ["#ffffff", "#ffffff"], SCREEN: ["#ffffff", "#ffffff"], TAPE: ["#ffffff", "#ffffff"], BOTTLE: ["#3c7a4a", "#12301f"], TANK: ["#2fc48a", "#0c4a3a"],
  SEAT: ["#3a4a2c", "#141c11"], METAL: ["#7fb0a0", "#24443c"], RISER: ["#1c4030", "#0a1912"], CURTAIN: ["#2c5a5c", "#0d2426"], PANE: ["#5fb09a", "#1f5248"], RED: ["#ff4030", "#ff4030"], RACK: ["#1e3a34", "#0a1614"], DRINKS: ["#ffffff", "#ffffff"], CUP: ["#8fe8d0", "#2f7a6a"],
};
const cutOf = (name) => { const [x, y, w, h] = CUTS[name]; return `vec4(${[x / 1024, 1 - (y + h) / 1024, w / 1024, h / 1024].map((v) => v.toFixed(5)).join(", ")})`; };
const f = (v) => v.toFixed(3);
// What stands on its floor.
const STANDS = STOOLS.map((x) => [x - 0.2, x + 0.2, STOOL_Z - 0.2, STOOL_Z + 0.2]);
const HEAD = /* glsl */ `
  uniform float uDone;
  // How far out from the front of the bar a place on the floor is.
  float out_(vec2 q) {
    vec2 c = q - vec2(${f(BAR.x - BAR.r)}, ${f(BAR.z - BAR.r)});
    return (c.x < 0.0 ? c.y : c.y < 0.0 ? c.x : length(c)) - ${f(BAR.r)};
  }
  // What a wet floor has of the bar and of what hangs over it: from \`o\` (room
  // metres), the way \`r\` goes.
  vec3 again(vec3 o, vec3 r) {
    vec3 c = ${ink("#0c2c26")};
    if (r.z < -0.001) {
      float t = (${f(BAR.z)} - o.z) / r.z;
      vec3 q = o + r * t;
      if (q.x < ${f(BAR.x - 0.2)}) {
        c = ${ink("#0a2019")};
        c = mix(c, ${ink("#7a7a2c")}, in_(abs(q.y - 1.06) - 0.05));
        c = mix(c, ${ink("#c2ff5a")}, in_(abs(q.y - 0.63) - 0.035));
        c = mix(c, ${ink("#d8fff4")}, in_(max(abs(q.y - 0.14) - 0.02, abs(fract(q.x / 1.3) - 0.5) - 0.2)));
        if (q.y > ${f(BAR.top)}) c = ${ink("#1d5a58")};
        if (q.y > ${f(RING.under)}) c = ${ink("#12331f")};
        c = mix(c, ${ink("#a8fbff")}, in_(max(abs(q.y - 2.42) - 0.04, abs(q.x + 1.1) - 2.0)));
        vec2 s = vec2((q.x - ${f(RING.sign[0])}) / ${f(RING.sign[1] - RING.sign[0])}, (q.y - ${f(RING.sign[2])}) / ${f(RING.sign[3] - RING.sign[2])});
        if (min(min(s.x, s.y), min(1.0 - s.x, 1.0 - s.y)) > 0.01) {
          const vec4 cut = ${cutOf("sign")};
          c = max(c, pow(textureLod(uSheet, cut.xy + s * cut.zw, 2.0).rgb, vec3(2.2)));
        }
        if (q.y > 3.46) c = q.y < 3.92 ? ${ink("#7a8f34")} : ${ink("#0c241c")};
      }
    }
    float u = (${f(RING.canopy[2])} - o.y) / max(r.y, 0.001);
    vec2 g = o.xz + r.xz * u;
    float d = out_(g);
    if (r.y > 0.02 && d > ${f(RING.canopy[0])} && d < ${f(RING.canopy[1])} && g.y > -5.0 && g.x > -9.0) {
      vec2 e = abs(fract(g / 0.34) - 0.5);
      float some = noise(vec2(g.x * 1.1, g.y * 3.7)) * 0.7 + noise(g * 6.0) * 0.3;
      c = mix(${ink("#24452a")}, ${ink("#6f8a30")}, step(0.45, some));
      c = mix(c, ${ink("#c8d84c")}, step(0.68, some));
      c = mix(c, ${ink("#1c3018")}, step(0.44, max(e.x, e.y)) * 0.7);
    }
    return c;
  }
`;
const GLSL = (at) => /* glsl */ `
  vec3 o_ = vWorld - vec3(${at.map(f).join(", ")});
  if (k == ${K.FLOOR}) {
    own = true;
    bare = true;
    vec3 v = normalize(vWorld - uCam);
    vec2 size = vec2(1.24, 0.82);
    vec2 cell = floor(p / size);
    float d = out_(p);
    bool up = p.y > ${f(STEP.z)};
    // Slabs, each laid a hair off level, and a skin of water that is never still.
    vec2 tilt = (vec2(hash12(cell), hash12(cell + 9.0)) - 0.5) * 0.022 + (vec2(noise(p * 3.1), noise(p * 3.1 + 7.0)) - 0.5) * 0.03;
    bool mat_ = !up && d > 0.0 && d < 1.08;
    bool strip = !up && d > 1.08 && d < 1.5;
    if (mat_) tilt *= 2.2;
    vec3 n_ = normalize(vec3(tilt.x, 1.0, tilt.y));
    vec3 r = reflect(v, n_);
    float wet = step(0.42, noise(p * 0.9 + 4.0)) * 0.26 + 0.24;
    float graze = pow(1.0 - clamp(-v.y, 0.0, 1.0), 2.0);
    lit = mix(${ink("#0b2420")}, ${ink("#174a40")}, step(0.52, noise(p * 1.3)) * 0.6);
    float lines_ = max(seam(p.x, size.x, 0.008), seam(p.y, size.y, 0.008)) * far_(px, 0.3);
    if (mat_) {
      vec2 q = fract(vec2(p.x + p.y, p.x - p.y) * 5.0) - 0.5;
      float bump = in_(abs(q.x) - 0.36) * in_(abs(q.y) - 0.1) + in_(abs(q.y) - 0.36) * in_(abs(q.x) - 0.1);
      lit = mix(${ink("#0a1d18")}, ${ink("#23584a")}, min(bump, 1.0) * far_(px, 0.12));
      wet *= 0.42;
      lines_ = 0.0;
    }
    lit = mix(lit, again(vec3(o_.x, 0.0, o_.z), r), clamp(wet + 0.4 * graze, 0.0, 0.85));
    lit = mix(lit, ${ink("#05110e")}, lines_ * 0.8);
    lit = mix(lit, lit * 0.45, 0.8 * ${shadeOf(STANDS, [0, 1.4])});
    if (strip) {
      // Green light let into the floor, in twos, between two bars of old gold.
      float along = p.x < ${f(BAR.x - BAR.r)} ? p.x : p.x + p.y;
      float dash = abs(fract(along / 0.92) - 0.5) - 0.41;
      lit = mix(lit, ${ink("#0b1a14")}, 0.7);
      lit = mix(lit, ${ink("#5c5c24")}, in_(abs(abs(d - 1.29) - 0.19) - 0.014));
      lit = mix(lit, ${ink("#2f9a52")}, in_(max(abs(abs(d - 1.29) - 0.062) - 0.05, dash * 0.92 - 0.02)));
      float on_ = in_(max(abs(abs(d - 1.29) - 0.062) - 0.032, dash * 0.92));
      lit = mix(lit, ${ink("#b4ffa0")}, on_);
      glow = mix(0.3, 0.9, on_);
    }
    // Glass let into the aisle, dark, with one line of light under it.
    vec2 w = vec2(mod(p.x + 1.0, 5.4) - 2.7, p.y - 1.55);
    if (!up && abs(w.x) < 1.1 && abs(w.y) < 0.62) {
      float edge_ = max(abs(w.x) - 1.1, abs(w.y) - 0.62);
      lit = mix(${ink("#0a2a24")}, again(vec3(o_.x, 0.0, o_.z), reflect(v, vec3(0.0, 1.0, 0.0))), 0.62);
      float l = in_(abs(w.y - 0.12 + 0.28 * w.x) - 0.022) * in_(abs(w.x) - 0.8);
      lit = mix(lit, ${ink("#d4ff6a")}, l);
      lit = mix(lit, ${ink("#7a8a4a")}, in_(-edge_ - 0.03));
      glow = max(glow, l * 0.9);
    }
  } else if (k == ${K.TOP}) {
    bare = true;
    own = true;
    lit = mix(${ink("#0e2c24")}, ${ink("#1b5a4e")}, step(0.55, noise(vec2(p.x * 1.6, p.y * 7.0))));
    lit = mix(lit, ${ink("#6fe0d8")}, in_(abs(p.y + 0.42 + 0.02 * sin(p.x * 3.0)) - 0.035 - 0.05 * noise(vec2(p.x * 1.7, 1.0))) * 0.75);
    lit = mix(lit, ${ink("#a8c84a")}, in_(abs(p.y + 0.06) - 0.02 - 0.03 * noise(vec2(p.x * 2.3, 4.0))) * 0.6);
  } else if (k == ${K.BODY}) {
    bare = true;
    own = true;
    float top = step(0.64, p.y);
    float low = step(p.y, 0.27);
    lit = mix(${ink("#0b1f17")}, ${ink("#163c2c")}, step(0.5, noise(p * vec2(1.1, 3.0) + 2.0)));
    // What the green line lets fall on it, and a sheen where it is round.
    lit = mix(lit, ${ink("#2c7a3a")}, in_(abs(p.y - 0.632) - 0.085 - 0.02 * noise(p * 6.0)) * 0.85);
    float round_ = p.x > ${f(BAR.x - BAR.r + 9)} ? 1.0 : 0.0;
    lit = mix(lit, ${ink("#2f7f78")}, round_ * in_(abs(p.x - ${f(9 + BAR.x - BAR.r + 0.7)}) - 0.1) * 0.8);
    float plate = seam(p.x, 1.42, 0.006);
    lit = mix(lit, ${ink("#040b08")}, plate);
    vec2 q = vec2(mod(p.x, 2.84), p.y);
    // A screen of thin cyan lines, vents, and three small red lamps.
    float ui = rect(q, vec2(0.52, 0.45), vec2(0.2, 0.105));
    lit = mix(lit, ${ink("#0a3a40")}, in_(ui) * (1.0 - low));
    lit = mix(lit, ${ink("#7ff6ff")}, max(in_(abs(ui + 0.004) - 0.0045), in_(max(ui + 0.02, min(abs(q.y - 0.51) - 0.004, max(abs(q.x - 0.6) - 0.004, q.y - 0.51))))));
    float vent = max(rect(q, vec2(1.98, 0.45), vec2(0.17, 0.1)), abs(fract(q.x * 21.0) - 0.5) / 21.0 - 0.011);
    lit = mix(lit, ${ink("#03100b")}, in_(vent));
    float vent2 = max(rect(q, vec2(2.35, 0.83), vec2(0.13, 0.09)), abs(fract(q.y * 26.0) - 0.5) / 26.0 - 0.009);
    lit = mix(lit, ${ink("#03100b")}, in_(vent2));
    float led = max(rect(q, vec2(1.2, 0.36), vec2(0.075, 0.014)), abs(fract((q.x - 1.125) / 0.05) - 0.5) * 0.05 - 0.013);
    lit = mix(lit, ${ink("#ff5a3a")}, in_(led));
    float box_ = abs(rect(q, vec2(1.1, 0.84), vec2(0.3, 0.1))) - 0.004;
    lit = mix(lit, ${ink("#2c6a4c")}, in_(box_) * top);
    // Bars of white light along its foot.
    float foot = max(abs(p.y - 0.135) - 0.024, abs(fract(p.x / 1.3) - 0.5) * 1.3 - 0.3);
    lit = mix(lit, ${ink("#4aa89a")}, in_(foot - 0.035) * low);
    lit = mix(lit, ${ink("#eafff8")}, in_(foot) * low);
    glow = max(glow, 0.9 * max(in_(foot) * low, in_(led)));
  } else if (k == ${K.STUD}) {
    own = true;
    float s = abs(fract(p.x / 0.085) - 0.5) * 0.085;
    lit = mix(${ink("#0c140c")}, ${ink("#3f441c")}, in_(s - 0.03));
    lit = mix(lit, ${ink("#c9c24e")}, in_(max(s - 0.02, abs(p.y - 1.078) - 0.011)));
    lit = mix(lit, ${ink("#7a7a30")}, in_(abs(p.y - 1.112) - 0.006) * step(1.0, p.y));
    lit = mix(lit, ${ink("#3a4020")}, 1.0 - far_(px, 0.05));
  } else if (k == ${K.LINE}) {
    own = true;
    glow = 1.0;
    lit = mix(lit, ${ink("#f2ffc8")}, in_(abs(p.y - 0.632) - 0.012));
  } else if (k == ${K.TUBE}) {
    own = true;
    glow = 1.0;
  } else if (k == ${K.GRID} || k == ${K.LIGHTBOX}) {
    // Glass with the light behind it, old, and a black grid before it.
    own = true;
    glow = 0.7;
    float age = noise(p * vec2(0.8, 1.6)) * 0.7 + noise(p * 5.0) * 0.3;
    lit = mix(${ink("#8fae30")}, ${ink("#dbe554")}, step(0.42, age));
    lit = mix(lit, ${ink("#f3f7a0")}, step(0.66, age));
    if (k == ${K.GRID}) {
      float fine = max(seam(p.x, 0.17, 0.007), seam(p.y, 0.17, 0.007));
      lit = mix(lit, ${ink("#28351a")}, max(fine * far_(px, 0.1), (1.0 - far_(px, 0.1)) * 0.16));
      lit = mix(lit, ${ink("#0c1a10")}, max(seam(p.x, 1.7, 0.035), in_(abs(abs(p.y - 0.97) - 0.74) - 0.04)));
    } else {
      lit *= 0.82;
      lit = mix(lit, ${ink("#1c2a12")}, max(seam(p.x, 0.85, 0.02), in_(abs(p.y - 3.69) - 0.012)));
    }
  } else if (k == ${K.FASCIA}) {
    bare = true;
    own = true;
    lit = mix(${ink("#0b2115")}, ${ink("#17442a")}, step(0.5, noise(p * vec2(0.9, 2.2))) * 0.8);
    lit = mix(lit, ${ink("#04100a")}, seam(p.x, 1.05, 0.008));
    float slats = in_(abs(fract(p.y * 17.0) - 0.5) / 17.0 - 0.012) * step(0.5, fract(p.x / 4.2 + 0.36)) * step(p.y, 3.4) * far_(px, 0.06);
    lit = mix(lit, ${ink("#040d08")}, slats * 0.8);
    // The sign's own light on what it hangs from, and the lit glass on the edge.
    float s_ = length(max(abs(o_.xy - vec2(-1.0, 2.96)) - vec2(1.6, 0.18), 0.0)) + (noise(o_.xy * 3.0) - 0.5) * 0.16;
    lit = mix(lit, ${ink("#2f7a34")}, max(in_(s_ - 0.3), in_(s_ - 0.52) * 0.45) * step(p.y, 3.45) * step(-1.6, o_.z) * step(o_.z, -1.0));
    lit = mix(lit, ${ink("#9ab83a")}, in_(abs(p.y - 3.39) - 0.024));
    lit = mix(lit, ${ink("#3f7f86")}, in_(abs(p.y - 2.53) - 0.026));
  } else if (k == ${K.SIGN}) {
    vec3 t = pic(p);
    if (t.g < 0.2) discard;
    own = true;
    glow = 1.0;
    // Its glass is ribbed: bright and less bright, forty to the metre.
    lit = mix(${ink("#8dfc6a")}, ${ink("#e2ff9a")}, in_(abs(fract(vWorld.y * 17.0) - 0.5) - 0.27)) * (1.0 - 0.12 * step(0.94, fract(sin(floor(uClock * 9.0)) * 43.7)));
  } else if (k == ${K.PIC}) {
    own = true;
    lit = pic(p) * mix(vec3(0.5, 0.72, 0.62), vec3(0.9, 1.0, 0.9), on);
  } else if (k == ${K.DRINKS}) {
    own = true;
    glow = 0.85;
    lit = pic(p + vec2(uDone * ${(444 / 1024).toFixed(5)}, 0.0));
  } else if (k == ${K.SCREEN}) {
    own = true;
    glow = 0.85;
    lit = pic(p) * (0.9 + 0.1 * step(0.5, fract(vWorld.y * 60.0)));
    float roll_ = fract(uClock * 0.23 + p.x * 3.0) - fract(p.y * 7.0);
    lit = mix(lit, lit * 1.3 + 0.01, in_(abs(roll_) - 0.05));
  } else if (k == ${K.TAPE}) {
    own = true;
    const vec4 cut = ${cutOf("tape")};
    lit = pow(textureGrad(uSheet, cut.xy + vec2(fract(p.x / 0.9), clamp(p.y, 0.03, 0.97)) * cut.zw, dFdx(p) / vec2(0.9, 1.0) * cut.zw, dFdy(p) / vec2(0.9, 1.0) * cut.zw).rgb, vec3(2.2)) * vec3(0.62, 0.8, 0.5);
  } else if (k == ${K.STEEL}) {
    bare = false;
    float brushed = step(0.55, noise(vec2(p.x * 1.3 + p.y * 0.8, p.y * 0.7 + floor(p.x / 0.985) * 3.0)));
    lit = mix(lit, ${ink("#8fcaca")}, brushed * 0.4);
    dim = mix(dim, ${ink("#2c626a")}, brushed * 0.7);
    float rust = step(0.8, noise(p * vec2(1.4, 4.0) + 20.0));
    dim = mix(dim, ${ink("#1c3f3a")}, rust * 0.7);
    on = max(on, in_(0.2 - (p.y - 2.05) - 0.5 * noise(vec2(p.x * 1.4, 2.0)) + 0.3) * step(o_.z, -4.7) * step(o_.x, 4.0));
  } else if (k == ${K.SHELF}) {
    own = true;
    lit = mix(${ink("#0f3a42")}, ${ink("#1f6c74")}, in_(2.28 - p.y + 0.16 * noise(vec2(p.x * 1.7, 3.0))));
    lit = mix(lit, lit * 0.5, max(seam(p.x, 0.985, 0.012), seam(p.y, 0.73, 0.01)));
  } else if (k == ${K.BOTTLE}) {
    float who_ = hash12(floor(o_.xz * 9.0) + 3.0);
    vec3 c = who_ < 0.4 ? ${ink("#2f7a48")} : who_ < 0.65 ? ${ink("#8a5a24")} : who_ < 0.85 ? ${ink("#2c6a8a")} : ${ink("#a83a3a")};
    lit = mix(c, ${ink("#e8ffe8")}, in_(abs(p.x - 0.2) - 0.035));
    dim = mix(c * 0.4, ${ink("#a8fff0")}, in_(abs(p.x - 0.72) - 0.03) * 0.7);
  } else if (k == ${K.TANK}) {
    // Green to the top, brighter where one looks through less of it.
    own = true;
    glow = 0.75;
    vec3 v = normalize(uCam - vWorld);
    float facing = abs(dot(n, v));
    lit = mix(${ink("#0d5a48")}, ${ink("#23a878")}, in_(0.55 - facing + 0.1 * noise(o_.xy * 2.0)));
    lit = mix(lit, ${ink("#7df0b0")}, in_(0.86 - facing + 0.12 * noise(vec2(o_.y * 1.3 - uClock * 0.2, 3.0))) * 0.7);
    for (int i = 0; i < 3; i++) {
      float s = 5.0 + 3.0 * float(i);
      vec2 g = vec2(p.x * s * 3.0, o_.y * s * 0.8 - uClock * (0.5 + 0.25 * float(i)));
      vec2 c = floor(g);
      vec2 q = fract(g) - 0.5 - 0.25 * (vec2(hash12(c), hash12(c + 5.0)) - 0.5);
      float b = length(q) - 0.05 - 0.12 * hash12(c + 2.0);
      lit = mix(lit, ${ink("#d6ffe4")}, in_(abs(b) - 0.03) * step(0.72, hash12(c + 11.0)) * step(0.3, facing));
    }
    lit = mix(lit, ${ink("#f0fff4")}, in_(abs(dot(n, normalize(vec3(-0.5, 0.0, 0.86))) - 0.86) - 0.02) * 0.8);
  } else if (k == ${K.RISER}) {
    own = true;
    lit = ${ink("#0c241b")};
    float l = min(abs(p.y - 0.07), abs(p.y - 0.2)) - 0.017;
    lit = mix(lit, ${ink("#2c7a4a")}, in_(l - 0.018));
    lit = mix(lit, ${ink("#c9fff0")}, in_(l) * step(0.06, abs(fract(p.x / 1.9) - 0.5)));
    glow = mix(0.3, 0.9, in_(l));
  } else if (k == ${K.CURTAIN}) {
    bare = true;
    float fold = 0.5 + 0.5 * sin(p.x * 21.0 + 0.6 * sin(p.y * 3.0));
    lit = mix(lit, ${ink("#4f8f8c")}, step(0.8, fold + 0.2 * noise(p * vec2(6.0, 1.4))));
    dim = mix(dim, ${ink("#1f4a4c")}, step(0.62, fold));
    dim = mix(dim, ${ink("#7a1c1a")}, in_(2.45 - p.y - 0.3 * noise(p * 2.0)) * step(0.5, fold) * 0.7);
  } else if (k == ${K.PANE}) {
    own = true;
    lit = mix(${ink("#0f362f")}, ${ink("#23685a")}, step(0.55, noise(vec2(p.x * 1.3 + p.y * 0.8, p.y * 0.3)))) * mix(0.75, 1.0, on);
    lit = mix(lit, ${ink("#b8ffd8")}, in_(abs(fract(p.x * 0.8 - p.y * 0.5) - 0.5) - 0.02) * 0.5);
  } else if (k == ${K.CUP}) {
    // A glass, a finger of something in it, the light down one side.
    own = true;
    lit = mix(${ink("#2f7a6c")}, ${ink("#7fdcc4")}, in_(abs(fract(p.x + 0.12) - 0.5) - 0.2));
    lit = mix(lit, ${ink("#a8913a")}, in_(p.y - 0.04) * 0.8);
    lit = mix(lit, ${ink("#f0fff4")}, max(in_(abs(p.x - 0.3) - 0.035), in_(0.096 - p.y)));
    if (n.y > 0.9) lit = ${ink("#3f9a86")};
  } else if (k == ${K.RED}) {
    own = true;
    glow = 1.0;
  } else if (k == ${K.RACK}) {
    own = true;
    lit = ${ink("#0c1f1b")};
    vec2 c = floor(vec2(p.x * 14.0, p.y * 11.0));
    vec2 q = fract(vec2(p.x * 14.0, p.y * 11.0));
    float lamp_ = in_(max(abs(q.x - 0.5) - 0.28, abs(q.y - 0.5) - 0.16)) * step(0.6, hash12(c)) * step(0.3, fract(hash12(c + 4.0) + floor(uClock * 3.0) * 0.37));
    lit = mix(lit, ${ink("#04100c")}, seam(p.y, 0.32, 0.012));
    lit = mix(lit, hash12(c + 8.0) < 0.72 ? ${ink("#ff4a34")} : ${ink("#6affc0")}, lamp_);
    glow = mix(0.3, 0.9, lamp_);
  } else if (k == ${K.WALL}) {
    bare = true;
    float s = max(seam(p.x, 1.5, 0.008), seam(p.y, 1.15, 0.008));
    dim = mix(dim, ${ink("#123832")}, step(0.55, noise(p * vec2(0.35, 0.8) + 6.0)) * 0.5);
    lit = mix(lit, ${ink("#2f7a68")}, step(0.55, noise(p * vec2(0.35, 0.8) + 6.0)) * 0.4);
    lit = mix(lit, lit * 0.5, s);
    dim = mix(dim, dim * 0.5, s);
    float rail = in_(abs(p.y - 1.72) - 0.03);
    lit = mix(lit, ${ink("#7a8a3a")}, rail);
    dim = mix(dim, ${ink("#3c4a22")}, rail);
  } else if (k == ${K.CEILING}) {
    bare = true;
    dim = mix(dim, ${ink("#10291f")}, step(0.55, noise(p * vec2(0.3, 0.9))) * 0.6);
    lit = mix(lit, dim, 0.6);
    dim = mix(dim, dim * 0.5, max(seam(p.x, 1.5, 0.012), seam(p.y, 1.5, 0.012)));
  } else if (k == ${K.SEAT}) {
    float s = seam(p.x, 0.32, 0.006) * step(3.0, o_.z);
    lit = mix(lit, ${ink("#5a6c36")}, step(0.8, noise(p * vec2(3.0, 9.0))) * 0.5);
    dim = mix(dim, dim * 0.5, s);
    lit = mix(lit, lit * 0.6, s);
  }
`;

// What they say once Maine is gone; and once it has all been played.
const LATER = {
  1: {
    claire: [["claire", "This one is on the house. Do not ask why."]],
    rogue: [["rogue", "You run it now. Sit where Maine sat, if you like."], ["david", "I'll stand."]],
  },
  2: {
    claire: [["claire", "Vodka on ice, NiCola on top. There is a name on it now."], ["david", "Whose?"], ["claire", "Read the board."]],
    drinks: [["david", "That is my name."]],
    rogue: [["rogue", "Every legend drank here. I count one more."]],
  },
};

export function createAfterlife(scene, shared, { at, reduced = false }) {
  const here = ([x, y, z]) => [at[0] + x, at[1] + y, at[2] + z];
  const clock = { value: 0 };
  const uDone = { value: 0 };
  const paint = new THREE.CanvasTexture(drawAfterlife());
  paint.anisotropy = 8;
  paint.minFilter = THREE.LinearMipmapLinearFilter;
  const uniforms = { ...shared, uSheet: { value: paint }, uClock: clock, uDone };
  const room = new THREE.Mesh(standIn(FACES), roomPaint({
    name: "afterlife_inside",
    kinds: KINDS,
    paint: PAINT,
    uniforms,
    glsl: GLSL(at),
    head: HEAD,
    lamps: [...[-7, -4, -1, 2].map((x) => ({ at: here([x, 3.8, -0.7]), reach: 5.2 })), ...BOOTHS.map((x) => ({ at: here([x, 2.4, 4.72]), reach: 3.1 }))],
    neons: [
      { at: here([-1.3, 2.35, -1.75]), reach: 4.4, hex: "#6ff2f0", most: 0.55 },
      { at: here([-6.4, 2.35, -1.75]), reach: 3.6, hex: "#6ff2f0", most: 0.5 },
      { at: here([2.8, 2.35, -1.9]), reach: 3.4, hex: "#6ff2f0", most: 0.5 },
      { at: here([-8.6, 3.3, 0.8]), reach: 2.5, hex: "#ff4a34", most: 0.32 },
      { at: here([7.5, 1.9, -3.0]), reach: 3.4, hex: "#5df0a4", most: 0.55 },
    ],
  }));
  room.material.side = THREE.DoubleSide;
  // Light in the air: under the lit glass, over each table, off the tank.
  const card = (pts, hex, most, shape = "sheet", seed = 1) => ({ pts: pts.map(here), hex, most, shape, seed });
  const glow = roomGlow([
    ...BOOTHS.map((x, i) => card([[x - 1.1, STEP.high + 0.735, 5.3], [x + 1.1, STEP.high + 0.735, 5.3], [x + 1.1, STEP.high + 0.735, 4.1], [x - 1.1, STEP.high + 0.735, 4.1]], "#d8ffd0", 0.1, "pool", i + 3)),
    ...BOOTHS.flatMap((x) => [card([[x - 0.95, STEP.high, 4.72], [x + 0.95, STEP.high, 4.72], [x + 0.2, 2.5, 4.72], [x - 0.2, 2.5, 4.72]], "#c8ffd8", 0.05)]),
    card([[TANK.at[0] - 2, 0.014, TANK.at[1] + 2.2], [TANK.at[0] + 1.6, 0.014, TANK.at[1] + 2.2], [TANK.at[0] + 1.6, 0.014, TANK.at[1] - 1.7], [TANK.at[0] - 2, 0.014, TANK.at[1] - 1.7]], "#4fe8a0", 0.3, "pool", 9),
    card([[-2.16, 1.2, -1.75], [-1.9, 1.2, -1.75], [-1.9, 2.2, -1.75], [-2.16, 2.2, -1.75]], "#c8ffe0", 0.3, "smoke", 2),
    card([[-5.72, 1.05, 4.5], [-5.44, 1.05, 4.5], [-5.44, 2.2, 4.5], [-5.72, 2.2, 4.5]], "#c8ffe0", 0.3, "smoke", 6),
  ], uniforms, "afterlife_glow");
  const off = housed(scene, [room, glow]);
  const figure = (who, spot) => createFigure(scene, { ...shared, uSheet: uniforms.uSheet }, who, { at: here(spot.at), faces: spot.faces, reduced });
  const people = [
    figure(claireOf({ at: here([1.0, 2.35, -2.2]), hex: "#8ffff0" }), CLAIRE_AT),
    figure(rogueOf({ at: here([5.2, 2.2, -2.6]), hex: "#7dffb0" }, cutOf("survive")), ROGUE_AT),
    figure(emmerickOf({ at: here([8.8, 3.0, 1.2]), hex: "#8dff6a" }), EMMERICK_AT),
    createFolk(scene, uniforms, { at }),
  ];
  const crew = createSome(scene, shared, {
    name: "afterlife_crew", who: Object.keys(CREW_STANDS), spot: { at: here(CREW_AT.at), faces: CREW_AT.faces }, stands: CREW_STANDS, reduced,
    key: [0.1, 0.62, -0.78], sign: here([-0.9, 3.0, 6]), neon: "#8dff6a", room: [0.68, 1.08, 0.94, 0.4],
  });
  crew.group.visible = false;
  const making = afterlifeRoom(at);
  let made = false;
  let here_ = true; // Maine and his crew are
  let since = 0; // 1 with Maine gone, 2 with all of it played
  return {
    meshes: [room, glow, ...people.flatMap((p) => p.meshes), crew.group],
    make() {
      if (made) return people.every((p) => p.make());
      const step = making.next();
      if (step.done) arrived(step.value, room);
      made = Boolean(step.done);
      return false;
    },
    update(is, { story: { on = false, chapter = 0, done = [] } = {} } = {}) {
      for (const mesh of [room, glow]) mesh.visible = is && made;
      for (const p of people) p.update(is);
      // (They drink here together until Maine cannot.)
      since = done.includes("moon") ? 2 : on && chapter > 5 ? 1 : 0;
      here_ = isThere("afterlife", "crew", { on, chapter });
      crew.update(is && made && here_);
      if (!is || !made) return;
      if (!reduced) clock.value = shared.uTime.value % 3600;
      // (There is a drink called after him, once it has all been played.)
      uDone.value = since === 2 ? 1 : 0;
    },
    has: (id) => id !== "crew" || here_,
    /** What is said of a thing, where it is not what plans.js has. */
    says: (id) => LATER[since]?.[id] ?? null,
    dispose() {
      for (const p of people) p.dispose();
      crew.dispose();
      off();
      paint.dispose();
    },
  };
}
