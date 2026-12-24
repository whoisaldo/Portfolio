// src/world/inside/class.js: a class at Arasaka Academy, where David Martinez logs
// in with an update that was not his to have, and all of it goes down; and where
// he comes back for Katsuo Tanaka. class-room.js is the hall, class-teacher.js who
// teaches, class-folk.js the class, katsuo.js him.
//
// Black and blue-green: the glass has palms behind it, the floor a line of light
// round the seats, and the rest is the teacher's own light, twice, for the floor
// is polished. Down, all of it is red.
import * as THREE from "three";
import { FACES, arrived, standIn } from "../stand-in.js";
import { createFigure } from "./figure.js";
import { housed, ink, roomGlow, roomPaint } from "./kit.js";
import { createClassmates } from "./class-folk.js";
import { CUTS, drawClass } from "./class-paint.js";
import { GLASS, HALL, KATSUOS, PIT, TEACHER } from "./class-places.js";
import { K, KINDS, classRoom } from "./class-room.js";
import { createTeacher } from "./class-teacher.js";
import { katsuoOf } from "./katsuo.js";

const PAINT = {
  FLOOR: ["#1c6a78", "#06202a"], PIT: ["#0a2028", "#03090d"], STEP: ["#14343c", "#050f14"], EDGE: ["#8ff4ff", "#8ff4ff"], WALL: ["#0e2c34", "#040e13"], RIB: ["#123038", "#050f14"], ROOF: ["#0a1e24", "#03090d"], VIEW: ["#ffffff", "#ffffff"], FRAME: ["#1f5a62", "#08222a"],
  SHELL: ["#1c2c32", "#070c10"], PAD: ["#26424a", "#0a171c"], METAL: ["#5f9aa4", "#17363e"], LIGHT: ["#c8fcff", "#c8fcff"], MARK: ["#ffffff", "#ffffff"], NAME: ["#ffffff", "#ffffff"], SCREEN: ["#ffffff", "#ffffff"], DOOR: ["#2a4a54", "#0a1c22"], HOLO: ["#bffaff", "#bffaff"],
};
const cutOf = (name) => { const [x, y, w, h] = CUTS[name]; return `vec4(${[x / 1024, 1 - (y + h) / 1024, w / 1024, h / 1024].map((v) => v.toFixed(5)).join(", ")})`; };
const f = (v) => v.toFixed(3);
const HEAD = /* glsl */ `
  uniform float uCrash;
  // The hall again, in its floor: the glass either side, the teacher, the lamps.
  vec3 again(vec3 o, vec3 r) {
    vec3 c = ${ink("#04141a")};
    float t = (sign(r.x) * ${f(HALL.x)} - o.x) / (abs(r.x) < 0.001 ? 0.001 : r.x);
    vec3 q = o + r * t;
    if (q.y > ${f(GLASS.low)} && q.y < ${f(GLASS.high)} && q.z > ${f(GLASS.z0)} && q.z < ${f(GLASS.z1)}) {
      vec2 u = vec2((q.z - ${f(GLASS.z0)}) / ${f(GLASS.z1 - GLASS.z0)}, (q.y - ${f(GLASS.low)}) / ${f(GLASS.high - GLASS.low)});
      const vec4 cut = ${cutOf("jungle")};
      c = pow(textureLod(uSheet, cut.xy + u * cut.zw, 3.0).rgb, vec3(2.2)) * 0.8;
    }
    if (r.z < -0.001) {
      t = (${f(TEACHER.at[2])} - o.z) / r.z;
      q = o + r * t;
      vec2 p = vec2(q.x, q.y - ${f(TEACHER.at[1])}) / ${f(TEACHER.size)};
      float d = min(length((p - vec2(0.0, 0.565)) / vec2(0.8, 1.18)) - 0.105, length((p - vec2(0.0, 0.2)) / vec2(1.5, 0.75)) - 0.15);
      d = min(d, max(abs(p.x) - 0.05, abs(p.y - 0.36) - 0.12));
      if (d < 0.0) c = mix(${ink("#58d8ec")}, ${ink("#d2fcff")}, step(0.45, fract(q.y * 3.0)));
    }
    return c;
  }
`;
const [px, z0, z1, cc] = [PIT.x, PIT.z0, PIT.z1, PIT.cut];
const GLSL = (at) => /* glsl */ `
  vec3 o_ = vWorld - vec3(${at.map(f).join(", ")});
  // How far out from the line of light round the seats.
  vec2 b_ = vec2(abs(o_.x) - ${f(px)}, abs(o_.z - ${f((z0 + z1) / 2)}) - ${f((z1 - z0) / 2)});
  float pit_ = max(max(b_.x, b_.y), (b_.x + b_.y + ${f(cc)}) * 0.7071);
  if (o_.z > ${f(z1 - 0.8)}) pit_ = min(pit_, max(abs(o_.x) - 1.6 - max(${f(z1 + 0.7)} - o_.z, 0.0), o_.z - ${f(z1 + 0.7)}));
  if (k == ${K.PIT}) {
    own = true;
    bare = true;
    vec3 v = normalize(vWorld - uCam);
    vec2 tilt = (vec2(noise(p * 0.7), noise(p * 0.7 + 5.0)) - 0.5) * 0.008;
    vec3 r = reflect(v, normalize(vec3(tilt.x, 1.0, tilt.y)));
    lit = mix(${ink("#020a0e")}, again(vec3(o_.x, 0.0, o_.z), r), 0.34 + 0.3 * pow(1.0 - clamp(-v.y, 0.0, 1.0), 2.0));
    float g = max(seam(p.x, 1.6, 0.007), seam(p.y + 0.05, 1.1, 0.007)) * far_(px, 0.5);
    lit = mix(lit, ${ink("#1f6a7a")}, g * 0.8);
    // A point of light where every other line crosses, that breathes with them.
    vec2 q = (fract(p / vec2(3.2, 2.2) + vec2(0.5, 0.27)) - 0.5) * vec2(3.2, 2.2);
    float dot_ = length(q);
    float br = 0.5 + 0.5 * sin(uClock * 0.9);
    lit = mix(lit, ${ink("#3fb8d8")}, in_(dot_ - 0.07 - 0.06 * br) * 0.5);
    lit = mix(lit, ${ink("#e0feff")}, in_(dot_ - 0.03));
    lit = mix(lit, ${ink("#17586a")}, in_(-pit_ - 0.42 - 0.16 * noise(p * 1.5)) * 0.55);
  } else if (k == ${K.EDGE}) {
    own = true;
    glow = 1.0;
    lit = mix(lit, ${ink("#ff4030")}, uCrash);
  } else if (k == ${K.STEP}) {
    own = true;
    lit = mix(${ink("#03080b")}, ${ink("#1c4a56")}, max(in_(abs(p.y - 0.34) - 0.04), in_(abs(p.y - 0.7) - 0.03)));
    lit = mix(lit, ${ink("#3f9aac")}, in_(0.93 - p.y));
  } else if (k == ${K.FLOOR}) {
    bare = true;
    own = true;
    vec3 v = normalize(vWorld - uCam);
    vec2 cell = floor(p / vec2(2.2, 1.6));
    vec2 tilt = (vec2(hash12(cell), hash12(cell + 9.0)) - 0.5) * 0.012 + (vec2(noise(p * 9.0), noise(p * 9.0 + 7.0)) - 0.5) * 0.014;
    vec3 r = reflect(v, normalize(vec3(tilt.x, 1.0, tilt.y)));
    // Ribbed, and lit from the line round the pit, and from under the glass.
    float rib = step(0.5, fract(p.x * 4.0 + 0.35 * abs(fract(p.y * 5.0) - 0.5))) * far_(px, 0.16);
    lit = mix(${ink("#04161c")}, ${ink("#0b2f38")}, 0.5 + 0.5 * rib);
    float near_ = 0.9 + 0.35 * (noise(p * 1.3) - 0.5);
    lit = mix(lit, ${ink("#17697a")} * (0.75 + 0.35 * rib), in_(pit_ - near_ - 0.9) * 0.6);
    lit = mix(lit, ${ink("#37b4c8")} * (0.75 + 0.35 * rib), in_(pit_ - near_) * 0.65);
    lit = mix(lit, ${ink("#1f8f94")} * (0.75 + 0.35 * rib), in_(${f(HALL.x - 2.2)} - abs(o_.x) - 0.6 * noise(p * 0.8)) * step(${f(GLASS.z0)}, o_.z) * step(o_.z, ${f(GLASS.z1 + 0.6)}) * 0.6);
    lit = mix(lit, again(vec3(o_.x, 0.0, o_.z), r), 0.16 + 0.34 * pow(1.0 - clamp(-v.y, 0.0, 1.0), 2.0));
    lit = mix(lit, ${ink("#020a0d")}, max(seam(p.x, 2.2, 0.01), seam(p.y, 1.6, 0.01)) * 0.8);
  } else if (k == ${K.VIEW}) {
    own = true;
    glow = 0.8;
    const vec4 cut = ${cutOf("jungle")};
    vec2 u = clamp(p + vec2(0.006 * sin(uClock * 0.6 + p.y * 5.0) * p.y, 0.0), 0.003, 0.997);
    if (uCrash > 0.3) u.x = fract(u.x + 0.2 * step(0.6, fract(sin(floor(u.y * 24.0) + floor(uClock * 12.0)) * 43.7)));
    lit = pic(cut.xy + u * cut.zw);
    lit = mix(lit, ${ink("#dcfffa")}, in_(abs(fract(p.x * 3.0 + p.y * 0.6) - 0.5) - 0.05) * 0.18);
  } else if (k == ${K.WALL} || k == ${K.RIB} || k == ${K.ROOF}) {
    bare = k != ${K.RIB};
    // What the glass and the teacher throw on it, in two hard steps.
    float t_ = length((o_ - vec3(0.0, 4.6, -12.0)) * vec3(1.0, 0.8, 1.0)) + 1.2 * (noise(p * 0.7) - 0.5);
    float face_ = dot(n, normalize(vec3(0.0, 4.6, -11.0) - o_));
    dim = mix(dim, ${ink("#0b2a33")}, in_(t_ - 9.5) * step(0.05, face_));
    dim = mix(dim, ${ink("#16525f")}, in_(t_ - 6.2) * step(0.05, face_));
    // (Behind the class: the line of light round it, and the floor it lies on.)
    float up_ = o_.y + 0.9 * (noise(p * 0.9) - 0.5) - 0.16 * abs(o_.x);
    dim = mix(dim, ${ink("#0b2a33")}, in_(up_ - 4.6) * step(5.5, o_.z) * step(0.3, -n.z));
    dim = mix(dim, ${ink("#16525f")}, in_(up_ - 1.5) * step(5.5, o_.z) * step(0.3, -n.z));
    dim = mix(dim, ${ink("#1f7f80")}, in_(abs(o_.y - ${f(GLASS.high + 0.35)}) - 0.35) * step(9.0, abs(o_.x)) * step(o_.z, ${f(GLASS.z1)}) * 0.7);
    dim = mix(dim, dim * 0.45, max(seam(p.x, 1.3, 0.008), seam(p.y, 1.3, 0.008)) * (k == ${K.RIB} ? 0.0 : 1.0));
    on = 0.0;
  } else if (k == ${K.LIGHT} || k == ${K.HOLO}) {
    own = true;
    glow = 1.0;
    if (k == ${K.HOLO}) lit = mix(${ink("#2f9ab0")}, ${ink("#dcffff")}, in_(abs(fract(length(o_.xz - vec2(0.0, -13.1)) * 1.3 - uClock * 0.25) - 0.5) - 0.12));
    lit = mix(lit, ${ink("#ff4030")}, uCrash * step(0.3, fract(uClock * 3.0 + o_.x)));
  } else if (k == ${K.MARK}) {
    // Round each seat: four corners and a cross-hair, thin.
    vec2 q = abs(p);
    float c = max(abs(max(q.x, q.y) - 0.93) - 0.011, 0.62 - min(q.x, q.y));
    float tri = max(abs(p.x) - 0.5 * (0.24 - abs(p.y + 1.0)) , abs(p.y + 0.93) - 0.1);
    if (min(c, tri) > 0.012) discard;
    own = true;
    glow = 0.9;
    lit = mix(${ink("#8ff4ff")}, ${ink("#ff4030")}, uCrash);
  } else if (k == ${K.NAME}) {
    vec3 t = pic(p);
    float a = smoothstep(0.12, 0.6, max(t.r, t.g));
    if (a < 0.02) discard;
    own = true;
    glow = 0.9;
    lit = mix(${ink("#06141a")}, mix(${ink("#d8fdff")}, ${ink("#ff4030")}, uCrash), a);
  } else if (k == ${K.SCREEN}) {
    own = true;
    glow = 0.85;
    lit = pic(p);
  } else if (k == ${K.SHELL}) {
    on = in_(0.4 - dot(n, normalize(vec3(0.0, 0.55, -0.83))));
    lit = mix(lit, ${ink("#4f8f9a")}, in_(abs(dot(n, normalize(vec3(0.0, 0.8, 0.6))) - 0.95) - 0.02));
    float red_ = in_(abs(abs(p.x - floor(p.x / 3.2 + 0.5) * 3.2) - 0.1) - 0.004) * step(0.5, n.z);
    dim = mix(dim, ${ink("#c8283c")}, red_ * 0.8);
    lit = mix(lit, ${ink("#e83a4c")}, red_ * 0.8);
  } else {
    on = in_(0.3 - dot(n, normalize(vec3(0.0, 0.7, -0.7))));
  }
  if (uCrash > 0.0) {
    lit = mix(lit, vec3(dot(lit, vec3(0.3, 0.5, 0.2))) * vec3(2.0, 0.28, 0.24), uCrash * 0.8);
    dim = mix(dim, vec3(dot(dim, vec3(0.3, 0.5, 0.2))) * vec3(2.4, 0.3, 0.26), uCrash * 0.8);
  }
`;

