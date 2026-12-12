// A cut owns the city's camera until the handoff. The framing, light,
// composited cels and Web Audio events all use the same song seconds.
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FastForward, Volume2, VolumeX } from "lucide-react";
import { useFocusTrap, useKonami, usePrefersReducedMotion } from "../hooks";
import { INTRO_START, markIntroSeen, setIntroDone, useReplayIntro } from "../lib/intro";
import { runningContext, setSoundEnabled, unlockAudio } from "../lib/audio";
import { getLevels, isTrackPlaying, setDuck, songTime, startAmbient, stopAmbient } from "../lib/ambient";
import { cancelIntroSfx, scheduleIntroSfx } from "../lib/intro-sfx";
import { createIntroClock, frameFor, impactAt, moonEdge } from "../lib/intro-clock";
import { CRUISE_GAIN, DAVID, DROP, DUCK_SECONDS, HERO_IN, INTRO_GAIN, REVEAL, TILES_IN, startOfCut } from "../lib/cues";
import { getWorld, setStage, stage } from "../world/stage";
import { track } from "../lib/beacon";
import NightPoster from "./intro/NightPoster";
import lucy from "../assets/Intro/lucy.webp";
import david from "../assets/Intro/david.webp";
import lucyPortrait from "../assets/Intro/lucy-portrait.webp";
import davidPortrait from "../assets/Intro/david-portrait.webp";
import rushPortrait from "../assets/Intro/rush-portrait.webp";
import rush from "../assets/Intro/rush.webp";
import moon from "../assets/Intro/Moon-2048.webp";
import moonPortrait from "../assets/Intro/MoonPortrait-1024.webp";

