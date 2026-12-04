// src/lib/static-copy.js: the blog's pages are served with a copy of
// themselves ahead of #root, drawn at build time (scripts/static-pages.mjs),
// so they read without JavaScript. It goes when something of React's takes
// its place: the page itself (src/front/lib.js, useStaticCopyGone), or the
// error page if the page could not be drawn (src/components/ErrorBoundary.jsx).
// Called from a layout effect, so it goes in the same commit, before the
// browser paints, and a reader never sees both, or neither.
export function removeStaticCopy() {
  document.getElementById("static-copy")?.remove();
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
