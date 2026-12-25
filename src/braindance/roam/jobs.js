// src/braindance/roam/jobs.js: the gigs: something to do for everybody found.
//
// Twelve, each about a minute, each out of what driving here already is:
//
//   run     through a line of gates, on the clock: from Maine to Afterlife; and
//           from Afterlife to David's block with something that must not be shaken;
//           and for Talia, up the avenue under Arasaka's eyes, which only miss
//           whoever goes by them on the Sandevistan
//   grab    for Kiwi: five places to be, in whatever order gets round them;
//           for D: the same with the city's screens, each D's once reached; and
//           for Lucy: five suits at the kerb, passed close and slowly enough to
//           have the chips out of their pockets
//   smash   for Dorio: into other people's cars, hard
//   lift    for Pilar: onto two wheels, again and again
//   cruise  for Lucy: round the block with nobody hurrying and nothing hit,
//           and up to the roof
//   noise   for Rebecca: sideways, and close past other cars, for points; one
//           after another without hitting anything and they are worth more
//   chase   for Faraday: the two bikers, lost three times over
//   rockets out of Smasher's reach while he fires at where the car will be
//
// The rules only, with no three.js, no sound and nothing drawn: `frame` is
// given what the car did and gives back what happened, and gigs.js shows it.
export const GIGS = [
  { id: "maine", stop: "crew", kind: "run", by: "maine", name: "Maine", title: "Beat the clock", pitch: "Afterlife. Forty-five seconds. Go.", to: "afterlife", start: [1.85, -96, Math.PI], first: 45, limit: 45, medals: [27, 33] },
  { id: "rebecca", stop: "crew", kind: "noise", by: "rebecca", name: "Rebecca", title: "Make some noise", pitch: "Space throws it sideways. Scare somebody.", start: [1.85, -200, Math.PI], limit: 60, need: 1500, medals: [6500, 3000] },
  { id: "kiwi", stop: "crew", kind: "grab", by: "kiwi", name: "Kiwi", title: "Data grab", pitch: "Five taps, any order. Drive through them.", start: [1.85, -166, Math.PI], nodes: [[60, -179], [120, -84], [120, -262], [0, -60], [0, -290]], limit: 95, medals: [52, 65] },
  { id: "dorio", stop: "crew", kind: "smash", by: "dorio", name: "Dorio", title: "Clear the road", pitch: "Five cars. Hit them like you mean it.", start: [1.85, -200, Math.PI], need: 5, limit: 75, medals: [32, 52] },
  { id: "pilar", stop: "crew", kind: "lift", by: "pilar", name: "Pilar", title: "Two wheels", pitch: "Fast, then Space and hard over. Six times.", start: [1.85, -200, Math.PI], need: 6, limit: 85, medals: [40, 58] },
  { id: "across", stop: "h4", kind: "run", by: null, name: "Megabuilding H4", title: "Across town", pitch: "From David's door to the workshop's.", to: "workshop", start: [-1.85, -690, 0], limit: 72, medals: [38, 50] },
  { id: "lucy", stop: "roof", kind: "cruise", by: "lucy", name: "Lucy", title: "The long way home", pitch: "Once round the block. Under eighty. No hurry.", start: [1.85, -34, Math.PI], via: [[60, -179], [120, -90], [60, 1], [0, -44]], cap: 80 / 3.6, limit: 150, lives: 5, medals: [0, 2] },
  { id: "chips", stop: "kabuki", kind: "grab", by: "lucy", name: "Lucy", title: "Light fingers", pitch: "Five suits at the kerb. Pass close, under thirty.", start: [-1.85, -298, 0], nodes: [[9.8, -372], [-10, -250], [60, -187.2], [128.4, -262], [180, -318.2]], reach: 6.5, slow: 30 / 3.6, lost: "They went home", limit: 110, medals: [70, 86] },
  { id: "d", stop: "crossing", kind: "grab", by: "d", name: "D", title: "On every screen", pitch: "Six screens, once round the block. Take them.", start: [96, -0.85, -Math.PI / 2], nodes: [[52, 1], [0, -16], [0, -104], [48, -179], [120, -148], [120, -44]], screens: true, lost: "Signal lost", limit: 80, medals: [31, 42] },
  { id: "talia", stop: "turf", kind: "run", by: "talia", name: "Talia Yang", title: "Do not blink", pitch: "Arasaka's eyes. Shift as you pass, or they see you.", to: "court", start: [-81.85, -44, 0], limit: 65, lives: 3, blink: true, lost: "Seen", medals: [29, 36] },
  { id: "delivery", stop: "afterlife", kind: "run", by: null, name: "Afterlife", title: "Do not shake it", pitch: "To Megabuilding H4. It goes off if you hit things.", to: "h4", start: [440, -250, 0], limit: 110, lives: 4, medals: [52, 66] },
  { id: "faraday", stop: "faraday", kind: "chase", by: "faraday", name: "Faraday", title: "Lose them", pitch: "Two riders want what is in your boot.", start: [100, -181, Math.PI / 2], limit: 120, lives: 6, waves: 3, medals: [60, 90] },
  { id: "smasher", stop: "court", kind: "rockets", by: "smasher", name: "Adam Smasher", title: "Get out alive", pitch: "He has rockets. Watch the road and steer off the red rings.", start: [-1.85, -470, 0], away: 330, limit: 60, lives: 3, medals: [19, 27] },
];
export const gigOf = (id) => GIGS.find((g) => g.id === id) ?? null;
export const PAY = { gold: 5000, silver: 3000, bronze: 1500 };
export const COUNT = 3; // seconds, the count in
const GATE = 95; // metres between two gates
export const WIDE = 11; // metres from a gate's middle that is through it
const CHAIN = 2.6; // seconds a chain is kept alive with nothing new
export const MOST = 8; // times over, the most a chain is worth
const SAID = 1.4; // seconds "Too gentle" is up
const LAST = 10; // seconds of the clock that are heard
const HURRY = 0.35; // seconds over Lucy's eighty before she says so, and
const COUNTS = 1.5; // before it is a knock like another
const FUSE = 1.5; // seconds from a rocket's mark to its landing
const BLAST = 2.8; // metres
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Whether whoever's it is can offer it: found (`met`, the stops that are), and
 *  still about (`without`, who is not). */
