// src/world/inside/doc.js: Doc's clinic, in Arroyo, Santo Domingo: the
// ripperdoc's David Martinez goes to, and the first place in the city to be
// walked into. doc-house.js is what it is made of, doc-figure.js is Doc,
// doc-paint.js its pictures; kit.js the paint and the light.
//
// The street out there is brown and orange (works.js), so this is the other
// way: green, out of the lamp over the chair, and pink off the box on the wall.
import * as THREE from "three";
import { FACES, arrived, standIn } from "../stand-in.js";
import { drawDoc } from "./doc-paint.js";
import { createDocFigure } from "./doc-figure.js";
import { K, KINDS, docHouse } from "./doc-house.js";
import { DOC, LAMP, PANEL, ROOM, nearIt, place, seenFrom } from "./doc-places.js";
import { housed, ink, roomGlow, roomPaint } from "./kit.js";

// In the lamp's light and out of it; and, outside, by day.
const PAINT = {
  FACADE: ["#4d7f70", "#16302f", "#9cc0a8"], ROOF: ["#2a3a3c", "#121c20", "#7f8f88"], SIGN: ["#ffffff", "#ffffff"], NEON: ["#ff3f8e", "#ff3f8e"], DOOR: ["#7a2f3a", "#2c1220", "#a8404a"], SHUTTER: ["#8fa8a4", "#2c4448", "#a9b8b0"], CONCRETE: ["#6f7f74", "#26302f", "#c8c4b0"],
  FLOOR: ["#1f6f66", "#0a2a30"], TILES: ["#2f9486", "#0e3a40"], CEILING: ["#14444a", "#0a262e"], STEEL: ["#7fd8c8", "#1f5560"], DARK: ["#1c4a50", "#081e26"], LEATHER: ["#8a2f48", "#32102a"], SCREEN: ["#ffffff", "#ffffff"], LAMP: ["#eafff6", "#eafff6"], TUBE: ["#d8fff0", "#d8fff0"], CHROME: ["#c8fff2", "#2f7a84"], SPINE: ["#ff9a2e", "#ff9a2e"], CASE: ["#5fe8ff", "#5fe8ff"], PIPE: ["#5f8a7c", "#1a3034", "#98a898"], CABLE: ["#103238", "#061820"], JAR: ["#3fe0b8", "#1a7a70"], BENCH: ["#24706c", "#0c3238"], CLOTH: ["#4fc8ac", "#175058"], PAPER: ["#ffffff", "#ffffff"], RED: ["#ff3f5e", "#8a1634"],
};
const GLSL = /* glsl */ `
  if (k == ${K.FACADE}) {
    // Small tiles, some gone, streaked from the sills down; three windows over
    // the shop, one with somebody up, one with the box for the air in it.
    float t = far_(px, 0.16);
    vec2 id = floor(p / 0.16);
    float gone = step(0.955, hash12(id)) * t;
    float grout = max(seam(p.x, 0.16, 0.006), seam(p.y, 0.16, 0.006)) * t;
    float tone = step(0.7, hash12(id + 7.0)) * 0.14 * t;
    float run = step(0.56, noise(vec2(p.x * 2.3, p.y * 0.22))) * step(0.42, noise(vec2(p.x * 9.0, 3.0)));
    lit *= 1.0 - tone - 0.3 * run;
    dim *= 1.0 - tone - 0.3 * run;
    day *= 1.0 - tone - 0.24 * run;
    lit = mix(lit, lit * 0.5, max(grout, gone));
    dim = mix(dim, dim * 0.5, max(grout, gone));
    day = mix(day, day * 0.62, max(grout, gone));
    if (abs(n.z) > 0.5 && vWorld.z > ${place([0, 0, -1])[2].toFixed(2)}) {
      vec2 q = p;
      for (int i = 0; i < 3; i++) {
        vec2 c = vec2(-1.7 + float(i) * 1.95, 6.28);
        float w = rect(q, c, vec2(0.68, 0.72));
        vec3 pane = i == 0 ? ${ink("#7dffd8")} : i == 1 ? ${ink("#10242c")} : ${ink("#ff6fa8")};
        vec2 r = q - c;
        if (i == 0) { pane = mix(pane, ${ink("#1f7a6c")}, step(0.55, fract(r.y * 7.0)) * step(-0.1, r.y)); pane = mix(pane, ${ink("#0c3c3c")}, in_(min(length(r - vec2(0.2, -0.16)) - 0.14, rect(r, vec2(0.2, -0.56), vec2(0.24, 0.26))))); }
        if (i == 2) pane = mix(pane, ${ink("#b02a6a")}, step(0.0, sin(r.x * 26.0)) * step(0.1, abs(r.x)));
        pane = mix(pane, ${ink("#0a161a")}, in_(min(abs(r.x), abs(r.y - 0.1)) - 0.025));
        lit = mix(lit, pane, in_(w));
        dim = mix(dim, pane, in_(w));
        day = mix(day, mix(pane, ${ink("#3f6a70")}, 0.72), in_(w));
        float sill = max(abs(w) - 0.05, -w);
        lit = mix(lit, ${ink("#0a161a")}, in_(sill));
        dim = mix(dim, ${ink("#0a161a")}, in_(sill));
        day = mix(day, ${ink("#2a3a3c")}, in_(sill));
        glow = mix(glow, 0.75, in_(w));
      }
      // The lamps of the shop, up the wall from the tin lid.
      float spill = in_(p.y - 5.0 - 0.3 * noise(vec2(p.x * 1.4, 2.0))) * in_(3.86 - p.y) * step(p.x, 2.9);
      dim = mix(dim, ${ink("#2f8a7c")}, spill * 0.55);
    }
  } else if (k == ${K.CONCRETE}) {
    float s = step(0.52, noise(p * 2.6));
    lit *= 1.0 - 0.14 * s;
    dim *= 1.0 - 0.14 * s;
    day *= 1.0 - 0.1 * s;
  } else if (k == ${K.SHUTTER}) {
    float slat = fract(p.y / 0.085);
    float dark_ = step(slat, 0.32) * far_(px, 0.085);
    lit = mix(lit, dim, dark_);
    dim *= 1.0 - 0.35 * dark_;
    day = mix(day, day * 0.62, dark_);
    glow = 0.35;
  } else if (k == ${K.DOOR}) {
    vec2 q = p - vec2(3.76, 0.0);
    float cut_ = min(abs(rect(q, vec2(0.0, 1.62), vec2(0.28, 0.42))) - 0.012, abs(rect(q, vec2(0.0, 0.62), vec2(0.3, 0.42))) - 0.012);
    lit = mix(lit, dim, in_(cut_));
    vec3 hole = ${ink("#ffb04a")};
    float slot = rect(q, vec2(0.0, 1.62), vec2(0.2, 0.05));
    lit = mix(lit, hole, in_(slot));
    dim = mix(dim, hole, in_(slot));
    float knob = length(q - vec2(-0.36, 1.05)) - 0.035;
    lit = mix(lit, ${ink("#ffd98a")}, in_(knob));
  } else if (k == ${K.SIGN} || k == ${K.PAPER}) {
    own = true;
    lit = pic(p);
    if (k == ${K.PAPER}) lit *= mix(${ink("#2f8a80")}, ${ink("#a8f0dc")}, on) * 1.3;
    else {
      // (The blade has a bad tube in it.)
      float bad = step(p.x, 0.87) * step(0.745, p.x) * step(0.6, p.y) * step(0.93, fract(sin(floor(uClock * 9.0)) * 43.7));
      lit *= mix(1.08, 0.3, bad);
    }
    glow = k == ${K.PAPER} ? 0.3 : 0.9;
    day = lit * 0.8;
  } else if (k == ${K.FLOOR}) {
    // Tiles two and two, a drain, what was spilt; and the lamp's round on it.
    bare = true;
    vec2 id = floor(p / 0.42);
    float two = mod(id.x + id.y, 2.0);
    float grout = max(seam(p.x, 0.42, 0.009), seam(p.y, 0.42, 0.009)) * far_(px, 0.42);
    vec2 c = p - vec2(${LAMP[0].toFixed(2)}, ${LAMP[2].toFixed(2)});
    float round_ = length(c * vec2(1.0, 0.86)) + 0.16 * noise(p * 4.0);
    float near_ = in_(round_ - 1.75);
    float wide_ = in_(round_ - 3.3);
    vec3 a = mix(${ink("#0c3036")}, ${ink("#123f44")}, two);
    vec3 b = mix(${ink("#1c6a62")}, ${ink("#268074")}, two);
    vec3 c3 = mix(${ink("#58c8ac")}, ${ink("#7fe6c6")}, two);
    lit = mix(mix(a, b, wide_), c3, near_);
    lit = mix(lit, lit * 0.55, grout);
    float spilt = noise(p * 3.1 + 4.0) - 0.68;
    lit = mix(lit, lit * vec3(0.62, 0.5, 0.56), in_(-spilt * 0.3));
    vec2 q = p - vec2(-0.2, -2.0);
    float drain = max(length(q) - 0.17, -(abs(fract(q.x * 14.0) - 0.5) / 14.0 - 0.012));
    lit = mix(lit, ${ink("#061a20")}, in_(drain));
    // The neon's along the wall it hangs on.
    float pink = p.x - ${ROOM.x0.toFixed(2)} - 0.95 - 0.5 * noise(p * 2.6) + 0.45 * abs(p.y - ${PANEL[2].toFixed(2)});
    lit = mix(lit, lit * vec3(0.55) + ${ink("#c02a6e")} * 0.62, in_(pink) * 0.75);
    own = true;
  } else if (k == ${K.TILES}) {
    bare = true;
    vec2 id = floor(p / 0.3);
    float t = far_(px, 0.3);
    float grout = max(seam(p.x, 0.3, 0.007), seam(p.y, 0.3, 0.007)) * t;
    float tone = hash12(id) * 0.2 * t;
    float gone = step(0.97, hash12(id + 3.0)) * t;
    // How far the lamp comes up the wall: a hard edge, broken at the tiles.
    float d = distance(vWorld, vec3(${place(LAMP).map((v) => v.toFixed(2)).join(", ")}));
    on *= in_(d - 4.9 - 0.5 * hash12(id + 11.0));
    lit *= 1.0 - tone;
    dim *= 1.0 - tone;
    lit = mix(lit, lit * 0.55, max(grout, gone));
    dim = mix(dim, dim * 0.55, max(grout, gone));
    caught = 0.5 * step(0.42, hash12(id + 19.0));
    float run = step(0.6, noise(vec2(p.x * 2.6, p.y * 0.3))) * step(0.5, noise(vec2(p.x * 11.0, 1.0)));
    lit *= 1.0 - 0.2 * run;
    // A band of dark ones at the hip.
    float band = in_(abs(p.y - 1.35) - 0.15);
    lit = mix(lit, lit * 0.6, band);
  } else if (k == ${K.CEILING}) {
    bare = true;
    float s = max(seam(p.x, 1.2, 0.012), seam(p.y, 1.2, 0.012));
    dim = mix(dim, dim * 0.5, s);
    on = 0.0;
    caught = 0.35;
  } else if (k == ${K.STEEL} || k == ${K.DARK} || k == ${K.CHROME}) {
    glow = 0.3;
    if (k == ${K.CHROME}) on = max(on, step(0.72, abs(n.y)) * step(0.0, n.y));
  } else if (k == ${K.LEATHER}) {
    float worn = step(0.74, noise(p * 9.0));
    lit = mix(lit, lit * 1.35, worn * 0.6);
  } else if (k == ${K.SCREEN}) {
    own = true;
    lit = pic(p);
    float scan = fract(p.y * 9.0 - uClock * 0.22);
    lit *= 1.05 + 0.5 * in_(scan / 9.0 - 0.002) * step(scan, 0.03);
    lit *= 1.0 - 0.14 * step(0.5, fract(gl_FragCoord.y / 3.0));
    glow = 0.8;
  } else if (k == ${K.LAMP}) {
    // Seven lights in it, about one.
    own = true;
    glow = 1.0;
    vec2 q = p;
    float a = atan(q.y, q.x);
    float s = 6.28319 / 6.0;
    a = mod(a + s * 0.5, s) - s * 0.5;
    vec2 r = length(q) * vec2(cos(a), sin(a));
    float cell = min(length(q) - 0.13, length(r - vec2(0.35, 0.0)) - 0.13);
    lit = mix(${ink("#4fe0c0")}, ${ink("#ffffff")}, in_(cell));
    lit = mix(lit, ${ink("#1f8f84")}, in_(abs(cell) - 0.008));
  } else if (k == ${K.TUBE}) { own = true; glow = 1.0; day = ${ink("#f2fff8")}; }
  else if (k == ${K.SPINE}) {
    own = true;
    vec2 q = abs(fract(vec2(vWorld.x * 8.0, vWorld.y * 10.4)) - 0.5);
    lit = mix(${ink("#d8fff4")}, ${ink("#2f7a84")}, step(0.3, dot(n, vec3(-0.6, -0.7, 0.2)) + 0.5));
    float light_ = abs(vWorld.x - ${place([0.62, 0, 0])[0].toFixed(3)}) - 0.02;
    float beat = 0.75 + 0.25 * sin(uClock * 2.4 - vWorld.y * 5.0);
    lit = mix(lit, ${ink("#ff9a2e")} * (0.6 + 0.7 * beat), in_(light_));
    glow = 0.6;
  } else if (k == ${K.CASE}) {
    // Behind the cold glass: shelves of what is kept cold.
    own = true;
    glow = 0.8;
    float row = floor(p.y / 0.36);
    vec2 q = vec2(fract(p.x / 0.31) - 0.5, fract(p.y / 0.36)) * vec2(0.31, 0.36);
    float id = hash12(vec2(floor(p.x / 0.31), row));
    lit = mix(${ink("#8ff6ff")}, ${ink("#2aa8c8")}, step(p.y - row * 0.36, 0.2));
    float jar = max(abs(q.x) - 0.1, abs(q.y - 0.14) - 0.11);
    vec3 what_ = id > 0.66 ? ${ink("#ff6f8a")} : id > 0.33 ? ${ink("#ffd27a")} : ${ink("#7dffb0")};
    lit = mix(lit, mix(${ink("#d8ffff")}, what_, in_(length((q - vec2(0.012 * sin(uClock + id * 9.0), 0.12)) / vec2(1.0, 1.25)) - 0.06)), in_(jar));
    lit = mix(lit, ${ink("#0c4a5c")}, max(in_(abs(jar) - 0.005), in_(q.y - 0.022)));
    lit = mix(lit, ${ink("#ffffff")}, in_(abs(p.x - 0.5 - p.y * 0.35) - 0.035) * 0.45);
  } else if (k == ${K.JAR}) {
    lit = mix(lit, ${ink("#eafff6")}, step(0.86, fract(p.x + 0.1)));
    glow = 0.5;
  } else if (k == ${K.BENCH}) {
    float d_ = min(seam(p.x, 0.92, 0.01) > 0.5 ? -1.0 : 1.0, abs(fract(p.y / 0.3) - 0.5) * 0.3 - 0.008);
    lit = mix(lit, dim, in_(d_));
    dim = mix(dim, dim * 0.5, in_(d_));
  } else if (k == ${K.CLOTH}) {
    glow = 0.4;
    lit *= 1.0 - 0.2 * step(0.5, fract(p.x / 0.32 + 0.05 * sin(p.y * 2.3)));
    lit *= 1.0 - 0.3 * in_(p.y - 0.5);
  } else if (k == ${K.RED}) glow = 0.6;
  else if (k == ${K.CABLE} || k == ${K.PIPE}) bare = true;
`;

