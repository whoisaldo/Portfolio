// test/preview-place.test.mjs: where the homepage's product preview goes,
// and which picture it asks for (src/front/preview-place.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { EDGE, GAP, coverVariant, paneSize, paneTop } from "../src/front/preview-place.js";

test("the pane is 16:10, 288 by 180 up to 1439px wide and 368 by 230 from 1440", () => {
  assert.deepEqual(paneSize(1280), { width: 288, height: 180 });
  assert.deepEqual(paneSize(1439), { width: 288, height: 180 });
  assert.deepEqual(paneSize(1440), { width: 368, height: 230 });
  assert.deepEqual(paneSize(2560), { width: 368, height: 230 });
  for (const w of [1280, 1440]) assert.equal(paneSize(w).width / paneSize(w).height, 1.6);
});

test("its left edge is 32px past the column, and it stays 16px inside the window", () => {
  assert.equal(GAP, 32);
  assert.equal(EDGE, 16);
});

test("it is centred on the row", () => {
  // A 90px row at 400 in a 900px window: its middle is 445.
  assert.equal(paneTop(400, 90, 230, 900), 445 - 115);
  assert.equal(paneTop(400, 90, 180, 900), 445 - 90);
});

test("near the top or the bottom of the window it is held 16px inside", () => {
  assert.equal(paneTop(10, 90, 230, 900), 16);
  assert.equal(paneTop(-300, 90, 230, 900), 16);
  assert.equal(paneTop(850, 90, 230, 900), 900 - 16 - 230);
  assert.equal(paneTop(2000, 90, 180, 900), 900 - 16 - 180);
});

test("the picture is the smallest variant that covers the pane at 2x, or the largest there is", () => {
  const poster = { 1280: "p-1280", 1920: "p-1920" };
  assert.deepEqual(coverVariant(poster, 2 * 368), [1280, "p-1280"]);
  assert.deepEqual(coverVariant(poster, 2 * 288), [1280, "p-1280"]);
  assert.deepEqual(coverVariant({ 320: "s", 640: "m", 1280: "l" }, 576), [640, "m"]);
  assert.deepEqual(coverVariant({ 718: "card" }, 2 * 368 - 64), [718, "card"]);
  assert.deepEqual(coverVariant({ 500: "small" }, 736), [500, "small"]);
  assert.equal(coverVariant(undefined, 736), null);
});
