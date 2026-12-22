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
