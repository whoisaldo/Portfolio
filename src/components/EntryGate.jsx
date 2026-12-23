// Playground's title screen is also its loading screen. An early click
// unlocks Web Audio immediately, then waits once for the live camera.
// Skip, a failed build, or a stalled connection always lets the visitor in.
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { ArrowUpRight, ChevronsRight, FastForward, Play, ScanEye, Volume2, VolumeX } from "lucide-react";
import { useFocusTrap, useMediaQuery, usePrefersReducedMotion } from "../hooks";
import { PLAY, atPlayground } from "../data/site";
import { profile } from "../data/profile";
import { setSoundEnabled, soundEnabled, unlockAudio } from "../lib/audio";
import { prefetchTrack, startAmbient, stopAmbient } from "../lib/ambient";
import { prepareIntroSfx } from "../lib/intro-sfx";
import { deferWorldBoot, prefetchWorld, releaseWorldBoot, waitWorldBoot } from "../world/load";
import { coverWorld, getWorld, heavyDrawn, stage, useStage } from "../world/stage";
import { LOAD_STEPS, useBytes, useLoaded } from "../world/progress";
import { backFromWork, DOOR_OPEN, introModeForThisLoad, markIntroSeen, setIntroDone, startIntro } from "../lib/intro";
import { CRUISE_GAIN, DROP, LEAVE_SECONDS, REVEAL, startOfCut } from "../lib/cues";
import { useEnv } from "../lib/env";
import { hasGpuAcceleration } from "../lib/gpu";
import { track } from "../lib/beacon";
import { jumpToY } from "../lib/scroll";
import { GpuNoticeShort } from "./GpuNotice";
import NightPoster from "./intro/NightPoster";
import { loadCels } from "./intro/cels";
import { drawnName } from "./intro/rail";
import lettering from "../assets/Intro/night-title.svg";
import "./intro/entrance.css";

const MAX_WAIT = 9000;
const MAX_OPENING_WAIT = 1400;
const MAX_HEAVY_WAIT = 2200; // (a first visit's, clicked through in its first seconds)
const loading = () => document.documentElement.dataset.world === "on" && stage.status === "loading";

