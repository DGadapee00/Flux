/** A star on the move. The learner drags a star's distance and its velocity, and sees the track it leaves on the sky. */
import { motion, track } from '@flux/subjects/physics/galaxy-inside.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, begin } from './diagram.js';
import { amount, bead, clamp, disc, halves, handles, inside, middle, path, ring, shaft, slim, words } from './sky.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { log10, max, min, abs, round } = Math;
const SLIDERS = [
  { key: 'logd', label: 'Distance (parsecs)', min: 0.1, max: 2, step: 0.005, log: true },
  { key: 'vt', label: 'Speed across (km/s)', min: 0, max: 200, step: 1 },
  { key: 'vr', label: 'Speed away (km/s)', min: -200, max: 200, step: 1 },
];
const SCENARIOS = [
  { id: 'barnard', name: 'Barnard’s Star', d: 1.828, vt: 90, vr: -110.5 },
  { id: 'near', name: 'A star 10 parsecs away', d: 10, vt: 30, vr: 15 },
  { id: 'head', name: 'Coming straight at us', d: 5, vt: 0, vr: -60 },
  { id: 'halo', name: 'A fast halo star', d: 50, vt: 200, vr: 120 },
];
const put = ({ d, vt, vr }) => ({ logd: log10(d), vt, vr });
const at = (s) => ({ d: 10 ** s.logd, vt: s.vt, vr: s.vr });
const arc = (x) => `${amount(x)}″`;
const nm = (x) => `${amount(abs(x))} nm ${x < 0 ? 'bluer' : x > 0 ? 'redder' : ''}`;
const H = handles();

