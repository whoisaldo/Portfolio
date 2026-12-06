// src/front/ask-stream.js: the homepage's question box (Ask.jsx), apart from
// its looks. A question goes to the stats service's POST /ask, which answers
// as lines of JSON (see the contract in the stats service's repository):
//
//   {"t":"read",...}   once: the pages, the input tokens, how many cached
//   {"t":"text",...}   a piece of the answer
//   {"t":"cite",...}   a source for the passage that ends here
//   {"t":"done",...} or {"t":"error",...}, last
//
// `fold` turns them, one at a time, into what the box shows, so the box is
// the same however the stream is cut into pieces.

export const OFFLINE = "The question box is offline right now.";
export const MODEL = "claude-haiku-5-5";

/** A question just asked: nothing back yet. */
export const asking = (question) => ({
  question,
  status: "streaming", // then "done", or "error" with `error` the sentence to show
  passages: [], // [{text, cites: [{n, url, quote}]}]
  sources: [], // [{n, url, title}], by n
  read: null, // {pages, input, cached}
  trace: null, // the done line's
  left: null,
  error: null,
});

// Only a page on this site, as the marker is a link to it: "/", or a path
// of plain segments that ends in "/" as every page's address here does. One
// "/" first, no "//", none of the "\" a browser reads as "/" ("/\host" is
// another site), no "." or ".." segment and none that ends in "." (a
// browser resolves those to somewhere else), nothing but letters, digits,
// "-", "_", ".", "~" and "/".
const onSite = (url) => typeof url === "string" && /^\/(?:[A-Za-z0-9_~-][A-Za-z0-9._~-]*\/)*$/.test(url) && !url.includes("./");

const failed = (state, error) => (state.status === "streaming" ? { ...state, status: "error", error } : state);

/**
 * The box after one more line. A `cite` closes the text before it, and the
 * `cite` lines straight after it are more sources for the same passage: one
 * marker a page, the first quote for it its title. Text after a cite starts
 * a new passage. Nothing changes the box once a closing line is in.
 */
export function fold(state, line) {
  if (state.status !== "streaming") return state;
  switch (line?.t) {
    case "read":
      return { ...state, read: { pages: line.pages, input: line.input, cached: line.cached } };
    case "text": {
      const last = state.passages.at(-1);
      return last && last.cites.length === 0
        ? { ...state, passages: [...state.passages.slice(0, -1), { ...last, text: last.text + line.v }] }
        : { ...state, passages: [...state.passages, { text: line.v, cites: [] }] };
    }
    case "cite": {
      if (!onSite(line.url)) return state;
      const sources = state.sources.some((s) => s.n === line.n)
        ? state.sources
        : [...state.sources, { n: line.n, url: line.url, title: line.title }].sort((a, b) => a.n - b.n);
      const last = state.passages.at(-1) ?? { text: "", cites: [] };
      const cites = last.cites.some((c) => c.n === line.n) ? last.cites : [...last.cites, { n: line.n, url: line.url, quote: line.quote }];
      return { ...state, sources, passages: [...state.passages.slice(0, -1), { ...last, cites }] };
    }
    case "done":
      return { ...state, status: "done", trace: line.trace, left: line.left };
    case "error":
      return failed(state, OFFLINE);
    default:
      return state;
  }
}

/** The box once the stream has ended: with no closing line, it was cut short. */
export const ended = (state) => (state.status === "streaming" ? failed(state, OFFLINE) : state);

/** A refusal before any stream, or a request that failed: a 429's own
 *  sentence, otherwise offline. */
export const refused = (state, status, body) => failed(state, status === 429 && typeof body?.error === "string" ? body.error : OFFLINE);

const count = new Intl.NumberFormat("en-US");
const twoPlaces = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const seconds = (ms) => `${twoPlaces.format(ms / 1000)} s`;

/**
 * The trace's rows, each [label, parts], the parts null until their line is
 * in, and shown joined by " · ". The tokens read from the cache are lit
 * when there are any: {text, lit}.
 */
export function traceRows(state) {
  const { read, trace } = state;
  return [
    ["read", read && [`${count.format(read.pages)} pages`, `${count.format(read.input)} tokens`, { text: `${count.format(read.cached)} from cache`, lit: read.cached > 0 }]],
    // The model is the contract's until the closing line names it.
    ["model", trace ? [trace.model] : read && [MODEL]],
    ["first word", trace && [seconds(trace.firstMs)]],
    ["done", trace && [seconds(trace.totalMs), `${count.format(trace.output)} tokens out`]],
    ["cost", trace && [`$${trace.usd.toFixed(4)}`]],
  ];
}

/**
 * Asks `question` at `api` and hands each line to `onLine` as it comes.
 * Resolves with {status, body} for a refusal before any stream, or with
 * {status: 200} once the stream has ended. Rejects if the request fails or
 * is aborted. A line that is not JSON is an error line.
 */
export async function ask(api, question, { signal, onLine }) {
  // A string body goes as text/plain, so the browser asks no permission first.
  const res = await fetch(`${api}/ask`, { method: "POST", body: JSON.stringify({ q: question }), signal, credentials: "omit", cache: "no-store" });
  if (!res.ok) return { status: res.status, body: await res.json().catch(() => null) };
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  const parse = (text) => {
    try {
      return JSON.parse(text);
    } catch {
      return { t: "error" };
    }
  };
  let rest = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    const lines = (rest + value).split("\n");
    rest = lines.pop();
    for (const l of lines) if (l.trim()) onLine(parse(l));
  }
  if (rest.trim()) onLine(parse(rest));
  return { status: 200 };
}
