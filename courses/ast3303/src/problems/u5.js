/** Unit 5 bank: kinds of galaxies. `second` finds each number another way. */
import { below, cepheid, cepheidMag, fromSpin, magnitude, power, reach, width } from '@flux/subjects/physics/galaxy-kinds.js';
import { bisect, simpson } from '@flux/subjects/physics/galaxy-units.js';
import { choice, inUnit, n3, num, pick, range } from './kit.js';

const base = inUnit('u5');
const { sqrt, sin, cos, acos, exp, log, log10, PI, abs } = Math;
const RAD = PI / 180;
const TFSAY = 'Use $L = 2\\times10^{10}(V/200)^4$ Suns.';
const SUNSAY = 'The Sun would have magnitude 4.8 at 10 pc.';
const CEP = 'Use $M = -4.0-2.4(\\log_{10}P-1)$.';
const tf = (V) => 2e10 * (V / 200) ** 4;
const away = (m, M) => 10 ** ((m - M + 5) / 5);

export const U5 = [
  base('1', '5.1', 'sort', {
    title: 'Name that galaxy', kind: 'conceptual', level: 1,
    vars: { what: choice(['E', 'It is smooth and oval, yellow all over, with no dust lanes and no sign of new stars'], ['Sc', 'It has a tiny bulge, wide open blue arms and many pink clouds'], ['Sa', 'It has a large bright bulge and smooth arms wound close about it'], ['SB', 'A straight bar of old stars crosses the middle, and an arm starts from each end'], ['Irr', 'It is small, blue and lumpy, with no center you can point to']) }, at: { what: 'Sc' },
    text: (T) => `You look at a picture of a galaxy. ${T.what}. Which type is it?`,
    parts: [pick('a', 'type', [
      ['E', 'Elliptical', 'Smooth and oval, with little gas.'],
      ['Sa', 'Sa spiral', 'A large bulge and tight arms.'],
      ['Sc', 'Sc spiral', 'A small bulge and open arms.'],
      ['SB', 'Barred spiral', 'The arms start at the ends of a bar.'],
      ['Irr', 'Irregular', 'No clear shape.'],
    ], ($) => $.what)],
    hints: ['Look for arms first, then a bar, then the size of the bulge.', 'Pink clouds are gas lit by hot young stars.'],
    steps: ($) => [{ E: 'No arms, no gas, old stars: an elliptical.', Sc: 'Small bulge and open arms full of new stars: Sc.', Sa: 'Large bulge and tight, smooth arms: Sa.', SB: 'Arms from the ends of a bar: a barred spiral.', Irr: 'No center and no order: irregular.' }[$.what]],
  }),
  base('2', '5.1', 'sort', {
    title: 'How oval?', level: 1,
    vars: { a: choice([60, '60'], [90, '90'], [120, '120'], [150, '150']), q: choice([0.9, 'a'], [0.8, 'b'], [0.6, 'c'], [0.5, 'd']) }, derive: ($) => ({ b: $.a * $.q }), at: { a: 90, q: 0.6 },
    text: (T, $) => `An elliptical galaxy measures ${$.a}″ by ${n3($.b)}″ on the sky. What number goes after the E? Could it be longer in truth than it looks?`,
    parts: [
      num('n', ($) => 10 * (1 - $.q), '', { label: 'E', traps: [[($) => 10 * $.q, 'That is ten times b/a. Take it from ten.'], [($) => 10 * (1 / $.q - 1), 'Divide the short side by the long side.']] }),
      pick('c', 'longer in truth', [['yes', 'Yes, if we see it partly end on', 'A cigar seen end on looks round.'], ['no', 'No, the picture shows its true shape', 'A picture shows only how it looks from here.']], 'yes'),
    ],
    hints: ['n = 10(1 − b/a), with b the short side.', 'Hold a pencil in front of your eye and turn it.'],
    steps: ($) => [String.raw`$b/a = ${n3($.b)}/${$.a} = ${n3($.q)}$`, String.raw`$10(1-${n3($.q)}) = ${n3(10 * (1 - $.q))}$`, 'The type tells how the galaxy looks from here, not its true shape.'],
    second: ($) => ({ n: (10 * ($.a - $.b)) / $.a }),
  }),
  base('3', '5.1', 'sort', {
    title: 'Colors change', kind: 'conceptual', level: 2,
    text: () => 'A blue spiral falls into a crowd of galaxies and loses all its cold gas. It keeps its stars. How will its color change over the next few billion years?',
    parts: [pick('a', 'the color', [
      ['red', 'It turns yellow, then red', 'The blue stars die in some tens of millions of years, and no new ones are born.'],
      ['blue', 'It turns bluer, as the dust is gone too', 'Losing dust helps a little at first. Soon the blue stars are dead.'],
      ['same', 'It stays blue, since its stars are all still there', 'Blue stars burn out fast. They last only if more keep being made.'],
      ['dark', 'It goes dark at once', 'Small stars shine for many billions of years.'],
    ], 'red')],
    hints: ['Which stars make a galaxy blue?', 'How long do those stars live?'],
    steps: () => ['Blue light comes from hot, short-lived stars. With no gas there are no new ones. What stays is the light of small, cool stars and red giants.', 'That is how an S0 galaxy can come about: a disc with no arms and no young stars.'],
  }),
  base('4', '5.1', 'sort', {
    title: 'How long can it go on?', level: 2,
    variety: 'Some galaxies have gas to last and some do not.',
    vars: { g: choice([3e9, '3'], [6e9, '6'], [9e9, '9'], [20e9, '20']), s: choice([2, '2'], [3, '3'], [10, '10'], [100, '100']) }, at: { g: 9e9, s: 3 },
    text: (T) => `A spiral holds ${T.g} billion Suns of cold gas. It turns ${T.s} Suns of gas into stars each year. If nothing else came in or out, how many years would the gas last? The galaxy is ten billion years old. What does that suggest?`,
    valid: ($) => abs($.g / $.s / 1e10 - 1) > 0.15,
    parts: [
      num('m', ($) => $.g / $.s, 'years', { label: 'the gas lasts', traps: [[($) => $.g * $.s, 'Divide the gas by the rate.']] }),
      num('t', ($) => $.g / $.s / 1e9, 'billion years', { label: 'that is', traps: [[($) => $.g / $.s / 1e6, 'That is in millions. A billion is 10⁹.']] }),
      pick('c', 'this suggests', [['new', 'New gas must fall in, or the rate was lower before, or this is a short burst', 'Without that, the gas would be long gone.'], ['ok', 'It has enough gas to keep this up for its whole age', 'Compare the two times.']], ($) => ($.g / $.s < 1e10 ? 'new' : 'ok')),
    ],
    hints: ['Time = amount ÷ rate.', 'Compare it with ten billion years.'],
    steps: ($) => [String.raw`$${n3($.g)}/${$.s} = ${n3($.g / $.s)}$ years`, $.g / $.s < 1e10 ? 'That is less than its age. It cannot have gone on like this with this gas alone.' : 'That is longer than its age.'],
    second: ($) => { let left = $.g; let t = 0; const h = $.g / $.s / 1000; while (left > $.g * 1e-9) { left -= $.s * h; t += h; } return { m: t, t: t / 1e9 }; },
  }),
  base('5', '5.2', 'profile', {
    title: 'What the ring holds', level: 2, lab: 'light',
    vars: { k: choice([0.5, 'half'], [1.5, 'one and a half times'], [2.5, 'two and a half times'], [3, 'three times']), Re: range(3, 8, 1, 'kpc') }, at: { k: 1.5, Re: 4 },
    text: (T) => `A spiral’s light falls off as $e^{-R/h}$. Its half-light radius is ${T.Re} kpc, which is 1.68h. You measure its light inside a ring ${T.k} that wide. What percent of the light do you catch? By how many magnitudes do you make the galaxy too faint?`,
    parts: [
      num('f', ($) => 100 * (1 - (1 + 1.678 * $.k) * exp(-1.678 * $.k)), 'percent', { label: 'you catch', tol: 0.03, traps: [[($) => 100 * (1 - exp(-1.678 * $.k)), 'That forgets that wider rings have more area. Use 1 − (1 + x)e^(−x).'], [($) => 100 * (1 - (1 + $.k) * exp(-$.k)), 'x counts scale lengths h, not half-light radii.']] }),
      num('m', ($) => -2.5 * log10(1 - (1 + 1.678 * $.k) * exp(-1.678 * $.k)), 'magnitudes', { label: 'too faint by', tol: 0.04 }),
    ],
    hints: ['Find x = R/h first. R is some number of 1.68h.', 'f = 1 − (1 + x)e^(−x), and magnitudes are −2.5 log₁₀ f.'],
    steps: ($) => { const x = 1.678 * $.k; const f = 1 - (1 + x) * exp(-x); return [String.raw`$x = ${$.k}\times1.68 = ${n3(x)}$`, String.raw`$f = 1-${n3(1 + x)}\,e^{-${n3(x)}} = ${n3(f)}$`, String.raw`$-2.5\log_{10}${n3(f)} = ${n3(-2.5 * log10(f))}$`, 'The size of the galaxy did not matter. Only the ratio did.']; },
    sim: { scenario: 'disc', setup(s, $) { s.Re = $.Re; s.r = $.k * $.Re; s.n = 1; }, read: (c) => ({ f: 100 * c.share, m: c.dim }) },
    variety: 'Small rings miss most of the light. Large ones still miss some.',
    second: ($) => { const f = simpson((t) => t * exp(-t), 0, 1.678 * $.k, 400); return { f: 100 * f, m: -2.5 * log10(f) }; },
  }),
  base('6', '5.2', 'profile', {
    title: 'Measure a disc', level: 3,
    vars: { dR: range(3, 12, 3, 'kpc'), dm: choice([1, '1.0'], [1.5, '1.5'], [2, '2.0'], [2.5, '2.5']) }, at: { dR: 9, dm: 2 },
    text: (T) => `Each patch of a spiral’s disc gets fainter by ${T.dm} magnitudes as you go ${T.dR} kpc outward. The brightness falls as $e^{-R/h}$. How long is h? The half-light radius is 1.68h. How large is it?`,
    parts: [
      num('h', ($) => $.dR / (0.921 * $.dm), 'kpc', { label: 'h', traps: [[($) => $.dR / $.dm, 'That is the step for one magnitude. In one h the light falls by e, which is 1.086 magnitudes.'], [($) => $.dR * 0.921 * $.dm, 'Divide: a faster fade means a shorter h.']] }),
      num('r', ($) => (1.678 * $.dR) / (0.921 * $.dm), 'kpc', { label: 'half-light radius', traps: [[($) => $.dR / (0.921 * $.dm) / 1.678, 'The half-light radius is longer than h.']] }),
    ],
    hints: ['Dropping by a factor e is 2.5 log₁₀(e) = 1.086 magnitudes.', 'How many of those fit into the change you see?'],
    steps: ($) => [String.raw`$${$.dm}/1.086 = ${n3($.dm / 1.0857)}$ steps of $h$ in ${$.dR} kpc`, String.raw`$h = ${$.dR}/${n3($.dm / 1.0857)} = ${n3($.dR / (0.921 * $.dm))}$ kpc`, String.raw`$R_e = 1.68\times${n3($.dR / (0.921 * $.dm))} = ${n3((1.678 * $.dR) / (0.921 * $.dm))}$ kpc`],
    second: ($) => { const h = $.dR / log(10 ** ($.dm / 2.5)); return { h, r: h * bisect((x) => below(2, x) - 0.5, 0.1, 9, 80) }; },
  }),
  base('7', '5.2', 'profile', {
    title: 'Where does a galaxy end?', kind: 'conceptual',
    text: () => 'One team says a galaxy is 30 kpc across. Another, with a better telescope, says 50 kpc. Both measured with care. What went wrong?',
    parts: [pick('a', 'the reason', [
      ['edge', 'Nothing. A galaxy fades with no edge, and the better telescope saw fainter light', 'So astronomers give a half-light radius, or the radius at a set faintness.'],
      ['grow', 'The galaxy grew between the two measurements', 'A galaxy does not change in a human lifetime.'],
      ['near', 'The second team was closer', 'Both are on Earth, millions of parsecs away.'],
      ['error', 'One of them must have used the wrong distance', 'That could happen. But two careful teams differ even with the same distance.'],
    ], 'edge')],
    hints: ['Think of the formula for the light. Does it ever reach zero?', 'What does a better telescope show?'],
    steps: () => ['The light fades smoothly and never stops. The edge you see is where your telescope gives up. Say which faintness you stopped at, or use the circle with half the light.'],
  }),
  base('8', '5.2', 'profile', {
    title: 'A computer sorts', level: 2,
    variety: 'The sorter sees a disc, a mixture or an elliptical.',
    vars: { a: range(1, 3, 0.5, 'kpc'), k: choice([3.6, 'a'], [4, 'b'], [6, 'c'], [10, 'd'], [11, 'e']) }, derive: ($) => ({ b: $.a * $.k }), at: { a: 2, k: 6 },
    valid: ($) => $.k !== 6 || $.a === 2,
    text: (T, $) => `In one galaxy 20% of the light lies within ${T.a} kpc and 80% within ${n3($.b)} kpc. Work out $C = 5\\log_{10}(R_{80}/R_{20})$. A pure disc gives 2.8 and a large elliptical 5.3. What does this one look like?`,
    parts: [
      num('C', ($) => 5 * log10($.k), '', { label: 'C', traps: [[($) => 2.5 * log10($.k), 'The factor is 5 here: these are sizes, not light.'], [($) => 5 * log($.k), 'Use the logarithm to base 10.']] }),
      pick('t', 'most like', [['disc', 'A disc', 'Its C is close to 2.8.'], ['mix', 'A disc with a large bulge', 'Its C lies halfway between the two.'], ['ell', 'An elliptical', 'Its C is close to 5.3.']], ($) => ($.k < 5 ? 'disc' : $.k < 8 ? 'mix' : 'ell')),
    ],
    hints: ['Take the ratio of the radii first.', 'Compare C with 2.8 and 5.3.'],
    steps: ($) => [String.raw`$${n3($.b)}/${$.a} = ${n3($.k)}$`, String.raw`$C = 5\log_{10}${n3($.k)} = ${n3(5 * log10($.k))}$`],
    second: ($) => ({ C: (5 * (log($.b) - log($.a))) / log(10) }),
  }),
  base('9', '5.3', 'tully', {
    title: 'Undo the tilt', level: 2,
    vars: { q: choice([0.34, '0.34'], [0.5, '0.50'], [0.64, '0.64'], [0.77, '0.77']), W: range(200, 360, 20, 'km/s') }, at: { q: 0.64, W: 300 },
    valid: ($) => { const V = $.W / 2 / sqrt(1 - $.q ** 2); return V > 100 && V < 300; },
    text: (T) => `A spiral galaxy’s short side is ${T.q} of its long side. Its 21 cm line is ${T.W} km/s wide. How far is it tilted from face on? How fast does the disc turn? How many Suns of light does it give off? ${TFSAY}`,
    parts: [
      num('i', ($) => acos($.q) / RAD, 'degrees', { label: 'tilt', traps: [[($) => 90 - acos($.q) / RAD, 'That is the tilt from edge on.']] }),
      num('V', ($) => $.W / 2 / sin(acos($.q)), 'km/s', { label: 'speed', traps: [[($) => $.W / sin(acos($.q)), 'The width covers both sides. Take half.'], [($) => $.W / 2, 'Only part of the motion is along our line. Divide by sin i.']] }),
      num('L', ($) => tf($.W / 2 / sin(acos($.q))), 'Suns', { label: 'light', tol: 0.05, traps: [[($) => tf($.W / 2), 'Correct for the tilt first.']] }),
    ],
    hints: ['cos i = short ÷ long.', 'W = 2V sin i.', 'The fourth power comes last.'],
    steps: ($) => { const i = acos($.q); const V = $.W / 2 / sin(i); return [String.raw`$\cos i = ${$.q}$, so $i = ${n3(i / RAD)}^\circ$`, String.raw`$V = ${$.W}/(2\times${n3(sin(i))}) = ${n3(V)}$ km/s`, String.raw`$L = 2\times10^{10}\times(${n3(V / 200)})^4 = ${n3(tf(V))}$ Suns`]; },
    variety: 'Round-looking galaxies need the largest correction.',
    second: ($) => { const s = sqrt(1 - $.q * $.q); const V = bisect((v) => 2 * v * s - $.W, 1, 2000, 80); return { i: (Math.atan2(s, $.q) * 180) / PI, V, L: fromSpin(V) }; },
  }),
  base('10', '5.3', 'tully', {
    title: 'How far is the spiral?', level: 3,
    vars: { i: choice([40, '40'], [50, '50'], [60, '60'], [70, '70']), W: range(240, 440, 40, 'km/s'), m: range(9, 14, 1) }, at: { i: 50, W: 360, m: 12 },
    text: (T) => `A spiral is tilted ${T.i}° from face on. Its 21 cm line is ${T.W} km/s wide, and it looks as bright as magnitude ${T.m}. How fast does it turn? What is its magnitude at 10 pc? How far is it, in millions of parsecs? ${TFSAY} ${SUNSAY}`,
    parts: [
      num('V', ($) => $.W / 2 / sin($.i * RAD), 'km/s', { label: 'speed', traps: [[($) => $.W / sin($.i * RAD), 'The width covers both sides. Take half.']] }),
      num('M', ($) => 4.8 - 2.5 * log10(tf($.W / 2 / sin($.i * RAD))), '', { label: 'M', tol: 0.01, traps: [[($) => 4.8 + 2.5 * log10(tf($.W / 2 / sin($.i * RAD))), 'More light means a smaller magnitude. The sign is minus.']] }),
      num('d', ($) => away($.m, 4.8 - 2.5 * log10(tf($.W / 2 / sin($.i * RAD)))) / 1e6, 'million pc', { label: 'distance', tol: 0.05, traps: [[($) => away($.m, 4.8 - 2.5 * log10(tf($.W / 2))) / 1e6, 'You left out the tilt.']] }),
    ],
    hints: ['V = W/(2 sin i), then L.', 'M = 4.8 − 2.5 log₁₀ L.', 'd = 10^((m − M + 5)/5).'],
    steps: ($) => { const V = $.W / 2 / sin($.i * RAD); const M = 4.8 - 2.5 * log10(tf(V)); return [String.raw`$V = ${$.W}/(2\sin${$.i}^\circ) = ${n3(V)}$ km/s`, String.raw`$L = ${n3(tf(V))}$ Suns, so $M = 4.8-2.5\log_{10}L = ${n3(M)}$`, String.raw`$d = 10^{(${$.m}+${n3(-M)}+5)/5} = ${n3(away($.m, M))}$ pc`]; },
    second: ($) => { const V = $.W / 2 / cos((90 - $.i) * RAD); const L = fromSpin(V); return { V, M: magnitude(L), d: 10 ** bisect((lD) => width({ V, i: $.i, logD: lD }).m - $.m, -2, 5, 80) }; },
  }),
  base('11', '5.3', 'tully', {
    title: 'What the width hides', kind: 'conceptual', level: 2,
    text: () => 'A perfectly round-looking spiral with fine open arms gives a 21 cm line only 30 km/s wide. Your friend says it hardly turns. What do you say?',
    parts: [pick('a', 'you say', [
      ['face', 'We see it face on, so its motion is across our line of sight', 'Only motion toward us or away shifts the line.'],
      ['slow', 'Your friend is right: a narrow line means a slow disc', 'With no spin, a disc would fall in on itself. Arms and a flat disc mean spin.'],
      ['gas', 'It has too little gas to make a wide line', 'Less gas makes a weaker line, not a narrower one.'],
      ['far', 'It is so far away that the line has shrunk', 'Distance makes the line weaker. Its width in km/s stays.'],
    ], 'face')],
    hints: ['What shape does a disc have on the sky when i = 0?', 'W = 2V sin i.'],
    steps: () => ['A round outline means the tilt is near zero, so sin i is near zero. The disc may turn at 200 km/s and hardly show it.'],
  }),
  base('12', '5.3', 'tully', {
    title: 'The price of forgetting', level: 3,
    vars: { i: choice([30, '30'], [40, '40'], [50, '50'], [60, '60'], [70, '70']) }, at: { i: 40 },
    variety: 'The closer to face on, the worse the mistake.',
    text: (T) => `An astronomer uses $L\\propto V^4$ on a spiral tilted ${T.i}° from face on, but forgets the tilt and takes V as half the line’s width. Their distance is some fraction of the true one. What fraction? Did they put the galaxy too close or too far?`,
    parts: [
      num('x', ($) => sin($.i * RAD) ** 2, '', { label: 'their distance ÷ true', traps: [[($) => sin($.i * RAD) ** 4, 'That is the ratio of the light. Distance goes as its square root.'], [($) => sin($.i * RAD), 'That is the ratio of the speeds. Light goes as V⁴, distance as √L.']] }),
      pick('c', 'the galaxy was put', [['close', 'Too close', 'They thought it was weaker than it is.'], ['far', 'Too far', 'They thought it was weaker than it is. A weak galaxy must be near to look this bright.']], 'close'),
    ],
    hints: ['Their speed is V sin i.', 'Light goes as V⁴. At a fixed brightness, distance goes as √L.'],
    steps: ($) => [String.raw`Their speed is $\sin${$.i}^\circ = ${n3(sin($.i * RAD))}$ of the true one.`, String.raw`Their light is $${n3(sin($.i * RAD))}^4 = ${n3(sin($.i * RAD) ** 4)}$ of the true light.`, String.raw`Distance goes as the root: $${n3(sin($.i * RAD) ** 2)}$.`],
    second: ($) => { const c = width({ V: 200, i: $.i, logD: 1 }); return { x: c.wrong / 10 }; },
  }),
  base('13', '5.3', 'tully', {
    title: 'An elliptical’s blur', level: 2,
    vars: { s: range(160, 320, 20, 'km/s'), m: range(9, 13, 1) }, at: { s: 260, m: 11 },
    text: (T) => `The stars of an elliptical galaxy have a spread of speeds of ${T.s} km/s. Use $L = 2\\times10^{10}(\\sigma/200)^4$ Suns. How much light does it give off? It looks like magnitude ${T.m}. ${SUNSAY} How far is it, in millions of parsecs?`,
    parts: [
      num('L', ($) => tf($.s), 'Suns', { label: 'light', tol: 0.03, traps: [[($) => 2e10 * ($.s / 200) ** 2, 'The power is four.'], [($) => 2e10 * ($.s / 200), 'The power is four.']] }),
      num('d', ($) => away($.m, 4.8 - 2.5 * log10(tf($.s))) / 1e6, 'million pc', { label: 'distance', tol: 0.03 }),
    ],
    hints: ['Divide the spread by 200 and raise it to the fourth power.', 'Then M = 4.8 − 2.5 log₁₀ L, and d = 10^((m − M + 5)/5).'],
    steps: ($) => { const L = tf($.s); const M = 4.8 - 2.5 * log10(L); return [String.raw`$L = 2\times10^{10}\times${n3($.s / 200)}^4 = ${n3(L)}$ Suns`, String.raw`$M = ${n3(M)}$`, String.raw`$d = 10^{(${$.m}+${n3(-M)}+5)/5} = ${n3(away($.m, M))}$ pc`]; },
    second: ($) => { const L = fromSpin($.s); return { L, d: 1e-5 * sqrt(L * 10 ** (($.m - 4.8) / 2.5)) }; },
  }),
  base('14', '5.4', 'cepheid', {
    title: 'Read a beating star', level: 2, lab: 'cepheid',
    vars: { P: choice([4, '4'], [8, '8'], [20, '20'], [40, '40'], [60, '60']), m: range(20, 26, 1) }, at: { P: 20, m: 24 },
    text: (T) => `A Cepheid in a nearby galaxy peaks every ${T.P} days. Its average magnitude is ${T.m}. There is no dust in the way. What is its magnitude at 10 pc? How far is it, in millions of parsecs? ${CEP}`,
    parts: [
      num('M', ($) => -4 - 2.4 * (log10($.P) - 1), '', { label: 'M', tol: 0.01, traps: [[($) => -4 - 2.4 * log10($.P), 'Take 1 from log P. The rule is set at ten days.'], [($) => -4 + 2.4 * (log10($.P) - 1), 'Slow ones are more powerful, so M goes down as P goes up.']] }),
      num('d', ($) => away($.m, -4 - 2.4 * (log10($.P) - 1)) / 1e6, 'million pc', { label: 'distance', tol: 0.03, traps: [[($) => away($.m, 4 + 2.4 * (log10($.P) - 1)) / 1e6, 'M is negative, so m − M is larger than m.']] }),
    ],
    hints: ['Take log₁₀ of the period first.', 'd = 10^((m − M + 5)/5) parsecs.'],
    steps: ($) => { const M = -4 - 2.4 * (log10($.P) - 1); return [String.raw`$\log_{10}${$.P} = ${n3(log10($.P))}$, so $M = ${n3(M)}$`, String.raw`$d = 10^{(${$.m}+${n3(-M)}+5)/5} = ${n3(away($.m, M))}$ pc`]; },
    sim: { scenario: 'm100', setup(s, $) { s.logP = log10($.P); s.m = $.m; s.A = 0; }, read: (c) => ({ M: c.M, d: c.mpc }) },
    variety: 'Fast, weak stars and slow, strong ones.',
    second: ($) => { const c = cepheid({ logP: log10($.P), m: $.m, A: 0 }); return { M: magnitude(c.L), d: 1e-5 * sqrt(c.L * 10 ** (($.m - 4.8) / 2.5)) }; },
  }),
  base('15', '5.4', 'cepheid', {
    title: 'The Cepheid rule', kind: 'conceptual', level: 2,
    text: () => 'Henrietta Leavitt found the link between beat and brightness in the Small Magellanic Cloud. She could have used Cepheids scattered over our own Galaxy. Why was the Cloud the better place?',
    parts: [pick('a', 'because', [
      ['same', 'Its stars are all about equally far, so the ones that look brighter are brighter', 'Nobody knew the distance. It was enough that it was the same for all.'],
      ['near', 'It is closer than the stars of our Galaxy', 'It is far outside our Galaxy.'],
      ['known', 'Its distance was already known', 'It was not. That came later.'],
      ['only', 'Our Galaxy has no Cepheids', 'It has thousands. Their distances were hard to measure.'],
    ], 'same')],
    hints: ['Two things set how bright a star looks. Which one did she hold fixed?', 'Think of ships at sea at night, and then of ships all in one harbor.'],
    steps: () => ['How bright a star looks depends on its power and its distance. In the Cloud the distance is nearly the same for all. So the pattern in power shows through.'],
  }),
  base('16', '5.4', 'cepheid', {
    title: 'The dust you forgot', level: 2,
    vars: { A: choice([0.3, '0.30'], [0.6, '0.60'], [0.9, '0.90'], [1.5, '1.50']), P: choice([15, '15'], [25, '25'], [40, '40']), m: range(22, 26, 1) }, at: { A: 0.6, P: 40, m: 25 },
    text: (T) => `A Cepheid beats once in ${T.P} days and averages magnitude ${T.m}. You work out a distance with no dust in mind. Then you learn that ${T.A} magnitudes of dust lie in the way. What was your first distance, and what is the right one, in millions of parsecs? ${CEP}`,
    parts: [
      num('x', ($) => away($.m, cepheidMag($.P)) / 1e6, 'million pc', { label: 'first', tol: 0.03 }),
      num('y', ($) => away($.m - $.A, cepheidMag($.P)) / 1e6, 'million pc', { label: 'right', tol: 0.03, traps: [[($) => away($.m + $.A, cepheidMag($.P)) / 1e6, 'Without the dust the star would look brighter, so take A off m.'], [($) => away($.m, cepheidMag($.P)) / 1e6 / 10 ** ($.A / 2.5), 'Light falls as the square of distance. Use 10^(A/5).']] }),
    ],
    hints: ['Without dust the star would have magnitude m − A.', 'The two distances differ by 10^(A/5).'],
    steps: ($) => { const M = cepheidMag($.P); return [String.raw`$M = ${n3(M)}$`, String.raw`First: $10^{(${$.m}+${n3(-M)}+5)/5} = ${n3(away($.m, M))}$ pc`, String.raw`Right: divide by $10^{${$.A}/5} = ${n3(10 ** ($.A / 5))}$, which gives $${n3(away($.m - $.A, M))}$ pc`]; },
    second: ($) => { const c = cepheid({ logP: log10($.P), m: $.m, A: $.A }); return { x: c.clear, y: c.mpc }; },
  }),
  base('17', '5.5', 'ladder', {
    title: 'Climb one step', level: 3,
    vars: { mc: range(21, 25, 0.5), ms: range(7, 10, 0.5), mf: range(15, 19, 1) }, derive: ($) => ({ Ms: $.ms - ($.mc + 4) }), at: { mc: 22, ms: 7, mf: 17 },
    valid: ($) => $.ms - ($.mc + 4) < -18.9 && $.ms - ($.mc + 4) > -19.6,
    text: (T, $) => `A galaxy has a Cepheid with a beat of 10 days, for which $M = -4.0$. It averages magnitude ${T.mc}. How far is the galaxy, in millions of parsecs? Later a type Ia supernova goes off in it and peaks at magnitude ${T.ms}. What is the peak magnitude at 10 pc?`,
    parts: [
      num('d', ($) => away($.mc, -4) / 1e6, 'million pc', { label: 'distance', tol: 0.03, traps: [[($) => away($.mc, 4) / 1e6, 'M is −4.0, so m − M is m + 4.']] }),
      num('M', ($) => $.ms - ($.mc + 4), '', { label: 'M at the peak', tol: 0.01, traps: [[($) => $.ms + ($.mc + 4), 'Take m − M away from the supernova’s magnitude.']] }),
    ],
    hints: ['The galaxy’s m − M is the same for the Cepheid and the supernova.', 'So you can find the second answer with no distance at all.'],
    steps: ($) => [String.raw`$m-M = ${$.mc}+4.0 = ${$.mc + 4}$`, String.raw`$d = 10^{${$.mc + 9}/5} = ${n3(away($.mc, -4))}$ pc`, String.raw`Supernova: $M = ${$.ms}-${$.mc + 4} = ${$.ms - $.mc - 4}$`, 'Now you can use such supernovae in galaxies too far away for Cepheids.'],
    second: ($) => { const d = 10 * sqrt(power(-4) * 10 ** (($.mc - 4.8) / 2.5)); return { d: d / 1e6, M: $.ms - 5 * log10(d / 10) }; },
  }),
  base('18', '5.5', 'ladder', {
    title: 'An exploding star far away', level: 2,
    vars: { m: range(13, 19, 1) }, at: { m: 16 },
    variety: 'Each step takes you to light from a different age of Earth.',
    text: (T) => `A type Ia supernova peaks at magnitude ${T.m} in a faint galaxy. Take $M = -19.3$ and no dust, and leave out the growth of space. How far is the galaxy, in millions of parsecs? How many million years has the light traveled? One parsec is 3.26 light-years.`,
    parts: [
      num('d', ($) => away($.m, -19.3) / 1e6, 'million pc', { label: 'distance', tol: 0.03, traps: [[($) => 10 ** (($.m + 19.3) / 5) / 1e6, 'Add 5 before you divide: M is set at 10 pc.']] }),
      num('t', ($) => (3.26 * away($.m, -19.3)) / 1e6, 'million years', { label: 'light took', tol: 0.03, traps: [[($) => away($.m, -19.3) / 1e6 / 3.26, 'A parsec is longer than a light-year. Multiply.']] }),
    ],
    hints: ['d = 10^((m − M + 5)/5).', 'A light-year takes a year.'],
    steps: ($) => { const d = away($.m, -19.3); return [String.raw`$d = 10^{(${$.m}+19.3+5)/5} = ${n3(d)}$ pc`, String.raw`$3.26\times${n3(d)} = ${n3(3.26 * d)}$ light-years`, d > 2e8 ? 'At such distances the growth of space begins to matter a little. That belongs to cosmology.' : 'The star blew up long before there were people.']; },
    second: ($) => { const d = 10 * sqrt(power(-19.3) * 10 ** (($.m - 4.8) / 2.5)); return { d: d / 1e6, t: (d * 3.26) / 1e6 }; },
  }),
  base('19', '5.5', 'ladder', {
    title: 'Pick the right tool', kind: 'conceptual', level: 2,
    vars: { D: choice(['near', 'a star 300 parsecs away'], ['mid', 'a spiral galaxy 10 million parsecs away'], ['far', 'a faint galaxy two billion parsecs away, where a star has now exploded']) }, at: { D: 'mid' },
    text: (T) => `You want the distance to ${T.D}. Which method is the most direct one that can reach it?`,
    parts: [pick('a', 'use', [
      ['near', 'Parallax', 'It needs no knowledge of the star. It reaches a few thousand parsecs.'],
      ['mid', 'Cepheids', 'They can be picked out one by one to some 30 million parsecs.'],
      ['far', 'A type Ia supernova', 'It outshines billions of Suns, so it can be seen nearly across the universe.'],
      ['size', 'How large it looks', 'Stars are points, and galaxies come in all sizes.'],
    ], ($) => $.D)],
    hints: ['Order the methods by how far they reach.', 'Use the lowest step that gets there. Each step up adds its own error.'],
    steps: ($) => [{ near: 'At 300 pc the parallax is 0.0033″. A space telescope measures that easily.', mid: 'Parallax is far too small there. Single Cepheids can still be seen.', far: 'Cepheids are lost at that distance. A supernova is not.' }[$.D]],
  }),
  base('20', '5.5', 'ladder', {
    title: 'A mistake at the bottom', level: 2,
    vars: { e: choice([0.05, '0.05'], [0.1, '0.10'], [0.2, '0.20'], [0.3, '0.30']), D: choice([50, '50'], [100, '100'], [200, '200'], [400, '400']) }, at: { e: 0.2, D: 200 },
    text: (T) => `A new study finds that all Cepheids are ${T.e} magnitudes more powerful than we believed. By what percent do the distances of Cepheids grow? A galaxy’s distance came from a type Ia supernova, and those were set by Cepheids. It was ${T.D} million parsecs. What is it now?`,
    parts: [
      num('x', ($) => 100 * (10 ** ($.e / 5) - 1), 'percent', { label: 'farther by', tol: 0.04, traps: [[($) => 100 * (10 ** ($.e / 2.5) - 1), 'That is the change in power. Distance goes as its root.']] }),
      num('d', ($) => $.D * 10 ** ($.e / 5), 'million pc', { label: 'new distance', tol: 0.005, traps: [[($) => $.D, 'The supernovae were set by Cepheids, so they move as well.'], [($) => $.D / 10 ** ($.e / 5), 'More powerful, yet as faint as before: they are farther.']] }),
    ],
    hints: ['Distance changes by 10^(ΔM/5).', 'Every step above the Cepheids moves by the same share.'],
    steps: ($) => [String.raw`$10^{${$.e}/5} = ${n3(10 ** ($.e / 5))}$`, String.raw`$${$.D}\times${n3(10 ** ($.e / 5))} = ${n3($.D * 10 ** ($.e / 5))}$ million parsecs`],
    second: ($) => { const k = reach(25, -5 - $.e) / reach(25, -5); return { x: 100 * (k - 1), d: $.D * k }; },
  }),
  base('21', '5.3', 'tully', {
    title: 'What the dish will see', level: 3, lab: 'width',
    vars: { V: range(120, 300, 20, 'km/s'), i: choice([30, '30'], [45, '45'], [60, '60'], [65, '65']), D: choice([10, '10'], [30, '30'], [100, '100']) }, at: { V: 160, i: 45, D: 30 },
    text: (T) => `A spiral ${T.D} million parsecs away turns at ${T.V} km/s. It is tilted ${T.i}° from face on. How wide is its 21 cm line? What magnitude does it have as we see it? ${TFSAY} ${SUNSAY}`,
    parts: [
      num('W', ($) => 2 * $.V * sin($.i * RAD), 'km/s', { label: 'line width', traps: [[($) => $.V * sin($.i * RAD), 'One side comes, the other goes. The width is twice that.'], [($) => 2 * $.V, 'Only part of the motion is along our line: times sin i.']] }),
      num('m', ($) => 4.8 - 2.5 * log10(tf($.V)) + 5 * log10($.D * 1e5), '', { label: 'magnitude we see', tol: 0.01, traps: [[($) => 4.8 - 2.5 * log10(tf($.V)), 'That is how bright it would be at 10 pc.']] }),
    ],
    hints: ['W = 2V sin i.', 'The tilt does not change L. Find M, then add 5 log₁₀(d/10 pc).'],
    steps: ($) => { const M = 4.8 - 2.5 * log10(tf($.V)); return [String.raw`$W = 2\times${$.V}\sin${$.i}^\circ = ${n3(2 * $.V * sin($.i * RAD))}$ km/s`, String.raw`$L = ${n3(tf($.V))}$ Suns, so $M = ${n3(M)}$`, String.raw`$m = ${n3(M)}+5\log_{10}(${n3($.D * 1e5)}) = ${n3(M + 5 * log10($.D * 1e5))}$`]; },
    sim: { scenario: 'spiral', setup(s, $) { s.V = $.V; s.i = $.i; s.logD = log10($.D); }, read: (c) => ({ W: c.W, m: c.m }) },
    variety: 'The tilt sets the width, and the distance sets the brightness.',
    second: ($) => { let w = 0; for (let k = 0; k < 720; k++) w = Math.max(w, $.V * sin($.i * RAD) * cos((k * PI) / 360)); return { W: 2 * w, m: bisect((m) => reach(m, magnitude(fromSpin($.V))) - $.D * 1e6, 0, 30, 80) }; },
  }),
];
