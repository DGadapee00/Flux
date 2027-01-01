/** Unit 4 bank: the center. `second` finds each number another way. */
import { AU_YEAR, horizon, orbit, place, shadow, torn } from '@flux/subjects/physics/galaxy-center.js';
import { bisect } from '@flux/subjects/physics/galaxy-units.js';
import { choice, inUnit, n3, num, pick, range, say } from './kit.js';

const base = inUnit('u4');
const { sqrt, PI, cbrt, log10, hypot } = Math;
const PCAU = 206265;
const RS = 2.95;
const KMAU = 1.496e8;
const HOLE = 'The horizon radius is 2.95 km for each Sun of mass, and 1 AU is $1.496\\times10^8$ km.';

export const U4 = [
  base('1', '4.1', 'crowd', {
    title: 'Looking into the center', kind: 'conceptual',
    text: () => 'The center of the Galaxy holds millions of stars, many of them giants. Yet through a large telescope in visible light you see none of them. What do astronomers do about it?',
    parts: [pick('a', 'they', [
      ['ir', 'Look in the infrared, which passes through the dust', 'At 2.2 µm the dust takes a few magnitudes, not thirty.'],
      ['big', 'Build a larger telescope for visible light', 'The dust takes more than 30 magnitudes. That leaves one photon in a trillion.'],
      ['wait', 'Wait for the Sun to move out of the dust', 'The dust lies all along the disc. The Sun stays in the disc.'],
      ['uv', 'Look in the ultraviolet, where hot stars shine', 'Dust stops ultraviolet even better than visible light.'],
    ], 'ir')],
    hints: ['What stops the light on the way?', 'Dust stops short waves best.'],
    steps: () => ['Between us and the center lie more than 30 magnitudes of dust in visible light. Longer waves pass the small grains. So the stars near the center are known from infrared pictures.'],
  }),
  base('2', '4.1', 'crowd', {
    title: 'Elbow room', level: 2,
    vars: { n: choice([0.1, '0.1'], [1000, '1000'], [1e5, '100,000'], [1e6, 'a million'], [1e7, 'ten million']), where: choice(['globular', 'a']) },
    derive: ($) => ({ name: { 0.1: 'Near the Sun', 1000: 'In the middle of a loose cluster', 1e5: 'In the heart of a globular cluster', 1e6: 'A parsec or so from the center of the Galaxy', 1e7: 'In the innermost parsec of the Galaxy' }[$.n] }),
    at: { n: 1e6, where: 'globular' },
    text: (T, $) => `${$.name} there ${$.n === 0.1 ? 'is' : 'are'} about ${T.n} ${$.n === 0.1 ? 'of a star' : 'stars'} in each cubic parsec. About how far apart are neighbors, in AU? One parsec is 206,265 AU. How many times closer is that than the Sun’s nearest neighbor, 268,000 AU away?`,
    parts: [
      num('s', ($) => PCAU / cbrt($.n), 'AU', { label: 'spacing', traps: [[($) => PCAU / sqrt($.n), 'Stars fill a volume. Take the cube root.'], [($) => PCAU / $.n, 'That is the volume for each star. Its side is the cube root.']] }),
      num('x', ($) => (268000 * cbrt($.n)) / PCAU, 'times', { label: 'closer than our neighbor' }),
    ],
    hints: ['Give each star its own cube. What is the volume of the cube?', 'The side is n^(−1/3) parsecs.'],
    steps: ($) => [String.raw`Each star has $1/${n3($.n)} = ${n3(1 / $.n)}$ pc³.`, String.raw`Side: $${n3(1 / cbrt($.n))}$ pc $= ${n3(PCAU / cbrt($.n))}$ AU`, String.raw`$268{,}000/${n3(PCAU / cbrt($.n))} = ${n3((268000 * cbrt($.n)) / PCAU)}$${$.n === 0.1 ? '. Our nearest neighbor is closer than usual.' : ''}`],
    second: ($) => { const s = bisect((x) => x ** 3 * $.n - 1, 1e-6, 100, 100) * PCAU; return { s, x: 268000 / s }; },
  }),
  base('3', '4.1', 'crowd', {
    title: 'Stars that should not be there', kind: 'conceptual', level: 2,
    text: () => 'Some stars less than a tenth of a parsec from the center are hot, massive and only a few million years old. Why does that puzzle astronomers?',
    parts: [pick('a', 'the puzzle', [
      ['tide', 'An ordinary gas cloud there would be pulled apart before it could fall together', 'The tide of the black hole beats the cloud’s own gravity. And stars that young have had little time to come in from far away.'],
      ['hot', 'It is too hot there for stars to live', 'Stars do well there. The question is how they were born.'],
      ['old', 'The center is the oldest part, so all its stars must be old', 'Gas goes on falling in, so new stars are possible in principle.'],
      ['far', 'We could not see stars that hot through dust', 'We see them in the infrared.'],
    ], 'tide')],
    hints: ['Recall what a cloud needs in order to fall together.', 'What else pulls on a cloud near four million Suns?'],
    steps: () => ['Near the center the tide is fierce, and a normal cloud cannot hold together. The stars may have formed in a much denser disc of gas, or come in quickly from outside.'],
  }),
  base('4', '4.1', 'tide', {
    title: 'How dense must a cloud be?', level: 3,
    vars: { r: choice([0.05, '0.05'], [0.1, '0.10'], [0.2, '0.20'], [0.5, '0.50'], [1, '1.0']) }, at: { r: 0.2 },
    variety: 'The distance decides whether any known cloud would do.',
    text: (T) => `A gas cloud ${T.r} pc from the center feels the tide of 4.3 million Suns. It holds together only if its average density is more than $\\frac{2M}{\\frac43\\pi r^3}$. How many Suns per cubic parsec is that? How many gas particles per cm³? One Sun per cubic parsec is 17.4 particles per cm³ of molecular gas.`,
    parts: [
      num('d', ($) => 8.6e6 / ((4 / 3) * PI * $.r ** 3), 'Suns per pc³', { label: 'density', tol: 0.03, traps: [[($) => 4.3e6 / ((4 / 3) * PI * $.r ** 3), 'The tide has a factor 2. Use 2M.'], [($) => 8.6e6 / ((4 / 3) * PI * $.r ** 2), 'The tide goes as the cube of the distance.']] }),
      num('n', ($) => (17.4 * 8.6e6) / ((4 / 3) * PI * $.r ** 3), 'per cm³', { label: 'particles', tol: 0.03 }),
    ],
    hints: ['Put r in parsecs and M in Suns.', 'Then multiply by 17.4.'],
    steps: ($) => { const d = 8.6e6 / ((4 / 3) * PI * $.r ** 3); return [String.raw`$\frac{2\times4.3\times10^6}{\frac43\pi\times${$.r}^3} = ${n3(d)}$ Suns per pc³`, String.raw`$17.4\times${n3(d)} = ${n3(17.4 * d)}$ per cm³`, 17.4 * d > 1e6 ? 'The densest cores of ordinary clouds have about a million per cm³. They would be torn apart here.' : 'Dense cores of ordinary clouds could hold together at this distance.']; },
    second: ($) => { const M = 4.3e6; const R = 0.001; const m = (2 * M * R ** 3) / $.r ** 3; const d = m / ((4 / 3) * PI * R ** 3); return { d, n: d * 17.4 }; },
  }),
  base('5', '4.2', 'kepler', {
    title: 'Weigh it with another star', level: 2, lab: 's2',
    vars: { a: range(500, 1400, 100, 'AU'), P: range(8, 24, 1, 'years'), e: choice([0.3, '0.30'], [0.6, '0.60'], [0.8, '0.80'], [0.9, '0.90']) }, at: { a: 800, P: 11, e: 0.6 },
    valid: ($) => { const M = $.a ** 3 / $.P ** 2; return M > 1e6 && M < 2e7; },
    text: (T) => `In another galaxy a star goes round a dark mass once every ${T.P} years. Half the long axis of its path is ${T.a} AU, and the eccentricity is ${T.e}. What is the dark mass, in Suns? How close does the star come? How fast does it go there, in km/s? One AU a year is 4.74 km/s.`,
    parts: [
      num('M', ($) => $.a ** 3 / $.P ** 2, 'Suns', { label: 'dark mass', traps: [[($) => $.a ** 2 / $.P ** 3, 'The size is cubed and the time squared.'], [($) => (2 * $.a) ** 3 / $.P ** 2, 'a is half the long axis.']] }),
      num('n', ($) => $.a * (1 - $.e), 'AU', { label: 'closest', traps: [[($) => $.a * (1 + $.e), 'That is the far end.']] }),
      num('v', ($) => ((2 * PI * $.a) / $.P) * sqrt((1 + $.e) / (1 - $.e)) * 4.74, 'km/s', { label: 'speed there', tol: 0.03, traps: [[($) => ((2 * PI * $.a) / $.P) * 4.74, 'That is the average speed. At the closest point it is √((1+e)/(1−e)) times that.']] }),
    ],
    hints: ['M = a³/P² in Suns, AU and years.', 'Closest distance: a(1 − e).', 'Average speed 2πa/P, times √((1+e)/(1−e)).'],
    steps: ($) => [String.raw`$M = ${$.a}^3/${$.P}^2 = ${n3($.a ** 3 / $.P ** 2)}$ Suns`, String.raw`$${$.a}\times(1-${$.e}) = ${n3($.a * (1 - $.e))}$ AU`, String.raw`$\frac{2\pi\times${$.a}}{${$.P}}\times\sqrt{\frac{${n3(1 + $.e)}}{${n3(1 - $.e)}}} = ${n3(((2 * PI * $.a) / $.P) * sqrt((1 + $.e) / (1 - $.e)))}$ AU a year $= ${n3(((2 * PI * $.a) / $.P) * sqrt((1 + $.e) / (1 - $.e)) * 4.74)}$ km/s`],
    sim: { scenario: 'real', setup(s, $) { s.a = $.a; s.P = $.P; s.e = $.e; s.t = 0; }, read: (c) => ({ M: c.M, n: c.near, v: c.top }) },
    variety: 'Round and narrow paths give very different close passes.',
    second: ($) => { const h = $.P * (1 - $.e) ** 1.5 * 1e-4; const [p, q, r] = [-h, 0, h].map((t) => place($, t)); const n = hypot(...q); const acc = hypot(p[0] + r[0] - 2 * q[0], p[1] + r[1] - 2 * q[1]) / h ** 2; return { n, M: (acc * n * n) / (4 * PI * PI), v: (hypot(r[0] - p[0], r[1] - p[1]) / (2 * h)) * AU_YEAR }; },
  }),
  base('6', '4.2', 'kepler', {
    title: 'From an angle to a mass', level: 3,
    vars: { th: choice([0.05, '0.050'], [0.08, '0.080'], [0.1, '0.100'], [0.2, '0.200']), D: range(1, 4, 0.5), P: choice([200, '200'], [500, '500'], [1000, '1000'], [3000, '3000']) }, at: { th: 0.05, D: 2, P: 1000 },
    text: (T) => `A cloud of gas circles the center of a galaxy ${T.D} million parsecs away. The circle looks ${T.th}″ in radius. From the speed of the gas, one lap takes ${T.P} thousand years. How large is the circle, in thousand AU? What mass does the cloud go round? An angle of 1″ at 1 pc is 1 AU.`,
    parts: [
      num('a', ($) => $.th * $.D * 1000, 'thousand AU', { label: 'radius', traps: [[($) => $.D * 1000 / $.th, 'Size = angle × distance.']] }),
      num('M', ($) => ($.th * $.D * 1e6) ** 3 / ($.P * 1000) ** 2, 'Suns', { label: 'mass', traps: [[($) => ($.th * $.D * 1e6) ** 3 / $.P ** 2, 'The time is in thousands of years.'], [($) => ($.th * $.D * 1e6) ** 3 / ($.P * 1000), 'Square the time.']] }),
    ],
    hints: ['Size in AU = angle in ″ × distance in pc.', 'Then M = a³/P², with P in years.'],
    steps: ($) => { const a = $.th * $.D * 1e6; return [String.raw`$a = ${$.th}\times${n3($.D * 1e6)} = ${n3(a)}$ AU`, String.raw`$M = (${n3(a)})^3/(${n3($.P * 1000)})^2 = ${n3(a ** 3 / ($.P * 1000) ** 2)}$ Suns`]; },
    second: ($) => { const a = Math.tan(($.th / 3600) * (PI / 180)) * $.D * 1e6 * PCAU; const v = (2 * PI * a) / ($.P * 1000); return { a: a / 1000, M: (v * v * a) / (4 * PI * PI) }; },
  }),
  base('7', '4.2', 'kepler', {
    title: 'If the center were farther', kind: 'conceptual', level: 2,
    text: () => 'You know S2’s path as an angle on the sky, and its lap in years. Someone finds that the center is 2% farther than you thought. How does your mass for the black hole change?',
    parts: [pick('a', 'the mass', [
      ['six', 'It goes up by about 6%', 'The size goes up by 2%, and the mass goes as the cube of the size.'],
      ['two', 'It goes up by 2%', 'That is the change in the size. The mass goes as its cube.'],
      ['zero', 'It stays the same, since the star has not changed', 'The star has not. Your estimate of the size of its path has.'],
      ['down', 'It goes down by about 4%', 'A larger path in the same time needs more mass.'],
    ], 'six')],
    hints: ['Which of a and P depends on the distance?', 'M = a³/P².'],
    steps: () => [String.raw`$a$ is angle times distance, so it grows by 2%.`, String.raw`$1.02^3 = 1.061$: about 6% more mass.`],
  }),
  base('8', '4.2', 'kepler', {
    title: 'Slow end, fast end', level: 2,
    vars: { e: choice([0.5, '0.50'], [0.6, '0.60'], [0.8, '0.80'], [0.9, '0.90']), v: range(400, 900, 100, 'km/s') }, at: { e: 0.8, v: 600 },
    text: (T) => `A star on a stretched path, with eccentricity ${T.e}, moves at ${T.v} km/s when it is farthest from a black hole. How many times closer is it at the near end? How fast does it go there?`,
    parts: [
      num('r', ($) => (1 + $.e) / (1 - $.e), 'times', { label: 'closer by', traps: [[($) => 1 / (1 - $.e), 'That compares with the average. The far end is at a(1 + e).']] }),
      num('v', ($) => ($.v * (1 + $.e)) / (1 - $.e), 'km/s', { label: 'speed there', traps: [[($) => $.v * sqrt((1 + $.e) / (1 - $.e)), 'At the two ends, distance times speed is the same. No root is needed.'], [($) => $.v * ((1 + $.e) / (1 - $.e)) ** 2, 'The pull goes as the square. The speed does not.']] }),
    ],
    hints: ['The ends are at a(1 + e) and a(1 − e).', 'Equal areas in equal times: r × v is the same at both ends.'],
    steps: ($) => [String.raw`$\frac{1+e}{1-e} = \frac{${n3(1 + $.e)}}{${n3(1 - $.e)}} = ${n3((1 + $.e) / (1 - $.e))}$`, String.raw`$v = ${$.v}\times${n3((1 + $.e) / (1 - $.e))} = ${n3(($.v * (1 + $.e)) / (1 - $.e))}$ km/s`],
    second: ($) => { const o = { a: 1000, e: $.e, P: 20 }; const [f, n] = [orbit({ ...o, t: 10 }), orbit({ ...o, t: 0 })]; return { r: f.r / n.r, v: ($.v * n.v) / f.v }; },
  }),
  base('9', '4.2', 'kepler', {
    title: 'A different star on the same path', kind: 'conceptual',
    vars: { k: choice(['half', 'half'], ['ten', 'ten times']) }, at: { k: 'ten' },
    text: (T) => `S2 has some 15 times the mass of the Sun. Suppose a star of ${T.k} that mass were put on the same path round the same black hole. How long would its lap be?`,
    parts: [pick('a', 'the lap', [
      ['same', 'The same, 16 years', 'The pull and the sluggishness both grow with the star’s mass. They cancel.'],
      ['short', 'Shorter', 'That would need a stronger pull for each kilogram. The pull for each kilogram is the same.'],
      ['long', 'Longer', 'That would need a weaker pull for each kilogram. The pull for each kilogram is the same.'],
    ], 'same')],
    hints: ['Look for the star’s mass in M = a³/P².', 'Galileo’s two balls, dropped together.'],
    steps: () => ['The star’s mass does not appear in the law, as long as it is tiny beside the black hole. That is why one star can weigh the center even if nobody knows its own mass well.'],
  }),
  base('10', '4.3', 'horizon', {
    title: 'Packing it in', level: 2,
    vars: { M: choice([4.3e6, '4.3 million'], [1e7, '10 million'], [1e8, '100 million']), r: range(100, 1000, 100, 'AU') }, at: { M: 1e7, r: 200 },
    text: (T) => `Gas and stars in a galaxy’s center circle a dark mass of ${T.M} Suns. The closest of them comes within ${T.r} AU of it. If the dark mass filled a ball of that radius, how many Suns would be in each cubic parsec? One parsec is 206,265 AU. The densest star clusters known have about a million. Could it be such a cluster?`,
    parts: [
      num('d', ($) => $.M / ((4 / 3) * PI * ($.r / PCAU) ** 3), 'Suns per pc³', { label: 'density', tol: 0.03, traps: [[($) => $.M / ((4 / 3) * PI * $.r ** 3), 'Put the radius in parsecs first.'], [($) => $.M / ($.r / PCAU) ** 3, 'A ball has volume (4/3)πr³.']] }),
      pick('a', 'so it is', [['no', 'Not a cluster of stars', 'Packed like that, stars would collide and merge long before now.'], ['yes', 'Possibly a cluster like those', 'It is billions of times denser than any of them.']], 'no'),
    ],
    hints: ['Turn AU into parsecs: divide by 206,265.', 'Compare the powers of ten.'],
    steps: ($) => { const r = $.r / PCAU; const d = $.M / ((4 / 3) * PI * r ** 3); return [String.raw`$r = ${$.r}/206{,}265 = ${n3(r)}$ pc`, String.raw`$\frac{${n3($.M)}}{\frac43\pi(${n3(r)})^3} = ${n3(d)}$ Suns per pc³`, String.raw`That is $${n3(d / 1e6)}$ times the densest clusters.`]; },
    second: ($) => ({ d: ($.M / $.r ** 3) * ((3 * PCAU ** 3) / (4 * PI)) }),
  }),
  base('11', '4.3', 'horizon', {
    title: 'The size of the edge', level: 1,
    vars: { who: choice([2e6, 'The black hole of a small spiral, 2 million Suns,'], [4.3e6, 'The black hole at our center, 4.3 million Suns,'], [1e8, 'A black hole of 100 million Suns'], [6.5e9, 'The black hole of M87, 6.5 billion Suns,']) }, at: { who: 1e8 },
    text: (T) => `${T.who} has a horizon. How large is its radius in km, and in AU? How many minutes does light take to go that far? ${HOLE} Light goes 1 AU in 8.32 minutes.`,
    parts: [
      num('k', ($) => RS * $.who, 'km', { label: 'radius' }),
      num('a', ($) => (RS * $.who) / KMAU, 'AU', { label: 'in AU', traps: [[($) => RS * $.who * KMAU, 'Divide: an AU is much longer than a km.']] }),
      num('t', ($) => ((RS * $.who) / KMAU) * 8.32, 'minutes', { label: 'light takes', traps: [[($) => (RS * $.who) / KMAU / 8.32, 'Multiply: each AU takes 8.32 minutes.']] }),
    ],
    hints: ['The size goes in step with the mass.', 'Then km to AU, and AU to minutes.'],
    steps: ($) => [String.raw`$2.95\times${n3($.who)} = ${n3(RS * $.who)}$ km`, String.raw`$${n3(RS * $.who)}/(1.496\times10^8) = ${n3((RS * $.who) / KMAU)}$ AU`, String.raw`$${n3((RS * $.who) / KMAU)}\times8.32 = ${n3(((RS * $.who) / KMAU) * 8.32)}$ minutes`],
    second: ($) => { const k = horizon($.who); return { k, a: k / 1.495978707e8, t: k / 299792.458 / 60 }; },
  }),
  base('12', '4.3', 'horizon', {
    title: 'How big is a flare?', level: 3,
    vars: { t: choice([5, '5'], [10, '10'], [20, '20'], [40, '40']), M: choice([4.3e6, '4.3 million'], [2e7, '20 million'], [1e8, '100 million']) }, valid: ($) => $.t / 8.32 / ((RS * $.M) / KMAU) > 1, at: { t: 10, M: 4.3e6 },
    text: (T) => `The dark mass in a galaxy’s center is ${T.M} Suns. Its X-rays double in ${T.t} minutes and fade as fast. A source cannot change as a whole faster than light crosses it. What is the largest size the flare can have, in AU? How many horizon radii is that? ${HOLE} Light goes 1 AU in 8.32 minutes.`,
    parts: [
      num('a', ($) => $.t / 8.32, 'AU', { label: 'largest size', traps: [[($) => $.t * 8.32, 'Divide: each AU takes 8.32 minutes.']] }),
      num('x', ($) => $.t / 8.32 / ((RS * $.M) / KMAU), 'horizon radii', { label: 'in horizon radii', traps: [[($) => (($.t / 8.32) * (RS * $.M)) / KMAU, 'Divide by the horizon radius.']] }),
    ],
    hints: ['Size = speed of light × time.', 'Find the horizon radius in AU, then divide.'],
    steps: ($) => { const r = (RS * $.M) / KMAU; return [String.raw`$${$.t}/8.32 = ${n3($.t / 8.32)}$ AU`, String.raw`Horizon: $2.95\times${n3($.M)}/(1.496\times10^8) = ${n3(r)}$ AU`, String.raw`$${n3($.t / 8.32)}/${n3(r)} = ${n3($.t / 8.32 / r)}$`, 'This is a limit. The flare may be smaller.']; },
    second: ($) => { const km = 299792.458 * 60 * $.t; return { a: km / 1.495978707e8, x: km / horizon($.M) }; },
  }),
  base('13', '4.3', 'horizon', {
    title: 'The best clue', kind: 'conceptual', level: 2,
    text: () => 'Which of these tells you most strongly that the 4.3 million Suns at the center are a black hole, and not a dark swarm of stars?',
    parts: [pick('a', 'the best clue', [
      ['small', 'Stars go round all of it, even 118 AU from the middle', 'All the mass is inside that. No swarm could be packed so tightly and last.'],
      ['heavy', 'It weighs millions of Suns', 'Star clusters can weigh that much. What matters is the size.'],
      ['radio', 'It gives off radio waves', 'Many things do, such as the remains of exploded stars.'],
      ['middle', 'It sits at the very middle of the Galaxy', 'A star cluster would settle there too.'],
    ], 'small')],
    hints: ['A black hole is a matter of mass in a given size.', 'Which clue puts a limit on the size?'],
    steps: () => ['Mass alone proves nothing. Mass inside 118 AU means over a thousand trillion Suns in a cubic parsec. Stars so packed would have merged long ago.'],
  }),
  base('14', '4.4', 'shadow', {
    title: 'Is the shadow wide enough?', level: 2, lab: 'shadow',
    vars: { M: choice([1e8, '100 million'], [1e9, 'a billion'], [3e9, '3 billion'], [1e10, '10 billion']), D: choice([1000, 'one'], [3000, 'three'], [10000, '10'], [20000, '20'], [50000, '50']) }, at: { M: 1e9, D: 10000 },
    valid: ($) => { const s = shadow({ logM: log10($.M), logD: log10($.D), b: 7 }).size; return s > 0.3 && s < 300 && Math.abs(s / 20 - 1) > 0.15; },
    text: (T, $) => `A black hole of ${T.M} Suns sits in a galaxy ${T.D} million parsecs away. How large is its horizon radius, in AU? How wide is its shadow on the sky, in microarcseconds? The shadow is 2.6 horizon radii in radius. ${HOLE} One AU at 1 pc spans 1″. Dishes spread over Earth can see details of about 20 µas. Can they see this shadow?`,
    parts: [
      num('a', ($) => (RS * $.M) / KMAU, 'AU', { label: 'horizon radius' }),
      num('s', ($) => (5.2 * (RS * $.M)) / KMAU / ($.D * 1e3) * 1e6, 'µas', { label: 'shadow', tol: 0.03, traps: [[($) => (2.6 * (RS * $.M)) / KMAU / ($.D * 1e3) * 1e6, 'That is half of it. Width is twice the radius.'], [($) => (2 * (RS * $.M)) / KMAU / ($.D * 1e3) * 1e6, 'That is the hole itself. The shadow is 2.6 times as wide.']] }),
      pick('c', 'the shadow', [['yes', 'Can be seen', 'It is wider than the finest detail.'], ['no', 'Is too small', 'It is smaller than the finest detail.']], ($) => (shadow({ logM: log10($.M), logD: log10($.D), b: 7 }).size > 20 ? 'yes' : 'no')),
    ],
    hints: ['Horizon first: 2.95 km for each Sun.', 'Width = 2 × 2.6 × horizon radius.', 'Angle in ″ = AU ÷ pc. Times a million for µas.'],
    steps: ($) => { const a = (RS * $.M) / KMAU; const s = ((5.2 * a) / ($.D * 1e3)) * 1e6; return [String.raw`$r_s = 2.95\times${n3($.M)}/(1.496\times10^8) = ${n3(a)}$ AU`, String.raw`Width: $5.2\times${n3(a)} = ${n3(5.2 * a)}$ AU`, String.raw`$${n3(5.2 * a)}/${n3($.D * 1e3)} = ${n3(s / 1e6)}$″, or ${n3(s)} µas`]; },
    sim: { scenario: 'm87', setup(s, $) { s.logM = log10($.M); s.logD = log10($.D); }, read: (c) => ({ a: c.au, s: c.size }) },
    variety: 'Some holes are too far or too light to see.',
    second: ($) => { const c = shadow({ logM: log10($.M), logD: log10($.D), b: 7 }); return { a: c.au, s: (c.size / (2 * sqrt(27 / 4))) * 5.2 }; },
  }),
  base('15', '4.4', 'shadow', {
    title: 'Weighing with a picture', level: 3,
    vars: { s: range(20, 60, 10, 'µas'), D: choice([0.8, '0.80'], [5, '5.0'], [20, '20'], [60, '60']) }, at: { s: 30, D: 20 },
    text: (T) => `A new telescope finds a dark patch ${T.s} µas wide in the center of a galaxy ${T.D} million parsecs away. How wide is it in AU? What is the mass of the black hole? The patch is 5.2 horizon radii wide. ${HOLE} One AU at 1 pc spans 1″.`,
    parts: [
      num('w', ($) => $.s * $.D, 'AU', { label: 'width', traps: [[($) => $.s / $.D, 'Size = angle × distance.']] }),
      num('M', ($) => (($.s * $.D) / 5.2) * (KMAU / RS), 'Suns', { label: 'mass', tol: 0.03, traps: [[($) => $.s * $.D * (KMAU / RS), 'The patch is 5.2 horizon radii wide. Divide by 5.2 first.'], [($) => (($.s * $.D) / 2) * (KMAU / RS), 'The patch is wider than the hole.']] }),
    ],
    hints: ['The millions cancel: µas × million parsecs = AU.', 'Width ÷ 5.2 is the horizon radius. Each 2.95 km is one Sun.'],
    steps: ($) => [String.raw`$${$.s}\times10^{-6}\times${$.D}\times10^6 = ${n3($.s * $.D)}$ AU`, String.raw`Horizon radius: $${n3($.s * $.D)}/5.2 = ${n3(($.s * $.D) / 5.2)}$ AU $= ${n3((($.s * $.D) / 5.2) * KMAU)}$ km`, String.raw`$M = ${n3((($.s * $.D) / 5.2) * KMAU)}/2.95 = ${n3((($.s * $.D) / 5.2) * (KMAU / RS))}$ Suns`],
    second: ($) => { const logM = bisect((m) => shadow({ logM: m, logD: log10($.D * 1000), b: 7 }).size * (5.2 / sqrt(27)) - $.s, 5, 13, 60); return { M: 10 ** logM, w: ($.s / 206264.806e6) * $.D * 1e6 * 206264.806 }; },
  }),
  base('16', '4.4', 'shadow', {
    title: 'A shadow wider than the hole', kind: 'conceptual',
    text: () => 'The dark patch is 2.6 times as wide as the black hole’s horizon. What makes it wider?',
    parts: [pick('a', 'the reason', [
      ['bend', 'Light that would pass near the hole is bent in and caught', 'Any ray aimed closer than 2.6 radii spirals in. No light comes to us from those directions.'],
      ['dust', 'Dust gathers round the hole and blocks light', 'The patch is there with no dust at all.'],
      ['far', 'The hole looks larger because it is so far away', 'Things look smaller when they are farther.'],
      ['cold', 'The gas close to the hole is too cold to shine', 'The gas there is the hottest of all.'],
    ], 'bend')],
    hints: ['Trace a ray from your eye backward toward the hole.', 'Does a ray that would miss by a little get away?'],
    steps: () => ['Follow light backward from your eye. Rays aimed within 2.6 radii end at the horizon, so nothing shines from there. The hole catches light from a wider target than its own size.'],
  }),
  base('17', '4.4', 'shadow', {
    title: 'How wide a telescope?', level: 2,
    vars: { th: choice([10, '10'], [20, '20'], [40, '40'], [5, '5']), lam: choice([1.3, '1.3 mm'], [0.87, '0.87 mm'], [3.5, '3.5 mm']) }, at: { th: 40, lam: 1.3 },
    text: (T) => `You want to see details of ${T.th} µas with radio waves of ${T.lam}. The finest angle, in radians, is about the wavelength over the width of the telescope. One radian is $2.06\\times10^{11}$ µas. How wide must your telescope be, in km? Earth is 12,700 km across. Can you do it from the ground?`,
    parts: [
      num('D', ($) => ($.lam * 1e-6) / ($.th / 2.06e11), 'km', { label: 'width', tol: 0.03, traps: [[($) => ($.lam * 1e-3) / ($.th / 2.06e11), 'That is in metres.'], [($) => (($.th / 2.06e11) / ($.lam * 1e-6)), 'Width = wavelength ÷ angle.']] }),
      pick('a', 'from the ground', [['yes', 'Yes, with dishes far apart', 'Dishes on one Earth can be that far apart.'], ['no', 'No, Earth is too small', 'You need a dish in space, or a shorter wave.']], ($) => (($.lam * 1e-6) / ($.th / 2.06e11) < 12700 ? 'yes' : 'no')),
    ],
    valid: ($) => Math.abs(($.lam * 1e-6) / ($.th / 2.06e11) / 12700 - 1) > 0.1,
    hints: ['Turn the angle into radians.', 'Width = wavelength ÷ angle.'],
    steps: ($) => { const D = ($.lam * 1e-6) / ($.th / 2.06e11); return [String.raw`$${$.th}/(2.06\times10^{11}) = ${n3($.th / 2.06e11)}$ radians`, String.raw`$${$.lam}\times10^{-6}\ \text{km}/${n3($.th / 2.06e11)} = ${n3(D)}$ km`, D < 12700 ? 'Dishes on different continents can do it. They act as one if their signals are joined.' : 'That is wider than Earth. Use a shorter wave, or put a dish in orbit.']; },
    second: ($) => ({ D: bisect((km) => ($.lam * 1e-3) / (km * 1e3) * 206264.806e6 - $.th, 10, 1e7, 100) }),
  }),
  base('18', '4.4', 'shadow', {
    title: 'Two that look alike', kind: 'conceptual', level: 2,
    text: () => 'Two black holes have shadows of the same width on the sky. One is a thousand times as far away as the other. How do their masses compare?',
    parts: [pick('a', 'the far one is', [
      ['k', 'A thousand times as heavy', 'Width on the sky is size over distance, and size goes in step with mass.'],
      ['m', 'A million times as heavy', 'That would hold if the size went as the square root of the mass. It goes in step with it.'],
      ['same', 'The same mass', 'Then it would look a thousand times smaller.'],
      ['ten', 'Ten times as heavy', 'That would hold if the size went as the cube of the mass, as nothing here does.'],
    ], 'k')],
    hints: ['How does the horizon radius depend on mass?', 'Equal angles mean size and distance go up together.'],
    steps: () => [String.raw`$\theta\propto M/D$. With equal $\theta$, a thousand times $D$ needs a thousand times $M$.`, 'Our own black hole and M87’s are close to such a pair.'],
  }),
  base('19', '4.5', 'tide', {
    title: 'Torn or swallowed?', level: 3, lab: 'torn',
    vars: { M: choice([1e6, 'a million'], [1e7, '10 million'], [1e8, '100 million'], [1e9, 'a billion']), m: choice([0.3, '0.3'], [1, '1'], [2, '2'], [10, '10']) }, at: { M: 1e7, m: 2 },
    derive: ($) => ({ R: $.m ** 0.8 }),
    valid: ($) => Math.abs(log10(torn({ logM: log10($.M), logm: log10($.m), x: 1 }).ratio)) > 0.1,
    text: (T, $) => `A star has ${$.m === 1 ? 'the mass and the radius of the Sun' : `${T.m} times the mass of the Sun and ${say($.R)} times its radius`}. It falls toward a black hole of ${T.M} Suns. At what distance is it torn apart, in AU? How large is the horizon radius, in AU? The Sun’s radius is 0.00465 AU, and the horizon radius is $1.97\\times10^{-8}$ AU for each Sun of mass. What do you see?`,
    parts: [
      num('t', ($) => 0.00465 * $.R * cbrt((2 * $.M) / $.m), 'AU', { label: 'torn at', tol: 0.03, traps: [[($) => 0.00465 * $.R * sqrt((2 * $.M) / $.m), 'The tide goes as 1/r³. Take the cube root.'], [($) => 0.00465 * $.R * cbrt($.M / $.m / 2), 'The factor 2 multiplies M.']] }),
      num('s', ($) => 1.974e-8 * $.M, 'AU', { label: 'horizon' }),
      pick('a', 'you see', [['flash', 'A flash, as the star is torn up outside the horizon', 'Tearing comes first, so the wreck can shine.'], ['none', 'Nothing much, as the star goes in whole', 'The horizon comes first. What happens inside stays inside.']], ($) => (torn({ logM: log10($.M), logm: log10($.m), x: 1 }).seen ? 'flash' : 'none')),
    ],
    hints: ['r = R(2M/m)^(1/3).', 'Compare that with the horizon radius. Which does the star meet first?'],
    steps: ($) => [String.raw`$(2\times${n3($.M)}/${$.m})^{1/3} = ${n3(cbrt((2 * $.M) / $.m))}$`, String.raw`$r_t = 0.00465\times${n3($.R)}\times${n3(cbrt((2 * $.M) / $.m))} = ${n3(0.00465 * $.R * cbrt((2 * $.M) / $.m))}$ AU`, String.raw`$r_s = 1.97\times10^{-8}\times${n3($.M)} = ${n3(1.974e-8 * $.M)}$ AU`, torn({ logM: log10($.M), logm: log10($.m), x: 1 }).seen ? 'The star is torn before it reaches the horizon.' : 'It crosses the horizon before the tide can tear it.'],
    sim: { scenario: 'ours', setup(s, $) { s.logM = log10($.M); s.logm = log10($.m); }, read: (c) => ({ t: c.au, s: c.rsau }) },
    variety: 'Light holes tear stars. Heavy ones swallow them, unless the star is large.',
    second: ($) => { const c = torn({ logM: log10($.M), logm: log10($.m), x: 1 }); const r = bisect((x) => (2 * $.M * 0.00465047 * $.R) / x ** 3 - $.m / (0.00465047 * $.R) ** 2, 1e-3, 1e3, 100); return { t: r, s: c.rsau }; },
  }),
  base('20', '4.5', 'tide', {
    title: 'The silent giants', kind: 'conceptual', level: 2,
    text: () => 'Flares from torn stars like the Sun are seen in galaxies whose black holes have a million or ten million Suns. They are hardly ever seen where the hole has billions. Why?',
    parts: [pick('a', 'the reason', [
      ['whole', 'A hole that heavy swallows such a star before the tide can tear it', 'The horizon grows in step with the mass. The tearing distance grows only as its cube root.'],
      ['rare', 'No stars come near the heaviest holes', 'Large galaxies have many stars near the center.'],
      ['strong', 'The tide of a heavy hole is so strong that the star is gone in an instant', 'At the horizon of a heavy hole the tide is weak.'],
      ['dim', 'Heavy black holes are farther, so we miss the flares', 'The flares can be seen across billions of light-years.'],
    ], 'whole')],
    hints: ['Compare how r_t and r_s grow with M.', 'Near a hundred million Suns they cross.'],
    steps: () => [String.raw`$r_t\propto M^{1/3}$ and $r_s\propto M$. Above about $10^8$ Suns the horizon is the larger.`],
  }),
  base('21', '4.5', 'tide', {
    title: 'Fading away', level: 2,
    vars: { t0: choice([30, '30'], [40, '40'], [60, '60']), k: choice([2, 'a'], [3, 'b'], [5, 'c'], [8, 'd']) }, derive: ($) => ({ t1: $.t0 * $.k }), at: { t0: 40, k: 3 },
    text: (T, $) => `A flare from a torn star fades as $t^{-5/3}$, with t counted from the day the star was torn. You measure it on day ${$.t0} and again on day ${$.t1}. By what factor has the light dropped? How many magnitudes fainter is it?`,
    parts: [
      num('x', ($) => $.k ** (5 / 3), 'times', { label: 'dropped by', traps: [[($) => $.k, 'The power is 5/3, so it drops faster than the time grows.'], [($) => $.k ** (3 / 5), 'The power is 5/3, not 3/5.']] }),
      num('m', ($) => 2.5 * (5 / 3) * log10($.k), 'magnitudes', { label: 'fainter by', traps: [[($) => 5 * (5 / 3) * log10($.k), 'Magnitudes are 2.5 log₁₀ of a ratio of light. The 5 goes with distance.']] }),
    ],
    hints: ['Only the ratio of the two times matters.', 'Magnitudes = 2.5 log₁₀(factor).'],
    steps: ($) => [String.raw`$(${$.t1}/${$.t0})^{5/3} = ${$.k}^{5/3} = ${n3($.k ** (5 / 3))}$`, String.raw`$2.5\log_{10}${n3($.k ** (5 / 3))} = ${n3(2.5 * (5 / 3) * log10($.k))}$ magnitudes`],
    second: ($) => { let f = 1; const n = 20000; const h = ($.t1 - $.t0) / n; for (let i = 0; i < n; i++) { const t = $.t0 + (i + 0.5) * h; f *= 1 - ((5 / 3) * h) / t + 0.5 * (((5 / 3) * h) / t) ** 2; } return { x: 1 / f, m: -2.5 * log10(f) }; },
  }),
];
