/** Unit 1 bank: finding orbits, speeds on them, and trips. `second` finds each number another way. */
import { AU_KM, DAY, MU, days, path, speed, transfer } from '@flux/subjects/physics/planets/orbits.js';
import { area, choice, inUnit, kase, n3, named, num, pick, range, root } from './kit.js';

const base = inUnit('u1');
const { sqrt, cbrt, abs, PI, sin, cos, asin, hypot, log10 } = Math;
const RAD = PI / 180;
const E = 365.25;
/** Name, year in days, distance in AU, eccentricity. */
const PLANET = { mercury: ['Mercury', 87.97, 0.3871, 0.2056], venus: ['Venus', 224.7, 0.7233, 0.0068], mars: ['Mars', 686.98, 1.5237, 0.0934], jupiter: ['Jupiter', 4333, 5.203, 0.0489], saturn: ['Saturn', 10759, 9.537, 0.0565], uranus: ['Uranus', 30689, 19.19, 0.0472], neptune: ['Neptune', 60182, 30.07, 0.0086] };
const lap = (P) => 1 / abs(1 / E - 1 / P);
/** Days until the angle between two steady planets has grown by a full turn, by counting. */
const lapByCount = (P) => root((t) => abs(t / E - t / P) - 1, 1, 9000);

const BACK = { mars: ['Mars', 779.9], jupiter: ['Jupiter', 398.9], saturn: ['Saturn', 378.1] };
const FAR = { mercury: ['Mercury', 22.8], venus: ['Venus', 46.3] };
const BODY = { mars: ['Mars', 687], vesta: ['the asteroid Vesta', 1325], ceres: ['the dwarf planet Ceres', 1680] };
const COMET = { halley: ['Halley’s Comet', 74.7, 0.593], tempel: ['Comet 55P/Tempel–Tuttle', 33.2, 0.98], encke: ['Comet Encke', 3.30, 0.34], swift: ['Comet Swift–Tuttle', 133, 0.96] };
const FAST = { mercury: ['Mercury', 0.3871, 0.2056], mars: ['Mars', 1.5237, 0.0934], eros: ['the asteroid Eros', 1.458, 0.223], icarus: ['the asteroid Icarus', 1.078, 0.827] };
const MOON = { io: ['Io', 'Jupiter', 421.8, 1.769], titan: ['Titan', 'Saturn', 1221.9, 15.95], phobos: ['Phobos', 'Mars', 9.376, 0.3189], triton: ['Triton', 'Neptune', 354.8, 5.877], moon: ['the Moon', 'Earth', 384.4, 27.32] };
const TO = { mars: ['Mars', 1.5237], venus: ['Venus', 0.7233], jupiter: ['Jupiter', 5.203], saturn: ['Saturn', 9.537], ceres: ['the dwarf planet Ceres', 2.77] };
const G = 6.674e-11;
const weigh = (Mm, d) => (4 * PI * PI * (Mm * 1e6) ** 3) / (G * (d * DAY) ** 2);
const left = ($) => { const m = ((BODY[$.b][1] / E) % 1) * 360; return m > 180 ? 360 - m : m; };
const trip = ($) => transfer({ r2: TO[$.to][1] });
const sizeOf = ($) => cbrt(COMET[$.c][1] ** 2);
const aimTrip = { scenario: 'mars', setup(s, $) { s.logR = log10(TO[$.to][1]); } };

