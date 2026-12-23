// src/world/intro-drive.js: the S4 in the intro, from the moment it is seen.
//
// First the way down to it: in through D's eye, high over the avenue, by the
// Trauma Team's flyer coming the other way, and between the deck and the NCART
// over it. Then the S4, and it is already flat out. Three shots, two beats each, up the avenue: at the
// lens and past it; beside its wheel, down on the road; and from ahead of it,
// David and Lucy behind the glass and the two bikes coming up on either side.
// Then his eye (which is drawn, components/intro/portraits.js), and the drop,
// with the car gone sideways and the world gone green round it.
//
// Sums only, of the song's second: where the car is and how it stands, where
// the lens is, where the bikes are. Nothing here is remembered from one frame
// to the next, so a late frame is late and never wrong.
import { CUT, BEAT } from "../lib/intro-cut.js";
import { clamp } from "../three/drift/path.js";

const mix = (a, b, k) => a + (b - a) * k;
const ramp = (a, b, t) => clamp((t - a) / (b - a), 0, 1);
const smooth = (t) => t * t * (3 - 2 * t);
const out = (t) => 1 - (1 - t) ** 3;
/** Something that shakes, the same for the same second. */
const tremble = (s, n) => Math.sin(s * 71.3 + n * 9.1) * 0.6 + Math.sin(s * 113.7 + n * 4.7) * 0.4;

export const NORTH = Math.PI; // up the avenue, toward -z
export const LANE = 1.05; // it drives on the middle line, all but
const FAST = 47; // m/s
/** When it is level with the lens, in the first shot. */
export const NEAR = CUT.roll + 0.62;
/** And when it changes gear, in the second. */
export const SHIFT = CUT.beside + 0.42;

/** Which of the shots `s` is in, or null: "roll", "beside" or "chased". */
export function driveShot(s) {
  if (s < CUT.roll || s >= CUT.stop) return null;
  return s < CUT.beside ? "roll" : s < CUT.chased ? "beside" : "chased";
}

/** The S4 at `s`: x, z, heading, pitch, roll, steer, speed, brake. */
export function driveCar(s, to = {}) {
  const shot = driveShot(s);
  Object.assign(to, { x: LANE, y: 0, heading: NORTH, pitch: 0, roll: 0, steer: 0, speed: FAST, brake: 0 });
  if (shot === "roll") {
    to.z = -62 - FAST * (s - NEAR);
    // It leans into its line as it comes, and off it as it goes by.
    const swing = Math.sin(ramp(CUT.roll, CUT.beside, s) * Math.PI * 2);
    to.x += 0.55 * swing;
    to.heading += -0.035 * Math.cos(ramp(CUT.roll, CUT.beside, s) * Math.PI * 2);
    to.roll = -0.03 * swing;
  } else if (shot === "beside") {
    // The nose comes up as it pulls, drops for the change, and is up again.
    const pull = 1 - Math.sin(Math.PI * ramp(SHIFT - 0.02, SHIFT + 0.2, s));
    to.z = -232 - FAST * (s - CUT.beside);
    to.pitch = -0.02 * pull + 0.012 * (1 - pull);
  } else {
    const t = s - CUT.chased;
    to.z = -330 - FAST * t;
    // Over one way, and hard back, between the two of them.
    to.x += 0.9 * Math.sin(t * 5.2);
    to.heading += -0.075 * Math.cos(t * 5.2);
    to.roll = 0.05 * Math.sin(t * 5.2 - 0.5);
    to.steer = -0.06 * Math.cos(t * 5.2 + 0.4);
    to.pitch = -0.014;
  }
  to.y = 0.006 * tremble(s, 1);
  to.pitch += 0.0025 * tremble(s, 2);
  return to;
}

/** The lens on it, into a pose ({ position, target, fov, shift }); gives back
 *  how far it is rolled. `portrait`: 0 on a wide screen, 1 on a tall one. */
