/** Unit 2 bank: gas and dust. `second` finds each number another way. */
import { behind, bubble, collapse, stromgren, through } from '@flux/subjects/physics/galaxy-gas.js';
import { bisect, simpson } from '@flux/subjects/physics/galaxy-units.js';
import { choice, inUnit, n3, num, pick, range, say } from './kit.js';

const base = inUnit('u2');
const { log10, sqrt, PI, cbrt } = Math;
const PC = 3.0857e18;
const ALPHA = 2.6e-13;
const glow = (Q, n) => cbrt((3 * Q) / (4 * PI * n * n * ALPHA)) / PC;
const limit = (T, n) => 17 * (T / 10) ** 1.5 * sqrt(1000 / n);
const fall = (n) => 1.07 * sqrt(1000 / n);

export const U2 = [
  base('1', '2.1', 'reddening', {
    title: 'Red, or reddened?', kind: 'conceptual',
    text: () => 'A star looks red. Its spectrum has the lines of a star at 25,000 K. What is the best explanation?',
    parts: [pick('a', 'the explanation', [
      ['dust', 'Dust on the way has taken more blue light than red', 'The lines are set at the star and survive the trip. The color is changed on the way.'],
      ['cool', 'The star is cool', 'Cool gas does not make those lines.'],
      ['away', 'It moves away from us and the light is shifted', 'A shift would move the lines too. To turn blue into red it would need a large part of the speed of light.'],
      ['old', 'The star is old', 'Age does not take blue light out of a star at 25,000 K.'],
    ], 'dust')],
    hints: ['Which clue comes from the star’s surface, and which could change on the way?', 'Dust dims every color, but not equally.'],
    steps: () => ['The lines tell you the temperature at the surface: a hot star, blue when it set out.', 'Dust removes more blue than red, so what arrives is redder.'],
  }),
  base('2', '2.1', 'reddening', {
    title: 'Reading the dust from a color', level: 2,
    vars: { t: choice([-0.2, '−0.20'], [-0.1, '−0.10'], [0.1, '0.10'], [0.65, '0.65']), E: range(0.2, 1.4, 0.1) }, at: { t: -0.1, E: 0.6 },
    text: (T, $) => `A star’s lines say that its true color is B − V = ${T.t}. You measure ${($.t + $.E).toFixed(2)}. Find the color excess and the magnitudes of dust in V. How many times too far away would the star seem if you forgot the dust? Take A = 3.1 E(B − V).`,
    parts: [
      num('e', ($) => $.E, 'magnitudes', { label: 'color excess', traps: [[($) => $.t + $.E, 'That is the color you see. Take the true color away.']] }),
      num('A', ($) => 3.1 * $.E, 'magnitudes', { label: 'dust in V', traps: [[($) => $.E / 3.1, 'The dimming is larger than the reddening. Multiply by 3.1.']] }),
      num('x', ($) => 10 ** (0.62 * $.E), 'times', { label: 'too far by', traps: [[($) => 10 ** (1.24 * $.E), 'That is the factor in light. Distance goes as its square root.']] }),
    ],
    hints: ['Excess = color seen − true color.', 'A magnitudes of dimming look like extra distance: a factor 10^(A/5).'],
    steps: ($) => [String.raw`$E(B-V) = ${($.t + $.E).toFixed(2)}-(${$.t}) = ${n3($.E)}$`, String.raw`$A_V = 3.1\times${n3($.E)} = ${n3(3.1 * $.E)}$`, String.raw`$10^{${n3(3.1 * $.E)}/5} = ${n3(10 ** (0.62 * $.E))}$ times too far`],
    // Measure the color and the dimming from the light of a real black body.
    second: ($) => { const A = 3.1 * $.E; const f = (nm) => -2.5 * log10(behind(nm, 9000, A) / behind(nm, 9000, 0)); return { e: f(440) - f(550), A: f(550), x: sqrt(behind(550, 9000, 0) / behind(550, 9000, A)) }; },
  }),
  base('3', '2.1', 'reddening', {
    title: 'One cloud, two colors', kind: 'conceptual',
    vars: { see: choice(['side', 'You look at a dust cloud with a bright star beside it, off your line of sight. The cloud glows'], ['behind', 'You look at a star through the thin edge of a dust cloud. The star itself looks']) }, at: { see: 'side' },
    text: (T) => `${T.see} in which color, compared with the star’s own?`,
    parts: [pick('a', 'it looks', [
      ['blue', 'Bluer', 'The grains turn blue light aside more than red. From the side you get what was turned aside.'],
      ['red', 'Redder', 'The blue has been turned aside or soaked up. Straight on you get what is left.'],
      ['same', 'The same', 'That would need grains that treat every color alike.'],
    ], ($) => ($.see === 'side' ? 'blue' : 'red'))],
    hints: ['Think of the sky and of the setting Sun. One cloud of air gives both colors.', 'Ask whether the light reaches you straight or after a bounce.'],
    steps: ($) => [$.see === 'side' ? 'You see light that bounced. Blue bounces most, so the cloud is blue. This is a reflection nebula.' : 'You see light that did not bounce. It has lost more of its blue, so the star is redder.'],
  }),
  base('4', '2.1', 'reddening', {
    title: 'Through the side of a cloud', level: 3, lab: 'dust',
    vars: { thick: range(1, 8, 0.5, 'magnitudes'), off: choice([0.6, '0.60'], [0.8, '0.80'], [0.28, '0.28'], [0.96, '0.96']) }, at: { thick: 4, off: 0.8 },
    text: (T) => `A round, even dust cloud takes ${T.thick} magnitudes through its middle in V. A star’s light crosses it ${T.off} of a radius away from the middle. How many magnitudes does the star lose in V? What fraction of its V light gets through? By how much is its color B − V reddened? Take A = 3.1 E(B − V).`,
    parts: [
      num('A', ($) => $.thick * sqrt(1 - $.off ** 2), 'magnitudes', { label: 'lost in V', traps: [[($) => $.thick * (1 - $.off), 'The path through a ball does not shrink in step. Use a right triangle: √(1 − x²).'], [($) => $.thick * sqrt(1 - $.off ** 2) / 2, 'That is half the path. The light goes in and out.']] }),
      num('f', ($) => 10 ** (-0.4 * $.thick * sqrt(1 - $.off ** 2)), '', { label: 'fraction through', tol: 0.03, traps: [[($) => 10 ** (-0.4 * $.thick), 'That is through the middle.']] }),
      num('E', ($) => ($.thick * sqrt(1 - $.off ** 2)) / 3.1, 'magnitudes', { label: 'reddening', traps: [[($) => 3.1 * $.thick * sqrt(1 - $.off ** 2), 'The reddening is smaller than the dimming. Divide by 3.1.']] }),
    ],
    hints: ['Dust adds up with the length of the path inside the cloud.', 'A line that misses the middle by x radii has a path √(1 − x²) of the full width.'],
    steps: ($) => { const A = $.thick * sqrt(1 - $.off ** 2); return [String.raw`Path: $\sqrt{1-${$.off}^2} = ${n3(sqrt(1 - $.off ** 2))}$ of the width`, String.raw`$A = ${$.thick}\times${n3(sqrt(1 - $.off ** 2))} = ${n3(A)}$ magnitudes`, String.raw`Light: $10^{-0.4\times${n3(A)}} = ${n3(10 ** (-0.4 * A))}$`, String.raw`$E(B-V) = ${n3(A)}/3.1 = ${n3(A / 3.1)}$`]; },
    sim: { scenario: 'blue', setup(s, $) { s.thick = $.thick; s.off = $.off; s.lam = 550; }, read: (c) => ({ A: c.A, f: c.left, E: c.E }) },
    variety: 'The cloud and the path through it both change.',
    second: ($) => { let inside = 0; const N = 40000; for (let i = 0; i < N; i++) { const z = -1 + (2 * (i + 0.5)) / N; if (z * z + $.off ** 2 < 1) inside++; } const A = ($.thick * inside) / N; const c = through({ T: 9000, off: $.off, thick: $.thick, lam: 440 }); return { A, f: 10 ** (-0.4 * A), E: c.here - c.A }; },
  }),
  base('5', '2.1', 'reddening', {
    title: 'Distance, with the dust put right', level: 3,
    vars: { m: range(9, 14, 0.5), M: choice([-4, '−4.0'], [-2, '−2.0'], [-1, '−1.0']), E: choice([0.3, '0.30'], [0.5, '0.50'], [0.8, '0.80']) }, at: { m: 11, M: -2, E: 0.5 },
    valid: ($) => { const perKpc = (3.1 * $.E) / (10 ** (($.m - $.M - 3.1 * $.E + 5) / 5) / 1000); return perKpc > 0.25 && perKpc < 2.5; },
    text: (T) => `A blue star has V = ${T.m}. Its lines give an absolute magnitude of ${T.M}. Its color is ${T.E} magnitudes redder than it should be. Take A = 3.1 E(B − V). How far away is it, in parsecs? How many magnitudes of dust are there for each kiloparsec on the way?`,
    parts: [
      num('d', ($) => 10 ** (($.m - $.M - 3.1 * $.E + 5) / 5), 'pc', { label: 'distance', tol: 0.03, traps: [[($) => 10 ** (($.m - $.M + 5) / 5), 'That leaves out the dust.'], [($) => 10 ** (($.m - $.M - $.E + 5) / 5), 'E is the reddening. The dimming is 3.1 times as large.']] }),
      num('a', ($) => (3.1 * $.E) / (10 ** (($.m - $.M - 3.1 * $.E + 5) / 5) / 1000), 'magnitudes per kpc', { label: 'dust', tol: 0.03, traps: [[($) => (3.1 * $.E) / (10 ** (($.m - $.M + 5) / 5) / 1000), 'Use the corrected distance.']] }),
    ],
    hints: ['Turn the reddening into dimming first.', 'm − A − M = 5 log₁₀(d/10 pc).', 'Share the dimming over the distance in kpc.'],
    steps: ($) => { const A = 3.1 * $.E; const d = 10 ** (($.m - $.M - A + 5) / 5); return [String.raw`$A = 3.1\times${$.E} = ${n3(A)}$`, String.raw`$m-A-M = ${n3($.m - A - $.M)}$`, String.raw`$d = 10\times10^{${n3($.m - A - $.M)}/5} = ${n3(d)}$ pc`, String.raw`$${n3(A)}/${n3(d / 1000)} = ${n3((1000 * A) / d)}$ magnitudes per kpc. Along the disc near the Sun it is usually 1 to 2.`]; },
    second: ($) => { const d = bisect((x) => $.M + 5 * log10(x / 10) + 3.1 * $.E - $.m, 1, 1e6, 100); return { d, a: ($.m - $.M - 5 * log10(d / 10)) / (d / 1000) }; },
  }),
  base('6', '2.2', 'stromgren', {
    title: 'How big is the glow?', level: 2, lab: 'bubble',
    vars: { Q: choice([1e48, '$10^{48}$'], [3e48, '$3\\times10^{48}$'], [1e49, '$10^{49}$'], [5e49, '$5\\times10^{49}$']), n: choice([30, '30'], [300, '300'], [1000, '1000'], [3000, '3000']) }, at: { Q: 3e48, n: 300 },
    text: (T) => `A hot star gives ${T.Q} ionizing photons a second. The gas round it has ${T.n} atoms per cm³. Take α = $2.6\\times10^{-13}$ cm³/s, and 1 pc = $3.086\\times10^{18}$ cm. How big is the ball of ionized gas, in parsecs? How long does a free electron wait to be caught, in years? A year is $3.16\\times10^7$ seconds.`,
    parts: [
      num('R', ($) => glow($.Q, $.n), 'pc', { label: 'radius', tol: 0.03, traps: [[($) => cbrt((3 * $.Q) / (4 * PI * $.n * ALPHA)) / PC, 'The density is squared: it takes a proton and an electron to meet.'], [($) => 2 * glow($.Q, $.n), 'That is the width. The question asks for the radius.']] }),
      num('t', ($) => 1 / ($.n * ALPHA) / 3.156e7, 'years', { label: 'wait', tol: 0.03, traps: [[($) => 1 / ($.n * ALPHA), 'That is in seconds.']] }),
    ],
    hints: ['In balance, Q equals the catches in the whole ball: (4/3)πR³ n²α.', 'One electron among n protons waits 1/(nα).'],
    steps: ($) => [String.raw`$R^3 = \frac{3Q}{4\pi n^2\alpha} = ${n3((3 * $.Q) / (4 * PI * $.n ** 2 * ALPHA))}$ cm³`, String.raw`$R = ${n3(glow($.Q, $.n) * PC)}$ cm $= ${n3(glow($.Q, $.n))}$ pc`, String.raw`$t = \frac{1}{${$.n}\times2.6\times10^{-13}} = ${n3(1 / ($.n * ALPHA))}$ s $= ${n3(1 / ($.n * ALPHA) / 3.156e7)}$ years`],
    sim: { scenario: 'hot', setup(s, $) { s.logQ = log10($.Q); s.logn = log10($.n); s.age = 6; }, read: (c) => ({ R: c.full, t: c.trec }) },
    variety: 'The star and the gas pull the size opposite ways.',
    second: ($) => { const c = bubble({ logQ: log10($.Q), logn: log10($.n), age: 1 }); return { R: bisect((r) => simpson((x) => 4 * PI * x * x * $.n ** 2 * ALPHA * PC ** 3, 0, r, 20) - $.Q, 0, 200), t: c.years }; },
  }),
  base('7', '2.2', 'stromgren', {
    title: 'Fit the glow', kind: 'conceptual', level: 2,
    text: () => 'Two stars are alike. One lit up in gas twice as dense as the other. Both glows have settled. Which statement is right?',
    parts: [pick('a', 'the glow in denser gas', [
      ['small', 'is smaller and holds less ionized gas', 'Catches go as density squared. So the volume is a quarter, and a quarter of the volume at twice the density is half the gas.'],
      ['samegas', 'is smaller and holds the same amount of ionized gas', 'That would be so if each photon freed one electron once and for all. Electrons are caught and freed again and again, faster where it is crowded.'],
      ['same', 'is the same size', 'The photons would have to keep up with four times as many catches in the same space.'],
      ['big', 'is larger, because there is more gas to light up', 'More gas uses the photons up sooner.'],
    ], 'small')],
    hints: ['How many catches happen each second in one cubic centimetre, if you double n?', 'R³ goes as 1/n². The gas inside goes as nR³.'],
    steps: () => [String.raw`$R^3\propto 1/n^2$: the volume is a quarter.`, String.raw`Gas inside: $nR^3\propto1/n$: half.`],
  }),
  base('8', '2.2', 'stromgren', {
    title: 'How many hot stars are hiding?', level: 3,
    vars: { R: range(5, 40, 5, 'pc'), n: choice([10, '10'], [20, '20'], [50, '50']) }, valid: ($) => $.n ** 2 * $.R ** 3 > 2e6 && $.n ** 2 * $.R ** 3 < 4e7, at: { R: 20, n: 20 },
    text: (T) => `A giant glowing cloud in another galaxy has a radius of ${T.R} pc. Its gas has ${T.n} ions per cm³. How many ionizing photons does it need each second? If one hot O star gives $10^{49}$ a second, how many such stars is that? Use α = $2.6\\times10^{-13}$ cm³/s and 1 pc = $3.086\\times10^{18}$ cm.`,
    parts: [
      num('Q', ($) => (4 / 3) * PI * ($.R * PC) ** 3 * $.n ** 2 * ALPHA, 'per second', { label: 'photons', tol: 0.03, traps: [[($) => (4 / 3) * PI * ($.R * PC) ** 3 * $.n * ALPHA, 'Catches go as n². Square the density.'], [($) => (4 / 3) * PI * $.R ** 3 * $.n ** 2 * ALPHA, 'Put the radius in centimetres.']] }),
      num('N', ($) => ((4 / 3) * PI * ($.R * PC) ** 3 * $.n ** 2 * ALPHA) / 1e49, 'stars', { label: 'hot stars', tol: 0.03 }),
    ],
    hints: ['Work the size formula backwards: count the catches in the whole ball.', 'Volume in cm³, times n², times α.'],
    steps: ($) => { const V = (4 / 3) * PI * ($.R * PC) ** 3; const Q = V * $.n ** 2 * ALPHA; return [String.raw`Volume: $\frac43\pi(${n3($.R * PC)})^3 = ${n3(V)}$ cm³`, String.raw`$Q = ${n3(V)}\times${$.n}^2\times2.6\times10^{-13} = ${n3(Q)}$ per second`, `That is the work of about ${say(Q / 1e49)} hot stars. They are a young cluster.`]; },
    second: ($) => { const Q = 1e49 * ($.R / stromgren(1e49, $.n)) ** 3; return { Q, N: Q / 1e49 }; },
  }),
  base('9', '2.2', 'stromgren', {
    title: 'Can this photon free an electron?', level: 2,
    variety: 'Some photons can free an electron and some cannot.',
    vars: { lam: choice([60, '60'], [75, '75'], [85, '85'], [50, '50'], [105, '105'], [122, '122'], [150, '150']) }, at: { lam: 75 },
    text: (T) => `A photon has a wavelength of ${T.lam} nm. Its energy in eV is 1240 divided by the wavelength in nm. Hydrogen holds its electron with 13.6 eV. What is the photon’s energy? Can it ionize hydrogen from its lowest level?`,
    parts: [
      num('E', ($) => 1240 / $.lam, 'eV', { label: 'energy', traps: [[($) => $.lam / 1240, 'Turn it over: short waves have more energy.'], [($) => Math.abs(1240 / $.lam - 13.6), 'That is the difference from 13.6 eV. The question asks for the photon’s own energy.']] }),
      pick('a', 'it can ionize hydrogen', [['yes', 'Yes, with some energy left over', 'The electron leaves with the rest as speed. That is what heats the gas.'], ['no', 'No', 'It falls short of 13.6 eV. A second photon does not help, because the atom does not save up.']], ($) => (1240 / $.lam > 13.6 ? 'yes' : 'no')),
    ],
    hints: ['Divide 1240 by the wavelength.', 'Compare with 13.6 eV.'],
    steps: ($) => [String.raw`$E = 1240/${$.lam} = ${n3(1240 / $.lam)}$ eV`, 1240 / $.lam > 13.6 ? `That is ${n3(1240 / $.lam - 13.6)} eV more than needed.` : 'That is under 13.6 eV, so the electron stays in the atom.', String.raw`The border is at $1240/13.6 = 91.2$ nm.`],
    second: ($) => ({ E: (6.62607e-34 * 2.99792458e8) / ($.lam * 1e-9) / 1.602177e-19 }),
  }),
  base('10', '2.2', 'stromgren', {
    title: 'Where does the pink come from?', kind: 'conceptual',
    text: () => 'The stars in the middle of an H II region are blue. The gas glows pink. Where does the red light in the glow come from?',
    parts: [pick('a', 'the red light', [
      ['fall', 'From electrons dropping through the levels of hydrogen after protons catch them', 'One of those steps gives light at 656 nm. The star’s ultraviolet pays for it.'],
      ['bounce', 'From the stars’ light bouncing off dust', 'That light would be blue.'],
      ['hot', 'From the gas glowing like a red-hot poker', 'The gas is at 10,000 K and far too thin to glow that way. Its light comes in narrow lines.'],
      ['shift', 'From a redshift, because the gas flies away', 'The gas moves at tens of km/s. That shifts a line by a hair, not across the rainbow.'],
    ], 'fall')],
    hints: ['Look at the spectrum: it has bright lines.', 'What happens to an electron after it is caught?'],
    steps: () => ['Ultraviolet frees the electron. A proton catches it. It steps down through the levels, and the step from the third to the second gives 656 nm, which is red.'],
  }),
  base('11', '2.3', 'line21', {
    title: 'A cloud on the radio', level: 2,
    vars: { f: choice([0.2, 'a'], [0.35, 'b'], [0.5, 'c'], [0.65, 'd'], [0.8, 'e']), way: choice(['low', 'lower'], ['high', 'higher']) }, at: { f: 0.5, way: 'high' },
    derive: ($) => ({ seen: (1420.406 + ($.way === 'low' ? -1 : 1) * $.f).toFixed(3) }),
    text: (T, $) => `Hydrogen at rest gives a line at 1420.406 MHz. From a cloud in the disc it arrives at ${$.seen} MHz. How fast does the cloud move along our line of sight, in km/s? Light travels at 299,792 km/s. Which way does it go?`,
    parts: [
      num('v', ($) => (299792.458 * $.f) / 1420.406, 'km/s', { label: 'speed', traps: [[($) => 299792.458 * $.f, 'Divide the shift by the line’s frequency first.'], [($) => (299792.458 * $.f) / 21.1, 'The shift is in MHz. Divide it by 1420 MHz, not by the 21 cm.']] }),
      pick('a', 'it moves', [['away', 'Away from us', 'A lower frequency is a longer wave: the gap is growing.'], ['toward', 'Toward us', 'A higher frequency is a shorter wave: the gap is closing.']], ($) => ($.way === 'low' ? 'away' : 'toward')),
    ],
    hints: ['v/c = Δf/f.', 'A siren drops in pitch as it goes away.'],
    steps: ($) => [String.raw`$\Delta f = ${$.f}$ MHz`, String.raw`$v = 299{,}792\times${$.f}/1420.406 = ${n3((299792.458 * $.f) / 1420.406)}$ km/s`, $.way === 'low' ? 'The frequency is lower, so the cloud recedes.' : 'The frequency is higher, so the cloud approaches.'],
    second: ($) => { const lam = (f) => 299792.458 / f; return { v: (299792.458 * Math.abs(lam(1420.406 - $.f) - lam(1420.406 + $.f))) / 2 / lam(1420.406) }; },
  }),
  base('12', '2.3', 'line21', {
    title: 'A rare event that never stops', kind: 'conceptual',
    text: () => 'A hydrogen atom waits about 11 million years before it gives off a 21 cm photon. Radio telescopes hear the line all the time. How can both be true?',
    parts: [pick('a', 'the reason', [
      ['many', 'There are so many atoms that some are always flipping', 'One Sun of hydrogen holds more than 10⁵⁷ atoms. Even one in 10¹⁵ each second is a flood.'],
      ['loud', 'Each photon carries a great deal of energy', 'Each carries about a millionth of the energy of one photon of visible light.'],
      ['young', 'The Galaxy started flipping 11 million years ago', 'Atoms are knocked back up by collisions. The supply has never run out.'],
      ['bright', 'Starlight makes the atoms flip at once', 'Passing starlight does not shorten the wait.'],
    ], 'many')],
    hints: ['Think of a lottery that almost nobody wins, and that a whole country plays.', 'How many atoms are in one Sun of gas?'],
    steps: () => [String.raw`One Sun of hydrogen has $2\times10^{30}/(1.67\times10^{-27}) = 1.2\times10^{57}$ atoms.`, String.raw`At about $3\times10^{-15}$ per second each, that is some $10^{42}$ flips every second.`],
  }),
  base('13', '2.3', 'line21', {
    title: 'Weighing gas by its hiss', level: 3,
    vars: { P: choice([1, '1.0'], [2, '2.0'], [5, '5.0'], [8, '8.0']), e: choice([22, 'a'], [23, 'b'], [24, 'c']) }, at: { P: 5, e: 23 },
    text: (T, $) => `A cloud gives $${$.P === 1 ? '' : `${$.P}\\times`}10^{${$.e}}$ W in the 21 cm line. Each photon carries $9.41\\times10^{-25}$ J. An atom in the upper state gives one off with a chance of $2.9\\times10^{-15}$ per second, and three atoms in four are in that state. How many hydrogen atoms does the cloud hold? How many Suns do they weigh? An atom is $1.67\\times10^{-27}$ kg and the Sun is $1.99\\times10^{30}$ kg.`,
    parts: [
      num('N', ($) => ($.P * 10 ** $.e) / 9.41e-25 / 2.9e-15 / 0.75, 'atoms', { label: 'atoms', tol: 0.03, traps: [[($) => ($.P * 10 ** $.e) / 9.41e-25, 'That is the number of photons each second. Each atom gives one only rarely.'], [($) => (0.75 * $.P * 10 ** $.e) / 9.41e-25 / 2.9e-15, 'Only three in four can flip, so there are more atoms than that. Divide by 0.75.']] }),
      num('M', ($) => (($.P * 10 ** $.e) / 9.41e-25 / 2.9e-15 / 0.75) * (1.67e-27 / 1.99e30), 'Suns', { label: 'mass', tol: 0.03 }),
    ],
    hints: ['Power ÷ energy of a photon = photons each second.', 'Photons each second = ¾ × atoms × chance per second.'],
    steps: ($) => { const g = ($.P * 10 ** $.e) / 9.41e-25; const N = g / 2.9e-15 / 0.75; return [String.raw`Photons each second: $${n3(g)}$`, String.raw`Atoms: $\frac{${n3(g)}}{0.75\times2.9\times10^{-15}} = ${n3(N)}$`, String.raw`Mass: $${n3(N)}\times1.67\times10^{-27}$ kg $= ${n3((N * 1.67e-27) / 1.99e30)}$ Suns`, 'The gas does not need to be warm or lit. This is how the cold gas of a galaxy is weighed.']; },
    second: ($) => { const perSun = (1.99e30 / 1.67e-27) * 0.75 * 2.9e-15 * 9.41e-25; const M = ($.P * 10 ** $.e) / perSun; return { M, N: M * (1.99e30 / 1.67e-27) }; },
  }),
  base('14', '2.3', 'line21', {
    title: 'What the 21 cm line shows', kind: 'conceptual',
    text: () => 'Why did astronomers use the 21 cm line, and not visible light, to trace the disc beyond the center of the Galaxy?',
    parts: [pick('a', 'the reason', [
      ['dust', 'Radio waves pass the dust, and the line also gives the speed of the gas', 'The grains are far smaller than 21 cm. And one sharp line makes a good speedometer.'],
      ['nolight', 'There are no stars on the far side', 'There are billions. Dust hides them.'],
      ['hotter', 'Only hot gas is found there', 'The line comes from cold, neutral hydrogen.'],
      ['faster', 'Radio waves get here sooner', 'They travel at the speed of light, as visible light does.'],
    ], 'dust')],
    hints: ['What stops visible light in the disc?', 'Compare the wave with a grain of dust.'],
    steps: () => ['Dust takes more than 30 magnitudes of visible light between us and the center. A wave 21 cm long passes the grains untouched.'],
  }),
  base('15', '2.4', 'pressure', {
    title: 'Side by side', level: 2,
    vars: { T1: choice([50, '50'], [80, '80'], [100, '100']), n1: range(20, 50, 5), T2: choice([6000, '6000'], [8000, '8000'], [1e6, 'a million'], [3e6, '3 million']) }, at: { T1: 80, n1: 30, T2: 1e6 },
    text: (T) => `A cold cloud at ${T.T1} K has ${T.n1} atoms per cm³. It floats at rest in gas at ${T.T2} K. How many particles per cm³ does the hot gas have, if the two balance? How many times denser is the cloud?`,
    parts: [
      num('n', ($) => ($.n1 * $.T1) / $.T2, 'per cm³', { label: 'hot gas', traps: [[($) => ($.n1 * $.T2) / $.T1, 'Hotter gas needs fewer particles to push as hard. Turn the ratio over.']] }),
      num('x', ($) => $.T2 / $.T1, 'times', { label: 'cloud is denser by', traps: [[($) => $.n1, 'That is the cloud’s density. Divide it by the density of the hot gas.']] }),
    ],
    hints: ['Equal push means equal nT.', 'n₂ = n₁T₁/T₂.'],
    steps: ($) => [String.raw`$n_1T_1 = ${$.n1}\times${$.T1} = ${n3($.n1 * $.T1)}$`, String.raw`$n_2 = ${n3($.n1 * $.T1)}/${n3($.T2)} = ${n3(($.n1 * $.T1) / $.T2)}$ per cm³`, String.raw`Ratio: $${n3($.T2)}/${$.T1} = ${n3($.T2 / $.T1)}$`],
    second: ($) => { const k = 1.380649e-23; const P = $.n1 * 1e6 * k * $.T1; const n = P / (k * $.T2) / 1e6; return { n, x: $.n1 / n }; },
  }),
  base('16', '2.4', 'pressure', {
    title: 'Which telescope?', kind: 'conceptual',
    vars: { gas: choice(['x', 'gas at three million kelvin, thrown out by old supernovae'], ['co', 'a molecular cloud at 10 K'], ['hi', 'cold atomic hydrogen at 80 K'], ['ha', 'gas at 10,000 K round a cluster of new O stars']) }, at: { gas: 'co' },
    text: (T) => `You want a map of ${T.gas}. What should you look for?`,
    parts: [pick('a', 'look for', [
      ['x', 'X-rays', 'Particles at millions of degrees hit hard enough to make X-rays.'],
      ['co', 'Radio lines of carbon monoxide', 'Molecular hydrogen hardly shines when cold. The carbon monoxide mixed in does.'],
      ['hi', 'The 21 cm line', 'Single atoms of hydrogen in their lowest level give this line.'],
      ['ha', 'Red light at 656 nm', 'Electrons caught by protons give it on their way down.'],
    ], ($) => $.gas)],
    hints: ['Is the hydrogen in molecules, in atoms, or ionized?', 'Hotter gas gives off shorter waves.'],
    steps: ($) => [{ x: 'A few million kelvin is hot enough for X-rays. The gas is so thin that little else shows.', co: 'At 10 K the hydrogen is in molecules, and they are dark. Carbon monoxide is the tracer.', hi: 'Neutral, single atoms: the 21 cm line.', ha: 'The stars ionize the gas. Each catch can give red light at 656 nm.' }[$.gas]],
  }),
  base('17', '2.4', 'pressure', {
    title: 'How fast are the atoms?', level: 2,
    vars: { T: choice([80, '80'], [8000, '8000'], [1e6, 'a million'], [1e4, '10,000']), what: choice([1, 'hydrogen atoms'], [16, 'oxygen atoms']) }, at: { T: 8000, what: 16 },
    text: (T, $) => `A typical hydrogen atom in gas at temperature T moves at 0.1573 √T km/s, with T in kelvin. How fast do hydrogen atoms move in gas at ${T.T} K? How fast do ${$.what === 1 ? 'oxygen atoms, each 16 times as heavy,' : 'the oxygen atoms mixed in, each 16 times as heavy,'} move?`,
    parts: [
      num('h', ($) => 0.1573 * sqrt($.T), 'km/s', { label: 'hydrogen', traps: [[($) => 0.1573 * $.T, 'Take the square root of the temperature.']] }),
      num('o', ($) => (0.1573 * sqrt($.T)) / 4, 'km/s', { label: 'oxygen', traps: [[($) => (0.1573 * sqrt($.T)) / 16, 'Equal energy means mv² is the same. So v goes as one over the square root of the mass: a quarter.']] }),
    ],
    hints: ['Put T in and take the root.', 'Each kind of atom has the same average energy.'],
    steps: ($) => [String.raw`$v_H = 0.1573\sqrt{${n3($.T)}} = ${n3(0.1573 * sqrt($.T))}$ km/s`, String.raw`$v_O = ${n3(0.1573 * sqrt($.T))}/\sqrt{16} = ${n3((0.1573 * sqrt($.T)) / 4)}$ km/s`, 'Light atoms make wide lines, because they move faster.'],
    second: ($) => { const v = (m) => sqrt((3 * 1.380649e-23 * $.T) / (m * 1.6735e-27)) / 1000; return { h: v(1), o: v(16) }; },
  }),
  base('18', '2.5', 'jeans', {
    title: 'Hold or fall?', level: 2, lab: 'collapse',
    variety: 'Some clouds hold and some fall.',
    vars: { M: choice([2, '2'], [8, '8'], [40, '40'], [200, '200'], [1000, '1000']), T: choice([8, '8'], [15, '15'], [20, '20'], [40, '40']), n: choice([300, '300'], [3000, '3000'], [30000, '30,000']) },
    valid: ($) => Math.abs(log10($.M / limit($.T, $.n))) > 0.15, at: { M: 40, T: 20, n: 3000 },
    text: (T) => `A cloud holds ${T.M} Suns of gas at ${T.T} K, with ${T.n} particles per cm³. Warmth can hold up 17 Suns at 10 K and 1000 per cm³. What is the limit for this cloud, in Suns? Does it fall? If nothing holds it, how long does the fall take? It takes 1.07 million years at 1000 per cm³.`,
    parts: [
      num('m', ($) => limit($.T, $.n), 'Suns', { label: 'limit', tol: 0.03, traps: [[($) => 17 * ($.T / 10) * sqrt(1000 / $.n), 'The temperature goes in to the power 3/2.'], [($) => 17 * ($.T / 10) ** 1.5 * sqrt($.n / 1000), 'Denser gas has a smaller limit. Turn that ratio over.']] }),
      pick('a', 'the cloud', [['falls', 'Falls', 'It weighs more than its warmth can hold.'], ['holds', 'Holds itself up', 'It weighs less than the limit, so its warmth wins.']], ($) => ($.M > limit($.T, $.n) ? 'falls' : 'holds')),
      num('t', ($) => fall($.n), 'million years', { label: 'fall time', tol: 0.03, traps: [[($) => (1.07 * 1000) / $.n, 'The time goes as one over the square root of the density.']] }),
    ],
    hints: ['M_J ∝ T^(3/2) n^(−1/2).', 'Compare the cloud’s mass with the limit.', 'The fall time depends on density alone.'],
    steps: ($) => [String.raw`$M_J = 17\times${n3($.T / 10)}^{3/2}\times\sqrt{1000/${$.n}} = ${n3(limit($.T, $.n))}$ Suns`, $.M > limit($.T, $.n) ? `${$.M} Suns is more than that. It falls.` : `${$.M} Suns is less than that. It holds.`, String.raw`$t = 1.07\times\sqrt{1000/${$.n}} = ${n3(fall($.n))}$ million years${$.M > limit($.T, $.n) ? '' : ', if its warmth were taken away'}`],
    sim: { scenario: 'cloud', setup(s, $) { s.logM = log10($.M); s.T = $.T; s.logn = log10($.n); }, read: (c) => ({ m: c.MJ }) },
    second: ($) => { const c = collapse({ logM: 1, T: $.T, logn: log10($.n) }); return { m: c.RJ ** 3 * (4 / 3) * PI * ($.n * 2.33 * 1.6735e-27 * 1e6) * (3.0857e16 ** 3) / 1.98841e30, t: c.fall * (1.07 / 1.06601) }; },
  }),
  base('19', '2.5', 'jeans', {
    title: 'How long is a fall?', level: 1,
    vars: { k: choice([4, 'four'], [9, 'nine'], [16, 'sixteen'], [100, 'a hundred']), t: choice([1.07, '1.07'], [0.6, '0.60'], [2.1, '2.1']) }, at: { k: 9, t: 2.1 },
    text: (T) => `A cloud would fall in on itself in ${T.t} million years. Part of it is ${T.k} times as dense as the rest. How long does that part take, in million years? By what factor is its Jeans mass smaller, at the same temperature?`,
    parts: [
      num('t', ($) => $.t / sqrt($.k), 'million years', { label: 'its fall time', traps: [[($) => $.t / $.k, 'Time goes as one over the square root of the density.'], [($) => $.t * sqrt($.k), 'Denser gas pulls harder on itself and falls sooner.']] }),
      num('x', ($) => sqrt($.k), 'times', { label: 'limit smaller by', traps: [[($) => $.k ** 1.5, 'The power 3/2 belongs to the temperature. Density goes in as a square root.']] }),
    ],
    hints: ['t ∝ 1/√ρ.', 'M_J ∝ 1/√n at a fixed temperature.'],
    steps: ($) => [String.raw`$t = ${$.t}/\sqrt{${$.k}} = ${n3($.t / sqrt($.k))}$ million years`, String.raw`$M_J$ is smaller by $\sqrt{${$.k}} = ${n3(sqrt($.k))}$`, 'The dense part runs ahead, and it can break into smaller pieces.'],
    second: ($) => { const r = (n) => collapse({ logM: 2, T: 10, logn: log10(n) }); const [a, b] = [r(1000), r(1000 * $.k)]; return { t: ($.t * b.fall) / a.fall, x: a.MJ / b.MJ }; },
  }),
  base('20', '2.5', 'jeans', {
    title: 'Why stars come in clusters', kind: 'conceptual', level: 2,
    text: () => 'A cold cloud of 1000 Suns starts to fall. It can still shed its heat, so it stays at 10 K. Why does it end as many stars and not as one?',
    parts: [pick('a', 'the reason', [
      ['jeans', 'As the density goes up the Jeans mass goes down, so small pieces can fall by themselves', 'At a fixed temperature the limit goes as one over the square root of the density.'],
      ['heat', 'It gets hot, and the heat breaks it apart', 'The heat leaks out while the gas is thin. Heat would stop small pieces from falling.'],
      ['push', 'Pieces push each other away by gravity', 'Gravity only pulls.'],
      ['time', 'The heavier pieces fall faster, so they separate', 'Fall time depends on density and not on mass.'],
    ], 'jeans')],
    hints: ['Which of T and n changes as it falls?', 'What does that do to the smallest mass that can fall?'],
    steps: () => [String.raw`With $T$ fixed, $M_J\propto n^{-1/2}$. At 10,000 times the density the limit is 100 times smaller: 17 Suns becomes 0.17.`, 'The splitting stops when the gas gets so thick that its heat can no longer leave.'],
  }),
  base('21', '2.5', 'jeans', {
    title: 'Stars are slow to form', level: 3,
    vars: { M: choice([0.5, '0.5'], [1, '1.0'], [2, '2.0']), n: choice([100, '100'], [200, '200'], [300, '300']), r: range(1, 4, 0.5) }, at: { M: 1, n: 200, r: 2 },
    text: (T) => `A spiral galaxy has ${T.M} billion Suns of molecular gas, with ${T.n} particles per cm³ on average. Stars form at ${T.r === '1' ? 'a rate of 1 Sun' : `a rate of ${T.r} Suns`} a year. If all the gas fell freely, in how many million years would it fall, and how many Suns of stars would form each year? What percent of that is the real rate? A cloud of 1000 per cm³ falls in 1.07 million years.`,
    parts: [
      num('t', ($) => fall($.n), 'million years', { label: 'fall time', tol: 0.03, traps: [[($) => 1.07 * sqrt($.n / 1000), 'Thin gas takes longer. Turn the ratio over.']] }),
      num('R', ($) => ($.M * 1e9) / (fall($.n) * 1e6), 'Suns a year', { label: 'if it all fell', tol: 0.03, traps: [[($) => ($.M * 1e9) / fall($.n), 'The fall time is in millions of years.']] }),
      num('p', ($) => (100 * $.r * fall($.n) * 1e6) / ($.M * 1e9), 'percent', { label: 'real rate', tol: 0.03, traps: [[($) => ($.r * fall($.n) * 1e6) / ($.M * 1e9), 'Times 100 for percent.']] }),
    ],
    hints: ['t = 1.07 √(1000/n) million years.', 'Rate = gas ÷ fall time.', 'Compare the real rate with that one.'],
    steps: ($) => { const R = ($.M * 1e9) / (fall($.n) * 1e6); return [String.raw`$t = 1.07\sqrt{1000/${$.n}} = ${n3(fall($.n))}$ million years`, String.raw`$${n3($.M * 1e9)}/(${n3(fall($.n))}\times10^6) = ${n3(R)}$ Suns a year`, String.raw`$${$.r}/${n3(R)} = ${n3((100 * $.r) / R)}$ percent`, 'Something holds the gas up. Swirling motion and magnetism do part of it, and young stars blow clouds apart.']; },
    second: ($) => { const t = collapse({ logM: 3, T: 10, logn: log10($.n) }).fall * (1.07 / 1.06601); const perYear = ($.M * 1000) / t; return { t, R: perYear, p: $.r / (perYear / 100) }; },
  }),
];