export const U1 = [
  base('1', '1.1', 'sightline', {
    title: 'Why wait a Mars year?', kind: 'conceptual',
    vars: { wait: choice(['mars', '687 days, one Mars year'], ['earth', '365 days, one Earth year']) },
    text: (T) => `You note where Mars stands among the stars. You do it again after ${T.wait}. You know where Earth was both times. Can the two sight lines tell you how far Mars is from the Sun?`,
    parts: [pick('a', 'the two lines', [
      ['yes', 'Yes. They cross at Mars', 'After one Mars year Mars is back at the same point. Earth is not, so you see that point from two places. That makes a triangle.'],
      ['same', 'No. Earth is back at the same place, so both lines start from one point', 'After one Earth year you look from the same place. Mars has moved, so the lines point two ways, but they cross only at Earth.'],
      ['far', 'No. Mars is too far away for any triangle', 'Earth moves by more than the distance to the Sun between the two nights. That is a fine base for a triangle.'],
    ], ($) => ($.wait === 'mars' ? 'yes' : 'same'))],
    hints: ['Which planet is back where it started after that wait?', 'A triangle needs one fixed far point and two places to look from.'],
    steps: ($) => [$.wait === 'mars' ? 'Mars has gone round once, so it is at the same point in space.' : 'Earth has gone round once, so you look from the same point in space.', $.wait === 'mars' ? 'Earth has gone round 1.88 times, so it is somewhere else. The two lines cross at Mars.' : 'Mars has gone round 0.53 times. Two lines from one place meet only at that place, so they say nothing about distance.'],
    cases: [kase('the lab’s method', { wait: 'mars' }, { a: 'yes' })],
  }),
  base('2', '1.1', 'synodic', {
    title: 'Next time at its best',
    vars: { p: named(PLANET, ['mars', 'jupiter', 'saturn', 'uranus']) },
    text: (T, $) => `${T.p} is best seen when Earth passes between it and the Sun. Its year is ${PLANET[$.p][1].toLocaleString('en-US')} days. Earth’s is 365.25 days. How many days pass from one such night to the next?`,
    parts: [num('s', ($) => lap(PLANET[$.p][1]), 'days', { label: 'the wait', tol: 0.01, traps: [[($) => 1 / (1 / E + 1 / PLANET[$.p][1]), 'They go round the same way. Subtract the two rates.'], [($) => abs(PLANET[$.p][1] - E), 'Subtract the rates, in turns per day. The times do not subtract.'], [() => E, 'The planet has moved on in that year, so Earth needs a little longer to catch it.']] })],
    hints: ['In one day Earth does 1/365.25 of a turn. How much does the other planet do?', 'Earth has to gain one full turn. Divide 1 by the turns it gains in a day.'],
    steps: ($) => { const P = PLANET[$.p][1]; return [String.raw`Earth gains $\frac{1}{365.25}-\frac{1}{${P}} = ${n3(1 / lap(P))}$ of a turn each day.`, String.raw`A full turn takes $1/${n3(1 / lap(P))} = ${n3(lap(P))}$ days.`, $.p === 'mars' ? 'Mars is nearly as fast as Earth, so the chase is long.' : 'The planet hardly moves, so Earth meets it again after a year and a little more.']; },
    second: ($) => ({ s: lapByCount(PLANET[$.p][1]) }),
    cases: [kase('Mars, 779.9 days: Wikipedia, Synodic period', { p: 'mars' }, { s: 779.9 }), kase('Jupiter, 398.8 days: Wikipedia, Synodic period', { p: 'jupiter' }, { s: 398.8 })],
  }),
  base('3', '1.1', 'synodic', {
    title: 'A year nobody has watched', level: 2,
    vars: { p: named(BACK) },
    text: (T, $) => `${T.p} stands opposite the Sun every ${BACK[$.p][1]} days. Earth’s year is 365.25 days. Find the length of its year in Earth years. Then find the size of its orbit in AU.`,
    parts: [
      num('P', ($) => 1 / (1 / E - 1 / BACK[$.p][1]) / E, 'years', { label: 'its year', tol: 0.02, traps: [[($) => BACK[$.p][1] / E, 'That is the time between two meetings. Earth had to chase it.'], [($) => 1 / (1 / E + 1 / BACK[$.p][1]) / E, 'This planet is slower than Earth. Its rate is Earth’s rate minus the meeting rate.']] }),
      num('a', ($) => cbrt((1 / (1 / E - 1 / BACK[$.p][1]) / E) ** 2), 'AU', { label: 'orbit size', tol: 0.02, traps: [[($) => 1 / (1 / E - 1 / BACK[$.p][1]) / E, 'That is the year. Use P² = a³.'], [($) => (1 / (1 / E - 1 / BACK[$.p][1]) / E) ** 1.5, 'Turn it round: a is the cube root of P².']] }),
    ],
    hints: ['Meetings per day = Earth’s turns per day − the planet’s turns per day.', 'With P in years and a in AU, a is the cube root of P².'],
    steps: ($) => { const S = BACK[$.p][1]; const d = 1 / (1 / E - 1 / S); return [String.raw`$\frac{1}{P} = \frac{1}{365.25}-\frac{1}{${S}} = ${n3(1 / d)}$ turns a day, so $P = ${n3(d)}$ days, or ${n3(d / E)} years.`, String.raw`$a = \sqrt[3]{${n3(d / E)}^2} = ${n3(cbrt((d / E) ** 2))}$ AU`]; },
    second: ($) => { const P = root((d) => lap(d) - BACK[$.p][1], 400, 20000) / E; return { P, a: root((a) => a ** 1.5 - P, 1, 30) }; },
    cases: [kase('Jupiter: 11.86 years and 5.20 AU', { p: 'jupiter' }, { P: 11.86, a: 5.2 })],
  }),
  base('4', '1.1', 'sightline', {
    title: 'Never far from the Sun', level: 2,
    vars: { p: named(FAR) },
    text: (T, $) => `Seen from Earth, ${T.p} never stands more than about ${FAR[$.p][1]}° from the Sun. Take both orbits as circles. At that moment your line of sight just touches its orbit. How large is its orbit, and how far is it from Earth then? Use AU.`,
    parts: [
      num('r', ($) => sin(FAR[$.p][1] * RAD), 'AU', { label: 'orbit size', tol: 0.01, traps: [[($) => cos(FAR[$.p][1] * RAD), 'That is its distance from Earth. The orbit’s radius is the side opposite the angle at Earth.'], [($) => Math.tan(FAR[$.p][1] * RAD), 'The right angle is at the planet, so Earth’s 1 AU is the longest side. Use the sine.']] }),
      num('d', ($) => cos(FAR[$.p][1] * RAD), 'AU', { label: 'distance from Earth', tol: 0.01, traps: [[($) => 1 - sin(FAR[$.p][1] * RAD), 'That is when it passes between you and the Sun. Here it is off to the side.'], [($) => sin(FAR[$.p][1] * RAD), 'That is its distance from the Sun.']] }),
    ],
    hints: ['A line that touches a circle meets the radius at a right angle. So there is a right triangle with Earth, the Sun and the planet.', 'The longest side is Earth to Sun, 1 AU.'],
    steps: ($) => [String.raw`The radius is opposite the angle at Earth: $r = \sin ${FAR[$.p][1]}° = ${n3(sin(FAR[$.p][1] * RAD))}$ AU.`, String.raw`The other side is $d = \cos ${FAR[$.p][1]}° = ${n3(cos(FAR[$.p][1] * RAD))}$ AU.`, $.p === 'mercury' ? 'Mercury’s orbit is not a circle, so the real angle runs from 18° to 28°.' : 'Venus’s orbit is nearly a circle, so this is close: it is 0.723 AU.'],
    // Walk the planet round and look for the widest angle.
    second: ($) => { const wide = (r) => { let m = 0; for (let i = 0; i < 4000; i++) { const t = (i * PI) / 4000; m = Math.max(m, Math.atan2(r * sin(t), 1 - r * cos(t))); } return m / RAD; }; const r = root((x) => wide(x) - FAR[$.p][1], 0.05, 0.95); return { r, d: sqrt(1 - r * r) }; },
    cases: [kase('Venus is 0.723 AU out', { p: 'venus' }, { r: 0.723, d: 0.691 })],
  }),
  base('5', '1.1', 'sightline', {
    title: 'The base of the triangle', level: 3,
    vars: { b: named(BODY) },
    text: (T, $) => `You look at ${T.b} twice, one of its own years apart: ${BODY[$.b][1].toLocaleString('en-US')} days. Earth’s year is 365.25 days and its orbit is close to a circle of 1 AU. How many degrees are there between Earth’s two places, by the short way round? And how far apart are they, in AU?`,
    parts: [
      num('th', left, '°', { label: 'angle at the Sun', tol: 0.02, traps: [[($) => ((BODY[$.b][1] / E) % 1) * 180, 'A whole turn is 360°.'], [($) => 360 - left($), 'That is the long way round.']] }),
      num('L', ($) => 2 * sin((left($) * RAD) / 2), 'AU', { label: 'distance between them', tol: 0.02, traps: [[($) => left($) * RAD, 'That is the length of the curved path. A triangle needs the straight line.'], [($) => 2 * sin(left($) * RAD), 'Use half the angle: split the triangle down the middle.']] }),
    ],
    hints: ['Divide the wait by 365.25. Drop the whole turns. What share of a turn is left, and is it shorter to go back?', 'Two sides of 1 AU with that angle between them: the third side is 2 sin(θ/2).'],
    steps: ($) => { const n = BODY[$.b][1] / E; return [`Earth makes ${n3(n)} turns.`, `The part past the last whole turn is ${n3((n % 1) * 360)}°. The short way round is ${n3(left($))}°.`, String.raw`$L = 2\sin(${n3(left($))}°/2) = ${n3(2 * sin((left($) * RAD) / 2))}$ AU`, 'A base that long makes a good triangle. A base near zero would not: the two lines would lie on top of each other.']; },
    second: ($) => { const t = (360 * BODY[$.b][1]) / E; const [x, y] = [cos(t * RAD), sin(t * RAD)]; return { th: Math.acos(x) / RAD, L: hypot(x - 1, y) }; },
    cases: [kase('Mars, as in the lab', { b: 'mars' }, { th: 42.9, L: 0.731 })],
  }),
  base('6', '1.2', 'kepler2', {
    title: 'The short season', kind: 'conceptual',
    vars: { h: choice(['north', 'northern'], ['south', 'southern']) },
    text: (T) => `Earth is closest to the Sun in early January. In the ${T.h} half of the world, which is shorter: winter or summer?`,
    parts: [pick('a', 'the shorter one', [
      ['winter', 'Winter', 'In the north, winter falls around January. Earth is close to the Sun then and moves fastest, so that quarter of the orbit takes less time.'],
      ['summer', 'Summer', 'In the south, summer falls around January. Earth moves fastest then, so that quarter of the orbit is over sooner.'],
      ['same', 'They are equal', 'They would be on a circle. On an ellipse the planet moves faster when it is closer.'],
    ], ($) => ($.h === 'north' ? 'winter' : 'summer'))],
    hints: ['When does Earth move fastest?', 'Which season does that half of the world have in January?'],
    steps: ($) => ['Equal areas in equal times: closer in, the line to the Sun is shorter, so the planet must move faster.', $.h === 'north' ? 'January is winter in the north. That winter is about five days shorter than the summer.' : 'January is summer in the south. That summer is about five days shorter than the winter.'],
    cases: [kase('northern winter, about 89 days', { h: 'north' }, { a: 'winter' })],
  }),
  base('7', '1.2', 'kepler3', {
    title: 'A year in the asteroid belt',
    vars: { a: range(2.1, 3.4, 0.1, 'AU'), who: choice(['stone', 'An asteroid'], ['probe', 'A spacecraft with its engine off'], ['dust', 'A grain of dust']) },
    text: (T) => `${T.who} circles the Sun at ${T.a} AU. How long is its year, in Earth years?`,
    parts: [num('P', ($) => $.a ** 1.5, 'years', { label: 'its year', tol: 0.015, traps: [[($) => $.a, 'The year grows faster than the distance. The path is longer and the speed is lower.'], [($) => cbrt($.a ** 2), 'That is the other way round. P is the square root of a³.'], [($) => $.a ** 3, 'Take the square root as well.']] })],
    hints: ['P² = a³, with P in years and a in AU.', 'Does the mass of the thing matter? Look for it in the law.'],
    steps: ($) => [String.raw`$a^3 = ${$.a}^3 = ${n3($.a ** 3)}$`, String.raw`$P = \sqrt{${n3($.a ** 3)}} = ${n3($.a ** 1.5)}$ years`, 'A rock, a ship or a grain of dust: the mass does not appear, so the answer is the same.'],
    second: ($) => ({ P: (days($.a) * DAY) / (365.256 * DAY) }),
    cases: [kase('2.5 AU, period 3.95 years: Wikipedia, Kirkwood gap', { a: 2.5, who: 'stone' }, { P: 3.95 })],
  }),
  base('8', '1.2', 'kepler3', {
    title: 'How far does it go?', level: 3,
    vars: { c: named(COMET) },
    text: (T, $) => `${T.c} comes back every ${COMET[$.c][1]} years. At its closest it is ${COMET[$.c][2]} AU from the Sun. Find the size a of its orbit, its farthest distance from the Sun, and its eccentricity.`,
    parts: [
      num('a', sizeOf, 'AU', { label: 'size a', tol: 0.02, traps: [[($) => COMET[$.c][1] ** 1.5, 'Turn it round: a is the cube root of P².']] }),
      num('Q', ($) => 2 * sizeOf($) - COMET[$.c][2], 'AU', { label: 'farthest distance', tol: 0.02, traps: [[($) => sizeOf($), 'That is measured from the middle of the ellipse. The Sun is near one end.'], [($) => sizeOf($) - COMET[$.c][2], 'The long axis is 2a, and the Sun divides it into the closest and the farthest distance.']] }),
      num('e', ($) => 1 - COMET[$.c][2] / sizeOf($), '', { label: 'eccentricity', tol: 0.02, traps: [[($) => COMET[$.c][2] / sizeOf($), 'That is 1 − e. The closest distance is a(1 − e).']] }),
    ],
    hints: ['The period gives a. Nothing else is needed for that.', 'Closest plus farthest is 2a. The closest is a(1 − e).'],
    steps: ($) => { const [, P, q] = COMET[$.c]; const a = sizeOf($); return [String.raw`$a = \sqrt[3]{${P}^2} = ${n3(a)}$ AU`, String.raw`Farthest: $2\times${n3(a)}-${q} = ${n3(2 * a - q)}$ AU.`, String.raw`$e = 1-\frac{${q}}{${n3(a)}} = ${n3(1 - q / a)}$`, $.c === 'encke' ? 'It never gets as far as Jupiter.' : $.c === 'tempel' ? 'It turns back near the orbit of Uranus.' : 'It turns back beyond Neptune, where it is far too faint to follow with a small telescope.']; },
    second: ($) => { const [, P, q] = COMET[$.c]; const a = root((x) => days(x) / days(1) - P, 1, 60); const e = root((x) => a * (1 - x) - q, 0, 1); return { a, e, Q: path({ a, e, phase: 0.5 }).r }; },
    cases: [kase('Halley reaches about 35 AU', { c: 'halley' }, { a: 17.74, Q: 34.9, e: 0.9666 })],
  }),
  base('9', '1.2', 'visviva', {
    title: 'Fastest and slowest', level: 2, lab: 'ellipse',
    vars: { b: named(FAST) },
    text: (T, $) => `The orbit of ${T.b} has a = ${FAST[$.b][1]} AU and e = ${FAST[$.b][2]}. A circular orbit at 1 AU has a speed of 29.78 km/s. How fast does it move at its closest point and at its farthest?`,
    parts: [
      num('p', ($) => speed(FAST[$.b][1] * (1 - FAST[$.b][2]), FAST[$.b][1]), 'km/s', { label: 'at its closest', tol: 0.015, traps: [[($) => speed(FAST[$.b][1], FAST[$.b][1]), 'That is the speed on a circle of size a. Use the real distance, a(1 − e).'], [($) => 29.78 * sqrt(2 / (FAST[$.b][1] * (1 - FAST[$.b][2]))), 'That is the speed to escape. Subtract 1/a inside the root.']] }),
      num('q', ($) => speed(FAST[$.b][1] * (1 + FAST[$.b][2]), FAST[$.b][1]), 'km/s', { label: 'at its farthest', tol: 0.015, traps: [[($) => speed(FAST[$.b][1] * (1 - FAST[$.b][2]), FAST[$.b][1]), 'That is at the closest point. The farthest is a(1 + e).']] }),
    ],
    hints: ['In AU and with Earth’s speed as the unit, v = 29.78 √(2/r − 1/a).', 'The closest distance is a(1 − e), and the farthest is a(1 + e).'],
    steps: ($) => { const [, a, e] = FAST[$.b]; const [r, R] = [a * (1 - e), a * (1 + e)]; return [`Distances: ${n3(r)} and ${n3(R)} AU.`, String.raw`Closest: $29.78\sqrt{\frac{2}{${n3(r)}}-\frac{1}{${a}}} = ${n3(speed(r, a))}$ km/s`, String.raw`Farthest: $29.78\sqrt{\frac{2}{${n3(R)}}-\frac{1}{${a}}} = ${n3(speed(R, a))}$ km/s`, 'Check: distance times speed is the same at both ends.']; },
    // Angular momentum of the ellipse, h² = GMa(1 − e²), over the distance.
    second: ($) => { const [, a, e] = FAST[$.b]; const h = sqrt(MU * a * AU_KM * (1 - e * e)); return { p: h / (a * (1 - e) * AU_KM), q: h / (a * (1 + e) * AU_KM) }; },
    sim: { scenario: 'mars', setup(s, $) { Object.assign(s, { logA: log10(FAST[$.b][1]), e: FAST[$.b][2], phase: 0 }); }, read: (c) => ({ p: c.fast, q: c.slow }) },
    cases: [kase('Mercury: 59.0 and 38.9 km/s', { b: 'mercury' }, { p: 58.98, q: 38.86 })],
  }),
  base('10', '1.2', 'kepler2', {
    title: 'Trade distance for speed',
    vars: { k: range(1.2, 6, 0.4, 'times'), v: range(20, 60, 2, 'km/s'), way: choice(['out', 'farthest'], ['in', 'closest']) },
    text: (T, $) => `An asteroid’s farthest point is ${T.k} times as far from the Sun as its closest. At its ${$.way === 'out' ? 'closest' : 'farthest'} point it moves at ${T.v} km/s. How fast does it move at its ${T.way}?`,
    valid: ($) => ($.way === 'out' ? $.v >= 30 : $.v <= 24),
    parts: [num('u', ($) => ($.way === 'out' ? $.v / $.k : $.v * $.k), 'km/s', { label: 'the other speed', traps: [[($) => ($.way === 'out' ? $.v * $.k : $.v / $.k), 'Farther from the Sun means slower.'], [($) => ($.way === 'out' ? $.v / sqrt($.k) : $.v * sqrt($.k)), 'The root belongs to circles of two sizes. On one orbit, distance times speed stays the same at the two ends.']] })],
    hints: ['At both ends the motion is straight across the line to the Sun.', 'There r times v is the same: angular momentum is kept.'],
    steps: ($) => [String.raw`$r_1v_1 = r_2v_2$`, $.way === 'out' ? String.raw`$${$.v}/${$.k} = ${n3($.v / $.k)}$ km/s` : String.raw`$${$.v}\times${$.k} = ${n3($.v * $.k)}$ km/s`],
    // Energy: v² differs by 2GM(1/near − 1/far). Solve for the near distance first.
    second: ($) => { const near = $.way === 'out' ? $.v : null; const f = (vn) => { const r = (2 * MU * $.k) / (($.k + 1) * vn * vn); return sqrt(vn * vn - 2 * MU * (1 / r - 1 / ($.k * r))); }; return { u: near ? f(near) : root((vn) => f(vn) - $.v, 1, 400) }; },
    cases: [kase('twice as far is half as fast', { k: 2, v: 40, way: 'out' }, { u: 20 })],
  }),
  base('11', '1.2', 'kepler3', {
    title: 'Same size, different shape', kind: 'conceptual', level: 2,
    vars: { q: choice(['year', 'takes longer to go round'], ['near', 'gets closer to the Sun']) },
    text: (T) => `Two asteroids have orbits with the same semi-major axis. One is a circle and the other is a long, thin ellipse. Which one ${T.q}?`,
    parts: [pick('a', 'it is', [
      ['circle', 'The one on the circle', 'The circle never comes closer than a, and its year is set by a alone.'],
      ['thin', 'The one on the thin ellipse', 'Its closest distance is a(1 − e), which is small when e is near 1.'],
      ['same', 'Neither: it is the same for both', 'P² = a³ has no e in it. What the thin orbit loses by going far and slow, it wins back by rushing past the Sun.'],
    ], ($) => ($.q === 'year' ? 'same' : 'thin'))],
    hints: ['Which of a and e appear in Kepler’s third law?', 'The closest distance is a(1 − e).'],
    steps: ($) => [$.q === 'year' ? 'P² = a³, and a is the same. So the years are equal, whatever the shape.' : 'The closest distance is a(1 − e). For the circle it is a. For the thin one it is much less.'],
    cases: [kase('a alone sets the year', { q: 'year' }, { a: 'same' })],
  }),
  base('12', '1.2', 'kepler3', {
    title: 'A moon weighs its planet', level: 2,
    vars: { m: named(MOON) },
    text: (T, $) => `${$.m === 'moon' ? 'The Moon' : T.m} circles ${MOON[$.m][1]} at ${(MOON[$.m][2] * 1000).toLocaleString('en-US')} km, once in ${MOON[$.m][3]} days. G is 6.674 × $10^{-11}$ N·m²/kg². Find the mass of ${MOON[$.m][1]} in kg. Then give it in Earths, where one Earth is 5.972 × $10^{24}$ kg.`,
    parts: [
      num('M', ($) => weigh(MOON[$.m][2], MOON[$.m][3]), 'kg', { label: 'mass', tol: 0.02, traps: [[($) => weigh(MOON[$.m][2] / 1000, MOON[$.m][3]), 'Turn kilometres into metres before you cube them.'], [($) => weigh(MOON[$.m][2], MOON[$.m][3]) * DAY ** 2, 'Turn days into seconds.']] }),
      num('k', ($) => weigh(MOON[$.m][2], MOON[$.m][3]) / 5.972e24, 'Earths', { label: 'in Earths', tol: 0.03 }),
    ],
    hints: ['Gravity turns the moon: GMm/r² = mv²/r, and v = 2πr/P.', 'So M = 4π²r³/(GP²), with r in metres and P in seconds.'],
    steps: ($) => { const [, , r, P] = MOON[$.m]; const M = weigh(r, P); return [String.raw`$r = ${n3(r * 1e6)}$ m and $P = ${n3(P * DAY)}$ s`, String.raw`$M = \frac{4\pi^2r^3}{GP^2} = ${n3(M)}$ kg`, String.raw`Divide by $5.972\times10^{24}$: ${n3(M / 5.972e24)} Earths.`]; },
    second: ($) => { const [, , r, P] = MOON[$.m]; const v = (2 * PI * r * 1e6) / (P * DAY); const M = (v * v * r * 1e6) / G; return { M, k: M / 5.972e24 }; },
    cases: [kase('Io gives Jupiter, 1.90 × 10²⁷ kg, 318 Earths', { m: 'io' }, { M: 1.898e27, k: 318 })],
  }),
  base('13', '1.3', 'transfer', {
    title: 'Which way to push?', kind: 'conceptual',
    vars: { to: choice(['in', 'Venus, closer to the Sun than Earth'], ['out', 'Mars, farther from the Sun than Earth']) },
    text: (T) => `A ship has left Earth’s gravity and circles the Sun along with Earth. You want it to coast to ${T.to}. What should its engine do?`,
    parts: [pick('a', 'the engine', [
      ['fast', 'Speed it up along its path', 'More speed gives it more energy, so the far side of its orbit moves out.'],
      ['slow', 'Slow it down along its path', 'Less speed gives it less energy, so the far side of its orbit sinks toward the Sun.'],
      ['aim', 'Point straight at the planet and push', 'The ship already moves sideways at 30 km/s. A push toward the planet wastes fuel, and the planet will have moved.'],
    ], ($) => ($.to === 'in' ? 'slow' : 'fast'))],
    hints: ['The size of an orbit depends on its energy.', 'The far side of the new orbit must just touch the target’s orbit.'],
    steps: ($) => [$.to === 'in' ? 'To fall inward it must move slower than Earth does. Then the Sun pulls it in.' : 'To climb outward it must move faster than Earth does.', 'The push changes the far side of the orbit, half a turn away.'],
    cases: [kase('the lab’s Venus trip', { to: 'in' }, { a: 'slow' })],
  }),
  base('14', '1.3', 'transfer', {
    title: 'How long is the trip?', lab: 'trip',
    vars: { to: named(TO) },
    text: (T, $) => `A ship coasts from Earth’s orbit, at 1 AU, to ${T.to}, at ${TO[$.to][1]} AU. Its path is half of an ellipse that touches both orbits. Find the size a of that ellipse and the time the trip takes, in days. A year is 365.25 days.`,
    parts: [
      num('a', ($) => (1 + TO[$.to][1]) / 2, 'AU', { label: 'size a', tol: 0.01, traps: [[($) => 1 + TO[$.to][1], 'That is the long axis, from one end to the other. The size a is half of it.'], [($) => abs(TO[$.to][1] - 1) / 2, 'The Sun lies between the two ends, so the distances add.']] }),
      num('t', ($) => trip($).trip, 'days', { label: 'trip time', tol: 0.015, traps: [[($) => 2 * trip($).trip, 'That is the whole ellipse. The ship flies half of it.'], [($) => 365.25 * (1 + TO[$.to][1]) / 4, 'The period is a to the power 3/2, in years.']] }),
    ],
    hints: ['The long axis runs from Earth’s orbit, past the Sun, to the target’s orbit.', 'P = a^(3/2) in years. The ship does half of that.'],
    steps: ($) => { const t = trip($); return [String.raw`$a = \frac{1+${TO[$.to][1]}}{2} = ${n3(t.a)}$ AU`, String.raw`$P = ${n3(t.a)}^{3/2} = ${n3(t.a ** 1.5)}$ years`, `Half of that is ${n3(t.a ** 1.5 / 2)} years, or ${n3(t.trip)} days.`]; },
    second: ($) => { const r2 = TO[$.to][1]; const [R1, R2] = [AU_KM, r2 * AU_KM]; const h = sqrt((2 * MU * R1 * R2) / (R1 + R2)); const e = (r2 - 1) / (r2 + 1); const p = (h * h) / MU; return { a: root((x) => 2 * x - 1 - r2, 0, 50), t: area((th) => (p / (1 + e * cos(th))) ** 2 / h, 0, PI) / DAY }; },
    sim: { ...aimTrip, read: (c) => ({ a: c.a, t: c.trip }) },
    cases: [kase('Earth to Mars, about 9 months: Wikipedia, Hohmann transfer orbit', { to: 'mars' }, { a: 1.262, t: 258.9 })],
  }),
  base('15', '1.3', 'visviva', {
    title: 'The first burn', level: 2, lab: 'trip',
    vars: { to: named(TO) },
    text: (T, $) => `A ship moves with Earth round the Sun, at 29.78 km/s and 1 AU. It must get onto an ellipse that touches the orbit of ${T.to}, at ${TO[$.to][1]} AU. By how much must its speed change? Give a positive number.`,
    parts: [num('v', ($) => trip($).dv1, 'km/s', { label: 'change in speed', tol: 0.03, traps: [[($) => trip($).v1, 'That is the speed it needs. Earth already gives it 29.78 km/s.'], [($) => trip($).dv2, 'That is the burn at the other end.'], [($) => abs(29.78 - 29.78 / sqrt(TO[$.to][1])), 'That is the difference between two circles. The ship needs the speed of an ellipse, at the point where it leaves.']] })],
    hints: ['Find the ellipse first: a is half of (1 + the target’s distance).', 'At r = 1 AU the ship needs 29.78 √(2 − 1/a).'],
    steps: ($) => { const t = trip($); return [String.raw`$a = ${n3(t.a)}$ AU`, String.raw`It needs $29.78\sqrt{2-\frac{1}{${n3(t.a)}}} = ${n3(t.v1)}$ km/s.`, `The change is ${n3(t.dv1)} km/s, ${t.r2 > 1 ? 'faster' : 'slower'} than Earth.`]; },
    second: ($) => { const r = TO[$.to][1]; return { v: abs(29.7847 * sqrt((2 * r) / (1 + r)) - 29.7847) }; },
    sim: { ...aimTrip, read: (c) => ({ v: c.dv1 }) },
    cases: [kase('Earth to Mars, 2.9 km/s: Wikipedia, Hohmann transfer orbit', { to: 'mars' }, { v: 2.945 })],
  }),
  base('16', '1.3', 'transfer', {
    title: 'Aim where it will be', level: 3, lab: 'trip',
    vars: { to: named(TO, ['mars', 'jupiter', 'saturn', 'ceres']) },
    text: (T, $) => `A ship leaves Earth for ${T.to}, on half an ellipse of size a = ${(1 + TO[$.to][1]) / 2} AU. The target is at ${TO[$.to][1]} AU. Find the trip time in years, the angle the target moves in that time, and how far ahead of Earth the target must be at launch.`,
    parts: [
      num('t', ($) => ((1 + TO[$.to][1]) / 2) ** 1.5 / 2, 'years', { label: 'trip time', tol: 0.015, traps: [[($) => ((1 + TO[$.to][1]) / 2) ** 1.5, 'The ship flies half the ellipse.']] }),
      num('m', ($) => 180 - trip($).lead, '°', { label: 'angle the target moves', tol: 0.02, traps: [[($) => (360 * ((1 + TO[$.to][1]) / 2) ** 1.5) / 2, 'That is how far Earth moves. Divide by the target’s own year.']] }),
      num('l', ($) => trip($).lead, '°', { label: 'target ahead by', tol: 0.03, traps: [[($) => 180 + (180 - trip($).lead), 'The target must start behind the meeting point, so subtract.'], [() => 180, 'The meeting point is 180° ahead. The target is not there yet when the ship leaves.']] }),
    ],
    hints: ['The target’s own year is its distance to the power 3/2, in years.', 'They meet 180° from where the ship left.'],
    steps: ($) => { const r = TO[$.to][1]; const t = trip($); const y = t.a ** 1.5 / 2; return [String.raw`$t = \tfrac12\times${n3(t.a)}^{3/2} = ${n3(y)}$ years`, String.raw`The target’s year is $${r}^{3/2} = ${n3(r ** 1.5)}$ years, so it moves $360°\times${n3(y)}/${n3(r ** 1.5)} = ${n3(180 - t.lead)}°$.`, String.raw`It must start $180°-${n3(180 - t.lead)}° = ${n3(t.lead)}°$ ahead of Earth.`]; },
    second: ($) => { const r = TO[$.to][1]; const t = days((1 + r) / 2) / 2 / days(1); const m = ((t * 29.7847 * sqrt(1 / r)) / (29.7847 * r)) * 360; return { t, m, l: 180 - m }; },
    sim: { ...aimTrip, read: (c) => ({ l: c.lead }) },
    cases: [kase('Mars must lead by about 44°', { to: 'mars' }, { t: 0.709, m: 135.7, l: 44.3 })],
  }),
  base('17', '1.3', 'escape', {
    title: 'Leaving the Sun', level: 2,
    vars: { p: named(PLANET, ['mercury', 'venus', 'mars', 'jupiter', 'saturn']) },
    text: (T, $) => `A ship circles the Sun at the distance of ${T.p}, ${PLANET[$.p][2]} AU, far from the planet itself. A circular orbit at 1 AU has a speed of 29.78 km/s. Find the speed it needs to leave the solar system from there. How much must it add to its circular speed?`,
    parts: [
      num('v', ($) => 29.78 * sqrt(2 / PLANET[$.p][2]), 'km/s', { label: 'speed to escape', tol: 0.015, traps: [[($) => 29.78 * sqrt(1 / PLANET[$.p][2]), 'That keeps it on a circle. To leave it needs √2 times that.'], [() => 29.78 * sqrt(2), 'That is from Earth’s distance. The Sun’s pull is different here.']] }),
      num('d', ($) => 29.78 * (sqrt(2) - 1) / sqrt(PLANET[$.p][2]), 'km/s', { label: 'to add', tol: 0.02, traps: [[($) => 29.78 * sqrt(2 / PLANET[$.p][2]) - 29.78, 'Subtract the circular speed at this distance, not Earth’s.']] }),
    ],
    hints: ['The circular speed falls as one over the square root of the distance.', 'To escape, the energy must be zero: ½v² = GM/r. That speed is √2 times the circular speed.'],
    steps: ($) => { const r = PLANET[$.p][2]; const c = 29.78 / sqrt(r); return [String.raw`Circular: $29.78/\sqrt{${r}} = ${n3(c)}$ km/s`, String.raw`Escape: $\sqrt2\times${n3(c)} = ${n3(c * sqrt(2))}$ km/s`, `It must add ${n3(c * (sqrt(2) - 1))} km/s.`]; },
    second: ($) => { const r = PLANET[$.p][2] * AU_KM; const v = sqrt(2 * area((u) => (MU / (r / u) ** 2) * (r / u ** 2), 0, 1, 200)); return { v, d: v - sqrt(MU / r) }; },
    cases: [kase('at Jupiter’s distance, 18.5 km/s', { p: 'jupiter' }, { v: 18.46, d: 5.41 })],
  }),
  base('18', '1.3', 'synodic', {
    title: 'Miss the bus', kind: 'conceptual', level: 2,
    text: () => 'Chances to launch to Mars come every 26 months. Chances to launch to Jupiter come every 13 months, though Jupiter is much farther away. Why?',
    parts: [pick('a', 'the reason', [
      ['rate', 'Mars moves almost as fast round the Sun as Earth, so Earth takes long to lap it', 'The wait depends on the difference between the two rates. Jupiter hardly moves, so Earth comes round to it in little more than a year.'],
      ['pull', 'Jupiter’s gravity pulls the ship in, so any time will do', 'Its gravity helps only at the very end. The ship must still meet it.'],
      ['size', 'Jupiter is large, so it is easier to hit', 'Both are tiny targets next to the size of the orbits.'],
      ['trip', 'The trip to Mars takes longer', 'The trip to Mars is much shorter: 9 months against nearly 3 years.'],
    ], 'rate')],
    hints: ['After a launch, what must happen before the planets stand in the same places again?', 'Think of a runner lapping a slow runner and a fast one.'],
    steps: () => ['The planets must return to the same angle. Earth does this by gaining a full turn.', 'Earth gains on Mars by 0.47 turns a year, and on Jupiter by 0.92. So it needs 2.1 years for Mars and 1.1 for Jupiter.'],
    cases: [kase('26 months for Mars: Wikipedia, Hohmann transfer orbit', {}, { a: 'rate' })],
  }),
  base('19', '1.3', 'synodic', {
    title: 'How long must the crew stay?', level: 3,
    vars: { to: choice(['mars', 'Mars, whose year is 687.0 days, on a trip of 258.9 days'], ['venus', 'Venus, whose year is 224.7 days, on a trip of 146.1 days']) },
    text: (T) => `A crew coasts to ${T.to} each way. Earth’s year is 365.25 days. Take the orbits as circles. By how many degrees does Earth go round while they travel out? How long must they stay before they can coast home, in days? And how long is the whole journey?`,
    derive: ($) => { const [P, t] = $.to === 'mars' ? [687, 258.9] : [224.7, 146.1]; const moved = (360 * t) / E; const ahead = moved - 180; const rate = 360 / E - 360 / P; let need = -2 * ahead; while (need / rate <= 0) need += 360 * Math.sign(rate); return { P, t, moved, ahead, rate, stay: need / rate }; },
    parts: [
      num('e', ($) => $.moved, '°', { label: 'Earth goes round by', tol: 0.02, traps: [[($) => (360 * $.t) / $.P, 'That is the other planet’s motion. Use Earth’s year.']] }),
      num('s', ($) => $.stay, 'days', { label: 'the stay', tol: 0.03, traps: [[($) => lap($.P), 'That is the time between two launches from Earth. They already used some of it on the way.'], [($) => 2 * abs($.ahead) / abs($.rate), 'Work out which planet pulls ahead. Here the angle must grow the long way round.']] }),
      num('w', ($) => 2 * $.t + $.stay, 'days', { label: 'whole journey', tol: 0.03, traps: [[($) => 2 * $.t, 'Add the stay.'], [($) => $.t + $.stay, 'They travel twice.']] }),
    ],
    hints: ['They arrive 180° from where Earth was at the start. So on arrival Earth is ahead of them by (its own motion − 180°).', 'The way home is the way out run backward. So Earth must then be behind them by the same angle as it was ahead. Ask how long the angle takes to get there, and remember that angles repeat after 360°.'],
    steps: ($) => [String.raw`Earth moves $360°\times${$.t}/365.25 = ${n3($.moved)}°$.`, `On arrival Earth is ${n3(abs($.ahead))}° ${$.ahead > 0 ? 'ahead of' : 'behind'} the crew. To go home it must be ${n3(abs($.ahead))}° ${$.ahead > 0 ? 'behind' : 'ahead'}.`, `Each day Earth ${$.rate > 0 ? 'gains' : 'loses'} ${n3(abs($.rate))}°. The angle must change by ${n3(360 - 2 * abs($.ahead))}°, which takes ${n3($.stay)} days.`, `The whole journey is 2 × ${$.t} + ${n3($.stay)} = ${n3(2 * $.t + $.stay)} days.`],
    // Step through the days until a ship leaving the planet would meet Earth.
    second: ($) => { const at = (P, t) => (360 * t) / P; const gap = (stay) => { const go = $.t + stay; const ship = 180 + at($.P, stay) + 180; const earth = at(E, go + $.t); return ((((earth - ship) % 360) + 540) % 360) - 180; }; let s = 1; while (!(abs(gap(s)) < 2 && gap(s) * gap(s + 0.5) <= 0)) s += 0.5; s = root((x) => gap(x), s, s + 0.5); return { e: at(E, $.t), s, w: 2 * $.t + s }; },
    cases: [kase('a Mars stay of about 454 days', { to: 'mars' }, { e: 255.2, s: 454, w: 972 })],
  }),
  base('20', '1.2', 'kepler2', {
    title: 'Read the speed graph', kind: 'conceptual', level: 2, lab: 'ellipse',
    vars: { g: choice(['flat', 'It is flat'], ['spike', 'It is low for almost the whole year, with one short, tall spike']) },
    text: (T) => `You plot a body’s speed through its year. ${T.g}. What does its orbit look like?`,
    parts: [pick('a', 'the orbit', [
      ['circle', 'A circle', 'Only on a circle does the distance, and so the speed, never change.'],
      ['thin', 'A long, thin ellipse with the Sun near one end', 'It rushes past the Sun and then spends most of its year far out, where it is slow.'],
      ['near', 'A slightly flattened circle, like Mars’s orbit', 'Its speed would rise and fall gently, by a fifth or so.'],
    ], ($) => ($.g === 'flat' ? 'circle' : 'thin'))],
    hints: ['The speed depends on the distance from the Sun.', 'Compare Earth and Halley’s Comet in the lab.'],
    steps: ($) => [$.g === 'flat' ? 'A steady speed means a steady distance. That is a circle.' : 'A short spike means a short visit close to the Sun. The long, low part is the slow far end. Comets look like this.'],
    cases: [kase('Halley in the lab', { g: 'spike' }, { a: 'thin' })],
  }),
];
