/** Unit 7 bank: active galaxies. `second` finds each number another way. */
import { LIMIT_SUNS, across, echo, feed, folding, fromSpread, shine } from '@flux/subjects/physics/galaxy-active.js';
import { horizon } from '@flux/subjects/physics/galaxy-center.js';
import { L_SUN_W, MYR_PER, bisect } from '@flux/subjects/physics/galaxy-units.js';
import { choice, inUnit, n3, num, pick, range } from './kit.js';

const base = inUnit('u7');
const { sqrt, sin, cos, log, log10, PI, abs } = Math;
const RAD = PI / 180;
const ONE = 1.48e12;
const LIM = 3.28e4;
const KMAU = 1.496e8;
const SUNSAY = 'The Sun would have magnitude 4.8 at 10 pc.';
const ONESAY = 'One Sun of gas a year gives $1.48\\times10^{12}$ Suns of light.';
const LIMSAY = 'The limit is $3.28\\times10^4$ Suns of light for each Sun of mass.';
const MINSAY = 'Light goes 1 AU in 8.32 minutes.';
const ONCE = 2.95;
const seenFrom = (b, th) => (b * sin(th * RAD)) / (1 - b * cos(th * RAD));

export const U7 = [
  base('1', '7.1', 'size', {
    title: 'The star that was not', kind: 'conceptual',
    text: () => 'In a photograph 3C 273 looks like an ordinary faint star. What showed that it is nothing of the kind?',
    parts: [pick('a', 'the clue', [
      ['red', 'Its hydrogen lines are shifted far to the red, as in very distant galaxies', 'So it is billions of light-years away, and must be enormously powerful.'],
      ['blue', 'It is blue', 'Many stars are blue.'],
      ['dot', 'It is a dot even in the best telescopes of the time', 'So are all stars.'],
      ['twin', 'It twinkles', 'Every point of light does that, because of our air.'],
    ], 'red')],
    hints: ['Which of these would also be true of an ordinary star?', 'What tells you the distance?'],
    steps: () => ['The pattern of hydrogen lines was there, moved by 16%. No star in our Galaxy could do that. At that distance it must outshine whole galaxies.'],
  }),
  base('2', '7.1', 'size', {
    title: 'How many galaxies’ worth?', level: 2,
    vars: { m: range(13, 17, 1), d: choice([400, '400'], [800, '800'], [1200, '1200'], [2000, '2000']) }, at: { m: 15, d: 800 },
    text: (T) => `A quasar has magnitude ${T.m} and is ${T.d} million parsecs away. What is its magnitude at 10 pc? How many Suns of light does it give off? ${SUNSAY} Our Galaxy gives about 35 billion Suns. How many such galaxies does it equal? Leave out the growth of space.`,
    parts: [
      num('M', ($) => $.m - 5 * log10($.d * 1e5), '', { label: 'M', tol: 0.01, traps: [[($) => $.m + 5 * log10($.d * 1e5), 'Closer means brighter, and brighter means a smaller number.']] }),
      num('L', ($) => 10 ** ((4.8 - $.m + 5 * log10($.d * 1e5)) / 2.5), 'Suns', { label: 'light', tol: 0.05, traps: [[($) => 10 ** ((4.8 - $.m + 5 * log10($.d * 1e5)) / 5), 'A factor of 100 in light is 5 magnitudes, so divide by 2.5.']] }),
      num('x', ($) => 10 ** ((4.8 - $.m + 5 * log10($.d * 1e5)) / 2.5) / 3.5e10, 'galaxies', { label: 'galaxies like ours', tol: 0.05 }),
    ],
    hints: ['M = m − 5 log₁₀(d/10 pc).', 'L = 10^((4.8 − M)/2.5).'],
    steps: ($) => { const M = $.m - 5 * log10($.d * 1e5); const L = 10 ** ((4.8 - M) / 2.5); return [String.raw`$M = ${$.m}-5\log_{10}(${n3($.d * 1e5)}) = ${n3(M)}$`, String.raw`$L = 10^{(4.8+${n3(-M)})/2.5} = ${n3(L)}$ Suns`, String.raw`$${n3(L)}/(3.5\times10^{10}) = ${n3(L / 3.5e10)}$`]; },
    second: ($) => { const L = ($.d * 1e5) ** 2 * 100 ** ((4.8 - $.m) / 5); return { L, x: L / 3.5e10, M: 4.8 - 2.5 * log10(L) }; },
  }),
  base('3', '7.1', 'size', {
    title: 'Too quick to be big', level: 2,
    vars: { t: choice([2, '2'], [6, '6'], [12, '12'], [48, '48']), M: choice([1e8, '100 million'], [3e8, '300 million'], [1e9, 'a billion']) }, at: { t: 6, M: 1e8 },
    valid: ($) => ($.t * 60) / 8.32 / ((ONCE * $.M) / KMAU) > 1,
    text: (T) => `The light of an active galaxy’s center doubles in ${T.t} hours. ${MINSAY} What is the largest size, in AU, that the flaring part can have? The black hole there has ${T.M} Suns. The horizon radius is 2.95 km for each Sun, and 1 AU is $1.496\\times10^8$ km. How many horizon radii is that size?`,
    parts: [
      num('a', ($) => ($.t * 60) / 8.32, 'AU', { label: 'largest size', traps: [[($) => $.t / 8.32, 'Put the hours into minutes.'], [($) => $.t * 60 * 8.32, 'Divide: each AU takes 8.32 minutes.']] }),
      num('x', ($) => ($.t * 60) / 8.32 / ((ONCE * $.M) / KMAU), 'horizon radii', { label: 'in horizon radii', traps: [[($) => (($.t * 60) / 8.32) * ((ONCE * $.M) / KMAU), 'Divide by the horizon radius.']] }),
    ],
    hints: ['Size = light speed × time.', 'Find the horizon radius in AU.'],
    steps: ($) => { const a = ($.t * 60) / 8.32; const r = (ONCE * $.M) / KMAU; return [String.raw`$${$.t * 60}/8.32 = ${n3(a)}$ AU`, String.raw`Horizon radius: $2.95\times${n3($.M)}/(1.496\times10^8) = ${n3(r)}$ AU`, String.raw`$${n3(a)}/${n3(r)} = ${n3(a / r)}$`]; },
    second: ($) => { const km = 299792.458 * 3600 * $.t; return { a: km / 1.495978707e8, x: km / horizon($.M) }; },
  }),
  base('4', '7.2', 'feed', {
    title: 'Where the light comes from', kind: 'conceptual',
    text: () => 'Nothing gets out of a black hole. Yet the centers of active galaxies are the brightest steady lights known. Where does the light come from?',
    parts: [pick('a', 'from', [
      ['disc', 'From hot gas in a disc outside the horizon', 'It rubs and heats as it drifts in. The light leaves before the gas goes under.'],
      ['leak', 'From light that leaks out of the hole', 'None gets out.'],
      ['stars', 'From millions of hot stars packed round the hole', 'They could not fit in so small a space, or flicker together.'],
      ['fuse', 'From hydrogen that fuses inside the hole', 'Whatever happens inside stays there.'],
    ], 'disc')],
    hints: ['What happens to the energy of something that falls?', 'The light must start outside the horizon.'],
    steps: () => ['Gravity speeds up the falling gas, and rubbing turns the motion into heat. About a tenth of mc² leaves as light on the way in.'],
  }),
  base('5', '7.2', 'feed', {
    title: 'A quasar’s appetite', level: 2,
    vars: { L: choice([1e11, '0.1'], [3e12, '3'], [1e13, '10'], [5e13, '50']), g: choice([1e8, '100 million'], [1e9, 'a billion'], [5e9, '5 billion']) }, at: { L: 3e12, g: 1e9 },
    valid: ($) => { const myr = $.g / ($.L / ONE) / 1e6; return myr > 5 && myr < 5000; },
    text: (T) => `A quasar gives off ${T.L} trillion Suns of light. ${ONESAY} How many Suns of gas does it swallow each year? A merger has brought ${T.g} Suns of gas to the center. How many million years can it shine like this?`,
    parts: [
      num('D', ($) => $.L / ONE, 'Suns a year', { label: 'gas', traps: [[($) => $.L * ONE, 'Divide the light by the light from one Sun a year.'], [($) => ONE / $.L, 'Turn it over.']] }),
      num('y', ($) => $.g / ($.L / ONE) / 1e6, 'million years', { label: 'it lasts', traps: [[($) => ($.g * $.L) / ONE / 1e6, 'Divide the gas by the rate.']] }),
    ],
    hints: ['Divide the light by the light from one Sun a year.', 'Time = gas ÷ rate.'],
    steps: ($) => [String.raw`$${n3($.L)}/(1.48\times10^{12}) = ${n3($.L / ONE)}$ Suns a year`, String.raw`$${n3($.g)}/${n3($.L / ONE)} = ${n3($.g / ($.L / ONE))}$ years`, 'A galaxy lives for billions of years. So being a quasar is a stage, not a lasting state.'],
    second: ($) => { const D = bisect((x) => shine(x) / L_SUN_W - $.L, 1e-4, 1e4, 100); return { D: D * (1.4794e12 / ONE), y: ($.g / D) * (ONE / 1.4794e12) / 1e6 }; },
  }),
  base('6', '7.2', 'feed', {
    title: 'Pour and read', level: 3, lab: 'feed',
    vars: { M: choice([1e7, '10 million'], [1e8, '100 million'], [1e9, 'a billion'], [5e9, '5 billion']), D: choice([0.01, '0.010'], [0.2, '0.20'], [2, '2.0'], [20, '20']) }, at: { M: 1e8, D: 0.2 },
    valid: ($) => { const f = ($.D * ONE) / (LIM * $.M); return f > 1e-4 && f < 20 && abs(log10(f)) > 0.1; },
    text: (T) => `A black hole of ${T.M} Suns takes in ${T.D} Suns of gas a year. ${ONESAY} ${LIMSAY} How much light does it give? What percent of its limit is that? Can a steady stream like this go on?`,
    parts: [
      num('L', ($) => $.D * ONE, 'Suns', { label: 'light' }),
      num('f', ($) => (100 * $.D * ONE) / (LIM * $.M), 'percent', { label: 'of the limit', traps: [[($) => ($.D * ONE) / (LIM * $.M), 'That is the share. In percent it is 100 times that.'], [($) => (100 * LIM * $.M) / ($.D * ONE), 'Turn it over: light ÷ limit.']] }),
      pick('a', 'steady', [['yes', 'Yes, the pull wins', 'The light is below the limit.'], ['no', 'No, the light pushes the gas away', 'The light would be above the limit.']], ($) => (($.D * ONE) / (LIM * $.M) < 1 ? 'yes' : 'no')),
    ],
    hints: ['Light goes with the gas. The limit goes with the mass.', 'Percent = 100 × light ÷ limit.'],
    steps: ($) => [String.raw`$${$.D}\times1.48\times10^{12} = ${n3($.D * ONE)}$ Suns`, String.raw`Limit: $3.28\times10^4\times${n3($.M)} = ${n3(LIM * $.M)}$ Suns`, String.raw`$100\times${n3($.D * ONE)}/${n3(LIM * $.M)} = ${n3((100 * $.D * ONE) / (LIM * $.M))}$%`],
    sim: { scenario: 'quasar', setup(s, $) { s.logM = log10($.M); s.logD = log10($.D); }, read: (c) => ({ L: c.suns, f: 100 * c.f }) },
    variety: 'Some streams are a trickle and some are more than the hole can take.',
    second: ($) => { const c = feed({ logM: log10($.M), logD: log10($.D) }); return { L: c.suns * (ONE / 1.4794e12), f: 100 * c.f * (ONE / 1.4794e12) * (LIMIT_SUNS / LIM) }; },
  }),
  base('7', '7.2', 'feed', {
    title: 'Hot and small, cool and large', kind: 'conceptual', level: 2,
    text: () => 'Two black holes both shine at a tenth of their limits. One has 10 Suns and sits in our Galaxy. The other has a billion Suns and sits in a quasar. Which has the hotter disc?',
    parts: [pick('a', 'hotter', [
      ['small', 'The small one. It shines in X-rays, the large one in the ultraviolet', 'The light goes as M, the area of the disc as M². So the large disc has more room to shed its heat.'],
      ['large', 'The large one, since it is far brighter', 'It is brighter because it is larger. Each square metre glows less.'],
      ['same', 'Both the same, since both are at a tenth of the limit', 'The light for each Sun is the same. The area for each Sun is not.'],
    ], 'small')],
    hints: ['How does the light go with M at a fixed share of the limit? How does the area?', 'T⁴ goes as light ÷ area.'],
    steps: () => [String.raw`$T^4\propto L/r^2\propto M/M^2 = 1/M$, so $T\propto M^{-1/4}$.`, String.raw`A factor of $10^8$ in mass is a factor of 100 in temperature.`],
  }),
  base('8', '7.2', 'feed', {
    title: 'Could stars do it?', level: 3,
    vars: { L: choice([1e12, '1'], [3e12, '3'], [1e13, '10'], [3e13, '30']), t: choice([10, '10'], [30, '30'], [100, '100']) }, at: { L: 3e12, t: 10 },
    text: (T) => `A quasar gives ${T.L} trillion Suns of light for ${T.t} million years. Turning one Sun of mass wholly into light in a year would give $1.48\\times10^{13}$ Suns of light. How many Suns of hydrogen must fuse to do it, if fusion turns 0.7% of the mass into light? How many Suns of gas must fall into a black hole, at 10%?`,
    parts: [
      num('m', ($) => ($.L * $.t * 1e6) / 1.48e13 / 0.007, 'Suns', { label: 'by fusion', tol: 0.03, traps: [[($) => ($.L * $.t * 1e6) / 1.48e13 / 0.7, '0.7% is 0.007.'], [($) => (($.L * $.t * 1e6) / 1.48e13) * 0.007, 'Only a small share becomes light, so you need more mass: divide.']] }),
      num('n', ($) => ($.L * $.t * 1e6) / 1.48e13 / 0.1, 'Suns', { label: 'by falling in', tol: 0.03, traps: [[($) => ($.L * $.t * 1e6) / 1.48e13, 'That is the mass turned into light. Ten times as much must fall.']] }),
    ],
    hints: ['First find the mass that is turned wholly into light.', 'Then divide by the share.'],
    steps: ($) => { const w = ($.L * $.t * 1e6) / 1.48e13; return [String.raw`Turned into light: $\frac{${n3($.L)}\times${n3($.t * 1e6)}}{1.48\times10^{13}} = ${n3(w)}$ Suns`, String.raw`Fusion: $${n3(w)}/0.007 = ${n3(w / 0.007)}$ Suns`, String.raw`Falling in: $${n3(w)}/0.1 = ${n3(w / 0.1)}$ Suns`, 'Fusion needs 14 times the mass, and it would have to burn in a space the size of the Solar System.']; },
    second: ($) => { const E = $.L * L_SUN_W * $.t * 1e6 * 3.15576e7; const w = E / (299792458 ** 2 * 1.98841e30) * (1.4794 / 1.48); return { m: w / 0.007, n: w / 0.1 }; },
  }),
  base('9', '7.3', 'limit', {
    title: 'Weigh it by its light', level: 2,
    vars: { L: choice([5e11, '0.5'], [4e12, '4'], [2e13, '20'], [1e14, '100']) }, at: { L: 2e13 },
    variety: 'From a modest quasar to the brightest known.',
    text: (T) => `A quasar shines steadily with ${T.L} trillion Suns of light. ${LIMSAY} What is the least mass its black hole can have? How large is the horizon of such a hole, in AU? It is 2.95 km for each Sun, and 1 AU is $1.496\\times10^8$ km.`,
    parts: [
      num('M', ($) => $.L / LIM, 'Suns', { label: 'least mass', traps: [[($) => $.L * LIM, 'Divide the light by the limit for one Sun.']] }),
      num('a', ($) => (ONCE * $.L) / LIM / KMAU, 'AU', { label: 'horizon radius', traps: [[($) => (ONCE * $.L) / LIM, 'That is in km.']] }),
    ],
    hints: ['At the limit, light = 3.28 × 10⁴ × mass.', 'Below the limit, the hole must be heavier still.'],
    steps: ($) => [String.raw`$${n3($.L)}/(3.28\times10^4) = ${n3($.L / LIM)}$ Suns`, String.raw`$2.95\times${n3($.L / LIM)}/(1.496\times10^8) = ${n3((ONCE * $.L) / LIM / KMAU)}$ AU`],
    second: ($) => { const M = bisect((lm) => LIMIT_SUNS * 10 ** lm - $.L, 4, 12, 80); return { M: 10 ** M * (LIMIT_SUNS / LIM), a: (horizon(10 ** M) / 1.495978707e8) * (LIMIT_SUNS / LIM) }; },
  }),
  base('10', '7.3', 'limit', {
    title: 'Past the limit', kind: 'conceptual', level: 2,
    text: () => 'A black hole shines at twice its limit, and the gas near it is blown out. Could gas ten times farther away fall in all the same?',
    parts: [pick('a', 'far gas', [
      ['no', 'No. Push and pull both fall as the square of the distance, so the push wins everywhere', 'The distance drops out of the comparison.'],
      ['yes', 'Yes, because light is weaker far away', 'So is gravity, by the same factor.'],
      ['back', 'Yes, because gravity reaches farther than light', 'Both reach on forever, and both fade as 1/r².'],
    ], 'no')],
    hints: ['How does the light on each square metre change with distance?', 'And the pull of gravity?'],
    steps: () => [String.raw`Push $\propto L/r^2$, pull $\propto M/r^2$. Their ratio is $L/M$, the same at every distance.`, 'Gas can still get in if it is hidden from the light, or comes in clumps, or only from the sides.'],
  }),
  base('11', '7.3', 'limit', {
    title: 'Fast food', level: 3,
    variety: 'Some holes have the time to grow and some do not.',
    vars: { a: choice([100, '100'], [1000, '1000'], [1e5, '100,000']), M: choice([2e8, '200 million'], [1e9, 'a billion'], [1e10, '10 billion']), f: choice([0.5, 'half'], [0.8, 'four fifths'], [0.25, 'a quarter']) }, at: { a: 1000, M: 2e8, f: 0.5 },
    valid: ($) => abs((log($.M / $.a) * 50) / $.f / 700 - 1) > 0.12,
    text: (T) => `A black hole is born with ${T.a} Suns. It shines at ${T.f} of its limit all the time. At the full limit it grows by a factor of 2.72 every 50 million years, and at a lower share it takes longer in step. How many such factors does it need to reach ${T.M} Suns? How many million years is that? A quasar with such a hole is seen 700 million years after the first stars. Did it have the time?`,
    parts: [
      num('n', ($) => log($.M / $.a), 'factors of 2.72', { label: 'steps', tol: 0.02, traps: [[($) => log10($.M / $.a), 'That counts factors of ten. Use the natural logarithm.']] }),
      num('t', ($) => (log($.M / $.a) * 50) / $.f, 'million years', { label: 'time', tol: 0.02, traps: [[($) => log($.M / $.a) * 50, 'That is at the full limit. Less food means slower growth: divide by the share.'], [($) => (log10($.M / $.a) * 50) / $.f, 'Use the natural logarithm.']] }),
      pick('c', 'time enough', [['yes', 'Yes', 'It gets there in under 700 million years.'], ['no', 'No', 'It needs more than 700 million years.']], ($) => ((log($.M / $.a) * 50) / $.f < 700 ? 'yes' : 'no')),
    ],
    hints: ['How many times do you multiply by 2.72? That is the natural logarithm.', 'Time = steps × 50 ÷ share.'],
    steps: ($) => [String.raw`$\ln(${n3($.M)}/${n3($.a)}) = ${n3(log($.M / $.a))}$`, String.raw`$${n3(log($.M / $.a))}\times50/${$.f} = ${n3((log($.M / $.a) * 50) / $.f)}$ million years`, (log($.M / $.a) * 50) / $.f < 700 ? 'It can be done, if the food never runs short.' : 'So it must have begun heavier, or eaten faster for a while. This is an open question.'],
    second: ($) => { let m = $.a; let t = 0; const h = 0.002; let n = 0; while (m < $.M) { m *= 1 + h + (h * h) / 2; n += h; } t = (n * folding($.f)) / 1e6; return { n: n - log(m / $.M), t: (t - (log(m / $.M) * folding($.f)) / 1e6) * (5e7 / folding(1)) }; },
  }),
  base('12', '7.4', 'jet', {
    title: 'Clock a blob', level: 2, lab: 'jet',
    vars: { b: choice([0.8, '0.80'], [0.9, '0.90'], [0.95, '0.95'], [0.98, '0.98']), th: choice([8, '8'], [20, '20'], [40, '40'], [60, '60']) }, at: { b: 0.95, th: 20 },
    valid: ($) => abs(seenFrom($.b, $.th) - 1) > 0.08,
    text: (T) => `A blob leaves a quasar at ${T.b} times the speed of light, ${T.th}° from our line of sight. It flies for a year of 365 days. Over how many days does the light from that flight reach us? How many times light speed does the blob seem to have across the sky?`,
    parts: [
      num('d', ($) => 365.25 * (1 - $.b * cos($.th * RAD)), 'days', { label: 'spread over', traps: [[($) => 365.25 * $.b * cos($.th * RAD), 'That is how much closer it came, in light-days. Take it off the year.'], [($) => 365.25 * (1 - $.b), 'It does not come straight at us: times cos θ.']] }),
      num('v', ($) => seenFrom($.b, $.th), 'times light', { label: 'seems', traps: [[($) => $.b * sin($.th * RAD), 'That divides by the time of flight. Divide by the time between arrivals.']] }),
    ],
    hints: ['Arrival time = flight time × (1 − β cos θ).', 'Sideways it goes β sin θ light-years in the year.'],
    steps: ($) => { const q = 1 - $.b * cos($.th * RAD); return [String.raw`$1-${$.b}\cos${$.th}^\circ = ${n3(q)}$, so $${n3(365.25 * q)}$ days`, String.raw`$\frac{${$.b}\sin${$.th}^\circ}{${n3(q)}} = ${n3(seenFrom($.b, $.th))}$`, seenFrom($.b, $.th) > 1 ? 'It seems to beat light. It does not: the time was squeezed.' : 'At this angle there is no illusion of beating light.']; },
    sim: { scenario: 'near', setup(s, $) { s.b = $.b; s.th = $.th; }, read: (c) => ({ d: c.wait * 365.25, v: c.seen }) },
    variety: 'Some of these seem faster than light and some do not.',
    second: ($) => { const far = 1e7; const [x, y] = [$.b * cos($.th * RAD), $.b * sin($.th * RAD)]; const t = 1 - x + (y * y) / (2 * (far - x)); return { d: 365.25 * t, v: y / t }; },
  }),
  base('13', '7.4', 'jet', {
    title: 'The missing twin', kind: 'conceptual',
    text: () => 'Jets are thought to come in pairs, back to back. In many fast sources you see only one. Where is the other?',
    parts: [pick('a', 'the other jet', [
      ['dim', 'It points away from us, so its light is shifted down and dimmed', 'Motion close to light speed beams the light forward. We are behind that jet.'],
      ['none', 'It was never there', 'The lobes on both sides show that both jets run.'],
      ['hole', 'The black hole swallowed it', 'Both start outside the horizon.'],
      ['late', 'Its light has not got here yet', 'It is a little late. But jets run for millions of years, so we should see its older light.'],
    ], 'dim')],
    hints: ['What does motion toward you do to light? And motion away?', 'Look at the two shifts in the jet lab.'],
    steps: () => ['The near jet’s light is pushed up in frequency and packed forward, toward us. The far jet’s is the reverse. The two can differ in brightness by thousands of times.'],
  }),
  base('14', '7.4', 'jet', {
    title: 'The least it can be', level: 3,
    vars: { n: choice([3, '3'], [6, '6'], [10, '10'], [20, '20'], [30, '30']) }, at: { n: 6 },
    variety: 'Each extra nine takes a great deal more energy.',
    text: (T) => `A blob seems to cross the sky at ${T.n} times the speed of light. Whatever the angle, it cannot seem faster than $\\gamma\\beta$, with $\\gamma = 1/\\sqrt{1-\\beta^2}$. What is the smallest $\\gamma$ it can have? What is the smallest true speed, in percent of the speed of light?`,
    parts: [
      num('g', ($) => sqrt(1 + $.n ** 2), '', { label: 'γ', tol: 0.01, traps: [[($) => sqrt($.n), 'γ²β² = γ² − 1. So γ² = 1 + n².']] }),
      num('b', ($) => (100 * $.n) / sqrt(1 + $.n ** 2), 'percent', { label: 'speed', tol: 0.0005, traps: [[($) => 100 * (1 - 1 / $.n), 'Solve n = γβ for β: β = n/√(1 + n²).']] }),
    ],
    hints: ['Show that γ²β² = γ² − 1.', 'β = n/γ.'],
    steps: ($) => [String.raw`$\gamma^2\beta^2 = \gamma^2-1 = ${$.n}^2$, so $\gamma = ${n3(sqrt(1 + $.n ** 2))}$`, String.raw`$\beta = ${$.n}/\sqrt{1+${$.n}^2} = ${Number(($.n / sqrt(1 + $.n ** 2)).toPrecision(5))}$`, 'Give this one to four figures. Near light speed the last figures matter.'],
    second: ($) => { const b = bisect((x) => { let m = 0; const t = Math.acos(x) / RAD; m = across(x, t); return m - $.n; }, 0.5, 1 - 1e-9, 90); return { b: 100 * b, g: 1 / sqrt(1 - b * b) }; },
  }),
  base('15', '7.4', 'jet', {
    title: 'From a picture to a speed', level: 2,
    vars: { u: choice([0.2, '0.20'], [0.4, '0.40'], [0.8, '0.80'], [1.5, '1.50']), D: choice([500, '500'], [800, '800'], [1500, '1500']) }, at: { u: 0.4, D: 800 },
    valid: ($) => ($.u * $.D * 1000 * 4.74) / 299792 > 1.15,
    text: (T) => `Radio pictures a year apart show a blob that has moved ${T.u} thousandths of an arcsecond. The quasar is ${T.D} million parsecs away. An angle of 1″ at 1 pc is 1 AU, and 1 AU a year is 4.74 km/s. Light goes at 300,000 km/s. How many times light speed is the blob’s motion across the sky? What do you conclude?`,
    parts: [
      num('v', ($) => ($.u * $.D * 1000 * 4.74) / 3e5, 'times light', { label: 'it seems', tol: 0.03, traps: [[($) => ($.u * $.D * 1000) / 3e5, 'Turn AU a year into km/s.'], [($) => ($.u * $.D * 1e6 * 4.74) / 3e5, 'The angle is in thousandths of an arcsecond.']] }),
      pick('a', 'so', [['near', 'It moves close to light speed, and nearly toward us', 'Only then can the timing squeeze so much.'], ['fast', 'It truly moves faster than light', 'Nothing does. The time between arrivals is not the time of flight.'], ['close', 'The quasar must be much closer than its redshift says', 'People did propose this. Galaxies seen round quasars have the same redshift, which settled it.']], 'near'),
    ],
    hints: ['AU a year = angle in ″ × distance in pc.', 'Times 4.74 for km/s, then divide by 300,000.'],
    steps: ($) => [String.raw`$${$.u}\times10^{-3}\times${n3($.D * 1e6)} = ${n3($.u * $.D * 1000)}$ AU a year`, String.raw`$${n3($.u * $.D * 1000)}\times4.74 = ${n3($.u * $.D * 1000 * 4.74)}$ km/s`, String.raw`$${n3(($.u * $.D * 1000 * 4.74) / 3e5)}$ times the speed of light`],
    second: ($) => ({ v: (($.u / 206264806) * $.D * 1e6 * 3.26156) * (299792.458 / 3e5) * (4.74 / 4.74047) }),
  }),
  base('16', '7.4', 'jet', {
    title: 'How old are the lobes?', level: 1,
    vars: { d: range(50, 300, 50, 'kpc'), b: choice([0.1, 'a tenth'], [0.3, 'three tenths'], [0.5, 'half']) }, at: { d: 150, b: 0.3 },
    text: (T) => `A radio galaxy has a lobe ${T.d} kpc from its center. The head of the jet has pushed out through thin gas at ${T.b} of the speed of light, on average. One kpc is 3260 light-years. For how many million years at least has the jet been running? How does that compare with a human record of the sky, some 3000 years long?`,
    parts: [
      num('t', ($) => ($.d * 3260) / $.b / 1e6, 'million years', { label: 'running for', traps: [[($) => ($.d * 3260) / 1e6, 'That would be at the speed of light. It is slower, so it took longer.'], [($) => ($.d * 3260 * $.b) / 1e6, 'Divide by the speed.']] }),
      pick('a', 'compared', [['long', 'Hundreds of times longer, or more', 'So the center has poured out energy in the same direction all that time.'], ['short', 'Shorter', 'Compare millions with thousands.']], 'long'),
    ],
    hints: ['A light-year takes a year at the speed of light.', 'Divide by the share of light speed.'],
    steps: ($) => [String.raw`$${$.d}\times3260 = ${n3($.d * 3260)}$ light-years`, String.raw`$${n3($.d * 3260)}/${$.b} = ${n3(($.d * 3260) / $.b)}$ years`, 'The jet has held its direction all that time. A spinning black hole is a good gyroscope.'],
    second: ($) => ({ t: (($.d * MYR_PER) / (299792.458 * $.b)) * (3260 / 3261.56) }),
  }),
  base('17', '7.5', 'echo', {
    title: 'Listen for the echo', level: 2, lab: 'echo',
    vars: { lag: choice([5, '5'], [15, '15'], [40, '40'], [90, '90']), v: range(1500, 4500, 500, 'km/s') }, at: { lag: 40, v: 2500 },
    text: (T) => `The disc of an active galaxy flickers. The lines from its gas clouds follow ${T.lag} days later. Their Doppler shift shows speeds of ${T.v} km/s. Light goes 173 AU in a day. How far out are the clouds, in AU? What does the black hole weigh? Use $M = 4Rv^2/G$, with $1/G = 1.13\\times10^{-3}$ Suns per AU (km/s)².`,
    parts: [
      num('R', ($) => 173.1 * $.lag, 'AU', { label: 'clouds at', traps: [[($) => $.lag / 173, 'Multiply: 173 AU for each day.']] }),
      num('M', ($) => 4 * 173.1 * $.lag * $.v ** 2 * 1.127e-3, 'Suns', { label: 'mass', tol: 0.03, traps: [[($) => 4 * 173.1 * $.lag * $.v * 1.127e-3, 'The speed is squared.'], [($) => 173.1 * $.lag * $.v ** 2 * 1.127e-3, 'You left out the 4 for the shape of the swarm.']] }),
    ],
    hints: ['Distance = light speed × delay.', 'Then put R and v into the rule.'],
    steps: ($) => [String.raw`$R = 173\times${$.lag} = ${n3(173.1 * $.lag)}$ AU`, String.raw`$M = 4\times${n3(173.1 * $.lag)}\times${$.v}^2\times1.13\times10^{-3} = ${n3(4 * 173.1 * $.lag * $.v ** 2 * 1.127e-3)}$ Suns`],
    sim: { scenario: 'seyfert', setup(s, $) { s.lag = $.lag; s.v = $.v; }, read: (c) => ({ R: c.R, M: c.M }) },
    variety: 'From holes like our own to some that are a thousand times heavier.',
    second: ($) => { const c = echo({ lag: $.lag, v: $.v }); const R = (299792.458 * 86400 * $.lag) / 1.495978707e8; return { R, M: (4 * R ** 3) / c.lap ** 2 }; },
  }),
  base('18', '7.5', 'echo', {
    title: 'What the echo needs', kind: 'conceptual', level: 2,
    text: () => 'You want to weigh a black hole by its echo. The galaxy’s center shines with perfectly steady light for the whole year you watch. What can you learn?',
    parts: [pick('a', 'you learn', [
      ['none', 'The speed of the clouds, but not their distance, so no mass', 'With no flicker there is nothing to time.'],
      ['all', 'The mass, since the width of the lines gives the speed', 'You need the size as well: M goes as Rv².'],
      ['size', 'The distance of the clouds, but not their speed', 'The speed is the easy part. It shows in the width of the lines.'],
      ['zero', 'That there is no black hole', 'A steady stream gives steady light.'],
    ], 'none')],
    hints: ['Which two things go into M = 4Rv²/G?', 'How do you get each of them?'],
    steps: () => ['The lines’ width gives v at once. The distance R comes only from a delay, and a delay needs a change you can recognize twice.'],
  }),
  base('19', '7.5', 'echo', {
    title: 'The hole in the bulge', level: 2,
    vars: { s: range(100, 350, 50, 'km/s') }, at: { s: 250 },
    variety: 'From a small bulge to a giant elliptical.',
    text: (T) => `The stars in a galaxy’s bulge have a spread of speeds of ${T.s} km/s. Use $M = 3.1\\times10^8(\\sigma/200)^4$ Suns. How heavy is its black hole likely to be? How much light could it give at its limit? ${LIMSAY}`,
    parts: [
      num('M', ($) => 3.1e8 * ($.s / 200) ** 4, 'Suns', { label: 'black hole', tol: 0.03, traps: [[($) => 3.1e8 * ($.s / 200) ** 2, 'The power is four.']] }),
      num('L', ($) => LIM * 3.1e8 * ($.s / 200) ** 4, 'Suns', { label: 'most light', tol: 0.03, traps: [[($) => (3.1e8 * ($.s / 200) ** 4) / LIM, 'Multiply the mass by the limit for one Sun.']] }),
    ],
    hints: ['Divide the spread by 200 and raise it to the fourth power.', 'The limit goes in step with the mass.'],
    steps: ($) => { const M = 3.1e8 * ($.s / 200) ** 4; return [String.raw`$3.1\times10^8\times${n3($.s / 200)}^4 = ${n3(M)}$ Suns`, String.raw`$3.28\times10^4\times${n3(M)} = ${n3(LIM * M)}$ Suns of light`]; },
    second: ($) => { const M = fromSpread($.s); return { M, L: M * LIMIT_SUNS * (LIM / LIMIT_SUNS) }; },
  }),
  base('20', '7.5', 'limit', {
    title: 'If ours woke up', level: 3,
    vars: { f: choice([0.001, '0.1'], [0.01, '1'], [0.1, '10'], [1, '100']) }, at: { f: 0.01 },
    variety: 'Even a small meal would change the sky.',
    text: (T) => `Gas falls into the black hole at our center, 4.3 million Suns, until it shines at ${T.f}% of its limit. ${LIMSAY} ${SUNSAY} What would its magnitude be at 10 pc? It is 8200 pc away. What magnitude would it have in our sky with no dust in the way? Venus reaches −4.9. Would it outshine Venus?`,
    parts: [
      num('M', ($) => 4.8 - 2.5 * log10($.f * LIM * 4.3e6), '', { label: 'M', tol: 0.01, traps: [[($) => 4.8 + 2.5 * log10($.f * LIM * 4.3e6), 'More light means a smaller number.']] }),
      num('m', ($) => 4.8 - 2.5 * log10($.f * LIM * 4.3e6) + 5 * log10(820), '', { label: 'in our sky', tol: 0.03, traps: [[($) => 4.8 - 2.5 * log10($.f * LIM * 4.3e6) - 5 * log10(820), 'Farther means fainter, which is a larger number.']] }),
      pick('c', 'brighter than Venus', [['yes', 'Yes', 'Its number is below −4.9.'], ['no', 'No', 'Its number is above −4.9.']], ($) => (4.8 - 2.5 * log10($.f * LIM * 4.3e6) + 5 * log10(820) < -4.9 ? 'yes' : 'no')),
    ],
    hints: ['Light first: share × 3.28 × 10⁴ × mass.', 'm = M + 5 log₁₀(d/10 pc).'],
    steps: ($) => { const L = $.f * LIM * 4.3e6; const M = 4.8 - 2.5 * log10(L); return [String.raw`$L = ${n3(L)}$ Suns`, String.raw`$M = 4.8-2.5\log_{10}L = ${n3(M)}$`, String.raw`$m = ${n3(M)}+5\log_{10}820 = ${n3(M + 5 * log10(820))}$`, 'In truth the dust on the way takes 30 magnitudes of visible light.']; },
    second: ($) => { const L = $.f * LIMIT_SUNS * 4.3e6 * (LIM / LIMIT_SUNS); return { M: 4.8 - 5 * log10(sqrt(L)), m: 4.8 - 2.5 * log10(L / 820 ** 2) }; },
  }),
  base('21', '7.5', 'feed', {
    title: 'Where have the quasars gone?', kind: 'conceptual',
    vars: { ask: choice(['gone', 'Quasars were most common some 10 billion years ago and are rare today. What became of them?'], ['view', 'One active galaxy shows two jets and two lobes but hardly any light from its center. Another shows a blinding point that flickers, and no lobes to the side. How can both hold the same engine?']) }, at: { ask: 'gone' },
    text: (T) => T.ask,
    parts: [pick('a', 'the answer', ($) => ($.ask === 'gone' ? [
      ['gone', 'Their black holes are still there, in quiet galaxies, with little to eat', 'Long ago there was more loose gas and there were more mergers.'],
      ['dead', 'The black holes have faded away', 'Black holes this heavy do not go away.'],
      ['left', 'They have moved too far away for us to see', 'We do see the far ones, as they were long ago. Near us, and so lately, there are hardly any.'],
      ['burst', 'They blew up and left nothing', 'A galaxy’s black hole does not blow up. It runs out of gas.'],
    ] : [
      ['view', 'We see the first from the side and look down the jet of the second', 'From the side, dust hides the center. Down the jet, its beamed light drowns the rest.'],
      ['age', 'The first has burned out and the second is new', 'The jets and lobes of the first are still being fed.'],
      ['mass', 'The second has a far heavier black hole', 'The mass sets the most light. It does not hide a center or make lobes vanish.'],
      ['far', 'The second is much closer to us', 'Being close makes all of it brighter, the lobes too.'],
    ]), ($) => $.ask)],
    hints: [(T, $) => ($.ask === 'gone' ? 'What does a black hole need in order to shine?' : 'Think of a flashlight: seen from the side, and seen head-on.'), (T, $) => ($.ask === 'gone' ? 'Can a black hole this heavy go away?' : 'What lies round the center, and what comes out of it?')],
    steps: ($) => [$.ask === 'gone' ? 'The engine needs fuel. The holes remain, and we find them by the motion of stars near them. Our own is one.' : 'A jet beams its light forward. Your angle to it decides whether you call the thing a radio galaxy, a quasar or a blazar.'],
  }),
];
