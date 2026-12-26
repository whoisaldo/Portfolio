// src/three/teardown/finish.js: what everything on the two cars is painted
// with.
//
// Their parts differ in a colour, how rough and how metal it is and how much
// lacquer is on it, and those are numbers, so they ride with the vertices (a
// `tone`, looked up in the car's own list) and one program draws them all: the
// paint, the rubber, the lamps, both cars. A program is what a first visit
// waits for, each of them built by the graphics driver on the spot, and there
// were seventeen. A part with a picture on it, or a light in it, has a
// material of its own on the same program, and a plain one shows a white
// picture. Only the glass, which is seen through and is drawn its far side
// and then its near one, and the one part with a bumpy picture, need others.
import * as THREE from "three";

/** What the plain parts are in: lacquered paint, where a tone has lacquer. */
export const PAINT = { name: "paint", clearcoatRoughness: 0.05 };

// The most tones a car has, for the list's size in the shader. The S6 has 41.
export const TONES = 48;

// `more` is a further change to the shader (drawn.js).
function finished(material, tones, more = null) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTones = tones;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        attribute float tone; uniform vec4 uTones[${TONES * 2}]; varying vec3 vTint; varying vec3 vSurface;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        int own = int(tone + 0.5) * 2;
        vTint = uTones[own].rgb;
        vSurface = vec3(uTones[own].a, uTones[own + 1].xy);`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTint; varying vec3 vSurface;")
      .replace("#include <color_fragment>", "diffuseColor.rgb *= vTint;")
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = roughness * vSurface.x;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = metalness * vSurface.y;")
      .replace(
        "#include <lights_physical_fragment>",
        THREE.ShaderChunk.lights_physical_fragment.replace("material.clearcoat = clearcoat;", "material.clearcoat = clearcoat * vSurface.z;"),
      );
    more?.change(shader);
  };
  material.customProgramCacheKey = () => `finish${more ? `:${more.key}` : ""}`;
  return material;
}

/** `white` is the picture a plain part shows. */
export function createFinish(white) {
  return {
    /** A car's tones, `[r, g, b, roughness, metalness, clearcoat]` each, as
     *  its materials take them. */
    tones(list) {
      if (list.length > TONES) throw new Error(`${list.length} tones, and room for ${TONES}`);
      return { value: Array.from({ length: TONES * 2 }, (_, i) => {
        const [r = 0, g = 0, b = 0, rough = 0, metal = 0, clear = 0] = list[i >> 1] ?? [];
        return i % 2 ? new THREE.Vector4(metal, clear, 0, 0) : new THREE.Vector4(r, g, b, rough);
      }) };
    },
    /**
     * The materials that draw `look`, a material as the cars' file has it
     * (scripts/pack-cars.mjs), in the order they are drawn: one, or two for
     * glass. `pictures` are the file's. `more` changes the shader further;
     * then nothing white is put on a part that has no picture, since that
     * shader asks which have one.
     */
    paint(look, tones, pictures = [], more = null) {
      const none = more ? null : white;
      const glass = look.opacity !== undefined;
      const material = (side) => {
        const made = new THREE.MeshPhysicalMaterial({
          name: look.name,
          roughness: 1,
          metalness: 1,
          clearcoat: 1,
          clearcoatRoughness: look.clearcoatRoughness,
          side,
          ...(glass && { transparent: true, opacity: look.opacity, depthWrite: look.depthWrite }),
          ...(!glass && { map: pictures[look.map] ?? none, emissiveMap: pictures[look.emissiveMap] ?? none }),
          ...(look.normalMap !== undefined && { normalMap: pictures[look.normalMap], normalScale: new THREE.Vector2(...look.normalScale) }),
        });
        if (look.emissive) {
          made.emissive.setRGB(...look.emissive);
          made.emissiveIntensity = look.emissiveIntensity;
        }
        return finished(made, tones, more);
      };
      return glass ? [material(THREE.BackSide), material(THREE.FrontSide)] : [material(THREE.DoubleSide)];
    },
  };
}
