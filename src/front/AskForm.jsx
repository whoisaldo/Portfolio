// src/front/AskForm.jsx: the question box at rest, the field and the three
// suggestions. Part of the homepage's own chunk (AskBox.jsx draws it), so it
// is there from the first paint, takes the keyboard before the box's own
// chunk (Ask.jsx) has come, and is never swapped for another.
//
// The buttons are tracked as "ask" (data-track): the analytics beacon names
// a button by its words otherwise, and a suggestion's words are a question.
import React, { useEffect } from "react";
import { Search, CornerDownLeft } from "lucide-react";
import { ask } from "../data/home";

export default function AskForm({ input, value, onChange, onAsk }) {
  const empty = !value.trim();
  useEffect(() => {
    const focus = (event) => {
      if (event.key !== "/" || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      if (document.querySelector("dialog[open]") || event.target.isContentEditable || event.target.closest?.("input,textarea,select")) return;
      event.preventDefault();
      input.current.focus({ preventScroll: true });
      input.current.scrollIntoView({ block: "center" });
    };
    window.addEventListener("keydown", focus);
    return () => window.removeEventListener("keydown", focus);
  }, [input]);
  return (
    <form
      className="mt-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!empty) onAsk(value);
      }}
    >
      {/* The hairline is the frame, 1px of it showing around the field, cut
          at the bottom right with it (see .chamfer in index.css). Volt while
          the field has the focus: a ring would be cut away. */}
      <div className="ask-input chamfer-br relative bg-ink-line p-px has-[input:focus-visible]:bg-volt">
        <div className="chamfer-br bg-ink-raised">
          <Search className="absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-volt" aria-hidden="true" />
          <input
            ref={input}
            aria-keyshortcuts="/"
            type="text"
            name="q"
            aria-label="Your question"
            placeholder={ask.placeholder}
            maxLength={300}
            autoComplete="off"
            enterKeyHint="send"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="block h-[54px] w-full bg-transparent pl-11 pr-14 text-base text-bone placeholder:text-dim focus-visible:shadow-none"
          />
        </div>
        <button
          type="submit"
          aria-label="Ask"
          data-track="ask"
          disabled={empty}
          className="chamfer-br chamfer-sm absolute right-2 top-2 flex size-10 items-center justify-center bg-volt text-ink transition-[background-color,opacity] duration-150 hover:bg-bone disabled:bg-transparent disabled:text-dim"
        >
          {empty ? <kbd className="ask-key" aria-hidden="true">/</kbd> : <CornerDownLeft className="size-4" aria-hidden="true" />}
        </button>
      </div>
      <ul className="mt-3 flex flex-wrap gap-2">
        {ask.suggestions.map((s) => (
          <li key={s}>
            <button
              type="button"
              data-track="ask"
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
