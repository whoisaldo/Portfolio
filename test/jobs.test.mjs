import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as THREE from "three";
import { COUNT, FUSE, GIGS, MOST, PAY, createJob, gatesOf, gigOf, mayOffer, medalOf, startOf } from "../src/braindance/roam/jobs.js";
import { createRoads } from "../src/braindance/roam/guide.js";
import { CAST, STOPS, stopOf } from "../src/braindance/roam/people.js";
import { CAR, createNav } from "../src/braindance/roam/nav.js";
import { unpackNav } from "../src/braindance/roam/nav-pack.js";
import { navUrl } from "../src/data/nav-asset.js";
import { createLeads } from "../src/braindance/roam/leads.js";
import { createGigs } from "../src/braindance/roam/gigs.js";
import { bd, set } from "../src/braindance/store.js";
import { SHELVES, WARES, trade, wearing } from "../src/braindance/roam/wares.js";

const graph = JSON.parse(readFileSync(new URL("../public/scenes/world/road-graph.json", import.meta.url)));
const roads = createRoads(graph);
const run = gigOf("maine");
const way = roads.way(startOf(run), stopOf(run.to).at);
const DT = 1 / 60;
const begin = (job, at = { x: 0, z: 0 }) => {
  let n = 0;
  while (job.s.state === "count" && n++ < 1000) job.frame(DT, at);
  assert.equal(job.s.state, "on");
  return job;
};

test("every gig is somebody's who can be found, and can be won, and paid for", () => {
  for (const g of GIGS) {
    assert.ok(stopOf(g.stop), g.id);
    // (Lucy has one of hers at Kabuki Market, where she is not to be found.)
    assert.ok(g.by === null || CAST.some((c) => c.id === g.by && (c.stop === g.stop || g.id === "chips")), g.id);
    assert.ok(roads.nearest(g.start[0], g.start[1]).d < 8, `${g.id} starts on a road`);
    assert.equal(medalOf(g, g.medals[0]), "gold");
    assert.equal(medalOf(g, g.medals[1]), "silver");
    assert.equal(medalOf(g, g.kind === "noise" ? g.need : g.limit), "bronze");
  }
  assert.ok(PAY.gold > PAY.silver && PAY.silver > PAY.bronze);
});

test("a car fits the whole of the way to everybody, and round every gig", () => {
  const nav = createNav(unpackNav(Uint8Array.from(gunzipSync(readFileSync(new URL(`../public${navUrl.split("?")[0]}`, import.meta.url)))).buffer));
  const cell = (x, z) => `${Math.floor(x * 4)},${Math.floor(z * 4)}`;
  const floor = new Set();
  nav.each((x, y, z, m) => m & CAR && y < 0.6 && floor.add(cell(x, z)));
  const clear = (from, stops, what) => {
    const shut = roads.way(from, ...stops).pts.filter((p) => ![-0.7, 0, 0.7].every((s) => floor.has(cell(p.x + Math.cos(p.turn) * s, p.z - Math.sin(p.turn) * s))));
    assert.deepEqual(shut.slice(0, 1), [], what);
  };
  for (const s of STOPS) clear({ x: 1.85, z: -300, heading: Math.PI }, [s.at], s.id);
  for (const g of GIGS) {
    const from = { x: g.start[0], z: g.start[1], heading: g.start[2] };
    if (g.to) clear(from, [stopOf(g.to).at], g.id);
    if (g.via) clear(from, g.via, g.id);
    // (Taps are had in any order.)
    for (const a of g.nodes ?? []) {
      clear(from, [a], `${g.id} ${a}`);
      for (const b of g.nodes) if (a !== b) clear({ x: a[0], z: a[1] }, [b], `${g.id} ${a} to ${b}`);
    }
  }
});

test("Maine's run is won by driving its gates in turn at a pace a person can, and lost by standing", () => {
  const gates = gatesOf(way, run.first);
  // (The first of them straight ahead of the car, before there is a corner.)
  assert.ok(Math.abs(gates[0].x - run.start[0]) < 4 && run.start[1] - gates[0].z > 30 && gates[0].z > -165);
  assert.ok(gates.length >= 5 && gates.length <= 8, `${gates.length} gates`);
  // Twenty metres a second (72 km/h) makes it; that is not gold.
  const job = begin(createJob(run, { way }));
  let d = 0;
  const heard = [];
  while (job.s.state === "on") {
    d = Math.min(way.pts.length - 1, d + 20 * DT);
    heard.push(...job.frame(DT, way.pts[Math.floor(d)]));
  }
  assert.ok(job.s.result.won, `in ${job.s.time}`);
  assert.equal(heard.filter((h) => h === "gate").length, gates.length);
  assert.notEqual(job.s.result.medal, "gold");
  const still = begin(createJob(run, { way }));
  while (still.s.state === "on") still.frame(DT, way.pts[0]);
  assert.equal(still.s.result.won, false);
  assert.ok(Math.abs(still.s.time - run.limit) < 0.1);
});

