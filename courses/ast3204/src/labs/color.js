/**
 * A star's color. The learner drags the peak of the spectrum, and the temperature, the color and the light
 * from each square metre follow.
 */
import { T_SUN, VISIBLE, eye, fromPeak, planck, screenColor, starlight } from '@flux/subjects/physics/starlight.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, axes, begin, dot, line, plotIn, split } from './diagram.js';
import { SUN, T_RANGE, amount, clamp, css, disc, kelvin, roomy, words } from './star.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const LAST = 1500;
const SLIDERS = [{ key: 'T', label: 'Surface temperature', min: T_RANGE[0], max: T_RANGE[1], step: 1 }];
const SCENARIOS = [
  { id: 'sun', name: 'The Sun', T: SUN },
  { id: 'red', name: 'Betelgeuse, a red supergiant', T: 3600 },
  { id: 'white', name: 'Vega, a white star', T: 10000 },
  { id: 'blue', name: 'Spica, a blue star', T: 25000 },
];
const sunPeak = starlight({ T: T_SUN }).peak;
/** Power per nm of wavelength, where the Sun's highest is 1. */
const height = (nm, T) => planck(nm / 1000, T) / planck(sunPeak / 1000, T_SUN);
const curve = (T) => Array.from({ length: 296 }, (_, i) => 25 + i * 5).map((nm) => [nm, height(nm, T)]);
/** The colors of the band, each as bright as the screen allows, fading at the ends where the eye does. Past 660 nm every
 * wavelength looks the same red, and the fit in `eye` is poor. */
const BAND = Array.from({ length: (VISIBLE[1] - VISIBLE[0]) / 5 }, (_, i) => {
  const nm = VISIBLE[0] + 5 * i;
  return { nm, rgb: screenColor(eye(Math.min(nm + 2.5, 660))), a: clamp(Math.min(nm - 360, 780 - nm) / 60, 0.25, 1) };
});
let P = null;

export const nameOf = (T) => (T < 3900 ? 'orange-red' : T < 5200 ? 'orange' : T < 6600 ? 'yellow-white' : T < 11000 ? 'white' : 'blue-white');

