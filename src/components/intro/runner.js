// The running cels. Each segment is inked in its own coordinate system.
// Cached once per pose, so a trail can show six *different* silhouettes
// without walking these paths again.
import { CYCLE, strideAt } from "../../lib/intro-stride.js";

const INK = "#0b0819";
const LEMON = "#ffeb08";
const GOLD = "#d99807";
const BLUE = "#52647d";
const SHADE = "#25334e";
const PEARL = "#edfbff";
const EDGE = "#77ffe1";
const PINK = "#ff2587";
const SKIN = "#eba18d";
const W = 1024;
const H = 768;
const LEFT = 440;
const FLOOR = 742;

function ink(g, d, fill = INK, line = 0, edge = INK) {
  const path = new Path2D(d);
  g.fillStyle = fill;
  g.fill(path);
  if (line) {
    g.strokeStyle = edge;
    g.lineWidth = line;
    g.stroke(path);
  }
}

function pin(g, x, y, angle) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
}

function sneaker(g, { x, y, pitch }) {
  pin(g, x, y, pitch);
  ink(g, "M-37 -20 -15 -26 6 -20 20 -32 36 -27 33 -13 48 -1 81 9Q92 12 92 26L80 39 49 44 -43 44 -48 34 -47 9Z", PEARL, 6);
  ink(g, "M-45 17 -34 25 2 27 11 32 66 30 92 19 91 30 77 40 53 44 -42 44 -48 34Z");
  ink(g, "M-48 24 -27 29 1 30 12 37 61 35 85 28 82 32 54 40 12 41 1 35 -23 35 -28 32 -44 32Z", PINK);
  ink(g, "M-41 -19 -28 -23 -27 -1 -3 6 -6 -21 8 -19 8 -3 17 0 26 12 56 5 73 8 54 16 18 23 -3 11 -12 27 -24 23 -17 9 -42 5Z");
  ink(g, "M-32 -23 -3 -25 3 -16 -24 -13 -22 0 -37 -4ZM5 -16 23 -30 33 -25 24 -14 37 -5 57 4 40 10 15 -3Z", LEMON, 3);
  ink(g, "M-41 0 -39 14 -27 21 -22 11 -30 0ZM0 11 19 26 62 19 75 23 60 29 27 32 6 28Z", LEMON, 3);
  ink(g, "M11 -11 26 -15 31 -13 18 -6ZM21 -4 37 -8 41 -4 29 1ZM34 3 51 -1 55 2 41 8Z", PEARL, 2);
  ink(g, "M-44 -14 -38 -23 -18 -28 -10 -25 -34 -19 -44 7ZM57 6 79 8 90 16 77 12Z", EDGE);
  g.restore();
}

function leg(g, hip, side, back) {
  const { knee, x, y } = side;
  const lit = back ? SHADE : BLUE;
  const shadow = back ? INK : SHADE;
  sneaker(g, side);

  pin(g, knee.x, knee.y, Math.atan2(y - knee.y, x - knee.x));
  ink(g, "M140 -16H183L191 -23 207 -11 211 14 164 14Z", back ? "#75445b" : SKIN, 4);
  ink(
    g,
    "M-24 -27Q13 -51 58 -37L81 -31 101 -30 123 -22 157 -21 172 -13 171 19 155 24 144 30 128 28 95 38 53 44 18 40 -26 22Z",
    lit,
    6
  );
  ink(g, "M-22 -17 21 12 43 37 96 22 129 13 103 23 153 8 142 24 98 34 57 44 17 40 -28 23Z", shadow);
  ink(g, "M172 -12 165 -17 150 -20 155 -6 150 14 154 24 171 18Z");
  ink(g, "M91 -29 105 -28 96 1 98 23 88 29 85 3Z", back ? "#52718e" : "#b2dce6");
  ink(g, "M9 -41 63 -37 73 -33 38 -34 12 -31ZM64 36 92 25 146 -9 127 11 145 0 118 22ZM39 19 6 -14 34 -1Z");
  ink(g, "M28 -41 54 -40 77 -34 92 -34 140 -23 141 -20 99 -26 64 -34 43 -36Z", EDGE);
  ink(g, "M44 45 79 36 121 29 81 40Z", PINK);
  g.restore();

  pin(g, 0, hip, Math.atan2(knee.y - hip, knee.x));
  ink(
    g,
    "M-24 43Q-66 31 -45 -39L21 -62 75 -56 125 -48 143 -52 160 -47Q208 -50 232 -24L237 -3 218 31 185 47 134 47 105 55 51 45Z",
    lit,
    6
  );
  ink(g, "M-34 39 -46 -14 -19 -44 -17 -16 42 27 21 2 94 23 146 8 213 -28 176 7 202 -3 180 24 133 47 108 55 59 43Z", shadow);
  ink(
    g,
    "M4 -48 53 -53 18 -42 82 -46 0 -21ZM139 19 218 -25 180 11 214 2 184 22 188 13 155 38 125 49ZM23 9 78 23 132 -5 87 25 108 23 84 36Z"
  );
  ink(g, "M-33 -28 13 -62 88 -56 139 -49 92 -50 27 -54 3 -51Z", EDGE);
  ink(g, "M126 -49 139 -52 161 -47 141 -38 106 -7 77 6 94 -15Z", back ? "#516584" : "#adcbda");
  ink(g, "M76 49 107 53 128 47 159 46 113 59Z", PINK);
  if (!back) {
    ink(g, "M-17 -45Q24 99 80 22L122 -45 139 -48 89 33Q19 124 -32 -35Z", "#e8fa5e", 4);
    ink(g, "M-23 -30Q23 105 82 24L120 -36 84 28Q20 109 -23 -30Z", GOLD);
  }
  g.restore();
}

