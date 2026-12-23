// src/world/inside/bell.js: The Bell Loft, a pump house on a roof once, where
// Odalys Brandt lives with what she brought up from thirty years of mending
// cables. bell-room.js is what is in it, odalys.js is her, bell-sea.js where the
// bell goes, bell-paint.js its pictures; kit.js the paint and the light.
//
// Petrol green, as deep water is, and one amber lamp. Strike the bell and a ring
// goes out from it: past it there are no walls, only the sea floor, and what
// stood in the room is a pale line round a dark shape. Strike it again and the
// ring comes back in.
import * as THREE from "three";
import { FACES, arrived, standIn } from "../stand-in.js";
import { drawBell } from "./bell-paint.js";
import { K, KINDS, ROUNDS, bellRoom } from "./bell-room.js";
import { createSea } from "./bell-sea.js";
import { createFigure } from "./figure.js";
import { housed, ink, roomGlow, roomPaint, shadeOf } from "./kit.js";
import { odalysOf } from "./odalys.js";

const PAINT = {
  WALL: ["#3a7a74", "#123a42"], CEILING: ["#1e4a4c", "#0d2a32"], VIEW: ["#ffffff", "#ffffff"], FLOOR: ["#5a5a44", "#132e34"], FRAME: ["#4f8f84", "#184650"], DARK: ["#24403f", "#0a1c22"], METAL: ["#9ab8a8", "#345c60"],
  COPPER: ["#d8813c", "#6a3a30"], WOOD: ["#9a6238", "#43302e"], PIC: ["#ffffff", "#ffffff"], GLOW: ["#ffffff", "#ffffff"], WATER: ["#ffffff", "#ffffff"], WOOL: ["#c8b27a", "#4c5a50"], CANVAS: ["#c0a878", "#4a5a54"], ROPE: ["#d0b888", "#5a5c50"],
  GLASS: ["#7fd8b8", "#1f6a66"], LAMP: ["#ffe2a0", "#ffe2a0"], EMBER: ["#ffffff", "#ffffff"], RED: ["#d8482c", "#5a2230"], WHITE: ["#e8e0c8", "#6c8a86"], RUG: ["#a8482e", "#3c2a34"], BRASS: ["#f6c052", "#c07a34"], LEAF: ["#5a9a54", "#1c4c44"],
};
// What stands on the floor: [x0, x1, z0, z1].
const STANDS = [[-4.46, -3.6, -2.5, 0.7], [-4.5, -1.9, 2.7, 3.5], [-2.84, -2.4, 1.98, 2.42], [-0.41, 0.41, -0.41, 0.41], [-1.75, -0.95, -3.5, -2.74], [3.2, 4.5, -3.5, -1.2], [3.38, 4.42, -0.12, 1.12], [3.4, 4.1, 2.44, 2.96], [3.94, 4.46, 1.4, 2.05], [1.5, 2.16, -2.88, -1.9], [1.06, 1.34, -2.9, -2.6], [2.42, 2.82, -2.95, -2.55]];
const REACH = 9.5; // metres the ring goes: past the furthest corner
const holes = ROUNDS.map(([x, y, r]) => `length(p - vec2(${x.toFixed(2)}, ${y.toFixed(2)})) < ${r.toFixed(2)}`).join(" || ");

