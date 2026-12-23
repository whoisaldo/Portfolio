// src/braindance/hud/Brawl.jsx: a fist fight on the picture: who it is, across
// it, as it begins, and what the hands do, once a visit; then low in the
// middle the player's own bar with the Sandevistan's charge under it, and one
// short bar for each of them, struck through as he goes down.
//
// And how the player is: torn red in from the side a blow came from; a red
// edge all round it, with his heart, when there is little left of him; and the
// word for it when he is put down. Moved in an animation frame of their own,
// without a render; gone when it is over (roam/brawl.js).
import React, { useEffect, useRef, useState } from "react";
import { bd, useBd } from "../store";
import { SLASH } from "../../lib/hand";
import { VERTEBRAE, spineLit } from "../roam/dash";
import { BRAWL } from "../roam/words";
import "./brawl.css";

// Which of the keys have been shown: each once a visit (Shift may be a later
// fight's, for whoever has no implant yet).
const told = new Set();

const Slash = () => (
  <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
    <path d={SLASH} fillRule="evenodd" />
  </svg>
);

export default function Brawl() {
  const { brawl, pad } = useBd();
  const root = useRef(null);
  const [keys, setKeys] = useState([]);
  const on = Boolean(brawl);
  const implant = Boolean(brawl?.implant);
  useEffect(() => {
    if (!on) return undefined;
    const fresh = BRAWL.keys.filter(([k]) => !told.has(k) && (k !== "Shift" || implant));
    setKeys(fresh);
    // (Long enough to read and to try, and counted as told only if it was.)
    const hide = window.setTimeout(() => {
      for (const [k] of fresh) told.add(k);
      setKeys([]);
    }, 7000);
    return () => {
      window.clearTimeout(hide);
      if (bd.brawlNow.foes.every((f) => f.state === "down")) for (const [k] of fresh) told.add(k);
    };
  }, [on, implant]);
  useEffect(() => {
    if (!on) return undefined;
    let raf = 0;
    let hurt = 0;
    let until = 0;
    const tick = (t) => {
      const el = root.current;
      if (!el) return;
      raf = requestAnimationFrame(tick);
      const now = bd.brawlNow;
      el.style.setProperty("--hp", (now.hp / 100).toFixed(3));
      el.classList.toggle("is-low", now.hp <= 30);
      el.classList.toggle("is-beat", now.beat);
      el.classList.toggle("is-slow", now.slowed);
      // Two drawings of a blow, and gone.
      if (now.hurt !== hurt) {
        hurt = now.hurt;
        until = t + 240;
        el.dataset.side = now.side > 0.25 ? "right" : now.side < -0.25 ? "left" : "both";
      }
      el.classList.toggle("is-hurt", t < until);
      el.classList.toggle("is-second", t > until - 120);
      const lit = spineLit(now.slow);
      el.querySelectorAll(".bd-brawl-slow i").forEach((s, i) => s.classList.toggle("is-lit", i < lit));
      el.querySelectorAll(".bd-brawl-foe").forEach((f, i) => {
        const foe = now.foes[i];
        if (!foe) return;
        f.style.setProperty("--hp", foe.share.toFixed(3));
        f.classList.toggle("is-down", foe.state === "down");
        f.classList.toggle("is-next", foe.state === "wind" || foe.state === "swing");
        f.classList.toggle("is-stunned", foe.state === "stunned");
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, implant]);
  if (!brawl) return null;
  return (
    <div ref={root} className="bd-brawl" role="status" aria-label={`Fighting ${brawl.name}, ${brawl.count}`}>
      <svg className="bd-brawl-torn" viewBox="0 0 1600 1000" preserveAspectRatio="none" aria-hidden="true">
        <path className="is-left" d="M0 0H210L96 92L268 214L88 306L322 455L74 560L236 700L92 790L190 1000H0Z" />
        <path className="is-right" d="M1600 0H1404L1498 108L1322 236L1520 330L1284 478L1530 604L1376 716L1512 834L1418 1000H1600Z" />
      </svg>
      <svg className="bd-brawl-edge" viewBox="0 0 1600 1000" preserveAspectRatio="none" aria-hidden="true">
        <path fillRule="evenodd" d="M0 0H1600V1000H0ZM30 34L20 210L38 400L22 590L40 760L26 1000H1572L1584 820L1562 640L1580 430L1560 240L1576 30L1240 40L930 22L610 38L300 20Z" />
      </svg>
      {brawl.state === "down" && (
        <p className="bd-brawl-word is-down" key="down"><Slash /><span>{BRAWL.down}</span></p>
      )}
      {brawl.state === "on" && (
        <p className="bd-brawl-word" key="who"><Slash /><span>{brawl.name}</span>{brawl.count > 1 && <b>{BRAWL.more(brawl.count)}</b>}</p>
      )}
      <div className="bd-brawl-low">
        {keys.length > 0 && (
          <span className="bd-brawl-keys">
            {keys.map(([k, button, what]) => <span key={k}><kbd>{pad ? button : k}</kbd>{what}</span>)}
          </span>
        )}
        <span className="bd-brawl-who">{brawl.name}</span>
        <span className="bd-brawl-foes" aria-hidden="true">
          {Array.from({ length: brawl.count }, (_, i) => <i key={i} className="bd-brawl-foe" />)}
        </span>
        <span className="bd-brawl-you" aria-hidden="true"><i /></span>
        {brawl.implant && (
          <span className="bd-brawl-slow" aria-hidden="true">
            <kbd>{pad ? "LB" : "Shift"}</kbd>
            {Array.from({ length: VERTEBRAE }, (_, i) => <i key={i} />)}
          </span>
        )}
      </div>
    </div>
  );
}
