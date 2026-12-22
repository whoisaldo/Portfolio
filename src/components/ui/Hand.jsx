// src/components/ui/Hand.jsx: the page's three drawn shapes.
//
// Flat shapes with torn ends, for a desktop's drawn page (hand.css, which
// also says when: anywhere else none of these is shown). The slash is one
// pull of a dry brush: a body with split ends, three gaps where the paint
// ran out and three streaks beside it.
import React, { useRef } from "react";
import { useInView } from "framer-motion";
import Glitch from "./Glitch";

const SLASH = "M70 39L153 42L236 47L319 41L402 46L485 44L568 45L651 37L734 41L817 40L900 42L958 38L912 52L996 62L930 74L972 88L905 97L1000 112L926 121L948 133L880 142L900 153L817 149L734 144L651 156L568 151L485 158L402 159L319 164L236 162L153 158L70 171L34 150L58 138L4 128L46 116L20 102L52 90L0 74L40 62L26 50ZM560 78L692 75L890 77L791 81L626 82ZM640 118L756 114L930 117L843 122L698 123ZM150 104L226 101L340 103L283 106L188 107ZM770 176L846 172L960 175L903 179L808 180ZM110 184L162 181L240 183L201 186L136 187ZM690 18L774 15L900 17L837 20L732 21Z";
const TORN = "M0 0L1440 0L1440 3L1431 5L1403 4L1394 3L1363 8L1338 11L1286 3L1245 4L1232 6L1219 11L1192 8L1151 7L1130 6L1119 3L1110 7L1099 13L1072 3L1062 13L1034 7L1013 11L993 9L962 8L945 14L910 7L892 4L883 8L828 6L811 4L767 4L734 12L714 11L683 12L665 9L646 3L636 11L601 7L556 5L547 4L512 8L501 7L464 3L417 5L373 13L348 13L313 14L291 5L282 3L239 8L216 6L197 4L169 5L130 8L119 7L108 6L68 5L45 14L31 10L6 5L0 7Z";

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
