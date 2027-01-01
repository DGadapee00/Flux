/** Bank for star birth (Unit 6). `second` finds each number another way. */
import { above, aboveBySum, densityOf, dimming, downBySteps, fallBySteps, fallTime, jeans, jeansByEnergy, passes, passesBySlabs, youngHeat } from '@flux/subjects/physics/starbirth.js';
import { ask, choice, inUnit, n3, pick, say } from './kit.js';

const base = inUnit('u8');
const { PI, sqrt, log10 } = Math;
const G = 6.6743e-11;
const K = 1.380649e-23;
const MH = 1.6735575e-27;
const MSUN = 1.98841e30;
const RSUN = 6.957e8;
const LSUN = 3.828e26;
const YEAR = 3.15576e7;
const SIG = 5.670374e-8;
/** Energy a stirred star has given off on its way down to R, in joules. */
const paid = ($) => ((3 / 7) * G * ($.M * MSUN) ** 2) / ($.R * RSUN);

export const U8 = [
  base('1', '6.1', 'infall', {
    title: 'Will it fall in?', lab: 'jeans', level: 3,
    vars: { n: choice([1000, '1,000'], [10000, '10,000'], [100000, '100,000']), T: choice([10, '10'], [15, '15'], [20, '20']), M: choice([3, '3 Suns'], [10, '10 Suns'], [40, '40 Suns']) },
    text: (T) => `A cold cloud holds ${T.n} particles in each cubic centimetre at ${T.T} K. Its mass is ${T.M}. A particle has 2.33 hydrogen masses on average, and a hydrogen atom has 1.674 × $10^{-27}$ kg. What is the density, in 10⁻¹⁸ kg/m³? The square of the least mass that falls in is (5kT/Gm)³ × 3/(4πρ), with m the mass of a particle. What is it, in Suns? Does the cloud fall in? k = 1.381 × $10^{-23}$ J/K, G = 6.674 × $10^{-11}$ N·m²/kg², and the Sun has 1.988 × $10^{30}$ kg.`,
    parts: [
      ask('d', 'density', '10⁻¹⁸ kg/m³', ($) => densityOf($.n) * 1e18, [[($) => densityOf($.n) * 1e14, 'There are a million cubic centimetres in a cubic metre, not a hundred.'], [($) => (densityOf($.n) * 1e18) / 2.33, 'A particle here has 2.33 hydrogen masses.']]),
      ask('m', 'least mass', 'Suns', ($) => jeans($.n, $.T), [[($) => jeans($.n, $.T, 1), 'Use 2.33 hydrogen masses for a particle.'], [($) => jeans($.n, $.T) * MSUN, 'That is in kilograms.']], 0.04),
      pick('a', 'the cloud', [['falls', 'It falls in', 'Its mass is above the least that gravity needs.'], ['holds', 'It holds', 'Its mass is below the least that gravity needs. The push of the gas is enough.']], ($) => ($.M > jeans($.n, $.T) ? 'falls' : 'holds')),
    ],
    hints: ['Density is the number of particles in a cubic metre times the mass of one.', 'Cube the bracket, multiply by 3/(4πρ), and take the square root at the end.', 'Compare the result with the mass the cloud has.'],
    valid: ($) => Math.abs(Math.log($.M / jeans($.n, $.T))) > 0.2,
    steps: ($) => { const m = 2.33 * MH; const a = (5 * K * $.T) / (G * m); return [String.raw`$\rho=${n3($.n)}\times10^{6}\times2.33\times1.674\times10^{-27}=${n3(densityOf($.n))}$ kg/m³`, String.raw`$\left(\frac{5kT}{Gm}\right)^{3/2}=(${n3(a)})^{3/2}=${n3(a ** 1.5)}$`, String.raw`$\left(\frac{3}{4\pi\rho}\right)^{1/2}=${n3(sqrt(3 / (4 * PI * densityOf($.n))))}$`, String.raw`Multiply: $${n3(jeans($.n, $.T) * MSUN)}$ kg, or ${say(jeans($.n, $.T))} Suns. The cloud has ${$.M}.`]; },
    sim: { scenario: 'bok', setup(s, $) { Object.assign(s, { logN: log10($.n), T: $.T, logM: log10($.M) }); }, read: (c) => ({ m: c.need }) },
    second: ($) => ({ d: ($.n * 2.33 * 1.00794) / 6.02214e23 * 1e21, m: jeansByEnergy($.n, $.T) }),
  }),
  base('2', '6.1', 'infall', {
    title: 'A cloud breaks into pieces', level: 2,
    vars: { M: choice([100, '100 Suns'], [500, '500 Suns']), k: choice([4, '4'], [25, '25'], [100, '100'], [400, '400']) },
    text: (T) => `A cloud has ${T.M} of gas, which is just enough for it to fall in. It falls and grows ${T.k} times as dense. Light carries its heat away, so it stays as cold as before. What is the least mass that can now fall in by itself, in Suns? Into how many such pieces can the cloud break?`,
    parts: [
      ask('m', 'least mass', 'Suns', ($) => $.M / sqrt($.k), [[($) => $.M / $.k, 'It goes as one over the root of the density.'], [($) => $.M * sqrt($.k), 'Denser gas needs less mass.']]),
      ask('p', 'pieces', '', ($) => sqrt($.k), [[($) => $.k, 'Divide the whole mass by the mass of one piece.']]),
    ],
    hints: ['At the same temperature the mass needed goes as 1/√ρ.', 'Divide the cloud by the mass of one piece.'],
    steps: ($) => [String.raw`$${$.M}/\sqrt{${$.k}}=${n3($.M / sqrt($.k))}$ Suns`, String.raw`$${$.M}/${n3($.M / sqrt($.k))}=${n3(sqrt($.k))}$ pieces`, 'This goes on as long as the heat can leave. So a cloud makes a cluster, not one huge star.'],
    second: ($) => { const m = ($.M * jeansByEnergy(100 * $.k, 10)) / jeansByEnergy(100, 10); return { m, p: $.M / m }; },
  }),
  base('3', '6.1', 'infall', {
    title: 'Help it to fall', kind: 'conceptual',
    vars: { act: choice(['cool', 'It cools'], ['warm', 'A hot star nearby warms it'], ['shock', 'The blast of a supernova squeezes it']) },
    text: (T) => `A cloud is a little too light to fall in. ${T.act}. What does that do?`,
    parts: [pick('a', 'the effect', [
      ['cool', 'It helps. Slower particles push less', 'With less push, less mass is enough.'],
      ['warm', 'It makes a fall less likely. Faster particles push more', 'With more push, more mass is needed.'],
      ['shock', 'It helps. The same gas closer together pulls itself harder', 'The mass needed goes as one over the root of the density.'],
      ['none', 'It changes nothing. Only the mass counts', 'The mass it has is the same. The mass it *needs* depends on heat and density.'],
    ], ($) => $.act)],
    hints: ['Gravity pulls in and moving particles push out. Which side does this change?', 'The mass needed goes as T to the 3/2 over the root of the density.'],
    steps: ($) => [{ cool: 'Cool gas pushes less, so the mass needed falls. Star birth needs cold gas.', warm: 'Warm gas pushes more, so the mass needed grows. Young hot stars can stop the birth of others near them.', shock: 'Squeezed gas is denser, so the mass needed falls. The death of one star can start the birth of others.' }[$.act]],
  }),
  base('4', '6.1', 'infall', {
    title: 'How long is the fall?', level: 2,
    vars: { n: choice([100, '100'], [1e4, '10,000'], [1e6, '1,000,000']) },
    text: (T) => `Gas with ${T.n} particles in each cubic centimetre begins to fall, with nothing pushing back. A particle has 3.90 × $10^{-27}$ kg on average. What is the density, in 10⁻¹⁸ kg/m³? The fall takes √(3π/32Gρ). How many thousands of years is that? G = 6.674 × $10^{-11}$ N·m²/kg², and a year is 3.156 × $10^{7}$ s.`,
    parts: [
      ask('d', 'density', '10⁻¹⁸ kg/m³', ($) => densityOf($.n) * 1e18, [[($) => densityOf($.n) * 1e14, 'There are a million cubic centimetres in a cubic metre, not a hundred.']]),
      ask('t', 'time', 'thousand years', ($) => fallTime($.n) / 1000, [[($) => fallTime($.n), 'That is in years.'], [($) => (fallTime($.n) * YEAR) / 1e9, 'Divide the seconds by the seconds in a year.']]),
    ],
    hints: ['Multiply the particles in a cubic metre by the mass of one.', 'The size of the cloud does not matter, only its density.'],
    steps: ($) => [String.raw`$\rho=${n3($.n * 1e6)}\times3.90\times10^{-27}=${n3(densityOf($.n))}$ kg/m³`, String.raw`$\sqrt{\frac{3\pi}{32G\rho}}=${n3(fallTime($.n) * YEAR)}$ s, or ${say(fallTime($.n) / 1000)} thousand years`, 'Denser gas falls faster. So the middle of a cloud falls first, and the rest rains down on it.'],
    second: ($) => ({ d: $.n * 1e24 * 2.33 * MH, t: fallBySteps($.n) / 1000 }),
  }),
  base('5', '6.1', 'infall', {
    title: 'Why there is a disc', level: 3,
    vars: { r: choice([5000, '5,000'], [10000, '10,000']), v: choice([20, '20'], [40, '40'], [60, '60']) },
    text: (T) => `A bit of gas circles the middle of a cloud at ${T.v} m/s, ${T.r} AU out. It falls in, and its distance times its speed stays the same. It stops falling where that speed is enough for an orbit. Around a mass of 1 Sun an orbit at r AU needs 29.8/√r km/s. How far out does it stop, in AU? How fast does it move there, in km/s?`,
    parts: [
      ask('a', 'it stops at', 'AU', ($) => ((($.r * $.v) / 1000) / 29.785) ** 2, [[($) => (($.r * $.v) / 1000) / 29.785, 'Setting rv = 29.8√r gives the root of r. Square it.'], [($) => ((($.r * $.v)) / 29.785) ** 2, 'One speed is in m/s and the other in km/s.']], 0.03),
      ask('u', 'its speed there', 'km/s', ($) => 29.785 ** 2 / (($.r * $.v) / 1000), [[($) => $.v / 1000, 'It speeds up as it comes in.']], 0.03),
    ],
    hints: ['Call the last distance r. Its speed there is (starting distance × starting speed)/r.', 'Set that equal to 29.8/√r and solve for √r.'],
    steps: ($) => { const J = ($.r * $.v) / 1000; return [String.raw`Distance times speed: $${$.r}\times${$.v / 1000}=${n3(J)}$ AU·km/s`, String.raw`$${n3(J)}/r=29.8/\sqrt r$, so $\sqrt r=${n3(J)}/29.8=${n3(J / 29.785)}$ and $r=${n3((J / 29.785) ** 2)}$ AU`, String.raw`Speed: $${n3(J)}/${n3((J / 29.785) ** 2)}=${n3(29.785 ** 2 / J)}$ km/s`, 'Gas can fall along the axis of the spin but not toward it. So it settles in a flat disc. Ours became the planets.']; },
    second: ($) => { const gm = G * MSUN; const au = 1.495978707e11; const J = $.r * au * $.v; let [lo, hi] = [1e6, 1e17]; for (let i = 0; i < 90; i++) { const r = sqrt(lo * hi); if (J / r > sqrt(gm / r)) lo = r; else hi = r; } return { a: lo / au, u: J / lo / 1000 }; },
  }),
  base('6', '6.1', 'infall', {
    title: 'Gas with a little spin', kind: 'conceptual', level: 2,
    vars: { ask: choice(['spin', 'What happens to its spin as it shrinks?'], ['disc', 'Why does a flat disc form?']) },
    text: (T) => `A cloud turns very slowly, about once in a million years. It falls in to make a star. ${T.ask}`,
    parts: [pick('a', 'the answer', [
      ['fast', 'It turns faster and faster, like a skater who pulls in the arms', 'Distance times speed stays the same. Smaller means faster.'],
      ['flat', 'The spin holds gas out to the sides, and nothing holds it up along the axis', 'So it falls to a plane and stays there in orbit.'],
      ['slow', 'It slows down, because the gas gets denser', 'Density does not use up spin.'],
      ['push', 'The light of the star presses it flat', 'The disc is there before the star shines. Light blows outward to all sides.'],
    ], ($) => ($.ask === 'spin' ? 'fast' : 'flat'))],
    hints: ['What does a spinning skater do to go faster?', 'In which direction can the gas fall freely?'],
    steps: ($) => [$.ask === 'spin' ? 'Distance times sideways speed stays the same for each bit of gas. A thousand times closer means a thousand times faster.' : 'Gas that comes straight down the axis meets gas from the other side and stops. Gas that comes from the sides is held out by its spin.'],
  }),
  base('7', '6.2', 'dusty', {
    title: 'Green light and infrared', lab: 'dust', level: 2,
    vars: { A: choice([5, '5'], [10, '10'], [15, '15']) },
    text: (T) => `A cloud of dust dims green light by ${T.A} magnitudes. At 2200 nm it dims by only 0.177 of that number. Each magnitude divides the light by 2.512. Of a million parts of green light, how many get through? What percentage of the infrared gets through?`,
    parts: [
      ask('g', 'green that gets through', 'parts in a million', ($) => 1e6 * passes($.A), [[($) => 1e6 / (2.512 * $.A), 'Magnitudes multiply. Raise 2.512 to the power.'], [($) => 100 * passes($.A), 'That is in percent.']]),
      ask('i', 'infrared that gets through', '%', ($) => 100 * passes(0.177 * $.A), [[($) => 100 * 0.177 * passes($.A), 'The 0.177 belongs to the magnitudes, not to the share.'], [($) => passes(0.177 * $.A), 'That is a fraction. Multiply by 100.']]),
    ],
    hints: ['Divide 1 by 2.512 raised to the magnitudes.', 'First find the magnitudes at 2200 nm.'],
    steps: ($) => [String.raw`Green: $2.512^{-${$.A}}=${n3(passes($.A))}$, or ${say(1e6 * passes($.A))} in a million`, String.raw`At 2200 nm: $0.177\times${$.A}=${n3(0.177 * $.A)}$ magnitudes`, String.raw`$2.512^{-${n3(0.177 * $.A)}}=${n3(passes(0.177 * $.A))}$, or ${say(100 * passes(0.177 * $.A))}%`],
    second: ($) => ({ g: 1e6 * passesBySlabs($.A, 2e6), i: 100 * passesBySlabs(dimming(2200, $.A) * (0.177 / 0.17678), 2e6) }),
  }),
  base('8', '6.2', 'dusty', {
    title: 'Where does the cloud turn clear?', level: 3,
    vars: { A: choice([10, '10'], [20, '20'], [30, '30']), p: choice([10, '10%'], [50, '50%']) },
    text: (T) => `Dust dims green light of 550 nm by ${T.A} magnitudes. At other wavelengths the dimming is that times 550/λ to the power 1.25. How many magnitudes of dimming let ${T.p} of the light through? At what wavelength, in nm, does this cloud do that?`,
    parts: [
      ask('m', 'dimming allowed', 'magnitudes', ($) => 2.5 * log10(100 / $.p), [[($) => 2.5 * Math.log(100 / $.p), 'Use the logarithm to base 10.'], [($) => log10(100 / $.p), 'A magnitude is 2.5 times the logarithm.']]),
      ask('l', 'wavelength', 'nm', ($) => 550 * ($.A / (2.5 * log10(100 / $.p))) ** 0.8, [[($) => (550 * $.A) / (2.5 * log10(100 / $.p)), 'The dimming goes as λ to the −1.25. Take the power 1/1.25.'], [($) => 550 * ($.A / (2.5 * log10(100 / $.p))) ** 1.25, 'Undo the power 1.25 with the power 1/1.25, or 0.8.']], 0.03),
    ],
    hints: ['Magnitudes are 2.5 × log₁₀ of the factor by which the light falls.', 'Set A times 550/λ to the power 1.25 equal to that.', 'To undo a power of 1.25, raise to 0.8.'],
    steps: ($) => { const m = 2.5 * log10(100 / $.p); return [String.raw`$2.5\log_{10}(${100 / $.p})=${n3(m)}$ magnitudes`, String.raw`$(\lambda/550)^{1.25}=${$.A}/${n3(m)}=${n3($.A / m)}$`, String.raw`$\lambda=550\times${n3($.A / m)}^{0.8}=${n3(550 * ($.A / m) ** 0.8)}$ nm. Our eyes stop near 750.`]; },
    second: ($) => { let [lo, hi] = [300, 50000]; for (let i = 0; i < 60; i++) { const l = sqrt(lo * hi); if (passes(dimming(l, $.A)) < $.p / 100) lo = l; else hi = l; } return { m: dimming(lo, $.A), l: lo }; },
  }),
  base('9', '6.2', 'dusty', {
    title: 'The glow of cold dust', level: 1,
    vars: { T: choice([10, '10'], [20, '20'], [50, '50'], [200, '200']) },
    text: (T) => `Grains of dust at ${T.T} K glow. A glowing body is brightest at 2898 µm ÷ its temperature in kelvins. At what wavelength is this, in µm? How many times as long is that as a wave of green light, 0.55 µm?`,
    parts: [
      ask('l', 'brightest at', 'µm', ($) => 2897.77 / $.T, [[($) => $.T / 2897.77, 'Divide 2898 by the temperature.']]),
      ask('k', 'compared with green', 'times', ($) => 2897.77 / $.T / 0.55, [[($) => (2897.77 / $.T) * 0.55, 'Divide by the green wavelength.']]),
    ],
    hints: ['This is the rule from Unit 1.', 'Divide the two wavelengths.'],
    steps: ($) => [String.raw`$2898/${$.T}=${n3(2897.77 / $.T)}$ µm`, String.raw`$${n3(2897.77 / $.T)}/0.55=${n3(2897.77 / $.T / 0.55)}$ times`, 'A cloud that is black to the eye shines at these wavelengths. Air blocks most of them, so we look from space or from high, dry places.'],
    second: ($) => { let best = [0, 0]; for (let i = 0; i < 40000; i++) { const x = 3 + (i / 40000) * 4; const f = x ** 5 / (Math.exp(x) - 1); if (f > best[0]) best = [f, x]; } const l = 14387.77 / best[1] / $.T; return { l, k: l / 0.55 }; },
  }),
  base('10', '6.2', 'dusty', {
    title: 'Red behind, blue beside', kind: 'conceptual', level: 2,
    vars: { where: choice(['behind', 'A star lies behind a thin cloud of dust'], ['beside', 'A cloud of dust lies beside a bright star, and we see the cloud by the star’s light']) },
    text: (T) => `${T.where}. What color does the dust give to what we see?`,
    parts: [pick('a', 'the color', [
      ['red', 'The star looks redder', 'The dust throws the blue light out to the sides. More of the red light comes through to us.'],
      ['blue', 'The cloud looks blue', 'We see the light that the dust has thrown aside, and that is mostly blue.'],
      ['none', 'None. Dust is gray', 'The grains are about as small as the waves of blue light. They treat colors differently.'],
      ['brown', 'Brown, the color of the dust', 'We see the light the dust lets through or throws aside, not a painted surface.'],
    ], ($) => ($.where === 'behind' ? 'red' : 'blue'))],
    hints: ['Small grains scatter blue light more than red.', 'Think of a sunset, and of the blue sky beside it.'],
    steps: ($) => [$.where === 'behind' ? 'Blue light is lost from the line of sight. What is left is redder, as at sunset.' : 'The blue light thrown aside is what reaches us from the cloud, as from a clear sky by day.'],
  }),
  base('11', '6.2', 'dusty', {
    title: 'Dust that fools the ruler', level: 2,
    vars: { A: choice([0.5, '0.5'], [1, '1.0'], [1.5, '1.5'], [3, '3.0']), d: choice([200, '200'], [800, '800']) },
    text: (T) => `A star is ${T.d} parsecs away, behind ${T.A} magnitudes of dust. Someone who knows its true light forgets the dust. What percentage of the star’s light gets through? How far away do they place the star, in parsecs?`,
    parts: [
      ask('p', 'light that gets through', '%', ($) => 100 * passes($.A), [[($) => 100 - 100 * passes($.A), 'That is the light that is lost.']]),
      ask('d', 'their distance', 'parsecs', ($) => $.d / sqrt(passes($.A)), [[($) => $.d / passes($.A), 'Light thins as the distance squared. Take the root.'], [($) => $.d * sqrt(passes($.A)), 'A fainter star seems farther, not nearer.']]),
    ],
    hints: ['Divide by 2.512 for each magnitude.', 'They think the light is thin because the star is far. Light goes as 1/d².'],
    steps: ($) => [String.raw`$2.512^{-${$.A}}=${n3(passes($.A))}$, or ${say(100 * passes($.A))}%`, String.raw`$${$.d}/\sqrt{${n3(passes($.A))}}=${n3($.d / sqrt(passes($.A)))}$ parsecs`, 'The color gives the dust away: the star is redder than its lines say it should be.'],
    second: ($) => ({ p: 100 * 100 ** (-$.A / 5), d: $.d * 10 ** ($.A / 5) }),
  }),
  base('12', '6.3', 'shrink', {
    title: 'How long can it live on its fall?', level: 3,
    vars: { M: choice([0.5, '0.5 Suns'], [1, '1 Sun']), R: choice([2, '2'], [3, '3'], [5, '5']) },
    text: (T, $) => `A young star of ${T.M} has shrunk to ${T.R} solar radii. On the way it has sent out 3GM²/7R as light. How many joules is that? Its surface has stayed at ${say(youngHeat($.M), 4)} K, so its light was less and less as it shrank. Its age is then the energy over the light it gives now, divided by 3. What is its age, in thousands of years? G = 6.674 × $10^{-11}$ N·m²/kg², σ = 5.670 × $10^{-8}$ W/m²·K⁴. The Sun has 1.988 × $10^{30}$ kg and a radius of 6.957 × $10^{8}$ m. A year is 3.156 × $10^{7}$ s.`,
    parts: [
      ask('E', 'light sent out', 'J', paid, [[($) => paid($) * (7 / 3), 'Only 3/7 of GM²/R has left as light.'], [($) => paid($) / $.R, 'Divide by R once.']]),
      ask('t', 'age', 'thousand years', ($) => paid($) / (4 * PI * ($.R * RSUN) ** 2 * SIG * youngHeat($.M) ** 4) / 3 / YEAR / 1000, [[($) => paid($) / (4 * PI * ($.R * RSUN) ** 2 * SIG * youngHeat($.M) ** 4) / YEAR / 1000, 'It was brighter before. Divide by 3.'], [($) => paid($) / (4 * PI * ($.R * RSUN) ** 2 * SIG * youngHeat($.M) ** 4) / 3 / 1000, 'That is in seconds. Divide by the seconds in a year.']], 0.04),
    ],
    hints: ['Put the mass and radius in kilograms and metres.', 'Its light now is 4πR²σT⁴.', 'Energy over power is time. Then divide by 3.'],
    steps: ($) => { const E = paid($); const L = 4 * PI * ($.R * RSUN) ** 2 * SIG * youngHeat($.M) ** 4; return [String.raw`$E=\frac{3GM^2}{7R}=${n3(E)}$ J`, String.raw`$L=4\pi R^2\sigma T^4=${n3(L)}$ W, or ${say(L / LSUN)} Suns`, String.raw`$\frac{${n3(E)}}{3\times${n3(L)}}=${n3(E / L / 3)}$ s, or ${say(E / L / 3 / YEAR / 1000)} thousand years`]; },
    second: ($) => { let E = 0; const n = 4000; for (let i = 0; i < n; i++) { const r = ($.R * RSUN) / ((i + 0.5) / n); E += ((3 / 7) * G * ($.M * MSUN) ** 2) / r ** 2 * (r * r / ($.R * RSUN)) / n; } return { t: downBySteps($.M, $.R) / 1000, E }; },
  }),
  base('13', '6.3', 'shrink', {
    title: 'Large, cool and bright', level: 2,
    vars: { R: choice([4, '4'], [6, '6'], [10, '10']), k: choice([2, 'half'], [3, 'a third']) },
    text: (T) => `A young star has a surface at 4,000 K and a radius of ${T.R} Suns. The Sun’s surface is at 5,772 K. How many Suns of light does it give? It shrinks to ${T.k} of that radius at the same heat. How many Suns of light does it give then?`,
    parts: [
      ask('a', 'light now', 'Suns', ($) => $.R ** 2 * (4000 / 5772) ** 4, [[($) => $.R ** 2 * (4000 / 5772), 'Light goes as the fourth power of the temperature.'], [($) => $.R * (4000 / 5772) ** 4, 'The surface goes as the radius squared.']]),
      ask('b', 'light after', 'Suns', ($) => ($.R / $.k) ** 2 * (4000 / 5772) ** 4, [[($) => ($.R ** 2 / $.k) * (4000 / 5772) ** 4, 'The surface falls as the square of the radius.']]),
    ],
    hints: ['L = R²(T/5772)⁴, in Suns.', 'At the same heat, light goes as R².'],
    steps: ($) => [String.raw`$${$.R}^2\times(4000/5772)^4=${n3($.R ** 2 * (4000 / 5772) ** 4)}$ Suns`, String.raw`Divide by $${$.k}^2$: ${say(($.R / $.k) ** 2 * (4000 / 5772) ** 4)} Suns`, 'On the H–R diagram the star moves straight down.'],
    second: ($) => { const f = (R) => (4 * PI * (R * RSUN) ** 2 * SIG * 4000 ** 4) / LSUN; return { a: f($.R), b: f($.R / $.k) }; },
    slack: 0.01,
  }),
  base('14', '6.3', 'shrink', {
    title: 'What makes it shine?', kind: 'conceptual',
    vars: { when: choice(['young', 'a star of 1 Sun that is 500,000 years old'], ['old', 'a star of 1 Sun that is 500 million years old']) },
    text: (T) => `Take ${T.when}. Where does its light come from?`,
    parts: [pick('a', 'the source', [
      ['fall', 'From its own shrinking', 'Gas that falls inward sets energy free. Half of it heats the star and half leaves as light.'],
      ['fuse', 'From the fusion of hydrogen in its core', 'The core has passed about 12 million K. Fusion pays the whole bill, and the star has stopped shrinking.'],
      ['burn', 'From burning gas, as in a flame', 'A flame needs oxygen, and would last only some thousand years.'],
      ['heat', 'From the heat its cloud had at the start', 'The cloud was at 10 K.'],
    ], ($) => ($.when === 'young' ? 'fall' : 'fuse'))],
    hints: ['A star of 1 Sun takes tens of millions of years to reach the main sequence.', 'Is the core hot enough for fusion yet?'],
    steps: ($) => [$.when === 'young' ? 'At half a million years it is still shrinking toward the main sequence. Its core is too cool for hydrogen to fuse.' : 'It has long been on the main sequence. The core is hot and dense, and hydrogen fuses.'],
  }),
  base('15', '6.3', 'shrink', {
    title: 'Lose heat, get hotter', kind: 'conceptual', level: 2,
    vars: { ask: choice(['in', 'What happens to the heat inside it?'], ['stop', 'What ends the shrinking?']) },
    text: (T) => `A young star gives off light and has no fusion yet. ${T.ask}`,
    parts: [pick('a', 'the answer', [
      ['up', 'It gets hotter. It shrinks, and the fall sets free twice what it loses', 'Half of the energy of the fall leaves as light. The other half stays as heat.'],
      ['core', 'Its core gets hot enough for hydrogen to fuse, and that makes up for the light', 'Then nothing is missing, so nothing has to shrink.'],
      ['down', 'It cools, as a stone does', 'A stone holds its shape. A ball of gas that loses heat is squeezed by its own weight.'],
      ['solid', 'It gets so dense that it turns solid', 'A star on the main sequence is gas all through.'],
    ], ($) => ($.ask === 'in' ? 'up' : 'core'))],
    hints: ['Gas that loses heat pushes less. What does gravity do then?', 'What is the one source that can replace the light it loses?'],
    steps: ($) => [$.ask === 'in' ? 'It loses heat, shrinks, and ends up hotter than before. This is how gravity lights a star.' : 'At about 12 million K fusion gives back as much as the surface loses. The star has reached the main sequence.'],
  }),
  base('16', '6.4', 'census', {
    title: 'Count a young cluster', level: 2,
    vars: { m: choice([5, '5'], [8, '8']), N: choice([500, '500'], [2000, '2,000'], [10000, '10,000']) },
    text: (T) => `A new cluster has ${T.N} stars heavier than 1 Sun. The number of stars heavier than m goes as m to the power −1.35. How many are heavier than ${T.m} Suns? For each of these, how many stars lie between 1 and ${T.m} Suns?`,
    parts: [
      ask('n', 'heavier ones', 'stars', ($) => $.N * above($.m), [[($) => $.N / $.m, 'The power is −1.35, not −1.'], [($) => $.N * $.m ** -2.35, 'The power 2.35 is for the number near one mass. For all above it, use 1.35.']]),
      ask('k', 'lighter ones for each', 'stars', ($) => 1 / above($.m) - 1, [[($) => 1 / above($.m), 'That counts the heavy one too. Take away 1.']]),
    ],
    hints: ['Raise m to −1.35 and multiply by the number above 1 Sun.', 'Take the heavy ones away from the whole, then divide by them.'],
    steps: ($) => [String.raw`$${$.m}^{-1.35}=${n3(above($.m))}$`, String.raw`$${$.N}\times${n3(above($.m))}=${n3($.N * above($.m))}$ stars`, String.raw`$(1-${n3(above($.m))})/${n3(above($.m))}=${n3(1 / above($.m) - 1)}$`],
    second: ($) => { const f = aboveBySum($.m); return { n: $.N * f, k: (1 - f) / f }; },
    slack: 0.01,
  }),
  base('17', '6.4', 'census', {
    title: 'Who gives the light, who has the mass?', level: 2,
    vars: { M: choice([10, '10'], [15, '15'], [20, '20']), n: choice([150, '150'], [300, '300']) },
    text: (T) => `A cluster holds one star of ${T.M} Suns and ${T.n} stars of 0.5 Suns. Light goes as mass to the power 3.5. What percentage of the mass is in the heavy star? What percentage of the light does it give?`,
    parts: [
      ask('m', 'share of the mass', '%', ($) => (100 * $.M) / ($.M + 0.5 * $.n), [[($) => 100 / (1 + $.n), 'That is its share of the number of stars.'], [($) => (100 * $.M) / (0.5 * $.n), 'Divide by the mass of all the stars, the heavy one too.']]),
      ask('l', 'share of the light', '%', ($) => (100 * $.M ** 3.5) / ($.M ** 3.5 + $.n * 0.5 ** 3.5), [[($) => (100 * $.n * 0.5 ** 3.5) / ($.M ** 3.5 + $.n * 0.5 ** 3.5), 'That is the share of the small stars.']], 0.01),
    ],
    hints: ['Add up all the mass, then divide.', 'Work out the light of one heavy star and of all the small ones.'],
    steps: ($) => { const a = $.M ** 3.5; const b = $.n * 0.5 ** 3.5; return [String.raw`$\frac{${$.M}}{${$.M + 0.5 * $.n}}$ is ${say((100 * $.M) / ($.M + 0.5 * $.n))}%`, String.raw`Light: $${$.M}^{3.5}=${n3(a)}$ Suns against $${$.n}\times0.5^{3.5}=${n3(b)}$`, String.raw`$\frac{${n3(a)}}{${n3(a + b)}}$ is ${say((100 * a) / (a + b))}%`, 'We see the few heavy stars. The mass is in the many small ones.']; },
    second: ($) => { let m = $.M; let l = Math.exp(3.5 * Math.log($.M)); const big = l; for (let i = 0; i < $.n; i++) { m += 0.5; l += 1 / sqrt(128); } return { m: (100 * $.M) / m, l: (100 * big) / l }; },
  }),
  base('18', '6.4', 'census', {
    title: 'Too small to be a star', kind: 'conceptual', level: 2,
    vars: { M: choice([0.04, '0.04 Suns'], [0.02, '0.02 Suns']), ask: choice(['why', 'Why does it never become a star?'], ['later', 'What becomes of it?']) },
    text: (T) => `A ball of gas of ${T.M} shrinks. ${T.ask}`,
    parts: [pick('a', 'the answer', [
      ['stiff', 'It gets so dense that a pressure that needs no heat stops it, before the core is hot enough to fuse hydrogen', 'This is the same pressure that holds up white dwarfs. It stops the shrinking, and so the heating.'],
      ['fade', 'It glows from its fall for a while, then cools and fades for ever', 'This is a brown dwarf. With no fusion of hydrogen, nothing replaces the heat it loses.'],
      ['hole', 'It falls in to a black hole', 'Gravity in so small a mass is far too weak.'],
      ['fuel', 'It has no hydrogen', 'It is made of the same gas as any star, mostly hydrogen.'],
    ], ($) => ($.ask === 'why' ? 'stiff' : 'fade'))],
    hints: ['To get hotter, it must go on shrinking. What could stop it?', 'Hydrogen fusion needs about 0.075 Suns of mass.'],
    steps: ($) => [$.ask === 'why' ? 'Below about 0.075 Suns the gas becomes stiff before the core is hot enough.' : 'It cools slowly and fades, from red to infrared. It is called a brown dwarf.'],
  }),
  base('19', '6.4', 'census', {
    title: 'Too heavy to hold together', level: 3,
    vars: { M: choice([10, '10'], [20, '20'], [40, '40']) },
    text: (T) => `Light pushes on gas. A star can hold its gas only while it gives less than 38,000 Suns of light for each Sun of mass. Its light is mass to the power 3.5. How many times below that limit is a star of ${T.M} Suns? At what mass, in Suns, would a star reach the limit by this rule?`,
    parts: [
      ask('k', 'below the limit by a factor of', '', ($) => 38000 / $.M ** 2.5, [[($) => 38000 / $.M ** 3.5, 'The limit is for each Sun of mass. Divide the light by the mass first.'], [($) => $.M ** 2.5 / 38000, 'Turn it over.']], 0.03),
      ask('m', 'mass at the limit', 'Suns', () => 38000 ** 0.4, [[() => 38000 ** (1 / 3.5), 'Light over mass goes as the power 2.5.'], [() => sqrt(38000), 'Light over mass goes as the power 2.5, not 2.']], 0.03),
    ],
    hints: ['Light for each Sun of mass goes as the mass to the power 2.5.', 'Set that equal to 38,000 and take the power 1/2.5.'],
    steps: ($) => [String.raw`$${$.M}^{2.5}=${n3($.M ** 2.5)}$ Suns of light for each Sun of mass`, String.raw`$38000/${n3($.M ** 2.5)}=${n3(38000 / $.M ** 2.5)}$`, String.raw`$38000^{1/2.5}=${n3(38000 ** 0.4)}$ Suns`, 'For the heaviest stars light grows more slowly than this rule, so some reach 100 Suns and more. They lose gas in a fierce wind.'],
    second: ($) => { let [lo, hi] = [1, 1000]; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (m ** 3.5 < 38000 * m) lo = m; else hi = m; } return { k: (38000 * $.M) / Math.exp(3.5 * Math.log($.M)), m: lo }; },
  }),
];
