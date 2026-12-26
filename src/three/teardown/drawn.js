// src/three/teardown/drawn.js: the S4 as the playground draws it, seen
// through the letters (plate.js).
//
// Over the page the car is the car. Where a letter opens on Night City it is
// a drawing, flat and nearly black with a few pale lines, and David and Lucy
// are in it, so the page's edge goes across the car as the reader goes in.
// The paint is the playground's own (CEL_CAR in src/world/car.js), and so are
// the lines and the two of them; what is different is the light, which is a
// sign now and then going by, and that nothing after this shader grades it,
// so it does that itself.
import * as THREE from "three";
import { createCarLines } from "../../world/car-lines.js";
import { RIDERS, createRiders } from "../../world/heroes-car.js";
import { CUT } from "../../front/cut.js";
import { createShade } from "./shade.js";

// Letters this near the one the page goes in by, in ems, can be behind the car.
const NEAR = 1.4;
const MOST = 72;

/** The letters round the way in, as their edges: x, y to x, y. */
export function edgesOf({ letters, focus }) {
  const near = letters.filter((points) => Math.min(...points.map(([x, y]) => Math.hypot(x - focus[0], (y - focus[1]) * 0.5))) < NEAR / 2);
  return near.flatMap((points) => points.map(([x, y], i) => [x, y, ...points[(i + 1) % points.length]]));
}

// 1 where the city shows, 0 where the page does.
const DOOR = /* glsl */ `
  uniform float uDoor; // 0 page, 1 city, and between the two the letters say
  uniform int uEdges;
  uniform vec4 uEdge[${MOST}];
  uniform vec4 uCut; // the way in, on the page in CSS pixels; and in ems
  uniform vec3 uPage; // an em in pixels, the page's height, device pixels to one
  float door() {
    if (uDoor <= 0.0 || uDoor >= 1.0) return uDoor;
    vec2 px = gl_FragCoord.xy / uPage.z;
    vec2 p = uCut.zw + (vec2(px.x, uPage.y - px.y) - uCut.xy) / uPage.x;
    float open = 0.0;
    for (int i = 0; i < uEdges; i++) {
      vec4 e = uEdge[i];
      if ((e.y > p.y) != (e.w > p.y) && p.x < (e.z - e.x) * (p.y - e.y) / (e.w - e.y) + e.x) open = 1.0 - open;
    }
    return open;
  }`;

// What the playground's tone map and grade make of a colour (landed in
// src/world/cel-paint.js), which its numbers are written for.
const LANDED = /* glsl */ `
  vec3 landed(vec3 c) {
    float low = min(c.r, min(c.g, c.b));
    c -= low < 0.08 ? low - 6.25 * low * low : 0.04;
    float peak = max(c.r, max(c.g, c.b));
    if (peak >= 0.76) {
      float top = 1.0 - 0.0576 / (peak - 0.52);
      c = mix(c * top / peak, vec3(top), 1.0 - 1.0 / (0.15 * (peak - top) + 1.0));
    }
    c = pow(max(c * 0.98, 0.0), vec3(1.0 / 2.2));
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    float mid = 1.0 - (l * 2.0 - 1.0) * (l * 2.0 - 1.0);
    c = mix(vec3(l), c, 1.0 + 0.3 * mid) + vec3(-0.008, 0.006, 0.016) * (1.0 - smoothstep(0.0, 0.42, l)) + vec3(0.024, 0.006, 0.004) * smoothstep(0.55, 1.0, l);
    c = mix(c, c * c * (3.0 - 2.0 * c), 0.35);
    vec3 lift = vec3(0.008, 0.012, 0.021);
    return clamp(max(lift + max(c, 0.0) * (1.0 - lift), 0.0), 0.0, 1.0);
  }`;

