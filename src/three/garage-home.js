// src/three/garage-home.js: Ali's S4 and S6 on the homepage.
//
// The two cars side by side on the page itself (src/front/Garage.jsx is the
// stage), glossy, in a studio made in code the way the door's car has one
// (door-car.js, and studio() below): a dim grey room, a big soft panel
// overhead, two thin strips high in front, a long band behind that draws a
// line down each shoulder, a weak fill low in front for the grilles and
// bumpers, and a trace of volt along the sills. Nothing else is drawn: no floor, only the cars'
// reflection under them fading out 0.9 m down, a soft shadow where each
// stands and the volt ring round both. The canvas is clear everywhere else,
// so the page shows through.
//
// Both cars come from the one cached download each (src/three/car/object.js),
// as the playground's garage takes them, with what a shut hood hides left
// out and their plain parts merged into a few draws (slim.js). The view and
// what the reader does to it are src/front/garage-view.js; this draws it,
// and only while it changes, the stage is on screen and the tab is in view.
//
// Its own lazy chunk, with three.js shared with the playground's.
import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { preloadCar, createObject } from "./car/object.js";
import { slim } from "./car/slim.js";
import { mergeMeshes } from "../world/merge.js";
import { LAYOUTS, VIEW, blinkLevel, cameraAt, fit, layoutFor, placement, shiftFor, FOOTPRINT } from "../front/garage-view.js";

const VOLT = 0xfcee0a;
// The reflection under the cars: how strong where a car meets the ground,
// and how far down it is gone.
const MIRROR = 0.42;
const MIRROR_DEPTH = 0.9;
// Each lamp's own strength (its model's) times this at rest and at full.
// The S4's lit details are one dim picture, the S6's strips bright already.
// A model that has not come this long after it was asked for is a failed
// load: the poster stays.
const ARRIVE_MS = 20000;
const LAMPS = { s4: { rest: 2, full: 7 }, s6: { rest: 0.4, full: 1.6 } };
// The lamps' own faces are a few pixels across at this size, so each lamp
// has a soft glow over it as the door's car does (door-car.js): this
// strong and this wide (metres) at rest and at full, and only toward
// where the lamp points.
const GLOW = { rest: 0.4, full: 1, restSize: 0.3, fullSize: 0.85 };
const HEAD = 0xeaf4ff;
const TAIL = 0xff2a14;
// The S6's lamps lit at rest: its daytime strips and its tail lamps. Its low
// beams come on only at full.
const S6_REST = /DRL_LED|tail_/;
// What the glass hides, now that it is dark on both cars: their cabins.
const HIDDEN = /^chassis_interior|^cabin$/;
const GLASS = /tinted_glass|window_glass_tint/;
// The grilles' honeycombs, the S4's three and the S6's main and lower one.
const GRILLE = /^(honeycomb_(central|left|right)|grille_divider_rib|intake_pocket_mesh_l)$/;
// The paint, glossier than the models have it so the strips read as lines:
// the S4's darker metallic grey a little more than the S6's Quartz Gray,
// whose bonnet is modelled in flatter facets that a mirror would show.
const PAINT = { S4_metallic_grey: 0.08, S6_Quartz_Gray_paint: 0.14 };
// The S6's bonnet is a few hundred large faces whose normals cannot carry a
// sharp reflection: as glossy as the rest, the panel overhead breaks up on
// it into angular patches. Softer, it is one smooth gradient.
const SATIN = { opening_hood: 0.3 };
// The room's grey (linear), a little under 2.5% of white.
const ROOM = 0.022;

/** The studio, rendered once into an environment map. Paint and glass are
 *  mostly what they reflect, so this is the light. */
