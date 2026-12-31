/**
 * Size from light. The learner drags a star over the H–R diagram, and it is drawn to scale beside the Sun.
 */
import { AU_IN_SUNS, T_SUN, luminosity, starColor, starSize } from '@flux/subjects/physics/starlight.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, begin, dot, line, plotIn, split } from './diagram.js';
import { SUN, T_RANGE, amount, clamp, css, disc, kelvin, roomy, words } from './star.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { log10, max, min, round } = Math;
const L_RANGE = [-4, 6];
const suns = (x) => `${amount(x)} ${amount(x) === '1' ? 'Sun' : 'Suns'}`;
const wider = (R) => (amount(R) === '1' ? 'as wide as the Sun' : `${amount(R)} times the Sun’s radius`);
const SLIDERS = [
  { key: 'T', label: 'Surface temperature', min: T_RANGE[0], max: T_RANGE[1], step: 1 },
  { key: 'logL', label: 'Total light (Sun = 1)', min: L_RANGE[0], max: L_RANGE[1], step: 0.01, log: true },
];
/** Temperature and luminosity from OpenStax Astronomy 2e, sections 18.4 and 22.1. */
const SCENARIOS = [
  { id: 'sun', name: 'The Sun', T: SUN, L: 1 },
  { id: 'giant', name: 'Betelgeuse, a red supergiant', T: 3600, L: 46000 },
  { id: 'dwarf', name: '40 Eridani B, a white dwarf', T: 12000, L: 1 / 275 },
  { id: 'red', name: 'A red dwarf (type M0)', T: 3500, L: 0.05 },
  { id: 'white', name: 'A white star (type A0)', T: 10000, L: 55 },
];
/** Ordinary stars, from the table of main-sequence stars in section 18.4. */
const MAIN = [[10000, 55], [7500, 5], [6000, 1.4], [5000, 0.35], [3500, 0.05]];
const SUPER = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶'];
const SUN_RGB = starColor(T_SUN);
let P = null;

/** The drawing: the star and the Sun, to one scale. Beside each other when there is width for it, else one above the other. */
function pair(ctx, box, c) {
  const [w, h] = [box.x1 - box.x0, box.y1 - box.y0];
  const tall = h > w;
  const cx = (box.x0 + box.x1) / 2;
  const orbit = c.R > 60 ? AU_IN_SUNS : 0;
  const says = tall && wider(c.R).startsWith('as') ? ['as wide as', 'the Sun'] : tall ? [`${amount(c.R)} times`, 'the Sun’s radius'] : [wider(c.R)];
  const notes = orbit ? (tall ? ['dashed: Earth’s', 'orbit'] : ['dashed: the size of Earth’s orbit']) : [];
  const lines = [...says, ...notes];
  lines.forEach((text, i) => words(ctx, text, cx, box.y1 - 12 - 17 * (lines.length - 1 - i), i < says.length ? { color: C.text, bold: true } : { color: C.muted }));
  const room = h - 17 * lines.length - 14;
  if (orbit) {
    const most = max(c.R, orbit);
    const k = min(room / 2 / 1.1, w / 2 - 6) / most;
    const y = box.y0 + room / 2;
    disc(ctx, cx, y, c.R * k, c.rgb);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = c.R > orbit ? 'rgba(10, 12, 16, 0.85)' : alpha(C.blue, 0.9);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, y, orbit * k, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
    return;
  }
  // Each disc keeps a fifth of its radius for its glow, and 18 pixels under it for its name.
  const k = tall ? min(w / 2 / 1.2 / max(c.R, 1), (room - 44) / 2.4 / (c.R + 1)) : min((room - 18) / 2.4 / max(c.R, 1), (w - 40) / 2.4 / (c.R + 1));
  const [sun, r] = [1.2 * k, 1.2 * c.R * k];
  const gap = 30;
  const x0 = cx - (sun + r + gap / 2);
  const y0 = box.y0 + max(0, (room - 44 - 2 * (sun + r)) / 2);
  const mid = box.y0 + (room - 18) / 2;
  const at = tall ? [[cx, y0 + sun], [cx, y0 + 2 * sun + 26 + r]] : [[x0 + sun, mid], [x0 + 2 * sun + gap + r, mid]];
  [[sun, SUN_RGB, 'Sun'], [r, c.rgb, 'star']].forEach(([wide, rgb, name], i) => {
    disc(ctx, ...at[i], max(0.8, wide / 1.2), rgb);
    words(ctx, name, at[i][0], at[i][1] + max(5, wide) + 9, { color: C.muted });
  });
}

