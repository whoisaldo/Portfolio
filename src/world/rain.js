// src/world/rain.js: rain, in one draw, and when a heavy shower comes.
//
// A few thousand thin streaks (up to 9,000 on desktop, 3,000 on a phone) in
// a box that travels with the camera, each falling on its own phase and
// wrapping when it leaves, so the rain is always around the lens and never
// runs out. The positions live on the GPU: the frame loop only moves the
// box and the clock. A streak is a drop's path as the camera sees it, so a
// camera on the move adds its own speed: held still, the rain falls; on a
// fast flight it comes at the lens, drawn out and leaning the way the
// camera is going. The `wet` switch in env.js stops it with the reflections.
//
// In the drawn city (uCel, glsl.js) a streak is a stroke of flat pale paint
// with blunt square ends, in three sizes: many thin ones far off, fewer in
// the middle, a few thick ones by the lens, each its own number of pixels
// wide and each size covering more of what is behind it. They are drawn
// twelve times a second, as the show draws them, and sixty at speed. In the
// lit city of a phone they are thin light that takes the colour of the city
// where it is (the same spill map every surface reads).
//
// How hard it rains is one number (uRain in glsl.js): 0 is the light rain of
// any night, 1 a heavy shower, three times the strokes. What else a heavy
// shower brings is splash.js's.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { pot } from "./cel-paint.js";

const BOX = new THREE.Vector3(70, 34, 90);
// The share of the strokes that fall in light rain; in heavy, all of them.
const LIGHT = 0.34;
// Drawings a second, and the camera's speed (m/s) from which every frame is
// a new one.
const DRAWINGS = 12;
const RUNS = 6;
const f = (v) => v.toFixed(4);
export const pots = (hex) => `vec3(${pot(hex).map(f).join(", ")})`;

/** When a heavy shower comes, in seconds of free roam by night: the first,
 *  how long it takes to build, how long it lasts with that, how long it takes
 *  to die away, and how long from one's start to the next's. */
export const SHOWER = { first: 90, builds: 6, lasts: [60, 80], dies: 10, apart: [240, 300] };
/** How hard it rains by night: `hold` keeps it at "heavy", "light" or "dry". */
export function createWeather({ hold = null, reduced = false, dice = Math.random } = {}) {
  const between = ([a, b]) => a + (b - a) * dice();
  let t = 0;
  let from = SHOWER.first;
  let until = from + between(SHOWER.lasts);
  return {
    hold,
    /** `dt` seconds on: 1 in a heavy shower, 0 in light rain, -1 dry. */
    step(dt) {
      if (this.hold === "dry") return -1;
      if (reduced || this.hold === "light") return 0;
      if (this.hold === "heavy") return 1;
      t += dt;
      if (t >= until + SHOWER.dies) {
        from += between(SHOWER.apart);
        until = from + between(SHOWER.lasts);
      }
      return Math.max(0, Math.min(1, (t - from) / SHOWER.builds, 1 - (t - until) / SHOWER.dies));
    },
    /** The sky is as it was at the start. */
    clear() {
      t = 0;
      from = SHOWER.first;
      until = from + between(SHOWER.lasts);
    },
  };
}

/** What stands over each spot (cover.js), for a vertex shader: none until
 *  the scene sets it. */
export const coverUniforms = () => ({
  uCover: { value: null },
  uCoverBox: { value: new THREE.Vector4(0, 0, 0, 0) },
  uCoverScale: { value: new THREE.Vector2(0, 0) },
});
export const COVER = /* glsl */ `
  uniform sampler2D uCover;
  uniform vec4 uCoverBox;
  uniform vec2 uCoverScale;
  // The highest thing over a spot of the plan, in metres (-1000 off the map).
  float roofAt(vec2 xz) {
    vec2 at = vec2((xz.x - uCoverBox.x) * uCoverBox.z, (uCoverBox.y - xz.y) * uCoverBox.w);
    if (uCoverScale.y < 0.5 || at.x < 0.0 || at.y < 0.0 || at.x > 1.0 || at.y > 1.0) return -1000.0;
    return uCoverScale.x - texture2D(uCover, at).r * uCoverScale.y;
  }
`;
export const setCover = (uniforms, cover) => {
  uniforms.uCover.value = cover.texture;
  uniforms.uCoverBox.value.copy(cover.box);
  uniforms.uCoverScale.value.copy(cover.scale);
};

/** A stroke of flat paint from a to b in the world, `wide` pixels of a screen
 *  900 high across and square at both ends, on a card of one unit. Needs
 *  uViewHeight. False if it is behind the lens. */