const paint = (kind) => /* glsl */ `
  vec3 drawnInk = vec3(0.0);
  float drawnOn = door();
  if (drawnOn > 0.0) {
    vec3 n = normalize(vCelN);
    vec3 cel = mix(vec3(0.0230, 0.0239, 0.0256), vec3(0.0370, 0.0335, 0.0455), step(0.12, dot(n, vec3(0.0, 0.8, -0.6))));
    // A sign going by, on what faces it, in its own colour.
    float by = step(0.3, n.x * uSign.y) * step(abs(vCelAt.z + 0.35 * vCelAt.y - uSign.x), 0.42) * uSign.z;
    cel = mix(cel, 0.02 + uSignHue * 0.16, by);
    // And across its back, only a glint of it.
    by = step(n.z, -0.35) * step(abs(vCelAt.x + 0.5 * (vCelAt.y - 0.8) - uSign.y * uSign.x * 0.42), 0.03) * uSign.z * step(0.5, vCelAt.y);
    cel = mix(cel, cel + uSignHue * 0.05, by);
    cel = mix(cel, vec3(0.1500, 0.1450, 0.1900), smoothstep(0.6, 0.65, min(diffuseColor.r, diffuseColor.b)));
    ${kind === "lens" ? `
    // Each lamp is one flat shape: red behind, pale in front.
    cel = vCelAt.z < 0.0 ? vec3(0.9987, 0.0614, 0.1100) : vec3(0.7800, 0.8200, 0.9500);` : kind === "glass" ? `
    float across = (abs(n.x) > 0.6 ? vCelAt.z + 0.35 : vCelAt.x) + 0.9 * (vCelAt.y - 1.15);
    cel = vec3(0.0225, 0.0232, 0.0250) + vec3(0.0420, 0.0440, 0.0600) * smoothstep(0.0, 0.006, across) * (1.0 - smoothstep(0.13, 0.136, across));
    // (The lens is lower here than the playground's, which would leave only
    // the tops of their heads over the boot.)
    if (uRiders.x > 0.0) cel = ridersOn(cel, (uToCar * vec4(cameraPosition, 1.0)).xyz - vec3(0.0, 0.1, 0.0), vCelAt - vec3(0.0, 0.1, 0.0));` : `
    #ifdef USE_MAP
    cel = mix(cel, vec3(0.9987, 0.0614, 0.1100), step(vCelAt.z, -2.05) * step(0.3, abs(vCelAt.x)) * step(0.71, vCelAt.y) * step(vCelAt.y, 0.92));
    #endif
    cel = mix(cel, vec3(0.1050, 0.0960, 0.1450), step(0.6, abs(vCelAt.x)) * step(abs(diffuseColor.g - 0.0648), 0.004) * step(vCelAt.y, 0.75));
    float lip = vCelAt.z + 2.364 - 0.37 * vCelAt.x * vCelAt.x;
    float boot = step(0.975, vCelAt.y) * step(lip, 0.1) * step(abs(vCelAt.x), 0.56 - 1.2 * (1.06 - vCelAt.y));
    float along = vCelAt.z + 0.45 * (vCelAt.y - 0.85);
    float shoulder = step(0.62, abs(vCelAt.x)) * step(0.846, vCelAt.y) * step(vCelAt.y, 0.9 - 0.03 * along) * step(-1.98, along) * step(along, 1.0);
    cel = mix(cel, vec3(0.0721, 0.0632, 0.0980), max(boot, shoulder));
    cel = mix(cel, vec3(0.0238, 0.0243, 0.0263), max(step(vCelAt.y, 0.42) * step(1.85, abs(vCelAt.z)), step(n.y, -0.7) * step(vCelAt.y, 0.45)));
    cel = mix(cel, vec3(0.0186, 0.0177, 0.0185), step(vCelAt.y, 0.27) * step(1.85, abs(vCelAt.z)));`}
    drawnInk = landed(cel);
  }
  #include <opaque_fragment>`;

const HUES = [0xff2f7d, 0x36d6ff, 0xffb02e, 0x9a6bff, 0x35ffb0].map((hex) => new THREE.Color(hex));
// How long there is from one sign to the next, driving, and how fast it goes
// by, in ms and metres a ms.
const EVERY = 1150;
const PASSING = 0.0135;

// Where the city shows, for everything that is drawn in it and real out of
// it: the car, its lines and its shadow.
const createDoor = () => ({
  uDoor: { value: 0 },
  uEdges: { value: 0 },
  uEdge: { value: Array.from({ length: MOST }, () => new THREE.Vector4()) },
  uCut: { value: new THREE.Vector4() },
  uPage: { value: new THREE.Vector3(1, 1, 1) },
});

/**
 * `group` is what the S4 is moved by, and `worn` its meshes, each `{ mesh,
 * paint }`: `paint(more)` makes the material the mesh has with `more` in its
 * shader (finish.js). The car has those on only while the city is up, so
 * the rest of the page neither draws with them nor waits for them. `onPaint`
 * is told of each.
 */
