// src/world/inside/night-view.js: what there is outside the top of Arasaka Tower:
// Night City from above it, every lamp of it, and the Moon, as big as it is when
// it is all one can look at. GLSL `view_(d, fall)`: what is seen that way; `fall`,
// how far down one has come (metres), for whoever is (fall.js).
import { ink } from "./kit.js";
import { MOON_T } from "./tower-places.js";

const l = Math.hypot(...MOON_T);
export const MOON_WAY = MOON_T.map((v) => v / l);
const way = (v) => { const m = Math.hypot(...v); return `vec3(${v.map((c) => (c / m).toFixed(4)).join(", ")})`; };
/** `big`: the Moon's half width, radians; `at`: where it is drawn, if not where its
 *  light comes from. */
export const NIGHT_VIEW = (big = 0.21, at = MOON_T) => /* glsl */ `
  // The Moon's own face: seas, and rays out of one hole. (q: 1 at its edge.)
  vec3 moon_(vec2 q) {
    float s = noise(q * 2.1 + 4.0) * 0.55 + noise(q * 5.3 + 1.0) * 0.3 + noise(q * 13.0) * 0.15;
    vec3 c = mix(${ink("#e4f4f6")}, ${ink("#a9ccd6")}, in_(s - 0.46));
    c = mix(c, ${ink("#83aebd")}, in_(s - 0.37));
    c = mix(c, ${ink("#ffffff")}, in_(0.63 - s));
    vec2 t = q - vec2(0.18, -0.62);
    float a = atan(t.y, t.x);
    c = mix(c, ${ink("#ffffff")}, in_(length(t) - 0.075) + in_(abs(fract(a * 1.75) - 0.5) - 0.06 + 0.1 * length(t)) * step(length(t), 0.75) * 0.6);
    for (int i = 0; i < 9; i++) {
      vec2 o = (vec2(hash12(vec2(float(i), 1.0)), hash12(vec2(float(i), 2.0))) - 0.5) * 1.5;
      float r = 0.03 + 0.08 * hash12(vec2(float(i), 3.0));
      float d = length(q - o) - r;
      c = mix(c, ${ink("#9cc3cf")}, in_(d));
      c = mix(c, ${ink("#ffffff")}, in_(abs(d) - 0.008) * step(0.0, dot(q - o, vec2(-0.6, 0.8))));
    }
    return c;
  }
  vec3 view_(vec3 d, float fall) {
    const vec3 M_ = ${way(at)};
    fall = 90.0 * (1.0 - exp(-fall / 260.0)); // (it comes, and is never there)
    float a = atan(d.x, -d.z);
    float y = d.y;
    float py = max(fwidth(y), 1e-5);
    vec3 c = mix(${ink("#2f9490")}, ${ink("#12525e")}, smoothstep(-0.02, 0.1, y));
    c = mix(c, ${ink("#0a2c40")}, smoothstep(0.08, 0.3, y));
    c = mix(c, ${ink("#030b1a")}, smoothstep(0.28, 0.85, y));
    // Stars, few.
    vec2 g = vec2(a * 34.0, y * 40.0);
    vec2 h = floor(g);
    float st = hash12(h + 3.0);
    c = mix(c, ${ink("#cfeef4")}, in_(length(fract(g) - 0.5 - 0.3 * (vec2(hash12(h + 5.0), hash12(h + 8.0)) - 0.5)) - 0.05 * st) * step(0.93, st) * step(0.2, y));
    // The Moon, and its light in the air, in steps.
    float s = acos(clamp(dot(d, M_), -1.0, 1.0));
    const float R_ = ${big.toFixed(3)};
    c = mix(c, ${ink("#1a6a78")}, in_(s - R_ * 2.3 + 0.03 * noise(vec2(a * 5.0, y * 5.0))) * 0.55);
    c = mix(c, ${ink("#3f9fa4")}, in_(s - R_ * 1.5 + 0.02 * noise(vec2(a * 9.0, y * 9.0 + 3.0))) * 0.55);
    vec3 e1 = normalize(cross(M_, vec3(0.0, 1.0, 0.0)));
    vec3 e2 = cross(e1, M_);
    vec2 q = vec2(dot(d, e1), dot(d, e2)) / sin(R_);
    float disc = in_(s - R_); // (told out here: at the edge of an if there is no telling)
    if (s < R_ * 1.1) c = mix(c, moon_(q), disc);
    // Cloud over the foot of it.
    vec2 u = vec2(a * 2.4 + uClock * 0.006, y * 13.0);
    float cl = noise(u) * 0.55 + noise(u * 2.3 + 3.0) * 0.3 + noise(u * 5.9) * 0.15;
    float band = smoothstep(0.02, 0.09, y) * (1.0 - smoothstep(0.16, 0.36, y)) ;
    c = mix(c, mix(${ink("#0f4654")}, ${ink("#8fc6cf")}, disc), in_(0.6 - cl * band - 0.05) * mix(0.92, 0.6, disc));
    c = mix(c, ${ink("#7fd0cc")}, in_(abs(0.6 - cl * band - 0.05) - 0.006) * 0.7);
    // The city: four rows of it, the nearer the lower one looks down on them; and
    // as one falls, up they come.
    for (int i = 0; i < 4; i++) {
      float f = float(i);
      float w = i == 0 ? 30.0 : i == 1 ? 19.0 : i == 2 ? 11.0 : 6.0;
      float x = a * w + f * 0.37;
      float b = floor(x);
      float r = hash12(vec2(b, 7.0 + f));
      float r2 = hash12(vec2(b, 17.0 + f));
      float up_ = fall * (0.0004 + 0.0011 * f);
      float tall = (i == 0 ? 0.012 : i == 1 ? -0.035 : i == 2 ? -0.12 : -0.3) + up_ + (0.03 + 0.055 * f) * r * r * (r2 > 0.8 ? 1.8 : 1.0);
      float in_b = clamp(0.5 - (y - tall) / py, 0.0, 1.0);
      vec3 body = i == 0 ? ${ink("#1c6a70")} : i == 1 ? ${ink("#0f4450")} : i == 2 ? ${ink("#0a2834")} : ${ink("#061722")};
      body = mix(body, body * 0.66, step(0.5 + 0.2 * r2, fract(x)));
      // Lamps in it, by the floor.
      vec2 n = vec2(fract(x) * (5.0 + 3.0 * f), (y - tall) * (170.0 - 34.0 * f));
      vec2 id = floor(n) + vec2(b * 31.0, f * 91.0);
      float is = step(0.72 - 0.05 * f, hash12(id)) * step(0.12, fract(n.x)) * step(fract(n.x), 0.8) * step(0.25, fract(n.y));
      float k_ = hash12(id + 5.0);
      vec3 lamp_ = k_ < 0.5 ? ${ink("#7ff0e0")} : k_ < 0.76 ? ${ink("#ffd27a")} : k_ < 0.9 ? ${ink("#ff5f8f")} : ${ink("#ffffff")};
      float seen = 1.0 - smoothstep(0.25, 0.75, fwidth(n.x) + fwidth(n.y));
      body = mix(body, lamp_ * 0.9, is * mix(0.22, 1.0, seen) * step(n.y, -1.0));
      // One in seven has its name on it, and a light on its roof.
      if (r2 > 0.86) body = mix(body, k_ < 0.0 ? lamp_ : (r > 0.5 ? ${ink("#ff3f6a")} : ${ink("#3ff0ff")}), step(abs(fract(x) - 0.5), 0.13) * step(abs((y - tall) * (30.0 - 5.0 * f) + 1.6), 1.1));
      c = mix(c, body, in_b);
    }
    // Straight down: streets, and what goes along them.
    if (y < -0.3) {
      vec2 p2 = d.xz / max(-y, 0.05) * (3.0 + fall * 0.004);
      vec2 g2 = abs(fract(p2) - 0.5);
      float road = min(g2.x, g2.y);
      float go = fract(p2.x * 6.0 + p2.y * 6.0 + uClock * 0.4 * (g2.x < g2.y ? 1.0 : -1.0));
      vec3 dn = mix(${ink("#04101a")}, ${ink("#0c3040")}, step(0.5, hash12(floor(p2 * 5.0))));
      dn = mix(dn, mix(${ink("#ffb04a")}, ${ink("#ff4a5a")}, step(0.5, fract(p2.x + p2.y))), in_(road - 0.02) * step(0.4, go));
      dn = mix(dn, ${ink("#6fe0d8")}, step(0.86, hash12(floor(p2 * 22.0))) * step(0.06, road) * 0.8);
      c = mix(c, dn, smoothstep(0.3, 0.55, -y));
    }
    return c;
  }
`;
