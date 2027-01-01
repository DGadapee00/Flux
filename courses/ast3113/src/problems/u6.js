/** Unit 6 bank: tides that heat, ice shells, the glow of giants, comets, and rocks that fall. */
import { fall, gasRate, kneaded, warmIce } from '@flux/subjects/physics/planets/small.js';
import { SIGMA, SUNLIGHT } from '@flux/subjects/physics/planets/air.js';
import { area, choice, inUnit, kase, n3, named, num, pick, range, root } from './kit.js';

const base = inUnit('u6');
const { PI, log, acos } = Math;
const G = 6.674e-11;
const DAY = 86400;
const YEAR = 3.156e7;
const SIG = '5.67 × $10^{-8}$ W/(m²·K⁴)';

/** Name, days, radius km, e, k₂/Q, M of planet, a in 1000 km. */
const MOON = { io: ['Io', 1.769, 1821.6, 0.0041, 0.015, 1.898e27, 421.8], europa: ['Europa', 3.551, 1560.8, 0.0094, 0.0025, 1.898e27, 671], enceladus: ['Enceladus', 1.37, 252.1, 0.0047, 0.015, 5.683e26, 238] };
const heat = ([, d, R, e, k]) => (10.5 * k * ((2 * PI * R * 1000) / (d * DAY)) ** 5 * e * e) / G;
/** Name, distance AU, share thrown back, temperature, radius km, own heat W/m². */
const GIANT = { jupiter: ['Jupiter', 5.2, 0.5, 124.4, 69911], saturn: ['Saturn', 9.58, 0.34, 95, 58232], neptune: ['Neptune', 30.1, 0.29, 59.3, 24622] };
const sent = ($) => SIGMA * GIANT[$.p][3] ** 4;
const took = ($) => (SUNLIGHT * (1 - GIANT[$.p][2])) / (4 * GIANT[$.p][1] ** 2);
const ROCK = { stone: ['stone', 3300], iron: ['iron', 7800], loose: ['loose, crumbly stone', 2000] };
const ball = ($) => (PI / 6) * ROCK[$.k][1] * $.L ** 3;

