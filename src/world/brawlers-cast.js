// src/world/brawlers-cast.js: who the story has David fight (roam/story.js),
// made to be hit by the rules and in the hand of brawlers.js.
//
// Katsuo Tanaka, of Arasaka Academy: a blue bowl of hair, long behind, the
// school's blazer and a tie, and a fighting chip whose lines burn red in his
// hands. Maelstrom, four of them, more chrome than skin, all their eyes red.
// And Arasaka's guards: black plate, a red slit to see through, and one in a
// suit who tells the rest of them.
//
// Metres, facing +z, the left hand at +x; every piece on a joint (JOINTS).
import { K, PART, createTroupe, sheet } from "./brawlers.js";

const { hips, chest, head, armL, foreL, armR, foreR, legL, shinL, legR, shinR } = PART;

/** From the neck down. `wide` over all; `coat` how low what is worn goes;
 *  `arm`, `hand`: what those are made of, a side each if two are given. */
function body(m, { wide: w = 1, coat = 0, arm = K.COAT, hand = K.GLOVE, belt = K.TRIM, thick = 1 }) {
  const side = (k, s) => (Array.isArray(k) ? k[s > 0 ? 0 : 1] : k);
  m.piece([[0, 0.86, 0, 0.145 * w, 0.115], [0, 1.02, 0, 0.152 * w, 0.12]], K.LEGS, hips);
  if (coat) m.piece([[0, coat, -0.02, 0.2 * w, 0.17], [0, 1.03, 0, 0.165 * w, 0.135]], K.COAT, hips, 8);
  m.piece([[0, 1.0, 0, 0.158 * w, 0.125], [0, 1.24, 0.008, 0.19 * w, 0.142], [0, 1.42, 0, 0.212 * w, 0.13], [0, 1.5, -0.004, 0.1, 0.085]], K.COAT, chest, 8);
  m.piece([[0, 1.0, 0, 0.162 * w, 0.129], [0, 1.045, 0, 0.165 * w, 0.132]], belt, chest, 8);
  for (const [s, a, f, l, h] of [[1, armL, foreL, legL, shinL], [-1, armR, foreR, legR, shinR]]) {
    const x = s * (0.21 + 0.05 * (w - 1));
    m.piece([[x * 0.95, 1.47, 0, 0.072 * w, 0.072], [x + s * 0.02, 1.4, 0, 0.077 * w * thick, 0.075], [x + s * 0.03, 1.12, 0, 0.052 * w * thick, 0.054]], side(arm, s), a);
    m.piece([[x + s * 0.03, 1.16, 0, 0.053 * w * thick, 0.055], [x + s * 0.03, 0.93, 0, 0.043 * w * thick, 0.045]], side(arm, s), f);
    m.piece([[x + s * 0.03, 0.94, 0.004, 0.041, 0.047], [x + s * 0.03, 0.87, 0.008, 0.05, 0.056], [x + s * 0.03, 0.79, 0.012, 0.045, 0.054]], side(hand, s), f);
    m.piece([[s * 0.09, 0.96, 0, 0.085 * w, 0.09], [s * 0.11, 0.48, 0.01, 0.058, 0.062]], K.LEGS, l);
    m.piece([[s * 0.11, 0.52, 0.01, 0.059, 0.063], [s * 0.118, 0.1, -0.005, 0.047, 0.052]], K.LEGS, h);
    m.piece([[s * 0.118, 0.14, -0.005, 0.054, 0.058], [s * 0.118, 0.055, 0.035, 0.056, 0.098], [s * 0.118, 0, 0.05, 0.058, 0.125]], K.BOOT, h);
  }
}
/** A head with a face on it: jaw, skull, nose, brows, eyes, a mouth. */
function face(m, { eyes = K.DARK, scowl = 0.012 } = {}) {
  m.piece([[0, 1.45, 0, 0.05], [0, 1.56, 0.01, 0.048]], K.HEAD, head, 8);
  m.piece([[0, 1.505, 0.042, 0.03, 0.035], [0, 1.55, 0.022, 0.062, 0.076], [0, 1.625, 0.012, 0.077, 0.094], [0, 1.72, 0, 0.078, 0.096], [0, 1.77, -0.01, 0.05, 0.065]], K.HEAD, head, 10);
  m.piece([[0, 1.575, 0.11, 0.013, 0.014], [0, 1.625, 0.102, 0.008, 0.008]], K.HEAD, head, 4);
  for (const s of [1, -1]) {
    m.piece([[s * 0.033, 1.622, 0.092, 0.018, 0.009], [s * 0.033, 1.636, 0.09, 0.017, 0.009]], eyes, head, 4);
    m.piece([[s * 0.034, 1.648 - scowl * 0.2, 0.094, 0.021, 0.008], [s * 0.036, 1.656 + scowl * 0.2, 0.093, 0.02, 0.008]], K.DARK, head, 4);
  }
  m.piece([[0.004, 1.543, 0.087, 0.022, 0.008], [0.004, 1.549, 0.088, 0.024, 0.008]], K.DARK, head, 4);
}

