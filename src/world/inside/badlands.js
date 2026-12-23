// src/world/inside/badlands.js: "Humanity": the Badlands, the sun going down
// behind Night City, and David Martinez in the Cyberskeleton (skeleton.js), with
// all that Militech could send coming at him (militech.js). Rebecca and Falco see
// it from the top of the truck.
//
// Seen from behind its shoulder while it is his to use: roam/heavy.js says what
// it does (`hands`), and this is what that looks like. The more he uses it the
// redder all of it gets.
import * as THREE from "three";
import { crewAt, createSome } from "../crew.js";
import { FACES, arrived, standIn } from "../stand-in.js";
import { K, KINDS, SLAMS, badlandsModel, createHeave } from "./badlands-model.js";
import { falcoOf } from "./falco.js";
import { createFigure } from "./figure.js";
import { housed, ink, roomPaint } from "./kit.js";
import { basiliskModel, createMen, manticoreModel } from "./militech.js";
import { NEAR_, ROAD_B, SEES, STILL, SUN_B, WAVES } from "./skeleton-places.js";
import { skeletonOf } from "./skeleton.js";

const PAINT = {
  SKY: ["#ffffff", "#ffffff"], SAND: ["#ffffff", "#ffffff"], TUFT: ["#ffffff", "#ffffff"], TREE: ["#c88a48", "#4a2c26"], CRATE: ["#5c3428", "#241416"], STRIPE: ["#ff4a24", "#ff4a24"], IRON: ["#8a5638", "#2a181a"], OLIVE: ["#b88a48", "#4a3024"], LAMP: ["#fff2a0", "#fff2a0"], PANE: ["#ffd890", "#5a2c28"], JET: ["#fff0b0", "#fff0b0"], FIRE_: ["#fff6c8", "#fff6c8"],
  ROCK: ["#c8864a", "#5a3026"], BURN: ["#ffffff", "#ffffff"], TYRE: ["#5a3a30", "#1c1014"],
};
const HOLES = 14; // how many places it has been are still to be seen
const f = (v) => v.toFixed(4);
const f3 = (v) => `vec3(${v.map(f).join(", ")})`;
const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const S = unit(SUN_B);
const flat = Math.hypot(S[0], S[2]);
const [AX, AZ] = [-S[0] / flat, -S[2] / flat]; // which way a shadow goes
const GLSL = (at) => /* glsl */ `
  vec3 o_ = vWorld - ${f3(at)};
  const vec3 SUN_ = ${f3(S)};
  vec3 toRed = vec3(1.0, 1.0 - 0.52 * uStrain, 1.0 - 0.66 * uStrain);
  if (k == ${K.SKY}) {
    own = true;
    glow = 0.9;
    vec3 d = normalize(vWorld - uCam);
    float a = atan(d.x, -d.z);
    float off = abs(a - ${f(Math.atan2(S[0], -S[2]))});
    off = min(off, 6.2832 - off);
    float y = d.y;
    lit = mix(${ink("#fff8c8")}, ${ink("#ffe48e")}, smoothstep(0.0, 0.16, y + 0.05 * off));
    lit = mix(lit, ${ink("#ffc062")}, smoothstep(0.14, 0.42, y + 0.09 * off));
    lit = mix(lit, ${ink("#f08a4a")}, smoothstep(0.36, 0.95, y + 0.1 * off));
    lit = mix(lit, mix(${ink("#f0a070")}, ${ink("#a86a94")}, smoothstep(0.05, 0.6, y)), smoothstep(0.9, 2.4, off) * 0.75);
    // Clouds, thin and long, lit from under.
    vec2 u = vec2(3.1 * sin(a) + uClock * 0.004, y * 15.0 + 3.0 * cos(a)); // (all the way round, and no seam in it)
    float c = noise(u) * 0.55 + noise(u * 2.3 + 3.0) * 0.3 + noise(u * 5.7) * 0.15;
    float band = smoothstep(0.06, 0.14, y) * (1.0 - smoothstep(0.34, 0.6, y));
    lit = mix(lit, ${ink("#e89a5c")}, in_(0.6 - c * band) * 0.7);
    lit = mix(lit, ${ink("#fff6cc")}, in_(0.6 - c * band - 0.03) * in_(noise(u * 1.7 + 9.0) - 0.48) * 0.8);
    // The sun; what is round it, in steps.
    float s = acos(clamp(dot(d, SUN_), -1.0, 1.0));
    lit = mix(lit, ${ink("#fff3b4")}, in_(s - 0.36 - 0.02 * sin(atan(d.y - SUN_.y, off) * 9.0)) * 0.6);
    lit = mix(lit, ${ink("#fffbe0")}, in_(s - 0.19) * 0.7);
    lit = mix(lit, vec3(1.25, 1.2, 1.05), in_(s - 0.075));
    // Night City, a long way off, with the sun in it; then the hills. (Told by
    // how high a pixel is alone: at a wall's edge the rest of it jumps.)
    float py = max(fwidth(y), 1e-5);
    for (int i = 0; i < 2; i++) {
      float w = i == 0 ? 21.0 : 34.0;
      float x = a * w + float(i) * 0.4;
      float b = floor(x);
      float r = hash12(vec2(b, 3.0 + float(i)));
      float in_c = 1.0 - smoothstep(0.42, 0.62, off);
      float tall = in_c * ((i == 0 ? 0.045 : 0.018) + (i == 0 ? 0.13 : 0.075) * r * r) * step(0.12, r);
      if (r > 0.9) tall *= 1.35 * step(abs(fract(x) - 0.5), 0.22);
      lit = mix(lit, i == 0 ? ${ink("#ffd488")} : ${ink("#eaa45a")}, clamp(0.5 - (y - tall) / py, 0.0, 1.0));
    }
    float hill = 0.012 + 0.075 * smoothstep(0.25, 1.4, a) * (0.7 + 0.5 * noise(vec2(a * 2.3, 1.0))) + 0.05 * smoothstep(-0.9, -1.9, a) * (0.6 + 0.6 * noise(vec2(a * 2.7, 4.0)));
    lit = mix(lit, mix(${ink("#e08a56")}, ${ink("#a85c70")}, smoothstep(0.3, 1.8, abs(a))), in_(y - hill));
    hill = 0.004 + 0.04 * smoothstep(0.5, 1.8, abs(a)) * (0.5 + 0.8 * noise(vec2(a * 5.0, 8.0)));
    lit = mix(lit, mix(${ink("#c8703e")}, ${ink("#7a3e54")}, smoothstep(0.4, 1.9, abs(a))), in_(y - hill));
    // The wind farm: a pole, three blades, all of them at their own hour.
    for (int i = 0; i < 9; i++) {
      float r = hash12(vec2(float(i), 21.0));
      float x = a - (-1.75 + 0.42 * float(i) + 0.16 * r);
      if (abs(x) > 0.1) continue;
      float h = 0.05 + 0.05 * r;
      float w = 0.0011;
      float t_ = max(abs(x) - w, max(y - h, -y));
      vec2 q = vec2(x, y - h);
      float g = uClock * (0.5 + 0.5 * r) + r * 6.0;
      for (int j = 0; j < 3; j++) { vec2 e_ = vec2(cos(g + 2.094 * float(j)), sin(g + 2.094 * float(j))); t_ = min(t_, bar(q, vec2(0.0), e_ * h * 0.62, w * 0.9)); }
      lit = mix(lit, ${ink("#b8683c")}, in_(t_));
    }
    // Smoke, from what was here before; it leans with the wind.
    for (int i = 0; i < 5; i++) {
      float x0 = i == 0 ? -1.12 : i == 1 ? 0.3 : i == 2 ? 0.86 : i == 3 ? 1.7 : -2.3;
      float x = a - x0 - 0.42 * y - 0.06 * sin(y * 9.0 - uClock * 0.12 + float(i));
      float w = 0.014 + 0.2 * y + 0.05 * (noise(vec2(a * 9.0 + float(i) * 7.0, y * 12.0 - uClock * 0.22)) - 0.5) + 0.03 * (noise(vec2(a * 30.0, y * 34.0 - uClock * 0.5)) - 0.5);
      float is = in_(abs(x) - w * 0.62) * step(0.0, y) * (1.0 - smoothstep(0.4, 0.75, y));
      vec3 sm = mix(${ink("#c87a50")}, ${ink("#7a4048")}, in_(x * -1.0 - w * 0.1 - 0.02 * noise(vec2(a * 24.0, y * 20.0 - uClock * 0.3))));
      lit = mix(lit, sm, is * 0.86);
    }
    lit *= toRed;
  } else if (k == ${K.SAND}) {
    own = true;
    bare = true;
    float far = length(o_.xz);
    float g = noise(p * 0.7) * 0.5 + noise(p * 2.7) * 0.3 + noise(p * 9.0) * 0.2;
    g = mix(g, 0.5, smoothstep(0.2, 0.7, px));
    lit = mix(${ink("#c8843e")}, ${ink("#e2a452")}, step(0.42, g));
    lit = mix(lit, ${ink("#f4c470")}, step(0.6, g));
    vec2 c = p * 0.6 + 0.8 * vec2(noise(p * 0.5), noise(p * 0.5 + 5.0));
    lit = mix(lit, ${ink("#8a4c2a")}, in_(min(abs(noise(c * 1.6) - 0.5), abs(noise(c * 1.6 + 13.0) - 0.47)) - 0.01) * (1.0 - smoothstep(0.05, 0.16, px)));
    // The road, straight at the city.
    float r = p.x - ${f(ROAD_B)};
    float edge = abs(r) - 4.4 - 0.35 * (noise(p * vec2(2.0, 0.7)) - 0.5);
    float worn = step(0.34, noise(p * vec2(5.0, 1.6)));
    vec3 tar = mix(${ink("#9a5c40")}, ${ink("#b87450")}, step(0.5, noise(p * vec2(1.4, 0.4))));
    tar = mix(tar, ${ink("#ffe8a8")}, (in_(abs(abs(r) - 3.9) - 0.09) + in_(abs(r) - 0.09) * step(0.4, fract(p.y / 7.0))) * worn);
    lit = mix(lit, tar, in_(edge));
    lit = mix(lit, ${ink("#ffe09a")}, smoothstep(26.0, 190.0, far) * 0.9);
    // Where he has been.
    for (int i = 0; i < ${HOLES}; i++) {
      vec3 h = uHoles[i];
      if (h.z < 0.1) continue;
      vec2 q = p - h.xy;
      float l = length(q);
      if (l > h.z * 1.7) continue;
      float a_ = atan(q.y, q.x);
      float jag = 0.16 * h.z * (noise(vec2(a_ * 3.0, float(i))) - 0.5);
      float in_h = in_(l - h.z * 0.92 + jag);
      vec3 b = mix(${ink("#7a4028")}, ${ink("#4a241e")}, step(0.0, dot(q, vec2(${f(-AX)}, ${f(-AZ)})) - h.z * 0.12 + jag));
      // Plates of it, broken, and what is between them.
      float spoke = abs(fract(a_ * 1.75 + 0.3 * noise(q * 0.9)) - 0.5) / 1.75 * l;
      float round_ = abs(fract(l / h.z * 3.0 + 0.3 * noise(q * 1.1)) - 0.5) / 3.0 * h.z;
      b = mix(b, ${ink("#24100f")}, in_(min(spoke, round_) - 0.05));
      lit = mix(lit, b, in_h);
      lit = mix(lit, ${ink("#ffd890")}, in_(abs(l - h.z * 0.95 + jag) - 0.09) * step(0.0, dot(q, vec2(${f(AX)}, ${f(AZ)}))));
      float crack = abs(fract(a_ * 1.1 + 0.12 * sin(l * 3.0) + float(i) * 0.37) - 0.5) / 1.1 * l;
      lit = mix(lit, ${ink("#5a2c1e")}, in_(crack - 0.07 * (1.0 - (l - h.z) / (h.z * 0.7))) * (1.0 - in_h));
    }
    // What stands on it lies on it, five times as long.
    vec2 w_ = vec2(${f(AX)}, ${f(AZ)});
    vec2 t_ = vec2(-w_.y, w_.x);
    vec2 q = p - uHim.xy;
    vec2 e_ = vec2(dot(q, t_), dot(q, w_));
    float sh = 9.0;
    float up_ = uHim.z;
    if (up_ > 0.5) {
      float wv = 0.1 * (noise(p * 3.0) - 0.5);
      sh = min(abs(abs(e_.x) - 0.5) - 0.2, abs(e_.x) - 0.12 + 4.0 * step(e_.y, 9.0)) + 50.0 * (step(14.0, e_.y) + step(e_.y, -0.2));
      sh = min(sh, max(abs(abs(e_.x) - 1.85) - 0.62, abs(e_.y - 8.6) - 6.6));
      sh = min(sh, max(abs(abs(e_.x) - 1.45) - 0.95 + 0.012 * pow(abs(e_.y - 18.5), 1.6), abs(e_.y - 18.5) - 5.4));
      sh = min(sh, max(abs(e_.x) - 0.42, abs(e_.y - 14.0) - 5.0)) + wv;
    }
    for (int i = 0; i < 5; i++) {
      vec4 h = uMachines[i];
      if (h.w < 0.5) continue;
      vec2 r_ = p - h.xy;
      vec2 v_ = vec2(dot(r_, t_), dot(r_, w_));
      float long_ = h.w > 1.5 ? 3.0 : 11.0;
      float from = h.w > 1.5 ? h.z * 5.5 : 0.0;
      sh = min(sh, max(abs(v_.x) - (h.w > 1.5 ? 2.6 : 2.1), abs(v_.y - from - long_ * 0.5) - long_ * 0.5 - 1.0) + 0.3 * (noise(p * 2.0) - 0.5));
    }
    { vec2 r_ = p - vec2(12.2, 7.4); vec2 v_ = vec2(dot(r_, t_), dot(r_, w_)); sh = min(sh, max(abs(v_.x) - 6.4, abs(v_.y - 9.0) - 11.0) + 0.3 * (noise(p * 2.0) - 0.5)); }
    lit = mix(lit, mix(${ink("#8a4a30")}, ${ink("#74382a")}, step(0.5, noise(p * 2.2))), in_(sh) * 0.92 * (1.0 - smoothstep(60.0, 120.0, far)));
    // Where he looks: a ring; and, pulled at, all of it goes dark and lets go.
    vec2 m_ = p - uPull.xy;
    float l_ = length(m_);
    if (uPull.z > 0.1) {
      float c_ = uPull.w;
      float turn_ = atan(m_.y, m_.x) + uClock * (0.5 + 5.0 * c_);
      float wb = max(0.05, px);
      lit = mix(lit, mix(lit * vec3(0.42, 0.34, 0.62), ${ink("#1c0f24")}, 0.55 * c_), in_(l_ - uPull.z) * (0.18 + 0.82 * smoothstep(0.0, 0.2, c_)));
      float ring_ = abs(l_ - uPull.z) - wb * (0.7 + 1.5 * c_);
      float dash_ = step(0.5 - 0.5 * step(0.05, c_), fract(turn_ * 2.5465));
      lit = mix(lit, mix(${ink("#fffbe8")}, ${ink("#d8c8ff")}, c_), in_(ring_) * dash_);
      float inner = abs(l_ - uPull.z * (1.0 - fract(uClock * 2.2)) ) - wb * 0.7;
      lit = mix(lit, ${ink("#b8a0ff")}, in_(inner) * step(0.05, c_) * 0.8);
    }
    lit *= toRed;
  } else if (k == ${K.BURN}) {
    // Fire, three flat colours of it, on twos.
    own = true;
    glow = 1.0;
    float id = floor(p.x / 3.0);
    vec2 q = vec2(p.x - id * 3.0 - (p.x - id * 3.0 > 1.22 ? 1.25 : 0.2), p.y);
    float t = floor(uClock * 12.0) / 12.0;
    float n1 = noise(vec2(q.x * 4.0 + id * 9.0, q.y * 3.0 - t * 3.4)) * 0.6 + noise(vec2(q.x * 9.0, q.y * 7.0 - t * 5.0)) * 0.4;
    float e = q.y * 1.15 + 1.9 * abs(q.x - 0.5) * (0.7 + q.y) - 0.86 * n1;
    if (e > 0.3) discard;
    lit = mix(${ink("#d8401c")}, ${ink("#ff9a2a")}, in_(e - 0.16));
    lit = mix(lit, ${ink("#fff0a0")}, in_(e - 0.0));
  } else if (k == ${K.TUFT}) {
    own = true;
    float id = floor(p.x / 3.0);
    vec2 q = vec2(p.x - id * 3.0, p.y);
    float n_ = 13.0;
    float b = floor(q.x * n_);
    float h = (0.3 + 0.7 * hash12(vec2(b, id))) * (1.0 - 3.6 * (q.x - 0.5) * (q.x - 0.5));
    float x = fract(q.x * n_) - 0.5 - 0.5 * (hash12(vec2(b, id + 4.0)) - 0.5) * q.y;
    if (abs(x) > 0.42 * (1.0 - q.y / h) || q.y > h) discard;
    float back_ = step(0.45, hash12(vec2(b + 3.0, id)));
    lit = mix(${ink("#ffe28a")}, ${ink("#c8863a")}, back_);
    lit = mix(lit, ${ink("#7a4628")}, in_(q.y - 0.16));
    lit = mix(lit, ${ink("#ffe09a")}, smoothstep(30.0, 110.0, length(o_.xz)) * 0.6) * toRed;
  } else if (k == ${K.STRIPE} || k == ${K.LAMP}) {
    own = true;
    glow = 1.0;
    lit = mix(lit, ${ink("#2a1414")}, uGone);
  } else if (k == ${K.JET}) {
    own = true;
    glow = 1.0;
    if (uGone > 0.5) discard;
    float s = fract(p.y * 3.0 + uClock * 8.0);
    lit = mix(${ink("#ffb04a")}, ${ink("#fff8d0")}, step(0.5, s));
  } else if (k == ${K.FIRE_}) {
    own = true;
    glow = 1.0;
    float n_ = floor(uClock * 24.0);
    if (uFires < 0.5 || mod(n_, 3.0) > 1.0 || (p.y > 0.0 && step(0.55, fract(p.y * 0.23 - hash12(vec2(n_, 2.0)))) < 0.5)) discard;
  } else {
    float to_ = dot(n, SUN_);
    on = in_(0.1 - to_);
    if (k == ${K.CRATE}) {
      float se = min(seam(p.x, 1.45, 0.012) + seam(p.y, 1.1, 0.01), 1.0);
      lit = mix(lit, lit * 0.45, se);
      dim = mix(dim, ${ink("#3a2020")}, se);
      dim = mix(dim, ${ink("#4a2824")}, in_(0.32 - n.y));
      lit = mix(lit, ${ink("#8a4c34")}, in_(0.5 - to_));
    } else if (k == ${K.OLIVE}) {
      float se = min(seam(p.x, 0.9, 0.01) + seam(p.y, 0.7, 0.01), 1.0);
      lit = mix(lit, lit * 0.5, se);
      float s_ = noise(p * 1.6);
      dim = mix(dim, ${ink("#5c3e2a")}, step(0.55, s_));
      lit = mix(lit, ${ink("#d8ac5c")}, step(0.55, s_));
      dim = mix(dim, ${ink("#7a5030")}, in_(0.4 - n.y));
    } else if (k == ${K.TREE} || k == ${K.ROCK}) dim = mix(dim, ${ink("#7a4a34")}, in_(0.5 - n.y));
    // Whatever turns from one and to the sun has an edge of it.
    vec3 v = normalize(uCam - vWorld);
    float d = 0.52 + dot(n, v) - max(to_, 0.0) * 1.1;
    if (k == ${K.TREE} || k == ${K.TYRE}) { lit = mix(lit, ${ink("#ffe28a")}, in_(d)); dim = mix(dim, ${ink("#ffd070")}, in_(d) * step(0.0, to_ + 0.35)); }
    lit = mix(lit, ${ink("#3a1c1a")}, uGone * 0.86);
    dim = mix(dim, ${ink("#140a0e")}, uGone * 0.9);
    lit *= toRed;
    dim *= toRed;
  }
`;

