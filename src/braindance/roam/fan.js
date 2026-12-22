// src/braindance/roam/fan.js: what the S4 leaves behind it while the
// Sandevistan runs, and what hangs in the air round it.
//
//   the fan     a cut-out of the whole car every 0.45 m of road, as it stood
//               there (its heading, its slide, its lean), forty-four of them,
//               so close that each covers most of the one before. Every one
//               is one colour with a thin dark edge, from yellow at the far
//               end through lime, green, cyan and sky to deep blue against
//               the car. At the end they run forward along the way the car
//               went and into it, the oldest first.
//   the shards  a couple of dozen broken slabs, dark green with one light
//               face, all but still.
//
// Both are drawn in their exact colours into one picture of their own
// (sandevistan.js lays it over the city). The fan is stacked by age and not
// by distance: a newer copy always lies over an older one, as cut-outs laid
// down one after the other do. So the depth here is the copy's place in the
// stack, newest nearest, which also draws every pixel of it about once.
import * as THREE from "three";
import { COVERED } from "./picture.js";

export const SPACING = 0.45; // metres of road between two copies
export const COPIES = 44;
export const CALM_COPIES = 8; // with reduced motion
export const RUN_IN = 0.35; // seconds the copies take back into the car
// The colours from the oldest copy to the newest.
export const COLOURS = ["#ffe14a", "#9dff2e", "#2dffa0", "#23e6ee", "#2b9bff", "#1b3fd6"];
const FEWEST = 14; // copies the colours are spread over, however few there are

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const channels = COLOURS.map((c) => [1, 3, 5].map((n) => parseInt(c.slice(n, n + 2), 16)));

/** The colour of the copy `n` from the newest of `count`, as it is on
 *  screen: [r, g, b], 0 to 255. */
export function colourOf(n, count) {
  // (More of the blues' end is hidden behind the car: they go by quicker.)
  const t = (1 - clamp(n / (Math.max(count, FEWEST) - 1), 0, 1) ** 0.75) * (COLOURS.length - 1);
  const k = Math.min(COLOURS.length - 2, Math.floor(t));
  return channels[k].map((c, i) => c + (channels[k + 1][i] - c) * (t - k));
}

const pose = () => ({ s: 0, p: new THREE.Vector3(), q: new THREE.Quaternion() });

/**
 * Where the copies are: the way the car went, a place every SPACING metres
 * of it whatever the frame rate, and the copies left on it. Plain sums, so
 * the tests can hold it to them. `calm`: at the end they stay where they are
 * (the picture fades them) and do not run in.
 */
