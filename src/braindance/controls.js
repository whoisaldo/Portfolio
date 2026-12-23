// src/braindance/controls.js: the keyboard and the pointer.
//
// A braindance editor's controls, in a browser's terms. Keys go to the
// document while the braindance is up (a form field or a button keeps its
// own keys). The pointer on the city looks around while it plays and
// orbits while the editor holds a moment; a click held on a clue scans it
// (src/braindance/scanner.js owns that, and says so by claiming the press).
//
// G puts the recording down for free roam (src/braindance/roam) and takes
// it up again. While roaming, the keys that move the recording move the
// player instead: W A S D and the arrows, Space, Shift, F and R are roam's
// (it is told of each by its code, down and up), and the rest (the layers,
// the journal, photo mode, mute, the interface) stay as they are. A
// controller drives it too (src/braindance/gamepad.js).
import { useEffect } from "react";
import { bd, set, useBd } from "./store";
import { DURATION } from "./recording";
import { LAYERS } from "./layers";
import { unlock } from "./journal";
import { createPad } from "./gamepad";

const SPEEDS = [1, 2, 4];
/** Up over the city: the play menu. */
const openMenu = (engine) => {
  if (engine?.roam?.on) engine.roam.openMenu();
};
/** Whether the city has the player, and nothing is open over it. */
const playing = (s) => s.roam !== "off" && !s.atlas && !s.journal && !s.help && s.open === null && s.mode !== "photo" && s.hud && !s.finale;
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

export function useControls(engineRef, on, { drive = false } = {}) {
  const roaming = useBd().roam !== "off";
  // The controller, read once a frame and only while roaming.
  useEffect(() => {
    if (!on || !roaming) return undefined;
    const pad = createPad({ roam: () => engineRef.current?.roam, onUse: (used) => set({ pad: used }), settings: () => bd.settings });
    let last = performance.now();
    let raf = requestAnimationFrame(function read(now) {
      raf = requestAnimationFrame(read);
      pad.poll(Math.min(0.05, Math.max(0, now - last) / 1000), { afoot: bd.roam === "walk", still: bd.mode === "photo", menu: bd.atlas === "menu" });
      last = now;
    });
    return () => {
      cancelAnimationFrame(raf);
      pad.letGo();
    };
  }, [engineRef, on, roaming]);

  useEffect(() => {
    if (!on) return undefined;
    const engine = () => engineRef.current;

    const step = (seconds) => engine()?.seek(Math.min(DURATION, Math.max(0, bd.time + seconds)));
    const shuttle = (d) => {
      const e = engine();
      if (!e) return;
      // Press again for faster; the other way starts at 2x (rewind) or 2x.
      const same = bd.playing && bd.direction === d && bd.rate > 1;
      const i = same ? Math.min(SPEEDS.length - 1, SPEEDS.indexOf(bd.rate) + 1) : 1;
      e.setSpeed(SPEEDS[i], d);
    };

    let konami = 0;
    const onKey = (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      set({ pad: false });
      if (bd.atlas === "menu") return; // (it has its own: hud/Menu.jsx)
      // Up, up, down, down, left, right, left, right, B, A: overdrive.
      const k = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      konami = k === KONAMI[konami] ? konami + 1 : k === KONAMI[0] ? 1 : 0;
      if (konami === KONAMI.length) {
        konami = 0;
        set({ overdrive: !bd.overdrive });
        unlock("overdrive");
        event.preventDefault();
        return;
      }
      const tag = event.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const e = engine();
      if (!e) return;
      const key = event.key;
      const handled = () => event.preventDefault();
      if (bd.mode === "photo") {
        if (key === "Enter") {
          handled();
          e.capture();
          return;
        }
        if (key !== "Escape" && key !== "p" && key !== "P") return;
      }
      if (key === "g" || key === "G") {
        handled();
        // (Whoever came to drive has no recording to go back to.)
        if (!drive && !event.repeat && bd.mode !== "photo") {
          // A button left in focus would take Space and Enter for itself.
          document.activeElement?.blur?.();
          e.setRoam();
        }
        return;
      }
      if (e.roam?.on) {
        if (key === "Tab" && bd.mode !== "photo") {
          handled();
          if (!event.repeat) e.roam.toggleMap();
          return;
        }
        if (bd.atlas) {
          if (key === "Escape") {
            handled();
            e.roam.toggleMap();
          }
          return;
        }
        // (Put away with H, the interface is no reason for no menu.)
        if (key === "Escape" && playing({ ...bd, hud: true })) {
          handled();
          openMenu(e);
          return;
        }
        if (bd.mode !== "photo" && e.roam.key(event.code, true, event.repeat)) {
          handled();
          return;
        }
        // The transport is the recording's, and the recording is down.
        if (key === " " || key === "q" || key === "Q" || key === "e" || key === "E" || key === "f" || key === "F" || key === "r" || key === "R" || key === "ArrowLeft" || key === "ArrowRight") {
          handled();
          return;
        }
      }
      switch (key) {
        case " ":
          if (tag === "BUTTON") return;
          handled();
          if (bd.playing && (bd.rate !== 1 || bd.direction !== 1)) e.setSpeed(1, 1);
          else e.toggle();
          break;
        case "ArrowLeft":
          handled();
          step(event.shiftKey ? -15 : -5);
          break;
        case "ArrowRight":
          handled();
          step(event.shiftKey ? 15 : 5);
          break;
        case "q":
        case "Q":
          handled();
          shuttle(-1);
          break;
        case "e":
        case "E":
          handled();
          shuttle(1);
          break;
        case "1":
        case "2":
        case "3":
          handled();
          e.setLayer(LAYERS[Number(key) - 1]);
          break;
        case "f":
        case "F":
          handled();
          e.setMode(bd.mode === "edit" ? "play" : "edit");
          break;
        case "j":
        case "J":
          handled();
          set({ journal: !bd.journal, help: false });
          break;
        case "p":
        case "P":
          handled();
          set({ mode: bd.mode === "photo" ? "play" : "photo" });
          if (bd.mode === "photo" && bd.playing) e.pause();
          break;
        case "r":
        case "R":
        case "m":
        case "M":
          handled();
          e.toggleMusic();
          break;
        case "h":
        case "H":
          handled();
          set({ hud: !bd.hud });
          break;
        case "?":
          handled();
          set({ help: !bd.help, journal: false });
          break;
        case "Escape":
          if (bd.open) set({ open: null });
          else if (bd.help || bd.journal) set({ help: false, journal: false });
          else if (bd.mode !== "play") set({ mode: "play" });
          else return;
          handled();
          break;
        default:
          break;
      }
    };
    // Roam's keys are held, so it hears them let go as well, and all of
    // them at once when the window loses the keyboard.
    const onKeyUp = (event) => {
      const roam = engine()?.roam;
      if (roam?.on && roam.key(event.code, false)) event.preventDefault();
    };
    const onBlur = () => engine()?.roam?.release();
    // In free roam the mouse is the player's head (pointer lock, asked for
    // as they start and by a click on the city); the browser lets it go on
    // Esc, and the store is told either way. (That Esc is the browser's, and
    // never gets here as a key: the mouse gone with nothing open is it.)
    const onLock = () => {
      const had = bd.locked;
      set({ locked: Boolean(document.pointerLockElement) });
      if (had && !bd.locked && playing(bd)) openMenu(engine());
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("keyup", onKeyUp);
    document.addEventListener("pointerlockchange", onLock);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("pointerlockchange", onLock);
      window.removeEventListener("blur", onBlur);
      if (document.pointerLockElement) document.exitPointerLock?.();
    };
  }, [engineRef, on, drive]);
}

