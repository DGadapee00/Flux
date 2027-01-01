/**
 * A mass bends light. The learner slides a far galaxy behind it and sees two images, arcs, or a ring.
 */
import { images, massOfRing, off, ringOf } from '@flux/subjects/physics/cosmos-growth.js';
import { ARCSEC, STANDARD, angularDistance, comoving } from '@flux/subjects/physics/cosmos.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, begin } from './diagram.js';
import { amount, clamp, halves, ring, words } from './kit.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { log10, hypot, min, max, exp, ceil, PI } = Math;
const SLIDERS = [
  { key: 'logM', label: 'Mass inside the ring, billions of Suns', min: 11, max: 15.3, step: 0.01, log: true, unit: 1e-9 },
  { key: 'b', label: 'Far galaxy off the line, arcseconds', min: 0, max: 60, step: 0.01 },
];
const SCENARIOS = [
  { id: 'galaxy', name: 'A galaxy as a lens', M: 3e11, b: 0.5, zl: 0.3, zs: 1 },
  { id: 'line', name: 'Exactly behind it', M: 3e11, b: 0, zl: 0.3, zs: 1 },
  { id: 'cluster', name: 'A cluster of galaxies', M: 2e14, b: 12, zl: 0.18, zs: 1.5 },
  { id: 'wide', name: 'Far off the line', M: 3e11, b: 2.6, zl: 0.3, zs: 1 },
];
const road = new Map();
function distances(zl, zs) {
  const key = `${zl}|${zs}`;
  if (!road.has(key)) road.set(key, { Dl: angularDistance(zl, STANDARD), Ds: angularDistance(zs, STANDARD), Dls: (comoving(zs, STANDARD) - comoving(zl, STANDARD)) / (1 + zs) });
  return road.get(key);
}
let S = null;

