// src/three/teardown/panel.js: a panel of the car that becomes a screen.
//
// The windscreen, the hood and the back window each leave the car, fly to a
// place on the page and arrive there flat, as the product's screen. A panel
// is a grid of points sampled off the real part, so at 0 it is that part,
// curve and all, and at 1 it is the page's own rectangle to the pixel, with
// the product's film playing on it. In between, one edge leads, so it peels
// off rather than slides.
import * as THREE from "three";

const COLS = 32;
const ROWS = 20;

/**
 * Sample `piece` (a takeApart piece, at home) as a grid. `from` is the way
 * it is looked at, a direction into it; `right` is which way along X the
 * picture reads: 1 with its left at -X, -1 with its left at +X.
 */
function sample(piece, from, right) {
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
  for (const m of meshes) {
    const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      const h = v.dot(up);
      low = Math.min(low, h);
      high = Math.max(high, h);
      wide = Math.max(wide, Math.abs(v.x));
    }
  }
  const ray = new THREE.Raycaster();
  const sides = meshes.map((m) => [m, m.material, m.material.side]);
  for (const [, material] of sides) material.side = THREE.DoubleSide;
  const start = new THREE.Vector3();
  const base = piece.home.clone().addScaledVector(up, -piece.home.dot(up));
  const hit = (x, h) => {
    start.copy(base).addScaledVector(up, h).setX(x).addScaledVector(look, -3);
    ray.set(start, look);
    return ray.intersectObjects(meshes, false)[0]?.point ?? null;
  };
  // The half width at a height: the furthest out that still meets it.
  const reach = (h) => {
    let a = 0;
    let b = wide;
    for (let i = 0; i < 9; i++) {
      const mid = (a + b) / 2;
      if (hit(mid, h)) a = mid;
      else b = mid;
    }
    return a * 0.996;
  };
  const points = new Float32Array((COLS + 1) * (ROWS + 1) * 3);
  let last = null;
  for (let r = 0; r <= ROWS; r++) {
    const h = THREE.MathUtils.lerp(low, high, 0.03 + 0.94 * (r / ROWS));
    const half = reach(h);
    for (let c = 0; c <= COLS; c++) {
      const x = right * THREE.MathUtils.lerp(-half, half, c / COLS);
      const p = hit(x, h) ?? last ?? start.clone().addScaledVector(look, 3);
      last = p;
      p.toArray(points, (r * (COLS + 1) + c) * 3);
    }
  }
  for (const [, material, was] of sides) material.side = was;
  return points;
}

/** A picture on the page as a canvas its own size. An <img>'s `width` is how
 *  wide it is laid out, and three takes it for how wide it is. */
function copyOf(img) {
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  canvas.getContext("2d").drawImage(img, 0, 0);
  return canvas;
}

export function createPanel(piece, { from, right, skin, arc = 0.7, crop = [1, 1] }) {
  const home = sample(piece, new THREE.Vector3(...from), right);
  const count = home.length / 3;
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(home), 3).setUsage(THREE.DynamicDrawUsage);
  const uv = new Float32Array(count * 2);
  const index = [];
  for (let r = 0; r <= ROWS; r++)
    for (let c = 0; c <= COLS; c++) {
      const i = r * (COLS + 1) + c;
      uv[i * 2] = 0.5 + (c / COLS - 0.5) / crop[0];
      uv[i * 2 + 1] = 0.5 + (r / ROWS - 0.5) / crop[1];
      if (r < ROWS && c < COLS) index.push(i, i + 1, i + COLS + 1, i + 1, i + COLS + 2, i + COLS + 1);
    }
  geometry.setAttribute("position", position);
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();

  const surface = skin.clone();
  surface.side = THREE.DoubleSide;
  surface.transparent = true;
  const film = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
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
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  const corners = [0, 1, 2, 3].map(() => new THREE.Vector3());

  return {
    node,
    /** The element the film is taken from: the page's own <video> once it has
     *  a frame, its poster until then. */
    film(el) {
      const ready = el && (el.tagName === "VIDEO" ? el.readyState >= 2 : el.complete && el.naturalWidth > 0);
      if (!ready || el === source) return;
      source = el;
      texture?.dispose();
      texture = el.tagName === "VIDEO" ? new THREE.VideoTexture(el) : new THREE.CanvasTexture(copyOf(el));
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.generateMipmaps = false;
      texture.minFilter = THREE.LinearFilter;
      film.map = texture;
      film.needsUpdate = true;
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
      geometry.dispose();
      surface.dispose();
      film.dispose();
      texture?.dispose();
    },
  };
}
