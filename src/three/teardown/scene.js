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
import { around, driven } from "../../front/story.js";
import { readMeshes, readPictures, readPieces, readRig, readSections } from "./cars.js";
import { PAINT, createFinish } from "./finish.js";
import { LEVELS, govern, sharpness, start } from "./governor.js";
import { CORNERS } from "./pieces.js";
import { createRooms } from "./rooms.js";
import { createShade } from "./shade.js";
import { arrived, frame as nextFrame, inTurn } from "./prepare.js";
import { createPace } from "./slices.js";

const { clamp, lerp, smoothstep, degToRad } = THREE.MathUtils;
// Cars of which nothing has come for this long are not coming. Ones that are
// only slow are waited for: the pictures hold the page meanwhile.
const QUIET_MS = 20000;
// How long the S6 takes to drive in when it comes after the page went on.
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
// The lens of the city's film, in metres: how high it was, and how far behind
// the middle of the car it is here; and where the car's back wheels stand.
const EYE_UP = 1.8;
const EYE_BACK = 6.1;
const BACK_AXLE = 1.41;
const HEAD = 0xeaf4ff;
const TAIL = 0xff2a14;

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
function releaseLut(renderer, scenes) {
  let lut = null;
  for (const scene of scenes)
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
 * (governor.js). `cars` asks for the cars' file, and is asked again if it
 * comes to nothing. `at()` is where the page is now: the `ground` it is on,
 * whether the S6 is on it (`six`), whether it is still at its start (`early`),
 * where the cars are all there is to draw, and whether it has got to a chapter
 * (`past`, by its name). `things` and `films` are what
 * the page has for later: the photographs that turn, and the panels' posters.
 */
export function mountTeardown(canvas, { mostRatio = 1, cars, at, read, things: later = [], films = [], onSix, onReady, onFail }) {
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
  const leaving = new AbortController();
  const pace = createPace({ signal: leaving.signal });
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.autoClear = false;
  renderer.debug.checkShaderErrors = import.meta.env.DEV;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(25, 1, 0.1, 200);
  const rooms = createRooms(renderer);
  scene.environment = rooms.volt.texture;
  const EXPOSURE = { volt: 1.14, bone: 1.02, ink: 1.35 };

  const owned = [rooms];
  const s4 = new THREE.Group();
  const s6 = new THREE.Group();
  s6.visible = false;
  const shade4 = createShade([0.92, 2.36]);
  const shade6 = createShade([0.96, 2.46]);
  scene.add(s4, s6, shade4.mesh, shade6.mesh);
  owned.push(shade4, shade6);

  let pieces = null;
  let away = {};
  const lamps = [];
  const glows = [];
  let six = null;
  // The S6 is not coming; or when it came, if that was after the page went on.
  let alone = false;
  let came = -1;
  // Of what the page has further down (later.js), each when it is there.
  let panels = [];
  let toon = null;
  let beams = null;
  let plate = null;
  let ready = false;
  let raf = 0;
  let width = 0;
  let height = 0;
  let flashFrom = -1;
  const glow = glowTexture();
  const quad = spriteGeometry();
  owned.push(glow, quad);
  const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  white.colorSpace = THREE.SRGBColorSpace;
  white.needsUpdate = true;
  const finish = createFinish(white);
  owned.push(white);

  // A lit material, at rest and at full, as a multiple of the model's own.
  const lampOf = (material, rest, full) => lamps.push({ material, base: material.emissiveIntensity, rest, full });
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

  // One of everything both cars are drawn with, on a speck, so that the
  // programs are being built while the cars are on their way, and have drawn
  // once by the time they come: the first time with each has its own wait.
  const specks = new THREE.Group();
  const prime = async () => {
    const speck = (names) => {
      const geometry = new THREE.BufferGeometry();
      for (const [name, size] of names) geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(size * 3), size));
      geometry.setIndex([0, 1, 2]);
      owned.push(geometry);
      return geometry;
    };
    const plain = [["position", 3], ["normal", 3], ["tone", 1]];
    const bare = speck(plain);
    const pictured = speck([...plain, ["uv", 2]]);
    const flat = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
    const tones = finish.tones([]);
    const glass = { name: "glass", opacity: 0.5, depthWrite: false, clearcoatRoughness: 0 };
    for (const [geometry, look, pictures] of [[bare, PAINT], [pictured, PAINT], [pictured, { ...PAINT, normalMap: 0, normalScale: [1, 1] }, [flat]], [bare, glass]]) {
      for (const material of finish.paint(look, tones, pictures)) {
        specks.add(new THREE.Mesh(geometry, material));
        owned.push(material);
      }
    }
    glowOn(specks, true, 0, 1);
    glows.pop();
    owned.push(flat);
    scene.add(specks);
    await renderer.compileAsync(scene, camera);
    // A frame each: a graphics card that is busy with one draws nothing else,
    // the page's scrolling and its film with it (reel.js).
    for (const speck of [...specks.children, shade4.mesh]) {
      if (!alive) return;
      await rehearse([speck]);
      await nextFrame();
    }
    specks.removeFromParent();
  };
  /** A car's meshes on the graphics card before it is first seen, some of them
   *  a frame. */
  const bring = async (meshes) => {
    await primed;
    let some = [];
    let corners = 0;
    for (const mesh of meshes) {
      some.push(mesh);
      corners += mesh.geometry.attributes.position.count;
      if (corners < 40000 && mesh !== meshes.at(-1)) continue;
      if (!alive) return;
      await rehearse(some);
      if (!ready) await nextFrame();
      some = [];
      corners = 0;
    }
  };
  // To a corner of the canvas, where the page or the next frame covers it.
  const unseen = (draw) => {
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, 1, 1);
    draw();
    renderer.setScissorTest(false);
  };

  /** A section's meshes, painted and on what carries them: `nodeOf` a name. */
  const build = async (section, nodeOf, tell) => {
    const [pictures] = await Promise.all([readPictures(section), pace()]);
    owned.push(...pictures);
    const { materials } = section.head;
    // A picture is in its own colours, but for the bumpy ones.
    for (const { map } of materials) if (map !== undefined) pictures[map].colorSpace = THREE.SRGBColorSpace;
    const tones = finish.tones(section.head.tones);
    const painted = new Map();
    const paint = (look) => {
      if (!painted.has(look)) {
        const made = finish.paint(materials[look] ?? PAINT, tones, pictures);
        painted.set(look, made);
        owned.push(...made);
        if (materials[look]) tell?.(materials[look], made);
      }
      return painted.get(look);
    };
    const worn = [];
    const steps = readMeshes(section);
    for (;;) {
      await pace();
      const { done, value } = steps.next();
      if (done) break;
      if (!value) continue;
      const { node, look, geometry } = value;
      owned.push(geometry);
      paint(look).forEach((material, i) => {
        const mesh = new THREE.Mesh(geometry, material);
        nodeOf(node).add(mesh);
        worn.push({ mesh, look: materials[look], paint: (more) => finish.paint(materials[look] ?? PAINT, tones, pictures, more)[i] });
      });
    }
    return worn;
  };

  let worn4 = [];
  // The diffuser's fins, which are four wires under the bumper to whoever is
  // right behind the car, and are left out there.
  let fins = [];
  const placeFirst = async (section) => {
    const cut = readPieces(section);
    const car = new THREE.Group();
    for (const { node } of Object.values(cut)) car.add(node);
    const byNode = new Map(Object.values(cut).map(({ node }) => [node.name, node]));
    worn4 = await build(section, (name) => byNode.get(name), (look, made) => look.emissive && made.forEach((m) => lampOf(m, 0.7, 7)));
    // Off the page: outward from the middle of the car, each its own way,
    // and always some way up or down so the four sides do not line up.
    const middle = new THREE.Vector3(0, 0.6, 0);
    for (const piece of Object.values(cut)) {
      const d = piece.home.clone().add(piece.to).sub(middle);
      if (d.lengthSq() < 0.05) d.set(0.2, -1, -0.4);
      d.y += Math.sin(piece.home.z * 7 + piece.home.x * 11) * 0.5;
      away[piece.name] = d.normalize().multiplyScalar(9);
    }
    for (const [name, front] of [["head_l", 1], ["head_r", 1], ["tail_l", 0], ["tail_r", 0]]) {
      glowOn(cut[name].node, front, (front ? 1 : -1) * cut[name].size.z * 0.5, Math.sign(cut[name].home.x));
    }
    s4.add(car);
    await bring(worn4.map(({ mesh }) => mesh));
    pieces = cut;
  };

  let rig = null;
  const placeSecond = async (section) => {
    rig = readRig(section);
    const { car, nodes } = rig;
    // Its daytime strips and tail lamps are lit at rest, its low beams only
    // at full.
    const worn = await build(section, (name) => nodes.get(name), (look, made) => look.emissive && made.forEach((m) => lampOf(m, /DRL_LED|tail_/.test(look.name) ? 0.4 : 0, 1.6)));
    for (const [front, place] of section.head.lights) {
      const holder = new THREE.Object3D();
      holder.position.fromArray(place);
      nodes.get("body").add(holder);
      glowOn(holder, front, 0, Math.sign(place[0]));
    }
    s6.add(car);
    await bring(worn.map(({ mesh }) => mesh));
    six = car;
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
    scene.environmentRotation.y = 0;
    // On the street the lens is the film's own: level, as high off the road,
    // its horizon and its vanishing point where the film has them, and as
    // long as puts the car's back wheels at the foot of its slot.
    if (frame.city) {
      const { x, y, foot } = frame.city.lens;
      centre.set(0, s.ty, 0);
      // (The room's bright side is in front of a car seen from the front.)
      scene.environmentRotation.y = Math.PI;
      camera.position.set(0, EYE_UP, -EYE_BACK);
      camera.rotation.set(0, Math.PI, 0);
      camera.fov = clamp((2 * Math.atan((height * EYE_UP) / (2 * Math.max(1, foot - y) * (EYE_BACK - BACK_AXLE))) * 180) / Math.PI, 1, 120);
      camera.setViewOffset(width, height, width / 2 - x, height / 2 - y, width, height);
    }
    camera.updateMatrixWorld(true);

    if (rooms.lit(s.ground)) scene.environment = rooms[s.ground].texture;
    // On the road at night a street lamp goes over the car between one stop
    // and the next: the room turns round it once. Under the open hood there is
    // a light on.
    renderer.toneMappingExposure = EXPOSURE[s.ground] * (1 - 0.3 * s.beam) * (1 + 1.1 * s.hood6);
    scene.environmentRotation.x = frame.road && s.ground === "ink" ? 2 * Math.PI * (frame.road.at % 1) - 0.95 * s.beam : 0;
    const { city } = frame;
    const deep = renderer.getPixelRatio();
    const cut = plate?.set(city, width, height, (height - city?.bottom) * deep, (height - city?.top) * deep);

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
    const under = s4.visible ? s.shadow * (1 - s.away) * clamp(1 - s.lift * 1.4, 0, 1) : 0;

    // Drawn, wherever the city shows.
    const drawn = Boolean(city && toon) && s4.visible;
    for (const mesh of fins) mesh.visible = !city;
    shade4.mesh.visible = !drawn;
    shade4.stand(s4, under);
    if (toon) toon.shade.mesh.visible = drawn;
    toon?.shade.stand(s4, under);
    toon?.set({ cut, on: drawn, whole: s.burst <= 0 && s.away <= 0, driven: city?.driven ?? 0, now: frame.now, yaw: yaw4, height, ratio: deep });

    // The S6, along its own heading.
    s6.visible = Boolean(six) && around(s.six);
    shade6.mesh.visible = s6.visible;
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
      shade6.stand(s6, 1);
      for (const corner of CORNERS) six.userData.parts[`wheel_${corner}`].rotation.x = z / 0.3433;
      six.userData.setLowering(s.lower * MAX_DROP);
      six.userData.setHoodProgress(s.hood6);
    }
    // Its headlights on the road (road.js): how far apart things are there is
    // set in the page's pixels, so it is turned into the ground's metres.
    const { road } = frame;
    const metres = (scale * s.d) / (s.d + s.ty);
    const dpr = renderer.getPixelRatio();
    beams?.set({ on: road && s6.visible ? s.beam : 0, car: s6, road: road?.gone / metres, span: road?.span / metres, bottom: (height - road?.bottom) * dpr + 1, top: (height - road?.top) * dpr - 1 });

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
      // (A drawn lamp is flat paint.)
      sprite.visible = level > 0.01 && !(city && city.t > 0.2);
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

  // What the page has further down comes in a file of its own.
  let coming = null;
  const further = () => (coming ??= import("./later.js"));

  // The things that are not cars (relief.js, cube.js), each in its own small
  // scene, seen by a lens of its own set on its place in the page. Fetched
  // when first asked for; until then the page shows its flat picture.
  const lens = new THREE.PerspectiveCamera(25, 1, 0.1, 100);
  const things = new Map();
  // The pictures one is made of. The cube is made of none.
  const pictures = new Map();
  const picturesOf = (thing) => {
    if (!pictures.has(thing.id)) pictures.set(thing.id, further().then(({ loadRelief }) => loadRelief(thing)));
    return pictures.get(thing.id);
  };
  const make = async (thing) => {
    const { createCube, createRelief } = await further();
    if (thing.id === "cube") await rooms.light("bone");
    const made = thing.id === "cube" ? createCube(rooms.bone.texture) : createRelief(thing, await picturesOf(thing));
    if (!alive) return made.dispose();
    owned.push(made);
    await renderer.compileAsync(made.scene, lens);
    for (const texture of made.textures ?? []) {
      await pace();
      renderer.initTexture(texture);
    }
    made.pose({ yaw: 0, pitch: 0, solved: 0 });
    await rehearse(made.scene, { eye: lens });
    things.set(thing.id, made);
    wake();
  };
  const making = new Map();
  const made = (thing) => {
    if (!making.has(thing.id)) making.set(thing.id, make(thing));
    return making.get(thing.id);
  };
  const place = (thing) => {
    const it = things.get(thing.id);
    if (!it) {
      made(thing).catch(() => {});
      return;
    }
    it.pose(thing);
    const { rect } = thing;
    lens.position.set(0, 0, it.d);
    lens.aspect = width / height;
    lens.fov = clamp((2 * Math.atan(height / (2 * it.d * Math.min(rect.w / it.w, rect.h / it.h))) * 180) / Math.PI, 1, 120);
    lens.setViewOffset(width, height, width / 2 - (rect.x + rect.w / 2), height / 2 - (rect.y + rect.h / 2), width, height);
    renderer.clearDepth();
    renderer.render(it.scene, lens);
    if (thing.el.dataset.on !== "true") thing.el.dataset.on = "true";
  };

  // Draw all there is in `what`, shown or not, to a corner of the canvas and
  // under the next frame, for what it needs to be on the graphics card: a scene
  // of its own with its `eye`, or a list of things in the cars', of which only
  // those are drawn. One can be `wearing` another material.
  const rehearsals = [];
  const rehearse = (what, { eye = null, wearing = null } = {}) =>
    new Promise((done) => {
      const once = () => {
        const undo = [];
        const set = (o, key, value) => {
          if (o[key] === value) return;
          const was = o[key];
          o[key] = value;
          undo.push(() => (o[key] = was));
        };
        const wanted = eye ? null : new Set(what.flatMap((o) => {
          const all = [];
          o.traverse((x) => all.push(x));
          return all;
        }));
        if (wearing) set(what[0], "material", wearing);
        (eye ? what : scene).traverse((o) => {
          set(o, "visible", !(o.isMesh || o.isSprite) || !wanted || wanted.has(o));
          set(o, "frustumCulled", false);
        });
        unseen(() => renderer.render(eye ? what : scene, eye ?? camera));
        for (const back of undo.reverse()) back();
        done();
      };
      // Before the first frame there is none to be under.
      if (!ready) return once();
      rehearsals.push(once);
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
    stirred?.();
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
    // (Left before the cars had come, only the specks were drawn with one.)
    releaseLut(renderer, [specks, scene]);
    for (const d of owned) d.dispose();
    renderer.dispose();
    if (!gl.isContextLost()) renderer.forceContextLoss();
  };

  // --- Coming up -----------------------------------------------------------
  //
  // Three things are waited for and all are under way at once: the programs
  // (prime), the light of the ground the page is on, and the cars. The page
  // goes on as soon as what it is showing now can be drawn, so one still at
  // its start does not wait for what is further down, and one already past
  // where the S6 leaves does not wait for the S6. If that never comes, the
  // story is the S4's.
  // One request for them, given up when it has gone quiet or the page is left.
  const ask = () => {
    const call = new AbortController();
    let quiet = 0;
    let over = false;
    const heard = () => {
      clearTimeout(quiet);
      if (!over) quiet = setTimeout(() => call.abort(new Error(`Nothing of the cars came for ${QUIET_MS / 1000} s.`)), QUIET_MS);
    };
    const end = () => {
      over = true;
      clearTimeout(quiet);
    };
    heard();
    leaving.signal.addEventListener("abort", () => {
      end();
      call.abort();
    });
    const sections = readSections(cars(call.signal), 3, heard);
    // All of it in, or none of the rest coming: there is nothing to hear.
    Promise.allSettled(sections).then(end);
    return { sections, call };
  };
  const first = ask();
  let again = null;
  // One that broke off is asked for once more. One that went quiet is not.
  const section = (n) =>
    first.sections[n].catch((error) => {
      if (first.call.signal.aborted) throw error;
      if (import.meta.env.DEV) console.warn(error);
      again ??= ask();
      return again.sections[n];
    });
  // Resolves the next time the page is scrolled.
  let stirred = null;
  const stir = () => new Promise((go) => (stirred = go));

  const primed = prime();
  const placed4 = section(0).then(placeFirst);
  const placed6 = Promise.all([section(1), placed4])
    .then(([it]) => placeSecond(it))
    .then(() => true, () => {
      alone = true;
      return false;
    });
  const everything = Promise.all([section(2), further()]);
  for (const p of [primed, placed4, everything]) p.catch(() => {});

  // What the page has further down, in order: each `by` a chapter, the one it
  // had better be there by, and `must` if that cannot be drawn without it. (The
  // photographs that turn and the panels' films have pictures in the page, and
  // `needs` more from the network: what must be there does not wait for that.)
  const plan = async () => {
    const [last, { PANELS, createPanel, createBeams, createDrawn, createPlate }] = await everything;
    const { skins, grid, starts } = last.head;
    const compiled = (node) => renderer.compileAsync(node, camera, scene);
    const steps = [];
    const by = (chapter, step, needs = null) => steps.push({ by: chapter, step, needs, must: false });
    const must = (chapter, ...some) => steps.push(...some.map((step) => ({ by: chapter, step, must: true })));
    const turns = (chapter, thing) => by(chapter, () => made(thing), thing.id === "cube" ? null : () => picturesOf(thing));
    later.slice(0, 1).forEach((thing) => turns("parts", thing));
    // The grounds the cars go on to, in order. (The page may have opened on any.)
    must("intro", ...["bone", "ink", "volt"].map((ground) => () => rooms.light(ground)));
    // The road the S6 drives, and what is under its hood by the end of it.
    must("intro", async () => {
      const made = createBeams();
      owned.push(made);
      scene.add(made.node);
      await compiled(made.node);
      await rehearse([made.node]);
      beams = made;
    });
    must("intro", async () => {
      if (!(await placed6)) return;
      for (const { mesh, look } of await build(last, (name) => rig.nodes.get(name))) {
        // Drawn before the paint, as they are when they come with it.
        if (look) mesh.renderOrder = -0.5;
        await rehearse([mesh]);
      }
    });
    // The panels that become the products' screens.
    const skin = Object.fromEntries(Object.entries(skins).map(([name, { color, ...more }]) => {
      const material = new THREE.MeshPhysicalMaterial({ ...more, side: THREE.DoubleSide, transparent: true });
      material.color.setRGB(...color);
      owned.push(material);
      return [name, material];
    }));
    const grids = new Float32Array(last.bytes.buffer, last.bytes.byteOffset + starts.panels, grid * PANELS.length);
    PANELS.forEach(({ piece, skin: of, arc }, i) => {
      let there;
      const panel = new Promise((go) => (there = go));
      must("work", async () => {
        const made = createPanel(pieces[piece], { home: grids.slice(i * grid, (i + 1) * grid), skin: skin[of], arc });
        owned.push(made);
        scene.add(made.node);
        await compiled(made.under);
        await rehearse([made.under]);
        panels[i] = made;
        there(made);
      });
      // And its film: the poster, and what a playing one is drawn with.
      by("work", async () => {
        await panels[i].rehearse(compiled);
        await rehearse([panels[i].over]);
      }, films[i] && (async () => {
        const poster = await arrived(films[i]);
        await (await panel).film(poster);
      }));
    });
    // The city: the page it is cut out of, and the S4 as a drawing.
    must("more", async () => {
      const made = createPlate();
      owned.push(made);
      scene.add(made.node);
      await compiled(made.node);
      await rehearse([made.node]);
      plate = made;
    });
    must("more", async () => {
      const made = createDrawn(s4, worn4, (material, twin) => {
        const lamp = lamps.find((l) => l.material === material);
        if (lamp) lamps.push({ ...lamp, material: twin });
      });
      owned.push(made);
      scene.add(made.shade.mesh);
      await made.compile(compiled);
      await made.rehearse((mesh, twin) => rehearse([mesh], { wearing: twin }));
      toon = made;
    });
    by("link", () => rooms.done());
    later.slice(1).forEach((thing) => turns("link", thing));
    return steps;
  };

  (async () => {
    resize();
    await rooms.light(at().ground);
    await Promise.all([primed, placed4]);
    const planned = everything.then(plan);
    planned.catch(() => {});
    const done = new Set();
    const run = async (steps, due) => {
      await inTurn(steps.map((it) => ({ ...it, due: () => due || at().past(it.by) })), () => alive);
      for (const it of steps) done.add(it);
    };
    for (;;) {
      if (!alive) return;
      const here = at();
      if (!here.early) {
        // Come to somewhere further down, or got there first: what is drawn
        // there, before any of it is.
        await Promise.all([placed6, rooms.light(here.ground)]);
        await run((await planned).filter((it) => it.must && !done.has(it) && at().past(it.by)), true);
        break;
      }
      if (!here.six || six || alone) break;
      await Promise.race([placed6, stir()]);
    }
    if (!alive) return;
    scene.environment = rooms[at().ground].texture;
    fins = worn4.filter(({ look }) => look?.fin).map(({ mesh }) => mesh);
    ready = true;
    const late = !six && !alone;
    if (!late) onSix?.(!alone);
    tick(performance.now());
    onReady?.();
    performance.mark("td-live");
    wake();
    const judge = setTimeout(() => (judging = true), JUDGE_MS);
    // Left running it would keep a page that was left for as long.
    owned.push({ dispose: () => clearTimeout(judge) });
    if (late) {
      placed6.then(async (here) => {
        if (!alive) return;
        if (here) came = performance.now();
        onSix?.(here);
        wake();
      });
    }
    // Should what the rest of the page cannot be drawn without not come, the
    // page is told with pictures after all.
    await run((await planned).filter((it) => !done.has(it)), false);
    judging = true;
    if (alive) performance.mark("td-ready");
  })().catch(fail);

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
