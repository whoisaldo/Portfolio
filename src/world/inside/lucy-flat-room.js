// src/world/inside/lucy-flat-room.js: Lucy's flat, high up: one bare room under a
// slatted roof, violet, with a window as wide as it is. A mattress under the Moon,
// a runner's chair with its cables and three screens, a rail of clothes, a sink;
// and on the low table in the middle, the wreath.
//
// Told from the room's middle (lucy-flat-places.js).
import { build } from "./kit.js";
import { BED, CHAIR, DESK, KITCHEN, LEDGE, ROOM, SLATS, TABLE } from "./lucy-flat-places.js";
import { CUTS } from "./lucy-flat-paint.js";
import { cornersOf } from "./sheet.js";

export const KINDS = ["WALL", "FLOOR", "ROOF", "SLAT", "VIEW", "FRAME", "DARK", "METAL", "SHEET", "PILLOW", "LEATHER", "PIC", "SCREEN", "GLOBE", "TUBE", "WREATH", "CLOTH", "RUG", "STEEL", "CAN", "WIRE", "LEAF"];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const { x: X, z: Z, tall: H } = ROOM;

export function* lucyFlatRoom(at) {
  const m = build(at);
  const flat = (y, x0, x1, z0, z1, k, up = true) => m.quad(up ? [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]] : [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], k);
  const north = (x0, x1, y0, y1, z = -Z, k = K.WALL) => m.quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], k);
  /** A picture on a wall: `to` the way it faces. */
  const hung = (name, [x, y, z], wide, to, k = K.PIC, turn = 0) => {
    const [, , w, h] = CUTS[name];
    const [a, b] = [wide / 2, (wide * h) / w / 2];
    const c = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [u * Math.cos(turn) - v * Math.sin(turn), u * Math.sin(turn) + v * Math.cos(turn)]);
    m.quad(c.map(([u, v]) => (to === "z" ? [x + u, y + v, z] : to === "-z" ? [x - u, y + v, z] : to === "x" ? [x, y + v, z - u] : [x, y + v, z + u])), k, cornersOf(CUTS, name));
  };
  flat(0, -X, X, -Z, Z, K.FLOOR);
  m.quad([[-X, 0, Z], [-X, 0, -Z], [-X, H, -Z], [-X, H, Z]], K.WALL);
  m.quad([[X, 0, -Z], [X, 0, Z], [X, H, Z], [X, H, -Z]], K.WALL);
  m.quad([[X, 0, Z], [-X, 0, Z], [-X, H, Z], [X, H, Z]], K.WALL);
  // The window: a wall round it, a deep ledge under it, five bars, half a blind.
  const { x0, x1, deep, high } = LEDGE;
  const top = 2.95;
  north(-X, x0, 0, H);
  north(x1, X, 0, H);
  north(x0, x1, top, H);
  m.block([x0, 0, -Z], [x1, high, -Z + deep], K.WALL, { sides: "xXYZ" });
  m.quad([[x0, high, -Z - 0.18], [x1, high, -Z - 0.18], [x1, top, -Z - 0.18], [x0, top, -Z - 0.18]], K.VIEW, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  flat(high, x0, x1, -Z - 0.18, -Z, K.FRAME);
  flat(top, x0, x1, -Z - 0.18, -Z, K.FRAME, false);
  for (const x of [x0, x1]) m.quad(x === x0 ? [[x, high, -Z], [x, high, -Z - 0.18], [x, top, -Z - 0.18], [x, top, -Z]] : [[x, high, -Z - 0.18], [x, high, -Z], [x, top, -Z], [x, top, -Z - 0.18]], K.FRAME);
  for (let i = 1; i < 5; i++) { const x = x0 + ((x1 - x0) * i) / 5; m.block([x - 0.03, high, -Z - 0.17], [x + 0.03, top, -Z - 0.08], K.FRAME, { sides: "xXZ" }); }
  m.block([x0, 2.12, -Z - 0.16], [x1, 2.18, -Z - 0.09], K.FRAME, { sides: "yYZ" });
  for (let i = 0; i < 9; i++) m.block([x1 - 1.06, top - 0.07 - i * 0.075, -Z - 0.07], [x1 - 0.02, top - 0.055 - i * 0.075, -Z - 0.01], K.SHEET, { lined: false });
  yield;

  // ---- the roof: concrete, and a long well in it with slats across
  const [w0, w1, d0, d1] = [SLATS[0] - 0.35, SLATS.at(-1) + 0.35, -1.7, 1.7];
  flat(H, -X, X, -Z, d0, K.ROOF, false);
  flat(H, -X, X, d1, Z, K.ROOF, false);
  flat(H, -X, w0, d0, d1, K.ROOF, false);
  flat(H, w1, X, d0, d1, K.ROOF, false);
  flat(H + 0.42, w0, w1, d0, d1, K.SLAT, false);
  for (const s of [d0, d1]) m.quad(s < 0 ? [[w0, H, s], [w1, H, s], [w1, H + 0.42, s], [w0, H + 0.42, s]] : [[w1, H, s], [w0, H, s], [w0, H + 0.42, s], [w1, H + 0.42, s]], K.ROOF);
  for (const s of [w0, w1]) m.quad(s === w0 ? [[s, H, d1], [s, H, d0], [s, H + 0.42, d0], [s, H + 0.42, d1]] : [[s, H, d0], [s, H, d1], [s, H + 0.42, d1], [s, H + 0.42, d0]], K.ROOF);
  for (const x of SLATS) m.block([x + 0.06, H - 0.02, d0], [x + 0.1, H + 0.3, d1], K.DARK, { sides: "xXy" });
  for (const z of [-2.5, 2.35]) { m.tube([[-X, H - 0.16, z], [X, H - 0.16, z]], 0.06, K.METAL, 8); for (const x of [-3, -0.4, 2.4]) m.tube([[x, H - 0.16, z, 0.085], [x + 0.08, H - 0.16, z, 0.085]], 0.08, K.DARK, 8); }
  yield;

  // ---- the bed, under the Moon
  const B = BED;
  m.block([B.x, 0, B.z0], [B.x + B.wide, 0.16, B.z1], K.DARK, { sides: "XYzZ" });
  m.block([B.x + 0.04, 0.16, B.z0 + 0.05], [B.x + B.wide - 0.04, B.high, B.z1 - 0.05], K.SHEET, { sides: "XYzZ" });
  // The cover, thrown back.
  const fold = (u, v) => [B.x + 0.5 + u * (B.wide - 0.42), B.high + 0.03 + 0.07 * Math.abs(Math.sin(u * 7 + v * 3)) + 0.05 * Math.sin(v * 9 + u * 2) ** 2, B.z0 + 0.1 + v * 2.3];
  for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) if (!(i < 2 && j < 3)) m.quad([fold(i / 7, (j + 1) / 9), fold((i + 1) / 7, (j + 1) / 9), fold((i + 1) / 7, j / 9), fold(i / 7, j / 9)], K.CLOTH);
  for (let j = 0; j < 9; j++) { const [a, b] = [fold(1, j / 9), fold(1, (j + 1) / 9)]; m.quad([[b[0] + 0.05, 0.14 + 0.05 * Math.sin(j), b[2]], [a[0] + 0.05, 0.14 + 0.05 * Math.sin(j + 1), a[2]], a, b], K.CLOTH); }
  for (const [z, r] of [[-1.95, 0.1], [-1.3, -0.12]]) { m.ball([B.x + 0.36, B.high + 0.1, z + r], [0.24, 0.11, 0.33], K.PILLOW, 14, 8); }
  hung("moon", [-X + 0.016, 1.98, -1.05], 1.75, "x");
  hung("ticket", [-X + 0.014, 1.86, 0.52], 0.62, "x", K.PIC, 0.04);
  hung("walk", [-X + 0.018, 1.36, 1.2], 0.5, "x", K.PIC, -0.05);
  hung("map", [-X + 0.016, 2.18, 1.3], 0.52, "x", K.PIC, 0.02);
  // The Moon again, for a lamp, on a wire.
  m.tube([[-2.55, H, -0.35], [-2.55, 2.42, -0.35]], 0.008, K.WIRE, 4);
  m.ball([-2.55, 2.2, -0.35], [0.21, 0.21, 0.21], K.GLOBE, 20, 12);
  // Beside it: a crate, a clock, a glass; books on the floor.
  m.block([-2.05, 0, -2.4], [-1.65, 0.36, -2.02], K.METAL, { sides: "xXYZ" });
  for (let i = 0; i < 5; i++) m.block([-1.9 + 0.03 * Math.sin(i * 3), i * 0.045, 0.52 + 0.02 * Math.cos(i * 5)], [-1.58 + 0.03 * Math.sin(i * 3), i * 0.045 + 0.04, 0.75 + 0.02 * Math.cos(i * 5)], [K.PILLOW, K.CLOTH, K.CAN, K.SHEET, K.LEATHER][i]);
  yield;

  // ---- the runner's corner: a desk of planks, three screens, the chair
  const D = DESK;
  m.block([D.x0, 0.72, D.z - 0.22], [D.x1, 0.77, Z], K.DARK, { sides: "xXYyz" });
  for (const x of [D.x0 + 0.08, D.x1 - 0.12]) m.block([x, 0, D.z - 0.15], [x + 0.05, 0.72, D.z - 0.1], K.METAL, { sides: "xXzZ" });
  const screen = (name, x, y, wide, turn, k = K.SCREEN) => {
    const [, , w, h] = CUTS[name];
    const [a, b] = [wide / 2, (wide * h) / w / 2];
    const z = Z - 0.32;
    const P = (u, v, out) => [x - u * Math.cos(turn) + out * Math.sin(turn), y + v, z + u * Math.sin(turn) - out * Math.cos(turn)];
    m.face([P(-a - 0.03, -b - 0.03, 0), P(a + 0.03, -b - 0.03, 0), P(a + 0.03, b + 0.03, 0), P(-a - 0.03, b + 0.03, 0)], K.DARK);
    m.quad([P(-a, -b, 0.012), P(a, -b, 0.012), P(a, b, 0.012), P(-a, b, 0.012)], k, cornersOf(CUTS, name));
    m.face([P(a + 0.03, -b - 0.03, -0.06), P(-a - 0.03, -b - 0.03, -0.06), P(-a - 0.03, b + 0.03, -0.06), P(a + 0.03, b + 0.03, -0.06)], K.DARK);
    m.tube([[x, y - b, z + 0.04], [x, 0.78, z + 0.06]], 0.025, K.METAL, 6);
  };
  screen("net", -2.02, 1.32, 0.98, 0);
  screen("code", -3.02, 1.3, 0.68, -0.42);
  screen("cam", -1.05, 1.24, 0.72, 0.42);
  screen("face", -2.05, 1.82, 0.7, 0);
  m.block([-2.35, 0.77, D.z - 0.12], [-1.75, 0.8, D.z + 0.06], K.METAL); // the keys
  for (const [x, z] of [[-3.3, 2.72], [-3.2, 2.62], [-0.72, 2.7], [-0.62, 2.62], [-1.42, 2.58]]) m.tube([[x, 0.77, z, 0.031], [x, 0.89, z, 0.031]], 0.031, K.CAN, 9);
  m.block([-0.98, 0.0, 2.55], [-0.52, 0.62, 3.12], K.METAL, { sides: "xXYz" }); // the deck
  m.block([-0.95, 0.12, 2.54], [-0.55, 0.16, 2.55], K.TUBE, { lined: false, sides: "z" });
  const [cx, cz] = CHAIR;
  m.tube([[cx, 0, cz - 0.05, 0.34], [cx, 0.05, cz - 0.05, 0.32], [cx, 0.09, cz - 0.05, 0.07], [cx, 0.36, cz - 0.05, 0.06]], 0.1, K.METAL, 14);
  m.slab([cx, 0.44, cz + 0.22], [cx, 0.42, cz - 0.42], 0.56, 0.13, K.LEATHER);
  m.slab([cx, 0.42, cz - 0.42], [cx, 0.98, cz - 0.86], 0.54, 0.13, K.LEATHER);
  m.slab([cx, 0.98, cz - 0.86], [cx, 1.22, cz - 0.98], 0.34, 0.12, K.LEATHER);
  m.slab([cx, 0.42, cz + 0.22], [cx, 0.24, cz + 0.56], 0.42, 0.1, K.LEATHER);
  for (const s of [-1, 1]) m.block([cx + s * 0.34 - 0.05, 0.6, cz - 0.4], [cx + s * 0.34 + 0.05, 0.65, cz + 0.12], K.LEATHER);
  // Its cables: up from the head of it, over a pipe, down to the deck.
  for (let i = 0; i < 5; i++) {
    const q = (i - 2) * 0.05;
    m.tube([[cx + q, 1.2, cz - 1.0], [cx + q * 2 - 0.1, 1.6, cz - 0.9 + 0.1 * i], [cx + 0.4 + q, 2.9, 1.9 + q], [cx + 0.7 + q, 3.12, 2.34], [cx + 1.1 + q, 2.4, 2.75], [-0.75 + q, 0.62, 2.8]], 0.016 + 0.004 * (i % 3), K.WIRE, 5);
  }
  for (let i = 0; i < 4; i++) m.tube([[-0.8 + i * 0.08, 0.05, 2.6], [-0.9 + i * 0.1, 0.02, 2.2], [-1.6 + i * 0.1, 0.02, 1.7 + i * 0.07], [cx + 0.1, 0.03, cz + 0.1]], 0.014, K.WIRE, 5);
  hung("knock", [2.9, 1.72, Z - 0.012], 0.42, "-z", K.PIC, 0.03);
  yield;

  // ---- the middle: a rug, the low table, two cushions, the wreath
  const [tx, tz] = TABLE;
  m.quad([[tx - 1.35, 0.012, tz + 0.95], [tx + 1.35, 0.012, tz + 0.95], [tx + 1.35, 0.012, tz - 0.95], [tx - 1.35, 0.012, tz - 0.95]], K.RUG);
  m.block([tx - 0.42, 0.3, tz - 0.3], [tx + 0.42, 0.35, tz + 0.3], K.DARK);
  for (const a of [-0.36, 0.32]) for (const b of [-0.24, 0.2]) m.block([tx + a, 0, tz + b], [tx + a + 0.04, 0.3, tz + b + 0.04], K.METAL, { sides: "xXzZ" });
  // A band to go round the head, open behind, two pads and a row of lights.
  const band = (a, r = 0.105) => [tx + 0.04 + r * Math.sin(a), 0.42 + 0.03 * Math.cos(a), tz + 0.02 + r * 1.2 * Math.cos(a)];
  m.tube(Array.from({ length: 15 }, (_, i) => band(-2.5 + (i / 14) * 5.0)), 0.017, K.WREATH, 7);
  m.tube(Array.from({ length: 9 }, (_, i) => band(-1.1 + (i / 8) * 2.2, 0.122)), 0.009, K.TUBE, 5);
  for (const a of [-1.5, 1.5]) m.ball(band(a, 0.1), [0.02, 0.034, 0.034], K.DARK, 9, 6);
  m.tube([band(2.5), [tx + 0.2, 0.36, tz - 0.16], [tx + 0.42, 0.33, tz - 0.22], [tx + 0.7, 0.02, tz - 0.5], [1.9, 0.02, 1.9], [-0.5, 0.02, 2.5]], 0.007, K.WIRE, 4);
  m.block([tx - 0.34, 0.35, tz - 0.22], [tx - 0.1, 0.41, tz - 0.06], K.METAL);
  m.quad([[tx - 0.32, 0.414, tz - 0.07], [tx - 0.12, 0.414, tz - 0.07], [tx - 0.12, 0.414, tz - 0.13], [tx - 0.32, 0.414, tz - 0.13]], K.SCREEN, cornersOf(CUTS, "label"));
  m.tube([[tx - 0.26, 0.35, tz + 0.14, 0.06], [tx - 0.26, 0.375, tz + 0.14, 0.068]], 0.06, K.CAN, 12); // ash
  m.tube([[tx - 0.3, 0.385, tz + 0.12], [tx - 0.2, 0.392, tz + 0.08]], 0.005, K.SHEET, 4);
  for (const [x, z] of [[tx + 0.3, tz + 0.2], [tx + 0.22, tz + 0.12]]) m.tube([[x, 0.35, z, 0.031], [x, 0.47, z, 0.031]], 0.031, K.CAN, 9);
  m.ball([tx - 0.62, 0.1, tz + 0.72], [0.36, 0.11, 0.33], K.CLOTH, 16, 8);
  m.ball([tx + 0.62, 0.1, tz + 0.78], [0.35, 0.1, 0.34], K.PILLOW, 16, 8);
  yield;

  // ---- the east side: a sink and a cold box, the rail, the way out
  const C = KITCHEN;
  m.block([C.x, 0, C.z0], [X, 0.9, C.z1], K.METAL, { sides: "xYZ" });
  for (const z of [-2.55, -1.95, -1.35]) m.block([C.x - 0.015, 0.1, z - 0.27], [C.x, 0.78, z + 0.27], K.DARK, { sides: "x" });
  m.block([C.x + 0.12, 0.905, -2.5], [X - 0.12, 0.912, -1.95], K.DARK, { sides: "Y" });
  m.tube([[X - 0.1, 0.9, -2.2], [X - 0.1, 1.24, -2.2], [X - 0.2, 1.3, -2.2], [X - 0.3, 1.2, -2.2]], 0.016, K.STEEL, 7);
  m.block([X - 0.28, 1.55, -2.95], [X, 1.6, -0.9], K.DARK, { sides: "xyYzZ" });
  for (let i = 0; i < 8; i++) { const [z, t] = [-2.8 + i * 0.22, 0.14 + 0.05 * (i % 3)]; m.tube([[X - 0.14, 1.6, z, 0.035], [X - 0.14, 1.6 + t, z, 0.035]], 0.035, [K.CAN, K.STEEL, K.CLOTH][i % 3], 9); }
  m.tube([[C.x + 0.15, 0.94, -1.25, 0.09], [C.x + 0.15, 1.08, -1.25, 0.1], [C.x + 0.15, 1.09, -1.25, 0.05]], 0.09, K.STEEL, 12);
  m.block([C.x - 0.05, 0, C.z1 + 0.04], [X, 1.5, C.z1 + 0.74], K.STEEL, { sides: "xYzZ" });
  m.tube([[C.x - 0.08, 0.7, C.z1 + 0.64], [C.x - 0.11, 0.72, C.z1 + 0.64], [C.x - 0.11, 1.2, C.z1 + 0.64], [C.x - 0.08, 1.22, C.z1 + 0.64]], 0.014, K.METAL, 5);
  hung("ticket", [C.x - 0.056, 0.98, C.z1 + 0.32], 0.2, "-x");
  // A plant that has had enough of all this.
  m.tube([[X - 0.24, 1.5, C.z1 + 0.4, 0.07], [X - 0.24, 1.64, C.z1 + 0.4, 0.09]], 0.08, K.CAN, 10);
  for (let i = 0; i < 9; i++) { const a = i * 0.7; const [lx, lz] = [Math.cos(a), Math.sin(a)]; const [px, py, pz] = [X - 0.24, 1.64, C.z1 + 0.4]; m.face([[px, py, pz], [px + lx * 0.12 - lz * 0.035, py + 0.2 + 0.04 * (i % 3), pz + lz * 0.12 + lx * 0.035], [px + lx * 0.24, py + 0.12 + 0.06 * (i % 3), pz + lz * 0.24], [px + lx * 0.12 + lz * 0.035, py + 0.18 + 0.04 * (i % 3), pz + lz * 0.12 - lx * 0.035]], K.LEAF); }
  // The rail: three things on it, one of them white.
  const rail = 0.62;
  m.tube([[3.62, 0, rail], [3.62, 1.62, rail], [3.62, 1.62, rail + 1.05], [3.62, 0, rail + 1.05]], 0.02, K.STEEL, 7);
  for (const [z, k, t] of [[rail + 0.24, K.SHEET, 0.62], [rail + 0.5, K.LEATHER, 0.9], [rail + 0.76, K.CLOTH, 0.78]]) {
    m.tube([[3.62, 1.62, z], [3.62, 1.54, z]], 0.008, K.STEEL, 4);
    m.face([[3.36, 1.42, z + 0.05], [3.4, 1.42 - t, z + 0.06], [3.84, 1.42 - t, z + 0.06], [3.88, 1.42, z + 0.05], [3.7, 1.52, z + 0.02], [3.54, 1.52, z + 0.02]], k);
    m.face([[3.88, 1.42, z - 0.05], [3.84, 1.42 - t, z - 0.06], [3.4, 1.42 - t, z - 0.06], [3.36, 1.42, z - 0.05], [3.54, 1.52, z - 0.02], [3.7, 1.52, z - 0.02]], k);
    m.face([[3.36, 1.42, z - 0.05], [3.4, 1.42 - t, z - 0.06], [3.4, 1.42 - t, z + 0.06], [3.36, 1.42, z + 0.05]], k);
  }
  for (const [x, z] of [[3.5, rail + 0.3], [3.62, rail + 0.42], [3.52, rail + 0.75]]) { m.block([x - 0.13, 0.02, z - 0.045], [x + 0.13, 0.11, z + 0.045], K.LEATHER); }
  m.block([2.3, 0, Z - 0.06], [3.5, 2.3, Z], K.METAL, { sides: "xXYz" });
  m.block([2.38, 0.02, Z - 0.09], [3.42, 2.22, Z - 0.06], K.DARK, { sides: "xXYz" });
  m.tube([[2.52, 1.0, Z - 0.09], [2.52, 1.0, Z - 0.14], [2.66, 1.0, Z - 0.14]], 0.015, K.STEEL, 6);
  // Two loudspeakers, one on the other, by the door.
  for (const y of [0, 0.62]) {
    m.block([1.35, y, 2.62], [1.95, y + 0.6, Z], K.DARK, { sides: "xXYz" });
    for (const [cy, r] of [[0.22, 0.16], [0.46, 0.07]]) { m.tube([[1.65, y + cy, 2.62, r], [1.65, y + cy, 2.6, r]], r, K.METAL, 14); m.tube([[1.65, y + cy, 2.6, r * 0.8], [1.65, y + cy, 2.595, r * 0.3]], r, K.LEATHER, 14); }
  }
  // A tube of light, stood in a corner.
  m.tube([[-X + 0.12, 0.1, Z - 0.14], [-X + 0.12, 2.3, Z - 0.14]], 0.022, K.TUBE, 7);
  return m.done();
}
