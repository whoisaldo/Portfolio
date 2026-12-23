// src/world/inside/ncart.js: inside the NCART, Night City's trains, at night:
// where David Martinez sees Lucy lift a chip off a man in a suit, and she sees
// that he saw. ncart-room.js is the carriage, ncart-riders.js who is asleep in
// it, lucy.js is her, ncart-paint.js what is stuck to its walls.
//
// Blue, under two rows of tubes, with the city going by in the windows and
// over everybody's shoulders. Slowed (Shift), all of that nearly stops.
import * as THREE from "three";
import { FACES, arrived, standIn } from "../stand-in.js";
import { createFigure } from "./figure.js";
import { housed, ink, roomGlow, roomPaint, shadeOf } from "./kit.js";
import { lucyOf } from "./lucy.js";
import { CUTS, drawNcart } from "./ncart-paint.js";
import { LUCY_AT, RIDERS, minds, wakes } from "./ncart-places.js";
import { isThere } from "./plans.js";
import { createRiders } from "./ncart-riders.js";
import { K, KINDS, ncartRoom } from "./ncart-room.js";

const PAINT = {
  WALL: ["#5c6aa8", "#262c5e"], FLOOR: ["#3c4270", "#1b1d40"], CEILING: ["#7480b8", "#2c3268"], TRIM: ["#7f8cc0", "#343a72"], DARK: ["#2c3056", "#111228"], METAL: ["#b8c2e4", "#4c5490"], ORANGE: ["#e8962a", "#7a4038"], SEAT: ["#2f6fb8", "#1a2c6a"],
  VIEW: ["#ffffff", "#ffffff"], PIC: ["#ffffff", "#ffffff"], GLOW: ["#ffffff", "#ffffff"], TUBE: ["#e8f0ff", "#e8f0ff"], TAG: ["#ffffff", "#ffffff"], STRAP: ["#e8b84a", "#7a5438"], RUBBER: ["#1a1c38", "#0a0a1a"], LITTER: ["#c8cce0", "#5c628e"],
};
const cutOf = (name) => { const [x, y, w, h] = CUTS[name]; return `vec4(${[x / 1024, 1 - (y + h) / 1024, w / 1024, h / 1024].map((v) => v.toFixed(5)).join(", ")})`; };
// What stands on its floor.
const STANDS = [-1, 1].flatMap((s) => [[-6.95, -5.15], [-3.3, -0.85], [0.85, 3.3], [5.15, 6.95]].map(([a, b]) => [s < 0 ? -1.6 : 1.12, s < 0 ? -1.12 : 1.6, a, b]));
const GLSL = /* glsl */ `
  // The light of what goes by, in bars along the carriage.
  float sweep_ = in_(abs(fract(vWorld.z / 7.5 - uSweep) - 0.5) - 0.07) * step(-0.3, n.y);
  if (k == ${K.VIEW}) {
    // Out of the window: the far city, slowly; the near one, fast, black where
    // there is nothing of it; and the line's own pillars, a blur.
    own = true;
    glow = 0.75;
    vec2 u = vec2(p.x / 9.0, p.y);
    const vec4 far__a = ${cutOf("city")};
    const vec4 near_a = ${cutOf("near")};
    vec2 a = vec2(fract(u.x * 0.55 + uSweep * 0.045), clamp(u.y * 0.94 + 0.03, 0.01, 0.99));
    lit = pow(textureGrad(uSheet, far__a.xy + a * far__a.zw, dFdx(u) * 0.55 * far__a.zw, dFdy(u) * far__a.zw).rgb, vec3(2.2));
    vec2 b = vec2(fract(u.x * 0.8 + uSweep * 0.42), clamp(u.y * 0.94 + 0.03, 0.01, 0.99));
    vec3 c = pow(textureGrad(uSheet, near_a.xy + b * near_a.zw, dFdx(u) * 0.8 * near_a.zw, dFdy(u) * near_a.zw).rgb, vec3(2.2));
    lit = mix(lit, c, step(0.0008, dot(c, vec3(1.0))));
    float post = abs(fract(p.x / 7.5 + uSweep) - 0.5) - 0.035;
    lit = mix(lit, ${ink("#ff4f9e")}, in_(post - 0.02) * 0.35);
    lit = mix(lit, ${ink("#0a0a1e")}, in_(post));
    // The glass: rain drawn back along it, the tubes in it, a scratch.
    float drop = step(0.93, noise(vec2(p.x * 3.0 + uSweep * 3.0 + p.y * 2.0, p.y * 60.0)));
    lit = mix(lit, ${ink("#a8c4ff")}, drop * 0.3);
    lit = mix(lit, ${ink("#cfe0ff")}, in_(abs(p.y - 0.86) - 0.02) * 0.28);
    lit = mix(lit, ${ink("#8fa4e8")}, in_(abs(fract(p.x * 0.8 + p.y * 0.4) - 0.5) - 0.06) * 0.12);
  } else if (k == ${K.FLOOR}) {
    bare = true;
    own = true;
    float rib = seam(p.x, 0.12, 0.012) * far_(px, 0.12);
    float edge = in_(abs(abs(p.x) - 0.92) - 0.035);
    lit = mix(${ink("#2a2e5c")}, ${ink("#424a82")}, step(0.44, noise(p * 1.4)) * 0.5 + 0.5 * in_(abs(abs(p.x) - 0.62) - 0.24 - 0.05 * noise(p * 3.0)));
    lit = mix(lit, lit * 0.62, rib);
    lit = mix(lit, ${ink("#d8a22a")}, edge * step(0.3, noise(p * vec2(6.0, 2.0))));
    lit = mix(lit, ${ink("#16173a")}, 0.85 * ${shadeOf(STANDS, [0, 0])});
    float door = min(min(abs(p.y), abs(abs(p.y) - 4.2)) - 0.7, 0.0);
    lit = mix(lit, lit * 1.25, step(door, -0.02) * step(0.62, abs(p.x)));
    lit = mix(lit, max(lit, ${ink("#ff6ab0")} * 0.5), sweep_ * 0.5);
  } else if (k == ${K.CEILING}) {
    bare = true;
    on = 0.0;
    dim = mix(dim, dim * 0.66, max(seam(p.y, 1.2, 0.01), seam(p.x, 0.9, 0.008)));
    dim = mix(dim, ${ink("#6a78b8")}, in_(abs(abs(p.x) - 0.72) - 0.2 - 0.03 * noise(p * 4.0)) * 0.6);
  } else if (k == ${K.WALL}) {
    bare = true;
    float s = seam(p.x, 1.1, 0.006);
    lit = mix(lit, lit * 0.7, s);
    dim = mix(dim, dim * 0.7, s);
    // Scuffed to the knee; a stripe of the line's orange at the hip.
    float scuff = step(p.y, 0.42) * step(0.55, noise(p * vec2(3.0, 9.0)));
    dim *= 1.0 - 0.25 * scuff;
    float stripe = in_(abs(p.y - 0.82) - 0.035);
    dim = mix(dim, ${ink("#a8602e")}, stripe);
    lit = mix(lit, ${ink("#f0a030")}, stripe);
    on = max(on, step(0.3, n.y));
    float up = in_(1.35 + 0.1 * noise(p * 2.0) - p.y);
    dim = mix(dim, ${ink("#3a427e")}, up * 0.8);
  } else if (k == ${K.SEAT}) {
    float cloth = step(0.5, fract((p.x + p.y) * 9.0)) * step(0.5, fract((p.x - p.y) * 9.0)) * far_(px, 0.06);
    lit = mix(lit, ${ink("#58b0e8")}, cloth * 0.6);
    dim = mix(dim, ${ink("#2a4a90")}, cloth * 0.5);
    float torn_ = step(0.82, noise(p * vec2(4.0, 7.0) + 9.0));
    lit = mix(lit, ${ink("#24508c")}, torn_ * 0.85);
  } else if (k == ${K.PIC}) {
    own = true;
    lit = pic(p) * mix(${ink("#7480c0")}, ${ink("#e8eeff")}, max(on, 0.55));
  } else if (k == ${K.GLOW}) {
    own = true;
    glow = 0.85;
    lit = p.x > 1.5 || p.y < 0.0 ? ${ink("#ff4a3a")} : pic(p) * 1.05;
  } else if (k == ${K.TAG}) {
    vec3 t = pic(p);
    if (dot(t, vec3(1.0)) < 0.004) discard;
    own = true;
    lit = t * 0.85;
  } else if (k == ${K.TUBE}) {
    own = true;
    glow = 1.0;
    float bad = step(4.0, p.y) * step(p.x, 0.0) * step(0.86, fract(sin(floor(uClock * 11.0)) * 57.3));
    lit *= 1.0 - 0.65 * bad;
  } else if (k == ${K.ORANGE}) {
    float s = in_(abs(p.y - 0.45) - 0.1);
    lit = mix(lit, ${ink("#f4c04a")}, s);
    dim = mix(dim, ${ink("#96584a")}, s);
    dim *= 1.0 - 0.2 * step(0.6, noise(p * 4.0));
  } else if (k == ${K.RUBBER} || k == ${K.STRAP}) bare = true;
  if (!own) {
    lit = mix(lit, max(lit, ${ink("#ff9ac8")} * 0.8), sweep_ * 0.55);
    dim = mix(dim, max(dim, ${ink("#a04a88")} * 0.8), sweep_ * 0.6);
  }
  // Slowed: all of it goes over to the green of the implant.
  if (uSlow > 0.0) {
    lit = mix(lit, vec3(dot(lit, vec3(0.3, 0.6, 0.1))) * vec3(0.5, 1.15, 1.2), uSlow * 0.7);
    dim = mix(dim, vec3(dot(dim, vec3(0.3, 0.6, 0.1))) * vec3(0.5, 1.2, 1.25), uSlow * 0.7);
  }
`.replaceAll("far__a", "farAt").replaceAll("near_a", "nearAt");
const LASTS = 3; // seconds of Shift there are, and to have them again
const AGAIN = 5;

