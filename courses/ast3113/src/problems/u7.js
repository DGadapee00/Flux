/** Unit 7 bank: the disc, the snow line, dust and drag, early heat, growth by gravity, and giants. */
import { nearBySteps, solids, warmth } from '@flux/subjects/physics/planets/making.js';
import { area, choice, inUnit, kase, n3, named, num, pick, range, root } from './kit.js';

const base = inUnit('u7');
const { PI, sqrt, log2, cbrt } = Math;
const G = 6.674e-11;
const AU = 1.496e11;
const YEAR = 3.156e7;
const EARTH = 5.972e24;
const SUN = 1.989e30;
const PLACE = { mercury: ['Mercury', 0.39], earth: ['Earth', 1], vesta: ['the asteroid Vesta', 2.36], jupiter: ['Jupiter', 5.2], saturn: ['Saturn', 9.58], neptune: ['Neptune', 30.1] };
const STAR = { dwarf: ['a small red star with 1% of the Sun’s light', 0.01], orange: ['an orange star with 30% of the Sun’s light', 0.3], young: ['the young Sun, when it shone with 4 times today’s light', 4], white: ['a white star with 25 times the Sun’s light', 25] };
const esc = (R, rho = 3000) => sqrt((8 * PI * G * rho) / 3) * R; // R in km gives km/s

