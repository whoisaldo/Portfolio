// src/braindance/roam/overhead.js: a hard crash, seen from over the road.
//
// The picture cuts to a lens hanging over the street and pointing straight
// down. The road runs level across it and the S4 crosses it left to right:
// it is slewed at what it struck, its tail comes up until it stands on its
// nose, hangs there, drops, bounces once, and it drives off. 2.4 seconds, at
// 0.6 of the speed of time, and a cut back. The player has the wheel all
// through it: only the drawn car does any of this (stance.js hangs it from
// `matrix`), and it begins and ends where the simulation has it.
//
// The lens points straight down, so the road is as flat as a plan of it, but
// it hangs to the right of the car's way with its frame slid over to the
// road (the lens shift every shot has): whatever stands up off the road
// leans up the picture and shows its flank. How far to the side it hangs is
// as far as the street has room for.
//
// What it draws: the S4's shadow, the car's own shape laid flat on the road
// down the light, and one draw of flat paper shapes in the picture's own
// scene (picture.js): the torn smoke and the bits of trim off the slam, and
// two streaks of tyre smoke as it leaves. The sparks are sparks.js's.
import * as THREE from "three";
import { COVERED } from "./picture.js";
import { silhouette } from "../../world/sandevistan.js";

const DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ---- when -------------------------------------------------------------------
export const FAST = 70 / 3.6; // m/s it has to be going,
export const CLOSING = 45 / 3.6; // and meeting what it hits at
export const APART = 40; // seconds from the start of one to the next
export const LASTS = 2.4; // seconds, of the player's
export const PACE = 0.6; // of the speed of time, meanwhile

/** Whether a hit may be seen from above: `came` m/s it was going, `closing`
 *  m/s at what it hit, `since` the seconds from the last one's start, and
 *  whatever else is on. */
export const mayStart = ({ came, closing, since = Infinity, reduced = false, afoot = false, photo = false, garage = false, sandevistan = false }) =>
  came >= FAST && closing >= CLOSING && since >= APART && !(reduced || afoot || photo || garage || sandevistan);

// ---- the car ------------------------------------------------------------------
export const TAIL = 58 * DEG; // the most its tail comes up by
export const BOUNCE = 7 * DEG;
export const TWIST = 13 * DEG; // and it twists as it goes up, its near flank to the lens
export const SLAM = 1.25; // seconds in
const RISES = 0.35;
const HANGS = 0.75;
const DROPS = 0.95;
const DONE = 1.6;
const DRIFT = 1.5 * DEG; // while it hangs
// It turns about its front axle, in the car's own frame: how high and how
// far ahead of its middle that is. And the lowest things ahead of it: the
// tyres (a circle about it), and the points of its nose, `HALF_WIDE` out.
const AXLE = { y: 0.34, z: 1.405 };
const TYRE = 0.34;
const HALF_WIDE = 0.85;
const NOSE = [[0.17, 1.9], [0.2, 2.2], [0.42, 2.36], [0.62, 2.34], [0.75, 2.1]];

/** How far the car is lifted, tail up by `pitch` and twisted by `roll`, so
 *  that its nose stands on the road and not in it. */
export function clearance(pitch, roll = 0) {
  const side = HALF_WIDE * Math.abs(Math.sin(roll)) * Math.cos(pitch);
  let low = AXLE.y - TYRE;
  for (const [y, z] of NOSE) low = Math.min(low, AXLE.y + (y - AXLE.y) * Math.cos(roll) * Math.cos(pitch) - (z - AXLE.z) * Math.sin(pitch));
  return Math.max(0, side - low);
}

/** The drawn car `t` seconds in, against where the simulation has it: its
 *  tail up by `pitch`, turned by `yaw` (`slew`, radians, positive to the
 *  left), twisted by `roll` and lifted by `up` metres. */
export function poseAt(t, slew, out = {}) {
  let pitch = 0;
  if (t > RISES && t < HANGS) pitch = TAIL * (1 - (1 - (t - RISES) / (HANGS - RISES)) ** 3);
  else if (t >= HANGS && t < DROPS) pitch = TAIL + DRIFT * Math.sin(((t - HANGS) / (DROPS - HANGS)) * (Math.PI / 2));
  else if (t >= DROPS && t < SLAM) pitch = (TAIL + DRIFT) * (1 - ((t - DROPS) / (SLAM - DROPS)) ** 2);
  else if (t > SLAM && t < DONE) pitch = BOUNCE * Math.sin(((t - SLAM) / (DONE - SLAM)) * Math.PI);
  out.pitch = pitch;
  out.yaw = slew * smooth(0, 0.1, t) * (1 - smooth(DROPS, DONE, t));
  out.roll = (-TWIST * pitch) / TAIL;
  out.up = clearance(pitch, out.roll);
  return out;
}