function katsuo() {
  const m = sheet();
  body(m, { belt: K.DARK, arm: K.COAT, hand: K.HEAD, coat: 0.84 });
  // The blazer open on a shirt and a tie; its shield; red down its edges.
  m.piece([[0, 1.22, 0.128, 0.03, 0.022], [0, 1.4, 0.112, 0.062, 0.03], [0, 1.5, 0.06, 0.07, 0.04]], K.CLOTH, chest, 6);
  m.piece([[0, 1.18, 0.152, 0.012, 0.008], [0, 1.24, 0.15, 0.026, 0.01], [0, 1.44, 0.132, 0.014, 0.01], [0, 1.47, 0.118, 0.02, 0.012]], K.DARK, chest, 4);
  m.piece([[0.105, 1.3, 0.128, 0.024, 0.012], [0.105, 1.36, 0.124, 0.03, 0.012]], K.CLOTH, chest, 4);
  for (const s of [1, -1]) m.piece([[s * 0.05, 1.2, 0.146, 0.01, 0.01], [s * 0.085, 1.4, 0.122, 0.016, 0.012], [s * 0.074, 1.49, 0.07, 0.014, 0.012]], K.TRIM, chest, 4);
  face(m, { scowl: 0.05 });
  // The hair: a bowl cut straight over the brow, and long down his neck.
  m.piece([[0, 1.655, 0.0, 0.1, 0.113], [0, 1.74, -0.006, 0.104, 0.12], [0, 1.81, -0.014, 0.078, 0.096], [0, 1.84, -0.018, 0.03, 0.04]], K.HAIR, head, 12);
  m.piece([[0, 1.36, -0.085, 0.05, 0.016], [0, 1.5, -0.085, 0.092, 0.036], [0, 1.68, -0.05, 0.1, 0.07]], K.HAIR, head, 8);
  for (const s of [1, -1]) m.piece([[s * 0.09, 1.52, 0.0, 0.006, 0.014], [s * 0.093, 1.6, 0.004, 0.012, 0.034], [s * 0.092, 1.68, 0.0, 0.014, 0.06]], K.HAIR, head, 4);
  // What is in the right side of his face, and in his hands.
  m.piece([[-0.074, 1.6, 0.05, 0.012, 0.03], [-0.07, 1.625, 0.06, 0.012, 0.028]], K.TRIM, head, 4);
  for (const [s, f] of [[1, foreL], [-1, foreR]]) {
    const x = s * 0.24;
    for (let i = 0; i < 4; i++) m.piece([[x - 0.03 + i * 0.02, 0.8, 0.066, 0.004, 0.006], [x - 0.03 + i * 0.02, 0.87, 0.064, 0.004, 0.006]], K.MARK, f, 4);
    m.piece([[x, 0.875, 0.058, 0.034, 0.006], [x, 0.884, 0.057, 0.034, 0.006]], K.MARK, f, 4);
  }
  return m.done();
}

