// src/world/inside/end.js: the end of the road, in "Girl on Fire": Maine has laid
// Dorio on all the ammunition there is and is waiting for MaxTac. David Martinez
// comes back for him. What David sees is a hole under Santo Domingo, black, with a
// red lamp; what Maine sees is the desert, and noon, and the road he always ran.
// Both are here (end-model.js), one behind the other, and the picture goes from
// the one to the other with who is speaking (plans.js END `shots`).
import * as THREE from "three";
import { pot } from "../cel-paint.js";
import { crewAt, createSome } from "../crew.js";
import { FACES, arrived, standIn } from "../stand-in.js";
import { davidOf } from "./david.js";
import { K, KINDS, endModel } from "./end-model.js";
import { DAVID_AT, FUSE_, GRILLE, HALL_, MAINE_AT, PYRE, RED_AT, ROAD_Z, SUN_, TUB, WAY } from "./end-places.js";
import { createFigure } from "./figure.js";
import { housed, ink, roomPaint } from "./kit.js";

const PAINT = {
  WALL: ["#16284a", "#04060e"], FLOOR: ["#22385c", "#04060d"], CEIL: ["#0e1830", "#03040a"], PIPE: ["#22365a", "#060912"], CAN: ["#7e8c86", "#12171f"], CAP: ["#aab4aa", "#1a2029"], STUD: ["#eef4ee", "#8a968e"], GRILLE: ["#fffbe4", "#fffbe4"], TUBE: ["#cfe4ff", "#cfe4ff"],
  TUB: ["#bfe0d8", "#1f3a44"], GEL: ["#5fe0a0", "#1f6a58"], DARK: ["#1c2438", "#05070f"], SOFA: ["#6a2438", "#160a18"], FLUFF: ["#b8c8e8", "#2c3654"], SPEAKER: ["#c89a3a", "#2c2018"], RED: ["#ff3040", "#ff3040"], DOOR: ["#ffffff", "#ffffff"], SHELL: ["#e8c060", "#4a3420"], PEN: ["#8ff0ff", "#1f5a78"],
  SKY: ["#ffffff", "#ffffff"], SAND: ["#ffffff", "#ffffff"], WOOD: ["#d8c89c", "#5a4a3c"], SHEET: ["#fff4d0", "#b8a070"],
};
const f = (v) => v.toFixed(4);
const f3 = (v) => `vec3(${v.map(f).join(", ")})`;
const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const S = unit(SUN_);
const fall = [-S[0] / S[1], -S[2] / S[1]]; // how far a shadow goes for each metre up
const GLSL = (at) => /* glsl */ `
  vec3 o_ = vWorld - ${f3(at)};
  bool road_ = o_.z > 100.0;
  if (road_) {
    const vec3 SUN_ = ${f3(S)};
    o_.z -= ${f(ROAD_Z)};
    if (k == ${K.SKY}) {
      own = true;
      vec3 d = normalize(vWorld - uCam);
      float a = atan(d.x, -d.z);
      lit = mix(${ink("#fff0c0")}, ${ink("#a4dcf4")}, smoothstep(0.0, 0.1, d.y));
      lit = mix(lit, ${ink("#3f9ce4")}, smoothstep(0.1, 0.34, d.y));
      lit = mix(lit, ${ink("#1f6cc8")}, smoothstep(0.35, 0.9, d.y));
      // Clouds, laid along the horizon, flat underneath.
      vec2 u = vec2(a * 3.2 + uClock * 0.004, d.y * 13.0);
      float c = noise(u) * 0.55 + noise(u * 2.4 + 3.0) * 0.3 + noise(u * 5.7) * 0.15;
      float band = smoothstep(0.03, 0.09, d.y) * (1.0 - smoothstep(0.2, 0.42, d.y));
      lit = mix(lit, ${ink("#c8cfe8")}, in_(0.6 - c * band - 0.02));
      lit = mix(lit, ${ink("#ffffff")}, in_(0.64 - c * band + 0.05 * (noise(u * 3.0 + 9.0) - 0.5)));
      // Hills, a long way off.
      float h = 0.018 + 0.026 * noise(vec2(a * 5.0, 1.0)) + 0.01 * noise(vec2(a * 17.0, 4.0));
      lit = mix(lit, mix(${ink("#e4b490")}, ${ink("#b88a90")}, step(0.5, noise(vec2(a * 40.0, d.y * 90.0)))), in_(d.y - h));
      // The sun, and all that is round it.
      float s = dot(d, SUN_);
      lit = mix(lit, ${ink("#fff2c8")}, in_(0.984 - s) * 0.8);
      lit = mix(lit, ${ink("#ffffff")}, in_(0.9935 - s));
    } else if (k == ${K.SAND}) {
      own = true;
      bare = true;
      float far = length(o_.xz);
      float g = noise(p * 1.3) * 0.55 + noise(p * 4.1) * 0.3 + noise(p * 11.0) * 0.15;
      g = mix(g, 0.5, smoothstep(0.15, 0.5, px));
      lit = mix(${ink("#cfa742")}, ${ink("#dcb84c")}, step(0.43, g));
      lit = mix(lit, ${ink("#e8cb66")}, step(0.62, g));
      // Cracks, that come together and go on.
      vec2 c = p * 0.7 + 0.8 * vec2(noise(p * 0.6), noise(p * 0.6 + 5.0));
      float cr = min(abs(noise(c * 1.6) - 0.5), abs(noise(c * 1.6 + 13.0) - 0.47));
      lit = mix(lit, ${ink("#8a6424")}, in_(cr - 0.012) * (1.0 - smoothstep(0.06, 0.2, px)));
      // Eight lanes of it, dead straight, worn.
      float worn = step(0.3, noise(p * vec2(6.0, 2.0)));
      float lane = mod(p.x + 2.4, 4.4) - 2.2;
      float dash = step(0.42, fract(p.y / 9.0 + 0.2 * floor((p.x + 2.4) / 4.4)));
      lit = mix(lit, ${ink("#fff6c4")}, in_(abs(lane) - 0.075) * dash * worn * step(abs(p.x), 30.0));
      lit = mix(lit, ${ink("#ffd23a")}, in_(abs(abs(p.x - 3.2) - 0.14) - 0.06) * worn);
      lit = mix(lit, ${ink("#ffe8b0")}, smoothstep(40.0, 200.0, far) * 0.75);
      // Everything that stands on it lies on it too, as long again and again.
      vec2 s_ = vec2(${f(fall[0])}, ${f(fall[1])});
      vec2 q = o_.xz;
      vec2 pm = uHim;
      vec2 pd = vec2(${f(DAVID_AT.at[0])}, ${f(DAVID_AT.at[2])});
      vec2 pp = vec2(${PYRE.at.map(f).join(", ")});
      float torn = 0.05 * (noise(p * 7.0) - 0.5);
      float sh = min(bar(q, pm + s_ * 0.9, pm + s_ * 1.55, 0.42), min(bar(q, pm, pm + s_ * 0.9, 0.25), bar(q, pm + s_ * 1.7, pm + s_ * 1.98, 0.17)));
      if (uTwo > 0.5) sh = min(sh, min(bar(q, pd + s_ * 0.8, pd + s_ * 1.4, 0.24), min(bar(q, pd, pd + s_ * 0.8, 0.13), bar(q, pd + s_ * 1.5, pd + s_ * 1.8, 0.12))));
      float t_ = clamp(dot(q - pp, normalize(s_)) / length(s_ * 1.9), 0.0, 1.0);
      sh = min(sh, length(q - pp - s_ * 1.9 * t_) - mix(2.2, 0.55, t_) - 0.25 * noise(vec2(dot(q, vec2(s_.y, -s_.x)) * 3.0, 2.0)));
      lit = mix(lit, mix(${ink("#4a3014")}, ${ink("#2c1c10")}, step(0.5, noise(p * 3.0))), in_(sh + torn));
    } else {
      on = in_(0.14 - dot(n, SUN_));
      if (k == ${K.WOOD}) {
        float s = noise(vec2(p.x * 34.0, p.y * 3.0));
        lit = mix(lit, ${ink("#fff0c0")}, step(0.6, s) * 0.7);
        dim = mix(dim, ${ink("#3a2c28")}, step(s, 0.42) * 0.8);
      }
    }
    lit = mix(lit, ${ink("#ffffff")} * 1.2, uWhite);
    dim = mix(dim, ${ink("#ffffff")} * 1.2, uWhite);
  } else {
    // The hole. One cold light on the heap; the red one, low, that only finds
    // edges; what comes down the passage from outside.
    vec3 vg = ${f3(GRILLE)} - o_;
    float cold = dot(n, normalize(vg)) * 6.4 / (2.4 + length(vg)) + 0.28 * (noise(p * 2.1 + 3.0) - 0.5);
    vec3 vr = ${f3(RED_AT)} - o_;
    float red_ = dot(n, normalize(vr)) * 5.4 / (1.6 + length(vr)) * (0.86 + 0.14 * sin(uClock * 7.0)) + 0.5 * (noise(p * 2.4 + 8.0) - 0.5);
    vec3 vd = vec3(0.0, 1.9, ${f(WAY.z1 + 1.6)}) - o_;
    float day_ = o_.z > ${f(HALL_.z1 - 0.1)} ? dot(n, normalize(vd)) * 7.0 / (3.0 + length(vd)) : 0.0;
    vec3 vt = vec3(${f(TUB.at[0])}, 0.75, ${f(TUB.at[1])}) - o_;
    float gel_ = dot(n, normalize(vt)) * 1.9 / (0.5 + length(vt)) + 0.22 * (noise(p * 3.1 + 2.0) - 0.5);
    // (It hardly gets as far as the walls.)
    on = in_((k == ${K.WALL} || k == ${K.CEIL} ? 0.74 : 0.5) - cold);
    if (k == ${K.WALL} || k == ${K.CEIL} || k == ${K.PIPE}) {
      bare = k != ${K.PIPE};
      float s = noise(p * vec2(1.6, 0.7)) * 0.6 + noise(p * vec2(6.0, 2.0)) * 0.4;
      dim = mix(dim, ${ink("#090f20")}, step(0.52, s) * 0.8);
      lit = mix(lit, lit * 0.6, step(s, 0.42));
      float se = max(seam(p.x, 1.6, 0.012), seam(p.y, 1.3, 0.012)) * (k == ${K.PIPE} ? 0.0 : 1.0);
      dim = mix(dim, dim * 0.3, se);
      // What came in at them, all along the passage and round the way in.
      vec2 c = floor(p * 3.4);
      float hole = length(fract(p * 3.4) - 0.5 - 0.3 * (vec2(hash12(c), hash12(c + 3.0)) - 0.5)) - 0.04 - 0.09 * hash12(c + 6.0);
      float some = step(o_.z > 4.9 ? 0.86 : 0.94, hash12(c + 11.0)) * step(0.4, noise(p * 0.7 + 5.0)) * step(o_.y, 2.5) * step(0.3, o_.y);
      dim = mix(dim, ${ink("#26365a")}, in_(hole - 0.05) * some);
      dim = mix(dim, vec3(0.001), in_(hole) * some);
    } else if (k == ${K.FLOOR}) {
      bare = true;
      float s = noise(p * 1.1) * 0.6 + noise(p * 4.2) * 0.4;
      dim = mix(dim, ${ink("#080e1c")}, step(0.5, s));
      vec3 r = reflect(normalize(vWorld - uCam), normalize(vec3((noise(p * 6.0) - 0.5) * 0.06, 1.0, (noise(p * 6.0 + 4.0) - 0.5) * 0.06)));
      float wet = step(0.54, noise(p * 0.5 + 3.0));
      dim = mix(dim, ${ink("#a81c30")}, wet * in_(abs(atan(r.x, r.z) - atan(vr.x, vr.z)) - 0.06) * in_(r.y - 0.4) * 0.8);
      dim = mix(dim, ${ink("#5f8ac8")}, wet * step(4.0, o_.z) * in_(abs(r.x / max(r.z, 0.01)) - 0.07) * step(0.0, r.z) * 0.9);
      // Dragged, from the way in to the heap.
      float dr = bar(o_.xz, vec2(1.3, 2.4), vec2(-0.9, -2.6), 0.1) + 0.5 * (noise(p * vec2(2.6, 1.7)) - 0.42);
      dim = mix(dim, ${ink("#22050c")}, in_(dr));
      lit = mix(lit, ${ink("#4a0c16")}, in_(dr));
    } else if (k == ${K.CAN}) {
      // A warning triangle, stamped at each end; ribs between.
      vec2 q = vec2(abs(p.x) - 0.17, p.y);
      float tri = max(abs(q.x) * 0.87 + q.y * 0.5, -q.y) - 0.036;
      float mark = in_(abs(tri) - 0.006);
      lit = mix(lit, ${ink("#2a3034")}, mark);
      dim = mix(dim, ${ink("#3c4a58")}, mark * 0.7);
      float rib = in_(abs(abs(p.x) - 0.045) - 0.006);
      lit = mix(lit, lit * 0.55, rib);
      dim = mix(dim, dim * 0.4, rib);
    } else if (k == ${K.GEL}) {
      own = true;
      glow = 0.8;
      lit = p.x > 8.0 ? mix(${ink("#3fc890")}, ${ink("#d8ffe8")}, step(0.55, dot(n, normalize(vec3(0.4, 0.8, 0.3))))) : mix(${ink("#1f8a68")}, ${ink("#6fe8b0")}, step(0.5, noise(p * 7.0)));
    } else if (k == ${K.GRILLE} || k == ${K.RED}) {
      own = true;
      glow = 1.0;
    } else if (k == ${K.TUBE}) {
      own = true;
      float is = step(0.5, fract(sin(floor(uClock * 9.0) + floor(o_.z)) * 43.7)) * step(fract(o_.z * 0.137), 0.62);
      lit = mix(${ink("#16203a")}, lit, is);
      glow = 0.3 + 0.7 * is;
    } else if (k == ${K.DOOR}) {
      // Rain and their light; and, soon, them: a shape or two against it.
      own = true;
      glow = 0.9;
      lit = mix(${ink("#6f9ad8")}, ${ink("#dcecff")}, in_(length((p - vec2(0.5, 0.7)) * vec2(1.4, 1.0)) - 0.42 + 0.1 * noise(p * 6.0 + uClock)));
      float beam = in_(abs(p.x - 0.5 - 0.35 * sin(uClock * 0.9)) - 0.09 - 0.1 * p.y);
      lit = mix(lit, vec3(1.3), beam);
      if (uSoon > 0.0) for (int i = 0; i < 3; i++) {
        vec2 q = p - vec2(0.22 + 0.28 * float(i), -0.9 + 1.0 * uSoon - 0.1 * float(i == 1));
        float man = min(length((q - vec2(0.0, 0.52)) * vec2(1.0, 0.85)) - 0.055, max(abs(q.x) - 0.1 + 0.05 * abs(q.y - 0.3), abs(q.y - 0.2) - 0.27));
        lit = mix(lit, ${ink("#0a1020")}, in_(man));
        lit = mix(lit, ${ink("#ff3040")}, in_(max(abs(q.y - 0.525) - 0.008, abs(q.x) - 0.034)));
      }
    } else if (k == ${K.SOFA}) {
      vec2 q = fract(vec2(p.x + p.y, p.x - p.y) * 3.2) - 0.5;
      dim = mix(dim, ${ink("#3a1424")}, in_(length(q) - 0.36));
    }
    if (!own) {
      dim = mix(dim, mix(dim, ${ink("#22406e")}, 0.8), in_(0.6 - day_ - 0.2 * (noise(p * 3.0) - 0.5)));
      dim = mix(dim, ${ink("#6f98d4")}, in_(1.5 - day_));
      dim = mix(dim, ${ink("#1f7a5c")}, in_(0.62 - gel_) * 0.8);
      dim = mix(dim, ${ink("#3a0c18")}, in_(0.5 - red_));
      dim = mix(dim, ${ink("#8a1424")}, in_(1.35 - red_));
      // On whatever has an edge, a line of it along that edge.
      if (!bare) { float e_ = in_(vInk - 0.02) * in_(0.16 - red_) * step(fwidth(vInk), 0.02); dim = mix(dim, ${ink("#ff3044")}, e_); }
    }
    lit = mix(lit, ${ink("#ffffff")} * 1.2, uWhite);
    dim = mix(dim, ${ink("#ffffff")} * 1.2, uWhite);
  }
`;

