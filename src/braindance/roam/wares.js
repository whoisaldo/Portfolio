// src/braindance/roam/wares.js: what the gigs' pay buys, at Ali's workshop:
// light under the S4, another colour for its drawn lines, and more of the
// Sandevistan. Its body is never touched. Data, and the one sum there is.
export const WARES = [
  { id: "glow-pink", kind: "glow", name: "Hot pink", value: "#ff2e88", price: 3000 },
  { id: "glow-cyan", kind: "glow", name: "Ice", value: "#27dcf2", price: 3000 },
  { id: "glow-volt", kind: "glow", name: "Volt", value: "#fcee0a", price: 3000 },
  { id: "glow-red", kind: "glow", name: "Arasaka red", value: "#ff2438", price: 5000 },
  { id: "lines-volt", kind: "lines", name: "Volt", value: "#fcee0a", price: 2000 },
  { id: "lines-cyan", kind: "lines", name: "Ice", value: "#27dcf2", price: 2000 },
  { id: "lines-pink", kind: "lines", name: "Hot pink", value: "#ff5fae", price: 2000 },
  { id: "lines-lime", kind: "lines", name: "Rebecca's lime", value: "#7dff2e", price: 3500 },
  { id: "charge-2", kind: "charge", name: "Mark 2", value: 6, line: "6 seconds", price: 8000 },
  { id: "charge-3", kind: "charge", name: "Mark 3", value: 8, line: "8 seconds", price: 16000 },
];
export const SHELVES = [["glow", "Underglow"], ["lines", "Lines"], ["charge", "Sandevistan"]];
const wareOf = (id) => WARES.find((w) => w.id === id) ?? null;

/** What pressing on one does: bought and fitted if it can be paid for, fitted
 *  if it is owned, taken off if it is on. Null if none of that. */
export function trade({ eddies, owned, fitted }, id) {
  const w = wareOf(id);
  if (!w) return null;
  const has = owned.includes(id);
  if (!has && eddies < w.price) return null;
  const on = fitted[w.kind] === id;
  return { eddies: has ? eddies : eddies - w.price, owned: has ? owned : [...owned, id], fitted: { ...fitted, [w.kind]: has && on ? null : id } };
}
/** What is on the car: a colour or nothing, a colour or nothing, seconds. */
export const wearing = (fitted) => ({ glow: wareOf(fitted.glow)?.value ?? null, lines: wareOf(fitted.lines)?.value ?? null, charge: wareOf(fitted.charge)?.value ?? null });
