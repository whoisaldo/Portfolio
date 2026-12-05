// src/front/github-year.js: the homepage's year on GitHub, worked out from
// the contribution calendar in src/data/github.json
// (scripts/github-snapshot.mjs writes it). Pure, so it is tested on its own:
// the days, the three numbers, the sentence a screen reader hears, and where
// each square and month name goes at a given width.

const DAY_MS = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const dateOf = (t) => new Date(t).toISOString().slice(0, 10);
/** Midnight UTC of a YYYY-MM-DD date, or NaN for anything that is not a real
 *  day written that way (2026-02-30 included). */
const dayTime = (date) => {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  const t = Date.parse(`${date}T00:00:00Z`);
  return Number.isNaN(t) || dateOf(t) !== date ? NaN : t;
};

// A year as GitHub draws it: from the Sunday of the week a year before its
// last day, so 366 days (a year and the day it ends on) plus the up to six
// days of that first week that come before the year.
export const MIN_DAYS = 366;
export const MAX_DAYS = 373;

/** Midnight UTC of the first day of the year that ends on the day at `end`:
 *  the Sunday of the week holding the same date a year earlier (the first of
 *  March, for a leap day). */
function firstSunday(end) {
  const before = new Date(end);
  before.setUTCFullYear(before.getUTCFullYear() - 1);
  return before.getTime() - before.getUTCDay() * DAY_MS;
}

/**
 * What is wrong with a calendar in the snapshot's form, in a few words, or
 * null when nothing is. The one check for a calendar wherever it is read:
 * scripts/github-snapshot.mjs runs it on a calendar it has just been sent
 * and on the one a saved file holds before writing that again, and the page
 * runs it on the snapshot it was built with.
 *
 * A calendar is whole when it covers a year with no day missing (first the
 * Sunday of the week that holds the day a year before `to`, 366 to 373
 * days, and `to` the last of them), its total is the sum
 * of its days, and each day's level agrees with its count: the empty level
 * for a day with none, one of the four others for a day with some.
 */
export function calendarProblem(calendar) {
  if (!calendar || typeof calendar !== "object") return "not in the snapshot's form";
  const { from, to, total, counts, levels } = calendar;
  if (typeof counts !== "string" || !/^\d+(,\d+)*$/.test(counts)) return "not in the snapshot's form";
  if (typeof levels !== "string" || !/^[0-4]+$/.test(levels)) return "not in the snapshot's form";
  const start = dayTime(from);
  const end = dayTime(to);
  if (Number.isNaN(start) || Number.isNaN(end)) return "not in the snapshot's form";
  const n = counts.split(",").length;
  if (levels.length !== n) return "not in the snapshot's form";
  if (start !== firstSunday(end) || n < MIN_DAYS || n > MAX_DAYS || dateOf(start + (n - 1) * DAY_MS) !== to) {
    return "not a year of days";
  }
  const days = counts.split(",").map(Number);
  if (!days.every(Number.isSafeInteger)) return "not in the snapshot's form";
  if (!Number.isInteger(total) || total !== days.reduce((s, c) => s + c, 0)) return "a total that is not the sum of its days";
  if (days.some((c, i) => (c === 0) !== (levels[i] === "0"))) return "a level that disagrees with its count";
  return null;
}

/**
 * Each day of the calendar, first to last, as { date, count, level }, or
 * null when the calendar is missing or does not hang together (see
 * calendarProblem), so the page leaves the section out rather than draw
 * something wrong.
 */
export function readCalendar(calendar) {
  if (calendarProblem(calendar) !== null) return null;
  const start = dayTime(calendar.from);
  const levels = [...calendar.levels].map(Number);
  return calendar.counts.split(",").map((c, i) => ({ date: dateOf(start + i * DAY_MS), count: Number(c), level: levels[i] }));
}

const longDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
/** "Dec 5, 2026", from "2026-12-05": the site's usual date (src/front/posts.js). */
export const formatDay = (date) => longDate.format(dayTime(date));

/**
 * The year in numbers: every contribution, the days with at least one, the
 * longest run of such days in a row, and the month with the most (the
 * latest, if two tie), as { month: "YYYY-MM", count }.
 */
