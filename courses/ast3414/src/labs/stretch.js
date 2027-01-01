/**
 * Light on growing space. Distance across, time up. The learner drags a wave along its way from a galaxy to us.
 */
import { C_KMS, LY_PER_PC, STANDARD, E2, ageAt, ageCheck, comoving, comovingCheck, hubbleTime, off, rate } from '@flux/subjects/physics/cosmos.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, axes, begin, dot, line, plotIn } from './diagram.js';
import { ago, amount, bead, calm, clamp, words } from './kit.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { log10, sqrt, hypot, sin, min, max, PI } = Math;
const GLY = LY_PER_PC / 1000;
const SLIDERS = [
  { key: 'logS', label: 'Stretch on arrival, 1 + z', min: 0.02, max: 1.2, step: 0.001, log: true },
  { key: 'u', label: 'Size of space at the wave (now = 1)', min: 0.05, max: 1, step: 0.001 },
];
const SCENARIOS = [
  { id: 'one', name: 'A galaxy at z = 1', z: 1 },
  { id: 'quasar', name: '3C 273, z = 0.158', z: 0.158 },
  { id: 'three', name: 'A galaxy at z = 3', z: 3 },
  { id: 'far', name: 'Among the farthest known, z = 14.44', z: 14.44 },
];
/** The history of the standard universe: size, time in Gyr, and how far light comes from in comoving Gly, on even steps of √size. */
const ROAD = (() => {
  const N = 500;
  const f = (s) => { const E = sqrt(E2(s * s, STANDARD)); return [2 / (s * E), 2 / (s ** 3 * E)]; };
  const out = [{ a: 1, t: ageAt(1, STANDARD), x: 0 }];
  const tH = hubbleTime(STANDARD.H);
  const top = (C_KMS / STANDARD.H) * GLY;
  const h = (1 - 0.16) / N;
  for (let i = 0; i < N; i++) {
    const s = 1 - i * h;
    const [p, q, r] = [f(s), f(s - h / 2), f(s - h)];
    const last = out[i];
    out.push({ a: (s - h) ** 2, t: last.t - (tH * h * (p[0] + 4 * q[0] + r[0])) / 6, x: last.x + (top * h * (p[1] + 4 * q[1] + r[1])) / 6 });
  }
  return out;
})();
const at = (a) => { const u = clamp(((1 - sqrt(a)) / 0.84) * 500, 0, 499.999); const i = Math.floor(u); const w = u - i; const [p, q] = [ROAD[i], ROAD[i + 1]]; return { a, t: p.t * (1 - w) + q.t * w, x: p.x * (1 - w) + q.x * w }; };
let P = null;

