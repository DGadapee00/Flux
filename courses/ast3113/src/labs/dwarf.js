/**
 * A star the size of Earth. The learner adds mass to a white dwarf, and it shrinks.
 */
import { R_EARTH, dwarf, dwarfCurve } from '@flux/subjects/physics/remnants.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, axes, begin, dot, line, plotIn } from './diagram.js';
import { amount, clamp, disc, halves, words } from './star.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const RANGE = [0.2, 1.43];
const SLIDERS = [{ key: 'M', label: 'Mass (Suns)', min: RANGE[0], max: RANGE[1], step: 0.01 }];
/** 40 Eridani B as measured: 0.558 Suns of mass and 0.01308 Suns of radius (Wikipedia, 40 Eridani). */
const SEEN = [0.558, 0.01308 * 695700];
const SCENARIOS = [
  { id: 'eridani', name: '40 Eridani B', M: 0.56 },
  { id: 'light', name: 'A light one', M: 0.3 },
  { id: 'heavy', name: 'As heavy as the Sun', M: 1 },
  { id: 'edge', name: 'Near the limit', M: 1.4 },
];
const tons = (kg) => `${amount(kg / 1000)} tonnes`;
let P = null;
let curve = null;

export default defineLab({
  id: 'dwarf',
  exam: 'u4',
  title: 'Earth-sized star',
  app: false,
  hint: 'Drag the yellow bead to add mass. Watch the star shrink.',
  gapLimit: 2e-3,
  defaultState: () => ({ M: 0.56, scenarioId: 'eridani' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { Object.assign(s, { M: SCENARIOS.find((x) => x.id === id).M, scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { M: 0.56 })}<p class="tiny">A cold ball of carbon and oxygen, held up by its electrons alone.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute: (s) => dwarf(s),
  hand: {
    near: (s, x, y) => !!P && Math.hypot(x - P.X(s.M), y - P.Y(P.km)) < 30,
    move(s, x) { s.M = Math.round(100 * clamp(P.X.invert(x), ...RANGE)) / 100; },
  },
  predictions: [
    { id: 'dwarf-add', scenario: 'eridani', ask: 'Pour mass onto 40 Eridani B until it has as much as the Sun. What happens to its width?', apply(s) { s.M = 1; }, watch: [{ id: 'R', label: 'its width', get: (c) => c.km }], expect: { R: 'smaller' }, why: 'More mass means more gravity. The electrons can push back harder only if they are packed tighter, so the star has to shrink.' },
    { id: 'dwarf-spoon', scenario: 'eridani', ask: 'Take it from the Sun’s mass on to 1.4 Suns. What happens to the weight of a teaspoonful?', apply(s) { s.M = 1.4; }, watch: [{ id: 'd', label: 'a teaspoon’s mass', get: (c) => c.spoon }], expect: { d: 'bigger' }, why: 'More mass in less room. Near the limit the star shrinks fast, and the density runs away.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    curve ??= dwarfCurve();
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.42);
    const cx = (left.x0 + left.x1) / 2;
    const [w, h] = [left.x1 - left.x0, left.y1 - left.y0];
    const across = w > 1.2 * h;
    // One scale for every mass, so that the star is seen to shrink.
    const k = across ? Math.min((w - 60) / 2 / (14700 + R_EARTH), (h - 60) / 2 / 14700) : Math.min((w - 20) / 2 / 14700 / 1.12, (h - 84) / 2 / (14700 + R_EARTH));
    const [rs, re] = [14700 * k, R_EARTH * k];
    const star = across ? [left.x0 + 20 + rs, (left.y0 + left.y1) / 2 - 10] : [cx, left.y0 + 12 + rs];
    const earth = across ? [star[0] + rs + 20 + re, star[1]] : [cx, star[1] + rs + 32 + re];
    ctx.fillStyle = '#3f7fb8';
    ctx.beginPath(); ctx.arc(...earth, re, 0, 2 * Math.PI); ctx.fill();
    words(ctx, 'Earth', earth[0], earth[1] + re + 12, { color: C.muted });
    if (!blind) {
      disc(ctx, ...star, c.km * k, [214, 226, 255]);
      words(ctx, 'white dwarf', star[0], Math.min(star[1] + c.km * k * 1.12 + 14, star[1] + rs + 14), { color: C.muted });
    }
    P = plotIn(B, right, { lo: 0, hi: 1.6 }, { lo: 0, hi: 16000 }, { left: 52, right: 14, top: 34, bottom: 42 });
    P.km = c.km;
    const { X, Y, box } = P;
    axes(P, { xLabel: 'Mass, Suns', yLabel: 'Radius, km', yFmt: (v) => v.toLocaleString('en-US') });
    if (blind) return;
    line(P, [[1.456, 0], [1.456, 16000]], { color: alpha(C.red, 0.8), width: 1.5, dash: [5, 4] });
    words(ctx, 'limit', X(1.456) - 6, box.y0 + 12, { color: C.red, align: 'right' });
    line(P, curve.map((p) => [p.M, p.km]), { color: C.text, width: 2.5 });
    line(P, [[0, R_EARTH], [1.6, R_EARTH]], { color: alpha(C.blue, 0.7), width: 1.2, dash: [4, 4] });
    words(ctx, 'Earth', box.x0 + 6, Y(R_EARTH) + 11, { color: C.blue, align: 'left' });
    ctx.save();
    ctx.strokeStyle = C.green; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(X(SEEN[0]), Y(SEEN[1]), 11, 0, 2 * Math.PI); ctx.stroke();
    ctx.restore();
    words(ctx, 'measured', X(SEEN[0]) + 13, Y(SEEN[1]) - 11, { color: C.green, align: 'left', edge: 'rgba(14, 15, 18, 0.9)' });
    dot(P, s.M, c.km, { color: C.yellow, r: 7, ring: alpha(C.yellow, 0.45) });
  },
  law: () => [String.raw`R\propto M^{-1/3}\ \text{when light}`, String.raw`R\to0\ \text{as}\ M\to1.4\ \text{Suns}`],
  liveRows: (s, c) => kv('Radius', `${amount(c.km)} km`) + kv('Against Earth', `× ${amount(c.earths)}`) + kv('Radius', `${amount(c.R)} Suns`) + kv('A teaspoon holds', tons(c.spoon)) + kv('Surface gravity', `${amount(c.gravity / 9.81)} g`),
  readout: (s, c) => cells([['Mass', `${amount(s.M)} Suns`], ['Radius', `${amount(c.km)} km`], ['Against Earth', `× ${amount(c.earths)}`], ['A teaspoon', tons(c.spoon)]]),
  coach(s, c) {
    if (s.M > 1.35) return { title: 'Close to the edge', body: 'The electrons now move at nearly the speed of light. They cannot go faster, so they cannot push back much harder. A little more mass and nothing made of atoms can hold.' };
    if (Math.abs(s.M - 0.56) < 0.03) return { title: 'Theory meets a real star', body: 'The green ring is 40 Eridani B as measured. The curve was drawn with no knowledge of it. In Unit 1 you found its size from its light alone.' };
    return { title: 'Heavier is smaller', body: 'A planet grows when you add rock. This star shrinks. It needs no heat to stand up, so it can cool for ever and stay the same size.' };
  },
});
