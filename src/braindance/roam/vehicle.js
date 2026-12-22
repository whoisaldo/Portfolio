// src/braindance/roam/vehicle.js: the S4, driven.
//
// Arcade, on purpose: it should feel right the first time someone holds W,
// and like a chase in an animated show the first time they touch Space.
// The car has a velocity over the ground and a yaw rate of its own, and the
// two are only joined by its tyres. Each axle holds sideways by its slip
// angle (the way its rubber points against the way it is going) up to what
// the weight on it allows, and the weight goes forward under the brakes and
// back under power. The front pushing one way and the rear the other is
// what turns it. Below a walking-pace corner there is no slip to speak of
// and the bicycle model turns it, as it would a parked car.
//
// Space locks the rear wheels: they let go, and the tail comes round. From
// there the driver's hands are the car's, not the player's: the front
// wheels point where it is going, and while the throttle is down and the
// wheel is held either way the slide is held at an angle (tighter steering
// into it than out of it). Let go of either and the same hands straighten
// it. A slide only ever starts with Space, so nobody spins by accident.
//
// The gearbox (car.gear, rpm, shifting) is what the sound and the dials
// read. A change cuts the drive for a moment, and the nose nods after it.
//
// The street is the map's (nav.js): three circles down the car's length are
// each moved off whatever ground wheels cannot stand on, the car is moved
// and turned by what moved them, and what it was carrying into the wall is
// taken off its velocity, so it slides along a wall and does not stick to
// it. Each frame is cut into steps no longer than a third of a metre, so no
// speed carries it through anything, and a step that would leave its
// middle over ground wheels cannot stand on is not taken at all: the car
// is put back where it stood. Its height, pitch and roll are the ground's
// under its four wheels.
import { CAR } from "./nav.js";

// The S4 B8.5: 4.72 m long, 1.83 wide, 2.81 between the axles.
const WHEELBASE = 2.81;
const TRACK = 1.56;
const AXLE = WHEELBASE / 2;
// Its shape on the ground, as circles the map can push about: three down
// the middle (nose, middle, tail) and a small one in each corner, which the
// big ones leave sticking out. Each is how far along the nose, how far to
// the right, and its radius.
const RADIUS = 0.95;
const CIRCLES = [
  [1.42, 0, RADIUS],
  [0, 0, RADIUS],
  [-1.42, 0, RADIUS],
  [1.94, 0.5, 0.42],
  [1.94, -0.5, 0.42],
  [-1.94, 0.5, 0.42],
  [-1.94, -0.5, 0.42],
];

const G = 9.81;
const TOP = 60; // m/s the throttle runs out at
const PUSH = 6.9; // m/s2 off the line, until the engine's power is the limit
const POWER = 362; // W a kilogram
const BRAKE = 13;
const HAND = 9;
const BACK = 4.5; // m/s2 backing up, to BACK_TOP
const BACK_TOP = 9;
const LOCK = 0.6; // rad of steering lock at a standstill

// The tyres: how much of the weight on it each axle holds sideways, the
// slip angle it has most of that by, and how much of the weight a metre a
// second squared along the nose moves from one axle to the other. The rear
// holds more than the front, so asked for too much it runs wide and does
// not spin.
const FRONT = 1.2;
const REAR = 1.46;
const SLIP = 0.06;
const SHIFT = 0.12;
const LOCKED = 0.24; // of its grip a locked rear wheel keeps
const TURNS = 1.75; // m2, the yaw inertia over the mass

// The slide, held (see `hands` below): how far round the nose is kept with
// the wheel into it and out of it, how firmly it is brought there, and the
// slip a slide is one past and over at.
const DEG = Math.PI / 180;
const INTO = 38 * DEG;
const AGAINST = 28 * DEG;
const HOLD = 7; // 1/s
const SLIDING = 8 * DEG;
const STEADY = 4; // 1/s the yaw settles to the bend the car is in

// Metres a second each gear reaches at UP rpm.
const GEARS = [10, 14, 23, 33, 43, 53, 63];
const IDLE = 900;
const UP = 6800;
const DOWN = 2800;
const CHANGE = 0.18; // seconds
const CUT = 0.3; // of the drive, meanwhile

