/** Unit 8 bank: dips, wobbles, density, the air of other worlds, warm zones and pictures. */
import { JUP_KG, contrast, hidden, period, sniff, transit, wobble } from '@flux/subjects/physics/planets/others.js';
import { area, choice, inUnit, kase, n3, named, num, pick, range, root } from './kit.js';

const base = inUnit('u8');
const { PI, sqrt, cbrt } = Math;
const G = 6.674e-11;
const SUN = 1.989e30;
const RSUN = 695700;
const AU = 1.496e11;
const DAY = 86400;
const EARTH = 5.972e24;
/** Name, radius and mass in Suns. */
const STAR = { sun: ['a star just like the Sun', 1, 1], orange: ['an orange star', 0.75, 0.78], red: ['a small red star', 0.2, 0.18], tiny: ['TRAPPIST-1', 0.1191, 0.0898] };
const of = ($) => STAR[$.s];
const orbit = (P, M) => cbrt((G * M * SUN * (P * DAY) ** 2) / (4 * PI * PI));
/** Name, mass in Earths, radius in Earths, what it is. */
const BODY = { e: ['TRAPPIST-1 e', 0.692, 0.92, 'rock'], hd: ['HD 209458 b', 217, 15.2, 'gas'], wasp: ['WASP-39 b', 87.4, 14.2, 'gas'], nep: ['Neptune, as a test', 17.1, 3.86, 'ice'] };
const dense = ($) => (BODY[$.p][1] * EARTH) / ((4 / 3) * PI * (BODY[$.p][2] * 6.371e6) ** 3);
const AIRY = { wasp: ['WASP-39 b', 1170, 2.3, 4.3, 14.24, 0.94], light: ['a world like the Earth with a hydrogen sky, in front of a small red star', 255, 2.3, 9.81, 1, 0.1191], earth: ['a world like the Earth with air like ours, in front of a small red star', 255, 29, 9.81, 1, 0.1191] };
const H = ($) => (8.314 * AIRY[$.p][1]) / ((AIRY[$.p][2] / 1000) * AIRY[$.p][3]) / 1000;
const bit = ($) => (2 * AIRY[$.p][4] * 6371 * H($)) / (AIRY[$.p][5] * RSUN) ** 2;
const GLOW = { sun: ['a star like the Sun', 1, 1], kep: ['Kepler-186, with 5% of the Sun’s light and 54% of its mass', 0.05, 0.54], trap: ['TRAPPIST-1, with 0.057% of the Sun’s light and 9.0% of its mass', 5.66e-4, 0.0898], white: ['a star with 5 times the Sun’s light and 1.5 times its mass', 5, 1.5] };