// ---- the lens -----------------------------------------------------------------
export const HIGH = 26; // metres over the road
export const FOV = 34;
const HALF = HIGH * Math.tan((FOV / 2) * DEG); // metres of road, middle to top
const ASIDE = [11, 10, 9, 8, 7, 6, 5, 4, 3, 0]; // metres to the right of the car's way
const LOW = 1.7; // the car crosses this far under the middle of the picture
const SWAY = 3.4; // and one sliding over begins as far to the other side
const LOST = 7; // this far off the middle, it is gone from it

/** The lens's way along the road: a third of the picture behind the middle
 *  and a third past it is where the car goes. `ahead` is how far the car is
 *  ahead of the middle, `went` its average speed along the road, both the
 *  player's seconds; `wide` the metres of road across the picture. Returns
 *  the lens's own speed, never backwards. */
export function lensSpeed(t, ahead, went, wide) {
  const plan = wide * (clamp(t / LASTS, 0, 1) / 3 - 1 / 6);
  return Math.max(0, went - wide / 3 / LASTS + 0.9 * (ahead - plan));
}

// ---- what is drawn ------------------------------------------------------------
// The light in this picture comes from up and ahead: metres a thing's shadow
// falls back along the road, and down the picture, for each metre it is high.
const BACK = 0.4;
const DOWN = 0.62;
const SHADE = { night: "#04050c", day: "#080928", dusk: "#0b0716" };
const SMOKE = { night: "#39466b", day: "#8b9ab8", dusk: "#6b5a78" };
const TYRES = { night: "#6f80a6", day: "#93adbd", dusk: "#b8968f" };
const BITS = 11;
const MOST = BITS + 3; // and the smoke, and two streaks
const SMOKES = 0.7;
const STAYS = 3; // seconds the bits lie there

