// src/world/inside/studio.js: Jimmy Kurosaki's studio, in "All Eyez on Me": David
// Martinez went to meet the man who signs JK, and woke up in his chair with a
// wreath on. studio-model.js is the room, reel.js what the wreath plays, jimmy.js
// him; Lucy comes for David, and Dorio down the stairs after her.
//
// One light: the wall of it he sits before, cold and white. When the power is
// pulled that is gone, and there are the red lines along the shelves and what
// comes down the stairs, which is the colour of acid.
import * as THREE from "three";
import { crewAt, createSome } from "../crew.js";
import { createHeroes } from "../heroes.js";
import { SEAT } from "../heroes-model.js";
import { FACES, arrived, standIn } from "../stand-in.js";
import { davidOf } from "./david.js";
import { TINTED, createFigure } from "./figure.js";
import { jimmyOf } from "./jimmy.js";
import { housed, ink, roomGlow, roomPaint } from "./kit.js";
import { lucyOf } from "./lucy.js";
import { reelOf } from "./reel.js";
import { painter } from "./sheet.js";
import { LETTERS } from "./studio-letters.js";
import { K, KINDS, droneModel, needlesModel, studioModel, wreathModel } from "./studio-model.js";
import { BREAKER, CHAIR, DEAL, DORIO_AT, DRONES, JK_AT, LIGHT, LUCY_AT, STAIRS } from "./studio-places.js";
import { tanakaOf } from "./tanaka.js";

const PAINT = {
  WALL: ["#5fa8bc", "#0e2036"], FLOOR: ["#4e94aa", "#0a1a2c"], CEIL: ["#2f6a86", "#081424"], BEAM: ["#6fb4c4", "#0c1a2e"], LIGHT: ["#ffffff", "#ffffff"], PANEL: ["#ffffff", "#ffffff"], CHAIR: ["#c4dce2", "#1e3650"], PAD: ["#2f5a74", "#0b1628"], STRAP: ["#e8ecdc", "#4a5a70"],
  SHELF: ["#3f6e84", "#0a1424"], CASES: ["#ffffff", "#ffffff"], STRIP: ["#ff2c40", "#ff2c40"], STEP: ["#7a86a0", "#1c1a34"], LIME: ["#d8ff2a", "#d8ff2a"], DESK: ["#7aa4b0", "#12243a"], SCREEN: ["#ffffff", "#ffffff"], KEYS: ["#a8c8d0", "#1c324a"], POSTER: ["#ffffff", "#ffffff"], BOX: ["#e0b43a", "#4a3a2c"], LEVER: ["#ff3a48", "#6a1628"],
  CABLE: ["#22405a", "#070f1c"], TAPE: ["#ffffff", "#ffffff"], DOOR: ["#ffffff", "#ffffff"], HULL: ["#8fa0a4", "#1c2836"], EYE: ["#ff2430", "#ff2430"], BEAMER: ["#ff3a48", "#ff3a48"], ROTOR: ["#0c1622", "#0c1622"], WREATH: ["#4a6e86", "#101e30"], LENS: ["#9ff4ff", "#9ff4ff"], CRATE: ["#7a6a5c", "#241e2c"], FACE: ["#ffffff", "#ffffff"], SHOT: ["#fff2b0", "#fff2b0"], HIT: ["#fff2b0", "#fff2b0"], NEEDLE: ["#ffffff", "#ffffff"],
};
const CUTS = { runners: [0, 0, 180, 260], death: [180, 0, 180, 260], alive: [360, 0, 150, 226], tape: [0, 262, 180, 252] };
const f = (v) => v.toFixed(4);
const f3 = (v) => `vec3(${v.map(f).join(", ")})`;