export default defineLab({
  id: 'color',
  exam: 'u1',
  title: 'A star’s color',
  app: false,
  hint: 'Drag the yellow bead, the peak of the spectrum, along the wavelengths.',
  gapLimit: 1e-4,
  defaultState: () => ({ T: SUN, scenarioId: 'sun' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) {
    Object.assign(s, { T: SCENARIOS.find((x) => x.id === id).T, scenarioId: id });
  },
  controls: () => `${sliders(SLIDERS, { T: SUN })}<p class="tiny">The star is a black body. A real spectrum also has dark lines.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute: (s) => starlight(s),
  hand: {
    near: (s, x, y) => !!P && Math.hypot(x - P.X(1e3 * 2897.77 / s.T), y - P.Y(P.top)) < 30,
    move(s, x) {
      s.T = Math.round(clamp(fromPeak(Math.max(1, P.X.invert(x))), ...T_RANGE) / 10) * 10;
    },
  },
  predictions: [
    { id: 'color-peak', scenario: 'sun', ask: 'Make the Sun twice as hot. By what factor does its peak wavelength change?', apply(s) { s.T = 2 * SUN; }, watch: [{ id: 'peak', label: 'Peak wavelength', get: (c) => c.peak }], mode: 'factor', factors: [4, 2, 1, 0.5, 0.25], expect: { peak: 0.5 }, why: 'The peak wavelength times the temperature is a constant. Double one and the other halves.' },
    { id: 'color-flux', scenario: 'sun', ask: 'Make the Sun twice as hot. By what factor does the light from each square metre change?', apply(s) { s.T = 2 * SUN; }, watch: [{ id: 'F', label: 'Light from each square metre', get: (c) => c.F }], mode: 'factor', factors: [16, 8, 4, 2, 1], expect: { F: 16 }, why: 'It grows as the fourth power of the temperature, and 2 × 2 × 2 × 2 is 16.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx } = B;
    const { free } = B;
    const label = `${nameOf(s.T)}, ${kelvin(s.T)}`;
    const shade = blind ? [90, 90, 94] : c.rgb;
    let right;
    if (roomy(free)) {
      let left;
      [left, right] = split(free, 0.34);
      const mid = [(left.x0 + left.x1) / 2, (left.y0 + left.y1) / 2 - 14];
      const r = Math.max(18, Math.min((left.x1 - left.x0) / 3.2, (left.y1 - left.y0 - 60) / 2.7));
      disc(ctx, ...mid, r, shade);
      if (!blind) words(ctx, label, mid[0], Math.min(left.y1 - 12, mid[1] + 1.35 * r + 14), { color: C.text, bold: true });
    } else {
      // On a phone the star and its name share one row, and the spectrum gets the rest.
      disc(ctx, free.x0 + 70, free.y0 + 36, 26, shade);
      if (!blind) words(ctx, label, free.x0 + 116, free.y0 + 36, { color: C.text, bold: true, align: 'left' });
      right = { ...free, y0: free.y0 + 60 };
    }

    const top = height(c.peak, s.T);
    P = plotIn(B, right, { lo: 0, hi: LAST }, { lo: 0, hi: (blind ? 1 : top) * 1.15 }, { left: 54, right: 14, top: 44, bottom: 42 });
    P.top = top;
    const { box, X, Y } = P;
    for (const { nm, rgb, a } of BAND) {
      const [x0, x1] = [X(nm), X(nm + 5) + 0.5];
      ctx.fillStyle = css(rgb, 0.13 * a);
      ctx.fillRect(x0, box.y0, x1 - x0, box.y1 - box.y0);
      if (blind) continue;
      ctx.fillStyle = css(rgb, 0.85 * a);
      ctx.beginPath();
      ctx.moveTo(x0, box.y1);
      ctx.lineTo(x0, Y(height(nm, s.T)));
      ctx.lineTo(x1, Y(height(nm + 5, s.T)));
      ctx.lineTo(x1, box.y1);
      ctx.fill();
    }
    axes(P, { xLabel: 'Wavelength, nm', yLabel: 'Light at each wavelength (Sun’s peak = 1)' });
    const visible = () => words(ctx, 'visible', X(565), box.y1 - 11, { color: C.text, edge: 'rgba(0, 0, 0, 0.75)' });
    if (Math.abs(s.T - SUN) > 100 || blind) line(P, curve(T_SUN), { color: alpha(C.text, 0.5), width: 1.5, dash: [5, 4] });
    visible();
    if (blind) return;
    line(P, curve(s.T), { color: C.text, width: 2.5 });
    dot(P, c.peak, top, { color: C.yellow, r: 7, ring: alpha(C.yellow, 0.45) });
    const far = c.peak > 900;
    words(ctx, `peak ${Math.round(c.peak)} nm`, X(c.peak) + (far ? -14 : 14), Y(top) - 12, { color: C.yellow, bold: true, align: far ? 'right' : 'left' });
    if (Math.abs(s.T - SUN) > 100) words(ctx, 'dashed: the Sun', box.x1 - 6, s.T < SUN ? box.y1 - 11 : box.y0 + 30, { color: C.muted, align: 'right' });
  },
  law: () => [String.raw`\lambda_{\text{peak}}=\frac{2.898\times10^{6}\ \text{nm·K}}{T}`, String.raw`F=\sigma T^4`],
  liveRows: (s, c) => kv('Temperature', kelvin(s.T)) + kv('Peak wavelength', `${Math.round(c.peak)} nm`) + kv('Light from 1 m²', `${amount(c.F / 1e6)} MW`) + kv('Against 1 m² of the Sun', `× ${amount(c.times)}`) + kv('Share you can see', `${Math.round(100 * c.visible)}%`),
  readout: (s, c) => cells([['Color', nameOf(s.T)], ['Peak', `${Math.round(c.peak)} nm`], ['Light from 1 m²', `× ${amount(c.times)} the Sun’s`], ['Visible share', `${Math.round(100 * c.visible)}%`]]),
  coach(s, c) {
    if (c.peak > VISIBLE[1]) return { title: 'The peak is out of sight', body: 'Most of this star’s light is infrared. You see the short-wavelength side of the curve, which is higher at red than at blue. So the star looks orange-red.' };
    if (c.peak < VISIBLE[0]) return { title: 'The peak is out of sight', body: 'This star is brightest in the ultraviolet. You see the long-wavelength side of the curve, which is higher at blue than at red. So the star looks white or blue-white.' };
    return { title: 'A peak you can see', body: 'The peak lies inside the visible band, and the colors on both sides are nearly as strong. Your eye mixes them, so the star looks close to white, whatever color sits at the peak.' };
  },
});