export const U6 = [
  base('1', '6.1', 'kneading', {
    title: 'The heat of a bent moon', level: 2,
    vars: { m: named(MOON) },
    text: (T, $) => { const [n, d, R, e, k] = MOON[$.m]; return `${n} goes round its planet in ${d} days, on an orbit with e = ${e}. Its radius is ${R} km. How easily it bends and rubs is k₂/Q = ${k}. The heat from tides is (21/2)(k₂/Q)n⁵R⁵e²/G, where n is 2π over the period and G is 6.674 × $10^{-11}$ N·m²/kg². Find nR, which is a speed. Then find the heat, in units of $10^{12}$ W.`; },
    parts: [
      num('u', ($) => (2 * PI * MOON[$.m][2] * 1000) / (MOON[$.m][1] * DAY), 'm/s', { label: 'nR', traps: [[($) => (MOON[$.m][2] * 1000) / (MOON[$.m][1] * DAY), 'n is 2π over the period.'], [($) => (2 * PI * MOON[$.m][2]) / (MOON[$.m][1] * DAY), 'Put the radius in metres.']] }),
      num('E', ($) => heat(MOON[$.m]) / 1e12, '× 10¹² W', { label: 'heat', tol: 0.03, traps: [[($) => heat(MOON[$.m]) / MOON[$.m][3] / 1e12, 'The orbit’s e is squared.'], [($) => heat(MOON[$.m]) / 10.5 / 1e12, 'Keep the 21/2.']] }),
    ],
    hints: ['Change days to seconds and km to metres.', 'n⁵R⁵ is (nR)⁵.'],
    steps: ($) => { const [, d, R, e, k] = MOON[$.m]; const u = (2 * PI * R * 1000) / (d * DAY); return [String.raw`$nR = \frac{2\pi\times${n3(R * 1000)}}{${n3(d * DAY)}} = ${n3(u)}$ m/s`, String.raw`$(nR)^5 = ${n3(u ** 5)}$ and $e^2 = ${n3(e * e)}$.`, String.raw`$\frac{10.5\times${k}\times${n3(u ** 5)}\times${n3(e * e)}}{6.674\times10^{-11}} = ${n3(heat(MOON[$.m]))}$ W`, $.m === 'io' ? 'Io is measured at 0.6 to 1.6 × 10¹⁴ W. It has the most active volcanoes we know.' : 'How easily the moon bends is a guess from models, so the heat is uncertain by several times.']; },
    second: ($) => { const [, d, R, e, k, M] = MOON[$.m]; const a = Math.cbrt(G * M * ((d * DAY) / (2 * PI)) ** 2) / 1e6; const c = kneaded({ M, a, e, R, soft: k }); return { u: (2 * PI * R * 1000) / (c.days * DAY), E: (c.tidal * 4 * PI * (R * 1000) ** 2) / 1e12 }; },
    cases: [kase('Io', { m: 'io' }, { u: 74.88, E: 93.42 })],
  }),
  base('2', '6.1', 'shell', {
    title: 'How thick is the ice?',
    vars: { w: choice([100, 'Europa, where the top of the ice is at 100 K'], [75, 'Enceladus, where the top of the ice is at 75 K']), F: range(0.02, 0.06, 0.005, 'W') },
    text: (T) => `Each square metre of ground lets out ${T.F} W. Consider ${T.w}. The sea below is at 270 K. Ice lets heat through more easily when it is cold, and the thickness works out as 567 ln(270/T_top)/F in metres, with F in W/m². How thick is the ice? How thick would it be if twice the heat came out?`,
    parts: [
      num('D', ($) => (567 * log(270 / $.w)) / $.F / 1000, 'km', { label: 'ice', traps: [[($) => (567 * log(270 / $.w)) / $.F, 'That is in metres.'], [($) => (567 * (270 / $.w)) / $.F / 1000, 'Take the natural logarithm of the ratio.']] }),
      num('H', ($) => (567 * log(270 / $.w)) / $.F / 2000, 'km', { label: 'with twice the heat', traps: [[($) => (2 * 567 * log(270 / $.w)) / $.F / 1000, 'More heat needs thinner ice to get out.']] }),
    ],
    hints: ['Find ln(270/T_top) first.', 'F is below the line, so twice F gives half the thickness.'],
    steps: ($) => [String.raw`$\ln(270/${$.w}) = ${n3(log(270 / $.w))}$`, String.raw`$567\times${n3(log(270 / $.w))}/${$.F} = ${n3((567 * log(270 / $.w)) / $.F)}$ m`, `Half of that is ${n3((567 * log(270 / $.w)) / $.F / 2000)} km.`],
    second: ($) => { const D = area((t) => 567 / t, $.w, 270, 4000) / $.F / 1000; return { D, H: D / 2 }; },
    cases: [kase('Europa', { w: 100, F: 0.04 }, { D: 14.08, H: 7.04 })],
  }),
  base('3', '6.1', 'kneading', {
    title: 'Why is the orbit not round?', kind: 'conceptual', lab: 'icemoon',
    vars: { q: choice(['io', 'Tides should have made Io’s orbit round long ago, and then the heat would stop. Why is it still oval?'], ['round', 'Suppose Europa had an orbit that was a perfect circle, and it kept one face to Jupiter. Why would tides not heat it?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the reason', [
      ['beat', 'Europa goes round once for every two turns of Io, so it pulls Io at the same place each time', 'Small pulls in step add up, and they keep the orbit oval.'],
      ['still', 'The stretch would always be the same size and point the same way through the moon', 'A moon that is stretched and held does not rub. Heat needs bending back and forth.'],
      ['none', 'Jupiter would not pull on it', 'Jupiter pulls as hard as ever. What matters is that the stretch changes.'],
      ['young', 'Io is too young for its orbit to have become round', 'Io is about as old as Jupiter. Tides would need only a small part of that time.'],
    ], ($) => ($.q === 'io' ? 'beat' : 'still'))],
    hints: ['Think of bending a paper clip. What makes it warm?', 'What else is near that could pull in step?'],
    steps: ($) => [$.q === 'io' ? 'Io, Europa and Ganymede go round in 1.77, 3.55 and 7.15 days. Each takes twice as long as the one inside it.' : 'In the lab, set e to zero. The tidal heat goes to nothing, and the ice grows thick.'],
    cases: [kase('Wikipedia, Io', { q: 'io' }, { a: 'beat' })],
  }),
  base('4', '6.1', 'kneading', {
    title: 'Which change matters most?', kind: 'conceptual', level: 2,
    vars: { k: choice([2, 'double'], [3, 'three times']) },
    text: (T) => `Tidal heat goes as n⁵R⁵e²/G, and n goes as a^(−3/2). You can make one thing ${T.k} what it was: the size of the moon R, how oval its orbit is, e, or its distance a. Which raises the total heat most?`,
    parts: [pick('a', 'the most heat', [
      ['R', 'Make the moon larger', 'The heat goes as the fifth power of R.'],
      ['e', 'Make the orbit more oval', 'The heat goes as e squared. That is a smaller rise.'],
      ['d', 'Move the moon out', 'The heat falls as a to the power 7.5, so this cuts it.'],
    ], 'R')],
    hints: ['Compare the powers.', 'n⁵ goes as a^(−7.5).'],
    steps: ($) => [String.raw`Size: $${$.k}^5 = ${$.k ** 5}$ times. Oval: $${$.k}^2 = ${$.k ** 2}$ times.`, 'Distance is the strongest of all, but moving out makes the heat fall. Moving in would raise it most.'],
    cases: [kase('doubling', { k: 2 }, { a: 'R' })],
  }),
  base('5', '6.1', 'shell', {
    title: 'How far out can a sea last?', level: 3, lab: 'icemoon',
    vars: { e: range(0.004, 0.015, 0.001, '') },
    text: (T, $) => `Suppose Europa has 80 km of ice and water on top of its rock. Its rock gives off 0.006 W/m² by itself. At 671 thousand km from Jupiter, tides add F_t to that. F_t is 0.03785 W/m² for e = 0.0094, and it goes as e² and as a^(−7.5). Now let e be ${T.e}. The ice is 567 ln(270/100)/F metres thick. Find F_t at 671 thousand km. How far out could Europa be before the sea froze to the bottom?`,
    parts: [
      num('F', ($) => 0.03785 * ($.e / 0.0094) ** 2, 'W/m²', { label: 'F_t', traps: [[($) => (0.03785 * $.e) / 0.0094 * ($.e === 0.009 ? 2 : 1), 'The heat goes as e squared.']] }),
      num('a', ($) => 671 * ((0.03785 * ($.e / 0.0094) ** 2) / ((567 * log(2.7)) / 8e4 - 0.006)) ** (1 / 7.5), 'thousand km', { label: 'farthest place', tol: 0.015, traps: [[($) => 671 * ((0.03785 * ($.e / 0.0094) ** 2) / ((567 * log(2.7)) / 8e4 - 0.006)) ** (1 / 5), 'F goes as a to the power −7.5, so take the 7.5th root.']] }),
    ],
    hints: ['Find the heat flow that makes the ice 80,000 m thick. It is small, and the rock gives most of it.', 'Take away 0.006. Then a/671 is (F_t at 671 over what is left) to the power 1/7.5.'],
    steps: ($) => { const F = 0.03785 * ($.e / 0.0094) ** 2; const need = (567 * log(2.7)) / 8e4; return [String.raw`$F_t = 0.03785\times(${$.e}/0.0094)^2 = ${n3(F)}$ W/m²`, String.raw`Ice 80 km thick lets out $567\times0.9933/80000 = ${n3(need)}$ W/m². Of that tides must give ${n3(need - 0.006)}.`, `So a is 671 × (${n3(F)}/${n3(need - 0.006)}) to the power 1/7.5, which is ${n3(671 * (F / (need - 0.006)) ** (1 / 7.5))} thousand km.`, 'A tenfold change in the heat moves the limit by only a third. The high power makes the edge sharp.']; },
    second: ($) => { const k = (a) => kneaded({ M: 1.898e27, a, e: $.e, R: 1560.8, soft: 0.0025, own: 0.006 }); return { F: k(671).tidal, a: root((a) => 80 - k(a).ice, 300, 3000) }; },
    sim: { scenario: 'europa', setup(s, $) { s.e = $.e; s.deep = 80; s.logA = Math.log10(671 * ((0.03785 * ($.e / 0.0094) ** 2) / ((567 * log(2.7)) / 8e4 - 0.006)) ** (1 / 7.5)); }, read: (c, $) => ({ F: c.tidal * (c.a / 671) ** 7.5, a: c.a }) },
    cases: [kase('a little more oval', { e: 0.01 }, { F: 0.04284, a: 1102 })],
  }),
  base('6', '6.2', 'glow', {
    title: 'More out than in', level: 2,
    vars: { p: named(GIANT) },
    text: (T, $) => { const [n, d, A, t] = GIANT[$.p]; return `${n} is ${d} AU from the Sun and throws back ${Math.round(A * 100)}% of the light. Sunlight at 1 AU is 1361 W/m². Seen in infrared, ${n} shines like a body at ${t} K. σ is ${SIG}. How much does each square metre send out? How much sunlight does it take in, averaged over the globe? What is the ratio of out to in?`; },
    parts: [
      num('o', sent, 'W/m²', { label: 'sent out', traps: [[($) => sent($) / 4, 'Each square metre gives off σT⁴. Divide only the sunlight by 4.']] }),
      num('i', took, 'W/m²', { label: 'taken in', traps: [[($) => took($) * 4, 'Spread the light over the whole globe: divide by 4.'], [($) => took($) * GIANT[$.p][1], 'Light falls off as the distance squared.']] }),
      num('r', ($) => sent($) / took($), 'times', { label: 'out ÷ in', tol: 0.03, traps: [[($) => took($) / sent($), 'That is the other way up.']] }),
    ],
    hints: ['Out is σT⁴.', 'In is 1361(1 − A)/(4d²).'],
    steps: ($) => { const [, d, A, t] = GIANT[$.p]; return [String.raw`$5.67\times10^{-8}\times${t}^4 = ${n3(sent($))}$ W/m²`, String.raw`$\frac{1361\times${n3(1 - A)}}{4\times${d}^2} = ${n3(took($))}$ W/m²`, String.raw`$${n3(sent($))}/${n3(took($))} = ${n3(sent($) / took($))}$. The rest comes from inside.`]; },
    second: ($) => { const [, d, A, t] = GIANT[$.p]; const R = 1; const out = area((c) => 2 * PI * R * R * SIGMA * t ** 4, -1, 1, 10) / (4 * PI); const inn = area((c) => (2 * PI * c * SUNLIGHT * (1 - A)) / d ** 2, 0, 1, 2000) / (4 * PI); return { o: out, i: inn, r: out / inn }; },
    cases: [kase('Jupiter', { p: 'jupiter' }, { o: 13.58, i: 6.292, r: 2.158 })],
  }),
  base('7', '6.2', 'glow', {
    title: 'Jupiter is shrinking', level: 3,
    vars: { F: range(5, 8, 0.5, 'W'), then: choice([1, 'today’s Jupiter'], [1.5, 'a young Jupiter, 1.5 times as wide as now']) },
    text: (T) => `Consider ${T.then}. Suppose each square metre lets out ${T.F} W of its own heat. Jupiter’s radius today is 69,911 km and its mass is 1.898 × $10^{27}$ kg. G is 6.674 × $10^{-11}$ N·m²/kg². When a ball of gas shrinks it releases about GM²/R² joules for each metre, and about half of that leaves as heat. Find the power that comes out, in units of $10^{17}$ W. How many mm must it shrink each year? One year is 3.156 × $10^{7}$ s.`,
    parts: [
      num('L', ($) => ($.F * 4 * PI * ($.then * 6.9911e7) ** 2) / 1e17, '× 10¹⁷ W', { label: 'power', traps: [[($) => ($.F * PI * ($.then * 6.9911e7) ** 2) / 1e17, 'The whole surface is 4πR².']] }),
      num('x', ($) => { const R = $.then * 6.9911e7; return ((2 * $.F * 4 * PI * R ** 4) / (G * 1.898e27 ** 2)) * YEAR * 1000; }, 'mm', { label: 'each year', traps: [[($) => { const R = $.then * 6.9911e7; return (($.F * 4 * PI * R ** 4) / (G * 1.898e27 ** 2)) * YEAR * 1000; }, 'Half of the energy stays in and warms the gas. So it must shrink twice as much.']] }),
    ],
    hints: ['Power is the flow times 4πR².', 'Power = ½(GM²/R²) × (metres each second). Solve for the metres, then go to mm and years.'],
    steps: ($) => { const R = $.then * 6.9911e7; const L = $.F * 4 * PI * R * R; const g = (G * 1.898e27 ** 2) / R ** 2; return [String.raw`$${$.F}\times4\pi\times(${n3(R)})^2 = ${n3(L)}$ W`, String.raw`$GM^2/R^2 = ${n3(g)}$ J for each metre`, String.raw`$2\times${n3(L)}/${n3(g)} = ${n3((2 * L) / g)}$ m/s, or ${n3(((2 * L) / g) * YEAR * 1000)} mm a year.`, 'A few millimetres a year at most is enough to outshine the sunlight it takes in.']; },
    second: ($) => { const R = $.then * 6.9911e7; const L = area(() => 2 * PI * R * R * $.F, -1, 1, 4); const U = (r) => (-0.5 * G * 1.898e27 ** 2) / r; const d = 1000; return { L: L / 1e17, x: ((L * YEAR) / ((U(R) - U(R - d)) / d)) * 1000 }; },
    cases: [kase('about 1 mm a year: Wikipedia, Jupiter', { F: 7.5, then: 1 }, { L: 4.606, x: 0.5911 })],
  }),
  base('8', '6.2', 'glow', {
    title: 'Where a giant gets its heat', kind: 'conceptual',
    vars: { q: choice(['why', 'Jupiter sends out about twice the heat it takes in from the Sun. Where does the rest come from?'], ['size', 'Suppose a giant and a small planet are born equally hot, and both lose heat only through the surface. Why does the giant take longer to cool?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the answer', [
      ['fall', 'It is still settling inward, and falling gas warms up', 'Like a dropped stone, gas that moves inward gives up energy. Jupiter shrinks by about 1 mm a year.'],
      ['bulk', 'It holds far more heat behind each square metre of surface', 'A ball’s bulk grows as R³ and its surface as R². So large bodies cool slowly.'],
      ['fuse', 'It fuses hydrogen as the Sun does', 'Its middle is far too cool for that. It would need about 80 times the mass.'],
      ['moons', 'Its moons knead it', 'The moons are far too small to heat Jupiter much. Jupiter kneads them.'],
    ], ($) => ($.q === 'why' ? 'fall' : 'bulk'))],
    hints: ['What happens to a gas as gravity squeezes it?', 'Compare the bulk with the surface.'],
    steps: ($) => [$.q === 'why' ? 'Shrinking is called the Kelvin–Helmholtz process. It is also how a young star shines before fusion starts.' : 'Jupiter is 11 times as wide as Earth, so it has 11 times as much bulk behind each square metre.'],
    cases: [kase('Wikipedia, Kelvin–Helmholtz mechanism', { q: 'why' }, { a: 'fall' })],
  }),
  base('9', '6.3', 'sublime', {
    title: 'How much is lost each visit?', level: 2,
    vars: { Z: range(0.5, 2.5, 0.5, ''), d: range(60, 140, 20, 'days'), rho: choice([530, '530 kg/m³, like 67P'], [600, '600 kg/m³']) },
    text: (T) => `A comet spends ${T.d} days near the Sun. In that time each square metre of bare ice loses ${T.Z} × $10^{-4}$ kg each second. The comet has a density of ${T.rho}. How many kg does each square metre lose in one visit? How deep a layer is that?`,
    parts: [
      num('m', ($) => $.Z * 1e-4 * $.d * DAY, 'kg', { label: 'from each m²', traps: [[($) => $.Z * 1e-4 * $.d * 24, 'A day has 86,400 seconds.']] }),
      num('h', ($) => ($.Z * 1e-4 * $.d * DAY) / $.rho, 'm', { label: 'depth', traps: [[($) => ($.Z * 1e-4 * $.d * DAY) / 1000, 'Use the comet’s own density. It is fluffier than water.'], [($) => $.rho / ($.Z * 1e-4 * $.d * DAY), 'Divide the mass by the density.']] }),
    ],
    valid: ($) => $.Z * 1e-4 * $.d * DAY > 300,
    hints: ['Multiply by the seconds in that time.', 'A cubic metre holds the density in kg. So depth is mass over density.'],
    steps: ($) => { const m = $.Z * 1e-4 * $.d * DAY; return [String.raw`$${$.Z}\times10^{-4}\times${$.d}\times86400 = ${n3(m)}$ kg`, String.raw`$${n3(m)}/${$.rho} = ${n3(m / $.rho)}$ m`, 'A comet a few km across can take some thousands of visits like this, if it does not break up first.']; },
    second: ($) => { const h = area(() => ($.Z * 1e-4) / $.rho, 0, $.d * DAY, 10); return { m: h * $.rho, h }; },
    cases: [kase('a visit of 100 days', { Z: 1, d: 100, rho: 530 }, { m: 864, h: 1.63 })],
  }),
  base('10', '6.3', 'sublime', {
    title: 'How many visits are left?',
    vars: { loss: range(1, 4, 0.5, '') },
    text: (T) => `Halley’s Comet has a mass of about 2.2 × $10^{14}$ kg and comes back about every 75 years. Suppose it loses ${T.loss} × $10^{11}$ kg at each visit. How many more visits could it make at that rate? How many years is that, in thousands?`,
    parts: [
      num('n', ($) => 2200 / $.loss, 'visits', { label: 'visits', traps: [[($) => $.loss / 2200, 'Divide the whole by the loss.']] }),
      num('y', ($) => (2200 / $.loss) * 0.075, 'thousand years', { label: 'time', traps: [[($) => (2200 / $.loss) * 75, 'That is in years.']] }),
    ],
    hints: ['Divide the mass by the loss for one visit.', 'Then multiply by 75 years.'],
    steps: ($) => [String.raw`$2.2\times10^{14}/${n3($.loss * 1e11)} = ${n3(2200 / $.loss)}$`, String.raw`$${n3(2200 / $.loss)}\times75 = ${n3((2200 / $.loss) * 75)}$ years`, 'The Solar System is 4.6 billion years old. So Halley has not been on this orbit for long. New comets must come in from far out.'],
    second: ($) => { let m = 2200; let n = 0; const d = $.loss / 100; while (m > d / 2) { m -= d; n += 0.01; } return { n, y: n * 0.075 }; },
    cases: [kase('mass from Wikipedia, Halley’s Comet', { loss: 2 }, { n: 1100, y: 82.5 })],
  }),
  base('11', '6.3', 'sublime', {
    title: 'Which way does the tail point?', kind: 'conceptual', lab: 'comet',
    vars: { q: choice(['out', 'A comet has passed the Sun and is on its way out. Which way does its blue gas tail point?'], ['two', 'Many comets show two tails. Why does one curve?'], ['far', 'A comet spends most of its time beyond 5 AU. Why do we see no tail there?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the answer', [
      ['ahead', 'Away from the Sun, so the tail goes in front of the comet', 'The stream of gas from the Sun carries the tail outward. It does not trail behind like smoke.'],
      ['dust', 'It is dust, which is pushed gently and falls behind on slower orbits', 'Dust that is pushed out lags behind the comet, so its tail bends.'],
      ['cold', 'Its ice is too cold to turn to gas', 'Near 120 K next to nothing leaves the ice.'],
      ['behind', 'Back along the path it came by', 'There is no air in space to drag a tail behind.'],
    ], ($) => ({ out: 'ahead', two: 'dust', far: 'cold' })[$.q])],
    hints: ['What pushes the tail? It is not air.', 'Gas is light and is swept straight out. What of heavier grains?'],
    steps: () => ['In the lab, drag the comet past the Sun and watch the tails swing round.'],
    cases: [kase('Wikipedia, Halley’s Comet', { q: 'out' }, { a: 'ahead' })],
  }),
  base('12', '6.3', 'sublime', {
    title: 'Where does the sunlight go?', level: 3, lab: 'comet',
    vars: { r: range(0.7, 2.1, 0.2, 'AU'), R: range(2, 8, 2, 'km') },
    derive: ($) => ({ T: Number(warmIce($.r).T.toFixed(1)) }),
    text: (T, $) => `A dark comet throws back 4% of the sunlight. It is ${T.r} AU from the Sun, and its ice is at ${$.T} K. Sunlight at 1 AU is 1361 W/m², and σ is ${SIG}. It takes 2.84 × $10^{6}$ J to turn 1 kg of this ice to gas. Each square metre takes in S(1 − A)/4. Part goes out as σT⁴, and the rest makes gas. Find the share that makes gas, in percent. If the comet has a radius of ${T.R} km and a fifth of its ground is active, how much gas comes off each second?`,
    parts: [
      num('s', ($) => (100 * (warmIce($.r).inn - SIGMA * $.T ** 4)) / warmIce($.r).inn, '%', { label: 'share', tol: 0.03, traps: [[($) => (100 * SIGMA * $.T ** 4) / warmIce($.r).inn, 'That is the part that leaves as infrared.']] }),
      num('g', ($) => 4 * PI * ($.R * 1000) ** 2 * 0.2 * ((warmIce($.r).inn - SIGMA * $.T ** 4) / 2.84e6), 'kg/s', { label: 'gas', tol: 0.04, traps: [[($) => 4 * PI * ($.R * 1000) ** 2 * ((warmIce($.r).inn - SIGMA * $.T ** 4) / 2.84e6), 'Only a fifth of the ground is active.'], [($) => 4 * PI * ($.R * 1000) ** 2 * 0.2 * (warmIce($.r).inn / 2.84e6) * 1.3, 'Take off the infrared first.']] }),
    ],
    hints: ['Find what comes in: 1361 × 0.96/(4r²). Then find σT⁴.', 'Divide what is left by 2.84 × 10⁶ J/kg. That is the gas from each square metre.'],
    steps: ($) => { const i = warmIce($.r).inn; const o = SIGMA * $.T ** 4; return [String.raw`In: $1361\times0.96/(4\times${$.r}^2) = ${n3(i)}$ W/m²`, String.raw`Infrared: $5.67\times10^{-8}\times${$.T}^4 = ${n3(o)}$ W/m²`, String.raw`For gas: $${n3(i - o)}$ W/m², which is ${n3((100 * (i - o)) / i)}%.`, String.raw`$${n3((i - o) / 2.84e6)}\times0.2\times4\pi\times(${n3($.R * 1000)})^2 = ${n3(4 * PI * ($.R * 1000) ** 2 * 0.2 * ((i - o) / 2.84e6))}$ kg/s`]; },
    second: ($) => { const w = warmIce($.r); return { s: (100 * 2.84e6 * gasRate(w.T)) / w.inn, g: 4 * PI * ($.R * 1000) ** 2 * 0.2 * gasRate(w.T) }; },
    sim: { scenario: 'halley', setup(s, $) { s.R = $.R; s.f = 0.2; s.nu = (acos(((s.q * (1 + s.e)) / $.r - 1) / s.e) * 180) / PI; }, read: (c) => ({ s: 100 * c.share, g: c.gas }) },
    cases: [kase('1.1 AU', { r: 1.1, R: 4 }, { s: 71.1, g: 2718 })],
  }),
  base('13', '6.3', 'nudge', {
    title: 'A push from warmth', kind: 'conceptual', level: 2,
    vars: { q: choice(['with', 'A small asteroid turns the same way as it goes round the Sun. Its afternoon side is warmest. Which way does its orbit drift?'], ['small', 'Why does this push matter for a rock 1 km wide and not for a planet?']) },
    text: (T) => `A warm patch of ground gives off infrared, and that pushes back on the ground a little. This is the Yarkovsky effect. ${T.q}`,
    parts: [pick('a', 'the answer', [
      ['out', 'Outward, because the push is forward along its path', 'The afternoon side faces back along the path. Heat that leaves from there pushes the asteroid on, and its orbit grows.'],
      ['in', 'Inward, because the push is backward', 'That is for an asteroid that turns the other way.'],
      ['mass', 'The push goes as the surface, and the mass to be moved goes as the bulk', 'Small bodies have much surface for their mass.'],
      ['cold', 'Planets are too cold to give off infrared', 'Everything warmer than absolute zero gives it off.'],
    ], ($) => ($.q === 'with' ? 'out' : 'mass'))],
    hints: ['Draw the Sun, the orbit and the turn of the rock. Where is afternoon?', 'Compare R² with R³.'],
    steps: ($) => [$.q === 'with' ? 'Turn with the orbit: the orbit grows. Turn against it: the orbit shrinks.' : 'The asteroid Golevka is a few hundred metres across. Radar found it 15 km from where it should have been after twelve years.'],
    cases: [kase('Wikipedia, Yarkovsky effect', { q: 'with' }, { a: 'out' })],
  }),
  base('14', '6.4', 'strike', {
    title: 'The energy of a rock',
    vars: { k: named(ROCK), L: range(10, 90, 10, 'm'), v: range(12, 24, 2, 'km/s') },
    text: (T, $) => `A ball of ${ROCK[$.k][0]} is ${T.L} m across and has a density of ${ROCK[$.k][1]} kg/m³. It meets the Earth at ${T.v} km/s. What is its mass, in thousands of tonnes (millions of kg)? What is its energy, in megatons of TNT? One megaton is 4.184 × $10^{15}$ J.`,
    parts: [
      num('m', ($) => ball($) / 1e6, 'million kg', { label: 'mass', traps: [[($) => (ball($) * 8) / 1e6, 'You are given the width. The radius is half of it.']] }),
      num('E', ($) => (0.5 * ball($) * ($.v * 1000) ** 2) / 4.184e15, 'megatons', { label: 'energy', traps: [[($) => (ball($) * ($.v * 1000) ** 2) / 4.184e15, 'Energy of motion is half of mv².'], [($) => (4 * ball($) * ($.v * 1000) ** 2) / 4.184e15, 'You are given the width. The radius is half of it.']] }),
    ],
    hints: ['The bulk of a ball is πL³/6, with L the width.', 'Use m/s in ½mv².'],
    steps: ($) => { const m = ball($); const E = 0.5 * m * ($.v * 1000) ** 2; return [String.raw`$\frac{\pi}{6}\times${$.L}^3\times${ROCK[$.k][1]} = ${n3(m)}$ kg`, String.raw`$\tfrac12\times${n3(m)}\times(${n3($.v * 1000)})^2 = ${n3(E)}$ J`, `That is ${n3(E / 4.184e15)} megatons.`]; },
    second: ($) => { const c = fall({ L: $.L, v: $.v, angle: 90, rho: ROCK[$.k][1], strength: 1e6 }); const m = area((x) => PI * (($.L / 2) ** 2 - x * x) * ROCK[$.k][1], -$.L / 2, $.L / 2, 4000); return { m: m / 1e6, E: (c.mt * m) / c.kg }; },
    cases: [kase('about Chelyabinsk', { k: 'stone', L: 20, v: 18 }, { m: 13.82, E: 0.5352 })],
  }),
  base('15', '6.4', 'strike', {
    title: 'How much air is in the way?', level: 2,
    vars: { k: named(ROCK), b: choice([90, 'straight down'], [45, 'at 45° to the ground'], [20, 'at 20° to the ground']) },
    text: (T, $) => `Above each square metre of ground there are 10,300 kg of air. A ball of ${ROCK[$.k][0]}, with a density of ${ROCK[$.k][1]} kg/m³, comes in ${T.b}. How much air lies in its way, on each square metre of its path? How wide must the ball be to have that same mass behind each square metre of its front? A ball of width L has (2/3)ρL there.`,
    parts: [
      num('w', ($) => 10300 / Math.sin(($.b * PI) / 180), 'kg/m²', { label: 'air in the way', traps: [[($) => 10300 * Math.sin(($.b * PI) / 180) * ($.b === 90 ? 2 : 1), 'A slanting path is longer. Divide by the sine.']] }),
      num('L', ($) => (1.5 * 10300) / Math.sin(($.b * PI) / 180) / ROCK[$.k][1], 'm', { label: 'width', traps: [[($) => 10300 / Math.sin(($.b * PI) / 180) / ROCK[$.k][1], 'That is for a cube. A ball has two thirds as much behind its front.']] }),
    ],
    hints: ['A slope makes the path longer by 1/sin(angle).', 'Set (2/3)ρL equal to the air in the way.'],
    steps: ($) => { const w = 10300 / Math.sin(($.b * PI) / 180); return [String.raw`$10300/\sin${$.b}° = ${n3(w)}$ kg/m²`, String.raw`$L = \frac{3\times${n3(w)}}{2\times${ROCK[$.k][1]}} = ${n3((1.5 * w) / ROCK[$.k][1])}$ m`, 'A ball of this size loses about half its speed on the way, if it stays whole. Much smaller ones are stopped. Larger ones can be stopped too, because they break up and the pieces spread out.']; },
    second: ($) => { const s = Math.sin(($.b * PI) / 180); const w = area((z) => (10300 / 8000) * Math.exp(-z / 8000), 0, 320000, 20000) / s; return { w, L: root((L) => ((PI / 6) * ROCK[$.k][1] * L ** 3) / ((PI / 4) * L * L) - w, 0.01, 1000) }; },
    cases: [kase('stone at 45°', { k: 'stone', b: 45 }, { w: 14570, L: 6.621 })],
  }),
  base('16', '6.4', 'strike', {
    title: 'Burst or strike?', kind: 'conceptual', lab: 'impact',
    vars: { q: choice(['burst', 'The rock over Chelyabinsk was 20 m wide and weighed over ten thousand tonnes. Why did it burst 30 km up?'], ['big', 'Why does the air hardly slow a rock 10 km wide?'], ['scar', 'The Moon is covered with small craters. Why does Earth have so few?']) },
    text: (T) => T.q,
    parts: [pick('a', 'the reason', [
      ['spread', 'The air pressed on it until it broke, and the pieces spread out and met far more air', 'Once it spreads, drag grows fast. It loses its energy within a few km, and that is a blast.'],
      ['heavy', 'It outweighs the air in its way thousands of times', 'Mass behind the front goes as the size. The air in the way is the same for all.'],
      ['both', 'Air stops small rocks, and rain, plants and moving plates wipe out old scars', 'Both are at work. The Moon has no air to stop a rock and no rain to wipe a crater away.'],
      ['miss', 'Earth’s gravity turns them aside', 'Gravity pulls them in. It does not turn them away.'],
    ], ($) => ({ burst: 'spread', big: 'heavy', scar: 'both' })[$.q])],
    hints: ['Compare the rock’s mass with that of the air it must push aside.', 'What happens to drag if the front gets wider?'],
    steps: ($) => [{ burst: 'It gave off about 500 kilotons. Most of the harm came from broken window glass.', big: 'Such a rock crosses the lower air in less than a second.', scar: 'On Earth a new crater is worn down in some millions of years. On the Moon it can last for billions.' }[$.q]],
    cases: [kase('Wikipedia, Impact event', { q: 'burst' }, { a: 'spread' })],
  }),
  base('17', '6.4', 'nudge', {
    title: 'The craft that moved an asteroid', level: 3,
    vars: { beta: range(2, 4, 0.5, '') },
    text: (T) => `In 2022 the DART craft struck Dimorphos, a small moon of the asteroid Didymos. The craft had a mass of 580 kg and came in at 6.1 km/s. Dimorphos has a mass of 4.8 × $10^{9}$ kg. Rock thrown back from the hole added to the push, so the total push was ${T.beta} times what the craft alone brought. By how many mm/s did the speed of Dimorphos change? It goes round Didymos in 715 minutes at 0.174 m/s, and the period falls by a share 3Δv/v. By how many minutes did it fall?`,
    parts: [
      num('dv', ($) => ($.beta * 580 * 6100 * 1000) / 4.8e9, 'mm/s', { label: 'change of speed', traps: [[($) => (580 * 6100 * 1000) / 4.8e9, 'Put in the push from the rock thrown back.']] }),
      num('dP', ($) => (715 * 3 * (($.beta * 580 * 6100) / 4.8e9)) / 0.174, 'minutes', { label: 'period falls by', traps: [[($) => (715 * (($.beta * 580 * 6100) / 4.8e9)) / 0.174, 'The share is three times Δv/v.']] }),
    ],
    hints: ['Momentum: the push over the mass gives the change of speed.', 'Hit from the front, it drops to a smaller orbit, and a smaller orbit is quicker to go round.'],
    steps: ($) => { const d = ($.beta * 580 * 6100) / 4.8e9; return [String.raw`$\frac{${$.beta}\times580\times6100}{4.8\times10^9} = ${n3(d * 1000)}\times10^{-3}$ m/s`, String.raw`$3\times${n3(d)}/0.174 = ${n3((3 * d) / 0.174)}$`, String.raw`$${n3((3 * d) / 0.174)}\times715 = ${n3((2145 * d) / 0.174)}$ minutes`, 'It was measured at 33 minutes, which needs a factor near 3.6. Without the rock thrown back it would have been about 9.']; },
    second: ($) => { const dv = ($.beta * 580 * 6100) / 4.8e9; const v = 0.174; const mu = 1; const P = (u) => { const a = 1 / (2 - (u / v) ** 2); return 715 * a ** 1.5; }; const h = dv / 1000; return { dv: dv * 1000, dP: ((P(v) - P(v - h)) / h) * dv * mu }; },
    cases: [kase('β = 3.5', { beta: 3.5 }, { dv: 2.58, dP: 31.8 })],
  }),
  base('18', '6.4', 'nudge', {
    title: 'Early or hard?', level: 2,
    vars: { y: range(5, 20, 5, 'years') },
    text: (T) => `An asteroid is on course to hit the Earth in ${T.y} years. We must make it miss by one Earth radius, 6371 km. A push along its path makes it drift ahead by about 3Δv × t, because its orbit changes too. What change of speed does it need, in mm/s? One year is 3.156 × $10^{7}$ s. What would it need if we waited until one year was left?`,
    parts: [
      num('a', ($) => 6.371e9 / (3 * $.y * YEAR), 'mm/s', { label: 'now', traps: [[($) => 6.371e9 / ($.y * YEAR), 'Use the 3. The change of orbit adds up with each turn.']] }),
      num('b', () => 6.371e9 / (3 * YEAR), 'mm/s', { label: 'with one year left', traps: [[($) => 6.371e9 / (3 * $.y * YEAR) / $.y, 'Less time needs a harder push.']] }),
    ],
    hints: ['Put 6371 km in mm.', 'Δv = distance/(3t).'],
    steps: ($) => [String.raw`$\frac{6.371\times10^9}{3\times${$.y}\times3.156\times10^7} = ${n3(6.371e9 / (3 * $.y * YEAR))}$ mm/s`, String.raw`With one year left: $${n3(6.371e9 / (3 * YEAR))}$ mm/s`, 'So we need to find them early. A push of a few mm/s is what one small craft gave to a small moonlet.'],
    second: ($) => ({ a: root((x) => 3 * (x / 1000) * $.y * YEAR - 6.371e6, 0, 1e4), b: root((x) => 3 * (x / 1000) * YEAR - 6.371e6, 0, 1e4) }),
    cases: [kase('ten years', { y: 10 }, { a: 6.729, b: 67.29 })],
  }),
];
