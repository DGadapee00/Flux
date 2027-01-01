/** Unit 6 bank: galaxies together. `second` finds each number another way. */
import { cluster, grip, images, lens, ringOf, sinking } from '@flux/subjects/physics/galaxy-groups.js';
import { G_KPC, MYR_PER, bisect, simpson } from '@flux/subjects/physics/galaxy-units.js';
import { choice, inUnit, n3, num, pick, range } from './kit.js';

const base = inUnit('u6');
const { sqrt, PI, cbrt, log10, abs } = Math;
const G = 4.3e-6;
const GSAY = 'Take G = $4.30\\times10^{-6}$ kpc (km/s)² per Sun.';
const KSAY = 'One kpc at 1 km/s takes 978 million years.';
const RING = 'Use $\\theta_E = \\sqrt{\\frac{M}{1.23\\times10^{11}}\\,\\frac{D_S-D_L}{D_LD_S}}$ in arcseconds, with M in Suns and distances in Gpc.';
const ring = (M, a, b) => sqrt((M / 1.23e11) * ((b - a) / (a * b)));
const fall = (m, r) => ((1.17 * r * r * 230) / (3 * G * m)) * 0.978;

export const U6 = [
  base('1', '6.1', 'crossing', {
    title: 'Who lives in the crowd?', kind: 'conceptual',
    vars: { where: choice(['mid', 'in the packed middle of a rich cluster'], ['out', 'in a thin region with few neighbors']) }, at: { where: 'mid' },
    text: (T) => `You pick a large galaxy at random ${T.where}. What is it most likely to be?`,
    parts: [pick('a', 'most likely', [
      ['mid', 'An elliptical or an S0, yellow and poor in cold gas', 'Crowds merge galaxies and strip their gas.'],
      ['out', 'A spiral, with cold gas and young stars', 'Left alone, a disc keeps its gas and its order.'],
      ['irr', 'An irregular', 'Irregulars are common, but they are small.'],
    ], ($) => $.where)],
    hints: ['What happens to a spiral’s cold gas in a place full of hot gas?', 'Where do galaxies meet most often?'],
    steps: ($) => [$.where === 'mid' ? 'In the middle of a cluster, galaxies have lost their gas to the hot gas around them, and many have merged. Spirals are rare there.' : 'Away from crowds, discs are left in peace. Most large galaxies there are spirals.'],
  }),
  base('2', '6.1', 'crossing', {
    title: 'Time to cross', level: 2,
    variety: 'Some have had time to settle and some have not.',
    vars: { D: choice([1000, '1'], [2000, '2'], [3000, '3'], [5000, '5']), v: choice([300, '300'], [800, '800'], [1200, '1200'], [1500, '1500']) }, at: { D: 2000, v: 1200 },
    valid: ($) => abs(13 / (($.D * 0.978) / $.v) / 3 - 1) > 0.15,
    text: (T) => `A cluster of galaxies is ${T.D} million parsecs across. Its galaxies move at about ${T.v} km/s. ${KSAY} How many billion years does one need to cross it? How many crossings fit in 13 billion years? A cluster needs about three to settle. Has this one had the time?`,
    parts: [
      num('t', ($) => ($.D * 0.978) / $.v, 'billion years', { label: 'one crossing', traps: [[($) => ($.D * 978) / $.v, 'That is in millions of years.']] }),
      num('n', ($) => (13 * $.v) / ($.D * 0.978), 'crossings', { label: 'in 13 billion years', traps: [[($) => ($.D * 0.978) / $.v / 13, 'Turn it over: 13 ÷ one crossing.']] }),
      pick('a', 'settled', [['yes', 'It has had time', 'It has had more than three crossings.'], ['no', 'Not yet', 'It has had fewer than three crossings.']], ($) => ((13 * $.v) / ($.D * 0.978) > 3 ? 'yes' : 'no')),
    ],
    hints: ['Put the width in kpc. A million parsecs is 1000 kpc.', 'Time = distance ÷ speed, times 978 million years.'],
    steps: ($) => [String.raw`$${$.D}\times978/${$.v} = ${n3(($.D * 978) / $.v)}$ million years`, String.raw`$13/${n3(($.D * 0.978) / $.v)} = ${n3((13 * $.v) / ($.D * 0.978))}$`],
    second: ($) => { const t = (($.D * 3.0856776e16) / $.v) / 3.15576e16; return { t, n: 13 / t }; },
  }),
  base('3', '6.1', 'crossing', {
    title: 'Collision course?', level: 2,
    vars: { d: range(200, 800, 100, 'kpc'), v: range(80, 200, 20, 'km/s') }, at: { d: 400, v: 100 },
    text: (T) => `Two large galaxies in a group are ${T.d} kpc apart. The Doppler shift says that they come closer at ${T.v} km/s. ${KSAY} If that speed stayed the same and there were no sideways motion, in how many billion years would they meet? Gravity pulls them together all the way. Would they in fact meet sooner or later than that?`,
    parts: [
      num('t', ($) => ($.d * 0.978) / $.v, 'billion years', { label: 'they meet in', traps: [[($) => ($.d * 978) / $.v, 'That is in millions of years.'], [($) => ($.v * 0.978) / $.d, 'Distance ÷ speed.']] }),
      pick('a', 'with gravity', [['soon', 'Sooner', 'The speed grows as they fall.'], ['late', 'Later', 'That would need gravity to slow them down. They are falling toward each other.']], 'soon'),
    ],
    hints: ['Time = distance ÷ speed.', 'What does gravity do to two things that fall toward each other?'],
    steps: ($) => [String.raw`$${$.d}\times978/${$.v} = ${n3(($.d * 978) / $.v)}$ million years`, 'Gravity speeds them up, so the real time is shorter. Sideways motion could still make them miss on the first pass. It is hard to measure, because the Doppler shift does not show it.'],
    second: ($) => ({ t: (($.d * 3.0856776e16) / $.v) / 3.15576e16 }),
  }),
  base('4', '6.2', 'virial', {
    title: 'Weigh a swarm', level: 2,
    vars: { s: range(500, 1200, 100, 'km/s'), R: range(600, 1500, 100, 'kpc'), N: choice([100, '100'], [300, '300'], [800, '800']) }, at: { s: 700, R: 800, N: 300 },
    valid: ($) => { const x = (5 * $.s ** 2 * $.R) / G / ($.N * 5e10); return x > 15 && x < 150; },
    text: (T) => `A round cluster is ${T.R} kpc in radius. Along our line of sight its galaxies have a spread of speeds of ${T.s} km/s. What mass holds it together? Use $M = 5\\sigma^2R/G$. ${GSAY} It has ${T.N} galaxies, with about 50 billion Suns of stars in each. How many times the mass of the stars is the whole?`,
    parts: [
      num('M', ($) => (5 * $.s ** 2 * $.R) / G, 'Suns', { label: 'whole mass', traps: [[($) => (5 * $.s * $.R) / G, 'The speed is squared.'], [($) => ($.s ** 2 * $.R) / G, 'The factor 5 comes from three directions and the shape of the ball.']] }),
      num('x', ($) => (5 * $.s ** 2 * $.R) / G / ($.N * 5e10), 'times', { label: 'whole ÷ stars', traps: [[($) => (5 * $.s ** 2 * $.R) / G / 5e10, 'Use the stars of all the galaxies.']] }),
    ],
    hints: ['Put in kpc, km/s and G as given. The answer is in Suns.', 'Stars: number of galaxies × 50 billion.'],
    steps: ($) => { const M = (5 * $.s ** 2 * $.R) / G; return [String.raw`$M = \frac{5\times${$.s}^2\times${$.R}}{4.30\times10^{-6}} = ${n3(M)}$ Suns`, String.raw`Stars: $${$.N}\times5\times10^{10} = ${n3($.N * 5e10)}$ Suns`, String.raw`$${n3(M)}/${n3($.N * 5e10)} = ${n3(M / ($.N * 5e10))}$`]; },
    second: ($) => { const M = bisect((lm) => 0.6 * G_KPC * 10 ** lm / $.R - 3 * $.s ** 2, 10, 18, 100); return { M: 10 ** M, x: cluster($.s, $.R) / ($.N * 5e10) }; },
  }),
  base('5', '6.2', 'virial', {
    title: 'What a cluster is made of', level: 1,
    vars: { M: choice([1e14, '100'], [3e14, '300'], [6e14, '600'], [1e15, '1000']) }, at: { M: 6e14 },
    variety: 'From a small cluster to one of the largest known.',
    text: (T) => `A cluster holds ${T.M} trillion Suns in all. About 1% is in galaxies, 9% is hot gas and the rest is dark. How many Suns of galaxies are there? How many of gas? How many galaxies the size of ours, with 60 billion Suns of stars and gas, would the first figure make?`,
    parts: [
      num('s', ($) => 0.01 * $.M, 'Suns', { label: 'in galaxies', traps: [[($) => 0.1 * $.M, 'That is galaxies and gas together.']] }),
      num('g', ($) => 0.09 * $.M, 'Suns', { label: 'in hot gas', traps: [[($) => 0.9 * $.M, 'That is the dark matter.']] }),
      num('n', ($) => (0.01 * $.M) / 6e10, 'galaxies', { label: 'galaxies like ours' }),
    ],
    hints: ['A trillion is 10¹².', 'Divide the mass in galaxies by 6 × 10¹⁰.'],
    steps: ($) => [String.raw`$0.01\times${n3($.M)} = ${n3(0.01 * $.M)}$`, String.raw`$0.09\times${n3($.M)} = ${n3(0.09 * $.M)}$`, String.raw`$${n3(0.01 * $.M)}/(6\times10^{10}) = ${n3((0.01 * $.M) / 6e10)}$`, 'Most of the ordinary matter in a cluster is the gas between the galaxies.'],
    second: ($) => { const part = $.M / 100; return { s: part, g: $.M - 90 * part - part, n: part / 6e10 }; },
  }),
  base('6', '6.2', 'virial', {
    title: 'Held or not?', kind: 'conceptual', level: 2,
    text: () => 'The galaxies of a cluster move so fast that their own stars and gas could not hold them. How do we know that the cluster is not flying apart this very moment?',
    parts: [pick('a', 'because', [
      ['time', 'It would have scattered within a few billion years, yet we see many clusters, and old ones', 'So something must hold them. The masses from lenses agree.'],
      ['blue', 'The galaxies all come toward us', 'They move every which way about the average.'],
      ['still', 'We see them at rest in pictures', 'They move. They are too far away for it to show in a human lifetime.'],
      ['red', 'Clusters that fly apart would be red', 'Color tells of stars and dust, not of this.'],
    ], 'time')],
    hints: ['How long does a galaxy need to cross the cluster?', 'If nothing held them, how many clusters should be left by now?'],
    steps: () => ['At 1000 km/s a galaxy covers a million parsecs in a billion years. Without hidden mass the clusters would be long gone.'],
  }),
  base('7', '6.2', 'virial', {
    title: 'The glow between the galaxies', level: 2,
    vars: { s: range(400, 1200, 100, 'km/s') }, at: { s: 800 },
    variety: 'Small groups shine in soft X-rays and large clusters in hard ones.',
    text: (T) => `The hot gas in a cluster moves about as fast as the galaxies do, so $kT = m\\sigma^2$. Take $m = 1.0\\times10^{-27}$ kg for an average particle and $k = 1.38\\times10^{-23}$ J/K. The galaxies have a spread of ${T.s} km/s. How hot is the gas, in millions of kelvin? In what light do you look for it?`,
    parts: [
      num('T', ($) => (1e-27 * ($.s * 1e3) ** 2) / 1.38e-23 / 1e6, 'million K', { label: 'temperature', traps: [[($) => (1e-27 * $.s ** 2) / 1.38e-23 / 1e6, 'Put the speed in metres each second.'], [($) => (1e-27 * $.s * 1e3) / 1.38e-23 / 1e6, 'The speed is squared.']] }),
      pick('a', 'look in', [['x', 'X-rays', 'Gas at tens of millions of kelvin gives X-rays.'], ['r', 'The 21 cm line', 'That comes from cold hydrogen atoms. Here the atoms are torn apart.'], ['v', 'Visible light', 'The Sun’s surface does that, at under 6000 K.']], 'x'),
    ],
    hints: ['Speed in m/s first.', 'Hotter things give shorter waves.'],
    steps: ($) => [String.raw`$m\sigma^2 = 1.0\times10^{-27}\times(${n3($.s * 1e3)})^2 = ${n3(1e-27 * ($.s * 1e3) ** 2)}$ J`, String.raw`$T = ${n3(1e-27 * ($.s * 1e3) ** 2)}/(1.38\times10^{-23}) = ${n3((1e-27 * ($.s * 1e3) ** 2) / 1.38e-23)}$ K`],
    second: ($) => ({ T: bisect((t) => sqrt((1.38e-23 * t * 1e6) / 1e-27) / 1e3 - $.s, 0.1, 1e4, 100) }),
  }),
  base('8', '6.3', 'lens', {
    title: 'Same arc, same galaxy?', kind: 'conceptual', level: 2,
    text: () => 'Two blue arcs lie on opposite sides of a cluster. You suspect they are two images of one far galaxy. What would convince you best?',
    parts: [pick('a', 'the best test', [
      ['spec', 'Both have the same spectrum, line for line and with the same shift', 'Two separate galaxies would differ in distance, and so in shift.'],
      ['blue', 'Both are blue', 'Many far galaxies are blue.'],
      ['size', 'Both are the same size', 'The lens stretches the two images differently. They need not match.'],
      ['dist', 'Both are at the same distance from the center of the cluster', 'Two images of one galaxy usually are not, unless it is straight behind.'],
    ], 'spec')],
    hints: ['What does a lens leave unchanged in light?', 'Gravity bends all colors alike.'],
    steps: () => ['A mass bends all colors by the same angle. So each image keeps the full spectrum of its source. That is how the first double quasar was proved in 1979.'],
  }),
  base('9', '6.3', 'lens', {
    title: 'Predict the ring', level: 2, lab: 'lens',
    vars: { M: choice([2e12, '2 trillion'], [1e14, '100 trillion'], [3e14, '300 trillion'], [1e15, '1000 trillion']), DL: choice([0.5, '0.50'], [1, '1.0'], [1.5, '1.5']), DS: choice([2, '2.0'], [3, '3.0'], [4, '4.0']) }, at: { M: 1e14, DL: 1, DS: 3 },
    text: (T) => `A mass of ${T.M} Suns is ${T.DL} Gpc away. A galaxy lies straight behind it, ${T.DS} Gpc from us. ${RING} How large is the radius of the ring? The sharpest pictures from the ground show details of about 0.5″. Could you see the ring as a ring?`,
    parts: [
      num('E', ($) => ring($.M, $.DL, $.DS), '″', { label: 'ring radius', tol: 0.03, traps: [[($) => ring($.M, $.DL, $.DS) ** 2, 'Take the square root.'], [($) => sqrt($.M / 1.23e11 / ($.DL * $.DS)), 'Put D_S − D_L on top as well.']] }),
      pick('a', 'from the ground', [['yes', 'Yes', 'It is larger than the blur.'], ['no', 'No', 'It would have to be smaller than the blur for that.']], 'yes'),
    ],
    valid: ($) => abs($.DS - $.DL - 1) > 0.1 && abs(ring($.M, $.DL, $.DS) - 1) > 0.2,
    hints: ['Work out the two fractions first, then the root.', 'D_S − D_L is the distance from the mass to the far galaxy.'],
    steps: ($) => [String.raw`$\frac{M}{1.23\times10^{11}} = ${n3($.M / 1.23e11)}$`, String.raw`$\frac{${$.DS}-${$.DL}}{${$.DL}\times${$.DS}} = ${n3(($.DS - $.DL) / ($.DL * $.DS))}$`, String.raw`$\theta_E = ${n3(ring($.M, $.DL, $.DS))}$″`],
    sim: { scenario: 'ring', setup(s, $) { s.logM = log10($.M); s.DL = $.DL * 1000; s.DS = $.DS * 1000; }, read: (c) => ({ E: c.E }) },
    variety: 'One galaxy makes a ring of a few arcseconds, a cluster one of a minute.',
    second: ($) => ({ E: lens({ logM: log10($.M), u: 0, DL: $.DL * 1000, DS: $.DS * 1000 }).E }),
  }),
  base('10', '6.3', 'lens', {
    title: 'Weigh it by its arc', level: 3,
    vars: { E: range(10, 50, 5), DL: choice([0.5, '0.50'], [0.8, '0.80'], [1.2, '1.20']), DS: choice([2, '2.0'], [2.4, '2.4'], [3, '3.0']), g: choice([2e13, '20'], [4e12, '4']) }, at: { E: 25, DL: 0.8, DS: 2.4, g: 2e13 },
    valid: ($) => 1.23e11 * $.E ** 2 * (($.DL * $.DS) / ($.DS - $.DL)) > 3 * $.g,
    text: (T, $) => `A cluster ${T.DL} Gpc away bends the light of a galaxy ${T.DS} Gpc away into a nearly full ring, ${$.E}″ in radius. ${RING} What is the mass inside the ring? The galaxies and gas inside it add up to ${T.g} trillion Suns. Is that enough?`,
    parts: [
      num('M', ($) => 1.23e11 * $.E ** 2 * (($.DL * $.DS) / ($.DS - $.DL)), 'Suns', { label: 'mass inside', tol: 0.03, traps: [[($) => 1.23e11 * $.E * (($.DL * $.DS) / ($.DS - $.DL)), 'The angle is squared.'], [($) => 1.23e11 * $.E ** 2 * (($.DS - $.DL) / ($.DL * $.DS)), 'When you solve for M, the distances turn over.']] }),
      pick('a', 'seen mass', [['no', 'No, most of it is dark', 'The ring needs more than three times what is seen.'], ['yes', 'Yes, it makes the whole ring', 'Compare it with the mass that the ring needs.']], 'no'),
    ],
    hints: ['Square both sides and solve for M.', 'M = 1.23 × 10¹¹ θ² D_L D_S/(D_S − D_L).'],
    steps: ($) => { const q = ($.DL * $.DS) / ($.DS - $.DL); return [String.raw`$\frac{D_LD_S}{D_S-D_L} = ${n3(q)}$ Gpc`, String.raw`$M = 1.23\times10^{11}\times${$.E}^2\times${n3(q)} = ${n3(1.23e11 * $.E ** 2 * q)}$ Suns`, 'The ring weighs all that is inside it, whether it shines or not.']; },
    second: ($) => ({ M: 10 ** bisect((lm) => ringOf(10 ** lm, $.DL * 1000, $.DS * 1000) - $.E, 10, 17, 80) }),
  }),
  base('11', '6.3', 'lens', {
    title: 'Two images, one answer', level: 3,
    vars: { a: choice([5.2, '5.2'], [3.6, '3.6'], [2.4, '2.4'], [6, '6.0']), c: choice([1.3, '1.3'], [0.9, '0.9'], [2, '2.0']) }, at: { a: 5.2, c: 1.3 },
    text: (T) => `A quasar shows up twice. One image is ${T.a}″ from a galaxy, the other is ${T.c}″ from it on the opposite side. Treat the galaxy as a point. Then $\\theta = \\frac12(\\beta\\pm\\sqrt{\\beta^2+4\\theta_E^2})$, and the second image counts as negative. Find the radius $\\theta_E$ of the ring it would make. How far off the line is the quasar?`,
    parts: [
      num('E', ($) => sqrt($.a * $.c), '″', { label: 'ring radius', traps: [[($) => ($.a + $.c) / 2, 'Close, but not it. Multiply the two roots: θ₁θ₂ = −θ_E².']] }),
      num('b', ($) => $.a - $.c, '″', { label: 'off the line', traps: [[($) => $.a + $.c, 'The second image counts as negative. Add the two roots with their signs.']] }),
    ],
    hints: ['Add the two roots: the square root cancels.', 'Multiply the two roots: β cancels.'],
    steps: ($) => [String.raw`Sum: $\beta = ${$.a}-${$.c} = ${n3($.a - $.c)}$″`, String.raw`Product: $\theta_E^2 = ${$.a}\times${$.c}$, so $\theta_E = ${n3(sqrt($.a * $.c))}$″`],
    second: ($) => { const E = bisect((e) => images($.a - $.c, e)[0] - $.a, 0.01, 50, 90); return { E, b: bisect((b) => images(b, E)[0] + images(b, E)[1] - ($.a - $.c), 0, 50, 90) }; },
  }),
  base('12', '6.3', 'lens', {
    title: 'The ring changes', kind: 'conceptual',
    text: () => 'A far galaxy sits exactly behind a massive one, and you see a ring. Now imagine that it slides slowly sideways. What do you see?',
    parts: [pick('a', 'you see', [
      ['two', 'The ring breaks into two arcs, one of which fades as it moves in', 'The outer image tends to the galaxy’s true place. The inner one shrinks away.'],
      ['gone', 'The ring vanishes at once', 'The light goes on reaching us from both sides for a while.'],
      ['shift', 'The whole ring slides sideways with the galaxy', 'The ring is set by the mass in front. That has not moved.'],
      ['grow', 'The ring gets larger', 'Its size goes with the mass and the distances.'],
    ], 'two')],
    hints: ['Use the lab: drag the blue galaxy out from the middle.', 'Look at the two values of θ as β grows.'],
    steps: () => [String.raw`For small $\beta$ the images are near $\pm\theta_E$. As $\beta$ grows, one goes to $\beta$ and the other to zero, and it gets faint.`],
  }),
  base('13', '6.3', 'lens', {
    title: 'A cluster as a telescope', level: 2,
    vars: { k: choice([5, '5'], [15, '15'], [30, '30'], [50, '50']) }, at: { k: 15 },
    variety: 'A strong lens takes a telescope to places it could not reach.',
    text: (T) => `A cluster makes a far galaxy look ${T.k} times as bright as it would without the lens. How many magnitudes brighter is that? With plain 1/d² dimming, how many times as far away could you see such a galaxy?`,
    parts: [
      num('m', ($) => 2.5 * log10($.k), 'magnitudes', { label: 'brighter by', traps: [[($) => 5 * log10($.k), 'The 5 goes with distance. For light it is 2.5.']] }),
      num('d', ($) => sqrt($.k), 'times', { label: 'farther', traps: [[($) => $.k, 'Brightness falls as the square of the distance.']] }),
    ],
    hints: ['Magnitudes = 2.5 log₁₀(ratio of light).', 'Light falls as 1/d².'],
    steps: ($) => [String.raw`$2.5\log_{10}${$.k} = ${n3(2.5 * log10($.k))}$`, String.raw`$\sqrt{${$.k}} = ${n3(sqrt($.k))}$`],
    second: ($) => { const d = bisect((x) => x * x - $.k, 0, 100, 90); return { m: 5 * log10(d), d }; },
  }),
  base('14', '6.4', 'tide', {
    title: 'How much can it hold?', level: 3, lab: 'strip',
    vars: { R: range(15, 60, 5, 'kpc'), m: choice([1e8, '100 million'], [1e9, 'a billion'], [5e9, '5 billion']), a: choice([1, '1.0'], [3, '3.0'], [6, '6.0']) }, at: { R: 30, m: 1e9, a: 3 },
    valid: ($) => abs(grip($.m, $.R) / $.a - 1) > 0.12,
    text: (T) => `A dwarf galaxy of ${T.m} Suns circles the Milky Way ${T.R} kpc out. The Milky Way’s speed there is 230 km/s. What is the Milky Way’s mass inside that orbit? ${GSAY} Out to what radius can the dwarf hold its stars? Its stars reach out to ${T.a} kpc. Is it losing any?`,
    parts: [
      num('M', ($) => (230 ** 2 * $.R) / G, 'Suns', { label: 'Milky Way inside', traps: [[($) => (230 * $.R) / G, 'The speed is squared.']] }),
      num('r', ($) => $.R * cbrt($.m / (2 * (230 ** 2 * $.R) / G)), 'kpc', { label: 'it can hold', traps: [[($) => $.R * sqrt($.m / (2 * (230 ** 2 * $.R) / G)), 'Take the cube root.'], [($) => $.R * cbrt(($.m * 2) / ((230 ** 2 * $.R) / G)), 'The 2 belongs with M, below.']] }),
      pick('c', 'the dwarf', [['lose', 'Is losing stars', 'Some of its stars are outside its grip.'], ['keep', 'Keeps them all', 'Its stars are all inside its grip.']], ($) => (grip($.m, $.R) < $.a ? 'lose' : 'keep')),
    ],
    hints: ['M = V²R/G.', 'r = R(m/2M)^(1/3).', 'Compare r with the dwarf’s own radius.'],
    steps: ($) => { const M = (230 ** 2 * $.R) / G; return [String.raw`$M = 230^2\times${$.R}/(4.30\times10^{-6}) = ${n3(M)}$ Suns`, String.raw`$r = ${$.R}\times\left(\frac{${n3($.m)}}{${n3(2 * M)}}\right)^{1/3} = ${n3($.R * cbrt($.m / (2 * M)))}$ kpc`, String.raw`Its stars reach ${$.a} kpc.`]; },
    sim: { scenario: 'dwarf', setup(s, $) { s.R = $.R; s.logm = log10($.m); s.a = $.a; }, read: (c) => ({ M: c.host, r: c.r }) },
    variety: 'Some dwarfs are safe where they are and some are not.',
    second: ($) => { const M = simpson((r) => 230 ** 2 / G_KPC + 0 * r, 0, $.R, 10); return { M, r: bisect((r) => $.m / r ** 3 - (2 * M) / $.R ** 3, 1e-3, 1e3, 100) }; },
  }),
  base('15', '6.4', 'tide', {
    title: 'Reading a stream', kind: 'conceptual', level: 2,
    text: () => 'A dwarf galaxy is being stripped. You find not one stream of lost stars but two: one ahead of it along its orbit and one behind. Why two?',
    parts: [pick('a', 'the reason', [
      ['two', 'Stars leave from the near side and from the far side, and the near ones go round faster', 'The near ones run ahead. The far ones fall behind.'],
      ['hit', 'The dwarf has hit two other galaxies', 'One large galaxy is enough to make both streams.'],
      ['push', 'The large galaxy pulls stars in front and pushes those behind', 'Gravity never pushes.'],
      ['old', 'One stream is from the last lap', 'Streams do wrap round. But both tails start at the dwarf itself.'],
    ], 'two')],
    hints: ['Tides stretch a body both ways. Think of the two high tides on Earth.', 'In a galaxy with a flat curve, which orbit takes less time: a small one or a large one?'],
    steps: () => ['The tide pulls stars out on the near side and leaves them behind on the far side. Near stars are on smaller orbits with shorter laps, so they get ahead. Far stars lag.'],
  }),
  base('16', '6.4', 'tide', {
    title: 'Who survives?', kind: 'conceptual', level: 2,
    text: () => 'Three satellites circle the same large galaxy at the same distance. A is heavy and very spread out. B is light and packed tight. C has the mass of B and the size of A. A has 100 times the mass of B and 10 times its radius. Which one is safest from the tide?',
    parts: [pick('a', 'the safest', [
      ['B', 'B, the small packed one', 'Its average density is 10 times that of A and 1000 times that of C.'],
      ['A', 'A, the heaviest', 'It has 100 times the mass in 1000 times the volume, so it is thinner than B.'],
      ['C', 'C, the lightest for its size', 'It is the thinnest of all, so it goes first.'],
      ['same', 'They are all equally safe at the same distance', 'The distance sets how dense you must be. They differ in density.'],
    ], 'B')],
    hints: ['r³ goes as m. So compare m/a³ for each.', 'A: 100/10³. B: 1/1³.'],
    steps: () => ['A satellite holds on if its average density beats about twice that of the large galaxy inside the orbit.', String.raw`In units of B: A has $100/10^3 = 0.1$, B has 1, C has $1/10^3 = 0.001$.`, 'That is why tight star clusters outlive loose dwarf galaxies.'],
  }),
  base('17', '6.5', 'friction', {
    title: 'How long does it have?', level: 2, lab: 'sink',
    vars: { m: choice([1e9, 'a billion'], [5e9, '5 billion'], [2e10, '20 billion'], [4e10, '40 billion']), r: range(20, 80, 10, 'kpc') }, at: { m: 5e9, r: 40 },
    valid: ($) => abs(fall($.m, $.r) / 13.8 - 1) > 0.15,
    text: (T) => `A satellite galaxy of ${T.m} Suns circles ${T.r} kpc from the center of a galaxy like ours, at 230 km/s. Use $T = \\frac{1.17\\,r^2V}{\\ln\\Lambda\\,Gm}$ with $\\ln\\Lambda = 3$. ${GSAY} ${KSAY} In how many billion years does it sink to the middle? Will it do so within the next 13.8 billion years?`,
    parts: [
      num('T', ($) => fall($.m, $.r), 'billion years', { label: 'sinks in', tol: 0.03, traps: [[($) => fall($.m, $.r) / $.r, 'The radius is squared.'], [($) => fall($.m, $.r) * 1000, 'That is in millions of years.']] }),
      pick('a', 'within 13.8', [['yes', 'Yes', 'It sinks sooner than that.'], ['no', 'No', 'It needs longer than that.']], ($) => (fall($.m, $.r) < 13.8 ? 'yes' : 'no')),
    ],
    hints: ['Put r in kpc, V in km/s and G as given. The result is in kpc per km/s.', 'Times 0.978 gives billions of years.'],
    steps: ($) => [String.raw`Top: $1.17\times${$.r}^2\times230 = ${n3(1.17 * $.r ** 2 * 230)}$`, String.raw`Bottom: $3\times4.30\times10^{-6}\times${n3($.m)} = ${n3(3 * G * $.m)}$`, String.raw`$T = ${n3((1.17 * $.r ** 2 * 230) / (3 * G * $.m))}\times0.978 = ${n3(fall($.m, $.r))}$ billion years`],
    sim: { scenario: 'small', setup(s, $) { s.logm = log10($.m); s.r = $.r; s.t = 1; }, read: (c) => ({ T: c.T }) },
    variety: 'Heavy or close satellites sink. Light or distant ones stay.',
    second: ($) => ({ T: simpson((x) => (x * 230 * MYR_PER) / (0.428 * 3 * G_KPC * $.m * 1000), 0, $.r, 20) * (1.17 * 0.856) }),
  }),
  base('18', '6.5', 'friction', {
    title: 'Who is already gone?', level: 3,
    vars: { r: range(20, 100, 10, 'kpc'), T: choice([5, '5'], [8, '8'], [10, '10'], [12, '12']) }, at: { r: 60, T: 8 },
    text: (T) => `A large galaxy like ours has had satellites for ${T.T} billion years. Look at those that began ${T.r} kpc out, at 230 km/s. Use $T = \\frac{1.17\\,r^2V}{\\ln\\Lambda\\,Gm}$ with $\\ln\\Lambda = 3$. ${GSAY} ${KSAY} What mass sinks in exactly that time? Which satellites have been eaten by now?`,
    parts: [
      num('m', ($) => fall(1, $.r) / $.T, 'Suns', { label: 'mass', tol: 0.03, traps: [[($) => fall(1, $.r) * $.T, 'More time lets lighter ones sink. Divide by T.'], [($) => fall(1, $.r) / $.T / $.r, 'The radius is squared.']] }),
      pick('a', 'eaten are', [['heavy', 'Those heavier than that', 'They pull a larger wake and sink faster.'], ['light', 'Those lighter than that', 'Light ones sink slowly.']], 'heavy'),
    ],
    hints: ['Solve the rule for m.', 'Put the time into kpc per km/s: divide billions of years by 0.978.'],
    steps: ($) => [String.raw`$T = ${$.T}/0.978 = ${n3($.T / 0.978)}$ kpc per km/s`, String.raw`$m = \frac{1.17\times${$.r}^2\times230}{3\times4.30\times10^{-6}\times${n3($.T / 0.978)}} = ${n3(fall(1, $.r) / $.T)}$ Suns`, 'So the satellites still in orbit are mostly small, or far out, or came late.'],
    second: ($) => ({ m: 10 ** bisect((lm) => sinking(10 ** lm, $.r) - $.T, 5, 13, 80) }),
  }),
  base('19', '6.5', 'friction', {
    title: 'Drag without touching', kind: 'conceptual',
    text: () => 'A satellite galaxy moves through the dark halo of a large one. Dark matter does not collide with anything. What slows the satellite down?',
    parts: [pick('a', 'the cause', [
      ['wake', 'The pull of the dark matter that gathers behind it', 'It draws matter toward its path, and by then it has moved on.'],
      ['rub', 'It rubs against the dark matter', 'Nothing rubs. Dark matter passes through.'],
      ['gas', 'The thin gas in the halo blows against its stars', 'That gas can strip the satellite’s gas. It does nothing to the stars.'],
      ['light', 'It loses energy by shining', 'Starlight carries off a tiny share of the energy of motion.'],
    ], 'wake')],
    hints: ['The satellite bends the paths of everything it passes.', 'On which side does the extra matter pile up?'],
    steps: () => ['Each passing particle is pulled toward the satellite’s path and arrives behind it. The crowd behind pulls back. The satellite loses energy, and the halo gains it.'],
  }),
  base('20', '6.5', 'friction', {
    title: 'Will the stars hit?', level: 3,
    vars: { s: choice([10, '10'], [50, '50'], [200, '200'], [1000, '1000']), N: choice([1e9, 'a billion'], [1e10, '10 billion'], [1e11, '100 billion']) }, at: { s: 200, N: 1e10 },
    text: (T) => `A galaxy of ${T.N} stars passes straight through the disc of another. That disc has ${T.s} stars in each square parsec. All are like the Sun, with a radius of $2.25\\times10^{-8}$ pc, and two stars touch if their centers come within two radii. Leave out the pull between them. What is the chance that one given star hits another? How many hits do you expect in all?`,
    parts: [
      num('p', ($) => PI * 4.5e-8 ** 2 * $.s * 1e12, '× 10⁻¹²', { label: 'chance for one star', tol: 0.03, traps: [[($) => PI * 2.25e-8 ** 2 * $.s * 1e12, 'They touch when their centers are two radii apart.'], [($) => PI * 4.5e-8 ** 2 * 1e12, 'That is for one star in each square parsec.']] }),
      num('n', ($) => PI * 4.5e-8 ** 2 * $.s * $.N, 'hits', { label: 'hits in all', tol: 0.03, traps: [[($) => PI * 2.25e-8 ** 2 * $.s * $.N, 'They touch when their centers are two radii apart.']] }),
    ],
    hints: ['Each star is a target of area π(2R)².', 'Chance = target area × stars in each square parsec.'],
    steps: ($) => [String.raw`Target: $\pi\times(4.5\times10^{-8})^2 = 6.36\times10^{-15}$ pc²`, String.raw`Chance: $${$.s}\times6.36\times10^{-15} = ${n3(6.36e-15 * $.s)}$`, String.raw`Hits: $${n3($.N)}\times${n3(6.36e-15 * $.s)} = ${n3(6.36e-15 * $.s * $.N)}$`, 'Stars are so small beside the space between them that two galaxies pass through each other.'],
    second: ($) => { const p = simpson((x) => 2 * PI * x * $.s, 0, 4.5e-8, 20); return { p: p * 1e12, n: p * $.N }; },
  }),
  base('21', '6.5', 'friction', {
    title: 'After the crash', kind: 'conceptual', level: 2,
    vars: { ask: choice(['gas', 'What happens to their gas, soon after they meet?'], ['end', 'What is left some billions of years later?']) }, at: { ask: 'gas' },
    text: (T) => `Two large spirals, both rich in cold gas, collide and merge. ${T.ask}`,
    parts: [pick('a', 'the answer', ($) => ($.ask === 'gas' ? [
      ['gas', 'Clouds run into each other, are squeezed, and form stars in a burst', 'Clouds are large, so unlike stars they do meet.'],
      ['pass', 'The clouds pass through each other untouched, as the stars do', 'A star is a speck. A cloud is some tens of parsecs wide, so clouds hit.'],
      ['hole', 'All of it falls straight into the two black holes', 'Some gas does sink to the middle. Most is far out and still goes round.'],
      ['halo', 'It is held back by the dark matter it runs into', 'Dark matter does not collide with gas. Gas collides with gas.'],
    ] : [
      ['end', 'One smooth, yellowing galaxy with stars going every which way', 'The ordered spin of the two discs is lost, and the gas is used up or blown out.'],
      ['spin', 'One spiral twice as large, turning twice as fast', 'The two discs hardly ever line up. Their order is lost.'],
      ['pass', 'Two spirals again: they pass through each other and go on', 'The dark halos drag on each other, so they come back and merge.'],
      ['wreck', 'A cloud of wreckage from the stars that crashed', 'Stars almost never hit each other. They live on, on new paths.'],
    ]), ($) => $.ask)],
    hints: [(T, $) => ($.ask === 'gas' ? 'Compare the size of a cloud with that of a star.' : 'Two halos drag on each other as they pass.'), (T, $) => ($.ask === 'gas' ? 'What do squeezed clouds do?' : 'Mix two turning discs at odd angles. Which way do the stars go?')],
    steps: ($) => [$.ask === 'gas' ? 'A cloud is some tens of parsecs wide, and the gas fills much of the disc. So clouds do collide. New blue stars light up.' : 'The blue stars die, little gas is left, and the stars’ orbits have been shuffled. That is an elliptical in all but name.'],
  }),
];
