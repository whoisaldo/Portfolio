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
      // Frame the registration beside the light before the dial enters.
      const trunk = mix(-0.015 * (1 - k), 0.035 + 0.21 * k, portrait);
      target.set(x + trunk, 0.78 + 0.37 * k, z + 1.7 * (1 - k));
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
    const { x, z, heading, slip } = poseAt(Math.min(3.8, d), clamp(aspect / 1.6, 0.4, 1));
    // Follow the lamp out of the ink. Start low on the front quarter
    // before crossing the path of the rear axle in one continuous arc.
    const turn = smooth(ramp(0.3, 1.02, d));
    const a = heading + slip + mix(0.382, 0.331, portrait) + (d - 0.32) * 0.68;
    const r = mix(5.73, 7.75, portrait) + 1.55 * (d - 0.32);
    const lead = mix(0.203, 0.128, portrait);
    const k = ramp(KICK, HANDOFF, s);
    const pull = smooth(ramp(1.5, 3.6, d));
    const track = smooth(ramp(0.75, 2.2, d));
    position.set(
      mix(x + r * Math.sin(a), -1.85 - 5.2 * track + 7.35 * pull, turn),
      mix(0.37, 0.56 + 1.25 * k + 2.8 * pull, turn),
      mix(z + r * Math.cos(a), 11.52 + 5 * portrait + 2.2 * pull, turn),
    );
    target.set(
      mix(x + lead * Math.cos(a), mix(x + 1.15 - 1.02 * portrait, -2.5, pull), turn),
      mix(0.817 + 0.1 * portrait, 0.94 + 1.95 * pull, turn),
      mix(z - lead * Math.sin(a), mix(z, -4, pull), turn),
    );
    const lens = 31.5 + portrait * 17.5 - 5.4 * smooth(ramp(1.78, 2.34, aspect));
    out.fov = mix(lens, 36 + 5 * smooth(ramp(0.75, 1.35, d)) + portrait * 20, turn);
    roll = mix(0.044, 0.056 * (1 - k) ** 2, turn) - 0.07 * Math.sin(Math.PI * turn);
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
  const rim = () => ({ hub: new Vector3(), top: new Vector3(), back: new Vector3(), contact: new Vector3() });
  const front = rim(),
    rear = rim();
  const axis = new Vector3(),
    origin = new Vector3();
  function projectRim(wheel, side, camera, out) {
    if (!wheel) return null;
    // Use the axle rather than the spinning spokes to find the plane of
    // the wheel. The front pair also counter-steer during the slide.
    const r = rig.radius;
    axis.setFromMatrixColumn(wheel.matrixWorld, 0).normalize();
    origin.setFromMatrixPosition(wheel.matrixWorld).addScaledVector(axis, side * 0.115);
    out.hub.copy(origin).project(camera);
    out.top.copy(origin);
    out.top.y += r * 0.79;
    out.top.project(camera);
    out.back
      .set(-axis.z, 0, axis.x)
      .multiplyScalar(-r * 0.79)
      .add(origin)
      .project(camera);
    out.contact.copy(origin);
    out.contact.y -= r;
    out.contact.project(camera);
    return out;
  }
  const contactTrail = Array.from({ length: 16 }, () => new Vector3());
  return (camera, d) => {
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
    const side = eye.x > 0 ? 1 : -1;
    marks.front = projectRim(rig.wheels?.[side > 0 ? 0 : 1], side, camera, front);
    marks.rear = projectRim(rig.wheels?.[side > 0 ? 2 : 3], side, camera, rear);
    // Sample the same spline as the six exposures, now at ground level.
    // The spray stays on the pavement as the camera rounds the boot.
    marks.wake = null;
    if (marks.rear && d > 0.38 && d < 2.55) {
      const scale = clamp(camera.aspect / 1.6, 0.4, 1);
      const step = mix(0.025, 0.053, smooth(ramp(0.43, 1.52, d)));
      contactTrail[0].copy(marks.rear.contact);
      for (let i = 1; i < contactTrail.length; i++) {
        const { x, z, heading, slip } = poseAt(d - step * i, scale);
        const cos = Math.cos(heading + slip),
          sin = Math.sin(heading + slip);
        contactTrail[i]
          .set(x + 0.91 * side * cos - 1.416 * sin, 0.035, z - 0.91 * side * sin - 1.416 * cos)
          .project(camera);
      }
      marks.wake = contactTrail;
    }
    return marks;
  };
}
