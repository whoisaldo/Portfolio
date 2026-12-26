// src/world/car.js: Ali's S4, driving the city.
//
// The same GLB and the same rig as the garage and the intro
// (src/three/car, src/three/drift): wheels that spin about X, knuckles that
// steer about Y, the drift's glows, beams and headlight pools. What is new
// here is where it goes.
//
// For most of the page the car lives on one road through the districts,
// from the hero's curb to the garage bay (road_spline in the kit, sampled
// every metre). Its distance along that road is a damped function of the
// stage position: each shot names where the car waits (src/data/world.js),
// a flight between two shots eases the goal from one stop to the next, a
// little ahead of the camera so the car leads, and the car follows the goal
// with the same exponential smoothing as the camera. So scroll is the
// throttle, literally: read slowly and the car creeps up the road, flick
// through a section and it covers the distance the camera does, and it
// eases into every stop because the goal does. Scrolling back up puts it in
// reverse. The front wheels steer by the road's curvature (the bicycle
// model: atan(wheelbase * k)), the tail lights brighten while it slows, and
// two white lamps come on while it backs up. It never drifts: the drift is
// the intro's.
//
// During the intro the car belongs to the song clock instead: the drift's
// own path for the first 3.8 seconds after the drop, then the parking curve
// (src/three/drift/path.js) from where the drift ends onto the road, braking
// to rest at the curb mark the hero shot wants. If the reader is quick and
// the intro hands over while the car is still rolling, it finishes parking
// on the page's clock, then takes the road.
//
// In the braindance's free roam (src/braindance/roam) the car belongs to
// the player: `free` puts it wherever the simulation has it, off the road's
// line and up the ramp, with the same wheels, lamps, shadow and light.
//
// The car is the only thing in the city lit by three.js lights: the lights
// the drift used and a night street to reflect (nightEnvironment), with the
// sky light tinted by the city's own light where the car is (the same spill
// map every surface reads), so it goes pink under the pink signs and cyan in
// the bay. The drift's two coloured rims are a stage light for one camera;
// on the road they come down to a glint, or a car parked with its back to
// the hero shot flares at the lens.
//
// Inside the garage the room lights it instead (src/world/garage-lighting.js:
// a fixed rig over the two bays and the workshop's own reflections). Its
// road light and night street fade out as it comes through the door, by
// where it actually is, so the page, the braindance's recording and its free
// roam hand over alike. Parked in its bay, the car the garage inspects
// (src/world/garage-cars.js: the same model, hood and engine bay kept)
// takes the road's car's place: one car, one transform, its lamps and
// shadow, drawn as one or the other.
import * as THREE from "three";
import { createObject } from "../three/car/object.js";
import { createContactShadow } from "../three/car/street-contact.js";
import { PARK_FROM, clamp, poseAt, parkingCurve, coastToStop } from "../three/drift/path.js";
import { createLamps, createGroundLight } from "../three/drift/lamps.js";
import { createRig, createDrift } from "../three/drift/rig.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { SHOTS } from "../data/world.js";
import { createGarageLighting, fixturesFrom, GARAGE_LIGHT_LOOK, scopeCarLighting } from "./garage-lighting.js";
import { slimSteps } from "../three/car/slim.js";
import { createAfterimages } from "./sandevistan.js";
import { createInkMarks, runUp } from "./intro-camera.js";
import { IGNITION } from "../lib/cues.js";
import { toFloat } from "./merge.js";
import { createCarLines } from "./car-lines.js";
import { RIDERS, createRiders } from "./heroes-car.js";
import { ROAD_SPEED } from "./road.js";
import { askedFor, whenMade } from "./programs.js";

const FOLLOW = 4; // 1/s: how closely the car follows its goal
const VMAX = 160; // m/s: the most a single frame may ask of it
const LEAD = 0.72; // the car reaches the next stop by this much of a flight

const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * The car as the wet road's mirror needs it: its body, its glasshouse and
 * its four wheels as boxes in the car's own space, in its own paint, glass
 * and rubber, lit by its lights, one draw. The mirror smears everything
 * long down the road and nothing finer than the car's outline survives it;
 * the whole car was eighty thousand triangles drawn to be blurred.
 */
function mirrorStandIn(car, rig) {
  car.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(car);
  const size = bounds.getSize(new THREE.Vector3());
  const mid = bounds.getCenter(new THREE.Vector3());
  const tone = (pattern, fallback) => {
    let found = null;
    car.traverse((o) => {
      if (!found && o.isMesh && !Array.isArray(o.material) && pattern.test(o.material.name)) found = o.material;
    });
    const c = new THREE.Color(fallback);
    if (found?.color) c.copy(found.color).multiplyScalar(1 - 0.55 * (found.metalness ?? 0));
    return c;
  };
  const paint = tone(/^S4_metallic_grey/, 0x2a2d31);
  const glass = tone(/^S4_tinted_glass/, 0x0a0d10);
  const rubber = tone(/^S4_tyre_rubber/, 0x141518);
  const parts = [];
  const add = (w, h, d, x, y, z, color) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.deleteAttribute("uv");
    g.translate(x, y, z);
    const n = g.attributes.position.count;
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) color.toArray(c, i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    parts.push(g);
  };
  const y0 = bounds.min.y;
  add(size.x * 0.9, size.y * 0.52, size.z * 0.98, mid.x, y0 + size.y * 0.4, mid.z, paint);
  add(size.x * 0.72, size.y * 0.34, size.z * 0.5, mid.x, y0 + size.y * 0.83, mid.z - size.z * 0.04, glass);
  const at = new THREE.Vector3();
  for (const wheel of rig.wheels) {
    car.worldToLocal(wheel.getWorldPosition(at));
    add(0.26, rig.radius * 2, rig.radius * 2, at.x, at.y, at.z, rubber);
  }
  const geometry = mergeGeometries(parts, false);
  parts.forEach((g) => g.dispose());
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.name = "car_mirror";
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "car_mirror";
  return mesh;
}

/**
 * What the car's paint and glass reflect: the street at night. A black room
 * with the city's neon in it as long thin strips, pink along one side and
 * cyan along the other at sign height, sodium amber low ahead and behind, a
 * cold tube far off, two thin tubes overhead to draw a line down the roof
 * and the hood, and above them the dim violet of the clouds the city lights.
 * A studio (three's RoomEnvironment) gave it grey walls and white softboxes
 * to reflect, which blew its roof and hood out to white.
 */
/**
 * The S4's pictured parts that are the same physical program but for what
 * one of them has and another lacks (a clearcoat, an emissive map) given
 * it, so that they are one program: ANGLE's Metal backend keeps 96 render
 * pipelines a frame and makes every one again past that (see Baked in
 * props.js), and the car was seven of the city's. What each is given draws
 * nothing it did not: a clearcoat of 1e-10 takes out of the light under it
 * and adds of its own a ten-billionth, under float32's rounding of either;
 * an emissive map under a black emissive is multiplied by that black (its
 * own map stands in for one). And as one vertex layout, plain floats, as
 * the merged parts are: a quantized part's numbers made what the GPU makes
 * of them (merge.js toFloat), the same vertices. A normal map or
 * transparency is a program of its own still.
 */
