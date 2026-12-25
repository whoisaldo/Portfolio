// src/braindance/roam/capri.js: Capri, along for the ride.
//
// A projection out of 2078 that keeps up with the S4 at its flank, a hand on
// its roof. Capri comes unasked once the driving has got going, stays half a
// minute, tears apart and is gone; and is back for whatever is worth seeing
// (the Sandevistan, a crash, two wheels in the air, 150 km/h). V calls them
// to stay, and V again sends them off for good.
//
// Nothing about them moves smoothly. A drawing is held (capri-art.js has two
// of every pose, shown in turn), and one pose becomes another through three
// drawings of torn bars. They drift after the car a little late, hang on
// when it is fast, are thrown open by a crash, and blink. While the
// Sandevistan is on their eyes are only two points of light.
//
// One upright sheet facing the lens in the picture's own scene (picture.js),
// so every colour lands as it is painted, behind whatever of the city stands
// before it, and a patch of their light, torn at the edges, on the road.
import * as THREE from "three";
import { COLOURS, FOOT, HEADS, POSES, SPAN, VARIANTS, drawCapri } from "./capri-art.js";
import { COVERED } from "./picture.js";

const TWOS = 1 / 12;
const KMH = 1 / 3.6;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const FIRST = 6; // seconds of driving before they first come
export const STAYS = 30; // and how long they do
export const AGAIN = 45; // seconds gone before anything brings them back,
export const ANYWAY = 110; // and before nothing has to
export const TEARS = 3; // drawings of torn bars between two poses
export const FAST = 105 * KMH; // from here they hold on

/** When Capri is there and how. Plain sums, a step a frame. */
export function createMind({ reduced = false } = {}) {
  let driven = 0; // seconds at more than a walk
  let here = false;
  let been = 0; // seconds there, or gone
  let came = false; // at all, yet
  let wish = 0; // 1 asked to stay, -1 sent off
  let pose = "lounge";
  let held = 0; // seconds of this pose
  let torn = 0; // seconds of tearing left
  let shocked = 0;
  let blink = 3;
  let turn = 0;
  const change = (to) => {
    if (to === pose) return;
    pose = to;
    held = 0;
    torn = TEARS * TWOS;
  };
  const come = () => {
    here = came = true;
    been = 0;
    pose = "burst";
    held = 0;
    torn = (TEARS + 1) * TWOS;
    shocked = 0.7;
  };
  const go = () => {
    here = false;
    been = 0;
    torn = TEARS * TWOS;
  };
  return {
    get here() {
      return here;
    },
    get pose() {
      return pose;
    },
    /** 0 whole, 1 torn right across. (Reduced motion: never torn.) */
    get torn() {
      return reduced ? 0 : clamp(torn / (TEARS * TWOS), 0, 1);
    },
    /** Something of them to draw: there, or the last of them going. */
    get shown() {
      return here || (!reduced && torn > 0);
    },
    get shut() {
      return blink < 0.1;
    },
    /** V. */
    ask() {
      if (here) {
        wish = -1;
        go();
      } else {
        wish = 1;
        come();
      }
    },
    /** `speed` m/s; `hit` a crash this frame; `thrill` something worth
     *  coming for is going on; `off` where they are not to be; `alone` while
     *  whoever drives is to be by himself: they go, and do not come. */
    step(dt, { speed = 0, hit = false, thrill = false, off = false, alone = false }) {
      been += dt;
      held += dt;
      torn = Math.max(0, torn - dt);
      shocked = Math.max(0, shocked - dt);
      blink -= dt;
      if (blink <= 0) blink = 2.4 + ((been * 7.31) % 3.1);
      if (speed > 12 * KMH) driven += dt;
      if (alone) {
        if (here) go();
        return;
      }
      if (!here) {
        if (off || wish < 0) return;
        const due = came ? been > ANYWAY || (been > AGAIN && (thrill || hit)) : driven > FIRST;
        if (due && speed > 12 * KMH) come();
        return;
      }
      if (hit) {
        shocked = 0.9;
        change("burst");
      }
      if (shocked > 0) return;
      if (wish <= 0 && been > STAYS && !thrill) {
        go();
        return;
      }
      // Fast, hanging on; else lying about, one way and then the other.
      if (speed > FAST || (pose === "hold" && speed > FAST * 0.86)) change("hold");
      else if (pose === "hold" || pose === "burst") change(turn++ % 2 ? "prone" : "lounge");
      else if (held > 8.5) change(pose === "lounge" ? "prone" : "lounge");
    },
  };
}

