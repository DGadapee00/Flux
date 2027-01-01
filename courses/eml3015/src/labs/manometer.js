/** A U-tube on a pipe: the difference in its two levels gives the pressure. Walking round the tube in small steps checks it. */
import { GAUGE_LIQUIDS, PIPE_FLUIDS, manometer } from '@flux/subjects/mechanics/fluid-rest.js';
import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, INK, alpha, chart, clamp, dot, line, measure, scene } from './pic.js';

const COLOR = { mercury: '#c3c6ce', water: C.blue, oil: C.red };
const g = 9.81;

export default defineLab({
  id: 'manometer',
  exam: 'u2',
  title: 'Manometer',
  hint: 'Drag the level in the open arm. Read the pressure that holds it there.',
  gapLimit: 1e-6,
  knobs: [
    { key: 'pipe', label: 'In the pipe', options: Object.entries(PIPE_FLUIDS).map(([id, f]) => [id, f.name]) },
    { key: 'gauge', label: 'In the U-tube', options: Object.entries(GAUGE_LIQUIDS).map(([id, f]) => [id, f.name]), when: (s) => s.pipe === 'air' },
    { key: 'kPa', label: 'Gauge pressure in the pipe (kPa)', min: -5, max: 60, step: 0.05 },
  ],
  note: 'A liquid in the pipe needs mercury in the tube, so the two do not mix.',
  scenarios: [
    { id: 'main', name: 'Water main, mercury in the tube', pipe: 'water', gauge: 'mercury', kPa: 30 },
    { id: 'duct', name: 'Air duct, water in the tube', pipe: 'air', gauge: 'water', kPa: 2 },
    { id: 'suction', name: 'Fan inlet, below the air outside', pipe: 'air', gauge: 'water', kPa: -1.5 },
    { id: 'oil', name: 'Oil line, mercury in the tube', pipe: 'oil', gauge: 'mercury', kPa: 20 },
  ],
  sweep: () => ({ key: 'kPa', lo: -5, hi: 60 }),
  compute: (s) => manometer({ p: s.kPa * 1000, pipe: s.pipe, gauge: s.pipe === 'water' && s.gauge !== 'mercury' ? 'mercury' : s.pipe === 'oil' && s.gauge !== 'mercury' ? 'mercury' : s.gauge }),
  paint(B, s, c) {
    const [a, b] = B.split(0.56, 0.58);
    const gauge = c.rm > 5000 ? 'mercury' : c.rm > 900 ? 'water' : 'oil';
    const S = scene(B, a, { x0: -0.24, x1: 0.62, y0: -0.78, y1: 0.16 });
    const w = 0.032;
    const [lx, rx, bottom] = [0.06, 0.34, -0.7];
    const h = clamp(B.blind ? 0.22 : c.h, -0.5, 0.62);
    const [near, far] = [-0.3 - h / 2, -0.3 + h / 2];
    const fluid = { water: INK.deep, oil: alpha(C.gold, 0.55), air: alpha(C.text, 0.08) }[s.pipe];
    const tube = (pts, color, width) => line(S, pts, { color, width: width * S.k, clip: false });
    // The glass, then what fills it.
    B.ctx.lineCap = 'butt';
    tube([[-0.02, 0], [lx, 0], [lx, bottom], [rx, bottom], [rx, 0.13]], alpha(C.text, 0.5), w + 0.016);
    tube([[-0.02, 0], [lx, 0], [lx, bottom], [rx, bottom], [rx, 0.14]], '#15161a', w);
    tube([[-0.02, 0], [lx, 0], [lx, near]], fluid, w);
    tube([[lx, near], [lx, bottom], [rx, bottom], [rx, far]], alpha(COLOR[gauge], 0.8), w);
    // The pipe, cut across.
    const { ctx } = B;
    ctx.fillStyle = INK.metal;
    ctx.strokeStyle = INK.wall;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(S.X(-0.1), S.Y(0), 0.1 * S.k, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#15161a';
    ctx.beginPath();
    ctx.arc(S.X(-0.1), S.Y(0), 0.08 * S.k, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = fluid;
    ctx.fill();
    B.say(S, PIPE_FLUIDS[s.pipe].name, [-0.1, 0], { side: 'c', d: 0 });
    B.say(S, 'open to the air', [rx, 0.13], { color: C.muted, side: 'b', d: 10 });
    B.say(S, GAUGE_LIQUIDS[gauge].name, [(lx + rx) / 2, bottom], { color: COLOR[gauge], side: 't', d: 12 });
    line(S, [[lx - 0.05, near], [rx + 0.2, near]], { color: alpha(C.gold, 0.8), width: 1, dash: [5, 4] });
    line(S, [[rx - 0.02, far], [rx + 0.2, far]], { color: INK.ghost, width: 1, dash: [3, 4] });
    measure(S, [rx + 0.15, near], [rx + 0.15, far], B.blind ? 'h' : `${fig(Math.abs(c.h) * 100)} cm`, { color: C.gold, side: 'r' });
    B.bead(S.X(rx), S.Y(far), (x, y, st) => {
      const q = 2 * (S.y(y) + 0.3);
      st.kPa = (g * q * (c.rm - c.rf / 2) - c.rf * g * 0.3) / 1000;
    });

    const hi = { mercury: 60, water: 6, oil: 5 }[gauge];
    const P = chart(B, b, { lo: gauge === 'mercury' ? 0 : -2, hi, label: 'pressure in the pipe (kPa)' }, { lo: gauge === 'mercury' ? 0 : -20, hi: 60, label: 'difference in level (cm)' });
    if (B.blind) return;
    const at = (kPa) => (100 * (kPa * 1000 + c.rf * g * 0.3)) / (g * (c.rm - c.rf / 2));
    line(P, [[-5, at(-5)], [60, at(60)]], { color: COLOR[gauge], width: 2.5 });
    if (s.pipe !== 'air') {
      line(P, [[0, 0], [60, 6e6 / (c.rm * g)]], { color: C.muted, width: 1.3, dash: [5, 4] });
      B.say(P, `if the ${s.pipe} weighed nothing`, [40, 4e6 / (c.rm * g)], { color: C.muted, side: 'b', d: 14, opt: true });
    }
    dot(P, [s.kPa, c.h * 100]);
    B.say(P, `${fig(c.h * 100)} cm`, [s.kPa, c.h * 100], { color: C.pink, side: 'tl', bold: true });
  },
  law: () => [String.raw`p_2 = p_1 + \rho g\,(z_1 - z_2)`, String.raw`p + \rho_f\,g\,y = \rho_m\,g\,h`],
  liveRows: (s, c) => [
    kv('Difference in level h', `${fig(c.h * 100)} cm`),
    kv('Near level below the pipe, y', `${fig(c.near * 100)} cm`),
    kv('Pressure of the gauge liquid, ρₘgh', `${fig(c.pNear / 1000)} kPa`),
    kv('Less the liquid above the near level, ρ_f g y', `${fig(c.legs / 1000)} kPa`),
    kv('Pressure in the pipe', `${fig(s.kPa)} kPa`),
    kv('Formula against steps round the tube', c.gap.toExponential(0)),
  ].join(''),
  readout: (s, c) => cells([['pressure', `${fig(s.kPa)} kPa`], ['level difference', `${fig(c.h * 100)} cm`], ['near level', `${fig(c.near * 100)} cm down`], ['liquid in the leg', `${fig(c.legs / 1000)} kPa`]]),
  coach(s, c) {
    const out = '<b>What the model leaves out.</b> Both liquids are still and at one temperature. Surface tension shifts the levels a little in thin tubes.';
    if (s.kPa < 0) return { title: 'Suction pulls the near side up', body: `The pipe is below the air outside, so the open side stands lower by ${fig(Math.abs(c.h) * 100)} cm. The same rule holds. The sign takes care of itself. ${out}` };
    if (s.pipe === 'air') return { title: 'Air in the leg weighs almost nothing', body: `The air above the near level adds ${fig(c.legs)} Pa. You can drop it and read p = ρgh. ${out}` };
    return { title: 'Walk round the tube', body: `Start at the open surface at zero gauge pressure. Go down ${fig(c.h * 100)} cm of ${c.rm > 5000 ? 'mercury' : 'the gauge liquid'} and add ${fig(c.pNear / 1000)} kPa. You are level with the near surface. Go up ${fig(c.near * 100)} cm of ${PIPE_FLUIDS[s.pipe].name} and take off ${fig(c.legs / 1000)}. ${out}` };
  },
  predictions: [
    { id: 'mn-water', scenario: 'duct', ask: 'Keep the 2 kPa in the air duct, and swap the water in the tube for red gauge oil, density 827. Does the difference in level grow or shrink?', apply(s) { s.gauge = 'oil'; }, watch: [{ id: 'h', label: 'the difference in level', get: (c) => c.h }], mode: 'dir', expect: { h: 'bigger' }, why: 'A lighter liquid must stand higher to make the same pressure: h = p/ρg. It grows from 20.4 to 24.7 cm, so the gauge is easier to read.' },
    { id: 'mn-double', scenario: 'duct', ask: 'Double the gauge pressure in the duct from 2 to 4 kPa. By what factor does the difference in level change?', apply(s) { s.kPa = 4; }, watch: [{ id: 'h', label: 'the difference in level', get: (c) => c.h }], mode: 'factor', factors: [1.41, 2, 4], expect: { h: 2 }, why: 'With air in the pipe, p = ρgh. The height is in step with the pressure.' },
  ],
});
