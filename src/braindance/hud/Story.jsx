// src/braindance/hud/Story.jsx: the story on the picture (roam/story.js plays
// it): a chapter's name as it begins, what somebody says and whose face it
// is, what E does here, the black it goes to, and the end of it.
import React, { useEffect } from "react";
import { set, useBd } from "../store";
import { SLASH } from "../../lib/hand";
import { STORY } from "../roam/words";
import { CHAPTERS } from "../roam/story-script";
import Face from "./Face";
import { MoonDisc } from "./Moon";

const two = (n) => String(n).padStart(2, "0");

/** Chapter by chapter, for the map: go on, or play one again. */
export function Chapters({ engineRef }) {
  const { story } = useBd();
  const roam = engineRef.current?.roam;
  const play = (n) => {
    set({ atlas: false });
    roam?.story.play(n);
  };
  const reached = Math.max(story.chapter, story.done.length ? Math.max(...story.done.map((id) => CHAPTERS.findIndex((c) => c.id === id))) : 0);
  return (
    <section className="bd-story-list" aria-label={STORY.title}>
      <header>
        <h3>{STORY.title}</h3>
        <button
          type="button"
          aria-pressed={story.on}
          onClick={() => {
            set({ atlas: false });
            if (!story.on && story.done.length >= CHAPTERS.length) play(0);
            else roam?.story.set(!story.on);
          }}
        >
          {story.on ? STORY.leave : story.done.length >= CHAPTERS.length ? STORY.over : STORY.on}
        </button>
      </header>
      <ol>
        {CHAPTERS.map((c, i) => {
          const done = story.done.includes(c.id);
          const now = story.on && story.chapter === i;
          return (
            <li key={c.id} className={`${done ? "is-done" : ""} ${now ? "is-now" : ""}`}>
              <button type="button" disabled={i > reached} title={i > reached ? STORY.later : c.line} onClick={() => play(i)}>
                <b>{two(i + 1)}</b>
                <span>{i > reached ? "…" : c.title}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Finale() {
  const { eddies } = useBd();
  const close = () => set({ finale: false });
  useEffect(() => {
    if (document.pointerLockElement) document.exitPointerLock?.();
    const key = (event) => {
      if (!["Enter", "Escape", "KeyE", "Space"].includes(event.code)) return;
      event.preventDefault();
      event.stopPropagation();
      close();
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, []);
  return (
    <div className="bd-finale" data-bd-ui="" role="dialog" aria-modal="true" aria-label={STORY.end}>
      <MoonDisc part={1} size={260} />
      <h2>{STORY.end}</h2>
      <p>{STORY.after}</p>
      <p className="bd-finale-left">
        €$ {eddies.toLocaleString("en-US")} {STORY.left}
      </p>
      <button type="button" onClick={close} autoFocus>
        {STORY.stay} <kbd>E</kbd>
      </button>
    </div>
  );
}

export default function Story() {
  const { card, said, use: asked, near, dark, finale, roof, atlas, pad, gig, brawl, task } = useBd();
  // (What the story asks for, or what there is to take hold of here.)
  const use = asked ?? near;
  const what = use && !brawl && (STORY.does[use.what] ?? use.what);
  return (
    <>
      {dark && <div className="bd-dark" aria-hidden="true" />}
      {(roof === "talk" || dark) && <div className="bd-bars" aria-hidden="true" />}
      {card && !atlas && (
        <div className="bd-act" key={card.n} role="status">
          <span className="bd-act-n">{two(card.n)}</span>
          <p className="bd-act-name">
            <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
              <path d={SLASH} fillRule="evenodd" />
            </svg>
            <span>{card.title}</span>
          </p>
          <p className="bd-act-sub">{card.line}</p>
        </div>
      )}
      {said && !atlas && (
        <div className={`bd-said ${said.call ? "is-call" : ""} ${said.who === "david" ? "is-you" : ""}`} key={`${said.who}-${said.n}-${said.text}`} role="log" aria-live="polite">
          <Face id={said.who} name={said.name} size={76} />
          <span className="bd-said-body">
            <span className="bd-said-who">
              {said.name}
              {said.call && <em>{STORY.call}</em>}
            </span>
            <span className="bd-said-text">{said.text}</span>
          </span>
          {roof === "talk" && (
            <span className="bd-said-key">
              <kbd>{pad ? "X" : "E"}</kbd>
            </span>
          )}
        </div>
      )}
      {what && !said && !atlas && !gig && (
        <p className="bd-use" role="status">
          <kbd>{pad ? "X" : "E"}</kbd> {what}
          {use.past && (
            <>
              <kbd>{pad ? "←" : "X"}</kbd> {STORY.past}
            </>
          )}
        </p>
      )}
      {task?.hint && !what && !said && !atlas && !dark && (
        <p className="bd-use is-hint">
          {task.hint.map(([key, does]) => (
            <span key={key}>
              <kbd>{key}</kbd> {does}
            </span>
          ))}
        </p>
      )}
      {finale && <Finale />}
    </>
  );
}
