// The story can be played from its beginning to its end: ten chapters called
// what the season's episodes are, every step somewhere there is, everything said
// short enough to be read, and nothing in it that cannot be got past.
import assert from "node:assert/strict";
import test from "node:test";
import { bd, emit, set } from "../src/braindance/store.js";
import { CHAPTERS, CUT, SCRIPT, VOICES, reads } from "../src/braindance/roam/story-script.js";
import { createStory, nameOf, setups } from "../src/braindance/roam/story.js";
import { CAST, STOPS, stopOf } from "../src/braindance/roam/people.js";
import { GIGS, PAY, gigOf } from "../src/braindance/roam/jobs.js";
import { TICKET, saved } from "../src/braindance/roam/ticket.js";
import { PLANS } from "../src/world/inside/plans.js";

const steps = CHAPTERS.flatMap((c) => c.steps);

test("ten chapters, called what the episodes are, in their order", () => {
  assert.deepEqual(CHAPTERS.map((c) => c.title), ["Let You Down", "Like a Boy", "Smooth Criminal", "Lucky You", "All Eyez on Me", "Girl on Fire", "Stronger", "Stay", "Humanity", "My Moon My Man"]);
  assert.equal(new Set(CHAPTERS.map((c) => c.id)).size, 10);
});

test("every step is somewhere there is, and whoever talks has a name", () => {
  for (const s of steps) {
    for (const where of s.do === "light" ? [] : [s.to, s.stop]) if (typeof where === "string") assert.ok(stopOf(where), where);
    if (s.do === "gig") assert.ok(gigOf(s.id), s.id);
    if (s.room) assert.ok(PLANS[s.room], s.room);
    if (s.do === "touch") assert.ok(PLANS[s.room].uses.some((u) => u.id === s.use), `${s.room} ${s.use}`);
    for (const [who, text] of [...(s.lines ?? []), ...(s.over ?? [])]) {
      assert.ok(who in VOICES || CAST.some((c) => c.id === who), who);
      assert.notEqual(nameOf(who), who);
      assert.ok(text.length <= 110 && reads(text) >= 2, text);
    }
    if (s.do === "talk") for (const cut of setups(s.stop, s.lines, s.room, s.use)) assert.ok([...cut.at, ...cut.to, cut.fov, ...cut.go].every(Number.isFinite), s.stop);
  }
  // Whoever talks in a room is the one looked at, unless it is seen its own way.
  assert.equal(setups(null, [["lucy", "x"]], "lucy")[0].fov, PLANS.lucy.shots.find((s) => s.who === "lucy").fov);
  assert.equal(setups(null, [["lucy", "x"]], "moon", "sit")[0].fov, PLANS.moon.shots.find((s) => s.who === "sit").fov);
  // It goes to everybody and everywhere of the first season there is.
  const been = new Set(steps.flatMap((s) => [s.to, s.stop, s.room ? PLANS[s.room].door?.stop : null, s.do === "gig" ? gigOf(s.id).stop : null]));
  for (const s of STOPS) if (!["crossing"].includes(s.id)) assert.ok(been.has(s.id), s.id);
});

test("what it pays and what the jobs in it pay come to the ticket, without going back", () => {
  const jobs = steps.filter((s) => s.do === "gig");
  const lifts = steps.filter((s) => s.do === "lift");
  assert.ok(jobs.length >= 7 && new Set(jobs.map((s) => s.id)).size === jobs.length);
  assert.ok(lifts.every((s) => PLANS[s.room].uses.filter((u) => u.id.startsWith("chip")).length === s.count));
  assert.ok(9 * CUT + jobs.length * PAY.silver + lifts.reduce((sum, s) => sum + s.pays, 0) >= TICKET * 0.9);
  assert.ok(saved(TICKET) === 1 && saved(0) === 0);
  assert.ok(GIGS.length > jobs.length);
});

