import { BLACK, WHITE, YELLOW, out, ramp } from "./ink.js";

// Brush lettering shares a 100-unit cap height. Overdraw neighbouring
// strokes in one pass so there are no seams through the keyline.
const marks = {
  コ: "M0 13 91 -2 85 89 -5 97 -2 74 62 70 66 24 3 32Z",
  ォ: "M-1 42 37 38 32 18 48 15 50 37 68 32 65 48 50 52 52 93 27 91 34 83 35 63 8 84 -4 75 26 53 0 58Z",
  カ: "M-2 28 31 24 34 1 52 -4 50 18 89 12 78 92 51 93 44 77 61 77 67 36 47 41 Q35 88 -9 99L10 78 -4 83Q18 65 26 44L-8 50Z",
  チ: "M4 16Q41 11 73 -6L87 9 55 21 55 32 91 25 84 46 56 48Q49 85 -3 99L13 82 4 87Q28 68 33 52L-5 60 -8 41 35 35 36 25 5 35Z",
  サ: "M-8 26 21 25 20 5 40 2 39 21 59 17 57 -2 79 -8 78 14 98 10 91 29 76 29Q69 78 25 99L42 78 32 85Q53 57 56 33L37 35 34 60 29 55 24 66 21 39 -2 44Z",
  キ: "M5 22 32 16 22 -2 44 -7 51 11 85 3 81 19 57 27 62 40 94 31 93 50 69 54 81 80 74 78 75 93 57 99 47 61 -4 77 0 58 41 45 36 31 7 41Z",
  ト: "M17 99 11 74 20 80 19 3 42 -4 40 29 93 44 74 67 39 48 34 99 29 84Z",
  ン: "M2 14 40 24 28 44 -2 21ZM0 79Q51 63 97 -4L87 24 98 15Q62 73 10 100L12 93 7 96Z",
  ュ: "M0 44 58 31 66 38 55 80 75 75 72 91 -8 100 -6 83 36 82 44 51 1 60Z",
  ッ: "M2 45 20 41 20 64 7 72ZM26 33 40 32 42 56 28 61ZM13 98Q55 71 59 28L79 30Q63 81 13 98Z",
  ゛: "M-6 -13 10 -20 18 6 4 9ZM14 -22 32 -29 37 -4 24 -3Z",
};
const strokes = {
  // ゴォォ, カチッ, ザッ, ギュン and ドン
  rail: [
    ["コ", 0, 0, 1.25],
    ["゛", 86, 0, 1.22],
    ["ォ", 116, 32, 0.93],
    ["ォ", 179, 64, 0.66],
  ],
  click: [
    ["カ", 0, 0, 1],
    ["チ", 90, 8, 0.96],
    ["ッ", 160, 16, 0.83],
  ],
  step: [
    ["サ", 0, 0, 1],
    ["゛", 78, 0, 1],
    ["ッ", 95, 12, 0.86],
  ],
  speed: [
    ["キ", 0, 0, 1.16],
    ["゛", 81, -2, 1.2],
    ["ュ", 96, 17, 0.91],
    ["ン", 158, 40, 0.72],
  ],
  hit: [
    ["ト", 0, 0, 1],
    ["゛", 62, 8, 1],
    ["ン", 77, 22, 0.8],
  ],
};

const artwork = {};
function build(mark) {
  const path = new Path2D();
  for (const [key, x, y, k] of strokes[mark]) {
    path.addPath(new Path2D(marks[key]), new DOMMatrix([k, 0, -0.23 * k, k, x, y]));
  }
  return path;
}

export function soundMark(g, mark, x, y, width, angle, life, color = WHITE) {
  if (life < 0 || life > 1) return;
  const path = (artwork[mark] ??= build(mark));
  const snap = out(ramp(-0.04, 0.16, life));
  const scale = (width / (mark === "step" || mark === "hit" ? 168 : 230)) * (0.77 + snap * 0.32 - 0.09 * life);
  g.save();
  g.translate(x, y);
  g.rotate(angle - (1 - snap) * 0.13);
  g.scale(scale, scale);
  g.lineJoin = "round";
  g.globalAlpha *= ramp(1, 0.87, life);
  g.fillStyle = YELLOW;
  g.translate(4, 8);
  g.fill(path);
  g.translate(-4, -8);
  g.strokeStyle = color === BLACK ? WHITE : BLACK;
  g.lineWidth = 11;
  g.stroke(path);
  g.fillStyle = color;
  g.fill(path);
  g.restore();
}

