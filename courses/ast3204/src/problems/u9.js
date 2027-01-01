/** Bank for giants, Cepheids and shells (Unit 7). `second` finds each number another way. */
import { bareByBalance, distance, distanceByLight, lightOf, orbitBySteps, pathBySteps, trueMagnitude } from '@flux/subjects/physics/giants.js';
import { radius, radiusBySearch } from '@flux/subjects/physics/starlight.js';
import { ask, choice, inUnit, n3, pick, say } from './kit.js';

const base = inUnit('u9');
const { PI, sqrt, log10 } = Math;
const G = 6.6743e-11;
const MSUN = 1.98841e30;
const RSUN = 6.957e8;
const LSUN = 3.828e26;
const YEAR = 3.15576e7;
const AU = 215.03;
const U_MEV = 931.494;
const one = (v, w = 'Suns') => (v === 1 ? '1 Sun' : `${v} ${w}`);
/** How long each stage of a star of 1 Sun lasts, in billions of years (OpenStax Astronomy 2e, Table 22.4). */
const STAGES = { giant: 1.3, helium: 0.1, last: 0.02 };
const WHOLE = 11 + 1.3 + 0.1 + 0.02;

export const U9 = [
  base('1', '7.1', 'swell', {
    title: 'How large is a giant?', lab: 'giant', level: 2,
    vars: { who: choice(['sun', 'The Sun as a giant'], ['clump', 'A giant that burns helium'], ['big', 'A giant at the end of its life']) },
    derive: ($) => ({ sun: { T: 3100, L: 2300 }, clump: { T: 4800, L: 50 }, big: { T: 3100, L: 5200 } })[$.who],
    text: (T, $) => `${T.who} gives ${say($.L)} Suns of light from a surface at ${say($.T)} K. The Sun’s surface is at 5,772 K. What is its radius, in Suns? What is that in astronomical units? One AU is 215 solar radii.`,
    parts: [
      ask('R', 'radius', 'Suns', ($) => radius($.T, $.L), [[($) => sqrt($.L) * (5772 / $.T), 'The temperature counts squared.'], [($) => $.L * (5772 / $.T) ** 4, 'That is the surface compared with the Sun’s. Take the root.'], [($) => sqrt($.L) * ($.T / 5772) ** 2, 'A cooler star must be larger. Turn the ratio over.']]),
      ask('a', 'radius', 'AU', ($) => radius($.T, $.L) / 215, [[($) => radius($.T, $.L) * 215, 'Divide by 215.']]),
    ],
    hints: ['L = R²(T/5772)⁴, in Suns. Solve for R.', 'Divide by 215 to get astronomical units.'],
    steps: ($) => [String.raw`$R=\sqrt{${$.L}}\left(\frac{5772}{${$.T}}\right)^2=${n3(radius($.T, $.L))}$ Suns`, String.raw`$${n3(radius($.T, $.L))}/215=${n3(radius($.T, $.L) / 215)}$ AU. Mercury is at 0.39 AU, Venus at 0.72 and Earth at 1.`],
    sim: { scenario: 'tip', setup(s, $) { s.at = { sun: 2, clump: 3, big: 4 }[$.who]; }, read: (c) => ({ R: c.R, a: c.R / 215 }) },
    second: ($) => { const R = radiusBySearch($.T, $.L); return { R, a: R / 215 }; },
  }),
  base('2', '7.1', 'swell', {
    title: 'Why does it swell?', kind: 'conceptual',
    vars: { ask: choice(['core', 'What does the core do?'], ['out', 'What does the outer part do?']) },
    text: (T) => `A star like the Sun has turned all the hydrogen in its core into helium. ${T.ask}`,
    parts: [pick('a', 'the answer', [
      ['shrink', 'It shrinks and heats up', 'Nothing in it makes energy now. It loses heat, so gravity squeezes it, and squeezing heats it more.'],
      ['swell', 'It swells and cools', 'Hydrogen now fuses in a hot shell around the core, far faster than before. The extra light pushes the outer gas outward.'],
      ['stop', 'It stops shining', 'The core is still hotter than ever, and a shell around it is still fusing.'],
      ['same', 'Nothing. Fusion goes on as before', 'Fusion needs hydrogen, and here there is none left.'],
    ], ($) => ($.ask === 'core' ? 'shrink' : 'swell'))],
    hints: ['What happens to a ball of gas that loses heat and makes none?', 'The gas just outside the core still has hydrogen, and it is getting hotter.'],
    steps: ($) => [$.ask === 'core' ? 'The core has no fuel it can use. It contracts, and its heat comes from that fall.' : 'The shell around the core fuses fast. The star gives hundreds of times more light, and its outer part swells until it can let that light go.'],
  }),
  base('3', '7.1', 'swell', {
    title: 'The planets move out', level: 3,
    vars: { p: choice(['earth', 'Earth'], ['venus', 'Venus'], ['mars', 'Mars']), lost: choice([0.2, '20%'], [0.3, '30%'], [0.4, '40%']) },
    derive: ($) => ({ a: { earth: 1, venus: 0.723, mars: 1.524 }[$.p] }),
    text: (T, $) => `The Sun slowly loses ${T.lost} of its mass as a giant. An orbit then grows in step with one over the mass. ${T.p} is at ${one($.a, 'AU').replace('1 Sun', '1 AU')} now. What is its distance after that, in AU? How long is its year then, in today’s years?`,
    parts: [
      ask('a', 'distance', 'AU', ($) => $.a / (1 - $.lost), [[($) => $.a * (1 + $.lost), 'Divide by the share of mass that is left.'], [($) => $.a * (1 - $.lost), 'A lighter Sun holds the planet less tightly. The orbit grows.']], 0.015),
      ask('P', 'year', 'years', ($) => sqrt(($.a / (1 - $.lost)) ** 3 / (1 - $.lost)), [[($) => sqrt(($.a / (1 - $.lost)) ** 3), 'The Sun is lighter too. Put its new mass into P² = a³/M.'], [($) => sqrt($.a ** 3 / (1 - $.lost)), 'Use the new distance.']], 0.02),
    ],
    hints: ['If 30% is lost, 70% is left. Divide the distance by 0.7.', 'P² = a³/M, with M in Suns.'],
    steps: ($) => { const a = $.a / (1 - $.lost); return [String.raw`$a=\frac{${$.a}}{${n3(1 - $.lost)}}=${n3(a)}$ AU, or ${say(a * 215)} solar radii`, String.raw`$P=\sqrt{\frac{${n3(a)}^3}{${n3(1 - $.lost)}}}=${n3(sqrt(a ** 3 / (1 - $.lost)))}$ years`, 'The year goes as one over the mass squared.']; },
    second: ($) => ({ a: orbitBySteps($.a, $.lost), P: $.a ** 1.5 / (1 - $.lost) ** 2 }),
  }),
  base('4', '7.1', 'swell', {
    title: 'A loose grip', level: 3,
    vars: { who: choice(['sun', 'the Sun as a giant'], ['mira', 'the star Mira'], ['now', 'the Sun today']) },
    derive: ($) => ({ sun: { M: 1, R: 166 }, mira: { M: 1.2, R: 360 }, now: { M: 1, R: 1 } })[$.who],
    text: (T, $) => `Take ${T.who}, with a mass of ${one($.M)} and a radius of ${one($.R)}. How strong is gravity at its surface? How fast must gas go to escape? G = 6.674 × $10^{-11}$ N·m²/kg², a Sun’s mass is 1.988 × $10^{30}$ kg and its radius is 6.957 × $10^{8}$ m.`,
    parts: [
      ask('g', 'gravity', 'm/s²', ($) => (G * $.M * MSUN) / ($.R * RSUN) ** 2, [[($) => (G * $.M * MSUN) / ($.R * RSUN), 'The radius is squared.']]),
      ask('v', 'escape speed', 'km/s', ($) => sqrt((2 * G * $.M * MSUN) / ($.R * RSUN)) / 1000, [[($) => sqrt((G * $.M * MSUN) / ($.R * RSUN)) / 1000, 'That is the speed of a close orbit. Escape needs √2 times more.'], [($) => sqrt((2 * G * $.M * MSUN) / ($.R * RSUN)), 'That is in m/s.']]),
    ],
    hints: ['g = GM/R², with R in metres.', 'The escape speed is √(2GM/R).'],
    steps: ($) => [String.raw`$g=\frac{GM}{R^2}=${n3((G * $.M * MSUN) / ($.R * RSUN) ** 2)}$ m/s²`, String.raw`$v=\sqrt{2GM/R}=${n3(sqrt((2 * G * $.M * MSUN) / ($.R * RSUN)) / 1000)}$ km/s`, $.who === 'now' ? 'The Sun holds its gas well. It loses almost nothing.' : 'The pull at the surface is thousands of times weaker than at the Sun’s. Gas drifts away in a steady wind.'],
    second: ($) => { const R = $.R * RSUN; const gm = G * $.M * MSUN; const n = 4000; let E = 0; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; E += gm / (R / u) ** 2 * (R / (u * u)) / n; } return { g: (274.2 * $.M) / $.R ** 2, v: sqrt(2 * E) / 1000 }; },
  }),
  base('5', '7.1', 'swell', {
    title: 'Thinner than air', level: 2,
    vars: { R: choice([10, '10'], [100, '100'], [166, '166'], [250, '250']) },
    text: (T) => `The Sun’s average density is 1408 kg/m³. It swells to ${T.R} times its radius and keeps its mass. What is its average density then? How many times denser is the air around you, at 1.2 kg/m³?`,
    parts: [
      ask('d', 'average density', 'kg/m³', ($) => 1408 / $.R ** 3, [[($) => 1408 / $.R ** 2, 'Volume grows as the radius cubed.'], [($) => 1408 / $.R, 'Volume grows as the radius cubed.']], 0.03),
      ask('x', 'air is denser by a factor of', '', ($) => (1.2 * $.R ** 3) / 1408, [[($) => 1408 / $.R ** 3 / 1.2, 'That is the star over the air. Turn it over.']], 0.03),
    ],
    hints: ['The same mass fills R³ times the volume.', 'Divide the density of air by the density of the star.'],
    steps: ($) => [String.raw`$1408/${$.R}^3=${n3(1408 / $.R ** 3)}$ kg/m³`, String.raw`$1.2/${n3(1408 / $.R ** 3)}=${n3((1.2 * $.R ** 3) / 1408)}$${$.R === 10 ? '. At this size the star is still a little denser than air.' : ''}`, 'Much of the mass sits in a tiny core. The rest is thinner still than this average.'],
    second: ($) => { const d = MSUN / ((4 / 3) * PI * ($.R * RSUN) ** 3); return { d, x: 1.2 / d }; },
    slack: 0.01,
  }),
  base('6', '7.1', 'swell', {
    title: 'Earth in a giant’s light', level: 2,
    vars: { at: choice(['late', 'late'], ['tenth', 'tenth'], ['tip', 'tip']) },
    derive: ($) => ({ late: { L: 600, a: 1.1 }, tenth: { L: 100, a: 1.02 }, tip: { L: 2300, a: 1.2 } })[$.at],
    text: (T, $) => `When the Sun gives ${say($.L)} times today’s light, Earth is at ${$.a} AU. How many times today’s sunlight falls on each square metre? With no air, Earth would be at 255 K today, and its temperature goes as the fourth root of the sunlight. What would it be then?`,
    parts: [
      ask('s', 'sunlight', 'times', ($) => $.L / $.a ** 2, [[($) => $.L * $.a ** 2, 'Farther away means less light on each square metre.'], [($) => sqrt($.L), 'Sunlight grows in step with L.']]),
      ask('T', 'temperature', 'K', ($) => 255 * ($.L / $.a ** 2) ** 0.25, [[($) => 255 * sqrt($.L / $.a ** 2), 'Take the fourth root, which is the root of the root.']]),
    ],
    hints: ['Light spreads out as the distance squared.', 'Take the fourth root of the sunlight and multiply by 255 K.'],
    steps: ($) => { const s = $.L / $.a ** 2; return [String.raw`$${$.L}/${$.a}^2=${n3(s)}$ times`, String.raw`$255\times${n3(s)}^{1/4}=${n3(255 * s ** 0.25)}$ K`, 255 * s ** 0.25 > 1300 ? 'Many rocks melt near 1300 K.' : 'Water boils at 373 K.']; },
    second: ($) => ({ s: 1361 * $.L / $.a ** 2 / 1361, T: bareByBalance($.L, $.a) }),
    slack: 0.01,
  }),
  base('7', '7.2', 'helium', {
    title: 'What helium is worth', level: 2,
    vars: { kg: choice([1, '1 kg'], [2, '2 kg'], [0.5, '0.5 kg']) },
    text: (T) => `Three helium nuclei, each of 4.002602 mass units, become one carbon of exactly 12. How much energy comes out, in MeV? One mass unit is worth 931.5 MeV. How many joules does ${T.kg} of helium give? One mass unit is 1.6605 × $10^{-27}$ kg, and 1 MeV is 1.602 × $10^{-13}$ J.`,
    parts: [
      ask('E', 'energy', 'MeV', () => (3 * 4.002602 - 12) * U_MEV, [[() => 4.002602 * U_MEV, 'Only the missing mass turns into energy.'], [() => ((3 * 4.002602 - 12) * U_MEV) / 3, 'That is for each helium nucleus.']]),
      ask('J', 'energy from this helium', 'J', ($) => ($.kg * (1 - 12 / (3 * 4.002602))) * 299792458 ** 2, [[($) => ($.kg * (3 - 12 / 4.002602)) * 299792458 ** 2, 'One carbon uses up three heliums, so 12 mass units.']]),
    ],
    hints: ['Find the missing mass first: 3 × 4.002602 − 12.', 'Count how many carbons the helium makes. Each uses 12.0078 mass units.'],
    steps: ($) => [String.raw`Missing mass: $12.007806-12=0.007806$ units`, String.raw`$0.007806\times931.5=7.27$ MeV`, String.raw`One carbon uses $12.0078\times1.6605\times10^{-27}=1.994\times10^{-26}$ kg. So this helium makes $${n3($.kg / 1.9939e-26)}$ of them.`, String.raw`Energy: $${n3($.kg * (1 - 12 / 12.007806) * 299792458 ** 2)}$ J. Hydrogen gives 11 times as much from each kilogram.`],
    second: ($) => ({ E: ((3 * 4.002602 - 12) * 1.66053907e-27 * 299792458 ** 2) / 1.602176634e-13, J: ($.kg / (3 * 4.002602 * 1.66053907e-27)) * 7.2712 * 1.602176634e-13 }),
  }),
  base('8', '7.2', 'helium', {
    title: 'How long does helium last?', level: 3,
    vars: { m: choice([0.35, '0.35 Suns'], [0.45, '0.45 Suns']), L: choice([40, '40'], [50, '50'], [70, '70']) },
    text: (T) => `A star burns ${T.m} of helium in its core. Each kilogram gives 5.8 × $10^{13}$ J. The star gives ${T.L} Suns of light, and take helium as the source of all of it. The Sun has 1.988 × $10^{30}$ kg and gives 3.828 × $10^{26}$ W. A year is 3.156 × $10^{7}$ s. How many joules is the helium worth? How many millions of years does it last?`,
    parts: [
      ask('E', 'energy', 'J', ($) => $.m * MSUN * 5.8e13, [[($) => $.m * MSUN * 6.4e14, 'That is hydrogen’s yield. Helium gives about a tenth of it.']]),
      ask('t', 'time', 'million years', ($) => ($.m * MSUN * 5.8e13) / ($.L * LSUN) / YEAR / 1e6, [[($) => ($.m * MSUN * 5.8e13) / LSUN / YEAR / 1e6, 'Divide by this star’s own light.'], [($) => ($.m * MSUN * 6.4e14) / ($.L * LSUN) / YEAR / 1e6, 'Helium gives about a tenth of what hydrogen does.']]),
    ],
    hints: ['Energy is the mass in kilograms times the yield.', 'Energy over power is time in seconds.'],
    steps: ($) => { const E = $.m * MSUN * 5.8e13; return [String.raw`$E=${$.m}\times1.988\times10^{30}\times5.8\times10^{13}=${n3(E)}$ J`, String.raw`$t=\frac{${n3(E)}}{${$.L}\times3.828\times10^{26}}=${n3(E / ($.L * LSUN))}$ s, or ${say(E / ($.L * LSUN) / YEAR / 1e6)} million years`, 'The main sequence lasted about a hundred times longer. Helium is a poor fuel, and the star now spends faster.']; },
    second: ($) => { let t = 0; let left = $.m * MSUN; const n = 400; const dm = left / n; while (left > dm / 2) { t += (dm * 5.8e13) / ($.L * LSUN); left -= dm; } return { E: t * $.L * LSUN, t: t / (1e6 * YEAR) }; },
  }),
  base('9', '7.2', 'helium', {
    title: 'The flash', kind: 'conceptual', level: 2,
    vars: { ask: choice(['why', 'Why does the fusion run away?'], ['see', 'For a few minutes it makes energy like a whole galaxy. What do we see from outside?']) },
    text: (T) => `In a star like the Sun, the helium core is packed so tightly that its pressure hardly depends on its heat. Then helium lights. ${T.ask}`,
    parts: [pick('a', 'the answer', [
      ['stuck', 'The core gets hotter and does not swell, so nothing slows the fusion down', 'In the Sun’s core, extra heat makes the gas swell and cool. Here that safety valve is shut until the core is hot enough to open it.'],
      ['hidden', 'Almost nothing. The energy goes into lifting and swelling the core', 'The core opens up, and the outer layers soak up the rest. We know of it from models.'],
      ['blast', 'The star blows apart', 'The energy is large, but it is spent on loosening the core.'],
      ['more', 'New helium falls in and feeds it', 'The helium was there all along. What changed is the heat.'],
    ], ($) => ($.ask === 'why' ? 'stuck' : 'hidden'))],
    hints: ['How does the Sun’s core answer when its fusion speeds up a little?', 'The energy must go somewhere. What is holding the core so small?'],
    steps: ($) => [$.ask === 'why' ? 'Pressure does not answer to heat, so the core cannot swell and cool. The heat speeds up the fusion, and the fusion adds heat.' : 'The energy lifts the core out of its tight packing. Hardly any of it reaches the surface.'],
  }),
  base('10', '7.2', 'helium', {
    title: 'Which fire burns where?', kind: 'conceptual', level: 2,
    vars: { stage: choice(['ms', 'on the main sequence'], ['rg', 'swelling into a giant for the first time'], ['he', 'burning helium, smaller and hotter again'], ['agb', 'a giant for the second time']) },
    text: (T) => `A star of 1 Sun is ${T.stage}. What makes its energy?`,
    parts: [pick('a', 'the source', [
      ['ms', 'Hydrogen in the core', 'This is the longest stage by far.'],
      ['rg', 'Hydrogen in a shell around a core of helium', 'The core is not hot enough for helium yet, and it has no hydrogen.'],
      ['he', 'Helium in the core, and hydrogen in a shell around it', 'The core has reached 100 million K.'],
      ['agb', 'Helium in a shell around a core of carbon and oxygen, and hydrogen in a shell outside that', 'The helium in the core is gone now as well. The same thing has happened one layer further on.'],
    ], ($) => $.stage)],
    hints: ['Each time a fuel runs out in the core, it goes on burning in a shell around it.', 'What is the core made of at this stage?'],
    steps: ($) => [{ ms: 'The core still has hydrogen and is hot enough to use it.', rg: 'The core is helium, and too cool to use it. The layer around it has hydrogen and is hot enough.', he: 'Helium fuses in the core. The shell around it goes on fusing hydrogen.', agb: 'The core is carbon and oxygen. Two shells burn around it, one inside the other.' }[$.stage]],
  }),
  base('11', '7.2', 'helium', {
    title: 'Count the giants', level: 2,
    vars: { stage: choice(['giant', 'giants for the first time, a stage of 1.3 billion years'], ['helium', 'burning helium, a stage of 100 million years'], ['last', 'giants for the second time, a stage of 20 million years']), N: choice([1000, '1,000'], [5000, '5,000'], [20000, '20,000']) },
    derive: ($) => ({ t: STAGES[$.stage] }),
    text: (T) => `Stars of 1 Sun have formed at a steady rate for longer than they live. They shine for 12.42 billion years in all. What percentage of them are now ${T.stage}? How many is that in a sample of ${T.N} such stars?`,
    parts: [
      ask('p', 'share', '%', ($) => (100 * $.t) / WHOLE, [[($) => (100 * $.t) / 11, 'Divide by the whole shining life, not by the main sequence.'], [($) => $.t / WHOLE, 'That is the share as a fraction. Multiply by 100.']]),
      ask('n', 'in the sample', 'stars', ($) => ($.N * $.t) / WHOLE, [[($) => ($.N * $.t * 100) / WHOLE, 'The share is a percentage. Divide by 100.']]),
    ],
    hints: ['A snapshot catches each stage as often as it is long.', 'Divide the length of the stage by 12.42 billion years.'],
    steps: ($) => [String.raw`$${$.t}/12.42=${n3($.t / WHOLE)}$, or ${say((100 * $.t) / WHOLE)}%`, String.raw`$${$.N}\times${n3($.t / WHOLE)}=${n3(($.N * $.t) / WHOLE)}$ stars`, 'This is how we check the lifetimes: count the stars in each stage.'],
    second: ($) => { let n = 0; const all = 200000; for (let i = 0; i < all; i++) { const age = ((i + 0.5) / all) * WHOLE; const start = { giant: 11, helium: 12.3, last: 12.4 }[$.stage]; if (age >= start && age < start + $.t) n += 1; } return { p: (100 * n) / all, n: ($.N * n) / all }; },
    slack: 0.01,
  }),
  base('12', '7.3', 'beats', {
    title: 'How far is this Cepheid?', lab: 'cepheid', level: 3,
    vars: { P: choice([5, '5'], [10, '10'], [30, '30'], [50, '50']), m: choice([8, '8.0'], [14, '14.0'], [19, '19.0'], [25, '25.0']), A: choice([0.5, '0.5'], [1, '1.0']) },
    text: (T) => `A Cepheid takes ${T.P} days for one beat. Its true magnitude is M = −2.43(log₁₀P − 1) − 4.05. What is M? On average it looks ${T.m} magnitudes bright, and dust has dimmed it by ${T.A} magnitudes. How far away is it, in parsecs? Use d = $10^{(m-A-M)/5+1}$.`,
    parts: [
      ask('M', 'true magnitude', '', ($) => trueMagnitude($.P), [[($) => -2.43 * log10($.P) - 4.05, 'Take 1 from the logarithm first.'], [($) => -2.43 * (Math.log($.P) - 1) - 4.05, 'Use the logarithm to base 10.']], 0.015),
      ask('d', 'distance', 'parsecs', ($) => distance($.m, trueMagnitude($.P), $.A), [[($) => distance($.m, trueMagnitude($.P)), 'Take the dust away from m first. Without dust the star would look brighter.'], [($) => distance($.m, trueMagnitude($.P), -$.A), 'Dust makes a star fainter. Take A away from m to undo it.']], 0.05),
    ],
    hints: ['Find log₁₀P, take 1 away, then multiply.', 'M is negative, so taking it away adds.', 'Work out the power of ten last.'],
    steps: ($) => { const M = trueMagnitude($.P); return [String.raw`$M=-2.43(${n3(log10($.P))}-1)-4.05=${n3(M)}$`, String.raw`$\frac{${$.m}-${$.A}-(${n3(M)})}{5}+1=${n3(($.m - $.A - M) / 5 + 1)}$`, String.raw`$d=10^{${n3(($.m - $.A - M) / 5 + 1)}}=${n3(distance($.m, M, $.A))}$ parsecs${distance($.m, M, $.A) > 5e5 ? '. That is outside our galaxy.' : ''}`]; },
    sim: { scenario: 'delta', setup(s, $) { Object.assign(s, { logP: log10($.P), m: $.m, dust: $.A }); }, read: (c) => ({ M: c.M, d: c.d }) },
    second: ($) => { const M = -4.05 - (2.43 * Math.log($.P / 10)) / Math.LN10; return { M, d: distanceByLight($.m, lightOf(M), $.A) }; },
  }),
  base('13', '7.3', 'beats', {
    title: 'Two beats side by side', level: 2,
    vars: { P1: choice([4, '4'], [5, '5'], [8, '8']), k: choice([4, 'four'], [6, 'six'], [10, 'ten']) },
    derive: ($) => ({ P2: $.P1 * $.k }),
    text: (T, $) => `Two Cepheids look equally bright, and no dust is in the way. One beats every ${T.P1} days and the other every ${$.P2} days. True light goes as the beat to the power 0.972. How many times as much light does the slow one give? How many times as far away is it?`,
    parts: [
      ask('L', 'light', 'times', ($) => $.k ** 0.972, [[($) => $.k ** -0.972, 'The slower star gives more light.']]),
      ask('d', 'distance', 'times', ($) => sqrt($.k ** 0.972), [[($) => $.k ** 0.972, 'Light thins as the distance squared. Take the root.'], [($) => $.k ** 1.944, 'Take the root, not the square.']]),
    ],
    hints: ['Take the ratio of the beats to the power 0.972.', 'They look the same, so L/d² is the same for both.'],
    steps: ($) => [String.raw`$(${$.P2}/${$.P1})^{0.972}=${n3($.k ** 0.972)}$ times the light`, String.raw`$\sqrt{${n3($.k ** 0.972)}}=${n3(sqrt($.k ** 0.972))}$ times as far`],
    second: ($) => { const a = lightOf(trueMagnitude($.P1)); const b = lightOf(trueMagnitude($.P2)); return { L: b / a, d: distanceByLight(12, b) / distanceByLight(12, a) }; },
  }),
  base('14', '7.3', 'beats', {
    title: 'What keeps it beating?', kind: 'conceptual', level: 2,
    vars: { ask: choice(['trap', 'The star is squeezed small. What does the layer do then?'], ['free', 'The star has swelled and its layer has cooled. What does the layer do then?']) },
    text: (T) => `A Cepheid has a layer of helium that blocks light better when it is hotter. ${T.ask}`,
    parts: [pick('a', 'the layer', [
      ['hold', 'It holds light in, heats up and pushes the star outward', 'Hot helium loses its second electron, and the gas turns murky. The trapped light does the pushing.'],
      ['let', 'It turns clear and lets the light out, so the push fades and the star falls back', 'The cooler helium takes an electron back and lets light through. Then gravity wins for a while.'],
      ['burn', 'It starts to fuse', 'The layer is far too cool. Fusion goes on deep in the star and does not beat.'],
      ['none', 'Nothing. The star beats like a bell that was struck once', 'A bell dies away. Something must push at the right moment in each beat.'],
    ], ($) => ($.ask === 'trap' ? 'hold' : 'let'))],
    hints: ['A layer that blocks more light when it is hot works like a valve.', 'Think of pushing a swing: when must the push come?'],
    steps: ($) => [$.ask === 'trap' ? 'Squeezed gas is hot, and here hot gas blocks light. The light dams up and pushes the star out again.' : 'Cooled gas is clear. The light escapes, the push is gone, and the star falls back. Then the next beat begins.'],
  }),
  base('15', '7.3', 'beats', {
    title: 'Loose stars beat slowly', level: 3,
    vars: { who: choice(['delta', 'Delta Cephei'], ['small', 'a small Cepheid'], ['big', 'a large Cepheid'], ['rr', 'an RR Lyrae star']) },
    derive: ($) => ({ delta: { M: 5, R: 43 }, small: { M: 4, R: 30 }, big: { M: 9, R: 120 }, rr: { M: 0.65, R: 5.5 } })[$.who],
    text: (T, $) => `A star beats once in about 0.04 days ÷ √(its average density), with the density compared with the Sun’s. Take ${T.who}, with ${$.M} Suns of mass and a radius of ${$.R} Suns. What is its average density, compared with the Sun’s? How long is its beat, in days?`,
    parts: [
      ask('d', 'average density', 'times', ($) => $.M / $.R ** 3, [[($) => $.M / $.R ** 2, 'Volume goes as the radius cubed.']], 0.03),
      ask('P', 'beat', 'days', ($) => 0.04 / sqrt($.M / $.R ** 3), [[($) => 0.04 / ($.M / $.R ** 3), 'Take the root of the density first.'], [($) => 0.04 * sqrt($.M / $.R ** 3), 'A thin star beats slowly. Divide by the root.']], 0.03),
    ],
    hints: ['In Suns, density is M/R³.', 'Divide 0.04 days by the root of that.'],
    steps: ($) => [String.raw`$${$.M}/${$.R}^3=${n3($.M / $.R ** 3)}$`, String.raw`$P=\frac{0.04}{\sqrt{${n3($.M / $.R ** 3)}}}=${n3(0.04 / sqrt($.M / $.R ** 3))}$ days`, 'The time for a push to cross a star and come back goes as one over the root of its density. So large, loose, bright stars beat slowly. That is why the beat tells you the light.'],
    second: ($) => { const d = ($.M * MSUN) / ((4 / 3) * PI * ($.R * RSUN) ** 3) / (MSUN / ((4 / 3) * PI * RSUN ** 3)); return { d, P: 0.04 * $.R ** 1.5 * $.M ** -0.5 }; },
  }),
  base('16', '7.3', 'beats', {
    title: 'Get the dust wrong', kind: 'conceptual',
    vars: { err: choice(['forgot', 'forgets that dust dims the star'], ['over', 'allows for more dust than there is']) },
    text: (T) => `Someone measures the distance to a Cepheid and ${T.err}. What is wrong with their answer?`,
    parts: [pick('a', 'their distance', [
      ['far', 'It is too large', 'A dimmed star looks farther than it is, unless you allow for the dust.'],
      ['near', 'It is too small', 'They made the star brighter than it would look without dust. Brighter means nearer.'],
      ['same', 'It is right, since the beat does not change', 'The beat does give the true light. But the distance also needs how bright the star looks.'],
    ], ($) => ($.err === 'forgot' ? 'far' : 'near'))],
    hints: ['Does dust change the beat, or how bright the star looks?', 'Does a fainter star seem nearer or farther?'],
    steps: ($) => [$.err === 'forgot' ? 'They take the star as fainter than it would be in clear space. So they place it too far away.' : 'They take the star as brighter than it would be in clear space. So they place it too near.'],
  }),
  base('17', '7.4', 'bubble', {
    title: 'How old is this bubble?', level: 3,
    vars: { a: choice([20, '20'], [60, '60'], [150, '150']), d: choice([500, '500'], [800, '800'], [1500, '1,500']), v: choice([20, '20'], [25, '25'], [30, '30']) },
    text: (T) => `A round shell of gas is ${T.a} arcseconds across and ${T.d} parsecs away. Its gas moves outward at ${T.v} km/s. What is its radius, in parsecs? An arcsecond is 1/206,265 of a radian. How many years has it been growing, at a steady speed? A parsec is 3.086 × $10^{13}$ km and a year is 3.156 × $10^{7}$ s.`,
    parts: [
      ask('R', 'radius', 'parsecs', ($) => ($.a / 206265) * $.d / 2, [[($) => ($.a / 206265) * $.d, 'That is the full width. Halve it.']]),
      ask('t', 'age', 'years', ($) => ((($.a / 206265) * $.d) / 2) * 3.0857e13 / $.v / YEAR, [[($) => ((($.a / 206265) * $.d)) * 3.0857e13 / $.v / YEAR, 'The gas left the middle, so it has gone one radius.']]),
    ],
    hints: ['Width = angle in radians × distance.', 'Turn the radius into kilometres, then divide by the speed.'],
    steps: ($) => { const R = ($.a / 206265) * $.d / 2; return [String.raw`Width: $\frac{${$.a}}{206265}\times${$.d}=${n3(2 * R)}$ parsecs. Radius: ${say(R)} parsecs.`, String.raw`$\frac{${n3(R)}\times3.086\times10^{13}}{${$.v}}=${n3((R * 3.0857e13) / $.v)}$ s, or ${say((R * 3.0857e13) / $.v / YEAR)} years`, 'These shells fade after ten thousand years or so. Next to the life of a star that is a moment.']; },
    second: ($) => { const au = ($.a * $.d) / 2; return { R: Math.tan((($.a / 3600) * PI) / 360) * $.d, t: (au * 1.495978707e8) / $.v / YEAR }; },
  }),
  base('18', '7.4', 'bubble', {
    title: 'The ring against the middle', lab: 'shell', level: 2,
    vars: { q: choice([0.6, '60%'], [0.8, '80%'], [0.9, '90%']) },
    text: (T) => `A shell of clear, evenly glowing gas is hollow out to ${T.q} of its radius. Take its outer radius as 1. How much gas does a line of sight through the middle cross? How much does one that grazes the edge of the hollow cross? How many times brighter does that place look?`,
    parts: [
      ask('m', 'through the middle', 'radii', ($) => 2 * (1 - $.q), [[($) => 1 - $.q, 'It goes through two walls.']]),
      ask('r', 'grazing the hollow', 'radii', ($) => 2 * sqrt(1 - $.q ** 2), [[($) => sqrt(1 - $.q ** 2), 'That is from the nearest point to the edge. There is as much on the other side.'], [() => 2, 'Only a line through the centre of a full ball is that long.']]),
      ask('k', 'ring against middle', 'times', ($) => sqrt((1 + $.q) / (1 - $.q)), [[($) => sqrt((1 - $.q) / (1 + $.q)), 'Divide the ring by the middle.']]),
    ],
    hints: ['Through the middle you cross one wall going in and one going out.', 'For the grazing line draw a right triangle with sides q and half the line, and long side 1.'],
    steps: ($) => [String.raw`Middle: $2(1-${$.q})=${n3(2 * (1 - $.q))}$`, String.raw`Grazing: $2\sqrt{1-${$.q}^2}=${n3(2 * sqrt(1 - $.q ** 2))}$`, String.raw`$${n3(2 * sqrt(1 - $.q ** 2))}/${n3(2 * (1 - $.q))}=${n3(sqrt((1 + $.q) / (1 - $.q)))}$ times`],
    sim: { scenario: 'thick', setup(s, $) { Object.assign(s, { q: $.q, b: $.q }); }, read: (c) => ({ m: c.middle, r: c.rim, k: c.contrast }) },
    second: ($) => { const m = pathBySteps(0, $.q, 40000); const r = pathBySteps($.q, $.q, 40000); return { m, r, k: r / m }; },
  }),
  base('19', '7.4', 'bubble', {
    title: 'What lights the shell?', kind: 'conceptual', level: 2,
    vars: { ask: choice(['glow', 'Why does the gas glow?'], ['fade', 'Why does it go dark after some ten thousand years?']) },
    text: (T) => `A dying star has thrown off its outer layers, and they shine as a planetary nebula. ${T.ask}`,
    parts: [pick('a', 'the reason', [
      ['uv', 'The bare core is so hot that its ultraviolet light strips atoms in the gas. They glow as they take electrons back', 'The core is at 100,000 K or more. It shines mostly in light we cannot see, and the gas turns it into light we can.'],
      ['thin', 'The gas spreads out and grows thin, and the core cools', 'It mixes into the space between the stars. Later stars and planets are made from it.'],
      ['fusion', 'Hydrogen in the shell fuses', 'The shell is far too thin and cool for that.'],
      ['planet', 'New planets in it catch the light', 'The name is an old mistake. Through a small telescope these shells look round, like planets.'],
    ], ($) => ($.ask === 'glow' ? 'uv' : 'thin'))],
    hints: ['What is left in the middle once the outer layers are gone?', 'Think of the gas going on outward at 25 km/s.'],
    steps: ($) => [$.ask === 'glow' ? 'The hot bare core peaks in the ultraviolet. That light strips the gas, and the gas glows in its own colors.' : 'The shell keeps growing and thins out, and the core has no fuel and cools. What stays is a white dwarf.'],
  }),
  base('20', '7.4', 'bubble', {
    title: 'A wind that empties a star', level: 2,
    vars: { rate: choice([1e-6, 'a millionth'], [1e-5, 'a hundred-thousandth'], [5e-5, 'a twenty-thousandth']), m: choice([0.3, '0.3 Suns'], [0.5, '0.5 Suns']) },
    text: (T) => `A giant loses ${T.rate} of a Sun each year in its wind. How many kilograms is that each second? How many years does it take to lose ${T.m}? The Sun has 1.988 × $10^{30}$ kg and a year is 3.156 × $10^{7}$ s.`,
    parts: [
      ask('k', 'loss', 'kg/s', ($) => ($.rate * MSUN) / YEAR, [[($) => $.rate * MSUN, 'That is each year. Divide by the seconds in a year.']]),
      ask('t', 'time', 'years', ($) => $.m / $.rate, [[($) => 1 / $.rate, 'That is the time to lose a whole Sun.']]),
    ],
    hints: ['Turn the loss into kilograms a year, then into kilograms a second.', 'Divide the mass by the loss each year.'],
    steps: ($) => [String.raw`$\frac{${n3($.rate)}\times1.988\times10^{30}}{3.156\times10^{7}}=${n3(($.rate * MSUN) / YEAR)}$ kg/s`, String.raw`$${$.m}/${n3($.rate)}=${n3($.m / $.rate)}$ years`, 'The Sun’s wind today takes away about 10⁹ kg each second.'],
    second: ($) => { const k = ($.rate * MSUN) / (365.25 * 86400); return { k, t: ($.m * MSUN) / k / (365.25 * 86400) }; },
  }),
];