/** What hangs on his walls, all of it his; and the case with David's name. */
function posters() {
  const { canvas, c, C, cut, fill, poly, line, disc, say } = painter(CUTS, LETTERS, { size: 512, fine: 2 });
  fill("#04060c", 0, 0, 512, 512);
  // Him again and again: the head of one of them, whichever, split down the
  // middle: what they were, and what they had put in.
  const face = (x, y, s, a, b, eye) => {
    poly(a, [[-20, -30], [0, -36], [0, 34], [-10, 26], [-19, 8]].map(([u, v]) => [x + u * s, y + v * s]));
    poly(b, [[20, -30], [0, -36], [0, 34], [10, 26], [19, 8]].map(([u, v]) => [x + u * s, y + v * s]));
    line("#05060c", 1.6 * s, [[-16, -8], [-5, -5]].map(([u, v]) => [x + u * s, y + v * s]));
    disc(eye, x + 10 * s, y - 5 * s, 4.6 * s);
    disc("#ffffff", x + 10 * s, y - 5 * s, 1.8 * s);
    for (let i = 0; i < 4; i++) line("#05060c", 0.9 * s, [[3, 6 + i * 6], [16 - i * 2.5, 3 + i * 6]].map(([u, v]) => [x + u * s, y + v * s]));
  };
  cut("runners", (w, h) => {
    fill("#0e6f86", 0, 0, w, h);
    for (let i = 0; i < 9; i++) poly(i % 2 ? "#12889c" : "#0b5a72", [[w / 2, 120], [i * 24 - 20, h], [i * 24 + 4, h]]);
    face(w / 2, 118, 1.7, "#e8dcae", "#7fb8cc", "#ff2c40");
    fill("#04060c", 0, 196, w, 64);
    say("er", w / 2, 226, 30, "#f6f04a", { mid: true });
    say("n32", w / 2 + 52, 250, 20, "#ffffff");
    say("jk", w / 2 - 74, 250, 18, "#ff2c40");
  });
  cut("death", (w, h) => {
    fill("#2a0812", 0, 0, w, h);
    for (let i = 0; i < 26; i++) fill(i % 3 ? "#5c0f1e" : "#8a1628", 0, i * 9, w * (0.4 + 0.6 * Math.abs(Math.sin(i * 2.3))), 5);
    face(w / 2, 112, 1.9, "#ff5a4a", "#1a0a12", "#ffe24a");
    say("death", w / 2, 222, 27, "#ffffff", { mid: true });
    say("jk", w / 2 - 14, 248, 18, "#ff2c40");
  });
  cut("alive", (w, h) => {
    fill("#c8f01e", 0, 0, w, h);
    disc("#10202c", w / 2, 92, 52, 58);
    face(w / 2, 94, 1.3, "#c8f01e", "#f2ffd0", "#10202c");
    fill("#10202c", 0, 160, w, 34);
    say("alive", w / 2, 184, 21, "#c8f01e", { mid: true });
    say("jk", w / 2 - 12, 216, 16, "#10202c");
  });
  cut("tape", (w, h) => {
    fill("#0c0e18", 0, 0, w, h);
    fill("#f4e30d", 0, 0, w, 14);
    fill("#1a1e2e", 10, 24, w - 20, 116);
    // Nobody, yet: a head with nothing in it.
    line("#f4e30d", 3, [[w / 2 - 26, 132], [w / 2 - 24, 104], [w / 2 - 22, 74], [w / 2 - 28, 50], [w / 2 - 6, 56], [w / 2 + 2, 34], [w / 2 + 10, 54], [w / 2 + 28, 44], [w / 2 + 23, 74], [w / 2 + 22, 104], [w / 2 + 12, 120], [w / 2 + 12, 132]]);
    say("david", w / 2, 180, 40, "#ffffff", { mid: true });
    say("year", w / 2, 208, 22, "#f4e30d", { mid: true });
    say("jk", 14, 240, 20, "#ff2c40");
    say("take", w - 74, 239, 14, "#8fa0b8");
  });
  c.fillStyle = C("#000000");
  return canvas;
}