/** The H–R axes: hot on the left, as astronomers draw it. */
function hrAxes({ ctx, box, X, Y }) {
  ctx.save();
  ctx.lineWidth = 1;
  for (const T of [25000, 10000, 5000, 2500]) {
    ctx.strokeStyle = C.grid;
    ctx.beginPath(); ctx.moveTo(X(T), box.y0); ctx.lineTo(X(T), box.y1); ctx.stroke();
    words(ctx, T.toLocaleString('en-US'), X(T), box.y1 + 12, { color: C.dim });
  }
  for (const e of [-4, -2, 0, 2, 4, 6]) {
    ctx.strokeStyle = C.grid;
    ctx.beginPath(); ctx.moveTo(box.x0, Y(10 ** e)); ctx.lineTo(box.x1, Y(10 ** e)); ctx.stroke();
    words(ctx, e === 0 ? '1' : `10${e < 0 ? '⁻' : ''}${SUPER[Math.abs(e)]}`, box.x0 - 6, Y(10 ** e), { color: C.dim, align: 'right' });
  }
  ctx.strokeStyle = C.axis;
  ctx.beginPath(); ctx.moveTo(box.x0, box.y0); ctx.lineTo(box.x0, box.y1); ctx.lineTo(box.x1, box.y1); ctx.stroke();
  ctx.restore();
  words(ctx, '← hotter   Temperature, K', box.x1, box.y1 + 30, { color: C.muted, align: 'right' });
  words(ctx, 'Total light (Sun = 1)', box.x0 - 34, box.y0 - 14, { color: C.muted, align: 'left' });
}

