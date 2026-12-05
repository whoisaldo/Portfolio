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

test("a screen with no whole picture of its own opens itself, and its page keeps its layout", async () => {
  for (const slug of ["clawtrate", "exerly-fitness"]) {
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
      await act(async () => li.querySelector("button").click());
      assert.equal(page.viewer().getAttribute("src"), src, slug);
      assert.equal(page.viewer().getAttribute("alt"), li.querySelector("img").getAttribute("alt"), slug);
    } finally {
      await page.done();
    }
  }
});
