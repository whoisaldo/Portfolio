// src/world/moon.js: the moon over the Contact shot.
//
// Two silhouettes sit on the rim of the disc above the city. The
// Contact camera is the only one looking south-east towards them.
//
// The painted still (design/night-city-garage/textures/moon.jpg) is still
// loaded here for the garage's monitor (src/world/garage.js).
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { worldMoonUrl } from "../data/world-assets.js";
import { INKS } from "../data/world-sky.js";
import { bitmapTexture, fallbackTexture } from "./pictures.js";

// The moon as it is drawn where the city is cel animation (uCel 1): one flat
// disc with the real one's seas on it in two flat tones, cut with a knife, a
// few craters, and a halo of two flat rings with hard edges. q is the moon's
// own frame, 1 at its limb; the colour, and how much of it, out to one and a
// fifth. The one over the Contact shot (below) and the one over the rest of
// the city (painted-sky.js) are this.
const flat = (c) => `vec3(${c.map((v) => v.toFixed(5)).join(", ")})`;
const at = (...v) => v.map((n) => n.toFixed(3)).join(", ");
// The seas as anyone knows them, x to the east, y to the north: where, how
// big, and how much taller than wide.
const SEAS = [
  [-0.27, 0.5, 0.31, 0.92], // Imbrium
  [-0.66, 0.27, 0.23, 1.5], // Procellarum
  [-0.56, -0.08, 0.22, 1.1],
  [-0.58, -0.41, 0.1, 1.1], // Humorum
  [-0.24, -0.33, 0.2, 0.85], // Nubium
  [0.25, 0.46, 0.2, 0.95], // Serenitatis
  [0.44, 0.15, 0.23, 0.85], // Tranquillitatis
  [0.68, -0.08, 0.13, 1.5], // Fecunditatis
  [0.5, -0.27, 0.09, 1.1], // Nectaris
  [0.78, 0.31, 0.085, 1.3], // Crisium, on its own
];
// Craters on the bright ground, a rim that is thick on its shaded side: where, how big.
const CRATERS = [
  [-0.12, -0.7, 0.066], // Tycho
  [0.1, -0.52, 0.036],
  [0.24, -0.76, 0.045],
  [-0.4, -0.72, 0.032],
  [0.42, -0.56, 0.05],
  [0.08, -0.06, 0.04],
  [0.55, 0.62, 0.036],
];
// And in the seas, as a torn spot of the bright ground.
const SPOTS = [
  [-0.33, 0.13, 0.05], // Copernicus
  [-0.62, 0.12, 0.03], // Kepler
  [-0.7, 0.38, 0.028], // Aristarchus
];
export const DRAWN_MOON = /* glsl */ `
  float moonHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  // Straight between its points, so what it bends has corners.
  float moonCut(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    return mix(mix(moonHash(i), moonHash(i + vec2(1.0, 0.0)), f.x), mix(moonHash(i + vec2(0.0, 1.0)), moonHash(i + 1.0), f.x), f.y) - 0.5;
  }
  float moonIn(float d) {
    return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0);
  }
  float moonSea(vec2 q, vec2 c, float r, float tall) {
    vec2 p = q - c;
    p.y /= tall;
    return length(p) - r;
  }
  float moonBite(vec2 q, vec2 c, float r) {
    return max(length(q - c) - r, r * 0.74 - length(q - c - vec2(0.15, -0.13) * r));
  }
  vec4 drawnMoon(vec2 q) {
    float r = length(q);
    vec2 bent = q + 0.2 * vec2(moonCut(q * 4.3 + 7.0), moonCut(q * 4.3 + 31.0)) + 0.09 * vec2(moonCut(q * 15.0 + 3.0), moonCut(q * 15.0 + 57.0));
    float sea = 1e3;
    ${SEAS.map(([x, y, s, t]) => `sea = min(sea, moonSea(bent, vec2(${at(x, y)}), ${at(s, t)}));`).join("\n    ")}
    float spot = 1e3;
    ${SPOTS.map(([x, y, s]) => `spot = min(spot, length(mix(q, bent, 0.4) - vec2(${at(x, y)})) - ${at(s)});`).join("\n    ")}
    float bite = 1e3;
    ${CRATERS.map(([x, y, s]) => `bite = min(bite, moonBite(q, vec2(${at(x, y)}), ${at(s)}));`).join("\n    ")}
    // The darker tone lies in the seas' own middles, further in on one side.
    float deep = sea + 0.085 + 0.16 * moonCut(q * 3.1 + 19.0);
    vec3 col = mix(${flat(INKS.moon)}, ${flat(INKS.marks)}, max(moonIn(max(sea, -spot)), moonIn(bite)));
    col = mix(col, ${flat(INKS.deep)}, moonIn(max(deep, 0.02 - spot)));
    float disc = moonIn(r - 1.0);
    float ring = moonIn(r - 1.07);
    col = mix(mix(${flat(INKS.halo[1])}, ${flat(INKS.halo[0])}, ring), col, disc);
    return vec4(col, moonIn(r - 1.2));
  }
`;

