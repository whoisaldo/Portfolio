// src/front/Pickup.jsx: the homepage's stickers and photos, picked up and
// put down.
//
// Every scattered item is a Movable. With a mouse or a trackpad it is pressed
// and dragged; on a touchscreen it is held for a quarter of a second first,
// so a swipe that starts on one still scrolls the page. Picked up, it grows a
// touch, its shadow deepens and it leans toward where it is going; let go, it
// settles and stays, or a flick carries it a short way. It never leaves the
// page.
//
// Where each one was put is kept for the rest of the visit (sessionStorage,
// so a reload keeps it and a new visit starts tidy) and forgotten when the
// window crosses a layout change, where the items change place anyway. What
// is restored, and what is kept as the window changes size, is fitted to the
// page first: an item the layout does not show is forgotten, and the rest
// are brought inside the page's edges. Once anything has moved, a small "Put
// them back" button puts everything back; a double click sends one item
// home.
//
// One item is in hand at a time on the whole page, and a gesture ends in one
// place, whatever ends it: let go, cancelled by the browser, the pointer
// taken away, the window losing focus or being hidden, a layout change or
// the item leaving the page. A drag that is cut short is put down where it
// is, or, across a layout change or on the way out, put back as it was.
//
// The Claude and OpenAI stickers left on top of each other get a caption for
// a moment, once each time they meet; one of them sent home has left the
// other, so the next meeting gets it again. Whether they have met is settled
// the moment one of them is put down, from where each will rest, so nothing
// that happens straight after can lose it.
//
// While anything is in hand, a click with a pointer on a photo does nothing:
// the viewer does not open under a held item, and a moved photo is not sent
// home.
//
// During a drag only `translate`, `rotate` and `scale` change, once a frame
// at most, written straight to the element. The offset is `translate` and not
// `transform`, because translate is applied last: the lean and the lift turn
// and grow the item about its own centre wherever it has been put. Nothing in
// the page's layout moves. The items are not focusable and the stickers stay
// hidden from screen readers; the photos are the buttons they always were.
//
// The arithmetic is src/front/drag.js.
import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { clampOffset, gestureLock, layoutOf, leanOf, overlapShare, readMoved, readTranslate, refit, throwOf, velocityOf, writeMoved } from "./drag";

const KEY = "front:moved";
// A touch must be held this long, and stay within TOUCH_SLOP px, to pick an
// item up; a mouse must move SLOP px before a press becomes a drag.
const HOLD = 250;
const TOUCH_SLOP = 10;
const SLOP = 4;
// How much larger an item is while held.
const LIFT = 1.06;
// How long a moved photo waits for a second click before opening.
const DOUBLE = 260;

// At rest, the drift's easing (and the soft way home); while held, the
// offset follows the pointer exactly; let go, it settles in 200ms and a
// throw eases to a stop.
const REST = "translate 700ms cubic-bezier(0.22, 1, 0.36, 1), rotate 200ms ease-out, scale 200ms ease-out";
const HELD = "translate 0s, rotate 140ms ease-out, scale 160ms ease-out";
const DROP = "translate 380ms cubic-bezier(0.16, 1, 0.3, 1), rotate 200ms ease-out, scale 200ms ease-out";
const SETTLED = 400;
// The pair that gets a caption, how much of the smaller one must be covered,
// and for how long the caption shows.
const PAIR = ["claude", "openai"];
const COVERED = 1 / 3;
const CAPTION = 2500;

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function load(layout) {
  try {
    return readMoved(window.sessionStorage.getItem(KEY), layout);
  } catch {
    return {};
  }
}

function save(items, layout) {
  try {
    if (Object.keys(items).length) window.sessionStorage.setItem(KEY, writeMoved(items, layout));
    else window.sessionStorage.removeItem(KEY);
  } catch {
    // No storage: the items stay put until the page is left.
  }
}

const Board = createContext(null);

