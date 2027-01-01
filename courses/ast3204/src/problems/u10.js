/** Bank for stars in pairs (Unit 9). `second` finds each number another way. */
import { afterTransfer, chirpMass, gapAt, lobe, lobeByVolume, pitch, timeBySteps, transferBySteps } from '@flux/subjects/physics/binaries.js';
import { ask, choice, inUnit, n3, pick, say } from './kit.js';

const base = inUnit('u10');
const { PI, sqrt, log10, cbrt } = Math;
const G = 6.6743e-11;
const MSUN = 1.98841e30;
const LSUN = 3.828e26;
const LIGHT = 299792458;
const YEAR = 3.15576e7;
const DAY = 86400;
const C12_NI56 = 1 - 55.942128 / 56; // share of mass lost when carbon becomes nickel-56

export const U10 = [
  base('1', '9.1', 'eclipses', {
    title: 'Two dips, two temperatures', level: 2,
    vars: { d1: choice([0.48, '48%'], [0.4, '40%'], [0.3, '30%']), k: choice([0.7, '0.7'], [0.5, '0.5'], [0.2, '0.2']), T1: choice([6000, '6,000'], [9000, '9,000'], [12000, '12,000']) },
    derive: ($) => ({ d2: Number(($.d1 * $.k).toFixed(3)) }),
    text: (T, $) => `A pair of stars has two dips in each turn. The deep one takes ${T.d1} of the light and the shallow one ${say(100 * $.d2)}%. The same area is hidden in both. How much light does a square metre of the cooler star give, compared with the hotter one? The hotter star is at ${T.T1} K. How hot is the cooler one?`,
    parts: [
      ask('f', 'light of a square metre', 'times', ($) => $.d2 / $.d1, [[($) => $.d1 / $.d2, 'The cooler star gives less. Turn the ratio over.']]),
      ask('T', 'cooler star', 'K', ($) => $.T1 * ($.d2 / $.d1) ** 0.25, [[($) => $.T1 * ($.d2 / $.d1), 'Light goes as T to the fourth. Take the fourth root.'], [($) => $.T1 * sqrt($.d2 / $.d1), 'That is the square root. Take the root of that once more.']]),
    ],
    hints: ['With the same area hidden, each dip shows how bright that star’s surface is.', 'The light of a square metre goes as T⁴.'],
    steps: ($) => [String.raw`$${$.d2}/${$.d1}=${n3($.d2 / $.d1)}$`, String.raw`$T=${$.T1}\times${n3($.d2 / $.d1)}^{1/4}=${n3($.T1 * ($.d2 / $.d1) ** 0.25)}$ K`, 'We never saw two stars. The dips told us.'],
    second: ($) => { let [lo, hi] = [100, $.T1]; for (let i = 0; i < 60; i++) { const t = (lo + hi) / 2; if ((t / $.T1) ** 4 * $.d1 < $.d2) lo = t; else hi = t; } return { f: (lo / $.T1) ** 4, T: lo }; },
  }),
  base('2', '9.1', 'eclipses', {
    title: 'Measure two stars with a clock', level: 3,
    vars: { v: choice([150, '150'], [200, '200'], [240, '240']), t1: choice([0.8, '0.8'], [1.5, '1.5']), t2: choice([3, '3.0'], [5, '5.0']) },
    text: (T) => `We see an orbit edge on. The small star crosses in front of the large one at ${T.v} km/s. The light takes ${T.t1} hours to fall, from first touch until the small star is all in front. From first touch until it begins to leave takes ${T.t2} hours. What are the radii of the small and the large star, in Suns? A Sun’s radius is 695,700 km.`,
    parts: [
      ask('a', 'small star', 'Suns', ($) => ($.v * $.t1 * 3600) / 2 / 695700, [[($) => ($.v * $.t1 * 3600) / 695700, 'That is its width. Halve it.'], [($) => ($.v * $.t1) / 2 / 695700, 'Put the time in seconds.']]),
      ask('b', 'large star', 'Suns', ($) => ($.v * $.t2 * 3600) / 2 / 695700, [[($) => ($.v * $.t2 * 3600) / 695700, 'That is its width. Halve it.'], [($) => ($.v * ($.t2 - $.t1) * 3600) / 2 / 695700, 'The front edge of the small star crosses the whole width in the longer time. Do not take the first time away.']]),
    ],
    hints: ['While the light falls, the small star moves by its own width.', 'From first touch until its front edge reaches the far side, it moves by the large star’s width.', 'Distance is speed times time, with the time in seconds.'],
    steps: ($) => [String.raw`Small: $\frac{${$.v}\times${$.t1}\times3600}{2}=${n3(($.v * $.t1 * 3600) / 2)}$ km, or ${say(($.v * $.t1 * 3600) / 2 / 695700)} Suns`, String.raw`Large: $\frac{${$.v}\times${$.t2}\times3600}{2}=${n3(($.v * $.t2 * 3600) / 2)}$ km, or ${say(($.v * $.t2 * 3600) / 2 / 695700)} Suns`, 'No other way of measuring a star’s size is as direct. It does not even need the distance.'],
    valid: ($) => $.t2 > 2.2 * $.t1,
    second: ($) => { let t = 0; let x = 0; const dt = 0.5; while (t < $.t1 * 3600) { x += $.v * dt; t += dt; } const a = x / 2 / 695700; while (t < $.t2 * 3600) { x += $.v * dt; t += dt; } return { a, b: x / 2 / 695700 }; },
  }),
  base('3', '9.1', 'eclipses', {
    title: 'Weigh them both', level: 3,
    vars: { who: choice(['algol', 'Algol'], ['dwarfs', 'a pair of red dwarfs'], ['hot', 'a pair of hot stars']) },
    derive: ($) => ({ algol: { days: 2.867, a: 13.3, r: 4.53 }, dwarfs: { days: 1.268, a: 3.76, r: 1.08 }, hot: { days: 5.2, a: 34, r: 1.4 } })[$.who],
    text: (T, $) => `In ${T.who}, one turn takes ${$.days} days and the stars are ${$.a} solar radii apart. The light one moves ${$.r} times as fast as the heavy one. One AU is 215 solar radii and a year is 365.25 days. What is the total mass, in Suns? What is the mass of the heavy star?`,
    parts: [
      ask('M', 'total mass', 'Suns', ($) => ($.a / 215) ** 3 / ($.days / 365.25) ** 2, [[($) => ($.a / 215) ** 2 / ($.days / 365.25) ** 3, 'The distance is cubed and the time is squared.'], [($) => ($.a / 215) ** 3 / ($.days / 365.25), 'The time is squared.']], 0.03),
      ask('m', 'heavy star', 'Suns', ($) => (($.a / 215) ** 3 / ($.days / 365.25) ** 2 * $.r) / (1 + $.r), [[($) => (($.a / 215) ** 3 / ($.days / 365.25) ** 2) / (1 + $.r), 'That is the light star.'], [($) => (($.a / 215) ** 3 / ($.days / 365.25) ** 2) / $.r, 'The masses are as r to 1. Divide by 1 + r.']], 0.03),
    ],
    hints: ['In AU, years and Suns, M = a³/P².', 'Both stars circle the balance point, so M₁v₁ = M₂v₂. The masses are as the speeds, the other way round.', 'Split the total into 1 + r shares.'],
    steps: ($) => { const M = ($.a / 215) ** 3 / ($.days / 365.25) ** 2; return [String.raw`$a=${$.a}/215=${n3($.a / 215)}$ AU, $P=${$.days}/365.25=${n3($.days / 365.25)}$ years`, String.raw`$M=\frac{${n3($.a / 215)}^3}{${n3($.days / 365.25)}^2}=${n3(M)}$ Suns`, String.raw`Heavy: $${n3(M)}\times\frac{${$.r}}{${n3(1 + $.r)}}=${n3((M * $.r) / (1 + $.r))}$ Suns. Light: ${say(M / (1 + $.r))}.`]; },
    second: ($) => { const w = (2 * PI) / ($.days * DAY); const M = ((w * w) * (($.a * 1.495978707e11) / 215) ** 3) / (G * MSUN); let [lo, hi] = [M / 2, M]; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (m / (M - m) < $.r) lo = m; else hi = m; } return { M, m: lo }; },
  }),
  base('4', '9.1', 'eclipses', {
    title: 'How many pairs will blink for us?', level: 2,
    vars: { R: choice([2, '2'], [3, '3'], [6, '6']), a: choice([10, '10'], [30, '30'], [215, '215']), N: choice([500, '500'], [2000, '2,000']) },
    text: (T) => `Two stars have radii that add up to ${T.R} Suns, and they are ${T.a} solar radii apart. Their orbit can lie at any angle. The chance that we see them hide each other is the sum of the radii over the distance. What is it, in percent? Of ${T.N} such pairs, how many blink for us?`,
    parts: [
      ask('p', 'chance', '%', ($) => (100 * $.R) / $.a, [[($) => $.R / $.a, 'That is a fraction. Multiply by 100.'], [($) => (100 * 2 * $.R) / $.a, 'The radii are already added up.']]),
      ask('n', 'pairs that blink', 'pairs', ($) => ($.N * $.R) / $.a, [[($) => (100 * $.N * $.R) / $.a, 'The chance is in percent. Divide by 100.']]),
    ],
    hints: ['Divide the sum of the radii by the distance.', 'Multiply the number of pairs by the chance.'],
    steps: ($) => [String.raw`$${$.R}/${$.a}=${n3($.R / $.a)}$, or ${say((100 * $.R) / $.a)}%`, String.raw`$${$.N}\times${n3($.R / $.a)}=${n3(($.N * $.R) / $.a)}$`, 'Close pairs are far more likely to blink. So the eclipsing pairs we know are mostly close ones.'],
    valid: ($) => $.R / $.a < 0.5,
    second: ($) => { let n = 0; const all = 400000; for (let i = 0; i < all; i++) if (Math.abs(-1 + (2 * (i + 0.5)) / all) * $.a < $.R) n += 1; return { p: (100 * n) / all, n: ($.N * n) / all }; },
  }),
  base('5', '9.1', 'eclipses', {
    title: 'Which star is in front?', kind: 'conceptual',
    vars: { dip: choice(['deep', 'the deeper dip'], ['shallow', 'the shallower dip']), big: choice(['cool', 'The cooler star is the larger one'], ['hot', 'The hotter star is the larger one']) },
    text: (T) => `Two stars circle each other, edge on. ${T.big}. Which star is in front during ${T.dip}?`,
    parts: [pick('a', 'in front', [
      ['cool', 'The cooler one', 'It covers hot surface, which gives the most light for its area.'],
      ['hot', 'The hotter one', 'It covers cool surface. The same area is hidden, and less light is lost.'],
      ['large', 'Always the larger one', 'The stars take turns. Size sets how much area is covered, and that is the same in both dips.'],
    ], ($) => ($.dip === 'deep' ? 'cool' : 'hot'))],
    hints: ['The area covered is the same in both dips: it is set by the smaller disc.', 'So only the brightness of the covered surface differs.'],
    steps: ($) => [$.dip === 'deep' ? 'The deeper dip comes when hot surface is covered. So the cooler star is in front.' : 'The shallower dip comes when cool surface is covered. So the hotter star is in front.'],
  }),
  base('6', '9.1', 'eclipses', {
    title: 'A dip in magnitudes', level: 2,
    vars: { m: choice([0.3, '0.30'], [0.5, '0.50'], [1.3, '1.30'], [2, '2.00']) },
    text: (T) => `At its faintest a pair of stars is ${T.m} magnitudes fainter than usual. Each magnitude fainter means the light falls by a factor of 2.512. What percentage of its light is left? If one star is then hidden entirely, how many times as much light does it give as the other?`,
    parts: [
      ask('l', 'light left', '%', ($) => 100 * 10 ** (-0.4 * $.m), [[($) => 100 - 100 * 10 ** (-0.4 * $.m), 'That is the part that is lost.'], [($) => 100 * (1 - 0.4 * $.m), 'Magnitudes multiply. Raise 2.512 to their power.']]),
      ask('r', 'hidden star against the other', 'times', ($) => 10 ** (0.4 * $.m) - 1, [[($) => 10 ** (0.4 * $.m), 'That compares both stars with the one left. Take away 1.']]),
    ],
    hints: ['Divide 100% by 2.512 raised to the number of magnitudes.', 'The light left is from the star in front. The light lost is from the hidden one.'],
    steps: ($) => { const l = 10 ** (-0.4 * $.m); return [String.raw`$1/2.512^{${$.m}}=${n3(l)}$, or ${say(100 * l)}%`, String.raw`Lost over left: $${n3(1 - l)}/${n3(l)}=${n3((1 - l) / l)}$`]; },
    second: ($) => { const l = 100 ** (-$.m / 5); return { l: 100 * l, r: (1 - l) / l }; },
  }),
  base('7', '9.2', 'spill', {
    title: 'How much room does it have?', lab: 'roche', level: 2,
    vars: { who: choice(['algol', 'Algol’s cooler star'], ['tcrb', 'the giant of T Coronae Borealis'], ['young', 'the heavier star of a young pair']) },
    derive: ($) => ({ algol: { M1: 0.7, M2: 3.17, a: 13.3, R: 3.48 }, tcrb: { M1: 0.93, M2: 1.35, a: 206, R: 69 }, young: { M1: 3, M2: 1.5, a: 15, R: 2.5 } })[$.who],
    text: (T, $) => `Take ${T.who}. Its mass is ${$.M1} Suns and the other’s is ${$.M2} Suns, and they are ${$.a} solar radii apart. Its own ground has a radius of a × 0.49q^⅔/(0.6q^⅔ + ln(1 + q^⅓)), with q its mass over the other’s. How large is that, in solar radii? The star’s radius is ${$.R} Suns. What percentage of its ground does it reach?`,
    parts: [
      ask('r', 'its ground', 'solar radii', ($) => $.a * lobe($.M1 / $.M2), [[($) => $.a * lobe($.M2 / $.M1), 'That is the other star’s ground. Turn q over.'], [($) => lobe($.M1 / $.M2), 'Multiply by the distance between the stars.']]),
      ask('p', 'it reaches', '%', ($) => (100 * $.R) / ($.a * lobe($.M1 / $.M2))),
    ],
    hints: ['Work out q first, then q^⅓. Its square is q^⅔.', 'Divide the star’s radius by the radius of its ground.'],
    steps: ($) => { const q = $.M1 / $.M2; const r = $.a * lobe(q); return [String.raw`$q=${n3(q)}$, $q^{1/3}=${n3(cbrt(q))}$, $q^{2/3}=${n3(cbrt(q) ** 2)}$`, String.raw`$\frac{0.49\times${n3(cbrt(q) ** 2)}}{0.6\times${n3(cbrt(q) ** 2)}+\ln(${n3(1 + cbrt(q))})}=${n3(lobe(q))}$, so its ground is ${say(r)} solar radii`, String.raw`$${$.R}/${n3(r)}$ is ${say((100 * $.R) / r)}%. ${$.R / r > 0.95 ? 'It fills its ground, or nearly so, and gas can cross.' : 'It is well inside.'}`]; },
    second: ($) => { const r = $.a * lobeByVolume($.M1 / $.M2, 40); return { r, p: (100 * $.R) / r }; },
    slack: 0.015,
  }),
  base('8', '9.2', 'spill', {
    title: 'The puzzle of Algol', kind: 'conceptual', level: 2,
    vars: { ask: choice(['puzzle', 'Why is that strange?'], ['answer', 'How did it come about?']) },
    text: (T) => `In Algol the star of 0.7 Suns has already swelled, and its partner of 3.2 Suns is still on the main sequence. ${T.ask}`,
    parts: [pick('a', 'the answer', [
      ['order', 'They were born together, and the heavier star should age first', 'Heavy stars burn out much sooner. Here the light one is ahead.'],
      ['swap', 'The star that is light now was once the heavy one. It swelled, and most of its gas went to its partner', 'It aged first because it was heavier. Then it gave its mass away.'],
      ['caught', 'The old star was caught later by the young one', 'Stars are so far apart that this hardly ever happens. And gas still flows between these two.'],
      ['slow', 'Light stars age faster than heavy ones', 'They age far more slowly. Their fuel lasts longer.'],
    ], ($) => ($.ask === 'puzzle' ? 'order' : 'swap'))],
    hints: ['How long does a star of 0.7 Suns stay on the main sequence?', 'Must a star have the mass today that it was born with?'],
    steps: ($) => [$.ask === 'puzzle' ? 'A star of 0.7 Suns stays on the main sequence for longer than the universe has existed. It should not be a giant yet.' : 'The pair swapped places. The heavier star swelled first, filled its ground and spilled until it was the lighter one.'],
  }),
  base('9', '9.2', 'spill', {
    title: 'The orbit answers', level: 3,
    vars: { pair: choice(['down', 'down'], ['even', 'even'], ['up', 'up']) },
    derive: ($) => ({ down: { M1: 3, M2: 1.5, dm: 0.5, a: 20, P: 4.88 }, even: { M1: 2, M2: 1, dm: 0.5, a: 15, P: 3.88 }, up: { M1: 1, M2: 3, dm: 0.5, a: 20, P: 5.18 } })[$.pair],
    text: (T, $) => `A star of ${$.M1 === 1 ? '1 Sun' : `${$.M1} Suns`} spills ${$.dm} Suns of gas onto a partner of ${$.M2 === 1 ? '1 Sun' : `${$.M2} Suns`}. Nothing leaves the pair, so a(M₁M₂)² stays the same. They were ${$.a} solar radii apart and turned once in ${$.P} days. How far apart are they now? How long is a turn now?`,
    parts: [
      ask('a', 'distance', 'solar radii', ($) => afterTransfer($.M1, $.M2, $.a, $.dm), [[($) => ($.a * ($.M1 * $.M2)) / (($.M1 - $.dm) * ($.M2 + $.dm)), 'The product of the masses is squared.'], [($) => $.a * ((($.M1 - $.dm) * ($.M2 + $.dm)) / ($.M1 * $.M2)) ** 2, 'Turn the ratio over: old product over new.']]),
      ask('P', 'one turn', 'days', ($) => $.P * (afterTransfer($.M1, $.M2, $.a, $.dm) / $.a) ** 1.5, [[($) => $.P * (afterTransfer($.M1, $.M2, $.a, $.dm) / $.a), 'The time goes as the distance to the power 1.5.']], 0.03),
    ],
    hints: ['Work out the product of the masses before and after.', 'The distance changes by (old product/new product)².', 'The total mass is the same, so P goes as a to the power 1.5.'],
    steps: ($) => { const [o, n] = [$.M1 * $.M2, ($.M1 - $.dm) * ($.M2 + $.dm)]; const a = $.a * (o / n) ** 2; return [String.raw`Products: ${n3(o)} before, ${n3(n)} after`, String.raw`$a=${$.a}\times(${n3(o)}/${n3(n)})^2=${n3(a)}$ solar radii`, String.raw`$P=${$.P}\times(${n3(a)}/${$.a})^{1.5}=${n3($.P * (a / $.a) ** 1.5)}$ days`, a < $.a ? 'The heavier star gave, and the orbit shrank. That makes it spill faster.' : 'The lighter star gave, and the orbit grew. That slows the spill.']; },
    second: ($) => { const a = transferBySteps($.M1, $.M2, $.a, $.dm); return { a, P: 365.25 * sqrt((a / 215.032) ** 3 / ($.M1 + $.M2)) * ($.P / (365.25 * sqrt(($.a / 215.032) ** 3 / ($.M1 + $.M2)))) }; },
  }),
  base('10', '9.2', 'spill', {
    title: 'Fast or slow?', kind: 'conceptual', level: 2,
    vars: { give: choice(['heavy', 'heavier'], ['light', 'lighter']) },
    text: (T) => `Gas flows from the ${T.give} star of a close pair to the other one. None is lost. What happens to the flow?`,
    parts: [pick('a', 'the flow', [
      ['run', 'It feeds itself. The stars draw closer, the giver’s ground shrinks, and more spills', 'Most of the star can cross in a short time.'],
      ['calm', 'It stays gentle. The stars move apart, the giver’s ground grows, and gas crosses only as fast as the star swells', 'This is the state we see most often, because it lasts long.'],
      ['stop', 'It stops at once', 'The giver is still swelling. Something must drive the gas across.'],
      ['back', 'It turns round and flows back', 'The receiving star is well inside its own ground. Its gas stays.'],
    ], ($) => ($.give === 'heavy' ? 'run' : 'calm'))],
    hints: ['Which star sits nearer the centre of the orbit?', 'a(M₁M₂)² stays the same, and the product is largest when the masses are equal.'],
    steps: ($) => [$.give === 'heavy' ? 'As the masses become more equal, their product grows, so the distance falls. The ground shrinks with it.' : 'As the masses become less equal, their product falls, so the distance grows. The ground grows with it.'],
  }),
  base('11', '9.2', 'spill', {
    title: 'Light from falling gas', level: 3,
    vars: { who: choice(['ns', 'a neutron star'], ['wd', 'a white dwarf'], ['sun', 'a star like the Sun']), rate: choice([1e-9, 'a billionth'], [1e-8, 'a hundred-millionth']) },
    derive: ($) => ({ ns: { M: 1.4, R: 12 }, wd: { M: 1, R: 5700 }, sun: { M: 1, R: 695700 } })[$.who],
    text: (T, $) => `Gas falls onto ${T.who} of ${$.M === 1 ? '1 Sun' : `${$.M} Suns`}, ${say($.R)} km in radius. Each kilogram sets free GM/R. How many joules is that? If ${T.rate} of a Sun falls in each year, how many Suns of light come out? G = 6.674 × $10^{-11}$ N·m²/kg². The Sun has 1.988 × $10^{30}$ kg and gives 3.828 × $10^{26}$ W. A year is 3.156 × $10^{7}$ s.`,
    parts: [
      ask('e', 'energy of a kilogram', 'J', ($) => (G * $.M * MSUN) / ($.R * 1000), [[($) => (G * $.M * MSUN) / $.R, 'Put the radius in metres.'], [($) => (G * $.M * MSUN) / ($.R * 1000) ** 2, 'That is gravity at the surface. Divide by R once.']]),
      ask('L', 'light', 'Suns', ($) => ((G * $.M * MSUN) / ($.R * 1000)) * (($.rate * MSUN) / YEAR) / LSUN, [[($) => ((G * $.M * MSUN) / ($.R * 1000)) * ($.rate * MSUN) / LSUN, 'Divide by the seconds in a year.']]),
    ],
    hints: ['GM/R in SI units gives joules for each kilogram.', 'Turn the yearly mass into kilograms a second, then multiply.'],
    steps: ($) => { const e = (G * $.M * MSUN) / ($.R * 1000); const m = ($.rate * MSUN) / YEAR; return [String.raw`$\frac{GM}{R}=${n3(e)}$ J. Hydrogen fusion gives $6.4\times10^{14}$ J.`, String.raw`$${n3(m)}$ kg fall in each second`, String.raw`$${n3(e * m)}$ W, or ${say((e * m) / LSUN)} Suns`, $.who === 'ns' ? 'Falling onto a neutron star pays far better than fusion. The gas is so hot that it shines in X-rays.' : 'The smaller the star, the more the fall pays.']; },
    second: ($) => { const gm = G * $.M * MSUN; const R = $.R * 1000; let e = 0; const n = 2000; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; const r = R / u; e += (gm / r ** 2) * ((R / (u * u)) / n); } return { e, L: (e * $.rate * MSUN) / (365.25 * DAY) / LSUN }; },
  }),
  base('12', '9.3', 'again', {
    title: 'What a nova burns', level: 2,
    vars: { m: choice([1e-6, 'a millionth'], [1e-5, 'a hundred-thousandth'], [1e-4, 'a ten-thousandth']), rate: choice([1e-8, 'a hundred-millionth'], [1e-9, 'a billionth']) },
    text: (T) => `A white dwarf gathers ${T.rate} of a Sun of gas each year from its partner. When it has ${T.m} of a Sun, the skin of gas lights and blows off. How many years does it gather? If a tenth of the gas fuses, at 4.5 × $10^{14}$ J from each kilogram of this mix, how many years of the Sun’s light is the blast worth? The Sun has 1.988 × $10^{30}$ kg and gives 3.828 × $10^{26}$ W. A year is 3.156 × $10^{7}$ s.`,
    parts: [
      ask('t', 'time between blasts', 'years', ($) => $.m / $.rate, [[($) => $.rate / $.m, 'Turn it over: the mass over the yearly gain.']]),
      ask('E', 'years of sunlight', 'years', ($) => (0.1 * $.m * MSUN * 4.5e14) / LSUN / YEAR, [[($) => ($.m * MSUN * 4.5e14) / LSUN / YEAR, 'Only a tenth of the gas fuses.'], [($) => (0.1 * $.m * MSUN * 4.5e14) / LSUN, 'That is in seconds.']]),
    ],
    hints: ['Divide the mass it needs by the mass it gains each year.', 'Energy is a tenth of the mass times the yield. Divide by the Sun’s power.'],
    steps: ($) => { const E = 0.1 * $.m * MSUN * 4.5e14; return [String.raw`$${n3($.m)}/${n3($.rate)}=${n3($.m / $.rate)}$ years`, String.raw`$E=0.1\times${n3($.m * MSUN)}\times4.5\times10^{14}=${n3(E)}$ J`, String.raw`$\frac{${n3(E)}}{3.828\times10^{26}\times3.156\times10^{7}}=${n3(E / LSUN / YEAR)}$ years of sunlight. A nova gives much of it in some weeks.`, 'The white dwarf survives, and it begins to gather again.']; },
    second: ($) => { let t = 0; let m = 0; const step = $.m / 1000; while (m < $.m - step / 2) { m += step; t += step / $.rate; } return { t, E: (0.1 * m * 4.5e14) / (LSUN * 365.25 * DAY) * MSUN }; },
  }),
  base('13', '9.3', 'again', {
    title: 'Nova or supernova?', kind: 'conceptual',
    vars: { kind: choice(['nova', 'T Coronae Borealis flared in 1866 and again in 1946'], ['ia', 'A star flares once, outshines its galaxy and leaves no star behind. Its spectrum shows no hydrogen']) },
    text: (T) => `${T.kind}. What happened?`,
    parts: [pick('a', 'the cause', [
      ['skin', 'A skin of hydrogen on a white dwarf fused and blew off. The white dwarf survived', 'So it can gather gas and flare again. This is a nova.'],
      ['whole', 'The carbon inside a white dwarf lit, and the whole star blew apart', 'Nothing is left to do it twice. This is a Type Ia supernova. White dwarfs have almost no hydrogen.'],
      ['core', 'The iron core of a heavy star fell in', 'That leaves a neutron star or a black hole, and most of these show hydrogen from the star’s outer layers.'],
      ['hit', 'Two ordinary stars ran into each other', 'Stars hardly ever meet, and this would not come back after 80 years.'],
    ], ($) => ($.kind === 'nova' ? 'skin' : 'whole'))],
    hints: ['Could it happen twice to the same star?', 'What is a white dwarf made of, and what falls onto it?'],
    steps: ($) => [$.kind === 'nova' ? 'It came back, so the star was still there. Only the skin of gas was lost.' : 'No star is left and there is no hydrogen. A white dwarf of carbon and oxygen was used up.'],
  }),
  base('14', '9.3', 'again', {
    title: 'A lamp for far galaxies', level: 2,
    vars: { m: choice([12, '12.0'], [15, '15.0'], [18, '18.0'], [20, '20.0']) },
    text: (T) => `At its brightest a Type Ia supernova has a true magnitude of about −19.3. One is seen at magnitude ${T.m}, with no dust in the way. How far away is it, in millions of parsecs? Use d = $10^{(m-M)/5+1}$ parsecs. How many millions of years has its light travelled? One parsec is 3.262 light-years.`,
    parts: [
      ask('d', 'distance', 'million parsecs', ($) => 10 ** (($.m + 19.3) / 5 + 1) / 1e6, [[($) => 10 ** (($.m + 19.3) / 5) / 1e6, 'The rule compares with 10 parsecs. Add 1 in the power.'], [($) => 10 ** (($.m + 19.3) / 5 + 1), 'That is in parsecs.']]),
      ask('t', 'light’s journey', 'million years', ($) => (3.2616 * 10 ** (($.m + 19.3) / 5 + 1)) / 1e6, [[($) => 10 ** (($.m + 19.3) / 5 + 1) / 1e6 / 3.2616, 'There are 3.262 light-years in each parsec. Multiply.']]),
    ],
    hints: ['Taking away −19.3 adds 19.3.', 'A light-year is how far light goes in a year.'],
    steps: ($) => { const d = 10 ** (($.m + 19.3) / 5 + 1); return [String.raw`$\frac{${$.m}+19.3}{5}+1=${n3(($.m + 19.3) / 5 + 1)}$`, String.raw`$10^{${n3(($.m + 19.3) / 5 + 1)}}=${n3(d)}$ parsecs, or ${say(d / 1e6)} million`, String.raw`$${n3(d / 1e6)}\times3.262=${n3((d * 3.2616) / 1e6)}$ million years`]; },
    second: ($) => { const d = (10 * sqrt(10 ** (0.4 * ($.m + 19.3)))) / 1e6; return { d, t: ((d * 648000) / PI) * 1.495978707e11 / (LIGHT * YEAR) }; },
  }),
  base('15', '9.3', 'again', {
    title: 'Blow a star apart', level: 3,
    vars: { m: choice([0.7, '0.7'], [0.8, '0.8'], [0.9, '0.9']) },
    text: (T) => `A white dwarf of 1.4 Suns blows up. Of it, ${T.m} Suns of carbon and oxygen turn into nickel and its like. That changes 0.103% of their mass into energy. How many joules is that? Gravity holds the star together with 5 × $10^{43}$ J. The rest of the energy flings out all 1.4 Suns. How fast do they fly, on average, in km/s? The Sun has 1.988 × $10^{30}$ kg and light travels at 2.998 × $10^{8}$ m/s.`,
    parts: [
      ask('E', 'energy', 'J', ($) => C12_NI56 * $.m * MSUN * LIGHT ** 2, [[($) => $.m * MSUN * LIGHT ** 2, 'Only 0.103% of the mass turns into energy.'], [($) => 0.103 * $.m * MSUN * LIGHT ** 2, 'The share is in percent. Divide by 100.']]),
      ask('v', 'speed', 'km/s', ($) => sqrt((2 * (C12_NI56 * $.m * MSUN * LIGHT ** 2 - 5e43)) / (1.4 * MSUN)) / 1000, [[($) => sqrt((2 * C12_NI56 * $.m * MSUN * LIGHT ** 2) / (1.4 * MSUN)) / 1000, 'First pay for pulling the star apart.'], [($) => sqrt((C12_NI56 * $.m * MSUN * LIGHT ** 2 - 5e43) / (1.4 * MSUN)) / 1000, 'The energy of motion is ½mv². Do not lose the 2.']], 0.03),
    ],
    hints: ['E = Δm c², with Δm = 0.00103 of the mass that fuses.', 'Take away the 5 × 10⁴³ J.', 'What is left is ½mv² for 1.4 Suns.'],
    steps: ($) => { const E = C12_NI56 * $.m * MSUN * LIGHT ** 2; return [String.raw`$E=0.00103\times${$.m}\times1.988\times10^{30}\times c^2=${n3(E)}$ J`, String.raw`Left over: $${n3(E - 5e43)}$ J`, String.raw`$v=\sqrt{\frac{2\times${n3(E - 5e43)}}{1.4\times1.988\times10^{30}}}=${n3(sqrt((2 * (E - 5e43)) / (1.4 * MSUN)))}$ m/s, or ${say(sqrt((2 * (E - 5e43)) / (1.4 * MSUN)) / 1000)} km/s`, 'That is over 2% of the speed of light. Every bit of the star leaves.']; },
    second: ($) => { const each = (56 - 55.942128) * 931.494 * 1.602176634e-13; const E = (($.m * MSUN) / (56 * 1.66053907e-27)) * each; let [lo, hi] = [0, 3e7]; for (let i = 0; i < 60; i++) { const v = (lo + hi) / 2; if (0.7 * MSUN * v * v < E - 5e43) lo = v; else hi = v; } return { E, v: lo / 1000 }; },
  }),
  base('16', '9.4', 'waves', {
    title: 'From a pitch to a distance', level: 2,
    vars: { pair: choice(['holes', 'Two black holes'], ['stars', 'Two neutron stars'], ['mixed', 'A black hole and a neutron star']), f: choice([30, '30'], [50, '50'], [60, '60']) },
    derive: ($) => ({ M: { holes: 66, stars: 2.7, mixed: 11.4 }[$.pair] }),
    text: (T, $) => `${T.pair} with a total mass of ${$.M} Suns send out waves at ${T.f} Hz. The waves come twice in each turn. How many milliseconds does one turn take? How far apart are they, in km? Use a³ = GMP²/4π², with G = 6.674 × $10^{-11}$ N·m²/kg² and a Sun’s mass of 1.988 × $10^{30}$ kg.`,
    parts: [
      ask('P', 'one turn', 'ms', ($) => 2000 / $.f, [[($) => 1000 / $.f, 'That is the time between waves. Two waves make one turn.']]),
      ask('a', 'distance apart', 'km', ($) => gapAt($.M, $.f), [[($) => gapAt($.M, 2 * $.f), 'Use the time of a whole turn, not of one wave.'], [($) => gapAt($.M, $.f) * 1000, 'That is in metres.']]),
    ],
    hints: ['One turn takes two waves: 2/f.', 'Put P in seconds, and take the cube root at the end.'],
    steps: ($) => [String.raw`$P=2/${$.f}=${n3(2 / $.f)}$ s, or ${say(2000 / $.f)} ms`, String.raw`$a=\sqrt[3]{\frac{GMP^2}{4\pi^2}}=${n3(gapAt($.M, $.f) * 1000)}$ m, or ${say(gapAt($.M, $.f))} km`, 'A whole star’s mass, and more, circles in a space the size of a country, many times a second.'],
    second: ($) => { const w = PI * $.f; let [lo, hi] = [1, 1e5]; for (let i = 0; i < 60; i++) { const a = (lo + hi) / 2; if ((G * $.M * MSUN) / (a * 1000) ** 2 > w * w * a * 1000) lo = a; else hi = a; } return { P: (2 * PI * 1000) / w, a: lo }; },
  }),
  base('17', '9.4', 'waves', {
    title: 'The chirp of a pair', lab: 'chirp', level: 3,
    vars: { pair: choice(['stars', 'stars'], ['holes', 'holes'], ['mixed', 'mixed']) },
    derive: ($) => ({ stars: { M1: 1.46, M2: 1.27, t: 10 }, holes: { M1: 36, M2: 30, t: 0.5 }, mixed: { M1: 10, M2: 1.4, t: 5 } })[$.pair],
    text: (T, $) => `Two dead stars of ${$.M1} and ${$.M2} Suns circle each other. Their chirp mass is (M₁M₂)^⅗/(M₁ + M₂)^⅕. What is it, in Suns? With ${$.t} seconds left, the pitch is f = (1/π)(5/256t)^⅜(ℳ × 4.925 × $10^{-6}$ s)^(−⅝), with ℳ in Suns. What is the pitch, in Hz?`,
    parts: [
      ask('m', 'chirp mass', 'Suns', ($) => chirpMass($.M1, $.M2), [[($) => ($.M1 + $.M2) / 2, 'That is the average. Follow the rule with its powers.'], [($) => ($.M1 * $.M2) / ($.M1 + $.M2), 'The powers are 3/5 and 1/5.']]),
      ask('f', 'pitch', 'Hz', ($) => pitch($.M1, $.M2, $.t), [[($) => PI * pitch($.M1, $.M2, $.t), 'Divide by π.'], [($) => pitch($.M1, $.M2, $.t) / 2, 'That is how often they turn. The waves come twice as often.']], 0.03),
    ],
    hints: ['Raise the product to 0.6 and the sum to 0.2, then divide.', 'Work out the two brackets one at a time. The second has a negative power.'],
    steps: ($) => { const m = chirpMass($.M1, $.M2); return [String.raw`$\mathcal M=\frac{${n3($.M1 * $.M2)}^{0.6}}{${n3($.M1 + $.M2)}^{0.2}}=${n3(m)}$ Suns`, String.raw`$(5/${n3(256 * $.t)})^{3/8}=${n3((5 / (256 * $.t)) ** 0.375)}$`, String.raw`$(${n3(m * 4.925e-6)})^{-5/8}=${n3((m * 4.92549e-6) ** -0.625)}$`, String.raw`$f=\frac{1}{\pi}\times${n3((5 / (256 * $.t)) ** 0.375)}\times${n3((m * 4.92549e-6) ** -0.625)}=${n3(pitch($.M1, $.M2, $.t))}$ Hz`]; },
    sim: { scenario: 'stars', setup(s, $) { Object.assign(s, { M1: $.M1, M2: $.M2, logLeft: log10($.t), anim: false }); }, read: (c) => ({ m: c.pace, f: c.f }) },
    second: ($) => { let [lo, hi] = [1, 3000]; for (let i = 0; i < 60; i++) { const f = sqrt(lo * hi); if (timeBySteps($.M1, $.M2, gapAt($.M1 + $.M2, f), 800) > $.t) lo = f; else hi = f; } const M = $.M1 + $.M2; const r = ($.M1 * $.M2) / M; return { f: lo, m: r ** 0.6 * M ** 0.4 }; },
  }),
  base('18', '9.4', 'waves', {
    title: 'What the chirp tells', kind: 'conceptual', level: 2,
    vars: { ask: choice(['mass', 'How do we learn how heavy the two are?'], ['dist', 'How do we learn how far away they are?']) },
    text: (T) => `A detector catches a chirp: a wave whose pitch and strength climb for a moment and stop. ${T.ask}`,
    parts: [pick('a', 'the clue', [
      ['climb', 'From how fast the pitch climbs', 'Heavy pairs lose energy faster, so they sweep through the pitches faster.'],
      ['loud', 'From how strong the waves are here, compared with how strong they must be at the source', 'The climb gives the mass, and the mass gives the true strength. Waves weaken with distance.'],
      ['color', 'From the color of their light', 'Black holes give none, and the waves are not light.'],
      ['time', 'From how late the waves arrive', 'We do not know when they set out.'],
    ], ($) => ($.ask === 'mass' ? 'climb' : 'loud'))],
    hints: ['Which pair spirals in faster, a heavy one or a light one?', 'It works like a Cepheid: first the true strength, then the distance.'],
    steps: ($) => [$.ask === 'mass' ? 'The pace of the chirp depends on one mix of the masses, the chirp mass. So the pace gives it.' : 'Once the masses are known, so is the true strength of the waves. How weak they are here gives the distance. No ladder of other distances is needed.'],
  }),
  base('19', '9.4', 'waves', {
    title: 'A clock that runs fast', level: 3,
    vars: { y: choice([10, '10'], [20, '20'], [30, '30']) },
    text: (T) => `The Hulse–Taylor pulsar circles its partner in 7.752 hours. Each year that time shrinks by 76.5 microseconds, because the pair sends out gravitational waves. By how many microseconds has one turn shrunk after ${T.y} years? After that time, how many seconds ahead of a steady clock is the pair? It is ½ × (shrinking rate ÷ turn time) × (elapsed time)², all in seconds, with the rate in seconds per second. A year is 3.156 × $10^{7}$ s.`,
    parts: [
      ask('d', 'one turn is shorter by', 'microseconds', ($) => 76.5 * $.y, [[() => 76.5, 'That is for one year.']]),
      ask('s', 'ahead by', 's', ($) => 0.5 * (76.5e-6 / YEAR / (7.752 * 3600)) * ($.y * YEAR) ** 2, [[($) => (76.5e-6 / YEAR / (7.752 * 3600)) * ($.y * YEAR) ** 2, 'The gain builds up from zero. Keep the ½.'], [($) => 76.5e-6 * $.y, 'That is the change in one turn. The gains of all the turns add up.']], 0.03),
    ],
    hints: ['Multiply the yearly change by the years.', 'The rate is 76.5 × 10⁻⁶ s in each 3.156 × 10⁷ s.', 'Put the turn time in seconds: 7.752 × 3600.'],
    steps: ($) => { const r = 76.5e-6 / YEAR; return [String.raw`$76.5\times${$.y}=${n3(76.5 * $.y)}$ microseconds`, String.raw`Rate: $76.5\times10^{-6}/3.156\times10^{7}=${n3(r)}$`, String.raw`$\tfrac12\times\frac{${n3(r)}}{27907}\times(${n3($.y * YEAR)})^2=${n3(0.5 * (r / 27907) * ($.y * YEAR) ** 2)}$ s`, 'A tiny change adds up over thousands of turns until anyone can measure it. It matches Einstein’s theory. This was the first sign that gravitational waves are real.']; },
    second: ($) => { let P = 7.752 * 3600; const P0 = P; let t = 0; let n = 0; const r = 76.5e-6 / YEAR; while (t < $.y * YEAR) { t += P; P -= r * P; n += 1; } return { d: (P0 - P) * 1e6, s: n * P0 - t }; },
    slack: 0.02,
  }),
  base('20', '9.4', 'waves', {
    title: 'Three Suns of ripples', level: 2,
    vars: { m: choice([1, '1 Sun'], [3, '3 Suns'], [5, '5 Suns']), h: choice([1e-21, '1 × 10⁻²¹'], [5e-22, '5 × 10⁻²²']) },
    text: (T) => `Two black holes merge, and ${T.m} of mass goes out as gravitational waves. How many joules is that? Here the waves stretch every length by a share of ${T.h}. By how many attometres does an arm 4 km long change? An attometre is $10^{-18}$ m. The Sun has 1.988 × $10^{30}$ kg and light travels at 2.998 × $10^{8}$ m/s.`,
    parts: [
      ask('E', 'energy', 'J', ($) => $.m * MSUN * LIGHT ** 2, [[($) => $.m * MSUN * LIGHT, 'The speed of light is squared.']]),
      ask('x', 'change in length', 'attometres', ($) => $.h * 4e21, [[($) => $.h * 4e18, 'Put the arm in metres.']]),
    ],
    hints: ['E = mc².', 'Multiply the share by the length of the arm.'],
    steps: ($) => [String.raw`$E=${$.m}\times1.988\times10^{30}\times(2.998\times10^{8})^2=${n3($.m * MSUN * LIGHT ** 2)}$ J. The Sun gives about $1.3\times10^{44}$ J in its whole life.`, String.raw`$${n3($.h)}\times4000=${n3($.h * 4000)}$ m, or ${say($.h * 4e21)} attometres`, 'A proton is about 10⁻¹⁵ m across. The detectors measure about a thousandth of that.'],
    second: ($) => ({ E: (($.m * MSUN) / 1.66053907e-27) * 931.494 * 1.602176634e-13, x: ($.h * 4e6) / 1e-15 }),
  }),
  base('21', '9.1', 'eclipses', {
    title: 'The shape of a dip', kind: 'conceptual', level: 2,
    vars: { shape: choice(['flat', 'The dip has a flat bottom that lasts an hour'], ['sharp', 'The dip comes to a point, with no flat bottom']) },
    text: (T) => `${T.shape}. The two stars differ in size. What does the shape say?`,
    parts: [pick('a', 'it says', [
      ['full', 'The smaller disc is wholly in front of the larger one, or wholly behind it, for that time', 'While it crosses, the covered area stays the same, so the light does too.'],
      ['part', 'The discs only overlap in part, even at the middle', 'The covered area grows until the middle and then shrinks at once. The orbit is tipped a little.'],
      ['cool', 'One star is much cooler', 'That sets how deep the dip is, not its shape.'],
      ['slow', 'The stars stop for a while', 'They keep moving all the time.'],
    ], ($) => ($.shape === 'flat' ? 'full' : 'part'))],
    hints: ['How does the covered area change while the small disc crosses the large one?', 'Try the tilt slider in the lab.'],
    steps: ($) => [$.shape === 'flat' ? 'The covered area is constant while the small disc is all inside the outline of the large one.' : 'The small disc never gets all the way in. The covered area is always changing, so the bottom is a point.'],
  }),
];