export const STROKE = /* glsl */ `
  uniform float uViewHeight;
  varying vec2 vAt;
  varying vec2 vHalf;
  bool stroke(vec3 a, vec3 b, float wide) {
    vec4 ca = projectionMatrix * viewMatrix * vec4(a, 1.0);
    vec4 cb = projectionMatrix * viewMatrix * vec4(b, 1.0);
    if (min(ca.w, cb.w) < 0.3) {
      gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
      return false;
    }
    ca /= ca.w;
    cb /= cb.w;
    vec2 half_ = 0.5 * uViewHeight * vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0);
    vec2 d = (cb.xy - ca.xy) * half_;
    float l = length(d);
    vec2 along = l > 0.01 ? d / l : vec2(0.0, 1.0);
    float w = max(wide * uViewHeight / 900.0, 1.0);
    // (A drop coming straight at the lens is a square; half a pixel over all
    // round, for the edge.)
    vHalf = 0.5 * vec2(w, max(l, w));
    vAt = position.xy * (2.0 * vHalf + 1.0);
    vec2 px = along * vAt.y + vec2(along.y, -along.x) * vAt.x;
    gl_Position = mix(ca, cb, 0.5);
    gl_Position.xy += px / half_;
    return true;
  }
`;
export const STROKE_EDGE = /* glsl */ `
  varying vec2 vAt;
  varying vec2 vHalf;
  float strokeEdge() {
    vec2 e = clamp(vHalf + 0.5 - abs(vAt), 0.0, 1.0);
    return e.x * e.y;
  }
`;

// The drawn rain. Three sizes, by a stroke's number: the box it falls in, how
// far off it is seen, how long and how wide it is, and how much it covers
// (35, 60 and 90 % to the eye, over the night's streets).
const DRAWN_VERT = /* glsl */ `
  ${COMMON}
  ${COVER}
  ${STROKE}
  attribute vec4 aSeed;
  uniform vec3 uOrigin;
  uniform float uFall;
  uniform vec2 uWind;
  uniform float uSpeed;
  uniform float uOpacity;
  uniform vec3 uShelterMin;
  uniform vec3 uShelterMax;
  uniform vec3 uCamVel;
  varying float vA;
  varying float vHang;
  void main() {
    int n = gl_InstanceID % 64;
    vec3 box = vec3(84.0, 34.0, 84.0);
    vec2 band = vec2(17.0, 60.0);
    vec3 look = vec3(0.5, 1.5, 0.26);
    if (n < 3) {
      box = vec3(16.0, 10.0, 16.0);
      band = vec2(2.2, 8.0);
      look = vec3(0.2, 4.2, 0.85);
    } else if (n < 18) {
      box = vec3(30.0, 18.0, 30.0);
      band = vec2(7.0, 19.0);
      look = vec3(0.32, 2.4, 0.5);
    }
    // (The Sandevistan, sandevistan.js: 0 the rain falls, 1 it hangs.)
    float hang = clamp((uOpacity - 1.0) / 5.0, 0.0, 1.0);
    float speed = uSpeed * aSeed.w;
    vec3 p = aSeed.xyz * box;
    p.y -= uFall * speed;
    p.xz += uWind * uFall * aSeed.w;
    // (Next to none of it under the ground or behind the lens.)
    vec3 look_ = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
    vec3 middle = uOrigin + look_ * vec3(0.42, 0.3, 0.42) * box;
    middle.y = max(middle.y, box.y * 0.5 - 1.0);
    p = mod(p - middle + box * 0.5, box) - box * 0.5 + middle;
    vec3 rel = vec3(uWind.x, -speed, uWind.y) - uCamVel * (1.0 - hang);
    float rs = max(length(rel), 1e-3);
    float longer = clamp(rs / speed, 1.0, 2.6);
    float h = fract(aSeed.w * 91.7 + aSeed.x * 13.0);
    vec3 way = rel / rs * look.x * (0.65 + 0.7 * h) * longer * mix(1.0, 0.45, hang) * 0.5;
    float depth = -(viewMatrix * vec4(p, 1.0)).z;
    vec3 inside = step(uShelterMin, p) * step(p, uShelterMax);
    vA = min(look.z * (1.0 + 0.8 * hang), 0.95);
    vHang = hang;
    if (depth < band.x || depth > band.y || inside.x * inside.y * inside.z > 0.5 || p.y < roofAt(p.xz) - 0.25
        || !stroke(p - way, p + way, look.y * (0.8 + 0.4 * h) * (1.0 + 0.9 * hang))) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
  }
`;
const DRAWN_FRAG = /* glsl */ `
  ${STROKE_EDGE}
  uniform float uAmber; // (D's: takeover.js)
  varying float vA;
  varying float vHang;
  void main() {
    float a = strokeEdge();
    vec3 c = mix(${pots("#cfe6ea")}, ${pots("#ffb52e")}, uAmber);
    if (vHang > 0.0) {
      // Hanging, a drop is cut to a facet: two flat faces and pointed ends.
      float k = abs(vAt.y) / vHalf.y;
      a *= mix(1.0, clamp(vHalf.x * (1.25 - 1.15 * k) + 0.5 - abs(vAt.x), 0.0, 1.0), vHang);
      if (vAt.x > vAt.y * vHalf.x / vHalf.y * 0.4) c = mix(c, ${pots("#5f93a0")}, vHang);
    }
    gl_FragColor = vec4(c, a * vA);
  }
`;

