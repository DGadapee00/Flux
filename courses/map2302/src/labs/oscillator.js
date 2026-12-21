/** Shows that a mass on a spring has three kinds of return, and that all three are one curve in
 * time, position and velocity. Closed root-case solutions; verify() checks them by RK4 and by the
 * energy the damper removes. */
import { freeOscillator } from '@flux/subjects/math/oscillator.js';
import { defineScene, term, total } from '../scene/lab.js';
import { CSS, M, THREE, coil, createStage, grip, iron, steel } from '../scene/stage.js';
import { PHASE_VIEWS, createPhase, steady } from '../scene/phase.js';
import { hold, letGo, pace } from '../scene/run.js';
import { checkMotion } from '../scene/verify.js';
import { fig } from '../ui/format.js';

const model = { exact: (s, t) => freeOscillator(s.m, s.c, s.k, s.x0, s.v0, t) };
const base = { m: 1, k: 16, x0: 0.25, v0: 0, t: 0.5 };
const scenarios = [
  { id: 'under', short: 'Light', name: 'Light damping', ...base, c: 0.5 },
  { id: 'critical', short: 'Critical', name: 'Critical damping', ...base, c: 8 },
  { id: 'over', short: 'Heavy', name: 'Heavy damping', ...base, c: 16 },
  { id: 'none', short: 'None', name: 'No damping', ...base, c: 0 },
];
const TOP = 5.9;
const H = 0.4;
const REACH = 3.2; // how far the hand can pull, in scene units

const COACH = {
  none: { title: 'Nothing is lost', body: 'Every swing is the same height. Seen along the time axis, the curve closes on itself and goes round for ever.' },
  underdamped: { title: 'Each swing shrinks by the same ratio', body: 'Damping always pushes against the velocity. Look along the time axis: the shrinking swings are a spiral into rest.' },
  critical: { title: 'Back to rest without a swing', body: 'At this damping the two roots meet. Let go from rest and the mass returns without crossing the middle. Throw it hard enough and it crosses once.' },
  overdamped: { title: 'More damping, slower return', body: 'Both roots are real. The slow one sets how long the mass takes to creep back.' },
};
const kind = (s, c) => (s.c === 0 ? 'none' : c.regime);

/** The general solution with this case's numbers in it. */
export function solutionTeX({ m, c, k }) {
  const a = c / (2 * m);
  const w2 = k / m;
  const d = a * a - w2;
  const f = (v) => String(Number(v.toPrecision(3)));
  if (c === 0) return String.raw`x=A\cos(${f(Math.sqrt(w2))}\,t-\varphi)`;
  if (Math.abs(d) < 1e-9 * w2) return String.raw`x=(C_1+C_2t)\,e^{-${f(a)}\,t}`;
  if (d < 0) return String.raw`x=A e^{-${f(a)}\,t}\cos(${f(Math.sqrt(-d))}\,t-\varphi)`;
  const q = Math.sqrt(d);
  return String.raw`x=C_1e^{-${f(w2 / (a + q))}\,t}+C_2e^{-${f(a + q)}\,t}`;
}

function build(ctx) {
  const stage = createStage(ctx);
  const phase = createPhase(stage, { t: { name: 't', unit: 's' }, x: { name: 'x', unit: 'cm', times: 100 }, v: { name: 'v', unit: 'm/s' } });
  const weight = stage.add(new THREE.Group());
  const metal = steel();
  const R = 0.62;
  weight.add(new THREE.Mesh(new THREE.LatheGeometry([[0, -H], [R - 0.08, -H], [R, -H + 0.08], [R, H - 0.08], [R - 0.08, H], [0.16, H], [0.12, H + 0.12], [0, H + 0.12]].map((q) => new THREE.Vector2(...q)), 64), metal));
  const eye = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 12, 32), metal);
  eye.position.y = H + 0.22;
  weight.add(eye);
  const beam = stage.add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.1), iron()));
  beam.position.y = TOP + 0.07;
  return {
    stage, phase, weight,
    grip: grip(weight, 1.15),
    spring: coil(stage),
    k: stage.force(M.blue, CSS.blue),
    c: stage.force(M.green, CSS.green),
    hint: stage.tag('Drag the mass', { cls: 'hint', rank: 9 }),
    offered: true,
  };
}
const UP = new THREE.Vector3(0, 1, 0);
const DOWN = new THREE.Vector3(0, -1, 0);
const from = new THREE.Vector3();
const side = new THREE.Vector3();

