// src/braindance/roam/passes.js: another car whipping past, in free roam.
//
// The S4 going by a car close to its side, much faster than it (or the two
// of them toward each other), is heard as a breath of air on that side, the
// lens is shoved an arm's breadth away from it for an eighth of a second,
// and three or four flat pale streaks hang down that side of the picture
// for two drawings. One it all but touched counts toward the street's pay
// (street.js).
// It does pull the S4 along a little (vehicle.js, `tow`): the closer and the
// faster, the more, and more off one that is moving than off a parked one.
//
// A car on the move is always one. A kerb parked full is one as it begins,
// and one more every second and a bit for as long as it goes on: a whoosh
// for each of forty parked cars would be a noise and not a moment.
//
// It also says what is coming: `lean`, the side the next one goes by the
// lens on, for the show's camera (director.js) to lean to; and it has the
// cars that close drawn right up to the lens (`by`, src/world/traffic.js).
import * as THREE from "three";
import { COVERED } from "./picture.js";

export const CLOSE = 3; // metres between the S4's side and the car's
export const FAST = 60 / 3.6; // m/s between the two
export const SHAVE = 1.1; // metres that are a hair's breadth: in its own lane nothing comes that near
export const NUDGE = 0.12; // seconds, and metres
const HALF = 0.92; // the S4's half width
const COMING = 0.7; // seconds before it is beside the lens
const ROW = 1.2; // seconds between two of a kerb's
const APART = 0.22; // and between any two on a side
const TWOS = 1 / 12;
const DRAWINGS = 2;
const MOST = 4;

/** What going by one is worth, 0..1 (vehicle.js). */
export const towOf = ({ gap, closing, standing }) => {
  const near = 1 - Math.min(1, Math.max(0, gap / CLOSE));
  const quick = Math.min(1, Math.max(0, (closing - FAST) / 30));
  return (standing ? 0.16 : 0.34) * (0.35 + 0.65 * near) * (0.5 + 0.5 * quick);
};

