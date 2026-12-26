// test/home-cars.test.mjs: the homepage's cars as they are packed
// (scripts/pack-cars.mjs), against the models they were packed from.
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import sharp from "sharp";
import { S4_FINISH, checkMaterial, loadS4, loadS6, pack } from "../scripts/pack-cars.mjs";
import { INSPECT_RIG, groupParts, underHood } from "../src/three/car/slim.js";
import { mergeMeshes } from "../src/world/merge.js";
import { readMeshes, readPieces, readRig, readSections } from "../src/three/teardown/cars.js";
import { TONES } from "../src/three/teardown/finish.js";
import { BURST, takeApart } from "../src/three/teardown/pieces.js";

const file = readFileSync(new URL("../src/assets/front/cars.bin.gz", import.meta.url));

/** A response with `bytes`, a few at a time. */
const reply = (bytes, step = 40000) =>
  Promise.resolve({
    ok: true,
    url: "cars.bin.gz",
    body: new ReadableStream({
      start(to) {
        for (let at = 0; at < bytes.length; at += step) to.enqueue(new Uint8Array(bytes.subarray(at, at + step)));
        to.close();
      },
    }),
  });

let sections;
before(async () => {
  sections = await Promise.all(readSections(reply(file), 3));
});

const meshesOf = (section) => [...readMeshes(section)].filter(Boolean);

// What the page drew before the cars were packed: `groups` merged in the
// browser, each vertex with its material's numbers, or `finish` on a plain one.
function merged(car, options, only = () => true, finish = null) {
  const { painted, groups } = groupParts(car, options);
  return [...[...painted.values()].map((g) => ({ ...g, plain: true })), ...groups.values()]
    .map(({ owner, meshes, plain }) => ({ owner, plain, meshes: meshes.filter((m) => only(m)) }))
    .filter(({ meshes }) => meshes.length)
    .map(({ owner, meshes, plain }) => ({
      owner: owner === car ? null : owner.name,
      material: plain ? null : meshes[0].material.name,
      fin: Boolean(meshes[0].material.userData.fin),
      geometry: mergeMeshes(meshes, owner, ["position", "normal"]),
      tones: meshes.flatMap(({ geometry, material: m }) => Array.from({ length: geometry.attributes.position.count }, () => [...m.color.toArray(), ...(plain && finish ? finish : [m.roughness, m.metalness, m.clearcoat])])),
    }));
}

// Every triangle as its three corners, wherever they are in the arrays and
// whichever is first, so two orders of the same mesh are the same.
function triangles({ geometry, tones }) {
  const { position, normal } = geometry.attributes;
  const out = [];
  for (let i = 0; i < geometry.index.count; i += 3) {
    const corners = [0, 1, 2].map((k) => {
      const v = geometry.index.getX(i + k);
      return [...[0, 1, 2].map((c) => position.array[v * 3 + c]), ...[0, 1, 2].map((c) => normal.array[v * 3 + c]), ...tones(v)];
    });
    out.push(corners);
  }
  return out;
}

function same(section, wanted) {
  const got = meshesOf(section);
  assert.equal(got.length, wanted.length);
  got.forEach(({ node, look, geometry }) => {
    const want = wanted.find((w) => w.owner === node && w.material === (section.head.materials[look]?.name ?? null) && w.fin === Boolean(section.head.materials[look]?.fin));
    assert.ok(want, `${node} has ${section.head.materials[look]?.name ?? "paint"}`);
    assert.equal(geometry.index.count, want.geometry.index.count);
    const a = triangles({ geometry, tones: (v) => section.head.tones[geometry.attributes.tone.array[v]] });
    const b = triangles({ geometry: want.geometry, tones: (v) => want.tones[v] });
    a.forEach((corners, t) => {
      // meshoptimizer may start a triangle at another of its corners.
      const off = Math.min(...[0, 1, 2].map((turn) => Math.max(...corners.flatMap((corner, k) => corner.map((x, c) => Math.abs(x - b[t][(k + turn) % 3][c]))))));
      assert.ok(off < 2e-6, `${node}, triangle ${t}: ${off} from the model's`);
    });
  });
}

test("the S4 comes apart into the model's own triangles, to a few thousandths of a millimetre", async () => {
  const { car } = await loadS4();
  const pieces = takeApart(car);
  same(sections[0], merged(car, { rig: Object.values(pieces).map((p) => p.node.name), keepUnderHood: true }, undefined, S4_FINISH));
  const packed = readPieces(sections[0]);
  assert.deepEqual(Object.keys(packed), Object.keys(pieces));
  for (const [name, { home, size }] of Object.entries(pieces)) {
    assert.ok(packed[name].home.distanceTo(home) < 1e-6, `${name} is where it was`);
    assert.ok(packed[name].size.distanceTo(size) < 1e-6, `${name} is the size it was`);
    assert.ok(BURST[name], `${name} has somewhere to go`);
  }
});

