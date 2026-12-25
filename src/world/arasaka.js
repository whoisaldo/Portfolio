// src/world/arasaka.js: Arasaka's front on the avenue. Over the doors of its
// court the name, in red on black, under the ring and its three bars; and up
// the tower behind it the face the show looks up at (season 1): one dark
// slab, bare of windows, ruled with fine lines, between pale fins that lean
// in as they climb, and up the middle a single seam of blue-white light.
//
// The tower itself is the kit's (canyon_court.py, tower); this stands on its
// podium, against its west face, and stops under where the page's first
// picture begins to see it. One draw.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { pot } from "./cel-paint.js";
import { letter } from "./letters.js";
import { boxAt, sheet } from "./trauma.js";

export const KINDS = ["SLAB", "FIN", "FLANK", "SEAM", "WELL", "BOARD", "FRAME", "EDGE", "STRUT", "CREST"];
const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
// By night in the light and out of it; by day; and as dusk takes it, that.
const PAINT = {
  SLAB: ["#171b2c", "#10131f", "#38424f"], FIN: ["#4d5568", "#262b3d", "#c9c4ae"], FLANK: ["#2b3042", "#1a1e2d", "#8f8f86"], SEAM: ["#d8f4ff", "#d8f4ff", "#e9fbff"],
  WELL: ["#0a0d18", "#0a0d18", "#1c2530"], BOARD: ["#0d0f18", "#0d0f18", "#171a24"], FRAME: ["#2a2f40", "#161a26", "#4a525c"], EDGE: ["#ff2338", "#ff2338", "#f02a3c"], STRUT: ["#222737", "#141824", "#5a626b"], CREST: ["#ff2338", "#ff2338", "#ff3044"],
};

/** The middle of the court's doors, on the podium's west face. */
export const DOORS = [43, -490];
/** The slab: height, how far west its face stands, half its width. In front
 *  of the kit's own shoulders all the way up. */
export const FACE = [[21.4, 42.7, 9.6], [62.4, 43.1, 8.5], [88.4, 44.7, 7.7], [107, 45.9, 7.1]];
/** The seam up it, from and to, and half how wide. */
export const SEAM = [50.5, 101, 0.52];
/** The ring on the slab: its middle's height, and half its size. */
export const CREST = [36.4, 6.2];
/** The board over the doors: west face, foot, head, half width. */
export const BOARD = [40.55, 5.5, 17.9, 6.5];

const at = (y, c) => {
  let i = 0;
  while (i < FACE.length - 2 && FACE[i + 1][0] < y) i++;
  const [a, b] = [FACE[i], FACE[i + 1]];
  return a[c] + ((b[c] - a[c]) * (y - a[0])) / (b[0] - a[0]);
};

