import * as THREE from 'three';
import { FLANGE as F } from '@flux/subjects/design/flange.js';

/**
 * What the parts are made of, and the light they stand in. Turned metal catches light in a fan, because the
 * tool leaves fine rings. `metal` gets that from anisotropy, with the rings running along each part's tangent.
 */

/** Where the bolt holes are, in the plane of the sealing face. The shader cuts them, so any face can have them. */
export const HOLES = Array.from({ length: F.bolts }, (_, k) => {
  const a = (k * 2 * Math.PI) / F.bolts; // the first is on the cut, as in the drawing's section
  return new THREE.Vector2((F.boltCircle / 2) * Math.cos(a), (F.boltCircle / 2) * Math.sin(a));
});

const HEAD = /* glsl */ `
varying vec3 vAt;
uniform float uFrost, uRings, uBore;
uniform vec2 uHoles[${F.bolts}];
uniform float uDeep[${F.bolts}];
float hash1(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float rings(float x) { float i = floor(x); return mix(hash1(i), hash1(i + 1.0), smoothstep(0.0, 1.0, x - i)); }
float speck(vec3 p) { vec3 i = floor(p), f = smoothstep(0.0, 1.0, p - i); float a = 0.0;
  for (int k = 0; k < 8; k++) { vec3 o = vec3(float(k & 1), float((k >> 1) & 1), float((k >> 2) & 1)); vec3 w = mix(1.0 - f, f, o); a += w.x * w.y * w.z * hash1(dot(i + o, vec3(1.0, 57.0, 113.0))); }
  return a; }
`;

/**
 * A metal surface. `rings` is how strongly the tool marks show, `holes` cuts the bolt holes,
 * `frost` (0 to 1, through `userData.frost`) whitens it as it is chilled.
 */
export function metal({ color = 0xc8ccd1, rough = 0.3, rings = 0.5, holes = false, aniso = 0.7, metalness = 1, side = THREE.FrontSide } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color, metalness, roughness: rough, anisotropy: aniso, side });
  const uniforms = {
    uFrost: { value: 0 }, uRings: { value: rings }, uBore: { value: holes ? F.hole / 2 : 0 }, uHoles: { value: HOLES },
    // How far each hole has been drilled, measured down from the hub side. 9 is right through.
    uDeep: { value: HOLES.map(() => 9) },
  };
  m.userData.uniforms = uniforms;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${HEAD}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (uBore > 0.0) for (int k = 0; k < ${F.bolts}; k++) if (uDeep[k] > 0.01 && distance(vAt.xz, uHoles[k]) < uBore && vAt.y > ${F.thickness.toFixed(3)} - uDeep[k] + 0.001) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float ice = uFrost <= 0.0 ? 0.0 : smoothstep(0.0, 0.6, uFrost * 1.5 - 0.55 * speck(vAt * 5.0) - 0.25 * speck(vAt * 19.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.91, 0.96), ice * 0.92);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float across = length(vAt.xz) * 90.0, along = vAt.y * 90.0;
        // Marks finer than a pixel are left out, so they never shimmer.
        float mark = (rings(across) - 0.5) * (1.0 - smoothstep(0.25, 0.9, fwidth(across))) + (rings(along) - 0.5) * (1.0 - smoothstep(0.25, 0.9, fwidth(along)));
        roughnessFactor = clamp(roughnessFactor + uRings * 0.16 * mark, 0.05, 1.0);
        roughnessFactor = mix(roughnessFactor, 0.95, ice);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - ice;');
  };
  // Materials with the same shape of shader share a program.
  m.customProgramCacheKey = () => 'flux-metal';
  return m;
}

/** Something that is not metal: a seal, a paint, a label's paper. */
export const matte = (color, rough = 0.6, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...o });

/** The light: a pale room with long softboxes and a few dark flags. Metal shows what stands round it. */
export function studio(renderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x8d9299);
  const box = (w, h, x, y, z, power, tint = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  box(10, 6, -7, 8, 5, 5.5);
  box(3.4, 14, 11, 2, 4, 4.2, 0xfff3e4);
  box(16, 3, 0, 5, -11, 4, 0xe4edff);
  box(3, 12, -11, 0, -3, 3, 0xe4edff);
  box(7, 2, 2, 1, 12, 1.8);
  box(24, 24, 0, -9, 0, 0.42, 0xcfc8bd);
  box(4, 12, 5, 0, 10, 0.05);
  box(3, 12, -10, 0, 5, 0.06);
  const maker = new THREE.PMREMGenerator(renderer);
  const map = maker.fromScene(room, 0.02).texture;
  maker.dispose();
  return map;
}
