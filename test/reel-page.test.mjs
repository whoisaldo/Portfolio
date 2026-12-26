// test/reel-page.test.mjs: the opening's film on the page (src/front/reel.js),
// with a decoder and a graphics card that are made up. The film is the real one.
import { window } from "./dom.mjs";
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadModule, unload } from "./page.mjs";

const film = readFileSync(new URL("../src/assets/front/reel-wide.bin", import.meta.url));
const response = () => Promise.resolve(new Response(film, { headers: { "Content-Length": String(film.length) } }));
const VIEW = 800;
const root = document.documentElement;

let play;
let decoder = null;
let y = 0;
before(async () => {
  ({ play } = await loadModule("/src/front/reel.js"));
  Object.defineProperty(window, "innerWidth", { configurable: true, value: 1280 });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: VIEW });
  Object.assign(globalThis, { innerWidth: 1280, innerHeight: VIEW, devicePixelRatio: 1, addEventListener: window.addEventListener.bind(window), removeEventListener: window.removeEventListener.bind(window) });
  // Each name of the card's is a number of its own, or a function that does nothing.
  const names = new Map();
  const card = new Proxy({}, {
    get(_, name) {
      if (/^[A-Z][A-Z0-9_]*$/.test(name)) return names.get(name) ?? names.set(name, names.size + 1).get(name);
      if (name === "getExtension" || name === "isContextLost") return () => null;
      if (name === "getSyncParameter") return () => card.SIGNALED;
      if (name === "getBufferSubData") return (_target, _from, into) => into.fill(255);
      if (name === "getAttribLocation") return () => 0;
      return () => ({});
    },
  });
  window.HTMLCanvasElement.prototype.getContext = () => card;
  Object.defineProperty(window.HTMLCanvasElement.prototype, "clientHeight", { configurable: true, get: () => VIEW });
  Object.defineProperty(window.HTMLCanvasElement.prototype, "clientWidth", { configurable: true, get: () => 1280 });
  globalThis.EncodedVideoChunk = class {
    constructor(it) {
      Object.assign(this, it);
    }
  };
  globalThis.VideoDecoder = window.VideoDecoder = class {
    static isConfigSupported = async () => ({ supported: true });
    state = "unconfigured";
    constructor(it) {
      this.it = it;
      decoder = this;
    }
    configure() {
      this.state = "configured";
    }
    decode({ timestamp }) {
      this.waiting = [...(this.waiting ?? []), timestamp];
      setTimeout(() => {
        if (this.state !== "configured") return;
        this.waiting.sort((a, b) => a - b);
        this.it.output({ timestamp: this.waiting.shift(), close() {} });
      }, 1);
    }
    async flush() {}
    reset() {}
    close() {
      this.state = "closed";
    }
  };
});
after(unload);
let playing = null;
afterEach(() => {
  playing?.stop();
  playing = null;
  document.body.innerHTML = "";
  delete window.early;
  y = 0;
});

/** The page's first three chapters, laid out. */
function page(stage = "wait") {
  document.body.innerHTML = `<div class="td" data-stage="${stage}">
    <section class="td-hero" data-chapter="hero"><img class="td-poster" src="/hero.webp"><div class="td-hero-words"></div><div data-slot></div></section>
    <section data-chapter="parts"><div data-slot></div><div data-labels="parts"></div></section>
    <section data-chapter="intro"></section></div>`;
  const tops = { hero: [0, VIEW], parts: [VIEW, VIEW * 3], intro: [VIEW * 4, VIEW] };
  for (const [name, [top, height]] of Object.entries(tops)) {
    const section = document.querySelector(`[data-chapter="${name}"]`);
    const box = () => ({ top: top - y, bottom: top - y + height, height, left: 0, right: 1280, width: 1280 });
    section.getBoundingClientRect = box;
    const slot = section.querySelector("[data-slot]");
    if (slot) slot.getBoundingClientRect = () => ({ ...box(), height: VIEW });
  }
  const poster = document.querySelector(".td-poster");
  for (const [key, value] of Object.entries({ complete: true, naturalWidth: 1600, currentSrc: "/hero.webp", offsetWidth: 900, offsetHeight: 420 })) Object.defineProperty(poster, key, { configurable: true, value });
}
async function until(done) {
  for (let i = 0; i < 300 && !done(); i++) await new Promise((go) => setTimeout(go, 10));
  assert.ok(done(), String(done));
}
const scrollTo = (to) => {
  y = to;
  window.dispatchEvent(new window.Event("scroll"));
};

test("the still from the first pixel, and then the film", async () => {
  page();
  window.early = { film: response() };
  playing = play(window.early.film);
  assert.equal(window.early.film, undefined, "its body is read once, so another visit asks for its own");
  assert.equal(root.dataset.reel, undefined, "at rest the page's own picture is the sharper");
  scrollTo(30);
  await until(() => root.dataset.reel === "still");
  assert.equal(document.querySelectorAll(".td-still").length, 1);
  await until(() => root.dataset.reel === "film");
  playing.stop();
  assert.deepEqual([root.dataset.reel, root.dataset.film, document.querySelectorAll(".td-reel, .td-still").length], [undefined, undefined, 0]);
});

test("a decoder that dies leaves the still where the car was, not nothing", async () => {
  page();
  playing = play(response());
  scrollTo(VIEW * 2);
  await until(() => root.dataset.reel === "film" && playing.at() > 1.3);
  assert.equal(document.querySelector("[data-labels]").dataset.on, "true");
  decoder.it.error(new Error("the decoder died"));
  await until(() => root.dataset.reel === "still");
  assert.equal(document.querySelectorAll(".td-still").length, 1);
  assert.equal(document.querySelector("[data-labels]").dataset.on, "false", "there are no parts to name");
  assert.equal(playing.at(), 0, "and the cars start whole");
});

test("one that comes when the cars are up, or the page is another, is not started", () => {
  page("live");
  assert.equal(play(response()), null);
  document.body.innerHTML = "<main>A post</main>";
  assert.equal(play(response()), null);
  assert.deepEqual([root.dataset.film, document.querySelectorAll("canvas").length], [undefined, 0]);
});
