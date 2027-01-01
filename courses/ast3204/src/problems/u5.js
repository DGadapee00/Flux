/** Bank for light through a star's gas (Unit 3). `second` finds each number another way. */
import { throughBySlices, walkTime } from '@flux/subjects/physics/stargas.js';
import { ask, choice, inUnit, n3, pick, range, say } from './kit.js';

const base = inUnit('u5');
const { log, sqrt, exp, PI } = Math;
const YR = 3.156e7;
const C = 2.998e8;
/** Density, opacity, the length of one step of L, and how it is written. */
const GAS = {
  sun: { rho: 2e-4, kappa: 0.03, step: 1e5, name: 'the Sun’s visible surface layer', len: (k) => `${100 * k} km` },
  deep: { rho: 1410, kappa: 0.07, step: 0.005, name: 'an average spot inside the Sun', len: (k) => `${0.5 * k} cm` },
  road: { rho: 5e-5, kappa: 300, step: 50, name: 'a foggy road', len: (k) => `${50 * k} m` },
};
const gas = ($) => { const g = GAS[$.where]; return { ...g, l: 1 / (g.rho * g.kappa), L: $.k * g.step }; };
const BALL = { sun: ['the Sun', 6.96e8], dwarf: ['a red dwarf', 1.84e8], giant: ['a hot blue star', 3.5e9] };
/** Work a step count by adding squares of steps, as the derivation does. */
const addSquares = (R, l) => { let [sum, n] = [0, 0]; const block = (R / l) ** 2 / 1000; while (sum < R * R * (1 - 1e-9)) { sum += block * l * l; n += block; } return n; };
const LSUN = 3.828e26;
const MSUN = 1.989e30;
const G = 6.674e-11;
const edd = (M, X) => (4 * PI * G * M * MSUN * C) / (0.02 * (1 + X)) / LSUN;

