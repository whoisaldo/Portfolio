// src/braindance/drive-share.js: how far a drive's loading has got, for its card
// (DriveCard.jsx) and the play menu (hud/Menu.jsx).
import { useState } from "react";
import { LOAD_STEPS, useBytes, useLoaded } from "../world/progress";
import { useBd } from "./store";

// What each file weighs, in kB, until its download says (hud/Loading.jsx),
// and the two steps after them as the kB they take about as long as.
const KB = { code: 440, city: 3400, car: 2040, holo: 150, ads: 230, koi: 80 };
const BUILD = 2600;
const MAP = 600;

/** How much of what a drive needs is here, 0 to 1. */
export function useDriveShare() {
  const loaded = useLoaded();
  const bytes = useBytes();
  const { progress, roam, roamLoading } = useBd();
  const [had] = useState(() => new Set(loaded));
  const files = LOAD_STEPS.filter((key) => !had.has(key)).map((key) => {
    const b = bytes[key];
    return [b ? b[1] / 1024 : KB[key], loaded.includes(key) ? 1 : b ? Math.min(0.98, b[0] / b[1]) : 0];
  });
  const steps = [...files, [BUILD, progress >= 1 ? 1 : progress >= 0.85 ? 0.5 : 0], [MAP, roam !== "off" ? 1 : roamLoading ?? 0]];
  return steps.reduce((a, [kb, part]) => a + kb * part, 0) / steps.reduce((a, [kb]) => a + kb, 0);
}
