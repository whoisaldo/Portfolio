// src/world/inside/totentanz.js: the Totentanz, Maelstrom's club, behind the
// red letters under the end of the deck (../maelstrom.js). totentanz-room.js is
// what is in it, totentanz-crowd.js who dances and drinks there,
// totentanz-staff.js the one at the decks and the one with the saw,
// totentanz-beams.js the lasers, totentanz-paint.js its pictures; kit.js the
// paint and the light.
//
// Black and blood red, and white only in cuts: a slot, a wire, one laser in eight
// beats. The light comes from under, out of the floor. Everything goes at 125 beats
// a minute, off uClock, which starts again at a whole one (3600 seconds).
import * as THREE from "three";
import { FACES, arrived, standIn } from "../stand-in.js";
import { createFigure } from "./figure.js";
import { housed, ink, roomGlow, roomPaint, shadeOf } from "./kit.js";
import { createBeams } from "./totentanz-beams.js";
import { createCrowd } from "./totentanz-crowd.js";
import { drawTotentanz } from "./totentanz-paint.js";
import { BEATS, BENCHES, DANCERS, DECKS, LIT, SAW, STOOLS } from "./totentanz-places.js";
import { K, KINDS, TALL, totentanzRoom } from "./totentanz-room.js";
import { decksOf, sawOf } from "./totentanz-staff.js";

const PAINT = {
  WALL: ["#2e0c14", "#0c0508"], PANEL: ["#380d16", "#0f0609"], FLOOR: ["#1c0a10", "#0a0406"], TILE: ["#ffffff", "#ffffff"], CEILING: ["#140910", "#080406"], STEEL: ["#5e3440", "#14080d"], DARK: ["#1c0d14", "#080406"], RUST: ["#7a2418", "#22090d"],
  CHROME: ["#c09aa0", "#3a121d"], PLATE: ["#462430", "#12080c"], CABINET: ["#2a121b", "#0b0508"], CONE: ["#ffffff", "#ffffff"], PIC: ["#ffffff", "#ffffff"], NEON: ["#ffffff", "#ffffff"], SPRAY: ["#ffffff", "#ffffff"], TUBE: ["#ff3424", "#ff3424"], WHITE: ["#fff2ec", "#fff2ec"],
  CHAIN: ["#8a606a", "#2c0f18"], MESH: ["#54262f", "#1a090f"], HUNG: ["#a47e86", "#30101a"], CABLE: ["#10070b", "#060305"], BOTTLE: ["#ff3a2c", "#b01420"], WINDOW: ["#ffffff", "#ffffff"], FIRE: ["#ffffff", "#ffffff"], SPARK: ["#ffffff", "#ffffff"], LEATHER: ["#4e101b", "#16060b"], BRASS: ["#a8682f", "#321311"],
  SCREEN: ["#ffffff", "#ffffff"], DISC: ["#ffffff", "#ffffff"], PAPER: ["#ffffff", "#ffffff"], BLOOD: ["#a80f1a", "#38060e"],
};
// What stands on the floor: [x0, x1, z0, z1].
const STANDS = [
  [-7.5, -2.75, -6, -4.42], [2.75, 7.5, -6, -4.42], [-2.7, 2.7, -6, -3.8], [5.6, 6.2, -3.2, 2.7], [-7.45, -5.78, 4.95, 6], [-4.9, -3.5, 5.02, 5.65], [6.3, 7.1, 4.75, 5.55], [-2.6, -2.0, 5.02, 5.62],
  ...BENCHES.map((z) => [-6.5, -5.9, z - 0.92, z + 0.92]), ...STOOLS.map((z) => [4.97, 5.27, z - 0.15, z + 0.15]), ...[-1.9, 1.9, 5.6].map((x) => [x - 0.12, x + 0.12, 4.43, 4.67]),
];
const near = (v) => v.toFixed(4);

