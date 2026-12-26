// src/world/world-scene.js: the city behind the page.
//
// One renderer, one scene, one camera, for the whole cinematic shell. The
// page used to sit on a still plate over black sections; this is the plate
// made live and extended under every section, with a camera that holds a
// shot per section and flies between them as the reader scrolls. It is a
// lazy chunk (src/world/load.js) and never part of first paint: the plate is
// the first paint, and this crossfades over it on its first real frame.
//
// Same shape as createDriftScene and createGarageScene: build on a canvas,
// get back a handful of methods, dispose everything on the way out.
//
// The frame loop is its own and it is cheap to stop. It does not run while
// the tab is hidden, while something opaque covers the page (the door, the
// console, the expanded deck, the garage's own 3D viewer), or while the
// intro is driving (see renderCinematic), and `renderer.info.render.frame`
// stops advancing when it is not.
//
// The music reaches the city the same way it reaches the page's chrome, but
// without CSS: getLevels() read in this loop and smoothed with the same
// asymmetric attack and decay src/lib/reactive.js uses. Silence is stillness.
import * as THREE from "three";
import { cityMayStream, stage, subscribeStage, DRIVE_PACKS } from "./stage.js";
import { createShots, makePose, copyPose, driftPose, clamp, easeInOut } from "./shots.js";
import { TIERS, ADAPT } from "./quality.js";
import { createSharedUniforms } from "./glsl.js";
import { createCity, preloadCity, preloadPack, PACKS, GARAGE_PACK, hasGaragePack, REFLECT_LAYER, MIRROR_LAYER } from "./city.js";
import { preloadHolo } from "./holo.js";
import { preloadAds } from "./ads.js";
import { preloadAdverts } from "./materials.js";
import { preloadLogos } from "./logos.js";
import { createCover } from "./cover.js";
import { createDaylight } from "./daylight.js";
import { createKoi, preloadKoi } from "./koi.js";
import { createPlazaKoi } from "./plaza-koi.js";
import { createNcart } from "./ncart.js";
import { createMegabuilding } from "./megabuilding.js";
import { createTrauma } from "./trauma.js";
import { gpuIdle } from "./gpu-idle.js";
import { createRoofBulbs } from "./roof-bulbs.js";
import { createHeroes } from "./heroes.js";
import { createCrew, createFaraday } from "./crew.js";
import { createCrossing } from "./crossing.js";
import { createMaelstrom } from "./maelstrom.js";
import { createWorks } from "./works.js";
import { createAcademy } from "./academy.js";
import { createKangTao } from "./kang-tao.js";
import { createKabuki } from "./kabuki.js";
import { createDoc } from "./inside/doc.js";
import { createTakeover } from "./takeover.js";
import { createBikers } from "./bikers.js";
import { driveBikes, driveCar as filmCar, driveLens, driveShot, driveWorld, fallCast, fallLens, falling, roofLens } from "./intro-drive.js";
import { CUT } from "../lib/intro-cut.js";
import { createNcpd } from "./ncpd.js";
import { createArasaka } from "./arasaka.js";
import { createSmasher } from "./smasher.js";
import { clearOfHim } from "./smasher-places.js";
import { createStreetScreens } from "./street-screens.js";
import { createCrowd } from "./crowd.js";
import { figuresAhead } from "./crowd-people.js";
import { createSteam } from "./steam.js";
import { createSearchlights } from "./searchlights.js";
import { markLoaded } from "./progress.js";
import { createMirror, deckShare, DECK_Y } from "./mirror.js";
import { createPost } from "./post.js";
import { createGlass } from "./glass.js";
import { createSkyline } from "./skyline.js";
import { createRain } from "./rain.js";
import { createSplash } from "./splash.js";
import { createBolt } from "./bolt.js";
import { createSoundscape } from "./soundscape.js";
import { createTraffic, makeTrafficAhead } from "./traffic.js";
import { carStreet, createCarSteps } from "./car.js";
import { createClearance } from "./clearance.js";
import { createShafts } from "./shafts.js";
import { celRoom } from "./garage-lighting.js";
import { createGaragePaintBatch } from "./garage-paint-batch.js";
import { createGarageVisit, createGarageCollision, createGaragePresentation, createGarageUploadPump, createGarageBuildQueue, cullGarageObjects, garageLights } from "./garage.js";
import { LIGHT_BOUNDS } from "./spill.js";
import { cars as carModels, preloadCar } from "../three/car/object.js";
import { createPace } from "../three/teardown/slices.js";
import { getGarageView } from "../lib/garage3d.js";
import { getEnv } from "../lib/env.js";
import { getLevels } from "../lib/ambient.js";
import { introCamera } from "./intro-camera.js";
import { CITY_IN, DROP, HANDOFF, IGNITION, REVEAL } from "../lib/cues.js";
import { towers as TOWERS, SHOTS, GARAGE_STATIONS, GARAGE_TIMELINE } from "../data/world.js";
import { garageScrollFor } from "./scroll-stage.js";
import { scrollToY } from "../lib/scroll.js";
import { retryStalledLoad } from "./load-deadline.js";
import { fetchUnpacked } from "./fetched.js";
import { onDirect3D, writeSources } from "./sources.js";
import { askedFor, drawn, makeInTurn, whenMade } from "./programs.js";
import * as worldAssets from "../data/world-assets.js";
import { GARAGE_PHOTOS_ENABLED } from "../components/garage/features.js";
const carRuntime = Object.values(import.meta.glob("./garage-cars.js"))[0];
const garageData = () => import("../components/garage/cars.js");

const SECTION_PACKS = {
  projects: ["plaza", "corpo"],
  experience: ["corpo", "mega"],
  about: ["corpo", "mega", "deck"],
  stack: ["deck", "afterlife"],
};

// (load: the S4's model is in; see preloadWorld.)
let carLanded = false;

/** Everything the scene needs before it can be built. */
export async function preloadWorld(tier) {
  // Each marked as it lands, for the door's list (src/world/progress.js).
  const step = (key, p) => p.then((v) => (markLoaded(key), v));
  // Start the build on the core while the S4 downloads. createWorldScene
  // waits for the model just before adding the car.
  step("car", preloadCar()).then(() => (carLanded = true), () => null);
  // Start the 2D billboard atlas in parallel with the core GLB so warm() does
  // not stall waiting for ads.webp after world-*.glb finishes.
  void preloadAdverts(tier === "phone");
  // If the visitor already skipped straight to a scrolled section (for example
  // #experience or #projects), warm that section's primary district pack and
  // tower logos right alongside the core so they commit immediately on ready.
  if (
    typeof document !== "undefined" &&
    !document.documentElement.dataset.gated &&
    !document.documentElement.dataset.intro &&
    stage.mode !== "cinematic"
  ) {
    const primary = SECTION_PACKS[stage.section]?.[0];
    if (primary && PACKS.includes(primary)) void preloadPack(tier, primary, "high").catch(() => {});
    if (stage.section === "experience" || stage.section === "about") void preloadLogos("high").catch(() => {});
  }
  // (load: and the traffic's models, a model a task while the files are
  // still coming; what is not made by then is made with the traffic, as
  // before. traffic.js makeTrafficAhead.)
  // (and the people's figures after them, crowd-people.js figuresAhead.)
  const ahead = (function* () {
    yield* makeTrafficAhead();
    yield* figuresAhead();
  })();
  let filesIn = false;
  const more = () => {
    if (filesIn) return;
    const playing = typeof document !== "undefined" && document.documentElement.dataset.intro === "true";
    if (ahead.next().done) return;
    if (playing && typeof requestAnimationFrame === "function" && !document.hidden) {
      requestAnimationFrame(more);
    } else {
      setTimeout(more, 0);
    }
  };
  setTimeout(more, 0);
  await Promise.all([
    step("city", preloadCity(tier)),
    step("holo", preloadHolo()),
    step("ads", preloadAds()),
    step("koi", preloadKoi()),
  ]).finally(() => (filesIn = true));
}

const DEG = Math.PI / 180;
// Look's picking (`pick`): the S4's bounds in its own frame, and scratch.
const CAR_BOX = new THREE.Box3(new THREE.Vector3(-0.95, 0, -2.4), new THREE.Vector3(0.95, 1.45, 2.4));
const _picker = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _local = new THREE.Ray();
const _inverse = new THREE.Matrix4();
const _hit = new THREE.Vector3();
const _pickBox = new THREE.Box3();
// The wet road's mirror at full (road.js's own uReflectGain).
const REFLECT_GAIN = 2.2;

/** three's lookup textures are the page's, not a renderer's: the one its
 *  standard materials read (DFG_LUT) and the area lights' (UniformsLib's
 *  LTC tables). Nothing disposes them, and every renderer that draws with
 *  them hangs a listener on them, so they held on to each renderer the page
 *  ever made, programs and all. Disposed as one goes, they let go of it; a
 *  renderer still running uploads them again, a few kilobytes. The first is
 *  read off a material the renderer drew, before the materials go. */
function releaseLut(renderer, scene) {
  let lut = null;
  scene.traverse((o) => {
    if (lut || !o.material) return;
    for (const m of [].concat(o.material)) lut ??= renderer.properties.get(m).uniforms?.dfgLUT?.value ?? null;
  });
  lut?.dispose();
  for (const k of ["LTC_FLOAT_1", "LTC_FLOAT_2", "LTC_HALF_1", "LTC_HALF_2"]) THREE.UniformsLib[k]?.dispose();
}

// Development reports read actual draw submissions and target lifetimes.
// They leave the renderer's counters, pass order and quality unchanged.
function createRenderDiagnostics(renderer) {
  const targets = new Map();
  const submissions = new Map();
  let owner = "world";
  const setTarget = renderer.setRenderTarget;
  const renderBuffer = renderer.renderBufferDirect;
  renderer.setRenderTarget = function (target, ...args) {
    const result = setTarget.call(this, target, ...args);
    if (target) {
      if (!targets.has(target)) {
        const row = { owner, active: true };
        row.release = () => { row.active = false; };
        target.addEventListener("dispose", row.release);
        targets.set(target, row);
      }
      targets.get(target).active = true;
    }
    return result;
  };
  renderer.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
    const before = { ...renderer.info.render };
    const result = renderBuffer.call(this, camera, scene, geometry, material, object, group);
    const calls = renderer.info.render.calls - before.calls;
    if (calls) {
      const sectorOf = (node) => node ? node.userData.sector ?? node.userData.visibilitySector ?? sectorOf(node.parent) : "unassigned";
      const target = renderer.getRenderTarget();
      const sector = sectorOf(object);
      const key = `${camera.uuid}|${target?.texture.uuid ?? "canvas"}|${object.uuid}`;
      const row = submissions.get(key) ?? { object: object.name, uuid: object.uuid, sector, scene: scene.uuid, camera: camera.uuid, cameraPosition: camera.position.toArray(), target: target?.texture.uuid ?? "canvas", calls: 0, triangles: 0 };
      row.calls += calls;
      row.triangles += renderer.info.render.triangles - before.triangles;
      submissions.set(key, row);
    }
    return result;
  };
  const texture = (t) => {
    const image = (Array.isArray(t.image) ? t.image[0] : t.image)?.image ?? (Array.isArray(t.image) ? t.image[0] : t.image);
    const width = image?.videoWidth || image?.width || 0, height = image?.videoHeight || image?.height || 0;
    const layers = t.isCubeTexture ? 6 : image?.depth ?? 1;
    let bytes = 0;
    const level = (w, h) => t.isDepthTexture ? w * h * (t.type === THREE.UnsignedShortType ? 2 : 4) : THREE.TextureUtils.getByteLength(w, h, t.format, t.type);
    try {
      if (t.mipmaps?.length && !t.isCubeTexture) bytes = t.mipmaps.reduce((sum, m) => sum + level(m.width, m.height), 0) * layers;
      else if (width && height) {
        let w = width, h = height;
        const levels = t.generateMipmaps ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1;
        for (let i = 0; i < levels; i++) {
          bytes += level(w, h) * layers;
          w = Math.max(1, w >> 1); h = Math.max(1, h >> 1);
        }
      }
    } catch { bytes = null; }
    return { uuid: t.uuid, name: t.name, width, height, layers, type: t.type, format: t.format, internalFormat: t.internalFormat, mipmaps: t.generateMipmaps, bytes, resident: Boolean(renderer.properties.get(t).__webglTexture), renderTarget: Boolean(t.isRenderTargetTexture), src: image?.currentSrc ?? image?.src ?? null };
  };
  return {
    begin() { submissions.clear(); },
    async during(label, fn) { const previous = owner; owner = label; try { return await fn(); } finally { owner = previous; } },
    texture,
    report() {
      return { submissions: [...submissions.values()], targets: [...targets].map(([target, row]) => ({
        id: target.texture.uuid, owner: row.owner, active: row.active, width: target.width, height: target.height, depth: target.depth,
        name: target.texture.name,
        samples: target.samples, color: target.textures.map(texture), depthTexture: target.depthTexture ? texture(target.depthTexture) : null,
        depthBufferBytes: target.depthBuffer && !target.depthTexture ? target.width * target.height * target.depth * (target.isWebGLCubeRenderTarget ? 6 : 1) * 4 : 0,
        stencilBuffer: target.stencilBuffer,
      })) };
    },
    dispose() {
      renderer.setRenderTarget = setTarget;
      renderer.renderBufferDirect = renderBuffer;
      for (const [target, row] of targets) target.removeEventListener("dispose", row.release);
      targets.clear(); submissions.clear();
    },
  };
}