export default defineLab({
  id: 'lens',
  exam: 'u7',
  title: 'Gravity as a lens',
  app: false,
  hint: 'Drag the yellow mark: where the far galaxy really is.',
  gapLimit: 1e-3,
  defaultState: () => ({ logM: log10(3e11), b: 0.5, turn: 0, zl: 0.3, zs: 1, scenarioId: 'galaxy' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { const { M, b, zl, zs } = SCENARIOS.find((x) => x.id === id); Object.assign(s, { logM: log10(M), b, turn: 0, zl, zs, scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { logM: log10(3e11), b: 0.5 })}<p class="tiny">The mass is drawn as a point. Real lenses are spread out and lopsided, so their rings are often broken.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute(s) {
    const d = distances(s.zl, s.zs);
    const M = 10 ** s.logM;
    const E = ringOf(M, d.Dl, d.Ds, d.Dls);
    const two = images(s.b, E);
    return { ...d, M, E, far: two.far, near: -two.near, gain: s.b < 0.02 * E ? null : two.gain, across: (E / ARCSEC) * d.Dl * 1000, gap: max(two.gap, off(massOfRing(E, d.Dl, d.Ds, d.Dls), M)) };
  },
  hand: {
    near: (s, x, y) => !!S && hypot(x - S.at[0], y - S.at[1]) < 30,
    move(s, x, y) {
      const [u, v] = [(x - S.mid[0]) / S.px, (S.mid[1] - y) / S.px];
      const b = hypot(u, v);
      s.b = b * S.px < 4 ? 0 : clamp(b, 0, 60);
      if (s.b) s.turn = Math.atan2(v, u);
    },
  },
  predictions: [
    { id: 'lens-mass', scenario: 'galaxy', ask: 'Put four times the mass into the lens. How large is the ring it can make?', apply(s) { s.logM += log10(4); }, watch: [{ id: 'e', label: 'radius of the ring', get: (c) => c.E }], mode: 'factor', factors: [1, 2, 4, 16], expect: { e: 2 }, why: 'The bend goes as the mass and as one over the distance from it. Both together give the root: four times the mass, twice the ring.' },
    { id: 'lens-off', scenario: 'wide', ask: 'The far galaxy is well off the line. Move it in until it is nearly behind the lens. How much light reaches us?', apply(s) { s.b = 0.2; }, watch: [{ id: 'g', label: 'brightness, both images', get: (c) => c.gain }], expect: { g: 'bigger' }, why: 'The images stretch into arcs. Their light per area stays the same, so a larger image sends more light. Lenses work as telescopes.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.56);
    const mid = [(left.x0 + left.x1) / 2, (left.y0 + left.y1) / 2 - 8];
    const half = min(left.x1 - left.x0, left.y1 - left.y0 - 30) / 2 - 2;
    // The view widens in large steps, so that a heavier lens makes a larger ring.
    const field = 7.5 * 4 ** ceil(Math.log2((2.6 * c.E) / 7.5) / 2 - 1e-9);
    const px = half / field;
    const [bx, by] = [s.b * Math.cos(s.turn), s.b * Math.sin(s.turn)];
    S = { mid, px, at: [mid[0] + bx * px, mid[1] - by * px] };
    ctx.fillStyle = 'rgb(6, 7, 11)'; ctx.fillRect(mid[0] - half, mid[1] - half, 2 * half, 2 * half);
    ctx.save(); ctx.beginPath(); ctx.rect(mid[0] - half, mid[1] - half, 2 * half, 2 * half); ctx.clip();
    const E0 = blind ? 0 : c.E;
    if (!blind) {
      // For each spot of the sky, ask where its light came from.
      const n = 110;
      const cell = (2 * field) / n;
      const size = 0.13 * c.E;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const [u, v] = [-field + (i + 0.5) * cell, -field + (j + 0.5) * cell];
        const q = (E0 * E0) / max(1e-9, u * u + v * v);
        const d2 = (u * (1 - q) - bx) ** 2 + (v * (1 - q) - by) ** 2;
        const f = exp(-d2 / (2 * size * size));
        if (f > 0.04) { ctx.fillStyle = `rgba(130, 190, 255, ${min(1, f).toFixed(2)})`; ctx.fillRect(mid[0] + u * px - (cell * px) / 2, mid[1] - v * px - (cell * px) / 2, cell * px + 0.6, cell * px + 0.6); }
      }
    }
    const glow = ctx.createRadialGradient(...mid, 0, ...mid, half * 0.2);
    glow.addColorStop(0, 'rgba(255, 214, 150, 0.95)'); glow.addColorStop(0.3, 'rgba(255, 180, 110, 0.35)'); glow.addColorStop(1, 'rgba(255, 170, 100, 0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(...mid, half * 0.2, 0, 7); ctx.fill();
    if (!blind) ring(ctx, ...mid, c.E * px, alpha(C.text, 0.35), [3, 5], 1.2);
    ctx.restore();
    ring(ctx, ...S.at, 7, C.yellow, [], 2);
    ctx.fillStyle = alpha(C.yellow, 0.25); ctx.beginPath(); ctx.arc(...S.at, 7, 0, 7); ctx.fill();
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1; ctx.strokeRect(mid[0] - half, mid[1] - half, 2 * half, 2 * half);
    const step = [0.5, 1, 2, 5, 10, 20, 50, 100, 200].find((v) => v * px > 24) ?? 200;
    ctx.strokeStyle = C.text; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mid[0] - half, mid[1] + half + 12); ctx.lineTo(mid[0] - half + step * px, mid[1] + half + 12); ctx.stroke();
    words(ctx, `${step} arcsec`, mid[0] - half + step * px + 6, mid[1] + half + 13, { color: C.muted, align: 'left' });

    // From the side: our eye, the lens, the far galaxy, and the two roads of its light. Angles are far too wide.
    const w = right.x1 - right.x0;
    const my = (right.y0 + right.y1) / 2;
    const eye = [right.x0 + 18, my];
    const lens = [right.x0 + w * 0.5, my];
    const tall = min(60, (right.y1 - right.y0) * 0.26);
    const src = [right.x1 - 18, my - (blind ? 0.35 : min(1.4, s.b / c.E)) * tall * 0.9];
    ctx.strokeStyle = alpha(C.text, 0.25); ctx.setLineDash([4, 4]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(...eye); ctx.lineTo(right.x1 - 8, my); ctx.stroke(); ctx.setLineDash([]);
    if (!blind) for (const t of [c.far, -c.near]) { const at = [lens[0], my - min(1.7, t / c.E > 0 ? t / c.E : 0) * tall - (t < 0 ? (t / c.E) * tall : 0)]; ctx.strokeStyle = C.blue; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(...eye); ctx.lineTo(...at); ctx.lineTo(...src); ctx.stroke(); }
    ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(...lens, 8, 0, 7); ctx.fill();
    ctx.fillStyle = C.text; ctx.beginPath(); ctx.arc(...eye, 4, 0, 7); ctx.fill();
    ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.arc(...src, 6, 0, 2 * PI); ctx.fill();
    const low = my + tall + 20;
    words(ctx, 'we', eye[0], low, { color: C.muted });
    words(ctx, 'lens', lens[0], low, { color: C.gold });
    words(ctx, 'galaxy', right.x1 - 2, low, { color: C.yellow, align: 'right' });
    words(ctx, w < 220 ? 'not to scale' : 'from the side, not to scale', right.x0 + w / 2, low + 20, { color: C.dim });
  },
  law: () => [String.raw`\theta_E=\sqrt{\frac{4GM}{c^2}\,\frac{D_{LS}}{D_L\,D_S}}`, String.raw`\beta=\theta-\frac{\theta_E^2}{\theta}`],
  liveRows: (s, c) => kv('Radius of the ring', `${amount(c.E)} arcsec`) + kv('Ring at the lens', `${amount(c.across)} kpc`) + kv('Images at', s.b === 0 ? 'all round' : `${amount(c.far)} and ${amount(c.near)} arcsec`) + kv('To the lens, then', `${amount(c.Dl)} Mpc`) + kv('To the galaxy, then', `${amount(c.Ds)} Mpc`),
  readout: (s, c) => cells([['Ring', `${amount(c.E)} arcsec`], ['Images', s.b === 0 ? 'a full ring' : `${amount(c.far)} and ${amount(c.near)} arcsec`], ['More light', c.gain == null ? 'over 50 times' : `${amount(c.gain)} times`]]),
  coach(s, c) {
    if (s.b < 0.02 * c.E) return { title: 'A ring', body: 'Everything is in line, so light can come round on every side. Its radius weighs all that is inside, lit or dark.' };
    if (s.b > 1.7 * c.E) return { title: 'Hardly a lens', body: 'One image is close to where the galaxy is. The other is faint and hidden in the glare of the lens.' };
    return { title: 'Two pictures of one galaxy', body: 'Light takes two roads round the mass. Both pictures show the same spectrum, which is how we know that they belong together.' };
  },
});
