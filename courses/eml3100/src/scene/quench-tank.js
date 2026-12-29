/**
 * A hot part on a rod, over a tank of water cut open down the middle. A steel gear goes into a steel tank,
 * and a block of metal goes into an insulated cup. The part, the water and the vessel are to one scale, so
 * a large part in a little water looks crowded. The part has the red of its temperature, and glows above
 * 500 °C. Once the water boils, bubbles rise from the part, steam leaves and the level falls.
 */
import { M, THREE } from '@flux/shells/scene/stage.js';
import { drift } from './drift.js';
import { cutaway, part, rod, std } from './solids.js';

const { PI, cbrt, cos, max, min, round, sin } = Math;
const R = 1.3; // the vessel's inside radius in the picture
const DEEP = 1.35; // depth of water to that radius, with the part in it
const RIM = 0.45;
const FLOOR = 0.16;
const STEEL = new THREE.Color(0xb9b4ae);
const RED = new THREE.Color(M.red);
const GLOW = [new THREE.Color(0x8a1a00), new THREE.Color(0xff8a35)];
/** kg/m³. The block's metal is the question, so its size follows its mass alone. */
const DENSE = { steel: 7850, block: 4000 };

function gear() {
  const teeth = 16;
  const shape = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a = (2 * PI * i) / teeth;
    const w = (2 * PI) / teeth;
    for (const [f, r] of [[0, 0.86], [0.22, 0.86], [0.34, 1.05], [0.64, 1.05], [0.76, 0.86]]) {
      const [x, y] = [r * cos(a + f * w), r * sin(a + f * w)];
      if (i || f) shape.lineTo(x, y);
      else shape.moveTo(x, y);
    }
  }
  const hole = (r, x = 0, y = 0) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, 2 * PI, true); shape.holes.push(p); };
  hole(0.2);
  for (let i = 0; i < 5; i++) hole(0.13, 0.52 * cos((2 * PI * i) / 5 + PI / 2), 0.52 * sin((2 * PI * i) / 5 + PI / 2));
  return new THREE.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 20 }).translate(0, 0, -0.9);
}

/** `at` is the middle of the floor the vessel stands on. */
export function createQuenchTank(stage, at) {
  const group = stage.add(new THREE.Group());
  group.position.set(at[0], at[1], 0);
  const tall = FLOOR + R * DEEP + RIM;
  const vessel = (wall, thick) => {
    const g = new THREE.Group();
    group.add(g);
    const body = cutaway(g, { outer: [[0, 0], [R + thick, 0], [R + thick, tall]], inner: [[0, FLOOR], [R, FLOOR], [R, tall]], wall, open: true });
    return { g, body };
  };
  const vessels = { steel: vessel(0x8b9199, 0.12), block: vessel(0xcdb985, 0.22) };

  const hung = new THREE.Group();
  group.add(hung);
  const metal = () => std(0xffffff, { metalness: 0.35, roughness: 0.45 });
  const solids = {
    steel: part(hung, gear(), metal()),
    block: part(hung, new THREE.BoxGeometry(1.6, 1.6, 1.6).translate(0, 0, -0.8), metal()),
  };
  // Two thin arms and a rod hold it from above.
  const arms = part(hung, rod(0.035, 1).translate(0, 0.5, 0), std(0x8d9097, { metalness: 0.5 }), [0, 0, -0.3]);
  const bar = part(group, rod(0.07, 1.5).rotateZ(PI / 2), std(0x77767a, { metalness: 0.4 }), [0, 0, -0.3]);

  const cloud = (n, r, color, opacity) => {
    const o = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 14, 10), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }), n);
    o.frustumCulled = false;
    o.renderOrder = 5;
    group.add(o);
    return o;
  };
  const [bubbles, steam] = [cloud(34, 0.06, 0xffffff, 0.55), cloud(16, 0.24, 0xdfe6ea, 0.16)];
  const m4 = new THREE.Matrix4();
  const colour = new THREE.Color();

  return {
    show(on) { group.visible = on; },
    /**
     * `m1` and `m2` in kg, `boiled` the kg gone as steam, `T1` in °C, `f` the water from 0 to 1, `sunk` how far
     * the part is in, `boil` how hard it boils from 0 to 1, and `run` seconds of watching.
     */
    draw({ kind, m1, m2, boiled, T1, f, sunk, boil, run }) {
      const [solid, liquid] = [m1 / DENSE[kind], m2 / 1000];
      const real = cbrt((solid + liquid) / (PI * DEEP)); // the vessel's radius in m
      const k = R / real;
      const size = k * cbrt(solid / (kind === 'steel' ? 0.78 * PI * 0.9 : 1.6 ** 3));
      for (const [id, v] of Object.entries(vessels)) v.g.visible = solids[id].visible = id === kind;
      const area = PI * real * real;
      const level = FLOOR + (k * (max(0, liquid - boiled / 958) + sunk * solid)) / area;
      vessels[kind].body.fill(round(level * 500) / 500);
      vessels[kind].body.colour(f);
      const half = kind === 'steel' ? size * 1.05 : size * 0.8;
      const deep = FLOOR + max(half + 0.08, (R * DEEP) / 2);
      const above = tall + half + 0.35;
      const y = above + (deep - above) * sunk;
      hung.position.set(0, y, -0.03);
      solids[kind].scale.setScalar(size);
      const heat = solids[kind].material;
      heat.color.copy(STEEL).lerp(RED, min(0.85, max(0, (T1 - 20) / 480)));
      const glow = min(1, max(0, (T1 - 500) / 350));
      heat.emissive.copy(GLOW[0]).lerp(GLOW[1], glow);
      heat.emissiveIntensity = glow ? 0.35 + 0.65 * glow : 0;
      const top = tall + 2 * half + 0.95;
      const from = kind === 'steel' ? size * 0.7 : half;
      arms.position.y = from;
      arms.scale.y = max(0.05, top - y - from);
      bar.position.y = top;

      bubbles.visible = steam.visible = boil > 0.02;
      bubbles.count = round(34 * min(1, 0.25 + boil));
      for (let i = 0; i < bubbles.count; i++) {
        const [u, across] = drift(i, 0.9 * run);
        const x = half * 0.95 * (2 * across - 1) + 0.08 * sin(9 * u + i);
        bubbles.setMatrixAt(i, m4.makeTranslation(max(-R + 0.1, min(R - 0.1, x)), min(level - 0.05, deep - 0.3 * half + u * (level - deep + 0.3 * half)), 0.04));
      }
      steam.count = round(16 * min(1, 0.3 + boil));
      for (let i = 0; i < steam.count; i++) {
        const [u, across] = drift(i, 0.28 * run);
        const s = (0.5 + 1.1 * u) * (1 - 0.6 * u * u);
        m4.makeScale(s, s, s).setPosition(0.75 * (2 * across - 1) * (0.6 + 0.6 * u), level + 0.15 + 1.5 * u, 0.1);
        steam.setMatrixAt(i, m4);
      }
      for (const o of [bubbles, steam]) o.instanceMatrix.needsUpdate = true;
      return { top: at[1] + top, bottom: at[1] };
    },
  };
}