export function createDoc(scene, shared, { reduced = false, reflectLayer = 2 } = {}) {
  const clock = { value: 0 };
  const paint = new THREE.CanvasTexture(drawDoc());
  paint.anisotropy = 8;
  paint.minFilter = THREE.LinearMipmapLinearFilter;
  const uniforms = { ...shared, uSheet: { value: paint }, uClock: clock };
  const house = new THREE.Mesh(standIn(FACES), roomPaint({
    name: "doc_house",
    kinds: KINDS,
    paint: PAINT,
    uniforms,
    glsl: GLSL,
    lamps: [{ at: place(LAMP), reach: 9 }, { at: place([-1.4, 3.3, 1.1]), reach: 5.4 }],
    neons: [{ at: place([PANEL[0] + 0.5, PANEL[1], PANEL[2]]), reach: 5.2, hex: "#ff2a78", most: 0.55 }],
  }));
  house.material.side = THREE.DoubleSide;
  const [lx, ly, lz] = place(LAMP);
  const flat = (x0, x1, z0, z1, y, hex, most, seed = 1) => ({ pts: [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]].map(place), hex, most, seed });
  const [dx, , dz] = place(DOC.at);
  // (Where the end of it is, turned as he stands: doc-figure.js.)
  const [ex, ez] = [0.043, 0.193];
  const mouth = [dx + ex * Math.cos(DOC.faces) + ez * Math.sin(DOC.faces), place(DOC.at)[1] + 1.635, dz - ex * Math.sin(DOC.faces) + ez * Math.cos(DOC.faces)];
  const glow = roomGlow([
    // Out over the pavement: the shop's green, the blade's pink.
    flat(-5.2, 2.4, -0.4, 4.4, 0.03, "#2fe0b4", 0.42, 3),
    flat(1.6, 5.4, -0.1, 3.4, 0.032, "#ff3f8e", 0.26, 8),
    // The air under the lamp, two sheets of it.
    ...[0, 1].map((i) => ({ shape: "sheet", hex: "#8fffe0", most: 0.085, pts: i ? [[lx, ly, lz - 0.5], [lx, ly, lz + 0.5], [lx, 0.2, lz + 1.5], [lx, 0.2, lz - 1.5]] : [[lx - 0.5, ly, lz], [lx + 0.5, ly, lz], [lx + 1.5, 0.2, lz], [lx - 1.5, 0.2, lz]] })),
    { shape: "smoke", hex: "#c8fff0", most: 0.5, seed: 2, pts: [[mouth[0] - 0.1, mouth[1], mouth[2]], [mouth[0] + 0.1, mouth[1], mouth[2]], [mouth[0] + 0.1, mouth[1] + 0.8, mouth[2]], [mouth[0] - 0.1, mouth[1] + 0.8, mouth[2]]] },
  ], uniforms, "doc_glow");
  const off = housed(scene, [house, glow]);
  house.layers.enable(reflectLayer);
  const doc = createDocFigure(scene, shared, { reduced });
  const making = docHouse();
  let made = false;
  let shown = false;
  return {
    meshes: [house, glow],
    doc,
    /** What of it stands in the sun (daylight.js). */
    get casts() {
      return shown ? [house.geometry] : [];
    },
    /** `here`: its street is in. */
    update(here = true) {
      const { x, z } = shared.uCam.value;
      if (here && !made) {
        const step = making.next();
        if (step.done) arrived(step.value, house);
        made = Boolean(step.done);
      } else if (here) doc.make();
      shown = here && made;
      if (!reduced) clock.value = shared.uTime.value % 3600;
      house.visible = shown && seenFrom(x, z);
      glow.visible = house.visible && nearIt(x, z);
      doc.update(glow.visible);
    },
    dispose() {
      doc.dispose();
      off();
      paint.dispose();
    },
  };
}
