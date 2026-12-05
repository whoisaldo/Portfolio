// test/ask-stream.test.mjs: src/front/ask-stream.js, the homepage's question
// box apart from its looks. The lines are the contract's (POST /ask); every
// stream here is made up, and nothing leaves the process.
import { test } from "node:test";
import assert from "node:assert/strict";
import { MODEL, OFFLINE, ask, asking, ended, fold, refused, traceRows } from "../src/front/ask-stream.js";

const READ = { t: "read", pages: 22, input: 18432, cached: 17920 };
const DONE = {
  t: "done",
  trace: { model: "claude-haiku-5-5", pages: 22, input: 18432, cached: 17920, written: 0, output: 1061, firstMs: 812, totalMs: 12347, usd: 0.00312, stop: "end_turn" },
  left: 9,
};
const text = (v) => ({ t: "text", v });
const cite = (n, url, title, quote) => ({ t: "cite", n, url, title, quote });
const EM = ["/work/eternal-monitor/", "Eternal Monitor"];
const HOME = ["/", "Ali Younes · Software Engineer"];
const run = (lines, q = "What is Eternal Monitor?") => lines.reduce(fold, asking(q));

test("a question just asked is streaming, with nothing in it", () => {
  const s = asking("What is Eternal Monitor?");
  assert.equal(s.question, "What is Eternal Monitor?");
  assert.equal(s.status, "streaming");
  assert.deepEqual([s.passages, s.sources, s.read, s.trace, s.left, s.error], [[], [], null, null, null, null]);
  assert.deepEqual(traceRows(s).map(([label, parts]) => [label, parts]), [["read", null], ["model", null], ["first word", null], ["done", null], ["cost", null]]);
});

test("every line type, in the contract's order, folds into the box", () => {
  const steps = [READ, text("Eternal Monitor turns an iPad "), text("into a second display."), cite(1, ...EM, "Turns an iPad into a second display for Windows."), text(" It is MIT."), cite(1, ...EM, "MIT, and the repository lives under Sideband now."), DONE];
  let s = asking("What is Eternal Monitor?");
  const seen = steps.map((line) => (s = fold(s, line)));

  // read: the first row fills, and the model with it.
  assert.deepEqual(seen[0].read, { pages: 22, input: 18432, cached: 17920 });
  const [read, model, first] = traceRows(seen[0]);
  assert.deepEqual(read[1], ["22 pages", "18,432 tokens", { text: "17,920 from cache", lit: true }]);
  assert.deepEqual(model[1], [MODEL]);
  assert.equal(first[1], null);

  // Text pieces join into one passage until a cite closes it.
  assert.deepEqual(seen[2].passages, [{ text: "Eternal Monitor turns an iPad into a second display.", cites: [] }]);
  assert.deepEqual(seen[3].passages[0].cites, [{ n: 1, url: EM[0], quote: "Turns an iPad into a second display for Windows." }]);
  assert.deepEqual(seen[3].sources, [{ n: 1, url: EM[0], title: EM[1] }]);
  // Text after a cite is a new passage.
  assert.deepEqual(seen[4].passages.map((p) => p.text), ["Eternal Monitor turns an iPad into a second display.", " It is MIT."]);
  assert.equal(seen[5].passages[1].cites[0].quote, "MIT, and the repository lives under Sideband now.");
  assert.equal(seen[5].sources.length, 1, "the same page keeps its one source");

  // done: the rest of the trace, and the count left.
  const last = seen[6];
  assert.equal(last.status, "done");
  assert.equal(last.left, 9);
  assert.deepEqual(traceRows(last), [
    ["read", ["22 pages", "18,432 tokens", { text: "17,920 from cache", lit: true }]],
    ["model", ["claude-haiku-5-5"]],
    ["first word", ["0.81 s"]],
    ["done", ["12.35 s", "1,061 tokens out"]],
    ["cost", ["$0.0031"]],
  ]);
  assert.equal(ended(last), last, "a stream that closed has nothing more to end");
});

