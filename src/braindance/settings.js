// src/braindance/settings.js: how the player likes it (hud/Menu.jsx sets it),
// kept between visits beside what they have found (journal.js). The volume and
// whether there is sound at all are the whole site's own (src/lib/audio.js).
//
//   music    the radio, on or off (M)
//   mouse    how far a look goes for the same push, 0.4 to 2.5
//   invert   up is down
//   picture  "full", or "fast": fewer pixels, for a card that wants them
//   lines    how long what is said stays up: "normal", "long", or "wait" for E
//   keys     whether the strip says what the keys do
import { bd, set } from "./store.js";

const KEY = "aly.play.v1";
const DEFAULTS = bd.settings;
export const MOUSE = [0.4, 2.5];
export const CHOICES = { picture: ["full", "fast"], lines: ["normal", "long", "wait"] };
/** The share of its pixels each picture has. */
export const SHARPNESS = { full: 1, fast: 0.72 };

/** Only what there is, each of its own kind. */
export function tidy(raw) {
  const out = { ...DEFAULTS };
  for (const [key, value] of Object.entries(raw ?? {})) {
    if (!(key in DEFAULTS)) continue;
    if (key === "mouse") {
      if (Number.isFinite(value)) out.mouse = Math.min(MOUSE[1], Math.max(MOUSE[0], value));
    } else if (key in CHOICES) {
      if (CHOICES[key].includes(value)) out[key] = value;
    } else if (typeof value === "boolean") out[key] = value;
  }
  return out;
}

export function loadSettings() {
  let raw = null;
  try {
    raw = JSON.parse(localStorage.getItem(KEY));
  } catch {
    // Nothing kept, or nothing that can be read.
  }
  set({ settings: tidy(raw) });
}

export function setSetting(key, value) {
  const settings = tidy({ ...bd.settings, [key]: value });
  set({ settings });
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Private mode: it lasts the visit.
  }
}
