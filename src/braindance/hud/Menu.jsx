// src/braindance/hud/Menu.jsx: the play menu. Before the drive (`front`, at
// /braindance?play) it stands on the title's own painting while the city loads
// behind it; in the middle of one, Esc or the controller's Menu puts it up over
// a city that waits.
//
// A list down the left, and what it opens on the right: the chapters, the
// gigs, the city with nobody waiting, the settings and the controls. The arrows,
// a stick or the pointer choose; Enter or A; Esc or B goes back, and then away.
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { set, useBd } from "../store";
import { forgetJournal } from "../journal";
import { CHOICES, MOUSE, setSetting } from "../settings";
import { getVolume, setSoundEnabled, setVolume, soundEnabled } from "../../lib/audio";
import { attachUiSfx, hoverBlip } from "../../lib/ui-sfx";
import { useFocusTrap } from "../../hooks";
import { SLASH } from "../../lib/hand";
import { CHAPTERS, reachedOf } from "../roam/story-script";
import { GIGS } from "../roam/jobs";
import { CONTROLS_OF, MENU, PAD_CONTROLS, ROAM_CONTROLS, SETTINGS } from "../roam/words";
import NightPoster from "../../components/intro/NightPoster";
import lettering from "../../assets/Intro/night-title.svg";
import Face from "./Face";
import { worth } from "./gig-words";
import { nextOf } from "./menu-move";
import "../../components/intro/entrance.css";
import "./menu.css";

const PICTURES = import.meta.glob("../../assets/play/*.webp", { eager: true, query: "?url", import: "default" });
const picture = (name) => PICTURES[`../../assets/play/${name}.webp`];
const two = (n) => String(n).padStart(2, "0");

const PULL = SLASH.slice(0, SLASH.indexOf("M", 1)); // (whole: the brush's streaks would cut the small words)

/** A pull of paint, under whatever is chosen. */
const Slash = ({ d = SLASH }) => (
  <svg className="pm-slash" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
    <path d={d} fillRule="evenodd" />
  </svg>
);
/** One thing is chosen at a time: the pointer, once it moves, chooses what it is on. */
const point = (event) => {
  const on = event.target.closest?.(".pm-list button, .pm-pane :is(ol, ul, .pm-lights) button:not(:disabled)");
  if (on && on !== document.activeElement) on.focus({ preventScroll: true });
};

function Chapters({ story, onBegin, onGoOn, going }) {
  const reached = reachedOf(story);
  const [at, setAt] = useState(story.chapter);
  const play = useRef(null);
  const c = CHAPTERS[at];
  const locked = at > reached;
  return (
    <div className="pm-chapters">
      <ol>
        {CHAPTERS.map((ch, i) => (
          <li key={ch.id}>
            <button
              type="button"
              data-first={i === story.chapter ? "" : undefined}
              className={`${story.done.includes(ch.id) ? "is-done" : ""} ${i > reached ? "is-later" : ""}`}
              aria-current={i === at}
              onFocus={() => setAt(i)}
              onClick={() => {
                setAt(i);
                if (i <= reached) play.current?.focus();
              }}
            >
              <b>{two(i + 1)}</b>
              <span>{i > reached ? MENU.later : ch.title}</span>
              {i === story.chapter && <i>{MENU.now}</i>}
            </button>
          </li>
        ))}
      </ol>
      <div className="pm-plate" key={at}>
        {locked || !picture(c.id) ? <span className="pm-plate-shut">{two(at + 1)}</span> : <img src={picture(c.id)} alt="" width="960" height="540" />}
        <p className="pm-plate-name">
          <Slash />
          <span>{locked ? MENU.later : c.title}</span>
        </p>
        <p className="pm-plate-line">{locked ? MENU.laterLine : c.line}</p>
      </div>
      <div className="pm-acts">
        {going && at === story.chapter && (
          <button type="button" className="pm-btn" onClick={onGoOn}>
            {MENU.carry}
          </button>
        )}
        <button type="button" className="pm-btn is-main" ref={play} disabled={locked} onClick={() => onBegin({ chapter: at })}>
          {MENU.start}
        </button>
      </div>
    </div>
  );
}

function Free({ onBegin }) {
  return (
    <>
      <p className="pm-line">{MENU.freeLine}</p>
      <div className="pm-lights">
        {["night", "dusk", "day"].map((name) => (
          <button key={name} type="button" onClick={() => onBegin({ light: name })}>
            {picture(name) && <img src={picture(name)} alt="" width="640" height="720" />}
            <b>{name}</b>
            <span>{MENU.lights[name]}</span>
          </button>
        ))}
      </div>
    </>
  );
}

