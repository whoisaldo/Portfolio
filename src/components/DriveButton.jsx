// src/components/DriveButton.jsx: from the hero straight into the S4.
//
// The braindance's free roam is the best thing here and it was three clicks
// away behind a title and a recording. This goes to /braindance?drive, which
// has neither (src/braindance/Braindance.jsx). Its files start down when the
// button is pointed at or focused, or once the reader has stayed on the hero
// for four seconds on a connection that says it is fast; the page behind has
// the city's own files already. A desktop with graphics only, as free roam is.
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { DRIVE } from "../data/site";
import { useMediaQuery } from "../hooks";
import { hasGpuAcceleration } from "../lib/gpu";
import { unlockAudio } from "../lib/audio";
import { useIntroDone } from "../lib/intro";
import { HAND } from "../lib/hand";
import Panel from "./ui/Panel";

const STILL_MS = 4000;

let asked = null;
/** The braindance's code, the song and the streets' map, once. */
const prepare = () => {
  asked ??= import("../braindance/ahead").then((m) => m.prepareDrive()).catch(() => { asked = null; });
};

/** What the browser says of the connection. One that does not say waits for
 *  the pointer. */
function fast() {
  const c = navigator.connection;
  return Boolean(c) && !c.saveData && c.effectiveType === "4g" && (c.downlink ?? 0) >= 5;
}

/** A road wheel: a tyre, a rim and five spokes. */
function Wheel() {
  return (
    <svg className="hand-wheel" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9.6" fill="none" stroke="currentColor" strokeWidth="4" />
      {[0, 72, 144, 216, 288].map((a) => (
        <path key={a} d="M10.7 11.5L10.2 3.5L13.8 3.5L13.3 11.5Z" fill="currentColor" transform={`rotate(${a} 12 12)`} />
      ))}
      <circle cx="12" cy="12" r="2.6" fill="currentColor" />
    </svg>
  );
}

export default function DriveButton() {
  const desktop = useMediaQuery(HAND);
  const [gpu] = useState(() => hasGpuAcceleration());
  const done = useIntroDone();
  const here = desktop && gpu;

  // Still on the hero for four seconds: any scroll starts the count again.
  useEffect(() => {
    if (!here || !done || asked || !fast()) return undefined;
    let timer = 0;
    const count = () => {
      window.clearTimeout(timer);
      if (window.scrollY < window.innerHeight * 0.5) timer = window.setTimeout(() => !document.hidden && prepare(), STILL_MS);
    };
    count();
    window.addEventListener("scroll", count, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", count);
    };
  }, [here, done]);

  if (!here) return null;
  return (
    <Panel
      as={Link}
      to={DRIVE.to}
      state={{ drive: true }}
      size="sm"
      edge="bg-white"
      fill="bg-white"
      className="hand-btn is-white group"
      innerClassName="inline-flex items-center gap-2.5 px-7 py-3.5 mono-ui font-bold text-ink"
      onPointerEnter={prepare}
      onFocus={prepare}
      onClick={() => unlockAudio()}
    >
      {DRIVE.label}
      <Wheel />
    </Panel>
  );
}
