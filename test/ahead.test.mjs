// test/ahead.test.mjs: the cars' files, asked for before three.js is in
// (src/three/car/ahead.js).
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { askAhead, dropAhead, takeAhead, targetOf } from "../src/three/car/ahead.js";

// A server that answers when told to: `requests` in the order they came.
let requests;
beforeEach(() => {
  requests = [];
  globalThis.fetch = (target, { signal, priority }) =>
    new Promise((resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason));
      const request = { target, priority, signal, fail: reject };
      request.answer = (status = 200) => {
        const body = new ReadableStream({ start: (c) => (request.body = c) });
        resolve(new Response(body, { status, headers: { "Content-Length": "4" } }));
      };
      requests.push(request);
    });
});
const soon = () => new Promise((r) => setTimeout(r, 5));
const bytes = (...n) => new Uint8Array(n);

test("the second file is asked for once the first is in, and both give way to pictures", async () => {
  askAhead(["/a1.glb.gz?v=1", "/b1.glb.gz?v=1"]);
  await soon();
  assert.deepEqual(requests.map((r) => [r.target, r.priority]), [["/a1.glb.gz?v=1", "low"]]);
  requests[0].answer();
  await soon();
  requests[0].body.enqueue(bytes(1, 2));
  requests[0].body.enqueue(bytes(3, 4));
  await soon();
  assert.equal(requests.length, 1);
  requests[0].body.close();
  await soon();
  assert.equal(requests[1].target, "/b1.glb.gz?v=1");
  assert.deepEqual([...new Uint8Array(await takeAhead("/a1.glb.gz?v=1").data)], [1, 2, 3, 4]);
  assert.equal(takeAhead("/a1.glb.gz?v=1"), null, "it is taken once");
});

test("whoever waits for the second hears the first coming", async () => {
  askAhead(["/a2.glb", "/b2.glb"]);
  let heard = 0;
  takeAhead("/b2.glb").onChunk = () => heard++;
  await soon();
  requests[0].answer();
  await soon();
  requests[0].body.enqueue(bytes(1));
  await soon();
  assert.equal(heard, 1);
});

test("a first that fails does not take the second with it, and its taker is told", async () => {
  askAhead(["/a3.glb", "/b3.glb"]);
  const first = takeAhead("/a3.glb");
  await soon();
  requests[0].answer(503);
  await assert.rejects(first.data, /503/);
  await soon();
  assert.equal(requests[1].target, "/b3.glb");
});

test("a file is asked for once a page, unless it was dropped before anyone took it", async () => {
  askAhead(["/a4.glb"]);
  askAhead(["/a4.glb"]);
  await soon();
  assert.equal(requests.length, 1);
  dropAhead();
  assert.ok(requests[0].signal.aborted);
  askAhead(["/a4.glb"]);
  await soon();
  assert.equal(requests.length, 2);
});

test("a browser that cannot unpack gzip is sent to the plain file", () => {
  const had = globalThis.DecompressionStream;
  try {
    delete globalThis.DecompressionStream;
    assert.deepEqual(targetOf("/a.glb.gz?v=1"), { packed: false, target: "/a.glb?v=1" });
  } finally {
    globalThis.DecompressionStream = had;
  }
  assert.deepEqual(targetOf("/a.glb.gz?v=1"), { packed: true, target: "/a.glb.gz?v=1" });
});