// Stage names. The long diagonals overrun the cap line and occasionally
// cut through the next letter, like the entrance lettering.
const latin = {
  D: "M-6 9Q104 -23 101 29Q98 98 0 147L6 130 -8 138 3 50 6 78 9 24 -21 31ZM32 29 24 100Q57 75 66 46 71 17 32 29Z",
  A: "M-15 136 46 2 75 -6 94 115 84 110 74 144 63 90 27 102 18 126 15 114 8 134ZM38 76 60 67 54 30Z",
  V: "M-9 9 23 -7 36 86 69 2 126 -15 111 -1 98 6 29 145 26 126 15 147Z",
  I: "M-9 10 35 -5 23 12 13 124 -14 146 -5 119 -17 136Z",
  L: "M0 8 38 -12 16 99 101 74 79 111 33 123 48 114 -18 140Z",
  U: "M6 5 44 -13 17 92Q15 116 43 88L67 5 104 -11 73 107Q32 148 1 135L7 128Q-20 121 -10 80Z",
  C: "M90 40 67 54 73 25Q30 48 24 97 22 121 90 67L70 109 94 88Q68 131 7 142L11 136Q-22 127 1 76 39 -4 103 -8Z",
  Y: "M-8 3 26 -5 40 47 78 -9 139 -33 109 -8 51 71 32 130 22 119 5 153 20 71Z",
  // (The crew's: crew.js.)
  M: "M-14 140 12 8 40 -8 58 62 94 -6 122 -16 112 118 94 140 90 46 64 104 47 100 34 42 14 130Z",
  N: "M-12 138 10 6 40 -10 66 80 78 -2 106 -16 88 126 62 143 32 54 14 126Z",
  E: "M-6 8 96 -16 80 16 33 25 29 54 80 43 67 69 26 78 21 107 90 90 66 124 -14 143Z",
  O: "M54 -12Q112 -14 98 62 82 130 28 142 -20 140 -7 76 8 6 54 -12ZM51 24Q22 36 21 84 24 115 41 110 69 98 71 52 70 22 51 24Z",
  R: "M-14 141 8 8 62 -13Q110 -8 86 44L64 64 118 122 80 142 39 78 22 84 13 128ZM34 22 28 56Q63 48 62 24 56 14 34 22Z",
  B: "M-12 141 6 6 66 -13Q100 -4 76 44L61 55Q99 62 79 104 56 139 -12 141ZM32 20 30 46Q57 40 55 22ZM28 70 22 110Q53 106 55 82 50 66 28 70Z",
  K: "M-12 141 10 4 38 -10 31 48 86 -14 124 -22 60 56 116 116 74 142 35 76 24 88 14 130Z",
  W: "M-12 6 22 -11 26 86 57 20 75 16 79 82 110 -9 146 -26 94 130 70 140 57 68 28 135 3 142Z",
  P: "M-14 144 8 8 64 -13Q115 -6 86 50 62 82 24 86L12 134ZM34 22 28 62Q65 54 65 26 58 14 34 22Z",
  F: "M-12 144 4 8 104 -18 86 17 34 26 30 57 82 46 66 73 26 82 14 130Z",
  S: "M104 -14 84 25Q40 14 34 36L73 62Q94 84 65 116 36 143 -22 134L-4 104Q45 116 51 92L14 66Q-9 44 18 14 42 -14 104 -14Z",
  T: "M-18 12 118 -20 96 15 63 22 42 126 12 146 32 28 -10 37Z",
  H: "M-14 141 10 4 40 -10 31 50 66 43 74 -7 106 -20 86 124 58 142 64 72 28 80 16 130Z",
  テ: "M6 4 75 -2 70 15 11 19ZM1 31 90 23 80 42 54 45Q48 84 5 95L11 86 -1 90Q30 69 34 48L-4 53Z",
  イ: "M-5 56Q35 37 72 -6L91 4 54 40 56 91 35 98 35 55 0 68Z",
  ヒ: "M5 0 26 0 24 34 78 15 85 32 24 53 24 72 83 68 76 89 17 92 4 83Z",
  ル: "M16 10 36 6Q34 73 -6 95L-18 88Q14 56 16 10ZM42 -3 61 -6 58 61 92 30 87 60 42 94Z",
  ー: "M-2 42 91 32 84 52 3 59Z",
  シ: "M12 2 51 8 41 23 5 13ZM-3 29 32 36 24 55 -6 41ZM6 73Q47 68 96 7L90 36Q64 78 10 97Z",
};

function signature(david) {
  const word = new Path2D();
  const letters = david ? "DAVID" : "LUCY";
  const offsets = david ? [0, 92, 185, 290, 338] : [8, 93, 199, 298];
  for (let i = 0; i < letters.length; i++) {
    const x = offsets[i];
    word.addPath(new Path2D(latin[letters[i]]), new DOMMatrix([1, -0.05, -0.27, 1, x, -0.04 * x]));
  }
  const kana = new Path2D();
  const chars = david ? "テイヒット" : "ルーシー";
  for (let i = 0; i < chars.length; i++) {
    const letter = chars[i];
    const tr = new DOMMatrix([0.25, 0, -0.04, 0.25, i * 27, 0]);
    kana.addPath(new Path2D(latin[letter] || marks[letter]), tr);
    if (david && i % 2 === 0) kana.addPath(new Path2D(marks["゛"]), tr.translate(67, -4));
  }
  return { word, kana };
}