test("two sources for one passage sit together after it, one a page, the first quote its title", () => {
  const s = run([READ, text("A Rust host and a Swift iPad app."), cite(1, ...EM, "A Rust host"), cite(2, ...HOME, "Turns an iPad"), cite(1, ...EM, "a native Swift iPad app"), text(" Next."), DONE]);
  assert.deepEqual(s.passages[0].cites, [
    { n: 1, url: EM[0], quote: "A Rust host" },
    { n: 2, url: HOME[0], quote: "Turns an iPad" },
  ]);
  assert.deepEqual(s.passages[1], { text: " Next.", cites: [] });
  assert.deepEqual(s.sources, [{ n: 1, url: EM[0], title: EM[1] }, { n: 2, url: HOME[0], title: HOME[1] }]);
});

test("the same source twice, in two passages, is one source with a marker in each", () => {
  const s = run([text("One."), cite(1, ...EM, "first"), text(" Two."), cite(2, ...HOME, "home"), text(" Three."), cite(1, ...EM, "again"), DONE]);
  assert.deepEqual(s.passages.map((p) => p.cites.map((c) => c.n)), [[1], [2], [1]]);
  assert.deepEqual(s.sources.map((x) => x.n), [1, 2]);
  assert.equal(s.passages[2].cites[0].quote, "again", "each passage's own quote");
});

test("a source that is not a page on this site is left out", () => {
  const s = run([text("One."), cite(1, "https://example.test/", "Elsewhere", "x"), cite(2, "//example.test/", "Elsewhere", "x"), cite(3, "javascript:alert(1)", "No", "x"), DONE]);
  assert.deepEqual(s.passages[0].cites, []);
  assert.deepEqual(s.sources, []);
});

// A browser reads "\" as "/" in an address, so "/\host" is "//host": another
// site. Only a page's path is a source here: "/" or plain segments ending
// in "/", one "/" first, no "//", no "\", no "." or ".." segment and none
// ending in ".", nothing but letters, digits, "-", "_", ".", "~" and "/".
test("a source is used only if its address is a plain path on this site", () => {
  const off = ["/\\example.test/x", "\\/example.test/", "\\\\example.test", "/work\\eternal-monitor/", "/work//eternal-monitor/", "/work/eternal-monitor//", "///example.test", "/work/eternal-monitor/?q=1", "/work/eternal-monitor/#x", "/work/%2F%2Fexample.test", " /work/eternal-monitor/", "/work/eternal monitor/", "/wörk/", "work/eternal-monitor/", "/work/../site.json", "/work/./eternal-monitor/", "/../", "/site.json", "/work/eternal-monitor./", "/work/eternal-monitor", "/.well-known/x/", "", undefined, null, 5];
  for (const url of off) {
    const s = run([text("One."), { t: "cite", n: 1, url, title: "T", quote: "q" }]);
    assert.deepEqual([s.passages[0].cites, s.sources], [[], []], JSON.stringify(url));
  }
  for (const url of ["/", "/work/eternal-monitor/", "/blog/night-city-final/", "/a-b_c.d~e/1/"]) {
    const s = run([text("One."), { t: "cite", n: 1, url, title: "T", quote: "q" }]);
    assert.equal(s.sources[0]?.url, url, url);
  }
});

test("cached at zero is not lit; read's numbers have thousands separators", () => {
  const [read] = traceRows(run([{ t: "read", pages: 3, input: 1234567, cached: 0 }]));
  assert.deepEqual(read[1], ["3 pages", "1,234,567 tokens", { text: "0 from cache", lit: false }]);
});

test("an error line ends the box offline, and nothing after it changes it", () => {
  const s = run([READ, text("Half an ans"), { t: "error", error: "The model stopped answering." }]);
  assert.equal(s.status, "error");
  assert.equal(s.error, OFFLINE);
  assert.equal(fold(s, text("wer.")), s);
  assert.equal(fold(s, DONE), s);
  assert.equal(ended(s), s);
});

test("a stream cut short, with no closing line, is offline", () => {
  const cut = run([READ, text("Eternal Monitor"), cite(1, ...EM, "q")]);
  assert.equal(cut.status, "streaming");
  const s = ended(cut);
  assert.equal(s.status, "error");
  assert.equal(s.error, OFFLINE);
  assert.equal(ended(asking("x")).error, OFFLINE, "a stream with no lines at all too");
});

