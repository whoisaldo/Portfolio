// src/front/AskBox.jsx: the homepage's question box, the part of it in the
// homepage's own chunk. It holds the field's words and the question asked,
// and draws the form straight away. Load the answer chunk on first submit,
// leaving the field and its focus in place.
import React, { lazy, Suspense, useRef, useState } from "react";
import { X } from "lucide-react";
import AskForm from "./AskForm";

const Ask = lazy(() => import("./Ask"));

export default function AskBox({ api }) {
  const input = useRef(null);
  const [value, setValue] = useState("");
  // {question, n}: n counts the questions, so the same one asked again is
  // asked again.
  const [asked, setAsked] = useState(null);

  const onAsk = (text) => {
    const question = text.trim();
    if (!question) return;
    setValue(text);
    setAsked((last) => ({ question, n: (last?.n ?? 0) + 1 }));
  };

  const clear = () => {
    setAsked(null);
    setValue("");
    input.current.focus({ preventScroll: true });
  };

  return (
    <>
      <AskForm input={input} value={value} onChange={setValue} onAsk={onAsk} />
      {asked && (
        <div className="answer-panel chamfer relative mt-5 bg-ink-raised p-5 sm:p-6">
          <p className="pr-8 font-display font-semibold leading-snug text-bone [overflow-wrap:anywhere]">{asked.question}</p>
          <button type="button" className="absolute right-2 top-2 grid size-11 place-items-center text-muted hover:text-volt"
            aria-label="Clear answer" onClick={clear} data-track="ask">
            <X size={18} aria-hidden="true" />
          </button>
          <Suspense fallback={<p className="reading mt-4" role="status">Reading the portfolio…</p>}>
            <Ask api={api} asked={asked} />
          </Suspense>
        </div>
      )}
    </>
  );
}