export const mayOffer = (gig, met, without = []) => met.includes(gig.stop) && !without.includes(gig.by);

/** What a gig's result is worth: by its time, or its points. */
export function medalOf(gig, value) {
  const better = gig.kind === "noise" ? (a, b) => a >= b : (a, b) => a <= b;
  return better(value, gig.medals[0]) ? "gold" : better(value, gig.medals[1]) ? "silver" : "bronze";
}

/** Where a gig is begun, for the way of it. */
export const startOf = ({ start: [x, z, heading] }) => ({ x, z, heading });

/** Where the gates of a run stand: along its way, the last at its end. `first`
 *  is how far on one stands before the rest are shared out, if one does. */
export function gatesOf(way, first = 0) {
  const long = way.pts.length - 1 - first;
  const n = Math.max(2, Math.round(long / GATE));
  return Array.from({ length: n + (first ? 1 : 0) }, (_, i) => way.pts[first + Math.round(((first ? i : i + 1) * long) / n)]);
}

/** One gig, from the count in to its end. `way` is a run's (guide.js);
 *  `from` where rockets come from; `random` for where they land. */
export function createJob(gig, { way = null, from = null, random = Math.random } = {}) {
  const gates = gig.kind === "run" || gig.kind === "cruise" ? gatesOf(way, gig.first) : [];
  const s = { gig, state: "count", clock: COUNT, time: 0, left: gig.limit, gates, gate: 0, points: 0, chain: 1, alive: 0, sliding: 0, lives: gig.lives ?? 0, nodes: (gig.nodes ?? []).map(([x, z]) => ({ x, z, done: false })), smashed: 0, soft: 0, lifts: 0, hasty: 0, over: false, told: 0, near: false, wave: 0, back: 0, rockets: [], result: null };
  let next = 1.1;
  let hush = 0; // seconds until a touch that was too soft is spoken of
  let gain = 0; // m/s2 the car is gaining
  let was = 0; // and its pace a frame ago
  const end = (won, why) => {
    const value = gig.kind === "noise" ? Math.round(s.points) : gig.kind === "cruise" ? gig.lives - s.lives : s.time;
    s.state = "over";
    s.result = { won, why, value, medal: won ? medalOf(gig, value) : null, pay: won ? PAY[medalOf(gig, value)] : 0 };
    return ["over"];
  };
  const score = (n, what, out) => {
    s.points += n * s.chain;
    s.alive = CHAIN;
    if (what) {
      s.chain = Math.min(MOST, s.chain + 1);
      out.push(what);
    }
  };
  return {
    s,
    /**
     * `dt` seconds in which the car was at (x, z), going (vx, vz), at `slip`
     * radians to the way it points, and: `passed` how many cars it went close
     * by, `hit` whether it has just hit something hard and `wrecked` whether
     * that was somebody's car, `struck` how many blows the
     * bikers landed, `lost` whether they were shaken, `lifted` whether two of
     * its wheels have just left the road, `fast` whether the Sandevistan is
     * on, `soft` whether it has just touched somebody's car, and no more than
     * that. Gives back what happened, by name.
     */
    frame(dt, { x, z, vx = 0, vz = 0, slip = 0, passed = 0, hit = false, wrecked = false, struck = 0, lost = false, lifted = false, fast = false, soft = false }) {
      const out = [];
      if (s.state === "over") return out;
      if (s.state === "count") {
        const was = Math.ceil(s.clock);
        s.clock -= dt;
        if (s.clock <= 0) {
          s.state = "on";
          out.push("go");
        } else if (Math.ceil(s.clock) !== was) out.push("tick");
        return out;
      }
      s.time += dt;
      s.left = gig.limit - s.time;
      s.soft = Math.max(0, s.soft - dt);
      const pace = Math.hypot(vx, vz);
      if (s.left < LAST && s.left > 0 && Math.ceil(s.left) !== Math.ceil(s.left + dt)) out.push("last");
      if (gig.kind === "cruise") {
        const g = gates[s.gate];
        if (Math.hypot(g.x - x, g.z - z) < WIDE) {
          s.gate++;
          out.push("gate");
          if (s.gate === gates.length) return [...out, ...end(true, "home")];
        }
        s.over = pace > gig.cap;
        s.hasty = s.over ? s.hasty + dt : 0;
        s.told = Math.max(0, s.told - dt);
        if (s.hasty > HURRY && !s.told) {
          s.told = 2.2;
          out.push("hasty");
        }
        if (hit || s.hasty > COUNTS) {
          s.hasty = 0;
          s.lives--;
          out.push("struck");
          if (s.lives <= 0) return [...out, ...end(false, "She got out")];
        }
        if (s.left <= 0) return end(false, "She fell asleep");
      } else if (gig.kind === "lift") {
        if (lifted) {
          s.lifts++;
          out.push("smash");
          if (s.lifts >= gig.need) return [...out, ...end(true, "showed them")];
        }
        if (s.left <= 0) return end(false, "All four down");
      } else if (gig.kind === "run") {
        const g = gates[s.gate];
        const under = Math.hypot(g.x - x, g.z - z) < WIDE;
        // (An eye misses whoever is fast at any moment under it, and has seen
        // whoever comes out the other side and was not.)
        const missed = gig.blink && s.near && !under;
        s.near = under;
        if (gig.blink ? under && fast : under) {
          s.gate++;
          s.near = false;
          out.push("gate");
          if (s.gate === gates.length) return [...out, ...end(true, gig.blink ? "never seen" : "made it")];
        }
        if (missed) {
          s.gate++;
          s.lives--;
          out.push("seen");
          if (s.lives <= 0) return [...out, ...end(false, gig.lost)];
          if (s.gate === gates.length) return [...out, ...end(true, "made it")];
        }
        if (gig.lives && !gig.blink && hit) {
          s.lives--;
          out.push("struck");
          if (s.lives <= 0) return [...out, ...end(false, "Boom")];
        }
        if (s.left <= 0) return end(false, "Too slow");
      } else if (gig.kind === "grab") {
        s.over = false;
        for (const n of s.nodes) {
          const far = Math.hypot(n.x - x, n.z - z);
          if (gig.slow && !n.done && far < 25 && pace > gig.slow) s.over = true;
          if (n.done || far >= (gig.reach ?? WIDE)) continue;
          // (At speed there is no pocket to be had: he only feels it.)
          if (pace > (gig.slow ?? Infinity)) {
            if (!s.soft) out.push("felt");
            s.soft = SAID;
            continue;
          }
          n.done = true;
          s.gate++;
          out.push("gate");
        }
        if (s.gate === s.nodes.length) return [...out, ...end(true, gig.screens ? "on every screen" : "got it all")];
        if (s.left <= 0) return end(false, gig.lost ?? "Traced");
      } else if (gig.kind === "smash") {
        // One that was only touched does not count, and it is said so: not
        // straight after one that did, and not at every touch.
        hush -= dt;
        if (soft && !wrecked && hush <= 0) {
          s.soft = SAID;
          hush = 4;
        }
        if (wrecked) {
          s.soft = 0;
          hush = 1.5;
          s.smashed++;
          out.push("smash");
          if (s.smashed >= gig.need) return [...out, ...end(true, "cleared")];
        }
        if (s.left <= 0) return end(false, "Too gentle");
      } else if (gig.kind === "noise") {
        const angle = Math.abs(slip);
        const loose = pace > 8 && angle > 0.17 && angle < 2.4;
        if (loose) {
          s.sliding += dt;
          score(dt * pace * clamp(angle, 0, 0.9) * 14, null, out);
          // (A slide that is held is worth another link, every so often.)
          if (s.sliding > 1.2) {
            s.sliding = 0;
            score(60, "slide", out);
          }
        } else s.sliding = 0;
        for (let i = 0; i < passed; i++) score(120, "close", out);
        if (hit && s.chain > 1) {
          s.chain = 1;
          out.push("dropped");
        } else if (!loose) {
          s.alive -= dt;
          if (s.alive <= 0 && s.chain > 1) s.chain = 1;
        }
        if (s.left <= 0) return [...out, ...(s.points >= gig.need ? end(true, "heard") : end(false, "Too quiet"))];
      } else if (gig.kind === "chase") {
        for (let i = 0; i < struck; i++) {
          s.lives--;
          out.push("struck");
        }
        if (s.lives <= 0) return [...out, ...end(false, "Wrecked")];
        if (lost) {
          s.wave++;
          if (s.wave >= gig.waves) return [...out, ...end(true, "lost them")];
          s.back = 2.4;
          out.push("shaken");
        }
        // And back they come.
        if (s.back > 0) {
          s.back -= dt;
          if (s.back <= 0) out.push("again");
        }
        if (s.left <= 0) return end(false, "They got it");
      } else {
        // Rockets: each marked on the road where the car would be if it went
        // on as it is, gaining what it gains, and there when it says. (Told
        // without the gain, they all fell behind whoever drove straight on.)
        const pace = Math.hypot(vx, vz);
        if (dt > 0) gain += (clamp((pace - was) / dt, 0, 8) - gain) * (1 - Math.exp(-dt * 4));
        was = pace;
        next -= dt;
        if (next <= 0) {
          const n = Math.min(2, 1 + Math.floor(s.time / 7));
          for (let i = 0; i < n; i++) {
            const late = FUSE * (i ? 0.75 + random() * 0.8 : 1);
            const ahead = late + (pace > 1 ? (gain * late * late) / 2 / pace : 0);
            const off = i ? 5.5 : 1.8;
            s.rockets.push({ x: x + vx * ahead + (random() - 0.5) * 2 * off, z: z + vz * ahead + (random() - 0.5) * 2 * off, age: -0.12 * i, done: false });
          }
          next = Math.max(0.95, 1.6 - s.time * 0.03);
          out.push("fired");
        }
        for (const r of s.rockets) {
          r.age += dt;
          if (!r.done && r.age >= FUSE) {
            r.done = true;
            r.hit = Math.hypot(r.x - x, r.z - z) < BLAST;
            out.push(r.hit ? "blown" : "landed");
            if (r.hit) s.lives--;
          }
        }
        s.rockets = s.rockets.filter((r) => r.age < FUSE + 1);
        s.far = Math.hypot(x - from[0], z - from[1]);
        if (s.lives <= 0) return [...out, ...end(false, "Flatlined")];
        if (s.far >= gig.away) return [...out, ...end(true, "got out")];
        if (s.left <= 0) return end(false, "Too slow");
      }
      return out;
    },
  };
}
export { BLAST, FUSE };
