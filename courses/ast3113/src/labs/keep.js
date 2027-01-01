/** Who keeps their air? The speeds of a gas, and the line that only the fastest molecules cross. */
import { AMU, K, keeping, speeds } from '@flux/subjects/physics/planets/air.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha } from './diagram.js';
import { flatLab } from './flat.js';
import { ROCK, amount, bead, chart, clamp, halves, power, ring, rgba, shaft, trace, words, within } from './paint.js';

const { PI, cos, sin, sqrt, max, log10, floor } = Math;
const HOT = [50, 2000];
const HEAVY = [0, 1.7];
const OUT = [0.5, 62];
/** Forty molecules: where they are, which way they go, and where each stands in the order of speed. */
const MOLES = Array.from({ length: 44 }, (_, i) => ({ u: (0.5 + i * 0.569840) % 1, v: (i * 0.754878) % 1, way: i * 1.7 + 0.9 * (i % 7), rank: (i + 0.5) / 44 }));
/** Speed below which a share q of the molecules move, in units of the most likely speed. */
const QUANT = (() => { const t = []; let s = 0; const n = 4000; for (let i = 0; i < n; i++) { const x = ((i + 0.5) * 4) / n; s += ((4 / sqrt(PI)) * x * x * Math.exp(-x * x) * 4) / n; t.push(s); } return (q) => (4 * t.findIndex((v) => v >= q)) / n; })();
const RANKS = MOLES.map((m) => QUANT(m.rank));
const part = (f) => (f > 0.001 ? `${amount(100 * f, 2)}%` : f < 1e-30 ? 'none to speak of' : `1 in ${power(Math.round(-log10(f)))}`);
const NAMES = { 1: 'hydrogen atoms', 2: 'hydrogen', 4: 'helium', 16: 'oxygen atoms', 18: 'water', 28: 'nitrogen', 44: 'carbon dioxide' };
const gas = (m) => { const k = Object.keys(NAMES).find((q) => Math.abs(q - m) < 0.02 * q); return k ? NAMES[k] : 'this gas'; };