test("Rebecca pays for sideways and for close, more for one after another, and a crash ends the chain", () => {
  const job = begin(createJob(gigOf("rebecca")));
  job.frame(1, { x: 0, z: 0, vx: 20, slip: 0 });
  assert.equal(job.s.points, 0, "nothing for driving straight");
  for (let i = 0; i < 90; i++) job.frame(DT, { x: 0, z: 0, vx: 20, slip: 0.6 });
  const once = job.s.points;
  assert.ok(once > 150 && job.s.chain > 1);
  job.frame(DT, { x: 0, z: 0, vx: 20, passed: 1 });
  assert.ok(job.s.points - once > 120, "worth more in a chain");
  for (let i = 0; i < 20; i++) job.frame(DT, { x: 0, z: 0, vx: 20, passed: 1 });
  assert.equal(job.s.chain, MOST);
  assert.deepEqual(job.frame(DT, { x: 0, z: 0, vx: 20, hit: true }), ["dropped"]);
  assert.equal(job.s.chain, 1);
});

test("Faraday's is won when they are lost and gone when the car is wrecked", () => {
  const won = begin(createJob(gigOf("faraday")));
  const heard = [];
  for (let wave = 0; wave < 3; wave++) {
    for (let i = 0; i < 600; i++) heard.push(...won.frame(DT, { x: 0, z: 0 }));
    heard.push(...won.frame(DT, { x: 0, z: 0, lost: true }));
  }
  assert.deepEqual(heard, ["shaken", "again", "shaken", "again", "over"]);
  assert.ok(won.s.result.won && won.s.result.medal === "gold");
  const gone = begin(createJob(gigOf("faraday")));
  for (let i = 0; i < 6; i++) gone.frame(DT, { x: 0, z: 0, struck: 1 });
  assert.equal(gone.s.result.why, "Wrecked");
});

test("Smasher's rockets hit whoever drives straight and miss whoever does not", () => {
  const go = (weave) => {
    let seed = 7;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const job = begin(createJob(gigOf("smasher"), { from: [22.6, -490], random }), { x: 2, z: -480 });
    let [x, z, t] = [2, -480, 0];
    while (job.s.state === "on") {
      t += DT;
      const vx = weave ? 11 * Math.sign(Math.sin(t * 2.4)) : 0;
      const vz = weave ? 19 + 7 * Math.sin(t * 3.1) : 21;
      x += vx * DT;
      z += vz * DT;
      job.frame(DT, { x, z, vx, vz });
    }
    return job.s;
  };
  const straight = go(false);
  assert.equal(straight.result.why, "Flatlined");
  assert.ok(straight.time > FUSE * 2, "not at once");
  assert.ok(go(true).result.won, go(true).result.why);
});

test("nor do they fall behind whoever goes straight on and faster all the way", () => {
  for (let seed = 1; seed <= 12; seed++) {
    let n = seed * 7919;
    const random = () => ((n = (n * 16807) % 2147483647) / 2147483647);
    const job = begin(createJob(gigOf("smasher"), { from: [22.6, -490], random }), { x: 2, z: -480 });
    let [z, v] = [-480, 0];
    while (job.s.state === "on") {
      v = Math.min(50, v + 5 * DT);
      z += v * DT;
      job.frame(DT, { x: 2, z, vx: 0, vz: v });
    }
    assert.equal(job.s.result.why, "Flatlined", `seed ${seed}`);
  }
});

test("nobody offers a job who is not there any more", () => {
  const met = ["crew", "turf"];
  assert.ok(mayOffer(gigOf("maine"), met));
  assert.ok(!mayOffer(gigOf("maine"), met, ["pilar", "maine", "dorio"]));
  assert.ok(mayOffer(gigOf("rebecca"), met, ["pilar", "maine", "dorio"]));
  assert.ok(!mayOffer(gigOf("faraday"), met), "nor who has not been found");
  assert.ok(mayOffer(gigOf("delivery"), ["afterlife"], ["maine"]), "and what is nobody's stays");
});