test("a 429 shows the service's own sentence; any other refusal, or a failed request, is offline", () => {
  const q = asking("x");
  assert.equal(refused(q, 429, { error: "That's ten today.", left: 0 }).error, "That's ten today.");
  assert.equal(refused(q, 429, null).error, OFFLINE);
  for (const status of [0, 400, 403, 500, 503]) assert.equal(refused(q, status, { error: "No." }).error, OFFLINE, String(status));
  const done = run([DONE]);
  assert.equal(refused(done, 0), done, "a finished answer stays");
});

test("an unknown line is ignored", () => {
  const s = run([text("A."), { t: "ping" }, { nope: true }]);
  assert.deepEqual(s.passages, [{ text: "A.", cites: [] }]);
  assert.equal(s.status, "streaming");
});

// ask() over a made-up fetch: the request it sends, and the stream it reads
// however the bytes are cut.
async function withFetch(respond, fn) {
  const own = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    return respond(url, init);
  };
  try {
    return await fn(calls);
  } finally {
    globalThis.fetch = own;
  }
}
const streamOf = (chunks) =>
  new ReadableStream({
    start(c) {
      for (const chunk of chunks) c.enqueue(new TextEncoder().encode(chunk));
      c.close();
    },
  });

test("ask sends the question as plain text with no cookie, and reads lines cut anywhere", async () => {
  const body = [READ, text("é ✓"), DONE].map((l) => JSON.stringify(l)).join("\n") + "\n";
  // Cut in the middle of lines and of a multi-byte character.
  const bytes = new TextEncoder().encode(body);
  const e = body.indexOf("é"); // all ASCII before it: its first byte
  const pieces = [bytes.slice(0, 7), bytes.slice(7, e + 1), bytes.slice(e + 1, e + 2), bytes.slice(e + 2)];
  assert.notEqual(bytes[e + 1], 0x20, "cut inside the é");
  const lines = [];
  const result = await withFetch(
    () => new Response(new ReadableStream({ start(c) { for (const p of pieces) c.enqueue(p); c.close(); } }), { status: 200, headers: { "Content-Type": "application/x-ndjson" } }),
    async (calls) => {
      const r = await ask("https://stats.example.test", "What is Eternal Monitor?", { onLine: (l) => lines.push(l) });
      assert.equal(calls[0].url, "https://stats.example.test/ask");
      assert.equal(calls[0].init.method, "POST");
      assert.equal(calls[0].init.body, '{"q":"What is Eternal Monitor?"}');
      assert.equal(typeof calls[0].init.body, "string", "a string body goes as text/plain");
      assert.equal(calls[0].init.headers, undefined);
      assert.equal(calls[0].init.credentials, "omit");
      return r;
    },
  );
  assert.deepEqual(result, { status: 200 });
  assert.deepEqual(lines, [READ, text("é ✓"), DONE]);
});

test("ask hands over a last line with no newline, and a line that is not JSON as an error", async () => {
  const lines = [];
  await withFetch(
    () => new Response(streamOf(['{"t":"text","v":"a"}\nnot json\n', '{"t":"text","v":"b"}']), { status: 200 }),
    () => ask("https://s.test", "q", { onLine: (l) => lines.push(l) }),
  );
  assert.deepEqual(lines, [text("a"), { t: "error" }, text("b")]);
});

test("ask returns a refusal's status and body without reading a stream", async () => {
  const r = await withFetch(
    () => new Response(JSON.stringify({ error: "That's ten today.", left: 0 }), { status: 429, headers: { "Content-Type": "application/json" } }),
    () => ask("https://s.test", "q", { onLine: () => assert.fail("no lines") }),
  );
  assert.deepEqual(r, { status: 429, body: { error: "That's ten today.", left: 0 } });
  const down = await withFetch(() => new Response("nope", { status: 503 }), () => ask("https://s.test", "q", { onLine: () => {} }));
  assert.deepEqual(down, { status: 503, body: null });
});