export default flatLab({
  id: 'keep',
  exam: 'u5',
  title: 'Who keeps their air?',
  hint: 'Drag the red line to change the planet’s pull. Drag the yellow bead to warm the gas.',
  gapLimit: 0.01,
  sliders: [
    { key: 'T', label: 'Temperature of the top air (K)', min: HOT[0], max: HOT[1], step: 5 },
    { key: 'logM', label: 'Weight of a molecule (hydrogen atom = 1)', min: HEAVY[0], max: HEAVY[1], step: 0.001, log: true },
    { key: 'vesc', label: 'Escape speed (km/s)', min: OUT[0], max: OUT[1], step: 0.01 },
  ],
  scenarios: [
    { id: 'earth', name: 'Hydrogen atoms above Earth', T: 1000, logM: 0, vesc: 10.8 },
    { id: 'nitrogen', name: 'Nitrogen above Earth', T: 1000, logM: log10(28), vesc: 10.8 },
    { id: 'moon', name: 'Water on the sunlit Moon', T: 390, logM: log10(18), vesc: 2.38 },
    { id: 'jupiter', name: 'Hydrogen above Jupiter', T: 900, logM: log10(2), vesc: 59.5 },
  ],
  tiny: 'This is the thin top of the air, where a molecule moving up fast enough meets nothing and is gone.',
  compute: (s) => keeping({ m: 10 ** s.logM, T: s.T, vesc: s.vesc }),
  predictions: [
    { id: 'keep-heavy', scenario: 'earth', ask: 'Swap the hydrogen atoms for helium, four times as heavy. By what factor does the usual speed change?', apply(s) { s.logM = log10(4); }, watch: [{ id: 'v', label: 'Usual speed', get: (c) => c.rms }], mode: 'factor', factors: [0.25, 0.5, 1, 2], expect: { v: 0.5 }, why: 'At one temperature all molecules have the same energy on average. Energy is mv²/2, so four times the mass has half the speed.' },
    { id: 'keep-hot', scenario: 'moon', ask: 'Cool the Moon to 100 K. What happens to the share of water molecules fast enough to leave?', apply(s) { s.T = 100; }, watch: [{ id: 'f', label: 'Share fast enough', get: (c) => c.fast }], expect: { f: 'smaller' }, why: 'The tail of the curve shrinks at a great rate as the gas cools. Cold bodies far from the Sun can keep air that the Moon cannot.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.48, 0.46);
    const W = left.x1 - left.x0;
    const box = { x0: left.x0, x1: left.x1, y0: left.y0 + 20, y1: left.y1 - 22 };
    const undo = within(ctx, box);
    const R = W * 1.5;
    const hill = box.y1 - (slim ? 16 : 30);
    ctx.beginPath(); ctx.arc(left.x0 + W / 2, hill + R, R, 0, 2 * PI); ctx.fillStyle = rgba(c.vesc > 30 ? ROCK.jupiter : c.vesc < 3.5 ? ROCK.moon : ROCK.earth); ctx.fill();
    const high = hill - box.y0;
    let gone = 0;
    MOLES.slice(0, blind ? 8 : 44).forEach((m, i) => {
      const x = left.x0 + 6 + m.u * (W - 12);
      const y = box.y0 + 8 + m.v * (high - 22);
      const fast = !blind && RANKS[i] > c.s;
      if (fast) gone++;
      const v = blind ? 1 : RANKS[i] * c.top;
      const len = blind ? 9 : clamp((v / max(c.vesc, c.top)) * (slim ? 26 : 40), 2, slim ? 34 : 56);
      const a = fast ? -PI / 2 + 0.5 * sin(m.way) : m.way;
      ctx.beginPath(); ctx.arc(x, y, slim ? 1.8 : 2.4, 0, 2 * PI); ctx.fillStyle = fast ? C.red : C.teal; ctx.fill();
      if (len > 5) shaft(ctx, x, y, x + len * cos(a), y + len * sin(a), fast ? C.red : alpha(C.teal, 0.8), fast ? 2 : 1.2);
    });
    undo();
    words(ctx, blind ? 'the top of the air' : slim ? 'top of the air' : `top of the air: ${gas(c.m)}`, left.x0 + W / 2, left.y0 + 9, { color: C.muted });
    if (blind) { words(ctx, 'who gets away?', left.x0 + W / 2, left.y1 - 9, { color: C.muted }); return; }
    words(ctx, c.keeps ? 'held for ages' : c.ratio < 3.5 ? 'leaks away fast' : 'slowly leaks', left.x0 + W / 2, left.y1 - 9, { bold: true, color: c.keeps ? C.teal : C.red });
    const hi = max(1.25 * c.vesc, 3.2 * c.top);
    const step = [0.5, 1, 2, 5, 10, 20, 30].find((v) => hi / v < (slim ? 4.2 : 6.5)) ?? 30;
    const ticks = Array.from({ length: floor(hi / step) + 1 }, (_, i) => i * step);
    const P = chart(B, right, { lo: 0, hi, ticks, label: slim ? 'Speed, km/s' : 'Speed of a molecule, km/s' }, { lo: 0, hi: 1.22, ticks: [], label: slim ? 'How many' : 'How many have this speed' });
    const peak = speeds(c.top, c.m, c.T);
    const shape = (v) => speeds(v, c.m, c.T) / peak;
    const pts = Array.from({ length: 121 }, (_, i) => (i * hi) / 120).map((v) => [P.X(v), P.Y(shape(v))]);
    trace(ctx, pts, C.teal, 2.3, [], alpha(C.teal, 0.14));
    const tail = Array.from({ length: 41 }, (_, i) => c.vesc + (i * (hi - c.vesc)) / 40).map((v) => [P.X(v), P.Y(shape(v))]);
    trace(ctx, [[P.X(c.vesc), P.Y(0)], ...tail, [P.X(hi), P.Y(0)]], C.red, 1, [], alpha(C.red, 0.7));
    trace(ctx, [[P.X(c.vesc), P.Y(0)], [P.X(c.vesc), P.Y(1.12)]], C.red, 2);
    const right2 = P.X(c.vesc) > (P.box.x0 + P.box.x1) / 2;
    words(ctx, slim ? 'escape' : 'fast enough to leave', P.X(c.vesc) + (right2 ? -6 : 6), P.Y(1.16), { color: C.red, align: right2 ? 'right' : 'left', edge: '#0e0f12' });
    ring(ctx, P.X(c.vesc), P.Y(0.62), slim ? 7 : 9, C.yellow, [], 2);
    hold(P.X(c.vesc), P.Y(0.62), (st, x) => { st.vesc = clamp(P.X.invert(x), ...OUT); });
    bead(ctx, P.X(c.top), P.Y(1));
    hold(P.X(c.top), P.Y(1), (st, x) => { const v = max(0.01, P.X.invert(x)) * 1000; st.T = clamp((v * v * 10 ** st.logM * AMU) / (2 * K), ...HOT); });
  },
  law: () => [String.raw`v_{\text{usual}}=\sqrt{\frac{3kT}{m}}`, String.raw`\text{kept for ages if } v_{\text{esc}}>6\,v_{\text{usual}}`],
  liveRows: (s, c) => kv('Gas', gas(c.m)) + kv('Usual speed', `${amount(c.rms)} km/s`) + kv('Escape speed', `${amount(c.vesc)} km/s`) + kv('Escape ÷ usual', amount(c.ratio)) + kv('Fast enough to leave', part(c.fast)),
  readout: (s, c) => cells([['Usual speed', `${amount(c.rms)} km/s`], ['Escape', `${amount(c.vesc)} km/s`], ['Ratio', amount(c.ratio)], ['Fast enough', c.fast < 1e-30 ? 'none' : part(c.fast)]]),
  coach(s, c) {
    if (c.keeps) return { title: 'Safe for billions of years', body: 'The escape speed is more than six times the usual speed. So few molecules are fast enough that the planet can keep this gas for its whole life.' };
    if (c.ratio < 3.5) return { title: 'It cannot last', body: 'A real share of the molecules can leave at any moment. As they go, collisions refill the fast end of the curve, and more follow. Earth cannot hold on to hydrogen for this reason.' };
    return { title: 'A slow leak', body: 'The share that can go is tiny. But the top of the air is replaced over and over, and there are billions of years. So a tiny share can still empty the sky.' };
  },
});
