// A cut owns the city's camera until the handoff. The framing, light,
// composited cels and Web Audio events all use the same song seconds.
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FastForward, Volume2, VolumeX } from "lucide-react";
import { useFocusTrap, useKonami, usePrefersReducedMotion } from "../hooks";
import { INTRO_START, markIntroSeen, setIntroDone, useReplayIntro } from "../lib/intro";
import { runningContext, setSoundEnabled, unlockAudio } from "../lib/audio";
import { getLevels, isTrackPlaying, setDuck, songTime, startAmbient, stopAmbient } from "../lib/ambient";
import { cancelIntroSfx, scheduleIntroSfx } from "../lib/intro-sfx";
import { createIntroClock, frameFor, illustratedTime, impactAt } from "../lib/intro-clock";
import { CITY_IN, CRUISE_GAIN, DAVID, DROP, DUCK_SECONDS, EYE_SLASH, EXTEND, HERO_IN, INTRO_GAIN, REVEAL, startOfCut } from "../lib/cues";
import { getWorld, setStage, stage } from "../world/stage";
import { track } from "../lib/beacon";
import NightPoster from "./intro/NightPoster";
import { createManga } from "./intro/manga";

function Film({ run, close }) {
  const { world, withSound, illustrated, mode } = run;
  const short = mode === "short";
  const condensed = illustrated && short;
  const screen = useRef(null);
  const progress = useRef(null);
  const seconds = useRef(null);
  const art = useRef(null);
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
      if (ac) {
        const origin = ac.currentTime - (songTime() ?? frameTime.current);
        scheduleIntroSfx((cue) => origin + (condensed ? illustratedTime(cue, true) : cue), condensed);
      }
    });
    return () => {
      active = false;
      cancelIntroSfx();
      if (runningContext()) setDuck(CRUISE_GAIN, DUCK_SECONDS);
    };
  }, [audio, condensed]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const el = screen.current;
    const base = startOfCut(mode);
    const cut = { illustrated, short };
    const revealAt = illustrated ? REVEAL - 0.75 : HERO_IN;
    const manga = createManga(art.current, run);
    if (!manga) return finish();
    const clock = createIntroClock(base, performance.now());
    let s = base;
    let active = true;
    let raf;
    let lastSecond;
    let override;
    let held = false;
    let revealed = false;
    let streetDrawn = false;
    let driftDrawn = false;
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
      if (revealed !== (s >= revealAt)) {
        revealed = s >= revealAt;
        setIntroDone(revealed);
        if (world) {
          root.dataset.introWorld = revealed ? "reveal" : "true";
          root.style.setProperty("--intro-duration", REVEAL - s + "s");
        }
        if (!revealed) el.style.opacity = "";
      }

      const shot = frameFor(s, cut);
      let marks;
      // Hold the first aerial frame behind the opaque launch drawing.
      // The moving ink exposes it over seven frames. A manual seek has
      // to redraw the WebGL buffer in the same task as its capture.
      if (world) {
        if (!driftDrawn && shot === "david" && s >= DAVID + 0.32) {
          world.renderCinematic(DROP);
          driftDrawn = true;
        } else if (
          (!streetDrawn && shot === "extend" && s >= EXTEND + 0.4) ||
          (shot === "lunge" && s > EYE_SLASH && (held || !streetDrawn))
        ) {
          world.renderCinematic(CITY_IN);
          streetDrawn = true;
        } else if (shot === "world" || (shot === "rush" && s >= DROP + 0.16)) {
          marks = world.renderCinematic(s, { shake: impactAt(s) });
        }
      }
      const visible = manga.draw(shot, condensed ? illustratedTime(s) : s, marks);
      if (el.dataset.cut !== visible) el.dataset.cut = visible;

      const left = Math.ceil(REVEAL - s);
      if (lastSecond !== left) {
        seconds.current.textContent = left + "s";
        lastSecond = left;
      }
      progress.current.style.transform = "scaleX(" + (s - base) / (REVEAL - base) + ")";
      if (revealed) {
        const p = Math.max(0, (s - revealAt) / (REVEAL - revealAt));
        const t = p * p * (3 - 2 * p);
        el.style.opacity = 1 - t;
      }
      if (!held) raf = requestAnimationFrame(frame);
    };
    const resize = () => {
      streetDrawn = false;
      manga.resize();
      if (held) frame(performance.now());
    };
    window.addEventListener("resize", resize);
    // Also draw the first frame synchronously, before the title screen
    // leaves. On the short cut that frame is already on the boulevard.
    frame(performance.now());

    if (import.meta.env.DEV) {
      window.__intro = {
        now: () => s,
        levels: getLevels,
        ready: manga.ready,
        path: () => illustrated ? "illustrated" : "world",
        seek: (to, hold = false) => {
          const origin = performance.now();
          held = hold;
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
  }, [run, world, illustrated, condensed, short, mode, finish]);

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
        {!short && "On an NCART train Lucy smiles at David and tosses a red shard into the air. They fall through the city and reach for each other. "}
        {(!short || illustrated) && "Lucy looks up. David plants his foot in the rain. His Sandevistan lights up and he races across the rooftops in a trail of colour. "}
        David’s eyes flash green. Ali’s Audi S4 drifts through Night City, trailing six silhouettes of light.
      </p>
      <div className="film-art" aria-hidden="true">
        {(mode !== "short" || illustrated) && <NightPoster />}
        <canvas ref={art} />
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
        illustrated: !world,
        startedAt: performance.now(),
      });
    };
    window.addEventListener(INTRO_START, start);
    return () => window.removeEventListener(INTRO_START, start);
  }, []);

  return run && <Film key={run.startedAt} run={run} close={close} />;
}
