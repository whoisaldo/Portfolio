// src/front/Ask.jsx: the homepage's question box. A reader asks about Ali's
// work; Claude Haiku answers from this site's pages through the stats
// service, each passage marked with the page it comes from, and beside the
// answer the run's trace: what it read, the tokens, the time and the cost.
//
// Its own chunk, loaded with the section; nothing goes to the service until
// a question is asked. One answer at a time: a new question cancels the
// stream before it. The question is kept nowhere: not in storage, and not
// in the analytics (AskForm.jsx).
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import AskForm from "./AskForm";
import { ask, asking, ended, fold, refused, traceRows } from "./ask-stream";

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
 *  row between its parts, never inside one. */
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
                    <span className={`whitespace-nowrap ${part.lit ? "text-volt" : ""}`}>{part.text ?? part}</span>
                  </React.Fragment>
                ))
              : pending}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default function Ask({ api }) {
  const [value, setValue] = useState("");
  const [run, setRun] = useState(null);
  const current = useRef(null);

  useEffect(() => () => current.current?.abort(), []);

  const submit = (text) => {
    const question = text.trim();
    if (!question) return;
    setValue(text);
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;
    // Only the run still current changes the box.
    const update = (step) => current.current === controller && setRun(step);
    update(asking(question));
    ask(api, question, { signal: controller.signal, onLine: (line) => update((r) => fold(r, line)) }).then(
      (result) => update((r) => (result.status === 200 ? ended(r) : refused(r, result.status, result.body))),
      () => update((r) => refused(r, 0)),
    );
  };

  const streaming = run?.status === "streaming";
  const title = (n) => run.sources.find((s) => s.n === n)?.title;
  return (
    <>
      <AskForm value={value} onChange={setValue} onAsk={submit} />
      {run && (
        <div className="mt-8">
          <p className="text-xs text-dim">You asked</p>
          <p className="mt-1 text-pretty text-bone">{run.question}</p>
          <div aria-live="polite" aria-busy={streaming} className="prose-dark mt-4 whitespace-pre-line text-pretty">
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
                {streaming && run.passages.length === 0 && pending}
              </>
            )}
          </div>
          {!run.error && (
            <>
              {run.sources.length > 0 && (
                <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
                  <span className="text-dim">Sources</span>
                  <ol className="flex flex-wrap gap-x-4 gap-y-1">
                    {run.sources.map((s) => (
                      <li key={s.n}>
                        <span className="tabular-nums text-volt">{s.n}</span>{" "}
                        <Link to={s.url} className="text-muted transition-colors duration-150 hover:text-volt">
                          {s.title}
                        </Link>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              <Trace run={run} />
              <p className="mt-4 text-pretty text-xs text-dim">
                Written by Claude Haiku from this site’s pages, so it can be wrong. Questions aren’t stored.
                {run.left !== null && ` ${run.left} left today.`}
              </p>
            </>
          )}
        </div>
      )}
    </>
  );
}