export function createClass(scene, shared, { at, reduced = false }) {
  const here = ([x, y, z]) => [at[0] + x, at[1] + y, at[2] + z];
  const uClock = { value: 0 };
  const uCrash = { value: 0 };
  const paint = new THREE.CanvasTexture(drawClass());
  paint.anisotropy = 8;
  paint.minFilter = THREE.LinearMipmapLinearFilter;
  const uniforms = { ...shared, uSheet: { value: paint }, uClock, uCrash };
  const room = new THREE.Mesh(standIn(FACES), roomPaint({ name: "class_inside", kinds: KINDS, paint: PAINT, uniforms, glsl: GLSL(at), head: HEAD, lamps: [] }));
  room.material.side = THREE.DoubleSide;
  // Light in from the glass, and up from where the teacher stands.
  const sheets = [-1, 1].flatMap((s) => [-11.2, -7.8, -4.4, -1].map((z, i) => ({ pts: [[s * (HALL.x - 0.1), GLASS.high, z - 1.3], [s * (HALL.x - 0.1), GLASS.high, z + 1.3], [s * (HALL.x - 5.2), 0.05, z + 1.9], [s * (HALL.x - 5.2), 0.05, z - 0.7]].map(here), hex: "#5fe8d8", most: 0.05, shape: "sheet", seed: i })));
  const glow = roomGlow([...sheets, { pts: [[-4.4, 0.03, -9.2], [4.4, 0.03, -9.2], [4.4, 0.03, -14.6], [-4.4, 0.03, -14.6]].map(here), hex: "#8ff8ff", most: 0.22, shape: "pool", seed: 4 }], uniforms, "class_glow");
  const off = housed(scene, [room, glow]);
  const teacher = createTeacher(scene, uniforms, { at });
  const folk = createClassmates(scene, uniforms, { at });
  const katsuo = createFigure(scene, { ...shared, uCrash }, katsuoOf({ at: here([-3, 4, -12]), hex: "#8ff8ff" }), { at: here([KATSUOS[0], 0, KATSUOS[1]]), faces: Math.PI, reduced });
  const making = classRoom(at);
  let made = false;
  let before = null;
  let up = false; // he has got up
  return {
    meshes: [room, glow, ...teacher.meshes, ...folk.meshes, ...katsuo.meshes],
    make() {
      if (made) return [teacher, folk, katsuo].every((p) => p.make());
      const step = making.next();
      if (step.done) arrived(step.value, room);
      made = Boolean(step.done);
      return false;
    },
    enter() {
      up = false;
      before = null;
      uCrash.value = 0;
    },
    /** How far it has all gone wrong, 0 to 1. */
    get wrong() {
      return uCrash.value;
    },
    has: (id) => id !== "katsuo" || !up,
    update(is, { wants = null } = {}) {
      for (const mesh of [room, glow]) mesh.visible = is && made;
      if (wants === "fight") up = true;
      // (Up, and then thrown back into it.)
      katsuo.update(is && (!up || wants !== "fight"));
      folk.update(is);
      const now = shared.uTime.value;
      const dt = before === null || !is ? 0 : Math.min(Math.max(now - before, 0), 0.1);
      before = is ? now : null;
      const { x, z } = shared.uCam.value;
      teacher.update(is, dt, [x - at[0], z - at[2]]);
      if (!is || !made) return;
      if (!reduced) uClock.value = now % 3600;
      uCrash.value += ((wants === "crash" ? 1 : 0) - uCrash.value) * (1 - Math.exp(-dt * 5));
    },
    dispose() {
      for (const p of [teacher, folk, katsuo]) p.dispose();
      off();
      paint.dispose();
    },
  };
}
