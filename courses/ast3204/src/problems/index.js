/**
 * Unit 1 bank. Original problems. A problem that a lab would answer names no lab. `second` finds each
 * number another way, and test/course.test.js compares the two.
 */
import { L_SUN, T_SUN, flux, fromPeak, luminosity, measureStar, peakNm, radiusBySearch } from '@flux/subjects/physics/starlight.js';
import { peakBySearch, planckIntegral } from '@flux/subjects/heat/radiation.js';
import { CHAPTER_TITLES } from '../data/catalog.js';
import { choice, num, problem, range } from './kit.js';

export { CHAPTER_TITLES };
export const CHAPTER_ORDER = ['1.1', '1.2', '1.3'];

const n3 = (x) => (Math.abs(x) >= 1e6 || Math.abs(x) < 1e-3 ? String.raw`${(x / 10 ** Math.floor(Math.log10(Math.abs(x)))).toFixed(2)}\times10^{${Math.floor(Math.log10(Math.abs(x)))}}` : String(Number(x.toPrecision(4))));
const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct: typeof correct === 'function' ? correct : () => correct, multi: false });
const base = (n, ch, principle, spec) => problem({ id: `u1.${n}`, exam: 'u1', ch, src: 'Flux', topics: [principle], principles: [principle], ...spec });
const LY = 9.4607e15;
/** The Sun's temperature as the notes and the problems give it. */
const SUN = 5772;
const metres = ($) => $.d * LY;
const chain = ($) => measureStar({ nm: $.nm, b: $.b * 1e-9, d: metres($) });