const GLSL = (at) => /* glsl */ `
  vec3 o = vWorld - vec3(${at.map((v) => v.toFixed(2)).join(", ")});
  if (k == ${K.WALL}) {
    if (o.z < -3.49 && (${holes})) discard;
    // Plates, riveted, and what has run down them.
    bare = true;
    vec2 q = vec2(p.x + 0.65 * mod(floor(p.y / 1.05), 2.0), p.y);
    float s = max(seam(q.x, 1.3, 0.008), seam(q.y, 1.05, 0.008)) * far_(px, 0.4);
    vec2 r = vec2(fract(q.x / 1.3) * 1.3, fract(q.y / 1.05) * 1.05);
    vec2 e = vec2(min(r.x, 1.3 - r.x), min(r.y, 1.05 - r.y));
    float along = e.x < e.y ? r.y : r.x;
    float rivet = in_(length(vec2(min(e.x, e.y) - 0.05, (fract(along / 0.15) - 0.5) * 0.15)) - 0.013) * far_(px, 0.06);
    float run = step(0.6, noise(vec2(p.x * 3.1, p.y * 0.3))) * step(0.52, noise(vec2(p.x * 11.0, 5.0)));
    // (Rust starts at a seam and runs down from it.)
    float rust = step(0.63, noise(vec2(p.x * 7.0, p.y * 1.6) + 11.0)) * in_(0.62 - r.y - 0.3 * noise(p * 5.0));
    float low = in_(p.y - 0.95 - 0.1 * noise(p * 4.0));
    lit = mix(lit, ${ink("#2c605e")}, low);
    dim = mix(dim, ${ink("#0e2e36")}, low);
    lit *= 1.0 - 0.13 * run;
    lit = mix(lit, ${ink("#8a5a3a")}, rust * 0.7);
    dim = mix(dim, ${ink("#2c3434")}, rust * 0.6);
    lit = mix(lit, mix(lit * 0.5, lit * 1.35, rivet), max(s, rivet));
    dim = mix(dim, mix(dim * 0.6, dim * 1.4, rivet), max(s, rivet));
    on *= in_(length(o - vec3(0.0, 2.1, 0.0)) - 4.35 - 0.45 * noise(p * 2.0));
    caught = 0.8;
  } else if (k == ${K.CEILING}) {
    bare = true;
    float s = seam(p.x, 0.5, 0.012) * far_(px, 0.5);
    dim = mix(dim, dim * 0.6, s);
    on = 0.0;
    caught = 0.3;
  } else if (k == ${K.FLOOR}) {
    // Deck: narrow boards, tarred between; the lamp on the middle of them.
    float row = floor(p.x / 0.16);
    float ends = seam(p.y + hash12(vec2(row, 3.0)) * 2.1, 2.1, 0.006);
    float gap = max(seam(p.x, 0.16, 0.007), ends) * far_(px, 0.16);
    float tone = 0.16 * hash12(vec2(row, floor((p.y + hash12(vec2(row, 3.0)) * 2.1) / 2.1)));
    float round_ = length(p) + 0.26 * noise(p * 3.0);
    vec3 hi = mix(${ink("#4a5a48")}, ${ink("#a8854e")}, in_(round_ - 1.9));
    lit = mix(${ink("#163a40")}, hi, in_(round_ - 3.35)) * (1.0 - tone);
    lit = mix(lit, lit * 0.5, gap);
    float wet = step(0.64, noise(p * 1.1 + 7.0)) * in_(p.y + 0.9);
    lit = mix(lit, ${ink("#2f7a76")}, wet * 0.35);
    lit = mix(lit, ${ink("#0a2028")}, 0.8 * ${shadeOf(STANDS, [0, 0])});
    own = true;
  } else if (k == ${K.VIEW}) {
    own = true;
    glow = 0.7;
    lit = pic(p);
    // The lighthouse: its beam goes round, and looks at the room once a turn.
    vec2 q = (p - vec2(${(516 / 1024).toFixed(4)}, ${(1 - 110 / 1024).toFixed(4)})) * 1024.0;
    float turn = uClock * 0.7;
    float side = cos(turn);
    float beam = step(0.0, q.x * side) * in_(abs(q.x) - 560.0 * abs(side)) * in_(abs(q.y) - 3.0 - abs(q.x) * 0.055);
    lit = mix(lit, ${ink("#ffe2a0")}, beam * 0.3);
    lit = mix(lit, ${ink("#fff4d0")}, in_(length(q) - 9.0 - 34.0 * smoothstep(0.93, 1.0, sin(turn))) * 0.9);
    lit *= 1.0 - 0.25 * step(0.97, noise(vec2(p.x * 260.0 + p.y * 40.0, p.y * 9.0 + uClock * 6.0)));
  } else if (k == ${K.PIC}) {
    own = true;
    lit = pic(p) * mix(${ink("#5a9a98")}, ${ink("#fff0d0")}, on);
  } else if (k == ${K.GLOW}) {
    own = true;
    glow = 0.85;
    lit = pic(p);
    // On the receivers' screen the line that hums (its cut in the sheet).
    vec2 q = vec2(p.x * 1024.0 - 424.0, (1.0 - p.y) * 1024.0 - 518.0);
    if (q.y > 0.0 && q.x < 300.0) {
      float t = floor(uClock * 12.0) / 12.0;
      float a = (6.0 + 30.0 * pow(abs(sin(q.x * 0.013 + t * 0.6)), 6.0)) * sin(q.x * 0.21 + t * 5.0);
      lit = mix(lit, ${ink("#8fffd0")}, in_((abs(q.y - 88.0 - a) - 2.6) * 0.5));
    }
  } else if (k == ${K.WATER}) {
    // The tank: light down from its lid, weed, stones, and what lives in it.
    own = true;
    glow = 0.8;
    vec2 q = abs(n.y) > 0.7 ? vec2(p.y, 1.62) : p;
    float h = (q.y - 0.6) / 1.02;
    lit = mix(${ink("#0b4a50")}, ${ink("#157a76")}, in_(0.42 + 0.08 * sin(q.x * 3.0 + uClock * 0.4) - h));
    lit = mix(lit, ${ink("#35b49a")}, in_(0.84 + 0.025 * sin(q.x * 9.0 + uClock) - h));
    lit = mix(lit, lit * 1.25, step(0.6, noise(vec2(q.x * 3.2 + q.y * 0.9 + uClock * 0.05, 1.0))) * 0.6);
    for (int i = 0; i < 9; i++) {
      float f = float(i);
      float x = -2.3 + f * 0.36 + 0.12 * sin(f * 5.0) + 0.05 * h * sin(uClock * 0.8 + f + h * 5.0) + 0.014 * sin(h * 34.0);
      float tall = 0.3 + 0.55 * hash12(vec2(f, 4.0));
      lit = mix(lit, i % 3 == 0 ? ${ink("#0a3a34")} : ${ink("#1f6a44")}, in_(max(abs(q.x - x) - 0.034 * (1.0 - h / tall), h - tall)));
    }
    lit = mix(lit, ${ink("#0a2a2e")}, in_(h - 0.07 - 0.1 * noise(vec2(q.x * 4.0, 3.0))));
    for (int i = 0; i < 6; i++) {
      float f = float(i);
      float t = uClock * (0.3 + 0.05 * f) + f * 2.4;
      vec2 c = vec2(-2.1 + f * 0.47 + 0.16 * sin(t * 0.6), 1.12 + 0.24 * sin(t * 0.43 + f));
      float s = 0.055 + 0.018 * mod(f, 3.0);
      vec2 d = (q - c) / s;
      float squeeze = 1.0 + 0.16 * sin(t * 4.0);
      float hood = max(length(d * vec2(1.0 / squeeze, 1.15)) - 1.0, -d.y - 0.15);
      float arms = max(max(abs(fract(d.x * 1.8 + 0.18 * sin(d.y * 3.0 + t * 4.0)) - 0.5) - 0.13, abs(d.x) - 0.78), max(d.y + 0.1, -d.y - 2.4));
      vec3 own_ = i % 2 == 0 ? ${ink("#ffb35a")} : ${ink("#a8ffe0")};
      lit = mix(lit, mix(lit, own_, 0.6), in_(arms * s));
      lit = mix(lit, own_, in_(hood * s));
      lit = mix(lit, ${ink("#fffbe0")}, in_((length(d - vec2(-0.25, 0.4)) - 0.24) * s));
    }
    lit = mix(lit, ${ink("#d8fff0")}, 0.35 * in_(abs(fract((q.x + q.y * 0.5) / 1.7) - 0.5) - 0.02));
  } else if (k == ${K.WOOL}) {
    float s = step(0.62, fract((abs(n.y) > 0.7 ? p.y : p.x) / 0.27));
    lit = mix(lit, ${ink("#2f6f70")}, s);
    dim = mix(dim, ${ink("#16383f")}, s);
  } else if (k == ${K.WOOD}) {
    float grain = step(0.66, noise(p * vec2(4.0, 26.0)));
    lit *= 1.0 - 0.15 * grain;
    dim *= 1.0 - 0.15 * grain;
  } else if (k == ${K.CANVAS}) {
    float patch_ = step(0.7, noise(vec2(p.x * 7.0, p.y * 3.0)));
    lit = mix(lit, ${ink("#93805a")}, patch_);
  } else if (k == ${K.GLASS}) {
    vec3 v = normalize(uCam - vWorld);
    float d = abs(dot(n, v));
    lit = mix(lit, ${ink("#d8fff0")}, in_(d - 0.34));
    dim = mix(dim, ${ink("#6fc8b0")}, in_(d - 0.34));
  } else if (k == ${K.BRASS}) {
    // Polished: a hard white stripe where the lamp is in it.
    vec3 v = normalize(uCam - vWorld);
    vec3 h = normalize(v + normalize(vec3(0.5, 2.3, 0.7) - o));
    lit = mix(lit, ${ink("#fff2c0")}, in_(0.94 - dot(n, h)));
    dim = mix(dim, ${ink("#8a4e2c")}, in_(dot(n, h) - 0.42));
    dim = mix(dim, ${ink("#ffe6a0")}, in_(0.93 - dot(n, h)));
  } else if (k == ${K.EMBER}) {
    own = true;
    glow = 0.95;
    float t = floor(uClock * 9.0) / 9.0;
    float f = noise(vec2(p.x * 6.0, p.y * 3.0 - t * 1.7)) + 0.55 * (1.0 - p.y);
    lit = mix(${ink("#5a1a14")}, ${ink("#ff6a2a")}, step(0.62, f));
    lit = mix(lit, ${ink("#ffd070")}, step(0.92, f));
  } else if (k == ${K.LAMP}) {
    own = true;
    glow = 1.0;
  } else if (k == ${K.RUG}) {
    float r = length(p);
    if (r > 1.5) discard;
    bare = true;
    float band = floor(r / 0.125);
    float plait = step(0.5, fract(atan(p.y, p.x) * (band + 1.0) * 1.9 + 0.5 * mod(band, 2.0) + fract(r / 0.125) * 0.6));
    vec3 a = mod(band, 3.0) < 1.0 ? ${ink("#c8602e")} : mod(band, 3.0) < 2.0 ? ${ink("#d8b070")} : ${ink("#2f6f70")};
    lit = a * (1.0 - 0.16 * plait * far_(px, 0.1));
    lit = mix(lit, lit * 0.55, seam(r, 0.125, 0.006) * far_(px, 0.125));
    lit = mix(lit, lit * 0.35, ${shadeOf([STANDS[3]], [0.01, 0])});
    own = true;
  }
  // The bell has been struck: how far the ring has got, and what is inside it.
  if (uSea > 0.0) {
    float ring = uSea * ${REACH.toFixed(1)} - length(o - vec3(0.0, 1.1, 0.0)) - 0.7 * noise(o.xz * 1.4 + o.y * 0.8) - 0.18 * noise(o.zy * 6.0 + o.x);
    bool shell = k == ${K.WALL} || k == ${K.CEILING} || k == ${K.VIEW} || k == ${K.FLOOR} || k == ${K.RUG} || k == ${K.FRAME};
    if (ring > 0.0) {
      if (shell) discard;
      if (k != ${K.BRASS} && k != ${K.LAMP} || length(o.xz) > 0.5) {
        // Dark, with a pale line where its edges are.
        own = true;
        glow = 0.9;
        float e = fwidth(vInk);
        float w = clamp(e, 0.011, 0.03);
        float edge = vInk > 30.0 ? in_(abs(dot(n, normalize(uCam - vWorld))) - 0.36) : 1.0 - smoothstep(w - e * 0.5, w + e * 0.5, vInk);
        vec3 was = lit;
        lit = mix(mix(${ink("#0a303a")}, ${ink("#134a50")}, step(0.3, n.y)), ${ink("#bfeed8")}, edge * 0.9);
        // (What is written is still there to read, in two colours; the tank as it was.)
        if (k == ${K.PIC} || k == ${K.GLOW}) lit = mix(${ink("#0a303a")}, ${ink("#8fd8c4")}, smoothstep(0.02, 0.6, dot(was, vec3(0.3, 0.6, 0.1))));
        else if (k == ${K.WATER}) lit = was;
      }
    } else if (ring > -0.16 && uSea < 1.0) {
      own = true;
      glow = 1.0;
      lit = ring > -0.07 ? ${ink("#f0fff4")} : ${ink("#4fd0b8")};
    }
  }
`;

