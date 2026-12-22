// src/components/ui/Hand.jsx: the page's three drawn shapes.
//
// Flat shapes with torn ends, for a desktop's drawn page (hand.css, which
// also says when: anywhere else none of these is shown). The slash is one
// pull of a dry brush: a body with split ends, three gaps where the paint
// ran out and three streaks beside it.
import React, { useRef } from "react";
import { useInView } from "framer-motion";
import Glitch from "./Glitch";
import { SLASH, TORN } from "../../lib/hand";

/** The brush slash, in the section's colour, as wide as what it is behind.
 *  `wet` is the same pull with nothing missing, for a word too small to be
 *  read across the gaps. */
export function Slash({ wet = false }) {
  return (
    <svg className="hand-slash" viewBox={wet ? "0 34 1000 140" : "0 0 1000 200"} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={wet ? SLASH.slice(0, SLASH.indexOf("Z") + 1) : SLASH} fillRule="evenodd" />
    </svg>
  );
}

/** A strip's torn edge: it hangs under the header and stands on the footer. */
export function Torn({ className = "" }) {
  return (
    <svg className={`hand-torn ${className}`} viewBox="0 0 1440 16" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={TORN} />
    </svg>
  );
}

// The slashes already painted this visit: coming back to a section, or to
// the page, finds its slash there.
const painted = new Set();

/** What stands on a slash: painted across, once, as it comes into view. */
export function OnSlash({ id, children }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, margin: "-12% 0px" });
  const before = useRef(painted.has(id));
  if (seen) painted.add(id);
  return (
    <div ref={ref} className={`hand-title ${seen ? "is-in" : ""} ${before.current ? "is-dry" : ""}`}>
      <Slash />
      {children}
    </div>
  );
}

/** A section's number and name on their tag, and its title on the slash. */
export default function SectionTitle({ id, label, children, labelProps = {} }) {
  return (
    <div>
      <p className="on-city hand-tag mono-label text-volt mb-4 focus:outline-none" {...labelProps}>{label}</p>
      <OnSlash id={id}>
        <Glitch as="h2" className="font-display uppercase text-display-1 text-primary block">
          {children}
        </Glitch>
      </OnSlash>
    </div>
  );
}
