// src/braindance/roam/gigs.js: the gigs, played: offered by whoever has been
// found, counted in, seen, heard and paid for. The rules are jobs.js's, what is
// drawn in the city gig-marks.js's, and on the picture hud/Gig.jsx's.
import { bd, emit, set } from "../store.js";
import { bank, keep } from "../journal.js";
import { COUNT, GIGS, createJob, gigOf, mayOffer, startOf } from "./jobs.js";
import { createGigMarks } from "./gig-marks.js";
import { createChimes } from "./chimes.js";
import { stopOf } from "./people.js";
import { createStreet } from "./street.js";
import { warm } from "./warm.js";

const HARD = 8; // m/s two things meet at to count as hit
const SOFT = 2.5; // and at to have been felt at all
const NEAR = 52; // metres from whoever has it that a gig is offered
const TARGETS = 48; // metres off that a car to be hit is marked
const STAYS = 11; // seconds its result is up
const FOUGHT = 5; // and that of a fight on foot
const CARD = [36 / 3.6, 44 / 3.6]; // m/s under which an offer is its whole card, and over which only a face
const ASKS = 0.25; // seconds between two tries at a start that is not there yet

export function createGigs({ parts, leads, bikers, vehicle, stance, fast = () => false, home = () => {}, smoke = null, crunch = null, kick = () => {}, audio, reduced = false, cars = () => [], place, won = () => {} }) {
  const marks = createGigMarks(parts.scene, parts.shared);
  void warm(parts, marks.mesh);
  const chimes = createChimes(audio);
  let job = null;
  let waits = null; // one that was asked for before its street was there
  let asked = 0; // seconds since it was last tried
  let over = 0; // seconds its result has been up
  let fight = null; // one just won (brawl.js), whose result is up: { again }
  let turned = []; // the offers here the player has said no to
  let before = null; // who the guide was leading to
  let gone = [];
  let passes = null;
  let chased = false;
  const rack = [parts.smasher ? parts.smasher.at[0] : 0, 4.2, parts.smasher ? parts.smasher.at[2] : 0];

  // (The workshop's counter, once it has been found.)
  const counter = (x, z) => bd.met.includes("workshop") && Math.hypot(stopOf("workshop").at[0] - x, stopOf("workshop").at[1] - z) < 26;
  let struck = 9; // seconds since the last hard hit
  // What the streets pay with no gig on (street.js).
  const street = createStreet();
  let shaves = null;
  const pay = (due) => keep({ eddies: bd.eddies + due, record: Math.max(bd.record, due) });
  const settle = () => {
    const due = street.settle();
    if (!due) return;
    chimes.play("coin");
    pay(due);
  };
  const paves = (dt, { car, velocity, shaved, drives, slowed }) => {
    const fresh = shaves === null ? 0 : Math.max(0, shaved - shaves);
    shaves = shaved;
    struck += dt;
    if (!drives) settle();
    // (While the city stands still nothing is won, and nothing runs out.)
    else if (!slowed) {
      const hit = car.knock > 2.5 && car.hit.closing > HARD && struck > 0.6;
      if (hit) struck = 0;
      for (const what of street.frame(dt, { pace: Math.hypot(velocity.x, velocity.z), slip: car.slip, shaved: fresh, fired: car.fired, lifted: stance.left, hit })) {
        chimes.play({ paid: "coin", cracked: "dropped", lost: "dropped", close: "close" }[what] ?? "slide");
        if (what === "paid") pay(street.s.pot);
      }
    }
    // (The first ever has nothing to beat; one that has been paid is the record itself.)
    if (street.s.state !== "paid") bd.pot.beat = street.s.state === "on" && bd.record > 0 && street.s.pot > bd.record;
    Object.assign(bd.pot, street.s);
    set({ street: street.s.state });
  };
  /** Kiwi's taps: led to the nearest that is left. */
  const nearest = (s, x, z) => {
    const n = s.nodes.filter((q) => !q.done).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    if (n && n !== led) leads.mark([n.x, n.z], 5.4);
    led = n ?? null;
  };
  let led = null;
  const { takeover = null, crossing = null } = parts;
  if (takeover) void warm(parts, takeover.face).then(() => warm(parts, crossing.capri));
  const begin = (gig) => {
    fight = null;
    if (!place(gig)) return false;
    if (gig.screens) takeover?.clear();
    waits = null;
    before = bd.goal;
    let way = null;
    if (gig.to) {
      way = leads.wayTo(gig.to, startOf(gig));
      leads.choose(gig.to);
    } else if (gig.via) way = leads.round(gig.via, startOf(gig));
    if (gig.kind === "rockets") parts.smasher?.arrive();
    job = createJob(gig, { way, from: [rack[0], rack[2]] });
    over = 0;
    gone = [];
    passes = null;
    chased = false;
    led = null;
    bikers.hide();
    settle();
    shaves = null;
    set({ street: "", gig: { id: gig.id, state: "count" } });
    chimes.play("tick");
    return true;
  };
  /** Now, or as soon as there is a street to put the car down on. */
  const ask = (gig) => {
    if (begin(gig)) return;
    waits = gig;
    asked = 0;
    set({ gig: { id: gig.id, state: "wait" } });
  };
  const stop = () => {
    bd.job.over = false;
    if (job?.s.gig.kind === "chase") bikers.hide();
    if (job?.s.gig.screens && !job.s.result?.won) takeover?.free();
    job = null;
    bd.job.nodes = [];
    marks.frame(null);
    if (before && !bd.met.includes(before)) leads.choose(before);
    else leads.next(bd.goal);
    before = null;
    set({ gig: null });
  };

  return {
    /** Whether one is being played: nobody else is found meanwhile. */
    get on() {
      return Boolean(job) && job.s.state !== "over";
    },
    /** Or its result is still up, or it waits to begin. */
    get busy() {
      return Boolean(job || waits);
    },
    /** The gig is to hit other cars. */
    get rams() {
      return job?.s.gig.kind === "smash";
    },
    /** The car waits for the count. */
    get holds() {
      return job?.s.state === "count";
    },
    /** Whether the guide's arrows are wanted. */
    get led() {
      return !job || ["run", "grab", "cruise"].includes(job.s.gig.kind);
    },
    /** A fight on foot is won: the same card, and paid into the same hand. */
    fought({ name, count, value, pay }, again) {
      if (job) return;
      keep({ eddies: bd.eddies + pay });
      fight = { again };
      over = 0;
      set({ gig: { id: "fight", state: "over", result: { won: true, name, count, value, pay, again: !bd.story.on } } });
    },
    /** E: take what is offered, or the one just played again. */
    take() {
      if (fight) {
        const { again } = fight;
        if (bd.story.on) return false;
        fight = null;
        set({ gig: null });
        return again();
      }
      if (job && job.s.state === "over") {
        const { gig } = job.s;
        const was = before;
        stop();
        ask(gig);
        before = was;
        return true;
      }
      if (bd.gig?.id === "shop") {
        set({ atlas: "shop", gig: null });
        return true;
      }
      if (bd.gig?.state !== "offer") return false;
      ask(gigOf(bd.gig.id));
      return true;
    },
    /** One by name, from the map. */
    play(id) {
      if (job) stop();
      ask(gigOf(id));
      return true;
    },
    /** X: leave it. */
    leave() {
      if (job) stop();
      else if (fight || waits) {
        fight = waits = null;
        set({ gig: null });
      } else if (bd.gig) {
        turned.push(bd.gig.id);
        set({ gig: null });
      } else return false;
      return true;
    },
    /**
     * One frame of the player's `dt`: the `car` going (vx, vz), what the
     * passes have counted so far, where the
     * player is, whether they can be offered anything (`free`), and whether
     * the workshop's counter is (`open`). And for the streets' own pay: how
     * many cars it has all but touched so far (`shaved`), whether the player
     * is at the wheel of it (`drives`), and the city slowed (`slowed`).
     * `fights`: on foot, another has begun. `without`: whoever of them is not there any more, and offers nothing.
     */
    frame(dt, { car, velocity, count, shaved = 0, drives = false, slowed = false, x, z, free, open = free, without = [], fights = false }) {
      if (!job) paves(dt, { car, velocity, shaved, drives, slowed });
      gone = gone.filter((g) => (g.age += dt) < 0.45);
      if (waits) {
        marks.frame(null, { gone });
        asked += dt;
        if (asked > ASKS) {
          asked = 0;
          begin(waits);
        }
        return;
      }
      if (!job) {
        marks.frame(null, { gone });
        // (Nothing is offered over it.)
        if (fight && !fights && (over += dt) < FOUGHT) return;
        fight = null;
        // Whoever is near, found, and has something not yet done; or, all
        // done, the first they have.
        const theirs = free ? GIGS.filter((g) => mayOffer(g, bd.met, without) && Math.hypot(stopOf(g.stop).at[0] - x, stopOf(g.stop).at[1] - z) < NEAR) : [];
        // (The counter is open right up to the workshop's door, where nothing
        // else is offered.)
        const counts = open && counter(x, z);
        if (!theirs.length && !counts) turned = [];
        const left = theirs.filter((g) => !turned.includes(g.id));
        const id = (left.find((g) => !(g.id in bd.best)) ?? left[0])?.id ?? (counts && !turned.includes("shop") ? "shop" : null);
        // (At speed there is no reading it: whose it is, and no more.)
        const fast = drives && Math.hypot(velocity.x, velocity.z) > CARD[bd.gig?.fast ? 0 : 1];
        if ((bd.gig?.id ?? null) !== id || (id && bd.gig.fast !== fast)) {
          set({ gig: id && { id, state: "offer", fast } });
          if (id && !fast) chimes.play("offer");
        }
        return;
      }
      const { s } = job;
      const fresh = passes === null ? 0 : Math.max(0, count - passes);
      passes = count;
      // (Lost is a chase that was on and is not: whichever way it ended.)
      const chasing = bikers.pursuit.phase === "on";
      const lost = chased && !chasing;
      chased = chasing;
      // (One blow is one, however many frames it takes to land.)
      struck += dt;
      const blow = car.knock > 2.5 && car.hit.closing > HARD && struck > 0.6;
      if (blow) struck = 0;
      if (s.nodes.length && s.state !== "over") nearest(s, car.x, car.z);
      const heard = job.frame(dt, { x: car.x, z: car.z, vx: velocity.x, vz: velocity.z, slip: car.slip, passed: fresh, hit: blow, wrecked: blow && Boolean(car.hit.car), struck: bikers.events.filter((e) => e.what === "strike").length, lost, lifted: stance.left, fast: fast(), soft: car.knock > SOFT && car.hit.closing > SOFT && car.hit.closing <= HARD && Boolean(car.hit.car) });
      for (const what of heard) {
        if (what !== "over") chimes.play(what);
        if (what === "go") {
          set({ gig: { id: s.gig.id, state: "on" } });
        } else if (what === "gate" && s.gig.screens) {
          for (const n of s.nodes.filter((q) => q.done && !q.seen)) {
            n.seen = true;
            takeover?.take(n.x, n.z);
            takeover?.broadcast(n.x, n.z, Math.atan2(velocity.x, velocity.z));
          }
        } else if (what === "gate" && s.gates.length) gone.push({ ...s.gates[s.gate - 1], age: 0 });
        else if (what === "landed" || what === "blown") {
          for (const r of s.rockets.filter((q) => q.done && !q.seen)) {
            r.seen = true;
            for (let i = 0; i < 4; i++) smoke?.puff(r.x + Math.cos(i * 1.6) * 1.5, 0, r.z + Math.sin(i * 1.6) * 1.5, Math.cos(i * 1.6), Math.sin(i * 1.6), 3, 1.5);
            const [dx, dz] = [car.x - r.x, car.z - r.z];
            const far = Math.hypot(dx, dz) || 1;
            if (r.hit) {
              crunch?.hit(0.9);
              if (!reduced) vehicle.push(velocity.x * 0.55 + (dx / far) * 7, velocity.z * 0.55 + (dz / far) * 7);
            }
            if (far < 26) kick(dx / far, dz / far, r.hit ? 1 : 0.6 * (1 - far / 26));
          }
        } else if (what === "over") {
          const { result } = s;
          chimes.play(result.won ? "won" : "failed");
          // (Not Lucy's: that one ends quietly.)
          if (result.won && s.gig.kind !== "cruise") won();
          if (result.pay) chimes.play("coin", 0.75);
          // Every screen there is, and the amber rain.
          if (s.gig.screens && result.won) {
            takeover?.all(car.x, car.z);
            takeover?.broadcast(car.x, car.z, Math.atan2(velocity.x, velocity.z), 6);
          }
          const best = result.won ? bank(s.gig, result) : false;
          if (s.gig.kind === "chase" && !result.won) bikers.hide();
          set({ gig: { id: s.gig.id, state: "over", result: { ...result, best } } });
          emit("gig", { id: s.gig.id, won: result.won });
        }
      }
      // (Asked until they come: they will not while the last two are still
      // leaving, and now and then they leave without a word.)
      if (s.gig.kind === "chase" && s.state === "on" && s.back <= 0 && bikers.pursuit.phase === "off") bikers.call();
      marks.frame(s, { gone, from: rack, car, cars: s.gig.kind === "smash" && s.state !== "over" ? cars(TARGETS) : null });
      // What the picture's figures read, without a render.
      const show = bd.job;
      show.clock = s.state === "count" ? Math.ceil(Math.max(s.clock, 0.001)) : COUNT;
      show.left = Math.max(0, s.left);
      show.points = Math.round(s.points);
      show.chain = s.chain;
      show.alive = s.alive;
      show.gate = s.gate;
      show.gates = s.gates.length || s.nodes.length;
      show.smashed = s.smashed || s.lifts;
      show.soft = s.soft;
      show.over = s.over && s.state === "on";
      show.told = s.told;
      show.nodes = s.state === "over" ? [] : s.nodes;
      show.lives = Math.max(0, s.lives);
      show.wave = s.wave;
      show.far = s.far ?? 0;
      if (s.state === "over") {
        over += dt;
        // (Lucy's ends where the two of them sit.)
        if (s.gig.kind === "cruise" && s.result.won && over > 3.4) {
          stop();
          home();
        } else if (over > STAYS || !free) stop();
      }
    },
    dispose() {
      marks.dispose();
      chimes.dispose();
      job = waits = null;
      set({ gig: null, street: "" });
    },
  };
}
