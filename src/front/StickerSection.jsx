// src/front/StickerSection.jsx: "Leave a sticker", the homepage's last
// section: a laptop lid anyone can put one of ten stickers on, and it stays
// for everyone. Only when the site has a backend (VITE_SITE_API).
//
// This part is in the page from the start: the label, the lid with its logo,
// the empty tray and the line under it, laid out at the size they will have,
// so nothing below moves when the rest arrives. The rest (the stickers, the
// sheet, placing) is a chunk of its own, src/front/StickerBoard.jsx, loaded
// once the section is within 800px of the window; it asks the backend for
// the board as it mounts.
import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { SectionLabel } from "./parts";
import { FIRST_LINE, OFFLINE_LINE } from "./sticker-board";

// Its own code, or, if that cannot load, the board offline.
const StickerBoard = lazy(() => import("./StickerBoard").catch(() => ({ default: () => <BoardFrame line={OFFLINE_LINE} dim /> })));

// The site's mark, the cut-corner AY tile of public/favicon.svg, debossed:
// the tile at 4.5% white with the letters cut out of it, and the letters at
// 9%.
const TILE = "M0 0H512V392L392 512H0Z";
const AY =
  "M49.79 381.52L141.6 130.48L186.07 130.48L277.88 381.52L228.39 381.52L207.94 325.93L119.72 325.93L99.28 381.52L49.79 381.52M130.84 285.77L197.19 285.77L163.83 190.37L163.12 190.37L130.84 285.77M325.93 381.52L325.93 278.95L236.63 130.48L290.07 130.48L349.96 233.41L350.68 233.41L410.57 130.48L464 130.48L374.7 278.95L374.7 381.52L325.93 381.52";

/** The lid, seen from above, with its logo in the middle and `children`
 *  on it. */
export function Lid({ ref, label, busy = false, onClick, className = "", children }) {
  return (
    <div
      ref={ref}
      role="img"
      aria-label={label}
      aria-busy={busy || undefined}
      onClick={onClick}
      className={`relative mt-5 aspect-[16/10] w-full rounded-[14px] border border-white/[0.06] bg-gradient-to-b from-[#1b1b20] to-[#131317] shadow-[inset_0_1px_0_rgb(255_255_255/0.05)] sm:rounded-[20px] ${className}`}
    >
      <svg viewBox="0 0 512 512" className="absolute left-1/2 top-1/2 w-[13%] -translate-x-1/2 -translate-y-1/2" aria-hidden="true" focusable="false">
        <path d={TILE + AY} fill="rgb(255 255 255 / 0.045)" fillRule="evenodd" />
        <path d={AY} fill="rgb(255 255 255 / 0.09)" fillRule="evenodd" />
      </svg>
      {children}
    </div>
  );
}

/** The sheet's tray: ten 44px places in a row, or two rows of five on a
 *  phone, spread evenly. */
export function Tray({ className = "", children, ...props }) {
  return (
    <div
      {...props}
      className={`mt-4 grid grid-cols-[repeat(5,44px)] justify-between gap-y-3 rounded-xl border border-dashed border-ink-line p-3 sm:grid-cols-[repeat(10,44px)] ${className}`}
    >
      {children}
    </div>
  );
}

/** What is under the tray: the line, and the button that puts a selected
 *  sticker on. Both keep their room in every state, so the section is one
 *  height whatever happens: the line two lines tall on a phone and one
 *  from 640px, wrapped anywhere and cut with an ellipsis past that; the
 *  button on a row of its own under it on a phone, at its right end from
 *  640px, and invisible, so neither focused nor pressed, until `shown`. */
export function Foot({ line, live = false, shown = false, disabled = true, onPut }) {
  return (
    <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:gap-4">
      <p className="line-clamp-2 h-10 min-w-0 text-pretty text-sm text-dim [overflow-wrap:anywhere] sm:line-clamp-1 sm:h-5 sm:flex-1" aria-live={live ? "polite" : undefined}>
        {line}
      </p>
      <button
        type="button"
        onClick={onPut}
        disabled={disabled}
        className={`inline-flex min-h-11 shrink-0 items-center self-start text-sm font-semibold text-volt transition-colors duration-150 hover:text-bone disabled:text-dim sm:self-auto ${shown ? "" : "invisible"}`}
      >
        Put it on the lid
      </button>
    </div>
  );
}

/** The section before its code is in: the lid with only its logo, the
 *  tray's ten places and the line. */
function BoardFrame({ line = FIRST_LINE, dim = false }) {
  return (
    <>
      <Lid label="A laptop lid" />
      <Tray className={dim ? "opacity-40" : ""} aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className="size-11" />
        ))}
      </Tray>
      <Foot line={line} />
    </>
  );
}

const count = new Intl.NumberFormat("en-US");

export default function StickerSection({ api }) {
  const section = useRef(null);
  const [near, setNear] = useState(false);
  const [total, setTotal] = useState(null);

  useEffect(() => {
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        io.disconnect();
      },
      { rootMargin: "800px 0px" },
    );
    io.observe(section.current);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={section} aria-labelledby="stickers" className="relative mt-16 xl:mt-20">
      <SectionLabel id="stickers" action={total > 0 && <span className="text-sm tabular-nums text-dim">{count.format(total)} so far</span>}>
        Leave a sticker
      </SectionLabel>
      {near ? (
        <Suspense fallback={<BoardFrame />}>
          <StickerBoard api={api} onTotal={setTotal} />
        </Suspense>
      ) : (
        <BoardFrame />
      )}
    </section>
  );
}
