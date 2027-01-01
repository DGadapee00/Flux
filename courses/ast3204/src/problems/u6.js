/** Bank for the inside of a star (Unit 5). `second` finds each number another way. */
import { lift, middle, mu, steepness, steepnessBySlab } from '@flux/subjects/physics/starcore.js';
import { ask, choice, inUnit, n3, pick, range, say } from './kit.js';

const base = inUnit('u6');
const { PI, sqrt, exp, log } = Math;
const G = 6.6743e-11;
const MSUN = 1.98841e30;
const RSUN = 6.957e8;
const LSUN = 3.828e26;
const KB = 1.380649e-23;
const MH = 1.6735575e-27;
const YEAR = 3.15576e7;
const A_RAD = 7.5657e-16;
/** Add up the weight of a ball of even density, from the top down. */
const pile = (M, R, n = 4000) => { const rho = M / ((4 / 3) * PI * R ** 3); let P = 0; for (let i = 0; i < n; i++) { const r = ((i + 0.5) / n) * R; P += (G * (4 / 3) * PI * rho * r) * rho * (R / n); } return P; };
const GAS = {
  sun: { name: 'the middle of the Sun', P: 2.3e16, rho: 1.5e5, X: 0.34, Y: 0.64 },
  half: { name: 'a layer halfway out in the Sun', P: 6.9e13, rho: 1300, X: 0.72, Y: 0.27 },
  heavy: { name: 'the middle of a young star of 10 Suns', P: 3.4e15, rho: 8000, X: 0.7, Y: 0.28 },
};
const heat = (g) => (mu(g.X, g.Y) * MH * g.P) / (g.rho * KB);
const count = (X, Y) => { const u = 1000; let parts = 0; let mass = 0; for (let i = 0; i < u; i++) { const x = (i + 0.5) / u; if (x < X) { parts += 2; mass += 1; } else if (x < X + Y) { parts += 3 / 4; mass += 1; } else { parts += 1 / 2; mass += 1; } } return mass / parts; };