function maelstrom(i) {
  const m = sheet();
  const chrome = K.TRIM;
  if (i === 0) {
    // A plate for a face, and six red eyes let into it.
    body(m, { wide: 1.08, arm: [K.COAT, chrome], hand: [K.GLOVE, chrome], coat: 0.8 });
    m.piece([[0, 1.45, 0, 0.052], [0, 1.56, 0.005, 0.052]], K.DARK, head, 8);
    m.piece([[0, 1.51, 0.03, 0.045, 0.055], [0, 1.6, 0.012, 0.08, 0.1], [0, 1.72, 0, 0.083, 0.102], [0, 1.79, -0.01, 0.045, 0.06]], K.HEAD, head, 10);
    m.piece([[0, 1.565, 0.09, 0.058, 0.03], [0, 1.7, 0.09, 0.066, 0.03]], K.DARK, head, 6);
    for (const [x, y] of [[-0.036, 1.672], [0.0, 1.68], [0.036, 1.672], [-0.024, 1.635], [0.024, 1.635], [0, 1.6]]) m.piece([[x, y - 0.012, 0.122, 0.012, 0.008], [x, y + 0.012, 0.121, 0.012, 0.008]], K.MARK, head, 6);
  } else if (i === 1) {
    // A hood up, one long slit of red.
    body(m, { wide: 0.96, coat: 0.56 });
    m.piece([[0, 1.46, -0.01, 0.11, 0.11], [0, 1.6, -0.012, 0.115, 0.125], [0, 1.74, -0.02, 0.1, 0.115], [0, 1.83, -0.04, 0.03, 0.045]], K.COAT, head, 8);
    m.piece([[0, 1.52, 0.055, 0.058, 0.06], [0, 1.7, 0.05, 0.07, 0.065]], K.DARK, head, 8);
    m.piece([[0, 1.632, 0.108, 0.056, 0.012], [0, 1.65, 0.107, 0.056, 0.012]], K.MARK, head, 6);
    for (const s of [1, -1]) m.piece([[s * 0.03, 1.5, 0.1, 0.012, 0.014], [s * 0.05, 1.57, 0.085, 0.012, 0.014]], chrome, head, 4);
  } else if (i === 2) {
    // Cables for hair, a jaw of steel under a man's brow.
    body(m, { wide: 1, arm: chrome, hand: chrome, belt: K.MARK });
    face(m, { eyes: K.MARK });
    m.piece([[0, 1.49, 0.045, 0.036, 0.04], [0, 1.55, 0.03, 0.066, 0.08], [0, 1.585, 0.024, 0.076, 0.094]], chrome, head, 8);
    for (let j = 0; j < 7; j++) { const a = -1.25 + j * 0.42; m.piece([[Math.sin(a) * 0.05, 1.755, -0.01, 0.016], [Math.sin(a) * 0.105, 1.79 + 0.03 * Math.cos(a), -0.05, 0.015], [Math.sin(a) * 0.12, 1.55, -0.12, 0.011]], K.HAIR, head, 5); }
  } else {
    // The big one: shoulders of plate, a dome with a lamp in it.
    body(m, { wide: 1.34, thick: 1.18, arm: chrome, hand: chrome, belt: K.DARK });
    for (const s of [1, -1]) m.piece([[s * 0.24, 1.4, 0, 0.12, 0.115], [s * 0.235, 1.5, 0, 0.1, 0.1], [s * 0.22, 1.545, 0, 0.05, 0.06]], K.HEAD, chest, 8);
    m.piece([[0, 1.48, 0.01, 0.085, 0.09], [0, 1.6, 0.012, 0.105, 0.115], [0, 1.72, 0, 0.1, 0.11], [0, 1.8, -0.01, 0.05, 0.06]], K.HEAD, head, 10);
    m.piece([[0, 1.6, 0.1, 0.05, 0.03], [0, 1.69, 0.095, 0.05, 0.03]], K.DARK, head, 8);
    m.piece([[0, 1.622, 0.118, 0.026, 0.02], [0, 1.668, 0.115, 0.026, 0.02]], K.MARK, head, 8);
    for (const y of [1.14, 1.23, 1.32]) m.piece([[0, y, 0.142, 0.07, 0.02], [0, y + 0.035, 0.146, 0.074, 0.02]], chrome, chest, 4);
  }
  return m.done();
}

