// scripts/prerender-blog.jsx: the blog's pages as their components draw them,
// for scripts/static-pages.mjs to put in the HTML it serves, and the homepage
// the same way. And the work pages, for their text only (site-data.mjs): they
// are served without a copy.
//
// The same BlogIndex and BlogPost the site runs, from the same posts, through
// the same marked, so a reader without JavaScript gets the text the page
// shows and a reader with it sees no difference when React takes over
// (lib.js, useStaticCopyGone). Loaded through Vite, as static-pages.mjs loads
// work.js, because the components are JSX and posts.js globs src/blog/.
//
// Embeds are not here: BlogPost portals them in after the text, from a
// layout effect, which a render to a string never runs. Their empty
// placeholders are, holding the box.
import React from "react";
import { renderToString } from "react-dom/server";
import { Route, Routes, StaticRouter } from "react-router-dom";
import BlogIndex from "../src/front/BlogIndex";
import BlogPost from "../src/front/BlogPost";
import FrontHome from "../src/front/FrontHome";
import WorkPage from "../src/front/WorkPage";

// Which posts there are, for static-pages.mjs, from the module these pages
// read them from, so the build and the site cannot disagree on which are
// listed (`unlisted`) and which are served bare at /read/ (`standalone`).
export { posts, findStandalone } from "../src/front/posts";

// renderToString rather than renderToStaticMarkup for the <!-- --> it puts
// between two pieces of text, "5" and " min read": the browser parses them
// into the separate text nodes React makes, and draws them the same. One run
// of text in their place is anti-aliased a pixel differently.
//
// It also leaves markers around each Suspense boundary, and for one that
// could not render here, React's reason why, and its stack, in a <template>.
// These pages draw none. One that turns up is most likely a lazy part drawn
// as its fallback, which is a part of the page missing from the copy, so the
// build stops rather than ship it.
function clean(html) {
  if (/<!--\/?\$|<template\b/.test(html)) throw new Error("prerender-blog: a part of the page did not render at build time");
  return html;
}

// Front.jsx's own wrapper, which every page of the front site is drawn in.
const page = (location) =>
  clean(renderToString(
    <StaticRouter location={location}>
      <div className="min-h-dvh bg-ink font-sans text-bone">
        <Routes>
          <Route path="/" element={<FrontHome />} />
          <Route path="/blog" element={<BlogIndex />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
          <Route path="/work/:slug" element={<WorkPage />} />
        </Routes>
      </div>
    </StaticRouter>,
  ));

export const renderIndex = () => page("/blog/");
// `theme` is the reader's stored light/dark choice, "light" or none, which
// MagazinePost reads from localStorage as it draws. Node's own localStorage,
// where it has one, is set aside for the render, so the page is the same
// on every Node.
export function renderPost(slug, theme = null) {
  const own = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: () => theme } });
  try {
    return page(`/blog/${slug}/`);
  } finally {
    if (own) Object.defineProperty(globalThis, "localStorage", own);
    else delete globalThis.localStorage;
  }
}

export const renderWork = (slug) => page(`/work/${slug}/`);

// The homepage reads the window's width as it first draws, for where the
// things in its margins go (Pickup.jsx), and the tab's storage, for a city
// order typed earlier (Cities.jsx). Here it is a laptop's window with
// nothing stored, for the render only.
export function renderHome() {
  const own = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      innerWidth: 1440,
      sessionStorage: { getItem: () => null },
      // No media query matches here: nothing drawn only for a kind of
      // pointer or a preference is in the page's text.
      matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    },
  });
  try {
    return page("/");
  } finally {
    if (own) Object.defineProperty(globalThis, "window", own);
    else delete globalThis.window;
  }
}
