// The film's paintings in relief: what is drawn on top of one is put where the
// painting has gone, and every painting has its depth.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { ncartAt } from "../src/components/intro/overpass.js";
import { posterView } from "../src/components/intro/poster-view.js";
import { seen } from "../src/components/intro/relief.js";

test("a point of a painting is found where the shader draws it", () => {
  // What the shader does the other way about: from the picture to the drawing.
  const from = ({ move, still, centre }, [x, y], near) => {
    const d = near - still;
    return [(x - centre[0]) / (1 + move[2] * d) + centre[0] - move[0] * d, (y - centre[1]) / (1 + move[2] * d) + centre[1] - move[1] * d];
  };
  const view = { move: [0.04, -0.07, 0.4], still: 0.45, centre: [0.505, 0.3] };
  for (const at of [[0.2, 0.9], [0.505, 0.3], [0.77, 0.12]]) for (const near of [0, 0.45, 0.8, 1]) {
    const [x, y, scale] = seen(view, at, near);
    const back = from(view, [x, y], near);
    assert.ok(Math.hypot(back[0] - at[0], back[1] - at[1]) < 1e-9);
    assert.ok(scale > 0.5 && scale < 2);
    if (near === view.still) assert.ok(Math.hypot(x - at[0], y - at[1]) < 1e-9 && scale === 1);
  }
});

test("every painting with a depth has it, small, three pictures to a strip", () => {
  const at = new URL("../src/assets/Intro/", import.meta.url);
  const loader = ["cels.js", "poster.js"].map((name) => readFileSync(new URL(`../src/components/intro/${name}`, import.meta.url), "utf8")).join("");
  const depths = readdirSync(new URL("depth/", at));
  let bytes = 0;
  for (const name of depths) {
    const file = readFileSync(new URL(`depth/${name}`, at));
    bytes += file.length;
    assert.ok(loader.includes(`Intro/depth/${name}"`), `${name} is not used`);
    assert.ok(readdirSync(at).includes(name), `${name} has no painting`);
    // (A lossy WebP's size: fourteen bits each, from the frame's own header.)
    assert.equal(file.toString("latin1", 12, 16), "VP8 ");
    const [wide, tall] = [file.readUInt16LE(26) & 0x3fff, file.readUInt16LE(28) & 0x3fff];
    assert.equal(wide % 3, 0);
    assert.equal(Math.max(wide / 3, tall), 512);
  }
  assert.equal(depths.length, 12);
  assert.ok(bytes < 300_000);
});

test("the title's lens never looks past the edge of its painting, and going in ends far nearer than it began", () => {
  for (let time = 0; time < 60; time += 0.7) for (const x of [-1, 0, 1]) for (const y of [-1, 1]) {
    const view = posterView(time, { gaze: [x, y] });
    // The frame's edges, for what is furthest and what is nearest: the
    // painting's own edge is outside of them.
    for (const near of [0, 0.25, 0.75, 1]) {
      const [left, top] = seen(view, [0, 0], near);
      const [right, foot] = seen(view, [1, 1], near);
      assert.ok(left <= 0.002 && top <= 0.002 && right >= 0.998 && foot >= 0.998, `${[left, top, right, foot]} at ${time}`);
    }
  }
  const [before, after] = [0, 1].map((gone) => posterView(4, { gone }).zoom);
  assert.ok(after > before * 1.3);
});

test("the NCART behind them comes, goes by and is gone, one at a time", () => {
  let last = null;
  let seenIt = 0;
  for (let time = 0; time < 30; time += 1 / 30) {
    const train = ncartAt(time);
    if (train && last) assert.ok(train.nose < last.nose && train.x <= last.x && train.size >= last.size);
    if (train) { seenIt++; assert.ok(train.power >= 0 && train.power <= 1 && Number.isFinite(train.y)); }
    last = train;
  }
  assert.ok(seenIt > 150 && seenIt < 500);
});
