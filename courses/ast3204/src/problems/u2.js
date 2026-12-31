/** Unit 2 bank: reading the spectrum. `second` finds each number another way. */
import { LY_PER_PC, auFromSpeed, brightnessRatio, orbit, orbitSpeed, parsecs, parsecsByTriangle, separation, stepOrbit, weigh } from '@flux/subjects/physics/spectra.js';
import { choice, inUnit, n3, num, pick, range } from './kit.js';

const base = inUnit('u2');
const C = 299792.458;
const { log10 } = Math;
const pair = ($) => weigh({ v1: $.v1, v2: $.v2, days: $.P });

export const U2 = [
  base('1', '2.1', 'lines', {
    title: 'Sorting by heat', kind: 'conceptual',
    vars: { who: choice(['hot', 'at 28,000 K'], ['mid', 'at 10,000 K'], ['cool', 'at 3500 K']) },
    text: (T) => `Three stars have the same mix of atoms. One is ${T.who}. What does its visible spectrum show?`,
    parts: [pick('a', 'the spectrum', [
      ['weak', 'Weak hydrogen lines, because most of its hydrogen has lost its electron', 'This is the hot star. An atom with no electron cannot absorb a line.'],
      ['strong', 'The strongest hydrogen lines of the three', 'This is the star near 10,000 K. Enough atoms are excited, and most still have their electron.'],
      ['none', 'Hardly any hydrogen lines, because its hydrogen sits in the lowest level', 'This is the cool star. Visible hydrogen lines start from the second level.'],
    ], ($) => ({ hot: 'weak', mid: 'strong', cool: 'none' })[$.who])],
    hints: ['Visible hydrogen lines start from the second level.', 'Two things can go wrong: too little heat to reach that level, or so much that the electron leaves.'],
    steps: ($) => [{ hot: 'At 28,000 K hydrogen is mostly ionized. Few atoms are left to absorb.', mid: 'Near 10,000 K the two effects balance, and the lines are at their strongest.', cool: 'At 3500 K almost every electron is in the lowest level. From there it absorbs only ultraviolet light.' }[$.who]],
  }),
  base('2', '2.1', 'lines', {
    title: 'What a strong line does not mean', kind: 'conceptual', level: 2,
    text: () => 'The Sun’s calcium lines are much stronger than its hydrogen lines. A friend says the Sun must be made mostly of calcium. What is wrong?',
    parts: [pick('a', 'the reply', [
      ['state', 'At the Sun’s temperature nearly all its calcium can absorb those lines, and almost none of its hydrogen can', 'Yes. A line’s strength is the number of atoms times the share that are ready. The Sun is about three quarters hydrogen by mass.'],
      ['deep', 'The calcium floats on top of the hydrogen', 'The gas in the surface layer is mixed.'],
      ['right', 'Nothing. The strongest line belongs to the most common atom', 'That would hold only if every kind of atom were equally ready to absorb.'],
      ['dust', 'The calcium is dust between here and the Sun', 'The lines form in the Sun’s own outer gas.'],
    ], 'state')],
    hints: ['A line needs atoms that are ready, as well as atoms.', 'In the lab, compare the two curves at the Sun’s temperature.'],
    steps: () => ['In the lab’s model about 5 hydrogen atoms in a billion are ready at 5772 K. For each billion hydrogen atoms there are 2200 calcium atoms, and nearly all of those are ready.'],
  }),
  base('3', '2.2', 'doppler', {
    title: 'How fast is it going?',
    vars: { d: range(0.02, 0.6, 0.02, 'nm'), way: choice(['long', 'longer'], ['short', 'shorter']) },
    text: (T) => `A hydrogen line sits at 656.3 nm in the laboratory. In a star it is ${T.d} nm ${T.way}. How fast is the star moving along our line of sight, and which way? Light travels at 299,792 km/s.`,
    parts: [
      num('v', ($) => ($.d / 656.3) * C, 'km/s', { label: 'speed', traps: [[($) => ($.d / 656.3) * C * 1000, 'That is in m/s.'], [($) => $.d * C, 'Divide the shift by the wavelength first.']] }),
      pick('a', 'direction', [['away', 'Away from us', 'Going away stretches the waves, so the line moves to a longer wavelength.'], ['toward', 'Toward us', 'Coming closer squeezes the waves, so the line moves to a shorter wavelength.']], ($) => ($.way === 'long' ? 'away' : 'toward')),
    ],
    hints: ['The shift as a share of the wavelength is the speed as a share of light’s.', 'v = c × Δλ/λ.'],
    steps: ($) => [String.raw`$v = 299{,}792\times\frac{${$.d}}{656.3} = ${n3(($.d / 656.3) * C)}$ km/s`, $.way === 'long' ? 'Longer means redder, so it is going away.' : 'Shorter means bluer, so it is coming toward us.'],
    second: ($) => ({ v: C * ((656.3 + $.d) / 656.3 - 1) }),
  }),
  base('4', '2.2', 'doppler', {
    title: 'A star that only crosses the sky', kind: 'conceptual',
    text: () => 'A star moves at 80 km/s straight across our line of sight, neither closer nor farther. What happens to its lines?',
    parts: [pick('a', 'the lines', [
      ['none', 'They do not shift by any amount you would measure', 'The shift comes from the distance changing. Here it does not change.'],
      ['red', 'They shift to the red', 'That needs motion away from us.'],
      ['blue', 'They shift to the blue', 'That needs motion toward us.'],
    ], 'none')],
    hints: ['What squeezes or stretches the waves?', 'Does the star’s distance change?'],
    steps: () => ['The spectrum shows only the part of the motion along the line of sight. To see the sideways part you must watch the star creep across the sky for years.'],
  }),
  base('5', '2.3', 'kepler', {
    title: 'Weigh a pair', lab: 'orbit',
    vars: { a: range(0.2, 6, 0.1, 'AU'), P: range(0.2, 5, 0.1, 'years') },
    valid: ($) => { const m = $.a ** 3 / $.P ** 2; return m > 0.4 && m < 60 && $.a !== 1 && $.P !== 1; },
    text: (T) => `Two stars circle each other ${T.a} AU apart, once every ${T.P} years. What is their mass together, in Suns?`,
    parts: [num('M', ($) => $.a ** 3 / $.P ** 2, 'Suns', { label: 'total mass', traps: [[($) => $.a ** 2 / $.P ** 3, 'The distance is cubed and the period is squared.'], [($) => $.P ** 2 / $.a ** 3, 'That is upside down.']] })],
    hints: ['Kepler’s law in AU, years and Suns has no constant in it.', 'Mass = a³/P².'],
    steps: ($) => [String.raw`$m_1 + m_2 = ${$.a}^3/${$.P}^2 = ${n3($.a ** 3 / $.P ** 2)}$ Suns`],
    // Newton's law in SI units.
    second: ($) => ({ M: (4 * Math.PI ** 2 * ($.a * 1.495978707e11) ** 3) / (6.6743e-11 * ($.P * 3.15576e7) ** 2) / 1.98841e30 }),
  }),
  base('6', '2.3', 'kepler', {
    title: 'Which one is heavier?', level: 2,
    vars: { v1: range(20, 90, 5, 'km/s'), k: choice([2, '2'], [3, '3'], [4, '4'], [5, '5']) },
    text: (T, $) => `In a pair of stars, one swings at ${T.v1} km/s at most and the other at ${$.v1 * $.k} km/s. How many times heavier is the slow one?`,
    parts: [num('r', ($) => $.k, 'times', { label: 'mass ratio', traps: [[($) => 1 / $.k, 'That is the light one over the heavy one.'], [($) => $.k ** 2, 'The masses go as the speeds, not their squares.']] })],
    hints: ['Both go round one balance point in the same time.', 'm₁v₁ = m₂v₂, so the slow one is the heavy one.'],
    steps: ($) => [String.raw`$m_1/m_2 = v_2/v_1 = ${$.v1 * $.k}/${$.v1} = ${$.k}$`],
    second: ($) => { const w = weigh({ v1: $.v1, v2: $.v1 * $.k, days: 12 }); return { r: w.m1 / w.m2 }; },
  }),
  base('7', '2.3', 'kepler', {
    title: 'Both masses from both lines', level: 3,
    vars: { v1: range(30, 120, 5, 'km/s'), v2: range(60, 240, 5, 'km/s'), P: range(3, 40, 1, 'days') },
    valid: ($) => { const w = pair($); return $.v2 > $.v1 && w.m2 > 0.3 && w.m1 < 40; },
    text: (T) => `A pair of stars is seen edge-on. The lines of one swing by ${T.v1} km/s each way, and the lines of the other by ${T.v2} km/s. The pattern repeats every ${T.P} days. Find their separation in AU and the mass of each star in Suns. 1 AU is 1.496 × $10^{8}$ km, and a year is 365.25 days.`,
    parts: [
      num('a', ($) => pair($).a, 'AU', { label: 'separation', traps: [[($) => auFromSpeed($.v1, $.P), 'Use both speeds. The separation is the two orbits added.'], [($) => pair($).a * 2 * Math.PI, 'That is the way round. Divide by 2π for the radius.']] }),
      num('m1', ($) => pair($).m1, 'Suns', { label: 'the slow star', tol: 0.04, traps: [[($) => pair($).m2, 'The slow star is the heavy one.']] }),
      num('m2', ($) => pair($).m2, 'Suns', { label: 'the fast star', tol: 0.04 }),
    ],
    hints: ['Speed × period is the way round. The two radii add up to the separation.', 'a = (v₁ + v₂)P/2π. Turn it into AU. Then the total mass is a³/P², with P in years.', 'Share the total out: the slow star gets v₂/(v₁ + v₂) of it.'],
    steps: ($) => { const w = pair($); return [
      String.raw`$a = \frac{(${$.v1}+${$.v2})\times${$.P}\times86{,}400}{2\pi} = ${n3(w.a * 1.495978707e8)}$ km $= ${n3(w.a)}$ AU`,
      String.raw`$P = ${n3($.P / 365.25)}$ years, so $m_1+m_2 = ${n3(w.a)}^3/${n3($.P / 365.25)}^2 = ${n3(w.total)}$ Suns`,
      String.raw`$m_1 = ${n3(w.total)}\times\frac{${$.v2}}{${$.v1 + $.v2}} = ${n3(w.m1)}$ and $m_2 = ${n3(w.m2)}$ Suns`,
    ]; },
    // Put the masses back into the orbit and step it. The separation comes from Kepler's law in SI units.
    second: ($) => { const w = pair($); const s = stepOrbit({ m1: w.m1, m2: w.m2, days: $.P }); const k = $.v1 / s.speed; const a = Math.cbrt((6.6743e-11 * w.total * 1.98841e30 * ($.P * 86400) ** 2) / (4 * Math.PI ** 2)) / 1.495978707e11; return { a, m1: w.m1 * k ** 3, m2: w.m2 * k ** 3 }; },
  }),
  base('8', '2.3', 'kepler', {
    title: 'Something you cannot see', level: 3, lab: 'orbit',
    vars: { m: range(8, 40, 1, 'Suns'), x: range(2, 25, 1), P: range(3, 12, 0.5, 'days') },
    text: (T) => `A star of ${T.m} Suns circles something dark every ${T.P} days, seen edge-on. The dark thing has a mass of ${T.x} Suns. What top speed do the star’s lines show, in km/s? 1 AU is 1.496 × $10^{8}$ km, and a year is 365.25 days.`,
    parts: [num('v', ($) => orbitSpeed((separation($.m + $.x, $.P) * $.x) / ($.m + $.x), $.P), 'km/s', { label: 'top speed', tol: 0.03, traps: [[($) => orbitSpeed(separation($.m + $.x, $.P), $.P), 'That is as if the dark thing stood still. The star goes round the balance point.'], [($) => orbitSpeed((separation($.m + $.x, $.P) * $.m) / ($.m + $.x), $.P), 'That is the dark thing’s speed.']] })],
    hints: ['Find the separation first: a³ = (m₁ + m₂)P², with P in years.', 'The star’s circle is a × m₂/(m₁ + m₂) in radius.', 'Speed = 2π × that radius ÷ the period.'],
    steps: ($) => { const a = separation($.m + $.x, $.P); const r = (a * $.x) / ($.m + $.x); return [
      String.raw`$a = \sqrt[3]{${$.m + $.x}\times${n3($.P / 365.25)}^2} = ${n3(a)}$ AU`,
      String.raw`The star’s own circle: $${n3(a)}\times\frac{${$.x}}{${$.m + $.x}} = ${n3(r)}$ AU`,
      String.raw`$v = \frac{2\pi\times${n3(r * 1.495978707e8)}}{${$.P}\times86{,}400} = ${n3(orbitSpeed(r, $.P))}$ km/s`,
      $.x > 3 ? 'Work it backwards and the speed weighs the dark thing. Above about 3 Suns it cannot be a neutron star.' : 'Work it backwards and the speed weighs the dark thing.',
    ]; },
    sim: { scenario: 'twins', setup(s, $) { Object.assign(s, { logM1: log10($.m), logM2: log10($.x), logP: log10($.P), tilt: 90 }); }, read: (c) => ({ v: c.seen }) },
    second: ($) => ({ v: stepOrbit({ m1: $.m, m2: $.x, days: $.P }).speed }),
  }),
  base('9', '2.3', 'kepler', {
    title: 'A wobble that finds a planet', level: 2,
    vars: { k: range(1, 10, 1), P: choice([400, '400'], [1000, '1000'], [2500, '2500'], [4333, '4333']) },
    text: (T, $) => `A star like the Sun has a planet of ${$.k} times Jupiter’s mass. That is $${n3($.k * 0.000955)}$ Suns. The planet takes ${T.P} days to go round. We see the orbit edge-on. How fast does the star move, in m/s?`,
    parts: [num('v', ($) => 1000 * orbit({ logM1: 0, logM2: log10($.k * 0.000955), logP: log10($.P), tilt: 90, phase: 0 }).seen, 'm/s', { label: 'speed', tol: 0.04, traps: [[($) => orbit({ logM1: 0, logM2: log10($.k * 0.000955), logP: log10($.P), tilt: 90, phase: 0 }).seen, 'That is in km/s.'], [($) => 1000 * orbitSpeed(separation(1, $.P), $.P), 'That is the planet’s speed. The star’s is smaller by the ratio of masses.']] })],
    hints: ['Find the planet’s distance from a³ = P², with P in years. The planet adds almost nothing to the mass.', 'Find the planet’s speed, 2πa/P. Then multiply by the ratio of masses.'],
    steps: ($) => { const a = separation(1, $.P); const v = orbitSpeed(a, $.P); return [String.raw`$a = \sqrt[3]{${n3($.P / 365.25)}^2} = ${n3(a)}$ AU, and the planet moves at $${n3(v)}$ km/s`, String.raw`The star: $${n3(v)}\times${n3($.k * 0.000955)} = ${n3(1000 * v * $.k * 0.000955)}$ m/s. Spectrographs can see this.`]; },
    second: ($) => ({ v: 1000 * stepOrbit({ m1: 1, m2: $.k * 0.000955, days: $.P }).speed }),
  }),
  base('10', '2.4', 'distance', {
    title: 'Distance from a tiny angle',
    vars: { p: range(0.01, 0.75, 0.01, 'arcseconds') },
    text: (T) => `As Earth goes round the Sun, a star shifts by a parallax of ${T.p} arcseconds. How far away is it, in light-years? One parsec is 3.26 light-years.`,
    parts: [num('d', ($) => parsecs($.p) * LY_PER_PC, 'light-years', { label: 'distance', traps: [[($) => 1 / $.p, 'That is in parsecs. Multiply by 3.26.'], [($) => $.p * LY_PER_PC, 'A smaller angle means a greater distance. Divide by the angle.']] })],
    hints: ['Distance in parsecs is one over the parallax in arcseconds.', 'Then turn parsecs into light-years.'],
    steps: ($) => [String.raw`$d = 1/${$.p} = ${n3(1 / $.p)}$ parsecs`, String.raw`$${n3(1 / $.p)}\times3.26 = ${n3(LY_PER_PC / $.p)}$ light-years. The light left it that many years ago.`],
    second: ($) => ({ d: parsecsByTriangle($.p) * LY_PER_PC }),
  }),
  base('11', '2.4', 'magnitude', {
    title: 'Backwards by tradition',
    vars: { a: range(-1, 3, 0.5), b: range(4, 9, 0.5) },
    text: (T, $) => `One star has magnitude ${String($.a).replace('-', '−')} and another has magnitude ${$.b}. How many times brighter does the first one look?`,
    parts: [num('r', ($) => brightnessRatio($.b - $.a), 'times', { label: 'ratio', tol: 0.04, traps: [[($) => $.b - $.a, 'That is the difference in magnitudes. Each one is a factor of about 2.5.'], [($) => 1 / brightnessRatio($.b - $.a), 'The smaller magnitude is the brighter star.']] })],
    hints: ['Five magnitudes are a factor of 100.', 'The ratio is 100 to the power of the difference over 5.'],
    steps: ($) => [String.raw`The difference is $${$.b - $.a}$ magnitudes.`, String.raw`$100^{${$.b - $.a}/5} = ${n3(brightnessRatio($.b - $.a))}$`],
    second: ($) => { let r = 1; for (let i = 0; i < ($.b - $.a) * 2; i++) r *= Math.sqrt(100 ** 0.2); return { r }; },
  }),
];
