// test/preview-place.test.mjs: where the homepage's product preview goes,
// which row it follows and which picture it asks for
// (src/front/preview-place.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { EDGE, GAP, RIGHT, WIDEST, coverVariant, followed, inRightMargin, paneSize, paneTop } from "../src/front/preview-place.js";

// The margin beside the homepage's 672px column (624px of text inside 24px
// of padding) at a window w wide: from the text's right edge to the window's.
const margin = (w) => w - ((w - 672) / 2 + 648);

test("the pane is 16:10 and keeps 24px from the window's edge: 352 by 220 at 1440, 272 by 170 at 1280", () => {
  assert.equal(margin(1440), 408);
  assert.deepEqual(paneSize(margin(1440)), { width: 352, height: 220 });
  assert.deepEqual(paneSize(margin(1280)), { width: 272, height: 170 });
  for (const w of [1280, 1366, 1440, 1600]) {
    const { width, height } = paneSize(margin(w));
    assert.ok(Math.abs(width / height - 1.6) < 0.01, `${w}: ${width}x${height}`);
    assert.ok(margin(w) - GAP - width >= RIGHT, `${w}: ${width} leaves ${margin(w) - GAP - width}px`);
  }
});

test("it is never wider than 368", () => {
  assert.equal(WIDEST, 368);
  assert.deepEqual(paneSize(margin(1920)), { width: 368, height: 230 });
  assert.deepEqual(paneSize(GAP + RIGHT + 368), { width: 368, height: 230 });
});

test("its left edge is 32px past the column, and it stays 16px inside the window", () => {
  assert.equal(GAP, 32);
  assert.equal(RIGHT, 24);
  assert.equal(EDGE, 16);
});

test("it is centred on the row", () => {
  // A 90px row at 400 in a 900px window: its middle is 445.
  assert.equal(paneTop(400, 90, 220, 900), 445 - 110);
  assert.equal(paneTop(400, 90, 170, 900), 445 - 85);
});

test("near the top or the bottom of the window it is held 16px inside", () => {
  assert.equal(paneTop(10, 90, 220, 900), 16);
  assert.equal(paneTop(-300, 90, 220, 900), 16);
  assert.equal(paneTop(850, 90, 220, 900), 900 - 16 - 220);
  assert.equal(paneTop(2000, 90, 170, 900), 900 - 16 - 170);
});

test("it follows whichever of the pointer and the keyboard acted last, and the other when that one has none", () => {
  // The review's case: the pointer parked on Clawtrate, the focus moved on.
  assert.equal(followed({ last: "focus", pointed: "clawtrate", focused: "eternal-monitor" }), "eternal-monitor");
  assert.equal(followed({ last: "pointer", pointed: "clawtrate", focused: "eternal-monitor" }), "clawtrate");
  assert.equal(followed({ last: "focus", pointed: "clawtrate", focused: null }), "clawtrate");
  assert.equal(followed({ last: "pointer", pointed: null, focused: "eternal-monitor" }), "eternal-monitor");
  assert.equal(followed({ last: "pointer", pointed: null, focused: null }), null);
});

test("what fades is what sits in the margin right of the column, beside the section", () => {
  const section = { top: 100, bottom: 500 };
  const box = (left, top, w = 100, h = 100) => ({ left, top, right: left + w, bottom: top + h });
  assert.equal(inRightMargin(box(1100, 120), 1032, section), true);
  assert.equal(inRightMargin(box(1100, 430), 1032, section), true);
  assert.equal(inRightMargin(box(200, 120), 1032, section), false, "the left margin");
  assert.equal(inRightMargin(box(1100, 600), 1032, section), false, "below the section");
  assert.equal(inRightMargin(box(950, 120), 1032, section), false, "its middle over the column");
  assert.equal(inRightMargin(box(1100, 120, 0, 0), 1032, section), false, "not drawn");
});

test("the picture is the smallest variant that covers the pane at 2x, or the largest there is", () => {
  const poster = { 1280: "p-1280", 1920: "p-1920" };
  assert.deepEqual(coverVariant(poster, 2 * 352), [1280, "p-1280"]);
  assert.deepEqual(coverVariant(poster, 2 * 272), [1280, "p-1280"]);
  assert.deepEqual(coverVariant({ 320: "s", 640: "m", 1280: "l" }, 576), [640, "m"]);
  assert.deepEqual(coverVariant({ 718: "card" }, 2 * 352 - 64), [718, "card"]);
  assert.deepEqual(coverVariant({ 500: "small" }, 736), [500, "small"]);
  assert.equal(coverVariant(undefined, 736), null);
});
