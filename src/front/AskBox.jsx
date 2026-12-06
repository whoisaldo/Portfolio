// src/front/AskBox.jsx: the homepage's question box, the part of it in the
// homepage's own chunk. It holds the field's words and the question asked,
// and draws the form (AskForm.jsx) from the first paint. The answer, and the
// asking itself, are the box's own chunk (Ask.jsx), loaded with the section:
// it comes in under the form and never replaces it, so a reader who tabbed
// into the field and started typing keeps the focus and every letter, and a
// question asked before it comes is asked when it does.
import React, { lazy, Suspense, useState } from "react";
import AskForm from "./AskForm";

const Ask = lazy(() => import("./Ask"));

export default function AskBox({ api }) {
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

  return (
    <>
      <AskForm value={value} onChange={setValue} onAsk={onAsk} />
      <Suspense fallback={null}>
        <Ask api={api} asked={asked} />
      </Suspense>
    </>
  );
}
