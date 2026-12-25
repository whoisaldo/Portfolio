// src/front/cut.js: NIGHT CITY, as shapes to cut out of the page.
//
// The playground's chapter opens on a sheet of the page's yellow with the
// words cut through it, and the page goes in through one of the letters
// (src/three/teardown/plate.js). The letters are Chakra Petch 700's own
// outlines, which are straight lines all round and have no counters, so the
// same points are the sheet's holes in the canvas and, without the canvas, an
// SVG's. In ems, up from the baseline: [advance, points].
const GLYPHS = {
  N: [0.697, [[0.065, 0.7], [0.187, 0.7], [0.499, 0.225], [0.501, 0.225], [0.501, 0.7], [0.632, 0.7], [0.632, 0], [0.51, 0], [0.198, 0.474], [0.196, 0.474], [0.196, 0], [0.065, 0]]],
  I: [0.276, [[0.07, 0.7], [0.206, 0.7], [0.206, 0], [0.07, 0]]],
  G: [0.676, [[0.055, 0.115], [0.055, 0.585], [0.17, 0.7], [0.518, 0.7], [0.631, 0.587], [0.631, 0.48], [0.495, 0.48], [0.495, 0.537], [0.448, 0.584], [0.242, 0.584], [0.191, 0.533], [0.191, 0.167], [0.242, 0.116], [0.45, 0.116], [0.499, 0.165], [0.499, 0.274], [0.349, 0.274], [0.349, 0.39], [0.631, 0.39], [0.631, 0.115], [0.516, 0], [0.17, 0]]],
  H: [0.698, [[0.065, 0.7], [0.201, 0.7], [0.201, 0.407], [0.497, 0.407], [0.497, 0.7], [0.633, 0.7], [0.633, 0], [0.497, 0], [0.497, 0.291], [0.201, 0.291], [0.201, 0], [0.065, 0]]],
  T: [0.584, [[0.224, 0.585], [0.015, 0.585], [0.015, 0.7], [0.569, 0.7], [0.569, 0.585], [0.36, 0.585], [0.36, 0], [0.224, 0]]],
  C: [0.655, [[0.055, 0.115], [0.055, 0.585], [0.17, 0.7], [0.512, 0.7], [0.625, 0.587], [0.625, 0.48], [0.489, 0.48], [0.489, 0.537], [0.442, 0.584], [0.242, 0.584], [0.191, 0.533], [0.191, 0.167], [0.242, 0.116], [0.442, 0.116], [0.489, 0.163], [0.489, 0.22], [0.625, 0.22], [0.625, 0.113], [0.512, 0], [0.17, 0]]],
  Y: [0.634, [[0.249, 0.286], [0, 0.7], [0.149, 0.7], [0.316, 0.413], [0.318, 0.413], [0.485, 0.7], [0.634, 0.7], [0.385, 0.286], [0.385, 0], [0.249, 0]]],
};
const CAP = 0.7;
const SPACE = 0.272;
const TRACKING = -0.045;
const LEADING = 0.8;
// The least there is between two letters: a T and a Y as the font sets them
// run into each other, and a hole cannot.
const APART = 0.045;
// Half the width of a letter's upright, which is what the page goes in by.
export const HALF_STEM = 0.068;

/** The words set in `lines`, from the top left of their own box, down the
 *  page: the box, the letters, and the middle of the upright of letter
 *  `into` ([line, place in it]). */
function set(lines, into) {
  const letters = [];
  let focus = null;
  let w = 0;
  lines.forEach((line, row) => {
    let x = 0;
    let end = -APART;
    [...line].forEach((c, i) => {
      if (c === " ") {
        x += SPACE + TRACKING;
        return;
      }
      const [advance, points] = GLYPHS[c];
      const xs = points.map(([px]) => px);
      x = i === 0 ? -Math.min(...xs) : Math.max(x, end + APART - Math.min(...xs));
      end = x + Math.max(...xs);
      const down = (y) => row * LEADING + CAP - y;
      letters.push(points.map(([px, y]) => [+(x + px).toFixed(4), +down(y).toFixed(4)]));
      w = Math.max(w, end);
      if (row === into[0] && i === into[1]) focus = [x + (c === "T" ? 0.292 : 0.138), down(CAP / 2)];
      x += advance + TRACKING;
    });
  });
  return { w: +w.toFixed(4), h: +((lines.length - 1) * LEADING + CAP).toFixed(4), letters, focus };
}

export const CUT = {
  // In by the T, which is the middle of the line.
  wide: set(["NIGHT CITY"], [0, 4]),
  tall: set(["NIGHT", "CITY"], [1, 1]),
};

/** The sheet as an SVG path, its hole the letters: `far` ems of it all round. */
export function pathOf({ letters }, far = 40) {
  const line = (points) => `M${points.map((p) => p.join(" ")).join("L")}Z`;
  return line([[-far, -far], [far, -far], [far, far], [-far, far]]) + letters.map(line).join("");
}

const clamp = (n) => Math.min(1, Math.max(0, n));

/** How far in the page has gone, `p` of the way through the chapter: 0 while
 *  the words are read, 1 once the sheet is out of the way. */
export const into = (p) => clamp((p - 0.14) / 0.42);

/** How much larger the sheet is by then. Each stretch of scroll makes it as
 *  many times larger as the last, which is what coming nearer looks like. */
export const grown = (t, most) => most ** (t * t * (3 - 2 * t));
