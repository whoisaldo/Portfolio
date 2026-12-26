// test/part.test.mjs: a part of the site drawn at once when its file is in
// (src/lib/part.js), which React on its own holds back for 300 ms.
import { window } from "./dom.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import React, { Suspense } from "react";
import { createRoot } from "react-dom/client";
import { part } from "../src/lib/part.js";
import { inCase, reloadForNewBuild } from "../src/lib/stale-build.js";

globalThis.IS_REACT_ACT_ENVIRONMENT = false;
const h = React.createElement;
const wait = (ms) => new Promise((go) => setTimeout(go, ms));

async function drawn(Part, times = 12) {
  const box = window.document.createElement("div");
  window.document.body.append(box);
  const root = createRoot(box);
  root.render(h(Suspense, { fallback: "waiting" }, h(Part)));
  const seen = new Set();
  for (let i = 0; i < times; i++) {
    await wait(5);
    seen.add(box.textContent);
  }
  root.unmount();
  return [...seen].filter(Boolean);
}

test("one asked for beforehand is drawn the first time, with nothing in its place before", async () => {
  let asked = 0;
  const Page = part(async () => {
    asked++;
    return { default: () => "the page" };
  });
  await Page.ask();
  assert.deepEqual(await drawn(Page), ["the page"]);
  await Page.ask();
  assert.equal(asked, 1, "and its file is asked for once");
});

test("one that was not is asked for as it is drawn", async () => {
  const Page = part(async () => ({ default: () => "the page" }));
  assert.equal((await drawn(Page))[0], "waiting");
});

test("one that failed can be asked for again", async () => {
  let asked = 0;
  const Page = part(async () => {
    if (++asked === 1) throw new Error("the line went");
    return { default: () => "the page" };
  });
  await assert.rejects(Page.ask(), /the line went/);
  await Page.ask();
  assert.deepEqual(await drawn(Page), ["the page"]);
});

test("one that fails before anyone wanted it is asked for again when they do, and only then is the page loaded again", async () => {
  // As Vite says it: once for each time the file is asked for and is not there.
  let loads = 0;
  const { location } = window;
  Object.defineProperty(window, "location", { configurable: true, value: { reload: () => loads++ } });
  let asked = 0;
  const Page = part(async () => {
    asked++;
    await wait(10);
    reloadForNewBuild();
    if (asked === 1) throw new Error("not there");
    return { default: () => "the page" };
  });
  const reached = inCase(Page.ask);
  // (After the 300 ms.)
  assert.equal((await drawn(Page, 90)).at(-1), "the page");
  await reached;
  assert.deepEqual([asked, loads], [2, 1]);
  Object.defineProperty(window, "location", { configurable: true, value: location });
});
