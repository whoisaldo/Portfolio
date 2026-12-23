// src/world/inside/tower-model.js: the top floor of Arasaka Tower: one room as
// long as a street, glass on three sides of it, a black floor that has all of it
// again; beams across the roof; on the right a step up, and behind that Arasaka's
// name and what is kept cold there. The glass he came in by is on the floor.
import { build } from "./kit.js";
import { DAIS, HALL_T, PANE } from "./tower-places.js";

export const KINDS = ["FLOOR", "VIEW", "FRAME", "BEAM", "TUBE", "WALL", "DAIS", "LIP", "RACK", "LED", "SIGN", "GLASS", "SKY", "DESK", "SPILL", "BLAZE"];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const roll = (i) => { const s = Math.sin(i * 71.9 + 2.7) * 43758.5453; return s - Math.floor(s); };

export function* towerModel(at, signAt) {
  const m = build(at);
  const { x: X, z0: Z0, z1: Z1, tall: H } = HALL_T;
  m.quad([[-X, 0, Z1], [X, 0, Z1], [X, 0, Z0], [-X, 0, Z0]], K.FLOOR);
  m.quad([[-X, H, Z0], [X, H, Z0], [X, H, Z1], [-X, H, Z1]], K.WALL);
  // The great window, and those down the left: what is outside is painted on them.
  m.quad([[-X, 0.35, Z0], [X, 0.35, Z0], [X, H, Z0], [-X, H, Z0]], K.VIEW);
  m.quad([[-X, 0.35, Z1], [-X, 0.35, Z0], [-X, H, Z0], [-X, H, Z1]], K.VIEW);
  m.block([-X, 0, Z0], [X, 0.35, Z0 + 0.35], K.FRAME, { sides: "YZ" });
  m.block([-X, 0, Z0], [-X + 0.35, 0.35, Z1], K.FRAME, { sides: "YX" });
  for (let i = 0; i <= 8; i++) { const x = -X + i * PANE; m.block([x - 0.09, 0.35, Z0], [x + 0.09, H, Z0 + 0.3], K.FRAME, { sides: "xXZ" }); }
  for (let z = Z0; z <= Z1 + 0.01; z += PANE * 1.169) m.block([-X, 0.35, z - 0.09], [-X + 0.3, H, z + 0.09], K.FRAME, { sides: "XzZ" });
  for (const y of [3.4, 6.6]) { m.block([-X, y - 0.05, Z0], [X, y + 0.05, Z0 + 0.22], K.FRAME, { sides: "yYZ" }); m.block([-X, y - 0.05, Z0], [-X + 0.22, y + 0.05, Z1], K.FRAME, { sides: "yYX" }); }
  yield;
  // Behind him: that was one too, and he came through it.
  m.quad([[X, 0, Z1], [-X, 0, Z1], [-X, H, Z1], [X, H, Z1]], K.VIEW);
  for (const x of [-X, -9.7, 9.7, X]) m.block([x - 0.1, 0, Z1 - 0.3], [x + 0.1, H, Z1], K.FRAME, { sides: "xXz" });
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const b = ((i + 1) / 26) * Math.PI * 2;
    const R = (t, r) => [Math.cos(t) * r * 1.5, 4.2 + Math.sin(t) * r, Z1 - 0.06];
    const cut = 4.2 + 0.9 * roll(i);
    const p = [R(a, 6.4), R(b, 6.4), R((a + b) / 2, cut)];
    if (p.every(([, y]) => y > 0.1 && y < H)) m.face(p.reverse(), K.GLASS);
  }
  yield;
  // The roof: beams on a slant from the left up to the right, light along them.
  for (let z = Z0 + 2.2; z < Z1; z += 4.4) {
    const F = (x, y, d) => [x, y, z + d];
    m.face([F(-X, H - 2.1, 0.2), F(X, H - 0.7, 0.2), F(X, H, 0.2), F(-X, H, 0.2)], K.BEAM);
    m.face([F(X, H - 0.7, -0.2), F(-X, H - 2.1, -0.2), F(-X, H, -0.2), F(X, H, -0.2)], K.BEAM);
    m.face([F(-X, H - 2.1, -0.2), F(X, H - 0.7, -0.2), F(X, H - 0.7, 0.2), F(-X, H - 2.1, 0.2)], K.BEAM);
    m.quad([F(-4.6, H - 1.665, -0.07), F(5.2, H - 1.135, -0.07), F(5.2, H - 1.135, 0.07), F(-4.6, H - 1.665, 0.07)], K.TUBE);
  }
  for (const [x, y] of [[-6, H - 1.0], [2, H - 0.62], [8.6, H - 0.4]]) m.block([x - 0.16, y, Z0], [x + 0.16, y + 0.3, Z1], K.BEAM, { sides: "xXy" });
  yield;
  // The right wall: slabs of it, a recess with a fire of a city behind red glass,
  // the name, and columns.
  m.quad([[X, 0, Z0], [X, 0, Z1], [X, H, Z1], [X, H, Z0]], K.WALL);
  m.quad([[X - 0.06, 1.7, DAIS.z0 + 0.6], [X - 0.06, 1.7, DAIS.z1 - 0.3], [X - 0.06, 3.5, DAIS.z1 - 0.3], [X - 0.06, 3.5, DAIS.z0 + 0.6]], K.BLAZE, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  m.quad([[X - 0.08, 4.5, -11.6], [X - 0.08, 4.5, -4.6], [X - 0.08, 5.5, -4.6], [X - 0.08, 5.5, -11.6]], K.SIGN, signAt);
  for (const z of [-15.6, -3.2, 2.4, 8.0, 13.6]) m.block([X - 1.0, 0, z - 0.5], [X, H, z + 0.5], K.BEAM, { sides: "xzZ" });
  // Racks, cold, with a light on each.
  for (const [z, n] of [[-0.4, 4], [5.2, 4], [10.8, 4]]) for (let i = 0; i < n; i++) { const a = z - 1.9 + i * 0.95; m.block([X - 0.95, 0, a], [X, 3.2, a + 0.82], K.RACK, { sides: "xzZY" }); m.quad([[X - 0.96, 0.2, a + 0.06], [X - 0.96, 0.2, a + 0.76], [X - 0.96, 3.05, a + 0.76], [X - 0.96, 3.05, a + 0.06]], K.LED, [[i + z * 3, 0], [i + z * 3 + 1, 0], [i + z * 3 + 1, 1], [i + z * 3, 1]]); }
  yield;
  // The step they stand on, its edge broken along.
  const { x: dx, z0, z1, high } = DAIS;
  m.quad([[dx, high, z1], [X, high, z1], [X, high, z0], [dx, high, z0]], K.DAIS);
  for (let i = 0; i < 9; i++) {
    const [a, b] = [z0 + ((z1 - z0) * i) / 9, z0 + ((z1 - z0) * (i + 1)) / 9];
    const [p, q] = [0.16 * roll(i), 0.16 * roll(i + 1)];
    m.face([[dx - 0.02 + p, 0, a], [dx - 0.02 + q, 0, b], [dx + q * 1.6, high, b], [dx + p * 1.6, high, a]], K.LIP);
  }
  m.face([[dx, 0, z1], [X, 0, z1], [X, high, z1], [dx, high, z1]], K.LIP);
  m.face([[X, 0, z0], [dx, 0, z0], [dx, high, z0], [X, high, z0]], K.LIP);
  // A table forty people could sit at, in two halves; what was on it.
  for (const [x0, x1, y0, y1, z] of [[-10.6, -7.4, 0.76, 0.76, 5.2], [-7.2, -4.6, 0.7, 0.04, 5.6]]) {
    m.face([[x0, y0, z + 0.9], [x1, y1, z + 0.9], [x1, y1 + 0.02, z - 0.9], [x0, y0 + 0.02, z - 0.9]], K.DESK);
    m.face([[x0, y0 - 0.1, z + 0.9], [x1, y1 - 0.04, z + 0.9], [x1, y1, z + 0.9], [x0, y0, z + 0.9]], K.DESK);
  }
  m.block([-10.2, 0, 4.7], [-9.6, 0.7, 5.7], K.DESK, { sides: "xXzZ" });
  // His way in, all over the floor.
  for (let i = 0; i < 90; i++) {
    const [x, z, r, t] = [(roll(i) - 0.5) * 17, Z1 - 1.2 - 15 * roll(i + 100) ** 1.6, 0.07 + 0.3 * roll(i + 200) ** 2.5, roll(i + 300) * 6.283];
    const up = i % 5 === 0 ? 0.5 * r : 0.006;
    m.face([0, 2.2, 4.1].map((a, j) => [x + Math.cos(t + a) * r, 0.012 + (j === 1 ? up : 0), z + Math.sin(t + a) * r]).reverse(), K.GLASS);
  }
  for (let i = 0; i < 30; i++) { const [x, z, r] = [dx - 0.1 - 1.7 * roll(i + 400) ** 2, z0 + (z1 - z0) * roll(i + 500), 0.05 + 0.2 * roll(i + 600) ** 2]; m.ball([x, r * 0.5, z], [r, r * 0.7, r * 0.8], K.LIP, 6, 4); }
  yield;
  m.ball([0, 0, 0], [240, 240, 240], K.SKY, 26, 14);
  return m.done();
}