test("played by somebody who goes where they are told, it ends", () => {
  set({ story: { script: SCRIPT, on: true, chapter: 0, step: 0, done: [] }, met: [], eddies: 0, roam: "drive" });
  const who = { x: 0, z: 0, afoot: false, pace: 0, fast: true, up: false, cut: false, busy: false };
  let led = null;
  let playing = null;
  let won = null;
  let downs = 0;
  let over = false;
  const gigs = { get busy() { return Boolean(playing); }, play(id) { playing = id; return true; }, leave() { playing = null; } };
  const leads = { choose(id) { led = id; who.x = stopOf(id).at[0]; who.z = stopOf(id).at[1]; set({ met: [...new Set([...bd.met, id])] }); }, mark(at) { led = at; [who.x, who.z] = at; }, none() { led = null; }, next() {} };
  const did = [];
  const looked = [];
  const story = createStory({ leads, gigs, chimes: { play() {} }, act: { heavy: () => { assert.ok(!over, "won, it does not begin again"); did.push("heavy"); }, light: (l) => did.push(l), cut: () => { who.cut = true; }, uncut: () => { who.cut = false; }, black: (is) => did.push(is), put: (id) => did.push(id), into() {}, out() {}, see: (what) => looked.push(what), sees: () => looked.length > 0, unsee: () => looked.pop() } });
  story.start();
  let n = 0;
  for (; n < 60_000 && bd.story.on; n++) {
    who.up = steps.length > 0 && bd.task?.stop === "roof";
    if (playing && playing !== won) emit("gig", { id: (won = playing), won: true });
    if (bd.use) {
      story.yes();
      set({ atlas: false });
    }
    if (bd.finale) set({ finale: false });
    // (In at doors and out of them, and hold of what is asked for.)
    const s = CHAPTERS[bd.story.chapter]?.steps[bd.story.step];
    if (s?.do === "enter") who.room = s.room;
    else if ((!s?.room && s?.do !== "say" && !(s?.do === "black" && !s.to)) || s.do === "leave") who.room = null; // (a black picture with nowhere to go leaves one where one is)
    if (s?.do === "touch") {
      assert.equal(who.room, s.room, "it is in the room already");
      emit("touch", { room: s.room, id: s.use });
    }
    if (s?.do === "lift") {
      assert.deepEqual(story.wants, { room: s.room, use: "chips" });
      emit("touch", { room: s.room, id: "chip1" });
    }
    if (s?.do === "crush" && who.room === s.room) {
      assert.ok(did.includes("heavy") || bd.task.goal.endsWith(`0 of ${s.count}`));
      if (did.includes("heavy")) emit("crush", { down: (downs = Math.min(downs + 1, s.count)), of: s.count, done: (over = downs === s.count) });
    }
    story.frame(0.1, who);
  }
  assert.ok(!bd.story.on, `stopped at ${bd.story.chapter}.${bd.story.step}`);
  assert.equal(bd.story.done.length, 10);
  assert.ok(did.includes("day") && did.includes("dusk") && did.includes("night"));
  assert.equal(did.filter((d) => d === true).length, did.filter((d) => d === false).length, "every black picture comes back");
  assert.equal(looked.length, 0, "and whatever was looked at is let go of");
  assert.ok(bd.said === null && led !== undefined);
  // About as long as it takes to say, for all of it.
  assert.ok(n * 0.1 > 240 && n * 0.1 < 1500, `${(n * 0.1).toFixed(0)} s of talk`);
  story.dispose();
});

test("nobody is sent away for want of money, and nobody is given more than the ticket", () => {
  const at = CHAPTERS[9].steps.findIndex((s) => s.do === "pay");
  for (const [had, lent, left] of [[TICKET + 1200, false, 1200], [31_400, true, 0]]) {
    set({ story: { script: SCRIPT, on: true, chapter: 9, step: at, done: [] }, met: [], use: null, eddies: had });
    const gigs = { busy: false, play() { return true; }, leave() {} };
    const story = createStory({ leads: { choose() {}, mark() {}, none() {}, next() {} }, gigs, chimes: { play() {} }, act: { light() {}, cut() {}, uncut() {}, black() {}, put() {}, into() {}, out() {}, see() {}, sees: () => true, unsee() {} } });
    const who = { x: 0, z: 0, afoot: false, pace: 0, fast: false, up: false, cut: false, busy: false, room: null };
    story.start();
    const said = new Set();
    for (let i = 0; i < 400 && !bd.use; i++) {
      story.frame(0.1, who);
      if (bd.said) said.add(bd.said.text);
    }
    assert.equal([...said].some((t) => t.includes("18,600")), lent);
    assert.equal(bd.use.what, "ticket");
    story.yes();
    assert.equal(bd.eddies, left);
    story.dispose();
  }
});