test("it counts in before the clock runs", () => {
  const job = createJob(gigOf("rebecca"));
  const heard = [];
  for (let i = 0; i < COUNT * 60 + 2; i++) heard.push(...job.frame(DT, { x: 0, z: 0 }));
  assert.deepEqual(heard, ["tick", "tick", "go"]);
  assert.ok(job.s.time < 0.05);
});

test("Kiwi's taps are all on roads, count in any order, and once each", () => {
  const kiwi = gigOf("kiwi");
  for (const [x, z] of kiwi.nodes) assert.ok(roads.nearest(x, z).d < 3, `${x}, ${z}`);
  const job = begin(createJob(kiwi));
  for (const [x, z] of [...kiwi.nodes].reverse()) {
    job.frame(DT, { x, z });
    job.frame(DT, { x, z });
  }
  assert.ok(job.s.result.won && job.s.gate === kiwi.nodes.length);
  const slow = begin(createJob(kiwi));
  while (slow.s.state === "on") slow.frame(DT, { x: 0, z: 0 });
  assert.equal(slow.s.result.why, "Traced");
});

test("the nearest of what is to be fetched lies ahead of where its job begins, and by a clear way", () => {
  for (const { id, start: [x, z, h], nodes } of GIGS.filter((g) => g.nodes)) {
    const [first, second] = nodes.map(([a, b]) => ({ far: Math.hypot(a - x, b - z), on: (a - x) * Math.sin(h) + (b - z) * Math.cos(h) })).sort((a, b) => a.far - b.far);
    assert.ok(first.on > 0 && second.far - first.far > 4, id);
  }
});

test("Dorio wants cars hit, not walls; Afterlife's delivery stands three knocks and not four", () => {
  const dorio = begin(createJob(gigOf("dorio")));
  for (let i = 0; i < 9; i++) dorio.frame(DT, { x: 0, z: 0, hit: true });
  assert.equal(dorio.s.smashed, 0);
  for (let i = 0; i < 5; i++) dorio.frame(DT, { x: 0, z: 0, hit: true, wrecked: true });
  assert.ok(dorio.s.result.won);
  // One only touched is said to be, for a moment, and not again at once.
  const shy = begin(createJob(gigOf("dorio")));
  const told = [];
  for (let i = 0; i < 60 * 7; i++) {
    shy.frame(DT, { x: 0, z: 0, soft: i % 20 === 0 });
    told.push(shy.s.soft > 0);
  }
  assert.equal(told.filter((is, i) => is && !told[i - 1]).length, 2, "twice in seven seconds");
  assert.equal(shy.s.smashed, 0);
  shy.frame(DT, { x: 0, z: 0, hit: true, wrecked: true });
  shy.frame(DT, { x: 0, z: 0, soft: true });
  assert.equal(shy.s.soft, 0, "nor in the same breath as one that counts");
  const gig = gigOf("delivery");
  const there = roads.way({ x: gig.start[0], z: gig.start[1], heading: gig.start[2] }, stopOf(gig.to).at);
  assert.ok(there.pts.length / gig.limit < 14, `${there.pts.length} m in ${gig.limit} s can be driven with care`);
  assert.ok(there.pts.length / gig.medals[0] < 27);
  // A run sets off the way its car is put down: never with a turn in the road.
  for (const g of GIGS.filter((q) => q.to || q.via)) {
    const set = roads.way({ x: g.start[0], z: g.start[1], heading: g.start[2] }, ...(g.via ?? [stopOf(g.to).at]));
    assert.ok(Math.cos(set.pts[3].turn - g.start[2]) > 0.8, g.id);
  }
  const box = begin(createJob(gig, { way: there }));
  for (let i = 0; i < 3; i++) box.frame(DT, { x: 0, z: 0, hit: true });
  assert.equal(box.s.state, "on");
  box.frame(DT, { x: 0, z: 0, hit: true });
  assert.equal(box.s.result.why, "Boom");
});

test("the workshop takes money once, fits and takes off what is owned, and gives nothing on trust", () => {
  for (const w of WARES) assert.ok(SHELVES.some(([k]) => k === w.kind) && w.price > 0);
  const poor = { eddies: 2999, owned: [], fitted: {} };
  assert.equal(trade(poor, "glow-pink"), null);
  let p = trade({ ...poor, eddies: 5000 }, "glow-pink");
  assert.deepEqual([p.eddies, p.owned, wearing(p.fitted).glow], [2000, ["glow-pink"], "#ff2e88"]);
  p = trade(p, "glow-pink");
  assert.deepEqual([p.eddies, wearing(p.fitted).glow], [2000, null]);
  p = trade(p, "glow-pink");
  assert.equal(p.eddies, 2000);
  assert.equal(trade(p, "nothing"), null);
  // A gold or two buys something: nobody plays for an hour first.
  assert.ok(Math.min(...WARES.map((w) => w.price)) <= PAY.gold);
});

