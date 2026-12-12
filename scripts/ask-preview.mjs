// Optional preview for a host running Ollama. Build with static-pages first,
// then PORTFOLIO_OLLAMA_PORT=11434 npm run preview. The browser can ask a
// question against the public pages, never choose the model or URL.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { passages } from "../src/front/search.js";

const model = "qwen3:8b";
export default function previewAsk() {
  const port = Number(process.env.PORTFOLIO_OLLAMA_PORT);
  if (!port) return null;
  return {
    name: "portfolio-ask-preview",
    async configurePreviewServer(server) {
      const { pages } = JSON.parse(await readFile(join(server.config.build.outDir, "site.json"), "utf8"));
      let active = 0;
      server.middlewares.use("/_portfolio/ask", async (req, res) => {
        const reject = (code) => res.writeHead(code).end();
        if (req.method !== "POST") return reject(405);
        const origin = req.headers.origin;
        if (!origin || !["http://", "https://"].some((p) => origin === p + req.headers.host)) return reject(403);
        if (active >= 2) return reject(503);
        let body = "";
        try {
          req.setEncoding("utf8");
          for await (const part of req) {
            body += part;
            if (body.length > 2048) return reject(413);
          }
          const { q } = JSON.parse(body);
          if (typeof q !== "string" || !q.trim() || q.length > 300) return reject(400);
          const cancel = new AbortController();
          res.on("close", () => cancel.abort());
          active++;
          try {
            await answer(passages(pages, q), q, res, port, AbortSignal.any([cancel.signal, AbortSignal.timeout(45000)]));
          } finally {
            active--;
          }
        } catch (err) {
          if (res.headersSent) res.end();
          else reject(err instanceof SyntaxError ? 400 : 503);
        }
      });
    },
  };
}

async function answer(docs, question, res, port, signal) {
  const start = performance.now();
  const context = docs.map((doc, i) => `[${i + 1}] ${doc.title}\n${doc.context}`).join("\n\n");
  const output = await fetch(`http://127.0.0.1:${port}/api/chat`, {
    method: "POST", signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model, think: false, stream: true,
      options: { num_ctx: 4096, num_predict: 200, temperature: 0.15 },
      messages: [
        { role: "system", content: "Answer questions about Ali Younes in the third person. Only use the portfolio below. If the answer is absent, say so. No other tasks. Use 1 to 3 conversational sentences, plain text. Answer only what was asked. Keep the phrasing natural and concise. Omit unrelated cosmetic details. End each fact with its source number in square brackets.\n\n" + context },
        { role: "user", content: question },
      ],
    }),
  });
  if (!output.ok) throw Error("Local model unavailable");
  res.writeHead(200, { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" });
  const send = (line) => res.write(JSON.stringify(line) + "\n");
  let first, rest = "", buffer = "";
  const flush = (end) => {
    // A bracketed citation can arrive a character at a time. Only link to
    // an index entry we supplied, never an address the model generated.
    const split = end ? buffer.length : buffer.search(/\[\d*$/);
    const cut = split < 0 ? buffer.length : split;
    const chunks = buffer.slice(0, cut).split(/\[(\d+)\]/);
    buffer = buffer.slice(cut);
    chunks.forEach((text, i) => {
      if (i % 2 === 0 && text) send({ t: "text", v: text });
      if (i % 2 === 1 && docs[+text - 1]) {
        const { url, title, quote } = docs[+text - 1];
        send({ t: "cite", n: +text, url, title, quote });
      }
    });
  };
  for await (const part of output.body.pipeThrough(new TextDecoderStream())) {
    const lines = (rest + part).split("\n");
    rest = lines.pop();
    for (const line of lines.filter(Boolean)) {
      const item = JSON.parse(line);
      const text = item.message?.content;
      if (text) {
        first ??= performance.now();
        buffer += text;
        flush(false);
      }
      if (item.done && first) {
        flush(true);
        send({ t: "read", pages: docs.length, input: item.prompt_eval_count, cached: item.prompt_eval_cached_count ?? 0 });
        send({ t: "done", left: null, trace: { model, firstMs: first - start, totalMs: performance.now() - start, output: item.eval_count, usd: 0 } });
        return res.end();
      }
    }
  }
  res.end();
}
