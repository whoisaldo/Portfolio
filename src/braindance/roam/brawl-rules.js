// src/braindance/roam/brawl-rules.js: a fist fight, as sums.
//
// The player has two hands: a left, a right, and a heavy third if the three
// come in a row. A guard takes most of what lands on it, and one put up just
// as a blow comes stuns whoever threw it. There are one to four of them. They
// stand round the player and come one at a time: whoever's turn it is walks
// in to where the player can see him, draws his arm back, and swings at where
// the player was as he began, so a step to the side is as good as a guard.
//
// Shift slows them and not the player, for as long as there is any of it: let
// go once it has run out, before it will start again.
// Nobody is hurt for good: they go down and stay there, and the player, put
// down, gets up where he was with all of them on their feet again.
//
// Nothing here draws, sounds or knows the city: `ground(x, z, y)` says how high
// somebody can stand there (NaN: nowhere), and what happened is a list of
// events, read by brawl.js.
export const PUNCHES = [
  { name: "left", lands: 0.09, long: 0.3, hurt: 1, push: 1.7, stop: 0.035 },
  { name: "right", lands: 0.09, long: 0.32, hurt: 1, push: 1.9, stop: 0.035 },
  { name: "heavy", lands: 0.2, long: 0.74, hurt: 2.6, push: 5.4, stop: 0.09 },
];
export const ROW = 0.5; // seconds after one the next still follows on from it
export const REACH = 1.7; // metres, of the player's arm
export const CONE = 0.62; // radians to either side of where he looks
export const JUST = 0.2; // seconds a guard is new for: it stuns
export const HEALTH = 100;
export const BLOW = 19; // what a blow takes, and through a guard
export const GUARDED = 3;
export const WIND = 0.6; // seconds the arm is back before it comes
export const LANDS = 0.1; // and then until it lands
export const NEAR = 1.62; // metres it reaches
export const STUN = 1.5;
export const LYING = 1.7; // seconds the player is down
export const SLOWED = 0.22; // of their pace, with Shift
export const LASTS = 3.2; // seconds of it, and to have it all again
export const REFILL = 9;
const STAYS = 0.4; // seconds it is on at least, and off between two: the whole
const RESTS = 0.5; // picture goes with it, so never two of them in a second
export const STRIDE = { walk: 1.25, shuffle: 0.7 }; // metres of ground to two steps
const RISES = 0.55; // seconds one who was down takes to get up
const SEEN = 0.85; // radians off where the player looks that one may swing from
const PATIENT = 3; // and seconds he spends getting there
const LUNGE = 5; // m/s he comes in at with it, no nearer than
const CLOSEST = 1.2;
const BODY = 0.62; // metres between two of them, whatever has thrown them there
const RING = 2.7; // metres off they wait their turn at
const APART = 0.95; // and from each other
const CLOSE = 1.12; // where one stops to swing
const TOUCH = 0.72;

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** What `count` of them are worth, `each` to begin with: as a chain on the road
 *  is (street.js), every one his own times how many are down. And half of it
 *  is gone for each time the player was. */
export const purse = (each, count, falls = 0) => {
  let pot = (each * count * (count + 1)) / 2;
  for (let n = 0; n < falls; n++) pot = Math.round(pot / 20) * 10;
  return pot;
};

/**
 * `spots`: where each of them stands to begin with, [x, y, z]. `tough`: how
 * many plain punches one takes. `random` 0..1.
 */