export function createBell(scene, shared, { at, reduced = false }) {
  const here = ([x, y, z]) => [at[0] + x, at[1] + y, at[2] + z];
  const clock = { value: 0 };
  const under = { value: 0 };
  const paint = new THREE.CanvasTexture(drawBell());
  paint.anisotropy = 8;
  paint.minFilter = THREE.LinearMipmapLinearFilter;
  const uniforms = { ...shared, uSheet: { value: paint }, uClock: clock, uSea: under };
  const room = new THREE.Mesh(standIn(FACES), roomPaint({
    name: "bell",
    kinds: KINDS,
    paint: PAINT,
    uniforms,
    glsl: GLSL(at),
    head: "uniform float uSea;",
    lamps: [{ at: here([0, 2.2, 0]), reach: 8.5 }],
    neons: [
      { at: here([-3.2, 1.3, -0.9]), reach: 3.6, hex: "#3fe0b8", most: 0.5 },
      { at: here([-1.35, 0.5, -2.2]), reach: 2.2, hex: "#ff7a2e", most: 0.6 },
      { at: here([-3.4, 1.5, 2.4]), reach: 1.7, hex: "#ffb347", most: 0.22 },
      { at: here([3.9, 1.5, -1.0]), reach: 1.7, hex: "#ffa24a", most: 0.24 },
    ],
  }));
  room.material.side = THREE.DoubleSide;
  const flat = (x0, x1, z0, z1, y, hex, most, seed) => ({ pts: [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]].map(here), hex, most, seed });
  const glow = roomGlow([
    flat(-3.7, -2.1, -2.7, 0.9, 0.02, "#35d0ac", 0.36, 2),
    flat(-2.2, -0.5, -2.9, -1.3, 0.021, "#ff7a2e", 0.4, 5),
    // The lamp's own light in the air under it; steam off the kettle, and her mug.
    { pts: [[-1.25, 0.03, 0], [1.25, 0.03, 0], [0.3, 2.27, 0], [-0.3, 2.27, 0]].map(here).reverse(), hex: "#ffb347", most: 0.07, shape: "sheet" },
    { pts: [[-1.12, 1.02, -2.93], [-0.82, 1.02, -2.93], [-0.82, 1.75, -2.93], [-1.12, 1.75, -2.93]].map(here), hex: "#cfe8dc", most: 0.35, shape: "smoke", seed: 4 },
    { pts: [[1.78, 0.88, -2.16], [1.96, 0.88, -2.16], [1.96, 1.3, -2.16], [1.78, 1.3, -2.16]].map(here), hex: "#cfe8dc", most: 0.25, shape: "smoke", seed: 7 },
  ], uniforms, "bell_glow");
  const sea = createSea(shared, uniforms, at);
  const off = housed(scene, [room, glow, sea.mesh]);
  const odalys = createFigure(scene, shared, odalysOf({ at: here([-0.6, 1.2, -3.4]), hex: "#4fe0c0" }), { at: here([1.83, 0, -2.5]), faces: -0.35, reduced });
  const making = bellRoom(at);
  let made = 0; // of the room, the sea
  let struck = false;
  let before = null;
  return {
    meshes: [room, glow, sea.mesh, ...odalys.meshes],
    make() {
      // (Asked again each time somebody comes in: it is a room again.)
      struck = false;
      under.value = 0;
      before = null;
      if (made === 2) return odalys.make();
      const step = made ? sea.make() : making.next();
      if (step.done) {
        arrived(step.value, made ? sea.mesh : room);
        made += 1;
      }
      return false;
    },
    touch(id) {
      if (id === "bell") struck = !struck;
    },
    update(is, { story: { on = false, chapter = 0 } = {} } = {}) {
      const now = shared.uTime.value;
      const dt = before === null ? 0 : Math.min(Math.max(now - before, 0), 0.1);
      before = now;
      if (!reduced) clock.value = now % 3600;
      const to = struck ? 1 : 0;
      under.value = reduced ? to : under.value + Math.sign(to - under.value) * Math.min(Math.abs(to - under.value), dt / 1.3);
      const seen = is && made === 2;
      room.visible = seen;
      glow.visible = seen && under.value === 0;
      sea.mesh.visible = seen && under.value > 0;
      if (sea.mesh.visible) sea.swim(clock.value);
      odalys.update(is && (!on || chapter >= 2));
    },
    dispose() {
      odalys.dispose();
      off();
      paint.dispose();
    },
  };
}
