// src/front/clock.js: Boston and Seattle under the name on the homepage, each
// with its local time, and the words typed to fail over from one to the
// other. Pure, so it is tested on its own with a fixed clock.

export const CITIES = {
  BOS: { code: "BOS", name: "Boston", region: "us-east-1", zone: "America/New_York" },
  SEA: { code: "SEA", name: "Seattle", region: "us-west-2", zone: "America/Los_Angeles" },
};

const clocks = new Map();

/** The time in `zone` as 24-hour "14:05". */
export function clockIn(zone, date) {
  if (!clocks.has(zone)) clocks.set(zone, new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: zone }));
  const parts = clocks.get(zone).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value ?? "00";
  return `${get("hour")}:${get("minute")}`;
}

/** The sentence a screen reader hears for the line, in the order shown. It
 *  is set once, when the page loads, and is never announced again, so it
 *  says the times are that moment's: "Boston and Seattle. When this page
 *  loaded it was 14:05 in Boston and 11:05 in Seattle." */
export function spoken(order, date) {
  const [a, b] = order.map((code) => CITIES[code]);
  return `${a.name} and ${b.name}. When this page loaded it was ${clockIn(a.zone, date)} in ${a.name} and ${clockIn(b.zone, date)} in ${b.name}.`;
}

/** Milliseconds from `ms` (epoch time) to the start of the next minute. */
export function untilNextMinute(ms) {
  return 60_000 - (ms % 60_000);
}

// What names each city, typed anywhere outside a field. Longest first, so
// "useast1" is read whole.
const NAMES = [
  ["useast1", "BOS"],
  ["uswest2", "SEA"],
  ["useast", "BOS"],
  ["uswest", "SEA"],
  ["bos", "BOS"],
  ["sea", "SEA"],
];
const KEEP = 12;
// Keys that only change what the next key types: they neither add to what
// has been typed nor clear it, so "US-WEST-2" can be typed with Shift.
const MODIFIERS = new Set(["Shift", "CapsLock"]);

/**
 * Adds a key to what has been typed: the last dozen characters, lower case,
 * with spaces and hyphens dropped. Answers the new buffer and the city a
 * name was just completed for, if one was; after a name the buffer starts
 * again, so "us-east-1" names Boston once. Any other key, an arrow, Enter,
 * a full stop, clears what has been typed.
 */
export function typed(buffer, key) {
  if (MODIFIERS.has(key)) return { buffer, city: null };
  if (typeof key !== "string" || !/^[a-z0-9 -]$/i.test(key)) return { buffer: "", city: null };
  if (key === " " || key === "-") return { buffer, city: null };
  const next = (buffer + key.toLowerCase()).slice(-KEEP);
  const hit = NAMES.find(([word]) => next.endsWith(word) && !partOfLonger(next, word));
  return hit ? { buffer: "", city: hit[1] } : { buffer: next, city: null };
}

// How long what has been typed is kept without another key, in ms.
export const FORGET = 2000;

/**
 * One key pressed anywhere on the page, at `time` (ms), as typed() takes it,
 * but forgetting what was typed before a pause of more than FORGET, and
 * taking nothing while `blocked`: while the key goes to a field, or a dialog
 * is open. Answers the new state, { buffer, at }, and the city named, if any.
 */
export function keyed(state, { key, time, blocked = false }) {
  if (blocked) return { state: { buffer: "", at: time }, city: null };
  const buffer = state && time - state.at <= FORGET ? state.buffer : "";
  const r = typed(buffer, key);
  return { state: { buffer: r.buffer, at: time }, city: r.city };
}

/** True while what has been typed may still become a longer name than
 *  `word`: "usea" ends in "sea", but is on its way to "useast". */
function partOfLonger(text, word) {
  return NAMES.some(([other]) => {
    for (let n = word.length + 1; n < other.length; n++) if (text.endsWith(other.slice(0, n))) return true;
    return false;
  });
}

/** What naming `city` does to the order: a failover that puts it first, or
 *  a ping when it already is. */
export function failover(order, city) {
  if (order[0] === city) return { order, kind: "ping" };
  return { order: [city, order[0]], kind: "failover" };
}

/** The order saved for the visit, or Boston first. */
export function readOrder(text) {
  return text === "SEA" ? ["SEA", "BOS"] : ["BOS", "SEA"];
}
