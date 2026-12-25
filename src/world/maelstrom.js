// src/world/maelstrom.js: Maelstrom's turf: the Totentanz.
//
// Where the west street stops short under the end of the deck, on the island
// between its two pylons: TOTENTANZ in red tube across them, the gang's mark
// over it, a wall of speakers under it that beats with whatever is playing, a
// fire in a drum to either side, their name sprayed on the pillar behind, and
// red light over all of it. Before it stand Talia Yang and three of the gang
// (maelstrom-model.js; crew.js draws them).
//
// Flat paint, two values a face, as all of the show's pieces are. Two draws
// and the figures' two.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { pot } from "./cel-paint.js";
import { letter } from "./letters.js";
import { createGang } from "./crew.js";
import { TURF } from "./crew-places.js";
import { PAINT_FRAGMENT, PAINT_VERTEX, painter } from "./street-paint.js";

const FAR = 330;
/** Whether any of it can be seen from (x, z): from its own street, or from
 *  close by. From the avenue, where the film and the page go, there are houses
 *  in the way, and drawing it for the first time there cost them a frame. */
export const seenFrom = (x, z) => {
  const d = Math.hypot(x - TURF.at[0], z - TURF.at[2]);
  return d < 62 || (d < FAR && Math.abs(x - TURF.at[0]) < 34);
};
const [X, Y, Z] = TURF.at;
const FRONT = Z - 1.38; // the pylons' face
const DRUMS = [[-3.15, -0.75], [3.2, -0.85]];
const SHEET = [1536, 704];
// What is on the sheet, pixels from the top left.
const CUTS = { name: [0, 0, 1536, 320], mark: [0, 330, 364, 364], tag: [400, 330, 1100, 340] };
const ink = (hex) => `vec3(${pot(hex).map((v) => v.toFixed(5)).join(", ")})`;

/** The words and the mark, on one sheet: red is how much of the tube, green
 *  how hot its middle, alpha its halo with it. */