/** Holds where every item has been put, and the button that puts them back. */
export function PickupBoard({ children }) {
  const [layout, setLayout] = useState(() => layoutOf(window.innerWidth));
  // { id: [x, y] }, in the order they were last moved, so the last is on top.
  const [moved, setMoved] = useState(() => load(layoutOf(window.innerWidth)));
  const movedNow = useRef(moved);
  movedNow.current = moved;
  // Each item's way of fitting its offset to the page, and of saying where
  // it will rest; see Movable.
  const fits = useRef(new Map());
  const rests = useRef(new Map());
  const [gestures] = useState(gestureLock);

  useEffect(() => save(moved, layout), [moved, layout]);

  // The caption beside the Claude and OpenAI stickers, where they are on the
  // page, once each time they are put together.
  const [caption, setCaption] = useState(null);
  const together = useRef(false);
  const captionEl = useRef(null);
  const parted = useCallback(() => {
    together.current = false;
    setCaption(null);
  }, []);
  const paired = (id) => PAIR.some((name) => id === `sticker:${name}`);

  const place = useCallback((id, x, y, raise = true) => {
    setMoved((m) => {
      if (!raise && m[id]) return { ...m, [id]: [x, y] };
      const next = { ...m };
      delete next[id];
      next[id] = [x, y];
      return next;
    });
  }, []);
  const home = useCallback(
    (id) => {
      if (paired(id)) parted();
      setMoved((m) => {
        if (!m[id]) return m;
        const next = { ...m };
        delete next[id];
        return next;
      });
    },
    [parted],
  );

  // Every moved item fitted to the page as it is: dropped if the layout
  // does not show it, brought inside the edges if it is outside them.
  const fitAll = useCallback(() => {
    const next = refit(movedNow.current, (id, at) => fits.current.get(id)?.(at) ?? null);
    if (next !== movedNow.current) setMoved(next);
  }, []);
  // What was restored, before it is first seen.
  useLayoutEffect(fitAll, [fitAll]);

  // Across a layout change everything goes back, and an item in hand is put
  // back first; within one, the moved items are fitted to the new size.
  const layoutNow = useRef(layout);
  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const next = layoutOf(window.innerWidth);
      if (next !== layoutNow.current) {
        gestures.abort();
        layoutNow.current = next;
        setLayout(next);
        setMoved({});
        parted();
        return;
      }
      fitAll();
    };
    const resized = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    window.addEventListener("resize", resized);
    return () => {
      window.removeEventListener("resize", resized);
      cancelAnimationFrame(frame);
    };
  }, [gestures, fitAll, parted]);

  // One of the pair put down at offset `to` ({ x, y }): have they met? Asked
  // at the drop itself and answered from where each will rest (see a
  // Movable's `rests` entry), not from where it is drawn on the way there:
  // the one just dropped at `to`, the other where it was put, or at home if
  // it has been sent there, even while it is still on its way. So the
  // answer never waits on a timer that the next gesture could call off, and
  // `together` always says how the last drop left them.
  const dropped = useCallback((id, to) => {
    if (!paired(id)) return;
    const [ra, rb] = PAIR.map((name) => {
      const key = `sticker:${name}`;
      return rests.current.get(key)?.(key === id ? [to.x, to.y] : undefined) ?? null;
    });
    if (!ra || !rb) return;
    const met = overlapShare(ra, rb) > COVERED;
    if (!met) {
      together.current = false;
      return;
    }
    if (together.current) return;
    together.current = true;
    setCaption({
      key: Date.now(),
      left: Math.max(ra.right, rb.right) + 12,
      before: Math.min(ra.left, rb.left) - 12,
      top: (Math.min(ra.top, rb.top) + Math.max(ra.bottom, rb.bottom)) / 2,
    });
  }, []);
  useEffect(() => {
    if (!caption) return;
    const t = setTimeout(() => setCaption(null), CAPTION);
    return () => clearTimeout(t);
  }, [caption]);

  // The one drop still settling and the one moved photo's open still
  // waiting for a second click, whichever item they belong to. A gesture
  // the board lets begin calls both off (`calm`), so neither fires while
  // something is in hand: the settling item is left at rest with its resting
  // easing back, and the photo is not opened. An open asked for while
  // something is already in hand, which no new gesture will call off, looks
  // at the board again when its wait is over.
  const later = useMemo(() => {
    let settling = null;
    let opening = null;
    const rest = () => {
      const s = settling;
      settling = null;
      clearTimeout(s?.timer);
      s?.rest();
    };
    return {
      // After `delay` ms, or sooner if called off, `restore()`.
      settle(id, delay, restore) {
        rest();
        settling = {
          id,
          rest: restore,
          timer: setTimeout(() => {
            settling = null;
            restore();
          }, delay),
        };
      },
      // `run()` once the wait for a second click is over, unless something
      // is in hand by then.
      open(id, run) {
        clearTimeout(opening?.timer);
        opening = {
          id,
          timer: setTimeout(() => {
            opening = null;
            if (!gestures.busy) run();
          }, DOUBLE),
        };
      },
      calm() {
        rest();
        clearTimeout(opening?.timer);
        opening = null;
      },
      // An item that leaves the page takes its own with it.
      forget(id) {
        if (settling?.id === id) {
          clearTimeout(settling.timer);
          settling = null;
        }
        if (opening?.id === id) {
          clearTimeout(opening.timer);
          opening = null;
        }
      },
    };
  }, [gestures]);
  useEffect(() => () => later.calm(), [later]);

  // Beside the pair on the right, or on the left where the right has no room.
  useLayoutEffect(() => {
    const el = captionEl.current;
    if (!el || !caption) return;
    const w = el.offsetWidth;
    const room = document.documentElement.clientWidth - 8;
    el.style.left = `${caption.left + w <= room ? caption.left : Math.max(8, caption.before - w)}px`;
  }, [caption]);

  const ids = Object.keys(moved);
  const board = useMemo(() => ({ moved, ids, place, home, dropped, later, gestures, fits: fits.current, rests: rests.current }), [moved]); // eslint-disable-line react-hooks/exhaustive-deps

  const tidy = (e) => {
    setMoved({});
    parted();
    // The button goes once it has done its work; the page keeps the focus
    // rather than dropping it on the body.
    if (e.currentTarget.contains(document.activeElement)) document.querySelector("main")?.focus({ preventScroll: true });
  };

  return (
    <Board.Provider value={board}>
      {ids.length > 0 && (
        // The button is the focus ring's box and the span inside it the cut
        // dark plate, so the ring goes round the plate, as on the site's
        // other controls, and the label keeps its own colours on it: a
        // chamfered control's own focus fill would cover its label.
        <button
          type="button"
          onClick={tidy}
          className="put-back group fixed left-1/2 z-[70] inline-flex -translate-x-1/2 sm:left-5 sm:translate-x-0"
        >
          <span className="chamfer chamfer-sm inline-flex min-h-11 items-center gap-2 bg-ink-raised px-4 text-sm font-medium text-muted transition-colors duration-150 group-hover:text-volt">
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Put them back
          </span>
        </button>
      )}
      {children}
      {caption && (
        <p
          key={caption.key}
          ref={captionEl}
          aria-hidden="true"
          className="pair-caption pointer-events-none absolute z-[65] -translate-y-1/2 whitespace-nowrap text-sm text-dim"
          style={{ top: caption.top, left: caption.left }}
        >
          I make them review each other.
        </p>
      )}
    </Board.Provider>
  );
}

