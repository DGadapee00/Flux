/** Unit 3 bank: craters, dated rocks, mountains, and what wipes a surface clean. */
import { LAMBDA, clock, craters, lumpy, mountain } from '@flux/subjects/physics/planets/surface.js';
import { area, choice, inUnit, kase, n3, named, num, pick, range, root } from './kit.js';

const base = inUnit('u3');
const { log, log2, exp, sqrt, PI, expm1 } = Math;
const G = 6.674e-11;
const text0 = (x) => x.toLocaleString('en-US');

const PLAIN = { iris: ['a smooth lava plain', 60, 1], bay: ['a dark bay', 150, 1], patch: ['the floor of a large crater', 90, 1] };
/** Parent, daughter, half-life in billion years. */
const PAIR = { u238: ['uranium-238', 'lead-206', 4.47], u235: ['uranium-235', 'lead-207', 0.71], k40: ['potassium-40, counting only the share that turns to argon-40', 'argon-40', 1.25] };
const ROCK = { lava: ['A lava from the Moon', 0.02, 0.27, 3.6], gneiss: ['An old gneiss', 0.15, 2.4, 3.7], stone: ['A stony meteorite', 0.1, 1.3, 4.55], granite: ['A granite', 0.8, 14, 0.42] };
const slope = ($) => expm1(LAMBDA * ROCK[$.r][3]);
const Y1 = { lava: 0.7004, gneiss: 0.7094, stone: 0.7057, granite: 0.7129 };
const y2 = ($) => Number((Y1[$.r] + slope($) * (ROCK[$.r][2] - ROCK[$.r][1])).toFixed(4));
const m2 = ($) => (y2($) - Y1[$.r]) / (ROCK[$.r][2] - ROCK[$.r][1]);
/** World, gravity, its tall mountain, that height in km, density. */
const WORLD = { mars: ['Mars', 3.71, 'Olympus Mons', 21.9], io: ['Io', 1.796, 'South Boösaule', 17.7], earth: ['Earth', 9.81, 'Everest', 8.85] };
const most = (g, rho, Y) => (Y * 1e6) / (rho * g) / 1000;
const BODY = { rock: ['rock', 250, 3000], ice: ['cold ice', 20, 1000], loose: ['weak, cracked rock', 50, 2500] };
const SOLID = (r, rho) => (4 / 3) * PI * G * rho * r * 1000;

