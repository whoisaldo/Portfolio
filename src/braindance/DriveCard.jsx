// src/braindance/DriveCard.jsx: straight to the car, while it loads and once.
//
// The card stands from the click until the car can be driven: the S4 cut out
// in black on flat orange with white slashes across it, and how far the
// loading has got. The bar only moves when something lands. It counts what
// was still to come when the card went up (a file by its bytes, then the
// city built, then the streets mapped), so a reader whose files are all here
// does not see a bar that starts nearly full and stops.
import React from "react";
import { useBd } from "./store";
import CardArt from "./CardArt";
import { useDriveShare } from "./drive-share";
import { DRIVE_CARD } from "../data/braindance";
import "./drive.css";

export default function DriveCard({ leaving, onLeave }) {
  const { status } = useBd();
  const share = useDriveShare();
  const failed = status === "failed";
  return (
    <div className={`drive-card ${leaving ? "is-leaving" : ""}`} role="status" aria-live="polite">
      <CardArt paint="#ff8a1e" />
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
