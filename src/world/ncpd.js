// src/world/ncpd.js: the NCPD, the Night City Police Department, at the foot
// of Arasaka's court on the avenue: three cruisers with their bars going, the
// department's green badge on its pillar, a rail of yellow light along the
// apron, and five officers (crew.js draws them, as it does Maine's crew).
//
// Two flat values a face and an ink line, as the train and the flyer are.
// Four draws: the cars, sign and rail together, what light they throw, and
// the officers and their line.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { pot } from "./cel-paint.js";
import { letter } from "./letters.js";
import { NCPD_GLSL } from "./ncpd-letters.js";
import { BAR, BADGE, K, KINDS, WHEEL, glowModel, postModel } from "./ncpd-model.js";
import { CRUISERS, SIGN } from "./ncpd-places.js";
import { createOfficers } from "./crew.js";

const FAR = 420;
// In the street's light, and out of it.
const PAINT = {
  WHITE: ["#dfeae6", "#6d8890"], SIDE_L: ["#c9d8d5", "#6d8890"], SIDE_R: ["#c9d8d5", "#6d8890"], HOOD: ["#dfeae6", "#6d8890"], BOOT: ["#dfeae6", "#6d8890"], ROOF: ["#dfeae6", "#6d8890"],
  NOSE: ["#a9bcbb", "#5b747e"], TAIL: ["#c9d8d5", "#5b747e"], SCREEN: ["#2a4650", "#1a2d38"], GLASS_L: ["#2a4650", "#1a2d38"], GLASS_R: ["#2a4650", "#1a2d38"],
  DARK: ["#28323e", "#10151f"], TYRE: ["#161a24", "#0a0c14"], HUB: ["#8d9aa6", "#475263"], BAR_RED: ["#ff2b3c", "#ff2b3c"], BAR_BLUE: ["#5aa8ff", "#5aa8ff"],
  SIGN: ["#1fd9b4", "#1fd9b4"], RIM: ["#9dffd2", "#9dffd2"], PILLAR: ["#1fc79a", "#1fc79a"], RAIL: ["#ffd92e", "#ffd92e"], TUBE: ["#ffc81e", "#ffc81e"], CAP: ["#2b3340", "#121722"],
};
const vec = (c) => `vec3(${c.map((v) => v.toFixed(5)).join(", ")})`;
const ink = (hex) => vec(pot(hex));
const INK = ink("#0b0d24");

/** Whether a bar shows its red (0) or its blue (1) at `clock`: a beat of just
 *  under a second, each car on its own. The shader below has the same. */
