// src/braindance/roam/rear-shape.js: the rear-view screen's outline, in CSS
// pixels from its own top left. The interface draws its frame from this
// (hud/Rearview.jsx) and the picture is cut to it (rear.js), so the two
// always meet.
export const REAR = { width: 420, height: 176, top: 12, steps: 4 };

/** The glass: six sides, a point at each end. Clockwise from its top left. */
export const OUTLINE = [[34, 20], [386, 20], [416, 84], [384, 148], [36, 148], [4, 84]];

/** Bars on each side of the distance, and how many are lit at `far` metres:
 *  none from 24, all of them at 3. */
export const BARS = 7;
export const barsLit = (far) => Math.round(BARS * Math.min(1, Math.max(0, (24 - far) / 21)));

/** How far down it hangs at `k`, 0 (put away) to 1 (out). */
export const dropAt = (k) => REAR.top - (1 - k) * (REAR.height + REAR.top + 8);
