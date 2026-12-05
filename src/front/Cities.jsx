// src/front/Cities.jsx: the line under the name on the homepage. Boston and
// Seattle with their local times, and between them a short route with a
// packet that runs from one to the other every few seconds.
//
// The times are worked out before the first paint, so what the script shows
// is what the page first drew, and they change on the minute in a slot of
// five tabular figures, so a new minute moves nothing. A screen reader hears
// one sentence, set when the page loads and never announced again; the line
// itself is hidden from it.
//
// Typing a city's region, the region's short form or its airport code
// anywhere outside a field fails over to it: the two swap places, the packet
// runs to it, the times give way to the region names for a moment and a
// label says what happened. Naming the city already first is a ping. The
// order holds for the visit. With reduced motion nothing slides or runs; the
// rest still happens.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CITIES, clockIn, failover, readOrder, spoken, typed, untilNextMinute } from "./clock";

const KEY = "front:first";
const SHOWN = 2200;
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function loadOrder() {
  try {
    return readOrder(window.sessionStorage.getItem(KEY));
  } catch {
    return readOrder(null);
  }
}

function useMinute() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      setNow(new Date());
      timer = setTimeout(tick, untilNextMinute(Date.now()) + 20);
    };
    timer = setTimeout(tick, untilNextMinute(Date.now()) + 20);
    // A tab put away for an hour catches up as soon as it is back.
    const back = () => {
      if (document.visibilityState !== "visible") return;
      clearTimeout(timer);
      tick();
    };
    document.addEventListener("visibilitychange", back);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", back);
    };
  }, []);
  return now;
}

// The packet's runs for the typed easter egg, along the route's 2.5rem less
// its own 3px: to the first city from the second, or there and back.
const END = "calc(2.5rem - 3px) 0";
const RUNS = {
  failover: { frames: [{ translate: END }, { translate: "0 0" }], duration: 450 },
  ping: { frames: [{ translate: END }, { translate: "0 0" }, { translate: END }], duration: 900 },
};

export default function Cities({ className = "" }) {
  const now = useMinute();
  const [order, setOrder] = useState(loadOrder);
  const [said] = useState(() => spoken(order, now));
  // The kind of the moment after a city is named, "failover" or "ping".
  const [moment, setMoment] = useState(null);
  const [label, setLabel] = useState("");
  const cells = useRef({});
  const packet = useRef(null);
  const before = useRef(null);
  const orderNow = useRef(order);
  orderNow.current = order;

  useEffect(() => {
    let buffer = "";
    let timer = 0;
    const key = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      const t = e.target;
      if (t instanceof Element && t.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])")) return;
      const r = typed(buffer, e.key);
      buffer = r.buffer;
      if (!r.city) return;
      const { order: next, kind } = failover(orderNow.current, r.city);
      // Where each city is now, for the slide to start from.
      before.current = Object.fromEntries(Object.entries(cells.current).map(([code, el]) => [code, el?.getBoundingClientRect().left ?? 0]));
      setOrder(next);
      try {
        window.sessionStorage.setItem(KEY, next[0]);
      } catch {
        // Without storage the order holds until the page is left.
      }
      setMoment({ kind });
      if (kind === "failover") setLabel(`failed over to ${CITIES[next[0]].region}`);
      clearTimeout(timer);
      timer = setTimeout(() => setMoment(null), SHOWN);
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      clearTimeout(timer);
    };
  }, []);

  // The swap slides and the packet makes its run.
  useLayoutEffect(() => {
    if (!moment) return;
    const from = before.current;
    before.current = null;
    if (reduced()) return;
    for (const [code, el] of Object.entries(cells.current)) {
      const dx = (from?.[code] ?? 0) - el.getBoundingClientRect().left;
      if (from && Math.abs(dx) > 0.5) el.animate([{ translate: `${dx}px 0` }, { translate: "0 0" }], { duration: 400, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    }
    const p = packet.current;
    const run = RUNS[moment.kind];
    p.classList.add("packet-held");
    p.animate(run.frames, { duration: run.duration, easing: "ease-in-out" }).onfinish = () => p.classList.remove("packet-held");
  }, [moment]);

  const city = (code) => {
    const c = CITIES[code];
    return (
      <span key={code} ref={(el) => (cells.current[code] = el)} data-city={code} className="inline-flex items-baseline gap-1.5">
        <span className="font-display font-semibold tracking-[0.04em] text-bone">{c.code}</span>
        <span className="tabular-nums text-dim">{moment ? c.region : clockIn(c.zone, now)}</span>
      </span>
    );
  };

  return (
    <p className={`text-sm ${className}`}>
      <span className="sr-only">{said}</span>
      <span aria-hidden="true" className="relative inline-flex items-baseline gap-2 whitespace-nowrap sm:gap-3">
        {city(order[0])}
        <span className="route self-center">
          <span ref={packet} className="packet" />
        </span>
        {city(order[1])}
        <span
          className={`failover-label text-dim ${moment?.kind === "failover" ? "is-shown" : ""}`}
          onTransitionEnd={() => !moment && setLabel("")}
        >
          {label}
        </span>
      </span>
    </p>
  );
}