export function title(g, david, x, y, size, t, tint) {
  const { word, kana } = (artwork[david ? "david" : "lucy"] ??= signature(david));
  const snap = out(ramp(0, 0.23, t));
  const scale = (size / 480) * (1.16 - 0.2 * snap + 0.048 * t);
  g.save();
  g.translate(x, y);
  g.rotate(-0.087 + 0.026 * t);
  g.scale(scale, scale);
  g.translate((david ? -195 : -185) + 94 * (1 - snap), -53);
  g.beginPath();
  g.rect(-93, -94, 650 * snap, 360);
  g.clip();
  g.lineJoin = "round";
  g.fillStyle = tint;
  g.translate(2, 12);
  g.fill(word, "evenodd");
  g.translate(-2, -12);
  g.strokeStyle = WHITE;
  g.lineWidth = 7;
  g.stroke(word);
  g.fillStyle = BLACK;
  g.fill(word, "evenodd");
  // Ink breaks along the two main cuts of the nib.
  for (const [a, b, c, d] of [
    [-12, 77, 190, 38],
    [86, 94, 217, 70],
    [300, 27, 427, -22],
    [249, 91, 407, 43],
  ]) {
    g.beginPath();
    g.moveTo(a, b);
    g.lineTo(c, d);
    g.lineTo(a + 14, b + 2.6);
    g.fillStyle = WHITE;
    g.fill();
  }
  g.fillStyle = BLACK;
  g.beginPath();
  g.moveTo(-92, 179);
  g.quadraticCurveTo(103, 129, 466, 105);
  g.lineTo(317, 127);
  g.lineTo(360, 125);
  g.lineTo(210, 144);
  g.lineTo(74, 173);
  g.lineTo(122, 158);
  g.fill();
  g.translate(223, 156);
  g.rotate(-0.085);
  g.fillStyle = WHITE;
  g.beginPath();
  g.moveTo(-7, -3);
  g.lineTo(david ? 153 : 120, -11);
  g.lineTo(david ? 139 : 107, 32);
  g.lineTo(-14, 32);
  g.fill();
  g.fillStyle = BLACK;
  g.fill(kana);
  g.restore();
}

// How far each letter takes the pen.
const PEN = { A: 92, B: 94, C: 90, D: 104, E: 88, F: 80, H: 104, I: 44, K: 102, L: 78, M: 128, N: 106, O: 100, P: 92, R: 100, S: 92, T: 88, U: 104, V: 104, W: 132, Y: 100 };
/** A name in the same hand, any of them, `size` across, centred on (x, y);
 *  `t` how far through its time on the screen it is. */
export function callsign(g, word, x, y, size, t, tint) {
  const { path, long } = (artwork[`call ${word}`] ??= (() => {
    const p = new Path2D();
    let at = 0;
    for (const letter of word) {
      p.addPath(new Path2D(letter === "I" ? "M-10 141 8 8 42 -10 28 124Z" : latin[letter]), new DOMMatrix([1, -0.05, -0.27, 1, at, -0.05 * at]));
      at += PEN[letter];
    }
    return { path: p, long: at };
  })());
  const snap = out(ramp(0, 0.2, t));
  const scale = (size / Math.max(long, 104)) * (1.3 - 0.3 * snap + 0.05 * t);
  g.save();
  g.translate(x, y);
  g.rotate(-0.06 + 0.02 * t);
  g.scale(scale, scale);
  g.translate(-long / 2 + 16, -66 + long * 0.025);
  g.lineJoin = "round";
  g.translate(9, 13);
  g.fillStyle = tint;
  g.fill(path, "evenodd");
  g.lineWidth = 13;
  g.strokeStyle = tint;
  g.stroke(path);
  g.translate(-9, -13);
  g.strokeStyle = BLACK;
  g.lineWidth = 17;
  g.stroke(path);
  g.fillStyle = WHITE;
  g.fill(path, "evenodd");
  // Two breaks in it, where the nib ran dry.
  g.save();
  g.clip(path, "evenodd");
  g.fillStyle = BLACK;
  for (const [a, b, c] of [[88, 60, 3.2], [36, 14, 2.2]]) {
    g.beginPath();
    g.moveTo(-40, a + 12);
    g.lineTo(long + 40, b - long * 0.05);
    g.lineTo(long * 0.6, (a + b) / 2 + c - long * 0.02);
    g.fill();
  }
  g.restore();
  g.restore();
}
