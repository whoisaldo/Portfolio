// src/world/daylight.js: night, day and dusk over the city drawn as cel
// animation (uCel 1, glsl.js), and the change from one to the next.
//
// One uniform, uSun, says how much of each there is: x the day, y the dusk,
// both nothing at night, and every surface asks it (glsl.js sunBands and
// sunAir, painted-sky.js, road.js). With both at nothing no line of any
// shader that is new is run, so the night is the night it was.
//
// By day and at dusk the light comes from one side, so what stands between
// it and a wall or a road has a shadow with a hard edge. The built kit is
// drawn once from the sun into a depth texture (as cover.js draws it from
// above for the rain), when the light is asked for and again as districts
// arrive, and never per frame. It is a painter's sun and not a real one: a
// canyon of hundred metre towers would be all shadow, so each lot stands in
// its light only so high (SUNS' cast), lot by lot another height, which cuts
// the shade along a street into slants with the sun between them.
import * as THREE from "three";

const DEG = Math.PI / 180;
// Where the sun stands: its azimuth from east (+x) toward south (+z), its
// height, and how high a lot stands in its light, least and most, in metres;
// `open` is the share of lots that let it by altogether.
const SUNS = {
  day: { azimuth: 45 * DEG, elevation: 35 * DEG, cast: [3, 11], open: 0.25 },
  dusk: { azimuth: 197 * DEG, elevation: 11 * DEG, cast: [5, 21], open: 0.34 },
};
export const sunTo = (name, out = new THREE.Vector3()) => {
  const { azimuth: a, elevation: e } = SUNS[name];
  return out.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e));
};

const TAKES = 0.8;
const STEPS = 12;
/** How far a change that began `t` seconds ago has got, 0 to 1: drawn at
 *  twelve pictures a second. */
export const changed = (t) => Math.min(1, Math.max(0, Math.floor(t * STEPS + 1e-6) / Math.floor(TAKES * STEPS)));

const TALL = 240;

export function createDaylight(renderer, shared, bounds, { reduced = false, size = [8192, 4096] } = {}) {
  const from = new THREE.Vector2();
  const to = new THREE.Vector2();
  let name = "night";
  let began = -1;
  let target = null;
  let baked = null;
  let stage = null;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2);
  const corner = new THREE.Vector3();

  /** The sun's own picture of the city's ground and all that stands on it. */
  const aim = (sun) => {
    const { x0, z0, x1, z1 } = bounds;
    camera.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2).addScaledVector(sunTo(sun), 1200);
    camera.lookAt((x0 + x1) / 2, 0, (z0 + z1) / 2);
    camera.updateMatrixWorld(true);
    const box = new THREE.Box3();
    const top = Math.min(TALL, SUNS[sun].cast[1] + 1);
    for (const x of [x0, x1]) for (const y of [-1, top]) for (const z of [z0, z1]) box.expandByPoint(corner.set(x, y, z).applyMatrix4(camera.matrixWorldInverse));
    Object.assign(camera, { left: box.min.x, right: box.max.x, bottom: box.min.y, top: box.max.y, near: -box.max.z - 2, far: -box.min.z + 2 });
    camera.updateProjectionMatrix();
    // (Half a metre nearer the sun than it is, or a road shades itself.)
    shared.uShadeFrom.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5 - 0.55 / (camera.far - camera.near), 0, 0, 0, 1).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
  };
  // (What stands in the street and was built here, not in the kit: whole.)
  const street = new THREE.Scene();
  const whole = new THREE.ShaderMaterial({ colorWrite: false, side: THREE.DoubleSide, vertexShader: "void main() { gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }", fragmentShader: "void main() { gl_FragColor = vec4(0.0); }" });
  street.overrideMaterial = whole;
  const bake = (root, sun, others) => {
    if (!target) {
      const depth = new THREE.DepthTexture(size[0], size[1], THREE.UnsignedShortType);
      depth.minFilter = depth.magFilter = THREE.NearestFilter;
      target = new THREE.WebGLRenderTarget(size[0], size[1], { depthBuffer: true, depthTexture: depth, generateMipmaps: false });
      stage = new THREE.Scene();
      stage.overrideMaterial = new THREE.ShaderMaterial({
        uniforms: { uCast: { value: new THREE.Vector3() } },
        colorWrite: false,
        side: THREE.DoubleSide,
        vertexShader: `varying vec3 vWorld;
          void main() {
            #ifdef USE_INSTANCING
            vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
            #else
            vec4 w = modelMatrix * vec4(position, 1.0);
            #endif
            vWorld = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
          }`,
        fragmentShader: `uniform vec3 uCast;
          varying vec3 vWorld;
          float dice(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
          void main() {
            vec2 lot = floor(vWorld.xz / vec2(23.0, 19.0));
            float h = dice(lot);
            if (vWorld.y > (h < uCast.z ? 1.2 : mix(uCast.x, uCast.y, dice(lot + 7.0)))) discard;
            gl_FragColor = vec4(0.0);
          }`,
      });
    }
    aim(sun);
    const { cast, open } = SUNS[sun];
    stage.overrideMaterial.uniforms.uCast.value.set(cast[0], cast[1], open);
    const parent = root.parent;
    const hidden = root.children.filter((o) => o.visible && (!o.name.startsWith("kit_") || o.name.includes("plant")));
    for (const o of hidden) o.visible = false;
    stage.add(root);
    const before = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(target);
      renderer.clear(true, true, false);
      renderer.render(stage, camera);
      if (others.length) {
        const autoClear = renderer.autoClear;
        renderer.autoClear = false;
        for (const geometry of others) {
          const mesh = new THREE.Mesh(geometry, whole);
          mesh.frustumCulled = false;
          street.add(mesh);
        }
        renderer.render(street, camera);
        street.clear();
        renderer.autoClear = autoClear;
      }
    } finally {
      renderer.setRenderTarget(before);
      parent?.add(root);
      for (const o of hidden) o.visible = true;
    }
    shared.uShade.value = target.depthTexture;
    sunTo(sun, shared.uSunTo.value);
  };

  return {
    get name() {
      return name;
    },
    /** 1 at night, 0 by day and at dusk: what only the night has. */
    get night() {
      return 1 - shared.uSun.value.x - shared.uSun.value.y;
    },
    /** Go to night, day or dusk. */
    go(want, now) {
      if (want === name || (want !== "night" && !SUNS[want])) return;
      name = want;
      from.copy(shared.uSun.value);
      to.set(want === "day" ? 1 : 0, want === "dusk" ? 1 : 0);
      began = now;
    },
    /** Once a frame, before anything is drawn. `built` is how many districts
     *  the city under `root` has: one more, and its shadows are drawn again;
     *  and as `others()` has what else stands in its streets by now. */
    update(root, now, built, others = () => []) {
      if (name !== "night") {
        const cast = others();
        const is = `${name}${built}/${cast.length}`;
        if (baked !== is) bake(root, name, cast);
        baked = is;
      }
      if (began < 0) return;
      const k = reduced ? 1 : changed(now - began);
      shared.uSun.value.lerpVectors(from, to, k);
      if (k >= 1) began = -1;
    },
    dispose() {
      target?.dispose();
      target?.depthTexture?.dispose();
      stage?.overrideMaterial.dispose();
      whole.dispose();
    },
  };
}