export function yearStats(days) {
  let total = 0;
  let active = 0;
  let run = 0;
  let longest = 0;
  const months = new Map();
  for (const { date, count } of days) {
    total += count;
    if (count > 0) {
      active++;
      run++;
      longest = Math.max(longest, run);
    } else {
      run = 0;
    }
    const month = date.slice(0, 7);
    months.set(month, (months.get(month) ?? 0) + count);
  }
  let busiest = null;
  for (const [month, count] of months) if (count > 0 && (!busiest || count >= busiest.count)) busiest = { month, count };
  return { total, active, longest, busiest };
}

const number = new Intl.NumberFormat("en-US");
export const formatCount = (n) => number.format(n);

/** "November 2026", from "2026-11". */
export function monthName(month) {
  const [year, m] = month.split("-").map(Number);
  return `${MONTH_NAMES[m - 1]} ${year}`;
}

/** What the calendar says, in one sentence, for a screen reader: it stands
 *  for the whole picture. */
export function describe(stats, to) {
  const day = stats.active === 1 ? "day" : "days";
  const busiest = stats.busiest
    ? ` The busiest month was ${monthName(stats.busiest.month)}, with ${formatCount(stats.busiest.count)}.`
    : "";
  return `Contribution calendar for the twelve months to ${formatDay(to)}: ${formatCount(stats.total)} contributions on ${formatCount(stats.active)} ${day}.${busiest}`;
}

/** What the numbers cover, from the calendar's own last day, which can be
 *  before today when the saved calendar is an old one. */
export function period(to) {
  return `The twelve months to ${formatDay(to)}.`;
}

/** The days as weeks, Sunday first, the way GitHub draws them. The last week
 *  can be short: it ends today. */
export function weeksOf(days) {
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  return weeks;
}

// A square's side and the space between rows, in CSS pixels. The year takes
// the column whole when its squares can be at least FULL_MIN on a side with
// at least COL_GAP between weeks; a narrower column, a phone's, shows the
// most recent weeks that fit at PHONE_CELL instead.
export const ROW_GAP = 3;
const COL_GAP = 2;
const FULL_MIN = 8;
const FULL_MAX = 11;
const PHONE_CELL = 10;
const PHONE_GAP = 3;

/**
 * Where the squares go in a column `width` pixels wide, for `weeks` weeks:
 * how many of the latest weeks are shown, the side of a square, the left
 * edge of each shown week, and the picture's size. Every number is a whole
 * pixel, so every square is drawn sharp and the same size; the weeks are
 * spread so the first starts at 0 and the last ends at the width, which
 * leaves the space between weeks a pixel wider here and there.
 */
export function calendarLayout(width, weeks) {
  const w = Math.max(0, Math.floor(width));
  let cell = Math.min(FULL_MAX, Math.floor((w + COL_GAP) / weeks) - COL_GAP);
  let shown = weeks;
  if (cell < FULL_MIN) {
    cell = PHONE_CELL;
    shown = Math.max(1, Math.min(weeks, Math.floor((w + PHONE_GAP) / (PHONE_CELL + PHONE_GAP))));
  }
  const span = shown > 1 ? (w - cell) / (shown - 1) : 0;
  const x = Array.from({ length: shown }, (_, i) => Math.round(i * span));
  return { shown, cell, x, width: shown > 1 ? w : cell, height: 7 * cell + 6 * ROW_GAP };
}

// Space a month's name needs, in pixels, at the size it is set in, with room
// to spare; a name is left out rather than drawn over the next one.
const LABEL_ROOM = 30;

/**
 * The month names over the shown weeks, as { label, x, end }. A name sits
 * over the first week that starts in its month, as on GitHub; the first
 * week is named too if there is room before the next name. One that would
 * run past the right edge is set flush with it instead (`end`).
 */
export function monthLabels(weeks, x, width) {
  const marks = [];
  weeks.forEach((week, i) => {
    const month = Number(week[0].date.slice(5, 7)) - 1;
    const before = i > 0 ? Number(weeks[i - 1][0].date.slice(5, 7)) - 1 : -1;
    if (month !== before) marks.push({ label: MONTHS[month], x: x[i] });
  });
  return marks
    .filter((mark, i) => i === marks.length - 1 || marks[i + 1].x - mark.x >= LABEL_ROOM)
    .map((mark) => ({ ...mark, end: mark.x + LABEL_ROOM > width }));
}
