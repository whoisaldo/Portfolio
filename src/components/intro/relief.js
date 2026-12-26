// The paintings, with their depth. Each has a small picture of how near every
// part of it is and which way it faces (assets/Intro/depth, made by
// scripts/bake-relief.py), and this draws it as the lens would see it from a
// little to one side, or nearer: what is close moves more, and covers what is
// behind it. The light in a shot falls on the shapes too, in one hard step,
// the way a cel is painted.
//
// One small WebGL canvas for all of them, drawn into the film's own. Without
// it (no WebGL2, or a picture still on its way) a shot gets its flat painting.
// (On the title screen it has one to itself, on the page: poster.js.)
const SIZE = [1774, 1254];

const VERTEX = `#version 300 es
in vec2 at;
out vec2 vAt;
void main() { vAt = vec2(at.x, 1.0 - at.y); gl_Position = vec4(at * 2.0 - 1.0, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt;
out vec4 paint;
uniform sampler2D uArt;
uniform sampler2D uNear;
uniform vec4 uCell;    // the drawing's part of its sheet: corner, size
uniform float uAspect; // that part's width over its height
uniform vec4 uMove;    // to the side, up, nearer; and the depth that holds still
uniform vec3 uCentre;  // what the lens goes towards; and how much nearer all of it is
uniform vec4 uLamp;    // a light: where on the drawing, how near, how strong
uniform vec3 uLampInk;
uniform float uStep;   // how squarely a face must meet it to be lit
uniform vec4 uBand;    // a bar of that light crossing: its place, width, lean; 0 wide for none
uniform vec4 uShade;   // what the rest is multiplied by, and how far
uniform vec4 uFar;     // a second light, on whatever faces it: as uLamp
uniform vec4 uFarInk;  // its colour, and its step
uniform vec4 uFall;    // down a shaft: how far, how blurred; 1 for a shaft
uniform float uRoom;   // room round a cut-out, for what comes nearer than its own frame
uniform float uAlive;  // the title's street: its seconds; under 0 for none

// (Three grey pictures side by side: near, across, up.)
float third(vec2 p, float n) {
  vec2 at = uCell.xy + clamp(p, 0.003, 0.997) * uCell.zw;
  return texture(uNear, vec2((clamp(at.x, 0.002, 0.998) + n) / 3.0, at.y)).r;
}
float near(vec2 p) { return third(p, 0.0); }
vec4 art(vec2 p) {
  vec4 c = texture(uArt, uCell.xy + clamp(p, 0.001, 0.999) * uCell.zw);
  return uRoom > 0.0 && (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) ? vec4(0.0) : c;
}
vec2 from(vec2 p, float z) {
  float d = z - uMove.w;
  return (p - uCentre.xy) / (uCentre.z * (1.0 + uMove.z * d)) + uCentre.xy - uMove.xy * d;
}

vec4 shaft(vec2 p) {
  // The same walls over and over, each time nearer: two copies of them, the
  // one that has gone by fading into the next.
  float k = fract(uFall.x);
  float a = pow(1.8, k), b = a * 1.8;
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 9; i++) {
    float blur = 1.0 - uFall.y * float(i) / 9.0;
    vec2 q = (p - uCentre.xy) * blur;
    sum += mix(art(uCentre.xy + q / b), art(uCentre.xy + q / a), smoothstep(0.0, 1.0, k));
  }
  return sum / 9.0;
}

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
/** The street under the title: the wet road runs, their hair and the hem of a
 *  jacket lift, a board's picture slips; and where the drawing is read. */
vec2 street(vec2 q, float up) {
  float t = uAlive;
  float wet = smoothstep(0.835, 0.87, q.y) * smoothstep(-0.55, -0.75, up);
  q.x += wet * (sin(q.y * 310.0 - t * 2.6) * 0.0011 + sin(q.y * 127.0 + t * 1.7) * 0.0009);
  for (int i = 0; i < 2; i++) {
    vec2 head = i == 0 ? vec2(0.713, 0.338) : vec2(0.785, 0.372);
    vec2 away = (q - head) * vec2(uAspect, 1.0) / vec2(0.05, 0.062);
    float hair = smoothstep(1.0, 0.35, length(away)) * smoothstep(0.35, -0.6, i == 0 ? away.y : -abs(away.x) + 0.45);
    q.x += hair * (sin(t * 3.1 + q.y * 90.0) * 0.0009 + sin(t * 1.3 + 2.0) * 0.0011);
  }
  for (int i = 0; i < 2; i++) {
    vec4 board = i == 0 ? vec4(0.532, 0.277, 0.565, 0.49) : vec4(0.918, 0.268, 0.957, 0.462);
    if (q.x < board.x || q.x > board.z || q.y < board.y || q.y > board.w) continue;
    float slip = step(fract(t / 6.7 + float(i) * 0.43), 0.045);
    q.x = clamp(q.x + slip * (hash(vec2(floor(q.y * 150.0), floor(t * 14.0))) - 0.5) * 0.02, board.x, board.z);
  }
  return q;
}

void main() {
  if (uFall.z > 0.5) { paint = shaft(vAt); return; }
  // From the lens inwards until something is met.
  float z = 1.0, last = 1.0;
  vec2 seen = vAt * (1.0 + 2.0 * uRoom) - uRoom;
  vec2 q = from(seen, z);
  float over = near(q) - z, was = over;
  for (int i = 0; i < 28 && over < 0.0; i++) {
    last = z;
    was = over;
    z -= 1.0 / 28.0;
    q = from(seen, z);
    over = near(q) - z;
  }
  z = mix(last, z, clamp(was / min(was - over, -1e-4), 0.0, 1.0));
  q = from(seen, max(z, 0.0));
  vec2 side = vec2(third(q, 1.0), third(q, 2.0)) * 2.0 - 1.0;
  vec4 c = art(uAlive < 0.0 ? q : street(q, side.y));
  float solid = 1.0;
  if (uAlive >= 0.0) {
    // Only what is near is lit, and none of the night round its outline (what
    // is near is a little fat in uNear, for its ink).
    const float e = 0.0075;
    solid = smoothstep(0.17, 0.21, min(min(near(q + vec2(e, 0.0)), near(q - vec2(e, 0.0))), min(near(q + vec2(0.0, e * uAspect)), near(q - vec2(0.0, e * uAspect)))));
    // Somebody goes home, somebody comes in.
    vec2 room = floor(q * vec2(150.0, 105.0));
    if (z < 0.2 && hash(room + floor(uAlive * 0.16 + hash(room + 7.0) * 9.0)) < 0.13) c.rgb *= mix(1.0, 0.2, smoothstep(0.08, 0.25, min(c.r, c.g) - c.b));
  }
  if (uLamp.w > 0.0 || uShade.w > 0.0) {
    vec3 n = vec3(side, sqrt(max(1.0 - dot(side, side), 0.0)));
    vec3 to = vec3((uLamp.xy - q) * vec2(uAspect, 1.0), uLamp.z - z * 0.5);
    float far = length(to);
    float lit = smoothstep(uStep - 0.03, uStep + 0.03, dot(n, to / far));
    if (uBand.y > 0.0) {
      float along = (q.x - 0.5) * uAspect + (q.y - 0.5) * uBand.z + (z - 0.5) * 0.35;
      lit *= 1.0 - smoothstep(uBand.y - 0.012, uBand.y + 0.012, abs(along - uBand.x));
    } else lit *= 1.0 - smoothstep(uBand.w - 0.02, uBand.w + 0.02, far);
    lit *= solid;
    c.rgb *= mix(vec3(1.0), uShade.rgb, uShade.w * (1.0 - lit));
    c.rgb = mix(c.rgb, c.rgb * (0.42 + 0.74 * uLampInk) + uLampInk * 0.09 * c.a, lit * min(uLamp.w, 1.0));
    c.rgb = min(c.rgb, c.a);
  }
  if (uFar.w > 0.0) {
    vec3 n = vec3(side, sqrt(max(1.0 - dot(side, side), 0.0)));
    vec3 to = vec3((uFar.xy - q) * vec2(uAspect, 1.0), uFar.z);
    float lit = smoothstep(uFarInk.w - 0.04, uFarInk.w + 0.04, dot(n, normalize(to))) * solid;
    // (Where they sit, the roof under them is nearer than they are.)
    if (uAlive >= 0.0) lit *= 1.0 - smoothstep(0.012, 0.0, max(abs(q.x - 0.735) - 0.082, abs(q.y - 0.523) - 0.024));
    c.rgb = min(c.rgb * (1.0 + 0.9 * uFarInk.rgb * uFar.w * lit) + uFarInk.rgb * 0.16 * uFar.w * lit * c.a, c.a);
  }
  paint = c;
}`;

