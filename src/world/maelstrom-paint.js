// src/world/maelstrom-paint.js: what is drawn on Talia Yang and on Maelstrom
// (the figures' shader, crew.js): her eyes, the plates of her mask with the
// crack of red and yellow down one side, the seams of her legs; and the rings
// in every red lens the gang has for an eye.
import { pot } from "./cel-paint.js";

const ink = (hex) => `vec3(${pot(hex).map((v) => v.toFixed(5)).join(", ")})`;

export const MAELSTROM_FACES = /* glsl */ `
  // Talia: teal eyes with a slit in each, long at the corner; a plate of
  // lavender let into her brow; tired lines under.
  vec3 taliaFace(vec3 col, vec2 p, float lit, float open) {
    vec2 m = vec2(abs(p.x), p.y);
    col = mix(col, ${ink("#a5606a")}, in_(0.132 - 0.05 * m.x - p.y) * step(0.128, p.y));
    vec2 q = vec2(m.x - 0.034, p.y - 0.1065);
    vec2 r = vec2(0.0192, 0.0112);
    col = eye(col, q, r, 0.16, open, 0.0029, ${ink("#58d3cf")}, ${ink("#f3f6f8")}, ${ink("#b3b8d2")});
    if (open > 0.5) {
      vec2 e = q - vec2(-0.0012, 0.0006 + 0.16 * q.x);
      float in_eye = oval(vec2(q.x, q.y - 0.16 * q.x), r);
      float iris = max(oval(e, vec2(0.0081, 0.0112)), in_eye);
      col = mix(col, ${ink("#2b7f8f")}, in_(max(iris, e.y - 0.001) ) * step(0.0015, abs(e.y)) * step(e.y, 0.0));
      col = mix(col, ${ink("#7fe8df")}, in_(max(oval(e + vec2(0.0, 0.0035), vec2(0.0058, 0.005)), in_eye)));
      col = line_(col, max(oval(e, vec2(0.0017, 0.0085)), in_eye));
      col = mix(col, ${ink("#ffffff")}, in_(max(oval(e - vec2(0.003, 0.0042), vec2(0.002, 0.0026)), in_eye)));
    }
    col = line_(col, stroke(m, vec2(0.016, 0.1265), vec2(0.057, 0.1375), 0.0016));
    col = line_(col, stroke(m, vec2(0.022, 0.0915), vec2(0.046, 0.0935), 0.0006));
    // (Her right temple, seen on the left.)
    vec2 b = p - vec2(0.047, 0.163);
    float plate = max(abs(b.x) * 0.9 + abs(b.y) * 0.5 - 0.0165, abs(b.y) - 0.0195);
    col = line_(col, plate - 0.0012);
    return mix(col, mix(${ink("#5f5890")}, ${ink("#b1add8")}, lit), in_(plate));
  }
  vec3 taliaMask(vec3 col, vec3 h, float lit) {
    vec2 p = h.xy;
    vec2 m = vec2(abs(p.x), p.y);
    // Its plates.
    float cut = min(stroke(m, vec2(0.0, 0.052), vec2(0.03, 0.066), 0.0011), stroke(m, vec2(0.03, 0.066), vec2(0.07, 0.058), 0.0011));
    cut = min(cut, min(stroke(m, vec2(0.018, 0.03), vec2(0.05, 0.012), 0.0011), stroke(m, vec2(0.018, 0.03), vec2(0.03, 0.066), 0.0011)));
    cut = min(cut, stroke(m, vec2(0.0, 0.012), vec2(0.018, 0.03), 0.0011));
    col = mix(col, ${ink("#0b0a12")}, in_(cut));
    // The crack on her left cheek: red, yellow along its edge.
    float jag = (abs(fract(p.y * 34.0) - 0.5) - 0.25) * 0.02;
    float side = p.x - 0.062 + (0.075 - p.y) * 0.42 + jag;
    float crack = max(-side, p.y - 0.086);
    if (h.z > -0.02) {
      col = mix(col, ${ink("#ffd23a")}, in_(crack - 0.0035));
      col = mix(col, mix(${ink("#8f1626")}, ${ink("#e2303a")}, lit), in_(crack));
    }
    return col;
  }
  // The seams of the dark plate everywhere else on her.
  vec3 taliaPlate(vec3 col, vec3 b) {
    float x = abs(b.x);
    float cut = min(abs(b.y - 0.9 + x * 0.5) - 0.0013, min(abs(b.y - 0.585 - x * 0.3) - 0.0013, abs(b.y - 0.425 + x * 0.2) - 0.0013));
    cut = min(cut, min(abs(b.y - 1.05 - x * 0.4) - 0.0012, abs(b.y - 0.2) - 0.0012));
    col = line_(col, cut);
    return mix(col, ${ink("#e0323e")}, in_(max(abs(x - 0.105) - 0.0022, abs(b.y - 0.66) - 0.03)) * step(0.0, b.z));
  }
  // A lens: a bright ring round a dark one round a hot middle.
  vec3 optic(vec3 col, vec3 h, bool plain) {
    if (plain) return mix(col, ${ink("#ff7a5a")}, 0.35 + 0.35 * sin(uTime * 3.0));
    float r = length(vFold) ;
    float pulse = 0.5 + 0.5 * sin(uTime * 2.2 + h.x * 90.0 + h.y * 60.0);
    return mix(col, ${ink("#ff9a78")}, 0.45 * pulse) * (0.9 + 0.1 * r);
  }
`;
