// src/world/inside/low-tide-folk.js: who drinks at the Low Tide on a weekday:
// two divers off shift, a courier with the bag still on, a tunnel racer, an old
// hand with a pipe-fitter's cap, one asleep in a booth, and one who only came
// for the odds. All of them in one draw; plainer than whoever has a name.
//
// Each told as sat (or stood) at (0, 0, 0) facing +z, and put in the room by
// `turned`; a face is drawn from its own chin.
import { skull } from "../crew-model.js";
import { ball as egg, head, spike, wrap } from "../heroes-model.js";
import { blinks } from "./figure.js";
import { ink } from "./kit.js";
import { limbs as limbsOf } from "./low-tide-bartender.js";
import { BOOTHS, STOOLS, STOOL_Z } from "./low-tide-room.js";

const limb = limbsOf(8, 2);
const ball = (m, k, p, at, r, n = 10, from = 0, to = 1) => egg(m, k, p, at, r, Math.min(n, 14), from, to);

const BAR = { seat: 0.79, foot: 0.31, top: 1.11 };
const BOOTH = { seat: 0.48, foot: 0.0, top: 0.76 };
/** at, facing; how they sit; `lean` forward; `build` how broad; `coat`, `leg`,
 *  `hair`, `skin` their paint; `wears` what tells them apart. */
export const FOLK = [
  { at: [STOOLS[0], STOOL_Z], faces: Math.PI + 0.2, ...BAR, lean: 0.17, build: 1.12, coat: "RUST", leg: "NAVY", skin: "TAN", hair: "BLACK", wears: "tanks" },
  { at: [STOOLS[1], STOOL_Z], faces: Math.PI - 0.35, ...BAR, lean: 0.1, build: 0.94, coat: "TEAL", leg: "BLACK", skin: "PALE", hair: "COPPER", wears: "braid" },
  { at: [STOOLS[2], STOOL_Z], faces: Math.PI, ...BAR, lean: 0.24, build: 1.0, coat: "SAND", leg: "NAVY", skin: "DEEP", hair: "BLACK", wears: "bag" },
  { at: [STOOLS[3], STOOL_Z], faces: Math.PI - 0.1, ...BAR, lean: 0.14, build: 0.97, coat: "CORAL", leg: "BLACK", skin: "DEEP", hair: "PALEBLUE", wears: "racer" },
  { at: [STOOLS[4], STOOL_Z], faces: Math.PI + 0.45, ...BAR, lean: 0.2, build: 1.05, coat: "NAVY", leg: "SAND", skin: "TAN", hair: "WHITE", wears: "cap" },
  { at: [-7.0, BOOTHS[1] + 0.68], faces: Math.PI, ...BOOTH, lean: 0.25, build: 1.0, coat: "SAND", leg: "BLACK", skin: "PALE", hair: "BLACK", wears: "hood" },
  { at: [6.78, -2.55], faces: Math.PI / 2 - 0.12, stands: true, seat: 0.9, foot: 0, top: 1.1, lean: 0.05, build: 1.02, coat: "TEAL", leg: "NAVY", skin: "TAN", hair: "COPPER", wears: "scarf" },
];
const CLOTHS = { RUST: ["#b4552e", "#4e2032"], NAVY: ["#2e4a72", "#14213f"], TEAL: ["#2f8c94", "#17405c"], BLACK: ["#2c3044", "#121626"], SAND: ["#c8a878", "#5e4a5a"], CORAL: ["#f0664a", "#7a2440"], TAN: ["#cc8c66", "#6a3c4c"], PALE: ["#ecb898", "#80506c"], DEEP: ["#8a553e", "#452638"], COPPER: ["#e07838", "#6e2c30"], WHITE: ["#e8e4dc", "#7886a6"], PALEBLUE: ["#a8e4ee", "#4a7ca6"] };
const chinOf = (f) => [0, f.seat + 0.655, f.lean * 0.62 + 0.05];

/** A sheet that puts whatever is laid on it at `at`, turned by `a`. */
const turned = (m, [x, z], a) => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return { grid: (rings, k, p, folds) => m.grid(rings.map((r) => r.map(([u, y, v]) => [x + u * c + v * s, y, z - u * s + v * c])), k, p, folds) };
};
const placed = (f, [u, y, v]) => { const [c, s] = [Math.cos(f.faces), Math.sin(f.faces)]; return [f.at[0] + u * c + v * s, y, f.at[1] - u * s + v * c]; };

