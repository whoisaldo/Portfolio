// src/world/inside/flat.js: David's flat, in Megabuilding H4: where he lives
// with Gloria, and then by himself. flat-room.js is what is in it, gloria.js is
// her, flat-paint.js its pictures; kit.js the paint and the light.
//
// Violet, as it is in the show at night: one tired panel in the ceiling, pink
// off the board over the sofa, amber where the washing machines are.
import * as THREE from "three";
import { FACES, arrived, standIn } from "../stand-in.js";
import { createFigure } from "./figure.js";
import { drawFlat } from "./flat-paint.js";
import { K, KINDS, flatRoom } from "./flat-room.js";
import { gloriaOf } from "./gloria.js";
import { housed, ink, roomGlow, roomPaint, shadeOf } from "./kit.js";

const PAINT = {
  WALL: ["#74549c", "#33235c"], FLOOR: ["#5a4478", "#251c42"], CEILING: ["#43336a", "#221a42"], TRIM: ["#8a6aa8", "#3a2a5e"], DARK: ["#352b52", "#150f28"], METAL: ["#b4aed2", "#514a7e"], WOOD: ["#a8683e", "#4a263c"],
  PIC: ["#ffffff", "#ffffff"], GLOW: ["#ffffff", "#ffffff"], VIEW: ["#ffffff", "#ffffff"], BLIND: ["#c8bce0", "#5a4c86"], SOFA: ["#5e2242", "#260e2c"], PILLOW: ["#ffffff", "#ffffff"], TILES: ["#5fb8b8", "#2a4a78"],
  WASHER: ["#f0a636", "#8a4a2c"], DRUM: ["#ffd27a", "#ffd27a"], JACKET: ["#f2da2c", "#94653a"], CLOTH: ["#6a4a3c", "#2c1c2c"], BLUE: ["#4f78c8", "#25286a"], WHITE: ["#e6e0f0", "#7e74a8"], RED: ["#d8323c", "#5e1236"], BAG: ["#e0582c", "#64203a"], BED: ["#c4b8dc", "#5a4c86"], CABLE: ["#18122a", "#0c0818"], LEAF: ["#58b84a", "#1f5048"], PAPER: ["#f6e8ff", "#f6e8ff"], RUG: ["#8a3a5c", "#3a1a3c"],
};
// What stands on the floor: [x0, x1, z0, z1].
const STANDS = [[-4, -3.02, -2.06, 0.82], [-2.35, -1.55, -1.35, 0.15], [3.38, 4, -3.2, -0.48], [2.72, 4, 0.4, 3.2], [-4, -3.24, 2.02, 3.2], [-0.6, 0.6, -3.2, -2.78], [-3.2, -2.72, 1.5, 1.9]];
const GLSL = (at) => /* glsl */ `
  if (k == ${K.WALL}) {
    // Paper, striped once, coming off at the top; a stain; the panel's reach.
    bare = true;
    float s = step(0.5, fract(p.x / 0.22));
    lit *= 1.0 - 0.07 * s;
    dim *= 1.0 - 0.07 * s;
    float d = distance(vWorld, ${`vec3(${(at[0] + 0.3).toFixed(2)}, 2.6, ${(at[2] + 0.25).toFixed(2)})`});
    on *= in_(d - 4.4 - 0.4 * noise(p * 2.2));
    float run = step(0.62, noise(vec2(p.x * 2.4, p.y * 0.35))) * step(0.5, noise(vec2(p.x * 9.0, 2.0)));
    lit *= 1.0 - 0.12 * run;
    dim *= 1.0 - 0.14 * run;
  } else if (k == ${K.FLOOR}) {
    // Boards, worn pale from the door to the sofa.
    bare = true;
    float row = floor(p.y / 0.19);
    float ends = seam(p.x + hash12(vec2(row, 3.0)) * 1.6, 1.6, 0.005);
    float gap = max(seam(p.y, 0.19, 0.005), ends) * far_(px, 0.19);
    float tone = 0.12 * hash12(vec2(row, floor((p.x + hash12(vec2(row, 3.0)) * 1.6) / 1.6)));
    float round_ = length((p - vec2(0.3, 0.25)) * vec2(0.9, 1.0)) + 0.24 * noise(p * 3.0);
    vec3 hi = mix(${ink("#6d5290")}, ${ink("#9a7cc0")}, in_(round_ - 1.5));
    lit = mix(${ink("#33265a")}, hi, in_(round_ - 3.1)) * (1.0 - tone);
    lit = mix(lit, lit * 0.5, gap);
    float worn = in_(abs(p.x + 0.6 + 0.5 * p.y - 0.4 * noise(p * 1.7)) - 0.42) * step(0.45, noise(p * 7.0));
    lit = mix(lit, lit * 1.22, worn * 0.7);
    lit = mix(lit, ${ink("#1c1438")}, 0.8 * ${shadeOf(STANDS, [0.3, 0.25])});
    own = true;
  } else if (k == ${K.CEILING}) {
    bare = true;
    float s = max(seam(p.x, 0.9, 0.008), seam(p.y, 0.9, 0.008));
    dim = mix(dim, dim * 0.6, s);
    on = 0.0;
    caught = 0.45;
  } else if (k == ${K.PIC}) {
    own = true;
    lit = pic(p) * mix(${ink("#6a5a9a")}, ${ink("#f0e2ff")}, on);
  } else if (k == ${K.GLOW}) {
    // What is lit from behind: a slow line down it, a flicker in the pink one.
    own = true;
    glow = 0.85;
    lit = pic(p);
    lit *= 1.04 + 0.35 * in_(abs(fract(p.y * 2.2 + uClock * 0.09) - 0.5) - 0.012);
    float bad = step(p.x, 0.274) * step(0.33, p.y) * step(0.95, fract(sin(floor(uClock * 7.0)) * 91.7));
    lit *= mix(1.0, 0.4, bad);
  } else if (k == ${K.VIEW}) {
    own = true;
    glow = 0.7;
    lit = pic(p);
    // Somebody's lights go by, out there.
    for (int i = 0; i < 3; i++) {
      float t = fract(uClock * (0.011 + 0.006 * float(i)) + float(i) * 0.37);
      vec2 c = vec2(i == 1 ? 1.0 - t : t, 0.72 + 0.07 * float(i) + 0.012 * sin(t * 9.0));
      lit = mix(lit, i == 1 ? ${ink("#ff5a4a")} : ${ink("#ffe6a0")}, in_(length((p - c) * vec2(1.0, 0.9)) - 0.0022));
    }
  } else if (k == ${K.PILLOW}) {
    lit = mix(${ink("#d8c8e8")}, ${ink("#7a4a80")}, step(0.5, fract(p.x * 9.0)));
    dim = lit * vec3(0.44, 0.38, 0.56);
  } else if (k == ${K.SOFA}) {
    // Old leather: a hard light along what is worn, cracks.
    float crack = step(0.79, noise(p * vec2(7.0, 17.0)));
    lit = mix(lit, ${ink("#c86a86")}, crack * 0.7);
    float worn = in_(0.71 - noise(p * 3.1)) ;
    dim = mix(dim, ${ink("#3c183c")}, worn * 0.6);
    caught = 0.8;
  } else if (k == ${K.TILES}) {
    float g = max(seam(p.x, 0.15, 0.005), seam(p.y, 0.15, 0.005)) * far_(px, 0.15);
    lit = mix(lit, lit * 0.6, g);
    dim = mix(dim, dim * 0.6, g);
  } else if (k == ${K.WASHER}) {
    // Enamel, chipped: rust at the foot of it, a row of keys.
    float chip = step(0.73, noise(p * 9.0)) * step(p.y - floor(p.y / 0.88) * 0.88, 0.24);
    lit = mix(lit, ${ink("#a04a2a")}, chip);
    dim = mix(dim, ${ink("#4c2028")}, chip);
  } else if (k == ${K.DRUM}) {
    // The round glass: water going over and over, somebody's shirt in it.
    own = true;
    glow = 0.7;
    bool top = p.y > 4.0;
    vec2 q = vec2(p.x, p.y - (top ? 9.0 : 0.0));
    float r = length(q);
    float a = atan(q.y, q.x) + (top ? 0.0 : uClock * 1.6);
    float level = q.y + 0.18 + 0.05 * sin(q.x * 7.0 + uClock * 2.0);
    lit = mix(${ink("#ffcf6a")}, ${ink("#c06a24")}, step(0.62, r));
    if (!top) {
      lit = mix(lit, ${ink("#7ab8e0")}, in_(level));
      vec2 s = r * vec2(cos(a), sin(a));
      lit = mix(lit, ${ink("#b02a3c")}, in_(length((s - vec2(0.24, -0.28)) * vec2(1.0, 1.7)) - 0.3 - 0.06 * sin(a * 5.0)));
      lit = mix(lit, ${ink("#f0ead8")}, in_(length((s - vec2(-0.3, -0.2)) * vec2(1.6, 1.0)) - 0.25 - 0.05 * sin(a * 7.0)));
    } else lit = mix(${ink("#7a4a2a")}, ${ink("#3a1f22")}, step(0.55, r));
    lit = mix(lit, ${ink("#fff4d0")}, in_(abs(q.x + q.y * 0.6 + 0.62) - 0.05) * step(r, 0.82) * 0.5);
    lit = mix(lit, ${ink("#2a1420")}, in_(abs(r - 0.96) - 0.05));
  } else if (k == ${K.JACKET}) {
    if (uGone > 0.5) discard;
    // Pale bands round the body and the sleeves; the zip; the blue of the collar.
    float band = min(abs(p.y + 0.6) - 0.045, abs(p.x) > 0.27 ? abs(p.y + 0.5 + abs(p.x) * 0.2) - 0.04 : 1.0);
    lit = mix(lit, ${ink("#f2f0da")}, in_(band));
    dim = mix(dim, ${ink("#8f86a8")}, in_(band));
    float zip = max(abs(p.x) - 0.007, -p.y - 0.78);
    lit = mix(lit, ${ink("#6a4a2a")}, in_(zip));
    dim = mix(dim, ${ink("#3a2232")}, in_(zip));
    float neck = max(abs(p.x) - 0.085, -p.y - 0.1);
    lit = mix(lit, ${ink("#5fdcff")}, in_(neck));
    dim = mix(dim, ${ink("#2f8ad0")}, in_(neck));
  } else if (k == ${K.BED}) {
    lit *= 1.0 - 0.09 * step(0.55, noise(p * 4.0));
  } else if (k == ${K.PAPER}) {
    own = true;
    glow = 1.0;
    lit *= 1.0 - 0.25 * step(0.955, fract(sin(floor(uClock * 6.0)) * 137.3));
  } else if (k == ${K.RUG}) {
    float b = min(abs(abs(p.x + 2.0) - 0.8), abs(abs(p.y + 0.6) - 1.05));
    lit = mix(lit, ${ink("#e0a05a")}, in_(b - 0.025));
    dim = mix(dim, ${ink("#7a4a4c")}, in_(b - 0.025));
    lit *= 1.0 - 0.1 * step(0.5, noise(p * 14.0));
  } else if (k == ${K.CABLE}) bare = true;
`;