export const U6 = [
  base('1', '5.1', 'weight', {
    title: 'The weight of one layer', level: 2,
    vars: { where: choice(['half', 'half'], ['outer', 'outer'], ['dwarf', 'dwarf']), h: choice([1, '1 km'], [10, '10 km'], [100, '100 km']) },
    derive: ($) => ({ half: { m: 0.94, r: 0.5, rho: 1300 }, outer: { m: 0.99, r: 0.8, rho: 35 }, dwarf: { m: 0.1, r: 0.12, rho: 55000 } })[$.where],
    text: (T, $) => `${{ half: 'Halfway out in the Sun', outer: 'Four fifths of the way out in the Sun', dwarf: 'Inside a red dwarf' }[$.where]}, ${$.r} Suns from the middle, the mass below is ${$.m} Suns and the density is ${say($.rho)} kg/m³. How strong is gravity there? How much does the pressure rise over ${T.h} of depth? Take G = 6.674 × $10^{-11}$ N·m²/kg², a Sun’s mass as 1.988 × $10^{30}$ kg and its radius as 6.957 × $10^{8}$ m.`,
    parts: [
      ask('g', 'gravity', 'm/s²', ($) => (G * $.m * MSUN) / ($.r * RSUN) ** 2, [[($) => (G * $.m * MSUN) / RSUN ** 2, 'That is at the surface. Use the distance of this layer.'], [($) => (G * $.m * MSUN) / ($.r * RSUN), 'The distance is squared.']]),
      ask('dP', 'rise in pressure', 'Pa', ($) => ((G * $.m * MSUN) / ($.r * RSUN) ** 2) * $.rho * $.h * 1000, [[($) => ((G * $.m * MSUN) / ($.r * RSUN) ** 2) * $.rho * $.h, 'Put the depth in metres.'], [($) => $.rho * $.h * 1000, 'That is the mass over one square metre. Multiply by gravity for its weight.']]),
    ],
    hints: ['g = Gm/r², with m the mass below you.', 'The rise in pressure is the weight of the layer over one square metre: ρgh.'],
    steps: ($) => { const g = (G * $.m * MSUN) / ($.r * RSUN) ** 2; return [String.raw`$g=\frac{Gm}{r^2}=${n3(g)}$ m/s²`, String.raw`$\rho gh=${$.rho}\times${n3(g)}\times${n3($.h * 1000)}=${n3(g * $.rho * $.h * 1000)}$ Pa. The air above you presses with about $10^5$ Pa.`]; },
    second: ($) => { let P = 0; const r0 = $.r * RSUN; const n = 50; for (let i = 0; i < n; i++) P += ($.rho * G * $.m * MSUN * (($.h * 1000) / n)) / r0 ** 2; return { dP: P, g: ((4 / 3) * PI * G * ($.m * MSUN)) / ((4 / 3) * PI * r0 * r0) }; },
  }),
  base('2', '5.1', 'weight', {
    title: 'A first guess at the middle', level: 2,
    vars: { what: choice(['sun', 'the Sun'], ['earth', 'Earth'], ['jupiter', 'Jupiter']) },
    derive: ($) => ({ sun: { M: 1.988e30, R: 6.957e8 }, earth: { M: 5.97e24, R: 6.371e6 }, jupiter: { M: 1.898e27, R: 6.99e7 } })[$.what],
    text: (T, $) => `Suppose ${T.what} had the same density all the way through. Then the pressure in the middle would be 3GM²/8πR⁴. Its mass is ${say($.M, 4)} kg and its radius is ${say($.R / 1000, 4)} km. Take G = 6.674 × $10^{-11}$ N·m²/kg². What is this pressure? How many times the pressure of our air is that, 1.01 × $10^{5}$ Pa?`,
    parts: [
      ask('P', 'pressure in the middle', 'Pa', ($) => (3 * G * $.M ** 2) / (8 * PI * $.R ** 4), [[($) => (3 * G * $.M ** 2) / (8 * PI * ($.R / 1000) ** 4), 'Put the radius in metres.'], [($) => (3 * G * $.M ** 2) / (8 * PI * $.R ** 2), 'The radius is to the fourth power.']]),
      ask('x', 'compared with air', 'times', ($) => (3 * G * $.M ** 2) / (8 * PI * $.R ** 4) / 1.01e5, [[($) => ((3 * G * $.M ** 2) / (8 * PI * $.R ** 4)) * 1.01e5, 'Divide by the pressure of air.']]),
    ],
    hints: ['Put the radius in metres. Then raise it to the fourth power.', 'Divide by 1.01 × 10⁵ Pa for the second part.'],
    steps: ($) => { const P = (3 * G * $.M ** 2) / (8 * PI * $.R ** 4); return [String.raw`$P=\frac{3GM^2}{8\pi R^4}=${n3(P)}$ Pa`, String.raw`$${n3(P)}/1.01\times10^5=${n3(P / 1.01e5)}$`, $.what === 'sun' ? 'The true value is about 170 times larger, because the Sun’s gas is packed toward the middle.' : $.what === 'earth' ? 'The true value is about twice this, because Earth’s iron sits in the middle.' : 'The true value is a few times this, because Jupiter’s gas is packed toward the middle.']; },
    second: ($) => { const P = pile($.M, $.R); return { P, x: P / 1.01e5 }; },
  }),
  base('3', '5.1', 'weight', {
    title: 'Above and below', kind: 'conceptual',
    vars: { star: choice(['steady', 'A star is steady. Look at one thin layer of it.'], ['fall', 'The gas in a layer of a star is falling inward, faster and faster.']) },
    text: (T) => `${T.star} How does the pressure just below the layer compare with the pressure just above it?`,
    parts: [pick('a', 'the pressure below', [
      ['equal', 'It is greater, by exactly the weight of the layer over each square metre', 'The push up minus the push down must carry the weight. If it does, the layer stays where it is.'],
      ['less', 'It is greater by less than the weight of the layer, or not greater at all', 'Something is left over to pull the layer down. That is why it speeds up.'],
      ['same', 'They are the same', 'Then nothing would carry the weight of the layer, and it would fall freely.'],
    ], ($) => ($.star === 'steady' ? 'equal' : 'less'))],
    hints: ['Three forces act on the layer: the push from below, the push from above and gravity.', 'Do they add to zero?'],
    steps: ($) => [$.star === 'steady' ? 'Nothing speeds up, so the forces add to zero. The difference in pressure carries the weight.' : 'The layer speeds up inward, so gravity is stronger than the difference in pressure.'],
  }),
  base('4', '5.1', 'weight', {
    title: 'Scale a star', lab: 'layers', level: 2,
    vars: { how: choice(['mass', 'mass'], ['size', 'size']), k: choice([2, 'twice'], [3, '3 times'], [4, '4 times']) },
    text: (T, $) => `Star B is packed in the same way as star A. ${$.how === 'mass' ? `It has ${T.k} the mass in the same radius` : `It has the same mass in ${T.k} the radius`}. What are its density and its pressure in the middle, as multiples of star A’s?`,
    parts: [
      ask('d', 'density', 'times', ($) => ($.how === 'mass' ? $.k : $.k ** -3), [[($) => ($.how === 'mass' ? $.k ** 2 : $.k ** -2), 'Density is mass over volume: M/R³.']]),
      ask('P', 'pressure', 'times', ($) => ($.how === 'mass' ? $.k ** 2 : $.k ** -4), [[($) => ($.how === 'mass' ? $.k : $.k ** -3), 'That is the density. Pressure also grows with the pull: it goes as M²/R⁴.'], [($) => ($.how === 'mass' ? $.k ** 4 : $.k ** -2), 'Pressure goes as M²/R⁴.']]),
    ],
    hints: ['Density goes as M/R³.', 'Pressure is density × gravity × depth: (M/R³)(M/R²)(R).'],
    steps: ($) => ($.how === 'mass' ? [String.raw`Density: $${$.k}$ times. Pressure: $${$.k}^2=${$.k ** 2}$ times.`] : [String.raw`Density: $1/${$.k}^3=${n3($.k ** -3)}$`, String.raw`Pressure: $1/${$.k}^4=${n3($.k ** -4)}$`]),
    sim: { scenario: 'sun', setup(s, $) { Object.assign(s, { x: 0, logM: $.how === 'mass' ? Math.log10($.k) : 0, logR: $.how === 'mass' ? 0 : Math.log10($.k) }); }, read: (c) => ({ d: c.rho / middle({ M: 1, R: 1, n: 3 }).rho, P: c.P / middle({ M: 1, R: 1, n: 3 }).P }) },
    second: ($) => { const [M, R] = $.how === 'mass' ? [$.k, 1] : [1, $.k]; return { d: (M * MSUN) / (R * RSUN) ** 3 / (MSUN / RSUN ** 3), P: pile(M * MSUN, R * RSUN) / pile(MSUN, RSUN) }; },
  }),
  base('5', '5.1', 'weight', {
    title: 'Gravity on the way down', level: 2,
    vars: { at: choice(['a', '0.5'], ['b', '0.3'], ['c', '0.2'], ['d', '0.1']) },
    derive: ($) => ({ a: { x: 0.5, m: 0.94 }, b: { x: 0.3, m: 0.61 }, c: { x: 0.2, m: 0.35 }, d: { x: 0.1, m: 0.08 } })[$.at],
    text: (T, $) => `At ${$.x} of the Sun’s radius, ${$.m} of its mass is below you. How strong is gravity there compared with the surface? What is the average density of the gas below you, compared with the whole Sun’s?`,
    parts: [
      ask('g', 'gravity', 'times', ($) => $.m / $.x ** 2, [[($) => 1 / $.x ** 2, 'The mass above you does not pull you in or out. Use the mass below.'], [($) => $.m / $.x, 'The distance is squared.']]),
      ask('d', 'average density below', 'times', ($) => $.m / $.x ** 3, [[($) => $.m / $.x ** 2, 'Volume goes as the radius cubed.']]),
    ],
    hints: ['Gravity goes as the mass below over the distance squared.', 'Density is mass over volume, and volume goes as x³.'],
    steps: ($) => [String.raw`$\frac{${$.m}}{${$.x}^2}=${n3($.m / $.x ** 2)}$`, String.raw`$\frac{${$.m}}{${$.x}^3}=${n3($.m / $.x ** 3)}$`, 'Going down, gravity first grows, because you come nearer to most of the mass. Deep in, it fades, and at the middle it is zero.'],
    second: ($) => { const g = (m, r) => (G * m * MSUN) / (r * RSUN) ** 2; return { g: g($.m, $.x) / g(1, 1), d: ($.m * MSUN) / ((4 / 3) * PI * ($.x * RSUN) ** 3) / (MSUN / ((4 / 3) * PI * RSUN ** 3)) }; },
  }),
  base('6', '5.2', 'mixture', {
    title: 'The weight of a crumb of gas', level: 2,
    vars: { mix: choice(['fresh', 'fresh gas, 70% hydrogen and 28% helium by mass'], ['core', 'the Sun’s core now, 34% hydrogen and 64% helium'], ['done', 'a core of helium, with 2% heavier atoms'], ['co', 'a core of carbon and oxygen']) },
    derive: ($) => ({ fresh: { X: 0.7, Y: 0.28 }, core: { X: 0.34, Y: 0.64 }, done: { X: 0, Y: 0.98 }, co: { X: 0, Y: 0 } })[$.mix],
    text: (T) => `The gas is ${T.mix}. All the electrons are loose. A hydrogen atom gives 2 particles for 1 mass unit. A helium atom gives 3 for 4, and a heavier atom gives about 1 for each 2. What is the average mass of a particle, in hydrogen masses? At the same pressure and density, how many times as hot must this gas be as loose hydrogen alone?`,
    parts: [
      ask('m', 'average mass', '', ($) => mu($.X, $.Y), [[($) => 1 / mu($.X, $.Y), 'That is the number of particles for each mass unit. Take one over it.']]),
      ask('t', 'temperature', 'times', ($) => 2 * mu($.X, $.Y), [[($) => 1 / (2 * mu($.X, $.Y)), 'Fewer, heavier particles must each carry more heat to push as hard.'], [($) => mu($.X, $.Y), 'Loose hydrogen has an average of ½, not 1.']]),
    ],
    hints: ['Count the particles for one mass unit of gas: 2X + ¾Y + ½Z.', 'Pressure is ρkT/μm. So T goes as μ.'],
    steps: ($) => [String.raw`Particles for each unit: $2\times${$.X}+\tfrac34\times${$.Y}+\tfrac12\times${n3(1 - $.X - $.Y)}=${n3(1 / mu($.X, $.Y))}$`, String.raw`$\mu=1/${n3(1 / mu($.X, $.Y))}=${n3(mu($.X, $.Y))}$`, String.raw`$${n3(mu($.X, $.Y))}/0.5=${n3(2 * mu($.X, $.Y))}$ times as hot`],
    second: ($) => { const m = count($.X, $.Y); return { m, t: m / count(1, 0) }; },
  }),
  base('7', '5.2', 'mixture', {
    title: 'Take a temperature you cannot measure', level: 2,
    vars: { where: choice(['sun', 'sun'], ['half', 'half'], ['heavy', 'heavy']) },
    text: (T, $) => { const g = GAS[$.where]; return `In ${g.name} the pressure is ${say(g.P)} Pa and the density is ${say(g.rho)} kg/m³. The gas is ${say(100 * g.X)}% hydrogen and ${say(100 * g.Y)}% helium by mass, all stripped. One mass unit of hydrogen gives 2 particles, of helium ¾, and of heavier atoms ½. Find the average mass of a particle in hydrogen masses. Then find the temperature, in millions of kelvins. A hydrogen atom has 1.674 × $10^{-27}$ kg and k = 1.381 × $10^{-23}$ J/K.`; },
    parts: [
      ask('m', 'average mass', '', ($) => mu(GAS[$.where].X, GAS[$.where].Y), [[($) => 1 / mu(GAS[$.where].X, GAS[$.where].Y), 'That is how many particles one unit gives. Take one over it.']]),
      ask('T', 'temperature', 'million K', ($) => heat(GAS[$.where]) / 1e6, [[($) => heat(GAS[$.where]) / mu(GAS[$.where].X, GAS[$.where].Y) / 1e6, 'That is for particles of one hydrogen mass. Multiply by the average mass.'], [($) => heat(GAS[$.where]), 'That is in kelvins.']]),
    ],
    hints: ['μ = 1/(2X + ¾Y + ½Z).', 'P = ρkT/μm_H. Solve for T.'],
    steps: ($) => { const g = GAS[$.where]; const m = mu(g.X, g.Y); return [String.raw`$\mu=\frac{1}{${n3(1 / m)}}=${n3(m)}$`, String.raw`$T=\frac{\mu m_HP}{\rho k}=\frac{${n3(m)}\times1.674\times10^{-27}\times${n3(g.P)}}{${n3(g.rho)}\times1.381\times10^{-23}}=${n3(heat(g))}$ K`, `That is ${say(heat(g) / 1e6)} million K.`]; },
    second: ($) => { const g = GAS[$.where]; const m = count(g.X, g.Y); let [lo, hi] = [1e5, 1e9]; for (let i = 0; i < 70; i++) { const t = sqrt(lo * hi); if ((g.rho / (m * MH)) * KB * t < g.P) lo = t; else hi = t; } return { m, T: lo / 1e6 }; },
  }),
  base('8', '5.2', 'mixture', {
    title: 'Why the Sun gets brighter', kind: 'conceptual', level: 2,
    vars: { ask: choice(['core', 'What happens to the core as hydrogen turns into helium?'], ['light', 'The Sun gives about 40% more light than when it formed. Why?']) },
    text: (T) => `Each fusion turns eight loose particles, four nuclei and four electrons, into three. ${T.ask}`,
    parts: [pick('a', 'the reason', [
      ['squeeze', 'It has fewer particles to push with, so it is squeezed tighter and gets hotter', 'Pressure counts particles. With fewer of them, each must carry more heat.'],
      ['faster', 'Its core has grown hotter and denser, so it fuses faster, even with less hydrogen', 'The extra heat does more than the missing hydrogen takes away. So a star on the main sequence slowly brightens.'],
      ['cool', 'It cools, because there is less fuel', 'Then the pressure would fall, and gravity would squeeze it until it was hotter again.'],
      ['new', 'Gas falls onto it from space and adds fuel', 'The Sun gains almost nothing. It loses a little mass all the time.'],
    ], ($) => ($.ask === 'core' ? 'squeeze' : 'faster'))],
    hints: ['Pressure depends on how many particles there are, not on how heavy they are.', 'How does fusion answer to heat?'],
    steps: ($) => [$.ask === 'core' ? 'Eight become three. The weight above has not changed. So the core shrinks until fewer, hotter particles can carry it.' : 'The core has shrunk and heated as it filled with helium. Fusion climbs so steeply with heat that the Sun brightens.'],
  }),
  base('9', '5.3', 'chains', {
    title: 'A little more heat', level: 2,
    vars: { way: choice(['pp', 'protons alone, where the power goes as T⁴'], ['cno', 'the carbon way, where the power goes as T¹⁷']), p: range(2, 10, 2) },
    derive: ($) => ({ n: $.way === 'pp' ? 4 : 17 }),
    text: (T) => `A star makes its energy with ${T.way}. Its core gets ${T.p}% hotter at the same density. By what factor does its power grow? How much cooler would the core have to be, in percent, for the power to fall to half?`,
    parts: [
      ask('f', 'power grows by a factor of', '', ($) => (1 + $.p / 100) ** $.n, [[($) => 1 + $.p / 100, 'That is the temperature. Raise it to the power.'], [($) => (1 + $.p / 100) ** ($.way === 'pp' ? 17 : 4), 'That is the other way of fusing.']], 0.02),
      ask('c', 'cooler by', '%', ($) => 100 * (1 - 0.5 ** (1 / $.n)), [[($) => 100 * 0.5 ** (1 / $.n), 'That is how hot it still is. The question asks by how much it cooled.'], [() => 50, 'Half the heat would cut the power far more than that.']], 0.03),
    ],
    hints: ['The ratio of temperatures is 1 + p/100. Raise it to the power.', 'For the second part take the root of ½, then take it away from 1.'],
    steps: ($) => [String.raw`$${n3(1 + $.p / 100)}^{${$.n}}=${n3((1 + $.p / 100) ** $.n)}$`, String.raw`$0.5^{1/${$.n}}=${n3(0.5 ** (1 / $.n))}$, so ${n3(100 * (1 - 0.5 ** (1 / $.n)))}% cooler. ${$.way === 'cno' ? 'A core like this can hardly change its heat at all.' : 'Even this gentle way holds a core steady to within a few percent.'}`],
    second: ($) => { let f = 1; for (let i = 0; i < $.n; i++) f *= 1 + $.p / 100; let [lo, hi] = [0, 1]; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (exp($.n * log(m)) < 0.5) lo = m; else hi = m; } return { f, c: 100 * (1 - lo) }; },
  }),
  base('10', '5.3', 'chains', {
    title: 'What carbon does', kind: 'conceptual',
    vars: { ask: choice(['used', 'What happens to the carbon?'], ['hot', 'Why does it need a hotter core than protons alone?']) },
    text: (T) => `In heavy stars, hydrogen turns into helium with the help of carbon. ${T.ask}`,
    parts: [pick('a', 'the answer', [
      ['back', 'It comes back. It takes in four protons, one by one, and gives off a helium nucleus at the end', 'So a little carbon can process a lot of hydrogen. Chemists would call it a catalyst.'],
      ['push', 'A carbon nucleus has six protons, so it pushes an arriving proton away much harder', 'The proton must come in faster. So the carbon way is slow in the Sun and fast in hotter stars.'],
      ['burn', 'It burns up, as coal does', 'Burning joins carbon to oxygen with its outer electrons. Here the electrons play no part.'],
      ['heavy', 'Carbon is heavy, so it sinks to where it is hottest', 'The carbon is mixed in with the rest. What matters is the charge of its nucleus.'],
    ], ($) => ($.ask === 'used' ? 'back' : 'push'))],
    hints: ['Follow the wheel in the lab all the way round.', 'Like charges push each other away. How much charge does each nucleus have?'],
    steps: ($) => [$.ask === 'used' ? 'After four protons the wheel is back at carbon, and a helium nucleus has split off. The carbon is ready to go again.' : 'The push grows with the charge. So the carbon way is much more sensitive to heat, and it takes over near 19 million K.'],
  }),
  base('11', '5.3', 'chains', {
    title: 'They should not be able to touch', level: 3,
    vars: { pair: choice(['pp', 'pp'], ['pn', 'pn'], ['hehe', 'hehe']) },
    derive: ($) => ({ pp: { z: 1, r: 1.7, T: 15 }, pn: { z: 7, r: 3.5, T: 25 }, hehe: { z: 4, r: 3.4, T: 150 } })[$.pair],
    text: (T, $) => `To fuse, ${{ pp: 'two protons', pn: 'a proton and a nitrogen nucleus, of charge 7,', hehe: 'two helium nuclei, of charge 2 each,' }[$.pair]} must come within ${$.r} × $10^{-15}$ m. The energy needed is 1.44 MeV × Z₁Z₂ ÷ r, with r in units of $10^{-15}$ m. How many MeV is that? At ${$.T} million K, a typical particle has kT of energy, with k = 8.617 × $10^{-5}$ eV/K. How many keV is that? How many times too little is it?`,
    parts: [
      ask('E', 'energy to touch', 'MeV', ($) => (1.44 * $.z) / $.r, [[($) => 1.44 / $.r * ($.z === 1 ? 2 : 1), 'Multiply by both charges.'], [($) => 1.44 * $.z * $.r, 'A shorter distance costs more. Divide by r.']]),
      ask('k', 'typical energy', 'keV', ($) => (8.617333e-5 * $.T * 1e6) / 1000, [[($) => 8.617333e-5 * $.T * 1e6, 'That is in eV.']]),
      ask('x', 'short by a factor of', '', ($) => ((1.44 * $.z) / $.r * 1e6) / (8.617333e-5 * $.T * 1e6), [[($) => ((1.44 * $.z) / $.r) / ((8.617333e-5 * $.T * 1e6) / 1000), 'One is in MeV and the other in keV.']], 0.04),
    ],
    hints: ['Put the charges and the distance into the formula.', 'kT in eV is 8.617 × 10⁻⁵ times the temperature.', 'Turn both energies into keV before you divide.'],
    steps: ($) => { const E = (1.44 * $.z) / $.r; const k = (8.617333e-5 * $.T * 1e6) / 1000; return [String.raw`$E=\frac{1.44\times${$.z}}{${$.r}}=${n3(E)}$ MeV`, String.raw`$kT=8.617\times10^{-5}\times${$.T}\times10^{6}=${n3(k * 1000)}$ eV, or ${n3(k)} keV`, String.raw`$\frac{${n3(E * 1000)}}{${n3(k)}}=${n3((E * 1000) / k)}$ times too little. Yet stars shine. The nuclei act as waves, and now and then one slips through the barrier. This is called tunnelling.`]; },
    second: ($) => { const J = (8.9875518e9 * $.z * 1.602176634e-19 ** 2) / ($.r * 1e-15); const k = 1.380649e-23 * $.T * 1e6; return { E: J / 1.602176634e-13, k: k / 1.602176634e-16, x: J / k }; },
  }),
  base('12', '5.3', 'chains', {
    title: 'A star is a weak heater', level: 2,
    vars: { who: choice(['sun', 'the Sun'], ['big', 'a star of 10 Suns'], ['dwarf', 'a red dwarf']) },
    derive: ($) => ({ sun: { M: 1, L: 1 }, big: { M: 10, L: 5700 }, dwarf: { M: 0.2, L: 0.0045 } })[$.who],
    text: (T, $) => `Take ${T.who}, with ${$.M === 1 ? '1 Sun' : `${$.M} Suns`} of mass and ${$.L === 1 ? '1 Sun' : `${$.L} Suns`} of light. The Sun has 1.988 × $10^{30}$ kg and gives 3.828 × $10^{26}$ W. How many watts does each kilogram of it give, on average? How many kilograms of it would you need to run a kettle of 1500 W?`,
    parts: [
      ask('w', 'power of a kilogram', 'W/kg', ($) => ($.L * LSUN) / ($.M * MSUN), [[($) => ($.M * MSUN) / ($.L * LSUN), 'That is kilograms for each watt. Turn it over.']]),
      ask('m', 'for the kettle', 'kg', ($) => (1500 * $.M * MSUN) / ($.L * LSUN), [[($) => (1500 * $.L * LSUN) / ($.M * MSUN), 'Divide the 1500 W by the power of one kilogram.']]),
    ],
    hints: ['Divide the light by the mass.', 'Then divide 1500 W by that.'],
    steps: ($) => { const w = ($.L * LSUN) / ($.M * MSUN); return [String.raw`$\frac{${n3($.L * LSUN)}}{${n3($.M * MSUN)}}=${n3(w)}$ W/kg`, String.raw`$1500/${n3(w)}=${n3(1500 / w)}$ kg`, 'Your body gives more than 1 W for each kilogram. A star is bright because it is huge, not because its gas is a fierce heater.']; },
    second: ($) => { const w = ($.L / $.M) * 1.92515e-4; return { w, m: 1500 / w }; },
  }),
  base('13', '5.4', 'boiling', {
    title: 'Does this layer boil?', level: 3,
    vars: { where: choice(['mid', 'mid'], ['outer', 'outer'], ['heavy', 'heavy']) },
    derive: ($) => ({ mid: { T: 3.9e6, P: 6.9e13, m: 0.94, L: 1, kappa: 0.8 }, outer: { T: 1.2e6, P: 1.3e12, m: 1, L: 1, kappa: 6 }, heavy: { T: 3.1e7, P: 3.6e15, m: 1, L: 5000, kappa: 0.035 } })[$.where],
    text: (T, $) => `${{ mid: 'Halfway out in the Sun', outer: 'In the outer part of the Sun', heavy: 'In the core of a star of 10 Suns' }[$.where]} the gas is at ${say($.T)} K and ${say($.P)} Pa. Its opacity is ${$.kappa} m²/kg. The mass below is ${$.m === 1 ? '1 Sun' : `${$.m} Suns`}, and ${$.L === 1 ? '1 Sun' : `${say($.L)} Suns`} of light must get through. Light alone needs a steepness of 3κLP/(64πσGmT⁴). Find it. Then say whether the layer boils. σ = 5.670 × $10^{-8}$ W/m²·K⁴, G = 6.674 × $10^{-11}$ N·m²/kg², and the Sun has 1.988 × $10^{30}$ kg and 3.828 × $10^{26}$ W.`,
    parts: [
      ask('s', 'steepness', '', ($) => steepness($), [[($) => 4 * steepness($), 'Check the number in front: 64π below the line.'], [($) => steepness($) / $.kappa, 'Put the opacity in too.']], 0.04),
      pick('a', 'the layer', [['boil', 'It boils', 'The steepness is above 0.4. A lifted blob stays warmer and lighter than its surroundings.'], ['calm', 'It stays calm, and light carries the energy', 'The steepness is below 0.4. A lifted blob comes out cooler and sinks back.']], ($) => (steepness($) > 0.4 ? 'boil' : 'calm')),
    ],
    hints: ['Put everything in SI units: kilograms, watts, pascals.', 'Compare the result with 0.4.'],
    steps: ($) => [String.raw`Above the line: $3\times${$.kappa}\times${n3($.L * LSUN)}\times${n3($.P)}=${n3(3 * $.kappa * $.L * LSUN * $.P)}$`, String.raw`Below: $64\pi\sigma GmT^4=${n3((3 * $.kappa * $.L * LSUN * $.P) / steepness($))}$`, String.raw`Steepness: $${n3(steepness($))}$, which is ${steepness($) > 0.4 ? 'above 0.4. It boils.' : 'below 0.4. It is calm.'}`],
    second: ($) => ({ s: steepnessBySlab($) }),
  }),
  base('14', '5.4', 'boiling', {
    title: 'Where is it stirred?', kind: 'conceptual', level: 2,
    vars: { who: choice(['sun', 'a star like the Sun'], ['heavy', 'a star of 10 Suns'], ['tiny', 'a red dwarf of 0.2 Suns']) },
    text: (T) => `In ${T.who}, which part turns over and over like boiling water?`,
    parts: [pick('a', 'the stirred part', [
      ['outside', 'The outer part, and not the core', 'The outer gas is cool enough for atoms to hold electrons, so it blocks light well. Light cannot get through without help.'],
      ['core', 'The core, and not the outer part', 'The carbon way makes nearly all its energy at the very middle. So much light in so small a space is more than light itself can carry.'],
      ['all', 'All of it', 'It is cool all through, so its gas blocks light well everywhere. The whole star is mixed.'],
      ['none', 'None of it', 'Every star on the main sequence is stirred somewhere.'],
    ], ($) => ({ sun: 'outside', heavy: 'core', tiny: 'all' })[$.who])],
    hints: ['Two things make a layer boil: thick gas, and too much light from too small a place.', 'Which of them does this star have, and where?'],
    steps: ($) => [{ sun: 'The Sun boils from 0.71 of its radius up to the surface. The bright patches you see on it are the tops of the rising gas.', heavy: 'The core is stirred, so fresh hydrogen keeps coming in. The outer part is hot and clear, and light gets through.', tiny: 'Below about 0.35 Suns a star is stirred from the middle to the top. It can use almost all of its hydrogen.' }[$.who]],
  }),
  base('15', '5.4', 'boiling', {
    title: 'Lift a blob by hand', level: 2,
    vars: { T: choice([2, '2'], [4, '4'], [10, '10']), f: choice([0.8, '80%'], [0.6, '60%'], [0.5, '50%']), near: choice(['steep', 'steep'], ['shallow', 'shallow']) },
    derive: ($) => ({ out: Number(($.T * $.f ** ($.near === 'steep' ? 0.55 : 0.25)).toPrecision(3)) }),
    text: (T, $) => `A blob of gas at ${T.T} million K rises to where the pressure is ${T.f} of what it was. It swaps no heat, so its temperature goes as the pressure to the power 0.4. The gas around it there is at ${$.out} million K. How hot is the blob, in millions of kelvins? Does it go on rising?`,
    parts: [
      ask('b', 'the blob', 'million K', ($) => $.T * $.f ** 0.4, [[($) => $.T * $.f, 'Raise the pressure ratio to the power 0.4.'], [($) => $.T, 'It swells, and swelling costs it heat.']], 0.015),
      pick('a', 'the blob', [['up', 'It goes on rising', 'It is hotter than the gas around it at the same pressure, so it is lighter.'], ['down', 'It sinks back', 'It is cooler than the gas around it at the same pressure, so it is heavier.']], ($) => ($.near === 'steep' ? 'up' : 'down')),
    ],
    hints: ['Multiply the temperature by the pressure ratio to the power 0.4.', 'At the same pressure, the hotter gas is the lighter one.'],
    steps: ($) => [String.raw`$${$.T}\times${$.f}^{0.4}=${n3($.T * $.f ** 0.4)}$ million K`, $.near === 'steep' ? `The gas around it is at ${$.out} million K. The blob is hotter and lighter, so it rises on. This layer boils.` : `The gas around it is at ${$.out} million K. The blob is cooler and heavier, so it sinks. This layer is calm.`],
    second: ($) => ({ b: lift({ T: $.T, grad: 0.2, h: -log($.f) }).blob }),
  }),
  base('16', '5.4', 'boiling', {
    title: 'The long life of a small star', level: 3,
    vars: { who: choice(['tiny', 'tiny'], ['small', 'small'], ['sun', 'sun']) },
    derive: ($) => ({ tiny: { M: 0.12, L: 0.0016, f: 0.9 }, small: { M: 0.25, L: 0.009, f: 0.9 }, sun: { M: 1, L: 1, f: 0.1 } })[$.who],
    text: (T, $) => `A star of ${$.M === 1 ? '1 Sun' : `${$.M} Suns`} gives ${$.L === 1 ? '1 Sun' : `${$.L} Suns`} of light. ${$.f > 0.5 ? 'It is stirred all through, so it can use 90% of its hydrogen.' : 'Its core is not stirred into the rest, so it can use about 10% of its hydrogen.'} Hydrogen is 70% of its mass, and a kilogram of hydrogen gives 6.4 × $10^{14}$ J. The Sun has 1.988 × $10^{30}$ kg and gives 3.828 × $10^{26}$ W. A year is 3.156 × $10^{7}$ s. How many kilograms of hydrogen can it use? How many billions of years does that last?`,
    parts: [
      ask('m', 'hydrogen it can use', 'kg', ($) => $.f * 0.7 * $.M * MSUN, [[($) => $.f * $.M * MSUN, 'Only 70% of the gas is hydrogen.'], [($) => 0.7 * $.M * MSUN, 'It cannot use all of it.']]),
      ask('t', 'lifetime', 'billion years', ($) => ($.f * 0.7 * $.M * MSUN * 6.4e14) / ($.L * LSUN) / YEAR / 1e9, [[($) => ($.f * 0.7 * $.M * MSUN * 6.4e14) / LSUN / YEAR / 1e9 * ($.L === 1 ? 0.5 : 1), 'Divide by this star’s own light.'], [($) => ($.f * 0.7 * $.M * MSUN * 6.4e14) / ($.L * LSUN) / YEAR, 'That is in years.']], 0.04),
    ],
    hints: ['Usable hydrogen is the share it can reach × 0.7 × the mass.', 'Energy over power is time.'],
    steps: ($) => { const m = $.f * 0.7 * $.M * MSUN; const t = (m * 6.4e14) / ($.L * LSUN) / YEAR / 1e9; return [String.raw`$${$.f}\times0.7\times${$.M}\times1.988\times10^{30}=${n3(m)}$ kg`, String.raw`$t=\frac{${n3(m)}\times6.4\times10^{14}}{${n3($.L * LSUN)}}=${n3(t * 1e9 * YEAR)}$ s, or ${say(t)} billion years`, $.f > 0.5 ? 'The universe is 13.8 billion years old. No star like this has ever run out.' : 'Fuller models let the core grow and give about 10 billion years.']; },
    second: ($) => { let left = 0.7 * $.M * MSUN; const stop = (1 - $.f) * left; const all = left; let t = 0; const n = 500; for (let i = 0; i < n; i++) { const step = (all - stop) / n; t += (step * 6.4e14) / ($.L * LSUN); left -= step; } return { m: all - left, t: t / YEAR / 1e9 }; },
  }),
  base('17', '5.1', 'weight', {
    title: 'Switch the pressure off', level: 3,
    vars: { who: choice(['sun', 'The Sun'], ['giant', 'A red giant'], ['wd', 'A white dwarf']) },
    derive: ($) => ({ sun: { M: 1, R: 696000 }, giant: { M: 1, R: 1.1e8 }, wd: { M: 1, R: 5700 } })[$.who],
    text: (T, $) => `${T.who} has a mass of 1 Sun and a radius of ${say($.R)} km. If its pressure vanished, all of it would fall to the middle in a time of (π/2)√(R³/2GM). How strong is gravity at its surface? How many seconds would the fall take? G = 6.674 × $10^{-11}$ N·m²/kg², and the Sun has 1.988 × $10^{30}$ kg.`,
    parts: [
      ask('g', 'gravity at the surface', 'm/s²', ($) => (G * MSUN) / ($.R * 1000) ** 2, [[($) => (G * MSUN) / $.R ** 2, 'Put the radius in metres.'], [($) => (G * MSUN) / ($.R * 1000), 'The radius is squared.']]),
      ask('t', 'time to fall in', 's', ($) => (PI / 2) * sqrt(($.R * 1000) ** 3 / (2 * G * MSUN)), [[($) => sqrt((2 * $.R * 1000) / ((G * MSUN) / ($.R * 1000) ** 2)), 'Gravity grows as the gas falls in, so it takes less time than that.'], [($) => (PI / 2) * sqrt($.R ** 3 / (2 * G * MSUN)), 'Put the radius in metres.']]),
    ],
    hints: ['g = GM/R², with R in metres.', 'Cube the radius in metres before you take the root.'],
    steps: ($) => { const t = (PI / 2) * sqrt(($.R * 1000) ** 3 / (2 * G * MSUN)); return [String.raw`$g=${n3((G * MSUN) / ($.R * 1000) ** 2)}$ m/s²`, String.raw`$t=\frac{\pi}{2}\sqrt{\frac{(${n3($.R * 1000)})^3}{2GM}}=${n3(t)}$ s${$.who === 'sun' ? ', or under half an hour' : $.who === 'giant' ? `, or about ${Math.round(t / 86400)} days` : ''}`, 'The star has not changed size in all the time people have watched it. So pressure and weight must match almost perfectly at every depth.']; },
    // Let a stone fall from the surface, with the mass always below it. Steps are even in the angle of the fall.
    second: ($) => { const R = $.R * 1000; const gm = G * MSUN; let t = 0; const n = 4000; for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * (PI / 2); const r = R * Math.cos(a) ** 2; const v = sqrt(2 * gm * (1 / r - 1 / R)); t += (2 * R * Math.cos(a) * Math.sin(a) * (PI / 2 / n)) / v; } const e = 1; return { t, g: (gm / R - gm / (R + e)) / e }; },
  }),
  base('18', '5.2', 'mixture', {
    title: 'When light holds up the star', level: 3,
    vars: { who: choice(['sun', 'the middle of the Sun'], ['ten', 'the middle of a star of 10 Suns'], ['sixty', 'the middle of a star of 60 Suns']) },
    derive: ($) => ({ sun: { T: 1.57e7, rho: 1.5e5, m: 0.85 }, ten: { T: 3.1e7, rho: 8000, m: 0.62 }, sixty: { T: 4e7, rho: 2000, m: 0.62 } })[$.who],
    text: (T, $) => `In ${T.who} the gas is at ${say($.T / 1e6)} million K, with a density of ${say($.rho)} kg/m³ and an average particle mass of ${$.m} hydrogen masses. Find the pressure of the gas, ρkT/μm_H. Find the pressure of the light, aT⁴/3. What percentage of the total is the light’s share? k = 1.381 × $10^{-23}$ J/K, m_H = 1.674 × $10^{-27}$ kg and a = 7.566 × $10^{-16}$ J/m³·K⁴.`,
    parts: [
      ask('g', 'gas', 'Pa', ($) => ($.rho * KB * $.T) / ($.m * MH), [[($) => ($.rho * KB * $.T) / MH, 'Divide by the average mass too.']]),
      ask('r', 'light', 'Pa', ($) => (A_RAD * $.T ** 4) / 3, [[($) => A_RAD * $.T ** 4, 'Light comes from all sides. Its pressure is a third of its energy in each cubic metre.']]),
      ask('p', 'the light’s share', '%', ($) => { const [g, r] = [($.rho * KB * $.T) / ($.m * MH), (A_RAD * $.T ** 4) / 3]; return (100 * r) / (g + r); }, [[($) => { const [g, r] = [($.rho * KB * $.T) / ($.m * MH), (A_RAD * $.T ** 4) / 3]; return (100 * g) / (g + r); }, 'That is the gas’s share.']], 0.04),
    ],
    hints: ['Work out the two pressures one at a time.', 'The fourth power of the temperature is the large number here.', 'The share is light over the sum.'],
    steps: ($) => { const [g, r] = [($.rho * KB * $.T) / ($.m * MH), (A_RAD * $.T ** 4) / 3]; return [String.raw`$\frac{\rho kT}{\mu m_H}=${n3(g)}$ Pa`, String.raw`$\frac{aT^4}{3}=${n3(r)}$ Pa`, String.raw`$\frac{${n3(r)}}{${n3(g + r)}}$ is ${say((100 * r) / (g + r))}%. The heavier the star, the more of it is held up by light. That makes the heaviest stars easy to blow apart.`]; },
    second: ($) => { const g = (8.314463 * 1000 * $.rho * $.T) / ($.m * 1.00784); const r = (4 * 5.670374e-8 * $.T ** 4) / (3 * 2.99792458e8); return { g, r, p: 100 / (1 + g / r) }; },
  }),
  base('19', '5.1', 'weight', {
    title: 'At the very middle', kind: 'conceptual', level: 2,
    vars: { what: choice(['g', 'the pull of gravity'], ['P', 'the pressure']) },
    text: (T) => `Imagine you are at the exact middle of a star. What is ${T.what} like there?`,
    parts: [pick('a', 'at the middle', [
      ['zero', 'Zero', 'The star pulls you equally from every side. The pulls cancel.'],
      ['max', 'The greatest in the star', 'Every layer above adds its weight, and there is nothing below to take away.'],
      ['surface', 'The same as at the surface', 'Gravity and pressure both change on the way down, in different ways.'],
    ], ($) => ($.what === 'g' ? 'zero' : 'max'))],
    hints: ['Which mass pulls you, and from which side?', 'Pressure carries the weight of all that lies above.'],
    steps: ($) => [$.what === 'g' ? 'Gravity at a depth comes from the mass below. At the middle there is none.' : 'Pressure adds up layer by layer on the way in. At the middle all the layers have been counted.'],
  }),
];
