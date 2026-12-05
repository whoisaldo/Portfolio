// src/front/Clip.jsx: a short silent loop of a product, on a project page.
//
// It sits on the same mat as the page's screens, in a box the shape of the
// video that is there from the first paint. The poster, the loop's exact
// first frame, fills the box through the image pipeline and stays under the
// video the whole time, so a video that is slow, fails or is never fetched
// leaves the picture in place and nothing moves. The video fades in over it
// only once it has drawn a frame, and since that frame is the poster the
// change cannot be seen.
//
// Its files go on the video only while a quarter of the box is on screen in a
// visible tab, after its poster, and it plays only then; whether the box is
// on screen is read again from its geometry at the moment they would go on.
// A reader who asks for less motion gets the poster as a still and a Play
// button, and the file is fetched only if they press it; turning that setting
// on mid-visit stops and lets go of the video and asks for Play again. A
// browser that cannot say what is on screen gets the same, and once played
// the box is measured on scroll and resize so it still pauses off screen. The
// button follows what the video element reports, so it says Pause only while
// frames move, and pressed while it says Loading it lets go of the video and
// its download. clip-state.js decides all of this; this file only wires it to
// the browser.
//
// The text alternative is on the poster, the picture a reader is given; the
// video repeats it, so it is hidden from assistive technology and inert.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { LoaderCircle, Pause, Play, RotateCcw } from "lucide-react";
import ProjectImage from "../components/projects/ProjectImage";
import { usePrefersReducedMotion } from "../hooks";
import { afterRejection, attachNow, clipState, controlOf, playable, pressOf, shownRatio, sourcesOf, statusAfter } from "./clip-state";

// How much of the box must be on screen for it to play.
const IN_VIEW = 0.25;
// How long a stall in playback lasts before the control says Loading.
const STALL_MS = 600;

const LABEL = { play: "Play", pause: "Pause", loading: "Loading", retry: "Retry" };
const NAME = { play: "Play the loop", pause: "Pause the loop", loading: "Stop loading the loop", retry: "Retry the loop" };
const ICON = { play: Play, pause: Pause, loading: LoaderCircle, retry: RotateCcw };

const ratioOf = (el) => shownRatio(el.getBoundingClientRect(), window.innerWidth, window.innerHeight);