/** The shapes: quads flat on the road, each cut out by its kind. */
function createPapers(picture) {
  const attribute = (size) => new THREE.InstancedBufferAttribute(new Float32Array(MOST * size), size).setUsage(THREE.DynamicDrawUsage);
  // Where its middle is, and the way it lies; half its length and width,
  // which kind it is (0 smoke, 1 a bit, 2 a streak), and its number; how far
  // on it is, 0..1.
  const place = attribute(4);
  const shape = attribute(4);
  const age = attribute(1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  geometry.setAttribute("place", place);
  geometry.setAttribute("shape", shape);
  geometry.setAttribute("age", age);
  geometry.instanceCount = 0;
  const colour = (hex) => ({ value: new THREE.Color(hex) });
  const uniforms = { ...picture.shared, uSmoke: colour(SMOKE.night), uTyres: colour(TYRES.night), uInk: colour("#0b0d24"), uEdge: colour("#8f88bd") };
  const material = new THREE.ShaderMaterial({
    name: "crash_papers",
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec4 place;
      attribute vec4 shape;
      attribute float age;
      varying vec2 vAt;
      varying vec4 vShape;
      varying float vAge;
      varying float vZ;
      void main() {
        vec2 p = position.xy * shape.xy;
        vec2 f = vec2(sin(place.w), cos(place.w));
        vec4 mv = viewMatrix * vec4(place.x + f.x * p.x + f.y * p.y, place.y, place.z + f.y * p.x - f.x * p.y, 1.0);
        vAt = p;
        vShape = shape;
        vAge = age;
        vZ = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      ${COVERED}
      uniform vec3 uSmoke;
      uniform vec3 uTyres;
      uniform vec3 uInk;
      uniform vec3 uEdge;
      varying vec2 vAt;
      varying vec4 vShape;
      varying float vAge;
      varying float vZ;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = p - i;
        f *= f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float cut(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-4), 0.0, 1.0); }
      void main() {
        if (covered(vZ - 0.02)) discard;
        float n = vShape.w;
        vec3 col = uSmoke;
        float a;
        vec2 at = vAt / vShape.xy;
        if (vShape.z < 0.5) {
          // Torn: a lobed mass, its rim ragged along the way it was thrown,
          // holes opening in it from its third drawing.
          vec2 p = vAt * vec2(0.45, 0.8) + n * 7.0;
          float body = length(at * vec2(1.0, 1.05)) - 0.55;
          body += 0.95 * (noise(p) - 0.5) + 0.34 * (noise(p * vec2(1.3, 4.6)) - 0.5) + 0.2 * (noise(vAt * vec2(1.5, 9.0) + n) - 0.5);
          float hole = noise(p * 1.3 + 11.0) + 0.25 * noise(p * vec2(3.0, 7.0)) - (1.5 - 0.95 * smoothstep(0.35, 1.0, vAge));
          a = cut(max(body, 0.55 * hole));
        } else if (vShape.z < 1.5) {
          // A bit: a few straight cuts, one edge catching the light.
          float d = -1.0;
          for (int k = 0; k < 4; k++) {
            float turn = (float(k) + 0.7 * hash(vec2(n, float(k)))) * 1.5708;
            d = max(d, dot(at, vec2(cos(turn), sin(turn))) - 0.35 - 0.5 * hash(vec2(float(k), n)));
          }
          a = cut(d);
          col = mix(uInk, uEdge, step(0.0, dot(at, vec2(0.3, 0.95)) - 0.12));
        } else {
          // A streak: whole where the tyre laid it last, torn to hairs behind,
          // with an arm of it thrown off to one side.
          float far = 0.5 - 0.5 * at.x;
          float wide = 0.22 + 0.55 * far;
          float wave = 1.0 * (noise(vec2(vAt.x * 0.5, n * 9.0)) - 0.5) * (0.15 + far);
          float d = abs(at.y + wave) - wide * (0.35 + 0.65 * noise(vec2(vAt.x * 1.5, n * 3.0 + sign(at.y + wave))));
          d += 0.3 * noise(vec2(vAt.x * 4.0, vAt.y * 13.0 + n * 5.0)) * (0.3 + far);
          float gap = noise(vec2(vAt.x * 0.9 + n * 3.0, vAt.y * 9.0)) - (1.15 - 0.62 * far - 0.4 * vAge);
          a = cut(max(max(d, gap), abs(at.x) - 0.99));
          col = uTyres;
        }
        if (a < 0.02) discard;
        gl_FragColor = vec4(col * a, a);
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "crash_papers";
  mesh.frustumCulled = false;
  mesh.renderOrder = -1; // under the sparks
  mesh.visible = false;
  picture.over.add(mesh);
  let count = 0;
  return {
    mesh,
    light(name) {
      uniforms.uSmoke.value.set(SMOKE[name] ?? SMOKE.night);
      uniforms.uTyres.value.set(TYRES[name] ?? TYRES.night);
    },
    begin() {
      count = 0;
    },
    put(x, y, z, way, long, wide, kind, seed, old) {
      place.setXYZW(count, x, y, z, way);
      shape.setXYZW(count, long, wide, kind, seed);
      age.setX(count++, old);
    },
    end() {
      if (!count && !mesh.visible) return;
      place.needsUpdate = shape.needsUpdate = age.needsUpdate = true;
      geometry.instanceCount = count;
      mesh.visible = count > 0;
    },
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}

/**
 * `parts`: the city's (its scene, its camera, the S4); `nav` the map;
 * `sparks` and `crunch` roam's own. `roadAt(x, y, z)`: the nearest lane's
 * heading, or null off the roads.
 */
export function createOverhead({ parts, picture, nav, sparks, crunch, roadAt = () => null, reduced = false }) {
  const papers = reduced ? null : createPapers(picture);
  const colour = { value: new THREE.Color(SHADE.night) };
  let shadow = null;
  let contact = null; // what lies under it otherwise: its own shadow,
  let pool = null; // and its lamps' light, which goes up with them
  let since = Infinity;
  let armed = null; // a hit waiting for its impact frame to be over
  let on = false;
  let t = 0;
  let slew = 0;
  let slammed = false;
  let shut = 0; // seconds the lens has been in something
  let off = 0;
  let mid = -LOW; // and how far to the right of its line the picture's middle is
  let wide = 25;
  let went = 0; // the car's average speed along the road
  let after = Infinity; // seconds of the world's since the slam
  // The road: the way along it, where the line the lens keeps to begins, and
  // where on it the lens is.
  const line = { way: 0, fx: 0, fz: 1, x: 0, z: 0, y: 0, at: 0 };
  const hit = { x: 0, y: 0, z: 0, side: 1 };
  const slam = { x: 0, y: 0, z: 0 };
  const streaks = [0, 1].map(() => ({ x: 0, z: 0, x1: 0, z1: 0, y: 0, on: false }));
  const bits = Array.from({ length: BITS }, () => ({ x: 0, z: 0, vx: 0, vz: 0, turn: 0, spin: 0, long: 0, wide: 0, seed: 0 }));
  const drawn = {};
  const matrix = new THREE.Matrix4();
  const lean = new THREE.Matrix4();
  const lay = new THREE.Matrix4();
  const road = new THREE.Matrix4();
  const e = new THREE.Euler(0, 0, 0, "YXZ");
  const q = new THREE.Quaternion();
  const v3 = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  const touch = { x: 0, y: 0, z: 0, nx: 0, nz: 0 };

  const along = (x, z) => (x - line.x) * line.fx + (z - line.z) * line.fz;
  /** To the right of the line, metres. */
  const across = (x, z) => (z - line.z) * line.fx - (x - line.x) * line.fz;
  const lensAt = (a, side, out) => Object.assign(out, { x: line.x + line.fx * a - line.fz * side, y: line.y + HIGH, z: line.z + line.fz * a + line.fx * side });
  /** Whether a lens `side` metres off can see the road from here to `far`
   *  metres on. */
  const room = (side, far) => {
    const from = { x: 0, y: 0, z: 0 };
    const at = { x: 0, y: 0, z: 0 };
    // (The map's columns are a quarter of a metre: a post up there is one.)
    for (let n = 0; n <= far * 5; n++) {
      const a = n / 5;
      lensAt(a, side, at);
      if (!nav.air(at.x, at.y, at.z, 0.3)) return false;
      if (n % 10) continue;
      Object.assign(from, { x: line.x + line.fx * a, y: line.y + 1.6, z: line.z + line.fz * a });
      if (nav.sight(from, at, 0.3) < 1) return false;
    }
    return true;
  };
  const stop = () => {
    on = false;
    armed = null;
    for (const s of streaks) s.on = false;
    if (shadow) shadow.visible = false;
    if (contact) contact.visible = true;
    if (pool) pool.visible = true;
  };

  return {
    matrix,
    /** The picture is its. */
    get on() {
      return on;
    },
    get t() {
      return t;
    },
    /** The way back down the road, as a heading. */
    get back() {
      return line.way + Math.PI;
    },
    /** Anything of it in the picture's own scene. */
    get shown() {
      return Boolean(papers?.mesh.visible);
    },
    /** The S4's own shape for its shadow, and every program it draws with. */
    async warm(renderer) {
      const s4 = parts.car?.car;
      if (reduced || !s4 || shadow) return;
      const solid = [];
      s4.traverseVisible((o) => o.isMesh && o.material.isMeshStandardMaterial && solid.push(o));
      const shape = await silhouette(s4, solid, true, 9000);
      shape.deleteAttribute("normal");
      shadow = new THREE.Mesh(shape, new THREE.ShaderMaterial({
        name: "crash_shadow",
        side: THREE.DoubleSide,
        uniforms: { uShade: colour },
        vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: "uniform vec3 uShade; void main() { gl_FragColor = vec4(uShade, 1.0); }",
      }));
      shadow.name = "crash_shadow";
      shadow.frustumCulled = false;
      shadow.matrixAutoUpdate = false;
      shadow.renderOrder = 1;
      parts.scene.add(shadow);
      contact = parts.scene.getObjectByName("s4_contact_shadow") ?? null;
      pool = parts.scene.getObjectByName("s4_lamps_on_road") ?? null;
      await renderer.compileAsync(shadow, parts.camera, parts.scene);
      shadow.visible = false;
    },
    /** The S4 hit something: `struck` is vehicle.js's hit, `came` how fast
     *  it was going before it, (vx, vz) which way; `state` what else is on
     *  (see mayStart). */
    hit(struck, car, came, vx, vz, state) {
      if (on || armed || !mayStart({ came, closing: struck.closing, since, reduced, ...state })) return;
      armed = { way: Math.atan2(vx, vz) };
      Object.assign(hit, { x: struck.x, y: car.y, z: struck.z });
      // The side of the S4 it is on: by which way it pushed, or for one met
      // head on by where along the nose.
      const fx = Math.sin(car.heading);
      const fz = Math.cos(car.heading);
      const pushed = struck.nx * fz - struck.nz * fx;
      const left = (struck.x - car.x) * fz - (struck.z - car.z) * fx;
      hit.side = Math.sign(Math.abs(pushed) > 0.35 ? -pushed : left) || 1;
      slew = hit.side * (12 + 8 * clamp((struck.closing - CLOSING) / 14, 0, 1)) * DEG;
    },
    /** The impact frame is down: cut, if there was a hit and there is room.
     *  True on that frame. */
    begin(car, vx, vz, light) {
      if (!armed) return false;
      const { way } = armed;
      armed = null;
      // Along the road, if it was going down one, and not across it.
      const lane = roadAt(car.x, car.y, car.z);
      line.way = way;
      if (lane !== null) {
        const turned = wrap(lane - way);
        if (Math.abs(turned) < 50 * DEG) line.way = lane;
        else if (Math.abs(turned) > 130 * DEG) line.way = lane + Math.PI;
      }
      line.fx = Math.sin(line.way);
      line.fz = Math.cos(line.way);
      Object.assign(line, { x: car.x, y: car.y, z: car.z });
      const pace = Math.max(0, vx * line.fx + vz * line.fz);
      const far = Math.min(34, pace * PACE * LASTS + 8);
      if (!room(0, far)) return false;
      off = ASIDE.find((side) => !side || room(side, far));
      const over = (vz * line.fx - vx * line.fz) * PACE * LASTS;
      mid = clamp(0.4 * over, -SWAY, SWAY) - LOW;
      wide = 2 * HALF * parts.camera.aspect;
      // (The lens is that far past the car, for the car to be a third in.)
      line.at = wide / 6;
      went = pace * PACE;
      t = since = 0;
      slammed = false;
      shut = 0;
      on = true;
      colour.value.set(SHADE[light] ?? SHADE.night);
      papers.light(light);
      if (contact) contact.visible = false;
      sparks.burst(hit.x, car.y + 0.9, hit.z, this.back, 1);
      return true;
    },
    /** Straight back to the player's own camera: what lies on the road stays
     *  there until it is done. */
    stop,
    /** The seconds of a frame of `dt` the world moves for, `step` being
     *  what it otherwise would. */
    pace: (dt, step) => (on ? dt * PACE : step),
    /** A frame that is not its own: the clock runs on. */
    wait(dt) {
      since += dt;
    },
    /**
     * One frame of it, `dt` the player's seconds: the lens, into `pose`,
     * and the car's own turning, into `matrix`. False when it is over.
     */
    frame(dt, car, vx, vz, pose) {
      t += dt;
      went += ((vx * line.fx + vz * line.fz) * PACE - went) * (1 - Math.exp(-dt / 0.5));
      const ahead = along(car.x, car.z);
      line.at += lensSpeed(t, ahead - line.at, went, wide) * dt;
      const eye = lensAt(line.at, off, v3);
      // (A wire it goes through is nothing.)
      shut = nav.air(eye.x, eye.y, eye.z, 0.1) ? 0 : shut + dt;
      if (shut > 0.1 || t >= LASTS || Math.abs(across(car.x, car.z) - mid) > LOST || Math.abs(ahead - line.at) > wide / 2) {
        stop();
        return false;
      }
      pose.position.copy(eye);
      // (A hair toward the left of the way it goes, which is up the picture.)
      pose.target.set(eye.x + line.fz * 0.002, eye.y - 10, eye.z - line.fx * 0.002);
      pose.fov = FOV;
      pose.shift = -(off - mid) / HALF;

      poseAt(t, slew, drawn);
      if (pool) pool.visible = drawn.pitch < 9 * DEG;
      matrix.makeRotationY(drawn.yaw).setPosition(0, drawn.up, 0);
      matrix.multiply(lean.makeTranslation(0, AXLE.y, AXLE.z)).multiply(lean.makeRotationX(drawn.pitch)).multiply(lean.makeRotationZ(drawn.roll)).multiply(lean.makeTranslation(0, -AXLE.y, -AXLE.z));
      // The shadow: that, laid down the light onto the road under the car.
      road.compose(v3.set(car.x, car.y, car.z), q.setFromEuler(e.set(car.slope, car.heading, car.camber)), one);
      if (shadow) {
        const turned = wrap(line.way - car.heading);
        const sx = -DOWN * Math.cos(turned) - BACK * Math.sin(turned);
        const sz = DOWN * Math.sin(turned) - BACK * Math.cos(turned);
        lay.set(1, sx, 0, 0, 0, 0, 0, 0.035, 0, sz, 1, 0, 0, 0, 0, 1);
        shadow.matrix.multiplyMatrices(road, lay.multiply(matrix));
        shadow.matrixWorldNeedsUpdate = true;
        shadow.visible = true;
      }

      if (!slammed && t >= SLAM) {
        slammed = true;
        after = 0;
        crunch.thump(1);
        // Under the tail, where it came down.
        v3.set(0, 0, -1.9).applyMatrix4(road);
        Object.assign(slam, { x: v3.x, y: car.y, z: v3.z });
        sparks.burst(slam.x, slam.y + 0.5, slam.z, this.back, 1);
        for (const b of bits) {
          const turn = line.way + Math.PI + (Math.random() - 0.5) * 3.6;
          const fast = 3 + 9 * Math.random();
          Object.assign(b, {
            x: slam.x + (Math.random() - 0.5) * 1.6,
            z: slam.z + (Math.random() - 0.5) * 1.6,
            vx: Math.sin(turn) * fast + vx * 0.7,
            vz: Math.cos(turn) * fast + vz * 0.7,
            turn: Math.random() * 6,
            spin: (Math.random() - 0.5) * 30,
            long: 0.09 + 0.2 * Math.random() ** 2,
            wide: 0.06 + 0.07 * Math.random(),
            seed: Math.random() * 40,
          });
        }
      }
      if (t >= DONE - 0.1) {
        // From both rear wheels, to wherever they have got.
        streaks.forEach((s, n) => {
          const w = car.rear[n];
          if (!s.on) Object.assign(s, { on: true, x: w.x, z: w.z, y: w.y });
          Object.assign(s, { x1: w.x, z1: w.z });
        });
      }
      return true;
    },
    /** Where it throws sparks this frame: along the flank it struck with,
     *  and then off the nose it stands on; or null. */
    scrape(car) {
      if (!on || t > HANGS - 0.1) return null;
      const nose = t > RISES;
      v3.set(nose ? hit.side * 0.5 : hit.side * 0.95, 0, nose ? 2.2 : 1.6 - 2.4 * (t / RISES)).applyMatrix4(matrix).applyMatrix4(road);
      return Object.assign(touch, { x: v3.x, y: car.y + (nose ? 0.15 : 0.95), z: v3.z, nx: hit.side * -Math.cos(car.heading), nz: hit.side * Math.sin(car.heading) });
    },
    /** The papers, `dt` the world's seconds. They go on after the cut back. */
    draw(dt) {
      if (!papers) return;
      papers.begin();
      after += dt;
      if (on && t >= SLAM && t < SLAM + SMOKES) {
        // Four drawings.
        const n = Math.floor(((t - SLAM) / SMOKES) * 4);
        const size = [1.3, 2.3, 3.0, 3.4][n];
        papers.put(slam.x - line.fx * size * 0.75 + line.fz * 0.9, slam.y + 0.3, slam.z - line.fz * size * 0.75 - line.fx * 0.9, line.way, size * 1.25, size, 0, 3 + n * 0.13, n / 3);
      }
      for (const s of streaks) {
        const long = Math.hypot(s.x1 - s.x, s.z1 - s.z) / 2;
        if (!s.on || long < 0.4) continue;
        papers.put((s.x + s.x1) / 2, s.y + 0.05, (s.z + s.z1) / 2, Math.atan2(s.x1 - s.x, s.z1 - s.z), long, 0.85, 2, s === streaks[0] ? 1.3 : 4.7, clamp((t - DONE) / (LASTS - DONE), 0, 1));
      }
      if (after < STAYS) {
        const k = (1 - Math.exp(-4 * after)) / 4;
        for (const b of bits) papers.put(b.x + b.vx * k, slam.y + 0.05, b.z + b.vz * k, b.turn + b.spin * k, b.long, b.wide, 1, b.seed, 0);
      }
      papers.end();
    },
    /** All of it away: the car has been picked up, or put down. */
    clear() {
      stop();
      after = Infinity;
      papers?.begin();
      papers?.end();
    },
    /** A new visit: its first counts. */
    fresh() {
      since = Infinity;
    },
    dispose() {
      this.clear();
      papers?.dispose();
      if (!shadow) return;
      shadow.removeFromParent();
      shadow.geometry.dispose();
      shadow.material.dispose();
      shadow = null;
    },
  };
}
