/**
 * Every galaxy sees the same thing. The learner moves the home galaxy, picks another to measure, and lets the field grow.
 */
import { C_KMS, hubbleTime, off, recession, recessionByGrowth } from '@flux/subjects/physics/cosmos.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, axes, begin, dot, line, plotIn } from './diagram.js';
import { ago, amount, bead, calm, clamp, halves, ring, shaft, words } from './kit.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { hypot, min } = Math;
const SLIDERS = [
  { key: 'H', label: 'Expansion rate, km/s per Mpc', min: 50, max: 100, step: 0.1 },
  { key: 'a', label: 'Size of the grid (now = 1)', min: 0.6, max: 1.5, step: 0.01 },
];
/** A made-up field of galaxies, in Mpc across a square 800 Mpc wide at size 1. */
const FIELD = [[-20, 30], [150, 90], [-160, 120], [210, -130], [-90, -190], [60, -90], [-300, 20], [330, 60], [30, 240], [-230, 280], [270, 260], [-330, -240], [110, -300], [340, -290], [-60, 360], [-370, 180], [180, 370], [-200, -60], [70, 120], [-130, -350], [380, -60], [240, 130], [-270, -130], [150, -210], [-60, 170]];
const SCENARIOS = [
  { id: 'now', name: 'Today, from the middle', H: 67.7, home: 0, pick: 1, a: 1 },
  { id: 'edge', name: 'From a galaxy near the edge', H: 67.7, home: 11, pick: 1, a: 1 },
  { id: 'fast', name: 'A faster expansion', H: 73.5, home: 0, pick: 10, a: 1 },
  { id: 'near', name: 'Two near neighbors', H: 67.7, home: 0, pick: 18, a: 1 },
];
let S = null;
let P = null;
let held = 'pick';
/** The farthest thing the picture and the graph must hold. */
const room = (s) => Math.max(1, (s.d ?? 0) / 360);
const apart = (s) => s.a * hypot(FIELD[s.pick][0] - FIELD[s.home][0], FIELD[s.pick][1] - FIELD[s.home][1]);

