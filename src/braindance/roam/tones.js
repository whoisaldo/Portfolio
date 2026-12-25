// src/braindance/roam/tones.js: the picture in a few flat values.
//
// What the Sandevistan does to the city (sandevistan.js) it does to whoever is
// fought in it too, and they are drawn after the city is finished
// (world/brawlers.js): so the values, and the circle they run out in, are
// here, and both read the same ones. A fight has two of its own besides: the
// last blow of it, and the player down.
import * as THREE from "three";

// The six values, dark to light, as they are on screen, and where the
// picture's brightness (0..1, as the eye has it) goes from each to the next.
export const GREENS = ["#010a02", "#04330f", "#0a6b32", "#1fcf6a", "#1ff3a8", "#7dffd8"];
export const STEPS = [0.2, 0.36, 0.52, 0.7, 0.9];
/** `all`: nobody keeps their own colours in it, the player's hands neither;
 *  whoever is in it is all the one, and `by` what light the city is the other
 *  up to what brightness: a day street would be one sheet of red. (`won`, a
 *  job at the wheel: every step of it is the light's.) */
export const PAINTS = {
  slow: { of: GREENS, at: STEPS, all: 0 },
  last: { of: ["#0b0d24", "#0b0d24", "#ff3a2a", "#ff3a2a", "#ff3a2a", "#ff3a2a"], at: [0.1, 0.46, 1.1, 1.2, 1.3], all: 1, by: { night: 0.46, dusk: 0.62, day: 0.86 } },
  down: { of: ["#0b0d24", "#0b0d24", "#7a0f24", "#7a0f24", "#7a0f24", "#7a0f24"], at: [0.1, 0.4, 1.1, 1.2, 1.3], all: 1, by: { night: 0.4, dusk: 0.56, day: 0.8 } },
  won: { of: ["#170a3a", "#3b1280", "#7a1fc0", "#e0218a", "#ff5fa8", "#ffc4e0"], at: STEPS, all: 0, by: { night: [0.1, 0.2, 0.36, 0.62, 0.86], dusk: [0.2, 0.4, 0.58, 0.76, 0.92], day: [0.36, 0.6, 0.8, 0.93, 0.98] } },
};
for (const p of Object.values(PAINTS)) p.colours = p.of.map((c) => new THREE.Color(c));

const u = (value) => new THREE.Uniform(value);
/** Where the circle is from (0..1 of the frame), how far it reaches (in
 *  heights of it; under 0 nowhere), and what is in it. */
export const tone = {
  uFrom: u(new THREE.Vector2(0.5, 0.4)),
  uReach: u(-1),
  uFade: u(1),
  uGreens: u(PAINTS.slow.colours),
  uSteps: u(PAINTS.slow.at),
  uAll: u(0),
};
export function paint(name, light) {
  const p = PAINTS[name];
  const by = p.by?.[light] ?? p.by?.night;
  if (Array.isArray(by)) p.at = by;
  else if (by) p.at[1] = by;
  tone.uGreens.value = p.colours;
  tone.uSteps.value = p.at;
  tone.uAll.value = p.all;
}

export const TONED = /* glsl */ `
  uniform vec2 uFrom;
  uniform float uReach;
  uniform float uFade;
  uniform vec3 uGreens[${GREENS.length}];
  uniform float uSteps[${STEPS.length}];
  float bright(vec3 c) { return pow(clamp(dot(min(c, 2.0), vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0), 1.0 / 2.2); }
  vec3 toned(float l) {
    vec3 green = uGreens[0];
    for (int i = 0; i < ${STEPS.length}; i++) green = mix(green, uGreens[i + 1], smoothstep(uSteps[i] - 0.012, uSteps[i] + 0.012, l));
    return green;
  }
  // How far inside its edge, in pixels of a picture \`size\` large.
  float within(vec2 uv, vec2 size) { return (uReach - length((uv - uFrom) * vec2(size.x / size.y, 1.0))) * size.y; }`;
