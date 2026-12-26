// src/braindance/layers.js: the braindance editor's layers, as one effect.
//
// A braindance is edited in layers: what was seen, what was heard, what
// was hot. Here they are one postprocessing effect at the end of the
// city's chain (src/world/post.js takes it as an extra), which rebuilds
// every pixel's position in the world from the depth buffer and then:
//
//   visual    the city as it is, with the clues of this layer lit where
//             they stand: a box in the world tints what is inside it, with
//             a bright rim where its surface meets the box's edge and
//             scanlines climbing it.
//   audio     the picture painted again in five flat teals, its ink kept,
//             and rings cut out of flat paint running out across every
//             surface from each sound source, twelve drawings a second.
//   thermal   seven flat tones from cold to white hot, with a hard edge
//             between each and the next: lit surfaces a little warmer, lamps
//             hot, and the heat sources (the engine, the exhaust, the
//             brakes, the driver, the vents) where they stand.
//
// Colours land on the screen as they are written: the effect does not say it
// reads the depth, which would put it before the bloom and the tone map (see
// roam/picture.js), and every sign's halo would keep its own colour over it.
//
// Two waves move through the world: the reconstruction, which builds the
// city outward from a point when the braindance starts (beyond it, only a
// faint survey grid on the surfaces), and the switch, which carries a new
// layer out from the camera when the layer changes. Rewinding tints the
// frame and drags tracking lines through it; pausing greys it a little,
// as an editor holding a frame does.
import * as THREE from "three";
import { BlendFunction, Effect } from "postprocessing";

export const MAX_SOURCES = 16;
export const MAX_CLUES = 8;

export const LAYER_COLORS = {
  visual: new THREE.Color("#fcee0a"),
  audio: new THREE.Color("#2ee6c8"),
  thermal: new THREE.Color("#ff3a2a"),
};
export const LAYERS = ["visual", "audio", "thermal"];

// A colour as it is on screen, in the linear light the chain works in.
const paint = (hex) => `vec3(${new THREE.Color(hex).toArray().map((v) => v.toFixed(4)).join(", ")})`;
// Shadow to light, and the rings near to far.
const TEALS = ["#031413", "#08302f", "#0f534d", "#2a9483", "#a4ffe4"].map(paint);
const RINGS = ["#e2fff6", "#2ee6c8", "#168676", "#0e5a51"].map(paint);
// Cold to white hot.
const HEATS = ["#06041a", "#190c4a", "#4c1080", "#b3126e", "#ff4a1c", "#ffb81f", "#fff4d0"].map(paint);

// The clues, and a pixel's place in the world: all there is of this on most
// frames.
const CLUES = /* glsl */ `
  uniform highp sampler2D uDepth;
  uniform mat4 uProjInv;
  uniform mat4 uCamWorld;
  uniform vec3 uClueMin[${MAX_CLUES}];
  uniform vec3 uClueMax[${MAX_CLUES}];
  uniform vec2 uClueK[${MAX_CLUES}];    // strength, hover
  uniform vec3 uClueColor[${MAX_CLUES}];
  uniform float uClock;

  // (No mip levels here: and a plain texture2D inside a branch is read
  // whether the branch is taken or not, by a card that wants its slope.)
  float bdDepth(vec2 at) { return textureLod(uDepth, at, 0.0).r; }
  vec3 bdWorld(vec2 at, float depth) {
    vec4 view = uProjInv * vec4(at * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
    view /= view.w;
    return (uCamWorld * vec4(view.xyz, 1.0)).xyz;
  }

  float boxDist(vec3 p, vec3 lo, vec3 hi) {
    vec3 c = (lo + hi) * 0.5;
    vec3 h = (hi - lo) * 0.5;
    vec3 q = abs(p - c) - h;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
  }

  // Drawn over the city, not washed over it: the object's own outline in
  // one flat colour, found where the depth jumps between this pixel and a
  // neighbour (a scanner's silhouette), and one thin line climbing it
  // twelve drawings a second. Under the pointer it is hatched, closer the
  // further the scan has got.
  vec3 clued(vec3 col, vec2 uv, float depth, vec3 world) {
    float best = 0.0;
    float hov = 0.0;
    vec3 cc = vec3(0.0);
    float low = 0.0;
    for (int i = 0; i < ${MAX_CLUES}; i++) {
      float k = uClueK[i].x;
      if (k <= 0.0 || any(lessThan(world, uClueMin[i])) || any(greaterThan(world, uClueMax[i]))) continue;
      float sd = boxDist(world, uClueMin[i], uClueMax[i]);
      float inside = (1.0 - smoothstep(-0.06, 0.0, sd)) * k;
      if (inside > best) {
        best = inside;
        hov = uClueK[i].y;
        cc = uClueColor[i];
        low = uClueMin[i].y;
      }
    }
    if (best <= 0.0) return col;
    float z0 = -getViewZ(depth);
    float edge = 0.0;
    for (int i = 1; i <= 2; i++) {
      vec2 o = texelSize * float(i) * 1.2 * max(1.0, resolution.y / 900.0);
      float far = max(max(-getViewZ(bdDepth(uv + vec2(o.x, 0.0))), -getViewZ(bdDepth(uv - vec2(o.x, 0.0)))), max(-getViewZ(bdDepth(uv + vec2(0.0, o.y))), -getViewZ(bdDepth(uv - vec2(0.0, o.y)))));
      edge += 0.5 * smoothstep(0.07, 0.12, (far - z0) / max(z0, 0.5));
    }
    // (What hangs lowest is lost in its own shadow: a car's fins there
    // came out as drips.)
    edge *= step(0.3, world.y - low);
    float climb = step(0.965, fract(world.y * 0.8 - floor(uClock * 12.0) / 24.0));
    float h = min(hov, 1.0);
    float charge = clamp(hov - 1.0, 0.0, 1.0);
    vec2 px = uv * resolution * 900.0 / resolution.y;
    float hatch = h * step(1.0 - (0.2 + 0.6 * charge), fract((px.x + px.y) / 13.0));
    return mix(col, cc, best * max(edge, max(0.55 * climb, 0.7 * hatch)));
  }
`;