function arasaka(i) {
  const m = sheet();
  if (i === 3) {
    // The one in a suit.
    body(m, { arm: K.COAT, hand: K.GLOVE, belt: K.DARK, coat: 0.8 });
    m.piece([[0, 1.22, 0.128, 0.03, 0.022], [0, 1.4, 0.112, 0.06, 0.03], [0, 1.5, 0.06, 0.068, 0.04]], K.CLOTH, chest, 6);
    m.piece([[0, 1.18, 0.152, 0.012, 0.008], [0, 1.25, 0.15, 0.024, 0.01], [0, 1.47, 0.118, 0.017, 0.012]], K.MARK, chest, 4);
    face(m);
    m.piece([[0, 1.69, -0.012, 0.085, 0.1], [0, 1.76, -0.012, 0.076, 0.092], [0, 1.795, -0.02, 0.03, 0.045]], K.HAIR, head, 10);
    m.piece([[0, 1.618, 0.086, 0.07, 0.02], [0, 1.65, 0.084, 0.072, 0.02]], K.DARK, head, 6);
    return m.done();
  }
  body(m, { wide: 1.1, belt: K.DARK, arm: K.COAT, hand: K.GLOVE });
  // Plate over the chest, the shoulders, the thighs and the shins.
  m.piece([[0, 1.12, 0.03, 0.15, 0.13], [0, 1.28, 0.03, 0.19, 0.145], [0, 1.41, 0.02, 0.18, 0.13], [0, 1.45, 0.01, 0.13, 0.1]], K.TRIM, chest, 6);
  m.piece([[0, 1.3, 0.165, 0.03, 0.014], [0, 1.36, 0.16, 0.03, 0.014]], K.MARK, chest, 6);
  for (const [s, a, l, h] of [[1, armL, legL, shinL], [-1, armR, legR, shinR]]) {
    m.piece([[s * 0.25, 1.32, 0, 0.082, 0.092], [s * 0.245, 1.44, 0, 0.092, 0.1], [s * 0.225, 1.51, 0, 0.05, 0.06]], K.TRIM, a, 6);
    m.piece([[s * 0.255, 1.345, 0.012, 0.085, 0.094], [s * 0.254, 1.362, 0.012, 0.087, 0.096]], K.MARK, a, 6);
    m.piece([[s * 0.115, 0.6, 0.03, 0.068, 0.066], [s * 0.105, 0.86, 0.02, 0.09, 0.09]], K.TRIM, l, 6);
    m.piece([[s * 0.118, 0.16, 0.02, 0.054, 0.056], [s * 0.114, 0.47, 0.03, 0.066, 0.066]], K.TRIM, h, 6);
  }
  // The helmet: a crest front to back, one slit.
  m.piece([[0, 1.46, 0.0, 0.075, 0.08], [0, 1.54, 0.012, 0.092, 0.108], [0, 1.66, 0.006, 0.106, 0.126], [0, 1.76, -0.008, 0.09, 0.108], [0, 1.82, -0.02, 0.045, 0.06]], K.HEAD, head, i === 1 ? 6 : 8);
  m.piece([[0, 1.625, 0.115, 0.066, 0.022], [0, 1.65, 0.114, 0.07, 0.022]], K.MARK, head, 6);
  m.piece([[0, 1.5, 0.095, 0.042, 0.03], [0, 1.575, 0.105, 0.05, 0.03]], K.DARK, head, 6);
  if (i !== 1) m.piece([[0, 1.72, 0.03, 0.014, 0.1], [0, 1.86, -0.03, 0.01, 0.075]], K.TRIM, head, 4);
  return m.done();
}