export function createNcart(scene, shared, { at, reduced = false }) {
  const here = ([x, y, z]) => [at[0] + x, at[1] + y, at[2] + z];
  const uClock = { value: 0 };
  const uSweep = { value: 0 };
  const uSlow = { value: 0 };
  const paint = new THREE.CanvasTexture(drawNcart());
  paint.anisotropy = 8;
  paint.minFilter = THREE.LinearMipmapLinearFilter;
  const uniforms = { ...shared, uSheet: { value: paint }, uClock, uSweep, uSlow };
  const room = new THREE.Mesh(standIn(FACES), roomPaint({
    name: "ncart_inside",
    kinds: KINDS,
    paint: PAINT,
    uniforms,
    glsl: GLSL,
    head: "uniform float uSweep; uniform float uSlow;",
    lamps: [-5, -2, 1, 4].map((z) => ({ at: here([0, 2.7, z]), reach: 4.4 })),
    neons: [{ at: here([1.2, 1.9, -5.6]), reach: 3, hex: "#7fa8ff", most: 0.35 }],
  }));
  room.material.side = THREE.DoubleSide;
  const glow = roomGlow([-4.2, 0, 4.2].map((z, i) => ({ pts: [[-0.8, 0.02, z + 1], [0.8, 0.02, z + 1], [0.8, 0.02, z - 1], [-0.8, 0.02, z - 1]].map(here), hex: "#8fa8ff", most: 0.16, seed: i + 2 })), uniforms, "ncart_glow");
  const riders = createRiders(scene, uniforms, { at });
  const off = housed(scene, [room, glow, ...riders.meshes]);
  const lucy = createFigure(scene, shared, lucyOf({ at: here([1.3, 1.9, -5.9]), hex: "#ff4fa8" }), { at: here(LUCY_AT.at), faces: LUCY_AT.faces, reduced });
  const making = ncartRoom(at);
  let made = false;
  let before = null;
  let theirs = 0; // the riders' own clock
  let run = 0; // and the line's
  let left = LASTS;
  let told = false;
  let spent = false;
  let lifting = false;
  let here_ = true; // Lucy is
  const alert = RIDERS.map(() => 0); // seconds one goes on watching
  const taken = new Set();
  return {
    meshes: [room, glow, ...riders.meshes, ...lucy.meshes],
    make() {
      if (made) return riders.make() && lucy.make();
      const step = making.next();
      if (step.done) arrived(step.value, room);
      made = Boolean(step.done);
      return false;
    },
    /** How far it is slowed, 0 to 1. */
    get slowed() {
      return uSlow.value;
    },
    /** Whether there is anything to do with a thing now. (Lucy has nothing
     *  more to say while there are chips to be had, or when she is not here.) */
    has: (id) => (id === "lucy" ? here_ && !lifting : !id.startsWith("chip") || (lifting && !taken.has(id))),
    /** A chip, taken; or not, if they are awake to it. */
    touch(id) {
      const i = RIDERS.findIndex((r) => r.id === id);
      if (i < 0) return null;
      if (minds(riders.mood[i].x)) {
        alert[i] = 2.2;
        // (What to do about it is said once.)
        const says = [["suit", ["Hands off.", "Do I know you?", "Back up, kid.", "I felt that."][i % 4]]];
        if (!told) says.push(["lucy", "Wait until they are under. Or make them slow."]);
        told = true;
        return { says };
      }
      taken.add(id);
      return null;
    },
    /** Come in again: everybody has theirs. */
    enter() {
      taken.clear();
      alert.fill(0);
      left = LASTS;
      spent = false;
    },
    update(is, { story = {}, wants = null, slow = false } = {}) {
      for (const mesh of [room, glow, ...riders.meshes]) mesh.visible = is && made;
      here_ = isThere("ncart", "lucy", story);
      lifting = wants === "chips";
      lucy.update(is && here_);
      if (!is || !made) return;
      const now = shared.uTime.value;
      const dt = before === null ? 0 : Math.min(Math.max(now - before, 0), 0.1);
      before = now;
      // (Used up, it wants to be let go of before there is more.)
      if (!slow) spent = false;
      const held = slow && left > 0 && !spent;
      left = Math.min(LASTS, Math.max(0, left + dt * (held ? -1 : LASTS / AGAIN)));
      if (held && left <= 0) spent = true;
      uSlow.value += ((held ? 1 : 0) - uSlow.value) * (1 - Math.exp(-dt * 12));
      const pace = 1 - 0.93 * uSlow.value;
      uClock.value = (uClock.value + dt * pace) % 3600;
      theirs += dt * pace;
      if (!reduced) run = (run + dt * pace * 0.62) % 1000;
      uSweep.value = run;
      RIDERS.forEach((r, i) => {
        const mood = riders.mood[i];
        alert[i] = Math.max(0, alert[i] - dt * pace);
        mood.x = r.id && !taken.has(r.id) ? Math.max(wakes(i, theirs), Math.min(1, alert[i])) : 0;
        mood.y = taken.has(r.id) ? 1 : 0;
        mood.w = r.id && lifting ? 1 : 0;
      });
    },
    dispose() {
      lucy.dispose();
      off();
      paint.dispose();
    },
  };
}