export function createWorldScene(canvas, { tier = "high", onFirstFrame, onLost, reduced = false, effects = [], signs = null, alwaysDirected = false, cel = false, workshopWaits = () => false } = {}) {
  const quality = { ...TIERS[tier] };
  // The clean 1080p master is cropped inside the letterbox. Include
  // the bars in the development renderer's budget for that take only.
  if (import.meta.env.DEV && tier === "high" && new URLSearchParams(window.location.search).get("capture") === "1080") {
    quality.pixels = 2.56e6;
  }
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    stencil: false,
    depth: true,
    powerPreference: "high-performance",
  });
  writeSources(renderer.getContext(), { uCel: cel ? "1.0" : "0.0" });
  const apart = onDirect3D(renderer.getContext());
  renderer.setClearColor(0x050506, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Tone mapping is the last effect in the post chain (src/world/post.js).
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.toneMappingExposure = 1.0;
  // Counted per frame (every pass: mirror, scene, post), not per render call.
  renderer.info.autoReset = false;
  // Reading a program's log to check it waits for the GPU to finish
  // building it, on the first frame that uses it: worth it while working
  // on the shaders, not on a reader's first strike of the meteor.
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  const diagnostics = import.meta.env.DEV ? createRenderDiagnostics(renderer) : null;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050506);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 2400);
  camera.layers.enable(REFLECT_LAYER);
  const shared = createSharedUniforms(THREE);
  // Drawn as cel animation (glsl.js celLit, post.js): the braindance's city.
  shared.uCel.value = cel ? 1 : 0;
  celRoom.value = shared.uCel.value;

  let city = null;
  let shots = null;
  // The visit inside the garage (src/world/garage.js), on while the Garage
  // section is in its cinematic layout (stage.garageVisit), or held at the
  // station its photographs show (stage.garageHold).
  let visit = null;
  let garageApi = null;
  let findMod = () => null;
  // The garage's own cars, parked and rigged (src/world/garage-cars.js),
  // once the room is in: { pick(raycaster) -> { carId, point } | null,
  // flash(carId) -> Vector3 | null, ... }. Null until then.
  let garageCars = null;
  let garagePaintBatch = null;
  let inspectionCursor = null;
  let inspectionTarget = null;
  let inspectionAspect = null;
  let inspectionLabel = "";
  let pinLayout = null;
  const garageCollision = createGarageCollision({ solids: () => city?.garageSolids ?? [], cars: () => garageCars?.bounds() ?? [] });
  const visiting = () => ((stage.garageVisit || stage.garageHold !== null) && visit ? visit : null);
  let skyline = null;
  let rain = null;
  // How hard it rains by night (rain.js, set by free roam): -1 dry, 0 as on
  // any night, 1 a heavy shower; and what a shower brings besides.
  let pour = 0;
  let splash = null;
  let bolt = null;
  let traffic = null;
  let car = null;
  let shafts = null;
  let koi = null;
  let plazaKoi = null;
  let ncart = null;
  let megabuilding = null;
  let trauma = null;
  let heroes = null;
  let bulbs = null;
  let crew = null;
  let faraday = null;
  let crossing = null;
  let maelstrom = null;
  let works = null;
  let academy = null;
  let kangTao = null;
  let kabuki = null;
  let doc = null;
  let takeover = null;
  let ncpd = null;
  let arasaka = null;
  let smasher = null;
  let streetScreens = null;
  let cover = null;
  // Night, day and dusk (daylight.js): the drawn city's alone.
  let daylight = null;
  let crowd = null;
  let steam = null;
  // (load: what compileFor asked the GPU for as the city was finished.)
  let early = null;
  // (None for the painted city, whose road holds no picture: road.js.)
  let mirror =quality.reflection && !cel ? createMirror(renderer, { size: quality.reflection, layers: [REFLECT_LAYER, MIRROR_LAYER] }) : null;
  const post = createPost(renderer, scene, camera, quality, { extra: effects, cel });
  let disposed = false;
  // (load: its programs, and the car's street's, are asked for here and made
  // while the city is fetched. Drawn with unasked, each held the page until it
  // was made: two seconds of a first visit, on whoever was at the door.)
  const postAsked = askedFor(renderer, () => post.prepare());
  const street = carStreet(renderer, () => disposed);
  // The page's panes of smoked glass, frosted in the post chain.
  const glass = createGlass(post.glass);
  // The city's own sound, with sound on.
  const soundscape = createSoundscape({ reduced });
  // The garage, which it does not rain in.
  let shelterBox = null;

  let clearance = null;
  // Nothing and nobody on a roof before the roof (props.js, ground).
  const standOn = () => {
    if (tier !== "high") return;
    const height = streamed ? null : (x, z) => clearance.at(x, z);
    city?.props.ground(height);
    crowd?.ground(height);
  };
  let lightIn = false;
  const isIntroPlaying = () => typeof document !== "undefined" && document.documentElement.dataset.intro === "true";
  const yieldFrame = () =>
    typeof document !== "undefined" && !document.hidden
      ? new Promise((resolve) => requestAnimationFrame(resolve))
      : new Promise((resolve) => setTimeout(resolve, 0));
  // The city is made in slices. While the film plays each is a small part of
  // one of its frames; behind the title or a loading screen a longer one, and
  // the page has its turn between them: made in one breath the city held a
  // slow laptop's page for two seconds at a time, clicks and all.
  const pace = createPace({ budget: 12 });
  const maybeYield = () => (isIntroPlaying() ? yieldFrame() : pace());

  const setUp = async (c) => {
    if (disposed) return c;
    city = c;
    // Keep Experience tower crowns & logos hidden until their skyscraper packs
    // (mega + corpo) commit so fast scrollers never see floating logos in empty sky.
    c.towers?.setVisible?.(false);
    if (c.logos?.mesh) c.logos.mesh.visible = false;
    c.light.ready.then(() => {
      if (disposed) return;
      lightIn = true;
      if (running !== null) check();
    });
    // (The kit's glass is an instanced mesh of one, where it stands: city.js.)
    clearance = createClearance(c.root, LIGHT_BOUNDS, (o) => (o.isInstancedMesh && !o.name.startsWith("kit_")) || o.isBaked || /^(moon_disc|holo_figure)/.test(o.name));
    standOn();
    visit = createGarageVisit(c.anchors);
    shots = createShots(c.anchors, clearance, { visit: visiting, reduced, cel });
    const keepOut = [...c.anchors].filter(([n]) => n.startsWith("anchor_mega_")).map(([, a]) => {
      const r = (a.extras?.size ?? 50) / 2;
      return [a.position.x - r, a.position.z - r, a.position.x + r, a.position.z + r];
    });
    await maybeYield();
    if (disposed) return c;
    citySliceStart = performance.now();
    skyline = await createSkyline(scene, shared, {
      count: tier === "phone" ? 1200 : 2600,
      keepOut,
      reduced,
      page: !alwaysDirected,
      apart,
      facades: [c.maps.facade_t0, c.maps.facade_t1, c.maps.facade_t2],
      between: cityBetween,
    });
    if (disposed) return c;
    await maybeYield();
    if (disposed) return c;
    rain = createRain(scene, shared, { count: quality.rain, reduced });
    cover = createCover(renderer, LIGHT_BOUNDS, { size: tier === "phone" ? 1024 : 2048 });
    const kit = [];
    c.root.traverse((o) => { if (o.isMesh) kit.push({ object: o, geometry: o.geometry }); });
    await whenMade(renderer, cover.compile(kit), () => disposed);
    if (disposed) return c;
    cover.render(c.root);
    rain.setCover(cover);
    if (cel && tier === "high") splash = createSplash(scene, shared, cover);
    if (cel && tier === "high") daylight = createDaylight(renderer, shared, LIGHT_BOUNDS, { reduced });
    bolt = createBolt(scene, shared);
    const shelter = c.anchors.get("anchor_shelter_garage");
    const size = shelter?.extras?.size;
    if (shelter && size) {
      shelterBox = new THREE.Box3(shelter.position.clone(), shelter.position.clone().add(new THREE.Vector3(...size)));
      rain.setShelter(shelterBox.min, shelterBox.max);
    }
    await maybeYield();
    citySliceStart = performance.now();
    await sliced(makeTrafficAhead());
    await maybeYield();
    if (disposed) return c;
    traffic = createTraffic(scene, shared, {
      avs: quality.avs + (tier === "phone" ? 1 : 2),
      cars: quality.cars,
      drones: tier === "phone" ? 5 : 8,
      police: true,
      reduced,
      reflectLayer: REFLECT_LAYER,
      rail: c.anchors.get("anchor_rail"),
      streets: c.anchors.get("anchor_traffic")?.extras?.lanes ?? [],
      parkedMore: c.anchors.get("anchor_parked")?.extras?.cars ?? [],
      streetCars: tier === "phone" ? 16 : 44,
      elevated: c.anchors.get("anchor_traffic")?.extras?.paths ?? [],
      deckCars: tier === "phone" ? 1 : 2,
      props: c.props,
      visibleSphere: c.visibility.testTrafficSphere,
    });
    // (load: the S4's model, if it is not in yet; see preloadWorld.)
    if (!carLanded) await preloadCar();
    return withCar(c);
  };
  let deferredCrowd = false;
  let crowdTimer = null;
  let packPrefetchTimer = null;
  const makeCrowdNow = (c) => {
    if (crowd || disposed || !c) return;
    crowd = createCrowd(scene, shared, {
      phone: tier === "phone",
      reduced,
      reflectLayer: REFLECT_LAYER,
      walks: c.anchors.get("anchor_crowd")?.extras?.walks ?? [],
      standers: ((list) => (tier === "high" && cel ? clearOfHim(list) : list))(c.anchors.get("anchor_people")?.extras?.stand ?? []),
      cover,
      traffic,
      visibleSphere: c.visibility.testSphere,
    });
    standOn();
  };
  const startDeferredCrowd = async () => {
    if (crowdTimer !== null) {
      clearTimeout(crowdTimer);
      crowdTimer = null;
    }
    if (!deferredCrowd || crowd || disposed || !city) return;
    deferredCrowd = false;
    const cRef = city;
    citySliceStart = performance.now();
    await sliced(figuresAhead());
    await maybeYield();
    if (disposed || crowd) return;
    makeCrowdNow(cRef);
    if (!crowd || disposed) return;
    crowd.update(camera);
    compileFor([crowd.mesh], post.composer.inputBuffer);
  };
  const withCar = async (c) => {
    if (disposed) return c;
    await maybeYield();
    if (disposed) return c;
    const night = await street;
    if (disposed) return c;
    car = await sliced(createCarSteps(scene, renderer, { street: night, road: c.road, anchors: c.anchors, light: c.light, layer: REFLECT_LAYER, mirrorLayer: MIRROR_LAYER, tier, reduced, cel }));
    if (disposed) return c;
    await maybeYield();
    if (disposed) return c;
    shafts = createShafts(scene, c.anchors, shared);
    // During an intro boot, defer crowd construction (props-high.bin.gz +
    // pedestrian populate/lay/light) until right after warm() finishes; the
    // crowd is hidden during the chase anyway and finishes well before HANDOFF.
    const introBoot = typeof document !== "undefined" && (Boolean(document.documentElement.dataset.gated) || Boolean(document.documentElement.dataset.intro));
    if (introBoot) {
      deferredCrowd = true;
    } else {
      makeCrowdNow(c);
    }
    // What stands and moves in the streets, one thing after another.
    await sliced((function* () {
      steam = createSteam(scene, shared, c.anchors, { reduced });
      steam?.setLights(c.roofLights);
      resize();
      yield;
      plazaKoi = createPlazaKoi(scene, shared, { reduced, reflectLayer: REFLECT_LAYER });
      yield;
      // The hanging train over the avenue: the desktop's city only.
      if (tier === "high") ncart = createNcart(scene, shared, { reduced, reflectLayer: REFLECT_LAYER });
      yield;
      // What hangs off David's megabuilding, and the light down its well.
      if (tier === "high" && cel) megabuilding = createMegabuilding(scene, shared, { reflectLayer: REFLECT_LAYER });
      yield;
      // And the Trauma Team flyer that drifts past it.
      if (tier === "high") trauma = createTrauma(scene, shared, { reduced, reflectLayer: REFLECT_LAYER });
      yield;
      // And the two on the roof over the avenue, where the city is drawn.
      if (tier === "high" && cel) bulbs = createRoofBulbs(scene, { reflectLayer: REFLECT_LAYER });
      yield;
      if (tier === "high" && cel) heroes = createHeroes(scene, shared, { reduced, page: !alwaysDirected });
      yield;
      // Maine's crew, outside Jacked and Coke.
      if (tier === "high" && cel) crew = createCrew(scene, shared, { reduced });
      yield;
      // Faraday, on the plaza, by his car.
      if (tier === "high" && cel) faraday = createFaraday(scene, shared, { reduced });
      yield;
      // D, of 2078, at the crossing with Capri; and D's hold on the screens.
      if (tier === "high" && cel) {
        crossing = createCrossing(scene, shared, { reduced });
        takeover = createTakeover(scene, shared, { reduced });
      }
      yield;
      // Maelstrom, before the Totentanz, under the end of the deck.
      if (tier === "high" && cel) maelstrom = createMaelstrom(scene, shared, { reduced, reflectLayer: REFLECT_LAYER });
      yield;
      // The works street: pipe bridges, tanks, a stall, a wreck.
      if (tier === "high" && cel) works = createWorks(scene, shared, { reduced });
      yield;
      // Arasaka Academy, on the corporate boulevard.
      if (tier === "high" && cel) academy = createAcademy(scene, shared, { reduced, reflectLayer: REFLECT_LAYER });
      yield;
      // Kang Tao's tower, at the far end of it.
      if (tier === "high" && cel) kangTao = createKangTao(scene, shared, { reduced, reflectLayer: REFLECT_LAYER });
      yield;
      // Kabuki Market, over the avenue between the crew's corner and the court.
      if (tier === "high" && cel) kabuki = createKabuki(scene, shared, { reduced, reflectLayer: REFLECT_LAYER });
      yield;
      // Doc's clinic, on the works street.
      if (tier === "high" && cel) doc = createDoc(scene, shared, { reduced, reflectLayer: REFLECT_LAYER });
      yield;
      // The NCPD, at the foot of Arasaka's court.
      if (tier === "high" && cel) ncpd = createNcpd(scene, shared, { reduced, reflectLayer: REFLECT_LAYER });
      yield;
      // And Arasaka's name over the court's doors, and the tower's face.
      if (tier === "high" && cel) arasaka = createArasaka(scene, shared, { reflectLayer: REFLECT_LAYER });
      yield;
      // Adam Smasher, before those doors: on the page he has always stood there;
      // on a drive he comes down when somebody comes near (roam.js).
      if (tier === "high" && cel) smasher = createSmasher(scene, shared, { reduced, waits: alwaysDirected, reflectLayer: REFLECT_LAYER });
      yield;
      // The show's screens under the deck, its posters, and the corner bar.
      if (tier === "high") streetScreens = createStreetScreens(scene, shared, { reduced, reflectLayer: REFLECT_LAYER });
    })());
    await maybeYield();
    if (disposed) return c;
    // (load: the post chain's own programs first, while the GPU has nothing
    // else to build: an empty frame through it, the city's pass held back,
    // onto the canvas nobody sees yet. The first real frame built them, and
    // waited for them behind the city's.)
    await whenMade(renderer, postAsked, () => disposed);
    if (disposed) return c;
    post.prepare();
    await maybeYield();
    if (disposed) return c;
    // (load: the GPU's process starts building the city's programs now,
    // while the people are placed and the koi made; warm compiles what is
    // added after this and waits for all of it.)
    early = compileInTurn([scene], post.composer.inputBuffer);
    early.done.then(() => { if (!disposed) early?.programs.push(...glassPrograms()); });
    const koiMade = createKoi(scene, shared, { reduced, reflectLayer: REFLECT_LAYER });
    // (load: and the city's light, baked on a worker meanwhile; city.js.)
    const [k] = await Promise.all([koiMade, car.ready, c.light.ready]);
    if (disposed) { k?.dispose(); return c; }
    koi = k;
    fitKoi();
    return c;
  };
  let citySliceStart = performance.now();
  const cityBetween = async () => {
    if (!isIntroPlaying()) return pace();
    if (performance.now() - citySliceStart < 5) return;
    await yieldFrame();
    citySliceStart = performance.now();
  };
  // Work in steps, the page getting its turn between them, and what it
  // returns; nothing, and the rest left undone, once the world is gone.
  const sliced = async (steps) => {
    for (;;) {
      const step = steps.next();
      if (step.done) return step.value;
      await cityBetween();
      if (disposed) return null;
    }
  };
  const building = (isIntroPlaying() ? yieldFrame() : Promise.resolve())
    .then(() => {
      citySliceStart = performance.now();
      return createCity(scene, renderer, shared, { tier, quality, reduced, signs, apart, between: cityBetween });
    })
    .then(setUp);

  // The lens: its field of view, and a vertical shift (see makePose). The
  // shift moves the frustum, not the camera, so a level camera keeps its
  // verticals vertical with its horizon above the middle of the frame.
  let lensShift = 0;
  const project = () => {
    camera.updateProjectionMatrix();
    if (lensShift) {
      camera.projectionMatrix.elements[9] = -lensShift;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
  };

  // ---- size ---------------------------------------------------------------
  let width = 1;
  let height = 1;
  let aspect = 1;
  let pixelScale = 1;
  let sharpness = 1; // the player's own choice (the play menu)
  // The koi's loop for this screen, from the hero's own lens (koi.js).
  const heroFit = makePose();
  const workFit = makePose();
  const fitKoi = () => {
    if (!shots) return;
    shots.poseOf("hero", 0, aspect, heroFit);
    shots.poseOf("projects", 0, aspect, workFit);
    plazaKoi?.quiet(workFit.position, heroFit.position);
    koi?.fit(heroFit, aspect);
  };
  const resize = () => {
    width = Math.max(1, canvas.clientWidth || window.innerWidth);
    height = Math.max(1, canvas.clientHeight || window.innerHeight);
    aspect = width / height;
    // Pixels are the budget: a device pixel ratio cap per tier, and a cap on
    // the total so a 4K monitor does not render four times a laptop's work.
    const ratio = Math.min(window.devicePixelRatio || 1, quality.dpr, Math.sqrt(quality.pixels / (width * height))) * pixelScale * sharpness;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    post.setSize(width, height);
    rain?.setViewHeight(height * ratio);
    splash?.setViewHeight(height * ratio);
    camera.aspect = aspect;
    project();
    // The moon's size for this screen, about its own centre.
    const size = SHOTS.contact?.moon;
    const anchor = city?.anchors.get("anchor_moon");
    if (city?.moonDisc && size && anchor) {
      city.moonDisc.place(anchor.position, (anchor.extras?.radius ?? 150) * (aspect < 1 ? size.portrait : size.scale));
    }
    fitKoi();
  };
  resize();
  window.addEventListener("resize", resize);

  // ---- the camera rig -------------------------------------------------------
  // The pose the camera is at, the pose the stage asks for, and a damped
  // step between them each frame: pos += (goal - pos) * (1 - e^(-dt k)).
  const pose = makePose();
  const want = makePose();
  let posed = false;
  let lastPosition = 0;
  let glitch = 0;
  // The intro's own glitch envelope while it drives this scene, else -1.
  let cineGlitch = -1;
  const tilt = { x: 0, y: 0 };
  // The hero's hand: a sway of a fraction of a degree and a slow push up the
  // avenue, while it holds (never with reduced motion).
  const hand = { yaw: 0, pitch: 0, roll: 0 };
  // Look mode's drag (src/world/modes.js), damped so a flick of the mouse
  // turns the camera rather than snapping it.
  const lookCam = { yaw: 0, pitch: 0 };

  // A camera on the move: it banks into a turn, as a drone or a helicopter
  // does (roll follows the rate the heading swings at, a few degrees at
  // most), and the lens opens a little with speed. Both are read off the
  // pose itself, so every flight gets them, and both settle to nothing when
  // the camera holds. Its velocity, eased, is the rain's too: the streaks
  // are drawn as the camera sees them.
  const motion = { yaw: null, roll: 0, widen: 0, at: new THREE.Vector3(), vel: new THREE.Vector3() };
  const _dir = new THREE.Vector3();
  const _vel = new THREE.Vector3();
  const moveCamera = (dt, snapped) => {
    _dir.subVectors(pose.target, pose.position);
    const yaw = Math.atan2(_dir.x, _dir.z);
    if (motion.yaw === null || snapped || dt <= 0 || reduced) {
      motion.yaw = yaw;
      motion.at.copy(pose.position);
      motion.roll = 0;
      motion.widen = 0;
      motion.vel.set(0, 0, 0);
      return;
    }
    let dy = yaw - motion.yaw;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    motion.yaw = yaw;
    _vel.subVectors(pose.position, motion.at).divideScalar(dt);
    const speed = _vel.length();
    motion.at.copy(pose.position);
    motion.vel.lerp(_vel, 1 - Math.exp(-dt * 6));
    const bank = clamp((-dy / dt) * 0.09, -0.11, 0.11);
    const widen = clamp((speed - 6) / 70, 0, 1) * 5;
    const a = 1 - Math.exp(-dt * 2.5);
    motion.roll += (bank - motion.roll) * a;
    motion.widen += (widen - motion.widen) * a;
  };

  // A film camera's shutter. On a fast flight, or a flick of Look's drag,
  // the picture smears the way it is moving, as a shutter open for a 48th
  // of a second smears it (half of each frame at 24), and the lens's colour
  // fringe draws out along it (post.js). It is worked out from the camera's
  // last two frames: where a point down each pixel's ray was a frame ago,
  // scaled to the shutter. A turn moves every point on the screen alike, so
  // turns come out exact; travel moves the near more than the far, so a
  // point 40 m off, across a street, stands in for all of them. A move of a
  // pixel or two (the pointer's tilt, the hero's sway) smears nothing, and
  // only the page's own frames are exposed this way: the intro and the
  // braindance place the camera themselves, cuts and all. A new shape of
  // screen is a cut too, not a move.
  const SHUTTER = 1 / 48;
  const SHUTTER_DEPTH = 40;
  const shutter = { prev: new THREE.Matrix4(), has: false, aspect: 0, k: new THREE.Matrix4(), on: 0, depth: 0, fresh: false };
  shutter.k.elements.fill(0);
  const _vp = new THREE.Matrix4();
  const _back = new THREE.Matrix4();
  const _probe = new THREE.Vector4();
  const _probed = new THREE.Vector4();
  // The most a point at the centre or a corner moves under `m`, in px.
  const smear = (m) => {
    let most = 0;
    for (const [x, y] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      _probe.set(x, y, shutter.depth, 1);
      _probed.copy(_probe).applyMatrix4(m).add(_probe);
      most = Math.max(most, Math.hypot(((x - _probed.x / _probed.w) * width) / 2, ((y - _probed.y / _probed.w) * height) / 2));
    }
    return most;
  };
  const expose = (dt, cut) => {
    camera.updateMatrixWorld();
    _vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const e = camera.projectionMatrix.elements;
    shutter.depth = (e[10] * -SHUTTER_DEPTH + e[14]) / SHUTTER_DEPTH;
    const k = shutter.k.elements;
    if (!shutter.has || cut || dt <= 0 || reduced || shutter.aspect !== aspect) {
      k.fill(0);
    } else {
      // Now's screen to the last frame's, less staying put, per shutter.
      const b = _back.copy(_vp).invert().premultiply(shutter.prev).elements;
      const s = SHUTTER / dt;
      for (let i = 0; i < 16; i++) b[i] = (b[i] - (i % 5 === 0 ? 1 : 0)) * s;
      // More than a screen and a half in a shutter is a cut, not a move.
      if (smear(_back) > height * 1.5) k.fill(0);
      else {
        const a = 1 - Math.exp(-dt * 12);
        for (let i = 0; i < 16; i++) k[i] += (b[i] - k[i]) * a;
      }
    }
    shutter.prev.copy(_vp);
    shutter.has = true;
    shutter.aspect = aspect;
    shutter.fresh = true;
    shutter.on = THREE.MathUtils.smoothstep(smear(shutter.k), 1.5, 5);
  };

  const applyPose = (p, withTilt) => {
    camera.position.copy(p.position);
    camera.lookAt(p.target);
    // On the garage's route only Look's own turn: no lean to the pointer,
    // no sway, no bank and no widening, which the route was not checked for.
    const route = withTilt && inside.on;
    if (route) {
      const base = camera.quaternion.clone();
      let safe = Boolean(city?.garageSolids?.length);
      for (let i = 1; safe && i <= 12; i++) {
        camera.quaternion.copy(base);
        camera.rotateY(-lookCam.yaw * i / 12);
        camera.rotateX(lookCam.pitch * i / 12);
        camera.updateMatrixWorld();
        const proposed = { position: camera.position, target: camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3())), fov: p.fov, shift: p.shift };
        safe = garageCollision.nearPlane(proposed, aspect, camera.near) >= .15;
      }
      if (!safe) camera.quaternion.copy(base);
    } else if (withTilt) {
      camera.rotateY(-tilt.x * 1.4 * DEG + hand.yaw - lookCam.yaw);
      camera.rotateX(-tilt.y * 0.9 * DEG + hand.pitch + lookCam.pitch);
      camera.rotateZ(hand.roll + motion.roll);
    }
    const fov = p.fov + (withTilt && !route ? motion.widen : 0);
    if (Math.abs(camera.fov - fov) > 1e-4 || Math.abs(lensShift - p.shift) > 1e-5) {
      camera.fov = fov;
      lensShift = p.shift;
      project();
    }
  };

  // The car first: a flight that follows it looks at where it is now.
  const driveCar = (dt, jump) => {
    if (!car) return;
    const ids = stage.shots.map((x) => x.id);
    car.drive(dt, { ids, position: stage.position, locals: stage.locals, aspect, jump });
  };

  const dest = makePose();

  // Corpo row's dolly runs along the row with the reader, and while a card
  // is being read it goes to that card's tower instead, a little left of
  // it so the tower stands right of centre: the lit crown and its beams in
  // frame, whichever role it is. Eased, so reading down the cards is one
  // move along the row and not a string of cuts.
  const EXP_DOLLY = { x0: 190, x1: 400, lead: 22 };
  const dolly = { at: null, locals: [] };
  const localsFor = (ids, dt) => {
    const i = ids.indexOf("experience");
    if (i < 0 || !city) return stage.locals;
    const xs = stage.activeRoles.map((slug) => city.anchors.get(`anchor_tower_${slug}`)?.position.x).filter((x) => x !== undefined);
    // The shot eases its local (shots.js); a tower's place is where the
    // eased dolly must land, so it is un-eased here.
    const unease = (e) => (e < 0.5 ? Math.cbrt(e / 4) : 1 - Math.cbrt(2 * (1 - e)) / 2);
    const want = xs.length
      ? unease(clamp((xs.reduce((a, b) => a + b, 0) / xs.length - EXP_DOLLY.x0 - EXP_DOLLY.lead) / (EXP_DOLLY.x1 - EXP_DOLLY.x0), 0, 1))
      : clamp(stage.locals[i] ?? 0, 0, 1);
    if (dolly.at === null || !posed || reduced) dolly.at = want;
    else dolly.at += (want - dolly.at) * (1 - Math.exp(-dt * 1.6));
    dolly.locals.length = 0;
    dolly.locals.push(...stage.locals);
    dolly.locals[i] = dolly.at;
    return dolly.locals;
  };

  const aim = (dt = 0) => {
    const ids = stage.shots.map((s) => s.id);
    if (!shots) driftPose(aspect, dest);
    else if (!ids.length) shots.poseOf("hero", 0, aspect, dest);
    else if (inside.on) {
      // In and around the garage: the route read at the smoothed numbers.
      const locals = localsFor(ids, dt);
      inside.locals.length = 0;
      inside.locals.push(...locals);
      inside.locals[inside.index] = inside.p;
      shots.goal(ids, inside.position, inside.locals, aspect, dest, car?.car.position);
    } else shots.goal(ids, stage.position, localsFor(ids, dt), aspect, dest, car?.car.position);

    if (inside.on && inspectionCursor && stage.view !== "cinema") {
      if (inspectionAspect !== aspect) {
        inspectionCursor = visit.navigator(inside.p, aspect);
        inspectionAspect = aspect;
        inspectionCursor.request(inspectionTarget ?? inside.p, { cut: true });
      }
      if (inspectionTarget == null) inspectionCursor.request(inside.p, { cut: reduced });
      const next = inspectionCursor.sample(dt, dest);
      if (next.done && inspectionTarget == null) inspectionCursor = null;
    }
    copyPose(want, dest);
  };

  // On a landscape screen the Experience cards fill the page edge to edge
  // but for a strip on the right, so while a card is being read the camera
  // turns until that card's tower stands in the strip, its lit crown a
  // third of the way down and its beams beside the card. Eased in
  // and out with the card; a phone's single column leaves no strip and
  // keeps the plain framing.
  const TOWER_AT = 0.88;
  const towerAim = { k: 0, at: new THREE.Vector3(), has: false };
  const _tf = new THREE.Vector3();
  const _td = new THREE.Vector3();
  const _th = new THREE.Vector3();
  const aimTower = (dt) => {
    const i = stage.shots.findIndex((x) => x.id === "experience");
    const slug = stage.activeRoles[0];
    const anchor = slug ? city?.anchors.get(`anchor_tower_${slug}`) : null;
    if (anchor) {
      towerAim.at.copy(anchor.position);
      towerAim.has = true;
    }
    const held = i >= 0 && aspect > 1 && !reduced ? clamp(1 - Math.abs(stage.position - i) * 2.5, 0, 1) : 0;
    const goal = anchor ? held : 0;
    towerAim.k += (goal - towerAim.k) * (1 - Math.exp(-dt * 1.6));
    if (towerAim.k < 1e-3 || !towerAim.has) return;
    _tf.subVectors(want.target, want.position);
    const dist = _tf.length();
    // And tilted so the crown stands a third of the way down the frame,
    // under the navigation rather than behind it.
    _td.subVectors(towerAim.at, want.position);
    const rise = Math.atan2(_td.y, Math.hypot(_td.x, _td.z));
    const crownPitch = rise - Math.atan(0.36 * Math.tan((want.fov * DEG) / 2));
    const pitch0 = Math.asin(clamp(_tf.y / dist, -1, 1));
    const pitch = pitch0 + (crownPitch - pitch0) * towerAim.k;
    _td.setY(0).normalize();
    // The turn that puts the crown at TOWER_AT across the frame with the
    // camera pitched (a pitched camera draws an off-axis point nearer the
    // middle): solve sin(t)cos(e) = a (cos(t)cos(e)cos(p) + sin(e)sin(p)).
    const a = TOWER_AT * Math.tan((want.fov * DEG) / 2) * aspect;
    const A = Math.cos(rise);
    const B = a * Math.cos(rise) * Math.cos(pitch);
    const C = a * Math.sin(rise) * Math.sin(pitch);
    const turn = Math.atan2(B, A) + Math.asin(clamp(C / Math.hypot(A, B), -1, 1));
    // Left of the tower by `turn`, so the tower stands right of centre.
    const fx = _td.x * Math.cos(turn) + _td.z * Math.sin(turn);
    const fz = _td.z * Math.cos(turn) - _td.x * Math.sin(turn);
    _th.set(_tf.x, 0, _tf.z).normalize().lerp(_td.set(fx, 0, fz), towerAim.k).normalize();
    want.target.copy(want.position).addScaledVector(_th, Math.cos(pitch) * dist).add(_td.set(0, Math.sin(pitch) * dist, 0));
  };

  // While the hero holds (it is the first shot, so the stage's position is
  // how far the reader has left it), the camera breathes: up to a metre's
  // push up the avenue over forty seconds and back, and a hand-held sway.
  let handClock = 0;
  const _look = new THREE.Vector3();
  const holdHero = (dt) => {
    const home = stage.shots[0]?.id === "hero";
    // The hero in full; every other shot, while it holds, at a third of it.
    const f = stage.position - Math.round(stage.position);
    const held = clamp(1 - Math.abs(f) * 4, 0, 1);
    // (Never on the garage's route: a push is off the route.)
    const k = reduced || !home || inside.on ? 0 : Math.max(clamp(1 - stage.position * 1.5, 0, 1), held * 0.35);
    handClock += dt;
    const t = handClock;
    hand.yaw = k * 0.2 * DEG * (Math.sin(t * 0.31) + 0.5 * Math.sin(t * 0.73 + 1.3)) / 1.5;
    hand.pitch = k * 0.12 * DEG * (Math.sin(t * 0.23 + 0.4) + 0.5 * Math.sin(t * 0.61 + 2.1)) / 1.5;
    hand.roll = k * 0.15 * DEG * Math.sin(t * 0.19 + 0.7);
    if (k > 0) {
      _look.subVectors(want.target, want.position).normalize();
      const push = k * (0.5 - 0.5 * Math.cos((t * 2 * Math.PI) / 40));
      want.position.addScaledVector(_look, push);
      want.target.addScaledVector(_look, push);
    }
  };

  // In and around the garage with the visit on (from a shot before it to a
  // shot after it), the stage's position and the section's progress are
  // smoothed as numbers and the camera is put where the route has them, so
  // it never leaves the route to cut a corner (src/world/garage.js). A jump
  // in the progress that no glide makes (a far station, a deep link) cuts.
  // The film's own glide is the smoothing while it plays (so a pause
  // stops the camera, the hoods and the drop where they are), and a change
  // of the section's layout cuts (stage.garageCut).
  const inside = { on: false, index: -1, position: 0, p: 0, locals: [], layout: 0 };
  const followInside = (dt, jumped) => {
    const i = stage.shots.findIndex((x) => x.id === "garage");
    const on = Boolean(visiting()) && i >= 0 && Math.abs(stage.position - i) < 1;
    const p = clamp(stage.garageProgress ?? 0, 0, 1);
    const relaid = stage.garageCut !== inside.layout;
    inside.layout = stage.garageCut;
    let cut = false;
    if (!on) {
      inside.on = false;
      return false;
    }
    if (!inside.on || jumped || reduced || relaid || stage.view === "cinema" || Math.abs(p - inside.p) > 0.25) {
      cut = inside.on && !reduced && (relaid || Math.abs(p - inside.p) > 0.25);
      inside.position = stage.position;
      inside.p = p;
    } else {
      const a = 1 - Math.exp(-dt * 4.5);
      inside.position += (stage.position - inside.position) * a;
      inside.p += (p - inside.p) * a;
    }
    inside.on = true;
    inside.index = i;
    return cut;
  };

  // A frame asked for from outside (renderDirected, the braindance): what it
  // says overrides what the stage says, for that frame only.
  let directed = null;

  /** Which Work entry the plaza's board shows: the deck's. */
  const activeBoard = () => (directed ? directed.board ?? 0 : stage.activeProject);
  const activeTowers = () => (directed ? directed.towers ?? [] : stage.activeRoles);
  // How much of the wet road the camera sees, 0..1, from the shots' own
  // `mirror` flags: the hero and the garage's street show it, the rest look
  // over it or away. A flight between two shots eases from one to the other.
  const roadShown = () => {
    if (directed) return directed.mirror ?? 0;
    const ids = stage.shots.map((x) => x.id);
    if (!ids.length) return 1;
    const i = clamp(Math.floor(stage.position), 0, ids.length - 1);
    const j = Math.min(i + 1, ids.length - 1);
    const a = SHOTS[ids[i]]?.mirror ? 1 : 0;
    const b = SHOTS[ids[j]]?.mirror ? 1 : 0;
    return a + (b - a) * THREE.MathUtils.smoothstep(stage.position - i, 0.15, 0.85);
  };

  const step = (dt, scrollDt = dt) => {
    // A jump of more than a shot in one frame is a deep link or a long nav
    // jump: land on it, with a glitch to say so, rather than fly across the
    // whole city in half a second. The car lands on its stop with it.
    const jumped = Math.abs(stage.position - lastPosition) > 1.2;
    const cut = followInside(scrollDt, jumped);
    driveCar(dt, !posed || jumped);
    aim(dt);
    aimTower(dt);
    holdHero(dt);
    // Crossing the middle of a flight fires the braindance glitch.
    if (Math.floor(stage.position + 0.5) !== Math.floor(lastPosition + 0.5)) glitch = 1;
    lastPosition = stage.position;
    if (!posed || jumped || cut) {
      copyPose(pose, want);
      posed = true;
      if (jumped || cut) glitch = 1;
    } else if (inside.on) {
      // On the garage's route the smoothing was in the numbers: the pose
      // is the route's, as it stands, never a step toward it.
      copyPose(pose, want);
    } else {
      const a = 1 - Math.exp(-dt * 4.5);
      pose.position.lerp(want.position, a);
      pose.target.lerp(want.target, a);
      pose.fov += (want.fov - pose.fov) * a;
      pose.shift += (want.shift - pose.shift) * a;
    }
    moveCamera(dt, jumped);
    const t = 1 - Math.exp(-dt * 3);
    tilt.x += (stage.pointer.x - tilt.x) * t;
    tilt.y += (stage.pointer.y - tilt.y) * t;
    const l = reduced ? 1 : 1 - Math.exp(-dt * 7);
    lookCam.yaw += (stage.look.yaw - lookCam.yaw) * l;
    lookCam.pitch += (stage.look.pitch - lookCam.pitch) * l;
    applyPose(pose, true);
    expose(dt, jumped);
  };

  // ---- the music and the switches ---------------------------------------------
  let bass = 0;
  let level = 0;
  // Lightning, far off in the cloud, now and then: one or two quick pulses
  // a quarter of a second or more apart, then nothing for twenty to fifty
  // seconds. Never with reduced motion, and never a white screen: a patch
  // of cloud lights from inside and the haze lifts a little, well inside
  // three flashes a second.
  const storm = { next: 14 + Math.random() * 16, pulses: [], t: 0 };
  const _strikeDir = new THREE.Vector3();
  const flash = (dt) => {
    if (reduced || (daylight && daylight.night < 1)) return;
    storm.t += dt;
    // (And none in a heavy shower.)
    if (storm.t >= storm.next && !(shared.uRain.value > 0)) {
      storm.t = 0;
      storm.next = 20 + Math.random() * 30;
      const n = Math.random() < 0.6 ? 2 : 1;
      storm.pulses = Array.from({ length: n }, (_, i) => ({ at: i * (0.26 + Math.random() * 0.2), k: i === 0 ? 1 : 0.5 + Math.random() * 0.4 }));
      // Somewhere in front of the camera, where it can be seen: inside the
      // frame's width, and far enough off that the bolt (bolt.js) clears
      // the roofs as it comes down.
      camera.getWorldDirection(_strikeDir);
      const a = Math.atan2(_strikeDir.z, _strikeDir.x) + (Math.random() - 0.5) * 0.8;
      const r = 650 + Math.random() * 750;
      shared.uFlashAt.value.set(camera.position.x + Math.cos(a) * r, camera.position.z + Math.sin(a) * r);
      bolt?.strike(shared.uFlashAt.value.x, shared.uFlashAt.value.y);
      soundscape.strike(shared.uFlashAt.value, r, storm.pulses[0].k);
    }
    let f = 0;
    for (const p of storm.pulses) {
      const u = storm.t - p.at;
      if (u >= 0) f = Math.max(f, p.k * Math.exp(-u * 16) * Math.min(1, u * 60));
    }
    shared.uFlash.value = f;
  };

  const drive = (dt) => {
    flash(dt);
    const env = getEnv();
    // (The music's pulse is a motion like any other: none under reduced motion.)
    if (env.reactive && !reduced) {
      const now = directed?.levels ?? getLevels();
      bass += (now.bass - bass) * (now.bass > bass ? 0.7 : 0.12);
      level += (now.level - level) * (now.level > level ? 0.4 : 0.1);
    } else {
      bass = 0;
      level = 0;
    }
    shared.uBass.value = bass;
    shared.uLevel.value = level;
    // (The wet air is the night's: glsl.js has the day's and the dusk's own.)
    shared.uHaze.value += ((env.haze && !(daylight && daylight.name !== "night") ? 1 : 0) - shared.uHaze.value) * Math.min(1, dt * 4);
    if (city) {
      city.setSignsVisible(env.signs);
      city.setWet(env.wet);
      for (const r of city.roadMaterials) r.uniforms.uWet.value = env.wet ? 1 : 0;
    }
    steam?.setSigns(env.signs);
    glitch = reduced ? 0 : glitch * Math.exp(-dt * 6);
    post.setGlitch(cineGlitch >= 0 ? cineGlitch : glitch, bass);
    return env;
  };

  // ---- the loop -------------------------------------------------------------
  let raf = 0;
  let last = 0;
  let clock = 0;
  let firstFrame = false;
  let recentDrawMs = 0;
  const times = new Float32Array(240);
  let timeIndex = 0;

  // `flow` is how far the city's own clock moves this frame, when that is
  // not the frame's time: the braindance holds it still while paused and
  // runs it backwards while rewinding (the rain, the traffic, the koi, every
  // flicker). Smoothing everywhere else stays on the frame's dt.
  // Three invokes this for every scene pass, including the reflected
  // camera and the temporary room-probe scene. Each pass prepares its
  // room-prop lists and portal visibility before projectObject sees them.
  const renderScene = renderer.render;
  renderer.render = function (drawScene, drawCamera) {
    // PMREM wraps the city in a transform group. Prepare every actual cube
    // face too, so portal and prop runs never inherit a previous view.
    let cityPass = drawScene === scene;
    for (let parent = city?.root; !cityPass && parent; parent = parent.parent) cityPass = parent === drawScene;
    if (city && cityPass) {
      drawCamera.updateMatrixWorld();
      city.visibility.prepare(drawCamera);
      city.props.update(drawCamera);
      if (drawScene === scene && city.visibility.exteriorVisible) {
        // Skyline meshes use layer 0. The mirror draws layers 2/3 and
        // must not repack thousands of buildings it cannot submit.
        if (drawCamera.layers.isEnabled(0)) skyline?.update(drawCamera, renderer.getPixelRatio(), city.visibility);
        crowd?.update(drawCamera);
      }
    }
    // Exterior systems use shader-positioned batches, so their ordinary
    // geometry bounds cannot describe a room portal. If every aperture is
    // outside the view, none of those batches can contribute a pixel.
    const hidden = [];
    if (city && drawScene === scene && !city.visibility.exteriorVisible) {
      for (const node of scene.children) {
        if (!node.visible || node === city.root || node === car?.car || /^(ali_s6|garage_)/.test(node.name)) continue;
        if (node.isLight || /lights/.test(node.name) || (node.isGroup && !node.name)) continue;
        hidden.push(node);
        node.visible = false;
      }
    }
    let restore = null;
    const automatic = drawScene.matrixWorldAutoUpdate;
    if (city && drawScene === scene && city.visibility.inside) {
      if (automatic) drawScene.updateMatrixWorld();
      restore = cullGarageObjects(drawScene, city.visibility, { car: car?.car });
      drawScene.matrixWorldAutoUpdate = false;
    }
    try { return renderScene.call(this, drawScene, drawCamera); }
    finally {
      restore?.();
      drawScene.matrixWorldAutoUpdate = automatic;
      for (const node of hidden) node.visible = true;
    }
  };
  // The hour (daylight.js), once a frame. By day nothing that is only light
  // is drawn at all, and nothing blooms but the sun; at dusk a sign has a
  // tight halo and no more.
  const lightOnly = new Set();
  // (One district's clipped shrubs, cards no material was ever made for: cut
  // to leaves as a planter's are, or each is a black block.)
  let leaf = null;
  let shrub = null;
  let leafPacks = -1;
  let litPacks = -1;
  let lightsOut = false;
  /** What stands in the streets that was built here, for the sun and the rain. */
  const standing = () => [kabuki, works, doc].flatMap((piece) => piece?.casts ?? []);
  let roofed = 0;
  let indoors = null; // the meshes of the room somebody is in
  const lightUp = () => {
    daylight.update(city.root, performance.now() / 1000, packsIn.length, standing);
    const { x: day, y: dusk } = shared.uSun.value;
    post.bloom.intensity = 0.55 * (1 - 0.8 * day - 0.45 * dusk);
    post.bloom.luminanceMaterial.threshold = 0.9 + 0.3 * day + 0.2 * dusk;
    const sun = day + dusk > 0;
    if (leafPacks !== packsIn.length) {
      leafPacks = packsIn.length;
      const bare = [];
      scene.traverse((o) => {
        if (o.material?.name === "plant" && o.material.isShaderMaterial && o.material.vertexShader.includes("instanceMatrix;")) leaf ??= o.material;
        if (o.material?.name === "NCW_plant") bare.push(o);
      });
      const first = !shrub;
      if (leaf && bare.length) shrub ??= new THREE.ShaderMaterial({ name: "shrub", uniforms: leaf.uniforms, vertexShader: leaf.vertexShader.replace("instanceMatrix", "mat4(1.0)"), fragmentShader: leaf.fragmentShader, side: THREE.DoubleSide });
      if (shrub) for (const o of bare) o.material = shrub;
      if (shrub && first) {
        // (Seen once its program is made: no frame waits for it.)
        shrub.visible = false;
        void whenMade(renderer, compileFor(bare, post.composer.inputBuffer).programs, () => disposed).then(() => { shrub.visible = true; });
      }
    }
    if (sun && litPacks !== packsIn.length) {
      litPacks = packsIn.length;
      scene.traverse((o) => {
        for (const m of [].concat(o.material ?? [])) {
          if (!m.visible || lightOnly.has(m) || !(m.blending === THREE.AdditiveBlending || m.blendSrc === THREE.DstColorFactor) || /spark|over|shout|smoke/.test(o.name)) continue;
          lightOnly.add(m);
          m.visible = !lightsOut;
        }
      });
    }
    if (lightsOut !== day > 0.5) {
      lightsOut = day > 0.5;
      for (const m of lightOnly) m.visible = !lightsOut;
    }
  };
  const draw = (dt, flow = dt) => {
    const began = performance.now();
    renderer.info.reset();
    diagnostics?.begin();
    let mirrored = false;
    clock += reduced ? 0 : flow;
    shared.uTime.value = clock;
    shared.uCam.value.copy(camera.position);
    const env = drive(dt);
    applyGarageState(dt);
    camera.updateMatrixWorld();
    city?.visibility.prepare(camera);
    if (daylight) lightUp();
    const night = !daylight || daylight.night > 0.5;
    takeover?.update(dt);
    const amber = takeover ? shared.uAmber.value : 0;
    post.grade.uniforms.get("uAmber").value = amber;
    // (The amber rain is heavy, and falls at any hour.)
    const raining = env.wet && ((night && pour >= 0) || amber > 0.02);
    shared.uRain.value = raining ? Math.max(pour, amber) : 0;
    shared.uHero.value = alwaysDirected || directed ? 0 : 1 - THREE.MathUtils.smoothstep(camera.position.distanceTo(heroFit.position), 4, 24);
    rain?.setCameraVelocity(shutter.fresh ? motion.vel : null, camera, dt);
    rain?.update(flow, camera, raining, Math.max(pour, amber));
    splash?.update(camera, shared.uRain.value > 0, car?.car);
    bolt?.update();
    shafts?.update(shared.uHaze.value);
    // Searchlights: off the page, or in a directed frame that asks.
    searchlights?.update(night && (directed ? !!directed.searchlights : stage.view !== "page"), shared.uHaze.value);
    koi?.update(flow);
    plazaKoi?.update();
    ncart?.update();
    megabuilding?.update();
    trauma?.update();
    post.setBrush(shared.uHero.value, trauma?.craft);
    heroes?.update();
    crew?.update();
    faraday?.update();
    crossing?.update(packsIn.includes("santo"));
    maelstrom?.update(packsIn.includes("japantown") && packsIn.includes("deck"));
    works?.update(packsIn.includes("santo"));
    doc?.update(packsIn.includes("santo") && !filming && directed?.free !== false);
    // (It stops raining under a roof when there is one.)
    const roofs = standing();
    if (roofs.length !== roofed) {
      roofed = roofs.length;
      cover?.render(city.root, roofs);
    }
    // (Not in the recording: its cameras were set before the school was.)
    academy?.update(packsIn.includes("corpo") && directed?.free !== false);
    kangTao?.update(packsIn.includes("corpo") && packsIn.includes("afterlife") && directed?.free !== false);
    // (Nor in the film, which goes up that street.)
    kabuki?.update(packsIn.includes("canyon") && !filming && directed?.free !== false);
    // (Once the court they stand in is: before that it is a hole.)
    ncpd?.update(packsIn.includes("canyon"));
    arasaka?.update(packsIn.includes("canyon"));
    smasher?.update(packsIn.includes("canyon"));
    traffic?.update(flow, env.traffic);
    city?.boards.update(dt, activeBoard());
    city?.towers.update(dt, activeTowers());
    city?.logos.update(dt, activeTowers());
    if (directed) {
      // The door's position in the stage's own terms: garage index 1, the
      // door opening over 0.16 to 0.30, the tubes struck from 0.5.
      const g = directed.garage ?? {};
      city?.garage.update(dt, g.tubes ? 0.55 : 0.16 + 0.14 * clamp(g.door ?? 0, 0, 1), 1);
    } else {
      city?.garage.update(dt, stage.position, stage.shots.findIndex((s) => s.id === "garage"));
    }
    // The wet road's mirror, only while a shot shows the road (`mirror`
    // in src/data/world.js): over a flight away it fades into the baked
    // streaks, as the adaptive pass's shed does, and once it has gone it
    // is not drawn. How far either has taken it is k.
    // (And it is the deck's own while the eye is up on the deck, going
    // out and coming back in round the change of plane: mirror.js.)
    camera.updateMatrixWorld();
    city?.visibility.prepare(camera);
    const roadVisible = city?.visibility.roadVisible ?? true;
    const deck = mirror ? deckShare(camera.position) : 0;
    const k = mirror ? 1 - (1 - Math.max(1 - roadShown(), adapt.reflectK)) * Math.abs(2 * deck - 1) : 1;
    const mirrorY = deck > 0.5 ? DECK_Y : 0;
    if (city) {
      for (const r of city.roadMaterials) {
        r.uniforms.uReflectGain.value = REFLECT_GAIN * (1 - k);
        r.uniforms.uStreakGain.value = 0.1 + k;
        r.uniforms.uMirrorY.value = mirrorY;
      }
    }
    if (mirror && city && env.wet && k < 1 && roadVisible) {
      city.setOccluders(!!directed && (directed.occluders ?? 1) > 0);
      camera.updateMatrixWorld();
      const drew = mirror.render(scene, camera, mirrorY);
      mirrored = drew;
      for (const r of city.roadMaterials) r.setReflection(drew ? mirror.texture : null, mirror.matrix, mirror.horizonV);
    } else if (city) {
      for (const r of city.roadMaterials) r.setReflection(null);
    }
    // No DOM measurements or glass blur while the film hides the page.
    // (Drawn as cel, the page's panes are flat: nothing is frosted.)
    if (cel || (stage.mode === "cinematic" && !directed && cineLast < HANDOFF)) post.glass.count = 0;
    else glass.update(width, height);
    // A frame the page's own loop did not pose has no shutter, and the next
    // one that does starts from it.
    post.setShutter(shutter.k, shutter.depth, shutter.fresh ? shutter.on : 0);
    if (!shutter.fresh) shutter.has = false;
    shutter.fresh = false;
    // The mirror's render has just brought every matrix in the scene up to
    // date, and nothing moves between it and the city's own: that one need
    // not walk the whole scene again.
    scene.matrixWorldAutoUpdate = !mirrored;
    if (car) post.setInkCar(car.toCar, car.car.visible ? 1 - car.inside : 0);
    // (In a room of its own there is nothing of the city: inside.)
    const away = indoors ? scene.children.filter((o) => o.visible && !indoors.has(o)) : [];
    for (const o of away) o.visible = false;
    try {
      post.render(reduced ? 0 : dt);
    } finally {
      scene.matrixWorldAutoUpdate = true;
      for (const o of away) o.visible = true;
    }
    if (!firstFrame) {
      firstFrame = true;
      onFirstFrame?.();
    }
    recentDrawMs = Math.max(performance.now() - began, recentDrawMs * .75);
  };

  // ---- adaptive quality -----------------------------------------------------
  // The first two seconds the page is up (after the intro, or after the door
  // when there is none) are timed. A p95 frame interval over the tier's
  // budget, with GRACE_MS for the display's own jitter, sheds one thing and
  // times again: pixels first, then the reflection, then half the rain
  // (ADAPT in quality.js). A step is kept only if it helped: without GPU
  // timing a display running at 30 Hz (Low Power Mode, a battery saver)
  // looks like an overloaded one, and there shedding changes nothing, so a
  // step that did not bring the p95 down by a sixth is given back and the
  // next one tried. The reflection fades out into the baked streaks before its
  // pass stops (and back in if it is given back), so the road does not pop;
  // the pixels change under a flick of the braindance glitch.
  const GRACE_MS = 3;
  // Dev only: `?adapt=off` keeps every tier at full quality, so a
  // measurement on a loaded machine compares like with like instead of
  // whatever the first two seconds happened to shed.
  // A still garage can pause before the sample window finishes. Its upload
  // and construction queues must never wait for an adaptive frame window.
  const armed = !reduced && !(import.meta.env.DEV && new URLSearchParams(window.location.search).get("adapt") === "off");
  const adapt = { armed, sampling: false, t: 0, samples: [], shed: [], tried: [], p95: null, fade: null, reflectK: 0, trial: null };
  const startSampling = () => {
    adapt.sampling = true;
    adapt.t = -0.1;
    adapt.samples.length = 0;
  };
  const shed = (what) => {
    adapt.shed.push(what);
    if (what === "pixels") {
      pixelScale = 0.75;
      resize();
      glitch = Math.max(glitch, 0.55);
    }
    if (what === "reflection" && mirror) adapt.fade = { t: 0, to: 1 };
    if (what === "rain") rain?.setCount(Math.round(quality.rain / 2));
  };
  const restore = (what) => {
    adapt.shed = adapt.shed.filter((w) => w !== what);
    if (what === "pixels") {
      pixelScale = 1;
      resize();
      glitch = Math.max(glitch, 0.55);
    }
    if (what === "reflection" && mirror) adapt.fade = { t: 0, to: 0 };
    if (what === "rain") rain?.setCount(quality.rain);
  };
  const nextStep = () => ADAPT.find((w) => !adapt.shed.includes(w) && !adapt.tried.includes(w) && (w !== "reflection" || mirror));
  const sample = (dt, interval) => {
    if (adapt.fade && city) {
      adapt.fade.t += dt;
      const k = Math.min(1, adapt.fade.t / 0.8);
      adapt.reflectK = adapt.fade.to ? k : Math.min(adapt.reflectK, 1 - k);
      if (k >= 1) adapt.fade = null;
    }
    if (!adapt.sampling) return;
    adapt.t += dt;
    if (adapt.t > 0 && interval > 0) adapt.samples.push(interval);
    if (adapt.t < 0.35) return;
    adapt.sampling = false;
    const sorted = adapt.samples.slice().sort((a, b) => a - b);
    adapt.p95 = sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] : null;
    if (adapt.p95 === null) return;
    const trial = adapt.trial;
    adapt.trial = null;
    if (trial) {
      if (adapt.p95 > trial.before * 0.85) {
        // It did not help: give it back, and try the next step instead
        // (a page held up by its scripts is helped by losing the mirror's
        // second pass, not by losing pixels).
        restore(trial.what);
        adapt.tried.push(trial.what);
        adapt.p95 = trial.before;
      }
      // It helped: a shed reflection's pass can go now.
      else if (trial.what === "reflection" && mirror) {
        mirror.dispose();
        mirror = null;
      }
    }
    const next = nextStep();
    if (adapt.p95 > quality.budgetMs + GRACE_MS && next) {
      adapt.trial = { what: next, before: adapt.p95 };
      shed(next);
      startSampling();
    }
  };

  /** How many of its pixels the picture has, 0 to 1. */
  const setSharpness = (k) => {
    if (k === sharpness) return;
    sharpness = k;
    resize();
  };

  /** Shed the next quality step now (what the adaptive pass would do). */
  const setQuality = (what = nextStep()) => {
    if (what && !adapt.shed.includes(what)) shed(what);
    return [...adapt.shed];
  };

  let drawnKey = "";
  const stillKey = () => {
    const p = camera.position;
    const q = camera.quaternion;
    // A manual hood, selection, late room or panel layout can change a
    // still view without moving its camera. Read the effective state so
    // the physical car and pins follow the controls before drawing rests.
    const state = visit ? garageState() : null;
    const garageKey = state ? JSON.stringify([state.availability, state.hood.s4, state.hood.s6, state.lowering, state.selection, pinLayout]) : "";
    return `${[p.x, p.y, p.z, q.x, q.y, q.z, q.w, camera.fov].map((v) => v.toFixed(4)).join(",")}|${width}x${height}|${packsIn.length}|${stage.garageCut}|${garageKey}`;
  };

  const frame = (now) => {
    raf = 0;
    if (disposed || !city) return;
    if (stage.paused || stage.mode === "cinematic") {
      last = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
    // (load: one piece of work that waits on the GPU's process, before this
    // frame's draws; see `ask`.)
    if (!adapt.sampling) nextUpload()?.run();
    const scrollDt = last ? clamp((now - last) / 1000, 0, .5) : 0;
    const dt = Math.min(scrollDt, 1 / 20);
    if (last) {
      times[timeIndex % times.length] = now - last;
      timeIndex++;
    }
    sample(dt, last ? now - last : 0);
    last = now;
    step(dt, scrollDt);
    // Reduced motion: nothing in the city moves by itself, so a frame that
    // would show what the last one showed is not drawn. A new pose, a new
    // size, a change of the garage's state or layout, or a room arriving
    // draws one.
    if (reduced) {
      const key = stillKey();
      if (key === drawnKey) return;
      drawnKey = key;
    }
    draw(dt);
    soundscape.update(dt, camera, {
      speed: motion.vel.length(),
      wet: getEnv().wet,
      inside: shelterBox?.containsPoint(camera.position) ?? false,
      voices: traffic?.voices,
    });
  };

  const resume = () => {
    if (!raf && !disposed && city) raf = requestAnimationFrame(frame);
  };
  const pause = () => {
    city?.garage.pauseMedia();
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  };

  // Before the loop rests (a cover arrives, the intro takes over), draw one
  // clean frame on the shot it was heading for, so what stays on the canvas
  // under the scrim is the shot and not a frame of a flight or a glitch.
  const settle = () => {
    if (!city || disposed) return;
    driveCar(0, true);
    aim();
    copyPose(pose, want);
    applyPose(pose, true);
    glitch = 0;
    draw(0);
  };

  // The loop is started and stopped from the stage: covers, visibility and
  // the intro's mode all land there.
  let running = null;
  const check = () => {
    // (load: not before the city's light is in: city.js bakes it on a
    // worker while the rest is built.)
    const next = !stage.paused && stage.mode !== "cinematic" && Boolean(city) && lightIn;
    if (next === running) return;
    running = next;
    soundscape.setActive(running);
    // The first time the page is really up, time it.
    if (running && adapt.armed) {
      adapt.armed = false;
      startSampling();
    }
    if (running) {
      resume();
    } else {
      if (stage.mode !== "cinematic" && !document.hidden) settle();
      pause();
    }
  };
  const unwatch = subscribeStage(check);
  const primedPacks = new Map();
  let crownsShown = false;
  let crownsFallbackTimer = null;
  const revealTowersIfReady = (force = false) => {
    if (crownsShown || disposed || !city) return;
    if (!force && !packsIn.includes("corpo")) return;
    crownsShown = true;
    if (crownsFallbackTimer !== null) {
      clearTimeout(crownsFallbackTimer);
      crownsFallbackTimer = null;
    }
    city.towers?.setVisible?.(true);
    if (city.logos?.mesh) city.logos.mesh.visible = true;
  };
  const primePackNow = (name, { priority = false } = {}) => {
    if (disposed || !city || !PACKS.includes(name) || packsIn.includes(name)) return Promise.resolve();
    if (primedPacks.has(name)) return primedPacks.get(name);
    const job = (async () => {
      try {
        const packScene = await retryStalledLoad(() => preloadPack(tier, name, priority ? "high" : "low"), () => !disposed);
        if (disposed || !city || packsIn.includes(name)) return;
        await construction.run(async () => {
          if (disposed || !city || packsIn.includes(name)) return;
          await between();
          if (disposed || !city || packsIn.includes(name)) return;
          await city.addPack(name, packScene, { beforeMerge: (part) => clearance?.add(part), between, ready: readyToDraw, deferBake: true });
          if (disposed) return;
          if (!packsIn.includes(name)) packsIn.push(name);
          standOn();
          revealTowersIfReady();
        }, priority ? { priority: true } : undefined);
      } catch (err) {
        primedPacks.delete(name);
        if (!disposed && import.meta.env.DEV) console.warn(`[world] prime ${name} failed`, err);
      }
    })();
    primedPacks.set(name, job);
    return job;
  };
  const prefetchVisibleSection = () => {
    if (disposed || stage.mode === "cinematic") return;
    if (document.documentElement.dataset.gated || document.documentElement.dataset.intro) return;
    const wanted = SECTION_PACKS[stage.section];
    if (!wanted) return;
    if (stage.section === "experience" || stage.section === "about") {
      if (city?.logos) city.logos.load("high");
      else void preloadLogos("high").catch(() => {});
    }
    if (!warmed) {
      const primary = wanted[0];
      if (primary && PACKS.includes(primary) && !packsIn.includes(primary)) {
        void preloadPack(tier, primary, "high").catch(() => {});
      }
      return;
    }
    // Queue the primary section pack onto construction before secondary packs
    // so a faster secondary download (e.g. mega) can never jump ahead of the
    // visible hero buildings (e.g. corpo) or let garage unshift ahead of them.
    const [primary, ...rest] = wanted;
    const first = primary ? primePackNow(primary, { priority: true }) : Promise.resolve();
    for (const name of rest) {
      if (PACKS.includes(name) && !packsIn.includes(name)) void preloadPack(tier, name, "low").catch(() => {});
      void first.then(() => {
        if (!disposed) return primePackNow(name);
      });
    }
  };
  let unwatchPost = () => {};

  // ---- context loss ------------------------------------------------------------
  const onContextLost = (e) => {
    e.preventDefault();
    // Release renderer listeners and resources while this context is lost.
    // Three must not reset its caches on restoration before those resources
    // are disposed: their old handles would then reach the restored context.
    dispose({ contextLost: true });
    onLost?.();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  // ---- warm-up -------------------------------------------------------------------
  // (load) Every program `root` draws with compiled for `into`, and while
  // the GPU's process builds them, what the first frame did after it: each
  // program's uniforms read as it is done (a round trip each) and every
  // picture the materials hold uploaded (the big ones decoded there and
  // then). compileAsync asked after every program still building every
  // 10 ms, a round trip each, 0.25 s of the page's time on a desktop, and
  // the first frame then took 0.3 s more. Here only the next program in the
  // order they were made is asked after. A picture still on its way (the
  // adverts' atlas is asked for as the kit is made) is waited for, up to
  // PICTURES_MS, so the first frame never shows a wall without it; and so
  // is anything `ready()` says is not.
  const PICTURES_MS = 4000;
  // The ones that keep the graphics card longest when they are first drawn
  // (the skyline two seconds, the garage's front more than one), and the ones
  // that take longest to be made (which are apart on Windows: sources.js).
  const HEAVY = ["skyline", "shop", "skyline_blocks", "skyline_towers", "concrete", "door_panel", "trim", "print", "shop_shut", "crew", "placeholder", "metal", "facade", "facade_end", "asphalt", "far_street"];
  // How many are made at a time: half the processor's cores, and the page and
  // everything else on the machine keeps the rest.
  const ROOM = Math.min(6, Math.max(2, (navigator.hardwareConcurrency || 4) >> 1));
  const materialOf = (o) => (Array.isArray(o.material) ? o.material[0] : o.material);
  /** The same, a few at a time (programs.js): what `compileFor` gives back,
   *  filling up as it goes, and `done` when it has. And each thing's first
   *  draw as soon as it can be, while the rest are made. HEAVY's go first:
   *  whoever has just come is still reading the title. */
  const compileInTurn = (roots, into) => {
    const out = { kids: scene.children.length, materials: new Set(), programs: [], done: null };
    const todo = [];
    for (const root of roots) root.traverse((o) => { if (o.material) todo.push(o); });
    const heavy = HEAVY.map((name) => todo.find((o) => o.isMesh && materialOf(o).name === name)).filter(Boolean);
    const smallest = eachKind(todo);
    const ask = (o) => {
      const before = renderer.info.programs.length;
      const prev = renderer.getRenderTarget();
      renderer.setRenderTarget(into);
      const kids = o.children;
      o.children = [];
      const uses = [];
      try {
        for (const m of renderer.compile(o, camera, scene)) {
          out.materials.add(m);
          uses.push(renderer.properties.get(m).currentProgram);
        }
      } finally {
        o.children = kids;
        renderer.setRenderTarget(prev);
      }
      const asked = renderer.info.programs.slice(before);
      out.programs.push(...asked);
      return [...asked, ...uses.filter(Boolean)];
    };
    const draw = async (list) => {
      const kinds = [...new Set(list.map(kindOf))].filter((kind) => smallest.has(kind) && !drawnOnce.has(kind));
      if (!kinds.length) return;
      if (list.some((o) => heavy.includes(o))) stage.heavy = "drawing"; // (the door waits a little for it)
      for (const kind of kinds) drawOnce(kind, smallest.get(kind), into);
      await drawn(renderer, () => disposed);
      stage.heavy = null;
    };
    out.done = makeInTurn([...heavy, ...todo], { room: ROOM, ask, draw, kin: (o) => materialOf(o).fragmentShader, stop: () => disposed });
    return out;
  };
  /** One thing's first draw, by itself, into a corner of `into` nobody sees: a
   *  program that is made still has to be set up for what it draws. The lights
   *  stay in: how many there are is part of what a program is. */
  const drawAlone = (o, into) => {
    const lights = [];
    scene.traverseVisible((l) => { if (l.isLight) lights.push(l); });
    const was = { children: scene.children, kids: o.children, visible: o.visible, culled: o.frustumCulled, clear: renderer.autoClear, target: renderer.getRenderTarget() };
    try {
      scene.children = [...lights, o];
      o.children = [];
      o.visible = true;
      o.frustumCulled = false;
      renderer.autoClear = false;
      into.scissorTest = true;
      into.scissor.set(0, 0, 2, 2);
      renderer.setRenderTarget(into);
      renderer.render(scene, camera);
    } finally {
      scene.children = was.children;
      o.children = was.kids;
      o.visible = was.visible;
      o.frustumCulled = was.culled;
      renderer.autoClear = was.clear;
      into.scissorTest = false;
      into.scissor.set(0, 0, into.width, into.height);
      renderer.setRenderTarget(was.target);
    }
  };
  /** What a thing's first draw is the first of: its materials, on a mesh made
   *  as it is. Null for what is not drawn ahead. */
  const kindOf = (o) => {
    if (!o.isMesh || o.isSkinnedMesh) return null;
    const materials = [].concat(o.material);
    // (A district's boards are dealt their adverts by their first draw.)
    if (materials.some((m) => m.name === "billboard")) return null;
    return `${materials.map((m) => m.uuid)} ${Object.keys(o.geometry.attributes)} ${o.isInstancedMesh} ${o.isBatchedMesh}`;
  };
  /** The smallest thing there is of each kind. */
  const eachKind = (list) => {
    const best = new Map();
    const size = (o) => (o.geometry.index?.count ?? o.geometry.attributes.position?.count ?? Infinity) * (o.isInstancedMesh ? Math.max(o.count, 1) : 1);
    for (const o of list) {
      const kind = kindOf(o);
      if (kind === null) continue;
      const was = best.get(kind);
      if (!was || size(o) < size(was)) best.set(kind, o);
    }
    return best;
  };
  const drawnOnce = new Set();
  const drawOnce = (kind, o, into) => {
    drawnOnce.add(kind);
    drawAlone(o, into);
  };
  /** The first draw of every kind there is that has not had one, one after
   *  another: the first frame of the city asked for all of them at once, and
   *  the picture stood still for six or seven seconds of a first visit. (More
   *  at a time for as long as they take no time: whoever has been here before
   *  has them all set up.) */
  const firstDraws = async (into) => {
    const all = [];
    scene.traverse((o) => all.push(o));
    const left = [...eachKind(all)].filter(([kind]) => !drawnOnce.has(kind));
    let few = 1;
    while (left.length && !disposed) {
      const from = performance.now();
      for (const [kind, o] of left.splice(0, few)) drawOnce(kind, o, into);
      await drawn(renderer, () => disposed);
      few = performance.now() - from < 14 ? Math.min(few * 2, 6) : 1;
    }
  };
  const compileFor = (roots, into) => {
    const before = renderer.info.programs.length;
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(into);
    const materials = new Set();
    for (const root of roots) for (const m of renderer.compile(root, camera, scene)) materials.add(m);
    renderer.setRenderTarget(prev);
    return { kids: scene.children.length, materials, programs: renderer.info.programs.slice(before) };
  };
  // (load) The glass's frost (post.js GlassEffect: a Kawase blur and a
  // copy, at a quarter of the frame) runs only while one of the page's
  // panes is on screen, so its two programs were made by the first frame
  // with a pane in it, after the door: 25 to 45 ms. Made with the city's,
  // for the targets they draw into, and waited for with them.
  const glassPrograms = () => {
    const pass = post.glass?.blurPass;
    if (!pass) return [];
    const before = renderer.info.programs.length;
    const target = renderer.getRenderTarget();
    renderer.setRenderTarget(pass.renderTargetA);
    for (const m of [pass.blurMaterial, pass.copyMaterial]) {
      pass.fullscreenMaterial = m;
      renderer.compile(pass.scene, pass.camera);
    }
    renderer.setRenderTarget(target);
    return renderer.info.programs.slice(before);
  };
  const prepare = async (into, ready = () => true) => {
    await early?.done;
    if (disposed) return undefined;
    // What was added to the scene since the early compile (the koi), or all
    // of it.
    const late = compileInTurn(early ? scene.children.slice(early.kids) : [scene], into);
    await late.done;
    if (disposed) return undefined;
    const materials = new Set([...(early?.materials ?? []), ...late.materials]);
    const programs = [...(early?.programs ?? []), ...late.programs];
    early = null;
    const pictures = new Set();
    const add = (v) => {
      if (Array.isArray(v)) v.forEach(add);
      else if (v?.isTexture && !v.isRenderTargetTexture) pictures.add(v);
    };
    for (const m of materials) {
      for (const k of Object.keys(m)) add(m[k]);
      for (const u of Object.values(m.uniforms ?? {})) add(u?.value);
    }
    let t0 = performance.now();
    let next = 0;
    return new Promise((resolve) => {
      const tick = () => {
        if (disposed) return resolve();
        const playing = isIntroPlaying();
        const budget = playing ? 3 : 8;
        const t = performance.now();
        while (next < programs.length && (programs[next].program === undefined || programs[next].isReady())) {
          if (programs[next].program !== undefined) programs[next].getUniforms();
          next++;
          if (playing && performance.now() - t > budget) break;
        }
        let uploaded = 0;
        // (Nor these: see sendPictures. Their own time starts when it can.)
        const busy = next < programs.length || !programsMade();
        if (busy) t0 = performance.now();
        for (const p of busy ? [] : pictures) {
          if (performance.now() - t > budget) break;
          if (playing && uploaded >= 1) break;
          if (!p.image || p.version === 0) continue;
          renderer.initTexture(p);
          pictures.delete(p);
          uploaded++;
        }
        const late = performance.now() - t0 > PICTURES_MS;
        if (late) pictures.clear();
        if (next < programs.length || pictures.size || !(late || ready())) {
          if (playing && !document.hidden) requestAnimationFrame(tick);
          else setTimeout(tick, uploaded ? 0 : 8);
        } else {
          resolve();
        }
      };
      tick();
    });
  };

  // (load) Whether the people's light is in: until its first bake is done
  // their shader's map of it (uSigns) is a single texel.
  const crowdLit = () => {
    let lit = true;
    crowd?.mesh.traverse((o) => {
      const map = o.material?.uniforms?.uSigns?.value;
      if (map && !(map.image?.width > 1)) lit = false;
    });
    return lit;
  };

  // A picture that comes in once the warm-up is over goes to the GPU with the
  // first frame that shows it: the plaza's eight boards and the logos all went
  // with the film's first frame of the city, on the drop, and that frame took
  // 80 to 100 ms. Behind the title, and under the film's own opening, they are
  // sent as they come in, one at a time.
  let sending = null;
  /** Whether every program asked for so far has been made. (Asking is free.) */
  const programsMade = () => renderer.info.programs.every((p) => p.program === undefined || p.isReady());
  const sendPictures = () => {
    const until = performance.now() + 60000;
    let found = [];
    const look = () => {
      const all = new Set();
      const add = (v) => {
        if (Array.isArray(v)) v.forEach(add);
        else if (v?.isTexture && !v.isRenderTargetTexture && v.image && v.version > 0 && renderer.properties.get(v).__version !== v.version) all.add(v);
      };
      scene.traverse((o) => {
        for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) for (const u of Object.values(m.uniforms ?? {})) add(u?.value);
      });
      return [...all];
    };
    const next = () => {
      sending = null;
      if (disposed || postIntroStarted || performance.now() > until) return;
      // Not while the graphics card has programs to make: what is sent then
      // waits for all of them, and the page with it (five to seven seconds of
      // a first visit).
      if (!programsMade()) {
        sending = setTimeout(next, 150);
        return;
      }
      if (!found.length) found = look();
      const picture = found.pop();
      if (picture) renderer.initTexture(picture);
      sending = setTimeout(next, picture ? 90 : 700);
    };
    clearTimeout(sending);
    sending = setTimeout(next, 90);
  };

  // Post-intro background downloads (garage room, S6, Corpo logos, and the 9
  // distant district GLBs) stay off the network while the title screen or
  // intro owns the pipe, then stream smoothly once the portfolio is live.
  let warmed = false;
  let postIntroStarted = false;
  // The film's own city shots, from its twenty-fourth second, want the
  // districts in; its first seconds want nothing else going on. So they are let
  // in behind it a little way into it.
  let behindFilm = false;
  let behindTimer = null;
  const IN_BEHIND = 2900; // ms after it begins
  let looking = false;
  const schedulePostIntro = () => {
    if (looking || disposed || !warmed || postIntroStarted) return;
    looking = true;
    // (Not here and now: the title takes its mark off the page a moment before
    // the film puts its own on, and for that moment nothing holds them back.
    // Everything came in on the click.)
    queueMicrotask(() => {
      looking = false;
      startPostIntro();
    });
  };
  const startPostIntro = () => {
    if (disposed || !warmed || postIntroStarted) return;
    const { gated, intro } = document.documentElement.dataset;
    const held = !behindFilm;
    if (!cityMayStream({ mode: behindFilm ? "stage" : stage.mode, alwaysDirected, filming: held && filming, gated: Boolean(gated), intro: held && Boolean(intro) })) return;
    postIntroStarted = true;
    void startDeferredCrowd();
    void streetScreens?.show(readyToDraw);
    city?.logos?.load?.(stage.section === "experience" || stage.section === "about" ? "high" : "low");
    prefetchVisibleSection();
    if (!crownsShown && crownsFallbackTimer === null) {
      crownsFallbackTimer = setTimeout(() => revealTowersIfReady(true), 6000);
    }
    // The hero has its first frames.
    void idle().then(async () => {
      if (disposed) return;
      if (hasGaragePack(tier) && !alwaysDirected) {
        if (!garageLoads) void prepareGarage().catch(() => false);
        // Give the room and S6 first use of a slow connection. A stalled
        // request can delay distant downloads by at most four seconds.
        let timer;
        await Promise.race([
          Promise.allSettled(garageLoads ?? []),
          new Promise((resolve) => { timer = setTimeout(resolve, 4000); }),
        ]).finally(() => clearTimeout(timer));
      }
      if (!disposed) void streamPacks();
    });
  };

  // Build the city, compile every material before anyone is looking, and
  // draw warm-up frames paced across animation frames so neither the title
  // nor a running 2D intro ever stutters.
  const warm = async ({ intro = false } = {}) => {
    await building;
    if (disposed) return;
    // Re-check whether the door or intro is still active now that building has
    // finished: if the visitor skipped while building was in flight, treat this
    // as a live portfolio landing rather than an intro warm-up.
    const stillIntro = intro && (isIntroPlaying() || Boolean(document.documentElement.dataset.gated));
    // If the visitor skipped or deep-linked straight to a scrolled section
    // (such as #experience or #projects), commit that section's primary
    // district pack before the first revealed frame so its skyscrapers and
    // landmarks are already standing on frame 1 instead of popping in later.
    if (!stillIntro && !isIntroPlaying() && !document.documentElement.dataset.gated) {
      const primary = SECTION_PACKS[stage.section]?.[0];
      if (primary && PACKS.includes(primary) && !packsIn.includes(primary)) {
        if (stage.section === "experience" || stage.section === "about") city?.logos?.load?.("high");
        let timer;
        const packScene = await Promise.race([
          preloadPack(tier, primary, "high").catch(() => null),
          new Promise((resolve) => { timer = setTimeout(() => resolve(null), 600); }),
        ]).finally(() => clearTimeout(timer));
        if (disposed) return;
        if (packScene && !packsIn.includes(primary)) {
          await city.addPack(primary, packScene, { beforeMerge: (part) => clearance?.add(part), deferBake: true });
          if (disposed) return;
          packsIn.push(primary);
          standOn();
          revealTowersIfReady();
          cover?.render(city.root, standing());
          early = null;
        }
      }
    }
    if (!stillIntro && stage.position > 0.01) {
      aim(0);
      copyPose(pose, want);
      applyPose(pose, false);
      posed = false;
    } else {
      shots.poseOf("hero", 0, aspect, want);
      copyPose(pose, want);
      applyPose(pose, false);
      posed = true;
    }
    // Establish the hero camera for sorting and culling the crowd.
    crowd?.update(camera);
    // Wait for compiled shaders and core textures without blocking on the 8
    // plaza billboard posters (those decode off-thread right after warm).
    await prepare(post.composer.inputBuffer, () => {
      if (!isIntroPlaying()) crowd?.lightNow?.();
      return crowdLit();
    });
    await firstDraws(post.composer.inputBuffer);
    if (disposed) return;
    // Spread warm-up draws across separate frames so they never stall a
    // running 2D intro or title animation.
    const culled = [];
    scene.traverse((o) => {
      if (o.frustumCulled) {
        culled.push(o);
        o.frustumCulled = false;
      }
    });
    try {
      if (stillIntro) {
        await maybeYield();
        if (disposed) return;
        introCamera(CITY_IN, aspect, want);
        applyPose(want, false);
        draw(0);
        copyPose(want, pose);
        applyPose(pose, false);
        await yieldFrame();
        if (disposed) return;
        draw(0);
      } else {
        draw(0);
        await yieldFrame();
        if (disposed) return;
        draw(0);
      }
    } finally {
      for (const o of culled) o.frustumCulled = true;
    }
    if (disposed) return;
    // (A drive: the screens and the districts begin the moment this is over,
    // and would each stand behind that draw with the page held. The film has
    // its title to wait behind, and its own way of doing it.)
    if (alwaysDirected) await gpuIdle(renderer.getContext(), { stop: () => disposed });
    if (disposed) return;
    warmed = true;
    // Warm plaza billboards off-thread in the background without blocking ready.
    city.boards.warm(activeBoard());
    if (isIntroPlaying() || document.documentElement.dataset.gated) sendPictures();
    running = null;
    check();
    // If crowd was deferred during an intro boot, build it gently in the
    // background now so it is populated and lit well before HANDOFF (33.4s).
    if (deferredCrowd && !crowd && city) {
      crowdTimer = setTimeout(() => { void startDeferredCrowd(); }, isIntroPlaying() ? 600 : 0);
    }
    // While the door is up (WebGL idle) or well into a full intro (after
    // worldReady), pre-download mega/corpo/plaza at low priority; if still on
    // the door, build them quietly too so Experience towers are already in.
    if (isIntroPlaying() || document.documentElement.dataset.gated) {
      const delay = isIntroPlaying() ? 4500 : 250;
      packPrefetchTimer = setTimeout(() => {
        packPrefetchTimer = null;
        if (disposed) return;
        for (const name of ["corpo", "mega", "plaza"]) {
          if (!PACKS.includes(name)) continue;
          if (!filming && document.documentElement.dataset.gated) {
            void primePackNow(name);
          } else {
            void preloadPack(tier, name).catch(() => {});
          }
        }
      }, delay);
    }
    buildSearchlights().catch((err) => {
      if (!disposed && import.meta.env.DEV) console.warn("[world] no searchlights", err);
    });
    schedulePostIntro();
    prefetchVisibleSection();
  };

  // (load) Work that waits on the GPU's process: a question it must answer
  // before the page goes on (a program's uniforms, once it is built), or a
  // buffer or picture big enough to wait for room on the way. One piece is
  // run at the start of a frame, before that frame's draws, while the GPU's
  // process has the last frame behind it; in a moment between frames it
  // first waited for the GPU's process to take the whole of the frame just
  // drawn, 5 to 12 ms on a desktop. A page drawing nothing runs it after a
  // quarter of a second; none runs while the adaptive pass is timing.
  const asks = [];
  // Only the portfolio film needs the renderer exclusively. Keep the
  // garage and district downloads going, but let their GPU and build
  // jobs resume on the first free frame. Braindance has its own camera
  // and still needs the garage built while its director is active.
  let filming = false;
  const releaseFilm = () => {
    filming = false;
    if (waiting.length && !slotArmed) arm();
  };
  // The loading room gets the next upload when approaching or inside it; if
  // the visitor jumped straight to Work or Experience, let their towers build.
  const garageWanted = () => !stage.section || stage.section === "garage" || stage.section === "stack" || stage.section === "contact";
  const nextUpload = () => {
    const first = garageAvailable === "loading" && garageWanted() ? asks.findIndex((entry) => entry.garage) : -1;
    return asks.splice(first < 0 ? 0 : first, 1)[0];
  };
  const idleUploads = createGarageUploadPump({
    batch: 4, budgetMs: 5,
    run: () => nextUpload()?.run(), pending: () => asks.length > 0,
    canRun: () => (garageAvailable === "loading" || asks.length > 0) && !raf && !adapt.sampling && stage.mode !== "cinematic" && !disposed,
  });
  const cancelledBuild = () => new DOMException("The world was disposed.", "AbortError");
  const queueUpload = (job, garage = false) => new Promise((resolve, reject) => {
    if (disposed) { reject(cancelledBuild()); return; }
    const entry = {
      garage,
      run() {
        if (entry.done) return;
        entry.done = true;
        clearTimeout(late);
        if (disposed) { reject(cancelledBuild()); return; }
        try {
          resolve(job());
        } catch (err) {
          reject(err);
        }
      },
      done: false,
    };
    let late = 0;
    const overdue = () => {
      if (filming || adapt.sampling || (!garage && garageAvailable === "loading" && asks.some((entry) => entry.garage))) {
        late = setTimeout(overdue, 250);
        return;
      }
      const i = asks.indexOf(entry);
      if (i >= 0) asks.splice(i, 1);
      entry.run();
    };
    late = setTimeout(overdue, 250);
    asks.push(entry);
    idleUploads.wake();
  });

  const garageAsk = (job) => queueUpload(job, true);

  // (load) Work spread over the page's frames: each frame gives up to
  // workAllowance() of it, run just after that frame is drawn. Leave room
  // for the recent draw and two milliseconds for other page work, with an
  // eight millisecond ceiling (six on phone). `between()` resolves at once
  // while that share lasts, else after the next frame; no drawing (the tab
  // hidden, a cover up) has no frames to follow, and waits a sixth of a
  // second instead.
  // (While the adaptive pass is timing the page's frames, none of it: what
  // it times is the city's own frame, and a frame with a share of work in
  // it misses a fast display's refresh where the city's alone does not, so
  // the pass shed pixels a visitor's machine had to spare.)
  const workAllowance = () => Math.max(tier === "phone" ? 2 : 5, Math.min(tier === "phone" ? 7 : 11, 16.7 - recentDrawMs - 2));
  let workFrom = -Infinity;
  // Share the per-frame budget between districts, prioritising a
  // workshop the visitor is currently waiting for.
  const waiting = [];
  let slotArmed = false;
  const arm = () => {
    slotArmed = true;
    let next = 0;
    let late = 0;
    const go = () => {
      cancelAnimationFrame(next);
      clearTimeout(late);
      if (disposed) {
        slotArmed = false;
        waiting.splice(0).forEach((w) => w.resolve());
        return;
      }
      if (filming) {
        slotArmed = false;
        return;
      }
      const garageFirst = garageAvailable === "loading" && garageWanted() ? waiting.findIndex((w) => w.garage) : -1;
      const i = adapt.sampling ? -1 : garageFirst >= 0 ? garageFirst : 0;
      if (i < 0) {
        next = requestAnimationFrame(go);
        late = setTimeout(go, 160);
        return;
      }
      const [w] = waiting.splice(i, 1);
      setTimeout(() => {
        slotArmed = false;
        workFrom = performance.now();
        w.resolve();
        if (waiting.length && !slotArmed) arm();
      }, 0);
    };
    next = requestAnimationFrame(go);
    late = setTimeout(go, 160);
  };
  const slot = (garage = false) => {
    if (!filming && !adapt.sampling && performance.now() - workFrom < workAllowance()) return Promise.resolve();
    return new Promise((resolve) => {
      waiting.push({ resolve, garage });
      if (!slotArmed && !filming) arm();
    });
  };
  const between = async () => { if (disposed) throw cancelledBuild(); await slot(); if (disposed) throw cancelledBuild(); };
  // (Its room in, the workshop's cars and their probe can wait while a player
  // is driving far from it: their first draws hold a frame up a tenth of a second.)
  const garageBetween = async () => {
    while (!disposed && roomCommitted && workshopWaits()) await new Promise((resolve) => setTimeout(resolve, 250));
    if (disposed) throw cancelledBuild(); await slot(true); if (disposed) throw cancelledBuild();
  };

  // (load) A program costs its first user 2 to 55 ms: its uniforms are read
  // then, a round trip each. The workshop's probe and its warm frame each met
  // ten at once behind the picture, frames of 100 to 150 ms. Used here
  // instead, one at a time, in the workshop's share of the page's frames.
  const warmPrograms = async () => {
    for (const program of [...renderer.info.programs]) {
      while (!program.isReady()) await garageBetween();
      await garageBetween();
      program.getUniforms();
      program.getAttributes();
    }
  };
  // What the probe draws has no lights on it, so it needs programs of its
  // own: for what its six faces will see (garage-lighting.js), each made and
  // used before the next, so the page's own frames never queue behind them.
  // (The drawn city needs none of it. Its cars are flat paint, which shows
  // where a reflection falls and not what is in it, so theirs is of a plain
  // room the same size and colours (garage-lighting.js, workshopScene): some
  // forty-five programs fewer, which held up the frames of whoever drove up.)
  const probeSource = () => (cel ? null : city.root);
  const prepareProbe = async () => {
    if (cel) return;
    const view = new THREE.PerspectiveCamera(90, 1, 0.1, 60);
    const frustum = new THREE.Frustum();
    const seen = new Map();
    view.position.set(463, 1.2, -218.5);
    for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      view.up.set(0, y ? 0 : 1, y ? 1 : 0);
      view.lookAt(463 + x, 1.2 + y, -218.5 + z);
      view.updateMatrixWorld();
      city.visibility.prepare(view);
      city.props.update(view);
      frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse));
      city.root.traverseVisible((o) => {
        if (!o.isMesh || !o.layers.test(view.layers) || (o.frustumCulled && !frustum.intersectsObject(o))) return;
        const key = [].concat(o.material).map((m) => m.uuid).join() + Boolean(o.isInstancedMesh) + Boolean(o.isBatchedMesh);
        if (!seen.has(key)) seen.set(key, o);
      });
    }
    const bare = new THREE.Scene();
    for (const o of seen.values()) {
      await garageBetween();
      const target = renderer.getRenderTarget();
      renderer.setRenderTarget(post.composer.inputBuffer);
      renderer.compile(new Listed([{ object: o, geometry: o.geometry }]), camera, bare);
      renderer.setRenderTarget(target);
      await warmPrograms();
    }
  };

  // ---- the districts behind the core ------------------------------------------
  // Once the hero can be drawn, the rest of the city: each pack fetched in
  // turn (never alongside the core, which would slow the city going live),
  // then built in when the page is idle, so its work never lands on a
  // scroll. A flight into a district before its pack is in sees the city's
  // far blocks there, as it did before the rebuild.
  const idle = () => new Promise((resolve) => (window.requestIdleCallback ? window.requestIdleCallback(resolve, { timeout: 100 }) : setTimeout(resolve, 16)));
  const packsIn = [];
  const construction = createGarageBuildQueue();
  const streamPacks = async () => {
    // Three background requests leave connections for the door, inspection
    // worker and marker module, even on a six-connection HTTP/1.1 preview.
    // Downloads remain independent of room readiness and commit in order.
    const order = alwaysDirected ? DRIVE_PACKS : PACKS;
    let nextPack = 0;
    const pending = order.map(() => {
      let resolve;
      const ready = new Promise((done) => { resolve = done; });
      return { ready, resolve };
    });
    const download = async () => {
      while (!disposed && nextPack < order.length) {
        const i = nextPack++;
        try { pending[i].resolve({ s: await retryStalledLoad(() => preloadPack(tier, order[i]), () => !disposed) }); }
        catch (err) { pending[i].resolve({ err }); }
      }
    };
    void Promise.all(Array.from({ length: 3 }, download));
    const loads = pending.map((entry) => entry.ready);
    for (const [i, name] of order.entries()) {
      try {
        if (packsIn.includes(name)) continue;
        if (primedPacks.has(name)) {
          await primedPacks.get(name);
          if (disposed) return;
          if (packsIn.includes(name)) continue;
        }
        const { s: packScene, err } = await loads[i];
        if (err) throw err;
        if (disposed) return;
        await construction.run(async () => {
        if (packsIn.includes(name)) return;
        await between();
        if (disposed || !city) return;
        // (load: built a few milliseconds at a time between the page's frames,
        // and put in the city in one go, once what it draws is ready to be
        // drawn; city.js, addPack, and readyToDraw below. Lightmap re-blur and
        // rain cover run once the batch finishes so skyscrapers commit fast.)
        await city.addPack(name, packScene, { beforeMerge: (part) => clearance?.add(part), between, ready: readyToDraw, deferBake: true });
        if (disposed) return;
        if (name === "plaza") {
          await between();
          if (disposed) return;
          cover?.render(city.root, standing());
        }
        if (!packsIn.includes(name)) packsIn.push(name);
        standOn();
        revealTowersIfReady();
        });
        if (disposed) return;
      } catch (err) {
        if (disposed) return;
        if (import.meta.env.DEV) console.warn(`[world] the ${name} districts did not load`, err);
      }
    }
    revealTowersIfReady(true);
    void streetScreens?.show(readyToDraw, true);
    // A drive has every street before it has the workshop, which is seven
    // hundred metres off by road. (Reading one of its files holds the page 24 ms
    // and cannot be cut up; while a district was built in the same frame,
    // that was a frame of 40 to 60 with the car moving.)
    if (!disposed && alwaysDirected && hasGaragePack(tier) && !garageLoads) void prepareGarage().catch(() => false);
    if (!disposed && city) {
      await construction.run(async () => {
        await between();
        if (disposed || !city) return;
        await city.flushBake(between);
        if (disposed || !city) return;
        await between();
        if (disposed || !city) return;
        cover?.render(city.root, standing());
      });
    }
    if (disposed) return;
    streamed = true;
    standOn();
    // The room can open before distant districts finish. Refresh its probe
    // against the completed world before releasing the shared bake buffers.
    if (garageAvailable === "ready") garageCars?.captureProbe?.(probeSource());
    // The room and districts use the same bake. Keep it until both are in.
    if (!hasGaragePack(tier) || garageAvailable === "ready") releaseStreaming();
  };
  const releaseStreaming = () => {
    city?.releaseBake();
    warmKit?.dispose();
    warmKit = null;
  };

  // ---- the garage's room ------------------------------------------------------
  // Not streamed with the districts: the garage asks for it (the adapter's
  // prepare, from the section once the hero is up and sooner as the reader
  // heads for it). Fetched at once when asked; built, like a district, in
  // slices between frames on the same serialized construction queue as the
  // districts. It gets the next turn and leaves the remaining districts to
  // resume afterwards. A failure lets a later ask try again.
  let streamed = false;
  let garageRoom = null;
  let garageLoads = null;
  let roomCommitted = false;
  let boardTexture = null;
  let placementPromise = null;
  let garageAvailable = "idle";
  let garageReason = null;
  const garageSubscribers = new Set();
  const pinElements = new Map();
  let markers = null;
  let lastGarageSignature = null;
  let manual = { selection: null, hood: { s4: null, s6: null }, lowering: null };
  const hoodMotion = { s4: null, s6: null };
  const commandHood = (id, value) => {
    const from = garageCars?.hood[id] ?? garageState().hood[id];
    manual.hood[id] = value == null ? null : clamp(Number(value), 0, 1);
    hoodMotion[id] = value == null || reduced ? null : { from, value: from, to: manual.hood[id], time: 0 };
  };
  const clearHoodMotion = () => { hoodMotion.s4 = null; hoodMotion.s6 = null; };
  const directedGarageState = (state = {}) => {
    const tour = state.p != null ? visit.stateAt(state.p, reduced) : { hood: { s4: 0, s6: 0 }, lowering: 0 };
    return { hood: state.hood ?? tour.hood, lowering: state.lowering ?? tour.lowering, driving: Boolean(state.free) };
  };
  const applyDirectedGarageState = (state = {}, { seek = false } = {}) => {
    if (!garageCars?.applyState || garageAvailable !== "ready") return false;
    garageCars.applyState(directedGarageState(state), { seek });
    return true;
  };
  const requestInspection = (destination, { cut = reduced } = {}) => {
    if (!visit) return false;
    inspectionCursor ??= visit.navigator(inside.p, aspect);
    inspectionAspect = aspect;
    if (!inspectionCursor.request(destination, { cut })) return false;
    inspectionTarget = destination;
    return true;
  };
  const selectGaragePart = (selection, options) => {
    if (selection && !findMod(selection.carId, selection.modId)) return false;
    manual.selection = selection ? { carId: selection.carId, modId: selection.modId } : null;
    garageCars?.select(manual.selection);
    if (selection) {
      const mod = findMod(selection.carId, selection.modId);
      const missingModel = selection.carId === "s6" && carModels.s6.unavailable;
      const key = missingModel ? mod.pose === "bay" ? "s6_bay" : "s6" : mod.pose === "bay" ? `${selection.carId}_bay` : mod.pose === "front" ? selection.carId : `${selection.carId}_${mod.pose}`;
      if (!missingModel && mod.pose === "bay" && !options?.preserveState) commandHood(selection.carId, 1);
      if (!missingModel && mod.pose === "stance" && !options?.preserveState) manual.lowering = 0;
      const leavingCabin = inspectionCursor?.snapshot().node?.endsWith("_cabin");
      inspectionLabel = mod.pose === "cabin" ? `${mod.name ?? mod.title ?? mod.id} selected. ${selection.carId.toUpperCase()} cabin view. Camera cut.` : `${mod.name ?? mod.title ?? mod.id} selected. ${selection.carId.toUpperCase()} ${mod.pose} view.`;
      if (missingModel) inspectionLabel = `${mod.name ?? mod.title ?? mod.id} selected. The S6 model is unavailable. The part details remain available.`;
      if (leavingCabin && mod.pose !== "cabin") inspectionLabel += " Exterior camera cut.";
      if (!requestInspection(key, options)) inspectionLabel = `${mod.name ?? mod.title ?? mod.id} selected. ${selection.carId.toUpperCase()} ${mod.pose} view is unavailable. The part details remain available.`;
    } else {
      inspectionTarget = null;
      inspectionLabel = "Tour resumed.";
    }
    publishGarage();
    return true;
  };
  const applyGarageState = (dt) => {
    if (!garageCars) return;
    const tape = directed?.garage;
    if (!tape) for (const id of ["s4", "s6"]) {
      const motion = hoodMotion[id];
      if (!motion) continue;
      motion.time = Math.min(.9, motion.time + Math.max(0, dt));
      motion.value = motion.from + (motion.to - motion.from) * easeInOut(motion.time / .9);
      if (motion.time === .9) hoodMotion[id] = null;
    }
    const state = tape ? { ...garageState(), ...directedGarageState({ ...tape, free: directed.free ?? tape.free }) } : garageState();
    // Keep S6 physically parked while either camera or S4 is outdoors.
    if (garageAvailable === "ready") garageCars.attach();
    if (tape) applyDirectedGarageState({ ...tape, free: directed.free ?? tape.free });
    else {
      garageCars.setDriving(false);
      garageCars.setHood("s4", state.hood.s4);
      garageCars.setHood("s6", state.hood.s6);
      garageCars.setLowering(state.lowering);
    }
    // B4 evaluates the S4's actual X/Z doorway position, including roam.
    garageCars.setInside(null);
    garageCars.update(tape ? 0 : dt);
    const endpoint = (v) => v <= 0 ? 0 : v >= 1 ? 1 : "moving";
    const signature = `${state.station}|${state.activeCar}|${endpoint(state.hood.s4)}|${endpoint(state.hood.s6)}|${endpoint(state.lowering)}`;
    if (signature !== lastGarageSignature) { lastGarageSignature = signature; publishGarage(); }
    if (!visiting() || directed || garageAvailable !== "ready") { markers?.hideAll(pinElements); return; }
    const view = { width, height, left: aspect < 1 ? 12 : 32, right: width - (aspect < 1 ? 12 : 32), top: aspect < 1 ? 104 : 96, bottom: Math.min(height, aspect < 1 ? 540 : height - 216) };
    for (const name of ["nav", "actions", "side", "util"]) {
      const rect = pinLayout?.[name];
      if (rect?.y > height / 2) view.bottom = Math.min(view.bottom, rect.y - 24);
    }
    const focused = [...pinElements].find(([, el]) => el === document.activeElement || el.contains(document.activeElement))?.[0];
    const hidden = markers?.project(view, pinElements, { selected: manual.selection ? `${manual.selection.carId}:${manual.selection.modId}` : null, focused, cap: tier === "phone" || aspect < 1 ? 4 : Infinity });
    for (const key of hidden ?? []) garageSubscribers.forEach((fn) => fn({ type: "pin-hidden", key }));
  };
  const publishGarage = () => garageSubscribers.forEach((fn) => fn(garageState()));
  // Readiness runs while the real S4 may still be on the street. Queries
  // and the offscreen frame must use its parked bay pose without changing
  // the road controller's distance, speed or mode, or leaking a visible move.
  // This callback is synchronous; the transform is restored before any yield.
  const withParkedS4 = (fn) => {
    const root = car.car;
    const saved = { position: root.position.clone(), quaternion: root.quaternion.clone(), scale: root.scale.clone(), visible: root.visible };
    const bay = city.anchors.get("anchor_garage_bay");
    try {
      root.position.copy(bay.position);
      root.quaternion.copy(bay.quaternion);
      root.scale.set(1, 1, 1);
      root.visible = true;
      root.updateWorldMatrix(true, true);
      return fn();
    } finally {
      root.position.copy(saved.position); root.quaternion.copy(saved.quaternion); root.scale.copy(saved.scale); root.visible = saved.visible;
      root.updateWorldMatrix(true, true);
    }
  };
  const prepareGarage = () => {
    if (disposed) return Promise.resolve(false);
    if (!hasGaragePack(tier) || !carRuntime) return Promise.resolve(false);
    if (!garageRoom) {
      garageAvailable = "loading";
      garageReason = null;
      idleUploads.wake();
      publishGarage();
      // Optional exports are absent until B2's delivery lands. Missing
      // placements are a failure, never a furnished-room readiness signal.
      const url = Reflect.get(worldAssets, "worldPackPropsUrl")?.[tier]?.garage;
      const fetching = preloadPack(tier, GARAGE_PACK);
      const placementLoad = url ? (placementPromise ??= fetchUnpacked(url).catch((error) => {
        placementPromise = null;
        throw error;
      })) : Promise.reject(new Error("The workshop placements are unavailable."));
      const boardsUrl = GARAGE_PHOTOS_ENABLED ? Reflect.get(worldAssets, "worldGarageBoardsUrl")?.[tier] : null;
      const atlasLoad = boardsUrl && !boardTexture ? new THREE.TextureLoader().loadAsync(boardsUrl).then((texture) => (boardTexture = texture)) : Promise.resolve(boardTexture);
      // Request the cached S6 alongside the room, before either is built.
      // Observe failure now and propagate it when car preparation needs it.
      // On a drive they come one after another, a frame or more apart, so no
      // two of them are read in one frame.
      const inTurn = (before, next) => (alwaysDirected ? before.then(() => {}, () => {}).then(between).then(next) : next());
      const s6Load = carModels.s6.unavailable ? Promise.resolve() : inTurn(fetching, () => preloadCar("s6"));
      const runtimeLoad = inTurn(s6Load, carRuntime);
      const registryLoad = inTurn(runtimeLoad, garageData);
      for (const load of [runtimeLoad, registryLoad]) void load.catch(() => {});
      garageLoads = [fetching, s6Load];
      void s6Load.catch(() => {});
      garageRoom = (async () => {
        // Network and module waits do not own the mutable bake buffers.
        // Once ready, the workshop precedes queued distant district builds.
        const [packScene, placements, atlas, runtime, registry] = await Promise.all([fetching, placementLoad, atlasLoad, runtimeLoad, registryLoad, s6Load]);
        if (disposed || !city) return false;
        findMod = registry.findMod;
        const fixtures = await construction.run(async () => {
          await idle();
          await garageBetween();
          if (disposed) return {};
          if (atlas) city.garageMaterials.setBoards(boardTexture = atlas);
          packScene.updateMatrixWorld(true);
          packScene.traverse((node) => {
            if (!/^(anchor_|cam_)/.test(node.name)) return;
            const position = new THREE.Vector3();
            const quaternion = new THREE.Quaternion();
            node.matrixWorld.decompose(position, quaternion, new THREE.Vector3());
            city.anchors.set(node.name, { position, quaternion, extras: node.userData });
          });
          visit = createGarageVisit(city.anchors);
          inspectionCursor = null;
          if (visit.placeholders.length) throw new Error("The workshop camera setup is incomplete.");
          city.garageMaterials.setRects(garageLights(city.anchors));
          city.kit.wet.garage?.set(garageLights(city.anchors));
          const fixtures = [...city.anchors].filter(([name]) => name.startsWith("anchor_garage_light_")).map(([name, anchor]) => ({ name, ...anchor, ...anchor.extras }));
          if (!roomCommitted) {
            await city.addPack(GARAGE_PACK, packScene, { placements, beforeMerge: (part) => clearance?.add(part), between: garageBetween, ready: (drawn) => readyToDraw(drawn, true),
              validate: () => {
                const missing = city.garageMaterials.missing;
                if (missing.length) throw new Error(`The workshop is missing ${missing.join(", ")}`);
              },
            });
            roomCommitted = true;
            packsIn.push(GARAGE_PACK);
          }
          return fixtures;
        }, { priority: true });
        if (disposed) return false;
        await garageBetween();
        if (disposed) return false;
        // The completed room is still behind text. Cars and their static
        // lighting probe can now prepare against its actual surfaces.
        if (!garageCars) garageCars = createGaragePresentation(runtime.default ?? runtime.createGarageCars, { scene, renderer, shared, tier, reduced, anchors: city.anchors, fixtures, road: car, camera, into: post.composer.inputBuffer, between: garageBetween }, { s6Available: !carModels.s6.unavailable });
        await garageCars.ready;
        if (!garagePaintBatch) {
          let inspection = garageCars.anchors().find((anchor) => anchor.carId === "s4")?.owner;
          while (inspection && inspection.parent !== car.car) inspection = inspection.parent;
          if (inspection) garagePaintBatch = createGaragePaintBatch(inspection);
          if (garagePaintBatch && renderer.compileAsync) {
            const was = renderer.getRenderTarget();
            renderer.setRenderTarget(post.composer.inputBuffer);
            const compiled = renderer.compileAsync(garagePaintBatch.mesh, camera, scene);
            renderer.setRenderTarget(was);
            await compiled;
          }
        }
        if (disposed) return false;
        if (["s4", "s6"].some((id) => garageCars.stats?.[id]?.placeholder && !garageCars.stats[id].visitorOmitted)) throw new Error("A development car cannot be presented as a finished model.");
        await prepareProbe();
        const probeStreamed = streamed;
        if (diagnostics) await diagnostics.during("garage-probe", () => garageCars.captureProbe?.(probeSource()));
        else await garageCars.captureProbe?.(probeSource());
        if (disposed) return false;
        if (!city.garageSolids.length) throw new Error("The workshop camera solids are unavailable.");
        // Validate the sampled camera after the actual car state has been
        // applied. All geometry remains hidden behind the text until this
        // finishes; construction yields through the same frame scheduler.
        const parkedStates = new Map();
        for (const a of [16 / 10, 390 / 844]) for (let i = 0; i <= 1000; i++) {
          const p = i / 1000;
          const state = visit.stateAt(p, reduced);
          // Both aspect sweeps use the same exact physical states. Holds
          // need one bounds walk; every distinct hood/drop fraction still
          // gets its own real geometry query, without rounding the state.
          const key = JSON.stringify([state.hood.s4, state.hood.s6, state.lowering]);
          let parked = parkedStates.get(key);
          if (!parked) {
            garageCars.applyState(state);
            parked = withParkedS4(() => garageCars.bounds());
            parkedStates.set(key, parked);
          }
          const candidate = visit.at(p, a, undefined, reduced);
          const collision = createGarageCollision({ solids: () => city.garageSolids, cars: () => parked });
          if (collision.clearance(candidate.position) < .45 || collision.nearPlane(candidate, a, camera.near) < .15) throw new Error(`Workshop camera clearance failed at ${p.toFixed(3)}.`);
          if (i % 20 === 0) { await garageBetween(); if (disposed) return false; }
        }
        // Inspection changes may take any graph branch with either hood
        // open. Validate complete oriented poses against the conservative
        // union once, including the doorway and the rear inspection spur.
        garageCars.applyState({ hood: { s4: 0, s6: 0 }, lowering: 1 });
        const carBoxes = withParkedS4(() => garageCars.bounds());
        garageCars.applyState({ hood: { s4: 1, s6: 1 }, lowering: 0 });
        for (const row of withParkedS4(() => garageCars.bounds())) carBoxes.find((b) => b.carId === row.carId).box.union(row.box);
        const graphCollision = createGarageCollision({ solids: () => city.garageSolids, cars: () => carBoxes });
        for (const a of [1440 / 900, 390 / 844]) {
          for (const edge of visit.segments(a)) {
            const count = Math.ceil(edge.length / .01);
            for (let i = 0; i <= count; i++) {
              const candidate = visit.sample(edge.id, edge.from, edge.into, i / count, a, makePose());
              if (graphCollision.clearance(candidate.position) < .45 || graphCollision.nearPlane(candidate, a, camera.near) < .15) throw new Error(`Workshop inspection clearance failed on ${edge.id} at ${i}/${count}.`);
              if (i % 100 === 0) { await garageBetween(); if (disposed) return false; }
            }
          }
          for (const id of ["s4", "s6"]) {
            const candidate = visit.pose(`${id}_cabin`, a);
            if (!candidate) throw new Error(`The ${id.toUpperCase()} cabin camera is unavailable.`);
            // Cabin cuts are intentionally inside their own coarse car box.
            // Room fixtures and the other car still constrain the whole pose.
            const cabinCollision = createGarageCollision({ solids: () => city.garageSolids, cars: () => carBoxes.filter((b) => b.carId !== id) });
            if (cabinCollision.clearance(candidate.position) < .45 || cabinCollision.nearPlane(candidate, a, camera.near) < .15) throw new Error(`Workshop cabin clearance failed for ${id}.`);
          }
        }
        // The room as its first frame has it, with both cars in it, for as
        // long as `fn` takes. Preserve the on-screen camera and target.
        const warmTarget = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType });
        warmTarget.texture.name = "garage readiness warm frame";
        const staged = (fn) => {
          const previousTarget = renderer.getRenderTarget();
          const previousCamera = { position: camera.position.clone(), quaternion: camera.quaternion.clone(), fov: camera.fov, shift: lensShift };
          garageCars.attach();
          try {
            const p = GARAGE_STATIONS.find((station) => station.id === getGarageView().textStation)?.p ?? 0;
            const state = visit.stateAt(p, reduced);
            garageCars.applyState(state);
            applyPose(visit.at(p, aspect), false);
            camera.updateMatrixWorld();
            city.props.update(camera);
            renderer.setRenderTarget(warmTarget);
            withParkedS4(() => {
              let inspection = garageCars.anchors().find((anchor) => anchor.carId === "s4")?.owner;
              while (inspection && inspection.parent !== car.car) inspection = inspection.parent;
              if (!inspection) throw new Error("The S4 inspection representation is unavailable.");
              car.setInspection(inspection, true);
              fn();
            });
          } finally {
            camera.position.copy(previousCamera.position);
            camera.quaternion.copy(previousCamera.quaternion);
            camera.fov = previousCamera.fov;
            lensShift = previousCamera.shift;
            project();
            camera.updateMatrixWorld();
            garageCars.detach();
            renderer.setRenderTarget(previousTarget);
          }
        };
        try {
          // The cars' programs in the room's own light, a few a frame.
          const paints = new Map();
          for (const { owner } of garageCars.anchors()) {
            let root = owner;
            while (root?.parent && root.parent !== scene) root = root.parent;
            if (root?.parent) root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (!paints.has(m)) paints.set(m, o); });
          }
          const painted = [...new Set(paints.values())];
          while (painted.length) {
            await garageAsk(() => {
              if (disposed) return;
              const from = performance.now();
              staged(() => {
                do {
                  const o = painted.pop();
                  renderer.compile(new Listed([{ object: o, geometry: o.geometry }]), camera, scene);
                } while (painted.length && performance.now() - from < workAllowance());
              });
            });
            if (disposed) return false;
          }
          await warmPrograms();
          // A real room frame is drawn out of sight before the text layout
          // is released.
          await garageAsk(() => { if (!disposed) staged(() => renderer.render(scene, camera)); });
        } finally {
          warmTarget.dispose();
        }
        if (disposed) return false;
        city.garage.allowMonitor(true);
        const markerModule = Object.values(import.meta.glob("./garage-markers.js"))[0];
        if (markerModule && !markers) {
          const mod = await markerModule();
          if (disposed) return false;
          markers = (mod.createMarkers ?? mod.default)({ camera, anchors: garageCars.anchors(), occluders: () => [...garageCars.occluders(), ...garageCollision.solids.filter((s) => s.kind !== "floor")] });
        }
        cover?.render(city.root, standing());
        // The job has supplied every draw before it releases the shared
        // bake. Readiness never precedes maps, placements or car warm-up.
        // Streaming can finish during validation, before the ready-state
        // refresh in streamPacks can see this room. Capture its final scene.
        if (streamed) {
          if (!probeStreamed) garageCars.captureProbe?.(probeSource());
          releaseStreaming();
        }
        garageAvailable = "ready";
        publishGarage();
        return true;
      })().catch((err) => {
        if (disposed) return false;
        garageRoom = null;
        placementPromise = null;
        garagePaintBatch?.dispose(); garagePaintBatch = null;
        garageCars?.dispose();
        garageCars = null;
        garageAvailable = "failed";
        garageReason = err.message;
        publishGarage();
        if (import.meta.env.DEV) console.warn("[world] the garage's room did not load", err);
        throw err;
      });
    }
    return garageRoom;
  };
  const garageState = () => {
    const p = clamp(inside.on ? inside.p : stage.garageProgress ?? 0, 0, 1);
    const tour = visit?.stateAt(p, reduced) ?? { hood: { s4: 0, s6: 0 }, lowering: 0 };
    const overrides = stage.view === "cinema" ? { selection: null, hood: { s4: null, s6: null }, lowering: null } : manual;
    return { availability: garageAvailable, reason: garageReason, models: { s4: true, s6: !carModels.s6.unavailable }, visiting: Boolean(visiting()), p, station: manual.selection && stage.view !== "cinema" ? findMod(manual.selection.carId, manual.selection.modId)?.station : visit?.stationAt(p), selection: manual.selection, activeCar: overrides.selection?.carId ?? (typeof inspectionTarget === "string" && /^(s4|s6)/.test(inspectionTarget) ? inspectionTarget.slice(0, 2) : visit?.activeCarAt(p)), status: inspectionLabel,
      hood: { s4: overrides.hood.s4 == null ? tour.hood.s4 : hoodMotion.s4?.value ?? overrides.hood.s4, s6: carModels.s6.unavailable ? 0 : overrides.hood.s6 == null ? tour.hood.s6 : hoodMotion.s6?.value ?? overrides.hood.s6 }, lowering: carModels.s6.unavailable ? 0 : overrides.lowering ?? tour.lowering,
      override: { selection: overrides.selection, hoodS4: overrides.hood.s4, hoodS6: overrides.hood.s6, lowering: overrides.lowering } };

  };

  // (load) What a district will draw, made ready out of sight before it is
  // put in, a little between each of the page's frames: `drawn` is each
  // { object, geometry, bytes, send? } (city.js addPack). Its programs,
  // made as warm-up makes them (for the composer's buffer, with the
  // scene's lights; each object with the geometry it will have), waited
  // for in the order they were made and each first used once built, before
  // a frame (`ask`); the pictures its materials hold; and its buffers, sent
  // to the GPU by drawing nothing with them (a mesh of no triangles that
  // shares their attributes and index, through one small program into a
  // 1 px target), WARM_BYTES before a frame and a bigger one a PIECE a
  // frame (makeWarmKit). The first frame that draws the district
  // then has nothing to make or send but its share of the light maps. A
  // material whose version moved meanwhile (something set needsUpdate)
  // is made again before it goes in.
  // (Its programs were made as the first frame that drew it made them, and
  // the frames drawn meanwhile went on: one that met a program still being
  // built waited for it, 40 to 60 ms, and one that met a new buffer sent
  // it, 2 to 7 MB, 20 to 60 ms.)
  const WARM_BYTES = tier === "phone" ? 0.75e6 : 1.5e6;
  const PIECE = tier === "phone" ? 2 ** 19 : 2 ** 20;
  let warmKit = null;
  const makeWarmKit = () => {
    const target = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
    const warmScene = new THREE.Scene();
    const material = new THREE.ShaderMaterial({
      vertexShader: "void main() { gl_Position = vec4(0.0, 0.0, 0.0, 1.0); }",
      fragmentShader: "void main() { gl_FragColor = vec4(0.0); }",
    });
    const proxies = [];
    // Every proxy draws with one small position of its own, and carries what
    // it sends under names of its own: three's program key counts whether a
    // geometry has a position and a normal, so the one program serves all.
    const spot = new THREE.BufferAttribute(new Float32Array(3), 3);
    const proxyGeometry = () => new THREE.BufferGeometry().setAttribute("position", spot);
    // Its one program, made now (for the target it draws into) and waited
    // for with the district's first programs.
    const first = new THREE.Mesh(proxyGeometry(), material);
    first.frustumCulled = false;
    first.matrixAutoUpdate = false;
    first.visible = false;
    warmScene.add(first);
    proxies.push(first);
    const before = renderer.info.programs.length;
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.compile(warmScene, camera);
    renderer.setRenderTarget(prev);
    return {
      programs: renderer.info.programs.slice(before),
      // The buffers of `list` (each { geometry, extra: [attributes] }) to
      // the GPU in one call. A buffer over PIECE bytes is made its size
      // there and empty, and its contents are returned as pieces, each a
      // function that sends one (into a buffer nothing draws yet).
      send(list) {
        const pieces = [];
        const gl = renderer.getContext();
        const bufferData = gl.bufferData;
        const bufferSubData = gl.bufferSubData;
        const bound = (target) => gl.getParameter(target === gl.ELEMENT_ARRAY_BUFFER ? gl.ELEMENT_ARRAY_BUFFER_BINDING : gl.ARRAY_BUFFER_BINDING);
        const later = (target, buffer, at, data, from, length) => {
          const size = data.BYTES_PER_ELEMENT;
          for (let k = 0; k < length; k += PIECE / size) {
            const n = Math.min(PIECE / size, length - k);
            pieces.push(() => {
              // An index's binding is a vertex array's: none is bound while
              // it is sent, and the one that was is bound again after.
              const array = target === gl.ELEMENT_ARRAY_BUFFER ? gl.getParameter(gl.VERTEX_ARRAY_BINDING) : null;
              if (target === gl.ELEMENT_ARRAY_BUFFER) gl.bindVertexArray(null);
              const was = bound(target);
              gl.bindBuffer(target, buffer);
              bufferSubData.call(gl, target, at + k * size, data, from + k, n);
              gl.bindBuffer(target, was);
              if (target === gl.ELEMENT_ARRAY_BUFFER) gl.bindVertexArray(array);
            });
          }
        };
        gl.bufferData = function (target, data, usage, ...rest) {
          if (!ArrayBuffer.isView(data) || data.byteLength <= PIECE) return bufferData.call(gl, target, data, usage, ...rest);
          bufferData.call(gl, target, data.byteLength, usage);
          later(target, bound(target), 0, data, 0, data.length);
        };
        gl.bufferSubData = function (target, at, data, from = 0, length = 0, ...rest) {
          const n = length || data.length - from;
          if (!ArrayBuffer.isView(data) || n * data.BYTES_PER_ELEMENT <= PIECE) return bufferSubData.call(gl, target, at, data, from, length, ...rest);
          later(target, bound(target), at, data, from, n);
        };
        while (proxies.length < list.length) {
          const proxy = new THREE.Mesh(proxyGeometry(), material);
          proxy.frustumCulled = false;
          proxy.matrixAutoUpdate = false;
          warmScene.add(proxy);
          proxies.push(proxy);
        }
        proxies.forEach((proxy, i) => {
          proxy.visible = i < list.length;
          if (!proxy.visible) return;
          const g = proxy.geometry;
          const { geometry: from, extra = [] } = list[i];
          [...Object.values(from.attributes), ...extra].forEach((a, k) => g.setAttribute(`sent${k}`, a));
          g.setIndex(from.index);
          g.setDrawRange(0, 0);
        });
        const prev = renderer.getRenderTarget();
        renderer.setRenderTarget(target);
        try {
          renderer.render(warmScene, camera);
        } finally {
          gl.bufferData = bufferData;
          gl.bufferSubData = bufferSubData;
        }
        renderer.setRenderTarget(prev);
        for (const proxy of proxies) {
          const g = proxy.geometry;
          for (const k of Object.keys(g.attributes)) if (k !== "position") g.deleteAttribute(k);
          g.setIndex(null);
        }
        return pieces;
      },
      dispose() {
        target.dispose();
        material.dispose();
        for (const proxy of proxies) proxy.geometry.dispose();
      },
    };
  };
  // compile() over a list, each object with the geometry it will draw.
  class Listed extends THREE.Object3D {
    constructor(drawn) {
      super();
      this.drawn = drawn;
    }
    traverse(fn) {
      for (const { object, geometry } of this.drawn) {
        const was = object.geometry;
        object.geometry = geometry;
        fn(object);
        object.geometry = was;
      }
    }
    traverseVisible() {}
  }
  const readyToDraw = async (drawn, garage = false) => {
    const yieldWork = garage ? garageBetween : between;
    const ask = (job) => queueUpload(job, garage);
    if (disposed) return;
    const programs = warmKit ? [] : (warmKit = makeWarmKit()).programs;
    const versions = new Map();
    // A few objects at a time: a new program is its shaders' text put
    // together and handed over, a few milliseconds each.
    const compileSome = async (list) => {
      const made = [];
      for (const d of list) {
        await yieldWork();
        if (disposed) return made;
        const before = renderer.info.programs.length;
        const target = renderer.getRenderTarget();
        renderer.setRenderTarget(post.composer.inputBuffer);
        for (const m of renderer.compile(new Listed([d]), camera, scene)) versions.set(m, m.version);
        renderer.setRenderTarget(target);
        made.push(...renderer.info.programs.slice(before));
      }
      return made;
    };
    programs.push(...(await compileSome(drawn)));
    // And the rain's cover, which draws the kit from above in its own
    // material (cover.js), as it will once the district is in.
    await yieldWork();
    if (disposed) return;
    programs.push(...(cover?.compile(drawn) ?? []));
    for (let round = 0; round < 3 && !disposed; round++) {
      // Wait for every program, then initialize ready ones within the same
      // measured share. Small uniform lookups do not each cost a refresh.
      for (const program of programs) {
        while (!program.isReady()) {
          await yieldWork();
          if (disposed) return;
        }
      }
      let programIndex = 0;
      while (programIndex < programs.length) {
        await ask(() => {
          const from = performance.now(), allowance = workAllowance();
          do {
            const program = programs[programIndex++];
            program.getUniforms();
            program.getAttributes();
          } while (programIndex < programs.length && performance.now() - from < allowance);
        });
        if (disposed) return;
      }
      const pictures = new Set();
      const add = (v) => {
        if (Array.isArray(v)) v.forEach(add);
        else if (v?.isTexture && !v.isRenderTargetTexture && v.image && v.version > 0) pictures.add(v);
      };
      for (const m of versions.keys()) {
        for (const k of Object.keys(m)) add(m[k]);
        for (const u of Object.values(m.uniforms ?? {})) add(u?.value);
      }
      const pendingPictures = [...pictures].filter((p) => renderer.properties.get(p).__version !== p.version);
      let pictureIndex = 0;
      while (pictureIndex < pendingPictures.length) {
        await ask(() => {
          const from = performance.now(), allowance = workAllowance();
          do { renderer.initTexture(pendingPictures[pictureIndex++]); }
          while (pictureIndex < pendingPictures.length && performance.now() - from < allowance);
        });
        if (disposed) return;
      }
      if (round === 0) {
        const geometries = [...new Map(drawn.filter((d) => d.bytes > 0).map((d) => [d.extra?.length ? d.object : d.geometry, d])).values()];
        let batch = [];
        let bytes = 0;
        for (let i = 0; i <= geometries.length; i++) {
          const d = geometries[i];
          if (batch.length && (!d || bytes + d.bytes > WARM_BYTES)) {
            const list = batch;
            const pieces = await ask(() => {
              for (const b of list) b.send?.();
              return warmKit.send(list);
            });
            if (disposed) return;
            for (const piece of pieces) {
              await ask(piece);
              if (disposed) return;
            }
            batch = [];
            bytes = 0;
          }
          if (d) {
            batch.push(d);
            bytes += d.bytes;
          }
        }
      }
      // Anything set needsUpdate meanwhile is made again.
      const moved = drawn.filter(({ object }) => [].concat(object.material).some((m) => versions.get(m) !== m.version));
      if (!moved.length) return;
      programs.length = 0;
      programs.push(...(await compileSome(moved)));
    }
  };

  // ---- searchlights (src/world/searchlights.js) --------------------------------
  // The beams over the districts' roofs, built and compiled once the city's
  // first frame is drawn, when the page is idle; draw() shows them only off
  // the page (Look, Cinema) or in a directed frame whose spec asks for them
  // (`searchlights`), so the page's own shots are as they were.
  let searchlights = null;
  const buildSearchlights = async () => {
    await idle();
    if (disposed || !city) return;
    searchlights = createSearchlights(scene, shared, city.anchors);
    if (!searchlights || !renderer.compileAsync) return;
    const target = renderer.getRenderTarget();
    renderer.setRenderTarget(post.composer.inputBuffer);
    const compiled = renderer.compileAsync(searchlights.mesh, camera, scene);
    renderer.setRenderTarget(target);
    await compiled;
  };

  // ---- the intro -------------------------------------------------------------------
  // While the intro runs (stage.mode "cinematic") this scene's own loop rests
  // and the intro's frame loop calls renderCinematic once a frame instead, on
  // the song clock from the dive into the street through the drift.
  let cineLast = null;
  const heroTo = makePose();
  const prepareIntro = () => {
    // Compile the instanced trail for the composer's linear colour target
    // before the downbeat. The optional geometry never blocks the title.
    car?.prepareIntro()?.then((mesh) => {
      if (!disposed && mesh) compileFor([mesh], post.composer.inputBuffer);
    });
    // The two who come after it.
    if (!pursuers && car && tier === "high" && cel && !reduced) {
      pursuers = createBikers(scene, shared, { reduced });
      const { visible } = pursuers.group;
      pursuers.group.visible = true;
      compileFor([pursuers.group], post.composer.inputBuffer);
      pursuers.group.visible = visible;
    }
  };
  let pursuers = null;
  // What the S4 would go through on its way up the avenue is put out of it for
  // as long as that takes (traffic.js cars()).
  let moved = [];
  const clearRoad = (on) => {
    for (const slot of moved) slot.shove = null;
    moved = [];
    if (!on || !traffic?.cars) return;
    for (const slot of traffic.cars().slots) if (!slot.parked && !slot.shove) moved.push(slot);
  };
  const filmed = {};
  let filmedAt = null;
  /** The S4 flat out (intro-drive.js): it, the lens on it, and the bikes. Its
   *  roll, or null where the film is somewhere else. */
  const filmDrive = (s, dt) => {
    const down = falling(s);
    if (ncart && trauma) {
      const cast = down ? fallCast(s) : null;
      ncart.held = cast?.train ?? null;
      trauma.held = cast?.flyer ?? null;
    }
    if (down) {
      if (car) car.car.visible = false;
      return fallLens(s, THREE.MathUtils.clamp((1.45 - aspect) / 0.95, 0, 1), want);
    }
    const shot = driveShot(s);
    if (!shot || !car) {
      if (filmedAt) {
        filmedAt = null;
        clearRoad(false);
        if (pursuers) pursuers.group.visible = false;
        car?.riders?.(0, null);
        car?.endFree();
        car?.beginDrift();
      }
      return null;
    }
    const cut = filmedAt !== shot;
    if (!filmedAt) clearRoad(true);
    filmedAt = shot;
    filmCar(s, filmed);
    car.free(dt, { ...filmed, ds: filmed.speed * dt, cut });
    car.riders?.(cut ? 0 : dt, { heading: filmed.heading, v: filmed.speed });
    // (Whoever is on the avenue near it stands in the next street.)
    for (const slot of moved) slot.shove = { x: 400, z: 0, yaw: 0, brake: 0, hazard: 0 };
    if (pursuers) {
      const bikes = driveBikes(s);
      pursuers.group.visible = bikes.length > 0;
      pursuers.clock(s);
      pursuers.road.begin();
      for (const b of bikes) {
        const beat = Math.sin(s * 41 + b.n * 2);
        const [up, over] = [b.raise * (1 - b.swing), b.raise * b.swing];
        pursuers.pose(b.n, { x: b.x, y: 0, z: b.z, heading: Math.PI, lean: b.lean, lift: 0.012 * beat }, {
          torso: [0.05 + 0.02 * beat, 0, -b.lean * 0.22],
          head: [0, (b.n ? 1 : -1) * 0.7 * b.look, b.lean * 0.35],
          arm: b.n ? [-0.3 * up + 0.25 * over, 0, 0.32 * up - 0.75 * over] : [0.25 * up - 0.5 * over, 0, -1.75 * up - 1.02 * over],
          fore: b.n ? [-0.12 * up, 0, 0.12 * up] : [0, 0, -0.35 * up],
          loose: [0, 0.06 * Math.sin(s * 3.1), 0],
        });
      }
      pursuers.road.end();
    }
    return driveLens(s, THREE.MathUtils.clamp((1.45 - aspect) / 0.95, 0, 1), want);
  };
  // Reset the pose on replay, including when returning from the garage.
  const beginIntro = () => {
    filming = true;
    clearTimeout(behindTimer);
    behindTimer = setTimeout(() => {
      behindFilm = filming;
      schedulePostIntro();
    }, IN_BEHIND);
    prepareIntro();
    city?.boards?.warm?.(activeBoard());
    cineLast = null;
    glitch = 0;
    posed = false;
    car?.beginDrift();
  };
  /**
   * One frame of the cinematic at song second `s`. `shake` is the intro's
   * rumble in CSS pixels ({ x, y }), turned into a camera tremor here;
   * `glitch` is the handoff's 0..1 envelope.
   */
  const renderCinematic = (s, { shake = null, glitch: g = 0 } = {}) => {
    if (!city || disposed) return;
    const dt = cineLast === null ? 0 : clamp(s - cineLast, 0, 0.05);
    cineLast = s;
    const drive = filmDrive(s, dt);
    let roll = drive ?? introCamera(s, aspect, want);
    if (s >= HANDOFF) {
      // The two on the roof, and back off them into the page's first picture;
      // or, where the city has nobody up there (a phone's), from the street.
      shots.poseOf("hero", 0, aspect, heroTo);
      if (heroes) roll = roofLens(s, THREE.MathUtils.clamp((1.45 - aspect) / 0.95, 0, 1), want, heroTo);
      else {
        const e = easeInOut(clamp((s - HANDOFF) / (REVEAL - HANDOFF), 0, 1));
        want.position.lerp(heroTo.position, e);
        want.target.lerp(heroTo.target, e);
        want.fov += (heroTo.fov - want.fov) * e;
        want.shift += (heroTo.shift - want.shift) * e;
      }
    }
    // (The lens comes back through where the flyer goes by.)
    if (trauma) trauma.clearOf = heroes && s >= HANDOFF ? 30 : 0;
    copyPose(pose, want);
    applyPose(pose, false);
    if (roll) camera.rotateZ(roll);
    if (shake) {
      const perPx = (camera.fov * DEG) / height;
      camera.rotateY(-shake.x * perPx);
      camera.rotateX(-shake.y * perPx);
    }
    posed = true;
    lastPosition = stage.position;
    if (drive === null) car?.cinematic(s - DROP, s, dt, aspect, clamp(aspect / 1.6, 0.4, 1));
    // The drop: all of it green, outward from the car, and next to stopped.
    const { flow, green } = driveWorld(s);
    shared.uGreen.value.set(car?.car.position.x ?? 0, car?.car.position.z ?? 0, green, green >= 0 ? 1 : 0);
    // And the screens, once it has gone through the name of the place.
    if (takeover) {
      if (s >= CUT.screens && s < CUT.roof && !takeover.any) takeover.turn(car?.car.position.x ?? 0, car?.car.position.z ?? 0);
      else if ((s < CUT.screens || s >= CUT.roof + 0.5) && takeover.any) takeover.clear();
    }
    const ink = post.grade.uniforms.get("uInk");
    const { smoothstep } = THREE.MathUtils;
    ink.value = s < DROP
      ? 0.4 + 0.52 * (1 - smoothstep(s, CITY_IN, IGNITION)) + (driveShot(s) ? 0.36 : 0)
      : 0.83 * (1 - smoothstep(s - DROP, 0.72, 2.11));
    const dose = post.grade.uniforms.get("uSandevistan");
    dose.value = s < DROP ? 0 : 1 - THREE.MathUtils.smoothstep(s - DROP, 1.56, 2.86);
    cineGlitch = g;
    // The first corner passes close enough to the pavement that the
    // walkers would cut through the six earlier exposures of the car.
    const extras = s >= DROP && s < HANDOFF ? crowd?.mesh : null;
    const visible = extras?.visible;
    if (extras) extras.visible = false;
    try {
      draw(dt, dt * flow);
    } finally {
      if (extras) extras.visible = visible;
      shared.uGreen.value.w = 0;
      dose.value = 0;
      ink.value = 0;
      cineGlitch = -1;
    }
    if (car && drive === null && s >= DROP && s < HANDOFF) return car.inkMarks(camera, s - DROP);
  };

  /**
   * One frame of the braindance (src/braindance): the camera at `spec.pose`
   * (a pose from makePose, plus `roll` in radians), the car on the road at
   * `spec.car` ({ u, v }, metres and metres a second), the plaza's board on
   * entry `spec.board`, corpo row lit for the slugs in `spec.towers`, the
   * garage at `spec.garage` ({ door: 0..1, tubes }), the wet road's mirror at
   * `spec.mirror` (0..1), the music's `spec.levels` from the braindance's own
   * deck, and `spec.glitch` (0..1). The scene's own loop rests meanwhile:
   * the caller holds stage.mode at "cinematic", as the intro does.
   */
  const renderDirected = (dt, spec) => {
    if (!city || disposed) return;
    // Braindance owns the frame loop, including while its tape waits for
    // the room. Service the same upload queue here instead of throttling
    // every pack step through the paused-page 250 ms fallback.
    if (!adapt.sampling) nextUpload()?.run();
    directed = spec;
    copyPose(pose, spec.pose);
    copyPose(want, spec.pose);
    applyPose(pose, false);
    if (spec.roll) camera.rotateZ(spec.roll);
    posed = true;
    applyDirectedGarageState({ ...spec.garage, free: spec.free ?? spec.garage?.free });
    if (car && spec.car) car.directed(dt, spec.car);
    cineGlitch = spec.glitch ?? 0;
    draw(dt, spec.flow ?? dt);
    cineGlitch = -1;
    directed = null;
  };

  /** Put the camera on a pose now, lens shift and all, without drawing:
   *  the braindance projects its markers with the camera it is about to
   *  draw with. */
  const placeCamera = (p) => {
    copyPose(pose, p);
    applyPose(pose, false);
    camera.updateMatrixWorld();
  };

  const dispose = ({ contextLost = false } = {}) => {
    if (disposed) return;
    disposed = true;
    if (crowdTimer !== null) {
      clearTimeout(crowdTimer);
      crowdTimer = null;
    }
    if (packPrefetchTimer !== null) {
      clearTimeout(packPrefetchTimer);
      packPrefetchTimer = null;
    }
    if (crownsFallbackTimer !== null) {
      clearTimeout(crownsFallbackTimer);
      clearTimeout(behindTimer);
      crownsFallbackTimer = null;
    }
    idleUploads.dispose();
    garageAvailable = contextLost ? "lost" : "off";
    asks.splice(0).forEach((entry) => entry.run());
    waiting.splice(0).forEach((entry) => entry.resolve());
    garagePaintBatch?.dispose(); garagePaintBatch = null;
    garageCars?.dispose();
    garageCars = null;
    garageSubscribers.clear();
    markers?.dispose?.();
    pinElements.clear();
    warmKit?.dispose();
    warmKit = null;
    releaseLut(renderer, scene);
    pause();
    unwatch();
    unwatchPost();
    window.removeEventListener("resize", resize);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    // Resources already made go now, before the renderer's property cache
    // is released. An unfinished CPU build is cleaned when it arrives.
    if (city) city.dispose();
    else building.then((c) => c.dispose()).catch(() => {});
    skyline?.dispose();
    rain?.dispose();
    splash?.dispose();
    cover?.dispose();
    daylight?.dispose();
    bolt?.dispose();
    traffic?.dispose();
    car?.dispose();
    shafts?.dispose();
    koi?.dispose();
    plazaKoi?.dispose();
    ncart?.dispose();
    megabuilding?.dispose();
    trauma?.dispose();
    heroes?.dispose();
    bulbs?.dispose();
    crew?.dispose();
    faraday?.dispose();
    crossing?.dispose();
    pursuers?.dispose();
    takeover?.dispose();
    maelstrom?.dispose();
    works?.dispose();
    academy?.dispose();
    kangTao?.dispose();
    kabuki?.dispose();
    doc?.dispose();
    clearTimeout(sending);
    ncpd?.dispose();
    arasaka?.dispose();
    smasher?.dispose();
    streetScreens?.dispose();
    crowd?.dispose();
    steam?.dispose();
    searchlights?.dispose();
    mirror?.dispose();
    mirror = null;
    glass.dispose();
    soundscape.dispose();
    post.dispose();
    diagnostics?.dispose();
    renderer.dispose();
    if (!contextLost) renderer.forceContextLoss();
  };

  const stats = () => {
    const n = Math.min(timeIndex, times.length);
    const arr = Array.from(times.slice(0, n)).sort((a, b) => a - b);
    const p = (x) => (n ? +arr[Math.min(n - 1, Math.floor(x * n))].toFixed(2) : 0);
    return {
      tier,
      frames: n,
      p50: p(0.5),
      p95: p(0.95),
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      frame: renderer.info.render.frame,
      memory: { ...renderer.info.memory },
      pixelRatio: renderer.getPixelRatio(),
      adapt: { shed: [...adapt.shed], p95: adapt.p95, sampling: adapt.sampling },
      packs: [...packsIn],
      ...(diagnostics ? { deferred: { gpu: asks.length, cpu: waiting.length, streamed } } : {}),
      packsTotal: PACKS.length + Number(hasGaragePack(tier)),
      ...(diagnostics ? { garage: garageDiagnostics() } : {}),
    };
  };

  const garageDiagnostics = () => {
    const allocations = diagnostics.report();
    const textures = new Map();
    const rigs = [];
    const sectors = [];
    const visible = (node) => { for (let parent = node; parent; parent = parent.parent) if (!parent.visible) return false; return true; };
    const addTexture = (value, owner) => {
      if (Array.isArray(value)) value.forEach((v) => addTexture(v, owner));
      else if (value?.isTexture) {
        if (!textures.has(value.uuid)) textures.set(value.uuid, { ...diagnostics.texture(value), owners: [] });
        const row = textures.get(value.uuid);
        if (!row.owners.includes(owner)) row.owners.push(owner);
      }
    };
    scene.traverse((node) => {
      const sector = node.userData.sector ?? node.userData.visibilitySector;
      if (sector) sectors.push({ name: node.name, uuid: node.uuid, sector, visible: visible(node), layers: node.layers.mask, assetKind: node.userData.assetKind ?? null });
      if (/^ali_s[46]$/.test(node.name)) {
        const owners = [];
        node.traverse((child) => {
          if (/^(body|hood_hinge|opening_hood|HOOD_RIG|wheel_|steer_|axle_|mirror_|mod_)/.test(child.name)) owners.push({ name: child.name, parent: child.parent?.name, matrixWorld: child.matrixWorld.toArray(), visible: visible(child) });
        });
        rigs.push({ name: node.name, visible: visible(node), matrixWorld: node.matrixWorld.toArray(), owners });
      }
      let owner = "world-shared";
      for (let parent = node; parent; parent = parent.parent) {
        if ((parent.userData.sector ?? parent.userData.visibilitySector ?? "").startsWith("garage_") || /^(ali_s[46]|garage_)/.test(parent.name)) { owner = "garage"; break; }
      }
      for (const material of [].concat(node.material ?? [])) {
        Object.values(material).forEach((v) => addTexture(v, owner));
        Object.values(material.uniforms ?? {}).forEach((u) => addTexture(u.value, owner));
      }
    });
    for (const row of city?.garageMaterials.report ?? []) for (const slot of row.slots) if (slot.texture) addTexture(slot.texture, "garage");
    const garageTextures = [...textures.values()].filter((t) => t.resident && t.owners.includes("garage") && !t.renderTarget);
    return { complete: garageAvailable === "ready", materialSlots: (city?.garageMaterials.report ?? []).map((row) => ({ ...row, slots: row.slots.map(({ texture, ...slot }) => ({ ...slot, texture: texture?.uuid ?? null })) })),
      cars: garageCars?.stats ?? null, pendingModels: carModels.s6.unavailable ? ["s6"] : [], rigs, sectors, ...allocations, textures: [...textures.values()],
      garageTextureBytes: garageTextures.some((t) => t.bytes === null) ? null : garageTextures.reduce((sum, t) => sum + t.bytes, 0),
      accounting: "Decoded texture storage including mip levels. Shared UUIDs count once. Render targets include transient/disposed records; active marks current allocations. Driver padding is not measurable here. Depth renderbuffers use four bytes per pixel.",
    };
  };

  if (import.meta.env.DEV) {
    // `dumpMirror("raw" | "blurred")` returns the wet road's mirror as a PNG
    // data URL, for tuning the reflection.
    const dumpMirror = (which = "blurred") => {
      const t = mirror?.targets[which];
      if (!t) return null;
      const { width: w, height: h } = t;
      const half = new Uint16Array(w * h * 4);
      renderer.readRenderTargetPixels(t, 0, 0, w, h, half);
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      const img = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = ((h - 1 - y) * w + x) * 4;
          const o = (y * w + x) * 4;
          for (let k = 0; k < 3; k++) img.data[o + k] = Math.min(255, Math.pow(THREE.DataUtils.fromHalfFloat(half[i + k]), 1 / 2.2) * 255);
          img.data[o + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      return c.toDataURL("image/png");
    };
    // `renderDirected` and `placeCamera` too, for fixed-camera review shots:
    // set `stage.mode = "cinematic"` to rest the loop, then draw any pose.
    window.__world = { renderer, scene, camera, stats, pose, want, stage, shared, get city() { return city; }, get car() { return car; }, get traffic() { return traffic; }, get crowd() { return crowd; }, get skyline() { return skyline; }, post, soundscape, dumpMirror, setQuality, renderDirected, placeCamera, strike() { storm.t = storm.next; } };
    // The free camera and the loop driven and walked (src/world/devcam.js),
    // for the reviews; never in a production build.
    building.then(() => import("./devcam.js")).then((m) => m.attachDevcam(window.__world)).then((d) => {
      if (window.__world) window.__world.devcam = d;
    }).catch((err) => console.warn("[world] no dev camera", err));
  }

  // Subscribe after every local binding in createWorldScene is initialized so
  // an immediate stage transition can never hit a temporal dead zone.
  unwatchPost = subscribeStage(() => {
    schedulePostIntro();
    prefetchVisibleSection();
  });
  prefetchVisibleSection();

  return {
    warm,
    prepareIntro,
    beginIntro,
    renderCinematic,
    endIntro() {
      filmDrive(-1, 0);
      if (trauma) trauma.clearOf = 0;
      shared.uGreen.value.w = 0;
      if (takeover?.any) takeover.clear();
      behindFilm = false;
      clearTimeout(behindTimer);
      releaseFilm();
      // A skip or a deep link should land on the requested shot immediately.
      if (cineLast < REVEAL - 0.1 || stage.position > 0.01) posed = false;
      schedulePostIntro();
    prefetchVisibleSection();
    },
    renderDirected,
    placeCamera,
    /** Go to "night", "day" or "dusk" (the drawn city's alone, daylight.js);
     *  with nothing given, which it is. */
    light(name) {
      if (name) daylight?.go(name, performance.now() / 1000);
      return daylight?.name ?? "night";
    },
    /** How hard it rains by night: -1 dry, 0 to 1 light to heavy (rain.js). */
    rain(k) {
      pour = k;
    },
    /** Only these are drawn, a room's own (roam/rooms.js); or all, with null. */
    inside(meshes) {
      indoors = meshes && new Set(meshes);
    },
    pause,
    resume,
    setQuality,
    setSharpness,
    stats,
    dispose,
    get info() {
      return renderer.info;
    },
    /** The pieces the braindance draws over and reads from. */
    get parts() {
      return { renderer, scene, camera, post, drawAlone, shared, city, car, traffic, crowd, koi, splash, heroes, crew, smasher, crossing, takeover, quality, mirrorLayer: MIRROR_LAYER };
    },
    /**
     * The garage's visit, for the section, the film, Look and the
     * braindance (agents/B5/CONTRACT.md section 2): its stations, its poses
     * and paths read-only, and a station asked for by scrolling to it.
     * Null until the city is built.
     */
    get garage() {
      if (!visit) return null;
      // (One object: it is asked for several times a frame.)
      return garageApi ??= {
        stations: GARAGE_STATIONS,
        ...(diagnostics ? { diagnostics: garageDiagnostics } : {}),
        get state() { return garageState(); },
        subscribe(fn) { garageSubscribers.add(fn); return () => garageSubscribers.delete(fn); },
        retry: prepareGarage,
        applyDirectedState: applyDirectedGarageState,
        setPinLayout(layout) { pinLayout = layout; },
        collision: garageCollision,
        get fixtures() { return [...city.anchors].filter(([name]) => name.startsWith("anchor_garage_light_")).map(([name, row]) => ({ name, ...row, ...row.extras })); },
        registerPin(key, element) { if (element) pinElements.set(key, element); else pinElements.delete(key); },
        saveState: () => ({ ...manual, hood: { ...manual.hood }, inspection: inspectionTarget }),
        restoreState(saved) { if (saved) {
          manual = { selection: saved.selection ?? null, hood: { ...saved.hood }, lowering: saved.lowering ?? null };
          clearHoodMotion();
          selectGaragePart(manual.selection, { cut: true, preserveState: true });
          if (saved.inspection != null) requestInspection(saved.inspection, { cut: true });
        } },
        select: selectGaragePart,
        setHood(id, value) { if (id === "s6" && carModels.s6.unavailable) return false; if (id in manual.hood) {
          commandHood(id, value);
          publishGarage();
        } },
        setStance(value) {
          if (carModels.s6.unavailable) return false;
          requestInspection("s6_stance");
          manual.lowering = value == null ? null : value === "lowered" ? 1 : 0;
          garageCars?.setLowering(manual.lowering ?? visit.stateAt(stage.garageProgress, reduced).lowering);
          publishGarage();
        },
        resumeTour() { manual = { selection: null, hood: { s4: null, s6: null }, lowering: null }; clearHoodMotion(); inspectionTarget = null; inspectionLabel = "Tour resumed."; publishGarage(); },
        /** The room's pack, built in (resolves false with none to build). */
        prepare: prepareGarage,
        goStation(id) {
          const st = GARAGE_STATIONS.find((x) => x.id === id);
          const y = st ? garageScrollFor(st.p) : null;
          if (y !== null) {
            manual = { selection: null, hood: { s4: null, s6: null }, lowering: null };
            clearHoodMotion();
            inspectionTarget = null;
            inspectionLabel = "";
            requestInspection(st.p);
            inspectionTarget = null;
            publishGarage();
            scrollToY(y);
          }
        },
        poses: {
          timeline: GARAGE_TIMELINE,
          at: (p, a = aspect, out = makePose()) => visit.at(p, a, out, reduced),
          station: (id, a = aspect, out = makePose()) => visit.pose(GARAGE_STATIONS.find((x) => x.id === id)?.pose ?? id, a, out),
          inspection: (name, a = aspect, out = makePose()) => visit.pose(name, a, out),
          sample: (routeId, from, into, u, a = aspect, out = makePose()) => visit.sample(routeId, from, into, easeInOut(clamp(u, 0, 1)), a, out),
          stateAt: (p) => visit.stateAt(p, reduced),
          route: (from, into, a = aspect) => visit.route(from, into, a),
        },
        get placeholders() { return visit.placeholders; },
      };
    },
    /**
     * What is under a point on the screen (x and y -1..1, y up) that Look
     * lets the reader touch, of `kinds` (the shot's own subjects: "car",
     * "board", "tower"), by their bounds, nearest first: { kind, slug,
     * distance }, or null. Bounds see through walls, which is why only the
     * shot's own subjects are asked about.
     */
    pick(x, y, kinds) {
      if (!city || disposed) return null;
      camera.updateMatrixWorld();
      _picker.setFromCamera(_ndc.set(x, y), camera);
      const ray = _picker.ray;
      let best = null;
      const consider = (hit, kind, slug = null) => {
        if (!hit) return;
        const distance = hit.distanceTo(ray.origin);
        if (distance < 600 && (!best || distance < best.distance)) best = { kind, slug, distance };
      };
      const parked = garageAvailable === "ready" && camera.position.x > 451.5 && camera.position.x < 476 && camera.position.z > -230 && camera.position.z < -200;
      if (kinds.includes("car") && car && !parked) {
        // The S4's own box, in its own frame: 1.9 m wide, 1.45 m tall, 4.8
        // m long, nose along +z.
        _local.copy(ray).applyMatrix4(_inverse.copy(car.car.matrixWorld).invert());
        const hit = _local.intersectBox(CAR_BOX, _hit);
        consider(hit && hit.applyMatrix4(car.car.matrixWorld), "car", "s4");
      }
      // The garage's parked cars answer for themselves, by car (B4's
      // runtime, agents/B5/CONTRACT.md 2.6), once they are in.
      if (kinds.includes("car") && garageCars && parked) {
        const hit = garageCars.pick(_picker);
        if (hit) consider(hit.point, "car", hit.carId);
      }
      if (kinds.includes("board") && city.boards.box) consider(ray.intersectBox(city.boards.box, _hit), "board");
      if (kinds.includes("tower")) {
        for (const t of TOWERS) {
          const a = city.anchors.get(`anchor_tower_${t.slug}`);
          if (!a) continue;
          _pickBox.min.set(a.position.x - 15, 0, a.position.z - 15);
          _pickBox.max.set(a.position.x + 15, a.position.y + 4, a.position.z + 15);
          consider(ray.intersectBox(_pickBox, _hit), "tower", t.slug);
        }
      }
      return best;
    },
    /** A car answers a key fob: its lamps blink and, with sound on, it
     *  chirps. The S4 on the road by default; a parked car by its id. */
    flashCar(carId = "s4") {
      if (garageCars && (visiting() || carId !== "s4")) {
        const at = garageCars.flash(carId);
        if (at) soundscape.chirp(at);
        return;
      }
      if (!car) return;
      car.flash();
      soundscape.chirp(car.car.position);
    },
    /**
     * The city as it is this moment, without the page's panes frosting it,
     * in a new 2D canvas the size of the drawing buffer (photo mode,
     * src/components/photo/). Drawn once more for it and copied in the same
     * task, before the browser can clear the buffer; the next frame puts
     * the frost back.
     */
    snapshot() {
      if (!city || disposed) return null;
      post.glass.count = 0;
      post.render(0);
      const out = document.createElement("canvas");
      out.width = canvas.width;
      out.height = canvas.height;
      out.getContext("2d").drawImage(canvas, 0, 0);
      return out;
    },
  };
}
