// scripts/pack-cars.mjs: the homepage's two cars, as the homepage draws them.
//
// The models (public/models/) are cars: some 230 parts, each its own mesh and
// material, which the playground's scenes make what they need of. The homepage
// needs the S4 cut into the pieces it comes apart into, both cars in as few
// draws as will do, and all of it before a reader starts to scroll. So that
// is done here, once, with the site's own code (src/three/teardown/pieces.js,
// src/three/car/slim.js), and written down as it comes out: every vertex and
// every direction the models have, to the bit, in the order the page wants
// them (src/three/teardown/pack.js says how).
//
//   npm run home:cars        writes src/assets/front/cars.bin.gz
//
// One file, read as it comes: the S4, then the S6, then what neither shows
// at first, the S6's engine bay and the panels that become screens.
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { INSPECT_RIG, groupParts, underHood } from "../src/three/car/slim.js";
import { readTriangles } from "../src/three/teardown/pack.js";
import { PANELS, sample } from "../src/three/teardown/panel.js";
import { takeApart } from "../src/three/teardown/pieces.js";

const OUT = new URL("../src/assets/front/cars.bin.gz", import.meta.url);

// The paint's shine here, where the light is a flat page's.
const SHINE = { S4_metallic_grey: 0.16, S6_Quartz_Gray_paint: 0.18 };

// The S4's plain parts are all of one finish on the homepage, lacquered bare
// metal in each one's own colour: tyres, cabin and engine shine like the
// panels do. It is the look the page was made with, so it is kept, though the
// model has a roughness of its own for each (the S6 is drawn with its own).
export const S4_FINISH = [1, 1, 1];

/** The model as it is loaded in the browser, its pictures aside, with each
 *  picture's own bytes by its texture. From the packed file, which is the one
 *  every scene loads: the plain S4 beside it has other pictures. */
export async function load(name) {
  // The loader's own, in a browser.
  globalThis.self ??= globalThis;
  globalThis.createImageBitmap ??= async () => ({ width: 1, height: 1, close() {} });
  const file = gunzipSync(readFileSync(new URL(`../public/models/${name}.glb.gz`, import.meta.url)));
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), "");
  const long = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + long));
  const pictureOf = (texture) => {
    const { source: plain, extensions } = json.textures[gltf.parser.associations.get(texture).textures];
    const source = extensions?.EXT_texture_webp?.source ?? plain;
    const view = json.bufferViews[json.images[source].bufferView];
    const at = 28 + long + (view.byteOffset ?? 0);
    return file.subarray(at, at + view.byteLength);
  };
  return { car: gltf.scene, pictureOf };
}

/** What the homepage changes of the models' materials. */
export function dress(car) {
  car.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    const name = m.name.replace(/\.\d+$/, "");
    if (SHINE[name] !== undefined) m.roughness = SHINE[name];
    // (Darker by this much for each part made of it.)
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
}

// --- Writing it down ------------------------------------------------------

const zig = (n) => ((n << 1) ^ (n >> 31)) >>> 0;
const packed = (bytes) => gzipSync(bytes, { level: 9 }).length;

// Every direction the models' normals can be, by the pair of bytes it was
// folded into (meshoptimizer's OCTAHEDRAL filter).
const folded = new Map();
for (let u = -127; u <= 127; u++)
  for (let v = -127; v <= 127; v++) {
    let x = u / 127;
    let y = v / 127;
    const z = 1 - Math.abs(x) - Math.abs(y);
    const fold = Math.max(-z, 0);
    x -= x >= 0 ? fold : -fold;
    y -= y >= 0 ? fold : -fold;
    const h = 127 / Math.sqrt(x * x + y * y + z * z);
    const key = [x, y, z].map((n) => Math.round(n * h)).join();
    if (!folded.has(key)) folded.set(key, [u, v]);
  }

/** An attribute's numbers as they are stored. */
function stored(attribute) {
  const { count, itemSize } = attribute;
  const source = attribute.isInterleavedBufferAttribute ? attribute.data.array : attribute.array;
  const stride = attribute.isInterleavedBufferAttribute ? attribute.data.stride : itemSize;
  const offset = attribute.isInterleavedBufferAttribute ? attribute.offset : 0;
  const out = new source.constructor(count * itemSize);
  for (let i = 0; i < count; i++) for (let k = 0; k < itemSize; k++) out[i * itemSize + k] = source[i * stride + offset + k];
  return out;
}

