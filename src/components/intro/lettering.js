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
