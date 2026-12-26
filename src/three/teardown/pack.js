// src/three/teardown/pack.js: how the homepage's cars are written down
// (scripts/pack-cars.mjs writes them, cars.js reads them).
//
// A mesh here is a list of triangles that each share an edge with one just
// before, and whole numbers for its vertices. So a vertex is written as how
// far it is from where the triangle across that edge says it should be, which
// is mostly nothing. gzip does the rest, and the browser undoes that part by
// itself, off to one side.
//
// The triangles are in meshoptimizer's index codes (EXT_meshopt_compression,
// "TRIANGLES"), read here because reading them is also what says which
// triangle each new vertex came from.

const zag = (n) => (n >>> 1) ^ -(n & 1);

/**
 * `count` indices out of `bytes`, for a mesh whose `vertices` are in the
 * order the triangles meet them. `from` is three vertices for each: the two
 * ends of the edge it was hung on, and the one across that edge. A vertex
 * that was not hung on one has -1 and the vertex before it.
 */
export function readTriangles(bytes, count, vertices) {
  const index = new Uint32Array(count);
  const from = new Int32Array(vertices * 3);
  const triangles = count / 3;
  let code = 1;
  let data = 1 + triangles;
  const table = bytes.length - 16;
  let next = 0;
  let last = 0;
  // The last sixteen edges, each with the vertex across it, and vertices.
  const edges = new Int32Array(48);
  const recent = new Int32Array(16);
  let e = 0;
  let r = 0;
  const edge = (a, b, across) => {
    edges[e * 3] = a;
    edges[e * 3 + 1] = b;
    edges[e * 3 + 2] = across;
    e = (e + 1) & 15;
  };
  const push = (v) => {
    recent[r] = v;
    r = (r + 1) & 15;
    return v;
  };
  const number = () => {
    let n = 0;
    for (let shift = 0; ; shift += 7) {
      const b = bytes[data++];
      n |= (b & 0x7f) << shift;
      if (b < 0x80) return n;
    }
  };
  const fresh = (a, b, across) => {
    from[next * 3] = a;
    from[next * 3 + 1] = b;
    from[next * 3 + 2] = across;
    return next++;
  };
  const alone = () => fresh(-1, next - 1, -1);
  for (let i = 0; i < count; i += 3) {
    const both = bytes[code++];
    const high = both >>> 4;
    const low = both & 15;
    let a;
    let b;
    let c;
    if (high < 15) {
      const at = ((e - 1 - high) & 15) * 3;
      a = edges[at];
      b = edges[at + 1];
      if (low === 0) c = push(fresh(a, b, edges[at + 2]));
      else if (low < 13) c = recent[(r - 1 - low) & 15];
      else c = push(low === 13 ? --last : low === 14 ? ++last : (last += zag(number())));
      edge(c, b, a);
      edge(a, c, b);
    } else {
      const pair = low < 14 ? bytes[table + low] : bytes[data++];
      const z = pair >>> 4;
      const w = pair & 15;
      a = low === 15 ? (last += zag(number())) : alone();
      b = z === 0 ? alone() : z === 15 ? (last += zag(number())) : recent[(r - z) & 15];
      c = w === 0 ? alone() : w === 15 ? (last += zag(number())) : recent[(r - w) & 15];
      push(a);
      if (z === 0 || z === 15) push(b);
      if (w === 0 || w === 15) push(c);
      edge(b, a, c);
      edge(c, b, a);
      edge(a, c, b);
    }
    index[i] = a;
    index[i + 1] = b;
    index[i + 2] = c;
  }
  return { index, from };
}

/** Whole numbers written as how far each is from the one guessed for it.
 *  `kind` is how it was guessed: 0 from the vertex before, 1 from the triangle
 *  across the edge. `planes` are the low bytes of the first of the `size`
 *  numbers a vertex has, then of the second, then the next bytes up. */
