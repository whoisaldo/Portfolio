// src/front/Garage.jsx: the homepage's two cars, the stage they stand on.
//
// A box the CSS sizes before anything loads, with a picture of the scene
// at rest in it from the start (src/data/garage-posters.js). When the box
// comes within 800px of the screen, three.js, the scene
// (src/three/garage-home.js) and the two models load; once a frame with
// both cars is drawn the canvas fades in over the picture and the picture
// goes. Without WebGL, with a model that will not load, on a connection
// asking to save data, or if the GPU lets the canvas go, the picture is all
// there is, and nothing says so.
//
// Once the cars are live the box is the control: one slider a keyboard
// turns 15 degrees a press
// (Home goes back to rest), a mouse or a pen drags round and up and down,
// and a finger swipes it round while an up or down swipe scrolls the page.
// A click on a car, without a drag, blinks its lamps. The view's numbers are
// src/front/garage-view.js.
import React, { useEffect, useRef, useState } from "react";
import { posters } from "../data/garage-posters";
import { createControl, valueText, wrapDegrees, VIEW } from "./garage-view";

const ALT = "Ali's Audi S4 and Audi S6 parked side by side, rendered in 3D.";
// The fade from the picture to the canvas.
const FADE = 300;

const media = (q) => typeof window !== "undefined" && window.matchMedia(q).matches;

export default function Garage() {
  const box = useRef(null);
  const canvas = useRef(null);
  const scene = useRef(null);
  const press = useRef(null);
  const [control] = useState(() => createControl({ reduced: media("(prefers-reduced-motion: reduce)") }));
  // "poster" until the first frame, "fading" for FADE, then "live"; "off"
  // when there will be no canvas.
  const [stage, setStage] = useState("poster");
  const [angle, setAngle] = useState(VIEW.azimuth);

  useEffect(() => {
    const el = box.current;
    let gone = false;
    let timer = 0;
    const saveData = navigator.connection?.saveData === true;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        if (saveData) return setStage("off");
        import("../three/garage-home.js")
          .then(({ mountGarage }) => {
            if (gone) return;
            const coarse = media("(pointer: coarse)");
            // The poster script (scripts/garage-posters.mjs) takes the
            // phone's picture at twice its size, as a phone draws it.
            const cap = coarse && !new URLSearchParams(location.search).has("garage-poster") ? 1.5 : 2;
            scene.current = mountGarage(canvas.current, el, {
              control,
              coarse,
              reduced: media("(prefers-reduced-motion: reduce)"),
              pixelRatio: Math.min(window.devicePixelRatio || 1, cap),
              onAngle: (a) => setAngle(wrapDegrees(a)),
              onReady: () => {
                setStage("fading");
                timer = setTimeout(() => {
                  setStage("live");
                  control.start(performance.now());
                  scene.current?.wake();
                }, FADE);
              },
              onFail: () => {
                clearTimeout(timer);
                setStage("off");
              },
            });
          })
          .catch(() => setStage("off"));
      },
      { rootMargin: "800px 0px" },
    );
    io.observe(el);
    return () => {
      gone = true;
      clearTimeout(timer);
      io.disconnect();
      scene.current?.stop();
      scene.current = null;
    };
  }, [control]);

  const live = stage === "fading" || stage === "live";
  const moved = () => {
    setAngle(wrapDegrees(control.angle));
    scene.current?.wake();
  };

  const down = (e) => {
    if (!live || e.button !== 0 || press.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    press.current = e.pointerId;
    // A finger only turns it; up and down is the page's.
    // The pointer's own times, when it moved rather than when this ran.
    control.down(e.clientX, e.clientY, e.timeStamp, { tilt: e.pointerType !== "touch" });
    if (e.pointerType !== "touch") e.currentTarget.style.cursor = "grabbing";
    moved();
  };
  const move = (e) => {
    if (press.current !== e.pointerId) return;
    if (control.move(e.clientX, e.clientY, e.timeStamp)) moved();
  };
  const up = (e, cancel = false) => {
    if (press.current !== e.pointerId) return;
    press.current = null;
    e.currentTarget.style.cursor = "";
    const click = control.up(e.clientX, e.clientY, e.timeStamp, { cancel });
    if (click) scene.current?.click(e.clientX, e.clientY);
    moved();
  };
  const key = (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, Home: 0 }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    control.key(step, performance.now());
    moved();
  };

  // Until the cars are live the stage is only the picture: no slider, no
  // keys, no drag (down() waits for it too).
  const slider = live
    ? {
        role: "slider",
        tabIndex: 0,
        "aria-label": "Turn the cars",
        "aria-orientation": "horizontal",
        "aria-valuemin": 0,
        "aria-valuemax": 359,
        "aria-valuenow": angle,
        "aria-valuetext": valueText(angle),
        onKeyDown: key,
      }
    : {};

  return (
    <div
      ref={box}
      {...slider}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => up(e)}
      onPointerCancel={(e) => up(e, true)}
      onLostPointerCapture={(e) => up(e, true)}
      className={`relative mt-5 -mx-5 aspect-[3/2] w-[calc(100%+2.5rem)] touch-pan-y select-none sm:mx-0 sm:aspect-video sm:w-full xl:ml-[calc(50%-min(36rem,50vw-2rem))] xl:aspect-auto xl:h-[400px] xl:w-[min(72rem,100vw-4rem)] ${live ? "cursor-grab" : ""}`}
    >
      {/* The picture and the canvas reach past the box's bottom (BLEED in
          garage-view.js): the ring and the reflection come down past it
          from high up. Added together while they cross, the same picture
          twice is that picture, so the fade cannot be seen. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 isolate h-[110%] sm:h-[121%] xl:h-[148%]">
        {stage !== "live" && (
          <picture>
            <source media="(min-width: 1280px)" srcSet={posters.wide.src} width={posters.wide.width} height={posters.wide.height} />
            <source media="(min-width: 640px)" srcSet={posters.column.src} width={posters.column.width} height={posters.column.height} />
            <img
              src={posters.phone.src}
              width={posters.phone.width}
              height={posters.phone.height}
              loading="lazy"
              decoding="async"
              alt={ALT}
              className={`absolute inset-0 size-full transition-opacity duration-300 ${stage === "fading" ? "opacity-0" : ""}`}
            />
          </picture>
        )}
        <canvas
          ref={canvas}
          aria-hidden="true"
          className={`absolute inset-0 size-full transition-opacity duration-300 ${live ? "" : "opacity-0"} ${stage === "fading" ? "mix-blend-plus-lighter" : ""} ${stage === "off" ? "hidden" : ""}`}
        />
      </div>
    </div>
  );
}
