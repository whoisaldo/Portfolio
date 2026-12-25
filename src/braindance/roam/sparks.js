// src/braindance/roam/sparks.js: sparks, drawn.
//
// Off a hit, a hard star of straight lines of uneven length: white where
// they come from, then yellow, then orange at their points, each step an
// edge and not a fade. They run out from the hit and are gone in four
// drawings, while a few short embers they leave behind turn over and fall.
// Along a scrape there is no star but a low fan, thrown backwards from where
// the S4 touches and drawn afresh every drawing for as long as it rubs.
//
// All of it moves on twos, all of it is flat, and none of it glows. One
// draw, in the picture's own scene (picture.js).
import * as THREE from "three";
import { COVERED } from "./picture.js";

const TWOS = 1 / 12;
const LIFE = 4; // drawings: a third of a second
const STAR = 26;
const EMBERS = 9;
const FAN = 16;
const CHIPS = 5;
const MOST = STAR + EMBERS + FAN + CHIPS;
// How far out a line begins and how much of its length is there, drawing by
// drawing, and how wide it is.
const FROM = [0, 0.12, 0.42, 0.74];
const TO = [0.9, 1, 1.06, 1.1];
const WIDE = [1.25, 1, 0.7, 0.45];

export function createSparks(picture) {
  // Where a line comes from, and its width; which way and how far it goes,
  // and how far along that it begins; where its white and its yellow end,
  // and whether it goes along with the car.
  const attribute = (size) => new THREE.InstancedBufferAttribute(new Float32Array(MOST * size), size).setUsage(THREE.DynamicDrawUsage);
  const place = attribute(4);
  const along = attribute(4);
  const tone = attribute(3);
  const geometry = new THREE.InstancedBufferGeometry();
  // A sliver, broadest a third of the way out.
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0.35, 0, 0, -0.35, 0, 0.3, 1, 0, 0.3, -1, 0, 1, 0, 0]), 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  geometry.setAttribute("place", place);
  geometry.setAttribute("along", along);
  geometry.setAttribute("tone", tone);
  geometry.instanceCount = 0;
  const follow = { value: new THREE.Vector3() };
  const material = new THREE.ShaderMaterial({
    name: "hit_sparks",
    side: THREE.DoubleSide,
    blending: THREE.NoBlending,
    depthTest: false,
    uniforms: {
      ...picture.shared,
      uFollow: follow,
      uWhite: { value: new THREE.Color("#fffbe6") },
      uYellow: { value: new THREE.Color("#ffd83a") },
      uOrange: { value: new THREE.Color("#ff7a12") },
    },
    vertexShader: /* glsl */ `
      attribute vec4 place;
      attribute vec4 along;
      attribute vec3 tone;
      uniform vec3 uFollow;
      varying float vZ;
      varying vec2 vAt;
      varying vec2 vTone;
      void main() {
        float t = mix(along.w, 1.0, position.x);
        vec3 at = (viewMatrix * vec4(place.xyz + along.xyz * t + uFollow * tone.z, 1.0)).xyz;
        vec3 way = mat3(viewMatrix) * along.xyz;
        // Across the line as the lens sees it.
        vec2 side = normalize(vec2(-way.y, way.x) - at.xy / at.z * vec2(-way.z, way.z) + 1e-5);
        at.xy += side * position.y * place.w * (1.0 + 0.05 * max(0.0, -at.z - 6.0));
        vZ = -at.z;
        vAt = vec2(t, abs(position.y));
        vTone = tone.xy;
        gl_Position = projectionMatrix * vec4(at, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${COVERED}
      uniform vec3 uWhite;
      uniform vec3 uYellow;
      uniform vec3 uOrange;
      varying float vZ;
      varying vec2 vAt;
      varying vec2 vTone;
      void main() {
        // (What it was struck off does not hide it; the S4 does.)
        if (covered(vZ - (onS4() ? 0.25 : 1.6))) discard;
        gl_FragColor = vec4(vAt.x < vTone.x ? uWhite : vAt.x < vTone.y ? uYellow : uOrange, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "hit_sparks";
  mesh.frustumCulled = false;
  mesh.visible = false;
  picture.over.add(mesh);

  const line = () => ({ x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0, wide: 0, long: 1, core: false });
  const star = Array.from({ length: STAR }, line);
  const embers = Array.from({ length: EMBERS + CHIPS }, () => ({ ...line(), vx: 0, vy: 0, vz: 0, age: LIFE }));
  let lines = 0;
  let age = LIFE;
  let clock = 0;
  let chip = 0;
  // The scrape: where, which way back, how hard (0..1); and how many
  // drawings since it was last told of.
  const rub = { x: 0, y: 0, z: 0, bx: 0, bz: 0, nx: 0, nz: 0, k: 0 };
  let n = 0;
  let broad = 1; // how much wider all of them are drawn: for a lens far off
  const put = (x, y, z, w, dx, dy, dz, from, white, yellow, goes = 0) => {
    place.setXYZW(n, x, y, z, w * broad);
    along.setXYZW(n, dx, dy, dz, from);
    tone.setXYZ(n, white, yellow, goes);
    n++;
  };
  const ember = (e, x, y, z, vx, vy, vz) => {
    Object.assign(e, { x, y, z, vx, vy, vz, age: 0, wide: 0.016 + 0.012 * Math.random(), long: 0.1 + 0.12 * Math.random() });
  };
  const draw = () => {
    n = 0;
    if (age < LIFE) {
      for (let k = 0; k < lines; k++) {
        const s = star[k];
        const to = TO[age];
        if (s.core) {
          // (Two drawings of it, white hot and then yellow.)
          if (age < 2) put(s.x, s.y, s.z, s.wide, s.dx * to, s.dy * to, s.dz * to, 0, [0.72, 0.42][age], [0.9, 0.78][age]);
          continue;
        }
        // (The white is what is still at the hit; it goes first.)
        put(s.x, s.y, s.z, s.wide * WIDE[age], s.dx * to, s.dy * to, s.dz * to, FROM[age] / to, [0.34, 0.24, 0, 0][age], [0.74, 0.66, 0.6, 0][age]);
      }
    }
    if (rub.k > 0) {
      const count = Math.round(7 + (FAN - 7) * rub.k);
      for (let k = 0; k < count; k++) {
        // Back along the contact, low, and a little off it.
        const up = 0.04 + 0.62 * Math.random() ** 1.7;
        const out = -0.12 + 0.5 * Math.random();
        const long = (0.6 + 2.4 * Math.random() ** 1.6) * (0.55 + 0.45 * rub.k);
        put(rub.x, rub.y, rub.z, 0.014 + 0.014 * Math.random(), (rub.bx + rub.nx * out) * long, up * long, (rub.bz + rub.nz * out) * long, 0, 0.2 + 0.1 * Math.random(), 0.6 + 0.2 * Math.random(), 1);
      }
    }
    for (const e of embers) {
      if (e.age >= LIFE) continue;
      const v = Math.hypot(e.vx, e.vy, e.vz) || 1;
      const long = e.long * (1 - 0.15 * e.age);
      put(e.x, e.y, e.z, e.wide, (e.vx / v) * long, (e.vy / v) * long, (e.vz / v) * long, 0, e.age < 1 ? 1 : 0, e.age < 3 ? 1 : 0);
    }
    place.needsUpdate = along.needsUpdate = tone.needsUpdate = true;
    geometry.instanceCount = n;
    mesh.visible = n > 0;
  };
  return {
    mesh,
    get shown() {
      return mesh.visible;
    },
    /** Off a hit at `at` that pushed the S4 along (nx, nz), `k` 0..1 how
     *  hard, while it was left going (vx, vz). */
    strike(at, nx, nz, k, vx, vz) {
      lines = Math.round(12 + (STAR - 12) * k);
      const y = Math.max(0.12, at.y - 0.15);
      for (let i = 0; i < lines; i++) {
        // All round the hit, more of them up than down, the longest few
        // well past the rest.
        const turn = ((i + 0.9 * Math.random()) / lines) * Math.PI * 2;
        const side = Math.cos(turn);
        const up = Math.sin(turn) > 0 ? Math.sin(turn) : 0.28 * Math.sin(turn);
        const off = 0.15 + 0.5 * Math.random();
        const long = (i % 4 === 0 ? 2.4 + 1.8 * Math.random() : 0.8 + 1.4 * Math.random()) * (0.6 + 0.4 * k);
        const l = Math.hypot(side, up, off);
        Object.assign(star[i], {
          x: at.x,
          y,
          z: at.z,
          dx: ((-nz * side + nx * off) / l) * long + vx * 0.03,
          dy: (up / l) * long,
          dz: ((nx * side + nz * off) / l) * long + vz * 0.03,
          wide: (i % 4 === 0 ? 0.03 : 0.02) + 0.012 * Math.random(),
          core: false,
        });
      }
      const loose = 6 + Math.floor(Math.random() * 4);
      for (let i = 0; i < loose; i++) {
        const turn = Math.random() * Math.PI * 2;
        const out = 3 + 5 * Math.random();
        ember(embers[i], at.x + nx * 0.2, y + 0.3, at.z + nz * 0.2, vx * 0.5 - nz * Math.cos(turn) * out + nx * 2, 2 + 4.5 * Math.random(), vz * 0.5 + nx * Math.cos(turn) * out + nz * 2);
      }
      age = 0;
      clock = 0;
      draw();
    },
    /** A star seen from straight above: flat over (x, y, z), six to ten long
     *  lines of it thrown mostly the way `back` (a heading) points, and round
     *  where they start a hot core of short broad ones. */
    burst(x, y, z, back, k) {
      const long = 6 + Math.floor(Math.random() * 5);
      lines = STAR;
      for (let i = 0; i < STAR; i++) {
        const ray = i < long;
        const turn = ray ? back + ((i + 0.8 * Math.random()) / long - 0.5) * 4.4 : ((i + Math.random()) / (STAR - long)) * Math.PI * 2;
        const far = (ray ? 1.9 + 2.8 * Math.random() ** 1.5 : 0.95 + 0.7 * Math.random()) * (0.6 + 0.4 * k);
        const sx = Math.sin(turn);
        const sz = Math.cos(turn);
        // (A core line starts behind the middle, so they fill it.)
        const from = ray ? 0 : -0.32;
        Object.assign(star[i], { x: x + sx * from, y, z: z + sz * from, dx: sx * far, dy: 0.05, dz: sz * far, wide: ray ? 0.024 + 0.018 * Math.random() : 0.07 + 0.04 * Math.random(), core: !ray });
      }
      for (let i = 0; i < EMBERS; i++) {
        const turn = back + (Math.random() - 0.5) * 3;
        const fast = 4 + 9 * Math.random();
        ember(embers[i], x + Math.sin(turn), y, z + Math.cos(turn), Math.sin(turn) * fast, 1, Math.cos(turn) * fast);
      }
      age = 0;
      clock = 0;
      draw();
    },
    /** All of them drawn this much broader, until told otherwise. */
    broaden(much) {
      broad = much;
    },
    /** One frame. `touch`: null, or where the S4 rubs along something
     *  ({ x, y, z, nx, nz }), `k` how hard and (vx, vz) the way it goes. */
    frame(dt, touch = null, k = 0, vx = 0, vz = 0) {
      if (touch && k > 0) {
        // (Between drawings the fan goes where the car takes it.)
        if (rub.k > 0) follow.value.set(touch.x - rub.x, touch.y - rub.y, touch.z - rub.z);
      }
      if (dt <= 0 || (age >= LIFE && !(touch && k > 0) && !mesh.visible)) return;
      clock += dt;
      if (clock < TWOS && !(touch && k > 0 && !(rub.k > 0))) return;
      clock %= TWOS;
      age = Math.min(LIFE, age + 1);
      for (const e of embers) {
        if (e.age >= LIFE) continue;
        e.age++;
        e.x += e.vx * TWOS;
        e.y = Math.max(0.04, e.y + e.vy * TWOS);
        e.z += e.vz * TWOS;
        e.vy -= 24 * TWOS;
      }
      follow.value.set(0, 0, 0);
      rub.k = touch ? Math.min(1, k) : 0;
      if (rub.k > 0) {
        const v = Math.hypot(vx, vz) || 1;
        Object.assign(rub, { x: touch.x, y: touch.y, z: touch.z, nx: touch.nx, nz: touch.nz, bx: -vx / v, bz: -vz / v });
        const e = embers[EMBERS + (chip++ % CHIPS)];
        ember(e, rub.x + rub.bx * 0.6, rub.y + 0.2, rub.z + rub.bz * 0.6, vx * 0.45 + rub.nx * 2 * Math.random(), 1.5 + 3 * Math.random(), vz * 0.45 + rub.nz * 2 * Math.random());
      }
      draw();
    },
    clear() {
      age = LIFE;
      rub.k = 0;
      for (const e of embers) e.age = LIFE;
      mesh.visible = false;
    },
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}
