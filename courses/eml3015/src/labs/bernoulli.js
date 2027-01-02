import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, dot, label, line, plotIn, poly, seg } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { bernoulliProfile } from '@flux/subjects/mechanics/eml3015-bernoulli.js';

/**
 * Bernoulli & EGL/HGL: steady inviscid flow through a contracting and elevated pipe.
 * Drag the throat diameter/elevation handle directly on the plot to watch pressure drop and cavitation risk.
 */
const SCENARIOS = [
  { id: 'normal', name: 'Safe throat constriction', QLs: 30, d2Cm: 6, z2: 1.5, p1Kpa: 180 },
  { id: 'cavitate', name: 'Cavitating narrow throat', QLs: 45, d2Cm: 4.5, z2: 2.0, p1Kpa: 120 },
  { id: 'hill', name: 'Elevated pipe crest', QLs: 20, d2Cm: 8, z2: 8.0, p1Kpa: 160 },
  { id: 'gentle', name: 'Gentle taper, high pressure', QLs: 20, d2Cm: 9, z2: 0.5, p1Kpa: 220 },
];

export default flatLab({
  id: 'bernoulli',
  exam: 'u4',
  title: 'Bernoulli & EGL/HGL',
  hint: 'Drag the gold throat dot higher or lower to change throat elevation z₂ and watch HGL dip toward the pipe.',
  gapLimit: 1e-5,
  scenarios: SCENARIOS,
  sliders: [
    { key: 'QLs', label: 'flow rate Q (L/s)', min: 5, max: 55, step: 1 },
    { key: 'd2Cm', label: 'throat diameter d₂ (cm)', min: 4, max: 12, step: 0.5 },
    { key: 'z2', label: 'throat elevation z₂ (m)', min: 0, max: 10, step: 0.5 },
    { key: 'p1Kpa', label: 'inlet abs pressure (kPa)', min: 80, max: 300, step: 5 },
  ],
  tiny: 'Water 998 kg/m³, inlet & exit d = 12 cm at z = 0 m, vapor pressure 2.34 kPa abs.',
  sweep: () => ({ key: 'd2Cm', lo: 4, hi: 12 }),
  compute(state) {
    return bernoulliProfile({
      Q: state.QLs / 1000,
      rho: 998,
      p1Abs: state.p1Kpa * 1000,
      z1: 0,
      d1: 0.12,
      z2: state.z2,
      d2: state.d2Cm / 100,
      z3: 0,
      d3: 0.12,
      pVapor: 2340,
    });
  },
  draw(B, state, c, { blind, hold }) {
    const [s1, s2, s3] = c.stations;
    const hMax = Math.max(c.H0 * 1.18, state.z2 + 4, 14);
    const hMin = Math.min(-4, s2.HGL - 2);
    const P = plotIn(B, B.free, { lo: 0, hi: 4 }, { lo: hMin, hi: hMax }, { left: 48, right: 16, top: 22, bottom: 38 });
    axes(P, {
      xLabel: 'station',
      yLabel: 'head (m)',
      xFmt: (v) => ({ 1: 'inlet', 2: 'throat', 3: 'exit' }[Math.round(v)] || ''),
    });

    // Pipe centerline elevation z
    line(P, [[1, s1.z], [2, s2.z], [3, s3.z]], { color: C.muted, width: 3 });
    dot(P, 2, s2.z, { color: C.gold, r: 5 });

    if (!blind) {
      // EGL line (constant in inviscid flow)
      line(P, [[1, s1.EGL], [3, s3.EGL]], { color: C.gold, width: 2.2, dash: [5, 3] });
      label(P, `EGL = ${fig(c.H0)} m`, [1.1, Math.min(hMax - 1, c.H0 + 0.8)], { color: C.gold, align: 'left' });
      // HGL line
      line(P, [[1, s1.HGL], [2, s2.HGL], [3, s3.HGL]], { color: c.cavitating ? C.red : C.teal, width: 2.5 });
      dot(P, 2, s2.HGL, { color: c.cavitating ? C.red : C.teal, r: 5 });
      label(P, c.cavitating ? 'HGL (cavitates!)' : 'HGL', [2.95, Math.max(hMin + 1, s3.HGL - 1.4)], { color: c.cavitating ? C.red : C.teal, align: 'right' });

      const hx = P.X(2);
      const hy = P.Y(s2.z);
      drawHandle(P.ctx, hx, hy, C.gold, 7);
      hold(hx, hy, (st, px, py) => {
        st.z2 = Math.round(clamp(P.Y.invert(py), 0, 10) / 0.5) * 0.5;
      });
      void poly;
      void seg;
    } else {
      label(P, `d₂ = ${fig(state.d2Cm)} cm, z₂ = ${fig(state.z2)} m`, [2, hMax * 0.65], { color: alpha(C.text, 0.65) });
    }
  },
  law() {
    return [String.raw`z + \frac{p}{\rho g} + \frac{v^2}{2g} = \text{const} = \text{EGL}`];
  },
  liveRows(s, c) {
    const [, s2] = c.stations;
    return cells([
      ['EGL', `${fig(c.H0)} m`],
      ['v₂', `${fig(s2.v)} m/s`],
      ['v₂²/2g', `${fig(s2.vHead)} m`],
      ['p₂ abs', `${fig(s2.pAbs / 1000)} kPa`],
      ['status', c.cavitating ? 'cavitates' : 'liquid'],
      ['gap', `${fig(c.gap)}`],
    ]);
  },
  readout(s, c) {
    const [s1, s2] = c.stations;
    return [
      kv('Inlet speed v₁', `${fig(s1.v)} m/s`),
      kv('Throat speed v₂', `${fig(s2.v)} m/s`),
      kv('Total head (EGL)', `${fig(c.H0)} m`),
      kv('Throat HGL (z₂ + p₂/ρg)', `${fig(s2.HGL)} m`),
      kv('Throat abs pressure p₂', `${fig(s2.pAbs / 1000)} kPa${c.cavitating ? ' (BELOW VAPOR)' : ''}`),
      kv('Bernoulli vs Euler integral gap', `${fig(c.gap)}`),
    ].join('');
  },
  coach(s, c) {
    const [, s2] = c.stations;
    return {
      title: c.cavitating ? 'Cavitation alert at the throat' : 'Energy trades pressure head for speed',
      body: c.cavitating
        ? `Throat pressure fell to ${fig(s2.pAbs / 1000)} kPa abs, below water’s vapor pressure (2.34 kPa). Bubbles flash and damage the wall.`
        : `EGL stays flat at ${fig(c.H0)} m. Speeding water through the ${fig(s.d2Cm)} cm throat raises v²/2g to ${fig(s2.vHead)} m, dipping the HGL.`,
    };
  },
});