// A picture as the graphics card wants it, unpacked off the page's own thread:
// from its file (it has been fetched, so this is the browser's own copy). From
// the <img> itself it would be done here and now, ten to twenty milliseconds
// each, and the film's first half second had eight of them. One at a time.
let queue = Promise.resolve();
const HOW = { premultiplyAlpha: "premultiply" };
export const unpacked = (image) => (queue = queue.then(() => fetch(image.currentSrc || image.src, { cache: "force-cache" })
  .then((res) => (res.ok ? res.blob() : Promise.reject(new Error(String(res.status)))))
  .then((blob) => createImageBitmap(blob, HOW))
  .catch(() => createImageBitmap(image, HOW))));

const colour = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** Where a point of the drawing, `near` as it is, is seen in that view, and how
 *  much bigger: for what is drawn on top of it. Shares of the drawing. */
export function seen({ move = [0, 0, 0], still = 0.5, centre = [0.5, 0.5], zoom = 1 }, [x, y], near) {
  const d = near - still;
  const scale = zoom * (1 + (move[2] ?? 0) * d);
  return [(x - centre[0] + move[0] * d) * scale + centre[0], (y - centre[1] + move[1] * d) * scale + centre[1], scale];
}

export function createRelief([WIDE, TALL] = SIZE) {
  const canvas = document.createElement("canvas");
  canvas.width = WIDE;
  canvas.height = TALL;
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (import.meta.env?.DEV && !gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  const at = {};
  let set = false;
  const start = () => {
    if (set) return true;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    for (const name of ["uArt", "uNear", "uCell", "uAspect", "uMove", "uCentre", "uLamp", "uLampInk", "uStep", "uBand", "uShade", "uFar", "uFarInk", "uFall", "uAlive", "uRoom"]) at[name] = gl.getUniformLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2]), gl.STATIC_DRAW);
    const where = gl.getAttribLocation(program, "at");
    gl.enableVertexAttribArray(where);
    gl.vertexAttribPointer(where, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(at.uArt, 0);
    gl.uniform1i(at.uNear, 1);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    return (set = true);
  };
  const plates = {};
  let lost = false;
  canvas.addEventListener("webglcontextlost", () => { lost = true; });

  const send = (bitmap) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    bitmap.close?.();
    return texture;
  };

  return {
    canvas,
    gone: () => lost,
    /** Takes in a painting and its depth, off the main thread; once a frame
     *  at most one of the two goes to the graphics card. */
    take(key, painting, depth) {
      if (plates[key] || lost) return false;
      const plate = (plates[key] = { w: painting.naturalWidth, h: painting.naturalHeight, waiting: [], art: null, near: null });
      Promise.all([painting, depth].map((image) => image && unpacked(image)))
        .then(([a, b]) => { plate.waiting = b ? [["near", b], ["art", a]] : [["art", a]]; }, () => {});
      return true;
    },
    has: (key) => !lost && set && Boolean(plates[key]?.art),
    warm() {
      if (lost || !start()) return;
      for (const plate of Object.values(plates)) {
        const next = plate.waiting.shift();
        if (!next) continue;
        plate[next[0]] = send(next[1]);
        return;
      }
    },
    drop(key) {
      const plate = plates[key];
      if (!plate) return;
      for (const [, bitmap] of plate.waiting) bitmap.close?.();
      for (const texture of [plate.art, plate.near]) if (texture) gl.deleteTexture(texture);
      delete plates[key];
    },
    /** `key`'s painting from where the view is, for ink.js place() and put();
     *  null when it cannot be had. */
    draw(key, { cell, move = [0, 0, 0], still = 0.5, centre = [0.5, 0.5], zoom = 1, lamp, shade, far, fall, room = 0, alive = -1 } = {}) {
      const plate = plates[key];
      if (lost || !set || !plate?.art) return null;
      const [x, y, w, h] = cell ?? [0, 0, plate.w, plate.h];
      const round = 1 + 2 * room;
      const k = Math.min(1, WIDE / (w * round), TALL / (h * round));
      const wide = Math.round(w * round * k);
      const tall = Math.round(h * round * k);
      gl.viewport(0, TALL - tall, wide, tall);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, TALL - tall, wide, tall);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, plate.art);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, plate.near);
      gl.uniform4f(at.uCell, x / plate.w, y / plate.h, w / plate.w, h / plate.h);
      gl.uniform1f(at.uAspect, w / h);
      gl.uniform4f(at.uMove, move[0], move[1], move[2] ?? 0, still);
      gl.uniform3f(at.uCentre, ...centre, zoom);
      gl.uniform4f(at.uLamp, lamp?.at[0] ?? 0, lamp?.at[1] ?? 0, lamp?.at[2] ?? 1, lamp?.power ?? 0);
      gl.uniform3f(at.uLampInk, ...colour(lamp?.ink ?? "#ffffff"));
      gl.uniform1f(at.uStep, lamp?.step ?? 0.8);
      gl.uniform4f(at.uBand, lamp?.band?.[0] ?? 0, lamp?.band?.[1] ?? 0, lamp?.band?.[2] ?? 0, lamp?.reach ?? 9);
      gl.uniform4f(at.uShade, ...colour(shade?.ink ?? "#ffffff"), shade?.power ?? 0);
      gl.uniform4f(at.uFar, far?.at[0] ?? 0, far?.at[1] ?? 0, far?.at[2] ?? 0, far?.power ?? 0);
      gl.uniform4f(at.uFarInk, ...colour(far?.ink ?? "#ffffff"), far?.step ?? 0.5);
      gl.uniform1f(at.uAlive, alive);
      gl.uniform1f(at.uRoom, room);
      gl.uniform4f(at.uFall, fall?.far ?? 0, fall?.blur ?? 0, fall ? 1 : 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return { canvas, sw: wide, sh: tall, naturalWidth: w, naturalHeight: h, room };
    },
    dispose() {
      for (const key of Object.keys(plates)) this.drop(key);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
