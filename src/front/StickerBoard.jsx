// src/front/StickerBoard.jsx: the lid's stickers and the sheet to put more
// on from, the part of "Leave a sticker" (src/front/StickerSection.jsx)
// loaded once the section is near.
//
// The board comes from the backend's GET /stickers as this mounts, and each
// sticker put on goes to its POST /stickers (the contract's section 1). A
// sticker is put on three ways:
//
//   - With a mouse or a pen, pressed on the sheet and dragged: a copy is
//     carried with the pointer and, let go over the lid, lands where it was
//     let go. Let go anywhere else, it flies back to the sheet and nothing
//     happens. A press that does not move is a click.
//   - A click or a tap on the sheet selects one; a click or a tap on the lid
//     then puts it there. A touch never drags, so the page always scrolls.
//   - From the keyboard: the sheet is a radio group (the arrows move, Space
//     selects), and the button that comes with a selection puts it on at a
//     random spot.
//
// It is drawn at once, landing with a slap, and the request goes out; until
// the answer comes nothing else can be put on. The answer keeps it or takes
// it off again, and says so in the line under the sheet, which is read out.
// The words and the arithmetic are src/front/sticker-board.js.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LidSticker } from "./LidStickers";
import { Foot, Lid, Tray } from "./StickerSection";
import { FIRST_LINE, KINDS, NAMES, OFFLINE_LINE, afterPost, drawnAt, latest, lidPoint, onLid, randomSpot, readBoard, tiltOf, unique } from "./sticker-board";

// How far a pressed mouse moves before the press is a drag, and how long a
// copy let go off the lid takes to fly back.
const SLOP = 4;
const BACK = 150;
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The lid's inside box, where the stickers' fractions are measured: its
 *  box less its border, in the same fractional pixels as the pointer at
 *  any zoom. */
function insideOf(el) {
  const r = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  const [t, rt, b, l] = [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth].map(parseFloat);
  return { left: r.left + l, top: r.top + t, width: r.width - l - rt, height: r.height - t - b };
}

/** Whether (x, y) is on the lid `el`: inside the window, and inside the
 *  lid's rounded shape, border included. */
function over(el, x, y) {
  if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
  const r = el.getBoundingClientRect();
  return onLid(x, y, { left: r.left, top: r.top, width: r.width, height: r.height }, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0);
}

