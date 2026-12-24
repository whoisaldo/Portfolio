// src/braindance/roam/gig-marks.js: what a gig puts in the city: the gates of
// a run, and Smasher's rockets, from the ring on the road where one is coming
// down to the burst when it has.
// And the taps of Kiwi's grab, Arasaka's eyes over Talia's run, the suits whose
// pockets Lucy is after, and a cross of paint over each car Dorio wants hit.
//
// Cards, all in one draw, each with what it is and how far into it. Drawn as
// the show draws them: flat, hard edged, bursts on twos.
import * as THREE from "three";
import { COMMON } from "../../world/glsl.js";
import { pot } from "../../world/cel-paint.js";
import { BLAST, FUSE, WIDE } from "./jobs.js";

const MOST = 32;
const GATE = [14, 7];
const EYE = 1.62; // times a gate's size
const SUIT = [1.0, 2.4]; // metres
const ink = (hex) => `vec3(${pot(hex).map((v) => v.toFixed(5)).join(", ")})`;
const UP = new THREE.Vector3(0, 1, 0);

export function createGigMarks(scene, shared) {
  const card = new THREE.PlaneGeometry(1, 1);
  const what = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3).setUsage(THREE.DynamicDrawUsage);
  card.setAttribute("aWhat", what);
  const mesh = new THREE.InstancedMesh(card, new THREE.ShaderMaterial({
    uniforms: { ...shared },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -6,
    vertexShader: /* glsl */ `
      attribute vec3 aWhat;
      varying vec2 vC;
      varying vec3 vWhat;
      varying vec3 vWorld;
      void main() {
        vC = uv * 2.0 - 1.0;
        vWhat = aWhat;
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      ${COMMON}
      varying vec2 vC;
      varying vec3 vWhat; // which (0 gate, 1 ring, 2 rocket, 3 burst, 4 tap, 5 eye, 6 suit, 7 cross), how far in, its seed
      varying vec3 vWorld;
      float in_(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }
      float slab(vec2 p, vec2 r) { vec2 q = abs(p) - r; return max(q.x, q.y); }
      void main() {
        int kind = int(vWhat.x + 0.5);
        float t = vWhat.y;
        vec3 col = vec3(0.0);
        float a = 0.0;
        if (kind == 0) {
          // A frame across the road: posts, a beam with arrows running along
          // it to the middle, and a veil of light between. t: 0 the next
          // one, 1 one after it, over 2 just gone through.
          vec2 p = vC * vec2(${(GATE[0] / 2).toFixed(1)}, ${(GATE[1] / 2).toFixed(1)});
          float post = slab(vec2(abs(p.x) - 6.55, p.y), vec2(0.26, 3.4));
          float beam = slab(p - vec2(0.0, 2.95), vec2(6.8, 0.44));
          float frame = min(post, beam);
          float gone = max(t - 2.0, 0.0);
          vec3 on = t > 1.5 ? ${ink("#ffffff")} * 1.3 : t > 0.5 ? ${ink("#27dcf2")} : ${ink("#fcee0a")} * 1.15;
          float arrows = in_(abs(fract((abs(p.x) + abs(p.y - 2.95) * 0.9) * 0.62 + uTime * 1.1) - 0.5) - 0.22) * in_(beam + 0.12);
          float edge = in_(frame - 0.13);
          col = mix(${ink("#070914")}, mix(on, ${ink("#070914")}, arrows * step(t, 0.5)), in_(frame));
          float veil = in_(slab(p - vec2(0.0, -0.4), vec2(6.3, 2.95))) * (0.07 + 0.09 * step(0.5, fract(p.y * 1.6 - uTime * 1.4))) * (t > 0.5 && t < 1.5 ? 0.3 : 1.0);
          col = mix(on, col, edge);
          a = max(edge * (t > 0.5 && t < 1.5 ? 0.75 : 1.0), veil) * (1.0 - smoothstep(0.0, 0.45, gone));
        } else if (kind == 1) {
          // Where one is coming down: a ring that stays, one closing on it.
          float r = length(vC) * 1.25;
          float ang = atan(vC.y, vC.x);
          float ring = abs(r - 1.0) - 0.055;
          float close = abs(r - mix(1.25, 0.06, t)) - 0.035;
          float ticks = max(abs(r - 0.82) - 0.07, abs(fract(ang * 1.9099) - 0.5) - 0.09);
          float d = min(min(ring, close), ticks);
          col = mix(${ink("#070914")}, ${ink("#ff2438")} * 1.35, in_(d));
          a = max(in_(d - 0.03), in_(r - 0.98) * 0.24);
          if (in_(d - 0.03) < 0.02) col = ${ink("#ff2438")};
          a *= smoothstep(0.0, 0.08, t);
        } else if (kind == 4) {
          // One of Kiwi's taps: a diamond of light turning over the road, with
          // bars of data running down it.
          vec2 p = vC * vec2(1.0 / max(abs(cos(uTime * 1.3 + vWhat.z)), 0.25), 1.0);
          float d = abs(p.x) * 1.25 + abs(p.y) - 0.92;
          float line = abs(d + 0.1) - 0.055;
          float bars = step(0.45, hash12(vec2(floor(p.y * 9.0 - uTime * 5.0), floor(p.x * 3.0) + vWhat.z))) * in_(d + 0.24);
          col = mix(${ink("#070914")}, ${ink("#27dcf2")} * 1.2, max(in_(line), bars));
          a = max(in_(d) * 0.72, max(in_(line - 0.04), bars));
        } else if (kind == 5) {
          // One of Arasaka's eyes: a lid of black steel, a red iris in it that
          // looks from side to side, and the fan of its light down to the
          // road. t: 0 the next one, 1 one after it, over 2 shut.
          vec2 p = vC * vec2(${(GATE[0] / 2).toFixed(1)}, ${(GATE[1] / 2).toFixed(1)});
          float gone = max(t - 2.0, 0.0);
          float open = t > 1.5 ? max(1.0 - gone * 7.0, 0.06) : t > 0.5 ? 0.55 : 1.0;
          vec2 e = p - vec2(0.0, 2.05);
          float look_ = t > 0.5 ? 0.0 : sin(uTime * 1.9 + vWhat.z) * 0.62;
          float lens = max(length(vec2(e.x, abs(e.y) + 2.35 - 1.05 * open)) - 3.2, abs(e.x) - 2.6);
          float iris = max(length(e - vec2(look_, 0.0)) - 0.86, lens);
          vec3 red = ${ink("#ff2430")} * (t > 0.5 && t < 1.5 ? 0.45 : 1.15);
          float rim = in_(lens - 0.26);
          col = mix(${ink("#070914")}, red, in_(abs(lens - 0.13) - 0.05));
          col = mix(col, ${ink("#2a0610")}, in_(lens));
          col = mix(col, red, in_(iris));
          col = mix(col, ${ink("#070914")}, in_(max(abs(length(e - vec2(look_, 0.0)) - 0.56) - 0.05, lens)));
          col = mix(col, ${ink("#ffd9cf")}, in_(max(length(e - vec2(look_, 0.0)) - 0.24, lens)));
          // (Straight up and down its edges, and bars running down it.)
          float wide = mix(6.4, 1.6, clamp((p.y + 3.5) / 4.6, 0.0, 1.0));
          float fan = max(max(abs(p.x - look_ * (1.1 - p.y) * 0.5) - wide, p.y - 1.2), -p.y - 3.45);
          float veil = in_(fan) * (0.12 + 0.15 * step(0.55, fract(p.y * 1.3 + uTime * 1.2)) + 0.3 * in_(abs(fan + 0.08) - 0.05));
          if (t > 0.5) veil *= t < 1.5 ? 0.35 : 0.0;
          col = mix(red, col, rim);
          a = max(rim, veil) * (1.0 - smoothstep(0.18, 0.45, gone));
        } else if (kind == 7) {
          // Two pulls of a wide brush, ragged at the ends.
          vec2 p = vec2(vC.x + vC.y, vC.y - vC.x) * 0.7071;
          float hair = hash12(vec2(floor(p.y * 14.0), 3.0 + step(0.0, p.x)));
          float hair2 = hash12(vec2(floor(p.x * 14.0), 7.0 + step(0.0, p.y)));
          float d = min(max(abs(p.y) - 0.19, abs(p.x) - 0.94 + 0.2 * hair), max(abs(p.x) - 0.16, abs(p.y) - 0.98 + 0.2 * hair2));
          col = mix(${ink("#070914")}, ${ink("#fcee0a")}, in_(d));
          a = in_(d - 0.11);
        } else if (kind == 6) {
          // Somebody's suit at the kerb, in two flats and a line; and over his
          // head the chip, till it is had (t: 1).
          vec2 p = vec2(vC.x * ${(SUIT[0] / 2).toFixed(2)}, (vC.y + 1.0) * ${(SUIT[1] / 2).toFixed(2)});
          float leg = max(abs(abs(p.x) - 0.1) - 0.085, abs(p.y - 0.5) - 0.5);
          float coat = max(abs(p.x) - mix(0.24, 0.28, clamp((p.y - 0.72) / 0.72, 0.0, 1.0)) + 1.1 * max(p.y - 1.42, 0.0), abs(p.y - 1.13) - 0.42);
          float head = length((p - vec2(0.02, 1.7)) * vec2(1.25, 0.92)) - 0.125;
          float d = min(min(leg, coat), min(head, max(abs(p.x) - 0.06, abs(p.y - 1.57) - 0.06)));
          float shirt = max(abs(p.x) - (p.y - 1.14) * 0.32, p.y - 1.55);
          col = mix(${ink("#1b2148")}, ${ink("#39427e")}, step(0.05 + 0.03 * sin(p.y * 9.0), p.x));
          col = mix(col, ${ink("#e9ecf6")}, in_(shirt));
          col = mix(col, ${ink("#d8203a")}, in_(max(abs(p.x) - 0.028, abs(p.y - 1.36) - 0.18)));
          col = mix(col, ${ink("#c98a68")}, in_(max(head, p.y - 1.75)));
          // (His hair, dark glasses, and a line down the inside of each sleeve.)
          col = mix(col, ${ink("#0a0c18")}, max(in_(max(head, 1.76 - p.y + 0.3 * p.x)), in_(max(max(abs(p.y - 1.705) - 0.022, abs(p.x - 0.03) - 0.1), head))));
          col = mix(col, ${ink("#070914")}, in_(max(abs(abs(p.x) - 0.185) - 0.009, abs(p.y - 1.05) - 0.3)));
          col = mix(${ink("#070914")}, col, in_(d));
          a = in_(d - 0.035);
          float chip = slab(p - vec2(0.0, 2.12), vec2(0.17, 0.13)) * step(t, 0.5) + step(0.5, t);
          float pins = max(abs(abs(p.x) - 0.21) - 0.04, abs(fract(p.y * 11.0) - 0.5) - 0.25) + step(0.13, abs(p.y - 2.12)) + step(0.5, t);
          col = mix(col, ${ink("#070914")}, max(in_(chip - 0.045), in_(pins)));
          col = mix(col, ${ink("#fcee0a")}, in_(chip));
          a = max(a, max(in_(chip - 0.045), in_(pins)));
        } else if (kind == 2) {
          // A rocket, its flame, and the thread of smoke it leaves. (+y is on.)
          float x = vC.x;
          float y = vC.y;
          float body = max(abs(x) - 0.2 * smoothstep(1.0, 0.82, y), 0.66 - y);
          float beat = floor(uTime * 16.0) + vWhat.z;
          float flame = max(abs(x) - 0.34 * smoothstep(0.02, 0.66, y) * (0.7 + 0.5 * hash12(vec2(floor(y * 9.0), beat))), y - 0.68);
          float smoke = max(abs(x + 0.12 * sin(y * 9.0 + vWhat.z)) - mix(0.3, 0.06, smoothstep(-1.0, 0.3, y)), y - 0.2);
          col = ${ink("#8d93a6")};
          a = in_(smoke) * 0.6 * smoothstep(-1.0, -0.2, y);
          float f = in_(flame);
          col = mix(col, mix(${ink("#ff5a1e")}, ${ink("#fff3b8")} * 1.5, step(abs(x), 0.1)) * 1.2, f);
          a = max(a, f);
          float b = in_(body - 0.05);
          col = mix(col, mix(${ink("#070914")}, mix(${ink("#d7dbe6")}, ${ink("#ff2438")}, step(0.9, y)), in_(body)), b);
          a = max(a, b);
        } else {
          // The burst: a ragged star, yellow, then red round a hole, a new
          // drawing every other frame of the show's. Never white, and never
          // near what the bloom takes up (post.js): one may go off right by the lens, and it must
          // not light the whole picture up (beats.js has the rule).
          float beat = floor(t * 14.0);
          float r = length(vC);
          float ang = atan(vC.y, vC.x);
          float n = 11.0;
          float cell = floor(ang / 6.2832 * n + 0.5);
          float spike = 0.46 + 0.42 * hash12(vec2(cell, beat + vWhat.z * 5.0));
          float tip = abs(ang / 6.2832 * n - cell) * 2.0;
          float size = mix(0.5, 1.05, 1.0 - exp(-t * 9.0));
          float d = r / size - mix(spike + 0.12, 0.42, tip);
          float hole = smoothstep(0.25, 1.0, t) * 1.05;
          vec3 hot = t < 0.2 ? ${ink("#e8791e")} : ${ink("#c9301c")};
          col = mix(hot, ${ink("#ffa92e")}, in_(d + 0.34) * step(t, 0.2));
          col = mix(${ink("#1a0a12")}, col, in_(d + 0.05));
          a = in_(d) * (1.0 - in_(r - hole * size)) * 0.92 * smoothstep(2.6, 5.6, distance(uCam, vWorld));
        }
        if (a < 0.01) discard;
        gl_FragColor = vec4(cityFog(col, vWorld, kind == 3 ? 0.3 : 1.0), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }), MOST);
  mesh.name = mesh.material.name = "gig_marks";
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.visible = false;
  scene.add(mesh);

  const at = new THREE.Matrix4();
  const size = new THREE.Matrix4();
  const [side, on, back, p, q] = Array.from({ length: 5 }, () => new THREE.Vector3());
  let n = 0;
  const put = (kind, t, seed, w, h) => {
    if (n >= MOST) return;
    mesh.setMatrixAt(n, at.multiply(size.makeScale(w, h, 1)));
    what.setXYZ(n, kind, t, seed);
    n++;
  };
  /** Where a rocket is, `u` of the way from the rack to its mark. */
  const arc = (from, to, u, out) => out.set(from[0] + (to.x - from[0]) * u, from[1] * (1 - u) + 0.3 * u + 60 * u * (1 - u), from[2] + (to.z - from[2]) * u);
  return {
    mesh,
    /** This frame's, for the job as it is (`s`, jobs.js), or null for none.
     *  `gone` are gates just driven through: [{ x, z, turn, age }]. */
    frame(s, { gone = [], from = [0, 4, 0], car = null, cars = null } = {}) {
      n = 0;
      const eye = shared.uCam.value;
      if (s && s.gates.length) {
        for (let i = 0; i < 2; i++) {
          const g = s.gates[s.gate + i];
          if (!g || s.state === "over") break;
          const big = s.gig.blink ? EYE : 1;
          at.makeRotationY(g.turn).setPosition(g.x + Math.cos(g.turn) * 1.4 * big, (GATE[1] / 2) * big + 0.1, g.z - Math.sin(g.turn) * 1.4 * big);
          put(s.gig.blink ? 5 : 0, i, i, GATE[0] * big, GATE[1] * big);
          // The stretch of road an eye watches.
          if (s.gig.blink && !i) {
            at.makeRotationX(-Math.PI / 2).setPosition(g.x, 0.13, g.z);
            put(1, 0.55 + 0.4 * Math.sin(shared.uTime.value * 5), 0, WIDE * 2.5, WIDE * 2.5);
          }
        }
      }
      for (const [i, q] of (s && s.state !== "over" ? s.nodes : []).entries()) {
        const suit = Boolean(s.gig.reach);
        if (q.done && !suit) continue;
        p.set(q.x, suit ? SUIT[1] / 2 + 0.12 : 3.5, q.z);
        back.copy(eye).sub(p).setY(0).normalize();
        side.crossVectors(UP, back).normalize();
        at.makeBasis(side, UP, back).setPosition(p);
        if (suit) put(6, q.done ? 1 : 0, i, ...SUIT);
        else put(4, 0, i, 4.4, 5.6);
        if (q.done) continue;
        at.makeRotationX(-Math.PI / 2).setPosition(q.x, 0.13, q.z);
        const ring = suit ? s.gig.reach * 2.5 : 9;
        put(1, 0.5 + 0.45 * Math.sin(shared.uTime.value * 2 + i), 0, ring, ring);
      }
      // (Not whoever has been hit already, nor who is behind.)
      for (const m of cars ?? []) {
        const dx = m.x - car.x;
        const dz = m.z - car.z;
        if (m.shove || dx * Math.sin(car.heading) + dz * Math.cos(car.heading) < 4) continue;
        const wide = Math.max(1.4, Math.hypot(dx, dz) * 0.04);
        p.set(m.x, m.y + m.tall + 0.35 + wide / 2, m.z);
        back.copy(eye).sub(p).setY(0).normalize();
        side.crossVectors(UP, back).normalize();
        at.makeBasis(side, UP, back).setPosition(p);
        put(7, 0, 0, wide, wide);
      }
      for (const g of gone) {
        at.makeRotationY(g.turn).setPosition(g.x + Math.cos(g.turn) * 1.4, GATE[1] / 2 + 0.1, g.z - Math.sin(g.turn) * 1.4);
        const swell = s?.gig.blink ? EYE : 1 + g.age * 0.5;
        if (s?.gig.blink) at.setPosition(g.x + Math.cos(g.turn) * 1.4 * EYE, (GATE[1] / 2) * EYE + 0.1, g.z - Math.sin(g.turn) * 1.4 * EYE);
        put(s?.gig.blink ? 5 : 0, 2 + g.age, 0, GATE[0] * swell, GATE[1] * swell);
      }
      for (const r of s?.rockets ?? []) {
        if (r.age < 0) continue;
        const u = r.age / FUSE;
        if (!r.done) {
          at.makeRotationX(-Math.PI / 2).setPosition(r.x, 0.14, r.z);
          put(1, Math.min(u, 1), 0, BLAST * 2.5, BLAST * 2.5);
          // On its way: turned about its own line to face the lens.
          arc(from, r, Math.min(u, 0.995), p);
          arc(from, r, Math.min(u + 0.02, 1.015), q);
          on.copy(q).sub(p).normalize();
          back.copy(eye).sub(p);
          side.crossVectors(on, back).normalize();
          back.crossVectors(side, on);
          at.makeBasis(side, on, back).setPosition(p);
          put(2, u, r.x, 0.9, 5.4);
        } else {
          p.set(r.x, 1.7, r.z);
          // (One that hit goes off against the car's flank, and goes with it:
          // where it fell is under the lens by then.)
          if (r.hit && car) {
            const [fx, fz] = [Math.sin(car.heading), Math.cos(car.heading)];
            const side_ = (r.x - car.x) * fz - (r.z - car.z) * fx >= 0 ? 1 : -1;
            r.side ??= side_;
            p.set(car.x + fz * r.side * 2.1 + fx * 0.8, 1.25, car.z - fx * r.side * 2.1 + fz * 0.8);
          }
          back.copy(eye).sub(p).normalize();
          side.crossVectors(UP, back).normalize();
          on.crossVectors(back, side);
          at.makeBasis(side, on, back).setPosition(p.addScaledVector(back, 1.2));
          put(3, r.age - FUSE, r.x + r.z, r.hit ? 5 : 7, r.hit ? 5 : 7);
        }
      }
      mesh.visible = n > 0;
      mesh.count = n;
      if (n) {
        mesh.instanceMatrix.needsUpdate = true;
        what.needsUpdate = true;
      }
    },
    dispose() {
      scene.remove(mesh);
      card.dispose();
      mesh.material.dispose();
      mesh.dispose();
    },
  };
}
