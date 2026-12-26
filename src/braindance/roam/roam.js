// src/braindance/roam/roam.js: free roam, the recording put down.
//
// The braindance plays a recorded drive. This is the same city with the
// tape stopped and the keys handed over: the S4 at the foot of the avenue
// (spawn_drive in the builder's anchors.json), to drive round the loop and
// every street (vehicle.js, chase.js), and to get out of and walk
// (walker.js), all of it on the map nav.js makes of the city. The engine
// (src/braindance/engine.js) still owns the frame: each one it asks this
// module where the car and the camera are, and draws.
//
// F gets out of the car (on the driver's side if there is room there; at
// speed the car first brakes itself to a stand, and W or S calls that off)
// and back into it from beside it. R is the way out of any
// corner: the car set down on the nearest lane of the road graph, facing
// along it, with the player in it.
//
// What happens when the S4 meets something is spread over a few files: the
// sums (collide.js, vehicle.js, yield.js), how long the picture stops for it
// (beats.js), and what is drawn and heard of it (picture.js, sparks.js,
// shouts.js, smoke.js, crunch.js). `frame` below is where they meet. A car
// that only just misses is passes.js's.
//
// Shift, held at the wheel, is the Sandevistan (sandevistan.js, fan.js,
// zip.js): the world goes at a twelfth of its pace and the S4 very nearly at
// its own, so a frame here has two steps, the car's and the world's.
//
// Its own chunk, fetched once the braindance is up, with the map and the
// builder's exports (the anchors, the road graph, the districts), so that G
// has them. Nothing outside the braindance downloads any of it.
import * as THREE from "three";
import { bd, emit, set, toast } from "../store.js";
import { clamp } from "../../world/shots.js";
import { PACKS } from "../../world/city.js";
import { createWeather } from "../../world/rain.js";
import { loadNav, CAR, WALK } from "./nav.js";
import { createVehicle } from "./vehicle.js";
import { createChase } from "./chase.js";
import { createCapri } from "./capri.js";
import { createRooftop } from "./rooftop.js";
import { ENDS, LEAD, NEAR, SLOW, createSlam, theArrival } from "./smasher-cuts.js";
import { createLeads } from "./leads.js";
import { createGigs } from "./gigs.js";
import { createStory } from "./story.js";
import { createChimes } from "./chimes.js";
import { createRooms } from "./rooms.js";
import { LEAP } from "../../world/inside/moon-places.js";
import { createHimself } from "../../world/inside/himself.js";
import { createUnderglow } from "./underglow.js";
import { trade, wearing } from "./wares.js";
import { keep } from "../journal.js";
import { pot } from "../../world/cel-paint.js";
import { tell } from "../../world/speech.js";
import { rollcallOf } from "./rollcall.js";
import { stopOf } from "./people.js";
import { createDirector } from "./director.js";
import { createHeld } from "./held.js";
import { createBrawl } from "./brawl.js";
import { createHeavy } from "./heavy.js";
import { lightOf } from "../../world/brawlers.js";
import { createTouch } from "./touch.js";
import { createPasses } from "./passes.js";
import { createOverhead } from "./overhead.js";
import { createMarks } from "./marks.js";
import { createSmoke } from "./smoke.js";
import { createWalker, BODY } from "./walker.js";
import { createYield } from "./yield.js";
import { berth } from "./collide.js";
import { FELT, HARD, createBeats } from "./beats.js";
import { createStance, createRide } from "./stance.js";
import { createSparks } from "./sparks.js";
import { COMING, HITS, LIFTS, LOST, createShouts } from "./shouts.js";
import { createCrunch } from "./crunch.js";
import { REST, larger, mergeInput } from "./analog.js";
import { createZip } from "./zip.js";
import { createStatic } from "./static.js";
import { createPlaceSounds } from "./place-sounds.js";
import { createChaseBikers } from "./chase-bikers.js";
import { ROAM, nextLight } from "./words.js";
import { warm } from "./warm.js";
import { FALL, WAKES } from "../../world/smasher.js";

// The builder's exports, beside the kit's GLBs. Asked for afresh each visit
// (a conditional request: a rebuilt city never meets a stale map of itself).
const exported = (name) => fetch(`${import.meta.env?.BASE_URL || "/"}scenes/world/${name}`, { cache: "no-cache" }).then((r) => {
  if (!r.ok) throw new Error(`${name} ${r.status}`);
  return r.json();
});

// The keys roam holds, by code (so W A S D are where they are on any
// layout).
const HELD = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "ShiftLeft", "ShiftRight"]);

let files = null;
let progress = 0;
const told = new Set();
/** The map and the exports, fetched once; a failure lets the next ask try
 *  again. `onProgress` is told how far the map has got, 0 to 1. */
export function preloadRoam(onProgress = null) {
  if (onProgress) {
    told.add(onProgress);
    onProgress(progress);
  }
  files ??= Promise.all([
    exported("anchors.json"),
    exported("districts.json"),
    exported("road-graph.json"),
    loadNav((p) => {
      progress = p;
      for (const tell of told) tell(p);
    }),
  ]).catch((err) => {
    files = null;
    throw err;
  }).finally(() => told.clear());
  return files;
}

