/**
 * A ruler seen from far off. The learner moves a galaxy away and finds that past some distance it looks larger again.
 */
import { LY_PER_PC, STANDARD, ARCSEC, angularDistance, bisect, comoving, comovingCheck, off } from '@flux/subjects/physics/cosmos.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, axes, begin, line, plotIn } from './diagram.js';
import { amount, bead, clamp, halves, ring, words } from './kit.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { hypot, min, max, log10, sqrt, cos, sin } = Math;
const SLIDERS = [
  { key: 'logZ', label: 'Redshift', min: -1.3, max: 1.08, step: 0.01, log: true },
  { key: 'size', label: 'True size, thousand light-years', min: 10, max: 500000, step: 10 },
];
const SCENARIOS = [
  { id: 'near', name: 'A big galaxy, z = 0.1', z: 0.1, size: 100, grows: false },
  { id: 'least', name: 'A big galaxy, where it looks smallest', z: 1.59, size: 100, grows: false },
  { id: 'far', name: 'A big galaxy, z = 6', z: 6, size: 100, grows: false },
  { id: 'cluster', name: 'A cluster of galaxies, z = 1', z: 1, size: 6000, grows: false },
  { id: 'sound', name: 'The ruler in the galaxy map, z = 0.5', z: 0.5, size: 490000, grows: true },
];
const slope = (z) => angularDistance(z * 1.002, STANDARD) - angularDistance(z * 0.998, STANDARD);
let farthest = null;
const turn = () => (farthest ??= bisect(slope, 1, 3, 30));
/** An angle in the unit a person would pick. */
export const wide = (arcsec) => (arcsec >= 3600 ? `${amount(arcsec / 3600)}°` : arcsec >= 120 ? `${amount(arcsec / 60)} arcminutes` : `${amount(arcsec)} arcseconds`);
const ZS = Array.from({ length: 45 }, (_, i) => 10 ** (-1.3 + (i * 2.38) / 44));
/** Distance now for each redshift of the curve. The same for every size. */
let roads = null;
const road = () => (roads ??= ZS.map((z) => comoving(z, STANDARD, 200)));
const SPOTS = Array.from({ length: 90 }, (_, i) => { const a = i * 0.21; const r = ((i % 45) + 2) / 47; return [r * cos(a * 1.1 + (i > 44 ? Math.PI : 0)), r * sin(a * 1.1 + (i > 44 ? Math.PI : 0)) * 0.55]; });
let P = null;

