// src/world/inside/tower.js: the top floor of Arasaka Tower, in "My Moon My Man".
// David Martinez comes in by the window, in the Cyberskeleton. Faraday has Lucy;
// Douglas, who was to pay for her, will not; and Adam Smasher, whom it was made
// for, has come to see it broken.
//
// Dark, all of it, but for the Moon: that is the light, through the great window,
// in panes along a floor that has the city in it again.
import * as THREE from "three";
import { createFaradayIn, faradayAt } from "../crew.js";
import { createSmasher } from "../smasher.js";
import { FACES, arrived, standIn } from "../stand-in.js";
import { douglasOf } from "./douglas.js";
import { TINTED, createFigure } from "./figure.js";
import { housed, ink, roomGlow, roomPaint } from "./kit.js";
import { AFRAID, lucyOf } from "./lucy.js";
import { createMen } from "./militech.js";
import { MOON_WAY, NIGHT_VIEW } from "./night-view.js";
import { LOOK, MARKS, createHeave, createMarks, marks } from "./pull-marks.js";
import { painter } from "./sheet.js";
import { skeletonOf } from "./skeleton.js";
import { LETTERS } from "./tower-letters.js";
import { K, KINDS, towerModel } from "./tower-model.js";
import { DAIS, DOUGLAS_T, FARADAY_T, HALL_T, HERE_T, LUCY_T, MANY_T, PANE, SMASHER_T } from "./tower-places.js";

