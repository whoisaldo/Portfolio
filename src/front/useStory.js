// src/front/useStory.js: the homepage's scroll, wired to its car.
//
// Finds the chapters in the page (`data-chapter`), loads three.js and the car
// once the page is up, and once a frame, while anything is moving, reads
// where the chapters are and hands the scene what to draw (story.js).
//
// `data-stage` on the page's root says how it is laid out: "wait" until the
// car is drawn, "live", or "off", when there will be no car: no WebGL, a
// model that will not load, a connection asking to save data, or a reader
// who asks for less motion. Off, nothing is held and each chapter shows a
// picture of its own instead (teardown.css).
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createAlbum } from "./photos";
import { into } from "./cut";
import { askForCars } from "./early";
import { createRoad, drive, stopAt } from "./road";
import { abreast, around, caughtUp, ease, empty, flight, follow, lowered, placeOf, stateAt, stepAt, stepsOf } from "./story";

const media = (q) => window.matchMedia(q).matches;
const GROUNDS = { volt: "#fcee0a", bone: "#eceae4", ink: "#0a0a0c" };
const REDUCED = "(prefers-reduced-motion: reduce)";
const boxOf = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};
const between = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t, h: a.h + (b.h - a.h) * t });

/** The chapter in the middle of the window, and how far through it the
 *  reader is: a place that holds when the page's height does not. */
function spotIn(chapters) {
  const view = window.innerHeight;
  const section = chapters.find((c) => c.getBoundingClientRect().bottom > view / 2) ?? chapters.at(-1);
  const { top, height } = section.getBoundingClientRect();
  return { section, through: Math.min(1, Math.max(0, -top / Math.max(1, height - view))) };
}
function goTo({ section, through, behavior = "instant" }) {
  const { top, height } = section.getBoundingClientRect();
  window.scrollTo({ top: window.scrollY + top + through * Math.max(0, height - window.innerHeight), behavior });
}

/** Set the ride-height slider, and say it in words. */
export function setRide(input, value) {
  input.value = value;
  input.setAttribute("aria-valuetext", value === 0 ? "Normal" : value === 100 ? "Lowered" : `${value}% lowered`);
}

const without = () => media(REDUCED) || (typeof navigator !== "undefined" && navigator.connection?.saveData === true);

/** `ride` is a ref to the S6's ride height: `to`, how far down it is set, 0
 *  to 1; `own`, whether the reader has taken the slider; and the slider,
 *  `input`. Returns the stage and the scene's handle, for the controls that
 *  speak to it. */