/** The man off the container, of "Lucky You": bones in a long coat, a hole in his
 *  chest with a light in it, and for a right arm the thing that killed Pilar. */
function psycho() {
  const m = sheet();
  body(m, { wide: 0.86, thick: 0.8, coat: 0.34, arm: [K.COAT, K.COAT], hand: [K.HEAD, K.TRIM], belt: K.DARK });
  m.piece([[0, 1.06, 0.112, 0.05, 0.03], [0, 1.28, 0.112, 0.074, 0.04], [0, 1.46, 0.07, 0.062, 0.04]], K.HEAD, chest, 8);
  m.piece([[0, 1.15, 0.142, 0.012, 0.014], [0, 1.26, 0.15, 0.034, 0.014], [0, 1.38, 0.142, 0.014, 0.014]], K.DARK, chest, 6);
  for (const y of [1.2, 1.25, 1.3, 1.345]) for (const s of [1, -1]) m.piece([[s * 0.011, y - 0.011, 0.162, 0.008, 0.006], [s * 0.011, y + 0.011, 0.162, 0.008, 0.006]], K.MARK, chest, 4);
  face(m, { eyes: K.CLOTH, scowl: 0.06 });
  m.piece([[0, 1.525, 0.088, 0.024, 0.01], [0, 1.556, 0.09, 0.026, 0.01]], K.DARK, head, 5);
  for (const [z, y, r] of [[0.04, 1.79, 0.05], [-0.01, 1.8, 0.07], [-0.055, 1.775, 0.05]]) m.piece([[0, y - 0.02, z, 0.016, 0.022], [0.006, y + r, z - 0.012, 0.003, 0.004]], K.HAIR, head, 4);
  for (const s of [1, -1]) m.piece([[s * 0.075, 1.4, -0.05, 0.005, 0.01], [s * 0.082, 1.56, -0.04, 0.014, 0.03], [s * 0.076, 1.7, -0.03, 0.014, 0.034]], K.HAIR, head, 4);
  // From the elbow down: a barrel, four leaves of it, a light in its mouth.
  const x = -0.24;
  m.piece([[x, 1.1, 0.004, 0.056, 0.058], [x, 0.94, 0.006, 0.07, 0.072], [x, 0.78, 0.01, 0.062, 0.064], [x, 0.7, 0.012, 0.072, 0.074]], K.TRIM, foreR, 8);
  m.piece([[x, 0.71, 0.012, 0.05, 0.05], [x, 0.695, 0.012, 0.05, 0.05]], K.MARK, foreR, 8);
  for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) m.piece([[x + u * 0.06, 1.0, v * 0.06, 0.014], [x + u * 0.11, 0.86, v * 0.11, 0.018], [x + u * 0.1, 0.7, v * 0.1, 0.006]], K.TRIM, foreR, 4);
  return m.done();
}

