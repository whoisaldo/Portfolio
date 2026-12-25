// The homepage's story (src/front/story.js): where the page is scrolled to,
// as what the car is doing.
import test from "node:test";
import assert from "node:assert/strict";
import { CHAPTERS, abreast, around, chapterAt, driven, empty, flight, follow, lowered, placeOf, stateAt, stepAt, stepsOf } from "../src/front/story.js";

const NAMES = Object.keys(CHAPTERS);
const VIEW = 900;
// A page: each chapter one window tall, or three and held. The road is as
// long as teardown.css makes it for its seven stops.
const heights = NAMES.map((name) => (name === "work" ? 5.63 : CHAPTERS[name].keys.length > 1 ? 3 : 1) * VIEW);
const tops = heights.map((_, i) => heights.slice(0, i).reduce((a, b) => a + b, 0));
const END = tops.at(-1) + heights.at(-1) - VIEW;
const boxesAt = (y) => heights.map((height, i) => ({ top: tops[i] - y, height }));

test("one number all the way down: it only grows, from 0 to the number of steps", () => {
  const steps = stepsOf(boxesAt(0), VIEW);
  let last = -1;
  for (let y = 0; y <= END; y += 7) {
    const place = placeOf(boxesAt(y), VIEW);
    assert.ok(place >= last, `at ${y}`);
    last = place;
  }
  assert.equal(placeOf(boxesAt(0), VIEW), 0);
  assert.ok(Math.abs(placeOf(boxesAt(END), VIEW) - steps.length) < 1e-9);
});

test("the steps alternate as the page does: in, held, in, held", () => {
  const steps = stepsOf(boxesAt(0), VIEW);
  assert.deepEqual(steps[0], { kind: "enter", i: 1 }, "the first chapter is only there");
  assert.deepEqual(steps[1], { kind: "hold", i: 1 });
  assert.equal(stepAt(steps, steps.length + 3).t, 1, "past the end is the end");
});

test("nothing jumps: a few pixels of scroll move every number a little", () => {
  const steps = stepsOf(boxesAt(0), VIEW);
  const spans = { az: 260, el: 60, d: 12, roll: 14, yaw4: 60, yaw6: 110 };
  let last = null;
  for (let y = 0; y <= END; y += 3) {
    const s = stateAt(NAMES, steps, placeOf(boxesAt(y), VIEW));
    if (last) for (const [key, value] of Object.entries(s)) {
      if (typeof value !== "number") continue;
      assert.ok(Number.isFinite(value), `${key} at ${y}`);
      assert.ok(Math.abs(value - last[key]) <= (spans[key] ?? 9) * 0.02, `${key} at ${y}: ${last[key]} to ${value}`);
    }
    last = s;
  }
});

test("each product's own panel lands, and only that one", () => {
  ["eternal-monitor", "clawtrate", "sideband"].forEach((name, i) => {
    const s = chapterAt(name, 1);
    assert.deepEqual([s.s0, s.s1, s.s2], [0, 1, 2].map((k) => (k === i ? 1 : 0)), name);
    assert.equal(s.away, 0, "the car is there for it to leave");
  });
});

test("both cars open the page and both close it, the S4 whole and the headlights on", () => {
  for (const tall of [false, true])
    for (const s of [chapterAt("hero", 0, tall), chapterAt("end", 1, tall)]) {
      assert.equal(s.burst, 0);
      assert.equal(s.away, 0);
      assert.equal(s.six % 2, 1, "the S6 is parked");
      assert.ok(Math.abs(s.x4 - s.x6) > 1.5, "and not in the S4");
    }
  assert.equal(chapterAt("hero", 0).lamps, 0);
  assert.equal(chapterAt("end", 1).lamps, 1);
  assert.equal(chapterAt("parts", 1).burst, 1);
});

test("the photographs, the writing and the way on from it have nothing drawn over them", () => {
  const steps = stepsOf(boxesAt(0), VIEW);
  const top = (name) => tops[NAMES.indexOf(name)];
  for (const [from, to] of [[top("real"), top("city") - VIEW], [top("shop"), top("open")]])
    for (let y = from; y <= to; y += 11) assert.ok(empty(stateAt(NAMES, steps, placeOf(boxesAt(y), VIEW))), `at ${y}`);
  assert.ok(!empty(chapterAt("work", 0.5)));
  assert.ok(!empty(chapterAt("link", 0)));
});

