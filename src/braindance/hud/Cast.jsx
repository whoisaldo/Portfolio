// src/braindance/hud/Cast.jsx: a name across the picture, as the show brings
// on somebody new: lettered in ink over a slash of paint, and what they are
// under it (roam/rollcall.js says when).
import React from "react";
import { useBd } from "../store";
import { SLASH } from "../../lib/hand";

export default function Cast() {
  const { cast } = useBd();
  if (!cast) return null;
  return (
    <div className="bd-cast" key={cast.name} role="status">
      <p className="bd-cast-name">
        <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
          <path d={SLASH} fillRule="evenodd" />
        </svg>
        <span>{cast.name}</span>
      </p>
      <p className="bd-cast-line">{cast.line}</p>
    </div>
  );
}
