// test/home-rooms.test.mjs: the homepage's light (src/three/teardown/rooms.js),
// against three's PMREMGenerator, whose picture it makes. What its shaders
// work out for every point is worked out here the same way, in numbers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { roughSamples, softSamples } from "../src/three/teardown/rooms.js";

const LEVELS = 11;

// importanceSampleGGX_VNDF and what its main() does with it, looking straight
// at the surface (V = N = z), from node_modules/three/src/extras/PMREMGenerator.js.
function threes(level) {
  const [to, from] = [level / (LEVELS - 1), (level - 1) / (LEVELS - 1)];
  const roughness = Math.sqrt(to * to - from * from) * (to * 1.25);
  const alpha = roughness * roughness;
  const samples = [];
  for (let i = 0; i < 256; i++) {
    let bits = i;
    bits = ((bits << 16) | (bits >>> 16)) >>> 0;
    bits = (((bits & 0x55555555) << 1) | ((bits & 0xaaaaaaaa) >>> 1)) >>> 0;
    bits = (((bits & 0x33333333) << 2) | ((bits & 0xcccccccc) >>> 2)) >>> 0;
    bits = (((bits & 0x0f0f0f0f) << 4) | ((bits & 0xf0f0f0f0) >>> 4)) >>> 0;
    bits = (((bits & 0x00ff00ff) << 8) | ((bits & 0xff00ff00) >>> 8)) >>> 0;
    const [x, y] = [i / 256, bits * 2.3283064365386963e-10];
    const r = Math.sqrt(x);
    // T1 = x, T2 = cross(V, T1) = y, and s = 1.
    const [t1, t2] = [r * Math.cos(2 * Math.PI * y), r * Math.sin(2 * Math.PI * y)];
    const n = Math.sqrt(Math.max(0, 1 - t1 * t1 - t2 * t2));
    const h = [alpha * t1, alpha * t2, Math.max(0, n)];
    const long = Math.hypot(...h);
    const [hx, hy, hz] = h.map((v) => v / long);
    const l = [2 * hz * hx, 2 * hz * hy, 2 * hz * hz - 1];
    samples.push([...l, Math.max(l[2], 0)]);
  }
  return samples;
}

// The shaders themselves are not run here, and what three reads the picture with
// is three's. So a three with another of either says so.
test("three makes and reads its picture as it did when this was written", () => {
  const read = (file) => readFileSync(new URL(`../node_modules/three/src/${file}`, import.meta.url));
  const print = createHash("sha256").update(read("extras/PMREMGenerator.js")).update(read("renderers/shaders/ShaderChunk/cube_uv_reflection_fragment.glsl.js")).digest("hex").slice(0, 16);
  assert.equal(print, "5b5374d1a8a92ff5", "three has changed them: compare src/three/teardown/rooms.js with PMREMGenerator again, on the page as well, and put the new print here");
});

const close = (a, b) => a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < 1e-6, `${a} is not ${b}`));

test("a rough surface gathers light from where three has it, as much from each", () => {
  for (let level = 1; level < LEVELS; level++) {
    const theirs = threes(level);
    const sum = theirs.reduce((all, [, , , weight]) => all + weight, 0);
    roughSamples(level).forEach((sample, i) => close(sample, [...theirs[i].slice(0, 3), theirs[i][3] / sum]));
  }
});

test("the softening is a bell curve's, all of it", () => {
  const samples = softSamples();
  assert.equal(samples.length, 20);
  assert.ok(Math.abs(samples.reduce((all, [, , , weight]) => all + weight, 0) - 1) < 1e-9);
  for (const [x, y, z] of samples) {
    assert.ok(Math.abs(Math.hypot(x, y, z) - 1) < 1e-9);
    assert.ok(Math.acos(z) <= (3 * 0.02) / Math.SQRT2 + 1e-9, "within three deviations");
  }
});
