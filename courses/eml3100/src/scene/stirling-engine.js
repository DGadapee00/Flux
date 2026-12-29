/**
 * A Stirling engine with two upright glass cylinders. The gas is under the heads, and the pistons hang
 * below it. A regenerator joins the two heads: a stack of mesh that is hot at one end and cold at the
 * other, and that warms along its length as it stores heat. On the crank, both pistons are driven
 * through slotted yokes, which is what makes their motion an exact cosine.
 *
 * Everything that moves or changes colour is set by `draw` from the model's numbers.
 */
import { Arrow, M, THREE, iron, markAnswer, steel } from '@flux/shells/scene/stage.js';
import { warmth } from './heat.js';

const { PI, abs, cos, max, min, sin } = Math;
const BORE = 0.6;
const APART = 0.98;
const TOP = 2.05;
const LONG = 2.6;
const SHAFT = -2.45;
const GUIDE = TOP - LONG - 0.42;
const MESH = 11;
const std = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...more });
const glow = new THREE.Color(0xff5a26);

export function createStirlingEngine(stage, at, { turn = 0.5, tip = 0.1 } = {}) {
  const group = stage.add(new THREE.Group());
  group.position.set(...at);
  group.rotation.set(tip, turn, 0);
  const part = (geometry, material, [x, y, z] = [0, 0, 0], parent = group) => {
    const o = new THREE.Mesh(geometry, material);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const up = (r, h, open = false) => new THREE.CylinderGeometry(r, r, h, 48, 1, open);
  const lying = (r, h, open = false) => up(r, h, open).rotateZ(PI / 2);

  const side = (k) => {
    const x = k * APART;
    const hot = k < 0;
    // The head. A coil glows round the hot one. Fins cool the cold one.
    part(up(BORE + 0.07, 0.5), std(hot ? 0x6b5650 : 0x5b6670, { metalness: 0.45 }), [x, TOP + 0.25, 0]);
    const rings = [0.1, 0.25, 0.4].map((y) => (hot
      ? part(new THREE.TorusGeometry(BORE + 0.13, 0.055, 12, 56).rotateX(PI / 2), std(0x4a2a22, { emissive: glow, emissiveIntensity: 0.7 }), [x, TOP + y, 0])
      : part(up(BORE + 0.26, 0.05), std(M.blue, { metalness: 0.3 }), [x, TOP + y, 0])));
    const glass = part(up(BORE + 0.03, LONG, true), std(0xffffff, { transparent: true, opacity: 0.13, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false }), [x, TOP - LONG / 2, 0]);
    glass.renderOrder = 4;
    part(new THREE.TorusGeometry(BORE + 0.04, 0.045, 10, 56).rotateX(PI / 2), steel(), [x, TOP - LONG, 0]);
    const gas = part(up(BORE - 0.01, 1).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), [x, TOP, 0]);
    gas.renderOrder = 2;
    const piston = new THREE.Group();
    group.add(piston);
    part(up(BORE - 0.02, 0.32), std(0xb9b4ae, { metalness: 0.5, roughness: 0.4 }), [0, -0.16, 0], piston);
    for (const y of [-0.08, -0.16]) part(new THREE.TorusGeometry(BORE - 0.015, 0.014, 8, 48).rotateX(PI / 2), iron(), [0, y, 0], piston);
    const rod = part(up(0.075, 1).translate(0, -0.5, 0), steel(), [0, -0.32, 0], piston);
    // The free end below the guide, for the ideal strokes, where no crank could make the motion.
    const foot = part(new THREE.CapsuleGeometry(0.09, 0.5, 6, 16).rotateZ(PI / 2), steel(), [0, -3.12, 0], piston);
    // The yoke: a frame with a slot across the shaft.
    const yoke = new THREE.Group();
    piston.add(yoke);
    const bars = [part(new THREE.BoxGeometry(0.16, 0.1, 1), steel(), [0, 0.17, 0], yoke), part(new THREE.BoxGeometry(0.16, 0.1, 1), steel(), [0, -0.17, 0], yoke)];
    const ends = [part(new THREE.BoxGeometry(0.16, 0.44, 0.1), steel(), [0, 0, 0], yoke), part(new THREE.BoxGeometry(0.16, 0.44, 0.1), steel(), [0, 0, 0], yoke)];
    // The throw of the crank: two webs and a pin, turned about the shaft.
    const crank = new THREE.Group();
    crank.position.set(x, SHAFT, 0);
    const webs = [-0.2, 0.2].map((dx) => part(new THREE.BoxGeometry(0.1, 1, 0.24), iron(), [dx, 0, 0], crank));
    const pin = part(lying(0.09, 0.5), std(0xd9c27a, { metalness: 0.5 }), [0, 0, 0], crank);
    const heat = new Arrow(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, hot ? M.red : M.blue, undefined, undefined, 0.055);
    group.add(heat);
    markAnswer(heat);
    return { x, k, hot, rings, gas, piston, rod, foot, yoke, bars, ends, crank, webs, pin, heat };
  };
  const [H, C] = [side(-1), side(1)];

  // The regenerator over the heads, and the bent pipes that lead to it.
  const REG = TOP + 1.12;
  const mesh = Array.from({ length: MESH }, (_, i) => part(lying(0.3, 0.06), std(0xffffff, { roughness: 0.75 }), [-0.5 + i / (MESH - 1), REG, 0]));
  const shell = part(lying(0.37, 1.3, true), std(0xffffff, { transparent: true, opacity: 0.16, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false }), [0, REG, 0]);
  shell.renderOrder = 4;
  for (const k of [-1, 1]) {
    part(lying(0.39, 0.08), std(0x8d9097, { metalness: 0.5 }), [k * 0.66, REG, 0]);
    const path = new THREE.CatmullRomCurve3([[APART, TOP + 0.45], [APART, REG - 0.3], [APART - 0.08, REG - 0.06], [0.68, REG]].map(([x, y]) => new THREE.Vector3(k * x, y, 0)), false, 'catmullrom', 0.3);
    part(new THREE.TubeGeometry(path, 30, 0.13, 16), std(k < 0 ? 0x8a6157 : 0x5f7585, { metalness: 0.4 }));
  }

  // The frame the pistons slide in, for the ideal strokes.
  const guide = new THREE.Group();
  group.add(guide);
  part(new THREE.BoxGeometry(3.1, 0.12, 0.9), iron(), [0, GUIDE, 0], guide);
  for (const k of [-1, 1]) part(up(0.15, 0.3), std(0x8d9097, { metalness: 0.5 }), [k * APART, GUIDE, 0], guide);

  // The shaft in its bearings, with a flywheel at the cold end.
  const drive = new THREE.Group();
  group.add(drive);
  const shaft = new THREE.Group();
  shaft.position.y = SHAFT;
  drive.add(shaft);
  for (const [a, b] of [[-1.75, -APART - 0.2], [-APART + 0.2, APART - 0.2], [APART + 0.2, 2.25]]) part(lying(0.09, b - a), steel(), [(a + b) / 2, 0, 0], shaft);
  const wheel = new THREE.Group();
  wheel.position.set(2.1, 0, 0);
  shaft.add(wheel);
  part(new THREE.TorusGeometry(0.88, 0.1, 14, 72).rotateY(PI / 2), std(0x9a9da3, { metalness: 0.5 }), [0, 0, 0], wheel);
  part(lying(0.18, 0.2), std(0x9a9da3, { metalness: 0.5 }), [0, 0, 0], wheel);
  for (let i = 0; i < 5; i++) {
    const a = (2 * PI * i) / 5;
    part(new THREE.BoxGeometry(0.07, 0.72, 0.1), std(i ? 0x9a9da3 : 0xd9c27a, { metalness: 0.4 }), [0, 0.48 * cos(a), 0.48 * sin(a)], wheel).rotation.x = a;
  }
  for (const x of [-1.6, 0, 1.6]) part(new THREE.BoxGeometry(0.2, 1.1, 0.34), iron(), [x, SHAFT - 0.42, 0], drive);
  part(new THREE.BoxGeometry(3.7, 0.12, 0.9), iron(), [0, SHAFT - 0.98, 0], drive);
  drive.add(H.crank, C.crank);

  const local = new THREE.Vector3();
  return {
    group, top: TOP, reg: REG,
    heats: [H.heat, C.heat],
    /** A place on the engine, in the scene. */
    spot(x, y, z = 0) {
      group.updateMatrixWorld();
      return group.localToWorld(local.set(x, y, z)).toArray();
    },
    /**
     * `tall` is the height of each gas column. `f` runs from cold to hot. `dense` is each gas's density as
     * a share of the most. `stored` is how full the regenerator is. `heat` is the rate in at the hot
     * head and out at the cold one, as a share of the largest. `crank` is `{ a, stroke }`, or null.
     */
    draw({ tall, f, dense, stored, heat, crank }) {
      guide.visible = !crank;
      drive.visible = !!crank;
      for (const [i, o] of [H, C].entries()) {
        const h = max(0.004, tall[i]);
        o.gas.scale.y = h;
        o.gas.material.color.copy(warmth(f[i]));
        o.gas.material.opacity = 0.2 + 0.5 * min(1, dense[i]);
        o.gas.visible = tall[i] > 0.006;
        o.piston.position.set(o.x, TOP - h, 0);
        o.foot.visible = !crank;
        o.yoke.visible = !!crank;
        const q = heat[i];
        o.heat.visible = abs(q) > 0.07;
        const into = o.hot ? q > 0 : q < 0;
        const size = 0.3 + 0.62 * min(1, abs(q));
        // Arrows stand outside the heads. Heat that goes in ends at the head, and heat that leaves starts there.
        const near = o.k * (APART + BORE + 0.32);
        o.heat.position.set(into ? near + o.k * size : near, TOP + 0.25, 0);
        o.heat.setDirection(new THREE.Vector3(into ? -o.k : o.k, 0, 0));
        o.heat.setLength(size);
        if (!crank) { o.rod.scale.y = 2.8; continue; }
        const { a, stroke } = crank;
        const r = stroke / 2;
        const turn = a - (o.hot ? 0 : PI / 2);
        // The pin is lowest when the cylinder is fullest.
        o.crank.rotation.x = -turn;
        o.pin.position.y = -r;
        for (const w of o.webs) { w.scale.y = r + 0.24; w.position.y = -r / 2; }
        const reach = TOP - r - 0.32 - SHAFT - 0.22;
        o.rod.scale.y = reach;
        o.yoke.position.y = -0.32 - reach - 0.22;
        for (const b of o.bars) b.scale.z = 2 * r + 0.34;
        o.ends.forEach((b, j) => { b.position.z = (j ? 1 : -1) * (r + 0.17); });
      }
      if (crank) wheel.rotation.x = -crank.a;
      // Hot at the left end and cold at the right. The warm front moves along as it fills.
      mesh.forEach((o, i) => {
        const x = i / (MESH - 1);
        o.material.color.copy(warmth(min(1, max(0, 0.5 + 1.6 * (0.18 + 0.64 * stored - x)))));
      });
      for (const o of H.rings) o.material.emissiveIntensity = 0.45 + 0.7 * min(1, max(0, heat[0]));
    },
  };
}
