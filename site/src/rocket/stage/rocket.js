import * as THREE from 'three';
import { FLANGE as F } from '@flux/subjects/design/flange.js';
import { matte, metal } from './metal.js';
import { buildJoint } from './joint.js';
import { ease, mesh, revolve } from './solids.js';

/**
 * The whole rocket, in metres, cut open along its length. It is invented, at the size of a small launcher:
 * 18 m tall and as wide as the oxygen tank the flange numbers use. The joint inside it is the real one, at true scale.
 */
export const TALL = 18;
const R = F.tank.diameterM / 2 + 0.02;
const IN = 0.0254;
/** Where the sealing face is. */
export const JOINT = new THREE.Vector3(0.26, 11.53, 0.2);

export function buildRocket() {
  const root = new THREE.Group();
  const skin = matte(0xe9e8e4, 0.55, { side: THREE.DoubleSide });
  const inside = matte(0xb9b7b0, 0.8, { side: THREE.DoubleSide });
  const alu = metal({ color: 0xb9bfc6, rough: 0.42, rings: 0, aniso: 0 });
  const dark = metal({ color: 0x6f747b, rough: 0.45, rings: 0, aniso: 0 });
  const steel = metal({ color: 0xc4c8cd, rough: 0.34, rings: 0, aniso: 0 });
  const nozzle = metal({ color: 0x5b5550, rough: 0.5, rings: 0, aniso: 0.4, side: THREE.DoubleSide });
  const carbon = matte(0x23262b, 0.35);
  const oxygen = matte(0x7cc4dc, 0.4);
  const methane = matte(0xd9d4c8, 0.45);
  const put = (geometry, material, x = 0, y = 0, z = 0) => { const m = mesh(geometry, material); m.position.set(x, y, z); root.add(m); return m; };

  // Skins: the far half and a little more, so that the cut edges show.
  const [from, sweep] = [Math.PI * 0.45, Math.PI * 1.1];
  const shell = (y0, y1, r0 = R, r1 = R) => {
    put(new THREE.CylinderGeometry(r1, r0, y1 - y0, 72, 1, true, from, sweep), skin, 0, (y0 + y1) / 2);
    put(new THREE.CylinderGeometry(r1 - 0.012, r0 - 0.012, y1 - y0, 72, 1, true, from, sweep), inside, 0, (y0 + y1) / 2);
  };
  shell(1.0, 10.1);
  shell(10.16, 11.0);
  shell(11.06, 15.35);
  const ogive = Array.from({ length: 21 }, (_, i) => { const t = i / 20; return new THREE.Vector2(Math.max(0.01, R * Math.sqrt(1 - t ** 2.1)), 15.41 + t * (TALL - 15.41)); });
  put(new THREE.LatheGeometry(ogive, 72, from, sweep), skin);
  put(new THREE.LatheGeometry(ogive.map((p) => new THREE.Vector2(Math.max(0.005, p.x - 0.012), p.y - 0.01)), 72, from, sweep), inside);
  for (const y of [1.0, 10.13, 11.03, 15.38]) put(new THREE.TorusGeometry(R - 0.01, 0.022, 8, 72, sweep).rotateX(Math.PI / 2).rotateY(from - Math.PI / 2 + sweep), alu, 0, y);

  const tank = (y0, y1, r, material) => {
    const dome = r * 0.55;
    const half = Array.from({ length: 13 }, (_, i) => (i / 12) * (Math.PI / 2));
    const pts = [...half.map((a) => [r * Math.sin(a), y0 + dome - dome * Math.cos(a)]), ...half.map((a) => [r * Math.cos(a), y1 - dome + dome * Math.sin(a)])];
    put(revolve(pts, { seg: 72 }), material);
    for (const y of [y0 + dome, y1 - dome]) put(new THREE.CylinderGeometry(r + 0.006, r + 0.006, 0.03, 72, 1, true), alu, 0, y);
  };
  tank(1.75, 5.0, R - 0.05, methane);
  tank(5.15, 9.6, R - 0.05, oxygen);
  tank(11.95, 13.0, 0.43, methane);
  tank(13.12, 14.75, R - 0.05, oxygen);

  /** An engine: chamber, throat and bell. `y` is the throat. */
  const engine = (x, y, z, s) => {
    const pts = [[0.62, 1.5], [0.62, 0.75], [0.3, 0.05], [0.3, -0.05], ...Array.from({ length: 12 }, (_, i) => { const t = (i + 1) / 12; return [0.3 + 1.35 * t ** 0.62, -0.05 - 2.9 * t]; })];
    const bell = [...pts, ...[...pts].reverse().map(([r, q]) => [r - 0.05, q])];
    put(revolve(bell.map(([r, q]) => [r * s, q * s]), { seg: 56 }), nozzle, x, y, z);
    put(revolve(ease([[0, 1.5], [0.7, 1.5], [0.7, 1.75], [0, 1.75]].map(([r, q]) => [r * s, q * s]), { 1: 0.01, 2: 0.01 }), { seg: 40 }), dark, x, y, z);
  };
  for (let k = 0; k < 8; k++) engine(0.42 * Math.cos((k * Math.PI) / 4), 0.62, 0.42 * Math.sin((k * Math.PI) / 4), 0.1);
  engine(0, 0.62, 0, 0.1);
  engine(0, 10.85, 0, 0.19);
  put(new THREE.CylinderGeometry(R - 0.04, R - 0.04, 0.04, 72), alu, 0, 1.0);
  // Thrust frame: a cone of struts from the second stage's skin ring to its engine.
  for (let k = 0; k < 8; k++) {
    const a = ((k + 0.5) * Math.PI) / 4;
    if (Math.sin(a) > 0.8) continue;
    const [p, q] = [new THREE.Vector3(0.12 * Math.cos(a), 11.2, 0.12 * Math.sin(a)), new THREE.Vector3((R - 0.014) * Math.cos(a), 11.85, (R - 0.014) * Math.sin(a))];
    const strut = put(new THREE.CylinderGeometry(0.013, 0.013, p.distanceTo(q), 12), dark);
    strut.position.copy(p).add(q).multiplyScalar(0.5);
    strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize());
  }
  for (const [x, z] of [[-0.2, -0.1], [0.2, -0.1]]) put(new THREE.SphereGeometry(0.19, 40, 28), carbon, x, 14.98, z);
  // Payload: a small satellite on its ring.
  put(new THREE.CylinderGeometry(0.2, 0.32, 0.18, 40), alu, 0, 15.52);
  put(new THREE.BoxGeometry(0.62, 0.8, 0.5), matte(0xc79a4a, 0.4), 0, 16.02);
  put(new THREE.BoxGeometry(0.03, 0.74, 0.46), matte(0x24407a, 0.3), 0.34, 16.02);
  put(new THREE.BoxGeometry(0.03, 0.74, 0.46), matte(0x24407a, 0.3), -0.34, 16.02);

  // The oxygen line: out of the tank, down past the methane tank, through the joint and into the engine.
  const r = (F.hub / 2) * IN;
  const pipe = (points, material) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.35), 120, r, 28), material);
  const { x, y, z } = JOINT;
  pipe([[0.1, 13.2, 0.36], [0.17, 13.09, 0.44], [0.25, 13.02, 0.5], [0.27, 12.86, 0.52], [0.27, 12.4, 0.52], [0.27, 12.1, 0.51], [x, 11.86, 0.32], [x, 11.72, z], [x, y + 0.08, z]], steel);
  pipe([[x, y - 0.04, z], [x, y - 0.14, z], [x - 0.05, y - 0.215, z - 0.04], [0.1, y - 0.25, 0.08]], dark);
  // MV-01, on the engine's side of the joint.
  put(new THREE.CylinderGeometry(0.036, 0.036, 0.055, 32), alu, x, y - 0.115, z);
  put(new THREE.CylinderGeometry(0.022, 0.022, 0.07, 24).rotateX(Math.PI / 2), alu, x, y - 0.115, z + 0.055);
  put(new THREE.BoxGeometry(0.05, 0.05, 0.045), matte(0x3a3f46, 0.5), x, y - 0.115, z + 0.1);
  // The bracket that holds the line, and PT-02 beside it.
  put(new THREE.BoxGeometry(0.012, 0.03, 0.16), alu, x + 0.028, y + 0.2, z + 0.06);
  put(new THREE.CylinderGeometry(0.011, 0.011, 0.06, 20).rotateZ(Math.PI / 2), steel, x + 0.055, y + 0.13, z);

  // Someone 1.75 m tall, standing beside it.
  const coat = matte(0x565c64, 0.9);
  const body = put(new THREE.CapsuleGeometry(0.17, 1.12, 8, 20), coat, -1.5, 0.72, 0.4);
  body.scale.set(1, 1, 0.65);
  put(new THREE.SphereGeometry(0.115, 24, 16), coat, -1.5, 1.6, 0.4);

  const joint = buildJoint();
  joint.root.scale.setScalar(IN);
  joint.root.position.copy(JOINT);
  root.add(joint.root);
  return { root, joint };
}