const FRAG = /* glsl */ `
  ${CLUES}
  uniform vec3 uCamPos;
  uniform vec3 uMode;
  uniform vec3 uPrevMode;
  uniform vec4 uSwitch;      // xyz origin, w radius (< 0: done)
  uniform vec4 uWave;        // xyz origin, w radius (reconstruction)
  uniform float uWaveOn;
  uniform vec3 uWaveColor;
  uniform vec4 uHeat[${MAX_SOURCES}];   // xyz, radius
  uniform float uHeatK[${MAX_SOURCES}];
  uniform vec4 uSound[${MAX_SOURCES}];  // xyz, radius
  uniform float uSoundK[${MAX_SOURCES}];
  uniform float uRewind;
  uniform float uPaused;
  uniform float uDay;        // 0 at night, 1 by day
  uniform vec4 uCar;         // where the S4 stands, w which way it faces
  uniform float uDrawn;      // the clock on twos
  uniform float uFilter;     // photo mode: 0 off, 1 noir, 2 neon, 3 film
  uniform float uOverdrive;
  uniform float uBassK;

  float bdh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  // A hard edge at e, soft for as long as w.
  float cut(float e, float x, float w) { return clamp((x - e) / w + 0.5, 0.0, 1.0); }

  // (w: how much softer the edges are than on what is near.)
  vec3 teals(float v, float w) {
    vec3 c = mix(${TEALS[0]}, ${TEALS[1]}, cut(0.10, v, 0.02 * w));
    c = mix(c, ${TEALS[2]}, cut(0.21, v, 0.02 * w));
    c = mix(c, ${TEALS[3]}, cut(0.42, v, 0.03 * w));
    return mix(c, ${TEALS[4]}, cut(0.74, v, 0.04 * w));
  }
  vec3 heats(float h, float w) {
    vec3 c = mix(${HEATS[0]}, ${HEATS[1]}, cut(0.115, h, w));
    c = mix(c, ${HEATS[2]}, cut(0.24, h, w));
    c = mix(c, ${HEATS[3]}, cut(0.42, h, w));
    c = mix(c, ${HEATS[4]}, cut(0.58, h, w));
    c = mix(c, ${HEATS[5]}, cut(0.76, h, w));
    return mix(c, ${HEATS[6]}, cut(1.0, h, w));
  }

  // Grey that the picture is read through, kept in the linear light the
  // chain works in.
  float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec3 col = inputColor.rgb;
    float depth = bdDepth(uv);
    bool sky = depth >= 0.99999;
    vec3 world = bdWorld(uv, depth);
    // How far one pixel reaches there.
    float foot = clamp(length(fwidth(world)), 0.002, 4.0);
    vec3 teal = ${RINGS[1]};
    vec3 thermal = vec3(0.0);
    vec3 audio = vec3(0.0);
    // (The two layers that are painted, while either is on.)
    if (uMode.y + uMode.z + uPrevMode.y + uPrevMode.z > 0.0) {
      float camDist = sky ? 4000.0 : length(world - uCamPos);
      // How bright it is to the eye.
      float seen = pow(clamp(luma(col), 0.0, 1.0), 1.0 / 2.2);
      // Far off a street is a few quiet tones and not a field of chips: its
      // lights and darks draw together, and their edges soften. By day the
      // whole picture comes down, or it would all be the lightest.
      float away = sky ? 0.0 : smoothstep(45.0, 260.0, camDist);
      float value = pow(seen, 1.0 + 0.9 * uDay);
      value = mix(value, mix(0.17, 0.46, uDay), 0.62 * away * (1.0 - smoothstep(0.7, 0.9, value)));
      float ease = 1.0 + 7.0 * away;

      // Under the S4's bumpers its fins are lost in its shadow, here too, and
      // the road under it takes none of its heat.
      vec3 car = world - uCar.xyz;
      vec2 along = vec2(sin(uCar.w), cos(uCar.w));
      float fins = sky ? 0.0 : step(1.85, abs(dot(car.xz, along))) * step(abs(dot(car.xz, along)), 2.6) * step(abs(dot(car.xz, vec2(along.y, -along.x))), 1.12) * step(car.y, 0.33) * step(0.03, car.y);
      float under = sky ? 0.0 : step(abs(car.y), 0.06) * step(abs(dot(car.xz, along)), 3.1) * step(abs(dot(car.xz, vec2(along.y, -along.x))), 1.6);

      // ---- thermal ----
      if (uMode.z + uPrevMode.z > 0.0) {
        float heat = 0.05 + 0.4 * value + 0.36 * smoothstep(0.86, 0.98, value);
        heat *= sky ? 0.3 : mix(1.0, 0.8, smoothstep(60.0, 700.0, camDist));
        // People are warm: the city's frame says who and where (WARM,
        // src/world/crowd-cel.js).
        float warm = clamp(2.0 - 2.0 * textureLod(inputBuffer, uv, 0.0).a, 0.0, 1.0);
        if (!sky && warm > 0.15) heat = 0.12 + 0.75 * warm;
        if (!sky) {
          // The edges of a hot place lick about, six drawings a second.
          float t = floor(uDrawn * 6.0) * 2.4;
          float lick = sin(world.x * 5.3 + world.y * 3.1 + t) + sin(world.y * 4.9 - world.z * 4.3 + t * 1.7) + sin(world.z * 6.1 + world.x * 2.7 - t * 0.6);
          for (int i = 0; i < ${MAX_SOURCES}; i++) {
            if (uHeatK[i] <= 0.0) continue;
            vec3 d = world - uHeat[i].xyz;
            float r = uHeat[i].w;
            heat += (1.0 - under) * uHeatK[i] * exp(-dot(d, d) * (1.0 + 0.07 * lick) / (r * r));
          }
        }
        heat *= 1.0 - fins;
        thermal = heats(heat, clamp(fwidth(heat), 0.002, 0.03) * ease);
      }

      // ---- audio ----
      if (uMode.y + uPrevMode.y > 0.0) {
        audio = teals(value, ease);
        if (!sky) {
          // The nearest source's ring wins where two cross, so no paint is
          // laid over paint. A ring is a broad band and a thin one behind it,
          // close together where they start and wider apart as they run.
          float most = 0.0;
          float gone = 1.0;
          for (int i = 0; i < ${MAX_SOURCES}; i++) {
            if (uSoundK[i] <= 0.0) continue;
            float reach = uSound[i].w * (0.7 + 0.8 * uSoundK[i]);
            float r = length(world - uSound[i].xyz);
            float soft = clamp(fwidth(r), 0.002, 4.0);
            float far = min(r / reach, 1.0);
            float root = sqrt(far + 0.002);
            float gap = root * reach / 3.5;
            float at = (fract(root * 7.0 - uDrawn * 1.1) - 0.5) * gap;
            float wide = gap * 0.12 * (1.0 - far);
            float ring = max(1.0 - cut(wide, abs(at), soft), 1.0 - cut(0.22 * wide, abs(at + 2.3 * wide), soft));
            ring *= (1.0 - smoothstep(0.25, 0.6, soft / gap)) * step(far, 0.999);
            if (ring > most) { most = ring; gone = far; }
          }
          // What it crosses keeps its form: a tone down in the dark of it, a
          // tone up in its light, and on what is all but white, dark.
          float tone = (gone < 0.1 ? 0.0 : gone < 0.5 ? 1.0 : 2.0) + (value < 0.1 ? 1.0 : value > 0.42 && value < 0.7 ? -1.0 : 0.0);
          if (value > 0.7) tone = max(tone, 1.0) + 1.0;
          vec3 run = tone < 0.5 ? ${RINGS[0]} : tone < 1.5 ? ${RINGS[1]} : tone < 2.5 ? ${RINGS[2]} : ${RINGS[3]};
          audio = mix(audio, run, most * (1.0 - fins));
        }
      }
    }

    // ---- which layer, where: the switch wave carries the new one out ----
    vec3 mode = uMode;
    float front = 0.0;
    if (uSwitch.w >= 0.0) {
      float r = sky ? 3000.0 : length(world - uSwitch.xyz);
      float edge = uSwitch.w - r;
      mode = edge > 0.0 ? uMode : uPrevMode;
      // (One flat band, and a thin one ahead of it.)
      float band = 0.8 + 0.012 * uSwitch.w;
      front = sky ? 0.0 : max(1.0 - cut(band, abs(edge - band), foot), 1.0 - cut(0.18 * band, abs(edge + band), foot)) * step(uSwitch.w, 900.0);
    }
    vec3 outCol = col * mode.x + audio * mode.y + thermal * mode.z;
    vec3 layerTint = vec3(0.99, 0.93, 0.04) * mode.x + teal * mode.y + vec3(1.0, 0.23, 0.16) * mode.z;
    outCol = mix(outCol, layerTint, front);

    if (!sky) outCol = clued(outCol, uv, depth, world);

    // ---- the reconstruction ----
    if (uWaveOn > 0.0) {
      float r = sky ? 2800.0 : length(world - uWave.xyz);
      float edge = uWave.w - r;
      float built = smoothstep(-0.4, 0.8 + uWave.w * 0.01, edge);
      // Beyond the front: the survey grid on every surface, fading out.
      vec3 g = abs(fract(world * 0.5) - 0.5);
      float line = sky ? 0.0 : 1.0 - smoothstep(0.0, 0.035, min(g.x, min(g.y, g.z)));
      float fade = exp(-max(0.0, -edge) / 90.0);
      vec3 survey = uWaveColor * line * 0.22 * fade;
      float bw = 0.6 + uWave.w * 0.012;
      vec3 band = uWaveColor * smoothstep(bw, 0.0, abs(edge)) * 0.9;
      outCol = mix(survey, outCol, mix(1.0, built, uWaveOn)) + band * uWaveOn * (sky ? 0.0 : 1.0);
    }

    // ---- the editor's state ----
    if (uPaused > 0.0) {
      float l = luma(outCol);
      outCol = mix(outCol, vec3(l) * vec3(0.92, 0.96, 1.05), 0.28 * uPaused * mode.x);
    }
    if (uRewind > 0.0) {
      float band = step(0.94, fract(uv.y * 3.0 + uClock * 1.7));
      float roll = step(0.995, bdh(vec2(floor(uv.y * 120.0), floor(uClock * 24.0))));
      outCol = mix(outCol, outCol * vec3(0.75, 0.55, 1.25), 0.35 * uRewind);
      outCol += vec3(0.6, 0.2, 0.9) * (band * 0.10 + roll * 0.5) * uRewind;
    }
    // ---- photo mode's filters ----
    if (uFilter > 0.5 && uFilter < 1.5) {
      float l = luma(outCol);
      l = smoothstep(0.0, 0.9, l);
      outCol = vec3(pow(l, 1.15)) * vec3(1.0, 0.98, 0.95);
    } else if (uFilter > 1.5 && uFilter < 2.5) {
      float l = luma(outCol);
      vec3 lo = vec3(0.10, 0.02, 0.22);
      vec3 hi = vec3(0.15, 0.95, 0.90);
      outCol = mix(outCol, mix(lo, hi, smoothstep(0.0, 0.7, l)) * (0.6 + l), 0.65) + vec3(0.9, 0.1, 0.6) * smoothstep(0.35, 0.95, l) * 0.4;
    } else if (uFilter > 2.5) {
      float g = bdh(uv * 1300.0 + uClock) - 0.5;
      outCol = outCol * vec3(1.08, 0.98, 0.86) + g * 0.02 * sqrt(max(luma(outCol), 0.0));
      vec2 q = uv - 0.5;
      outCol *= 1.0 - dot(q, q) * 1.1;
    }
    // ---- overdrive: the Konami code ----
    if (uOverdrive > 0.0) {
      float a = uClock * 1.7 + uv.x * 2.0 + uBassK * 2.5;
      vec3 k = vec3(0.57735);
      float c = cos(a);
      float sn = sin(a);
      vec3 rot = outCol * c + cross(k, outCol) * sn + k * dot(k, outCol) * (1.0 - c);
      outCol = mix(outCol, rot * (1.0 + uBassK * 0.6), uOverdrive * 0.75);
    }
    outputColor = vec4(outCol, inputColor.a);
  }
`;

