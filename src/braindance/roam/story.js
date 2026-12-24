// src/braindance/roam/story.js: the story, played: what the player is to do
// now, who says what to them, and when it goes on (story-script.js is what
// there is of it, hud/Story.jsx what is seen).
//
// One step at a time. Each says of itself when it is over; roam.js gives a
// frame of what the player is doing and does what only it can (`act`: cut the
// picture, put the car somewhere, change the light). Where the story is is
// kept between visits, and the player can put it down and drive about, and
// take it up again from the map.
import { bd, emit, on, set } from "../store.js";
import { keep } from "../journal.js";
import { CHAPTERS, CUT, GONE, SCRIPT, VOICES, lent, lightAt, reads } from "./story-script.js";
import { TICKET } from "./ticket.js";
import { CAST, comesTo, stopOf } from "./people.js";
import { gigOf } from "./jobs.js";
import { CUTS } from "./rooftop.js";
import { PLANS, inRoom } from "../../world/inside/plans.js";
import { HIM } from "../../world/inside/himself-places.js";

const CARD = 4.2; // seconds a chapter's name is up
const DARK = 0.9; // seconds of black before anything is said in it
const AGAIN = 30; // seconds a lost job can be had again from wherever one is
const WON = 4.6; // seconds a won gig's result is left up
// (The step of the second chapter after which it is in him.)
const BUILT = CHAPTERS[1].steps.findIndex((s) => s.do === "boost");
// (And the one of the same at which Lucy has him home.)
const KNOWN = CHAPTERS[1].steps.findIndex((s) => s.do === "enter" && s.room === "lucy");
// (And in the last, the one from which she is beside him again.)
const SAFE = CHAPTERS[9].steps.findIndex((s) => s.do === "go" && s.to === "court");
// (The two of them against the Moon, clear of what they say.)
const OVER = { to: [CUTS[0].to[0], CUTS[0].to[1] - 0.97, CUTS[0].to[2]], fov: 46 };
const NAMES = { ...VOICES, ...Object.fromEntries(CAST.map((c) => [c.id, c.name])), smasher: "Adam Smasher" };
export const nameOf = (who) => NAMES[who] ?? who;

/** The set-ups a talk at a stop, or in a `room`, is seen by, one for each line:
 *  whoever says it, if there is a picture of them there; or everybody; or as
 *  it is `given` (in the room's own metres). Every
 *  second time it is them, right up to their face (`close`, rooftop.js). */
export function setups(stop, lines, room = null, use = null, given = null) {
  const shots = room
    ? PLANS[room].shots.map((s) => ({ ...s, at: inRoom(room, s.at), to: inRoom(room, s.to) }))
    : stop === "roof"
    ? CUTS.slice(0, 3).map((c, i) => ({ ...c, who: [null, "pair", "along"][i], ...(i === 0 && OVER) }))
    : stopOf(stop).shots;
  // (Some of it is seen its own way: driving, or sat at the edge of the Moon.)
  const here = (p) => (room ? inRoom(room, p) : p);
  const own = given?.map((s) => ({ ...s, at: here(s.at), to: here(s.to) })) ?? (room && use ? shots.filter((s) => s.who === use) : []);
  const wide = shots.findLast((s) => s.who === null) ?? shots[0];
  const him = HIM[room ?? stop];
  const seen = {};
  return lines.map(([who], i) => {
    const roof = !room && stop === "roof";
    const s = own.length ? own[i % own.length]
      : roof ? shots[i === 0 ? 0 : i === lines.length - 1 && i > 1 ? 2 : 1]
      : who === "david" && him ? { at: here(him.cam), to: here(him.look ?? [him.at[0], him.at[1] + 1.55, him.at[2]]), fov: him.fov }
      : shots.find((q) => q.who === who) ?? wide;
    seen[who] = (seen[who] ?? 0) + 1;
    const close = s.close ? who : !own.length && s !== wide && (roof ? i > 1 && i < lines.length - 1 : seen[who] % 2 === 0) ? who : null;
    const [ax, , az] = s.at;
    const [bx, , bz] = s.to;
    const far = Math.hypot(bx - ax, bz - az) || 1;
    const by = Math.min(0.3, far * 0.07);
    return { name: `${room ?? stop}-${i}`, at: s.at, to: s.to, fov: s.fov, close, over: 7, go: s.go ?? [((bx - ax) / far) * by, 0.01, ((bz - az) / far) * by] };
  });
}