function someone(m, K, P, f, i) {
  const [body, top, hand] = [P.still, P[`head${i}`], P[`arm${i}`]];
  const [coat, leg, hair, skin, face] = [K[f.coat], K[f.leg], K[f.hair], K[f.skin], K[`${f.skin}_FACE`]];
  const { seat: S, lean: l, build: b } = f;
  const at = (h) => l * h * 0.95; // how far forward, `h` up the back
  for (const s of [1, -1]) {
    const x = s * 0.095 * b;
    if (f.stands) limb(m, leg, body, [[x, S + 0.05, 0, 0.098], [x * 1.1, 0.5, s * 0.03, 0.072], [x * 1.2, 0.1, -0.02, 0.055]], 10);
    else {
      const knee = [x * 1.55, S + 0.075, 0.41];
      limb(m, leg, body, [[x, S + 0.08, -0.06, 0.1 * b], [x * 1.3, S + 0.09, 0.2, 0.088 * b], [...knee, 0.066]], 10);
      limb(m, leg, body, [[...knee, 0.066], [x * 1.55, (S + f.foot) / 2 + 0.06, 0.4, 0.062], [x * 1.4, f.foot + 0.14, s > 0 ? 0.26 : 0.32, 0.05]], 11, true);
    }
    const [fx, fz] = f.stands ? [x * 1.2, -0.02] : [x * 1.4, s > 0 ? 0.26 : 0.32];
    limb(m, K.BOOT, body, [[fx, f.foot + 0.24, fz, 0.06], [fx, f.foot + 0.07, fz, 0.056]], 9);
    limb(m, K.BOOT, body, [[fx, f.foot + 0.045, fz - 0.05, 0.048, 0.042], [fx + s * 0.01, f.foot + 0.045, fz + 0.07, 0.05, 0.042], [fx + s * 0.02, f.foot + 0.035, fz + 0.17, 0.04, 0.03]], 9, true);
  }
  limb(m, coat, body, [[0, S + 0.0, -0.04, 0.175 * b, 0.135], [0, S + 0.16, at(0.16) - 0.03, 0.165 * b, 0.125], [0, S + 0.36, at(0.36) - 0.02, 0.19 * b, 0.13], [0, S + 0.5, at(0.5) - 0.01, 0.175 * b, 0.105], [0, S + 0.59, at(0.59), 0.085, 0.078]], 20);
  limb(m, skin, body, [[0, S + 0.56, at(0.58), 0.052], [0, S + 0.69, at(0.68) + 0.02, 0.048]], 10);
  // The near arm on the bar round a glass; the other lifts one now and then.
  const [ay, rest] = [S + 0.505, f.top + 0.035];
  for (const s of [1, -1]) {
    const p = s < 0 ? hand : body;
    const [sh, el, wr] = [[s * 0.19 * b, ay, at(0.5) - 0.01], [s * 0.285 * b, f.stands ? S + 0.24 : rest + 0.03, at(0.5) + 0.15], [s * 0.09, rest + (s < 0 ? 0.03 : 0), at(0.5) + 0.36]];
    limb(m, coat, p, [[...sh, 0.076 * b], [(sh[0] * 0.55 + el[0] * 0.45), (sh[1] * 0.55 + el[1] * 0.45), (sh[2] * 0.55 + el[2] * 0.45), 0.069 * b], [...el, 0.057], [...wr, 0.041]], 9, true);
    limb(m, skin, p, [[...wr, 0.032, 0.028], [wr[0] - s * 0.02, wr[1], wr[2] + 0.05, 0.04, 0.03], [wr[0] - s * 0.045, wr[1] + 0.005, wr[2] + 0.085, 0.03, 0.026]], 8, true);
    if (s < 0) { const g = [wr[0] + 0.05, wr[1] - 0.045, wr[2] + 0.1]; limb(m, K.DRINK, p, [[...g, 0.03], [g[0], g[1] + 0.07, g[2], 0.034]], 9); limb(m, K.GLASS, p, [[g[0], g[1] + 0.07, g[2], 0.034], [g[0], g[1] + 0.12, g[2], 0.038]], 9); }
  }
  // The head, and what is on it.
  const [, hy, hz] = chinOf(f);
  head(m, face, top, [0, hy, hz], skull(0.079, 0.093), [0.06, 0.073, 0.12, 0.022, 0.0118], 20, 1);
  for (const s of [1, -1]) limb(m, skin, top, [[s * 0.081, hy + 0.068, hz - 0.012, 0.007, 0.01], [s * 0.084, hy + 0.1, hz - 0.014, 0.011, 0.017], [s * 0.081, hy + 0.118, hz - 0.014, 0.006, 0.009]], 6);
  if (f.wears !== "cap" && f.wears !== "hood") ball(m, hair, top, [0, hy + 0.152, hz - 0.02], [0.092, 0.104, 0.112], 18, 0.42, 1);
  const lock = ([x, y, z], way, long, wide, bend = 0.03) => spike(m, hair, top, [x, hy + y, hz + z], way, long, wide, bend);
  if (f.wears === "tanks") {
    for (const s of [1, -1]) { limb(m, K.BRASS, body, [[s * 0.075, S + 0.02, at(0.02) - 0.23, 0.068], [s * 0.075, S + 0.44, at(0.44) - 0.21, 0.068], [s * 0.075, S + 0.52, at(0.5) - 0.2, 0.03]], 12); limb(m, K.STRAP, body, [[s * 0.11, S + 0.12, at(0.1) + 0.11, 0.017], [s * 0.115, S + 0.5, at(0.5) + 0.09, 0.017], [s * 0.1, S + 0.57, at(0.55) - 0.05, 0.017], [s * 0.09, S + 0.4, at(0.4) - 0.16, 0.017]], 6, true); }
    limb(m, K.STRAP, body, [[0, S + 0.24, at(0.24) - 0.1, 0.2, 0.2], [0, S + 0.28, at(0.28) - 0.1, 0.2, 0.2]], 16);
    for (const x of [-0.05, 0, 0.05]) lock([x, 0.24, 0.05], [x * 6, 0.3, -1], 0.1, 0.03);
  } else if (f.wears === "braid") {
    limb(m, hair, top, [[0, hy + 0.13, hz - 0.12, 0.04], [0.02, hy + 0.0, hz - 0.17, 0.036], [0.03, hy - 0.16, hz - 0.2, 0.032], [0.02, hy - 0.33, hz - 0.2, 0.025], [0.02, hy - 0.4, hz - 0.2, 0.008]], 9, true);
    for (const y of [0.04, -0.1, -0.24]) limb(m, K.BRASS, top, [[0.026, hy + y, hz - 0.178 + y * 0.05, 0.039], [0.026, hy + y - 0.018, hz - 0.18 + y * 0.05, 0.039]], 9);
    for (const [x, d] of [[-0.03, -0.9], [0.03, 0.9]]) lock([x, 0.225, 0.075], [d, -0.8, 0.1], 0.13, 0.03);
  } else if (f.wears === "bag") {
    limb(m, K.RUST, body, [[0.02, S + 0.16, at(0.16) - 0.24, 0.19, 0.1], [0.0, S + 0.44, at(0.44) - 0.22, 0.18, 0.09]], 8, true);
    limb(m, K.STRAP, body, [[0.17, S + 0.12, at(0.1) + 0.06, 0.02], [0.0, S + 0.36, at(0.36) + 0.12, 0.02], [-0.15, S + 0.54, at(0.54) + 0.03, 0.02], [-0.1, S + 0.45, at(0.45) - 0.14, 0.02]], 6, true);
    for (let j = 0; j < 7; j++) { const a = (j / 7) * Math.PI * 2; ball(m, hair, top, [Math.cos(a) * 0.068, hy + 0.21 + (j % 2) * 0.03, hz - 0.02 + Math.sin(a) * 0.078], [0.046, 0.044, 0.046], 6); }
  } else if (f.wears === "racer") {
    limb(m, K.WHITE, body, [[0, S + 0.3, at(0.3) - 0.021, 0.186 * b, 0.132], [0, S + 0.36, at(0.36) - 0.019, 0.193 * b, 0.133]], 20);
    limb(m, K.BLACK, body, [[0, S + 0.55, at(0.55), 0.09, 0.088], [0, S + 0.63, at(0.6) + 0.012, 0.078, 0.078]], 14);
    limb(m, K.BLACK, top, [[0, hy + 0.165, hz - 0.004, 0.094, 0.11], [0, hy + 0.195, hz - 0.006, 0.09, 0.106]], 18);
    for (const s of [1, -1]) limb(m, K.BRASS, top, [[s * 0.036, hy + 0.185, hz + 0.095, 0.03], [s * 0.036, hy + 0.188, hz + 0.118, 0.028]], 12);
    for (let j = 0; j < 6; j++) lock([0, 0.25 - j * 0.02, 0.06 - j * 0.035], [0, 1, -0.5 - j * 0.2], 0.1, 0.022);
  } else if (f.wears === "cap") {
    ball(m, K.RUST, top, [0, hy + 0.165, hz - 0.012], [0.097, 0.092, 0.114], 18, 0.5, 1);
    limb(m, K.RUST, top, [[0, hy + 0.172, hz + 0.07, 0.07, 0.008], [0, hy + 0.166, hz + 0.15, 0.052, 0.007]], 12, true);
    wrap(m, hair, top, [0, hz - 0.016], [[hy + 0.07, 0.078, 0.098], [hy + 0.17, 0.09, 0.108]], 1.3, 0.014);
    limb(m, hair, top, [[-0.045, hy + 0.045, hz + 0.076, 0.02], [0, hy + 0.012, hz + 0.092, 0.03], [0.045, hy + 0.045, hz + 0.076, 0.02]], 10, true);
  } else if (f.wears === "hood") {
    wrap(m, coat, top, [0, hz - 0.03], [[hy - 0.04, 0.1, 0.115], [hy + 0.08, 0.112, 0.13], [hy + 0.18, 0.105, 0.13], [hy + 0.25, 0.06, 0.09], [hy + 0.275, 0.01, 0.03]], 0.62, 0.014);
    for (const x of [-0.03, 0.01, 0.04]) lock([x, 0.215, 0.07], [x * 8, -0.9, 0.3], 0.11, 0.022);
  } else if (f.wears === "scarf") {
    limb(m, K.CORAL, body, [[0, S + 0.55, at(0.55), 0.11, 0.105], [0, S + 0.6, at(0.6), 0.118, 0.112], [0, S + 0.65, at(0.6), 0.1, 0.1]], 14, true);
    limb(m, K.CORAL, body, [[0.05, S + 0.57, at(0.57) - 0.1, 0.045, 0.014], [0.07, S + 0.3, -0.17, 0.05, 0.014], [0.07, S + 0.1, -0.17, 0.05, 0.012]], 9, true);
    ball(m, hair, top, [0, hy + 0.265, hz - 0.06], [0.05, 0.045, 0.05], 10);
    lock([0.03, 0.225, 0.075], [-0.95, -0.5, 0.2], 0.12, 0.03);
  }
}

