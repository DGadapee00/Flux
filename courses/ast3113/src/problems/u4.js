/** Unit 4 bank: density and spin, waves from quakes, heat, and magnetic fields. */
import { WORLDS, core, spinOf } from '@flux/subjects/physics/planets/inside.js';
import { area, choice, inUnit, kase, n3, named, num, pick, range, root } from './kit.js';

const base = inUnit('u4');
const { cbrt, sqrt, PI, cos } = Math;
const G = 6.674e-11;
const YEAR = 3.156e7;
const RAD = PI / 180;

/** Name, mass kg, radius km, what it says. */
const BALL = { io: ['Io', 8.93e22, 1821.6, 'rock with an iron core'], ganymede: ['Ganymede', 1.482e23, 2634, 'about half rock and half ice'], mercury: ['Mercury', 3.301e23, 2439.7, 'rock with a very large iron core'] };
const MASS = { io: '8.93 × $10^{22}$', ganymede: '1.482 × $10^{23}$', mercury: '3.301 × $10^{23}$' };
const dens = ($) => BALL[$.w][1] / ((4 / 3) * PI * (BALL[$.w][2] * 1000) ** 3);
const MIX = { mercury: ['Mercury', 5.43, 7.9, 3.3, 'iron', 'rock'], io: ['Io', 3.53, 5.5, 3.25, 'iron mixed with sulfur', 'rock'], titan: ['Titan', 1.88, 3, 0.95, 'rock', 'ice'] };
const share = ($) => { const [, d, h, l] = MIX[$.w]; return (d - l) / (h - l); };
const SQ = { moon: ['the Moon', 7.346e22, 1737.4, '7.346 × $10^{22}$'], mars: ['Mars', 6.417e23, 3389.5, '6.417 × $10^{23}$'], earth: ['Earth', 5.972e24, 6371, '5.972 × $10^{24}$'] };
const press = ($) => ((3 * G * SQ[$.w][1] ** 2) / (8 * PI * (SQ[$.w][2] * 1000) ** 4)) / 1e9;
const KAPPA = 1e-6;
const cool = (km) => (km * 1000) ** 2 / (PI ** 2 * KAPPA) / YEAR / 1e6;
const FLOW = { earth: ['Earth', 4.04e24, 6371, '4.04 × $10^{24}$', 92], moon: ['the Moon', 7.2e22, 1737.4, '7.2 × $10^{22}$', null] };
const H = 7.4e-12;
const ATOM = { u: ['Uranium-238', 2.91, 4.47], k: ['Potassium-40', 1.08, 1.25], u5: ['Uranium-235', 0.125, 0.704] };