let pending = null;

export function preloadMoon() {
  if (!pending) {
    pending = bitmapTexture(worldMoonUrl, true, { priority: "low" }).catch(() => {
      pending = null;
      return fallbackTexture([8, 8, 12, 255]);
    });
  }
  return pending;
}

export function dressMoon(mesh, shared, { reflectLayer = 2 } = {}) {
  const drawn = shared.uCel?.value > 0;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...shared,
      uCenter: { value: new THREE.Vector3() },
      uRadius: { value: 0 },
      // How much of it is there, as it is drawn (painted-sky.js).
      uShow: { value: 1 },
    },
    // Square to the camera: a moon is round from anywhere, and a card that
    // only turned about its vertical was an oval to a camera looking up.
    vertexShader: /* glsl */ `
      uniform vec3 uCenter;
      uniform float uRadius;
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 w = uCenter + (right * (uv.x * 2.0 - 1.0) + up * (1.0 - uv.y * 2.0)) * uRadius;
        vWorld = w;
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${COMMON}
      ${DRAWN_MOON}
      uniform float uShow;
      varying vec2 vUv;
      varying vec3 vWorld;

      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
                   mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float s = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          s += a * vnoise(p);
          p = p * 2.03 + vec2(17.1, 3.7);
          a *= 0.5;
        }
        return s / 0.9375;
      }
      float box(vec2 p, vec2 b, float r) {
        vec2 d = abs(p) - b + r;
        return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
      }
      float smin(float a, float b, float k) {
        float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
        return mix(b, a, h) - k * h * (1.0 - h);
      }
      // One of the two, seated, from behind, in units of the moon's radius
      // with its seat at the origin and up away from the moon: hips as wide
      // as a seated body's, a back that widens into round, sloping
      // shoulders, a neck, a head, and the hair that tells them apart (his
      // stands up in spikes; hers is a bob, narrower than her shoulders).
      // A box of a back with a bar of shoulders on it read as a chimney pot.
      float figure(vec2 p, float spiky) {
        float d = (length((p - vec2(0.0, 0.01)) / vec2(0.029, 0.014)) - 1.0) * 0.014;
        d = smin(d, box(p - vec2(0.0, 0.03), vec2(0.021, 0.02), 0.01), 0.008);
        d = smin(d, (length((p - vec2(0.0, 0.051)) / vec2(0.029, 0.011)) - 1.0) * 0.011, 0.012);
        d = min(d, box(p - vec2(0.0, 0.064), vec2(0.0065, 0.008), 0.002));
        d = min(d, length(p - vec2(0.0, 0.08)) - 0.0135);
        if (spiky > 0.5) {
          for (int i = 0; i < 5; i++) {
            float a = (float(i) - 2.0) * 0.5;
            vec2 q = p - vec2(0.0, 0.084);
            vec2 tip = vec2(sin(a), cos(a)) * 0.024;
            float h = clamp(dot(q, tip) / dot(tip, tip), 0.0, 1.0);
            d = min(d, length(q - tip * h) - 0.006 * (1.0 - h));
          }
        } else {
          d = min(d, length(p - vec2(0.0, 0.081)) - 0.0145);
          d = min(d, box(p - vec2(0.0, 0.075), vec2(0.0165, 0.009), 0.006));
        }
        return d;
      }

      // The two of them on its upper rim (see main), q the moon's own frame.
      float pair(vec2 q) {
        float sil = 1e3;
        for (int k = 0; k < 2; k++) {
          float a = radians(k == 0 ? 102.0 : 93.0);
          vec2 seat = vec2(cos(a), sin(a)) * 0.955;
          float b = a + radians(k == 0 ? -8.0 : 8.0);
          vec2 up = vec2(cos(b), sin(b));
          vec2 side = vec2(up.y, -up.x);
          float size = k == 0 ? 2.5 : 2.2;
          vec2 local = vec2(dot(q - seat, side), dot(q - seat, up)) / size;
          sil = min(sil, figure(local, k == 0 ? 1.0 : 0.0) * size);
        }
        return sil;
      }

      void main() {
        // The card's v runs down the screen (see the vertex shader): up is
        // up here.
        vec2 p = vec2(vUv.x * 2.0 - 1.0, 1.0 - vUv.y * 2.0);
        float r = length(p);
        // The disc, 0.4 of the card (the rest is its glow), and the moon's
        // own frame on it.
        vec2 q = p / 0.4;
        if (uCel > 0.5) {
          vec4 moon = drawnMoon(q);
          float dark = moonIn(pair(q));
          gl_FragColor = vec4(mix(moon.rgb, ${flat(INKS.bands[5])}, dark), max(moon.a, dark) * uShow);
          return;
        }
        float rq = length(q);
        float aa = fwidth(rq);
        float disc = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, rq);

        // The surface: square cells as the intro's moon is built, each its
        // own grey; seas, darker, in broad soft shapes; a few craters, each
        // a darker floor and a bright rim; a bevel between cells while they
        // are big enough to show one.
        float cells = 60.0;
        vec2 cq = q * cells * 0.5;
        vec2 cid = floor(cq);
        vec2 cc = (cid + 0.5) / (cells * 0.5);
        float shade = mix(0.8, 1.0, hash12(cid));
        float seas = smoothstep(0.45, 0.7, vnoise(cc * 1.6 + 4.2) * 0.7 + vnoise(cc * 3.7 + 1.3) * 0.3);
        shade *= mix(1.0, 0.64, seas);
        for (int i = 0; i < 7; i++) {
          float fi = float(i);
          vec2 c = vec2(hash12(vec2(fi, 3.1)), hash12(vec2(fi, 7.9))) * 1.5 - 0.75;
          float rad = 0.07 + 0.12 * hash12(vec2(fi, 11.3));
          float dc = length(cc - c) / rad;
          shade *= 1.0 - 0.22 * (1.0 - smoothstep(0.7, 0.85, dc)) + 0.12 * smoothstep(0.8, 0.95, dc) * (1.0 - smoothstep(0.95, 1.15, dc));
        }
        vec2 f = fract(cq) - 0.5;
        float cellPx = fwidth(cq.x);
        shade *= mix(1.0, 0.86, smoothstep(0.43, 0.5, max(abs(f.x), abs(f.y))) * (1.0 - smoothstep(0.12, 0.3, cellPx)));
        // A sphere seen head-on, lit from the upper left: a gibbous moon,
        // darker toward its limb, its dark side a faint Earthshine blue.
        float z = sqrt(max(0.0, 1.0 - rq * rq));
        vec3 n = vec3(q, z);
        float lit = smoothstep(-0.1, 0.35, dot(n, normalize(vec3(-0.55, 0.42, 0.72))));
        float limb = mix(0.5, 1.0, sqrt(z));
        vec3 col = vec3(0.86, 0.9, 1.0) * shade * limb * (0.06 + 0.94 * lit) * 1.35;
        col += vec3(0.03, 0.05, 0.11) * (1.0 - lit);
        col *= disc;

        // The glow it throws into the haze, in the haze's own colour: a
        // bright ring close in and a wide faint one, gone by the card's edge.
        float out_ = max(r - 0.4, 0.0);
        float glow = (exp(-out_ * 9.0) * 0.8 + exp(-out_ * 3.2) * 0.3) * (1.0 - disc) * smoothstep(1.0, 0.6, r);
        col += mix(vec3(0.5, 0.55, 0.85), uHazeColor * 3.0, 0.5) * glow * 0.55 * (1.0 + 0.2 * uLevel);

        // The two of them on its upper rim, a little left of the top, him
        // taller, big enough to read as two people at a screen's width (at
        // the moon's own scale they were a few pixels of stubble). Each
        // leans toward the other, out of the rim's splay. Seated a little on
        // the near face, so their hips are dark against the moon and their
        // backs against its glow, with the moon's light catching their edges.
        float sil = pair(q);
        float saa = fwidth(sil);
        float body = 1.0 - smoothstep(-saa, saa, sil);
        // A pixel and a half outside them: wider, on a phone's coarser
        // pixels, it greyed their whole bodies.
        float rim = (1.0 - smoothstep(0.0, saa * 1.5, max(sil, 0.0))) * (1.0 - body);
        col = mix(col, vec3(0.006, 0.007, 0.012), body);
        col += vec3(0.5, 0.56, 0.75) * rim * 0.35 * smoothstep(0.9, 1.0, rq);

        // The sky's cloud deck (src/world/skyline.js) passes in front: thick
        // cloud hides the moon, thin cloud takes its light, silver at the
        // edges, though not over the two of them: over the glow that silver
        // greyed them to stubs.
        vec3 dir = normalize(vWorld - uCam);
        float tc = (520.0 - uCam.y) / max(dir.y, 0.02);
        vec3 pc = uCam + dir * tc;
        vec2 cl = (pc.xz + vec2(uTime * 3.2, uTime * 1.1)) / 380.0;
        float cn = fbm(cl + 0.9 * vec2(fbm(cl * 0.5 + 5.2), fbm(cl * 0.5 + 1.3)));
        float cover = smoothstep(0.42, 0.72, cn);
        float edge = smoothstep(0.35, 0.5, cn) * (1.0 - smoothstep(0.5, 0.72, cn));
        col = col * (1.0 - 0.8 * cover) + vec3(0.62, 0.64, 0.8) * edge * (disc * 0.5 + glow * 0.9) * 0.6 * (1.0 - body);

        col *= exp(-length(vWorld - uCam) * uFogDensity * 0.15);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: drawn ? THREE.NormalBlending : THREE.AdditiveBlending,
  });
  material.name = "moon";
  mesh.material = material;
  mesh.renderOrder = -5;
  mesh.layers.enable(reflectLayer);
  const inverse = new THREE.Matrix4();
  return {
    material,
    /** Where it hangs and how big, in world units (world-scene's resize). */
    place(center, radius) {
      // The card is twice the disc: the rest is its glow.
      radius *= 2;
      material.uniforms.uCenter.value.copy(center);
      material.uniforms.uRadius.value = radius;
      // Culled where the shader hangs it, not where the GLB left the card:
      // only the Contact shot looks that way, so every other frame, and
      // every mirror, skips it.
      mesh.updateWorldMatrix(true, false);
      const sphere = (mesh.geometry.boundingSphere ??= new THREE.Sphere());
      sphere.center.copy(center).applyMatrix4(inverse.copy(mesh.matrixWorld).invert());
      sphere.radius = (radius * Math.SQRT2) / mesh.matrixWorld.getMaxScaleOnAxis();
    },
    dispose() {
      material.dispose();
    },
  };
}
