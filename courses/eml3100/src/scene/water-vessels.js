/**
 * Three vessels of water, cut open down the middle: a storage heater, a kettle and a stirred jar. The
 * water takes its colour from its temperature. The element glows while the power is on, and the paddle
 * turns with the time. Red arrows show the heat that leaks out.
 *
 * The heater grows with the cube root of its litres. The kettle and the jar keep their size and fill up.
 */
import { M, Arrow, THREE } from '@flux/shells/scene/stage.js';
import { cutaway, dome, part, pts, rod, std, tube } from './solids.js';

const { PI, cbrt, cos, max, min, sin } = Math;
const COLD = new THREE.Color(0x3a3a3d);
const GLOW = new THREE.Color(0xff6a2b);
function heater() {
  const group = new THREE.Group();
  const outer = [[0, 0.35], [1.2, 0.35], [1.2, 6.35], ...dome(1.2, 6.35, 0.3).slice(1)];
  const inner = [[0, 0.5], ...dome(1, 0.78, -0.28).slice(0, -1).reverse(), [1, 6.05], ...dome(1, 6.05, 0.4).slice(1)];
  const body = cutaway(group, { outer, inner, wall: 0xcdb985 });
  const element = part(group, tube([[1.24, 1.42, 0.05], [0, 1.42, 0.05], [-0.55, 1.42, 0.05], [-0.66, 1.29, 0.05], [-0.55, 1.16, 0.05], [0, 1.16, 0.05], [1.24, 1.16, 0.05]], 0.055), std(0x3a3a3d, { metalness: 0.3 }));
  part(group, new THREE.BoxGeometry(0.16, 0.62, 0.4), std(0x77767a), [1.28, 1.29, 0]);
  // Cold water goes to the bottom down a long tube. Hot water leaves from the top.
  part(group, rod(0.075, 5.1), std(0xb9d3dc), [-0.45, 4.55, 0.02]);
  part(group, rod(0.095, 0.6), std(M.blue), [-0.45, 6.95, 0]);
  part(group, rod(0.095, 0.75), std(M.red), [0.45, 6.87, 0]);
  for (const x of [-0.85, 0.85]) part(group, rod(0.09, 0.35), std(0x5a595c), [x, 0.17, 0]);
  return { group, body, element, half: 1.2, tall: 7.25, sides: 0.62, level: () => 99 };
}

function kettle() {
  const group = new THREE.Group();
  const outer = [[0, 0.45], [1.15, 0.45], [1.15, 0.6], [0.88, 3.75]];
  const inner = [[0, 0.62], [1.06, 0.62], [0.8, 3.75]];
  const body = cutaway(group, { outer, inner, wall: 0x9a9da3, open: true });
  const element = part(group, rod(1.0, 0.1), std(0x3a3a3d, { metalness: 0.3 }), [0, 0.63, 0]);
  part(group, rod(1.25, 0.26), std(0x5b5b62), [0, 0.2, 0]);
  part(group, new THREE.LatheGeometry(pts([[0, 0.34], [0.12, 0.34], [0.13, 0.2], [0.3, 0.16], [0.86, 0.06], [0.9, 0], [0, 0]]), 48), std(0x5b5b62), [0, 3.76, 0]);
  part(group, tube([[-0.92, 3.4, 0], [-1.35, 3.5, 0], [-1.6, 3.1, 0], [-1.55, 2.1, 0], [-1.3, 1.45, 0], [-1.06, 1.4, 0]], 0.1), std(0x5b5b62));
  const lip = new THREE.Shape(pts([[0.88, 3.72], [1.38, 3.72], [0.95, 2.95]]));
  part(group, new THREE.ShapeGeometry(lip), std(0x9a9da3, { side: THREE.DoubleSide }), [0, 0, 0.02]);
  return { group, body, element, half: 1.15, tall: 4.15, sides: 0.35, level: (litres) => 0.62 + 2.7 * (litres / 2) };
}

function jar() {
  const group = new THREE.Group();
  const outer = [[0, 0], [1.3, 0], [1.3, 3.5]];
  const inner = [[0, 0.4], [0.9, 0.4], [0.9, 3.5]];
  const body = cutaway(group, { outer, inner, wall: 0xcdb985, open: true });
  part(group, rod(1.3, 0.26), std(0xcdb985, { roughness: 0.95 }), [0, 3.63, 0]);
  part(group, new THREE.CylinderGeometry(0.42, 0.42, 0.8, 32), std(0x55565b, { metalness: 0.4 }), [0, 4.3, 0]);
  const paddle = new THREE.Group();
  part(paddle, rod(0.05, 3.1), std(0xd3cdc7, { metalness: 0.5 }), [0, 2.3, 0]);
  for (const y of [0.95, 1.5]) for (const k of [0, 1, 2, 3]) {
    const blade = part(paddle, new THREE.BoxGeometry(0.55, 0.26, 0.04), std(0xe4ded8, { metalness: 0.4 }), [0.32 * cos((k * PI) / 2), y, 0.32 * sin((k * PI) / 2)]);
    blade.rotation.y = (-k * PI) / 2;
  }
  group.add(paddle);
  return { group, body, paddle, half: 1.3, tall: 4.75, sides: 0.4, level: (litres) => 0.4 + 2.9 * (litres / 2) };
}

/** `at` is the middle of the floor the vessels stand on. */
export function createWaterVessels(stage, at) {
  const all = { tank: heater(), kettle: kettle(), stir: jar() };
  for (const v of Object.values(all)) stage.add(v.group);
  const arrow = (dir) => stage.add(new Arrow(new THREE.Vector3(dir, 0, 0), new THREE.Vector3(), 0.5, M.red, undefined, undefined, 0.035), true);
  const arrows = [arrow(-1), arrow(1)];
  return {
    /** Draw one of them and return the heights of its top and bottom, for labels. */
    draw(kind, { litres, f, on, leak, turn }) {
      const v = all[kind];
      for (const [k, o] of Object.entries(all)) o.group.visible = k === kind;
      const scale = kind === 'tank' ? cbrt(litres / 400) : 1;
      const y = at[1] + (kind === 'tank' ? 0 : 1);
      v.group.scale.setScalar(scale);
      v.group.position.set(at[0], y, 0);
      v.body.fill(v.level(litres));
      v.body.colour(f);
      if (v.element) {
        v.element.material.color.copy(on ? GLOW : COLD);
        v.element.material.emissive.copy(on ? GLOW : COLD).multiplyScalar(on ? 0.9 : 0);
      }
      if (v.paddle) v.paddle.rotation.y = turn;
      // Longer for a larger leak, and never past the room beside the vessel.
      const long = min(0.85, (0.95 * leak) / (max(leak, 0) + 120));
      arrows.forEach((a, i) => {
        a.visible = long > 0.1;
        if (!a.visible) return;
        a.position.set(at[0] + (i ? 1 : -1) * (v.half * scale + 0.06), y + v.tall * scale * v.sides, 0.1);
        a.setLength(long);
      });
      return { top: y + v.tall * scale, bottom: y };
    },
  };
}
