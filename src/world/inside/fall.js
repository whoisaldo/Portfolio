// src/world/inside/fall.js: out of the window, in "My Moon My Man": David Martinez
// in what is left of the Cyberskeleton, Lucy holding on to him, and a hundred and
// twenty-four floors. He does not know where he is, and she tells him.
//
// Nothing of it moves but everything else: the tower goes up past them, the city
// comes, glass turns in the air beside them; and the Moon stays where it is.
// She is lit pink and he is lit green, both of them blue.
import * as THREE from "three";
import { COMMON } from "../glsl.js";
import { FACES, arrived, standIn } from "../stand-in.js";
import { TINTED, createFigure } from "./figure.js";
import { HELP, build, housed, ink, roomPaint } from "./kit.js";
import { AFRAID, lucyOf } from "./lucy.js";
import { NIGHT_VIEW } from "./night-view.js";
import { skeletonOf } from "./skeleton.js";
import { FALLS_ } from "./tower-places.js";

const KINDS = ["SKY", "FACE"];
const K = { SKY: 0, FACE: 1 };
const WALL = -10.5; // where the tower goes by
const PACE = 34; // metres a second, or what looks it
const roll = (i) => { const s = Math.sin(i * 53.9 + 1.3) * 43758.5453; return s - Math.floor(s); };

const GLSL = () => /* glsl */ `
  own = true;
  glow = 0.9;
  if (k == ${K.SKY}) lit = view_(normalize(vWorld - uCam), uFall) * vec3(0.62, 0.8, 1.32);
  else {
    // Its glass, floor after floor, too fast to be read: the uprights stay, and
    // what is lit in it is a streak.
    float y = p.y - uFall * 1.9;
    float col_ = floor(p.x / 2.2);
    float up_ = in_(abs(fract(p.x / 2.2) - 0.5) * 2.2 - 1.04);
    vec3 r = reflect(normalize(vWorld - uCam), vec3(1.0, 0.0, 0.0));
    lit = mix(${ink("#06111f")}, ${ink("#0c2036")}, step(0.5, hash12(vec2(col_, 3.0))));
    lit = mix(lit, view_(r, uFall) * 0.6, 0.55);
    float n_ = noise(vec2(col_ * 7.3, y * 0.085));
    float on_ = step(0.6, n_);
    float k_ = hash12(vec2(col_, floor(y * 0.05)));
    lit = mix(lit, k_ < 0.55 ? ${ink("#4fc8e8")} : k_ < 0.8 ? ${ink("#ffd27a")} : ${ink("#ff5fa8")}, on_ * in_(abs(fract(p.x / 2.2 * 3.0) - 0.5) - 0.3) * 0.75);
    lit = mix(lit, ${ink("#02060e")}, 1.0 - up_);
    lit = mix(lit, ${ink("#02060e")}, in_(abs(fract(y / 7.2) - 0.5) - 0.07) * 0.7);
  }
`;