test("Pilar counts wheels leaving the road; Lucy minds a knock or being hurried, and is brought right round", () => {
  const pilar = begin(createJob(gigOf("pilar")));
  for (let i = 0; i < 6; i++) {
    pilar.frame(DT, { x: 0, z: 0 });
    pilar.frame(DT, { x: 0, z: 0, lifted: true });
  }
  assert.ok(pilar.s.result.won);
  const gig = gigOf("lucy");
  const round = roads.way({ x: gig.start[0], z: gig.start[1], heading: gig.start[2] }, ...gig.via);
  assert.ok(round.pts.length > 520 && round.pts.length < 720, `${round.pts.length} m round`);
  assert.deepEqual(round.turns.map((t) => t.side), ["right", "right", "right", "right"]);
  const drive = (kmh) => {
    const job = begin(createJob(gig, { way: round }));
    let d = 0;
    while (job.s.state === "on") {
      d = Math.min(round.pts.length - 1, d + (kmh / 3.6) * DT);
      const p = round.pts[Math.floor(d)];
      job.frame(DT, { x: p.x, z: p.z, vx: (kmh / 3.6) * Math.sin(p.turn), vz: (kmh / 3.6) * Math.cos(p.turn) });
    }
    return job.s.result;
  };
  assert.deepEqual([drive(55).won, drive(55).medal, drive(55).value], [true, "gold", 0]);
  assert.equal(drive(120).why, "She got out");
});

test("Arasaka's eyes miss whoever is on the Sandevistan under them, and see whoever is not", () => {
  const gig = gigOf("talia");
  const road = roads.way({ x: gig.start[0], z: gig.start[1], heading: gig.start[2] }, stopOf(gig.to).at);
  const drive = (fastAt) => {
    const job = begin(createJob(gig, { way: road }), road.pts[0]);
    const heard = [];
    for (let i = 0; i < road.pts.length * 3 && job.s.state === "on"; i++) {
      const p = road.pts[Math.min(road.pts.length - 1, Math.floor(i / 3))];
      heard.push(...job.frame(1 / 60, { x: p.x, z: p.z, hit: true, fast: fastAt(job.s, p) }));
    }
    return { job, heard };
  };
  const all = drive((s, p) => Math.hypot(s.gates[s.gate].x - p.x, s.gates[s.gate].z - p.z) < 6);
  assert.equal(all.job.s.result.won, true);
  assert.equal(all.job.s.lives, gig.lives, "a knock is not being seen");
  const none = drive(() => false);
  assert.equal(none.job.s.result.won, false);
  assert.equal(none.job.s.result.why, "Seen");
  assert.equal(none.heard.filter((w) => w === "seen").length, gig.lives);
});

/** What leads.js and gigs.js are given, with nothing to draw it on. */
const stage = () => {
  const renderer = { getRenderTarget: () => null, setRenderTarget() {}, compileAsync: () => Promise.resolve() };
  const shared = { uTime: { value: 0 }, uCam: { value: new THREE.Vector3(0, 3, 0) } };
  return { scene: new THREE.Scene(), shared, renderer, camera: new THREE.PerspectiveCamera(), post: { composer: { inputBuffer: null } } };
};
const nobody = { frame() {}, hide() {}, call() {}, events: [], pursuit: { phase: "off" } };
/** The gigs with a car that is put where they say, once `there()`. */
const played = (there = () => true) => {
  const parts = stage();
  const leads = createLeads({ parts, graph, nav: { floor: () => 0 } });
  const car = { x: 0, y: 0, z: 0, heading: 0, slip: 0, knock: 0, fired: 0, hit: { closing: 0, car: false } };
  const velocity = { x: 0, z: 0 };
  const place = ({ start }) => {
    if (!there()) return false;
    [car.x, car.z, car.heading] = start;
    return true;
  };
  const gigs = createGigs({ parts, leads, bikers: nobody, vehicle: { push() {} }, stance: { left: false }, audio: null, place });
  const step = (dt = DT) => {
    leads.frame(dt, { x: car.x, y: 0, z: car.z, heading: car.heading }, { afoot: false, pace: 0, free: true, still: false, find: false });
    gigs.frame(dt, { car, velocity, count: 0, drives: true, x: car.x, z: car.z, free: true });
  };
  return { leads, gigs, car, velocity, step };
};