/** Where the beat is, for a line of GLSL: how many there have been. */
const HEAD = /* glsl */ `
  float beats() { return uClock * ${(BEATS / 60).toFixed(5)}; }
  // Which tiles are on: rings out of the middle, rows, a board, a scatter, for
  // eight beats each. A third to a half of them, whichever it is, so that the hall
  // does not go dark and light with it.
  float tileOn(vec2 id, float b) {
    float way = mod(floor(b / 8.0), 4.0);
    if (way < 0.5) return step(mod(floor(length(id) + 0.5) - b, 3.0), 0.5);
    if (way < 1.5) return step(0.5, mod(floor((id.x + 5.0) / 2.0) + floor((id.y + 4.0) / 3.0) + b, 2.0));
    if (way < 2.5) return step(mod(abs(id.x) + abs(id.y) + b, 3.0), 0.5);
    return step(0.58, hash12(id + mod(b, 64.0) * 3.7));
  }
`;
const GLSL = /* glsl */ `
  float beat = beats();
  float f = fract(beat);
  float kick = f < 0.17 ? 1.0 : f < 0.34 ? 0.55 : f < 0.5 ? 0.2 : 0.0;
  if (k == ${K.WALL}) {
    // Concrete in sheets, its bolt holes, what has run down it.
    bare = true;
    float s = max(seam(p.x, 1.5, 0.012), seam(p.y - 0.4, 1.2, 0.012)) * far_(px, 1.2);
    float hole = in_(length(abs(fract(p / vec2(1.5, 1.2) - vec2(0.0, 0.3333)) - 0.5) * vec2(1.5, 1.2) - vec2(0.5, 0.38)) - 0.022);
    float run = step(0.58, noise(vec2(p.x * 2.1, p.y * 0.28))) * step(0.45, noise(vec2(p.x * 9.0, 2.0)));
    float patch_ = step(0.6, noise(p * 0.9 + 7.0));
    lit *= (1.0 - 0.22 * run) * (1.0 - 0.12 * patch_);
    dim *= (1.0 - 0.3 * run) * (1.0 - 0.18 * patch_);
    lit = mix(lit, lit * 0.45, max(s, hole));
    dim = mix(dim, dim * 0.45, max(s, hole));
    caught = 0.9;
  } else if (k == ${K.PANEL}) {
    // The hotel's: panels to the hip, a paper of black leaves over them, and
    // the concrete where it has come away.
    bare = true;
    vec2 q = p;
    float low = step(q.y, 1.02);
    float gone = in_(0.6 - noise(q * vec2(0.8, 0.6) + 3.0) - 0.12 * noise(q * 5.0));
    vec2 c = (fract(vec2(q.x / 0.42 + 0.5 * mod(floor(q.y / 0.36), 2.0), q.y / 0.36)) - 0.5) * vec2(0.42, 0.36);
    float leaf = min(abs(length(c * vec2(1.7, 0.95)) - 0.115) - 0.012, max(abs(c.x) - 0.007, abs(c.y) - 0.13));
    leaf = in_(leaf) * far_(px, 0.36) * (1.0 - low) * (1.0 - gone);
    vec2 r = vec2((fract(q.x / 0.8) - 0.5) * 0.8, q.y - 0.52);
    float frame = in_(abs(rect(r, vec2(0.0), vec2(0.3, 0.33))) - 0.012);
    float rail = in_(abs(q.y - 1.02) - 0.03);
    lit = mix(lit, lit * 0.62, leaf);
    dim = mix(dim, dim * 0.4, leaf);
    lit = mix(lit, mix(lit * 0.72, lit * 0.3, frame), low);
    dim = mix(dim, mix(dim * 0.7, dim * 0.3, frame), low);
    lit = mix(lit, ${ink("#3e141b")}, gone * (1.0 - low));
    dim = mix(dim, ${ink("#13080c")}, gone * (1.0 - low));
    lit = mix(lit, ${ink("#7a3a20")}, rail);
    dim = mix(dim, ${ink("#220b0d")}, rail);
    float run = step(0.62, noise(vec2(q.x * 2.6, q.y * 0.3))) * step(0.5, noise(vec2(q.x * 11.0, 1.0)));
    lit *= 1.0 - 0.25 * run;
    dim *= 1.0 - 0.3 * run;
  } else if (k == ${K.FLOOR}) {
    // Black stone, wet; the lit floor's light lies out over it in steps.
    bare = true;
    own = true;
    vec2 id = floor(p / 1.1);
    float grout = max(seam(p.x, 1.1, 0.008), seam(p.y, 1.1, 0.008)) * far_(px, 1.1);
    float crack = in_(abs(noise(p * 1.6 + 11.0) - 0.5) - 0.006) * step(0.5, noise(p * 0.6));
    vec2 q = abs(p) - vec2(${near(LIT.x)}, ${near(LIT.z)});
    float off = length(max(q, 0.0)) + 0.35 * noise(p * 2.4) + 0.1 * noise(p * 8.0);
    lit = ${ink("#0d0509")};
    lit = mix(lit, ${ink("#1e080f")}, in_(off - 2.3));
    lit = mix(lit, ${ink("#3a0a13")}, in_(off - 1.15));
    lit = mix(lit, ${ink("#6e0e19")}, in_(off - 0.52 - 0.12 * kick));
    // Water, standing: a long red streak in it for each lamp behind.
    float wet = noise(p * vec2(0.75, 0.9) + 21.0);
    float pool = in_(0.64 - wet);
    lit = mix(lit, mix(${ink("#0c060a")}, ${ink("#c01a24")}, step(0.62, noise(vec2(p.x * 3.1, p.y * 0.4 + floor(uClock * 8.0) * 0.02)))), pool * 0.8);
    lit = mix(lit, ${ink("#ff6a50")}, in_(abs(0.64 - wet) - 0.004) * 0.6);
    lit = mix(lit, lit * 0.5, max(grout, crack));
    lit = mix(lit, ${ink("#090408")}, 0.85 * ${shadeOf(STANDS, [0, 0])});
  } else if (k == ${K.TILE}) {
    // Glass over red tube: on or off, whole tiles at a time.
    own = true;
    bare = true;
    vec2 g = p / ${near(LIT.tile)} + vec2(0.0, 0.5);
    vec2 id = floor(g);
    vec2 q = (fract(g) - 0.5) * ${near(LIT.tile)};
    float on_ = tileOn(id, floor(beat));
    float dead = step(0.955, hash12(id + 41.0));
    float sick = step(0.93, hash12(id + 87.0)) * step(0.5, fract(sin(floor(uClock * 3.0)) * 57.3));
    on_ *= (1.0 - dead) * (1.0 - sick);
    float mid_ = max(abs(q.x), abs(q.y));
    vec3 hot = mix(${ink("#d81822")}, ${ink("#ff3a26")}, step(0.0, 0.5 - f));
    vec3 lamp_ = mix(hot, ${ink("#ff8a64")}, in_(mid_ - 0.17 - 0.05 * noise(p * 6.0)));
    lit = mix(mix(${ink("#360914")}, ${ink("#4e0c18")}, in_(mid_ - 0.2)), lamp_, on_);
    lit = mix(lit, ${ink("#1a0810")}, dead);
    // One row, white, for the first beat of sixteen.
    float cut = (1.0 - step(1.0, mod(beat, 16.0))) * step(abs(id.y - mod(floor(beat / 16.0) * 3.0, 7.0) + 3.0), 0.5) * step(1.0, beat);
    lit = mix(lit, mix(${ink("#ffd8ca")}, ${ink("#fff6f2")}, in_(mid_ - 0.26)), cut * (1.0 - dead));
    // Scuffed, cracked, and danced on.
    float scuff = step(0.66, noise(p * vec2(7.0, 2.3))) * step(0.5, noise(p * 1.3 + 4.0));
    lit *= 1.0 - 0.26 * scuff;
    float crack = in_(abs(noise(p * 2.3 + 3.0) - 0.5) - 0.008) * step(0.66, hash12(id + 7.0));
    lit = mix(lit, ${ink("#14060c")}, crack);
    lit = mix(lit, ${ink("#10060b")}, in_(${near(LIT.tile / 2 - 0.028)} - mid_));
    float feet = 9.0;
    for (int i = 0; i < ${DANCERS.length}; i++) feet = min(feet, length((p - AT[i]) * vec2(1.0, 1.15)));
    lit = mix(lit, lit * 0.3, in_(feet - 0.24 - 0.06 * noise(p * 6.0)));
    glow = 0.3 + 0.6 * max(on_, cut);
  } else if (k == ${K.CEILING}) {
    bare = true;
    on = 0.0;
    float s = max(seam(p.x, 1.25, 0.02), seam(p.y, 1.25, 0.02));
    dim = mix(dim, dim * 0.4, s);
    caught = 0.35;
  } else if (k == ${K.CONE}) {
    // Told from its middle, 0 to 1: its surround, its dish, its cap, a wire
    // of red round it.
    own = true;
    float r = length(p);
    float a = atan(p.y, p.x);
    float side = p.x * 0.55 - p.y * 0.83;
    lit = ${ink("#12080d")};
    lit = mix(lit, ${ink("#28111a")}, in_(r - 0.86));
    lit = mix(lit, ${ink("#1b0c13")}, in_(r - 0.74));
    lit = mix(lit, mix(${ink("#54202c")}, ${ink("#8c2834")}, kick), in_(max(r - 0.74, 0.2 - side)));
    float rib = in_(abs(fract(r * 9.0) - 0.5) / 9.0 - 0.006) * step(0.3, r) * step(r, 0.7) * far_(px, 0.11);
    lit *= 1.0 - 0.4 * rib;
    lit = mix(lit, ${ink("#0e060a")}, in_(r - 0.3));
    lit = mix(lit, ${ink("#7c4450")}, in_(max(r - 0.23, 0.02 - side)));
    lit = mix(lit, mix(${ink("#7a0e18")}, ${ink("#ff3424")}, step(0.3, kick)), in_(abs(r - 0.93) - 0.03));
    for (int i = 0; i < 6; i++) { float b = float(i) * 1.0472 + 0.5; lit = mix(lit, ${ink("#a87680")}, in_(length(p - vec2(cos(b), sin(b)) * 0.8) - 0.03)); }
    glow = 0.4;
  } else if (k == ${K.CABINET}) {
    float carpet = step(0.55, hash12(floor(p * 46.0))) * far_(px, 0.022);
    lit *= 1.0 - 0.16 * carpet;
    dim *= 1.0 - 0.2 * carpet;
    caught = 0.4;
  } else if (k == ${K.STEEL} || k == ${K.PLATE}) {
    // Sheet, with a weld here and there and what has rubbed it bright.
    float worn = step(0.72, noise(p * vec2(3.0, 7.0) + 9.0));
    lit = mix(lit, lit * 1.4, worn * 0.7);
    dim = mix(dim, dim * 0.7, step(0.6, noise(p * 2.2)));
    if (k == ${K.PLATE}) {
      float stud = in_(length((fract(p / 0.24) - 0.5) * 0.24) - 0.014) * far_(px, 0.24);
      lit = mix(lit, ${ink("#c8909a")}, stud);
      dim = mix(dim, ${ink("#5a222e")}, stud);
    }
  } else if (k == ${K.RUST}) {
    float s = step(0.52, noise(p * 5.0));
    lit *= 1.0 - 0.3 * s;
    dim *= 1.0 - 0.3 * s;
  } else if (k == ${K.CHROME} || k == ${K.HUNG}) {
    // A hard dark band in it, and a white under that.
    float s = dot(n, normalize(uCam - vWorld));
    lit = mix(lit, dim, in_(abs(s - 0.5) - 0.12));
    lit = mix(lit, ${ink("#fff8f4")}, in_(abs(s - 0.9) - 0.035));
    if (k == ${K.HUNG}) { float rib = in_(abs(fract(vWorld.y * 15.0) - 0.5) / 15.0 - 0.006); lit = mix(lit, ${ink("#14060c")}, rib); dim = mix(dim, ${ink("#0a0306")}, rib); }
    dim = mix(dim, ${ink("#8a2a34")}, in_(abs(s - 0.93) - 0.03));
    bare = true;
  } else if (k == ${K.PIC} || k == ${K.PAPER}) {
    own = true;
    lit = pic(p) * (k == ${K.PIC} ? 1.0 : mix(0.42, 0.9, on));
    if (k == ${K.PIC}) glow = 0.6;
  } else if (k == ${K.NEON}) {
    // Red tube; and in the hotel's, two letters that have had enough.
    vec3 c = pic(p);
    own = true;
    glow = 1.0;
    bool hotel = p.y < ${near(1 - 420 / 1024)} && p.x > 0.4;
    float x = (p.x * 1024.0 - ${near(424 + 175)}) + 163.0; // (along the word)
    float out_ = !hotel ? 0.0 : (x > 72.0 && x < 150.5) || x > 274.0 ? 1.0 : x > 150.5 && x < 216.0 ? step(0.62, fract(sin(floor(uClock * 5.0)) * 43.7)) : 0.0;
    if (max(c.r, c.g) < 0.02) discard;
    lit = c * mix(1.0, 0.12, out_) * (0.9 + 0.16 * kick);
  } else if (k == ${K.SPRAY}) {
    vec3 c = pic(p);
    if (max(c.r, c.g) < 0.1) discard;
    own = true;
    bare = true;
    lit = c * mix(0.62, 1.0, on) * (1.0 - 0.25 * step(0.62, noise(p * 90.0)));
  } else if (k == ${K.TUBE}) { own = true; glow = 1.0; lit = mix(lit, ${ink("#ffb090")}, in_(0.86 - dot(n, normalize(uCam - vWorld)))); }
  else if (k == ${K.WHITE}) { own = true; glow = 1.0; }
  else if (k == ${K.CHAIN}) {
    // Links, one flat and one on its edge.
    bare = true;
    vec2 q = vec2((p.x - 0.5) * 0.09, (fract(p.y / 0.14) - 0.5) * 0.14);
    float ring_ = abs(length(vec2(q.x, max(abs(q.y) - 0.03, 0.0))) - 0.024) - 0.008;
    float edge = max(abs(q.x) - 0.009, 0.03 - abs(q.y));
    if (min(ring_, edge) > 0.004) discard;
  } else if (k == ${K.MESH}) {
    bare = true;
    vec2 q = abs(fract(vec2(p.x + p.y, p.x - p.y) / 0.085) - 0.5) * 0.085;
    if (min(q.x, q.y) > max(0.0045, px * 0.35)) discard;
  } else if (k == ${K.BOTTLE}) {
    own = true;
    glow = 0.8;
    float s = dot(n, normalize(uCam - vWorld));
    lit = mix(${ink("#8a0c18")}, ${ink("#ff3626")}, in_(0.42 - s));
    lit = mix(lit, ${ink("#ffc8b0")}, in_(abs(s - 0.93) - 0.03));
  } else if (k == ${K.WINDOW}) {
    // The brown night, and the lights of the place across the way.
    own = true;
    glow = 0.7;
    lit = mix(${ink("#8a3a1e")}, ${ink("#4a1a16")}, step(0.8 + 0.12 * noise(vec2(p.x * 2.0, 1.0)), p.y));
    lit = mix(lit, ${ink("#280e12")}, step(1.35 + 0.15 * noise(vec2(p.x * 1.3, 5.0)), p.y));
    float x = p.x * 3.1;
    float roof = 0.25 + 0.75 * hash12(vec2(floor(x), 3.0));
    vec2 w = vec2(fract(p.x * 12.4), fract(p.y * 9.0));
    vec3 house = mix(${ink("#1a090d")}, ${ink("#ff9a3e")}, step(0.72, hash12(floor(vec2(p.x * 12.4, p.y * 9.0)))) * step(0.3, w.x) * step(0.35, w.y));
    lit = mix(lit, house, step(p.y, roof));
  } else if (k == ${K.FIRE}) {
    // Tongues, a new drawing eight times a second.
    own = true;
    bare = true;
    glow = 1.0;
    float t = floor(uClock * 8.0);
    float x = p.x + (noise(vec2(p.y * 3.0 - t * 0.7, t * 0.31 + vWorld.x)) - 0.5) * 0.9 * p.y;
    float d = abs(x) - 0.78 * (1.0 - p.y) * (0.55 + 0.65 * noise(vec2(p.x * 2.6 + t * 0.9, p.y * 2.0 - t * 0.8)));
    if (d > 0.0) discard;
    lit = d < -0.34 ? ${ink("#fff0c8")} : d < -0.17 ? ${ink("#ffb03e")} : ${ink("#ff4a1e")};
  } else if (k == ${K.SPARK}) {
    // Off the saw: a few lines, thrown out and down.
    own = true;
    bare = true;
    glow = 1.0;
    float t = floor(uClock * 12.0);
    float d = 1.0;
    float busy = step(0.35, fract(sin(floor(uClock * 1.7)) * 91.3));
    for (int i = 0; i < 9; i++) {
      float s = hash12(vec2(float(i), t));
      float a = 0.35 + 2.4 * hash12(vec2(float(i) + 9.0, t));
      vec2 way = vec2(cos(a), sin(a) * 1.1);
      vec2 a0 = vec2(0.0, 0.2) + way * s * 0.45;
      vec2 a1 = a0 + way * (0.1 + 0.2 * s) - vec2(0.0, 0.14 * s);
      d = min(d, bar(p, a0, a1, 0.009));
    }
    d = min(d, length(p - vec2(0.0, 0.2)) - 0.06 - 0.03 * hash12(vec2(t, 1.0)));
    if (d > 0.0 || busy < 0.5) discard;
    lit = d < -0.03 ? ${ink("#ffffff")} : ${ink("#ffd08a")};
  } else if (k == ${K.SCREEN}) {
    // What is playing: bars, up with the beat; the skull of it between.
    own = true;
    glow = 0.9;
    vec2 q = p - vec2(0.62, 0.26);
    float col_ = floor(p.x / 0.0517);
    float high = (0.12 + 0.38 * hash12(vec2(col_, floor(beat * 4.0)))) * (0.35 + 0.65 * max(kick, 0.3));
    float bar_ = step(abs(fract(p.x / 0.0517) - 0.5), 0.36) * step(fract(p.y / 0.026), 0.72) * step(p.y - 0.02, high);
    lit = mix(${ink("#1c050a")}, mix(${ink("#e01c22")}, ${ink("#ffd0b8")}, step(0.36, p.y)), bar_);
    float face = min(length(q * vec2(1.0, 0.9) - vec2(0.0, 0.05)) - 0.15, rect(q, vec2(0.0, -0.13), vec2(0.075, 0.07)));
    lit = mix(lit, ${ink("#ff4030")}, in_(face - 0.012 * kick));
    vec2 e = vec2(abs(q.x) - 0.058, q.y - 0.035);
    lit = mix(lit, ${ink("#1c050a")}, in_(min(length(e) - 0.04, max(abs(fract(q.x / 0.03) - 0.5) * 0.03 - 0.004, abs(q.y + 0.15) - 0.04))));
    lit = mix(lit, ${ink("#fff0e6")}, in_(length(e) - 0.013 - 0.01 * kick));
    lit *= 1.0 - 0.18 * step(0.5, fract(p.y * 90.0)) * far_(px, 0.011);
  } else if (k == ${K.DISC}) {
    own = true;
    float r = length(p);
    float a = atan(p.y, p.x) + uClock * 3.5;
    lit = mix(${ink("#0e060a")}, ${ink("#2c141c")}, step(0.5, fract(r * 11.0)) * far_(px, 0.09));
    lit = mix(lit, ${ink("#b8848c")}, step(cos(a * 2.0), -0.93) * step(0.36, r));
    lit = mix(lit, ${ink("#ff3424")}, in_(r - 0.34));
    lit = mix(lit, ${ink("#fff0ea")}, in_(max(abs(sin(a)) * r - 0.045, r - 0.3)) * step(0.0, cos(a)));
  } else if (k == ${K.LEATHER}) {
    lit = mix(lit, ${ink("#c0424a")}, step(0.76, noise(p * vec2(8.0, 15.0))) * 0.7);
  } else if (k == ${K.BLOOD}) { caught = 0.6; glow = 0.5; }
  else if (k == ${K.CABLE}) bare = true;
`;