export function arasakaModel() {
  const m = sheet();
  const [, z] = DOORS;
  // Seen from the west, north is on the left: a face's corners run from its
  // lower left, z - w, to its lower right, z + w.
  const west = (x0, x1, y0, y1, a0, b0, a1, b1, k, lines, uv) => m.face([[x0, y0, z + a0], [x0, y0, z + b0], [x1, y1, z + b1], [x1, y1, z + a1]], k, lines, uv ?? [[a0, y0], [b0, y0], [b1, y1], [a1, y1]]);
  for (let i = 0; i + 1 < FACE.length; i++) {
    const [[y0, x0, w0], [y1, x1, w1]] = [FACE[i], FACE[i + 1]];
    const top = i === FACE.length - 2;
    west(x0, x1, y0, y1, -w0, w0, -w1, w1, K.SLAB, [i === 0, true, top, true]);
    // A fin each side, standing out of the slab and leaning back into the
    // tower; its outer cheek runs back to the wall.
    for (const s of [-1, 1]) {
      const out = (y) => 1.7 * (1 - (y - 21.4) / 100);
      const wide = (y) => 3.4 - 1.5 * ((y - 21.4) / 85.6);
      const [p0, p1] = [x0 - out(y0), x1 - out(y1)];
      const [o0, o1] = [w0 + wide(y0), w1 + wide(y1)];
      if (s > 0) west(p0, p1, y0, y1, w0, o0, w1, o1, K.FIN, [false, true, top, true]);
      else west(p0, p1, y0, y1, -o0, -w0, -o1, -w1, K.FIN, [false, true, top, true]);
      const cheek = (a0, a1, d0, d1, turned) => {
        const c = [[p0, y0, z + s * a0], [p0 + d0, y0, z + s * a0], [p1 + d1, y1, z + s * a1], [p1, y1, z + s * a1]];
        m.face(turned ? c : c.reverse(), K.FLANK, false);
      };
      cheek(o0, o1, 9, 9, s > 0);
      cheek(w0, w1, out(y0), out(y1), s < 0);
    }
  }
  const [yt, xt, wt] = FACE.at(-1);
  m.face([[xt - 0.4, yt, z - wt - 1.9], [xt - 0.4, yt, z + wt + 1.9], [xt + 6, yt + 1.2, z + wt + 1.9], [xt + 6, yt + 1.2, z - wt - 1.9]], K.FIN);
  // The seam, in a well cut down the slab.
  const [s0, s1, half] = SEAM;
  const marks = [s0, ...FACE.map((f) => f[0]).filter((y) => y > s0 && y < s1), s1];
  for (let i = 0; i + 1 < marks.length; i++) {
    const [a, b] = [marks[i], marks[i + 1]];
    west(at(a, 1) - 0.05, at(b, 1) - 0.05, a - (i ? 0 : 1), b + (i === marks.length - 2 ? 1.6 : 0), -half * 2.4, half * 2.4, -half * 2.4, half * 2.4, K.WELL, [i === 0, true, i === marks.length - 2, true]);
    west(at(a, 1) - 0.1, at(b, 1) - 0.1, a, b, -half, half, -half, half, K.SEAM, false);
  }
  // The ring and its three bars, on the slab's foot, for the whole avenue.
  const [cy, cr] = CREST;
  west(at(cy - cr, 1) - 0.12, at(cy + cr, 1) - 0.12, cy - cr, cy + cr, -cr, cr, -cr, cr, K.CREST, false, [[0.24, 0.353], [0.76, 0.353], [0.76, 0.897], [0.24, 0.897]]);
  // The board: a black box on struts off the podium, and over it a line.
  const [bx, b0, b1, bw] = BOARD;
  west(bx, bx, b0, b1, -bw, bw, -bw, bw, K.BOARD, true, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  boxAt(m, bx + 0.01, b0, z - bw, bx + 0.95, b1, z + bw, K.FRAME);
  for (const y of [b0 - 0.34, b1 + 0.16]) boxAt(m, bx - 0.05, y, z - bw, bx + 0.25, y + 0.18, z + bw, K.EDGE, false);
  for (const s of [-1, 1]) for (const y of [8, 15.4]) boxAt(m, bx + 0.9, y, z + s * 4.6 - 0.2, 43.2, y + 0.4, z + s * 4.6 + 0.2, K.STRUT);
  return m.done();
}

/** What is on the board: the ring round three bars, and the name. */
export function drawBoard() {
  const canvas = document.createElement("canvas");
  const [W, H] = [1040, 992];
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d");
  c.fillStyle = "#000";
  c.fillRect(0, 0, W, H);
  c.strokeStyle = c.fillStyle = "#fff";
  const [x, y] = [W / 2, 372];
  c.lineWidth = 40;
  c.beginPath();
  c.arc(x, y, 250, 0, Math.PI * 2);
  c.stroke();
  for (const [dx, h] of [[-104, 92], [0, 156], [104, 92]]) c.fillRect(x + dx - 23, y - h, 46, h * 2);
  letter(c, "ARASAKA", x, 818, 900, 176, 1.5);
  return canvas;
}

const vec = (c) => `vec3(${c.map((v) => v.toFixed(5)).join(", ")})`;
const ink = (hex) => vec(pot(hex));
const INK = ink("#080a16");
const VERTEX = /* glsl */ `
  attribute float aKind;
  attribute vec2 aAt;
  attribute float aInk;
  varying float vKind;
  varying vec2 vAt;
  varying float vInk;
  varying vec3 vWorld;
  varying vec3 vN;
  void main() {
    vKind = aKind;
    vAt = aAt;
    vInk = aInk;
    vWorld = position;
    vN = normal;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;
const FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform sampler2D uBoard;
  varying float vKind;
  varying vec2 vAt;
  varying float vInk;
  varying vec3 vWorld;
  varying vec3 vN;
  const vec3 LIT[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][0])).join(", ")});
  const vec3 SHADE[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][1])).join(", ")});
  const vec3 DAY[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][2])).join(", ")});
  float in_(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }
  // Lines every so many metres, gone before they can shimmer.
  float ruled(float v, float every, float w) {
    float px = fwidth(v);
    return clamp(0.5 - (abs(fract(v / every) - 0.5) * every - w) / max(px, 1e-5), 0.0, 1.0) * (1.0 - smoothstep(0.12, 0.3, px / every));
  }
  void main() {
    int k = int(floor(vKind + 0.5));
    vec3 n = normalize(vN);
    float sun = sunOut(vWorld);
    vec2 p = vAt;
    vec3 night = LIT[k];
    vec3 day = DAY[k];
    float glow = 0.2;
    if (k == ${K.SLAB}) {
      // Bare plates: long upright rules, a seam across every storey or two,
      // broken; the seam of light's own colour laid on either side of it, and
      // the court's red at its foot, each in flat steps.
      float line = ruled(p.x + 0.9, 1.8, 0.035);
      float row = floor(p.y / 7.3);
      float across = ruled(p.y, 7.3, 0.05) * step(0.4, hash12(vec2(floor((p.x + 0.9) / 1.8), row)));
      float near_ = abs(p.x) + max(${SEAM[0].toFixed(1)} - p.y, 0.0) * 0.5 + max(p.y - ${SEAM[1].toFixed(1)}, 0.0) * 0.5;
      night = mix(night, ${ink("#1d2a47")}, in_(near_ - 4.6));
      night = mix(night, ${ink("#2b4a76")}, in_(near_ - 1.9));
      night = mix(night, ${ink("#331226")}, in_(p.y - 25.0 + 0.22 * abs(p.x)));
      night = mix(night, ${ink("#3d4a68")}, line * 0.55);
      night = mix(night, ${INK}, across);
      day = mix(day, ${ink("#59646f")}, line * 0.8);
      day = mix(day, ${ink("#252d38")}, across);
    } else if (k == ${K.FIN}) {
      // Pale stone with long slots cut in it, and some lit from inside.
      float u = abs(p.x) - mix(9.6, 7.1, clamp((p.y - 21.4) / 85.6, 0.0, 1.0));
      float slot = max(abs(u - 1.15) - 0.09, abs(fract(p.y / 17.0 + step(0.0, p.x) * 0.35) - 0.5) * 17.0 - 6.6);
      float slot2 = max(abs(u - 1.75) - 0.05, abs(fract(p.y / 23.0 + 0.3) - 0.5) * 23.0 - 8.4);
      night = mix(night, ${ink("#6d7690")}, in_(0.55 - u) * 0.0 + in_(u - 0.42));
      night = mix(night, ${ink("#7d3044")}, in_(p.y - 27.0 - 2.0 * u) * 0.7);
      night = mix(night, ${INK}, in_(slot2));
      night = mix(night, hash12(vec2(floor(p.y / 17.0), step(0.0, p.x))) > 0.45 ? ${ink("#9fd4f4")} : ${INK}, in_(slot));
      day = mix(day, ${ink("#e6e0c6")}, in_(u - 0.42));
      day = mix(day, ${ink("#5b5f60")}, max(in_(slot), in_(slot2)));
    } else if (k == ${K.SEAM}) {
      float edge = ${SEAM[2]} - abs(p.x);
      night = mix(${ink("#7fc4ff")}, vec3(1.25, 1.4, 1.5), in_(0.15 - edge));
      day = mix(${ink("#a5dcf0")}, ${ink("#ffffff")}, in_(0.15 - edge));
      // A slower brightness climbs it.
      night *= 1.0 + 0.35 * (1.0 - smoothstep(0.0, 7.0, abs(mod(p.y - uTime * 9.0, 90.0) - 45.0)));
      glow = 1.0;
    } else if (k == ${K.BOARD}) {
      float on = texture2D(uBoard, p).r;
      float px = max(fwidth(p.x), fwidth(p.y));
      on = clamp((on - 0.5) / max(0.16, px * 24.0) + 0.5, 0.0, 1.0);
      vec2 q = abs(p - 0.5) * vec2(13.0, 12.4);
      float ring = max(q.x - 6.1, q.y - 5.8);
      vec3 back = mix(night, ${ink("#2a0b18")}, step(length((p - vec2(0.5, 0.62)) * vec2(13.0, 12.4)), 5.3));
      night = mix(back, ${ink("#ff2338")} * 1.3, max(on, in_(abs(ring) - 0.05)));
      day = mix(day, ${ink("#ff3044")}, max(on, in_(abs(ring) - 0.05)));
      glow = 0.7 * on;
    } else if (k == ${K.CREST}) {
      float on = texture2D(uBoard, p).r;
      if (on < 0.5) discard;
      night *= 1.3;
      glow = 1.0;
    } else if (k == ${K.EDGE}) {
      night *= 1.25;
      glow = 1.0;
    }
    float lit = step(0.2, dot(n, normalize(vec3(-0.8, 0.35, 0.45))));
    vec3 col = k == ${K.FLANK} || k == ${K.FRAME} || k == ${K.STRUT} ? mix(SHADE[k], night, lit) : night;
    if (sun > 0.0) col = mix(col, glow > 0.5 ? mix(day, day * vec3(1.0, 0.86, 0.8), duskOf()) : sunKept(day, vWorld), sun);
    if (glow < 0.5) {
      float px = fwidth(vInk);
      float w = max(0.05, px * 0.75);
      col = mix(col, ${INK}, (1.0 - smoothstep(w - px * 0.5, w + px * 0.5, vInk)) * (1.0 - smoothstep(0.3, 0.7, px)));
    }
    col = cityFog(col, vWorld, glow);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createArasaka(scene, shared, { reflectLayer = 2 } = {}) {
  const board = new THREE.CanvasTexture(drawBoard());
  board.anisotropy = 8;
  board.generateMipmaps = true;
  board.minFilter = THREE.LinearMipmapLinearFilter;
  const mesh = new THREE.Mesh(arasakaModel(), new THREE.ShaderMaterial({ uniforms: { ...shared, uBoard: { value: board } }, vertexShader: VERTEX, fragmentShader: FRAGMENT }));
  mesh.name = mesh.material.name = "arasaka";
  mesh.layers.enable(reflectLayer);
  mesh.matrixAutoUpdate = false;
  scene.add(mesh);
  return {
    mesh,
    /** Not before the tower it stands against (`in_`: the court's district is
     *  in): it would hang in the air. */
    update(in_) {
      mesh.visible = in_;
    },
    dispose() {
      scene.remove(mesh);
      board.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
}
