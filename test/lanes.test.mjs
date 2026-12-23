// The pavements' files (src/world/crowd.js, layLanes), laid from the city's
// own walks, props and people: nobody walks through a stall, a counter or
// anything else that stands there.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { MeshoptDecoder } from "meshoptimizer";
import { runnerImport } from "vite";
import { KABUKI_SOLIDS, KABUKI_STALLS, STALLS } from "../src/world/kabuki-places.js";
import { WORKS_SOLIDS } from "../src/world/works-places.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const file = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
const { module: { BUILT, footprints, layLanes, populate } } = await runnerImport(`${root}src/world/crowd.js`, { root, configFile: false, logLevel: "error" });

/** The walks and whoever a district stood somewhere, out of the city's file
 *  (as src/world/city.js unpacks them). */
async function builder() {
  await MeshoptDecoder.ready;
  const glb = file("public/scenes/world/world-high.glb");
  const size = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + size));
  const node = (name) => json.nodes.find((n) => n.name === name);
  const read = (i, Type) => {
    const { bufferView, byteOffset = 0, count } = json.accessors[i];
    const e = json.bufferViews[bufferView].extensions.EXT_meshopt_compression;
    const out = new Uint8Array(e.count * e.byteStride);
    const from = 28 + size + (e.byteOffset ?? 0);
    MeshoptDecoder.decodeGltfBuffer(out, e.count, e.byteStride, glb.subarray(from, from + e.byteLength), e.mode, e.filter);
    const all = new Type(out.buffer, byteOffset);
    return Array.from({ length: count }, (_, k) => all.subarray((k * e.byteStride) / 2, (k * e.byteStride) / 2 + 4));
  };
  const { _XZ, _YAP } = json.meshes[node("anchor_people").mesh].primitives[0].attributes;
  const yap = read(_YAP, Int16Array);
  const standers = read(_XZ, Uint16Array).flatMap(([a, b, c, d], i) => [(a + b * 65536 - 131072) / 100, yap[i][0] / 100, (c + d * 65536 - 131072) / 100, yap[i][1] / 1000, yap[i][2]]);
  return { walks: node("anchor_crowd").extras.walks, standers };
}

const { buffer, byteOffset, byteLength } = gunzipSync(file("public/scenes/world/props-high.bin.gz"));
const { solid, benches, rails } = footprints(buffer.slice(byteOffset, byteOffset + byteLength));
const people = populate({ phone: false, ...(await builder()), benches, rails, cel: true });
const FLOATS = 20;
const stood = Array.from({ length: people.standing }, (_, i) => people.data.subarray(i * FLOATS, i * FLOATS + 12)).filter((p) => p[10] > -0.5);
const things = [...solid, ...BUILT, ...stood.map(([x, z]) => ({ x, z, cos: 1, sin: 0, hx: 0.2, hz: 0.2 }))];
const POINTS = 512;
const lanes = layLanes(people.paves, people.rows + 1, things);

/** Every point of every file, but for the metre at either end of a walk,
 *  where they fade: [x, z]. */
const points = people.paves.flatMap(({ ref: { from, dir, len }, files }) => files.flatMap(({ row, u }) => Array.from({ length: POINTS }, (_, k) => {
  const a = ((k + 0.5) / POINTS) * len;
  const aside = u + (lanes[(row * POINTS + k) * 4] - 128) / 60;
  return a < 1 || a > len - 1 ? null : [from[0] + dir[0] * a + dir[1] * aside, from[1] + dir[1] * a - dir[0] * aside];
}).filter(Boolean)));

test("no walking file crosses a stall of the market, its stools or its keeper", () => {
  assert.equal(KABUKI_STALLS.length, STALLS.length);
  const market = points.filter(([x, z]) => Math.abs(x) < 14 && z < -318 && z > -386);
  assert.ok(market.length > 400);
  for (const [x, z] of market) for (const { min, max } of [...KABUKI_STALLS, ...KABUKI_SOLIDS]) assert.ok(!(x > min[0] && x < max[0] && z > min[2] && z < max[2]), `${x.toFixed(2)}, ${z.toFixed(2)}`);
});

test("nor the noodle stall of the works street, nor anything else that stands on a pavement", () => {
  for (const { min, max } of WORKS_SOLIDS) assert.ok(!points.some(([x, z]) => x > min[0] && x < max[0] && z > min[2] && z < max[2]), `${min}`);
  const near = new Map();
  const key = (x, z) => `${Math.floor(x / 4)},${Math.floor(z / 4)}`;
  for (const p of points) (near.get(key(...p)) ?? near.set(key(...p), []).get(key(...p))).push(p);
  for (const o of things) {
    const r = Math.hypot(o.hx, o.hz);
    for (let x = o.x - r - 4; x <= o.x + r + 4; x += 4) for (let z = o.z - r - 4; z <= o.z + r + 4; z += 4) for (const [a, b] of near.get(key(x, z)) ?? []) {
      const [dx, dz] = [a - o.x, b - o.z];
      const inside = Math.min(o.hx - Math.abs(dx * o.cos - dz * o.sin), o.hz - Math.abs(dx * o.sin + dz * o.cos));
      assert.ok(inside < 0.05, `through ${o.x.toFixed(1)}, ${o.z.toFixed(1)} at ${a.toFixed(2)}, ${b.toFixed(2)}`);
    }
  }
});

test("and nobody of the city's own stands in a stall", () => {
  for (const [x, z, ...rest] of stood) if (rest[9] < 1) for (const { min, max } of KABUKI_STALLS) assert.ok(!(x > min[0] && x < max[0] && z > min[2] && z < max[2]), `${x}, ${z}`);
});

test("two who walk abreast fall in, one behind the other, where they are pressed together", () => {
  let most = 0;
  for (const { files } of people.paves) for (const { row, second } of files) for (let k = 0; k < POINTS; k++) {
    const ahead = lanes[(row * POINTS + k) * 4 + 3] / 100;
    assert.ok(second || ahead === 0);
    most = Math.max(most, ahead);
  }
  assert.ok(most > 0.2 && most < 0.4, `${most}`);
});
