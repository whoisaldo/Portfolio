// src/braindance/roam/rollcall.js: who you have just found, one after another.
//
// The first time the player comes to each of the guide's stops the picture
// cuts to whoever is there, each with their name across it (hud/Cast.jsx), as
// the show brings on somebody new; then it is the player's again. Any key
// skips it. rooftop.js holds the camera; this says what it is given. `gone`: who
// of them is not there any more (the story's), and so is nobody's to meet.
export const rollcallOf = (stop, gone = []) => {
  let t = 0;
  const cuts = stop.shots.filter((s) => !gone.includes(s.who)).map((s, i) => {
    const from = t;
    t += s.for;
    const [ax, ay, az] = s.at;
    const [bx, , bz] = s.to;
    const far = Math.hypot(bx - ax, bz - az) || 1;
    // In a little, and a hand across: the other way each time.
    const side = i % 2 ? 1 : -1;
    const in_ = Math.min(0.32, far * 0.09);
    return { name: `${stop.id}-${i}`, from, at: [ax, ay, az], to: s.to, fov: s.fov, over: s.for, go: [((bx - ax) / far) * in_ + ((bz - az) / far) * 0.09 * side, 0.02, ((bz - az) / far) * in_ - ((bx - ax) / far) * 0.09 * side], who: s.who, title: s.title ?? null };
  });
  const ends = t;
  return {
    cuts,
    ends,
    least: 0,
    at(clock) {
      let n = 0;
      while (n + 1 < cuts.length && cuts[n + 1].from <= clock) n++;
      return cuts[n];
    },
  };
};
