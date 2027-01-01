/**
 * Viscosity: a plate dragged over a thin layer of fluid, from rest to steady shear. The closed form is the
 * series solution of u_t = ν u_yy. The second method marches the same equation with finite differences.
 */
import { FLUIDS, couetteStress, marchStartup, settlingTime, startupProfile, startupStress } from '@flux/subjects/mechanics/couette.js';
import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, INK, alpha, arrow, chart, dot, line, measure, power, rect, ride, scene } from './pic.js';

const AREA = 0.1; // m²: a 10 cm by 1 m strip
const TALL = 10; // mm, the widest gap

export default defineLab({
  id: 'viscosity',
  exam: 'u1',
  title: 'Viscosity',
  hint: 'Drag the plate sideways to set its speed. Drag it up or down to set the gap.',
  gapLimit: 2e-3,
  flow: true,
  knobs: [
    { key: 'fluid', label: 'Fluid', options: Object.values(FLUIDS).map((f) => [f.id, f.name]) },
    { key: 'U', label: 'Plate speed (m/s)', min: 0.05, max: 2, step: 0.05 },
    { key: 'h', label: 'Gap (mm)', min: 0.5, max: TALL, step: 0.5 },
    { key: 'tFrac', label: 'Time since the start (1 = settled)', min: 0.03, max: 1.5, step: 0.01 },
  ],
  note: 'The plate is 0.1 m² and the floor is still. The gap is drawn much taller than it is.',
  scenarios: [
    { id: 'water', name: 'Water, 2 mm gap', fluid: 'water', U: 0.5, h: 2, tFrac: 1.2 },
    { id: 'start', name: 'Water, a moment after the start', fluid: 'water', U: 0.5, h: 2, tFrac: 0.1 },
    { id: 'mercury', name: 'Mercury: dense but runny', fluid: 'mercury', U: 0.5, h: 2, tFrac: 1.2 },
    { id: 'glycerol', name: 'Glycerol: thick and quick to settle', fluid: 'glycerol', U: 0.5, h: 2, tFrac: 1.2 },
    { id: 'oil', name: 'Olive oil, 1 mm gap', fluid: 'oil', U: 1, h: 1, tFrac: 1.2 },
    { id: 'air', name: 'Air, 2 mm gap', fluid: 'air', U: 2, h: 2, tFrac: 1.2 },
  ],
  sweep: () => ({ key: 'tFrac', lo: 0.03, hi: 1.5 }),
  compute(state) {
    const f = FLUIDS[state.fluid] || FLUIDS.water;
    const h = state.h / 1000;
    const U = state.U;
    const nu = f.mu / f.rho;
    const t1 = settlingTime(nu, h);
    const t = state.tFrac * t1;
    const tau = couetteStress(f.mu, U, h);
    const tauNow = startupStress(f.mu, f.rho, U, h, t);
    const N = 80;
    const fd = marchStartup(t, nu, h, N);
    const profile = [];
    let gap = 0;
    for (let i = 0; i <= N; i++) {
      const series = startupProfile(i / N, t, nu, h);
      profile.push([series * U, (i / N) * state.h]);
      gap = Math.max(gap, Math.abs(series - fd[i]));
    }
    return { fluid: f, mu: f.mu, rho: f.rho, nu, U, h, t, t1, tau, tauNow, force: tau * AREA, forceNow: tauNow * AREA, profile, gap };
  },
  paint(B, s, c) {
    const [a, b] = B.split(0.56, 0.52);
    const S = scene(B, a, { x0: 0, x1: 10, y0: -1.2, y1: TALL + 3.4 }, { stretch: true });
    const top = Math.sqrt(s.h * TALL); // the drawn gap, stretched more when it is thin
    rect(S, 0, -1.2, 10, 0, INK.earth);
    rect(S, 0, 0, 10, top, s.fluid === 'air' ? alpha(C.text, 0.07) : INK.water);
    line(S, [[0, 0], [10, 0]], { color: INK.wall, width: 2 });
    const reach = 5.2; // drawn length of a speed of 2 m/s
    const x0 = 1;
    const plate = x0 + (reach * s.U) / 2;
    rect(S, 0.4, top, 9.6, top + 1.1, INK.metal, INK.wall);
    // The fluid's speed at each height, drawn from a line across the gap.
    line(S, [[x0, 0], [x0, top]], { color: INK.ghost, width: 1 });
    if (!B.blind) {
      for (let i = 1; i < 6; i++) {
        const u = c.profile[Math.round((i * 80) / 6)][0];
        const y = (i * top) / 6;
        const v = (u / 2) * reach;
        ride(S, [[0, y], [10, y]], [0.5 * v, 0.5 * v], { every: 2.2 / Math.max(v, 1e-3), color: alpha(C.text, 0.4) });
        arrow(S, [x0, y], 0, v * S.k, C.teal, { width: 2 });
      }
      line(S, c.profile.map(([u, y]) => [x0 + (u / 2) * reach, (y * top) / s.h]), { color: C.teal, width: 2.5 });
      B.say(S, 'fluid speed', [x0 + (c.profile[40][0] / 2) * reach, top / 2], { color: C.teal, side: 'r', d: 12, opt: true });
    }
    arrow(S, [x0, top + 0.55], 0, (plate - x0) * S.k, C.gold, { width: 3 });
    B.say(S, `plate ${fig(s.U)} m/s`, [plate, top + 1.1], { color: C.gold, side: 't', d: 12 });
    measure(S, [8.9, 0], [8.9, top], `${fig(s.h)} mm`, { side: 'l' });
    B.say(S, 'still floor', [5, -0.6], { color: C.muted, side: 'c' });
    B.bead(S.X(plate), S.Y(top + 0.55), (x, y, st) => {
      st.U = (2 * (S.x(x) - x0)) / reach;
      st.h = Math.max(0, S.y(y) - 0.55) ** 2 / TALL;
    });

    const P = chart(B, b, { lo: 1, hi: 1e4, log: true, label: 'speed ÷ gap (1/s)', fmt: power }, { lo: 1e-5, hi: 1e4, log: true, label: 'stress on the plate (Pa)', fmt: power, ticks: [1e-4, 1e-2, 1, 1e2, 1e4] });
    for (const f of Object.values(FLUIDS)) {
      const mine = f.id === s.fluid;
      if (B.blind && mine) continue;
      line(P, [[1, f.mu], [1e4, 1e4 * f.mu]], { color: mine ? C.teal : alpha(C.text, 0.28), width: mine ? 2.5 : 1.2 });
    }
    if (B.blind) return;
    const g = c.U / c.h;
    line(P, [[g, 1e-5], [g, c.tau], [1, c.tau]], { color: alpha(C.yellow, 0.5), width: 1, dash: [4, 4] });
    dot(P, [g, c.tau]);
    B.say(P, `${fig(c.tau)} Pa`, [g, c.tau], { color: C.pink, side: 'tl', bold: true });
    B.say(P, 'glycerol', [20, 20 * FLUIDS.glycerol.mu], { color: s.fluid === 'glycerol' ? C.teal : C.muted, side: 't', opt: true });
    B.say(P, 'water', [3e3, 3e3 * FLUIDS.water.mu], { color: s.fluid === 'water' ? C.teal : C.muted, side: 'br', opt: true });
    B.say(P, 'air', [3e3, 3e3 * FLUIDS.air.mu], { color: s.fluid === 'air' ? C.teal : C.muted, side: 'br', opt: true });
    B.say(P, 'oil', [60, 60 * FLUIDS.oil.mu], { color: s.fluid === 'oil' ? C.teal : C.muted, side: 't', opt: true });
  },
  law: () => [String.raw`\tau = \mu\,\frac{U}{h}`, String.raw`\frac{\partial u}{\partial t} = \nu\,\frac{\partial^2 u}{\partial y^2},\quad \nu = \frac{\mu}{\rho}`],
  liveRows: (s, c) => [
    kv('viscosity $\\mu$', `${fig(c.mu)} Pa·s`),
    kv('density $\\rho$', `${fig(c.rho)} kg/m³`),
    kv('$\\nu = \\mu/\\rho$', `${fig(c.nu)} m²/s`),
    kv('steady stress $\\mu U/h$', `${fig(c.tau)} Pa`),
    kv('stress now', `${fig(c.tauNow)} Pa`),
    kv('time to settle', `${fig(c.t1)} s`),
    kv('series against finite differences', `${fig(c.gap * 100)}% of U`),
  ].join(''),
  readout: (s, c) => cells([['stress $\\tau$', `${fig(c.tau)} Pa`], ['force on plate', `${fig(c.force)} N`], ['settles in', `${fig(c.t1)} s`], ['time now', `${fig(c.t)} s`]]),
  coach(s, c) {
    const out = '<b>What the model leaves out.</b> The viscosity is fixed and the flow stays smooth. Edges, end walls and heating by the shear are ignored.';
    if (s.tFrac < 0.5) return { title: 'The motion is still spreading', body: `The plate has moved for ${fig(c.t)} s. Only the fluid near it has started. The straight line takes ${fig(c.t1)} s. Until then the stress is above its steady value. ${out}` };
    if (s.fluid === 'mercury') return { title: 'Dense is not thick', body: `Mercury is 13.5 times denser than water and only 1.5 times more viscous. The stress is only 1.5 times bigger. Density slows the start: the layer needs ${fig(c.t1)} s to settle. ${out}` };
    if (s.fluid === 'glycerol') return { title: 'Thick fluids settle fast', body: `Glycerol is 1,400 times more viscous than water, so the stress is 1,400 times bigger. Motion also spreads through it fast. The layer settles in ${fig(c.t1)} s. ${out}` };
    if (s.fluid === 'air') return { title: 'Air settles faster than water', body: `Air is 54 times less viscous than water and 830 times less dense. Its ν is 15 times bigger. The stress is tiny, ${fig(c.tau)} Pa, and the layer settles in ${fig(c.t1)} s. ${out}` };
    return { title: 'Stress from a difference in speed', body: `The fluid sticks to both walls. Its speed runs from 0 at the floor to ${fig(s.U)} m/s at the plate. The stress is the viscosity times that gradient: ${fig(c.tau)} Pa, a pull of ${fig(c.force)} N on the plate. ${out}` };
  },
});