export function createPasses({ picture = null, crunch = null, reduced = false } = {}) {
  const attribute = (size) => new THREE.InstancedBufferAttribute(new Float32Array(MOST * size), size).setUsage(THREE.DynamicDrawUsage);
  const place = attribute(4);
  const along = attribute(3);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0.35, 1, 0, 0.35, -1, 0, 1, 0, 0]), 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  geometry.setAttribute("place", place);
  geometry.setAttribute("along", along);
  geometry.instanceCount = 0;
  // Placed as the lens sees them (they hang in the picture for a drawing,
  // as the speed lines do), from the end by the lens to the far one.
  const material = new THREE.ShaderMaterial({
    name: "pass_streaks",
    side: THREE.DoubleSide,
    blending: THREE.NoBlending,
    depthTest: false,
    uniforms: { ...picture?.shared, uPale: { value: new THREE.Color("#e3ebf2") } },
    vertexShader: /* glsl */ `
      attribute vec4 place;
      attribute vec3 along;
      varying float vZ;
      void main() {
        vec3 at = place.xyz + along * position.x;
        vec2 side = normalize(vec2(-along.y, along.x) - at.xy / at.z * vec2(-along.z, along.z) + 1e-5);
        at.xy += side * position.y * place.w;
        vZ = -at.z;
        gl_Position = projectionMatrix * vec4(at, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${COVERED}
      uniform vec3 uPale;
      varying float vZ;
      void main() {
        if (covered(vZ)) discard;
        gl_FragColor = vec4(uPale, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "pass_streaks";
  mesh.frustumCulled = false;
  mesh.visible = false;
  picture?.over.add(mesh);

  // The cars gone by a moment ago, and the ones drawn right up to the lens.
  const gone = new Map();
  const shown = new Set();
  const lastOn = { [-1]: -9, 1: -9 };
  const rowOn = { [-1]: -9, 1: -9 };
  let clock = 0;
  let lean = 0;
  let count = 0;
  let shaved = 0;
  // The nudge: which way over the ground, and how long since.
  const nudge = { x: 0, z: 0, t: 1 };
  // The streaks: which side, how far over, and what is left of them.
  const streak = { side: 1, out: 0, left: 0, t: 0 };

  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const over = new THREE.Vector3();
  const p = new THREE.Vector3();
  const seen = (x, y, z, pose, out) => {
    p.set(x, y, z);
    if (pose) p.sub(pose.position);
    return out.set(p.dot(right), p.dot(over), -p.dot(forward));
  };
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const draw = (car, ux, uz, pose) => {
    forward.subVectors(pose.target, pose.position).normalize();
    right.set(-forward.z, 0, forward.x).normalize();
    over.crossVectors(right, forward);
    // Along the way it goes, from just in front of the lens on; for a lens
    // up in the air, along the S4.
    const high = pose.position.y - car.y > 4;
    const looks = forward.x * ux + forward.z * uz >= 0 ? 1 : -1;
    const lens = (pose.position.x - car.x) * ux + (pose.position.z - car.z) * uz;
    const n = 3 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) {
      const from = high ? -3.5 + 2 * Math.random() : lens + looks * (1.5 + 1.6 * Math.random());
      const to = from + (high ? 1 : looks) * (3 + 3.5 * Math.random());
      const side = streak.side * (streak.out + 0.25 * (Math.random() - 0.5));
      const y = car.y + 0.3 + (1.15 * (i + Math.random())) / n;
      seen(car.x + ux * from - uz * side, y, car.z + uz * from + ux * side, pose, a);
      seen(car.x + ux * to - uz * side, y, car.z + uz * to + ux * side, pose, b);
      place.setXYZW(i, a.x, a.y, Math.min(a.z, -0.3), (high ? 0.035 : 0.011) + 0.009 * Math.random());
      along.setXYZ(i, b.x - a.x, b.y - a.y, b.z - a.z);
    }
    place.needsUpdate = along.needsUpdate = true;
    geometry.instanceCount = n;
    mesh.visible = true;
  };

  const clear = () => {
    for (const slot of shown) slot.by = 0;
    shown.clear();
    gone.clear();
    lean = 0;
    nudge.t = 1;
    streak.left = 0;
    mesh.visible = false;
  };
  return {
    mesh,
    get shown() {
      return mesh.visible;
    },
    /** -1 to 1: the side of the S4's way (1 right) the next one goes by on. */
    get lean() {
      return lean;
    },
    /** How many have gone by. */
    get count() {
      return count;
    },
    /** And how many of them within SHAVE. */
    get shaved() {
      return shaved;
    },
    /**
     * What is coming, before the camera is placed: the S4 (`car`) going
     * (vx, vz), the `cars` near it (yield.js's `around`), and how far behind
     * its middle the lens is. `all`: every one of them may be drawn right up
     * to the lens (the show's camera, which keeps out of them).
     */
    watch(dt, car, vx, vz, cars, behind = 5.2, all = false) {
      clock += dt;
      lean = 0;
      for (const slot of shown) slot.by = 0;
      shown.clear();
      const pace = Math.hypot(vx, vz);
      let soonest = COMING;
      const by = [];
      for (const [slot, at] of gone) if (clock - at > 2) gone.delete(slot);
      for (const o of cars) {
        if (all) {
          o.slot.by = 1;
          shown.add(o.slot);
        }
        if (pace < 3) continue;
        const ux = vx / pace;
        const uz = vz / pace;
        const dx = o.x - car.x;
        const dz = o.z - car.z;
        const ahead = dx * ux + dz * uz;
        const across = dz * ux - dx * uz;
        const gap = Math.abs(across) - HALF - Math.abs(o.fx * ux + o.fz * uz) * o.hw - Math.abs(o.fz * ux - o.fx * uz) * o.hl;
        // How fast the S4 comes up on it, and it goes by.
        const closing = pace - (o.vx * ux + o.vz * uz);
        if (gap <= 0 || gap > CLOSE || closing < FAST) continue;
        o.slot.by = 1;
        shown.add(o.slot);
        const side = Math.sign(across);
        const beside = (ahead + behind) / closing;
        if (beside > -0.1 && beside < soonest) {
          soonest = beside;
          lean = side;
        }
        if (ahead / closing > 0.06 || ahead < -4 || gone.has(o.slot)) continue;
        gone.set(o.slot, clock);
        by.push({ side, closing, gap, standing: o.v === undefined, ux, uz });
      }
      return by;
    },
    /** The ones that went by (`watch`'s), heard, felt and drawn, once the
     *  camera is placed; and the nudge, put into `pose`. */
    show(dt, car, by, pose) {
      // The shove out of a slide goes by as air too.
      if (car.fired > 0.3) crunch?.pass(0.35 + 0.5 * car.fired, 0, 0.9);
      const lx = pose.target.x - pose.position.x;
      const lz = pose.target.z - pose.position.z;
      for (const o of by) {
        if (clock - lastOn[o.side] < APART) continue;
        if (o.standing) {
          if (clock - rowOn[o.side] < ROW) continue;
          rowOn[o.side] = clock;
        }
        lastOn[o.side] = clock;
        count++;
        if (o.gap < SHAVE) shaved++;
        car.tow = Math.max(car.tow ?? 0, towOf(o));
        // Over the ground, the way to it; and which side of the picture that is.
        const ax = -o.uz * o.side;
        const az = o.ux * o.side;
        const heard = az * lx - ax * lz >= 0 ? 1 : -1;
        crunch?.pass(Math.min(1, Math.max(0, (o.closing - FAST) / 45)), heard, o.standing ? 0.6 : 1);
        if (reduced) continue;
        Object.assign(nudge, { x: -ax, z: -az, t: 0 });
        Object.assign(streak, { side: o.side, out: HALF + 0.35 + Math.min(1, o.gap * 0.4), left: DRAWINGS, t: TWOS, ux: o.ux, uz: o.uz });
      }
      if (reduced) return;
      if (streak.left > 0 || mesh.visible) {
        streak.t += dt;
        if (streak.t >= TWOS) {
          streak.t %= TWOS;
          if (streak.left-- > 0) draw(car, streak.ux, streak.uz, pose);
          else {
            streak.left = 0;
            mesh.visible = false;
          }
        }
      }
      if (nudge.t < NUDGE) {
        const k = NUDGE * Math.sin((nudge.t / NUDGE) * Math.PI);
        for (const at of [pose.position, pose.target]) {
          at.x += nudge.x * k;
          at.z += nudge.z * k;
        }
        nudge.t += dt;
      }
    },
    clear,
    dispose() {
      clear();
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}
