// src/three/teardown/panel.js: a panel of the car that becomes a screen.
//
// The windscreen, the hood and the back window each leave the car, fly to a
// place on the page and arrive there flat, as the product's screen. A panel
// is a grid of points sampled off the real part, so at 0 it is that part,
// curve and all, and at 1 it is the page's own rectangle to the pixel, with
// the product's film playing on it. In between, one edge leads, so it peels
// off rather than slides.
import * as THREE from "three";
import { loadPicture } from "./picture.js";

const COLS = 32;
const ROWS = 20;

/** The three, in the order of their products: which piece of the car each
 *  is, the way it is looked at, which way along X its picture reads, what it
 *  is made of, and how high it goes on the way. */
export const PANELS = [
  { piece: "windscreen", from: [0, -0.55, -1], right: 1, skin: "tint", arc: 0.7 },
  { piece: "hood", from: [0, -1, -0.32], right: 1, skin: "paint", arc: 0.9 },
  { piece: "backlight", from: [0, -0.8, 1], right: -1, skin: "tint", arc: 0.7 },
];

/**
 * Sample `piece` (a takeApart piece, at home) as a grid. `from` is the way
 * it is looked at, a direction into it; `right` is which way along X the
 * picture reads: 1 with its left at -X, -1 with its left at +X.
 *
 * Every point is the nearest place a ray along the look meets the piece. The
 * rays of a row all lie in one plane, so the triangles are cut by it once,
 * into lines, and a ray is a point on those, which is far less work than
 * trying each ray on each triangle. (When the cars are packed:
 * scripts/pack-cars.mjs.)
 */
export function sample(piece, from, right) {
  const meshes = [];
  piece.node.traverse((o) => o.isMesh && meshes.push(o));
  piece.node.updateMatrixWorld(true);
  // Up the panel: square to the look and to X.
  const look = from.clone().normalize();
  const up = new THREE.Vector3(1, 0, 0).cross(look).normalize();
  if (up.y < 0 || (Math.abs(up.y) < 0.2 && up.z > 0)) up.negate();
  const v = new THREE.Vector3();
  let low = Infinity;
  let high = -Infinity;
  let wide = 0;
  // Each corner as how far along X, up and into the look it is.
  const seen = meshes.map(({ geometry, matrixWorld }) => {
    const pos = geometry.attributes.position;
    const at = new Float64Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(matrixWorld);
      const h = v.dot(up);
      at.set([v.x, h, v.dot(look)], i * 3);
      low = Math.min(low, h);
      high = Math.max(high, h);
      wide = Math.max(wide, Math.abs(v.x));
    }
    const index = geometry.index?.array ?? Uint32Array.from({ length: pos.count }, (_, i) => i);
    return { at, index };
  });
  // The rays start this far in, short of the piece.
  const front = piece.home.dot(look) - 3;

  // Where the plane of the row at `h` cuts the piece: lines, each
  // `[x, depth, x, depth]` with the lesser x first.
  const cut = (h) => {
    const lines = [];
    for (const { at, index } of seen)
      for (let t = 0; t + 2 < index.length; t += 3) {
        const line = [];
        for (let k = 0; k < 3; k++) {
          const a = index[t + k] * 3;
          const b = index[t + ((k + 1) % 3)] * 3;
          if (at[a + 1] <= h === at[b + 1] <= h) continue;
          const s = (h - at[a + 1]) / (at[b + 1] - at[a + 1]);
          line.push([at[a] + (at[b] - at[a]) * s, at[a + 2] + (at[b + 2] - at[a + 2]) * s]);
        }
        if (line.length === 2) lines.push(line[0][0] <= line[1][0] ? [...line[0], ...line[1]] : [...line[1], ...line[0]]);
      }
    return lines;
  };
  // How far in the ray at `x` first meets them, or Infinity.
  const meet = (lines, x) => {
    let near = Infinity;
    for (const [x0, d0, x1, d1] of lines) {
      if (x < x0 || x > x1) continue;
      const d = x1 > x0 ? d0 + ((d1 - d0) * (x - x0)) / (x1 - x0) : Math.min(d0, d1);
      if (d >= front && d < near) near = d;
    }
    return near;
  };
  // The half width of a row: the furthest out that still meets it.
  const reach = (lines) => {
    let a = 0;
    let b = wide;
    for (let i = 0; i < 9; i++) {
      const mid = (a + b) / 2;
      if (meet(lines, mid) < Infinity) a = mid;
      else b = mid;
    }
    return a * 0.996;
  };
  const points = new Float32Array((COLS + 1) * (ROWS + 1) * 3);
  let last = null;
  for (let r = 0; r <= ROWS; r++) {
    const h = THREE.MathUtils.lerp(low, high, 0.03 + 0.94 * (r / ROWS));
    const lines = cut(h);
    const half = reach(lines);
    for (let c = 0; c <= COLS; c++) {
      const x = right * THREE.MathUtils.lerp(-half, half, c / COLS);
      const d = meet(lines, x);
      // Through a gap: the point before it, or, with none, the middle's depth.
      const p = d === Infinity && last ? last : new THREE.Vector3(x, 0, 0).addScaledVector(up, h).addScaledVector(look, d === Infinity ? front + 3 : d);
      last = p;
      p.toArray(points, (r * (COLS + 1) + c) * 3);
    }
  }
  return points;
}

/** `home` is the piece as a grid (`sample`), taken when the cars were packed,
 *  and `skin` what it is made of. */
