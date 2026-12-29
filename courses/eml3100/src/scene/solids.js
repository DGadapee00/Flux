/**
 * Shapes the pictures of real equipment share: turned vessels cut open down the middle, rods, bent tubes,
 * and water that takes its colour from its temperature.
 */
import { M, THREE, fatLine } from '@flux/shells/scene/stage.js';

const { PI, cos, max, min, sin } = Math;
// Blue through violet to red. Going through white, as a gas does, would leave warm water looking grey.
const COOL = new THREE.Color(M.blue);
const WARM = new THREE.Color(0x9a4fc0);
const HOT = new THREE.Color(M.red);
const water = new THREE.Color();
/** Water's colour: 0 is the coldest in the picture, 1 the hottest. */
export function waterColour(f) {
  const g = 2 * min(1, max(0, f));
  return g < 1 ? water.copy(COOL).lerp(WARM, g) : water.copy(WARM).lerp(HOT, g - 1);
}
export const pts = (list) => list.map(([x, y]) => new THREE.Vector2(x, y));
export const std = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...more });

/** Points of a quarter ellipse from (r, y) up, or down, to the axis. */
export const dome = (r, y, h, n = 14) => Array.from({ length: n }, (_, i) => [r * cos((i / (n - 1)) * (PI / 2)), y + h * sin((i / (n - 1)) * (PI / 2))]);

/** The part of an inner profile, listed from the bottom up, that lies under `level`. */
function wet(inner, level) {
  const out = [];
  for (let i = 0; i < inner.length; i++) {
    const [r, y] = inner[i];
    if (y <= level) { out.push([r, y]); continue; }
    const [r0, y0] = inner[i - 1];
    out.push([r0 + ((r - r0) * (level - y0)) / (y - y0), level]);
    break;
  }
  if (out.at(-1)[0] > 1e-6) out.push([0, out.at(-1)[1]]);
  return out;
}
const back = (profile) => new THREE.LatheGeometry(pts(profile), 40, PI / 2, PI);
export const face = (profile) => new THREE.ShapeGeometry(new THREE.Shape(pts([...profile, ...profile.slice().reverse().map(([r, y]) => [-r, y])])));

/** A vessel cut open: its wall in section, the inside behind it, and the water. `open` leaves the top off. */
export function cutaway(group, { outer, inner, wall, lining = 0x8f9196, open = false }) {
  const add = (geometry, material, z = 0) => {
    const o = new THREE.Mesh(geometry, material);
    o.position.z = z;
    group.add(o);
    return o;
  };
  add(back(inner), std(lining, { side: THREE.DoubleSide, metalness: 0.35, roughness: 0.45 }));
  for (const k of [1, -1]) {
    const ring = [...outer, ...inner.slice().reverse()].map(([r, y]) => [k * r, y]);
    add(new THREE.ShapeGeometry(new THREE.Shape(pts(ring))), std(wall, { roughness: 0.95, side: THREE.DoubleSide }), 0.01);
  }
  const edge = (profile) => {
    const half = open ? profile.filter(([r]) => r > 1e-6) : profile;
    const run = open ? [...half.slice().reverse(), ...half.map(([r, y]) => [-r, y])] : [...half, ...half.slice().reverse().map(([r, y]) => [-r, y])];
    group.add(fatLine(run.flatMap(([x, y]) => [x, y, 0.03]), { color: 0xd3cdc7, width: 2.2 }));
  };
  edge(outer);
  edge(inner);
  const deep = add(new THREE.BufferGeometry(), std(0xffffff, { side: THREE.DoubleSide, roughness: 0.35 }));
  const front = add(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }), 0.005);
  let was = null;
  return {
    fill(level) {
      if (level === was) return;
      was = level;
      const p = wet(inner, level);
      for (const o of [deep, front]) o.geometry.dispose();
      deep.geometry = back(p.map(([r, y]) => [r * 0.96, y]));
      front.geometry = face(p);
    },
    colour(f) {
      front.material.color.copy(waterColour(f));
      deep.material.color.copy(water).multiplyScalar(0.85);
    },
  };
}

export const part = (group, geometry, material, [x, y, z] = [0, 0, 0]) => {
  const o = new THREE.Mesh(geometry, material);
  o.position.set(x, y, z);
  group.add(o);
  return o;
};
export const rod = (r, h) => new THREE.CylinderGeometry(r, r, h, 24);
export const tube = (list, r, n = 60) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(list.map((q) => new THREE.Vector3(...q)), false, 'catmullrom', 0.12), n, r, 12);
