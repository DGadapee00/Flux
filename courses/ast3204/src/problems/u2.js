/** Unit 2 bank: reading the spectrum. `second` finds each number another way. */
import { LY_PER_PC, auFromSpeed, brightnessRatio, orbit, orbitSpeed, parsecs, parsecsByTriangle, separation, stepOrbit, weigh } from '@flux/subjects/physics/spectra.js';
import { ask, choice, inUnit, n3, num, pick, range, say } from './kit.js';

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
    vars: { v1: range(20, 90, 5), k: choice([2, '2'], [3, '3'], [4, '4'], [5, '5']), seen: choice(['speed', 'speeds'], ['line', 'lines']) },
    text: (T, $) => `In a pair of stars, ${$.seen === 'speed' ? `one swings at ${$.v1} km/s at most and the other at ${$.v1 * $.k} km/s` : `the lines of the slow one swing by ${say((656.3 * $.v1) / C)} nm at most, and those of the other by ${say((656.3 * $.v1 * $.k) / C)} nm`}. How many times heavier is the slow one?`,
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
    valid: ($) => Math.abs($.m / $.x - 1) > 0.1,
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
    vars: { k: range(2, 10, 1), P: choice([400, '400'], [1000, '1000'], [2500, '2500'], [4333, '4333']) },
    text: (T, $) => `A star like the Sun has a planet of ${$.k} times Jupiter’s mass. That is $${n3($.k * 0.000955)}$ Suns. The planet takes ${T.P} days to go round. We see the orbit edge-on. How fast does the star move, in m/s?`,
    parts: [num('v', ($) => 1000 * orbit({ logM1: 0, logM2: log10($.k * 0.000955), logP: log10($.P), tilt: 90, phase: 0 }).seen, 'm/s', { label: 'speed', tol: 0.04, traps: [[($) => orbit({ logM1: 0, logM2: log10($.k * 0.000955), logP: log10($.P), tilt: 90, phase: 0 }).seen, 'That is in km/s.'], [($) => 1000 * orbitSpeed(separation(1, $.P), $.P), 'That is the planet’s speed. The star’s is smaller by the ratio of masses.']] })],
    hints: ['Find the planet’s distance from a³ = P², with P in years. The planet adds almost nothing to the mass.', 'Find the planet’s speed, 2πa/P. Then multiply by the ratio of masses.'],
    steps: ($) => { const a = separation(1, $.P); const v = orbitSpeed(a, $.P); return [String.raw`$a = \sqrt[3]{${n3($.P / 365.25)}^2} = ${n3(a)}$ AU, and the planet moves at $${n3(v)}$ km/s`, String.raw`The star: $${n3(v)}\times${n3($.k * 0.000955)} = ${n3(1000 * v * $.k * 0.000955)}$ m/s. Spectrographs can see this.`]; },
    second: ($) => ({ v: 1000 * stepOrbit({ m1: 1, m2: $.k * 0.000955, days: $.P }).speed }),
  }),
  base('10', '2.4', 'distance', {
    title: 'Distance from a tiny angle',
    vars: { p: range(0.01, 0.75, 0.01, 'arcseconds'), from: choice(['earth', 'Earth'], ['mars', 'Mars']) },
    derive: ($) => ({ base: $.from === 'earth' ? 1 : 1.524 }),
    text: (T, $) => `${$.from === 'earth' ? 'As Earth goes round the Sun,' : 'A telescope goes round the Sun with Mars, 1.524 AU from it. Seen from there,'} a star shifts by a parallax of ${T.p} arcseconds. How far away is it, in light-years? One parsec is 3.26 light-years.`,
    parts: [num('d', ($) => $.base * parsecs($.p) * LY_PER_PC, 'light-years', { label: 'distance', traps: [[($) => $.base / $.p, 'That is in parsecs. Multiply by 3.26.'], [($) => $.p * LY_PER_PC, 'A smaller angle means a greater distance. Divide by the angle.']] })],
    hints: ['From Earth, distance in parsecs is one over the parallax in arcseconds. A wider orbit makes the angle larger in step.', 'Then turn parsecs into light-years.'],
    steps: ($) => [String.raw`$d = ${$.base}/${$.p} = ${n3($.base / $.p)}$ parsecs`, String.raw`$${n3($.base / $.p)}\times3.26 = ${n3(($.base * LY_PER_PC) / $.p)}$ light-years. The light left it that many years ago.`],
    second: ($) => ({ d: $.base * parsecsByTriangle($.p) * LY_PER_PC }),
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
  base('12', '2.1', 'lines', {
    title: 'Where hydrogen’s lines are', level: 2,
    vars: { set: choice(['two', 'second'], ['one', 'lowest']), up: choice([3, 'third'], [4, 'fourth'], [5, 'fifth']) },
    derive: ($) => ({ low: $.set === 'two' ? 2 : 1 }),
    text: (T) => `An electron in hydrogen at level n has an energy of −13.6/n² electron-volts. Light lifts it from the ${T.set} level to the ${T.up}. How much energy does that take, in electron-volts? What wavelength is that, in nm? A photon of 1 electron-volt has a wavelength of 1240 nm.`,
    parts: [
      ask('E', 'energy', 'eV', ($) => 13.6 * ($.low ** -2 - $.up ** -2), [[($) => 13.6 * $.low ** -2, 'That takes the electron right out of the atom. Take away the energy it still lacks at the upper level.'], [($) => 13.6 * (1 / $.low - 1 / $.up), 'The level number is squared.']]),
      ask('nm', 'wavelength', 'nm', ($) => 1239.84 / (13.6 * ($.low ** -2 - $.up ** -2)), [[($) => 1239.84 * 13.6 * ($.low ** -2 - $.up ** -2), 'More energy means a shorter wavelength. Divide.']]),
    ],
    hints: ['The energy of the jump is the difference of the two levels.', 'The wavelength is 1240 nm divided by the energy in electron-volts.'],
    steps: ($) => { const E = 13.6 * ($.low ** -2 - $.up ** -2); return [String.raw`$E=13.6\left(\frac{1}{${$.low}^2}-\frac{1}{${$.up}^2}\right)=${n3(E)}$ eV`, String.raw`$\lambda=\frac{1240}{${n3(E)}}=${n3(1239.84 / E)}$ nm`, $.low === 2 ? 'That is visible light. Only atoms already in the second level can take it.' : 'That is ultraviolet. Atoms in the lowest level can take only light like this, so cool hydrogen shows nothing in the visible.']; },
    // Rydberg's number, 91.127 nm for an infinitely heavy nucleus.
    second: ($) => { const nm = 91.1267 / ($.low ** -2 - $.up ** -2); return { nm: nm * (13.6057 / 13.6), E: (1239.84 / nm) * (13.6 / 13.6057) }; },
  }),
  base('13', '2.1', 'lines', {
    title: 'Give it a letter', kind: 'conceptual',
    vars: { see: choice(['tio', 'wide bands from molecules such as titanium oxide'], ['h', 'very strong hydrogen lines and little else'], ['he', 'lines of helium that has lost an electron'], ['ca', 'strong calcium lines, many metal lines and weak hydrogen']) },
    text: (T) => `The types of star run O B A F G K M, from hot to cool. A spectrum shows ${T.see}. Which type is it?`,
    parts: [pick('a', 'the type', [
      ['O', 'O, above 30,000 K', 'It takes very hot gas to strip an electron from helium. Only the hottest stars show this.'],
      ['A', 'A, near 10,000 K', 'Here hydrogen is most ready to absorb visible light, so its lines are at their strongest. Vega is one.'],
      ['G', 'G, near 5800 K', 'Hydrogen has faded and calcium that has lost an electron is strong. The Sun is one.'],
      ['M', 'M, below 3700 K', 'Molecules hold together only in cool gas. Betelgeuse is one.'],
    ], ($) => ({ tio: 'M', h: 'A', he: 'O', ca: 'G' })[$.see])],
    hints: ['Molecules break up when the gas is hot.', 'Hydrogen lines are strongest near 10,000 K.'],
    steps: ($) => [{ tio: 'Molecules survive only in the coolest stars: type M.', h: 'Hydrogen is at its strongest near 10,000 K: type A.', he: 'Helium that has lost an electron needs the hottest stars: type O.', ca: 'Calcium strong and hydrogen weak means about the Sun’s temperature: type G.' }[$.see]],
  }),
  base('14', '2.2', 'doppler', {
    title: 'Which way is it really going?', level: 3,
    vars: { way: choice(['away', 'longer'], ['toward', 'shorter']), d: choice([0.04, '0.040'], [0.06, '0.060'], [0.09, '0.090']), mu: range(0.2, 1.4, 0.2, 'arcseconds'), pc: range(8, 30, 2, 'parsecs') },
    valid: ($) => { const v = ($.d / 656.3) * C; const t = 4.7405 * $.mu * $.pc; return t > 0.3 * v && t < 4 * v; },
    text: (T) => `A star ${T.pc} parsecs away creeps across the sky by ${T.mu} arcseconds each year. Its hydrogen line, 656.3 nm in the laboratory, is ${T.d} nm ${T.way}. Light travels at 299,792 km/s. A star 1 parsec away that moves 1 arcsecond a year has a sideways speed of 4.74 km/s. Find its speed along our line of sight, its sideways speed, and its full speed through space.`,
    parts: [
      ask('r', 'along the line of sight', 'km/s', ($) => ($.d / 656.3) * C, [[($) => $.d * C, 'Divide the shift by the wavelength first.']]),
      ask('t', 'sideways', 'km/s', ($) => 4.7405 * $.mu * $.pc, [[($) => (4.7405 * $.mu) / $.pc, 'A farther star must move faster to cover the same angle. Multiply by the distance.']]),
      ask('v', 'full speed', 'km/s', ($) => Math.hypot(($.d / 656.3) * C, 4.7405 * $.mu * $.pc), [[($) => ($.d / 656.3) * C + 4.7405 * $.mu * $.pc, 'The two are at right angles. Add their squares and take the root.']]),
    ],
    hints: ['The shift gives the speed along the line of sight.', 'Sideways: 4.74 × arcseconds a year × parsecs.', 'The two parts are at right angles.'],
    steps: ($) => { const r = ($.d / 656.3) * C; const t = 4.7405 * $.mu * $.pc; return [String.raw`$v_r=299{,}792\times\frac{${$.d}}{656.3}=${n3(r)}$ km/s, ${$.way === 'away' ? 'away from us' : 'toward us'}`, String.raw`$v_t=4.74\times${$.mu}\times${$.pc}=${n3(t)}$ km/s`, String.raw`$v=\sqrt{${n3(r)}^2+${n3(t)}^2}=${n3(Math.hypot(r, t))}$ km/s`]; },
    second: ($) => { const t = ((($.mu / 3600) * Math.PI) / 180) * $.pc * 3.0856776e13 / 3.15576e7; const r = C * ((656.3 + $.d) / 656.3) - C; return { r, t, v: Math.sqrt(r * r + t * t) }; },
  }),
  base('15', '2.3', 'kepler', {
    title: 'How is the orbit tipped?', kind: 'conceptual', level: 2,
    vars: { view: choice(['face', 'flat on, like a clock face'], ['edge', 'exactly edge-on']) },
    text: (T) => `Two stars circle each other, and we see the orbit ${T.view}. What do we observe?`,
    parts: [pick('a', 'what we see', [
      ['still', 'The lines do not swing at all', 'No part of the motion is toward us or away. Only motion along the line of sight shifts a line.'],
      ['full', 'The lines swing by the full speed, and the stars may pass in front of each other', 'At two points of each turn a star moves straight at us or away. And the stars line up with us twice a turn.'],
      ['half', 'The lines swing by half the speed', 'That happens when the orbit is tipped by 30° from flat on.'],
    ], ($) => ($.view === 'face' ? 'still' : 'full'))],
    hints: ['Which part of the motion shifts a line?', 'Does either star ever move toward us?'],
    steps: ($) => [$.view === 'face' ? 'All of the motion is across the sky, so the spectrum shows nothing. Many pairs hide from us this way.' : 'The lines show the full speed, so the masses are the true ones. If the stars also cross in front of each other, we learn their sizes too.'],
  }),
  base('16', '2.4', 'magnitude', {
    title: 'How bright is it really?', level: 2,
    vars: { star: choice(['sirius', 'Sirius'], ['vega', 'Vega'], ['proxima', 'Proxima Centauri'], ['alpha', 'Alpha Centauri A']) },
    derive: ($) => ({ sirius: { m: -1.46, p: 0.379 }, vega: { m: 0.03, p: 0.130 }, proxima: { m: 11.13, p: 0.768 }, alpha: { m: 0.01, p: 0.751 } })[$.star],
    text: (T, $) => `${T.star} has magnitude ${String($.m).replace('-', '−')} and a parallax of ${$.p} arcseconds. Find its distance in parsecs. Then find its absolute magnitude: the one it would have at 10 parsecs. Use M = m + 5 − 5 log₁₀ d. The Sun’s is 4.83. How many times the Sun’s visible light does it give?`,
    parts: [
      ask('d', 'distance', 'parsecs', ($) => 1 / $.p, [[($) => LY_PER_PC / $.p, 'That is in light-years.']]),
      num('M', ($) => $.m + 5 + 5 * log10($.p), '', { label: 'absolute magnitude', tol: 0.02, abs: 0.05, traps: [[($) => $.m - 5 - 5 * log10($.p), 'Check the signs. A star nearer than 10 parsecs would look fainter if you moved it out to 10.']] }),
      ask('L', 'light compared with the Sun', 'times', ($) => brightnessRatio(4.83 - ($.m + 5 + 5 * log10($.p))), [[($) => brightnessRatio($.m + 5 + 5 * log10($.p) - 4.83), 'The smaller magnitude is the brighter star.']], 0.05),
    ],
    hints: ['Distance in parsecs is one over the parallax.', 'Put d and m into the formula.', 'Each magnitude is a factor of 2.512. Compare with 4.83.'],
    steps: ($) => { const M = $.m + 5 + 5 * log10($.p); return [String.raw`$d=1/${$.p}=${n3(1 / $.p)}$ parsecs`, String.raw`$M=${$.m}+5-5\log_{10}${n3(1 / $.p)}=${M.toFixed(2)}$`, String.raw`$100^{(4.83-${M.toFixed(2)})/5}=${n3(brightnessRatio(4.83 - M))}$ times the Sun’s light, in the visible`]; },
    // Count light: how much fainter it gets when moved to 10 parsecs.
    second: ($) => { const d = parsecsByTriangle($.p); const M = $.m + 2.5 * log10((10 / d) ** 2); return { d, M, L: (100 ** 0.2) ** (4.83 - M) }; },
  }),
  base('17', '2.3', 'kepler', {
    title: 'The first planet round a star like the Sun', level: 3,
    vars: { who: choice(['peg', 'peg'], ['jup', 'jup'], ['warm', 'warm']), tilt: choice([90, '90'], [60, '60'], [30, '30']) },
    derive: ($) => ({ peg: { K: 55.8, P: 4.23, M: 1.1 }, jup: { K: 12.5, P: 4333, M: 1 }, warm: { K: 30, P: 100, M: 0.9 } })[$.who],
    text: (T, $) => `${{ peg: 'The star 51 Pegasi', jup: 'The Sun, seen from another star,', warm: 'A star a little lighter than the Sun' }[$.who]} has a mass of ${$.M === 1 ? '1 Sun' : `${$.M} Suns`}. Its lines swing by ${$.K} m/s each way, every ${$.P} days. A planet does this. Find the planet’s orbital speed and distance from the star first, taking the planet’s mass as small. Then find its mass in Jupiters, if the orbit is tipped ${T.tilt}° from flat on. 1 AU is 1.496 × $10^{8}$ km, a year is 365.25 days, and a Sun is 1048 Jupiters.`,
    parts: [
      ask('a', 'distance from the star', 'AU', ($) => separation($.M, $.P), [[($) => ($.P / 365.25) ** 2, 'Take the cube root.'], [($) => separation($.M, $.P) ** 1.5, 'a³ = MP², so take the cube root, not the square root.']]),
      ask('v', 'the planet’s speed', 'km/s', ($) => orbitSpeed(separation($.M, $.P), $.P), [[($) => orbitSpeed(separation($.M, $.P), $.P) / (2 * Math.PI), 'The way round is 2πa.']]),
      ask('m', 'the planet’s mass', 'Jupiters', ($) => (1048 * $.M * $.K) / 1000 / Math.sin(($.tilt * Math.PI) / 180) / orbitSpeed(separation($.M, $.P), $.P), [[($) => (1048 * $.K) / orbitSpeed(separation($.M, $.P), $.P) / Math.sin(($.tilt * Math.PI) / 180), 'The speeds are in different units. Put both in km/s.']], 0.04),
    ],
    hints: ['a³ = MP², in Suns, years and AU.', 'The planet goes round 2πa in one period.', 'Star’s mass × star’s speed = planet’s mass × planet’s speed. Divide what you see by the sine of the tilt first.'],
    steps: ($) => { const a = separation($.M, $.P); const v = orbitSpeed(a, $.P); const sn = Math.sin(($.tilt * Math.PI) / 180); return [String.raw`$a=\sqrt[3]{${$.M}\times${n3($.P / 365.25)}^2}=${n3(a)}$ AU`, String.raw`$v=\frac{2\pi a}{P}=${n3(v)}$ km/s`, String.raw`The star’s true speed is $${$.K}/\sin${$.tilt}°=${n3($.K / sn)}$ m/s`.replace('°', String.raw`^\circ`), String.raw`$m=\frac{${$.M}\times1048\times${n3($.K / sn / 1000)}}{${n3(v)}}=${n3((1.048 * $.M * $.K) / sn / v)}$ Jupiters`]; },
    second: ($) => { const P = $.P * 86400; const mu = 6.6743e-11 * $.M * 1.98841e30; const v = Math.cbrt((2 * Math.PI * mu) / P); const a = mu / v ** 2; return { a: a / 1.495978707e11, v: v / 1000, m: (($.K / Math.sin(($.tilt * Math.PI) / 180)) * $.M * 1048) / v }; },
  }),
  base('18', '2.2', 'doppler', {
    title: 'A star that spins', level: 2,
    vars: { who: choice(['sun', 'The Sun'], ['young', 'A young star like the Sun'], ['hot', 'A hot star']) },
    derive: ($) => ({ sun: { R: 1, P: 25 }, young: { R: 1, P: 2 }, hot: { R: 2.5, P: 0.8 } })[$.who],
    text: (T, $) => `${T.who} has a radius of ${$.R === 1 ? '1 Sun' : `${$.R} Suns`} and turns once in ${$.P} days. A Sun’s radius is 696,000 km. How fast does its equator move? One edge comes toward us and the other goes away. How wide does that smear a line at 500 nm, from edge to edge, in nm? Light travels at 299,792 km/s.`,
    parts: [
      ask('v', 'speed of the equator', 'km/s', ($) => (2 * Math.PI * $.R * 695700) / ($.P * 86400), [[($) => ($.R * 695700) / ($.P * 86400), 'The equator is 2πR long.'], [($) => (2 * Math.PI * $.R * 695700) / ($.P * 24), 'That is in km per hour.']]),
      ask('w', 'width of the smear', 'nm', ($) => (2 * 500 * 2 * Math.PI * $.R * 695700) / ($.P * 86400) / C, [[($) => (500 * 2 * Math.PI * $.R * 695700) / ($.P * 86400) / C, 'One edge moves it to the blue and the other to the red. Count both.']]),
    ],
    hints: ['The speed is the way round divided by the time of one turn.', 'Each edge shifts by λv/c, one to each side.'],
    steps: ($) => { const v = (2 * Math.PI * $.R * 695700) / ($.P * 86400); return [String.raw`$v=\frac{2\pi\times${n3($.R * 696000)}}{${$.P}\times86{,}400}=${n3(v)}$ km/s`, String.raw`$2\times500\times\frac{${n3(v)}}{299{,}792}=${n3((1000 * v) / C)}$ nm`, 'So the width of a line says how fast a star spins. The heat of the gas smears lines too, by about 0.01 nm.']; },
    second: ($) => { const spin = (2 * Math.PI) / ($.P * 86400); const v = spin * $.R * 695700; return { v, w: 500 * (1 + v / C) - 500 * (1 - v / C) }; },
  }),
  base('19', '2.4', 'magnitude', {
    title: 'Twins at different distances', level: 2,
    vars: { how: choice(['mag', 'mag'], ['ratio', 'ratio']), dm: choice([2, '2'], [3, '3'], [5, '5'], [6, '6']), d: range(20, 90, 10, 'light-years') },
    text: (T, $) => `Two stars are of exactly the same kind. The near one is ${T.d} light-years away. The far one looks ${$.how === 'mag' ? `${T.dm} magnitudes fainter` : `${say(brightnessRatio($.dm))} times fainter`}. How many times farther away is it? What is its distance in light-years?`,
    parts: [
      ask('k', 'ratio of distances', 'times', ($) => 10 ** ($.dm / 5), [[($) => brightnessRatio($.dm), 'That is the ratio of brightness. Light falls as the distance squared, so take the square root.'], [($) => $.dm, 'Magnitudes are not distances. Turn them into a factor first.']]),
      ask('D', 'its distance', 'light-years', ($) => $.d * 10 ** ($.dm / 5), [[($) => $.d * brightnessRatio($.dm), 'Take the square root of the ratio of brightness.']]),
    ],
    hints: ['Five magnitudes are a factor of 100 in light.', 'The same star looks 1/k² as bright when it is k times as far.'],
    steps: ($) => [String.raw`${$.how === 'mag' ? `${$.dm} magnitudes are a factor of $100^{${$.dm}/5}=${n3(brightnessRatio($.dm))}$ in light.` : `The light is ${say(brightnessRatio($.dm))} times less.`}`, String.raw`$\sqrt{${n3(brightnessRatio($.dm))}}=${n3(10 ** ($.dm / 5))}$ times as far, or ${say($.d * 10 ** ($.dm / 5))} light-years. This is how stars too far for parallax get a distance.`],
    second: ($) => { let [lo, hi] = [1, 1000]; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (5 * log10(m) < $.dm) lo = m; else hi = m; } return { k: lo, D: $.d * lo }; },
  }),
];
