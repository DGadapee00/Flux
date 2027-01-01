/**
 * Unit 1 bank. Original problems. A problem that a lab would answer names no lab. `second` finds each
 * number another way, and test/course.test.js compares the two.
 */
import { L_SUN, T_SUN, flux, fromPeak, luminosity, measureStar, peakNm, radiusBySearch } from '@flux/subjects/physics/starlight.js';
import { peakBySearch, planckIntegral } from '@flux/subjects/heat/radiation.js';
import { ask, choice, inUnit, n3, num, pick, range, say } from './kit.js';

const base = inUnit('u1');
const LY = 9.4607e15;
/** The Sun's temperature as the notes and the problems give it. */
const SUN = 5772;
const metres = ($) => $.d * LY;
const chain = ($) => measureStar({ nm: $.nm, b: $.b * 1e-9, d: metres($) });

export const U1 = [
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
    vars: { nm: range(200, 950, 10, 'nm'), who: choice(['star', 'A star'], ['dwarf', 'A white dwarf'], ['giant', 'A giant star']) },
    text: (T) => `${T.who} has a spectrum that is highest at ${T.nm} nm. How hot is its surface, in kelvins?`,
    parts: [num('T', ($) => fromPeak($.nm), 'K', { label: 'temperature', traps: [[($) => 2898 / $.nm, 'The constant is 2.898 × 10⁶ when the wavelength is in nanometres.'], [($) => 1000 * $.nm / 2.898, 'Divide the constant by the wavelength. A longer peak means a cooler surface.']] })],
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
    vars: { T: range(3600, 4600, 100, 'K'), ask: choice(['less', 'By what percentage is each square metre of the spot dimmer than its surroundings?'], ['left', 'What percentage of the light of its surroundings does each square metre of the spot give?']) },
    text: (T) => `A sunspot is at ${T.T} K. The surface around it is at ${SUN} K. ${T.ask}`,
    parts: [num('p', ($) => 100 * ($.ask === 'less' ? 1 - ($.T / SUN) ** 4 : ($.T / SUN) ** 4), '%', { label: 'percentage', traps: [[($) => 100 * ($.ask === 'less' ? ($.T / SUN) ** 4 : 1 - ($.T / SUN) ** 4), 'The light it gives and the light that is missing add to 100%. Check which one is asked.'], [($) => 100 * ($.ask === 'less' ? 1 - $.T / SUN : $.T / SUN), 'Raise the ratio to the fourth power first.']] })],
    hints: ['Find the ratio of the two powers first.', 'The light that is missing is 1 minus that ratio.'],
    steps: ($) => [String.raw`$(${$.T}/${SUN})^4 = ${n3(($.T / SUN) ** 4)}$`, String.raw`$1 - ${n3(($.T / SUN) ** 4)} = ${n3(1 - ($.T / SUN) ** 4)}$, so it is ${n3(100 * (1 - ($.T / SUN) ** 4))}% dimmer. A sunspot glows. It looks black only beside something brighter.`],
    second: ($) => { const q = planckIntegral($.T) / planckIntegral(SUN); return { p: 100 * ($.ask === 'less' ? 1 - q : q) }; },
  }),
  base('7', '1.3', 'light-area', {
    title: 'How wide is it?', lab: 'size', level: 2,
    valid: ($) => Math.abs($.T - SUN) > 300 && Math.abs(Math.log(Math.sqrt($.L) * (SUN / $.T) ** 2)) > 0.1,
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
  base('12', '1.2', 'stefan', {
    title: 'Two glows compared', level: 2,
    vars: { who: choice(['stars', 'Two stars'], ['metal', 'Two pieces of hot metal']), a: choice([400, '400'], [500, '500'], [600, '600']), b: choice([750, '750'], [800, '800'], [900, '900'], [1000, '1000']) },
    derive: ($) => ({ k: $.who === 'metal' ? 2 : 1 }),
    text: (T, $) => `${T.who} glow. The spectrum of one peaks at ${$.a * $.k} nm and the other at ${$.b * $.k} nm. How many times hotter is the first, in kelvins? And how many times as much light does each square metre of it give?`,
    parts: [
      ask('t', 'ratio of temperatures', 'times', ($) => $.b / $.a, [[($) => $.a / $.b, 'The shorter peak belongs to the hotter one.']]),
      ask('f', 'ratio of light per square metre', 'times', ($) => ($.b / $.a) ** 4, [[($) => $.b / $.a, 'That is the ratio of temperatures. Raise it to the fourth power.'], [($) => ($.b / $.a) ** 2, 'It is the fourth power, not the square.']]),
    ],
    hints: ['Peak × temperature is the same number for both.', 'Light per square metre goes as the fourth power of the temperature.'],
    steps: ($) => [String.raw`$\frac{T_1}{T_2}=\frac{${$.b * $.k}}{${$.a * $.k}}=${n3($.b / $.a)}$`, String.raw`$${n3($.b / $.a)}^4=${n3(($.b / $.a) ** 4)}$. You need no constant for either.`],
    second: ($) => ({ t: fromPeak($.a * $.k) / fromPeak($.b * $.k), f: planckIntegral(fromPeak($.a * $.k)) / planckIntegral(fromPeak($.b * $.k)) }),
  }),
  base('13', '1.2', 'stefan', {
    title: 'How many watts?', level: 2,
    vars: { what: choice(['coal', 'coal'], ['door', 'door'], ['sun', 'sun'], ['bulb', 'bulb']) },
    derive: ($) => ({ coal: { T: 1100, A: 0.02 }, door: { T: 600, A: 0.5 }, sun: { T: SUN, A: 1e-4 }, bulb: { T: 2800, A: 2e-5 } })[$.what],
    text: (T, $) => `${{ coal: 'Glowing coals in a grill', door: 'The inside wall of a hot oven', sun: 'A patch of the Sun’s surface the size of a fingernail', bulb: 'The wire in an old light bulb' }[$.what]} is at ${say($.T, 4)} K and has an area of ${say($.A)} m². Treat it as a perfect glowing surface. How much does one square metre of it give, in W/m²? And how many watts does this area give? Take σ = 5.67 × $10^{-8}$ W/m²·K⁴.`,
    parts: [
      ask('F', 'light per square metre', 'W/m²', ($) => flux($.T), [[($) => 5.67e-8 * $.T, 'The temperature goes to the fourth power.'], [($) => 5.67e-8 * ($.T - 273.15) ** 4, 'The temperature is already in kelvins.']]),
      ask('P', 'total', 'W', ($) => flux($.T) * $.A, [[($) => flux($.T) / $.A, 'Multiply by the area.']]),
    ],
    hints: ['F = σT⁴.', 'Total light is F times the area.'],
    steps: ($) => [String.raw`$F=5.67\times10^{-8}\times${n3($.T)}^4=${n3(flux($.T))}$ W/m²`, String.raw`$P=${n3(flux($.T))}\times${$.A}=${n3(flux($.T) * $.A)}$ W`],
    second: ($) => { const F = (3.828e26 / (4 * Math.PI * 6.957e8 ** 2)) * (planckIntegral($.T) / planckIntegral(T_SUN)); return { F, P: F * $.A }; },
  }),
  base('14', '1.3', 'light-area', {
    title: 'Sunlight far away', level: 2,
    vars: { at: choice(['mercury', 'Mercury'], ['mars', 'Mars'], ['jupiter', 'Jupiter'], ['saturn', 'Saturn'], ['neptune', 'Neptune']) },
    derive: ($) => ({ d: { mercury: 0.387, mars: 1.524, jupiter: 5.2, saturn: 9.54, neptune: 30.1 }[$.at] }),
    text: (T, $) => `${T.at} is ${$.d} AU from the Sun, and Earth is 1 AU. The Sun gives 3.828 × $10^{26}$ W, and 1 AU is 1.496 × $10^{11}$ m. How much sunlight reaches each square metre at ${T.at}, in W? And how many times as much as at Earth?`,
    parts: [
      ask('b', 'light on a square metre', 'W/m²', ($) => L_SUN / (4 * Math.PI * ($.d * 1.495979e11) ** 2), [[($) => L_SUN / (Math.PI * ($.d * 1.495979e11) ** 2), 'The light spreads over a whole sphere, 4πd².'], [($) => L_SUN / (4 * Math.PI * $.d * 1.495979e11), 'The distance is squared.']]),
      ask('x', 'compared with Earth', 'times', ($) => $.d ** -2, [[($) => 1 / $.d, 'The sphere grows as the distance squared.'], [($) => $.d ** 2, 'That is upside down. Farther means less light.']]),
    ],
    hints: ['At distance d the light is spread over a sphere of area 4πd².', 'For the second part only the ratio of distances matters.'],
    steps: ($) => [String.raw`$d=${$.d}\times1.496\times10^{11}=${n3($.d * 1.495979e11)}$ m`, String.raw`$b=\frac{L}{4\pi d^2}=${n3(L_SUN / (4 * Math.PI * ($.d * 1.495979e11) ** 2))}$ W/m²`, String.raw`$1/${$.d}^2=${n3($.d ** -2)}$ of what Earth gets, which is 1361 W/m².`],
    second: ($) => { const b = 5.670374e-8 * T_SUN ** 4 * (6.957e8 / ($.d * 1.495979e11)) ** 2; return { b, x: b / (5.670374e-8 * T_SUN ** 4 * (6.957e8 / 1.495979e11) ** 2) }; },
  }),
  base('15', '1.3', 'light-area', {
    title: 'The chain, backwards', level: 3,
    vars: { kind: choice(['giant', 'A red giant'], ['dwarf', 'A white dwarf'], ['blue', 'A blue star']), b: choice([2, '2'], [5, '5'], [8, '8']) },
    derive: ($) => ({ giant: { R: 40, T: 4000, e: -9 }, dwarf: { R: 0.012, T: 15000, e: -13 }, blue: { R: 4, T: 20000, e: -9 } })[$.kind],
    text: (T, $) => `${T.kind} has a radius of ${$.R} Suns and a surface at ${say($.T)} K. It brings ${T.b} × $10^{${$.e}}$ W to each square metre at Earth. The Sun’s surface is at ${SUN} K and it gives 3.828 × $10^{26}$ W. A light-year is 9.461 × $10^{15}$ m. Find the star’s total light in Suns, and how far away it is in light-years.`,
    parts: [
      ask('L', 'total light', 'Suns', ($) => luminosity($.T, $.R), [[($) => $.R * ($.T / SUN) ** 4, 'Area goes as the radius squared.'], [($) => $.R ** 2 * (SUN / $.T) ** 4, 'The temperature ratio is upside down.']]),
      ask('d', 'distance', 'light-years', ($) => Math.sqrt((luminosity($.T, $.R) * L_SUN) / (4 * Math.PI * $.b * 10 ** $.e)) / LY, [[($) => Math.sqrt((luminosity($.T, $.R) * L_SUN) / (Math.PI * $.b * 10 ** $.e)) / LY, 'The sphere has an area of 4πd², not πd².'], [($) => Math.sqrt((luminosity($.T, $.R) * L_SUN) / (4 * Math.PI * $.b * 10 ** $.e)), 'That is in metres.']], 0.04),
    ],
    hints: ['Radius and temperature give the total light: L = R²(T/5772)⁴.', 'Turn b = L/4πd² round for d.', 'Put L in watts before you use it with b.'],
    steps: ($) => { const L = luminosity($.T, $.R); return [String.raw`$L=${$.R}^2\times(${$.T}/${SUN})^4=${n3(L)}$ Suns $=${n3(L * L_SUN)}$ W`, String.raw`$d=\sqrt{\frac{L}{4\pi b}}=${n3(Math.sqrt((L * L_SUN) / (4 * Math.PI * $.b * 10 ** $.e)))}$ m`, String.raw`That is $${n3(Math.sqrt((L * L_SUN) / (4 * Math.PI * $.b * 10 ** $.e)) / LY)}$ light-years.`]; },
    // The star's own surface, shrunk by the square of the distance.
    second: ($) => { const d = $.R * 6.957e8 * Math.sqrt(flux($.T) / ($.b * 10 ** $.e)); return { d: d / LY, L: (4 * Math.PI * d * d * $.b * 10 ** $.e) / L_SUN }; },
  }),
  base('16', '1.3', 'light-area', {
    title: 'Two stars in one point of light', level: 3,
    vars: { pair: choice(['sirius', 'sirius'], ['giant', 'giant'], ['dwarfs', 'dwarfs']) },
    derive: ($) => ({ sirius: { R1: 1.71, T1: 9850, R2: 0.0081, T2: 25000 }, giant: { R1: 30, T1: 4500, R2: 3, T2: 11000 }, dwarfs: { R1: 0.9, T1: 5300, R2: 0.3, T2: 3300 } })[$.pair],
    text: (T, $) => `${{ sirius: 'Sirius', giant: 'A red giant with a hot partner', dwarfs: 'A pair of small stars' }[$.pair]} looks like one star and is two. The first has a radius of ${$.R1} Suns and a surface at ${say($.T1)} K. The second has a radius of ${$.R2} Suns and a surface at ${say($.T2, 4)} K. Take the Sun’s surface as ${SUN} K. How much light does each give, in Suns? What percentage of the total is from the second?`,
    parts: [
      ask('a', 'the first', 'Suns', ($) => luminosity($.T1, $.R1), [[($) => $.R1 * ($.T1 / SUN) ** 4, 'Square the radius.']]),
      ask('b', 'the second', 'Suns', ($) => luminosity($.T2, $.R2), [[($) => $.R2 * ($.T2 / SUN) ** 4, 'Square the radius.']]),
      ask('p', 'share of the second', '%', ($) => (100 * luminosity($.T2, $.R2)) / (luminosity($.T1, $.R1) + luminosity($.T2, $.R2)), [[($) => (100 * luminosity($.T1, $.R1)) / (luminosity($.T1, $.R1) + luminosity($.T2, $.R2)), 'That is the share of the first.']]),
    ],
    hints: ['Use L = R²(T/5772)⁴ for each.', 'The share is L₂ divided by the sum.'],
    steps: ($) => { const [a, b] = [luminosity($.T1, $.R1), luminosity($.T2, $.R2)]; return [String.raw`$L_1=${$.R1}^2(${$.T1}/${SUN})^4=${n3(a)}$ Suns`, String.raw`$L_2=${$.R2}^2(${$.T2}/${SUN})^4=${n3(b)}$ Suns`, String.raw`$\frac{${n3(b)}}{${n3(a + b)}}=${n3(b / (a + b))}$, or ${say((100 * b) / (a + b))}%`]; },
    second: ($) => { const one = (R, T) => (R ** 2 * planckIntegral(T)) / planckIntegral(T_SUN); const [a, b] = [one($.R1, $.T1), one($.R2, $.T2)]; return { a, b, p: 100 - (100 * a) / (a + b) }; },
  }),
  base('17', '1.1', 'wien', {
    title: 'Two photographs', kind: 'conceptual',
    vars: { more: choice(['blue', 'blue'], ['red', 'red']) },
    text: (T) => `You take two pictures of the same stars, one through a blue glass and one through a red glass. Beside a star like the Sun, one star is much stronger in the ${T.more} picture than in the other. What does this tell you?`,
    parts: [pick('a', 'the star', [
      ['hot', 'It is hotter than the Sun', 'A hot surface gives a larger share of its light as blue.'],
      ['cool', 'It is cooler than the Sun', 'A cool surface gives a larger share of its light as red.'],
      ['near', 'It is nearer than the Sun-like star', 'Being near makes a star brighter in both pictures by the same factor. Comparing the two cancels distance.'],
      ['big', 'It is larger than the Sun-like star', 'Size makes it brighter in both pictures by the same factor.'],
    ], ($) => ($.more === 'blue' ? 'hot' : 'cool'))],
    hints: ['Distance and size change both pictures in the same way.', 'What changes the share of blue light?'],
    steps: ($) => [`The ratio of the two pictures depends only on the color, and the color is set by the temperature. More ${$.more} means ${$.more === 'blue' ? 'hotter' : 'cooler'}. Astronomers measure thousands of stars at once this way.`],
  }),
  base('18', '1.3', 'light-area', {
    title: 'Same light, new size', level: 3,
    vars: { way: choice(['up', 'swells'], ['down', 'shrinks']), k: choice([2, 'twice'], [4, '4 times'], [25, '25 times']), T: choice([5000, '5000'], [6000, '6000'], [8000, '8000']) },
    derive: ($) => ({ r: $.way === 'up' ? $.k : 1 / $.k }),
    text: (T, $) => `A star’s surface is at ${T.T} K. It ${$.way === 'up' ? `swells to ${T.k} its radius` : `shrinks until its old radius is ${T.k} the new one`}, and its total light stays the same. What is the surface temperature now? At what wavelength does its light peak?`,
    parts: [
      ask('t', 'new temperature', 'K', ($) => $.T / Math.sqrt($.r), [[($) => $.T * Math.sqrt($.r), 'More area for the same light means a cooler surface.'], [($) => $.T / $.r, 'L goes as R²T⁴. So T goes as one over the square root of R.']]),
      ask('nm', 'new peak', 'nm', ($) => peakNm($.T / Math.sqrt($.r)), [[($) => peakNm($.T), 'That is the old peak.']]),
    ],
    hints: ['R²T⁴ stays the same.', 'So T goes as one over the square root of R. Then use Wien’s law.'],
    steps: ($) => [String.raw`$T_{\text{new}}=\frac{${$.T}}{\sqrt{${n3($.r)}}}=${n3($.T / Math.sqrt($.r))}$ K`, String.raw`$\lambda=\frac{2.898\times10^{6}}{${n3($.T / Math.sqrt($.r))}}=${n3(peakNm($.T / Math.sqrt($.r)))}$ nm`, $.way === 'up' ? 'It moves to the right on the H–R diagram, at the same height.' : 'It moves to the left on the H–R diagram, at the same height.'],
    second: ($) => { let [lo, hi] = [100, 1e6]; for (let i = 0; i < 70; i++) { const m = Math.sqrt(lo * hi); if ($.r ** 2 * flux(m) > flux($.T)) hi = m; else lo = m; } return { t: lo, nm: 1000 * peakBySearch(lo) }; },
  }),
  base('19', '1.2', 'stefan', {
    title: 'A star with patches', level: 2,
    vars: { kind: choice(['dark', 'dark spots'], ['bright', 'bright patches']), f: choice([10, '10'], [20, '20'], [30, '30']) },
    derive: ($) => ({ T: 4000, P: $.kind === 'dark' ? 3200 : 4600 }),
    text: (T, $) => `A star’s surface is at 4000 K. But ${T.f}% of it is covered with ${T.kind} at ${$.P} K. Compared with a star that has no patches, what percentage of the light does it give? What single temperature would give the same light?`,
    parts: [
      ask('p', 'light', '%', ($) => 100 - $.f + $.f * ($.P / 4000) ** 4, [[($) => 100 - $.f + ($.f * $.P) / 4000, 'Each patch gives light by the fourth power of its temperature.'], [($) => 100 * ($.P / 4000) ** 4, 'Only part of the surface is covered.']], 0.02),
      ask('t', 'one temperature', 'K', ($) => 4000 * (1 - $.f / 100 + ($.f / 100) * ($.P / 4000) ** 4) ** 0.25, [[($) => $.P, 'That is the temperature of the patches alone. Most of the surface is at 4000 K.']], 0.01),
    ],
    hints: ['Add the two kinds of surface: the clear share at 4000 K and the covered share.', 'For the single temperature, take the fourth root of the light.'],
    steps: ($) => { const q = 1 - $.f / 100 + ($.f / 100) * ($.P / 4000) ** 4; return [String.raw`$${n3(1 - $.f / 100)}+${$.f / 100}\times(${$.P}/4000)^4=${n3(q)}$, or ${n3(100 * q)}%`, String.raw`$T=4000\times${n3(q)}^{1/4}=${n3(4000 * q ** 0.25)}$ K. As the star turns, the patches come and go, and its light rises and falls.`]; },
    second: ($) => { const q = ((1 - $.f / 100) * flux(4000) + ($.f / 100) * flux($.P)) / flux(4000); let [lo, hi] = [2000, 6000]; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (planckIntegral(m) / planckIntegral(4000) > q) hi = m; else lo = m; } return { p: 100 * q, t: lo }; },
  }),
];
