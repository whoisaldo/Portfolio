// The film's paintings in relief: what is drawn on top of one is put where the
// painting has gone, and every painting has its depth.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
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
  const loader = readFileSync(new URL("../src/components/intro/cels.js", import.meta.url), "utf8");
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
  assert.equal(depths.length, 11);
  assert.ok(bytes < 300_000);
});
