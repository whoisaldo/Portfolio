// src/world/inside/reel.js: what the wreath plays, in "All Eyez on Me": Jimmy
// Kurosaki's cut of David Martinez, all of it that there is so far. A long wet
// hall hung with it, frame after frame, home and the crash and the train and
// Pilar; redder and more broken the further in; and at the end of it, before a
// screen with nothing on it yet, him.
//
// The frames (reel.webp) are this city's own rooms, as they are to be played.
import * as THREE from "three";
import { FACES, arrived, standIn } from "../stand-in.js";
import { davidOf } from "./david.js";
import { createFigure } from "./figure.js";
import { build, housed, ink, roomPaint } from "./kit.js";
import { END_, FRAMES, LAST, REEL } from "./studio-places.js";

/** The reel's pictures, for whoever shows them: GLSL `reel_(n, q, broken)`: the
 *  `n`th, at q (0 to 1), torn across so far. */
export function reelOf(uReel) {
  let ready = false;
  const image = new Image();
  image.decoding = "async";
  image.src = new URL("./reel.webp", import.meta.url).href;
  const texture = new THREE.Texture(image);
  texture.anisotropy = 4;
  uReel.value = texture;
  // (Come or not: a room is not kept shut for a picture.)
  const done = () => {
    ready = true;
  };
  image.decode().then(() => {
    texture.needsUpdate = true;
    done();
  }, done);
  return {
    get ready() {
      return ready;
    },
    glsl: /* glsl */ `
      uniform sampler2D uReel;
      vec3 cell_(float n, vec2 q) {
        q = clamp(q, 0.004, 0.996);
        return pow(texture2D(uReel, vec2((mod(n, 4.0) + q.x) / 4.0, 1.0 - (floor(n / 4.0) + 1.0 - q.y) / 3.0)).rgb, vec3(2.2));
      }
      vec3 reel_(float n, vec2 q, float broken) {
        float t = floor(uClock * 12.0);
        // Whole bands of it slip aside, for a drawing or two.
        float band = floor(q.y * 14.0 + hash12(vec2(t, n)) * 3.0);
        float slip = (hash12(vec2(band, t + n)) - 0.5) * step(1.0 - 0.34 * broken, hash12(vec2(band + 7.0, t))) * 0.34 * broken;
        q.x = fract(q.x + slip);
        q.y = fract(q.y + step(1.0 - 0.09 * broken, hash12(vec2(t, 4.0 + n))) * 0.4);
        float s = 0.012 * broken;
        return vec3(cell_(n, q + vec2(s, 0.0)).r, cell_(n, q).g, cell_(n, q - vec2(s, 0.0)).b);
      }`,
    dispose: () => texture.dispose(),
  };
}

const KINDS = ["FILM", "FLOOR", "WALL", "CEIL", "WIRE", "SCREEN", "RIB"];
const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const PAINT = { FILM: ["#ffffff", "#ffffff"], FLOOR: ["#10141f", "#07090f"], WALL: ["#141a28", "#080a12"], CEIL: ["#0c101a", "#05070c"], WIRE: ["#2a3448", "#10141e"], SCREEN: ["#ffffff", "#ffffff"], RIB: ["#1c2436", "#0a0d16"] };
// What each frame throws on what is round it.
const HUES = ["#c83c8c", "#2fd0d0", "#d84a3c", "#f0701e", "#e8683c", "#e0602a", "#8f8cf0", "#c8c0a0", "#2f9c7c", "#c8602c", "#b82a24"];
const ASPECT = [2.7, 1.52]; // a picture, metres
const f = (v) => v.toFixed(4);
const f3 = (v) => `vec3(${v.map(f).join(", ")})`;

