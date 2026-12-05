// src/front/Lightbox.jsx: a photo, full size, over the page.
//
// A native <dialog> opened with showModal(), so the browser does the parts
// that are easy to get wrong by hand: focus moves into it and stays there,
// the page behind is inert, and Esc closes it. Left and right step through
// the rest; a click anywhere outside the photo closes it. The arrows sit
// either side of the photo, and under it on a phone, where either side is
// on top of it.
//
// A picture bigger than the screen opens fitted to it. A click or tap on it,
// or the button beside Close, shows it at its real size, one image pixel to
// a CSS pixel, and the reader scrolls around it the ordinary way; the same
// again fits it back. While it is at real size the arrow keys scroll it
// instead of stepping to the next one.
//
// A picture may come with a title and a caption (a project's screen does;
// the homepage's photos do not). They sit in a band of their own under the
// picture, in both views, so what the page says about it, that its numbers
// are demo data say, is read with it and never drawn over it. The dialog
// takes its name from the title and its description from the caption.
//
// On a short screen, a phone held sideways say, the band and the usual
// margins would leave the picture no room, so there a picture with words
// keeps most of the height: the controls share one row along the top, the
// margins shrink, and the band starts just above the bottom edge with its
// title showing, the rest of it a scroll away.
import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, X } from "lucide-react";

const control =
  "flex size-11 items-center justify-center rounded-full bg-ink/80 text-bone transition-colors duration-150 hover:bg-volt hover:text-ink";