export function createStory({ leads, gigs, brawl = null, chimes, act }) {
  let step = null; // the one now
  let t = 0; // seconds into it
  let line = 0;
  let clock = 0; // seconds of this line
  let held = 0; // whatever else it counts
  let shows = false; // there is a picture to what is said over black
  let fell = false; // a gig was lost, a fight was
  let falls = 0; // and how often
  let lost = 0; // seconds since
  let owed = 0; // what there was too little of for the ticket
  let shut = false; // `use` has been done, the shop opened
  let fresh = false; // whoever it goes to had not been met when it began
  let detour = null; // a stop the player asked to be led to meanwhile
  let card = 0;
  let busy = false; // a gig was on a frame ago
  let room = null; // the one the player was in a frame ago
  const heard = [];
  const off = [on("gig", (e) => heard.push(["gig", e])), on("touch", (e) => heard.push(["touch", e])), on("brawl", (e) => heard.push(["brawl", e])), on("crush", (e) => heard.push(["crush", e]))];

  const save = (patch) => keep({ story: { ...bd.story, ...patch } });
  const chapter = () => CHAPTERS[bd.story.chapter] ?? null;
  const said = (row, call) => set({ said: row && { who: row[0], name: nameOf(row[0]), text: row[1], call: Boolean(call), n: line } });
  /** Where a step is: a stop, or a place of its own. */
  const placeOf = (s) => {
    if (s.room) {
      const { door, from, exit, uses, at: [, floor] } = PLANS[s.room];
      // (Where one only wakes up there is no way to.)
      if (s.auto || (s.do === "leave" && !exit)) return { stop: null };
      // (Gone into from another room: by what is in that one, or its door.)
      if (s.do === "enter" && !door) {
        if (room !== from) return placeOf({ do: "enter", room: from });
        const [x, y, z] = inRoom(from, PLANS[from].uses.find((u) => u.enter === s.room).at);
        return { stop: null, at: [x, z], high: y + 0.4, own: true };
      }
      if (s.do === "enter") return { stop: stopOf(door.stop), at: door.at, high: 3.4, own: true };
      if (["fight", "lift", "crush"].includes(s.do)) return { stop: null, at: [PLANS[s.room].at[0], PLANS[s.room].at[2]], high: floor + 1.7, own: true };
      const at = inRoom(s.room, s.do === "touch" ? uses.find((u) => u.id === s.use).at : [exit.at[0], 1.7, exit.at[1]]);
      return { stop: null, at: [at[0], at[2]], high: at[1] + (s.do === "touch" ? 0.3 : 0.2) + floor, own: true };
    }
    const to = s.to ?? s.stop;
    if (typeof to === "string") return { stop: stopOf(to), at: s.at ?? stopOf(to).at, high: stopOf(to).high };
    return { stop: null, near: 14, high: 4, ...(to ?? { at: s.at }) };
  };
  const task = (s) => {
    if (!s?.goal) return set({ task: null });
    const p = s.do === "gig" ? { stop: stopOf(gigOf(s.id).stop) } : placeOf(s);
    set({ task: { goal: s.count && s.do !== "fight" ? `${s.goal}: ${held} of ${s.count}` : s.goal, stop: p.stop?.id ?? null, face: s.face ?? null, key: `${bd.story.chapter}-${bd.story.step}`, hint: ["lift", "crush"].includes(s.do) ? PLANS[s.room].hint : null } });
  };
  const lead = () => {
    if (!step || detour) return;
    // (Out of the room first, if it is not in here.)
    const p = !step.goal && step.do !== "gig" ? null : room && step.room !== room && PLANS[step.room]?.from !== room ? placeOf({ do: "leave", room }) : step.do === "gig" ? placeOf({ to: gigOf(step.id).stop }) : step.goal && !["lift", "crush"].includes(step.do) ? placeOf(step) : null;
    if (!p?.at) return leads.none();
    if (p.stop && !step.at && !p.own) leads.choose(p.stop.id);
    else leads.mark(p.at, p.high);
  };
  const begin = () => {
    step = chapter()?.steps[bd.story.step] ?? null;
    t = clock = held = line = 0;
    fell = shut = false;
    falls = owed = lost = 0;
    fresh = typeof step?.to === "string" && !bd.met.includes(step.to);
    heard.length = 0;
    said(null);
    set({ use: null });
    task(step);
    lead();
    if (step?.do === "light") act.light(step.to);
    if (step?.do === "gig" && !gigs.play(step.id)) fell = true;
    if (step?.do === "black") act.black(true);
    if (step?.seen) act.see(step.seen);
    if (step?.sound) chimes.play(step.sound);
    if (step?.do === "ending") set({ finale: true });
  };
  const open = () => {
    const c = chapter();
    if (!c) return;
    card = CARD;
    set({ card: { n: bd.story.chapter + 1, title: c.title, line: c.line } });
    chimes.play("chapter");
    begin();
  };
  /** Whatever the story has the picture for, it is the player's again. */
  const letGo = () => {
    if (step?.do === "talk" || shows) act.uncut();
    if (step?.do === "black" && !shows) act.black(false);
    if (step?.seen) act.unsee();
    shows = false;
  };
  const next = () => {
    const c = chapter();
    if (step?.to && step.do === "black") act.put(step.to);
    letGo();
    said(null);
    if (bd.story.step + 1 < c.steps.length) {
      save({ step: bd.story.step + 1 });
      begin();
      return;
    }
    // A chapter is over: what it pays, and the next one.
    const done = bd.story.done.includes(c.id) ? bd.story.done : [...bd.story.done, c.id];
    const last = bd.story.chapter + 1 >= CHAPTERS.length;
    keep({ eddies: bd.eddies + (done === bd.story.done || last ? 0 : CUT), story: { ...bd.story, done, chapter: last ? bd.story.chapter : bd.story.chapter + 1, step: 0, on: !last } });
    emit("chapter", c.id);
    if (last) {
      step = null;
      set({ task: null });
      leads.next();
    } else open();
  };

  /** How much longer a line is up for whoever asked for that; or until E is
   *  pressed, where E is what goes on. */
  const holds = () => ({ long: 1.7, wait: step.do === "talk" || step.do === "black" ? Infinity : 1.7 })[bd.settings.lines] ?? 1;

  /** The lines of a step: true when they have all been said. */
  const speak = (dt, lines, call) => {
    if (card > 0) return false; // (not across the chapter's own name)
    if (clock === 0) {
      said(lines[line], call);
      chimes.play(call && line === 0 ? "ring" : "line");
    }
    clock += dt;
    if (clock < reads(lines[line][1]) * holds()) return false;
    clock = 0;
    line += 1;
    return line >= lines.length;
  };

  const STEPS = {
    light: () => true,
    say: (dt) => speak(dt, step.lines, step.call),
    talk: (dt, who) => {
      if (!who.cut) {
        // (Not while the picture is somebody else's.)
        if (who.busy && !(step.stop === "roof" && who.up)) return false;
        act.cut({ cuts: setups(step.stop, step.lines, step.room, step.use), least: 0, at() { return this.cuts[Math.min(line, this.cuts.length - 1)]; } }, step.stop);
      }
      return speak(dt, step.lines);
    },
    // (Some of it has a picture: once there is one, it is not black.)
    black: (dt) => {
      if (t <= DARK) return false;
      if (step.seen && !shows && clock !== Infinity) {
        if (!act.sees()) return false;
        const { stop = null, room: place = null, use = null, shots } = step.seen;
        act.cut({ cuts: setups(stop, step.lines, place, use, shots), least: 0, at() { return this.cuts[Math.min(line, this.cuts.length - 1)]; } }, stop);
        shows = true;
        act.black(false);
      }
      return speak(dt, step.lines);
    },
    go: (dt, who) => {
      if ((who.busy && !step.up) || gigs.busy) return false;
      // (What is said on the way, once under way.)
      if (step.over && line < step.over.length && t > 2.5) speak(dt, step.over, step.call);
      else if (step.over && line >= step.over.length && bd.said) said(null);
      const p = placeOf(step);
      const far = Math.hypot(p.at[0] - who.x, p.at[1] - who.z);
      // (The two of them are named first, the first time up there.)
      if (step.up) return who.up && bd.met.includes("roof");
      if (!p.stop) return far < p.near;
      // (Somebody not met before is met first: leads.js finds them.)
      if (!bd.met.includes(p.stop.id)) return false;
      if (fresh) return true;
      if (p.stop.reach[0] === 0) return far < 40;
      return comesTo(p.stop, far, { afoot: who.afoot, pace: who.pace, led: true });
    },
    gig: (dt, who) => {
      for (const [kind, e] of heard) if (kind === "gig" && e.id === step.id) {
        if (e.won) held = 0.001;
        else {
          fell = true;
          falls += 1;
          lost = 0;
        }
      }
      heard.length = 0;
      if (held > 0) {
        held += dt;
        if (held > WON) gigs.leave();
        return held > WON && !gigs.busy;
      }
      // Lost, or left: again from wherever that was, for as long as it takes to
      // want to (a job puts the car at its own start); after that at whoever's
      // it is, so that E is for doors again meanwhile.
      if (fell && !gigs.busy && !who.busy) {
        lost += dt;
        const p = placeOf({ to: gigOf(step.id).stop });
        const by = Math.hypot(p.at[0] - who.x, p.at[1] - who.z) < 30 && who.pace < 3;
        offer(!who.room && (by || lost < AGAIN), ["again"]);
      } else if (!gigs.busy && !who.busy && t > 1) fell = true;
      return false;
    },
    fight: (dt, who) => {
      if (!brawl) return true;
      for (const [kind, e] of heard) if (kind === "brawl" && e.who === step.who && e.state !== "begin") {
        if (e.state === "won" || step.lose) {
          held = 1;
          brawl.stop();
        }
      }
      heard.length = 0;
      if (held > 0) return true;
      if (brawl.on || who.busy) return false;
      const p = placeOf(step);
      if (Math.hypot(p.at[0] - who.x, p.at[1] - who.z) > 40) {
        offer(false);
        return false;
      }
      // (Out of the car: nobody fights from a seat.)
      if (!who.afoot) {
        offer(who.pace < 3, ["out"]);
        bd.lead.halt = who.pace >= 3;
      } else {
        offer(false);
        // (Before them, wherever they stand; or round the corner of where they
        // look, if there is no floor there. Twice a second till there is.)
        held -= dt;
        if (held > -0.5) return false;
        held = 0;
        for (const turn of [0, 0.7, -0.7, 1.5, -1.5, 3.1]) {
          const at = [who.x + Math.sin(who.yaw + turn) * 3.2, who.z + Math.cos(who.yaw + turn) * 3.2];
          if (brawl.start({ who: step.who, count: step.count, at, y: who.y, implant: bd.story.chapter > 1 || (bd.story.chapter === 1 && bd.story.step > BUILT) })) break;
        }
      }
      return false;
    },
    use: (dt, who) => {
      const p = placeOf(step);
      const near = Math.hypot(p.at[0] - who.x, p.at[1] - who.z) < Math.max(12, (p.stop?.reach[0] ?? 0) + 4);
      offer(near && !who.busy && who.pace < 6, [step.what]);
      bd.lead.halt = near && !who.afoot && who.pace >= 6;
      return shut;
    },
    // (Through its door; something in it taken hold of; and out again.)
    enter: (dt, who) => {
      if (step.auto && who.room !== step.room && !who.busy) act.into(step.room);
      return who.room === step.room && !who.busy;
    },
    leave: (dt, who) => !who.room && !who.busy,
    touch: (dt, who) => {
      for (const [kind, e] of heard) if (kind === "touch" && e.room === step.room && e.id === step.use) shut = true;
      heard.length = 0;
      // (What is said on the way: each when one has come so far, `past`; and one
      // that has been overtaken gives way to the next.)
      if (step.over) {
        const z = who.room === step.room ? who.z - PLANS[step.room].at[2] : Infinity;
        const due = step.past ? step.past.filter((v) => z < v).length : t > 1.5 ? step.over.length : 0;
        if (clock > 0 && due > line + 1) {
          clock = 0;
          line = due - 1;
        }
        if (!shut && line < due) speak(dt, step.over);
        else if (clock === 0 && bd.said) said(null);
      }
      return shut && !who.busy;
    },
    lift: (dt, who) => {
      for (const [kind, e] of heard) if (kind === "touch" && e.room === step.room && e.id.startsWith("chip")) {
        held += 1;
        chimes.play("gate");
        task(step);
      }
      heard.length = 0;
      if (held < step.count || who.busy) return false;
      keep({ eddies: bd.eddies + step.pays });
      chimes.play("won");
      return true;
    },
    // (The Cyberskeleton: all of them, down.)
    crush: (dt, who) => {
      if (who.busy || who.room !== step.room) return false;
      for (const [kind, e] of heard) if (kind === "crush") {
        held = e.down;
        shut ||= e.done;
        if (!shut) task(step);
      }
      heard.length = 0;
      // (After what was heard: won, it does not begin again.)
      if (!shut) act.heavy();
      const due = step.past.filter((n) => held >= n).length;
      if (clock > 0 && due > line + 1) {
        clock = 0;
        line = due - 1;
      }
      if (line < due) speak(dt, step.over);
      else if (clock === 0 && bd.said) said(null);
      // (The last of the dust.)
      if (shut) lost += dt;
      return lost > 2.4;
    },
    boost: (dt, who) => {
      if (who.fast) held += dt;
      return held >= step.for;
    },
    shop: (dt, who) => {
      // (The city waits while it is open, and so does this. Not from the roof.)
      if (!shut) offer(!bd.atlas && !who.busy, ["shop"]);
      return shut && !bd.atlas;
    },
    pay: (dt, who) => {
      if (shut) return true;
      if (who.busy) return false;
      if (bd.eddies < TICKET) {
        owed ||= TICKET - bd.eddies;
        if (speak(dt, lent(owed), true)) {
          said(null);
          keep({ eddies: TICKET });
        }
        return false;
      }
      offer(!who.busy, ["ticket"]);
      return shut;
    },
    ending: () => !bd.finale,
  };
  /** What E does here, said on the picture; or nothing. */
  const offer = (is, [what] = []) => {
    const want = is ? what : null;
    if ((bd.use?.what ?? null) !== want) {
      // (Whoever has lost it twice may go on without.)
      set({ use: want && { what: want, past: want === "again" && falls > 1 } });
      if (want) chimes.play("offer");
    }
  };

  return {
    get on() {
      return bd.story.on;
    },
    /** The picture is the story's: somebody is talking. */
    get talking() {
      return bd.story.on && (step?.do === "talk" || shows);
    },
    get dark() {
      return bd.story.on && step?.do === "black" && !shows;
    },
    /** Where David is to be seen, talking with them (himself-places.js), or null. */
    get with() {
      const { use, room: in_, stop: by } = step?.seen ?? step ?? {};
      if (!this.talking || use) return null;
      const place = in_ ?? by;
      return HIM[place] && (step.lines.some(([who]) => who === "david") || HIM[place].when?.includes(bd.story.chapter)) ? place : null;
    },
    /** The stop that may be found just now, null for any, or "" for none. */
    get only() {
      if (!bd.story.on) return null;
      if (detour) return detour;
      const to = step?.do === "go" ? step.to : step?.do === "enter" && !step.auto ? (PLANS[step.room].door ?? PLANS[PLANS[step.room].from].door).stop : null;
      return typeof to === "string" ? to : "";
    },
    /** Whether anybody offers a job of their own meanwhile: not while the
     *  player is still finding out what this is, nor while Maine is
     *  dying, nor once Lucy is taken. */
    get offers() {
      return !bd.story.on || (card <= 0 && [4, 6, 7].includes(bd.story.chapter) && step?.do === "go");
    },
    /** The room the step is in, and what of it it asks for ({ room, use }),
     *  or null. */
    get wants() {
      // (Up on the roof: her door is under it, and leads there meanwhile.)
      if (bd.story.on && !detour && step?.up) return { up: true };
      if (bd.story.on && step?.do === "enter" && PLANS[step.room].from) return { room: PLANS[step.room].from, use: PLANS[PLANS[step.room].from].uses.find((u) => u.enter === step.room).id };
      return bd.story.on && step?.room ? { room: step.room, use: step.do === "lift" ? "chips" : step.do === "crush" ? "crush" : step.use ?? null } : null;
    },
    /** Whether David drives by himself: before he knows Lucy, and while she
     *  is Arasaka's; and when she is up on her roof already. */
    get alone() {
      const { on: is, chapter: c, step: n } = bd.story;
      return is && (c < 1 || (c === 1 && n < KNOWN) || (c === 7 && n >= CHAPTERS[7].steps.length - 1) || c === 8 || (c === 9 && n < SAFE) || (c !== 9 && Boolean(CHAPTERS[c]?.steps[n]?.up)));
    },
    /** Who else sits beside him (heroes-car.js), or null. */
    get beside() {
      return (bd.story.on && step?.beside) || null;
    },
    /** Who of the crew is not in the street now. */
    get gone() {
      const { on: is, chapter: c, step: n } = bd.story;
      return is ? GONE.filter(([, in_, whole]) => c > in_ || (c === in_ && (whole || n >= CHAPTERS[in_].steps.findIndex((s) => s.do === "black")))).map(([who]) => who) : [];
    },
    /** Whether Adam Smasher may come. */
    get smasher() {
      return !bd.story.on || detour === "court" || (step?.do === "go" && step.to === "court");
    },
    /** Free roam begins: where it was left, or at the beginning. */
    start() {
      detour = null;
      if (!bd.story.on) return;
      // (Kept from before the steps were moved: from the top of its chapter.)
      if (bd.story.script !== SCRIPT) save({ script: SCRIPT, step: 0 });
      act.light(lightAt(bd.story.chapter, bd.story.step));
      if (bd.story.step === 0) open();
      else begin();
    },
    /** Led where it leads: after a gig, or a look at the map. */
    lead,
    /** Put down, or taken up again. */
    set(is) {
      if (bd.story.on === is) return;
      save({ on: is });
      detour = null;
      if (is) begin();
      else {
        letGo();
        step = null;
        said(null);
        set({ task: null, use: null, card: null });
        leads.next();
      }
    },
    /** A chapter, from its beginning. */
    play(n) {
      letGo();
      detour = null;
      save({ on: true, chapter: n, step: 0 });
      act.light(lightAt(n, 0));
      open();
    },
    /** The player would first go to `id`. */
    detour(id) {
      if (!bd.story.on) return;
      detour = id;
      const { title } = stopOf(id);
      set({ task: { goal: title, stop: id, face: null, key: `to-${id}` } });
    },
    /** Come to somebody that was: back to it. */
    found(id) {
      if (detour !== id) return;
      detour = null;
      task(step);
      lead();
    },
    /** E, or whatever says yes. True if it was the story's to have. */
    yes() {
      if (!bd.story.on || detour) return false;
      if (step?.do === "talk" || (step?.do === "black" && t > DARK && (shows || !step.seen))) {
        // (The chapter's name first, if that is still up.)
        if (card > 0) card = 0.001;
        else clock = Infinity;
        return true;
      }
      const what = bd.use?.what;
      if (!what) return false;
      set({ use: null });
      if (what === "again") {
        fell = false;
        t = 0;
        if (!gigs.play(step.id)) fell = true;
      } else if (what === "out") act.out();
      else if (what === "shop") {
        shut = true;
        set({ atlas: "shop" });
      }
      else {
        if (what === "ticket") keep({ eddies: Math.max(0, bd.eddies - TICKET) });
        chimes.play("won");
        shut = true;
      }
      return true;
    },
    /** On without it: a job that will not be won. */
    pass() {
      if (!bd.story.on || !step) return;
      if (gigs.busy) gigs.leave();
      next();
    },
    /** All of what is being said, skipped. */
    skip() {
      if (!bd.story.on || !["talk", "black"].includes(step?.do)) return false;
      line = step.lines.length - 1;
      clock = Infinity;
      return true;
    },
    /**
     * One frame of `dt`. `who`: where the player is (x, y, z) and the way they
     * look (yaw), whether on foot,
     * their pace, whether the Sandevistan is on (`fast`), whether they are up
     * on the roof (`up`), whether the picture is somebody else's (`busy`) and
     * whether it is this story's (`cut`).
     */
    frame(dt, who) {
      if (card > 0) {
        card -= dt;
        if (card <= 0) set({ card: null });
      }
      if (dt > 0) bd.lead.halt = false;
      if (!bd.story.on || !step || detour || dt <= 0) return;
      t += dt;
      // (A gig leads its own way, and hands it back.)
      const now = who.room ?? null;
      if ((busy && !gigs.busy) || room !== now) {
        room = now;
        lead();
      }
      busy = gigs.busy;
      // (Gone out of a room there was more to do in, or here again from
      // another day: in at its door first.)
      if (step.room && now !== step.room && !["enter", "leave"].includes(step.do) && !who.busy) {
        const back = chapter().steps.findLastIndex((s, i) => i < bd.story.step && s.do === "enter" && s.room === step.room);
        letGo();
        save({ step: back });
        begin();
        return;
      }
      if (STEPS[step.do](dt, who)) next();
    },
    dispose() {
      for (const stop of off) stop();
      set({ said: null, task: null, use: null, card: null });
    },
  };
}
