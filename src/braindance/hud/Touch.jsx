// src/braindance/hud/Touch.jsx: what E does to the thing in front of somebody on
// foot, in the story's own strip (story.css, bd-use), and what is said near by.
// Both give way to the story and to a gig (roam/touch.js).
import React from "react";
import { useBd } from "../store";
import { TOUCH } from "../roam/touch-words";

export default function Touch() {
  const { touch, heard, use, said, atlas, gig, card, dark, roof, pad } = useBd();
  if (said || atlas || card || dark || roof) return null;
  return (
    <>
      {touch && !use && !gig && (
        <p className="bd-use" role="status">
          <kbd>{pad ? "X" : "E"}</kbd> {TOUCH.does[touch]}
        </p>
      )}
      {heard && <p className="bd-heard" role="status">{heard}</p>}
    </>
  );
}
