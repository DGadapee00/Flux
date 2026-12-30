/**
 * Shows that the master cylinder’s pressure reaches every wheel cylinder, so the force
 * is multiplied by the ratio of the areas, and that the work balances.
 *
 * The closed form is F2 = F1 (d2/d1)². The check is A1 x1 = A2 x2 for an incompressible fluid.
 *
 * Numbers: OpenStax University Physics Vol. 1 §14.3, "Calculating Force on Wheel Cylinders:
 * Pascal Puts on the Brakes" (100 N on the pedal, 500 N on a 0.500 cm master piston,
 * 2.50 cm wheel pistons, 1.25×10⁴ N at each wheel).
 */
import { circleArea, hydraulicStroke } from '@flux/subjects/mechanics/fluids.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip, iron, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createFace, paint, v3 } from '../scene/bodies.js';
import { defineScene, loopClock, shortUnit } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, atan2, cos, max, min, round, sin } = Math;

const base = { Fpedal: 100, lever: 5, d1: 0.005, d2: 0.025, x1: 0.02, wheels: 4, press: 0.5 };
const scenarios = [
  { ...base, id: 'book', short: 'A brake', name: '100 N on the pedal, 500 N after the lever' },
  { ...base, id: 'harder', short: 'Press harder', name: 'Twice the pedal force', Fpedal: 200 },
  { ...base, id: 'larger', short: 'Bigger piston', name: 'A 5.00 cm wheel piston', d2: 0.05 },
];

function closed(state) {
  const F1 = state.Fpedal * state.lever;
  const hydro = hydraulicStroke(F1, state.d1, state.d2, state.x1);
  const p = F1 / circleArea(state.d1);
  return { F1, F2: hydro.F2, x2: hydro.x2, W: hydro.W, p, wheels: state.wheels };
}

/** One press of the pedal and its return. Halfway through, the pedal is all the way in. */
const clock = loopClock({ key: 'press', end: () => 1, watch: 5 });
const part = (s) => 0.5 - 0.5 * cos(2 * PI * s.press);

/** The picture, in its own units. The bores share one scale, and so do the two strokes. */
const PIVOT = [-3.45, 3.55];
const ARM = 2.3;
const MASTER = { x: -2.45, end: -0.55 };
const CUP = { x: 1.0, end: 2.0, y: 2.0 };
const AXLE = 2.95;
const TRAVEL = 0.19;
const bore = (d2) => (d2 <= 0.05 ? 1.9 / 5 : 1.9 / 8);