/** Glass, in the air with them, turning. */
function shards(scene, shared, at, uFall) {
  const data = { position: [], normal: [], aSeed: [] };
  for (let i = 0; i < 90; i++) {
    const r = 0.05 + 0.3 * roll(i) ** 2;
    const seed = [roll(i + 200), roll(i + 300), roll(i + 400), roll(i + 500)];
    for (const a of [0, 2.0 + roll(i + 600), 4.2]) { data.position.push(Math.cos(a) * r, Math.sin(a) * r, 0); data.normal.push(0, 0, 1); data.aSeed.push(...seed); }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, size] of [["position", 3], ["normal", 3], ["aSeed", 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data[name], size));
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    name: "fall_glass",
    uniforms: { ...shared, uFall },
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;
      uniform float uFall;
      varying vec3 vN;
      varying float vS;
      mat2 rot(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
      void main() {
        float t = uFall * 0.06;
        vec3 p = position;
        vec3 n = normal;
        float a = t * (2.0 + 5.0 * aSeed.x) + aSeed.y * 6.0;
        float b = t * (1.0 + 4.0 * aSeed.z) + aSeed.w * 6.0;
        p.yz = rot(a) * p.yz; n.yz = rot(a) * n.yz;
        p.xz = rot(b) * p.xz; n.xz = rot(b) * n.xz;
        // Round them, at whatever pace each has, and never through them.
        float far = 1.7 + 9.0 * aSeed.x;
        float w = aSeed.y * 6.283;
        p += vec3(cos(w) * far, mod(aSeed.z * 26.0 + uFall * 0.16 * (aSeed.w - 0.4), 26.0) - 11.0, sin(w) * far);
        vN = n;
        vS = aSeed.w;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      varying vec3 vN;
      varying float vS;
      ${HELP}
      void main() {
        vec3 n = normalize(vN);
        float l = abs(dot(n, normalize(vec3(0.1, 0.4, -0.9))));
        vec3 col = mix(${ink("#12386a")}, ${ink("#4fb0e0")}, step(0.35, l));
        col = mix(col, vS > 0.7 ? ${ink("#ff7ad8")} : ${ink("#f4ffff")}, step(0.82, l));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.name = "fall_glass";
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.matrix.makeTranslation(...at);
  mesh.visible = false;
  scene.add(mesh);
  return { mesh, dispose() { scene.remove(mesh); g.dispose(); mesh.material.dispose(); } };
}

export function createFall(scene, shared, { at, reduced = false }) {
  const here = ([x, y, z]) => [at[0] + x, at[1] + y, at[2] + z];
  const [uClock, uFall, uWild, uCharge] = [0, 0, 0, 0].map((value) => ({ value }));
  const material = roomPaint({ name: "fall", kinds: KINDS, paint: { SKY: ["#ffffff", "#ffffff"], FACE: ["#ffffff", "#ffffff"] }, uniforms: { ...shared, uSheet: { value: null }, uClock, uFall }, glsl: GLSL(), head: `uniform float uFall; ${NIGHT_VIEW(0.34)}`, lamps: [] });
  material.fragmentShader = material.fragmentShader.replace("col = cityFog(col, vWorld, glow);", "");
  material.side = THREE.DoubleSide;
  const air = new THREE.Mesh(standIn(FACES), material);
  const off = housed(scene, [air]);
  const glass = shards(scene, shared, at, uFall);
  // Turned to each other, all of it leaning: side on, close to; and from further
  // off with its arms out against the Moon.
  const LEAN = 0.2;
  const lean = new THREE.Matrix4().makeRotationZ(LEAN);
  const him = new THREE.Matrix4();
  const hers = new THREE.Vector3();
  const turn = (way) => {
    him.makeRotationY(way).multiply(lean);
    hers.set(...FALLS_.her).applyMatrix4(him);
    david.stand(here([0, 0, 0]), way);
    lucy.stand(here(hers.toArray()), way + Math.PI);
  };
  const blue = (who, [r, g, b], more = () => "") => ({ ...who, glsl: (a, c) => `${who.glsl(a, c)}\n${more(a)}\n${TINTED} if (glow < 0.65) { float g_ = dot(col, vec3(0.35, 0.5, 0.15)); col = mix(vec3(g_), col, 0.3) * vec3(${r}, ${g}, ${b}); }` });
  const david = createFigure(scene, shared, blue(skeletonOf({ at: here([2, -14, 5]), hex: "#6bff2a" }, {
    name: "fall_skeleton", key: [0.12, 0.42, -0.9], edge: 0.32, uWild, uCharge,
    paint: { HULL: ["#6a88b0", "#0a1426"], HULL2: ["#86a4c8", "#101c34"], EDGE: ["#b8d8f0", "#2a4a78"], JOINT: ["#4a6288", "#080f1e"], STRAP: ["#ff8a5a", "#7a3038"], SKIN_D: ["#c0c8d8", "#4a5678"], FACE_D: ["#c0c8d8", "#4a5678"], EAR_D: ["#c0c8d8", "#4a5678"], HAIR_D: ["#4a5a80", "#0c1428"] },
  }), ["0.42", "0.74", "1.35"]), { at: here([0, 0, 0]), faces: Math.PI / 2, roll: LEAN, reduced });
  const lucy = createFigure(scene, shared, { ...blue(lucyOf({ at: here([-3, 9, 7]), hex: "#ff5ae8" }, { key: [-0.5, 0.5, -0.7] }), ["0.56", "0.86", "1.3"], AFRAID), sees: 0 }, { at: here([0, 0, 0]), faces: -Math.PI / 2, roll: -LEAN, reduced });
  let made = false;
  let before = null;
  return {
    meshes: [air, glass.mesh, ...david.meshes, ...lucy.meshes],
    make() {
      if (made) return [david, lucy].every((p) => p.make());
      const m = build(at);
      m.ball([0, 0, 0], [240, 240, 240], K.SKY, 26, 16);
      m.quad([[WALL, -230, 170], [WALL, -230, -60], [WALL, 230, -60], [WALL, 230, 170]], K.FACE);
      arrived(m.done(), air);
      made = true;
      return false;
    },
    enter() {
      before = null;
      uFall.value = 12;
    },
    has: () => false,
    update(is, { wants = null } = {}) {
      const seen = is && made;
      const now = shared.uTime.value;
      const dt = before === null || !is ? 0 : Math.min(Math.max(now - before, 0), 0.1);
      before = is ? now : null;
      air.visible = glass.mesh.visible = seen;
      if (!seen) {
        david.update(false);
        lucy.update(false);
        return;
      }
      uClock.value = now % 3600;
      uFall.value += dt * PACE * (reduced ? 0.12 : 1);
      // Close to, what hangs between them and the eye is not there; and he is
      // himself again from the third picture of it on (plans.js).
      const [ex, ey, ez] = ["x", "y", "z"].map((c, i) => shared.uCam.value[c] - at[i]);
      const near = Math.hypot(ex, ey - 2.4, ez) < 4.2;
      uWild.value = wants === "fall" && ex > 1.4 && near ? 1 : 0;
      turn(near ? Math.PI / 2 : 0.5);
      david.update(true, { trail: 1, look: near ? 0.06 : 0.2, away: near ? (ex < -0.5 ? ["still", "legL", "legR", "torso", "head", "shL", "shR", "arL", "arR"] : ["shR", "arR"]) : null }); // (seen as he sees her, he is not in it)
      lucy.update(true);
    },
    dispose() {
      for (const p of [david, lucy, glass]) p.dispose();
      off();
    },
  };
}