export function oneProgram(car) {
  const parts = new Set();
  const meshes = [];
  car.traverse((o) => {
    const m = o.material;
    if (o.isMesh && m?.isMeshPhysicalMaterial && m.map && !m.normalMap && !m.transparent && !m.onBeforeCompile.toString().includes("shader")) {
      parts.add(m);
      meshes.push(o);
    }
  });
  if (parts.size < 2) return [];
  const generated = [];
  const coated = [...parts].some((m) => m.clearcoat > 0);
  const lit = [...parts].some((m) => m.emissiveMap);
  for (const m of parts) {
    if (coated && !(m.clearcoat > 0)) m.clearcoat = 1e-10;
    if (lit && !m.emissiveMap && m.emissive.getHex() === 0) m.emissiveMap = m.map;
  }
  for (const o of meshes) {
    const plain = Object.values(o.geometry.attributes).every((a) => !a.isInterleavedBufferAttribute && a.array instanceof Float32Array);
    if (!plain) { o.geometry = toFloat(o.geometry); generated.push(o.geometry); }
  }
  return generated;
}

/**
 * The lamps' clear lenses, transparent and seen from both sides, are drawn
 * by three in two passes, the far side's faces and then the near side's,
 * each its own program (the far pass's normals turned round by a define):
 * two of ANGLE Metal's 96 render pipelines a frame (see Baked in props.js).
 * One draw of the near side's program instead, of the lens's faces turned
 * round (each triangle's corners in the other order, its normals negated)
 * and then the lens as it is. A draw's triangles go down in their order,
 * so the far side's are drawn before the near side's as the two passes
 * drew them, with the same normals (negated before the view's matrix and
 * not after it: the same numbers), as plain floats (merge.js toFloat).
 */
export function lensesOneDraw(car) {
  const generated = [];
  const meshes = [];
  car.traverse((o) => {
    const m = o.material;
    if (o.isMesh && m?.transparent && m.side === THREE.DoubleSide && !m.forceSinglePass) meshes.push(o);
  });
  for (const o of meshes) {
    const g = toFloat(o.geometry);
    const n = g.attributes.position.count;
    const both = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(g.attributes)) {
      const arr = new Float32Array(a.array.length * 2);
      arr.set(a.array, 0);
      arr.set(a.array, a.array.length);
      if (name === "normal") for (let i = 0; i < a.array.length; i++) arr[i] = -arr[i];
      both.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize));
    }
    const idx = g.index.array;
    const tris = new Uint32Array(idx.length * 2);
    for (let i = 0; i < idx.length; i += 3) {
      tris[i] = idx[i];
      tris[i + 1] = idx[i + 2];
      tris[i + 2] = idx[i + 1];
    }
    for (let i = 0; i < idx.length; i++) tris[idx.length + i] = idx[i] + n;
    both.setIndex(new THREE.BufferAttribute(tris, 1));
    if (g !== o.geometry) g.dispose();
    o.geometry = both;
    generated.push(both);
  }
  for (const o of meshes) o.material.side = THREE.FrontSide;
  return generated;
}

