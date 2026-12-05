// src/front/pull-title.js: how the homepage's Open source list sets a pull
// request on one line. Pure, so it is tested on its own.

// The kinds a conventional commit title starts with.
const KINDS = new Set(["feat", "fix", "docs", "test", "tests", "chore", "refactor", "perf", "build", "ci", "style", "revert"]);
const CONVENTIONAL = /^([a-z]+)(?:\(([^()\s][^()]*)\))?!?:\s+(\S.*)$/i;
// A ticket code: letters, a dash, a number and an optional letter (CW-17b).
const TICKET = /^([A-Z][A-Z0-9]*-\d+[a-z]?):\s+(\S.*)$/;

/**
 * A title's prefix, read as a kind, and the words after it. A conventional
 * prefix such as `fix(web):` gives { kind: "fix", scope: "web" }, a ticket
 * code such as `CW-17b:` gives { kind: "CW-17b", scope: null }, and in both
 * `text` is the rest of the title exactly as written. A title with no prefix
 * it knows is all `text`, with `kind` null.
 */
export function splitTitle(title) {
  const t = String(title ?? "");
  const c = CONVENTIONAL.exec(t);
  if (c && KINDS.has(c[1].toLowerCase())) return { kind: c[1], scope: c[2] ?? null, text: c[3] };
  const k = TICKET.exec(t);
  if (k) return { kind: k[1], scope: null, text: k[2] };
  return { kind: null, scope: null, text: t };
}

/** The kind as the list shows it: a conventional type and scope joined by
 *  a middle dot ("fix · web"), the type alone without a scope, a ticket code
 *  as itself, and nothing for a title with no prefix. */
export function kindLabel({ kind, scope }) {
  if (!kind) return "";
  return scope ? `${kind} · ${scope}` : kind;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A YYYY-MM-DD day as "Nov 25", with the year ("Nov 25, 2025") when it is
 *  not the year of `now`. */
export function shortDate(iso, now = new Date()) {
  const [y, m, d] = String(iso).split("-").map(Number);
  if (!y || !m || !d) return String(iso);
  const day = `${MONTHS[m - 1]} ${d}`;
  return y === now.getFullYear() ? day : `${day}, ${y}`;
}

/** How many of a list show before "Show all": the newest five. */
export const FIRST = 5;