const GLSL = (at) => /* glsl */ `
  vec3 o_ = vWorld - ${f3(at)};
  // His wall of light: a whole wall of it, so it goes round corners. The two
  // panels before the chair; the lines along the shelves; what comes down the
  // stairs.
  vec3 v_ = vec3(clamp(o_.x, ${f(-LIGHT.x)}, ${f(LIGHT.x)}), clamp(o_.y, 1.2, ${f(LIGHT.y1)}), ${f(LIGHT.z)}) - o_;
  float cold = (dot(n, normalize(v_)) * 0.86 + 0.12) * 9.0 / (3.4 + length(v_));
  vec3 vp = vec3(0.0, 1.35, ${f(CHAIR.z + 0.75)}) - o_;
  cold = max(cold, 0.72 * (1.0 - step(1.5, length(vp))) * step(0.1, dot(n, -normalize(vp))) * step(length(o_.xz - vec2(0.0, ${f(CHAIR.z)})), 0.9));
  cold *= uPower;
  float torn = 0.26 * (noise(p * 1.9 + 3.0) - 0.5) + 0.1 * (noise(p * 6.3) - 0.5);
  float red_ = max((dot(n, normalize(vec3(-6.55, clamp(o_.y, 0.3, 3.6), clamp(o_.z, -5.3, 4.1)) - o_)) * 0.8 + 0.2) * 1.9 / (0.9 + o_.x + 6.55), (dot(n, normalize(vec3(clamp(o_.x, -6.4, 4.1), clamp(o_.y, 0.3, 3.6), -5.55) - o_)) * 0.8 + 0.2) * 1.9 / (0.9 + o_.z + 5.55));
  vec3 vs = vec3(${f((STAIRS.x0 + STAIRS.x1) / 2)}, 4.7, -5.7) - o_;
  float lime_ = (dot(n, normalize(vs)) * 0.8 + 0.2) * 5.6 / (1.5 + length(vs)) * step(${f(STAIRS.x0 - 0.7)} - 0.32 * max(o_.z + 5.7, 0.0), o_.x);
  on = in_((k == ${K.WALL} || k == ${K.CEIL} || k == ${K.FLOOR} ? 0.72 : 0.56) - cold - torn);
  if (k == ${K.WALL} || k == ${K.CEIL}) {
    bare = true;
    float s = noise(p * vec2(1.4, 0.6)) * 0.6 + noise(p * vec2(5.0, 1.6)) * 0.4;
    dim = mix(dim, ${ink("#132a44")}, step(0.55, s) * 0.8);
    lit = mix(lit, ${ink("#7cc4d2")}, step(0.6, s) * 0.8);
    float se = max(seam(p.x, 1.75, 0.012), seam(p.y, 1.2, 0.012));
    dim = mix(dim, dim * 0.35, se);
    lit = mix(lit, lit * 0.5, se);
  } else if (k == ${K.FLOOR}) {
    bare = true;
    float s = noise(p * 1.2) * 0.6 + noise(p * 4.4) * 0.4;
    dim = mix(dim, ${ink("#0f2740")}, step(0.52, s));
    lit = mix(lit, ${ink("#5fb0c0")}, step(0.56, s) * 0.8);
    float se = max(seam(p.x, 2.0, 0.01), seam(p.y, 2.0, 0.01));
    lit = mix(lit, lit * 0.45, se);
    dim = mix(dim, dim * 0.4, se);
    // Under the chair, and under whoever is about; and wet: the wall of light is
    // in it again, box by box.
    float sh = min(length((o_.xz - vec2(0.0, ${f(CHAIR.z - 0.5)})) * vec2(1.0, 0.6)) - 0.62, bar(o_.xz, uJk, uJk + vec2(0.0, -1.7) * uPower, 0.2));
    on *= 1.0 - in_(sh + 0.1 * (noise(p * 5.0) - 0.5));
    vec3 r = reflect(normalize(vWorld - uCam), normalize(vec3((noise(p * 7.0) - 0.5) * 0.05, 1.0, (noise(p * 7.0 + 4.0) - 0.5) * 0.05)));
    float wet = step(0.42, noise(p * 0.55 + 7.0));
    vec3 h = o_ + r * ((${f(LIGHT.z)} - o_.z) / max(r.z, 0.001));
    float in_l = in_(rect(h.xy, vec2(0.0, ${f((LIGHT.y0 + LIGHT.y1) / 2)}), vec2(${f(LIGHT.x)}, ${f((LIGHT.y1 - LIGHT.y0) / 2)}))) * step(0.0, r.z);
    float bars = max(seam(h.x, ${f((LIGHT.x * 2) / 6)}, 0.06), seam(h.y - ${f(LIGHT.y0)}, ${f((LIGHT.y1 - LIGHT.y0) / 3)}, 0.06));
    vec3 again = mix(${ink("#8ff4ff")}, ${ink("#2a7a94")}, bars);
    lit = mix(lit, again, in_l * wet * uPower);
    dim = mix(dim, again, in_l * wet * uPower);
    // (And the lines on the shelves, and the stairs, once that is out.)
    vec3 g = o_ + r * ((-6.57 - o_.x) / min(r.x, -0.001));
    float lines = in_(abs(fract((g.y - 0.14) / 0.68 + 0.5) - 0.5) * 0.68 - 0.035) * step(r.x, 0.0) * step(g.y, 3.7) * step(abs(g.z + 0.6), 4.7);
    vec3 g2 = o_ + r * ((-5.57 - o_.z) / min(r.z, -0.001));
    lines = max(lines, in_(abs(fract((g2.y - 0.14) / 0.68 + 0.5) - 0.5) * 0.68 - 0.035) * step(r.z, 0.0) * step(g2.y, 3.7) * step(abs(g2.x + 1.15), 5.25));
    dim = mix(dim, ${ink("#c81e34")}, lines * wet * (1.0 - uPower * 0.6));
    float up = in_(abs(g2.x - ${f((STAIRS.x0 + STAIRS.x1) / 2)}) - 1.1) * step(r.z, 0.0) * step(3.0, g2.y + 2.2 * noise(p * 3.0));
    dim = mix(dim, ${ink("#a8d018")}, up * wet);
  } else if (k == ${K.LIGHT}) {
    own = true;
    vec2 u = p * vec2(6.0, 3.0);
    vec2 q = fract(u) - 0.5;
    float w = max(abs(q.x), abs(q.y));
    float tube = abs(fract(p.y * 18.0) - 0.5);
    lit = mix(${ink("#e8ffff")}, ${ink("#7fe8fa")}, in_(0.4 - w));
    lit = mix(lit, ${ink("#ffffff")}, in_(tube - 0.17) * step(w, 0.4));
    vec2 id = floor(u);
    float off = step(0.94, hash12(id + 4.0)) * step(0.5, noise(vec2(uClock * 9.0, id.x)));
    lit = mix(${ink("#10283e")}, lit * (1.12 - 0.5 * off), uPower);
    lit = mix(lit, ${ink("#183650")}, (1.0 - uPower) * in_(tube - 0.17));
    glow = 0.3 + 0.7 * uPower;
  } else if (k == ${K.PANEL}) {
    own = true;
    vec2 q = fract(p * vec2(10.0, 5.0)) - 0.5;
    float d = max(abs(q.x), abs(q.y)) - 0.34;
    lit = mix(${ink("#3ad8e8")}, ${ink("#f4ffff")}, in_(d));
    lit = mix(lit, ${ink("#18b0c8")}, in_(min(min(p.x, 1.0 - p.x) * 1.8, min(p.y, 1.0 - p.y)) - 0.04));
    lit = mix(mix(${ink("#0c1e30")}, ${ink("#1f3c54")}, in_(d)), lit * 1.15, uPower);
    glow = 0.3 + 0.7 * uPower;
  } else if (k == ${K.CASES}) {
    // Every one of them somebody. A back of each, its colour, its band, his mark.
    own = true;
    float row = floor(p.y);
    float x = p.x / 0.074;
    float c = floor(x);
    float r = hash12(vec2(c, row + 3.0));
    float r2 = hash12(vec2(c + 31.0, row));
    vec2 q = vec2(fract(x), fract(p.y));
    float tall = 0.62 + 0.24 * hash12(vec2(floor(c / 5.0), row + 9.0));
    float gap = step(0.965, hash12(vec2(floor(c / 3.0), row + 17.0)));
    vec3 a = r < 0.4 ? ${ink("#3f7088")} : r < 0.66 ? ${ink("#5a94a4")} : r < 0.82 ? ${ink("#a83a50")} : r < 0.92 ? ${ink("#d8cc7c")} : ${ink("#a8e0e4")};
    vec3 b = r2 < 0.5 ? ${ink("#8fc4cc")} : r2 < 0.8 ? ${ink("#d0445a")} : ${ink("#dccf5a")};
    a = mix(a, b, in_(abs(q.y / tall - 0.78) - 0.06));
    a = mix(a, b * 0.8, in_(abs(q.y / tall - 0.34) - 0.17) * in_(abs(q.x - 0.5) - 0.16) * step(0.3, r2));
    a = mix(a, ${ink("#060d18")}, max(in_(min(q.x, 1.0 - q.x) - 0.045), gap));
    a = mix(${ink("#050b14")}, a, in_(q.y - tall));
    // Far off they are only a shelf.
    a = mix(a, ${ink("#1c3446")} * mix(0.3, 1.0, in_(q.y - 0.74)), smoothstep(0.3, 0.9, px / 0.074));
    float near = clamp(cold * 1.25, 0.0, 1.0);
    lit = a * ${ink("#d0f4ff")} * mix(0.16, 0.62, floor(near * 3.0 + 0.4) / 3.0);
    // The line under the next shelf down lights the foot of them.
    float foot = in_(q.y - 0.3 + 0.1 * noise(vec2(p.x * 3.0, row)));
    vec3 hot = max(a, vec3(0.05)) * ${ink("#ff3044")} * 2.6;
    lit = mix(lit, mix(${ink("#1a0610")}, hot, 0.13), (1.0 - uPower) * 0.94);
    lit = mix(lit, hot * 0.7 + ${ink("#2a0610")}, foot * mix(0.4, 1.0, 1.0 - uPower) * step(0.1, q.y + 0.1));
    glow = 0.4;
  } else if (k == ${K.STRIP}) {
    own = true;
    glow = 1.0;
  } else if (k == ${K.LIME}) {
    own = true;
    glow = 0.8;
    lit = mix(lit, ${ink("#7fb8c8")}, uPower * 0.55);
  } else if (k == ${K.DOOR}) {
    own = true;
    glow = 1.0;
    lit = mix(${ink("#a8d81a")}, ${ink("#f4ff9a")}, in_(length((p - vec2(0.5, 0.6)) * vec2(1.0, 1.3)) - 0.36));
  } else if (k == ${K.SCREEN}) {
    // What he is cutting: David, all of it, held for a second and then the next.
    own = true;
    glow = 0.9;
    float s = floor(p.x / 2.0);
    vec2 q = vec2(p.x - s * 2.0, p.y);
    float n_ = mod(floor(uClock * (0.45 + 0.13 * s) + s * 3.0), 11.0);
    if (s > 3.5) n_ = mod(floor(uClock * 1.7), 11.0);
    vec3 pic_ = reel_(n_, q, s > 1.5 && s < 2.5 ? 1.0 : 0.0);
    lit = pic_ * (0.86 + 0.14 * step(0.5, fract(q.y * 60.0)));
    lit = mix(lit, ${ink("#ff2c40")}, in_(length((q - vec2(0.07, 0.9)) * vec2(1.7, 1.0)) - 0.025) * step(0.5, fract(uClock)));
    lit = mix(lit, ${ink("#f4e30d")}, in_(abs(q.y - 0.07) - 0.012) * step(q.x, fract(uClock * 0.07 + s * 0.3)));
    // (Out, with the rest; but for one, which has a battery.)
    if (uPower < 0.5) { lit = s < 3.5 ? ${ink("#0a1626")} : lit * vec3(1.0, 0.4, 0.42); glow = s < 3.5 ? 0.3 : 0.9; }
  } else if (k == ${K.POSTER} || k == ${K.TAPE}) {
    vec3 c = pic(p);
    lit = c;
    dim = c * vec3(0.16, 0.24, 0.4);
    if (k == ${K.TAPE}) { own = true; glow = 0.6; }
  } else if (k == ${K.STEP}) {
    float s = noise(p * vec2(2.4, 9.0));
    dim = mix(dim, ${ink("#2c2850")}, step(0.56, s));
    lit = mix(lit, lit * 0.8, step(0.6, s));
  } else if (k == ${K.BOX}) {
    float h = fract((p.x + p.y) * 5.0);
    float edge = in_(0.43 - abs(o_.y - ${f(BREAKER[1])})) ;
    lit = mix(lit, ${ink("#141a24")}, edge * in_(abs(h - 0.5) - 0.25));
    dim = mix(dim, ${ink("#0a0c14")}, edge * in_(abs(h - 0.5) - 0.25));
    // Told to: a lamp on it.
    vec2 q = o_.xy - vec2(${f(BREAKER[0] + 0.24)}, ${f(BREAKER[1] + 0.3)});
    float l = in_(length(q) - 0.04);
    lit = mix(lit, mix(${ink("#48ff9a")}, ${ink("#ff2c40")}, 1.0 - uPower), l);
    dim = mix(dim, mix(${ink("#48ff9a")}, ${ink("#ff2c40")}, 1.0 - uPower), l);
  } else if (k == ${K.HULL}) {
    // (In the drone's own metres: it moves.)
    float m_ = step(0.55, noise(p * 9.0));
    lit = mix(lit, ${ink("#6a7c80")}, m_ * 0.7);
    vec2 q = abs(p) - vec2(0.06, 0.02);
    dim = mix(dim, ${ink("#c81e34")}, in_(0.2 - dot(n, normalize(vec3(0.0, -0.6, 0.8)))) * 0.4 * uPower);
  } else if (k == ${K.EYE} || k == ${K.BEAMER}) {
    own = true;
    glow = 1.0;
    if (k == ${K.BEAMER} && (uPower < 0.5 || uAim < 0.5)) discard;
    lit = mix(${ink("#2a0a12")}, k == ${K.EYE} ? mix(lit, ${ink("#ffd0c8")}, in_(abs(p.x - 0.25) - 0.05)) : lit, uPower);
  } else if (k == ${K.SHOT}) {
    // Four a second, a drawing each; the way it goes only in lengths.
    own = true;
    glow = 1.0;
    float n_ = floor(uClock * 24.0);
    if (uFire < 0.5 || mod(n_, 3.0) > 1.0 || (p.y > 0.0 && step(0.62, fract(p.y * 0.4 - hash12(vec2(n_, 2.0)))) < 0.5)) discard;
  } else if (k == ${K.HIT}) {
    // One or another of them, a drawing long; and the hole it leaves.
    own = true;
    glow = 1.0;
    bool up_ = p.x > 150.0;
    float i_ = floor((p.x - (up_ ? 200.0 : 0.0)) / 4.0 + 0.5);
    vec2 q = vec2(p.x - (up_ ? 200.0 : 0.0) - i_ * 4.0, p.y);
    float n_ = floor(uClock * 12.0);
    bool now_ = uFire > 0.5 && hash12(vec2(n_, i_ + 3.0)) > 0.66;
    float a_ = atan(q.y, q.x);
    float ray = 0.34 + 0.62 * pow(abs(sin(a_ * 3.5 + i_ + n_)), 3.0) * hash12(vec2(floor(a_ * 2.3), n_));
    float d_ = length(q) - ray;
    if (now_ && d_ < 0.0) lit = mix(${ink("#ff8a2a")}, ${ink("#fffbe0")}, in_(d_ + 0.16));
    else if (!up_ && uShots > 0.5 && hash12(vec2(i_, 9.0)) < uShots * 0.3) {
      float r_ = length(q) + 0.08 * noise(q * 6.0 + i_);
      if (r_ > 0.3) discard;
      lit = mix(${ink("#3a5a70")}, ${ink("#04070e")}, in_(r_ - 0.17));
    } else discard;
  } else if (k == ${K.NEEDLE}) {
    own = true;
    glow = 1.0;
  } else if (k == ${K.ROTOR}) {
    own = true;
    float r = length(p);
    if (r > 1.0) discard;
    float a = atan(p.y, p.x) * 1.5 + (uPower > 0.5 ? floor(uClock * 24.0) * 1.9 : 0.0);
    lit = mix(lit, ${ink("#4a6474")}, in_(0.42 - abs(sin(a)) * (uPower > 0.5 ? 0.6 : 1.0)) * step(0.16, r) * (uPower > 0.5 ? 0.5 : 0.9));
  } else if (k == ${K.LENS}) {
    own = true;
    glow = 1.0;
    lit = mix(${ink("#22c4dc")}, ${ink("#f4ffff")}, step(0.5, noise(p * 40.0 + floor(uClock * 9.0))));
  } else if (k == ${K.FACE}) {
    own = true;
    glow = 0.7;
    if (p.x < 2.0) {
      // Open, all his teeth, pulled down to one side.
      vec2 q = p - vec2(0.0, 0.1 * p.x);
      float d = length(vec2(q.x / (0.8 + 0.12 * q.y), q.y / (0.66 - 0.2 * q.x * q.x))) - 1.0;
      if (d > 0.09) discard;
      lit = mix(${ink("#3c0c1c")}, ${ink("#a83a48")}, in_(length((q - vec2(0.05, -0.5)) * vec2(1.0, 1.6)) - 0.34));
      float teeth = max(abs(q.x) - 0.7, min(0.26 - q.y, q.y + 0.36));
      lit = mix(lit, ${ink("#f2f6f4")}, in_(teeth));
      lit = mix(lit, ${ink("#8fb8c4")}, in_(teeth) * in_(abs(fract(q.x * 4.0) - 0.5) - 0.05));
      lit = mix(lit, ${ink("#0a0a18")}, in_(-0.07 - d));
    } else {
      vec2 q = p - vec2(5.0, 0.0);
      float d = length(q / vec2(0.94, 0.8)) - 1.0;
      if (d > 0.08) discard;
      lit = mix(${ink("#eefcff")}, ${ink("#a4d4e0")}, in_(0.42 - q.y));
      vec2 i_ = q + vec2(0.06, 0.04) + 0.05 * vec2(hash12(vec2(floor(uClock * 11.0), 1.0)) - 0.5, hash12(vec2(floor(uClock * 11.0), 2.0)) - 0.5);
      lit = mix(lit, ${ink("#0a0a18")}, in_(length(i_) - 0.3));
      lit = mix(lit, ${ink("#5fd8e0")}, in_(length(i_) - 0.23));
      lit = mix(lit, ${ink("#0a0a18")}, in_(length(i_) - 0.075));
      lit = mix(lit, ${ink("#0a0a18")}, in_(-0.1 - d - 0.12 * step(0.0, q.y)));
    }
  } else if (k == ${K.CABLE}) {
    lit = mix(lit, ${ink("#c84a5a")}, step(0.72, fract(p.y * 0.61)) * step(o_.y, 0.2));
  }
  if (!own) {
    // Out of its light all of this is blue; and once that is gone, what is left.
    float near_l = in_(0.42 - cold - torn * 0.8);
    dim = mix(dim, mix(dim, ${ink("#1f5a78")}, 0.7), near_l * uPower);
    float r1 = in_(0.34 - red_ - torn * 0.7);
    float r2 = in_(0.82 - red_ - torn * 0.7);
    float how = mix(1.0, 0.1, uPower);
    dim = mix(dim, mix(dim, ${ink("#3c0a1a")}, 0.85), r1 * how);
    dim = mix(dim, ${ink("#8a1428")}, r2 * mix(bare ? 0.3 : 1.0, bare ? 0.12 : 0.4, uPower));
    float l1 = in_(0.42 - lime_ - torn * 0.6);
    float l2 = in_(0.94 - lime_ - torn * 0.6);
    how = mix(1.0, 0.5, uPower);
    dim = mix(dim, ${ink("#3a4420")}, l1 * how * 0.9);
    dim = mix(dim, ${ink("#a4c81e")}, l2 * how);
    if (!bare) { float e_ = in_(vInk - 0.018) * step(fwidth(vInk), 0.02) * (1.0 - uPower); dim = mix(dim, ${ink("#ff2c40")}, e_ * r1); dim = mix(dim, ${ink("#d8ff2a")}, e_ * l1); }
  }
`;

