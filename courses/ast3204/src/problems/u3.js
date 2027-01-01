/** Unit 3 bank: why a star shines, and for how long. `second` finds each number another way. */
import { YEAR, YIELD, coreByStructure, leak, lifetimeByCount } from '@flux/subjects/physics/stellar.js';
import { L_SUN } from '@flux/subjects/physics/starlight.js';
import { choice, inUnit, n3, num, pick, range } from './kit.js';

const base = inUnit('u3');
const C = 2.99792458e8;
/** As the notes and the problems give it. */
const SUN_LIFE = 10.5;
const core = ($) => (15 * $.M) / $.R;

export const U3 = [
  base('1', '4.1', 'thermostat', {
    title: 'Squeeze it', kind: 'conceptual',
    vars: { how: choice(['in', 'squeezed a little smaller'], ['out', 'stretched a little larger']) },
    text: (T) => `The Sun is ${T.how} and then let go. What happens next?`,
    parts: [pick('a', 'the Sun', [
      ['swell', 'Its fusion speeds up, and it swells back', 'Squeezed, the core is hotter and denser, so fusion makes more than the Sun loses. The extra pushes it out.'],
      ['shrink', 'Its fusion slows, and it shrinks back', 'Stretched, the core is cooler and thinner, so fusion makes less than the Sun loses. Gravity pulls it in.'],
      ['run', 'It keeps going the way it was pushed', 'Then no star could last. Fusion answers each change with a push the other way.'],
    ], ($) => ($.how === 'in' ? 'swell' : 'shrink'))],
    hints: ['What happens to the core’s temperature?', 'Then does fusion make more than the Sun loses, or less?'],
    steps: ($) => [$.how === 'in' ? 'Smaller means a hotter core. Fusion jumps, the star swells, the core cools, and it stops at the old size.' : 'Larger means a cooler core. Fusion fades, the star sinks, the core heats, and it stops at the old size.'],
  }),
  base('2', '4.1', 'thermostat', {
    title: 'How hot is the middle?', lab: 'balance',
    vars: { M: range(0.5, 12, 0.5, 'Suns'), R: range(0.6, 6, 0.2, 'Suns') },
    valid: ($) => $.M / $.R > 0.4 && $.M / $.R < 3 && $.M !== 1 && $.R !== 1,
    text: (T) => `The Sun’s core is at 15 million K. Another ball of gas has a mass of ${T.M} Suns and a radius of ${T.R} Suns. How hot is its core, in millions of kelvins?`,
    parts: [num('t', core, 'million K', { label: 'core temperature', traps: [[($) => (15 * $.R) / $.M, 'More mass makes it hotter, and more room makes it cooler.'], [($) => (15 * $.M) / $.R ** 3, 'That is how the density goes. The temperature goes as M/R.']] })],
    hints: ['The core has to hold up the weight above it.', 'Core temperature goes as mass over radius.'],
    steps: ($) => [String.raw`$15\times\frac{${$.M}}{${$.R}} = ${n3(core($))}$ million K`],
    sim: { scenario: 'sun', setup(s, $) { Object.assign(s, { logM: Math.log10($.M), logR: Math.log10($.R) }); }, read: (c) => ({ t: c.core }) },
    second: ($) => ({ t: (15 * coreByStructure($.M, $.R, 0.01)) / coreByStructure(1, 1, 0.01) }),
  }),
  base('3', '4.1', 'thermostat', {
    title: 'Losing heat, getting hotter', kind: 'conceptual', level: 2,
    text: () => 'A young star has no fusion yet. It gives off light, so it is losing energy. What happens to its core?',
    parts: [pick('a', 'the core', [
      ['hot', 'It gets hotter', 'Losing energy lets gravity win a little. The star shrinks, and a smaller ball of the same mass needs a hotter core.'],
      ['cool', 'It cools, like anything that loses energy', 'A cup of tea does. A star is held up by its own heat, so it shrinks when it loses some, and the fall heats it by more than it lost.'],
      ['same', 'It stays the same until fusion starts', 'It cannot. With no fusion the light must be paid for by shrinking.'],
    ], 'hot')],
    hints: ['With less heat, can the gas still hold up its own weight?', 'The star shrinks. Core temperature goes as M/R.'],
    steps: () => ['The star pays for its light by shrinking. M/R grows, so the core heats up. This goes on until fusion can pay instead. That is how a star switches on.'],
  }),
  base('4', '4.2', 'fuel', {
    title: 'What the Sun burns in a second', level: 2,
    vars: { L: choice([1, 'the same light as the Sun'], [2, '2 times the Sun’s light'], [5, '5 times the Sun’s light'], [25, '25 times the Sun’s light'], [100, '100 times the Sun’s light']) },
    text: (T) => `A star gives ${T.L}. The Sun gives 3.83 × $10^{26}$ W. Of the hydrogen that fuses, 0.71% of the mass turns into energy. How many kilograms of hydrogen does the star fuse each second?`,
    parts: [num('m', ($) => ($.L * L_SUN) / (YIELD * C ** 2), 'kg', { label: 'hydrogen each second', tol: 0.03, traps: [[($) => ($.L * L_SUN) / C ** 2, 'That is the mass that turns into light. It is 0.71% of the hydrogen used.'], [($) => ($.L * L_SUN) / (YIELD * C), 'The speed of light is squared.']] })],
    hints: ['E = mc² gives the mass that disappears each second.', 'That mass is 0.0071 of the hydrogen used. So divide by 0.0071.'],
    steps: ($) => [String.raw`Mass that becomes light: $\frac{${$.L}\times3.83\times10^{26}}{(3.00\times10^{8})^2} = ${n3(($.L * L_SUN) / C ** 2)}$ kg`, String.raw`Hydrogen used: divide by $0.0071$. That is $${n3(($.L * L_SUN) / (YIELD * C ** 2))}$ kg.`, ...($.L === 1 ? ['That is about 600 million tonnes, every second.'] : [])],
    // Count reactions: each makes one helium nucleus from four hydrogens.
    second: ($) => { const u = 1.66053907e-27; const each = (4 * 1.007825 - 4.00268) * u * C ** 2; return { m: (($.L * L_SUN) / each) * 4 * 1.007825 * u }; },
  }),
  base('5', '4.2', 'fuel', {
    title: 'If the Sun burned like coal', level: 2,
    vars: { e: choice([30, '30'], [24, '24'], [120, '120']) },
    text: (T) => `The Sun gives 3.83 × $10^{26}$ W and has a mass of 1.99 × $10^{30}$ kg. Suppose it were all fuel that gives ${T.e} million joules for each kilogram, as burning does. How many years would it last?`,
    parts: [num('t', ($) => ($.e * 1e6 * 1.98841e30) / L_SUN / YEAR, 'years', { label: 'time', tol: 0.03, traps: [[($) => ($.e * 1e6 * 1.98841e30) / L_SUN, 'That is in seconds. A year is 3.16 × 10⁷ s.']] })],
    hints: ['Total energy is mass × energy per kilogram.', 'Divide by the power for seconds, and by 3.16 × 10⁷ for years.'],
    steps: ($) => [String.raw`$E = ${$.e}\times10^{6}\times1.99\times10^{30} = ${n3($.e * 1e6 * 1.98841e30)}$ J`, String.raw`$t = E/L = ${n3(($.e * 1e6 * 1.98841e30) / L_SUN)}$ s, or ${n3(($.e * 1e6 * 1.98841e30) / L_SUN / YEAR)} years. Earth is 4.5 billion years old, so the Sun does not burn.`],
    second: ($) => { let [left, t] = [1.98841e30, 0]; const each = 1.98841e27; while (left > each / 2) { t += (each * $.e * 1e6) / L_SUN; left -= each; } return { t: t / YEAR }; },
  }),
  base('6', '4.3', 'lifetime', {
    title: 'How long will it last?',
    vars: { M: choice([0.5, '0.5'], [0.8, '0.8'], [1.5, '1.5'], [2, '2'], [3, '3'], [5, '5'], [10, '10'], [20, '20']) },
    text: (T) => `The Sun’s time on the main sequence is about ${SUN_LIFE} billion years. Light grows as mass to the power 3.5. How long does a star of ${T.M} Suns last, in billions of years?`,
    parts: [num('t', ($) => SUN_LIFE * $.M ** -2.5, 'billion years', { label: 'lifetime', tol: 0.03, traps: [[($) => SUN_LIFE * $.M ** -3.5, 'It also has more fuel. Multiply by the mass.'], [($) => SUN_LIFE * $.M ** 2.5, 'A heavier star lives a shorter life.'], [($) => SUN_LIFE * $.M, 'It spends its fuel faster too.']] })],
    hints: ['Life is fuel divided by spending.', 'Fuel goes as M and spending as M³·⁵, so life goes as M⁻²·⁵.'],
    steps: ($) => [String.raw`Fuel: $${$.M}$ times the Sun’s. Spending: $${$.M}^{3.5} = ${n3($.M ** 3.5)}$ times.`, String.raw`$t = 10.5\times\frac{${$.M}}{${n3($.M ** 3.5)}} = ${n3(SUN_LIFE * $.M ** -2.5)}$ billion years`],
    second: ($) => ({ t: (SUN_LIFE * lifetimeByCount($.M)) / lifetimeByCount(1) }),
  }),
  base('7', '4.3', 'lifetime', {
    title: 'More fuel, shorter life', kind: 'conceptual',
    text: () => 'A star of 10 Suns has ten times the Sun’s fuel. Why does it die first?',
    parts: [pick('a', 'the reason', [
      ['spend', 'It gives thousands of times the light, so it uses its fuel far faster', 'Ten times the fuel, spent about 3000 times as fast.'],
      ['cold', 'Its core is too cool to burn all of the fuel', 'Its core is hotter than the Sun’s. That is why it burns so fast.'],
      ['less', 'Large stars are not made of hydrogen', 'They have about the same mix as the Sun.'],
      ['blow', 'It explodes before it can use any', 'It explodes after its core has run out.'],
    ], 'spend')],
    hints: ['How long money lasts depends on more than how much you have.', 'How does light grow with mass?'],
    steps: () => [String.raw`$10^{3.5} = 3160$, and $10/3160$ is about $1/300$ of the Sun’s life. That is some 30 million years.`],
  }),
  base('8', '4.3', 'lifetime', {
    title: 'Date a cluster', level: 2,
    vars: { M: choice([1.1, '1.1'], [1.5, '1.5'], [2, '2'], [3, '3'], [4, '4'], [6, '6'], [9, '9']) },
    text: (T) => `In a cluster, the largest star still on the main sequence has a mass of ${T.M} Suns. Take the Sun’s life as ${SUN_LIFE} billion years, and life as mass to the power −2.5. How old is the cluster, in millions of years?`,
    parts: [num('t', ($) => 1000 * SUN_LIFE * $.M ** -2.5, 'million years', { label: 'age', tol: 0.03, traps: [[($) => SUN_LIFE * $.M ** -2.5, 'That is in billions of years.'], [($) => 1000 * SUN_LIFE * $.M ** -3.5, 'Life is fuel over spending. The power is −2.5.']] })],
    hints: ['All the stars formed together. Larger ones have already left.', 'So the age is the lifetime of the largest one left.'],
    steps: ($) => [String.raw`$t = 10{,}500\times${$.M}^{-2.5} = ${n3(1000 * SUN_LIFE * $.M ** -2.5)}$ million years`],
    second: ($) => ({ t: (1000 * SUN_LIFE * lifetimeByCount($.M)) / lifetimeByCount(1) }),
  }),
  base('9', '4.3', 'lifetime', {
    title: 'Who is left?', level: 2, lab: 'cluster',
    vars: { t: choice([20, '20 million'], [100, '100 million'], [625, '625 million'], [2000, '2 billion'], [5000, '5 billion']) },
    text: (T) => `A cluster is ${T.t} years old. Take the Sun’s life as ${SUN_LIFE} billion years, and life as mass to the power −2.5. What is the largest mass still on the main sequence, in Suns?`,
    parts: [num('M', ($) => (1000 * SUN_LIFE / $.t) ** 0.4, 'Suns', { label: 'largest mass', tol: 0.03, traps: [[($) => (1000 * SUN_LIFE) / $.t, 'Take the 2.5th root of that.'], [($) => ($.t / (1000 * SUN_LIFE)) ** 0.4, 'That is upside down. A young cluster still has heavy stars.']] })],
    hints: ['Find the mass whose life is just this long.', 'M = (10,500 ÷ age in millions of years) to the power 0.4.'],
    steps: ($) => [String.raw`$M^{-2.5} = \frac{${$.t}}{10{,}500}$, so $M = \left(\frac{10{,}500}{${$.t}}\right)^{0.4} = ${n3((1000 * SUN_LIFE / $.t) ** 0.4)}$ Suns`],
    sim: { scenario: 'm41', setup(s, $) { s.logAge = Math.log10($.t); }, read: (c) => ({ M: c.M }) },
    second: ($) => { let [lo, hi] = [0.1, 100]; for (let i = 0; i < 40; i++) { const m = Math.sqrt(lo * hi); if ((1000 * SUN_LIFE * leak(1) * m) / leak(m) > $.t) lo = m; else hi = m; } return { M: Math.sqrt(lo * hi) }; },
  }),
  base('10', '4.3', 'lifetime', {
    title: 'A cluster with no blue stars', kind: 'conceptual', level: 2,
    text: () => 'Two clusters each hold thousands of stars. One has bright blue stars. The other has red giants and no blue main-sequence stars. Which is older?',
    parts: [pick('a', 'the older one', [
      ['red', 'The one with no blue stars', 'Blue main-sequence stars are heavy and live only millions of years. Theirs have gone, so time has passed.'],
      ['blue', 'The one with blue stars', 'Blue stars are heavy and die young. If they are still here, the cluster is young.'],
      ['no', 'Color says nothing about age', 'For one star it says little. For a group born together it is a clock.'],
    ], 'red')],
    hints: ['Which stars leave the main sequence first?', 'What color are they while they are on it?'],
    steps: () => ['Stars leave from the top of the main sequence down, blue first. The point they have reached is the age.'],
  }),
];
