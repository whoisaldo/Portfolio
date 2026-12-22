// src/braindance/hud/Touch.jsx: free roam's controls on the glass.
//
// A phone has no keys, so it gets a wheel and three pedals: the left half of
// the screen, low down, steers from wherever the thumb lands, and gas, brake
// and handbrake sit under the right thumb. On foot the left half walks.
// Every finger is its own pointer, held to the control it came down on, so
// steering with one thumb and braking with the other is two of them at once,
// and a drag anywhere else is still the city's (src/braindance/controls.js).
// What they hold goes to roam.analog(); nothing here renders again while it
// is driven.
import React, { useEffect, useRef } from "react";
import { set } from "../store";
import { touchSteer, touchWalk } from "../roam/analog";
import { ROAM } from "../roam/words";

// An outline with the bar's two cut corners, w by h.
function Cut({ w, h, cut = 14 }) {
  const e = 0.75; // half the line
  const points = [[cut, e], [w - e, e], [w - e, h - cut], [w - cut, h - e], [e, h - e], [e, cut]];
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <polygon points={points.join(" ")} />
    </svg>
  );
}

export default function Touch({ engineRef, driving }) {
  const root = useRef(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    // Each finger down on a control: which, its element, where it landed.
    const fingers = new Map();
    const tell = () => {
      const out = { throttle: 0, brake: 0, steer: 0, hand: false };
      for (const f of fingers.values()) {
        if (f.what === "gas") out.throttle = 1;
        else if (f.what === "brake") out.brake = 1;
        else if (f.what === "hand") out.hand = true;
        else if (driving) out.steer = touchSteer(f.dx);
        else Object.assign(out, touchWalk(f.dx, f.dy));
      }
      engineRef.current?.roam?.analog(out);
    };
    const down = (event) => {
      const node = event.target.closest("[data-touch]");
      const what = node?.dataset.touch;
      if (!what || [...fingers.values()].some((f) => f.what === what)) return;
      event.preventDefault();
      node.setPointerCapture?.(event.pointerId);
      node.classList.add("is-held");
      if (what === "wheel") {
        const r = node.getBoundingClientRect();
        node.style.setProperty("--x", `${event.clientX - r.left}px`);
        node.style.setProperty("--y", `${event.clientY - r.top}px`);
      }
      fingers.set(event.pointerId, { what, node, x: event.clientX, y: event.clientY, dx: 0, dy: 0 });
      set({ pad: false });
      tell();
    };
    const move = (event) => {
      const f = fingers.get(event.pointerId);
      if (f?.what !== "wheel") return;
      f.dx = event.clientX - f.x;
      f.dy = event.clientY - f.y;
      f.node.style.setProperty("--dx", `${(-touchSteer(f.dx) * 90).toFixed(1)}px`);
      f.node.style.setProperty("--dy", `${driving ? 0 : (-touchSteer(f.dy) * 90).toFixed(1)}px`);
      tell();
    };
    const lift = (f) => {
      f.node.classList.remove("is-held");
      for (const name of ["--x", "--y", "--dx", "--dy"]) f.node.style.removeProperty(name);
    };
    const up = (event) => {
      const f = fingers.get(event.pointerId);
      if (!f) return;
      fingers.delete(event.pointerId);
      lift(f);
      tell();
    };
    const drop = () => {
      if (!fingers.size) return;
      fingers.forEach(lift);
      fingers.clear();
      tell();
    };
    // The browser's own idea of a held or doubled touch (a menu, a loupe, a
    // zoom) is not wanted here.
    const mine = (event) => event.cancelable && event.preventDefault();
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("touchstart", mine, { passive: false });
    el.addEventListener("contextmenu", mine);
    window.addEventListener("blur", drop);
    return () => {
      drop();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("touchstart", mine);
      el.removeEventListener("contextmenu", mine);
      window.removeEventListener("blur", drop);
    };
  }, [engineRef, driving]);

  return (
    <div className="bd-touch" ref={root} aria-hidden="true">
      <div className="bd-wheel" data-touch="wheel" data-bd-ui="">
        <div className="bd-wheel-at">
          <Cut w={180} h={56} />
          <span className="bd-wheel-thumb" />
          <span className="bd-touch-label">{driving ? ROAM.steer : ROAM.feet}</span>
        </div>
      </div>
      {driving && (
        <>
          <div className="bd-pedal bd-pedal-gas" data-touch="gas" data-bd-ui="">
            <Cut w={96} h={150} />
            <span className="bd-touch-label">{ROAM.gas}</span>
          </div>
          <div className="bd-pedal bd-pedal-brake" data-touch="brake" data-bd-ui="">
            <Cut w={72} h={96} />
            <span className="bd-touch-label">{ROAM.brake}</span>
          </div>
          <div className="bd-pedal bd-pedal-hand" data-touch="hand" data-bd-ui="">
            <svg width="64" height="64" viewBox="0 0 64 64">
              <circle cx="32" cy="32" r="31.25" />
            </svg>
            <span className="bd-touch-label">{ROAM.hand}</span>
          </div>
        </>
      )}
    </div>
  );
}
