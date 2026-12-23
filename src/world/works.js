// src/world/works.js: the works street, the south street through Santo
// Domingo: pipe bridges over the road, a chimney and two tanks against the
// sky, a noodle stall with people at it, a car on blocks, scrap, and the
// sodium lamps' pools on the ground (works-model.js, works-places.js).
//
// Flat paint, two values and a half tone between: a face is in a lamp's light
// or out of it, its edge torn as a brush leaves it. Two draws, two materials:
// all that is solid, and all that glows or smokes.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { pot } from "./cel-paint.js";
import { letter } from "./letters.js";
import { INKS, KINDS, worksModel } from "./works-model.js";
import { BRIDGES, CABINETS, CLEAR, HUT, LAMP_EVERY, LAMP_ROWS, RUN, STACK, STALL } from "./works-places.js";

/** Whether any of it can be seen from (x, z): from its own street, from the
 *  crossing at its west end on, or from the yards either side. The avenue,
 *  where the film and the page go, never draws it. */
export const seenFrom = (x, z) => (x > 62 && x < 640 && z > -34 && z < 40) || (x > 140 && x < 470 && z > -130 && z < 90);

const vec = (c) => `vec3(${c.map((v) => v.toFixed(5)).join(", ")})`;
const ink = (hex) => vec(pot(hex));
const linear = (hex) => new THREE.Color(hex).toArray();
const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const inks = Object.values(INKS);
const table = (name, of) => `const vec3 ${name}[${inks.length}] = vec3[](${inks.map(of).join(", ")});`;
const [SX, SZ] = STALL.at;

const NOISE = /* glsl */ `
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), f.x), f.y);
  }
  float in_(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }
`;

