// src/world/inside/wreck.js: the road, the evening Gloria Martinez drove David
// home from Arasaka Academy: her Galena on its roof, and her on the road, and the
// fire. Trauma Team comes down out of the smoke, asks its scanner, and goes.
// wreck-model.js is what is there, medic.js the two of them who get out,
// trauma.js what they come in, gloria.js is her.
//
// Orange and black, and nothing between: whatever does not look at the fire is
// not there. Then their light, from over it, white and cold.
import * as THREE from "three";
import { pot } from "../cel-paint.js";
import { FACES, arrived, standIn } from "../stand-in.js";
import { createTrauma } from "../trauma.js";
import { createFigure } from "./figure.js";
import { gloriaOf } from "./gloria.js";
import { HELP, housed, ink, roomGlow, roomPaint } from "./kit.js";
import { medicOf } from "./medic.js";
import { K, KINDS, wreckModel } from "./wreck-model.js";
import { CRAFT, FIRES, GLORIA_LIES, MEDICS } from "./wreck-places.js";

const PAINT = {
  SKY: ["#000000", "#000000"], ROAD: ["#c8642a", "#160c12"], KERB: ["#d87434", "#1a0f14"], RAIL: ["#f0a050", "#20131a"], YELLOW: ["#ffd83a", "#8a6418"], GREY: ["#b0705a", "#24141a"], GLASS: ["#e89a58", "#2c1a24"], CHROME: ["#ffe0a8", "#3a2830"],
  TYRE: ["#5a3428", "#0e080c"], UNDER: ["#7a4430", "#120a0e"], LAMP: ["#ffb060", "#ffb060"], SHARD: ["#fff0c8", "#7a4a3a"], CONCRETE: ["#3a1812", "#0a0508"], PAPER: ["#ffe4b8", "#5a3834"], HOLE: ["#1a0a0a", "#060306"], BLOOD: ["#4a0a10", "#14040a"],
};
const f = (v) => v.toFixed(3);
const f3 = (v) => `vec3(${v.map((c) => c.toFixed(5)).join(", ")})`;
const flat2 = FIRES.map(([x, , z, s]) => [x, z, s]);
const GLSL = (at) => /* glsl */ `
  vec3 o_ = vWorld - ${f3(at)};
  // How bright the fire is now: never the same for two drawings.
  float beat_ = 0.82 + 0.1 * sin(floor(uClock * 11.0) * 2.4) + 0.08 * sin(floor(uClock * 7.0) * 5.1);
  if (k == ${K.SKY}) {
    own = true;
    vec3 d = normalize(vWorld - uCam);
    // Smoke, rolling up and off to the left, lit from under where it burns.
    float a = atan(d.x, -d.z);
    vec2 u = vec2(a * 2.2 + d.y * 1.3 + uClock * 0.02, d.y * 3.0 - uClock * 0.05);
    float s = noise(u) * 0.5 + noise(u * 2.3 + 4.0) * 0.3 + noise(u * 5.1) * 0.2;
    float toward = exp(-2.2 * abs(a - 0.35)) ;
    float h = d.y + 0.34 * (s - 0.5);
    lit = mix(${ink("#7a1c12")}, ${ink("#2c0c14")}, in_(0.2 + 0.22 * toward - h));
    lit = mix(lit, ${ink("#0c060c")}, in_(0.46 + 0.3 * toward - h));
    lit = mix(lit, ${ink("#e05a1c")}, in_(h - 0.05 - 0.2 * toward * beat_) * step(0.02, toward));
    lit = mix(lit, ${ink("#ffb03a")}, in_(h + 0.03 - 0.12 * toward * beat_) * step(0.3, toward));
    // The city, that way, with its lights on as on any evening.
    float b = floor(a * 26.0);
    float tall = 0.015 + 0.1 * hash12(vec2(b, 3.0)) * (0.5 + 0.5 * hash12(vec2(floor(a * 6.0), 9.0)));
    float edge_ = d.y - tall;
    vec2 w = vec2(a * 210.0, d.y * 170.0);
    vec3 tower = mix(${ink("#12080e")}, ${ink("#ffb060")}, step(0.9, hash12(floor(w))) * step(0.3, fract(w.x)) * step(0.4, fract(w.y)) * 0.6);
    lit = mix(lit, tower, in_(edge_) * step(-0.2, d.y));
    // And when they come: a hard white light behind the smoke.
    lit = mix(lit, ${ink("#cfeee8")}, uLand * in_(length(vec2(a + 0.72, (d.y - 0.42) * 1.2)) - 0.2 - 0.3 * (s - 0.4)) * 0.8);
  } else if (k == ${K.LAMP}) {
    own = true;
    glow = 1.0;
    bool hers = o_.y < 4.0;
    lit = hers ? mix(${ink("#ffe0a0")}, ${ink("#ff4030")}, step(p.x, 0.0)) * step(0.35, fract(sin(floor(uClock * 5.0) + p.x) * 43.7)) : ${ink("#a84a20")};
  } else {
    // Which of the fires looks at it, how near.
    float fire_ = 0.0;
    vec3 toFire = vec3(0.0, 1.0, 0.0);
    ${flat2.map(([x, z, s]) => `{ vec3 v = vec3(${f(x)}, ${f(0.5 + s * 0.45)}, ${f(z)}) - o_; float l = length(v); float q = ${f(s)} * 2.6 / (0.6 + l) * max(dot(n, v / l) + 0.22, 0.0); if (q > fire_) { fire_ = q; toFire = v / l; } }`).join("\n    ")}
    float torn = (noise(p * 2.3 + 3.0) - 0.5) * 0.22;
    fire_ = fire_ * beat_ + torn;
    on = in_(0.62 - fire_);
    if (k == ${K.ROAD}) {
      bare = true;
      own = true;
      // Asphalt, wet with what ran out of them: the fire again in all of it.
      float g = noise(p * 1.1) * 0.6 + noise(p * 4.0) * 0.4;
      lit = mix(${ink("#12090e")}, ${ink("#22121a")}, step(0.5, g));
      float l1 = in_(abs(abs(p.y - 0.4) - 2.9) - 0.07) * step(0.36, fract(p.x / 5.0 + 0.2)) + in_(abs(p.y + 5.2) - 0.07);
      lit = mix(lit, ${ink("#54363a")}, min(l1, 1.0) * step(0.32, noise(p * 7.0)));
      // Where it slid: four black lines and then a wide scrape.
      vec2 q = vec2(p.x - 1.0, p.y - 0.4 - 0.05 * (p.x - 1.0) - 0.012 * (p.x - 1.0) * (p.x - 1.0));
      lit = mix(lit, ${ink("#070408")}, in_(abs(abs(q.y) - 0.7) - 0.09) * step(1.6, p.x) * step(0.3, noise(p * vec2(1.0, 9.0))));
      lit = mix(lit, ${ink("#5a3226")}, step(0.62, noise(p * vec2(1.2, 14.0))) * in_(abs(q.y) - 0.62) * step(0.6, p.x) * step(p.x, 9.0) * 0.7);
      lit = mix(lit, ${ink("#5c2416")}, in_(0.26 - fire_));
      lit = mix(lit, ${ink("#b0501f")}, in_(0.55 - fire_ + 0.16 * (g - 0.5)));
      lit = mix(lit, ${ink("#f09a34")}, in_(1.0 - fire_ + 0.3 * (g - 0.5)));
      vec3 v = normalize(vWorld - uCam);
      float wet = step(0.52, noise(p * 0.55 + 7.0));
      vec3 r = reflect(v, normalize(vec3((noise(p * 6.0) - 0.5) * 0.09, 1.0, (noise(p * 6.0 + 4.0) - 0.5) * 0.09)));
      float again_ = 0.0;
      ${flat2.map(([x, z, s]) => `{ vec2 to = vec2(${f(x)}, ${f(z)}) - o_.xz; vec2 w = normalize(r.xz); float t = dot(to, w); float miss = abs(to.x * w.y - to.y * w.x); float hh = r.y / max(length(r.xz), 0.001) * t; if (t > 0.0) again_ = max(again_, in_(miss - ${f(s * 0.34)} * (1.0 - hh / ${f(s * 1.7)})) * step(hh, ${f(s * 1.6)})); }`).join("\n      ")}
      lit = mix(lit, mix(${ink("#d8601c")}, ${ink("#ffc85a")}, step(0.5, noise(vec2(p.x * 9.0, uClock * 6.0)))), again_ * mix(0.18, 0.75, wet));
      // Under what they came in: white, a hard round of it, on all that is wet.
      float under = length((o_.xz - vec2(${f(CRAFT.at[0] + 2.6)}, ${f(CRAFT.at[2] + 7.0)})) / vec2(5.4, 3.7)) + 0.12 * (noise(p * 2.0) - 0.5);
      lit = mix(lit, lit * 0.5 + ${ink("#5f8a8c")}, uLand * in_(under - 1.0));
      lit = mix(lit, ${ink("#d4f6ee")}, uLand * in_(under - 1.0) * step(0.55, noise(p * vec2(3.0, 5.0) + vec2(uClock * 2.0, 0.0))) * 0.5);
      // What stands on it keeps the fire off it, on the far side.
    } else if (k == ${K.BLOOD}) {
      own = true;
      bare = true;
      float d = length(p) + 0.5 * (noise(p * 2.6 + 3.0) - 0.5);
      if (d > 0.62) discard;
      lit = mix(${ink("#2a070c")}, ${ink("#7a1418")}, step(0.55, noise(p * 3.0 + 9.0)));
      lit = mix(lit, ${ink("#b8482c")}, step(0.76, noise(p * vec2(5.0, 2.0) + 1.0)) * 0.5);
    } else if (k == ${K.SHARD}) {
      own = true;
      float s = step(0.6, fract(hash12(floor(o_.xz * 14.0)) + floor(uClock * 6.0) * 0.17));
      lit = mix(${ink("#6a3a30")}, ${ink("#fff0c0")}, s * in_(0.3 - fire_ - 0.3));
      glow = 0.3 + 0.5 * s;
    } else if (k == ${K.YELLOW} || k == ${K.GREY}) {
      // Paint, gone where it burned and scraped where it slid.
      float burnt = step(0.7, noise(p * 2.4 + 6.0));
      float scr = step(0.66, noise(p * vec2(3.0, 26.0)));
      lit = mix(lit, ${ink("#5a2a1a")}, burnt * 0.8);
      dim = mix(dim, ${ink("#0c0608")}, burnt * 0.8);
      lit = mix(lit, ${ink("#ffe9b0")}, scr * 0.6);
      lit = mix(lit, ${ink("#ffd46a")}, in_(1.5 - fire_));
    } else if (k == ${K.GLASS}) {
      // Crazed, and holding.
      vec2 c = p * 9.0;
      float cr = min(abs(fract(c.x + noise(c) * 1.4) - 0.5), abs(fract(c.y * 0.9 - noise(c + 7.0) * 1.4) - 0.5));
      lit = mix(lit, ${ink("#fff0c8")}, in_(cr - 0.05));
      dim = mix(dim, ${ink("#a8624a")}, in_(cr - 0.04) * 0.7);
    } else if (k == ${K.CONCRETE}) {
      bare = true;
      on = in_(0.4 - n.y * -0.6 - 0.35 * noise(p * vec2(0.2, 0.9)) - 0.16 * beat_) * step(-13.0, o_.y);
      lit = ${ink("#5a2014")};
    } else if (k == ${K.PAPER}) {
      lit = mix(lit, ${ink("#9a5a3a")}, step(0.5, fract(p.y * 9.0)) * step(0.12, p.x) * step(p.x, 0.84) * 0.7);
      bare = true;
    } else if (k == ${K.TYRE}) lit = mix(lit, ${ink("#1a0c0c")}, step(0.5, fract(p.x * 30.0)));
    // Their light, from over the drop: on whatever is turned up to it.
    if (k != ${K.ROAD} && k != ${K.SHARD} && k != ${K.BLOOD}) {
      vec3 up_ = normalize(vec3(${CRAFT.at.map(f).join(", ")}) - o_);
      float cold = in_(0.5 - dot(n, up_)) * uLand * in_(length(o_.xz - vec2(-6.0, -2.0)) - 9.0);
      dim = mix(dim, ${ink("#5f8a8c")}, cold * 0.75);
    }
  }
`;