export function createBadlands(scene, shared, { at, reduced = false }) {
  const here = ([x, y, z]) => [at[0] + x, at[1] + y, at[2] + z];
  const value = (v) => ({ value: v });
  const [uClock, uStrain, uGone, uFires, uWild, uCharge] = [0, 0, 0, 0, 0, 0].map(value);
  const uHim = value(new THREE.Vector3());
  const uPull = value(new THREE.Vector4());
  const uSlams = value(Array.from({ length: SLAMS }, () => new THREE.Vector4(0, 0, 1, 99)));
  const uHoles = value(Array.from({ length: HOLES }, () => new THREE.Vector3()));
  const uMachines = value(Array.from({ length: 5 }, () => new THREE.Vector4()));
  const uniforms = { ...shared, uSheet: value(null), uClock, uStrain, uGone, uFires, uHim, uPull, uHoles, uMachines };
  const material = roomPaint({ name: "badlands", kinds: KINDS, paint: PAINT, uniforms, glsl: GLSL(at), head: `uniform float uStrain; uniform float uGone; uniform float uFires; uniform vec3 uHim; uniform vec4 uPull; uniform vec3 uHoles[${HOLES}]; uniform vec4 uMachines[5];`, lamps: [] });
  material.fragmentShader = material.fragmentShader.replace("col = cityFog(col, vWorld, glow);", "");
  material.side = THREE.DoubleSide;
  const plain = new THREE.Mesh(standIn(FACES), material);
  // The machines, each with what has become of it (the paint is one).
  const kinds = WAVES.flat().map(([kind]) => kind);
  const machines = kinds.filter((k) => k !== "man").map((kind) => ({ kind, mesh: new THREE.Mesh(standIn(FACES), material), gone: 0, fires: 0 }));
  for (const c of machines) c.mesh.onBeforeRender = () => {
    uGone.value = c.gone;
    uFires.value = c.fires;
    material.uniformsNeedUpdate = true;
  };
  plain.onBeforeRender = () => {
    uGone.value = uFires.value = 0;
    material.uniformsNeedUpdate = true;
  };
  const off = housed(scene, [plain, ...machines.map((c) => c.mesh)]);
  const many = kinds.filter((k) => k === "man").length;
  const men = createMen(scene, shared, { many, at, sun: S, uClock });
  const heave = createHeave(scene, shared, { at, uSlams, uPull, uClock });
  const rim = { at: here([S[0] * 200, S[1] * 200 + 20, S[2] * 200]), hex: "#ffe07a" };
  const skeleton = createFigure(scene, shared, skeletonOf(rim, { key: [S[0], 0.42, S[2]], uWild, uCharge }), { at: here([0, 0, 0]), faces: Math.PI, reduced });
  const falco = createFigure(scene, shared, falcoOf(rim, { key: [S[0], 0.4, S[2]], tint: [1.06, 0.8, 0.62] }), { at: here(SEES.falco.at), faces: SEES.falco.faces, reduced });
  const stares = (clock) => {
    const { turns, shut } = crewAt(clock);
    return { turns: { ...turns, rebecca_torso: [0.06, 0, 0], rebecca_head: [-0.2 + 0.02 * Math.sin(clock), 0.05 * Math.sin(clock * 0.6), 0] }, shut };
  };
  const rebecca = createSome(scene, shared, { name: "badlands_rebecca", who: ["rebecca"], spot: { at: here(SEES.rebecca.at), faces: SEES.rebecca.faces }, stands: { rebecca: [0, 0, 0] }, poseOf: stares, reduced, key: [S[0], 0.4, S[2]], room: [1.2, 0.86, 0.6, 0.4], neon: "#ffe07a", sign: rim.at });
  rebecca.group.visible = false;
  rebecca.grim(true);

  const making = badlandsModel(at);
  let stage = 0;
  let last = 0; // the last blow that was drawn
  let hole = 0;
  let before = null;
  const pos = new THREE.Vector3();
  const size = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  // The men there are to begin with, before any of it is his to do.
  const FIRST = [[-2.2, -5.6, 0.3], [1.9, -5.0, -0.3], [3.4, -6.6, -0.45], [-4.4, -6.6, 0.5], [5.4, -7.6, -0.5]];
  const none = { x: 0, y: 0, z: 0, yaw: 0, flat: 0, fires: false, walk: 0, there: false };
  return {
    meshes: [plain, ...machines.map((c) => c.mesh), heave.mesh, rebecca.group, ...men.meshes, ...skeleton.meshes, ...falco.meshes],
    make() {
      if (stage === 0) {
        const step = making.next();
        if (step.done) {
          arrived(step.value, plain);
          stage = 1;
        }
        return false;
      }
      if (stage === 1) {
        arrived(basiliskModel(K), ...machines.filter((c) => c.kind === "tank").map((c) => c.mesh));
        stage = 2;
        return false;
      }
      if (stage === 2) {
        arrived(manticoreModel(K), ...machines.filter((c) => c.kind === "bird").map((c) => c.mesh));
        stage = 3;
        return false;
      }
      return [men, skeleton, falco].every((p) => p.make());
    },
    enter() {
      before = null;
      last = hole = 0;
      for (const s of uSlams.value) s.w = 99;
      for (const h of uHoles.value) h.set(0, 0, 0);
    },
    /** What it sounds of (room-sounds.js): how hard it pulls, and how far gone
     *  he is. */
    get slowed() {
      return uCharge.value;
    },
    get wrong() {
      return uStrain.value;
    },
    has: () => false,
    update(is, { wants = null, hands = null } = {}) {
      const made = stage === 3;
      const seen = is && made;
      const now = shared.uTime.value;
      const dt = before === null || !is ? 0 : Math.min(Math.max(now - before, 0), 0.1);
      before = is ? now : null;
      plain.visible = heave.mesh.visible = seen;
      men.show(seen);
      const after = wants === "after" || wants === "sees";
      const [ex, ez] = [shared.uCam.value.x - at[0] - STILL.at[0], shared.uCam.value.z - at[2] - STILL.at[2]];
      const near = wants === "after" && Math.hypot(ex, ez) < 5;
      const with_ = near ? NEAR_ : SEES;
      falco.stand(here(with_.falco.at), with_.falco.faces);
      falco.update(seen && after, { turn: 0, nod: near ? 0 : -0.08 });
      rebecca.group.position.set(...here(with_.rebecca.at));
      rebecca.group.rotation.y = with_.rebecca.faces;
      rebecca.update(seen && after);
      for (const c of machines) c.mesh.visible = seen && Boolean(hands);
      if (!seen) {
        skeleton.update(false);
        return;
      }
      uClock.value = now % 3600;
      // ---- it
      const its = hands && !after;
      const him = its ? hands.him : after ? [STILL.at[0], STILL.at[2]] : [0, 0];
      const faces = its ? hands.faces : after ? STILL.faces : Math.PI;
      skeleton.stand(here([him[0], 0, him[1]]), faces);
      uHim.value.set(him[0], him[1], 1);
      const you = its ? hands.you : null;
      uCharge.value = you ? you.charge : 0;
      uStrain.value += ((you ? you.strain * you.strain : wants === "after" ? 0.12 : 0) - uStrain.value) * (1 - Math.exp(-dt * 4));
      // (Close to, first as he was, and then as he is: the two of plans.js.)
      uWild.value = you || wants === "on" || (after && (!near || ex > 0.62)) ? 1 : 0;
      skeleton.update(true, its ? { lift: you.slips > 0 ? 0 : you.held ? 0.35 + 0.65 * you.charge : 0, slam: hands.slam, walk: hands.walk, pace: hands.pace, look: you.slips > 0 ? 0.5 : 0 } : { lift: 0, look: after ? 0.32 : 0.1 });
      if (you) uPull.value.set(you.aim[0], you.aim[2], you.on ? 0 : hands.wide, you.charge); // (nothing on the ground, for one in the air)
      else uPull.value.set(0, 0, 0, 0);
      // ---- what it has done
      for (const s of uSlams.value) s.w = Math.min(99, s.w + dt);
      if (hands) for (const b of hands.blows.slice(last)) {
        uSlams.value[last % SLAMS].set(b.at[0], b.at[1], b.r, 0);
        uHoles.value[hole++ % HOLES].set(b.at[0], b.at[1], b.r);
        last += 1;
      }
      // ---- them
      const foes = hands?.foes ?? null;
      const list = foes ? foes.filter((f_) => f_.kind === "man").map((f_) => ({ ...f_, there: f_.wave <= hands.you.wave && f_.state !== "waits" })) : FIRST.map(([x, z, yaw]) => ({ ...none, x, z, yaw, there: wants === "on" }));
      while (list.length < many) list.push(none);
      men.set(list, him);
      const others = foes?.filter((f_) => f_.kind !== "man") ?? [];
      machines.forEach((c, i) => {
        const f_ = others[i];
        const there = f_ && f_.wave <= hands.you.wave && f_.state !== "waits";
        uMachines.value[i].set(f_?.x ?? 0, f_?.z ?? 0, f_?.y ?? 0, there ? (c.kind === "bird" ? 2 : 1) : 0);
        c.mesh.visible = Boolean(there);
        if (!there) return;
        c.gone = f_.flat > 0.5 ? 1 : 0;
        c.fires = f_.fires ? 1 : 0;
        const t = now * 1.3 + i;
        const float_ = f_.flat > 0 ? 0 : c.kind === "tank" ? 0.06 * Math.sin(t) : 0;
        pos.set(...here([f_.x, f_.y + float_ + 0.02, f_.z]));
        // (Pointed at him; nose down if it is over him; whatever it likes with
        // nothing under it.)
        const down = c.kind === "bird" ? 0.34 : 0;
        e.set((f_.flat > 0 ? 0 : down) + f_.up * 0.12 * Math.sin(t), f_.yaw, (f_.up * 0.2 + (c.kind === "bird" ? 0.07 : 0.01)) * Math.sin(t * 0.8), "YXZ");
        size.set(1 + 0.22 * f_.flat, 1 - 0.86 * f_.flat, 1 + 0.16 * f_.flat);
        c.mesh.matrix.compose(pos, q.setFromEuler(e), size);
        c.mesh.matrixWorldNeedsUpdate = true;
      });
    },
    dispose() {
      for (const p of [men, heave, skeleton, falco, rebecca]) p.dispose();
      off();
    },
  };
}