export function createFight({ spots, tough = 5, ground = () => 0, random = Math.random }) {
  const you = { hp: HEALTH, punch: -1, t: 0, queued: false, row: 0, since: 9, guard: false, up: 9, hurt: 9, down: -1, slow: false, spell: 9, spent: false, charge: 1, far: 0 };
  const foes = spots.map(([x, y, z], n) => ({ n, home: [x, y, z], x, y, z, yaw: 0, hp: tough, state: "wait", t: 0, vx: 0, vz: 0, round: random() * Math.PI * 2, way: n % 2 ? 1 : -1, arm: 0, near: 0, side: 1, moving: 0, step: n * 0.37, toward: 0, beaten: 9, lit: 9 }));
  let events = [];
  let next = 1.5; // seconds until somebody's turn: who it is is seen first
  let hold = 0; // the moment of a hit, held
  let over = -1; // seconds since the last of them went down
  let done = false;
  const say = (what, more) => events.push({ what, ...more });
  const enter = (f, state) => {
    f.state = state;
    f.t = 0;
  };
  const standing = () => foes.filter((f) => f.state !== "down");

  const reset = () => {
    // (Where they are: nobody is anywhere else all at once.)
    for (const f of foes) {
      f.hp = tough;
      f.vx = f.vz = 0;
      enter(f, f.state === "down" ? "rise" : "wait");
    }
    Object.assign(you, { hp: HEALTH, punch: -1, queued: false, row: 0, since: 9, guard: false, up: 9, hurt: 9, down: -1, charge: 1 });
    next = 1.6;
  };

  /** Whoever a punch would land on now. */
  const before = (p) => {
    let best = null;
    for (const f of standing()) {
      const d = Math.hypot(f.x - p.x, f.z - p.z);
      const off = Math.abs(wrap(Math.atan2(f.x - p.x, f.z - p.z) - p.yaw));
      if (d > REACH || off > CONE + 0.25 / Math.max(d, 0.4)) continue;
      const worth = off + d * 0.3;
      if (!best || worth < best.worth) best = { f, worth, d };
    }
    return best;
  };
  const strike = (p) => {
    const blow = PUNCHES[you.punch];
    const best = before(p);
    if (!best) return say("miss", { punch: you.punch });
    const { f } = best;
    const stunned = f.state === "stunned";
    f.beaten = f.lit = 0;
    f.hp -= blow.hurt * (stunned ? 1.5 : 1);
    const d = Math.max(best.d, 0.01);
    f.vx = ((f.x - p.x) / d) * blow.push;
    f.vz = ((f.z - p.z) / d) * blow.push;
    f.side = you.punch === 1 ? -1 : 1;
    hold = blow.stop;
    const heavy = you.punch === 2;
    f.heavy = heavy;
    if (f.hp <= 0) {
      enter(f, "down");
      const last = !standing().length;
      if (last) over = 0;
      say("fall", { foe: f, heavy, last });
    } else if (heavy || !["stunned", "wind", "swing"].includes(f.state)) enter(f, "stagger");
    // (Drawn back, he comes through a plain punch: only the heavy one stops
    // him. Else whoever clicks fastest is never touched.)
    return say("hit", { foe: f, heavy, punch: you.punch });
  };

  /** Moved by (dx, dz) if there is anywhere to stand, and along it if not. */
  const move = (f, dx, dz) => {
    for (const [ax, az] of [[dx, dz], [dx, 0], [0, dz]]) {
      if (!ax && !az) continue;
      const y = ground(f.x + ax, f.z + az, f.y);
      if (y !== y) continue;
      f.x += ax;
      f.z += az;
      f.y = y;
      return true;
    }
    return false;
  };

  /** The same as a step of his: his feet go with the ground. */
  const walk = (f, dx, dz, pace) => {
    if (!move(f, dx, dz)) return false;
    f.moving = pace;
    f.toward = wrap(Math.atan2(dx, dz) - f.yaw);
    f.step += Math.hypot(dx, dz) / (pace > 1.5 ? STRIDE.walk : STRIDE.shuffle);
    return true;
  };

  const think = (f, h, p, turn) => {
    f.t += h;
    f.beaten += h;
    const dx = p.x - f.x;
    const dz = p.z - f.z;
    const d = Math.hypot(dx, dz) || 0.01;
    const facing = Math.atan2(dx, dz);
    // What a blow gave him, run out.
    const speed = Math.hypot(f.vx, f.vz);
    if (speed > 0.05) {
      move(f, f.vx * h, f.vz * h);
      const k = Math.exp(-h * 7);
      f.vx *= k;
      f.vz *= k;
    }
    f.moving = 0;
    if (f.state === "down") return;
    if (f.state === "stagger") {
      if (f.t > 0.42) enter(f, "wait");
      return;
    }
    if (f.state === "rise") {
      if (f.t > RISES) enter(f, "wait");
      return;
    }
    if (f.state === "stunned") {
      if (f.t > STUN) enter(f, "wait");
      return;
    }
    if (f.state === "swing") {
      // (He comes in with it, or it is the air in front of him that he hits.)
      if (f.arm === 0 && d > CLOSEST) move(f, Math.sin(f.yaw) * Math.min(LUNGE * h, d - CLOSEST), Math.cos(f.yaw) * Math.min(LUNGE * h, d - CLOSEST));
      if (f.arm === 0 && f.t >= LANDS) {
        f.arm = 1;
        const off = Math.abs(wrap(facing - f.yaw));
        if (d > NEAR || off > 0.6 || you.down >= 0) say("dodged", { foe: f });
        else if (you.guard && you.up < JUST) {
          enter(f, "stunned");
          say("parried", { foe: f });
          hold = 0.05;
          return;
        } else {
          const taken = you.guard ? GUARDED : BLOW;
          you.hp = Math.max(0, you.hp - taken);
          say(you.guard ? "blocked" : "hurt", { foe: f, from: Math.atan2(-dx, -dz) });
          if (!you.guard) {
            you.hurt = 0;
            you.punch = -1;
            you.queued = false;
            you.row = 0;
          }
          if (you.hp <= 0) {
            you.down = 0;
            you.guard = false;
            say("floored", { foe: f });
          }
        }
      }
      if (f.t > 0.62) {
        enter(f, "wait");
        next = 0.1 + 0.35 * random();
      }
      return;
    }
    f.yaw += wrap(facing - f.yaw) * (1 - Math.exp(-h * 9));
    if (f.state === "wind") {
      if (f.t >= WIND) {
        enter(f, "swing");
        f.arm = 0;
        f.near = clamp((CLOSEST - d) / 0.45, 0, 1);
        say("swings", { foe: f });
      }
      return;
    }
    // On his way in, or round the ring with the others.
    let gx;
    let gz;
    let pace;
    if (turn) {
      // (Nobody is hit by somebody he never saw: round to the front of him
      // first, if there is any way there.)
      const off = wrap(Math.atan2(-dx, -dz) - p.yaw);
      const seen = Math.abs(off) < SEEN || f.t > PATIENT;
      if (seen && d < CLOSE + 0.12) {
        enter(f, "wind");
        say("winds", { foe: f });
        return;
      }
      const a = p.yaw + off - (seen ? 0 : Math.sign(off) * Math.min(0.7, Math.abs(off) - SEEN + 0.2));
      const r = seen ? CLOSE : 1.5;
      gx = p.x + Math.sin(a) * r;
      gz = p.z + Math.cos(a) * r;
      pace = seen ? 2.5 : 3.4;
    } else {
      f.round = Math.atan2(f.x - p.x, f.z - p.z) + f.way * 0.35;
      gx = p.x + Math.sin(f.round) * RING;
      gz = p.z + Math.cos(f.round) * RING;
      pace = d < RING - 0.6 || d > RING + 1 ? 2 : 0.8;
    }
    for (const o of foes) {
      if (o === f) continue;
      // (Round whoever lies there, and not over him: his middle is behind
      // his heels.)
      const lies = o.state === "down" || o.state === "rise" ? 0.85 : 0;
      const ox = f.x - o.x + Math.sin(o.yaw) * lies;
      const oz = f.z - o.z + Math.cos(o.yaw) * lies;
      const od = Math.hypot(ox, oz) || 0.01;
      if (od < APART) {
        gx += (ox / od) * (APART - od) * 3;
        gz += (oz / od) * (APART - od) * 3;
      }
    }
    const wx = gx - f.x;
    const wz = gz - f.z;
    const w = Math.hypot(wx, wz);
    if (w > 0.06) {
      const s = Math.min(pace * h, w);
      if (!walk(f, (wx / w) * s, (wz / w) * s, pace)) f.way = -f.way;
    }
    // Never through him.
    const nx = f.x - p.x;
    const nz = f.z - p.z;
    const nd = Math.hypot(nx, nz) || 0.01;
    if (nd < TOUCH) move(f, (nx / nd) * (TOUCH - nd), (nz / nd) * (TOUCH - nd));
  };

  /** Nobody inside anybody else, whoever was thrown at whom. */
  const part = () => {
    for (let i = 0; i < foes.length; i++) {
      for (let j = i + 1; j < foes.length; j++) {
        const [a, b] = [foes[i], foes[j]];
        if (a.state === "down" || b.state === "down") continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dz) || 0.01;
        if (d >= BODY) continue;
        const k = (BODY - d) / d / 2;
        move(a, -dx * k, -dz * k);
        move(b, dx * k, dz * k);
      }
    }
  };

  return {
    you,
    foes,
    get done() {
      return done;
    },
    get held() {
      return hold > 0;
    },
    punch() {
      if (you.down < 0 && !done) you.queued = true;
    },
    guard(up) {
      if (up && !you.guard && you.down < 0) you.up = 0;
      you.guard = Boolean(up) && you.down < 0;
    },
    slow(wanted) {
      if (!wanted) you.spent = false;
      const can = you.down < 0 && over < 0 && !done;
      const now = can && (you.slow ? you.charge > 0 && (Boolean(wanted) || you.spell < STAYS) : Boolean(wanted) && !you.spent && you.charge > 0.12 && you.spell > RESTS);
      if (now !== you.slow) you.spell = 0;
      you.slow = now;
    },
    reset,
    /** One frame of `dt` seconds, the player at `p` { x, z, yaw }. Returns
     *  what happened in it. */
    step(dt, p) {
      events = [];
      if (dt <= 0 || done) return events;
      if (hold > 0) {
        hold = Math.max(0, hold - dt);
        return events;
      }
      you.since += dt;
      you.up += dt;
      you.hurt += dt;
      you.spell += dt;
      for (const f of foes) f.lit += dt;
      const had = you.charge;
      you.charge = clamp(you.charge + (you.slow ? -dt / LASTS : dt / REFILL), 0, 1);
      if (you.slow && !you.charge) {
        you.slow = false;
        you.spent = true;
        you.spell = 0;
      }
      if (had < 1 && you.charge === 1) say("full");
      if (you.down >= 0) {
        you.down += dt;
        if (you.down >= LYING) {
          reset();
          say("lost");
          return events;
        }
      } else if (you.punch >= 0) {
        const blow = PUNCHES[you.punch];
        const was = you.t;
        you.t += dt;
        if (was < blow.lands && you.t >= blow.lands) strike(p);
        if (you.t >= blow.long) {
          you.row = (you.punch + 1) % PUNCHES.length;
          you.punch = -1;
          you.since = 0;
        }
      }
      if (you.punch < 0 && you.queued && you.down < 0) {
        you.queued = false;
        you.guard = false;
        you.punch = you.since < ROW ? you.row : 0;
        you.t = 0;
        you.far = before(p)?.d ?? 0;
        say("swing", { punch: you.punch });
      }
      const h = dt * (you.slow ? SLOWED : 1);
      // Whose turn it is: one of them, and only while nobody else is at it.
      const busy = foes.find((f) => ["come", "wind", "swing"].includes(f.state));
      if (!busy && you.down < 0) {
        next -= h;
        if (next <= 0) {
          // (Whoever is not being seen to, if there is one.)
          const waiting = foes.filter((f) => f.state === "wait");
          const free = waiting.filter((f) => f.beaten > 1);
          const able = free.length ? free : waiting;
          if (able.length) enter(able[Math.floor(random() * able.length)], "come");
          next = 0.3;
        }
      }
      for (const f of foes) think(f, h, p, f.state === "come" && you.down < 0);
      part();
      if (over >= 0) {
        over += dt;
        if (over > 0.9) {
          done = true;
          say("won");
        }
      }
      return events;
    },
  };
}