const PAINT = {
  FLOOR: ["#ffffff", "#ffffff"], VIEW: ["#ffffff", "#ffffff"], FRAME: ["#4f9aa0", "#04090f"], BEAM: ["#2a6870", "#071218"], TUBE: ["#d8fffa", "#d8fffa"], WALL: ["#1f5860", "#081820"], DAIS: ["#4a9aa0", "#0c2026"], LIP: ["#5fb0b4", "#0a181e"], RACK: ["#2f7078", "#061016"], LED: ["#ffffff", "#ffffff"], SIGN: ["#ffffff", "#ffffff"],
  GLASS: ["#d8fbff", "#2f8a94"], SKY: ["#ffffff", "#ffffff"], DESK: ["#3f8088", "#081318"], SPILL: ["#7a0c14", "#3a0810"], BLAZE: ["#ffffff", "#ffffff"],
};
const S = MOON_WAY;
const flat = Math.hypot(S[0], S[2]);
const WAY = [-S[0] / flat, -S[2] / flat]; // which way a shadow goes from the Moon
const f = (v) => v.toFixed(4);
const f3 = (v) => `vec3(${v.map(f).join(", ")})`;
const GLSL = (at) => /* glsl */ `
  vec3 o_ = vWorld - ${f3(at)};
  const vec3 MOON_ = ${f3(S)};
  // Whether the Moon gets there: back along its light to the great window, and
  // through one of its panes or not.
  float back_ = (${f(HALL_T.z0)} - o_.z) / MOON_.z;
  vec3 w_ = o_ + MOON_ * back_;
  float pane_ = in_(0.16 - abs(fract((w_.x + ${f(HALL_T.x)}) / ${f(PANE)} + 0.5) - 0.5) * ${f(PANE)}) * in_(0.12 - min(abs(w_.y - 3.4), abs(w_.y - 6.6)));
  float in_w = in_(abs(w_.x) - ${f(HALL_T.x - 0.1)}) * in_(0.4 - w_.y) * in_(w_.y - ${f(HALL_T.tall)});
  float moonlit = in_w * pane_;
  float near_ = clamp(1.0 - (o_.z - ${f(HALL_T.z0)}) / 34.0, 0.0, 1.0);
  float red_ = (dot(n, normalize(vec3(12.8, 2.6, clamp(o_.z, ${f(DAIS.z0 + 0.6)}, ${f(DAIS.z1 - 0.3)})) - o_)) * 0.8 + 0.2) * 5.0 / (1.5 + length(vec3(12.8, 2.6, clamp(o_.z, ${f(DAIS.z0 + 0.6)}, ${f(DAIS.z1 - 0.3)})) - o_)) + 0.2 * (noise(p * 1.7) - 0.5);
  if (k == ${K.VIEW} || k == ${K.SKY}) {
    own = true;
    glow = 0.9;
    lit = view_(normalize(vWorld - uCam), 0.0);
    // (The glass has a little of the room in it.)
    if (k == ${K.VIEW} && o_.z < ${f(HALL_T.z1 - 0.5)}) lit = mix(lit, ${ink("#3f9fa4")}, in_(abs(fract((p.x * 0.8 + p.y) * 0.16) - 0.5) - 0.06) * 0.12);
  } else if (k == ${K.FLOOR}) {
    own = true;
    bare = true;
    // Black stone in slabs; the window and all that is in it again, broken by how
    // it was laid; the Moon in panes; what was spilled.
    vec2 slab = floor(p / vec2(2.6, 2.6));
    vec3 up_ = normalize(vec3((hash12(slab) - 0.5) * 0.012, 1.0, (hash12(slab + 4.0) - 0.5) * 0.012));
    vec3 r = reflect(normalize(vWorld - uCam), up_);
    float tz = (${f(HALL_T.z0)} - o_.z) / min(r.z, -0.0001);
    vec3 hz = o_ + r * tz;
    float tx = (${f(-HALL_T.x)} - o_.x) / min(r.x, -0.0001);
    vec3 hx = o_ + r * tx;
    float a1 = step(r.z, 0.0) * in_(abs(hz.x) - ${f(HALL_T.x)}) * step(0.35, hz.y) * step(hz.y, ${f(HALL_T.tall)});
    float a2 = step(r.x, 0.0) * step(abs(hx.z - 2.0), 19.0) * step(0.35, hx.y) * step(hx.y, ${f(HALL_T.tall)}) * (1.0 - a1);
    float bars = a1 * in_(abs(fract((hz.x + ${f(HALL_T.x)}) / ${f(PANE)} + 0.5) - 0.5) * ${f(PANE)} - 0.12) + a2 * in_(abs(fract((hx.z - ${f(HALL_T.z0)}) / ${f(PANE * 1.169)} + 0.5) - 0.5) * ${f(PANE * 1.169)} - 0.12);
    float g = noise(p * 1.3) * 0.6 + noise(p * 5.0) * 0.4;
    lit = mix(${ink("#04090e")}, ${ink("#0a1a20")}, step(0.52, g));
    lit = mix(lit, view_(r, 0.0) * 0.62, (a1 + a2) * (1.0 - clamp(bars, 0.0, 1.0)) * 0.86);
    float moon2 = moonlit * step(0.0, 0.94 - 0.35 * (1.0 - near_) * 2.0 * g);
    lit = mix(lit, lit * 0.55 + ${ink("#3f9aa0")} * mix(0.75, 1.0, step(0.5, g)), moon2 * (0.35 + 0.65 * near_));
    // Arasaka's ring and its three bars, let into the stone in red (arasaka.js).
    vec2 q_ = p - vec2(0.0, 3.4);
    float seal = min(abs(length(q_) - 3.9) - 0.31, max(abs(q_.x) - 0.36, abs(q_.y) - 2.43));
    seal = min(seal, max(abs(abs(q_.x) - 1.62) - 0.36, abs(q_.y) - 1.44));
    lit = mix(lit, mix(${ink("#3a0a12")}, ${ink("#b8283a")}, moon2) + lit * 0.25, in_(seal) * 0.9);
    lit = mix(lit, ${ink("#ff8a7a")}, in_(abs(seal + 0.02) - 0.014) * moon2 * 0.8);
    float se = max(seam(p.x, 2.6, 0.018), seam(p.y, 2.6, 0.018));
    lit = mix(lit, ${ink("#020508")}, se);
    lit = mix(lit, ${ink("#7a2018")}, in_(0.7 - red_) * 0.55);
    lit = mix(lit, ${ink("#c84028")}, in_(1.35 - red_) * 0.7);
    ${marks({ way: WAY, low: "#081216", lit: "#1f4a50", gap: "#010305", edge: "#9ff0ec", crack: "#010305" })}
    // Those who were in his way.
    lit = mix(lit, ${ink("#5a0a12")}, uDown * in_(length((p - vec2(1.1, -8.9)) * vec2(0.8, 1.3)) - 0.9 + 0.5 * noise(p * 2.4)));
    // What stands in the Moon's light lies along the floor toward you.
    vec2 w2 = vec2(${f(WAY[0])}, ${f(WAY[1])});
    vec2 t2 = vec2(-w2.y, w2.x);
    float sh = 9.0;
    vec2 e_ = vec2(dot(p - uHim.xy, t2), dot(p - uHim.xy, w2));
    if (uHim.z > 0.5) {
      sh = max(abs(abs(e_.x) - 0.48) - 0.2, abs(e_.y - 3.0) - 3.2);
      sh = min(sh, max(abs(abs(e_.x) - 1.85) - 0.62, abs(e_.y - 3.6) - 2.9));
      sh = min(sh, max(abs(abs(e_.x) - 1.5) - 0.95, abs(e_.y - 8.2) - 2.3));
      sh = min(sh, max(abs(e_.x) - 0.42, abs(e_.y - 6.4) - 2.4)) + 0.1 * (noise(p * 3.0) - 0.5);
    }
    for (int i = 0; i < 2; i++) {
      vec2 at_ = i == 0 ? vec2(${f(LUCY_T.at[0])}, ${f(LUCY_T.at[2])}) : uFar;
      vec2 v2 = vec2(dot(p - at_, t2), dot(p - at_, w2));
      sh = min(sh, max(abs(v2.x) - 0.2 + 0.02 * v2.y, abs(v2.y - 2.1) - 2.2));
    }
    lit = mix(lit, ${ink("#020609")}, in_(sh) * 0.88);
    ${LOOK}
  } else if (k == ${K.TUBE}) {
    own = true;
    glow = 1.0;
    float is = step(0.24, hash12(vec2(floor(o_.z / 4.4), floor(uClock * 8.0)))) * step(hash12(vec2(floor(o_.z / 4.4), 3.0)), 0.7);
    lit = mix(${ink("#0f2a30")}, lit, is);
    glow = 0.3 + 0.7 * is;
  } else if (k == ${K.SIGN}) {
    own = true;
    glow = 1.0;
    lit = mix(${ink("#0b242a")}, ${ink("#f4ffff")}, pic(p).r);
  } else if (k == ${K.LED}) {
    own = true;
    glow = 0.7;
    vec2 q = vec2(fract(p.x), p.y);
    vec2 g = floor(q * vec2(6.0, 26.0));
    lit = mix(${ink("#050d12")}, ${ink("#0c2228")}, step(0.3, fract(q.y * 26.0)));
    float r = hash12(g + floor(p.x) * 7.0 + floor(uClock * (1.0 + 3.0 * hash12(g))));
    lit = mix(lit, r > 0.93 ? ${ink("#ff4a3a")} : ${ink("#5fe8dc")}, step(0.72, r) * step(abs(fract(q.x * 6.0) - 0.5), 0.2) * step(abs(fract(q.y * 26.0) - 0.6), 0.16));
  } else if (k == ${K.BLAZE}) {
    // Red glass, and Night City on fire a long way under it.
    own = true;
    glow = 1.0;
    float s = noise(vec2(p.x * 7.0 + uClock * 0.05, p.y * 3.0)) * 0.6 + noise(vec2(p.x * 19.0, p.y * 8.0 - uClock * 0.2)) * 0.4;
    lit = mix(${ink("#5a0f14")}, ${ink("#c8301e")}, step(0.4 + 0.3 * p.y, s));
    lit = mix(lit, ${ink("#ff7a3a")}, step(0.56 + 0.4 * p.y, s));
    float r = hash12(vec2(floor(p.x * 34.0), 2.0));
    lit = mix(lit, ${ink("#2a070c")}, step(p.y, 0.12 + 0.34 * r * r));
    lit = mix(lit, ${ink("#1a060a")}, in_(abs(fract(p.x * 4.0) - 0.5) * 2.0 - 0.02));
  } else if (k == ${K.GLASS}) {
    own = true;
    glow = 0.7;
    float g = dot(n, normalize(vec3(0.3, 0.8, -0.5)));
    lit = mix(${ink("#1c6470")}, ${ink("#7fdce0")}, step(0.4, g + 0.6 * (hash12(floor(o_.xz * 3.0)) - 0.5)));
    lit = mix(lit, ${ink("#f4ffff")}, in_(vInk - 0.012));
  } else {
    float to_ = dot(n, MOON_);
    on = moonlit * in_(0.1 - to_) * step(0.12, near_);
    if (k == ${K.WALL} || k == ${K.BEAM}) {
      bare = k == ${K.WALL};
      float se = max(seam(p.x, 2.2, 0.014), seam(p.y, 1.8, 0.014)) * (bare ? 1.0 : 0.0);
      // (Slab by slab, each cut a little darker or lighter; a scratch here and there.)
      vec2 sl = floor(p / vec2(2.2, 1.8));
      dim = mix(dim, ${ink("#0c2229")}, step(0.62, hash12(sl + 2.0)));
      dim = mix(dim, ${ink("#112e36")}, in_(abs(fract((p.x * 0.7 + p.y) * 0.21 + hash12(sl)) - 0.5) - 0.02) * step(0.7, hash12(sl + 6.0)));
      dim = mix(dim, dim * 0.4, se);
      lit = mix(lit, lit * 0.5, se);
    }
    // What the window gives all round: the edge of anything that looks at it.
    dim = mix(dim, ${ink("#1c5058")}, in_(0.42 - max(-n.z, 0.0) * (0.4 + 0.6 * near_)) * 0.9);
    dim = mix(dim, ${ink("#4a1418")}, in_(0.62 - red_));
    dim = mix(dim, ${ink("#a83020")}, in_(1.3 - red_));
    if (!bare) dim = mix(dim, ${ink("#7fdcd8")}, in_(vInk - 0.014) * step(fwidth(vInk), 0.02) * near_ * 0.8);
  }
  // Too much of it, and it all goes the colour of that.
  lit = mix(lit, dot(lit, vec3(0.4, 0.4, 0.2)) * ${ink("#ff5a4a")} * 1.9, uStrain * 0.55);
  dim = mix(dim, dot(dim, vec3(0.4, 0.4, 0.2)) * ${ink("#ff5a4a")} * 1.9, uStrain * 0.55);
`;