// Each number as how far it is from the one guessed for it, the low bytes of
// all of them and then the next bytes up.
function planes(values, vertices, size, wide, guess) {
  const out = new Uint8Array(vertices * size * wide);
  for (let v = 0; v < vertices; v++)
    for (let k = 0; k < size; k++) {
      const off = values[v * size + k] - guess(v, k);
      const n = zig(wide === 1 ? (off << 24) >> 24 : off);
      for (let w = 0; w < wide; w++) out[(w * size + k) * vertices + v] = (n >>> (8 * w)) & 255;
    }
  return out;
}

/** The smaller of the two ways to guess, and which. */
const least = (ways) => ways.map((bytes, kind) => ({ bytes, kind, size: packed(bytes) })).sort((a, b) => a.size - b.size)[0];

/** `mesh`, in the space of `owner`: its triangles, its corners and which way
 *  they face, and the matrix that puts them there. */
function writePart(mesh, owner, pictured) {
  const { index, attributes } = mesh.geometry;
  const [position, normal] = [stored(attributes.position), stored(attributes.normal)];
  // In the order the triangles meet them.
  const place = new Int32Array(attributes.position.count).fill(-1);
  const triangles = new Uint32Array(index.count);
  let vertices = 0;
  for (let i = 0; i < index.count; i++) {
    const v = index.getX(i);
    if (place[v] < 0) place[v] = vertices++;
    triangles[i] = place[v];
  }
  const codes = new Uint8Array(MeshoptEncoder.encodeIndexBuffer(new Uint8Array(triangles.buffer), triangles.length, 4));
  const { from } = readTriangles(codes, triangles.length, vertices);
  const corners = new Int32Array(vertices * 3);
  const facing = new Int8Array(vertices * 2);
  // Where its picture is on it: shares of 65535 as stored, or, for one that
  // repeats, of 16384, a 256th of a texel of the 64 those have, which is as
  // finely as a graphics card reads one.
  let spread = pictured ? stored(attributes.uv) : null;
  const repeats = spread instanceof Float32Array;
  if (repeats) spread = Int32Array.from(spread, (n) => Math.round(n * 16384));
  else if (spread && !(spread instanceof Uint16Array && attributes.uv.normalized)) throw new Error(`${mesh.name}: a picture's place not stored as the models store it`);
  const uv = pictured ? new Int32Array(vertices * 2) : null;
  place.forEach((to, v) => {
    if (to < 0) return;
    corners.set(position.subarray(v * 3, v * 3 + 3), to * 3);
    const pair = folded.get(normal.subarray(v * 3, v * 3 + 3).join());
    if (!pair) throw new Error(`${mesh.name}: a normal no pair of bytes unfolds to`);
    facing.set(pair, to * 2);
    if (uv) uv.set(spread.subarray(v * 2, v * 2 + 2), to * 2);
  });
  const before = (values, size) => (v, k) => (v > 0 ? values[(v - 1) * size + k] : 0);
  const across = (values, size) => (v, k) => {
    const [a, b, c] = from.subarray(v * 3, v * 3 + 3);
    return a < 0 ? before(values, size)(v, k) : values[a * size + k] + values[b * size + k] - values[c * size + k];
  };
  const between = (values, size) => (v, k) => {
    const [a, b] = from.subarray(v * 3, v * 3 + 2);
    return a < 0 ? before(values, size)(v, k) : (values[a * size + k] + values[b * size + k]) >> 1;
  };
  // Each point once, and for each vertex, which.
  const ids = new Map();
  const first = [];
  const id = new Int32Array(vertices);
  const fresh = new Uint8Array(vertices);
  for (let v = 0; v < vertices; v++) {
    const key = corners.subarray(v * 3, v * 3 + 3).join();
    fresh[v] = ids.has(key) ? 0 : 1;
    if (fresh[v]) {
      ids.set(key, first.length);
      first.push(v);
    }
    id[v] = ids.get(key);
  }
  const ways = [
    (() => {
      let met = 0;
      return Int32Array.from(id, (n, v) => (fresh[v] ? (met++, 0) : met - n));
    })(),
    Int32Array.from(id, (n, v) => (fresh[v] ? 0 : zig(n - (v > 0 ? id[v - 1] : 0)) + 1)),
  ];
  const which = least(ways.map((far) => {
    if (far.some((n) => n > 65535)) throw new Error(`${mesh.name}: a shared point too far back`);
    const out = new Uint8Array(vertices * 2);
    far.forEach((n, v) => {
      out[v] = n & 255;
      out[vertices + v] = n >> 8;
    });
    return out;
  }));
  const points = Int32Array.from(first.flatMap((v) => [...corners.subarray(v * 3, v * 3 + 3)]));
  const at = least([
    planes(points, first.length, 3, 3, before(points, 3)),
    planes(points, first.length, 3, 3, (i, k) => (from[first[i] * 3] < 0 ? before(points, 3)(i, k) : across(corners, 3)(first[i], k))),
  ]);
  const on = uv && least([before, across].map((guess) => planes(uv, vertices, 2, 3, guess(uv, 2))));
  const way = least([before, between].map((guess) => planes(facing, vertices, 2, 1, guess(facing, 2))));

  const matrix = owner.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  // The numbers are shares of 32767 of the model's own unit.
  const [x, y, z] = [0, 4, 8].map((c) => new THREE.Vector3().fromArray(matrix.elements, c).divideScalar(32767));
  const turned = new THREE.Matrix3().getNormalMatrix(matrix);
  const size = Math.hypot(...turned.elements.slice(0, 3));
  const turn = turned.elements.map((n) => n / size);
  const straight = turn.every((n, i) => Math.abs(n - (i % 4 ? 0 : 1)) < 1e-6);
  if (!(attributes.position.normalized && position instanceof Int16Array && normal instanceof Int8Array)) throw new Error(`${mesh.name}: not stored as the models store it`);
  return {
    vertices,
    indices: triangles.length,
    codes,
    points: first.length,
    which,
    at,
    way,
    on,
    repeats,
    straight,
    matrix: [...x, ...y, ...z, matrix.elements[12], matrix.elements[13], matrix.elements[14]],
    turn: straight ? [] : turn,
  };
}