test("what is said on the way stops nobody, and the goal stays up", () => {
  const n = CHAPTERS[0].steps.findIndex((s) => s.over);
  const step = CHAPTERS[0].steps[n];
  set({ story: { script: SCRIPT, on: true, chapter: 0, step: n, done: [] }, met: [step.to], use: null });
  const story = createStory({ leads: { choose() {}, mark() {}, none() {}, next() {} }, gigs: { busy: false, play() { return true; }, leave() {} }, chimes: { play() {} }, act: { light() {}, cut() {}, uncut() {}, black() {}, put() {}, into() {}, out() {}, see() {}, sees: () => true, unsee() {} } });
  const who = { x: 0, z: 0, afoot: false, pace: 20, fast: false, up: false, cut: false, busy: false, room: null };
  story.start();
  const said = new Set();
  for (let i = 0; i < 300; i++) {
    story.frame(0.1, who);
    if (bd.said) said.add(bd.said.text);
  }
  assert.equal(said.size, step.over.length);
  assert.equal(bd.said, null);
  assert.equal(bd.task.goal, step.goal);
  [who.x, who.z] = stopOf(step.to).at;
  who.pace = 0;
  story.frame(0.1, who);
  assert.equal(bd.story.step, n + 1);
  story.dispose();
});

test("what is told over black has a picture, and a camera for every line of it", () => {
  const blacks = CHAPTERS.flatMap((c) => c.steps.filter((s) => s.do === "black"));
  // (Two are left dark: the crash, and the car after Maine.)
  assert.deepEqual(blacks.filter((s) => !s.seen).map((s) => s.lines[0][0]), ["gloria", "david"]);
  for (const { seen, lines } of blacks.filter((s) => s.seen)) {
    const { stop = null, room = null, use = null, shots } = seen;
    assert.ok(room ? PLANS[room] : stopOf(stop), `${room ?? stop} is somewhere`);
    const cuts = setups(stop, lines, room, use, shots);
    assert.equal(cuts.length, lines.length);
    for (const c of cuts) assert.ok([...c.at, ...c.to, ...c.go, c.fov].every(Number.isFinite));
  }
});

test("a picture that is not there yet can still be skipped", () => {
  const step = CHAPTERS[0].steps.findIndex((s) => s.seen);
  set({ story: { script: SCRIPT, on: true, chapter: 0, step, done: [] }, met: [], use: null });
  let up = false;
  const did = [];
  const story = createStory({ leads: { choose() {}, mark() {}, none() {}, next() {} }, gigs: { busy: false, play() { return true; }, leave() {} }, chimes: { play() {} }, act: { light() {}, cut: () => did.push("cut"), uncut() {}, black() {}, put() {}, into() {}, out() {}, see() {}, sees: () => up, unsee: () => did.push("unsee") } });
  const who = { x: 0, z: 0, afoot: false, pace: 0, fast: false, up: false, cut: false, busy: false, room: null };
  story.start();
  for (let i = 0; i < 100; i++) story.frame(0.1, who);
  assert.equal(bd.said, null, "nobody speaks before it is there");
  assert.equal(story.yes(), false);
  assert.ok(story.dark);
  assert.ok(story.skip());
  story.frame(0.1, who);
  assert.equal(bd.story.step, step + 1);
  assert.deepEqual(did, ["unsee"]);
  story.dispose();
});

test("the way on is asked for in every room, and a room with no way out has none", () => {
  const marks = [];
  for (const [chapter, c] of CHAPTERS.entries()) c.steps.forEach((s, step) => {
    for (const room of [null, ...Object.keys(PLANS)]) {
      set({ story: { script: SCRIPT, on: true, chapter, step, done: [] }, met: [], use: null });
      const story = createStory({ leads: { choose() {}, mark: (at) => marks.push(at), none() {}, next() {} }, gigs: { busy: true, play() { return true; }, leave() {} }, chimes: { play() {} }, act: { light() {}, cut() {}, uncut() {}, black() {}, put() {}, into() {}, out() {}, see() {}, sees: () => true, unsee() {} } });
      story.start();
      story.frame(0.01, { x: 0, y: 0, z: 0, yaw: 0, afoot: true, pace: 0, fast: false, up: false, cut: false, busy: true, room });
      story.dispose();
    }
  });
  assert.ok(marks.length > 100 && marks.every((at) => at.every(Number.isFinite)));
});