// ---- fire
const FLAMES = /* glsl */ `
  varying vec2 vC;
  varying float vSeed;
  varying float vWhat;
`;
/** Every tongue of it a card that faces whoever looks, drawn in three flat
 *  colours and held for two frames; sparks over it, and the smoke. */
function fire(shared, uClock, here, tongues) {
  const [position, uv, seed] = [[], [], []];
  const index = [];
  const add = (at, w, h, s, what) => {
    if ((what === 0) !== tongues) return;
    const n = position.length / 3;
    for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { position.push(...at); uv.push(u * w, v * h); seed.push(s, what, u, v); }
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  FIRES.forEach(([x, y, z, s], i) => {
    add(here([x, y + s * 1.3, z - 0.3]), s * 1.7, s * 4.4, i + 40, 2);
    for (let j = 0; j < 4; j++) add(here([x + Math.cos(j * 1.9 + i) * s * 0.3, y - 0.06, z + Math.sin(j * 1.9 + i) * s * 0.26]), s * (0.62 - 0.05 * j), s * (1.75 - 0.24 * j), i * 7 + j, 0);
    add(here([x, y + s * 0.6, z + 0.2]), s * 1.2, s * 3.2, i + 80, 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("aSeed", new THREE.Float32BufferAttribute(seed, 4));
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    name: tongues ? "wreck_fire" : "wreck_smoke",
    uniforms: { ...shared, uClock },
    transparent: true,
    // (The tongues hide what is behind them, or its line is drawn over them.)
    depthWrite: tongues,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */ `
      ${FLAMES}
      attribute vec4 aSeed;
      uniform vec3 uCam;
      void main() {
        vC = aSeed.zw;
        vSeed = aSeed.x;
        vWhat = aSeed.y;
        vec2 to = normalize(uCam.xz - position.xz);
        vec3 p = position + vec3(to.y, 0.0, -to.x) * uv.x * -1.0 + vec3(0.0, uv.y, 0.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${FLAMES}
      uniform float uClock;
      float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
      ${HELP}
      void main() {
        float t = floor(uClock * 12.0) / 12.0 + vSeed * 3.1;
        vec3 col = vec3(0.0);
        float a = 0.0;
        if (vWhat < 0.5) {
          // Up and to a point, licked in from both sides; pieces come off the top.
          vec2 u = vec2(vC.x * 1.5, vC.y * 2.0 - t * 2.3);
          float n = noise(u + vSeed) * 0.6 + noise(u * 2.3 + 5.0) * 0.4;
          float wide = (1.0 - pow(vC.y, 1.25)) * 0.9 * (0.72 + 0.5 * n) * smoothstep(-0.05, 0.12, vC.y);
          float x = vC.x + (noise(vec2(vC.y * 2.2 - t * 1.7, vSeed)) - 0.5) * 0.9 * vC.y;
          float d = abs(x) - wide + 0.55 * max(vC.y - 0.35, 0.0) * step(n, 0.46);
          float o = in_(d);
          float m = in_(d + 0.2 + 0.24 * vC.y);
          float i = in_(d + 0.42 + 0.42 * vC.y);
          col = mix(${f3(pot("#e8401a"))}, ${f3(pot("#ff9a1e"))}, m);
          col = mix(col, ${f3(pot("#fff0a0"))}, i);
          a = o;
        } else if (vWhat < 1.5) {
          // Sparks: gone up a way and out.
          for (int j = 0; j < 9; j++) {
            float q = float(j) * 1.7 + vSeed;
            float life = fract(t * (0.22 + 0.1 * fract(q * 0.37)) + fract(q * 0.71));
            vec2 at = vec2((fract(q * 0.53) - 0.5) * 1.1 + 0.3 * sin(life * 7.0 + q) * life, life * (0.7 + 0.3 * fract(q * 0.91)));
            float s = in_(length((vC - at) * vec2(1.0, 2.4)) - 0.018 * (1.0 - life));
            a = max(a, s);
          }
          col = ${f3(pot("#ffc850"))};
        } else {
          vec2 u = vec2(vC.x * 1.3, vC.y * 1.9 - t * 0.55);
          float n = noise(u + vSeed) * 0.55 + noise(u * 2.6) * 0.45;
          float d = length(vec2(vC.x + 0.4 * vC.y * (noise(vec2(t * 0.3, vSeed)) - 0.3), 0.0)) - (0.34 + 0.6 * vC.y) * (0.5 + 0.8 * n) + 0.8 * max(vC.y - 0.6, 0.0);
          a = in_(d) * 0.72 * (1.0 - smoothstep(0.55, 1.0, vC.y)) * smoothstep(0.0, 0.12, vC.y);
          col = mix(${f3(pot("#160a10"))}, ${f3(pot("#6a2414"))}, in_(d + 0.34 + 0.6 * vC.y));
        }
        if (a < ${tongues ? "0.5" : "0.01"}) discard;
        gl_FragColor = vec4(col * a, vWhat < 0.5 ? a * 0.94 : vWhat < 1.5 ? 0.0 : a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = tongues ? 3 : 4;
  return mesh;
}

export function createWreck(scene, shared, { at, reduced = false }) {
  const here = ([x, y, z]) => [at[0] + x, at[1] + y, at[2] + z];
  const uClock = { value: 0 };
  const uLand = { value: 0 };
  const uniforms = { ...shared, uSheet: { value: null }, uClock, uLand };
  const material = roomPaint({ name: "wreck", kinds: KINDS, paint: PAINT, uniforms, glsl: GLSL(at), head: "uniform float uLand;", lamps: [] });
  material.fragmentShader = material.fragmentShader.replace("col = cityFog(col, vWorld, glow);", "");
  material.side = THREE.DoubleSide;
  const room = new THREE.Mesh(standIn(FACES), material);
  const flames = fire(shared, uClock, here, true);
  const smoke = fire(shared, uClock, here, false);
  const beam = roomGlow([0, 1, 2].map((i) => ({ pts: [[CRAFT.at[0] + 0.4 + i, CRAFT.at[1] - 0.7, CRAFT.at[2] + 0.6], [CRAFT.at[0] + 1.6 + i, CRAFT.at[1] - 0.7, CRAFT.at[2] + 0.6], [CRAFT.at[0] + 5.4 + i * 1.2, 0.03, CRAFT.at[2] + 8.4 + i * 0.8], [CRAFT.at[0] - 0.8 + i * 1.6, 0.03, CRAFT.at[2] + 8.4 + i * 0.8]].map(here), hex: "#d4fff4", most: 0.07, shape: "sheet", seed: i })), uniforms, "wreck_beam");
  beam.material.fragmentShader = beam.material.fragmentShader.replace("cityFog(vHex.rgb, vWorld, 0.9)", "vHex.rgb");
  const off = housed(scene, [room, flames, smoke, beam]);
  const orange = { at: here([3, 1.6, -2]), hex: "#ff8a2a" };
  const lies = { ...gloriaOf(orange), key: [0.8, 0.5, -0.1], edge: 0.42, sees: 0, pose: (clock) => ({ leg: [0.3, -0.46, 0], torso: [0.05, 0, 0.004 * Math.sin(clock * 0.8)], head: [0.36, -0.2, 0.3], arms: [0, 0, 0], shut: 1 }) };
  const people = [
    createFigure(scene, shared, lies, { at: here(GLORIA_LIES.at), faces: GLORIA_LIES.faces, roll: Math.PI / 2, reduced }),
    ...MEDICS.map((m, i) => createFigure(scene, { ...shared, uClockM: uClock }, medicOf({ at: here([-8, 6, -9]), hex: "#d4fff4" }, i), { at: here(m.at), faces: m.faces, reduced })),
  ];
  const craft = createTrauma(scene, shared, { reduced });
  craft.craft.visible = false;
  craft.held = { x: 0, y: 0, z: 0, yaw: CRAFT.yaw, pitch: 0, roll: 0, push: 0.4 };
  const making = wreckModel(at);
  let made = false;
  let before = null;
  let land = 0; // 0 up in the smoke, 1 down
  return {
    meshes: [room, flames, smoke, beam, ...people.flatMap((p) => p.meshes), craft.craft],
    make() {
      if (made) return people.every((p) => p.make());
      const step = making.next();
      if (step.done) arrived(step.value, room);
      made = Boolean(step.done);
      return false;
    },
    enter() {
      land = 0;
      before = null;
    },
    /** How far they have come down, 0 to 1 (its engines: room-sounds.js). */
    get wrong() {
      return land;
    },
    update(is, { wants = null } = {}) {
      for (const mesh of [room, flames, smoke, beam]) mesh.visible = is && made;
      people[0].update(is);
      const down = wants === "trauma";
      for (const p of people.slice(1)) p.update(is && down);
      if (!is || !made) {
        craft.craft.visible = false;
        return;
      }
      const now = shared.uTime.value;
      const dt = before === null ? 0 : Math.min(Math.max(now - before, 0), 0.1);
      before = now;
      uClock.value = now % 3600;
      // From the moment one is up they are on their way; and there when it is
      // time for them to say so.
      land = down ? Math.max(land, 0.93) : land;
      land = Math.min(1, land + dt / 16);
      const e = 1 - (1 - land) ** 3;
      const [a, b] = [CRAFT.from, CRAFT.at];
      const [x, y, z] = here(a.map((v, i) => v + (b[i] - v) * e));
      Object.assign(craft.held, { x, y, z, pitch: 0.22 * (1 - e), roll: -0.16 * (1 - e), push: 0.35 + 0.5 * (1 - e) });
      craft.update();
      uLand.value = Math.max(0, (e - 0.55) / 0.45);
      beam.visible = uLand.value > 0.2;
    },
    dispose() {
      for (const p of people) p.dispose();
      craft.dispose();
      off();
    },
  };
}
