// The city behind the page is a GLB built in Blender and a set of names the
// site reads out of it, and nothing but this check notices when the two
// drift apart. It decodes both world GLBs and asserts:
//
//   every section in src/data/site.js has a data-shot root in the page and
//   a shot in src/data/world.js, and its cam_<id> / cam_<id>_target anchors
//   exist in both GLBs, with every waypoint a flight names;
//   every role in src/data/experience.js has a tower (its anchor, its crown
//   and its logo slot, and its mark in the logo atlas), and every featured
//   project has key art for the billboard;
//   the road the car drives runs from the hero's curb marks to the garage
//   bay, and the car's stops are on it;
//   every garage station has paired poses and a hold on the shared route;
//   the size budgets: the core GLB (what the hero needs and every named
//   piece) 2.6 MB on a desktop and 1.2 MB on a phone, each streamed pack
//   2.2 MB and 1.0 MB, no texture over 1024 px;
//   free roam's map is the one these files make (scripts/bake-nav.mjs).
//
// The data modules are loaded through Vite, as the site loads them.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { createServer } from "vite";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import sharp from "sharp";
import { bakeNav, NAV_FILE } from "./bake-nav.mjs";

const BUDGET = { high: 2.6e6, phone: 1.2e6 };
const PACK_BUDGET = { high: 2.2e6, phone: 1.0e6 };
// As scripts/optimize-world.mjs: Japantown's pack may carry more.
const PACK_BUDGET_OF = { japantown: { high: 2.6e6, phone: 1.2e6 } };
const MAX_TEXTURE = 1024;

const vite = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
let data;
try {
  const load = (path) => vite.ssrLoadModule(path);
  const [site, world, experience, projects, assets] = await Promise.all([
    load("/src/data/site.js"),
    load("/src/data/world.js"),
    load("/src/data/experience.js"),
    load("/src/data/projects.js"),
    load("/src/data/world-assets.js"),
  ]);
  data = { site, world, experience, projects, assets };
} finally {
  await vite.close();
}
const { sections } = data.site;
const { SHOTS, GARAGE_STATIONS, GARAGE_POSES, GARAGE_TIMELINE, towers, boards } = data.world;
const { experiences } = data.experience;
const { featuredProjects } = data.projects;

// ---- the page ---------------------------------------------------------------
// Every section id has a root marked data-shot="<id>" somewhere in src/.
const sources = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(jsx|js)$/.test(name)) sources.push(readFileSync(path, "utf8"));
  }
};
walk("src");
const code = sources.join("\n");
for (const s of sections) {
  assert.ok(code.includes(`data-shot="${s.id}"`), `No data-shot="${s.id}" root in src/ for section ${s.id}.`);
  assert.ok(SHOTS[s.id], `No shot in src/data/world.js for section ${s.id}.`);
}