// What of a material the file has a place for. (`side` is glass's own affair:
// both of them, whatever it is on.)
const WRITTEN = new Set(["color", "roughness", "metalness", "_clearcoat", "clearcoatRoughness", "transparent", "opacity", "depthWrite", "emissive", "emissiveIntensity", "map", "emissiveMap", "normalMap", "normalScale"]);
const MARKS = new Set(["uuid", "type", "name", "userData", "version", "defines", "side"]);
const PLAIN = new THREE.MeshPhysicalMaterial();
/** Throws if `m` has anything else that would show: it would be lost. */
export function checkMaterial(m) {
  if (m.side !== THREE.DoubleSide) throw new Error(`${m.name}: drawn from one side, and all of them are drawn from both here`);
  for (const key of Object.keys(PLAIN)) {
    if (WRITTEN.has(key) || MARKS.has(key) || m[key] === undefined) continue;
    const [has, plain] = [m[key], PLAIN[key]];
    // (How a bumpy lacquer is scaled says nothing without one.)
    const same = plain?.equals ? plain.equals(has) || key === "clearcoatNormalScale" : Array.isArray(plain) ? String(plain) === String(has) : plain === has;
    if (!same) throw new Error(`${m.name}: it has a ${key}, which the file has no place for`);
  }
}

const round = (n, by = 1e6) => Math.round(n * by) / by;
const rgb = (color) => color.toArray().map((n) => round(n));

/** A run of bytes for the file, and where in it each thing went. */
function shelf() {
  const kinds = {};
  return {
    put(kind, bytes) {
      (kinds[kind] ??= []).push(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength));
    },
    // Each kind whole, one after another, and each from a multiple of eight,
    // where the longest numbers have to start.
    close() {
      const starts = {};
      const all = [];
      let at = 0;
      for (const [kind, list] of Object.entries(kinds)) {
        starts[kind] = at;
        for (const bytes of list) at += bytes.length;
        const pad = (8 - (at % 8)) % 8;
        at += pad;
        all.push(...list, new Uint8Array(pad));
      }
      return { starts, bytes: Buffer.concat(all) };
    },
  };
}

/** One section of the file: `head` as JSON, then `bytes`. */
function section(head, bytes) {
  let text = JSON.stringify(head);
  text += " ".repeat((4 - (Buffer.byteLength(text) % 4)) % 4);
  const sizes = Buffer.alloc(8);
  sizes.writeUInt32LE(Buffer.byteLength(text), 0);
  sizes.writeUInt32LE(bytes.length, 4);
  return Buffer.concat([sizes, Buffer.from(text), bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4)]);
}

