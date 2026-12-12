// src/front/Ask.jsx: the homepage's question box. A reader asks about Ali's
// work; Claude Haiku answers from this site's pages through the stats
// service, each passage marked with the page it comes from, and beside the
// answer the run's trace: what it read, the tokens, the time and the cost.
//
// Its own chunk, loaded on the first question, under the form the homepage drew
// already (AskBox.jsx); nothing goes to the service until a question is
// asked. One answer at a time: a new question cancels the stream before it.
// The question is kept nowhere: not in storage, and not in the analytics
// (AskForm.jsx).
//
// Anything here may be one long word, the question or what the service
// sends: a narrow screen breaks it anywhere rather than scroll sideways.
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { passages } from "./search";
import { ask, asking, ended, fold, refused, traceRows } from "./ask-stream";

const BREAK = "[overflow-wrap:anywhere]";

// The dim "…" of a row or an answer not in yet, still with reduced motion.
const pending = <span className="animate-pulse text-dim motion-reduce:animate-none">…</span>;

/** A passage's source: its number, a link to the page, the quote its title. */
function Marker({ cite, title }) {
  return (
    <Link
      to={cite.url}
      title={cite.quote}
      aria-label={`Source ${cite.n}: ${title}`}
      className="ml-1 inline-flex h-[18px] min-w-[18px] items-center justify-center bg-ink-raised px-1 align-[0.12em] font-sans text-[11px] font-semibold not-italic leading-none tabular-nums text-volt transition-colors duration-150 hover:bg-volt hover:text-ink"
    >
      {cite.n}
    </Link>
  );
}

/** One row a fact, filled in as its line comes. A narrow screen wraps a
 *  row between its parts, and inside one only if it is wider than the row. */
function Trace({ run }) {
  return (
    <dl className="mt-6 border border-ink-line px-3 py-3 font-mono text-xs leading-6 sm:px-4">
      {traceRows(run).map(([label, parts]) => (
        <div key={label} className="flex gap-3">
          <dt className="w-[4.75rem] shrink-0 text-dim sm:w-[5.5rem]">{label}</dt>
          <dd className="min-w-0 tabular-nums text-bone">
            {parts
              ? parts.map((part, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && " · "}
                    <span className={`inline-block max-w-full ${BREAK} ${part.lit ? "text-volt" : ""}`}>{part.text ?? part}</span>
                  </React.Fragment>
                ))
              : pending}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** `asked` is AskBox's {question, n}, null until the first. Each new one is
 *  asked, and the one before it, if it is still streaming, stopped. */
export default function Ask({ api, asked }) {
  // The box for question `n`. A question newer than the box is drawn as
  // just asked in the same paint that asks it, so the answer before it is
  // never on screen under it.
  const [box, setBox] = useState(null);
  const run = asked && (box?.n === asked.n ? box : asking(asked.question));

  useEffect(() => {
    if (!asked) return;
    const { question, n } = asked;
    const controller = new AbortController();
    // Only the run still current changes the box.
    const update = (step) => !controller.signal.aborted && setBox((b) => ({ ...step(b?.n === n ? b : asking(question)), n }));
    const fallback = async () => {
      if (controller.signal.aborted) return;
      try {
        const response = await fetch("/site.json", { signal: controller.signal });
        const { pages } = await response.json();
        const results = passages(pages, question).filter((doc) => doc.rank);
        update((r) => ({ ...r, status: "results", results }));
      } catch {
        update((r) => refused(r, 0));
      }
    };
    ask(api, question, { signal: controller.signal, onLine: (line) => update((r) => fold(r, line)) }).then(
      (result) => {
        if (result.status === 200) update(ended);
        else if (result.status === 429) update((r) => refused(r, result.status, result.body));
        else fallback();
      },
      fallback,
    );
    return () => controller.abort();
  }, [api, asked]);

  if (!run) return null;
  if (run.results) return (
    <div role="status" className="mt-6 space-y-4">
      <p className="text-sm text-dim">AI is offline. {run.results.length ? "Here are matching pages." : "I couldn’t find a matching page."}</p>
      {run.results.map((doc) => (
        <div key={doc.url}>
          <Link className="font-medium text-volt" to={doc.url}>{doc.title}</Link>
          <p className="mt-1 line-clamp-3 text-muted">{doc.quote}</p>
        </div>
      ))}
    </div>
  );
  const streaming = run.status === "streaming";
  const title = (n) => run.sources.find((s) => s.n === n)?.title;
  return (
    <div>
      <div aria-live="polite" aria-busy={streaming} className={`prose-dark mt-4 whitespace-pre-line text-pretty ${BREAK}`}>
        {run.error ?? (
          <>
            {run.passages.map((p, i) => (
              <React.Fragment key={i}>
                {p.text}
                {p.cites.map((c) => (
                  <Marker key={c.n} cite={c} title={title(c.n)} />
                ))}
              </React.Fragment>
            ))}
            {streaming && run.passages.length === 0 && (
              <span className="reading text-base text-muted">Reading the portfolio…</span>
            )}
          </>
        )}
      </div>
      {!run.error && (
        <>
          {run.sources.length > 0 && (
            <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-ink-line pt-4 text-sm">
              <span className="text-dim">Sources</span>
              <ol className="flex min-w-0 flex-wrap gap-x-4 gap-y-1">
                {run.sources.map((s) => (
                  <li key={s.n} className={`min-w-0 ${BREAK}`}>
                    <span className="tabular-nums text-volt">{s.n}</span>{" "}
                    <Link to={s.url} className="text-muted transition-colors duration-150 hover:text-volt">
                      {s.title}
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          )}
          <details className="mt-5 text-sm text-dim">
            <summary className="cursor-pointer hover:text-volt">How this answer was generated</summary>
            <Trace run={run} />
          </details>
          <p className="mt-4 text-pretty text-xs text-dim">
            {api === "/_portfolio" ? "Local preview with Qwen 3." : "Written by Claude Haiku."} Answers can be wrong. Questions aren’t stored.
            {run.left !== null && ` ${run.left} left today.`}
          </p>
        </>
      )}
    </div>
  );
}
