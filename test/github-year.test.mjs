// test/github-year.test.mjs: the homepage's year on GitHub, from a made-up
// contribution calendar. Every count here is invented.
import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarLayout, calendarProblem, describe, formatDay, monthLabels, period, readCalendar, weeksOf, yearStats } from "../src/front/github-year.js";

const DAY_MS = 86_400_000;

/** A calendar in the snapshot's form: `n` days from `from`, the i-th with
 *  count(i). */
function calendar({ from = "2025-11-30", n = 371, count = (i) => (i % 4 === 0 ? 0 : i % 9) } = {}) {
  const counts = Array.from({ length: n }, (_, i) => count(i));
  const start = Date.parse(`${from}T00:00:00Z`);
  return {
    from,
    to: new Date(start + (n - 1) * DAY_MS).toISOString().slice(0, 10),
    total: counts.reduce((s, c) => s + c, 0),
    counts: counts.join(","),
    levels: counts.map((c) => (c === 0 ? 0 : Math.min(4, Math.ceil(c / 3)))).join(""),
  };
}

test("a calendar reads as its days, each with its date, count and level", () => {
  const days = readCalendar(calendar());
  assert.equal(days.length, 371);
  assert.deepEqual(days[0], { date: "2025-11-30", count: 0, level: 0 });
  assert.deepEqual(days[1], { date: "2025-12-01", count: 1, level: 1 });
  assert.equal(days.at(-1).date, "2026-12-05");
});

test("a calendar that is missing or does not hang together reads as nothing, so the section is left out", () => {
  assert.equal(readCalendar(undefined), null);
  assert.equal(readCalendar({}), null);
  const good = calendar();
  assert.equal(readCalendar({ ...good, total: good.total + 1 }), null);
  assert.equal(readCalendar({ ...good, to: "2026-12-06" }), null);
  assert.equal(readCalendar({ ...good, levels: good.levels.slice(1) }), null);
  assert.equal(readCalendar({ ...good, levels: `5${good.levels.slice(1)}` }), null);
  assert.equal(readCalendar({ ...good, counts: `-1,${good.counts.slice(2)}` }), null);
  assert.equal(readCalendar(calendar({ from: "2025-12-01" })), null);
});

test("a calendar must span a whole year from a Sunday, add up, and give each day the level its count calls for", () => {
  assert.equal(calendarProblem(calendar()), null);
  assert.equal(calendarProblem(calendar({ n: 366 })), null);
  // The longest year: a leap day in it, and the day a year before its last
  // a Saturday, so six days of the first week come before the year.
  assert.equal(calendarProblem(calendar({ from: "2023-02-26", n: 373 })), null);
  assert.equal(calendarProblem(calendar({ n: 365 })), "not a year of days");
  assert.equal(calendarProblem(calendar({ n: 374 })), "not a year of days");
  // Seven days of nothing, each at the brightest level.
  const bright = { from: "2026-11-29", to: "2026-12-05", total: 0, counts: Array(7).fill(0).join(","), levels: "4444444" };
  assert.notEqual(calendarProblem(bright), null);
  assert.equal(readCalendar(bright), null);
  // A whole year with that one fault.
  const good = calendar();
  const zero = good.counts.split(",").indexOf("0");
  const lit = { ...good, levels: good.levels.slice(0, zero) + "4" + good.levels.slice(zero + 1) };
  assert.equal(calendarProblem(lit), "a level that disagrees with its count");
  const some = good.counts.split(",").findIndex((c) => c !== "0");
  const dark = { ...good, levels: good.levels.slice(0, some) + "0" + good.levels.slice(some + 1) };
  assert.equal(calendarProblem(dark), "a level that disagrees with its count");
  assert.equal(calendarProblem({ ...good, total: good.total - 1 }), "a total that is not the sum of its days");
  assert.equal(calendarProblem({ ...good, total: String(good.total) }), "a total that is not the sum of its days");
  assert.equal(calendarProblem({ ...good, from: "2025-02-30" }), "not in the snapshot's form");
  assert.equal(calendarProblem(null), "not in the snapshot's form");
});

