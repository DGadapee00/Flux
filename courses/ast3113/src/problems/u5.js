/** Unit 5 bank: the heat balance, blankets of gas, leaking air, air and height, and winds. */
import { AMU, GAS, K, SIGMA, SUNLIGHT, airAt, blanket, keeping, scaleHeight, speeds } from '@flux/subjects/physics/planets/air.js';
import { area, choice, inUnit, kase, n3, named, num, pick, range, root } from './kit.js';

const base = inUnit('u5');
const { sqrt, PI, exp, log, log10, sin, abs } = Math;
const RAD = PI / 180;
const YEAR = 3.156e7;
const SIG = '5.67 × $10^{-8}$ W/(m²·K⁴)';
const text0 = (x) => x.toLocaleString('en-US');

/** Name, distance AU, share thrown back, its real mean temperature. */
const PLANET = { mercury: ['Mercury', 0.387, 0.09], venus: ['Venus', 0.723, 0.77], mars: ['Mars', 1.524, 0.25], titan: ['Titan, a moon of Saturn', 9.58, 0.27] };
const WARM = { earth: ['Earth', 1, 0.3, 288], venus: ['Venus', 0.723, 0.77, 737], titan: ['Titan', 9.58, 0.27, 93.7] };
const cold = (d, A) => (SUNLIGHT * (1 - A) / (4 * SIGMA * d * d)) ** 0.25;
const GASES = { h2: ['hydrogen, H₂', 2], he: ['helium, He', 4], h2o: ['water, H₂O', 18], n2: ['nitrogen, N₂', 28], co2: ['carbon dioxide, CO₂', 44] };
/** World, top temperature, escape speed there. */
const TOPS = { earth: ['Earth', 1000, 10.8], mars: ['Mars', 250, 4.9], jupiter: ['Jupiter', 900, 59], moon: ['the Moon by day', 390, 2.38] };
const usual = (m, T) => sqrt((3 * K * T) / (m * AMU)) / 1000;
/** World, T, g, M, what its air is. */
const AIRS = { venus: ['Venus', 737, 8.87, 43.45, 'carbon dioxide'], mars: ['Mars', 210, 3.71, 43.3, 'carbon dioxide'], titan: ['Titan', 93.7, 1.352, 27.6, 'nitrogen and methane'], jupiter: ['Jupiter, where clouds of ammonia float', 165, 24.8, 2.3, 'hydrogen and helium'] };
const PEAK = { everest: ['Everest', 8.85], kili: ['Kilimanjaro', 5.9], denver: ['a city', 1.6] };
/** World, day in hours, wind m/s, latitude, size of the flow km. */
const SPIN = { earth: ['a storm on Earth', 23.93, 15, 40, 1000], jupiter: ['the Great Red Spot on Jupiter', 9.925, 120, 22, 16000], venus: ['the cloud tops of Venus', 5832, 100, 40, 6000] };
const side = ($) => 2 * ((2 * PI) / (SPIN[$.w][1] * 3600)) * SPIN[$.w][2] * sin(SPIN[$.w][3] * RAD);