/** `seen()`: where whoever looks is, in the room's own metres. */
export const folkOf = (rim, seen) => {
  const cloths = Object.keys(CLOTHS);
  const kinds = [...cloths, "TAN_FACE", "PALE_FACE", "DEEP_FACE", "BOOT", "STRAP", "BRASS", "DRINK", "GLASS"];
  const limbs = ["still", ...FOLK.flatMap((_, i) => [`head${i}`, `arm${i}`])];
  const looks = FOLK.map(() => 0);
  let before = 0;
  return {
    name: "low_tide_folk",
    kinds,
    paint: { ...CLOTHS, TAN_FACE: CLOTHS.TAN, PALE_FACE: CLOTHS.PALE, DEEP_FACE: CLOTHS.DEEP, BOOT: ["#2a2630", "#100f1a"], STRAP: ["#3c2a30", "#1a1220"], BRASS: ["#e8b058", "#84482f"], DRINK: ["#ffa63c", "#e0682c"], GLASS: ["#cfeef2", "#6fa4ba"] },
    limbs,
    from: Object.fromEntries(limbs.slice(1).map((l) => [l, "still"])),
    joints: Object.fromEntries(FOLK.flatMap((f, i) => [[`head${i}`, placed(f, [0, chinOf(f)[1] - 0.01, chinOf(f)[2] - 0.04])], [`arm${i}`, placed(f, [-0.19 * f.build, f.seat + 0.505, f.lean * 0.47])]])),
    chin: [0, 0, 0],
    key: [0.42, 0.55, -0.6],
    edge: 0.3,
    rim,
    *model(m, K, P) {
      for (const [i, f] of FOLK.entries()) {
        someone(turned(m, f.at, f.faces), K, P, f, i);
        yield;
      }
    },
    helpers: () => /* glsl */ `
      const vec4 CHINS[${FOLK.length}] = vec4[](${FOLK.map((f) => { const [x, y, z] = placed(f, chinOf(f)); return `vec4(${[x, y, z, f.faces].map((v) => v.toFixed(4)).join(", ")})`; }).join(", ")});
      const vec3 IRIS[${FOLK.length}] = vec3[](${["#5a3a24", "#2f8c94", "#3a2418", "#ff8a4a", "#4a7ca6", "#5a3a24", "#6a8a3a"].map(ink).join(", ")});
      vec3 folkFace(vec3 col, vec3 dark, vec2 p, int who, float open) {
        vec2 m = vec2(abs(p.x), p.y);
        col = mix(col, dark, in_(max(max(p.x - 0.008, -p.x - 0.005), max(p.y - 0.074 + 0.35 * m.x, 0.066 - p.y))));
        col = eye(col, vec2(m.x - 0.035, p.y - 0.103), vec2(0.018, 0.0098), 0.12, open, 0.0028, IRIS[who], ${ink("#f2eee8")}, ${ink("#a8a4bc")});
        if (open < 0.3) col = line_(col, stroke(m, vec2(0.018, 0.099), vec2(0.053, 0.101), 0.0022));
        col = line_(col, stroke(m, vec2(0.015, 0.122), vec2(0.056, 0.1275), 0.0031));
        return line_(col, min(stroke(p, vec2(-0.02, 0.0405), vec2(0.004, 0.0392), 0.0014), stroke(p, vec2(0.004, 0.0392), vec2(0.021, 0.042), 0.0012)));
      }
    `,
    glsl: (K) => /* glsl */ `
      if (k == ${K.TAN_FACE} || k == ${K.PALE_FACE} || k == ${K.DEEP_FACE}) {
        int who = (vPart - 1) / 2;
        vec3 q = vBody - CHINS[who].xyz;
        float c = cos(CHINS[who].w), s = sin(CHINS[who].w);
        vec3 h = vec3(q.x * c - q.z * s, q.y, q.x * s + q.z * c);
        lit *= 1.0 - in_(fringed(h.x, 0.152, 0.014, 17.0) - h.y);
        col = mix(shade, LIT[k], lit);
        if (h.z > 0.0) col = folkFace(col, shade, h.xy, who, who == 5 ? 0.0 : 1.0 - uShut);
      } else if (k == ${K.DRINK}) { glow = 0.75; col = LIT[k]; }
      else if (k == ${K.CORAL} || k == ${K.RUST}) col = mix(col, shade, step(0.86, sin(vBody.x * 57.0) * sin(vBody.y * 49.0 + vBody.z * 31.0)) * 0.5);
    `,
    pose(clock) {
      const dt = Math.min(Math.max(clock - before, 0), 0.1);
      before = clock;
      const [ex, , ez] = seen();
      const turns = { shut: blinks(((clock % 9) + 9) % 9, [1.4, 5.2, 7.7]) };
      FOLK.forEach((f, i) => {
        const w = (every, off) => Math.sin((clock / every + off + i * 0.37) * Math.PI * 2);
        const [c, s] = [Math.cos(f.faces), Math.sin(f.faces)];
        // Forward and back is about their own shoulders, not the room's.
        const nod = (a, yaw = 0) => [a * c, yaw, -a * s];
        const [dx, dz] = [ex - f.at[0], ez - f.at[1]];
        const way = Math.atan2(Math.sin(Math.atan2(dx, dz) - f.faces), Math.cos(Math.atan2(dx, dz) - f.faces));
        const wants = i !== 5 && Math.hypot(dx, dz) < 2.1 && Math.abs(way) < 2 ? Math.max(-1, Math.min(1, way)) : 0.22 * Math.sign(w(17, 0.2)) * (Math.abs(w(17, 0.2)) > 0.5 ? 1 : 0);
        looks[i] += (wants - looks[i]) * (1 - Math.exp(-dt * 3));
        turns[`head${i}`] = nod(i === 5 ? 0.42 + 0.02 * w(5, 0) : i === 6 ? -0.2 : 0.06 + 0.02 * w(6, 0.1), looks[i]);
        // A drink every so often, not all at once.
        const t = (((clock + i * 5.3) % 19) + 19) % 19;
        const up = i === 5 ? 0 : Math.min(1, Math.max(0, (t - 12) / 0.8)) - Math.min(1, Math.max(0, (t - 14.4) / 0.9));
        turns[`arm${i}`] = nod(-0.62 * up * up * (3 - 2 * up));
      });
      return turns;
    },
  };
};
