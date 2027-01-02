import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, dot, label, line, plotIn, poly, seg, split } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { LIQUIDS, riseChecked, riseClosed } from '@flux/subjects/mechanics/capillary.js';

/**
 * Capillary: glass tubes dipped in a liquid, beside the rise-vs-radius curve.
 * Drag the marker dot on the curve right or left to change tube radius r.
 */
const SCENARIOS = [
  { id: 'water', name: 'Water, 0.5 mm tube', liquid: 'water', rmm: 0.5 },
  { id: 'thin', name: 'Water, 0.1 mm tube', liquid: 'water', rmm: 0.1 },
  { id: 'mercury', name: 'Mercury, 0.5 mm tube', liquid: 'mercury', rmm: 0.5 },
  { id: 'ethanol', name: 'Ethanol, 1 mm tube', liquid: 'ethanol', rmm: 1 },
];

export default flatLab({
  id: 'capillary',
  exam: 'u1',
  title: 'Capillary',
  hint: 'Drag the dot on the curve left to halve the radius and watch the column double. Then try mercury.',
  gapLimit: 1e-7,
  scenarios: SCENARIOS,
  selects: [
    {
      key: 'liquid',
      label: 'Liquid',
      options: Object.entries(LIQUIDS).map(([id, l]) => [id, `${l.name}: σ = ${l.sigma} N/m, θ = ${l.theta}°`]),
    },
  ],
  sliders: [{ key: 'rmm', label: 'Tube radius (mm)', min: 0.05, max: 2, step: 0.01 }],
  tiny: 'Clean glass tubes at room temperature. Left: three reference tubes and yours (gold). Right: rise against radius; drag the dot.',
  sweep: () => ({ key: 'rmm', lo: 0.05, hi: 2 }),
  compute(state) {
    const L = LIQUIDS[state.liquid] || LIQUIDS.water;
    return { ...riseChecked({ liquid: L === LIQUIDS.water && !LIQUIDS[state.liquid] ? 'water' : state.liquid, rmm: state.rmm }), L };
  },
  draw(B, state, c, { blind, hold }) {
    const [left, right] = split(B.free, 0.48);
    // Left: tubes comparison
    const radii = [2, 1, 0.5, state.rmm];
    const hs = radii.map((r) => riseClosed({ liquid: state.liquid, rmm: r }).hmm);
    const top = Math.max(12, ...hs) * 1.25;
    const bot = Math.min(-12, ...hs) * 1.3;
    const T = plotIn(B, left, { lo: 0.4, hi: 4.6 }, { lo: bot, hi: top }, { left: 44, right: 10, top: 20, bottom: 34 });
    axes(T, {
      xLabel: 'radius (mm)',
      yLabel: 'h (mm)',
      xFmt: (v) => (Math.abs(v - Math.round(v)) < 1e-6 && v >= 1 && v <= 4 ? `${fig(radii[Math.round(v) - 1])}` : ''),
    });
    poly(T, [[0.4, bot], [4.6, bot], [4.6, 0], [0.4, 0]], { fill: alpha(C.blue, 0.14), stroke: null });
    seg(T, [0.4, 0], [4.6, 0], { color: alpha(C.blue, 0.8), width: 1.5 });
    radii.forEach((r, i) => {
      const x = i + 1;
      const w = 0.14;
      const mine = i === 3;
      const hVal = blind && mine ? 0 : hs[i];
      if (!(blind && mine)) {
        poly(T, [[x - w, Math.min(0, hVal)], [x + w, Math.min(0, hVal)], [x + w, Math.max(0, hVal)], [x - w, Math.max(0, hVal)]], { fill: alpha(mine ? C.gold : C.blue, 0.6), stroke: null });
        if (!blind) {
          label(T, `${fig(hVal)}`, [x, hVal >= 0 ? hVal : 0], { color: mine ? C.gold : C.text, dy: -9 });
        }
      }
      seg(T, [x - w, bot], [x - w, top * 0.94], { color: C.text, width: 1.2 });
      seg(T, [x + w, bot], [x + w, top * 0.94], { color: C.text, width: 1.2 });
    });

    // Right: rise curve with draggable dot
    const P = plotIn(B, right, { lo: 0.05, hi: 2 }, { lo: -60, hi: 320 }, { left: 46, right: 12, top: 20, bottom: 34 });
    axes(P, { xLabel: 'r (mm)', yLabel: 'rise (mm)' });
    seg(P, [0.05, 0], [2, 0], { color: alpha(C.text, 0.4), width: 1 });
    if (!blind) {
      const rs = Array.from({ length: 160 }, (_, i) => 0.05 + (1.95 * i) / 159);
      const col = { water: C.blue, ethanol: C.green, mercury: C.red };
      const labelIdx = { water: 28, ethanol: 68, mercury: 120 };
      for (const id of Object.keys(LIQUIDS)) {
        const pts = rs.map((r) => [r, clamp(riseClosed({ liquid: id, rmm: r }).hmm, -60, 320)]);
        line(P, pts, { color: col[id], width: id === state.liquid ? 2.5 : 1.4, dash: id === state.liquid ? null : [4, 4] });
        const pt = pts[labelIdx[id]];
        label(P, LIQUIDS[id].name.split(' ')[0], pt, { color: col[id], align: id === 'mercury' ? 'right' : 'left', dx: id === 'mercury' ? -2 : 4, dy: id === 'mercury' ? -10 : -10 });
      }
      const py = clamp(c.hmm, -60, 320);
      dot(P, state.rmm, py, { color: C.gold, r: 6, ring: C.text });
      const hx = P.X(state.rmm);
      const hy = P.Y(py);
      drawHandle(P.ctx, hx, hy, C.gold, 7);
      hold(hx, hy, (st, px) => {
        st.rmm = Math.round(clamp(P.X.invert(px), 0.05, 2) / 0.01) * 0.01;
      });
    } else {
      label(P, `r = ${fig(state.rmm)} mm`, [1.0, 140], { color: alpha(C.text, 0.65) });
    }
  },
  law() {
    return [String.raw`h = \frac{2\sigma\cos\theta}{\rho g r}`, String.raw`\Delta p = \sigma\left(\frac{1}{R_1} + \frac{1}{R_2}\right)`];
  },
  liveRows(s, c) {
    return cells([
      ['liquid', c.L.name],
      ['r', `${fig(s.rmm)} mm`],
      ['h', `${fig(c.hmm)} mm`],
      ['θ', `${c.L.theta}°`],
      ['Δp drop', `${fig(c.dp)} Pa`],
      ['gap', `${fig(c.gap)}`],
    ]);
  },
  readout(s, c) {
    const dir = c.hmm >= 0 ? 'rises' : 'sinks';
    return [
      kv('Liquid', `${c.L.name} (σ = ${c.L.sigma} N/m, ρ = ${c.L.rho} kg/m³)`),
      kv('Contact angle θ', `${c.L.theta}°`),
      kv('Capillary height', `${dir} ${fig(Math.abs(c.hmm))} mm`),
      kv('Pressure jump across drop (2σ/r)', `${fig(c.dp)} Pa`),
      kv('Force balance vs energy minimum gap', `${fig(c.gap)}`),
    ].join('');
  },
  coach(s, c) {
    const msg = c.hmm >= 0
      ? `The liquid wets glass (θ = ${c.L.theta}° < 90°), so the rim pulls the column up ${fig(c.hmm)} mm. Halving r doubles h.`
      : `Mercury does not wet glass (θ = ${c.L.theta}° > 90°), so cos θ < 0 and the column drops ${fig(Math.abs(c.hmm))} mm below the surface.`;
    return { title: `${c.L.name} in a ${fig(s.rmm)} mm tube`, body: msg };
  },
});