export function drawTurf(canvas = document.createElement("canvas")) {
  [canvas.width, canvas.height] = SHEET;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  let seed = 41;
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tube = (draw) => {
    for (const [w, style] of [[2.5, "rgba(120, 6, 20, 0.35)"], [1.75, "rgba(190, 14, 28, 0.55)"], [1.02, "#ff2a24"], [0.34, "#ffc6a8"]]) {
      c.strokeStyle = style;
      draw(w);
    }
  };
  tube((w) => letter(c, "TOTENTANZ", 768, 160, 1440, 214, 1.2, w));
  // The mark: a ring torn round into itself, lenses in the eye of it, teeth.
  const [mx, my, mw] = CUTS.mark;
  c.save();
  c.translate(mx + mw / 2, my + mw / 2);
  tube((w) => {
    c.lineWidth = w * 17;
    c.lineJoin = "miter";
    for (let arm = 0; arm < 3; arm++) {
      c.beginPath();
      for (let i = 0; i <= 9; i++) {
        const a = arm * 2.0944 + i * 0.3;
        const r = 148 - i * 7.5 + (i % 2 ? 9 : -5);
        c[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
      }
      c.stroke();
    }
    c.lineWidth = w * 11;
    for (const [x, y, r] of [[-30, -22, 21], [30, -22, 21], [0, 20, 14]]) {
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.stroke();
    }
    c.beginPath();
    for (let i = 0; i <= 8; i++) c[i ? "lineTo" : "moveTo"](-44 + i * 11, i % 2 ? 48 : 64);
    c.stroke();
  });
  c.restore();
  // Their name, sprayed: rough at its edges, and it has run.
  const [tx, ty, tw, th] = CUTS.tag;
  c.save();
  c.translate(tx + tw / 2, ty + th / 2 - 26);
  c.rotate(-0.035);
  c.strokeStyle = "#ff2a24";
  letter(c, "MAELSTROM", 0, 0, 1000, 176, 1.3, 1.24);
  c.fillStyle = "#ff2a24";
  for (let i = 0; i < 26; i++) {
    const [x, long, w] = [-490 + roll() * 980, 26 + roll() * 90, 3 + roll() * 5];
    c.fillRect(x, 60, w, long);
    c.beginPath();
    c.arc(x + w / 2, 60 + long, w * 0.85, 0, 7);
    c.fill();
  }
  for (let i = 0; i < 190; i++) {
    c.beginPath();
    c.arc(-520 + roll() * 1040, -110 + roll() * 230, 1 + roll() * 3.4, 0, 7);
    c.fill();
  }
  c.restore();
  return canvas;
}

const STEEL = ["#232532", "#3b3f52", "#12131c"];
const BLACK = ["#17161f", "#2a2935", "#0b0b11"];
const RUST = ["#5a2f28", "#7c4433", "#2c171b"];

function build(m, glow) {
  const cut = (name) => {
    const [x, y, w, h] = CUTS[name];
    return [x / SHEET[0], 1 - (y + h) / SHEET[1], w / SHEET[0], h / SHEET[1]];
  };
  // The sign: a sheet of black steel hung on the pylons, ribs behind it.
  m.at([X, Y, FRONT], 0);
  m.box(-4.9, 4.45, 0.0, 4.9, 6.75, 0.16, BLACK);
  for (const y of [4.38, 6.68]) m.box(-5.05, y, -0.05, 5.05, y + 0.14, 0.24, STEEL);
  for (const x of [-5.05, 4.91]) m.box(x, 4.38, -0.05, x + 0.14, 6.82, 0.24, STEEL);
  for (const x of [-2.42, 2.42]) {
    m.box(x - 0.24, 4.0, -0.1, x + 0.24, 8.6, 0.06, STEEL);
    m.bar([x, 4.1, 0.05], [x * 0.42, 4.45, 0.12], 0.09, STEEL);
  }
  glow.push({ kind: 0, at: [0, 5.6, 0.2], size: [9.5, 9.5 * (CUTS.name[3] / CUTS.name[2])], cut: cut("name") });
  // The mark over it, on a round of the same steel.
  m.box(-1.05, 6.82, -0.02, 1.05, 7.1, 0.14, STEEL);
  m.box(-1.3, 7.05, 0.0, 1.3, 9.5, 0.12, BLACK);
  m.bar([-1.3, 7.2, 0.06], [-2.42, 6.9, 0.06], 0.1, STEEL);
  m.bar([1.3, 7.2, 0.06], [2.42, 6.9, 0.06], 0.1, STEEL);
  glow.push({ kind: 0, at: [0, 8.28, 0.16], size: [2.5, 2.5], cut: cut("mark") });
  // What hangs from it: cable in loops, a red bulb at the foot of each.
  for (const [x, long] of [[-4.2, 1.5], [-3.5, 0.9], [-1.5, 0.75], [1.55, 1.05], [3.45, 0.8], [4.25, 1.35]]) {
    m.box(x - 0.012, 4.45 - long, 0.08, x + 0.012, 4.45, 0.104, BLACK);
    m.box(x - 0.06, 4.45 - long - 0.1, 0.03, x + 0.06, 4.45 - long, 0.15, STEEL);
    glow.push({ kind: 4, at: [x, 4.45 - long - 0.2, 0.09], size: [0.62, 0.62] });
  }
  // The wall of speakers between the pylons.
  m.at([X, Y, Z - 2.5], 0);
  const box = 0.94;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const [u, v] = [(col - 1.5) * (box + 0.02), 0.04 + row * (box + 0.02)];
      const d = 0.06 * ((row * 2 + col * 3) % 3);
      m.box(u - box / 2, v, -0.7, u + box / 2, v + box, d, BLACK);
      m.box(u - box / 2 + 0.03, v + 0.03, d - 0.02, u + box / 2 - 0.03, v + box - 0.03, d + 0.012, ["#1d1c27", "#1d1c27", "#1d1c27"]);
      glow.push({ kind: 1, at: [u, v + box / 2, d + 0.03], size: [0.84, 0.84], seed: row * 4 + col });
    }
  }
  // Their name on the pillar behind.
  glow.push({ kind: 3, at: [X, Y + 4.35, -77.93], size: [3.9, 3.9 * (CUTS.tag[3] / CUTS.tag[2])], cut: cut("tag"), world: true });
  // A drum to either side, fire in it.
  DRUMS.forEach(([dx, dz], i) => {
    m.at([X + dx, Y - 0.04, Z + dz], 0.3 * i);
    m.tube([0, 0, 0], [0, 0.86], 0.3, RUST);
    for (const y of [0.02, 0.29, 0.56, 0.82]) m.tube([0, y, 0], [0, y + 0.045], 0.32, STEEL);
    glow.push({ kind: 5, at: [X + dx, Y + 1.42, Z + dz], size: [1.15, 1.6], seed: i + 1, turns: true, world: true });
    glow.push({ kind: 2, at: [X + dx, Y + 0.03, Z + dz], size: [4.4, 4.0], flat: true, seed: 3 + i, world: true });
  });
  // And the red over the ground, from the sign.
  glow.push({ kind: 2, at: [X, Y + 0.02, Z + 1.7], size: [11.5, 8.6], flat: true, seed: 1, world: true });
}

