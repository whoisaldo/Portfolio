// Playground's title screen is also its loading screen. An early click
// unlocks Web Audio immediately, then waits once for the live camera.
// Skip, a failed build, or a stalled connection always lets the visitor in.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { ArrowUpRight, ChevronsRight, FastForward, ScanEye, Volume2, VolumeX } from "lucide-react";
import { useFocusTrap, useMediaQuery, usePrefersReducedMotion } from "../hooks";
import { atPlayground } from "../data/site";
import { profile } from "../data/profile";
import { setSoundEnabled, soundEnabled, unlockAudio } from "../lib/audio";
import { prefetchTrack, startAmbient, stopAmbient } from "../lib/ambient";
import { prefetchWorld } from "../world/load";
import { coverWorld, getWorld, stage, useStage } from "../world/stage";
import { LOAD_STEPS, useBytes, useLoaded } from "../world/progress";
import { backFromWork, DOOR_OPEN, introModeForThisLoad, markIntroSeen, setIntroDone, startIntro } from "../lib/intro";
import { CRUISE_GAIN, DROP, LEAVE_SECONDS, REVEAL, startOfCut } from "../lib/cues";
import { useEnv } from "../lib/env";
import { hasGpuAcceleration } from "../lib/gpu";
import { track } from "../lib/beacon";
import { jumpToY } from "../lib/scroll";
import { GpuNoticeShort } from "./GpuNotice";
import NightPoster from "./intro/NightPoster";
import lucyPortrait from "../assets/Intro/lucy-portrait.webp";
import lucy from "../assets/Intro/lucy.webp";
import davidPortrait from "../assets/Intro/david-portrait.webp";
import david from "../assets/Intro/david.webp";
import lettering from "../assets/Intro/night-title.webp";
import "./intro/entrance.css";

const MAX_WAIT = 9000;
const loading = () => document.documentElement.dataset.world === "on" && stage.status === "loading";

// Only this small part of the door rerenders as bytes arrive. Reserve a
// share for shader compilation, which can outlast the actual downloads.
function LoadMeter() {
  const done = useLoaded();
  const bytes = useBytes();
  const kb = { code: 440, city: 1600, car: 2040, holo: 150, ads: 230, koi: 80, moon: 70, voxel: 80 };
  let loaded = 0;
  let total = 1050;
  for (const key of LOAD_STEPS) {
    const b = bytes[key];
    const size = b ? b[1] / 1024 : kb[key];
    total += size;
    loaded += done.includes(key) ? size : b ? Math.min(0.98, b[0] / b[1]) * size : 0;
  }
  const percent = Math.floor(100 * loaded / total);
  return (
    <div className="entrance-load" role="progressbar" aria-label="Loading Night City" aria-valuenow={percent}>
      <span style={{ transform: `scaleX(${loaded / total})` }} />
    </div>
  );
}