export const U5 = [
  base('1', '3.1', 'depth', {
    title: 'How thick is it?', lab: 'fog',
    vars: { where: choice(['sun', 'sun'], ['deep', 'deep'], ['road', 'road']), k: range(1, 6, 1) },
    valid: ($) => Math.abs(gas($).L / gas($).l - 1) > 0.1,
    text: (T, $) => { const g = gas($); return `Take ${g.name}. The density is ${say(g.rho)} kg/m³ and the opacity is ${say(g.kappa)} m²/kg. Find the mean free path of light there. Then find the optical depth of ${g.len($.k)} of it.`; },
    parts: [
      ask('l', 'mean free path', 'm', ($) => gas($).l, [[($) => gas($).rho * gas($).kappa, 'That is κρ, the share lost per metre. The mean free path is one over it.'], [($) => gas($).kappa / gas($).rho, 'Multiply the opacity by the density. Then take one over the product.']]),
      ask('t', 'optical depth', '', ($) => gas($).L / gas($).l, [[($) => gas($).l / gas($).L, 'That is upside down. Divide the distance by the mean free path.']]),
    ],
    hints: ['Each kilogram of gas blocks κ square metres. So each metre of gas takes out κρ of the light.', 'The mean free path is 1/κρ. The optical depth is the distance divided by it.'],
    steps: ($) => { const g = gas($); return [String.raw`$\ell=\frac{1}{\kappa\rho}=\frac{1}{${n3(g.kappa)}\times${n3(g.rho)}}=${n3(g.l)}$ m`, String.raw`$\tau=\frac{L}{\ell}=\frac{${n3(g.L)}}{${n3(g.l)}}=${n3(g.L / g.l)}$`, g.L > g.l ? 'That is more than one mean free path, so most of the light is stopped.' : 'That is less than one mean free path, so most of the light gets through.']; },
    sim: { scenario: 'sun', setup(s, $) { const g = gas($); Object.assign(s, { place: $.where, x: g.L / { sun: 1e6, deep: 0.06, road: 400 }[$.where] }); }, read: (c) => ({ l: c.free, t: c.tau }) },
    second: ($) => { const g = gas($); const t = -log(throughBySlices(g.kappa * g.rho * g.L)); return { l: g.L / t, t }; },
  }),
  base('2', '3.1', 'depth', {
    title: 'What gets through',
    vars: { t: choice([0.2, '0.2'], [0.4, '0.4'], [1, '1'], [1.5, '1.5'], [2, '2'], [3, '3'], [4, '4']), ask: choice(['left', 'gets through'], ['lost', 'is stopped']) },
    text: (T) => `A beam crosses gas with an optical depth of ${T.t}. What percentage of the light ${T.ask}?`,
    parts: [ask('p', 'share of the light', '%', ($) => 100 * ($.ask === 'left' ? exp(-$.t) : 1 - exp(-$.t)), [[($) => 100 * ($.ask === 'left' ? 1 - exp(-$.t) : exp(-$.t)), 'That is the other part: read what the question asks for.'], [($) => 100 / $.t, 'The light fades as e to the minus τ, not as 1/τ.'], [($) => 100 * 10 ** -$.t, 'Use e, about 2.718, not 10.']], 0.02)],
    hints: ['The share that gets through is e to the minus τ.', 'What is not left was stopped.'],
    steps: ($) => [String.raw`$e^{-${$.t}}=${n3(exp(-$.t))}$`, $.ask === 'left' ? `So ${n3(100 * exp(-$.t))}% gets through.` : `So ${n3(100 * exp(-$.t))}% gets through and ${n3(100 * (1 - exp(-$.t)))}% is stopped.`],
    second: ($) => { const p = throughBySlices($.t); return { p: 100 * ($.ask === 'left' ? p : 1 - p) }; },
  }),
  base('3', '3.1', 'depth', {
    title: 'The surface that is not there', kind: 'conceptual',
    text: () => 'The Sun is gas all the way through. Yet its edge looks sharp. What is the surface you see?',
    parts: [pick('a', 'the surface', [
      ['tau', 'The layer where the gas above is about one optical depth thick', 'Light from deeper is stopped on the way. Light from higher up is faint, because there is little gas there. The layer is a few hundred kilometres thick, and the Sun is 700,000 km in radius, so it looks like an edge.'],
      ['solid', 'The top of a liquid layer', 'At 5772 K nothing is liquid or solid. It is gas above and gas below.'],
      ['fuse', 'The place where fusion stops', 'Fusion stops far down, about a quarter of the way out. No light from there reaches you directly.'],
      ['vacuum', 'The place where the gas ends and empty space begins', 'The gas goes on far above it, thinner and thinner. You see it during an eclipse.'],
    ], 'tau')],
    hints: ['How deep can you see into fog?', 'Compare one mean free path near the surface, under 200 km, with the radius of the Sun.'],
    steps: () => ['You see as deep as light can come straight out. That is an optical depth of about 1. The change from clear to opaque takes a few hundred kilometres, under a thousandth of the radius.'],
  }),
  base('4', '3.1', 'depth', {
    title: 'Weigh the haze',
    vars: { p: choice([60, '60'], [37, '37'], [20, '20'], [10, '10'], [5, '5'], [1, '1']) },
    text: (T) => `Only ${T.p}% of a star’s light makes it through a shell of gas around it. What is the optical depth of the shell?`,
    parts: [ask('t', 'optical depth', '', ($) => -log($.p / 100), [[($) => -Math.log10($.p / 100), 'That is the logarithm to base 10. Use the natural one.'], [($) => 1 - $.p / 100, 'That is the share that was stopped. Optical depth can be larger than 1.'], [($) => 100 / $.p, 'Take the natural logarithm of that.']])],
    hints: ['The share left is e to the minus τ. Turn that round.', 'τ is minus the natural logarithm of the share left.'],
    steps: ($) => [String.raw`$e^{-\tau}=${$.p / 100}$`, String.raw`$\tau=-\ln ${$.p / 100}=${n3(-log($.p / 100))}$`],
    second: ($) => { let [lo, hi] = [0, 10]; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (throughBySlices(m, 2000) > $.p / 100) lo = m; else hi = m; } return { t: lo }; },
  }),
  base('5', '3.1', 'depth', {
    title: 'Two veils', level: 2,
    vars: { a: range(40, 80, 10), b: range(20, 90, 10) },
    valid: ($) => $.a !== $.b && $.b < 80,
    text: (T) => `Light crosses two sheets of gas, one behind the other. The first lets ${T.a}% through and the second lets ${T.b}% of what reaches it through. What percentage gets through both? And what is the optical depth of the two together?`,
    parts: [
      ask('p', 'through both', '%', ($) => ($.a * $.b) / 100, [[($) => $.a + $.b - 100, 'The second sheet takes its share of what reaches it, not of the whole beam. Multiply.'], [($) => ($.a + $.b) / 2, 'The shares multiply. They do not average.']]),
      ask('t', 'total optical depth', '', ($) => -log(($.a * $.b) / 1e4), [[($) => -Math.log10(($.a * $.b) / 1e4), 'Use the natural logarithm.']]),
    ],
    hints: ['The second sheet takes its share of what is left.', 'Shares multiply, so optical depths add.'],
    steps: ($) => [String.raw`$${$.a / 100}\times${$.b / 100}=${n3(($.a * $.b) / 1e4)}$, or ${n3(($.a * $.b) / 100)}%`, String.raw`$\tau=${n3(-log($.a / 100))}+${n3(-log($.b / 100))}=${n3(-log(($.a * $.b) / 1e4))}$. Optical depths add, which is why people use them.`],
    second: ($) => { const t = -log($.a / 100) - log($.b / 100); return { p: 100 * throughBySlices(t), t }; },
  }),
  base('6', '3.2', 'opacity', {
    title: 'Who is blocking the light?', kind: 'conceptual', level: 2,
    vars: { where: choice(['top', 'the Sun’s visible surface, at 5800 K'], ['mid', 'a layer inside the Sun, at 2 million K'], ['hot', 'the core of a star of 30 Suns, at 36 million K and low density']) },
    text: (T) => `Light travels through ${T.where}. What stops most of it?`,
    parts: [pick('a', 'the blocker', [
      ['ion', 'Hydrogen atoms that have picked up a second electron', 'That extra electron is held very loosely, so visible light can knock it off. It lasts only in cool gas, near a surface like the Sun’s.'],
      ['metal', 'Heavy atoms that still hold a few inner electrons', 'At a few million kelvins hydrogen and helium are stripped bare. Iron and its kind are not, and they catch the light.'],
      ['free', 'Free electrons, which knock the light aside', 'At tens of millions of kelvins in thin gas, nearly everything is stripped. What is left is loose electrons, and they scatter light the same way at any temperature.'],
    ], ($) => ({ top: 'ion', mid: 'metal', hot: 'free' })[$.where])],
    hints: ['Ask what is still holding an electron at that heat.', 'Cool gas: fragile ions. Warm gas: heavy atoms. Very hot and thin gas: nothing but loose electrons.'],
    steps: ($) => [{ top: 'At 5800 K a few loose electrons come from metals, and some of them stick to hydrogen atoms. These fragile ions do most of the blocking.', mid: 'At 2 million K only heavy atoms have electrons left. A small share of heavy atoms does most of the work.', hot: 'The gas is hot and thin, so the blocking by atoms is weak. The scattering from free electrons does not fade with heat, so it wins.' }[$.where]],
  }),
  base('7', '3.2', 'opacity', {
    title: 'Loose electrons',
    vars: { mix: choice([0.7, 'fresh gas, 70% hydrogen by mass'], [0.35, 'half-used core gas, 35% hydrogen by mass'], [0, 'a core with no hydrogen left']), rho: range(5, 60, 5, 'kg/m³') },
    text: (T) => `In the middle of a heavy star, free electrons do the blocking. Their opacity is 0.02(1 + X) m²/kg, where X is the share of hydrogen by mass. The gas is ${T.mix}. Its density is ${T.rho} kg/m³. Find the opacity, and how far light goes on average before it is scattered.`,
    parts: [
      ask('k', 'opacity', 'm²/kg', ($) => 0.02 * (1 + $.mix), [[($) => 0.2 * (1 + $.mix), 'That is in cm²/g. In m²/kg it is ten times smaller.'], [($) => 0.02 * $.mix, 'Add the 1. Helium brings electrons too.']]),
      ask('l', 'mean free path', 'm', ($) => 1 / (0.02 * (1 + $.mix) * $.rho), [[($) => 0.02 * (1 + $.mix) * $.rho, 'That is κρ. Take one over it.']]),
    ],
    hints: ['Put X into the formula first.', 'Then the mean free path is 1/κρ.'],
    steps: ($) => [String.raw`$\kappa=0.02\times(1+${$.mix})=${n3(0.02 * (1 + $.mix))}$ m²/kg`, String.raw`$\ell=\frac{1}{${n3(0.02 * (1 + $.mix))}\times${$.rho}}=${n3(1 / (0.02 * (1 + $.mix) * $.rho))}$ m`, 'Hydrogen brings one electron for each unit of mass. Helium brings two for four. So gas with more hydrogen blocks more light.'],
    // Count the electrons in a kilogram and give each its area, 6.652 × 10⁻²⁹ m². The 0.02 is this, rounded.
    slack: 0.002,
    second: ($) => { const u = 1.66054e-27; const k = ($.mix / u + (1 - $.mix) / 4 / u * 2) * 6.652e-29; return { k, l: 1 / (k * $.rho) }; },
  }),
  base('8', '3.2', 'opacity', {
    title: 'Heat makes it clearer', level: 2,
    vars: { t: choice([1.5, '1.5 times'], [2, 'twice'], [3, '3 times']), d: choice([0.5, 'half the density'], [2, 'twice the density'], [4, '4 times the density']) },
    text: (T) => `Inside a star like the Sun, the blocking by atoms follows the rule κ ∝ ρT^(−3.5). One layer is ${T.t} as hot as another and has ${T.d}. What is its opacity as a share of the other’s?`,
    parts: [ask('k', 'ratio of opacities', '', ($) => $.d * $.t ** -3.5, [[($) => $.d * $.t ** 3.5, 'Hotter gas is clearer by this rule. The power is negative.'], [($) => $.t ** -3.5 / $.d, 'More density means more blocking. Multiply by it.'], [($) => $.d / $.t, 'Raise the temperature ratio to the power 3.5.']])],
    hints: ['Handle the temperature and the density one at a time.', 'Multiply the density ratio by the temperature ratio to the power −3.5.'],
    steps: ($) => [String.raw`Heat: $${$.t}^{-3.5}=${n3($.t ** -3.5)}$`, String.raw`Density: $\times${$.d}$, which gives $${n3($.d * $.t ** -3.5)}$`, 'The heat wins by a long way. Hot layers let light through more easily.'],
    second: ($) => ({ k: ($.d * sqrt($.t)) / $.t ** 4 }),
  }),
  base('9', '3.2', 'opacity', {
    title: 'Light that pushes', kind: 'conceptual', level: 2,
    vars: { dir: choice(['more', 'more light than its Eddington limit'], ['less', 'a thousandth of its Eddington limit']) },
    text: (T) => `A star gives off ${T.dir}. What does its light do to the gas near its surface?`,
    parts: [pick('a', 'the gas', [
      ['blow', 'It pushes the gas away faster than gravity can hold it', 'Above the limit the push of light on the electrons beats the pull of gravity. The star sheds its outer layers.'],
      ['hold', 'It pushes, but far too weakly to matter beside gravity', 'The push grows in step with the light. Far below the limit gravity wins easily, as in the Sun.'],
      ['none', 'It does nothing, because light has no mass', 'Light carries momentum. When an electron scatters it, the electron is pushed.'],
    ], ($) => ($.dir === 'more' ? 'blow' : 'hold'))],
    hints: ['Light carries momentum, so it pushes what it hits.', 'At the limit the push equals the pull. Which side of it is this star?'],
    steps: ($) => [$.dir === 'more' ? 'The push is stronger than the pull at every distance, since both fall as the square. So the gas leaves.' : 'The push is a thousandth of the pull. The Sun is at about 1/38,000 of its limit.'],
  }),
  base('10', '3.3', 'walk', {
    title: 'The long way out', level: 3,
    vars: { star: choice(['sun', 'sun'], ['dwarf', 'dwarf'], ['giant', 'giant']), mm: choice([2, '2'], [5, '5'], [10, '10'], [20, '20']) },
    text: (T, $) => `Take ${BALL[$.star][0]}, ${say(BALL[$.star][1] / 1000)} km in radius. Suppose light inside goes ${T.mm} mm on average before it is absorbed and sent off in a new direction. About how many steps does it take to get out? And how many years, at 2.998 × $10^{8}$ m/s? A year is 3.156 × $10^{7}$ s.`,
    parts: [
      ask('N', 'number of steps', 'steps', ($) => (BALL[$.star][1] / ($.mm / 1000)) ** 2, [[($) => BALL[$.star][1] / ($.mm / 1000), 'That is a straight line. A random walk takes the square of that many steps.'], [($) => (BALL[$.star][1] / $.mm) ** 2, 'Turn the step into metres first.']], 0.04),
      ask('t', 'time', 'years', ($) => (BALL[$.star][1] ** 2 / ($.mm / 1000)) / C / YR, [[($) => BALL[$.star][1] / C / YR, 'That is the time for a straight trip. The path is as long as all the steps together.'], [($) => (BALL[$.star][1] ** 2 / ($.mm / 1000)) / C, 'That is in seconds.']], 0.04),
    ],
    hints: ['N steps of length ℓ get you √N ℓ away. Set that equal to the radius.', 'The whole path is N steps of ℓ. Divide it by the speed of light.'],
    steps: ($) => { const [, R] = BALL[$.star]; const l = $.mm / 1000; return [String.raw`$N=\left(\frac{${n3(R)}}{${l}}\right)^2=${n3((R / l) ** 2)}$ steps`, String.raw`Path: $N\ell=${n3((R * R) / l)}$ m. Time: $\frac{N\ell}{c}=${n3((R * R) / l / C)}$ s, or ${say((R * R) / l / C / YR)} years.`, String.raw`A straight trip would take $${n3(R / C)}$ seconds.`]; },
    second: ($) => { const [, R] = BALL[$.star]; const l = $.mm / 1000; return { N: addSquares(R, l), t: (walkTime(R, l) / YR) * (2.99792458e8 / C) }; },
  }),
  base('11', '3.3', 'walk', {
    title: 'How far have you got?',
    vars: { who: choice(['photon', 'photon'], ['person', 'person'], ['dust', 'dust']), N: choice([100, '100'], [2500, '2500'], [10000, '10,000'], [1000000, '1 million']) },
    derive: ($) => ({ l: { photon: 0.01, person: 0.8, dust: 2e-6 }[$.who] }),
    text: (T, $) => `${{ photon: 'A photon inside the Sun goes 1 cm', person: 'Someone lost in fog walks 80 cm', dust: 'A speck of dust in air drifts 2 micrometres (0.000002 m)' }[$.who]} and then turns to a new direction at random, again and again. After ${T.N} steps, how far from the start is it, in metres? Take the usual distance.`,
    parts: [ask('d', 'distance from the start', 'm', ($) => sqrt($.N) * $.l, [[($) => $.N * $.l, 'That is the length of the path. Most steps cancel each other.'], [($) => sqrt($.N), 'That is in steps. Multiply by the length of one.'], [($) => $.N ** 2 * $.l, 'Take the square root of the number of steps, not the square.']])],
    hints: ['Steps in random directions mostly cancel.', 'The usual distance is the square root of the number of steps, times one step.'],
    steps: ($) => [String.raw`$\sqrt{${$.N}}=${n3(sqrt($.N))}$ steps`, String.raw`$${n3(sqrt($.N))}\times${n3($.l)}=${n3(sqrt($.N) * $.l)}$ m, while the path walked is $${n3($.N * $.l)}$ m.`],
    // Add the squares of the steps in ten batches.
    second: ($) => { let s = 0; for (let i = 0; i < 10; i++) s += ($.N / 10) * $.l ** 2; return { d: sqrt(s) }; },
  }),
  base('12', '3.3', 'walk', {
    title: 'News from the core', kind: 'conceptual', level: 2,
    vars: { kind: choice(['light', 'its light'], ['nu', 'its neutrinos']) },
    text: (T) => `Suppose fusion in the Sun’s core stopped today. Would ${T.kind} tell us within ten minutes?`,
    parts: [pick('a', 'the news', [
      ['yes', 'Yes. It goes straight out of the Sun in about two seconds, and reaches us eight minutes later', 'That is true of neutrinos, which hardly ever hit anything. Light is stopped again and again on the way.'],
      ['no', 'No. The light leaving today was made long ago, and has been wandering out ever since', 'Energy takes a hundred thousand years or more to work its way out. The Sun would go on shining almost as before.'],
      ['dark', 'Yes. It would go dark at once', 'The surface is hot because of energy made long ago. It does not feel the core stop.'],
    ], ($) => ($.kind === 'light' ? 'no' : 'yes'))],
    hints: ['Which one is stopped by gas, and which goes straight through?', 'Light takes a random walk out. Neutrinos do not.'],
    steps: ($) => [$.kind === 'light' ? 'Light is absorbed and sent off again more times than you can count. What you see tonight says what the core did long ago.' : 'Neutrinos leave the core in a straight line near the speed of light. A detector on Earth would see them stop.'],
  }),
  base('13', '3.4', 'growth', {
    title: 'Measure a dark line',
    vars: { depth: choice([20, '20'], [30, '30'], [40, '40'], [60, '60'], [80, '80'], [90, '90']), w: range(0.02, 0.12, 0.02, 'nm'), shape: choice(['box', 'a box: equally dark all the way across'], ['tri', 'a triangle: darkest in the middle, fading evenly to nothing at both sides']) },
    text: (T) => `A dark line in a star’s spectrum is ${T.w} nm wide from side to side. At its darkest, ${T.depth}% of the light is missing. Its shape is ${T.shape}. What is its equivalent width, in picometres? One nanometre is 1000 picometres.`,
    parts: [ask('W', 'equivalent width', 'pm', ($) => 10 * $.depth * $.w * ($.shape === 'box' ? 1 : 0.5), [[($) => 1000 * $.w, 'That is the full width. Allow for the light that is still there.'], [($) => 10 * $.depth * $.w * ($.shape === 'box' ? 0.5 : 1), 'Check the shape. A triangle has half the area of its box.'], [($) => 10 * (100 - $.depth) * $.w * ($.shape === 'box' ? 1 : 0.5), 'Use the light that is missing, not the light that is left.']])],
    hints: ['The equivalent width is the width of a completely black line that removes the same light.', 'Find the area of the gap: depth × width for a box, half of that for a triangle.'],
    steps: ($) => [String.raw`Missing area: $${$.shape === 'box' ? '' : String.raw`\tfrac12\times`}${$.depth / 100}\times${$.w}=${n3(($.depth / 100) * $.w * ($.shape === 'box' ? 1 : 0.5))}$ nm`, `That is ${n3(10 * $.depth * $.w * ($.shape === 'box' ? 1 : 0.5))} pm. A black line this wide would take the same light.`],
    second: ($) => { let s = 0; for (let i = 0; i < 2000; i++) { const x = (i + 0.5) / 2000; s += ($.shape === 'box' ? 1 : 1 - Math.abs(2 * x - 1)) / 2000; } return { W: s * $.w * 1000 * ($.depth / 100) }; },
  }),
  base('14', '3.4', 'growth', {
    title: 'Count the atoms', level: 2,
    vars: { kind: choice(['weak', 'Both lines are weak'], ['wing', 'Both lines are very strong, with wide wings']), k: choice([2, 'twice'], [3, '3 times'], [5, '5 times']) },
    text: (T) => `The same line of iron is measured in two stars of the same temperature. In the first star it is ${T.k} as wide as in the second. ${T.kind}. How many times as many iron atoms are in the way in the first star?`,
    parts: [ask('N', 'ratio of atoms', 'times', ($) => ($.kind === 'weak' ? $.k : $.k ** 2), [[($) => ($.kind === 'weak' ? $.k ** 2 : $.k), 'Look at which part of the curve of growth this is. Weak lines grow as N, and very strong ones as √N.'], [($) => sqrt($.k), 'You need more atoms than the change in width, or the same. Never fewer.']])],
    hints: ['Find where these lines sit on the curve of growth.', 'Weak: width grows as N. Spreading: width grows as √N, so N grows as the width squared.'],
    steps: ($) => [$.kind === 'weak' ? String.raw`Weak lines: $W\propto N$. So the ratio of atoms is $${$.k}$.` : String.raw`Spreading lines: $W\propto\sqrt{N}$. So the ratio of atoms is $${$.k}^2=${$.k ** 2}$.`],
    second: ($) => { const W = (N) => ($.kind === 'weak' ? N : N ** 0.5); let [lo, hi] = [1, 100]; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (W(m) < $.k) lo = m; else hi = m; } return { N: lo }; },
  }),
  base('15', '3.4', 'growth', {
    title: 'Which line would you choose?', kind: 'conceptual',
    text: () => 'You want to know how much iron a star holds. The star has hundreds of iron lines, from faint to very dark. You may measure only a few. Which ones?',
    parts: [pick('a', 'the lines', [
      ['weak', 'Weak ones, if they can be measured cleanly', 'A weak line’s width grows in step with the number of atoms. A 10% error in the width is a 10% error in the iron.'],
      ['mid', 'Lines that are black in the middle but have no wings', 'These hardly change when atoms are added. A 10% error in the width can mean a large error in the iron.'],
      ['dark', 'The darkest one, because it has the most light to measure', 'Its width grows only as the square root, and its wings depend on the pressure of the gas as well.'],
    ], 'weak')],
    hints: ['Which part of the curve of growth is steepest?', 'On the steep part, width and number of atoms rise together.'],
    steps: () => ['Use the steepest part of the curve, where the width answers directly to the number of atoms. That is the weak lines.'],
  }),
  base('16', '3.4', 'depth', {
    title: 'Why the lines are dark', kind: 'conceptual', level: 2,
    text: () => 'At the wavelength of a strong line, a star’s gas blocks light far more than beside it. So at that wavelength you see light from a different depth. Why does the line look dark?',
    parts: [pick('a', 'the reason', [
      ['high', 'You see only a high layer there, and the high layers are cooler, so they glow less', 'An optical depth of 1 is reached higher up at the line’s wavelength. Cooler gas gives less light, so that wavelength looks darker than its neighbors.'],
      ['deep', 'You see a deeper layer there, and deep layers are darker', 'More blocking means you see less deep. And deeper layers are hotter and brighter.'],
      ['gone', 'No light at all leaves the star at that wavelength', 'Some does. The gas that absorbs also glows. Even the darkest lines are not fully black.'],
    ], 'high')],
    hints: ['More blocking: do you see deeper, or less deep?', 'Is the gas higher up hotter or cooler?'],
    steps: () => ['You always see down to an optical depth of about 1. In a line that layer is higher, where the gas is cooler and gives less light. If the temperature rose with height instead, the line would be bright.'],
  }),
  base('17', '3.1', 'depth', {
    title: 'How sharp is the edge?', level: 3,
    vars: { star: choice(['sun', 'sun'], ['giant', 'giant'], ['dwarf', 'dwarf']) },
    derive: ($) => ({ sun: { rho: 2e-4, kappa: 0.03, R: 6.96e8 }, giant: { rho: 2e-7, kappa: 0.01, R: 5e11 }, dwarf: { rho: 0.3, kappa: 0.4, R: 9.7e6 } })[$.star],
    text: (T, $) => `In the outer layer of ${{ sun: 'the Sun', giant: 'a red supergiant', dwarf: 'a white dwarf' }[$.star]} the density is ${say($.rho)} kg/m³ and the opacity is ${say($.kappa)} m²/kg. The star’s radius is ${say($.R / 1000)} km. Find the mean free path of light. Find how thick a layer has an optical depth of 2/3. Then give that thickness as a percentage of the radius.`,
    parts: [
      ask('l', 'mean free path', 'm', ($) => 1 / ($.rho * $.kappa), [[($) => $.rho * $.kappa, 'That is κρ. Take one over it.']]),
      ask('h', 'thickness for 2/3', 'm', ($) => 2 / 3 / ($.rho * $.kappa), [[($) => 1.5 / ($.rho * $.kappa), 'The thickness is τ times ℓ. That is 2/3 of it, so it is smaller.']]),
      ask('p', 'share of the radius', '%', ($) => (100 * 2) / 3 / ($.rho * $.kappa) / $.R, [[($) => 2 / 3 / ($.rho * $.kappa) / $.R, 'That is a fraction. Multiply by 100 for a percentage.']], 0.04),
    ],
    hints: ['Start with 1/κρ.', 'The thickness is the optical depth times the mean free path.', 'Put both lengths in metres before you divide.'],
    steps: ($) => { const l = 1 / ($.rho * $.kappa); return [String.raw`$\ell=\frac{1}{${n3($.kappa)}\times${n3($.rho)}}=${n3(l)}$ m`, String.raw`$\tfrac23\ell=${n3((2 * l) / 3)}$ m`, String.raw`$\frac{${n3((2 * l) / 3)}}{${n3($.R)}}=${n3((2 * l) / 3 / $.R)}$, or ${say((200 * l) / 3 / $.R)}%. ${{ sun: 'That is why the Sun’s edge looks sharp.', giant: 'The edge of a supergiant really is a haze. That is one reason its radius is hard to state.', dwarf: 'A white dwarf’s air is only metres thick.' }[$.star]}`]; },
    second: ($) => { const k = $.rho * $.kappa; let x = 0; let t = 0; const d = 1e-4 / k; while (t < 2 / 3) { t += k * d; x += d; } return { l: 1 / k, h: x, p: (100 * x) / $.R }; },
  }),
  base('18', '3.2', 'opacity', {
    title: 'How bright can a star be?', level: 3,
    vars: { M: range(20, 60, 5, 'Suns') },
    text: (T) => `A star of ${T.M} Suns is 70% hydrogen by mass, so its free electrons have an opacity of 0.034 m²/kg. Find its Eddington limit, 4πGMc/κ, in Suns of light. Take G = 6.674 × $10^{-11}$ N·m²/kg², c = 2.998 × $10^{8}$ m/s, a Sun’s mass as 1.989 × $10^{30}$ kg and a Sun’s light as 3.828 × $10^{26}$ W. A rough rule gives the star’s real light as M to the power 3.5. What percentage of the limit is that? Then find the mass at which the rule would reach the limit.`,
    parts: [
      ask('L', 'the limit', 'Suns', ($) => edd($.M, 0.7), [[($) => edd(1, 0.7), 'That is for one Sun. The limit grows in step with the mass.'], [($) => edd($.M, 0.7) * LSUN, 'That is in watts. Divide by the Sun’s light.']]),
      ask('p', 'share of the limit', '%', ($) => (100 * $.M ** 3.5) / edd($.M, 0.7), [[($) => (100 * edd($.M, 0.7)) / $.M ** 3.5, 'That is upside down.']], 0.04),
      ask('m', 'the mass where they meet', 'Suns', () => edd(1, 0.7) ** 0.4, [[() => edd(1, 0.7) ** (1 / 3.5), 'Both sides have M in them. Cancel one: M to the 2.5 is the limit for one Sun.']], 0.04),
    ],
    hints: ['Put the numbers into 4πGMc/κ in SI units, then divide by the Sun’s light.', 'The limit for one Sun is about 38,000 Suns of light.', 'Set M³·⁵ equal to 38,400 M and solve.'],
    steps: ($) => [String.raw`$L_{\text{max}}=\frac{4\pi GMc}{\kappa}=${n3(edd($.M, 0.7) * LSUN)}$ W $=${n3(edd($.M, 0.7))}$ Suns`, String.raw`$${$.M}^{3.5}=${n3($.M ** 3.5)}$ Suns, which is ${n3((100 * $.M ** 3.5) / edd($.M, 0.7))}% of it`, String.raw`$M^{2.5}=${n3(edd(1, 0.7))}$, so $M=${n3(edd(1, 0.7) ** 0.4)}$ Suns. The rule breaks down near there, but the point stands: the heaviest stars are close to blowing themselves apart.`],
    // Balance the push on one electron with the pull on the gas it goes with, at the Sun's distance from the middle.
    second: ($) => { const r = 6.957e8; const pull = (G * $.M * MSUN) / r ** 2; const L = (pull * 4 * PI * r * r * C) / 0.034 / LSUN; let [lo, hi] = [1, 1000]; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (m ** 3.5 < (L / $.M) * m) lo = m; else hi = m; } return { L, p: (100 * $.M ** 3.5) / L, m: lo }; },
  }),
  base('19', '3.1', 'depth', {
    title: 'A star dims behind gas', level: 3,
    vars: { m: range(5, 30, 5), dim: choice(['mag', 'mag'], ['depth', 'depth']) },
    derive: ($) => ({ tau: $.m / 10 }),
    text: (T, $) => ($.dim === 'mag'
      ? `A star drifts behind a cloud whose optical depth is ${$.tau}. By what factor does the star fade? And by how many magnitudes? Five magnitudes are a factor of 100.`
      : `A star drifts behind a cloud and fades by ${say(1.0857 * $.tau, 3)} magnitudes. By what factor did it fade? And what is the optical depth of the cloud? Five magnitudes are a factor of 100.`),
    parts: [
      ask('f', 'fades by a factor of', '', ($) => exp($.tau), [[($) => exp(-$.tau), 'That is the share left. The factor is one over it.'], [($) => 1 + $.tau, 'The light falls as e to the minus τ.']]),
      ask('x', (T, $) => ($.dim === 'mag' ? 'in magnitudes' : 'optical depth'), '', ($) => ($.dim === 'mag' ? 2.5 * Math.log10(exp($.tau)) : $.tau), [[($) => ($.dim === 'mag' ? $.tau : 2.5 * Math.log10(exp($.tau))), 'Optical depth uses e, and magnitudes use 2.512. One optical depth is 1.086 magnitudes.'], [($) => 2.5 * $.tau, 'Magnitudes are 2.5 times the base-10 logarithm of the factor.']]),
    ],
    hints: ['Go through the factor: e to the τ, or 100 to the (magnitudes over 5).', 'Magnitudes are 2.5 log₁₀ of the factor.'],
    steps: ($) => ($.dim === 'mag' ? [String.raw`$e^{${$.tau}}=${n3(exp($.tau))}$`, String.raw`$2.5\log_{10}${n3(exp($.tau))}=${n3(1.0857 * $.tau)}$ magnitudes`] : [String.raw`$100^{${n3(1.0857 * $.tau)}/5}=${n3(exp($.tau))}$`, String.raw`$\tau=\ln ${n3(exp($.tau))}=${n3($.tau)}$`]).concat('One optical depth is always 1.086 magnitudes. The two scales count the same thing with a different base.'),
    second: ($) => ({ f: 1 / throughBySlices($.tau), x: $.dim === 'mag' ? -2.5 * Math.log10(throughBySlices($.tau)) : 5 * Math.log(100 ** ((1.0857362 * $.tau) / 5)) / 5 }),
  }),
];
