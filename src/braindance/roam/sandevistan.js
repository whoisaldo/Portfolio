// src/braindance/roam/sandevistan.js: the Sandevistan, in the S4.
//
// Held on Shift, for four seconds at most: the world all but stops and goes
// to one green, and the S4, still itself in its own colours, leaves a fan of
// itself behind it.
//
//   the charge   what there is of it, when it may start, and how fast
//                everything goes meanwhile (createCharge, plain sums).
//   the green    the finished picture by its brightness alone, in six flat
//                values (tones.js), inside a hard-edged circle that runs out
//                from the car over the whole frame, and back into it at the
//                end. In a fist fight it runs out from the player's own hands
//                (`tint`), and nothing else here is drawn.
//   the car      kept out of the green by a mask of its own: the S4's own
//                parts drawn once more into a small target, white, with a
//                dark line round them so that no green gets under its edge.
//   the fan      and the shards (fan.js), drawn into a picture of their own
//                and laid over the green, under the car.
//
// An effect of its own at the end of the city's chain, like picture.js and
// before it, so an impact frame is over all of this. At rest it costs a
// branch, and neither target is drawn.
import * as THREE from "three";
import { BlendFunction, Effect } from "postprocessing";
import { silhouette } from "../../world/sandevistan.js";
import { COVERED } from "./picture.js";
import { CALM_COPIES, COPIES, createFan, createShards } from "./fan.js";
import { TONED, paint, tone } from "./tones.js";

export const LASTS = 4; // seconds of it in a full charge
export const REFILL = 10; // seconds it takes to fill
export const WORLD = 0.08; // how fast the world goes, of its own pace
export const CAR = 0.85; // and the S4
export const OUT = 0.22; // seconds the green takes over the frame
export const BACK = 0.3; // and to leave it
export const AFTER_IMPACT = 0.5; // seconds after an impact frame it will not start
const LEAST = 0.6 / LASTS; // of the charge, to start on
const STAYS = 0.4; // seconds it is on at least, and off between two: with
const RESTS = 0.4; // OUT and BACK, never two of them in a second

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (k) => k * k * (3 - 2 * k);

/** What is in it and how far it is on. */
export function createCharge({ reduced = false } = {}) {
  let charge = 1;
  let lasts = LASTS; // (more of it can be had: wares.js)
  let on = false;
  let k = 0; // how far the green is over the frame
  let time = Infinity; // seconds since it last went on or off
  let ready = true; // the key has been let go since it last ran out
  let impact = Infinity;
  const s = {
    get charge() {
      return charge;
    },
    get on() {
      return on;
    },
    get k() {
      return k;
    },
    /** How fast the world goes now, and how fast the S4 does. */
    get world() {
      return 1 - (1 - WORLD) * smooth(k);
    },
    get car() {
      return 1 - (1 - CAR) * smooth(k);
    },
    /** One frame: whether it is `held`, `can` it be on here at all, and
     *  whether an impact frame is up. "on" or "off" as it changes. */
    step(dt, { held = false, can = true, hit = false } = {}) {
      time += dt;
      impact = hit ? 0 : impact + dt;
      if (!held) ready = true;
      let said = "";
      if (on) {
        charge = Math.max(0, charge - dt / lasts);
        if (charge <= 0) ready = false;
        if (charge <= 0 || !can || hit || (!held && time >= STAYS)) {
          on = false;
          time = 0;
          said = "off";
        }
      } else {
        charge = Math.min(1, charge + dt / REFILL);
        if (held && ready && can && charge >= LEAST && impact >= AFTER_IMPACT && time >= BACK + RESTS) {
          on = true;
          time = 0;
          said = "on";
        }
      }
      k = clamp(k + (on ? dt / (reduced ? BACK : OUT) : -dt / BACK), 0, 1);
      return said;
    },
    /** How many seconds a full one is from now on. */
    fit(seconds = LASTS) {
      lasts = seconds;
    },
    /** Off at once. What is in it stays in it. */
    clear() {
      on = false;
      k = 0;
      time = impact = Infinity;
    },
  };
  return s;
}