/**
 * Something on the page that can be picked up. `kind` is "photo" or
 * "sticker"; `depth` is how far it drifts toward the cursor at rest (see
 * FrontHome's Float); `onOpen` opens a photo full size.
 */
export function Movable({ id, kind, depth = 0, onOpen, className = "", style, children }) {
  const board = useContext(Board);
  const el = useRef(null);
  const drag = useRef(null);
  const swallow = useRef(false);
  const at = board.moved[id];
  const z = at ? 20 + board.ids.indexOf(id) : null;

  const drift = depth ? `calc(var(--px, 0) * ${depth}px) calc(var(--py, 0) * ${depth}px)` : undefined;
  const translate = at ? `${at[0]}px ${at[1]}px` : drift;
  // What it looks like at rest, for a gesture cut short to put back.
  const rest = useRef({ translate, z });
  rest.current = { translate, z };

  useLayoutEffect(() => {
    el.current.style.transition = reduced() ? "none" : REST;
  }, []);
  // The last one moved is on top; the one in hand above them all.
  useLayoutEffect(() => {
    if (!drag.current?.live) el.current.style.zIndex = z === null ? "" : String(z);
  });

  const latest = useRef(at);
  latest.current = at;
  // Its offset `at` fitted to the page as it is now (see the board's
  // fitAll), or null when the layout does not show it. Measured where it is
  // drawn, less the offset it is drawn at (mid-transition, that is not yet
  // `at`), plus `at`.
  useLayoutEffect(() => {
    const fit = (want) => {
      const node = el.current;
      if (drag.current?.live) return want;
      if (!node?.getClientRects().length) return null;
      const r = node.getBoundingClientRect();
      const now = readTranslate(getComputedStyle(node).translate);
      const dx = want[0] - now.x + window.scrollX;
      const dy = want[1] - now.y + window.scrollY;
      const rect = { left: r.left + dx, right: r.right + dx, top: r.top + dy, bottom: r.bottom + dy };
      const page = { width: document.documentElement.clientWidth, height: document.documentElement.scrollHeight };
      const c = clampOffset({ x: want[0], y: want[1] }, { x: want[0], y: want[1] }, rect, page, pad(r));
      return [c.x, c.y];
    };
    board.fits.set(id, fit);
    return () => board.fits.delete(id);
  }, [board.fits, id]);

  // Its box on the page where it will rest, or null when the layout does
  // not show it: at `put` ([x, y]) for a drop just made, else at the offset
  // it has been put, else at home, where its only offset is the drift
  // toward the cursor. Home is worked out, not read from how it is drawn,
  // so one still easing its way back is already counted there.
  useLayoutEffect(() => {
    const rest = (put) => {
      const node = el.current;
      if (!node?.getClientRects().length) return null;
      const at = put ?? latest.current;
      if (at) return boxAt(node, { x: at[0], y: at[1] });
      const vars = getComputedStyle(node);
      const lean = (name) => (parseFloat(vars.getPropertyValue(name)) || 0) * depth;
      return boxAt(node, { x: lean("--px"), y: lean("--py") });
    };
    board.rests.set(id, rest);
    return () => board.rests.delete(id);
  }, [board.rests, id, depth]);

  // A held item stops the page from scrolling under the finger. It has to
  // be a listener of its own: React's touch listeners are passive.
  useEffect(() => {
    const node = el.current;
    const hold = (e) => {
      if (drag.current?.live) e.preventDefault();
    };
    node.addEventListener("touchmove", hold, { passive: false });
    return () => node.removeEventListener("touchmove", hold);
  }, []);

  const { later } = board;
  useEffect(
    () => () => {
      later.forget(id);
      drag.current?.end("abort");
    },
    [later, id],
  );

  const down = (e) => {
    if (e.button !== 0 || drag.current) return;
    // One gesture at a time on the whole page: a second finger, or a press
    // while another item is in hand, picks nothing up.
    const token = board.gestures.begin((why) => end(why));
    if (!token) return;
    // A moved photo's open, still waiting for a second click, is called off
    // by a new gesture, on this item or any other, and so is the last
    // drop's settling, whose slow easing would drag behind the pointer.
    board.later.calm();
    const touch = e.pointerType === "touch";
    // A mouse press neither selects text nor starts the browser's own image
    // drag. The click it ends in still happens.
    if (!touch) e.preventDefault();
    const node = el.current;
    const d = {
      id: e.pointerId,
      touch,
      live: false,
      ended: false,
      sx: e.clientX,
      sy: e.clientY,
      cx: e.clientX,
      cy: e.clientY,
      scrollX: window.scrollX,
      scrollY: window.scrollY,
      samples: [],
      frame: 0,
      timer: 0,
      end,
    };
    drag.current = d;

    const lift = () => {
      if (d.ended) return;
      d.live = true;
      const now = latest.current;
      d.origin = now ? { x: now[0], y: now[1] } : readTranslate(getComputedStyle(node).translate);
      d.x = d.origin.x;
      d.y = d.origin.y;
      d.pad = pad(node.getBoundingClientRect());
      measure();
      d.samples = [{ t: performance.now(), x: d.cx + d.scrollX, y: d.cy + d.scrollY }];
      try {
        node.setPointerCapture(d.id);
      } catch {
        // The pointer is already gone: nothing will end the gesture, so end it here.
        return end("put");
      }
      node.addEventListener("lostpointercapture", lost);
      node.style.transition = reduced() ? "none" : HELD;
      node.style.translate = `${d.x}px ${d.y}px`;
      node.style.scale = String(LIFT);
      node.style.zIndex = "60";
      node.dataset.lifted = "";
      document.documentElement.classList.add("is-holding");
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", resized);
      schedule();
    };

    // Where it may go: its box at its offset before the lift, and the page.
    // Taken again when the window changes size, since the page and the
    // item's own place on it change with it; the board's refit leaves an
    // item in hand alone.
    function measure() {
      d.rect = boxAt(node, d.origin);
      d.page = { width: document.documentElement.clientWidth, height: document.documentElement.scrollHeight };
    }
    function resized() {
      measure();
      schedule();
    }

    const apply = () => {
      d.frame = 0;
      const want = {
        x: d.origin.x + (d.cx - d.sx) + (window.scrollX - d.scrollX),
        y: d.origin.y + (d.cy - d.sy) + (window.scrollY - d.scrollY),
      };
      const c = clampOffset(want, d.origin, d.rect, d.page, d.pad);
      d.x = c.x;
      d.y = c.y;
      node.style.translate = `${c.x}px ${c.y}px`;
      // The lean eases back upright once the pointer stops.
      const t = performance.now();
      const v = velocityOf([...d.samples, { t, x: d.cx + window.scrollX, y: d.cy + window.scrollY }]);
      const lean = leanOf(v.x, reduced());
      node.style.rotate = `${lean.toFixed(2)}deg`;
      if (Math.abs(lean) > 0.05) d.frame = requestAnimationFrame(apply);
    };
    function schedule() {
      if (d.live && !d.frame) d.frame = requestAnimationFrame(apply);
    }

    const move = (ev) => {
      if (ev.pointerId !== d.id) return;
      d.cx = ev.clientX;
      d.cy = ev.clientY;
      if (!d.live) {
        const far = Math.hypot(d.cx - d.sx, d.cy - d.sy);
        if (d.touch && far > TOUCH_SLOP) end("abort");
        else if (!d.touch && far > SLOP) lift();
        return;
      }
      const t = performance.now();
      d.samples.push({ t, x: d.cx + window.scrollX, y: d.cy + window.scrollY });
      if (d.samples.length > 12) d.samples.shift();
      schedule();
    };

    const up = (ev) => ev.pointerId === d.id && end("drop");
    const cancel = (ev) => ev.pointerId === d.id && end("put");
    function lost(ev) {
      if (ev.pointerId === d.id) end("put");
    }
    const blur = () => end("put");
    const hidden = () => document.visibilityState === "hidden" && end("put");

    /**
     * The one way a gesture ends. "drop": let go, and a flick carries it on;
     * "put": cut short, so it is put down where it is; "abort": put back as
     * it was, for a layout change or the item leaving the page. Each frees
     * the pointer and the board, clears every listener and timer, and sets
     * the item down from its lift.
     */
    function end(how) {
      if (d.ended) return;
      d.ended = true;
      clearTimeout(d.timer);
      cancelAnimationFrame(d.frame);
      d.frame = 0;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", resized);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", hidden);
      node.removeEventListener("lostpointercapture", lost);
      try {
        if (node.hasPointerCapture(d.id)) node.releasePointerCapture(d.id);
      } catch {
        // Already released.
      }
      document.documentElement.classList.remove("is-holding");
      board.gestures.release(token);
      if (drag.current === d) drag.current = null;
      if (!d.live) return;
      d.live = false;
      delete node.dataset.lifted;
      node.style.rotate = "0deg";
      node.style.scale = "1";
      if (how === "abort") {
        node.style.transition = reduced() ? "none" : REST;
        node.style.translate = rest.current.translate ?? "";
        node.style.zIndex = rest.current.z === null ? "" : String(rest.current.z);
        return;
      }
      // A drag never ends in a click: not on a photo, not anywhere.
      swallow.current = true;
      setTimeout(() => (swallow.current = false), 0);
      const still = reduced();
      // Held still before letting go is a put-down: the moment of release
      // counts as a sample, so a pause leaves no speed to throw with.
      const release = { t: performance.now(), x: d.cx + window.scrollX, y: d.cy + window.scrollY };
      const flung = how === "drop" ? throwOf(velocityOf([...d.samples, release]), still) : { x: 0, y: 0 };
      // Fitted to the page as it is now, which a resize in hand can have
      // narrowed since the last frame.
      measure();
      const to = clampOffset({ x: d.x + flung.x, y: d.y + flung.y }, d.origin, d.rect, d.page, d.pad);
      node.style.transition = still ? "none" : DROP;
      node.style.translate = `${to.x}px ${to.y}px`;
      board.place(id, to.x, to.y);
      board.dropped(id, to);
      board.later.settle(id, still ? 0 : SETTLED, () => {
        if (el.current) el.current.style.transition = reduced() ? "none" : REST;
      });
    }

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", hidden);
    if (touch) d.timer = setTimeout(lift, HOLD);
  };

  const click = (e) => {
    if (swallow.current) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    // A pointer's click on a photo while something is in hand (another
    // pointer holds it: a finger on a sticker, the mouse on a photo) does
    // nothing. A key's click (detail 0) is not a pointer's.
    if (kind === "photo" && e.detail !== 0 && board.gestures.busy) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    // A key's click and a photo that has not moved open at once. A moved
    // photo waits a moment for a second click, which sends it home.
    if (kind !== "photo" || !at || e.detail === 0) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.detail >= 2) {
      board.later.forget(id);
      board.home(id);
    } else {
      board.later.open(id, () => {
        // The viewer hands the focus back, when it closes, to whatever had
        // it when it opened: the photo's own button, not a link a mouse
        // press left it on.
        el.current?.querySelector("button")?.focus({ preventScroll: true });
        onOpen?.();
      });
    }
  };

  const twice = () => {
    if (kind !== "photo" && at) board.home(id);
  };

  return (
    <div
      ref={el}
      data-movable={kind}
      data-moved={at ? "" : undefined}
      className={className}
      style={{ ...style, translate }}
      onPointerDown={down}
      onClickCapture={click}
      onDoubleClick={twice}
      onContextMenu={(e) => drag.current && e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      {children}
    </div>
  );
}

/** The item's box on the page (document coordinates) at rest at offset
 *  `at`: its own size, about its centre as drawn now less the offset it is
 *  drawn at. Neither the lift nor the lean moves the centre, so this holds
 *  while it is in hand. */
function boxAt(node, at) {
  const r = node.getBoundingClientRect();
  const now = readTranslate(getComputedStyle(node).translate);
  const x = (r.left + r.right) / 2 + window.scrollX - now.x + at.x;
  const y = (r.top + r.bottom) / 2 + window.scrollY - now.y + at.y;
  const w = node.offsetWidth / 2;
  const h = node.offsetHeight / 2;
  return { left: x - w, right: x + w, top: y - h, bottom: y + h };
}

/** Room kept free at the page's edges for an item of this size: enough for
 *  the lift and the lean. */
function pad(r) {
  return Math.ceil(Math.max(r.width, r.height) * 0.08) + 2;
}
