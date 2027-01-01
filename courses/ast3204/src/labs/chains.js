/** Two ways to make helium. The learner turns the heat up, and carbon takes over from bare protons. */
import { burnCNO, burnPP, furnaces } from '@flux/subjects/physics/starcore.js';
import { C, alpha, amount, bead, begin, cells, chart, clamp, curve, dot, halves, kv, makeLab, near, legend, sci, ticks, trace, words } from './kit.js';

const SLIDERS = [
  { key: 'T', label: 'Core temperature (million K)', min: 6, max: 40, step: 0.1 },
  { key: 'X', label: 'Share of hydrogen', min: 0.05, max: 0.75, step: 0.01 },
  { key: 'logZ', label: 'Share of carbon, nitrogen and oxygen', min: -4, max: -1.5, step: 0.05, log: true },
];
const RHO = 1e5;
const WHEEL = ['C', 'N', 'C', 'N', 'O', 'N'];
const pct = (x) => (x < 0.001 ? 'under 0.1%' : x > 0.9995 ? 'over 99.9%' : `${amount(100 * x)}%`);
let S = null;
let P = null;
const ball = (ctx, x, y, r, color, t = '') => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill(); if (t) words(ctx, t, x, y + 0.5, { color: '#14161c', bold: true }); };

export default makeLab({
  id: 'chains', exam: 'u6', title: 'Two ways to make helium',
  hint: 'Drag the yellow bead to a hotter core.',
  gapLimit: 0.01,
  sliders: SLIDERS,
  scenarios: [
    { id: 'sun', name: 'The Sun’s core', T: 15.7, X: 0.34, logZ: -2.05 },
    { id: 'hot', name: 'The core of a star of 10 Suns', T: 31, X: 0.5, logZ: -2.05 },
    { id: 'dwarf', name: 'The core of a red dwarf', T: 8, X: 0.7, logZ: -2.05 },
    { id: 'first', name: 'One of the first stars, with almost no carbon', T: 25, X: 0.7, logZ: -4 },
  ],
  extra: { spin: 0 },
  tip: 'The density is the same for both, 100 tonnes in a cubic metre, so only the heat and the mix matter.',
  slow: true,
  moves(dt, s) { s.spin = (s.spin + dt * 0.25) % 1; },
  compute: (s) => furnaces({ T: s.T, X: s.X, Z: 10 ** s.logZ, rho: RHO }),
  hand: {
    near: (s, x, y) => !!P && near(x, y, P.X(s.T), P.Y(P.now), 32),
    move(s, x) { s.T = clamp(P.X.invert(x), 6, 40); },
  },
  predictions: [
    { id: 'chains-hot', scenario: 'sun', ask: 'Heat the Sun’s core to 25 million K. Does the carbon way make more than half of the energy then?', apply(s) { s.T = 25; }, watch: [{ id: 'c', label: 'Does the carbon way lead?', mode: 'bool', get: (c) => c.share > 0.5 }], expect: { c: true }, why: 'The carbon way has a much higher barrier, so it answers far more strongly to heat. Near 19 million K it overtakes.' },
    { id: 'chains-x', scenario: 'dwarf', ask: 'Half of a red dwarf’s hydrogen is used up, and the heat stays the same. By what factor does its power change?', apply(s) { s.X = 0.35; }, watch: [{ id: 'p', label: 'Power from a kilogram', get: (c) => c.total }], mode: 'factor', tol: 0.01, factors: [1, 0.5, 0.25, 0.125], expect: { p: 0.25 }, why: 'Two protons have to meet. With half as many of each, a meeting is a quarter as likely.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.46);
    const [w, h] = [left.x1 - left.x0, left.y1 - left.y0];
    const wide = w > 1.5 * h;
    const cx = (left.x0 + left.x1) / 2;
    const big = wide ? clamp(Math.min(w / 330, h / 150), 1, 2) : clamp(Math.min(w / 190, h / 260), 0.85, 1.7);
    const r = 8 * big;
    S = { right: right.x0 };
    const lit = (share) => (blind ? 0.5 : 0.25 + 0.75 * Math.sqrt(share));
    // Protons alone: a row of four stages.
    const px = wide ? left.x0 + w * 0.27 : cx;
    const y1 = wide ? (left.y0 + left.y1) / 2 : left.y0 + 20 + 24 * big;
    words(ctx, blind ? 'protons alone' : `protons alone: ${pct(1 - c.share)}`, px, left.y0 + 10, { color: alpha(C.yellow, 0.95), bold: true });
    ctx.save(); ctx.globalAlpha = lit(1 - c.share);
    const step = Math.min((wide ? w * 0.5 : w) / 4.4, 52 * big);
    const P0 = '#f2b8a0'; const N0 = '#9fb4d8';
    const atX = (i) => px + (i - 1.5) * step;
    const gap = r * 0.95;
    const cluster = (x, y, list) => list.forEach(([dx, dy, k]) => ball(ctx, x + dx * gap * 0.62, y + dy * gap * 0.62, r * 0.66, k));
    cluster(atX(0), y1, [[-1.2, 0, P0], [1.2, 0, P0]]);
    cluster(atX(1), y1, [[-0.8, 0, P0], [0.8, 0, N0]]);
    cluster(atX(2), y1, [[-0.8, 0.6, P0], [0.8, 0.6, N0], [0, -0.8, P0]]);
    cluster(atX(3), y1, [[-0.8, -0.8, P0], [0.8, -0.8, N0], [-0.8, 0.8, N0], [0.8, 0.8, P0]]);
    ctx.fillStyle = C.muted;
    for (let i = 0; i < 3; i++) { const x = (atX(i) + atX(i + 1)) / 2; ctx.beginPath(); ctx.moveTo(x + 4, y1); ctx.lineTo(x - 3, y1 - 4); ctx.lineTo(x - 3, y1 + 4); ctx.fill(); }
    ctx.restore();
    // The wheel: carbon goes round and comes back, and takes in four protons on the way.
    const wx = wide ? left.x0 + w * 0.76 : cx;
    const top = wide ? left.y0 - 2 : y1 + 20 * big;
    words(ctx, blind ? 'with carbon' : `with carbon: ${pct(c.share)}`, wx, top + 12, { color: C.blue, bold: true });
    const R = Math.min((left.y1 - top - 30) / 2 - r - 8, (wide ? w / 2 : w) / 2 - r - 22);
    const my = top + 26 + R + r;
    ctx.save(); ctx.globalAlpha = lit(c.share);
    ctx.strokeStyle = alpha(C.blue, 0.7); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(wx, my, R, 0, 2 * Math.PI); ctx.stroke();
    WHEEL.forEach((e, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 3; const [x, y] = [wx + R * Math.cos(a), my + R * Math.sin(a)]; ball(ctx, x, y, r * 1.45, e === 'C' ? '#c9ced8' : e === 'N' ? '#8fc1ff' : '#ffb39a', `${e}`); });
    const a = -Math.PI / 2 + s.spin * 2 * Math.PI;
    dotAt(ctx, wx + R * Math.cos(a), my + R * Math.sin(a), 5, C.yellow);
    ctx.restore();
    words(ctx, '4 H in', wx, my - 8, { color: C.muted });
    words(ctx, '1 He out', wx, my + 10, { color: C.muted });
    if (blind) { P = null; return; }
    const Z = 10 ** s.logZ;
    P = chart(B, right, { lo: 6, hi: 40, log: true, ticks: ticks(6, 10, 20, 40), label: 'Core, million K' }, { lo: 1e-6, hi: 1e3, log: true, ticks: [[1e-6, '10⁻⁶'], [1e-3, '10⁻³'], [1, '1'], [1e3, '10³']], label: 'Watts from each kilogram' }, { left: 48, right: 14, top: 38, bottom: 42 });
    const clip = (f) => curve(f, 6, 40, 80, true).filter(([, v]) => v > 1e-6);
    trace(P, clip((T) => burnPP(T, RHO, s.X)), { color: C.yellow, width: 2.5 });
    trace(P, clip((T) => burnCNO(T, RHO, s.X, Z)), { color: C.blue, width: 2.5 });
    P.now = clamp(c.total, 1e-6, 1e3);
    dot(P, s.T, Math.max(c.pp, 1e-6), { color: C.yellow, r: 4 });
    if (c.cno > 1e-6) dot(P, s.T, c.cno, { color: C.blue, r: 4 });
    bead(P, s.T, P.now, C.text);
    legend(P, [['protons alone', C.yellow], ['with carbon', C.blue]], [clip((T) => burnPP(T, RHO, s.X)), clip((T) => burnCNO(T, RHO, s.X, Z))], [[s.T, P.now]]);
  },
  law: () => [String.raw`4\,\text{H}\to\text{He}+26.7\ \text{MeV}`, String.raw`\varepsilon_{\text{pp}}\propto\rho X^2T^{4}`, String.raw`\varepsilon_{\text{CNO}}\propto\rho XZ\,T^{18}`],
  liveRows: (s, c) => kv('Core', `${amount(s.T)} million K`) + kv('Protons alone', `${sci(c.pp)} W/kg`) + kv('With carbon', `${sci(c.cno)} W/kg`) + kv('1% hotter gives', `${amount(c.power)}% more`),
  readout: (s, c) => cells([['Core', `${amount(s.T)} million K`], ['Power', `${sci(c.total)} W/kg`], ['Carbon’s share', pct(c.share)], ['Goes as', `T to the ${amount(c.power)}`]]),
  coach(s, c) {
    if (c.share < 0.3) return { title: 'Protons alone', body: 'Protons build helium step by step. The first step almost never happens, because one proton must turn into a neutron while the two touch. That keeps the Sun slow.' };
    if (c.share > 0.7) return { title: 'Carbon leads', body: 'Carbon takes in four protons, one at a time, and gives back a helium nucleus and itself. The barrier is high, so the power climbs about as the 15th to 20th power of the heat.' };
    return { title: 'An even match', body: 'Both ways matter here. A little hotter and carbon takes over. Stars a bit heavier than the Sun sit at this point.' };
  },
});
function dotAt(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill(); }