function Gigs({ met, best, onBegin }) {
  return (
    <>
      <p className="pm-line">{MENU.gigsLine}</p>
      <ul className="pm-gigs">
        {GIGS.map((g) => {
          const has = met.includes(g.stop);
          const won = best[g.id];
          return (
            <li key={g.id}>
              <button type="button" disabled={!has} onClick={() => onBegin({ gig: g.id })}>
                <Face id={g.by ?? undefined} stop={g.stop} size={46} />
                <b>{has ? g.title : g.name}</b>
                <span>{has ? g.pitch : MENU.unmet}</span>
                {won && (
                  <em className={`bd-medal is-${won.medal}`} title={`${MENU.best} ${worth(g, won.value)}`}>
                    {worth(g, won.value)}
                  </em>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Choice({ label, value, options, onChange }) {
  return (
    <div className="pm-row" role="group" aria-label={label}>
      <span>{label}</span>
      <div className="pm-choice">
        {options.map(([v, words]) => (
          <button key={String(v)} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>
            {words}
          </button>
        ))}
      </div>
    </div>
  );
}

function Slide({ label, value, min, max, step, shown, onChange }) {
  return (
    <label className="pm-row">
      <span>{label}</span>
      <div className="pm-slide">
        <input type="range" min={min} max={max} step={step} value={value} style={{ "--k": (value - min) / (max - min) }} onChange={(event) => onChange(Number(event.target.value))} />
        <output>{shown}</output>
      </div>
    </label>
  );
}

const ON_OFF = [[true, SETTINGS.on], [false, SETTINGS.off]];

function Settings({ engineRef, onForgotten }) {
  const { settings: s, muted } = useBd();
  const e = engineRef.current;
  const [volume, setShown] = useState(() => (muted || !soundEnabled() ? 0 : Math.round(getVolume() * 100)));
  const [full, setFull] = useState(() => Boolean(document.fullscreenElement));
  const [sure, setSure] = useState(false);
  useEffect(() => {
    const on = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);
  const louder = (v) => {
    setShown(v);
    setSoundEnabled(v > 0);
    e?.setMuted(v === 0);
    if (v > 0) (e ?? { setVolume }).setVolume(v / 100);
  };
  return (
    <div className="pm-settings">
      <Slide label={SETTINGS.volume} value={volume} min={0} max={100} step={5} shown={volume} onChange={louder} />
      <Choice label={SETTINGS.music} value={s.music} options={ON_OFF} onChange={(v) => (e?.roam?.on ? e.setRadio(v) : setSetting("music", v))} />
      <Slide label={SETTINGS.mouse} value={Math.round(s.mouse * 100)} min={MOUSE[0] * 100} max={MOUSE[1] * 100} step={10} shown={`${s.mouse.toFixed(1)}×`} onChange={(v) => setSetting("mouse", v / 100)} />
      <Choice label={SETTINGS.invert} value={s.invert} options={[[false, SETTINGS.straight], [true, SETTINGS.turned]]} onChange={(v) => setSetting("invert", v)} />
      <Choice label={SETTINGS.lines} value={s.lines} options={CHOICES.lines.map((v) => [v, SETTINGS[v]])} onChange={(v) => setSetting("lines", v)} />
      <Choice label={SETTINGS.keys} value={s.keys} options={ON_OFF} onChange={(v) => setSetting("keys", v)} />
      <Choice label={SETTINGS.picture} value={s.picture} options={CHOICES.picture.map((v) => [v, SETTINGS[v]])} onChange={(v) => (e ? e.setPicture(v) : setSetting("picture", v))} />
      <Choice label={SETTINGS.screen} value={full} options={ON_OFF} onChange={(v) => void (v ? document.documentElement.requestFullscreen?.() : document.exitFullscreen?.())?.catch?.(() => {})} />
      <div className="pm-row is-forget">
        <span>{sure ? SETTINGS.forgetLine : ""}</span>
        <div className="pm-choice">
          {sure ? (
            <>
              <button type="button" autoFocus onClick={() => setSure(false)}>{SETTINGS.keep}</button>
              <button
                type="button"
                className="is-sure"
                onClick={() => {
                  setSure(false);
                  forgetJournal();
                  onForgotten();
                }}
              >
                {SETTINGS.sure}
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setSure(true)}>{SETTINGS.forget}</button>
          )}
        </div>
      </div>
    </div>
  );
}

function Controls() {
  const groups = [["wheel"], ["foot", "pad"], ["city"]];
  const of = (id) => (id === "pad" ? PAD_CONTROLS : ROAM_CONTROLS.filter((c) => c.of === id));
  return (
    <div className="pm-controls" tabIndex={0}>
      {groups.map((ids) => (
        <div key={ids[0]}>
          {ids.map((id) => (
            <section key={id}>
              <h3>{CONTROLS_OF[id]}</h3>
              <ul>
                {of(id).map((c) => (
                  <li key={c.what}>
                    <span>
                      {c.keys.map((k) => <kbd key={k}>{k}</kbd>)}
                    </span>
                    {c.what}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ))}
    </div>
  );
}

/** A controller, while the menu is up: once a press, and again while held. */
function usePad({ move, yes, back }) {
  const act = useRef(null);
  useEffect(() => {
    act.current = { move, yes, back };
  });
  useEffect(() => {
    let raf = 0;
    let was = null;
    let again = 0;
    const read = (now) => {
      raf = requestAnimationFrame(read);
      const pad = Array.from(navigator.getGamepads?.() ?? []).find((p) => p?.connected && p.mapping === "standard");
      if (!pad) {
        was = null;
        return;
      }
      const down = (i) => Boolean(pad.buttons[i]?.pressed);
      const [x, y] = [pad.axes[0] ?? 0, pad.axes[1] ?? 0];
      const is = { up: down(12) || y < -0.55, down: down(13) || y > 0.55, left: down(14) || x < -0.55, right: down(15) || x > 0.55, yes: down(0), back: down(1), menu: down(9) };
      const before = was ?? is; // (what woke it, or put the menu up, is no press)
      const way = ["up", "down", "left", "right"].find((k) => is[k]);
      if (way && (!before[way] || now > again)) {
        again = now + (before[way] ? 130 : 380);
        set({ pad: true });
        act.current.move(way === "left" ? -1 : way === "right" ? 1 : 0, way === "up" ? -1 : way === "down" ? 1 : 0);
      }
      if (is.yes && !before.yes) act.current.yes();
      if ((is.back && !before.back) || (is.menu && !before.menu)) act.current.back(is.menu);
      was = is;
    };
    raf = requestAnimationFrame(read);
    return () => cancelAnimationFrame(raf);
  }, []);
}

export default function Menu({ engineRef, front = false, loading = null, failed = false, leaving = false, onBegin, onLeave, leaves = MENU.page }) {
  const state = useBd();
  const { story, pad } = state;
  const root = useRef(null);
  const opened = useRef(null);
  const [pane, setPane] = useState(null);
  const [chosen, setChosen] = useState(null); // on the list, while the city is still on its way
  const here = loading === null; // the city
  const over = story.done.length >= CHAPTERS.length;
  const begun = story.chapter > 0 || story.step > 0;

  useEffect(() => attachUiSfx(), []);
  // The city waits, and is only drawn where it can be seen.
  useEffect(() => {
    const e = engineRef.current;
    e?.menu(true, { behind: front });
    return () => e?.menu(false);
    // (Again once there is one.)
  }, [engineRef, front, here]);

  const away = useCallback(() => set({ atlas: false }), []);
  const begin = (choice, id) => {
    setChosen(id ?? pane);
    if (front) onBegin(choice);
    else {
      away();
      const roam = engineRef.current?.roam;
      if (choice.gig) roam?.gigs.play(choice.gig);
      else roam?.begin(choice);
    }
  };
  const back = useCallback((all = false) => {
    if (pane && !(all && !front)) {
      setPane(null);
      opened.current?.focus();
    } else if (!front) away();
  }, [pane, front, away]);

  const at = `${two(story.chapter + 1)} ${CHAPTERS[story.chapter].title}`;
  const items = [
    ...(front || !story.on ? [{ id: "story", label: over ? MENU.again : begun || !front ? MENU.go : MENU.play, small: over ? null : at, does: () => begin(over ? { chapter: 0 } : {}, "story") }] : []),
    ...(front ? [] : [{ id: "resume", label: MENU.resume, small: story.on ? (state.task?.goal ?? at) : (state.room?.title ?? state.district), does: away }]),
    ...(front || state.roof ? [] : [{ id: "map", label: MENU.map, does: () => set({ atlas: true }) }]),
    { id: "chapters", label: MENU.chapters },
    { id: "free", label: MENU.free },
    { id: "gigs", label: MENU.gigs },
    { id: "settings", label: MENU.settings },
    { id: "controls", label: MENU.controls },
    { id: "leave", label: leaves, does: onLeave, quiet: true },
  ];
  // (In a drive, going on with it is first.)
  if (!front) items.sort((a, b) => (b.id === "resume") - (a.id === "resume"));

  useFocusTrap(root, true, () => back());
  // Into what was opened.
  useLayoutEffect(() => {
    if (pane) (root.current.querySelector(".pm-pane [data-first]") ?? root.current.querySelector(".pm-pane :is(button:not(:disabled), input, [tabindex])"))?.focus({ preventScroll: true });
  }, [pane]);

  const move = useCallback((dx, dy) => {
    const now = document.activeElement;
    if (dx && now?.type === "range") {
      dx > 0 ? now.stepUp() : now.stepDown();
      now.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    const all = [...root.current.querySelectorAll("button:not(:disabled), input")];
    const boxes = all.map((el) => {
      const { x, y, width: w, height: h } = el.getBoundingClientRect();
      return { x, y, w, h };
    });
    const to = all[nextOf(boxes, all.indexOf(now), dx, dy)];
    if (!to || to === now) return;
    to.focus();
    hoverBlip();
  }, []);
  useEffect(() => {
    const ways = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    const onKey = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      set({ pad: false });
      const way = ways[event.key];
      // (A slider's own arrows are its own; a list of keys scrolls.)
      if (way && !(way[0] && document.activeElement?.type === "range")) {
        event.preventDefault();
        move(...way);
      } else if (event.key === "Backspace") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move, back]);
  usePad({ move, back, yes: () => document.activeElement?.click?.() });

  const names = { chapters: MENU.chapters, free: MENU.free, gigs: MENU.gigs, settings: MENU.settings, controls: MENU.controls };
  const waiting = !here && !failed;
  return (
    <div className={`pm ${front ? "is-front" : "is-over"} ${pane ? "has-pane" : ""} ${leaving ? "is-leaving" : ""}`} ref={root} role="dialog" aria-modal="true" aria-label={front ? MENU.label : MENU.paused} data-bd-ui="" onPointerMove={point}>
      {front && <NightPoster rain={!waiting} />}
      <nav className="pm-list" aria-label={MENU.label}>
        {front ? (
          <img className="pm-title" src={lettering} alt="Night City" width="1472" height="570" />
        ) : (
          <p className="pm-paused">
            <Slash />
            <span>{MENU.paused}</span>
          </p>
        )}
        <ul>
          {items.map((it) => (
            <li key={it.id}>
              <button
                type="button"
                data-autofocus={it === items[0] ? "" : undefined}
                className={`pm-item ${it.quiet ? "is-quiet" : ""} ${pane === it.id ? "is-open" : ""}`}
                aria-expanded={it.does ? undefined : pane === it.id}
                aria-busy={waiting && chosen === it.id}
                onClick={(event) => {
                  if (it.does) {
                    it.does();
                    return;
                  }
                  opened.current = event.currentTarget;
                  setPane(it.id);
                }}
              >
                <Slash d={PULL} />
                <span>{it.label}</span>
                {it.small && <small>{it.small}</small>}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      {pane && (
        <section className={`pm-pane is-${pane}`} key={pane} aria-label={names[pane]}>
          <h2>{names[pane]}</h2>
          {pane === "chapters" && <Chapters story={story} going={begun && !over} onBegin={begin} onGoOn={() => (front || !story.on ? begin({}) : away())} />}
          {pane === "free" && <Free onBegin={begin} />}
          {pane === "gigs" && <Gigs met={state.met} best={state.best} onBegin={begin} />}
          {pane === "settings" && (
            <Settings
              engineRef={engineRef}
              onForgotten={() => {
                back();
                if (!front) begin({ chapter: 0 });
              }}
            />
          )}
          {pane === "controls" && <Controls />}
        </section>
      )}
      <footer className="pm-foot">
        {failed ? (
          <p role="alert">{MENU.failed}</p>
        ) : waiting ? (
          <div className={`pm-load ${chosen ? "is-wanted" : ""}`} role="progressbar" aria-label={MENU.loading} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(loading * 100)}>
            <span>{MENU.loading}</span>
            <i><b style={{ transform: `scaleX(${loading})` }} /></i>
          </div>
        ) : (
          <p aria-hidden="true">
            <kbd>{pad ? "D-pad" : "↑ ↓"}</kbd> {MENU.hints.move}
            <kbd>{pad ? "A" : "Enter"}</kbd> {MENU.hints.yes}
            {(pane || !front) && (
              <>
                <kbd>{pad ? "B" : "Esc"}</kbd> {pane ? MENU.hints.back : MENU.resume}
              </>
            )}
          </p>
        )}
      </footer>
    </div>
  );
}
