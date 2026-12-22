import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { along, createRoads, OFF } from "../src/braindance/roam/guide.js";
import { CAST, STOPS, nextStop, stopOf } from "../src/braindance/roam/people.js";
import { rollcallOf } from "../src/braindance/roam/rollcall.js";

const graph = JSON.parse(readFileSync(new URL("../public/scenes/world/road-graph.json", import.meta.url)));
const roads = createRoads(graph);

test("everybody is somewhere: a stop each, by name, and the road goes near all of them", () => {
  const names = CAST.map((c) => c.name);
  for (const name of ["Maine", "Dorio", "Rebecca", "Kiwi", "Pilar", "Faraday", "Adam Smasher", "David Martinez", "Lucy", "NCPD"]) assert.ok(names.includes(name), name);
  assert.equal(new Set(CAST.map((c) => c.id)).size, CAST.length);
  assert.equal(STOPS[0].id, "crew", "Maine's crew first");
  for (const s of STOPS) assert.ok(roads.nearest(...s.at).d < 40, `${s.id} is ${roads.nearest(...s.at).d} from a road`);
});

test("from anywhere there is a way to each, unbroken, in the lane, that ends by them", () => {
  for (const from of [{ x: 1.85, z: -4, heading: Math.PI }, { x: 440, z: -100, heading: 0 }, { x: -80, z: -600, heading: Math.PI }]) {
    for (const s of STOPS) {
      const way = roads.way(from, s.at);
      if (!way) {
        assert.ok(roads.nearest(from.x, from.z).i === roads.nearest(...s.at).i);
        continue;
      }
      way.pts.forEach((p, i) => {
        assert.ok(Number.isFinite(p.x + p.z + p.turn));
        if (i) assert.ok(Math.hypot(p.x - way.pts[i - 1].x, p.z - way.pts[i - 1].z) < 2.6, `${s.id}: a gap at ${i}`);
      });
      const end = way.pts.at(-1);
      assert.ok(Math.hypot(end.x - s.at[0], end.z - s.at[1]) < roads.nearest(...s.at).d + 9, s.id);
      const start = way.pts[0];
      assert.ok(Math.hypot(start.x - from.x, start.z - from.z) < 12);
    }
  }
});

test("Maine is straight up the avenue from where a drive starts, and Faraday is a right turn from there", () => {
  const start = { x: 1.85, z: -4, heading: Math.PI };
  const crew = roads.way(start, stopOf("crew").at);
  assert.equal(crew.turns.length, 0);
  assert.ok(crew.pts.every((p) => p.x > 2 && p.x < 5), "in the right-hand lane");
  assert.ok(Math.abs(crew.pts.length - 188) < 4);
  const faraday = roads.way({ x: 1.85, z: -150, heading: Math.PI }, stopOf("faraday").at);
  assert.deepEqual(faraday.turns.map((t) => t.side), ["right"]);
  // And from right at the corner, where Maine is found.
  assert.deepEqual(roads.way({ x: 1.85, z: -174, heading: Math.PI }, stopOf("faraday").at).turns.map((t) => t.side), ["right"]);
});

test("it is counted down as it is driven, and lost when left", () => {
  const way = roads.way({ x: 1.85, z: -100, heading: Math.PI }, stopOf("faraday").at);
  let was = 0;
  let left = Infinity;
  for (const p of way.pts) {
    const now = along(way, p.x, p.z, was);
    assert.ok(now.off < 0.1 && now.left <= left);
    was = now.i;
    left = now.left;
  }
  assert.equal(left, 0);
  assert.ok(along(way, 60, -100, 0).off > OFF);
  assert.equal(along(way, way.pts[10].x, way.pts[10].z, 8).turn.side, "right");
});

test("the guide goes on to whoever is not found yet, and stops when all are", () => {
  assert.equal(nextStop([]).id, "crew");
  assert.equal(nextStop(["crew"], "crew").id, "faraday");
  assert.equal(nextStop(["faraday"], "faraday").id, "court");
  assert.equal(nextStop(STOPS.slice(1).map((s) => s.id), "roof").id, "crew");
  assert.equal(nextStop(STOPS.map((s) => s.id)), null);
});

test("a roll call shows each of them once, in order, and is over in a few seconds", () => {
  for (const s of STOPS.filter((q) => q.shots.length)) {
    const call = rollcallOf(s);
    assert.ok(call.ends > 2.4 && call.ends < 10, `${s.id}: ${call.ends}`);
    assert.deepEqual(call.cuts.map((c) => c.who).filter(Boolean), s.cast.map(([id]) => id));
    assert.equal(call.at(0), call.cuts[0]);
    assert.equal(call.at(call.ends + 5), call.cuts.at(-1));
  }
});
