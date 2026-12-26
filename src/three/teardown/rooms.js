// src/three/teardown/rooms.js: the rooms the cars stand in, as light.
//
// A room's walls are its section's own ground, so the paint picks the page's
// colour up, under white panels for the highlights and black ones for the
// edges. What a material takes from it is the room seen more and more out of
// focus, the rougher it is.
//
// three's PMREMGenerator makes that, and this makes the same picture (its
// layout, its samples and its order), because of what its shaders cost to
// build. The one that blurs works its 256 samples out for every point, and
// Direct3D takes near half a second over it, with the page waiting. But the
// samples are the same for every point, turned to face it. So here they are
// worked out once, in numbers, and one short shader adds them up, for all
// three of the things three has a shader each for.
import * as THREE from "three";

// The sharpest picture's faces are this many points across, and its log.
const SIZE = 256;
const MOST = 8;
// The smallest that gets its own size, and how many more there are at that.
const LEAST = 4;
const EXTRA = 6;
const LEVELS = MOST - LEAST + 1 + EXTRA;
const WIDTH = 3 * SIZE;
const HEIGHT = 4 * SIZE;
// How far out of focus the sharpest is, in radians: two goes of a part each.
const SOFT = 0.02 / Math.SQRT2;
const SOFT_SAMPLES = 20;
const ROUGH_SAMPLES = 256;

const sizeOf = (level) => 2 ** Math.max(LEAST, MOST - level);

/** Each `[x, y, z, weight]`, z being straight on; the weights come to 1. */
function weighed(samples) {
  const sum = samples.reduce((all, [, , , weight]) => all + weight, 0);
  return samples.map(([x, y, z, weight]) => [x, y, z, weight / sum]);
}

/** Round about, thinning out as a bell curve does. */
export function softSamples() {
  const far = 3 * SOFT;
  const kept = 1 - Math.exp((-0.5 * far * far) / (SOFT * SOFT));
  return weighed(
    Array.from({ length: SOFT_SAMPLES }, (_, i) => {
      const out = SOFT * Math.sqrt(-2 * Math.log(1 - ((i + 0.5) / SOFT_SAMPLES) * kept));
      const round = i * 2.39996322973;
      return [Math.cos(round) * Math.sin(out), Math.sin(round) * Math.sin(out), Math.cos(out), Math.sin(out) / out];
    }),
  );
}

// The bits of `i` back to front, as a share of 1.
function mirrored(i) {
  let out = 0;
  for (let bit = 0; bit < 32; bit++) out = out * 2 + ((i >>> bit) & 1);
  return out / 2 ** 32;
}

/** Where a surface as rough as `level` sends what comes straight at it (GGX),
 *  from the level before, which is already as rough as that one. */
export function roughSamples(level) {
  const to = level / (LEVELS - 1);
  const from = (level - 1) / (LEVELS - 1);
  const alpha = (Math.sqrt(to * to - from * from) * to * 1.25) ** 2;
  return weighed(
    Array.from({ length: ROUGH_SAMPLES }, (_, i) => {
      const r = Math.sqrt(i / ROUGH_SAMPLES);
      const round = 2 * Math.PI * mirrored(i);
      const x = alpha * r * Math.cos(round);
      const y = alpha * r * Math.sin(round);
      const z = Math.sqrt(Math.max(0, 1 - r * r));
      const long = Math.hypot(x, y, z);
      const up = z / long;
      return [(2 * up * x) / long, (2 * up * y) / long, 2 * up * up - 1, Math.max(0, 2 * up * up - 1)];
    }),
  );
}

// The samples of each pass, a row each: as it is, soft, and each level's.
const AS_IT_IS = 0;
const SOFTER = 1;
const rowOf = (level) => level + 1;

function sampleTable() {
  const rows = [[[0, 0, 1, 1]], softSamples()];
  for (let level = 1; level < LEVELS; level++) rows.push(roughSamples(level));
  const data = new Float32Array(ROUGH_SAMPLES * rows.length * 4);
  rows.forEach((samples, row) => samples.forEach((s, i) => data.set(s, (row * ROUGH_SAMPLES + i) * 4)));
  const table = new THREE.DataTexture(data, ROUGH_SAMPLES, rows.length, THREE.RGBAFormat, THREE.FloatType);
  table.needsUpdate = true;
  return { table, counts: rows.map((samples) => samples.length) };
}

