// src/lib/static-copy.js: the homepage, the blog's pages and the work pages are
// served with a copy of themselves ahead of #root, drawn at build time (scripts/static-pages.mjs),
// so they read without JavaScript. It goes when something of React's takes
// its place: the page itself (src/front/lib.js, useStaticCopyGone), or the
// error page if the page could not be drawn (src/components/ErrorBoundary.jsx).
// Called from a layout effect, so it goes in the same commit, before the
// browser paints, and a reader never sees both, or neither.
//
// The reader may be some way down it by then, or have tabbed to something in
// it, and finds both again in what has taken its place.
export function removeStaticCopy() {
  const copy = document.getElementById("static-copy");
  if (!copy) return;
  const page = document.getElementById("root");
  const back = [placeIn(copy, page), focusIn(copy, page)];
  copy.remove();
  for (const go of back) go?.();
}

// The homepage's copy has not laid out the chapters it has not shown
// (teardown.css), so it can be another height than the page. The chapter in
// the middle of the window is, and stays where it is.
function placeIn(copy, page) {
  if (!window.scrollY) return null;
  const here = [...copy.querySelectorAll("[data-chapter]")].find((el) => el.getBoundingClientRect().bottom > window.innerHeight / 2);
  const twin = here && page?.querySelector(`[data-chapter="${here.dataset.chapter}"]`);
  if (!twin) return null;
  const { top } = here.getBoundingClientRect();
  return () => {
    const off = twin.getBoundingClientRect().top - top;
    if (Math.abs(off) >= 1) window.scrollBy({ top: off, behavior: "instant" });
  };
}

const CONTROLS = "a[href], button, input, summary, video, audio, [tabindex]";
function focusIn(copy, page) {
  const from = document.activeElement;
  if (!from || !page || !copy.contains(from)) return null;
  const twin = page.querySelectorAll(CONTROLS)[[...copy.querySelectorAll(CONTROLS)].indexOf(from)];
  const same = twin && [(el) => el.tagName, (el) => el.getAttribute("href"), (el) => el.textContent].every((of) => of(twin) === of(from));
  return same ? () => twin.focus({ preventScroll: true }) : null;
}

/**
 * A post's video or audio may already be playing in the copy: the reader
 * pressed play while the page's JavaScript was still on its way. Going with
 * the copy, it would stop, and React's own element would show in its place
 * at the start. So the copy's elements take the place of React's twins in
 * `body`, the element holding the post's text, before the copy goes, and
 * keep their time, their sound and what they have buffered.
 *
 * Only in `body`, whose children React put in as one string and does not
 * manage one by one (src/front/BlogPost.jsx), so it never puts its own back.
 * Only when the two hold the same elements, written the same, in the same
 * order; otherwise React's stay, as if there were no copy.
 */
export function keepStaticMedia(body) {
  const theirs = document.querySelectorAll("#static-copy .post-body :is(video, audio)");
  const ours = body.querySelectorAll("video, audio");
  if (!theirs.length || theirs.length !== ours.length || [...ours].some((el, i) => !el.isEqualNode(theirs[i]))) return;
  ours.forEach((el, i) => {
    const playing = !theirs[i].paused;
    el.replaceWith(theirs[i]);
    // Moved within the document, it should play on, but a browser may pause
    // it on the way, then or a moment later. Asked to play again, it carries
    // on; if the browser refuses, it stays paused where it was.
    if (playing) theirs[i].play().catch(() => {});
  });
}
