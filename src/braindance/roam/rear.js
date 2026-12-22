// src/braindance/roam/rear.js: what the rear-view screen shows.
//
// The two bikers, seen back down the road from the S4's boot, flipped as a
// mirror has them, over a road and a skyline that are only painted: flat
// violets, a pale band of sky to stand out on, and streaks that run away
// with the car's own speed. The city
// is not drawn again. The bikers go into a small target of their own thirty
// times a second; every frame one quad lays them over the painting, cut to
// the screen's outline (rear-shape.js), on top of the finished picture. The
// frame, the bars and the words round it are the interface's (Rearview.jsx).
import * as THREE from "three";
import { paintedPair } from "../../world/bikers.js";
import { OUTLINE, REAR, dropAt } from "./rear-shape.js";

const { width: W, height: H } = REAR;
const EACH = 1 / 30;
const STEP = 1 / 14; // seconds a step of its slide takes
const EYE = 1.3;
const vec = (hex) => `vec3(${[1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4)).join(", ")})`;

// A colour of the painting by night, by day and at dusk.
const hour = (night, day, dusk) => `mix(mix(${vec(night)}, ${vec(day)}, uSun.x), ${vec(dusk)}, uSun.y)`;

const EDGES = OUTLINE.map(([x, y], i) => {
  const [u, v] = OUTLINE[(i + 1) % OUTLINE.length];
  const l = Math.hypot(u - x, v - y);
  const n = [(v - y) / l, -(u - x) / l];
  return `max(d, dot(p - vec2(${x.toFixed(1)}, ${y.toFixed(1)}), vec2(${n.map((c) => c.toFixed(5)).join(", ")})));`;
});

const FRAGMENT = /* glsl */ `
  uniform sampler2D uPair;
  uniform mat3 uEye;
  uniform vec2 uView;
  uniform float uGone;
  uniform float uHeading;
  uniform vec2 uSun;
  varying vec2 vAt;
  float rnd(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float grain(vec2 p) {
    vec2 i = floor(p);
    vec2 f = p - i;
    f *= f * (3.0 - 2.0 * f);
    return mix(mix(rnd(i), rnd(i + vec2(1, 0)), f.x), mix(rnd(i + vec2(0, 1)), rnd(i + vec2(1, 1)), f.x), f.y);
  }
  // A row of blocks along the horizon: how high it stands at an angle.
  float roofs(float a, float wide, float seed) {
    float n = floor(a / wide);
    return 0.35 + 0.65 * rnd(vec2(n, seed)) + 0.12 * step(0.5, fract(a / wide)) * step(0.5, rnd(vec2(n, seed + 3.0)));
  }
  void main() {
    vec2 p = vAt;
    float d = -1e4;
    ${EDGES.map((e) => `d = ${e}`).join("\n    ")}
    float inside = clamp(0.5 - d / max(fwidth(d), 1e-4), 0.0, 1.0);
    if (inside <= 0.0) discard;
    // The look through this point, the mirror's way round.
    vec2 q = vec2(1.0 - p.x / ${W.toFixed(1)}, 1.0 - p.y / ${H.toFixed(1)});
    vec3 ray = uEye * vec3((q * 2.0 - 1.0) * uView, -1.0);
    // Everything in the car's own frame: x to its right, z behind it.
    float far = length(ray.xz);
    float up = ray.y / far;
    vec3 col;
    if (up < -0.004) {
      vec2 at = ray.xz * (${EYE.toFixed(2)} / -ray.y);
      float along = at.y - uGone;
      float near = exp(-at.y * 0.03);
      float a = grain(vec2(at.x * 2.6, along * 0.16));
      float b = grain(vec2(at.x * 7.0 + 9.0, along * 0.3));
      float s = mix(0.5, 0.62 * a + 0.38 * b, 0.35 + 0.65 * near);
      col = ${hour("#292744", "#a9b596", "#a87a5c")};
      col = mix(col, ${hour("#1b1a32", "#8f9e86", "#8a6049")}, step(s, 0.41));
      col = mix(col, ${hour("#413c66", "#c0c9a8", "#c29069")}, step(0.63, s));
      col = mix(col, ${hour("#8e2a56", "#cfd6b6", "#d3a377")}, step(0.75, s));
      // The lane's marks, and the kerbs.
      float mark = step(abs(abs(at.x) - 3.7), 0.09) * step(fract(along / 9.0), 0.45);
      col = mix(col, ${hour("#e6e4f4", "#fbfbe8", "#f6e3bf")}, mark * step(at.y, 70.0));
      col = mix(col, ${hour("#17233f", "#d9cfa6", "#4a3038")}, step(10.5, abs(at.x)));
    } else {
      float a = atan(ray.x, ray.z) + uHeading;
      // (Its height is the glass's own: the same however far it looks.)
      float h = up / uView.y * 1.25;
      col = mix(${hour("#a79be0", "#c4f3ea", "#f0b27c")}, ${hour("#6a63b8", "#8fd8d2", "#cf8068")}, step(0.62 + 0.05 * sin(a * 9.0), h));
      float back = roofs(a + 0.3, 0.07, 1.0) * 0.78;
      float mid = roofs(a, 0.1, 5.0) * 0.46;
      float front = roofs(a - 0.2, 0.16, 9.0) * 0.2 + 0.75 * smoothstep(0.55, 1.05, abs(ray.x / far) / uView.x);
      if (h < back) col = ${hour("#6c62b4", "#9ccfc6", "#a86d58")};
      if (h < mid) {
        col = ${hour("#443d86", "#6fa79f", "#7a4f49")};
        vec2 w = vec2(a * 110.0, h * 26.0);
        col = mix(col, ${hour("#8f86d8", "#4d7f80", "#e89a50")}, step(0.74, rnd(floor(w))) * step(abs(fract(w.x) - 0.5), 0.3) * step(abs(fract(w.y) - 0.5), 0.26));
      }
      if (h < front) {
        col = ${hour("#221f4c", "#3a6468", "#3d2a30")};
        vec2 w = vec2(a * 70.0, h * 17.0);
        float n = rnd(floor(w) + 7.0);
        col = mix(col, n > 0.93 ? ${hour("#ff5fa8", "#c8705a", "#ff8a3c")} : ${hour("#2ee6c8", "#b9d8b0", "#ffc46a")}, step(0.87, n) * step(abs(fract(w.x) - 0.5), 0.32) * step(abs(fract(w.y) - 0.5), 0.2));
      }
    }
    vec4 pair = texture2D(uPair, q);
    col = col * (1.0 - pair.a) + pair.rgb;
    // (The glass is darker for a few pixels in from its edge.)
    col *= d > -7.0 ? 0.62 : 1.0;
    gl_FragColor = vec4(col, inside);
  }
`;

