// src/front/ProductPreview.jsx: the homepage's products, seen running.
//
// Rest the pointer on one of the rows under "Things I've built", or reach its
// link with the keyboard, and a small pane in the right margin beside the
// list shows that product: its loop where it has one (Clawtrate, Eternal
// Monitor), its lead still where it has none. Moving from row to row keeps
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
// nothing on the page shifts. preview-place.js has the numbers.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMediaQuery, usePrefersReducedMotion } from "../hooks";
import { sourcesOf } from "./clip-state";
import { coverVariant, GAP, paneSize, paneTop } from "./preview-place";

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

function Pane({ list, projects }) {
  const reduced = usePrefersReducedMotion();
  const large = useMediaQuery("(min-width: 1440px)");
  const { width, height } = paneSize(large ? 1440 : 1280);
  const pane = useRef(null);
  // The row under the pointer, and the row whose link has keyboard focus.
  const [pointed, setPointed] = useState(null);
  const [focused, setFocused] = useState(null);
  const target = pointed ?? focused;
  const [open, setOpen] = useState(false);
  // The row the pane shows; it stays while the pane leaves.
  const [shown, setShown] = useState(null);
  // Every product pointed at or focused so far, whose picture may load.
  const [seen, setSeen] = useState([]);
  const [live, setLive] = useState(null);
  const [place, setPlace] = useState({ y: 0, glide: false });
  if (target && !seen.includes(target)) setSeen([...seen, target]);

  useEffect(() => {
    const ul = list.current;
    if (!ul) return undefined;
    const slugOf = (el) => el?.closest?.("[data-preview]")?.dataset.preview ?? null;
    const over = (e) => {
      if (e.pointerType === "touch") return;
      const slug = slugOf(e.target);
      if (slug) setPointed(slug);
    };
    const leave = () => setPointed(null);
    const focusIn = (e) => {
      const slug = slugOf(e.target);
      setFocused(slug && e.target.matches(":focus-visible") ? slug : null);
    };
    const focusOut = (e) => {
      if (!ul.contains(e.relatedTarget)) setFocused(null);
    };
    ul.addEventListener("pointerover", over);
    ul.addEventListener("pointerleave", leave);
    ul.addEventListener("focusin", focusIn);
    ul.addEventListener("focusout", focusOut);
    return () => {
      ul.removeEventListener("pointerover", over);
      ul.removeEventListener("pointerleave", leave);
      ul.removeEventListener("focusin", focusIn);
      ul.removeEventListener("focusout", focusOut);
    };
  }, [list]);

  // Open on a keyboard focus at once and on a pointer after it rests; once
  // open, follow the row. Leave a moment after the list is left.
  useEffect(() => {
    if (!target) {
      const t = setTimeout(() => setOpen(false), LEAVE_MS);
      return () => clearTimeout(t);
    }
    if (open || (focused && !pointed)) {
      setShown(target);
      setOpen(true);
      return undefined;
    }
    const t = setTimeout(() => {
      setShown(target);
      setOpen(true);
    }, REST_MS);
    return () => clearTimeout(t);
  }, [target, open, focused, pointed]);

  useEffect(() => {
    setLive(null);
    if (!target) return undefined;
    const t = setTimeout(() => setLive(target), LOOP_MS);
    return () => clearTimeout(t);
  }, [target]);

  // Centred on the row it shows, within the window. It glides from row to
  // row while open, and jumps into place when it opens.
  const wasOpen = useRef(false);
  const glideFrom = useRef(null);
  useLayoutEffect(() => {
    if (!open || !shown) {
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

  const px = 2 * width;
  return (
    <div
      ref={pane}
      aria-hidden="true"
      data-preview-pane=""
      className="pointer-events-none absolute top-0 z-[58]"
      style={{
        left: `calc(100% + ${GAP}px)`,
        width,
        height,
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
  const fits = useMediaQuery("(hover: hover) and (pointer: fine) and (min-width: 1280px)");
  const [saveData] = useState(() => typeof navigator !== "undefined" && navigator.connection?.saveData === true);
  if (!fits || saveData) return null;
  return <Pane list={list} projects={projects} />;
}