export default function Lightbox({ photos, index, onChange, onClose }) {
  const id = useId();
  const dialog = useRef(null);
  const scroller = useRef(null);
  const image = useRef(null);
  const focus = useRef(null); // the point to keep in view, as fractions of the picture
  const [actual, setActual] = useState(false);
  const [bigger, setBigger] = useState(false); // the picture is larger than it is drawn fitted
  const photo = index === null ? null : photos[index];
  const src = photo ? photo.large ?? photo.src : null;
  const words = Boolean(photo?.title || photo?.caption);
  // Classes for a short screen, only where there is a band.
  const low = (classes) => (words ? classes : "");

  // The dialog's open state lives in the DOM, so it is synced to React here.
  useEffect(() => {
    const d = dialog.current;
    if (photo && !d.open) d.showModal();
    if (!photo && d.open) d.close();
  }, [photo]);

  // Each picture opens fitted.
  useEffect(() => {
    setActual(false);
    setBigger(false);
  }, [src]);

  // Whether there is anything more to see at real size, measured when the
  // picture arrives and whenever the window changes size.
  const measure = () => {
    const img = image.current;
    if (!img?.naturalWidth || actual) return;
    const r = img.getBoundingClientRect();
    setBigger(img.naturalWidth > r.width + 1 || img.naturalHeight > r.height + 1);
  };
  useEffect(() => {
    if (!photo) return undefined;
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  });

  // Switched to real size: scroll so the point that was pressed is in the
  // middle of the screen.
  useLayoutEffect(() => {
    const s = scroller.current;
    const img = image.current;
    if (!actual || !s || !img) return;
    const { x, y } = focus.current ?? { x: 0.5, y: 0.5 };
    s.scrollLeft = img.offsetLeft + x * img.offsetWidth - s.clientWidth / 2;
    s.scrollTop = img.offsetTop + y * img.offsetHeight - s.clientHeight / 2;
    // Focus goes to the picture's frame, so the arrow keys scroll it.
    s.focus({ preventScroll: true });
  }, [actual]);

  const toggle = (e) => {
    if (!bigger && !actual) return;
    const img = image.current;
    // A click on the picture keeps that point in view; the button, or a
    // key, keeps the middle.
    if (e && img && e.currentTarget === img && e.detail > 0) {
      const r = img.getBoundingClientRect();
      focus.current = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
    } else {
      focus.current = null;
    }
    setActual((a) => !a);
  };

  const step = (by) => onChange((index + by + photos.length) % photos.length);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onKeyDown={(e) => {
        if (actual) return;
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
      aria-label={photo?.title ? undefined : "Photo"}
      aria-labelledby={photo?.title ? `${id}-title` : undefined}
      aria-describedby={photo?.caption ? `${id}-caption` : undefined}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-black/90"
    >
      {photo && (
        <div className={`flex size-full flex-col ${low("[@media(max-height:30rem)]:overflow-y-auto [@media(max-height:30rem)]:overscroll-contain")}`}>
          <div className={`relative min-h-0 flex-1 ${low("[@media(max-height:30rem)]:min-h-[calc(100dvh-2.5rem)]")}`}>
            <div
              ref={scroller}
              tabIndex={actual ? 0 : -1}
              aria-label={actual ? "The picture at real size; scroll to move around it" : undefined}
              className={`absolute inset-0 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-volt ${actual ? "overflow-auto overscroll-contain" : "overflow-hidden"}`}
              onClick={(e) => e.target === e.currentTarget && onClose()}
            >
              <div
                className={
                  actual
                    ? "flex min-h-full w-max min-w-full items-center justify-center p-4 sm:p-16"
                    : `flex size-full items-center justify-center px-4 pb-24 pt-20 sm:p-16 ${low("sm:pb-6 [@media(max-height:30rem)]:px-4 [@media(max-height:30rem)]:pb-2 [@media(max-height:30rem)]:pt-14")}`
                }
                onClick={(e) => e.target === e.currentTarget && onClose()}
              >
                <img
                  ref={image}
                  key={src}
                  src={src}
                  alt={photo.alt}
                  onLoad={measure}
                  onClick={toggle}
                  className={`chamfer ${actual ? "max-w-none cursor-zoom-out" : `max-h-full max-w-full object-contain ${bigger ? "cursor-zoom-in" : ""}`}`}
                />
              </div>
            </div>
            <div className={`absolute right-4 top-4 flex gap-2 ${low("[@media(max-height:30rem)]:top-2")}`}>
              {(bigger || actual) && (
                <button
                  type="button"
                  onClick={toggle}
                  aria-pressed={actual}
                  aria-label={actual ? "Fit to the screen" : "Show at real size"}
                  title={actual ? "Fit to the screen" : "Show at real size"}
                  className={control}
                >
                  {actual ? <Minimize2 className="size-5" aria-hidden="true" /> : <Maximize2 className="size-5" aria-hidden="true" />}
                </button>
              )}
              <button type="button" onClick={onClose} aria-label="Close" className={control}>
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className={`${control} absolute bottom-6 left-[calc(50%-3.5rem)] sm:bottom-auto sm:left-4 sm:top-1/2 sm:-translate-y-1/2 ${low("[@media(max-height:30rem)]:bottom-auto [@media(max-height:30rem)]:left-4 [@media(max-height:30rem)]:top-2 [@media(max-height:30rem)]:translate-y-0")}`}>
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => step(1)} aria-label="Next photo" className={`${control} absolute bottom-6 right-[calc(50%-3.5rem)] sm:bottom-auto sm:right-4 sm:top-1/2 sm:-translate-y-1/2 ${low("[@media(max-height:30rem)]:bottom-auto [@media(max-height:30rem)]:left-[4.25rem] [@media(max-height:30rem)]:right-auto [@media(max-height:30rem)]:top-2 [@media(max-height:30rem)]:translate-y-0")}`}>
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </div>
          {words && (
            // The page's caption, in its type and colours a step lighter for
            // the dark behind it, at the reading measure under the picture.
            // Its band is opaque, so the page behind the dialog does not show
            // through the words.
            <div className="shrink-0 border-t border-ink-line bg-black px-4 pb-5 pt-4 sm:px-16 sm:pb-7" onClick={(e) => e.target === e.currentTarget && onClose()}>
              <div className="mx-auto max-w-[42rem] text-pretty text-sm">
                {photo.title && (
                  <p id={`${id}-title`} className="font-medium text-bone">
                    {photo.title}
                  </p>
                )}
                {photo.caption && (
                  <p id={`${id}-caption`} className={`${photo.title ? "mt-1" : ""} text-muted`}>
                    {photo.caption}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