export function driveLens(s, portrait, pose) {
  const car = driveCar(s, {});
  const { position, target } = pose;
  pose.shift = 0;
  const shot = driveShot(s);
  if (shot === "roll") {
    // On the road by the line it drives, a hand high. It sees the car late,
    // goes with it, and is left looking at where it went.
    const z = -62 - FAST * 0.02;
    const by = smooth(ramp(-0.16, 0.13, s - NEAR));
    position.set(LANE + 1.92, 0.36 + 0.1 * by, z);
    const see = Math.max(-1, Math.min(1, (car.z - z) / 9));
    target.set(mix(car.x, LANE + 0.2, 0.3) - 0.5 * by, 0.62 + 0.25 * by, mix(z + 8, z - 9, by) + see * 0.4);
    pose.fov = mix(30, 58, smooth(ramp(-0.42, 0.08, s - NEAR))) + portrait * 14;
    const hit = Math.exp(-9 * Math.max(0, s - NEAR)) * ramp(-0.05, 0, s - NEAR);
    position.y += 0.05 * hit * tremble(s, 3);
    position.x += 0.05 * hit * tremble(s, 4);
    return mix(-0.09, 0.13, by) + 0.03 * hit * tremble(s, 5);
  }
  if (shot === "beside") {
    // Bolted to the flank by the front wheel, looking back along it, and
    // slipping forward to the lamp.
    const k = ramp(CUT.beside, CUT.chased, s);
    const jolt = Math.exp(-7 * Math.max(0, s - SHIFT - 0.1)) * ramp(SHIFT + 0.08, SHIFT + 0.1, s);
    position.set(car.x - 1.78 - 0.5 * k - 0.35 * portrait, 0.44 + 0.03 * tremble(s, 6) * 0.4, car.z - mix(2.2, 3.35, k) - jolt * 0.16);
    target.set(car.x - 0.55, 0.6, car.z + mix(0.6, -0.4, k));
    pose.fov = mix(54, 47, k) + jolt * 7 + portrait * 16;
    return -0.12 + 0.05 * k + 0.02 * tremble(s, 7) * (0.3 + jolt);
  }
  // From the road ahead, low, going backward as fast as it comes, and let up
  // on: it fills more of the frame at the end than at the start.
  const k = ramp(CUT.chased, CUT.stop, s);
  position.set(LANE - 0.55 + 0.7 * k, 0.52 + 0.5 * k + 0.008 * tremble(s, 8), car.z - mix(7.6, 5.1, out(k)) - 1.4 * portrait);
  target.set(mix(LANE, car.x, 0.6), 0.86 + 0.05 * k, car.z + 1.5);
  pose.fov = mix(44, 52, k) + portrait * 18;
  return 0.05 - 0.1 * k + 0.012 * tremble(s, 9);
}

/** The two bikes, in the third shot only: each [n, pose, how its rider is]. */
export function driveBikes(s) {
  if (driveShot(s) !== "chased") return [];
  const car = driveCar(s, {});
  const t = s - CUT.chased;
  // One is up level on the left at the start; the other comes on the second beat.
  const first = smooth(ramp(-0.1, 0.42, t));
  const second = smooth(ramp(BEAT - 0.12, BEAT + 0.4, t));
  return [
    { n: 0, x: LANE + mix(3.4, 2.35, first), z: car.z + mix(8, 2.3, first), lean: 0.2 - 0.34 * first, raise: smooth(ramp(0.5, 0.8, t)), swing: smooth(ramp(0.78, 0.96, t)), look: first },
    { n: 1, x: LANE - mix(3.6, 2.5, second), z: car.z + mix(13, 3.1, second), lean: -0.3 + 0.42 * second, raise: smooth(ramp(BEAT + 0.12, BEAT + 0.4, t)), swing: 0, look: second },
  ];
}

/** How much slower than itself the world goes, and how far the green has got,
 *  metres from the car; -1 where there is none. */
export function driveWorld(s) {
  if (s < CUT.drop || s >= CUT.slide) return { flow: 1, green: -1 };
  // (Behind the title, all of it; and it has let go by the time that tears.)
  if (s >= CUT.title + 0.3) return { flow: 1, green: -1 };
  return { flow: 0.06, green: 2 + 620 * ramp(CUT.drop + 0.03, CUT.drop + 0.4, s) ** 2.2 };
}

// The way down: seconds in, x, y. (z is run off at one speed.)
const FALL = [[-0.4, 13, 78], [0, 10, 62], [0.45, 5.5, 43], [0.84, 0.5, 27.5], [1.3, -1.6, 15.2], [1.62, -0.9, 12.0], [1.92, 0.8, 7.4], [2.3, 1.6, 4]];
const [START, PACE] = [52, 81.5];
const PASS = CUT.flyer + 0.36 - CUT.city; // the flyer, level with the lens
const UNDER = CUT.under + 0.18 - CUT.city; // and the train, overhead

