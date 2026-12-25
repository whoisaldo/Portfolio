// NIGHT CITY cut out of the page (src/front/cut.js, src/three/teardown/plate.js).
import test from "node:test";
import assert from "node:assert/strict";
import { CUT, grown, into, pathOf } from "../src/front/cut.js";
import { edgesOf } from "../src/three/teardown/drawn.js";
import { sheet } from "../src/three/teardown/plate.js";

const inside = ([x, y], points) => points.reduce((odd, [x1, y1], i) => {
  const [x2, y2] = points[(i + 1) % points.length];
  return y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !odd : odd;
}, false);

/** How many of the sheet's triangles cover a point. */
function covers(geometry, [x, y]) {
  const at = geometry.attributes.position;
  const { index } = geometry;
  let n = 0;
  for (let i = 0; i < index.count; i += 3) {
    const corners = [0, 1, 2].map((k) => [at.getX(index.getX(i + k)), at.getY(index.getX(i + k))]);
    if (inside([x, y], corners)) n++;
  }
  return n;
}

for (const [name, cut] of Object.entries(CUT))
  test(`${name}: the sheet is whole but for the letters`, () => {
    const geometry = sheet(cut);
    let holes = 0;
    for (let x = -0.4; x < cut.w + 0.4; x += 0.0173)
      for (let y = -0.4; y < cut.h + 0.4; y += 0.0191) {
        const open = cut.letters.some((points) => inside([x, y], points));
        if (open) holes++;
        assert.equal(covers(geometry, [x, y]) > 0, !open, `${x.toFixed(3)}, ${y.toFixed(3)}`);
      }
    assert.ok(holes > 200);
    assert.ok(covers(geometry, [-55, 3]) && covers(geometry, [55, -55]) && covers(geometry, [2, 55]), "out to its edges");
  });

test("the page goes in by the middle of a letter's upright", () => {
  for (const { letters, focus: [x, y] } of Object.values(CUT)) {
    const letter = letters.find((points) => inside([x, y], points));
    assert.ok(letter);
    for (const d of [-0.066, 0.066]) assert.ok(inside([x + d, y], letter), "as far to one side as the other");
    for (const d of [-0.071, 0.071]) assert.ok(!inside([x + d, y], letter));
  }
});

test("it only ever comes nearer, from its own size, after there has been time to read it", () => {
  assert.equal(into(0.1), 0);
  assert.equal(into(0.6), 1);
  assert.equal(grown(0, 40), 1);
  let last = 0;
  for (let t = 0; t <= 1; t += 0.01) {
    assert.ok(grown(t, 40) >= last);
    last = grown(t, 40);
  }
  assert.ok(Math.abs(last - 40) < 0.1);
});

test("the SVG that stands in for it has the same letters", () => {
  for (const cut of Object.values(CUT)) assert.equal(pathOf(cut).match(/M/g).length, cut.letters.length + 1);
});

test("the car is drawn exactly where a letter is, by the edges it is given", () => {
  for (const cut of Object.values(CUT)) {
    const edges = edgesOf(cut);
    assert.ok(edges.length <= 72, `${edges.length} edges, and the shader has room for 72`);
    const open = ([x, y]) => edges.reduce((is, [x1, y1, x2, y2]) => (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !is : is), false);
    const [fx, fy] = cut.focus;
    for (let x = fx - 0.6; x < fx + 0.6; x += 0.023) for (let y = fy - 0.36; y < fy + 1; y += 0.029) assert.equal(open([x, y]), cut.letters.some((points) => inside([x, y], points)), `${x}, ${y}`);
  }
});