function studio(renderer) {
  const env = new THREE.Scene();
  const disposables = [];
  const add = (geometry, color, intensity, position, rotation) => {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    env.add(mesh);
    disposables.push(geometry, material);
  };
  // A dim grey all round, even and far off, for the paint to show its
  // colour by: each grey keeps its own share of it, so the S4 reads dark
  // and the S6 lighter. Not a floor or a panel, which would light one side.
  add(new THREE.BoxGeometry(40, 16, 40), new THREE.Color().setScalar(ROOM), 1, [0, 6, 0], [0, 0, 0]);
  // One big soft panel overhead, which the bonnets and roofs give back.
  add(new THREE.PlaneGeometry(9, 4), 0xe8f4ff, 1.4, [0, 7, 0], [Math.PI / 2, 0, 0]);
  // Two long thin strips high on the front left and right.
  add(new THREE.PlaneGeometry(12, 0.65), 0x78dfff, 2.9, [-8, 4.2, 7], [0, -Math.PI / 4, 0]);
  add(new THREE.PlaneGeometry(12, 0.65), 0xffeb71, 2.2, [8, 4.2, 7], [0, Math.PI / 4, 0]);
  // The two banks of lights in the cover, reflected down the doors.
  add(new THREE.PlaneGeometry(18, 1.25), 0x279bff, 2.5, [-7, 1.85, -1], [0, Math.PI / 2, 0]);
  add(new THREE.PlaneGeometry(18, 1.25), 0xffd33f, 2.2, [7, 1.85, -1], [0, Math.PI / 2, 0]);
  // The flanks facing the lens at rest give back what is behind the cars
  // and to the left: their doors a little below the horizon, which is
  // the room's grey, and their shoulders, which curve up through some 6 to 26
  // degrees along the car, above it. One long band over just that height
  // draws each shoulder as one unbroken line, front wing to rear quarter.
  add(new THREE.PlaneGeometry(30, 2.8), 0xe8f4ff, 1.8, [-3, 4.4, -12], [0, 0, 0]);
  // A soft wide fill low in front, behind where the camera rests, weak
  // beside the panel: it brings the grille frames, the bumpers and the
  // bonnets' leading edges out of the page.
  const rest = THREE.MathUtils.degToRad(VIEW.azimuth);
  add(new THREE.PlaneGeometry(16, 2.5), 0xffffff, 0.62, [-Math.sin(rest) * 12, 1.2, Math.cos(rest) * 12], [0, -rest, 0]);
  // The volt, weak, thin and well below the horizon behind, where only the
  // sills, which lean in, look: a trace of it along them and nowhere else.
  add(new THREE.PlaneGeometry(14, 0.3), VOLT, 0.15, [0, -2.1, -6], [0, 0, 0]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(env, 0.035).texture;
  pmrem.dispose();
  for (const d of disposables) d.dispose();
  return texture;
}

// The ground, which is not drawn: the reflection (when there is one), a
// soft shadow under each car, the ring and its faint glow. It writes the
// page's own kind of pixel, sRGB and premultiplied, so the ring is the
// site's volt exactly and the glow and shadows fade to nothing.
const groundShader = (reflect) => ({
  name: "GarageGround",
  defines: reflect ? { REFLECT: "" } : {},
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: new THREE.Matrix4() },
    uMirror: { value: MIRROR },
    uTexel: { value: new THREE.Vector2(1 / 512, 1 / 512) },
    uMirrorMax: { value: 0.06 },
    uRing: { value: 1 },
    uCarA: { value: new THREE.Vector4() },
    uCarB: { value: new THREE.Vector4() },
    uHalfA: { value: new THREE.Vector2() },
    uHalfB: { value: new THREE.Vector2() },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec2 vGround;
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 world = modelMatrix * vec4(position, 1.0);
      vGround = world.xz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uMirror;
    uniform vec2 uTexel;
    uniform float uMirrorMax;
    uniform float uRing;
    uniform vec4 uCarA;
    uniform vec4 uCarB;
    uniform vec2 uHalfA;
    uniform vec2 uHalfB;
    varying vec4 vUv;
    varying vec2 vGround;
    const vec3 VOLT = vec3(252.0, 238.0, 10.0) / 255.0;
    // A car's shadow: (x, z) of its footprint's middle and its turn's cos
    // and sin; half its footprint. Dark close under it, soft past its edge.
    float shadowOf(vec4 car, vec2 half_) {
      vec2 d = vGround - car.xy;
      vec2 l = vec2(d.x * car.z - d.y * car.w, d.x * car.w + d.y * car.z);
      vec2 q = abs(l) - (half_ - 0.3);
      float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.3;
      return 0.5 * (1.0 - smoothstep(-0.45, 0.05, sd)) + 0.22 * (1.0 - smoothstep(-0.1, 0.55, sd));
    }
    vec4 over(vec4 top, vec4 under) {
      return top + under * (1.0 - top.a);
    }
    void main() {
      vec4 col = vec4(0.0, 0.0, 0.0, max(shadowOf(uCarA, uHalfA), shadowOf(uCarB, uHalfB)));
      #ifdef REFLECT
        // Softened over a few texels, and no texel brighter than uMirrorMax:
        // a chrome tip or a spoke catching the panel would otherwise lie on
        // the ground as a lone bright spot.
        vec2 at = vUv.xy / vUv.w;
        vec4 r = vec4(0.0);
        for (int i = -1; i <= 1; i++)
          for (int j = -1; j <= 1; j++) {
            vec4 t = texture2D(tDiffuse, at + vec2(float(i), float(j)) * uTexel * 1.5);
            float l = dot(t.rgb, vec3(0.2126, 0.7152, 0.0722));
            t.rgb *= min(1.0, uMirrorMax * t.a / max(l, 1e-5));
            r += t / 9.0;
          }
        if (r.a > 0.001) {
          vec3 c = r.rgb / r.a;
          #ifdef TONE_MAPPING
            c = toneMapping(c);
          #endif
          c = sRGBTransferOETF(vec4(c, 1.0)).rgb;
          float a = clamp(r.a, 0.0, 1.0) * uMirror;
          col = over(vec4(c * a, a), col);
        }
      #endif
      // The ring: 2.5 cm wide, never thinner than a pixel's worth of light,
      // with a glow of the same colour 12 cm either side.
      float d = abs(length(vGround) - uRing);
      float px = max(fwidth(length(vGround)), 1e-5);
      float line = clamp((0.0125 + px * 0.5 - d) / px, 0.0, 1.0) * min(1.0, 0.025 / px);
      float glow = 0.06 * pow(1.0 - smoothstep(0.0, 0.12, d), 2.0);
      col = over(vec4(VOLT * glow, glow), col);
      col = over(vec4(VOLT * line, line), col);
      gl_FragColor = col;
    }
  `,
});

/** A sprite's quad, as three makes the one it shares among all sprites. */
function spriteGeometry() {
  const geometry = new THREE.BufferGeometry();
  const buffer = new THREE.InterleavedBuffer(new Float32Array([-0.5, -0.5, 0, 0, 0, 0.5, -0.5, 0, 1, 0, 0.5, 0.5, 0, 1, 1, -0.5, 0.5, 0, 0, 1]), 5);
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute("position", new THREE.InterleavedBufferAttribute(buffer, 3, 0, false));
  geometry.setAttribute("uv", new THREE.InterleavedBufferAttribute(buffer, 2, 3, false));
  return geometry;
}

/** A soft round glow. Laid on premultiplied, as the rest of the canvas is,
 *  so the poster holds it as drawn. */
function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.22, "rgba(255,255,255,0.5)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** three's lookup textures belong to the page, not to a renderer, and hold
 *  on to every renderer that drew with them: door-car.js has the whole
 *  story. Disposed as this one goes, they let go of it. */
function releaseLut(renderer, scene) {
  let lut = null;
  scene.traverse((o) => {
    if (lut || !o.material) return;
    for (const m of [].concat(o.material)) lut ??= renderer.properties.get(m).uniforms?.dfgLUT?.value ?? null;
  });
  lut?.dispose();
  for (const k of ["LTC_FLOAT_1", "LTC_FLOAT_2", "LTC_HALF_1", "LTC_HALF_2"]) THREE.UniformsLib[k]?.dispose();
}

/**
 * Teach a car's material to fade out with height in the reflection's pass:
 * while `mirror.value` is 1 it leaves the ground fully and is gone
 * MIRROR_DEPTH up (premultiplied, as the ground reads it). The same program
 * draws the car itself with it at 0.
 */
function fadeInMirror(material, mirror) {
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey;
  material.onBeforeCompile = (shader, renderer) => {
    before?.call(material, shader, renderer);
    shader.uniforms.uMirror = mirror;
    shader.vertexShader = "varying float vMirrorY;\n" + shader.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n\tvMirrorY = (modelMatrix * vec4(transformed, 1.0)).y;");
    shader.fragmentShader =
      "uniform float uMirror;\nvarying float vMirrorY;\n" +
      shader.fragmentShader.replace(
        "#include <dithering_fragment>",
        `#include <dithering_fragment>
\tif (uMirror > 0.5) {
\t\tfloat fade = 1.0 - smoothstep(0.0, ${MIRROR_DEPTH.toFixed(2)}, vMirrorY);
\t\t#ifdef OPAQUE
\t\t\tgl_FragColor *= fade;
\t\t#else
\t\t\tgl_FragColor.a *= fade;
\t\t#endif
\t}`,
      );
  };
  material.customProgramCacheKey = () => `${key.call(material)}|mirror`;
}

/** The triangles of `mesh` that come lower than MIRROR_DEPTH, as a mesh
 *  on the reflection's layer to hang from it: its vertices, a new index. */
function lowPart(mesh) {
  const g = mesh.geometry;
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  const low = new Uint8Array(pos.count);
  for (let i = 0; i < pos.count; i++) low[i] = v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld).y < MIRROR_DEPTH ? 1 : 0;
  const index = g.index ? g.index.array : null;
  const n = index ? index.length : pos.count;
  const kept = [];
  for (let i = 0; i < n; i += 3) {
    const a = index ? index[i] : i;
    const b = index ? index[i + 1] : i + 1;
    const c = index ? index[i + 2] : i + 2;
    if (low[a] || low[b] || low[c]) kept.push(a, b, c);
  }
  const geometry = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(g.attributes)) geometry.setAttribute(name, attribute);
  geometry.setIndex(kept);
  const part = new THREE.Mesh(geometry, mesh.material);
  part.renderOrder = mesh.renderOrder;
  part.layers.set(0);
  return part;
}

/**
 * Draw the cars into `canvas` until `stop()`. `box` is the stage's box, which
 * the composition is fitted to; the canvas is as wide and reaches further
 * down (garage-view.js, BLEED). `control` is the view (createControl).
 * `coarse`: a touchscreen, no reflection. `pixelRatio`: the canvas's.
 * `onReady` fires once a frame with both cars is on the canvas, `onFail`
 * when there will not be one (WebGL will not start, a model will not load,
 * the context is lost). `onAngle` hears the slider's angle as a fling
 * carries it.
 */
export function mountGarage(canvas, box, { control, coarse = false, pixelRatio = 1, reduced = false, onReady, onFail, onAngle }) {
  let alive = true;
  let failed = false;
  // Set once there is something to let go of.
  let teardown = () => {};
  // Back to the poster for good: everything this made goes now, the
  // context with it, not when the page is left.
  const fail = () => {
    if (failed || !alive) return;
    failed = true;
    alive = false;
    teardown();
    onFail?.();
  };
  // Asked for directly, so a canvas that cannot have one is a quiet no
  // rather than three's console error.
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, stencil: true, powerPreference: "high-performance" });
  if (!gl) {
    fail();
    return { click() {}, wake() {}, stop() {} };
  }
  // A context the GPU takes is not asked back: listened for ahead of
  // three's own listener, which would ask, the poster takes over for the
  // rest of the visit.
  const lost = (e) => {
    e.stopImmediatePropagation();
    fail();
  };
  canvas.addEventListener("webglcontextlost", lost);
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  // Counted across both passes, the reflection's and the picture's.
  renderer.info.autoReset = false;

  const scene = new THREE.Scene();
  const environment = studio(renderer);
  scene.environment = environment;
  scene.environmentIntensity = 2;
  const camera = new THREE.PerspectiveCamera(VIEW.fov, 1, 0.1, 200);
  // Layer 1 is the picture, layer 0 the reflection: the ground is in the
  // picture alone, and so is whatever on the cars is too high to show in
  // the reflection.
  camera.layers.set(1);

  const where = placement();
  const mirror = { value: 0 };
  const ground = coarse
    ? new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShaderMaterial(groundShader(false)))
    : new Reflector(new THREE.PlaneGeometry(80, 80), { shader: groundShader(true), textureWidth: 256, textureHeight: 256, clipBias: 0.003, multisample: 4 });
  const gu = ground.material.uniforms;
  // Reflector makes its material from the shader without its defines.
  ground.material.defines = { ...groundShader(!coarse).defines };
  ground.material.transparent = true;
  ground.material.premultipliedAlpha = true;
  ground.material.depthWrite = false;
  ground.rotation.x = -Math.PI / 2;
  ground.layers.set(1);
  scene.add(ground);
  gu.uRing.value = where.ring;
  // The reflection's pass draws the cars with their fade on.
  if (!coarse) {
    // Its camera is a copy of ours, made on first use; it sees layer 0.
    ground.getReflectionCamera(camera).layers.set(0);
    const reflect = ground.onBeforeRender;
    ground.onBeforeRender = function (...args) {
      mirror.value = 1;
      reflect.apply(this, args);
      mirror.value = 0;
    };
  }

  const made = [];
  const owned = [];
  const lamps = { s4: [], s6: [] };
  const glows = [];
  const glowLevel = { s4: 0, s6: 0 };
  const glow = glowTexture();
  owned.push(glow);
  // three draws every sprite from one geometry of its own, kept for the
  // page's life, and each renderer that draws it hangs a listener on it
  // that holds the renderer, its canvas and the page it was on. The glows
  // have one of their own, which goes with the rest.
  const glowGeometry = spriteGeometry();
  owned.push(glowGeometry);
  const blinks = new Map();
  let loaded = false;
  let dirty = true;
  let visible = false;
  let raf = 0;
  let width = 0;
  let height = 0;
  let canvasHeight = 0;
  let distance = 10;
  let layout = "wide";
  const lastView = { azimuth: NaN, elevation: NaN };
  let lastAngle = Math.round(control.angle);

  const setLamps = (kind, level) => {
    for (const { material, base, rest } of lamps[kind]) {
      const L = LAMPS[kind];
      const restAt = rest ? L.rest : 0;
      material.emissiveIntensity = base * (level < 0 ? 0 : restAt + (L.full - restAt) * level);
    }
    glowLevel[kind] = level;
  };
  // Each glow as strong as its car's lamps and as much as it faces the lens.
  const forward = new THREE.Vector3();
  const lamp = new THREE.Vector3();
  const sight = new THREE.Vector3();
  const facingNormal = new THREE.Vector3();
  const setGlows = () => {
    for (const { sprite, car, kind, front, at, normal } of glows) {
      const level = glowLevel[kind];
      // Moved toward the lens along its own line of sight, where it lands
      // on the same spot but clear of the car's own corner; anything well
      // in front of the lamp still hides it.
      car.localToWorld(lamp.copy(at));
      sight.subVectors(camera.position, lamp).normalize();
      sprite.position.copy(car.worldToLocal(lamp.addScaledVector(sight, 0.8)));
      forward.set(0, 0, front ? 1 : -1).applyQuaternion(car.quaternion);
      // As much as the lamp faces the lens: its own faces' mean normal, and
      // the car's end it is on. A lamp round the corner from the lens is
      // not in view, and neither is its glow.
      const own = THREE.MathUtils.smoothstep(facingNormal.copy(normal).applyQuaternion(car.quaternion).dot(sight), 0.05, 0.4);
      const facing = own * THREE.MathUtils.smoothstep(forward.dot(sight.setY(0).normalize()), 0, 0.6);
      sprite.material.opacity = level < 0 ? 0 : facing * THREE.MathUtils.lerp(GLOW.rest, GLOW.full, level);
      sprite.scale.setScalar(THREE.MathUtils.lerp(GLOW.restSize, GLOW.fullSize, Math.max(0, level)));
    }
  };

  const draw = () => {
    renderer.info.reset();
    renderer.render(scene, camera);
  };

  const pose = (view) => {
    const eye = cameraAt(view.azimuth, view.elevation, distance);
    camera.position.set(...eye);
    camera.lookAt(0, VIEW.lookY, 0);
    const shift = shiftFor(view.azimuth, view.elevation, distance, width / height, LAYOUTS[layout].groundAt);
    // Up the stage by `shift` is the view window moved down by as much.
    camera.setViewOffset(width, height, 0, (shift * height) / 2, width, canvasHeight);
    setGlows();
  };

  const frame = (t) => {
    raf = 0;
    if (!alive || failed) return;
    if (document.hidden) {
      // Nothing runs in a hidden tab; this waits for it to come back.
      raf = requestAnimationFrame(frame);
      return;
    }
    if (!visible || !loaded || !width) return;
    const view = control.view(t);
    let lit = false;
    for (const [kind, from] of blinks) {
      const level = blinkLevel(t - from, reduced);
      if (level === null) {
        blinks.delete(kind);
        setLamps(kind, 0);
        dirty = true;
      } else {
        const before = lamps[kind][0]?.material.emissiveIntensity;
        setLamps(kind, level);
        if (lamps[kind][0]?.material.emissiveIntensity !== before) dirty = true;
        lit = true;
      }
    }
    if (dirty || view.azimuth !== lastView.azimuth || view.elevation !== lastView.elevation) {
      lastView.azimuth = view.azimuth;
      lastView.elevation = view.elevation;
      dirty = false;
      pose(view);
      draw();
    }
    const angle = Math.round(control.angle);
    if (angle !== lastAngle) {
      lastAngle = angle;
      onAngle?.(control.angle);
    }
    if (view.moving || lit || control.held) raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    if (alive && !raf) raf = requestAnimationFrame(frame);
  };

  const resize = () => {
    const w = box.clientWidth;
    const h = box.clientHeight;
    const ch = canvas.clientHeight;
    if (!w || !h || !ch) return;
    if (w === width && h === height && ch === canvasHeight) return;
    width = w;
    height = h;
    canvasHeight = ch;
    renderer.setSize(w, ch, false);
    camera.aspect = w / h;
    layout = layoutFor(window.innerWidth);
    distance = fit(layout, w, h, where.ring);
    if (!coarse) {
      const ratio = renderer.getPixelRatio();
      const rw = Math.round((w * ratio) / 2);
      const rh = Math.round((ch * ratio) / 2);
      ground.getRenderTarget().setSize(rw, rh);
      gu.uTexel.value.set(1 / rw, 1 / rh);
    }
    dirty = true;
    wake();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(box);
  ro.observe(canvas);
  // The stage's own box decides whether to draw, not the canvas, which
  // reaches below it with nothing but the reflection's end.
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      dirty = true;
      wake();
    }
  });
  io.observe(box);

  const place = (kind, car) => {
    // Only the car: the file's scene also carries two of the modeller's
    // test shapes beside it.
    for (const child of [...car.children]) if (!child.getObjectByName("body")) child.removeFromParent();
    const hidden = [];
    car.traverse((o) => {
      if (HIDDEN.test(o.name)) hidden.push(o);
    });
    for (const o of hidden) o.removeFromParent();
    // The glass dark and opaque, with a faint even sheen: its own share of
    // the room (an envMap of its own, or the scene's intensity would rule
    // it), rough enough that the overhead panel does not sit in it as a
    // shape, and drawn just in front of the black surround the models keep
    // behind it, which would otherwise show through in patches.
    const glass = new THREE.MeshPhysicalMaterial({ color: 0x06080a, roughness: 0.3, metalness: 0, envMap: environment, envMapIntensity: 0.08, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
    glass.name = "garage_glass";
    owned.push(glass);
    car.traverse((o) => {
      if (!o.isMesh) return;
      if (GLASS.test(o.material.name)) o.material = glass;
      else if (PAINT[o.material.name.replace(/\.\d+$/, "")] !== undefined) {
        o.material.roughness = PAINT[o.material.name.replace(/\.\d+$/, "")];
        if (SATIN[o.name] !== undefined) {
          o.material = o.material.clone();
          o.material.roughness = SATIN[o.name];
          owned.push(o.material);
        }
      }
    });
    // The honeycombs out of the paint's one draw, as one mesh on a black of
    // their own that takes little of the room (its own envMap, as the
    // glass's): the merged paint gives every uncoated part the whole room,
    // which on a honeycomb's thousand small faces reads as a pale mesh.
    car.updateMatrixWorld(true);
    const combs = [];
    car.traverse((o) => {
      if (o.isMesh && GRILLE.test(o.name)) combs.push(o);
    });
    let comb = null;
    if (combs.length) {
      const black = new THREE.MeshPhysicalMaterial({ color: 0x050607, roughness: 0.5, metalness: 0, envMap: environment, envMapIntensity: 0.25, side: THREE.DoubleSide });
      black.name = "garage_grille";
      owned.push(black);
      const geometry = mergeMeshes(combs, car, ["position", "normal"]);
      owned.push(geometry);
      comb = new THREE.Mesh(geometry, black);
      for (const o of combs) o.removeFromParent();
    }
    const { geometries, material } = slim(car);
    owned.push(...geometries);
    if (comb) car.add(comb);
    if (material) {
      owned.push(material);
      // A clear coat that mirrors: the strips as lines, not glows.
      material.clearcoatRoughness = 0.04;
    }
    car.updateMatrixWorld(true);
    const box3 = new THREE.Box3();
    const meshes = [];
    car.traverse((o) => {
      if (o.isMesh) meshes.push(o);
    });
    for (const o of meshes) {
      o.castShadow = false;
      o.receiveShadow = false;
      // In the reflection, which is gone 0.9 m up the car, only what is
      // lower: a part all below that as it is, a part across it as its
      // triangles that reach below (on the same vertices), and nothing
      // higher.
      box3.setFromObject(o);
      o.layers.set(1);
      if (box3.max.y <= MIRROR_DEPTH) o.layers.enable(0);
      else if (box3.min.y < MIRROR_DEPTH) {
        const low = lowPart(o);
        owned.push(low.geometry);
        o.add(low);
      }
      for (const m of [].concat(o.material)) {
        if (!m.userData.garageMirror) {
          m.userData.garageMirror = true;
          fadeInMirror(m, mirror);
        }
        const lamp = m.emissive?.getHex() > 0 || m.emissiveMap;
        if (lamp && !lamps[kind].some((l) => l.material === m)) lamps[kind].push({ material: m, base: m.emissiveIntensity, rest: kind === "s4" || S6_REST.test(m.name) });
      }
    }
    // A glow on each lamp: the middle of the lit parts at each corner.
    const corners = new Map();
    const v = new THREE.Vector3();
    const nv = new THREE.Vector3();
    const nm = new THREE.Matrix3();
    for (const { material } of lamps[kind])
      car.traverse((o) => {
        if (!o.isMesh || o.material !== material || !o.layers.isEnabled(1)) return;
        const pos = o.geometry.attributes.position;
        const normals = o.geometry.attributes.normal;
        nm.getNormalMatrix(o.matrixWorld);
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          const key = `${v.z > 0 ? "f" : "r"}${v.x > 0 ? "l" : "r"}`;
          if (!corners.has(key)) corners.set(key, { sum: new THREE.Vector3(), normal: new THREE.Vector3(), n: 0 });
          corners.get(key).sum.add(v);
          if (normals) corners.get(key).normal.add(nv.fromBufferAttribute(normals, i).applyNormalMatrix(nm));
          corners.get(key).n++;
        }
      });
    // Each car marks its own pixels in the stencil, and a glow is drawn only
    // on its car's: never past the silhouette, nor over the other car.
    const mark = kind === "s4" ? 1 : 2;
    car.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of [].concat(o.material)) {
        m.stencilWrite = true;
        m.stencilRef = mark;
        m.stencilFunc = THREE.AlwaysStencilFunc;
        m.stencilZPass = THREE.ReplaceStencilOp;
      }
    });
    for (const [key, { sum, normal, n }] of corners) {
      const front = key[0] === "f";
      const material = new THREE.SpriteMaterial({ map: glow, color: front ? HEAD : TAIL, transparent: true, premultipliedAlpha: true, depthWrite: false, stencilWrite: true, stencilRef: mark, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.KeepStencilOp });
      // three's sprites leave the colour as it is; the blend wants it
      // multiplied by the glow's alpha.
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace("#include <fog_fragment>", "#include <fog_fragment>\n\tgl_FragColor.rgb *= gl_FragColor.a;");
      };
      const sprite = new THREE.Sprite(material);
      sprite.geometry = glowGeometry;
      sprite.layers.set(1);
      car.add(sprite);
      owned.push(sprite.material);
      glows.push({ sprite, car, kind, front, at: sum.divideScalar(n), normal: normal.normalize() });
    }
    const { x, z, yaw } = where[kind];
    car.position.set(x, 0, z);
    car.rotation.y = THREE.MathUtils.degToRad(yaw);
    car.updateMatrixWorld(true);
    scene.add(car);
    made.push(car);
    setLamps(kind, 0);
    // Its shadow: the footprint's middle in the world, its turn, its size.
    const f = FOOTPRINT[kind];
    const mid = new THREE.Vector3(0, 0, (f.z[0] + f.z[1]) / 2).applyAxisAngle(new THREE.Vector3(0, 1, 0), car.rotation.y);
    const c = Math.cos(car.rotation.y);
    const s = Math.sin(car.rotation.y);
    gu[kind === "s4" ? "uCarA" : "uCarB"].value.set(x + mid.x, z + mid.z, c, s);
    gu[kind === "s4" ? "uHalfA" : "uHalfB"].value.set(f.body, (f.z[1] - f.z[0]) / 2);
  };

  // Teardown stops waiting for a car still on its way, so a download nobody
  // else wants ends with the Garage.
  const leaving = new AbortController();
  let down = false;
  teardown = () => {
    if (down) return;
    down = true;
    leaving.abort();
    cancelAnimationFrame(raf);
    releaseLut(renderer, scene);
    ro.disconnect();
    io.disconnect();
    canvas.removeEventListener("webglcontextlost", lost);
    for (const car of made) car.userData.dispose();
    for (const d of owned) d.dispose();
    ground.geometry.dispose();
    ground.material.dispose();
    if (!coarse) ground.dispose();
    environment.dispose();
    renderer.dispose();
    // Lost already when the GPU took it.
    if (!gl.isContextLost()) renderer.forceContextLoss();
  };

  Promise.all(["s4", "s6"].map((kind) => preloadCar(kind, { within: ARRIVE_MS, signal: leaving.signal })))
    .then(() => {
      if (!alive) return;
      place("s4", createObject("s4"));
      place("s6", createObject("s6"));
      resize();
      return renderer.compileAsync(scene, camera).then(() => {
        if (!alive || failed) return;
        loaded = true;
        resize();
        if (!width) return fail();
        pose(control.view(performance.now()));
        draw();
        dirty = false;
        onReady?.();
      });
    })
    .catch(fail);

  return {
    /** A click at (x, y) on the page: the car under it, if any, blinks. */
    click(x, y) {
      if (!loaded) return;
      const r = canvas.getBoundingClientRect();
      const ray = new THREE.Raycaster();
      ray.layers.enableAll();
      ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
      const hit = ray.intersectObjects(made, true)[0];
      if (!hit) return;
      let car = hit.object;
      while (car && !made.includes(car)) car = car.parent;
      const kind = car === made[0] ? "s4" : "s6";
      blinks.set(kind, performance.now());
      wake();
    },
    /** Something changed the view (a drag, a key): draw it. */
    wake,
    stop() {
      alive = false;
      teardown();
    },
  };
}