export function createEnd(scene, shared, { at, reduced = false }) {
  const here = ([x, y, z], far = 0) => [at[0] + x, at[1] + y, at[2] + z + far];
  const [uClock, uWhite, uTwo, uSoon] = Array.from({ length: 4 }, () => ({ value: 0 }));
  const uHim = { value: new THREE.Vector2(MAINE_AT.at[0], MAINE_AT.at[2]) };
  const material = roomPaint({ name: "end", kinds: KINDS, paint: PAINT, uniforms: { ...shared, uSheet: { value: null }, uClock, uWhite, uTwo, uSoon, uHim }, glsl: GLSL(at), head: "uniform float uWhite; uniform float uTwo; uniform float uSoon; uniform vec2 uHim;", lamps: [] });
  material.fragmentShader = material.fragmentShader.replace("col = cityFog(col, vWorld, glow);", "");
  material.side = THREE.DoubleSide;
  const room = new THREE.Mesh(standIn(FACES), material);
  const off = housed(scene, [room]);
  // Two lights to be seen by: the hole's, and the road's.
  const DARK = { key: [-0.62, 0.72, -0.3], room: [0.4, 0.58, 0.95, 0.84], neon: "#ff2c40", sign: here(RED_AT) };
  const NOON = { key: SUN_, room: [1.25, 1.02, 0.62, 0.5], neon: "#fff0b0", sign: here([-60, 40, -90], ROAD_Z) };
  const LOST = { ...DARK, room: [2.3, 0.2, 0.16, 0.96] };
  const lightBy = (who, { key, room: tint, neon, sign }) => {
    const u = who.uniforms;
    u.uKey.value.set(...key).normalize();
    u.uRoom.value.set(...tint);
    u.uNeon.value.set(...pot(neon));
    u.uSign.value.set(...sign);
  };
  // Dorio, on the top of it, on her back, as if she were asleep.
  const still = (clock) => {
    const { turns, shut } = crewAt(0 * clock);
    return { turns: { ...turns, dorio_torso: [0.04, 0, 0], dorio_head: [0.16, 0.5, 0], dorio_right: [1.3, 0, 0.1], dorio_left: [0.1, 0, 0.16] }, shut: shut.map(() => 1) };
  };
  const waits = (clock) => {
    const { turns, shut } = crewAt(clock);
    return { turns: { ...turns, maine_torso: [0.1 + 0.02 * Math.sin(clock * 1.1), 0, 0.03], maine_head: [0.16 + 0.03 * Math.sin(clock * 0.7), 0.05 * Math.sin(clock * 0.4), 0], maine_right: [0.75, 0, 0.05], maine_left: [0.05, 0, 0.02] }, shut };
  };
  const some = (name, who, poseOf) => createSome(scene, shared, { name, who: [who], spot: { at: here([0, 0, 0]), faces: 0 }, stands: { [who]: [0, 0, 0] }, poseOf, thumb: false, reduced, ...DARK });
  const dorio = some("end_dorio", "dorio", still);
  const maine = some("end_maine", "maine", waits);
  dorio.group.rotation.order = "YXZ";
  for (const p of [dorio, maine]) {
    p.group.visible = false;
    p.grim(true);
  }
  const david = createFigure(scene, shared, davidOf({ at: here(RED_AT), hex: "#ff2c40" }, { key: [-0.5, 0.8, -0.3], name: "end_david", edge: 0.5, down: 0.05, tint: [0.62, 0.76, 1.0] }), { at: here(DAVID_AT.at), faces: DAVID_AT.faces, reduced });
  const davidThere = createFigure(scene, shared, davidOf({ at: here([-60, 40, -90], ROAD_Z), hex: "#fff0b0" }, { key: SUN_, name: "end_david_there", edge: 0.18 }), { at: here(DAVID_AT.at, ROAD_Z), faces: DAVID_AT.faces, reduced });
  const making = endModel(at);
  let made = false;
  let before = null;
  let since = 0; // seconds since he was told to run
  let gone = 0; // and since it went up
  let out = false;
  return {
    meshes: [room, dorio.group, maine.group, ...david.meshes, ...davidThere.meshes],
    make() {
      if (made) return david.make() && davidThere.make();
      const step = making.next();
      if (step.done) arrived(step.value, room);
      made = Boolean(step.done);
      return false;
    },
    enter() {
      before = null;
      since = gone = 0;
      out = false;
    },
    /** Out of the passage, or out of time. */
    get reached() {
      return out ? "out" : null;
    },
    /** On the road (room-sounds.js): 1; down in the hole, 0; `soon`, how near
     *  the end of it is. */
    get wrong() {
      return shared.uCam.value.z - at[2] > 100 ? 1 : 0;
    },
    get slowed() {
      return uSoon.value;
    },
    // (Told to run, there is nothing else to be done in there.)
    has: (id) => id !== "out" && !(since > 0),
    update(is, { wants = null } = {}) {
      room.visible = is && made;
      const seen = is && made;
      const there = shared.uCam.value.z - at[2] > 100;
      const last = wants === "end";
      const far = there ? ROAD_Z : 0;
      maine.group.position.set(...here(MAINE_AT.at, far));
      // (On the road he looks down it; at the end he is a long way along.)
      maine.group.rotation.y = there ? MAINE_AT.away : MAINE_AT.faces;
      const [mx, , mz] = last ? [3.0, 0, -11 - gone * 1.1] : MAINE_AT.at;
      if (last && there) maine.group.position.set(...here([mx, 0, mz], ROAD_Z));
      uHim.value.set(mx, mz);
      dorio.group.position.set(...here([PYRE.at[0] + 0.1, PYRE.high + 0.16, PYRE.at[1] + 0.5], far));
      dorio.group.rotation.set(-Math.PI / 2 + 0.05, 1.42, 0.42);
      dorio.group.translateY(-0.95);
      lightBy(maine, there ? NOON : wants === "lost" || wants === "alone" ? LOST : DARK);
      lightBy(dorio, there ? NOON : DARK);
      for (const p of [maine, dorio]) p.update(seen && !(last && p === dorio));
      const cut = wants === "sees" || wants === "lost";
      david.update(is && cut && !there);
      davidThere.update(is && cut && there);
      uTwo.value = cut ? 1 : 0;
      const now = shared.uTime.value;
      const dt = before === null || !is ? 0 : Math.min(Math.max(now - before, 0), 0.1);
      before = is ? now : null;
      if (!seen) return;
      uClock.value = now % 3600;
      if (wants === "out") {
        since += dt;
        const z = shared.uCam.value.z - at[2];
        if (since > 1 && (z > WAY.z1 - 4 || since > FUSE_)) out = true;
      }
      uSoon.value = Math.min(1, since / FUSE_);
      if (last) gone += dt;
      uWhite.value = last ? Math.min(1, Math.max(0, gone - 2.5) / 1.7) : 0;
    },
    dispose() {
      for (const p of [dorio, maine, david, davidThere]) p.dispose();
      off();
    },
  };
}
