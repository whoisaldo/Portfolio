// src/braindance/hud/Moon.jsx: the money, and what it is for: a moon that
// fills as the ticket there is saved up for (roam/ticket.js).
import React, { useId } from "react";
import { TICKET, saved } from "../roam/ticket";
import { MOON } from "../roam/words";

const money = (n) => `€$ ${n.toLocaleString("en-US")}`;

/** The moon alone, lit from its foot up as far as `part` (0 to 1). */
export function MoonDisc({ part, size = 40 }) {
  const id = useId();
  const top = 44 - 40 * part;
  return (
    <svg className="bd-moon-disc" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <path d={`M0 ${top} L12 ${top - 1.6 * Math.sin(part * Math.PI)} L24 ${top + 1.4 * Math.sin(part * Math.PI)} L36 ${top - 1.2 * Math.sin(part * Math.PI)} L48 ${top} V48 H0 Z`} />
        </clipPath>
      </defs>
      <circle cx="24" cy="24" r="21" className="is-dark" />
      <g clipPath={`url(#${id})`}>
        <circle cx="24" cy="24" r="21" className="is-lit" />
        <path className="is-mark" d="M14 12h9l4 5-3 6-8 1-5-5zM29 24l7-1 3 5-4 6-7-2zM13 30l6-1 3 5-4 4-6-3z" />
      </g>
      <circle cx="24" cy="24" r="21" className="is-edge" />
    </svg>
  );
}

export default function Moon({ eddies, long = false }) {
  return (
    <span className={`bd-moon ${long ? "is-long" : ""} ${eddies >= TICKET ? "is-full" : ""}`}>
      <MoonDisc part={saved(eddies)} size={long ? 56 : 42} />
      <span className="bd-moon-text">
        <b>{money(eddies)}</b>
        <span>{eddies >= TICKET ? MOON.full : long ? `${MOON.long} ${money(TICKET)}` : `${MOON.of} ${TICKET.toLocaleString("en-US")}`}</span>
      </span>
    </span>
  );
}
