// src/braindance/hud/Shop.jsx: the counter at Ali's workshop: what the gigs'
// pay buys for the S4 (roam/wares.js). E opens it there, and so does the city's
// map from anywhere; the city waits meanwhile, with the car in the picture so
// that what is tried on is seen.
import React, { useEffect, useRef } from "react";
import { set, useBd } from "../store";
import { SHELVES, WARES } from "../roam/wares";
import { SHOP } from "../roam/words";

const money = (n) => `€$ ${n.toLocaleString("en-US")}`;

export default function Shop({ engineRef }) {
  const state = useBd();
  const panel = useRef(null);
  const open = state.atlas === "shop" && state.roam !== "off";
  useEffect(() => {
    if (open) panel.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [open]);
  if (!open) return null;
  return (
    <div className="bd-shop" data-bd-ui="" role="dialog" aria-modal="true" aria-label={SHOP.title} ref={panel}>
      <header>
        <h2>{SHOP.title}</h2>
        <p>{money(state.eddies)}</p>
      </header>
      {SHELVES.map(([kind, name]) => (
        <section key={kind}>
          <h3>{name}</h3>
          <div>
            {WARES.filter((w) => w.kind === kind).map((w) => {
              const has = state.owned.includes(w.id);
              const on = state.fitted[kind] === w.id;
              const short = !has && state.eddies < w.price;
              return (
                <button key={w.id} type="button" aria-pressed={on} disabled={short} className={`${on ? "is-on" : ""} ${has ? "is-owned" : ""}`} onClick={() => engineRef.current?.roam?.buy(w.id)}>
                  {kind !== "charge" && <i style={{ background: w.value }} aria-hidden="true" />}
                  <span>{w.name}</span>
                  <b>{on ? SHOP.fitted : has ? SHOP.owned : money(w.price)}</b>
                  {w.line && <small>{w.line}</small>}
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <footer>
        <span>{SHOP.earn}</span>
        <button type="button" onClick={() => set({ atlas: false })}>
          <kbd>{state.pad ? "View" : "Tab"}</kbd> {SHOP.close}
        </button>
      </footer>
    </div>
  );
}
