// scripts/bake-nav.mjs: free roam's map, made with the city.
//
// The end of `npm run world:assets`. Free roam stands the car and the walker
// on a map of every floor they can reach (src/braindance/roam/nav-build.js),
// made from the city's own triangles. It used to be made in the browser, once
// every district had arrived; it is made here from the same files instead:
//
//   public/scenes/world/nav.bin.gz   the map (src/braindance/roam/nav-pack.js)
//   src/data/nav-asset.js            its URL, with a content hash
//
// The desktop city only: the braindance never loads the phone's. What is read
// is what the site ships (the GLBs, collision.json, districts.json,
// road-graph.json, anchors.json), put together as src/world/city.js puts it,
// so `npm run check:world` can make the map again and say if it is stale.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import * as THREE from "three";
import { worldPackUrl } from "../src/data/world-assets.js";
import { mergeMeshes } from "../src/world/merge.js";
import { buildNav, NONE, WALK, CAR } from "../src/braindance/roam/nav-build.js";
import { NEED, blockOf, packNav, trimNav } from "../src/braindance/roam/nav-pack.js";
import { SCREEN_SOLIDS } from "../src/world/street-places.js";
import { JACKED_SOLIDS } from "../src/world/jacked.js";
import { CREW_SOLIDS } from "../src/world/crew-places.js";
import { NCPD_SOLIDS } from "../src/world/ncpd-places.js";
import { SMASHER_SOLIDS } from "../src/world/smasher-places.js";
import { WORKS_SOLIDS } from "../src/world/works-places.js";
import { ACADEMY_SOLIDS } from "../src/world/academy-places.js";
import { KANG_TAO_SOLIDS } from "../src/world/kang-tao-places.js";
import { KABUKI_SOLIDS } from "../src/world/kabuki-places.js";
import { DOC_SOLIDS } from "../src/world/inside/doc-places.js";
import { open, opened } from "../src/world/inside/openings.js";

const WORLD = "public/scenes/world";
export const NAV_FILE = `${WORLD}/nav.bin.gz`;
const NAV_MODULE = "src/data/nav-asset.js";
const GARAGE = "garage";
// The districts in the order the site streams them: a bit each in `need`
// (as PACKS in src/world/city.js).
const PACKS = Object.keys(worldPackUrl.high).filter((name) => name !== GARAGE);

// Props a walker brushes through or steps over (collision.json's kinds):
// soft, or flat on the ground.
const SOFT = new Set(["weed", "bags", "rubbish", "drain", "grate_glow"]);
// The parked S6, metres: its model's box where the site stands it (read from
// world.garage.collision.cars() with the workshop open).
const S6 = [459.4411991621007, 0, -223.04624827808382, 464.37384381173297, 1.476628303527832, -220.94430722189162];

// What of a GLB is not the kit: what the site instances, dresses or draws
// apart (src/world/city.js), and cloth over a pavement (the awnings).
const APART = /^(proto_|sign_|signs_named$|ad_|nav_garage_floor_)/;
const NAMED = /^(board_|crown_|holo_figure|moon_disc|garage_door|garage_screen)/;
const CLOTH = /^NCW_(sign(\.\d+)?$|awning)/;
const SHELL = /^collide_garage_/;

/** One GLB: its kit's triangles in world metres, its solids, its nodes. */
async function readKit(io, name) {
  const document = await io.read(`${WORLD}/world-high${name && `-${name}`}.glb`);
  const kit = [];
  const solids = [];
  const nodes = new Map();
  const visit = (node, parent) => {
    const at = new THREE.Object3D();
    at.position.fromArray(node.getTranslation());
    at.quaternion.fromArray(node.getRotation());
    at.scale.fromArray(node.getScale());
    parent?.add(at);
    at.updateMatrixWorld(true);
    const id = node.getName();
    nodes.set(id, { position: new THREE.Vector3().setFromMatrixPosition(at.matrixWorld), extras: node.getExtras() });
    for (const prim of node.getMesh()?.listPrimitives() ?? []) {
      if (prim.getMode() !== 4) continue; // triangles
      const position = prim.getAttribute("POSITION");
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(position.getArray(), 3, position.getNormalized()));
      if (prim.getIndices()) geometry.setIndex(new THREE.BufferAttribute(prim.getIndices().getArray(), 1));
      const mesh = new THREE.Mesh(geometry);
      mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false;
      mesh.matrixWorld.copy(at.matrixWorld);
      if (SHELL.test(id)) solids.push({ ...node.getExtras(), box: new THREE.Box3().setFromObject(mesh) });
      else if (!APART.test(id) && !CLOTH.test(prim.getMaterial()?.getName() ?? "") && !(name ? id === "garage_screen" : NAMED.test(id))) {
        const { attributes, index } = mergeMeshes([mesh], null, ["position"]);
        const p = attributes.position.array;
        open(name, p.length / 3, (i) => p.slice(i * 3, i * 3 + 3), (i, to) => p.set(to, i * 3));
        kit.push({ positions: attributes.position.array, index: index.array });
      }
    }
    for (const child of node.listChildren()) visit(child, at);
  };
  for (const node of document.getRoot().listScenes()[0].listChildren()) visit(node, null);
  return { kit, solids, nodes };
}