// The city as it is seen, with nothing on it but the clues on the screen
// (uPlain: there are none), for the frames that are only that.
const LIGHT = /* glsl */ `
  ${CLUES}
  uniform bool uPlain;
  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    outputColor = inputColor;
    if (uPlain) return;
    float depth = bdDepth(uv);
    if (depth < 0.99999) outputColor.rgb = clued(inputColor.rgb, uv, depth, bdWorld(uv, depth));
  }
`;

export class LayerEffect extends Effect {
  constructor() {
    const v3 = () => new THREE.Vector3();
    super("BraindanceLayers", FRAG, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map([
        ["uDepth", new THREE.Uniform(null)],
        ["uProjInv", new THREE.Uniform(new THREE.Matrix4())],
        ["uCamWorld", new THREE.Uniform(new THREE.Matrix4())],
        ["uCamPos", new THREE.Uniform(v3())],
        ["uMode", new THREE.Uniform(new THREE.Vector3(1, 0, 0))],
        ["uPrevMode", new THREE.Uniform(new THREE.Vector3(1, 0, 0))],
        ["uSwitch", new THREE.Uniform(new THREE.Vector4(0, 0, 0, -1))],
        ["uWave", new THREE.Uniform(new THREE.Vector4(0, 0, 0, 0))],
        ["uWaveOn", new THREE.Uniform(0)],
        ["uWaveColor", new THREE.Uniform(new THREE.Color("#fcee0a"))],
        ["uHeat", new THREE.Uniform(Array.from({ length: MAX_SOURCES }, () => new THREE.Vector4()))],
        ["uHeatK", new THREE.Uniform(new Float32Array(MAX_SOURCES))],
        ["uSound", new THREE.Uniform(Array.from({ length: MAX_SOURCES }, () => new THREE.Vector4()))],
        ["uSoundK", new THREE.Uniform(new Float32Array(MAX_SOURCES))],
        ["uClueMin", new THREE.Uniform(Array.from({ length: MAX_CLUES }, v3))],
        ["uClueMax", new THREE.Uniform(Array.from({ length: MAX_CLUES }, v3))],
        ["uClueK", new THREE.Uniform(Array.from({ length: MAX_CLUES }, () => new THREE.Vector2()))],
        ["uClueColor", new THREE.Uniform(Array.from({ length: MAX_CLUES }, () => new THREE.Color()))],
        ["uRewind", new THREE.Uniform(0)],
        ["uPaused", new THREE.Uniform(0)],
        ["uClock", new THREE.Uniform(0)],
        ["uDay", new THREE.Uniform(0)],
        ["uCar", new THREE.Uniform(new THREE.Vector4(0, -1e4, 0, 0))],
        ["uDrawn", new THREE.Uniform(0)],
        ["uFilter", new THREE.Uniform(0)],
        ["uOverdrive", new THREE.Uniform(0)],
        ["uBassK", new THREE.Uniform(0)],
      ]),
    });
    this.camera = null;
    this.sees = new THREE.Frustum();
    this.toScreen = new THREE.Matrix4();
    this.box = new THREE.Box3();
    this.plain = new THREE.Uniform(false);
    // What stands in for this one while it is `idle` (createPost, post.js).
    this.light = new Effect("BraindanceClues", LIGHT, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map([...["uDepth", "uProjInv", "uCamWorld", "uClueMin", "uClueMax", "uClueK", "uClueColor", "uClock"].map((name) => [name, this.uniforms.get(name)]), ["uPlain", this.plain]]),
    });
    this.light.update = () => this.update();
  }

  /** Whether there is nothing on the city but its clues. (What eases off
   *  never quite reaches nothing.) */
  get idle() {
    const is = (name) => this.uniforms.get(name).value;
    return is("uMode").x === 1 && is("uSwitch").w < 0 && is("uWaveOn") <= 0 && is("uFilter") === 0 && Math.max(is("uPaused"), is("uRewind"), is("uOverdrive")) < 1e-4;
  }

  setDepthTexture(texture) {
    this.uniforms.get("uDepth").value = texture;
  }

  /** The camera's matrices as this frame has them: the city places its
   *  camera inside its own render call, just before the chain runs. */
  update() {
    const camera = this.camera;
    if (!camera) return;
    const is = (name) => this.uniforms.get(name).value;
    camera.updateMatrixWorld();
    is("uProjInv").copy(camera.projectionMatrixInverse);
    is("uCamWorld").copy(camera.matrixWorld);
    is("uCamPos").copy(camera.position);
    this.sees.setFromProjectionMatrix(this.toScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    this.plain.value = !is("uClueK").some((k, i) => k.x > 0 && this.sees.intersectsBox(this.box.set(is("uClueMin")[i], is("uClueMax")[i])));
  }
}

