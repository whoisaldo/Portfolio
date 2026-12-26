// src/three/teardown/cars.js: the homepage's cars, out of the one file they
// come in (scripts/pack-cars.mjs).
//
// The file is read as it comes: the S4, then the S6, then the rest, each
// ready to be put together as soon as it is in, whatever is still on its way.
// What is in it is already as it is drawn, so putting a car together is
// filling its arrays, a part at a time.
import * as THREE from "three";
import { articulate } from "../car/rig.js";
import { readDirections, readNumbers, readPoints, readTriangles, unfold } from "./pack.js";
import { BURST } from "./pieces.js";

/** The bytes of a response as they come, unpacked. A host that says what a
 *  .gz file is has had the browser unpack it already. */
async function* unpacked(response, heard) {
  const reader = response.body.getReader();
  const read = async () => {
    const { done, value } = await reader.read();
    heard();
    return done ? null : value;
  };
  const first = await read();
  if (!first) return;
  if (first[0] !== 0x1f || first[1] !== 0x8b) {
    for (let bytes = first; bytes; bytes = await read()) yield bytes;
    return;
  }
  if (typeof DecompressionStream === "undefined") {
    const all = [];
    for (let bytes = first; bytes; bytes = await read()) all.push(bytes);
    const { gunzipSync } = await import("three/addons/libs/fflate.module.js");
    yield gunzipSync(new Uint8Array(await new Blob(all).arrayBuffer()));
    return;
  }
  const gunzip = new DecompressionStream("gzip");
  const writer = gunzip.writable.getWriter();
  const fed = (async () => {
    for (let bytes = first; bytes; bytes = await read()) await writer.write(bytes);
    await writer.close();
  })();
  // Heard of below: what reads the other end stops too.
  fed.catch((error) => writer.abort(error).catch(() => {}));
  const out = gunzip.readable.getReader();
  for (;;) {
    const { done, value } = await out.read();
    if (done) break;
    yield value;
  }
  await fed;
}

/**
 * The file's sections, `count` promises of `{ head, bytes }`, each settled as
 * soon as its own part of the file is in. `response` is a promise of it;
 * `heard` is called whenever something of it comes.
 */
export function readSections(response, count, heard = () => {}) {
  const settle = [];
  const sections = Array.from({ length: count }, () => new Promise((done, fail) => settle.push({ done, fail })));
  // One may be asked for after it has failed, or never.
  for (const section of sections) section.catch(() => {});
  (async () => {
    const reply = await response;
    if (!reply.ok) throw new Error(`${reply.url}: ${reply.status}`);
    let waiting = [];
    let long = 0;
    let n = 0;
    // The first `size` bytes of what is waiting, as one run of their own.
    const take = (size) => {
      const out = new Uint8Array(size);
      let at = 0;
      while (at < size) {
        const bytes = waiting[0];
        const some = bytes.subarray(0, size - at);
        out.set(some, at);
        at += some.length;
        if (some.length === bytes.length) waiting.shift();
        else waiting[0] = bytes.subarray(some.length);
      }
      long -= size;
      return out;
    };
    let sizes = null;
    for await (const bytes of unpacked(reply, heard)) {
      waiting.push(bytes);
      long += bytes.length;
      for (;;) {
        if (!sizes) {
          if (long < 8) break;
          sizes = new Uint32Array(take(8).buffer);
        }
        const [text, size] = sizes;
        const padded = size + ((4 - (size % 4)) % 4);
        if (long < text + padded) break;
        const head = JSON.parse(new TextDecoder().decode(take(text)));
        settle[n++]?.done({ head, bytes: take(padded) });
        sizes = null;
      }
    }
    if (n < count) throw new Error(`${reply.url}: ended after ${n} of its ${count} parts`);
  })().catch((error) => settle.forEach(({ fail }) => fail(error)));
  return sections;
}