export function createFlat(scene, shared, { at, reduced = false }) {
  const here = ([x, y, z]) => [at[0] + x, at[1] + y, at[2] + z];
  const clock = { value: 0 };
  const gone = { value: 0 };
  const paint = new THREE.CanvasTexture(drawFlat());
  paint.anisotropy = 8;
  paint.minFilter = THREE.LinearMipmapLinearFilter;
  const uniforms = { ...shared, uSheet: { value: paint }, uClock: clock, uGone: gone };
  const room = new THREE.Mesh(standIn(FACES), roomPaint({
    name: "flat",
    kinds: KINDS,
    paint: PAINT,
    uniforms,
    glsl: GLSL(at),
    head: "uniform float uGone;",
    lamps: [{ at: here([0.3, 2.5, 0.25]), reach: 8 }],
    neons: [
      { at: here([-3.3, 1.85, -1.1]), reach: 3.4, hex: "#ff5ab8", most: 0.5 },
      { at: here([-2.7, 1.1, 2.5]), reach: 2.7, hex: "#ffb03a", most: 0.62 },
      { at: here([3.1, 1.45, -2.0]), reach: 2.4, hex: "#48e8dc", most: 0.42 },
    ],
  }));
  room.material.side = THREE.DoubleSide;
  const flat = (x0, x1, z0, z1, y, hex, most, seed) => ({ pts: [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]].map(here), hex, most, seed });
  const glow = roomGlow([
    flat(-3.1, -1.2, -2.3, 0.7, 0.02, "#ff4fb0", 0.34, 2),
    flat(-3.3, -1.5, 1.4, 3.2, 0.021, "#ffa22e", 0.42, 5),
    flat(2.1, 3.5, -3.0, -0.9, 0.02, "#3fe0d4", 0.26, 9),
    // The city's own light, in at the window, in bars.
    ...[0, 1, 2].map((i) => ({ pts: [[-2.7 + i * 1.3, 0.022, -2.6], [-1.7 + i * 1.3, 0.022, -2.6], [-1.2 + i * 1.3, 0.022, -1.2], [-2.2 + i * 1.3, 0.022, -1.2]].map(here), hex: "#8a7aff", most: 0.16, seed: 3 + i })),
  ], uniforms, "flat_glow");
  const off = housed(scene, [room, glow]);
  const gloria = createFigure(scene, shared, gloriaOf({ at: here([-3.8, 1.9, -1.4]), hex: "#ff6ac0" }), { at: here([-3.42, 0, -0.62]), faces: Math.PI / 2, reduced });
  const making = flatRoom(at);
  let made = false;
  return {
    meshes: [room, glow, ...gloria.meshes],
    make() {
      if (made) return gloria.make();
      const step = making.next();
      if (step.done) arrived(step.value, room);
      made = Boolean(step.done);
      return false;
    },
    /** `story`: how far David has got (roam/story.js). */
    update(is, { story: { on = false, chapter = 0, step = 0, done = [] } = {} } = {}) {
      room.visible = glow.visible = is && made;
      if (!reduced) clock.value = shared.uTime.value % 3600;
      // She is there until the day she comes to fetch him from school; and his
      // jacket until he has it on.
      const home = on ? chapter === 0 && step < 15 : !done.includes("down");
      gloria.update(is && home);
      gone.value = (on ? chapter === 0 && step < 6 : !done.includes("down")) ? 0 : 1;
    },
    dispose() {
      gloria.dispose();
      off();
      paint.dispose();
    },
  };
}
