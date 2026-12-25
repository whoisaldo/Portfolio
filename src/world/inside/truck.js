// src/world/inside/truck.js: the truck out of "Humanity": Arasaka's, stopped in
// the Badlands with nobody in it and its door open. Rebecca, Kiwi and Falco are
// inside, and David Martinez, and what it was carrying: the Cyberskeleton, with
// nobody in that either.
import * as THREE from "three";
import { crewAt, createSome } from "../crew.js";
import { FACES, arrived, standIn } from "../stand-in.js";
import { davidOf } from "./david.js";
import { falcoOf } from "./falco.js";
import { createFigure } from "./figure.js";
import { housed, ink, roomGlow, roomPaint } from "./kit.js";
import { CRADLE, CREW_IN, DAVID_IN, ROUND_, TUBE } from "./skeleton-places.js";
import { skeletonOf } from "./skeleton.js";
import { K, KINDS, truckModel } from "./truck-model.js";

const PAINT = {
  WALL: ["#143a4e", "#050c16"], FLOOR: ["#18465c", "#060d18"], RIB: ["#2f7288", "#081420"], STRIP: ["#4fc8ff", "#4fc8ff"], SCREEN: ["#ffffff", "#ffffff"], FRAME: ["#2a5c70", "#08121c"], CELL: ["#ffffff", "#ffffff"], CABLE: ["#5fb4cc", "#0c2234"], BACK: ["#f4ffff", "#f4ffff"], CLAMP: ["#4a94ac", "#0a1a28"], OUT: ["#ffffff", "#ffffff"], CRATE: ["#2c5a6c", "#09131e"],
};
const f = (v) => v.toFixed(4);
const f3 = (v) => `vec3(${v.map(f).join(", ")})`;
const [, , SZ] = CRADLE.at;
const GLSL = (at) => /* glsl */ `
  vec3 o_ = vWorld - ${f3(at)};
  // Three lights: what is behind it, white; the lines down the corners; and what
  // is left of the day at the door.
  vec3 v_ = vec3(clamp(o_.x, -1.2, 1.2), clamp(o_.y, 0.6, 3.6), ${f(SZ - 0.9)}) - o_;
  float white_ = (dot(n, normalize(v_)) * 0.85 + 0.15) * 7.0 / (1.8 + length(v_)) * (0.94 + 0.06 * sin(uClock * 21.0) * sin(uClock * 3.0));
  float to_l = 9.0;
  ${ROUND_.slice(0, 4).map(([x, y]) => `to_l = min(to_l, length(vec2(abs(o_.x) - ${f(x * 0.975)}, o_.y - ${f(2.2 + (y - 2.2) * 0.965)})));`).join("\n  ")}
  float line_ = 0.72 - to_l + 0.1 * (noise(p * vec2(3.0, 1.2)) - 0.5);
  vec3 w_ = vec3(0.0, 1.8, ${f(TUBE.z1 + 1)}) - o_;
  float day_ = (dot(n, normalize(w_)) * 0.9 + 0.1) * 4.2 / (1.4 + length(w_));
  float torn = 0.2 * (noise(p * 1.9 + 4.0) - 0.5);
  on = in_(0.52 - white_ - torn);
  if (k == ${K.STRIP}) {
    own = true;
    glow = 1.0;
    // (Something goes along them, to the far end.)
    float go = fract(o_.z * 0.11 + uClock * 0.9);
    lit = mix(${ink("#2a9cf0")}, ${ink("#d8f8ff")}, in_(abs(go - 0.5) - 0.07));
  } else if (k == ${K.WALL} || k == ${K.FLOOR}) {
    bare = true;
    // Fine lines, that run in waves.
    float wave = p.x * 9.0 + 0.55 * sin(p.y * 5.5 + floor(p.x * 9.0) * 0.0) * 1.2;
    float ln = abs(fract(wave) - 0.5) / 9.0 - 0.012;
    float far_l = 1.0 - smoothstep(0.02, 0.06, px);
    dim = mix(dim, ${ink("#0c2234")}, in_(ln) * far_l);
    lit = mix(lit, ${ink("#1f6078")}, in_(ln) * far_l);
    float se = seam(p.y, 1.8, 0.014);
    dim = mix(dim, ${ink("#02060c")}, se);
    lit = mix(lit, lit * 0.3, se);
    dim = mix(dim, mix(dim, ${ink("#0c3454")}, 0.7), in_(-line_));
    dim = mix(dim, ${ink("#125a90")}, in_(0.44 - line_));
    if (k == ${K.FLOOR}) {
      vec3 r = reflect(normalize(vWorld - uCam), vec3(0.0, 1.0, 0.0));
      vec3 h = o_ + r * ((${f(SZ - 0.9)} - o_.z) / min(r.z, -0.001));
      float is = in_(rect(h.xy, vec2(0.0, 2.1), vec2(1.3, 1.9))) * step(r.z, 0.0);
      dim = mix(dim, ${ink("#8fe8ff")}, is * step(0.36, noise(p * vec2(6.0, 1.2))) * 0.85);
      lit = mix(lit, ${ink("#c8f8ff")}, is * step(0.36, noise(p * vec2(6.0, 1.2))) * 0.85);
    }
  } else if (k == ${K.CELL}) {
    // Dark plates; and through every crack in them what goes into it.
    own = true;
    glow = 0.6;
    vec2 q = p * 0.62;
    vec2 g = floor(q);
    float d1 = 9.0;
    float d2 = 9.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 c = g + vec2(float(i), float(j));
      vec2 h = c + 0.15 + 0.7 * vec2(hash12(c + 1.7), hash12(c + 9.1));
      vec2 e = abs(q - h);
      float d = max(e.x, e.y) * 0.62 + (e.x + e.y) * 0.32;
      if (d < d1) { d2 = d1; d1 = d; } else d2 = min(d2, d);
    }
    float cr = (d2 - d1) * 0.8;
    float beat = 0.6 + 0.4 * sin(uClock * 2.6 - length(o_.xz - vec2(0.0, ${f(SZ)})) * 1.3);
    lit = mix(${ink("#050c18")}, ${ink("#0c2a40")}, in_(0.44 - white_ * 0.6 - torn));
    lit = mix(lit, ${ink("#0f5a9c")}, in_(cr - 0.075 - 0.03 * beat));
    lit = mix(lit, mix(${ink("#38b4ff")}, ${ink("#e8fdff")}, step(0.72, beat)), in_(cr - 0.03));
  } else if (k == ${K.BACK}) {
    own = true;
    glow = 1.0;
    vec2 q = abs(fract(p * vec2(2.4, 1.7)) - 0.5);
    lit = mix(lit, ${ink("#6fe0ff")}, in_(0.46 - max(q.x, q.y)));
  } else if (k == ${K.SCREEN}) {
    // Red, every one: him. His height, his heart, the number on his spine.
    own = true;
    glow = 0.9;
    float id = floor(p.x / 4.0);
    vec2 q = vec2(p.x - id * 4.0, p.y);
    float kind_ = mod(id * 5.0 + 1.0, 4.0);
    lit = mix(${ink("#1c0508")}, ${ink("#2a080c")}, step(0.5, fract(q.y * 22.0)));
    vec3 hot = ${ink("#ff3a24")};
    float t = floor(uClock * 6.0);
    if (kind_ < 1.0) {
      // Lines of it, going up.
      float row = floor(q.y * 14.0 + t * 0.5);
      float w = 0.2 + 0.7 * hash12(vec2(row, id));
      lit = mix(lit, hot, step(q.x, w) * step(0.06, q.x) * step(0.42, fract(q.y * 14.0 + t * 0.5)) * step(0.3, hash12(vec2(floor(q.x * 30.0), row))));
    } else if (kind_ < 2.0) {
      float r = length((q - vec2(0.36, 0.5)) * vec2(1.3, 1.0));
      lit = mix(lit, hot, in_(abs(r - 0.3) - 0.012) + in_(abs(r - 0.2) - 0.02) * step(0.3, fract(atan(q.y - 0.5, q.x - 0.36) * 0.8 + uClock * 0.2)) + in_(r - 0.07));
      lit = mix(lit, hot, step(0.72, q.x) * step(q.x, 0.94) * step(0.5, fract(q.y * 9.0)) * step(hash12(vec2(floor(q.y * 9.0), t)), 0.8));
    } else if (kind_ < 3.0) {
      // Somebody, stood up straight, with a line down his back.
      vec2 b = (q - vec2(0.34, 0.5)) * vec2(1.6, 1.0);
      float man = min(length(b - vec2(0.0, 0.31)) - 0.075, min(rect(b, vec2(0.0, 0.1), vec2(0.1, 0.12)), min(rect(vec2(abs(b.x), b.y), vec2(0.05, -0.19), vec2(0.034, 0.18)), rect(vec2(abs(b.x), b.y), vec2(0.15, 0.08), vec2(0.026, 0.14)))));
      lit = mix(lit, ${ink("#8a1a14")}, in_(man));
      lit = mix(lit, hot, in_(abs(man) - 0.007));
      lit = mix(lit, ${ink("#ffe08a")}, in_(rect(b, vec2(0.0, 0.1), vec2(0.014, 0.13))) * step(0.3, fract(b.y * 24.0)));
      lit = mix(lit, hot, step(0.62, q.x) * step(q.x, 0.62 + 0.32 * hash12(vec2(floor(q.y * 11.0), id))) * step(0.45, fract(q.y * 11.0)));
    } else {
      // Two halves of a head from over it, green: how much of him there will be.
      vec2 b = (q - vec2(0.5, 0.52)) * vec2(1.25, 1.0);
      float r = length(b * vec2(1.0, 1.18));
      float fold = abs(fract(atan(b.y, b.x) * 2.2 + 3.0 * noise(b * 9.0)) - 0.5) * r - 0.012;
      vec3 gr = mix(${ink("#58e048")}, ${ink("#ff3a24")}, step(fract(uClock * 0.05 + id * 0.3), 0.5 + b.y));
      lit = mix(lit, gr, in_(r - 0.32) * (1.0 - in_(fold)) * (1.0 - in_(abs(b.x) - 0.014)));
    }
    lit = mix(lit, hot, in_(abs(rect(q, vec2(0.5), vec2(0.47))) - 0.006) * 0.7);
    lit *= 0.9 + 0.1 * step(0.5, fract(q.y * 60.0));
  } else if (k == ${K.OUT}) {
    own = true;
    glow = 1.0;
    lit = mix(${ink("#f4a850")}, ${ink("#fff0b0")}, in_(length((p - vec2(0.42, 0.5)) * vec2(1.2, 1.0)) - 0.3 + 0.06 * noise(p * 5.0 + uClock * 0.3)));
    lit = mix(lit, ${ink("#c87a40")}, in_(p.y - 0.24 - 0.05 * noise(vec2(p.x * 4.0, 1.0))));
    // And something on the way, all along it.
    float x_ = p.x * 14.0 + uClock * 0.12;
    float veh = hash12(vec2(floor(x_), 4.0));
    lit = mix(lit, ${ink("#7a4430")}, uComes * step(0.35, veh) * in_(p.y - 0.25 - 0.03 * veh) * in_(abs(fract(x_) - 0.5) - 0.34) * step(0.235, p.y));
    lit = mix(lit, ${ink("#ffe6a0")}, uComes * in_(p.y - 0.3 - 0.13 * noise(vec2(p.x * 7.0 - uClock * 0.4, uClock * 0.2))) * step(0.25, p.y) * 0.65);
  } else if (k == ${K.CABLE}) {
    lit = mix(lit, ${ink("#c8f8ff")}, in_(abs(fract(p.y * 0.8 - uClock * 1.4) - 0.5) - 0.05));
    dim = mix(dim, ${ink("#38b4ff")}, in_(abs(fract(p.y * 0.8 - uClock * 1.4) - 0.5) - 0.05));
  }
  if (!own) {
    float l1 = in_(0.42 - line_ - torn * 0.4);
    if (k == ${K.RIB} || k == ${K.FRAME} || k == ${K.CRATE}) dim = mix(dim, ${ink("#12405c")}, l1 * 0.8);
    if (!bare) dim = mix(dim, ${ink("#3fb8f0")}, in_(vInk - 0.016) * step(fwidth(vInk), 0.02) * l1);
    dim = mix(dim, ${ink("#6a4230")}, in_(0.5 - day_ - torn));
    dim = mix(dim, ${ink("#d8924c")}, in_(1.1 - day_ - torn));
  }
`;

