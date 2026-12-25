// src/braindance/roam/stance.js: how the S4 sits, drawn much larger than
// life.
//
// The simulation (vehicle.js) says where the wheels are on the ground; this
// is what stands on them. The body heels out of a turn by up to nine degrees,
// lifts its nose under power and drops it under the brakes, on springs loose
// enough to swing past and come back, while the four wheels stay on the road.
// And thrown into a fast handbrake turn the whole car tips up onto its
// outside pair: the inside two leave the ground, hang there, and drop.
//
// It changes nothing the car does, only how it is drawn. The model is as it
// was: its four hubs hang from one node put between them and the car, and
// that node is where the ground has them while the car's own is the body.
import * as THREE from "three";

const DEG = Math.PI / 180;
export const HEEL = 9 * DEG; // the most the body leans on its wheels
const HEEL_AT = 10.5; // m/s2 across, for all of it
const SQUAT = 3.4 * DEG; // nose up, all of it at full power off the line
const SQUAT_AT = 6.5;
const DIVE = 4.2 * DEG; // and down, on the brakes
const DIVE_AT = 12;
const SPRING = 11; // 1/s
const DAMP = 0.5; // of what would stop it swinging
export const LIFT = 17 * DEG; // the most two wheels come up by
const LIFT_FROM = 15; // m/s, and all of it 9 m/s faster
const HANG = 0.75; // seconds it is held up at most
const TIP = 0.87; // metres from the middle to the edge it tips on
const FALL = 5.5; // rad/s2

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createStance() {
  const s = {
    // The body on its wheels, and the car on its outside pair (positive with
    // the left side up); whether the inside wheels are clear of the road.
    roll: 0,
    pitch: 0,
    lift: 0,
    up: false,
    // This frame: two wheels just left the ground; and how hard they came
    // back down, 0..1, and on which side (1 left).
    left: false,
    landed: 0,
    side: 1,
  };
  let rollV = 0;
  let pitchV = 0;
  let liftV = 0;
  let held = 0;
  let ready = true;
  return {
    s,
    clear() {
      s.roll = s.pitch = s.lift = s.landed = rollV = pitchV = liftV = held = 0;
      s.up = s.left = false;
      ready = true;
    },
    /** One frame of `car` (vehicle.js's), `hand` its handbrake. `more` of
     *  the body's roll, for a lens that is low enough to show it. */
    frame(dt, car, hand, more = 1) {
      s.left = false;
      s.landed = 0;
      if (dt <= 0) return s;
      const pace = Math.hypot(car.v, car.slide);
      const heel = HEEL * more;
      const roll = clamp(car.across / HEEL_AT, -1, 1) * heel;
      const pitch = car.surge > 0 ? -SQUAT * Math.min(1, car.surge / SQUAT_AT) : DIVE * Math.min(1, -car.surge / DIVE_AT);
      // (In steps a spring is steady at, however long the frame.)
      const n = Math.ceil(dt * 120);
      const h = dt / n;
      for (let k = 0; k < n; k++) {
        rollV += (SPRING * SPRING * (roll - s.roll) - 2 * DAMP * SPRING * rollV) * h;
        s.roll = clamp(s.roll + rollV * h, -heel, heel);
        pitchV += (SPRING * SPRING * (pitch + car.nod * 3 - s.pitch) - 2 * DAMP * SPRING * pitchV) * h;
        s.pitch = clamp(s.pitch + pitchV * h, -DIVE, DIVE);
      }
      // Up, once each time Space is pulled: fast enough, turning hard and
      // the tail well out.
      if (!hand && !s.up) ready = true;
      const going = clamp((pace - LIFT_FROM) / 9, 0, 1);
      if (ready && hand && going > 0 && car.slip > 14 * DEG && Math.abs(car.across) > 3 && !car.touching) {
        ready = false;
        s.up = s.left = true;
        s.side = Math.sign(car.across);
        held = 0;
        liftV = 0;
      }
      if (s.up) {
        held += dt;
        const size = Math.abs(s.lift);
        const most = LIFT * (0.45 + 0.55 * going);
        let to = size;
        if (held < HANG && going > 0 && car.slip > 8 * DEG && !car.touching) {
          to += (most - size) * (1 - Math.exp(-dt * 9));
          liftV = 0;
        } else {
          liftV += FALL * dt;
          to -= liftV * dt;
        }
        if (to <= 0) {
          s.up = false;
          to = 0;
          s.landed = clamp(liftV / 1.8, 0.25, 1);
          // The springs take it.
          rollV -= s.side * 1.4 * s.landed;
        }
        s.lift = to * s.side;
      }
      return s;
    },
  };
}

/**
 * The S4 as drawn: `pose` is what car.js's `free` is given (the car's own
 * figures with the body's place and turn in place of the ground's), and the
 * hubs are hung where the wheels are.
 */
export function createRide(model) {
  const parts = model?.userData?.parts ?? {};
  const hubs = new THREE.Group();
  hubs.name = "s4_on_the_road";
  hubs.matrixAutoUpdate = false;
  const homes = new Map();
  if (model) {
    // (Each wheel's own hub and no more: the group they all hang in has the
    // lamps, the glass and the floor in it too, and those lean with the body.)
    const wheels = [parts.steer_fl, parts.steer_fr, parts.wheel_rl?.parent, parts.wheel_rr?.parent].filter(Boolean);
    model.add(hubs);
    for (const o of wheels) {
      homes.set(o, o.parent);
      hubs.add(o);
    }
  }
  const pose = {};
  const e = new THREE.Euler(0, 0, 0, "YXZ");
  const road = new THREE.Matrix4();
  const lean = new THREE.Matrix4();
  const tip = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const at = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  const size = new THREE.Vector3();
  const place = (m, x, y, z, pitch, yaw, roll) => m.compose(at.set(x, y, z), q.setFromEuler(e.set(pitch, yaw, roll)), one);
  return {
    pose,
    /** This frame's, from the simulation's `car` and the stance's `s`.
     *  `thrown`: what a crash does to all of it (overhead.js), or null. */
    frame(car, s, thrown = null) {
      Object.assign(pose, car);
      // The wheels: on the ground, or tipped up about the outside pair's.
      place(road, car.x, car.y, car.z, car.slope, car.heading, car.camber);
      if (s.lift) {
        const edge = -Math.sign(s.lift) * TIP;
        road.multiply(tip.makeTranslation(edge, 0, 0)).multiply(lean.makeRotationZ(s.lift)).multiply(tip.makeTranslation(-edge, 0, 0));
      }
      if (thrown) road.multiply(thrown);
      // The body, leaning about a line low down between them.
      const body = tip.copy(road).multiply(place(lean, 0, 0.25, 0, s.pitch, 0, s.roll)).multiply(hubs.matrix.makeTranslation(0, -0.25, 0));
      body.decompose(at, q, size);
      e.setFromQuaternion(q);
      pose.x = at.x;
      pose.y = at.y;
      pose.z = at.z;
      pose.heading = e.y;
      pose.pitch = e.x;
      pose.roll = e.z;
      pose.ground = car.y;
      hubs.matrix.copy(body).invert().multiply(road);
      hubs.matrixWorldNeedsUpdate = true;
      return pose;
    },
    /** The wheels back in their arches, for the recording. */
    clear() {
      hubs.matrix.identity();
      hubs.matrixWorldNeedsUpdate = true;
    },
    dispose() {
      this.clear();
      if (!model) return;
      for (const [o, home] of homes) home.add(o);
      hubs.removeFromParent();
    },
  };
}