function build(ctx) {
  const stage = createStage(ctx);
  const add = (g, m) => stage.add(new THREE.Mesh(g, m));
  const arm = add(new THREE.BoxGeometry(0.12, ARM, 0.12), steel());
  const pad = add(new THREE.BoxGeometry(0.14, 0.55, 0.4), iron());
  const small = add(new THREE.BoxGeometry(0.22, 1, 0.4), steel());
  const large = add(new THREE.BoxGeometry(0.3, 1, 0.4), steel());
  const shoe = add(new THREE.BoxGeometry(0.2, 1.7, 0.4), paint(0x8a5a3c));
  const disc = add(new THREE.BoxGeometry(0.16, 2.9, 0.5), paint(0x9aa0a4, { metalness: 0.5 }));
  const far = add(new THREE.BoxGeometry(0.2, 1.7, 0.4), paint(0x8a5a3c));
  const edge = stage.bead(0.09, M.white, false);
  const oil = () => createFace(stage, { color: 0xd98a3c, opacity: 0.5, answer: false });
  const fill = (color) => createFace(stage, { color, opacity: 0.5 });
  return {
    stage, arm, pad, small, large, shoe, disc, far, edge, hold: { x1: grip(pad, 0.45), d2: grip(edge, 0.4) }, oil: [oil(), oil(), oil(), oil()],
    rod: createLines(stage, { width: 5, opacity: 0.9, most: 6 }), shell: createLines(stage, { width: 2.8, opacity: 0.8, most: 24 }), dims: createLines(stage, { width: 1.4, opacity: 0.45, most: 8 }),
    F: stage.force(M.gold, CSS.gold, 8), F1: stage.force(M.gold, CSS.gold, 8), F2: stage.force(M.yellow, CSS.yellow, 9),
    win: createWindow(stage, { x: { name: 'how far each piston moves', unit: 'cm', times: 100, at: [-2.8, 3.4], n: 6 }, y: { name: 'force on it', unit: 'N', at: [-3.35, -1.1], n: 4, secret: true } }),
    into: fill(M.gold), out: fill(M.yellow), rim: [createLines(stage, { color: M.gold, width: 2.2, opacity: 1, answer: true, most: 6 }), createLines(stage, { color: M.yellow, width: 2.2, opacity: 1, answer: true, most: 6 })],
    tags: {
      p: stage.tag('', { cls: 'live', color: 'var(--gold)', rank: 9, answer: true }), pedal: stage.tag('pedal', { cls: 'part', rank: 4 }), master: stage.tag('master cylinder', { cls: 'part', rank: 5 }), cup: stage.tag('one wheel', { cls: 'part', rank: 5 }), disc: stage.tag('disc', { cls: 'part', rank: 4 }),
      into: stage.tag('', { cls: 'part', color: CSS.gold, rank: 7, answer: true }), out: stage.tag('', { cls: 'part', color: CSS.yellow, rank: 8, answer: true }), hint: stage.tag('Drag the pedal, or the edge of the wheel piston', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'brake-hydraulics', exam: 'u10', title: 'Brake hydraulics', app: true, scenarios,
  hint: 'The pedal force is multiplied once by the lever and again by the area ratio. Each wheel cylinder sees the same pressure.',
  note: 'The force arrows are not to scale. The graph is.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4, h: 4.05 } },
    hand: {
      parts: (h) => [{ grip: h.hold.x1, axis: 'x', key: 'x1' }, { grip: h.hold.d2, axis: 'y', key: 'd2' }],
      down(s, h, { key }) { take(s, h); s.run.goal = null; if (key === 'x1') s.press = 0.5; h.kept = bore(s.d2); },
      move(s, h, at, { key }) {
        if (key === 'd2') s.d2 = min(0.08, max(s.d1, round((2 * (at - CUP.y)) / h.kept * 10) / 1000));
        else s.x1 = min(0.06, max(0.002, round(((at - (PIVOT[0] - 0.1)) / (5 * TRAVEL)) * 10) / 1000));
      },
      up(s, h) { h.held = false; },
    },
  },
  get: (s, key) => (['d1', 'd2', 'x1'].includes(key) ? s[key] * 100 : s[key]),
  sliders: [
    ['Fpedal', 'Force on the pedal (N)', [20, 400, 5], CSS.gold],
    ['d1', 'Diameter of the master piston (cm)', [0.3, 2, 0.05]],
    ['d2', 'Diameter of the wheel piston (cm)', [1, 8, 0.1]],
    ['x1', 'Travel of the master piston (cm)', [0.2, 6, 0.1]],
    ['lever', 'Lever of the pedal', [1, 8, 0.1]],
  ],
  set(s, key, x) { s[key] = ['d1', 'd2', 'x1'].includes(key) ? x / 100 : x; },
  ...clock,
  predictions: [
    {
      id: 'brake-force',
      scenario: 'book',
      ask: 'Double the force on the pedal and leave the pistons alone. What happens to the force at each wheel?',
      apply(s) { s.Fpedal *= 2; },
      watch: [{ id: 'F2', label: 'the wheel force', get: (c) => c.F2 }],
      mode: 'factor',
      factors: [4, 2, 1, 0.5],
      expect: { F2: 2 },
      why: 'Pressure is force over area. Twice the input force is twice the pressure, and twice the force on the same wheel piston.',
    },
    {
      id: 'brake-diameter',
      scenario: 'book',
      ask: 'Double the wheel-cylinder diameter and leave the pedal alone. What happens to the force at each wheel?',
      apply(s) { s.d2 *= 2; },
      watch: [{ id: 'F2', label: 'the wheel force', get: (c) => c.F2 }],
      mode: 'factor',
      factors: [4, 2, 1, 0.5],
      expect: { F2: 4 },
      why: 'The area grows with the square of the diameter. The pressure is unchanged, so the force is multiplied by 4.',
    },
  ],
  recompute(state, computed) {
    state.d1 = Math.max(state.d1, 1e-4);
    state.d2 = Math.max(state.d2, state.d1);
    state.lever = Math.max(state.lever, 1);
    state.x1 = Math.max(state.x1, 0);
    Object.assign(computed, closed(state));
  },
  second(state) {
    const F1 = state.Fpedal * state.lever;
    const A1 = circleArea(state.d1);
    const A2 = circleArea(state.d2);
    const F2 = F1 * (A2 / A1);
    const x2 = state.x1 * (A1 / A2);
    if (Math.abs(F1 * state.x1 - F2 * x2) > 1e-8 * Math.max(1, Math.abs(F1 * state.x1))) return { F2: NaN };
    return { F1, F2, x2, W: F1 * state.x1, p: F1 / A1, wheels: state.wheels };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const f = ctx.blind ? 0 : part(s);
    const in1 = s.x1 * 100 * f;
    const in2 = c.x2 * 100 * f;
    const kB = h.held ? h.kept : bore(s.d2);
    const [r1, r2] = [s.d1, s.d2].map((d) => (d * 100 * kB) / 2);
    const rect = (o, x0, y0, x1, y1, z = 0) => { o.o.visible = x1 > x0 + 1e-6 && y1 > y0; o.draw([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]); };
    // The pedal turns about its top end. The rod sits near the pivot, so it moves less and pushes harder.
    const shift = TRAVEL * in1;
    const foot = [PIVOT[0] - 0.1 + 5 * shift, PIVOT[1] - ARM];
    const lean = atan2(foot[0] - PIVOT[0], PIVOT[1] - foot[1]);
    const L = Math.hypot(foot[0] - PIVOT[0], foot[1] - PIVOT[1]);
    h.arm.position.set((foot[0] + PIVOT[0]) / 2, (foot[1] + PIVOT[1]) / 2, 0);
    h.arm.rotation.z = lean;
    h.arm.scale.y = L / ARM;
    h.pad.position.set(foot[0], foot[1], 0.1);
    h.pad.rotation.z = lean;
    const yM = PIVOT[1] - 0.55;
    const head = MASTER.x + shift;
    h.small.position.set(head, yM, 0);
    h.small.scale.y = 2 * r1;
    h.rod.draw([[PIVOT[0] + 0.55 * Math.tan(lean), yM, 0.1], [head - 0.11, yM, 0.1]]);
    const face = CUP.x + 0.45 + TRAVEL * in2;
    h.large.position.set(face + 0.15, CUP.y, 0);
    h.large.scale.y = 2 * r2;
    h.shoe.position.set(face + 0.42, CUP.y, 0);
    h.disc.position.set(AXLE - 0.86 + 0.02, CUP.y, 0);
    h.far.position.set(AXLE - 0.86 + 0.24, CUP.y, 0);
    h.edge.position.set(face + 0.15, CUP.y + r2, 0.3);
    h.edge.visible = h.hold.d2.visible = h.hold.x1.visible = !ctx.blind;
    const pipe = 0.05;
    const bend = 0.35;
    rect(h.oil[0], head + 0.11, yM - r1, MASTER.end, yM + r1);
    rect(h.oil[1], MASTER.end, yM - pipe, bend + pipe, yM + pipe);
    rect(h.oil[2], bend - pipe, CUP.y - pipe, bend + pipe, yM + pipe);
    rect(h.oil[3], CUP.x, CUP.y - r2, face, CUP.y + r2);
    h.shell.draw(
      [[MASTER.x - 0.1, yM + r1], [MASTER.end, yM + r1], [MASTER.end, yM + pipe], [bend + pipe, yM + pipe], [bend + pipe, CUP.y + pipe], [CUP.x, CUP.y + pipe], [CUP.x, CUP.y + r2], [CUP.end - 0.3, CUP.y + r2]],
      [[MASTER.x - 0.1, yM - r1], [MASTER.end, yM - r1], [MASTER.end, yM - pipe], [bend - pipe, yM - pipe], [bend - pipe, CUP.y - pipe], [CUP.x, CUP.y - pipe], [CUP.x, CUP.y - r2], [CUP.end - 0.3, CUP.y - r2]],
    );
    h.F.set(v3(foot[0] + 0.12, foot[1], 0.4), v3(1, 0, 0), 0.5, `${fmt(s.Fpedal, 3)} N`, v3(0.35, -0.26, 0));
    h.F1.set(v3(head + 0.14, yM, 0.4), v3(1, 0, 0), 0.62, `F₁ ${fmt(c.F1, 3)} N`, v3(0.1, r1 + 0.28, 0));
    h.F2.set(v3(AXLE - 0.45, CUP.y, 0.4), v3(1, 0, 0), 1.1, `F₂ ${fmt(c.F2, 3)} N`, v3(-0.05, 0.34, 0));
    const { unit: pu, times: pt } = shortUnit(c.p, 'Pa');
    stage.say(tags.p, `p ${fmt(c.p * pt, 3)} ${pu} everywhere in the liquid`);
    tags.p.position.set(-0.75, 0.3, 0);
    tags.pedal.position.set(foot[0] + 0.05, foot[1] - 0.48, 0);
    tags.master.position.set((MASTER.x + MASTER.end) / 2, yM - r1 - 0.24, 0);
    tags.cup.position.set(CUP.x + 0.4, CUP.y - r2 - 0.24, 0);
    tags.disc.position.set(AXLE - 0.86 + 0.05, CUP.y - 1.65, 0);
    h.dims.draw();

    // Force against travel. Each rectangle is the work of one piston, so the two have the same area.
    const { unit, times } = shortUnit(c.F2, 'N');
    win.label({ y: { unit, times } });
    if (!h.held) win.fit({ x: [0, 1.12 * max(s.x1, c.x2)], y: [0, 1.12 * max(c.F2, c.F1)] });
    win.face(ctx);
    const cap = (y) => min(win.at.y[1] + 0.05, y);
    const [X, Y] = [(x) => min(win.at.x[1], win.X(x)), (F) => cap(win.Y(F))];
    rect(h.into, X(0), Y(0), X(s.x1 * f), Y(c.F1), 0.03);
    rect(h.out, X(0), Y(0), X(c.x2 * f), Y(c.F2), 0.04);
    [[s.x1, c.F1], [c.x2, c.F2]].forEach(([x, F], i) => h.rim[i].draw([[X(0), Y(F), 0.06], [X(x), Y(F), 0.06], [X(x), Y(0), 0.06]]));
    stage.say(tags.into, `master: F₁x₁ = ${fmt(c.F1 * s.x1 * f, 3)} J`); stage.say(tags.out, `wheel: F₂x₂ = ${fmt(c.F2 * c.x2 * f, 3)} J`);
    tags.into.position.set(max(-1.2, win.X(0.6 * s.x1)), Y(c.F1) + 0.24, 0);
    tags.out.position.set(X(c.x2) + 1.35, Y(0.78 * c.F2), 0);
    tags.hint.position.set(-0.4, 4.0, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law() {
    return [
      String.raw`F_2 = F_1\left(\dfrac{d_2}{d_1}\right)^{2}`,
      String.raw`F_1 x_1 = F_2 x_2`,
    ];
  },
  readoutCells(state, computed) {
    return [
      ['Force at one wheel', `${fmt(computed.F2)} N`],
      ['Pressure', `${fmt(computed.p)} Pa`],
      ['Force on the master', `${fmt(computed.F1)} N`],
      ['Wheel travel', `${fmt(computed.x2 * 100)} cm`],
      ['Work', `${fmt(computed.W)} J`],
      ['Wheel cylinders', fmt(computed.wheels, 1)],
    ];
  },
  coach(state, computed) {
    return {
      title: 'The lever, then the liquid',
      body: [
        String.raw`The pedal’s $${fmt(state.Fpedal, 4)}$ N becomes $${fmt(computed.F1, 4)}$ N on the master piston, a lever of $${fmt(state.lever, 2)}$. Each wheel then pushes with $${fmt(computed.F2)}$ N. If all the liquid goes to one wheel, the master moves $${fmt(state.x1 * 100, 3)}$ cm and that wheel moves $${fmt(computed.x2 * 100, 3)}$ cm. The works match. Four wheels share the liquid, so each moves a quarter as far.`,
        '<b>What the model leaves out.</b> Air in the lines compresses before the pads move, which is why the lines are bled. A power brake adds a pump, so the driver is no longer the whole source of the work. Each of the four wheels gets the same force only while the pistons match.',
      ],
    };
  },
});
