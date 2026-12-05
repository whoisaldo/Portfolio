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
// It is fetched when it first comes on screen, after its poster, and plays
// while a quarter of it is on screen and the tab is visible. A reader who
// asks for less motion gets the poster as a still and a Play button, and the
// file is fetched only if they press it. Everyone gets the button, as Pause,
// because a loop that never stops must be stoppable. clip-state.js decides
// all of this; this file only wires it to the browser.
//
// The text alternative is on the poster, the picture a reader is given; the
// video repeats it and is hidden from assistive technology.
import React, { useEffect, useId, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import ProjectImage from "../components/projects/ProjectImage";
import { usePrefersReducedMotion } from "../hooks";
import { clipState, playable, sourcesOf } from "./clip-state";

// How much of the box must be on screen for it to play.
const IN_VIEW = 0.25;

export default function Clip({ video, alt, title, children, crop, eager = false, sizes }) {
  const reduced = usePrefersReducedMotion();
  const box = useRef(null);
  const ref = useRef(null);
  const labelId = useId();
  const sources = sourcesOf(video);
  const [choice, setChoice] = useState(null);
  const [near, setNear] = useState(false);
  const [inView, setInView] = useState(false);
  const [ready, setReady] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [failed, setFailed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);

  const state = clipState({ reduced, choice, near, ready, inView, hidden, failed });
  // Once fetched, the video stays, so pausing and playing again does not
  // fetch it again.
  if (state.load && !mounted) setMounted(true);

  // A browser that plays neither file keeps the poster and shows no button.
  useEffect(() => {
    const probe = document.createElement("video");
    if (typeof probe.canPlayType !== "function" || !playable(sources, (t) => probe.canPlayType(t))) setFailed(true);
    // The sources of one clip never change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setNear(true);
      setInView(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setNear(true);
        setInView(e.isIntersecting && e.intersectionRatio >= IN_VIEW);
      },
      { threshold: [0, IN_VIEW, 0.5, 1] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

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

  useEffect(() => {
    const v = ref.current;
    if (!v || !mounted) return;
    v.muted = true;
    if (state.play) {
      const p = v.play();
      // A browser that refuses to start it (a power-saving mode, say) leaves
      // the poster and offers Play. Pausing while it starts is not an error.
      p?.catch?.((err) => {
        if (err?.name === "NotAllowedError") setChoice("pause");
      });
    } else if (!v.paused) {
      v.pause();
    }
  }, [mounted, state.play]);

  // Show the video once it has drawn a frame of its own.
  const onPlaying = () => {
    const v = ref.current;
    if (!v || shown) return;
    if (typeof v.requestVideoFrameCallback === "function") v.requestVideoFrameCallback(() => setShown(true));
    else setShown(true);
  };
  const onError = () => {
    setFailed(true);
    setMounted(false);
    setShown(false);
  };

  const ratio = `${video.width} / ${video.height}`;
  const show = mounted && !failed;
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
              ref={ref}
              aria-hidden="true"
              tabIndex={-1}
              muted
              playsInline
              loop
              preload="auto"
              disablePictureInPicture
              disableRemotePlayback
              onPlaying={onPlaying}
              onError={onError}
              className={`absolute inset-0 size-full object-cover transition-opacity duration-300 ${shown ? "opacity-100" : "opacity-0"}`}
            >
              {sources.map((s, i) => (
                <source key={s.src} src={s.src} type={s.type} onError={i === sources.length - 1 ? onError : undefined} />
              ))}
            </video>
          )}
        </div>
      </div>
      <figcaption className="mt-3 flex items-start justify-between gap-5">
        <div id={labelId} className="min-w-0">
          {children}
        </div>
        {state.control && (
          <button
            type="button"
            onClick={() => setChoice(state.control === "pause" ? "pause" : "play")}
            aria-describedby={title ? labelId : undefined}
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-muted transition-colors duration-150 hover:text-volt active:text-bone"
          >
            {state.control === "pause" ? (
              <Pause className="size-3.5" aria-hidden="true" />
            ) : (
              <Play className="size-3.5" aria-hidden="true" />
            )}
            {state.control === "pause" ? "Pause" : "Play"}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
