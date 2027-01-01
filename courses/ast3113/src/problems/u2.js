/** Unit 2 bank: tides, the Roche limit, moons kept and lost, and resonance. */
import { DAY } from '@flux/subjects/physics/planets/orbits.js';
import { JUPITER, hillRadius, meetings, tide } from '@flux/subjects/physics/planets/tides.js';
import { choice, inUnit, kase, n3, named, num, pick, range, root } from './kit.js';

const base = inUnit('u2');
const { cbrt, sqrt, PI, log10, abs } = Math;
const G = 6.674e-11;
const SUN = 1.989e30;
const text0 = (x) => x.toLocaleString('en-US');

/** Name, mass kg, day in hours, its moon, that moon's distance in km. */
const SPIN = { mars: ['Mars', 6.417e23, 24.62, 'Phobos', 9376, '6.417 × $10^{23}$'], earth: ['Earth', 5.972e24, 23.93, 'the Moon', 384400, '5.972 × $10^{24}$'], jupiter: ['Jupiter', 1.898e27, 9.925, 'Io', 421800, '1.898 × $10^{27}$'] };
const sync = ($) => cbrt((G * SPIN[$.p][1] * (SPIN[$.p][2] * 3600) ** 2) / (4 * PI * PI)) / 1000;
const month = (M, km) => (2 * PI * sqrt((km * 1000) ** 3 / (G * M))) / 3600;
/** Planet, radius km, density, visitor, density. */
const BREAK = { mars: ['Mars', 3389.5, 3.934, 'its moon Phobos', 1.853], saturn: ['Saturn', 60268, 0.687, 'a ball of solid ice', 0.917], jupiter: ['Jupiter', 71492, 1.326, 'a loose, icy comet', 0.5] };
const roche = ($) => { const [, R, p, , m] = BREAK[$.p]; return 2.44 * R * cbrt(p / m); };
/** Moon, planet, planet mass kg, distance km, moon radius km, density kg/m³. */
const STONE = { phobos: ['Phobos', 'Mars', 6.417e23, 9376, 11.08, 1853, '6.417 × $10^{23}$'], deimos: ['Deimos', 'Mars', 6.417e23, 23463, 6.2, 1465, '6.417 × $10^{23}$'], pan: ['Pan, in a gap of Saturn’s rings', 'Saturn', 5.683e26, 133580, 14, 420, '5.683 × $10^{26}$'] };
const own = ($) => (4 / 3) * PI * G * STONE[$.m][5] * STONE[$.m][4] * 1000 * 1000;
const pull = ($) => { const [, , M, d, r] = STONE[$.m]; return ((2 * G * M * r * 1000) / (d * 1000) ** 3) * 1000; };
/** Ring, planet, radius km, density, edge km. */
const RING = { saturn: ['Saturn’s A Ring', 60268, 0.687, 136780], uranus: ['Uranus’s Epsilon Ring', 25559, 1.27, 51149], neptune: ['Neptune’s Adams Ring', 24764, 1.638, 62930] };
/** Planet, distance million km, mass, moon, moon's distance million km. */
const HILL = { earth: ['Earth', 149.6, 5.972e24, 'the Moon', 0.3844, '5.972 × $10^{24}$'], mars: ['Mars', 227.9, 6.417e23, 'Deimos', 0.02346, '6.417 × $10^{23}$'], jupiter: ['Jupiter', 778.5, 1.898e27, 'Callisto', 1.883, '1.898 × $10^{27}$'], neptune: ['Neptune', 4498, 1.024e26, 'Nereid', 5.514, '1.024 × $10^{26}$'] };
const hill = ($) => hillRadius(HILL[$.p][1], HILL[$.p][2], SUN);
const SUB = { moon: ['the Moon', 'Earth', 384400, 81.3], titan: ['Titan', 'Saturn', 1221900, 4225], ganymede: ['Ganymede', 'Jupiter', 1070400, 12807] };
const sub = ($) => SUB[$.m][2] * cbrt(1 / (3 * SUB[$.m][3]));
const RES = { three: ['three times for each turn of Jupiter', 3, 1], five: ['five times while Jupiter goes round twice', 5, 2], two: ['twice for each turn of Jupiter', 2, 1], hilda: ['three times while Jupiter goes round twice', 3, 2] };
/** Moon, distance km, period days, p, q, the edge. */
const COMB = { mimas: ['Mimas', 185540, 0.9424, 2, 1, 'twice for each turn', 'the inner edge of the Cassini Division'], janus: ['Janus', 151460, 0.6945, 7, 6, 'seven times for each six turns', 'the outer edge of the A Ring'] };

