// src/three/teardown/scene.js: the homepage's two cars, one coming apart.
//
// One transparent canvas over the whole window, between the sections' flat
// grounds and their words, so the page's colour and its giant type show
// round and behind the car. This draws whatever it is told: `read(now)` is
// asked once a frame for the state to draw (src/front/story.js
// works it out from the scroll) and says whether anything is still moving.
// Nothing is drawn when nothing changes.
//
// Its own lazy chunk, with three.js shared with the playground's.
import * as THREE from "three";
import { cars, preloadCar, createObject } from "../car/object.js";
import { tookOf } from "../car/ahead.js";
import { slimSteps, INSPECT_RIG } from "../car/slim.js";
import { around, driven } from "../../front/story.js";
import { CORNERS, takeApart } from "./pieces.js";
import { createBeams } from "./beams.js";
import { createCube } from "./cube.js";
import { createPanel } from "./panel.js";
import { createPlate } from "./plate.js";
import { createRelief } from "./relief.js";
import { LEVELS, govern, sharpness, start } from "./governor.js";
import { gather, warm } from "./prepare.js";
import { createPace } from "./slices.js";

const { clamp, lerp, smoothstep, degToRad } = THREE.MathUtils;
// A model of which nothing has come for this long is not coming. One that is
// only slow is waited for: the pictures hold the page meanwhile.
const QUIET_MS = 20000;
// How long the S4, once here, waits for the S6 before the page goes on
// without it, and how long the S6 takes to drive in when it comes after that.
// It is not waited for at all when the S4 was SLOW_MS on the way: the S6 is
// then as long again, and the page has waited enough.
const PATIENCE_MS = 2500;
const SLOW_MS = 4000;
const LATE_MS = 1500;
// Getting the rest ready costs a frame here and there, which says nothing of
// the machine: how it keeps up is judged after that, or after this long.
const JUDGE_MS = 4000;

// How much of the burst's travel is each piece's own; the rest is waiting.
const OWN = 0.55;
// How far the slider brings the S6 down, in metres: the playground's own
// illustration of it (MAX_DROP in src/world/garage-cars.js), not a ride
// height anyone gave.
const MAX_DROP = 0.055;
const PAINT = { S4_metallic_grey: 0.16, S6_Quartz_Gray_paint: 0.18 };
const HEAD = 0xeaf4ff;
const TAIL = 0xff2a14;

/** The room the car stands in, as light: its walls are the section's own
 *  ground, so the paint picks the page's colour up, under white panels for
 *  the highlights and black ones for the edges. */
