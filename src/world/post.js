// src/world/post.js: the grade, the bloom, and the braindance glitch.
//
// pmndrs postprocessing, merged into as few full-screen passes as it
// allows. The render goes to a half-float buffer so the neon can be brighter
// than white; then:
//
//   SMAA           desktop only, its own pass (it cannot share one)
//   braindance     the site's registration-error glitch, in the scene: a
//                  handful of horizontal slices slipping sideways, scanlines,
//                  and an RGB split. The split is the chromatic aberration
//                  too: a hair of it always, more on the kick while the track
//                  plays, a lot at the middle of a flight and on the intro's
//                  handoff cues. One convolution effect per pass is the
//                  library's rule, so the split lives here rather than as a
//                  second ChromaticAberrationEffect. So does the shutter:
//                  on a fast move the frame smears the way the picture is
//                  moving, as a film camera's half-open shutter smears it,
//                  with the split drawn out along it (world-scene.js works
//                  out how the picture moved).
//   bloom          a high luminance threshold, so only emissives bloom, and
//                  little enough of it that a lit sign keeps its lettering
//                  and a lantern its shape
//   streaks        desktop: the hottest lights drawn out sideways, a little
//                  blue, from the bloom's own bright pass (summed in a small
//                  pass of its own, read once in the last)
//   glass          the page's panes of smoked glass: inside each one the
//                  city is frosted (blurred, darkened, its highlights eased
//                  down), so text reads on a pane the city shows through
//   noise, vignette, the Khronos neutral tone map, and the grade last.
//
// The phone gets half-resolution bloom and the glitch, and nothing else.
import * as THREE from "three";
import {
  BlendFunction,
  BloomEffect,
  Effect,
  EffectAttribute,
  EffectComposer,
  EffectPass,
  KawaseBlurPass,
  KernelSize,
  NoiseEffect,
  RenderPass,
  ShaderPass,
  SMAAEffect,
  SMAAPreset,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from "postprocessing";
import { ROOF_INK } from "./roof-paint.js";

const BRAINDANCE = /* glsl */ `
  uniform float uEnvelope;
  uniform float uBass;
  uniform float uSplit;
  // The shutter: where a point on the screen was a shutter ago, from where
  // it is now (here + uShutter * here, here at the depth uShutterDepth);
  // uShutterOn eases it in and out.
  uniform mat4 uShutter;
  uniform float uShutterDepth;
  uniform float uShutterOn;
  float bdHash(float n) { return fract(sin(n) * 43758.5453123); }
  // The split at one point: red one way, blue the other. (Here and in the
  // passes below a read inside a branch says its level: there is one only,
  // and a card that has to find it by the slope reads it branch or no.)
  vec3 bdSplit(vec2 p, float split) {
    return vec3(
      textureLod(inputBuffer, p + vec2(split, 0.0), 0.0).r,
      textureLod(inputBuffer, p, 0.0).g,
      textureLod(inputBuffer, p - vec2(split * 1.3, 0.0), 0.0).b);
  }
  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    float e = clamp(uEnvelope, 0.0, 1.0);
    float t = floor(time * 24.0);
    // Registration error: bands of the frame slip sideways, more of them
    // and further the harder the envelope is.
    float band = floor(uv.y * 26.0);
    float pick = step(1.0 - e * 0.42, bdHash(band * 13.1 + t * 1.7));
    float shift = (bdHash(band * 3.7 + t) - 0.5) * 0.09 * e * pick;
    vec2 suv = vec2(uv.x + shift, uv.y);
    float split = uSplit + e * 0.011 + uBass * 0.0035;
    // How far this pixel's picture moved while the shutter was open, at
    // most a fortieth of the frame's height.
    vec2 flow = vec2(0.0);
    if (uShutterOn > 0.0) {
      vec4 here = vec4(uv * 2.0 - 1.0, uShutterDepth, 1.0);
      vec4 before = here + uShutter * here;
      flow = (here.xy - before.xy / before.w) * 0.5 * uShutterOn;
    }
    float px = length(flow * resolution);
    flow *= min(1.0, 0.025 * resolution.y / max(px, 1e-3));
    px = min(px, 0.025 * resolution.y);
    vec3 col;
    if (px < 1.0) {
      // (At rest the picture is the one already read.)
      if (e <= 0.0 && split <= 0.0) {
        outputColor = inputColor;
        return;
      }
      col = bdSplit(suv, split);
    } else {
      // A tap every three pixels or so along the smear, offset per pixel
      // so the gaps between them read as grain rather than as copies.
      // Red leads and blue trails: the lens's fringe, drawn out by speed.
      float n = clamp(ceil(px / 3.0), 2.0, float(SHUTTER_TAPS));
      float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      bool wide = split * resolution.x > 0.6;
      vec3 sum = vec3(0.0);
      vec3 weight = vec3(0.0);
      for (int i = 0; i < SHUTTER_TAPS; i++) {
        if (float(i) >= n) break;
        float t = (float(i) + jitter) / n - 0.5;
        vec2 q = suv + flow * t;
        vec3 w = vec3(1.0 + 1.4 * t, 1.0, 1.0 - 1.4 * t);
        vec3 c;
        if (wide) c = bdSplit(q, split);
        else c = textureLod(inputBuffer, q, 0.0).rgb;
        sum += c * w;
        weight += w;
      }
      col = sum / weight;
    }
    // Scanlines, only in the glitch: at rest they would be a screen door.
    float scan = 0.5 + 0.5 * sin(uv.y * resolution.y * 1.57);
    col *= 1.0 - 0.25 * e * scan;
    // A tint on the slipped bands: the braindance editor's colour keys.
    col += pick * e * vec3(0.12, 0.0, 0.08);
    outputColor = vec4(col, inputColor.a);
  }
`;

// The grade, after the tone map, in the same pass: the plate's night.
// Blacks lifted a hair toward navy rather than crushed, the mids pushed
// more saturated than the highlights (so a tube keeps its white core and a
// wall keeps its colour), shadows cooled toward teal and violet, the top
// warmed toward pink, and a gentle S for contrast.
const GRADE = /* glsl */ `
  uniform vec3 uLift;
  uniform float uSat;
  uniform vec3 uShadowTint;
  uniform vec3 uHighTint;
  uniform float uContrast;
  uniform float uExposure;
  uniform float uSandevistan;
  uniform float uAmber;
  uniform float uInk;
  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec3 c = pow(max(inputColor.rgb * uExposure, 0.0), vec3(1.0 / 2.2));
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    float mid = 1.0 - pow(abs(l * 2.0 - 1.0), 2.0);
    c = mix(vec3(l), c, 1.0 + (uSat - 1.0) * mid);
    c += uShadowTint * (1.0 - smoothstep(0.0, 0.42, l)) + uHighTint * smoothstep(0.55, 1.0, l);
    c = mix(c, c * c * (3.0 - 2.0 * c), uContrast);
    // Carry the ink into the street. First derivatives give dark object
    // edges without a second scene draw or neighbouring texture reads.
    // A tilted dot screen lives only in the shadow band, under the neon.
    if (uInk > 0.0) {
      float outline = smoothstep(0.065, 0.29, fwidth(l));
      vec2 paper = mat2(0.894, 0.447, -0.447, 0.894) * gl_FragCoord.xy / 5.8;
      float dots = 1.0 - smoothstep(0.18, 0.36, length(fract(paper) - 0.5));
      float shade = smoothstep(0.05, 0.26, l) * (1.0 - smoothstep(0.29, 0.62, l));
      float tone = floor(l * 7.0 + 0.55) / 7.0;
      tone = mix(1.38 * l, tone, smoothstep(0.0, 0.34, l));
      vec3 cel = c * ((0.035 + tone) / max(l, 0.105));
      cel = mix(cel, vec3(0.025, 0.02, 0.095), max(0.39 * dots * shade, 0.85 * outline));
      c = mix(c, cel, uInk);
    }
    // Cold shadows and acidic highlights for the instant the implant
    // fires. Keep the bright spectral afterimages in their own colours.
    if (uSandevistan > 0.0) {
      vec3 teal = mix(vec3(0.0, 0.032, 0.058), vec3(0.02, 0.77, 0.64), smoothstep(-0.045, 0.68, l));
      vec3 mint = mix(teal, vec3(0.74, 1.0, 0.88), smoothstep(0.54, 0.91, l));
      float chroma = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
      c = mix(c, mint, uSandevistan * 0.34 * (1.0 - smoothstep(0.16, 0.57, chroma)));
    }
    // The amber rain: the whole picture in black, rust and gold, but for
    // what is pure green, pink or crimson, which holds on to some of itself.
    if (uAmber > 0.0) {
      float v = dot(c, vec3(0.34, 0.5, 0.16));
      vec3 gold = mix(vec3(0.045, 0.02, 0.02), vec3(0.42, 0.16, 0.04), smoothstep(0.03, 0.3, v));
      gold = mix(gold, vec3(0.93, 0.55, 0.1), smoothstep(0.24, 0.56, v));
      gold = mix(gold, vec3(1.0, 0.87, 0.55), smoothstep(0.62, 0.98, v));
      float pure = smoothstep(0.45, 0.8, max(c.g - max(c.r, c.b), max(min(c.r, c.b * 1.6) - c.g, (c.r - max(c.g, c.b * 1.2)) * 1.05)));
      c = mix(c, gold, uAmber * (0.9 - 0.6 * pure));
    }
    c = uLift + max(c, 0.0) * (1.0 - uLift);
    outputColor = vec4(pow(max(c, 0.0), vec3(2.2)), inputColor.a);
  }
`;

class GradeEffect extends Effect {
  constructor() {
    super("GradeEffect", GRADE, {
      uniforms: new Map([
        ["uLift", new THREE.Uniform(new THREE.Vector3(0.008, 0.012, 0.021))],
        ["uSat", new THREE.Uniform(1.3)],
        ["uShadowTint", new THREE.Uniform(new THREE.Vector3(-0.008, 0.006, 0.016))],
        ["uHighTint", new THREE.Uniform(new THREE.Vector3(0.024, 0.006, 0.004))],
        ["uContrast", new THREE.Uniform(0.35)],
        ["uExposure", new THREE.Uniform(0.98)],
        ["uSandevistan", new THREE.Uniform(0)],
        ["uAmber", new THREE.Uniform(0)],
        ["uInk", new THREE.Uniform(0)],
      ]),
    });
  }
}

// Anamorphic streaks: the brightest lights drawn out sideways and a little
// blue, as a scope lens draws them. Read from the bloom's own quarter-
// resolution bright pass (already blurred a step, so the streak is a line
// and not a row of dots), 25 taps along x, a texel and a half apart, fading
// out; only what is truly hot survives the threshold, so a tube throws one
// and a lit wall does not.
//
// The taps are summed in a small pass of their own and not in the last
// pass, which did all 25 for every pixel of the screen. Each tap is a
// linear read of the bright pass, so along x their sum runs straight
// between every half texel of it and the next: summed once at each half
// texel (a target of twice the bright pass's width and one, and its height),
// a linear read of that target gives any pixel the sum it would have had.
const STREAK_SUM = /* glsl */ `
  uniform sampler2D inputBuffer;
  uniform float uWidth;
  varying vec2 vUv;
  void main() {
    // This texel is the point its own number of half texels along the row.
    vec2 at = vec2(floor(gl_FragCoord.x) * 0.5 / uWidth, vUv.y);
    float gap = 1.5 / uWidth;
    vec3 s = texture2D(inputBuffer, at).rgb;
    for (int i = 1; i <= 12; i++) {
      float o = float(i) * gap;
      float w = exp(-float(i) * 0.24);
      s += (texture2D(inputBuffer, at + vec2(o, 0.0)).rgb + texture2D(inputBuffer, at - vec2(o, 0.0)).rgb) * w;
    }
    gl_FragColor = vec4(s, 1.0);
  }
`;
const STREAK = /* glsl */ `
  uniform sampler2D uStreakMap;
  uniform float uWidth;
  uniform float uIntensity;
  uniform float uThreshold;
  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec3 s = texture2D(uStreakMap, vec2((uv.x * 2.0 * uWidth + 0.5) / (2.0 * uWidth + 1.0), uv.y)).rgb;
    s = max(s - uThreshold, 0.0);
    vec3 tint = mix(vec3(dot(s, vec3(0.3333))), s, 0.35) * vec3(0.62, 0.72, 1.0);
    outputColor = vec4(inputColor.rgb + tint * uIntensity, inputColor.a);
  }
`;

class StreakEffect extends Effect {
  /** `bright`: the bloom's quarter-resolution bright pass (a render target). */
  constructor(bright) {
    super("StreakEffect", STREAK, {
      uniforms: new Map([
        ["uStreakMap", new THREE.Uniform(null)],
        ["uWidth", new THREE.Uniform(1)],
        ["uIntensity", new THREE.Uniform(0.07)],
        ["uThreshold", new THREE.Uniform(0.35)],
      ]),
    });
    this.bright = bright;
    this.sums = new THREE.WebGLRenderTarget(3, 1, { depthBuffer: false, type: THREE.HalfFloatType });
    this.sums.texture.name = "Streak.Sums";
    this.uniforms.get("uStreakMap").value = this.sums.texture;
    this.sumPass = new ShaderPass(new THREE.ShaderMaterial({
      uniforms: { inputBuffer: { value: null }, uWidth: { value: 1 } },
      vertexShader: "varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }",
      fragmentShader: STREAK_SUM,
      depthTest: false,
      depthWrite: false,
    }));
  }

  update(renderer) {
    this.sumPass.render(renderer, this.bright, this.sums);
  }

  /** After the bloom has sized its bright pass. */
  fit() {
    const { width, height } = this.bright;
    this.sums.setSize(2 * width + 1, height);
    this.uniforms.get("uWidth").value = width;
    this.sumPass.fullscreenMaterial.uniforms.uWidth.value = width;
  }

  dispose() {
    super.dispose();
    this.sums.dispose();
    this.sumPass.dispose();
  }
}

// Smoked glass. The page's panes (src/components/ui/Panel.jsx, `glass`)
// are see-through, and behind each one the city is frosted here, in the
// same pass as the grade: a Kawase blur of the frame at a quarter of its
// resolution (a few small passes of its own, run only while a pane is on
// screen), darkened, its highlights eased down toward a ceiling so a sign
// behind a pane is a soft glow and not a hole in the text, inside the
// pane's own outline (its chamfered corners included). No CSS
// backdrop-filter: over a canvas that changes every frame, that would be a
// full blur of everything behind every pane, every frame, on the
// compositor. Panes come in CSS pixels, top-left origin, from
// src/world/glass.js; `uPaneInfo` is the cut (px), which corners are cut
// (0 both, 1 bottom-right, 2 none) and the pane's opacity.
export const MAX_PANES = 16;
const GLASS = /* glsl */ `
  uniform sampler2D uGlassMap;
  uniform vec4 uPanes[MAX_PANES];
  uniform vec4 uPaneInfo[MAX_PANES];
  uniform int uPaneCount;
  uniform vec2 uView;
  uniform float uDarken;
  uniform float uCeiling;
  float pane(vec2 p, vec4 r, vec4 info) {
    vec2 a = p - r.xy;
    vec2 b = r.zw - p;
    float d = min(min(a.x, a.y), min(b.x, b.y));
    if (info.y < 0.5) d = min(d, (a.x + a.y - info.x) * 0.7071);
    if (info.y < 1.5) d = min(d, (b.x + b.y - info.x) * 0.7071);
    return clamp(d + 0.5, 0.0, 1.0) * info.z;
  }
  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    outputColor = inputColor;
    if (uPaneCount == 0) return;
    vec2 p = vec2(uv.x, 1.0 - uv.y) * uView;
    float m = 0.0;
    for (int i = 0; i < MAX_PANES; i++) {
      if (i >= uPaneCount) break;
      m = max(m, pane(p, uPanes[i], uPaneInfo[i]));
    }
    if (m <= 0.0) return;
    vec3 b = textureLod(uGlassMap, uv, 0.0).rgb * uDarken;
    // Eased toward the ceiling by luminance, so a hue survives the frost.
    float l = dot(b, vec3(0.2126, 0.7152, 0.0722));
    vec3 frost = b / (1.0 + l / uCeiling);
    outputColor = vec4(mix(inputColor.rgb, frost, m), inputColor.a);
  }
`;

class GlassEffect extends Effect {
  /** `phone`: three blur passes instead of five, which on a phone's smaller
   *  frame frosts it about as much as five do on a monitor's. */
  constructor({ phone = false } = {}) {
    super("GlassEffect", GLASS, {
      defines: new Map([["MAX_PANES", String(MAX_PANES)]]),
      uniforms: new Map([
        ["uGlassMap", new THREE.Uniform(null)],
        ["uPanes", new THREE.Uniform(Array.from({ length: MAX_PANES }, () => new THREE.Vector4()))],
        ["uPaneInfo", new THREE.Uniform(Array.from({ length: MAX_PANES }, () => new THREE.Vector4()))],
        ["uPaneCount", new THREE.Uniform(0)],
        ["uView", new THREE.Uniform(new THREE.Vector2(1, 1))],
        ["uDarken", new THREE.Uniform(0.55)],
        ["uCeiling", new THREE.Uniform(0.13)],
      ]),
    });
    this.blurPass = new KawaseBlurPass({ kernelSize: phone ? KernelSize.SMALL : KernelSize.LARGE, resolutionScale: 0.25 });
    this.renderTarget = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
    this.renderTarget.texture.name = "Glass.Target";
    this.uniforms.get("uGlassMap").value = this.renderTarget.texture;
  }

  /** How many panes are on screen this frame; their arrays are written in
   *  place (uniforms.get("uPanes").value and "uPaneInfo"). */
  set count(n) {
    this.uniforms.get("uPaneCount").value = n;
  }

  update(renderer, inputBuffer) {
    if (this.uniforms.get("uPaneCount").value > 0) this.blurPass.render(renderer, inputBuffer, this.renderTarget);
  }

  setSize(width, height) {
    this.blurPass.setSize(width, height);
    this.renderTarget.setSize(this.blurPass.resolution.width, this.blurPass.resolution.height);
  }

  initialize(renderer, alpha, frameBufferType) {
    this.blurPass.initialize(renderer, alpha, frameBufferType);
    if (frameBufferType !== undefined) this.renderTarget.texture.type = frameBufferType;
  }

  dispose() {
    super.dispose();
    this.blurPass.dispose();
    this.renderTarget.dispose();
  }
}

// The ink: the braindance's city is drawn as cel animation (uCel, glsl.js),
// and this draws its lines, from the depth buffer alone, before the frame is
// anti-aliased. One over a pixel's distance runs straight across the screen
// on any flat plane, however it is tilted, so its second difference over the
// pixel and its neighbours is nothing there and something where one thing
// stands in front of another (a silhouette, the heavier line) or two planes
// meet (a crease, the lighter). Where there is one, how far the pixel is
// from it says how much of the pixel the stroke covers, so a line is as wide
// all along and soft for half a pixel at its edges: a silhouette by how
// much of the ground around the pixel the nearer thing takes, a crease by
// how the difference grows from one pixel's reach to two. Whole to 30 m,
// three tenths by 80 and gone by 200: what is far is painted, not drawn.
// None across what glows, and none from the rain, which leaves no depth.
//
// Under the lines, the page's first picture has its far street painted
// (uInkBrush): past the crossing a pixel takes the mean of whichever of the
// four squares about it is the most of one colour, so a wall of small signs
// and windows is a few flat shapes with edges, as a background painter has
// it, and not a thousand specks, all of it drawn toward the night's one blue.
// Only the street: the towers over it keep their names, and the sky is
// painted already. And nothing of the show's is painted over: what stands in
// PAINTED_NOT is left as it is, and so is the Trauma Team's flyer, wherever
// it hangs (uInkCraft: its middle and how far round that).
export const PAINTED_NOT = {
  "the NCART's line and its train": [[-95, 13, -88], [137, 23, -72]],
  "STRONG ARMS and REAL WATER, under it": [[14, 0, -87], [18, 5.6, -73]],
  "the second Kiroshi board": [[13, 5, -190], [22, 15, -185]],
  "Jacked and Coke's corner": [[-40, 0, -215], [-5, 16, -165]],
};
const vec = (v) => `vec3(${v.map((n) => n.toFixed(1)).join(", ")})`;
const INK = /* glsl */ `
  uniform float uInkLine;
  uniform float uInkTurn;
  uniform mat4 uInkCar;
  uniform vec4 uInkUp;
  uniform float uInkPale;
  uniform float uInkBrush;
  uniform mat4 uInkWorld;
  uniform vec4 uInkCraft;
  uniform vec4 uInkLens;
  bool inkKeeps(vec3 p, vec3 eye) {
    // (Its jets leave no depth, so what is behind it is left alone as well.)
    vec3 way = normalize(p - eye);
    vec3 to = uInkCraft.xyz - eye;
    if (uInkCraft.w > 0.0 && length(to - way * dot(to, way)) < uInkCraft.w && dot(to, way) > 0.0) return true;
    ${Object.values(PAINTED_NOT).map(([a, b]) => `if (all(greaterThan(p, ${vec(a)})) && all(lessThan(p, ${vec(b)}))) return true;`).join("\n    ")}
    return false;
  }
  ${ROOF_INK}
  float inkOver(float d) { return (1.0 - d * (1.0 - cameraNear / cameraFar)) / cameraNear; }
  float inkAt(vec2 uv) { return inkOver(textureLod(depthBuffer, uv, 0.0).r); }
  vec3 inkBrush(vec3 here, vec2 uv) {
    vec2 o = max(1.0, resolution.y / 900.0) * texelSize;
    vec4 sum[4];
    float sq[4];
    for (int i = 0; i < 4; i++) { sum[i] = vec4(0.0); sq[i] = 0.0; }
    for (int y = -3; y <= 3; y++) for (int x = -3; x <= 3; x++) {
      vec3 t = textureLod(inputBuffer, uv + vec2(float(x), float(y)) * o, 0.0).rgb;
      // (A light is as bright as it shows: else one lamp is all the sum.)
      float l = dot(t, vec3(0.2126, 0.7152, 0.0722));
      t /= 1.0 + l;
      l /= 1.0 + l;
      if (x <= 0 && y <= 0) { sum[0] += vec4(t, l); sq[0] += l * l; }
      if (x >= 0 && y <= 0) { sum[1] += vec4(t, l); sq[1] += l * l; }
      if (x <= 0 && y >= 0) { sum[2] += vec4(t, l); sq[2] += l * l; }
      if (x >= 0 && y >= 0) { sum[3] += vec4(t, l); sq[3] += l * l; }
    }
    vec3 best = here;
    float least = 1e9;
    for (int i = 0; i < 4; i++) {
      vec4 m = sum[i] / 16.0;
      float spread = sq[i] / 16.0 - m.a * m.a;
      if (spread < least) { least = spread; best = m.rgb / max(1.0 - m.a, 0.05); }
    }
    return best;
  }
  void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
    outputColor = inputColor;
    if (uInkBrush > 0.0 && depth < 0.99999) {
      float off = 1.0 / inkOver(depth);
      vec3 p = (uInkWorld * vec4((uv * 2.0 - 1.0 + uInkLens.zw) * uInkLens.xy * off, -off, 1.0)).xyz;
      float k = uInkBrush * smoothstep(54.0, 60.0, off) * (1.0 - smoothstep(34.0, 40.0, p.y));
      if (k > 0.0 && !inkKeeps(p, uInkWorld[3].xyz)) {
        vec3 flat_ = inkBrush(inputColor.rgb, uv);
        float grey = dot(flat_, vec3(0.2126, 0.7152, 0.0722));
        flat_ = mix(vec3(grey), flat_, 0.55) * vec3(0.8, 0.98, 1.0);
        flat_ = mix(flat_, vec3(0.0315, 0.0532, 0.0954), 0.1 + 0.14 * smoothstep(86.0, 94.0, off));
        outputColor.rgb = mix(inputColor.rgb, flat_, k);
      }
    }
    if (uInkLine <= 0.0) return;
    // A pixel at 900 tall.
    float s = resolution.y / 900.0;
    vec2 o = s * texelSize;
    float c = inkOver(depth);
    vec4 far4 = vec4(inkAt(uv + vec2(2.0 * o.x, 0.0)), inkAt(uv - vec2(2.0 * o.x, 0.0)), inkAt(uv + vec2(0.0, 2.0 * o.y)), inkAt(uv - vec2(0.0, 2.0 * o.y)));
    vec2 bend = abs(vec2(far4.x + far4.y, far4.z + far4.w) - 2.0 * c);
    float most = max(bend.x, bend.y);
    float near = max(c, max(max(far4.x, far4.y), max(far4.z, far4.w)));
    float z = 1.0 / near;
    // (The turn of a crease, in what one over the distance changes by.)
    float flat_ = near * uInkTurn * resolution.y * texelSize.y;
    if (z > 200.0 || most < min(0.03 * near, 0.5 * flat_)) return;
    vec3 eye = vec3((uv * 2.0 - 1.0) * resolution * 0.5 * uInkTurn * z, -z);
    // Ali's S4 is a black shape, so its outline is light on it, pale
    // lavender and a little broader, down to its sills. (Its other lines are
    // strokes of their own, car-lines.js.)
    float pale = 0.0;
    float own = 0.0;
    float fins = 0.0;
    if (uInkPale > 0.0 && z < 50.0) {
      vec3 at = (uInkCar * vec4(eye, 1.0)).xyz;
      own = step(abs(at.x), 1.12) * step(abs(at.z), 2.6) * step(-0.1, at.y) * step(at.y, 1.6) * uInkPale;
      pale = own * step(0.5, at.y);
      fins = own * step(at.y, 0.36) * step(1.85, abs(at.z));
    }
    float k = 0.0;
    if (most > 0.03 * near) {
      float mid = 0.5 * (near + min(c, min(min(far4.x, far4.y), min(far4.z, far4.w))));
      float front = 0.0;
      float all = 0.0;
      for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
        if (x * x + y * y > 5) continue;
        vec2 q = vec2(float(x), float(y));
        float w = exp(-dot(q, q) * 0.35);
        all += w;
        front += w * step(mid, inkAt(uv + q * o));
      }
      float t = 2.0 * front / all - 1.0;
      float off = 1.5 * t * (1.0 + t * t * (0.262 + 0.144 * t * t));
      k = clamp((mix(0.8, 1.0, pale) - abs(off)) * s + 0.5, 0.0, 1.0) * smoothstep(0.03, 0.08, most / near);
    }
    if (k < 0.6 && own < 0.5 && z < 45.0 && depth < 0.99999) {
      vec4 by = vec4(inkAt(uv + vec2(o.x, 0.0)), inkAt(uv - vec2(o.x, 0.0)), inkAt(uv + vec2(0.0, o.y)), inkAt(uv - vec2(0.0, o.y)));
      vec2 close = abs(vec2(by.x + by.y, by.z + by.w) - 2.0 * c);
      vec2 grow = max(bend - close, 1e-7);
      float across = grow.x > grow.y ? close.x / grow.x : close.y / grow.y;
      vec2 lean = vec2(by.x - by.y, by.z - by.w) / (2.0 * flat_ * s);
      float turn = (grow.x + grow.y) / (flat_ * s * (1.0 + dot(lean, lean)));
      k = max(k, 0.6 * clamp(across, 0.0, 1.0) * smoothstep(0.7, 1.2, turn) * (1.0 - smoothstep(18.0, 45.0, z)));
    }
    k *= z < 80.0 ? mix(1.0, 0.3, smoothstep(30.0, 80.0, z)) : 0.3 * (1.0 - smoothstep(80.0, 200.0, z));
    // (A kerb far off is a step in the ground and not a line.)
    k *= mix(1.0, smoothstep(0.25, 0.4, dot(uInkUp, vec4(eye, 1.0))), smoothstep(15.0, 28.0, z));
    k *= (1.0 - smoothstep(0.6, 0.8, dot(inputColor.rgb, vec3(0.2126, 0.7152, 0.0722)))) * uInkLine;
    // (Its tail lamps are one flat shape: no line inside them. And what hangs
    // under its bumpers is lost in its shadow, or its fins read as drips.)
    k *= 1.0 - fins;
    k *= 1.0 - own * step(0.4, inputColor.r) * step(4.0 * inputColor.g, inputColor.r);
    // (On the page's rooftop, whose plant is near-black: teal, roof-paint.js.)
    float off_ = 1.0 / near;
    float roof = roofLine((uInkWorld * vec4((uv * 2.0 - 1.0 + uInkLens.zw) * uInkLens.xy * off_, -off_, 1.0)).xyz, uInkWorld[3].xyz, inputColor.rgb);
    // (Only along the top of a thing, where the sky's light catches it: one
    // line all the way round everything was a colouring book.)
    roof *= mix(0.22, 1.0, smoothstep(0.015, 0.05, (far4.w - far4.z) / near));
    // (#0b0d24 on screen, after the tone map and the grade.)
    outputColor.rgb = mix(outputColor.rgb, mix(mix(vec3(0.0297, 0.0290, 0.0402), ROOF_LINE, roof), vec3(0.3064, 0.2860, 0.4515), pale), k);
  }
`;

class InkEffect extends Effect {
  constructor() {
    super("InkEffect", INK, {
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map([
        ["uInkLine", new THREE.Uniform(1)],
        // How far the look turns from one pixel's row to the next.
        ["uInkTurn", new THREE.Uniform(1e-3)],
        // From the view to the S4's own space, and how pale its lines are.
        ["uInkCar", new THREE.Uniform(new THREE.Matrix4())],
        ["uInkPale", new THREE.Uniform(0)],
        // How far the far street is painted (the page's first picture), from
        // the view to the city (through a lens that is shifted, there), and
        // where the flyer is.
        ["uInkBrush", new THREE.Uniform(0)],
        ["uInkWorld", new THREE.Uniform(new THREE.Matrix4())],
        ["uInkCraft", new THREE.Uniform(new THREE.Vector4())],
        ["uInkLens", new THREE.Uniform(new THREE.Vector4(1, 1, 0, 0))],
        // A point in the view, dotted with this, is its height in the city.
        ["uInkUp", new THREE.Uniform(new THREE.Vector4())],
      ]),
    });
  }
}

class BraindanceEffect extends Effect {
  /** `taps`: the most the shutter's smear takes (fewer on a phone). */
  constructor(taps = 8) {
    super("BraindanceEffect", BRAINDANCE, {
      attributes: EffectAttribute.CONVOLUTION,
      defines: new Map([["SHUTTER_TAPS", String(taps)]]),
      uniforms: new Map([
        ["uEnvelope", new THREE.Uniform(0)],
        ["uBass", new THREE.Uniform(0)],
        ["uSplit", new THREE.Uniform(0.00015)],
        ["uShutter", new THREE.Uniform(new THREE.Matrix4().set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0))],
        ["uShutterDepth", new THREE.Uniform(0)],
        ["uShutterOn", new THREE.Uniform(0)],
      ]),
    });
  }
}