test("the S6 only ever goes forwards, and is there for its own chapters", () => {
  const steps = stepsOf(boxesAt(0), VIEW);
  let last = 0;
  for (let y = 0; y <= END; y += 7) {
    const { six } = stateAt(NAMES, steps, placeOf(boxesAt(y), VIEW));
    assert.ok(six >= last, `at ${y}`);
    last = six;
  }
  for (const name of ["hero", "work", "link"]) assert.equal(driven(chapterAt(name, 1).six), 0, name);
  for (const name of ["parts", "eternal-monitor", "clawtrate", "sideband"]) assert.ok(!around(chapterAt(name, 1).six), name);
  assert.equal(driven(2), -15);
  assert.ok(driven(1.999) > 14.9);
});

test("the photographs are flown through in order, and the last fills the window", () => {
  const N = 14;
  const COVER = 2.6;
  for (let i = 0; i < N; i++) {
    let last = 0;
    for (let p = 0; p <= 1; p += 0.005) {
      const { scale, shown } = flight(i, N, p, COVER);
      assert.ok(Number.isFinite(scale) && scale > 0 && shown >= 0 && shown <= 1, `${i} at ${p}`);
      assert.ok(scale >= last - 1e-9, `${i} only ever comes nearer`);
      last = scale;
      if (i < N - 1 && shown > 0) assert.ok(scale > flight(i + 1, N, p, COVER).scale, "the nearer one is larger");
    }
    if (i < N - 1) assert.equal(flight(i, N, 1, COVER).shown, 0, `${i} is past by the end`);
  }
  for (let i = 0; i < N; i++) assert.equal(flight(i, N, 0, COVER).shown, 0, "nothing is over the title as it opens");
  assert.equal(flight(0, N, 0.1, COVER).shown, 1, "and the first is not long coming");
  assert.ok(Math.abs(flight(N - 1, N, 1, COVER).scale - COVER) < 1e-9);
  assert.equal(flight(N - 1, N, 1, COVER).shown, 1);
});

test("a photograph asked for is brought to its own size, in full view", () => {
  const N = 14;
  for (const cover of [2.6, 4.4])
    for (let i = 0; i < N - 1; i++) {
      const { scale, shown } = flight(i, N, abreast(i, N, cover), cover);
      assert.ok(Math.abs(scale - 1) < 1e-9 && shown === 1, `${i}`);
    }
  assert.equal(abreast(N - 1, N, 2.6), 1);
});

test("Virtual Link takes the S6 down within its chapter, and leaves time either side", () => {
  assert.equal(lowered(0), 0);
  assert.equal(lowered(0.1), 0);
  assert.equal(lowered(0.7), 1);
  assert.ok(lowered(0.4) > 0.3 && lowered(0.4) < 0.7);
});

test("nothing drives up from behind the camera for the last chapter", () => {
  const steps = stepsOf(boxesAt(0), VIEW);
  for (let y = tops[NAMES.indexOf("open")]; y <= END; y += 9) {
    const s = stateAt(NAMES, steps, placeOf(boxesAt(y), VIEW));
    if (s.away < 0.98) assert.equal(s.roll, 0, `at ${y}`);
  }
});

test("the S4 is on the street from behind, whole and lit by it, and drives off as the page leaves", () => {
  for (const p of [0, 0.5, 1]) {
    const s = chapterAt("city", p);
    assert.deepEqual([s.burst, s.away, s.roll, s.az % 360, s.cut], [0, 0, 0, 180, 1]);
  }
  const steps = [{ kind: "hold", i: 0 }, { kind: "enter", i: 1 }];
  assert.equal(stateAt(["city", "shop"], steps, 0.1).ground, "volt");
  assert.equal(stateAt(["city", "shop"], steps, 0.9).ground, "city");
  assert.ok(stateAt(["city", "shop"], steps, 1.5).roll > 4);
  assert.equal(chapterAt("real", 1).az, chapterAt("city", 0).az, "it is already facing the right way");
});

test("following settles, never overshoots, and a long jump does not replay the page", () => {
  let at = 0;
  for (let i = 0; i < 200; i++) {
    const next = follow(at, 1, 16);
    assert.ok(next >= at && next <= 1);
    at = next;
  }
  assert.equal(at, 1);
  assert.ok(follow(0, 12, 16) > 11, "lands from close by");
  assert.ok(follow(12, 0, 16) < 1);
});

test("every ground is one of the site's three", () => {
  for (const [name, { ground }] of Object.entries(CHAPTERS)) assert.ok(["volt", "bone", "ink"].includes(ground), name);
});
