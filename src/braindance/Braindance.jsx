// src/braindance/Braindance.jsx: the third way in.
//
// The cinematic is a page over a city; the homepage is a page without the
// city. This is the city without the page: a braindance, a recorded night
// in Night City that can be played, paused, scrubbed, rewound and walked
// around in, with the portfolio hidden in it as clues to scan.
//
// Its own shell (see App.jsx): no navbar, no
// door, no scroll stage, no page. It mounts the city through the same lazy
// chunk the cinematic uses, so a reader who came from the cinematic has it
// cached already. Desktop only, by Ali's call: a phone is told so and
// offered the other two.
//
// /braindance?drive is the hero's DRIVE THE S4: no title and no recording,
// one card while it loads (DriveCard.jsx), then free roam at the wheel. Esc,
// with nothing else open to close, goes back to the page where it was left.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { PLAYGROUND } from "../data/site";
import { hasGpuAcceleration } from "../lib/gpu";
import { soundEnabled, unlockAudio } from "../lib/audio";
import { stopAmbient } from "../lib/ambient";
import { loadWorld } from "../world/load";
import { resetBd, set, useBd } from "./store";
import { usePrefersReducedMotion } from "../hooks";
import Hud from "./hud/Hud";
import Loading from "./hud/Loading";
import DriveCard, { DriveKeys } from "./DriveCard";
import { useControls, useMouse } from "./controls";
import { BOOT } from "../data/braindance";
import "./braindance.css";
import "./hud/hand.css";
import "./hud/guide.css";
import "./hud/story.css";
import CardArt from "./CardArt";
import { SLASH } from "../lib/hand";

function isDesktop() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(pointer: fine)").matches && window.innerWidth >= 900 && hasGpuAcceleration();
}

function NotHere() {
  return (
    <div className="bd-root bd-notice">
      <div className="bd-notice-card">
        <p className="bd-kicker">{BOOT.kicker}</p>
        <h1 className="bd-title">{BOOT.notHereTitle}</h1>
        <p className="bd-copy">{BOOT.notHereLine}</p>
        <div className="bd-notice-links">
          <Link to={PLAYGROUND} className="bd-btn">{BOOT.toCinematic}</Link>
          <Link to="/" className="bd-btn bd-btn-quiet">{BOOT.toRecruiters}</Link>
        </div>
      </div>
    </div>
  );
}