const OUT = 1.86; // metres from the car's middle to their hip,
const HIGH = 1.12; // over the road,
const BACK = -0.35; // and ahead of the middle

export function createCapri(picture, { nav = null, reduced = false } = {}) {
  const mind = createMind({ reduced });
  const sheet = new THREE.CanvasTexture(drawCapri());
  sheet.colorSpace = THREE.SRGBColorSpace;
  sheet.premultiplyAlpha = true;
  sheet.anisotropy = 4;
  sheet.minFilter = THREE.LinearMipmapLinearFilter;
  const uniforms = {
    ...picture.shared,
    uSheet: { value: sheet },
    uPose: { value: new THREE.Vector2() }, // column, row
    uTorn: { value: 0 },
    uSeed: { value: 0 },
    uHead: { value: new THREE.Vector4() }, // where, how tilted, how big
    uEyes: { value: 0 }, // 0 open, 1 two points of light, 2 shut
    uFlip: { value: 1 },
  };
  const material = new THREE.ShaderMaterial({
    name: "capri",
    transparent: true,
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      varying float vZ;
      void main() {
        vAt = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vZ = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      ${COVERED}
      uniform sampler2D uSheet;
      uniform vec2 uPose;
      uniform float uTorn;
      uniform float uSeed;
      uniform vec4 uHead;
      uniform float uEyes;
      varying vec2 vAt;
      varying float vZ;
      float dice(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      const vec3 GREEN = ${vec(COLOURS.green)};
      const vec3 RED = ${vec(COLOURS.red)};
      const vec3 INK = ${vec(COLOURS.ink)};
      void main() {
        if (covered(vZ)) discard;
        // Torn into bars: each slid along by its own amount, some of them
        // only a bar of flat colour now, and a few not there at all.
        vec2 at = vAt;
        vec4 bar = vec4(0.0);
        if (uTorn > 0.0) {
          float row = floor(at.y * 34.0 + 2.0 * dice(vec2(floor(at.y * 9.0), uSeed)));
          float a = dice(vec2(row, uSeed));
          float b = dice(vec2(row + 41.0, uSeed));
          if (a < uTorn * 0.8) at.x += (b - 0.5) * 0.42 * uTorn;
          float c = dice(vec2(row + 97.0, uSeed));
          float from = 0.12 + 0.5 * b;
          if (c < uTorn * 0.34 && vAt.x > from && vAt.x < from + 0.1 + 0.34 * a) bar = vec4(c < uTorn * 0.17 ? GREEN : RED, 1.0);
          if (c > 1.0 - uTorn * 0.4) discard;
        }
        vec2 inside = step(vec2(0.002), at) * step(at, vec2(0.998));
        vec2 uv = (vec2(uPose.x, ${(VARIANTS - 1).toFixed(1)} - uPose.y) + clamp(at, 0.002, 0.998)) / vec2(${POSES.length.toFixed(1)}, ${VARIANTS.toFixed(1)});
        vec4 col = textureGrad(uSheet, uv, dFdx(vAt) / vec2(${POSES.length.toFixed(1)}, ${VARIANTS.toFixed(1)}), dFdy(vAt) / vec2(${POSES.length.toFixed(1)}, ${VARIANTS.toFixed(1)})) * inside.x * inside.y;
        vec2 m = at * ${SPAN.toFixed(3)} + vec2(${FOOT.map((v) => v.toFixed(3)).join(", ")});
        // The crimson has glitter in it, thrown again every drawing.
        if (col.a > 0.95 && col.r > 0.9 && col.g < 0.2) {
          vec2 grain = m * 74.0;
          float fine = 1.0 - smoothstep(0.5, 1.1, max(fwidth(grain.x), fwidth(grain.y)));
          float g = dice(floor(grain) + uSeed * 3.0) * (0.86 + 0.14 * dice(floor(grain / 9.0)));
          col.rgb = mix(col.rgb, vec3(1.0, 0.8, 0.88), step(0.93, g) * mix(0.35, 0.95, fine));
          col.rgb = mix(col.rgb, col.rgb * 0.72, step(0.84, g) * step(g, 0.93) * fine);
        }
        // Their eyes, when they are not eyes.
        if (uEyes > 0.5) {
          vec2 h = m - uHead.xy;
          float c = cos(uHead.z), s = sin(uHead.z);
          h = vec2(c * h.x + s * h.y, c * h.y - s * h.x) / uHead.w;
          float visor = max(abs(h.x - 0.012 - h.y * 0.1) - 0.198, abs(h.y - 0.012 + h.x * 0.03) - 0.092);
          if (visor < 0.0 && col.a > 0.9) {
            float px = fwidth(h.x);
            col.rgb = mix(INK, GREEN, smoothstep(-0.004, -0.004 - px, visor));
            vec2 e = vec2(abs(h.x - 0.006) - 0.1, h.y - 0.01);
            if (uEyes < 1.5) col.rgb = mix(${vec(COLOURS.blue)}, col.rgb, smoothstep(0.011, 0.011 + px, length(e)));
            else col.rgb = mix(INK, col.rgb, smoothstep(0.007, 0.007 + px, max(abs(e.y + 0.35 * e.x * e.x * 9.0) - 0.0, abs(e.x) - 0.055)));
          }
        }
        col = mix(col, bar, bar.a);
        if (col.a < 0.01) discard;
        gl_FragColor = col;
      }`,
  });
  const quad = new THREE.PlaneGeometry(SPAN, SPAN).translate(FOOT[0] + SPAN / 2, FOOT[1] + SPAN / 2, 0);
  const figure = new THREE.Mesh(quad, material);
  figure.name = "capri";
  // Their light on the road, flat, as every light on it is drawn.
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      name: "capri_light",
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { ...picture.shared, uSeed: uniforms.uSeed, uMuch: { value: 0 } },
      vertexShader: "varying vec2 vAt; varying float vZ; void main() { vAt = uv * 2.0 - 1.0; vec4 mv = modelViewMatrix * vec4(position, 1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }",
      fragmentShader: /* glsl */ `
        ${COVERED}
        uniform float uSeed;
        uniform float uMuch;
        varying vec2 vAt;
        varying float vZ;
        float dice(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          if (covered(vZ - 0.02)) discard;
          // Slats of it: how far each reaches is its own.
          float slat = floor((vAt.y + 1.0) * 7.0);
          float reach = 0.35 + 0.6 * dice(vec2(slat, floor(uSeed / 3.0))) * (1.0 - 0.6 * abs(vAt.y));
          float on = step(abs(vAt.x), reach) * step(fract((vAt.y + 1.0) * 7.0), 0.72);
          vec3 hue = dice(vec2(slat, 5.0)) > 0.62 ? ${vec(COLOURS.green)} : ${vec(COLOURS.red)};
          float a = on * uMuch;
          if (a < 0.01) discard;
          gl_FragColor = vec4(hue * a, a);
        }`,
    }),
  );
  pool.name = "capri_light";
  pool.renderOrder = -1;
  for (const mesh of [pool, figure]) {
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.matrixAutoUpdate = false;
    picture.over.add(mesh);
  }

  const at = new THREE.Vector3(); // their hip, as it is drawn
  const goal = new THREE.Vector3();
  const right = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const spin = new THREE.Quaternion();
  const from = { x: 0, y: 0, z: 0 };
  const to = { x: 0, y: 0, z: 0 };
  let clock = 0;
  let drawing = -1;
  let side = 1; // of the car: 1 its right
  let fresh = true;
  let tried = 0;
  const free = (car, s) => {
    if (!nav) return true;
    const [fx, fz] = [Math.sin(car.heading), Math.cos(car.heading)];
    Object.assign(from, { x: car.x, y: car.y + 1.2, z: car.z });
    Object.assign(to, { x: car.x - fz * s * (OUT + 0.9), y: car.y + 1.2, z: car.z + fx * s * (OUT + 0.9) });
    return nav.sight(from, to, 0.2) >= 1;
  };
  return {
    mind,
    sheet,
    get shown() {
      return figure.visible;
    },
    get here() {
      return mind.here;
    },
    ask() {
      mind.ask();
    },
    /** One frame: `dt` of the player's seconds, `pose` the lens, and what is
     *  going on (createMind's). `eyes` whether the Sandevistan is on. */
    frame(dt, car, pose, { eyes = false, off = false, light = 1, ...what }) {
      if (dt > 0) mind.step(dt, { ...what, off, speed: Math.hypot(car.v, car.slide) });
      const shown = mind.shown && !off;
      figure.visible = pool.visible = shown;
      if (!shown) {
        fresh = true;
        return;
      }
      clock += dt;
      // Which side: the one with room, looked at now and then, and changed
      // only while they are torn.
      tried -= dt;
      if (fresh || tried <= 0) {
        tried = 0.5;
        if (!free(car, side) && free(car, -side)) {
          side = -side;
          fresh = true;
        }
      }
      const [fx, fz] = [Math.sin(car.heading), Math.cos(car.heading)];
      goal.set(car.x - fz * side * OUT + fx * BACK, car.y + HIGH, car.z + fx * side * OUT + fz * BACK);
      if (fresh) at.copy(goal);
      fresh = false;
      const tick = Math.floor(clock / TWOS);
      // Moved only as a drawing is: late, by a third of the way.
      if (tick !== drawing || reduced) {
        drawing = tick;
        uniforms.uSeed.value = reduced ? 1 : tick % 97;
        uniforms.uPose.value.set(POSES.indexOf(mind.pose), reduced ? 0 : Math.floor(tick / 3) % VARIANTS);
        uniforms.uTorn.value = mind.here ? mind.torn : Math.max(0.35, 1 - mind.torn * 0.6);
      }
      at.lerp(goal, 1 - Math.exp(-dt * 16));
      if (at.distanceTo(goal) > 0.5) at.sub(goal).setLength(0.5).add(goal);
      const bob = reduced ? 0 : 0.045 * Math.sin(drawing * TWOS * 2.1);
      const head = HEADS[mind.pose];
      uniforms.uHead.value.set(head.at[0], head.at[1], head.tilt, head.size);
      uniforms.uEyes.value = eyes ? 1 : mind.shut ? 2 : 0;
      // Facing the lens; and whichever side of the picture the car is on is
      // the side the hand goes.
      right.set(car.x - at.x, 0, car.z - at.z);
      spin.setFromRotationMatrix(facing(pose, at));
      const across = right.dot(sideways) > 0 ? -1 : 1;
      scale.set(across, 1, 1);
      goal.copy(at).setY(at.y + bob);
      figure.matrix.compose(goal, spin, scale);
      figure.matrixWorld.copy(figure.matrix);
      const much = mind.here ? 0.34 * light * (0.8 + 0.2 * ((drawing * 7) % 3) / 2) : 0.12;
      pool.material.uniforms.uMuch.value = much;
      spin.setFromAxisAngle(UP, car.heading);
      goal.set(at.x + fx * 0.1, car.y + 0.02, at.z + fz * 0.1);
      scale.set(1.9, 1, 2.6);
      pool.matrix.compose(goal, spin, scale);
      pool.matrixWorld.copy(pool.matrix);
    },
    dispose() {
      for (const mesh of [figure, pool]) {
        picture.over.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      sheet.dispose();
    },
  };
}

const UP = new THREE.Vector3(0, 1, 0);
const sideways = new THREE.Vector3();
const _z = new THREE.Vector3();
const _y = new THREE.Vector3();
const _m = new THREE.Matrix4();
/** The turn of a sheet at `at` that faces the lens, upright; `sideways` is
 *  left as the way across the picture. */
function facing(pose, at) {
  _z.subVectors(pose.position, at).setY((pose.position.y - at.y) * 0.5).normalize();
  sideways.crossVectors(UP, _z).normalize();
  _y.crossVectors(_z, sideways);
  return _m.makeBasis(sideways, _y, _z);
}
const vec = (hex) => `vec3(${new THREE.Color(hex).toArray().map((v) => v.toFixed(5)).join(", ")})`;
