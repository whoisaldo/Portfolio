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
 * `roam()` is free roam's player, `pads()` the browser's list, and `onUse`
 * hears true when the pad is being used and false when it has gone.
 */
export function createPad({ roam, pads = () => navigator.getGamepads?.() ?? [], onUse = () => {} }) {
  let seen = null;
  // Whether roam was last told of anything, so a pad lying idle leaves the
  // glass and the keys alone.
  let holding = false;
  let door = false;
  let road = false;
  let show = false;
  let roof = false;
  let map = false;
  let gig = false;
  let quit = false;
  const letGo = () => {
    if (holding) roam()?.analog();
    holding = false;
  };
  return {
    /** One frame: `afoot` out of the car, `still` in photo mode. */
    poll(dt, { afoot = false, still = false } = {}) {
      const pad = Array.from(pads()).find((p) => p?.connected && p.mapping === "standard");
      const player = roam();
      if (!pad || !player) {
        if (seen !== null) onUse(false);
        seen = null;
        letGo();
        return;
      }
      const now = readPad(pad, afoot);
      if (seen !== pad.index) {
        // The press that woke the pad is not a press of what it is on.
        seen = pad.index;
        door = now.door;
        road = now.road;
        show = now.show;
        roof = now.roof;
        map = now.map;
        gig = now.gig;
        quit = now.quit;
      }
      const pushed = now.throttle > 0 || now.brake > 0 || now.steer !== 0 || now.hand || now.implant;
      if (pushed) {
        player.analog(now);
        holding = true;
      } else letGo();
      if (now.lookX || now.lookY) player.drag(now.lookX * SWING * dt, now.lookY * SWING * dt);
      if (pushed || now.lookX || now.lookY || now.door || now.road || now.show || now.roof || now.map) onUse(true);
      if (!still && now.door && !door) player.toggleCar();
      if (!still && now.road && !road) player.reset();
      if (!still && now.show && !show) player.toggleShow();
      if (!still && now.roof && !roof) player.toggleRoof();
      if (now.map && !map) player.toggleMap?.();
      if (!still && now.gig && !gig) player.gigs?.take();
      if (!still && now.quit && !quit) player.gigs?.leave();
      door = now.door;
      road = now.road;
      show = now.show;
      roof = now.roof;
      map = now.map;
      gig = now.gig;
      quit = now.quit;
    },
    letGo,
  };
}