export function createRear(pair, { reduced = false } = {}) {
  const target = new THREE.WebGLRenderTarget(W * 2, H * 2, { samples: 4 });
  target.texture.name = "Roam.Rear";
  const own = {
    uParts: pair.uniforms.uParts,
    uTwos: pair.uniforms.uTwos,
    uWind: pair.uniforms.uWind,
    uScreen: { value: new THREE.Vector2(W * 2, H * 2) },
    uLine: { value: new THREE.Vector2(2.4, 1.5) },
    uInkPx: { value: 1.3 },
  };
  const two = new THREE.Scene();
  two.matrixWorldAutoUpdate = false;
  two.add(...paintedPair(pair.geometry, own, true));
  const eye = new THREE.PerspectiveCamera(24, W / H, 0.4, 260);
  eye.matrixAutoUpdate = false;

  const u = {
    uPair: { value: target.texture },
    uEye: { value: new THREE.Matrix3() },
    uView: { value: new THREE.Vector2(1, 1) },
    uGone: { value: 0 },
    uHeading: { value: 0 },
    uSun: pair.uniforms.uSun,
    uRect: { value: new THREE.Vector4() },
  };
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    name: "rear_glass",
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: u,
    vertexShader: /* glsl */ `
      uniform vec4 uRect;
      varying vec2 vAt;
      void main() {
        vAt = vec2(uv.x, 1.0 - uv.y) * vec2(${W.toFixed(1)}, ${H.toFixed(1)});
        gl_Position = vec4(uRect.xy + uv * uRect.zw, 0.0, 1.0);
      }`,
    fragmentShader: FRAGMENT,
  }));
  glass.frustumCulled = false;
  const over = new THREE.Scene();
  over.add(glass);

  const place = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const turn = new THREE.Euler(0, 0, 0, "YXZ");
  const from = new THREE.Vector3();
  const point = new THREE.Vector3();
  const clearing = new THREE.Color();
  // For the interface: how far out it is (0 to 1, in its steps), the nearest
  // of them in metres on the S4's left, on its right and of all, and where
  // each is across the glass (0 to 1, or -1).
  const read = { out: 0, near: 99, sides: [99, 99], across: [-1, -1] };
  let slide = 0;
  let due = 0;
  let fresh = false;
  let gone = 0;
  let pan = 0;
  let zoom = 24;
  let roll = 0;

  const drawPair = (renderer) => {
    const was = renderer.getRenderTarget();
    const alpha = renderer.getClearAlpha();
    renderer.getClearColor(clearing);
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(two, eye);
    renderer.setClearColor(clearing, alpha);
    renderer.setRenderTarget(was);
  };

  return {
    read,
    clear() {
      slide = read.out = 0;
      fresh = false;
      pan = 0;
    },
    /** One frame: `out` whether it should hang there. */
    frame(dt, { car, riders, nav, out }) {
      const to = out ? 1 : 0;
      slide = reduced ? to : THREE.MathUtils.clamp(slide + (to * 2 - 1) * (dt / (STEP * REAR.steps)), 0, 1);
      read.out = Math.ceil(slide * REAR.steps - 1e-6) / REAR.steps;
      if (!read.out) return;
      gone += car.v * dt;
      due -= dt;
      if (due > 0) return;
      due = Math.max(due + EACH, 0);
      fresh = true;
      const fx = Math.sin(car.heading);
      const fz = Math.cos(car.heading);
      from.set(car.x - fx * 1.7, car.y + EYE, car.z - fz * 1.7);
      // It turns a little after them, and closes in while they are far.
      let near = Infinity;
      let toward = 0;
      let n = 0;
      read.sides[0] = read.sides[1] = 99;
      riders.forEach((r, i) => {
        read.across[i] = -1;
        if (r.mode === "gone") return;
        const dx = r.x - from.x;
        const dz = r.z - from.z;
        const back = -(dx * fx + dz * fz);
        const far = Math.hypot(dx, dz);
        if (r.mode !== "down") {
          // (As far as the gap between them: none when he is level.)
          const gap = back > 0 ? Math.max(0, far - 1.8) : 0;
          const side = dx * -fz + dz * fx < 0 ? 0 : 1;
          near = Math.min(near, gap);
          read.sides[side] = Math.min(read.sides[side], gap);
        }
        // (Round a corner, or level with it: not in this glass.)
        const hidden = back < 1.5 || (nav.sight && nav.sight(from, { x: r.x, y: r.y + 1.3, z: r.z }, 0.1) < 0.97);
        if (hidden) return;
        toward += Math.atan2(dx * -fz + dz * fx, back);
        n++;
        read.across[i] = 0;
      });
      read.near = Number.isFinite(near) ? near : 99;
      const k = 1 - Math.exp(-EACH * 3.5);
      pan += (THREE.MathUtils.clamp(n ? toward / n : 0, -0.5, 0.5) * 0.85 - pan) * k;
      zoom += (THREE.MathUtils.clamp((2 * Math.atan(2.2 / Math.max(6, read.near + 1.8))) / (Math.PI / 180), 9, 36) - zoom) * k;
      roll += ((reduced ? 0 : THREE.MathUtils.clamp(-(car.slide ?? 0) * 0.012, -0.12, 0.12)) - roll) * k;
      eye.fov = zoom;
      eye.updateProjectionMatrix();
      // Looking back: a half turn from the way it points, and the pan.
      local.makeRotationFromEuler(turn.set(-0.035, -pan, roll));
      place.makeRotationY(car.heading).setPosition(from);
      eye.matrix.multiplyMatrices(place, local);
      eye.matrixWorld.copy(eye.matrix);
      eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
      // The painting is in the car's frame: x to its right, z behind it. (A
      // camera looks down its own -z, so its x is already the car's right.)
      u.uEye.value.setFromMatrix4(local);
      const half = Math.tan((zoom * Math.PI) / 360);
      u.uView.value.set((half * W) / H, half);
      u.uGone.value = gone % 900;
      u.uHeading.value = -car.heading;
      riders.forEach((r, i) => {
        if (read.across[i] < 0) return;
        point.set(r.x, r.y + 0.8, r.z).applyMatrix4(eye.matrixWorldInverse).applyMatrix4(eye.projectionMatrix);
        read.across[i] = Math.abs(point.x) < 1 ? 0.5 - point.x * 0.5 : -1;
      });
    },
    /** Over the finished picture; nothing if it is put away or `hidden`. */
    draw(renderer, hidden = false) {
      if (!read.out || hidden) return;
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      if (fresh) {
        fresh = false;
        drawPair(renderer);
      }
      const [w, h] = [window.innerWidth, window.innerHeight];
      u.uRect.value.set(-W / w, 1 - ((dropAt(read.out) + H) / h) * 2, (W / w) * 2, (H / h) * 2);
      const was = renderer.getRenderTarget();
      renderer.setRenderTarget(null);
      renderer.render(over, eye);
      renderer.setRenderTarget(was);
      renderer.autoClear = auto;
    },
    /** Every program the pair and this draw with, built now. (The city is
     *  drawn into a target, with its own lights counted.) */
    async warm(renderer, group, { scene, camera }) {
      const was = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      const built = [renderer.compileAsync(group, camera, scene), renderer.compileAsync(two, eye)];
      drawPair(renderer);
      renderer.setRenderTarget(null);
      built.push(renderer.compileAsync(over, eye));
      renderer.setRenderTarget(was);
      await Promise.all(built);
    },
    dispose() {
      target.dispose();
      glass.geometry.dispose();
      glass.material.dispose();
      for (const mesh of two.children) mesh.material.dispose();
    },
  };
}