export default function Clip({ video, alt, title, children, crop, eager = false, sizes }) {
  const reduced = usePrefersReducedMotion();
  const box = useRef(null);
  const ref = useRef(null);
  const alive = useRef(true);
  const attempt = useRef(0);
  const frame = useRef(0);
  const [sources] = useState(() => sourcesOf(video));
  const [watch] = useState(() => typeof IntersectionObserver !== "undefined");
  const [choice, setChoice] = useState(null);
  const [inView, setInView] = useState(false);
  const [ready, setReady] = useState(false);
  const [hidden, setHidden] = useState(() => typeof document !== "undefined" && document.visibilityState === "hidden");
  const [failed, setFailed] = useState(false);
  const [unplayable, setUnplayable] = useState(false);
  const [attached, setAttached] = useState(false);
  const [shown, setShown] = useState(false);
  const [status, setStatus] = useState("idle");
  // A new video element for each retry.
  const [gen, setGen] = useState(0);

  // Turning on reduced motion forgets an earlier Play, lets the video go and
  // shows the poster again, so playing it takes a fresh press.
  const [wasReduced, setWasReduced] = useState(reduced);
  if (reduced !== wasReduced) {
    setWasReduced(reduced);
    if (reduced) {
      setChoice(null);
      setAttached(false);
      setShown(false);
      setStatus("idle");
    }
  }

  const state = clipState({ reduced, choice, watch, ready, inView, hidden, attached, failed: failed || unplayable });
  if (state.attach && !attached) setAttached(true);
  const show = attached && !failed && !unplayable;
  const control = controlOf({ unplayable, failed, status });

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // A browser that plays neither file keeps the poster and shows no button.
  useEffect(() => {
    const probe = document.createElement("video");
    if (typeof probe.canPlayType !== "function" || !playable(sources, (t) => probe.canPlayType(t))) setUnplayable(true);
  }, [sources]);

  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    if (!watch) {
      // Nothing can say when it is on screen, so only a press plays it.
      setInView(true);
      return undefined;
    }
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting && e.intersectionRatio >= IN_VIEW - 0.001), {
      threshold: [0, IN_VIEW, 0.5, 1],
    });
    io.observe(el);
    return () => io.disconnect();
  }, [watch]);

  // Nothing says when it is on screen, so once the reader has played it the
  // box is measured on scroll and resize, at most once a frame, and it pauses
  // when less than a quarter shows. It never starts from this alone: it only
  // follows a press.
  useEffect(() => {
    if (watch || choice !== "play") return undefined;
    let raf = 0;
    const measure = () => {
      raf = 0;
      if (box.current) setInView(ratioOf(box.current) >= IN_VIEW - 0.001);
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    // Captured, so a scroll inside any container that holds it is heard too.
    document.addEventListener("scroll", queue, { passive: true, capture: true });
    window.addEventListener("resize", queue);
    return () => {
      document.removeEventListener("scroll", queue, { capture: true });
      window.removeEventListener("resize", queue);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [watch, choice]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.visibilityState === "hidden");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // The poster may have loaded before React saw it.
  useEffect(() => {
    const img = box.current?.querySelector("img");
    if (img?.complete) setReady(true);
  }, []);

  const fail = useCallback(() => {
    if (!alive.current) return;
    setFailed(true);
    setShown(false);
    setStatus("idle");
  }, []);

  // Every play() is an attempt; a later play or pause replaces it, and what
  // the replaced one rejects with is ignored.
  const start = useCallback(
    (v) => {
      if (!v || !v.paused) return;
      const id = ++attempt.current;
      v.muted = true;
      let p;
      try {
        p = v.play();
      } catch (err) {
        p = Promise.reject(err);
      }
      p?.catch?.((err) => {
        const next = afterRejection(err?.name, alive.current && id === attempt.current && ref.current === v);
        if (next === "pause") setChoice("pause");
        else if (next === "fail") fail();
      });
    },
    [fail],
  );
  const stop = useCallback((v) => {
    attempt.current++;
    if (v && !v.paused) v.pause();
  }, []);

  // The files are put on the element here rather than rendered, so that
  // letting the video go (taking them off and reloading it, which stops its
  // download) cannot leave React's children out of step with the element.
  const videoRef = useCallback(
    (v) => {
      if (!v) return undefined;
      // The observer's last reading can be a frame old: the reader may have
      // scrolled away, or hidden the tab, since. Read both again now, and if
      // the box is no longer on screen let the element go without its files,
      // with the readings brought up to date, so nothing is fetched.
      const ratio = box.current ? ratioOf(box.current) : 0;
      const tabHidden = document.visibilityState === "hidden";
      if (!attachNow({ ratio, hidden: tabHidden, threshold: IN_VIEW })) {
        setHidden(tabHidden);
        setInView(ratio >= IN_VIEW - 0.001);
        setAttached(false);
        return undefined;
      }
      ref.current = v;
      v.muted = true;
      sources.forEach((s, i) => {
        const el = document.createElement("source");
        el.src = s.src;
        el.type = s.type;
        // A source that fails falls through to the next; the last one failing
        // means none would play.
        if (i === sources.length - 1) el.addEventListener("error", () => ref.current === v && fail());
        v.append(el);
      });
      return () => {
        if (frame.current && typeof v.cancelVideoFrameCallback === "function") v.cancelVideoFrameCallback(frame.current);
        frame.current = 0;
        attempt.current++;
        if (!v.paused) v.pause();
        v.removeAttribute("src");
        v.replaceChildren();
        v.load?.();
        if (ref.current === v) ref.current = null;
      };
    },
    [sources, fail],
  );

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (state.play) start(v);
    else stop(v);
  }, [show, gen, state.play, start, stop]);

  useEffect(() => {
    if (status !== "stalling") return undefined;
    const t = setTimeout(() => setStatus((s) => (s === "stalling" ? "loading" : s)), STALL_MS);
    return () => clearTimeout(t);
  }, [status]);

  const note = (e) => setStatus((s) => statusAfter(s, e.type));
  // Show the video once it has drawn a frame of its own.
  const onPlaying = (e) => {
    note(e);
    const v = e.currentTarget;
    if (shown || frame.current) return;
    if (typeof v.requestVideoFrameCallback === "function") {
      frame.current = v.requestVideoFrameCallback(() => {
        frame.current = 0;
        if (alive.current && ref.current === v) setShown(true);
      });
    } else setShown(true);
  };

  const press = () => {
    const { choice: next, release } = pressOf(control);
    if (next === "pause") {
      setChoice("pause");
      stop(ref.current);
      // Stop loading: take the files off, which cancels the download, and
      // show the poster. The control stays where it is, focused, as Play.
      if (release) {
        setAttached(false);
        setShown(false);
        setStatus("idle");
      }
      return;
    }
    // Play or Retry. Bring the frame into view if too little of it shows,
    // then start it inside this press, so a browser that only lets a press
    // start a video lets this one.
    const el = box.current;
    let seen = true;
    if (el) {
      if (ratioOf(el) < IN_VIEW) el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
      seen = ratioOf(el) >= IN_VIEW - 0.001;
    }
    const before = attempt.current;
    flushSync(() => {
      setChoice("play");
      setInView(seen);
      if (control === "retry") {
        setFailed(false);
        setShown(false);
        setStatus("idle");
        setGen((g) => g + 1);
      }
    });
    // Unless the render it caused has started it already: one press, one
    // attempt.
    if (seen && attempt.current === before) start(ref.current);
  };

  const ratio = `${video.width} / ${video.height}`;
  const Icon = control ? ICON[control] : null;
  return (
    <figure>
      {/* The screens' mat, so a loop among them lines up with them. */}
      <div className="chamfer flex w-full items-center justify-center bg-ink-raised p-2.5 sm:aspect-[16/10] sm:p-5 lg:p-7">
        <div
          ref={box}
          style={{ "--clip": ratio, "--clip-phone": crop ?? ratio }}
          className="clip-box relative w-full overflow-hidden bg-ink-deep sm:h-full sm:w-auto sm:max-w-full"
        >
          <ProjectImage
            image={video.poster}
            alt={alt}
            loading={eager ? "eager" : "lazy"}
            fetchPriority={eager ? "high" : undefined}
            sizes={sizes}
            className="absolute inset-0 size-full object-cover"
            onLoad={() => setReady(true)}
            onError={() => setReady(true)}
          />
          {show && (
            <video
              key={gen}
              ref={videoRef}
              aria-hidden="true"
              inert
              muted
              playsInline
              loop
              preload="auto"
              disablePictureInPicture
              disableRemotePlayback
              onPlay={note}
              onPlaying={onPlaying}
              onWaiting={note}
              onPause={note}
              onEmptied={note}
              onError={fail}
              className={`pointer-events-none absolute inset-0 size-full object-cover transition-opacity duration-300 ${shown ? "opacity-100" : "opacity-0"}`}
            />
          )}
        </div>
      </div>
      {/* The control sits beside the words while they have room, and on a
          row of its own under them when they would be squeezed. Its hit area
          is 44px tall; the negative margins keep that from moving the text.
          It is as wide as its longest label, so the label changing (Play,
          Loading, Pause) never moves it to the other row and re-wraps the
          words. */}
      <figcaption className="mt-3 flex flex-wrap items-start justify-between gap-x-5 gap-y-3">
        <div className="min-w-0 flex-[1_1_15rem]">{children}</div>
        {control && (
          <button
            type="button"
            onClick={press}
            aria-label={title ? `${NAME[control]}: ${title}` : NAME[control]}
            className="-mx-2 -my-3 inline-flex min-h-11 min-w-[5.75rem] shrink-0 items-center gap-1.5 px-2 text-sm font-medium text-muted transition-colors duration-150 hover:text-volt active:text-bone"
          >
            <Icon className={`size-3.5 ${control === "loading" ? "motion-safe:animate-spin" : ""}`} aria-hidden="true" />
            {LABEL[control]}
          </button>
        )}
        <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {failed ? `${title ?? "The loop"} did not load.` : ""}
        </p>
      </figcaption>
    </figure>
  );
}