export function createTrail({ copies = COPIES, calm = false } = {}) {
  // Long enough for the copies, and for what the car drives on while they
  // run in after it.
  const room = copies + 90;
  const way = Array.from({ length: room }, pose);
  let count = 0; // places marked so far
  let first = 0; // the first of them this time that has a copy
  let last = 0; // and the last
  let laying = false;
  let since = Infinity; // seconds since it stopped laying
  const now = pose();
  const was = pose();
  let fresh = true;
  const place = (n) => way[n % room];

  /** The car's pose where it had gone `s` metres. */
  const at = (s, out) => {
    const n = clamp(Math.floor(s / SPACING), Math.max(1, count - room + 1), count);
    const a = place(n);
    const b = n < count ? place(n + 1) : now;
    const k = b.s > a.s ? clamp((s - a.s) / (b.s - a.s), 0, 1) : 0;
    out.s = s;
    out.p.lerpVectors(a.p, b.p, k);
    out.q.slerpQuaternions(a.q, b.q, k);
    return out;
  };

  const trail = {
    get count() {
      if (since >= RUN_IN) return 0;
      return Math.max(0, last - first);
    },
    get laying() {
      return laying;
    },
    start() {
      laying = true;
      since = 0;
      first = last = count;
    },
    stop() {
      if (!laying) return;
      laying = false;
      since = 0;
    },
    clear() {
      laying = false;
      since = Infinity;
      count = first = last = 0;
      fresh = true;
    },
    /** One frame: the car is at `p`, turned `q`. */
    frame(dt, p, q) {
      if (fresh || p.distanceTo(now.p) > 12) {
        // Set down somewhere: nothing leads there from where it was.
        const on = laying;
        trail.clear();
        fresh = false;
        now.s = 0;
        now.p.copy(p);
        now.q.copy(q);
        if (on) trail.start();
        return;
      }
      if (!laying) since += dt;
      was.s = now.s;
      was.p.copy(now.p);
      was.q.copy(now.q);
      now.s += p.distanceTo(now.p);
      now.p.copy(p);
      now.q.copy(q);
      while (now.s >= (count + 1) * SPACING) {
        count++;
        const m = place(count);
        const k = (count * SPACING - was.s) / (now.s - was.s);
        m.s = count * SPACING;
        m.p.lerpVectors(was.p, now.p, k);
        m.q.slerpQuaternions(was.q, now.q, k);
        if (laying) {
          last = count;
          first = Math.max(first, last - copies);
        }
      }
    },
    /** The copy `n` from the newest, into `out`: false once it is back in
     *  the car. */
    copy(n, out) {
      const total = trail.count;
      if (n >= total) return false;
      let s = (last - n) * SPACING;
      if (!laying && !calm) {
        // The oldest is away at once and there first.
        const old = total > 1 ? n / (total - 1) : 1;
        const u = clamp((since / RUN_IN - 0.4 * (1 - old)) / 0.58, 0, 1);
        if (u >= 1) return false;
        s += (now.s - s) * u * u;
      }
      at(s, out);
      return true;
    },
  };
  return trail;
}

/** The S4's shape twice over: the cut-out, and round it its edge. */
function cutout(shape) {
  const n = shape.attributes.position.count;
  const twice = (a) => {
    const out = new Float32Array(a.array.length * 2);
    out.set(a.array);
    out.set(a.array, a.array.length);
    return new THREE.BufferAttribute(out, a.itemSize);
  };
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", twice(shape.attributes.position));
  g.setAttribute("normal", twice(shape.attributes.normal));
  g.setAttribute("rim", new THREE.BufferAttribute(new Float32Array(n * 2).fill(1, n), 1));
  const index = shape.index.array;
  const both = new Uint32Array(index.length * 2);
  both.set(index);
  for (let i = 0; i < index.length; i++) both[index.length + i] = index[i] + n;
  g.setIndex(new THREE.BufferAttribute(both, 1));
  return g;
}

// In the stack: shards nearer than the car, then the copies from the newest,
// then the shards beyond it. `inner` 0..1 is within a place.
const STACK = /* glsl */ `
  uniform float uPlaces;
  float stacked(float place, float inner, float w) {
    return ((place + clamp(inner, 0.0, 0.999)) / uPlaces * 2.0 - 1.0) * w;
  }`;

