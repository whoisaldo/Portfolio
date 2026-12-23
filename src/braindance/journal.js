// src/braindance/journal.js: what has been found, kept between visits.
//
// The clues scanned and the achievements earned live in localStorage, so a
// second visit picks up where the first left off and the journal shows it.
// Nothing else is stored, and nothing leaves the browser.
import { ACHIEVEMENTS, CLUES } from "../data/braindance.js";
import { bd, emit, set, toast } from "./store.js";

const KEY = "aly.braindance.v1";
// The story, not begun.
const STORY = { on: true, chapter: 0, step: 0, done: [] };

function read() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
    return { found: Array.isArray(raw.found) ? raw.found : [], unlocked: Array.isArray(raw.unlocked) ? raw.unlocked : [], met: Array.isArray(raw.met) ? raw.met : [], best: raw.best && typeof raw.best === "object" ? raw.best : {}, eddies: Number(raw.eddies) || 0, record: Number(raw.record) || 0, owned: Array.isArray(raw.owned) ? raw.owned : [], fitted: raw.fitted && typeof raw.fitted === "object" ? raw.fitted : {}, story: raw.story && Array.isArray(raw.story.done) ? { ...STORY, ...raw.story } : STORY };
  } catch {
    return { found: [], unlocked: [], met: [], best: {}, eddies: 0, record: 0, owned: [], fitted: {}, story: STORY };
  }
}

function write() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ found: bd.found, unlocked: bd.unlocked, met: bd.met, best: bd.best, eddies: bd.eddies, record: bd.record, owned: bd.owned, fitted: bd.fitted, story: bd.story }));
  } catch {
    // Private mode: the journal lasts the visit.
  }
}

export function loadJournal() {
  const { found, unlocked, met, best, eddies, record, owned, fitted, story } = read();
  const known = new Set(CLUES.map((c) => c.id));
  set({ found: found.filter((id) => known.has(id)), unlocked, met, best, eddies, record, owned, fitted, story });
}

export function forgetJournal() {
  set({ found: [], unlocked: [], met: [], best: {}, eddies: 0, record: 0, owned: [], fitted: {}, story: STORY });
  write();
}

export function unlock(id) {
  if (bd.unlocked.includes(id)) return false;
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  if (!a) return false;
  set({ unlocked: [...bd.unlocked, id] });
  write();
  toast("achievement", a.title, a.line, 5200);
  emit("achievement", id);
  return true;
}

/** Somebody (or somewhere) of the guide's was found. */
export function markMet(id) {
  if (bd.met.includes(id)) return false;
  set({ met: [...bd.met, id] });
  write();
  return true;
}

/** Something was bought, put on or taken off (roam/wares.js, trade). */
export function keep(after) {
  set(after);
  write();
}

/** A gig was won: what it paid, and whether it was the best yet. */
export function bank(gig, { value, medal, pay }) {
  const was = bd.best[gig.id];
  const better = !was || (gig.kind === "noise" ? value > was.value : value < was.value);
  set({ eddies: bd.eddies + pay, ...(better && { best: { ...bd.best, [gig.id]: { value, medal } } }) });
  write();
  return better;
}

const GROUPS = {
  gigs: ["sideband", "exerly-fitness", "eternal-exchange", "moops-bookstore", "eternal-monitor", "eternal-rich-presence", "face-analytics", "signature-cuts"],
  corpo: ["philips-zero-touch", "pinnatec-auto", "pawtograder", "aws-cloudformation", "top-choice-realty", "robert-defalco-realty", "northeastern"],
  gearhead: ["face", "wheels", "rear", "bmw", "exhaust", "intake", "tune", "brakes"],
};

/** A clue was scanned: remember it, and see what that completes. */
export function markFound(id) {
  if (bd.found.includes(id)) return false;
  const found = [...bd.found, id];
  set({ found });
  write();
  for (const [ach, ids] of Object.entries(GROUPS)) {
    if (ids.every((x) => found.includes(x))) unlock(ach);
  }
  if (id === "couple") unlock("edgerunner");
  if (id === "koi") unlock("koi");
  if (id === "tag") unlock("tag");
  if (id === "morse") unlock("morse");
  if (CLUES.filter((c) => !c.secret).every((c) => found.includes(c.id))) unlock("fullsync");
  return true;
}
