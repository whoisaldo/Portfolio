import test from "node:test";
import assert from "node:assert/strict";
import { BOXES, STREET, WELL, megabuildingModel } from "../src/world/megabuilding.js";

// The four long signs up the block's face (mega_kit.py MB_SIGNS).
const SIGNS = [-30, -9, 14, 33];

test("nothing that hangs off the megabuilding is over the road, or low enough to meet", () => {
  for (const { x, y, z } of BOXES) {
    assert.ok(z < STREET - 1, `${x} comes out to ${z}`);
    assert.ok(y[0] >= 22 && y[1] > y[0] && x[1] > x[0]);
  }
  const { position } = megabuildingModel().attributes;
  let low = Infinity;
  let out = -Infinity;
  for (let i = 0; i < position.count; i++) {
    for (const v of [position.getX(i), position.getY(i), position.getZ(i)]) assert.ok(Number.isFinite(v));
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    if (z > -744.5) low = Math.min(low, y);
    // (Lower than that is only the way in: its lamps and their light.)
    else if (y < 14) assert.ok(Math.abs(x) <= 5 && z > -765 && y > 0.1 && y < 4, `${x}, ${y}, ${z}`);
    out = Math.max(out, position.getZ(i));
  }
  assert.ok(low > 14, `the lowest of it over the street is at ${low}`);
  assert.ok(out < STREET, `and the furthest out at ${out}`);
  assert.ok(position.count / 3 < 12000);
});

test("the four signs up its face stay clear, and no two boxes meet", () => {
  for (const { x } of BOXES) for (const s of SIGNS) assert.ok(s + 1.1 < x[0] || s - 1.1 > x[1], `${x} hides the sign at ${s}`);
  BOXES.forEach((a, i) => BOXES.slice(i + 1).forEach((b) => {
    assert.ok(a.x[1] < b.x[0] || b.x[1] < a.x[0] || a.y[1] < b.y[0] || b.y[1] < a.y[0], `${a.x} ${a.y} and ${b.x} ${b.y}`);
  }));
});

test("its name is on the one box that looks down the avenue", () => {
  const named = BOXES.filter((b) => b.name);
  assert.equal(named.length, 1);
  assert.ok(named[0].x[0] < 0 && named[0].x[1] > 0);
  assert.ok(WELL.top > 80);
});