// Light card for the passing S4. Shade the existing surface normals in
// a moving band across the flank. The reflections turn with the panels,
// wheels and arches, and stay below the street's bloom threshold.
function chaseLight(paint) {
  const sweep = new THREE.Vector2();
  if (!paint) return sweep;
  const before = paint.onBeforeCompile;
  const key = paint.customProgramCacheKey();
  paint.customProgramCacheKey = () => key + ":drift";
  paint.onBeforeCompile = function (shader, renderer) {
    before.call(this, shader, renderer);
    shader.uniforms.uPass = { value: sweep };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vStreetHeight;")
      .replace("#include <project_vertex>", `#include <project_vertex>
        vStreetHeight = (modelMatrix * vec4(transformed, 1.0)).y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vStreetHeight;\nuniform vec2 uPass;")
      .replace("#include <opaque_fragment>", `
        if (uPass.x > 0.0) {
          vec3 eye = normalize(vViewPosition);
          float edge = 1.0 - abs(dot(normal, eye));
          float height = vStreetHeight + 0.14 * normal.y + 0.09 * normal.x;
          float tube = height + 0.058 * sin(uPass.y * 5.4 + vViewPosition.x * 1.35);
          float signLight = 0.54 + 0.46 * smoothstep(-0.27, 0.48, cos(3.4 * vViewPosition.x + uPass.y * 7.1));
          float ice = 1.0 - smoothstep(0.0, 0.052, abs(tube - 0.89));
          float pink = 1.0 - smoothstep(0.0, 0.046, abs(tube - 0.45));
          vec3 fill = vec3(0.007, 0.005, 0.022) + vec3(0.023, 0.087, 0.146) * edge * edge;
          vec3 card = vec3(0.035, 0.47, 0.53) * ice + vec3(0.42, 0.007, 0.097) * pink;
          float peak = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
          vec3 lacquer = outgoingLight / (1.0 + max(0.0, peak - 0.52) * 1.46);
          outgoingLight = mix(outgoingLight, lacquer + fill + card * signLight * (0.06 + 0.94 * vSurface.z), uPass.x);
        }
        #include <opaque_fragment>`);
  };
  return sweep;
}

// The S4 drawn as cel animation (the braindance, glsl.js celLit): a near-
// black silhouette in two flat tones, its paint seen only where the street's
// light falls full on it and there in that light's own hue, glass blacker
// still with one hard diagonal across each side of it, and each tail lamp
// one flat red shape. Two flat highlights give it its form: along the
// shoulder under the glass, and across the boot lid's top edge. What hangs
// under the bumpers is one shadow. Its pale lines are car-lines.js's, and its
// outline the ink's (post.js). Every number is what the tone map and the
// grade bring out as the show's own colour (KvMY1uzSC1E@83). In the garage it is lit by the room and drawn as it was.
const CEL_CAR = /* glsl */ `
  if (garageInside < 1.0) {
    vec3 took = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(material.diffuseContribution, vec3(1e-5));
    float l = dot(took, vec3(0.2126, 0.7152, 0.0722));
    vec3 n = normalize(vCelN);
    vec3 cel = mix(vec3(0.0230, 0.0239, 0.0256), vec3(0.0370, 0.0335, 0.0455), smoothstep(0.1875, 0.2125, l));
    vec3 hue = took / max(max(took.r, max(took.g, took.b)), 1e-4);
    hue = max(mix(vec3(dot(hue, vec3(0.2126, 0.7152, 0.0722))), hue, 2.0), 0.0);
    float dark = clamp(pow(max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) * 10.0, 0.35), 0.45, 2.0);
    cel = mix(cel, 0.02 + hue * dark * 0.18, smoothstep(0.5875, 0.6125, l));
    // (Its plate stays a plate, pale enough to read.)
    cel = mix(cel, vec3(0.1500, 0.1450, 0.1900), smoothstep(0.6, 0.65, min(diffuseColor.r, diffuseColor.b)));
    #ifndef USE_MAP
    if (diffuseColor.r < 0.012 && roughnessFactor < 0.2) {
      float across = (abs(n.x) > 0.6 ? vCelAt.z + 0.35 : vCelAt.x) + 0.9 * (vCelAt.y - 1.15);
      cel = vec3(0.0225, 0.0232, 0.0250) + vec3(0.0420, 0.0440, 0.0600) * smoothstep(0.0, 0.006, across) * (1.0 - smoothstep(0.13, 0.136, across));
      if (uRiders.x > 0.0) cel = ridersOn(cel, (uToCar * vec4(cameraPosition, 1.0)).xyz, vCelAt);
    }
    #else
    cel = mix(cel, vec3(0.9987, 0.0614, 0.1100), step(vCelAt.z, -2.05) * step(0.3, abs(vCelAt.x)) * step(0.71, vCelAt.y) * step(vCelAt.y, 0.92));
    // (And each headlamp one flat pale one, its lower edge falling inward.)
    cel = mix(cel, vec3(0.7800, 0.8200, 0.9500), step(1.72, vCelAt.z) * step(0.42, abs(vCelAt.x)) * step(0.615 + 0.1 * (0.86 - abs(vCelAt.x)), vCelAt.y) * step(vCelAt.y, 0.74));
    #endif
    // (Its rims, by their own paint, a shade up from the tyre round them: a wheel, from beside it.)
    cel = mix(cel, vec3(0.1050, 0.0960, 0.1450), step(0.6, abs(vCelAt.x)) * step(abs(diffuseColor.g - 0.0648), 0.004) * step(vCelAt.y, 0.75));
    // (#2b2547, and #060b14 under the bumpers.)
    float lip = vCelAt.z + 2.364 - 0.37 * vCelAt.x * vCelAt.x;
    float boot = step(0.975, vCelAt.y) * step(lip, 0.1) * step(abs(vCelAt.x), 0.56 - 1.2 * (1.06 - vCelAt.y));
    float along = vCelAt.z + 0.45 * (vCelAt.y - 0.85);
    float shoulder = step(0.62, abs(vCelAt.x)) * step(0.846, vCelAt.y) * step(vCelAt.y, 0.9 - 0.03 * along) * step(-1.98, along) * step(along, 1.0);
    cel = mix(cel, vec3(0.0721, 0.0632, 0.0980), max(boot, shoulder));
    cel = mix(cel, vec3(0.0238, 0.0243, 0.0263), max(step(vCelAt.y, 0.42) * step(1.85, abs(vCelAt.z)), step(n.y, -0.7) * step(vCelAt.y, 0.45)));
    cel = mix(cel, vec3(0.0186, 0.0177, 0.0185), step(vCelAt.y, 0.27) * step(1.85, abs(vCelAt.z)));
    outgoingLight = mix(cel, outgoingLight, garageInside);
    ridersWarm *= 1.0 - garageInside;
  }
  #include <opaque_fragment>
  gl_FragColor.a = 1.0 - 0.5 * ridersWarm;`;

function celCar(car, toCar, riders) {
  const materials = new Set();
  car.traverse((o) => o.isMesh && o.material.isMeshStandardMaterial && !o.material.transparent && materials.add(o.material));
  for (const material of materials) {
    const before = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key + ":cel";
    material.onBeforeCompile = function (shader, renderer) {
      before.call(this, shader, renderer);
      shader.uniforms.uToCar = toCar;
      shader.uniforms.uRiders = riders;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform mat4 uToCar;\nvarying vec3 vCelAt;\nvarying vec3 vCelN;")
        .replace("#include <project_vertex>", `#include <project_vertex>
        vCelAt = (uToCar * modelMatrix * vec4(transformed, 1.0)).xyz;
        vCelN = mat3(uToCar) * mat3(modelMatrix) * objectNormal;`);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\nuniform mat4 uToCar;\nvarying vec3 vCelAt;\nvarying vec3 vCelN;\n${RIDERS}`)
        .replace("#include <opaque_fragment>", CEL_CAR);
    };
  }
}

// Under the cel S4: its shadow, one near-black shape (#05060d) a hand's width
// past its sills, stretched a little away from the strongest light by it
// (uAway, metres in the car's own frame). Its sides are cut clean, with a
// slow waver as a hand has it; its two ends are where the brush ran out,
// a few dry strokes of their own widths and lengths, all along the car. On
// the contact shadow's own quad, a quarter larger, and in the garage its own
// soft footprint.
const SHADE_QUAD = 1.25;
const CEL_SHADE = /* glsl */ `
  uniform float uInside;
  uniform vec2 uAway;
  varying vec2 vUv;
  float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float waver(float t) {
    float f = fract(t);
    return mix(hash(floor(t)), hash(floor(t) + 1.0), f * f * (3.0 - 2.0 * f));
  }
  // How far each stroke across an end runs on: most stop short, a few go long.
  float strokes(float t) {
    t += 0.35 * sin(t * 1.7);
    float h = hash(floor(t));
    return h * h;
  }
  void main() {
    vec2 at = (vUv - 0.5) * vec2(${(3.4 * SHADE_QUAD).toFixed(3)}, ${(-5.9 * SHADE_QUAD).toFixed(3)});
    vec2 p = abs(at);
    float chassis = 1.0 - smoothstep(0.0, 0.65, max(p.x - 0.82, p.y - 1.82));
    float tyre = 1.0 - smoothstep(0.05, 0.32, length(p - vec2(0.85, 1.35)));
    vec4 soft = vec4(0.006, 0.009, 0.013, max(chassis * 0.48, tyre * 0.72));
    // The footprint swept along uAway: its box about the nearest of its places.
    float s = clamp(dot(at, uAway) / max(dot(uAway, uAway), 1e-4), 0.0, 1.0);
    vec2 q = abs(at - uAway * s) - vec2(1.02, 2.12) + 0.3;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.3;
    float end = smoothstep(0.0, 0.12, q.y - q.x);
    float run = at.x + at.y * 0.06 + 20.0 * step(0.0, at.y);
    d += 0.05 - 0.09 * waver(at.y * 1.3 + 7.0 * step(0.0, at.x)) - 0.03 * waver(at.y * 6.0 + 3.0 * step(0.0, at.x)) - end * (0.5 * strokes(run * 5.0) + 0.2 * strokes(run * 13.0 + 3.0));
    vec4 flat_ = vec4(0.0186, 0.0177, 0.0185, clamp(0.5 - d / max(fwidth(d), 1e-4), 0.0, 1.0));
    gl_FragColor = mix(flat_, soft, uInside);
  }`;
// Its lamps on the road: two flat wedges ahead of it, one a lamp, bright
// along their middles, their far ends brushed out; and a short red smear
// behind each tail lamp. They multiply what is painted there, so a lane line
// under them lights up and tar only lifts (the mesh blends so, below).
const CEL_LAMPS = /* glsl */ `
  uniform vec3 uLampL, uLampR, uDirL, uGlow;
  uniform float uLamps, uGlowOn;
  varying vec3 vWorld;
  float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float hairs(float t) { return mix(hash(floor(t)), hash(floor(t) + 1.0), fract(t)); }
  float cut(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-4), 0.0, 1.0); }
  void main() {
    vec2 f = normalize(uDirL.xz);
    vec2 r = vec2(f.y, -f.x);
    vec2 mid = 0.5 * (uLampL.xz + uLampR.xz);
    vec2 at = vec2(dot(vWorld.xz - mid, r), dot(vWorld.xz - mid, f));
    float apart = 0.5 * length(uLampL.xz - uLampR.xz);
    float x = abs(at.x) - apart;
    // Each leans out from the car, so there are two of them and a dark gap.
    float w = x - 0.1 * at.y;
    float fan = w / (0.5 + 0.12 * max(at.y, 0.0)) + 40.0 * step(0.0, at.x);
    float reach = at.y - 24.0 + 5.0 * hairs(fan * 5.0) + 2.0 * hairs(fan * 19.0);
    float outer = cut(max(abs(w) - 0.22 - 0.115 * at.y, max(reach, 0.25 - at.y)));
    float inner = cut(max(abs(w) - 0.1 - 0.055 * at.y, max(reach + 9.0, 0.25 - at.y)));
    float back = -at.y - 4.45;
    float rows = 0.7 * hairs(x * 9.0 + 70.0 * step(0.0, at.x)) + 0.3 * hairs(x * 31.0 + 5.0);
    float tail = cut(max(abs(x - 0.02) - 0.21, max(back - 0.5 - 1.3 * rows, 0.35 * rows - back)));
    float core = cut(max(abs(x - 0.02) - 0.12, max(back - 0.3 - 0.8 * rows, 0.45 * rows - back)));
    vec3 lit = vec3(0.86, 0.95, 1.12) * (1.5 * outer + 2.0 * inner) * uLamps + vec3(6.0, 0.25, 0.7) * (0.3 * tail + 0.55 * core) * uGlowOn;
    gl_FragColor = vec4(lit, 0.0);
  }`;

function nightEnvironment() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010102);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const materials = [];
  const strip = (hex, gain, [x, y, z], [sx, sy, sz]) => {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(gain) });
    materials.push(material);
    const mesh = new THREE.Mesh(box, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    scene.add(mesh);
  };
  strip(0x3a1446, 2.2, [0, 14, 0], [40, 0.2, 40]);
  strip(0xe8ecff, 3, [-1.4, 9, 0], [0.16, 0.1, 18]);
  strip(0xe8ecff, 2.2, [1.6, 9.5, -2], [0.12, 0.1, 12]);
  strip(0xff2e88, 9, [-9, 3.5, 0], [0.2, 0.3, 16]);
  strip(0xff2e88, 5, [-9, 6.2, -5], [0.2, 0.2, 8]);
  strip(0x27dcf2, 9, [9, 3.2, 1], [0.2, 0.3, 16]);
  strip(0x27dcf2, 5, [9, 5.8, 6], [0.2, 0.2, 6]);
  strip(0xffb254, 5, [0, 5, -13], [5, 0.2, 0.2]);
  strip(0xffb254, 3, [3, 5, 13], [4, 0.2, 0.2]);
  strip(0xdde8ff, 4, [-4, 7.5, -11], [2.5, 0.12, 0.12]);
  return {
    scene,
    dispose() {
      box.dispose();
      materials.forEach((m) => m.dispose());
    },
  };
}

/**
 * A phone's car in fewer triangles: the merged paint meshes (the body and
 * each wheel) simplified in place with meshoptimizer, every part's outline
 * locked so no seam opens, to within 4 mm. The city's car is seen from five
 * metres to a hundred on a phone; the garage's viewer keeps the whole model.
 * The intro also uses this simplifier for its afterimages.
 */
async function lighten(car) {
  const { MeshoptSimplifier } = await import("meshoptimizer/simplifier");
  await MeshoptSimplifier.ready;
  const meshes = [];
  car.traverse((o) => {
    if (o.isMesh && o.name === "s4_paint" && o.geometry.index) meshes.push(o);
  });
  for (const mesh of meshes) {
    const g = mesh.geometry;
    const index = g.index.array instanceof Uint32Array ? g.index.array : new Uint32Array(g.index.array);
    const pos = g.attributes.position.array;
    const scale = MeshoptSimplifier.getScale(pos, 3);
    const [out] = MeshoptSimplifier.simplify(index, pos, 3, Math.floor((index.length * 0.4) / 3) * 3, 0.004 / scale, ["LockBorder"]);
    g.setIndex(new THREE.BufferAttribute(out, 1));
  }
}

/** The night street the road's car reflects, once what draws it is made
 *  (programs.js); null if `stop()` is true first. */
export async function carStreet(renderer, stop) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const night = nightEnvironment();
  const draw = () => pmrem.fromScene(night.scene, 0.04);
  let asked = null;
  const programs = askedFor(renderer, () => { asked = draw(); });
  await whenMade(renderer, programs, stop);
  asked.dispose();
  const street = stop() ? null : draw();
  night.dispose();
  pmrem.dispose();
  return street;
}

/** The city's car, a part at a time (three/car/slim.js). */
export function* createCarSteps(scene, renderer, { street, road, anchors, light, layer, mirrorLayer, tier = "high", reduced = false, cel = false }) {
  const car = createObject();
  car.name = "ali_s4_world";
  const rig = createRig(car);
  // The mirror gets a one-draw stand-in, made from the parts as they come
  // and added once they are merged; the real car is drawn once.
  const standIn = mirrorStandIn(car, rig);
  const slimmed = yield* slimSteps(car);
  yield;
  const preparedGeometries = [...oneProgram(car), ...lensesOneDraw(car)];
  // What is drawn as the road's car, hidden while the garage's stands in.
  const roadMeshes = [];
  car.traverse((o) => o.isMesh && roadMeshes.push(o));
  // The chase adds a simplified shell. Leave the city, the garage and
  // Braindance independent of its download and geometry preparation.
  let echoes = null;
  const prepareIntro = () => {
    if (reduced || echoes) return;
    echoes = createAfterimages(scene, car, roadMeshes, tier === "phone");
    return echoes.ready;
  };
  const ready = tier === "phone"
    ? lighten(car).catch((err) => {
        if (import.meta.env.DEV) console.warn("[world] the phone's car keeps every triangle", err);
      })
    : Promise.resolve();
  standIn.layers.set(mirrorLayer);
  car.add(standIn);
  const rake = chaseLight(slimmed.material);
  const lightInside = { value: 0 };
  scopeCarLighting(car, lightInside);
  // From the world to the car's own space, for its cel paint and its lines.
  const toCar = { value: new THREE.Matrix4() };
  const riders = createRiders();
  if (cel) celCar(car, toCar, riders.uniform);
  car.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false;
      o.receiveShadow = false;
    }
  });
  yield;
  scene.add(car);
  const shadow = createContactShadow(scene, car);
  // The shadow's own group, the last thing it added: free roam (`free`)
  // carries it up the ramp with the car.
  const contact = scene.children[scene.children.length - 1];
  contact.name = "s4_contact_shadow";
  const lines = cel ? createCarLines(lightInside) : null;
  const away = { value: new THREE.Vector2() };
  if (cel) {
    car.add(lines.mesh);
    const under = contact.children[0].material;
    under.uniforms.uInside = lightInside;
    under.uniforms.uAway = away;
    under.fragmentShader = CEL_SHADE;
    contact.children[0].scale.setScalar(SHADE_QUAD);
    // (It tips with the car, squatting as it pulls away, and the road would
    // cut it off: 16 cm nearer the eye, on the same pixel.)
    under.vertexShader = under.vertexShader.replace(/gl_Position = .*;/, `vec4 at = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * vec4(at.xyz * (1.0 - 0.16 / max(length(at.xyz), 0.5)), 1.0);`);
  }
  // The city is darker than the plate the drift was tuned over, and it has
  // real bloom: the beams, the pools and the smoke come down to match.
  // (A headlamp's glow is for whoever it shines at: from above or beside the
  // car it was a grey ball on the bonnet.)
  const lamps = createLamps(car, { depthTest: true, lift: 0.5, layer, reverse: true, directional: true, glow: 0.55, near: [6, 16], ahead: [0.55, 0.92], beam: 0.028 });
  const pool = 0.6;
  const ground = createGroundLight(scene, { size: 70, fade: [14, 34], y: 0.03, follow: true, lamps: pool });
  ground.mesh.name = "s4_lamps_on_road";
  if (cel) {
    ground.material.fragmentShader = CEL_LAMPS;
    Object.assign(ground.material, {
      blending: THREE.CustomBlending,
      blendSrc: THREE.DstColorFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
    });
  }
  const drift = createDrift(scene, car, rig, { smokeRgb: [0.3, 0.29, 0.33] });

  // ---- light -------------------------------------------------------------
  const envMap = street.texture;
  scene.environment = envMap;
  scene.environmentIntensity = 0.32;
  // The road's car carries the night street itself, as the scene's
  // environment gave it, so that inside the garage it can trade it for the
  // workshop's (setProbe).
  const reflecting = [...new Set(roadMeshes.flatMap((o) => [].concat(o.material)))].filter((m) => m.isMeshStandardMaterial);
  for (const m of reflecting) {
    m.envMap = envMap;
    m.envMapIntensity = scene.environmentIntensity;
  }
  const lights = new THREE.Group();
  lights.name = "car_lights";
  const hemi = new THREE.HemisphereLight(0x8fb4ff, 0x1a0a14, 0.5);
  const directional = (color, intensity, x, y, z) => {
    const l = new THREE.DirectionalLight(color, intensity);
    l.position.set(x, y, z);
    lights.add(l.target);
    return l;
  };
  const key = directional(0xd0e4e7, 0.85, 6, 9, 9);
  const rimM = directional(0xff68ad, 1.8, 12, 6, -20);
  const rimC = directional(0x79ffd7, 1.4, -5, 5, -28);
  lights.add(hemi, key, rimM, rimC);
  lights.traverse((o) => o.layers.enable(layer));
  scene.add(lights);

  // The city's light at the car, read on the CPU from the baked spill map.
  const spill = light.spill.image;
  const b = light.bounds;
  const _spill = new THREE.Color();
  const _sky = new THREE.Color(0x8fb4ff);
  const moonLight = new THREE.Color(0xd2e8ff);
  const spillAt = (x, z, out) => {
    const u = clamp((x - b.x) * b.z, 0, 1);
    const v = clamp((z - b.y) * b.w, 0, 1);
    const i = (Math.min(spill.height - 1, Math.floor(v * spill.height)) * spill.width
      + Math.min(spill.width - 1, Math.floor(u * spill.width))) * 4;
    const d = spill.data;
    return out.setRGB((d[i] / 255) ** 2, (d[i + 1] / 255) ** 2, (d[i + 2] / 255) ** 2);
  };

  // ---- the road and its stops ------------------------------------------------
  const at = (name) => anchors.get(name)?.position;
  const onRoad = (name, fallback) => (at(name) ? road.nearest(at(name)) : fallback);
  const stops = {
    curb: onRoad("anchor_curb_hero", 0),
    curbPortrait: onRoad("anchor_curb_hero_portrait", onRoad("anchor_curb_hero", 0)),
    plaza: onRoad("car_plaza", road.length * 0.2),
    corpoA: onRoad("car_corpo_a", road.length * 0.4),
    corpoB: onRoad("car_corpo_b", road.length * 0.6),
    rooftop: onRoad("car_rooftop", road.length * 0.85),
    bay: road.length,
  };
  const curbFor = (aspect) => (aspect < 1 ? stops.curbPortrait : stops.curb);

  // In the garage the room's rig lights it, made with the car and never
  // added or taken away, so the paint's program never changes on the way
  // in. How far inside it is: 0 out on the street, 1 a few metres in from
  // the door, by where it is (or what setInside says).
  const lighting = createGarageLighting({ scene, renderer, layer, fixtures: fixturesFrom(anchors), tier });
  const bayAt = at("anchor_garage_bay") ?? road.pointAt(road.length, new THREE.Vector3());
  const doorX = at("anchor_garage_portal_door")?.x ?? bayAt.x - 10;
  let insideOverride = null;
  let inside = 0;
  const insideAt = (x, z) => insideOverride ?? smoothstep(doorX - 1, doorX + 3, x) * (1 - smoothstep(14, 16, Math.abs(z - bayAt.z)));
  // The workshop's environment, once the garage has filtered it (setProbe).
  let probe = null;
  let probeGain = 0;
  // The garage's car while it stands in for this one (setInspection), and
  // what keeps this one in its bay (setHold).
  let inspection = null;
  let hold = null;
  let held = false;
  let departing = false;
  const stopFor = (id, local, aspect) => {
    switch (SHOTS[id]?.car) {
      case "curb": return curbFor(aspect);
      case "plaza": return stops.plaza;
      case "corpo": return stops.corpoA + (stops.corpoB - stops.corpoA) * smoothstep(0, 1, local);
      case "rooftop": return stops.rooftop;
      case "bay": return stops.bay;
      default: return null;
    }
  };

  /** The distance the stage wants the car at. */
  const goalFor = (ids, position, locals, aspect) => {
    const n = ids.length;
    if (!n) return curbFor(aspect);
    const i = clamp(Math.floor(position), 0, n - 1);
    const j = Math.min(i + 1, n - 1);
    const f = clamp(position - i, 0, 1);
    const a = stopFor(ids[i], locals[i] ?? 0, aspect) ?? curbFor(aspect);
    const c = stopFor(ids[j], locals[j] ?? 0, aspect) ?? a;
    return a + (c - a) * smoothstep(0, SHOTS[ids[j]]?.carLead ?? LEAD, f);
  };

  // ---- state -------------------------------------------------------------------
  // "road": on the road at u metres, v metres a second (negative backs up).
  // "drift": the intro has it, on the song clock.
  // "park": the intro let go while the car was still parking.
  // "free": the braindance's free roam has it (see `free`).
  let mode = "road";
  let u = stops.curb;
  let v = 0;
  let accel = 0;
  let steer = 0;
  let brake = 0;
  let reverse = 0;
  let placed = false;
  let clock = 0;
  let park = null;
  let parkT = 0;
  let lastD = -Infinity;

  const _p = new THREE.Vector3();
  const _t = new THREE.Vector3();
  const _q = { x: 0, z: 0, heading: 0 };
  const _h = { x: 0, z: 0, heading: 0 };
  const _s0 = { s: 0, v: 0 };
  const _s1 = { s: 0, v: 0 };

  // Where the parking path is s metres along: the curve onto the road, then
  // the road itself.
  const parkPose = (s, out) => {
    if (s < park.curve.length) return park.curve.at(s, out);
    road.pointAt(s - park.curve.length, _p);
    road.tangentAt(s - park.curve.length, _t);
    out.x = _p.x;
    out.z = _p.z;
    out.heading = Math.atan2(_t.x, _t.z);
    return out;
  };
  const planPark = (xScale, aspect) => {
    const p0 = road.pointAt(0, new THREE.Vector3());
    const t0 = road.tangentAt(0.5, new THREE.Vector3());
    const curve = parkingCurve(xScale, { x: p0.x, z: p0.z, tx: t0.x, tz: t0.z });
    const curb = curbFor(aspect);
    park = { curve, curb, stop: coastToStop(curve.speed, curve.length + curb), xScale, aspect };
  };

  // The parking curve at t seconds past the drift's end: the car on the
  // path, steering by the turn the path makes over the next metre and a
  // half, the wheels turning by the distance covered, the brake lights on
  // once it starts to slow.
  const parkFrame = (t, dt, now) => {
    const s0 = park.stop.at(Math.max(0, t - dt), _s0).s;
    const cur = park.stop.at(t, _s1);
    parkPose(cur.s, _q);
    car.position.set(_q.x, 0, _q.z);
    car.rotation.set(0, _q.heading, 0);
    const h0 = parkPose(Math.max(0, cur.s - 0.75), _h).heading;
    const h1 = parkPose(cur.s + 0.75, _h).heading;
    const wantSteer = clamp(Math.atan(rig.wheelbase * (wrap(h1 - h0) / 1.5)), -0.55, 0.55);
    steer += (wantSteer - steer) * (1 - Math.exp(-dt * 8));
    for (const st of rig.steers) st.rotation.y = steer;
    for (const w of rig.wheels) w.rotation.x += (cur.s - s0) / rig.radius;
    const braking = cur.v > 0 && cur.v < park.curve.speed - 0.01;
    brake += ((braking ? 1 : 0) - brake) * (1 - Math.exp(-dt * 10));
    reverse = 0;
    setLamps();
    if (cur.v > 0) drift.pushTrails(lamps.tailL, lamps.tailR, cur.v, now);
  };

  const setLamps = () => {
    for (const m of lamps.tails) m.uniforms.uGain.value = 0.5 + 0.9 * brake;
    for (const m of lamps.reversing) m.uniforms.uGain.value = 0.55 * reverse;
  };

  let stageLight = 0;
  // How much of the two coloured rims the car keeps (setRims): all of it on
  // the page; the braindance's cameras come close enough that they bloom.
  let rims = 1;
  // The lamps answering a key fob (`flash`, Look's click on the car): two
  // blinks in half a second, or one steady glow with reduced motion, which
  // never flashes. Seconds since it began, or -1.
  let fob = -1;
  const answer = (dt) => {
    if (fob < 0) return;
    fob += dt;
    const on = reduced ? (fob < 0.6 ? 0.6 : 0) : fob < 0.16 || (fob > 0.32 && fob < 0.48) ? 1 : 0;
    for (const m of lamps.heads) m.uniforms.uGain.value = 1.5 + 2.6 * on;
    for (const m of lamps.tails) m.uniforms.uGain.value = 0.5 + 0.9 * brake + 1.8 * on;
    if (fob > 0.7) {
      fob = -1;
      for (const m of lamps.heads) m.uniforms.uGain.value = 1.5;
      setLamps();
    }
  };
  // The painted ground, a frame: its strokes drawn out from 40 km/h to 140
  // (never with reduced motion), and the S4's shadow leaning away from where
  // the street is brightest within a few metres of it.
  // (`pace`: how fast it is being driven, metres a second. Free roam gives it
  // as the car's own `v`; its light trails and its squat it does without.)
  let pace = 0;
  const _lean = new THREE.Vector2();
  const brightAt = (x, z) => {
    spillAt(x, z, _spill);
    return _spill.r * 0.3 + _spill.g * 0.5 + _spill.b * 0.2;
  };
  const paintGround = (dt) => {
    const driven = !reduced && (mode === "free" || mode === "road") ? smoothstep(40, 140, Math.abs(pace) * 3.6) : 0;
    ROAD_SPEED.value += (driven - ROAD_SPEED.value) * (1 - Math.exp(-dt * 4));
    const { x, z } = car.position;
    const h = car.rotation.y;
    _lean.set(brightAt(x - 6, z) - brightAt(x + 6, z), brightAt(x, z - 6) - brightAt(x, z + 6));
    const most = _lean.length();
    if (most > 1e-4) _lean.multiplyScalar(0.25 / Math.max(most, 0.04));
    _lean.set(_lean.x * Math.cos(h) - _lean.y * Math.sin(h), _lean.x * Math.sin(h) + _lean.y * Math.cos(h));
    away.value.lerp(_lean, dt > 0 ? 1 - Math.exp(-dt * 3) : 1);
  };
  const runMark = {};
  const finish = (now, dt) => {
    answer(dt);
    // The chase cameras are close to the paint. The street's broad pink
    // light can wash out the tyres and leave the body floating above it.
    const chase = mode === "drift" ? 1 - smoothstep(2.8, 3.8, lastD) : 0;
    ground.material.uniforms.uGlowOn.value = cel ? (0.55 + 0.45 * brake) * (1 - inside) : 0.35 - 0.32 * chase;
    shadow.strength.value = 1 + 0.83 * chase;
    for (const m of lamps.heads) {
      m.uniforms.uNear.value.set(6 - 5.6 * chase, 16 - 12.2 * chase);
      m.uniforms.uSize.value = 0.825 - 0.42 * chase;
      m.uniforms.uLift.value = 0.5 - 0.29 * chase;
    }
    for (const m of lamps.tails) {
      m.uniforms.uNear.value.set(6 - 5.95 * chase, 16 - 13.9 * chase);
      // (Drawn, in the lit room, the lamp is its own flat shape: a glow lifted
      // off a lamp round the corner hung beside the car as a red ball.)
      m.uniforms.uSize.value = (0.44 - 0.16 * chase) * (cel ? 1 - inside : 1);
      m.uniforms.uLift.value = 0.5 - 0.32 * chase;
    }
    const k0 = 1 - Math.exp(-dt * 2);
    stageLight += ((mode === "road" || mode === "free" ? 0 : 1) - stageLight) * (dt > 0 ? k0 : 1);
    // The camera crosses the unlit side of the S4 at the first kick.
    // Slide the pink and cyan reflections over the doors as it passes.
    const pass = chase * smoothstep(-1.65, 0.42, lastD) * (1 - smoothstep(1.53, 2.52, lastD));
    rake.set(pass, pass ? lastD : 0);
    key.intensity = 0.55 + 0.15 * stageLight + 1.15 * chase - 0.36 * pass;
    rimM.intensity = (0.55 + 0.95 * stageLight) * rims * (1 - 0.63 * chase + 0.72 * pass);
    rimC.intensity = (0.35 + 0.65 * stageLight) * rims * (1 - 0.63 * chase + 0.81 * pass);
    // Inside, the road's light goes and the room's takes over; the night
    // street fades to nothing at the door and the workshop's comes up from
    // there, so their reflections never show at once.
    inside = insideAt(car.position.x, car.position.z);
    lightInside.value = inside;
    // The headlamps stay lit; their pool on the floor is the road's, and in
    // the lit workshop it would lie on the concrete like fog.
    ground.material.uniforms.uLamps.value = pool * (1 - inside * (1 - GARAGE_LIGHT_LOOK.lampPool));
    hemi.intensity = 0.5 + 1.4 * chase + 1.15 * pass;
    const want = probe && inside > 0.5 ? probe : envMap;
    const gain = probe && want === probe ? probeGain * (2 * inside - 1) : scene.environmentIntensity * (probe ? Math.max(0, 1 - 2 * inside) : 1);
    for (const m of reflecting) {
      m.envMap = want;
      m.envMapIntensity = gain * (1 + 1.65 * chase + 0.94 * pass);
    }
    if (inspection?.root.visible) {
      for (let i = 0; i < inspection.wheels.length; i++) inspection.wheels[i].rotation.x = rig.wheels[i].rotation.x;
      for (let i = 0; i < inspection.steers.length; i++) inspection.steers[i].rotation.y = rig.steers[i].rotation.y;
    }
    car.updateMatrixWorld(true);
    toCar.value.copy(car.matrixWorld).invert();
    shadow.update();
    ground.update(car, lamps, car.position);
    if (cel) paintGround(dt);
    lights.position.copy(car.position);
    spillAt(car.position.x, car.position.z, _spill);
    const k = 1 - Math.exp(-dt * 3);
    _sky.lerp(_spill.multiplyScalar(2.2).addScalar(0.04), k || 1);
    hemi.color.copy(_sky).lerp(moonLight, 0.83 * chase);
    drift.update(now);
  };

  /** Put the car on the road at u, heading along it (or backing up it). */
  const placeOnRoad = (dt, ds) => {
    road.pointAt(u, _p);
    road.tangentAt(u, _t);
    car.position.set(_p.x, 0, _p.z);
    car.rotation.y = Math.atan2(_t.x, _t.z);
    // A little dive under braking, a little squat under power, a little
    // roll away from the turn.
    const kappa = road.curvatureAt(u);
    const wantSteer = clamp(Math.atan(rig.wheelbase * kappa), -0.55, 0.55);
    steer += (wantSteer - steer) * (1 - Math.exp(-dt * 8));
    for (const st of rig.steers) st.rotation.y = steer;
    for (const w of rig.wheels) w.rotation.x += ds / rig.radius;
    car.rotation.x = clamp(-accel * 0.0022, -0.03, 0.03);
    car.rotation.z = clamp(-v * v * kappa * 0.0025, -0.04, 0.04);
  };

  return {
    car,
    toCar: toCar.value,
    /** Who is in it (heroes-car.js): a frame of them, or null for nobody. */
    riders: riders.frame,
    paintLines: (rgb) => lines?.paint(rgb),
    /** Resolves once a phone's car is simplified (at once elsewhere). */
    ready,
    prepareIntro,
    inkMarks: createInkMarks(car, lamps, rig),
    /** The garage's rig (src/world/garage-lighting.js). */
    lighting,
    /** How far inside the garage the car is, 0..1, as of the last frame. */
    get inside() {
      return inside;
    },
    /** Whether it stands still in its bay. */
    get atBay() {
      return Math.abs(v) < 0.05 && Math.hypot(car.position.x - bayAt.x, car.position.z - bayAt.z) < 0.1;
    },
    /** How far inside it is, 0..1, whatever its position says; null goes
     *  back to its position. */
    setInside(k) {
      insideOverride = k == null ? null : clamp(k, 0, 1);
    },
    /** The workshop's environment and how strongly the paint reflects it. */
    setProbe(texture, gain = 0.5) {
      probe = texture;
      probeGain = gain;
    },
    /**
     * Hang `root` (a rigged S4 from object.js, the garage's) from this car,
     * so it goes where this one goes, and draw it in this one's place while
     * `on`; null takes it away. Its wheels turn and steer as these do.
     */
    setInspection(root, on = true) {
      if ((inspection?.root ?? null) !== root) {
        if (inspection) car.remove(inspection.root);
        inspection = null;
        if (root) {
          scopeCarLighting(root, lightInside);
          const parts = root.userData.parts ?? {};
          inspection = { root, wheels: rig.wheels.map((w) => parts[w.name]), steers: rig.steers.map((st) => parts[st.name]) };
          root.position.set(0, 0, 0);
          root.quaternion.identity();
          car.add(root);
        }
      }
      const shown = Boolean(root) && on;
      if (inspection) inspection.root.visible = shown;
      for (const o of roadMeshes) o.visible = !shown;
      if (lines) lines.mesh.visible = !shown;
    },
    /**
     * While `fn()` is true the page cannot drive the car out of its bay
     * (the garage holds it until its hood is shut); null lets it go.
     * `held` says whether it held the car back on the last frame.
     */
    setHold(fn) {
      hold = fn;
    },
    get held() {
      return held;
    },
    get departing() { return departing; },
    /** Blink the lamps, as a key fob does. */
    flash() {
      fob = 0;
    },
    stops,
    get u() {
      return u;
    },
    get speed() {
      return v;
    },
    get mode() {
      return mode;
    },

    /**
     * One frame of the page (not the intro). `ids`, `position`, `locals`
     * are the stage's; `jump` lands the car on its goal instead of driving
     * there (a deep link, a long nav jump, the first frame).
     */
    drive(dt, { ids, position, locals, aspect, jump = false }) {
      clock += dt;
      let want = goalFor(ids, position, locals, aspect);
      departing = mode === "road" && u >= stops.bay - 0.1 && want < u;
      held = departing && Boolean(hold?.({ mode: "road", cut: jump }));
      if (held) want = u;
      if (mode === "drift") {
        if (echoes) echoes.hide();
        // The intro let go. If the drift itself was cut short, there is no
        // parking to finish: the car is simply at the curb.
        if (lastD >= PARK_FROM && park) {
          mode = "park";
          parkT = lastD - PARK_FROM;
        } else {
          mode = "road";
          u = want;
          v = 0;
          placed = false;
        }
      }
      car.visible = true;
      if (mode === "park") {
        if (jump) {
          mode = "road";
          u = want;
          v = 0;
          placed = false;
        } else {
          parkT += dt;
          parkFrame(parkT, dt, clock);
          if (parkT >= park.stop.duration) {
            mode = "road";
            u = park.curb;
            v = 0;
            placed = true;
          }
          finish(clock, dt);
          return;
        }
      }

      // The road.
      if (!placed || jump) {
        u = want;
        v = 0;
        accel = 0;
        placed = true;
        drift.reset();
      }
      const before = v;
      let next = u + (want - u) * (1 - Math.exp(-dt * FOLLOW));
      v = dt > 0 ? (next - u) / dt : 0;
      if (Math.abs(v) > VMAX) {
        v = Math.sign(v) * VMAX;
        next = u + v * dt;
      }
      next = clamp(next, 0, road.length);
      const ds = next - u;
      u = next;
      accel = dt > 0 ? (v - before) / dt : 0;
      placeOnRoad(dt, ds);
      const braking = Math.abs(v) > 0.4 && Math.abs(v) < Math.abs(before) - 0.02;
      brake += ((braking ? 1 : 0) - brake) * (1 - Math.exp(-dt * 10));
      reverse += ((v < -0.3 ? 1 : 0) - reverse) * (1 - Math.exp(-dt * 8));
      setLamps();
      if (Math.abs(v) > 0.5) drift.pushTrails(lamps.tailL, lamps.tailR, Math.abs(v), clock);
      finish(clock, dt);
    },

    /**
     * One frame of the braindance (src/braindance): the car on the road at
     * `at` metres, moving at `speed` metres a second, exactly where the
     * recording has it, so a scrub or a rewind puts it back where it was.
     * A jump of more than a car's length is a cut: no wheel spin across it,
     * and the light trails start again.
     */
    directed(dt, { u: at, v: speed = 0 }) {
      clock += dt;
      held = false;
      mode = "road";
      car.visible = true;
      let next = clamp(at, 0, road.length);
      departing = u >= stops.bay - 0.1 && next < u;
      held = departing && Boolean(hold?.({ mode: "directed", cut: Math.abs(next - u) > 6 }));
      if (held) { next = u; speed = 0; }
      const ds = next - u;
      const cut = !placed || Math.abs(ds) > 6;
      const before = v;
      u = next;
      v = pace = speed;
      accel = cut || dt <= 0 ? 0 : (v - before) / dt;
      placed = true;
      if (cut) {
        drift.reset();
        steer = clamp(Math.atan(rig.wheelbase * road.curvatureAt(u)), -0.55, 0.55);
      }
      placeOnRoad(dt, cut ? 0 : ds);
      const braking = Math.abs(v) > 0.4 && accel < -0.8;
      brake += ((braking ? 1 : 0) - brake) * (1 - Math.exp(-Math.abs(dt) * 10));
      reverse += ((v < -0.3 ? 1 : 0) - reverse) * (1 - Math.exp(-Math.abs(dt) * 8));
      setLamps();
      if (!cut && Math.abs(v) > 0.5) drift.pushTrails(lamps.tailL, lamps.tailR, Math.abs(v), clock);
      finish(clock, Math.abs(dt));
    },

    /**
     * One frame of the braindance's free roam (src/braindance/roam): the
     * car where the player's simulation has it, at `x, y, z` (its wheels'
     * contact height), turned to `heading` (0 faces +z), tipped by `pitch`
     * and `roll` (the ground under it, if the body leans on it: `ground`
     * high, `slope` and `camber`), moving at `speed` metres a second along its
     * nose (negative backs up), its front wheels at `steer` radians, having
     * rolled `ds` metres since the last frame. `brake` and `reverse` are the
     * lamps, 0..1. `cut` is a jump (a spawn, a reset): no wheel spin across
     * it and the light trails start again. Call `endFree` on the way out.
     */
    free(dt, { x, y = 0, z, heading, pitch = 0, roll = 0, slope = pitch, camber = roll, ground: under = y, speed = 0, steer: toSteer = 0, ds = 0, brake: toBrake = 0, reverse: toReverse = 0, cut = false, v: along = speed, above = false }) {
      pace = along;
      clock += dt;
      held = false;
      if (mode !== "free" || cut || !placed) drift.reset();
      mode = "free";
      placed = true;
      car.visible = true;
      const before = v;
      v = speed;
      accel = cut || dt <= 0 ? 0 : (v - before) / dt;
      departing = Math.hypot(car.position.x - bayAt.x, car.position.z - bayAt.z) < 0.15 && Math.hypot(x - car.position.x, z - car.position.z) > 0.0001;
      if (departing) {
        held = Boolean(hold?.({ mode: "free", cut }));
        if (held) { x = car.position.x; y = car.position.y; z = car.position.z; heading = car.rotation.y; pitch = car.rotation.x; roll = car.rotation.z; speed = 0; ds = 0; v = 0; }
      }
      car.position.set(x, y, z);
      // Heading first, then the slope in the car's own frame.
      car.rotation.set(pitch, heading, roll, "YXZ");
      steer = cut ? toSteer : steer + (toSteer - steer) * (1 - Math.exp(-dt * 14));
      for (const st of rig.steers) st.rotation.y = steer;
      if (!cut) for (const w of rig.wheels) w.rotation.x += ds / rig.radius;
      brake += (toBrake - brake) * (1 - Math.exp(-dt * 12));
      reverse += (toReverse - reverse) * (1 - Math.exp(-dt * 8));
      setLamps();
      // (Seen from over the road the tail lamps are flat shapes, and a glow on
      // a car thrown tail up was a red ball beside it.)
      if (above) for (const m of lamps.tails) m.uniforms.uGain.value = 0;
      if (!cut && Math.abs(v) > 0.5) drift.pushTrails(lamps.tailL, lamps.tailR, Math.abs(v), clock);
      finish(clock, dt);
      // The shadow and the headlamps' pool lie on the ground the car is on.
      contact.position.y = under;
      contact.rotation.set(slope, heading, camber, "YXZ");
      ground.mesh.position.y = under + 0.03;
    },

    /** Free roam is over: the car is the road's again (`directed`, `drive`). */
    endFree() {
      if (mode !== "free") return;
      mode = "road";
      placed = false;
      v = 0;
      accel = 0;
      car.rotation.set(0, car.rotation.y, 0, "XYZ");
      contact.rotation.set(0, car.rotation.y, 0, "XYZ");
      contact.position.y = 0;
      ground.mesh.position.y = 0.03;
      ROAD_SPEED.value = 0;
      drift.reset();
    },

    setRims(k) {
      rims = k;
    },

    /** The intro starts: the car belongs to the song clock until drive(). */
    beginDrift() {
      mode = "drift";
      lastD = -Infinity;
      park = null;
      drift.reset();
    },

    /**
     * One frame of the intro at song second `now`, `d` seconds after the
     * drop, for a viewport of `aspect` (xScale as the drift computes it).
     */
    cinematic(d, now, dt, aspect, xScale) {
      mode = "drift";
      if ((lastD < 0 && d >= 0) || d < lastD || d - lastD > 0.3) drift.reset();
      lastD = d;
      if (echoes) echoes.update(d, xScale);
      if (!park || park.xScale !== xScale || park.aspect !== aspect) planPark(xScale, aspect);
      car.visible = now >= IGNITION;
      if (d < 0) {
        const start = runUp(now, runMark);
        drift.place(start, d, dt);
        brake = smoothstep(IGNITION, IGNITION + 0.12, now) * (1 - smoothstep(IGNITION + 0.55, IGNITION + 0.78, now));
        reverse = 0;
      } else if (d <= PARK_FROM) {
        const pose = poseAt(d, xScale);
        const { spin } = drift.place(pose, d, dt);
        car.updateMatrixWorld(true);
        if (d >= 0 && spin > 0.12 && dt > 0) drift.emitSmoke(pose, dt * 0.66, now);
        if (d >= 0) drift.pushTrails(lamps.tailL, lamps.tailR, pose.speed, now);
        brake = 0;
      } else {
        parkFrame(d - PARK_FROM, dt, now);
      }
      if (d <= PARK_FROM) setLamps();
      clock = now;
      finish(now, dt);
    },

    dispose() {
      ROAD_SPEED.value = 0;
      if (inspection) car.remove(inspection.root);
      inspection = null;
      scene.remove(car, lights);
      lighting.dispose();
      preparedGeometries.forEach((g) => g.dispose());
      slimmed.geometries.forEach((g) => g.dispose());
      slimmed.material?.dispose();
      standIn.geometry.dispose();
      standIn.material.dispose();
      if (echoes) echoes.dispose();
      shadow.dispose();
      lines?.dispose();
      lamps.dispose();
      ground.dispose();
      drift.dispose();
      if (scene.environment === envMap) scene.environment = null;
      street.dispose();
      car.userData.dispose();
    },
  };
}