// ---- the GLBs ---------------------------------------------------------------
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const report = [];
for (const tier of ["high", "phone"]) {
  for (const pack of Object.keys(data.assets.worldPackUrl[tier])) {
    const p = `public/scenes/world/world-${tier}-${pack}.glb`;
    const b = statSync(p).size;
    const cap = (PACK_BUDGET_OF[pack] ?? PACK_BUDGET)[tier];
    assert.ok(b <= cap, `${p} is ${(b / 1e6).toFixed(2)} MB, over its ${cap / 1e6} MB budget.`);
    assert.ok(data.assets.worldPackUrl[tier][pack].startsWith(`/scenes/world/world-${tier}-${pack}.glb`), `world-assets.js does not point at ${p}.`);
  }
  const path = `public/scenes/world/world-${tier}.glb`;
  const bytes = statSync(path).size;
  assert.ok(bytes <= BUDGET[tier], `${path} is ${(bytes / 1e6).toFixed(2)} MB, over its ${BUDGET[tier] / 1e6} MB budget.`);
  assert.ok(data.assets.worldModelUrl[tier].startsWith(`/scenes/world/world-${tier}.glb`), `world-assets.js does not point at ${path}.`);
  const doc = await io.read(path);
  const root = doc.getRoot();
  const nodes = new Map(root.listNodes().map((n) => [n.getName(), n]));
  const need = (name) => {
    const n = nodes.get(name);
    assert.ok(n, `${path}: missing ${name}.`);
    return n;
  };
  // Blender's world frame is the site's (+x right, +y up, +z toward the hero
  // lens), and every anchor hangs off the scene root.
  const at = (name) => need(name).getWorldTranslation();

  for (const s of sections) {
    need(`cam_${s.id}`);
    need(`cam_${s.id}_target`);
    const via = SHOTS[s.id].via?.in;
    for (const w of Array.isArray(via) ? via : via ? [via] : []) need(w);
  }
  for (const e of experiences) {
    need(`anchor_tower_${e.slug}`);
    need(`crown_${e.slug}`);
    need(`logo_${e.slug}`);
  }
  assert.equal(towers.length, experiences.length, "One tower per role.");
  need("board_main");
  for (const name of ["anchor_curb_hero", "anchor_curb_hero_portrait", "anchor_garage_bay", "anchor_billboard_main",
    "anchor_moon", "anchor_holo", "anchor_shelter_garage", "anchor_lamp_0", "car_plaza", "car_corpo_a", "car_corpo_b",
    "car_rooftop", "car_bay"]) need(name);

  // The road: from the curb to the bay, a metre at a time, with every stop on it.
  const flat = need("road_spline").getExtras().points;
  assert.ok(Array.isArray(flat) && flat.length >= 300, `${path}: road_spline has no points.`);
  const pts = [];
  for (let i = 0; i + 2 < flat.length; i += 3) pts.push([flat[i], flat[i + 1], flat[i + 2]]);
  for (let i = 1; i < pts.length; i++) {
    const step = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]);
    assert.ok(step < 2.5, `${path}: the road jumps ${step.toFixed(1)} m at point ${i}.`);
  }
  const nearest = (p) => Math.min(...pts.map((q) => Math.hypot(q[0] - p[0], q[2] - p[2])));
  const bay = at("anchor_garage_bay");
  const end = pts[pts.length - 1];
  assert.ok(Math.hypot(end[0] - bay[0], end[2] - bay[2]) < 0.5, `${path}: the road does not reach anchor_garage_bay.`);
  for (const name of ["anchor_curb_hero", "anchor_curb_hero_portrait", "car_plaza", "car_corpo_a", "car_corpo_b", "car_rooftop"]) {
    assert.ok(nearest(at(name)) < 1.5, `${path}: ${name} is ${nearest(at(name)).toFixed(1)} m off the road.`);
  }
  const curb = at("anchor_curb_hero");
  assert.ok(Math.hypot(pts[0][0] - curb[0], pts[0][2] - curb[2]) < 0.5, `${path}: the road does not start at the hero's curb.`);

  // Textures.
  for (const texture of root.listTextures()) {
    const meta = await sharp(Buffer.from(texture.getImage())).metadata();
    assert.ok(Math.max(meta.width, meta.height) <= MAX_TEXTURE, `${path}: texture ${texture.getName()} is ${meta.width}x${meta.height}.`);
  }
  let triangles = 0;
  for (const mesh of root.listMeshes()) for (const prim of mesh.listPrimitives()) triangles += (prim.getIndices()?.getCount() ?? 0) / 3;
  report.push(`${tier} ${(bytes / 1e6).toFixed(2)} MB, ${root.listMeshes().length} meshes, ${triangles.toLocaleString()} triangles, ${root.listTextures().length} textures, road ${pts.length} points`);
}

// ---- free roam's map ----------------------------------------------------------
// Made again from the city as it is, it is the file the site ships, to the byte.
const { bytes: navNow } = await bakeNav();
assert.ok(gunzipSync(readFileSync(NAV_FILE)).equals(navNow), `${NAV_FILE} is stale: the city has changed since it was made. Run node scripts/bake-nav.mjs.`);

// ---- the logos -------------------------------------------------------------------
// Every tower carries its organisation's mark from the atlas.
for (const e of experiences) {
  const mark = data.assets.worldLogos?.marks?.[e.slug];
  assert.ok(mark && mark.rect.length === 4 && mark.aspect > 0, `No logo in the atlas for ${e.slug}: run npm run world:assets.`);
}

// ---- the billboard ------------------------------------------------------------
assert.equal(boards.length, featuredProjects.length, "One board entry per featured project.");
for (const b of boards) {
  assert.ok(b.art?.webp?.[1024] || b.art?.src, `${b.slug} has no key art for the billboard.`);
}

// ---- the shared-world garage handoff ---------------------------------------
// Every station has a complete pose and a matching hold. check:garage
// additionally evaluates the continuous paths, doorway and interruptions.
assert.deepEqual(GARAGE_STATIONS.map((station) => station.id), ["arrival", "s4", "s4-bay", "s6", "s6-bay", "shop"]);
for (const station of GARAGE_STATIONS) {
  assert.ok(GARAGE_POSES[station.pose]?.wide && GARAGE_POSES[station.pose]?.portrait, `Missing paired pose for ${station.id}`);
  assert.ok(GARAGE_TIMELINE.some((stretch) => stretch.hold === station.pose), `Missing hold for ${station.id}`);
}

console.log(`World OK. ${sections.length} shots, ${towers.length} towers, ${boards.length} boards; ${report.join("; ")}.`);
