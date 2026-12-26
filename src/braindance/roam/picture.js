// src/braindance/roam/picture.js: what free roam draws over the city.
//
// One effect at the end of the city's chain (src/world/post.js takes it as
// an extra, beside the braindance's layers), and a small scene of its own.
//
//   impact    the whole picture in two flat tones for one drawing: what
//             stands on the road is a black shape, on white or on red, and
//             black shards stand out from where the S4 was hit.
//   speed     thin tapering lines, ink and pale, down the outer edge of the
//             frame toward the point the car is heading for, redrawn twelve
//             times a second, and the edge itself dragged along them. The
//             middle six tenths of the frame are never touched.
//
// The scene (`over`) holds what has to land in exactly its own colour: the
// sparks off a hit and the sound words. It is drawn after the city into a
// target of its own, tested against the city's depth by hand (`COVERED`),
// and laid over the finished picture past the tone map and the grade.
//
// Colours are given as they are on screen. (An effect that says it reads the
// depth is put before the bloom and the tone map, and both would be laid over
// these: so this one says nothing and reads the depth texture for itself,
// which leaves it where it was added, last.) At rest it costs a branch.
import * as THREE from "three";
import { BlendFunction, Effect } from "postprocessing";
import { drawnAhead } from "../../world/programs.js";

export const LINES = 44;
export const LINES_FROM = 60; // km/h
export const CLEAR = 0.6; // of the frame, both ways, the lines stay out of
export const LINES_ALL = 200;
const TWOS = 1 / 12;

/** How many lines there are at a speed, m/s. */
export const linesAt = (v) => Math.round(LINES * THREE.MathUtils.clamp((v * 3.6 - LINES_FROM) / (LINES_ALL - LINES_FROM), 0, 1));

/** For the over scene's own shaders: whether the city is in front of this
 *  fragment, `z` metres from the eye. */
export const COVERED = /* glsl */ `
  uniform highp sampler2D uDepth;
  uniform vec2 uSize;
  uniform mat4 uUnproject;
  bool covered(float z) {
    vec2 uv = gl_FragCoord.xy / uSize;
    vec4 view = uUnproject * vec4(vec3(uv, textureLod(uDepth, uv, 0.0).r) * 2.0 - 1.0, 1.0);
    return -view.z / view.w < z - 0.05;
  }
  // And whether what is there is the S4.
  uniform mat4 uToCar;
  bool onS4() {
    vec2 uv = gl_FragCoord.xy / uSize;
    vec4 view = uUnproject * vec4(vec3(uv, textureLod(uDepth, uv, 0.0).r) * 2.0 - 1.0, 1.0);
    vec3 at = (uToCar * vec4(view.xyz / view.w, 1.0)).xyz;
    return abs(at.x) < 1.06 && abs(at.z) < 2.46 && at.y > 0.07 && at.y < 1.6;
  }`;

