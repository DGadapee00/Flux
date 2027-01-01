/** A rotating viscometer: a bob turns in a still cup, and the torque gives the viscosity. */
import { BOB, FLOW_CURVES, viscometer } from '@flux/subjects/mechanics/fluid-rest.js';
import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, INK, alpha, chart, clamp, dot, line, power, range, scene } from './pic.js';

const { PI, cos, hypot, log10, sin } = Math;
const R1 = BOB.R1 * 1000;

export default defineLab({
  id: 'viscometer',
  exam: 'u1',
  title: 'Viscometer',
  hint: 'Drag the bead on the cup to widen the gap. Drag the bead on the graph to turn the bob faster.',
  gapLimit: 1e-6,
  flow: true,
  knobs: [
    { key: 'liquid', label: 'Liquid', options: Object.entries(FLOW_CURVES).map(([id, f]) => [id, f.name]) },
    { key: 'logN', label: 'Turns a minute', min: 0, max: 2.5, step: 0.01, log: true },
    { key: 'gapMm', label: 'Gap (mm)', min: 1, max: 10, step: 0.5 },
  ],
  note: 'Seen from above. The bob has a radius of 20 mm and 60 mm of it is in the liquid. The flow curves are typical, not measured.',
  scenarios: [
    { id: 'oil', name: 'Motor oil', liquid: 'oil', logN: log10(60), gapMm: 2 },
    { id: 'paint', name: 'Wall paint, turned slowly', liquid: 'paint', logN: log10(6), gapMm: 2 },
    { id: 'brush', name: 'Wall paint, turned fast', liquid: 'paint', logN: log10(300), gapMm: 2 },
    { id: 'starch', name: 'Cornstarch in water', liquid: 'starch', logN: log10(60), gapMm: 2 },
    { id: 'wide', name: 'Honey in a wide cup', liquid: 'honey', logN: log10(30), gapMm: 10 },
  ],
  sweep: () => ({ key: 'logN', lo: 0, hi: 2.5 }),
  compute: (s) => viscometer({ liquid: s.liquid, rpm: 10 ** s.logN, gapMm: s.gapMm }),
  paint(B, s, c) {
    const [a, b] = B.split(0.52, 0.52);
    const R2 = R1 + s.gapMm;
    const S = scene(B, a, { x0: -34, x1: 34, y0: -34, y1: 34 });
    const ring = (r, n = 72) => range(0, 2 * PI, n).map((t) => [r * cos(t), r * sin(t)]);
    line(S, ring(R2 + 3), { color: INK.wall, fill: INK.metal, width: 1.5, close: true });
    line(S, ring(R2), { color: INK.wall, fill: '#1a2a31', width: 1.5, close: true });
    line(S, ring(R1), { color: INK.wall, fill: '#5c5e66', width: 1.5, close: true });
    const turn = -B.t * c.omega * (c.omega > 4 ? 4 / c.omega : 1);
    line(S, [[0, 0], [R1 * cos(turn), R1 * sin(turn)]], { color: alpha(C.gold, 0.9), width: 3 });
    if (!B.blind) {
      for (let i = 1; i <= 3; i++) {
        const r = R1 + (s.gapMm * (i - 0.5)) / 3;
        const w = c.speed(r / 1000) / (r / 1000) / c.omega;
        for (let k = 0; k < 12; k++) {
          const t = turn * w + (k * PI) / 6;
          dotAt(S, r * cos(t), r * sin(t), alpha(C.text, 0.65));
        }
      }
      // The speed across the gap, drawn outward from the bob along the left side.
      const V = c.omega * (R1 / 1000);
      line(S, range(R1, R2, 20).map((r) => [-r, (11 * c.speed(r / 1000)) / V]), { color: C.teal, width: 2.5 });
      line(S, [[-R1, 0], [-R1, 11]], { color: C.teal, width: 1.5 });
      B.say(S, 'speed', [-R1, 11], { color: C.teal, side: 'tr', opt: true });
    }
    B.say(S, 'bob', [0, -7], { color: C.text, side: 'b' });
    B.say(S, `gap ${fig(s.gapMm)} mm`, [0, -R2 - 3], { color: C.muted, side: 'b', d: 2 });
    B.say(S, `${fig(10 ** s.logN)} turns a minute`, [0, R2 + 3], { color: C.gold, side: 't', d: 2 });
    B.bead(S.X(R2 * cos(0.6)), S.Y(R2 * sin(0.6)), (x, y, st) => { st.gapMm = hypot(S.x(x), S.y(y)) - R1; });

    const P = chart(B, b, { lo: 0.1, hi: 1e3, log: true, label: 'shear rate at the bob (1/s)', fmt: power }, { lo: 0.1, hi: 1e4, log: true, label: 'stress at the bob (Pa)', fmt: power });
    for (const [id, f] of Object.entries(FLOW_CURVES)) {
      const mine = id === s.liquid;
      if (B.blind && mine) continue;
      line(P, [[0.1, f.K * 0.1 ** f.n], [1e3, f.K * 1e3 ** f.n]], { color: mine ? C.teal : alpha(C.text, 0.28), width: mine ? 2.5 : 1.2 });
      if (!B.blind) B.say(P, id, { oil: [0.8, 0.2], honey: [2, 16], paint: [0.3, 3.3], starch: [300, 2600] }[id], { color: mine ? C.teal : C.muted, side: id === 'oil' || id === 'starch' ? 'br' : 'tl', opt: true });
    }
    if (B.blind) return;
    dot(P, [c.wall, c.tau]);
    B.say(P, `${fig(c.tau)} Pa`, [c.wall, c.tau], { color: C.pink, side: 'br', bold: true, d: 14 });
    B.bead(P.X(c.wall), P.Y(c.tau), (x, y, st) => { st.logN += log10(clamp(P.x(x), 0.1, 1e3) / viscometer({ liquid: st.liquid, rpm: 10 ** st.logN, gapMm: st.gapMm }).wall); });
  },
  law: () => [String.raw`\tau = \frac{T}{2\pi r^2 L}`, String.raw`T \approx \mu\,\frac{2\pi R^3 L\,\omega}{h}\ \text{(narrow gap)}`, String.raw`\tau = K\dot\gamma^{\,n}`],
  liveRows: (s, c) => [
    kv('Shear rate at the bob', `${fig(c.wall)} 1/s`),
    kv('Stress at the bob', `${fig(c.tau)} Pa`),
    kv('Viscosity there, stress ÷ rate', `${fig(c.mu)} Pa·s`),
    kv('Torque', `${fig(c.T * 1000)} mN·m`),
    kv('Torque, gap taken as flat', `${fig(c.flat.T * 1000)} mN·m`),
    kv('Two routes differ by', c.gap.toExponential(0)),
  ].join(''),
  readout: (s, c) => cells([['torque', `${fig(c.T * 1000)} mN·m`], ['shear rate', `${fig(c.wall)} 1/s`], ['stress', `${fig(c.tau)} Pa`], ['viscosity', `${fig(c.mu)} Pa·s`]]),
  coach(s, c) {
    const out = '<b>What the model leaves out.</b> The drag on the flat end of the bob, and swirls that appear at high speed in thin liquids.';
    if (s.gapMm > 6) return { title: 'A wide gap is not a flat layer', body: `The stress falls as 1/r² across the gap, so the liquid shears most beside the bob. The flat-layer formula gives ${fig(c.flat.T * 1000)} mN·m. The true torque is ${fig(c.T * 1000)}. ${out}` };
    if (c.n < 1) return { title: 'Thinner when it is worked', body: `On log scales the slope is ${fig(c.n)}, less than 1. Ten times the shear rate takes only ${fig(10 ** c.n)} times the stress. The paint flows under the brush and then holds still on the wall. ${out}` };
    if (c.n > 1) return { title: 'Thicker when it is worked', body: `The slope is ${fig(c.n)}, more than 1. Ten times the shear rate takes ${fig(10 ** c.n)} times the stress. Stir slowly and it pours. Punch it and it stiffens. ${out}` };
    return { title: 'One number tells all', body: `A Newtonian liquid has a slope of 1 on log scales. The viscosity is ${fig(c.mu)} Pa·s at every speed, so one reading of the torque is enough. ${out}` };
  },
  predictions: [
    { id: 'vm-paint', scenario: 'paint', ask: 'Turn the bob in the paint ten times faster. By what factor does the torque change?', apply(s) { s.logN += 1; }, watch: [{ id: 'T', label: 'the torque', get: (c) => c.T }], mode: 'factor', factors: [1, 3.162, 10], expect: { T: 3.162 }, why: 'The paint’s stress goes as the square root of the shear rate. Ten times the speed gives √10 = 3.16 times the torque.' },
    { id: 'vm-gap', scenario: 'oil', ask: 'Widen the gap from 2 mm to 4 mm at the same speed. Does the torque double, halve, or fall by a little less than half?', apply(s) { s.gapMm = 4; }, watch: [{ id: 'T', label: 'the torque', get: (c) => c.T }], mode: 'factor', factors: [2, 0.568, 0.25], expect: { T: 0.568 }, why: 'A flat layer twice as thick would take half the torque. The layer curves round the bob, so most of the shearing stays close to it. The torque falls to 0.57 of what it was.' },
  ],
});

function dotAt(P, x, y, color) {
  P.ctx.fillStyle = color;
  P.ctx.beginPath();
  P.ctx.arc(P.X(x), P.Y(y), 1.8, 0, 2 * PI);
  P.ctx.fill();
}
