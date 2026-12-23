// src/braindance/hud/gig-words.js: what a gig's figures are said as.
import { GIG } from "../roam/words";

/** A result: points, knocks or seconds, by what the gig counts. */
export const worth = (gig, value) => (gig.kind === "noise" ? value.toLocaleString("en-US") : gig.kind === "cruise" ? `${value} ${value === 1 ? GIG.knock : GIG.knocks}` : `${value.toFixed(1)} s`);