function room(pmrem, ground) {
  const env = new THREE.Scene();
  const disposables = [];
  const add = (geometry, color, intensity, position, rotation = [0, 0, 0]) => {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    env.add(mesh);
    disposables.push(geometry, material);
  };
  const flat = Math.PI / 2;
  if (ground === "ink") {
    add(new THREE.BoxGeometry(40, 16, 40), 0xffffff, 0.04, [0, 6, 0]);
    add(new THREE.PlaneGeometry(9, 3.4), 0xf2f6ff, 2.3, [0, 7, 0], [flat, 0, 0]);
    add(new THREE.PlaneGeometry(16, 0.7), 0xffffff, 4.2, [-8, 3.6, 6], [0, -Math.PI / 4, 0]);
    add(new THREE.PlaneGeometry(16, 0.7), 0xffffff, 3.2, [8, 3.6, 6], [0, Math.PI / 4, 0]);
    add(new THREE.PlaneGeometry(26, 1.6), 0xfcee0a, 1.7, [0, 3.4, -12]);
    add(new THREE.PlaneGeometry(18, 0.8), 0xfcee0a, 1.1, [11, 1.2, -2], [0, flat, 0]);
    add(new THREE.PlaneGeometry(18, 0.8), 0xffffff, 1.3, [-11, 1.2, -2], [0, flat, 0]);
  } else if (ground === "city") {
    // Down a street of signs. They stand in a ring on either side, round the
    // axle's line, so turning the room (pose) runs them past the car, over it
    // and, as a wet road would, under it, and they never run out.
    add(new THREE.BoxGeometry(40, 16, 40), 0x7d8296, 0.34, [0, 0, 0]);
    const SIGNS = [0xff2fa0, 0x24d8ff, 0xffb347, 0xff4a2f, 0x7a6bff, 0x24d8ff, 0xfcee0a, 0xff2fa0, 0x3dffc0];
    for (const x of [-7.5, 7.5]) {
      SIGNS.forEach((_, i) => {
        const turn = ((i + (x > 0 ? 0.5 : 0)) / SIGNS.length) * 2 * Math.PI;
        const color = SIGNS[(i * 2 + (x > 0 ? 3 : 0)) % SIGNS.length];
        add(new THREE.PlaneGeometry(1.1 + (i % 3) * 0.5, 3 + (i % 2) * 1.4), color, 9, [x, Math.sin(turn) * 6.4, Math.cos(turn) * 6.4], [Math.PI / 2 - turn, x < 0 ? 0.7 : -0.7, 0]);
      });
    }
    // Lamps across the road, one after another, all the way round: the car's
    // back has the ones it has just gone under.
    for (let i = 0; i < 8; i++) {
      const turn = ((i + 0.3) / 8) * 2 * Math.PI;
      add(new THREE.PlaneGeometry(9, i % 2 ? 0.5 : 1.3), i % 2 ? 0xd6ecff : 0xfff0e0, i % 2 ? 5 : 3.2, [0, Math.sin(turn) * 7.6, Math.cos(turn) * 7.6], [Math.PI / 2 - turn, 0, 0]);
    }
  } else {
    // Grey paint in a wholly yellow room is olive, so the walls are only
    // tinted; the full colour comes up from the floor, along the sills.
    add(new THREE.BoxGeometry(40, 16, 40), ground === "volt" ? 0xc9c7b4 : 0xd8d6d0, ground === "volt" ? 0.42 : 0.4, [0, 6, 0]);
    add(new THREE.PlaneGeometry(40, 40), ground === "volt" ? 0xfcee0a : 0xeceae4, ground === "volt" ? 0.13 : 0.5, [0, -1.9, 0], [flat, 0, 0]);
    add(new THREE.PlaneGeometry(12, 5), 0xffffff, 4.6, [0, 8, 0], [flat, 0, 0]);
    add(new THREE.PlaneGeometry(14, 1.1), 0xffffff, 6.5, [-9, 4, 6], [0, -Math.PI / 4, 0]);
    add(new THREE.PlaneGeometry(14, 1.1), 0xffffff, 5, [9, 4, 6], [0, Math.PI / 4, 0]);
    // Low in front, for the bumpers and the grilles' frames.
    if (ground === "volt") add(new THREE.PlaneGeometry(12, 0.5), 0xffffff, 2.6, [0, 0.5, 13]);
    // The dark the bright room needs, for the car to have edges.
    add(new THREE.PlaneGeometry(30, 2.6), 0x000000, 0, [0, 1.2, 15]);
    add(new THREE.PlaneGeometry(30, 2.6), 0x000000, 0, [0, 1.2, -15]);
    add(new THREE.PlaneGeometry(30, 2.2), 0x000000, 0, [15, 1.4, 0], [0, flat, 0]);
    add(new THREE.PlaneGeometry(30, 2.2), 0x000000, 0, [-15, 1.4, 0], [0, flat, 0]);
  }
  const target = pmrem.fromScene(env, 0.02);
  for (const d of disposables) d.dispose();
  return target;
}

/** A car's shadow on the page: dark close under it, soft past its edge. */
function shadowPlane() {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uHalf: { value: new THREE.Vector2(0.92, 2.36) }, uAlpha: { value: 0 } },
    vertexShader: "varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      varying vec2 vAt; uniform vec2 uHalf; uniform float uAlpha;
      void main() {
        vec2 q = abs(vAt) - (uHalf - 0.35);
        float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.35;
        float a = 0.62 * (1.0 - smoothstep(-0.5, 0.08, d)) + 0.26 * (1.0 - smoothstep(-0.2, 0.7, d));
        gl_FragColor = vec4(0.0, 0.0, 0.0, a * uAlpha);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 7.4), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.004;
  mesh.renderOrder = -1;
  return mesh;
}

/** The tail lamps on the road behind the S4, two pools that run into one, in
 *  the car's own metres: across, and back from the bumper. */
