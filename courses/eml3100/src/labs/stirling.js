import { cells, kv } from '../ui/shared.js';
import { cycle, verifyCycle, minVolume, pressure } from '../data/stirling.js';
import { C, alpha, axes, layout, dot, line, note } from './diagram.js';
import { defineLab } from './define.js';
import { bindSlider, slider, leavesOut } from './widgets.js';

const scenarios = [
  { id: 'ideal', name: 'Perfect recovery', hot: 600, cold: 300, recovery: 100, ratio: 2, hz: 5 },
  { id: 'bench', name: 'Partial recovery', hot: 600, cold: 300, recovery: 70, ratio: 2, hz: 5 },
  { id: 'mild', name: 'Small temperature gap', hot: 380, cold: 310, recovery: 80, ratio: 1.4, hz: 3 },
];
const fields = [
  ['progress', 'Trace cycle', '%', 0, 100, 1],
  ['hot', 'Hot gas', 'K', 370, 900, 5],
  ['cold', 'Cold gas', 'K', 260, 340, 5],
  ['ratio', 'Volume ratio', '×', 1.2, 4, 0.1],
  ['recovery', 'Heat recovery', '%', 0, 100, 5],
  ['hz', 'Cycles per second', 'Hz', 1, 20, 1],
];
const legs = ['1 → 2   Hot expansion', '2 → 3   Cooling at fixed volume',
  '3 → 4   Cold compression', '4 → 1   Heating at fixed volume'];
const percent = x => (100 * x).toFixed(1) + '%';
const joules = x => x.toFixed(2) + ' J';
const apply = (id, s) => Object.assign(s, scenarios.find(sc => sc.id === id), { scenarioId: id, progress: 12 });

function draw(canvas, s, c, { blind } = {}) {
  const a = minVolume;
  const b = a * s.ratio;
  const margin = (b - a) * 0.12;
  const peak = pressure(s.hot, a);
  const low = pressure(s.cold, b);
  const P = layout(canvas, { lo: a - margin, hi: b + margin },
    { lo: Math.max(0, low - (peak - low) * 0.15), hi: peak + (peak - low) * 0.12 },
    { left: 48, right: 20, top: 50, bottom: 44 });
  const { ctx, X, Y, free } = P;
  axes(P, { xLabel: 'Volume (cm³)', yLabel: 'Pressure (kPa)', yCount: 4 });
  ctx.fillStyle = C.text;
  ctx.font = 'bold 14px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(blind ? 'Sketch the four paths first' : legs[c.leg], (free.x0 + free.x1) / 2, free.y0 + 16);
  if (blind) return;
  const curve = T => Array.from({ length: 101 }, (_, i) => {
    const v = a + (b - a) * i / 100;
    return [v, pressure(T, v)];
  });
  const hot = curve(s.hot);
  const cold = curve(s.cold).reverse();
  ctx.beginPath();
  for (const [v, p] of [...hot, ...cold]) ctx.lineTo(X(v), Y(p));
  ctx.fillStyle = alpha(C.teal, 0.13);
  ctx.fill();
  const paths = [hot, [hot.at(-1), cold[0]], cold, [cold.at(-1), hot[0]]];
  paths.forEach((path, i) => {
    const color = [C.red, C.teal, C.blue, C.gold][i];
    line(P, path, { color, width: c.leg === i ? 4 : 2 });
    const [v, p] = path[0];
    note(P, String(i + 1), v, p, { color: C.text, dx: i === 0 || i === 3 ? -15 : 8, dy: 4 });
    const j = Math.floor(path.length / 2);
    const [x1, y1] = path[j - 1];
    const [x2, y2] = path[j];
    ctx.save();
    ctx.translate((X(x1) + X(x2)) / 2, (Y(y1) + Y(y2)) / 2);
    ctx.rotate(Math.atan2(Y(y2) - Y(y1), X(x2) - X(x1)));
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.lineTo(-5, -5);
    ctx.lineTo(-5, 5);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  });
  dot(P, c.volume, c.p, { color: C.yellow, r: 6 });
}

export default defineLab({
  id: 'stirling', exam: 'u4', title: 'Stirling engine', scenarios,
  hint: 'Trace one lap with the first slider.',
  defaultState: () => apply('ideal', {}),
  applyScenario: apply,
  compute: cycle, verify: verifyCycle, gapLimit: 1e-6,
  sweep: () => ({ key: 'ratio', lo: 1.2, hi: 4 }),
  controls: () => fields.map(([key, label, unit, lo, hi, step]) =>
    slider('st-' + key, label + ' (' + unit + ')', lo, lo, hi, step)).join(''),
  bind(api) {
    for (const [key] of fields) bindSlider('st-' + key, (s, v) => { s[key] = v; }, api);
  },
  syncControls(s) {
    for (const [key] of fields) {
      document.getElementById('st-' + key).value = s[key];
    }
  },
  draw,
  law: () => [String.raw`W = mR(T_H-T_C)\ln r`, String.raw`\eta = W / Q_H`],
  liveRows: (s, c) => [
    kv('Gas state', `${c.T.toFixed(0)} K · ${c.volume.toFixed(1)} cm³`),
    kv('Pressure', c.p.toFixed(1) + ' kPa'),
    kv('Heat supplied', joules(c.heat)), kv('Heat rejected', joules(c.rejected)),
    kv('Carnot limit', percent(c.limit)),
  ].join(''),
  readout: (s, c) => cells([['Work per cycle', joules(c.work)], ['Indicated power', c.power.toFixed(2) + ' W'],
    ['Efficiency', percent(c.efficiency)]]),
  coach: leavesOut('This ideal cycle prescribes the gas temperatures. It omits friction, pressure drops, dead volume and limited heat transfer. Measured shaft power can be lower.',
    (s, c) => ({ title: 'The shaded area is net work',
      body: `Follow 0.10 g of air. Expansion delivers more work than compression costs. The vertical legs do no work. The regenerator stores heat on 2 → 3 and returns it on 4 → 1. Try changing heat recovery. The loop stays fixed while the heater supplies ${joules(c.heat)} per cycle.` })),
});