function fist(g, back) {
  ink(g, "M-9 -19 32 -21 45 -25 66 -14 70 -7 68 8 59 10 53 20 21 24 8 18 -14 20Z", back ? "#b67172" : SKIN, 5);
  ink(g, "M13 20 38 5 25 -6 38 2 52 0 44 -9 58 -1 66 -6 68 5 57 11 51 19 27 22Z", "#85495e");
  ink(g, "M33 21 45 8 49 8 42 20ZM55 13 48 3 63 8ZM17 -18 35 -24 54 -17 53 -21 45 -27 32 -23Z");
  ink(g, "M13 -23 46 -29 67 -16 45 -24Z", EDGE);
}

function arm(g, pose, side, back) {
  const { shoulder } = pose;
  const { elbow, upper, lower } = side;
  const lit = back ? "#d6a20e" : LEMON;
  const shade = back ? "#624023" : GOLD;
  pin(g, shoulder.x, shoulder.y, upper);
  ink(
    g,
    "M-44 -25Q-36 -56 8 -58L47 -55 77 -46 96 -48 120 -39 149 -46 176 -26 179 23 134 41 83 53 39 56Q-51 58 -44 -25Z",
    lit,
    6
  );
  ink(g, "M-38 28 11 41 71 21 108 4 96 25 137 2 159 8 134 41 61 60 15 54Z", shade);
  ink(g, "M27 -56 54 -37 81 -12 52 -33 47 -28ZM-13 39 44 20 24 38 83 16 46 52 20 54 -12 49ZM92 37 154 -9 132 25Z");
  ink(g, "M46 -54Q72 -2 51 53L92 48Q109 -12 85 -49L73 -45Z", back ? "#55819c" : "#cfffff", 4);
  ink(g, "M53 31 95 15 92 47 50 54Z", BLUE);
  ink(g, "M-26 -41 -8 -56 20 -60 81 -47 64 -47 20 -54 -12 -50Z", EDGE);
  ink(g, "M-35 -18 -19 7 15 31 -16 19 -8 31 -25 29ZM7 -55 22 -50 38 -25 16 -44 -4 -46Z", shade);
  ink(g, "M-35 -16 -22 3 -8 13 -24 7ZM6 46 25 43 50 26 37 43 16 51Z");
  ink(g, "M23 55 78 52 117 43 81 55 35 59Z", PINK);
  g.restore();

  pin(g, elbow.x, elbow.y, lower);
  pin(g, 137, 0, 0);
  fist(g, back);
  g.restore();
  ink(
    g,
    "M-26 -32 -12 -49 12 -46 42 -49 65 -45 81 -39 109 -40 124 -27 143 -22 146 25 126 27 108 40 84 37 63 42 34 43 9 37 -11 39 -34 20Z",
    lit,
    5
  );
  ink(g, "M-33 17 -28 -17 12 16 41 -23 36 2 58 -12 103 6 80 16 117 7 107 37 79 36 55 42 21 42Z", shade);
  ink(g, "M-32 7 -16 17 5 2 32 -26 23 -5 68 -32 51 -5 93 -14 53 8 30 29 43 13 17 31 -11 38 -30 22ZM82 36 120 -4 106 31Z");
  ink(g, "M118 -28 143 -24 149 21 124 29 119 21Z", shade, 4);
  ink(g, "M118 -27 144 -24 146 -6 120 2Z", LEMON);
  ink(g, "M125 -26 130 21 124 28ZM134 -20 140 22 136 22Z");
  ink(g, "M-21 -42 -12 -51 18 -47 44 -51 78 -40 49 -42 21 -40 -12 -45Z", EDGE);
  ink(g, "M2 39 36 40 63 39 34 46Z", PINK);
  g.restore();
}

