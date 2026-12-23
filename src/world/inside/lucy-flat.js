// src/world/inside/lucy-flat.js: Lucy's flat, where she takes David Martinez in
// "Like a Boy" and shows him the Moon. lucy-flat-room.js is the room and what is
// in it, lucy-flat-paint.js what hangs there, lucy.js is her.
//
// Violet, all of it, and dark; the light comes down through the slats of the
// roof in long leaning sheets, white with a colour at each edge, and smoke
// hangs in them. The window puts in what the city has.
import * as THREE from "three";
import { crewAt, createSome } from "../crew.js";
import { FACES, arrived, standIn } from "../stand-in.js";
import { createFigure } from "./figure.js";
import { housed, ink, roomGlow, roomPaint, shadeOf } from "./kit.js";
import { lucyOf } from "./lucy.js";
import { BED, CHAIR, DESK, KITCHEN, LEDGE, LUCY_THERE, MAINE_THERE, ROOM, SLATS, TABLE } from "./lucy-flat-places.js";
import { CUTS, drawLucyFlat } from "./lucy-flat-paint.js";
import { isThere } from "./plans.js";
import { K, KINDS, lucyFlatRoom } from "./lucy-flat-room.js";

const PAINT = {
  WALL: ["#5f40a8", "#241552"], FLOOR: ["#4a2f8c", "#170d38"], ROOF: ["#3c2878", "#160c34"], SLAT: ["#f4e8ff", "#f4e8ff"], VIEW: ["#ffffff", "#ffffff"], FRAME: ["#3a2a70", "#120a2c"], DARK: ["#34246a", "#110928"], METAL: ["#7a68b8", "#2a1c58"],
  SHEET: ["#e4d8ff", "#7a62c0"], PILLOW: ["#f0e6ff", "#8a70cc"], LEATHER: ["#3e2c74", "#140b30"], PIC: ["#ffffff", "#ffffff"], SCREEN: ["#ffffff", "#ffffff"], GLOBE: ["#ffffff", "#ffffff"], TUBE: ["#ff9ae0", "#ff9ae0"], WREATH: ["#e8e0ff", "#6a58a8"],
  CLOTH: ["#8a4ab8", "#3a1a66"], RUG: ["#6a2f8c", "#2c1048"], STEEL: ["#b8a8e8", "#4a3a88"], CAN: ["#ff6ab0", "#6a2060"], WIRE: ["#241650", "#0c0620"], LEAF: ["#4fa890", "#1c3f58"],
};
const cutOf = (name) => { const [x, y, w, h] = CUTS[name]; return `vec4(${[x / 1024, 1 - (y + h) / 1024, w / 1024, h / 1024].map((v) => v.toFixed(5)).join(", ")})`; };
const f = (v) => v.toFixed(3);
const FALL = -0.72; // how far the light leans to the left for each metre down
const STANDS = [[BED.x, BED.x + BED.wide, BED.z0, BED.z1], [CHAIR[0] - 0.3, CHAIR[0] + 0.3, CHAIR[1] - 0.95, CHAIR[1] + 0.5], [TABLE[0] - 0.42, TABLE[0] + 0.42, TABLE[1] - 0.3, TABLE[1] + 0.3], [DESK.x0, DESK.x1, 2.4, 3.2], [KITCHEN.x, 4.2, -3.2, 0.05], [1.35, 1.95, 2.62, 3.2]];
const GLSL = (at) => /* glsl */ `
  vec3 o_ = vWorld - vec3(${at.map(f).join(", ")});
  // Where the light from the slats falls: carried back up along its lean.
  float back_ = o_.x - ${f(FALL)} * (${f(ROOM.tall)} - o_.y);
  float in_well = in_(max(abs(o_.z) - 1.62, max(${f(SLATS[0] - 0.3)} - back_, back_ - ${f(SLATS.at(-1) + 0.3)})) + 0.05 * (noise(o_.xz * 4.0) - 0.5));
  float slat_ = in_(abs(fract((back_ - ${f(SLATS[0])}) / 0.6 + 0.62) - 0.5) - 0.24 - 0.03 * (noise(o_.zx * 5.0) - 0.5));
  float falls_ = in_well * slat_ * step(0.05, dot(n, normalize(vec3(${f(-FALL)}, 1.0, 0.0)))) * step(o_.y, ${f(ROOM.tall - 0.1)});
  on = falls_;
  if (k == ${K.VIEW}) {
    own = true;
    glow = 0.75;
    const vec4 cut = ${cutOf("city")};
    // (It is a long way off: it moves as one moves.)
    vec3 v = normalize(vWorld - uCam);
    vec2 u = clamp(vec2(0.5 + 0.34 * (p.x - 0.5) + 0.3 * v.x / max(-v.z, 0.2), 0.06 + 0.74 * p.y + 0.16 * v.y / max(-v.z, 0.2)), 0.004, 0.996);
    lit = pic(cut.xy + u * cut.zw);
    float drop = step(0.94, noise(vec2(p.x * 90.0, p.y * 14.0 + uClock * 0.6)));
    lit = mix(lit, ${ink("#a890ff")}, drop * 0.35);
    lit = mix(lit, ${ink("#c8b0ff")}, in_(abs(fract(p.x * 2.2 + p.y * 0.5) - 0.5) - 0.05) * 0.1);
  } else if (k == ${K.SLAT}) {
    own = true;
    glow = 1.0;
    lit = mix(${ink("#cbb0ff")}, ${ink("#ffffff")}, in_(abs(fract((p.x - ${f(SLATS[0])}) / 0.6 + 0.4) - 0.5) - 0.3));
  } else if (k == ${K.WALL}) {
    bare = true;
    // Concrete that somebody painted, once: scratched downward, damp from above.
    float s = noise(vec2(p.x * 9.0, p.y * 1.1)) * 0.6 + noise(p * vec2(26.0, 3.0)) * 0.4;
    lit = mix(lit, ${ink("#8f6ae0")}, step(0.62, s) * 0.5);
    dim = mix(dim, ${ink("#341f70")}, step(0.56, s) * 0.7);
    dim = mix(dim, ${ink("#1a0e40")}, step(s, 0.34) * 0.8);
    dim = mix(dim, dim * 0.5, max(seam(p.x, 1.4, 0.007), seam(p.y + 0.1, 1.1, 0.007)));
    // The window's own light on the walls beside it.
    float w_ = in_(abs(o_.x) - 3.9) < 0.5 ? in_(o_.z + 1.0 + 0.5 * noise(o_.zy * 2.0)) * in_(abs(o_.y - 1.75) - 1.15 - 0.2 * noise(o_.zy * 3.0)) : 0.0;
    dim = mix(dim, ${ink("#7a3fae")}, w_ * 0.75);
  } else if (k == ${K.FLOOR}) {
    bare = true;
    float board = floor(p.y / 0.19);
    float s = noise(vec2(p.x * 1.6 + board * 7.0, p.y * 14.0));
    lit = mix(${ink("#a184ea")}, ${ink("#c9b0ff")}, step(0.5, s));
    dim = mix(dim, ${ink("#26164f")}, step(0.52, s));
    float ends = seam(p.x + 1.37 * fract(board * 0.37), 1.9, 0.004);
    float g_ = max(seam(p.y, 0.19, 0.005) * far_(px, 0.19), ends);
    dim = mix(dim, ${ink("#0c0620")}, g_);
    lit = mix(lit, ${ink("#6a4ac0")}, g_);
    // Worn to a shine: the window again, broken up.
    vec3 r = reflect(normalize(vWorld - uCam), vec3(0.0, 1.0, 0.0));
    float t = (${f(-ROOM.z)} - o_.z) / min(r.z, -0.001);
    vec3 h_ = vec3(o_.x, 0.0, o_.z) + r * t;
    float is = r.z < 0.0 ? in_(max(abs(h_.x - ${f((LEDGE.x0 + LEDGE.x1) / 2)}) - ${f((LEDGE.x1 - LEDGE.x0) / 2)}, abs(h_.y - 1.75) - 1.2)) : 0.0;
    dim = mix(dim, mix(${ink("#5a2f9c")}, ${ink("#b0409c")}, step(0.62, noise(h_.xy * vec2(3.0, 1.1)))), is * step(0.4, noise(p * vec2(2.0, 9.0))) * 0.8);
    float sh = ${shadeOf(STANDS, [1.6, 0])};
    dim = mix(dim, ${ink("#0a051c")}, sh * 0.85);
    on *= 1.0 - sh;
  } else if (k == ${K.ROOF}) {
    bare = true;
    dim = mix(dim, ${ink("#241552")}, step(0.55, noise(p * vec2(0.8, 2.0))));
    dim = mix(dim, ${ink("#6a48c0")}, in_(max(abs(o_.x + 0.1), abs(o_.z)) - 2.45 - 0.2 * noise(p * 3.0)) * step(o_.y, ${f(ROOM.tall + 0.02)}) * 0.6);
    if (o_.y > ${f(ROOM.tall + 0.01)}) dim = ${ink("#a888f0")};
  } else if (k == ${K.PIC}) {
    own = true;
    lit = pic(p) * mix(vec3(0.42, 0.36, 0.66), vec3(1.0, 0.96, 1.0), max(on, 0.42));
  } else if (k == ${K.SCREEN}) {
    own = true;
    glow = 0.85;
    lit = pic(p) * (0.9 + 0.1 * step(0.5, fract(p.y * 420.0)));
    lit *= 1.0 + 0.25 * in_(abs(fract(uClock * 0.19) - fract(p.y * 5.0)) - 0.04);
  } else if (k == ${K.GLOBE}) {
    own = true;
    glow = 0.95;
    float sea = noise(p * vec2(6.0, 5.0) + 3.0) * 0.7 + noise(p * vec2(19.0, 14.0)) * 0.3;
    lit = mix(${ink("#fff4e4")}, ${ink("#cdbce6")}, step(0.54, sea));
    lit = mix(lit, ${ink("#a894d4")}, in_(0.42 - dot(n, normalize(uCam - vWorld))));
  } else if (k == ${K.TUBE}) {
    own = true;
    glow = 1.0;
  } else if (k == ${K.SHEET} || k == ${K.PILLOW} || k == ${K.CLOTH}) {
    float s = noise(p * vec2(3.0, 7.0) + 5.0);
    dim = mix(dim, dim * 0.62, step(s, 0.4));
    lit = mix(lit, lit * 0.8, step(s, 0.36));
    on = max(on, step(0.72, n.y + 0.35 * (s - 0.5)) * 0.35);
  } else if (k == ${K.RUG}) {
    bare = true;
    vec2 q = abs(vec2(o_.x - ${f(TABLE[0])}, o_.z - ${f(TABLE[1])}));
    float ring_ = min(abs(length(q / vec2(1.0, 0.8)) - 0.62), abs(length(q / vec2(1.0, 0.8)) - 0.9));
    lit = mix(${ink("#c05ae0")}, ${ink("#f0c0ff")}, in_(ring_ - 0.035));
    dim = mix(dim, ${ink("#7a3a9c")}, in_(ring_ - 0.035));
    dim = mix(dim, ${ink("#1a0830")}, ${shadeOf([[TABLE[0] - 0.42, TABLE[0] + 0.42, TABLE[1] - 0.3, TABLE[1] + 0.3]], [1.6, 0])} * 0.8);
  } else if (k == ${K.CAN} || k == ${K.STEEL} || k == ${K.WREATH}) {
    dim = mix(dim, lit, in_(abs(fract(p.x + 0.1) - 0.5) - 0.08) * 0.8);
  }
`;

