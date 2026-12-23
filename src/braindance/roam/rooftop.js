// src/braindance/roam/rooftop.js: up to David and Lucy, from the wheel.
//
// T cuts to the roof over the avenue where they sit, and T again back down.
// Up there nothing is steered: three set-ups are cut between on the pair's
// own clock (world/heroes.js poseAt), so the cut to their faces comes as she
// turns to look at him, and the one down the avenue as he takes a drink.
//
//   wide   behind them on the roof, low, the moon over the city before them
//   faces  out over the street, close, looking back at the two of them
//   along  beside her, the avenue and its signs falling away below
//
// Every set-up drifts a hand's width while it holds (not with reduced
// motion), and a drag looks about from it. The first is always `wide`, for
// long enough to be read whenever the key is pressed.
import { ROUND } from "../../world/heroes.js";
import { speech } from "../../world/speech.js";

export const CUTS = [
  { name: "wide", from: 0, at: [-19.5, 25.0, -63.75], to: [0, 27.35, -59.7], go: [0.55, 0.0, 0.1], fov: 40 },
  { name: "faces", from: 5.7, at: [-12.55, 24.98, -62.3], to: [-14.2, 24.83, -63.05], go: [-0.16, -0.02, -0.07], fov: 34 },
  { name: "along", from: 13.2, at: [-12.7, 25.12, -66.0], to: [-13.55, 24.6, -62.6], go: [0.1, 0.05, 0.3], fov: 44 },
  { name: "wide", from: 19, at: [-19.5, 25.0, -63.75], to: [0, 27.35, -59.7], go: [0.55, 0.0, 0.1], fov: 40 },
];
export const LEAST = 4; // seconds the first is held
const TIGHT = 0.21; // metres of somebody's face above the middle of it, and below

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrap = (t) => ((t % ROUND) + ROUND) % ROUND;

/** Which set-up the pair's clock asks for. */
export function cutAt(clock) {
  const t = wrap(clock);
  let n = 0;
  while (n + 1 < CUTS.length && CUTS[n + 1].from <= t) n++;
  return CUTS[n];
}

/** The set-ups of the pair on their roof. */
const THEIRS = { cuts: CUTS, at: cutAt, least: LEAST };

export function createRooftop({ reduced = false } = {}) {
  let on = false;
  let way = THEIRS;
  let cut = CUTS[0];
  let held = 0; // seconds of this set-up
  let since = 0; // and up here
  const near = [0, 0, 0]; // the face it is right up to
  const look = { yaw: 0, pitch: 0, yawTo: 0, pitchTo: 0 };
  const still = () => Object.assign(look, { yaw: 0, pitch: 0, yawTo: 0, pitchTo: 0 });
  return {
    get on() {
      return on;
    },
    get shot() {
      return cut.name;
    },
    /** Whose set-ups are up: the pair's, or another's (`cuts`, `at` a clock,
     *  the `least` the first is held, how it shakes, when it `ends`). */
    get way() {
      return way;
    },
    get theirs() {
      return way === THEIRS;
    },
    go(next = THEIRS) {
      on = true;
      way = next;
      cut = way.cuts[0];
      held = since = 0;
      near.on = false;
      still();
    },
    stop() {
      on = false;
    },
    drag(dx, dy) {
      look.yawTo = clamp(look.yawTo + dx * 0.0022, -0.6, 0.6);
      look.pitchTo = clamp(look.pitchTo + dy * 0.0018, -0.22, 0.3);
    },
    /** One frame: `dt` seconds of the player's, `clock` what the set-ups go
     *  by, `now` the city's own. True on the frame it cuts. */
    frame(dt, clock, pose, now = clock) {
      held += dt;
      since += dt;
      const want = way.at(clock);
      const cuts = want.name !== cut.name && since >= way.least && dt > 0;
      if (cuts) {
        cut = want;
        held = 0;
        still();
      }
      const ease = 1 - Math.exp(-dt * 7);
      look.yaw += (look.yawTo - look.yaw) * ease;
      look.pitch += (look.pitchTo - look.pitch) * ease;
      const gone = reduced ? 0 : Math.min(1, held / (cut.over ?? 9));
      const jar = reduced ? 0 : (way.shake?.(clock) ?? 0);
      const [x, y, z] = cut.at.map((v, i) => v + cut.go[i] * gone + jar * Math.sin(clock * (61 + i * 17)));
      // (Right up to whoever it is, wherever their face is now.)
      const face = cut.close ? speech.heads.get(cut.close) : null;
      const is = face && now - face.clock < 0.5;
      if (is) for (const [i, k] of ["x", "y", "z"].entries()) near[i] = held === 0 || !near.on ? face[k] : near[i] + (face[k] - near[i]) * (1 - Math.exp(-dt * 3));
      near.on = is;
      const to = is ? [near[0], near[1] - 0.045, near[2]] : cut.to;
      const [dx, dy, dz] = [to[0] - x, to[1] - y, to[2] - z];
      const flat = Math.hypot(dx, dz);
      const far = Math.hypot(flat, dy);
      const yaw = Math.atan2(dx, dz) - look.yaw;
      const own = Math.atan2(dy, flat);
      const pitch = clamp(own + look.pitch, Math.min(-0.5, own), Math.max(0.9, own));
      pose.position.set(x, y, z);
      pose.target.set(x + Math.sin(yaw) * Math.cos(pitch) * far, y + Math.sin(pitch) * far, z + Math.cos(yaw) * Math.cos(pitch) * far);
      pose.fov = is ? Math.min(cut.fov, (2 * Math.atan(TIGHT * (1 - 0.06 * gone) / far) * 180) / Math.PI) : cut.fov;
      pose.shift = 0;
      return cuts;
    },
  };
}
