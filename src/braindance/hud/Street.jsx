// src/braindance/hud/Street.jsx: what driving well has in the pot, under the
// guide's card: how many in a row, what they are worth so far and what the
// last one was; cracked by a hard hit; then paid, or lost (roam/street.js). The figures are moved in
// an animation frame of their own, without a render.
import React, { useEffect, useRef } from "react";
import { bd, useBd } from "../store";
import { ALIVE } from "../roam/street";
import { GIG, STREET } from "../roam/words";

const money = (n) => `€$ ${n.toLocaleString("en-US")}`;

export default function Street() {
  const { street, chase, gig, roof } = useBd();
  const times = useRef(null);
  const pot = useRef(null);
  const what = useRef(null);
  useEffect(() => {
    if (street !== "on") return undefined;
    let raf = 0;
    let shown = 0;
    const tick = () => {
      // (One frame can still come once it is off the page.)
      if (!times.current) return;
      raf = requestAnimationFrame(tick);
      const p = bd.pot;
      times.current.style.setProperty("--alive", Math.max(0, Math.min(1, p.alive / ALIVE)));
      if (p.chain === shown || !p.chain) return;
      shown = p.chain;
      times.current.firstChild.textContent = `×${p.chain}`;
      pot.current.textContent = money(p.pot);
      what.current.textContent = STREET[p.beat && !p.cracked ? "past" : p.what];
      times.current.parentNode.classList.toggle("is-cracked", p.cracked);
      // (Each one lands: the figure is painted again.)
      times.current.classList.remove("is-new");
      void times.current.offsetWidth;
      times.current.classList.add("is-new");
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [street]);
  if (!street || roof || (gig && gig.state !== "offer")) return null;
  return (
    <div className={`bd-pot is-${street} ${chase ? "is-low" : ""}`} aria-hidden="true">
      {street === "on" && (
        <span ref={times} className="bd-pot-times">
          <b />
        </span>
      )}
      <span className="bd-pot-sum" ref={pot}>{street === "on" ? "" : `${street === "paid" ? "+ " : ""}${money(bd.pot.pot)}`}</span>
      <span className="bd-pot-what" ref={what}>{street === "on" ? "" : street === "paid" && bd.pot.beat ? GIG.best : STREET[street]}</span>
    </div>
  );
}