function jacket(g, { hip, lean, shoulder, flutter }) {
  const flap = Math.round(22 * flutter);
  pin(g, 0, hip, 0);
  ink(
    g,
    `M-186 ${flap - 13}Q-124 ${flap - 53} -63 -27L6 -56 117 -49 55 4Q27 19 -16 3L-114 ${flap - 12} -138 ${flap - 3}Z`,
    INK,
    5
  );
  ink(g, `M-181 ${flap - 14} -122 ${flap - 19} -34 -5 -122 ${flap - 13}Z`, PINK);
  g.rotate(-lean);
  ink(g, "M-40 -36 35 -79 188 -86 253 -48 268 35 235 67 156 79 130 70 21 56 26 34 -27 28Z", "#282033", 6);
  ink(g, "M-29 -11 168 -62 250 -34 223 4 240 19 180 30 139 56 151 45 98 53 144 71 85 58 18 57Z");
  ink(g, "M34 46 88 50 137 44 91 55ZM128 60 212 36 190 52 143 66Z", "#574363");
  g.restore();

  // A loose coat hem lags the shoulder. Its pockets and piping fold back
  // on the same wind beat, independent of the swinging near sleeve.
  pin(g, 0, hip, 0);
  ink(
    g,
    `M-215 ${flap - 58}Q-152 ${flap - 101} -87 -80L-32 -102 -5 -126 47 -140 139 -200 209 -193 219 -129 205 -74 131 -48 99 -50 28 -17 -55 -21 -149 ${flap + 1} -180 ${flap - 43}Z`,
    LEMON,
    6
  );
  ink(g, `M-218 ${flap - 54} -168 ${flap - 75} -93 -64 -149 ${flap + 2} -177 ${flap - 43}Z`, GOLD, 4);
  ink(g, `M-214 ${flap - 56} -173 ${flap - 69} -149 ${flap - 55} -153 ${flap - 9} -178 ${flap - 39}Z`);
  ink(g, "M-82 -73 12 -104 87 -149 169 -214 219 -163 186 -98 76 -57 8 -46 42 -86 -32 -53Z", GOLD);
  ink(
    g,
    "M-74 -75 -42 -96 18 -102 28 -94 122 -158 93 -115 47 -91 92 -95 63 -78 -22 -62 13 -83ZM2 -32 51 -63 141 -78 75 -56 59 -38Z"
  );
  ink(g, "M-38 -99 -15 -129 45 -142 31 -126 -17 -110 -10 -94Z", LEMON, 4);
  ink(g, "M63 -151 102 -169 90 -131 101 -103 137 -54 108 -43 77 -75 56 -103Z", "#c0f3fa", 4);
  ink(g, "M56 -125 96 -136 103 -115 63 -103Z", "#487786");
  ink(
    g,
    `M-137 ${flap - 53} -95 ${flap - 46} -68 -43 17 -44 40 -30 104 -66 157 -71 217 -114 229 -92 191 -69 148 -51 101 -45 40 -14 19 -31 -63 -28 -117 ${flap - 23}Z`,
    PEARL,
    4
  );
  ink(
    g,
    `M-123 ${flap - 44} -93 ${flap - 37} -66 -37 20 -38 41 -24 103 -55 150 -62 214 -95 153 -60 105 -52 40 -21 17 -36 -68 -35 -96 ${flap - 36}Z`,
    "#385476"
  );
  ink(
    g,
    `M-220 ${flap - 55} -176 ${flap - 83} -137 ${flap - 87} -70 -82 -23 -108 51 -146 159 -207 202 -192 145 -192 58 -144 -23 -100 -70 -78 -140 ${flap - 81} -172 ${flap - 78}Z`,
    EDGE
  );
  ink(g, `M-163 ${flap - 25} -146 ${flap - 4} -84 -13 -150 ${flap + 8}Z`, PINK);
  g.restore();

  pin(g, shoulder.x, shoulder.y, 0);
  ink(g, "M-42 -36 -34 -82 -9 -93 54 -65 84 -26 60 19 22 58 -42 78 -18 38Z", LEMON, 6);
  ink(g, "M-30 -79 0 -84 66 -50 96 5 46 5 11 -14Z", "#00b3ed", 6);
  ink(g, "M-27 -77 0 -80 53 -51 62 -40 0 -74Z", EDGE);
  ink(g, "M-8 -21 12 6 -6 41 -32 65 -61 76 -13 73 46 23 14 -10Z", GOLD);
  ink(g, "M-33 -82 9 -28 32 -14 18 3 9 33 -16 52 -7 53 21 32 43 -21 19 -35 -21 -90Z", PEARL, 3);
  // The chain swings with the second half of the step.
  const end = 17 + flap * 0.3;
  ink(g, `M74 13Q53 51 ${end} 89L-50 94 ${end - 3} 85Z`, "#f6ac31", 2);
  pin(g, end, 88, 0.6 + flutter * 0.21);
  ink(g, "M-3 0H3V8H10V13H3V27H-3V13H-10V8H-3Z", "#ffc440", 2);
  g.restore();
  g.restore();
}