test("the S6 is the model's, what its shut hood hides in a section of its own", async () => {
  const { car } = await loadS6();
  same(sections[1], merged(car, { rig: INSPECT_RIG, keepUnderHood: true }, (m) => !underHood(m, car)));
  same(sections[2], merged(car, { rig: INSPECT_RIG, keepUnderHood: true }, (m) => underHood(m, car)));
});

test("the S6's hood and wheels are where the model's are, and its hood opens", async () => {
  const { car: model } = await loadS6();
  const { car, nodes } = readRig(sections[1]);
  car.updateMatrixWorld(true);
  model.updateMatrixWorld(true);
  const [a, b] = [new THREE.Vector3(), new THREE.Vector3()];
  for (const [name, node] of nodes) {
    if (!name || /strut_(tube|rod)/.test(name)) continue;
    assert.ok(node.getWorldPosition(a).distanceTo(model.getObjectByName(name).getWorldPosition(b)) < 1e-6, name);
  }
  car.userData.setHoodProgress(1);
  assert.ok(nodes.get("hood_strut_mount").getWorldPosition(a).y > 1.1);
});

// Whatever else is in the file: where its pictures go and the pictures, what is
// lit, the lamps, the panels. As they are drawn, since how small a run of
// numbers packs, and so the way it is written, is the machine's.
test("the file is what the packer makes of the models as they are", async () => {
  const fresh = await Promise.all(readSections(reply(Buffer.concat(await pack())), 3));
  const said = ({ head: { parts, starts, pictures, ...rest } }) => ({ ...rest, pictures: pictures.map(({ repeat }) => repeat) });
  const texels = async ({ head, bytes }) => {
    let at = head.starts.pictures;
    const all = [];
    for (const { bytes: size } of head.pictures) all.push(await sharp(bytes.slice(at, (at += size))).raw().toBuffer());
    return all;
  };
  const equal = (a, b, what) => assert.ok(Buffer.from(a.buffer, a.byteOffset, a.byteLength).equals(Buffer.from(b.buffer, b.byteOffset, b.byteLength)), `${what}: run npm run home:cars`);
  for (const [i, section] of sections.entries()) {
    assert.deepEqual(said(fresh[i]), said(section), "run npm run home:cars");
    const [a, b] = [meshesOf(fresh[i]), meshesOf(section)];
    a.forEach(({ node, geometry }, n) => {
      assert.deepEqual(Object.keys(geometry.attributes), Object.keys(b[n].geometry.attributes));
      for (const [name, { array }] of Object.entries(geometry.attributes)) equal(array, b[n].geometry.attributes[name].array, `${node}'s ${name}`);
      equal(geometry.index.array, b[n].geometry.index.array, `${node}'s triangles`);
    });
    const [p, q] = [await texels(fresh[i]), await texels(section)];
    p.forEach((picture, n) => equal(picture, q[n], `picture ${n}`));
  }
  const panels = ({ head, bytes }) => bytes.subarray(head.starts.panels, head.starts.panels + head.grid * 4 * 3);
  equal(panels(fresh[2]), panels(sections[2]), "the panels");
});

test("a material with something the file has no place for is not lost without a word", () => {
  const material = (more) => new THREE.MeshPhysicalMaterial({ name: "made up", side: THREE.DoubleSide, ...more });
  checkMaterial(material({ color: 0x123456, roughness: 0.3, opacity: 0.4, transparent: true }));
  checkMaterial(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }));
  for (const more of [{ alphaTest: 0.5 }, { roughnessMap: new THREE.Texture() }, { sheen: 1 }, { vertexColors: true }, { side: THREE.FrontSide }]) assert.throws(() => checkMaterial(material(more)), /made up/);
});

test("a car's tones fit the list its shader has", () => {
  for (const { head } of sections) assert.ok(head.tones.length <= TONES);
});

test("a section is ready while the ones after it are still coming", async () => {
  let more;
  const half = new ReadableStream({
    start(to) {
      to.enqueue(new Uint8Array(file.subarray(0, file.length / 2 + 30000)));
      more = to;
    },
  });
  const [first, second] = readSections(Promise.resolve({ ok: true, url: "cars.bin.gz", body: half }), 3);
  assert.equal((await first).head.pieces.length, sections[0].head.pieces.length);
  more.error(new Error("the line went"));
  await assert.rejects(second);
});

test("a file cut short, or not there, is said to be", async () => {
  await assert.rejects(readSections(reply(file.subarray(0, 200000)), 3)[1]);
  await assert.rejects(readSections(Promise.resolve({ ok: false, status: 404, url: "cars.bin.gz" }), 3)[0], /404/);
});
