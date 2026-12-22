// src/braindance/DriveCard.jsx: straight to the car, while it loads and once.
//
// The card stands from the click until the car can be driven: the S4 cut out
// in black on flat orange with white slashes across it, and how far the
// loading has got. The bar only moves when something lands. It counts what
// was still to come when the card went up (a file by its bytes, then the
// city built, then the streets mapped), so a reader whose files are all here
// does not see a bar that starts nearly full and stops.
//
// DriveKeys is the note on the keys as the wheel is handed over. It goes
// when the car is moving.
import React, { useEffect, useRef, useState } from "react";
import { LOAD_STEPS, useBytes, useLoaded } from "../world/progress";
import { bd, useBd } from "./store";
import { CAR } from "./car-figure";
import { DRIVE_CARD } from "../data/braindance";
import "./drive.css";

// What each file weighs, in kB, until its download says (hud/Loading.jsx),
// and the two steps after them as the kB they take about as long as.
const KB = { code: 440, city: 3400, car: 2040, holo: 150, ads: 230, koi: 80 };
const BUILD = 2600;
const MAP = 600;

const SLASHES = "M-140 520L1090 -96L1140 -82L330 332L250 366L-140 562ZM420 330L1100 -8L1112 14L620 262ZM-140 606L560 262L566 276L120 498L-140 628ZM700 452L1120 236L1120 262L760 446ZM-140 168L300 -58L306 -46L-140 190Z";

export default function DriveCard({ leaving, onLeave }) {
  const loaded = useLoaded();
  const bytes = useBytes();
  const { status, progress, roam, roamLoading } = useBd();
  const [had] = useState(() => new Set(loaded));
  const files = LOAD_STEPS.filter((key) => !had.has(key)).map((key) => {
    const b = bytes[key];
    return [b ? b[1] / 1024 : KB[key], loaded.includes(key) ? 1 : b ? Math.min(0.98, b[0] / b[1]) : 0];
  });
  const steps = [...files, [BUILD, progress >= 1 ? 1 : progress >= 0.85 ? 0.5 : 0], [MAP, roam !== "off" ? 1 : roamLoading ?? 0]];
  const share = steps.reduce((a, [kb, part]) => a + kb * part, 0) / steps.reduce((a, [kb]) => a + kb, 0);
  const failed = status === "failed";
  return (
    <div className={`drive-card ${leaving ? "is-leaving" : ""}`} role="status" aria-live="polite">
      <svg className="drive-card-art" viewBox="-60 -110 1120 630" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d={SLASHES} fill="#fff" />
        <g>
          <path d={CAR.body} fill="#04050f" />
          <path d={CAR.glass} fill="#ff8a1e" />
          <path d={CAR.lit + CAR.lamp} fill="#fff" fillRule="evenodd" />
        </g>
      </svg>
      <div className="drive-card-foot">
        <p className="drive-card-title">{failed ? DRIVE_CARD.failed : DRIVE_CARD.title}</p>
        {!failed && (
          <div className="drive-card-bar" role="progressbar" aria-label={DRIVE_CARD.loading} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)}>
            <span style={{ transform: `scaleX(${share})` }} />
          </div>
        )}
        <button type="button" className="drive-card-back" onClick={onLeave}>
          <kbd>Esc</kbd> {DRIVE_CARD.back}
        </button>
      </div>
    </div>
  );
}

export function DriveKeys({ onLeave }) {
  const [moving, setMoving] = useState(false);
  const since = useRef(0);
  useEffect(() => {
    const timer = window.setInterval(() => {
      since.current = Math.abs(bd.car.speed) > 3 ? since.current + 1 : 0;
      if (since.current >= 10) setMoving(true);
    }, 200);
    return () => window.clearInterval(timer);
  }, []);
  if (moving) return null;
  return (
    <div className="drive-keys" data-bd-ui="">
      {DRIVE_CARD.keys.map(({ keys, what }) => (
        <p key={what}>
          {keys.map((k) => <kbd key={k}>{k}</kbd>)}
          <span>{what}</span>
        </p>
      ))}
      <button type="button" onClick={onLeave}>
        <kbd>Esc</kbd>
        <span>{DRIVE_CARD.back}</span>
      </button>
    </div>
  );
}