export function createLucyFlat(scene, shared, { at, reduced = false }) {
  const here = ([x, y, z]) => [at[0] + x, at[1] + y, at[2] + z];
  const uClock = { value: 0 };
  const paint = new THREE.CanvasTexture(drawLucyFlat());
  paint.anisotropy = 8;
  paint.minFilter = THREE.LinearMipmapLinearFilter;
  const uniforms = { ...shared, uSheet: { value: paint }, uClock };
  const room = new THREE.Mesh(standIn(FACES), roomPaint({
    name: "lucy_flat_inside",
    kinds: KINDS,
    paint: PAINT,
    uniforms,
    glsl: GLSL(at),
    lamps: [],
    neons: [
      { at: here([-0.8, 1.8, -2.9]), reach: 4.2, hex: "#8f5cf0", most: 0.5 },
      { at: here([-2.0, 1.5, 2.5]), reach: 2.6, hex: "#5f9cff", most: 0.3 },
      { at: here([-2.55, 2.1, -0.35]), reach: 2.6, hex: "#ffd8f4", most: 0.28 },
      { at: here([-3.9, 1.2, 2.9]), reach: 2.2, hex: "#ff6ac8", most: 0.55 },
    ],
  }));
  room.material.side = THREE.DoubleSide;
  // The sheets of light, each leaning the same way, and the smoke in them.
  const H = ROOM.tall;
  const sheets = SLATS.map((x, i) => {
    const [a, b] = [x - 0.24, x + 0.02];
    const low = 0.02;
    const run = (H - low) * FALL;
    const z = -1.45 + ((i * 1.27) % 2.7);
    return { pts: [[a, H, z], [b, H, z], [b + run, low, z], [a + run, low, z]].map(here), hex: i % 3 === 1 ? "#ffd0ff" : "#d8c4ff", most: 0.13, shape: "sheet", seed: i };
  });
  const wide = SLATS.map((x, i) => {
    const run = (H - 0.02) * FALL;
    return { pts: [[x - 0.2, H, -1.6], [x - 0.2, H, 1.6], [x - 0.2 + run, 0.02, 1.6], [x - 0.2 + run, 0.02, -1.6]].map(here), hex: i % 2 ? "#a884ff" : "#c8a8ff", most: 0.022, shape: "sheet", seed: i };
  });
  const [tx, tz] = TABLE;
  const smoke = { pts: [[tx - 0.36, 0.4, tz + 0.12], [tx - 0.12, 0.4, tz + 0.12], [tx - 0.12, 1.7, tz + 0.12], [tx - 0.36, 1.7, tz + 0.12]].map(here), hex: "#e4d4ff", most: 0.4, shape: "smoke", seed: 3 };
  const glow = roomGlow([...sheets, ...wide, smoke], uniforms, "lucy_flat_glow");
  const off = housed(scene, [room, glow]);
  const lucy = createFigure(scene, shared, lucyOf({ at: here([-1.6, 2.0, -3.1]), hex: "#b06aff" }, { key: [0.72, 0.64, 0.26] }), { at: here(LUCY_THERE.at), faces: LUCY_THERE.faces, reduced });
  // Maine, over whoever wakes up in her bed.
  const over = (clock) => {
    const { turns, shut } = crewAt(clock);
    return { turns: { ...turns, maine_head: [0.36, 0.04 * Math.sin(clock * 0.8), 0] }, shut };
  };
  const maine = createSome(scene, shared, { name: "lucy_maine", who: ["maine"], spot: { at: here(MAINE_THERE.at), faces: MAINE_THERE.faces }, stands: { maine: [0, 0, 0] }, poseOf: over, thumb: false, reduced, key: [-0.5, 0.6, -0.62], room: [0.72, 0.6, 0.96, 0.7], neon: "#b06aff", sign: here([1.6, 2.2, 0.8]) });
  maine.group.visible = false;
  const making = lucyFlatRoom(at);
  let made = false;
  return {
    meshes: [room, glow, maine.group, ...lucy.meshes],
    make() {
      if (made) return lucy.make();
      const step = making.next();
      if (step.done) arrived(step.value, room);
      made = Boolean(step.done);
      return false;
    },
    update(is, { story = {}, wants = null } = {}) {
      for (const mesh of [room, glow]) mesh.visible = is && made;
      // (She is not here once Arasaka has her.)
      lucy.update(is && wants !== "maine" && isThere("lucy", "lucy", story));
      maine.update(is && wants === "maine");
      if (is && made && !reduced) uClock.value = shared.uTime.value % 3600;
    },
    dispose() {
      lucy.dispose();
      maine.dispose();
      off();
      paint.dispose();
    },
  };
}