const FRAG = /* glsl */ `
  uniform float uOn;
  ${TONED}
  uniform sampler2D uMask;
  uniform sampler2D uFan;
  uniform float uDrawn;
  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec3 col = inputColor.rgb;
    if (uOn > 0.0) {
      float in_ = within(uv, resolution);
      col = mix(col, toned(bright(texture2D(inputBuffer, uv).rgb)), clamp(in_ + 0.5, 0.0, 1.0) * uFade);
      float s = resolution.y / 900.0;
      if (uDrawn > 0.0) {
        vec4 fan = texture2D(uFan, uv) * clamp(in_ + 0.5, 0.0, 1.0) * uFade;
        col = col * (1.0 - fan.a) + fan.rgb;
      }
      // Its front: a hard bright band, and a dark line ahead of it.
      if (in_ > -5.0 * s && in_ < 13.0 * s) col = in_ < 0.0 ? uGreens[0] : uGreens[5];
      if (uDrawn > 0.0) {
        // The S4, as it is and a little brighter, in one dark line.
        float car = texture2D(uMask, uv).r;
        float near = car;
        vec2 o = 1.7 * s / resolution;
        for (int i = 0; i < 8; i++) {
          float a = float(i) * 0.7853982;
          near = max(near, texture2D(uMask, uv + o * vec2(cos(a), sin(a))).r);
        }
        col = mix(col, vec3(0.0015, 0.0022, 0.0030), near);
        vec3 own = inputColor.rgb;
        own = own * 1.9 + 0.004;
        col = mix(col, own, car);
      }
    }
    outputColor = vec4(col, inputColor.a);
  }
`;

class SandevistanEffect extends Effect {
  constructor() {
    super("Sandevistan", FRAG, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map([
        ["uOn", new THREE.Uniform(0)],
        ...["uFrom", "uReach", "uFade", "uGreens", "uSteps"].map((name) => [name, tone[name]]),
        ["uMask", new THREE.Uniform(null)],
        ["uFan", new THREE.Uniform(null)],
        ["uDrawn", new THREE.Uniform(0)],
      ]),
    });
    this.before = null;
    this.depth = null;
  }

  update(renderer) {
    this.before?.(renderer);
  }

  setDepthTexture(texture) {
    this.depth = texture;
  }

  setSize(width, height) {
    this.size = [width, height];
  }
}