export default defineLab({
  id: 'stretch',
  exam: 'u2',
  title: 'Light on growing space',
  app: false,
  hint: 'Drag the yellow bead along the path of the light.',
  gapLimit: 1e-3,
  defaultState: () => ({ logS: log10(2), u: 1, anim: false, scenarioId: 'one' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { Object.assign(s, { logS: log10(1 + SCENARIOS.find((x) => x.id === id).z), u: 1, anim: false, scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { logS: log10(2), u: 1 })}<button type="button" class="btn" id="run-light">Send the light</button><p class="tiny">The white lines are galaxies. Each one sits still on the grid while the grid grows.</p>`,
  bind(api) {
    bindSliders(SLIDERS, { ...api, slice: () => Object.assign(api.slice(), { anim: false }) });
    document.getElementById('run-light')?.addEventListener('click', () => { const s = api.slice(); s.u = 10 ** -s.logS; if (calm()) s.u = 1; else s.anim = true; api.bump(); });
  },
  syncControls: (s) => syncSliders(SLIDERS, s),
  tick(dt, s) { s.u = min(1, max(s.u, 10 ** -s.logS) + 0.16 * dt); if (s.u >= 1) s.anim = false; return true; },
  compute(s) {
    const stretch = 10 ** s.logS;
    const z = stretch - 1;
    const sent = 1 / stretch;
    const D = comoving(z, STANDARD) * GLY;
    const here = at(clamp(s.u, sent, 1));
    const age = ageAt(sent, STANDARD);
    const total = ageAt(1, STANDARD);
    return { z, stretch, sent, now: D, then: D * sent, age, travel: total - age, here, soFar: here.a / sent, left: here.x * here.a, H: rate(sent, STANDARD), speedNow: (STANDARD.H * (D / GLY)) / C_KMS, speedThen: (rate(sent, STANDARD) * ((D * sent) / GLY)) / C_KMS, gap: max(off(D, comovingCheck(z, STANDARD) * GLY), off(age, ageCheck(sent, STANDARD)), off(D, at(sent).x)) };
  },
  hand: {
    near: (s, x, y) => !!P && !!P.bead && hypot(x - P.bead[0], y - P.bead[1]) < 30,
    move(s, x, y) {
      s.anim = false;
      let best = 1; let gap = 1e9;
      for (const p of ROAD) { if (p.a < 10 ** -s.logS) break; const g = hypot(P.X(p.x * p.a) - x, P.Y(p.t) - y); if (g < gap) { gap = g; best = p.a; } }
      s.u = best;
    },
  },
  predictions: [
    { id: 'stretch-four', scenario: 'one', ask: 'Light from z = 1 arrives with its waves twice as long. What about light from z = 3, compared with that?', apply(s) { s.logS = log10(4); }, watch: [{ id: 'k', label: 'length of the wave on arrival', get: (c) => c.stretch }], mode: 'factor', factors: [3, 2, 1.5, 1], expect: { k: 2 }, why: 'The stretch is 1 + z, not z. It goes from 2 to 4, so the waves arrive twice as long again.' },
    { id: 'stretch-near', scenario: 'one', ask: 'Go from a galaxy at z = 1 to one at z = 14.44. How far from us was the galaxy when its light set out?', apply(s) { s.logS = log10(15.44); }, watch: [{ id: 'd', label: 'distance when the light left', get: (c) => c.then }], expect: { d: 'smaller' }, why: 'It was closer. Space was fifteen times smaller then, and everything we can see was packed near. Its light needed 13.5 billion years because the space in front of it kept growing.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const hi = blind ? 36 : c.z < 0.5 ? max(0.3, 1.9 * c.now) : 1.12 * c.now;
    const lo = blind || c.z > 0.5 ? 0 : max(0, 13.8 - 1.6 * c.travel);
    P = plotIn(B, free, { lo: 0, hi }, { lo, hi: 14.6 }, { left: 44, right: 16, top: 28, bottom: 42 });
    const { X, Y, box } = P;
    axes(P, { xLabel: 'distance from us at that time, billion light-years', yLabel: 'billions of years since the start' });
    line(P, [[0, lo], [0, 13.8]], { color: C.blue, width: 4 });
    words(ctx, 'us', X(0) + 8, Y(lo) - 12, { color: C.blue, align: 'left' });
    line(P, [[0, 13.8], [hi, 13.8]], { color: alpha(C.text, 0.3), width: 1, dash: [3, 4] });
    words(ctx, 'now', box.x1, Y(13.8) - 9, { color: C.muted, align: 'right' });
    if (blind) { P.bead = null; return; }
    const world = (x) => ROAD.map((p) => [x * p.a, p.t]);
    for (let i = 1; i < 6; i++) line(P, world((c.now * i) / 5), { color: i === 5 ? C.red : alpha(C.text, 0.22), width: i === 5 ? 2.5 : 1.2 });
    words(ctx, 'the galaxy', c.z < 0.5 ? X(c.now) + 8 : X(c.now) - 30, Y(13.8) + 13, { color: C.red, align: c.z < 0.5 ? 'left' : 'right', edge: C.bg });
    const light = ROAD.filter((p) => p.a >= c.sent);
    line(P, light.map((p) => [p.x * p.a, p.t]), { color: alpha(C.gold, 0.45), width: 2, dash: [4, 4] });
    line(P, light.filter((p) => p.a <= c.here.a + 1e-9).map((p) => [p.x * p.a, p.t]), { color: C.gold, width: 2.5 });
    dot(P, c.then, c.age, { color: C.red, r: 5 });
    const bx = X(c.left);
    const by = Y(c.here.t);
    P.bead = [bx, by];
    bead(P, c.left, c.here.t);
    // The same piece of wave: three crests, as long as space has made them.
    const wave = (x0, y0, size, color) => {
      const L = 30 * size;
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= 90; i++) { const q = i / 90; const px = x0 + q * L; const py = y0 - 7 * sin(q * 6 * PI); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.stroke();
    };
    const wide = box.x1 - box.x0 > 420;
    const most = (wide ? 200 : 96) / 30;
    const fit = min(1, most / c.stretch);
    const wx = box.x1 - 30 * most - 8;
    const wy = Y(lo) - 62;
    ctx.fillStyle = alpha(C.bg, 0.85); ctx.fillRect(wx - 10, wy - 26, 30 * most + 18, 76);
    words(ctx, `three waves, ×${amount(c.soFar)}`, wx, wy - 15, { color: C.muted, align: 'left' });
    wave(wx, wy + 4, fit, alpha(C.text, 0.6));
    words(ctx, 'sent', wx + 30 * fit + 6, wy + 4, { color: C.dim, align: 'left' });
    wave(wx, wy + 32, fit * c.soFar, C.gold);
  },
  law: () => [String.raw`1+z=\frac{1}{a_{\text{sent}}}`, String.raw`d_{\text{then}}=\frac{d_{\text{now}}}{1+z}`],
  liveRows: (s, c) => kv('Redshift on arrival', amount(c.z)) + kv('Size of space when sent', amount(c.sent)) + kv('Wave so far', `× ${amount(c.soFar)}`) + kv('Distance then', `${amount(c.then)} billion ly`) + kv('Distance now', `${amount(c.now)} billion ly`) + kv('On the way for', ago(c.travel)),
  readout: (s, c) => cells([['Distance then', `${amount(c.then)} billion ly`], ['Distance now', `${amount(c.now)} billion ly`], ['On the way', ago(c.travel)], ['Waves', `× ${amount(c.stretch)}`]]),
  coach(s, c) {
    if (c.z > 1.6) return { title: 'First away, then home', body: 'The path bulges. At first space grew faster than the light could cross it, so the light was carried away from us while it flew toward us. Later the expansion slowed, and the light gained ground.' };
    if (c.here.a < 0.999) return { title: 'Stretched as it goes', body: 'The wave is stretched a little at every step, by as much as space grows. Nothing hits it and nothing tires it.' };
    return { title: 'Three distances for one galaxy', body: 'How far it was, how far it is, and how far the light flew are three different numbers. In growing space you have to say which you mean.' };
  },
});
