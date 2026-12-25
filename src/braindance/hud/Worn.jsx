// src/braindance/hud/Worn.jsx: the Cyberskeleton on him (roam/heavy.js): his face,
// and how much of what he can take is on him, filling red; "Hold longer" when it
// was let go too soon; and, once he slips, the picture torn at its edges and that
// said, for as long as nobody is at the controls.
import React, { useEffect, useRef } from "react";
import { bd, useBd } from "../store";
import { SLASH } from "../../lib/hand";
import { WORN } from "../roam/words";
import Face from "./Face";
import "./worn.css";

// Torn: [from the edge, how tall, how far in], of the height and the width.
const RAGS = [[0, 9, 7], [9, 5, 3.5], [15, 11, 9], [28, 4, 4], [33, 13, 6.5], [47, 6, 11], [54, 10, 4.5], [65, 5, 8], [71, 12, 5], [84, 7, 10], [92, 8, 6]];

export default function Worn() {
  const { worn, dark, roof } = useBd();
  const root = useRef(null);
  useEffect(() => {
    if (!worn) return undefined;
    let raf = 0;
    const tick = () => {
      if (!root.current) return;
      raf = requestAnimationFrame(tick);
      const { strain } = bd.wornNow;
      root.current.style.setProperty("--strain", strain.toFixed(3));
      root.current.classList.toggle("is-near", strain > 0.66);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [worn]);
  if (!worn || dark || roof === "talk") return null;
  return (
    <div ref={root} className={`bd-worn ${worn.slips ? "is-slipping" : ""}`}>
      {worn.slips && (
        <span className="bd-worn-torn" aria-hidden="true">
          {RAGS.map(([y, h, w], i) => <i key={y} style={{ top: `${y}%`, height: `${h}%`, width: `${w}%`, animationDelay: `${-i * 0.07}s` }} />)}
          {RAGS.map(([y, h, w], i) => <i key={-y - 1} className="is-right" style={{ bottom: `${y}%`, height: `${h}%`, width: `${w}%`, animationDelay: `${-i * 0.09}s` }} />)}
        </span>
      )}
      <span className="bd-worn-him">
        <Face id="david" size={56} />
        <span className="bd-worn-bar" aria-hidden="true"><i /></span>
        <span className="bd-worn-near" aria-hidden="true">{WORN.breathe}</span>
      </span>
      {(worn.slips || worn.short) && (
        <p className="bd-worn-said" role="status" key={worn.slips ? "slips" : "short"}>
          <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true"><path d={SLASH} fillRule="evenodd" /></svg>
          <span>{worn.slips ? WORN.slips : WORN.short}</span>
        </p>
      )}
    </div>
  );
}
