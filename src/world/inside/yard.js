// src/world/inside/yard.js: the end of the best night they had: Maine, Dorio,
// Kiwi, Rebecca, Pilar, Lucy and David Martinez, back through a container yard in
// Watson, loud. There is a man up on one of the containers, and Pilar has
// something to say to him ("Lucky You"). yard-model.js is the yard, psycho.js him.
//
// Brown and orange, one sodium lamp and black behind everything; then green, for
// as long as it takes. After it the drops hang where they were: to David, with
// what he has in his back, all of it has stopped.
import * as THREE from "three";
import { createSome } from "../crew.js";
import { FACES, arrived, standIn } from "../stand-in.js";
import { createFigure } from "./figure.js";
import { housed, ink, roomPaint } from "./kit.js";
import { lucyOf } from "./lucy.js";
import { psychoOf } from "./psycho.js";
import { painter } from "./sheet.js";
import { LETTERS } from "./yard-letters.js";
import { K, KINDS, NAMES, yardModel } from "./yard-model.js";
import { FELL, LAMPS, LUCY_WALKS, PERCH, STEPS_, WALKERS } from "./yard-places.js";

const PAINT = {
  SKY: ["#000000", "#000000"], GROUND: ["#8a5a34", "#1c1216"], CONT: ["#ffffff", "#ffffff"], END: ["#ffffff", "#ffffff"], FRAME: ["#a87048", "#241820"], DARK: ["#4a3026", "#0c080c"], LAMP: ["#ffd890", "#ffd890"], TUBE: ["#8affb8", "#8affb8"], RUST: ["#b8622c", "#2c1616"], CLOTH: ["#b89a78", "#33242a"],
  BOTTLE: ["#8a5a28", "#22140f"], FENCE: ["#c08a58", "#2a1c1e"], GOLD: ["#ffd23a", "#8a5a14"], VISOR: ["#8a3a24", "#1f0d10"], CREST: ["#c84a24", "#4a1518"], DROP: ["#e01e2a", "#5a0814"], BLOOD: ["#8a1018", "#2a060c"],
};
const f = (v) => v.toFixed(3);
/** The names, four rows of them. */
function names() {
  const cuts = Object.fromEntries(NAMES.map((n, i) => [n, [0, i * 128, 512, 128]]));
  const { canvas, cut, fill, say } = painter(cuts, LETTERS, { size: 512, fine: 2 });
  fill("#000000", 0, 0, 512, 512);
  for (const n of NAMES) cut(n, (w) => { say(n, w / 2, 96, 104, "#ffffff", { mid: true }); say("no", w - 8 - 475 * 0.2, 122, 20, "#ffffff"); });
  return canvas;
}
const GLSL = (at) => /* glsl */ `
  vec3 o_ = vWorld - vec3(${at.map(f).join(", ")});
  if (k == ${K.GOLD} || k == ${K.VISOR} || k == ${K.CREST} || k == ${K.BLOOD}) { if (uAfter < 0.5) discard; }
  if (k == ${K.DROP}) { if (uHang < 0.02) discard; }
  if (k == ${K.GOLD} && o_.y > 0.3 && uHang < 0.02) discard;
  // The lamps: which of them it looks at, how near; hard, and torn at its edge.
  float lamp_ = 0.0;
  ${LAMPS.map(([x, y, z], i) => `{ vec3 v = vec3(${f(x)}, ${f(y)}, ${f(z)}) - o_; float l = length(v); lamp_ = max(lamp_, ${i ? "0.8" : "1.0"} * (dot(n, v / l) * 0.8 + 0.3) * 13.0 / (5.0 + l)); }`).join("\n  ")}
  float torn = (noise(p * 1.7 + 3.0) - 0.5) * 0.3 + (noise(p * 6.0) - 0.5) * 0.12;
  if (k == ${K.SKY}) {
    own = true;
    vec3 d = normalize(vWorld - uCam);
    float a = atan(d.x, -d.z);
    float s = noise(vec2(a * 1.6 + uClock * 0.006, d.y * 4.0)) * 0.6 + noise(vec2(a * 4.0, d.y * 9.0)) * 0.4;
    float h = d.y + 0.12 * (s - 0.5);
    lit = mix(${ink("#a8501f")}, ${ink("#5c2a1c")}, in_(0.09 - h));
    lit = mix(lit, ${ink("#2c1618")}, in_(0.22 - h));
    lit = mix(lit, ${ink("#120b12")}, in_(0.44 - h));
    // Watson: chimneys, pylons, blocks with a few lights left on.
    for (int i = 0; i < 2; i++) {
      float w = i == 0 ? 15.0 : 24.0;
      float b = floor(a * w + float(i) * 0.37);
      float r = hash12(vec2(b, 5.0 + float(i)));
      float x = fract(a * w + float(i) * 0.37);
      float tall = (i == 0 ? 0.1 : 0.05) + 0.16 * r * r;
      if (r > 0.86) { tall = 0.36; tall *= step(abs(x - 0.5), 0.07); }
      float in_t = in_(d.y - tall);
      vec2 q = vec2(a * w * 9.0, d.y * 130.0);
      vec3 c = i == 0 ? ${ink("#3a1c18")} : ${ink("#160c12")};
      c = mix(c, ${ink("#ffb45e")}, step(0.93, hash12(floor(q) + float(i) * 40.0)) * step(0.35, fract(q.x)) * step(0.4, fract(q.y)) * float(i));
      c = mix(c, ${ink("#ff4030")}, step(0.86, r) * in_(abs(d.y - tall + 0.008) - 0.004) * step(0.5, fract(uClock * 0.5 + r)));
      lit = mix(lit, c, in_t * step(-0.1, d.y));
    }
  } else if (k == ${K.CONT} || k == ${K.END} || k == ${K.FRAME}) {
    bare = k != ${K.FRAME};
    float tag = floor(p.x / 10.0);
    vec2 q = vec2(p.x - tag * 10.0, p.y);
    int paint = int(mod(tag, 4.0));
    float name = floor(mod(tag / 4.0, 4.0));
    float one = floor(tag / 16.0);
    vec3 c = paint == 0 ? ${ink("#d8682a")} : paint == 1 ? ${ink("#3f8a80")} : paint == 2 ? ${ink("#a83a34")} : ${ink("#5a6a94")};
    lit = c * vec3(1.05, 0.86, 0.62);
    dim = c * vec3(0.17, 0.12, 0.16) + vec3(0.002, 0.001, 0.003);
    if (k != ${K.FRAME}) {
      // Pressed steel: a rib every hand and a half, lit down one side of it.
      float rib = fract(q.x * 3.6);
      float show = far_(px, 0.2);
      lamp_ += (step(0.5, rib) - 0.5) * 0.34 * show;
      vec2 u = vec2((q.x - 1.3) / 3.6, (q.y - 0.95) / 0.9);
      if (k == ${K.END}) u = vec2((q.x - 0.95) / 2.1, (q.y - 1.5) / 0.525);
      if (u.x > 0.0 && u.x < 1.0 && u.y > 0.0 && u.y < 1.0 && q.y > 0.0) {
        float t = texture2D(uSheet, vec2(u.x, 1.0 - (name + 1.0 - u.y) / 4.0)).r;
        float worn = step(0.27, noise(q * vec2(5.0, 9.0) + one * 7.0));
        lit = mix(lit, ${ink("#f4dcb0")}, step(0.5, t) * worn);
        dim = mix(dim, ${ink("#5a4240")}, step(0.5, t) * worn);
      }
      float rust = step(0.66, noise(vec2(q.x * 1.6 + one * 3.0, q.y * 0.7 - 0.4 * noise(q * 5.0))));
      lit = mix(lit, ${ink("#8a4420")}, rust * 0.75);
      dim = mix(dim, ${ink("#1c0f10")}, rust * 0.8);
      if (k == ${K.END}) {
        float bars = min(min(abs(q.x - 1.5), abs(q.x - 1.82)), min(abs(q.x - 2.18), abs(q.x - 2.5)));
        lit = mix(lit, ${ink("#e8b880")}, in_(bars - 0.022));
        dim = mix(dim, ${ink("#3c2826")}, in_(bars - 0.022));
        dim = mix(dim, vec3(0.002), in_(abs(q.x - 2.0) - 0.014));
      }
    }
    on = in_(0.62 - lamp_ - torn);
  } else if (k == ${K.GROUND}) {
    bare = true;
    own = true;
    float g = noise(p * 0.9) * 0.6 + noise(p * 3.7) * 0.4;
    float pool = in_(0.55 - noise(p * 0.42 + 11.0) - 0.05 * noise(p * 5.0));
    lit = mix(${ink("#140c10")}, ${ink("#241519")}, step(0.5, g));
    lit = mix(lit, ${ink("#5a3222")}, in_(0.5 - lamp_ - torn));
    lit = mix(lit, ${ink("#a8683a")}, in_(0.86 - lamp_ - torn + 0.24 * (g - 0.5)));
    lit = mix(lit, ${ink("#c89a4a")}, in_(abs(abs(p.x) - 5.2) - 0.07) * step(0.36, noise(p * vec2(9.0, 2.0))) * step(-3.0, p.y) * 0.6);
    lit = mix(lit, lit * 0.55, in_(abs(abs(p.x - 0.6 - 0.02 * p.y * p.y) - 0.85) - 0.17) * step(0.3, fract(p.y * 5.0)));
    // Standing water: the sky, and each lamp drawn long down it.
    vec3 r = reflect(normalize(vWorld - uCam), normalize(vec3((noise(p * 5.0 + uClock * 0.3) - 0.5) * 0.05, 1.0, (noise(p * 5.0 + 9.0) - 0.5) * 0.05)));
    vec3 w = mix(${ink("#3a1c18")}, ${ink("#120b12")}, in_(0.26 - r.y));
    ${LAMPS.map(([x, y, z]) => `{ vec3 v = normalize(vec3(${f(x)}, ${f(y)}, ${f(z)}) - o_); float q = abs(atan(r.x, r.z) - atan(v.x, v.z)); w = mix(w, ${ink("#ffc870")}, in_(q - 0.05) * in_(abs(r.y - v.y) - 0.2)); }`).join("\n    ")}
    lit = mix(lit, w, pool * 0.85);
    // The shade of what stands round it; and of them.
    float under = min(min(${f(8.7)} - abs(p.x), p.y + 4.18), 9.0);
    lit = mix(lit, ${ink("#0c070b")}, in_(under - 0.3 - 0.2 * noise(p * 2.0)) * 0.8);
  } else if (k == ${K.FENCE}) {
    vec2 q = fract(vec2(p.x + p.y, p.x - p.y) * 5.0) - 0.5;
    if (min(abs(q.x), abs(q.y)) > 0.09 && far_(px, 0.14) > 0.3) discard;
    if (far_(px, 0.14) <= 0.3 && hash12(floor(gl_FragCoord.xy)) > 0.3) discard;
    on = 0.4;
    own = true;
    lit = ${ink("#3a2420")};
  } else if (k == ${K.LAMP} || k == ${K.TUBE}) {
    own = true;
    glow = 1.0;
  } else if (k == ${K.BLOOD}) {
    own = true;
    bare = true;
    float d = length(p * vec2(1.0, 1.1)) + 0.55 * (noise(p * 2.4 + 5.0) - 0.5);
    float spots = in_(length(fract(p * 4.0) - 0.5) - 0.32 * hash12(floor(p * 4.0) + 2.0)) * step(0.62, hash12(floor(p * 4.0))) * step(d, 1.1);
    if (d > 0.58 && spots < 0.5) discard;
    lit = mix(${ink("#33070d")}, ${ink("#8a1018")}, step(0.5, noise(p * 3.0 + 9.0)));
    lit = mix(lit, ${ink("#ff9a5a")}, step(0.8, noise(p * vec2(5.0, 2.4) + 1.0)) * 0.4);
  } else if (k == ${K.DROP}) {
    // Like glass: lit at one side, a spark in it.
    own = true;
    float l = dot(n, normalize(vec3(-0.7, 0.6, 0.4)));
    lit = mix(${ink("#5a0814")}, ${ink("#d81c28")}, in_(0.1 - l));
    lit = mix(lit, ${ink("#ff8a6a")}, in_(0.72 - l));
    lit = mix(lit, ${ink("#fff0d8")}, in_(0.93 - l));
  } else {
    on = in_(0.5 - lamp_ - torn * 0.5);
    if (k == ${K.GOLD}) {
      lit = mix(lit, ${ink("#fff4b8")}, in_(abs(dot(n, normalize(vec3(-0.5, 0.75, 0.3))) - 0.9) - 0.05));
      bare = true;
    } else if (k == ${K.RUST}) {
      lit = mix(lit, ${ink("#6a3018")}, step(0.56, noise(p * vec2(4.0, 9.0))) * 0.8);
      dim = mix(dim, dim * 0.5, step(0.5, noise(p * 7.0)));
    } else if (k == ${K.CLOTH}) lit = mix(lit, lit * 0.7, step(0.5, fract(p.x * 5.0)) * 0.6);
  }
  // Green, from over there: whatever looks at him is white with it, and there is
  // nothing else.
  if (uBlaze > 0.003) {
    vec3 to_ = normalize(vec3(${f(PERCH.at[0] - 0.2)}, ${f(PERCH.at[1] + 1.4)}, ${f(PERCH.at[2] + 0.7)}) - o_);
    float hit = in_(0.12 - dot(n, to_));
    if (k == ${K.SKY}) hit = 0.25;
    vec3 g = mix(${ink("#06301a")}, ${ink("#c8ffd4")}, hit) * (0.6 + 0.8 * dot(lit, vec3(0.3, 0.5, 0.2)));
    lit = mix(lit, g, uBlaze);
    dim = mix(dim, g, uBlaze);
  }
`;

