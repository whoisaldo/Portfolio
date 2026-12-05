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

const dayTime = (date) => Date.parse(`${date}T00:00:00Z`);
const dateOf = (t) => new Date(t).toISOString().slice(0, 10);

/**
 * Each day of the calendar, first to last, as { date, count, level }, or
 * null when the calendar is missing or does not hang together, so the page
 * leaves the section out rather than draw something wrong.
 */
export function readCalendar(calendar) {
  if (!calendar || typeof calendar.counts !== "string" || typeof calendar.levels !== "string") return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(calendar.from ?? "") || Number.isNaN(dayTime(calendar.from))) return null;
  const counts = calendar.counts.split(",").map(Number);
  const levels = [...calendar.levels].map(Number);
  if (counts.length !== levels.length || counts.length < 7) return null;
  if (!counts.every((n) => Number.isInteger(n) && n >= 0) || !levels.every((l) => Number.isInteger(l) && l >= 0 && l <= 4)) return null;
  const start = dayTime(calendar.from);
  if (new Date(start).getUTCDay() !== 0) return null;
  const days = counts.map((count, i) => ({ date: dateOf(start + i * DAY_MS), count, level: levels[i] }));
  if (days.at(-1).date !== calendar.to) return null;
  if (counts.reduce((s, n) => s + n, 0) !== calendar.total) return null;
  return days;
}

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
export function describe(stats) {
  const day = stats.active === 1 ? "day" : "days";
  const busiest = stats.busiest
    ? ` The busiest month was ${monthName(stats.busiest.month)}, with ${formatCount(stats.busiest.count)}.`
    : "";
  return `Contribution calendar for the last year: ${formatCount(stats.total)} contributions on ${formatCount(stats.active)} ${day}.${busiest}`;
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
