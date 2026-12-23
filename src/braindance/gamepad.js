// src/braindance/gamepad.js: a controller in free roam.
//
// The Gamepad API has no events for a stick or a button, so the pad is read
// once a frame, and only while roaming (src/braindance/controls.js runs it).
// Whichever pad is there this frame is the pad: plugged in mid-drive it is
// simply read from then on, and pulled out it lets go of everything it held.
import { readPad } from "./roam/analog.js";

// Pixels of drag a second the right stick is worth, all the way over.
const SWING = 700;

/**
 * `roam()` is free roam's player, `pads()` the browser's list, `onUse` hears
 * true when the pad is being used and false when it has gone, and `settings()`
 * is how the player likes to look about (settings.js).
 */
export function createPad({ roam, pads = () => navigator.getGamepads?.() ?? [], onUse = () => {}, settings = () => ({ mouse: 1, invert: false }) }) {
  let seen = null;
  // Whether roam was last told of anything, so a pad lying idle leaves the
  // glass and the keys alone.
  let holding = false;
  let was = null; // the pad a frame ago
  const letGo = () => {
    if (holding) roam()?.analog();
    holding = false;
  };
  return {
    /** One frame: `afoot` out of the car, `still` in photo mode, `menu` with
     *  the play menu up, which reads the pad for itself (hud/Menu.jsx). */
    poll(dt, { afoot = false, still = false, menu = false } = {}) {
      const pad = Array.from(pads()).find((p) => p?.connected && p.mapping === "standard");
      const player = roam();
      if (!pad || !player) {
        if (seen !== null) onUse(false);
        seen = null;
        letGo();
        return;
      }
      const now = readPad(pad, afoot);
      // The press that woke the pad is not a press of what it is on, nor is
      // one that is still held as the menu goes away.
      if (seen !== pad.index || menu) was = now;
      seen = pad.index;
      if (menu) {
        letGo();
        return;
      }
      const pressed = (key) => now[key] && !was[key];
      const pushed = now.throttle > 0 || now.brake > 0 || now.steer !== 0 || now.hand || now.implant || now.run;
      if (pushed) {
        player.analog(now);
        holding = true;
      } else letGo();
      if (now.lookX || now.lookY) {
        const { mouse, invert } = settings();
        player.drag(now.lookX * SWING * dt * mouse, now.lookY * SWING * dt * (invert ? -mouse : mouse));
      }
      if (pushed || now.lookX || now.lookY || now.door || now.road || now.punch || now.guard || now.show || now.roof || now.map || now.menu) onUse(true);
      if (!still) {
        if (pressed("door")) player.toggleCar();
        if (pressed("road")) player.reset();
        // (There is no other camera on foot: up is B there.)
        if (pressed("show")) afoot ? player.key?.("KeyB", true) : player.toggleShow();
        if (pressed("roof")) player.toggleRoof();
        // (X and left are E and X: whatever those do here.)
        if (pressed("gig")) player.key?.("KeyE", true);
        if (pressed("quit")) player.key?.("KeyX", true);
        if (pressed("menu")) player.openMenu?.();
        if (pressed("punch")) player.brawl?.punch();
        if (now.guard !== was.guard) player.brawl?.guard(now.guard);
        if (now.punch !== was.punch) player.heavy?.hold(now.punch);
        if (now.jump !== was.jump) player.key?.("Space", now.jump);
      }
      if (pressed("map")) player.toggleMap?.();
      was = now;
    },
    letGo,
  };
}
