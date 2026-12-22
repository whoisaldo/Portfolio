// src/lib/isolate.js: everything beside a full-screen dialog, put out of
// reach of Tab and of a screen reader for as long as the dialog is up.
//
// The siblings are watched, not just read once: the page behind the door and
// the intro film is a lazy chunk (App.jsx) that mounts after the dialog has.

/**
 * Make every sibling of `node` inert and aria-hidden, now and as they are
 * added. Returns a function that stops, and gives each sibling still there
 * back exactly what it had.
 */
export function isolateSiblings(node) {
  const parent = node.parentElement;
  const before = new Map();
  const isolate = () => {
    for (const el of parent.children) {
      if (el === node || before.has(el)) continue;
      before.set(el, { inert: el.inert, hidden: el.getAttribute("aria-hidden") });
      el.inert = true;
      el.setAttribute("aria-hidden", "true");
    }
  };
  isolate();
  const observer = new MutationObserver(isolate);
  observer.observe(parent, { childList: true });

  return () => {
    observer.disconnect();
    for (const [el, { inert, hidden }] of before) {
      if (el.parentElement !== parent) continue;
      el.inert = inert;
      if (hidden === null) el.removeAttribute("aria-hidden");
      else el.setAttribute("aria-hidden", hidden);
    }
  };
}