const FRAG = /* glsl */ `
  uniform highp sampler2D uDepth;
  uniform float uDrag;
  uniform mat4 uUnproject;
  uniform mat4 uToCar;
  uniform mat4 uToRoad;
  uniform float uRed;
  uniform float uAny;
  uniform vec2 uAhead;
  uniform float uSpeed;
  uniform vec4 uLines[${LINES}];
  uniform float uImpact;
  uniform vec2 uHit;
  uniform float uSeed;
  uniform float uShards;
  uniform sampler2D uOver;
  uniform float uOverOn;
  // Whether a point of the view is on the S4: inside its box, off the ground.
  bool onCar(vec3 view) {
    vec3 at = (uToCar * vec4(view, 1.0)).xyz;
    return abs(at.x) < 1.06 && abs(at.z) < 2.46 && at.y > 0.07 && at.y < 1.6;
  }
  float rnd(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  float grey(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
  vec3 seen(vec3 c) { return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }
  vec3 light(vec3 c) { return pow(c, vec3(2.2)); }
  // About what the tone map and the grade make of the raw picture: only the
  // difference two of these make is ever shown, or their brightness.
  vec3 shown(vec3 c) {
    float x = min(c.r, min(c.g, c.b));
    c -= x < 0.08 ? x - 6.25 * x * x : 0.04;
    float peak = max(c.r, max(c.g, c.b));
    if (peak > 0.76) c *= (1.0 - 0.0576 / (peak - 0.52)) / peak;
    vec3 s = seen(c);
    s = mix(s, s * s * (3.0 - 2.0 * s), 0.35);
    return light(clamp(mix(vec3(grey(s)), s, 1.2), 0.0, 1.0));
  }
  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec3 col = inputColor.rgb;
    if (uAny > 0.0) {
      float depth = textureLod(uDepth, uv, 0.0).r;
      vec4 view = uUnproject * vec4(vec3(uv, depth) * 2.0 - 1.0, 1.0);
      bool car = onCar(view.xyz / view.w);

      // ---- speed: the outer edge of the frame ----
      vec2 off = abs(uv * 2.0 - 1.0);
      float outer = (max(off.x, off.y) - ${CLEAR.toFixed(2)}) / ${(1 - CLEAR).toFixed(2)};
      vec2 from = (uv - uAhead) * vec2(aspect, 1.0);
      float r = length(from);
      bool rush = uSpeed > 0.0 && outer > 0.0 && !car;
      if (rush) {
        vec2 drag = from / max(r, 1e-3) * vec2(1.0 / aspect, 1.0) * 0.015 * aspect * uSpeed * outer * outer;
        vec3 sum = vec3(0.0);
        for (int i = 1; i <= 5; i++) sum += min(textureLod(inputBuffer, uv - drag * float(i) * 0.2, 0.0).rgb, 4.0);
        col = max(col + (shown(sum * 0.2) - shown(textureLod(inputBuffer, uv, 0.0).rgb)) * uDrag, 0.0);

        float turn = (atan(from.y, from.x) / 6.2831853 + 0.5) * ${LINES.toFixed(1)};
        int n = int(min(turn, ${(LINES - 1).toFixed(1)}));
        vec4 line = uLines[n];
        if (line.w > 0.0) {
          float away = abs(turn - float(n) - line.x) * r * ${(Math.PI * 2 / LINES).toFixed(5)};
          float wide = line.y * clamp((outer - line.z) / (1.0 - line.z), 0.0, 1.0);
          float k = clamp(0.5 + (wide - away) * resolution.y, 0.0, 1.0) * step(line.z, outer);
          col = mix(col, line.w > 1.5 ? vec3(0.0033, 0.0040, 0.0176) : vec3(0.6172, 0.7913, 1.0), k * (line.w > 1.5 ? 0.85 : 0.6));
        }
      }

      // ---- the impact frame ----
      if (uImpact > 0.0) {
        vec2 out_ = (uv - uHit) * vec2(aspect, 1.0);
        float far = length(out_);
        float l = grey(seen(shown(textureLod(inputBuffer, uv, 0.0).rgb)));
        // The road and the sky are the paper. What stands on the road is
        // black but for what is lit in it; further off only its darkest is,
        // so the near shapes stand clear of the street behind them.
        vec3 at = (uToRoad * vec4(view.xyz / view.w, 1.0)).xyz;
        float z = -view.z / view.w;
        bool paper = depth >= 0.99999 || (at.y < 0.12 && at.y > -3.0);
        float dark = car ? 0.62 : mix(0.5, 0.09, smoothstep(18.0, 60.0, z));
        float pale = paper ? 1.0 : smoothstep(0.0, 0.012, l - dark);
        float turn = (atan(out_.y, out_.x) / 6.2831853 + 0.5) * uShards;
        float n = floor(turn);
        float a = rnd(n + uSeed);
        float b = rnd(n * 1.7 + uSeed + 4.0);
        float off_ = turn - n - 0.3 - 0.4 * a;
        // A wedge with its point at the hit, a notch down one side.
        float reach = far - (0.07 + 0.16 * b);
        float half_ = (0.09 + 0.15 * a) * (1.0 - 0.35 * step(0.25 + 0.4 * b, far) * step(0.0, off_)) * smoothstep(0.0, 0.5, reach);
        float shard = clamp(0.5 + (half_ - abs(off_)) * far * 6.2831853 / uShards * resolution.y, 0.0, 1.0) * step(0.0, reach);
        col = mix(vec3(0.0), uRed > 0.5 ? vec3(0.62, 0.0086, 0.0137) : vec3(0.93, 0.93, 0.9), pale * (1.0 - shard));
      }
    }
    // What is drawn over it all, in its own colours (premultiplied).
    if (uOverOn > 0.0) {
      vec4 over = textureLod(uOver, uv, 0.0);
      col = col * (1.0 - over.a) + over.rgb;
    }
    outputColor = vec4(col, inputColor.a);
  }
`;

