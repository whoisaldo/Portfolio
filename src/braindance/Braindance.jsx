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
// with nothing else open to close, is the play menu (hud/Menu.jsx).
//
// /braindance?play is that menu first, with the city loading behind it: the
// title's PLAY.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { PLAYGROUND } from "../data/site";
import { hasGpuAcceleration } from "../lib/gpu";
import { soundEnabled, unlockAudio } from "../lib/audio";
import { stopAmbient } from "../lib/ambient";
import { loadWorld } from "../world/load";
import { resetBd, set, useBd } from "./store";
import { loadJournal } from "./journal";
import { loadSettings } from "./settings";
import { usePrefersReducedMotion } from "../hooks";
import Hud from "./hud/Hud";
import Loading from "./hud/Loading";
import Menu from "./hud/Menu";
import DriveCard from "./DriveCard";
import { useDriveShare } from "./drive-share";
import { useControls, useMouse } from "./controls";
import { BOOT } from "../data/braindance";
import { MENU } from "./roam/words";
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
  const [{ play, drive }] = useState(() => {
    const query = new URLSearchParams(location.search);
    return { play: query.has("play"), drive: query.has("play") || query.has("drive") };
  });
  // The play menu before the drive: up, on its way off, or not there.
  const [front, setFront] = useState(play ? "up" : "");
  const chosen = useRef(null);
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
    loadSettings();
    // (What the menu says goes on, before there is an engine to read it.)
    if (play) {
      loadJournal();
      set({ atlas: "menu" });
    }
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
  }, [play]);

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
    const leaving = new AbortController();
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
          signal: leaving.signal,
          onProgress: (p) => alive && set({ progress: p }),
          onFirstFrame: () => alive && set({ status: "ready" }),
        }),
      )
      .then((e) => {
        if (!e) return;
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
          e.setRoam(true, { wait: play }).then((on) => alive && !on && set({ status: "failed" }));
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
      leaving.abort();
      engine?.dispose();
    };
  }, [jacked, drive, play]);

  useControls(engineRef, jacked && state.status === "ready", { drive });
  useMouse(jacked && state.status === "ready");

  // The city is here, and the car is the player's.
  const driving = drive && state.status === "ready" && state.roam !== "off";

  // Back to the page: the entry this came from, or the page afresh for an
  // address that was opened on its own.
  const cameFromPage = location.state?.drive === true;
  const leave = useCallback(() => {
    if (cameFromPage) navigate(-1);
    else navigate(PLAYGROUND, { replace: true });
  }, [cameFromPage, navigate]);
  useEffect(() => {
    if (!drive) return undefined;
    // (While it loads. After that Esc is the controls', and the play menu.)
    if (play || driving) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape" && !event.defaultPrevented) leave();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drive, play, driving, leave]);
  // The card stands until the car is the player's, then is pulled off it.
  const [card, setCard] = useState(drive && !play);
  // So does the menu, which has first to be told what to begin with; told
  // before the city was here, it begins as soon as it is.
  const share = useDriveShare();
  const begin = useCallback((choice) => {
    unlockAudio().then((ok) => ok && engineRef.current?.resync());
    chosen.current = choice;
    if (!driving) return;
    engineRef.current.begin(choice);
    set({ atlas: false });
    setFront("off");
    window.setTimeout(() => setFront(""), 340);
  }, [driving]);
  useEffect(() => {
    if (driving && chosen.current && front === "up") begin(chosen.current);
  }, [driving, front, begin]);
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
      {!jacked && !card && !front && (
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
      {jacked && !card && !front && state.status !== "ready" && <Loading />}
      {jacked && (!(card || front) || driving) && front !== "up" && state.status === "ready" && <Hud engineRef={engineRef} drive={drive} />}
      {front && <Menu engineRef={engineRef} front leaving={front === "off"} loading={driving ? null : share} failed={state.status === "failed"} onBegin={begin} onLeave={leave} />}
      {!front && state.atlas === "menu" && <Menu engineRef={engineRef} onLeave={drive ? leave : () => engineRef.current?.setRoam(false)} leaves={drive ? MENU.page : MENU.recording} />}
    </div>
  );
}
