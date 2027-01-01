/**
 * Weigh a star. The learner drags a star round its orbit, and its line moves to red and to blue.
 */
import { orbit } from '@flux/subjects/physics/spectra.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, begin, dot, line, plotIn } from './diagram.js';
import { amount, clamp, disc, halves, ring, shaft, words } from './star.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { log10, max, min, PI, sin, cos } = Math;
const SLIDERS = [
  { key: 'logM1', label: 'Star’s mass (Suns)', min: -0.5, max: 1.7, step: 0.01, log: true },
  { key: 'logM2', label: 'Companion’s mass (Suns)', min: -3.1, max: 1.5, step: 0.01, log: true },
  { key: 'logP', label: 'Period (days)', min: 0, max: 4, step: 0.01, log: true },
  { key: 'tilt', label: 'Tilt (90° is edge-on)', min: 5, max: 90, step: 1 },
];
/** Cygnus X-1 from its Wikipedia page: period, tilt and both masses. */
const SCENARIOS = [
  { id: 'twins', name: 'Two Suns, 10 days', m1: 1, m2: 1, P: 10, tilt: 90 },
  { id: 'cygnus', name: 'Cygnus X-1, a star and something dark', m1: 39.1, m2: 19.5, P: 5.6, tilt: 28.8 },
  { id: 'jupiter', name: 'The Sun and Jupiter', m1: 1, m2: 0.000955, P: 4333, tilt: 90 },
  { id: 'unequal', name: 'A big star and a small one', m1: 4, m2: 1, P: 10, tilt: 90 },
];
const put = ({ m1, m2, P, tilt }) => ({ logM1: log10(m1), logM2: log10(m2), logP: log10(P), tilt, phase: 0.12 });
const speed = (v) => (Math.abs(v) < 1 ? `${amount(Math.abs(v) * 1000)} m/s` : `${amount(Math.abs(v))} km/s`);
const nm = (x) => `${Math.abs(x) < 1e-12 ? 0 : Math.abs(x) < 1e-3 ? Math.abs(x).toExponential(1).replace(/e-(\d+)/, (_, n) => ` × 10⁻${[...n].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('')}`) : amount(Math.abs(x))} nm`;
const days = (d) => (d > 730 ? `${amount(d / 365.25)} years` : `${amount(d)} days`);
const mass = (m) => `${amount(m)} ${amount(m) === '1' ? 'Sun' : 'Suns'}`;
const way = (v) => (Math.abs(v) < 1e-9 ? 'neither' : v > 0 ? 'away' : 'toward us');
let S = null;
let grab = null;
let P = null;