class PictureEffect extends Effect {
  constructor() {
    const v2 = () => new THREE.Vector2(0.5, 0.5);
    super("RoamPicture", FRAG, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map([
        ["uDepth", new THREE.Uniform(null)],
        ["uDrag", new THREE.Uniform(1)],
        ["uUnproject", new THREE.Uniform(new THREE.Matrix4())],
        ["uToCar", new THREE.Uniform(new THREE.Matrix4())],
        ["uToRoad", new THREE.Uniform(new THREE.Matrix4())],
        ["uRed", new THREE.Uniform(0)],
        ["uAny", new THREE.Uniform(0)],
        ["uAhead", new THREE.Uniform(v2())],
        ["uSpeed", new THREE.Uniform(0)],
        ["uLines", new THREE.Uniform(Array.from({ length: LINES }, () => new THREE.Vector4()))],
        ["uImpact", new THREE.Uniform(0)],
        ["uHit", new THREE.Uniform(v2())],
        ["uSeed", new THREE.Uniform(0)],
        ["uShards", new THREE.Uniform(13)],
        ["uOver", new THREE.Uniform(null)],
        ["uOverOn", new THREE.Uniform(0)],
      ]),
    });
    this.before = null;
  }

  update(renderer) {
    this.before?.(renderer);
  }

  setDepthTexture(texture) {
    this.uniforms.get("uDepth").value = texture;
  }

  setSize(width, height) {
    this.size = [width, height];
  }
}

/** The effect, the scene drawn over the city, and what roam.js says to them
 *  each frame. */
