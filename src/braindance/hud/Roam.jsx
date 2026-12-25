// src/braindance/hud/Roam.jsx: free roam's corner of the interface.
//
// Two pieces. The way in sits on the timeline's transport row: one button,
// with G beside it, that says what it is doing while the streets are being
// mapped. Once roaming, the timeline gives its place to a strip of ink with
// a torn edge, drawn by the hand that drew the city and the page: the car's
// speed on a slash of paint, its gear, and its revs as a ladder of slabs (the
// simulation's own figures, and nothing else: no power, no stat that is not
// measured), the charge of the Sandevistan as a spine of nine bars that
// empties from the top, the keys that do something here (the controller's,
// while one is in hand), and the way back.
import React, { useEffect, useRef } from "react";
import { bd, useBd } from "../store";
import { LAYERS } from "../layers";
import { LAYER_NAMES } from "../../data/braindance";
import { SLASH, TORN } from "../../lib/hand";
import { SEGMENTS, VERTEBRAE, dash, isRed, revsLit, spineLit } from "../roam/dash";
import { ROAM, nextLight } from "../roam/words";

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

/** Which layer the city is seen in, under the district's name. */
export function Layers({ engineRef }) {
  const { layer: on } = useBd();
  return (
    <div className="bd-roam-layers" role="group" aria-label="Layer">
      {LAYERS.map((layer) => (
        <button
          key={layer}
          type="button"
          className={`bd-layer-${layer} ${on === layer ? "is-on" : ""}`}
          aria-pressed={on === layer}
          onClick={(event) => {
            event.currentTarget.blur();
            engineRef.current?.setLayer(layer);
          }}
        >
          {LAYER_NAMES[layer]}
        </button>
      ))}
    </div>
  );
}

/** The torn edge along the top of a strip. */
export function Torn() {
  return (
    <svg className="bd-torn" viewBox="0 0 1440 16" preserveAspectRatio="none" aria-hidden="true">
      <path d={TORN} />
    </svg>
  );
}

/** The strip that stands where the timeline stood. */
export default function Roam({ engineRef, drive = false }) {
  const state = useBd();
  const speedRef = useRef(null);
  const gearRef = useRef(null);
  const revsRef = useRef(null);
  const spineRef = useRef(null);
  const driving = state.roam === "drive" && !state.roof;
  useEffect(() => {
    let raf = 0;
    let shown = -1;
    let gearShown = "";
    let litShown = -1;
    let spineShown = -1;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      // Metres a second along the car's nose, as the simulation has it.
      const kmh = Math.round(Math.abs(bd.car.speed) * 3.6);
      if (!speedRef.current) return;
      if (kmh !== shown) {
        shown = kmh;
        speedRef.current.textContent = String(kmh).padStart(3, "0");
      }
      // (Over what whoever's job it is will stand for.)
      speedRef.current.classList.toggle("is-over", bd.job.over);
      const roam = engineRef.current?.roam;
      const car = roam?.car;
      if (!car) return;
      const left = spineLit(roam.charge);
      if (left !== spineShown) {
        spineShown = left;
        for (let i = 0; i < VERTEBRAE; i++) spineRef.current.children[i].classList.toggle("is-lit", i >= VERTEBRAE - left);
      }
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
  return (
    <div className="bd-roam" data-bd-ui="">
      <Torn />
      <div className="bd-roam-read" aria-label={driving ? "Speed" : undefined}>
        {driving ? (
          <>
            <span className="bd-roam-dial">
              <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
                <path d={SLASH} fillRule="evenodd" />
              </svg>
              <span className="bd-roam-speed" ref={speedRef}>000</span>
              <span className="bd-roam-unit">{ROAM.unit}</span>
            </span>
            <span className="bd-roam-gear" ref={gearRef} aria-hidden="true">1</span>
            <span className="bd-revs" ref={revsRef} aria-hidden="true">
              {Array.from({ length: SEGMENTS }, (_, i) => (
                <span key={i} className={isRed(i) ? "is-red" : ""} style={{ height: 12 + i * 2.6 }} />
              ))}
            </span>
            <span className="bd-spine" ref={spineRef} aria-hidden="true">
              {Array.from({ length: VERTEBRAE }, (_, i) => (
                <span key={i} />
              ))}
            </span>
          </>
        ) : (
          <span className="bd-roam-foot">{state.roof === "court" ? ROAM.atCourt : state.roof === "call" ? ROAM.atCall : state.roof ? ROAM.onRoof : ROAM.walk}</span>
        )}
      </div>
      {!state.settings.keys ? null : state.roof ? (
        <div className="bd-roam-keys">
          {!state.pad && <Keys keys={[state.locked ? "Mouse" : "Drag"]} what={ROAM.drag} />}
          {!state.pad && <Keys keys={["L"]} what={ROAM.light[nextLight(state.light)]} />}
          <Keys keys={[state.pad ? "↓" : "T"]} what={typeof state.roof === "string" ? ROAM.skip : ROAM.down} />
        </div>
      ) : (
      <div className="bd-roam-keys">
        {state.pad ? (
          driving ? (
            <>
              <Keys keys={["RT"]} what="Drive" />
              <Keys keys={["LT"]} what="Brake" />
              <Keys keys={["A"]} what="Handbrake" />
              <Keys keys={["LB"]} what={ROAM.implant} />
            </>
          ) : (
            <>
              <Keys keys={["LS"]} what="Walk" />
              <Keys keys={["LB"]} what="Run" />
            </>
          )
        ) : (
          <>
            <Keys keys={["W", "A", "S", "D"]} what={driving ? "Drive" : "Walk"} />
            {driving && <Keys keys={["Space"]} what="Drift" />}
            <Keys keys={["Shift"]} what={driving ? ROAM.implant : "Run"} />
            {driving && state.capri && <Keys keys={["V"]} what={ROAM.capri} />}
          </>
        )}
        {state.room?.light && <Keys keys={[state.pad ? "A" : "Space"]} what={ROAM.jump} />}
        {state.room && <Keys keys={[state.pad ? "X" : "E"]} what={ROAM.hold} />}
        {state.prompt && !state.room && <Keys keys={[state.pad ? "B" : "F"]} what={{ in: ROAM.getIn, far: ROAM.getInFar, stop: ROAM.stopping, none: ROAM.noRoom }[state.prompt] ?? ROAM.getOut} />}
        {driving && <Keys keys={[state.pad ? "↑" : "C"]} what={ROAM.camera} />}
        {!state.room && <Keys keys={[state.pad ? "View" : "Tab"]} what={ROAM.map} />}
        {/* (The rest of them are in the menu.) */}
      </div>
      )}
      <div className="bd-roam-side">
        {/* (Whoever came to drive has no recording to go back to.) */}
        <button
          type="button"
          className="bd-roam-in bd-roam-out"
          onClick={(event) => {
            event.currentTarget.blur();
            if (drive) engineRef.current?.roam?.openMenu();
            else engineRef.current?.setRoam(false);
          }}
        >
          <kbd>{drive ? (state.pad ? "≡" : "Esc") : "G"}</kbd>
          <span>{drive ? ROAM.menu : ROAM.leave}</span>
        </button>
      </div>
    </div>
  );
}
