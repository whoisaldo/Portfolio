// src/braindance/roam/ticket.js: what the money is for: a ticket to the Moon,
// one way, for Lucy. Everything that pays goes toward it (hud/Moon.jsx).
export const TICKET = 50_000;
/** How much of it there is, 0 to 1. */
export const saved = (eddies) => Math.min(1, Math.max(0, eddies / TICKET));
