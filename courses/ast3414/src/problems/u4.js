/** Unit 4 bank: measuring the universe with lamps and rulers. `second` finds each number another way. */
import { ARCSEC, C_KMS, LY_PER_PC, STANDARD, comoving, comovingCheck, hubbleTime, modulus, rate, simpson } from '@flux/subjects/physics/cosmos.js';
import { choice, inUnit, known, n3, num, pick, r3, range } from './kit.js';

const base = inUnit('u4');
const { sqrt, log10, PI, exp, log, round } = Math;
const PEAK = -19.3;
const DH = C_KMS / 70;
const OURS = { H: 70, m: 0.31, r: 0, L: 0.69 };
const PLAIN = { H: 70, m: 1, r: 0, L: 0 };
const zs = choice([0.1, 'z = 0.1'], [0.3, 'z = 0.3'], [0.5, 'z = 0.5'], [0.8, 'z = 0.8'], [1, 'z = 1'], [1.5, 'z = 1.5']);
const NOW = Object.fromEntries([0.1, 0.3, 0.5, 0.8, 1, 1.5, 2, 3, 6].map((z) => [z, comoving(z, STANDARD)]));
const num0 = (x) => round(x).toLocaleString('en-US');
const THING = { gal: ['a large spiral galaxy', 30], gro: ['a group of galaxies', 400], clu: ['a young cluster of galaxies', 1000], dwf: ['a young galaxy', 3] };
const thing = choice(...Object.entries(THING).map(([k, [name]]) => [k, name]));
const RATES = { ladder: ['the supernova ladder', 73.5, 0.8], cmb: ['the microwave sky', 67.4, 0.5], giant: ['the ladder with red giant stars', 69.8, 1.9] };
const PAIRS = { a: ['ladder', 'cmb'], b: ['giant', 'cmb'], c: ['ladder', 'giant'] };