export const beatAt = (clock, unit) => (clock * 1.15 + unit * 0.31) % 1 < 0.5 ? 0 : 1;
const BEAT = /* glsl */ `
  uniform float uSteady;
  // How lit its red (0) or its blue (1) is now.
  float beat(float hue, float unit) {
    if (uSteady > 0.5) return 0.6;
    float second = step(0.5, fract(uTime * 1.15 + unit * 0.31));
    return hue > 0.5 ? second : 1.0 - second;
  }
`;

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
  ${BEAT}
  ${NCPD_GLSL}
  uniform sampler2D uBadge;
  uniform vec3 uBars[${CRUISERS.length}];
  varying float vKind;
  varying vec2 vAt;
  varying float vInk;
  varying vec3 vWorld;
  varying vec3 vN;
  const vec3 LIT[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][0])).join(", ")});
  const vec3 SHADE[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][1])).join(", ")});
  float in_(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }
  float slab(vec2 p, vec2 r) { vec2 q = abs(p) - r; return max(q.x, q.y); }
  // A slab with its corners cut.
  float cut(vec2 p, vec2 r, float c) { p = abs(p); return max(max(p.x - r.x, p.y - r.y), (p.x + p.y - r.x - r.y + c) * 0.7071); }
  void main() {
    int k = int(floor(vKind + 0.5));
    vec3 n = normalize(vN);
    float sun = sunOut(vWorld);
    vec3 paint = LIT[k];
    vec3 shade = SHADE[k];
    float lit = step(0.36, dot(n, normalize(vec3(-0.5, 0.78, 0.38))));
    float glow = 0.25;
    bool lamp = k == ${K.BAR_RED} || k == ${K.BAR_BLUE} || k >= ${K.SIGN} && k <= ${K.TUBE};
    vec2 p = vAt;
    vec3 own = vec3(-1.0); // (what shines by itself, where it does)
    if (k == ${K.SIDE_L} || k == ${K.SIDE_R}) {
      // Along the flank: a dark sill, black arches, the doors' panel of teal
      // light with a badge and the name in it.
      float read = k == ${K.SIDE_L} ? -1.0 : 1.0;
      float panel = max(slab(p - vec2(-0.04, 0.55), vec2(0.92, 0.17)), (abs(p.x + 0.04) + abs(p.y - 0.55) * 0.55 - 0.96));
      vec3 band = mix(${ink("#174b55")}, ${ink("#1f7f80")}, step(p.y, 0.55 + 0.14 * p.x));
      paint = mix(paint, band, in_(panel));
      shade = mix(shade, band * 0.72, in_(panel));
      vec2 w = vec2((p.x + 0.04) * read - 0.12, p.y - 0.55) / 0.235;
      float name = ncpdInk(w);
      vec2 t = vec2((p.x + 0.04) * read + 0.46, p.y - 0.545);
      float mark = max(max(abs(t.x) * 1.7 + t.y - 0.115, -t.y - 0.1), -max(abs(t.x) * 1.7 + t.y - 0.055, -t.y - 0.062));
      name = max(name, in_(mark));
      if (name > 0.0) own = mix(mix(shade, paint, lit), ${ink("#c4fff4")} * 1.15, name);
      float edge = min(abs(p.x - 0.86), min(abs(p.x + 0.16), abs(p.x + 1.06)));
      float seam = max(edge - 0.006, 0.36 - p.y);
      seam = min(seam, max(abs(p.y - 0.36) - 0.006, abs(p.x + 0.1) - 0.96));
      seam = min(seam, min(slab(p - vec2(-0.02, 0.8), vec2(0.085, 0.014)), slab(p - vec2(-0.92, 0.8), vec2(0.085, 0.014))));
      // Under the panel, and along the bumpers, it is black.
      float low = max(p.y - 0.44, 1.9 - abs(p.x));
      paint = mix(paint, ${ink("#1b222e")}, in_(low));
      shade = mix(shade, ${ink("#10151f")}, in_(low));
      float sill = p.y - 0.335;
      vec2 wheel = vec2(abs(p.x) - ${WHEEL[0].toFixed(2)}, p.y - ${WHEEL[1].toFixed(2)});
      float arch = max(cut(wheel - vec2(0.0, 0.02), vec2(0.42, 0.41), 0.3), -p.y);
      float black = max(in_(seam), max(in_(sill), in_(arch)));
      // The fender's lamp at the nose, the lamp's side at the tail.
      paint = mix(paint, ${ink("#ff9a2e")}, in_(slab(p - vec2(2.2, 0.66), vec2(0.13, 0.04))));
      paint = mix(paint, ${ink("#c71f33")}, in_(slab(p - vec2(-2.33, 0.72), vec2(0.13, 0.055))));
      paint = mix(paint, ${INK}, black);
      shade = mix(shade, ${INK}, black);
      if (own.x >= 0.0 && black > 0.5) own = vec3(-1.0);
    } else if (k == ${K.HOOD}) {
      // The bonnet: grey-green, a white panel on it with the name, read by
      // whoever it is driven at.
      float panel = min(slab(p - vec2(0.0, 1.42), vec2(0.6, 0.26)), slab(p - vec2(0.0, 1.66), vec2(0.72, 0.2)));
      paint = mix(${ink("#8ea5a2")}, paint, in_(panel));
      float name = ncpdInk(vec2(p.x, 1.52 - p.y) / 0.3);
      paint = mix(paint, ${ink("#18222e")}, max(name, in_(abs(abs(p.x) - 0.79 + 0.04 * (p.y - 1.5)) - 0.005)));
      shade = mix(shade, ${ink("#18222e")}, name);
    } else if (k == ${K.BOOT}) {
      paint = mix(${ink("#8ea5a2")}, paint, in_(slab(p - vec2(0.0, -2.08), vec2(0.7, 0.28))));
      paint = mix(paint, ${ink("#18222e")}, ncpdInk(vec2(p.x, p.y + 2.08) / 0.27));
    } else if (k == ${K.ROOF}) {
      paint = mix(${ink("#8ea5a2")}, paint, in_(min(slab(p - vec2(0.0, -0.66), vec2(0.52, 0.27)), slab(p - vec2(0.0, 0.08), vec2(0.52, 0.1)))));
      paint = mix(paint, ${ink("#18222e")}, ncpdInk(vec2(p.x, p.y + 0.66) / 0.24));
    } else if (k == ${K.NOSE}) {
      float grille = cut(p - vec2(0.0, 0.6), vec2(0.52, 0.085), 0.03);
      paint = mix(paint, mix(${ink("#0c1018")}, ${ink("#39475a")}, step(0.5, fract(p.y * 32.0))), in_(grille));
      paint = mix(paint, ${ink("#141a26")}, in_(p.y - 0.49));
      float eye = slab(vec2(abs(p.x) - 0.72, p.y - 0.61), vec2(0.13, 0.055));
      paint = mix(paint, ${INK}, in_(eye - 0.018));
      paint = mix(paint, ${ink("#d9e6e6")}, in_(slab(p - vec2(0.0, 0.42), vec2(0.2, 0.05))));
      paint = mix(paint, ${ink("#1b2330")}, in_(slab(p - vec2(0.0, 0.42), vec2(0.16, 0.022))) * step(0.3, fract(p.x * 21.0)));
      shade = mix(paint * 0.5, paint, 0.3);
      if (eye < 0.0) { own = mix(${ink("#fff3cf")} * 1.1, ${ink("#bfa86a")}, step(0.03, p.y - 0.6)); glow = 0.8; }
    } else if (k == ${K.TAIL}) {
      paint = mix(paint, ${ink("#141a26")}, in_(p.y - 0.52));
      paint = mix(paint, ${ink("#d9e6e6")}, in_(slab(p - vec2(0.0, 0.44), vec2(0.2, 0.05))));
      paint = mix(paint, ${ink("#1b2330")}, in_(slab(p - vec2(0.0, 0.44), vec2(0.16, 0.022))) * step(0.3, fract(p.x * 21.0)));
      paint = mix(paint, ${ink("#18222e")}, ncpdInk((p - vec2(0.0, 0.7)) / 0.2));
      float eye = slab(vec2(abs(p.x) - 0.68, p.y - 0.7), vec2(0.19, 0.06));
      paint = mix(paint, ${INK}, in_(eye - 0.018));
      shade = mix(paint * 0.5, paint, 0.3);
      if (eye < 0.0) { own = mix(${ink("#ff2338")}, ${ink("#8e1226")}, step(0.5, fract(abs(p.x) * 7.6))); glow = 0.8; }
    } else if (k == ${K.SCREEN}) {
      // One pale bar leans across the glass; its frame.
      float bar = abs(p.x * 0.8 - p.y * 0.42 + 0.12) - 0.1;
      paint = shade = mix(paint, ${ink("#7fa3a4")}, in_(bar));
      float rim = min(1.0 - abs(p.x) - 0.2 * p.y, min(p.y, 1.0 - p.y) * 0.55);
      paint = mix(paint, ${ink("#0f1722")}, in_(rim - 0.035));
      shade = paint;
    } else if (k == ${K.GLASS_L} || k == ${K.GLASS_R}) {
      float bar = abs(p.x + (p.y - 1.2) * 0.9 - 0.2) - 0.09;
      paint = shade = mix(paint, ${ink("#7fa3a4")}, in_(bar));
      // White pillars round it and between the doors.
      float top = p.y - 1.375;
      float front = p.x + (p.y - 0.95) * 1.65 - 0.93;
      float back = -p.x + (p.y - 0.98) * 1.5 - 1.56;
      float frame = max(max(top, 0.975 - p.y), max(max(front, back), 0.05 - abs(p.x + 0.16)));
      vec3 post = mix(${ink("#6d8890")}, ${ink("#c9d8d5")}, lit);
      paint = shade = mix(mix(post, ${INK}, in_(frame - 0.02)), paint, in_(frame));
    } else if (k == ${K.HUB}) {
      float r = length(p);
      float a = atan(p.y, p.x);
      paint = mix(${ink("#12151f")}, paint, in_(r - 0.23));
      paint = mix(paint, ${ink("#1c222e")}, in_(max(abs(r - 0.15) - 0.045, abs(fract(a * 0.7958) - 0.5) * r * 1.26 - 0.03)));
      paint = mix(paint, ${ink("#dfe8ea")}, in_(r - 0.055));
      shade = paint * 0.5;
    } else if (k == ${K.BAR_RED} || k == ${K.BAR_BLUE}) {
      float on = beat(k == ${K.BAR_BLUE} ? 1.0 : 0.0, p.x);
      own = mix(paint * 0.2, paint * 1.35 + vec3(0.02, 0.02, 0.03), on);
      glow = mix(0.4, 1.0, on);
    } else if (k == ${K.SIGN}) {
      vec3 art = texture2D(uBadge, p * vec2(0.5) + 0.5).rgb;
      // Light, not board: brightest behind the fans of rays, a slow bar of it
      // climbing, every fourth line a shade under.
      float heart = 1.0 - smoothstep(0.1, 0.95, length(p * vec2(0.9, 1.15) - vec2(0.0, -0.05)));
      own = mix(${ink("#17b8a2")}, ${ink("#5af7d2")}, floor(heart * 4.0 + 0.5) / 4.0) * 1.08;
      own = mix(own, ${ink("#0b6f78")}, art.b);
      own = mix(own, ${ink("#f3ffa6")} * 1.15, art.r);
      own = mix(own, ${ink("#ffffff")} * 1.3, art.g);
      float px = fwidth(vWorld.y);
      own *= 1.0 - 0.13 * step(0.5, fract(vWorld.y * 11.0)) * (1.0 - smoothstep(0.02, 0.05, px));
      own *= 1.0 + 0.14 * (1.0 - step(0.12, fract(vWorld.y * 0.16 - uTime * 0.09)));
      glow = 1.0;
    } else if (k == ${K.RIM}) {
      float px = fwidth(vWorld.y) * 7.0;
      float stripe = mix(step(0.42, fract(vWorld.y * 7.0)), 0.58, smoothstep(0.25, 0.6, px));
      own = mix(${ink("#0d5f5c")}, mix(${ink("#5cf0bd")}, ${ink("#eaffc0")}, step(0.93, abs(p.y * 2.0 - 1.0))), max(stripe, step(0.93, abs(p.y * 2.0 - 1.0)))) * 1.05;
      glow = 1.0;
    } else if (k == ${K.PILLAR}) {
      // Blocks of green light, each its own brightness, climbing.
      vec2 g = vec2(p.x * 2.0, p.y * 2.1 - uTime * 0.22);
      float h = hash12(floor(g) + 3.7);
      vec2 f = abs(fract(g) - 0.5);
      own = mix(${ink("#129a80")}, ${ink("#2fe0ae")}, step(0.34, h));
      own = mix(own, ${ink("#d4fff0")} * 1.1, step(0.78, h));
      own = mix(own, ${ink("#0c7468")}, step(0.455, max(f.x, f.y)));
      glow = 1.0;
    } else if (k == ${K.RAIL}) {
      float along = vWorld.z + vWorld.x;
      float px = fwidth(along) * 9.0;
      own = mix(paint * 1.25, ${ink("#a86a0c")}, step(0.8, fract(along * 9.0)) * (1.0 - smoothstep(0.2, 0.6, px)) * step(abs(n.y), 0.5));
      glow = 1.0;
    } else if (k == ${K.TUBE}) {
      own = paint * 1.2;
      glow = 1.0;
    }
    vec3 col = mix(shade, paint, lit);
    if (sun > 0.0) col = mix(col, sunKept(paint, vWorld), sun);
    if (!lamp) {
      // A bar's light on whatever is turned to it: flat, and gone at once
      // when it turns over.
      for (int i = 0; i < ${CRUISERS.length}; i++) {
        vec3 d = uBars[i] - vWorld;
        float r = length(d);
        if (r > 3.4) continue;
        float falls = in_(r - 2.6 + 0.5 * sin(vWorld.x * 2.3 + vWorld.z * 1.7)) * step(0.05, dot(n, d / r));
        float red = beat(0.0, float(i));
        col = mix(col, col * mix(${vec([0.12, 0.34, 1.25])}, ${vec([1.25, 0.06, 0.1])}, red) + mix(${ink("#0a1c4c")}, ${ink("#5a0a18")}, red), falls * 0.78 * (1.0 - 0.8 * sun));
      }
      // The badge's green on what stands under it.
      vec3 d = vec3(${SIGN.at[0].toFixed(2)}, ${(SIGN.up - 1.5).toFixed(2)}, ${SIGN.at[2].toFixed(2)}) - vWorld;
      col = mix(col, col * vec3(0.35, 1.5, 1.15) + ${ink("#04261f")}, in_(length(d) - 9.0) * step(0.2, dot(n, normalize(d))) * 0.5 * (1.0 - sun));
      float px = fwidth(vInk);
      float w = max(0.013, px * 0.75);
      col = mix(col, ${INK}, (1.0 - smoothstep(w - px * 0.5, w + px * 0.5, vInk)) * (1.0 - smoothstep(0.05, 0.16, px)));
    }
    if (own.x >= 0.0) {
      if (sun > 0.0 && lamp) own = mix(own, own * 0.9, sun);
      col = own;
    }
    col = cityFog(col, vWorld, glow);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const GLOW_VERTEX = /* glsl */ `
  ${COMMON}
  attribute vec2 aCorner;
  attribute vec2 aSize;
  attribute vec3 aLight;
  varying vec2 vC;
  varying vec2 vS;
  varying vec3 vL;
  varying vec3 vWorld;
  void main() {
    vC = aCorner;
    vL = aLight;
    vS = aSize;
    vec3 w = position;
    if (aLight.z > 0.5) {
      vec3 to = normalize(uCam - w);
      vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), to));
      w += to * 0.25 + side * aCorner.x * aSize.x + vec3(0.0, 1.0, 0.0) * aCorner.y * aSize.y;
    } else w.xz += aCorner * aSize;
    vWorld = w;
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }
`;
const GLOW_FRAGMENT = /* glsl */ `
  ${COMMON}
  ${BEAT}
  varying vec2 vC;
  varying vec2 vS;
  varying vec3 vL;
  varying vec3 vWorld;
  float grit(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), f.x), f.y);
  }
  void main() {
    float sun = sunOut(vWorld);
    int hue = int(vL.x + 0.5);
    float on = (hue < 2 ? beat(vL.x, vL.y) : 1.0) * (1.0 - sun * 0.85);
    vec3 col = hue == 0 ? vec3(1.0, 0.05, 0.09) : hue == 1 ? vec3(0.09, 0.3, 1.0) : hue == 2 ? vec3(0.05, 0.75, 0.5) : vec3(0.95, 0.6, 0.05);
    float a;
    if (vL.z > 0.5) {
      // Round the lamp, in two flat steps, each a rough burst, and a thin line
      // of it across.
      float r = length(vC * vec2(1.0, 0.9)) + 0.05 * (hash12(vec2(floor(atan(vC.y, vC.x) * 5.1), vL.y + floor(uTime * 6.0) * (1.0 - uSteady))) - 0.5);
      float e = fwidth(length(vC)) + 0.004;
      a = 0.06 * (1.0 - smoothstep(0.62 - e, 0.62 + e, r)) + 0.13 * (1.0 - smoothstep(0.36 - e, 0.36 + e, r));
      a = max(a, 0.6 * (1.0 - smoothstep(0.012, 0.03, abs(vC.y) + 0.03 * abs(vC.x))));
    } else {
      if (sun > 0.5) discard;
      // Wet ground: two flat steps with a torn edge, and streaks.
      vec2 g = vWorld.xz;
      float torn = (grit(g * 1.7) - 0.5) * 0.42 + (grit(g * vec2(7.0, 5.0)) - 0.5) * 0.16;
      vec2 in_ = vS * (1.0 - abs(vC));
      float d = hue == 3 ? 1.0 - min(in_.x, in_.y) / 0.5 + torn * 0.6 : length(vC) + torn;
      float e = fwidth(d) + 0.01;
      a = (1.0 - smoothstep(0.82 - e, 0.82 + e, d)) * 0.17 + (1.0 - smoothstep(0.5 - e, 0.5 + e, d)) * 0.17;
    }
    a *= on * (1.0 - smoothstep(70.0, 190.0, distance(uCam, vWorld)));
    if (a < 0.004) discard;
    gl_FragColor = vec4(col * a, 0.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** The badge's drawing, a channel a paint: red its traces and rays, green its
 *  words, blue the dark cells behind them. */
export function drawBadge() {
  const canvas = document.createElement("canvas");
  const [W, H] = [1320, 1000];
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d");
  c.fillStyle = "#000";
  c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = "lighter";
  const X = (u) => ((u + 1) / 2) * W;
  const Y = (v) => ((1 - v) / 2) * H;
  /** The outline `by` pixels in from the edge. */
  const inside = (by) => {
    const pts = BADGE.map(([u, v]) => [X(u), Y(v)]);
    const n = pts.length;
    const line = (i) => {
      const [a, b] = [pts[i], pts[(i + 1) % n]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [nx, ny] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      return [nx, ny, nx * a[0] + ny * a[1] + by];
    };
    return pts.map((_, i) => {
      const [a, b] = [line((i + n - 1) % n), line(i)];
      const det = a[0] * b[1] - a[1] * b[0];
      return [(a[2] * b[1] - a[1] * b[2]) / det, (a[0] * b[2] - a[2] * b[0]) / det];
    });
  };
  const path = (pts, shut = false) => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (shut) c.closePath();
  };
  const between = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  // The border, thick, and a thin one in from it.
  c.strokeStyle = "#f00";
  c.lineJoin = "miter";
  c.lineWidth = 26;
  path(inside(22), true);
  c.stroke();
  // Traces round its shoulders, each stopping short of the last, a dot on
  // the end of it.
  c.fillStyle = "#f00";
  for (const [by, foot, over, wide] of [[62, 0.05, 0.96, 9], [88, 0.3, 0.72, 7], [112, 0.55, 0.5, 7], [136, 0.8, 0.34, 7]]) {
    const q = inside(by);
    for (const [side, corner, top, far] of [[3, 4, 5, 6], [0, 7, 6, 5]]) {
      c.lineWidth = wide;
      const from = between(q[side], q[corner], foot);
      const to = between(q[top], q[far], over / 2);
      path([from, q[corner], q[top], to]);
      c.stroke();
      for (const [x, y] of [from, to]) {
        c.beginPath();
        c.arc(x, y, wide * 1.25, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
  // Dark cells: behind the first line, and either side of the rays.
  c.fillStyle = "#00f";
  const cell = (u0, v0, u1, v1, notch = 26) => {
    const [x0, y0, x1, y1] = [X(u0), Y(v1), X(u1), Y(v0)];
    path([[x0 + notch, y0], [x1 - notch, y0], [x1, y0 + notch], [x1, y1], [x0, y1], [x0, y0 + notch]], true);
    c.fill();
  };
  cell(-0.6, 0.4, 0.6, 0.72);
  cell(-0.76, 0.02, -0.52, 0.3);
  cell(0.52, 0.02, 0.76, 0.3);
  // Two fans of rays, like wings, from the middle.
  c.fillStyle = "#c00";
  for (const s of [1, -1]) {
    for (let i = 0; i < 10; i++) {
      const a = (-4 + i * 8.6) * (Math.PI / 180);
      const h = 2.3 * (Math.PI / 180);
      const [r0, r1] = [120, 300 - Math.abs(i - 4) * 9];
      const at = (r, t) => [W / 2 + s * (Math.cos(t) * r * 1.12 + 26), Y(-0.04) - Math.sin(t) * r];
      path([at(r0, a - h), at(r1, a - h), at(r1, a + h), at(r0, a + h)], true);
      c.fill();
    }
  }
  // Bars out to the sides under them, and a chevron in the point.
  c.fillStyle = "#f00";
  for (const s of [1, -1]) for (const [v, u0, u1] of [[-0.035, 0.56, 0.86], [-0.075, 0.64, 0.86]]) c.fillRect(Math.min(X(s * u0), X(s * u1)), Y(v) - 5, ((u1 - u0) / 2) * W, 9);
  c.lineWidth = 11;
  for (const d of [0, 34]) {
    path([[W / 2 - 150 + d * 1.6, Y(-0.6) + d], [W / 2, Y(-0.8) + d * 0.5], [W / 2 + 150 - d * 1.6, Y(-0.6) + d]]);
    c.stroke();
  }
  // The words, cut clear of what is behind them.
  const words = [["NIGHT CITY", 0.56, 610, 92, 1.2], ["POLICE", 0.02, 560, 150, 1.35], ["DEPARTMENT", -0.33, 910, 128, 1.35]];
  for (const [text, v, wide, tall, heavy] of words) {
    c.globalCompositeOperation = "source-over";
    c.strokeStyle = "#00f";
    letter(c, text, W / 2, Y(v), wide + 26, tall + 26, heavy + 1.1);
    c.globalCompositeOperation = "lighter";
    c.strokeStyle = "#0f0";
    letter(c, text, W / 2, Y(v), wide, tall, heavy);
  }
  return canvas;
}

export function createNcpd(scene, shared, { reduced = false, reflectLayer = 2 } = {}) {
  const badge = new THREE.CanvasTexture(drawBadge());
  badge.anisotropy = 8;
  badge.generateMipmaps = true;
  badge.minFilter = THREE.LinearMipmapLinearFilter;
  const bars = CRUISERS.map(({ at, yaw }) => new THREE.Vector3(...BAR).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).add(new THREE.Vector3(...at)));
  const uniforms = { ...shared, uBadge: { value: badge }, uBars: { value: bars }, uSteady: { value: reduced ? 1 : 0 } };
  const post = new THREE.Mesh(postModel(), new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT }));
  post.name = post.material.name = "ncpd";
  post.layers.enable(reflectLayer);
  const light = new THREE.Mesh(
    glowModel(),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: GLOW_VERTEX,
      fragmentShader: GLOW_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -4,
    }),
  );
  light.name = light.material.name = "ncpd_light";
  light.frustumCulled = false;
  const group = new THREE.Group();
  group.name = "ncpd_post";
  group.add(post, light);
  scene.add(group);
  const officers = createOfficers(scene, shared, { reduced });
  const middle = new THREE.Vector3(12, 1, -492);
  return {
    group,
    officers,
    /** Not before the court they stand in is there (`here`). */
    update(here = true) {
      group.visible = here && shared.uCam.value.distanceTo(middle) < FAR;
      const red = reduced || beatAt(shared.uTime.value, 1) < 0.5;
      officers.neon(red);
      officers.update(here);
    },
    dispose() {
      scene.remove(group);
      officers.dispose();
      badge.dispose();
      for (const mesh of [post, light]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