export default function StickerBoard({ api, onTotal }) {
  // "loading", "ready", "offline", or "closed" once this visitor is done
  // for today.
  const [status, setStatus] = useState("loading");
  const [stickers, setStickers] = useState([]);
  const [total, setTotal] = useState(null);
  const [line, setLine] = useState(FIRST_LINE);
  const [selected, setSelected] = useState(null);
  const [focus, setFocus] = useState(0);
  const [busy, setBusy] = useState(false);
  // The copy being carried: { kind, x, y }, where it started.
  const [carry, setCarry] = useState(null);
  const lid = useRef(null);
  const radios = useRef([]);
  const copy = useRef(null);
  const press = useRef(null);
  const swallow = useRef(false);
  const swallowing = useRef(0);
  // Whether the board is still on the page, for an answer that comes after.
  const alive = useRef(true);
  const flight = useRef(0);

  const usable = status === "ready" && !busy;
  const dim = status === "offline" || status === "closed";

  useEffect(() => {
    let live = true;
    const offline = () => {
      if (!live) return;
      setStatus("offline");
      setLine(OFFLINE_LINE);
    };
    fetch(`${api}/stickers`)
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        const board = body && readBoard(body);
        if (!board) return offline();
        if (!live) return;
        setStickers(board.stickers);
        setTotal(board.total);
        setStatus("ready");
      })
      .catch(offline);
    return () => {
      live = false;
    };
  }, [api]);

  useEffect(() => onTotal(total), [total, onTotal]);
  // The copy is drawn a moment after it is taken hold of; by then the
  // pointer may have moved on.
  useLayoutEffect(() => {
    const at = press.current?.at;
    if (carry && at && copy.current) copy.current.style.translate = `${at.x}px ${at.y}px`;
  }, [carry]);
  // Leaving the page mid-carry, undo what the carry set up, and let no
  // answer or timer that comes after touch the board.
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(flight.current);
      clearTimeout(swallowing.current);
      if (press.current?.carrying) document.documentElement.classList.remove("is-holding");
      press.current = null;
    };
  }, []);

  /** Puts `kind` on the lid at `at` ({ x, y }) and tells the backend. */
  const place = (kind, at) => {
    if (!usable) return;
    const key = `new-${Date.now()}`;
    const sticker = { id: key, key, kind, x: at.x, y: at.y, r: tiltOf(), fresh: true };
    setStickers((s) => [...s, sticker]);
    setSelected(null);
    setBusy(true);
    fetch(`${api}/stickers`, { method: "POST", body: JSON.stringify({ kind, x: sticker.x, y: sticker.y, r: sticker.r }) })
      .then(async (res) => ({ status: res.status, body: await res.json().catch(() => null) }))
      .catch(() => ({ status: 0, body: null }))
      .then(({ status, body }) => {
        if (!alive.current) return;
        const out = afterPost(status, body);
        // It takes the backend's id, so an older record with that id
        // leaves; past sixty, the oldest leaves.
        if (out.keep) {
          setTotal((t) => t + 1);
          setStickers((s) => latest(unique(s.map((t) => (t === sticker ? { ...t, id: out.sticker.id } : t)))));
        } else setStickers((s) => s.filter((t) => t !== sticker));
        if (out.closed) setStatus("closed");
        setLine(out.line);
        setBusy(false);
      });
  };

  // A mouse or a pen pressed on the sheet; a touch is left to scroll, and
  // to tap.
  const down = (e, kind) => {
    if (!usable || e.button !== 0 || e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    const home = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    press.current = { kind, id: e.pointerId, el: e.currentTarget, x0: e.clientX, y0: e.clientY, home, at: home, carrying: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const move = (e) => {
    const p = press.current;
    if (!p || e.pointerId !== p.id) return;
    // The copy's centre keeps where it was taken hold of.
    p.at = { x: p.home.x + e.clientX - p.x0, y: p.home.y + e.clientY - p.y0 };
    if (!p.carrying) {
      if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < SLOP) return;
      p.carrying = true;
      clearTimeout(flight.current);
      document.documentElement.classList.add("is-holding");
      setCarry({ kind: p.kind, ...p.at });
      return;
    }
    if (copy.current) copy.current.style.translate = `${p.at.x}px ${p.at.y}px`;
  };

  // Let go, or taken away by the browser: on the lid it is put on, anywhere
  // else it goes back.
  const up = (e) => {
    const p = press.current;
    if (!p || e.pointerId !== p.id) return;
    press.current = null;
    if (!p.carrying) return;
    if (e.type === "pointerup") p.at = { x: p.home.x + e.clientX - p.x0, y: p.home.y + e.clientY - p.y0 };
    document.documentElement.classList.remove("is-holding");
    // The click that follows a drag is not a selection.
    swallow.current = true;
    clearTimeout(swallowing.current);
    swallowing.current = setTimeout(() => (swallow.current = false));
    // Where the copy's centre is let go, which is where it would land.
    if (e.type === "pointerup" && over(lid.current, p.at.x, p.at.y)) {
      setCarry(null);
      place(p.kind, lidPoint(p.at.x, p.at.y, insideOf(lid.current)));
      return;
    }
    const el = copy.current;
    if (!el || reduced()) return setCarry(null);
    const r = p.el.getBoundingClientRect();
    const sticker = el.firstElementChild;
    el.style.transition = `translate ${BACK}ms ease-out`;
    el.style.translate = `${r.left + r.width / 2}px ${r.top + r.height / 2}px`;
    sticker.style.transition = `scale ${BACK}ms ease-out, rotate ${BACK}ms ease-out`;
    sticker.style.scale = "1";
    sticker.style.rotate = "0deg";
    flight.current = setTimeout(() => setCarry(null), BACK);
  };

  const pick = (kind, i) => {
    if (swallow.current || !usable) return;
    setSelected(kind);
    setFocus(i);
  };

  const keys = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const next = step ? (focus + step + KINDS.length) % KINDS.length : e.key === "Home" ? 0 : e.key === "End" ? KINDS.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    setFocus(next);
    radios.current[next]?.focus();
  };

  const tapLid = (e) => {
    if (selected && usable && over(lid.current, e.clientX, e.clientY)) place(selected, lidPoint(e.clientX, e.clientY, insideOf(lid.current)));
  };

  const putOn = () => {
    place(selected, randomSpot());
    radios.current[focus]?.focus();
  };

  // Until the board is known, or when it cannot be, the lid is only a lid.
  // While one is in flight with sixty on, the oldest is already off.
  const shown = latest(stickers);
  const n = shown.length;
  const known = status === "ready" || status === "closed";
  return (
    <>
      <Lid
        ref={lid}
        label={!known ? "A laptop lid" : n ? `A laptop lid with ${n} ${n === 1 ? "sticker" : "stickers"} left by visitors` : "No stickers yet"}
        busy={status === "loading"}
        onClick={tapLid}
        className={selected && usable ? "cursor-pointer" : ""}
      >
        {shown.map((s) => {
          const at = drawnAt(s);
          return (
            <span
              key={s.key ?? s.id}
              className={`absolute w-[13%] sm:w-[11%] ${s.fresh ? "lid-slap" : ""}`}
              style={{ left: `${at.x * 100}%`, top: `${at.y * 100}%`, translate: "-50% -50%", rotate: `${s.r}deg` }}
              data-lid-sticker={s.kind}
            >
              <LidSticker kind={s.kind} />
            </span>
          );
        })}
      </Lid>

      <Tray role="radiogroup" aria-label="Stickers" aria-disabled={!usable || undefined} className={`select-none ${dim ? "opacity-40" : ""}`}>
        {KINDS.map((kind, i) => (
          <button
            key={kind}
            ref={(el) => (radios.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={selected === kind}
            aria-label={NAMES[kind]}
            tabIndex={i === focus ? 0 : -1}
            disabled={dim}
            onPointerDown={(e) => down(e, kind)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onClick={() => pick(kind, i)}
            onKeyDown={keys}
            className={`flex size-11 items-center justify-center rounded-lg [-webkit-touch-callout:none] ${usable ? "cursor-grab" : "cursor-default"} ${selected === kind ? "ring-2 ring-volt ring-offset-2 ring-offset-ink" : ""}`}
          >
            <LidSticker kind={kind} className="pointer-events-none w-11" />
          </button>
        ))}
      </Tray>

      <Foot line={line} live shown={!!selected} disabled={!selected || !usable} onPut={putOn} />

      {/* The copy in hand: the outer span is where the pointer has it, the
          inner one the sticker, centred on that point, larger and tilted. */}
      {carry &&
        createPortal(
          <span ref={copy} className="pointer-events-none fixed left-0 top-0 z-[80]" style={{ translate: `${carry.x}px ${carry.y}px` }} aria-hidden="true">
            <span className="absolute left-0 top-0 w-11" style={{ translate: "-50% -50%", scale: "1.15", rotate: "6deg" }} data-carried={carry.kind}>
              <LidSticker kind={carry.kind} />
            </span>
          </span>,
          document.body,
        )}
    </>
  );
}