export async function createRoam({ parts, world, picture, sandevistan, audio = null, reduced = false, city = { boardSlot: 5, boardCount: 1, towers: [] }, onProgress = null, onDistricts = () => {} }) {
  const [anchorFile, districtFile, graph, nav] = await preloadRoam(onProgress);
  const anchor = (name) => anchorFile.anchors.find((a) => a.name === name);
  const spawn = anchor("spawn_drive") ?? { at: [1.85, 0, -6], yaw: Math.PI };
  const districts = districtFile.districts;
  const districtAt = (x, z) => districts.find((d) => x >= d.bounds.x0 && x <= d.bounds.x1 && z >= d.bounds.z0 && z <= d.bounds.z1);
  const standing = (d) => ({ district: d?.label ?? "", ward: d?.name ?? "" });

  // Avenue driving needs the streamed city, independently of the optional
  // workshop. Its doorway stays sealed until the room behind it is ready.
  const workshopReady = () => world.garage?.state?.availability === "ready"
    && typeof world.garage.applyDirectedState === "function"
    && Array.isArray(world.garage.collision?.solids)
    && world.garage.collision?.cars().some((c) => c.carId === "s6" && !c.box.isEmpty());

  // ---- the map ----------------------------------------------------------------
  // Made with the city (scripts/bake-nav.mjs). The avenue is the core's and
  // open at once; a street whose district is still streaming in has no ground
  // to stand on until it is drawn.
  let arrived = -1;
  let watching = null;
  const openDistricts = () => {
    const { packs } = world.stats();
    if (packs.length === arrived) return;
    arrived = packs.length;
    nav.open(PACKS.reduce((bits, name, n) => (packs.includes(name) ? bits | (1 << n) : bits), 0));
    parts.splash?.forget();
    if (!PACKS.every((name) => packs.includes(name))) return;
    clearInterval(watching);
    onDistricts();
  };
  const bounds = districts.reduce(
    (b, d) => ({ x0: Math.min(b.x0, d.bounds.x0 - 8), z0: Math.min(b.z0, d.bounds.z0 - 8), x1: Math.max(b.x1, d.bounds.x1 + 8), z1: Math.max(b.z1, d.bounds.z1 + 8) }),
    { x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity },
  );
  watching = setInterval(openDistricts, 250);
  openDistricts();
  const shelter = parts.city.anchors.get("anchor_shelter_garage");
  const bayAt = parts.city.anchors.get("anchor_garage_bay")?.position;
  // (The workshop is asked for by the city, once every street is in:
  // world-scene.js, streamPacks.)

  // ---- the traffic and the people ------------------------------------------
  // The cars brake for the player and are solid to them (yield.js): what
  // the S4 and the walker stand on and are stopped by is the map with the
  // cars near them added to its walls. Off a car and into a wall and back
  // into the car, and there is no room there.
  const yielding = createYield(parts.traffic, nav);
  // (`self`: the S4's own, which is not pushed out of the S4 it is.)
  const portal = parts.city.anchors.get("anchor_garage_portal_door");
  const portalReady = Number(portal?.extras?.width) > 0 && Number(portal?.extras?.height) > 0;
  const entryClosed = () => !portalReady || !workshopReady();
  // Missing portal metadata must not disable the city. Seal the known
  // street-facing envelope instead and keep garage entry unavailable.
  const x = portalReady ? portal.position.x : shelter?.position.x ?? 452;
  const z = portalReady ? portal.position.z : bayAt?.z ?? -215;
  const width = portalReady ? Number(portal.extras.width) : Number(shelter?.extras?.size?.[2] ?? 30);
  const threshold = { x0: x - 0.7, x1: x + 0.8, z0: z - width / 2 - 0.1, z1: z + width / 2 + 0.1,
    top: portalReady ? portal.position.y + Number(portal.extras.height) / 2 : Infinity };
  const overlapsDoor = (x, z, r, y) => entryClosed() && y < threshold.top
    && x + r > threshold.x0 && x - r < threshold.x1 && z + r > threshold.z0 && z - r < threshold.z1;
  const withCars = (self) => Object.assign(Object.create(nav), {
    strike: yielding?.strike,
    shoving: yielding?.shoving,
    around: yielding?.around,
    resolve(p, r, y, bit, tol, feet) {
      const hit = nav.resolve(p, r, y, bit, tol, feet);
      if (overlapsDoor(p.x, p.z, r, y)) return 2;
      if (hit === 2 || !yielding?.push(p, r, y, self)) return hit;
      return nav.resolve(p, r, y, bit, tol, feet) && yielding.push(p, r, y, self) ? 2 : 1;
    },
    fits(x, z, r, y, bit, tol, feet) {
      return !overlapsDoor(x, z, r, y) && nav.fits(x, z, r, y, bit, tol, feet) && !yielding?.overlaps(x, z, r, y);
    },
  });
  const ground = withCars(false);
  // What a pair of feet stands on: the city's map, or the room's they are in.
  let rooms = null;
  let heavy = null; // the Cyberskeleton, worn (heavy.js)
  const underfoot = Object.fromEntries(["floor", "ground", "resolve", "fits", "nearest"].map((ask) => [ask, (...a) => (rooms?.plan ?? ground)[ask](...a)]));

  // ---- the player --------------------------------------------------------
  // The S4 (vehicle.js): where its wheels stand, which way it points (0
  // faces +z, as the kit's yaw), its speed along its nose.
  const vehicle = createVehicle(withCars(true));
  const car = vehicle.car;
  const chase = createChase(nav, { reduced });
  // C: the show's camera in its place (director.js).
  const director = createDirector(nav, { reduced });
  // The Sandevistan's fan is made for the one behind, which has it while that
  // is on: a cut to it, and a cut back.
  let fanned = false;
  const lens = () => (bd.show && !fanned ? director : chase);
  // A job won is held for a moment, from ahead of the car.
  const win = createHeld(nav, { reduced });
  // T: up to David and Lucy, and nothing driven meanwhile.
  const roof = createRooftop({ reduced });
  // What it leaves on the road: rubber, and smoke (none with reduced motion).
  const marks = createMarks(parts.scene);
  const smoke = reduced ? null : createSmoke(parts.scene);
  // (Neither is in the picture until it can be drawn without a wait, below.)
  const tracks = [marks, smoke].filter(Boolean).map((it) => it.mesh);
  for (const mesh of tracks) mesh.visible = false;
  // How it sits, and what is seen and heard when it hits something. (With
  // reduced motion a hit is its sparks and its sound: the picture never
  // stops, flashes or shouts.)
  const stance = createStance();
  const ride = createRide(parts.car?.car);
  const rears = ["wheel_rl", "wheel_rr"].map((name) => parts.car?.car?.userData.parts?.[name]).filter(Boolean);
  const beats = createBeats({ reduced });
  const sparks = createSparks(picture);
  const shouts = createShouts(picture);
  // Fists, on foot (B).
  const brawl = createBrawl({ nav: underfoot, feet: () => feet, picture, shouts, smoke, audio, reduced, tint: sandevistan.tint, hush: (on) => zip.set(on), won: (it) => gigs.fought(it, () => !story.on && brawl.ask()) });
  // Things in the street to put a hand to (E).
  const hands = createTouch({ things: () => parts.crowd?.things, feet: () => feet, picture, audio, reduced });
  // Capri, who rides along (V).
  const capri = createCapri(picture, { nav, reduced });
  parts.renderer.initTexture(capri.sheet);
  const crunch = createCrunch(audio);
  const zip = createZip(audio);
  const slam = createSlam(audio);
  const tearing = createStatic(audio);
  const places = createPlaceSounds(audio);
  // The two who come after it.
  const bikers = createChaseBikers({ parts, nav, graph, yielding, audio, reduced });
  const passes = createPasses({ picture, crunch, reduced });
  // A hard one, seen from over the road. (`roadAt`: the way the nearest lane
  // runs, or null.)
  const roadAt = (x, y, z) => {
    let near = 100;
    let way = null;
    for (const lane of lanes) {
      const d = (lane.x - x) ** 2 + (lane.z - z) ** 2 + ((lane.y - y) * 4) ** 2;
      if (d < near) [near, way] = [d, lane.heading];
    }
    return way;
  };
  const overhead = createOverhead({ parts, picture, nav, sparks, crunch, roadAt, reduced });
  /** Back from over the road to the player's own camera, now. */
  const land = () => {
    overhead.stop();
    set({ above: false });
    sparks.broaden(1);
    sparks.clear();
    lens().reset();
  };
  await Promise.all(tracks.map((mesh) => warm(parts, mesh)));
  for (const mesh of tracks) mesh.visible = true;
  await picture.warm(parts.renderer).catch(() => {});
  await bikers.warm(parts.renderer).catch(() => {});
  await sandevistan.load({ car: parts.car?.car, scene: parts.scene, renderer: parts.renderer }).catch(() => {});
  await overhead.warm().catch(() => {});
  // (David, for when he is talked with.)
  const himself = createHimself(parts.scene, parts.shared, { reduced });
  while (!himself.make("crew")) await new Promise((done) => setTimeout(done));
  await Promise.all(himself.meshes.map((m) => warm(parts, m)));
  // The seconds of this frame the S4 moves for, and the world.
  let moving = 0;
  let worldly = 0;
  let red = false;
  let rubbed = 0; // seconds since it last rubbed along something
  let rub = 0;
  const touch = { x: 0, y: 0, z: 0, nx: 0, nz: 0 }; // where
  let knocked = 1; // and since the last knock was heard
  let honked = 1; // and since somebody leant on his horn
  const ahead3 = new THREE.Vector3();
  const quiet = () => {
    beats.clear();
    stance.clear();
    sparks.clear();
    shouts.clear();
    passes.clear();
    crunch.scrape(0);
    rub = 0;
    rubbed = 1;
    sandevistan.clear();
    zip.set(false);
    chase.aside(false);
    overhead.clear();
    win.stop();
    if (bd.above || bd.held) set({ above: false, held: false });
    sparks.broaden(1);
  };
  const showTracks = (shown) => {
    for (const drawn of [marks, smoke]) if (drawn) drawn.mesh.visible = shown;
    marks.clear();
    smoke?.clear();
    quiet();
  };
  /** What this frame's driving struck: seen, heard and felt. */
  const struck = (step, pose, slow, garage) => {
    const { hit } = car;
    const [vx, vz] = [player.vx, player.vz]; // as it was going until now
    knocked += step;
    vehicle.velocity(velocity);
    // Rubbing along something, and for a moment after (off it and on it
    // again is one scrape).
    if (car.rub > 4) {
      rubbed = 0;
      rub = clamp((car.rub - 4) / 26, 0.08, 1);
      Object.assign(touch, car.at);
    } else {
      // (Between two touches the place goes along with the car.)
      rubbed += step;
      touch.x += velocity.x * step;
      touch.z += velocity.z * step;
    }
    // (Shoving one aside, a little, off the corner of the nose it is leaving
    // by, or of the tail backing up: where they meet is behind the S4.)
    const shoving = yielding?.shoving() ?? 0;
    if (shoving) {
      const sx = Math.sin(car.heading) * car.leans;
      const sz = Math.cos(car.heading) * car.leans;
      const nx = sz * shoving;
      const nz = -sx * shoving;
      rubbed = 0;
      rub = Math.max(rub, 0.12);
      Object.assign(touch, { x: car.x + sx * 2.2 + nx * 0.85, y: car.y + 0.5, z: car.z + sz * 2.2 + nz * 0.85, nx, nz });
    }
    const scraping = rubbed < 0.18 && (shoving || Math.hypot(velocity.x, velocity.z) > 3.5);
    if (!scraping) rub = 0;
    crunch.scrape(rub);
    if (car.knock > 2.5 && (knocked > 0.12 || hit.closing > HARD)) {
      knocked = 0;
      const k = clamp((hit.closing - 2.5) / 26, 0, 1);
      crunch.hit(k);
      overhead.hit(hit, car, Math.hypot(vx, vz), vx, vz, { afoot: mode === "walk", photo: bd.mode === "photo", garage, sandevistan: fanned });
      // The way across the picture, and which side of the S4 the hit is
      // seen on.
      const lx = pose.target.x - pose.position.x;
      const lz = pose.target.z - pose.position.z;
      const l = Math.hypot(lx, lz) || 1;
      const side = (hit.x - car.x) * lz - (hit.z - car.z) * lx >= 0 ? 1 : -1;
      const ax = (lz / l) * side;
      const az = (-lx / l) * side;
      // A hit the S4 itself would hide (its nose, from behind) is drawn just
      // clear of its side.
      const deep = (o) => ((o.x - pose.position.x) * lx + (o.z - pose.position.z) * lz) / l;
      const across = (o) => (o.x - pose.position.x) * ax + (o.z - pose.position.z) * az;
      const far = deep(hit) / Math.max(1, deep(car));
      const out = far > 1.1 ? clamp((across(car) + 1.15) * far - across(hit), 0, 2.6) : 0;
      const seen = { x: hit.x + ax * out, y: hit.y, z: hit.z + az * out };
      if (overhead.on) sparks.burst(hit.x, car.y + 0.9, hit.z, overhead.back, 0.4);
      else if (hit.closing > 4.5) sparks.strike(seen, hit.nx, hit.nz, k, velocity.x, velocity.z);
      // (One that is felt at all throws it a good deal further.)
      lens().kick(hit.nx, hit.nz, 0.15 + 0.85 * clamp(hit.closing / 18, 0, 1) + (hit.closing > FELT ? 0.3 : 0));
      if (!overhead.on && beats.hit(hit.closing)) {
        // White, or for the hardest of them red.
        red = hit.closing > 26;
        smoke?.puff(seen.x + ax * 0.9, car.y, seen.z + az * 0.9, ax, az, 3, 1.1);
        // Beside the hit and up over it.
        shouts.say(HITS, seen.x + ax * 1.4 + velocity.x * 0.12, car.y + 2.4, seen.z + az * 1.4 + velocity.z * 0.12, { side, big: 1 + 0.25 * k });
      }
    }
    const fx = Math.sin(car.heading);
    const fz = Math.cos(car.heading);
    if (stance.s.left) {
      if (!reduced) shouts.say(LIFTS, car.x + fz * stance.s.side * 2.6 + velocity.x * 0.35, car.y + (bd.show ? 1.3 : 1.9), car.z - fx * stance.s.side * 2.6 + velocity.z * 0.35, { side: stance.s.side });
    }
    if (stance.s.landed) {
      crunch.thump(stance.s.landed);
      const out = stance.s.side;
      for (const d of [1.4, -1.4]) smoke?.puff(car.x + fx * d + fz * out * 0.9, car.y, car.z + fz * d - fx * out * 0.9, fz * out, -fx * out, 3, 0.85);
    }
    const thrown = overhead.scrape(car);
    sparks.frame(slow, thrown ?? (scraping ? touch : null), thrown ? 1 : rub, velocity.x, velocity.z);
  };
  /** What the bikers did in a frame: a word as they come and as they are
   *  lost, and their one blow each time one draws level. */
  const fought = (pose) => {
    for (const { what, x, y, z, nx, nz } of bikers.events) {
      if (what === "strike") {
        sparks.strike({ x, y, z }, nx, nz, reduced ? 0.1 : 0.45, velocity.x, velocity.z);
        crunch.hit(0.3);
        if (reduced) continue;
        vehicle.push(velocity.x + nx * 1.6, velocity.z + nz * 1.6);
        chase.kick(nx, nz, 0.35);
      } else if (what === "down") crunch.hit(0.5);
      else if (!reduced) {
        const ahead = 0.3;
        const fx = Math.sin(car.heading);
        const fz = Math.cos(car.heading);
        const side = (pose.target.x - pose.position.x) * fz - (pose.target.z - pose.position.z) * fx >= 0 ? 1 : -1;
        shouts.say(what === "begin" ? COMING : LOST, x - fz * 2.2 * side + velocity.x * ahead, y + 1.7, z + fx * 2.2 * side + velocity.z * ahead, { side, big: 0.85 });
      }
    }
  };
  const feet = createWalker(underfoot, { reduced });
  const walker = feet.w;
  // Where the player is and how fast, for whoever has to get out of the
  // way: the S4 (`car`), whether the player is out of it (`afoot`, and
  // then x, y, z are the walker's), the ground velocity of whichever.
  const player = { afoot: false, x: 0, y: 0, z: 0, vx: 0, vz: 0, car };
  const velocity = { x: 0, z: 0 };
  const input = { throttle: 0, brake: 0, steer: 0, hand: false };
  // What a controller or the glass holds (the `analog` below).
  const pushed = { ...REST };
  const raised = {};
  const parked = { throttle: 0, brake: 0, steer: 0, hand: true };
  const stride = { ahead: 0, side: 0, run: false };
  const keys = new Set();
  const held = (...codes) => codes.some((c) => keys.has(c));
  let on = false;
  // "drive" or "walk" (the store's `roam` while on).
  let mode = "drive";

  // Every lane of the road graph as places a car can be put down on: a
  // point a metre, with the way the lane runs. R sets the car on the
  // nearest (its own level first: on the deck that is the deck).
  const lanes = [];
  for (const edge of graph.edges) {
    const pts = edge.points;
    const northSouth = Math.abs(pts[pts.length - 1][0] - pts[0][0]) < 0.01;
    for (const lane of edge.lanes) {
      const ahead = lane.toward === edge.to ? 1 : -1;
      for (let n = 0; n < pts.length; n++) {
        const a = pts[Math.max(0, n - 1)];
        const b = pts[Math.min(pts.length - 1, n + 1)];
        lanes.push({
          x: pts[n][0] + (northSouth ? lane.offset : 0),
          y: pts[n][1],
          z: pts[n][2] + (northSouth ? 0 : lane.offset),
          heading: Math.atan2((b[0] - a[0]) * ahead, (b[2] - a[2]) * ahead),
        });
      }
    }
  }
  const stands = (lane) => {
    const fx = Math.sin(lane.heading);
    const fz = Math.cos(lane.heading);
    return vehicle.CIRCLES.every(([d, side, r]) => ground.fits(lane.x + fx * d - fz * side, lane.z + fz * d + fx * side, r + 0.1, lane.y, CAR, 0.6));
  };
  // Whether whoever is put down there can drive off: nobody standing in the
  // next few car lengths of it.
  const clearAhead = (lane) => {
    const fx = Math.sin(lane.heading);
    const fz = Math.cos(lane.heading);
    return !(yielding?.around(lane.x + fx * 8, lane.z + fz * 8, lane.y, 12) ?? []).some((m) => {
      const [dx, dz] = [m.x - lane.x, m.z - lane.z];
      const on = dx * fx + dz * fz;
      return on > 0 && on < 16 && Math.abs(dx * fz - dz * fx) < m.hw + 1.2 && Math.hypot(m.vx, m.vz) < 3;
    });
  };
  /** The nearest lane it can stand in; `open`, and drive off from, if there is
   *  one within sixty metres. */
  const nearestLane = (x, y, z, open = false) => {
    let best = null;
    let bestD = open ? 3600 : Infinity;
    for (const lane of lanes) {
      const dy = (lane.y - y) * 4;
      const d = (lane.x - x) * (lane.x - x) + (lane.z - z) * (lane.z - z) + dy * dy;
      if (d < bestD && stands(lane) && (!open || clearAhead(lane))) {
        bestD = d;
        best = lane;
      }
    }
    return best ?? (open ? nearestLane(x, y, z) : null);
  };
  // The glitch a jump lands with (a reset), for the engine's frame.
  let jolt = 0;
  let looked = 0; // pixels the mouse has gone under the show's camera
  // F at speed: the car is braking itself to a stand to let the player out.
  let stopping = false;
  // L: the light over the city, night, day and dusk in turn.
  const lightUp = (name) => {
    world.light?.(name);
    set({ light: world.light?.() ?? "night" });
  };
  // The rain by night (world/rain.js): light, and now and then a heavy
  // shower; ?rain= holds one. By day and at dusk it is dry. `sky` is what
  // is heard of it (sounds.js).
  const weather = createWeather({ reduced });
  const sky = { heavy: 0, over: false, inside: false };
  const rainOn = (dt, who, afoot) => {
    const night = bd.light === "night";
    if (rooms.now) {
      world.rain?.(-1);
      Object.assign(sky, { heavy: 0, dry: true, over: true });
      return;
    }
    if (!night) weather.clear();
    const k = night ? weather.step(dt) : 0;
    world.rain?.(k);
    sky.dry = !night || k < 0;
    sky.heavy = Math.max(k, 0);
    if (!sky.heavy) return;
    // (nav.room is the headroom over the ground nav.floor last found.)
    nav.floor(who.x, who.z, who.y, WALK);
    sky.over = nav.room < Infinity;
    sky.inside = !afoot;
    parts.splash?.around(nav, yielding?.around(who.x, who.z, who.y, 34) ?? []);
  };
  let heard = null; // the line the city was last told of (speech.js)
  // F with nowhere to stand beside the car: said on the bar for this long.
  let noRoom = 0;
  let told = false; // of the way into the megabuilding
  // Everybody there is to find, the way to them, and who has been found
  // (leads.js). `call` is a roll call that is up, and how far into it.
  const leads = createLeads({ parts, graph, nav, reduced });
  const gigs = createGigs({ parts, leads, bikers, vehicle, stance: stance.s, fast: () => sandevistan.charge.on, home: () => !roof.on && toggleRoof(), smoke, crunch, kick: (nx, nz, k) => lens().kick(nx, nz, k), audio, reduced, cars: (reach) => yielding?.around(car.x, car.z, car.y, reach) ?? [], place: (gig) => putAt(...gig.start), won: () => !overhead.on && !fanned && win.begin(car, velocity.x, velocity.z, yielding?.around(car.x, car.z, car.y, 14)) && shouts.clear() });
  // What the workshop has put on the S4 (wares.js).
  const underglow = createUnderglow(parts.scene, parts.shared);
  const wear = () => {
    const { glow, lines, charge } = wearing(bd.fitted);
    underglow.set(glow);
    parts.car?.paintLines?.(lines && pot(lines));
    sandevistan.charge.fit(charge ?? undefined);
  };
  wear();
  // The story (story.js), and what only the frame can do for it.
  const says = createChimes(audio);
  const story = createStory({
    leads,
    gigs,
    brawl,
    chimes: says,
    act: {
      light: (name) => lightUp(name),
      cut(way, stop) {
        // (The S4 is standing there when the picture is back.)
        const at = stopOf(stop)?.at;
        if (at && !roof.on && Math.hypot(at[0] - car.x, at[1] - car.z) < 60) halt(stop);
        if (roof.on) roof.go(way);
        else toggleRoof(way);
        // (Nobody walks through the middle of it.)
        if (at) parts.crowd?.clear(...at, SET);
        set({ roof: "talk" });
      },
      uncut: () => roof.on && toggleRoof(),
      // (What is told over black, and has a picture somewhere.)
      see: (what) => rooms.show(what),
      sees: () => rooms.shows,
      unsee: () => rooms.hide(),
      black(is) {
        if (is) vehicle.place(car.x, car.z, car.heading, car.y);
        set({ dark: is });
      },
      out: () => mode === "drive" && toggleCar(),
      put(id) {
        // (Right before it, not down the street.)
        const stop = stopOf(id);
        const spot = laneBy({ ...stop, drop: stop.at });
        if (spot) putAt(spot.x, spot.z, spot.heading);
      },
      into: (id) => rooms.enter(id),
      heavy: () => heavy.start(rooms.now.heavy, [rooms.now.at[0], rooms.now.at[2]]),
    },
  });
  heavy = createHeavy({ feet: () => feet, chimes: says, reduced });
  rooms = createRooms({
    parts,
    world,
    audio,
    chimes: says,
    reduced,
    act: {
      him: himself,
      black: (is) => set({ dark: is }),
      up: () => !roof.on && toggleRoof(),
      // (Left at one end of a ride, the S4 is at the other.)
      car(x, z, heading) {
        for (const d of [0, 5, -5, 10, -10, 16, -16, 24]) {
          const at = { x: x + Math.sin(heading) * d, y: 0, z: z + Math.cos(heading) * d, heading };
          if (!stands(at)) continue;
          vehicle.place(at.x, at.z, heading, 0);
          marks.lift();
          return;
        }
      },
      stand(x, z, yaw, y) {
        if (roof.on) toggleRoof();
        if (brawl.on) brawl.stop();
        keys.clear();
        feet.place(x, z, yaw, y);
        mode = "walk";
        set({ roam: "walk" });
      },
    },
  });
  /** Whoever is next: the story's, or the first not yet found. */
  const onward = () => (story.on ? story.lead() : leads.next());
  const SET = 9; // metres round whoever is being introduced that nobody walks
  const HANDS = 1.2; // seconds of one that the driving keys do not skip
  const LATE = 0.7; // and after one that a T is still meant for it
  let call = null;
  let called = 0;
  let ledOn = 0; // seconds until the guide goes on to the next
  // Come to `id`: however fast it came, the S4 is standing there when the
  // picture is back, and facing the way on to the next of them.
  const halt = (id) => {
    if (mode !== "drive") return;
    const on = leads.onward(id, car).map((p) => ({ x: p.x, y: car.y, z: p.z, heading: p.turn })).find(stands) ?? car;
    vehicle.place(on.x, on.z, on.heading, car.y);
    marks.lift();
  };
  const find = (stop, seen) => {
    if (!leads.found(stop.id)) return;
    emit("found", stop.id);
    story.found(stop.id);
    const theirs = rollcallOf(stop, story.gone);
    if (seen && !reduced && theirs.cuts.length) {
      call = { ...theirs, stop };
      called = 0;
      halt(stop.id);
      toggleRoof(call);
      return;
    }
    toast("found", stop.title, stop.where, 5200);
    ledOn = bd.goal === stop.id ? 1.6 : 0;
  };
  // Whose name is across the picture: whoever the roll call is on; Smasher as
  // his eyes come on; and the two on the roof, the first time up there.
  let greeted = -1;
  const named = (dt) => {
    let cast = null;
    if (roof.on && call) {
      called += dt;
      const cut = call.at(called);
      cast = cut.title ? { name: cut.title[0], line: cut.title[1] } : cut.who ? leads.card(cut.who) : null;
    } else if (roof.on && roof.theirs) {
      if (greeted < 0 && !bd.met.includes("roof")) greeted = 0;
      if (greeted >= 0) {
        greeted += dt;
        if (greeted > 0.5) cast = leads.card(greeted < 2.5 ? "david" : "lucy");
        if (greeted > 4.6) {
          greeted = -1;
          cast = null;
          leads.found("roof");
          if (bd.goal === "roof") ledOn = 0.1;
        }
      }
    } else if (roof.on && bd.roof === "court" && parts.smasher?.since > WAKES) cast = leads.card("smasher");
    if (cast?.name !== bd.cast?.name) set({ cast });
    if (ledOn > 0) {
      ledOn -= dt;
      if (ledOn <= 0) onward();
    }
  };
  const drive = () => {
    mode = "drive";
    stopping = false;
    lens().reset();
    set({ roam: "drive" });
  };
  // R: the car on the nearest lane to wherever the player is that it can be
  // driven off from (out of a jam, not back into it), and the player in it.
  const reset = () => {
    const from = mode === "walk" && !rooms.now ? walker : car;
    rooms.away();
    const lane = nearestLane(from.x, from.y, from.z, true);
    if (!lane) return;
    vehicle.place(lane.x, lane.z, lane.heading, lane.y);
    marks.lift();
    smoke?.clear();
    quiet();
    drive();
    jolt = reduced ? 0 : 0.7;
  };
  /** The lane to be put down on for a stop: near there, facing whoever it is. */
  const laneBy = (stop) => stop && lanes.reduce((best, lane) => {
    const [dx, dz] = stop.drop;
    const ahead = Math.sin(lane.heading) * (stop.at[0] - lane.x) + Math.cos(lane.heading) * (stop.at[1] - lane.z);
    const d = Math.hypot(lane.x - dx, lane.z - dz) + (ahead < 0 ? 60 : 0) + Math.abs(lane.y) * 4;
    return d < (best?.d ?? 90) && stands(lane) ? { d, lane } : best;
  }, null)?.lane;
  /** The car at (x, z) facing `heading`, or as near along it as is clear. */
  const putAt = (x, z, heading) => {
    const [fx, fz] = [Math.sin(heading), Math.cos(heading)];
    for (const d of [0, 5, -5, 10, -10, 16, -16, 24]) {
      const at = { x: x + fx * d, y: 0, z: z + fz * d, heading };
      if (!stands(at)) continue;
      rooms.away();
      if (roof.on) toggleRoof();
      if (overhead.on) land();
      vehicle.place(at.x, at.z, heading, 0);
      marks.lift();
      smoke?.clear();
      quiet();
      drive();
      lens().reset();
      jolt = reduced ? 0 : 0.6;
      return true;
    }
    return false;
  };
  let after = 1; // seconds since a roll call was over
  const toggleRoof = (way) => {
    if (roof.on) {
      roof.stop();
      if (call) {
        if (bd.goal === call.stop.id) ledOn = 0.3;
        call = null;
        after = 0;
      }
      parts.crowd?.clear();
      if (bd.cast) set({ cast: null });
    } else {
      if (overhead.on) land();
      quiet();
      passes.clear();
      stopping = false;
      roof.go(way?.cuts ? way : undefined);
      // (Nobody walks through the middle of being introduced.)
      if (call) parts.crowd?.clear(...call.stop.at, SET);
    }
    lens().reset();
    keys.clear();
    set({ roof: roof.on && (roof.theirs || (call ? "call" : "court")) });
    jolt = reduced ? 0 : 0.5;
  };
  // Adam Smasher comes down off the tower when the player comes near his
  // court: slowly, on foot or led to him, and the picture is taken from them to
  // see it; past at speed, and he lands beside them.
  let shown = 0; // what of it is behind them: 1 the hit, 2 his name
  const smasherComes = (x, z, afoot, pace) => {
    const him = parts.smasher;
    if (!him) return;
    if (him.here) {
      if (shown < 1 && him.since > FALL) {
        shown = 1;
        jolt = reduced || him.since > FALL + 1 ? 0 : 0.5;
      }
      if (shown < 2 && him.since > WAKES) {
        shown = 2;
        if (leads.found("court")) emit("found", "court");
        toast("found", "Adam Smasher", "Arasaka's. Whatever is left of the man is behind that mask.", 6000);
        if (bd.goal === "court") ledOn = ENDS - WAKES + 0.4;
      }
      if (bd.roof === "court" && him.since > ENDS) toggleRoof();
      return;
    }
    if (!story.smasher) return;
    const led = bd.guided && bd.goal === "court" && !reduced && !bikers.on;
    if (gigs.busy || !him.ready || roof.on || overhead.on || (sandevistan.charge.on && !led) || Math.hypot(x - him.at[0], z - him.at[2]) > (afoot ? NEAR.foot : led ? NEAR.led : NEAR.car)) return;
    const cut = !reduced && !bikers.on && (afoot || led || pace < SLOW);
    him.arrive(cut ? LEAD : 0);
    if (!reduced) slam.play(cut ? LEAD : 0);
    if (!cut) return;
    halt("court");
    toggleRoof(theArrival);
  };
  const toggleShow = () => {
    if (mode !== "drive") return;
    set({ show: !bd.show });
    if (!fanned) lens().reset();
  };
  // F. Out: beside the driver's door (the left), else the other side, the
  // tail, the nose, else the nearest clear ground. In: from within reach.
  const REACH = 3.6;
  const nearCar = () => Math.hypot(walker.x - car.x, walker.z - car.z) < REACH && Math.abs(walker.y - car.y) < 1.5;
  const toggleCar = () => {
    if (mode === "drive") {
      if (Math.abs(car.v) > 0.6) {
        stopping = !stopping;
        return;
      }
      stopping = false;
      const fx = Math.sin(car.heading);
      const fz = Math.cos(car.heading);
      const spots = [[fz * 1.75, -fx * 1.75], [-fz * 1.75, fx * 1.75], [-fx * 3.2, -fz * 3.2], [fx * 3.2, fz * 3.2]].map(([dx, dz]) => ({ x: car.x + dx, z: car.z + dz }));
      let spot = spots.find((s) => {
        const h = nav.floor(s.x, s.z, car.y, WALK, 0.6);
        return h === h && ground.fits(s.x, s.z, BODY + 0.05, h, WALK, 0.42);
      });
      spot ??= nav.nearest(car.x, car.z, car.y, WALK, BODY + 0.05, 8, 0.6);
      if (!spot || !feet.place(spot.x, spot.z, car.heading, car.y)) {
        noRoom = 2.5;
        return;
      }
      mode = "walk";
      jolt = reduced ? 0 : 0.5;
      if (overhead.on) land();
      passes.clear();
      set({ roam: "walk" });
    } else if (nearCar()) {
      drive();
      jolt = reduced ? 0 : 0.5;
    }
  };

  // ---- the city, with no recording to time it ---------------------------------
  // The plaza's board flips through its entries on roam's own clock, corpo
  // row stands lit, and the garage's door goes up for whoever comes to it
  // and its tubes strike once they are inside.
  let clock = 0;
  const bay = bayAt ?? new THREE.Vector3(462, 0, -215);
  const garage = { door: 0 };
  const cityFrame = (dt, spec, x, z) => {
    clock += dt;
    spec.board = Math.floor(clock / city.boardSlot) % city.boardCount;
    spec.towers = city.towers;
    const away = Math.hypot(x - bay.x, z - bay.z);
    const ready = !entryClosed();
    garage.door = ready ? clamp(garage.door + (away < 34 ? dt : -dt) / 2.6, 0, 1) : 0;
    spec.garage.door = garage.door;
    spec.garage.tubes = ready && away < 13;
    spec.garage.active = ready && (x > 451 && x < 476 && z > -230 && z < -200 || car.x > 451 && car.x < 476 && car.z > -230 && car.z < -200);
    spec.garage.p = null;
    spec.garage.hood.s4 = spec.garage.hood.s6 = 0;
    spec.garage.lowering = 0;
  };

  return {
    car,
    walker,
    sky,
    bounds,
    player,
    yielding,
    nav,
    graph,
    vehicle,
    feet,
    get on() {
      return on;
    },
    /** How a frame of `dt` seconds goes for the world: all of it, or a
     *  tenth of it for a moment after a hard hit, or a twelfth while the
     *  Sandevistan is on. Once a frame, before `frame`. */
    pace(dt) {
      if (bd.mode === "photo") win.stop();
      const step = overhead.pace(dt, beats.step(dt)) * win.pace(bd.atlas ? 0 : dt);
      const held = keys.has("ShiftLeft") || keys.has("ShiftRight") || pushed.implant;
      const spent = sandevistan.charge.charge < 1;
      const said = bd.mode === "photo" ? "" : sandevistan.step(dt, { held, can: mode === "drive" && !roof.on, hit: beats.impact });
      const { charge } = sandevistan;
      if (spent && charge.charge === 1) says.play("full");
      if (fanned !== (charge.on || charge.k > 0)) {
        fanned = !fanned;
        if (bd.show) lens().reset();
      }
      if (overhead.on && (said === "on" || bd.mode === "photo")) land();
      if (said) {
        win.stop();
        sandevistan.hold(0);
        zip.set(said === "on");
        chase.aside(said === "on", car);
      }
      const fists = brawl.pace(bd.mode === "photo" || bd.atlas ? 0 : dt, { x: player.x, z: player.z, heading: mode === "walk" ? walker.yaw : car.heading });
      moving = step * charge.car * fists;
      worldly = step * charge.world * fists * brawl.world;
      return worldly;
    },
    /** The Sandevistan's charge, 0 to 1, for the bar. */
    get charge() {
      return sandevistan.charge.charge;
    },
    stance: stance.s,
    beats,
    shouts,
    bikers,
    /** The rear-view screen, over the finished picture. */
    over(renderer) {
      bikers.over(renderer, !bd.hud || roof.on || bd.mode === "photo");
    },
    /** Into the S4 at the foot of the avenue. (`wait`: the play menu is still
     *  up, and `begin` is told what was chosen on it.) */
    enter({ wait = false } = {}) {
      on = true;
      keys.clear();
      Object.assign(pushed, REST);
      world.garage?.applyDirectedState?.({ active: false, p: null, hood: { s4: 0, s6: 0 }, lowering: 0, free: true });
      vehicle.place(spawn.at[0], spawn.at[2], spawn.yaw ?? Math.PI, spawn.at[1]);
      mode = "drive";
      showTracks(true);
      overhead.fresh();
      chase.reset();
      bikers.enter(car);
      roof.stop();
      call = null;
      wear();
      set({ roam: "drive", roof: false, show: false, cast: null, ...standing(districtAt(car.x, car.z)), prompt: "" });
      leads.start();
      // (?light=day starts there.)
      const query = new URLSearchParams(window.location.search);
      const asked = query.get("light") ?? "night";
      if (asked in ROAM.light) lightUp(asked);
      weather.clear();
      weather.hold = query.get("rain");
      // (?story=off is the city alone, for this visit.)
      if (query.get("story") === "off") set({ story: { ...bd.story, on: false } });
      if (!wait) story.start();
    },
    /** What was chosen on the play menu: a `chapter`, a `gig`, the city by one
     *  `light` and nobody waiting, or (nothing) the story where it was left. */
    begin({ chapter, gig, light } = {}) {
      if (gigs.busy) gigs.leave();
      if (chapter !== undefined) {
        // (Whatever was going on, the car is where it begins.)
        heavy.stop(true);
        putAt(spawn.at[0], spawn.at[2], spawn.yaw ?? Math.PI);
        story.play(chapter);
      } else if (gig || light) {
        if (light) lightUp(light);
        story.set(false);
        if (gig) gigs.play(gig);
      } else {
        set({ story: { ...bd.story, on: true } });
        story.start();
      }
    },
    /** The car goes back to the recording. */
    leave() {
      on = false;
      if (gigs.busy) gigs.leave();
      rooms.away();
      brawl.clear();
      hands.stop();
      parts.crowd?.watch?.();
      roof.stop();
      parts.heroes?.away(false);
      parts.crew?.without([]);
      parts.car?.riders?.(0, null);
      keys.clear();
      Object.assign(pushed, REST);
      if (document.pointerLockElement) document.exitPointerLock?.();
      parts.car?.endFree();
      yielding?.reset();
      parts.crowd?.avoid?.();
      ride.clear();
      picture.clear();
      showTracks(false);
      bikers.hide();
      lightUp("night");
      world.rain?.(0);
      call = null;
      bd.lead.shown = false;
      parts.crowd?.clear();
      set({ said: null, task: null, use: null, card: null, dark: false });
      underglow.frame(car, false);
      parts.car?.paintLines?.(null);
      set({ roam: "off", roof: false, capri: false, atlas: false, cast: null, ...standing(), prompt: "", locked: false });
    },
    /**
     * One frame: step the player, put the S4 there, and write what the
     * engine draws with: the camera's `pose`, and into `spec` the car's
     * place, heading and speed (the scanner, the sound and the HUD read
     * them), how much of the wet road's mirror the camera sees, the roll
     * of a knock and the glitch of a reset.
     */
    frame(dt, spec, pose) {
      // Photo mode holds the moment.
      // (And so does the city's map.)
      const still = bd.mode === "photo" || bd.atlas;
      const step = still ? 0 : moving;
      const slow = still ? 0 : worldly;
      const afoot = mode === "walk" && !roof.on;
      if (!afoot && brawl.on) brawl.stop();
      if (!afoot) hands.stop();
      const ahead = (held("KeyW", "ArrowUp") ? 1 : 0) - (held("KeyS", "ArrowDown") ? 1 : 0);
      const left = (held("KeyA", "ArrowLeft") ? 1 : 0) - (held("KeyD", "ArrowRight") ? 1 : 0);
      // The cars, for where the player was a frame ago: who brakes, and who
      // is near enough to be run into.
      // (Dorio's gig is to hit them: nobody gets out of the way of it.)
      player.rams = gigs.rams;
      yielding?.frame(slow, player);
      // One that swerves out of the S4's way says so (not every one of a row).
      honked += dt;
      const over = yielding?.stats.over;
      if (over && !fanned && honked > 0.35) {
        honked = 0;
        const [dx, dz] = [over.x - car.x, over.z - car.z];
        const far = Math.hypot(dx, dz) || 1;
        crunch.horn((dz * Math.sin(car.heading) - dx * Math.cos(car.heading)) / far, clamp(1 - far / 40, 0, 1));
      }
      const fromX = walker.x;
      const fromZ = walker.z;
      if (afoot) {
        // The car waits where it was left, brake on.
        vehicle.step(step, parked);
        stance.frame(step, car, false);
        struck(step, pose, slow, false);
        stride.ahead = larger(ahead, pushed.throttle - pushed.brake);
        stride.side = -larger(left, pushed.steer);
        stride.run = (held("ShiftLeft", "ShiftRight") || pushed.run) && !rooms.now?.stroll;
        brawl.steer(stride);
        hands.steer(stride);
        feet.step(step, stride);
        feet.pose(pose);
        brawl.frame(step, pose);
        heavy.frame(still ? 0 : step, pose, { inside: Boolean(rooms.now?.heavy) });
        hands.frame(step, pose, { fight: brawl.where, inside: Boolean(rooms.now) });
        lightOf(rooms.now?.id);
        parts.crowd?.watch?.(...(brawl.where ?? [0, 0]), brawl.on ? 11 : 0);
      } else if (roof.on) {
        // The car stops where it is, and waits.
        vehicle.step(step, parked);
        stance.frame(step, car, false);
        struck(step, pose, slow, true);
        spec.roll = 0;
      } else {
        // Stopping to let the player out, unless he drives on.
        mergeInput(ahead, left, keys.has("Space"), pushed, input);
        if (stopping && (input.throttle > 0.1 || input.brake > 0.1)) stopping = false;
        input.hand ||= stopping;
        // (Counted in, it waits at the line with its foot down.)
        if (gigs.holds || bd.dark) Object.assign(input, parked);
        // (Nothing is shoved while it is seen from over the road.)
        input.above = overhead.on;
        vehicle.step(step, input);
        stance.frame(step, car, input.hand, bd.show ? 4 / 3 : 1);
        if (stopping && Math.abs(car.v) <= 0.6) toggleCar();
        // Slow before David's megabuilding: said once, that it can be gone into.
        // (In the story the guide says where to go, and E is at the door.)
        if (!told && !story.on && !overhead.on && Math.abs(car.v) < 6 && Math.abs(car.x) < 16 && car.z < -690 && car.z > -745) {
          told = true;
          toast("hint", "Megabuilding H4", "David's block is open. F to get out, walk in through the passage, look up.", 7000);
        }
        vehicle.velocity(velocity);
        const cars = yielding?.around(car.x, car.z, car.y, 60) ?? [];
        if (!still && !beats.impact && overhead.begin(car, velocity.x, velocity.z, bd.light)) {
          set({ above: true });
          sparks.broaden(1.9);
          shouts.clear();
          smoke?.clear();
          yielding?.throw(car.hit.x, car.hit.y, car.hit.z);
        }
        if (!still) overhead.wait(dt);
        const above = overhead.on;
        // (Nothing whips past in a city that stands still, or from over it.)
        if (fanned || above) passes.clear();
        const by = fanned || above ? [] : passes.watch(step, car, velocity.x, velocity.z, cars, 5.2, bd.show);
        if (above && (spec.garage.active || !overhead.frame(dt, car, velocity.x, velocity.z, pose))) land();
        spec.roll = overhead.on ? 0 : lens().frame(still ? dt : step, car, pose, lens() === director ? { cars, velocity, lift: stance.s.up, lean: passes.lean, still } : still);
        if (win.on && !overhead.on) {
          win.frame(car, pose);
          spec.roll = 0;
        }
        passes.show(step, car, by, pose);
        struck(step, pose, slow, spec.garage.active);
      }
      overhead.draw(slow);
      vehicle.velocity(velocity);
      bikers.frame(slow, still ? 0 : dt, { car, vx: velocity.x, vz: velocity.z, pose, allowed: !afoot && !roof.on && !spec.garage.active && Math.hypot(car.x - bay.x, car.z - bay.z) > 45, bidden: story.on });
      fought(pose);
      // (Its tail is in the air: neither rubber nor smoke comes off it.)
      const tyres = overhead.on ? Object.assign(raised, car, { sliding: false }) : car;
      marks.frame(step, tyres);
      smoke?.frame(slow, tyres);
      world.garage?.applyDirectedState?.({ active: false, p: null, hood: { s4: 0, s6: 0 }, lowering: 0, free: true });
      const drawn = ride.frame(car, stance.s, overhead.on ? overhead.matrix : null);
      // (The road's painted strokes are drawn out by speed: not in this.)
      drawn.v *= 1 - sandevistan.charge.k;
      drawn.above = overhead.on;
      parts.car?.free(step, drawn);
      underglow.frame(car, !overhead.on);
      // (Its rear tyres, spinning for what it leans on.)
      for (const w of rears) w.rotation.x += (10 * car.spin * step) / 0.33;
      // (In the car with the player, or on their roof: never both.)
      const out = mode === "walk" || roof.on;
      parts.car?.riders?.(step, out ? null : car, story.alone, story.beside);
      parts.heroes?.away(!out);
      parts.crew?.without(story.gone);
      if (!still && !rooms.now) smasherComes(player.x, player.z, mode === "walk", Math.hypot(car.v, car.slide));
      if (roof.on && roof.frame(still ? 0 : dt, roof.theirs ? parts.shared.uTime.value : call ? called : story.talking ? 0 : parts.smasher.since, pose, parts.shared.uTime.value)) jolt = reduced ? 0 : 0.18;
      if (call && called > call.ends) toggleRoof();
      after += dt;
      const come = leads.frame(still ? 0 : dt, { x: player.x, y: player.y, z: player.z, heading: mode === "walk" ? walker.yaw : car.heading }, { afoot: mode === "walk", pace: Math.hypot(car.v, car.slide), free: !roof.on && !overhead.on && !spec.garage.active, inside: Boolean(rooms.now), find: !gigs.busy && !rooms.now, only: story.only, lead: gigs.led, cuts: !reduced && !bikers.on, still });
      if (!still) gigs.frame(dt, { car, velocity, count: passes.count, shaved: passes.shaved, drives: mode === "drive" && !roof.on && !overhead.on && !spec.garage.active, slowed: fanned, x: player.x, z: player.z, free: !roof.on && !spec.garage.active && !brawl.on && !bd.use && !bd.near && !bd.dark && story.offers && !rooms.now, open: !roof.on && !brawl.on && !bd.use && !bd.near && !rooms.now, without: story.gone, fights: brawl.on });
      himself.update(roof.on ? story.with : null);
      if (bd.said !== heard) tell((heard = bd.said));
      story.frame(still ? 0 : dt, { x: player.x, y: player.y, z: player.z, yaw: walker.yaw, afoot: mode === "walk", pace: mode === "walk" ? 0 : Math.hypot(car.v, car.slide), fast: sandevistan.charge.on, up: roof.on && roof.theirs, cut: bd.roof === "talk", busy: (roof.on && bd.roof !== "talk") || overhead.on || Boolean(call) || rooms.going || rooms.says, room: rooms.now?.id ?? null });
      rooms.frame(still ? 0 : dt, { x: player.x, y: player.y, z: player.z, yaw: walker.yaw, afoot: mode === "walk", pace: mode === "walk" ? 0 : Math.hypot(car.v, car.slide), free: !roof.on && !overhead.on && !brawl.on && !gigs.busy && !bd.use && !bd.said && !still, slow: keys.has("ShiftLeft") || keys.has("ShiftRight") || pushed.run }, story.wants, heavy.hands);
      if (heavy.hands && !rooms.now?.heavy) heavy.stop(true);
      if (come) find(come, !bikers.on && (come.id === bd.goal || !sandevistan.charge.on));
      if (!still) named(dt);
      sandevistan.frame(still ? 0 : dt, slow);
      shouts.frame(step, pose, parts.camera.aspect, overhead.on ? null : car);
      const pace = Math.hypot(car.v, car.slide);
      if (bd.held !== win.on) set({ held: win.on });
      sandevistan.hold(win.k, bd.light);
      // (Looked back at, the lines run from where it came.)
      const to = win.on ? -400 : 400;
      if (pace > 1) ahead3.set(car.x + (velocity.x / pace) * to, car.y + 1.1, car.z + (velocity.z / pace) * to);
      capri.frame(still ? 0 : dt, car, pose, {
        eyes: sandevistan.charge.on,
        hit: beats.impact && !still,
        thrill: sandevistan.charge.on || pace * 3.6 > 150 || stance.s.up > 0.15,
        // (At the crossing they are out with D: world/crossing.js.)
        // (Nor over the road while there is a job to be driven, or its result to be read.)
        off: roof.on || overhead.on || spec.garage.active || gigs.busy || Boolean(parts.crossing?.here),
        alone: story.alone,
        light: 1 - (parts.shared.uSun?.value.x ?? 0) * 0.6,
      });
      if (capri.here !== bd.capri) set({ capri: capri.here });
      tearing.frame(capri.mind, roof.on || overhead.on || spec.garage.active);
      {
        const [dx, dz] = [pose.target.x - pose.position.x, pose.target.z - pose.position.z];
        const far = Math.hypot(dx, dz) || 1;
        places.frame(still ? 0 : dt, [pose.position.x, pose.position.z], [dx / far, dz / far], Boolean(rooms.now) || bd.dark || spec.garage.active);
      }
      picture.frame(step, {
        speed: afoot || roof.on || reduced || overhead.on || sandevistan.charge.k > 0 ? 0 : pace,
        to: ahead3,
        impact: beats.impact && !still,
        red,
        at: car.hit,
        car,
        drawn: brawl.shown || hands.shown || capri.shown || sparks.shown || shouts.shown || passes.shown || overhead.shown,
        plain: bd.layer === "visual",
      });
      car.cut = false;
      player.afoot = afoot;
      if (afoot) {
        player.x = walker.x;
        player.y = walker.y;
        player.z = walker.z;
        player.vx = step > 0 ? (walker.x - fromX) / step : 0;
        player.vz = step > 0 ? (walker.z - fromZ) / step : 0;
      } else {
        vehicle.velocity(velocity);
        player.x = car.x;
        player.y = car.y;
        player.z = car.z;
        player.vx = velocity.x;
        player.vz = velocity.z;
      }
      // People step clear of the S4: of its flanks, from further off the
      // faster it comes, and a little ahead of where it is.
      const fx = Math.sin(car.heading);
      const fz = Math.cos(car.heading);
      const { ahead: lead, side } = berth(car.v, !afoot && lens() === director ? director.settled : 0);
      // (And clear of a fight, all round it.)
      if (brawl.where) parts.crowd?.avoid?.(...brawl.where, 4.2, 4.2, 0, 1, 0);
      else if (afoot && Math.hypot(player.x - car.x, player.z - car.z) > 7) parts.crowd?.avoid?.(player.x, player.z, 0.62, 0.5, 0, 1, 0);
      else parts.crowd?.avoid?.(car.x + fx * lead, car.z + fz * lead, side, side + Math.abs(car.v) * 0.3, fx, fz, car.v);
      spec.afoot = afoot;
      spec.carPosition.set(car.x, car.y, car.z);
      spec.carHeading = car.heading;
      spec.car.v = car.v;
      const who = afoot ? walker : car;
      spec.mirror = rooms.now ? 0 : 1 - clamp((pose.position.y - who.y - 6) / 22, 0, 1);
      spec.glitch = jolt > 0.02 ? jolt : 0;
      jolt *= Math.exp(-dt * 7);
      cityFrame(slow, spec, who.x, who.z);
      rainOn(slow, who, afoot || roof.on);
      if (roof.on) sky.over = false;
      const here = districtAt(who.x, who.z);
      // (Between two districts, on a street that is in neither's bounds, it
      // is still the one just left.)
      if (here && here.label !== bd.district) set(standing(here));
      // What F does here, for the HUD: never a key that does nothing unsaid.
      noRoom = Math.max(0, noRoom - dt);
      const prompt = afoot ? (nearCar() ? "in" : "far") : stopping ? "stop" : noRoom > 0 ? "none" : "out";
      if (prompt !== bd.prompt) set({ prompt });
    },
    /**
     * A key down or up, by its code. True if it was one of roam's: the
     * keys it holds (see HELD), R (the car back on the nearest road), F (out
     * of the car, or into it), C (the other camera), L (the next light),
     * B (the bikers, at once), V (Capri, here or not) and T (up to the roof,
     * and down).
     */
    key(code, down, repeat = false) {
      // Somebody is talking: on to what is said next, or past all of it.
      if ((story.talking && roof.on) || story.dark) {
        if (down && !repeat) {
          if (code === "KeyE" || code === "Space" || code === "Enter") story.yes();
          else if (code === "KeyT" || code === "KeyX") story.skip();
        }
        if (HELD.has(code) || ["KeyE", "KeyX", "KeyT", "KeyF", "KeyR", "KeyC", "KeyB", "Enter"].includes(code)) return true;
      }
      if ((code === "KeyE" && bd.use) || (code === "KeyX" && bd.use?.past)) {
        if (down && !repeat) code === "KeyE" ? story.yes() : story.pass();
        return true;
      }
      // (Over the road, either only cuts back.)
      if (overhead.on && code === "KeyC") {
        if (down && !repeat) land();
        return true;
      }
      if (code === "KeyT" && rooms.now && !roof.on) return true;
      // (The T that was to skip a roll call, a moment late, is not one for the roof.)
      if (code === "KeyT" && after < LATE) return true;
      if (code === "KeyT" || (roof.on && (code === "KeyF" || code === "KeyR" || code === "KeyC" || HELD.has(code)))) {
        // (Up there, whatever drives or walks takes the player back down; but
        // not the tap of the wheel they came to somebody with.)
        if (down && !repeat && !(HELD.has(code) && (call ? called : roof.theirs ? HANDS : parts.smasher.since) < HANDS)) toggleRoof();
        return true;
      }
      if (code === "KeyV") {
        if (down && !repeat && !story.alone) capri.ask();
        return true;
      }
      if (rooms.now && ["KeyT", "KeyB", "KeyC", "KeyV"].includes(code)) return true; // (not in here)
      if (code === "Space" && rooms.now?.pull && !roof.on) {
        if (down && !repeat && feet.leap(LEAP, rooms.now.pull)) says.play("leap");
        return true;
      }
      if (code === "KeyE" && bd.near) {
        if (down && !repeat) rooms.yes();
        return true;
      }
      if (code === "KeyE" && bd.touch) {
        if (down && !repeat) hands.yes();
        return true;
      }
      if (code === "KeyE" || code === "KeyX") {
        if (down && !repeat) code === "KeyE" ? gigs.take() : gigs.leave();
        return true;
      }
      if (code === "KeyB") {
        if (down && !repeat) mode === "drive" ? bikers.call() : brawl.ask();
        return true;
      }
      if (code === "KeyR" || code === "KeyF" || code === "KeyC") {
        if (down && !repeat) ({ KeyR: reset, KeyF: toggleCar, KeyC: toggleShow })[code]();
        return true;
      }
      if (code === "KeyL") {
        if (down && !repeat) lightUp(nextLight(bd.light));
        return true;
      }
      if (!HELD.has(code)) return false;
      if (down) keys.add(code);
      else keys.delete(code);
      return true;
    },
    reset,
    toggleCar,
    toggleShow,
    toggleRoof,
    roof,
    capri,
    brawl,
    hands,
    director,
    overhead,
    passes,
    /** The car put down at (x, z) facing `heading` (the playtest's routes
     *  begin where it sets it). False, and nothing done, if it would not
     *  stand clear there. */
    setDown(x, z, heading, y = 0) {
      if (!stands({ x, y, z, heading })) return false;
      rooms.away();
      vehicle.place(x, z, heading, y);
      marks.lift();
      drive();
      return true;
    },
    /** The same on foot. False if there is no ground there. */
    standAt(x, z, yaw, y = 0) {
      if (!feet.place(x, z, yaw, y)) return false;
      mode = "walk";
      set({ roam: "walk" });
      return true;
    },
    /**
     * A controller's or the glass's own input, held until it is told
     * otherwise: throttle and brake 0 to 1, steer -1 right to 1 left, hand
     * the handbrake, implant the Sandevistan. Whichever of this and the keys is pushed further is
     * what the car gets. With nothing given, all of it is let go. On foot
     * throttle and brake are ahead and back, and steer is sideways.
     */
    analog({ throttle = 0, brake = 0, steer = 0, hand = false, implant = false, run = false } = {}) {
      pushed.throttle = clamp(throttle, 0, 1);
      pushed.brake = clamp(brake, 0, 1);
      pushed.steer = clamp(steer, -1, 1);
      pushed.hand = Boolean(hand);
      pushed.implant = Boolean(implant);
      pushed.run = Boolean(run);
    },
    /** Everything let go (the window lost the keyboard). */
    release() {
      keys.clear();
      Object.assign(pushed, REST);
    },
    /** A drag on the city: swing the camera round the car, or on foot
     *  turn the head (the way the mouse goes). */
    drag(dx, dy) {
      if (roof.on) roof.drag(dx, dy);
      else if (mode === "walk") feet.look(dx * 1.6, dy * 1.6);
      else lens().drag(dx, dy);
    },
    /** The held mouse (pointer lock): the head, on foot. */
    look(dx, dy) {
      if (roof.on) roof.drag(dx * 0.6, dy * 0.6);
      else if (mode === "walk") feet.look(dx, dy);
      else {
        // (The show's camera is nobody's to turn: a real look takes it back.)
        looked = bd.show ? looked + Math.abs(dx) + Math.abs(dy) : 0;
        if (looked > 160) toggleShow();
        if (!bd.show) chase.look(dx, dy);
      }
    },
    /** The workshop's counter: buy, fit or take off. */
    buy(id) {
      const after = trade(bd, id);
      if (!after) return false;
      keep(after);
      wear();
      return true;
    },
    /** The guide: lead to a stop, or put the car down near it. */
    leads,
    gigs,
    /** The play menu, up: everything waits. */
    openMenu() {
      keys.clear();
      Object.assign(pushed, REST);
      set({ atlas: "menu" });
    },
    /** The city's map, up or away: everything waits while it is read. */
    toggleMap() {
      if (roof.on) return;
      keys.clear();
      Object.assign(pushed, REST);
      set({ atlas: !bd.atlas });
    },
    story,
    rooms,
    heavy,
    guideTo(id) {
      story.detour(id);
      leads.choose(id);
    },
    dropAt(id) {
      const spot = laneBy(stopOf(id));
      if (!spot) return false;
      rooms.away();
      if (roof.on) toggleRoof();
      if (overhead.on) land();
      vehicle.place(spot.x, spot.z, spot.heading, spot.y);
      marks.lift();
      smoke?.clear();
      quiet();
      drive();
      story.detour(id);
      leads.choose(id);
      jolt = reduced ? 0 : 0.7;
      return true;
    },
    hold(isHeld) {
      chase.hold(isHeld);
    },
    zoom(delta) {
      chase.zoom(delta);
    },
    dispose() {
      clearInterval(watching);
      if (on) {
        parts.car?.endFree();
        yielding?.reset();
        parts.crowd?.avoid?.();
      }
      marks.dispose();
      smoke?.dispose();
      sparks.dispose();
      shouts.dispose();
      capri.dispose();
      brawl.dispose();
      heavy.dispose();
      hands.dispose();
      passes.dispose();
      overhead.dispose();
      crunch.dispose();
      zip.dispose();
      slam.dispose();
      gigs.dispose();
      underglow.dispose();
      rooms.dispose();
      himself.dispose();
      story.dispose();
      says.dispose();
      leads.dispose();
      tearing.dispose();
      places.dispose();
      ride.dispose();
      picture.clear();
      bikers.dispose();
      on = false;
    },
  };
}
