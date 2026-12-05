// test/clip.test.mjs: a short silent loop on a project page. What it does
// from what the page knows (src/front/clip-state.js), and the loop itself
// (src/front/Clip.jsx) mounted in happy-dom with the browser's observers
// stood in for. Playback in a real browser is checked outside the suite, in
// installed Chrome.
import { window } from "./dom.mjs";
import { test, after } from "node:test";
import assert from "node:assert/strict";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { loadModule, unload } from "./page.mjs";
import { clipState, playable, sourcesOf } from "../src/front/clip-state.js";

after(unload);

const seen = { near: true, ready: true, inView: true, hidden: false, failed: false };

test("a loop plays on screen, stops off screen and in a hidden tab, and waits for its poster", () => {
  assert.deepEqual(clipState({ reduced: false, ...seen }), { load: true, play: true, control: "pause" });
  assert.deepEqual(clipState({ reduced: false, ...seen, inView: false }), { load: true, play: false, control: "pause" });
  assert.deepEqual(clipState({ reduced: false, ...seen, hidden: true }), { load: true, play: false, control: "pause" });
  // Never on screen yet: nothing fetched.
  assert.deepEqual(clipState({ reduced: false, ...seen, near: false, inView: false }), { load: false, play: false, control: "pause" });
  // On screen, but its poster not in yet: the poster goes first.
  assert.equal(clipState({ reduced: false, ...seen, ready: false }).load, false);
});

test("a reader who asks for less motion gets Play, and nothing is fetched until they press it", () => {
  assert.deepEqual(clipState({ reduced: true, ...seen }), { load: false, play: false, control: "play" });
  assert.deepEqual(clipState({ reduced: true, choice: "play", ...seen }), { load: true, play: true, control: "pause" });
  // Pressed before the poster arrived: it does not wait.
  assert.equal(clipState({ reduced: true, choice: "play", ...seen, ready: false }).load, true);
  // Off screen it still pauses.
  assert.equal(clipState({ reduced: true, choice: "play", ...seen, inView: false }).play, false);
});

test("Pause stops a loop for good, and a loop that cannot play keeps its poster with no button", () => {
  assert.deepEqual(clipState({ reduced: false, choice: "pause", ...seen }), { load: false, play: false, control: "play" });
  assert.deepEqual(clipState({ reduced: false, ...seen, failed: true }), { load: false, play: false, control: null });
  assert.deepEqual(clipState({ reduced: true, choice: "play", ...seen, failed: true }), { load: false, play: false, control: null });
});

test("WebM is offered first and MP4 second, and a browser that plays neither is caught", () => {
  const sources = sourcesOf({ mp4: "/a.mp4", webm: "/a.webm" });
  assert.deepEqual(sources, [
    { src: "/a.webm", type: "video/webm" },
    { src: "/a.mp4", type: "video/mp4" },
  ]);
  assert.deepEqual(sourcesOf({ mp4: "/a.mp4" }), [{ src: "/a.mp4", type: "video/mp4" }]);
  assert.equal(playable(sources, () => ""), false);
  assert.equal(playable(sources, (t) => (t === "video/mp4" ? "maybe" : "")), true);
});

// The browser's parts the loop leans on, stood in for.
function stage({ reduced }) {
  const observers = [];
  window.IntersectionObserver = globalThis.IntersectionObserver = class {
    constructor(cb) {
      this.cb = cb;
      observers.push(this);
    }
    observe(el) {
      this.el = el;
    }
    disconnect() {}
  };
  window.matchMedia = globalThis.matchMedia = (q) => ({
    matches: reduced && q.includes("reduce"),
    media: q,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  });
  const played = [];
  const proto = window.HTMLMediaElement.prototype;
  proto.canPlayType = () => "maybe";
  proto.play = function () {
    played.push(this);
    return Promise.resolve();
  };
  proto.pause = () => {};
  const enter = async (ratio = 1) => {
    await act(async () => {
      for (const o of observers) o.cb([{ isIntersecting: ratio > 0, intersectionRatio: ratio, target: o.el }]);
    });
  };
  return { enter, played };
}

async function mountClip() {
  const { default: Clip } = await loadModule("/src/front/Clip.jsx");
  const video = { webm: "/media/x/hero.webm", mp4: "/media/x/hero.mp4", width: 1920, height: 1200, poster: { src: "/p.webp", width: 1920, height: 1200 } };
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => {
    root.render(React.createElement(Clip, { video, alt: "What the loop shows", title: "A loop", crop: "4/3" }, React.createElement("p", null, "A loop")));
  });
  const poster = () => host.querySelector("img");
  const load = async () => act(async () => poster().dispatchEvent(new window.Event("load")));
  return { host, root, poster, load, button: () => host.querySelector("button"), video: () => host.querySelector("video") };
}

test("on screen, after its poster, the loop mounts muted and looping with WebM first, and Pause is a button", async () => {
  const { enter, played } = stage({ reduced: false });
  const c = await mountClip();
  assert.equal(c.poster().alt, "What the loop shows");
  assert.equal(c.video(), null, "nothing before it is on screen");
  await c.load();
  assert.equal(c.video(), null, "a loaded poster alone fetches nothing");
  await enter(1);
  const v = c.video();
  assert.ok(v, "mounted once on screen");
  assert.deepEqual([...v.querySelectorAll("source")].map((s) => s.getAttribute("type")), ["video/webm", "video/mp4"]);
  assert.ok(v.muted && v.loop && v.hasAttribute("playsinline") && !v.hasAttribute("controls"));
  assert.equal(v.getAttribute("aria-hidden"), "true");
  assert.ok(played.includes(v));
  assert.equal(c.button().textContent, "Pause");
  await act(async () => c.button().click());
  assert.equal(c.button().textContent, "Play");
  await act(async () => c.root.unmount());
  c.host.remove();
});

test("under reduced motion the poster stays with a Play button until it is pressed", async () => {
  const { enter, played } = stage({ reduced: true });
  const c = await mountClip();
  await c.load();
  await enter(1);
  assert.equal(c.video(), null);
  assert.equal(c.button().textContent, "Play");
  await act(async () => c.button().click());
  assert.ok(c.video(), "pressing Play fetches it");
  assert.ok(played.includes(c.video()));
  assert.equal(c.button().textContent, "Pause");
  await act(async () => c.root.unmount());
  c.host.remove();
});

test("a video that fails leaves the poster and takes its button away", async () => {
  const { enter } = stage({ reduced: false });
  const c = await mountClip();
  await c.load();
  await enter(1);
  const last = [...c.video().querySelectorAll("source")].pop();
  await act(async () => last.dispatchEvent(new window.Event("error")));
  assert.equal(c.video(), null);
  assert.equal(c.button(), null);
  assert.ok(c.poster());
  await act(async () => c.root.unmount());
  c.host.remove();
});