export function useStory(root, canvas, ride) {
  const [stage, setStage] = useState(() => (without() ? "off" : "wait"));
  const scene = useRef(null);
  const spot = useRef(null);
  const was = useRef(stage);

  // Without the car nothing is held, so the page is a good deal shorter. A
  // reader part of the way down when that happens stays where they were.
  useLayoutEffect(() => {
    if (stage === "off" && was.current !== "off" && spot.current) goTo(spot.current);
    was.current = stage;
  }, [stage]);

  // The header takes the ground it is over, with or without the car, and so
  // does the browser's own bar on a phone. Going down the page it gets out of
  // the way of what is being read; going up it comes back.
  useEffect(() => {
    const el = root.current;
    const chapters = [...el.querySelectorAll("[data-chapter]")];
    const bar = document.querySelector('meta[name="theme-color"]');
    const barWas = bar?.content;
    let frame = 0;
    let last = window.scrollY;
    let across = window.innerWidth;
    const look = () => {
      frame = 0;
      spot.current = spotIn(chapters);
      const under = chapters.findLast((c) => c.getBoundingClientRect().top <= 32) ?? chapters[0];
      if (el.dataset.ground !== under.dataset.ground) {
        el.dataset.ground = under.dataset.ground;
        if (bar) bar.content = GROUNDS[under.dataset.ground];
      }
      // Held under the header, the road has nothing for its ground to cover,
      // and the car would be cut by it.
      el.toggleAttribute("data-road", under.dataset.chapter === "work" && under.getBoundingClientRect().bottom >= window.innerHeight);
      const y = window.scrollY;
      if (y < 40 || y < last - 4) el.dataset.nav = "";
      else if (y > last + 4) el.dataset.nav = "away";
      last = y;
    };
    const scrolled = () => {
      if (!frame) frame = requestAnimationFrame(look);
    };
    // The chapters are as tall as the window, so one of another shape puts
    // them elsewhere: keep the reader's place. A phone's own bars coming and
    // going change only the height, and are left alone.
    const resized = () => {
      if (window.innerWidth === across) return;
      across = window.innerWidth;
      goTo(spot.current);
    };
    if (bar) bar.content = GROUNDS.volt;
    look();
    window.addEventListener("scroll", scrolled, { passive: true });
    window.addEventListener("resize", resized);
    return () => {
      window.removeEventListener("scroll", scrolled);
      window.removeEventListener("resize", resized);
      cancelAnimationFrame(frame);
      if (bar) bar.content = barWas;
    };
  }, [root]);

  useEffect(() => {
    const el = root.current;
    const query = window.matchMedia(REDUCED);
    let gone = false;
    let undo = () => {};
    const off = () => {
      if (gone) return;
      scene.current?.stop();
      scene.current = null;
      film?.stop();
      undo();
      setStage("off");
    };
    if (without()) return undefined;
    // Asked for less motion mid-visit: the car goes. It comes back with the
    // next visit, not under the reader.
    query.addEventListener("change", off);

    const chapters = [...el.querySelectorAll("[data-chapter]")].map((section) => ({
      name: section.dataset.chapter,
      section,
      slot: section.querySelector("[data-slot]"),
      screen: section.querySelector("[data-screen]"),
      words: section.querySelector(".td-product-words"),
    }));
    const names = chapters.map((c) => c.name);
    const labels = [...el.querySelectorAll("[data-piece]")].map((label) => ({
      el: label,
      piece: label.dataset.piece,
      nudge: (label.dataset.nudge ?? "0,0,0").split(",").map(Number),
    }));
    const boards = [...el.querySelectorAll("[data-labels]")].map((board) => ({
      board,
      chapter: board.dataset.labels,
      labels: labels.filter((l) => board.contains(l.el)),
    }));
    const coarse = media("(pointer: coarse)");

    const things = [...el.querySelectorAll("[data-thing]")].map((node) => ({
      el: node,
      id: node.dataset.thing,
      src: node.dataset.src,
      depth: node.dataset.depth,
      deep: Number(node.dataset.deep ?? 0.3),
      shadow: Number(node.dataset.shadow ?? 0.3),
      along: null,
    }));
    const roll = [...el.querySelectorAll("[data-photo]")].map((node) => {
      const [x, y] = node.dataset.photo.split(",").map(Number);
      return { el: node, x, y, caption: node.querySelector("p"), img: node.querySelector("img") };
    });
    const album = createAlbum(roll.map(({ img }) => img));
    const title = el.querySelector(".td-real .td-giant");
    const career = el.querySelector('[data-chapter="work"]');
    const road = createRoad(career);
    const city = el.querySelector('[data-chapter="city"]');
    const cityFrame = city.querySelector(".clip-box");
    const citySlot = city.querySelector("[data-slot]");
    const cuts = [...city.querySelectorAll("[data-cut]")];
    const cityWords = [city.querySelector(".td-city-first"), city.querySelector(".td-city-card"), city.querySelector("figcaption")];
    let saidWas = "";
    // How far the car's wheels have turned in the city, and how long it has
    // been driving there.
    let driven = 0;
    // The page as it was before any of this: no photograph where it was flown
    // to, no label where its part was.
    undo = () => {
      for (const { el: photo } of roll) {
        photo.removeAttribute("data-far");
        for (const name of ["opacity", "transform", "--near"]) photo.style.removeProperty(name);
      }
      for (const { el: label } of labels) label.style.removeProperty("translate");
      road.undo();
      opening.style.removeProperty("--gone");
      for (const { words } of chapters) words?.style.removeProperty("--come");
      for (const node of cityWords) node?.style.removeProperty("--said");
      city.dataset.ground = "volt";
    };
    // `--gone` goes on the words that use it: on the root it would be every
    // element's, and the whole page's style worked out again each frame.
    const opening = el.querySelector(".td-hero-words");
    let flown = -1;
    let gone1 = -1;
    let twitch = -1e9;

    // The photographs' sizes and the title's, read once a window size.
    let sized = "";
    let cover = 1;
    let words = null;
    const measure = (width, view) => {
      const key = `${width},${view}`;
      if (!roll.length || key === sized) return;
      sized = key;
      for (const photo of roll) {
        photo.w = photo.el.offsetWidth;
        photo.h = photo.el.offsetHeight;
        photo.says = photo.caption ? { w: photo.caption.offsetWidth, h: photo.caption.offsetHeight } : null;
      }
      const end = roll.at(-1);
      cover = Math.max(width / end.w, view / end.h) * 1.01;
      // The letters' box from the window's middle, where the title is.
      const lines = [...title.children].map((line) => line.getBoundingClientRect());
      words = {
        x: (Math.max(...lines.map((l) => l.right)) - Math.min(...lines.map((l) => l.left))) / 2,
        y: (Math.max(...lines.map((l) => l.bottom)) - Math.min(...lines.map((l) => l.top))) / 2,
      };
    };

    // The photographs, `p` of the way through them.
    const fly = (p, width, view, tall) => {
      measure(width, view);
      const key = p + width / 1e5 + view / 1e9;
      if (!roll.length || key === flown) return;
      flown = key;
      roll.forEach(({ el: photo, img, x, y, w, h, says }, i) => {
        const { scale, shown: due } = flight(i, roll.length, p, cover);
        // One still on its way is not there yet, rather than there and empty.
        const shown = img.complete ? due : 0;
        if (!img.complete) flown = -1;
        photo.style.opacity = shown.toFixed(3);
        // Out of sight, not out of the page: a keyboard still gets to it.
        photo.toggleAttribute("data-far", shown < 0.5);
        if (shown <= 0) return;
        // On a tall window there is no room to pass by at the side, so they
        // go by over and under, turn about.
        const across = (tall ? x * 0.5 : x) * width * scale;
        const down = (tall && x ? (i % 2 ? 0.36 : -0.36) : y) * view * scale;
        photo.style.transform = `translate(-50%, -50%) translate(${across.toFixed(1)}px, ${down.toFixed(1)}px) scale(${scale.toFixed(4)})`;
        // What it is, once it is near enough to read, while all of that is on
        // the page and none of it on the title's letters.
        let near = Math.min(1, Math.max(0, Math.min((scale - 0.55) * 4, (1.9 - scale) * 3)));
        if (says && near > 0) {
          const left = across - (w / 2) * scale;
          const foot = down + (h / 2) * scale;
          const head = foot - says.h * scale;
          const inside = left > 8 - width / 2 && left + says.w * scale < width / 2 - 8 && foot < view / 2 - 8;
          const clear = head > words.y + 10 || foot < -words.y - 14 || left > words.x;
          if (!inside || !clear) near = 0;
        }
        photo.style.setProperty("--near", near.toFixed(2));
      });
    };

    // Where the page is, and the steps down it.
    const where = (view) => {
      const boxes = chapters.map(({ section }) => {
        const r = section.getBoundingClientRect();
        return { top: r.top, height: r.height };
      });
      return { steps: stepsOf(boxes, view), to: placeOf(boxes, view) };
    };
    /** How far through chapter `name`'s hold `at` is. */
    const through = (steps, name, at) => {
      const n = steps.findIndex((s) => s.kind === "hold" && names[s.i] === name);
      return n < 0 ? 0 : Math.min(1, Math.max(0, at - n));
    };

    let place = null;
    // A reader who was scrolling before the cars were up, and had no film of
    // them (reel.js), has not seen them come apart, so they start whole, or
    // where the film had got to, and catch the page up: how much of it there
    // was when they came, and when that was.
    let missed = 0;
    let since = 0;
    let before = 0;
    let down = 0;
    const pointer = { x: 0, y: 0, px: 0, py: 0 };

    // The photographs are asked for once the reader is well into the page,
    // and got ready while the chapter before theirs is up.
    const flightAt = names.indexOf("real");
    const ahead = ({ i }) => {
      if (flightAt < 0) return;
      // Not while the cars are coming: they are two megabytes, for later.
      if (i >= names.indexOf("work") && place !== null) album.fetch();
      album.near(i >= flightAt - 2 && i <= flightAt + 1);
    };

    const read = (now) => {
      const view = canvas.current?.clientHeight;
      if (!view) return null;
      const width = canvas.current.clientWidth;
      const tall = width < view * 0.86;
      const { steps, to } = where(view);
      const dt = Math.min(50, before ? now - before : 16);
      before = now;
      if (place === null) {
        place = to;
        since = now;
        if (stepAt(steps, to).i < names.indexOf("intro")) missed = Math.max(0, to - (film?.at() ?? 0));
      } else place = follow(place, to, dt);
      const step = stepAt(steps, place);
      ahead(step);
      const behind = missed * (1 - caughtUp(now - since));
      const state = stateAt(names, steps, Math.max(0, place - behind), tall);

      const settle = 1 - Math.exp(-dt / 140);
      pointer.px += (pointer.x - pointer.px) * settle;
      pointer.py += (pointer.y - pointer.py) * settle;
      // Virtual Link brings the S6 down as its chapter goes by, and the slider
      // with it, until the reader takes the slider.
      const set = ride.current;
      if (!set.own) {
        set.to = lowered(through(steps, "link", place));
        const value = Math.round(set.to * 100);
        if (set.input && Number(set.input.value) !== value) setRide(set.input, value);
      }
      down += (set.to - down) * (1 - Math.exp(-dt / 110));
      if (Math.abs(set.to - down) < 0.002) down = set.to;
      state.lower = down;

      // On a tall window the car comes down through where a product's words
      // are, and off the road its parts come in from every side: the words
      // wait until they are past.
      chapters.forEach((chapter, i) => {
        if (!chapter.screen) return;
        const on = !(tall || names[i - 1] === "work") || step.i > i || (step.i === i && step.kind === "hold");
        const come = on ? 1 : step.i === i ? Math.min(1, Math.max(0, (step.t - 0.82) / 0.14)) : 0;
        if (chapter.come === come) return;
        chapter.come = come;
        chapter.words.style.setProperty("--come", come.toFixed(3));
      });

      // The work history's road, and the car on it leaning a little into the
      // lane each time it pulls away.
      const { at, pace } = drive(through(steps, "work", place), road.count);
      road.move(at, width, view);
      if (names[step.i] === "work" && step.kind === "hold") {
        const lean = pace * (Math.floor(at) % 2 ? -1 : 1);
        state.yaw6 += lean * 2.4;
        state.x6 += lean * 0.09;
      }
      let ground = null;
      if (state.beam > 0) {
        const { top, bottom } = career.getBoundingClientRect();
        ground = { at, gone: at * road.span(view), span: road.span(view), top: Math.max(0, top), bottom: Math.min(view, bottom) };
      }

      // The way into the city, and driving once there: with its film, and
      // toward the pointer.
      let street = null;
      if (state.cut > 0) {
        const p = through(steps, "city", place);
        const t = into(p);
        const film = city.querySelector("video");
        const driving = t > 0.55 && names[step.i] === "city" && film !== null && !film.paused;
        if (driving) driven += dt;
        const { top, bottom } = city.getBoundingClientRect();
        const sheet = cuts.find((svg) => svg.clientWidth > 0) ?? cuts[0];
        // The film fills its box, its middle on the box's.
        const { x, y, w, h } = boxOf(cityFrame);
        const [across, down, shape] = cityFrame.closest("[data-lens]").dataset.lens.split(",").map(Number);
        const tallest = Math.max(h, w / shape);
        const lens = { x: x + w / 2 + (across - 0.5) * tallest * shape, y: y + h / 2 + (down - 0.5) * tallest };
        const stands = boxOf(citySlot);
        lens.foot = stands.y + stands.h * 0.8;
        street = { t, lens, name: sheet.dataset.cut, rect: boxOf(sheet), driven, driving, top: Math.max(0, top), bottom: Math.min(view, bottom) };
        const lane = Math.min(1, Math.max(0, (t - 0.55) / 0.3));
        state.x4 -= lane * (pointer.px * 0.42 + Math.sin(driven / 2100) * 0.09);
        state.yaw4 -= lane * (pointer.px * 5 + Math.cos(driven / 2100) * 0.8);
        const ground = t < 0.5 ? "volt" : "ink";
        if (city.dataset.ground !== ground) city.dataset.ground = ground;
        // First what is said of it, then what it is.
        const said = [1 - Math.min(1, t / 0.12), Math.min(1, Math.max(0, (p - 0.56) / 0.07))];
        const key = said.map((n) => n.toFixed(2)).join();
        if (key !== saidWas) {
          saidWas = key;
          cityWords.forEach((node, i) => node?.style.setProperty("--said", said[Math.min(i, 1)].toFixed(2)));
        }
      }

      // Which screens the panels are bound for, and the page's own film over
      // one that has landed, so what is pressed and read is the real thing.
      const screens = [];
      for (const { screen } of chapters) {
        if (!screen) continue;
        const i = screens.length;
        const t = state[`s${i}`];
        const frame = screen.querySelector(".clip-box");
        const picture = screen.querySelector("img");
        const video = screen.querySelector("video");
        screens.push(t > 0 && picture ? { rect: boxOf(frame), source: video?.readyState >= 2 ? video : picture } : null);
        const on = t > 0.992 ? "true" : "false";
        if (screen.dataset.on !== on) screen.dataset.on = on;
      }
      const apart = names[step.i] === "parts" && step.kind === "hold";
      // The parts are named while their chapter is held, once it has opened.
      let named = [];
      for (const { board, chapter, labels: own } of boards) {
        const here = names[step.i] === chapter && step.kind === "hold";
        const { from = 0.24, to = 2 } = board.dataset;
        const on = here && step.t > Number(from) && step.t < Number(to) ? "true" : "false";
        if (board.dataset.on !== on) board.dataset.on = on;
        // A phone has room for half of them at a time.
        const half = step.t < 0.6 ? "1" : "2";
        if (here && board.dataset.half !== half) board.dataset.half = half;
        if (here) named = own;
      }

      // The opening words are gone before the car's parts reach them.
      const leaving = step.i === 0 ? 0 : step.i === 1 && step.kind === "enter" ? step.t : 1;
      if (leaving !== gone1) {
        gone1 = leaving;
        opening.style.setProperty("--gone", leaving.toFixed(3));
      }
      fly(through(steps, "real", place), width, view, tall);

      // Left alone at the top, the S4 lets its panels go for a moment.
      const pull = (now - twitch) / 1000;
      const twitching = pull < 1 && place < 0.05;
      if (twitching) state.burst += 0.2 * Math.sin(Math.PI * pull) ** 2;

      // The things in the page that turn: with the pointer, and as they go by.
      let turning = false;
      const near = [];
      for (const thing of things) {
        const rect = boxOf(thing.el);
        if (rect.y > view * 1.15 || rect.y + rect.h < -view * 0.15) continue;
        const middle = (rect.y + rect.h / 2) / view;
        thing.along = thing.along === null ? middle : thing.along + (middle - thing.along) * (1 - Math.exp(-dt / 110));
        if (Math.abs(middle - thing.along) > 0.0008) turning = true;
        else thing.along = middle;
        near.push({
          ...thing,
          rect,
          yaw: pointer.px * 0.22 + Math.max(-0.6, Math.min(0.6, thing.along - 0.5)) * (coarse ? 0.5 : 0.26),
          pitch: pointer.py * 0.12,
          solved: (0.95 - thing.along) / 0.55,
        });
      }

      const still = Math.abs(pointer.x - pointer.px) + Math.abs(pointer.y - pointer.py) <= 0.002;
      if (empty(state)) {
        const moving = place !== to || turning || (near.length > 0 && !still);
        if (!moving) before = 0;
        return { now, state: null, things: near, moving };
      }

      const slots = [step.kind === "enter" ? step.i - 1 : step.i, step.i].map((i) => chapters[i].slot).map((s) => s && boxOf(s));
      const [from, here] = slots;
      const full = { x: 0, y: 0, w: width, h: view };
      // Beside a list it is in its own column before the list comes up.
      const t = ease(Math.min(1, step.t / (names[step.i] === "more" ? 0.6 : 1)));
      const slot = step.kind === "enter" ? between(from ?? here ?? full, here ?? from ?? full, t) : here ?? full;

      const float = apart && !coarse ? 1 : 0;
      const moving =
        place !== to || behind > 0 || down !== set.to || float > 0 || twitching || turning || Boolean(street?.driving) || !still;
      if (!moving) before = 0;
      return { now, state, slot, screens, things: near, labels: named, road: ground, city: street, px: pointer.px, py: pointer.py, float, moving };
    };

    // And until then the opening is a film of itself (reel.js), which the page
    // may have started already.
    let film = null;
    import("./reel").then(({ play }) => {
      if (!gone && place === null) film = play(window.early?.film);
    }, () => {});

    // Until the car is up the photographs still fly: that needs no car.
    let waiting = 0;
    const early = () => {
      waiting = 0;
      if (place !== null || gone || !canvas.current) return;
      const { clientWidth: width, clientHeight: view } = canvas.current;
      const { steps, to } = where(view);
      ahead(stepAt(steps, to));
      fly(through(steps, "real", to), width, view, width < view * 0.86);
      road.move(drive(through(steps, "work", to), road.count).at, width, view);
    };
    const wake = () => {
      if (place === null && !waiting) waiting = requestAnimationFrame(early);
      scene.current?.wake();
    };
    early();
    const timers = [];
    for (const { img } of roll) if (!img.complete) img.addEventListener("load", wake, { once: true });

    // A keyboard's reader is taken to what they have tabbed to: a photograph
    // when it is its own size, a film when its screen has landed, the top of the page. Only for
    // Tab, so closing a photograph leaves the page where it was.
    let tabbed = -1e9;
    const key = (e) => {
      if (e.key === "Tab") tabbed = e.timeStamp;
    };
    const focused = (e) => {
      if (e.timeStamp - tabbed > 150) return;
      const section = e.target.closest("[data-chapter]");
      const photo = roll.findIndex((p) => p.el.contains(e.target));
      let p = null;
      const stop = Math.max(road.stopOf(e.target), road.linkOf(e.target));
      if (photo >= 0) p = abreast(photo, roll.length, cover);
      else if (stop >= 0) p = stopAt(stop, road.count);
      else if (city.contains(e.target)) p = 0.75;
      else if (e.target.closest("[data-screen]")) p = 0.75;
      // The first chapter's words go as the page leaves it.
      else if (section?.dataset.chapter === "hero") p = 0;
      if (p !== null) goTo({ section, through: p });
    };
    // A stop chosen from the list is driven to.
    const chosen = (e) => {
      const stop = road.linkOf(e.target);
      if (stop < 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      goTo({ section: career, through: stopAt(stop, road.count), behavior: "smooth" });
    };
    el.addEventListener("click", chosen);
    el.addEventListener("keydown", key);
    el.addEventListener("focusin", focused);
    const point = (e) => {
      if (e.pointerType !== "mouse") return;
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
      wake();
    };
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    window.addEventListener("pointermove", point, { passive: true });

    /** Where the page is now, as the scene asks before it draws. */
    const at = () => {
      const { clientWidth: width, clientHeight: view } = canvas.current;
      const { steps, to } = where(view);
      const { ground, six } = stateAt(names, steps, to, width < view * 0.86);
      const chapter = stepAt(steps, to).i;
      return { ground, six: around(six), early: chapter <= names.indexOf("intro"), past: (name) => chapter >= names.indexOf(name) };
    };

    import("../three/teardown/scene.js")
      .then(({ mountTeardown }) => {
        if (gone || !canvas.current) return;
        scene.current = mountTeardown(canvas.current, {
          cars: askForCars,
          at,
          mostRatio: coarse ? 1.75 : 2,
          read,
          things,
          films: chapters.filter((c) => c.screen).map((c) => c.screen.querySelector("img")),
          // Whether the S6 is there: without it its chapters show their
          // pictures instead (teardown.css).
          onSix: (here) => {
            el.dataset.six = here ? "on" : "off";
          },
          onReady: () => {
            if (gone) return;
            // Words already being read stay; only those still to come wait.
            for (const words of el.querySelectorAll('[data-rise=""]')) {
              if (words.getBoundingClientRect().top < window.innerHeight) words.dataset.rise = "in";
            }
            setStage("live");
            // Over the page until the cars are on it.
            requestAnimationFrame(() => requestAnimationFrame(() => film?.stop()));
            // Unlocked: both cars blink, as they do at a key.
            timers.push(setTimeout(() => scene.current?.flash(), 450));
            const stir = () => {
              if (window.scrollY > 40 || document.hidden) return;
              twitch = performance.now();
              wake();
            };
            timers.push(setTimeout(stir, 3200), setInterval(stir, 7500));
          },
          onFail: off,
        });
      })
      .catch(off);

    return () => {
      gone = true;
      film?.stop();
      album.stop();
      timers.forEach(clearTimeout);
      cancelAnimationFrame(waiting);
      el.removeEventListener("click", chosen);
      el.removeEventListener("keydown", key);
      el.removeEventListener("focusin", focused);
      query.removeEventListener("change", off);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
      window.removeEventListener("pointermove", point);
      scene.current?.stop();
      scene.current = null;
    };
  }, [root, canvas, ride]);

  // Words come up as they are reached. Only with the car up: without it
  // nothing on the page moves, and nothing waits to be shown.
  useEffect(() => {
    if (stage !== "live") return undefined;
    const seen = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          target.dataset.rise = "in";
          seen.unobserve(target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    root.current.querySelectorAll('[data-rise=""]').forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, [root, stage]);

  return [stage, scene];
}
