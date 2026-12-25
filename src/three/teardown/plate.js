// src/three/teardown/plate.js: the page's yellow with NIGHT CITY cut out of it
// (src/front/cut.js), and the way in through a letter.
//
// Under the cars and over the page: where a letter is, nothing is drawn, and
// the film behind the canvas shows. Real edges rather than a picture of them,
// so they are as sharp fifty times larger.
import * as THREE from "three";
import { CUT, HALF_STEM, grown } from "../../front/cut.js";

const FAR = 60;
// Every piece of the sheet reaches this far under the next, in ems, so no
// light comes through where two meet.
const LAP = 0.008;

const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => new THREE.Vector2(x, y));

/** The sheet, in pieces with one letter's hole in each at most: cut from one
 *  sheet, letters in a line tear it, their tops being all one line. */
export function sheet({ letters }) {
  const cells = letters.map((points) => {
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    return { points, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  });
  const rows = Object.values(Object.groupBy(cells, (cell) => cell.y0.toFixed(2))).sort((p, q) => p[0].y0 - q[0].y0);
  const shapes = [];
  let top = -FAR;
  rows.forEach((row, r) => {
    const over = row[0].y0 - 0.03;
    const under = row[0].y1 + 0.03;
    // What is above the line, then the line: a piece a letter, the first and
    // the last out to the edges.
    shapes.push(new THREE.Shape(box(-FAR, top, FAR, over + LAP)));
    let left = -FAR;
    row.forEach((cell, i) => {
      const right = i < row.length - 1 ? (cell.x1 + row[i + 1].x0) / 2 : FAR;
      const shape = new THREE.Shape(box(left, over, right + (i < row.length - 1 ? LAP : 0), under));
      shape.holes = [new THREE.Path(cell.points.map(([x, y]) => new THREE.Vector2(x, y)))];
      shapes.push(shape);
      left = right;
    });
    top = under - LAP;
    if (r === rows.length - 1) shapes.push(new THREE.Shape(box(-FAR, top, FAR, FAR)));
  });
  return new THREE.ShapeGeometry(shapes);
}

export function createPlate() {
  const material = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uSize: { value: 100 },
      uAt: { value: new THREE.Vector2() },
      uFocus: { value: new THREE.Vector2() },
      uGrown: { value: 1 },
      uView: { value: new THREE.Vector2(1, 1) },
      uClip: { value: new THREE.Vector2() },
    },
    vertexShader: `
      uniform float uSize, uGrown;
      uniform vec2 uAt, uFocus, uView;
      void main() {
        vec2 px = uAt + (position.xy - uFocus) * uSize * uGrown;
        gl_Position = vec4(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0, 0.0, 1.0);
      }`,
    fragmentShader: `
      uniform vec2 uClip;
      void main() {
        if (gl_FragCoord.y < uClip.x || gl_FragCoord.y > uClip.y) discard;
        gl_FragColor = vec4(252.0, 238.0, 10.0, 255.0) / 255.0;
      }`,
  });
  const node = new THREE.Group();
  const sheets = Object.fromEntries(
    Object.entries(CUT).map(([name, cut]) => {
      const mesh = new THREE.Mesh(sheet(cut), material);
      mesh.frustumCulled = false;
      mesh.renderOrder = -4;
      mesh.visible = false;
      node.add(mesh);
      return [name, mesh];
    }),
  );
  return {
    node,
    /** `cut` is which setting of the words, where they are on the page (a
     *  rectangle in CSS pixels) and how far in the page has gone; the sheet
     *  is on the part of the canvas between `top` and `bottom` (device
     *  pixels, from its foot). Null, and there is none. Returns where the
     *  way in is, and how many pixels an em is by then. */
    set(cut, width, height, bottom, top) {
      for (const [name, mesh] of Object.entries(sheets)) mesh.visible = Boolean(cut) && cut.t < 1 && cut.name === name && top > bottom;
      if (!cut || cut.t >= 1) return null;
      const { focus, w } = CUT[cut.name];
      const size = cut.rect.w / w;
      const u = material.uniforms;
      // Until the letter's upright is wider than the window, and then some.
      const most = 1.2 * Math.max(width / 2 / (HALF_STEM * size), height / 2 / (0.3 * size));
      const near = grown(cut.t, most);
      // The letter comes to the middle of the window as it comes nearer.
      const share = 1 - (1 - cut.t) ** 3;
      u.uSize.value = size;
      u.uGrown.value = near;
      u.uFocus.value.set(...focus);
      u.uAt.value.set(THREE.MathUtils.lerp(cut.rect.x + focus[0] * size, width / 2, share), THREE.MathUtils.lerp(cut.rect.y + focus[1] * size, height / 2, share));
      u.uView.value.set(width, height);
      u.uClip.value.set(bottom, top);
      return { name: cut.name, focus, em: size * near, x: u.uAt.value.x, y: u.uAt.value.y };
    },
    dispose() {
      material.dispose();
      for (const mesh of Object.values(sheets)) mesh.geometry.dispose();
    },
  };
}