const ONE_HOT = {
  visual: new THREE.Vector3(1, 0, 0),
  audio: new THREE.Vector3(0, 1, 0),
  thermal: new THREE.Vector3(0, 0, 1),
};

/** The effect and the handful of things the engine says to it a frame. */
export function createLayers({ reduced = false } = {}) {
  const effect = new LayerEffect();
  const u = (name) => effect.uniforms.get(name);
  let layer = "visual";
  let switchR = -1;
  let switchFrom = null;
  const state = { rewind: 0, paused: 0, clock: 0 };

  return {
    effect,
    get layer() {
      return layer;
    },
    /** Change layer, the new one carried out from `origin` by a wave. */
    setLayer(next, origin, instant = false) {
      if (next === layer) return;
      u("uPrevMode").value.copy(ONE_HOT[instant ? next : layer]);
      u("uMode").value.copy(ONE_HOT[next]);
      layer = next;
      switchR = instant ? -1 : 0;
      switchFrom = origin.clone();
      u("uSwitch").value.set(origin.x, origin.y, origin.z, instant ? -1 : 0);
    },
    /** The reconstruction: radius in metres around `origin`, or off. */
    setWave(origin, radius, on, color = LAYER_COLORS.visual) {
      u("uWaveOn").value = on;
      if (origin) u("uWave").value.set(origin.x, origin.y, origin.z, radius);
      u("uWaveColor").value.copy(color);
    },
    /** How much of it is day: 0 to 1. */
    setDay(k) {
      u("uDay").value = k;
    },
    /** Where the S4 stands and which way it faces. */
    setCar(at, heading) {
      u("uCar").value.set(at.x, at.y, at.z, heading);
    },
    setHeat(list) {
      const pos = u("uHeat").value;
      const k = u("uHeatK").value;
      for (let i = 0; i < MAX_SOURCES; i++) {
        const s = list[i];
        if (!s) {
          k[i] = 0;
          continue;
        }
        pos[i].set(s.x, s.y, s.z, s.r);
        k[i] = s.k;
      }
    },
    setSound(list) {
      const pos = u("uSound").value;
      const k = u("uSoundK").value;
      for (let i = 0; i < MAX_SOURCES; i++) {
        const s = list[i];
        if (!s) {
          k[i] = 0;
          continue;
        }
        pos[i].set(s.x, s.y, s.z, s.r);
        k[i] = s.k;
      }
    },
    /** Up to MAX_CLUES boxes: { min, max, k, hover, color }. */
    setClues(list) {
      const lo = u("uClueMin").value;
      const hi = u("uClueMax").value;
      const kk = u("uClueK").value;
      const cc = u("uClueColor").value;
      for (let i = 0; i < MAX_CLUES; i++) {
        const c = list[i];
        if (!c) {
          kk[i].set(0, 0);
          continue;
        }
        lo[i].copy(c.min);
        hi[i].copy(c.max);
        kk[i].set(c.k, c.hover);
        cc[i].copy(c.color);
      }
    },
    /** Photo mode's filter: "off" | "noir" | "neon" | "film". (Its "tape" is
     *  createTape, below, and "off" here.) */
    setFilter(name) {
      u("uFilter").value = { off: 0, noir: 1, neon: 2, film: 3 }[name] ?? 0;
    },
    setOverdrive(on, bass = 0) {
      const v = u("uOverdrive");
      v.value += ((on ? 1 : 0) - v.value) * 0.08;
      u("uBassK").value = bass;
    },
    setCamera(camera) {
      effect.camera = camera;
    },
    /** Once a frame, before the city draws. */
    update(dt, { rewind = 0, paused = 0 } = {}) {
      state.clock += dt;
      state.rewind += (rewind - state.rewind) * Math.min(1, dt * 8);
      state.paused += (paused - state.paused) * Math.min(1, dt * 6);
      u("uClock").value = state.clock;
      // (Reduced motion: the rings and the heat are one drawing, held.)
      u("uDrawn").value = reduced ? 0 : Math.floor(state.clock * 12) / 12;
      u("uRewind").value = state.rewind;
      u("uPaused").value = state.paused;
      if (switchR >= 0) {
        switchR += dt * (120 + switchR * 2.2);
        u("uSwitch").value.w = switchR;
        if (switchR > 1600) {
          switchR = -1;
          u("uSwitch").value.w = -1;
          u("uPrevMode").value.copy(ONE_HOT[layer]);
        }
      }
      return switchFrom;
    },
  };
}