export const U7 = [
  base('1', '7.1', 'disc', {
    title: 'Was there ice here?',
    vars: { p: named(PLACE), q: choice(['ball', 'a planet that grew there'], ['moon', 'a small world that grew there']) },
    text: (T, $) => `The disc round the young Sun was at about 280 K divided by the square root of the distance in AU. ${PLACE[$.p][0][0].toUpperCase()}${PLACE[$.p][0].slice(1)} is at ${PLACE[$.p][1]} AU. In the thin gas of the disc, water froze at 170 K. How warm was the disc there? What would ${T.q} be made of?`,
    parts: [
      num('T', ($) => 280 / sqrt(PLACE[$.p][1]), 'K', { label: 'disc', traps: [[($) => 280 / PLACE[$.p][1] + ($.p === 'earth' ? 60 : 0), 'Use the square root of the distance.'], [($) => 280 * sqrt(PLACE[$.p][1]) + ($.p === 'earth' ? 90 : 0), 'It gets colder farther out.']] }),
      pick('m', 'made of', [['rock', 'Rock and metal only', 'Above 170 K water stays a gas and cannot be swept up.'], ['ice', 'Rock, metal and ice', 'Below 170 K water freezes onto the grains.']], ($) => (280 / sqrt(PLACE[$.p][1]) < 170 ? 'ice' : 'rock')),
    ],
    hints: ['Take the square root of the distance first.', 'Compare with 170 K.'],
    steps: ($) => { const t = 280 / sqrt(PLACE[$.p][1]); return [String.raw`$280/\sqrt{${PLACE[$.p][1]}} = ${n3(t)}$ K`, t < 170 ? 'That is below 170 K, so there was ice.' : 'That is above 170 K, so water stayed a gas.']; },
    second: ($) => ({ T: root((t) => (280 / t) ** 2 - PLACE[$.p][1], 5, 3000) }),
    cases: [kase('Jupiter', { p: 'jupiter', q: 'moon' }, { T: 122.8, m: 'ice' })],
  }),
  base('2', '7.1', 'disc', {
    title: 'Where is the snow line?', level: 2, lab: 'disc',
    vars: { s: named(STAR) },
    text: (T, $) => `A disc goes round ${STAR[$.s][0]}. At r AU its temperature is 280 K × L^(1/4)/√r, where L is the star’s light in units of the Sun’s. Water freezes at 170 K. How warm is the disc at 1 AU? How far out is the snow line?`,
    parts: [
      num('T', ($) => 280 * STAR[$.s][1] ** 0.25, 'K', { label: 'at 1 AU', traps: [[($) => 280 * sqrt(STAR[$.s][1]), 'Temperature goes as the fourth root of the light.']] }),
      num('r', ($) => (280 / 170) ** 2 * sqrt(STAR[$.s][1]), 'AU', { label: 'snow line', traps: [[($) => (280 / 170) * sqrt(STAR[$.s][1]), 'Square the ratio of temperatures.'], [($) => (280 / 170) ** 2 * STAR[$.s][1], 'The line goes as the square root of the light.']] }),
    ],
    hints: ['L^(1/4) is the square root of the square root.', 'Set 170 equal to the temperature at r, and square both sides.'],
    steps: ($) => { const L = STAR[$.s][1]; return [String.raw`$280\times${L}^{1/4} = ${n3(280 * L ** 0.25)}$ K`, String.raw`$r = (${n3(280 * L ** 0.25)}/170)^2 = ${n3((280 / 170) ** 2 * sqrt(L))}$ AU`]; },
    second: ($) => ({ T: warmth(1, STAR[$.s][1]), r: root((r) => 170 - warmth(r, STAR[$.s][1]), 0.01, 200) }),
    sim: { scenario: 'earth', setup(s, $) { s.logL = Math.log10(STAR[$.s][1]); s.logr = 0; }, read: (c) => ({ T: c.T, r: c.line }) },
    cases: [kase('a red dwarf', { s: 'dwarf' }, { T: 88.54, r: 0.2713 })],
  }),
  base('3', '7.1', 'disc', {
    title: 'Small and rocky, large and far', kind: 'conceptual', lab: 'disc',
    vars: { q: choice(['near', 'Why are the four inner planets small and made of rock?'], ['far', 'Why did the giant planets grow beyond about 3 AU?'], ['flat', 'Why do all eight planets go round the same way in nearly the same plane?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the reason', [
      ['hot', 'It was too warm there for ice, and rock and metal are a small part of the disc', 'Only about half a percent of the disc could be solid that near the Sun.'],
      ['ice', 'Water froze there, so there was far more solid to build from', 'Large cores could form while there was still gas to pull in.'],
      ['disc', 'They formed in one turning disc', 'A cloud that falls in flattens, and everything in it turns the same way.'],
      ['sank', 'Heavy stuff sank toward the Sun and light stuff floated out', 'In orbit heavy and light go round alike. The temperature sorted them.'],
    ], ($) => ({ near: 'hot', far: 'ice', flat: 'disc' })[$.q])],
    hints: ['What could be solid at each place?', 'Water is far more common than rock in the gas a star is made from.'],
    steps: () => ['In the lab, drag the seed across the snow line and watch its mass jump.'],
    cases: [kase('Wikipedia, Frost line', { q: 'far' }, { a: 'ice' })],
  }),
  base('4', '7.1', 'ring', {
    title: 'How much is in a ring?', level: 2,
    vars: { r: range(0.5, 1.5, 0.1, 'AU'), w: range(0.05, 0.3, 0.05, 'AU') },
    valid: ($) => Math.abs($.r - 1) > 0.05,
    text: (T) => `At r AU from the young Sun each square metre of the disc held 71 kg × r^(−1.5) of rock. A ring at ${T.r} AU is ${T.w} AU wide. One AU is 1.496 × $10^{11}$ m, and the Earth has 5.972 × $10^{24}$ kg. How much rock lay on each square metre? How much was in the whole ring, in Earth masses?`,
    parts: [
      num('s', ($) => 71 * $.r ** -1.5, 'kg/m²', { label: 'on each m²', abs: 0, traps: [[($) => 71 * $.r ** 1.5, 'There is less farther out. Mind the minus sign.']] }),
      num('M', ($) => (2 * PI * $.r * $.w * AU * AU * 71 * $.r ** -1.5) / EARTH, 'Earth masses', { label: 'in the ring', traps: [[($) => (PI * $.r * $.w * AU * AU * 71 * $.r ** -1.5) / EARTH, 'The way round is 2πr.']] }),
    ],
    hints: ['r^(−1.5) is 1/(r√r).', 'A thin ring has area 2πr times its width.'],
    steps: ($) => { const s = 71 * $.r ** -1.5; const A = 2 * PI * $.r * $.w * AU * AU; return [String.raw`$71\times${$.r}^{-1.5} = ${n3(s)}$ kg/m²`, String.raw`$2\pi\times${$.r}\times${$.w}\times(1.496\times10^{11})^2 = ${n3(A)}$ m²`, String.raw`$${n3(s * A)}$ kg, or ${n3((s * A) / EARTH)} Earth masses.`]; },
    second: ($) => ({ s: solids($.r), M: (solids($.r) * (area((x) => 2 * PI * x, $.r - $.w / 2, $.r + $.w / 2, 10)) * AU * AU) / EARTH }),
    cases: [kase('a little beyond the Earth, by hand', { r: 1.2, w: 0.2 }, { s: 54.01, M: 0.3052 })],
  }),
  base('5', '7.3', 'ring', {
    title: 'When the ring is empty', level: 3, lab: 'disc',
    vars: { r: choice([0.7, '0.7 AU'], [1, '1 AU'], [1.5, '1.5 AU'], [5.2, '5.2 AU'], [8, '8 AU']), f: range(1, 4, 1, '') },
    derive: ($) => ({ s: Number(solids($.r, $.f).toPrecision(4)) }),
    text: (T, $) => `A seed planet grows at ${T.r} from the young Sun. The disc there holds ${$.s} kg of solids on each square metre. The seed sweeps up all within 3.464 Hill radii on each side, so it stops at M = (4π × 3.464 r²Σ)^(3/2)/(3M_Sun)^(1/2). The Sun has 1.989 × $10^{30}$ kg, 1 AU is 1.496 × $10^{11}$ m, and the Earth has 5.972 × $10^{24}$ kg. What mass does it reach, in Earth masses? How far did it reach on each side? The Hill radius is r(M/3M_Sun)^(1/3).`,
    parts: [
      num('M', ($) => (4 * PI * 3.464 * ($.r * AU) ** 2 * $.s) ** 1.5 / sqrt(3 * SUN) / EARTH, 'Earth masses', { label: 'mass', tol: 0.03, traps: [[($) => (4 * PI * 3.464 * $.r ** 2 * AU ** 2 * $.s) / EARTH, 'Take the power 3/2 and divide by the square root.']] }),
      num('w', ($) => 3.464 * $.r * cbrt((4 * PI * 3.464 * ($.r * AU) ** 2 * $.s) ** 1.5 / sqrt(3 * SUN) / (3 * SUN)), 'AU', { label: 'reach', tol: 0.03, traps: [[($) => $.r * cbrt((4 * PI * 3.464 * ($.r * AU) ** 2 * $.s) ** 1.5 / sqrt(3 * SUN) / (3 * SUN)), 'That is one Hill radius. It reaches 3.464 of them.']] }),
    ],
    hints: ['Work out 4π × 3.464 r²Σ first. It is a mass.', 'Put the mass in kg into the Hill radius.'],
    steps: ($) => { const q = 4 * PI * 3.464 * ($.r * AU) ** 2 * $.s; const M = q ** 1.5 / sqrt(3 * SUN); return [String.raw`$4\pi\times3.464\times(${n3($.r * AU)})^2\times${$.s} = ${n3(q)}$ kg`, String.raw`$\frac{(${n3(q)})^{3/2}}{\sqrt{3\times1.989\times10^{30}}} = ${n3(M)}$ kg, or ${n3(M / EARTH)} Earths.`, String.raw`Reach: $3.464\times${$.r}\times\sqrt[3]{${n3(M / (3 * SUN))}} = ${n3(3.464 * $.r * cbrt(M / (3 * SUN)))}$ AU`]; },
    second: ($) => { let m = 1e22; for (let i = 0; i < 300; i++) m = 4 * PI * $.r * AU * $.s * 3.464 * $.r * AU * cbrt(m / (3 * SUN)); return { M: m / EARTH, w: m / (4 * PI * $.r * AU * $.s) / AU }; },
    sim: { scenario: 'earth', setup(s, $) { s.logr = Math.log10($.r); s.logm = Math.log10($.f); }, read: (c) => ({ M: c.mass, w: c.reach }) },
    cases: [kase('at 1 AU', { r: 1, f: 1 }, { M: 0.03937, w: 0.01177 })],
  }),
  base('6', '7.3', 'ring', {
    title: 'From seeds to the Earth', kind: 'conceptual', level: 2,
    vars: { q: choice(['how', 'Seeds near 1 AU ran out of food at a few hundredths of an Earth mass. How did the Earth get its full size?'], ['moon', 'The Moon has little iron, and its rock is much like Earth’s mantle. Which story of its birth fits best?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the answer', [
      ['crash', 'Seeds pulled each other onto crossing orbits and struck, over some hundred million years', 'The rings were empty, but the seeds could still meet.'],
      ['splash', 'A body the size of Mars struck the young Earth, and the Moon formed from what flew off', 'The iron of both had sunk already, so mostly mantle rock was thrown out.'],
      ['dust', 'Dust went on falling in until it was done', 'Most of the dust had been used up by then. The rest was blown away with the gas.'],
      ['catch', 'It formed elsewhere and was caught as it flew by', 'Then it would be expected to have its own share of iron and its own kind of rock.'],
    ], ($) => ($.q === 'how' ? 'crash' : 'splash'))],
    hints: ['What was left when the small stuff was gone?', 'Where had the iron gone in each body before they met?'],
    steps: ($) => [$.q === 'how' ? 'It took about twenty or more such meetings to make one Earth. The last stage took the longest.' : 'This is the giant impact. It is the leading idea, though details are still argued over.'],
    cases: [kase('Wikipedia, Nebular hypothesis', { q: 'how' }, { a: 'crash' })],
  }),
  base('7', '7.2', 'drag', {
    title: 'A boulder in a headwind', level: 2,
    vars: { r: range(1, 5, 1, 'AU'), v: range(40, 60, 5, 'm/s') },
    text: (T) => `Gas in the disc is held up a little by its own pressure, so it goes round ${T.v} m/s slower than a free body. A lump about a metre wide feels that as a headwind, loses its orbit, and drifts inward at up to this same speed. It starts at ${T.r} AU, and 1 AU is 1.496 × $10^{11}$ m. How long until it falls into the Sun, in years? One year is 3.156 × $10^{7}$ s. How many times does it go round at its starting distance in that time?`,
    parts: [
      num('t', ($) => ($.r * AU) / $.v / YEAR, 'years', { label: 'time', traps: [[($) => ($.r * AU) / $.v / 86400, 'That is in days.']] }),
      num('n', ($) => ($.r * AU) / $.v / YEAR / $.r ** 1.5, 'turns', { label: 'turns', traps: [[($) => (($.r * AU) / $.v / YEAR) * $.r ** 1.5 * ($.r === 1 ? 2 : 1), 'A year out there is r^1.5 Earth years. Divide by it.']] }),
    ],
    hints: ['Distance over speed.', 'One turn takes r^1.5 years.'],
    steps: ($) => { const t = ($.r * AU) / $.v / YEAR; return [String.raw`$\frac{${n3($.r * AU)}}{${$.v}} = ${n3(t * YEAR)}$ s, or ${n3(t)} years.`, String.raw`One turn takes $${$.r}^{1.5} = ${n3($.r ** 1.5)}$ years, so ${n3(t / $.r ** 1.5)} turns.`, 'A planet takes a million years or more to grow. So lumps of this size must get large fast, or be lost.']; },
    second: ($) => { const t = area(() => 1 / $.v, 0, $.r * AU, 10) / YEAR; return { t, n: t / sqrt($.r ** 3) }; },
    cases: [kase('1 AU', { r: 1, v: 55 }, { t: 86.19, n: 86.19 })],
  }),
  base('8', '7.2', 'drag', {
    title: 'The size that is lost', kind: 'conceptual',
    vars: { q: choice(['metre', 'Why is a lump about a metre wide in the most danger of falling into the Sun?'], ['dust', 'Why is fine dust not lost the same way?'], ['big', 'Why is a rock 10 km wide safe from the headwind?']) },
    text: (T) => `The gas of the disc goes round a little slower than a free body would. ${T.q}`,
    parts: [pick('a', 'the reason', [
      ['both', 'It is too heavy to be carried along and too light to ignore the wind', 'So it goes at its own pace, and the gas steadily robs it of speed.'],
      ['rides', 'It is carried along with the gas, so it feels hardly any wind', 'Dust goes where the gas goes.'],
      ['heavy', 'It has far too much mass for its front', 'Mass grows as the cube of the size, and the push of the wind as the square.'],
      ['sun', 'The Sun pulls harder on it than on things of other sizes', 'Gravity moves all sizes alike. The wind does not.'],
    ], ($) => ({ metre: 'both', dust: 'rides', big: 'heavy' })[$.q])],
    hints: ['Think of a feather, a ball and a truck in a wind.', 'Compare mass with front area.'],
    steps: () => ['How nature gets past the metre is still being worked out. One idea is that swarms of pebbles gather so densely that their own gravity pulls them into bodies many km wide.'],
    cases: [kase('the middle size', { q: 'metre' }, { a: 'both' })],
  }),
  base('9', '7.2', 'melt', {
    title: 'Does a small world melt?', level: 2,
    vars: { t: range(0.5, 3, 0.5, 'million years'), R: choice([100, 'a body 100 km in radius'], [250, 'a body 250 km in radius, like Vesta,']) },
    text: (T) => `The young Solar System held aluminium-26, and its heat halves every 0.717 million years. Rock that formed at the start would get 6.0 × $10^{6}$ J/kg from it in all. Now take ${T.R} that formed ${T.t} million years later. Such a body keeps nearly all of this heat while the atoms decay. How much heat does each kg get? It takes about 1.6 × $10^{6}$ J/kg to warm rock from cold and melt it. Does it melt?`,
    parts: [
      num('q', ($) => 6 * 2 ** (-$.t / 0.717), '× 10⁶ J/kg', { label: 'heat', tol: 0.03, traps: [[($) => 6 * Math.exp(-$.t / 0.717), 'Use halves: 2 to the power −t/0.717.'], [($) => 6 / (1 + $.t / 0.717), 'It halves over and over. It does not fall in a straight line.']] }),
      pick('m', 'the rock', [['yes', 'Melts', 'It gets more than 1.6 × 10⁶ J/kg.'], ['no', 'Stays solid', 'It gets less than it needs.']], ($) => (6 * 2 ** (-$.t / 0.717) > 1.6 ? 'yes' : 'no')),
    ],
    valid: ($) => Math.abs(6 * 2 ** (-$.t / 0.717) - 1.6) > 0.15,
    hints: ['How many half-lives went by?', 'Compare with 1.6 × 10⁶ J/kg.'],
    steps: ($) => [String.raw`$${$.t}/0.717 = ${n3($.t / 0.717)}$ half-lives`, String.raw`$6.0\times2^{-${n3($.t / 0.717)}} = ${n3(6 * 2 ** (-$.t / 0.717))}$, in units of $10^6$ J/kg.`, 'So birth dates matter. Early small worlds melted, and their iron sank. Late ones of the same size stayed a mix.'],
    second: ($) => { const k = Math.LN2 / 0.717; return { q: area((x) => 6 * k * Math.exp(-k * x), $.t, $.t + 30, 40000) }; },
    cases: [kase('two million years late', { t: 2, R: 250 }, { q: 0.8679, m: 'no' })],
  }),
  base('10', '7.2', 'melt', {
    title: 'How late is too late?',
    vars: { q: range(4, 8, 0.5, '× 10⁶ J/kg') },
    text: (T) => `Suppose rock that formed at the start gets ${T.q} × 10⁶ J/kg from aluminium-26, and that it takes 1.6 × 10⁶ J/kg to melt it. The heat halves every 0.717 million years. By how many times can the heat fall before the rock no longer melts? How long after the start is that?`,
    parts: [
      num('k', ($) => $.q / 1.6, 'times', { label: 'may fall', traps: [[($) => 1.6 / $.q, 'That is the part left.']] }),
      num('t', ($) => 0.717 * log2($.q / 1.6), 'million years', { label: 'time', traps: [[($) => 0.717 * ($.q / 1.6), 'Count the halvings: take the logarithm with base 2.'], [($) => 0.717 * Math.log($.q / 1.6), 'That is the natural logarithm. Divide it by ln 2.']] }),
    ],
    hints: ['Divide the two heats.', 'How many halvings make that factor? It is log₂.'],
    steps: ($) => [String.raw`$${$.q}/1.6 = ${n3($.q / 1.6)}$`, String.raw`$\log_2 ${n3($.q / 1.6)} = ${n3(log2($.q / 1.6))}$ halvings, so $${n3(0.717 * log2($.q / 1.6))}$ million years.`],
    second: ($) => ({ k: $.q / 1.6, t: root((t) => 1.6 - $.q * 2 ** (-t / 0.717), 0, 20) }),
    cases: [kase('6.0 to begin with', { q: 6 }, { k: 3.75, t: 1.367 })],
  }),
  base('11', '7.2', 'melt', {
    title: 'Iron from a small world', kind: 'conceptual', level: 2,
    vars: { q: choice(['iron', 'Some meteorites are solid iron and nickel. They are pieces of the cores of worlds only some tens or hundreds of km wide. What melted such small worlds?'], ['now', 'Aluminium-26 once melted small worlds. Why does it melt none today?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the answer', [
      ['al', 'Aluminium-26, which gives off its heat within a few million years', 'The heat came faster than a small body could lose it.'],
      ['gone', 'Its half-life is under a million years, so what was there at the start is gone', 'After 4.5 billion years, over six thousand half-lives have passed.'],
      ['ur', 'Uranium, which still warms the Earth', 'Uranium is slow. A small world loses that heat as fast as it is made.'],
      ['sun', 'Sunlight', 'Sunlight sets the temperature of the ground. It cannot melt the middle.'],
    ], ($) => ($.q === 'iron' ? 'al' : 'gone'))],
    hints: ['A small body cools fast. So the heat must come fast too.', 'Compare the half-life with the age of the Solar System.'],
    steps: ($) => [$.q === 'iron' ? 'This was worked out before anyone found proof of it. Later the magnesium-26 that it turns into was found in meteorites.' : '4567/0.717 is about 6400 half-lives. A little is still made by cosmic rays and by stars.'],
    cases: [kase('Wikipedia, Aluminium-26', { q: 'iron' }, { a: 'al' })],
  }),
  base('12', '7.3', 'gather', {
    title: 'A wider target',
    vars: { R: range(100, 1000, 100, 'km'), v: choice([0.1, '100 m/s'], [0.2, '200 m/s'], [0.5, '500 m/s']) },
    text: (T) => `A young planet of rock has a radius of ${T.R} km and a density of 3000 kg/m³, and G is 6.674 × $10^{-11}$ N·m²/kg². Other rocks come by at ${T.v}. The escape speed is R√(8πGρ/3). Find it. Rocks aimed within R√(1 + v_esc²/v²) of its center will hit. How many radii is that?`,
    parts: [
      num('e', ($) => esc($.R) * 1000, 'm/s', { label: 'escape speed', traps: [[($) => (esc($.R) * 1000) / sqrt(2), 'That is the speed of a low orbit. Escape needs 8π/3 under the root.'], [($) => esc($.R) * 2000, 'Use the radius, not the width.']] }),
      num('b', ($) => sqrt(1 + (esc($.R) / $.v) ** 2), 'radii', { label: 'hits within', traps: [[($) => 1 + (esc($.R) / $.v) ** 2, 'Take the square root. Without it this is the ratio of areas.']] }),
    ],
    hints: ['Put R in metres for the escape speed.', 'Divide the two speeds, square, add 1, and take the root.'],
    steps: ($) => { const e = esc($.R) * 1000; const q = e / ($.v * 1000); return [String.raw`$${n3($.R * 1000)}\sqrt{8\pi\times6.674\times10^{-11}\times3000/3} = ${n3(e)}$ m/s`, String.raw`$${n3(e)}/${$.v * 1000} = ${n3(q)}$`, String.raw`$\sqrt{1+${n3(q * q)}} = ${n3(sqrt(1 + q * q))}$ radii`]; },
    second: ($) => { const M = (4 / 3) * PI * 3000 * ($.R * 1000) ** 3; const e = sqrt((2 * G * M) / ($.R * 1000)); const w = ($.v * 1000) / e; return { e, b: root((b) => nearBySteps(b, w) - 1, 1, 60) }; },
    cases: [kase('500 km at 200 m/s', { R: 500, v: 0.2 }, { e: 647.6, b: 3.389 })],
  }),
  base('13', '7.3', 'gather', {
    title: 'How slow must it be?', level: 3, lab: 'gather',
    vars: { R: range(200, 2000, 200, 'km'), b: range(2, 6, 1, 'radii') },
    text: (T) => `A rock drifts toward a young planet of radius ${T.R} km and density 3000 kg/m³. It is aimed ${T.b} radii to the side of the center. G is 6.674 × $10^{-11}$ N·m²/kg². At its closest the rock moves sideways, so its turning is kept: b × v = R × v_hit, if it skims the ground. Its energy is kept too: v_hit² = v² + v_esc². What is the fastest it can come and still touch the ground? How fast does it strike then?`,
    parts: [
      num('v', ($) => (esc($.R) * 1000) / sqrt($.b ** 2 - 1), 'm/s', { label: 'fastest', traps: [[($) => (esc($.R) * 1000) / $.b, 'Keep the 1: b² = 1 + v_esc²/v².'], [($) => (esc($.R) * 1000) / ($.b ** 2 - 1), 'Take the square root.']] }),
      num('h', ($) => (esc($.R) * 1000 * $.b) / sqrt($.b ** 2 - 1), 'm/s', { label: 'strikes at', traps: [[($) => esc($.R) * 1000 * sqrt(2), 'Add the squares with the speed you found.']] }),
    ],
    hints: ['Find v_esc = R√(8πGρ/3). Then put v_hit = bv (with b in radii) into the energy.', 'b²v² = v² + v_esc², so v = v_esc/√(b² − 1).'],
    steps: ($) => { const e = esc($.R) * 1000; return [String.raw`$v_{\text{esc}} = ${n3(e)}$ m/s`, String.raw`$v = ${n3(e)}/\sqrt{${$.b ** 2}-1} = ${n3(e / sqrt($.b ** 2 - 1))}$ m/s`, String.raw`$v_{\text{hit}} = ${$.b}\times${n3(e / sqrt($.b ** 2 - 1))} = ${n3(($.b * e) / sqrt($.b ** 2 - 1))}$ m/s`]; },
    second: ($) => { const w = root((x) => nearBySteps($.b, x) - 1, 0.05, 3); const e = esc($.R) * 1000; return { v: w * e, h: e * sqrt(1 + w * w) }; },
    sim: { scenario: 'slow', setup(s, $) { s.logR = Math.log10($.R); s.logv = Math.log10(esc($.R) / sqrt($.b ** 2 - 1)); s.aim = $.b; }, read: (c) => ({ v: c.v * 1000, h: c.strike * 1000 }) },
    cases: [kase('1000 km, three radii', { R: 1000, b: 3 }, { v: 457.9, h: 1374 })],
  }),
  base('14', '7.3', 'gather', {
    title: 'The rich get richer', kind: 'conceptual', level: 2, lab: 'gather',
    vars: { q: choice(['run', 'In a crowd of small bodies with slow orbits, one is a little larger than the rest. What happens?'], ['stop', 'The large body now stirs the small ones to high speed. What does that do to its growth?']) },
    text: (T) => T.q,
    parts: [pick('a', 'what happens', [
      ['away', 'It grows faster than the rest and leaves them behind', 'When gravity does the gathering, the catching area goes as R⁴. That is more than its share.'],
      ['slow', 'It slows down, since fast rocks are harder to pull in', 'The catching area shrinks back toward the body’s own disc.'],
      ['even', 'The others catch up with it', 'That would happen if small bodies grew faster for their size. They do not.'],
      ['same', 'Nothing changes', 'Speed and size both set how much it catches.'],
    ], ($) => ($.q === 'run' ? 'away' : 'slow'))],
    hints: ['Look at b² = R²(1 + v_esc²/v²), and recall that v_esc goes as R.', 'What does a larger v do?'],
    steps: ($) => [$.q === 'run' ? 'This is called runaway growth. It makes bodies the size of the Moon or Mars in some hundred thousand years.' : 'So a few large bodies end up evenly spaced, each in its own ring, and grow slowly side by side.'],
    cases: [kase('Wikipedia, Nebular hypothesis', { q: 'run' }, { a: 'away' })],
  }),
  base('15', '7.3', 'gather', {
    title: 'How fast does it grow?', level: 3,
    vars: { F: range(5, 40, 5, 'times'), s: choice([71, '71 kg/m², as in our disc at 1 AU'], [140, '140 kg/m², twice ours at 1 AU']) },
    text: (T) => `A young planet at 1 AU sweeps through a disc that holds ${T.s}. Its gravity makes its catching area ${T.F} times its own disc. Its radius grows at about ΣnF/(4ρ), where n = 1.99 × $10^{-7}$ per second is its turning round the Sun and ρ = 3000 kg/m³. By how many cm does its radius grow each year? How long to add 500 km at that rate, in millions of years? One year is 3.156 × $10^{7}$ s.`,
    parts: [
      num('g', ($) => (($.s * 1.99e-7 * $.F) / 12000) * YEAR * 100, 'cm', { label: 'each year', traps: [[($) => (($.s * 1.99e-7 * $.F) / 3000) * YEAR * 100, 'Keep the 4. The rock is spread over the whole ball.']] }),
      num('t', ($) => 5e5 / ((($.s * 1.99e-7 * $.F) / 12000) * YEAR) / 1e6, 'million years', { label: 'for 500 km', traps: [[($) => 5e5 / ((($.s * 1.99e-7 * $.F) / 12000) * YEAR) / 1e3, 'That is in thousands of years.']] }),
    ],
    hints: ['Find the growth in m/s first.', '500 km over the growth each year.'],
    steps: ($) => { const g = ($.s * 1.99e-7 * $.F) / 12000; return [String.raw`$\frac{${$.s}\times1.99\times10^{-7}\times${$.F}}{12000} = ${n3(g)}$ m/s`, String.raw`In a year: ${n3(g * YEAR * 100)} cm`, String.raw`$5\times10^5/${n3(g * YEAR)} = ${n3(5e5 / (g * YEAR))}$ years`]; },
    second: ($) => { const R = 3e5; const rate = PI * R * R * $.F * $.s * 1.99e-7; const g = rate / (4 * PI * R * R * 3000); return { g: g * YEAR * 100, t: area(() => 1 / (g * YEAR), 0, 5e5, 4) / 1e6 }; },
    cases: [kase('ten times its disc', { F: 10, s: 71 }, { g: 37.16, t: 1.346 })],
  }),
  base('16', '7.4', 'giant', {
    title: 'A giant in the wrong place', level: 2,
    vars: { a: choice([0.045, '0.045 AU'], [0.05, '0.05 AU'], [0.1, '0.1 AU']) },
    text: (T) => `A planet as heavy as Jupiter goes round a star like the Sun at ${T.a}. The disc there was at about 280 K divided by the square root of the distance in AU. How warm was it? How long is the planet’s year, in days? A year at 1 AU has 365.25 days. Could it have formed there as Jupiter did, from a core with ice?`,
    parts: [
      num('T', ($) => 280 / sqrt($.a), 'K', { label: 'disc', traps: [[($) => 280 / $.a, 'Use the square root.']] }),
      num('P', ($) => 365.25 * $.a ** 1.5, 'days', { label: 'year', traps: [[($) => 365.25 * $.a, 'Kepler: the year goes as a to the power 1.5.']] }),
      pick('m', 'its birthplace', [['far', 'Farther out. It moved in later', 'The disc pulls on a planet and can carry it inward.'], ['here', 'Where it is now', 'At over 800 K there is no ice, and little solid to make a large core.']], 'far'),
    ],
    hints: ['Take the square root of the distance first.', 'P = a^1.5 years.'],
    steps: ($) => [String.raw`$280/\sqrt{${$.a}} = ${n3(280 / sqrt($.a))}$ K`, String.raw`$365.25\times${$.a}^{1.5} = ${n3(365.25 * $.a ** 1.5)}$ days`, 'Such planets are called hot Jupiters. They were the first surprise when planets of other stars were found.'],
    second: ($) => ({ T: warmth($.a), P: (2 * PI * sqrt(($.a * AU) ** 3 / (G * SUN))) / 86400 }),
    cases: [kase('a hot Jupiter', { a: 0.05 }, { T: 1252, P: 4.084, m: 'far' })],
  }),
  base('17', '7.4', 'giant', {
    title: 'A race with the gas', kind: 'conceptual',
    vars: { q: choice(['nep', 'Uranus and Neptune have cores as heavy as Jupiter’s may have been. Why did they gather so little gas?'], ['core', 'A core grows to about ten Earth masses while the gas is still there. What happens next?'], ['earth', 'Why does the Earth not have a thick coat of hydrogen?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the answer', [
      ['late', 'They grew slowly so far out, and the gas was nearly gone when they were ready', 'Out there things go round slowly and lie far apart, so growth takes longer.'],
      ['flood', 'Gas flows onto it, and the more it gets the faster it comes', 'Its gravity holds more and more gas until the gas runs out.'],
      ['light', 'It was too light to hold much while there was gas, and too warm to keep hydrogen since', 'Most of the Earth came together after the gas had gone.'],
      ['push', 'The Sun’s light pushed the gas out of its reach at once', 'Starlight does clear the disc in the end, but only after some millions of years.'],
    ], ($) => ({ nep: 'late', core: 'flood', earth: 'light' })[$.q])],
    hints: ['The gas lasts some millions of years. Who was ready in time?', 'What does a heavier planet pull in?'],
    steps: () => ['Jupiter and Saturn are mostly hydrogen and helium. Uranus and Neptune have a few Earth masses of it, and Earth has none to speak of.'],
    cases: [kase('Wikipedia, Nebular hypothesis', { q: 'core' }, { a: 'flood' })],
  }),
  base('18', '7.3', 'gather', {
    title: 'The blow that made the Moon', level: 3,
    vars: { m: range(0.1, 0.16, 0.02, 'Earth masses') },
    text: (T) => `A body of ${T.m} Earth masses falls onto a young Earth of 0.9 Earth masses. When they touch, their centers are 9500 km apart. They fell together from rest far away, so v² = 2G(M + m)/d. G is 6.674 × $10^{-11}$ N·m²/kg² and the Earth has 5.972 × $10^{24}$ kg. How fast do they meet? The fall sets free GMm/d. Nearly all of it turns to heat and is shared by the whole mass M + m. Each kg needs 1000 J to warm by 1 K. How much warmer do they get on average?`,
    parts: [
      num('v', ($) => sqrt((2 * G * (0.9 + $.m) * EARTH) / 9.5e6) / 1000, 'km/s', { label: 'speed', traps: [[($) => sqrt((G * (0.9 + $.m) * EARTH) / 9.5e6) / 1000, 'Keep the 2.']] }),
      num('T', ($) => (G * 0.9 * $.m * EARTH) / 9.5e6 / (0.9 + $.m) / 1000, 'K', { label: 'warmer by', traps: [[($) => (G * 0.9 * EARTH) / 9.5e6 / 1000, 'That warms the smaller body alone. Share the energy over both masses.']] }),
    ],
    hints: ['Put the masses in kg and 9500 km in metres.', 'Divide GMm/d by M + m, then by 1000.'],
    steps: ($) => { const v2 = (2 * G * (0.9 + $.m) * EARTH) / 9.5e6; const e = (G * 0.9 * $.m * EARTH) / 9.5e6 / (0.9 + $.m); return [String.raw`$v = \sqrt{\frac{2\times6.674\times10^{-11}\times${n3((0.9 + $.m) * EARTH)}}{9.5\times10^6}} = ${n3(sqrt(v2))}$ m/s`, String.raw`For each kg: $\frac{GMm}{d(M+m)} = ${n3(e)}$ J`, `That is ${n3(e / 1000)} K, enough to melt rock all through. The young Earth had a sea of molten rock.`]; },
    second: ($) => { const M = (0.9 + $.m) * EARTH; const w = area((u) => G * M, 0, 1 / 9.5e6, 4); return { v: sqrt(2 * w) / 1000, T: (0.5 * ((0.9 * $.m) / (0.9 + $.m)) * EARTH * 2 * w) / M / 1000 }; },
    cases: [kase('a body of 0.1 Earth', { m: 0.1 }, { v: 9.16, T: 3776 })],
  }),
];