export const U2 = [
  base('1', '2.1', 'tide', {
    title: 'The bulge on the wrong side', kind: 'conceptual',
    vars: { side: choice(['near', 'faces the Moon'], ['far', 'faces away from the Moon'], ['edge', 'has the Moon on its horizon']) },
    text: (T) => `You stand on a beach on the side of Earth that ${T.side}. The Moon is the only thing that raises tides. Is your tide high or low?`,
    parts: [pick('a', 'the tide', [
      ['near', 'High, because this water is pulled harder than Earth’s middle', 'True on the side that faces the Moon.'],
      ['far', 'High, because this water is pulled less than Earth’s middle', 'True on the far side. Earth’s middle is pulled away from under that water.'],
      ['low', 'Low, because the water has flowed to the two bulges', 'True half way between the bulges.'],
    ], ($) => ($.side === 'edge' ? 'low' : $.side))],
    hints: ['A tide comes from a difference in pull, not from the pull itself.', 'Compare the pull on the water with the pull on the middle of Earth.'],
    steps: ($) => [$.side === 'near' ? 'The near water is closer, so the Moon pulls it harder than it pulls Earth’s middle. It bulges toward the Moon.' : $.side === 'far' ? 'The far water is pulled less than Earth’s middle. Earth falls toward the Moon a little faster, and the water is left bulging behind.' : 'The pull here is as strong as on the middle, but aimed slightly inward. The water drains away toward both bulges.', 'So there are two high tides on opposite sides. Earth turns under both of them each day.'],
    cases: [kase('OpenStax 4.6: two bulges', { side: 'far' }, { a: 'far' })],
  }),
  base('2', '2.1', 'tide', {
    title: 'Two sources of tide', level: 2,
    vars: { who: choice(['sun', 'the Sun'], ['moon', 'the Moon']) },
    text: (T, $) => `The Sun has a mass of 1.989 × $10^{30}$ kg and is 1.496 × $10^{11}$ m away. The Moon has a mass of 7.346 × $10^{22}$ kg and is 3.844 × $10^{8}$ m away. Divide ${$.who === 'sun' ? 'the Sun’s tide on Earth by the Moon’s' : 'the Moon’s tide on Earth by the Sun’s'}.`,
    parts: [num('k', ($) => { const s = (SUN / 1.496e11 ** 3) / (7.346e22 / 3.844e8 ** 3); return $.who === 'sun' ? s : 1 / s; }, '', { label: 'ratio of tides', traps: [[($) => { const s = (SUN / 1.496e11 ** 2) / (7.346e22 / 3.844e8 ** 2); return $.who === 'sun' ? s : 1 / s; }, 'That compares the pulls. A tide is a difference of pulls, so it goes as one over the distance cubed.'], [($) => { const s = (SUN / 1.496e11 ** 3) / (7.346e22 / 3.844e8 ** 3); return $.who === 'sun' ? 1 / s : s; }, 'That is the other way up.']] })],
    hints: ['The tide goes as M/d³. Earth’s size is the same for both, so it cancels.', 'The Sun has 27 million times the mass, and 389 times the distance.'],
    steps: () => [String.raw`Masses: $1.989\times10^{30}/7.346\times10^{22} = 2.708\times10^{7}$`, String.raw`Distances: $1.496\times10^{11}/3.844\times10^{8} = 389.2$, and cubed, $5.895\times10^{7}$.`, String.raw`The Sun’s tide over the Moon’s is $2.708/5.895 = 0.459$. Its pull is 179 times the Moon’s, and its tide is less than half.`],
    second: ($) => { const d = (M, r) => M / (r - 6.371e6) ** 2 - M / (r + 6.371e6) ** 2; const s = d(SUN, 1.496e11) / d(7.346e22, 3.844e8); return { k: ($.who === 'sun' ? s : 1 / s) }; },
    cases: [kase('less than half: OpenStax 4.6', { who: 'sun' }, { k: 0.459 })],
  }),
  base('3', '2.1', 'tide', {
    title: 'When the Moon was young',
    vars: { k: range(3, 15, 1, 'times'), on: choice(['earth', 'the Moon raised on Earth'], ['moon', 'Earth raised on the Moon']) },
    text: (T) => `Soon after it formed, the Moon was ${T.k} times closer to Earth than it is now. How many times stronger were the tides that ${T.on}?`,
    parts: [num('f', ($) => $.k ** 3, '', { label: 'times stronger', traps: [[($) => $.k ** 2, 'That is how much stronger the pull was. The tide grows with the cube.'], [($) => $.k, 'The tide goes as one over the distance cubed.']] })],
    hints: ['Tide goes as 1/d³.', 'It makes no difference which of the two is being stretched.'],
    steps: ($) => [String.raw`$${$.k}^3 = ${$.k ** 3}$`, 'Tides like that bent and heated the young rock of both worlds.'],
    second: ($) => { const t = (d) => 1 / (d - 1e-4) ** 2 - 1 / (d + 1e-4) ** 2; return { f: t(1 / $.k) / t(1) }; },
    cases: [kase('10 times closer', { k: 10, on: 'earth' }, { f: 1000 })],
  }),
  base('4', '2.1', 'tide', {
    title: 'The week of small tides', kind: 'conceptual',
    vars: { ph: choice(['full', 'full'], ['new', 'new'], ['half', 'half lit, at first quarter']) },
    text: (T) => `The Moon is ${T.ph}. Are the ocean tides larger or smaller than usual?`,
    parts: [pick('a', 'the tides', [
      ['big', 'Larger', 'At new and full moon the Sun, Earth and Moon are in line. The Sun’s two bulges fall on the Moon’s two bulges.'],
      ['small', 'Smaller', 'At the quarters the Sun’s high water falls on the Moon’s low water, so they partly cancel.'],
      ['same', 'Usual', 'The Sun’s tide is nearly half the Moon’s, so it always matters one way or the other.'],
    ], ($) => ($.ph === 'half' ? 'small' : 'big'))],
    hints: ['Sketch the Sun, Earth and Moon.', 'Each of them raises two bulges, on opposite sides of Earth.'],
    steps: ($) => [$.ph === 'half' ? 'The Sun and the Moon pull at right angles. High water of one meets low water of the other. These are neap tides.' : 'All three stand in one line. It does not matter which side the Moon is on, because each bulge has a twin. These are spring tides.'],
    cases: [kase('OpenStax 4.6: spring tides at new and full moon', { ph: 'new' }, { a: 'big' })],
  }),
  base('5', '2.1', 'locking', {
    title: 'In or out?', kind: 'conceptual', level: 2,
    vars: { m: choice(['moon', 'Earth turns once a day, and the Moon takes 27 days to go round'], ['phobos', 'Mars turns once in 24.6 hours, and Phobos goes round in 7.7 hours']) },
    text: (T) => `${T.m}. Friction drags the tidal bulge round with the planet’s spin. What does the bulge do to the moon?`,
    parts: [pick('a', 'the moon', [
      ['out', 'It pulls the moon forward, so the moon moves outward', 'The planet turns faster than the moon goes round, so the bulge runs ahead and pulls the moon on. The planet’s spin pays.'],
      ['in', 'It pulls the moon back, so the moon moves inward', 'The moon goes round faster than the planet turns, so the bulge lags behind and holds the moon back.'],
      ['none', 'Nothing, because the bulge points straight at the moon', 'Friction stops it from pointing straight at the moon, unless the spin and the orbit keep the same time.'],
    ], ($) => ($.m === 'moon' ? 'out' : 'in'))],
    hints: ['Which is faster, the planet’s spin or the moon’s orbit?', 'Is the bulge ahead of the moon or behind it?'],
    steps: ($) => [$.m === 'moon' ? 'Earth spins faster, so the bulge is carried ahead of the Moon. It tugs the Moon forward and out, by 3.8 cm a year. Earth’s day grows longer.' : 'Phobos runs ahead of the bulge. The bulge tugs it back, so it sinks by about 2 cm a year.'],
    cases: [kase('OpenStax 4.6: the Moon recedes', { m: 'moon' }, { a: 'out' })],
  }),
  base('6', '2.1', 'locking', {
    title: 'The line between in and out', level: 3,
    vars: { p: named(SPIN) },
    text: (T, $) => { const [name, , day, moon, d, M] = SPIN[$.p]; return `${name} turns once in ${day} hours and has a mass of ${M} kg. G is 6.674 × $10^{-11}$ N·m²/kg². At what distance from its centre does a moon keep pace with its spin? ${moon[0].toUpperCase() + moon.slice(1)} is ${text0(d)} km from the centre. How many hours does one turn of it take? Which way does the tide move it?`; },
    parts: [
      num('r', sync, 'km', { label: 'keeps pace at', tol: 0.015, traps: [[($) => sync($) * 1000, 'That is in metres.'], [($) => cbrt(G * SPIN[$.p][1] * (SPIN[$.p][2] * 3600) ** 2) / 1000, 'Divide by 4π² inside the root.']] }),
      num('t', ($) => month(SPIN[$.p][1], SPIN[$.p][4]), 'hours', { label: 'its month', tol: 0.02, traps: [[($) => month(SPIN[$.p][1], SPIN[$.p][4]) / (2 * PI), 'The period is 2π times √(r³/GM).']] }),
      pick('w', 'the tide moves it', [['in', 'Inward', 'It goes round faster than the planet turns, so the bulge holds it back.'], ['out', 'Outward', 'It goes round slower than the planet turns, so the bulge runs ahead and pulls it on.']], ($) => (SPIN[$.p][4] < sync($) ? 'in' : 'out')),
    ],
    hints: ['Set the period equal to the day in P² = 4π²r³/(GM), and solve for r.', 'A moon inside that distance outruns the planet’s spin.'],
    steps: ($) => { const [, M, day, , d] = SPIN[$.p]; return [String.raw`$r = \sqrt[3]{\frac{GMP^2}{4\pi^2}}$ with $P = ${n3(day * 3600)}$ s gives ${n3(sync($) / 1000)} thousand km.`, String.raw`At $${text0(d).replace(',', '{,}')}$ km: $P = 2\pi\sqrt{r^3/GM} = ${n3(month(M, d))}$ hours.`, d < sync($) ? 'It is inside the line, so it outruns the spin and is dragged down.' : 'It is outside the line, so the spin outruns it and pushes it out.']; },
    second: ($) => { const [, M, day, , d] = SPIN[$.p]; const w = (2 * PI) / (day * 3600); return { r: root((x) => w * w * (x * 1000) ** 3 - G * M, 1e3, 1e7), t: day * (d / sync($)) ** 1.5 }; },
    cases: [kase('Phobos, 7.66 hours', { p: 'mars' }, { r: 20426, t: 7.657, w: 'in' })],
  }),
  base('7', '2.1', 'locking', {
    title: 'The Moon walks away', level: 2,
    vars: { T: range(50, 600, 50, 'million years') },
    text: (T) => `The Moon moves away by 3.8 cm each year. It is 384,400 km from Earth now. Suppose the rate stays the same. How much farther away is it in ${T.T} million years? What share of today’s tide does it then raise, as a percentage?`,
    parts: [
      num('d', ($) => 38 * $.T, 'km', { label: 'farther by', traps: [[($) => 3800 * $.T, 'There are 100,000 cm in a kilometre.'], [($) => 0.038 * $.T, 'Use millions of years.']] }),
      num('k', ($) => 100 * (384400 / (384400 + 38 * $.T)) ** 3, '%', { label: 'tide left', tol: 0.005, traps: [[($) => 100 * (384400 / (384400 + 38 * $.T)) ** 2, 'The tide goes as the cube, not the square.']] }),
    ],
    hints: ['3.8 cm a year is 38 km in a million years.', 'Take the ratio of the distances and cube it.'],
    steps: ($) => { const x = 38 * $.T; return [String.raw`$38\times${$.T} = ${n3(x)}$ km`, String.raw`$\left(\frac{384400}{${384400 + x}}\right)^3 = ${n3((384400 / (384400 + x)) ** 3)}$`, 'The rate was not the same in the past. It depends on the shape of the oceans.']; },
    second: ($) => { let r = 384400; for (let i = 0; i < 1000; i++) r += (3.8e-5 * $.T * 1e6) / 1000; const t = (d) => 1 / (d - 1) ** 2 - 1 / (d + 1) ** 2; return { d: r - 384400, k: (100 * t(r)) / t(384400) }; },
    cases: [kase('100 million years', { T: 100 }, { d: 3800, k: 97.1 })],
  }),
  base('8', '2.2', 'roche', {
    title: 'How close is too close?',
    vars: { p: named(BREAK) },
    text: (T, $) => { const [name, R, pp, m, pm] = BREAK[$.p]; return `${name} has a radius of ${text0(R)} km and a density of ${pp} g/cm³. How close to its centre can ${m}, of density ${pm} g/cm³, come before the tide pulls it apart? Take it to have no strength of its own. How high is that above the surface${$.p === 'mars' ? '' : ' of the clouds'}?`; },
    parts: [
      num('d', roche, 'km', { label: 'from the centre', traps: [[($) => 2.44 * BREAK[$.p][1], 'Put in the densities. They come in as a cube root.'], [($) => 2.44 * BREAK[$.p][1] * cbrt(BREAK[$.p][4] / BREAK[$.p][2]), 'The planet’s density goes on top. A denser moon can come closer.']] }),
      num('h', ($) => roche($) - BREAK[$.p][1], 'km', { label: 'above the surface', tol: 0.03, traps: [[roche, 'That is from the centre.']] }),
    ],
    hints: ['The Roche limit for a body held by gravity alone is 2.44 R (ρ_planet/ρ_moon)^(1/3).', 'It is measured from the centre.'],
    steps: ($) => { const [, R, pp, , pm] = BREAK[$.p]; return [String.raw`$\sqrt[3]{${pp}/${pm}} = ${n3(cbrt(pp / pm))}$`, String.raw`$d = 2.44\times${R}\times${n3(cbrt(pp / pm))} = ${n3(roche($))}$ km`, `Above the surface: ${n3(roche($) - R)} km.`, $.p === 'mars' ? 'Phobos is at 9376 km, inside this line. Its rock must have some strength.' : $.p === 'saturn' ? 'The main rings end at 136,800 km, close to this line.' : 'In 1992 a comet passed Jupiter inside this line and came out as a string of pieces.']; },
    // Where the tide is a fixed share of the body's own gravity: 2/2.44³.
    second: ($) => { const [, R, pp, , pm] = BREAK[$.p]; const d = root((x) => (2 * (pp / pm)) / x ** 3 - 2 / 2.44 ** 3, 1, 20) * R; return { d, h: d - R }; },
    cases: [kase('solid ice at Saturn', { p: 'saturn' }, { d: 133560, h: 73290 })],
  }),
  base('9', '2.2', 'roche', {
    title: 'Phobos breaks the rule', kind: 'conceptual', level: 2, lab: 'tide',
    vars: { q: choice(['now', 'Phobos is inside Mars’s Roche limit for a liquid moon, and it is in one piece. Why?'], ['later', 'Phobos sinks a little closer to Mars each year. What is most likely to happen to it?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the best answer', [
      ['hard', 'Rock sticks together, and the limit leaves that out', 'The limit is for a body held only by its gravity. A small body can lean on the strength of its rock.'],
      ['ring', 'It will be pulled apart and spread into a ring', 'The tide grows as the cube. At about 2.1 Mars radii it is expected to beat what strength Phobos has.'],
      ['light', 'Phobos is too light for Mars to pull on', 'Mass cancels. Light things feel the same tide for their size.'],
      ['fast', 'Phobos moves too fast to be stretched', 'The stretch does not care about speed. Phobos keeps one end toward Mars all the time.'],
    ], ($) => ($.q === 'now' ? 'hard' : 'ring'))],
    hints: ['What holds a pebble together? Is it gravity?', 'The tide on it grows as it sinks.'],
    steps: ($) => [$.q === 'now' ? 'A pebble on your desk is far inside Earth’s Roche limit. Chemical bonds hold it. Phobos is small enough for weak rock to help.' : 'In some tens of millions of years the tide should win, and Mars will have a ring for a while.'],
    cases: [kase('Wikipedia, Phobos', { q: 'later' }, { a: 'ring' })],
  }),
  base('10', '2.2', 'roche', {
    title: 'Ring or moon?', kind: 'conceptual',
    vars: { d: choice(['in', '1.5 Saturn radii'], ['out', '5 Saturn radii']) },
    text: (T) => `A cloud of loose ice pieces circles Saturn at ${T.d} from its centre. They bump into each other gently for a long time. What do they become?`,
    parts: [pick('a', 'they become', [
      ['ring', 'A thin ring', 'Inside the Roche limit, near 2.2 radii, the tide pulls two touching pieces apart. They can only spread out.'],
      ['moon', 'A moon', 'Outside the Roche limit gravity wins. Pieces that touch can stay together and grow.'],
      ['fall', 'Nothing. They fall into Saturn', 'They are in orbit. Nothing makes them fall at once.'],
    ], ($) => ($.d === 'in' ? 'ring' : 'moon'))],
    hints: ['For solid ice, Saturn’s Roche limit is about 2.2 radii.', 'Which wins there: the pull of the pieces on each other, or the tide?'],
    steps: ($) => [$.d === 'in' ? 'At 1.5 radii the tide is stronger than the pieces’ pull on each other. This is where the B Ring is.' : 'At 5 radii the tide is twelve times weaker than at the limit. Saturn’s moon Enceladus is near 4 radii.'],
    cases: [kase('the B Ring lies near 1.5 to 1.95 radii: OpenStax 12.5', { d: 'in' }, { a: 'ring' })],
  }),
  base('11', '2.2', 'tide', {
    title: 'A share of its own gravity', lab: 'tide',
    vars: { d: range(2, 12, 0.5, 'planet radii'), m: choice([3, 'three times as dense as the moon'], [2, 'twice as dense as the moon'], [0.5, 'half as dense as the moon']), ask: choice(['near', 'near side'], ['far', 'far side']) },
    text: (T) => `A moon is ${T.d} planet radii from a planet. The planet is ${T.m}. The moon is round and keeps its shape. At its ${T.ask}, how large is the tide as a percentage of the moon’s own gravity? Is the moon safe, if nothing but gravity holds it?`,
    parts: [
      num('t', ($) => (200 * $.m) / $.d ** 3, '%', { label: 'tide ÷ gravity', traps: [[($) => (100 * $.m) / $.d ** 3, 'The difference across a radius is 2GMr/d³. The 2 comes from the slope of 1/d².'], [($) => (200 * $.m) / $.d ** 2, 'The tide goes as one over the cube.']] }),
      pick('s', 'is it safe?', [['yes', 'Safe', 'The tide is under 14% of its gravity, which a liquid moon can stand.'], ['no', 'It breaks', 'Past 14% a liquid moon stretches, and the longer it gets the harder it is pulled. Nothing stops it.']], ($) => (tide({ d: $.d, dense: $.m }).holds ? 'yes' : 'no')),
    ],
    valid: ($) => abs((2 * $.m) / $.d ** 3 - 0.135) > 0.02,
    hints: ['Tide ÷ gravity = 2(ρ_planet/ρ_moon)(R/d)³.', 'A liquid moon breaks when this reaches about 14%.'],
    steps: ($) => [String.raw`$2\times${$.m}\times\frac{1}{${$.d}^3} = ${n3((2 * $.m) / $.d ** 3)}$, or ${n3((200 * $.m) / $.d ** 3)}%.`, 'The near side and the far side are the same. Only the direction differs, and both point away from the moon’s middle.'],
    second: ($) => { const f = (x) => $.m / (x * x); const e = 1e-5; return { t: (100 * (f($.d * (1 - e)) - f($.d * (1 + e)))) / (2 * e * $.d) }; },
    sim: { scenario: 'moon', setup(s, $) { s.logD = log10($.d); s.dense = $.m; }, read: (c) => ({ t: 100 * c.ratio }) },
    cases: [kase('2 × 3 ÷ 4³', { d: 4, m: 3, ask: 'near' }, { t: 9.375, s: 'yes' })],
  }),
  base('12', '2.2', 'roche', {
    title: 'A stone on a small moon', level: 3,
    vars: { m: named(STONE) },
    text: (T, $) => { const [name, p, , d, r, rho, M] = STONE[$.m]; return `${name}, has a radius of ${r} km and a density of ${text0(rho)} kg/m³. It is ${text0(d)} km from the centre of ${p}, whose mass is ${M} kg. G is 6.674 × $10^{-11}$ N·m²/kg². A loose stone lies at the point nearest the planet. Find the moon’s own gravity there and the tide, both in mm/s². What is left to hold the stone down, if you ignore the moon’s spin?`.replace(/^(Phobos|Deimos), /, '$1 '); },
    parts: [
      num('g', own, 'mm/s²', { label: 'its own gravity', traps: [[($) => own($) / 1000, 'That is in m/s².'], [($) => (own($) * 3) / 4, 'The ball’s volume is 4πr³/3.']] }),
      num('t', pull, 'mm/s²', { label: 'the tide', tol: 0.03, traps: [[($) => pull($) / 2, 'The slope of GM/d² is 2GM/d³.']] }),
      num('n', ($) => own($) - pull($), 'mm/s²', { label: 'what is left', tol: 0.03, traps: [[($) => own($) + pull($), 'The tide lifts the stone toward the planet, away from the moon.']] }),
    ],
    hints: ['For a ball, g = (4/3)πGρr.', 'The tide across a radius r is 2GMr/d³.'],
    steps: ($) => { const [, , M, d, r, rho] = STONE[$.m]; return [String.raw`$g = \tfrac43\pi G\times${rho}\times${n3(r * 1000)} = ${n3(own($) / 1000)}$ m/s²`, String.raw`Tide: $\frac{2G\times${n3(M)}\times${n3(r * 1000)}}{(${n3(d * 1000)})^3} = ${n3(pull($) / 1000)}$ m/s²`, `Left over: ${n3(own($) - pull($))} mm/s². On Earth it would be 9800. You could throw this stone into space by hand.`]; },
    second: ($) => { const [, , M, d, r, rho] = STONE[$.m]; const m = (rho * 4 * PI * (r * 1000) ** 3) / 3; const g = (1000 * G * m) / (r * 1000) ** 2; const D = d * 1000; const t = 1000 * G * M * (1 / (D - r * 1000) ** 2 - 1 / (D + r * 1000) ** 2) / 2; return { g, t, n: g - t }; },
    cases: [kase('Phobos', { m: 'phobos' }, { g: 5.74, t: 1.151, n: 4.588 })],
  }),
  base('13', '2.2', 'roche', {
    title: 'What is the ring made of?', level: 3,
    vars: { r: named(RING) },
    text: (T, $) => { const [name, R, p, d] = RING[$.r]; return `${name} is ${text0(d)} km from the centre of its planet. The planet has a radius of ${text0(R)} km and a density of ${p} g/cm³. Suppose the ring marks the Roche limit for the stuff it is made of. How many planet radii out is it? What density does that give?`; },
    parts: [
      num('k', ($) => RING[$.r][3] / RING[$.r][1], 'planet radii', { label: 'distance', tol: 0.01, traps: [[($) => RING[$.r][1] / RING[$.r][3], 'That is the other way up.']] }),
      num('p', ($) => RING[$.r][2] * ((2.44 * RING[$.r][1]) / RING[$.r][3]) ** 3, 'g/cm³', { label: 'density', tol: 0.03, traps: [[($) => RING[$.r][2] * ((2.44 * RING[$.r][1]) / RING[$.r][3]), 'The density is under a cube root, so cube the ratio.'], [($) => RING[$.r][2] * (RING[$.r][3] / (2.44 * RING[$.r][1])) ** 3, 'Closer in, the stuff must be denser to hold. Turn the ratio over.']] }),
    ],
    hints: ['Start from d = 2.44 R (ρ_planet/ρ_ring)^(1/3) and solve for ρ_ring.', 'Cube both sides first.'],
    steps: ($) => { const [, R, p, d] = RING[$.r]; const x = (2.44 * R) / d; return [String.raw`$d/R = ${n3(d / R)}$`, String.raw`$\rho = ${p}\times\left(\frac{2.44}{${n3(d / R)}}\right)^3 = ${n3(p * x ** 3)}$ g/cm³`, $.r === 'saturn' ? 'Solid ice is 0.92. The ring is mostly water ice, so this is a good sign.' : $.r === 'uranus' ? 'That is denser than ice and lighter than rock. The pieces may be a mix, and this ring is also held in place by two small moons.' : 'That is between ice and rock. A ring can also lie inside its limit, so the true density may be lower or higher.']; },
    second: ($) => { const [, R, p, d] = RING[$.r]; return { k: d / R, p: root((q) => 2.44 * R * cbrt(p / q) - d, 0.1, 20) }; },
    cases: [kase('the A Ring ends at 2.27 radii: OpenStax 12.5', { r: 'saturn' }, { k: 2.27, p: 0.854 })],
  }),
  base('14', '2.3', 'hill', {
    title: 'How long is the leash?',
    vars: { p: named(HILL) },
    text: (T, $) => { const [name, a, , moon, d, M] = HILL[$.p]; return `${name} has a mass of ${M} kg and is ${text0(a)} million km from the Sun, whose mass is 1.989 × $10^{30}$ kg. How large is its Hill radius, in million km? Its moon ${moon.replace('the ', '')} is ${d} million km away. What percentage of the Hill radius is that?`; },
    parts: [
      num('h', hill, 'million km', { label: 'Hill radius', traps: [[($) => HILL[$.p][1] * cbrt(HILL[$.p][2] / SUN), 'There is a 3 under the mass of the Sun.'], [($) => HILL[$.p][1] * sqrt(HILL[$.p][2] / (3 * SUN)), 'It is a cube root.']] }),
      num('s', ($) => (100 * HILL[$.p][4]) / hill($), '%', { label: 'share', tol: 0.03, traps: [[($) => HILL[$.p][4] / hill($), 'That is a share of one. Multiply by 100.']] }),
    ],
    hints: ['r_H = a (m/3M)^(1/3).', 'Find the mass ratio first. It is a small number, and the cube root makes it larger.'],
    steps: ($) => { const [, a, m, , d] = HILL[$.p]; const q = m / (3 * SUN); return [String.raw`$\frac{m}{3M} = ${n3(q)}$, and its cube root is ${n3(cbrt(q))}.`.replace(/cube root is (.*)\.$/, (_, x) => (x.includes('times') ? `cube root is $${x}$.` : `cube root is ${x}.`)), String.raw`$r_H = ${a}\times${n3(cbrt(q))} = ${n3(hill($))}$ million km`, `The moon is at ${n3((100 * d) / hill($))}% of it, well inside the safe part.`]; },
    second: ($) => { const [, a, m, , d] = HILL[$.p]; let h = a * 0.05; const w = (r) => m / r ** 2 - (3 * SUN * r) / a ** 3; h = root(w, a * 1e-4, a * 0.5); return { h, s: (100 * d) / h }; },
    cases: [kase('Earth, 1.5 million km: Wikipedia, Hill sphere', { p: 'earth' }, { h: 1.496, s: 25.7 }), kase('Neptune, 116 million km: the same page', { p: 'neptune' }, { h: 116, s: 4.75 })],
  }),
  base('15', '2.3', 'hill', {
    title: 'The smaller giant has the longer reach', kind: 'conceptual', level: 2,
    vars: { q: choice(['nep', 'Jupiter has 19 times the mass of Neptune, yet Neptune’s Hill sphere is twice as large. Why?'], ['merc', 'Mercury has 4.5 times the mass of the Moon, yet no moon has been found round it. Its Hill sphere is small. Why?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the reason', [
      ['far', 'It is much farther from the Sun, so the Sun’s tide there is weak', 'The reach grows in step with the distance, and only as the cube root of the mass.'],
      ['near', 'It is close to the Sun, so the Sun’s tide there is strong', 'The reach shrinks in step with the distance from the Sun.'],
      ['dense', 'It is denser', 'Density sets the surface gravity. Far away only the mass counts.'],
      ['cold', 'Cold planets hold on better', 'Gravity does not depend on temperature.'],
    ], ($) => ($.q === 'nep' ? 'far' : 'near'))],
    hints: ['r_H = a (m/3M)^(1/3). Which matters more, a or m?', 'Compare their distances from the Sun.'],
    steps: ($) => [$.q === 'nep' ? 'Neptune is 5.8 times farther out. Its smaller mass costs a factor of 2.6, the cube root of 18.5. So it reaches 5.8/2.6 = 2.2 times as far.' : 'At 0.39 AU the Sun’s tide is 17 times as strong as at Earth. Mercury’s Hill radius is about 0.2 million km.'],
    cases: [kase('116 against 53 million km: Wikipedia, Hill sphere', { q: 'nep' }, { a: 'far' })],
  }),
  base('16', '2.3', 'hill', {
    title: 'A satellite round a moon', level: 2,
    vars: { m: named(SUB) },
    text: (T, $) => { const [name, p, d, k] = SUB[$.m]; return `You want a spacecraft to circle ${name} for years. It is ${text0(d)} km from ${p}, and ${p} has ${text0(k)} times its mass. How large is its Hill radius, in km? Orbits that go the usual way are safe out to about half of that. What is the largest safe orbit?`; },
    parts: [
      num('h', sub, 'km', { label: 'Hill radius', traps: [[($) => SUB[$.m][2] * cbrt(1 / SUB[$.m][3]), 'Remember the 3: r = d/(3k)^(1/3), for a mass ratio of k.'], [($) => SUB[$.m][2] / 2, 'Half way is not where the pulls balance. The planet is far heavier.']] }),
      num('s', ($) => sub($) / 2, 'km', { label: 'largest safe orbit', traps: [[sub, 'The edge is not safe. Take half.']] }),
    ],
    hints: ['Here the planet plays the part of the Sun, and the moon the part of the planet.', 'm/M is one over the mass ratio you are given.'],
    steps: ($) => { const [, , d, k] = SUB[$.m]; return [String.raw`$r_H = \frac{${d}}{\sqrt[3]{3\times${k}}} = ${n3(sub($))}$ km`, `Half of it is ${n3(sub($) / 2)} km.`]; },
    second: ($) => { const [, , d, k] = SUB[$.m]; const h = root((x) => 1 / (k * x * x) - 3 * x, 1e-3, 0.9) * d; return { h, s: h / 2 }; },
    cases: [kase('the Moon’s, about 60,000 km: Wikipedia, Hill sphere', { m: 'moon' }, { h: 61540, s: 30770 })],
  }),
  base('17', '2.3', 'hill', {
    title: 'Which one is lost?', kind: 'conceptual', lab: 'leash',
    vars: { m: choice(['near', 'at a quarter of the Hill radius, going the usual way'], ['with', 'at six tenths of the Hill radius, going the usual way'], ['back', 'at six tenths of the Hill radius, going backward']) },
    text: (T) => `A moon is let go on a circle ${T.m}. What is it likely to do over the next ten years?`,
    parts: [pick('a', 'the moon', [
      ['stay', 'It stays', 'Close in the planet’s pull wins easily. Farther out, a backward orbit still holds to about seven tenths.'],
      ['go', 'It slips away and circles the Sun', 'A moon going the usual way is lost from about half the Hill radius, well inside the line.'],
      ['crash', 'It falls straight down', 'It has sideways speed, so it does not fall straight down.'],
    ], ($) => ($.m === 'with' ? 'go' : 'stay'))],
    hints: ['The Hill radius is where the pulls balance. It is not where orbits become safe.', 'Direction matters. Try both in the lab.'],
    steps: ($) => [$.m === 'with' ? 'Beyond about half the Hill radius the Sun’s tide stretches the orbit a little more each month, until the moon escapes.' : $.m === 'back' ? 'Going backward, the moon sees the Sun’s tugs change direction faster, so they cancel better.' : 'This is where our own Moon is. It is safe.'],
    cases: [kase('the lab’s run', { m: 'with' }, { a: 'go' })],
  }),
  base('18', '2.4', 'resonance', {
    title: 'Find the empty lane',
    vars: { r: named(RES) },
    text: (T) => `An asteroid goes round the Sun ${T.r}. Jupiter is 5.204 AU from the Sun. How far from the Sun is the asteroid, on average?`,
    parts: [num('x', ($) => 5.204 * (RES[$.r][2] / RES[$.r][1]) ** (2 / 3), 'AU', { label: 'distance', tol: 0.01, traps: [[($) => (5.204 * RES[$.r][2]) / RES[$.r][1], 'Distance does not go in step with the year. Use P² = a³.'], [($) => 5.204 * (RES[$.r][2] / RES[$.r][1]) ** 1.5, 'Turn it round: a goes as P to the power 2/3.']] })],
    hints: ['What is its year as a fraction of Jupiter’s?', 'a goes as P^(2/3).'],
    steps: ($) => { const [, p, q] = RES[$.r]; return [String.raw`Its year is $\frac{${q}}{${p}}$ of Jupiter’s.`, String.raw`$a = 5.204\times\left(\frac{${q}}{${p}}\right)^{2/3} = ${n3(5.204 * (q / p) ** (2 / 3))}$ AU`, $.r === 'hilda' ? 'This lane is not empty. The Hilda asteroids live here.' : 'Few asteroids have an orbit of this size. It is one of the Kirkwood gaps.']; },
    second: ($) => { const [, p, q] = RES[$.r]; return { x: root((a) => a ** 1.5 * p - 5.204 ** 1.5 * q, 1, 5.2) }; },
    cases: [kase('2.502 AU: Wikipedia, Kirkwood gap', { r: 'three' }, { x: 2.502 }), kase('3.279 AU: the same page', { r: 'two' }, { x: 3.279 })],
  }),
  base('19', '2.4', 'resonance', {
    title: 'Until they meet again', level: 2, lab: 'meet',
    vars: { a: range(2.1, 3.9, 0.1, 'AU'), who: choice(['rock', 'An asteroid'], ['ship', 'A dead spacecraft']) },
    text: (T) => `${T.who} circles the Sun at ${T.a} AU. Jupiter’s year is 11.87 years. Find its year, and the time between its meetings with Jupiter. By how many degrees does the meeting place move on each time?`,
    parts: [
      num('P', ($) => $.a ** 1.5, 'years', { label: 'its year', tol: 0.015, traps: [[($) => $.a ** (2 / 3), 'P is a to the power 3/2.']] }),
      num('S', ($) => 1 / ($.a ** -1.5 - 1 / JUPITER.P), 'years', { label: 'between meetings', tol: 0.02, traps: [[($) => 1 / ($.a ** -1.5 + 1 / JUPITER.P), 'Both go round the same way. Subtract the rates.'], [($) => JUPITER.P - $.a ** 1.5, 'Subtract the rates, not the years.']] }),
      num('t', ($) => meetings({ a: $.a }).turn, '°', { label: 'moves on by', tol: 0.03, traps: [[($) => 360 / ($.a ** -1.5 - 1 / JUPITER.P) / $.a ** 1.5, 'That is how far the asteroid goes. Follow Jupiter, and drop whole turns.']] }),
    ],
    valid: ($) => meetings({ a: $.a }).turn > 20 && meetings({ a: $.a }).turn < 340,
    hints: ['Use P² = a³, then 1/S = 1/P − 1/P_J.', 'The meeting is where Jupiter is. So ask how far Jupiter has gone in a time S.'],
    steps: ($) => { const m = meetings({ a: $.a }); return [String.raw`$P = ${$.a}^{3/2} = ${n3(m.P)}$ years`, String.raw`$\frac1S = \frac{1}{${n3(m.P)}}-\frac{1}{11.87}$, so $S = ${n3(m.S)}$ years`, String.raw`Jupiter goes $360°\times${n3(m.S)}/11.87 = ${n3(m.step)}°$.${m.step > 360 ? ` Without the whole turn that is ${n3(m.turn)}°.` : ''}`]; },
    second: ($) => { const P = root((p) => p * p - $.a ** 3, 0.1, 40); const w = 1 / P - 1 / JUPITER.P; const S = root((t) => w * t - 1, 0, 60); return { P, S, t: (360 * (S / P - 1)) % 360 }; },
    sim: { scenario: 'free', setup(s, $) { s.a = $.a; }, read: (c) => ({ P: c.P, S: c.S, t: c.turn }) },
    cases: [kase('2.7 AU', { a: 2.7, who: 'rock' }, { P: 4.437, S: 7.085, t: 214.9 })],
  }),
  base('20', '2.4', 'resonance', {
    title: 'Why the kicks add up', kind: 'conceptual', lab: 'meet',
    vars: { a: choice(['two', 'goes round exactly twice while Jupiter goes round once'], ['odd', 'goes round 2.37 times while Jupiter goes round once']) },
    text: (T) => `An asteroid ${T.a}. Each time they meet, Jupiter gives it a small tug. What do many tugs do?`,
    parts: [pick('a', 'the tugs', [
      ['add', 'They add up, because each one comes at the same place in the orbit', 'The asteroid is always at the same point, moving the same way, when the tug comes. It is like pushing a swing in time.'],
      ['cancel', 'They mostly cancel, because they come all round the orbit', 'Tugs at all places push in all directions. Over many meetings they come to almost nothing.'],
      ['none', 'Nothing. Jupiter is too far away to matter', 'Each tug is tiny, and there are thousands of them in a million years. Whether they add up is what matters.'],
    ], ($) => ($.a === 'two' ? 'add' : 'cancel'))],
    hints: ['Where in its orbit is the asteroid at each meeting?', 'Think of pushing a child on a swing, in time and out of time.'],
    steps: ($) => [$.a === 'two' ? 'They meet once in each Jupiter year, at the same spot. The pushes add, the orbit grows long and thin, and in the end it crosses a planet’s path.' : 'Each meeting falls somewhere new. The effects average away.'],
    cases: [kase('the 2:1 gap', { a: 'two' }, { a: 'add' })],
  }),
  base('21', '2.4', 'resonance', {
    title: 'Who cut the ring?', level: 3,
    vars: { m: named(COMB) },
    text: (T, $) => { const [name, d, P, , , how, where] = COMB[$.m]; return `Saturn’s moon ${name} is ${text0(d)} km from Saturn’s centre and goes round in ${P} days. At ${where}, the ring pieces go round ${how} of ${name}. Find the period of those pieces in hours, their distance from Saturn’s centre, and that distance in Saturn radii of 60,268 km.`; },
    parts: [
      num('P', ($) => (COMB[$.m][2] * 24 * COMB[$.m][4]) / COMB[$.m][3], 'hours', { label: 'period', tol: 0.01, traps: [[($) => (COMB[$.m][2] * 24 * COMB[$.m][3]) / COMB[$.m][4], 'The ring pieces are closer in, so they are faster than the moon.']] }),
      num('d', ($) => COMB[$.m][1] * (COMB[$.m][4] / COMB[$.m][3]) ** (2 / 3), 'km', { label: 'distance', tol: 0.01, traps: [[($) => (COMB[$.m][1] * COMB[$.m][4]) / COMB[$.m][3], 'Distance goes as the period to the power 2/3.']] }),
      num('k', ($) => (COMB[$.m][1] * (COMB[$.m][4] / COMB[$.m][3]) ** (2 / 3)) / 60268, 'Saturn radii', { label: 'in radii', tol: 0.01 }),
    ],
    hints: ['If they go round p times for the moon’s q, their period is q/p of the moon’s.', 'Kepler’s law works round Saturn too: distance goes as period to the power 2/3.'],
    steps: ($) => { const [, d, P, p, q] = COMB[$.m]; const r = d * (q / p) ** (2 / 3); return [String.raw`$${P}\times24\times\frac{${q}}{${p}} = ${n3((P * 24 * q) / p)}$ hours`, String.raw`$${d}\times\left(\frac{${q}}{${p}}\right)^{2/3} = ${n3(r)}$ km, or ${n3(r / 60268)} Saturn radii.`, $.m === 'mimas' ? 'The B Ring ends and the Cassini Division begins at 117,600 km.' : 'The A Ring ends at 136,800 km. Janus keeps its edge sharp.']; },
    second: ($) => { const [, d, P, p, q] = COMB[$.m]; const M = (4 * PI * PI * (d * 1000) ** 3) / (G * (P * DAY) ** 2); const T = (P * DAY * q) / p; const r = cbrt((G * M * T * T) / (4 * PI * PI)) / 1000; return { P: T / 3600, d: r, k: r / 60268 }; },
    cases: [kase('the 7:6 resonance with Janus: Wikipedia, Orbital resonance', { m: 'janus' }, { P: 14.29, d: 136670, k: 2.268 })],
  }),
];