// A picture's own texels wherever a part of the car is, and a few round it for
// when it is drawn small. The rest is never on the car, and is made flat: each
// block of it one colour, its own average, which leaves the smaller sizes as
// they were.
const MARGIN = 4;
const BLOCK = 8;
async function writePicture(bytes, meshes) {
  const { data, info } = await sharp(bytes).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const used = new Uint8Array(width * height);
  let repeats = false;
  for (const { geometry } of meshes) {
    const { uv } = geometry.attributes;
    for (let i = 0; i < geometry.index.count; i += 3) {
      const at = [0, 1, 2].map((k) => [uv.getX(geometry.index.getX(i + k)) * width, uv.getY(geometry.index.getX(i + k)) * height]);
      const [xs, ys] = [0, 1].map((k) => at.map((p) => p[k]));
      if (Math.min(...xs) < -1 || Math.max(...xs) > width + 1 || Math.min(...ys) < -1 || Math.max(...ys) > height + 1) repeats = true;
      // Within MARGIN of the triangle: inside each of its edges moved out.
      const edges = [0, 1, 2].map((k) => {
        const [ax, ay] = at[k];
        const [bx, by] = at[(k + 1) % 3];
        const long = Math.hypot(bx - ax, by - ay) || 1;
        return [(by - ay) / long, (ax - bx) / long, ax, ay];
      });
      const way = Math.sign((at[1][0] - at[0][0]) * (at[2][1] - at[0][1]) - (at[1][1] - at[0][1]) * (at[2][0] - at[0][0])) || 1;
      for (let y = Math.max(0, Math.floor(Math.min(...ys)) - MARGIN); y < Math.min(height, Math.ceil(Math.max(...ys)) + MARGIN); y++)
        for (let x = Math.max(0, Math.floor(Math.min(...xs)) - MARGIN); x < Math.min(width, Math.ceil(Math.max(...xs)) + MARGIN); x++)
          if (edges.every(([nx, ny, ax, ay]) => ((x + 0.5 - ax) * nx + (y + 0.5 - ay) * ny) * way <= MARGIN)) used[y * width + x] = 1;
    }
  }
  if (!repeats)
    for (let by = 0; by < height; by += BLOCK)
      for (let bx = 0; bx < width; bx += BLOCK) {
        const spare = [];
        for (let y = by; y < by + BLOCK; y++) for (let x = bx; x < bx + BLOCK; x++) if (!used[y * width + x]) spare.push((y * width + x) * 3);
        for (let k = 0; k < 3; k++) {
          const mean = Math.round(spare.reduce((sum, i) => sum + data[i + k], 0) / spare.length);
          for (const i of spare) data[i + k] = mean;
        }
      }
  const kept = await sharp(data, { raw: { width, height, channels: 3 } }).webp({ lossless: true, effort: 6 }).toBuffer();
  // Some of the models' own are smaller as they are.
  const webp = bytes.subarray(8, 12).toString() === "WEBP";
  return webp && bytes.length < kept.length ? bytes : kept;
}

/**
 * `groups` of a car's parts (slim.js, groupParts), each `{ owner, meshes,
 * material }`, `material` null for the plain ones, which are told apart by
 * their tone. `finish` is what the plain ones all have instead of their own
 * roughness, metalness and clearcoat.
 */
