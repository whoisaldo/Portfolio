// src/lib/intro.js: the intro's state, shared without a provider.
//
// Two things need to know whether the intro is over: the hero (its entrance
// waits for the reveal) and the navbar (slides in after). A reopened door
// puts both back. A context provider for one boolean is more ceremony than the
// boolean deserves, so this is a module-level value with a subscribe function
// and a useSyncExternalStore hook over it. Same shape as the DOM-event
// signalling the boot used to use, with a readable current value added.
//
// Also owns the decisions the gate has to make before it starts anything:
// which version of the intro this page load gets, whether the reader has
// already watched it in this tab, and whether this is Back from a work page
// to the place they left it from.
import { useCallback, useSyncExternalStore } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { atPlayground, PLAYGROUND } from "../data/site";
import { soundEnabled, unlockAudio } from "./audio";
import { stopAmbient } from "./ambient";

const SEEN_KEY = "aly.intro.v4";

/** Fired by the gate when the reader is through the door. */
export const INTRO_START = "aly:intro-start";

// In the browser the title screen opens on every fresh load.
let done = typeof window === "undefined";
const subs = new Set();

export function introDone() {
  return done;
}

export function setIntroDone(next) {
  if (done === next) return;
  done = next;
  subs.forEach((fn) => fn());
}

function subscribe(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}

/** True once the site is live. Rerenders the caller when it changes. */
export function useIntroDone() {
  return useSyncExternalStore(subscribe, introDone, () => true);
}

/**
 * Start the cinematic. `detail`:
 *   mode      "full" | "short"
 *   withSound the initial sound choice
 *   audio     context resume promise started by the gesture, or null
 *   cels      the images already requested by the title screen
 *   greeting  an override for the credit (the Konami code uses this)
 */
export function startIntro(detail) {
  window.dispatchEvent(new CustomEvent(INTRO_START, { detail }));
}

/**
 * Run the full version again from the console or the Konami code.
 *
 * Restarts the track from the intro's start point when sound is on. Both
 * callers are user gestures, so the context is allowed to resume here; if the
 * reader chose silence the timeline simply runs on the timer.
 */
export function replayIntro(extra = {}) {
  const withSound = soundEnabled();
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  setIntroDone(false);
  window.scrollTo({ top: 0, behavior: "instant" });
  if (withSound) stopAmbient();
  startIntro({ mode: "full", withSound, audio: withSound ? unlockAudio() : null, replay: true, ...extra });
}

/** Fired to put the door back up after the reader is already inside. */
export const DOOR_OPEN = "aly:door-open";

/**
 * Back to the entrance.
 *
 * The front of the playground is the door, not the cinematic on its own: it
 * is where the reader chooses sound, silence, or the simple version at /.
 * So the footer's way back reopens the door rather than throwing
 * the intro at whatever page happens to be on screen. From a case study it
 * routes home first, and the gate takes it from there.
 */
export function useReturnToDoor() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return useCallback(() => {
    if (!atPlayground(pathname)) navigate(PLAYGROUND);
    window.dispatchEvent(new CustomEvent(DOOR_OPEN));
  }, [navigate, pathname]);
}

/**
 * The cinematic itself, with no door in front of it: the console's `intro`
 * and the Konami code, both of which ask for the film by name and one of
 * which has its own closing line to deliver.
 *
 * It still plays on the landing page and nowhere else. Asked for from a case
 * study it goes home first, rather than running the whole entrance over a
 * page that is not the entrance and leaving the reader where they started.
 */
export function useReplayIntro() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return useCallback(
    (extra) => {
      // Both in the one handler, so React commits the route change and the
      // overlay in the same render and no frame of the landing page is ever
      // shown before the black drops.
      if (!atPlayground(pathname)) navigate(PLAYGROUND);
      replayIntro(extra);
    },
    [navigate, pathname],
  );
}

export function hasSeenIntro() {
  try {
    return sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function markIntroSeen() {
  try {
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    // Private mode. It will simply play again next load.
  }
}

/**
 * Which intro this load gets.
 *
 *   ?intro=off    none. Straight in, music at the drop.
 *   ?intro=full   the whole thing, even on a repeat visit
 *   ?intro=short  the drift only
 *   (nothing)     full from home or for the first visit in this tab, short after
 *
 * Reduced motion always means "off": a full-screen camera flight is exactly the
 * kind of thing that preference exists to decline.
 */
export function introModeForThisLoad(fromHome = false) {
  if (typeof window === "undefined") return "off";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "off";
  const param = new URLSearchParams(window.location.search).get("intro");
  if (param === "off" || param === "full" || param === "short") return param;
  return !fromHome && hasSeenIntro() ? "short" : "full";
}

// The place the reader left the playground from for a work page (src/front/)
// or for the car (/braindance?drive, the hero's own button):
// which history entry, and how far down. Back to that entry is a reader who
// already answered the door in this tab, so it stays down and the page goes
// back to where they were. Held in memory, not storage: a reload, or the
// playground opened fresh, is a new page load and gets the door as ever.
let away = null;

/**
 * As the playground's page unmounts (src/routes/Home.jsx): remembered only
 * when the reader was through the door and the intro, and is going to a
 * work page or straight to the car. Anywhere else, the braindance and its
 * recording included, forgets it.
 */
export function leavePlayground(key, y) {
  const through = done && !document.documentElement.hasAttribute("data-gated");
  const { pathname, search } = window.location;
  const comesBack = pathname.startsWith("/work/") || (pathname === "/braindance" && new URLSearchParams(search).has("drive"));
  away = through && comesBack ? { key, y } : null;
}

/** The place to go back to, if this is Back (a history pop) to that entry. */
export function backFromWork(key, navigation) {
  return navigation === "POP" && away?.key === key ? away : null;
}