export const U8 = [
  base('1', '8.1', 'dip', {
    title: 'How large is the planet?',
    vars: { s: named(STAR), d: choice([0.1, '0.10%'], [0.5, '0.50%'], [1, '1.0%']) },
    text: (T, $) => `Again and again ${of($)[0]} loses ${T.d} of its light. Its radius is ${of($)[1]} of the Sun’s, and the Sun’s is 695,700 km. What is the planet’s radius as a share of the star’s? What is it in Earth radii of 6371 km?`,
    parts: [
      num('k', ($) => sqrt($.d / 100), '', { label: 'planet ÷ star', traps: [[($) => $.d / 100, 'That is the ratio of areas. Take the square root.']] }),
      num('R', ($) => (sqrt($.d / 100) * of($)[1] * RSUN) / 6371, 'Earth radii', { label: 'radius', traps: [[($) => (($.d / 100) * of($)[1] * RSUN) / 6371, 'Take the square root of the dip first.'], [($) => (sqrt($.d / 100) * of($)[1] * RSUN) / 6371 / 2, 'Radius to radius. There is no half here.']] }),
    ],
    hints: ['The light lost is (R_planet/R_star)².', 'Change the percentage to a plain number first.'],
    steps: ($) => { const k = sqrt($.d / 100); return [String.raw`$\sqrt{${$.d / 100}} = ${n3(k)}$`, String.raw`$${n3(k)}\times${of($)[1]}\times695700 = ${n3(k * of($)[1] * RSUN)}$ km`, `That is ${n3((k * of($)[1] * RSUN) / 6371)} Earth radii.`]; },
    second: ($) => { const k = root((q) => hidden(q, 0) - $.d / 100, 0.001, 0.9); return { k, R: (k * of($)[1] * RSUN) / 6371 }; },
    cases: [kase('one percent of a Sun', { s: 'sun', d: 1 }, { k: 0.1, R: 10.92 })],
  }),
  base('2', '8.1', 'dip', {
    title: 'What a dip can tell', kind: 'conceptual', lab: 'transit',
    vars: { q: choice(['depth', 'Two planets cross the same star. One dip is four times as deep as the other. What does that say?'], ['again', 'A star dims once. Why do astronomers wait to see it dim again, and again?'], ['none', 'A star shows no dips in ten years. Has it no planets?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the best answer', [
      ['two', 'The planet with the deeper dip is twice as wide', 'The dip goes as area, so four times the dip is twice the width.'],
      ['clock', 'Equal gaps between dips show that one body goes round, and give its year', 'A spot on the star or another star could also dim it once.'],
      ['line', 'We cannot say. Most orbits are tilted so that the planet never crosses', 'For a planet like the Earth only about 1 in 200 lines up.'],
      ['four', 'The planet with the deeper dip is four times as heavy', 'A dip says nothing of mass. It gives size only.'],
    ], ($) => ({ depth: 'two', again: 'clock', none: 'line' })[$.q])],
    hints: ['A dip comes from an area in front of the star.', 'What must line up for us to see it?'],
    steps: ($) => [$.q === 'none' ? 'The chance is the star’s radius over the radius of the orbit. Close planets are seen far more often than far ones.' : 'Depth gives size, and the time between dips gives the orbit.'],
    cases: [kase('Wikipedia, Methods of detecting exoplanets', { q: 'none' }, { a: 'line' })],
  }),
  base('3', '8.1', 'dip', {
    title: 'What are the chances?',
    vars: { s: named(STAR, ['sun', 'orange', 'red']), a: choice([0.05, '0.05 AU'], [0.1, '0.1 AU'], [1, '1 AU']) },
    text: (T, $) => `A planet goes round ${of($)[0]} at ${T.a}. The star’s radius is ${of($)[1]} of the Sun’s, which is 695,700 km. One AU is 1.496 × $10^{8}$ km. Seen from a random place, the chance that it crosses is the star’s radius over the orbit’s radius. What is it, in percent? About how many such stars must we watch to expect one that dips?`,
    parts: [
      num('p', ($) => (100 * of($)[1] * RSUN) / ($.a * 1.496e8), '%', { label: 'chance', traps: [[($) => (200 * of($)[1] * RSUN) / ($.a * 1.496e8), 'Use the radius, not the width. The planet may pass above or below, and both are counted.']] }),
      num('n', ($) => ($.a * 1.496e8) / (of($)[1] * RSUN), 'stars', { label: 'stars to watch', traps: [[($) => ($.a * 1.496e8) / (of($)[1] * RSUN) / 100, 'Turn the percentage back into a plain number before you divide.']] }),
    ],
    hints: ['Put both radii in km.', 'One divided by the chance.'],
    steps: ($) => { const p = (of($)[1] * RSUN) / ($.a * 1.496e8); return [String.raw`$\frac{${of($)[1]}\times695700}{${$.a}\times1.496\times10^8} = ${n3(p)}$`, `That is ${n3(100 * p)}%, or 1 in ${n3(1 / p)}.`]; },
    second: ($) => { const q = (of($)[1] * RSUN) / ($.a * 1.496e8); const p = area((c) => (Math.abs(c) < q ? 1 : 0), -1, 1, 400000) / 2; return { p: 100 * p, n: 1 / p }; },
    cases: [kase('an Earth', { s: 'sun', a: 1 }, { p: 0.465, n: 215 })],
  }),
  base('4', '8.1', 'dip', {
    title: 'How long does it last?', level: 2,
    vars: { s: named(STAR), P: choice([3.5, '3.5 days'], [10, '10 days'], [30, '30 days']) },
    text: (T, $) => `A planet goes round ${of($)[0]} once in ${T.P}, on a circle. The star has ${of($)[2]} of the Sun’s mass and ${of($)[1]} of its radius. The Sun has 1.989 × $10^{30}$ kg and 695,700 km, and G is 6.674 × $10^{-11}$ N·m²/kg². How far is the planet from the star, in millions of km? A small planet crosses the middle of the star. How long is it in front, in hours?`,
    parts: [
      num('a', ($) => orbit($.P, of($)[2]) / 1e9, 'million km', { label: 'distance', traps: [[($) => (orbit($.P, of($)[2]) * cbrt(4 * PI * PI)) / 1e9, 'Divide by 4π² before you take the cube root.']] }),
      num('t', ($) => (of($)[1] * RSUN * 1000 * $.P * 24) / (PI * orbit($.P, of($)[2])), 'hours', { label: 'in front', traps: [[($) => (of($)[1] * RSUN * 1000 * $.P * 24) / (2 * PI * orbit($.P, of($)[2])), 'It crosses the whole width of the star, two radii.']] }),
    ],
    hints: ['a³ = GMP²/4π², with P in seconds.', 'Its speed is 2πa/P. The way across is twice the star’s radius.'],
    steps: ($) => { const a = orbit($.P, of($)[2]); const v = (2 * PI * a) / ($.P * DAY); return [String.raw`$a = \sqrt[3]{GMP^2/4\pi^2} = ${n3(a)}$ m`, String.raw`$v = 2\pi a/P = ${n3(v)}$ m/s`, String.raw`$\frac{2\times${n3(of($)[1] * RSUN * 1000)}}{${n3(v)}} = ${n3((2 * of($)[1] * RSUN * 1000) / v)}$ s`]; },
    second: ($) => { const a = root((x) => period(x, of($)[2]) - $.P, 0.0005, 3); const c = transit({ Rs: of($)[1], M: of($)[2], Rp: 1e-6, a, b: 0, x: 0 }); return { a: a * 149.5979, t: c.hours }; },
    cases: [kase('a hot Jupiter', { s: 'sun', P: 3.5 }, { a: 6.75, t: 2.756 })],
  }),
  base('5', '8.1', 'dip', {
    title: 'Read the light curve', level: 3, lab: 'transit',
    vars: { k: choice([0.08, '0.64%'], [0.1, '1.00%'], [0.12, '1.44%']), b: choice([0.3, '0.3'], [0.5, '0.5'], [0.7, '0.7']) },
    derive: ($) => ({ t: Number(transit({ Rs: 1, M: 1, Rp: ($.k * RSUN) / 6371, a: 0.05, b: $.b, x: 0 }).hours.toFixed(3)) }),
    text: (T, $) => `A star like the Sun has a radius of 695,700 km. A planet 0.050 AU away goes round it at 133.2 km/s. The light drops by ${T.k}, and from the first touch to the last it takes ${$.t} hours. Find the planet’s radius in units of 1000 km. In that time it goes 2R√((1 + k)² − b²), where R is the star’s radius and k the ratio of radii. How far off the middle does it cross, b, in star radii?`,
    parts: [
      num('R', ($) => ($.k * RSUN) / 1000, '× 1000 km', { label: 'radius', traps: [[($) => ($.k * $.k * RSUN) / 1000, 'The dip is k². Take the root.']] }),
      num('off', ($) => $.b, 'star radii', { label: 'b', tol: 0.05, traps: [[($) => $.b * $.b, 'That is b². Take the root.']] }),
    ],
    hints: ['Find k from the dip.', 'Half the way, in star radii, is v × t/(2R). Then b² = (1 + k)² minus its square.'],
    steps: ($) => { const h = (133.2 * $.t * 3600) / (2 * RSUN); return [String.raw`$k = ${$.k}$, so the radius is ${n3($.k * RSUN)} km.`, String.raw`Half the way: $\frac{133.2\times${$.t}\times3600}{2\times695700} = ${n3(h)}$ star radii`, String.raw`$b^2 = ${n3((1 + $.k) ** 2)} - ${n3(h * h)}$, so b is about ${$.b}.`, 'So from a single point of light we learn the size of a planet and how its path lies across the star.']; },
    second: ($) => { const c = transit({ Rs: 1, M: 1, Rp: ($.k * RSUN) / 6371, a: 0.05, b: $.b, x: 0 }); return { R: sqrt(hidden($.k, 0)) * 695.7, off: root((b) => transit({ Rs: 1, M: 1, Rp: ($.k * RSUN) / 6371, a: 0.05, b, x: 0 }).hours - c.hours, 0, 1) }; },
    sim: { scenario: 'earth', setup(s, $) { s.Rs = 1; s.M = 1; s.a = 0.05; s.b = $.b; s.x = 0; s.logR = Math.log10(($.k * RSUN) / 6371); }, read: (c) => ({ R: c.k * 695.7, off: sqrt(Math.max(0, (1 + c.k) ** 2 - c.half ** 2)) }) },
    cases: [kase('b = 0.5', { k: 0.1, b: 0.5 }, { R: 69.57, off: 0.5 })],
  }),
  base('6', '8.2', 'wobble', {
    title: 'How fast does the star move?', level: 2,
    vars: { m: choice([1, 'as heavy as Jupiter, 1.898 × $10^{27}$ kg'], [0.3, 'with 0.3 of Jupiter’s mass, 5.694 × $10^{26}$ kg'], [0.054, 'as heavy as Neptune, 1.025 × $10^{26}$ kg']), a: choice([0.05, '0.05 AU'], [1, '1 AU'], [5.2, '5.2 AU']) },
    text: (T) => `A planet ${T.m}, goes round a star of 1.989 × $10^{30}$ kg at ${T.a}, on a circle that we see edge on. G is 6.674 × $10^{-11}$ N·m²/kg², and 1 AU is 1.496 × $10^{11}$ m. How fast does the planet go, in km/s? How fast does the star go, in m/s?`,
    parts: [
      num('v', ($) => sqrt((G * SUN) / ($.a * AU)) / 1000, 'km/s', { label: 'planet', traps: [[($) => sqrt((2 * G * SUN) / ($.a * AU)) / 1000, 'That is the escape speed. A circle needs √(GM/a).']] }),
      num('K', ($) => (sqrt((G * SUN) / ($.a * AU)) * $.m * JUP_KG) / SUN, 'm/s', { label: 'star', traps: [[($) => (sqrt((G * SUN) / ($.a * AU)) * $.m * JUP_KG) / SUN / 1000, 'That is in km/s.']] }),
    ],
    hints: ['v = √(GM/a).', 'The two carry the same momentum: M v_star = m v_planet.'],
    steps: ($) => { const v = sqrt((G * SUN) / ($.a * AU)); return [String.raw`$v = \sqrt{\frac{6.674\times10^{-11}\times1.989\times10^{30}}{${n3($.a * AU)}}} = ${n3(v)}$ m/s`, String.raw`$${n3(v)}\times\frac{${n3($.m * JUP_KG)}}{1.989\times10^{30}} = ${n3((v * $.m * JUP_KG) / SUN)}$ m/s`, 'So heavy planets close in are the easiest to find, and they were found first.']; },
    second: ($) => { const c = wobble({ m: $.m, M: 1, P: (2 * PI * sqrt(($.a * AU) ** 3 / (G * (SUN + $.m * JUP_KG)))) / DAY, tilt: 90, e: 0 }); return { v: (c.K * SUN) / ($.m * JUP_KG) / 1000, K: c.K }; },
    cases: [kase('Jupiter and the Sun', { m: 1, a: 5.2 }, { v: 13.06, K: 12.47 })],
  }),
  base('7', '8.2', 'wobble', {
    title: 'Weigh a planet by its star', level: 3, lab: 'wobble',
    vars: { K: range(20, 80, 10, 'm/s'), P: choice([4, '4.00 days'], [12, '12.0 days'], [40, '40.0 days']) },
    text: (T) => `The lines of a star with the Sun’s mass swing by ${T.K} m/s each way, once in ${T.P}, in a smooth wave. The Sun has 1.989 × $10^{30}$ kg, G is 6.674 × $10^{-11}$ N·m²/kg², and Jupiter has 1.898 × $10^{27}$ kg. How fast does the planet go, in km/s? It is v = (2πGM/P)^(1/3). If we see the orbit edge on, what is its mass in Jupiters? What is it if the orbit is tilted to 30°?`,
    parts: [
      num('v', ($) => cbrt((2 * PI * G * SUN) / ($.P * DAY)) / 1000, 'km/s', { label: 'planet', traps: [[($) => cbrt((G * SUN) / ($.P * DAY)) / 1000, 'Keep the 2π under the root.']] }),
      num('m', ($) => ($.K * SUN) / cbrt((2 * PI * G * SUN) / ($.P * DAY)) / JUP_KG, 'Jupiters', { label: 'edge on', traps: [[($) => (($.K * SUN) / cbrt((2 * PI * G * SUN) / ($.P * DAY)) / JUP_KG) * 1000, 'Put both speeds in m/s.']] }),
      num('t', ($) => (2 * $.K * SUN) / cbrt((2 * PI * G * SUN) / ($.P * DAY)) / JUP_KG, 'Jupiters', { label: 'tilted to 30°', traps: [[($) => (0.5 * $.K * SUN) / cbrt((2 * PI * G * SUN) / ($.P * DAY)) / JUP_KG, 'We see only half of the motion, so the true motion is twice as large, and so is the mass.']] }),
    ],
    hints: ['m v_planet = M v_star.', 'Tilted to 30°, the star’s true speed is K/sin 30°.'],
    steps: ($) => { const v = cbrt((2 * PI * G * SUN) / ($.P * DAY)); const m = ($.K * SUN) / v; return [String.raw`$v = \sqrt[3]{\frac{2\pi\times1.327\times10^{20}}{${n3($.P * DAY)}}} = ${n3(v)}$ m/s`, String.raw`$m = \frac{${$.K}\times1.989\times10^{30}}{${n3(v)}} = ${n3(m)}$ kg, or ${n3(m / JUP_KG)} Jupiters.`, String.raw`Tilted: $${n3(m / JUP_KG)}/\sin30° = ${n3((2 * m) / JUP_KG)}$ Jupiters`, 'We call the first number m sin i. It is the least that the planet can weigh.']; },
    second: ($) => { const f = (tilt) => root((m) => wobble({ m, M: 1, P: $.P, tilt, e: 0 }).K - $.K, 1e-4, 20); const m = f(90); return { v: ($.K * SUN) / (m * JUP_KG) / 1000, m, t: f(30) }; },
    sim: { scenario: 'jupiter', setup(s, $) { s.M = 1; s.e = 0; s.tilt = 90; s.logP = Math.log10($.P); s.logm = Math.log10(($.K * SUN) / cbrt((2 * PI * G * SUN) / ($.P * DAY)) / JUP_KG); }, read: (c) => ({ v: (c.K * SUN) / (c.least * JUP_KG) / 1000, m: c.least, t: 2 * c.least }) },
    cases: [kase('near 51 Pegasi b', { K: 60, P: 4 }, { v: 134.1, m: 0.4688, t: 0.9375 })],
  }),
  base('8', '8.2', 'wobble', {
    title: 'What the wobble hides', kind: 'conceptual', lab: 'wobble',
    vars: { q: choice(['least', 'A wobble gives a mass of “at least one Jupiter”. Why only at least?'], ['face', 'We see an orbit exactly face on. What do the star’s lines do?'], ['red', 'The star’s lines move to the red. Which way is the planet going?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the answer', [
      ['tilt', 'We see only the motion toward us and away, and we do not know the tilt', 'A heavier planet on a more tilted orbit gives the same swing.'],
      ['still', 'They stay where they are', 'The star moves across our line of sight, and never along it.'],
      ['near', 'Toward us', 'The star goes away from us, and the planet is always on the other side of the center, going the other way.'],
      ['away', 'Away from us, with the star', 'Star and planet always move in opposite ways. Their momenta cancel.'],
    ], ($) => ({ least: 'tilt', face: 'still', red: 'near' })[$.q])],
    hints: ['Lines shift only for motion along the line of sight.', 'Two skaters push off from each other.'],
    steps: ($) => [$.q === 'least' ? 'If the planet also crosses its star, the orbit must be edge on. Then the true mass is known.' : 'Try it in the lab: set the tilt to zero, or swing the planet round.'],
    cases: [kase('m sin i', { q: 'least' }, { a: 'tilt' })],
  }),
  base('9', '8.2', 'bulk', {
    title: 'What the density says', level: 2,
    vars: { p: named(BODY) },
    text: (T, $) => `A wobble or a tug gives ${BODY[$.p][0]} a mass of ${BODY[$.p][1]} Earth masses. A dip or a picture gives it a radius of ${BODY[$.p][2]} Earth radii. The Earth has 5.972 × $10^{24}$ kg, a radius of 6371 km and a mean density of 5513 kg/m³. What is the planet’s mean density? What is it mostly made of?`,
    parts: [
      num('d', dense, 'kg/m³', { label: 'density', traps: [[($) => (BODY[$.p][1] / BODY[$.p][2] ** 2) * 5513, 'Bulk goes as the cube of the radius.'], [($) => (BODY[$.p][1] / BODY[$.p][2]) * 5513, 'Bulk goes as the cube of the radius.']] }),
      pick('m', 'mostly', [
        ['rock', 'Rock and metal', 'Rocky worlds of Earth’s size come out near 4000 to 6000 kg/m³.'],
        ['gas', 'Hydrogen and helium', 'Below the density of water, only light gas will do.'],
        ['ice', 'Water and other ices, with some rock and a coat of gas', 'At 1600 kg/m³ it is too heavy for a ball of hydrogen of this size, and far too light for rock.'],
      ], ($) => BODY[$.p][3]),
    ],
    hints: ['In Earth units the density is mass over radius cubed.', 'Water has 1000 kg/m³ and rock about 3000, more when it is pressed.'],
    steps: ($) => { const [, m, r] = BODY[$.p]; return [String.raw`$\frac{${m}}{${r}^3} = ${n3(m / r ** 3)}$ of the Earth’s density`, String.raw`$${n3(m / r ** 3)}\times5513 = ${n3((m / r ** 3) * 5513)}$ kg/m³`]; },
    second: ($) => ({ d: (BODY[$.p][1] * EARTH) / area((r) => 4 * PI * r * r, 0, BODY[$.p][2] * 6.371e6, 4000) }),
    cases: [kase('0.33 g/cm³: Wikipedia, HD 209458 b', { p: 'hd' }, { d: 340.7, m: 'gas' })],
  }),
  base('10', '8.2', 'bulk', {
    title: 'Two methods are better than one', kind: 'conceptual', level: 2,
    vars: { q: choice(['both', 'Why do astronomers want both a dip and a wobble for the same planet?'], ['hot', 'The first planets found were giants that hug their stars. Are most planets like that?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the answer', [
      ['dens', 'One gives the size and the other the mass. Together they tell what it is made of', 'A ball of gas and a ball of rock can have the same size, or the same mass, but not both.'],
      ['bias', 'No. Those are the ones that both methods find most easily', 'They move their stars most, and cross them most often.'],
      ['most', 'Yes. We found them first because there are more of them', 'Only about one star in a hundred has one.'],
      ['check', 'Only to be sure that the planet is there', 'It does help with that. But the two numbers say different things, and that is worth more.'],
    ], ($) => ($.q === 'both' ? 'dens' : 'bias'))],
    hints: ['What does each method measure?', 'Think of fishing with a net of wide holes.'],
    steps: ($) => [$.q === 'both' ? 'Density is mass over bulk. You need both.' : 'What you find depends on how you look. Later surveys found that small planets are far more common than giants.'],
    cases: [kase('size and mass', { q: 'both' }, { a: 'dens' })],
  }),
  base('11', '8.3', 'sniff', {
    title: 'How thick is its sky?', level: 2,
    vars: { p: named(AIRY) },
    text: (T, $) => { const [n, t, M, g, r, s] = AIRY[$.p]; return `Take ${n}. Its air is at ${t} K, and one mole of it has a mass of ${M} g. Gravity is ${g} m/s². The planet has ${r} Earth ${r === 1 ? 'radius' : 'radii'} of 6371 km, and the star has ${s} of the Sun’s 695,700 km. R is 8.314 J/(mol·K). Find the scale height of its air. By how many parts in a million does the dip deepen if the air blocks light one scale height higher? It is 2R_pH/R_star².`; },
    parts: [
      num('H', H, 'km', { label: 'scale height', traps: [[($) => H($) * 1000, 'That is in metres.'], [($) => (8.314 * AIRY[$.p][1]) / ((AIRY[$.p][2] / 1000) * (AIRY[$.p][3] > 9 ? 4.3 : 9.81)) / 1000, 'Use the gravity of this planet.']] }),
      num('D', ($) => bit($) * 1e6, 'ppm', { label: 'extra dip', traps: [[($) => (bit($) * 1e6) / 2, 'A ring of radius R and width H has area 2πRH. Keep the 2.']] }),
    ],
    hints: ['H = RT/(Mg), with M in kg.', 'A thin ring has area 2πR_pH, and the star has πR_star².'],
    steps: ($) => { const [, t, M, g, r, s] = AIRY[$.p]; return [String.raw`$H = \frac{8.314\times${t}}{${n3(M / 1000)}\times${g}} = ${n3(H($) * 1000)}$ m`, String.raw`$\frac{2\times${n3(r * 6371)}\times${n3(H($))}}{(${n3(s * RSUN)})^2} = ${n3(bit($))}$`, $.p === 'earth' ? 'So small a change needs many dips added together.' : 'A telescope in space can see that.']; },
    second: ($) => { const [, T, M, g, Rp, Rs] = AIRY[$.p]; const c = sniff({ Rs, Rp, T, M, g, lam: 3.5, gases: [] }); return { H: c.H, D: (area((r) => 2 * PI * r, Rp * 6371 - c.H / 2, Rp * 6371 + c.H / 2, 200) / (PI * (Rs * RSUN) ** 2)) * 1e6 }; },
    cases: [kase('WASP-39 b', { p: 'wasp' }, { H: 983.6, D: 417.3 })],
  }),
  base('12', '8.3', 'sniff', {
    title: 'Is it hydrogen or something heavier?', level: 3, lab: 'sniff',
    vars: { M: choice([2.3, 'hydrogen with helium, at 2.3 g a mole'], [18, 'steam, at 18 g a mole'], [28, 'nitrogen, at 28 g a mole']), T: range(600, 1400, 200, 'K') },
    text: (T) => `A planet of 14.24 Earth radii crosses a star of 0.94 Suns in radius. Earth’s radius is 6371 km and the Sun’s is 695,700 km. Its gravity is 4.3 m/s². Suppose its air is ${T.M}, at ${T.T} K, with R = 8.314 J/(mol·K). In the color of carbon dioxide the air blocks light 7.5 scale heights higher than it does in a clear color. How much larger does the planet look, in km? By how much does the dip deepen, in ppm? Use 2R_pz/R_star² for a layer of height z.`,
    parts: [
      num('z', ($) => (7.5 * 8.314 * $.T) / (($.M / 1000) * 4.3) / 1000, 'km', { label: 'larger by', traps: [[($) => (8.314 * $.T) / (($.M / 1000) * 4.3) / 1000, 'That is one scale height. Take 7.5 of them.']] }),
      num('D', ($) => ((2 * 14.24 * 6371 * ((7.5 * 8.314 * $.T) / (($.M / 1000) * 4.3) / 1000)) / (0.94 * RSUN) ** 2) * 1e6, 'ppm', { label: 'deeper by', traps: [[($) => (((7.5 * 8.314 * $.T) / (($.M / 1000) * 4.3) / 1000) / (0.94 * RSUN)) ** 2 * 1e6, 'The layer is a ring round the planet, so its area is 2πR_pz.']] }),
    ],
    hints: ['Find H = RT/(Mg) in km.', 'Then z = 7.5H goes into 2R_pz/R_star².'],
    steps: ($) => { const h = (8.314 * $.T) / (($.M / 1000) * 4.3); const z = (7.5 * h) / 1000; return [String.raw`$H = \frac{8.314\times${$.T}}{${n3($.M / 1000)}\times4.3} = ${n3(h)}$ m`, String.raw`$7.5\times${n3(h / 1000)} = ${n3(z)}$ km`, String.raw`$\frac{2\times90720\times${n3(z)}}{(653960)^2} = ${n3((2 * 90723 * z) / 653958 ** 2)}$`, 'So the depth of the bands tells how heavy the air is. Deep bands mean hydrogen.']; },
    second: ($) => { const c = sniff({ Rs: 0.94, Rp: 14.24, T: $.T, M: $.M, g: 4.3, lam: 3.5, gases: [] }); return { z: c.H * 7.5, D: c.one * 7.5e6 }; },
    sim: { scenario: 'wasp', setup(s, $) { s.T = $.T; s.logM = Math.log10($.M); s.lam = 4.3; }, read: (c) => ({ z: 7.5 * c.H, D: 7.5e6 * c.one }) },
    cases: [kase('hydrogen at 1200 K', { M: 2.3, T: 1200 }, { z: 7566, D: 3210 })],
  }),
  base('13', '8.3', 'sniff', {
    title: 'A flat line', kind: 'conceptual', level: 2, lab: 'sniff',
    vars: { q: choice(['flat', 'A rocky planet’s dip has the same depth in every color, as well as we can measure. What can we say?'], ['why', 'In the color of carbon dioxide a planet’s dip is a little deeper than in other colors. Why?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the best answer', [
      ['rule', 'It has no thick, clear sky of hydrogen. It may have thin air, heavy air, clouds or none', 'All of these give a flat line within the error. More dips can narrow it down.'],
      ['ring', 'Gas round its edge blocks that color, so the planet looks larger', 'Starlight that would graze the edge is stopped there.'],
      ['bare', 'It has no air', 'It may have none. But heavy air lies close to the ground, and it would hide from us too.'],
      ['glow', 'The gas glows in that color and adds light', 'That would make the dip less deep.'],
    ], ($) => ($.q === 'flat' ? 'rule' : 'ring'))],
    hints: ['Which skies would show clear bands, and which would not?', 'What happens to starlight that passes through the thin edge?'],
    steps: ($) => [$.q === 'flat' ? 'In the lab, compare the puffy giant with the same one under clouds.' : 'In 2022 the Webb telescope saw this for WASP-39 b. It was the first clear sign of carbon dioxide on a planet of another star.'],
    cases: [kase('Wikipedia, WASP-39b', { q: 'why' }, { a: 'ring' })],
  }),
  base('14', '8.4', 'warm', {
    title: 'The right distance',
    vars: { s: named(GLOW) },
    text: (T, $) => `One estimate says that water could be liquid on a planet of the Sun from 0.84 to 1.7 AU. Other stars have the same light at a distance that is the square root of their brightness times as far. Take ${GLOW[$.s][0]}. Its light is ${GLOW[$.s][1]} of the Sun’s. Where are the inner and outer edges of this zone?`,
    parts: [
      num('i', ($) => 0.84 * sqrt(GLOW[$.s][1]), 'AU', { label: 'inner edge', traps: [[($) => 0.84 * GLOW[$.s][1] + ($.s === 'sun' ? 1 : 0), 'Light thins as the distance squared, so take the square root.']] }),
      num('o', ($) => 1.7 * sqrt(GLOW[$.s][1]), 'AU', { label: 'outer edge', traps: [[($) => 1.7 * GLOW[$.s][1] + ($.s === 'sun' ? 1 : 0), 'Light thins as the distance squared, so take the square root.']] }),
    ],
    hints: ['Find the square root of the star’s light.', 'Multiply both edges by it.'],
    steps: ($) => { const q = sqrt(GLOW[$.s][1]); return [String.raw`$\sqrt{${GLOW[$.s][1]}} = ${n3(q)}$`, String.raw`$0.84\times${n3(q)} = ${n3(0.84 * q)}$ AU and $1.7\times${n3(q)} = ${n3(1.7 * q)}$ AU`]; },
    second: ($) => { const f = (d0) => root((d) => 1 / d0 ** 2 - GLOW[$.s][1] / d ** 2, 1e-4, 50); return { i: f(0.84), o: f(1.7) }; },
    cases: [kase('TRAPPIST-1', { s: 'trap' }, { i: 0.01998, o: 0.04044 })],
  }),
  base('15', '8.4', 'warm', {
    title: 'A year in the warm zone', level: 3,
    vars: { s: named(GLOW) },
    text: (T, $) => `A planet of ${GLOW[$.s][0]} gets exactly as much light as the Earth does. The star’s light is ${GLOW[$.s][1]} and its mass ${GLOW[$.s][2]}, in units of the Sun’s. How far from the star is the planet? How long is its year, in days? At 1 AU from the Sun it is 365.25 days, and it goes as √(a³/M).`,
    parts: [
      num('a', ($) => sqrt(GLOW[$.s][1]), 'AU', { label: 'distance', traps: [[($) => GLOW[$.s][1] + ($.s === 'sun' ? 1 : 0), 'Take the square root of the light.']] }),
      num('P', ($) => 365.25 * sqrt(GLOW[$.s][1] ** 1.5 / GLOW[$.s][2]), 'days', { label: 'year', traps: [[($) => 365.25 * GLOW[$.s][1] ** 0.75 * ($.s === 'sun' ? 2 : 1), 'Put in the star’s own mass too. A lighter star pulls less, so the year is longer.']] }),
    ],
    hints: ['Equal light: L/a² = 1.', 'Then a^1.5 over the square root of the star’s mass.'],
    steps: ($) => { const [, L, M] = GLOW[$.s]; const a = sqrt(L); return [String.raw`$a = \sqrt{${L}} = ${n3(a)}$ AU`, String.raw`$365.25\times\sqrt{\frac{${n3(a)}^3}{${M}}} = ${n3(365.25 * sqrt(a ** 3 / M))}$ days`, L < 0.1 ? 'Short years mean many dips, so we find such planets first. They most likely keep one face to the star.' : 'A planet like this dips once in a year or more. It takes patience to find.']; },
    second: ($) => { const a = root((x) => 1 - GLOW[$.s][1] / x ** 2, 1e-3, 30); return { a, P: period(a, GLOW[$.s][2]) }; },
    cases: [kase('TRAPPIST-1', { s: 'trap' }, { a: 0.02379, P: 4.473 })],
  }),
  base('16', '8.4', 'see', {
    title: 'A firefly by a searchlight', level: 2,
    vars: { p: choice([0, 'the Earth, which throws back 30% of its light, has a radius of 6371 km and is 1 AU out'], [1, 'Jupiter, which throws back 50%, has a radius of 69,911 km and is 5.2 AU out']), d: range(5, 20, 5, 'parsecs') },
    derive: ($) => ({ A: [0.3, 0.5][$.p], R: [6371, 69911][$.p], a: [1, 5.2][$.p] }),
    text: (T) => `Someone ${T.d} parsecs away looks at the Sun and tries to see ${T.p}. A planet gives back about A(R/2a)² of the star’s light, and 1 AU is 1.496 × $10^{8}$ km. How many times brighter is the Sun than the planet, in billions? How far apart do they look, in arcseconds? At one parsec, 1 AU looks one arcsecond wide.`,
    parts: [
      num('c', ($) => 1 / ($.A * ($.R / (2 * $.a * 1.496e8)) ** 2) / 1e9, 'billion times', { label: 'brighter by', traps: [[($) => 1 / ($.A * ($.R / ($.a * 1.496e8)) ** 2) / 1e9, 'Keep the 2 under the line.']] }),
      num('s', ($) => $.a / $.d, 'arcseconds', { label: 'apart', traps: [[($) => $.a * $.d, 'Farther away looks smaller. Divide.']] }),
    ],
    hints: ['Put a in km, square the ratio, multiply by A, and turn it over.', 'Divide the AU by the parsecs.'],
    steps: ($) => { const q = $.A * ($.R / (2 * $.a * 1.496e8)) ** 2; return [String.raw`$${$.A}\times\left(\frac{${$.R}}{2\times${n3($.a * 1.496e8)}}\right)^2 = ${n3(q)}$`, `So the Sun is ${n3(1 / q / 1e9)} billion times as bright.`, String.raw`$${$.a}/${$.d} = ${n3($.a / $.d)}$ arcseconds`, 'Young giants are easier. They still glow with the heat of their birth, and in infrared that helps a great deal.']; },
    second: ($) => ({ c: 1 / contrast($.A, $.R / 6371, $.a) / 1e9, s: (Math.atan(($.a * 1.496e8) / ($.d * 3.0857e13)) * 180 * 3600) / PI }),
    cases: [kase('Jupiter from 10 parsecs', { p: 1, d: 10 }, { c: 0.9905, s: 0.52 })],
  }),
  base('17', '8.4', 'see', {
    title: 'Who can be photographed?', kind: 'conceptual',
    vars: { q: choice(['young', 'The four planets of HR 8799 were photographed. Why were they easier to see than Jupiter would be from there?'], ['infra', 'Why are such pictures taken in infrared and not in visible light?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the reason', [
      ['all', 'They are young and hot, heavy, and far from their star', 'They shine by their own heat, and their star’s glare is less out there.'],
      ['ratio', 'A warm planet shines in infrared, where the star’s lead is smaller', 'In visible light the planet only throws back a little starlight.'],
      ['near', 'They are the nearest planets to us', 'HR 8799 is over a hundred light-years away. Many stars with planets are nearer.'],
      ['big', 'They are as large as stars', 'They are about as wide as Jupiter.'],
    ], ($) => ($.q === 'young' ? 'all' : 'ratio'))],
    hints: ['Where does a young giant get its light?', 'In which colors does a body at 1000 K shine?'],
    steps: () => ['Their orbits take 50 years and more. Pictures taken over the years show them moving.'],
    cases: [kase('Wikipedia, HR 8799', { q: 'young' }, { a: 'all' })],
  }),
  base('18', '8.4', 'warm', {
    title: 'What “habitable” means', kind: 'conceptual', level: 2,
    vars: { q: choice(['zone', 'A rocky planet lies in its star’s habitable zone. What do we know?'], ['out', 'Could there be liquid water outside the habitable zone?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the answer', [
      ['could', 'It gets light enough that, with the right air, water could be liquid on its ground', 'Without the right air it may still be frozen or baked. Our Moon is in the zone too.'],
      ['under', 'Yes, for example under the ice of a moon that tides keep warm', 'The zone is about water on the ground, warmed by starlight.'],
      ['life', 'It has seas, and most likely life', 'The zone says nothing of whether there is water or air, and nothing at all of life.'],
      ['no', 'No. It would all be ice or steam', 'Europa and Enceladus have seas, and both are far outside it.'],
    ], ($) => ($.q === 'zone' ? 'could' : 'under'))],
    hints: ['What does the distance tell, and what does it leave open?', 'Think of Unit 6.'],
    steps: ($) => [$.q === 'zone' ? 'Mars is in some estimates of the zone. It has thin air, and its ground is frozen.' : 'Jupiter’s moon Europa is a good place to look.'],
    cases: [kase('Wikipedia, Habitable zone', { q: 'zone' }, { a: 'could' })],
  }),
];