export function createYard(scene, shared, { at, reduced = false }) {
  const here = ([x, y, z]) => [at[0] + x, at[1] + y, at[2] + z];
  const [uClock, uBlaze, uAfter, uHang, uUp] = Array.from({ length: 5 }, () => ({ value: 0 }));
  const paint = new THREE.CanvasTexture(names());
  paint.anisotropy = 8;
  paint.minFilter = THREE.LinearMipmapLinearFilter;
  const material = roomPaint({ name: "yard", kinds: KINDS, paint: PAINT, uniforms: { ...shared, uSheet: { value: paint }, uClock, uBlaze, uAfter, uHang }, glsl: GLSL(at), head: "uniform float uBlaze; uniform float uAfter; uniform float uHang;", lamps: [] });
  material.fragmentShader = material.fragmentShader.replace("col = cityFog(col, vWorld, glow);", "");
  // (What hangs goes on out, a hand's width in as long as anybody looks.)
  material.vertexShader = `uniform float uHang;\n${material.vertexShader}`.replace("vec4 w = modelMatrix * vec4(position, 1.0);", /* glsl */ `
        vec3 q_ = position;
        vec3 mid_ = vec3(${here([FELL[0], 1.86, FELL[1] + 0.15]).map(f).join(", ")});
        int kind_ = int(aKind + 0.5);
        if (kind_ == ${K.DROP} || (kind_ == ${K.GOLD} && position.y > ${f(at[1] + 0.3)})) q_ += (position - mid_) * uHang * 0.5;
        vec4 w = modelMatrix * vec4(q_, 1.0);`);
  material.side = THREE.DoubleSide;
  const room = new THREE.Mesh(standIn(FACES), material);
  const off = housed(scene, [room]);
  const lamp = here([LAMPS[0][0], LAMPS[0][1], LAMPS[0][2]]);
  const him = createFigure(scene, { ...shared, uBlaze, uUp }, psychoOf({ at: lamp, hex: "#ff9a4a" }), { at: here(PERCH.at), faces: PERCH.faces, reduced });
  const lucy = createFigure(scene, shared, lucyOf({ at: lamp, hex: "#ff9a4a" }, { key: [-0.7, 0.5, 0.45] }), { at: here(LUCY_WALKS.at), faces: LUCY_WALKS.faces, reduced });
  const crew = createSome(scene, shared, { name: "yard_crew", who: Object.keys(STEPS_), spot: { at: here(WALKERS.at), faces: WALKERS.faces }, stands: STEPS_, reduced, key: [-0.78, 0.52, 0.2], sign: lamp, neon: "#ff9a4a", room: [1.12, 0.84, 0.66, 0.34] });
  crew.group.visible = false;
  const making = yardModel(at);
  let made = false;
  let before = null;
  let since = 0; // seconds since it
  let shot = false;
  return {
    meshes: [room, ...him.meshes, ...lucy.meshes, crew.group],
    make() {
      if (made) return him.make() && lucy.make();
      const step = making.next();
      if (step.done) arrived(step.value, room);
      made = Boolean(step.done);
      return false;
    },
    enter() {
      before = null;
      shot = false;
      since = 0;
    },
    /** 1 as it happens, and then less of it (room-sounds.js). */
    get wrong() {
      return shot ? Math.exp(-since * 0.5) : 0;
    },
    update(is, { wants = null } = {}) {
      room.visible = is && made;
      if (["shot", "fight", "after"].includes(wants)) shot = true;
      const now = shared.uTime.value;
      const dt = before === null || !is ? 0 : Math.min(Math.max(now - before, 0), 0.1);
      before = is ? now : null;
      if (shot) since += dt;
      uUp.value = shot ? 1 : 0;
      him.update(is && wants !== "fight" && wants !== "after", { up: shot ? 1 : 0 });
      lucy.update(is);
      crew.without(shot ? ["pilar"] : []);
      crew.grim(shot);
      crew.update(is && made);
      if (!is || !made) return;
      uClock.value = now % 3600;
      uBlaze.value = shot ? Math.max(0, 1 - since / 0.55) ** 0.6 : 0;
      uAfter.value = shot ? 1 : 0;
      uHang.value = wants === "shot" ? 0.03 + since * 0.05 : 0;
    },
    dispose() {
      for (const p of [him, lucy, crew]) p.dispose();
      off();
      paint.dispose();
    },
  };
}
