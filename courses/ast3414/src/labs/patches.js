/**
 * Spots on the microwave sky. Their true size is known. The learner bends space and sees the spots grow or shrink.
 */
import { off, patch, patchCheck } from '@flux/subjects/physics/cosmos-hot.js';
import { LY_PER_PC } from '@flux/subjects/physics/cosmos.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, axes, begin, line, plotIn } from './diagram.js';
import { amount, bead, clamp, halves, words } from './kit.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { hypot, min, cos, sin, PI, abs, floor, tanh } = Math;
const SLIDERS = [{ key: 'k', label: 'Curvature share Ωk', min: -0.1, max: 0.1, step: 0.001 }];
const SCENARIOS = [
  { id: 'flat', name: 'Flat space', k: 0 },
  { id: 'ball', name: 'Like a ball', k: -0.1 },
  { id: 'saddle', name: 'Like a saddle', k: 0.1 },
  { id: 'hint', name: 'Bent a little, Ωk = −0.02', k: -0.02 },
];
const toss = (i) => { const v = sin(i * 91.7 + 4.1) * 43758.5453; return v - floor(v); };
/** Waves of nearly one length in many directions. Their sum has spots of nearly one size. */
const WAVES = Array.from({ length: 22 }, (_, i) => { const a = (PI * (i + toss(i))) / 22; const q = 0.7 + 0.6 * toss(i + 50); return [q * cos(a), q * sin(a), 2 * PI * toss(i + 99)]; });
/** One swing from hot to cold to hot is this many times the angle of the sound's reach. */
const SWING = 2.75;
const FIELD = 8;
let P = null;
let curve = null;
const road = () => (curve ??= Array.from({ length: 41 }, (_, i) => { const k = -0.1 + 0.005 * i; return [k, patch(k).degrees]; }));

export default defineLab({
  id: 'patches',
  exam: 'u5',
  title: 'Spots on the sky',
  app: false,
  hint: 'Drag the bead sideways to bend space.',
  gapLimit: 1e-3,
  defaultState: () => ({ k: 0, scenarioId: 'flat' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { Object.assign(s, { k: SCENARIOS.find((x) => x.id === id).k, scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { k: 0 })}<p class="tiny">The map is invented, with spots of the right size. It is not a picture of the real sky. Matter stays at 31%, and dark energy takes up the rest.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute(s) { const p = patch(s.k); return { ...p, straightAngle: ((p.reach / p.straight) * 180) / PI, gly: (p.straight * LY_PER_PC) / 1000, gap: off(p.degrees, patchCheck(s.k).degrees) }; },
  hand: {
    near: (s, x, y) => !!P && P.at && hypot(x - P.at[0], y - P.at[1]) < 32,
    move(s, x) { s.k = Number(clamp(P.X.invert(x), -0.1, 0.1).toFixed(4)); },
  },
  predictions: [
    { id: 'patch-ball', scenario: 'flat', ask: 'Bend space so that it is like a ball. The spots keep their true size. How large do they look?', apply(s) { s.k = -0.05; }, watch: [{ id: 'd', label: 'their angle on the sky', get: (c) => c.degrees }], expect: { d: 'bigger' }, why: 'In ball-like space rays that set out apart bend toward each other. A thing of known size at the far end fills a larger angle.' },
    { id: 'patch-saddle', scenario: 'flat', ask: 'Now make space like a saddle. How large do the spots look?', apply(s) { s.k = 0.05; }, watch: [{ id: 'd', label: 'their angle on the sky', get: (c) => c.degrees }], expect: { d: 'smaller' }, why: 'Here rays bend apart, so the same thing fills a smaller angle.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.46);
    const side = min(left.x1 - left.x0 - 12, left.y1 - left.y0 - 38);
    const [x0, y0] = [(left.x0 + left.x1 - side) / 2, (left.y0 + left.y1 - side) / 2 - 8];
    if (blind) { ctx.fillStyle = alpha(C.text, 0.05); ctx.fillRect(x0, y0, side, side); words(ctx, '?', x0 + side / 2, y0 + side / 2, { color: C.muted, bold: true }); } else {
      const n = 72;
      const cell = side / n;
      const q = (2 * PI * FIELD) / (n * SWING * c.degrees);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        let v = 0;
        for (const [a, b, p] of WAVES) v += cos(q * (a * (i - n / 2) + b * (j - n / 2)) + p);
        const t = tanh(v / 4.2);
        ctx.fillStyle = t > 0 ? `rgb(${Math.round(70 + 185 * t)}, ${Math.round(66 + 90 * t)}, ${Math.round(80 - 30 * t)})` : `rgb(${Math.round(70 + 50 * t)}, ${Math.round(66 - 40 * t)}, ${Math.round(80 - 150 * t)})`;
        ctx.fillRect(x0 + i * cell, y0 + j * cell, cell + 0.7, cell + 0.7);
      }
    }
    // A degree, for scale.
    const deg = side / FIELD;
    const yb = y0 + side + 10;
    ctx.strokeStyle = C.text; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, yb); ctx.lineTo(x0 + deg, yb); ctx.stroke();
    words(ctx, 'one degree', x0 + deg + 6, yb + 1, { color: C.muted, align: 'left' });

    P = plotIn(B, right, { lo: -0.1, hi: 0.1 }, { lo: 0.45, hi: 0.75 }, { left: 44, right: 16, top: 30, bottom: 42 });
    P.at = null;
    axes(P, { xLabel: 'curvature share Ωk', yLabel: 'reach of sound, degrees' });
    if (blind) return;
    const { X, box } = P;
    ctx.fillStyle = alpha(C.green, 0.35); ctx.fillRect(X(-0.004), box.y0, X(0.004) - X(-0.004), box.y1 - box.y0);
    words(ctx, 'measured', X(0.008), box.y0 + 10, { color: C.green, align: 'left', edge: C.bg });
    words(ctx, 'ball', box.x0 + 8, box.y1 - 12, { color: C.dim, align: 'left' });
    words(ctx, 'saddle', box.x1 - 6, box.y1 - 12, { color: C.dim, align: 'right' });
    line(P, road(), { color: C.yellow, width: 2.6 });
    bead(P, s.k, c.degrees);
    P.at = [X(s.k), P.Y(c.degrees)];
  },
  law: () => [String.raw`\theta=\frac{\text{reach of sound}}{S(\chi)}`],
  liveRows: (s, c) => kv('Reach of sound, in today’s size', `${amount(c.reach)} Mpc`) + kv('Distance to the spots now', `${amount(c.gly)} billion ly`) + kv('Angle on the sky', `${c.degrees.toFixed(3)}°`) + kv('With straight rays it would be', `${c.straightAngle.toFixed(3)}°`),
  readout: (s, c) => cells([['Angle of the reach', `${c.degrees.toFixed(3)}°`], ['Space', abs(s.k) < 5e-4 ? 'flat' : s.k < 0 ? 'like a ball' : 'like a saddle'], ['Dark energy', `${amount(100 * c.M.L)}%`]]),
  coach(s, c) {
    if (abs(s.k) <= 0.004) return { title: 'This is our sky', body: 'The spots have the size that flat space gives. The green strip shows how much room the measurements leave.' };
    return s.k < 0 ? { title: 'Too large', body: 'Rays from the two edges of a spot bend together on the way. The spots would look larger than those we see.' } : { title: 'Too small', body: 'Rays spread apart more than in flat space. The spots would look smaller than those we see.' };
  },
});