/** Take the mouse for looking with. The browser may say no (it wants a click
 *  first): then the next click on the city asks again. */
export function takeMouse() {
  const city = document.querySelector(".bd-look");
  if (!city || document.pointerLockElement || !window.matchMedia?.("(pointer: fine)").matches) return;
  try {
    city.requestPointerLock?.()?.catch?.(() => {});
  } catch {
    // No lock here: a drag looks instead.
  }
}

/** The mouse is the player's for as long as they play: taken as free roam
 *  begins and as a panel over it closes, given back while one is up. */
export function useMouse(on) {
  const state = useBd();
  const taken = on && playing(state);
  useEffect(() => {
    if (!taken) {
      if (document.pointerLockElement) document.exitPointerLock?.();
      return;
    }
    takeMouse();
  }, [taken]);
}

/**
 * The pointer on the city: a ray for the scanner, a drag to look (or to
 * orbit in the editor), a click held on a clue to scan it, the wheel to
 * zoom the editor's orbit. Returns the handlers for the canvas's overlay.
 */
export function pointerHandlers(engineRef) {
  // The one press that has the view; a second finger waits its turn.
  let down = null;
  const up = (event) => {
    if (down && down.id !== event.pointerId) return;
    down = null;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    engineRef.current?.press(false);
    engineRef.current?.hold(false);
  };
  const toNdc = (event) => [(event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1];
  return {
    onPointerDown(event) {
      if (event.button !== 0 || down) return;
      set({ pad: false });
      const e = engineRef.current;
      // A press on a clue scans it; anywhere else it grabs the view.
      down = { id: event.pointerId, x: event.clientX, y: event.clientY, scanning: Boolean(bd.hover) };
      // In free roam a click that is not a scan takes the mouse for looking
      // (Esc lets it go). Held, a click only scans.
      if (bd.roam !== "off" && bd.mode !== "photo" && !down.scanning) takeMouse();
      try {
        if (!document.pointerLockElement) event.currentTarget.setPointerCapture?.(event.pointerId);
      } catch {
        // The lock just asked for is on its way: it has the mouse already.
      }
      e?.press(true);
      if (!down.scanning) e?.hold(true);
    },
    onPointerMove(event) {
      const e = engineRef.current;
      if (document.pointerLockElement) {
        const { mouse, invert } = bd.settings;
        e?.look(event.movementX * mouse, event.movementY * (invert ? -mouse : mouse));
        return;
      }
      if (down && down.id !== event.pointerId) return;
      const [x, y] = toNdc(event);
      // In free roam a press on a clue that then moves is a look, not a
      // scan: up close a tower is a clue from edge to edge of the view, and
      // there would be nowhere left to grab it by.
      if (down?.scanning && bd.roam !== "off" && Math.hypot(event.clientX - down.x, event.clientY - down.y) > 6) {
        down.scanning = false;
        e?.press(false);
        e?.hold(true);
      }
      if (!down || !down.scanning) e?.pointer(x, y, true);
      if (!down || down.scanning) return;
      const dx = event.clientX - down.x;
      const dy = event.clientY - down.y;
      down.x = event.clientX;
      down.y = event.clientY;
      e?.drag(dx, dy);
    },
    onPointerUp: up,
    onPointerCancel: up,
    onPointerLeave() {
      if (!down) engineRef.current?.pointer(0, 0, false);
    },
    onWheel(event) {
      if (bd.mode === "edit" || bd.mode === "photo") engineRef.current?.zoom(event.deltaY);
    },
  };
}