export default defineLab({
  id: 'size',
  exam: 'u1',
  title: 'Size from light',
  app: false,
  hint: 'Drag the yellow bead over the diagram: left is hotter, up is more light.',
  gapLimit: 1e-4,
  defaultState: () => ({ T: SUN, logL: 0, scenarioId: 'sun' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) {
    const { T, L } = SCENARIOS.find((x) => x.id === id);
    Object.assign(s, { T, logL: log10(L), scenarioId: id });
  },
  controls: () => `${sliders(SLIDERS, { T: SUN, logL: 0 })}<p class="tiny">Red lines join stars of one size, marked in Suns. White dots are ordinary stars.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute: (s) => starSize(s),
  hand: {
    near: (s, x, y) => !!P && Math.hypot(x - P.X(s.T), y - P.Y(10 ** s.logL)) < 30,
    move(s, x, y) {
      s.T = round(clamp(P.X.invert(x), ...T_RANGE) / 10) * 10;
      s.logL = round(clamp(log10(P.Y.invert(y)), ...L_RANGE) * 100) / 100;
    },
  },
  predictions: [
    { id: 'size-light', scenario: 'sun', ask: 'Another star is as hot as the Sun and gives 100 times the light. How many times wider is it?', apply(s) { s.logL = 2; }, watch: [{ id: 'R', label: 'Radius', get: (c) => c.R }], mode: 'factor', factors: [100, 50, 10, 1], expect: { R: 10 }, why: 'Each square metre gives the same light, so it needs 100 times the area. Area grows as the radius squared, and 10 × 10 is 100.' },
    { id: 'size-cool', scenario: 'sun', ask: 'Another star gives the Sun’s total light at half its temperature. How many times wider is it?', apply(s) { s.T = SUN / 2; }, watch: [{ id: 'R', label: 'Radius', get: (c) => c.R }], mode: 'factor', factors: [16, 4, 2, 1, 0.5], expect: { R: 4 }, why: 'Each square metre gives a sixteenth of the light, so it needs 16 times the area. That is 4 times the radius.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx } = B;
    const wide = roomy(B.free);
    const { free } = B;
    const cut = free.x0 + 0.34 * (free.x1 - free.x0);
    // On a phone the two stars stand in a column beside the diagram.
    const [left, right] = wide ? split(free, 0.42) : [{ ...free, x1: cut }, { ...free, x0: cut }];
    if (!blind) pair(ctx, { x0: left.x0 + (wide ? 8 : 0), x1: left.x1 - (wide ? 8 : 0), y0: left.y0 + 8, y1: left.y1 - 4 }, c);
    P = plotIn(B, right, { lo: 30000, hi: 2200, log: true }, { lo: 10 ** -4.4, hi: 10 ** 6.4, log: true }, { left: 46, right: 14, top: 30, bottom: 42 });
    const { X, Y } = P;
    hrAxes(P);
    if (!blind) {
      for (const R of [0.01, 0.1, 1, 10, 100, 1000]) {
        line(P, [[30000, luminosity(30000, R)], [2200, luminosity(2200, R)]], { color: alpha(C.red, 0.55), width: 1.2, dash: [5, 4] });
        // Named near the right side. The smallest line leaves the diagram before that, so its name goes further left.
        const T = R < 0.05 ? (wide ? 5000 : 7000) : 2700;
        const name = R === 1 ? '1 Sun' : wide ? `${R} Suns` : `${R}`;
        words(ctx, name, X(T), Y(luminosity(T, R)) - 15, { color: C.red, edge: 'rgba(14, 15, 18, 0.9)' });
      }
    }
    for (const [T, L] of MAIN) dot(P, T, L, { color: alpha(C.text, 0.75), r: 3 });
    ctx.fillStyle = css(SUN_RGB);
    if (s.scenarioId !== 'sun' || Math.abs(s.T - SUN) > 50 || Math.abs(s.logL) > 0.05) {
      dot(P, T_SUN, 1, { color: css(SUN_RGB), r: 4.5 });
      words(ctx, 'Sun', X(T_SUN), Y(1) + 14, { color: C.text });
    }
    dot(P, s.T, c.L, { color: C.yellow, r: 7, ring: alpha(C.yellow, 0.45) });
  },
  law: () => [String.raw`L=4\pi R^2\,\sigma T^4`, String.raw`\frac{R}{R_\odot}=\sqrt{\frac{L}{L_\odot}}\left(\frac{T_\odot}{T}\right)^{2}`],
  liveRows: (s, c) => kv('Total light', suns(c.L)) + kv('Light from 1 m²', `× ${amount(c.times)} the Sun’s`) + kv('Area needed', suns(c.area)) + kv('Radius', suns(c.R)) + kv('Radius', `${amount(c.km)} km`),
  readout: (s, c) => cells([['Temperature', kelvin(s.T)], ['Total light', suns(c.L)], ['Radius', suns(c.R)], ['Radius', `${amount(c.km)} km`]]),
  coach(s, c) {
    if (c.R > AU_IN_SUNS) return { title: 'Wider than Earth’s orbit', body: 'It is cool, so each square metre is dim. The only way to give this much light is an enormous surface. Put it where the Sun is, and Earth would be inside it.' };
    if (c.R > 10) return { title: 'A giant', body: 'It gives far more light than its temperature explains. The rest comes from area.' };
    if (c.R < 0.03) return { title: 'About the size of a planet', body: `Each square metre is ${c.times > 1 ? 'brighter than' : 'about as bright as or dimmer than'} the Sun’s, and yet the star is faint. So it must be tiny. Earth’s radius is 0.009 Suns. The hot stars down here are white dwarfs.` };
    return { title: 'Two facts give the size', body: 'The temperature says how much light one square metre gives. The total light says how many square metres there are.' };
  },
});
