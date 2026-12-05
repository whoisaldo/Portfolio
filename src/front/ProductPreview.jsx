// src/front/ProductPreview.jsx: the homepage's products, seen running.
//
// Rest the pointer on one of the rows under "Things I've built", or reach its
// link with the keyboard (whichever was used last wins; a row scrolled under
// a pointer that did not move is not a use), and a small pane in the right
// margin beside the list shows that product: its loop where it has one
// (Clawtrate, Eternal Monitor), its lead still where it has none. Moving from row to row keeps
// the pane open and glides it to the new row. It is only a picture of what
// the row's link leads to, so it has no words, is hidden from assistive
// technology and takes no pointer events; the rows stay plain links.
//
// Only for a mouse or trackpad on a window 1280px or wider, and not for a
// reader who asked to save data. Nothing of it is fetched until a row is
// first pointed at or focused: then that product's poster or still, and its
// loop only once the row has held for 300ms. A reader who asks for less
// motion gets the poster only, and a pane that jumps instead of moving. The
// pane is laid over the margin, out of the flow, and moves by transform, so
// nothing on the page shifts; it keeps 24px from the window's edge, and the
// photos and stickers in that margin fade while it shows. preview-place.js
// has the numbers.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMediaQuery, usePrefersReducedMotion } from "../hooks";
import { sourcesOf } from "./clip-state";
import { coverVariant, followed, GAP, inRightMargin, paneSize, paneTop } from "./preview-place";

// How long the pointer rests on a row before the pane shows, and how long
// after the pointer or the focus leaves the list it goes.
const REST_MS = 120;
const LEAVE_MS = 120;
// How long a row is held before its loop is put on.
const LOOP_MS = 300;

/** A picture's variant that covers `px` pixels, AVIF first. */
function Cover({ image, px, className }) {
  const avif = coverVariant(image.avif, px);
  const webp = coverVariant(image.webp, px);
  return (
    <picture>
      {avif && <source type="image/avif" srcSet={avif[1]} />}
      <img src={webp?.[1] ?? image.src} alt="" decoding="async" className={className} />
    </picture>
  );
}

/** A product's loop over its poster. The files go on the video the first
 *  time it is `live`; from then it plays from the start while live, and
 *  pauses back at the start when not. It shows once it is really playing,
 *  and a loop that fails leaves the poster. */
function Loop({ film, live, px, reduced }) {
  const ref = useRef(null);
  const [attached, setAttached] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  if (live && !attached && !failed) setAttached(true);
  const [sources] = useState(() => sourcesOf(film));

  useEffect(() => {
    const v = ref.current;
    if (!v || !attached || failed) return;
    if (live) {
      v.currentTime = 0;
      // A play cut short by a pause is not a failure; a file it cannot play is.
      v.play()?.catch?.((e) => e?.name === "NotSupportedError" && setFailed(true));
    } else {
      v.pause();
      v.currentTime = 0;
      setPlaying(false);
    }
  }, [live, attached, failed]);

  return (
    <>
      <Cover image={film.poster} px={px} className="absolute inset-0 size-full object-cover" />
      <video
        ref={ref}
        preload={attached ? "auto" : "none"}
        muted
        playsInline
        loop
        onPlaying={(e) => live && !e.currentTarget.paused && setPlaying(true)}
        onError={() => setFailed(true)}
        className={`absolute inset-0 size-full object-cover ${reduced ? "" : "transition-opacity duration-150"} ${playing && !failed ? "opacity-100" : "opacity-0"}`}
      >
        {attached &&
          sources.map((s, i) => (
            <source key={s.type} src={s.src} type={s.type} onError={i === sources.length - 1 ? () => setFailed(true) : undefined} />
          ))}
      </video>
    </>
  );
}

/** What the pane shows for one product. */
function Content({ project, live, px, reduced }) {
  if (project.film) return <Loop film={project.film} live={live && !reduced} px={px} reduced={reduced} />;
  const still = project.shots?.[0]?.image;
  if (!still) return null;
  // Inside 16px of padding on each side, at 2x.
  return (
    <div className="absolute inset-0 flex items-center justify-center p-4">
      <Cover image={still} px={px - 64} className="max-h-full max-w-full object-contain" />
    </div>
  );
}

/**
 * The row under the pointer, the row whose link has keyboard focus, and which
 * of the two acted last, as { pointed, focused, last }, for the list in
 * `list`. Followed for as long as the list is on the page, whether the pane
 * is drawn or not, so a pane drawn again (the window widened, the pointer
 * changed, Save-Data went off) shows what the reader used last before.
 *
 * Only a pointer that moved has acted. One that stays put while the page
 * scrolls a row under it, or while the keyboard moves the focus, has not:
 * the row under it is noted, but the focus still leads. Where the pointer is
 * is followed over the whole window, so one parked outside the list is known
 * to be still when a row comes under it.
 */
