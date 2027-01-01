/** Unit 4 bank: how stars end. `second` finds each number another way. */
import { dwarf, escape, escapeByWork, horizon, spun } from '@flux/subjects/physics/remnants.js';
import { ask, choice, inUnit, n3, num, pick, range, say } from './kit.js';

const base = inUnit('u4');
const C = 299792.458;
const G = 6.6743e-11;
const MSUN = 1.98841e30;
const YR = 3.15576e7;
const density = ($) => ($.M * 1.989e30) / ((4 / 3) * Math.PI * ($.R * 1000) ** 3);
/** Angular momentum of a turning ball, by adding up shells. Used to check the spin rule. */
const inertia = (R) => { let s = 0; for (let i = 0; i < 200; i++) s += 3 * ((i + 0.5) / 200) ** 4 * (1 / 200); return (2 / 3) * s * R * R; };

export const U4 = [
  base('1', '8.1', 'degenerate', {
    title: 'Add some mass', kind: 'conceptual',
    vars: { what: choice(['planet', 'a rocky planet'], ['dwarf', 'a white dwarf']) },
    text: (T) => `You pour more matter onto ${T.what}. What happens to its radius?`,
    parts: [pick('a', 'the radius', [
      ['up', 'It grows', 'Rock hardly squeezes, so more rock takes more room. A planet grows.'],
      ['down', 'It shrinks', 'Packed electrons push back harder only when packed tighter. More weight means a smaller star.'],
      ['same', 'It stays the same', 'Both change. They change in opposite ways.'],
    ], ($) => ($.what === 'planet' ? 'up' : 'down'))],
    hints: ['What is holding it up?', 'Try it in the lab with a white dwarf.'],
    steps: ($) => [$.what === 'planet' ? 'Atoms in rock are already touching, and they resist being squeezed. More of them take more room.' : 'Gravity grows with the mass. To match it the electrons must be packed tighter, so the whole star shrinks.'],
  }),
  base('2', '8.1', 'degenerate', {
    title: 'A teaspoon of star',
    vars: { M: range(0.4, 1.2, 0.1, 'Suns'), R: range(5000, 12000, 500, 'km') },
    // Near the size a white dwarf of this mass has.
    valid: ($) => $.M !== 1 && Math.abs($.R / dwarf($).km - 1) < 0.06,
    text: (T) => `A white dwarf has a mass of ${T.M} Suns and a radius of ${T.R} km. The Sun’s mass is 1.989 × $10^{30}$ kg. A teaspoon holds 5 cm³. What is the mass of a teaspoonful, in tonnes?`,
    parts: [num('s', ($) => (density($) * 5e-6) / 1000, 'tonnes', { label: 'a teaspoonful', tol: 0.03, traps: [[($) => density($) * 5e-6, 'That is in kilograms. A tonne is 1000 kg.'], [($) => (density($) * 5e-6) / 1000 / 8, 'Use the radius, not the diameter.']] })],
    hints: ['Density is mass over volume. The volume is 4πR³/3, with R in metres.', 'A teaspoon is 5 × 10⁻⁶ m³.'],
    steps: ($) => [String.raw`$V = \frac{4}{3}\pi(${n3($.R * 1000)})^3 = ${n3((4 / 3) * Math.PI * ($.R * 1000) ** 3)}$ m³`, String.raw`$\rho = ${n3(density($))}$ kg/m³, and $\times5\times10^{-6}$ gives ${n3(density($) * 5e-6)} kg, or ${n3((density($) * 5e-6) / 1000)} tonnes.`],
    // The ball as a pile of thin shells.
    second: ($) => { let v = 0; const R = $.R * 1000; for (let i = 0; i < 4000; i++) v += 4 * Math.PI * (((i + 0.5) / 4000) * R) ** 2 * (R / 4000); return { s: ((($.M * 1.989e30) / v) * 5e-6) / 1000 }; },
  }),
  base('3', '8.1', 'degenerate', {
    title: 'The rule for light ones', level: 2,
    vars: { k: choice([2, 'twice'], [1.5, '1.5 times'], [3, 'three times']) },
    text: (T) => `For light white dwarfs, the radius goes as the mass to the power −1/3. One has ${T.k} the mass of another. What is its radius as a share of the other’s?`,
    parts: [num('r', ($) => $.k ** (-1 / 3), '', { label: 'ratio of radii', traps: [[($) => $.k ** (1 / 3), 'That is a ball of rock. This star shrinks when it is heavier.'], [($) => 1 / $.k, 'Take the cube root as well.']] })],
    hints: ['The heavier one is the smaller one.', 'Take one over the cube root of the mass ratio.'],
    steps: ($) => [String.raw`$${$.k}^{-1/3} = 1/\sqrt[3]{${$.k}} = ${n3($.k ** (-1 / 3))}$`, 'Close to the limit it shrinks faster than this rule says, because its electrons move at close to the speed of light.'],
    // Mass times volume is the same for both.
    second: ($) => { let [lo, hi] = [0.1, 1]; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if ($.k * m ** 3 > 1) hi = m; else lo = m; } return { r: (lo + hi) / 2 }; },
  }),
  base('4', '8.1', 'degenerate', {
    title: 'Which stars become which?', kind: 'conceptual',
    vars: { born: choice(['light', '1 Sun'], ['middle', '5 Suns'], ['heavy', '15 Suns']) },
    derive: ($) => ({ M: { light: 1, middle: 5, heavy: 15 }[$.born] }),
    text: (T) => `A star is born with a mass of ${T.born}. What does it most likely leave behind?`,
    parts: [pick('a', 'what is left', [
      ['wd', 'A white dwarf', 'Stars born under about 8 Suns shed most of their gas. The core that is left is under 1.4 Suns, and electrons can hold it up.'],
      ['ns', 'A neutron star, or perhaps a black hole', 'Stars born above about 8 Suns build a core past the limit, and it collapses.'],
      ['no', 'Nothing at all', 'Some rare explosions leave nothing. Most deaths leave the core.'],
    ], ($) => ($.M < 8 ? 'wd' : 'ns'))],
    hints: ['The limit of 1.4 Suns is for the core at the end, not for the star at the start.', 'A star of 5 Suns loses most of its mass as a giant.'],
    steps: ($) => [$.M < 8 ? 'It swells, blows off its outer layers, and leaves a core under 1.4 Suns: a white dwarf.' : 'Its core fuses all the way to iron, passes the limit and collapses. The rest is thrown out as a supernova.'],
  }),
  base('5', '8.2', 'fuel', {
    title: 'Why it stops at iron', kind: 'conceptual', level: 2,
    text: () => 'A heavy star fuses hydrogen, then helium, then carbon, and on up to iron. Why does iron end it?',
    parts: [pick('a', 'the reason', [
      ['cost', 'Fusing iron takes energy in and gives none out', 'Iron’s nucleus is about the most tightly bound there is. Beyond it, fusion costs energy, so the core has nothing to pay with.'],
      ['hot', 'Iron melts and runs out of the core', 'Everything in the core is already a gas of bare nuclei.'],
      ['rare', 'There is too little iron to matter', 'The iron core grows to more than the Sun’s mass.'],
      ['heavy', 'Gravity cannot squeeze iron', 'It can, and in the end it does.'],
    ], 'cost')],
    hints: ['Each fusion so far has paid for the star’s light.', 'What happens when the next one costs energy?'],
    steps: () => ['With no energy coming in, only electrons hold the core up. When it passes about 1.4 Suns they fail, and it falls in on itself.'],
  }),
  base('6', '8.2', 'spin', {
    title: 'The skater’s trick',
    vars: { P: range(5, 60, 5, 'minutes'), R: choice([3000, '3000'], [4000, '4000'], [5000, '5000']), r: range(10, 14, 1, 'km') },
    text: (T) => `A star’s core of radius ${T.R} km turns once in ${T.P} minutes. It collapses to a radius of ${T.r} km, and keeps its spin. How long is one turn now, in milliseconds?`,
    parts: [num('p', ($) => spun($.P * 60, $.R, $.r) * 1000, 'ms', { label: 'new period', tol: 0.03, traps: [[($) => (($.P * 60 * $.r) / $.R) * 1000, 'The period goes as the radius squared.'], [($) => spun($.P * 60, $.R, $.r), 'That is in seconds.']] })],
    hints: ['A skater who pulls in their arms turns faster.', 'The period goes as the radius squared.'],
    steps: ($) => [String.raw`$\left(\frac{${$.r}}{${$.R}}\right)^2 = ${n3(($.r / $.R) ** 2)}$`, String.raw`$${$.P * 60}\ \text{s}\times${n3(($.r / $.R) ** 2)} = ${n3(spun($.P * 60, $.R, $.r) * 1000)}$ ms. The Crab pulsar turns 30 times a second, once in 33 ms.`],
    second: ($) => ({ p: ($.P * 60 * 1000 * inertia($.r)) / inertia($.R) }),
  }),
  base('7', '8.2', 'escape', {
    title: 'Leaving a neutron star', level: 2, lab: 'squeeze',
    vars: { M: range(1.4, 2, 0.1, 'Suns'), R: range(10, 14, 1, 'km') },
    text: (T) => `A neutron star has a mass of ${T.M} Suns and a radius of ${T.R} km. The Sun’s radius of no return is 2.95 km. What is the escape speed, as a percentage of the speed of light?`,
    parts: [num('v', ($) => 100 * escape($.M, $.R), '%', { label: 'escape speed', tol: 0.02, traps: [[($) => 100 * escape($.M, $.R) ** 2, 'Take the square root.'], [($) => 100 * escape(1, $.R), 'Use this star’s mass. Its radius of no return is larger than the Sun’s.']] })],
    hints: ['Find this mass’s own radius of no return first. It grows in step with the mass.', 'The share of light speed is √(R_S/R).'],
    steps: ($) => [String.raw`$R_S = 2.95\times${$.M} = ${n3(horizon($.M))}$ km`, String.raw`$v/c = \sqrt{${n3(horizon($.M))}/${$.R}} = ${n3(escape($.M, $.R))}$, or ${n3(100 * escape($.M, $.R))}%`],
    sim: { scenario: 'neutron', setup(s, $) { Object.assign(s, { logM: Math.log10($.M), logR: Math.log10($.R) }); }, read: (c) => ({ v: 100 * c.v }) },
    second: ($) => ({ v: 100 * escapeByWork($.M, $.R) }),
  }),
  base('8', '8.3', 'escape', {
    title: 'The radius of no return',
    vars: { hole: choice(['sun', 'the Sun, squeezed'], ['stellar', 'the hole a heavy star leaves'], ['cygnus', 'the hole in Cygnus X-1'], ['centre', 'the hole at the centre of our galaxy']) },
    derive: ($) => ({ sun: { M: 1, say: '1 Sun' }, stellar: { M: 10, say: '10 Suns' }, cygnus: { M: 21, say: '21 Suns' }, centre: { M: 4e6, say: '4 million Suns' } })[$.hole],
    text: (T, $) => `Take ${T.hole}. Its mass is ${$.say}. How large is its radius of no return, in km? G is 6.674 × $10^{-11}$ N·m²/kg², the Sun’s mass is 1.989 × $10^{30}$ kg, and c is 2.998 × $10^{8}$ m/s.`,
    parts: [num('r', ($) => horizon($.M), 'km', { label: 'radius', traps: [[($) => horizon($.M) * 1000, 'That is in metres.'], [($) => horizon($.M) / 2, 'It is 2GM/c². The 2 comes from the energy, ½mv².']] })],
    hints: ['Set the escape speed equal to the speed of light and solve for R.', 'R = 2GM/c². It is 2.95 km for each Sun of mass.'],
    steps: ($) => [String.raw`$R_S = \frac{2GM}{c^2} = 2.95\times${n3($.M)} = ${n3(horizon($.M))}$ km`, ...($.M > 1e6 ? ['That is the one at the centre of our galaxy. It would fit well inside Mercury’s orbit.'] : [])],
    second: ($) => { let [lo, hi] = [1e-3, 1e10]; for (let i = 0; i < 60; i++) { const m = Math.sqrt(lo * hi); if (escapeByWork($.M, m) > 1) lo = m; else hi = m; } return { r: Math.sqrt(lo * hi) }; },
  }),
  base('9', '8.3', 'escape', {
    title: 'Swap the Sun for a black hole', kind: 'conceptual',
    text: () => 'Suppose the Sun turned into a black hole tonight, with the same mass. What would happen to Earth’s orbit?',
    parts: [pick('a', 'Earth', [
      ['same', 'It would stay the same', 'Far away, gravity depends on the mass and the distance. Neither has changed.'],
      ['in', 'Earth would be sucked in', 'A black hole pulls no harder than any other thing of its mass, at the same distance.'],
      ['off', 'Earth would drift away', 'The mass is still there, so the pull is too.'],
    ], 'same')],
    hints: ['Which two things set the pull of gravity on Earth?', 'Has either one changed?'],
    steps: () => ['It would get dark and very cold, and the year would still have 365 days. The strange effects are only close in, within a few times 3 km of the centre.'],
  }),
  base('10', '8.3', 'escape', {
    title: 'Dark companion', kind: 'conceptual', level: 2,
    vars: { star: choice(['yellow', 'yellow'], ['pulsar', 'red'], ['blue', 'blue']) },
    derive: ($) => ({ m: { yellow: 0.6, pulsar: 1.5, blue: 19.5 }[$.star] }),
    text: (T, $) => `A ${T.star} star’s lines swing back and forth, so something unseen orbits it. The swing gives the hidden mass as ${$.m} Suns. It gives off almost no light, and it is tiny. What is it most likely to be?`,
    parts: [pick('a', 'the companion', [
      ['wd', 'A white dwarf', 'Under 1.4 Suns, packed electrons can hold it up. It is hot and small, so it is hard to see beside a bright star.'],
      ['ns', 'A neutron star', 'Past 1.4 Suns electrons fail, and neutrons hold it up. That works to somewhere near 3 Suns.'],
      ['bh', 'A black hole', 'Above about 3 Suns, nothing known can hold it up.'],
    ], ($) => ($.m < 1.4 ? 'wd' : $.m < 3 ? 'ns' : 'bh'))],
    hints: ['What can hold up that much mass?', 'Electrons manage up to 1.4 Suns. Neutrons manage to somewhere near 3.'],
    steps: ($) => [$.m < 1.4 ? 'Below 1.4 Suns, electrons are enough.' : $.m < 3 ? 'Between 1.4 and about 3 Suns, it must be neutrons.' : 'This is Cygnus X-1. The star in Unit 2 swings at 75 km/s because of it.'],
  }),
  base('11', '8.3', 'escape', {
    title: 'The whole story', level: 3,
    vars: { M: range(1.4, 2, 0.1, 'Suns'), R0: choice([3000, '3000'], [5000, '5000'], [6000, '6000']) },
    text: (T) => `The iron core of a dying star has a mass of ${T.M} Suns and a radius of ${T.R0} km. It collapses to a neutron star 12 km in radius. A Sun’s radius of no return is 2.95 km. Find the escape speed before and after, as percentages of light speed. Then find how small the neutron star would have to be to become a black hole.`,
    parts: [
      num('a', ($) => 100 * escape($.M, $.R0), '%', { label: 'before', tol: 0.03, traps: [[($) => 100 * escape($.M, $.R0) ** 2, 'Take the square root.']] }),
      num('b', ($) => 100 * escape($.M, 12), '%', { label: 'after', tol: 0.03, traps: [[($) => 100 * escape($.M, 12) ** 2, 'Take the square root.']] }),
      num('r', ($) => horizon($.M), 'km', { label: 'radius of no return', tol: 0.02 }),
    ],
    hints: ['Start with the last part. R_S is 2.95 km for each Sun of mass.', 'The escape speed as a share of light’s is √(R_S/R).'],
    steps: ($) => { const s = horizon($.M); return [String.raw`$R_S = 2.95\times${$.M} = ${n3(s)}$ km`, String.raw`Before: $\sqrt{${n3(s)}/${$.R0}} = ${n3(escape($.M, $.R0))}$, or ${n3(100 * escape($.M, $.R0))}%`, String.raw`After: $\sqrt{${n3(s)}/12} = ${n3(escape($.M, 12))}$, or ${n3(100 * escape($.M, 12))}%`, String.raw`It stopped at 12 km. At ${n3(s)} km there would be nothing left to see.`]; },
    second: ($) => ({ a: 100 * escapeByWork($.M, $.R0), b: 100 * escapeByWork($.M, 12), r: (2 * 6.6743e-11 * $.M * 1.98841e30) / (C * 1000) ** 2 / 1000 }),
  }),
  base('12', '8.1', 'degenerate', {
    title: 'On the surface of a white dwarf', level: 2,
    vars: { who: choice(['sirius', 'Sirius B'], ['light', 'A light white dwarf'], ['heavy', 'A white dwarf near the limit']) },
    derive: ($) => ({ sirius: { M: 1.02, R: 5640, T: 25000 }, light: { M: 0.5, R: 9600, T: 10000 }, heavy: { M: 1.3, R: 3000, T: 30000 } })[$.who],
    text: (T, $) => `${T.who} has a mass of ${$.M} Suns, a radius of ${say($.R)} km and a surface at ${say($.T)} K. How strong is gravity at its surface, in m/s²? How much light does it give, as a share of the Sun’s? Take G = 6.674 × $10^{-11}$ N·m²/kg². The Sun has 1.988 × $10^{30}$ kg, a radius of 695,700 km and a surface at 5772 K.`,
    parts: [
      ask('g', 'gravity', 'm/s²', ($) => (G * $.M * MSUN) / ($.R * 1000) ** 2, [[($) => (G * $.M * MSUN) / $.R ** 2, 'Put the radius in metres.'], [($) => (G * $.M * MSUN) / ($.R * 1000), 'The radius is squared.']]),
      ask('L', 'light', 'Suns', ($) => ($.R / 695700) ** 2 * ($.T / 5772) ** 4, [[($) => ($.R / 695700) * ($.T / 5772) ** 4, 'Area goes as the radius squared.'], [($) => ($.T / 5772) ** 4, 'Allow for its tiny area as well.']]),
    ],
    hints: ['g = GM/R², with R in metres.', 'L = R²(T/5772)⁴, with R in Suns.'],
    steps: ($) => { const g = (G * $.M * MSUN) / ($.R * 1000) ** 2; return [String.raw`$g=\frac{GM}{R^2}=${n3(g)}$ m/s², about ${say(g / 9.81, 2)} times Earth’s`, String.raw`$L=\left(\frac{${$.R}}{695{,}700}\right)^2\left(\frac{${$.T}}{5772}\right)^4=${n3(($.R / 695700) ** 2 * ($.T / 5772) ** 4)}$ Suns`]; },
    second: ($) => { const v = escape($.M, $.R) * C * 1000; return { g: (v * v) / (2 * $.R * 1000), L: (5.670374e-8 * $.T ** 4 * 4 * Math.PI * ($.R * 1000) ** 2) / 3.828e26 }; },
  }),
  base('13', '8.1', 'degenerate', {
    title: 'How long does it take to cool?', level: 3,
    vars: { ion: choice(['carbon', 'carbon'], ['helium', 'helium'], ['oxygen', 'oxygen']), L: choice([0.01, '0.01'], [0.001, '0.001']) },
    derive: ($) => ({ A: { carbon: 12, helium: 4, oxygen: 16 }[$.ion] }),
    text: (T, $) => `A white dwarf has 0.6 Suns of ${T.ion}. Each nucleus weighs ${$.A} mass units and holds heat of 3kT/2. The inside is at 10 million K. How many joules of heat do the nuclei hold? If it shines with ${T.L} Suns of light, how many millions of years does that last? k = 1.381 × $10^{-23}$ J/K, a mass unit is 1.661 × $10^{-27}$ kg, the Sun has 1.988 × $10^{30}$ kg and gives 3.828 × $10^{26}$ W, and a year is 3.156 × $10^{7}$ s.`,
    parts: [
      ask('E', 'heat in the nuclei', 'J', ($) => ((0.6 * MSUN) / ($.A * 1.66054e-27)) * 1.5 * 1.380649e-23 * 1e7, [[($) => ((0.6 * MSUN) / 1.66054e-27) * 1.5 * 1.380649e-23 * 1e7, 'Each nucleus weighs several mass units. Divide by that.'], [($) => ((0.6 * MSUN) / ($.A * 1.66054e-27)) * 1.380649e-23 * 1e7, 'Each nucleus holds 3kT/2, not kT.']]),
      ask('t', 'time', 'million years', ($) => (((0.6 * MSUN) / ($.A * 1.66054e-27)) * 1.5 * 1.380649e-23 * 1e7) / ($.L * 3.828e26) / YR / 1e6, [[($) => (((0.6 * MSUN) / ($.A * 1.66054e-27)) * 1.5 * 1.380649e-23 * 1e7) / ($.L * 3.828e26) / YR, 'That is in years.']], 0.04),
    ],
    hints: ['Count the nuclei: the mass divided by the mass of one.', 'Heat is the number of nuclei × 3kT/2.', 'Time is heat divided by power.'],
    steps: ($) => { const N = (0.6 * MSUN) / ($.A * 1.66054e-27); const E = N * 1.5 * 1.380649e-23 * 1e7; return [String.raw`Nuclei: $\frac{0.6\times1.988\times10^{30}}{${$.A}\times1.661\times10^{-27}}=${n3(N)}$`, String.raw`$E=\tfrac32NkT=${n3(E)}$ J`, String.raw`$t=\frac{${n3(E)}}{${n3($.L * 3.828e26)}}=${n3(E / ($.L * 3.828e26))}$ s, or ${say(E / ($.L * 3.828e26) / YR / 1e6)} million years`, 'As it fades it spends more slowly, so it lasts for billions of years. The fewer the nuclei, the less heat it holds.']; },
    // In moles: 8.314 J/K each.
    second: ($) => { const mol = (0.6 * MSUN * 1000) / ($.A * 1.0000); const E = mol * 1.5 * 8.314463 * 1e7; return { E, t: E / ($.L * 3.828e26 * YR * 1e6) }; },
  }),
  base('14', '8.2', 'escape', {
    title: 'Where the blast gets its energy', level: 3,
    vars: { end: choice(['ns', 'a neutron star 12 km in radius'], ['big', 'a neutron star 14 km in radius'], ['wd', 'a white dwarf 6000 km in radius']), M: choice([1.4, '1.4'], [1.6, '1.6'], [1.2, '1.2']) },
    valid: ($) => ($.end === 'wd') === ($.M === 1.2),
    derive: ($) => ({ R: { ns: 12, big: 14, wd: 6000 }[$.end] }),
    text: (T, $) => `A core of ${T.M} Suns becomes ${T.end}. ${$.end === 'wd' ? 'Before, it was 60,000 km in radius.' : 'Before, it was 3000 km in radius.'} The energy set free is about GM²/R at the end minus GM²/R at the start. How many joules is that? How many times is it the 1.3 × $10^{44}$ J the Sun gives in its whole life? G = 6.674 × $10^{-11}$ N·m²/kg², and the Sun has 1.988 × $10^{30}$ kg.`,
    parts: [
      ask('E', 'energy set free', 'J', ($) => G * ($.M * MSUN) ** 2 * (1 / ($.R * 1000) - 1 / ($.end === 'wd' ? 6e7 : 3e6)), [[($) => G * ($.M * MSUN) ** 2 * (1 / $.R), 'Put the radii in metres.'], [($) => G * $.M * MSUN * (1 / ($.R * 1000) - 1 / ($.end === 'wd' ? 6e7 : 3e6)), 'The mass is squared.']]),
      ask('x', 'compared with the Sun’s life', 'times', ($) => (G * ($.M * MSUN) ** 2 * (1 / ($.R * 1000) - 1 / ($.end === 'wd' ? 6e7 : 3e6))) / 1.3e44, [[($) => 1.3e44 / (G * ($.M * MSUN) ** 2 * (1 / ($.R * 1000) - 1 / ($.end === 'wd' ? 6e7 : 3e6))), 'That is upside down.']], 0.04),
    ],
    hints: ['Use radii in metres and masses in kilograms.', 'The final size matters far more than the first.'],
    steps: ($) => { const k = G * ($.M * MSUN) ** 2; const E = k * (1 / ($.R * 1000) - 1 / ($.end === 'wd' ? 6e7 : 3e6)); return [String.raw`$GM^2=${n3(k)}$ J·m`, String.raw`$E=${n3(k)}\times\left(\frac{1}{${n3($.R * 1000)}}-\frac{1}{${$.end === 'wd' ? String.raw`6\times10^{7}` : String.raw`3\times10^{6}`}}\right)=${n3(E)}$ J`, String.raw`$${n3(E)}/1.3\times10^{44}=${n3(E / 1.3e44)}$`, $.end === 'wd' ? 'This one happens slowly, and it leaks away as light.' : 'All of this comes out in seconds. Neutrinos carry off about 99% of it. The blast and the light share the rest.']; },
    second: ($) => { const M = $.M * MSUN; let E = 0; const [a, b] = [$.end === 'wd' ? 6e7 : 3e6, $.R * 1000]; const n = 20000; let r = a; const q = (b / a) ** (1 / n); for (let i = 0; i < n; i++) { const r2 = r * q; E += ((G * M * M) / (r * r2)) * (r - r2); r = r2; } return { E, x: E / 1.3e44 }; },
  }),
  base('15', '8.2', 'spin', {
    title: 'Why a pulsar must be a neutron star', level: 2,
    vars: { who: choice(['ns', 'A neutron star'], ['wd', 'A white dwarf'], ['sun', 'The Sun']) },
    derive: ($) => ({ ns: { M: 1.4, R: 12 }, wd: { M: 1, R: 5600 }, sun: { M: 1, R: 695700 } })[$.who],
    text: (T, $) => `${T.who} has a mass of ${$.M === 1 ? '1 Sun' : `${$.M} Suns`} and a radius of ${say($.R, 4)} km. If a star spins too fast, gravity cannot hold its equator on. What is the shortest time it can take for one turn, in seconds? Could it be a star that flashes 30 times a second? G = 6.674 × $10^{-11}$ N·m²/kg², and the Sun has 1.988 × $10^{30}$ kg.`,
    parts: [
      ask('P', 'shortest turn', 's', ($) => 2 * Math.PI * Math.sqrt(($.R * 1000) ** 3 / (G * $.M * MSUN)), [[($) => Math.sqrt(($.R * 1000) ** 3 / (G * $.M * MSUN)), 'A full turn is 2π radians.'], [($) => 2 * Math.PI * Math.sqrt($.R ** 3 / (G * $.M * MSUN)), 'Put the radius in metres.']]),
      pick('a', 'the flashing star', [['yes', 'Yes, it could turn 30 times a second', 'One turn in 0.033 s is slower than the limit, so gravity holds it together.'], ['no', 'No, it would fly apart', 'One turn in 0.033 s is faster than the limit. Gravity cannot hold the equator on.']], ($) => ($.who === 'ns' ? 'yes' : 'no')),
    ],
    hints: ['At the limit, a stone on the equator is in orbit: GM/R² = 4π²R/P².', 'Solve for P. Compare it with 1/30 of a second.'],
    steps: ($) => { const P = 2 * Math.PI * Math.sqrt(($.R * 1000) ** 3 / (G * $.M * MSUN)); return [String.raw`$P=2\pi\sqrt{\frac{R^3}{GM}}=${n3(P)}$ s`, $.who === 'ns' ? 'That is under a thousandth of a second. So 30 turns a second is easy.' : 'That is far longer than 0.033 s. So the Crab’s flashing star cannot be one of these. It must be smaller.']; },
    second: ($) => { let [lo, hi] = [1e-6, 1e7]; const R = $.R * 1000; for (let i = 0; i < 90; i++) { const P = Math.sqrt(lo * hi); if ((2 * Math.PI * R / P) ** 2 / R > (G * $.M * MSUN) / R ** 2) lo = P; else hi = P; } return { P: lo }; },
  }),
  base('16', '8.3', 'escape', {
    title: 'Pulled long', level: 3,
    vars: { hole: choice(['small', 'small'], ['cygnus', 'cygnus'], ['centre', 'centre']) },
    derive: ($) => ({ M: { small: 10, cygnus: 21, centre: 4e6 }[$.hole] }),
    text: (T, $) => `You fall feet first into ${{ small: 'a black hole of 10 Suns', cygnus: 'the black hole in Cygnus X-1, of 21 Suns', centre: 'the black hole at the centre of our galaxy, of 4 million Suns' }[$.hole]}. What is its radius of no return, in km? You are 2 m tall. At that radius, how much stronger is the pull on your feet than on your head, in m/s²? The difference over a height h is 2GMh/r³. Take the Sun’s radius of no return as 2.95 km, its mass as 1.988 × $10^{30}$ kg, and G = 6.674 × $10^{-11}$ N·m²/kg².`,
    parts: [
      ask('r', 'radius of no return', 'km', ($) => horizon($.M), [[($) => horizon($.M) / 2, 'It is 2.95 km for each Sun of mass.'], [($) => horizon(1) * Math.sqrt($.M), 'It grows in step with the mass.']]),
      ask('g', 'difference in pull', 'm/s²', ($) => (4 * G * $.M * MSUN) / (horizon($.M) * 1000) ** 3, [[($) => (4 * G * $.M * MSUN) / (horizon($.M) * 1000) ** 2, 'The distance is cubed here.'], [($) => (2 * G * $.M * MSUN) / (horizon($.M) * 1000) ** 3, 'You are 2 m tall, so h = 2.']], 0.05),
    ],
    hints: ['The radius grows in step with the mass.', 'Put r in metres before you cube it.'],
    steps: ($) => { const r = horizon($.M); const g = (4 * G * $.M * MSUN) / (r * 1000) ** 3; return [String.raw`$R_S=2.95\times${n3($.M)}=${n3(r)}$ km`, String.raw`$\frac{2GMh}{r^3}=\frac{2\times6.674\times10^{-11}\times${n3($.M * MSUN)}\times2}{(${n3(r * 1000)})^3}=${n3(g)}$ m/s²`, $.M > 1000 ? 'You would not feel it. A large hole is gentle at its edge.' : `That is ${say(g / 9.81, 2)} times Earth’s gravity, pulling you apart. A small hole is far harsher at its edge than a large one.`]; },
    second: ($) => { const gm = G * $.M * MSUN; const r = (2 * gm) / (C * 1000) ** 2; const f = (x) => gm / x ** 2; const d = r * 1e-4; return { r: r / 1000, g: (2 * (f(r - d) - f(r + d))) / (2 * d) }; },
  }),
  base('17', '8.2', 'escape', {
    title: 'Run the explosion backwards', level: 2,
    vars: { what: choice(['crab', 'The Crab Nebula'], ['ring', 'The shell around a young pulsar'], ['loop', 'An old, slow shell of gas']) },
    derive: ($) => ({ crab: { w: 11, v: 1500 }, ring: { w: 6, v: 4500 }, loop: { w: 100, v: 350 } })[$.what],
    text: (T, $) => `${T.what} is ${$.w} light-years across. Its edge moves outward at ${say($.v, 4)} km/s. How far has the edge come, in km? If the speed never changed, how many years ago did the star explode? A light-year is 9.461 × $10^{12}$ km, and a year is 3.156 × $10^{7}$ s.`,
    parts: [
      ask('r', 'distance covered', 'km', ($) => ($.w / 2) * 9.4607e12, [[($) => $.w * 9.4607e12, 'It started from the middle. Use half the width.']]),
      ask('t', 'time since the explosion', 'years', ($) => (($.w / 2) * 9.4607e12) / $.v / YR, [[($) => ($.w * 9.4607e12) / $.v / YR, 'The gas started from the middle. Use the radius, not the width.'], [($) => (($.w / 2) * 9.4607e12) / $.v, 'That is in seconds.']], 0.04),
    ],
    hints: ['The gas left the centre, so it has crossed half the width.', 'Time is distance over speed.'],
    steps: ($) => { const r = ($.w / 2) * 9.4607e12; return [String.raw`$r=${$.w / 2}\times9.461\times10^{12}=${n3(r)}$ km`, String.raw`$t=\frac{${n3(r)}}{${$.v}}=${n3(r / $.v)}$ s, or ${say(r / $.v / YR)} years`, $.what === 'crab' ? 'People in China wrote down a new star there in the year 1054. The gas has sped up a little since, so the sum comes out somewhat too long.' : $.what === 'loop' ? 'Old shells have been slowed by the gas they ran into. So the true age is less than this.' : 'A young shell like this is still moving nearly as fast as it was thrown.']; },
    second: ($) => { const r = ($.w / 2) * 299792.458 * YR; let t = 0; let x = 0; const dt = YR / 4; while (x + $.v * dt < r) { x += $.v * dt; t += dt; } t += (r - x) / $.v; return { r, t: t / YR }; },
  }),
  base('18', '8.2', 'spin', {
    title: 'The lighthouse', kind: 'conceptual', level: 2,
    vars: { ask: choice(['flash', 'Why does it flash?'], ['slow', 'The flashes come a little later each year. Why?']) },
    text: (T) => `A pulsar sends a flash of radio waves every 33 thousandths of a second. ${T.ask}`,
    parts: [pick('a', 'the reason', [
      ['beam', 'It shines in beams from its magnetic poles, and a beam sweeps past us once a turn', 'The magnetic poles are not at the poles it spins about, as on Earth. So the beam goes round like a lighthouse.'],
      ['loss', 'It pays for its light and its wind of particles with its spin, so it turns more slowly', 'A pulsar has no fuel. The energy of its spin is what it gives off.'],
      ['pulse', 'It swells and shrinks, as some giant stars do', 'A neutron star can ring, but far faster than this and for a moment. The timing of pulsars is far too steady.'],
      ['far', 'It is moving away from us, so each flash has farther to come', 'That would stretch every gap by the same amount. It would not make them grow.'],
    ], ($) => ($.ask === 'flash' ? 'beam' : 'loss'))],
    hints: ['A lighthouse does not switch its lamp on and off.', 'Where does a star with no fuel get its energy?'],
    steps: ($) => [$.ask === 'flash' ? 'The star shines all the time. The beam points at us once in each turn, so the time between flashes is the time of one turn.' : 'The energy it gives off comes from its spin. So its turn gets longer, slowly and steadily.'],
  }),
];
