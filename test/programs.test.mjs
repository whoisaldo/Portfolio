// test/programs.test.mjs: a first visit's programs, made without holding the
// page up (src/world/programs.js), and what their sources are spared
// (sources.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { askedFor, drawnAhead, makeInTurn, whenMade } from "../src/world/programs.js";
import { onDirect3D, spare, writeSources, written } from "../src/world/sources.js";

// A driver with a clock of its own: each program takes `each` ms.
const driver = (each = 40) => {
  const clock = { t: 0 };
  const seen = { asked: [], drawn: [], most: 0, early: 0 };
  const programs = new Map();
  const isReady = (p) => clock.t >= p.at + each;
  const ask = (o) => {
    if (!programs.has(o)) {
      const p = { at: clock.t, program: {}, isReady: () => isReady(p), getUniforms: () => { p.known = true; if (!isReady(p)) seen.early++; }, getAttributes() {} };
      programs.set(o, p);
      seen.asked.push(o);
    }
    seen.most = Math.max(seen.most, [...programs.values()].filter((p) => !isReady(p)).length);
    return [programs.get(o)];
  };
  const draw = async (some) => {
    for (const o of some) {
      if (!isReady(programs.get(o)) || !programs.get(o).known) seen.early++;
      seen.drawn.push(o);
    }
    clock.t += 5;
  };
  const wait = async (ms) => { clock.t += ms; };
  return { ask, draw, wait, now: () => clock.t, seen, clock };
};

const list = Array.from({ length: 30 }, (_, i) => `m${i}`);

test("everything is made and drawn once, a few at a time, and nothing before it can be", async () => {
  const { seen, ...by } = driver();
  await makeInTurn(list, { room: 4, ...by, stop: () => false });
  assert.deepEqual([...seen.drawn].sort(), [...list].sort());
  assert.equal(seen.early, 0);
  assert.ok(seen.most <= 4, `${seen.most} at once`);
});

test("a program that is made makes room, whatever it was asked for with", async () => {
  const { seen, clock, ...by } = driver();
  const slow = { at: 0, program: {}, isReady: () => clock.t >= 400, getUniforms() {}, getAttributes() {} };
  const asked = [];
  const ask = (o) => { asked.push([o, clock.t]); return o === "m0" ? [slow, ...by.ask(o)] : by.ask(o); };
  await makeInTurn(list.slice(0, 6), { room: 2, ...by, ask, stop: () => false });
  assert.ok(asked[1][1] < 100, `the second waited ${asked[1][1]} ms`);
});

test("two of a kin are never being made at once", async () => {
  const { seen, ...by } = driver();
  const pairs = ["a1", "a2", "b1", "a3", "c1"];
  await makeInTurn(pairs, { room: 8, kin: (o) => o[0], ...by, stop: () => false });
  assert.deepEqual(seen.asked.slice(0, 3), ["a1", "b1", "c1"]);
  assert.ok(seen.asked.indexOf("a2") > seen.asked.indexOf("c1"));
  assert.ok(seen.drawn.indexOf("a1") < seen.drawn.indexOf("a2") && seen.drawn.indexOf("a2") < seen.drawn.indexOf("a3"));
});

test("somebody who leaves has no more asked for", async () => {
  const { seen, ...by } = driver();
  await makeInTurn(list, { room: 4, ...by, stop: () => seen.asked.length >= 6 });
  assert.ok(seen.asked.length <= 7, `${seen.asked.length} asked`);
});

test("what is drawn ahead is asked for, made, known, and then drawn", async () => {
  const did = [];
  let looks = 0;
  const program = { program: {}, isReady: () => ++looks > 2, getUniforms: () => did.push("known"), getAttributes() {} };
  const gl = { fenceSync: () => ({}), flush() {}, isContextLost: () => false, getSyncParameter: () => 1, SIGNALED: 1, deleteSync() {} };
  const renderer = { info: { programs: [{}] }, getContext: () => gl, render: () => did.push("drawn"), compile() { did.push("asked"); this.info.programs.push(program); } };
  await drawnAhead(renderer, () => renderer.render());
  assert.deepEqual(did, ["asked", "known", "drawn"]);
  assert.deepEqual(askedFor(renderer, () => {}), []);
  await whenMade(renderer, [{ program: undefined }], () => false); // one let go meanwhile
});

test("a source keeps all it reads, and is spared the rest", () => {
  const head = "#define SHADER_NAME shop\n#define DOUBLE_SIDED \n#define USE_INSTANCING\n";
  const body = "uniform float uCel;\nuniform vec2 uCelSize;\nvoid main() { gl_FragColor = vec4(uCel); }\n";
  assert.equal(spare(head + body, { uCel: "1.0" }), "#define USE_INSTANCING\nconst float uCel = 1.0;\nuniform vec2 uCelSize;\nvoid main() { gl_FragColor = vec4(uCel); }\n");
  // (Whoever asks isOne() reads it from the mesh; whoever reads the macro keeps it.)
  assert.doesNotMatch(spare(`${head}bool isOne() { return true; }\n`), /USE_INSTANCING/);
  const sided = `${head}#ifdef DOUBLE_SIDED\n#endif\n`;
  assert.match(spare(sided), /#define DOUBLE_SIDED/);
  const given = [];
  const gl = { shaderSource: (_, source) => given.push(source) };
  writeSources(gl, { uCel: "0.0" });
  gl.shaderSource(null, body);
  assert.match(given[0], /const float uCel = 0\.0;/);
});

test("what a program is written with is a constant of its type, and no other name is touched", () => {
  const text = "uniform float uWall;\nuniform int uKind;\nuniform float uWallAt;\nif (uWall > 0.5) x = uKind;";
  assert.equal(written(text, { uWall: 1, uKind: 3 }), "const float uWall = 1.0;\nconst int uKind = 3;\nuniform float uWallAt;\nif (uWall > 0.5) x = uKind;");
  assert.equal(written(text, {}), text);
});

test("Windows is told by its driver, with the extension or without", () => {
  const gl = (name, ext) => ({ RENDERER: 1, getExtension: () => (ext ? { UNMASKED_RENDERER_WEBGL: 2 } : null), getParameter: (p) => (p === (ext ? 2 : 1) ? name : "WebKit WebGL") });
  assert.ok(onDirect3D(gl("ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)", true)));
  assert.ok(!onDirect3D(gl("ANGLE (Apple, ANGLE Metal Renderer: Apple M1 Max, Unspecified Version)", true)));
  assert.ok(!onDirect3D(gl("Mali-G710", false)));
});

test("no shader's loop ends where it has to be worked out (marks.js, tagLine)", () => {
  const folder = new URL("../src/world/", import.meta.url);
  const open = [];
  for (const file of readdirSync(folder).filter((f) => f.endsWith(".js"))) {
    const text = readFileSync(new URL(file, folder), "utf8");
    for (const [loop, end] of text.matchAll(/for \((?:int|float) \w+ = [^;]+; \w+ <=? ([^;]+); [^)]+\)/g)) {
      if (!/^(-?[\d.]+|[A-Z][A-Z_]+|\$\{[^}]+\})$/.test(end)) open.push(`${file}: ${loop}`);
    }
  }
  assert.deepEqual(open, []);
});