test("a calendar starts on the Sunday of the week that holds the day a year before its last", () => {
  // The reviewer's case: 366 days from a Sunday, ending March 4, 2024. The
  // year to that day starts with the week of March 4, 2023, a Saturday,
  // so on February 26; a start a week later leaves that week out.
  const late = calendar({ from: "2023-03-05", n: 366 });
  assert.equal(late.to, "2024-03-04");
  assert.equal(calendarProblem(late), "not a year of days");
  assert.equal(readCalendar(late), null);
  const whole = calendar({ from: "2023-02-26", n: 373 });
  assert.equal(whole.to, "2024-03-04");
  assert.equal(calendarProblem(whole), null);
  // A week early, ending the same day, is more than the year.
  assert.equal(calendarProblem(calendar({ from: "2025-11-23", n: 378 })), "not a year of days");
  // A Sunday's year starts on the Sunday a year before.
  assert.equal(calendarProblem(calendar({ from: "2025-12-07", n: 366 })), null);
  assert.equal(calendarProblem(calendar({ from: "2025-11-30", n: 373 })), "not a year of days");
  // The year to a leap day starts with the week of March 1 a year before.
  assert.equal(calendar({ from: "2027-02-28", n: 367 }).to, "2028-02-29");
  assert.equal(calendarProblem(calendar({ from: "2027-02-28", n: 367 })), null);
});

test("the three numbers: every contribution, the days with one, and the longest run of days in a row", () => {
  // Week one: 3 on Monday to Wednesday. Then a run of ten days from day 9
  // to day 18 that crosses a week. Then single days, and the last two days
  // of the year busy, which is a run that is still going.
  const busy = new Set([1, 2, 3, ...Array.from({ length: 10 }, (_, i) => 9 + i), 40, 60, 369, 370]);
  const days = readCalendar(calendar({ count: (i) => (busy.has(i) ? 2 : 0) }));
  const stats = yearStats(days);
  assert.equal(stats.total, busy.size * 2);
  assert.equal(stats.active, busy.size);
  assert.equal(stats.longest, 10);
});

test("a run that ends the year counts, and an empty year has no run and no busiest month", () => {
  const days = readCalendar(calendar({ count: (i) => (i >= 300 ? 1 : 0) }));
  assert.equal(yearStats(days).longest, 71);
  const none = yearStats(readCalendar(calendar({ count: () => 0 })));
  assert.deepEqual(none, { total: 0, active: 0, longest: 0, busiest: null });
});

test("the busiest month is the one with the most contributions; a tie goes to the later", () => {
  // 2026-03-01 is day 91, 2026-04-01 is day 122, 2026-05-01 is day 152.
  const days = readCalendar(calendar({ count: (i) => (i === 95 ? 30 : i === 130 ? 25 : i === 131 ? 15 : i === 160 ? 7 : 0) }));
  assert.deepEqual(yearStats(days).busiest, { month: "2026-04", count: 40 });
  const tied = readCalendar(calendar({ count: (i) => (i === 95 ? 40 : i === 130 ? 40 : 0) }));
  assert.deepEqual(yearStats(tied).busiest, { month: "2026-04", count: 40 });
});

test("a screen reader hears the period to the calendar's last day, the total, the days and the busiest month", () => {
  assert.equal(
    describe({ total: 10747, active: 199, longest: 30, busiest: { month: "2026-11", count: 5400 } }, "2026-12-05"),
    "Contribution calendar for the twelve months to Dec 5, 2026: 10,747 contributions on 199 days. The busiest month was November 2026, with 5,400.",
  );
  assert.equal(describe({ total: 0, active: 0, longest: 0, busiest: null }, "2026-11-28"), "Contribution calendar for the twelve months to Nov 28, 2026: 0 contributions on 0 days.");
});