test("a job's gates are where they are, wherever the player was when it was begun", () => {
  const { leads, gigs, car, step } = played();
  const runs = GIGS.filter((g) => g.to || g.via);
  assert.ok(runs.length >= 5);
  for (const g of runs) {
    const seen = [[1.85, -40, Math.PI], [430, -250, 0], [1.85, -650, 0], [g.start[0], g.start[1], g.start[2]]].map(([x, z, heading]) => {
      Object.assign(car, { x, z, heading });
      step();
      assert.ok(gigs.play(g.id));
      // (On the way it was put on, and in front of its first gate.)
      const laid = g.via ? leads.round(g.via, startOf(g)) : leads.wayTo(g.to, startOf(g));
      assert.ok(Math.hypot(laid.pts[0].x - g.start[0], laid.pts[0].z - g.start[1]) < 6, g.id);
      step();
      const { gates } = bd.job;
      gigs.leave();
      return [gates, gatesOf(laid, g.first).map((p) => [p.x, p.z])];
    });
    for (const s of seen) assert.deepEqual(s, seen[0], g.id);
    assert.equal(seen[0][0], seen[0][1].length);
  }
});

test("one begun before its street is there waits for it, says so, and can be called off", () => {
  let there = false;
  const { gigs, step } = played(() => there);
  assert.equal(gigs.play("maine"), true);
  for (let i = 0; i < 60; i++) step();
  assert.deepEqual([bd.gig.id, bd.gig.state, gigs.busy, gigs.on], ["maine", "wait", true, false]);
  there = true;
  for (let i = 0; i < 30; i++) step();
  assert.equal(bd.gig.state, "count");
  assert.ok(gigs.on);
  gigs.leave();
  there = false;
  gigs.play("kiwi");
  gigs.leave();
  there = true;
  for (let i = 0; i < 60; i++) step();
  assert.equal(gigs.busy, false);
  assert.notEqual(bd.gig?.state, "count");
});

test("an offer gone by at speed is only a face", () => {
  const { gigs, car, velocity, step } = played();
  set({ met: ["crew"], gig: null });
  [car.x, car.z] = stopOf("crew").at;
  for (const [kmh, fast] of [[20, false], [60, true], [42, true], [30, false], [42, false]]) {
    velocity.z = kmh / 3.6;
    step();
    assert.deepEqual([bd.gig.state, bd.gig.fast], ["offer", fast], `${kmh}`);
  }
  assert.ok(gigs.take(), "and may be taken either way");
  gigs.leave();
  set({ met: [], gig: null });
});

test("Light fingers wants him close and slow; the clock is heard for its last ten seconds", () => {
  const gig = gigOf("chips");
  for (const [x, z] of gig.nodes) assert.ok(roads.nearest(x, z).d < 12, `${x}, ${z}`);
  const job = begin(createJob(gig));
  const [x, z] = gig.nodes[0];
  assert.deepEqual(job.frame(DT, { x, z, vx: 20 }), ["felt"]);
  assert.ok(job.s.over && job.s.gate === 0);
  assert.deepEqual(job.frame(DT, { x, z, vx: 20 }), [], "once");
  job.frame(DT, { x: x + gig.reach + 1, z, vx: 5 });
  assert.equal(job.s.gate, 0, "nor from the other lane");
  for (const [a, b] of gig.nodes) job.frame(DT, { x: a, z: b, vx: 6 });
  assert.ok(job.s.result.won);
  const slow = begin(createJob(gig));
  const heard = [];
  while (slow.s.state === "on") heard.push(...slow.frame(DT, { x: 0, z: 0 }));
  assert.equal(heard.filter((h) => h === "last").length, 10);
});

test("Lucy says so before being hurried costs anything", () => {
  const gig = gigOf("lucy");
  const job = begin(createJob(gig, { way: roads.way(startOf(gig), ...gig.via) }));
  const heard = [];
  for (let i = 0; i < 60; i++) heard.push(...job.frame(DT, { x: 0, z: 0, vx: 24 }));
  assert.deepEqual(heard, ["hasty"]);
  assert.ok(job.s.over && job.s.told > 0 && job.s.lives === gig.lives);
  for (let i = 0; i < 40; i++) heard.push(...job.frame(DT, { x: 0, z: 0, vx: 24 }));
  assert.equal(job.s.lives, gig.lives - 1);
});