export const U4 = [
  base('1', '4.1', 'spin', {
    title: 'What is it made of?',
    vars: { w: named(BALL) },
    text: (T, $) => `${BALL[$.w][0]} has a mass of ${MASS[$.w]} kg and a radius of ${BALL[$.w][2]} km. What is its mean density? Surface rock is about 3.0 g/cm³. What does this tell you?`,
    parts: [
      num('d', ($) => dens($) / 1000, 'g/cm³', { label: 'mean density', traps: [[dens, 'That is in kg/m³. Divide by 1000.'], [($) => (dens($) * 4) / 3000, 'The volume of a ball is 4πR³/3.']] }),
      pick('m', 'it holds', [['iron', 'Something denser than rock, such as iron', 'Its mean is above 3.0, so part of it must be denser than surface rock.'], ['ice', 'Much that is lighter than rock, such as ice', 'Its mean is below 3.0, so part of it must be lighter than rock.'], ['rock', 'Rock of this kind and nothing else', 'Then the mean would be 3.0.']], ($) => (dens($) > 3000 ? 'iron' : 'ice')),
    ],
    hints: ['Volume of a ball: 4πR³/3, with R in metres.', 'Compare the mean with rock.'],
    steps: ($) => { const [, M, R, what] = BALL[$.w]; const V = (4 / 3) * PI * (R * 1000) ** 3; return [String.raw`$V = \tfrac43\pi\times(${n3(R * 1000)})^3 = ${n3(V)}$ m³`, String.raw`$\rho = ${n3(M)}/${n3(V)} = ${n3(M / V)}$ kg/m³`, `So it is ${what}.`]; },
    second: ($) => ({ d: BALL[$.w][1] / area((r) => 4 * PI * r * r, 0, BALL[$.w][2] * 1000) / 1000 }),
    cases: [kase('Io, 3.53: Wikipedia, Io', { w: 'io' }, { d: 3.527, m: 'iron' })],
  }),
  base('2', '4.1', 'spin', {
    title: 'How much is iron?', level: 2,
    vars: { w: named(MIX) },
    text: (T, $) => { const [n, d, h, l, a, b] = MIX[$.w]; return `${n} has a mean density of ${d} g/cm³. Suppose it is a core of ${a}, at ${h} g/cm³, inside ${b} at ${l} g/cm³. What percentage of its volume is core? What percentage of its radius? What percentage of its mass?`; },
    parts: [
      num('v', ($) => 100 * share($), '%', { label: 'of the volume', traps: [[($) => (100 * MIX[$.w][1]) / MIX[$.w][2], 'The rest has weight too. Use the differences: (mean − outer) ÷ (core − outer).']] }),
      num('r', ($) => 100 * cbrt(share($)), '%', { label: 'of the radius', traps: [[($) => 100 * sqrt(share($)), 'Volume goes as the cube of the radius.']] }),
      num('m', ($) => (100 * share($) * MIX[$.w][2]) / MIX[$.w][1], '%', { label: 'of the mass', traps: [[($) => 100 * share($) ** 2, 'Mass share is volume share times core density over mean density.']] }),
    ],
    hints: ['If f is the core’s share of the volume, the mean is f × core + (1 − f) × outer.', 'The radius share is the cube root of f.'],
    steps: ($) => { const [, d, h, l] = MIX[$.w]; const f = share($); return [String.raw`$f = \frac{${d}-${l}}{${h}-${l}} = ${n3(f)}$`, String.raw`$\sqrt[3]{${n3(f)}} = ${n3(cbrt(f))}$`, String.raw`Mass: $${n3(f)}\times\frac{${h}}{${d}} = ${n3((f * h) / d)}$`, 'This takes the two densities as given. The spin factor is a check on them.']; },
    second: ($) => { const [, d, h, l] = MIX[$.w]; const x = root((q) => h * q ** 3 + l * (1 - q ** 3) - d, 0, 1); return { v: 100 * x ** 3, r: 100 * x, m: (100 * h * x ** 3) / d }; },
    cases: [kase('Mercury', { w: 'mercury' }, { v: 46.3, r: 77.4, m: 67.4 })],
  }),
  base('3', '4.1', 'spin', {
    title: 'Two balls on a slope', kind: 'conceptual',
    vars: { q: choice(['low', 'World A has a spin factor C/(MR²) of 0.33. World B has 0.39. What does that say?'], ['shell', 'Someone reports a spin factor of 0.45 for a moon. A ball that is the same all through has 0.40. What would 0.45 mean?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the meaning', [
      ['core', 'A has more of its mass near the middle', 'Mass near the axis is easy to spin, so the factor is low.'],
      ['hollow', 'It would be denser outside than inside, so the report is likely wrong', 'Heavy stuff sinks in a large body. A factor above 0.4 needs the reverse.'],
      ['heavy', 'A is heavier than B', 'The mass is divided out. The factor tells only how the mass is spread.'],
      ['fast', 'A turns faster than B', 'The speed does not come into it. C/(MR²) depends only on how the mass is spread.'],
    ], ($) => ($.q === 'low' ? 'core' : 'hollow'))],
    hints: ['A skater with arms pulled in is easier to turn.', 'The same all through gives 0.4. What raises it, and what lowers it?'],
    steps: ($) => [$.q === 'low' ? 'A has sunk its heavy metal into a core. B is nearly the same all through. These are the values of Earth and the Moon.' : 'Solid rock can hold a light inside only in a small body, and only for a time.'],
    cases: [kase('Wikipedia, Moment of inertia factor', { q: 'low' }, { a: 'core' })],
  }),
  base('4', '4.1', 'spin', {
    title: 'Two numbers, one core', level: 3, lab: 'core',
    vars: { w: choice(['mars', 'Mars'], ['earth', 'Earth']), x: range(0.35, 0.6, 0.05, '') },
    text: (T, $) => { const w = WORLDS[$.w]; const d = $.w === 'mars' ? 6.2 : 11; return `You model ${T.w} as a core of ${d} g/cm³ out to ${$.x} of the radius, with rock of one density around it. The mean density must be ${w.mean} g/cm³. Find the density of the rock, and the spin factor C/(MR²) of the model. The measured factor is ${w.k}. Should the core be larger or smaller?`; },
    derive: ($) => { const w = WORLDS[$.w]; return core({ x: $.x, dense: $.w === 'mars' ? 6.2 : 11, mean: w.mean, k: w.k }); },
    valid: ($) => { const w = WORLDS[$.w]; return Math.abs(spinOf($.x, $.w === 'mars' ? 6.2 : 11, w.mean) - w.k) > 0.002; },
    parts: [
      num('r', ($) => $.rock, 'g/cm³', { label: 'rock', traps: [[($) => $.mean - $.dense * $.x ** 3, 'The rock fills only 1 − x³ of the volume. Divide by that.']] }),
      num('k', ($) => $.k, '', { label: 'spin factor', tol: 0.008, traps: [[($) => 0.4, 'That is for a ball that is the same all through.'], [($) => (0.4 * $.dense * $.x ** 5) / $.mean, 'That is the core alone. Add the rock around it.']] }),
      pick('c', 'the core should be', [['big', 'Larger', 'The model is too hard to spin. More mass must sit near the middle.'], ['small', 'Smaller', 'The model is too easy to spin. Less mass should sit near the middle.']], ($) => ($.miss > 0 ? 'big' : 'small')),
    ],
    hints: ['Mean density: ρ_core x³ + ρ_rock (1 − x³).', 'Factor: 0.4 [ρ_core x⁵ + ρ_rock (1 − x⁵)] ÷ mean density.'],
    steps: ($) => [String.raw`$\rho_r = \frac{${$.mean}-${$.dense}\times${$.x}^3}{1-${$.x}^3} = ${n3($.rock)}$ g/cm³`, String.raw`$\frac{0.4}{${$.mean}}\left[${$.dense}\times${n3($.x ** 5)}+${n3($.rock)}\times${n3(1 - $.x ** 5)}\right] = ${n3($.k)}$`, `The measured factor is ${$.target}, so the core must be ${$.miss > 0 ? 'larger' : 'smaller'}.`],
    second: ($) => { const rock = root((q) => area((r) => 3 * r * r * (r < $.x ? $.dense : q), 0, 1, 4000) - $.mean, 0, 10); const k = (area((r) => 2 * r ** 4 * (r < $.x ? $.dense : rock), 0, 1, 4000)) / $.mean; return { r: rock, k }; },
    sim: { scenario: 'guess', setup(s, $) { s.world = $.w; s.x = $.x; s.dense = $.w === 'mars' ? 6.2 : 11; }, read: (c) => ({ r: c.rock, k: c.k }) },
    cases: [kase('Mars with half its radius as core', { w: 'mars', x: 0.5 }, { r: 3.61, k: 0.3741, c: 'big' })],
  }),
  base('5', '4.1', 'spin', {
    title: 'The squeeze in the middle', level: 2,
    vars: { w: named(SQ), ask: choice(['mid', 'at its centre'], ['deep', 'in the middle']) },
    text: (T, $) => `If ${SQ[$.w][0]} were the same density all through, the pressure ${T.ask} would be P = 3GM²/(8πR⁴). Its mass is ${SQ[$.w][3]} kg and its radius is ${SQ[$.w][2]} km. G is 6.674 × $10^{-11}$ N·m²/kg². What is that in GPa, where 1 GPa is $10^{9}$ N/m²? A rock’s crushing strength is about 0.25 GPa. How many times that is it?`,
    parts: [
      num('p', press, 'GPa', { label: 'pressure', traps: [[($) => press($) * 1e9, 'That is in N/m².'], [($) => press($) * 8 * PI / 3, 'Keep the 3/(8π).']] }),
      num('k', ($) => press($) / 0.25, 'times', { label: 'against rock', tol: 0.03, traps: [[($) => press($) * 0.25, 'Divide by the strength.']] }),
    ],
    hints: ['Put R in metres, and raise it to the fourth power.', 'Then divide by 10⁹, and by 0.25.'],
    steps: ($) => [String.raw`$P = \frac{3\times6.674\times10^{-11}\times(${n3(SQ[$.w][1])})^2}{8\pi\times(${n3(SQ[$.w][2] * 1000)})^4} = ${n3(press($) * 1e9)}$ N/m²`, `That is ${n3(press($))} GPa, or ${n3(press($) / 0.25)} times what rock can bear.`, $.w === 'earth' ? 'So deep rock is packed tighter. The true pressure is about twice this, because Earth’s mass is crowded toward the middle.' : 'That is why worlds of this size are round.'],
    second: ($) => { const [, M, R] = SQ[$.w]; const r = R * 1000; const rho = M / ((4 / 3) * PI * r ** 3); const p = area((q) => rho * (4 / 3) * PI * G * rho * q, 0, r) / 1e9; return { p, k: p * 4 }; },
    cases: [kase('the Moon', { w: 'moon', ask: 'mid' }, { p: 4.718, k: 18.87 })],
  }),
  base('6', '4.2', 'waves', {
    title: 'The waves that do not arrive', kind: 'conceptual',
    vars: { q: choice(['s', 'After a large earthquake, no S waves reach any station on the far side of Earth. P waves do reach some. Why?'], ['gap', 'There is a ring of stations, between 104° and 140° from the quake, where the direct P waves are missing too. Why?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the reason', [
      ['liquid', 'Part of the core is liquid, and a liquid cannot carry S waves', 'S waves shake sideways. A liquid does not spring back sideways.'],
      ['bend', 'The core slows P waves and bends them away from that ring', 'They bend at the edge of the core, as light bends in a glass ball.'],
      ['weak', 'The waves have grown too weak', 'P waves from the same quake arrive farther on. Distance alone does not explain it.'],
      ['air', 'They were lost in the air', 'The waves travel through the ground.'],
    ], ($) => ($.q === 's' ? 'liquid' : 'bend'))],
    hints: ['S waves shake from side to side. What can carry such a shake?', 'What does light do when it enters glass?'],
    steps: ($) => [$.q === 's' ? 'So Earth has a liquid outer core. This was worked out from records like these early in the 20th century.' : 'Rays that barely miss the core come up at 104°. Rays that enter it are bent inward, and come up at 140° or more. Between them lies a shadow.'],
    cases: [kase('Wikipedia, Shadow zone', { q: 's' }, { a: 'liquid' })],
  }),
  base('7', '4.2', 'waves', {
    title: 'How far is the quake?',
    vars: { dt: range(15, 200, 5, 's'), w: choice(['moon', 'station on the Moon'], ['earth', 'station on Earth']) },
    text: (T) => `At a ${T.w} the S waves of a quake arrive ${T.dt} s after the P waves. In the rock between, P waves go at 8.0 km/s and S waves at 4.6 km/s. How far away was the quake? How long did the P waves take?`,
    parts: [
      num('d', ($) => $.dt / (1 / 4.6 - 1 / 8), 'km', { label: 'distance', traps: [[($) => $.dt * 3.4, 'Do not subtract the speeds. The times differ: d/4.6 − d/8.0.'], [($) => $.dt * 8, 'The delay is not the whole travel time of the P waves.']] }),
      num('t', ($) => $.dt / (1 / 4.6 - 1 / 8) / 8, 's', { label: 'P wave time', traps: [[($) => $.dt / (1 / 4.6 - 1 / 8) / 4.6, 'That is the S wave.']] }),
    ],
    hints: ['Both go the same distance d. Write each time as d over speed.', 'd/4.6 − d/8.0 is the delay.'],
    steps: ($) => { const d = $.dt / (1 / 4.6 - 1 / 8); return [String.raw`$d\left(\frac{1}{4.6}-\frac{1}{8.0}\right) = ${$.dt}$, so $d = ${n3(d)}$ km.`, String.raw`$${n3(d)}/8.0 = ${n3(d / 8)}$ s`, 'Three stations give three circles, and the quake is where they cross.']; },
    second: ($) => { const d = root((x) => x / 4.6 - x / 8 - $.dt, 0, 1e5); return { d, t: d / 8 }; },
    cases: [kase('50 s', { dt: 50, w: 'earth' }, { d: 541.2, t: 67.65 })],
  }),
  base('8', '4.2', 'waves', {
    title: 'Measure a core with a shadow', level: 3,
    vars: { a: range(96, 120, 2, '°'), R: choice([6371, 'Earth, 6371 km in radius,'], [3390, 'Mars, 3390 km in radius,']) },
    text: (T) => `On ${T.R} suppose the direct waves vanish at ${T.a}° around the globe from a quake. Take the waves to go in straight lines through the rock. The last one grazes the core. What is the radius of the core? For a real world the waves curve, with their paths dipping deeper than a straight line. Is your answer too large or too small?`.replace(/(\d+) around/, '$1° around'),
    parts: [
      num('c', ($) => $.R * cos(($.a * RAD) / 2), 'km', { label: 'core radius', traps: [[($) => $.R * cos($.a * RAD) * -1, 'Use half the angle. The nearest point is half way.'], [($) => $.R * Math.sin(($.a * RAD) / 2), 'That is half the length of the path. You want its distance from the centre.']] }),
      pick('s', 'the straight-line answer is', [['big', 'Too large', 'The real ray that comes up there went deeper than the straight one. So the core it grazed is smaller.'], ['small', 'Too small', 'A curved path dips deeper than the straight line between the same two places.']], 'big'),
    ],
    hints: ['Draw the chord from the quake to the place where the waves vanish.', 'Its closest point to the centre is half way, so use half the angle and a cosine.'],
    steps: ($) => [String.raw`$R_c = R\cos(${$.a}°/2) = ${$.R}\times${n3(cos(($.a * RAD) / 2))} = ${n3($.R * cos(($.a * RAD) / 2))}$ km`, $.R === 6371 ? 'For Earth the shadow begins at 104°. Straight rays would give 3920 km. Curved rays give the true 3480 km.' : 'The InSight lander on Mars heard waves that bounced off the core. They gave a radius of about 1650 to 1675 km.'],
    second: ($) => { const p = [$.R, 0]; const q = [$.R * cos($.a * RAD), $.R * Math.sin($.a * RAD)]; return { c: Math.hypot((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) }; },
    cases: [kase('Earth, 104°', { a: 104, R: 6371 }, { c: 3922, s: 'big' })],
  }),
  base('9', '4.3', 'cooling', {
    title: 'Who cools first?', lab: 'warm',
    vars: { R: range(20, 500, 20, 'km'), k: choice([2, 'twice'], [3, 'three times'], [0.5, 'half']) },
    text: (T) => `A ball of still rock loses its first heat in a time of about R²/(π²κ). Take κ = $10^{-6}$ m²/s and 3.156 × $10^{7}$ s in a year. How long is that for a radius of ${T.R} km, in millions of years? How long for a ball ${T.k} as large?`,
    parts: [
      num('t', ($) => cool($.R), 'million years', { label: 'cooling time', traps: [[($) => cool($.R) * PI ** 2, 'Divide by π².'], [($) => cool($.R) / 1e6, 'Put the radius in metres.']] }),
      num('u', ($) => cool($.R * $.k), 'million years', { label: 'for the other ball', traps: [[($) => cool($.R) * $.k, 'The time goes as the square of the radius.']] }),
    ],
    hints: ['Put the radius in metres first.', 'The second follows from the first by the square of the ratio.'],
    steps: ($) => [String.raw`$\frac{(${n3($.R * 1000)})^2}{\pi^2\times10^{-6}} = ${n3(cool($.R) * YEAR * 1e6)}$ s, or ${n3(cool($.R))} million years.`, String.raw`$${n3(cool($.R))}\times${$.k}^2 = ${n3(cool($.R * $.k))}$ million years`],
    second: ($) => { const f = (km) => 1 / (1e-6 * (PI / (km * 1000)) ** 2) / YEAR / 1e6; return { t: f($.R), u: f($.R * $.k) }; },
    cases: [kase('100 km', { R: 100, k: 2 }, { t: 32.1, u: 128.4 })],
  }),
  base('10', '4.3', 'cooling', {
    title: 'Why is the Moon quiet?', kind: 'conceptual',
    vars: { q: choice(['moon', 'The Moon had floods of lava three billion years ago and has almost none since. Earth still has volcanoes. Why?'], ['io', 'Io is about as large as the Moon, and its volcanoes never rest. Why is it not quiet?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the best reason', [
      ['small', 'The Moon is smaller, so it has more surface for its rock and its stiff lid grew thick early', 'Heat is made in the volume and lost through the surface. Small bodies lose.'],
      ['tide', 'It gets heat from outside: Jupiter’s tide bends it over and over', 'Left alone, a body of that size would be quiet like the Moon.'],
      ['sun', 'It is heated by the Sun', 'Sunlight warms only the skin. It does not reach the inside.'],
      ['young', 'It formed much later', 'The planets and large moons are all about 4.5 billion years old.'],
    ], ($) => ($.q === 'moon' ? 'small' : 'tide'))],
    hints: ['Compare volume and surface for a small ball and a large one.', 'Is there any other source of heat?'],
    steps: ($) => [$.q === 'moon' ? 'Volume over surface is R/3. Earth has 3.7 times the radius, so each square metre must let out 3.7 times as much heat.' : 'Unit 6 works out how much heat the tide can make.'],
    cases: [kase('Wikipedia, Lunar mare', { q: 'moon' }, { a: 'small' })],
  }),
  base('11', '4.3', 'heating', {
    title: 'A planet’s power bill', level: 2,
    vars: { w: named(FLOW), t: choice([1, 'today'], [4.54, 'when it was new, when rock gave 4.5 times as much']) },
    text: (T, $) => { const [n, , R, m] = FLOW[$.w]; return `Rock like that of Earth’s mantle gives off 7.4 × $10^{-12}$ W per kg today, from uranium, thorium and potassium. The rock of ${n} has a mass of ${m} kg, and the radius is ${R} km. Consider it ${T.t}. How much power does the rock give, in TW? 1 TW is $10^{12}$ W. If all of it leaves through the ground, how much is that on each square metre?`; },
    derive: ($) => ({ f: $.t === 1 ? 1 : 4.5 }),
    parts: [
      num('p', ($) => (FLOW[$.w][1] * H * $.f) / 1e12, 'TW', { label: 'power', traps: [[($) => FLOW[$.w][1] * H * $.f, 'That is in watts.']] }),
      num('q', ($) => (FLOW[$.w][1] * H * $.f * 1000) / (4 * PI * (FLOW[$.w][2] * 1000) ** 2), 'mW/m²', { label: 'through the ground', traps: [[($) => (FLOW[$.w][1] * H * $.f) / (4 * PI * (FLOW[$.w][2] * 1000) ** 2), 'That is in W/m². 1 W is 1000 mW.'], [($) => (FLOW[$.w][1] * H * $.f * 1000) / (PI * (FLOW[$.w][2] * 1000) ** 2), 'The whole surface is 4πR².']] }),
    ],
    hints: ['Power is mass times the heat from each kilogram.', 'Spread it over 4πR².'],
    steps: ($) => { const [, m, R] = FLOW[$.w]; const p = m * H * $.f; const A = 4 * PI * (R * 1000) ** 2; return [String.raw`$${n3(m)}\times7.4\times10^{-12}${$.f > 1 ? String.raw`\times4.5` : ''} = ${n3(p)}$ W`, String.raw`$4\pi R^2 = ${n3(A)}$ m², so $${n3((1000 * p) / A)}$ mW on each square metre.`, $.w === 'earth' ? 'Earth loses 47 TW today, more than its atoms give. The rest is heat left from its birth.' : 'That is a small part of Earth’s 92 mW/m².']; },
    second: ($) => { const [, m, R] = FLOW[$.w]; const q = area((c) => 2 * PI * (R * 1000) ** 2, -1, 1, 10); const f = $.t === 1 ? 1 : 4.5; return { p: (m * 7.4 * f) / 1e24, q: (m * 7.4e-9 * f) / q }; },
    cases: [kase('Earth’s mantle, about 30 TW', { w: 'earth', t: 1 }, { p: 29.9, q: 58.6 })],
  }),
  base('12', '4.3', 'heating', {
    title: 'The atoms run down',
    vars: { a: named(ATOM), t: range(1, 4.5, 0.5, 'billion years') },
    text: (T, $) => `${ATOM[$.a][0]} in rock gives ${ATOM[$.a][1]} × $10^{-12}$ W per kg of rock today. Its half-life is ${ATOM[$.a][2]} billion years. How much did it give ${T.t} billion years ago, in units of $10^{-12}$ W per kg? How many times more is that than today?`,
    parts: [
      num('h', ($) => ATOM[$.a][1] * 2 ** ($.t / ATOM[$.a][2]), '× 10⁻¹² W/kg', { label: 'then', traps: [[($) => ATOM[$.a][1] * 0.5 ** ($.t / ATOM[$.a][2]), 'Going back in time there were more atoms, not fewer.'], [($) => ATOM[$.a][1] * (1 + $.t / ATOM[$.a][2]), 'It doubles for each half-life. It does not grow in equal steps.']] }),
      num('k', ($) => 2 ** ($.t / ATOM[$.a][2]), 'times', { label: 'times today', traps: [[($) => $.t / ATOM[$.a][2], 'That is the number of half-lives.']] }),
    ],
    hints: ['How many half-lives fit in that time?', 'Going back, each half-life doubles the number of atoms.'],
    steps: ($) => { const [, h, L] = ATOM[$.a]; return [String.raw`Half-lives: $${$.t}/${L} = ${n3($.t / L)}$`, String.raw`$2^{${n3($.t / L)}} = ${n3(2 ** ($.t / L))}$`, String.raw`$${h}\times${n3(2 ** ($.t / L))} = ${n3(h * 2 ** ($.t / L))}$`]; },
    second: ($) => { const k = Math.exp((Math.LN2 * $.t) / ATOM[$.a][2]); return { h: ATOM[$.a][1] * k, k }; },
    cases: [kase('potassium when Earth was new', { a: 'k', t: 4.5 }, { h: 13.1, k: 12.13 })],
  }),
  base('13', '4.3', 'heating', {
    title: 'Hot without melting?', level: 3,
    vars: { R: range(100, 600, 50, 'km'), H: choice([7.4, 'today, 7.4'], [33.5, 'when it was new, 33.5']) },
    text: (T) => `In a ball of still rock with steady heating H, the middle is hotter than the surface by ρHR²/(6k). Take a radius of ${T.R} km, ρ = 3300 kg/m³ and k = 3.6 W/(m·K). Use the heating of rock ${T.H} × $10^{-12}$ W/kg. How much hotter is the middle? The surface is at 250 K, and rock grows soft near 1400 K. How large must the ball be for its middle to be soft?`,
    parts: [
      num('d', ($) => (3300 * $.H * 1e-12 * ($.R * 1000) ** 2) / 21.6, 'K', { label: 'hotter by', traps: [[($) => (3300 * $.H * 1e-12 * ($.R * 1000) ** 2) / 3.6, 'There is a 6 under the line, from the shape of a ball.']] }),
      num('r', ($) => sqrt((1150 * 21.6) / (3300 * $.H * 1e-12)) / 1000, 'km', { label: 'radius needed', traps: [[($) => sqrt((1400 * 21.6) / (3300 * $.H * 1e-12)) / 1000, 'The surface is already at 250 K. The middle must be 1150 K hotter than it.']] }),
    ],
    hints: ['Put R in metres.', 'For the second part set ρHR²/(6k) equal to 1400 − 250.'],
    steps: ($) => { const h = $.H * 1e-12; const d = (3300 * h * ($.R * 1000) ** 2) / 21.6; const r = sqrt((1150 * 21.6) / (3300 * h)); return [String.raw`$\frac{3300\times${n3(h)}\times(${n3($.R * 1000)})^2}{6\times3.6} = ${n3(d)}$ K`, String.raw`$R = \sqrt{\frac{6\times3.6\times1150}{3300\times${n3(h)}}} = ${n3(r)}$ m, or ${n3(r / 1000)} km.`, 'A steady state takes a time of about R²/(π²κ) to reach. For a large ball that is billions of years, so this is a guide and not a history.']; },
    second: ($) => { const h = $.H * 1e-12; const f = (Rm) => area((r) => (3300 * h * r) / (3 * 3.6), 0, Rm, 400); return { d: f($.R * 1000), r: root((x) => f(x * 1000) - 1150, 1, 5000) }; },
    cases: [kase('500 km today', { R: 500, H: 7.4 }, { d: 282.6, r: 1009 })],
  }),
  base('14', '4.3', 'heating', {
    title: 'The short, fierce heater', level: 2,
    vars: { t: range(1, 5, 0.5, 'million years'), who: choice(['small', 'A small body'], ['large', 'A large body']) },
    text: (T) => `In the first days of the Solar System, rock held aluminium-26. Its half-life is 0.717 million years. All of it, from the first moment, could give 6.0 × $10^{6}$ J to each kg of rock. ${T.who} gathers ${T.t} million years after the start. How much heat can the aluminium that is left still give each kg? Rock takes 1100 J to warm 1 kg by 1 K, and needs about 1300 K of warming before it melts. Does it melt, if no heat gets out?`,
    parts: [
      num('e', ($) => 6 * 0.5 ** ($.t / 0.717), 'MJ/kg', { label: 'heat left', traps: [[($) => 6, 'Some of it decayed before the body gathered.'], [($) => 6 * (1 - 0.5 ** ($.t / 0.717)), 'That part was given off before the body gathered.']] }),
      pick('m', 'the body', [['yes', 'Melts', 'The heat left is more than the 1.43 MJ/kg it takes.'], ['no', 'Stays solid', 'The heat left is less than the 1.43 MJ/kg it takes.']], ($) => (6 * 0.5 ** ($.t / 0.717) > 1.43 ? 'yes' : 'no')),
    ],
    valid: ($) => Math.abs(6 * 0.5 ** ($.t / 0.717) - 1.43) > 0.12,
    hints: ['Find how many half-lives have passed.', 'Warming by 1300 K takes 1100 × 1300 J for each kg.'],
    steps: ($) => { const e = 6 * 0.5 ** ($.t / 0.717); return [String.raw`$6.0\times 2^{-${$.t}/0.717} = ${n3(e)}$ MJ/kg`, String.raw`Needed: $1100\times1300 = 1.43$ MJ/kg`.replace('= 1.43$ MJ/kg', String.raw`= 1.43\times10^{6}$ J/kg`), 'So bodies that gathered in the first million years or so melted and sank their iron into cores. Those that gathered later stayed as they were. We have meteorites of both kinds.']; },
    second: ($) => { const l = Math.LN2 / 0.717; return { e: area((s) => 6 * l * Math.exp(-l * s), $.t, 30, 20000) }; },
    cases: [kase('2 million years late', { t: 2, who: 'small' }, { e: 0.868, m: 'no' })],
  }),
  base('15', '4.3', 'cooling', {
    title: 'The lid grows', level: 2,
    vars: { t: range(50, 1000, 50, 'million years'), w: choice(['moon', 'the Moon'], ['mars', 'Mars']) },
    text: (T) => `Cold works its way down into still rock. After a time t it has reached a depth of about 2√(κt). Take κ = $10^{-6}$ m²/s and 3.156 × $10^{7}$ s in a year. How thick is the stiff lid of ${T.w} after ${T.t} million years? How thick is it after four times as long?`,
    parts: [
      num('d', ($) => (2 * sqrt(1e-6 * $.t * 1e6 * YEAR)) / 1000, 'km', { label: 'lid', traps: [[($) => sqrt(1e-6 * $.t * 1e6 * YEAR) / 1000, 'Remember the 2 in front.'], [($) => 2 * sqrt(1e-6 * $.t * 1e6 * YEAR), 'That is in metres.']] }),
      num('e', ($) => (4 * sqrt(1e-6 * $.t * 1e6 * YEAR)) / 1000, 'km', { label: 'after four times as long', traps: [[($) => (8 * sqrt(1e-6 * $.t * 1e6 * YEAR)) / 1000, 'The depth goes as the square root of the time. Four times as long gives twice the depth.']] }),
    ],
    hints: ['Turn the time into seconds.', 'Four times the time gives the square root of four.'],
    steps: ($) => { const s = $.t * 1e6 * YEAR; return [String.raw`$t = ${n3(s)}$ s`, String.raw`$2\sqrt{10^{-6}\times${n3(s)}} = ${n3(2 * sqrt(1e-6 * s))}$ m, or ${n3((2 * sqrt(1e-6 * s)) / 1000)} km.`, `After four times as long: ${n3((4 * sqrt(1e-6 * s)) / 1000)} km. The heat made in the rock slows this down later on.`]; },
    second: ($) => { const s = $.t * 1e6 * YEAR; const d = root((x) => (x * 1000) ** 2 - 4e-6 * s, 0, 5000); return { d, e: root((x) => (x * 1000) ** 2 - 16e-6 * s, 0, 5000) }; },
    cases: [kase('100 million years', { t: 100, w: 'moon' }, { d: 112.4, e: 224.7 })],
  }),
  base('16', '4.4', 'dynamo', {
    title: 'Who has a magnetic field?', kind: 'conceptual',
    vars: { q: choice(['mars', 'Mars has no field around the whole planet now. Its old rocks are magnetic, and its young ones are not. What happened?'], ['gany', 'Ganymede, a moon of Jupiter, makes its own field. What does that show about its inside?'], ['iron', 'Can a large lump of solid, cold iron in a planet’s core keep up a field for billions of years?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the answer', [
      ['stop', 'It had a field early on, and it died when its core stopped churning', 'Rocks record the field that was there when they cooled.'],
      ['liquid', 'It has a liquid that conducts electricity, and that liquid is moving', 'Most likely liquid iron in its core.'],
      ['no', 'No. The centre is too hot for iron to stay magnetic, and nothing there renews the field', 'Iron loses its magnetism above about 1040 K. A lasting field needs moving liquid.'],
      ['spin', 'It turns fast, and that is all a field needs', 'Turning helps, but there must be a liquid that conducts and that is stirred.'],
    ], ($) => ({ mars: 'stop', gany: 'liquid', iron: 'no' })[$.q])],
    hints: ['A field needs three things: a liquid that conducts, something that stirs it, and a turning body.', 'Which of the three is missing, or must be there?'],
    steps: ($) => [{ mars: 'The old southern hills hold magnetic stripes. The large impact basins and the young plains hold none. So the field stopped about four billion years ago.', gany: 'It is the only moon known to have a magnetic field of its own.', iron: 'A bar magnet on your desk works because it is cool. Deep inside a planet it would not.' }[$.q]],
    cases: [kase('Wikipedia, Ganymede: its own magnetosphere', { q: 'gany' }, { a: 'liquid' })],
  }),
  base('17', '4.4', 'dynamo', {
    title: 'How weak is the field up here?',
    vars: { r: range(1.5, 10, 0.5, 'planet radii'), w: choice([30, 'Earth, where it is 30 μT at the equator'], [0.3, 'Mercury, where it is 0.30 μT at the equator']) },
    text: (T) => `The field of a planet falls as one over the cube of the distance from its centre. Take ${T.w}. How strong is it above the equator at ${T.r} planet radii from the centre? How far out is it down to 1% of its value at the ground?`,
    parts: [
      num('b', ($) => $.w / $.r ** 3, 'μT', { label: 'field there', traps: [[($) => $.w / $.r ** 2, 'This field falls as the cube, not the square.'], [($) => $.w / ($.r + 1) ** 3, 'The distance is already from the centre.']] }),
      num('d', () => cbrt(100), 'planet radii', { label: 'down to 1%', traps: [[() => 10, 'That is for an inverse square. Here r³ = 100.']] }),
    ],
    hints: ['Divide by r³.', 'For 1%, r³ must be 100.'],
    steps: ($) => [String.raw`$${$.w}/${$.r}^3 = ${n3($.w / $.r ** 3)}$ μT`, String.raw`$r = \sqrt[3]{100} = 4.642$ planet radii`, 'Mercury’s field is about 1% of Earth’s, so the wind from the Sun can press it close to the ground.'],
    second: ($) => ({ b: $.w * 2 ** (-3 * Math.log2($.r)), d: root((x) => x ** -3 - 0.01, 1, 50) }),
    cases: [kase('Earth at 2 radii', { r: 2, w: 30 }, { b: 3.75, d: 4.642 })],
  }),
  base('18', '4.3', 'heating', {
    title: 'Heat from falling together', level: 3,
    vars: { w: choice(['moon', 'the Moon'], ['mars', 'Mars'], ['earth', 'Earth']) },
    text: (T, $) => { const [, , R, m] = SQ[$.w]; return `Gathering a ball from far-off pieces sets free an energy of 3GM²/(5R). For ${T.w}, M is ${m} kg and R is ${R} km. G is 6.674 × $10^{-11}$ N·m²/kg². How much is that for each kg, in MJ? Rock takes 1100 J to warm 1 kg by 1 K. By how much would it warm, if none of the heat got away?`; },
    parts: [
      num('e', ($) => (0.6 * G * SQ[$.w][1]) / (SQ[$.w][2] * 1000) / 1e6, 'MJ/kg', { label: 'for each kg', traps: [[($) => (G * SQ[$.w][1]) / (SQ[$.w][2] * 1000) / 1e6, 'Keep the 3/5. The first pieces fell onto a smaller ball.']] }),
      num('T', ($) => (0.6 * G * SQ[$.w][1]) / (SQ[$.w][2] * 1000) / 1100, 'K', { label: 'warmer by', traps: [[($) => (G * SQ[$.w][1]) / (SQ[$.w][2] * 1000) / 1100, 'Keep the 3/5.']] }),
    ],
    hints: ['Divide the energy by M. One M is left: 3GM/(5R).', 'Then divide by 1100 J for each kelvin.'],
    steps: ($) => { const e = (0.6 * G * SQ[$.w][1]) / (SQ[$.w][2] * 1000); return [String.raw`$\frac{3\times6.674\times10^{-11}\times${n3(SQ[$.w][1])}}{5\times${n3(SQ[$.w][2] * 1000)}} = ${n3(e)}$ J/kg`, String.raw`$${n3(e)}/1100 = ${n3(e / 1100)}$ K`, $.w === 'moon' ? 'Much of that is lost to space while it gathers. Still, a fast birth can melt the outside of the Moon.' : 'Most of it is lost to space as the planet grows. But it is so much that a planet of this size begins hot, and its iron can sink.']; },
    second: ($) => { const [, M, R] = SQ[$.w]; const r = R * 1000; const rho = M / ((4 / 3) * PI * r ** 3); const U = area((q) => (G * ((4 / 3) * PI * rho * q ** 3) * 4 * PI * rho * q * q) / q, 0, r) / M; return { e: U / 1e6, T: U / 1100 }; },
    cases: [kase('the Moon', { w: 'moon' }, { e: 1.693, T: 1539 })],
  }),
  base('19', '4.2', 'waves', {
    title: 'Which clue for which question?', kind: 'conceptual', level: 2,
    vars: { q: choice(['spin', 'You have only an orbiter at a moon. It can measure the moon’s pull in detail, and how the moon wobbles. What can you learn?'], ['land', 'You may set down one instrument. You want to know how deep the edge of the core is, as well as you can. Which one?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the best answer', [
      ['factor', 'Its mean density and its spin factor, and so a rough model of its layers', 'These tell how much heavy stuff there is and how deep it sits. They do not see a sharp edge.'],
      ['seis', 'A seismometer, to catch waves that bounce off the core', 'The time of the echo gives the depth directly.'],
      ['drill', 'A drill', 'The deepest hole on Earth is 12 km. That is 0.2% of the way down.'],
      ['cam', 'A camera', 'It shows the surface. You would learn of the core only by guessing.'],
    ], ($) => ($.q === 'spin' ? 'factor' : 'seis'))],
    hints: ['What does each tool measure directly?', 'An echo gives a distance.'],
    steps: ($) => [$.q === 'spin' ? 'This is how we know that Ganymede has layers and that Callisto is less sorted. No one has landed on either.' : 'InSight did this on Mars, with one seismometer.'],
    cases: [kase('InSight', { q: 'land' }, { a: 'seis' })],
  }),
];
