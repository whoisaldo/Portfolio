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

/** The sentence a screen reader hears for the line, in the order shown:
 *  "Boston and Seattle. 14:05 in Boston, 11:05 in Seattle." */
export function spoken(order, date) {
  const [a, b] = order.map((code) => CITIES[code]);
  return `${a.name} and ${b.name}. ${clockIn(a.zone, date)} in ${a.name}, ${clockIn(b.zone, date)} in ${b.name}.`;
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

/**
 * Adds a key to what has been typed: the last dozen characters, lower case,
 * with spaces and hyphens dropped. Answers the new buffer and the city a
 * name was just completed for, if one was; after a name the buffer starts
 * again, so "us-east-1" names Boston once.
 */
export function typed(buffer, key) {
  if (typeof key !== "string" || key.length !== 1) return { buffer, city: null };
  if (key === " " || key === "-") return { buffer, city: null };
  const next = (buffer + key.toLowerCase()).slice(-KEEP);
  const hit = NAMES.find(([word]) => next.endsWith(word) && !partOfLonger(next, word));
  return hit ? { buffer: "", city: hit[1] } : { buffer: next, city: null };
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