async function writeMeshes(head, store, car, groups, pictureOf, finish = null) {
  head.tones = [];
  head.materials = [];
  head.meshes = [];
  head.pictures = [];
  const tones = new Map();
  const toneOf = (m, plain) => {
    const tone = [...rgb(m.color), ...(plain && finish ? finish : [round(m.roughness), round(m.metalness), round(m.clearcoat ?? 0)])];
    const key = tone.join();
    if (!tones.has(key)) {
      tones.set(key, head.tones.length);
      head.tones.push(tone);
    }
    return tones.get(key);
  };
  const pictures = new Map();
  const wearing = (texture) => groups.filter(({ material: m }) => m && [m.map, m.emissiveMap, m.normalMap].includes(texture)).flatMap(({ meshes }) => meshes);
  const pictured = async (texture, all) => {
    if (!texture) return undefined;
    const bytes = pictureOf(texture);
    const key = bytes.toString("base64");
    if (!pictures.has(key)) {
      pictures.set(key, head.pictures.length);
      const image = await writePicture(bytes, all);
      head.pictures.push({ bytes: image.length, repeat: texture.wrapS === THREE.RepeatWrapping });
      store.put("pictures", image);
    }
    return pictures.get(key);
  };
  // Every part that shows a picture, whichever material it is shown by.
  const sharing = (texture) => {
    const key = pictureOf(texture).toString("base64");
    const same = new Set();
    for (const { material: m } of groups) for (const t of m ? [m.map, m.emissiveMap, m.normalMap] : []) if (t && pictureOf(t).toString("base64") === key) same.add(t);
    return [...same].flatMap(wearing);
  };
  const materials = new Map();
  const written = new Map();
  for (const { owner, meshes, material } of groups) {
    let worn = -1;
    if (material) {
      if (!materials.has(material)) {
        const m = material;
        const lit = m.emissive.getHex() > 0 || Boolean(m.emissiveMap);
        materials.set(m, head.materials.length);
        head.materials.push({
          name: m.name,
          clearcoatRoughness: round(m.clearcoatRoughness ?? 0),
          ...(m.transparent && { opacity: round(m.opacity), depthWrite: m.depthWrite }),
          ...(lit && { emissive: rgb(m.emissive), emissiveIntensity: round(m.emissiveIntensity) }),
          map: await pictured(m.map, m.map && sharing(m.map)),
          emissiveMap: await pictured(m.emissiveMap, m.emissiveMap && sharing(m.emissiveMap)),
          normalMap: await pictured(m.normalMap, m.normalMap && sharing(m.normalMap)),
          ...(m.normalMap && { normalScale: m.normalScale.toArray() }),
          ...(m.userData.fin && { fin: true }),
        });
      }
      worn = materials.get(material);
    }
    head.meshes.push([owner === car ? null : owner.name, worn, meshes.length]);
    const shows = Boolean(material && (material.map || material.emissiveMap || material.normalMap));
    for (const mesh of meshes) {
      checkMaterial(mesh.material);
      const part = writePart(mesh, owner, shows);
      store.put("matrices", new Float64Array([...part.matrix, ...part.turn]));
      // One that is the same as another, somewhere else, is written once.
      const key = `${mesh.geometry.uuid} ${shows}`;
      const twin = written.get(key) ?? -1;
      if (twin < 0) {
        written.set(key, head.parts.length);
        store.put("codes", part.codes);
        store.put("which", part.which.bytes);
        store.put("at", part.at.bytes);
        store.put("way", part.way.bytes);
        if (part.on) store.put("on", part.on.bytes);
      }
      head.parts.push([toneOf(mesh.material, !material), part.straight ? 0 : 1, twin, ...(twin < 0 ? [part.vertices, part.indices, part.codes.length, part.points, part.which.kind, part.at.kind, part.way.kind, part.on?.kind ?? -1, part.repeats ? 1 : 0] : [])]);
    }
  }
}

// Where two parts are in the very same place the one drawn last shows, and
// they are drawn in the order their materials were made: the model's own, and
// then the paint. `order` is the model's.
const groupsOf = ({ painted, groups }, order) => [
  ...[...groups.values()]
    .map(({ owner, meshes }) => ({ owner, meshes, material: meshes[0].material }))
    .sort((a, b) => order.indexOf(a.material) - order.indexOf(b.material)),
  ...[...painted.values()].map(({ owner, meshes }) => ({ owner, meshes, material: null })),
];
const orderOf = (car) => {
  const order = new Set();
  car.traverse((o) => o.isMesh && order.add(o.material));
  // (Made after the rest of them.)
  return [...order].sort((a, b) => Boolean(a.userData.fin) - Boolean(b.userData.fin));
};
const vector = (v) => v.toArray().map((n) => round(n, 1e7));

/** The model of the S4, dressed, the meshes that are only its rig's gone. */
export async function loadS4() {
  const { car, pictureOf } = await load("ali-s4");
  for (const child of [...car.children]) if (!child.getObjectByName("body")) child.removeFromParent();
  dress(car);
  // The diffuser's fins stand edge on to whoever is right behind the car,
  // four wires under its bumper, so from there they are left out (scene.js).
  let fin = null;
  car.traverse((o) => {
    if (!o.isMesh || !/^carbon_diffuser_fin/.test(o.name)) return;
    fin ??= Object.assign(o.material.clone(), { userData: { fin: true } });
    o.material = fin;
  });
  return { car, pictureOf };
}