const PALE = ["#e9cdb4", "#8a6a86"];
const CHROME = ["#c4cede", "#5b6684"];
const RED = ["#ff3148", "#ff3148"];
const KATSUO = [{ name: "Katsuo Tanaka", tall: 1.04, wide: 1, COAT: ["#4a4a60", "#22223a"], TRIM: ["#b8263c", "#5c1024"], LEGS: ["#383a50", "#1a1a2e"], BOOT: ["#2a2434", "#120f1c"], GLOVE: PALE, HEAD: PALE, MARK: ["#ff5a78", "#ff5a78"], HAIR: ["#27c4d8", "#0f5a7c"], CLOTH: ["#eef2f6", "#9aa6c0"] }];
const MAELSTROM = [
  { name: "Maelstrom", tall: 1.05, wide: 1, COAT: ["#3a3040", "#16101c"], TRIM: CHROME, LEGS: ["#4a2430", "#200f1a"], BOOT: ["#2a2434", "#120f1c"], GLOVE: ["#2a2434", "#120f1c"], HEAD: CHROME, MARK: RED },
  { name: "Maelstrom", tall: 0.98, wide: 1, COAT: ["#8a1f2c", "#3c0c1a"], TRIM: CHROME, LEGS: ["#33304a", "#17152a"], BOOT: ["#4a4458", "#211d30"], GLOVE: ["#33304a", "#17152a"], HEAD: CHROME, MARK: RED },
  { name: "Maelstrom", tall: 1.02, wide: 1, COAT: ["#2f3448", "#131628"], TRIM: CHROME, LEGS: ["#2a2434", "#120f1c"], BOOT: ["#5b4a3c", "#2b2022"], GLOVE: CHROME, HEAD: ["#d8b8a4", "#74566c"], MARK: RED, HAIR: ["#c22a3c", "#5a1024"] },
  { name: "Maelstrom", tall: 1.1, wide: 1.3, COAT: ["#4a3a44", "#1f1624"], TRIM: ["#9aa6bc", "#454e6a"], LEGS: ["#33304a", "#17152a"], BOOT: ["#2a2434", "#120f1c"], GLOVE: CHROME, HEAD: ["#7a3440", "#34121f"], MARK: RED },
];
const PLATE = { COAT: ["#33364a", "#15162a"], TRIM: ["#5a607c", "#262a42"], LEGS: ["#2c2e42", "#121326"], BOOT: ["#24263a", "#0e0f20"], GLOVE: ["#24263a", "#0e0f20"], HEAD: ["#474c68", "#1c1f36"], MARK: RED };
const ARASAKA = [
  { name: "Arasaka", tall: 1.04, wide: 1.1, ...PLATE },
  { name: "Arasaka", tall: 1.0, wide: 1.1, ...PLATE, HEAD: ["#b8263c", "#5c1024"] },
  { name: "Arasaka", tall: 1.07, wide: 1.1, ...PLATE, TRIM: ["#6c7290", "#2e3350"] },
  { name: "Arasaka", tall: 1.02, wide: 1, COAT: ["#3c3f58", "#181a2e"], TRIM: ["#b8263c", "#5c1024"], LEGS: ["#33364a", "#15162a"], BOOT: ["#1c1a26", "#0b0a12"], GLOVE: ["#1c1a26", "#0b0a12"], HEAD: ["#d8b096", "#74506a"], MARK: ["#d8263c", "#6c1024"], HAIR: ["#2a2632", "#110f18"], CLOTH: ["#eef2f6", "#9aa6c0"] },
];

const PSYCHO = [{ name: "", tall: 1.1, wide: 0.92, COAT: ["#6a5f48", "#241f26"], TRIM: ["#a8b0b0", "#3c4450"], LEGS: ["#4a4438", "#1a181e"], BOOT: ["#33302c", "#121116"], GLOVE: ["#c8b8a0", "#4a4450"], HEAD: ["#c8b8a0", "#4a4450"], MARK: ["#8affb0", "#8affb0"], HAIR: ["#9a9488", "#3a3640"], CLOTH: ["#f0ecd8", "#b8b4a0"] }];

export const createPsycho = (picture, options) => createTroupe(picture, PSYCHO, psycho, options);
export const createKatsuo = (picture, options) => createTroupe(picture, KATSUO, katsuo, options);
export const createMaelstrom = (picture, options) => createTroupe(picture, MAELSTROM, maelstrom, options);
export const createArasaka = (picture, options) => createTroupe(picture, ARASAKA, arasaka, options);