export default defineLab({
  id: 'galaxies',
  exam: 'u1',
  title: 'No center',
  app: false,
  hint: 'Drag the yellow ring to live in another galaxy. Drag the blue ring to measure one.',
  gapLimit: 1e-4,
  defaultState: () => ({ H: 67.7, home: 0, pick: 1, a: 1, d: null, anim: false, scenarioId: 'now' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { Object.assign(s, SCENARIOS.find((x) => x.id === id), { d: null, anim: false, scenarioId: id }); delete s.id; delete s.name; },
  controls: () => `${sliders(SLIDERS, { H: 67.7, a: 1 })}<button type="button" class="btn" id="run-grid">Let it grow</button><p class="tiny">The galaxies are made up. The law is real. The field grows by half in about 6 billion years.</p>`,
  bind(api) {
    bindSliders(SLIDERS, { ...api, slice: () => Object.assign(api.slice(), { anim: false }) });
    document.getElementById('cosmo-a')?.addEventListener('input', () => { api.slice().d = null; });
    document.getElementById('run-grid')?.addEventListener('click', () => { const s = api.slice(); if (calm()) s.a = s.a >= 1.49 ? 1 : 1.5; else { s.a = 1; s.anim = true; } api.bump(); });
  },
  syncControls: (s) => syncSliders(SLIDERS, s),
  tick(dt, s) { s.a = min(1.5, s.a + 0.14 * dt); if (s.a >= 1.5) s.anim = false; return true; },
  compute(s) {
    const d = s.d ?? apart(s);
    const v = recession(s.H, d);
    return { d, v, share: v / C_KMS, slope: v / d, back: hubbleTime(s.H), gap: off(v, recessionByGrowth(s.H, d)) };
  },
  hand: {
    near(s, x, y) {
      if (!S) return false;
      const far = (i) => hypot(x - S.at(i)[0], y - S.at(i)[1]);
      if (far(s.home) < 26) { held = 'home'; return true; }
      if (far(s.pick) < 26) { held = 'pick'; return true; }
      if (P && hypot(x - P.X(P.end[0]), y - P.Y(P.end[1])) < 26) { held = 'rate'; return true; }
      return false;
    },
    move(s, x, y) {
      s.anim = false;
      if (held === 'rate') { s.H = clamp(P.Y.invert(y) / P.X.invert(x), 50, 100); return; }
      let best = -1;
      let gap = 1e9;
      FIELD.forEach((_, i) => { const [u, w] = S.at(i); const g = hypot(x - u, y - w); if (S.inside(u, w) && g < gap && i !== (held === 'home' ? s.pick : s.home)) { gap = g; best = i; } });
      if (best >= 0 && gap < 60) { if (held === 'home') s.a = 1; s[held] = best; s.d = null; }
    },
  },
  predictions: [
    { id: 'galaxies-home', scenario: 'now', ask: 'Move to a galaxy near the edge and measure again. What happens to the steepness of the line?', apply(s) { s.home = 11; }, watch: [{ id: 'k', label: 'speed for each Mpc', get: (c) => c.slope }], expect: { k: 'same' }, why: 'Every pair of galaxies separates at a speed that goes with the gap between them. So every galaxy finds the same law, and each one seems to be at the center.' },
    { id: 'galaxies-half', scenario: 'now', ask: 'Let the whole field shrink back to 0.7 of its size but keep the same rate for each Mpc. What happens to the speed of the blue galaxy?', apply(s) { s.a = 0.7; }, watch: [{ id: 'v', label: 'its speed', get: (c) => c.v }], expect: { v: 'smaller' }, why: 'It is nearer, and the speed goes with the distance. In the real past the rate was higher too, which Unit 3 works out.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.54);
    const w = left.x1 - left.x0;
    const h = left.y1 - left.y0;
    const k = min(w, h) / 800 / room(s);
    const o = [(left.x0 + left.x1) / 2, (left.y0 + left.y1) / 2];
    const home = [o[0] + FIELD[s.home][0] * k, o[1] - FIELD[s.home][1] * k];
    const at = (i) => {
      const [dx, dy] = [FIELD[i][0] - FIELD[s.home][0], FIELD[i][1] - FIELD[s.home][1]];
      const far = i === s.pick && s.d != null ? s.d / hypot(dx, dy) : s.a;
      return [home[0] + far * k * dx, home[1] - far * k * dy];
    };
    const inside = (x, y) => x > left.x0 + 4 && x < left.x1 - 4 && y > left.y0 + 4 && y < left.y1 - 4;
    S = { at, inside };
    ctx.save();
    ctx.beginPath(); ctx.rect(left.x0, left.y0, w, h); ctx.clip();
    FIELD.forEach((g, i) => {
      const [x, y] = at(i);
      if (!inside(x, y)) return;
      if (!blind && i !== s.home) {
        const L = 0.085 * (s.H / 67.7);
        shaft(ctx, x, y, x + (x - home[0]) * L * 2, y + (y - home[1]) * L * 2, alpha(i === s.pick ? C.blue : C.red, i === s.pick ? 1 : 0.75), i === s.pick ? 2.5 : 1.5);
      }
      ctx.save(); ctx.translate(x, y); ctx.rotate(i * 1.3); ctx.scale(1, 0.45);
      ctx.fillStyle = alpha(C.text, 0.35); ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill();
      ctx.fillStyle = C.text; ctx.beginPath(); ctx.arc(0, 0, 3, 0, 7); ctx.fill(); ctx.restore();
    });
    ring(ctx, ...home, 13, C.yellow, [], 2.5);
    const there = at(s.pick);
    ring(ctx, ...there, 12, C.blue, [], 2.5);
    if (!blind) {
      ctx.strokeStyle = alpha(C.blue, 0.55); ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(...home); ctx.lineTo(...there); ctx.stroke(); ctx.setLineDash([]);
    }
    words(ctx, 'home', home[0], home[1] + 24, { color: C.yellow, edge: C.bg });
    ctx.restore();

    P = plotIn(B, right, { lo: 0, hi: 900 * room(s) }, { lo: 0, hi: 70000 * room(s) }, { left: 50, right: 12, top: 30, bottom: 44 });
    axes(P, { xLabel: 'distance, Mpc', yLabel: 'speed away, km/s', yFmt: (v) => (v ? `${v / 1000}k` : '0') });
    P.end = [650 * room(s), 650 * room(s) * s.H];
    if (blind) { P.end = [-1e6, -1e6]; return; }
    line(P, [[0, 0], [900 * room(s), 900 * room(s) * s.H]], { color: C.red, width: 2 });
    FIELD.forEach((g, i) => { if (i === s.home) return; const d = s.a * hypot(g[0] - FIELD[s.home][0], g[1] - FIELD[s.home][1]); if (d < 900 * room(s)) dot(P, d, s.H * d, { color: alpha(C.text, 0.6), r: 2.5 }); });
    dot(P, c.d, c.v, { color: C.blue, r: 6 });
    bead(P, ...P.end);
  },
  law: () => [String.raw`v=H_0\,d`, String.raw`t_H=\frac{1}{H_0}`],
  liveRows: (s, c) => kv('Distance', `${amount(c.d)} Mpc`) + kv('Speed away', `${amount(c.v)} km/s`) + kv('As a share of light’s', amount(c.share)) + kv('1/H₀', ago(c.back)),
  readout: (s, c) => cells([['Distance', `${amount(c.d)} Mpc`], ['Speed away', `${amount(c.v)} km/s`], ['Rate', `${amount(s.H)} km/s per Mpc`], ['1/H₀', ago(c.back)]]),
  coach(s) {
    if (s.a !== 1) return { title: 'The gaps grow, the galaxies do not', body: 'Every gap is multiplied by the same number. A gap that was twice as long gains twice as much, so it opens twice as fast.' };
    if (s.home !== 0) return { title: 'You moved, and nothing changed', body: 'From here too, everyone is leaving, and the far ones leave faster. The line on the graph is the same. So nobody can point to a center.' };
    return { title: 'Farther means faster', body: 'Each dot on the graph is a galaxy in the picture. Drag the yellow ring to another galaxy and watch whether the line changes.' };
  },
});