export default defineLab({
  id: 'motion',
  exam: 'u1',
  title: 'A star on the move',
  hint: 'Drag the star nearer or farther. Drag the tip of its arrow to change its motion.',
  gapLimit: 3e-3,
  defaultState: () => ({ ...put(SCENARIOS[0]), scenarioId: 'barnard' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { Object.assign(s, put(SCENARIOS.find((x) => x.id === id)), { scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, put(SCENARIOS[0]))}<p class="tiny">The track on the sky covers three years. The small loops are Earth’s own trip round the Sun.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute: (s) => motion(at(s)),
  hand: H.hand,
  predictions: [
    { id: 'motion-far', scenario: 'near', ask: 'Move the star twice as far away and keep its speed. By what factor does its drift across the sky change?', apply(s) { s.logd += log10(2); }, watch: [{ id: 'm', label: 'drift each year', get: (c) => c.mu }], mode: 'factor', factors: [2, 1, 0.5, 0.25], expect: { m: 0.5 }, why: 'The same step sideways makes half the angle from twice as far. That is why near stars drift fastest.' },
    { id: 'motion-away', scenario: 'near', ask: 'The star starts to move away three times as fast. What happens to its drift across the sky?', apply(s) { s.vr *= 3; }, watch: [{ id: 'm', label: 'drift each year', get: (c) => c.mu }], expect: { m: 'same' }, why: 'Motion along the line of sight does not move the star on the sky. It shows in the spectrum.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.56, 0.5);
    const sun = [left.x0 + 26, left.y1 - 56];
    const long = left.x1 - sun[0] - 34;
    const x = sun[0] + 66 + (long - 66) * clamp((s.logd - 0.1) / 1.9, 0, 1);
    const star = [x, sun[1]];
    const k = min((sun[1] - left.y0 - 30) / 200, 0.9);
    const kx = min(k, 0.32 * long / 200);
    inside(ctx, left, () => {
      path(ctx, [sun, star], alpha(C.muted, 0.6), 1, [4, 4]);
      disc(ctx, ...sun, 9, [255, 226, 130]);
      words(ctx, 'Sun', sun[0], sun[1] + 22, { color: C.muted, within: left });
      disc(ctx, ...star, 9, [255, 160, 110]);
      words(ctx, blind ? 'star' : `${amount(c.d)} pc`, star[0], star[1] + 24, { bold: !blind, color: blind ? C.muted : C.yellow, within: left });
      if (blind) return;
      const tip = [star[0] + s.vr * kx, star[1] - s.vt * k];
      shaft(ctx, star[0], star[1], tip[0], star[1], alpha(s.vr < 0 ? C.blue : C.red, 0.9), 2);
      path(ctx, [[tip[0], star[1]], tip], alpha(C.green, 0.9), 2, [3, 4]);
      shaft(ctx, ...star, ...tip, C.text, 3);
      bead(ctx, ...tip, 7);
      if (s.vt * k > 44) words(ctx, `${round(s.vt)} across`, tip[0] + (s.vr < 0 ? -10 : 10), (tip[1] + star[1]) / 2, { color: C.green, align: s.vr < 0 ? 'right' : 'left', edge: '#121316', within: left });
      words(ctx, `${amount(c.v)} km/s in all`, tip[0], max(left.y0 + 10, tip[1] - 20), { bold: true, edge: '#121316', within: left });
      if (abs(s.vr) > 0) words(ctx, `${round(abs(s.vr))} ${s.vr < 0 ? 'toward us' : 'away'}`, tip[0], star[1] + 44, { color: s.vr < 0 ? C.blue : C.red, edge: '#121316', within: left });
      H.set([
        { id: 'tip', x: tip[0], y: tip[1], r: 32, move(st, px, py) { st.vt = clamp(round((star[1] - py) / k), 0, 200); st.vr = clamp(round((px - star[0]) / kx), -200, 200); } },
        { id: 'star', x: star[0], y: star[1], r: 30, move(st, px) { st.logd = clamp(0.1 + ((px - sun[0] - 66) / (long - 66)) * 1.9, 0.1, 2); } },
      ]);
    });
    if (blind) { H.set([]); return; }
    // The track on the sky, in a window that fits it.
    const pts = Array.from({ length: 145 }, (_, i) => track(at(s), (3 * i) / 144));
    const box = { x0: right.x0 + 8, x1: right.x1 - 8, y0: right.y0 + 26, y1: right.y1 - 26 };
    const xs = pts.map((p) => p[0]);
    const [lo, hi] = [min(...xs), max(...xs)];
    const span = max(hi - lo, 2.6 * c.p) * 1.25;
    const q = min((box.x1 - box.x0) / span, (box.y1 - box.y0) / (1.6 * c.p));
    const m = middle(box);
    const X = (a) => m[0] + (a - (lo + hi) / 2) * q;
    const Y = (b) => m[1] - b * q;
    words(ctx, 'On the sky, 3 years', box.x0, right.y0 + 12, { color: C.muted, align: 'left' });
    ctx.fillStyle = 'rgba(8, 9, 14, 0.8)'; ctx.fillRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
    path(ctx, [[X(track({ ...at(s), d: c.d }, 0)[0]), Y(0)], [X(c.mu * 3), Y(0)]], alpha(C.green, 0.5), 1.5, [5, 5]);
    path(ctx, pts.map(([a, b]) => [X(a), Y(b)]), '#ffb488', 2);
    for (let i = 0; i <= 3; i++) { const [a, b] = track(at(s), i); ring(ctx, X(a), Y(b), 4, C.text, [], 2); }
    const unit = [30, 10, 3, 1, 0.3, 0.1, 0.03, 0.01].find((u) => u * q < 0.45 * (box.x1 - box.x0)) ?? 0.01;
    path(ctx, [[box.x1 - 10 - unit * q, box.y1 - 12], [box.x1 - 10, box.y1 - 12]], C.text, 2);
    words(ctx, arc(unit), box.x1 - 10, box.y1 - 24, { align: 'right' });
    words(ctx, `drift ${arc(c.mu)} a year${slim(right) ? '' : `, parallax ${arc(c.p)}`}`, m[0], right.y1 - 11, { bold: true, within: right });
  },
  law: () => [String.raw`d=\frac{1}{p}`, String.raw`v_t = 4.74\,\mu d`, String.raw`v=\sqrt{v_t^2+v_r^2}`],
  liveRows: (s, c) => kv('Parallax', arc(c.p)) + kv('Drift across the sky', `${arc(c.mu)} a year`) + kv('Speed across', `${amount(c.vt)} km/s`) + kv('Speed along our line', `${amount(abs(c.vr))} km/s ${c.vr < 0 ? 'toward us' : 'away'}`) + kv('Speed in all', `${amount(c.v)} km/s`) + kv('Hydrogen line', nm(c.shift)),
  readout: (s, c) => cells([['Distance', `${amount(c.d)} pc`], ['Parallax', arc(c.p)], ['Drift', `${arc(c.mu)}/yr`], ['Speed', `${amount(c.v)} km/s`]]),
  coach(s, c) {
    if (s.vt === 0) return { title: 'No drift at all', body: 'This star is coming straight at us. It stays in one place on the sky, and only its spectrum gives it away.' };
    if (c.mu > 5) return { title: 'The fastest star in the sky', body: `Barnard’s Star drifts 10.4″ a year. It crosses the width of the Moon in ${amount(1800 / c.mu)} years. It is quick, and it is close.` };
    return { title: 'Two halves of one speed', body: 'The sky shows the part across. The spectrum shows the part along our line. You need the distance to turn the drift into km/s, and then the two join as the sides of a right triangle.' };
  },
});