export const U4 = [
  base('1', '4.1', 'brightness', {
    title: 'How far is the flash?',
    vars: { m: range(16, 25, 0.1), z: choice([0.05, 'z = 0.05'], [0.2, 'z = 0.2'], [0.5, 'z = 0.5'], [1, 'z = 1']), stuff: choice(['a spiral galaxy', 'a spiral galaxy'], ['an elliptical galaxy', 'an elliptical galaxy'], ['a small irregular galaxy', 'a small irregular galaxy']) },
    valid: ($) => { const d = 10 ** (($.m - PEAK - 25) / 5) / (1 + $.z); const t = comoving($.z, OURS); return d > 0.85 * t && d < 1.15 * t; },
    text: (T, $) => `A Type Ia supernova in ${T.stuff} at ${T.z} reaches magnitude ${$.m.toFixed(1)}. At 10 parsecs such a supernova would have −19.3. What is its distance by brightness? How far away is its galaxy now, in flat space?`,
    parts: [
      num('D', ($) => 10 ** (($.m - PEAK - 25) / 5), 'Mpc', { label: 'distance by brightness', traps: [[($) => 10 ** (($.m + PEAK + 25) / 5), 'M is negative, so m − M is larger than m.'], [($) => 10 ** (($.m - PEAK - 25) / 2.5), 'Distance goes with the magnitude over 5. Brightness goes with it over 2.5.']] }),
      num('now', ($) => 10 ** (($.m - PEAK - 25) / 5) / (1 + $.z), 'Mpc', { label: 'distance now', traps: [[($) => 10 ** (($.m - PEAK - 25) / 5) * (1 + $.z), 'The lamp looks farther than it is. Divide by 1 + z.'], [($) => 10 ** (($.m - PEAK - 25) / 5) / (1 + $.z) ** 2, 'That is the distance then.']] }),
    ],
    hints: ['m − M = 5 log₁₀(D/10 pc). One Mpc is a million pc.', 'Distance now = distance by brightness ÷ (1 + z).'],
    steps: ($) => { const D = 10 ** (($.m - PEAK - 25) / 5); return [String.raw`$m-M = ${$.m.toFixed(1)}+19.3 = ${($.m - PEAK).toFixed(1)}$`, String.raw`$D_L = 10\times10^{${($.m - PEAK).toFixed(1)}/5}$ pc $= ${n3(D)}$ Mpc`, String.raw`Now: $${n3(D)}/${1 + $.z} = ${n3(D / (1 + $.z))}$ Mpc`]; },
    second: ($) => { const D = exp(((($.m - PEAK) / 5) + 1) * log(10)) / 1e6; return { D, now: D - (D * $.z) / (1 + $.z) }; },
    cases: known({ m: 22.9, z: 0.5, stuff: 'a spiral galaxy' }, { D: 2754, now: 1836 }),
  }),
  base('2', '4.1', 'brightness', {
    title: 'Where does the light go?', kind: 'conceptual',
    vars: { w: choice(['e', 'each photon arrives with less energy than it had'], ['r', 'fewer photons arrive each second than left toward us']) },
    text: (T) => `A lamp at z = 1 looks fainter than a lamp at the same distance now in still space. One reason is that ${T.w}. Why is that so?`,
    parts: [pick('a', 'the cause', [
      ['stretch', 'Its wave was stretched on the way', 'Right for the energy. Twice the wavelength is half the energy.'],
      ['gaps', 'The gaps between photons were stretched on the way', 'Right for the rate. Two photons sent one second apart arrive two seconds apart.'],
      ['dust', 'Dust took some of the light', 'Dust can do that too, but this loss happens in perfectly clean space.'],
      ['sphere', 'The light is spread over a larger sphere', 'True, and already counted in the distance now. It is a third effect.'],
    ], ($) => ($.w === 'e' ? 'stretch' : 'gaps'))],
    hints: ['Space grows by 1 + z while the light is under way. What does it stretch?', 'There are two lengths to stretch: a wave, and the gap between one photon and the next.'],
    steps: ($) => [$.w === 'e' ? 'The energy of a photon is hc/λ. The wavelength doubled, so the energy halved.' : 'The distance from one photon to the next doubled, so they arrive at half the rate.', 'The two effects together make the lamp 4 times fainter at z = 1.'],
    cases: known({ w: 'e' }, { a: 'stretch' }),
  }),
  base('3', '4.1', 'brightness', {
    title: 'Explosions in slow motion',
    vars: { z: range(0.2, 1.8, 0.1), days: range(15, 24, 1, 'days'), stuff: choice(['a certain type of supernova', 'a certain type of supernova'], ['a certain type of flare in a quasar', 'a certain type of flare in a quasar'], ['a certain type of star torn up by a black hole', 'a certain type of star torn up by a black hole']) },
    text: (T, $) => `Near us, ${T.stuff} takes ${$.days} days to fade to half its light. The same type is seen at z = ${$.z}. How long does the fading take there, as we see it? By what factor is its light weakened by the two stretches, of the waves and of the gaps between photons, together?`,
    parts: [
      num('t', ($) => $.days * (1 + $.z), 'days', { label: 'fading time seen', traps: [[($) => $.days / (1 + $.z), 'Photons arrive farther apart than they left. Everything looks slower.'], [($) => $.days * $.z, 'Use 1 + z.']] }),
      num('f', ($) => (1 + $.z) ** 2, 'times', { label: 'weakened by', traps: [[($) => 1 + $.z, 'That is one of the two.']] }),
    ],
    hints: ['The gap between two photons grows by 1 + z. So does any stretch of time we watch.', 'One factor for the energy and one for the rate.'],
    steps: ($) => [String.raw`$${$.days}\times${r3(1 + $.z)} = ${n3($.days * (1 + $.z))}$ days`, String.raw`$${r3(1 + $.z)}^2 = ${n3((1 + $.z) ** 2)}$`, 'This slow motion has been seen. It shows that redshift is a stretch and not a tiring of the light.'],
    second: ($) => { const a = 1 / (1 + $.z); return { t: $.days / a, f: 1 / a / a }; },
    cases: known({ z: 0.5, days: 20, stuff: 'a certain type of supernova' }, { t: 30, f: 2.25 }),
  }),
  base('4', '4.1', 'brightness', {
    title: 'From magnitudes to light',
    vars: { dm: range(0.3, 3.9, 0.2, 'magnitudes'), stuff: choice(['supernovae of the same type', 'supernovae of the same type'], ['Cepheids of the same period', 'Cepheids of the same period'], ['red giants of the same power', 'red giants of the same power']) },
    text: (T, $) => `Two ${T.stuff} are ${$.dm} magnitudes apart on the sky. How many times more light do we get from the brighter one? How many times farther is the fainter one, by brightness?`,
    parts: [
      num('F', ($) => 10 ** ($.dm / 2.5), 'times', { label: 'more light', traps: [[($) => 10 ** $.dm, 'Five magnitudes are a factor of 100, so divide by 2.5 in the power.']] }),
      num('D', ($) => 10 ** ($.dm / 5), 'times', { label: 'farther', traps: [[($) => 10 ** ($.dm / 2.5), 'That is the ratio of the light. Distance goes with its square root.']] }),
    ],
    hints: ['Light ratio = 10^(Δm/2.5).', 'Light falls as distance squared.'],
    steps: ($) => [String.raw`$10^{${$.dm}/2.5} = ${n3(10 ** ($.dm / 2.5))}$`, String.raw`$\sqrt{${n3(10 ** ($.dm / 2.5))}} = ${n3(10 ** ($.dm / 5))}$`],
    second: ($) => { const F = 100 ** ($.dm / 5); return { F, D: sqrt(F) }; },
    cases: known({ dm: 2.5, stuff: 'supernovae of the same type' }, { F: 10, D: 3.1623 }),
  }),
  base('5', '4.1', 'brightness', {
    title: 'Put the distances in order', kind: 'conceptual',
    vars: { z: choice([0.5, 'z = 0.5'], [1, 'z = 1'], [3, 'z = 3']) },
    text: (T) => `For a galaxy at ${T.z} in flat space, which order is right, from small to large?`,
    parts: [pick('a', 'the order', [
      ['tnb', 'Distance then, distance now, distance by brightness', 'Yes. Each is 1 + z times the one before.'],
      ['ntb', 'Distance now, distance then, distance by brightness', 'The galaxy was nearer when its light left.'],
      ['bnt', 'Distance by brightness, distance now, distance then', 'The stretches make the lamp look fainter and so farther than it is.'],
      ['eq', 'All three are equal', 'That holds only in the limit of small z.'],
    ], 'tnb')],
    hints: ['Space grew while the light flew. Was the galaxy nearer or farther then?', 'Do the two stretches make the lamp look brighter or fainter?'],
    steps: ($) => [`The factor between neighbors is 1 + z = ${1 + $.z}. So the largest is ${r3((1 + $.z) ** 2)} times the smallest.`],
    cases: known({ z: 1 }, { a: 'tnb' }),
  }),
  base('6', '4.2', 'supernova', {
    title: 'Dimmer than a matter universe', level: 3, lab: 'candle',
    vars: { z: zs },
    valid: ($) => $.z > 0.2,
    derive: ($) => ({ D: (1 + $.z) * comoving($.z, OURS) }),
    text: (T, $) => `In a flat universe of matter only, the distance now is 2(c/H₀)[1 − 1/√(1 + z)]. Take c/H₀ = 4283 Mpc. What is the distance by brightness at ${T.z} there? Supernovae at this redshift show ${num0($.D)} Mpc. What percentage of the light of the matter universe do we get?`,
    parts: [
      num('P', ($) => 2 * DH * (1 + $.z) * (1 - 1 / sqrt(1 + $.z)), 'Mpc', { label: 'matter only', traps: [[($) => 2 * DH * (1 - 1 / sqrt(1 + $.z)), 'That is the distance now. Multiply by 1 + z for the brightness.']] }),
      num('s', ($) => 100 * ((2 * DH * (1 + $.z) * (1 - 1 / sqrt(1 + $.z))) / $.D) ** 2, '%', { label: 'share of the light', traps: [[($) => 100 * ((2 * DH * (1 + $.z) * (1 - 1 / sqrt(1 + $.z))) / $.D), 'Light goes as 1 over the distance squared.'], [($) => 100 / ((2 * DH * (1 + $.z) * (1 - 1 / sqrt(1 + $.z))) / $.D) ** 2, 'The real one is farther, so we get less light.']] }),
    ],
    hints: ['Distance by brightness = (1 + z) × distance now.', 'Light goes as 1/D².'],
    steps: ($) => { const P = 2 * DH * (1 + $.z) * (1 - 1 / sqrt(1 + $.z)); return [String.raw`Now: $8566\,(1-1/\sqrt{${1 + $.z}}) = ${n3(P / (1 + $.z))}$ Mpc`, String.raw`By brightness: $${1 + $.z}\times${n3(P / (1 + $.z))} = ${n3(P)}$ Mpc`, String.raw`Light: $(${n3(P)}/${round($.D)})^2 = ${n3((P / $.D) ** 2)}$`]; },
    second: ($) => { const P = (1 + $.z) * comovingCheck($.z, PLAIN); return { P, s: 100 * 10 ** (-(modulus($.D) - modulus(P)) / 2.5) }; },
    sim: { scenario: 'ours', setup(s, $) { s.z = $.z; }, read: (c) => ({ P: c.plain, s: 100 * c.share }) },
    cases: known({ z: 1 }, { P: 5018, s: 58.34 }),
  }),
  base('7', '4.2', 'supernova', {
    title: 'Why look so far?', kind: 'conceptual',
    text: () => 'To find out whether the expansion speeds up, the teams needed supernovae at z near 0.5. Nearby ones are brighter and easier. Why would they not do?',
    parts: [pick('a', 'the reason', [
      ['line', 'Close by, every universe with the same rate today gives the same distance', 'Yes. The curves start out together. They part only where the rate has had time to change.'],
      ['few', 'There are no supernovae near us', 'There are. They set the zero point of the curve.'],
      ['dust', 'Nearby ones are hidden by dust', 'A few are. The reason is a deeper one.'],
      ['old', 'Nearby ones are of a different type', 'The same type is found near and far. The method depends on it.'],
    ], 'line')],
    hints: ['Look at the left end of the curves in the lab.', 'At small z, d = cz/H₀ whatever fills the universe.'],
    steps: () => ['At small redshift the light flew for a short time and the rate had no time to change. Only the rate today counts there.', 'The near ones are still needed: they fix where the curve starts.'],
    cases: known({}, { a: 'line' }),
  }),
  base('8', '4.2', 'supernova', {
    title: 'Against an empty universe', level: 3,
    vars: { z: choice([0.3, 'z = 0.3'], [0.5, 'z = 0.5'], [0.8, 'z = 0.8']) },
    derive: ($) => ({ m: Number((modulus((1 + $.z) * comoving($.z, OURS)) + PEAK).toFixed(2)) }),
    text: (T, $) => `In an empty universe the distance by brightness is (c/H₀)(z + z²/2). Take c/H₀ = 4283 Mpc and a peak of −19.3 at 10 pc. What magnitude would a supernova at ${T.z} have there? The mean of many real ones is ${$.m.toFixed(2)}. Does the expansion speed up?`,
    parts: [
      num('e', ($) => modulus(DH * ($.z + $.z ** 2 / 2)) + PEAK, '', { tol: 0.0025, label: 'magnitude, empty', traps: [[($) => modulus(DH * $.z) + PEAK, 'The term z²/2 counts here.'], [($) => modulus(DH * ($.z + $.z ** 2 / 2)), 'Add the −19.3.']] }),
      pick('a', 'the verdict', [['up', 'Yes, they are fainter than in an empty universe', 'Right. An empty universe grows evenly. Anything fainter has sped up.'], ['down', 'No, they are brighter than in an empty universe', 'Compare the numbers again. A larger magnitude is fainter.'], ['no', 'Nothing can be said', 'The difference is about 0.1. One supernova could not show it, but the mean of many can.']], 'up'),
    ],
    hints: ['m = 5 log₁₀(D/10 pc) − 19.3.', 'A larger magnitude means less light.'],
    steps: ($) => { const D = DH * ($.z + $.z ** 2 / 2); return [String.raw`$D_L = 4283\,(${$.z}+${r3($.z ** 2 / 2)}) = ${n3(D)}$ Mpc`, String.raw`$m = 5\log_{10}(${n3(D)}\times10^5) - 19.3 = ${(modulus(D) + PEAK).toFixed(2)}$`, `The real ones are ${($.m - modulus(D) - PEAK).toFixed(2)} magnitudes fainter. An empty universe neither slows nor speeds up, so ours has sped up.`]; },
    second: ($) => { const M = { H: 70, m: 1e-9, r: 0, L: 0 }; return { e: modulus((1 + $.z) * DH * Math.sinh(comoving($.z, M) / DH)) + PEAK }; },
    cases: known({ z: 0.5 }, { e: 22.84, a: 'up' }),
  }),
  base('9', '4.2', 'supernova', {
    title: 'Dust or dark energy?', kind: 'conceptual', level: 2,
    vars: { test: choice(['color', 'the color of far supernovae'], ['far', 'how bright supernovae far beyond z = 1 look, and nothing else about them']) },
    text: (T) => `A critic says: “Far supernovae are faint because of dust, and there is no dark energy.” You study ${T.test}. What would prove the critic wrong?`,
    parts: [pick('a', 'the evidence', [
      ['notred', 'They are not redder than near ones', 'Right for the color. Ordinary dust takes more blue than red.'],
      ['turn', 'Their extra faintness stops growing', 'Right for the far ones. Back then the expansion was still slowing. Dust would go on adding up.'],
      ['fainter', 'They are fainter still', 'Both dust and dark energy can do that, so it proves nothing.'],
      ['near', 'They are in spiral galaxies', 'That says nothing about dust between us and them.'],
    ], ($) => ($.test === 'color' ? 'notred' : 'turn'))],
    hints: ['A test must come out differently for the two ideas.', 'What does dust do to color? What does dark energy do before z = 0.6?'],
    steps: ($) => [$.test === 'color' ? 'Dust dims blue light more than red. Dimming without reddening speaks against it.' : 'Dust dims more the farther you look. With dark energy the early universe was ruled by matter and slowed, so the extra faintness levels off.'],
    cases: known({ test: 'far' }, { a: 'turn' }),
  }),
  base('10', '4.3', 'rulers', {
    title: 'How large does it look?', lab: 'ruler',
    vars: { thing, z: choice([0.3, 'z = 0.3'], [1, 'z = 1'], [3, 'z = 3'], [6, 'z = 6']) },
    derive: ($) => ({ kpc: THING[$.thing][1], now: round(NOW[$.z]) }),
    text: (T, $) => `We see ${T.thing}, ${$.kpc} kpc across, at ${T.z}. It is ${num0($.now)} Mpc away now. How far away was it when its light left? What angle does it span, in arcseconds? One radian is 206,265 arcseconds.`,
    parts: [
      num('then', ($) => $.now / (1 + $.z), 'Mpc', { label: 'distance then', traps: [[($) => $.now * (1 + $.z), 'It was nearer then. Divide by 1 + z.']] }),
      num('th', ($) => (($.kpc / 1000) * (1 + $.z) * ARCSEC) / $.now, 'arcseconds', { label: 'angle', traps: [[($) => (($.kpc / 1000) * ARCSEC) / $.now, 'Use the distance then. The angle was fixed when the light left.'], [($) => ($.kpc * (1 + $.z) * ARCSEC) / $.now, 'The size is in kpc and the distance in Mpc.']] }),
    ],
    hints: ['Distance then = distance now ÷ (1 + z).', 'Angle = size ÷ distance then, in radians.'],
    steps: ($) => [String.raw`Then: $${$.now}/${1 + $.z} = ${n3($.now / (1 + $.z))}$ Mpc`, String.raw`$\theta = \frac{${$.kpc / 1000}}{${n3($.now / (1 + $.z))}} = ${n3(($.kpc * (1 + $.z)) / 1000 / $.now)}$ rad $= ${n3((($.kpc / 1000) * (1 + $.z) * ARCSEC) / $.now)}$ arcseconds`],
    second: ($) => { const then = comovingCheck($.z, STANDARD) / (1 + $.z); return { then, th: 2 * Math.atan($.kpc / 2000 / then) * ARCSEC }; },
    sim: { scenario: 'far', setup(s, $) { s.logZ = log10($.z); s.size = $.kpc * LY_PER_PC; }, read: (c) => ({ then: c.then, th: c.angle }) },
    cases: known({ thing: 'gal', z: 1 }, { then: 1698, th: 3.644 }),
  }),
  base('11', '4.3', 'rulers', {
    title: 'Farther and larger?', kind: 'conceptual', level: 2,
    text: () => 'Two galaxies have the same true size. One is at z = 1.6 and the other at z = 6. The farther one looks larger. Why?',
    parts: [pick('a', 'the reason', [
      ['then', 'It was nearer to us when its light set out', 'Yes. The angle is fixed at that moment, and space was much smaller then.'],
      ['lens', 'Gravity on the way works as a lens', 'That happens to some. This effect needs no lens.'],
      ['grow', 'The galaxy grew while its light was under way', 'The light carries the picture of the galaxy as it was. What it did later does not show.'],
      ['wave', 'Its light is stretched, and the picture with it', 'The stretch makes the waves longer. It does not widen the angle between two rays.'],
    ], 'then')],
    hints: ['Which distance goes into the angle: then, now, or the flight?', 'Compare the two distances then in the lab.'],
    steps: () => ['Distance then was 5.8 billion light-years for z = 1.6 and 3.9 billion for z = 6. The smaller distance gives the larger angle.'],
    cases: known({}, { a: 'then' }),
  }),
  base('12', '4.3', 'rulers', {
    title: 'Reading the ruler', level: 2,
    vars: { th: choice([8.5, '8.5°'], [6.2, '6.2°'], [4.4, '4.4°'], [3.2, '3.2°'], [2.5, '2.5°']), stuff: choice(['galaxies', 'galaxies'], ['quasars', 'quasars'], ['clouds of hydrogen', 'clouds of hydrogen']) },
    text: (T) => `In one slice of a survey, pairs of ${T.stuff} prefer to be ${T.th} apart on the sky. The true spacing is 150 Mpc as it is now. How far away is the slice now, in Mpc? How many billion light-years is that? One pc is 3.262 light-years.`,
    parts: [
      num('D', ($) => (150 * 180) / PI / $.th, 'Mpc', { label: 'distance now', traps: [[($) => 150 / $.th, 'The angle must be in radians. One radian is 57.3°.'], [($) => (150 * $.th * PI) / 180, 'Distance = size ÷ angle.']] }),
      num('G', ($) => ((150 * 180) / PI / $.th) * 3.2616 / 1000, 'billion light-years', { label: 'the same', traps: [[($) => ((150 * 180) / PI / $.th) / 3.2616 / 1000, 'One pc is 3.262 light-years, so the number gets larger.']] }),
    ],
    hints: ['The spacing is quoted as it is now, so it gives the distance now.', 'Distance = size ÷ angle in radians.'],
    steps: ($) => [String.raw`$\theta = ${$.th}/57.30 = ${n3(($.th * PI) / 180)}$ rad`, String.raw`$d = 150/${n3(($.th * PI) / 180)} = ${n3((150 * 180) / PI / $.th)}$ Mpc`, String.raw`$\times3.262/1000 = ${n3(((150 * 180) / PI / $.th) * 3.2616 / 1000)}$ billion light-years`],
    second: ($) => { const D = ((360 / $.th) * 150) / (2 * PI); return { D, G: (D * LY_PER_PC) / 1000 }; },
    cases: known({ th: 4.4, stuff: 'galaxies' }, { D: 1953, G: 6.371 }),
  }),
  base('13', '4.3', 'rulers', {
    title: 'The ruler along the line of sight', level: 3,
    vars: { z: choice([0.3, 'z = 0.3'], [0.5, 'z = 0.5'], [1, 'z = 1'], [2, 'z = 2']), stuff: choice(['galaxies', 'galaxies'], ['quasars', 'quasars'], ['clouds of hydrogen', 'clouds of hydrogen']) },
    derive: ($) => ({ dz: Number(((150 * rate(1 / (1 + $.z), OURS)) / C_KMS).toFixed(4)) }),
    text: (T, $) => `Near ${T.z} the preferred spacing of 150 Mpc between ${T.stuff} also shows along the line of sight, as a step of ${$.dz} in redshift. What was the rate of expansion H then? How many times today’s rate of 70 km/s per Mpc is that? Use c = 299,792 km/s.`,
    parts: [
      num('H', ($) => ($.dz * C_KMS) / 150, 'km/s per Mpc', { label: 'H then', traps: [[($) => ($.dz * C_KMS) / 150 / (1 + $.z), 'No factor of 1 + z is needed. The spacing is measured on the grid, as now.'], [($) => ($.dz * C_KMS) / 150 * (1 + $.z), 'No factor of 1 + z is needed here.']] }),
      num('k', ($) => ($.dz * C_KMS) / 150 / 70, 'times', { label: 'compared with today' }),
    ],
    hints: ['Light crosses a grid distance Δχ = c Δz/H.', 'So H = c Δz/Δχ.'],
    steps: ($) => [String.raw`$\chi = \int c\,dz/H$, so a small step gives $\Delta\chi = c\,\Delta z/H$`, String.raw`$H = \frac{299792\times${$.dz}}{150} = ${n3(($.dz * C_KMS) / 150)}$ km/s per Mpc`, String.raw`$${n3(($.dz * C_KMS) / 150)}/70 = ${n3(($.dz * C_KMS) / 150 / 70)}$`],
    second: ($) => { const k = sqrt(0.31 * (1 + $.z) ** 3 + 0.69); return { H: 70 * k, k }; },
    loose: { H: 0.004, k: 0.004 },
    cases: known({ z: 1, stuff: 'galaxies' }, { H: 124.5, k: 1.778 }),
  }),
  base('14', '4.3', 'rulers', {
    title: 'Where things look smallest', level: 3,
    vars: { z: choice([0.25, 'z = 0.25'], [0.5625, 'z = 0.5625'], [3, 'z = 3'], [8, 'z = 8']), stuff: choice(['a galaxy', 'a galaxy'], ['a cluster of galaxies', 'a cluster of galaxies'], ['a cloud of radio waves round a quasar', 'a cloud of radio waves round a quasar']) },
    text: (T) => `In a flat universe of matter only, the distance then is (2c/H₀)(1/x² − 1/x³) with x = √(1 + z). At what redshift is it largest? How many times larger than there does ${T.stuff} look at ${T.z}?`,
    parts: [
      num('top', () => 1.25, '', { label: 'redshift where it looks smallest', traps: [[() => 1.5, 'That is x. Use 1 + z = x².'], [() => 2.25, 'That is 1 + z. Take away 1.']] }),
      num('k', ($) => { const x = sqrt(1 + $.z); return (4 / 27) / (1 / x ** 2 - 1 / x ** 3); }, 'times', { label: 'larger by', traps: [[($) => { const x = sqrt(1 + $.z); return 1 / ((4 / 27) / (1 / x ** 2 - 1 / x ** 3)); }, 'A smaller distance then gives a larger angle.']] }),
    ],
    hints: ['Set the derivative for x to zero: −2/x³ + 3/x⁴ = 0.', 'At the top, x = 3/2. The angle goes as 1 over the distance then.'],
    steps: ($) => { const x = sqrt(1 + $.z); return [String.raw`$-\frac{2}{x^3}+\frac{3}{x^4}=0$ gives $x = \tfrac32$ and $z = \tfrac94 - 1 = 1.25$`, String.raw`At the top: $\frac49-\frac8{27} = \frac4{27} = 0.1481$`, String.raw`At $x = ${x}$: $${n3(1 / x ** 2 - 1 / x ** 3)}$. Ratio: $${n3((4 / 27) / (1 / x ** 2 - 1 / x ** 3))}$`, 'In the standard model the redshift is 1.6. Dark energy moves it outward.']; },
    second: ($) => { const d = (z) => comoving(z, PLAIN) / (1 + z); let best = 0; let at = 0; for (let z = 1; z < 1.6; z += 0.001) { const v = d(z); if (v > best) { best = v; at = z; } } return { top: at, k: best / d($.z) }; },
    loose: { top: 0.01 },
    cases: known({ z: 3, stuff: 'a galaxy' }, { top: 1.25, k: 1.185 }),
  }),
  base('15', '4.4', 'tension', {
    title: 'The rate from one galaxy',
    vars: { z: range(0.02, 0.05, 0.005), H: choice([66, 'A'], [69, 'B'], [72, 'C'], [75, 'D']) },
    derive: ($) => ({ m: Number((modulus(($.z * C_KMS) / $.H) + PEAK).toFixed(2)) }),
    text: (T, $) => `Galaxy ${T.H} (invented) has z = ${$.z}. A Type Ia supernova in it peaks at magnitude ${$.m.toFixed(2)}, and such supernovae have −19.3 at 10 pc. How far is it? What rate of expansion follows? Take v = cz with c = 299,792 km/s and forget the small factor 1 + z.`,
    parts: [
      num('d', ($) => 10 ** (($.m - PEAK - 25) / 5), 'Mpc', { label: 'distance', traps: [[($) => 10 ** (($.m - 25) / 5), 'Use m − M, with M = −19.3.']] }),
      num('H', ($) => ($.z * C_KMS) / 10 ** (($.m - PEAK - 25) / 5), 'km/s per Mpc', { label: 'rate', traps: [[($) => 10 ** (($.m - PEAK - 25) / 5) / ($.z * C_KMS), 'H is speed over distance.'], [($) => 10 ** (($.m - PEAK - 25) / 5) * $.z, 'Turn z into a speed first, then divide by the distance.']] }),
    ],
    hints: ['m − M = 5 log₁₀(d/10 pc).', 'H = cz/d.'],
    steps: ($) => { const d = 10 ** (($.m - PEAK - 25) / 5); return [String.raw`$m-M = ${($.m - PEAK).toFixed(2)}$, so $d = ${n3(d)}$ Mpc`, String.raw`$v = ${$.z}\times299792 = ${n3($.z * C_KMS)}$ km/s`, String.raw`$H = ${n3($.z * C_KMS)}/${n3(d)} = ${n3(($.z * C_KMS) / d)}$ km/s per Mpc`]; },
    second: ($) => ({ d: ($.z * C_KMS) / $.H, H: $.H }),
    loose: { d: 0.004, H: 0.004 },
    cases: known({ z: 0.03, H: 72 }, { d: 124.7, H: 72.1 }),
  }),
  base('16', '4.4', 'tension', {
    title: 'How far apart are two answers?', level: 2,
    vars: { pair: choice(['a', 'the supernova ladder and the microwave sky'], ['b', 'the red giant ladder and the microwave sky'], ['c', 'the supernova ladder and the red giant ladder']) },
    derive: ($) => { const [p, q] = PAIRS[$.pair].map((k) => RATES[k]); return { h1: p[1], e1: p[2], h2: q[1], e2: q[2] }; },
    text: (T, $) => `Compare ${T.pair}: ${$.h1} ± ${$.e1} and ${$.h2} ± ${$.e2} km/s per Mpc. How large is the error of their difference? How many such errors apart are they? Is that a serious conflict?`,
    parts: [
      num('e', ($) => sqrt($.e1 ** 2 + $.e2 ** 2), 'km/s per Mpc', { label: 'error of the difference', traps: [[($) => $.e1 + $.e2, 'Independent errors add as squares.'], [($) => Math.abs($.e1 - $.e2), 'Errors never cancel like that.']] }),
      num('n', ($) => Math.abs($.h1 - $.h2) / sqrt($.e1 ** 2 + $.e2 ** 2), 'errors', { label: 'apart by', traps: [[($) => Math.abs($.h1 - $.h2) / ($.e1 + $.e2), 'Add the errors as squares first.']] }),
      pick('a', 'the verdict', [['yes', 'Yes. Chance would almost never do that', 'Right above about 5 errors.'], ['no', 'No. Such a gap happens by chance often enough', 'Right below about 2 errors. The two agree.']], ($) => (Math.abs($.h1 - $.h2) / sqrt($.e1 ** 2 + $.e2 ** 2) > 4 ? 'yes' : 'no')),
    ],
    hints: ['Error of a difference: the root of the sum of the squares.', 'Divide the difference by it.'],
    steps: ($) => { const e = sqrt($.e1 ** 2 + $.e2 ** 2); return [String.raw`$\sqrt{${$.e1}^2+${$.e2}^2} = ${n3(e)}$`, String.raw`$|${$.h1}-${$.h2}|/${n3(e)} = ${n3(Math.abs($.h1 - $.h2) / e)}$`, 'One method with a large error cannot settle a quarrel between two with small ones.']; },
    second: ($) => { const e = Math.hypot($.e1, $.e2); return { e, n: sqrt(($.h1 - $.h2) ** 2 / ($.e1 ** 2 + $.e2 ** 2)) }; },
    cases: known({ pair: 'a' }, { e: 0.9434, n: 6.466, a: 'yes' }),
  }),
  base('17', '4.4', 'tension', {
    title: 'A bias in the lamps', level: 2,
    vars: { dm: range(0.02, 0.2, 0.02, 'magnitudes') },
    text: (T, $) => `Suppose all supernovae were truly brighter than astronomers think, by ${$.dm.toFixed(2)} magnitudes. By what percentage would the distances have to grow? What would become of a rate of 73.5 km/s per Mpc?`,
    parts: [
      num('p', ($) => 100 * (10 ** ($.dm / 5) - 1), '%', { label: 'farther by', traps: [[($) => 100 * (10 ** ($.dm / 2.5) - 1), 'That is the change of the light. Distance goes with the root.']] }),
      num('H', ($) => 73.5 / 10 ** ($.dm / 5), 'km/s per Mpc', { tol: 0.004, label: 'the rate', traps: [[($) => 73.5 * 10 ** ($.dm / 5), 'Larger distances at the same speeds mean a smaller rate.']] }),
    ],
    hints: ['Distance ratio = 10^(Δm/5).', 'H = v/d, and the speeds do not change.'],
    steps: ($) => [String.raw`$10^{${$.dm.toFixed(2)}/5} = ${(10 ** ($.dm / 5)).toFixed(4)}$`, String.raw`$73.5/${(10 ** ($.dm / 5)).toFixed(4)} = ${n3(73.5 / 10 ** ($.dm / 5))}$ km/s per Mpc`, 'To reach 67.4 it takes 0.19 magnitudes.'],
    second: ($) => { const k = exp(($.dm * log(10)) / 5); return { p: 100 * (k - 1), H: 73.5 - (73.5 * (k - 1)) / k }; },
    cases: known({ dm: 0.1 }, { p: 4.713, H: 70.19 }),
  }),
  base('18', '4.4', 'tension', {
    title: 'What does each side rest on?', kind: 'conceptual',
    vars: { side: choice(['early', 'from the microwave sky'], ['late', 'from Cepheids and supernovae']) },
    text: (T) => `The value of H₀ ${T.side} could be wrong in one particular way. Which?`,
    parts: [pick('a', 'its weak point', [
      ['model', 'The model that carries the early universe to today could lack something', 'Right for the microwave sky. It measures the young universe and computes the rate of today.'],
      ['rung', 'A slip on one rung of the ladder passes to every rung above', 'Right for the ladder. Parallax feeds Cepheids, and they feed supernovae.'],
      ['speed', 'Redshifts cannot be measured well', 'Redshifts are the best known numbers in the whole business.'],
      ['center', 'We might not be at the center', 'No method assumes that we are.'],
    ], ($) => ($.side === 'early' ? 'model' : 'rung'))],
    hints: ['Which of them measures the rate of today directly?', 'Which of them needs a theory for 13.8 billion years?'],
    steps: ($) => [$.side === 'early' ? 'The spots were made 370,000 years after the start. To get today’s rate from them you must know all that fills the universe.' : 'Each step sets the scale of the next. An error in an early rung shifts every distance by the same share.', 'That is why both teams hunt for errors on their own side, and why a third way would help.'],
    cases: known({ side: 'early' }, { a: 'model' }),
  }),
  base('19', '4.4', 'tension', {
    title: 'The age on each side',
    variety: 'the source of the value',
    vars: { h: choice([67.4, 'the microwave sky'], [69.8, 'the red giant ladder'], [73.5, 'the supernova ladder']) },
    text: (T, $) => `With 31% matter and 69% dark energy the age is 0.955/H₀. Take H₀ = ${$.h} km/s per Mpc, from ${T.h}. How old is the universe? How much older than stars of 12.5 billion years is that? Use 1/H₀ = 978/H₀ billion years.`,
    parts: [
      num('t', ($) => (0.955 * 977.79) / $.h, 'billion years', { label: 'age', traps: [[($) => 977.79 / $.h, 'Multiply by 0.955 for the slowing and the speeding up.']] }),
      num('d', ($) => (0.955 * 977.79) / $.h - 12.5, 'billion years', { tol: 0.15, label: 'older than the stars by', traps: [[($) => 977.79 / $.h - 12.5, 'Take the age, not 1/H₀.']] }),
    ],
    hints: ['1/H₀ in billion years is 978/H₀.', 'Then take 95.5% of it.'],
    steps: ($) => [String.raw`$978/${$.h} = ${n3(977.79 / $.h)}$ billion years`, String.raw`$0.955\times${n3(977.79 / $.h)} = ${n3((0.955 * 977.79) / $.h)}$ billion years`, 'The first stars need a few hundred million years to form. The fastest rate leaves them little room.'],
    second: ($) => { const M = { H: $.h, m: 0.31, r: 0, L: 0.69 }; const t = hubbleTime($.h) * simpson((u) => (2 * u) / ((u * u * rate(u * u, M)) / $.h), 1e-6, 1, 2000); return { t, d: t - 12.5 }; },
    loose: { d: 0.08 },
    cases: known({ h: 67.4 }, { t: 13.855, d: 1.355 }),
  }),
  base('20', '4.3', 'rulers', {
    title: 'Which size, which distance?', kind: 'conceptual',
    vars: { w: choice(['gal', 'A galaxy, held together by its own gravity'], ['bao', 'The preferred spacing between galaxies, which grows with space and is quoted as it is now']) },
    text: (T) => `${T.w}, is seen at z = 2. To get its angle, by what do you divide its size?`,
    parts: [pick('a', 'divide by', [
      ['then', 'The distance then', 'Right for a galaxy. It had this size when the light left, so use the distance of that moment.'],
      ['now', 'The distance now', 'Right for the spacing. Size and distance have both grown by the same factor since, so both may be taken now.'],
      ['light', 'The distance by brightness', 'That one is for lamps.'],
      ['flight', 'The distance the light flew', 'No angle is fixed by that.'],
    ], ($) => ($.w === 'gal' ? 'then' : 'now'))],
    hints: ['Take size and distance at the same moment.', 'Has the thing itself grown since the light left?'],
    steps: ($) => [$.w === 'gal' ? 'The galaxy did not grow with space. Its size is right for the moment when the light left, and so must the distance be.' : 'At the time the light left, spacing and distance were both 3 times smaller. The ratio is the same as now.'],
    cases: known({ w: 'bao' }, { a: 'now' }),
  }),
];
