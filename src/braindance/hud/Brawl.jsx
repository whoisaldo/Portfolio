// src/braindance/hud/Brawl.jsx: a fist fight's figures, low in the middle: the
// player's own bar with what is left of Shift under it, and one short bar for
// each of them, struck through as he goes down. Moved in an animation frame of
// their own, without a render; gone when it is over (roam/brawl.js).
import React, { useEffect, useRef, useState } from "react";
import { bd, useBd } from "../store";
import "./brawl.css";

const KEYS = [["Click", "Punch, three in a row"], ["Right button", "Guard, just in time stuns"], ["Shift", "Slow them"]];

export default function Brawl() {
  const { brawl } = useBd();
  const root = useRef(null);
  const [told, setTold] = useState(false);
  useEffect(() => {
    if (!brawl) return undefined;
    // (The keys the first time, and out of the way after.)
    const hide = window.setTimeout(() => setTold(true), 9000);
    let raf = 0;
    const tick = () => {
      if (!root.current) return;
      raf = requestAnimationFrame(tick);
      const now = bd.brawlNow;
      root.current.style.setProperty("--hp", (now.hp / 100).toFixed(3));
      root.current.style.setProperty("--slow", now.slow.toFixed(3));
      root.current.classList.toggle("is-low", now.hp <= 30);
      root.current.querySelectorAll(".bd-brawl-foe").forEach((el, i) => {
        const f = now.foes[i];
        if (!f) return;
        el.style.setProperty("--hp", f.share.toFixed(3));
        el.classList.toggle("is-down", f.state === "down");
        el.classList.toggle("is-next", f.state === "wind" || f.state === "swing");
        el.classList.toggle("is-stunned", f.state === "stunned");
      });
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(hide);
    };
  }, [brawl]);
  if (!brawl) return null;
  return (
    <div ref={root} className="bd-brawl" role="status" aria-label={`Fighting ${brawl.name}, ${brawl.count}`}>
      {!told && (
        <span className="bd-brawl-keys">
          {KEYS.filter(([k]) => k !== "Shift" || brawl.implant).map(([k, what]) => <span key={k}><kbd>{k}</kbd>{what}</span>)}
        </span>
      )}
      <span className="bd-brawl-who">{brawl.name}</span>
      <span className="bd-brawl-foes" aria-hidden="true">
        {Array.from({ length: brawl.count }, (_, i) => <i key={i} className="bd-brawl-foe" />)}
      </span>
      <span className="bd-brawl-you" aria-hidden="true"><i /></span>
      {brawl.implant && <span className="bd-brawl-slow" aria-hidden="true"><i /></span>}
    </div>
  );
}