test("nobody offers a job of their own while Maine is dying, or Lucy is taken", () => {
  const offersIn = (chapter) => CHAPTERS[chapter].steps.some((s, step) => {
    if (s.do !== "go") return false;
    set({ story: { script: SCRIPT, on: true, chapter, step, done: [] }, met: [], use: null });
    const story = createStory({ leads: { choose() {}, mark() {}, none() {}, next() {} }, gigs: { busy: false, play() { return true; }, leave() {} }, chimes: { play() {} }, act: { light() {}, cut() {}, uncut() {}, black() {}, put() {}, into() {}, out() {}, see() {}, sees: () => true, unsee() {} } });
    story.start();
    for (let i = 0; i < 60; i++) story.frame(0.1, { x: 9999, y: 0, z: 9999, yaw: 0, afoot: false, pace: 9, fast: false, up: false, cut: false, busy: true, room: null });
    const is = story.offers;
    story.dispose();
    return is;
  });
  assert.deepEqual(CHAPTERS.map((_, i) => offersIn(i)), [false, false, false, false, true, false, true, true, false, false]);
});

test("sent up on the roof, her door leads there, and she is not in the car as well", () => {
  let seen = 0;
  CHAPTERS.forEach((c, chapter) => c.steps.forEach((s, step) => {
    if (!s.up) return;
    seen++;
    set({ story: { script: SCRIPT, on: true, chapter, step, done: [] }, met: [], use: null });
    const story = createStory({ leads: { choose() {}, mark() {}, none() {}, next() {} }, gigs: { busy: false, play() { return true; }, leave() {} }, chimes: { play() {} }, act: { light() {}, cut() {}, uncut() {}, black() {}, put() {}, into() {}, out() {}, see() {}, sees: () => true, unsee() {} } });
    story.start();
    assert.deepEqual(story.wants, { up: true });
    // (In the last chapter he takes her up there himself.)
    assert.equal(story.alone, chapter !== 9, c.title);
    story.dispose();
  }));
  assert.equal(seen, 3);
});

test("whoever dies in it is not in the street after, and nobody gone has anything to say there", () => {
  const story = createStory({ leads: { choose() {}, mark() {}, none() {}, next() {} }, gigs: { busy: false, play() { return true; }, leave() {} }, chimes: { play() {} }, act: { light() {}, cut() {}, uncut() {}, black() {}, put() {}, into() {}, out() {}, see() {}, sees: () => true, unsee() {} } });
  const goneAt = (chapter, step) => { set({ story: { script: SCRIPT, on: true, chapter, step, done: [] } }); return story.gone; };
  CHAPTERS.forEach((c, i) => c.steps.forEach((s, n) => {
    if (s.do === "talk" && s.stop === "crew") for (const [who] of s.lines) assert.ok(!goneAt(i, n).includes(who), `${who} talks in "${c.title}"`);
  }));
  assert.deepEqual(goneAt(0, 0), []);
  assert.deepEqual(goneAt(4, 0), ["pilar"]);
  assert.deepEqual(goneAt(6, 0), ["pilar", "maine", "dorio"]);
  set({ story: { on: false, chapter: 9, step: 0, done: [] } });
  assert.deepEqual(story.gone, [], "with the story put down they are all there");
  story.dispose();
});

test("a story kept from before its steps were moved goes on from the top of its chapter", () => {
  set({ story: { on: true, chapter: 1, step: 400, done: ["down"] }, met: [], use: null, eddies: 4200 });
  const story = createStory({ leads: { choose() {}, mark() {}, none() {}, next() {} }, gigs: { busy: false, play() { return true; }, leave() {} }, chimes: { play() {} }, act: { light() {}, cut() {}, uncut() {}, black() {}, put() {}, into() {}, out() {}, see() {}, sees: () => true, unsee() {} } });
  story.start();
  assert.deepEqual([bd.story.chapter, bd.story.step, bd.story.done, bd.eddies], [1, 0, ["down"], 4200]);
  assert.equal(bd.card.title, CHAPTERS[1].title);
  story.dispose();
});

test("whatever is done in a room begins again at its door, if somebody walks out or comes back another day", () => {
  for (const c of CHAPTERS) c.steps.forEach((s, i) => {
    if (s.room && !["enter", "leave"].includes(s.do)) assert.ok(c.steps.slice(0, i).some((q) => q.do === "enter" && q.room === s.room), `${c.id} ${i}`);
  });
  const at = CHAPTERS[1].steps.findIndex((s) => s.do === "lift");
  set({ story: { script: SCRIPT, on: true, chapter: 1, step: at, done: [] }, met: [], use: null });
  const gigs = { busy: false, play() { return true; }, leave() {} };
  const leads = { choose() {}, mark() {}, none() {}, next() {} };
  const story = createStory({ leads, gigs, chimes: { play() {} }, act: { light() {}, cut() {}, uncut() {}, black() {}, put() {}, into() {}, out() {}, see() {}, sees: () => true, unsee() {} } });
  const who = { x: 0, z: 0, afoot: true, pace: 0, fast: false, up: false, cut: false, busy: false, room: null };
  story.start();
  story.frame(0.1, who);
  assert.equal(CHAPTERS[1].steps[bd.story.step].do, "enter");
  story.dispose();
});

