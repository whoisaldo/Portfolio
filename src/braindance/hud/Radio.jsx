// src/braindance/hud/Radio.jsx: the car's radio, which is the recording's sound.
import React, { useEffect, useRef, useState } from "react";
import { bd, useBd } from "../store";

const BARS = 14;
const UP = 7000; // ms it says what is on, on the road

export default function Radio({ engineRef }) {
  const state = useBd();
  const ref = useRef(null);
  useEffect(() => {
    const audio = engineRef.current?.audio;
    if (!audio) return undefined;
    const bins = new Uint8Array(256);
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const el = ref.current;
      if (!el || !bd.hud) return;
      audio.spectrum(bins);
      for (let i = 0; i < BARS; i++) {
        const v = audio.playing && bd.radio ? bins[2 + Math.floor(Math.pow(i / BARS, 1.6) * 90)] / 255 : 0.04;
        el.children[i].style.transform = `scaleY(${Math.max(0.06, v).toFixed(3)})`;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [engineRef]);
  // On the road it says what is on as that begins, or changes, and goes.
  const roaming = state.roam !== "off";
  const on = `${roaming} ${state.radio} ${state.muted} ${state.room?.plays?.[0] ?? ""}`;
  const [gone, setGone] = useState(null);
  useEffect(() => {
    if (!roaming) return undefined;
    const timer = window.setTimeout(() => setGone(on), UP);
    return () => window.clearTimeout(timer);
  }, [on, roaming]);
  // (There is a place where nobody is listening to it.)
  if (state.room?.quiet || (roaming && gone === on)) return null;
  return (
    <button
      type="button"
      className={`bd-radio ${state.radio && !state.muted ? "" : "is-off"}`}
      data-bd-ui=""
      aria-pressed={state.radio && !state.muted}
      aria-label={state.muted ? "All sound is off: turn it on" : state.radio ? "Music on: turn it off" : "Music off: turn it on"}
      onClick={() => engineRef.current?.toggleMusic()}
    >
      <div className="bd-radio-bars" ref={ref} aria-hidden="true">
        {Array.from({ length: BARS }, (_, i) => (
          <span key={i} />
        ))}
      </div>
      <div className="bd-radio-text">
        <span className="bd-radio-kicker">{state.muted ? "Sound off · M" : state.radio ? "Radio · M" : "Music off · M"}</span>
        {/* (Some rooms have music of their own: roam/room-sounds.js.) */}
        <span className="bd-radio-title">{state.room?.plays?.[0] ?? "I Really Want to Stay at Your House"}</span>
        <span className="bd-dim">{state.room?.plays?.[1] ?? "Rosa Walton & Hallie Coggins"}</span>
      </div>
    </button>
  );
}