function useRowInput(list) {
  const [input, setInput] = useState({ pointed: null, focused: null, last: "pointer" });
  useEffect(() => {
    const ul = list.current;
    if (!ul) return undefined;
    const slugOf = (el) => el?.closest?.("[data-preview]")?.dataset.preview ?? null;
    const set = (change) => setInput((s) => (Object.entries(change).every(([k, v]) => s[k] === v) ? s : { ...s, ...change }));
    // A row may be pointed at or focused already when the list is drawn.
    const active = ul.contains(document.activeElement) && document.activeElement.matches(":focus-visible") ? slugOf(document.activeElement) : null;
    set({ pointed: slugOf(ul.querySelector("[data-preview]:hover")), focused: active, last: active ? "focus" : "pointer" });
    let at = null;
    const move = (e) => {
      if (e.pointerType === "touch") return;
      const moved = !at || at.x !== e.clientX || at.y !== e.clientY;
      at = { x: e.clientX, y: e.clientY };
      const slug = ul.contains(e.target) ? slugOf(e.target) : null;
      if (slug) set(moved ? { pointed: slug, last: "pointer" } : { pointed: slug });
    };
    // A row coming under the pointer, by a move or by a scroll: only noted.
    const over = (e) => {
      if (e.pointerType === "touch") return;
      const slug = slugOf(e.target);
      if (slug) set({ pointed: slug });
    };
    const leave = () => set({ pointed: null });
    const focusIn = (e) => {
      const slug = slugOf(e.target);
      const visible = slug && e.target.matches(":focus-visible");
      set(visible ? { focused: slug, last: "focus" } : { focused: null });
    };
    const focusOut = (e) => {
      if (!ul.contains(e.relatedTarget)) set({ focused: null });
    };
    window.addEventListener("pointermove", move, { passive: true });
    ul.addEventListener("pointerover", over);
    ul.addEventListener("pointerleave", leave);
    ul.addEventListener("focusin", focusIn);
    ul.addEventListener("focusout", focusOut);
    return () => {
      window.removeEventListener("pointermove", move);
      ul.removeEventListener("pointerover", over);
      ul.removeEventListener("pointerleave", leave);
      ul.removeEventListener("focusin", focusIn);
      ul.removeEventListener("focusout", focusOut);
    };
  }, [list]);
  return input;
}