// Which way each point of a level's six faces looks: past the edge by a
// point, so each face has its neighbours' edges round it.
function faces(level) {
  const over = 1 / (sizeOf(level) - 2);
  const position = [];
  const look = [];
  const LOOKS = [(u, v) => [1, v, u], (u, v) => [-u, 1, -v], (u, v) => [-u, v, 1], (u, v) => [-1, v, -u], (u, v) => [-u, -1, v], (u, v) => [u, v, -1]];
  LOOKS.forEach((way, face) => {
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      position.push((((face % 3) + a) * 2) / 3 - 1, (face > 2 ? 0 : -1) + b, 0);
      look.push(...way((a ? 1 + over : -over) * 2 - 1, (b ? 1 + over : -over) * 2 - 1));
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("look", new THREE.Float32BufferAttribute(look, 3));
  return geometry;
}

const gather = {
  vertexShader: `
    attribute vec3 look;
    varying vec3 vLook;
    void main() { vLook = look; gl_Position = vec4(position, 1.0); }`,
  // `at` is three's bilinearCubeUV with no branches in it: which face `d` is
  // toward, and where on it, in the level `uFrom` of the picture.
  fragmentShader: `
    precision highp float;
    varying vec3 vLook;
    uniform sampler2D uPicture;
    uniform highp sampler2D uSamples;
    uniform int uRow, uCount;
    // The level read from: its faces' size, and where they start.
    uniform vec3 uFrom;
    vec3 at(vec3 d) {
      vec3 a = abs(d);
      float x = step(a.z, a.x) * step(a.y, a.x) * (1.0 - step(a.x, a.z)) * (1.0 - step(a.x, a.y));
      float z = (1.0 - x) * step(a.x, a.z) * (1.0 - step(a.z, a.y));
      float y = 1.0 - x - z;
      float side = dot(vec3(x, y, z), d);
      float s = side > 0.0 ? 1.0 : -1.0;
      vec2 uv = (x * vec2(s * d.z, d.y) + y * vec2(-d.x, -s * d.z) + z * vec2(-s * d.x, d.y)) / abs(side);
      uv = (0.5 * uv + 0.5) * (uFrom.x - 2.0) + 1.0 + vec2(y + 2.0 * z, 0.5 - 0.5 * s) * uFrom.x + uFrom.yz;
      return textureLod(uPicture, uv / vec2(${WIDTH}.0, ${HEIGHT}.0), 0.0).rgb;
    }
    void main() {
      vec3 n = normalize(vLook);
      vec3 t = normalize(cross(abs(n.z) < 0.999 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0), n));
      vec3 b = cross(n, t);
      vec3 sum = vec3(0.0);
      // How many is not said here, or the loop would be written out in full.
      for (int i = 0; i < uCount; i++) {
        vec4 s = texelFetch(uSamples, ivec2(i, uRow), 0);
        sum += s.w * at(s.x * t + s.y * b + s.z * n);
      }
      gl_FragColor = vec4(sum, 1.0);
    }`,
};

const FLAT = {
  vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: "uniform vec3 uColor; void main() { gl_FragColor = vec4(uColor, 1.0); }",
};

/** What is in the room of `ground`: sizes, colour, how bright, where, turned. */
function furniture(ground) {
  const flat = Math.PI / 2;
  if (ground === "ink") {
    return [
      [[40, 16, 40], 0xffffff, 0.04, [0, 6, 0]],
      [[9, 3.4], 0xf2f6ff, 2.3, [0, 7, 0], [flat, 0, 0]],
      [[16, 0.7], 0xffffff, 4.2, [-8, 3.6, 6], [0, -Math.PI / 4, 0]],
      [[16, 0.7], 0xffffff, 3.2, [8, 3.6, 6], [0, Math.PI / 4, 0]],
      [[26, 1.6], 0xfcee0a, 1.7, [0, 3.4, -12]],
      [[18, 0.8], 0xfcee0a, 1.1, [11, 1.2, -2], [0, flat, 0]],
      [[18, 0.8], 0xffffff, 1.3, [-11, 1.2, -2], [0, flat, 0]],
    ];
  }
  const volt = ground === "volt";
  return [
    // Grey paint in a wholly yellow room is olive, so the walls are only
    // tinted; the full colour comes up from the floor, along the sills.
    [[40, 16, 40], volt ? 0xc9c7b4 : 0xd8d6d0, volt ? 0.42 : 0.4, [0, 6, 0]],
    [[40, 40], volt ? 0xfcee0a : 0xeceae4, volt ? 0.13 : 0.5, [0, -1.9, 0], [flat, 0, 0]],
    [[12, 5], 0xffffff, 4.6, [0, 8, 0], [flat, 0, 0]],
    [[14, 1.1], 0xffffff, 6.5, [-9, 4, 6], [0, -Math.PI / 4, 0]],
    [[14, 1.1], 0xffffff, 5, [9, 4, 6], [0, Math.PI / 4, 0]],
    // Low in front, for the bumpers and the grilles' frames.
    ...(volt ? [[[12, 0.5], 0xffffff, 2.6, [0, 0.5, 13]]] : []),
    // The dark the bright room needs, for the car to have edges.
    [[30, 2.6], 0x000000, 0, [0, 1.2, 15]],
    [[30, 2.6], 0x000000, 0, [0, 1.2, -15]],
    [[30, 2.2], 0x000000, 0, [15, 1.4, 0], [0, flat, 0]],
    [[30, 2.2], 0x000000, 0, [-15, 1.4, 0], [0, flat, 0]],
  ];
}

const target = (depthBuffer) => {
  const made = new THREE.WebGLRenderTarget(WIDTH, HEIGHT, {
    magFilter: THREE.LinearFilter,
    minFilter: THREE.LinearFilter,
    generateMipmaps: false,
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    colorSpace: THREE.LinearSRGBColorSpace,
    depthBuffer,
  });
  made.texture.mapping = THREE.CubeUVReflectionMapping;
  made.scissorTest = true;
  return made;
};

/**
 * The three rooms, by ground. Each has its `texture` from the start, for
 * materials to be compiled with, and nothing on it until `light(ground)` has
 * drawn it, which waits for the two programs (`ready`) and never blocks.
 */
export function createRooms(renderer) {
  const rooms = Object.fromEntries(["volt", "bone", "ink"].map((ground) => [ground, target(true)]));
  const { table, counts } = sampleTable();
  const uniforms = { uPicture: { value: null }, uSamples: { value: table }, uRow: { value: 0 }, uCount: { value: 0 }, uFrom: { value: new THREE.Vector3() } };
  const adding = new THREE.ShaderMaterial({ ...gather, uniforms, blending: THREE.NoBlending, depthTest: false, depthWrite: false, toneMapped: false });
  const flat = (color) => new THREE.ShaderMaterial({ ...FLAT, uniforms: { uColor: { value: color } }, side: THREE.DoubleSide, toneMapped: false });
  const levels = Array.from({ length: LEVELS }, (_, level) => {
    const mesh = new THREE.Mesh(faces(level), adding);
    mesh.frustumCulled = false;
    return mesh;
  });
  const lens = new THREE.OrthographicCamera();
  const eye = new THREE.PerspectiveCamera(90, 1, 0.1, 100);
  const first = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flat(new THREE.Color()));
  const both = new THREE.Group();
  both.add(levels[0].clone(), first);
  // (For a picture and not the page: three writes that into the program.)
  renderer.setRenderTarget(rooms.volt);
  const ready = renderer.compileAsync(both, lens);
  renderer.setRenderTarget(null);
  let spare = null;

  // Where a level is in the picture, and its part of `into` as the one drawn to.
  const placeOf = (level) => [3 * sizeOf(level) * Math.max(0, level - (MOST - LEAST)), 4 * (SIZE - sizeOf(level))];
  const part = (into, x, y, w, h) => {
    into.viewport.set(x, y, w, h);
    into.scissor.set(x, y, w, h);
    renderer.setRenderTarget(into);
  };
  const add = (from, fromLevel, into, level, row) => {
    uniforms.uPicture.value = from.texture;
    uniforms.uRow.value = row;
    uniforms.uCount.value = counts[row];
    uniforms.uFrom.value.set(sizeOf(fromLevel), ...placeOf(fromLevel));
    part(into, ...placeOf(level), 3 * sizeOf(level), 2 * sizeOf(level));
    renderer.render(levels[level], lens);
  };
  const LOOKS = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1]];
  const UPS = [[0, 1, 0], [0, 0, -1], [0, 1, 0], [0, 1, 0], [0, 0, 1], [0, 1, 0]];

  function draw(ground) {
    const into = rooms[ground];
    spare ??= target(false);
    const room = new THREE.Scene();
    const own = [];
    for (const [size, color, bright, at, turn = [0, 0, 0]] of furniture(ground)) {
      const geometry = size.length === 3 ? new THREE.BoxGeometry(...size) : new THREE.PlaneGeometry(...size);
      const material = flat(new THREE.Color(color).multiplyScalar(bright));
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...at);
      mesh.rotation.set(...turn);
      room.add(mesh);
      own.push(geometry, material);
    }
    const was = renderer.getRenderTarget();
    LOOKS.forEach((look, face) => {
      eye.up.set(...UPS[face]);
      eye.lookAt(...look);
      part(into, (face % 3) * SIZE, face > 2 ? SIZE : 0, SIZE, SIZE);
      renderer.clear();
      renderer.render(room, eye);
    });
    add(into, 0, spare, 0, SOFTER);
    add(spare, 0, into, 0, SOFTER);
    for (let level = 1; level < LEVELS; level++) {
      add(into, level - 1, spare, level, rowOf(level));
      add(spare, level, into, level, AS_IT_IS);
    }
    renderer.setRenderTarget(was);
    for (const x of own) x.dispose();
  }

  const asked = new Map();
  const lit = new Set();
  return {
    ...rooms,
    light(ground) {
      if (!asked.has(ground)) {
        asked.set(ground, ready.then(() => {
          draw(ground);
          lit.add(ground);
        }));
      }
      return asked.get(ground);
    },
    lit: (ground) => lit.has(ground),
    /** What they were drawn with, once all of them are. */
    done() {
      spare?.dispose();
      spare = null;
      table.dispose();
      adding.dispose();
      first.geometry.dispose();
      first.material.dispose();
      for (const { geometry } of levels) geometry.dispose();
    },
    dispose() {
      this.done();
      for (const room of Object.values(rooms)) room.dispose();
    },
  };
}
