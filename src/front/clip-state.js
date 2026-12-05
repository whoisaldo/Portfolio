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
 *   reduced   the reader asks for less motion
 *   choice    null until the reader presses the control, then "play" or "pause"
 *   watch     the page can tell when the box is on screen (IntersectionObserver)
 *   ready     its poster has loaded, or failed to
 *   inView    enough of the box is on screen to be watched, now
 *   hidden    the tab is hidden
 *   attached  its files are on the video already
 *   failed    the video could not play, or the browser plays neither file
 *
 * `attach` says the files should be on the video, `play` that it should be
 * playing. The files go on only while the box is on screen now, at the
 * playback threshold, in a visible tab, and after the poster, so a poster that
 * arrives after the reader has left fetches nothing. Once on, they stay, so
 * pausing and playing again does not fetch them again. A reader who asked for
 * less motion, or a browser that cannot say what is on screen, gets the poster
 * and a Play button, and nothing is fetched until it is pressed.
 */
export function clipState({ reduced, choice = null, watch = true, ready, inView, hidden, attached = false, failed }) {
  if (failed) return { attach: false, play: false };
  const wants = choice ? choice === "play" : !reduced && watch;
  const visible = inView && !hidden;
  // A reader who presses Play does not wait for the poster.
  const attach = attached || (wants && visible && (ready || choice === "play"));
  return { attach, play: attach && wants && visible };
}

/**
 * What the video element is doing, from its own events: "idle" (paused, or
 * no video), "loading" (asked to play, no frame moving yet), "playing", or
 * "stalling" (it was playing and is waiting for data). Chrome reports a wait
 * every few frames while the file is still arriving, so a stall reads as
 * playing until it lasts (Clip.jsx turns a long one into "loading").
 * Anything else leaves it as it was.
 */
export function statusAfter(status, event) {
  switch (event) {
    case "play":
      return status === "playing" || status === "stalling" ? status : "loading";
    case "waiting":
      return status === "playing" || status === "stalling" ? "stalling" : "loading";
    case "playing":
      return "playing";
    case "pause":
    case "emptied":
    case "ended":
      return "idle";
    default:
      return status;
  }
}

/**
 * The control's action, or null for no control. It follows the element, so
 * it says Pause only while frames are moving: "loading" while it waits for
 * them, "retry" after a failure the reader can try again, and nothing for a
 * browser that plays neither file.
 */
export function controlOf({ unplayable = false, failed = false, status }) {
  if (unplayable) return null;
  if (failed) return "retry";
  if (status === "playing" || status === "stalling") return "pause";
  if (status === "loading") return "loading";
  return "play";
}

/**
 * Where a rejected play() leaves the loop. A rejection from an attempt that
 * a later play or pause has replaced is ignored, as is AbortError, which is
 * only a pause or a reload cutting it short. A browser that refuses to start
 * it (NotAllowedError, a power-saving mode say) leaves the poster and offers
 * Play; anything else is a failure the reader can retry.
 */
export function afterRejection(name, current) {
  if (!current || name === "AbortError") return "ignore";
  if (name === "NotAllowedError") return "pause";
  return "fail";
}

/**
 * Whether the files may go on the video at the moment they would, from the
 * box's geometry and the tab's visibility read then (`ratio`, `hidden`), not
 * from the last observer reading, which can be a frame old: a poster that
 * finishes loading in the same moment the reader scrolls away would otherwise
 * attach them on a reading taken while the box was still on screen. A press
 * has brought the box into view already, so it passes the same test.
 */
export function attachNow({ ratio, hidden, threshold }) {
  return !hidden && ratio >= threshold - 0.001;
}

/**
 * What a press of the control does. Pause holds the video with its files on,
 * so playing again fetches nothing more. Stop loading (pressed while it
 * says Loading) also takes the files off, which cancels the download that is
 * still going, and leaves the poster. Play and Retry ask for it to play.
 */
export function pressOf(control) {
  if (control === "pause") return { choice: "pause", release: false };
  if (control === "loading") return { choice: "pause", release: true };
  return { choice: "play", release: false };
}

/** How much of a box (a DOMRect) a viewport shows, from 0 to 1. */
export function shownRatio(r, width, height) {
  if (!r.width || !r.height) return 0;
  const w = Math.max(0, Math.min(width, r.right) - Math.max(0, r.left));
  const h = Math.max(0, Math.min(height, r.bottom) - Math.max(0, r.top));
  return (w * h) / (r.width * r.height);
}