/** Meshes as the one triangle list buildNav takes. */
function joined(meshes) {
  const sum = (key) => meshes.reduce((n, g) => n + g[key].length, 0);
  const positions = new Float32Array(sum("positions"));
  const index = new Uint32Array(sum("index"));
  const parts = [];
  let v = 0;
  let i = 0;
  for (const g of meshes) {
    positions.set(g.positions, v);
    index.set(g.index, i);
    parts.push(i, g.index.length, v / 3);
    v += g.positions.length;
    i += g.index.length;
  }
  return { positions, index, parts: Uint32Array.from(parts) };
}

/**
 * The exported boxes, six floats each: the props that stand in the way
 * (`boxes`, rasterised with the kit), and the buildings' own (`seals`: a
 * building's walls are in the kit's triangles, and its box only closes what
 * a modelled doorway leaves open; see nav-build.js).
 */
function solidBoxes(file, solids) {
  // The stair envelope is a camera obstacle; its actual treads/slope and
  // mezzanine geometry supply walkable triangles instead of a sealed box.
  const obstacle = (b) => b.nav !== false && b.nav !== 0 && !SOFT.has(b.kind) && !/^(garage_)?(stair|floor)$/.test(b.kind);
  const flat = (b) => [...b.min, ...b.max];
  const boxes = file.boxes.filter((b) => b.kind !== "building" && obstacle(b)).map(flat);
  const seen = new Set(boxes.map(String));
  for (const solid of solids) {
    const box = flat(solid.box);
    if (obstacle(solid) && !seen.has(String(box))) boxes.push(box);
    seen.add(String(box));
  }
  // And what the page builds itself: the screens under the deck, the corner bar.
  boxes.push(...[...SCREEN_SOLIDS, ...JACKED_SOLIDS, ...CREW_SOLIDS, ...NCPD_SOLIDS, ...SMASHER_SOLIDS, ...WORKS_SOLIDS, ...ACADEMY_SOLIDS, ...KANG_TAO_SOLIDS, ...KABUKI_SOLIDS, ...DOC_SOLIDS].map(flat));
  return { boxes: Float32Array.from([...boxes, S6].flat()), seals: Float32Array.from(opened(file.boxes.filter((b) => b.kind === "building")).flatMap(flat)) };
}

/**
 * Where wheels may go: the carriageways (kerb to kerb, the junctions'
 * squares, the deck and its turn) and the garage's own room and apron.
 * Inside them the kit's kerbs and walls are what stops the car; the
 * rectangles only keep it from a lane's mouth and off a dropped kerb.
 */
function wheelRects(streets, { deck }, nodes) {
  const carIn = [];
  const lot = (xa, za, xb, zb) => carIn.push(xa - 0.1, za - 0.1, xb + 0.1, zb + 0.1);
  for (const s of streets) {
    if (s.axis === "z") lot(s.c - s.half, s.from, s.c + s.half, s.to);
    else lot(s.from, s.c - s.half, s.to, s.c + s.half);
    if (s.axis !== "z") continue;
    for (const t of streets) if (t.axis === "x" && t.c >= s.from - 0.01 && t.c <= s.to + 0.01 && s.c >= t.from - 0.01 && s.c <= t.to + 0.01) lot(s.c - s.half, t.c - t.half, s.c + s.half, t.c + t.half);
  }
  lot(deck.x0 - deck.half, deck.z - deck.half, deck.x1, deck.z + deck.half);
  const shelter = nodes.get("anchor_shelter_garage");
  const bay = nodes.get("anchor_garage_bay").position;
  const [sx, , sz] = shelter.extras.size;
  lot(shelter.position.x, shelter.position.z, shelter.position.x + sx, shelter.position.z + sz);
  lot(shelter.position.x - 5, bay.z - 4.1, shelter.position.x + 1, bay.z + 4.1);
  // The garage's apron: the S4's own road crosses the pavement into the bay
  // there, and the kit builds that as a kerb like any other.
  return { carIn: Float32Array.from(carIn), carRamps: Float32Array.from(carIn.slice(-4)) };
}

/**
 * Which districts draw each tile's floors, as `need` (nav-pack.js). None
 * where the core alone draws half of a block's or more, so the avenue is
 * open from the start; else every pack with a triangle over the block.
 */
