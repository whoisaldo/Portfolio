// src/braindance/roam/heavy-rules.js: what the Cyberskeleton does to what is in
// front of it, as rules: no picture, no sound (heavy.js has those).
//
// It looks at a place. Held, it lets go of whatever is there: that comes off the
// ground, higher the longer. Let go, all of it weighs what a house does: held long
// enough (NEEDS), or it only sets them down again. A Manticore is looked at in the
// air and comes down. Every pull costs: at the end of what David can take he
// slips, and for three seconds nobody is at the controls; whoever lets him breathe
// between two is through sooner (the loop's four players, evidence/087-chapter9).
// Nothing they have can stop it.
export const FULL = 0.62; // seconds to a whole pull
const REST = 0.3; // between two
const REACH = [4.5, 46]; // metres it can be pointed at
export const wide = (charge) => 2.7 + 3.3 * charge; // metres round it
const PACE = { man: 4.6, tank: 8.5, bird: 13 };
export const NEEDS = { man: 0.4, tank: 0.8, bird: 0.8 }; // of a whole pull, to bring one down
const EASES = 0.22; // of what he can take, a second, with nothing in hand
export const SLIPS = 3; // seconds
const AFTER = 0.5; // what is on him still when he is back
const HIGH = 9.5; // a Manticore's
const FALLS = 0.13; // seconds, from up there to flat
const LATE = 24; // seconds, and the next come, whoever is left
/** Whoever is down, on their way there: to the ground, and flat. */
export function falls(f, dt) {
  f.flat = Math.min(1, f.flat + dt / FALLS);
  f.y = Math.max(0, f.y - (dt / FALLS) * Math.max(f.y, 4));
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** `keep`: a place it will not be pointed at, whatever is asked: [x, z, how far]. */
export function createPull(waves, { keep = null } = {}) {
  const foes = waves.flatMap((wave, w) => wave.map(([kind, x, z, tx, tz], i) => ({ kind, wave: w, x, y: kind === "bird" ? HIGH : 0, z, to: [tx, tz], yaw: 0, state: "waits", up: 0, flat: 0, t: -0.22 * i, walk: 0, fires: false })));
  const you = { aim: [0, 0, -14], on: null, charge: 0, held: false, rest: 0, strain: 0, slips: 0, wave: -1, down: 0 };
  let since = 0;
  let clock = 0;
  const alive = () => foes.filter((f) => f.wave <= you.wave && f.state !== "down");

  /** One moment of `dt`. `eye` and `ray`: where it is looked from, and which way;
   *  `held`: whether it pulls; `him`: where it stands ([x, z]). What happened. */
  const step = (dt, { eye, ray, held, him }) => {
    const events = [];
    if (dt <= 0) return events;
    clock += dt;
    since += dt;
    const left = alive();
    if (you.wave + 1 < waves.length && (you.wave < 0 || left.length <= 1 || since > LATE)) {
      you.wave += 1;
      since = 0;
      events.push({ what: "wave", n: you.wave });
    }
    // ---- them
    for (const f of foes) {
      if (f.wave > you.wave) continue;
      f.t += dt;
      if (f.state === "down") {
        falls(f, dt);
        continue;
      }
      if (f.state === "waits") {
        if (f.t < 0) continue;
        f.state = "comes";
      }
      f.yaw = wrap(f.yaw + wrap(Math.atan2(him[0] - f.x, him[1] - f.z) - f.yaw) * (1 - Math.exp(-dt * 5)));
      f.fires = false;
      if (f.up > 0) continue; // (nobody shoots straight up there)
      const [dx, dz] = [f.to[0] - f.x, f.to[1] - f.z];
      const far = Math.hypot(dx, dz);
      if (f.state === "comes") {
        const go = Math.min(far, PACE[f.kind] * dt);
        if (far > 0.05) {
          f.x += (dx / far) * go;
          f.z += (dz / far) * go;
          f.walk += go;
        } else {
          f.state = "fires";
          f.t = 0;
        }
      } else {
        // A burst, and a breath: no two of them together.
        f.fires = (f.t + f.to[0] * 0.37) % 1.7 < 0.7;
        if (f.kind === "bird") {
          f.x = f.to[0] + 2.4 * Math.sin(f.t * 0.6 + f.to[0]);
          f.y = HIGH + 0.7 * Math.sin(f.t * 1.1);
        }
      }
    }
    // ---- where it looks: the ground, or something over it
    const reach = ray[1] < -0.02 ? Math.min(REACH[1], Math.max(REACH[0], -eye[1] / ray[1])) : REACH[1];
    if (!you.held) {
      you.on = null;
      let best = 0.17;
      for (const f of left) {
        if (f.kind !== "bird" || f.state === "waits") continue;
        const d = [f.x - eye[0], f.y - eye[1], f.z - eye[2]];
        const l = Math.hypot(...d);
        const off = Math.acos(Math.min(1, (d[0] * ray[0] + d[1] * ray[1] + d[2] * ray[2]) / l));
        if (off < best) [best, you.on] = [off, f];
      }
    }
    if (you.on) you.aim = [you.on.x, you.on.y, you.on.z];
    else if (!you.held || you.charge < 0.12) you.aim = [eye[0] + ray[0] * reach, 0, eye[2] + ray[2] * reach];
    if (keep && !you.on) {
      const [dx, dz] = [you.aim[0] - keep[0], you.aim[2] - keep[1]];
      const l = Math.hypot(dx, dz);
      if (l < keep[2]) you.aim = [keep[0] + (l > 0.01 ? dx / l : 0) * keep[2], 0, keep[1] + (l > 0.01 ? dz / l : 1) * keep[2]];
    }
    // ---- and what it does there
    you.strain = Math.max(0, you.strain - dt * (you.held ? 0 : EASES));
    you.rest = Math.max(0, you.rest - dt);
    if (you.slips > 0) {
      you.slips -= dt;
      if (you.slips <= 0) {
        you.slips = 0;
        you.strain = AFTER;
        events.push({ what: "back" });
      }
    }
    const may = you.rest <= 0 && you.slips <= 0;
    if (held && may && !you.held) {
      you.held = true;
      you.charge = 0;
      events.push({ what: "pull" });
    }
    if (you.held) you.charge = Math.min(1, you.charge + dt / FULL);
    const r = wide(you.charge);
    const within = (f) => Math.hypot(f.x - you.aim[0], f.z - you.aim[2]) < r + (f.kind === "man" ? 0.3 : 1.7) && (f.kind !== "bird" || f === you.on);
    for (const f of left) {
      const is = you.held && within(f) && f.state !== "waits";
      const most = f.kind === "man" ? 2.6 : f.kind === "tank" ? 1.3 : 0;
      f.up += ((is ? you.charge * most : 0) - f.up) * (1 - Math.exp(-dt * (is ? 9 : 16)));
      if (f.up < 0.01) f.up = 0;
      if (f.kind !== "bird") f.y = f.up;
    }
    if (you.held && !held) {
      you.held = false;
      you.rest = REST;
      const down = [];
      let short = false; // somebody was in it, and not long enough
      for (const f of left) {
        if (!within(f) || f.state === "waits") continue;
        if (you.charge < NEEDS[f.kind]) {
          short = true;
          continue;
        }
        f.state = "down";
        f.fires = false;
        f.t = 0;
        you.down += 1;
        down.push(f);
      }
      you.strain += 0.13 + 0.13 * you.charge;
      events.push({ what: "slam", at: [you.aim[0], you.aim[2]], r, charge: you.charge, down, short: short && !down.length });
      you.charge = 0;
      if (you.strain >= 1) {
        you.strain = 1;
        you.slips = SLIPS;
        events.push({ what: "slips" });
      }
      if (you.down === foes.length) events.push({ what: "done" });
    }
    return events;
  };
  return { foes, you, step, get clock() { return clock; } };
}