const TICK = 1 / 240; // seconds a step of the simulation may last
const STEP = 0.3; // metres a step of the simulation may cover

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createVehicle(nav) {
  const car = {
    x: 0,
    y: 0,
    z: 0,
    heading: 0,
    pitch: 0,
    roll: 0,
    // Metres a second along the nose (what the speedometer shows) and to
    // its right; the ground velocity is both.
    v: 0,
    slide: 0,
    steer: 0,
    ds: 0,
    brake: 0,
    reverse: 0,
    cut: true,
    // The gearbox: 1 to 6, 0 for reverse; `shifting` falls from 1 to 0
    // through a change; `throttle` is what the engine is being asked for.
    gear: 1,
    rpm: IDLE,
    shifting: 0,
    throttle: 0,
    // Radians between the way it points and the way it is going (never
    // negative: `slide` says which side), and whether its rear tyres are
    // sliding enough to leave a mark.
    slip: 0,
    sliding: false,
    // Where the rear wheels, left and right, stand on the ground, and how
    // the ground lies under the car (`pitch` and `roll` have the springs in).
    rear: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }],
    slope: 0,
    camber: 0,
    // The hardest knock this frame, m/s into a wall, and whether it touched.
    knock: 0,
    touching: false,
  };
  // The ground velocity, world.
  let vx = 0;
  let vz = 0;
  let wheel = 0;
  // Radians a second, positive to the left.
  let yaw = 0;
  // Along the nose, eased: what has moved the weight.
  let surge = 0;
  // Whether a slide Space began is still going.
  let drifting = false;
  let shiftFrom = 0; // the rpm a change began at
  let clutch = 0; // the revs a standing start is given, 0..1
  let bob = 9; // seconds since the last change ended
  const p = { x: 0, z: 0, nx: 0, nz: 0 };

  const groundAt = (x, z) => {
    const h = nav.ground(x, z, car.y, CAR, 0.8);
    return h === h ? h : car.y;
  };

  /** Put it down at (x, z) near height y, facing `heading`, at rest. */
  const place = (x, z, heading, y = 0) => {
    car.x = x;
    car.z = z;
    car.heading = heading;
    const h = nav.ground(x, z, y, CAR, 1.5);
    car.y = h === h ? h : y;
    car.v = car.slide = car.steer = car.ds = car.pitch = car.roll = 0;
    car.brake = car.reverse = car.knock = 0;
    car.touching = false;
    car.gear = 1;
    car.rpm = IDLE;
    car.shifting = car.throttle = car.slip = 0;
    car.sliding = drifting = false;
    car.slope = car.camber = 0;
    vx = vz = wheel = yaw = surge = clutch = 0;
    bob = 9;
    car.cut = true;
  };

  // The gearbox for `h` seconds with the driven wheels turning at `roll`
  // metres a second. Returns the share of the drive that gets through.
  const gearbox = (h, roll, reversing) => {
    clutch += (car.throttle - clutch) * (1 - Math.exp(-h * 9));
    const at = (gear) => Math.max((roll / GEARS[gear]) * UP, IDLE + (gear < 2 ? 1900 * clutch : 0));
    const change = (gear) => {
      shiftFrom = car.rpm;
      car.gear = gear;
      car.shifting = 1;
    };
    bob += h;
    if (reversing !== (car.gear === 0)) {
      car.gear = reversing ? 0 : 1;
      car.shifting = 0;
    } else if (car.shifting > 0) {
      car.shifting = Math.max(0, car.shifting - h / CHANGE);
      if (!car.shifting) bob = 0;
    } else if (car.gear && car.gear < 6 && at(car.gear) >= UP) change(car.gear + 1);
    else if (car.gear > 1 && at(car.gear) < DOWN) change(car.gear - 1);
    car.rpm = clamp(at(car.gear) + (car.shifting ? (shiftFrom - at(car.gear)) * car.shifting : 0), IDLE, 7000);
    return car.shifting ? CUT : 1;
  };

  /**
   * One frame. `input`: throttle, brake (0..1 each), steer (-1 right .. 1
   * left), hand (the Space brake). Returns the car.
   */
  const step = (dt, input) => {
    car.ds = 0;
    car.knock = 0;
    car.touching = false;
    if (dt <= 0) return car;
    const speed0 = Math.hypot(vx, vz);
    const steps = clamp(Math.max(Math.ceil(dt / TICK - 1e-6), Math.ceil((speed0 * dt) / STEP)), 1, 12);
    const h = dt / steps;
    let leaning = 0;
    for (let s = 0; s < steps; s++) {
      const fromX = car.x;
      const fromZ = car.z;
      const fromHeading = car.heading;
      let fx = Math.sin(car.heading);
      let fz = Math.cos(car.heading);
      let v = vx * fx + vz * fz;
      let slide = vx * -fz + vz * fx;

      const speed = Math.hypot(v, slide);
      // The nose against the travel: positive with the tail out to the
      // right (the nose turned in to the left).
      const slip = speed > 0.5 ? Math.atan2(slide, Math.abs(v)) : 0;
      const hand = Boolean(input.hand);

      // The wheel: quick to turn in, quicker to centre.
      const turnRate = Math.abs(input.steer) > Math.abs(wheel) || input.steer * wheel < 0 ? 4.2 : 6.5;
      wheel += clamp(input.steer - wheel, -turnRate * h, turnRate * h);

      // Along the nose.
      const forward = input.throttle > 0;
      const back = input.brake > 0;
      const reversing = v < -0.3 || (back && !forward && v <= 0.4);
      car.throttle = forward && v >= -0.3 ? input.throttle : reversing && back ? input.brake : 0;
      // (Sliding under power the wheels turn faster than the road goes by.)
      const drive = gearbox(h, Math.abs(v) + (speed - Math.abs(v)) * car.throttle, reversing);
      let a = 0;
      let braking = false;
      if (forward && v >= -0.3) a = Math.min(PUSH, POWER / Math.max(v, 1)) * clamp((TOP + 2.1 - v) / 3, 0, 1) * input.throttle * drive;
      else if (forward) {
        a = BRAKE;
        braking = true;
      } else if (back && v > 0.4) {
        a = -BRAKE * input.brake;
        braking = true;
      } else if (back) a = v > -BACK_TOP ? -BACK * input.brake : 0;
      if (hand) {
        // (At rest it holds the car where it is. Sideways, the rubber is
        // already spending its grip on the slide.)
        const hold = HAND * (1 - 0.55 * Math.min(1, Math.abs(slip) / 0.45));
        a = v > 0.05 ? Math.min(a, 0) - hold : v < -0.05 ? Math.max(a, 0) + hold : 0;
        if (Math.abs(v) <= 0.05) v = 0;
        braking = true;
      }
      // Rolling and the air.
      const drag = (0.35 + 0.0011 * v * v) * Math.sign(v);
      const before = v;
      v += (a - drag) * h;
      // A brake stops the car; it does not send it the other way.
      if ((braking || (!forward && !back)) && before * v < 0) v = 0;
      if (Math.abs(v) < 0.05 && !forward && !back) v = 0;
      surge += (a - surge) * (1 - Math.exp(-h * 9));

      // How much of the turning is the tyres' (none at a crawl or backing
      // up, where there is no slip worth the name).
      const alive = smooth(3, 7, speed) * smooth(-4, 0, v);
      // The slide's hands: on once the tail is out, unless Space is still
      // throwing it.
      if (hand && alive > 0.5 && Math.abs(slip) > 12 * DEG) drifting = true;
      else if (!hand && Math.abs(slip) < 5 * DEG) drifting = false;
      // (Space with the wheel thrown the other way swings the tail across.)
      const side = Math.sign(slip);
      const swing = hand && wheel * side < 0;
      const hands = hand && !swing ? 0 : alive * smooth(4 * DEG, 10 * DEG, Math.abs(slip));

      // The front wheels: the lock comes off with speed, to no more than
      // the front tyres can use (so half a stick is half a corner), unless
      // Space is throwing it; in a slide they point the way it is going.
      const most = LOCK / Math.sqrt(1 + (v / 13) * (v / 13));
      const lock = hand ? most : Math.min(most, (WHEELBASE * FRONT * G) / Math.max(1, v * v) + SLIP * 1.6);
      car.steer = wheel * lock + (clamp(-slip, -LOCK, LOCK) - wheel * lock) * hands;

      // Each axle's hold, positive to the left.
      const left = -slide;
      const sin = Math.sin(car.steer);
      const cos = Math.cos(car.steer);
      const nose = left + AXLE * yaw;
      const frontSlip = Math.atan2(nose * cos - v * sin, Math.max(3, Math.abs(v * cos + nose * sin)));
      const rearSlip = Math.atan2(left - AXLE * yaw, Math.max(3, Math.abs(v)));
      const front = -FRONT * (G / 2 - SHIFT * surge) * Math.tanh(frontSlip / SLIP);
      const rear = -REAR * (G / 2 + SHIFT * surge) * (hand ? LOCKED : 1) * Math.tanh(rearSlip / SLIP);
      const across = (front * cos + rear) * alive;
      leaning = across;

      // Round the corner. The tyres turn it; the hands, when they are on,
      // take over from them and bring the slip to what is wanted.
      const crawl = (v * Math.tan(car.steer)) / WHEELBASE;
      const round = (across * Math.cos(slip) + Math.max(0, a) * Math.abs(Math.sin(slip)) * side) / Math.max(speed, 4);
      yaw += ((AXLE * (front * cos - rear)) / TURNS) * alive * (1 - hands) * h;
      // (At speed the tyres alone leave it weaving.)
      if (!hand) yaw += (round - yaw) * alive * (1 - hands) * STEADY * h;
      yaw += (crawl - yaw) * (1 - Math.exp(-h * 30 * (1 - alive)));
      const wanted = swing ? wheel * AGAINST : drifting ? side * Math.abs(wheel) * input.throttle * (wheel * side > 0 ? INTO : AGAINST) * smooth(6, 10, speed) : 0;
      yaw += (HOLD * HOLD * (wanted - slip) + 2 * HOLD * (round - yaw)) * hands * h;
      // Space all the way round is a turn in the road, not a spin.
      if (hand && !swing) yaw -= HOLD * 2 * Math.max(0, yaw * side - round * side) * side * smooth(50 * DEG, 75 * DEG, Math.abs(slip)) * h;

      // The slip the tyres take back, and at a crawl all of it.
      slide = (slide - across * h) * Math.exp(-h * 9 * (1 - alive));
      vx = fx * v - fz * slide;
      vz = fz * v + fx * slide;
      car.heading += yaw * h;
      fx = Math.sin(car.heading);
      fz = Math.cos(car.heading);
      car.x += vx * h;
      car.z += vz * h;
      car.ds += v * h;

      // The street. Each circle at the height of the ground under it.
      for (let pass = 0; pass < 2; pass++) {
        let any = false;
        for (const [d, side, radius] of CIRCLES) {
          p.x = car.x + fx * d - fz * side;
          p.z = car.z + fz * d + fx * side;
          const px = p.x;
          const pz = p.z;
          if (!nav.resolve(p, radius, car.y - Math.sin(car.pitch) * d, CAR, 0.6)) continue;
          any = true;
          car.touching = true;
          yaw *= Math.exp(-h * 12);
          const mx = p.x - px;
          const mz = p.z - pz;
          // Along the nose and across it (right is (-fz, fx)).
          const along = mx * fx + mz * fz;
          const across = mx * -fz + mz * fx;
          const share = d ? 0.5 : 1;
          car.x += fx * along - fz * across * share;
          car.z += fz * along + fx * across * share;
          if (d) {
            car.heading -= (across * (1 - share)) / d;
            fx = Math.sin(car.heading);
            fz = Math.cos(car.heading);
          }
          // What it was carrying into the wall comes off, and the wall
          // scrubs a little of the rest.
          const len = Math.hypot(mx, mz) || 1;
          const nx = mx / len;
          const nz = mz / len;
          const into = vx * nx + vz * nz;
          if (into < 0) {
            vx -= into * nx;
            vz -= into * nz;
            car.knock = Math.max(car.knock, -into);
            const scrub = Math.exp(-h * 1.2);
            vx *= scrub;
            vz *= scrub;
            // And the wall turns the car the way it is now going (nose
            // first, or tail first backing up), so it runs on along it
            // and does not grind to a stop with its nose in the kerb.
            if (vx * vx + vz * vz > 1) {
              const way = vx * fx + vz * fz >= 0 ? 1 : -1;
              const off = wrap(Math.atan2(vx * way, vz * way) - car.heading);
              if (Math.abs(off) < 1.3) {
                car.heading += off * (1 - Math.exp(-h * 12));
                fx = Math.sin(car.heading);
                fz = Math.cos(car.heading);
              }
            }
          }
        }
        if (!any) break;
      }
      // Never off the road: if all that pushing has left its middle over
      // ground it cannot stand on, it stays where it was, stopped.
      const under = nav.floor(car.x, car.z, car.y, CAR, 0.8);
      if (under !== under) {
        car.x = fromX;
        car.z = fromZ;
        car.heading = fromHeading;
        car.knock = Math.max(car.knock, Math.hypot(vx, vz));
        vx = vz = yaw = 0;
        car.touching = true;
        break;
      }
    }

    const fx = Math.sin(car.heading);
    const fz = Math.cos(car.heading);
    const was = car.v;
    car.v = vx * fx + vz * fz;
    car.slide = vx * -fz + vz * fx;
    const pace = Math.hypot(car.v, car.slide);
    car.slip = pace > 0.5 ? Math.atan2(Math.abs(car.slide), Math.abs(car.v)) : 0;
    car.sliding = (car.slip > SLIDING && pace > 3) || (Boolean(input.hand) && pace > 20 / 3.6);

    // The ground under the four wheels: height, pitch, roll. (Right is
    // (-fz, fx); the front is +nose.)
    const rx = -fz * (TRACK / 2);
    const rz = fx * (TRACK / 2);
    const fl = groundAt(car.x + fx * AXLE - rx, car.z + fz * AXLE - rz);
    const fr = groundAt(car.x + fx * AXLE + rx, car.z + fz * AXLE + rz);
    const rl = groundAt(car.x - fx * AXLE - rx, car.z - fz * AXLE - rz);
    const rr = groundAt(car.x - fx * AXLE + rx, car.z - fz * AXLE + rz);
    Object.assign(car.rear[0], { x: car.x - fx * AXLE - rx, y: rl, z: car.z - fz * AXLE - rz });
    Object.assign(car.rear[1], { x: car.x - fx * AXLE + rx, y: rr, z: car.z - fz * AXLE + rz });
    const k = 1 - Math.exp(-dt * 18);
    car.y += ((fl + fr + rl + rr) / 4 - car.y) * k;
    // And how it sits on its springs: down at the nose under the brake, up
    // under power, leaning out of a turn, with a nod after each change.
    const accel = (car.v - was) / dt;
    const lean = clamp(leaning * 0.0036, -0.045, 0.045);
    const nod = Math.exp(-bob * 7) * Math.sin(bob * 19) * 0.016;
    const slope = -Math.atan2((fl + fr - rl - rr) / 2, WHEELBASE);
    const camber = Math.atan2((fl + rl - fr - rr) / 2, TRACK);
    const wantPitch = slope + clamp(-accel * 0.0022, -0.03, 0.03) - nod;
    const wantRoll = camber + lean;
    const kb = 1 - Math.exp(-dt * 10);
    car.pitch += (wantPitch - car.pitch) * kb;
    car.roll += (wantRoll - car.roll) * kb;
    car.slope += (slope - car.slope) * k;
    car.camber += (camber - car.camber) * k;
    car.brake = (input.brake > 0 && was > 0.4) || (input.throttle > 0 && was < -0.3) || input.hand ? 1 : 0;
    car.reverse = car.v < -0.3 ? 1 : 0;
    return car;
  };

  return {
    car,
    place,
    step,
    /** The ground velocity, world metres a second. */
    velocity(out) {
      out.x = vx;
      out.z = vz;
      return out;
    },
    /** Take speed off (something soft in the way): the share kept. */
    slow(keep) {
      vx *= keep;
      vz *= keep;
      yaw *= keep;
    },
    RADIUS,
    CIRCLES,
  };
}