export async function loadS6() {
  const { car, pictureOf } = await load("ali-s6");
  dress(car);
  car.updateMatrixWorld(true);
  return { car, pictureOf };
}

async function packS4() {
  const { car, pictureOf } = await loadS4();
  const skins = {};
  car.traverse((o) => {
    if (!o.isMesh) return;
    const skin = /tinted_glass/.test(o.material.name) ? "tint" : /metallic_grey/.test(o.material.name) ? "paint" : null;
    if (skin) skins[skin] ??= o.material;
  });
  const order = orderOf(car);
  const pieces = takeApart(car);
  const head = { parts: [], pieces: Object.values(pieces).map(({ name, home, size }) => [name, vector(home), vector(size)]) };
  const store = shelf();
  await writeMeshes(head, store, car, groupsOf(groupParts(car, { rig: Object.values(pieces).map((p) => p.node.name), keepUnderHood: true }), order), pictureOf, S4_FINISH);
  const { starts, bytes } = store.close();
  const panels = PANELS.map(({ piece, from, right }) => sample(pieces[piece], new THREE.Vector3(...from), right));
  const skin = (m) => ({
    color: rgb(m.color),
    roughness: round(m.roughness),
    metalness: round(m.metalness),
    clearcoat: round(m.clearcoat),
    clearcoatRoughness: round(m.clearcoatRoughness),
    opacity: round(m.opacity),
  });
  return { section: section({ ...head, starts }, bytes), panels, skins: Object.fromEntries(Object.entries(skins).map(([name, m]) => [name, skin(m)])) };
}

async function packS6() {
  const { car, pictureOf } = await loadS6();
  const { body } = Object.fromEntries(["body"].map((name) => [name, car.getObjectByName(name)]));
  const lights = [["headlight_l", 1], ["headlight_r", 1], ["taillight_l", 0], ["taillight_r", 0]].map(([name, front]) => {
    const box = new THREE.Box3().setFromObject(car.getObjectByName(name));
    const at = box.getCenter(new THREE.Vector3());
    at.z = front ? box.max.z : box.min.z;
    return [front, vector(body.worldToLocal(at))];
  });
  // The nodes that move, and those over them.
  const kept = new Set();
  for (const name of INSPECT_RIG) for (let o = car.getObjectByName(name); o && o !== car; o = o.parent) kept.add(o);
  const nodes = [];
  car.traverse((o) => {
    if (!kept.has(o)) return;
    if (o.isMesh) throw new Error(`${o.name}: a node of the rig that is drawn itself`);
    nodes.push([o.name, kept.has(o.parent) ? o.parent.name : null, vector(o.position), vector(o.quaternion), vector(o.scale)]);
  });
  const groups = groupsOf(groupParts(car, { rig: INSPECT_RIG, keepUnderHood: true }), orderOf(car));
  // What the shut hood hides is in the file's last section.
  const split = (hidden) =>
    groups.map((g) => ({ ...g, meshes: g.meshes.filter((m) => underHood(m, car) === hidden) })).filter(({ meshes }) => meshes.length);
  const out = [];
  for (const hidden of [false, true]) {
    const head = { parts: [], ...(!hidden && { nodes, lights }) };
    const store = shelf();
    await writeMeshes(head, store, car, split(hidden), pictureOf);
    out.push({ head, store });
  }
  return { first: out[0], rest: out[1] };
}

export async function pack() {
  await MeshoptEncoder.ready;
  const s4 = await packS4();
  const s6 = await packS6();
  const close = ({ head, store }, more = {}) => {
    const { starts, bytes } = store.close();
    return section({ ...head, ...more, starts }, bytes);
  };
  for (const grid of s4.panels) s6.rest.store.put("panels", grid);
  const sections = [s4.section, close(s6.first), close(s6.rest, { skins: s4.skins, grid: s4.panels[0].length })];
  return sections;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const sections = await pack();
  const file = gzipSync(Buffer.concat(sections), { level: 9, memLevel: 9 });
  writeFileSync(OUT, file);
  const kb = (n) => `${Math.round(n / 1024)} KB`;
  console.log(`cars.bin.gz: ${kb(file.length)}. ${["S4", "S6", "the rest"].map((name, i) => `${name} ${kb(packed(sections[i]))}`).join(", ")}, packed; ${kb(sections.reduce((sum, s) => sum + s.length, 0))} unpacked.`);
}