export function createRain(scene, shared, { count = 6000, reduced = false } = {}) {
  const base = new THREE.PlaneGeometry(1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = base.index;
  geometry.setAttribute("position", base.attributes.position);
  geometry.setAttribute("uv", base.attributes.uv);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    seeds[i * 4] = Math.random();
    seeds[i * 4 + 1] = Math.random();
    seeds[i * 4 + 2] = Math.random();
    seeds[i * 4 + 3] = 0.7 + Math.random() * 0.6;
  }
  geometry.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 4));
  geometry.instanceCount = count;

  const drawn = shared.uCel.value > 0;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...shared,
      uBox: { value: BOX.clone() },
      uOrigin: { value: new THREE.Vector3() },
      uFall: { value: 0 },
      uWind: { value: drawn && reduced ? new THREE.Vector2() : new THREE.Vector2(-1.4, 0.6) },
      uOpacity: { value: 1 },
      // A box it does not rain in (the garage, from inside). Empty by default.
      uShelterMin: { value: new THREE.Vector3(1, 1, 1) },
      uShelterMax: { value: new THREE.Vector3(0, 0, 0) },
      ...coverUniforms(),
      // (The drawn rain's: metres a second, and none of the wind's lean.)
      uSpeed: { value: reduced ? 3 : 11 },
      uViewHeight: { value: 900 },
      // The camera's velocity, m/s, damped (world-scene.js).
      uCamVel: { value: new THREE.Vector3() },
    },
    vertexShader: drawn ? DRAWN_VERT : /* glsl */ `
      ${COMMON}
      attribute vec4 aSeed;
      uniform vec3 uBox;
      uniform vec3 uOrigin;
      uniform float uFall;
      uniform vec2 uWind;
      uniform vec3 uShelterMin;
      uniform vec3 uShelterMax;
      uniform sampler2D uCover;
      uniform vec4 uCoverBox;
      uniform vec2 uCoverScale;
      uniform float uViewHeight;
      uniform vec3 uCamVel;
      varying float vA;
      varying vec3 vCol;
      varying vec2 vUv;
      void main() {
        float speed = 11.0 * aSeed.w;
        // Wrap each drop inside a box that follows the camera.
        vec3 p = vec3(aSeed.x, aSeed.y, aSeed.z) * uBox;
        p.y -= uFall * speed;
        p.xz += uWind * uFall * aSeed.w;
        p = mod(p - uOrigin + uBox * 0.5, uBox) - uBox * 0.5 + uOrigin;
        // Its path as the camera sees it: the fall, less the camera's own
        // velocity. Held still, that is the fall; flying, it comes at the
        // lens, longer as the camera's speed adds to it (up to seven
        // times), and fainter, as the shutter spreads the same light
        // further.
        vec3 rel = vec3(uWind.x, -speed, uWind.y) - uCamVel;
        float rs = max(length(rel), 1e-3);
        vec3 vel = rel / rs;
        float stretch = clamp(rs / speed, 1.0, 7.0);
        float len = (0.28 + 0.3 * aSeed.w) * stretch;
        // A drop that would draw nothing (all of it nearer than the band
        // the rain is seen in or further than it, the streak's own length to
        // spare, or in the shelter) is put off the screen whole: the same
        // picture, without rasterising a quad of black, which right at the
        // lens or inside the garage is most of the screen.
        float depth0 = -(viewMatrix * vec4(p, 1.0)).z;
        vec3 inside = step(uShelterMin, p) * step(p, uShelterMax);
        // Under a deck, an awning, a bridge, or inside a wall: the highest
        // thing over this spot is above the drop.
        vec2 cuv = vec2((p.x - uCoverBox.x) * uCoverBox.z, (uCoverBox.y - p.z) * uCoverBox.w);
        float roof = uCoverScale.x - texture2D(uCover, cuv).r * uCoverScale.y;
        float under = step(p.y, roof - 0.25) * step(0.0, cuv.x) * step(cuv.x, 1.0) * step(0.0, cuv.y) * step(cuv.y, 1.0) * step(0.5, uCoverScale.y);
        if (depth0 < 3.0 - len || depth0 > 44.0 + len || inside.x * inside.y * inside.z > 0.5 || under > 0.5) {
          gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
          vA = 0.0;
          vCol = vec3(0.0);
          vUv = uv;
          return;
        }
        // A streak along the fall, a hair wide, facing the camera, as long
        // as a cinema shutter sees a drop fall. Never thinner than about a
        // pixel on screen (a thinner one sparkles as it crosses pixels):
        // widened to that, and fainter for it.
        vec3 toCam = normalize(uCam - p);
        vec3 side = normalize(cross(vel, toCam) + vec3(1e-5, 0.0, 0.0));
        float dist0 = max(length(uCam - p), 0.1);
        float pixel = dist0 * 2.0 / (projectionMatrix[1][1] * uViewHeight);
        float width = max(0.0035, pixel * 1.1);
        vec3 wp = p + side * position.x * width + vel * position.y * len;
        vec4 mv = viewMatrix * vec4(wp, 1.0);
        gl_Position = projectionMatrix * mv;
        float dist = -mv.z;
        // A drop widened to a pixel is dimmed by as much, so the far rain
        // keeps its weight; the drops right at the lens (a metre or two,
        // a hand's width long on screen) are left out.
        vA = smoothstep(3.0, 6.5, dist) * (1.0 - smoothstep(24.0, 44.0, dist)) * min(1.0, 0.007 / width) * inversesqrt(stretch);
        // The light it falls through: the city's haze, the street's light
        // under it, and the lamps round it.
        // (The street's colour reaches a drop only near the street: high
        // over a roof or far from any sign the rain is the night's own cool
        // grey, not pink.)
        vCol = vec3(0.15, 0.16, 0.2) + uHazeColor * 0.16 + spillAt(p) * 1.9 * exp(-max(p.y - 5.0, 0.0) * 0.22) + lampsAt(p, toCam) * 2.0;
        vUv = uv;
      }
    `,
    fragmentShader: drawn ? DRAWN_FRAG : /* glsl */ `
      uniform float uOpacity;
      varying float vA;
      varying vec3 vCol;
      varying vec2 vUv;
      void main() {
        float fade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.6, vUv.y);
        gl_FragColor = vec4(vCol * vA * fade * 0.62 * uOpacity, 1.0);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: drawn ? THREE.NormalBlending : THREE.AdditiveBlending,
  });
  material.name = "rain";
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 8;
  mesh.name = "rain";
  scene.add(mesh);

  let fall = 0;
  let share = 1;
  const vel = material.uniforms.uCamVel.value;
  const was = new THREE.Vector3(NaN);
  const step = new THREE.Vector3();
  return {
    mesh,
    /** Once a frame: `dt` the city's own seconds, `heavy` 0 to 1. */
    update(dt, camera, on, heavy = 0) {
      mesh.visible = on;
      if (!on) return;
      if (!reduced || drawn) fall += dt;
      if (drawn) geometry.instanceCount = Math.round(count * share * (LIGHT + (1 - LIGHT) * heavy));
      material.uniforms.uFall.value = drawn && !reduced && vel.length() < RUNS ? Math.floor(fall * DRAWINGS) / DRAWINGS : fall;
      material.uniforms.uOrigin.value.copy(camera.position);
    },
    /** The camera's velocity this frame (m/s), for the streaks' lean; with
     *  none given, the drawn rain works it out from where the camera was
     *  `dt` seconds ago (a cut is no speed). */
    setCameraVelocity(v, camera, dt) {
      if (v || !drawn || reduced) vel.copy(v ?? step.set(0, 0, 0));
      else if (dt > 0) {
        step.subVectors(camera.position, was).divideScalar(dt);
        const fast = step.length();
        if (!(fast < 200)) vel.set(0, 0, 0);
        else vel.lerp(step, 1 - Math.exp(-dt * 8));
      }
      was.copy(camera.position);
    },
    /** The drawing buffer's height in pixels, for the streaks' width. */
    setViewHeight(h) {
      material.uniforms.uViewHeight.value = h;
    },
    /** Keep the rain out of a box (min, max: Vector3). */
    setShelter(min, max) {
      material.uniforms.uShelterMin.value.copy(min);
      material.uniforms.uShelterMax.value.copy(max);
    },
    /** What stands over each spot of ground (cover.js). */
    setCover(cover) {
      setCover(material.uniforms, cover);
    },
    setCount(n) {
      share = Math.min(1, n / count);
      geometry.instanceCount = Math.round(count * share);
    },
    dispose() {
      scene.remove(mesh);
      geometry.dispose();
      base.dispose();
      material.dispose();
    },
  };
}