// ---- the tape ---------------------------------------------------------------
// Photo mode's camera (camcorder.js) sees the city as a recording: a 4:3
// picture on near black, its whites blown out to cream and its blacks lifted
// to a dark green-grey, the colours a little faded but for red and orange,
// fine stripes of red, green and blue down it, strongest in a band down the
// middle, and faint lines across.
//
// It is not in the city's chain. It takes the frame as it came out on the
// canvas and draws it back over it, so the chain's programs are the same with
// it and without, the colours below land on the screen as written, and while
// photo mode is closed there is nothing of it to run. Lengths are in the
// page's pixels and the stripes are waves, so they do not beat when the
// canvas is stretched over a finer screen.
const BLOCKS = 8; // most that slip at once
const TAPE = /* glsl */ `
  uniform sampler2D uShot;
  uniform vec2 uView;
  uniform vec4 uQuad;      // what this quad covers: x, y from the bottom, w, h
  uniform vec4 uPic;       // the picture, the same way
  uniform float uSharp;    // drawn pixels to one of the page's
  uniform float uBare;     // the picture alone, to its edges, top row first
  uniform vec4 uBlocks[${BLOCKS}];  // x, y, width, slip
  uniform int uBlockCount;
  uniform vec3 uTear;      // y, half its height, slip
  varying vec2 vUv;
  const vec3 PAPER = vec3(0.949, 0.929, 0.894);
  const vec3 SHADE = vec3(0.149, 0.200, 0.184);
  const vec3 GLOW = vec3(0.914, 0.788, 0.627);
  float grey(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
  vec3 shot(vec2 at) { return texture2D(uShot, at / uView).rgb; }
  vec3 tape(vec2 p) {
    vec2 at = p;
    for (int i = 0; i < ${BLOCKS}; i++) {
      if (i >= uBlockCount) break;
      vec4 b = uBlocks[i];
      if (p.x >= b.x && p.x < b.x + b.z && p.y >= b.y && p.y < b.y + 16.0) at.x += b.w;
    }
    float off = abs(p.y - uTear.x) / max(uTear.y, 1e-3);
    if (off < 1.0) at.x += uTear.z * (1.0 - off * off);
    at = uPic.xy + vec2(mod(at.x, uPic.z), at.y);
    // The colours land a little apart, and what is bright spills a pixel.
    vec3 c = vec3(shot(at + vec2(0.8, 0.0)).r, shot(at).g, shot(at - vec2(0.8, 0.0)).b);
    vec3 soft = 0.25 * (shot(at + vec2(1.5, 0.6)) + shot(at + vec2(-0.6, 1.5)) + shot(at + vec2(-1.5, -0.6)) + shot(at + vec2(0.6, -1.5)));
    c = max(c, mix(c, soft, 0.9 * smoothstep(0.3, 0.65, grey(soft))));
    c = clamp(c * 1.3 - 0.025, 0.0, 1.0);
    float warm = smoothstep(0.08, 0.38, c.r - max(c.b * 1.35, c.g * 0.85));
    c = mix(vec3(grey(c)), c, mix(0.7, 1.0, warm));
    float lit = grey(c);
    // (What is all but white has no colour left in it but the paper's.)
    c = mix(c, vec3(1.0), 0.85 * smoothstep(0.82, 0.96, lit) * (1.0 - warm));
    vec3 low = SHADE * (1.0 - 0.6 * warm);
    c = low + c * (PAPER - low);
    float x = p.x / uPic.z - 0.49;
    float k = (0.14 + 0.86 * exp(-x * x / 0.026)) * (1.0 - 0.62 * smoothstep(0.75, 1.0, lit));
    vec3 stripe = clamp(1.3 * cos(6.2831853 * (p.x / 6.0 - vec3(0.0, 1.0, 2.0) / 3.0)), -1.0, 1.0);
    c += k * stripe * (0.025 + 0.2 * c);
    c *= 0.975 + 0.025 * cos(6.2831853 * p.y / 4.0);
    return clamp(c, 0.0, 1.0);
  }
  void main() {
    vec2 uv = uBare > 0.5 ? vec2(vUv.x, 1.0 - vUv.y) : vUv;
    vec2 p = uQuad.xy + uv * uQuad.zw - uPic.xy;
    if (uBare > 0.5) {
      gl_FragColor = vec4(tape(p), 1.0);
      return;
    }
    // How far outside the picture, its corners round.
    vec2 q = abs(p - uPic.zw * 0.5) - uPic.zw * 0.5 + 6.0;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 6.0;
    float inside = clamp(0.5 - d * uSharp, 0.0, 1.0);
    // Its edge leaks a warm light, the more the brighter the picture is there.
    float edge = d > -4.0 ? 0.35 + 0.65 * smoothstep(0.05, 0.7, grey(shot(uPic.xy + clamp(p, vec2(3.0), uPic.zw - 3.0)))) : 0.0;
    vec3 c = vec3(0.0);
    if (inside > 0.0) c = mix(tape(p), GLOW, 0.55 * edge * smoothstep(-2.5, 0.0, d));
    if (inside < 1.0) {
      vec3 room = vec3(0.0784) + vec3(0.066, 0.062, 0.050) * exp(-max(d, 0.0) / 70.0);
      float leak = 1.0 - smoothstep(-0.5, 3.5, d);
      c = mix(mix(room, GLOW, leak * edge), c, inside);
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;

const HELD = 1 / 12; // seconds a drawing of the damage is up
const APART = 5.2; // seconds from one to the next at least: two in any ten

/** When the tape is damaged, and how: three to eight blocks of it slip
 *  sideways, or one band tears, for two drawings. `step(dt, w, h)` gives what
 *  is wrong with it now (null: nothing), over a picture `w` by `h`. */
export function createDamage({ reduced = false, random = Math.random } = {}) {
  let wait = 2 + 3 * random();
  let left = 0;
  let now = null;
  const grid = (most) => 16 * Math.floor((random() * most) / 16);
  const slip = (least, most) => (random() < 0.5 ? -1 : 1) * (least + (most - least) * random());
  const draw = (w, h, tears) => {
    if (tears) return { blocks: [], tear: [h * (0.1 + 0.8 * random()), 9 + 16 * random(), slip(30, 90)] };
    // The blocks lie one on another, as a stretch of tape goes bad: a ragged
    // patch, each row of it slipping its own way.
    const rows = 3 + Math.floor(random() * 6);
    const x = grid(w - 480);
    const y = grid(h - 16 * rows);
    return { blocks: Array.from({ length: rows }, (_, i) => [x + grid(144), y + 16 * i, 16 * (6 + Math.floor(random() * 15)), slip(24, 130)]), tear: null };
  };
  return {
    step(dt, w, h) {
      if (reduced) return null;
      wait -= dt;
      if (now) {
        const before = left;
        left -= dt;
        if (left <= 0) now = null;
        // Its second drawing: the same place, slipped another way.
        else if (before > HELD && left <= HELD) {
          for (const b of now.blocks) b[3] = slip(24, 130);
          if (now.tear) now.tear[2] = slip(30, 90);
        }
      } else if (wait <= 0) {
        now = draw(w, h, random() < 0.35);
        left = 2 * HELD;
        wait = APART + 3.8 * random();
      }
      return now;
    },
  };
}

/** The tape over a renderer's canvas. */
export function createTape(renderer, { reduced = false } = {}) {
  const damage = createDamage({ reduced });
  const blocks = Array.from({ length: BLOCKS }, () => new THREE.Vector4());
  const material = new THREE.ShaderMaterial({
    name: "tape",
    uniforms: {
      uShot: { value: null },
      uView: { value: new THREE.Vector2(1, 1) },
      uQuad: { value: new THREE.Vector4() },
      uPic: { value: new THREE.Vector4() },
      uSharp: { value: 1 },
      uBare: { value: 0 },
      uBlocks: { value: blocks },
      uBlockCount: { value: 0 },
      uTear: { value: new THREE.Vector3(-1e4, 0, 0) },
    },
    vertexShader: "varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: TAPE,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const u = material.uniforms;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const eye = new THREE.Camera();
  const size = new THREE.Vector2();
  let shot = null;
  // Its program, built with the city's and not on the first P.
  renderer.compile(scene, eye);

  return {
    /** The canvas as it stands, taken and drawn back as the tape has it: a
     *  view of `w` by `h` of the page's pixels, `pic` the picture in it. */
    draw(dt, w, h, pic) {
      renderer.getDrawingBufferSize(size);
      if (shot?.image.width !== size.x || shot.image.height !== size.y) {
        shot?.dispose();
        shot = new THREE.FramebufferTexture(size.x, size.y);
        shot.minFilter = shot.magFilter = THREE.LinearFilter;
        u.uShot.value = shot;
      }
      u.uView.value.set(w, h);
      u.uQuad.value.set(0, 0, w, h);
      u.uPic.value.set(pic.x, h - pic.y - pic.h, pic.w, pic.h);
      u.uSharp.value = size.x / w;
      u.uBare.value = 0;
      const wrong = damage.step(dt, pic.w, pic.h);
      u.uBlockCount.value = wrong?.blocks.length ?? 0;
      wrong?.blocks.forEach((b, i) => blocks[i].fromArray(b));
      if (wrong?.tear) u.uTear.value.fromArray(wrong.tear);
      else u.uTear.value.set(-1e4, 0, 0);
      renderer.setRenderTarget(null);
      renderer.copyFramebufferToTexture(shot);
      renderer.render(scene, eye);
    },
    /** The picture alone, as last drawn, on a canvas `wide` or more across. */
    save(wide) {
      const w = Math.max(wide, Math.round(u.uPic.value.z * u.uSharp.value));
      const h = Math.round((w * 3) / 4);
      const target = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false });
      const pixels = new Uint8ClampedArray(w * h * 4);
      u.uQuad.value.copy(u.uPic.value);
      u.uBare.value = 1;
      renderer.setRenderTarget(target);
      renderer.render(scene, eye);
      renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);
      renderer.setRenderTarget(null);
      target.dispose();
      const out = document.createElement("canvas");
      out.width = w;
      out.height = h;
      out.getContext("2d").putImageData(new ImageData(pixels, w, h), 0, 0);
      return out;
    },
    /** Photo mode has closed: what it took of the graphics card goes back. */
    rest() {
      shot?.dispose();
      shot = null;
      u.uShot.value = null;
    },
    dispose() {
      shot?.dispose();
      material.dispose();
      quad.geometry.dispose();
    },
  };
}
