// src/braindance/hud/Roam.jsx: free roam's corner of the interface.
//
// Two pieces. The way in sits on the timeline's transport row: one button,
// with G beside it, that says what it is doing while the streets are being
// mapped. Once roaming, the timeline gives its place to a bar in the same
// ink: the car's speed, gear and revs (the simulation's own figures, and
// nothing else: no power, no stat that is not measured), the keys that do
// something here (the controller's, while one is in hand), the layers, and
// the way back. On a touch screen the keys are buttons instead, and the
// controls themselves are on the glass (Touch.jsx).
import React, { useEffect, useRef } from "react";
import { bd, useBd } from "../store";
import { LAYERS } from "../layers";
import { LAYER_NAMES } from "../../data/braindance";
import { ROAM } from "../roam/words";
import { SEGMENTS, dash, isRed, revsLit } from "../roam/dash";
import { useMediaQuery } from "../../hooks";
import Touch from "./Touch";

/** The way in, on the timeline. */
export function RoamButton({ engineRef }) {
  const state = useBd();
  const loading = state.roamLoading !== null;
  return (
    <button
      type="button"
      className={`bd-roam-in ${loading ? "is-loading" : ""}`}
      title={ROAM.enterTitle}
      aria-busy={loading}
      onClick={(event) => {
        // Left in focus it would take the brake's Space for a click.
        event.currentTarget.blur();
        engineRef.current?.setRoam();
      }}
    >
      <kbd>G</kbd>
      <span>{loading ? `${ROAM.loading} ${Math.round(state.roamLoading * 100)}%` : ROAM.enter}</span>
    </button>
  );
}

function Keys({ keys, what }) {
  return (
    <span className="bd-roam-key">
      {keys.map((k) => (
        <kbd key={k}>{k}</kbd>
      ))}
      <span>{what}</span>
    </span>
  );
}

/** The bar that stands where the timeline stood. */
export default function Roam({ engineRef }) {
  const state = useBd();
  const speedRef = useRef(null);
  const gearRef = useRef(null);
  const revsRef = useRef(null);
  const touch = useMediaQuery("(pointer: coarse)");
  const driving = state.roam === "drive";
  useEffect(() => {
    let raf = 0;
    let shown = -1;
    let gearShown = "";
    let litShown = -1;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      // Metres a second along the car's nose, as the simulation has it.
      const kmh = Math.round(Math.abs(bd.car.speed) * 3.6);
      if (!speedRef.current) return;
      if (kmh !== shown) {
        shown = kmh;
        speedRef.current.textContent = String(kmh).padStart(3, "0");
      }
      const car = engineRef.current?.roam?.car;
      if (!car) return;
      const { gear, rpm } = dash(car);
      if (gear !== gearShown) {
        gearShown = gear;
        gearRef.current.textContent = gear;
        gearRef.current.classList.toggle("is-back", gear === ROAM.reverse);
      }
      const lit = revsLit(rpm);
      if (lit !== litShown) {
        litShown = lit;
        for (let i = 0; i < SEGMENTS; i++) revsRef.current.children[i].classList.toggle("is-lit", i < lit);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // (Out of the car and back in, the figures are new elements.)
  }, [engineRef, driving]);
  const e = engineRef.current;
  return (
    <>
      {touch && <Touch engineRef={engineRef} driving={driving} />}
      <div className="bd-timeline bd-roam" data-bd-ui="">
        <div className="bd-roam-read" aria-label={driving ? "Speed" : undefined}>
          {driving ? (
            <>
              <span className="bd-roam-speed" ref={speedRef}>000</span>
              <span className="bd-roam-unit">{ROAM.unit}</span>
              <span className="bd-roam-gear" ref={gearRef} aria-hidden="true">1</span>
              <span className="bd-revs" ref={revsRef} aria-hidden="true">
                {Array.from({ length: SEGMENTS }, (_, i) => (
                  <span key={i} className={isRed(i) ? "is-red" : ""} />
                ))}
              </span>
            </>
          ) : (
            <span className="bd-roam-foot">{ROAM.walk}</span>
          )}
        </div>
        {!touch && (
          <div className="bd-roam-keys">
            {state.pad ? (
              driving ? (
                <>
                  <Keys keys={["RT"]} what="Drive" />
                  <Keys keys={["LT"]} what="Brake" />
                  <Keys keys={["A"]} what="Handbrake" />
                </>
              ) : <Keys keys={["LS"]} what="Walk" />
            ) : (
              <>
                <Keys keys={["W", "A", "S", "D"]} what={driving ? "Drive" : "Walk"} />
                {driving ? <Keys keys={["Space"]} what="Brake" /> : <Keys keys={["Shift"]} what="Run" />}
              </>
            )}
            {state.prompt && <Keys keys={[state.pad ? "B" : "F"]} what={{ in: ROAM.getIn, far: ROAM.getInFar, stop: ROAM.stopping, none: ROAM.noRoom }[state.prompt] ?? ROAM.getOut} />}
            <Keys keys={[state.pad ? "Y" : "R"]} what={ROAM.reset} />
            {!driving && !state.pad && <span className="bd-roam-key bd-dim">{state.locked ? ROAM.unlock : ROAM.look}</span>}
          </div>
        )}
        <div className="bd-roam-side">
          <div className="bd-roam-layers" role="group" aria-label="Layer">
            {LAYERS.map((layer) => (
              <button
                key={layer}
                type="button"
                className={`bd-track-name bd-name-${layer} ${state.layer === layer ? "is-on" : ""}`}
                aria-pressed={state.layer === layer}
                onClick={(event) => {
                  event.currentTarget.blur();
                  e?.setLayer(layer);
                }}
              >
                <span className="bd-dot" aria-hidden="true" />
                {LAYER_NAMES[layer]}
              </button>
            ))}
          </div>
          {touch && (
            <>
              <button type="button" className="bd-roam-in" disabled={state.prompt === "far"} onClick={() => e?.roam?.toggleCar()}>
                {{ in: ROAM.inShort, far: ROAM.inShort, stop: ROAM.stoppingShort, none: ROAM.noRoomShort }[state.prompt] ?? ROAM.outShort}
              </button>
              <button type="button" className="bd-roam-in" onClick={() => e?.roam?.reset()}>{ROAM.resetShort}</button>
            </>
          )}
          <button
            type="button"
            className="bd-roam-in bd-roam-out"
            onClick={(event) => {
              event.currentTarget.blur();
              e?.setRoam(false);
            }}
          >
            <kbd>G</kbd>
            <span>{touch ? ROAM.leaveShort : ROAM.leave}</span>
          </button>
        </div>
      </div>
    </>
  );
}