export function readNumbers(planes, at, vertices, size, wide, kind, from) {
  const out = new Int32Array(vertices * size);
  for (let k = 0; k < size; k++) {
    for (let v = 0; v < vertices; v++) {
      let n = 0;
      for (let w = 0; w < wide; w++) n |= planes[at + (w * size + k) * vertices + v] << (8 * w);
      const b = from[v * 3 + 1];
      const a = from[v * 3];
      let guess = 0;
      if (kind === 1 && a >= 0) guess = out[a * size + k] + out[b * size + k] - out[from[v * 3 + 2] * size + k];
      else if (v > 0) guess = out[(v - 1) * size + k];
      out[v * size + k] = guess + zag(n);
    }
  }
  return out;
}

/**
 * Where a mesh's vertices are, three whole numbers each. Most points are the
 * corner of several faces with an edge between them, and so several vertices;
 * each is written once. `which` (two planes of bytes) says of each vertex
 * whether it is at a new point, 0, or how far back in the points, or from the
 * vertex before's (`back`), the one it shares is.
 */
export function readPoints(which, whichAt, back, planes, at, vertices, points, kind, from) {
  const out = new Int32Array(vertices * 3);
  const first = new Int32Array(points);
  let met = 0;
  let last = 0;
  const byte = (w, k, i) => planes[at + (w * 3 + k) * points + i];
  for (let v = 0; v < vertices; v++) {
    const o = v * 3;
    const far = which[whichAt + v] | (which[whichAt + vertices + v] << 8);
    if (far) {
      last = back ? last + zag(far - 1) : met - far;
      const same = first[last] * 3;
      out[o] = out[same];
      out[o + 1] = out[same + 1];
      out[o + 2] = out[same + 2];
      continue;
    }
    const a = from[o];
    for (let k = 0; k < 3; k++) {
      let guess = 0;
      if (kind === 1 && a >= 0) guess = out[a * 3 + k] + out[from[o + 1] * 3 + k] - out[from[o + 2] * 3 + k];
      else if (met > 0) guess = out[first[met - 1] * 3 + k];
      out[o + k] = guess + zag(byte(0, k, met) | (byte(1, k, met) << 8) | (byte(2, k, met) << 16));
    }
    last = met;
    first[met++] = v;
  }
  return out;
}

/** Which way a mesh's vertices face: pairs of signed bytes, each a direction
 *  folded onto a square (meshoptimizer's OCTAHEDRAL filter). `kind` 1 is
 *  guessed from the two ends of the edge. */
export function readDirections(planes, at, vertices, kind, from) {
  const pairs = new Int8Array(vertices * 2);
  for (let k = 0; k < 2; k++)
    for (let v = 0; v < vertices; v++) {
      const a = from[v * 3];
      const b = from[v * 3 + 1];
      const guess = kind === 1 && a >= 0 ? (pairs[a * 2 + k] + pairs[b * 2 + k]) >> 1 : v > 0 ? pairs[(v - 1) * 2 + k] : 0;
      pairs[v * 2 + k] = guess + zag(planes[at + k * vertices + v]);
    }
  return pairs;
}

/** Those directions, turned by the nine numbers of a matrix, into `out` from
 *  `base` on. They come out the same as three's GLTFLoader makes them of the
 *  models, by way of the whole number of 127ths that it has them in. */
export function unfold(pairs, out, base, turn) {
  for (let i = 0; i < pairs.length; i += 2) {
    let x = pairs[i] / 127;
    let y = pairs[i + 1] / 127;
    let z = 1 - Math.abs(x) - Math.abs(y);
    const fold = Math.max(-z, 0);
    x -= x >= 0 ? fold : -fold;
    y -= y >= 0 ? fold : -fold;
    const h = 127 / Math.sqrt(x * x + y * y + z * z);
    x = Math.round(x * h);
    y = Math.round(y * h);
    z = Math.round(z * h);
    const a = turn[0] * x + turn[3] * y + turn[6] * z;
    const b = turn[1] * x + turn[4] * y + turn[7] * z;
    const c = turn[2] * x + turn[5] * y + turn[8] * z;
    const l = 1 / Math.sqrt(a * a + b * b + c * c);
    const o = base + (i / 2) * 3;
    out[o] = a * l;
    out[o + 1] = b * l;
    out[o + 2] = c * l;
  }
}