export function createPanel(piece, { home, skin, arc }) {
  const count = home.length / 3;
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(home), 3).setUsage(THREE.DynamicDrawUsage);
  const uv = new Float32Array(count * 2);
  const index = [];
  for (let r = 0; r <= ROWS; r++)
    for (let c = 0; c <= COLS; c++) {
      const i = r * (COLS + 1) + c;
      uv[i * 2] = c / COLS;
      uv[i * 2 + 1] = r / ROWS;
      if (r < ROWS && c < COLS) index.push(i, i + 1, i + COLS + 1, i + 1, i + COLS + 2, i + COLS + 1);
    }
  geometry.setAttribute("position", position);
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();

  const surface = skin.clone();
  surface.side = THREE.DoubleSide;
  surface.transparent = true;
  // A sheet hardly ever has both its sides behind one another, so it is drawn
  // once and not a side at a time, each with a program of its own.
  surface.forceSinglePass = true;
  const film = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const node = new THREE.Group();
  const under = new THREE.Mesh(geometry, surface);
  const over = new THREE.Mesh(geometry, film);
  over.renderOrder = 6;
  under.renderOrder = 5;
  // It crosses the whole page; its bounds at home say nothing of where it is.
  under.frustumCulled = false;
  over.frustumCulled = false;
  node.add(under, over);
  node.visible = false;

  let texture = null;
  let source = null;
  let gone = false;
  const show = (next) => {
    texture?.dispose();
    texture = next;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    film.map = texture;
    film.needsUpdate = true;
  };
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  const corners = [0, 1, 2, 3].map(() => new THREE.Vector3());

  return {
    node,
    under,
    over,
    /** The element the film is taken from: the page's own <video> once it has
     *  a frame, its poster until then. A poster is decoded off to one side, so
     *  it is on the panel a little after this is asked; resolves when it is. */
    async film(el) {
      const ready = el && (el.tagName === "VIDEO" ? el.readyState >= 2 : el.complete && el.naturalWidth > 0);
      if (!ready || el === source) return;
      source = el;
      if (el.tagName === "VIDEO") return show(new THREE.VideoTexture(el));
      const picture = await loadPicture(el.currentSrc).catch(() => null);
      if (gone || source !== el) picture?.dispose();
      else if (picture) show(picture);
      // To be asked again.
      else source = null;
    },
    /** What the film is drawn with, set up as it will be for a picture and
     *  for a video, for `compile` to be called on each: they are two programs,
     *  and otherwise the first frame of each waits for its own. */
    async rehearse(compile) {
      const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1);
      const video = new THREE.VideoTexture(document.createElement("video"));
      for (const map of [blank, video]) {
        const was = film.map;
        map.colorSpace = THREE.SRGBColorSpace;
        film.map = map;
        film.needsUpdate = true;
        const done = compile(over);
        // Put back at once: a frame may be drawn while it compiles.
        film.map = was;
        film.needsUpdate = true;
        await done;
        map.dispose();
      }
    },
    get live() {
      return source?.tagName === "VIDEO" && !source.paused;
    },
    /** Set it `t` of the way from the car (`root`, where the car stands now)
     *  to `rect`, CSS pixels on a page `width` by `height`, seen by `camera`. */
    set(t, root, rect, width, height, camera) {
      node.visible = t > 0.0005 && Boolean(rect);
      piece.node.visible = piece.node.visible && !node.visible;
      if (!node.visible) return;
      // The rectangle, in the world, square to the lens and near it, so
      // nothing of the car is in front of it.
      const depth = 1.6;
      const at = [
        [rect.x, rect.y + rect.h],
        [rect.x + rect.w, rect.y + rect.h],
        [rect.x, rect.y],
        [rect.x + rect.w, rect.y],
      ];
      at.forEach(([x, y], i) => {
        p.set((x / width) * 2 - 1, 1 - (y / height) * 2, 0.5).applyMatrix4(camera.projectionMatrixInverse);
        p.multiplyScalar(-depth / p.z);
        corners[i].copy(p).applyMatrix4(camera.matrixWorld);
      });
      const array = position.array;
      const lift = Math.sin(Math.PI * Math.min(1, t)) * arc;
      for (let r = 0; r <= ROWS; r++)
        for (let c = 0; c <= COLS; c++) {
          const i = r * (COLS + 1) + c;
          const u = c / COLS;
          const v = r / ROWS;
          // The top and one side lead by a quarter of the way.
          const own = THREE.MathUtils.clamp(t * 1.28 - 0.28 * (0.6 * (1 - v) + 0.4 * u), 0, 1);
          const k = own * own * (3 - 2 * own);
          p.fromArray(home, i * 3).applyMatrix4(root.matrixWorld);
          p.y += lift * (1 - k);
          const [bl, br, tl, tr] = corners;
          q.set(0, 0, 0)
            .addScaledVector(bl, (1 - u) * (1 - v))
            .addScaledVector(br, u * (1 - v))
            .addScaledVector(tl, (1 - u) * v)
            .addScaledVector(tr, u * v);
          p.lerp(q, k).toArray(array, i * 3);
        }
      position.needsUpdate = true;
      geometry.computeVertexNormals();
      const on = texture ? THREE.MathUtils.smoothstep(t, 0.42, 0.8) : 0;
      film.opacity = on;
      over.visible = on > 0;
      under.visible = on < 1;
      surface.opacity = skin.opacity * (1 - on * 0.999);
    },
    dispose() {
      gone = true;
      geometry.dispose();
      surface.dispose();
      film.dispose();
      texture?.dispose();
    },
  };
}