// The luminance past which a pixel blooms.
const BLOOM_AT = 0.9;

export function createPost(renderer, scene, camera, quality, { extra = [], cel = false } = {}) {
  const composer = new EffectComposer(renderer, {
    frameBufferType: THREE.HalfFloatType,
    multisampling: 0,
  });
  const cityPass = new RenderPass(scene, camera);
  composer.addPass(cityPass);

  // The city's lines go on before the edges are smoothed, which smooths them.
  const ink = cel ? new InkEffect() : null;
  if (ink) composer.addPass(new EffectPass(camera, ink));

  let smaa = null;
  if (quality.smaa) {
    smaa = new SMAAEffect({ preset: SMAAPreset.MEDIUM });
    composer.addPass(new EffectPass(camera, smaa));
  }

  const glitch = new BraindanceEffect(quality.name === "phone" ? 4 : 8);
  const bloom = new BloomEffect({
    luminanceThreshold: BLOOM_AT,
    luminanceSmoothing: 0.3,
    // (As cel, a tight halo round a flat sign and its lettering.)
    intensity: cel ? 0.55 : 0.8,
    mipmapBlur: true,
    radius: cel ? 0.5 : 0.72,
    levels: quality.name === "phone" ? 5 : 7,
  });
  bloom.resolution.scale = quality.bloomScale ?? 1;
  const effects = [glitch, bloom];
  let noise = null;
  let vignette = null;
  let streak = null;
  const bright = bloom.mipmapBlurPass?.downsamplingMipmaps?.[1];
  if (quality.name !== "phone" && bright && !cel) {
    streak = new StreakEffect(bright);
    effects.push(streak);
  }
  const glass = new GlassEffect({ phone: quality.name === "phone" });
  effects.push(glass);
  // (Nor grain, nor corners that darken.)
  if (quality.name !== "phone" && !cel) {
    noise = new NoiseEffect({ blendFunction: BlendFunction.OVERLAY, premultiply: true });
    noise.blendMode.opacity.value = 0.12;
    vignette = new VignetteEffect({ offset: 0.28, darkness: 0.62 });
    effects.push(noise, vignette);
  }
  // Khronos PBR Neutral rather than ACES: it keeps a tube's hue as it
  // brightens instead of bending blue to violet and red to orange, and
  // leaves the grade the saturation to work with.
  const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
  const grade = new GradeEffect();
  // Cel animation has no lens: no split of the colours at rest, none on the
  // kick, only what a glitch's own envelope brings.
  if (cel) glitch.uniforms.get("uSplit").value = 0;
  // Anything the caller adds runs on the graded picture (the braindance's
  // layers, src/braindance/layers.js); the cinematic adds nothing.
  effects.push(tone, grade);
  const pass = new EffectPass(camera, ...effects, ...extra);
  composer.addPass(pass);
  // While one of them has little to do it may have a `light` one to do it: a
  // shader is as slow as all that is in it, drawn or not, so those frames
  // have a pass of their own.
  const heavy = extra.filter((e) => e.light);
  const light = heavy.length ? new EffectPass(camera, ...effects, ...extra.map((e) => e.light ?? e)) : null;
  if (light) {
    composer.addPass(light);
    pass.renderToScreen = true;
    light.enabled = false;
  }

  return {
    composer,
    glitch,
    bloom,
    tone,
    grade,
    glass,
    // Warm just the post-processing programs before the city compiles.
    prepare() {
      cityPass.enabled = false;
      if (light) pass.enabled = light.enabled = true;
      try {
        composer.render(0);
      } finally {
        cityPass.enabled = true;
      }
    },
    setGlitch(envelope, bass) {
      glitch.uniforms.get("uEnvelope").value = envelope;
      glitch.uniforms.get("uBass").value = cel ? 0 : bass;
    },
    /** The shutter's smear (see BRAINDANCE): `on` 0 for none. */
    setShutter(matrix, depth, on) {
      glitch.uniforms.get("uShutterOn").value = on;
      if (on <= 0) return;
      glitch.uniforms.get("uShutter").value.copy(matrix);
      glitch.uniforms.get("uShutterDepth").value = depth;
    },
    setSize(w, h) {
      composer.setSize(w, h, false);
      streak?.fit();
    },
    /** The S4's lines: from the world to its own space, and how pale. */
    setInkCar(toCar, pale) {
      if (!ink) return;
      camera.updateMatrixWorld();
      ink.uniforms.get("uInkCar").value.multiplyMatrices(toCar, camera.matrixWorld);
      ink.uniforms.get("uInkPale").value = pale;
      const e = camera.matrixWorld.elements;
      ink.uniforms.get("uInkUp").value.set(e[1], e[5], e[9], e[13]);
    },
    /** 0 to 1: the far street in flat brush shapes, but for `craft` (the
     *  flyer, or nothing). */
    setBrush(k, craft) {
      if (!ink) return;
      ink.uniforms.get("uInkBrush").value = k;
      ink.uniforms.get("uInkWorld").value.copy(camera.matrixWorld);
      const e = camera.projectionMatrix.elements;
      ink.uniforms.get("uInkLens").value.set(1 / e[0], 1 / e[5], e[8], e[9]);
      const keep = ink.uniforms.get("uInkCraft").value;
      if (craft?.visible) keep.set(craft.position.x, craft.position.y - 1.5, craft.position.z, 7.5);
      else keep.w = 0;
    },
    render(dt) {
      if (ink) ink.uniforms.get("uInkTurn").value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / composer.inputBuffer.height;
      if (light) pass.enabled = !(light.enabled = heavy.every((e) => e.idle));
      composer.render(dt);
    },
    dispose() {
      composer.dispose();
      glitch.dispose();
      bloom.dispose();
      smaa?.dispose();
      streak?.dispose();
      noise?.dispose();
      vignette?.dispose();
      tone.dispose();
      grade.dispose();
      ink?.dispose();
      glass.dispose();
    },
  };
}