function glowMesh(list, uniforms) {
  const data = { position: [], uv: [], aCut: [], aWhat: [], aMid: [] };
  const index = [];
  list.forEach(({ kind, at, size: [w, h], cut = [0, 0, 1, 1], seed = 0, flat = false, turns = false, world = false }, i) => {
    const o = world ? at : [at[0] + X, at[1] + Y, at[2] + (kind === 1 ? Z - 2.5 : FRONT)];
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const [du, dv] = [(a - 0.5) * w, (b - 0.5) * h];
      // (What turns to the lens does it in the shader, about its middle.)
      data.position.push(...(turns ? [du, dv, 0] : flat ? [o[0] + du, o[1], o[2] - dv] : [o[0] + du, o[1] + dv, o[2]]));
      data.aMid.push(...(turns ? o : [0, 0, 0]));
      data.uv.push(a, b);
      data.aCut.push(...cut);
      data.aWhat.push(kind, seed);
    }
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  for (const [name, size] of [["position", 3], ["uv", 2], ["aCut", 4], ["aWhat", 2], ["aMid", 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data[name], size));
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */ `
      attribute vec4 aCut;
      attribute vec2 aWhat;
      attribute vec3 aMid;
      uniform vec3 uCam;
      varying vec2 vUv;
      varying vec2 vC;
      varying vec2 vWhat;
      varying vec3 vWorld;
      void main() {
        vC = uv * 2.0 - 1.0;
        vUv = aCut.xy + uv * aCut.zw;
        vWhat = aWhat;
        vec3 p = position;
        if (dot(aMid, aMid) > 0.0) {
          vec2 to = normalize(uCam.xz - aMid.xz + 1e-4);
          p = aMid + vec3(to.y * position.x, position.y, -to.x * position.x);
        }
        vWorld = p;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform sampler2D uSheet;
      uniform float uMotion;
      varying vec2 vUv;
      varying vec2 vC;
      varying vec2 vWhat;
      varying vec3 vWorld;
      float in_(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), f.x), f.y);
      }
      void main() {
        int kind = int(vWhat.x + 0.5);
        float t = uTime * uMotion;
        float sun = sunOut(vWorld);
        vec4 col = vec4(0.0); // (premultiplied)
        float own = 1.0;
        if (kind == 0) {
          vec4 s = texture2D(uSheet, vUv);
          // One letter of the nine is going: it drops to a dull red, slowly
          // and not often, and comes back.
          float letter_ = floor(vC.x * 4.5 + 4.5);
          float dull = letter_ == 6.0 && vWhat.y < 0.5 ? smoothstep(0.62, 0.7, noise(vec2(t * 0.9, 4.0))) : 0.0;
          col = vec4(s.rgb, s.a);
          col.rgb *= mix(1.0, 0.3, dull);
          if (sun > 0.0) {
            float solid = smoothstep(0.62, 0.78, s.r);
            col = mix(col, mix(vec4(${ink("#c22a2c")} * solid, solid), col, 0.7 * duskOf()), sun);
          }
        } else if (kind == 1) {
          // A cone: its surround, its dish, its cap; the ring round it lit,
          // and all of it thrown out on the beat.
          float beat = clamp(uBass, 0.0, 1.0) * uMotion;
          float r = length(vC) * (1.0 - 0.07 * beat);
          vec3 c = mix(${ink("#0c0b12")}, ${ink("#2b2836")}, in_(r - 0.86));
          c = mix(c, ${ink("#15131d")}, in_(r - 0.7));
          c = mix(c, ${ink("#3a3344")}, in_(max(r - 0.7, dot(vC, vec2(0.6, -0.8)) + 0.12)));
          c = mix(c, ${ink("#0c0b12")}, in_(r - 0.27));
          c = mix(c, ${ink("#4a4054")}, in_(length(vC - vec2(-0.05, 0.07)) - 0.13));
          float on = 0.35 + 0.65 * max(beat, 0.4 + 0.4 * sin(t * 2.6 + vWhat.y * 1.7));
          c = mix(c, ${ink("#ff2a24")} * mix(0.35, 1.0, on * (1.0 - 0.8 * sun)), in_(abs(r - 0.8) - 0.035));
          float a = in_(length(vC) - 0.95);
          col = vec4(c * a, a);
          own = 0.6;
        } else if (kind == 2) {
          // Light on the ground, ragged as a brush leaves it, broken once
          // more at its rim.
          vec2 w = vWorld.xz;
          float torn = noise(w * 1.7) * 0.3 + noise(w * 6.1) * 0.14 + noise(w * 17.0) * 0.06;
          float d = length(vC) + torn - 0.26;
          float a = max(in_(d - 0.6), in_(d - 0.84) * 0.42);
          vec3 c = vWhat.y < 2.0 ? ${ink("#d4141f")} : ${ink("#f07a1e")};
          float flick = vWhat.y < 2.0 ? 1.0 : 0.82 + 0.18 * noise(vec2(floor(t * 8.0) * 0.7, vWhat.y));
          a *= (vWhat.y < 2.0 ? 0.42 : 0.5) * flick * (1.0 - sun * mix(1.0, 0.45, duskOf()));
          col = vec4(c * a, a * 0.7);
        } else if (kind == 3) {
          vec4 s = texture2D(uSheet, vUv);
          float a = smoothstep(0.35, 0.65, s.a) * (0.86 + 0.14 * step(0.4, noise(vWorld.xy * 5.0)));
          vec3 c = mix(${ink("#b3161f")}, ${ink("#cf2b2a")}, sun);
          col = vec4(c * a, a);
          own = 0.4;
        } else if (kind == 4) {
          float r = length(vC);
          float halo = pow(clamp(1.0 - r, 0.0, 1.0), 2.0) * 0.5 * (1.0 - sun * 0.8);
          float body = in_(r - 0.2);
          col = vec4(mix(${ink("#ff2a24")} * halo, mix(${ink("#ff3a2a")}, ${ink("#ffd0b0")}, in_(r - 0.1)), body), max(halo * 0.7, body));
        } else {
          // Fire, flat and torn: four points of it, each its own height and
          // lean, a hotter one inside and a hotter still, and a scrap that
          // has broken off going up over them. A new drawing seven times a
          // second; under reduced motion, one drawing.
          float beat = floor(t * 7.0) + vWhat.y * 17.0;
          vec2 p = vec2(vC.x, vC.y * 0.5 + 0.5);
          float d = 1.0;
          for (int i = 0; i < 4; i++) {
            float n = float(i);
            float r1 = hash12(vec2(beat, n));
            float r2 = hash12(vec2(beat + 5.0, n));
            float tall = (i == 1 ? 0.8 : i == 2 ? 0.66 : 0.46) + 0.2 * r1;
            float w = i == 1 || i == 2 ? 0.34 : 0.27;
            float up = clamp(p.y / tall, 0.0, 1.0);
            // (Straight sides to a point, bent over at the tip.)
            float mid = (n - 1.5) * 0.34 * (1.0 - 0.35 * up) + (r2 - 0.5) * 0.7 * up * up;
            d = min(d, max(abs(p.x - mid) - w * (1.0 - up) * (1.0 + 0.9 * up) - 0.05 * (abs(fract(p.y * 5.0 + r1 * 3.0) - 0.5) - 0.25), p.y - tall));
          }
          d = max(d, abs(p.x) - 0.5 - 0.5 * min(p.y * 3.0, 0.5));
          vec3 c = mix(${ink("#d8331c")}, ${ink("#ff8f1f")}, in_(d + 0.075 + 0.09 * p.y));
          c = mix(c, ${ink("#ffdf6e")}, in_(d + 0.17 + 0.3 * p.y));
          float loose = fract(beat * 0.25 + 0.13);
          vec2 s = p - vec2((hash12(vec2(floor(beat * 0.25 + 0.13), 9.0)) - 0.5) * 0.5, 0.76 + 0.2 * loose);
          float scrap = abs(s.x + s.y * 0.5) * 1.1 + abs(s.y) * 0.75 - 0.085 * (1.0 - 0.6 * loose);
          if (scrap < d) { d = scrap; c = ${ink("#ff8f1f")}; }
          float a = in_(d) * step(0.0, p.y);
          col = vec4(c * a, a);
        }
        if (col.a < 0.004) discard;
        vec3 foggy = cityFog(col.rgb / max(col.a, 1e-3), vWorld, own);
        gl_FragColor = vec4(mix(col.rgb, foggy * col.a, smoothstep(40.0, 90.0, distance(uCam, vWorld))), col.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.name = mesh.material.name = "totentanz_glow";
  mesh.renderOrder = 2;
  return mesh;
}

export function createMaelstrom(scene, shared, { reduced = false, reflectLayer = 2 } = {}) {
  const gang = createGang(scene, shared, { reduced });
  const m = painter();
  const glow = [];
  build(m, glow);
  const sheet = new THREE.CanvasTexture(drawTurf());
  sheet.colorSpace = THREE.SRGBColorSpace;
  sheet.premultiplyAlpha = true;
  sheet.anisotropy = 8;
  sheet.minFilter = THREE.LinearMipmapLinearFilter;
  const motion = { value: reduced ? 0 : 1 };
  const solid = new THREE.Mesh(m.done(), new THREE.ShaderMaterial({
    name: "totentanz",
    uniforms: { ...shared, uAll: { value: 1 }, uMotion: motion, uHub: { value: m.hub } },
    vertexShader: PAINT_VERTEX,
    fragmentShader: PAINT_FRAGMENT,
  }));
  solid.name = "totentanz";
  const lit = glowMesh(glow, { ...shared, uSheet: { value: sheet }, uMotion: motion });
  for (const mesh of [solid, lit]) {
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.layers.enable(reflectLayer);
    scene.add(mesh);
  }
  return {
    gang,
    meshes: [solid, lit],
    update(here = true) {
      const near = here && seenFrom(shared.uCam.value.x, shared.uCam.value.z);
      gang.update(near);
      solid.visible = lit.visible = near;
    },
    dispose() {
      gang.dispose();
      for (const mesh of [solid, lit]) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      sheet.dispose();
    },
  };
}