export default function Braindance() {
  const location = useLocation();
  const [desktop] = useState(isDesktop);
  // The door's menu sends readers here with its own click, which is the
  // gesture audio needs; anyone arriving by the address gets one button.
  const fromDoor = location.state?.jack === true;
  const [drive] = useState(() => new URLSearchParams(location.search).has("drive"));
  const [jacked, setJacked] = useState(false);
  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const state = useBd();
  const reduced = usePrefersReducedMotion();
  // Read when the braindance is built, not a reason to build it again.
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  useEffect(() => {
    resetBd();
    stopAmbient({ fade: 0.4 });
    const title = document.title;
    document.title = "Braindance · Ali Younes";
    // The site's scanlines and grain (index.css) are the page's, not the
    // city's: here they come only with a glitch (braindance.css).
    document.documentElement.dataset.braindance = "";
    // The city's chunk and its model, while the reader reads the boot card.
    if (isDesktop()) loadWorld("high").catch(() => {});
    return () => {
      document.title = title;
      delete document.documentElement.dataset.braindance;
    };
  }, []);

  // Audio needs a gesture on every page load. Arriving from the door or the
  // console brings one; a reload of this address does not, so the first
  // click or key anywhere wakes the sound and puts the song back in step.
  useEffect(() => {
    if (!jacked) return undefined;
    const wake = () => {
      unlockAudio().then((ok) => ok && engineRef.current?.resync());
    };
    const opts = { capture: true, passive: true };
    document.addEventListener("pointerdown", wake, opts);
    document.addEventListener("keydown", wake, opts);
    return () => {
      document.removeEventListener("pointerdown", wake, opts);
      document.removeEventListener("keydown", wake, opts);
    };
  }, [jacked]);

  useEffect(() => {
    if ((fromDoor || drive) && desktop) jackIn();
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function jackIn() {
    if (jacked) return;
    if (!drive) unlockAudio();
    setJacked(true);
  }

  // Build the braindance once jacked in; tear it down on the way out.
  useEffect(() => {
    if (!jacked || !canvasRef.current) return undefined;
    let alive = true;
    let engine = null;
    // G before there is a city to drive in is kept until there is.
    let roamFirst = false;
    const early = (event) => {
      if (!engine && !event.repeat && !event.metaKey && !event.ctrlKey && !event.altKey && event.key.toLowerCase() === "g") roamFirst = !roamFirst;
    };
    window.addEventListener("keydown", early);
    set({ status: "loading", progress: 0.1 });
    // Waking the sound and building the city hold the page for a second: the
    // card is on the screen first. (The second frame is the one that says the
    // first was shown.)
    const drawn = drive ? new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done)))).then(() => { unlockAudio(); }) : null;
    Promise.all([import("./engine.js"), drawn])
      .then(([{ createBraindance }]) =>
        createBraindance(canvasRef.current, {
          reduced: reducedRef.current,
          drive,
          onProgress: (p) => alive && set({ progress: p }),
          onFirstFrame: () => alive && set({ status: "ready" }),
        }),
      )
      .then((e) => {
        if (!alive) {
          e.dispose();
          return;
        }
        engine = e;
        engineRef.current = e;
        if (import.meta.env.DEV) window.__bd = e;
        e.start();
        if (drive) {
          if (!soundEnabled()) e.setMuted(true);
          e.setRoam(true).then((on) => alive && !on && set({ status: "failed" }));
          return;
        }
        // Reduced motion: the recording waits for its own play button.
        if (!reducedRef.current) e.play();
        if (roamFirst) e.setRoam(true);
      })
      .catch((err) => {
        if (import.meta.env.DEV) console.warn("[braindance] failed", err);
        if (alive) set({ status: "failed" });
      });
    return () => {
      alive = false;
      window.removeEventListener("keydown", early);
      engineRef.current = null;
      engine?.dispose();
    };
  }, [jacked, drive]);

  useControls(engineRef, jacked && state.status === "ready");
  useMouse(jacked && state.status === "ready");

  // Back to the page: the entry this came from, or the page afresh for an
  // address that was opened on its own.
  const cameFromPage = location.state?.drive === true;
  const leave = useCallback(() => {
    if (cameFromPage) navigate(-1);
    else navigate(PLAYGROUND, { replace: true });
  }, [cameFromPage, navigate]);
  useEffect(() => {
    if (!drive) return undefined;
    // After the controls' own Esc, which closes what is open first.
    const onKey = (event) => {
      if (event.key === "Escape" && !event.defaultPrevented) leave();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drive, leave]);
  // The card stands until the car is the player's, then is pulled off it.
  const driving = drive && state.status === "ready" && state.roam !== "off";
  const [card, setCard] = useState(drive);
  useEffect(() => {
    if (!driving) return undefined;
    const timer = window.setTimeout(() => setCard(false), 340);
    return () => window.clearTimeout(timer);
  }, [driving]);

  if (!desktop) return <NotHere />;

  return (
    <div className={`bd-root ${state.status === "ready" ? "is-ready" : ""}`}>
      <canvas ref={canvasRef} className="bd-canvas" aria-label={BOOT.canvasLabel} />
      {card && <DriveCard leaving={driving} onLeave={leave} />}
      {driving && <DriveKeys onLeave={leave} />}
      {!jacked && !card && (
        <div className="bd-boot">
          <CardArt paint="#8a4dff" />
          <div className="bd-boot-card">
            <p className="bd-kicker">{BOOT.kicker}</p>
            <h1 className="bd-title">
              <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
                <path d={SLASH} fillRule="evenodd" />
              </svg>
              <span>{BOOT.title}</span>
            </h1>
            <p className="bd-copy">{BOOT.line}</p>
            <button type="button" className="bd-btn bd-btn-primary" autoFocus onClick={jackIn}>
              {BOOT.jackIn}
            </button>
            <p className="bd-small">{BOOT.sound}</p>
            <div className="bd-boot-links">
              <Link to={PLAYGROUND} className="bd-link">{BOOT.toCinematic}</Link>
              <Link to="/" className="bd-link">{BOOT.toRecruiters}</Link>
            </div>
          </div>
        </div>
      )}
      {jacked && !card && state.status !== "ready" && <Loading />}
      {jacked && (!card || driving) && state.status === "ready" && <Hud engineRef={engineRef} />}
    </div>
  );
}
