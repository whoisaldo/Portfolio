// All motion here is sampled at song time. In particular, the tracking
// camera and the wheels use the same displacement, even after a slow frame.
import { Vector3 } from "three";
import { clamp, poseAt } from "../three/drift/path.js";
import { CITY_IN, DROP, HANDOFF, IGNITION, KICK } from "../lib/cues.js";

const mix = (a, b, k) => a + (b - a) * k;
const ramp = (a, b, t) => clamp((t - a) / (b - a), 0, 1);
const smooth = (t) => t * t * (3 - 2 * t);

// The S4 eases off the brake, then accelerates down the boulevard. The cut
// on David's eye bridges this stretch of road and the drift at the junction.
export function runUp(s, out = {}) {
  const t = Math.max(0, s - IGNITION - 0.72);
  out.x = 2.6;
  out.z = 4.5 - 2.9 * t * t;
  out.speed = 5.8 * t;
  out.heading = Math.PI;
  out.slip = 0;
  return out;
}

const mark = {};
export function introCamera(s, aspect, out) {
  const portrait = smooth(ramp(1.45, 0.5, aspect));
  const d = s - DROP;
  const { position, target } = out;
  out.shift = 0;
  let roll = 0;

  if (s < IGNITION) {
    // Descend between the towers through the light from the billboards.
    const k = ramp(CITY_IN, IGNITION, s);
    position.set(6 - 9 * k, 52 - 37 * k, 22 - 48 * k);
    target.set(-7 + 12 * k, 3 + 19 * k, -94);
    out.fov = 54 + 9 * k;
    roll = mix(-0.09, 0.035, k);
  } else if (d < 0) {
    const { x, z } = runUp(s, mark);
    const cut = IGNITION + 1.83;
    if (s < cut) {
      // Low rear three-quarter. The brake lights come on with the starter.
      const k = ramp(IGNITION, cut, s);
      const back = mix(1, 1.43, portrait);
      position.set(x - (1.34 + 2.54 * k) * back, 0.81 - 0.48 * k, z + (3.22 + 2.58 * k) * back);
      target.set(x - 0.42 * (1 - k), 0.78 + 0.37 * k, z + 1.7 * (1 - k));
      out.fov = 35 + 7 * k + portrait * 15;
      roll = 0.042 * (1 - k);
    } else {
      // A wheel-height camera car pulling ahead as the revs climb.
      const k = ramp(cut, DROP, s);
      position.set(x - 3.1 - 1.35 * portrait + 0.55 * k, 0.27 + 0.42 * k, z - 0.3 - 6.2 * k - 1.6 * portrait);
      target.set(x, 0.66 + 0.2 * k, z - 1.24 + 0.9 * k);
      out.fov = 44 - k * 11 + portrait * 18;
      roll = -0.084 + 0.046 * k;
    }
  } else {
    const { x, z } = poseAt(Math.min(3.8, d), clamp(aspect / 1.6, 0.4, 1));
    if (s < KICK) {
      // Track the nose as it comes into the intersection.
      const k = ramp(DROP, KICK, s);
      position.set(x - 5 + k * 0.6, 0.45, z + 4.5 + 1.3 * k + 2 * portrait);
      target.set(x + 0.68 * (1 - portrait), 0.91, z);
      out.fov = 32 + k * 7 + portrait * 20;
      roll = -0.088 * (1 - 0.5 * k);
    } else {
      // The camera passes across the car's wake, then lets it drive away.
      const k = ramp(KICK, HANDOFF, s);
      const pull = smooth(ramp(1.5, 3.6, d));
      const track = smooth(ramp(0.75, 2.2, d));
      position.set(-1.85 - 5.2 * track + 7.35 * pull, 0.56 + 1.25 * k + 2.8 * pull, 11.52 + 5 * portrait + 2.2 * pull);
      target.set(mix(x + 1.32 - 1.12 * portrait, -2.5, pull), 0.94 + 1.95 * pull, mix(z, -4, pull));
      out.fov = 36 + 5 * smooth(ramp(0.75, 1.35, d)) + portrait * 20;
      roll = 0.056 * (1 - k) ** 2;
    }
  }
  return roll;
}

// Project the S4 after the roll and camera shake. Reuse the vectors and
// compute the point where the nearer rear tyre touches the wet street.
export function createInkMarks(car, lamps, rig) {
  const eye = new Vector3();
  const position = new Vector3();
  const lampsOnCar = [lamps.lampL, lamps.lampR, lamps.tailL, lamps.tailR];
  const marks = { lights: lampsOnCar.map(() => new Vector3()), eye, tyre: null };
  const tyre = new Vector3();
  return (camera) => {
    car.worldToLocal(eye.copy(camera.position));
    for (let i = 0; i < lampsOnCar.length; i++) {
      marks.lights[i].copy(lampsOnCar[i]).applyMatrix4(car.matrixWorld).project(camera);
    }
    let distance = Infinity;
    for (const rear of rig.rears) {
      rear.getWorldPosition(position);
      const d = position.distanceToSquared(camera.position);
      if (d < distance) {
        distance = d;
        tyre.copy(position);
        tyre.y -= rig.radius;
      }
    }
    marks.tyre = Number.isFinite(distance) ? tyre.project(camera) : null;
    return marks;
  };
}