export const PROBLEMS = [
  base('1', '1.1', 'wien', {
    title: 'Where the light peaks', lab: 'color',
    vars: { T: range(3000, 12000, 100, 'K') },
    text: (T) => `A star’s surface is at ${T.T} K. At what wavelength is its light strongest, in nm?`,
    parts: [num('nm', ($) => peakNm($.T), 'nm', { label: 'peak wavelength', traps: [[($) => 2.898e6 / ($.T - 273.15), 'The temperature is already in kelvins.'], [($) => 2.898e6 / $.T / 1000, 'That is in micrometres. Multiply by 1000.']] })],
    hints: ['Use Wien’s law. A hotter star peaks at a shorter wavelength.', 'Divide 2.898 × 10⁶ nm·K by the temperature.'],
    steps: ($) => [String.raw`$\lambda_{\text{peak}} = 2.898\times10^{6}/${$.T} = ${n3(peakNm($.T))}$ nm`],
    sim: { scenario: 'sun', setup(s, $) { s.T = $.T; }, read: (c) => ({ nm: c.peak }) },
    second: ($) => ({ nm: 1000 * peakBySearch($.T) }),
  }),
  base('2', '1.1', 'wien', {
    title: 'A thermometer made of light',
    vars: { nm: range(200, 950, 10, 'nm') },
    text: (T) => `A star’s spectrum is highest at ${T.nm} nm. How hot is its surface, in kelvins?`,
    parts: [num('T', ($) => fromPeak($.nm), 'K', { label: 'temperature', traps: [[($) => 2898 / $.nm, 'The constant is 2.898 × 10⁶ when the wavelength is in nanometres.']] })],
    hints: ['Wien’s law works both ways.', 'Divide 2.898 × 10⁶ nm·K by the wavelength.'],
    steps: ($) => [String.raw`$T = 2.898\times10^{6}/${$.nm} = ${n3(fromPeak($.nm))}$ K`],
    // The temperature whose searched peak falls at this wavelength.
    second: ($) => { let [lo, hi] = [1000, 40000]; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (1000 * peakBySearch(m) > $.nm) lo = m; else hi = m; } return { T: (lo + hi) / 2 }; },
  }),
  base('3', '1.1', 'wien', {
    title: 'Two stars in Orion', kind: 'conceptual',
    vars: { ask: choice(['hot', 'hotter'], ['cool', 'cooler']) },
    text: (T) => `One star looks orange and another looks blue-white. Dust is not a factor. Which has the ${T.ask} surface?`,
    parts: [pick('a', 'the star', [
      ['orange', 'the orange one', 'Orange means the light peaks at a longer wavelength, so this surface is the cooler one.'],
      ['blue', 'the blue-white one', 'Blue-white means the light peaks at a shorter wavelength, so this surface is the hotter one.'],
      ['none', 'you need their distances to say', 'Distance dims every wavelength equally. The color stays the same.'],
    ], ($) => ($.ask === 'hot' ? 'blue' : 'orange'))],
    hints: ['Which color has the shorter wavelength, orange or blue?', 'A shorter peak wavelength goes with a higher temperature.'],
    steps: () => ['Blue light has a shorter wavelength than orange. By Wien’s law the shorter peak belongs to the hotter surface. On a tap, red is hot. On a star, blue is.'],
  }),
  base('4', '1.1', 'wien', {
    title: 'Why no star is green', kind: 'conceptual', level: 2,
    text: () => 'A star at 5500 K has the peak of its spectrum at 527 nm, in the green. Why does it not look green?',
    parts: [pick('a', 'the reason', [
      ['mix', 'It gives nearly as much of every other visible color, and the eye mixes them', 'The curve is wide. Across the visible band it changes little near its peak, so the mix is close to white.'],
      ['air', 'The air takes the green light out', 'A star seen from space is not green either.'],
      ['eye', 'The eye cannot see 527 nm', 'The eye sees green best of all.'],
      ['peak', 'Wien’s law does not hold for stars', 'It holds well. The peak is in the green.'],
    ], 'mix')],
    hints: ['Look at how wide the curve is in the lab, compared with the visible band.', 'What do you see when all the colors arrive together?'],
    steps: () => ['The spectrum is much wider than the visible band. Red, green and blue all arrive in similar amounts, and together they look white.'],
  }),
  base('5', '1.2', 'stefan', {
    title: 'One square metre against another', lab: 'color',
    vars: { T: range(3000, 20000, 500, 'K') },
    text: (T) => `The Sun’s surface is at ${SUN} K. Another star’s surface is at ${T.T} K. How many times as much light does one square metre of it give?`,
    parts: [num('x', ($) => ($.T / SUN) ** 4, '', { label: 'ratio', tol: 0.03, traps: [[($) => $.T / SUN, 'Raise the ratio to the fourth power.'], [($) => ($.T / SUN) ** 2, 'It is the fourth power, not the square.'], [($) => (SUN / $.T) ** 4, 'The ratio is upside down. A hotter surface gives more light.']] })],
    hints: ['Use F = σT⁴ for both and divide. The σ cancels.', 'Find the ratio of temperatures first, then raise it to the fourth power.'],
    steps: ($) => [String.raw`$(${$.T}/${SUN})^4 = ${n3($.T / SUN)}^4 = ${n3(($.T / SUN) ** 4)}$`],
    sim: { scenario: 'sun', setup(s, $) { s.T = $.T; }, read: (c) => ({ x: c.times }) },
    second: ($) => ({ x: planckIntegral($.T) / planckIntegral(SUN) }),
  }),
  base('6', '1.2', 'stefan', {
    title: 'A cool spot on the Sun', level: 2,
    vars: { T: range(3600, 4600, 100, 'K') },
    text: (T) => `A sunspot is at ${T.T} K. The surface around it is at ${SUN} K. By what percentage is each square metre of the spot dimmer than its surroundings?`,
    parts: [num('p', ($) => 100 * (1 - ($.T / SUN) ** 4), '%', { label: 'dimmer by', traps: [[($) => 100 * ($.T / SUN) ** 4, 'That is how bright it is. The question asks how much is missing.'], [($) => 100 * (1 - $.T / SUN), 'Raise the ratio to the fourth power first.']] })],
    hints: ['Find the ratio of the two powers first.', 'Take the ratio away from 1.'],
    steps: ($) => [String.raw`$(${$.T}/${SUN})^4 = ${n3(($.T / SUN) ** 4)}$`, String.raw`$1 - ${n3(($.T / SUN) ** 4)} = ${n3(1 - ($.T / SUN) ** 4)}$, so it is ${n3(100 * (1 - ($.T / SUN) ** 4))}% dimmer. A sunspot glows. It looks black only beside something brighter.`],
    second: ($) => ({ p: 100 * (1 - planckIntegral($.T) / planckIntegral(SUN)) }),
  }),
  base('7', '1.3', 'light-area', {
    title: 'How wide is it?', lab: 'size', level: 2,
    vars: { T: range(3200, 12000, 100, 'K'), L: choice([0.02, '0.02'], [0.5, '0.5'], [30, '30'], [400, '400'], [9000, '9000'], [60000, '60,000']) },
    text: (T) => `A star’s surface is at ${T.T} K, and it gives ${T.L} times the Sun’s light. The Sun’s surface is at ${SUN} K. What is the star’s radius, in Suns?`,
    parts: [num('R', ($) => Math.sqrt($.L) * (SUN / $.T) ** 2, 'Suns', { label: 'radius', tol: 0.03, traps: [[($) => $.L * (SUN / $.T) ** 4, 'That is the area. Take its square root for the radius.'], [($) => Math.sqrt($.L) * ($.T / SUN) ** 2, 'The temperature ratio is upside down. A cooler star needs more area for the same light.'], [($) => Math.sqrt($.L), 'That would be right at the Sun’s temperature. Each square metre here gives a different amount.']] })],
    hints: ['Total light = area × light from each square metre.', 'R = √L × (5772/T)², with L and R in Suns.'],
    steps: ($) => [String.raw`$\sqrt{${$.L}} = ${n3(Math.sqrt($.L))}$ and $(${SUN}/${$.T})^2 = ${n3((SUN / $.T) ** 2)}$`, String.raw`$R = ${n3(Math.sqrt($.L) * (SUN / $.T) ** 2)}$ Suns`],
    sim: { scenario: 'sun', setup(s, $) { Object.assign(s, { T: $.T, logL: Math.log10($.L) }); }, read: (c) => ({ R: c.R }) },
    second: ($) => ({ R: radiusBySearch($.T, $.L) }),
  }),
  base('8', '1.3', 'light-area', {
    title: 'Same color, different light', kind: 'conceptual', level: 2,
    vars: { L: choice([100, '100'], [10000, '10,000'], [1000000, '1,000,000']) },
    text: (T) => `Two stars have the same color. One gives ${T.L} times as much light in total. How many times wider is it?`,
    parts: [pick('a', 'its radius', [
      ['same', 'The same radius', 'Then both would give the same light, because each square metre gives the same.'],
      ['root', 'The square root of that number', 'The same color means the same light from each square metre. So the area grows by that number, and the radius by its square root.'],
      ['all', 'That number', 'That is the ratio of areas. Area grows as the radius squared.'],
      ['fourth', 'The fourth root of that number', 'The fourth power belongs to temperature, and the temperatures are the same.'],
    ], 'root')],
    hints: ['The same color means the same temperature. What does that say about one square metre?', 'How does the area of a sphere depend on its radius?'],
    steps: ($) => [String.raw`The areas are as ${$.L.toLocaleString('en-US')} to 1. The radii are as $\sqrt{${$.L}} = ${Math.sqrt($.L)}$ to 1.`],
  }),
  base('9', '1.3', 'light-area', {
    title: 'Read the diagram', kind: 'conceptual', level: 2,
    vars: { where: choice(['ll', 'hot and very dim'], ['ur', 'cool and very luminous']) },
    text: (T) => `On the H–R diagram a star is ${T.where}. What must be true of it?`,
    parts: [pick('a', 'the star', [
      ['big', 'It is much wider than the Sun', 'A cool surface gives little light from each square metre. To be luminous it needs an enormous area.'],
      ['small', 'It is much smaller than the Sun', 'A hot surface gives a lot of light from each square metre. To be dim it must have very little area.'],
      ['far', 'It is very far away', 'The diagram plots the total light the star gives, so distance has already been allowed for.'],
    ], ($) => ($.where === 'll' ? 'small' : 'big'))],
    hints: ['Does one square metre of this star give more or less light than the Sun’s?', 'Then how many square metres does it need?'],
    steps: ($) => [$.where === 'll' ? 'Each square metre is bright and the star is dim, so there are few square metres. It is a white dwarf.' : 'Each square metre is dim and the star is luminous, so there are very many square metres. It is a giant or a supergiant.'],
  }),
  base('10', '1.3', 'light-area', {
    title: 'The Sun as a red giant', level: 2,
    vars: { R: range(50, 200, 10, 'Suns'), T: range(2800, 3800, 100, 'K') },
    text: (T) => `Billions of years from now the Sun will swell. Suppose its radius is then ${T.R} Suns and its surface has cooled from ${SUN} K to ${T.T} K. How many times today’s light will it give?`,
    parts: [num('L', ($) => $.R ** 2 * ($.T / SUN) ** 4, 'Suns', { label: 'total light', tol: 0.03, traps: [[($) => $.R ** 2, 'Allow for the cooler surface as well.'], [($) => $.R * ($.T / SUN) ** 4, 'Area grows as the radius squared.'], [($) => $.R ** 2 * (SUN / $.T) ** 4, 'The temperature ratio is upside down. A cooler surface gives less.']] })],
    hints: ['The area goes up and the light from each square metre goes down.', 'L = R² × (T/5772)⁴, with L and R in Suns.'],
    steps: ($) => [String.raw`Area: $${$.R}^2 = ${$.R ** 2}$. Light from each square metre: $(${$.T}/${SUN})^4 = ${n3(($.T / SUN) ** 4)}$.`, String.raw`$L = ${n3($.R ** 2 * ($.T / SUN) ** 4)}$ Suns. The area wins.`],
    second: ($) => ({ L: ($.R ** 2 * planckIntegral($.T)) / planckIntegral(SUN) }),
  }),
  base('11', '1.3', 'light-area', {
    title: 'The whole chain', level: 3,
    vars: { nm: range(300, 900, 25, 'nm'), b: range(1, 20, 0.5), d: range(20, 400, 10) },
    text: (T, $) => `You measure three things about a star. Its light peaks at ${T.nm} nm. It brings ${$.b} × $10^{-9}$ W to each square metre at Earth. It is ${$.d} light-years away, and a light-year is 9.461 × $10^{15}$ m. The Sun gives 3.828 × $10^{26}$ W from a surface at ${SUN} K. Find the star’s temperature, its total light and its radius.`,
    parts: [
      num('T', ($) => chain($).T, 'K', { label: 'temperature' }),
      num('L', ($) => chain($).L, 'Suns', { label: 'total light', tol: 0.03, traps: [[($) => chain($).L / 4, 'A sphere’s area is 4πd², not πd².']] }),
      num('R', ($) => chain($).R, 'Suns', { label: 'radius', tol: 0.04, traps: [[($) => chain($).L * (T_SUN / chain($).T) ** 4, 'That is the area. Take its square root.']] }),
    ],
    hints: ['The peak gives the temperature. Brightness and distance give the total light.', 'L = 4πd²b, with d in metres. Then divide by the Sun’s 3.828 × 10²⁶ W.', 'R = √L × (5772/T)², with L and R in Suns.'],
    steps: ($) => { const c = chain($); return [
      String.raw`$T = 2.898\times10^{6}/${$.nm} = ${n3(c.T)}$ K`,
      String.raw`$d = ${$.d}\times9.461\times10^{15} = ${n3(metres($))}$ m`,
      String.raw`$L = 4\pi d^2 b = ${n3(c.L * L_SUN)}$ W, or ${n3(c.L)} Suns`,
      String.raw`$R = \sqrt{${n3(c.L)}}\,(${SUN}/${n3(c.T)})^2 = ${n3(c.R)}$ Suns`,
    ]; },
    second: ($) => { const T = 1e6 * 2.89777 / $.nm; const L = (4 * Math.PI * ($.d * LY) ** 2 * $.b * 1e-9) / 3.828e26; return { T, L: luminosity(T, radiusBySearch(T, L)), R: Math.sqrt((L * L_SUN) / (4 * Math.PI * flux(T))) / 6.957e8 }; },
  }),
];

export const problemById = (id) => PROBLEMS.find((p) => p.id === id) || null;
export const problemsForExam = (id) => PROBLEMS.filter((p) => p.exam === id);
export const problemsForLab = (id) => PROBLEMS.filter((p) => p.lab === id);