function tailPlane() {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uOn: { value: 0 } },
    vertexShader: "varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      varying vec2 vAt; uniform float uOn;
      float pool(vec2 v) { v.y *= 0.42; return exp(-dot(v, v) * 2.4); }
      void main() {
        vec2 v = vec2(vAt.x, vAt.y + 2.0);
        float a = (pool(v - vec2(0.62, 0.0)) + pool(v + vec2(0.62, 0.0))) * smoothstep(-2.5, -1.2, vAt.y) * smoothstep(2.5, 0.6, vAt.y);
        gl_FragColor = vec4(vec3(1.0, 0.13, 0.09) * a * uOn, a * uOn);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -1;
  mesh.visible = false;
  return mesh;
}

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.16, "rgba(255,255,255,0.55)");
  grad.addColorStop(0.45, "rgba(255,255,255,0.12)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A sprite's quad. three draws every sprite on the page from one geometry
 *  of its own, kept for the page's life, and each renderer that draws it
 *  hangs a listener on it that holds the renderer and its canvas for as
 *  long; one of this scene's own goes with the rest. */
function spriteGeometry() {
  const geometry = new THREE.BufferGeometry();
  const buffer = new THREE.InterleavedBuffer(new Float32Array([-0.5, -0.5, 0, 0, 0, 0.5, -0.5, 0, 1, 0, 0.5, 0.5, 0, 1, 1, -0.5, 0.5, 0, 0, 1]), 5);
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute("position", new THREE.InterleavedBufferAttribute(buffer, 3, 0, false));
  geometry.setAttribute("uv", new THREE.InterleavedBufferAttribute(buffer, 2, 3, false));
  return geometry;
}

/** three's lookup textures belong to the page, not to a renderer, and hold
 *  on to every renderer that drew with them. */
function releaseLut(renderer, scene) {
  let lut = null;
  scene.traverse((o) => {
    if (lut || !o.material) return;
    for (const m of [].concat(o.material)) lut ??= renderer.properties.get(m).uniforms?.dfgLUT?.value ?? null;
  });
  lut?.dispose();
}

// WebGL drawn by the processor. Asked for with `failIfMajorPerformanceCaveat`
// most browsers refuse it; the names are for those that do not.
const SOFTWARE = /swiftshader|llvmpipe|softpipe|basic render|software/i;
function drawnInSoftware(gl) {
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return SOFTWARE.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
}

/**
 * `mostRatio` is the highest pixel ratio worth drawing at; the canvas is
 * drawn at less on a very large screen and on a machine that cannot keep up
 * (governor.js). `things` and `films` are what the page has for later: the
 * photographs that turn, and the panels' posters.
 */
export function mountTeardown(canvas, { mostRatio = 1, read, things: later = [], films = [], onSix, onReady, onFail }) {
  let alive = true;
  let teardown = () => {};
  const fail = (error) => {
    if (!alive) return;
    alive = false;
    if (import.meta.env.DEV && error) console.error(error);
    teardown();
    onFail?.();
  };
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
  if (!gl || drawnInSoftware(gl)) {
    fail();
    return { wake() {}, stop() {}, flash() {} };
  }
  const lost = (e) => {
    e.stopImmediatePropagation();
    fail();
  };
  canvas.addEventListener("webglcontextlost", lost);
  // Asked for before anything is built here: they come meanwhile.
  const leaving = new AbortController();
  const asked = { within: QUIET_MS, signal: leaving.signal };
  const first = preloadCar("s4", asked);
  const second = preloadCar("s6", asked).then(() => true, () => false);
  first.catch(() => {});
  const pace = createPace({ signal: leaving.signal });
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.autoClear = false;
  renderer.debug.checkShaderErrors = import.meta.env.DEV;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(25, 1, 0.1, 200);
  const rooms = {};
  const light = async () => {
    const pmrem = new THREE.PMREMGenerator(renderer);
    try {
      for (const ground of ["volt", "bone", "ink", "city"]) {
        await pace();
        rooms[ground] = room(pmrem, ground);
      }
    } finally {
      pmrem.dispose();
    }
  };
  const EXPOSURE = { volt: 1.14, bone: 1.02, ink: 1.35, city: 1.5 };

  const owned = [];
  const s4 = new THREE.Group();
  const s6 = new THREE.Group();
  s6.visible = false;
  const shade4 = shadowPlane();
  const shade6 = shadowPlane();
  shade6.material.uniforms.uHalf.value.set(0.96, 2.46);
  const beams = createBeams();
  const plate = createPlate();
  const tail = tailPlane();
  scene.add(s4, s6, shade4, shade6, tail, beams.node, plate.node);

  let pieces = null;
  let panels = [];
  let away = {};
  const lamps = [];
  const glows = [];
  let six = null;
  // The S6 is not coming; or when it came, if that was after the page went on.
  let alone = false;
  let came = -1;
  let ready = false;
  let raf = 0;
  let width = 0;
  let height = 0;
  let flashFrom = -1;
  const glow = glowTexture();
  const quad = spriteGeometry();
  owned.push(glow, quad, beams, plate);

  const dress = (car) => {
    car.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = false;
      o.receiveShadow = false;
      const m = o.material;
      const name = m.name.replace(/\.\d+$/, "");
      if (PAINT[name] !== undefined) m.roughness = PAINT[name];
      if (/cast_supercharger|coolant_reservoir/.test(name)) m.color.multiplyScalar(0.42);
      // Near black, they are one dark lump once the car is open.
      if (/charcoal_interior|engine_textured_plastic/.test(name)) {
        m.color.set(0x34393f);
        m.roughness = 0.62;
      }
      if (/tinted_glass|window_glass_tint/.test(m.name)) {
        m.color.set(0x0b0e12);
        m.roughness = 0.06;
        m.metalness = 0;
        m.transparent = true;
        m.opacity = 0.82;
        m.side = THREE.DoubleSide;
      }
    });
  };

  // A lit material, at rest and at full, as a multiple of the model's own.
  const lampOf = (material, rest, full) => {
    const lit = material.emissive?.getHex() > 0 || material.emissiveMap;
    if (lit && !lamps.some((l) => l.material === material)) lamps.push({ material, base: material.emissiveIntensity, rest, full });
  };
  // `side` is 1 on the driver's side of the car and -1 on the other.
  const glowOn = (node, front, z, side) => {
    const material = new THREE.SpriteMaterial({ map: glow, color: front ? HEAD : TAIL, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false });
    const sprite = new THREE.Sprite(material);
    sprite.geometry = quad;
    sprite.position.z = z;
    node.add(sprite);
    owned.push(material);
    glows.push({ sprite, front, side });
  };

  const placeFirst = async () => {
    const car = await createObject("s4", { between: pace, signal: leaving.signal });
    owned.push({ dispose: () => car.userData.dispose() });
    for (const child of [...car.children]) if (!child.getObjectByName("body")) child.removeFromParent();
    dress(car);
    // The diffuser's fins stand edge on to whoever is behind the car, and a
    // fourteen millimetre edge with a lamp in it is a wire.
    let fin = null;
    car.traverse((o) => {
      if (!o.isMesh || !/^carbon_diffuser_fin/.test(o.name)) return;
      fin ??= Object.assign(o.material.clone(), { roughness: 1, clearcoat: 0, envMapIntensity: 0.12 });
      o.material = fin;
    });
    if (fin) owned.push(fin);
    let tint = null;
    let paint = null;
    car.traverse((o) => {
      if (!o.isMesh) return;
      if (/tinted_glass/.test(o.material.name)) tint ??= o.material;
      if (/metallic_grey/.test(o.material.name)) paint ??= o.material;
      lampOf(o.material, 0.7, 7);
    });
    const parts = await pace.run(takeApart(car));
    pieces = parts.pieces;
    if (parts.paint) parts.paint.clearcoatRoughness = 0.05;
    owned.push(parts);
    s4.add(car);
    s4.updateMatrixWorld(true);
    // Off the page: outward from the middle of the car, each its own way,
    // and always some way up or down so the four sides do not line up.
    const middle = new THREE.Vector3(0, 0.6, 0);
    for (const piece of Object.values(pieces)) {
      const d = piece.home.clone().add(piece.to).sub(middle);
      if (d.lengthSq() < 0.05) d.set(0.2, -1, -0.4);
      d.y += Math.sin(piece.home.z * 7 + piece.home.x * 11) * 0.5;
      away[piece.name] = d.normalize().multiplyScalar(9);
    }
    panels = [
      createPanel(pieces.windscreen, { from: [0, -0.55, -1], right: 1, skin: tint }),
      createPanel(pieces.hood, { from: [0, -1, -0.32], right: 1, skin: paint, arc: 0.9 }),
      createPanel(pieces.backlight, { from: [0, -0.8, 1], right: -1, skin: tint }),
    ];
    for (const panel of panels) {
      scene.add(panel.node);
      owned.push(panel);
    }
    for (const [name, front] of [["head_l", 1], ["head_r", 1], ["tail_l", 0], ["tail_r", 0]]) {
      glowOn(pieces[name].node, front, (front ? 1 : -1) * pieces[name].size.z * 0.5, Math.sign(pieces[name].home.x));
    }
  };

  const placeSecond = async () => {
    const car = await createObject("s6", { between: pace, signal: leaving.signal });
    owned.push({ dispose: () => car.userData.dispose() });
    dress(car);
    car.updateMatrixWorld(true);
    // Where its lamps are, before they are merged into the rest.
    const lights = Object.fromEntries(["headlight_l", "headlight_r", "taillight_l", "taillight_r"].map((name) => [name, new THREE.Box3().setFromObject(car.getObjectByName(name))]));
    const merged = await pace.run(slimSteps(car, { rig: INSPECT_RIG, keepUnderHood: true }));
    if (merged.material) merged.material.clearcoatRoughness = 0.05;
    owned.push({ dispose: () => {
      merged.geometries.forEach((g) => g.dispose());
      merged.material?.dispose();
    } });
    s6.add(car);
    s6.updateMatrixWorld(true);
    six = car;
    // Its daytime strips and tail lamps are lit at rest, its low beams only
    // at full.
    car.traverse((o) => o.isMesh && lampOf(o.material, /DRL_LED|tail_/.test(o.material.name) ? 0.4 : 0, 1.6));
    for (const [name, front] of [["headlight_l", 1], ["headlight_r", 1], ["taillight_l", 0], ["taillight_r", 0]]) {
      const node = lights[name];
      const holder = new THREE.Object3D();
      node.getCenter(holder.position);
      holder.position.z = front ? node.max.z : node.min.z;
      car.userData.parts.body.attach(holder);
      glowOn(holder, front, 0, Math.sign(holder.position.x));
    }
  };

  // A car's shadow goes where it does.
  const stand = (shade, car, alpha) => {
    shade.position.set(car.position.x, 0.004, car.position.z);
    shade.rotation.set(-Math.PI / 2, 0, car.rotation.y);
    shade.material.uniforms.uAlpha.value = alpha;
  };

  const centre = new THREE.Vector3();
  const v = new THREE.Vector3();
  const sight = new THREE.Vector3();
  const lens4 = new THREE.Vector3();
  const off = new THREE.Vector3();
  const pose = (frame) => {
    const { state: s, slot } = frame;
    // The camera: round the target at a set distance, so the perspective is
    // the same on every screen, and zoomed until `w` by `h` metres fill the
    // slot. Then the picture is slid so the target sits in the slot's middle.
    // Without the S6 the S4 has the middle to itself.
    const solo = alone ? Math.min(1, Math.abs(s.x4) / 0.62) : 0;
    const scale = Math.min(slot.w / lerp(s.w, 4.9, solo), slot.h / s.h);
    const az = degToRad(s.az + frame.px * 3.2);
    const el = degToRad(s.el - frame.py * 1.6);
    centre.set(lerp(s.tx, s.x4, solo), s.ty, s.tz);
    camera.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(s.d).add(centre);
    camera.lookAt(centre);
    camera.fov = clamp((2 * Math.atan(height / (2 * s.d * scale)) * 180) / Math.PI, 1, 120);
    camera.aspect = width / height;
    camera.setViewOffset(width, height, width / 2 - (slot.x + slot.w / 2), height / 2 - (slot.y + slot.h / 2), width, height);
    camera.updateMatrixWorld(true);

    if (scene.environment !== rooms[s.ground].texture) scene.environment = rooms[s.ground].texture;
    // On the road at night a street lamp goes over the car between one stop
    // and the next: the room turns round it once. Under the open hood there is
    // a light on.
    renderer.toneMappingExposure = EXPOSURE[s.ground] * (1 - 0.3 * s.beam) * (1 + 1.1 * s.hood6);
    const { city } = frame;
    scene.environmentRotation.x = frame.road && s.ground === "ink" ? 2 * Math.PI * (frame.road.at % 1) - 0.95 * s.beam : city && s.ground === "city" ? -city.driven / 700 : 0;
    const deep = renderer.getPixelRatio();
    plate.set(city, width, height, (height - city?.bottom) * deep, (height - city?.top) * deep);

    // The S4.
    const yaw4 = degToRad(s.yaw4);
    s4.position.set(s.x4 + Math.sin(yaw4) * s.roll, s.lift, Math.cos(yaw4) * s.roll);
    s4.rotation.y = yaw4;
    const spin = s.roll / 0.34325 + (city?.driven ?? 0) * 0.021;
    let seen = false;
    // Which way the camera is, from the car: no piece goes off that way, or
    // it would fill the page as it passed.
    lens4.copy(camera.position).sub(centre).normalize();
    lens4.applyAxisAngle(camera.up, -yaw4);
    for (const piece of Object.values(pieces)) {
      const own = clamp((s.burst - piece.wait * (1 - OWN) * 1.6) / OWN, 0, 1);
      const b = own * own * (3 - 2 * own);
      const gone = s.away;
      const { node, home, to } = piece;
      node.position.copy(home).addScaledVector(to, b);
      if (gone > 0) {
        off.copy(away[piece.name]).multiplyScalar(gone * gone);
        const toward = off.dot(lens4);
        if (toward > 0) off.addScaledVector(lens4, -toward);
        node.position.add(off);
      }
      node.rotation.set(piece.turn.x * b, piece.turn.y * b, piece.turn.z * b);
      if (gone > 0) {
        node.rotation.x += gone * 1.1 * Math.sign(away[piece.name].z || 1);
        node.rotation.z += gone * 0.7 * Math.sign(away[piece.name].x || 1);
      }
      if (/^(rim|tyre|cap|disc)_/.test(piece.name)) node.rotation.x += spin;
      if (frame.float > 0 && b > 0) node.position.y += Math.sin(frame.now / 900 + home.z * 2.1 + home.x * 3.7) * 0.012 * b * frame.float;
      node.visible = gone < 0.98;
      seen ||= node.visible;
    }
    s4.visible = seen && Math.abs(s.roll) < 13.5;
    s4.updateMatrixWorld(true);
    stand(shade4, s4, s4.visible ? s.shadow * (1 - s.away) * clamp(1 - s.lift * 1.4, 0, 1) * (s.ground === "city" ? 1.45 : 1) : 0);

    // On a street its tail lamps are on the road behind it, brighter as they
    // flash.
    const inCity = s.ground === "city" && s4.visible;
    tail.visible = inCity;
    if (inCity) {
      tail.position.set(s4.position.x - Math.sin(yaw4) * 4.4, 0.006, s4.position.z - Math.cos(yaw4) * 4.4);
      tail.rotation.set(-Math.PI / 2, 0, yaw4);
      tail.material.uniforms.uOn.value = 0.75 * s.lamps;
    }

    // The S6, along its own heading.
    s6.visible = Boolean(six) && around(s.six);
    shade6.visible = s6.visible;
    let arriving = false;
    if (s6.visible) {
      let at = s.six;
      if (came >= 0) {
        const t = (frame.now - came) / LATE_MS;
        arriving = t < 1;
        if (arriving) at = lerp(2 * Math.ceil(s.six / 2) - 2, s.six, clamp(t, 0, 1));
        else came = -1;
      }
      const z = driven(at);
      const yaw = degToRad(s.yaw6);
      s6.position.set(s.x6 + Math.sin(yaw) * z, 0, s.z6 + Math.cos(yaw) * z);
      s6.rotation.y = yaw;
      stand(shade6, s6, 1);
      for (const corner of CORNERS) six.userData.parts[`wheel_${corner}`].rotation.x = z / 0.3433;
      six.userData.setLowering(s.lower * MAX_DROP);
      six.userData.setHoodProgress(s.hood6);
    }
    // Its headlights on the road (road.js): how far apart things are there is
    // set in the page's pixels, so it is turned into the ground's metres.
    const { road } = frame;
    const metres = (scale * s.d) / (s.d + s.ty);
    const dpr = renderer.getPixelRatio();
    beams.set({ on: road && s6.visible ? s.beam : 0, car: s6, road: road?.gone / metres, span: road?.span / metres, bottom: (height - road?.bottom) * dpr + 1, top: (height - road?.top) * dpr - 1 });

    // The lamps, and a flash of them when asked.
    let level = s.lamps;
    let flashing = false;
    if (flashFrom >= 0) {
      const t = frame.now - flashFrom;
      flashing = t < 620;
      if (flashing) level = Math.max(level, t % 300 < 170 ? 1.5 : 0.25);
      else flashFrom = -1;
    }
    for (const { material, base, rest, full } of lamps) material.emissiveIntensity = base * (rest + full * level);
    sight.copy(camera.position).sub(centre).normalize();
    for (const { sprite, front, side } of glows) {
      // A lamp looks out past its own corner of the car, so the far one of a
      // pair is round the bend, and has no glow to float beside the car.
      v.set(side * 0.55, 0, front ? 0.83 : -0.83).transformDirection(sprite.parent.matrixWorld);
      const facing = smoothstep(v.dot(sight), 0.5, 0.9);
      sprite.material.opacity = clamp(level, 0, 1.4) * facing * (front ? 0.95 : 0.6);
      sprite.scale.setScalar(lerp(0.3, front ? 0.62 : 0.6, clamp(level, 0, 1)));
      sprite.visible = level > 0.01;
    }

    let playing = false;
    panels.forEach((panel, i) => {
      const screen = frame.screens[i];
      panel.film(screen?.source);
      panel.set(s[`s${i}`], s4, screen?.rect, width, height, camera);
      // Once it has landed the page's own film is over it, and there is
      // nothing here to keep up with.
      playing ||= panel.node.visible && panel.live && s[`s${i}`] <= 0.992;
    });
    return playing || flashing || arriving;
  };

  const label = (frame) => {
    for (const { el, piece, nudge } of frame.labels) {
      const node = piece === "s6" ? six : pieces[piece]?.node;
      if (!node) continue;
      node.localToWorld(v.set(...nudge)).project(camera);
      // Kept whole on the page when its part is near an edge.
      const edge = Math.min(width - 16, frame.slot.x + frame.slot.w);
      const x = clamp(((v.x + 1) / 2) * width, 16, Math.max(16, edge - el.offsetWidth));
      el.style.translate = `${x.toFixed(1)}px ${(((1 - v.y) / 2) * height).toFixed(1)}px`;
    }
  };

  // The things that are not cars (relief.js, cube.js), each in its own small
  // scene, seen by a lens of its own set on its place in the page. Fetched
  // when first asked for; until then the page shows its flat picture.
  const lens = new THREE.PerspectiveCamera(25, 1, 0.1, 100);
  const things = new Map();
  const build = async (thing) => {
    const made = thing.id === "cube" ? createCube(rooms.bone.texture) : await createRelief(thing);
    if (!alive) return made.dispose();
    owned.push(made);
    await renderer.compileAsync(made.scene, lens);
    for (const texture of made.textures ?? []) {
      await pace();
      renderer.initTexture(texture);
    }
    made.pose({ yaw: 0, pitch: 0, solved: 0 });
    await rehearse(made.scene, lens);
    things.set(thing.id, made);
    wake();
  };
  const making = new Map();
  const make = (thing) => {
    if (!making.has(thing.id)) making.set(thing.id, build(thing));
    return making.get(thing.id);
  };
  const place = (thing) => {
    const made = things.get(thing.id);
    if (!made) {
      make(thing).catch(() => {});
      return;
    }
    made.pose(thing);
    const { rect } = thing;
    lens.position.set(0, 0, made.d);
    lens.aspect = width / height;
    lens.fov = clamp((2 * Math.atan(height / (2 * made.d * Math.min(rect.w / made.w, rect.h / made.h))) * 180) / Math.PI, 1, 120);
    lens.setViewOffset(width, height, width / 2 - (rect.x + rect.w / 2), height / 2 - (rect.y + rect.h / 2), width, height);
    renderer.clearDepth();
    renderer.render(made.scene, lens);
    if (thing.el.dataset.on !== "true") thing.el.dataset.on = "true";
  };

  // Draw all there is in `what`, shown or not, to a corner of the canvas and
  // under the next frame, for what it needs to be on the graphics card.
  const rehearsals = [];
  const rehearse = (what, eye) =>
    new Promise((done) => {
      rehearsals.push(() => {
        const hidden = [];
        const culled = [];
        what.traverse((o) => {
          if (!o.visible) hidden.push(o);
          if (o.frustumCulled) culled.push(o);
          o.visible = true;
          o.frustumCulled = false;
        });
        renderer.setScissorTest(true);
        renderer.setScissor(0, 0, 1, 1);
        renderer.render(what, eye);
        renderer.setScissorTest(false);
        for (const o of hidden) o.visible = false;
        for (const o of culled) o.frustumCulled = true;
        done();
      });
      wake();
    });

  // How the frames are running (governor.js). Only those that follow one
  // another count, and not one after a rehearsal.
  let pulse = start;
  let judging = false;
  let drawn = 0;
  const keepUp = (now) => {
    const was = pulse.level;
    if (drawn && judging) pulse = govern(pulse, now - drawn);
    if (pulse.level !== was) sharpen();
    return !pulse.off;
  };

  const tick = (now) => {
    raf = 0;
    if (!alive || !ready || document.hidden) {
      drawn = 0;
      return;
    }
    if (!keepUp(now)) {
      fail();
      return;
    }
    const frame = read(now);
    if (!frame) {
      drawn = 0;
      return;
    }
    const rehearsal = rehearsals.shift();
    rehearsal?.();
    renderer.clear();
    let busy = false;
    if (frame.state) {
      busy = pose(frame);
      label(frame);
      renderer.render(scene, camera);
    }
    if (frame.things.length) renderer.toneMappingExposure = EXPOSURE.bone;
    for (const thing of frame.things) place(thing);
    const more = frame.moving || busy;
    drawn = more && !rehearsal ? now : 0;
    if (more || rehearsals.length) raf = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (alive && ready && !raf) raf = requestAnimationFrame(tick);
  };

  const sharpen = () => {
    renderer.setPixelRatio(sharpness(width, height, window.devicePixelRatio, mostRatio) * LEVELS[pulse.level]);
    renderer.setSize(width, height, false);
  };
  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    width = w;
    height = h;
    sharpen();
    wake();
  };
  const watch = new ResizeObserver(resize);
  watch.observe(canvas);
  document.addEventListener("visibilitychange", wake);

  let down = false;
  teardown = () => {
    if (down) return;
    down = true;
    leaving.abort();
    cancelAnimationFrame(raf);
    watch.disconnect();
    document.removeEventListener("visibilitychange", wake);
    canvas.removeEventListener("webglcontextlost", lost);
    releaseLut(renderer, scene);
    for (const d of owned) d.dispose();
    for (const plane of [shade4, shade6, tail]) {
      plane.geometry.dispose();
      plane.material.dispose();
    }
    for (const r of Object.values(rooms)) r.dispose();
    renderer.dispose();
    if (!gl.isContextLost()) renderer.forceContextLoss();
  };

  // Both open the page, so the S4 waits a moment for the S6; on a slow
  // connection it goes on alone, and the S6 drives in when it comes. If it
  // never does, the story is the S4's.
  const settle = (here) => {
    alone = !here;
    onSix?.(here);
  };
  const lit = light();
  lit.catch(() => {});
  first
    .then(async () => {
      const both = await Promise.race([second, new Promise((done) => setTimeout(done, tookOf(cars.s4.url) > SLOW_MS ? 0 : PATIENCE_MS))]);
      if (!alive) return;
      await lit;
      await placeFirst();
      if (both) await placeSecond();
      if (!alive) return;
      scene.environment = rooms.volt.texture;
      resize();
      await renderer.compileAsync(scene, camera);
      if (!alive) return;
      ready = true;
      if (both !== undefined) settle(both);
      tick(performance.now());
      onReady?.();
      wake();
      const judge = setTimeout(() => (judging = true), JUDGE_MS);
      // Left running it would keep a page that was left for as long.
      owned.push({ dispose: () => clearTimeout(judge) });
      const rest = { alive: () => alive, scene, camera, panels, films, things: later, compile: (node) => renderer.compileAsync(node, camera, scene), rehearse, make };
      await warm(rest);
      if (both === undefined) {
        const late = await second;
        if (!alive) return;
        if (late) {
          await placeSecond();
          await renderer.compileAsync(scene, camera);
          if (!alive) return;
          await rehearse(scene, camera);
          came = performance.now();
        }
        settle(late);
        wake();
      }
      await gather(rest);
      judging = true;
      if (alive) performance.mark("td-ready");
    })
    .catch(fail);

  return {
    wake,
    flash() {
      flashFrom = performance.now();
      wake();
    },
    stop() {
      alive = false;
      teardown();
    },
  };
}