export default defineScene({
  id: 'oscillator', exam: 'u2', title: 'Mass on a spring', hint: 'Drag the mass and let go, or throw it.', gapLimit: 1e-6, scenarios, model,
  scene: {
    views: PHASE_VIEWS,
    hand: {
      parts: (h) => [{ grip: h.grip, axis: 'y' }],
      down(s, h) {
        h.offered = false;
        hold(s, model);
      },
      move(s, h, y) {
        s.run.target = THREE.MathUtils.clamp(y, -REACH, REACH) * h.phase.scale.x;
      },
      up: (s, h) => letGo(s, Math.sqrt(s.k / s.m), 3.8 * h.phase.scale.x),
    },
  },
  sliders: [
    ['c', 'Damping c (N s/m)', [0, 20, 0.1], CSS.green],
    ['k', 'Stiffness k (N/m)', [4, 32, 0.5], CSS.blue],
    ['m', 'Mass m (kg)', [0.5, 2, 0.05]],
  ],
  switches: [['forces', 'Forces']],
  note: 'Drag the mass and let go, or throw it. Drag the empty space to turn the view.',
  compute(s) {
    const r = model.exact(s, s.t);
    return { ...r, a: -(s.c * r.v + s.k * r.x) / s.m, energyInitial: 0.5 * s.m * s.v0 ** 2 + 0.5 * s.k * s.x0 ** 2 };
  },
  verify: (s, c) => checkMotion(s, c),
  pace: (s) => pace(s, Math.sqrt(s.k / s.m)),
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    if (s.run.fresh) {
      const w0 = Math.sqrt(s.k / s.m);
      let size = 0;
      for (let i = 0; i <= 60; i++) size = Math.max(size, Math.abs(model.exact(s, (i / 60) * (9 / w0)).x));
      h.phase.setScale(size || 0.25, w0);
      s.run.fresh = false;
    }
    const p = h.phase.draw(s, model, ctx);
    h.weight.position.y = p.y;
    h.spring(0, p.y + H + 0.34, TOP);
    const newton = 1.7 / (s.k * h.phase.goal.x * 2.5);
    const forces = s.show.forces !== false;
    const push = (f, F, at, name) => {
      if (!forces) return f.hide();
      from.copy(p.right).multiplyScalar(at * 0.95).setY(p.y);
      side.copy(p.right).multiplyScalar(at * 0.85);
      f.set(from, F > 0 ? UP : DOWN, Math.min(3.4, Math.abs(F) * newton), `${name} ${steady(Math.abs(F), s.k * h.phase.goal.x)} N`, side);
    };
    push(h.k, -s.k * p.x, 1, 'kx');
    push(h.c, -s.c * p.v, -1, 'cx′');
    h.hint.position.set(0, p.y - 1.05, 0);
    if (Math.hypot(p.y, p.z) < 0.02 && !s.run.held) h.offered = true; // the motion has died away: offer the mass again
    h.stage.show(h.hint, h.offered && !p.alongT && !p.alongV && !ctx.blind);
    return [{ object: h.weight, r: 0.62 }];
  },
  law: (s) => [String.raw`m x''+\textcolor{#83c167}{c x'}+\textcolor{#58c4dd}{k x}=0`, solutionTeX(s)],
  liveRows: (s, c) => {
    const size = Math.max(Math.abs(s.x0), Math.abs(s.v0) / c.wn, 1e-6) / 2;
    const n = (v) => (s.run.held ? '–' : `${steady(v, s.k * size)} N`);
    return term('position x', `${steady(c.x * 100, size * 100)} cm`, CSS.blue) + term('velocity x′', `${steady(c.v, size * c.wn)} m/s`, CSS.green) + term('m x″', s.run.held ? 'held' : n(s.m * c.a)) + term('+ c x′', n(s.c * c.v), CSS.green) + term('+ k x', n(s.k * c.x), CSS.blue) + total('sum', n(s.m * c.a + s.c * c.v + s.k * c.x)) + term('damping ratio ζ', fig(c.zeta));
  },
  coach: (s, c) => COACH[kind(s, c)] || COACH.underdamped,
});
