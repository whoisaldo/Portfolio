// test/work-shots.test.mjs: a project page's screens (src/front/WorkPage.jsx)
// mounted in happy-dom with the site's own data. A screen that names a whole
// picture (`full`) shows its crop on the page and opens the whole picture in
// the viewer; a screen without one opens itself, as before.
import { window } from "./dom.mjs";
import { test, after } from "node:test";
import assert from "node:assert/strict";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { loadModule, unload } from "./page.mjs";
import { cropsOnly, wideShots } from "../src/front/shot-rows.js";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
after(unload);

// What the page asks of the browser and happy-dom does not have: nothing
// comes into view, nothing asks for less motion.
window.matchMedia = (q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
globalThis.matchMedia = window.matchMedia;
class Unseen {
  observe() {}
  unobserve() {}
  disconnect() {}
}
window.IntersectionObserver = Unseen;
globalThis.IntersectionObserver = Unseen;
window.scrollTo = () => {};
const dialog = window.HTMLDialogElement.prototype;
dialog.showModal ??= function () {
  this.setAttribute("open", "");
};
dialog.close ??= function () {
  this.removeAttribute("open");
};

async function mountPage(slug) {
  const { default: WorkPage } = await loadModule("/src/front/WorkPage.jsx");
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => {
    root.render(
      React.createElement(
        MemoryRouter,
        { initialEntries: [`/work/${slug}`] },
        React.createElement(Routes, null, React.createElement(Route, { path: "/work/:slug", element: React.createElement(WorkPage) })),
      ),
    );
  });
  const items = () => [...host.querySelectorAll("section[aria-labelledby=screens] li")];
  const viewer = () => host.querySelector("dialog img");
  const done = async () => {
    await act(async () => root.unmount());
    host.remove();
  };
  return { host, items, viewer, done };
}

// A button's description: the text of what aria-describedby points at.
const descriptionOf = (button) =>
  button
    .getAttribute("aria-describedby")
    .split(" ")
    .map((id) => button.ownerDocument.getElementById(id)?.textContent)
    .join(" ");

const project = async (slug) => {
  const { featuredProjects, frontProjects } = await loadModule("/src/data/projects.js");
  return [...featuredProjects, ...frontProjects].find((p) => p.slug === slug);
};

test("only a list of stills that each name a whole picture is laid out as crops", () => {
  const crop = { image: { src: "a" }, full: { image: { src: "A" }, alt: "All of a" } };
  const whole = { image: { src: "b" } };
  const loop = { video: { webm: "c" } };
  assert.equal(cropsOnly([crop, crop, crop]), true);
  assert.equal(cropsOnly([crop, whole]), false);
  assert.equal(cropsOnly([crop, loop]), false);
  assert.equal(cropsOnly([]), false);
  // A `full` without a picture in it is not one.
  assert.equal(cropsOnly([{ image: { src: "a" }, full: { alt: "nothing" } }]), false);
});

test("Eternal Monitor and Clawtrate show each screen's crop on the page and open its whole picture in the viewer", async () => {
  for (const slug of ["eternal-monitor", "clawtrate"]) await cropPage(slug);
});

