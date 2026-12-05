// test/clip.test.mjs: a short silent loop on a project page. What it does
// from what the page knows (src/front/clip-state.js), how the screens around
// it fill their rows (src/front/shot-rows.js), and the loop itself
// (src/front/Clip.jsx) mounted in happy-dom with the browser's observers and
// media element stood in for. Playback in a real browser is checked outside
// the suite, in installed Chrome.
import { window } from "./dom.mjs";
import { test, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { loadModule, unload } from "./page.mjs";
import { afterRejection, attachNow, clipState, controlOf, playable, pressOf, shownRatio, sourcesOf, statusAfter } from "../src/front/clip-state.js";
import { wideShots } from "../src/front/shot-rows.js";

after(unload);

// A test that fails part way still unmounts what it mounted.
const mounted = new Set();
afterEach(async () => {
  for (const c of mounted) await c.done();
});

const seen = { ready: true, inView: true, hidden: false, failed: false };

test("a loop plays on screen, stops off screen and in a hidden tab, and waits for its poster", () => {
  assert.deepEqual(clipState({ reduced: false, ...seen }), { attach: true, play: true });
  // Once its files are on, they stay while it pauses.
  assert.deepEqual(clipState({ reduced: false, ...seen, attached: true, inView: false }), { attach: true, play: false });
  assert.deepEqual(clipState({ reduced: false, ...seen, attached: true, hidden: true }), { attach: true, play: false });
  // On screen, but its poster not in yet: the poster goes first.
  assert.equal(clipState({ reduced: false, ...seen, ready: false }).attach, false);
});

test("the files go on only while the box is on screen now, in a visible tab", () => {
  // The poster arrived after the reader scrolled away, or with the tab hidden:
  // nothing is fetched, whatever was on screen before.
  assert.deepEqual(clipState({ reduced: false, ...seen, inView: false }), { attach: false, play: false });
  assert.deepEqual(clipState({ reduced: false, ...seen, hidden: true }), { attach: false, play: false });
  // A press does not wait for the poster, but it does for the box.
  assert.equal(clipState({ reduced: true, choice: "play", ...seen, ready: false }).attach, true);
  assert.equal(clipState({ reduced: true, choice: "play", ...seen, inView: false }).attach, false);
});

test("a reader who asks for less motion, or a page that cannot watch the box, gets Play and nothing fetched until it is pressed", () => {
  assert.deepEqual(clipState({ reduced: true, ...seen }), { attach: false, play: false });
  assert.deepEqual(clipState({ reduced: true, choice: "play", ...seen }), { attach: true, play: true });
  assert.equal(clipState({ reduced: true, choice: "play", ...seen, attached: true, inView: false }).play, false);
  assert.deepEqual(clipState({ reduced: false, watch: false, ...seen }), { attach: false, play: false });
  assert.deepEqual(clipState({ reduced: false, watch: false, choice: "play", ...seen }), { attach: true, play: true });
});

test("Pause holds a loop, and a loop that cannot play keeps its poster", () => {
  assert.deepEqual(clipState({ reduced: false, choice: "pause", ...seen }), { attach: false, play: false });
  assert.deepEqual(clipState({ reduced: false, choice: "pause", ...seen, attached: true }), { attach: true, play: false });
  assert.deepEqual(clipState({ reduced: false, ...seen, failed: true }), { attach: false, play: false });
  assert.deepEqual(clipState({ reduced: true, choice: "play", ...seen, failed: true }), { attach: false, play: false });
});

test("the control follows the element: Pause only while frames move, Loading while it waits, Retry after a failure", () => {
  let s = "idle";
  assert.equal(controlOf({ status: s }), "play");
  s = statusAfter(s, "play");
  assert.equal(controlOf({ status: s }), "loading", "asked to play, nothing drawn yet");
  s = statusAfter(s, "playing");
  assert.equal(controlOf({ status: s }), "pause");
  s = statusAfter(s, "waiting");
  assert.equal(s, "stalling");
  assert.equal(controlOf({ status: s }), "pause", "a brief wait while playing is still playing");
  assert.equal(statusAfter(s, "playing"), "playing");
  assert.equal(statusAfter("loading", "waiting"), "loading", "waiting before the first frame");
  assert.equal(controlOf({ status: "loading" }), "loading");
  s = statusAfter(statusAfter(s, "playing"), "pause");
  assert.equal(controlOf({ status: s }), "play");
  assert.equal(statusAfter("playing", "play"), "playing");
  assert.equal(statusAfter("playing", "emptied"), "idle");
  assert.equal(statusAfter("loading", "timeupdate"), "loading");
  assert.equal(controlOf({ status: "playing", failed: true }), "retry");
  assert.equal(controlOf({ status: "idle", unplayable: true }), null);
});

test("a rejected play is ignored once replaced, and otherwise pauses or fails", () => {
  assert.equal(afterRejection("NotSupportedError", false), "ignore");
  assert.equal(afterRejection("NotAllowedError", false), "ignore");
  assert.equal(afterRejection("AbortError", true), "ignore");
  assert.equal(afterRejection("NotAllowedError", true), "pause");
  assert.equal(afterRejection("NotSupportedError", true), "fail");
  assert.equal(afterRejection(undefined, true), "fail");
});

test("the files go on only if the box shows now, read from its geometry and the tab at that moment", () => {
  assert.equal(attachNow({ ratio: 0.44, hidden: false, threshold: 0.25 }), true);
  assert.equal(attachNow({ ratio: 0.25, hidden: false, threshold: 0.25 }), true);
  assert.equal(attachNow({ ratio: 0, hidden: false, threshold: 0.25 }), false, "scrolled away since the observer last said");
  assert.equal(attachNow({ ratio: 0.2, hidden: false, threshold: 0.25 }), false);
  assert.equal(attachNow({ ratio: 1, hidden: true, threshold: 0.25 }), false, "the tab hidden since");
});

test("Pause holds the files, Stop loading lets them go, Play and Retry play", () => {
  assert.deepEqual(pressOf("pause"), { choice: "pause", release: false });
  assert.deepEqual(pressOf("loading"), { choice: "pause", release: true });
  assert.deepEqual(pressOf("play"), { choice: "play", release: false });
  assert.deepEqual(pressOf("retry"), { choice: "play", release: false });
});

test("how much of a box a viewport shows", () => {
  const r = (top, height, left = 0, width = 100) => ({ top, bottom: top + height, left, right: left + width, width, height });
  assert.equal(shownRatio(r(0, 100), 100, 800), 1);
  assert.equal(shownRatio(r(-88, 100), 100, 800), 0.12);
  assert.equal(shownRatio(r(800, 100), 100, 800), 0);
  assert.equal(shownRatio(r(0, 0), 100, 800), 0);
});

test("a still and its loop share a row, in the manifest's order, and an odd run's first takes a whole row", () => {
  const still = (n) => ({ n, image: {} });
  const loop = (n) => ({ n, video: {} });
  const names = (list) => [...wideShots(list)].map((s) => s.n);
  // No loops: the old rule, the first of an odd number.
  assert.deepEqual(names([still(1), still(2), still(3)]), [1]);
  assert.deepEqual(names([still(1), still(2)]), []);
  // Clawtrate's shape: three stills, a still and its loop, three stills.
  assert.deepEqual(names([still(1), still(2), still(3), still(4), loop(5), still(6), still(7), still(8)]), [1, 6]);
  // A pair first, then an even run.
  assert.deepEqual(names([still(1), loop(2), still(3), still(4)]), []);
  // A loop with no still before it is a screen like any other.
  assert.deepEqual(names([loop(1), still(2), still(3)]), [1]);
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

// The browser's parts the loop leans on, stood in for. `play` resolves
// unless `reject` names an error for the next call; frames "move" only when a
// test sends `playing`.
function stage({ reduced = false, observer = true } = {}) {
  const observers = [];
  if (observer) {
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
  } else {
    delete window.IntersectionObserver;
    delete globalThis.IntersectionObserver;
  }
  const media = { reduced, listeners: new Set() };
  window.matchMedia = globalThis.matchMedia = (q) => ({
    get matches() {
      return media.reduced && q.includes("reduce");
    },
    media: q,
    addEventListener: (_, fn) => media.listeners.add(fn),
    removeEventListener: (_, fn) => media.listeners.delete(fn),
    addListener() {},
    removeListener() {},
  });
  const played = [];
  const loads = [];
  const proto = window.HTMLMediaElement.prototype;
  const next = { reject: null };
  proto.canPlayType = () => "maybe";
  // happy-dom calls every picture loaded at once; here a poster is in only
  // once a test loads it.
  Object.defineProperty(window.HTMLImageElement.prototype, "complete", { configurable: true, get() { return this._complete ?? false; } });
  Object.defineProperty(proto, "paused", { configurable: true, get() { return this._paused ?? true; } });
  proto.play = function () {
    played.push(this);
    if (next.reject) {
      const name = next.reject;
      next.reject = null;
      return Promise.reject(new window.DOMException("refused", name));
    }
    this._paused = false;
    this.dispatchEvent(new window.Event("play"));
    return Promise.resolve();
  };
  proto.pause = function () {
    if (this._paused === false) {
      this._paused = true;
      this.dispatchEvent(new window.Event("pause"));
    }
  };
  proto.load = function () {
    loads.push(this);
  };
  // Where the box is: on screen unless a test moves it.
  const where = { top: 0 };
  window.HTMLElement.prototype.getBoundingClientRect = function () {
    return { top: where.top, bottom: where.top + 300, left: 0, right: 400, width: 400, height: 300, x: 0, y: where.top };
  };
  window.HTMLElement.prototype.scrollIntoView = function () {
    where.top = 0;
  };
  const enter = async (ratio = 1) => {
    await act(async () => {
      for (const o of observers) o.cb([{ isIntersecting: ratio > 0, intersectionRatio: ratio, target: o.el }]);
    });
  };
  const setReduced = async (on) => {
    media.reduced = on;
    await act(async () => {
      for (const fn of media.listeners) fn();
    });
  };
  const setHidden = async (on) => {
    Object.defineProperty(window.document, "visibilityState", { configurable: true, get: () => (on ? "hidden" : "visible") });
    await act(async () => window.document.dispatchEvent(new window.Event("visibilitychange")));
  };
  return { enter, played, loads, next, where, setReduced, setHidden };
}

async function mountClip(title = "A loop") {
  const { default: Clip } = await loadModule("/src/front/Clip.jsx");
  const video = { webm: "/x/hero.webm", mp4: "/x/hero.mp4", width: 1920, height: 1200, poster: { src: "/p.webp", width: 1920, height: 1200 } };
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => {
    root.render(React.createElement(Clip, { video, alt: "What the loop shows", title, crop: "4/3" }, React.createElement("p", null, title)));
  });
  const poster = () => host.querySelector("img");
  const load = async () =>
    act(async () => {
      poster()._complete = true;
      poster().dispatchEvent(new window.Event("load"));
    });
  const send = async (type) => act(async () => host.querySelector("video").dispatchEvent(new window.Event(type)));
  const press = async () => act(async () => host.querySelector("button").click());
  const done = async () => {
    if (!mounted.delete(c)) return;
    await act(async () => root.unmount());
    host.remove();
  };
  const c = { host, root, poster, load, send, press, done, button: () => host.querySelector("button"), video: () => host.querySelector("video") };
  mounted.add(c);
  return c;
}

test("on screen, after its poster, the loop mounts muted, looping and inert with WebM first, and says Pause only once frames move", async () => {
  const { enter, played } = stage();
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
  assert.ok(v.hasAttribute("inert"), "the footage cannot take focus");
  assert.equal(v.hasAttribute("tabindex"), false);
  assert.ok(played.includes(v));
  assert.equal(c.button().textContent, "Loading", "asked to play, no frame yet");
  await c.send("playing");
  assert.equal(c.button().textContent, "Pause");
  assert.equal(c.button().getAttribute("aria-label"), "Pause the loop: A loop");
  await c.press();
  assert.equal(v.paused, true);
  assert.equal(c.button().textContent, "Play");
  assert.equal(c.button().getAttribute("aria-label"), "Play the loop: A loop");
  await c.done();
});

test("a poster that arrives after the reader left, or in a hidden tab, fetches nothing", async () => {
  const { enter, setHidden } = stage();
  const c = await mountClip();
  await enter(1);
  await enter(0);
  await c.load();
  assert.equal(c.video(), null, "scrolled away before the poster came");
  await setHidden(true);
  await enter(1);
  assert.equal(c.video(), null, "back on screen, but the tab is hidden");
  await setHidden(false);
  assert.ok(c.video(), "on screen in a visible tab");
  await c.done();
});

test("under reduced motion the poster stays with a Play button until it is pressed", async () => {
  const { enter, played } = stage({ reduced: true });
  const c = await mountClip();
  await c.load();
  await enter(1);
  assert.equal(c.video(), null);
  assert.equal(c.button().textContent, "Play");
  await c.press();
  assert.ok(c.video(), "pressing Play fetches it");
  assert.ok(played.includes(c.video()), "and plays it inside the press");
  await c.send("playing");
  assert.equal(c.button().textContent, "Pause");
  await c.done();
});

test("turning on reduced motion mid-visit stops and lets go of the video and asks for Play again", async () => {
  for (const pressedFirst of [false, true]) {
    const { enter, setReduced, loads } = stage();
    const c = await mountClip();
    await c.load();
    await enter(1);
    await c.send("playing");
    if (pressedFirst) {
      await c.press(); // Pause
      await c.press(); // Play
      await c.send("playing");
      assert.equal(c.button().textContent, "Pause");
    }
    const v = c.video();
    await setReduced(true);
    assert.equal(v.paused, true, "stopped");
    assert.equal(v.querySelectorAll("source").length, 0, "its files taken off");
    assert.ok(loads.includes(v), "and reloaded empty, so its download stops");
    assert.equal(c.video(), null, "the poster shows again");
    assert.equal(c.button().textContent, "Play");
    // Scrolling away and back does not bring it back: it takes a press.
    await enter(0);
    await enter(1);
    assert.equal(c.video(), null, pressedFirst ? "the earlier Play is forgotten" : "nothing autoplays");
    await c.press();
    assert.ok(c.video());
    await c.done();
  }
});

test("with no IntersectionObserver the poster stays with a Play button that plays it", async () => {
  const { played } = stage({ observer: false });
  const c = await mountClip();
  await c.load();
  assert.equal(c.video(), null);
  assert.equal(c.button().textContent, "Play");
  await c.press();
  assert.ok(played.includes(c.video()));
  await c.done();
  stage();
});

test("a poster that loads just as the reader scrolls away fetches nothing, whatever the observer said last", async () => {
  const { enter, where, played } = stage();
  const created = [];
  const make = document.createElement.bind(document);
  document.createElement = (tag, ...rest) => {
    const el = make(tag, ...rest);
    if (String(tag).toLowerCase() === "source") created.push(el);
    return el;
  };
  try {
    const c = await mountClip();
    await enter(0.44); // the last reading: 44% on screen
    where.top = -5000; // scrolled away before the observer has said so
    await c.load();
    assert.equal(c.video(), null, "no video left on the page");
    assert.equal(created.length, 0, "no source was ever put on a video");
    assert.equal(played.length, 0);
    // The observer's reading of 0 that follows changes nothing; back on
    // screen, it plays.
    await enter(0);
    where.top = 0;
    await enter(1);
    assert.ok(c.video(), "back on screen");
    assert.equal(c.video().querySelectorAll("source").length, 2);
    await c.done();
  } finally {
    document.createElement = make;
  }
});

test("with no IntersectionObserver a loop the reader played pauses when scrolled away, and nothing starts it but a press", async () => {
  const { where, played } = stage({ observer: false });
  const scroll = async () =>
    act(async () => {
      document.dispatchEvent(new window.Event("scroll"));
      await new Promise((r) => setTimeout(r, 50));
    });
  const c = await mountClip();
  await c.load();
  where.top = -5000;
  await scroll();
  where.top = 0;
  await scroll();
  assert.equal(c.video(), null, "scrolling alone fetches and plays nothing");
  await c.press();
  const v = c.video();
  assert.ok(played.includes(v));
  await c.send("playing");
  assert.equal(v.paused, false);
  where.top = -5000; // scrolled away
  await scroll();
  assert.equal(v.paused, true, "paused off screen");
  await c.done();
  stage();
});

test("Stop loading lets go of the video and its download, shows the poster and keeps focus on the control as Play", async () => {
  const { enter, loads } = stage();
  const c = await mountClip();
  await c.load();
  await enter(1);
  const v = c.video();
  const button = c.button();
  assert.equal(button.textContent, "Loading");
  assert.equal(button.getAttribute("aria-label"), "Stop loading the loop: A loop");
  button.focus();
  await c.press();
  assert.equal(v.paused, true);
  assert.equal(v.querySelectorAll("source").length, 0, "its files taken off");
  assert.ok(loads.includes(v), "and reloaded empty, which cancels the request");
  assert.equal(c.video(), null, "the poster alone");
  assert.equal(c.button(), button, "the same button");
  assert.equal(document.activeElement, button, "still focused");
  assert.equal(button.textContent, "Play");
  // It stays stopped on screen, and Play fetches it again.
  await enter(0);
  await enter(1);
  assert.equal(c.video(), null);
  await c.press();
  assert.ok(c.video());
  await c.done();
});

test("Play pressed with the frame nearly off screen brings it into view first", async () => {
  const { enter, where, played } = stage({ reduced: true });
  const c = await mountClip();
  await c.load();
  where.top = -288; // 12px of 300 showing
  await enter(0.04);
  await c.press();
  assert.equal(where.top, 0, "scrolled into view");
  assert.ok(played.includes(c.video()));
  await c.done();
});

test("a failure keeps the focused control, as Retry, and Retry tries again", async () => {
  const { enter, played } = stage();
  const c = await mountClip();
  await c.load();
  await enter(1);
  const button = c.button();
  button.focus();
  const last = [...c.video().querySelectorAll("source")].pop();
  await act(async () => last.dispatchEvent(new window.Event("error")));
  assert.equal(c.video(), null);
  assert.ok(c.poster());
  assert.equal(c.button(), button, "the same button");
  assert.equal(document.activeElement, button, "focus stays on it");
  assert.equal(button.textContent, "Retry");
  assert.equal(c.host.querySelector("[role=status]").textContent, "A loop did not load.");
  await c.press();
  assert.ok(c.video(), "a new video");
  assert.ok(played.includes(c.video()));
  await c.done();
});

test("a play() that fails is a failure, a refused one offers Play, and a replaced one is ignored", async () => {
  {
    const { enter, next } = stage();
    next.reject = "NotSupportedError";
    const c = await mountClip();
    await c.load();
    await enter(1);
    assert.equal(c.button().textContent, "Retry");
    await c.done();
  }
  {
    const { enter, next } = stage();
    next.reject = "NotAllowedError";
    const c = await mountClip();
    await c.load();
    await enter(1);
    assert.equal(c.button().textContent, "Play");
    assert.ok(c.video(), "the poster under a paused video, its files kept");
    await c.done();
  }
  {
    // A play that rejects only after the reader paused it.
    const { enter } = stage();
    const proto = window.HTMLMediaElement.prototype;
    let rejectLater;
    proto.play = function () {
      this._paused = false;
      this.dispatchEvent(new window.Event("play"));
      return new Promise((_, reject) => (rejectLater = reject));
    };
    const c = await mountClip();
    await c.load();
    await enter(1);
    await c.press(); // stops it while loading
    assert.equal(c.button().textContent, "Play");
    await act(async () => rejectLater(new window.DOMException("late", "NotSupportedError")));
    assert.equal(c.button().textContent, "Play", "the replaced attempt's rejection is ignored");
    assert.equal(c.video(), null, "stopped while loading, so its files were let go");
    await c.done();
  }
});

test("a long stall while playing turns the control to Loading, a short one does not", async () => {
  const { enter } = stage();
  const c = await mountClip();
  await c.load();
  await enter(1);
  await c.send("playing");
  await c.send("waiting");
  assert.equal(c.button().textContent, "Pause");
  await c.send("playing");
  await act(async () => new Promise((r) => setTimeout(r, 700)));
  assert.equal(c.button().textContent, "Pause", "the short stall is over");
  await c.send("waiting");
  await act(async () => new Promise((r) => setTimeout(r, 700)));
  assert.equal(c.button().textContent, "Loading");
  await c.done();
});

test("one press is one play() attempt", async () => {
  const { enter, played } = stage({ reduced: true });
  const c = await mountClip();
  await c.load();
  await enter(1);
  await c.press();
  assert.equal(played.length, 1);
  await c.done();
});

test("two loops' controls have names that say which loop they are", async () => {
  stage();
  const a = await mountClip("Check what a bot changed");
  const b = await mountClip("Switch a table to a chart");
  assert.equal(a.button().getAttribute("aria-label"), "Play the loop: Check what a bot changed");
  assert.equal(b.button().getAttribute("aria-label"), "Play the loop: Switch a table to a chart");
  await a.done();
  await b.done();
});

test("unmounting lets go of the video and drops a pending frame callback", async () => {
  const { enter, loads } = stage();
  const proto = window.HTMLMediaElement.prototype;
  const cancelled = [];
  proto.requestVideoFrameCallback = () => 7;
  proto.cancelVideoFrameCallback = (h) => cancelled.push(h);
  const c = await mountClip();
  await c.load();
  await enter(1);
  const v = c.video();
  await c.send("playing");
  await c.done();
  assert.equal(v.paused, true);
  assert.equal(v.querySelectorAll("source").length, 0);
  assert.ok(loads.includes(v));
  assert.deepEqual(cancelled, [7]);
  delete proto.requestVideoFrameCallback;
  delete proto.cancelVideoFrameCallback;
});