export function createDrawn(group, worn, onPaint) {
  const riders = createRiders();
  const door = createDoor();
  const uniforms = {
    ...door,
    uToCar: { value: new THREE.Matrix4() },
    uSign: { value: new THREE.Vector3() },
    uSignHue: { value: new THREE.Color() },
    uRiders: riders.uniform,
  };
  const change = (kind) => (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform mat4 uToCar;\nvarying vec3 vCelAt;\nvarying vec3 vCelN;")
      .replace("#include <project_vertex>", `#include <project_vertex>
        vCelAt = (uToCar * modelMatrix * vec4(transformed, 1.0)).xyz;
        vCelN = mat3(uToCar) * mat3(modelMatrix) * objectNormal;`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
          uniform mat4 uToCar; uniform vec3 uSign; uniform vec3 uSignHue; varying vec3 vCelAt; varying vec3 vCelN;
          ${DOOR}${LANDED}${kind === "glass" ? RIDERS : ""}`)
      .replace("#include <opaque_fragment>", paint(kind))
      .replace("#include <colorspace_fragment>", "#include <colorspace_fragment>\n  gl_FragColor = mix(gl_FragColor, vec4(drawnInk, 1.0), drawnOn);");
  };
  const kinds = Object.fromEntries(["glass", "lens", "body"].map((kind) => [kind, { key: `drawn:${kind}`, change: change(kind) }]));
  const twins = new Map();
  for (const { mesh, paint: like } of worn) {
    const { material } = mesh;
    if (!twins.has(material)) {
      const twin = like(kinds[/tinted_glass/.test(material.name) ? "glass" : /clear_lamp_lenses/.test(material.name) ? "lens" : "body"]);
      twins.set(material, twin);
      onPaint(material, twin);
    }
  }
  const shade = createShade([0.92, 2.36], {
    uniforms: door,
    declare: DRAWN_SHADE,
    paint: "if (door() > 0.5) { gl_FragColor = drawnShade(vAt); gl_FragColor.a *= step(0.5, uAlpha); return; }",
  });
  shade.mesh.visible = false;
  const lines = createCarLines({ value: 0 });
  // (#8f88bd, which is what the playground's come out as.)
  lines.paint([0.561, 0.533, 0.741]);
  const stroke = lines.mesh.material;
  Object.assign(stroke.uniforms, uniforms);
  stroke.fragmentShader = stroke.fragmentShader.replace("void main() {", `${DOOR}\n      void main() {\n        if (door() < 0.5) discard;`);
  lines.mesh.visible = false;
  group.add(lines.mesh);

  let on = false;
  const own = worn.map(({ mesh }) => [mesh, mesh.material]);
  const wear = (drawn) => {
    if (on === drawn) return;
    on = drawn;
    for (const [mesh, material] of own) mesh.material = drawn ? twins.get(material) : material;
  };

  let lettered = null;
  let last = 0;
  return {
    shade,
    /** Its programs built, and then each drawn once, a frame each
     *  (prepare.js), while the car has its own paint on. */
    async compile(compiled) {
      wear(true);
      const done = [compiled(group), compiled(shade.mesh)];
      wear(false);
      await Promise.all(done);
    },
    async rehearse(once) {
      const seen = new Set();
      for (const [mesh, material] of own) {
        const twin = twins.get(material);
        if (seen.has(twin)) continue;
        seen.add(twin);
        await once(mesh, twin);
      }
      await once(lines.mesh);
      await once(shade.mesh);
    },
    /** `cut` is where the way in is on the page (plate.js), 0 to 1 of the way
     *  through it, or null; `whole`, that every piece of the car is on it. */
    set({ cut, on: here, whole, driven, now, yaw, height, ratio }) {
      wear(here);
      uniforms.uDoor.value = !here ? 0 : cut ? 0.5 : 1;
      lines.mesh.visible = here && whole;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      riders.frame(dt, here ? { heading: yaw, v: 15 } : null);
      if (!here) return;
      uniforms.uToCar.value.copy(group.matrixWorld).invert();
      const k = Math.floor(driven / EVERY);
      const into = driven - k * EVERY;
      const z = 3.2 - into * PASSING;
      uniforms.uSign.value.set(z, k % 2 ? 1 : -1, z > -3.4 ? 1 : 0);
      uniforms.uSignHue.value.copy(HUES[k % HUES.length]);
      if (!cut) return;
      if (lettered !== cut.name) {
        lettered = cut.name;
        const edges = edgesOf(CUT[cut.name]).slice(0, MOST);
        edges.forEach((edge, i) => uniforms.uEdge.value[i].set(...edge));
        uniforms.uEdges.value = edges.length;
      }
      uniforms.uCut.value.set(cut.x, cut.y, cut.focus[0], cut.focus[1]);
      uniforms.uPage.value.set(cut.em, height, ratio);
    },
    dispose() {
      lines.dispose();
      shade.dispose();
      for (const twin of twins.values()) twin.dispose();
    },
  };
}

/** What a drawn car leaves on a drawn road: one black shape under it, its
 *  back end where the brush ran out, and its tail lamps as two flat bars.
 *  For the fragment shader of the shadow (scene.js), in the car's metres. */
const DRAWN_SHADE = /* glsl */ `
  ${DOOR}
  float dry(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float waver(float t) { float f = fract(t); return mix(dry(floor(t)), dry(floor(t) + 1.0), f * f * (3.0 - 2.0 * f)); }
  vec4 drawnShade(vec2 at) {
    // (The shadow's sheet lies with its top to the back.)
    at.y = -at.y;
    // Strokes across the car, each as long as the brush had paint for.
    float side = 0.98 + 0.05 * waver(at.y * 1.3 + 7.0);
    float lane = floor(at.x * 11.0);
    float back = 1.92 + 0.34 * dry(lane + 3.0) + 0.12 * waver(at.x * 40.0);
    float under = step(abs(at.x), side) * step(-back, at.y) * step(at.y, 2.45);
    float bar = floor((abs(at.x) - 0.3) / 0.11);
    float lamp = step(0.3, abs(at.x)) * step(abs(at.x), 0.86) * step(at.y, -1.8) * step(-2.7 - 1.7 * dry(bar + 11.0 + step(0.0, at.x) * 5.0), at.y);
    vec3 red = mix(vec3(0.43, 0.03, 0.17), vec3(0.78, 0.07, 0.24), step(0.55, dry(bar * 3.0 + 2.0)));
    return vec4(mix(vec3(0.02, 0.024, 0.051), red, lamp * (1.0 - under)), max(under, lamp * 0.9));
  }`;
