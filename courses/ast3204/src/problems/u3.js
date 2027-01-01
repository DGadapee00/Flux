/** Unit 3 bank: why a star shines, and for how long. `second` finds each number another way. */
import { YEAR, YIELD, coreByStructure, leak, lifetimeByCount } from '@flux/subjects/physics/stellar.js';
import { L_SUN } from '@flux/subjects/physics/starlight.js';
import { ask, choice, inUnit, n3, num, pick, range, say } from './kit.js';

const base = inUnit('u3');
const C = 2.99792458e8;
const MSUN = 1.98841e30;
const G = 6.6743e-11;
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
    vars: { fuel: choice(['coal', 'coal'], ['wood', 'dry wood'], ['gas', 'hydrogen gas, with oxygen supplied free']) },
    derive: ($) => ({ e: { coal: 30, wood: 16, gas: 120 }[$.fuel] }),
    text: (T, $) => `The Sun gives 3.83 × $10^{26}$ W and has a mass of 1.99 × $10^{30}$ kg. Suppose it were all ${T.fuel}, which gives ${$.e} million joules for each kilogram when it burns. How many years would it last?`,
    parts: [num('t', ($) => ($.e * 1e6 * 1.98841e30) / L_SUN / YEAR, 'years', { label: 'time', tol: 0.03, traps: [[($) => ($.e * 1e6 * 1.98841e30) / L_SUN, 'That is in seconds. A year is 3.16 × 10⁷ s.'], [($) => (1e6 * $.e * 1.98841e30) / L_SUN / 86400, 'That is in days.']] })],
    hints: ['Total energy is mass × energy per kilogram.', 'Divide by the power for seconds, and by 3.16 × 10⁷ for years.'],
    steps: ($) => [String.raw`$E = ${$.e}\times10^{6}\times1.99\times10^{30} = ${n3($.e * 1e6 * 1.98841e30)}$ J`, String.raw`$t = E/L = ${n3(($.e * 1e6 * 1.98841e30) / L_SUN)}$ s, or ${n3(($.e * 1e6 * 1.98841e30) / L_SUN / YEAR)} years. Earth is 4.5 billion years old, so the Sun does not burn.`],
    second: ($) => { let [left, t] = [1.98841e30, 0]; const each = 1.98841e27; while (left > each / 2) { t += (each * $.e * 1e6) / L_SUN; left -= each; } return { t: t / YEAR }; },
  }),
  base('6', '4.3', 'lifetime', {
    title: 'How long will it last?',
    vars: { M: choice([0.5, '0.5'], [0.8, '0.8'], [1.5, '1.5'], [2, '2'], [3, '3'], [5, '5'], [10, '10'], [20, '20']), give: choice(['mass', 'mass'], ['light', 'light']) },
    text: (T, $) => `The Sun’s time on the main sequence is about ${SUN_LIFE} billion years. Light grows as mass to the power 3.5. How long does a star ${$.give === 'mass' ? `of ${T.M} Suns` : `that gives ${say($.M ** 3.5)} times the Sun’s light`} last, in billions of years?`,
    parts: [num('t', ($) => SUN_LIFE * $.M ** -2.5, 'billion years', { label: 'lifetime', tol: 0.03, traps: [[($) => SUN_LIFE * $.M ** -3.5, 'It also has more fuel. Multiply by the mass.'], [($) => SUN_LIFE * $.M ** 2.5, 'A heavier star lives a shorter life.'], [($) => SUN_LIFE * $.M, 'It spends its fuel faster too.']] })],
    hints: ['Life is fuel divided by spending.', 'Fuel goes as M and spending as M³·⁵, so life goes as M⁻²·⁵.'],
    steps: ($) => [...($.give === 'light' ? [String.raw`Its mass: $${n3($.M ** 3.5)}^{1/3.5}=${$.M}$ Suns.`] : []), String.raw`Fuel: $${$.M}$ times the Sun’s. Spending: $${$.M}^{3.5} = ${n3($.M ** 3.5)}$ times.`, String.raw`$t = 10.5\times\frac{${$.M}}{${n3($.M ** 3.5)}} = ${n3(SUN_LIFE * $.M ** -2.5)}$ billion years`],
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
  base('11', '4.3', 'lifetime', {
    title: 'Three stars you can find tonight', level: 2,
    vars: { who: choice(['sirius', 'Sirius A'], ['proxima', 'Proxima Centauri'], ['blue', 'A bright blue star']) },
    derive: ($) => ({ M: { sirius: 2.06, proxima: 0.122, blue: 11 }[$.who] }),
    text: (T, $) => `${T.who} has a mass of ${$.M} Suns. Take light as mass to the power 3.5, and the Sun’s life as ${SUN_LIFE} billion years. How much light does this rule give it, in Suns? How long does it last, in billions of years?`,
    parts: [
      ask('L', 'light', 'Suns', ($) => $.M ** 3.5, [[($) => $.M * 3.5, 'Mass to the power 3.5, not times 3.5.'], [($) => $.M ** 2.5, 'That is how many times faster it uses up each kilogram. The light is the power 3.5.']]),
      ask('t', 'lifetime', 'billion years', ($) => SUN_LIFE * $.M ** -2.5, [[($) => SUN_LIFE * $.M ** 2.5, 'A heavier star lives a shorter life.'], [($) => SUN_LIFE * $.M ** -3.5, 'It has more fuel too. Multiply by the mass.']]),
    ],
    hints: ['Put the mass into M³·⁵.', 'Life is fuel over spending: M divided by M³·⁵.'],
    steps: ($) => [String.raw`$L=${$.M}^{3.5}=${n3($.M ** 3.5)}$ Suns`, String.raw`$t=10.5\times\frac{${$.M}}{${n3($.M ** 3.5)}}=${n3(SUN_LIFE * $.M ** -2.5)}$ billion years`, { sirius: 'Measured, Sirius A gives about 25 Suns. The rule is a fit to many stars, so one star can be off by a factor of two.', proxima: 'That is longer than the age of the universe, by far. No star this small has ever run out.', blue: 'That is 26 million years. Earth is over 150 times older than any star like this.' }[$.who]],
    second: ($) => ({ L: leak($.M), t: (SUN_LIFE * lifetimeByCount($.M)) / lifetimeByCount(1) }),
  }),
  base('12', '4.2', 'fuel', {
    title: 'Neutrinos through your thumbnail', level: 3,
    vars: { at: choice(['earth', 'Earth'], ['mercury', 'Mercury'], ['mars', 'Mars']) },
    derive: ($) => ({ d: { earth: 1, mercury: 0.387, mars: 1.524 }[$.at] }),
    text: (T, $) => `Each time the Sun makes one helium nucleus it frees 26.7 MeV and two neutrinos. The Sun gives 3.83 × $10^{26}$ W, and 1 MeV is 1.602 × $10^{-13}$ J. How many helium nuclei does it make each second? ${T.at} is ${$.d} AU away, and 1 AU is 1.496 × $10^{11}$ m. How many neutrinos cross 1 cm² there each second?`,
    parts: [
      ask('n', 'helium nuclei each second', '', ($) => L_SUN / (26.7 * 1.602e-13), [[($) => L_SUN / 1.602e-13, 'That is the energy in MeV. Each nucleus takes 26.7 of them.'], [($) => L_SUN / 26.7, 'Turn MeV into joules.']]),
      ask('f', 'neutrinos through 1 cm² each second', '', ($) => ((2 * L_SUN) / (26.7 * 1.602e-13) / (4 * Math.PI * ($.d * 1.496e11) ** 2)) * 1e-4, [[($) => (2 * L_SUN) / (26.7 * 1.602e-13) / (4 * Math.PI * ($.d * 1.496e11) ** 2), 'That is through a square metre. There are 10,000 cm² in one.'], [($) => (L_SUN / (26.7 * 1.602e-13) / (4 * Math.PI * ($.d * 1.496e11) ** 2)) * 1e-4, 'Each helium nucleus comes with two neutrinos.']]),
    ],
    hints: ['Divide the power by the energy of one helium nucleus, in joules.', 'Twice that many neutrinos spread over a sphere of area 4πd².', 'One cm² is 10⁻⁴ m².'],
    steps: ($) => { const n = L_SUN / (26.7 * 1.602e-13); const f = (2 * n) / (4 * Math.PI * ($.d * 1.496e11) ** 2); return [String.raw`$\frac{3.83\times10^{26}}{26.7\times1.602\times10^{-13}}=${n3(n)}$ nuclei`, String.raw`$\frac{2\times${n3(n)}}{4\pi(${n3($.d * 1.496e11)})^2}=${n3(f)}$ through a square metre`, `That is ${say(f * 1e-4)} through your thumbnail, every second, day and night. Hardly one in a lifetime stops in you.`]; },
    second: ($) => { const u = 1.66053907e-27; const each = 26.7 * 1.602e-13; const kg = L_SUN / (each / (4 * 1.007825 * u)); const n = kg / (4 * 1.007825 * u); let area = 0; const r = $.d * 149600000000; for (let i = 0; i < 2000; i++) { const th = ((i + 0.5) * Math.PI) / 2000; area += 2 * Math.PI * r * r * Math.sin(th) * (Math.PI / 2000); } return { n, f: (2 * n) / (area * 1e4) }; },
  }),
  base('13', '4.1', 'thermostat', {
    title: 'How long could shrinking pay?', level: 3,
    vars: { who: choice(['sun', 'The Sun'], ['dwarf', 'A red dwarf'], ['big', 'A star of 10 Suns']) },
    derive: ($) => ({ sun: { M: 1, R: 1, L: 1 }, dwarf: { M: 0.3, R: 0.3, L: 0.012 }, big: { M: 10, R: 5.5, L: 5700 } })[$.who],
    text: (T, $) => `${T.who} has a mass of ${$.M}, a radius of ${$.R} and gives ${$.L} of light, all in Suns. A ball of gas that fell together has set free about GM²/R. Half stays as heat, and half leaves as light. How many joules have left? How many millions of years could that pay for the star’s light? Take G = 6.674 × $10^{-11}$ N·m²/kg². The Sun has 1.99 × $10^{30}$ kg, 6.96 × $10^{8}$ m and 3.83 × $10^{26}$ W. A year is 3.16 × $10^{7}$ s.`,
    parts: [
      ask('E', 'energy that left as light', 'J', ($) => (G * ($.M * MSUN) ** 2) / (2 * $.R * 6.957e8), [[($) => (G * ($.M * MSUN) ** 2) / ($.R * 6.957e8), 'Half of it stayed in the gas as heat.'], [($) => (G * $.M * MSUN) / (2 * $.R * 6.957e8), 'The mass is squared.']]),
      ask('t', 'time', 'million years', ($) => (G * ($.M * MSUN) ** 2) / (2 * $.R * 6.957e8) / ($.L * L_SUN) / YEAR / 1e6, [[($) => (G * ($.M * MSUN) ** 2) / (2 * $.R * 6.957e8) / ($.L * L_SUN) / YEAR, 'That is in years.']], 0.04),
    ],
    hints: ['Find GM²/R in joules, with M and R in kilograms and metres. Then halve it.', 'Time is energy divided by power.'],
    steps: ($) => { const E = (G * ($.M * MSUN) ** 2) / (2 * $.R * 6.957e8); return [String.raw`$E=\frac{GM^2}{2R}=${n3(E)}$ J`, String.raw`$t=\frac{${n3(E)}}{${n3($.L * L_SUN)}}=${n3(E / ($.L * L_SUN))}$ s, or ${say(E / ($.L * L_SUN) / YEAR / 1e6)} million years`, $.who === 'sun' ? 'In the 1800s this was the best idea there was. Rocks turned out to be far older, so something else had to power the Sun.' : 'Fusion lasts hundreds of times longer. But this is how long the star takes to form.']; },
    // Bring the gas in, shell by shell, onto a ball whose mass is packed so that the sum is GM²/R.
    second: ($) => { const M = $.M * MSUN; let E = 0; const n = 4000; for (let i = 0; i < n; i++) { const m = ((i + 0.5) / n) * M; E += (G * 2 * m * (M / n)) / ($.R * 6.957e8); } E /= 2; return { E, t: E / ($.L * L_SUN) / YEAR / 1e6 }; },
  }),
  base('14', '4.2', 'fuel', {
    title: 'Weigh before and after', level: 2,
    vars: { f: choice(['h', 'h'], ['he', 'he'], ['c', 'c']) },
    derive: ($) => ({ h: { a: 4 * 1.007825, b: 4.002602 }, he: { a: 3 * 4.002602, b: 12 }, c: { a: 12 + 4.002602, b: 15.994915 } })[$.f],
    text: (T, $) => `${{ h: 'Four hydrogen atoms, 4.0313 mass units together, become one helium atom of 4.0026.', he: 'Three helium atoms, 12.0078 mass units together, become one carbon atom of 12.0000.', c: 'A carbon atom and a helium atom, 16.0026 mass units together, become one oxygen atom of 15.9949.' }[$.f]} What percentage of the mass is lost? How many joules does a kilogram of this fuel give? Light travels at 3.00 × $10^{8}$ m/s.`,
    parts: [
      ask('p', 'mass lost', '%', ($) => (100 * ($.a - $.b)) / $.a, [[($) => 100 * ($.a - $.b), 'Divide by the mass you started with.'], [($) => ($.a - $.b) / $.a, 'That is the fraction. Multiply by 100.']]),
      ask('E', 'energy from a kilogram', 'J', ($) => (($.a - $.b) / $.a) * C ** 2, [[($) => C ** 2, 'Only the lost mass becomes energy.'], [($) => (($.a - $.b) / $.a) * C, 'The speed of light is squared.']]),
    ],
    hints: ['Subtract the masses, and divide by the mass at the start.', 'E = mc², with m the part of a kilogram that is lost.'],
    steps: ($) => [String.raw`$\frac{${n3($.a - $.b)}}{${n3($.a)}}=${n3(($.a - $.b) / $.a)}$, or ${say((100 * ($.a - $.b)) / $.a)}%`, String.raw`$${n3(($.a - $.b) / $.a)}\times(3.00\times10^{8})^2=${n3((($.a - $.b) / $.a) * C ** 2)}$ J`, 'Hydrogen is by far the best fuel. A star that turns to helium or carbon gets much less, so those stages are short.'],
    // Through electron-volts: one mass unit is 931.494 MeV.
    second: ($) => { const MeV = ($.a - $.b) * 931.49410242; const E = (MeV * 1.602176634e-13) / ($.a * 1.66053907e-27); return { E, p: (100 * E) / 8.987551787e16 }; },
  }),
  base('15', '4.2', 'fuel', {
    title: 'Why the next fuel needs more heat', kind: 'conceptual', level: 2,
    vars: { f: choice(['he', 'helium into carbon'], ['h', 'hydrogen into helium']) },
    text: (T) => `One star’s core is at 15 million K and another’s is at 150 million K. Which of them fuses ${T.f}, and why does that take the heat it does?`,
    parts: [pick('a', 'the core', [
      ['hot', 'The hotter core. Its nuclei have twice the charge, so they push each other away harder', 'Helium has two protons, so two of its nuclei push four times as hard as two protons do. They must meet faster.'],
      ['cool', 'The cooler core. Single protons push each other away least, so they can meet at lower heat', 'Hydrogen is the easiest nucleus to fuse. It starts near 10 million K.'],
      ['any', 'Either one. Heat does not matter once the gas is dense', 'Density brings more meetings. But at too low a heat each meeting ends with the two nuclei turning back.'],
    ], ($) => ($.f === 'he' ? 'hot' : 'cool'))],
    hints: ['Like charges push each other away.', 'Which nucleus carries more charge?'],
    steps: ($) => [$.f === 'he' ? 'More charge means a stronger push, so the nuclei need more speed, and speed is heat. Helium needs about 100 million K.' : 'A proton has the smallest charge a nucleus can have. So hydrogen fuses first, and at the lowest heat.'],
  }),
  base('16', '4.3', 'lifetime', {
    title: 'Born together', level: 3,
    vars: { pair: choice(['sirius', 'sirius'], ['algol', 'algol'], ['alpha', 'alpha']) },
    derive: ($) => ({ sirius: { a: 5, b: 2.06 }, algol: { a: 3.2, b: 1.6 }, alpha: { a: 1.08, b: 0.91 } })[$.pair],
    text: (T, $) => `Two stars form together, with ${$.a} and ${$.b} Suns. Take the Sun’s life as ${SUN_LIFE} billion years, and life as mass to the power −2.5. How long does the heavy one last, in millions of years? What percentage of its core hydrogen has the light one used by then? How many millions of years after the first does it run out?`,
    parts: [
      ask('t', 'the heavy one lasts', 'million years', ($) => 1000 * SUN_LIFE * $.a ** -2.5, [[($) => SUN_LIFE * $.a ** -2.5, 'That is in billions of years.'], [($) => 1000 * SUN_LIFE * $.b ** -2.5, 'That is the light one.']]),
      ask('p', 'used by the light one', '%', ($) => 100 * ($.b / $.a) ** 2.5, [[($) => (100 * $.b) / $.a, 'Compare the lifetimes, not the masses.']]),
      ask('w', 'wait after the first', 'million years', ($) => 1000 * SUN_LIFE * ($.b ** -2.5 - $.a ** -2.5), [[($) => 1000 * SUN_LIFE * $.b ** -2.5, 'That is counted from birth. Take away the time that had already passed.']], 0.04),
    ],
    hints: ['Find both lifetimes first.', 'A star uses its fuel at a steady rate. So the share used is the time passed over its own lifetime.'],
    steps: ($) => { const [ta, tb] = [1000 * SUN_LIFE * $.a ** -2.5, 1000 * SUN_LIFE * $.b ** -2.5]; return [String.raw`Heavy: $10{,}500\times${$.a}^{-2.5}=${n3(ta)}$ million years. Light: $10{,}500\times${$.b}^{-2.5}=${n3(tb)}$ million years.`, String.raw`$\frac{${n3(ta)}}{${n3(tb)}}=${n3(ta / tb)}$, or ${say((100 * ta) / tb)}%`, String.raw`$${n3(tb)}-${n3(ta)}=${n3(tb - ta)}$ million years`, ...($.pair === 'sirius' ? ['This is the story of Sirius. Its faint partner was the heavy one, about 5 Suns at birth. It is a white dwarf now.'] : [])]; },
    second: ($) => { const k = (1000 * SUN_LIFE) / lifetimeByCount(1); const [ta, tb] = [k * lifetimeByCount($.a), k * lifetimeByCount($.b)]; return { t: ta, p: (100 * ta) / tb, w: tb - ta }; },
  }),
  base('17', '4.3', 'lifetime', {
    title: 'Date a cluster by its brightest star', level: 2,
    vars: { kind: choice(['open', 'An open cluster in the Milky Way'], ['young', 'A young cluster with glowing gas around it'], ['old', 'A globular cluster']), k: choice([1, '1'], [1.3, '1.3'], [2.5, '2.5']) },
    derive: ($) => ({ L: { open: 30, young: 3000, old: 0.6 }[$.kind] * $.k }),
    text: (T, $) => `${T.kind} has main-sequence stars of up to ${say($.L)} times the Sun’s light, and none brighter. Take light as mass to the power 3.5, and the Sun’s life as ${SUN_LIFE} billion years. What is the mass of its largest main-sequence star, in Suns? How old is the cluster, in millions of years?`,
    parts: [
      ask('M', 'largest mass', 'Suns', ($) => $.L ** (1 / 3.5), [[($) => $.L ** 3.5, 'Turn the rule round: take the 3.5th root.'], [($) => $.L / 3.5, 'It is a power. Take the root.']]),
      ask('t', 'age', 'million years', ($) => 1000 * SUN_LIFE * $.L ** (-2.5 / 3.5), [[($) => (1000 * SUN_LIFE) / $.L, 'That leaves out that the bright star has more fuel.'], [($) => SUN_LIFE * $.L ** (-2.5 / 3.5), 'That is in billions of years.']], 0.04),
    ],
    hints: ['Light gives the mass: M = L to the power 1/3.5.', 'The age is the lifetime of that star.'],
    steps: ($) => [String.raw`$M=${n3($.L)}^{1/3.5}=${n3($.L ** (1 / 3.5))}$ Suns`, String.raw`$t=10{,}500\times${n3($.L ** (1 / 3.5))}^{-2.5}=${n3(1000 * SUN_LIFE * $.L ** (-2.5 / 3.5))}$ million years`],
    second: ($) => { let [lo, hi] = [0.1, 100]; for (let i = 0; i < 60; i++) { const m = Math.sqrt(lo * hi); if (leak(m) < $.L) lo = m; else hi = m; } return { M: lo, t: (1000 * SUN_LIFE * lifetimeByCount(lo)) / lifetimeByCount(1) }; },
  }),
  base('18', '4.2', 'fuel', {
    title: 'How much lighter is the Sun?', level: 3,
    vars: { span: choice(['now', 'the 4.6 billion years so far'], ['life', 'the whole 10.5 billion years'], ['bil', 'the next billion years']) },
    derive: ($) => ({ t: { now: 4.6, life: 10.5, bil: 1 }[$.span] }),
    text: (T, $) => `The Sun gives 3.83 × $10^{26}$ W. Take that as steady over ${T.span}. How many kilograms of its mass turn into light each second? What percentage of its mass, 1.99 × $10^{30}$ kg, is that over the whole time? What percentage of its mass has gone through fusion, if fusion turns 0.71% of it into light? Light travels at 3.00 × $10^{8}$ m/s, and a year is 3.16 × $10^{7}$ s.`,
    parts: [
      ask('m', 'mass lost each second', 'kg', () => L_SUN / C ** 2, [[() => L_SUN / C, 'The speed of light is squared.'], [() => L_SUN / C ** 2 / YIELD, 'That is the hydrogen used. Most of it stays, as helium.']]),
      ask('p', 'share lost as light', '%', ($) => (100 * (L_SUN / C ** 2) * $.t * 1e9 * YEAR) / MSUN, [[($) => ((L_SUN / C ** 2) * $.t * 1e9 * YEAR) / MSUN, 'That is a fraction. Multiply by 100.']], 0.04),
      ask('h', 'share fused', '%', ($) => (100 * (L_SUN / C ** 2) * $.t * 1e9 * YEAR) / MSUN / YIELD, [[($) => ((100 * (L_SUN / C ** 2) * $.t * 1e9 * YEAR) / MSUN) * YIELD, 'Divide by 0.0071. The fuel used is far more than the mass lost.']], 0.04),
    ],
    hints: ['m = E/c² for one second of light.', 'Multiply by the number of seconds, and divide by the mass of the Sun.', 'The mass lost is 0.71% of the hydrogen used.'],
    steps: ($) => { const m = L_SUN / C ** 2; const p = (100 * m * $.t * 1e9 * YEAR) / MSUN; return [String.raw`$\frac{3.83\times10^{26}}{(3.00\times10^{8})^2}=${n3(m)}$ kg each second, over 4 million tonnes`, String.raw`$${n3(m)}\times${n3($.t * 1e9 * YEAR)}=${n3(m * $.t * 1e9 * YEAR)}$ kg, or ${say(p)}% of the Sun`, String.raw`$${n3(p)}/0.0071=${n3(p / YIELD)}$% has been fused. The Sun hardly gets lighter, and it changes what it is made of.`]; },
    second: ($) => { const u = 1.66053907e-27; const each = (4 * 1.007825 - 4.00268) * u; const rate = L_SUN / (each * C ** 2); let lost = 0; for (let i = 0; i < 100; i++) lost += rate * each * (($.t * 1e9 * YEAR) / 100); return { m: rate * each, p: (100 * lost) / MSUN, h: (100 * rate * 4 * 1.007825 * u * $.t * 1e9 * YEAR) / MSUN }; },
  }),
];
