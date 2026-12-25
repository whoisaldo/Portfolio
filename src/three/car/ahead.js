// src/three/car/ahead.js: a car's file asked for before the code that reads
// it has come.
//
// three.js and the models used to come one after the other. This knows
// addresses only, so the page can ask for the files while three is still on
// its way; the loader (object.js) then takes over what has come so far.
//
// The second car waits for the first, so on a slow connection there is one
// car soon and not two late, and both give way to whatever picture the reader
// is looking at.

const asked = new Map();
// Each file once a page: after that it is in memory, or its loader retries it.
const seen = new Set();
const took = new Map();

const PACKED = /\.gz(?=\?|$)/;

/** What is fetched for `url`: the plain file where the browser cannot unpack
 *  the .gz one. */
export function targetOf(url) {
  const packed = PACKED.test(url) && typeof DecompressionStream !== "undefined";
  return { packed, target: packed ? url : url.replace(PACKED, "") };
}

/** A response's whole body as a buffer, `onChunk(got, total)` as it comes. */
export async function readBody(response, onChunk) {
  const total = Number(response.headers.get("X-File-Size") || response.headers.get("Content-Length")) || 0;
  const reader = response.body.getReader();
  const chunks = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value.byteLength) continue;
      chunks.push(value);
      length += value.byteLength;
      onChunk?.(length, total);
    }
  } finally {
    reader.releaseLock();
  }
  const data = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    data.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return data.buffer;
}

/** Ask for these, one after the other. */
export function askAhead(urls) {
  let before = null;
  for (const { target } of urls.map(targetOf)) {
    if (seen.has(target)) continue;
    seen.add(target);
    const entry = { controller: new AbortController(), data: null, onChunk: null, next: null };
    const { signal } = entry.controller;
    const wait = before?.data;
    const get = async () => {
      await wait?.catch(() => {});
      signal.throwIfAborted();
      const from = performance.now();
      const response = await fetch(target, { signal, priority: "low" });
      if (!response.ok) throw new Error(`${target}: ${response.status}`);
      const data = await readBody(response, (got, total) => {
        entry.onChunk?.(got, total);
        // Whoever waits for the next one hears that the line is alive.
        for (let next = entry.next; next; next = next.next) next.onChunk?.(0, 0);
      });
      took.set(target, performance.now() - from);
      return data;
    };
    entry.data = get();
    // Nobody may ever take it.
    entry.data.catch(() => {});
    if (before) before.next = entry;
    before = entry;
    asked.set(target, entry);
  }
}

/** What was asked for `target`, if it was; it is then the caller's to wait
 *  for (`data`), to hear of (`onChunk`) and to stop (`controller`). */
export function takeAhead(target) {
  const entry = asked.get(target) ?? null;
  asked.delete(target);
  return entry;
}

/** How long the file at `url` was on its way, in ms, if it was asked for here
 *  and is in. */
export const tookOf = (url) => took.get(targetOf(url).target) ?? 0;

/** Drop what nobody took. */
export function dropAhead() {
  for (const [target, { controller }] of asked) {
    controller.abort();
    seen.delete(target);
  }
  asked.clear();
}