test("a lost job can be had again from where it was lost, for a while, and then where it was given", () => {
  const step = CHAPTERS[5].steps.findIndex((s) => s.id === "dorio");
  set({ story: { script: SCRIPT, on: true, chapter: 5, step, done: [] }, met: ["crew"], use: null });
  let playing = null;
  const gigs = { get busy() { return Boolean(playing); }, play(id) { playing = id; return true; }, leave() { playing = null; } };
  const story = createStory({ leads: { choose() {}, mark() {}, none() {}, next() {} }, gigs, chimes: { play() {} }, act: { light() {}, cut() {}, uncut() {}, black() {}, put() {}, into() {}, out() {}, see() {}, sees: () => true, unsee() {} } });
  const [x, z] = stopOf("crew").at;
  const far = { x: x + 400, z: z + 300, afoot: false, pace: 20, fast: false, up: false, cut: false, busy: false, room: null };
  story.start();
  emit("gig", { id: "dorio", won: false });
  story.frame(0.1, far);
  playing = null;
  story.frame(0.1, far);
  assert.equal(bd.use?.what, "again", "a long way off, and moving");
  story.frame(0.1, { ...far, room: "flat" });
  assert.equal(bd.use, null, "but not in a room: E is for what is there");
  for (let i = 0; i < 320; i++) story.frame(0.1, far);
  assert.equal(bd.use, null, "nor for ever");
  story.frame(0.1, { ...far, x, z, pace: 0 });
  assert.equal(bd.use?.what, "again", "by her, always");
  story.dispose();
});

test("somebody who loses a job twice may go on without it", () => {
  set({ story: { script: SCRIPT, on: true, chapter: 2, step: CHAPTERS[2].steps.findIndex((s) => s.id === "maine"), done: [] }, met: ["crew"], use: null });
  let playing = null;
  const gigs = { get busy() { return Boolean(playing); }, play(id) { playing = id; return true; }, leave() { playing = null; } };
  const leads = { choose() {}, mark() {}, none() {}, next() {} };
  const story = createStory({ leads, gigs, chimes: { play() {} }, act: { light() {}, cut() {}, uncut() {}, black() {}, put() {}, into() {}, out() {}, see() {}, sees: () => true, unsee() {} } });
  const [x, z] = stopOf("crew").at;
  const who = { x, z, afoot: false, pace: 0, fast: false, up: false, cut: false, busy: false };
  story.start();
  const at = bd.story.step;
  for (let i = 0; i < 2; i++) {
    emit("gig", { id: "maine", won: false });
    story.frame(0.1, who);
    playing = null;
    story.frame(0.1, who);
    assert.equal(bd.use.what, "again");
    assert.equal(bd.use.past, i > 0);
    if (i === 0) story.yes();
  }
  story.pass();
  assert.equal(bd.story.step, at + 1);
  story.dispose();
});

test("Gloria rides home beside him, and nobody else ever sits in her place", () => {
  const n = CHAPTERS[0].steps.findIndex((s) => s.beside);
  assert.equal(CHAPTERS[0].steps[n].beside, "gloria");
  const story = createStory({ leads: { choose() {}, mark() {}, none() {}, next() {} }, gigs: { busy: false, play() { return true; }, leave() {} }, chimes: { play() {} }, act: { light() {}, cut() {}, uncut() {}, black() {}, put() {}, into() {}, out() {}, see() {}, sees: () => true, unsee() {} } });
  set({ story: { script: SCRIPT, on: true, chapter: 0, step: n, done: [] } });
  story.start();
  assert.ok(story.beside === "gloria" && story.alone);
  set({ story: { script: SCRIPT, on: true, chapter: 0, step: n - 1, done: [] } });
  story.start();
  assert.equal(story.beside, null);
  assert.equal(steps.filter((s) => s.beside).length, 1);
  story.dispose();
});
