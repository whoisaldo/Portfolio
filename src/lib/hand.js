// src/lib/hand.js: when the page is drawn, and how its drawn parts move.
//
// Over the drawn city a desktop's page is drawn by the same hand
// (src/components/hand.css). A phone, a tablet and a narrow window keep the
// page they had, so everything here asks the stylesheet's own question.
export const HAND = "(min-width: 1024px) and (pointer: fine)";

const drawn = typeof window !== "undefined" && window.matchMedia(HAND).matches;

// Four drawings, the first of them on the first frame.
const onFour = (p) => (p >= 1 ? 1 : (Math.floor(p * 4) + 1) / 5);

/**
 * A Framer transition for something drawn: it moves in four drawings, twelve
 * a second, and is solid from the first. `t` is the smooth transition the
 * page has everywhere else.
 */
export function inDrawings(t) {
  if (!drawn) return t;
  return { ...t, duration: 4 / 12, ease: onFour, opacity: { duration: 0.001, delay: t.delay ?? 0 } };
}

// One pull of a dry brush, on 1000 by 200, and a strip's torn edge, on 1440
// by 16: the page has them (src/components/ui/Hand.jsx) and so has the drive
// (src/braindance/hud/Roam.jsx).
export const SLASH = "M70 39L153 42L236 47L319 41L402 46L485 44L568 45L651 37L734 41L817 40L900 42L958 38L912 52L996 62L930 74L972 88L905 97L1000 112L926 121L948 133L880 142L900 153L817 149L734 144L651 156L568 151L485 158L402 159L319 164L236 162L153 158L70 171L34 150L58 138L4 128L46 116L20 102L52 90L0 74L40 62L26 50ZM560 78L692 75L890 77L791 81L626 82ZM640 118L756 114L930 117L843 122L698 123ZM150 104L226 101L340 103L283 106L188 107ZM770 176L846 172L960 175L903 179L808 180ZM110 184L162 181L240 183L201 186L136 187ZM690 18L774 15L900 17L837 20L732 21Z";
export const TORN = "M0 0L1440 0L1440 3L1431 5L1403 4L1394 3L1363 8L1338 11L1286 3L1245 4L1232 6L1219 11L1192 8L1151 7L1130 6L1119 3L1110 7L1099 13L1072 3L1062 13L1034 7L1013 11L993 9L962 8L945 14L910 7L892 4L883 8L828 6L811 4L767 4L734 12L714 11L683 12L665 9L646 3L636 11L601 7L556 5L547 4L512 8L501 7L464 3L417 5L373 13L348 13L313 14L291 5L282 3L239 8L216 6L197 4L169 5L130 8L119 7L108 6L68 5L45 14L31 10L6 5L0 7Z";
