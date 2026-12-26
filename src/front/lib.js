// src/front/lib.js: what the homepage and the blog share that is not a
// component (src/front/parts.jsx has those).
import { useEffect, useLayoutEffect } from "react";
import { links } from "../data/profile";
import { removeStaticCopy } from "../lib/static-copy";

export const handle = "@" + links.x.split("/").pop();

// The column a draft in the private blog, and the note under a magazine
// post, are read in: about 70 characters of the article body.
export const COLUMN = "mx-auto w-full max-w-2xl px-5 sm:px-6";

export function useTitle(title) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}

// The homepage and the blog's are served with a copy of themselves ahead of #root,
// drawn by these same components at build time (scripts/static-pages.mjs),
// so they can be read, and scrolled, before any script has come. The copy goes in the commit that puts the
// page itself in, before the browser paints either, so a reader never sees
// both, or neither.
export function useStaticCopyGone() {
  useLayoutEffect(removeStaticCopy, []);
}
