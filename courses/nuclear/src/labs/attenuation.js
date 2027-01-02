/** Through a wall. Each layer of a shield takes the same fraction of the photons. The learner drags the wall's face. */
import { SHIELDS, beam } from '@flux/subjects/physics/nuclear-matter.js';
import { chances } from '@flux/subjects/physics/nuclear-decay.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, clamp, fmt, makeLab } from './make.js';

const INK = { water: C.blue, concrete: C.muted, aluminum: C.teal, iron: C.gold, lead: C.purple };
const MOST = 6;
const COUNT = 40;
/** How many mean free paths each photon goes before it is taken. */
const reach = (() => { const r = chances(77); return Array.from({ length: COUNT }, () => -Math.log(1 - r())); })();
const len = (cm) => (cm >= 1 ? `${fmt(cm)} cm` : cm >= 0.1 ? `${fmt(cm * 10)} mm` : `${fmt(cm * 10)} mm`);

export default makeLab({
  id: 'attenuation',
  exam: 'u3',
  title: 'Through a wall',
  hint: 'Drag the far face of the wall. Watch how many photons get through.',
  scenarios: [
    { id: 'base', name: 'Cesium gammas and lead', set: { mat: 'lead', logE: Math.log10(662), logx: 0 } },
    { id: 'bunker', name: 'Cobalt gammas and a concrete wall', set: { mat: 'concrete', logE: Math.log10(1250), logx: Math.log10(20) } },
    { id: 'apron', name: 'X-rays and a lead apron', set: { mat: 'lead', logE: Math.log10(60), logx: Math.log10(0.05) } },
    { id: 'chest', name: 'X-rays through 20 cm of water', set: { mat: 'water', logE: Math.log10(60), logx: Math.log10(20) } },
  ],
  menus: [{ key: 'mat', label: 'Wall', options: Object.entries(SHIELDS).map(([k, o]) => [k, o.name]) }],
  sliders: [
    { key: 'logE', label: 'Photon energy (keV)', min: 1.478, max: 3.477, step: 0.0005, log: true },
    { key: 'logx', label: 'Thickness (cm)', min: -2, max: 2, step: 0.001, log: true },
  ],
  note: 'This counts photons that go straight through untouched. Some that bounce also reach the far side, so a thick wall lets through more than this says.',
  compute(s) { return beam({ mat: s.mat, E: 10 ** s.logE, x: 10 ** s.logx }); },
  predictions: [
    { id: 'attenuation-twice', scenario: 'bunker', ask: 'Cobalt gammas meet 20 cm of concrete. Make it 40 cm. By what factor does the share that gets through change?', apply(s) { s.logx = Math.log10(40); }, watch: [{ id: 't', label: 'What gets through', get: (c) => c.through }], mode: 'factor', factors: [0.5, 0.25, 0.07, 0], tol: 0.05, expect: { t: 0.07 }, why: 'The first 20 cm lets 7% through. The second 20 cm does the same to what reaches it. So 7% of 7% is left, about half a percent.' },
    { id: 'attenuation-energy', scenario: 'apron', ask: 'Keep the half millimeter of lead and swap the 60 keV X-rays for 662 keV gammas. What happens to the share that gets through, and to the half-layer?', apply(s) { s.logE = Math.log10(662); }, watch: [{ id: 't', label: 'What gets through', get: (c) => c.through }, { id: 'h', label: 'Half-layer', get: (c) => c.half }], expect: { t: 'bigger', h: 'bigger' }, why: 'Lead’s electrons swallow low-energy photons whole. At 662 keV that hardly happens, and most photons can only bounce. An X-ray apron does almost nothing against a gamma source.' },
  ],
  draw(B, s, c) {
    const [a, b] = B.halves(B.small ? 0.5 : 0.52);
    const [w, h] = [a.x1 - a.x0, a.y1 - a.y0];
    const [x0, x1] = [a.x0 + w * 0.16, a.x0 + w * 0.84];
    const [y0, y1] = [a.y0 + 26, a.y1 - 26];
    const full = MOST * c.half;
    const X = (x) => x0 + ((x1 - x0) * x) / full;
    const x = 10 ** s.logx;
    const face = B.blind ? x0 + (x1 - x0) * 0.5 : clamp(X(x), x0 + 2, a.x1 - 24);
    B.rect(x0, y0, face, y1, alpha(INK[s.mat], 0.22), alpha(INK[s.mat], 0.8));
    B.say(SHIELDS[s.mat].name, (x0 + face) / 2, a.y0 + 12, { color: C.text, bold: true });
    B.say('photons', a.x0 + 4, a.y1 - 10, { align: 'left', color: C.yellow });
    if (B.blind) { for (let i = 0; i < 10; i++) { const y = y0 + ((i + 0.5) * (y1 - y0)) / 10; B.arrow(a.x0 + 4, y, x0 - 2, y, alpha(C.yellow, 0.7), 1.5); } return; }
    let out = 0;
    reach.forEach((d, i) => {
      const y = y0 + ((i + 0.5) * (y1 - y0)) / COUNT;
      const stop = d / c.mu;
      if (stop >= x) { out++; B.line(a.x0 + 4, y, a.x1 - 4, y, alpha(C.yellow, 0.85), 1.4); } else { B.line(a.x0 + 4, y, X(stop), y, alpha(C.yellow, 0.35), 1); B.dot(X(stop), y, 2.4, C.red); }
    });
    if (x < full) for (let k = 1; k * c.half < x; k++) B.line(X(k * c.half), y0, X(k * c.half), y1, alpha(C.text, 0.35), 1, [3, 4]);
    B.edge('face', face, y0, face, y1, (t, px) => { t.logx = Math.log10(clamp((clamp((px - x0) / (x1 - x0), 0.01, 1)) * full, 0.01, 100)); });
    B.line(face, y0, face, y1, C.yellow, 3);
    B.say(`${out} of ${COUNT} out`, a.x1 - 4, a.y1 - 10, { align: 'right', color: C.yellow, bold: true });
    const thin = full < 1;
    const k = thin ? 10 : 1;
    const P = B.chart(b, { lo: 0, hi: full * k, label: `Thickness, ${thin ? 'mm' : 'cm'}` }, { lo: 0, hi: 100, label: '% that get through' });
    const pts = Array.from({ length: 121 }, (_, i) => [(full * k * i) / 120, 100 * 2 ** ((-MOST * i) / 120)]);
    P.area(pts.filter(([v]) => v <= x * k), alpha(C.yellow, 0.1));
    P.curve(pts, { color: C.yellow, width: 2.5 });
    for (let i = 1; i < MOST; i++) P.dot(i * c.half * k, 100 * 2 ** -i, 3, C.text);
    P.bead('x', Math.min(x, full) * k, 100 * c.through, (t, v) => { t.logx = Math.log10(clamp(v / k, 0.01, 100)); });
  },
  law: () => [String.raw`\frac{I}{I_0} = e^{-\mu x}`, String.raw`x_{1/2} = \frac{\ln 2}{\mu}`],
  liveRows: (s, c) => kv('Coefficient μ', `${fmt(c.mu)} per cm`) + kv('For each g/cm²', `${fmt(c.mass)} cm²/g`) + kv('Half-layer', len(c.half)) + kv('Half-layers in the wall', fmt(c.layers)) + kv('A tenth gets through', len(c.tenth)),
  readout: (s, c) => cells([['Wall', len(10 ** s.logx)], ['Half-layer', len(c.half)], ['Gets through', `${fmt(100 * c.through)}%`]]),
  coach(s, c) {
    if (c.layers < 0.15) return { title: 'Almost clear', body: 'Nearly every photon goes through without touching an atom. A photon does not slow down on the way. It is either taken or it is not.' };
    if (c.layers > 10) return { title: 'Almost nothing left', body: 'After ten half-layers a thousandth is left. No thickness stops every one. You choose how few is few enough.' };
    return { title: 'The same fraction each time', body: 'Each half-layer, marked by a dashed line, takes half of what reaches it. Compare this with a proton, which goes a set distance and then stops.' };
  },
});