export const U5 = [
  base('1', '5.1', 'balance', {
    title: 'How warm is it without air?',
    vars: { p: named(PLANET) },
    text: (T, $) => `Sunlight at Earth’s distance carries 1361 W/m². ${PLANET[$.p][0][0].toUpperCase()}${PLANET[$.p][0].slice(1)}${$.p === 'titan' ? ',' : ''} is ${PLANET[$.p][1]} AU from the Sun and throws back ${Math.round(100 * PLANET[$.p][2])}% of the light. σ is ${SIG}. How strong is sunlight there? What would the mean temperature be with no blanket of gas?`,
    parts: [
      num('S', ($) => SUNLIGHT / PLANET[$.p][1] ** 2, 'W/m²', { label: 'sunlight there', traps: [[($) => SUNLIGHT / PLANET[$.p][1], 'Light thins out as the square of the distance.'], [($) => SUNLIGHT * PLANET[$.p][1] ** 2, 'Divide by the square. Closer means stronger.']] }),
      num('T', ($) => cold(PLANET[$.p][1], PLANET[$.p][2]), 'K', { label: 'temperature', tol: 0.01, traps: [[($) => (SUNLIGHT * (1 - PLANET[$.p][2]) / (SIGMA * PLANET[$.p][1] ** 2)) ** 0.25, 'Spread the light over the whole ball. It catches a disc and has four times that surface.'], [($) => cold(PLANET[$.p][1], 0) * (PLANET[$.p][2] < 0.1 ? 1.1 : 1), 'Take off the light it throws back.']] }),
    ],
    hints: ['Divide 1361 by the distance squared.', 'S(1 − A)/4 = σT⁴. Solve for T.'],
    steps: ($) => { const [, d, A] = PLANET[$.p]; const s = SUNLIGHT / d ** 2; return [String.raw`$S = 1361/${d}^2 = ${n3(s)}$ W/m²`, String.raw`Taken in: $${n3(s)}\times${n3(1 - A)}/4 = ${n3((s * (1 - A)) / 4)}$ W/m²`, String.raw`$T = \sqrt[4]{${n3((s * (1 - A)) / 4)}/5.67\times10^{-8}} = ${n3(cold(d, A))}$ K`]; },
    second: ($) => { const [, d, A] = PLANET[$.p]; const T = root((t) => 4 * SIGMA * t ** 4 - (SUNLIGHT * (1 - A)) / d ** 2, 1, 2000); return { S: (4 * SIGMA * T ** 4) / (1 - A), T }; },
    cases: [kase('Venus takes in little light', { p: 'venus' }, { S: 2604, T: 226.7 })],
  }),
  base('2', '5.1', 'balance', {
    title: 'How thick is the blanket?', level: 2,
    vars: { p: named(WARM) },
    text: (T, $) => { const [n, d, A, t] = WARM[$.p]; return `${n} would be at ${Math.round(cold(d, A))} K with no gas to hold its heat. Its ground is at ${t} K. How many kelvin does the gas add? If T = T₀(1 + n)^¼, how many blankets n is that?`; },
    derive: ($) => ({ T0: Math.round(cold(WARM[$.p][1], WARM[$.p][2])), T: WARM[$.p][3] }),
    parts: [
      num('k', ($) => $.T - $.T0, 'K', { label: 'warmer by', tol: 0.01, traps: [[($) => $.T - 273, 'Compare with its bare temperature, not with melting ice.']] }),
      num('n', ($) => ($.T / $.T0) ** 4 - 1, 'blankets', { label: 'n', tol: 0.006, traps: [[($) => ($.T / $.T0) ** 4, 'Take away the 1.'], [($) => $.T / $.T0 - 1, 'Raise the ratio to the fourth power first.']] }),
    ],
    hints: ['Divide the two temperatures.', 'Raise the ratio to the fourth power, then take away 1.'],
    steps: ($) => [String.raw`$${$.T}-${$.T0} = ${n3($.T - $.T0)}$ K`, String.raw`$(${$.T}/${$.T0})^4 - 1 = ${n3(($.T / $.T0) ** 4 - 1)}$`, $.p === 'venus' ? 'More than a hundred full blankets. That is what 92 bar of carbon dioxide does.' : $.p === 'earth' ? 'About two thirds of one. Without it the seas would freeze.' : 'Less than one. A high haze on Titan also shades the ground, which this leaves out.'],
    second: ($) => ({ k: $.T - $.T0, n: root((n) => $.T0 * (1 + n) ** 0.25 - $.T, 0, 1e4) }),
    cases: [kase('Earth', { p: 'earth' }, { k: 33, n: 0.627 })],
  }),
  base('3', '5.1', 'balance', {
    title: 'What does the gas do?', kind: 'conceptual', lab: 'blanket',
    vars: { q: choice(['how', 'How does carbon dioxide make the ground warmer?'], ['venus', 'Venus takes in less sunlight than Earth does, and both have carbon dioxide in their air. Why is Venus 450 K hotter?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the reason', [
      ['stop', 'It lets sunlight in, soaks up infrared from the ground, and sends part of it back down', 'The ground then takes in sunlight and that as well. It warms until the same heat gets out.'],
      ['thick', 'It has so much of the gas that infrared needs a hundred steps to get out', 'Each layer warms the one below. The ground at the bottom must be hottest.'],
      ['near', 'It is nearer to the Sun', 'It is nearer, but its bright clouds throw back 77% of the light. Bare, it would be colder than Earth is.'],
      ['ozone', 'It makes a hole that lets in more sunlight', 'That mixes up two things. The ozone hole lets in ultraviolet, and does not cause the warming.'],
    ], ($) => ($.q === 'how' ? 'stop' : 'thick'))],
    hints: ['Sunlight is mostly visible light. What kind of light does warm ground give off?', 'Compare what goes in with what must come out.'],
    steps: ($) => [$.q === 'how' ? 'No heat is made by the gas. It slows the way out, so the ground must get warmer to push the same heat through.' : 'In the lab, take the gas off Venus. It falls to 227 K.'],
    cases: [kase('Wikipedia, Idealized greenhouse model', { q: 'how' }, { a: 'stop' })],
  }),
  base('4', '5.1', 'balance', {
    title: 'Where could seas be?', level: 3,
    vars: { n: choice([0.64, 'the blanket Earth has, n = 0.64'], [0, 'no blanket of gas at all'], [3, 'a thick blanket, n = 3']), A: range(0.1, 0.4, 0.1, '') },
    text: (T) => `A planet has ${T.n}, and throws back ${Math.round(100 * Number(T.A))}% of the sunlight. At Earth’s distance sunlight carries 1361 W/m². σ is ${SIG}. Its ground is at T = [S(1 − A)(1 + n)/4σ]^¼. At what distance from the Sun is its ground at 373 K, where water boils? At what distance is it at 273 K, where water freezes?`.replace(/back (\d+)%/, (_, x) => `back ${x}%`),
    parts: [
      num('a', ($) => sqrt((SUNLIGHT * (1 - $.A) * (1 + $.n)) / (4 * SIGMA * 373 ** 4)), 'AU', { label: 'boils inside', tol: 0.015, traps: [[($) => (SUNLIGHT * (1 - $.A) * (1 + $.n)) / (4 * SIGMA * 373 ** 4), 'Light goes as 1/d². Take the square root.']] }),
      num('b', ($) => sqrt((SUNLIGHT * (1 - $.A) * (1 + $.n)) / (4 * SIGMA * 273 ** 4)), 'AU', { label: 'freezes beyond', tol: 0.015, traps: [[($) => sqrt((SUNLIGHT * (1 - $.A)) / (4 * SIGMA * 273 ** 4)) * ($.n ? 1 : 2), 'Keep the blanket in.']] }),
    ],
    hints: ['Put S = 1361/d² and solve for d.', 'The two distances differ by the square of 373/273.'],
    steps: ($) => { const d = (T) => sqrt((SUNLIGHT * (1 - $.A) * (1 + $.n)) / (4 * SIGMA * T ** 4)); return [String.raw`$d = \sqrt{\frac{1361\times${n3(1 - $.A)}\times${n3(1 + $.n)}}{4\sigma T^4}}$`, String.raw`At 373 K: $${n3(d(373))}$ AU. At 273 K: $${n3(d(273))}$ AU.`, 'The band is 1.87 times as far at its outer edge as at its inner one. Real planets change their clouds and ice as they warm, which makes the band narrower.']; },
    second: ($) => { const f = (T) => root((d) => blanket({ d, A: $.A, n: $.n }).T - T, 0.05, 20); return { a: f(373), b: f(273) }; },
    cases: [kase('Earth’s blanket', { n: 0.64, A: 0.3 }, { a: 0.5983, b: 1.117 })],
  }),
  base('5', '5.1', 'balance', {
    title: 'Ice that keeps itself', level: 2,
    vars: { A: range(0.5, 0.65, 0.05, ''), q: choice(['cold', 'mostly white'], ['ice', 'mostly bright ice']) },
    text: (T) => `Suppose Earth froze over and became ${T.q}, so that it threw back ${Math.round(100 * Number(T.A))}% of the light. Its gas stays as it is, with n = 0.64. Sunlight carries 1361 W/m², and σ is ${SIG}. How much heat does each square metre take in, all round the globe? What is the temperature of the ground? Will the ice melt by itself?`,
    parts: [
      num('S', ($) => (SUNLIGHT * (1 - $.A)) / 4, 'W/m²', { label: 'taken in', traps: [[($) => SUNLIGHT * (1 - $.A), 'Spread it over the whole ball: divide by 4.'], [($) => (SUNLIGHT * $.A) / 4, 'That is the part thrown back.']] }),
      num('T', ($) => blanket({ d: 1, A: $.A, n: 0.64 }).T, 'K', { label: 'ground', tol: 0.01, traps: [[($) => cold(1, $.A), 'Put in the blanket too, (1 + n)^¼.']] }),
      pick('m', 'the ice', [['stay', 'Stays', 'Below 273 K the ice remains, and it goes on throwing back the light.'], ['melt', 'Melts', 'That needs 273 K or more.']], 'stay'),
    ],
    hints: ['Taken in is S(1 − A)/4.', 'T = [taken in × (1 + n)/σ]^¼.'],
    steps: ($) => { const q = (SUNLIGHT * (1 - $.A)) / 4; return [String.raw`$1361\times${n3(1 - $.A)}/4 = ${n3(q)}$ W/m²`, String.raw`$\sqrt[4]{${n3(q)}\times1.64/5.67\times10^{-8}} = ${n3(blanket({ d: 1, A: $.A, n: 0.64 }).T)}$ K`, 'With the same Sun, Earth can be warm with dark seas or frozen with white ice. Rocks show that it did freeze nearly all over, some 700 million years ago. Gas from volcanoes may have built up until it thawed.']; },
    second: ($) => { const T = root((t) => (SIGMA * t ** 4) / 1.64 - (SUNLIGHT * (1 - $.A)) / 4, 10, 600); return { S: (SIGMA * T ** 4) / 1.64, T }; },
    cases: [kase('60% thrown back', { A: 0.6, q: 'ice' }, { S: 136.1, T: 250.5, m: 'stay' })],
  }),
  base('6', '5.2', 'leak', {
    title: 'How fast is a molecule?',
    vars: { g: named(GASES), T: range(200, 1000, 50, 'K') },
    text: (T, $) => `Take a gas of ${GASES[$.g][0]}, at ${T.T} K. One molecule has a mass of ${GASES[$.g][1]} units of 1.661 × $10^{-27}$ kg, and k is 1.381 × $10^{-23}$ J/K. What is the usual speed, √(3kT/m)? What escape speed would a world need to keep this gas for billions of years?`,
    parts: [
      num('v', ($) => usual(GASES[$.g][1], $.T), 'km/s', { label: 'usual speed', traps: [[($) => usual(GASES[$.g][1], $.T) * 1000, 'That is in m/s.'], [($) => usual(1, $.T) * ($.g === 'h2' ? 2 : 1), 'Use the mass of the whole molecule.']] }),
      num('e', ($) => 6 * usual(GASES[$.g][1], $.T), 'km/s', { label: 'escape speed needed', traps: [[($) => usual(GASES[$.g][1], $.T) * 1.0001, 'At that escape speed more than a third of it is fast enough to leave. The rule of thumb is six times.']] }),
    ],
    hints: ['Put the mass in kg.', 'The rule of thumb is six times the usual speed.'],
    steps: ($) => { const m = GASES[$.g][1]; const v = usual(m, $.T); return [String.raw`$m = ${m}\times1.661\times10^{-27} = ${n3(m * AMU)}$ kg`, String.raw`$\sqrt{\frac{3\times1.381\times10^{-23}\times${$.T}}{${n3(m * AMU)}}} = ${n3(v * 1000)}$ m/s`, String.raw`Six times that is ${n3(6 * v)} km/s.`]; },
    second: ($) => { const m = GASES[$.g][1]; const s = area((v) => v * v * speeds(v, m, $.T), 0, 12 * usual(m, $.T), 4000); return { v: sqrt(s), e: 6 * sqrt(s) }; },
    cases: [kase('nitrogen at 300 K', { g: 'n2', T: 300 }, { v: 0.517, e: 3.102 })],
  }),
  base('7', '5.2', 'leak', {
    title: 'Keep it or lose it?', level: 2,
    vars: { w: named(TOPS), g: named(GASES, ['h2', 'he', 'n2', 'co2']) },
    text: (T, $) => `The thin top of the air of ${TOPS[$.w][0]} is at about ${TOPS[$.w][1]} K, and the escape speed there is ${TOPS[$.w][2]} km/s. Take ${GASES[$.g][0]}, whose molecule has a mass of ${GASES[$.g][1]} units of 1.661 × $10^{-27}$ kg. k is 1.381 × $10^{-23}$ J/K. Divide the escape speed by the usual speed √(3kT/m). Can the world keep this gas for billions of years? Use the rule of six.`,
    parts: [
      num('r', ($) => TOPS[$.w][2] / usual(GASES[$.g][1], TOPS[$.w][1]), 'times', { label: 'escape ÷ usual', traps: [[($) => usual(GASES[$.g][1], TOPS[$.w][1]) / TOPS[$.w][2], 'That is the other way up.'], [($) => (TOPS[$.w][2] / usual(GASES[$.g][1], TOPS[$.w][1])) ** 2, 'That compares energies. The rule of six compares speeds.']] }),
      pick('k', 'the gas', [['keep', 'Stays', 'The ratio is more than six.'], ['lose', 'Leaks away', 'The ratio is less than six, and there has been plenty of time.']], ($) => (TOPS[$.w][2] / usual(GASES[$.g][1], TOPS[$.w][1]) > 6 ? 'keep' : 'lose')),
    ],
    valid: ($) => abs(TOPS[$.w][2] / usual(GASES[$.g][1], TOPS[$.w][1]) - 6) > 0.4,
    hints: ['Find the usual speed first, in km/s.', 'Is the ratio above 6?'],
    steps: ($) => { const [, T, e] = TOPS[$.w]; const v = usual(GASES[$.g][1], T); return [String.raw`Usual speed: ${n3(v)} km/s`, String.raw`$${e}/${n3(v)} = ${n3(e / v)}$`, e / v > 6 ? 'Above six, so it can stay.' : 'Below six, so it has gone, unless something keeps making more.']; },
    second: ($) => { const [, T, e] = TOPS[$.w]; return { r: keeping({ m: GASES[$.g][1], T, vesc: e }).s / sqrt(1.5) }; },
    cases: [kase('helium at Earth', { w: 'earth', g: 'he' }, { r: 4.327, k: 'lose' })],
  }),
  base('8', '5.2', 'leak', {
    title: 'Two moons, one sky', kind: 'conceptual',
    vars: { q: choice(['titan', 'Titan and our Moon pull about equally hard at the surface. Titan has thick air and the Moon has none. Why?'], ['h', 'Earth keeps its nitrogen and loses its hydrogen. Both are equally warm. Why?'], ['jup', 'Jupiter still has the hydrogen it was born with. Why?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the reason', [
      ['cold', 'Titan is far colder, so its molecules are slower', 'It is near 94 K, ten times as far from the Sun as we are. Slow molecules stay.'],
      ['light', 'Hydrogen is light, so at the same temperature it moves faster', 'The energy is the same, so a molecule of 1/14 the mass has 3.7 times the speed.'],
      ['strong', 'Its pull is so strong that even hydrogen is far too slow to leave', 'The escape speed is near 60 km/s, and hydrogen at its top moves at about 3.'],
      ['float', 'Hydrogen floats up like a balloon and drifts off into space', 'Being light takes it up, but only speed can take it away. It must beat the escape speed.'],
    ], ($) => ({ titan: 'cold', h: 'light', jup: 'strong' })[$.q])],
    hints: ['Two speeds matter: the usual speed and the escape speed.', 'The usual speed depends on temperature and on the weight of the molecule.'],
    steps: ($) => [{ titan: 'Escape speeds: 2.6 km/s for Titan and 2.4 for the Moon. So the difference is the temperature.', h: 'The ratio of escape speed to usual speed is above 11 for nitrogen and about 3 for hydrogen.', jup: 'The ratio is above 17. This is why Jupiter is made mostly of hydrogen and helium.' }[$.q]],
    cases: [kase('light gases first: Wikipedia, Jeans escape', { q: 'h' }, { a: 'light' })],
  }),
  base('9', '5.2', 'leak', {
    title: 'The tail of the curve', level: 3, lab: 'keep',
    vars: { m: choice([1, 'hydrogen atoms, of 1 mass unit'], [2, 'hydrogen molecules, of 2 mass units'], [4, 'helium atoms, of 4 mass units']), T: range(600, 1600, 100, 'K') },
    text: (T) => `At the top of Earth’s air the escape speed is 10.8 km/s. Consider ${T.m}, at ${T.T} K. One mass unit is 1.661 × $10^{-27}$ kg, and k is 1.381 × $10^{-23}$ J/K. Find s = v_esc/√(2kT/m). When s is large, the share of molecules fast enough to leave is about (2s/√π)e^(−s²)(1 + 1/(2s²)). Give the base-10 logarithm of that share.`,
    parts: [
      num('s', ($) => keeping({ m: $.m, T: $.T, vesc: 10.8 }).s, '', { label: 's', traps: [[($) => 10.8 / usual($.m, $.T), 'That uses √(3kT/m). Here it is √(2kT/m).']] }),
      num('L', ($) => log10(keeping({ m: $.m, T: $.T, vesc: 10.8 }).fast), '', { label: 'log₁₀ of the share', tol: 0.02, traps: [[($) => -(keeping({ m: $.m, T: $.T, vesc: 10.8 }).s ** 2), 'Turn the power of e into a power of 10. Multiply by 0.4343, and keep the factor in front.']] }),
    ],
    hints: ['√(2kT/m) is the most likely speed. Put it in km/s.', 'log₁₀ of e^(−s²) is −0.4343 s². Add log₁₀ of the rest.'],
    steps: ($) => { const c = keeping({ m: $.m, T: $.T, vesc: 10.8 }); return [String.raw`Most likely speed: ${n3(c.top)} km/s`, String.raw`$s = 10.8/${n3(c.top)} = ${n3(c.s)}$, and $s^2 = ${n3(c.s ** 2)}$.`, String.raw`$-0.4343\times${n3(c.s ** 2)}+\log_{10}\frac{2\times${n3(c.s)}}{\sqrt\pi}+\dots = ${n3(log10(c.fast))}$`, 'Each factor of two in the mass doubles the power. That is why hydrogen goes and heavier gases stay.']; },
    second: ($) => { const s = sqrt(($.m * AMU * 10800 ** 2) / (2 * K * $.T)); const f = area((v) => speeds(v, $.m, $.T), 10.8, 10.8 * (1 + 8 / s), 20000); return { s, L: log10(f) }; },
    sim: { scenario: 'earth', setup(s, $) { s.T = $.T; s.logM = log10($.m); s.vesc = 10.8; }, read: (c) => ({ s: c.s, L: log10(c.fast) }) },
    cases: [kase('hydrogen atoms at 1000 K', { m: 1, T: 1000 }, { s: 2.648, L: -2.543 })],
  }),
  base('10', '5.3', 'column', {
    title: 'How deep is the sky?',
    vars: { w: named(AIRS) },
    text: (T, $) => { const [n, t, g, M, what] = AIRS[$.w]; return `Consider the air of ${n}. It is mostly ${what}, and one mole has a mass of ${M} g. The temperature is ${t} K and gravity is ${g} m/s². R is 8.314 J/(mol·K). How high must you go for the pressure to fall to 1/e of its value, if the temperature stays the same? How high for it to fall to half?`; },
    parts: [
      num('H', ($) => scaleHeight(AIRS[$.w][1], AIRS[$.w][2], AIRS[$.w][3]), 'km', { label: 'scale height', traps: [[($) => scaleHeight(AIRS[$.w][1], AIRS[$.w][2], AIRS[$.w][3]) * 1000, 'That is in metres.'], [($) => scaleHeight(AIRS[$.w][1], 9.81, AIRS[$.w][3]), 'Use the gravity of this world.']] }),
      num('h', ($) => Math.LN2 * scaleHeight(AIRS[$.w][1], AIRS[$.w][2], AIRS[$.w][3]), 'km', { label: 'to half', traps: [[($) => scaleHeight(AIRS[$.w][1], AIRS[$.w][2], AIRS[$.w][3]) / 2, 'The fall is not in a straight line. Use e^(−z/H) = 1/2.']] }),
    ],
    hints: ['H = RT/(Mg), with M in kg.', 'Half is at z = H ln 2.'],
    steps: ($) => { const [, t, g, M] = AIRS[$.w]; const H = scaleHeight(t, g, M); return [String.raw`$H = \frac{8.314\times${t}}{${n3(M / 1000)}\times${g}} = ${n3(H * 1000)}$ m`, String.raw`$${n3(H)}\times\ln2 = ${n3(H * Math.LN2)}$ km`]; },
    second: ($) => { const [, t, g, M] = AIRS[$.w]; const c = (M * g) / (GAS * t); return { H: area((z) => exp(-c * z), 0, 40 / c, 20000), h: root((z) => exp(-c * z) - 0.5, 0, 20 / c) }; },
    cases: [kase('Mars', { w: 'mars' }, { H: 10.87, h: 7.53 })],
  }),
  base('11', '5.3', 'column', {
    title: 'Breathing on a mountain', lab: 'column',
    vars: { m: named(PEAK), T0: range(278, 298, 5, 'K') },
    text: (T, $) => `The air at sea level is at ${T.T0} K and 1.013 bar. Use a scale height of H = RT/(Mg), with R = 8.314 J/(mol·K), M = 0.02897 kg/mol and g = 9.81 m/s², and take the temperature as the same all the way up. What is the pressure on ${PEAK[$.m][0]}, ${PEAK[$.m][1]} km high? What percentage of the air is below you?`,
    parts: [
      num('p', ($) => 1.013 * exp(-PEAK[$.m][1] / scaleHeight($.T0, 9.81, 28.97)), 'bar', { label: 'pressure', traps: [[($) => 1.013 * 10 ** (-PEAK[$.m][1] / scaleHeight($.T0, 9.81, 28.97)), 'Use a power of e, not of 10.'], [($) => 1.013 * exp(-scaleHeight($.T0, 9.81, 28.97) / PEAK[$.m][1]), 'Turn z/H the right way up.']] }),
      num('b', ($) => 100 * (1 - exp(-PEAK[$.m][1] / scaleHeight($.T0, 9.81, 28.97))), '%', { label: 'below you', traps: [[($) => 100 * exp(-PEAK[$.m][1] / scaleHeight($.T0, 9.81, 28.97)), 'That is the part above you.']] }),
    ],
    hints: ['Work out H in km first.', 'The pressure is the weight of the air above. So the share of the pressure is the share of the air above you.'],
    steps: ($) => { const H = scaleHeight($.T0, 9.81, 28.97); const z = PEAK[$.m][1]; return [String.raw`$H = \frac{8.314\times${$.T0}}{0.02897\times9.81} = ${n3(H * 1000)}$ m`, String.raw`$1.013\,e^{-${z}/${n3(H)}} = ${n3(1.013 * exp(-z / H))}$ bar`, `Below you: ${n3(100 * (1 - exp(-z / H)))}%. Real air is colder higher up, so the true pressure is a little lower.`]; },
    second: ($) => { const H = scaleHeight($.T0, 9.81, 28.97); const z = PEAK[$.m][1]; const above = area((q) => exp(-q / H), z, z + 40 * H, 20000) / H; return { p: 1.013 * above, b: 100 * (1 - above) }; },
    cases: [kase('Everest at 288 K', { m: 'everest', T0: 288 }, { p: 0.3544, b: 65.0 })],
  }),
  base('12', '5.3', 'lapse', {
    title: 'Air over a mountain',
    vars: { w: choice([9.81, 'Earth, where g is 9.81 m/s² and c_p is 1005 J/(kg·K)'], [3.71, 'Mars, where g is 3.71 m/s² and c_p is 740 J/(kg·K)']), z: range(1, 4, 0.5, 'km') },
    derive: ($) => ({ L: $.w === 9.81 ? 9.81 / 1.005 : 3.71 / 0.74 }),
    text: (T) => `On ${T.w}, wind pushes dry air up a slope that is ${T.z} km high. Air that rises spreads out and cools by g/c_p for each metre. How much does it cool for each km? How much colder is it at the top?`,
    parts: [
      num('L', ($) => $.L, 'K/km', { label: 'for each km', traps: [[($) => $.L / 1000, 'That is for each metre.'], [($) => 6.5, 'That is the mean for Earth’s moist air. Dry air cools faster.']] }),
      num('d', ($) => $.L * $.z, 'K', { label: 'colder by', traps: [[($) => ($.L * $.z) / 1000, 'Use K for each km with the height in km.'], [($) => $.L * $.z * 2, 'It goes up once.']] }),
    ],
    hints: ['g/c_p is in K for each metre.', 'Multiply by the height.'],
    steps: ($) => [String.raw`$${$.w}/${$.w === 9.81 ? 1005 : 740} = ${n3($.L / 1000)}$ K/m, or ${n3($.L)} K/km.`, String.raw`$${n3($.L)}\times${$.z} = ${n3($.L * $.z)}$ K`, 'No heat leaves it. The air does work as it swells, and that comes out of its own warmth.'],
    second: ($) => { const c = $.w === 9.81 ? 1005 : 740; return { L: root((x) => (c * x) / 1000 - $.w, 0, 100), d: ($.w * $.z * 1000) / c }; },
    cases: [kase('9.8 K/km: Wikipedia, Lapse rate', { w: 9.81, z: 2 }, { L: 9.76, d: 19.52 })],
  }),
  base('13', '5.3', 'lapse', {
    title: 'A mild place on Venus', level: 3,
    vars: { z: range(45, 57, 1, 'km'), who: choice(['ball', 'A research balloon'], ['ship', 'A crewed airship']) },
    text: (T) => `The ground of Venus is at 737 K and 92 bar. Going up, it gets colder by 7.7 K for each km. ${T.who} floats ${T.z} km up. How warm is it there? The pressure is P = P₀(T/T₀)^k, with k = Mg/(RΓ), M = 0.04345 kg/mol, g = 8.87 m/s², R = 8.314 J/(mol·K) and Γ = 0.0077 K/m. Find the pressure there.`,
    parts: [
      num('T', ($) => 737 - 7.7 * $.z, 'K', { label: 'temperature', traps: [[($) => 737 - 9.8 * $.z * 0.9, 'Use 7.7 K/km.'], [($) => 7.7 * $.z, 'That is the drop.']] }),
      num('P', ($) => airAt({ P0: 92, T0: 737, g: 8.87, M: 43.45, fall: 7.7, stop: 58 }, $.z).P, 'bar', { label: 'pressure', tol: 0.03, traps: [[($) => 92 * exp(-$.z / scaleHeight(737, 8.87, 43.45)), 'That takes the air to be 737 K all the way up. It gets colder, and the pressure falls faster.']] }),
    ],
    hints: ['Take the drop away from 737 K.', 'k comes out near 6.02.'],
    steps: ($) => { const t = 737 - 7.7 * $.z; const k = (0.04345 * 8.87) / (8.314 * 0.0077); return [String.raw`$737-7.7\times${$.z} = ${n3(t)}$ K`, String.raw`$k = \frac{0.04345\times8.87}{8.314\times0.0077} = ${n3(k)}$`, String.raw`$92\times\left(\frac{${n3(t)}}{737}\right)^{${n3(k)}} = ${n3(92 * (t / 737) ** k)}$ bar`, 'Somewhere near here both are close to what we have at home. But the clouds are made of sulfuric acid.']; },
    second: ($) => { let L = log(92); const n = 20000; for (let i = 0; i < n; i++) { const h = ((i + 0.5) * $.z * 1000) / n; L -= ((($.z * 1000) / n) * 0.04345 * 8.87) / (8.314 * (737 - 0.0077 * h)); } return { T: 737 - 0.0077 * $.z * 1000, P: exp(L) }; },
    cases: [kase('50 km', { z: 50, who: 'ball' }, { T: 352, P: 1.076 })],
  }),
  base('14', '5.3', 'column', {
    title: 'The weight of a sky', level: 2,
    vars: { w: choice(['earth', 'Earth'], ['mars', 'Mars'], ['venus', 'Venus'], ['titan', 'Titan']) },
    text: (T, $) => { const [P, g, R] = { earth: [1.013, 9.81, 6371], mars: [0.0061, 3.71, 3389.5], venus: [92, 8.87, 6051.8], titan: [1.467, 1.352, 2574.7] }[$.w]; return `The air of ${T.w} presses on the ground with ${P} bar, and 1 bar is $10^{5}$ N/m². Gravity is ${g} m/s² and the radius is ${R} km. How many kg of air stand on each square metre? What is the mass of all the air, in units of $10^{18}$ kg?`; },
    derive: ($) => { const [P, g, R] = { earth: [1.013, 9.81, 6371], mars: [0.0061, 3.71, 3389.5], venus: [92, 8.87, 6051.8], titan: [1.467, 1.352, 2574.7] }[$.w]; return { P, g, R }; },
    parts: [
      num('m', ($) => ($.P * 1e5) / $.g, 'kg/m²', { label: 'on each m²', traps: [[($) => $.P * 1e5, 'That is the weight in newtons. Divide by g.']] }),
      num('M', ($) => (($.P * 1e5) / $.g) * 4 * PI * ($.R * 1000) ** 2 / 1e18, '× 10¹⁸ kg', { label: 'all of it', traps: [[($) => (($.P * 1e5) / $.g) * PI * ($.R * 1000) ** 2 / 1e18, 'The surface is 4πR².']] }),
    ],
    hints: ['Pressure is the weight of the air above each square metre.', 'Multiply by 4πR².'],
    steps: ($) => { const m = ($.P * 1e5) / $.g; const A = 4 * PI * ($.R * 1000) ** 2; return [String.raw`$${n3($.P * 1e5)}/${$.g} = ${n3(m)}$ kg/m²`, String.raw`$${n3(m)}\times${n3(A)} = ${n3(m * A)}$ kg`, { earth: 'Ten tonnes on each square metre. You do not feel it because the air inside you pushes back.', mars: 'Less than half a percent of Earth’s.', venus: 'About 90 times the mass of Earth’s air.', titan: 'Titan is small, and its sky holds more air than ours.' }[$.w]]; },
    second: ($) => { const H = 10000; const rho = ($.P * 1e5) / ($.g * H); const m = area((z) => rho * exp(-z / H), 0, 40 * H, 20000); return { m, M: (m * area((c) => 2 * PI * ($.R * 1000) ** 2, -1, 1, 4)) / 1e18 }; },
    cases: [kase('Venus, 4.8 × 10²⁰ kg: Wikipedia, Atmosphere of Venus', { w: 'venus' }, { m: 1037204, M: 477.4 })],
  }),
  base('15', '5.3', 'column', {
    title: 'What makes a sky deep?', kind: 'conceptual', level: 2, lab: 'column',
    vars: { q: choice(['hot', 'The same planet warms up, and its air stays as it is'], ['pull', 'The same air is put on a world with half the gravity'], ['light', 'The air is changed from carbon dioxide to hydrogen at the same temperature']) },
    text: (T) => `${T.q}. Does the pressure now fall off faster or more slowly with height?`,
    parts: [pick('a', 'with height the pressure falls', [
      ['warm', 'More slowly, because warm air spreads out', 'H = RT/(Mg), and T has gone up.'],
      ['weak', 'More slowly, because the air is pulled down less', 'H = RT/(Mg), and g has gone down.'],
      ['thin', 'More slowly, because lighter molecules climb higher', 'H = RT/(Mg), and M has gone down.'],
      ['fast', 'Faster', 'That needs colder air, heavier molecules or stronger gravity.'],
    ], ($) => ({ hot: 'warm', pull: 'weak', light: 'thin' })[$.q])],
    hints: ['Write down H = RT/(Mg).', 'Which letter changed, and which way?'],
    steps: ($) => [{ hot: 'H grows in step with the temperature. So a warm day lifts the top of the sky.', pull: 'Half the gravity gives twice the scale height. Titan’s air reaches far out for this reason.', light: 'Hydrogen is 22 times lighter than carbon dioxide, so H is 22 times larger.' }[$.q]],
    cases: [kase('H = RT/(Mg)', { q: 'pull' }, { a: 'weak' })],
  }),
  base('16', '5.4', 'turning', {
    title: 'Which way does it turn?', kind: 'conceptual',
    vars: { q: choice(['north', 'Air flows in toward a low in Earth’s northern half. Which way does the storm turn, seen from above?'], ['south', 'Air flows in toward a low in Earth’s southern half. Which way does the storm turn, seen from above?'], ['sink', 'Does Earth’s turning decide which way the water in your sink goes round?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the answer', [
      ['ccw', 'Against the clock', 'In the north moving air is turned to its right. Air coming in from all sides misses the middle on its right, and that sets up a turn against the clock.'],
      ['cw', 'With the clock', 'In the south moving air is turned to its left.'],
      ['no', 'No. The sink is far too small, and the water is gone too soon', 'The push is tiny beside that of the way you filled it. It needs hours and hundreds of km.'],
      ['yes', 'Yes, always', 'Try it a few times. The way the water was stirred decides.'],
    ], ($) => ({ north: 'ccw', south: 'cw', sink: 'no' })[$.q])],
    hints: ['In the north a moving thing is pushed to its right.', 'How long does the push have to act?'],
    steps: ($) => [$.q === 'sink' ? 'Over 10 s the turn of the Earth is 0.04°.' : 'Draw four arrows coming in toward the low and bend each one the same way.'],
    cases: [kase('Wikipedia, Coriolis force', { q: 'north' }, { a: 'ccw' })],
  }),
  base('17', '5.4', 'turning', {
    title: 'Does the spin matter?', level: 3,
    vars: { w: named(SPIN) },
    text: (T, $) => { const [n, day, v, lat, L] = SPIN[$.w]; return `Consider ${n}. The planet turns once in ${text0(day)} hours. The wind is ${v} m/s at a latitude of ${lat}°, in a flow ${text0(L)} km across. The sideways push on each kg is 2Ωv sin(latitude). Find it in units of 0.001 m/s². Then find the Rossby number, v/(2ΩL sin(latitude)). If it is far below 1, the spin shapes the flow.`; },
    parts: [
      num('a', ($) => side($) * 1000, '× 0.001 m/s²', { label: 'sideways push', traps: [[($) => side($) * 500, 'Remember the 2 in front.'], [($) => (side($) * 1000) / (2 * PI), 'Ω is 2π over the time of one turn.']] }),
      num('R', ($) => SPIN[$.w][2] ** 2 / (side($) * SPIN[$.w][4] * 1000), '', { label: 'Rossby number', tol: 0.03, traps: [[($) => (side($) * SPIN[$.w][4] * 1000) / SPIN[$.w][2] ** 2, 'That is the other way up.']] }),
    ],
    hints: ['Ω = 2π/P, with P in seconds.', 'Put L in metres.'],
    steps: ($) => { const [, day, v, lat, L] = SPIN[$.w]; const W = (2 * PI) / (day * 3600); const R = v / (2 * W * sin(lat * RAD) * L * 1000); return [String.raw`$\Omega = 2\pi/${n3(day * 3600)} = ${n3(W)}$ per second`, String.raw`$2\Omega v\sin${lat}° = ${n3(side($))}$ m/s²`, String.raw`$\mathrm{Ro} = ${n3(R)}$. ${R < 1 ? 'The spin rules this flow, so the wind runs round the low or the high and not into it.' : 'The spin hardly matters here. Air can flow straight from hot to cold.'}`]; },
    second: ($) => { const [, day, v, lat, L] = SPIN[$.w]; const f = ((4 * PI) / (day * 3600)) * Math.cos((90 - lat) * RAD); return { a: f * v * 1000, R: v / (f * L * 1000) }; },
    cases: [kase('a storm on Earth', { w: 'earth' }, { a: 1.407, R: 0.16 })],
  }),
  base('18', '5.4', 'turning', {
    title: 'Why deserts lie at 30°', kind: 'conceptual', level: 2,
    vars: { q: choice(['dry', 'Warm wet air rises near the equator. It comes down again near 30° north and south. Why are the deserts there?'], ['one', 'On Earth the air that rises at the equator does not go all the way to the poles. Venus, which turns once in 243 days, has one great loop from the equator to near the poles. Why the difference?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the reason', [
      ['sink', 'The air has dropped its rain, and as it sinks it warms, so it dries the land', 'Sinking air is squeezed and warmed. Clouds cannot form in it.'],
      ['spin', 'Earth’s spin turns the air aside before it gets far', 'Earth turns fast, so air that moves toward a pole is bent into a wind that runs east.'],
      ['near', 'The Sun is nearest there', 'The Sun is overhead at most 23° from the equator, and the distance hardly changes.'],
      ['thick', 'Venus has much thicker air', 'That changes the heat it carries, but it is the slow spin that lets the loop run so far.'],
    ], ($) => ($.q === 'dry' ? 'sink' : 'spin'))],
    hints: ['What happens to air when it is pressed together?', 'What bends the path of moving air?'],
    steps: ($) => [$.q === 'dry' ? 'The loop is called the Hadley cell. Its rising side makes the rain forests, and its sinking side makes the Sahara.' : 'The fast spin cuts Earth’s flow into several belts. Jupiter spins faster still, and it has many.'],
    cases: [kase('Wikipedia, Hadley cell', { q: 'dry' }, { a: 'sink' })],
  }),
];