export function createSandevistan({ reduced = false } = {}) {
  const effect = new SandevistanEffect();
  const u = (name) => effect.uniforms.get(name);
  const charge = createCharge({ reduced });
  const copies = reduced ? CALM_COPIES : COPIES;
  const target = (name, options) => {
    const t = new THREE.WebGLRenderTarget(1, 1, { samples: 4, ...options });
    t.texture.name = name;
    return t;
  };
  const mask = target("Sandevistan.Mask", { format: THREE.RedFormat, depthBuffer: false });
  const picture = target("Sandevistan.Fan", {});
  u("uMask").value = mask.texture;
  u("uFan").value = picture.texture;
  const shared = {
    uDepth: { value: null },
    uSize: { value: new THREE.Vector2(1, 1) },
    uUnproject: { value: new THREE.Matrix4() },
    uToCar: { value: new THREE.Matrix4() },
  };
  // What is drawn into each. Every matrix is set by hand.
  const over = new THREE.Scene();
  const stencil = new THREE.Scene();
  over.matrixWorldAutoUpdate = stencil.matrixWorldAutoUpdate = false;
  const white = new THREE.ShaderMaterial({
    name: "sandevistan_mask",
    side: THREE.DoubleSide,
    blending: THREE.NoBlending,
    depthTest: false,
    depthWrite: false,
    uniforms: shared,
    vertexShader: /* glsl */ `
      varying float vZ;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vZ = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      ${COVERED}
      varying float vZ;
      void main() {
        if (covered(vZ - 0.1)) discard;
        gl_FragColor = vec4(1.0);
      }`,
  });
  let camera = null;
  let car = null;
  let rain = null;
  let fan = null;
  const shards = reduced ? null : createShards(over, shared, { copies });
  const clearing = new THREE.Color();
  const point = new THREE.Vector3();
  const eye = new THREE.Vector3();
  const look = new THREE.Vector3();
  const where = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() };
  let step = 0;
  let hands = 0; // how far a fight's is over the frame
  let won = 0; // and a job's win, round the S4

  // The S4's solid parts and its glass, whichever of its bodies is drawn.
  const parts = () => {
    const found = [];
    car.traverseVisible((o) => o.isMesh && o.material.isMeshStandardMaterial && found.push(o));
    return found;
  };
  const cut = () => {
    stencil.clear();
    for (const o of parts()) {
      const m = new THREE.Mesh(o.geometry, white);
      m.frustumCulled = false;
      m.matrixAutoUpdate = false;
      m.matrixWorld = o.matrixWorld; // the part's own, wherever it goes
      stencil.add(m);
    }
  };

  const draw = (renderer) => {
    const [w, h] = effect.size;
    for (const t of [mask, picture]) if (t.width !== w || t.height !== h) t.setSize(w, h);
    shared.uDepth.value = effect.depth;
    shared.uSize.value.set(w, h);
    shared.uUnproject.value.copy(camera.projectionMatrixInverse);
    const alpha = renderer.getClearAlpha();
    renderer.getClearColor(clearing);
    renderer.setClearColor(0x000000, 0);
    for (const [t, scene] of [[picture, over], [mask, stencil]]) {
      renderer.setRenderTarget(t);
      renderer.clear();
      renderer.render(scene, camera);
    }
    renderer.setClearColor(clearing, alpha);
  };

  // As the chain runs: the city has placed its camera by now.
  effect.before = (renderer) => {
    const k = Math.max(charge.k, won);
    const live = Boolean(camera && car && effect.size && effect.depth) && (k > 0 || fan?.trail.count > 0);
    u("uOn").value = live || hands > 0 ? 1 : 0;
    u("uDrawn").value = live ? 1 : 0;
    if (reduced) {
      u("uFade").value = Math.max(k, hands);
      u("uReach").value = u("uOn").value ? 9 : -1;
    } else if (!live) {
      u("uFrom").value.set(0.5, 0.36);
      u("uReach").value = hands > 0 ? Math.hypot(0.5 * (camera?.aspect ?? 1), 0.64) * hands + 0.03 : -1;
    }
    if (!live) return;
    camera.updateMatrixWorld();
    if (!reduced) {
      // From the middle of the car, to the furthest corner of the frame.
      point.setFromMatrixPosition(car.matrixWorld);
      point.y += 0.7;
      point.applyMatrix4(camera.matrixWorldInverse);
      const from = u("uFrom").value;
      if (point.z < -0.5) {
        point.applyMatrix4(camera.projectionMatrix);
        from.set(point.x * 0.5 + 0.5, point.y * 0.5 + 0.5);
      } else from.set(0.5, 0.4);
      const far = Math.hypot(Math.max(from.x, 1 - from.x) * camera.aspect, Math.max(from.y, 1 - from.y)) + 0.03;
      u("uReach").value = k > 0 ? far * k : -1;
    }
    eye.setFromMatrixPosition(camera.matrixWorld);
    look.set(0, 0, -1).transformDirection(camera.matrixWorld).add(eye);
    fan?.draw(eye);
    shards?.draw(step, smooth(clamp(charge.k * 1.6 - 0.6, 0, 1)), eye, look, where.p.distanceTo(eye));
    draw(renderer);
  };

  return {
    effect,
    charge,
    setCamera(cam) {
      camera = cam;
    },
    /** Free roam is loading: the S4 the fan is cut from, and its programs. */
    async load({ car: s4, scene, renderer }) {
      if (!s4 || car) return;
      car = s4;
      rain = scene.getObjectByName("rain")?.material.uniforms.uOpacity ?? null;
      try {
        const shape = await silhouette(car, parts(), true, 11000);
        fan = createFan(over, shared, shape, { copies, calm: reduced });
        shape.dispose();
      } catch (err) {
        if (import.meta.env?.DEV) console.warn("[roam] no fan", err);
      }
      cut();
      const hidden = over.children.filter((o) => !o.visible);
      for (const o of hidden) o.visible = true;
      try {
        await Promise.all([over, stencil].map((s) => renderer.compileAsync(s, camera)));
        if (effect.size && effect.depth) {
          const was = renderer.getRenderTarget();
          draw(renderer);
          renderer.setRenderTarget(was);
        }
      } finally {
        for (const o of hidden) o.visible = false;
      }
    },
    /** How the world and the car go this frame: `charge.step`, and what it
     *  sets off. */
    step(dt, asked) {
      const said = charge.step(dt, asked);
      if (said === "on") {
        if (car) cut();
        fan?.trail.start();
        shards?.start(eye.copy(camera.position), camera.getWorldDirection(look).add(eye));
      } else if (said === "off") fan?.trail.stop();
      return said;
    },
    /** One frame, the S4 where it is drawn: `dt` the frame's, `world` the
     *  world's. */
    frame(dt, world) {
      step = world;
      if (!car) return;
      car.matrixWorld.decompose(where.p, where.q, where.s);
      if (dt > 0) fan?.trail.frame(dt, where.p, where.q);
      // The rain hangs in short bright dashes.
      if (rain) rain.value = 1 + 5 * smooth(Math.max(charge.k, tone.uAll.value ? 0 : hands));
    },
    /** On foot, in a fight (brawl.js): how far over the frame it is, 0..1, and
     *  in which paint, the city in what `light`. */
    tint(k, name = "slow", light = "night") {
      if (!k && !hands) return;
      hands = k;
      paint(k ? name : "slow", light);
    },
    /** A job won (held.js): how far the city has gone to its colours, with
     *  the S4 in its own. */
    hold(k, light) {
      if (!k && !won) return;
      if (!won && car) cut();
      won = k;
      this.tint(k, "won", light);
    },
    /** The car has been set down somewhere else, or put away. */
    clear() {
      charge.clear();
      won = 0;
      this.tint(0);
      fan?.trail.clear();
      if (rain) rain.value = 1;
    },
    dispose() {
      fan?.dispose();
      shards?.dispose();
      white.dispose();
      mask.dispose();
      picture.dispose();
    },
  };
}