export function createStudio(scene, shared, { at, reduced = false }) {
  const here = ([x, y, z]) => [at[0] + x, at[1] + y, at[2] + z];
  const [uClock, uPower, uDark, uAim, uFire, uShots, uDying] = [{ value: 0 }, { value: 1 }, { value: 0 }, { value: 1 }, { value: 0 }, { value: 0 }, { value: 0 }];
  const uSheet = { value: new THREE.CanvasTexture(posters()) };
  uSheet.value.anisotropy = 4;
  const uReel = { value: null };
  const uJk = { value: new THREE.Vector2() };
  const uniforms = { ...shared, uSheet, uReel, uClock, uPower, uAim, uFire, uShots, uJk };
  const reel = reelOf(uReel);
  const material = roomPaint({ name: "studio", kinds: KINDS, paint: PAINT, uniforms, glsl: GLSL(at), head: `uniform float uPower; uniform float uAim; uniform float uFire; uniform float uShots; uniform vec2 uJk; ${reel.glsl}`, lamps: [] });
  material.fragmentShader = material.fragmentShader.replace("col = cityFog(col, vWorld, glow);", "");
  material.side = THREE.DoubleSide;
  const [room, wreath, one, two, needles] = Array.from({ length: 5 }, () => new THREE.Mesh(standIn(FACES), material));
  const X = LIGHT.x;
  const glow = roomGlow([
    // What the wall throws in the air, and on the floor before it.
    ...[-0.8, 0, 0.8].map((x, i) => ({ pts: [here([x * X - 1.1, LIGHT.y0, 5.7]), here([x * X + 1.1, LIGHT.y0, 5.7]), here([x * X + 1.7, LIGHT.y1 + 0.2, 5.7]), here([x * X - 1.7, LIGHT.y1 + 0.2, 5.7])], hex: "#6fe8ff", most: 0.1, shape: "sheet", seed: i })),
    { pts: [here([-4.4, 0.01, 5.6]), here([4.4, 0.01, 5.6]), here([3.4, 0.01, 0.4]), here([-3.4, 0.01, 0.4])], hex: "#8ff0ff", most: 0.2 },
  ], { ...shared, uClock }, "studio_glow");
  const lime = roomGlow([
    { pts: [here([4.7, 4.75, -5.7]), here([6.9, 4.75, -5.7]), here([6.9, 0.9, -0.85]), here([4.7, 0.9, -0.85])], hex: "#d8ff2a", most: 0.12, shape: "sheet" },
    { pts: [here([3.7, 0.012, 2.6]), here([6.95, 0.012, 2.6]), here([6.95, 0.012, -0.7]), here([4.2, 0.012, -0.7])], hex: "#d0f02a", most: 0.34 },
  ], { ...shared, uClock }, "studio_lime");
  const off = housed(scene, [room, wreath, one, two, needles, glow, lime]);

  const top = here([(STAIRS.x0 + STAIRS.x1) / 2, 5.0, -5.6]);
  const cold = { at: here([0, 3, 6]), hex: "#9ff4ff" };
  // Everybody that has a figure of their own is seen by the same two lights.
  const lit = (who, tint) => ({
    ...who,
    uniforms: { ...who.uniforms, uDark },
    helpers: (K_) => `uniform float uDark; ${who.helpers?.(K_) ?? ""}`,
    glsl: (K_, P_) => /* glsl */ `${who.glsl(K_, P_)}
${TINTED}
      if (uDark > 0.5) {
        col = mix(col, vec3(dot(col, vec3(0.3, 0.5, 0.2))), 0.3) * vec3(${tint.join(", ")});
        vec3 v = normalize(uCam - vWorld);
        float cut = max(dot(n, v), 0.0) - 0.16 - 0.62 * dot(n, normalize(${f3(top)} - vWorld));
        col = mix(col, ${ink("#c8f01e")}, in_(cut) * (1.0 - smoothstep(0.3, 0.7, fwidth(cut))));
        glow = 0.7;
      }`,
  });
  const jimmy = createFigure(scene, shared, jimmyOf(cold, { key: [0, 0.35, 1], uDark, uDying, stairs: top }), { at: here(JK_AT.before.at), faces: JK_AT.before.faces, reduced });
  const lucy = createFigure(scene, shared, lit(lucyOf(cold, { key: [0.25, 0.4, 0.88] }), ["0.36", "0.3", "0.52"]), { at: here(LUCY_AT.chair.at), faces: LUCY_AT.chair.faces, reduced });
  const comes = (clock) => {
    const { turns, shut } = crewAt(clock);
    return { turns: { ...turns, dorio_head: [0.22, -0.02, 0], dorio_right: [0.1, 0, -0.04], dorio_left: [0.05, 0, 0.04] }, shut };
  };
  const dorio = createSome(scene, shared, { name: "studio_dorio", who: ["dorio"], spot: { at: here(DORIO_AT.at), faces: DORIO_AT.faces }, stands: { dorio: [0, 0, 0] }, poseOf: comes, thumb: false, reduced, key: [0, 0.6, -0.8], room: [0.5, 0.36, 0.7, 0.8], neon: "#c8f01e", sign: top });
  dorio.group.visible = false;
  dorio.grim(true);
  // Whoever is there when Tanaka comes: him, David on his feet, and Maine.
  const tanaka = createFigure(scene, shared, lit(tanakaOf(cold, { key: [-0.8, 0.45, 0.42] }), ["0.8", "0.7", "1.02"]), { at: here(DEAL.tanaka.at), faces: DEAL.tanaka.faces, reduced });
  const boy = createFigure(scene, shared, lit(davidOf(cold, { name: "studio_david", key: [-0.8, 0.45, 0.42], edge: 0.2 }), ["0.72", "0.6", "0.86"]), { at: here(DEAL.david.at), faces: DEAL.david.faces, reduced });
  const stands = (clock) => {
    const { turns, shut } = crewAt(clock);
    return { turns: { ...turns, maine_head: [0.1, 0.1 * Math.sin(clock * 0.8), 0], maine_right: [-0.5, 0, -0.2] }, shut };
  };
  const maine = createSome(scene, shared, { name: "studio_maine", who: ["maine"], spot: { at: here(DEAL.maine.at), faces: DEAL.maine.faces }, stands: { maine: [0, 0, 0] }, poseOf: stands, thumb: false, reduced, key: [0.8, 0.4, -0.4], room: [0.72, 0.56, 0.86, 0.72], neon: "#c8f01e", sign: top });
  maine.group.visible = false;
  maine.grim(true);

  // David in the chair: his back against it, his head held, and all the rest of
  // him pulling.
  const LEAN = [-0.2, 0, 0];
  const HEAD_ = [0.12, 0, 0];
  const turns = { torsoD: LEAN, headD: HEAD_, armDL: [0, 0, 0], armDR: [0, 0, 0], foreDL: [0, 0, 0], foreDR: [0, 0, 0], shinDL: [0.1, 0, 0], shinDR: [0.1, 0, 0] };
  const sits = { at: here([CHAIR.x - SEAT.D, CHAIR.seat - 0.02, CHAIR.z - 0.12]), faces: 0, drinks: false, moon: [0.12, 0.2, 1], edge: { ...cold, at: here([-2.5, 2.4, 3]) }, has: [], turns, not: ["strap", "torsoL", "headL", "armLL", "foreLL", "armLR", "foreLR", "shinLL", "shinLR"] };
  const david = createHeroes(scene, shared, { reduced, own: sits });
  david.group.visible = false;
  // (Where his chin is: heroes-model.js hangs his head from his back.)
  const chin = new THREE.Matrix4().makeTranslation(...sits.at);
  for (const [j, r] of [[[SEAT.D, 0.1, 0], LEAN], [[SEAT.D, 0.67, 0.015], HEAD_]]) {
    chin.multiply(new THREE.Matrix4().makeTranslation(...j)).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r, "YXZ"))).multiply(new THREE.Matrix4().makeTranslation(...j.map((v) => -v)));
  }
  chin.multiply(new THREE.Matrix4().makeTranslation(SEAT.D, 0.65, 0.03));

  const drones = [one, two].map((mesh, i) => ({ mesh, ...DRONES[i], y: DRONES[i].up[1], v: 0 }));
  const posed = (mesh) => { mesh.matrixWorldNeedsUpdate = true; };
  const making = studioModel(at, (name) => {
    const [x, y, w, h] = CUTS[name];
    const [u0, u1, v0, v1] = [x / 512, (x + w) / 512, 1 - (y + h) / 512, 1 - y / 512];
    return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  });
  let made = false;
  let out = 0; // seconds since the power went
  let pulled = false;
  let seen_ = 0; // seconds they have been looking at whoever goes for the breaker
  let before = null;
  let palms = 0; // how far Tanaka has them out
  const euler = new THREE.Euler();
  const q = new THREE.Quaternion();
  const [pos, unit] = [new THREE.Vector3(), new THREE.Vector3(1, 1, 1)];
  return {
    meshes: [room, wreath, one, two, glow, lime, david.group, dorio.group, needles, maine.group, ...jimmy.meshes, ...lucy.meshes, ...tanaka.meshes, ...boy.meshes],
    make() {
      if (made) return [jimmy, lucy, tanaka, boy].every((p) => p.make()) && reel.ready;
      const step = making.next();
      if (step.done) {
        arrived(step.value, room);
        arrived(wreathModel([0, 0, 0]), wreath);
        arrived(needlesModel(at, [1.5, 1.5, 1.2], [-1.0, 1.35, 1.3]), needles);
        arrived(droneModel(), one, two);
        wreath.matrix.copy(chin);
        posed(wreath);
        made = true;
      }
      return false;
    },
    enter() {
      before = null;
    },
    /** Out (1), or on: the hum of it (room-sounds.js). */
    get wrong() {
      return uPower.value < 0.5 ? 1 : 0;
    },
    /** They are shooting. */
    get slowed() {
      return uFire.value;
    },
    has(id) {
      if (id === "breaker") return !pulled;
      return id === "jimmy" || id === "lucy" ? pulled : true;
    },
    touch(id) {
      if (id === "breaker") pulled = true;
      return null;
    },
    update(is, { wants = null } = {}) {
      const seen = is && made;
      // (Whatever the story asks for says whether that has been done: it may
      // have been left, and come back to.)
      if (["chair", "wakes", "breaker", "comes"].includes(wants)) {
        if (wants !== "breaker") pulled = false;
      } else if (["talks", "tape", "tanaka", "needles", "dies"].includes(wants)) pulled = true;
      const deal = ["tanaka", "needles", "dies"].includes(wants);
      const comes_ = wants === "comes"; // David, by himself, to meet him
      const now = shared.uTime.value;
      const dt = before === null || !is ? 0 : Math.min(Math.max(now - before, 0), 0.1);
      before = is ? now : null;
      out = pulled ? out + dt : 0;
      // (Two seconds to see where it is; then half a second out of every two.)
      seen_ = wants === "breaker" && !pulled ? seen_ + dt : 0;
      uFire.value = seen_ > 2.1 && seen_ % 2.1 < 0.6 ? 1 : 0;
      uShots.value = wants === "breaker" ? Math.floor(seen_ / 2.1) : pulled ? uShots.value : 0;
      const strapped = wants === "chair";
      const held = strapped || wants === "wakes";
      room.visible = one.visible = two.visible = seen;
      wreath.visible = seen && strapped;
      david.group.visible = seen && held;
      uPower.value = !pulled ? 1 : out > 0.5 || out === 0 ? 0 : [0, 1, 0, 0.6, 0, 0.3][Math.floor(out * 12)];
      uDark.value = uPower.value < 0.5 ? 1 : 0;
      uAim.value = strapped ? 0 : 1; // (With him strapped in there is nobody to aim at.)
      glow.visible = seen && uPower.value > 0.5;
      lime.visible = seen;
      // Where each of them is; in the chair's pictures, by where that is seen from.
      const [ex, , ez] = [shared.uCam.value.x - at[0], 0, shared.uCam.value.z - at[2]];
      const spot = deal ? "deal" : strapped ? (ex < -1.8 ? "shelves" : ex > 0.6 ? "beside" : "before") : wants === "wakes" || (wants === "breaker" && !pulled) ? null : comes_ ? "before" : "stairs";
      uDying.value = wants === "dies" ? 1 : 0;
      const j = deal ? DEAL[uDying.value ? "dead" : "jimmy"] : JK_AT[spot ?? "stairs"];
      jimmy.stand(here(j.at), j.faces, j.roll ?? 0);
      uJk.value.set(j.at[0], spot ? j.at[2] : -40);
      jimmy.update(seen && spot !== null && !(ez > 90), { arms: spot === "before" ? 0.9 : wants === "tanaka" ? 0.85 : wants === "dies" ? -0.25 : spot === "stairs" || wants === "needles" ? 0.5 : 0, lean: spot === "beside" ? 1 : 0, turn: spot === "beside" ? -0.1 : uDying.value ? 0.62 : 0 });
      const l = LUCY_AT[wants === "wakes" ? "chair" : spot === "stairs" ? "stairs" : "after"];
      lucy.stand(here(l.at), l.faces);
      lucy.update(seen && !strapped && !deal && !comes_);
      const d_ = deal ? DEAL.dorio : DORIO_AT;
      dorio.group.position.set(...here(d_.at));
      dorio.group.rotation.y = d_.faces;
      dorio.update(seen && (spot === "stairs" || deal));
      // (His hands come up when he is asked for them: plans.js has that picture
      // from below, near to.)
      const asked = wants === "needles" || (wants === "tanaka" && shared.uCam.value.y - at[1] < 1.3 && ex > 0.3);
      palms += ((asked ? 1 : 0) - palms) * (1 - Math.exp(-dt * 7));
      tanaka.update(seen && deal && !(wants === "dies" && ex < 0.4), { palms, turn: wants === "tanaka" && ez > 1.2 && ex < 1 ? 0.12 : 0 });
      boy.update(seen && (deal || comes_));
      maine.update(seen && deal && wants !== "tanaka");
      needles.visible = seen && wants === "needles";
      if (!seen) return;
      uClock.value = now % 3600;
      if (held) {
        const t = now;
        const pull = strapped ? 1 : 0.15;
        const tug = pull * (0.5 + 0.5 * Math.sin(t * 2.1)) * (0.6 + 0.4 * Math.sin(t * 13));
        turns.armDL = [0.12 + 0.05 * tug, 0, 0.02];
        turns.armDR = [0.12 + 0.05 * tug, 0, -0.04];
        turns.foreDL = [-1.84 - 0.05 * tug, 0, 0];
        turns.foreDR = [0.1 - 0.05 * tug, -0.78, 0];
        turns.shinDL = [0.06 + 0.08 * tug, 0, 0.02];
        turns.shinDR = [0.02 - 0.06 * tug, 0, -0.02];
        david.update();
      }
      for (const [i, d] of drones.entries()) {
        const [ux, uy, uz] = (wants === "breaker" || pulled) && d.bars ? d.bars : d.up; // (one of them bars the way)
        const [dx, dy, dz] = d.down;
        if (!pulled) {
          d.y = uy;
          d.v = 0;
          const t = now + i * 2.4;
          // They look for whoever moves: at Lucy, and then at you.
          const [tx, tz] = i ? [ex, ez] : wants === "chair" ? [0, 2] : [l.at[0], l.at[2]];
          pos.set(...here([ux + 0.22 * Math.sin(t * 0.7), uy + 0.08 * Math.sin(t * 1.9), uz + 0.18 * Math.sin(t * 0.53)]));
          euler.set(0.42 + 0.05 * Math.sin(t * 1.3), Math.atan2(tx - ux, tz - uz) + 0.25 * Math.sin(t * 0.9), 0.06 * Math.sin(t * 1.7), "YXZ");
        } else {
          const fall = Math.max(0, out - 0.3 - i * 0.12);
          const down = out === 0 ? 1 : Math.min(1, (4.9 * fall * fall) / (uy - dy));
          pos.set(...here([ux + (dx - ux) * down, uy + (dy - uy) * down, uz + (dz - uz) * down]));
          euler.set(0.42 * (1 - down) + 0.16 * down, 0.8 * i + down * 0.7, d.roll * down, "YXZ");
        }
        d.mesh.matrix.compose(pos, q.setFromEuler(euler), unit);
        posed(d.mesh);
      }
    },
    dispose() {
      for (const p of [jimmy, lucy, dorio, david, tanaka, boy, maine]) p.dispose();
      uSheet.value.dispose();
      reel.dispose();
      off();
    },
  };
}
