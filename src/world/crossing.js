// src/world/crossing.js: D and Capri at the crossing.
//
// D stands at the kerb where the south street meets the plaza's, before the
// petrol station, the yellow bars running off to the other side (crew.js createD), and when somebody
// comes near Capri comes out from behind them: crimson hair thrown up over the
// two of them, one black leg out along the crossing, a hand in the air and
// green shards hanging past it (braindance/roam/capri-art.js drawReach). One
// upright sheet that faces whoever looks and always reaches out over the
// road, held a drawing at a time, coming and going through torn bars; and D's
// own face for every screen in the city, made here with them (d-art.js).
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { createD } from "./crew.js";
import { CROSSING } from "./crew-places.js";
import { drawD } from "./d-art.js";
import { COLOURS, REACH, VARIANTS, drawReach } from "../braindance/roam/capri-art.js";

const TWOS = 1 / 12;
const NEAR = 34; // metres they come out at,
const GONE = 46; // and are gone again
const BEHIND = 0.42; // metres past D, as seen
const colour = (hex) => {
  const c = new THREE.Color(hex);
  return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
};
const picture = (canvas, premultiply) => {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.premultiplyAlpha = premultiply;
  t.anisotropy = 8;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
};

export function createCrossing(scene, shared, { reduced = false } = {}) {
  const d = createD(scene, shared, { reduced });
  shared.uDee.value = picture(drawD(), false);
  const sheet = picture(drawReach(), true);
  const { from: [x0, y0], size: [w, h] } = REACH;
  const uniforms = { ...shared, uSheet: { value: sheet }, uRow: { value: 0 }, uTorn: { value: 1 }, uSeed: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    name: "capri_reach",
    transparent: true,
    side: THREE.DoubleSide,
    // (So nothing behind them is outlined through them: post.js InkEffect.)
    depthWrite: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      varying vec3 vWorld;
      void main() {
        vAt = uv;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform sampler2D uSheet;
      uniform float uRow;
      uniform float uTorn;
      uniform float uSeed;
      varying vec2 vAt;
      varying vec3 vWorld;
      void main() {
        vec2 at = vAt;
        vec4 bar = vec4(0.0);
        if (uTorn > 0.0) {
          float row = floor(at.y * 40.0 + 2.0 * hash12(vec2(floor(at.y * 9.0), uSeed)));
          float a = hash12(vec2(row, uSeed));
          float b = hash12(vec2(row + 41.0, uSeed));
          float c = hash12(vec2(row + 97.0, uSeed));
          if (a < uTorn * 0.8) at.x += (b - 0.5) * 0.4 * uTorn;
          float from = 0.12 + 0.5 * b;
          if (c < uTorn * 0.34 && vAt.x > from && vAt.x < from + 0.08 + 0.3 * a) bar = vec4(c < uTorn * 0.17 ? ${colour(COLOURS.green)} : ${colour(COLOURS.red)}, 1.0);
          if (c > 1.0 - uTorn * 0.55) discard;
        }
        vec2 inside = step(vec2(0.002), at) * step(at, vec2(0.998));
        vec2 k = vec2(1.0, ${(1 / VARIANTS).toFixed(4)});
        vec2 uv = (vec2(0.0, ${(VARIANTS - 1).toFixed(1)} - uRow) + clamp(at, 0.002, 0.998)) * k;
        vec4 col = textureGrad(uSheet, uv, dFdx(vAt) * k, dFdy(vAt) * k) * inside.x * inside.y;
        // The crimson has glitter in it, thrown again every drawing.
        if (col.a > 0.95 && col.r > 0.85 && col.g < 0.06) {
          vec2 grain = at * vec2(${w.toFixed(2)}, ${h.toFixed(2)}) * 74.0;
          float fine = 1.0 - smoothstep(0.5, 1.1, max(fwidth(vAt.x) * ${(w * 74).toFixed(1)}, fwidth(vAt.y) * ${(h * 74).toFixed(1)}));
          float g = hash12(floor(grain) + uSeed * 3.0) * (0.86 + 0.14 * hash12(floor(grain / 9.0)));
          col.rgb = mix(col.rgb, vec3(1.0, 0.6, 0.75), step(0.93, g) * mix(0.3, 0.9, fine));
          col.rgb = mix(col.rgb, col.rgb * 0.5, step(0.84, g) * step(g, 0.93) * fine);
        }
        col = mix(col, bar, bar.a);
        if (col.a < 0.5) discard;
        gl_FragColor = col;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const quad = new THREE.PlaneGeometry(w, h).translate(x0 + w / 2, y0 + h / 2, 0);
  const capri = new THREE.Mesh(quad, material);
  capri.name = "capri_reach";
  capri.frustumCulled = false;
  capri.renderOrder = 7; // (before the rain)
  capri.visible = false;
  scene.add(capri);

  const [cx, cy, cz] = CROSSING.at;
  let here = false;
  let torn = 1;
  let before = null;
  let drawing = -1;
  return {
    d,
    capri,
    get here() {
      return here;
    },
    /** Once a frame. `held`: a camera has cut to them, so they are out. */
    update(on = true, held = false) {
      d.update(on);
      const t = shared.uTime.value;
      const dt = before === null ? 0 : Math.min(Math.max(t - before, 0), 0.1);
      before = t;
      const eye = shared.uCam.value;
      const [dx, dz] = [eye.x - cx, eye.z - cz];
      const far = Math.hypot(dx, dz);
      here = on && (held || far < (here ? GONE : NEAR));
      torn = reduced ? (here ? 0 : 1) : Math.min(1, Math.max(0, torn + (here ? -dt : dt) / 0.42));
      capri.visible = d.group.visible && torn < 1;
      if (!capri.visible) return;
      // Behind D from here, and out over the road.
      const [ux, uz] = [dx / (far || 1), dz / (far || 1)];
      capri.position.set(cx - ux * BEHIND, cy, cz - uz * BEHIND);
      capri.rotation.y = Math.atan2(ux, uz);
      capri.scale.x = -ux * CROSSING.road >= -0.12 ? 1 : -1; // (its right, seen from here, is (uz, -ux))
      const n = Math.floor(t / TWOS);
      if (n !== drawing) {
        drawing = n;
        uniforms.uSeed.value = n % 997;
        uniforms.uRow.value = reduced ? 0 : Math.floor(n / 5) % VARIANTS;
        uniforms.uTorn.value = reduced ? 0 : torn;
      }
    },
    dispose() {
      d.dispose();
      scene.remove(capri);
      quad.dispose();
      material.dispose();
      sheet.dispose();
      shared.uDee.value?.dispose();
      shared.uDee.value = null;
    },
  };
}