const solidMaterial = (uniforms) => new THREE.ShaderMaterial({
  name: "works",
  uniforms,
  vertexShader: /* glsl */ `
    attribute vec4 aInk;
    uniform float uTime;
    uniform float uMotion;
    varying vec3 vWorld;
    varying vec3 vN;
    flat varying ivec2 vInk;
    void main() {
      vec3 p = position;
      vInk = ivec2(aInk.xy + 0.5);
      float t = uTime * uMotion;
      // Somebody shifts their weight; the stall's valance stirs.
      if (vInk.y == ${K.person}) {
        float up = max(p.y - 0.7, 0.0);
        p.x += sin(t * 0.9 + aInk.z * 2.1) * 0.022 * up;
        p.z += sin(t * 0.63 + aInk.z * 3.7) * 0.03 * up;
        p.y += sin(t * 1.7 + aInk.z * 1.3) * 0.006 * up;
      } else if (vInk.y == ${K.cloth}) {
        p.z += sin(t * 1.9 + p.x * 2.3) * 0.05 * clamp(2.72 - p.y, 0.0, 0.5) * 2.0;
      }
      vWorld = p;
      vN = normal;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    ${COMMON}
    varying vec3 vWorld;
    varying vec3 vN;
    flat varying ivec2 vInk;
    ${table("DAY", ([day]) => vec(linear(day)))}
    ${table("DIM", ([, dim]) => ink(dim))}
    ${table("LIT", ([, , lit]) => ink(lit))}
    ${NOISE}
    float every(float x, float step_) { return abs(fract(x / step_ + 0.5) - 0.5) * step_; }
    // How much of a lamp at \`at\` falls on a face.
    float from(vec3 at, vec3 n, float reach) {
      vec3 to = at - vWorld;
      float d = length(to);
      return max(dot(n, to / d), 0.0) / (1.0 + d * d / (reach * reach));
    }
    void main() {
      int k = vInk.y;
      vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
      vec3 p = vWorld;
      float torn = noise(p.xz * 1.3 + p.y * 1.7) * 0.6 + noise(p.zy * 4.3 + p.x * 3.1) * 0.4;
      // The nearest lamp of each row, what hangs under the nearest bridge, the
      // stall's own tube, and the sky glow from over the town.

      float light = 0.0;
      ${LAMP_ROWS.map(({ from, z }) => `light = max(light, from(vec3(${from.toFixed(1)} + ${LAMP_EVERY.toFixed(1)} * floor((p.x - ${from.toFixed(1)}) / ${LAMP_EVERY.toFixed(1)} + 0.5), 7.0, ${z.toFixed(1)}), n, 7.5));`).join("\n      ")}
      ${BRIDGES.map(({ x }) => `light = max(light, 0.9 * max(from(vec3(${x.toFixed(1)}, ${(CLEAR - 0.2).toFixed(2)}, -3.0), n, 5.0), from(vec3(${x.toFixed(1)}, ${(CLEAR - 0.2).toFixed(2)}, 5.0), n, 5.0)));`).join("\n      ")}
      float own = from(vec3(${SX.toFixed(2)}, 2.45, ${(SZ - 0.1).toFixed(2)}), n, 2.6);
      if (distance(p.xz, vec2(${SX.toFixed(2)}, ${SZ.toFixed(2)})) < 4.2) light = max(light, own * 1.4);
      // (Across the road, the lamp over the substation's cabinets.)
      if (p.x > 350.0 && p.z > 14.0) light = max(light, 1.5 * from(vec3(${CABINETS.at[0].toFixed(1)}, 3.3, ${(CABINETS.at[1] - 2.2).toFixed(2)}), n, 2.4));
      float glow = max(dot(n, normalize(vec3(-0.55, 0.35, 0.25))), 0.0) * 0.17 * smoothstep(5.0, 14.0, p.y);
      light = max(light, glow) + (torn - 0.5) * 0.09;
      float lit = in_(0.21 - light);
      float half_ = in_(0.1 - light);
      int i = vInk.x;
      vec3 day = DAY[i];
      vec3 col = mix(mix(DIM[i], mix(DIM[i], LIT[i], 0.34), half_), LIT[i], lit);
      float w = max(fwidth(p.x) + fwidth(p.y) + fwidth(p.z), 0.002) * 0.6;
      float fine = 1.0 - smoothstep(0.03, 0.1, w);
      // What is painted on it: a tone over what is there, by day as by night.
      float tone = 1.0;
      vec3 over = vec3(1.0);
      if (k == ${K.worn}) {
        // Rain has run down it, and it has flaked.
        float run = noise(vec2((p.x + p.z) * 2.6, p.y * 0.32));
        tone = mix(1.0, 0.66, step(0.66, run)) * mix(1.0, 0.7, step(0.74, torn));
        over = mix(vec3(1.0), vec3(1.0, 0.62, 0.42), step(0.7, noise(vec2((p.x - p.z) * 1.9, p.y * 1.1) + 9.0)));
      } else if (k == ${K.hazard}) {
        float s = every(p.x + p.y + p.z, 0.72);
        tone = mix(1.0, 0.16, in_(s - 0.18));
        tone = mix(tone, 0.55, step(0.72, torn));
      } else if (k == ${K.ribbed}) {
        float u = abs(n.y) > 0.5 || abs(n.z) > 0.7 ? p.x : p.z;
        tone = mix(1.0, 0.68, in_(every(u, 0.24) - 0.05) * fine) * mix(1.0, 0.76, step(0.68, noise(vec2(u * 1.4, p.y * 0.4))));
      } else if (k == ${K.bands}) {
        // The chimney: red and cream by turns to its top, soot down from it.
        float band = step(0.5, fract((p.y - 2.0) / 8.4));
        over = p.y > 18.0 ? mix(vec3(1.0), vec3(0.86, 0.2, 0.14), band) : vec3(0.78, 0.74, 0.7);
        tone = mix(1.0, 0.5, step(${(STACK.tall - 7).toFixed(1)} + 6.0 * noise(vec2(atan(n.x, n.z) * 3.0, 2.0)), p.y));
        tone *= mix(1.0, 0.82, in_(every(p.y, 2.1) - 0.05) * fine);
      } else if (k == ${K.plates}) {
        // The round tank: its seams, a stripe about its middle, rust below.
        float lon = atan(n.z, n.x);
        float seam = min(every(p.y, 1.66), every(lon, 0.5236) * 5.0 * length(n.xz));
        tone = mix(1.0, 0.7, in_(seam - 0.035) * fine);
        over = mix(vec3(1.0), vec3(0.86, 0.3, 0.16), in_(abs(p.y - 10.6) - 0.42));
        over = mix(over, vec3(0.8, 0.45, 0.28), step(p.y + 2.2 * noise(vec2(lon * 5.0, 1.0)), 7.6));
      }
      col *= over * tone;
      float glows = 0.25;
      float sun = sunOut(p);
      if (k == ${K.lit}) {
        glows = 1.0;
      } else if (sun > 0.0) {
        col = mix(col, sunKept(day * over * mix(1.0, tone, 0.8), p), sun);
      }
      col = cityFog(col, p, glows);
      // (The people are warm to whoever looks for that: body-heat.js.)
      gl_FragColor = vec4(col, k == ${K.person} ? 0.62 : 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

/** The stall's sign, in tube: red is the tube, green its hot middle. */
function drawSign() {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [512, 96];
  const c = canvas.getContext("2d", { willReadFrequently: true });
  for (const [w, style] of [[2.3, "rgba(150, 34, 10, 0.45)"], [1.15, "#ff6a24"], [0.42, "#ffe2b0"]]) {
    c.strokeStyle = style;
    letter(c, "NOODLES", 256, 48, 470, 60, 1.25, w);
  }
  return canvas;
}

// What glows or smokes: [kind, seed]. A pool of light on the ground, the
// sign, a lamp's bulb, steam that climbs from a place, the chimney's smoke.
const [POOL, SIGN, BULB, STEAM, SMOKE] = [0, 1, 2, 3, 4];
function glowList() {
  const list = [];
  LAMP_ROWS.forEach(({ from, z }, row) => {
    for (let x = from + (row ? 0 : 30); x < 425; x += LAMP_EVERY) list.push({ kind: POOL, seed: x * 0.37 + row, at: [x, 0.035, z + (row ? 0.4 : -0.4)], size: [13, 8.2] });
  });
  for (const { x } of BRIDGES) for (const z of [-3, 5]) list.push({ kind: POOL, seed: x + z, at: [x, 0.03, z], size: [6.4, 5.6] });
  list.push({ kind: POOL, seed: 3, at: [SX, 0.19, SZ - 1.7], size: [7.4, 3.3] });
  list.push({ kind: SIGN, seed: 0, at: [SX, 3.34, SZ - 0.64], size: [3.3, 0.62] });
  for (const { x } of BRIDGES) for (const z of [-3, 5]) list.push({ kind: BULB, seed: 0, at: [x, CLEAR - 0.16, z], size: [2.6, 2.6] });
  for (const s of [-1, 1]) list.push({ kind: BULB, seed: 0, at: [SX + s * 2.5, 2.15, SZ - 1.2], size: [1.5, 1.5] });
  list.push({ kind: POOL, seed: 5, at: [HUT.at[0], 0.19, HUT.at[1] - 2.3], size: [5.4, 3.2] });
  list.push({ kind: POOL, seed: 8, at: [CABINETS.at[0], 0.19, CABINETS.at[1] - 1.9], size: [8.6, 4.4] });
  list.push({ kind: BULB, seed: 0, at: [CABINETS.at[0], 3.3, CABINETS.at[1] - 1.25], size: [2.2, 2.2] });
  const puffs = (kind, n, at, size) => { for (let i = 0; i < n; i++) list.push({ kind, seed: i / n, at, size }); };
  puffs(STEAM, 5, [SX - 1.1, 1.6, SZ + 0.3], [0.9, 1.5]);
  puffs(STEAM, 6, [BRIDGES[0].x - 0.6, CLEAR + 1.5, 3.4], [1.7, 3.4]);
  puffs(STEAM, 5, [RUN.x[0] + 7, 2.9, RUN.z + 0.3], [1.3, 2.6]);
  puffs(STEAM, 6, [BRIDGES[1].x, CLEAR + 5.6, 4.6], [1.5, 4.0]);
  puffs(SMOKE, 9, [STACK.at[0], STACK.tall + 0.6, STACK.at[1]], [5.4, 26]);
  return list;
}

function glowMesh(list, uniforms) {
  const data = { position: [], aMid: [], aWhat: [] };
  const index = [];
  list.forEach(({ kind, seed, at, size }, i) => {
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      data.position.push(a, b, 0);
      data.aMid.push(...at);
      data.aWhat.push(kind, seed, ...size);
    }
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  for (const [name, n] of [["position", 3], ["aMid", 3], ["aWhat", 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data[name], n));
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    name: "works_glow",
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */ `
      attribute vec3 aMid;
      attribute vec4 aWhat;
      uniform float uTime;
      uniform float uMotion;
      varying vec2 vC;
      varying vec3 vWorld;
      flat varying int vKind;
      varying vec3 vPuff; // (its seed, how old it is 0 to 1, and which)
      void main() {
        vC = position.xy;
        vKind = int(aWhat.x + 0.5);
        vPuff = vec3(aWhat.y, 0.0, aMid.x);
        vec3 p = aMid;
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        if (vKind == ${POOL}) {
          p.xz += position.xy * vec2(0.5, -0.5) * aWhat.zw;
        } else if (vKind == ${SIGN}) {
          p.xy += position.xy * vec2(-0.5, 0.5) * aWhat.zw;
        } else if (vKind == ${BULB}) {
          p += (right * position.x + up * position.y) * 0.5 * aWhat.z;
        } else {
          // A puff is born small, swells, climbs and leans on the wind.
          float slow = vKind == ${SMOKE} ? 0.045 : 0.2;
          float age = fract(uTime * uMotion * slow + aWhat.y);
          vPuff.y = age;
          float r = aWhat.z * (0.3 + 0.7 * sqrt(age));
          p.y += aWhat.w * (vKind == ${SMOKE} ? pow(age, 0.7) * 0.62 : age);
          p.x += aWhat.w * age * age * (vKind == ${SMOKE} ? 1.1 : 0.3) + sin(aWhat.y * 41.0 + age * 5.0) * r * 0.22;
          p += (right * position.x + up * position.y) * r;
        }
        vWorld = p;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform sampler2D uSheet;
      uniform float uMotion;
      varying vec2 vC;
      varying vec3 vWorld;
      flat varying int vKind;
      varying vec3 vPuff;
      ${NOISE}
      void main() {
        float sun = sunOut(vWorld);
        float night = 1.0 - sun * mix(1.0, 0.45, duskOf());
        vec4 col = vec4(0.0); // (premultiplied)
        float own = 1.0;
        if (vKind == ${POOL}) {
          // Ragged as a brush leaves it, broken once more at its rim.
          vec2 w = vWorld.xz;
          float torn = noise(w * 0.9 + vPuff.x) * 0.32 + noise(w * vec2(1.6, 5.2)) * 0.18 + noise(w * vec2(3.0, 15.0)) * 0.07;
          float d = length(vC) + torn - 0.3;
          float a = max(in_(d - 0.42) * 0.5, in_(d - 0.76) * 0.26) * night;
          vec3 c = mix(${ink("#d9771c")}, ${ink("#f3a13a")}, in_(d - 0.42));
          col = vec4(c * a, a * 0.8);
          own = 0.7;
        } else if (vKind == ${SIGN}) {
          vec4 s = texture2D(uSheet, vC * 0.5 + 0.5);
          // One letter of it is on its way out: it dulls, slowly, now and then.
          float letter_ = floor((vC.x * 0.5 + 0.5) * 7.0);
          float dull = letter_ == 4.0 ? smoothstep(0.6, 0.68, noise(vec2(uTime * uMotion * 0.8, 3.0))) : 0.0;
          col = s * vec4(vec3(mix(1.0, 0.3, dull)), 1.0);
          col = mix(col, vec4(${ink("#c8502a")}, 1.0) * smoothstep(0.55, 0.75, s.r), sun * (1.0 - 0.7 * duskOf()));
        } else if (vKind == ${BULB}) {
          float r = length(vC);
          float a = pow(clamp(1.0 - r, 0.0, 1.0), 2.0) * 0.6 * night;
          col = vec4(${ink("#ffb04a")} * a, a * 0.5);
        } else {
          // Steam and smoke: a lump in two flat tones, eaten away from its rim
          // as it ages, lit from the street under it.
          float age = vPuff.y;
          vec2 q = vC * 1.6 + vPuff.x * 17.0 + vPuff.z;
          float lump = length(vC) + (noise(q * 1.5 - vec2(0.0, age * 2.0)) - 0.5) * 0.7 + (noise(q * 4.0) - 0.5) * 0.24;
          float gone = mix(0.7, -0.12, smoothstep(0.35, 1.0, age));
          float body = in_(lump - gone);
          bool smoke = vKind == ${SMOKE};
          float under = in_(vC.y + 0.1 + (noise(q * 2.1) - 0.5) * 0.6);
          vec3 c = smoke ? mix(${ink("#33241d")}, ${ink("#6b4124")}, under) : mix(${ink("#7a5a3c")}, ${ink("#c98f52")}, under);
          vec3 day = smoke ? mix(${ink("#8f9a94")}, ${ink("#66726f")}, under) : mix(${ink("#eef0e4")}, ${ink("#c4cfc8")}, under);
          c = mix(c, day * mix(vec3(1.0), vec3(0.9, 0.62, 0.48), duskOf()), sun);
          float a = body * (smoke ? 0.86 : 0.42) * smoothstep(0.0, 0.08, age);
          col = vec4(c * a, a);
          own = 0.3;
        }
        if (col.a < 0.004) discard;
        vec3 foggy = cityFog(col.rgb / max(col.a, 1e-3), vWorld, own);
        gl_FragColor = vec4(mix(col.rgb, foggy * col.a, smoothstep(40.0, 90.0, distance(uCam, vWorld))), col.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = 2;
  return mesh;
}

export function createWorks(scene, shared, { reduced = false } = {}) {
  const sheet = new THREE.CanvasTexture(drawSign());
  sheet.colorSpace = THREE.SRGBColorSpace;
  sheet.premultiplyAlpha = true;
  sheet.anisotropy = 8;
  const uMotion = { value: reduced ? 0 : 1 };
  const solid = new THREE.Mesh(worksModel(), solidMaterial({ ...shared, uMotion }));
  const lit = glowMesh(glowList(), { ...shared, uSheet: { value: sheet }, uMotion });
  const meshes = [solid, lit];
  for (const mesh of meshes) {
    mesh.name = mesh.material.name;
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    scene.add(mesh);
  }
  return {
    meshes,
    casts: [solid.geometry], // (in the sun: daylight.js)
    update(here = true) {
      const near = here && seenFrom(shared.uCam.value.x, shared.uCam.value.z);
      for (const mesh of meshes) mesh.visible = near;
    },
    dispose() {
      for (const mesh of meshes) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      sheet.dispose();
    },
  };
}