function head(g, { shoulder, flutter }) {
  pin(g, shoulder.x + 118, shoulder.y - 30, flutter * 0.045);
  ink(g, "M-88 7 -48 -23 5 -43 35 45 -28 55 -76 63 -112 40Z", SKIN, 5);
  ink(g, "M-89 6 -39 7 -54 28 -20 21 -71 58 -52 48 -25 53 31 45 -21 57 -83 63 -102 48Z", "#8a465d");
  ink(g, "M-58 -25 -22 -53 44 -52 61 -28 59 -2 57 7 70 25 61 28 60 39 55 45 55 55 46 63 20 54 -3 42 -16 19 -35 10Z", SKIN, 5);
  ink(g, "M24 -34 57 -26 56 10 66 24 57 24 39 10 37 20 16 16 -1 5 1 -22Z", "#ffcb9e");
  ink(g, "M-54 -12 -14 -16 -17 23 -6 39 16 56 -11 48 -21 24 -44 17 -58 10Z", "#623546");
  ink(g, "M-57 -5 -64 -29 -32 -68 16 -52 26 -26 1 -8 -20 5 -34 18Z", "#76586d", 4);
  ink(
    g,
    "M-54 -24 -44 -32 -34 -26 -20 -34 -4 -29 10 -38 15 -30 -4 -20 -20 -25 -35 -17ZM-49 -11 -43 -16 -33 -11 -17 -18 1 -10 -9 -4 -17 -11 -33 -3Z",
    "#efcbc1",
    2
  );
  ink(g, "M-19 25Q-39 5 -21 0Q-11 -1 -8 12L-4 27 -9 31Z", SKIN, 3);
  ink(g, "M-22 14 -20 6 -16 5 -12 14 -15 12 -17 18 -13 23Z");
  ink(g, "M-15 24 -8 24 -7 31 -14 31Z", LEMON, 2);
  ink(
    g,
    "M-62 -13 -89 -38 -76 -37 -105 -68 -79 -57 -97 -91 -61 -79 -78 -101 -19 -87 -37 -123 14 -94 45 -70 43 -92Q67 -68 72 -34L83 -42 63 -9 55 -23Q9 -52 -27 -32L-50 -25Z",
    INK,
    5
  );
  ink(
    g,
    "M-65 -57 -96 -86 -45 -72 -69 -97 -28 -87 -11 -76 -31 -118 10 -91 48 -51 48 -77Q65 -56 68 -31L58 -22 33 -46 40 -32 16 -46 -20 -65 -4 -49Z",
    "#523b47"
  );
  ink(
    g,
    "M-95 -94 -56 -81 -83 -106 -26 -92 -7 -83 -62 -96 -43 -79ZM-37 -125 16 -95 40 -70 8 -94 -31 -117ZM43 -92 63 -68 73 -39 67 -42 54 -72Z",
    EDGE
  );
  ink(g, "M-108 -69 -83 -62 -89 -61 -78 -46ZM-90 -37 -50 -15 -64 -16Z", PINK);
  ink(g, "M24 -3 54 9 52 20 43 20 36 15Z", PEARL, 3);
  ink(g, "M16 -12 39 -6 58 6 54 11 37 5 23 0 42 1Z");
  ink(g, "M43 7 53 9 48 20 43 18Z", "#82ff49", 2);
  ink(g, "M44 36 60 34 59 38 54 37 49 39ZM60 22 68 26 59 26ZM21 56 46 62 51 61 48 65Z");
  ink(g, "M-29 48 11 54 33 60 4 58Z", PINK);
  ink(g, "M-77 -8 45 8 53 11 43 13 -13 2Z", "#9affbc");
  g.restore();
}

export function makeCel(frame, width) {
  const pose = strideAt(frame);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = (width * H) / W;
  const g = canvas.getContext("2d");
  g.scale(width / W, width / W);
  g.translate(LEFT, FLOOR);
  g.lineJoin = "round";
  arm(g, pose, pose.far, true);
  leg(g, pose.hip, pose.far, true);
  leg(g, pose.hip, pose.near, false);
  jacket(g, pose);
  head(g, pose);
  arm(g, pose, pose.near, false);
  return canvas;
}

export function runCycle(width) {
  const drawings = [];
  const size = width < 800 ? 720 : 1152;
  const at = (frame) => {
    const key = ((frame % CYCLE) + CYCLE) % CYCLE;
    return (drawings[key] ??= makeCel(key, size));
  };
  return {
    at,
    warm: () => {
      if (drawings.length < CYCLE) at(drawings.length);
    },
    paint: (g, cel) => g.drawImage(cel, -LEFT, -FLOOR, W, H),
  };
}