export default defineLab({
  id: 'ruler',
  exam: 'u4',
  title: 'Rulers in the sky',
  app: false,
  hint: 'Drag the bead along the curve, nearer or farther.',
  gapLimit: 1e-3,
  defaultState: () => ({ logZ: -1, size: 100, grows: false, scenarioId: 'near' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { const { z, size, grows } = SCENARIOS.find((x) => x.id === id); Object.assign(s, { logZ: log10(z), size, grows, scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { logZ: -1, size: 100 })}<p class="tiny">A galaxy is held together by its own gravity and keeps its size. The ruler in the galaxy map is a spacing. It grows with space, and its size is given as it is now.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute(s) {
    const z = 10 ** s.logZ;
    const now = comoving(z, STANDARD);
    const then = now / (1 + z);
    const mpc = s.size / 1000 / LY_PER_PC;
    const held = (mpc / then) * ARCSEC;
    const grown = (mpc / now) * ARCSEC;
    return { z, now, then, angle: s.grows ? grown : held, other: s.grows ? held : grown, nowGly: (now * LY_PER_PC) / 1000, thenGly: (then * LY_PER_PC) / 1000, turn: turn(), gap: off(now, comovingCheck(z, STANDARD)) };
  },
  hand: {
    near: (s, x, y) => !!P && P.at && hypot(x - P.at[0], y - P.at[1]) < 32,
    move(s, x) { s.logZ = clamp(log10(P.X.invert(x)), -1.3, 1.08); },
  },
  predictions: [
    { id: 'ruler-back', scenario: 'least', ask: 'A big galaxy is at z = 1.6. Move the same galaxy out to z = 6. How large does it look?', apply(s) { s.logZ = log10(6); }, watch: [{ id: 'a', label: 'its angle on the sky', get: (c) => c.angle }], expect: { a: 'bigger' }, why: 'The light from z = 6 left when that galaxy was nearer to us than the one at 1.6 was. The angle was fixed when the light set out.' },
    { id: 'ruler-near', scenario: 'near', ask: 'Now a near galaxy. Move it from z = 0.1 to z = 0.2. How large does it look?', apply(s) { s.logZ = log10(0.2); }, watch: [{ id: 'a', label: 'its angle on the sky', get: (c) => c.angle }], expect: { a: 'smaller' }, why: 'Close to us space has hardly grown while the light flew. So the old rule holds: farther looks smaller.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.42);
    const mid = [(left.x0 + left.x1) / 2, (left.y0 + left.y1) / 2 - 8];
    const R = min(left.x1 - left.x0, left.y1 - left.y0 - 30) / 2 - 8;
    ctx.save();
    ctx.beginPath(); ctx.arc(...mid, R, 0, 7); ctx.fillStyle = 'rgb(6, 7, 11)'; ctx.fill(); ctx.clip();
    // The eyepiece shows six times the angle a thing of this size has where a galaxy looks smallest.
    const field = 6.5 * ((s.size / 1000 / LY_PER_PC) / angularDistance(turn(), STANDARD)) * ARCSEC;
    const px = (2 * R) / field;
    const r = (c.angle * px) / 2;
    if (blind) words(ctx, '?', ...mid, { color: C.muted, bold: true });
    else if (s.grows) {
      ring(ctx, ...mid, r, C.yellow, [], 2);
      SPOTS.forEach(([x, y], i) => { const k = i % 3 ? r : r * 0.2; const a = i * 2.4; const q = i % 3 ? 1 + 0.12 * y : sqrt(hypot(x, y)); ctx.fillStyle = alpha(C.text, 0.8); ctx.beginPath(); ctx.arc(mid[0] + k * q * cos(a), mid[1] + k * q * sin(a), 1.3, 0, 7); ctx.fill(); });
    } else {
      const glow = ctx.createRadialGradient(...mid, 0, ...mid, max(1, r));
      glow.addColorStop(0, 'rgba(255, 226, 170, 0.95)'); glow.addColorStop(0.25, 'rgba(190, 200, 255, 0.45)'); glow.addColorStop(1, 'rgba(120, 150, 255, 0.05)');
      ctx.save(); ctx.translate(mid[0], mid[1]); ctx.scale(1, 0.6); ctx.translate(-mid[0], -mid[1]); ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(...mid, max(1, r), 0, 7); ctx.fill(); ctx.restore();
      SPOTS.forEach(([x, y]) => { ctx.fillStyle = 'rgba(210, 222, 255, 0.75)'; ctx.beginPath(); ctx.arc(mid[0] + r * x, mid[1] + r * y, clamp(r / 45, 0.5, 2), 0, 7); ctx.fill(); });
      ring(ctx, ...mid, r, alpha(C.yellow, 0.8), [2, 4], 1.2);
    }
    ctx.restore();
    ring(ctx, ...mid, R, C.muted, [], 1.5);
    words(ctx, blind ? 'through the telescope' : wide(c.angle), mid[0], mid[1] + R + 15, { color: blind ? C.muted : C.yellow, bold: !blind });

    // Angles are drawn in units of the angle one size unit has, so the curve fits every size.
    const unit = (s.size / 1000 / LY_PER_PC) * ARCSEC;
    const big = unit >= 3600 * 800 ? 3600 : unit >= 60 * 2000 ? 60 : 1;
    const Y = (d) => unit / d / big;
    const lo = Y(14000) * 0.7;
    P = plotIn(B, right, { lo: 0.05, hi: 12, log: true }, { lo, hi: Y(200), log: true }, { left: 46, right: 14, top: 30, bottom: 42 });
    P.at = null;
    axes(P, { xLabel: 'redshift', yLabel: `angle, ${big === 3600 ? 'degrees' : big === 60 ? 'arcminutes' : 'arcseconds'}`, xFmt: (v) => String(Number(v.toPrecision(1))), yFmt: (v) => String(Number(v.toPrecision(2))) });
    if (blind) return;
    const held = ZS.map((z, i) => [z, Y(road()[i] / (1 + z))]);
    const grown = ZS.map((z, i) => [z, Y(road()[i])]);
    line(P, s.grows ? held : grown, { color: alpha(C.text, 0.5), width: 1.3, dash: [5, 4] });
    line(P, s.grows ? grown : held, { color: C.yellow, width: 2.6 });
    words(ctx, s.grows ? 'dashed: fixed size' : 'dashed: still space', P.box.x1, P.box.y0 + 8, { color: C.dim, align: 'right', edge: C.bg });
    bead(P, c.z, c.angle / big);
    P.at = [P.X(c.z), P.Y(c.angle / big)];
  },
  law: (s) => [String.raw`\theta=\frac{\text{size}}{d_{\text{then}}}`, String.raw`d_{\text{then}}=\frac{d_{\text{now}}}{1+z}`],
  liveRows: (s, c) => kv('Angle on the sky', wide(c.angle)) + kv('Distance then', `${amount(c.thenGly)} billion ly`) + kv('Distance now', `${amount(c.nowGly)} billion ly`) + kv('Farthest “then”', `z = ${c.turn.toFixed(2)}`),
  readout: (s, c) => cells([['Angle', wide(c.angle)], ['Distance then', `${amount(c.thenGly)} billion ly`], ['Distance now', `${amount(c.nowGly)} billion ly`], ['Redshift', amount(c.z)]]),
  coach(s, c) {
    if (s.grows) return { title: 'A ruler made of space', body: 'This spacing grows with the universe. So its size on the grid is fixed, and its angle gives the distance now. Galaxy surveys measure it at many redshifts.' };
    if (c.z > c.turn * 1.1) return { title: 'Farther and larger', body: 'When this light left, space was so small that the galaxy was close to us. Its light needed most of the age of the universe to arrive.' };
    if (c.z > c.turn * 0.9) return { title: 'As small as it gets', body: 'Of all galaxies of this size, the ones at this redshift look smallest. Nothing this large can hide by being far away.' };
    return { title: 'Farther and smaller', body: 'For near galaxies the eye is right. Twice as far looks about half as large.' };
  },
});