/** The fan's copies as one instanced draw. `shape`: the S4's silhouette. */
export function createFan(scene, shared, shape, { copies = COPIES, calm = false } = {}) {
  const trail = createTrail({ copies, calm });
  const geometry = cutout(shape);
  const material = new THREE.ShaderMaterial({
    name: "sandevistan_fan",
    side: THREE.DoubleSide,
    blending: THREE.NoBlending,
    depthFunc: THREE.LessDepth,
    uniforms: { ...shared, uPlaces: { value: copies + 2 }, uRim: { value: 1.7 } },
    vertexShader: /* glsl */ `
      ${STACK}
      attribute float rim;
      uniform vec2 uSize;
      uniform float uRim;
      varying float vZ;
      varying float vRim;
      varying vec3 vTint;
      varying vec3 vAt;
      varying vec3 vUp;
      void main() {
        mat4 to = viewMatrix * instanceMatrix;
        vec4 mv = to * vec4(position, 1.0);
        vZ = -mv.z;
        vRim = rim;
        vTint = instanceColor;
        vAt = position;
        vUp = normal;
        gl_Position = projectionMatrix * mv;
        if (rim > 0.5) {
          vec2 out_ = (mat3(to) * normal).xy;
          gl_Position.xy += out_ / max(length(out_), 1e-3) * uRim * uSize.y / 900.0 * 2.0 / uSize * gl_Position.w;
        }
        gl_Position.z = stacked(1.0 + float(gl_InstanceID), rim > 0.5 ? 0.9 : vZ / 80.0 * 0.8, gl_Position.w);
      }`,
    fragmentShader: /* glsl */ `
      ${COVERED}
      varying float vZ;
      varying float vRim;
      varying vec3 vTint;
      varying vec3 vAt;
      varying vec3 vUp;
      void main() {
        if (covered(vZ - 0.25)) discard;
        // A flat cut-out of its one colour, a touch lighter where it faces
        // the sky and darker in the tyres.
        vec3 n = normalize(vUp);
        float tyre = 1.0 - step(0.35, length(vec2(abs(vAt.z) - 1.405, vAt.y - 0.343)));
        vec3 col = vTint * mix(1.0, 0.5, tyre);
        col = mix(col, vTint + (1.0 - vTint) * 0.1, step(0.72, n.y) * step(0.66, vAt.y));
        gl_FragColor = vec4(vRim > 0.5 ? vTint * 0.09 : col, 1.0);
      }`,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, copies);
  mesh.name = "sandevistan_fan";
  mesh.frustumCulled = false;
  mesh.visible = false;
  const colour = new THREE.Color();
  mesh.setColorAt(0, colour);
  scene.add(mesh);
  const out = pose();
  const m = new THREE.Matrix4();
  const one = new THREE.Vector3(1, 1, 1);
  const middle = new THREE.Vector3();
  return {
    mesh,
    trail,
    /** Laid out for a camera at `eye`. */
    draw(eye) {
      let shown = 0;
      const total = trail.count;
      for (let n = 0; n < total; n++) {
        if (!trail.copy(n, out)) continue;
        // (Not one the camera is all but in.)
        if (middle.copy(out.p).setY(out.p.y + 0.7).distanceTo(eye) < 2.6) continue;
        mesh.setMatrixAt(shown, m.compose(out.p, out.q, one));
        const [r, g, b] = colourOf(n, total);
        mesh.setColorAt(shown, colour.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace));
        shown++;
      }
      mesh.count = shown;
      mesh.visible = shown > 0;
      if (!shown) return;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    },
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}

export const SHARDS = 28;

/** Broken slabs in the air. */
export function createShards(scene, shared, { copies = COPIES } = {}) {
  // One uneven slab of six sides, its top the light face.
  const slab = new THREE.CylinderGeometry(1, 0.78, 0.62, 6, 1).toNonIndexed();
  const p = slab.attributes.position;
  const light = new Float32Array(p.count);
  const uneven = (x, z, k) => 0.72 + 0.5 * Math.abs(Math.sin(x * 5.1 + z * 3.7 + k));
  for (let i = 0; i < p.count; i++) {
    const top = p.getY(i) > 0;
    const r = uneven(Math.round(p.getX(i) * 9) / 9, Math.round(p.getZ(i) * 9) / 9, top ? 0.4 : 0.9);
    p.setXYZ(i, p.getX(i) * r, p.getY(i) * (0.8 + 0.5 * r), p.getZ(i) * r);
  }
  slab.computeVertexNormals();
  const normal = slab.attributes.normal;
  for (let i = 0; i < p.count; i++) light[i] = normal.getY(i) > 0.7 ? 1 : 0;
  slab.setAttribute("light", new THREE.BufferAttribute(light, 1));
  const material = new THREE.ShaderMaterial({
    name: "sandevistan_shards",
    blending: THREE.NoBlending,
    uniforms: {
      ...shared,
      uPlaces: { value: copies + 2 },
      uCarAway: { value: 6 },
      uDark: { value: new THREE.Color("#04230f") },
      uSide: { value: new THREE.Color("#0b5a35") },
      uLight: { value: new THREE.Color("#3fe0a0") },
    },
    vertexShader: /* glsl */ `
      ${STACK}
      attribute float light;
      uniform float uCarAway;
      varying float vZ;
      varying float vLight;
      varying vec3 vN;
      void main() {
        vec4 at = instanceMatrix * vec4(position, 1.0);
        vec4 mv = viewMatrix * at;
        vZ = -mv.z;
        vLight = light;
        vN = mat3(instanceMatrix) * normal;
        gl_Position = projectionMatrix * mv;
        gl_Position.z = stacked(-(viewMatrix * instanceMatrix[3]).z < uCarAway ? 0.0 : uPlaces - 1.0, vZ / 90.0, gl_Position.w);
      }`,
    fragmentShader: /* glsl */ `
      ${COVERED}
      uniform vec3 uDark;
      uniform vec3 uSide;
      uniform vec3 uLight;
      varying float vZ;
      varying float vLight;
      varying vec3 vN;
      void main() {
        if (covered(vZ)) discard;
        vec3 n = normalize(vN);
        gl_FragColor = vec4(vLight > 0.5 ? uLight : dot(n, vec3(0.5, 0.6, 0.62)) > 0.1 ? uSide : uDark, 1.0);
      }`,
  });
  const mesh = new THREE.InstancedMesh(slab, material, SHARDS);
  mesh.name = "sandevistan_shards";
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const random = (a, b) => a + (b - a) * Math.random();
  const shards = Array.from({ length: SHARDS }, () => ({ p: new THREE.Vector3(), r: new THREE.Euler(), size: new THREE.Vector3(), vx: 0, vy: 0, turn: 0 }));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const size = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  // One somewhere in the view: `from` to 42 m off, to either side of the
  // road ahead, from knee height to over the roofs of the cars.
  const hang = (s, eye, from) => {
    const far = random(from, 42);
    const aside = random(-1, 1) * (3 + far * 0.62);
    s.p.set(eye.x + ahead.x * far - ahead.z * aside, 0.5 + random(0, 1) ** 1.4 * (2.2 + far * 0.22) + eye.y - 1.4, eye.z + ahead.z * far + ahead.x * aside);
    s.r.set(random(0, 6.3), random(0, 6.3), random(0, 6.3));
    const big = (0.1 + 0.34 * random(0, 1) ** 2) * (0.8 + far * 0.022);
    s.size.set(big * random(0.8, 1.5), big * random(0.5, 1), big * random(0.7, 1.2));
    s.vx = random(-1, 1);
    s.vy = random(-0.3, 1);
    s.turn = random(-1, 1);
  };
  return {
    mesh,
    start(eye, target) {
      ahead.subVectors(target, eye).setY(0).normalize();
      for (const s of shards) hang(s, eye, 5);
    },
    /** One frame, `k` 0..1 how much of them is there. */
    draw(dt, k, eye, target, away) {
      mesh.visible = k > 0;
      if (!mesh.visible) return;
      ahead.subVectors(target, eye).setY(0).normalize();
      material.uniforms.uCarAway.value = away;
      shards.forEach((s, n) => {
        const dx = s.p.x - eye.x;
        const dz = s.p.z - eye.z;
        // One gone by is another a long way ahead.
        if (dx * ahead.x + dz * ahead.z < -2) hang(s, eye, 28);
        s.p.x += s.vx * 0.12 * dt;
        s.p.y += s.vy * 0.1 * dt;
        s.r.x += s.turn * 0.16 * dt;
        s.r.z += s.turn * 0.1 * dt;
        // (Not in the lens.)
        const near = clamp((Math.hypot(dx, dz) - 2.5) / 1.5, 0, 1);
        mesh.setMatrixAt(n, m.compose(s.p, q.setFromEuler(s.r), size.copy(s.size).multiplyScalar(k * near)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      mesh.removeFromParent();
      slab.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}