/** A smooth line through FALL (Catmull and Rom's), at `t`. */
function fallAt(t, i) {
  let n = 1;
  while (n < FALL.length - 3 && t > FALL[n + 1][0]) n++;
  const [p, a, b, q] = [FALL[n - 1], FALL[n], FALL[n + 1], FALL[n + 2]];
  const k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
  const [m0, m1] = [((b[i] - p[i]) / (b[0] - p[0])) * (b[0] - a[0]), ((q[i] - a[i]) / (q[0] - a[0])) * (b[0] - a[0])];
  return (2 * k ** 3 - 3 * k ** 2 + 1) * a[i] + (k ** 3 - 2 * k ** 2 + k) * m0 + (3 * k ** 2 - 2 * k ** 3) * b[i] + (k ** 3 - k ** 2) * m1;
}

/** Whether the film is on its way down at `s`. */
export const falling = (s) => s >= CUT.city && s < CUT.roll;

/** The lens on the way down; gives back its roll. */
export function fallLens(s, portrait, pose) {
  const t = s - CUT.city;
  const at = (u) => [fallAt(u, 1), fallAt(u, 2), START - PACE * u];
  const [x, y, z] = at(t);
  const [ax, ay, az] = at(t + 0.34);
  pose.position.set(x, y + 0.1 * tremble(s, 1), z);
  // Along its own way, and a little up from it, more as the street opens.
  pose.target.set(ax, ay + 2 + 5 * smooth(ramp(0.2, 1.6, t)), az);
  const by = Math.exp(-(((t - PASS) / 0.12) ** 2));
  const under = Math.exp(-(((t - UNDER) / 0.09) ** 2));
  pose.fov = 60 + 16 * smooth(ramp(0, 1.5, t)) + 5 * by + 5 * under + portrait * 10;
  pose.shift = 0;
  // Over for the flyer, back for the train.
  return -0.2 * (1 - smooth(ramp(0, 0.5, t))) + 0.24 * Math.exp(-(((t - PASS) / 0.4) ** 2)) - 0.16 * Math.exp(-(((t - UNDER) / 0.32) ** 2)) + 0.03 * (by + under) * tremble(s, 5);
}
/** Where the flyer and the train are for it. */
export function fallCast(s) {
  const t = s - CUT.city;
  const z = START - PACE * PASS + 30 * (t - PASS);
  return {
    flyer: { x: fallAt(PASS, 1) + 6.4 + 3.5 * Math.max(0, PASS - t) , y: fallAt(PASS, 2) + 1.2 + 6 * (t - PASS) * (t > PASS ? 1 : 0.4), z, yaw: -Math.PI / 2 - 0.12, pitch: 0.1, roll: 0.16 * Math.sin((t - PASS) * 3), push: 1 },
    train: { x: -34 + 62 * (t - UNDER) + 20, dir: 1 },
  };
}

// The way out: David and Lucy on their roof over the avenue, close; and back
// off them and down, without a cut, into the page's own first picture.
const ROOF = { at: [-11.9, 25.05, -61.75], to: [-14.25, 24.86, -63.0], fov: 38 };
const STAY = 0.5; // seconds before it lets go of them
const mixAll = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

/** The lens from CUT.roof to the end; `hero` is the page's first pose. */
export function roofLens(s, portrait, pose, hero) {
  const t = s - CUT.roof;
  const u = ramp(STAY, CUT.end - CUT.roof - 0.02, t);
  const k = u < 0.5 ? 8 * u ** 4 : 1 - (-2 * u + 2) ** 4 / 2;
  const home = hero.position;
  // Out over the middle of the street first, and only then down it.
  const near = [ROOF.at[0] + 0.12 * t, ROOF.at[1] + 0.02 * t, ROOF.at[2] + 0.06 * t];
  const back = portrait * 1.2;
  const across = 1 - (1 - k) ** 2.4;
  pose.position.set(mix(near[0] + back, home.x, across), mix(near[1], home.y, k ** 1.35), mix(near[2] + back * 0.5, home.z, k));
  // It looks at them for as long as they can be made out, then where the page does.
  const far = Math.max(8, Math.hypot(pose.position.x - ROOF.to[0], pose.position.z - ROOF.to[2]));
  const toHero = [hero.target.x - home.x, hero.target.y - home.y, hero.target.z - home.z];
  const long = Math.hypot(...toHero) || 1;
  const ahead = [pose.position.x + (toHero[0] / long) * far, pose.position.y + (toHero[1] / long) * far, pose.position.z + (toHero[2] / long) * far];
  pose.target.set(...mixAll(ROOF.to, ahead, smooth(ramp(0.12, 0.96, k))));
  pose.fov = mix(ROOF.fov + portrait * 12, hero.fov, k);
  pose.shift = hero.shift * smooth(ramp(0.3, 1, k));
  return -0.03 * (1 - k);
}