export function createTruck(scene, shared, { at, reduced = false }) {
  const here = ([x, y, z]) => [at[0] + x, at[1] + y, at[2] + z];
  const [uClock, uComes] = [{ value: 0 }, { value: 0 }];
  const uCharge = { value: 0 };
  const material = roomPaint({ name: "truck", kinds: KINDS, paint: PAINT, uniforms: { ...shared, uSheet: { value: null }, uClock, uComes }, glsl: GLSL(at), head: "uniform float uComes;", lamps: [] });
  material.fragmentShader = material.fragmentShader.replace("col = cityFog(col, vWorld, glow);", "");
  material.side = THREE.DoubleSide;
  const room = new THREE.Mesh(standIn(FACES), material);
  const glow = roomGlow([
    { pts: [here([-2.4, 0.03, -9]), here([2.4, 0.03, -9]), here([3.2, 0.03, SZ + 1.2]), here([-3.2, 0.03, SZ + 1.2])], hex: "#8fe8ff", most: 0.26 },
  ], { ...shared, uClock }, "truck_glow");
  const off = housed(scene, [room, glow]);
  const cold = { at: here([0, 2.4, SZ]), hex: "#8ff0ff" };
  const paint = { HULL: ["#4fa0bc", "#060d18"], HULL2: ["#6fc4d8", "#0a1826"], EDGE: ["#d8fbff", "#2f86a8"], JOINT: ["#3f8098", "#050a14"], STRAP: ["#ff7a4a", "#7a2a24"], MARK: ["#ff6a4a", "#d03a2a"], VENT: ["#8ff0ff", "#4fc8f0"], VIAL: ["#fff27a", "#d8c84a"] };
  const skeleton = createFigure(scene, shared, skeletonOf(cold, {
    name: "skeleton_empty", empty: true, key: [0, 0.35, -1], edge: 0.1, uCharge, glow: "#6fe4ff",
    paint,
  }), { at: here(CRADLE.at), faces: CRADLE.faces, reduced });
  // (And with him in it.)
  const worn = createFigure(scene, shared, skeletonOf(cold, { name: "skeleton_worn", key: [0, 0.35, -1], edge: 0.1, uCharge, glow: "#6fe4ff", paint }), { at: here(CRADLE.at), faces: CRADLE.faces, reduced });
  const tint = [0.5, 0.82, 0.98];
  const falco = createFigure(scene, shared, falcoOf(cold, { name: "truck_falco", key: [-0.2, 0.4, -0.9], edge: 0.06, tint: [0.62, 0.9, 1.04] }), { at: here(CREW_IN.falco.at), faces: CREW_IN.falco.faces, reduced });
  const david = createFigure(scene, shared, davidOf(cold, { name: "truck_david", key: [-0.35, 0.35, -0.86], edge: 0.3, tint }), { at: here(DAVID_IN.at), faces: DAVID_IN.faces, reduced });
  const stand = (clock) => {
    const { turns, shut } = crewAt(clock);
    return { turns: { ...turns, rebecca_head: [-0.16, 0.7 * Math.sin(clock * 0.5), 0], kiwi_head: [0.1, 0.1 * Math.sin(clock * 0.4), 0] }, shut };
  };
  const some = ["rebecca", "kiwi"].map((who) => {
    const p = createSome(scene, shared, { name: `truck_${who}`, who: [who], spot: { at: here(CREW_IN[who].at), faces: CREW_IN[who].faces }, stands: { [who]: [0, 0, 0] }, poseOf: stand, thumb: false, reduced, key: [-0.1, 0.35, -0.93], room: [0.5, 0.82, 1.0, 0.72], neon: "#8ff0ff", sign: cold.at });
    p.group.visible = false;
    p.grim(true);
    return p;
  });
  const making = truckModel(at);
  let made = false;
  return {
    meshes: [room, glow, ...some.map((p) => p.group), ...skeleton.meshes, ...worn.meshes, ...falco.meshes, ...david.meshes],
    make() {
      if (made) return [skeleton, worn, falco, david].every((p) => p.make());
      const step = making.next();
      if (step.done) arrived(step.value, room);
      made = Boolean(step.done);
      return false;
    },
    /** How awake it is (room-sounds.js). */
    get slowed() {
      return uCharge.value;
    },
    has: (id) => id !== "wear" && id !== "skeleton" ? true : uComes.value > 0.5 ? id === "wear" : id === "skeleton",
    update(is, { wants = null } = {}) {
      const seen = is && made;
      room.visible = glow.visible = seen;
      // (Once they are on their way, they are on their way.)
      uComes.value = ["call", "wear", "worn"].includes(wants) ? 1 : 0;
      const [z, x] = [shared.uCam.value.z - at[2], shared.uCam.value.x - at[0]];
      // (Close by it wakes up: every seam of it.)
      const near = Math.max(0, 1 - Math.hypot(x, z - SZ) / 11);
      uCharge.value += ((uComes.value ? 1 : near) * (0.55 + 0.45 * Math.sin(shared.uTime.value * 3.1)) - uCharge.value) * 0.12;
      skeleton.update(seen && wants !== "worn", { pace: 0 });
      worn.update(seen && wants === "worn", { pace: 0 });
      falco.stand(here(CREW_IN.falco.at), wants === "call" ? 0.5 : CREW_IN.falco.faces); // (at the door, once there is something out there)
      falco.update(seen);
      david.update(seen && (wants === "call" || wants === "found"));
      for (const p of some) p.update(seen);
      if (seen) uClock.value = shared.uTime.value % 3600;
    },
    dispose() {
      for (const p of [skeleton, worn, falco, david, ...some]) p.dispose();
      off();
    },
  };
}