export const U3 = [
  base('1', '3.1', 'craters', {
    title: 'Which came first?', kind: 'conceptual',
    vars: { q: choice(['floor', 'A lava plain on the Moon has 40 craters in each square of a grid. The hills beside it have 600. Which is older?'], ['cut', 'One crater’s rim is sharp and whole, and it cuts through the rim of another. Which crater is younger?'], ['drown', 'A crater is half full of smooth lava. Only its far rim shows. Which is younger?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the answer', [
      ['hills', 'The hills are older', 'They have been collecting craters for longer.'],
      ['whole', 'The whole, sharp one is younger', 'A thing that cuts another must have come after it.'],
      ['lava', 'The lava is younger', 'It ran into a crater that was already there.'],
      ['same', 'They formed together', 'Then the counts would match and neither would cut or cover the other.'],
    ], ($) => ({ floor: 'hills', cut: 'whole', drown: 'lava' })[$.q])],
    hints: ['Put the events in order, like layers of paint.', 'What had to be there before the other could happen?'],
    steps: ($) => [{ floor: 'The same rocks fell on both. So 15 times the craters means much more time, or time in the early storm.', cut: 'The blast that made the sharp one broke the other’s rim. So the other was there first.', drown: 'The lava filled a hole. The hole was there first.' }[$.q], 'This gives an order without any dates.'],
    cases: [kase('by the order of events', { q: 'cut' }, { a: 'whole' })],
  }),
  base('2', '3.1', 'craters', {
    title: 'How old is this plain?',
    vars: { p: named(PLAIN), n: range(8, 45, 1, 'craters') },
    text: (T, $) => `On ${PLAIN[$.p][0]} of the Moon you map a square ${PLAIN[$.p][1]} km on a side. You count ${T.n} craters at least 1 km wide. In the last three billion years, 8.4 such craters have formed on each 10,000 km² every billion years. How old is the ground?`,
    parts: [num('t', ($) => $.n / (8.4 * (PLAIN[$.p][1] / 100) ** 2), 'billion years', { label: 'age', traps: [[($) => $.n / 8.4, 'That rate is for 10,000 km², a square 100 km on a side. Yours has another area.'], [($) => $.n / ((8.4 * PLAIN[$.p][1]) / 100), 'Square the side to get the area.']] })],
    valid: ($) => { const t = $.n / (8.4 * (PLAIN[$.p][1] / 100) ** 2); return t > 0.5 && t < 3; },
    hints: ['Find the area of your square first.', 'Craters per 10,000 km², divided by 8.4, gives billions of years.'],
    steps: ($) => { const a = PLAIN[$.p][1]; const d = $.n / (a / 100) ** 2; return [String.raw`Area: $${a}^2 = ${a * a}$ km², or ${n3((a / 100) ** 2)} squares of 10,000 km².`, String.raw`Craters per 10,000 km²: $${$.n}/${n3((a / 100) ** 2)} = ${n3(d)}$`, String.raw`Age: $${n3(d)}/8.4 = ${n3(d / 8.4)}$ billion years`]; },
    second: ($) => ({ t: root((t) => 8.4e-4 * PLAIN[$.p][1] ** 2 * t - $.n, 0, 10) }),
    cases: [kase('42 craters on 150 km', { p: 'bay', n: 42 }, { t: 2.222 })],
  }),
  base('3', '3.1', 'craters', {
    title: 'A count and its doubt', level: 2,
    vars: { n: range(9, 100, 1, 'craters'), T: range(1, 3, 0.2, 'billion years') },
    text: (T) => `You count ${T.n} craters on a plain, and that gives an age of ${T.T} billion years. Rocks fall at random, so a count of N could easily have been √N more or less. How large is that doubt as a percentage? How large is it in the age, in billions of years?`,
    parts: [
      num('p', ($) => 100 / sqrt($.n), '%', { label: 'doubt in the count', traps: [[($) => sqrt($.n), 'That is the number of craters. Divide it by the count.'], [($) => 100 / $.n, 'The doubt is √N craters, not one crater.']] }),
      num('t', ($) => $.T / sqrt($.n), 'billion years', { label: 'doubt in the age', tol: 0.03, traps: [[($) => $.T * sqrt($.n), 'Divide by √N.']] }),
    ],
    hints: ['√N out of N is 1/√N.', 'At these ages the age goes in step with the count, so both have the same share of doubt.'],
    steps: ($) => [String.raw`$\sqrt{${$.n}}/${$.n} = ${n3(1 / sqrt($.n))}$, or ${n3(100 / sqrt($.n))}%.`, String.raw`$${$.T}\times${n3(1 / sqrt($.n))} = ${n3($.T / sqrt($.n))}$ billion years`, 'To halve the doubt you need four times the craters. Count smaller ones, or map more ground.'],
    second: ($) => { const hi = $.n + sqrt($.n); const lo = $.n - sqrt($.n); return { p: (100 * (hi - lo)) / 2 / $.n, t: ($.T * (hi / $.n - lo / $.n)) / 2 }; },
    cases: [kase('25 craters, 2 billion years', { n: 25, T: 2 }, { p: 20, t: 0.4 })],
  }),
  base('4', '3.1', 'craters', {
    title: 'Small ones are common',
    vars: { n: range(60, 400, 10, 'craters'), D: choice([2, 'at least 2 km'], [3, 'at least 3 km'], [5, 'at least 5 km']), go: choice(['up', 'wide craters'], ['any', 'large craters']) },
    text: (T) => `A plain has ${T.n} craters at least 1 km wide. The number of craters wider than D goes as 1/D². How many ${T.go} does it have that are ${T.D} wide? How wide is its largest one likely to be?`,
    parts: [
      num('k', ($) => $.n / $.D ** 2, 'craters', { label: 'how many', tol: 0.03, traps: [[($) => $.n / $.D, 'The number goes as one over the square of the width.']] }),
      num('w', ($) => sqrt($.n), 'km', { label: 'largest', tol: 0.03, traps: [[($) => $.n, 'Ask for what width the formula gives one crater.']] }),
    ],
    hints: ['Divide by D².', 'The largest is the width for which the formula gives one.'],
    steps: ($) => [String.raw`$${$.n}/${$.D}^2 = ${n3($.n / $.D ** 2)}$`, String.raw`$${$.n}/D^2 = 1$ gives $D = \sqrt{${$.n}} = ${n3(sqrt($.n))}$ km.`],
    second: ($) => ({ k: area((d) => (2 * $.n) / d ** 3, $.D, 4000, 400000), w: root((d) => $.n / d ** 2 - 1, 1, 100) }),
    cases: [kase('225 craters', { n: 230, D: 2, go: 'up' }, { k: 57.5, w: 15.17 })],
  }),
  base('5', '3.1', 'craters', {
    title: 'Two sides of the curve', kind: 'conceptual', level: 2, lab: 'craters',
    vars: { q: choice(['old', 'Surface A has five times the craters of surface B, which is 3.6 billion years old.'], ['young', 'Surface A has twice the craters of surface B, which is 1.0 billion years old.']) },
    text: (T) => `Both are on the Moon. ${T.q} How old is A?`,
    parts: [pick('a', 'the age of A', [
      ['bit', 'A little older, about 3.9 billion years', 'Before 3.6 billion years ago rocks fell far faster. A few hundred million years made a big difference.'],
      ['two', 'About 2 billion years', 'The rain has been steady for three billion years, so twice the count is twice the age.'],
      ['way', 'About 18 billion years', 'The Moon is 4.5 billion years old. The steady rate does not hold that far back.'],
      ['no', 'You cannot tell', 'The Moon’s rate is known from dated rocks. Counts can be turned into ages.'],
    ], ($) => ($.q === 'old' ? 'bit' : 'two'))],
    hints: ['Was the rain of rocks steady at that time?', 'Look at the curve in the lab near 1 and near 3.8 billion years.'],
    steps: ($) => [$.q === 'old' ? 'On this part of the curve the count doubles about each hundred million years. So five times the count needs only 0.3 billion years more.' : 'On this part the curve is a straight line from zero. Twice the craters, twice the time.'],
    cases: [kase('the lunar curve', { q: 'old' }, { a: 'bit' })],
  }),
  base('6', '3.1', 'craters', {
    title: 'Where are Earth’s craters?', level: 3,
    vars: { T: range(0.2, 2, 0.1, 'billion years'), on: choice([1, 'the whole Earth'], [0.29, 'dry land, which is 29% of Earth']) },
    text: (T) => `About 190 impact craters are known on Earth. Take the Moon’s steady rate: 8.4 × $10^{-4}$ craters at least 1 km wide on each km² in a billion years. Earth’s radius is 6371 km. How many should ${T.on}, have gained in ${T.T} billion years? What percentage of them do 190 craters make up?`.replace('Earth, have', 'Earth have').replace('the whole Earth have', 'the whole Earth have'),
    parts: [
      num('n', ($) => 8.4e-4 * 4 * PI * 6371 ** 2 * $.on * $.T, 'craters', { label: 'expected', traps: [[($) => 8.4e-4 * PI * 6371 ** 2 * $.on * $.T, 'A ball’s surface is 4πR².']] }),
      num('p', ($) => 19000 / (8.4e-4 * 4 * PI * 6371 ** 2 * $.on * $.T), '%', { label: 'known share', tol: 0.03, traps: [[($) => 190 / (8.4e-4 * 4 * PI * 6371 ** 2 * $.on * $.T), 'That is a share of one. Multiply by 100.']] }),
    ],
    hints: ['Earth’s whole surface is 4πR², or 5.10 × 10⁸ km².', 'Rate × area × time.'],
    steps: ($) => { const A = 4 * PI * 6371 ** 2 * $.on; const n = 8.4e-4 * A * $.T; return [String.raw`Area: $${n3(A)}$ km²`, String.raw`$8.4\times10^{-4}\times${n3(A)}\times${$.T} = ${n3(n)}$ craters`, `190 is ${n3(19000 / n)}% of that. Rain, moving plates and the sea have wiped out almost all the rest.`]; },
    second: ($) => { const n = area((lat) => 2 * PI * 6371 ** 2 * Math.cos(lat), -PI / 2, PI / 2) * $.on * 8.4e-4 * $.T; return { n, p: (190 / n) * 100 }; },
    cases: [kase('half a billion years on land', { T: 0.5, on: 0.29 }, { n: 62130, p: 0.3058 })],
  }),
  base('7', '3.1', 'craters', {
    title: 'The storm at the start', level: 3, lab: 'craters',
    vars: { T: range(3.5, 4, 0.1, 'billion years'), u: choice([1, '1 km'], [4, '4 km']) },
    text: (T) => `On the Moon, the number of craters at least 1 km wide on each km² of a surface of age T, in billions of years, is N = 5.44 × $10^{-14}$ ($e^{6.93T}$ − 1) + 8.38 × $10^{-4}$ T. The number wider than D km is smaller by 1/D². A surface is ${T.T} billion years old. How many craters at least ${T.u} wide are there on 10,000 km²? What percentage of them come from the first term, the early storm?`,
    parts: [
      num('n', ($) => 1e4 * craters($.T, $.u), 'craters', { label: 'on 10,000 km²', tol: 0.03, traps: [[($) => 1e4 * 8.38e-4 * $.T / $.u ** 2, 'That is only the steady part. Add the first term.']] }),
      num('s', ($) => (100 * 5.44e-14 * expm1(6.93 * $.T)) / craters($.T), '%', { label: 'from the storm', tol: 0.03, traps: [[($) => (100 * 8.38e-4 * $.T) / craters($.T), 'That is the share of the steady rain.']] }),
    ],
    hints: ['Work out the two terms one at a time.', 'The width changes both terms alike, so the share does not depend on it.'],
    steps: ($) => { const a = 5.44e-14 * expm1(6.93 * $.T); const b = 8.38e-4 * $.T; return [String.raw`Storm: $5.44\times10^{-14}\times e^{${n3(6.93 * $.T)}} = ${n3(a)}$ per km²`, String.raw`Steady: $8.38\times10^{-4}\times${$.T} = ${n3(b)}$ per km²`, String.raw`On 10,000 km²: $${n3(1e4 * (a + b))}${$.u > 1 ? String.raw`/${$.u}^2 = ${n3((1e4 * (a + b)) / $.u ** 2)}` : ''}$. The storm’s share is ${n3((100 * a) / (a + b))}%.`]; },
    second: ($) => { const s = area((t) => 5.44e-14 * 6.93 * exp(6.93 * t), 0, $.T, 20000); const b = area(() => 8.38e-4, 0, $.T, 10); return { n: (1e4 * (s + b)) / $.u ** 2, s: (100 * s) / (s + b) }; },
    sim: { scenario: 'tranquil', setup(s, $) { s.T = $.T; s.D = $.u; }, read: (c) => ({ n: c.count }) },
    cases: [kase('3.6 billion years', { T: 3.6, u: 1 }, { n: 67.35, s: 55.2 })],
  }),
  base('8', '3.2', 'decay', {
    title: 'The clock in a crystal',
    vars: { p: named(PAIR), k: range(0.1, 2, 0.05, '') },
    text: (T, $) => `A crystal took in ${PAIR[$.p][0]}, when it grew, and no ${PAIR[$.p][1]}. Today it holds ${$.k} atoms of ${PAIR[$.p][1]} for each atom of the parent that is left. The half-life is ${PAIR[$.p][2]} billion years. How old is the crystal? What percentage of the parent is left?`.replace(/(uranium-23\d),/, '$1'),
    parts: [
      num('t', ($) => clock($.k, PAIR[$.p][2]), 'billion years', { label: 'age', traps: [[($) => $.k * PAIR[$.p][2], 'The number of atoms does not fall steadily. Use t = t½ log₂(1 + D/P).'], [($) => PAIR[$.p][2] * log(1 + $.k), 'That leaves out ln 2. Divide by 0.693.']] }),
      num('l', ($) => 100 / (1 + $.k), '%', { label: 'parent left', traps: [[($) => 100 * (1 - $.k), 'Each daughter atom was once a parent. So the start was P + D.']] }),
    ],
    valid: ($) => { const t = clock($.k, PAIR[$.p][2]); return t < 4.5 && t > 0.1; },
    hints: ['At the start there were P + D parent atoms.', 'How many half-lives turn 1 + D/P into 1?'],
    steps: ($) => { const h = PAIR[$.p][2]; return [String.raw`Left: $\frac{1}{1+${$.k}} = ${n3(1 / (1 + $.k))}$`, String.raw`Half-lives: $\log_2(1+${$.k}) = ${n3(log2(1 + $.k))}$`, String.raw`Age: $${h}\times${n3(log2(1 + $.k))} = ${n3(clock($.k, h))}$ billion years`]; },
    second: ($) => { const h = PAIR[$.p][2]; let p = 1; let t = 0; const d = h / 5000; while ((1 - p) / p < $.k) { p *= 0.5 ** (1 / 5000); t += d; } return { t, l: 100 * p }; },
    cases: [kase('equal numbers of atoms mean one half-life', { p: 'u238', k: 1 }, { t: 4.47, l: 50 })],
  }),
  base('9', '3.2', 'decay', {
    title: 'The oldest crystals on Earth', level: 2,
    vars: { T: range(2.5, 4.4, 0.1, 'billion years'), w: choice(['zircon', 'zircon from a sandstone'], ['moon', 'zircon from Moon rock']) },
    text: (T) => `A ${T.w} is ${T.T} billion years old. Uranium-238 has a half-life of 4.47 billion years and turns to lead-206. Uranium-235 has a half-life of 0.710 billion years and turns to lead-207. The crystal took in uranium and no lead. Find the daughter-to-parent ratio for each pair today.`,
    parts: [
      num('a', ($) => 2 ** ($.T / 4.47) - 1, '', { label: 'lead-206 ÷ uranium-238', tol: 0.02, traps: [[($) => 2 ** ($.T / 4.47), 'Take away the 1. That is the start over what is left.'], [($) => 1 - 0.5 ** ($.T / 4.47), 'That is the share that has decayed. Divide by what is left.']] }),
      num('b', ($) => 2 ** ($.T / 0.71) - 1, '', { label: 'lead-207 ÷ uranium-235', tol: 0.03, traps: [[($) => 2 ** ($.T / 4.47) - 1, 'That is the other pair. Uranium-235 has its own half-life.'], [($) => 1 - 0.5 ** ($.T / 0.71), 'That is the share that has decayed. Divide by what is left.']] }),
    ],
    hints: ['How many half-lives have passed for each?', 'Daughter over parent is 2 to that number, less 1.'],
    steps: ($) => [String.raw`$2^{${$.T}/4.47}-1 = ${n3(2 ** ($.T / 4.47) - 1)}$`, String.raw`$2^{${$.T}/0.710}-1 = ${n3(2 ** ($.T / 0.71) - 1)}$`, 'One crystal holds two clocks. If both give the same age, no lead has leaked out. Zircons from the Jack Hills of Australia give 4.4 billion years.'],
    second: ($) => ({ a: expm1((log(2) / 4.47) * $.T), b: expm1((log(2) / 0.71) * $.T) }),
    cases: [kase('4.4 billion years', { T: 4.4, w: 'zircon' }, { a: 0.9784, b: 72.3 })],
  }),
  base('10', '3.2', 'isochron', {
    title: 'Two minerals, one age', level: 3,
    vars: { r: named(ROCK) },
    text: (T, $) => { const [name, x1, x2] = ROCK[$.r]; return `${name} has two minerals. In the first, rubidium-87 ÷ strontium-86 is ${x1} and strontium-87 ÷ strontium-86 is ${Y1[$.r].toFixed(4)}. In the second they are ${x2} and ${y2($).toFixed(4)}. Rubidium-87 has a half-life of 49.23 billion years. Find the slope of the line, the age, and the strontium ratio of the melt.`; },
    parts: [
      num('m', m2, '', { label: 'slope', traps: [[($) => y2($) / ROCK[$.r][2], 'Use the difference of the two minerals. They did not start at zero.']] }),
      num('t', ($) => log(1 + m2($)) / LAMBDA, 'billion years', { label: 'age', tol: 0.025, traps: [[($) => m2($) * 49.23, 'Divide by λ = ln 2/49.23, not by 1/49.23.']] }),
      num('y', ($) => Y1[$.r] - m2($) * ROCK[$.r][1], '', { label: 'ratio in the melt', tol: 0.0004, abs: 1e-9 }),
    ],
    hints: ['Slope is rise over run.', 'λ = ln 2/49.23 = 0.01408 per billion years, and t = ln(1 + slope)/λ.'],
    steps: ($) => { const [, x1, x2] = ROCK[$.r]; const m = m2($); return [String.raw`$\text{slope} = \frac{${y2($).toFixed(4)}-${Y1[$.r].toFixed(4)}}{${x2}-${x1}} = ${n3(m)}$`, String.raw`$t = \frac{\ln(1+${n3(m)})}{0.01408} = ${n3(log(1 + m) / LAMBDA)}$ billion years`, String.raw`Melt: $${Y1[$.r].toFixed(4)}-${n3(m)}\times${x1} = ${(Y1[$.r] - m * x1).toFixed(4)}$`]; },
    second: ($) => { const t = root((q) => ROCK[$.r][2] * expm1(LAMBDA * q) - ROCK[$.r][1] * expm1(LAMBDA * q) - (y2($) - Y1[$.r]), 0, 6); return { m: 2 ** (t / 49.23) - 1, t, y: Y1[$.r] - ROCK[$.r][1] * (2 ** (t / 49.23) - 1) }; },
    cases: [kase('a meteorite: 4.55', { r: 'stone' }, { m: 0.0662, t: 4.55, y: 0.6991 })],
  }),
  base('11', '3.2', 'isochron', {
    title: 'What does the line tell you?', kind: 'conceptual', lab: 'isochron',
    vars: { q: choice(['flat', 'Every mineral in a rock has the same strontium-87 ÷ strontium-86, though some hold much more rubidium. What does that say?'], ['scatter', 'The minerals of a rock do not fall on a line at all. What is the likely reason?'], ['steep', 'Rock A gives a steeper line than rock B. What does that say?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the best answer', [
      ['new', 'The rock set hard, or was melted again, not long ago', 'No time has passed for the rich minerals to gain strontium-87.'],
      ['open', 'Something got in or out of the minerals later, so the clock is spoiled', 'The method needs closed minerals. Heat or water can move rubidium and strontium.'],
      ['older', 'Rock A is older', 'Only the age sets the slope. The amount of rubidium sets where the points are along the line.'],
      ['rich', 'Rock A began with more strontium-87', 'That would lift the whole line and not tilt it.'],
    ], ($) => ({ flat: 'new', scatter: 'open', steep: 'older' })[$.q])],
    hints: ['Drag the age to zero in the lab and see what the points do.', 'The start ratio sets the height, and the age sets the slope.'],
    steps: ($) => [{ flat: 'At age zero the line is flat. Melting mixes the strontium and flattens it again.', scatter: 'Four points that miss one line show that the rock was disturbed. This check is a strong point of the method.', steep: 'Slope = e^(λt) − 1 has only the time in it.' }[$.q]],
    cases: [kase('Wikipedia, Isochron dating: the slope defines the age', { q: 'steep' }, { a: 'older' })],
  }),
  base('12', '3.2', 'decay', {
    title: 'Which clock for which rock?', kind: 'conceptual', level: 2,
    vars: { q: choice(['bone', 'a burnt log that is about 8,000 years old'], ['moon', 'a lava from the Moon that is about 3.5 billion years old'], ['seed', 'the order in which grains formed in the first three million years of the Solar System']) },
    text: (T) => `You want to date ${T.q}. Which radioactive atom should you use?`,
    parts: [pick('a', 'the atom', [
      ['c14', 'Carbon-14, half-life 5,730 years', 'It works for things thousands of years old that were once alive. After some 60,000 years too little is left.'],
      ['u238', 'Uranium-238, half-life 4.47 billion years', 'It suits times of billions of years. In a few thousand years almost nothing changes.'],
      ['al26', 'Aluminium-26, half-life 0.72 million years', 'It is all gone now. What it left behind shows which grains formed first, over a few million years.'],
    ], ($) => ({ bone: 'c14', moon: 'u238', seed: 'al26' })[$.q])],
    hints: ['A good clock has a half-life not far from the time you want to measure.', 'If the half-life is far too long, nothing has changed. If it is far too short, nothing is left.'],
    steps: ($) => [{ bone: '8,000 years is 1.4 half-lives of carbon-14, and 38% is left.', moon: 'It is 0.8 of a half-life of uranium-238. Parent and daughter are both easy to measure.', seed: 'Three million years is about four half-lives, so the amount changed a lot from first to last.' }[$.q]],
    cases: [kase('Wikipedia, Radiometric dating: the limit of carbon-14', { q: 'bone' }, { a: 'c14' })],
  }),
  base('13', '3.3', 'strength', {
    title: 'The ceiling for a mountain',
    vars: { w: named(WORLD), Y: range(150, 300, 10, 'MPa') },
    text: (T, $) => `Take rock of 2800 kg/m³ that can bear a load of ${T.Y} MPa. 1 MPa is $10^{6}$ N/m². On ${WORLD[$.w][0]} gravity is ${WORLD[$.w][1]} m/s². How high can a mountain of this rock stand? ${WORLD[$.w][2]} is ${WORLD[$.w][3]} km high. What load does it put on its base?`,
    parts: [
      num('h', ($) => most(WORLD[$.w][1], 2800, $.Y), 'km', { label: 'greatest height', traps: [[($) => most(WORLD[$.w][1], 2800, $.Y) * 1000, 'That is in metres.'], [($) => most(9.80001, 2800, $.Y) * ($.w === 'earth' ? 2 : 1), 'Use the gravity of this world.']] }),
      num('p', ($) => (2800 * WORLD[$.w][1] * WORLD[$.w][3]) / 1000, 'MPa', { label: 'load on the base', traps: [[($) => 2800 * WORLD[$.w][1] * WORLD[$.w][3], 'Mind the units: a km is 1000 m and a MPa is a million N/m².']] }),
    ],
    hints: ['The load on each square metre of the base is ρgh.', 'The greatest height is where ρgh equals the strength.'],
    steps: ($) => { const [, g, m, h] = WORLD[$.w]; const p = (2800 * g * h) / 1000; return [String.raw`$h = \frac{${$.Y}\times10^6}{2800\times${g}} = ${n3(most(g, 2800, $.Y) * 1000)}$ m`, String.raw`Load: $2800\times${g}\times${h * 1000} = ${n3(p)}$ MPa`.replace(/= (.*)\$ MPa/, (_, x) => String.raw`= ${x}\times10^6$ N/m²`), p > $.Y ? `${m} stands higher than this. Its rock must be stronger than ${$.Y} MPa, or the ground holds it up from the sides.` : `${m} is below the limit.`]; },
    second: ($) => { const [, g, , h] = WORLD[$.w]; return { h: mountain({ h: 1, g, strength: $.Y, rho: 2800 }).most, p: area(() => (2800 * g) / 1e6, 0, h * 1000, 10) }; },
    cases: [kase('Mars, 250 MPa', { w: 'mars', Y: 250 }, { h: 24.07, p: 227.5 })],
  }),
  base('14', '3.3', 'strength', {
    title: 'Why Mars has the tallest volcano', kind: 'conceptual', lab: 'mountain',
    vars: { q: choice(['g', 'Why can a mountain on Mars stand higher than one on Earth?'], ['moon', 'The Moon’s gravity is less than half of Mars’s. Its highest peaks are only about 7 km from foot to top. Why are they not higher than those of Mars?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the reason', [
      ['weight', 'The same rock weighs less, so the base can carry more of it', 'The limit is Y/(ρg). Gravity on Mars is 0.38 of Earth’s.'],
      ['build', 'Nothing there built them up. The limit only says how high they could be', 'Mars had one hot spot that fed a volcano for a very long time. The Moon had no such thing.'],
      ['air', 'There is less air to wear it down', 'Erosion does shape mountains, but it does not set how much rock the base can hold.'],
      ['hard', 'The rock there is much harder', 'The rocks are alike. Both are mostly lava like that of Hawaii.'],
    ], ($) => ($.q === 'g' ? 'weight' : 'build'))],
    hints: ['Write the limit as Y/(ρg).', 'A ceiling is not the same as a height.'],
    steps: ($) => [$.q === 'g' ? 'The limit on Mars is 1/0.38 = 2.6 times Earth’s. Olympus Mons is 2.5 times as high as Everest.' : 'The limit on the Moon is above 50 km. No plates pushed together there, and its lavas were runny and spread flat.'],
    cases: [kase('the limit goes as 1/g', { q: 'g' }, { a: 'weight' })],
  }),
  base('15', '3.3', 'strength', {
    title: 'When does a rock become round?', level: 3,
    vars: { b: named(BODY) },
    text: (T, $) => { const [name, Y, rho] = BODY[$.b]; return `A body is made of ${name}, with a strength of ${Y} MPa and a density of ${text0(rho)} kg/m³. G is 6.674 × $10^{-11}$ N·m²/kg². Its surface gravity is (4/3)πGρR. Find the radius at which the highest mountain it can hold is as high as the body itself. Bodies larger than this are pulled round. What is the gravity at the surface of a body of that size?`; },
    parts: [
      num('R', ($) => lumpy(BODY[$.b][1], BODY[$.b][2]), 'km', { label: 'radius', traps: [[($) => lumpy(BODY[$.b][1], BODY[$.b][2]) * sqrt(4 * PI / 3), 'Keep the 4π/3 from the gravity.']] }),
      num('g', ($) => SOLID(lumpy(BODY[$.b][1], BODY[$.b][2]), BODY[$.b][2]), 'm/s²', { label: 'gravity', tol: 0.03, traps: [[($) => SOLID(lumpy(BODY[$.b][1], BODY[$.b][2]), BODY[$.b][2]) / lumpy(BODY[$.b][1], BODY[$.b][2]) * 100, 'Multiply by the radius in metres.']] }),
    ],
    hints: ['Set Y/(ρg) equal to R, and put in g = (4/3)πGρR.', 'Then R² = 3Y/(4πGρ²).'],
    steps: ($) => { const [, Y, rho] = BODY[$.b]; const R = lumpy(Y, rho); return [String.raw`$\frac{Y}{\rho\cdot\frac43\pi G\rho R} = R$, so $R^2 = \frac{3Y}{4\pi G\rho^2}$.`, String.raw`$R^2 = \frac{3\times${n3(Y * 1e6)}}{4\pi\times6.674\times10^{-11}\times${rho}^2} = ${n3((R * 1000) ** 2)}$ m², so $R = ${n3(R)}$ km.`, String.raw`$g = \tfrac43\pi G\times${rho}\times${n3(R * 1000)} = ${n3(SOLID(R, rho))}$ m/s²`, 'This is a rough rule. Mimas is ice, 198 km in radius, and nearly round. The asteroid Vesta is 260 km in radius, and it is still lumpy.']; },
    second: ($) => { const [, Y, rho] = BODY[$.b]; const R = root((r) => r - most(SOLID(r, rho), rho, Y), 1, 5000); return { R, g: (Y * 1e6) / (rho * R * 1000) }; },
    cases: [kase('rock', { b: 'rock' }, { R: 315.2, g: 0.2644 }), kase('ice', { b: 'ice' }, { R: 267.5, g: 0.0748 })],
  }),
  base('16', '3.3', 'strength', {
    title: 'A root under the mountain', level: 2,
    vars: { h: range(2, 8, 0.5, 'km'), rho: choice([2700, 'light rock of 2700 kg/m³'], [2800, 'rock of 2800 kg/m³']) },
    text: (T) => `On Earth large mountains float. A range stands ${T.h} km above the plain and is made of ${T.rho}. Below it lies denser rock of 3300 kg/m³, which flows slowly and can hold it up as water holds up ice. How deep is the root that keeps it up? How thick is the mountain rock from root to top, leaving out the crust under the plain?`,
    parts: [
      num('r', ($) => ($.rho * $.h) / (3300 - $.rho), 'km', { label: 'root', traps: [[($) => ($.rho * $.h) / 3300, 'The root pushes aside heavy rock, and it is light rock itself. Use the difference of the densities.']] }),
      num('t', ($) => $.h + ($.rho * $.h) / (3300 - $.rho), 'km', { label: 'root to top', traps: [[($) => ($.rho * $.h) / (3300 - $.rho), 'Add the part that stands above the plain.']] }),
    ],
    hints: ['The weight above the plain must equal what the root saves by being light.', 'ρh = (3300 − ρ) r.'],
    steps: ($) => { const r = ($.rho * $.h) / (3300 - $.rho); return [String.raw`$${$.rho}\times${$.h} = (3300-${$.rho})\,r$, so $r = ${n3(r)}$ km.`, String.raw`Root to top: $${$.h}+${n3(r)} = ${n3($.h + r)}$ km`, 'As rain wears the top down, the root rises and lifts the rest. Old ranges last much longer that way.']; },
    second: ($) => { const r = root((x) => $.rho * ($.h + x) - 3300 * x, 0, 200); return { r, t: (3300 * r) / $.rho }; },
    cases: [kase('5 km', { h: 5, rho: 2700 }, { r: 22.5, t: 27.5 })],
  }),
  base('17', '3.4', 'renewal', {
    title: 'What wiped it clean?', kind: 'conceptual',
    vars: { w: choice(['io', 'Io, which shows no impact craters at all'], ['europa', 'Europa, which is smooth ice with long cracks and few craters'], ['earth', 'Earth, which has only about 190 known craters']) },
    text: (T) => `Rocks hit every world. Consider ${T.w}. What keeps its face young?`,
    parts: [pick('a', 'the reason', [
      ['lava', 'Hundreds of volcanoes bury the ground again and again', 'Io is the most active world known. Jupiter’s tide heats it.'],
      ['ice', 'Ice cracks, moves, and lets fresh ice rise from below', 'Europa’s ice lies over an ocean, and the tide keeps it moving.'],
      ['water', 'Water wears it down, and moving plates swallow and remake it', 'On Earth both are at work. Ocean floor is less than 200 million years old.'],
      ['luck', 'Few rocks have hit it', 'Its neighbours are full of craters, so the rocks were there.'],
    ], ($) => ({ io: 'lava', europa: 'ice', earth: 'water' })[$.w])],
    hints: ['What is the surface made of?', 'What do we see going on there now?'],
    steps: ($) => [{ io: 'Io lies near the edge of Jupiter’s strong tide, and it stays hot inside. Lava and sulfur cover each crater soon after it forms.', europa: 'Few craters survive there. Old ice is cracked, moved and covered, and the surface is young.', earth: 'Our oceans and plates make Earth’s surface one of the youngest among the rocky planets.' }[$.w]],
    cases: [kase('Wikipedia, Io', { w: 'io' }, { a: 'lava' })],
  }),
  base('18', '3.4', 'renewal', {
    title: 'The age of a face', level: 2,
    vars: { w: choice(['venus', 'Venus has about 1,000 craters, on an area of 460 million km². Say its thick air lets through only rocks that make craters of at least 30 km'], ['moon', 'A moon as large as Europa, with an area of 31 million km², shows 24 craters of at least 10 km']) },
    text: (T) => `${T.w}. Take the Moon’s steady rate of 8.4 × $10^{-4}$ craters at least 1 km wide on each km² in a billion years, and let the number wider than D go as 1/D². How old is the surface? Is it young for the Solar System?`,
    parts: [
      num('t', ($) => ($.w === 'venus' ? 1000 / (4.6e8 * 8.4e-4 / 900) : 24 / (3.1e7 * 8.4e-4 / 100)) * 1000, 'million years', { label: 'age', tol: 0.03, traps: [[($) => ($.w === 'venus' ? 1000 / (4.6e8 * 8.4e-4) : 24 / (3.1e7 * 8.4e-4)) * 1000, 'That rate is for 1 km craters. Large ones come less often, by 1/D².'], [($) => ($.w === 'venus' ? 1000 / (4.6e8 * 8.4e-4 / 30) : 24 / (3.1e7 * 8.4e-4 / 10)) * 1000, 'Square the width.']] }),
      pick('y', 'the surface is', [['young', 'Far younger than the world itself', 'The world is 4.5 billion years old, so something has made the surface anew.'], ['old', 'As old as the world itself', 'That would need many more craters.']], 'young'),
    ],
    hints: ['First find the rate for craters of this width.', 'Rate × area gives craters per billion years.'],
    steps: ($) => { const [A, D, n] = $.w === 'venus' ? [4.6e8, 30, 1000] : [3.1e7, 10, 24]; const r = (A * 8.4e-4) / D ** 2; return [String.raw`Rate: $8.4\times10^{-4}/${D}^2 = ${n3(8.4e-4 / D ** 2)}$ per km² in a billion years`, String.raw`On the whole surface: $${n3(r)}$ in a billion years`, String.raw`$${n}/${n3(r)} = ${n3(n / r)}$ billion years`, $.w === 'venus' ? 'That is rougher than it looks, because the size at which the air stops rocks is not sharp. Published ages are 300 to 600 million years.' : 'So the ice has been renewed within the last hundred million years or so.']; },
    second: ($) => { const [A, D, n] = $.w === 'venus' ? [4.6e8, 30, 1000] : [3.1e7, 10, 24]; return { t: root((t) => (A * 8.4e-4 * t) / 1000 / D ** 2 - n, 0, 1e5) }; },
    cases: [kase('a Europa-sized moon', { w: 'moon' }, { t: 92.2, y: 'young' })],
  }),
  base('19', '3.4', 'renewal', {
    title: 'Building a volcano', level: 2,
    vars: { V: choice(['mars', 'Olympus Mons. It is 600 km wide and 21.9 km high'], ['earth', 'a Hawaiian volcano. It is 120 km wide at its base and 10 km high']), Q: range(0.02, 0.1, 0.01, 'km³') },
    text: (T) => `Treat ${T.V}, and shaped like a cone. Lava adds ${T.Q} km³ each year on average. What is its volume? How many million years does it take to build?`.replace(/Treat (.*?)\. It is (.*?), and/, 'Consider $1. It is $2. Treat it as'),
    parts: [
      num('v', ($) => ($.V === 'mars' ? (PI * 300 ** 2 * 21.9) / 3 : (PI * 60 ** 2 * 10) / 3), 'km³', { label: 'volume', traps: [[($) => ($.V === 'mars' ? PI * 300 ** 2 * 21.9 : PI * 60 ** 2 * 10), 'A cone is a third of a cylinder.'], [($) => ($.V === 'mars' ? (PI * 600 ** 2 * 21.9) / 3 : (PI * 120 ** 2 * 10) / 3), 'Use the radius, not the width.']] }),
      num('t', ($) => ($.V === 'mars' ? (PI * 300 ** 2 * 21.9) / 3 : (PI * 60 ** 2 * 10) / 3) / $.Q / 1e6, 'million years', { label: 'time', tol: 0.03, traps: [[($) => ($.V === 'mars' ? (PI * 300 ** 2 * 21.9) / 3 : (PI * 60 ** 2 * 10) / 3) / $.Q, 'That is in years.']] }),
    ],
    hints: ['A cone has volume πr²h/3.', 'Divide the volume by what comes out each year.'],
    steps: ($) => { const [r, h] = $.V === 'mars' ? [300, 21.9] : [60, 10]; const v = (PI * r * r * h) / 3; return [String.raw`$\frac{\pi\times${r}^2\times${h}}{3} = ${n3(v)}$ km³`, String.raw`$${n3(v)}/${$.Q} = ${n3(v / $.Q)}$ years`, $.V === 'mars' ? 'Plates do not move on Mars, so its crust stayed over the same source all that time.' : 'Earth’s plates carry each volcano away from its source within a few million years. So Hawaii is a chain of islands, and not one giant.']; },
    second: ($) => { const [r, h] = $.V === 'mars' ? [300, 21.9] : [60, 10]; const v = area((z) => PI * (r * (1 - z / h)) ** 2, 0, h); return { v, t: v / $.Q / 1e6 }; },
    cases: [kase('Mars, 0.05 km³ a year', { V: 'mars', Q: 0.05 }, { v: 2064000, t: 41.3 })],
  }),
  base('20', '3.1', 'craters', {
    title: 'Half the ground', kind: 'conceptual', level: 2,
    vars: { q: choice(['full', 'An old surface is so full of craters that each new one wipes out an old one. What can the count tell you?'], ['second', 'One large impact throws out blocks that make hundreds of small craters in a day. What does this do to an age found from small craters?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the best answer', [
      ['least', 'Only that the surface is at least so old', 'The count has stopped growing. Any greater age gives the same count.'],
      ['over', 'It makes the surface look older than it is', 'Those craters did not come one by one from space, so they do not mark time.'],
      ['under', 'It makes the surface look younger than it is', 'Extra craters push the age up, not down.'],
      ['exact', 'The exact age, because there are so many craters', 'Many craters help only while the count still grows.'],
    ], ($) => ($.q === 'full' ? 'least' : 'over'))],
    hints: ['Does the count still change as time goes on?', 'The clock counts rocks that came from space.'],
    steps: ($) => [$.q === 'full' ? 'A full bucket tells you only that it rained enough to fill it.' : 'On Mars, one young crater named Zunil threw out blocks that made small craters as far as 1000 km away and more. Careful counts leave such clusters out, or use only large craters.'],
    cases: [kase('Wikipedia, Crater counting: Zunil', { q: 'second' }, { a: 'over' })],
  }),
];
