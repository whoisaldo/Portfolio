// src/data/release-notes.js: what "Latest changes" on a product's page takes
// from the snapshot (github.json, written by scripts/github-snapshot.mjs).
// The script checks what it writes, but the page does not lean on that: it
// draws only notes it can read whole, and leaves the section out otherwise,
// so nothing the file holds can make the page throw. Kept apart from
// projects.js so it can be tested without a bundler.

/** True only for a real day written YYYY-MM-DD, the form the page formats. */
const isDay = (date) => {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const t = Date.parse(`${date}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === date;
};

/**
 * A product's latest release and the newest changes in its release notes,
 * from its entry in the snapshot, with the address of all its releases,
 * built from the repository's name the caller writes and not from the
 * snapshot; or null when it has no change to list, or anything the page reads
 * is missing or of another kind: a date that is not a real day, a text that
 * is not a string, one text twice.
 */
export function readableNotes(product, repo) {
  const l = product?.latest;
  const c = product?.changes;
  const latest = l && typeof l === "object" && typeof l.label === "string" && typeof l.url === "string" && typeof l.prerelease === "boolean" && isDay(l.date);
  const changes =
    Array.isArray(c) &&
    c.length > 0 &&
    c.every((x) => x && typeof x === "object" && typeof x.text === "string" && isDay(x.date)) &&
    new Set(c.map((x) => x.text)).size === c.length;
  return latest && changes ? { latest: l, changes: c, all: `https://github.com/${repo}/releases` } : null;
}