export function createTotentanz(scene, shared, { at, reduced = false }) {
  const here = ([x, y, z]) => [at[0] + x, at[1] + y, at[2] + z];
  const clock = { value: 0 };
  const paint = new THREE.CanvasTexture(drawTotentanz());
  paint.anisotropy = 8;
  paint.minFilter = THREE.LinearMipmapLinearFilter;
  const uniforms = { ...shared, uSheet: { value: paint }, uClock: clock };
  const material = roomPaint({
    name: "totentanz",
    kinds: KINDS,
    paint: PAINT,
    uniforms,
    glsl: GLSL,
    head: `const vec2 AT[${DANCERS.length}] = vec2[](${DANCERS.map(([x, z]) => `vec2(${near(x)}, ${near(z)})`).join(", ")});\n${HEAD}`,
    lamps: [{ at: here([0, 4.9, 0.4]), reach: 8.2 }, { at: here([-5.2, 2.5, -0.4]), reach: 4.6 }],
    neons: [
      { at: here([0, 0.1, 0]), reach: 7, hex: "#b00e18", most: 0.5 },
      { at: here([0, 4.7, -4.9]), reach: 6.5, hex: "#a81218", most: 0.4 },
      { at: here([5.3, 0.5, -0.2]), reach: 3.6, hex: "#ff3a28", most: 0.5 },
      { at: here([6.6, 1.8, -0.2]), reach: 3.4, hex: "#ff4a30", most: 0.5 },
      { at: here([-6.2, 2.3, -0.5]), reach: 3.4, hex: "#d83a2a", most: 0.42 },
      { at: here([-2.3, 1.3, 5.2]), reach: 2.2, hex: "#c8341a", most: 0.45 },
      { at: here([-6.5, 1.3, 4.5]), reach: 2.2, hex: "#ff3a2c", most: 0.5 },
    ],
  });
  material.side = THREE.DoubleSide;
  // The cones go out on the beat, and what hangs from the ceiling moves with it,
  // the lower the more.
  material.vertexShader = material.vertexShader.replace("void main() {", /* glsl */ `uniform float uClock;
      void main() {`).replace("vec4(position, 1.0)", "vec4(moved, 1.0)").replace("vKind = aKind;", /* glsl */ `vKind = aKind;
        float beat = floor(uClock * ${(BEATS / 60).toFixed(5)} * 6.0) / 6.0;
        float hit = (1.0 - fract(beat)) * (1.0 - fract(beat));
        vec3 moved = position;
        if (aKind == ${K.CONE}.0) moved.z += 0.075 * hit * step(length(aAt), 0.8);
        else if (aKind == ${K.CHAIN}.0 || aKind == ${K.HUNG}.0) moved.xz += (${near(at[1] + TALL)} - position.y) * 0.016 * vec2(sin(beat * 1.5708 + position.x), cos(beat * 0.7854 + position.z));`);
  const room = new THREE.Mesh(standIn(FACES), material);
  const flat = (x0, x1, z0, z1, y, hex, most, seed) => ({ pts: [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]].map(here), hex, most, seed });
  // A lamp's light in the smoke: from `a`, `r` wide there, to `b`, `s` wide.
  const shaft = ([ax, ay, az], r, [bx, by, bz], s, hex, most) => [
    { shape: "sheet", hex, most, pts: [[bx - s, by, bz], [bx + s, by, bz], [ax + r, ay, az], [ax - r, ay, az]].map(here) },
    { shape: "sheet", hex, most, pts: [[bx, by, bz - s], [bx, by, bz + s], [ax, ay, az + r], [ax, ay, az - r]].map(here) },
  ];
  const glow = roomGlow([
    flat(4.4, 6.2, -3.6, 3.1, 0.02, "#ff2a20", 0.17, 2),
    flat(-3.6, -1.0, 4.1, 6.0, 0.021, "#ff7a22", 0.46, 5),
    flat(-6.2, -4.4, -4.0, 3.2, 0.02, "#ff7a62", 0.14, 9),
    flat(-2.9, 2.9, -4.1, -3.2, 0.024, "#ffd8ca", 0.2, 4),
    flat(-1.7, 1.7, 4.2, 6.1, 0.022, "#ff2a20", 0.24, 7),
    ...BENCHES.flatMap((z) => shaft([-6.2, 2.24, z], 0.18, [-6.2, 1.05, z], 0.52, "#ffe8dc", 0.07)),
    ...[[-4.6, -2.7, 0.5, 0.28], [-1.5, -2.7, 0.22, 0.28], [1.5, -2.7, -0.22, 0.28], [4.6, -2.7, -0.5, 0.28], [-4.6, 3.0, 0.5, -0.3], [4.6, 3.0, -0.5, -0.3]].flatMap(([x, z, dx, dz]) => shaft([x + dx * 0.4, 4.7, z + dz * 0.5], 0.1, [x + dx * 2.4, 0.3, z + dz * 2.6], 0.85, "#ff2a1e", 0.05)),
    { shape: "smoke", hex: "#5a2a2a", most: 0.6, seed: 2, pts: [[-2.75, 1.5, 5.3], [-1.85, 1.5, 5.3], [-1.85, 3.0, 5.3], [-2.75, 3.0, 5.3]].map(here) },
  ], uniforms, "totentanz_glow");
  const beams = createBeams(shared, clock, at);
  const off = housed(scene, [room, glow, beams]);
  const crowd = createCrowd(scene, shared, clock, at);
  const staff = [
    createFigure(scene, shared, decksOf({ at: here([0, 5.4, -6.4]), hex: "#ff3222" }), { at: here(DECKS.at), faces: DECKS.faces, reduced }),
    createFigure(scene, shared, sawOf({ at: here([-7.6, 2.6, -2.6]), hex: "#ff4632" }), { at: here(SAW.at), faces: SAW.faces, reduced }),
  ];
  const making = totentanzRoom(at);
  let made = false;
  return {
    meshes: [room, glow, beams, ...crowd.meshes, ...staff.flatMap((s) => s.meshes)],
    make() {
      if (made) return crowd.make() && staff.every((s) => s.make());
      const step = making.next();
      if (step.done) arrived(step.value, room);
      made = Boolean(step.done);
      return false;
    },
    update(is) {
      room.visible = glow.visible = beams.visible = is && made;
      if (!reduced) clock.value = shared.uTime.value % 3600;
      crowd.update(is);
      for (const s of staff) s.update(is);
    },
    dispose() {
      for (const s of staff) s.dispose();
      crowd.dispose();
      off();
      paint.dispose();
    },
  };
}
