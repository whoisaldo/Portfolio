// src/front/AskForm.jsx: the question box at rest, the field and the three
// suggestions. The homepage draws it while the box's own chunk (Ask.jsx)
// loads, `waiting`, and Ask.jsx draws it after, so the page does not move
// when one takes the other's place.
//
// The buttons are tracked as "ask" (data-track): the analytics beacon names
// a button by its words otherwise, and a suggestion's words are a question.
import React from "react";
import { ArrowRight } from "lucide-react";
import { ask } from "../data/home";

export default function AskForm({ value = "", onChange, onAsk, waiting = false }) {
  const empty = !value.trim();
  return (
    <form
      className="mt-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!waiting && !empty) onAsk(value);
      }}
    >
      {/* The hairline is the frame, 1px of it showing around the field, cut
          at the bottom right with it (see .chamfer in index.css). Volt while
          the field has the focus: a ring would be cut away. */}
      <div className="chamfer-br chamfer-sm relative bg-ink-line p-px has-[input:focus-visible]:bg-volt">
        <div className="chamfer-br chamfer-sm bg-ink-raised">
          <input
            type="text"
            name="q"
            aria-label="Your question"
            placeholder={ask.placeholder}
            maxLength={300}
            autoComplete="off"
            enterKeyHint="send"
            readOnly={waiting}
            value={value}
            onChange={(e) => onChange?.(e.target.value)}
            className="block h-[46px] w-full bg-transparent pl-4 pr-14 text-base text-bone placeholder:text-dim focus-visible:shadow-none"
          />
        </div>
        <button
          type="submit"
          aria-label="Ask"
          data-track="ask"
          disabled={waiting || empty}
          className="absolute right-[6px] top-[6px] flex size-9 items-center justify-center bg-volt text-ink transition-[background-color,opacity] duration-150 hover:bg-bone disabled:opacity-40 disabled:hover:bg-volt"
        >
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>
      </div>
      <ul className="mt-3 flex flex-wrap gap-2">
        {ask.suggestions.map((s) => (
          <li key={s}>
            <button
              type="button"
              data-track="ask"
              disabled={waiting}
              onClick={() => onAsk(s)}
              className="chamfer chamfer-sm bg-ink-raised px-3 py-1.5 text-sm text-muted transition-colors duration-150 hover:bg-ink-line/60 hover:text-bone focus-visible:text-ink"
            >
              {s}
            </button>
          </li>
        ))}
      </ul>
    </form>
  );
}
