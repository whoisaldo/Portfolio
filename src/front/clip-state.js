// src/front/clip-state.js: what a silent loop on a project page (src/front/Clip.jsx)
// does, from what the page knows about it. Kept apart from the component so
// it can be tested without a browser.

// WebM first: it is the smaller file, and a browser takes the first source
// it can play.
const TYPES = [
  ["webm", "video/webm"],
  ["mp4", "video/mp4"],
];

/** A loop's files in the order the browser should try them. */
export function sourcesOf(video) {
  return TYPES.filter(([key]) => video?.[key]).map(([key, type]) => ({ src: video[key], type }));
}

/** True when the browser says it may play at least one of them. */
export function playable(sources, canPlayType) {
  return sources.some((s) => canPlayType(s.type) !== "");
}

/**
 * What the loop should do now.
 *
 *   reduced  the reader asks for less motion
 *   choice   null until the reader presses the control, then "play" or "pause"
 *   near     it has been on screen at least once
 *   ready    its poster has loaded, or failed to
 *   inView   enough of it is on screen to be watched
 *   hidden   the tab is hidden
 *   failed   the video could not play, or the browser plays neither file
 *
 * `load` says to fetch the file, `play` to play it, and `control` which
 * action the reader's button offers, or null for no button. A reader who
 * asked for less motion gets the poster and a Play button, and nothing is
 * fetched until they press it. Everyone else gets the loop once it is on
 * screen and its poster is in, so the poster is never held up by the video.
 */
export function clipState({ reduced, choice = null, near, ready, inView, hidden, failed }) {
  if (failed) return { load: false, play: false, control: null };
  const wants = choice ? choice === "play" : !reduced;
  // A reader who presses Play does not wait for the poster.
  const load = wants && near && (ready || choice === "play");
  return { load, play: load && inView && !hidden, control: wants ? "pause" : "play" };
}