test("the period is named by the calendar's own last day, in the site's date format", () => {
  assert.equal(period("2026-12-05"), "The twelve months to Dec 5, 2026.");
  // A saved calendar that ends on an earlier day says so.
  assert.equal(period(calendar({ n: 364 + 2 }).to), "The twelve months to Nov 30, 2026.");
  assert.equal(formatDay("2027-01-01"), "Jan 1, 2027");
});

test("weeks start on Sunday and the last one ends today", () => {
  const weeks = weeksOf(readCalendar(calendar({ n: 367 })));
  assert.equal(weeks.length, 53);
  assert.ok(weeks.slice(0, -1).every((w) => w.length === 7));
  assert.equal(weeks.at(-1).length, 3);
  assert.ok(weeks.every((w) => new Date(`${w[0].date}T00:00:00Z`).getUTCDay() === 0));
});

/** Every square is a whole pixel wide, the same width, in order, at least
 *  `gap` apart, the first at 0 and the last flush with the width. */
function assertSharp(l, width, gap) {
  assert.ok(Number.isInteger(l.cell));
  assert.ok(l.x.every(Number.isInteger));
  assert.equal(l.x[0], 0);
  assert.equal(l.x.at(-1) + l.cell, Math.floor(width));
  for (let i = 1; i < l.x.length; i++) assert.ok(l.x[i] - l.x[i - 1] - l.cell >= gap, `gap at ${i}`);
  assert.equal(l.height, 7 * l.cell + 6 * 3);
}

test("on a desktop the whole year fits the column, squares whole pixels and flush at both ends", () => {
  for (const width of [624, 600, 560, 528.5]) {
    const l = calendarLayout(width, 53);
    assert.equal(l.shown, 53, `at ${width}`);
    assert.ok(l.cell >= 8 && l.cell <= 11);
    assertSharp(l, width, 2);
  }
  assert.equal(calendarLayout(624, 53).cell, 9);
  assert.equal(calendarLayout(624, 54).shown, 54);
});

test("on a phone the latest weeks that fit are shown, at a size that can be read", () => {
  for (const [width, shown] of [[350, 27], [280, 21], [520, 40]]) {
    const l = calendarLayout(width, 53);
    assert.equal(l.shown, shown, `at ${width}`);
    assert.equal(l.cell, 10);
    assertSharp(l, width, 3);
  }
});

test("month names sit over the first week of their month and never run into each other or past the edge", () => {
  const weeks = weeksOf(readCalendar(calendar()));
  const full = calendarLayout(624, weeks.length);
  const marks = monthLabels(weeks, full.x, full.width);
  // The first week starts on 30 November and December's first Sunday is the
  // 7th, a week later: no room to name November, so December comes first.
  assert.deepEqual(marks[0], { label: "Dec", x: full.x[1], end: false });
  assert.deepEqual(marks.map((m) => m.label).slice(0, 3), ["Dec", "Jan", "Feb"]);
  for (let i = 1; i < marks.length; i++) assert.ok(marks[i].x - marks[i - 1].x >= 30);
  // A phone's 21 weeks, cut so a month begins in the last week shown.
  const cut = weeks.slice(-21);
  const phone = calendarLayout(280, weeks.length);
  const end = monthLabels(cut, phone.x, phone.width);
  assert.ok(end.every((m) => m.end === (m.x + 30 > phone.width)));
});

test("a month that starts in the last week shown is set flush with the right edge", () => {
  // From 2025-12-07 the 53rd week starts on 2026-12-06, the first Sunday of December.
  const weeks = weeksOf(readCalendar(calendar({ from: "2025-12-07", n: 366 })));
  const l = calendarLayout(624, weeks.length);
  const marks = monthLabels(weeks, l.x, l.width);
  assert.deepEqual(marks.at(-1), { label: "Dec", x: l.x.at(-1), end: true });
  assert.ok(marks.slice(0, -1).every((m) => !m.end));
});