function TitleScreen({ mode, onEnter }) {
  const panel = useRef(null);
  const navigate = useNavigate();
  const [keyboard, setKeyboard] = useState(false);
  const [sound, setSound] = useState(soundEnabled);
  const [waiting, setWaiting] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const audio = useRef(null);
  const through = useRef(false);
  const { status } = useStage();
  const desktop = useMediaQuery("(pointer: fine) and (min-width: 900px)");
  const accelerated = hasGpuAcceleration();
  const env = useEnv();
  const live = accelerated && env.world && status !== "failed";
  const seconds = Math.round(REVEAL - startOfCut(live ? mode : "short"));

  useFocusTrap(panel, true, () => navigate("/"), { isolate: true });
  useEffect(() => {
    document.documentElement.dataset.gated = "true";
    coverWorld("door", true);
    prefetchWorld();
    return () => {
      delete document.documentElement.dataset.gated;
      coverWorld("door", false);
    };
  }, []);
  useEffect(() => {
    if (mode !== "off" && status === "ready") getWorld()?.prepareIntro();
  }, [mode, status]);
  // Warm only the first close-up for the chosen cut. In the encore
  // David arrives less than half a second after the click.
  useEffect(() => {
    if (mode === "off") return;
    const encore = mode === "short" && live;
    for (const src of encore ? [david, davidPortrait] : [lucy, lucyPortrait]) {
      const image = new Image();
      image.src = src;
      image.decode?.().catch(() => {});
    }
  }, [mode, live]);
  useEffect(() => {
    if (sound) prefetchTrack();
  }, [sound]);

  const enter = useCallback((skip) => {
    if (through.current) return;
    if (sound) audio.current ??= unlockAudio();
    if (!skip && mode !== "off" && loading() && !timedOut) {
      setWaiting(true);
      return;
    }
    through.current = true;
    setSoundEnabled(sound);
    track("door", sound ? "sound" : "silent");
    onEnter();
    if (skip || mode === "off") {
      if (skip) markIntroSeen();
      setIntroDone(true);
      if (sound) audio.current?.then((ok) => {
        if (ok && atPlayground(window.location.pathname) && !document.documentElement.dataset.gated && soundEnabled()) {
          startAmbient({ offset: DROP, gain: CRUISE_GAIN });
        }
      });
      return;
    }
    setIntroDone(false);
    startIntro({ mode, withSound: sound, audio: audio.current });
  }, [sound, mode, timedOut, onEnter]);

  useEffect(() => {
    if (!waiting) return;
    const id = window.setTimeout(() => setTimedOut(true), MAX_WAIT);
    return () => window.clearTimeout(id);
  }, [waiting]);

  useEffect(() => {
    if (waiting && (status !== "loading" || timedOut || mode === "off")) enter(false);
  }, [waiting, status, timedOut, mode, enter]);

  return (
    <div
      className={`entrance${waiting ? " is-waiting" : ""}${keyboard ? " is-keyboard" : ""}`}
      onKeyDown={(event) => { if (event.key === "Tab") setKeyboard(true); }}
      onPointerDown={() => setKeyboard(false)}
      ref={panel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="night-title"
      data-intro-layer=""
      data-lenis-prevent=""
    >
      <NightPoster rain={accelerated} />
      <div className="entrance-frame">
        <div className="entrance-top">
          <span className="entrance-by"><img src="/favicon.svg" alt="" width="36" height="36" />{profile.name}</span>
          <Link className="entrance-link entrance-back" to="/" aria-label="Back to portfolio">
            <span>Back to portfolio</span>
            <ArrowUpRight aria-hidden="true" />
          </Link>
        </div>
        <div className="entrance-main">
          <h1 className="entrance-title" id="night-title">
            <img src={lettering} alt="Night City" width="960" height="640" fetchPriority="high" />
            <span>Playground</span>
          </h1>
          <div className="entrance-actions">
            <button
              type="button"
              className="entrance-start"
              onClick={() => { if (!waiting) enter(false); }}
              aria-disabled={waiting}
              aria-describedby="entrance-description"
              data-autofocus=""
            >
              <span aria-live="polite">{waiting ? "Loading city" : "Enter city"}</span>
              <ChevronsRight aria-hidden="true" />
            </button>
            <span id="entrance-description" className="sr-only">
              {mode === "off" ? "Open the interactive portfolio." : `Play the ${seconds}-second Cyberpunk: Edgerunners fan film.`}
              {sound ? " Sound is on." : " Sound is off."}
            </span>
            <button
              type="button"
              className="entrance-link entrance-sound"
              onClick={() => {
                if (!sound && waiting) audio.current = unlockAudio();
                setSound(!sound);
              }}
              aria-label="Sound"
              aria-pressed={sound}
            >
              {sound ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
              Sound {sound ? "on" : "off"}
            </button>
          </div>
        </div>
        <div className="entrance-foot">
          {!accelerated ? <GpuNoticeShort /> : desktop && (
            <Link
              to="/braindance"
              state={{ jack: true }}
              onClick={() => unlockAudio()}
              className="entrance-link entrance-bd"
              aria-label="Braindance, a four-minute interactive tour of the city"
            >
              <ScanEye aria-hidden="true" /> Braindance <ArrowUpRight aria-hidden="true" />
            </Link>
          )}
          {mode !== "off" && (
            <button type="button" className="entrance-link entrance-skip" onClick={() => enter(true)}>
              Skip intro <span>{seconds}s</span> <FastForward aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      {status === "loading" && <LoadMeter />}
    </div>
  );
}

export default function EntryGate() {
  const location = useLocation();
  const navigation = useNavigationType();
  const [back] = useState(() => Boolean(backFromWork(location.key, navigation)));
  const [open, setOpen] = useState(!back);
  const [mode, setMode] = useState(() => introModeForThisLoad(location.state?.door));
  const reduced = usePrefersReducedMotion();
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onDoor = () => {
      stopAmbient({ fade: LEAVE_SECONDS });
      setIntroDone(false);
      setMode("full");
      setOpen(true);
      jumpToY(0);
    };
    window.addEventListener(DOOR_OPEN, onDoor);
    return () => window.removeEventListener(DOOR_OPEN, onDoor);
  }, []);

  // Back from a work page restores the reader's position and sound without
  // playing the intro again. Some browsers still need a fresh gesture.
  useEffect(() => {
    if (!back || open || !soundEnabled()) return;
    let alive = true;
    const play = () => unlockAudio().then((ok) => {
      if (ok && alive && soundEnabled()) startAmbient({ offset: DROP, gain: CRUISE_GAIN });
      return ok;
    });
    const types = ["pointerdown", "keydown", "touchstart"];
    const remove = () => types.forEach((type) => document.removeEventListener(type, wake, true));
    const wake = () => { remove(); play(); };
    play().then((ok) => {
      if (!ok && alive) types.forEach((type) => document.addEventListener(type, wake, { passive: true, capture: true }));
    });
    return () => { alive = false; remove(); };
  }, [back, open]);

  return open ? <TitleScreen mode={reduced ? "off" : mode} onEnter={close} /> : null;
}
