/**
 * A small steel pressure vessel on its side: a rolled shell, two dished heads welded on, two saddles
 * and a dial. The outlet is under the middle, where a tube can join it.
 */
import { M, THREE, markAnswer } from '@flux/shells/scene/stage.js';

const { PI, cos, sin } = Math;
const R = 0.6;
const HALF = 0.62; // from the middle to each weld
const DIAL = { x: -0.42, r: 0.27 };
/** The dial sweeps from lower left to lower right, as a pressure gauge does. */
const angle = (f) => PI * 1.25 - f * PI * 1.5;

export function createPressureVessel(stage) {
  const group = stage.add(new THREE.Group());
  const put = (geometry, material, [x, y, z] = [0, 0, 0]) => {
    const o = new THREE.Mesh(geometry, material);
    o.position.set(x, y, z);
    group.add(o);
    return o;
  };
  const paint = new THREE.MeshStandardMaterial({ color: 0x8794a0, roughness: 0.42, metalness: 0.3 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x55565b, roughness: 0.7, metalness: 0.2 });
  // Shell and heads in one turned profile. A two-to-one ellipse is the usual head.
  const head = (k) => Array.from({ length: 16 }, (_, i) => { const a = (i / 15) * (PI / 2); return new THREE.Vector2(R * sin(a), k * (HALF + (R / 2) * cos(a))); });
  put(new THREE.LatheGeometry([...head(-1), ...head(1).reverse()], 64).rotateZ(PI / 2), paint);
  for (const x of [-HALF, HALF]) put(new THREE.TorusGeometry(R, 0.018, 10, 72).rotateY(PI / 2), new THREE.MeshStandardMaterial({ color: 0xc6ccd1, roughness: 0.6 }), [x, 0, 0]);
  for (const x of [-0.42, 0.72]) {
    put(new THREE.BoxGeometry(0.1, 0.3, 0.8), dark, [x, -0.6, -0.1]);
    put(new THREE.BoxGeometry(0.26, 0.05, 0.9), dark, [x, -0.76, -0.1]);
  }
  put(new THREE.CylinderGeometry(0.17, 0.17, 0.09, 32), dark, [0.25, -R - 0.03, 0]);

  const z = R + 0.06;
  put(new THREE.CylinderGeometry(DIAL.r, DIAL.r, 0.09, 48).rotateX(PI / 2), new THREE.MeshStandardMaterial({ color: 0xc9c3bd, roughness: 0.35, metalness: 0.45 }), [DIAL.x, 0, z - 0.05]);
  put(new THREE.CircleGeometry(DIAL.r * 0.88, 48), new THREE.MeshBasicMaterial({ color: 0xf2eee8 }), [DIAL.x, 0, z]);
  const ink = new THREE.MeshBasicMaterial({ color: 0x26262a });
  for (let i = 0; i <= 6; i++) {
    const a = angle(i / 6);
    put(new THREE.PlaneGeometry(0.05, 0.016), ink, [DIAL.x + 0.19 * cos(a), 0.19 * sin(a), z + 0.005]).rotation.z = a;
  }
  // The needle shows the pressure, so practice hides it.
  const needle = put(new THREE.PlaneGeometry(0.2, 0.026).translate(0.075, 0, 0), new THREE.MeshBasicMaterial({ color: M.red }), [DIAL.x, 0, z + 0.01]);
  markAnswer(needle);
  put(new THREE.CircleGeometry(0.028, 24), ink, [DIAL.x, 0, z + 0.015]);
  return {
    group,
    /** Turn the needle: 0 is no pressure, 1 the end of the scale. */
    read(f) { needle.rotation.z = angle(Math.min(1, Math.max(0, f))); },
  };
}
