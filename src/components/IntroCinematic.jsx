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
import { CITY_IN, CRUISE_GAIN, DAVID, DROP, DUCK_SECONDS, EYE_SLASH, EXTEND, HERO_IN, INTRO_GAIN, KICK, LUCY, RAIL, REVEAL, TOSS, startOfCut } from "../lib/cues";
import { CUT } from "../lib/intro-cut";
import { getWorld, setStage, stage, subscribeStage } from "../world/stage";
import { track } from "../lib/beacon";
import NightPoster from "./intro/NightPoster";
import { createManga } from "./intro/manga";
import { TEARS } from "./intro/title";

// What the live city is shown from later on. On a first visit the graphics card
// has none of it ready, and each view asks for programs of its own: up to half
// a second at a cut. So each is drawn once, unseen, behind the two paintings
// that hardly move (the faces, and the moon in her eye), a few frames apart.
const REHEARSAL = [CUT.city + 0.02, CUT.flyer + 0.2, CUT.under + 0.1, CUT.roll + 0.55, CUT.beside + 0.3, CUT.chased + 0.5, CUT.drop + 0.25, CUT.slide + 0.2, CUT.roof + 0.1];
const REHEARSES = [CUT.align + 0.3, CUT.spine]; // seconds of the song it may in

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
      const playing = await startAmbient({ offset: () => frameTime.current, gain: INTRO_GAIN, fade: 0.15, intro: true });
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
    let rehearsed = 0;
    let rehearseAt = REHEARSES[0];
    let liveWorld = world;
    let useIllustrated = illustrated;
    let act2Started = false;
    let act3Started = false;
    let fallbackPrepared = false;
    let pagePrepared = false;
    setStage({ mode: "cinematic" });
    root.dataset.intro = "true";

    const attachWorld = (next) => {
      if (liveWorld || useIllustrated || !next || s >= EYE_SLASH) return;
      liveWorld = next;
      root.dataset.introWorld = "true";
      liveWorld.beginIntro();
      streetDrawn = false;
      driftDrawn = false;
    };

    if (liveWorld) {
      root.dataset.introWorld = "true";
      liveWorld.beginIntro();
    }

    const unsubStage = subscribeStage(() => {
      if (!active || ended.current) return;
      if (!liveWorld && !useIllustrated && stage.status === "ready") attachWorld(getWorld());
      else if (!liveWorld && !useIllustrated && stage.status === "failed") {
        useIllustrated = true;
        manga.setIllustrated(true);
      }
    });

    const frame = (stamp) => {
      if (!active || ended.current) return;
      if (liveWorld && liveWorld !== getWorld()) {
        if (s < EYE_SLASH) {
          liveWorld = null;
          useIllustrated = true;
          delete root.dataset.introWorld;
          manga.setIllustrated(true);
        } else {
          return finish();
        }
      }
      const song = isTrackPlaying() ? songTime() : null;
      s = override ? override(stamp) : clock(stamp, song);
      if (s >= REVEAL) return finish();
      frameTime.current = s;

      // Stage cel waves behind playback so Act 1 starts immediately while
      // Act 2/3 and fallback drawings land well ahead of their cuts.
      if (mode === "full") {
        // (Not among the title's last frames: they have enough to do.)
        if (!act2Started && s >= RAIL + 0.15) {
          act2Started = true;
          manga.preload.prepareAct(2);
        }
        if (!act3Started && s >= TOSS) {
          act3Started = true;
          manga.preload.prepareAct(3);
        }
        if (!fallbackPrepared && !liveWorld && s >= LUCY) {
          fallbackPrepared = true;
          manga.preload.prepareFallback();
        }
      }
      if (!pagePrepared && s >= LUCY) {
        pagePrepared = true;
        window.dispatchEvent(new Event("aly:prepare-page"));
      }

      if (!liveWorld && !useIllustrated) {
        if (stage.status === "ready" && s < EYE_SLASH) {
          attachWorld(getWorld());
        } else if (stage.status === "failed" || s >= EYE_SLASH - 0.08) {
          useIllustrated = true;
          manga.setIllustrated(true);
        }
      }

      const cut = { illustrated: useIllustrated, short };
      const revealAt = useIllustrated ? REVEAL - 0.75 : HERO_IN;
      if (revealed !== (s >= revealAt)) {
        revealed = s >= revealAt;
        setIntroDone(revealed);
        if (liveWorld) {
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
      if (liveWorld && mode === "full" && rehearsed < REHEARSAL.length && s >= rehearseAt && s < REHEARSES[1]) {
        liveWorld.renderCinematic(REHEARSAL[rehearsed++]);
        rehearseAt = s + 0.17;
      }
      if (liveWorld) {
        if (!driftDrawn && shot === "david" && s >= DAVID + 0.32) {
          liveWorld.renderCinematic(DROP);
          driftDrawn = true;
        } else if (
          (!streetDrawn && !rehearsed && s >= EXTEND + 0.4 && s < CITY_IN) ||
          (shot === "crew" && s > EYE_SLASH && (held || !streetDrawn))
        ) {
          liveWorld.renderCinematic(CITY_IN);
          streetDrawn = true;
        } else if (shot === "world" || (shot === "title" && s >= KICK + TEARS - 0.06)) {
          marks = liveWorld.renderCinematic(s, { shake: impactAt(s) });
        }
      }
      const visible = manga.draw(shot, condensed ? illustratedTime(s) : s, marks, !liveWorld || useIllustrated);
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
        relief: () => manga.preload.relief,
        path: () => (useIllustrated || !liveWorld ? "illustrated" : "world"),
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
      unsubStage();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      liveWorld?.endIntro();
      // (Not if it is to be picked up again: development mounts this twice.)
      if (ended.current) manga.dispose();
      delete root.dataset.introWorld;
      delete root.dataset.intro;
      root.style.removeProperty("--intro-duration");
      setStage({ mode: "stage" });
      if (import.meta.env.DEV) delete window.__intro;
    };
  }, [run, world, withSound, illustrated, condensed, short, mode, finish]);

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
        {(mode !== "short" || illustrated) && <NightPoster entering rain={mode === "full" && !illustrated} />}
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
      const worldEligible = document.documentElement.dataset.world === "on" && stage.status !== "failed";
      setRun({
        ...detail,
        world,
        illustrated: detail.mode === "full" ? !worldEligible : !world,
        startedAt: performance.now(),
      });
    };
    window.addEventListener(INTRO_START, start);
    return () => window.removeEventListener(INTRO_START, start);
  }, []);

  return run && <Film key={run.startedAt} run={run} close={close} />;
}