async function cropPage(slug) {
  const p = await project(slug);
  const page = await mountPage(slug);
  try {
    const items = page.items();
    assert.equal(items.length, p.shots.length);
    // The rows: in the page's order, the first of an odd run takes the whole
    // row, and every one shares its row's mat and caption tracks.
    const wide = wideShots(p.shots);
    assert.deepEqual([...wide].map((s) => s.title), p.shots.length % 2 ? [p.shots[0].title] : []);
    for (const [i, li] of items.entries()) {
      const shot = p.shots[i];
      assert.match(li.className, /sm:grid-rows-subgrid/, shot.title);
      assert.equal(/sm:col-span-2/.test(li.className), wide.has(shot), shot.title);
      const img = li.querySelector("img");
      // The crop, never drawn wider than half its pixels, in a button named
      // for what it does and described by the crop's alt text, which the
      // picture then leaves to it so it is read once.
      assert.equal(img.getAttribute("src"), shot.image.src, shot.title);
      const button = li.querySelector("button");
      assert.equal(button.getAttribute("aria-label"), `Open full image: ${shot.title}`);
      assert.equal(descriptionOf(button), shot.alt);
      assert.equal(img.getAttribute("alt"), "");
      assert.equal(img.getAttribute("width"), String(shot.image.width));
      assert.equal(img.style.maxWidth, `min(100%, ${shot.image.width / 2}px)`);
      assert.equal(li.querySelector("figcaption p").textContent, shot.title);
    }
    // Each screen opens its whole picture, with that picture's alt text,
    // and the screen's title and caption under it, which name and describe
    // the dialog.
    for (const [i, li] of items.entries()) {
      const shot = p.shots[i];
      await act(async () => li.querySelector("button").click());
      const d = page.host.querySelector("dialog");
      assert.ok(d.hasAttribute("open"), shot.title);
      assert.equal(page.viewer().getAttribute("src"), shot.full.image.src, shot.title);
      assert.notEqual(shot.full.image.src, shot.image.src);
      assert.equal(page.viewer().getAttribute("alt"), shot.full.alt);
      assert.equal(document.getElementById(d.getAttribute("aria-labelledby")).textContent, shot.title);
      assert.equal(document.getElementById(d.getAttribute("aria-describedby")).textContent, shot.caption);
    }
    // And the viewer steps through the whole pictures in page order.
    await act(async () => page.host.querySelector("button[aria-label='Next photo']").click());
    assert.equal(page.viewer().getAttribute("src"), p.shots[0].full.image.src);
    if (slug === "eternal-monitor") {
      // The iPad's panel has a frame rate and a delay in its corner; the
      // caption, which says they are demo data, is in the viewer with it.
      const panel = p.shots.findIndex((s) => s.title === "Change it from the iPad");
      await act(async () => items[panel].querySelector("button").click());
      assert.match(page.host.querySelector("dialog").textContent, /the numbers are demo data/);
    }
  } finally {
    await page.done();
  }
}

test("a screen with no whole picture of its own opens itself, and its page keeps its layout", async () => {
  for (const slug of ["exerly-fitness"]) {
    const p = await project(slug);
    const page = await mountPage(slug);
    try {
      const items = page.items();
      assert.ok(items.length > 0, slug);
      for (const li of items) assert.doesNotMatch(li.className, /subgrid|row-span/, slug);
      const li = items.find((l) => !l.querySelector("video"));
      const src = li.querySelector("img").getAttribute("src");
      const shot = p.shots.find((s) => s.image?.src === src);
      assert.ok(shot && !shot.full, slug);
      const button = li.querySelector("button");
      assert.equal(button.getAttribute("aria-label"), `Open full image: ${shot.title ?? shot.label}`, slug);
      await act(async () => button.click());
      assert.equal(page.viewer().getAttribute("src"), src, slug);
      assert.equal(page.viewer().getAttribute("alt"), descriptionOf(button), slug);
      assert.equal(page.host.querySelector("dialog").textContent.includes(shot.title ?? shot.label), true, slug);
    } finally {
      await page.done();
    }
  }
});

test("the homepage's photo viewer, given no title or caption, is as it was", async () => {
  const { default: Lightbox } = await loadModule("/src/front/Lightbox.jsx");
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => {
      root.render(React.createElement(Lightbox, { photos: [{ src: "/a.webp", alt: "A photo" }], index: 0, onChange() {}, onClose() {} }));
    });
    const d = host.querySelector("dialog");
    assert.equal(d.getAttribute("aria-label"), "Photo");
    assert.equal(d.hasAttribute("aria-labelledby"), false);
    assert.equal(d.hasAttribute("aria-describedby"), false);
    assert.equal(d.querySelectorAll("p").length, 0, "no caption band");
    assert.equal(d.querySelector("img").getAttribute("alt"), "A photo");
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
});
