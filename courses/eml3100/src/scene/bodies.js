/**
 * Two bodies that pass heat to each other in a box of insulation, cut open down the middle: two blocks of
 * copper that touch, and hot and cold water with a thin copper wall between them. A body's size follows its
 * mass, at the same scale for both. Its colour is its temperature.
 *
 * The bright specks are heat. Each is an equal share of all the heat that has to pass, so the number that has
 * crossed is the heat that has passed. They stay where they arrive.
 */
import { M, THREE } from '@flux/shells/scene/stage.js';
import { drift } from './drift.js';
import { part, std, waterColour } from './solids.js';

const { cbrt, max, min } = Math;
const box = (group, w, h, d, material) => part(group, new THREE.BoxGeometry(w, h, d), material);
const m4 = new THREE.Matrix4();
const SPECKS = 36;
const INSIDE = 2.7; // width of the space in the box, in the picture
const WALL = 0.24;
const DEPTH = 1.5;

/** `at` is the middle of the box's inside floor. */
export function createBodies(stage, at) {
  const group = stage.add(new THREE.Group());
  group.position.set(at[0], at[1], 0);
  // Turned a little, so that the blocks look as deep as they are.
  group.rotation.set(0.2, -0.3, 0);
  const foam = () => std(0xcdb985, { roughness: 0.95 });
  const shell = (h) => {
    const g = new THREE.Group();
    group.add(g);
    const wide = INSIDE + 2 * WALL;
    box(g, wide, WALL, DEPTH + WALL, foam()).position.set(0, -WALL / 2, -DEPTH / 2);
    for (const k of [-1, 1]) box(g, WALL, h, DEPTH + WALL, foam()).position.set(k * (INSIDE + WALL) / 2, h / 2, -DEPTH / 2);
    box(g, INSIDE, h, WALL, std(0x8d8062, { roughness: 1 })).position.set(0, h / 2, -DEPTH - WALL / 2);
    box(g, wide, WALL, DEPTH + WALL, foam()).position.set(0, h + WALL / 2, -DEPTH / 2);
    return g;
  };
  const high = { blocks: 2, mix: 2 };
  const shells = { blocks: shell(high.blocks), mix: shell(high.mix) };
  const solid = () => std(0xffffff, { metalness: 0.35, roughness: 0.4 });
  const blocks = [0, 1].map(() => box(group, 1, 1, 1, solid()));
  const liquid = [0, 1].map(() => box(group, 1, 1, 1, std(0xffffff, { transparent: true, opacity: 0.82, roughness: 0.25 })));
  const sheet = box(group, 0.06, high.mix, DEPTH, std(0xc77b4a, { metalness: 0.6, roughness: 0.35 }));
  sheet.position.set(0, high.mix / 2, -DEPTH / 2);
  const specks = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: M.yellow, depthTest: false, transparent: true, opacity: 0.9 }), SPECKS);
  specks.frustumCulled = false;
  specks.renderOrder = 6;
  group.add(specks);

  return {
    show(on) { group.visible = on; },
    /**
     * `m` holds both masses in kg, `f` both temperatures from 0 to 1, and `passed` the heat that has crossed as
     * a share of all that will. It runs above 1 when too much has been moved across.
     */
    draw({ kind, m, f, passed }) {
      const wet = kind === 'mix';
      for (const [id, g] of Object.entries(shells)) g.visible = id === kind;
      sheet.visible = wet;
      const [pair, other] = wet ? [liquid, blocks] : [blocks, liquid];
      for (const o of other) o.visible = false;
      // The larger block fills its place. The water's two sides are as wide as each other, so its level is its mass.
      const most = max(...m);
      const size = m.map((v) => (wet ? [INSIDE / 2 - 0.03, 1.7 * v / most, DEPTH] : new Array(3).fill(1.32 * cbrt(v / most))));
      pair.forEach((o, i) => {
        const [w, h, d] = size[i];
        o.visible = true;
        o.scale.set(w, max(0.02, h), d);
        o.position.set((i ? 1 : -1) * (w / 2 + (wet ? 0.03 : 0.004)), h / 2, -DEPTH / 2);
        o.material.color.copy(waterColour(f[i]));
      });
      const low = min(size[0][1], size[1][1]);
      const front = max(...size.map((q) => q[2])) / 2 - DEPTH / 2 + 0.02;
      for (let i = 0; i < SPECKS; i++) {
        // Each has its own turn to cross, and takes a tenth of the run over it.
        const turn = (i + 0.5) / SPECKS;
        const go = min(1, max(0, (passed - turn) / 0.1 + 0.5));
        const [across, up] = drift(i, 0);
        const from = -(0.12 + 0.76 * across) * size[0][0];
        const to = (0.12 + 0.76 * drift(i + 100, 0)[0]) * size[1][0];
        const y = (0.1 + 0.8 * up) * low;
        specks.setMatrixAt(i, m4.makeTranslation(from + (to - from) * go * go * (3 - 2 * go), y, front));
      }
      specks.instanceMatrix.needsUpdate = true;
      return {
        a: [at[0] - INSIDE / 4 - 0.12, at[1] + high[kind] + WALL + 0.62], b: [at[0] + INSIDE / 4 + 0.12, at[1] + high[kind] + WALL + 0.62],
        floor: [at[0], at[1] - WALL - 0.1],
      };
    },
  };
}