function districtsUnder(nav, alone, packs) {
  const w = nav.tw * 4;
  const h = nav.th * 4;
  const over = new Uint16Array(w * h);
  const col = (v, o, n) => Math.min(n - 1, Math.max(0, Math.floor((v - o) / 4)));
  for (const [bit, { kit }] of packs.entries()) {
    for (const { positions: p, index } of kit) {
      for (let t = 0; t < index.length; t += 3) {
        const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3];
        const i1 = col(Math.max(p[a], p[b], p[c]), nav.x0, w);
        const k1 = col(Math.max(p[a + 2], p[b + 2], p[c + 2]), nav.z0, h);
        for (let k = col(Math.min(p[a + 2], p[b + 2], p[c + 2]), nav.z0, h); k <= k1; k++) {
          for (let i = col(Math.min(p[a], p[b], p[c]), nav.x0, w); i <= i1; i++) over[k * w + i] |= 1 << bit;
        }
      }
    }
  }
  const drawn = new Map(alone.tiles.map((t) => [t.i, t]));
  const near = (a, b) => a !== NONE && Math.abs(a - b) <= 4; // 3 cm
  for (const tile of nav.tiles) {
    const core = drawn.get(tile.i);
    const has = (cell, y) => {
      if (!core) return false;
      if (near(core.y[cell], y)) return true;
      for (let e = core.xc?.indexOf(cell) ?? -1; e >= 0 && core.xc[e] === cell; e++) if (near(core.xy[e], y)) return true;
      return false;
    };
    const all = new Uint16Array(NEED);
    const lacks = new Uint16Array(NEED);
    const count = (level, cell, y, m) => {
      if (!(m & (WALK | CAR))) return;
      const miss = !has(cell, y);
      for (const [n, bit] of [WALK, CAR].entries()) {
        if (!(m & bit)) continue;
        const k = level + n * 16 + blockOf(cell);
        all[k]++;
        if (miss) lacks[k]++;
      }
    };
    tile.y.forEach((y, cell) => count(0, cell, y, tile.m[cell]));
    tile.xc?.forEach((cell, e) => count(32, cell, tile.xy[e], tile.xm[e]));
    const corner = Math.floor(tile.i / nav.tw) * 4 * w + (tile.i % nav.tw) * 4;
    tile.need = all.map((n, k) => (lacks[k] > n / 2 ? over[corner + ((k >> 2) & 3) * w + (k & 3)] : 0));
  }
}

/** Make the map. Returns it (trimmed, as it is packed) and its bytes. */
export async function bakeNav() {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
  const json = (name) => JSON.parse(readFileSync(`${WORLD}/${name}`, "utf8"));
  const [core, ...packs] = await Promise.all(["", ...PACKS, GARAGE].map((name) => readKit(io, name)));
  const room = packs.at(-1);
  const { districts, streets } = json("districts.json");
  const bay = json("garage-layout.json").bays.s6.at;
  if (!(S6[0] < bay[0] && bay[0] < S6[3] && S6[2] < bay[2] && bay[2] < S6[5])) throw new Error("The S6 is not parked in its bay: measure its box again (S6 in scripts/bake-nav.mjs).");
  const spawn = (name) => [json("anchors.json").anchors.find((a) => a.name === name).at];
  const setting = {
    ...solidBoxes(json("collision.json"), room.solids),
    bounds: {
      x0: Math.min(...districts.map((d) => d.bounds.x0)) - 8,
      z0: Math.min(...districts.map((d) => d.bounds.z0)) - 8,
      x1: Math.max(...districts.map((d) => d.bounds.x1)) + 8,
      z1: Math.max(...districts.map((d) => d.bounds.z1)) + 8,
    },
    walkFrom: spawn("spawn_walk"),
    carFrom: spawn("spawn_drive"),
  };
  const nav = buildNav({ ...setting, ...joined([core, ...packs].flatMap((p) => p.kit)), ...wheelRects(streets, json("road-graph.json").loop, core.nodes) });
  const alone = buildNav({ ...setting, ...joined(core.kit), seals: null, keepAll: true });
  districtsUnder(nav, alone, packs.slice(0, -1));
  return { nav: trimNav(nav), bytes: packNav(nav) };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { nav, bytes } = await bakeNav();
  const packed = gzipSync(bytes, { level: 9 });
  if (packed.length > 480e3) throw new Error(`${NAV_FILE} is ${packed.length} bytes, over its 480 KB budget.`);
  writeFileSync(NAV_FILE, packed);
  const hash = createHash("sha256").update(packed).digest("hex").slice(0, 12);
  writeFileSync(NAV_MODULE, `// Generated by npm run world:assets (scripts/bake-nav.mjs). Do not edit.\nexport const navUrl = "/scenes/world/nav.bin.gz?v=${hash}";\n`);
  console.log(`${NAV_FILE}: ${nav.tiles.length} tiles, ${(packed.length / 1e3).toFixed(0)} KB`);
}
