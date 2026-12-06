// src/front/WifiFigure.jsx: "Break the Wi-Fi", a live figure on the Eternal
// Monitor page. Two iPads on the same simulated bad network: the left runs
// the app's frame reassembly from 0.3.4, the right the one since 0.3.5, which
// holds a keyframe and repairs it instead of dropping it at its deadline.
// Both are the app's own Rust code compiled to WebAssembly (scripts/wifi-sim).
//
// This file is the figure's frame: its words, its controls and its numbers,
// all in their boxes from the first paint, so nothing moves when the rest
// arrives. The engines and the code that runs and draws them
// (wifi-run.js) are fetched only once the section comes within 600px of the
// screen. It runs only while a quarter of the mat is on screen in a visible
// tab, and not while paused; a reader who asks for less motion gets it
// paused, with its first 20 s already run, and Play.
import React, { useEffect, useId, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { usePrefersReducedMotion } from "../hooks";
import { PRESETS, START } from "./wifi-model";

const IN_VIEW = 0.25;
const NEAR = "600px 0px";

const SIDES = [
  { key: "before", label: "0.3.4" },
  { key: "after", label: "0.3.5 and later" },
];
const NO_NUMBERS = { longest: "0.0 s", over: "0", keyframes: "0 of 0" };
const LEGEND = [
  { label: "Shown", className: "h-2.5 bg-bone/55" },
  { label: "Keyframe", className: "h-[18px] bg-volt" },
  { label: "Lost", className: "h-2.5 bg-[#ff5d5d]/70" },
];

/** An iPad: a rounded bezel around a 4:3 screen with a small desktop on it. */
function Ipad({ parts }) {
  const set = (name) => (el) => {
    parts.current[name] = el;
  };
  return (
    <div className="rounded-[clamp(10px,3.4vw,22px)] border border-bone/25 p-[4%]" aria-hidden="true">
      <div className="wifi-screen relative aspect-[4/3] overflow-hidden rounded-[3px]">
        <div ref={set("window")} className="wifi-window">
          <div className="wifi-window-bar" />
          <svg className="wifi-pointer" viewBox="0 0 12 18">
            <path d="M1 1v14l3.6-3.4L7 17l2.4-1-2.4-5.3H12z" fill="#eceae4" stroke="#0a0a0c" strokeWidth="1" strokeLinejoin="round" />
          </svg>
          <div className="wifi-window-text">
            <span className="w-[70%]" />
            <span className="w-full" />
            <span className="w-[85%]" />
            <span className="w-[55%]" />
          </div>
        </div>
        <span ref={set("clock")} className="wifi-clock">
          00:00.00
        </span>
        <span ref={set("pill")} className="wifi-pill" hidden>
          Restoring the picture…
        </span>
      </div>
    </div>
  );
}

function Numbers({ numbers }) {
  const rows = [
    ["Longest freeze", numbers.longest],
    ["Freezes over 1 s", numbers.over],
    ["Keyframes whole", numbers.keyframes],
  ];
  // Side by side only where the column has room for the widest of them
  // (see .wifi-numbers); a number never wraps, so the mat keeps its height
  // however large they grow.
  return (
    <dl className="wifi-numbers mt-4 gap-x-4 gap-y-3">
      {rows.map(([label, value]) => (
        <div key={label} className="flex min-w-0 flex-col-reverse justify-end border-t border-ink-line pt-2.5">
          <dt className="mt-1 text-pretty text-xs leading-snug text-dim sm:text-sm">{label}</dt>
          <dd className="whitespace-nowrap font-display text-base font-semibold leading-none tabular-nums text-bone sm:text-lg">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Slider({ id, label, value, max, step, onChange, note }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <label htmlFor={id} className="font-medium text-muted">
          {label}
        </label>
        <output htmlFor={id} className="tabular-nums text-bone">
          {value}%
        </output>
      </div>
      <input
        id={id}
        type="range"
        min="0"
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-describedby={note ? `${id}-note` : undefined}
        style={{ "--fill": `${(100 * value) / max}%` }}
        className="wifi-range mt-1"
      />
      {note && (
        <p id={`${id}-note`} className="mt-1 text-pretty text-sm text-dim">
          {note}
        </p>
      )}
    </div>
  );
}

export default function WifiFigure() {
  const reduced = usePrefersReducedMotion();
  const id = useId();
  const section = useRef(null);
  const mat = useRef(null);
  const parts = [useRef({}), useRef({})];
  const traces = [useRef(null), useRef(null)];
  const run = useRef(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [inView, setInView] = useState(false);
  const [hidden, setHidden] = useState(() => typeof document !== "undefined" && document.visibilityState === "hidden");
  const [paused, setPaused] = useState(reduced);
  // The network, and which preset set it, until a slider moves it off.
  const [net, setNet] = useState({ loss: START.loss, held: START.held, preset: START.name, change: 0 });
  const [numbers, setNumbers] = useState([NO_NUMBERS, NO_NUMBERS]);

  // Turning on reduced motion mid-visit pauses it.
  const [wasReduced, setWasReduced] = useState(reduced);
  if (reduced !== wasReduced) {
    setWasReduced(reduced);
    if (reduced) setPaused(true);
  }

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      setInView(true);
      return undefined;
    }
    const near = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: NEAR });
    // Called whenever the share on screen crosses a quarter, either way, and
    // with the share the browser decided that crossing on, so it is taken as
    // it is: a callback just under a quarter means below it, however slowly
    // the page scrolled there.
    const seen = new IntersectionObserver(([e]) => setInView(e.isIntersecting && e.intersectionRatio >= IN_VIEW), {
      threshold: [0, IN_VIEW],
    });
    near.observe(section.current);
    seen.observe(mat.current);
    return () => {
      near.disconnect();
      seen.disconnect();
    };
  }, []);

  useEffect(() => {
    const onVisibility = () => setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Once near: the engines, or the sentence that says they could not start.
  // Started with the network and pause as they are at that moment; later
  // changes reach it through the effects below.
  const start = useRef({ net, paused });
  start.current = { net, paused };
  useEffect(() => {
    if (!near) return undefined;
    if (typeof WebAssembly !== "object" || typeof WebAssembly.instantiate !== "function") {
      setFailed(true);
      return undefined;
    }
    let alive = true;
    const { net: first, paused: still } = start.current;
    import("./wifi-run.js")
      .then(({ startRun }) =>
        startRun({
          sides: parts.map((p, i) => ({ ...p.current, trace: traces[i].current })),
          loss: first.loss,
          held: first.held,
          still,
          onNumbers: (n) => alive && setNumbers(n),
        }),
      )
      .then(
        (r) => {
          if (!alive) return r.stop();
          run.current = r;
          setReady(true);
        },
        () => alive && setFailed(true),
      );
    return () => {
      alive = false;
      run.current?.stop();
      run.current = null;
    };
    // The refs are stable; the figure starts once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [near]);

  useEffect(() => {
    run.current?.setRunning(ready && !paused && inView && !hidden);
  }, [ready, paused, inView, hidden]);

  const applied = useRef(net.change);
  useEffect(() => {
    if (!ready || applied.current === net.change) return;
    applied.current = net.change;
    run.current?.setNetwork(net.loss, net.held);
  }, [ready, net]);

  // The numbers start again only when a setting really changes. Pressing the
  // preset in effect does nothing; pressing one whose settings the sliders
  // are already at selects it and keeps the numbers.
  const choose = (preset) =>
    setNet((n) => {
      if (n.preset === preset.name) return n;
      const same = n.loss === preset.loss && n.held === preset.held;
      return { loss: preset.loss, held: preset.held, preset: preset.name, change: n.change + (same ? 0 : 1) };
    });
  const slide = (key) => (value) => setNet((n) => (n[key] === value ? n : { ...n, [key]: value, preset: null, change: n.change + 1 }));

  return (
    <section ref={section} aria-labelledby={`${id}-title`} className="mt-24 lg:mt-32">
      <h2 id={`${id}-title`} className="work-h2">
        Break the Wi-Fi
      </h2>
      {/* .prose-dark sets its own colour after the utilities, so the dim one is forced. */}
      <p className="prose-dark mt-5 max-w-[38rem] text-pretty !text-dim">
        Two iPads on the same bad network. The left runs the receiver from 0.3.4. The right runs the one since 0.3.5, which holds a keyframe and repairs it instead of dropping it at its deadline.
      </p>
      <figure className="mt-8">
        <div ref={mat} className="chamfer relative bg-ink-raised p-3 sm:p-5 lg:p-7">
          <div className={failed ? "invisible" : undefined}>
            <div className="grid grid-cols-2 gap-x-3 sm:gap-x-6 lg:gap-x-10">
              {SIDES.map((side, i) => (
                <div key={side.key} className="wifi-side min-w-0">
                  <p className="mb-2 text-xs tabular-nums text-dim sm:text-sm">{side.label}</p>
                  <Ipad parts={parts[i]} />
                  <canvas ref={traces[i]} className="mt-3 block h-[18px] w-full" aria-hidden="true" />
                  <Numbers numbers={numbers[i]} />
                </div>
              ))}
            </div>
            <ul className="mt-6 flex flex-wrap items-end gap-x-5 gap-y-2 text-sm text-dim">
              {LEGEND.map((l) => (
                <li key={l.label} className="inline-flex items-end gap-2">
                  <span className={`w-[3px] ${l.className}`} aria-hidden="true" />
                  {l.label}
                </li>
              ))}
            </ul>
            <div className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2">
              <Slider id={`${id}-loss`} label="Packets lost" value={net.loss} max={20} step={1} onChange={slide("loss")} />
              <Slider
                id={`${id}-held`}
                label="Requests held up"
                value={net.held}
                max={60}
                step={5}
                onChange={slide("held")}
                note="How often a repair request takes 50 to 150 ms to leave the iPad."
              />
            </div>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
              <div role="group" aria-label="Presets" className="flex flex-wrap gap-2">
                {PRESETS.map((p) => {
                  const on = net.preset === p.name;
                  return (
                    <button
                      key={p.name}
                      type="button"
                      aria-pressed={on}
                      onClick={() => choose(p)}
                      className={`border px-3 py-2 text-sm font-medium transition-colors duration-150 ${on ? "border-volt text-volt" : "border-ink-line text-muted hover:text-volt active:text-bone"}`}
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>
              {/* As the page's lead loop builds its control: 44px tall, as
                  wide as its longer label. */}
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? "Play the simulation" : "Pause the simulation"}
                className="-my-3 ml-auto inline-flex min-h-11 min-w-[5.75rem] shrink-0 items-center justify-end gap-1.5 px-2 text-sm font-medium text-muted transition-colors duration-150 hover:text-volt active:text-bone"
              >
                {paused ? <Play className="size-3.5" aria-hidden="true" /> : <Pause className="size-3.5" aria-hidden="true" />}
                {paused ? "Play" : "Pause"}
              </button>
            </div>
          </div>
          {failed && <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-dim">The figure could not start in this browser.</p>}
        </div>
        <figcaption className="mt-3 text-pretty text-sm text-dim">
          Simulated in your browser. Both sides run Eternal Monitor&apos;s own frame reassembly code, compiled to WebAssembly from the 0.3.4 and 0.3.6 sources, on the network model from the project&apos;s Wi-Fi test: 60 frames a second, a 150-packet keyframe every half second and on request, 12-packet frames between.
        </figcaption>
      </figure>
    </section>
  );
}
