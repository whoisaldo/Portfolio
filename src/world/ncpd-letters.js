// src/world/ncpd-letters.js: NCPD, as the show letters it on a car: square
// capitals with their corners cut. How far a point is from their strokes, in
// letter heights, the word centred on nothing and 3.08 wide: for the cruisers
// at the post (ncpd.js), the ones in the traffic (traffic-cel.js) and the
// backs of the officers' vests (crew.js).
export const NCPD_GLSL = /* glsl */ `
  float ncpdStroke(vec2 p, vec2 a, vec2 b) {
    vec2 d = b - a;
    return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0));
  }
  float ncpd(vec2 p) {
    p.x += 1.54;
    float i = clamp(floor(p.x / 0.82 + 0.12), 0.0, 3.0);
    vec2 q = vec2(p.x - i * 0.82, p.y + 0.5);
    const float L = 0.085, R = 0.535, B = 0.085, T = 0.915, M = 0.4;
    float d;
    if (i < 0.5) {
      d = min(ncpdStroke(q, vec2(L, B), vec2(L, T)), min(ncpdStroke(q, vec2(L, T), vec2(R, B)), ncpdStroke(q, vec2(R, B), vec2(R, T))));
    } else if (i < 1.5) {
      d = min(ncpdStroke(q, vec2(R, T), vec2(0.22, T)), ncpdStroke(q, vec2(0.22, T), vec2(L, 0.78)));
      d = min(d, min(ncpdStroke(q, vec2(L, 0.78), vec2(L, 0.22)), ncpdStroke(q, vec2(L, 0.22), vec2(0.22, B))));
      d = min(d, ncpdStroke(q, vec2(0.22, B), vec2(R, B)));
    } else {
      // P and D: one bowl, to the middle or to the foot.
      float foot = i < 2.5 ? 0.43 : B;
      d = min(ncpdStroke(q, vec2(L, B), vec2(L, T)), ncpdStroke(q, vec2(L, T), vec2(M, T)));
      d = min(d, min(ncpdStroke(q, vec2(M, T), vec2(R, 0.78)), ncpdStroke(q, vec2(R, 0.78), vec2(R, foot + 0.135))));
      d = min(d, min(ncpdStroke(q, vec2(R, foot + 0.135), vec2(M, foot)), ncpdStroke(q, vec2(M, foot), vec2(L, foot))));
    }
    return d - 0.085;
  }
  // How much of a pixel at \`p\` they cover; nothing once they are too far off
  // to be letters.
  float ncpdInk(vec2 p) {
    float aa = max(fwidth(p.x), fwidth(p.y)) + 1e-5;
    if (abs(p.x) > 1.62 || abs(p.y) > 0.58 || aa > 0.5) return 0.0;
    return clamp(0.5 - ncpd(p) / aa, 0.0, 1.0) * (1.0 - smoothstep(0.3, 0.5, aa));
  }
`;