/** The pictures on a car's parts, as textures: decoded off to one side. */
export async function readPictures({ head, bytes }) {
  let at = head.starts.pictures;
  return Promise.all(
    head.pictures.map(async ({ bytes: size, repeat }) => {
      const from = at;
      at += size;
      const blob = new Blob([bytes.subarray(from, from + size)], { type: "image/webp" });
      const texture = new THREE.Texture(await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" }));
      texture.flipY = false;
      if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.needsUpdate = true;
      texture.addEventListener("dispose", () => texture.image.close());
      return texture;
    }),
  );
}

const STRAIGHT = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/**
 * A section's meshes, each `{ node, look, geometry }`: the name of what
 * carries it, which of the section's materials it is in (-1 for none of its
 * own) and what it is. A generator, a part at a time (slices.js).
 */
export function* readMeshes({ head, bytes }) {
  const { starts, parts } = head;
  const at = { ...starts };
  const matrices = new Float64Array(bytes.buffer, bytes.byteOffset + starts.matrices, parts.reduce((n, [, turned]) => n + (turned ? 21 : 12), 0));
  let matrix = 0;
  // Only those that another part is the same as.
  const twins = new Set(parts.map(([, , twin]) => twin));
  const kept = new Map();
  const read = (part) => {
    const [, , , vertices, indices, codes, points, back, kind, way, on, repeats] = part;
    const { index, from } = readTriangles(bytes.subarray(at.codes, (at.codes += codes)), indices, vertices);
    const corners = readPoints(bytes, at.which, back, bytes, at.at, vertices, points, kind, from);
    at.which += vertices * 2;
    at.at += points * 9;
    const facing = readDirections(bytes, at.way, vertices, way, from);
    at.way += vertices * 2;
    let uv = null;
    if (on >= 0) {
      uv = Float32Array.from(readNumbers(bytes, at.on, vertices, 2, 3, on, from), (n) => n / (repeats ? 16384 : 65535));
      at.on += vertices * 6;
    }
    return { vertices, index, corners, facing, uv };
  };
  let next = 0;
  for (const [node, look, count] of head.meshes) {
    const own = parts.slice(next, next + count);
    const sizes = own.map(([, , twin, vertices, indices]) => (twin < 0 ? [vertices, indices] : [parts[twin][3], parts[twin][4]]));
    const [vertices, indices] = [0, 1].map((k) => sizes.reduce((sum, size) => sum + size[k], 0));
    const position = new Float32Array(vertices * 3);
    const normal = new Float32Array(vertices * 3);
    const tone = new Float32Array(vertices);
    const index = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
    let uv = null;
    let v = 0;
    let i = 0;
    for (const part of own) {
      yield;
      const [paint, turned, twin] = part;
      const mesh = twin < 0 ? read(part) : kept.get(twin);
      if (twins.has(next)) kept.set(next, mesh);
      next++;
      const m = matrices.subarray(matrix, matrix + 12);
      const turn = turned ? matrices.subarray(matrix + 12, matrix + 21) : STRAIGHT;
      matrix += turned ? 21 : 12;
      const { corners } = mesh;
      for (let k = 0; k < corners.length; k += 3) {
        const [x, y, z] = [corners[k], corners[k + 1], corners[k + 2]];
        const o = v * 3 + k;
        position[o] = m[0] * x + m[3] * y + m[6] * z + m[9];
        position[o + 1] = m[1] * x + m[4] * y + m[7] * z + m[10];
        position[o + 2] = m[2] * x + m[5] * y + m[8] * z + m[11];
      }
      unfold(mesh.facing, normal, v * 3, turn);
      tone.fill(paint, v, v + mesh.vertices);
      if (mesh.uv) (uv ??= new Float32Array(vertices * 2)).set(mesh.uv, v * 2);
      for (let k = 0; k < mesh.index.length; k++) index[i + k] = mesh.index[k] + v;
      v += mesh.vertices;
      i += mesh.index.length;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
    geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
    geometry.setAttribute("tone", new THREE.BufferAttribute(tone, 1));
    if (uv) geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    geometry.setIndex(new THREE.BufferAttribute(index, 1));
    geometry.computeBoundingSphere();
    yield { node, look, geometry };
  }
}

/** The S4's pieces, by name, whole and where they belong: each `{ name, node,
 *  home, size, to, turn, wait }` (pieces.js says where to). */
export function readPieces({ head }) {
  return Object.fromEntries(
    head.pieces.map(([name, home, size]) => {
      const node = new THREE.Object3D();
      node.name = `piece_${name}`;
      node.position.fromArray(home);
      const { to, turn = [0, 0, 0], wait } = BURST[name];
      return [name, { name, node, home: new THREE.Vector3(...home), size: new THREE.Vector3(...size), to: new THREE.Vector3(...to), turn: new THREE.Euler(...turn), wait }];
    }),
  );
}

/** The S6 with nothing on it yet: its nodes, and how they move (rig.js). */
export function readRig({ head }) {
  const car = new THREE.Group();
  const nodes = new Map([[null, car]]);
  for (const [name, over, position, quaternion, scale] of head.nodes) {
    const node = new THREE.Object3D();
    node.name = name;
    node.position.fromArray(position);
    node.quaternion.fromArray(quaternion);
    node.scale.fromArray(scale);
    nodes.get(over).add(node);
    nodes.set(name, node);
  }
  articulate(car, ["body", "hood_hinge", "wheel_fl", "wheel_fr", "wheel_rl", "wheel_rr"]);
  return { car, nodes };
}
