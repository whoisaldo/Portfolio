// src/hooks/useSoundToggle.js: the page's sound switch, for the two places it
// is drawn: the corner control (components/Chrome.jsx) and, on a phone, the
// header (components/Navbar.jsx). The preference in lib/audio.js is the one
// source of truth, and every change to it is announced as `aly:sound`, so
// both follow each other, the door, the film and the console.
import { useEffect, useState } from "react";
import { setSoundEnabled, soundEnabled, unlockAudio } from "../lib/audio";
import { startAmbient, stopAmbient } from "../lib/ambient";
import { CRUISE_GAIN, DROP } from "../lib/cues";

export function useSoundToggle() {
  const [sound, setSound] = useState(() => soundEnabled());

  useEffect(() => {
    const onSound = (e) => {
      if (typeof e.detail?.on === "boolean") setSound(e.detail.on);
    };
    window.addEventListener("aly:sound", onSound);
    return () => window.removeEventListener("aly:sound", onSound);
  }, []);

  // Toggle the soundtrack at the drop without replaying the film.
  const toggleSound = async () => {
    const next = !sound;
    setSound(next);
    setSoundEnabled(next);
    if (next) {
      await unlockAudio();
      startAmbient({ offset: DROP, gain: CRUISE_GAIN });
    } else {
      stopAmbient();
    }
  };

  return [sound, toggleSound];
}
