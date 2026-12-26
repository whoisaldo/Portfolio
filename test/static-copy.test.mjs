// test/static-copy.test.mjs: a blog page is served with its text in
// #static-copy, ahead of #root (scripts/static-pages.mjs). It goes as soon as
// React puts something in its place, the page or the error page, and stays
// while React is only waiting for a part of the page to load. The faults and
// the parts here are made up; the post is a published one.
import { window } from "./dom.mjs";
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import React, { act, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { readFileSync } from "node:fs";
import { loadModule, unload } from "./page.mjs";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const h = React.createElement;

let ErrorBoundary, Root, useStaticCopyGone, keepStaticMedia, removeStaticCopy;
before(async () => {
  ({ default: ErrorBoundary } = await loadModule("/src/components/ErrorBoundary.jsx"));
  ({ default: Root } = await loadModule("/src/Root.jsx"));
  ({ useStaticCopyGone } = await loadModule("/src/front/lib.js"));
  ({ keepStaticMedia, removeStaticCopy } = await loadModule("/src/lib/static-copy.js"));
});
after(unload);

let root = null;
let host = null;
let quiet = null;
afterEach(async () => {
  if (root) await act(async () => root.unmount());
  if (quiet) console.error = quiet;
  document.body.innerHTML = "";
  root = host = quiet = null;
});

/** The served page: the copy, then an empty #root. */
function served(copyBody = "") {
  document.body.innerHTML = `<div id="static-copy"><main><h1>The served copy</h1>${copyBody}</main></div><div id="root"></div>`;
  host = document.getElementById("root");
  root = createRoot(host);
}
// A boolean, so a failure does not print a happy-dom element, which walks its whole window.
const copy = () => document.getElementById("static-copy") !== null;
/** console.error, kept: a fault the boundary catches is logged, by it and by React. */
function logged() {
  const said = [];
  quiet = console.error;
  console.error = (...args) => said.push(args.map(String).join(" "));
  return said;
}
/** As Root.jsx draws it. */
const guarded = (child) => h(ErrorBoundary, { resetKey: "k" }, h(Suspense, { fallback: null }, child));
/** Until `done()`, a lazy part through Vite taking what it takes, for up to ten seconds. */
async function settle(done) {
  for (let i = 0; i < 1000 && !done(); i++) await act(() => new Promise((r) => setTimeout(r, 10)));
}

test("a link from when the playground was here leaves nothing of the homepage's copy on it", async () => {
  served();
  document.body.classList.add("front");
  await act(async () => root.render(h(MemoryRouter, { initialEntries: ["/#garage"] }, h(Root))));
  assert.ok(!copy(), "the copy is gone, whatever of the playground has come");
  assert.ok(!document.body.classList.contains("front"));
  await act(async () => root.unmount());
  root = null;
});

test("the page finds its reader where the copy left them: the same chapter, the same link", () => {
  const chapters = (tops) => Object.entries(tops).map(([name]) => `<section data-chapter="${name}"><a href="/${name}">Go</a><button>Play</button></section>`).join("");
  document.body.innerHTML = `<div id="static-copy">${chapters({ one: 0, two: 0 })}</div><div id="root">${chapters({ one: 0, two: 0 })}</div>`;
  // The copy's first chapter is not laid out, and is guessed taller than it is.
  const boxes = { "#static-copy": { one: [-2000, -100], two: [-100, 900] }, "#root": { one: [-2000, -700], two: [-700, 300] } };
  for (const [side, tops] of Object.entries(boxes))
    for (const [name, [top, bottom]] of Object.entries(tops)) document.querySelector(`${side} [data-chapter="${name}"]`).getBoundingClientRect = () => ({ top, bottom });
  const moved = [];
  const { scrollBy } = window;
  Object.defineProperty(window, "scrollY", { configurable: true, value: 2000 });
  window.scrollBy = ({ top }) => moved.push(top);
  try {
    document.querySelector('#static-copy a[href="/two"]').focus();
    removeStaticCopy();
    assert.ok(!copy());
    assert.deepEqual(moved, [-600]);
    assert.ok(document.activeElement === document.querySelector('#root a[href="/two"]'), "the link they had tabbed to");
  } finally {
    delete window.scrollY;
    window.scrollBy = scrollBy;
  }
});

test("a page that throws as it renders: the error page shows alone", async () => {
  const said = logged();
  function Broken() {
    throw new Error("A made-up render fault.");
  }
  served();
  await act(async () => root.render(guarded(h(Broken))));
  assert.ok(!copy(), "the copy is gone");
  assert.match(document.body.textContent, /Render fault/);
  assert.doesNotMatch(document.body.textContent, /The served copy/);
  assert.ok(said.some((s) => s.includes("[ErrorBoundary]")));
});

test("a page that throws after its first render, on a later one: the error page shows alone", async () => {
  logged();
  let fail = null;
  function Later() {
    const [n, set] = React.useState(0);
    fail = () => set(1);
    if (n) throw new Error("A made-up render fault, later.");
    return h("p", null, "Waiting to fail.");
  }
  served();
  await act(async () => root.render(guarded(h(Later))));
  assert.ok(copy(), "a part that is not the page leaves the copy");
  await act(async () => fail());
  assert.ok(!copy(), "the copy is gone");
  assert.match(document.body.textContent, /Render fault/);
});

test("a part still loading keeps the copy; the page, once in, takes its place", async () => {
  let arrive;
  const Part = lazy(() => new Promise((r) => (arrive = r)));
  function Page() {
    useStaticCopyGone();
    return h("main", null, h("h1", null, "The page"));
  }
  served();
  await act(async () => root.render(guarded(h(Part))));
  assert.ok(copy(), "only waiting: the copy stays");
  assert.equal(host.textContent, "");
  await act(async () => arrive({ default: Page }));
  assert.ok(!copy(), "the copy is gone");
  assert.equal(document.querySelectorAll("h1").length, 1);
  assert.equal(document.querySelector("h1").textContent, "The page");
});

test("a part that does not load: the error page shows alone", async () => {
  logged();
  // Not one of the messages that mean a deploy replaced the file, which
  // reloads the page (new-build.test.mjs); this is the fault shown after.
  const Part = lazy(() => Promise.reject(new TypeError("A made-up network failure.")));
  served();
  await act(async () => root.render(guarded(h(Part))));
  await settle(() => /Render fault/.test(document.body.textContent));
  assert.ok(!copy(), "the copy is gone");
  assert.match(document.body.textContent, /Render fault/);
  assert.doesNotMatch(document.body.textContent, /The served copy/);
});

// The whole way, through the site's own Root and Front and the post's own
// chunk, as a reader opening the post's address gets it.
test("a published post opened at its address: the page replaces the copy, once", async () => {
  // One the blog lists, in the plain layout this looks for (posts.js).
  const { posts } = await loadModule("/src/front/posts.js");
  const slug = posts.find((p) => p.layout !== "magazine").slug;
  served();
  await act(async () => root.render(h(MemoryRouter, { initialEntries: [`/blog/${slug}/`] }, h(Root))));
  await settle(() => !copy() || /Render fault/.test(document.body.textContent));
  assert.ok(!copy(), "the copy is gone");
  assert.equal(document.querySelectorAll("h1").length, 1);
  assert.ok(document.querySelector("main article .post-body"), "the post itself");
  assert.doesNotMatch(document.body.textContent, /The served copy|Render fault/);
});

// The post with the reel at its top, opened at its address while the copy's
// reel plays. The copy holds the post's own <video>, as written.
test("a video playing in the copy: the same element plays on in the page", async () => {
  const slug = "night-city-final";
  const reel = readFileSync(new URL(`../src/blog/${slug}.md`, import.meta.url), "utf8").match(/<video\b[^>]*><\/video>/)[0];
  // happy-dom has no document.fonts. Front waits on it when it puts the
  // reader back at their place, which it does here because a test above
  // already kept one.
  document.fonts ??= { ready: Promise.resolve() };
  served(`<div class="post-body">${reel}</div>`);
  const started = document.querySelector("#static-copy video");
  // As if playing, and as if the browser paused it on the way and then
  // refused to play it again: nothing throws, nothing rejects unhandled.
  let asked = 0;
  Object.defineProperty(started, "paused", { value: false, configurable: true });
  started.play = () => (asked++, Promise.reject(new Error("A made-up refusal.")));
  await act(async () => root.render(h(MemoryRouter, { initialEntries: [`/blog/${slug}/`] }, h(Root))));
  await settle(() => !copy() || /Render fault/.test(document.body.textContent));
  assert.ok(!copy(), "the copy is gone");
  assert.doesNotMatch(document.body.textContent, /Render fault/);
  const videos = document.querySelectorAll("video");
  assert.equal(videos.length, 1, "one video");
  assert.ok(videos[0] === started, "the element the reader started");
  assert.ok(videos[0].closest("#root .post-body"), "in the page's post body");
  assert.equal(asked, 1, "asked to play on");
});

test("media in the copy that is not the page's, or not all of it: the page's own stay", () => {
  const twin = '<video controls src="/a.mp4"></video>';
  for (const [inCopy, inPage] of [
    ['<video controls src="/b.mp4"></video>', twin],
    [twin, twin + '<audio controls src="/c.mp3"></audio>'],
    ["", twin],
  ]) {
    document.body.innerHTML = `<div id="static-copy"><div class="post-body">${inCopy}</div></div><div id="root"><div class="post-body">${inPage}</div></div>`;
    const page = [...document.querySelectorAll("#root :is(video, audio)")];
    keepStaticMedia(document.querySelector("#root .post-body"));
    assert.deepEqual([...document.querySelectorAll("#root :is(video, audio)")], page, `${inCopy} | ${inPage}`);
  }
});