export default defineLab({
  id: 'orbit',
  exam: 'u2',
  title: 'Weigh a star',
  app: false,
  hint: 'Drag the star round its orbit. Its line shifts as it comes toward you and goes away.',
  gapLimit: 1e-3,
  defaultState: () => ({ ...put(SCENARIOS[0]), scenarioId: 'twins' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { Object.assign(s, put(SCENARIOS.find((x) => x.id === id)), { scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, put(SCENARIOS[0]))}<p class="tiny">The orbit is drawn from above. A line’s shift depends only on motion toward you or away.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute: (s) => orbit(s),
  hand: {
    near(s, x, y) {
      if (!S) return false;
      const by = ([px, py], far) => Math.hypot(x - px, y - py) < far;
      grab = by(S.star, 34) ? 'star' : by(S.mate, 24) ? 'mate' : P && by([P.X(s.phase), P.Y(P.now)], 26) ? 'chart' : null;
      return !!grab;
    },
    move(s, x, y) {
      if (grab === 'chart') { s.phase = clamp(P.X.invert(x), 0, 1); return; }
      const side = grab === 'mate' ? -1 : 1;
      const turn = Math.atan2(side * (S.mid[1] - y), side * (S.mid[0] - x)) / (2 * PI);
      s.phase = ((turn % 1) + 1) % 1;
    },
  },
  predictions: [
    { id: 'orbit-mate', scenario: 'jupiter', ask: 'Swap Jupiter for a planet of twice the mass, with the same period. By what factor does the Sun’s speed change?', apply(s) { s.logM2 += log10(2); }, watch: [{ id: 'v', label: 'The Sun’s speed', get: (c) => c.seen }], mode: 'factor', factors: [4, 2, 1, 0.5], expect: { v: 2 }, why: 'The two balance about one point, like a seesaw. Twice the weight on the far end puts the Sun twice as far from the balance point, so it moves twice as fast.' },
    { id: 'orbit-period', scenario: 'twins', ask: 'Two Suns circle in 10 days. Move them apart until they take 80 days. By what factor does the speed change?', apply(s) { s.logP += log10(8); }, watch: [{ id: 'v', label: 'Speed', get: (c) => c.seen }], mode: 'factor', factors: [8, 2, 1, 0.5, 0.125], expect: { v: 0.5 }, why: 'By Kepler’s law, 8 times the period goes with 4 times the distance. Four times the path in 8 times the time is half the speed.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.46);
    const mid = [(left.x0 + left.x1) / 2, (left.y0 + left.y1) / 2];
    const reach = min(left.x1 - left.x0, left.y1 - left.y0 - 30) / 2 - 22;
    const k = reach / max(c.a1, c.a2);
    // With the answers hidden the picture is two equal orbits and no speeds.
    const [r1, r2] = blind ? [reach * 0.7, reach] : [c.a1 * k, c.a2 * k];
    const at = blind ? 0.12 : s.phase;
    const [cx, sy] = [cos(2 * PI * at), sin(2 * PI * at)];
    const star = [mid[0] - r1 * cx, mid[1] - r1 * sy];
    const mate = [mid[0] + r2 * cx, mid[1] + r2 * sy];
    S = { mid, star, mate };
    ring(ctx, ...mid, max(1, r1), alpha(C.yellow, 0.5));
    ring(ctx, ...mid, r2, alpha(C.muted, 0.5));
    ctx.fillStyle = C.muted;
    ctx.fillRect(mid[0] - 1.5, mid[1] - 1.5, 3, 3);
    disc(ctx, ...mate, 7, [122, 126, 136]);
    disc(ctx, ...star, 12, [255, 240, 225]);
    ring(ctx, ...star, 16, alpha(C.yellow, 0.7), [], 2);
    words(ctx, '← to Earth', left.x0 + 6, left.y0 + 14, { color: C.muted, align: 'left' });
    if (blind) { P = null; return; }
    const arm = 14 + min(34, reach * 0.3);
    shaft(ctx, star[0], star[1], star[0] + arm * sin(2 * PI * s.phase), star[1] - arm * cos(2 * PI * s.phase), c.now >= 0 ? C.red : C.blue);

    // The hydrogen line, in a window as wide as this star needs.
    const strip = { x0: right.x0 + 52, x1: right.x1 - 14, y0: right.y0 + 30, y1: right.y0 + 30 + min(56, (right.y1 - right.y0) * 0.17) };
    const wide = (656.3 * c.seen) / 299792.458 * 1.3 || 1;
    const X = (d) => (strip.x0 + strip.x1) / 2 + (d / wide) * ((strip.x1 - strip.x0) / 2);
    const glow = ctx.createLinearGradient(strip.x0, 0, strip.x1, 0);
    glow.addColorStop(0, 'rgb(190, 74, 30)');
    glow.addColorStop(1, 'rgb(150, 20, 18)');
    ctx.fillStyle = glow;
    ctx.fillRect(strip.x0, strip.y0, strip.x1 - strip.x0, strip.y1 - strip.y0);
    ctx.fillStyle = '#08090b';
    ctx.fillRect(X(c.shift) - 3, strip.y0, 6, strip.y1 - strip.y0);
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath(); ctx.moveTo(X(0), strip.y0 - 4); ctx.lineTo(X(0), strip.y1 + 4); ctx.stroke();
    ctx.restore();
    words(ctx, 'Hydrogen line, magnified', strip.x0, strip.y0 - 14, { color: C.muted, align: 'left' });
    words(ctx, `shift ${nm(c.shift)}`, strip.x0, strip.y1 + 14, { color: c.now >= 0 ? C.red : C.blue, align: 'left', bold: true });

    const lim = c.seen * 1.25;
    P = plotIn(B, { ...right, y0: strip.y1 + 24 }, { lo: 0, hi: 1 }, { lo: -lim, hi: lim }, { left: 52, right: 14, top: 26, bottom: 24 });
    P.now = c.now;
    const { box } = P;
    ctx.fillStyle = C.axis;
    ctx.fillRect(box.x0, P.Y(0), box.x1 - box.x0, 1);
    ctx.fillRect(box.x0, box.y0, 1, box.y1 - box.y0);
    line(P, Array.from({ length: 101 }, (_, i) => [i / 100, c.seen * sin((2 * PI * i) / 100)]), { color: C.text, width: 2 });
    dot(P, s.phase, c.now, { color: C.yellow, r: 7, ring: alpha(C.yellow, 0.45) });
    words(ctx, 'away', box.x0 - 6, box.y0 + 8, { color: C.red, align: 'right' });
    words(ctx, 'toward', box.x0 - 6, box.y1 - 8, { color: C.blue, align: 'right' });
    words(ctx, `one orbit, ${days(c.days)}`, box.x1, box.y1 + 12, { color: C.muted, align: 'right' });
    words(ctx, `top speed ${speed(c.seen)}`, box.x1, box.y0 - 8, { color: C.text, align: 'right', bold: true });
  },
  law: () => [String.raw`\frac{\Delta\lambda}{\lambda}=\frac{v}{c}`, String.raw`a^3=(m_1+m_2)P^2`, String.raw`m_1v_1=m_2v_2`],
  liveRows: (s, c) => kv('Separation', `${amount(c.a)} AU`) + kv('Star’s speed in orbit', speed(c.speed)) + kv('Seen from Earth, at most', speed(c.seen)) + kv('Companion’s, at most', speed(c.other)) + kv('Right now', `${speed(c.now)} ${way(c.now)}`),
  readout: (s, c) => cells([['Star', mass(c.m1)], ['Companion', mass(c.m2)], ['Top speed seen', speed(c.seen)], ['Largest shift', nm((656.3 * c.seen) / 299792.458)]]),
  coach(s, c) {
    if (c.m2 > 3 && s.scenarioId === 'cygnus') return { title: 'Something heavy and dark', body: 'The star swings at 75 km/s, so a heavy thing must be pulling it. Nothing shines there but X-rays. At 19.5 Suns it is too heavy for a neutron star. It is a black hole.' };
    if (c.m2 < 0.02) return { title: 'A wobble finds a planet', body: 'You never see the planet. You see its star step back and forth at about the speed of a sprinter. That is enough to weigh it.' };
    if (s.tilt < 40) return { title: 'Tilt hides speed', body: 'Seen nearly from above, the star moves across your view and hardly toward you. The shift is small, and the companion looks lighter than it is.' };
    return { title: 'The faster one is lighter', body: 'Both circle one balance point in the same time. The lighter one has the longer way round, so it moves faster.' };
  },
});