function Pane({ list, projects, input }) {
  const reduced = usePrefersReducedMotion();
  const pane = useRef(null);
  // The pane follows the row of the input that acted last (useRowInput).
  const { pointed, focused, last } = input;
  const target = followed({ last, pointed, focused });
  const [open, setOpen] = useState(false);
  // The row the pane shows; it stays while the pane leaves.
  const [shown, setShown] = useState(null);
  // Every product pointed at or focused so far, whose picture may load.
  const [seen, setSeen] = useState([]);
  const [live, setLive] = useState(null);
  const [place, setPlace] = useState({ y: 0, glide: false });
  const [size, setSize] = useState(null);
  if (target && !seen.includes(target)) setSeen([...seen, target]);

  // Its size, from the margin beside the column, now and on every resize.
  useLayoutEffect(() => {
    const measure = () => {
      const ul = list.current;
      if (ul) setSize(paneSize(document.documentElement.clientWidth - ul.getBoundingClientRect().right));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [list]);

  // Open on a keyboard focus at once and on a pointer after it rests; once
  // open, follow the row. Leave a moment after the list is left.
  const now = last === "focus" && focused === target;
  useEffect(() => {
    if (!target) {
      const t = setTimeout(() => setOpen(false), LEAVE_MS);
      return () => clearTimeout(t);
    }
    if (open || now) {
      setShown(target);
      setOpen(true);
      return undefined;
    }
    const t = setTimeout(() => {
      setShown(target);
      setOpen(true);
    }, REST_MS);
    return () => clearTimeout(t);
  }, [target, open, now]);

  useEffect(() => {
    setLive(null);
    if (!target) return undefined;
    const t = setTimeout(() => setLive(target), LOOP_MS);
    return () => clearTimeout(t);
  }, [target]);

  // While it shows, the photos and stickers in the margin beside the section
  // fade out, and they come back when it goes; with less motion they switch.
  // A fade is an animation of its own on each one, so nothing of theirs is
  // touched and it can be dragged again the moment the pane goes.
  useEffect(() => {
    const section = pane.current?.offsetParent;
    const ul = list.current;
    if (!open || !section || !ul) return undefined;
    const right = ul.getBoundingClientRect().right;
    const box = section.getBoundingClientRect();
    const items = [...document.querySelectorAll("[data-movable]")].filter((el) => inRightMargin(el.getBoundingClientRect(), right, box));
    const duration = reduced ? 0 : 120;
    const fades = items.map((el) => el.animate([{ opacity: 0 }], { duration, easing: "ease-out", fill: "forwards" }));
    return () => {
      for (const fade of fades) {
        if (!duration) {
          fade.cancel();
          continue;
        }
        fade.reverse();
        fade.finished.then(() => fade.cancel(), () => {});
      }
    };
  }, [open, reduced, list]);

  // Centred on the row it shows, within the window. It glides from row to
  // row while open, and jumps into place when it opens.
  const height = size?.height ?? 0;
  const wasOpen = useRef(false);
  const glideFrom = useRef(null);
  useLayoutEffect(() => {
    if (!open || !shown || !height) {
      wasOpen.current = false;
      return undefined;
    }
    const measure = (glide) => {
      const row = list.current?.querySelector(`[data-preview="${shown}"]`);
      const box = pane.current?.offsetParent;
      if (!row || !box) return;
      const r = row.getBoundingClientRect();
      const y = paneTop(r.top, r.height, height, window.innerHeight) - box.getBoundingClientRect().top;
      setPlace({ y, glide });
    };
    measure(wasOpen.current && glideFrom.current !== shown && !reduced);
    wasOpen.current = true;
    glideFrom.current = shown;
    let frame = 0;
    const again = () => {
      if (!frame) frame = requestAnimationFrame(() => ((frame = 0), measure(false)));
    };
    window.addEventListener("scroll", again, { passive: true });
    window.addEventListener("resize", again);
    return () => {
      window.removeEventListener("scroll", again);
      window.removeEventListener("resize", again);
      cancelAnimationFrame(frame);
    };
  }, [open, shown, height, reduced, list]);

  if (!size) return null;
  const px = 2 * size.width;
  return (
    <div
      ref={pane}
      aria-hidden="true"
      data-preview-pane=""
      className="pointer-events-none absolute top-0 z-[58]"
      style={{
        left: `calc(100% + ${GAP}px)`,
        width: size.width,
        height: size.height,
        transform: `translateY(${place.y}px)`,
        transition: place.glide ? "transform 180ms ease-out" : "none",
      }}
    >
      <div
        className="size-full"
        style={{
          filter: "drop-shadow(0 12px 28px rgb(0 0 0 / 0.5))",
          opacity: open ? 1 : 0,
          transform: `scale(${open ? 1 : 0.96})`,
          transition: reduced ? "none" : `opacity ${open ? 140 : 100}ms ease-out, transform ${open ? 140 : 100}ms ease-out`,
        }}
      >
        {/* The site's small cut corner and the cards' hairline: the frame
            is the outer box's 1px of padding, the fill the inner box. */}
        <div className="chamfer chamfer-sm size-full bg-ink-line p-px">
          <div className="chamfer chamfer-sm relative size-full overflow-hidden bg-ink-raised">
            {projects
              .filter((p) => seen.includes(p.slug))
              .map((p) => (
                <div
                  key={p.slug}
                  className={`absolute inset-0 ${reduced ? "" : "transition-opacity duration-[120ms]"} ${p.slug === shown ? "opacity-100" : "opacity-0"}`}
                >
                  <Content project={p} live={open && live === p.slug && shown === p.slug} px={px} reduced={reduced} />
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * The pane, for the list in `list` (a ref to its <ul>), whose rows each name
 * their product's slug in `data-preview`. Drawn only where it may be used:
 * a hovering fine pointer, a window 1280px or wider, and no Save-Data.
 */
export default function ProductPreview({ list, projects }) {
  const input = useRowInput(list);
  const fits = useMediaQuery("(hover: hover) and (pointer: fine) and (min-width: 1280px)");
  const [saveData, setSaveData] = useState(() => typeof navigator !== "undefined" && navigator.connection?.saveData === true);
  // Save-Data can be turned on or off during a visit.
  useEffect(() => {
    const connection = navigator.connection;
    if (!connection?.addEventListener) return undefined;
    const on = () => setSaveData(connection.saveData === true);
    connection.addEventListener("change", on);
    return () => connection.removeEventListener("change", on);
  }, []);
  if (!fits || saveData) return null;
  return <Pane list={list} projects={projects} input={input} />;
}