export function createPicture() {
  const effect = new PictureEffect();
  const u = (name) => effect.uniforms.get(name);
  const over = new THREE.Scene();
  over.name = "roam_over";
  over.matrixWorldAutoUpdate = false;
  const target = new THREE.WebGLRenderTarget(1, 1, { samples: 4 });
  target.texture.name = "Roam.Over";
  u("uOver").value = target.texture;
  // The over scene's materials share these.
  const shared = {
    uDepth: u("uDepth"),
    uSize: { value: new THREE.Vector2(1, 1) },
    uUnproject: u("uUnproject"),
    uToCar: u("uToCar"),
  };
  const road = new THREE.Matrix4();
  const lines = u("uLines").value;
  const ahead = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const point = new THREE.Vector3();
  const clearing = new THREE.Color();
  const turn = new THREE.Euler(0, 0, 0, "YXZ");
  let camera = null;
  let toCar = null;
  let clock = 0;
  let last = 0;
  let count = 0;
  let live = false;
  let wantOver = false;

  // Where a point of the world is on the screen, or false if it is behind.
  const project = (at, uv) => {
    point.copy(at).applyMatrix4(camera.matrixWorldInverse);
    if (point.z > -0.5) return false;
    point.applyMatrix4(camera.projectionMatrix);
    uv.set(point.x * 0.5 + 0.5, point.y * 0.5 + 0.5);
    return true;
  };

  // A drawing of the lines: each in its own slice of the turn, a third of
  // them near black.
  const order = Array.from({ length: LINES }, (_, n) => n);
  const redraw = () => {
    for (let n = LINES - 1; n > 0; n--) {
      const k = Math.floor(Math.random() * (n + 1));
      [order[n], order[k]] = [order[k], order[n]];
    }
    order.forEach((n, k) => lines[n].set(0.25 + 0.5 * Math.random(), 0.0014 + 0.0034 * Math.random(), 0.55 * Math.random(), k >= count ? 0 : k % 3 === 2 ? 2 : 1));
  };

  const draw = (renderer) => {
    if (!effect.size || !shared.uDepth.value) return;
    const [w, h] = effect.size;
    if (target.width !== w || target.height !== h) target.setSize(w, h);
    shared.uSize.value.set(w, h);
    const alpha = renderer.getClearAlpha();
    renderer.getClearColor(clearing);
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(over, camera);
    renderer.setClearColor(clearing, alpha);
  };

  // As the chain runs: the city has placed its camera by now.
  effect.before = (renderer) => {
    if (!camera || !(live || wantOver)) return;
    camera.updateMatrixWorld();
    u("uUnproject").value.copy(camera.projectionMatrixInverse);
    u("uToCar").value.multiplyMatrices(toCar, camera.matrixWorld);
    u("uToRoad").value.multiplyMatrices(road, camera.matrixWorld);
    // (Looked back at, there is nothing to rush toward.)
    if (u("uSpeed").value > 0 && !project(ahead, u("uAhead").value)) u("uSpeed").value = 0;
    if (u("uImpact").value > 0 && !project(hit, u("uHit").value)) u("uHit").value.set(0.5, 0.4);
    u("uOverOn").value = wantOver && !(u("uImpact").value > 0) ? 1 : 0;
    if (u("uOverOn").value) draw(renderer);
  };

  return {
    effect,
    over,
    shared,
    /** The city's camera, and the matrix from the world to the S4. */
    setCamera(cam, car) {
      camera = cam;
      toCar = car ?? new THREE.Matrix4();
    },
    /**
     * One frame of free roam. `speed` m/s and `to` the point it is heading
     * for; `impact` whether the impact frame is up, `at` where the hit was
     * and `red` whether it is the red one; `car` whose road is the ground;
     * `drawn` whether the over scene has anything in it; `plain` whether the
     * city is drawn as it is seen, and not as a layer of the recording has it. `dt` 0 holds the
     * drawing.
     */
    frame(dt, { speed = 0, to = null, impact = false, red = false, at = null, car = null, drawn = false, plain = true }) {
      u("uDrag").value = plain ? 1 : 0;
      clock += dt;
      const tick = Math.floor(clock / TWOS);
      // (A shove out of a slide draws as many as a good deal more speed.)
      const felt = speed > 0 ? speed + 16 * (car?.boost ?? 0) : 0;
      const n = linesAt(felt);
      if (tick !== last || (n && !count)) {
        count = n;
        redraw();
        last = tick;
      }
      u("uSpeed").value = Math.min(1, Math.max(0, (felt * 3.6 - LINES_FROM) / (LINES_ALL - LINES_FROM)));
      if (to) ahead.copy(to);
      if (impact && !(u("uImpact").value > 0)) {
        hit.copy(at);
        u("uRed").value = red ? 1 : 0;
        road.makeRotationFromEuler(turn.set(car.slope, car.heading, car.camber)).setPosition(car.x, car.y, car.z).invert();
        u("uSeed").value = Math.floor(Math.random() * 97);
        u("uShards").value = 11 + Math.floor(Math.random() * 5);
      }
      u("uImpact").value = impact ? 1 : 0;
      live = Boolean(u("uSpeed").value || impact);
      u("uAny").value = live ? 1 : 0;
      wantOver = drawn;
      if (!drawn) u("uOverOn").value = 0;
    },
    /** Nothing: the recording's picture is the city's own. */
    clear() {
      live = wantOver = false;
      for (const name of ["uAny", "uSpeed", "uImpact", "uOverOn"]) u(name).value = 0;
    },
    /** Every program the over scene draws with, built now. */
    async warm(renderer) {
      if (!shared.uDepth.value) return;
      await drawnAhead(renderer, () => {
        const was = renderer.getRenderTarget();
        const hidden = over.children.filter((o) => !o.visible);
        for (const o of hidden) o.visible = true;
        draw(renderer);
        for (const o of hidden) o.visible = false;
        renderer.setRenderTarget(was);
      });
    },
    dispose() {
      target.dispose();
    },
  };
}
