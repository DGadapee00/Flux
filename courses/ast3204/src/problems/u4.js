/** Unit 4 bank: how stars end. `second` finds each number another way. */
import { dwarf, escape, escapeByWork, horizon, spun } from '@flux/subjects/physics/remnants.js';
import { choice, inUnit, n3, num, pick, range } from './kit.js';

const base = inUnit('u4');
const C = 299792.458;
const density = ($) => ($.M * 1.989e30) / ((4 / 3) * Math.PI * ($.R * 1000) ** 3);
/** Angular momentum of a turning ball, by adding up shells. Used to check the spin rule. */
const inertia = (R) => { let s = 0; for (let i = 0; i < 200; i++) s += 3 * ((i + 0.5) / 200) ** 4 * (1 / 200); return (2 / 3) * s * R * R; };

export const U4 = [
  base('1', '5.1', 'degenerate', {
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
  base('2', '5.1', 'degenerate', {
    title: 'A teaspoon of star',
    vars: { M: range(0.4, 1.2, 0.1, 'Suns'), R: range(5000, 12000, 500, 'km') },
    // Near the size a white dwarf of this mass has.
    valid: ($) => Math.abs($.R / dwarf($).km - 1) < 0.06,
    text: (T) => `A white dwarf has a mass of ${T.M} Suns and a radius of ${T.R} km. The Sun’s mass is 1.989 × $10^{30}$ kg. A teaspoon holds 5 cm³. What is the mass of a teaspoonful, in tonnes?`,
    parts: [num('s', ($) => (density($) * 5e-6) / 1000, 'tonnes', { label: 'a teaspoonful', tol: 0.03, traps: [[($) => density($) * 5e-6, 'That is in kilograms. A tonne is 1000 kg.'], [($) => (density($) * 5e-6) / 1000 / 8, 'Use the radius, not the diameter.']] })],
    hints: ['Density is mass over volume. The volume is 4πR³/3, with R in metres.', 'A teaspoon is 5 × 10⁻⁶ m³.'],
    steps: ($) => [String.raw`$V = \frac{4}{3}\pi(${n3($.R * 1000)})^3 = ${n3((4 / 3) * Math.PI * ($.R * 1000) ** 3)}$ m³`, String.raw`$\rho = ${n3(density($))}$ kg/m³, and $\times5\times10^{-6}$ gives ${n3(density($) * 5e-6)} kg, or ${n3((density($) * 5e-6) / 1000)} tonnes.`],
    // The ball as a pile of thin shells.
    second: ($) => { let v = 0; const R = $.R * 1000; for (let i = 0; i < 4000; i++) v += 4 * Math.PI * (((i + 0.5) / 4000) * R) ** 2 * (R / 4000); return { s: ((($.M * 1.989e30) / v) * 5e-6) / 1000 }; },
  }),
  base('3', '5.1', 'degenerate', {
    title: 'The rule for light ones', level: 2,
    vars: { k: choice([2, 'twice'], [1.5, '1.5 times'], [3, 'three times']) },
    text: (T) => `For light white dwarfs, the radius goes as the mass to the power −1/3. One has ${T.k} the mass of another. What is its radius as a share of the other’s?`,
    parts: [num('r', ($) => $.k ** (-1 / 3), '', { label: 'ratio of radii', traps: [[($) => $.k ** (1 / 3), 'That is a ball of rock. This star shrinks when it is heavier.'], [($) => 1 / $.k, 'Take the cube root as well.']] })],
    hints: ['The heavier one is the smaller one.', 'Take one over the cube root of the mass ratio.'],
    steps: ($) => [String.raw`$${$.k}^{-1/3} = 1/\sqrt[3]{${$.k}} = ${n3($.k ** (-1 / 3))}$`, 'Close to the limit it shrinks faster than this rule says, because its electrons move at close to the speed of light.'],
    // Mass times volume is the same for both.
    second: ($) => { let [lo, hi] = [0.1, 1]; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if ($.k * m ** 3 > 1) hi = m; else lo = m; } return { r: (lo + hi) / 2 }; },
  }),
  base('4', '5.1', 'degenerate', {
    title: 'Which stars become which?', kind: 'conceptual',
    vars: { M: choice([1, '1 Sun'], [5, '5 Suns'], [15, '15 Suns']) },
    text: (T) => `A star is born with a mass of ${T.M}. What does it most likely leave behind?`,
    parts: [pick('a', 'what is left', [
      ['wd', 'A white dwarf', 'Stars born under about 8 Suns shed most of their gas. The core that is left is under 1.4 Suns, and electrons can hold it up.'],
      ['ns', 'A neutron star, or perhaps a black hole', 'Stars born above about 8 Suns build a core past the limit, and it collapses.'],
      ['no', 'Nothing at all', 'Some rare explosions leave nothing. Most deaths leave the core.'],
    ], ($) => ($.M < 8 ? 'wd' : 'ns'))],
    hints: ['The limit of 1.4 Suns is for the core at the end, not for the star at the start.', 'A star of 5 Suns loses most of its mass as a giant.'],
    steps: ($) => [$.M < 8 ? 'It swells, blows off its outer layers, and leaves a core under 1.4 Suns: a white dwarf.' : 'Its core fuses all the way to iron, passes the limit and collapses. The rest is thrown out as a supernova.'],
  }),
  base('5', '5.2', 'fuel', {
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
  base('6', '5.2', 'spin', {
    title: 'The skater’s trick',
    vars: { P: range(5, 60, 5, 'minutes'), R: choice([3000, '3000'], [4000, '4000'], [5000, '5000']), r: range(10, 14, 1, 'km') },
    text: (T) => `A star’s core of radius ${T.R} km turns once in ${T.P} minutes. It collapses to a radius of ${T.r} km, and keeps its spin. How long is one turn now, in milliseconds?`,
    parts: [num('p', ($) => spun($.P * 60, $.R, $.r) * 1000, 'ms', { label: 'new period', tol: 0.03, traps: [[($) => (($.P * 60 * $.r) / $.R) * 1000, 'The period goes as the radius squared.'], [($) => spun($.P * 60, $.R, $.r), 'That is in seconds.']] })],
    hints: ['A skater who pulls in their arms turns faster.', 'The period goes as the radius squared.'],
    steps: ($) => [String.raw`$\left(\frac{${$.r}}{${$.R}}\right)^2 = ${n3(($.r / $.R) ** 2)}$`, String.raw`$${$.P * 60}\ \text{s}\times${n3(($.r / $.R) ** 2)} = ${n3(spun($.P * 60, $.R, $.r) * 1000)}$ ms. The Crab pulsar turns 30 times a second, once in 33 ms.`],
    second: ($) => ({ p: ($.P * 60 * 1000 * inertia($.r)) / inertia($.R) }),
  }),
  base('7', '5.2', 'escape', {
    title: 'Leaving a neutron star', level: 2, lab: 'squeeze',
    vars: { M: range(1.4, 2, 0.1, 'Suns'), R: range(10, 14, 1, 'km') },
    text: (T) => `A neutron star has a mass of ${T.M} Suns and a radius of ${T.R} km. The Sun’s radius of no return is 2.95 km. What is the escape speed, as a percentage of the speed of light?`,
    parts: [num('v', ($) => 100 * escape($.M, $.R), '%', { label: 'escape speed', tol: 0.02, traps: [[($) => 100 * escape($.M, $.R) ** 2, 'Take the square root.'], [($) => 100 * escape(1, $.R), 'Use this star’s mass. Its radius of no return is larger than the Sun’s.']] })],
    hints: ['Find this mass’s own radius of no return first. It grows in step with the mass.', 'The share of light speed is √(R_S/R).'],
    steps: ($) => [String.raw`$R_S = 2.95\times${$.M} = ${n3(horizon($.M))}$ km`, String.raw`$v/c = \sqrt{${n3(horizon($.M))}/${$.R}} = ${n3(escape($.M, $.R))}$, or ${n3(100 * escape($.M, $.R))}%`],
    sim: { scenario: 'neutron', setup(s, $) { Object.assign(s, { logM: Math.log10($.M), logR: Math.log10($.R) }); }, read: (c) => ({ v: 100 * c.v }) },
    second: ($) => ({ v: 100 * escapeByWork($.M, $.R) }),
  }),
  base('8', '5.3', 'escape', {
    title: 'The radius of no return',
    vars: { M: choice([1, '1 Sun'], [10, '10 Suns'], [21, '21 Suns'], [60, '60 Suns'], [4000000, '4 million Suns']) },
    text: (T) => `How large is the radius of no return of a black hole of ${T.M}, in km? G is 6.674 × $10^{-11}$ N·m²/kg², the Sun’s mass is 1.989 × $10^{30}$ kg, and c is 2.998 × $10^{8}$ m/s.`,
    parts: [num('r', ($) => horizon($.M), 'km', { label: 'radius', traps: [[($) => horizon($.M) * 1000, 'That is in metres.'], [($) => horizon($.M) / 2, 'It is 2GM/c². The 2 comes from the energy, ½mv².']] })],
    hints: ['Set the escape speed equal to the speed of light and solve for R.', 'R = 2GM/c². It is 2.95 km for each Sun of mass.'],
    steps: ($) => [String.raw`$R_S = \frac{2GM}{c^2} = 2.95\times${n3($.M)} = ${n3(horizon($.M))}$ km`, ...($.M > 1e6 ? ['That is the one at the centre of our galaxy. It would fit well inside Mercury’s orbit.'] : [])],
    second: ($) => { let [lo, hi] = [1e-3, 1e10]; for (let i = 0; i < 60; i++) { const m = Math.sqrt(lo * hi); if (escapeByWork($.M, m) > 1) lo = m; else hi = m; } return { r: Math.sqrt(lo * hi) }; },
  }),
  base('9', '5.3', 'escape', {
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
  base('10', '5.3', 'escape', {
    title: 'Dark companion', kind: 'conceptual', level: 2,
    vars: { m: choice([0.6, '0.6'], [1.5, '1.5'], [19.5, '19.5']) },
    text: (T) => `A star’s lines swing back and forth, so something unseen orbits it. The swing gives the hidden mass as ${T.m} Suns. It gives off almost no light, and it is tiny. What is it most likely to be?`,
    parts: [pick('a', 'the companion', [
      ['wd', 'A white dwarf', 'Under 1.4 Suns, packed electrons can hold it up. It is hot and small, so it is hard to see beside a bright star.'],
      ['ns', 'A neutron star', 'Past 1.4 Suns electrons fail, and neutrons hold it up. That works to somewhere near 3 Suns.'],
      ['bh', 'A black hole', 'Above about 3 Suns, nothing known can hold it up.'],
    ], ($) => ($.m < 1.4 ? 'wd' : $.m < 3 ? 'ns' : 'bh'))],
    hints: ['What can hold up that much mass?', 'Electrons manage up to 1.4 Suns. Neutrons manage to somewhere near 3.'],
    steps: ($) => [$.m < 1.4 ? 'Below 1.4 Suns, electrons are enough.' : $.m < 3 ? 'Between 1.4 and about 3 Suns, it must be neutrons.' : 'This is Cygnus X-1. The star in Unit 2 swings at 75 km/s because of it.'],
  }),
  base('11', '5.3', 'escape', {
    title: 'The whole story', level: 3,
    vars: { M: range(1.4, 2, 0.1, 'Suns'), R0: choice([3000, '3000'], [5000, '5000'], [6000, '6000']) },
    text: (T) => `The iron core of a dying star has a mass of ${T.M} Suns and a radius of ${T.R0} km. It collapses to a neutron star 12 km in radius. A Sun’s radius of no return is 2.95 km. Find the escape speed before and after, as percentages of light speed. Then find how small the neutron star would have to be to become a black hole.`,
    parts: [
      num('a', ($) => 100 * escape($.M, $.R0), '%', { label: 'before', tol: 0.03 }),
      num('b', ($) => 100 * escape($.M, 12), '%', { label: 'after', tol: 0.03, traps: [[($) => 100 * escape($.M, 12) ** 2, 'Take the square root.']] }),
      num('r', ($) => horizon($.M), 'km', { label: 'radius of no return', tol: 0.02 }),
    ],
    hints: ['Start with the last part. R_S is 2.95 km for each Sun of mass.', 'The escape speed as a share of light’s is √(R_S/R).'],
    steps: ($) => { const s = horizon($.M); return [String.raw`$R_S = 2.95\times${$.M} = ${n3(s)}$ km`, String.raw`Before: $\sqrt{${n3(s)}/${$.R0}} = ${n3(escape($.M, $.R0))}$, or ${n3(100 * escape($.M, $.R0))}%`, String.raw`After: $\sqrt{${n3(s)}/12} = ${n3(escape($.M, 12))}$, or ${n3(100 * escape($.M, 12))}%`, String.raw`It stopped at 12 km. At ${n3(s)} km there would be nothing left to see.`]; },
    second: ($) => ({ a: 100 * escapeByWork($.M, $.R0), b: 100 * escapeByWork($.M, 12), r: (2 * 6.6743e-11 * $.M * 1.98841e30) / (C * 1000) ** 2 / 1000 }),
  }),
];
