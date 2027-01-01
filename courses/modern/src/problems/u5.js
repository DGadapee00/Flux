/** Unit 2 bank: speeds, color, momentum and energy near light speed. `second` finds each number another way. */
import { REST, gammaOf, merge, push } from '@flux/subjects/physics/modern-relativity.js';
import { bank, choice, n3, pick, range, val } from './kit.js';

const { list, q } = bank('u5');
export const U5 = list;
const { sqrt, tanh, atanh, abs, cosh, sinh, exp, log } = Math;
const c = 2.998e8;
const ME = REST.electron;
const b2 = (lo, hi, step = 0.01) => range(lo, hi, step);

q('1', '2.1', 'addspeeds', 1, {
  title: 'A probe from a fast ship', lab: 'add-speeds', varies: 'what is fired',
  vars: { what: choice(['probe', 'a probe'], ['dart', 'a dart'], ['can', 'a canister']), v: b2(0.3, 0.85), u: b2(0.3, 0.85) },
  text: (T) => `A ship passes at ${T.v}c and fires ${T.what} straight ahead. The crew measures its speed as ${T.u}c. How fast is it for us?`,
  parts: [val('w', 'speed for us', 'c', ($) => ($.u + $.v) / (1 + $.u * $.v), [[($) => $.u + $.v, 'Speeds add like that only when both are small. Divide by 1 + uv/c².'], [($) => ($.u + $.v) / (1 - $.u * $.v), 'The sign below is plus when both go the same way.']], { tol: 0.005 })],
  hints: ['The plain sum is too big. What divides it?', 'w = (u + v)/(1 + uv/c²), and with shares of c the c² drops out.'],
  steps: ($) => [String.raw`$1+uv = 1+${$.u}\times${$.v} = ${n3(1 + $.u * $.v)}$`, String.raw`$w = ${n3($.u + $.v)}/${n3(1 + $.u * $.v)} = ${n3(($.u + $.v) / (1 + $.u * $.v))}$`, 'It is below 1, as it must be.'],
  second: ($) => ({ w: tanh(atanh($.u) + atanh($.v)) }),
  sim: { scenario: 'probe', setup(s, $) { s.v = $.v; s.u = $.u; }, read: (x) => ({ w: x.w }) },
  cases: [['a probe at 0.5 from a ship at 0.8', { what: 'probe', v: 0.8, u: 0.5 }, { w: 0.9286 }]],
});
q('2', '2.1', 'postulate', 1, {
  title: 'The ship’s headlight', kind: 'conceptual', varies: 'which way the light goes',
  vars: { way: choice(['fore', 'ahead'], ['aft', 'behind']), v: b2(0.2, 0.9, 0.1) },
  text: (T) => `A ship goes past at ${T.v}c. It sends a flash of light straight ${T.way}. How fast does the flash go for us?`,
  parts: [pick('a', 'speed of the flash', [
    ['c', 'Exactly c', 'Put u = c into the rule, and the ship’s speed cancels. It works with a minus sign too.'],
    ['more', 'More than c', 'The plain sum would say so for a flash sent ahead. It fails at high speed.'],
    ['less', 'Less than c', 'The plain sum would say so for a flash sent behind. It fails at high speed.'],
    ['dep', 'It depends on how bright it is', 'Brightness says how much light there is. Every part of it goes at c.'],
  ], 'c')],
  hints: ['What does the second postulate say about who sends the light?', 'Try u = 1 in (u + v)/(1 + uv).'],
  steps: () => [String.raw`$w = \frac{c+v}{1+v/c} = c$`, 'The motion of the source does not change the speed. It does change the color.'],
  cases: [['a flash sent ahead', { way: 'fore', v: 0.5 }, { a: 'c' }]],
});
q('3', '2.1', 'addspeeds', 1, {
  title: 'Why nobody noticed', kind: 'conceptual', varies: 'the everyday case',
  vars: { who: choice(['train', 'A passenger walks forward in a fast train'], ['plane', 'A cart rolls up the aisle of an airliner'], ['gun', 'A jet fires a shell straight ahead']) },
  text: (T) => `${T.who}. We add the two speeds, and no measurement has ever caught us out. Why does the plain sum work here?`,
  parts: [pick('a', 'the reason', [
    ['tiny', 'The term uv/c² is far too small to measure', 'For speeds of a few hundred m/s it is near one part in a million million.'],
    ['slow', 'Relativity starts only near light speed', 'It holds at every speed. Its effects are small at low speed, and they never switch off.'],
    ['air', 'The motion is through air, not in space', 'The rule has nothing to do with air.'],
    ['same', 'Both move with Earth', 'The rule gives the same result in any frame that coasts.'],
  ], 'tiny')],
  hints: ['Look at the bottom line of the rule.', 'Put in 300 m/s twice. What is uv/c²?'],
  steps: () => [String.raw`$\frac{300\times300}{(3\times10^8)^2} = 10^{-12}$. The true sum differs from 600 m/s by less than a nanometre per second.`],
  cases: [['a walk in a train', { who: 'train' }, { a: 'tiny' }]],
});
q('4', '2.1', 'addspeeds', 2, {
  title: 'Two ships toward each other', varies: 'what passes',
  vars: { what: choice(['ships', 'Two ships'], ['bunch', 'Two bunches of protons'], ['jets', 'Two blobs of gas']), a: b2(0.4, 0.95), b: b2(0.4, 0.95) },
  text: (T) => `${T.what} head for each other. For us, one goes at ${T.a}c to the right and the other at ${T.b}c to the left. How fast does the gap between them close, by our measure? And how fast is one of them as seen from the other?`,
  parts: [
    val('gap', 'rate at which the gap closes for us', 'c', ($) => $.a + $.b, [[($) => ($.a + $.b) / (1 + $.a * $.b), 'That is the speed one sees for the other. The gap is between two things that we watch, and plain subtraction of places is fine.']], { tol: 0.005 }),
    val('rel', 'speed of one from the other', 'c', ($) => ($.a + $.b) / (1 + $.a * $.b), [[($) => $.a + $.b, 'Nothing passes a ship faster than light. Go into the ship’s frame.'], [($) => abs($.a - $.b) / (1 - $.a * $.b), 'They move toward each other, so the speeds add.']], { tol: 0.005 }),
  ],
  hints: ['The gap is no object. It may close faster than c.', 'For the second part, stand in one ship. We then move at its speed, and the other moves at its own speed past us.'],
  steps: ($) => [String.raw`Gap: $${$.a}+${$.b} = ${n3($.a + $.b)}$. Nothing moves at this speed, so no rule is broken.`, String.raw`$w = \frac{${n3($.a + $.b)}}{1+${n3($.a * $.b)}} = ${n3(($.a + $.b) / (1 + $.a * $.b))}$`],
  // Put both world lines through the transformation at two times.
  second: ($) => { const g = gammaOf($.a); const x = g * (-$.b - $.a); const t = g * (1 + $.a * $.b); return { gap: 1 * $.a - 1 * -$.b, rel: abs(x / t) }; },
  cases: [['0.9 and 0.8', { what: 'ships', a: 0.9, b: 0.8 }, { gap: 1.7, rel: 0.9884 }]],
});
q('5', '2.2', 'doppler', 2, {
  title: 'How fast is the quasar leaving?', varies: 'the line',
  vars: { line: choice(['hb', 'the blue-green line of hydrogen', 486.1], ['ha', 'the red line of hydrogen', 656.3], ['ca', 'a violet line of calcium', 393.4]), r: range(1.1, 2.4, 0.05) },
  derive: ($) => { const sent = { hb: 486.1, ha: 656.3, ca: 393.4 }[$.line]; return { sent, seen: Math.round(sent * $.r * 10) / 10 }; },
  text: (T, $) => `In a laboratory, ${T.line} is at ${$.sent} nm. In the light of a distant object it is at ${$.seen} nm. Treat this as motion straight away from us. How many times longer is the wave? What is the speed?`,
  parts: [
    val('k', 'seen ÷ sent', '', ($) => $.seen / $.sent, [[($) => $.sent / $.seen, 'Longer means a number above 1.']], { tol: 0.005 }),
    val('v', 'speed', 'c', ($) => { const k2 = ($.seen / $.sent) ** 2; return (k2 - 1) / (k2 + 1); }, [[($) => $.seen / $.sent - 1, 'That is the rule for slow sources. It passes 1 for a large shift.'], [($) => { const k = $.seen / $.sent; return (k - 1) / (k + 1); }, 'Square the ratio first. There is a root in the rule.']], { tol: 0.01 }),
  ],
  hints: ['Square both sides of the Doppler rule to lose the root.', 'With k for the ratio, β = (k² − 1)/(k² + 1).'],
  steps: ($) => { const k = $.seen / $.sent; return [String.raw`$k = ${$.seen}/${$.sent} = ${n3(k)}$, so $k^2 = ${n3(k * k)}$`, String.raw`$\frac{1+\beta}{1-\beta} = ${n3(k * k)}$`, String.raw`$\beta = \frac{${n3(k * k)}-1}{${n3(k * k)}+1} = ${n3((k * k - 1) / (k * k + 1))}$`, 'For far galaxies the stretch comes from the growth of space. This rule is for motion through space.']; },
  second: ($) => ({ k: exp(log($.seen) - log($.sent)), v: tanh(log($.seen / $.sent)) }),
  cases: [['hydrogen blue-green at a ratio of 1.5', { line: 'hb', r: 1.5 }, { k: 1.5, v: 0.3846 }]],
});
q('6', '2.2', 'doppler', 1, {
  title: 'What color is it now?', lab: 'doppler', varies: 'the lamp and its direction',
  vars: { way: choice(['to', 'toward us'], ['off', 'away from us']), nm: range(480, 660, 10, 'nm'), b: b2(0.05, 0.5) },
  derive: ($) => ({ s: $.way === 'to' ? -$.b : $.b }),
  text: (T) => `A lamp gives light of ${T.nm} nm. It moves straight ${T.way} at ${T.b}c. What wavelength do we measure?`,
  parts: [val('seen', 'wavelength we measure', 'nm', ($) => $.nm * sqrt((1 + $.s) / (1 - $.s)), [[($) => $.nm * sqrt((1 - $.s) / (1 + $.s)), 'Wrong way. Toward us makes waves shorter, and away makes them longer.'], [($) => $.nm * (1 + $.s), 'That leaves out the slow clock of the lamp.']], { tol: 0.004 })],
  hints: ['First decide: longer or shorter?', 'The factor is the root of (1 + β)/(1 − β) for a lamp that leaves. Turn it over for one that comes.'],
  steps: ($) => { const k = sqrt((1 + $.s) / (1 - $.s)); return [`It moves ${$.way === 'to' ? 'toward us, so the waves are shorter' : 'away, so the waves are longer'}.`, String.raw`The factor is $${n3(k)}$.`, String.raw`$\lambda = ${$.nm}\times${n3(k)} = ${n3($.nm * k)}$ nm`]; },
  second: ($) => ({ seen: $.nm * gammaOf($.b) * (1 + $.s) }),
  sim: { scenario: 'away', setup(s, $) { s.nm = $.nm; s.beta = $.s; }, read: (x) => ({ seen: x.seen }) },
  cases: [['600 nm, away at 0.28', { way: 'off', nm: 600, b: 0.28 }, { seen: 800 }]],
});
q('7', '2.2', 'doppler', 2, {
  title: 'A spinning star', kind: 'conceptual', varies: 'what turns',
  vars: { what: choice(['star', 'star'], ['disk', 'disk of gas around a black hole'], ['gal', 'spiral galaxy']) },
  text: (T) => `A ${T.what} turns, and we see it edge on. Its left side comes toward us. Its right side goes away. All of it gives off one sharp spectral line. What do we see, if the light of the whole thing enters one spectrograph?`,
  parts: [pick('a', 'the line', [
    ['wide', 'A broad line, spread to both sides', 'The left part is shifted to shorter waves and the right to longer. Together they smear the line out. Its width gives the speed of the turning.'],
    ['none', 'The same sharp line. The two shifts cancel', 'They cancel in the average. But the light is not averaged: each part lands at its own wavelength.'],
    ['red', 'The line shifted to longer waves', 'That is what the right side alone does.'],
    ['blue', 'The line shifted to shorter waves', 'That is what the left side alone does.'],
  ], 'wide')],
  hints: ['Treat the two sides as two lamps.', 'Where does each lamp’s light land on the detector?'],
  steps: () => ['Each strip of the turning thing has its own speed along our line of sight, and its own shift.', 'The line becomes a band from the fastest approach to the fastest retreat.'],
  cases: [['a star', { what: 'star' }, { a: 'wide' }]],
});
q('8', '2.2', 'doppler', 3, {
  title: 'Letters from home', varies: 'the destination',
  vars: { D: range(6, 30, 2, 'light-years'), b: choice([0.6, '0.6'], [0.8, '0.8'], [0.5, '0.5']) },
  text: (T) => `A ship flies to a planet ${T.D} light-years away at ${T.b}c. Earth sends one message a year, all the way. How many years does the trip take on the ship’s clock? At what rate do messages arrive on board? How many arrive before it lands?`,
  parts: [
    val('t', 'time on the ship', 'years', ($) => $.D / $.b / gammaOf($.b), [[($) => $.D / $.b, 'That is the time on Earth.']]),
    val('r', 'messages per ship year', '', ($) => sqrt((1 - $.b) / (1 + $.b)), [[($) => 1 / gammaOf($.b), 'That is how slow Earth’s clock runs. The messages also have to chase the ship.'], [($) => sqrt((1 + $.b) / (1 - $.b)), 'That would be the rate on the way home.']]),
    val('n', 'messages received', '', ($) => $.D / $.b - $.D, [[($) => $.D / $.b, 'Those are all the messages sent. The last ones are still on their way.']]),
  ],
  hints: ['A yearly message is a wave with a period of one year.', 'The count is the rate times the ship’s time. Check it from Earth: a message sent in the last D years is still on its way.'],
  steps: ($) => { const g = gammaOf($.b); const r = sqrt((1 - $.b) / (1 + $.b)); return [String.raw`Ship’s clock: $\frac{${$.D}}{${$.b}\times${n3(g)}} = ${n3($.D / $.b / g)}$ years`, String.raw`Rate: $\sqrt{\frac{1-${$.b}}{1+${$.b}}} = ${n3(r)}$ a year`, String.raw`Count: $${n3($.D / $.b / g)}\times${n3(r)} = ${n3($.D / $.b - $.D)}$`, String.raw`From Earth: $${n3($.D / $.b)}-${$.D} = ${n3($.D / $.b - $.D)}$. The same.`]; },
  second: ($) => { const t = ($.D * sqrt(1 - $.b ** 2)) / $.b; const n = $.D / $.b - $.D; return { t, r: n / t, n: t * exp(-atanh($.b)) }; },
  cases: [['12 light-years at 0.6', { D: 12, b: 0.6 }, { t: 16, r: 0.5, n: 8 }]],
});
q('9', '2.3', 'momentum', 1, {
  title: 'Momentum in a ring', varies: 'the particle',
  vars: { who: choice(['proton', 'proton', 938.3], ['electron', 'electron', 0.511], ['muon', 'muon', 105.7]), b: b2(0.3, 0.95) },
  derive: ($) => ({ m: { proton: 938.3, electron: 0.511, muon: 105.7 }[$.who] }),
  text: (T, $) => `${$.who === 'electron' ? 'An' : 'A'} ${T.who} has a rest energy of ${$.m} MeV. It moves at ${T.b}c. What is its momentum, in MeV/c?`,
  parts: [val('p', 'momentum', 'MeV/c', ($) => gammaOf($.b) * $.b * $.m, [[($) => $.b * $.m, 'That is mv. At this speed you need γmv.'], [($) => gammaOf($.b) * $.m, 'That is the total energy. Multiply by v/c.']])],
  hints: ['In these units, pc = γβ times mc².', 'Find γ first.'],
  steps: ($) => [String.raw`$\gamma = ${n3(gammaOf($.b))}$`, String.raw`$pc = ${n3(gammaOf($.b))}\times${$.b}\times${$.m} = ${n3(gammaOf($.b) * $.b * $.m)}$ MeV`],
  second: ($) => ({ p: $.m * sinh(atanh($.b)) }),
  cases: [['a proton at 0.8c', { who: 'proton', b: 0.8 }, { p: 1251.1 }]],
});
q('10', '2.3', 'energy', 1, {
  title: 'A cosmic-ray muon', varies: 'the particle',
  vars: { who: choice(['muon', 'muon', 105.7], ['pion', 'charged pion', 139.6], ['proton', 'proton', 938.3]), b: b2(0.6, 0.97) },
  derive: ($) => ({ m: { muon: 105.7, pion: 139.6, proton: 938.3 }[$.who] }),
  text: (T, $) => `A ${T.who} in a cosmic-ray shower goes at ${T.b}c. Its rest energy is ${$.m} MeV. Find its total energy and its kinetic energy.`,
  parts: [
    val('E', 'total energy', 'MeV', ($) => gammaOf($.b) * $.m, [[($) => gammaOf($.b) ** 2 * $.m, 'Take the root in γ.']]),
    val('K', 'kinetic energy', 'MeV', ($) => (gammaOf($.b) - 1) * $.m, [[($) => 0.5 * $.m * $.b ** 2, 'Newton’s ½mv² is too small at this speed.'], [($) => gammaOf($.b) * $.m, 'That still includes the rest energy.']]),
  ],
  hints: ['E = γmc².', 'Kinetic energy is what is left after you take away mc².'],
  steps: ($) => [String.raw`$\gamma = ${n3(gammaOf($.b))}$`, String.raw`$E = ${n3(gammaOf($.b))}\times${$.m} = ${n3(gammaOf($.b) * $.m)}$ MeV`, String.raw`$K = ${n3(gammaOf($.b) * $.m)}-${$.m} = ${n3((gammaOf($.b) - 1) * $.m)}$ MeV`],
  second: ($) => { const E = $.m * cosh(atanh($.b)); return { E, K: E - $.m }; },
  cases: [['a muon at 0.9c', { who: 'muon', b: 0.9 }, { E: 242.5, K: 136.8 }]],
});
q('11', '2.3', 'energy', 2, {
  title: 'Electrons in a tube', lab: 'push', varies: 'the machine',
  vars: { what: choice(['x', 'an X-ray tube'], ['em', 'an electron microscope'], ['dg', 'a small accelerator']), kV: range(60, 900, 10, 'kV') },
  // X-ray tubes reach about 450 kV, and most electron microscopes work between 60 and 300 kV.
  valid: ($) => $.kV <= { x: 450, em: 300, dg: 900 }[$.what],
  text: (T) => `In ${T.what}, electrons start at rest and cross a voltage of ${T.kV} kV. An electron’s rest energy is 511 keV. Find γ and the speed. What speed would Newton’s formula give?`,
  parts: [
    val('g', 'γ', '', ($) => 1 + $.kV / (ME * 1000), [[($) => $.kV / (ME * 1000), 'γ is the total energy over mc². Add the rest energy to the kinetic energy.']], { tol: 0.005 }),
    val('v', 'speed', 'c', ($) => sqrt(1 - 1 / (1 + $.kV / (ME * 1000)) ** 2), [[($) => sqrt((2 * $.kV) / (ME * 1000)), 'That is Newton’s answer.']], { tol: 0.005 }),
    val('n', 'Newton’s answer', 'c', ($) => sqrt((2 * $.kV) / (ME * 1000)), [[($) => sqrt($.kV / (ME * 1000)), 'From K = ½mv², v² is 2K/m.']]),
  ],
  hints: ['Crossing 100 kV gives an electron 100 keV.', 'γ = 1 + K/mc². Then turn γ into a speed.'],
  steps: ($) => { const g = 1 + $.kV / 511; return [String.raw`$\gamma = 1+${$.kV}/511 = ${n3(g)}$`, String.raw`$\beta = \sqrt{1-1/${n3(g)}^2} = ${n3(sqrt(1 - 1 / g ** 2))}$`, String.raw`Newton: $\sqrt{2\times${$.kV}/511} = ${n3(sqrt((2 * $.kV) / 511))}$`]; },
  second: ($) => { const r = push({ E0: ME, K: $.kV / 1000 }); return { g: cosh(atanh(r.beta)), v: r.pc / r.E, n: r.newton }; },
  sim: { scenario: 'tube', setup(s, $) { s.logK = Math.log10($.kV / 1000); }, read: (x) => ({ g: x.gamma, v: x.beta, n: x.newton }) },
  cases: [['a 511 kV machine, near enough', { what: 'dg', kV: 510 }, { g: 1.998, v: 0.8657, n: 1.413 }]],
});
q('12', '2.3', 'energy', 2, {
  title: 'What does a bigger machine buy?', kind: 'conceptual', varies: 'the machine',
  vars: { what: choice(['ring', 'A ring raises its protons from 450 GeV to 6800 GeV'], ['lin', 'A long accelerator raises its electrons from 1 GeV to 50 GeV']) },
  text: (T) => `${T.what}. What happens to their speed and to their momentum?`,
  parts: [pick('a', 'the change', [
    ['p', 'The speed hardly changes. The momentum grows about as much as the energy', 'Both energies are far above mc². Then E is close to pc, and the speed is already at the edge of c.'],
    ['both', 'Both grow about as much as the energy', 'The speed has no room to grow. It was above 0.999c already.'],
    ['root', 'The speed grows with the square root of the energy', 'That is Newton’s rule. It would give a speed far above c.'],
    ['none', 'Neither changes much, since c is the limit', 'The limit is on speed. Momentum has no limit.'],
  ], 'p')],
  hints: ['Compare the energy with mc². A proton has 0.938 GeV, and an electron 0.000511 GeV.', 'Look at E² = (pc)² + (mc²)² when the last term is tiny.'],
  steps: () => ['When E is far above mc², the triangle of E, pc and mc² is a needle. So E and pc grow together.', 'The speed is pc/E, and it is already almost 1.'],
  cases: [['the proton ring', { what: 'ring' }, { a: 'p' }]],
});
q('13', '2.3', 'energy', 2, {
  title: 'From a curved track to an energy', varies: 'the particle',
  vars: { who: choice(['proton', 'proton', 938.3], ['kaon', 'charged kaon', 493.7], ['pion', 'charged pion', 139.6]), p: range(200, 3000, 50, 'MeV/c') },
  derive: ($) => ({ m: { proton: 938.3, kaon: 493.7, pion: 139.6 }[$.who] }),
  text: (T, $) => `The curve of a track in a magnet gives a momentum of ${T.p} MeV/c. The particle is a ${T.who}, with a rest energy of ${$.m} MeV. Find its total energy, its kinetic energy and its speed.`,
  parts: [
    val('E', 'total energy', 'MeV', ($) => sqrt($.p ** 2 + $.m ** 2), [[($) => $.p + $.m, 'They add as squares, like the sides of a right triangle.']]),
    val('K', 'kinetic energy', 'MeV', ($) => sqrt($.p ** 2 + $.m ** 2) - $.m, [[($) => $.p ** 2 / (2 * $.m), 'p²/2m is Newton’s rule.'], [($) => sqrt($.p ** 2 + $.m ** 2), 'Take away the rest energy.']]),
    val('v', 'speed', 'c', ($) => $.p / sqrt($.p ** 2 + $.m ** 2), [[($) => $.p / $.m, 'That is γβ. Divide the momentum by the total energy.']], { tol: 0.01 }),
  ],
  hints: ['E² = (pc)² + (mc²)².', 'The speed is pc/E.'],
  steps: ($) => { const E = sqrt($.p ** 2 + $.m ** 2); return [String.raw`$E = \sqrt{${$.p}^2+${$.m}^2} = ${n3(E)}$ MeV`, String.raw`$K = ${n3(E)}-${$.m} = ${n3(E - $.m)}$ MeV`, String.raw`$\beta = ${$.p}/${n3(E)} = ${n3($.p / E)}$`]; },
  second: ($) => { const y = Math.asinh($.p / $.m); return { E: $.m * cosh(y), K: $.m * 2 * sinh(y / 2) ** 2, v: tanh(y) }; },
  cases: [['a proton with 1000 MeV/c', { who: 'proton', p: 1000 }, { E: 1371.3, K: 433.0, v: 0.7292 }]],
});
q('14', '2.4', 'massenergy', 1, {
  title: 'The mass a power plant loses', varies: 'the source of power',
  vars: { what: choice(['nuc', 'A nuclear reactor makes heat'], ['coal', 'The fire in a coal plant makes heat'], ['dam', 'The water behind a dam gives up energy']), P: range(0.5, 4, 0.1, 'GW', 1e9), d: range(10, 300, 10, 'days') },
  text: (T) => `${T.what} at a rate of ${T.P} GW for ${T.d} days. How much energy is that? By how many grams is the mass of the system lower afterward? Use c = 2.998 × 10⁸ m/s.`,
  parts: [
    val('E', 'energy', 'J', ($) => $.P * $.d * 86400, [[($) => $.P * $.d * 3600, 'A day has 86,400 seconds.'], [($) => $.P * $.d, 'Turn days into seconds.']]),
    val('m', 'mass lost', 'g', ($) => (1000 * $.P * $.d * 86400) / c ** 2, [[($) => ($.P * $.d * 86400) / c ** 2, 'That is in kilograms.']]),
  ],
  hints: ['Energy is power times time.', 'm = E/c².'],
  steps: ($) => [String.raw`$E = ${n3($.P)}\times${$.d}\times86{,}400 = ${n3($.P * $.d * 86400)}$ J`, String.raw`$m = \frac{${n3($.P * $.d * 86400)}}{(2.998\times10^8)^2} = ${n3(($.P * $.d * 86400) / c ** 2)}$ kg, or $${n3((1000 * $.P * $.d * 86400) / c ** 2)}$ g`, 'The rule is the same for coal and for uranium. Coal loses as much mass for each joule. But it takes far more coal, so nobody can weigh the loss.'],
  second: ($) => { const mev = ($.P * $.d * 86400) / 1.602176634e-13; return { E: $.P * $.d * 24 * 3600, m: (mev / 931.49410242) * 1.6605390666e-24 }; },
  cases: [['1 GW for 100 days', { what: 'nuc', P: 1, d: 100 }, { E: 8.64e15, m: 96.13 }]],
});
q('15', '2.4', 'massenergy', 1, {
  title: 'Which one weighs more?', kind: 'conceptual', varies: 'the pair',
  vars: { pair: choice(['spring', 'a wound clock spring, or the same spring unwound'], ['tea', 'a sealed flask of hot tea, or the same flask cold'], ['cell', 'a charged battery, or the same battery after use']) },
  text: (T) => `Take ${T.pair}. Nothing is added and nothing leaks out but energy. With a perfect scale, which has more mass?`,
  parts: [pick('a', 'the heavier one', [
    ['first', 'The first. It holds more energy', 'Every joule inside adds 1/c² to the mass. For these it is far below what any scale can show.'],
    ['same', 'They are the same. They have the same atoms', 'The atoms are the same, but their energy is not. Mass counts all the energy inside.'],
    ['second', 'The second', 'It gave energy away, and mass went with it.'],
    ['nuc', 'Neither. Only nuclear energy has mass', 'Energy of every kind counts. Nuclear energies are large enough to show in the measured masses of atoms.'],
  ], 'first')],
  hints: ['E = mc² does not ask what kind of energy it is.', 'Which one holds more energy?'],
  steps: () => [String.raw`$\Delta m = \Delta E/c^2$. Heat a litre of tea by 80 °C and you add about $3\times10^5$ J, or $4\times10^{-12}$ kg.`],
  cases: [['the spring', { pair: 'spring' }, { a: 'first' }]],
});
q('16', '2.4', 'massenergy', 3, {
  title: 'A particle falls apart', varies: 'the parent',
  vars: { who: choice(['pi', 'charged pion', 139.6], ['k', 'charged kaon', 493.7]), what: choice(['rest', 'comes to rest in a block of metal'], ['trap', 'is stopped in a detector']) },
  derive: ($) => ({ M: { pi: 139.6, k: 493.7 }[$.who], m: 105.7 }),
  text: (T, $) => `A ${T.who} (${$.M} MeV) ${T.what}. It decays into a muon (105.7 MeV) and a neutrino, whose mass is next to nothing. Find the momentum of the muon and its kinetic energy.`,
  parts: [
    val('p', 'momentum', 'MeV/c', ($) => ($.M ** 2 - $.m ** 2) / (2 * $.M), [[($) => $.M - $.m, 'That is all the energy set free. Momentum must cancel too.'], [($) => ($.M - $.m) / 2, 'The two share momentum equally, and not the energy.']], { tol: 0.01 }),
    val('K', 'kinetic energy of the muon', 'MeV', ($) => ($.M - $.m) ** 2 / (2 * $.M), [[($) => $.M - $.m, 'The neutrino takes a share, and it is the larger one.'], [($) => ($.M - $.m) / 2, 'Equal momentum is not equal energy.']]),
  ],
  hints: ['The parent was at rest. So the two fly apart with equal momenta p.', 'The neutrino has energy pc. The muon has √(p² + m²). Together they make M.'],
  steps: ($) => { const p = ($.M ** 2 - $.m ** 2) / (2 * $.M); return [String.raw`Energy: $p+\sqrt{p^2+m^2} = M$. Move $p$ across and square: $m^2 = M^2-2Mp$.`, String.raw`$p = \frac{${$.M}^2-${$.m}^2}{2\times${$.M}} = ${n3(p)}$ MeV/c`, String.raw`Muon: $${$.M}-${n3(p)} = ${n3($.M - p)}$ MeV in all, and $${n3($.M - p - $.m)}$ MeV of it is kinetic.`, 'The muon has one definite energy every time. That is the mark of a decay into two.']; },
  second: ($) => { let [lo, hi] = [0, $.M]; for (let i = 0; i < 90; i++) { const p = (lo + hi) / 2; if (p + sqrt(p * p + $.m ** 2) > $.M) hi = p; else lo = p; } return { p: lo, K: sqrt(lo * lo + $.m ** 2) - $.m }; },
  cases: [['a pion at rest', { who: 'pi', what: 'rest' }, { p: 29.78, K: 4.116 }]],
});
q('17', '2.4', 'invariant', 3, {
  title: 'How much beam to make it?', lab: 'collide', varies: 'what is made',
  vars: { what: choice(['anti', 'a new proton and an antiproton', 1.8765], ['pi0', 'a neutral pion', 0.135], ['phi', 'a phi meson', 1.0195]) },
  derive: ($) => ({ X: { anti: 1.8765, pi0: 0.135, phi: 1.0195 }[$.what], m: 0.938272 }),
  text: (T, $) => `A beam of protons strikes protons at rest. We want to make ${T.what}, which takes ${$.X} GeV of new mass. Both protons must still be there afterward. A proton is 0.9383 GeV. What is the smallest total mass the two must make together? What kinetic energy must the beam have?`,
  parts: [
    val('M', 'mass needed', 'GeV', ($) => 2 * $.m + $.X, [[($) => $.X, 'The two protons are still there afterward. Count them.']], { tol: 0.005 }),
    val('K', 'kinetic energy of a beam proton', 'GeV', ($) => ($.X * (4 * $.m + $.X)) / (2 * $.m), [[($) => $.X, 'That would do for two beams that meet with equal momenta. Here the debris must keep moving.'], [($) => (2 * $.m + $.X) ** 2 / (2 * $.m) - $.m, 'That is the total energy of the beam proton. Take away its rest energy.']]),
  ],
  hints: ['At the limit everything moves off together as one lump of mass M.', 'With a target at rest, M² = 2m² + 2mE, where E is the beam proton’s total energy.'],
  steps: ($) => { const M = 2 * $.m + $.X; const E = (M * M - 2 * $.m ** 2) / (2 * $.m); return [String.raw`$M = 2\times0.9383+${$.X} = ${n3(M)}$ GeV`, String.raw`$M^2 = (E+m)^2-p^2 = 2m^2+2mE$`, String.raw`$E = \frac{${n3(M)}^2-2\times0.9383^2}{2\times0.9383} = ${n3(E)}$ GeV`, String.raw`$K = ${n3(E)}-0.9383 = ${n3(E - $.m)}$ GeV, and ${$.X} GeV of that became mass.`]; },
  second: ($) => { let [lo, hi] = [0, 60]; for (let i = 0; i < 90; i++) { const p = (lo + hi) / 2; if (merge({ m1: $.m, p1: p, m2: $.m, p2: 0 }).M > 2 * $.m + $.X) hi = p; else lo = p; } return { M: merge({ m1: $.m, p1: lo, m2: $.m, p2: 0 }).M, K: sqrt(lo * lo + $.m ** 2) - $.m }; },
  sim: { scenario: 'fixed', setup(s, $) { const E = ((2 * $.m + $.X) ** 2 - 2 * $.m ** 2) / (2 * $.m); s.p1 = sqrt(E * E - $.m ** 2); s.p2 = 0; }, read: (x) => ({ M: x.M }) },
  cases: [['the antiproton', { what: 'anti' }, { M: 3.753, K: 5.63 }]],
});
q('18', '2.4', 'invariant', 2, {
  title: 'Two lumps become one', lab: 'collide', varies: 'what collides',
  vars: { what: choice(['nuc', 'particles'], ['clump', 'clumps of matter']), m: range(0.5, 2, 0.1, 'GeV/c²'), p: range(0.5, 6, 0.1, 'GeV/c') },
  text: (T) => `Two equal ${T.what} have a mass of ${T.m} GeV/c² each. One is at rest. The other hits it with a momentum of ${T.p} GeV/c, and they stick. Find the mass of the lump and its speed.`,
  parts: [
    val('M', 'mass of the lump', 'GeV/c²', ($) => sqrt(2 * $.m * ($.m + sqrt($.m ** 2 + $.p ** 2))), [[($) => 2 * $.m, 'Mass is not added up piece by piece. Some of the energy of motion becomes mass.'], [($) => $.m + sqrt($.m ** 2 + $.p ** 2), 'That is the total energy. Take the momentum out, as squares.']]),
    val('v', 'speed of the lump', 'c', ($) => $.p / ($.m + sqrt($.m ** 2 + $.p ** 2)), [[($) => $.p / (2 * $.m), 'That is momentum over the two masses, as Newton would do it.']]),
  ],
  hints: ['Add the energies and add the momenta. Both are kept.', 'M² = E² − p², and the speed is p/E.'],
  steps: ($) => { const E1 = sqrt($.m ** 2 + $.p ** 2); const E = $.m + E1; return [String.raw`The mover’s energy: $\sqrt{${n3($.m)}^2+${n3($.p)}^2} = ${n3(E1)}$ GeV. The total is $${n3(E)}$ GeV.`, String.raw`$M = \sqrt{${n3(E)}^2-${n3($.p)}^2} = ${n3(sqrt(E * E - $.p ** 2))}$ GeV`, String.raw`$\beta = ${n3($.p)}/${n3(E)} = ${n3($.p / E)}$`]; },
  // The lump moves at half the rapidity of the one that came in.
  second: ($) => { const y = Math.asinh($.p / $.m); return { M: 2 * $.m * cosh(y / 2), v: tanh(y / 2) }; },
  sim: { scenario: 'lumps', setup(s, $) { Object.assign(s, { m1: $.m, m2: $.m, p1: $.p, p2: 0 }); }, read: (x) => ({ M: x.M, v: x.beta }) },
  cases: [['mass 1 and momentum 0.75', { what: 'nuc', m: 1, p: 0.75 }, { M: 2.1213, v: 0.3333 }]],
});
q('19', '2.3', 'energy', 1, {
  title: 'No mass, and still a push', kind: 'conceptual', varies: 'what the light meets',
  vars: { what: choice(['sail', 'A beam of light pushes a thin sail in space'], ['atom', 'A beam of light slows down a cloud of atoms'], ['dust', 'Sunlight pushes the dust of a comet outward']) },
  text: (T) => `${T.what}. But light has no mass. How can it have momentum?`,
  parts: [pick('a', 'the answer', [
    ['E', 'Momentum goes with energy. With m = 0, p is E/c', 'Put m = 0 in E² = (pc)² + (mc²)². You found the same E/c for light waves in PHY 2049.'],
    ['mv', 'It has none. The push is from heat', 'The push is there with a perfect mirror, which takes up no heat.'],
    ['small', 'It has a tiny mass, too small to notice', 'Something with mass cannot go at c. Light needs no mass to have momentum.'],
    ['gam', 'Its momentum is γmv, with γ infinite, so it is infinite', 'Infinity times zero tells you nothing. Use the other formula, with E and p.'],
  ], 'E')],
  hints: ['p = γmv is no use for a thing with m = 0 and v = c.', 'Use the relation that has E, p and m and no speed in it.'],
  steps: () => [String.raw`$E^2 = (pc)^2+0$, so $p = E/c$.`, 'A reflected beam gives twice that.'],
  cases: [['the sail', { what: 'sail' }, { a: 'E' }]],
});
q('20', '2.3', 'energy', 3, {
  title: 'The last one percent', varies: 'the particle',
  vars: { who: choice(['proton', 'proton', 938.3], ['electron', 'electron', 0.511], ['muon', 'muon', 105.7]), a: choice([0.8, '0.8'], [0.9, '0.9'], [0.95, '0.95']) },
  derive: ($) => ({ m: { proton: 938.3, electron: 0.511, muon: 105.7 }[$.who] }),
  text: (T, $) => `${$.who === 'electron' ? 'An' : 'A'} ${T.who} has a rest energy of ${$.m} MeV. How much work takes it from ${T.a}c to 0.99c? How much more takes it from 0.99c to 0.999c?`,
  parts: [
    val('w1', 'first step', 'MeV', ($) => (gammaOf(0.99) - gammaOf($.a)) * $.m, [[($) => 0.5 * $.m * (0.99 ** 2 - $.a ** 2), 'Work is the change in (γ − 1)mc², not in ½mv².'], [($) => (gammaOf(0.99) - 1) * $.m, 'That is the work from rest. Take away what it had already.']]),
    val('w2', 'second step', 'MeV', ($) => (gammaOf(0.999) - gammaOf(0.99)) * $.m, [[($) => 0.5 * $.m * (0.999 ** 2 - 0.99 ** 2), 'The speed hardly grows, but γ triples.']]),
  ],
  hints: ['Work equals the change in kinetic energy, (γ − 1)mc².', 'The −1 cancels when you subtract.'],
  steps: ($) => [String.raw`$\gamma$ is $${n3(gammaOf($.a))}$, then $7.089$, then $22.37$`, String.raw`First: $(7.089-${n3(gammaOf($.a))})\times${$.m} = ${n3((gammaOf(0.99) - gammaOf($.a)) * $.m)}$ MeV`, String.raw`Second: $(22.37-7.089)\times${$.m} = ${n3((gammaOf(0.999) - gammaOf(0.99)) * $.m)}$ MeV`, 'Less than one percent more speed costs more than everything before it.'],
  // Work as the integral of v dp, with p = mc sinh y.
  second: ($) => { const W = (a, b) => { const [y0, y1] = [atanh(a), atanh(b)]; const N = 400; const h = (y1 - y0) / N; let s = sinh(y0) + sinh(y1); for (let i = 1; i < N; i++) s += (i % 2 ? 4 : 2) * sinh(y0 + i * h); return ($.m * s * h) / 3; }; return { w1: W($.a, 0.99), w2: W(0.99, 0.999) }; },
  cases: [['a proton from 0.9', { who: 'proton', a: 0.9 }, { w1: 4499, w2: 14335 }]],
});