function reelModel(at) {
  const m = build(at);
  const { x: X, z0, z1, tall: H, wide, high } = REEL;
  // All of it twice: as it is, and upside down under a floor that is only there
  // where it is dry.
  for (const u of [1, -1]) {
    const quad = (pts, k, t) => m.quad(u > 0 ? pts : pts.map(([x, y, z]) => [x, -y, z]).reverse(), k, t && (u > 0 ? t : [...t].reverse()));
    quad([[-X, 0, z1], [-X, 0, z0], [-X, H, z0], [-X, H, z1]], K.WALL);
    quad([[X, 0, z0], [X, 0, z1], [X, H, z1], [X, H, z0]], K.WALL);
    quad([[-X, H, z0], [X, H, z0], [X, H, z1], [-X, H, z1]], K.CEIL);
    quad([[X, 0, z1], [-X, 0, z1], [-X, H, z1], [X, H, z1]], K.WALL);
    quad([[-X, 0, z0], [X, 0, z0], [X, H, z0], [-X, H, z0]], K.WALL);
    quad([[-2.6, 0.5, z0 + 0.06], [2.6, 0.5, z0 + 0.06], [2.6, 3.42, z0 + 0.06], [-2.6, 3.42, z0 + 0.06]], K.SCREEN, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    for (let z = z1 - 1.4; z > z0; z -= 2.75) for (const s of [-1, 1]) quad([[s * (X - 0.05), 0, z + 0.1], [s * (X - 0.05), 0, z - 0.1], [s * (X - 0.05), H, z - 0.1], [s * (X - 0.05), H, z + 0.1]], K.RIB);
    FRAMES.forEach(({ side, z }, i) => {
      const [c, s] = [Math.cos(0.36), Math.sin(0.36) * -side];
      const p = (a, y) => [side * 1.95 + a * c, 1.78 + y, z - a * s];
      quad([p(-wide / 2, -high / 2), p(wide / 2, -high / 2), p(wide / 2, high / 2), p(-wide / 2, high / 2)], K.FILM, [[i * 4, 0], [i * 4 + 1, 0], [i * 4 + 1, 1], [i * 4, 1]]);
      for (const a of [-1.3, 1.3]) quad([p(a - 0.012, high / 2), p(a + 0.012, high / 2), p(a + 0.012, H - 1.78), p(a - 0.012, H - 1.78)], K.WIRE);
    });
  }
  m.quad([[-X, 0, z1], [X, 0, z1], [X, 0, z0], [-X, 0, z0]], K.FLOOR);
  return m.done();
}

const GLSL = (at) => /* glsl */ `
  vec3 o_ = vWorld - ${f3(at)};
  bool under = o_.y < -0.001;
  float deep = clamp((1.0 - o_.z) / 31.0, 0.0, 1.0);
  float t12 = floor(uClock * 12.0);
  if (k == ${K.FILM}) {
    own = true;
    glow = 1.0;
    float n_ = floor(p.x / 4.0);
    vec2 q = vec2(p.x - n_ * 4.0, p.y);
    vec2 w = (q - 0.5) * vec2(${f(REEL.wide)}, ${f(REEL.high)});
    vec2 r = vec2(${f(ASPECT[0] / 2)}, ${f(ASPECT[1] / 2)});
    vec2 u = w / (r * 2.0) + 0.5;
    // (The gate does not hold it: it jumps.)
    u.y += 0.012 * (hash12(vec2(t12, n_)) - 0.5) + step(0.985, hash12(vec2(t12, n_ + 5.0))) * 0.08;
    float in_p = in_(rect(w, vec2(0.0), r));
    vec3 c = reel_(n_, u, deep * deep);
    float l = dot(c, vec3(0.3, 0.6, 0.1));
    c = mix(c, l * ${ink("#ff3a34")} * 2.4 + c * vec3(0.4, 0.04, 0.05), deep * 0.72);
    c *= 0.92 + 0.16 * hash12(vec2(t12, n_ + 2.0));
    // A scratch, a hair, and burnt at one corner the nearer it is to now.
    float x_ = hash12(vec2(floor(t12 / 5.0), n_ + 8.0));
    c = mix(c, ${ink("#fff2d8")}, in_(abs(u.x - x_ - 0.004 * sin(u.y * 30.0)) - 0.0012) * step(0.5, x_));
    float burn = length((u - vec2(1.02, 0.0)) * vec2(1.6, 1.0)) - deep * 0.62 + 0.24 * (noise(u * 9.0 + n_) - 0.5);
    c = mix(c, ${ink("#ffb03a")}, in_(burn - 0.035) * step(0.3, deep));
    c = mix(c, ${ink("#2a0a10")}, in_(burn) * step(0.3, deep));
    // The strip it is on: holes along it with the light through them, a number.
    float hole = max(abs(fract(q.x * 13.0) - 0.5) / 13.0 * ${f(REEL.wide)} - 0.052, abs(abs(w.y) - ${f((ASPECT[1] / 2 + REEL.high / 2) / 2)}) - 0.05);
    vec3 b = mix(${ink("#0c0a10")}, ${ink("#241a1c")}, step(0.97, fract(q.x * 6.5)));
    b = mix(b, mix(${ink("#ffe9b8")}, ${ink("#ff4a3c")}, deep), in_(hole));
    b = mix(b, mix(${ink("#8f7440")}, ${ink("#a8242c")}, deep), in_(abs(rect(w, vec2(0.0), r + 0.022)) - 0.004));
    lit = mix(b, c, in_p);
    // He is recording: a red spot, and how much of it there is.
    vec2 z_ = w - vec2(-r.x + 0.14, r.y - 0.13);
    lit = mix(lit, ${ink("#ff2436")}, in_(length(z_) - 0.042) * step(0.5, fract(uClock * 0.8)) * in_p);
    for (int i = 0; i < 6; i++) lit = mix(lit, ${ink("#fff2d8")}, in_(rect(z_, vec2(0.13 + 0.05 * float(i) + 0.03 * floor(float(i) / 2.0), 0.0), vec2(0.016, 0.03)) + 0.02 * step(0.55, hash12(vec2(float(i) + floor(t12 / pow(3.0, 6.0 - float(i))), n_)))) * in_p * 0.9);
  } else if (k == ${K.SCREEN}) {
    // The last of it: him in the chair, now; and then nothing, and a line that
    // counts round.
    own = true;
    glow = 1.0;
    float s = fract(uClock * 0.22);
    vec3 c = reel_(11.0, p, 0.7);
    float l = dot(c, vec3(0.3, 0.6, 0.1));
    c = mix(c, l * ${ink("#ff4038")} * 2.6, 0.6);
    vec2 w = (p - 0.5) * vec2(5.2, 2.92);
    float a = atan(w.x, w.y) / 6.2832 + 0.5;
    vec3 e = mix(${ink("#f4e2c0")}, ${ink("#d8bf98")}, step(a, fract(uClock * 0.9)));
    e = mix(e, ${ink("#2a1a18")}, in_(min(abs(abs(length(w) - 0.95) - 0.05) - 0.01, min(abs(w.x), abs(w.y)) - 0.008)));
    e = mix(e, ${ink("#ff2436")}, in_(length(w) - 0.3) * step(0.5, fract(uClock * 0.9)));
    lit = mix(c, e, step(0.62, s + 0.1 * hash12(vec2(t12, 1.0))));
    lit = mix(lit, ${ink("#1a0a10")}, in_(-rect(p, vec2(0.5), vec2(0.49, 0.482))));
  } else {
    bare = true;
    // Each of them lights what is beside it.
    vec3 sum = vec3(0.0);
    float torn = 0.16 * (noise(p * vec2(1.8, 0.7) + 3.0) - 0.5) + 0.12 * (noise(p * vec2(6.0, 2.0)) - 0.5);
    vec3 a_ = vec3(o_.x, abs(o_.y), o_.z);
    ${FRAMES.map(({ side, z }, i) => `{ vec3 v = vec3(${f(side * 1.95)}, 1.8, ${f(z + 0.5)}) - a_; float d = length(v * vec3(0.8, 0.9, 1.0)); float h = 1.0 - d / 3.1 + torn; sum = max(sum, ${ink(HUES[i])} * (0.16 * in_(-h) + 0.3 * in_(0.32 - h)) * (0.85 + 0.3 * hash12(vec2(t12, ${i}.0)))); }`).join("\n    ")}
    { vec3 v = vec3(0.0, 1.9, ${f(REEL.z0)}) - a_; float h = 1.0 - length(v) / 6.0 + torn; sum = max(sum, ${ink("#ff4a40")} * (0.1 * in_(-h) + 0.16 * in_(0.36 - h))); }
    sum = mix(sum, vec3(dot(sum, vec3(0.5, 0.4, 0.1))) * vec3(1.9, 0.22, 0.24), deep * 0.7);
    on = 0.0;
    if (k == ${K.WALL}) {
      // Water down it; and more of it, strip over strip, running.
      float run_ = noise(vec2(p.x * 7.0, p.y * 0.8 + uClock * 0.2)) * 0.6 + noise(vec2(p.x * 21.0, p.y * 1.6 + uClock * 0.5)) * 0.4;
      dim = mix(dim, ${ink("#121a2a")}, step(0.6, run_));
      for (int i = 0; i < 2; i++) {
        float y = p.y * (under ? -1.0 : 1.0) - (i == 0 ? 0.55 : 3.75);
        float x = p.x + uClock * (i == 0 ? 0.7 : -0.5) * (1.0 + 1.6 * deep);
        float id = floor(x / 0.86);
        vec2 q = vec2(fract(x / 0.86), y / 0.44 + 0.5);
        float strip = in_(abs(y) - 0.32);
        vec3 c = cell_(mod(id * 7.0 + float(i) * 3.0, 11.0), (q - 0.5) * vec2(1.08, 1.0) + 0.5);
        c = mix(c, dot(c, vec3(0.3, 0.6, 0.1)) * ${ink("#ff3a34")} * 2.4, deep * 0.9) * 0.5;
        float pic_ = in_(max(abs(q.y - 0.5) * 0.44 - 0.215, abs(q.x - 0.5) * 0.86 - 0.4));
        float hole = max(abs(fract(x / 0.107) - 0.5) * 0.107 - 0.022, abs(abs(y) - 0.268) - 0.022);
        vec3 b = mix(${ink("#08070b")}, mix(${ink("#8f7f5c")}, ${ink("#a82c30")}, deep), in_(hole) * 0.7);
        dim = mix(dim, mix(b, c, pic_), strip);
        sum *= 1.0 - 0.75 * strip;
      }
    } else if (k == ${K.FLOOR}) {
      // Dry in patches; and where it is not, all of it again (reelModel).
      float w = noise(p * 0.7 + 2.0) * 0.6 + noise(p * 2.6) * 0.4;
      if (w > 0.43) discard;
      dim = mix(dim, ${ink("#121826")}, step(noise(p * 5.0), 0.4));
      dim = mix(dim, ${ink("#2a3448")}, in_(abs(w - 0.43) - 0.012));
      sum *= 0.8;
    } else if (k == ${K.RIB}) dim = mix(dim, ${ink("#1a2236")}, step(0.5, noise(p * 3.0)));
    lit = dim = dim + sum * (k == ${K.CEIL} ? 0.4 : 0.8) * (0.9 + 0.2 * step(0.5, noise(p * vec2(9.0, 2.0) + 9.0)));
  }
  // Under the floor: what the water has of it.
  if (under) {
    float far = smoothstep(0.0, 4.0, -o_.y);
    float rip = 0.5 + 0.5 * step(0.32, noise(vec2(vWorld.x * 2.0, vWorld.z * 9.0 + uClock * 0.6)));
    lit = lit * mix(0.62, 0.12, far) * mix(0.72, 1.0, rip);
    dim = lit;
    own = true;
  }
`;

export function createReel(scene, shared, { at, reduced = false }) {
  const here = ([x, y, z]) => [at[0] + x, at[1] + y, at[2] + z];
  const [uClock, uReel] = [{ value: 0 }, { value: null }];
  const reel = reelOf(uReel);
  const material = roomPaint({ name: "reel", kinds: KINDS, paint: PAINT, uniforms: { ...shared, uSheet: { value: null }, uClock, uReel }, glsl: GLSL(at), head: reel.glsl, lamps: [] });
  material.fragmentShader = material.fragmentShader.replace("col = cityFog(col, vWorld, glow);", "");
  material.side = THREE.DoubleSide;
  const hall = new THREE.Mesh(standIn(FACES), material);
  const off = housed(scene, [hall]);
  const david = createFigure(scene, shared, davidOf({ at: here([0, 2, REEL.z0]), hex: "#ff4a40" }, { key: [-0.86, 0.3, -0.42], name: "reel_david", edge: 0.32, down: 0.02, tint: [1.0, 0.5, 0.48] }), { at: here(LAST.at), faces: LAST.faces, reduced });
  let made = false;
  let end = false;
  return {
    meshes: [hall, ...david.meshes],
    make() {
      if (made) return david.make() && reel.ready;
      arrived(reelModel(at), hall);
      made = true;
      return false;
    },
    enter() {
      end = false;
    },
    /** Come to the end of it. */
    get reached() {
      return end ? "end" : null;
    },
    has: (id) => id !== "end",
    /** How far in: what it sounds of goes by that (room-sounds.js). */
    get wrong() {
      return Math.min(1, Math.max(0, (1 - (shared.uCam.value.z - at[2])) / 31));
    },
    update(is) {
      hall.visible = is && made;
      david.update(is && made);
      if (!is || !made) return;
      uClock.value = shared.uTime.value % 3600;
      // (Not from wherever one was before: the picture comes in a frame later.)
      const z = shared.uCam.value.z - at[2];
      if (z < END_ && z > REEL.z0) end = true;
    },
    dispose() {
      david.dispose();
      reel.dispose();
      off();
    },
  };
}
