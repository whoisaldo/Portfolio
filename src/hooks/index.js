// src/hooks/index.js - small shared hooks. No dependencies.
import { useState, useEffect, useRef } from "react";
import { holdScroll } from "../lib/scroll";

/** Subscribe to a media query. */
export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() =>
    typeof window === "undefined" ? false : window.matchMedia(query).matches
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return matches;
}

export const usePrefersReducedMotion = () =>
  useMediaQuery("(prefers-reduced-motion: reduce)");

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Trap focus inside `ref`, restore it on unmount, and lock body scroll.
 *
 * The scroll lock is the reason this owns body.overflow. Do not add a second
 * lock in a caller: both would save the previous value to restore, and
 * whichever ran second would capture "hidden" and never give scrolling back.
 *
 * It also holds Lenis (src/lib/scroll.js) while the trap is up. Lenis
 * scrolls the window from script, and `overflow: hidden` only stops a
 * reader's own scrolling, so without the hold a wheel over the door or the
 * console glided the page away underneath it.
 */
export function useFocusTrap(ref, active, onEscape, { isolate = false } = {}) {
  const restoreTo = useRef(null);
  const holdKey = useRef(Symbol("focus-trap"));

  // The callback is read through a ref so a caller passing an inline arrow
  // (`onClose={() => setOpen(null)}`) does not change the effect's identity.
  // When it did, the effect re-ran on every render. Each cleanup restored
  // focus and each re-run re-captured `document.activeElement`, which by then
  // was the panel's own close button, so closing landed focus on <body>
  // instead of the thing that opened it.
  const escapeRef = useRef(onEscape);
  useEffect(() => { escapeRef.current = onEscape; });

  useEffect(() => {
    if (!active) return;
    restoreTo.current = document.activeElement;

    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    const { overflow, paddingRight } = document.body.style;
    document.body.style.overflow = "hidden";
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;
    const hold = holdKey.current;
    holdScroll(hold, true);

    // A panel can say which control should take focus first with
    // `data-autofocus` (the console's input, not its close button); failing
    // that, the first focusable element.
    const node = ref.current;
    (node?.querySelector("[data-autofocus]") ?? node?.querySelector(FOCUSABLE))?.focus();

    // A full-screen dialog can leave its background mounted (including
    // a live canvas). Keep that content out of tab and virtual-cursor
    // navigation, preserving any pre-existing state on decorative layers.
    const siblings = isolate && node ? [...node.parentElement.children].filter((el) => el !== node) : [];
    const restore = siblings.map((el) => {
      const hidden = el.getAttribute("aria-hidden");
      const inert = el.inert;
      el.inert = true;
      el.setAttribute("aria-hidden", "true");
      return () => {
        el.inert = inert;
        if (hidden === null) el.removeAttribute("aria-hidden");
        else el.setAttribute("aria-hidden", hidden);
      };
    });

    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        escapeRef.current?.();
        return;
      }
      if (e.key !== "Tab" || !node) return;
      const items = [...node.querySelectorAll(FOCUSABLE)].filter(
        (el) => el.offsetParent !== null
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
      holdScroll(hold, false);
      restore.forEach((fn) => fn());
      restoreTo.current?.focus?.({ preventScroll: isolate });
    };
  }, [active, ref, isolate]);
}



/**
 * Resolve `text` out of character noise, left to right.
 *
 * Generalised out of BootSequence.jsx, which had this loop inlined for the one
 * string it animates. Section headings want the same effect on entry, so it
 * lives here now and the boot sequence uses it too.
 *
 * Returns the string to display. It starts scrambled and ends exactly equal to
 * `text`, so a caller can render it directly, but callers should render the
 * real string alongside it for assistive technology; see ui/Glitch.jsx.
 *
 * Under `prefers-reduced-motion` this never animates: it returns `text` from
 * the first render, which is why the initial state is computed from `reduced`
 * rather than being corrected in an effect afterwards.
 */
const DECODE_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&/\\<>[]{}*+=_";

const scrambleOf = (text) => {
  let out = "";
  for (const ch of text) {
    out += ch === " " ? " " : DECODE_GLYPHS[(Math.random() * DECODE_GLYPHS.length) | 0];
  }
  return out;
};

export function useDecode(text, { active = true, duration = 650 } = {}) {
  const reduced = usePrefersReducedMotion();
  const [out, setOut] = useState(() => (reduced ? text : scrambleOf(text)));
  const settled = useRef(false);

  useEffect(() => {
    if (reduced) {
      setOut(text);
      return;
    }
    // `settled` keeps a heading from re-scrambling if the observer that drives
    // `active` flickers, which it does at a viewport boundary during a fast
    // scroll. Decoding twice reads as a bug, not as an effect.
    if (!active || settled.current) return;

    let raf = 0;
    const start = performance.now();

    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      // The 1.15 overshoot locks the final character slightly before t reaches
      // 1, so the string holds still for a beat instead of resolving on the
      // very last frame.
      const locked = Math.floor(t * text.length * 1.15);
      let s = "";
      for (let i = 0; i < text.length; i++) {
        s +=
          text[i] === " "
            ? " "
            : i < locked
            ? text[i]
            : DECODE_GLYPHS[(Math.random() * DECODE_GLYPHS.length) | 0];
      }
      setOut(s);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        settled.current = true;
        setOut(text);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, active, duration, reduced]);

  return out;
}

/**
 * Fire `onTrigger` when the Konami code is typed.
 *
 * Ignores keystrokes aimed at a text field, so typing "b" then "a" into the
 * console easter egg cannot accidentally complete the sequence. Comparison is
 * case-insensitive because the last two keys are letters and a reader with
 * caps lock on has still typed the code.
 */
const KONAMI = [
  "arrowup", "arrowup", "arrowdown", "arrowdown",
  "arrowleft", "arrowright", "arrowleft", "arrowright",
  "b", "a",
];

export function useKonami(onTrigger) {
  const fire = useRef(onTrigger);
  useEffect(() => { fire.current = onTrigger; });

  useEffect(() => {
    let i = 0;
    const onKey = (e) => {
      const el = document.activeElement;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) {
        return;
      }
      const key = e.key.toLowerCase();
      // Restart rather than reset to zero: a wrong key that happens to be the
      // first key of the sequence should begin a new attempt, not discard it.
      i = key === KONAMI[i] ? i + 1 : key === KONAMI[0] ? 1 : 0;
      if (i === KONAMI.length) {
        i = 0;
        fire.current?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

/**
 * Reveal `text` one character at a time.
 *
 * Distinct from useDecode on purpose. Decode resolves noise into a word and
 * suits the name, which is a thing being identified. Typing suits a line
 * someone is saying to you, which is what the boot greeting is, and it lets
 * the line take its time without the sequence feeling stalled.
 *
 * Returns `[shown, done]` so a caller can hold a caret while it types and
 * blink it after.
 */
export function useTypewriter(text, { active = true, duration = 700 } = {}) {
  const reduced = usePrefersReducedMotion();
  const [count, setCount] = useState(() => (reduced ? text.length : 0));

  useEffect(() => {
    if (reduced) {
      setCount(text.length);
      return;
    }
    if (!active) {
      setCount(0);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      setCount(Math.round(t * text.length));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, active, duration, reduced]);

  return [text.slice(0, count), count >= text.length];
}