function Film({ run, close }) {
  const { world, withSound, illustrated, hasMoon, mode } = run;
  const screen = useRef(null);
  const progress = useRef(null);
  const seconds = useRef(null);
  const painting = useRef(null);
  const frameTime = useRef(startOfCut(mode));
  const [audio, setAudio] = useState(withSound ? run.audio : null);
  const ended = useRef(false);
  const reduced = usePrefersReducedMotion();
  const finish = useCallback(() => {
    if (ended.current) return;
    ended.current = true;
    markIntroSeen();
    track("intro", "done");
    setIntroDone(true);
    close();
  }, [close]);

  useFocusTrap(screen, true, finish, { isolate: true });
  useEffect(() => {
    if (reduced) finish();
  }, [reduced, finish]);

  // Never wait for a download to start the film. Both opening the city
  // and unmuting halfway through it join at the frame visible after decode.
  const toggleSound = () => {
    if (audio) stopAmbient();
    setSoundEnabled(!audio);
    setAudio(audio ? null : unlockAudio());
  };

  useEffect(() => {
    if (!audio) return;
    let active = true;
    audio.then(async (ok) => {
      if (!ok || !active) return;
      const playing = await startAmbient({ offset: () => frameTime.current, gain: INTRO_GAIN, fade: 0.15 });
      if (!playing) return;
      if (!active) {
        if (ended.current) setDuck(CRUISE_GAIN);
        return;
      }
      const ac = runningContext();
      if (ac && !illustrated) {
        const origin = ac.currentTime - (songTime() ?? frameTime.current);
        scheduleIntroSfx((cue) => origin + cue);
      }
    });
    return () => {
      active = false;
      cancelIntroSfx();
      if (runningContext()) setDuck(CRUISE_GAIN, DUCK_SECONDS);
    };
  }, [audio, illustrated]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const el = screen.current;
    const base = startOfCut(mode);
    const cut = { illustrated, hasMoon, short: mode === "short" };
    const clock = createIntroClock(base, performance.now());
    let s = base;
    let active = true;
    let raf;
    let lastSecond;
    let override;
    let revealed = false;
    let streetDrawn = false;
    let driftDrawn = false;
    let aspect = window.innerWidth / window.innerHeight;
    const resize = () => { aspect = window.innerWidth / window.innerHeight; };
    window.addEventListener("resize", resize);
    setStage({ mode: "cinematic" });
    root.dataset.intro = "true";
    if (world) {
      root.dataset.introWorld = "true";
      world.beginIntro();
    }

    const frame = (stamp) => {
      if (!active || ended.current) return;
      if (world && world !== getWorld()) return finish();
      const song = isTrackPlaying() ? songTime() : null;
      s = override ? override(stamp) : clock(stamp, song);
      if (s >= REVEAL) return finish();
      frameTime.current = s;
      if (revealed !== (s >= HERO_IN)) {
        revealed = s >= HERO_IN;
        setIntroDone(revealed);
        if (world) {
          root.dataset.introWorld = revealed ? "reveal" : "true";
          root.style.setProperty("--intro-duration", REVEAL - s + "s");
        }
        if (!revealed) el.style.opacity = "";
      }

      const shot = frameFor(s, cut);
      // Upload street textures under the painting and the first trail
      // buffers under the close-up. Both occur after the ink has settled,
      // giving the GPU time to finish before the next visible cut.
      if (world) {
        if (!streetDrawn && shot === "moon" && s >= TILES_IN - 0.5) {
          world.renderCinematic(s);
          streetDrawn = true;
        } else if (!driftDrawn && shot === "david" && s >= DAVID + 0.32) {
          world.renderCinematic(DROP);
          driftDrawn = true;
        } else if (shot === "world" || shot === "tiles" || (shot === "rush" && s >= DROP + 0.05)) {
          world.renderCinematic(s, { moon: hasMoon, shake: impactAt(s) });
        }
      }
      if (el.dataset.cut !== shot) {
        if (el.dataset.cut === "tiles") painting.current.style.clipPath = "";
        el.dataset.cut = shot;
      }
      if (shot === "tiles") {
        painting.current.style.clipPath = moonEdge(s, aspect);
      }

      const left = Math.ceil(REVEAL - s);
      if (lastSecond !== left) {
        seconds.current.textContent = left + "s";
        lastSecond = left;
      }
      progress.current.style.transform = "scaleX(" + (s - base) / (REVEAL - base) + ")";
      if (revealed) {
        const p = Math.max(0, (s - HERO_IN) / (REVEAL - HERO_IN));
        const t = p * p * (3 - 2 * p);
        el.style.opacity = 1 - t;
      }
      raf = requestAnimationFrame(frame);
    };
    // Also draw the first frame synchronously, before the title screen
    // leaves. On the short cut that frame is already on the boulevard.
    frame(performance.now());

    if (import.meta.env.DEV) {
      window.__intro = {
        now: () => s,
        levels: getLevels,
        path: () => illustrated ? "illustrated" : "world",
        seek: (to, hold = false) => {
          const origin = performance.now();
          override = (stamp) => hold ? to : to + (stamp - origin) / 1000;
          cancelAnimationFrame(raf);
          frame(origin);
        },
      };
    }

    return () => {
      active = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      world?.endIntro();
      delete root.dataset.introWorld;
      delete root.dataset.intro;
      root.style.removeProperty("--intro-duration");
      setStage({ mode: "stage" });
      if (import.meta.env.DEV) delete window.__intro;
    };
  }, [world, illustrated, hasMoon, mode, finish]);

  return (
    <div
      ref={screen}
      role="dialog"
      aria-modal="true"
      aria-label="Night City, a Cyberpunk: Edgerunners fan film"
      aria-describedby="film-description"
      tabIndex={-1}
      data-lenis-prevent=""
      data-intro-layer=""
      className="night-film"
      onKeyDown={(event) => {
        if (event.key === "Tab") event.currentTarget.classList.add("is-keyboard");
        if (event.target.closest(".film-sound")) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          if (!event.repeat && event.timeStamp > run.startedAt) finish();
        }
      }}
    >
      <p id="film-description" className="sr-only">
        {(mode === "full" || illustrated) && "The moon reflected in Lucy’s eye gives way to a view of Earth from the lunar surface. "}
        David’s eyes flash green. Ali’s Audi S4 drifts through Night City, trailing six silhouettes of light.
      </p>
      <div className="film-art" aria-hidden="true">
        {(mode !== "short" || illustrated) && (
          <>
            <NightPoster />
            <div className="film-lucy">
              <img className="film-face" src={lucyPortrait} alt="" />
              <div className="film-eye"><img src={lucy} alt="" /></div>
            </div>
            <picture className="film-moon">
              <source media="(max-aspect-ratio: 4/5)" srcSet={moonPortrait} />
              <img ref={painting} src={moon} alt="" />
            </picture>
          </>
        )}
        <div className="film-david">
          <img className="film-face" src={davidPortrait} alt="" />
          <div className="film-eye"><img src={david} alt="" /></div>
        </div>
        <picture className="film-rush">
          <source media="(max-aspect-ratio: 4/5)" srcSet={rushPortrait} />
          <img src={rush} alt="" />
        </picture>
      </div>
      <div className="film-credits">
        <span className="film-credit">{run.greeting || <>Cyberpunk: Edgerunners <i>Fan art</i></>}</span>
        <div className="film-controls">
          <button
            type="button"
            className="entrance-link film-sound"
            aria-label="Sound"
            aria-pressed={!!audio}
            title={audio ? "Mute" : "Turn sound on"}
            onClick={toggleSound}
          >
            {audio ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
          </button>
          <button type="button" className="entrance-link entrance-skip" onClick={finish} aria-keyshortcuts="Escape" data-autofocus="">
            Skip intro <span ref={seconds} aria-hidden="true" /><FastForward aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="film-line" aria-hidden="true"><span ref={progress} /></div>
    </div>
  );
}

export default function IntroCinematic() {
  const [run, setRun] = useState(null);
  const close = useCallback(() => setRun(null), []);
  const replay = useReplayIntro();
  useKonami(() => {
    if (!run && !document.documentElement.dataset.gated) replay({ greeting: "Breach protocol accepted, choom." });
  });

  useEffect(() => {
    const start = ({ detail }) => {
      const world = stage.status === "ready" ? getWorld() : null;
      setRun({
        ...detail,
        world,
        mode: world ? detail.mode : "short",
        illustrated: !world,
        hasMoon: !!world?.hasMoon,
        startedAt: performance.now(),
      });
    };
    window.addEventListener(INTRO_START, start);
    return () => window.removeEventListener(INTRO_START, start);
  }, []);

  return run && <Film key={run.startedAt} run={run} close={close} />;
}