// Only this small part of the door rerenders as bytes arrive. Reserve a
// share for shader compilation, which can outlast the actual downloads.
function LoadMeter() {
  const done = useLoaded();
  const bytes = useBytes();
  const kb = { code: 440, city: 1600, car: 806, holo: 150, ads: 230, koi: 80 };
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
  const cels = useRef(null);
  const brake = useRef(false);
  const drawn = useRef(null);
  const { status } = useStage();
  const desktop = useMediaQuery("(pointer: fine) and (min-width: 900px)");
  const accelerated = hasGpuAcceleration();
  const env = useEnv();
  const live = accelerated && env.world && status !== "failed";
  const seconds = Math.round(REVEAL - startOfCut(mode));

  useFocusTrap(panel, true, () => navigate("/"), { isolate: true });
  useLayoutEffect(() => {
    document.documentElement.dataset.gated = "true";
    coverWorld("door", true);
    if (mode === "full") {
      cels.current ??= loadCels();
      cels.current.prepare(mode, !live);
      const audioP = sound ? prefetchTrack() : Promise.resolve(null);
      // Give rails, ncart, and the 664 KB intro audio stem first claim on a
      // slow connection (capped at 3.2s; ~40ms on Wi-Fi) before 3D chunks start.
      deferWorldBoot(Promise.allSettled([cels.current.waitOpening(1800), audioP]), 3200);
    } else {
      releaseWorldBoot();
    }
    return () => {
      delete document.documentElement.dataset.gated;
      coverWorld("door", false);
      if (!through.current) {
        // (Not to be picked up again: development mounts this twice.)
        cels.current?.cancel?.();
        cels.current = null;
      }
      if (!through.current || mode !== "full") releaseWorldBoot();
    };
    // Initial mode setup on title mount; toggling sound or live status updates separately.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);
  useEffect(() => {
    let alive = true;
    waitWorldBoot().then(() => {
      if (alive) prefetchWorld();
    });
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    if (mode !== "off" && status === "ready") getWorld()?.prepareIntro();
  }, [mode, status]);
  useEffect(() => {
    if (mode === "off") return;
    cels.current ??= loadCels();
    cels.current.prepare(mode, !live);
  }, [mode, live]);
  useEffect(() => {
    if (sound) prefetchTrack();
  }, [sound]);
  // The film's sound, as far as it can be made before anybody has asked to
  // hear it.
  useEffect(() => {
    if (!sound || mode === "off") return;
    const id = window.setTimeout(prepareIntroSfx, 1500);
    return () => window.clearTimeout(id);
  }, [sound, mode]);
  // The name as a picture, for its going to pieces: once it stands still.
  useEffect(() => {
    if (mode !== "full") return;
    const id = window.setTimeout(() => {
      const name = panel.current?.querySelector(".entrance-title img");
      if (!name?.naturalWidth || !name.clientWidth) return;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      drawn.current = drawnName(name, name.clientWidth * scale, name.clientHeight * scale);
    }, 900);
    return () => window.clearTimeout(id);
  }, [mode]);

  const launch = useCallback((skip) => {
    if (through.current) return;
    through.current = true;
    setSoundEnabled(sound);
    track("door", sound ? "sound" : "silent");
    if (skip || mode !== "full") releaseWorldBoot();
    onEnter(skip || mode === "off" || mode === "short");
    if (skip || mode === "off") {
      cels.current?.cancel?.();
      if (skip) markIntroSeen();
      setIntroDone(true);
      if (sound) audio.current?.then((ok) => {
        if (ok && atPlayground(window.location.pathname) && !document.documentElement.dataset.gated && soundEnabled()) {
          startAmbient({ offset: DROP, gain: CRUISE_GAIN, intro: true });
        }
      });
      return;
    }
    setIntroDone(false);
    // The name goes at the lens as the lens goes in (intro/rail.js).
    const name = panel.current?.querySelector(".entrance-title img");
    const box = name?.getBoundingClientRect();
    startIntro({ mode, withSound: sound, audio: audio.current, cels: cels.current, mark: box?.width ? { image: name, drawn: drawn.current, x: box.x, y: box.y, w: box.width, h: box.height } : null });
  }, [sound, mode, onEnter]);

  const enter = useCallback((skip) => {
    if (through.current) return;
    if (sound) audio.current ??= unlockAudio();
    // The full cut has 24 seconds of 2D manga before WebGL appears at CITY_IN.
    // Never hold the visitor on the door waiting for WebGL; only ensure the
    // opening train cels have landed (bounded to 1.4s), and that the graphics
    // card is not in the middle of what would stop the film for a second. The short cut begins
    // directly on the live boulevard so it still waits for the 3D scene.
    if (!skip && mode === "full") {
      cels.current ??= loadCels();
      if (!cels.current.hasOpening() || stage.heavy === "drawing") {
        setWaiting(true);
        Promise.all([cels.current.waitOpening(MAX_OPENING_WAIT), heavyDrawn(MAX_HEAVY_WAIT)]).then(() => launch(false));
        return;
      }
      launch(false);
      return;
    }
    if (!skip && mode === "short" && loading() && !timedOut) {
      setWaiting(true);
      return;
    }
    launch(skip);
  }, [sound, mode, timedOut, launch]);

  useEffect(() => {
    if (!waiting || mode !== "short") return;
    const id = window.setTimeout(() => setTimedOut(true), MAX_WAIT);
    return () => window.clearTimeout(id);
  }, [waiting, mode]);

  useEffect(() => {
    if (waiting && mode === "short" && (status !== "loading" || timedOut)) launch(false);
  }, [waiting, status, timedOut, mode, launch]);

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
      <NightPoster rain={accelerated} brake={brake} />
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
            <img src={lettering} alt="Night City" width="1472" height="570" fetchPriority="high" />
            <span>Playground</span>
          </h1>
          <div className="entrance-actions">
            {accelerated && desktop && (
              <Link
                to={PLAY.to}
                className="entrance-start entrance-play"
                // (Its click is what lets the menu, and the drive, be heard.)
                onClick={() => {
                  setSoundEnabled(sound);
                  if (sound) unlockAudio();
                }}
                aria-label="Play: the story, the gigs and the whole city to drive"
              >
                <span>{PLAY.label}</span>
                <Play aria-hidden="true" />
              </Link>
            )}
            <button
              type="button"
              className={`entrance-start ${accelerated && desktop ? "is-second" : ""}`}
              // (Opening the sound holds the page up for thirty milliseconds:
              // as the button goes down, and not in the film's first frame.)
              onPointerDown={() => { if (sound) audio.current ??= unlockAudio(); }}
              onPointerEnter={() => { brake.current = true; }}
              onPointerLeave={() => { brake.current = false; }}
              onFocus={() => { brake.current = keyboard; }}
              onBlur={() => { brake.current = false; }}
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

export default function EntryGate({ onGateChange }) {
  const location = useLocation();
  const navigation = useNavigationType();
  const [back] = useState(() => Boolean(backFromWork(location.key, navigation)));
  const [open, setOpen] = useState(!back);
  const [mode, setMode] = useState(() => introModeForThisLoad(location.state?.door));
  const reduced = usePrefersReducedMotion();
  const close = useCallback((mountPageNow = true) => {
    setOpen(false);
    onGateChange?.({ open: false, mountPageNow });
  }, [onGateChange]);

  useLayoutEffect(() => {
    onGateChange?.({ open: !back, mountPageNow: back || reduced || mode === "off" });
    // Report initial gate state once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onDoor = () => {
      stopAmbient({ fade: LEAVE_SECONDS });
      setIntroDone(false);
      setMode("full");
      setOpen(true);
      onGateChange?.({ open: true, mountPageNow: false });
      jumpToY(0);
    };
    window.addEventListener(DOOR_OPEN, onDoor);
    return () => window.removeEventListener(DOOR_OPEN, onDoor);
  }, [onGateChange]);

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