export function createTower(scene, shared, { at, reduced = false }) {
  const here = ([x, y, z]) => [at[0] + x, at[1] + y, at[2] + z];
  const value = (v) => ({ value: v });
  const [uClock, uStrain, uDown, uWild, uCharge] = [0, 0, 0, 0, 0].map(value);
  const uHim = value(new THREE.Vector3());
  const uFar = value(new THREE.Vector2(FARADAY_T.at[0], FARADAY_T.at[2]));
  const CUT = [0, 0, 512, 73];
  const { canvas, fill, say } = painter({}, LETTERS, { size: 512, fine: 2 });
  fill("#000000", 0, 0, 512, 512);
  say("arasaka", 256, 60, 62, "#ffffff", { mid: true });
  const uSheet = value(new THREE.CanvasTexture(canvas));
  const field = createMarks();
  const material = roomPaint({ name: "tower", kinds: KINDS, paint: PAINT, uniforms: { ...shared, uSheet, uClock, uStrain, uDown, uHim, uFar, ...field.uniforms }, glsl: GLSL(at), head: `uniform float uStrain; uniform float uDown; uniform vec3 uHim; uniform vec2 uFar; ${MARKS} ${NIGHT_VIEW(0.2, [0.06, 0.145, -0.98])}`, lamps: [] });
  material.fragmentShader = material.fragmentShader.replace("col = cityFog(col, vWorld, glow);", "");
  material.side = THREE.DoubleSide;
  const room = new THREE.Mesh(standIn(FACES), material);
  const { x: X, z0: Z0, tall: H } = HALL_T;
  // The Moon in the air of it, a sheet to a pane.
  const beams = roomGlow([-2, -1, 0, 1, 2, 3].map((i) => {
    const x = (i - 0.5) * PANE * 1.02;
    const [dx, dy, dz] = S.map((v) => -v * 17);
    return { pts: [here([x - 1.4, H - 0.3, Z0 + 0.3]), here([x + 1.4, H - 0.3, Z0 + 0.3]), here([x + 1.4 + dx, Math.max(H - 0.3 + dy, 0.1), Z0 + 0.3 + dz]), here([x - 1.4 + dx, Math.max(H - 0.3 + dy, 0.1), Z0 + 0.3 + dz])], hex: "#8ff0ea", most: 0.055, shape: "sheet", seed: i };
  }), { ...shared, uClock }, "tower_glow");
  const off = housed(scene, [room, beams]);
  const rim = { at: here([S[0] * 60, S[1] * 60, S[2] * 60]), hex: "#b8fff8" };
  const key = [S[0], S[1] + 0.12, S[2]];
  const front = [0.62, 0.5, 0.6]; // (what the floor gives back: those who face the room have a face)
  const men = createMen(scene, shared, { many: MANY_T, at, sun: S, uClock, name: "arasaka_men", rim: "#a8fff4", long: 0.62, drawn: 0.42, paint: { PLATE: ["#a8dade", "#1c3c46"], CLOTH: ["#6a9aa0", "#12262f"], VISOR: ["#ff4a3a", "#ff3a2a"], GUN: ["#4f7a80", "#0a161c"], BAND: ["#f4ffff", "#8fb8bc"], SKIN: ["#a8dade", "#1c3c46"], SHADE: ["#020609", "#020609"], POUCH: ["#3f6a70", "#0a161c"] } });
  const heave = createHeave(scene, shared, { at, uSlams: field.uniforms.uSlams, uPull: field.uniforms.uPull, uClock, sun: S, tones: { stone: ["#0c1c22", "#5fb0b4"], dust: ["#1f5058", "#4f9aa0", "#a8f0ec"], crown: ["#081418", "#3f8088"] } });
  const skeleton = createFigure(scene, shared, skeletonOf(rim, {
    name: "tower_skeleton", key, edge: 0.12, uWild, uCharge, glow: "#ff4a34",
    paint: { HULL: ["#4f8088", "#070e14"], HULL2: ["#6fa4aa", "#0c1820"], EDGE: ["#c8fff8", "#2a5a62"], JOINT: ["#2f5058", "#05090e"], STRAP: ["#ff6a3a", "#8a2418"], VENT: ["#ff5a3a", "#d83a24"], SKIN_D: ["#b8b4a0", "#3a4448"], FACE_D: ["#b8b4a0", "#3a4448"], EAR_D: ["#b8b4a0", "#3a4448"], HAIR_D: ["#3a4448", "#0a1016"] },
  }), { at: here([0, 0, 0]), faces: Math.PI, reduced });
  const tone = [0.6, 0.92, 0.94];
  const colder = (who, more = () => "") => ({ ...who, glsl: (a, b) => `${who.glsl(a, b)}\n${more(a)}\n${TINTED} if (glow < 0.65) col = mix(col, vec3(dot(col, vec3(0.35, 0.5, 0.15))), 0.3) * vec3(${tone.map((c) => c.toFixed(2)).join(", ")});` });
  const lucy = createFigure(scene, shared, colder(lucyOf(rim, { key: front }), AFRAID), { at: here(LUCY_T.at), faces: LUCY_T.faces, reduced });
  const douglas = createFigure(scene, shared, douglasOf(rim, { key: front, tint: tone }), { at: here(DOUGLAS_T.at), faces: DOUGLAS_T.faces, reduced });
  let hurt = false;
  const bearing = (clock) => {
    const { turns, shut } = faradayAt(hurt ? 0 : clock);
    return hurt ? { turns: { ...turns, faraday_torso: [0.62 + 0.03 * Math.sin(clock * 3), 0, 0.1], faraday_head: [0.1 + 0.03 * Math.sin(clock * 9), -1.95, 0.5], faraday_right: [0.5, 0, -0.3], faraday_left: [0.5, 0, 0.3] }, shut } : { turns, shut };
  };
  const faraday = createFaradayIn(scene, shared, { name: "tower_faraday", spot: { at: here(FARADAY_T.at), faces: FARADAY_T.faces }, key: front, sign: rim.at, neon: "#b8fff8", room: [0.62, 0.92, 0.94, 0.72], poseOf: bearing, reduced });
  faraday.group.rotation.order = "YXZ";
  const smasher = createSmasher(scene, shared, { reduced, spot: { at: here(SMASHER_T.at), faces: SMASHER_T.faces } });
  for (const g of [faraday.group, smasher.group]) g.visible = false;
  const making = towerModel(at, [[CUT[0] / 512, 1 - CUT[3] / 512], [CUT[2] / 512, 1 - CUT[3] / 512], [CUT[2] / 512, 1], [CUT[0] / 512, 1]]);
  let made = false;
  let before = null;
  return {
    meshes: [room, beams, heave.mesh, faraday.group, smasher.group, ...men.meshes, ...skeleton.meshes, ...lucy.meshes, ...douglas.meshes],
    make() {
      if (made) return [men, skeleton, lucy, douglas].every((p) => p.make());
      const step = making.next();
      if (step.done) arrived(step.value, room);
      made = Boolean(step.done);
      return false;
    },
    enter() {
      before = null;
      field.clear();
    },
    /** How hard it pulls, and how far gone he is (room-sounds.js). */
    get slowed() {
      return uCharge.value;
    },
    get wrong() {
      return uStrain.value;
    },
    has: () => false,
    update(is, { wants = null, hands = null } = {}) {
      const seen = is && made;
      const now = shared.uTime.value;
      const dt = before === null || !is ? 0 : Math.min(Math.max(now - before, 0), 0.1);
      before = is ? now : null;
      room.visible = beams.visible = heave.mesh.visible = seen;
      men.show(seen);
      // Faraday on his feet till he is told; then not. Smasher once he is.
      hurt = wants === "smasher";
      const stage = wants === "faraday" || hurt;
      const f_ = hurt ? FARADAY_T.down : FARADAY_T.at;
      faraday.group.position.set(...here(hurt ? [f_[0], 0.17, f_[2] + 1.55] : f_));
      faraday.group.rotation.set(hurt ? -Math.PI / 2 + 0.1 : 0, hurt ? 0.12 : FARADAY_T.faces, 0);
      uFar.value.set(f_[0], f_[2]);
      faraday.uniforms.uKey.value.set(...(hurt ? [-0.7, 0.62, -0.36] : front)).normalize();
      uDown.value = hurt ? 1 : 0;
      faraday.update(seen);
      lucy.update(seen);
      douglas.update(seen, { turn: hurt ? 0.3 : 0 });
      if (seen && hurt) smasher.update(true);
      smasher.group.visible = seen && hurt;
      skeleton.update(false);
      if (!seen) return;
      uClock.value = now % 3600;
      const its = hands && !stage;
      const him = its ? hands.him : stage ? [HERE_T.at[0], HERE_T.at[2]] : [0, 11];
      skeleton.stand(here([him[0], 0, him[1]]), its ? hands.faces : Math.PI);
      uHim.value.set(him[0], him[1], 1);
      const you = its ? hands.you : null;
      uCharge.value = you ? you.charge : 0;
      uStrain.value += ((you ? you.strain * you.strain : 0) - uStrain.value) * (1 - Math.exp(-dt * 4));
      uWild.value = you ? 1 : 0;
      skeleton.update(true, its ? { lift: you.slips > 0 ? 0 : you.held ? 0.35 + 0.65 * you.charge : 0, slam: hands.slam, walk: hands.walk, pace: hands.pace, look: you.slips > 0 ? 0.5 : 0 } : { lift: wants === "faraday" ? 0.12 : 0, look: 0.14 });
      field.update(dt, hands, you);
      const list = hands?.foes?.map((f_2) => ({ ...f_2, there: f_2.wave <= hands.you.wave && f_2.state !== "waits" })) ?? [];
      while (list.length < MANY_T) list.push({ x: 0, y: 0, z: 0, yaw: 0, flat: 0, fires: false, walk: 0, there: false });
      men.set(list, him);
    },
    dispose() {
      for (const p of [men, heave, skeleton, lucy, douglas, faraday, smasher]) p.dispose();
      uSheet.value.dispose();
      off();
    },
  };
}
