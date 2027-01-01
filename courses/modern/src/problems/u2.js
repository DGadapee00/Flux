/** Unit 3 bank: light as particles. `second` finds each number another way, most often in SI from the start. */
import { CL, H, HC, KB, LC, MEC2, QE, SIGMA, WIEN, compton } from '@flux/subjects/physics/modern-light.js';
import { METALS } from '../labs/photoelectric.js';
import { bank, choice, n3, pick, range, val } from './kit.js';
import * as P from './printed.js';

const { list, q } = bank('u2');
export const U2 = list;
const { sqrt, cos, sin, PI, atan2, log10 } = Math;
const J = (nm) => (H * CL) / (nm * 1e-9) / QE;
const metal = (...names) => choice(...names.map((m) => [m, m]));

q('5', '3.1', 'blackbody', 1, {
  title: 'Temperature from a color', varies: 'what glows',
  vars: { what: choice(['star', 'A star'], ['oven', 'The wall of a furnace'], ['wire', 'A hot wire']), um: range(0.4, 2.4, 0.05, 'µm') },
  // A star is hotter than 2400 K, tungsten melts at 3700 K, and a furnace stays below 2000 K.
  valid: ($) => ({ star: $.um <= 1.15, oven: $.um >= 1.45, wire: $.um >= 0.85 })[$.what],
  text: (T) => `${T.what} glows like a black body, and its light is strongest at ${T.um} µm. Find its temperature, and the power that leaves each square metre. Use 2898 µm K for the peak rule and σ = 5.67 × 10⁻⁸ W/(m² K⁴).`,
  parts: [
    val('value', 'temperature', 'K', ($) => P.WIEN / $.um, [[($) => P.WIEN * $.um, 'Peak times temperature is fixed, so divide.']]),
    val('p', 'power from each m²', 'W/m²', ($) => P.SIGMA * (P.WIEN / $.um) ** 4, [[($) => P.SIGMA * (P.WIEN / $.um), 'The temperature goes in to the fourth power.'], [($) => P.SIGMA * (P.WIEN / $.um - 273) ** 4, 'Keep kelvin. Do not turn it into Celsius.']], { tol: 0.03 }),
  ],
  hints: ['λ(peak) T = 2898 µm K.', 'Then P/A = σT⁴, with T in kelvin.'],
  steps: ($) => { const T = P.WIEN / $.um; return [String.raw`$T = 2898/${$.um} = ${n3(T)}$ K`, String.raw`$P/A = 5.67\times10^{-8}\times(${n3(T)})^4 = ${n3(P.SIGMA * T ** 4)}$ W/m²`]; },
  second: ($) => { let [a, b] = [1, 12]; for (let i = 0; i < 80; i++) { const x = (a + b) / 2; if (5 * (1 - Math.exp(-x)) > x) a = x; else b = x; } const T = (H * CL) / (KB * a * $.um * 1e-6); return { value: T, p: (2 * PI ** 5 * (KB * T) ** 4) / (15 * H ** 3 * CL ** 2) }; },
  cases: [['a peak at 1 µm', { what: 'wire', um: 1 }, { value: 2898, p: 4.0e6 }]],
});
q('1.energy', '3.2', 'photon', 1, {
  title: 'Energy of one photon', lab: 'photoelectric', varies: 'the source',
  vars: { src: choice(['led', 'A light-emitting diode'], ['las', 'A laser'], ['lamp', 'A lamp with a color filter']), nm: range(250, 700, 10, 'nm') },
  text: (T) => `${T.src} gives light of ${T.nm} nm. What is the energy of one photon, in eV? Use hc = 1240 eV nm.`,
  parts: [val('value', 'photon energy', 'eV', ($) => P.HC / $.nm, [[($) => $.nm / P.HC, 'Divide 1240 by the wavelength, and not the other way.'], [($) => (1000 * P.HC) / $.nm, 'With 1240 the wavelength goes in as nm.']])],
  hints: ['E = hf, and f = c/λ.', 'So E = hc/λ.'],
  steps: ($) => [String.raw`$E = 1240/${$.nm} = ${n3(P.HC / $.nm)}$ eV`],
  second: ($) => ({ value: J($.nm) }),
  sim: { scenario: 'base', setup(s, $) { s.nm = $.nm; }, read: (x) => ({ value: x.E }) },
  cases: [['a 620 nm diode', { src: 'led', nm: 620 }, { value: 2 }]],
});
q('2.kinetic', '3.2', 'photoelectric', 1, {
  title: 'The fastest electrons', lab: 'photoelectric', varies: 'the metal',
  vars: { m: metal('cesium', 'potassium', 'sodium'), nm: range(220, 410, 10, 'nm') },
  derive: ($) => ({ phi: METALS[$.m] }),
  text: (T, $) => `Light of ${T.nm} nm falls on a clean plate of ${T.m}. Its work function is ${$.phi} eV. What is the largest kinetic energy of the electrons that leave? Use hc = 1240 eV nm.`,
  parts: [val('value', 'largest kinetic energy', 'eV', ($) => P.HC / $.nm - $.phi, [[($) => P.HC / $.nm, 'That is the photon’s energy. The metal keeps its share.'], [($) => P.HC / $.nm + $.phi, 'Leaving costs energy. Take the work function away.']])],
  hints: ['One photon gives all its energy to one electron.', 'The electron pays φ to get out.'],
  steps: ($) => [String.raw`$hf = 1240/${$.nm} = ${n3(P.HC / $.nm)}$ eV`, String.raw`$K = ${n3(P.HC / $.nm)}-${$.phi} = ${n3(P.HC / $.nm - $.phi)}$ eV`],
  second: ($) => ({ value: (H * (CL / ($.nm * 1e-9) - ($.phi * QE) / H)) / QE }),
  sim: { scenario: 'base', setup(s, $) { s.metal = $.m; s.nm = $.nm; }, read: (x) => ({ value: x.K }) },
  cases: [['310 nm on sodium', { m: 'sodium', nm: 310 }, { value: 1.25 }]],
});
q('3.stopping', '3.2', 'photoelectric', 2, {
  title: 'Holding the electrons back', lab: 'photoelectric', varies: 'the metal',
  vars: { m: metal('cesium', 'potassium', 'calcium'), nm: range(210, 400, 10, 'nm') },
  derive: ($) => ({ phi: METALS[$.m] }),
  text: (T, $) => `A photocell has a plate of ${T.m}, with a work function of ${$.phi} eV. Light of ${T.nm} nm falls on it. How many volts must the collector be below the plate to stop the current? How fast are the fastest electrons as they leave? Use hc = 1240 eV nm, mc² = 511,000 eV and c = 2.998 × 10⁸ m/s.`,
  parts: [
    val('value', 'stopping voltage', 'V', ($) => P.HC / $.nm - $.phi, [[($) => P.HC / $.nm, 'Take the work function away first.']]),
    val('v', 'speed of the fastest', 'm/s', ($) => sqrt((2 * (P.HC / $.nm - $.phi)) / P.MEC2) * P.CL, [[($) => sqrt((2 * P.HC) / $.nm / P.MEC2) * P.CL, 'Use what the electron has left outside, not the whole photon.'], [($) => sqrt((P.HC / $.nm - $.phi) / P.MEC2) * P.CL, 'K = ½mv², so v² = 2K/m.']]),
  ],
  hints: ['An electron that climbs 1 V loses 1 eV.', 'For the speed: v/c = √(2K/mc²). These electrons are slow enough for Newton.'],
  steps: ($) => { const K = P.HC / $.nm - $.phi; return [String.raw`$K = 1240/${$.nm}-${$.phi} = ${n3(K)}$ eV, so ${n3(K)} V stops them.`, String.raw`$v = c\sqrt{2\times${n3(K)}/511{,}000} = ${n3(sqrt((2 * K) / P.MEC2) * P.CL)}$ m/s`]; },
  second: ($) => { const k = H * (CL / ($.nm * 1e-9)) - $.phi * QE; return { value: k / QE, v: sqrt((2 * k) / 9.1093837139e-31) }; },
  sim: { scenario: 'base', setup(s, $) { s.metal = $.m; s.nm = $.nm; }, read: (x) => ({ value: x.stop, v: x.speed }) },
  cases: [['248 nm on cesium', { m: 'cesium', nm: 250 }, { value: 3.01, v: 1.029e6 }]],
});
q('concept', '3.2', 'photoelectric', 1, {
  title: 'Brighter, same color', kind: 'conceptual', varies: 'how the light grows',
  vars: { how: choice(['two', 'You switch on a second lamp of the same color'], ['near', 'You move the lamp closer, so that the spot is four times as bright'], ['lens', 'You gather more of the lamp’s light with a lens']) },
  text: (T) => `Light already frees electrons from a plate. ${T.how}. What changes?`,
  parts: [pick('choice', 'the change', [
    ['more', 'More electrons leave each second, and the fastest is as fast as before', 'More light of the same color is more photons, each with the same energy.'],
    ['fast', 'The same number leave, but faster', 'A wave would shake harder. A photon has an energy set by its color alone.'],
    ['both', 'More leave, and they are faster', 'More do leave. Their largest energy is hf − φ, and neither part has changed.'],
    ['none', 'Nothing. Only color matters', 'Color decides whether an electron can leave, and how fast. The count depends on how many photons arrive.'],
  ], 'more')],
  hints: ['What does “brighter” mean for a stream of photons?', 'Has hf changed? Has φ?'],
  steps: () => [String.raw`The fastest electron has $K = hf-\phi$. Neither depends on brightness.`, 'The number of photons each second is the power over hf. That grows.'],
  cases: [['a second lamp', { how: 'two' }, { choice: 'more' }]],
});
q('6', '3.1', 'blackbody', 2, {
  title: 'How much does it shed?', varies: 'who or what radiates',
  vars: { who: choice(['man', 'A person with bare skin at 306 K stands in a room at 293 K. The skin has'], ['pipe', 'A warm stove at 340 K stands in a room at 293 K. Its surface has']), A: range(1, 2, 0.1, 'm²') },
  derive: ($) => ({ T: $.who === 'man' ? 306 : 340 }),
  text: (T, $) => `${T.who} an area of ${T.A} m². Take both the surface and the room to be black bodies. What power does the surface send out? What is the net loss, with the room’s own glow counted? Use σ = 5.67 × 10⁻⁸ W/(m² K⁴).`,
  parts: [
    val('out', 'power sent out', 'W', ($) => P.SIGMA * $.A * $.T ** 4, [[($) => P.SIGMA * $.A * ($.T - 273.15) ** 4, 'Use kelvin.']]),
    val('net', 'net loss', 'W', ($) => P.SIGMA * $.A * ($.T ** 4 - 293 ** 4), [[($) => P.SIGMA * $.A * ($.T - 293) ** 4, 'Take the fourth powers first and then subtract.'], [($) => P.SIGMA * $.A * $.T ** 4, 'The walls glow too, and their light is taken in.']], { tol: 0.03 }),
  ],
  hints: ['P = σAT⁴.', 'The surface takes in σA(293)⁴ from the room.'],
  steps: ($) => [String.raw`Out: $5.67\times10^{-8}\times${$.A}\times${$.T}^4 = ${n3(P.SIGMA * $.A * $.T ** 4)}$ W`, String.raw`In: $5.67\times10^{-8}\times${$.A}\times293^4 = ${n3(P.SIGMA * $.A * 293 ** 4)}$ W`, String.raw`Net: $${n3(P.SIGMA * $.A * ($.T ** 4 - 293 ** 4))}$ W`],
  second: ($) => { const d = $.T - 293; const m = ($.T ** 2 + 293 ** 2) * ($.T + 293); const k = (2 * PI ** 5 * KB ** 4) / (15 * H ** 3 * CL ** 2); return { out: k * $.A * ($.T * $.T) ** 2, net: k * $.A * m * d }; },
  cases: [['a person with 1.8 m²', { who: 'man', A: 1.8 }, { out: 894.9, net: 142.7 }]],
});
q('7', '3.1', 'quanta', 2, {
  title: 'The missing ultraviolet', kind: 'conceptual', varies: 'the hot thing',
  vars: { what: choice(['kiln', 'a kiln at 1500 K'], ['lamp', 'a lamp filament at 2700 K']) },
  text: (T) => `Classical physics gives each way to vibrate the same share of heat, about kT. Short waves have very many ways to vibrate. So ${T.what} should pour out ultraviolet light. It does not. What did Planck’s rule change?`,
  parts: [pick('a', 'the change', [
    ['step', 'Light of frequency f is given out only in steps of hf, and for ultraviolet one step costs far more than kT', 'Heat seldom gathers that much in one place. So those vibrations mostly stay at zero.'],
    ['few', 'There are fewer ways to vibrate at short wavelengths', 'There are more. That was the trouble.'],
    ['abs', 'Ultraviolet is made, but the walls take it back in', 'At a steady temperature the walls give out what they take in. This cannot remove one color.'],
    ['speed', 'Ultraviolet light travels more slowly, so less of it gets out', 'All colors go at c in a vacuum.'],
  ], 'step')],
  hints: ['Compare hf with kT. At room temperature kT is 0.025 eV, and it grows with T.', 'What can you buy if the smallest coin is larger than all you have?'],
  steps: ($) => [`At 300 nm one photon costs 4.1 eV. Here kT is ${$.what === 'kiln' ? '0.13 eV, so that is some 30' : '0.23 eV, so that is some 18'} times what heat commonly offers.`, String.raw`The chance falls like $e^{-hf/kT}$, and it beats the growing number of ways.`],
  cases: [['a kiln', { what: 'kiln' }, { a: 'step' }]],
});
q('8', '3.1', 'blackbody', 1, {
  title: 'Two stars', kind: 'conceptual', varies: 'which is asked',
  vars: { ask: choice(['hot', 'Which one is hotter?'], ['out', 'Which one sends out more power from each square metre?']) },
  text: (T) => `One star looks orange and another looks blue-white. Both shine like black bodies. ${T.ask}`,
  parts: [pick('a', 'the star', [
    ['blue', 'The blue-white one', 'Its peak is at a shorter wavelength, so it is hotter. And a hotter surface sends out more, by T⁴.'],
    ['orange', 'The orange one', 'On a water tap red means hot. In starlight it means the cooler one.'],
    ['dist', 'It depends on how far away each one is', 'Distance changes how bright it looks. It does not change the color, and not what each square metre sends out.'],
    ['size', 'It depends on which is larger', 'Size counts for the whole power of a star. This asks about its surface.'],
  ], 'blue')],
  hints: ['Which color has the shorter wavelength?', 'λ(peak) T is the same for both.'],
  steps: () => ['Blue means a peak at short waves, which means a high temperature.', 'Power from each square metre is σT⁴, so the hotter one wins there as well.'],
  cases: [['which is hotter', { ask: 'hot' }, { a: 'blue' }]],
});
q('9', '3.1', 'blackbody', 3, {
  title: 'The size of a star you cannot see', varies: 'the star',
  vars: { s: choice(['a', 'A red giant', 3600], ['b', 'A blue star', 15000], ['c', 'A yellow giant', 5000]), L: range(100, 900, 50, 'Suns') },
  derive: ($) => ({ T: { a: 3600, b: 15000, c: 5000 }[$.s] }),
  text: (T, $) => `${T.s} gives out the power of ${T.L} Suns. The Sun gives 3.828 × 10²⁶ W. The star’s surface is at ${$.T} K. At what wavelength does it shine most? What is its radius, in units of the Sun’s, 6.957 × 10⁸ m? Use 2898 µm K and σ = 5.67 × 10⁻⁸ W/(m² K⁴).`,
  parts: [
    val('l', 'peak wavelength', 'nm', ($) => (1000 * P.WIEN) / $.T, [[($) => P.WIEN / $.T, 'That is in micrometres.']]),
    val('R', 'radius', 'Suns', ($) => sqrt(($.L * 3.828e26) / (4 * PI * P.SIGMA * $.T ** 4)) / 6.957e8, [[($) => ($.L * 3.828e26) / (4 * PI * P.SIGMA * $.T ** 4) / 6.957e8 ** 2, 'That is R². Take the root.'], [($) => sqrt(($.L * 3.828e26) / (PI * P.SIGMA * $.T ** 4)) / 6.957e8, 'A ball has a surface of 4πR², not πR².']], { tol: 0.03 }),
  ],
  hints: ['L = 4πR²σT⁴.', 'Solve for R, then divide by the Sun’s radius.'],
  steps: ($) => { const R = sqrt(($.L * 3.828e26) / (4 * PI * P.SIGMA * $.T ** 4)); return [String.raw`Peak: $2898/${$.T} = ${n3(P.WIEN / $.T)}$ µm`, String.raw`$R^2 = \frac{${$.L}\times3.828\times10^{26}}{4\pi\times5.67\times10^{-8}\times${$.T}^4} = ${n3(R * R)}$ m²`, String.raw`$R = ${n3(R)}$ m, or $${n3(R / 6.957e8)}$ times the Sun.`]; },
  // Scale from the Sun, whose own surface is at 5772 K.
  second: ($) => ({ l: 502.04 * (5772 / $.T), R: sqrt($.L) * (5772 / $.T) ** 2 }),
  cases: [['400 Suns at 3600 K', { s: 'a', L: 400 }, { l: 805, R: 51.4 }]],
});
q('10', '3.2', 'photoelectric', 3, {
  title: 'Measure Planck’s constant', varies: 'the two lamps',
  vars: { pair: choice(['m', 'the 436 nm and 365 nm lines of a mercury lamp', 436], ['l', 'two lasers of 405 nm and 266 nm', 405], ['n', 'two lamps of 410 nm and 310 nm', 410]), phi: range(1.9, 2.7, 0.05) },
  derive: ($) => { const [a, b] = { m: [436, 365], l: [405, 266], n: [410, 310] }[$.pair]; const r = (x) => Math.round(x * 1000) / 1000; return { a, b, Va: r(P.HC / a - $.phi), Vb: r(P.HC / b - $.phi) }; },
  text: (T, $) => `You shine ${T.pair} on a metal plate. The current stops at ${$.Va} V for the longer wave and at ${$.Vb} V for the shorter one. Find hc from these numbers alone, in eV nm. Then find the metal’s work function.`,
  parts: [
    val('hc', 'hc', 'eV nm', ($) => ($.Vb - $.Va) / (1 / $.b - 1 / $.a), [[($) => $.Va * $.a, 'That leaves out the work function. Use the difference between the two runs.'], [($) => ($.Vb - $.Va) * ($.a - $.b), 'Energy goes as 1/λ. Take the difference of the 1/λ.']]),
    val('phi', 'work function', 'eV', ($) => ($.Vb - $.Va) / (1 - $.b / $.a) - $.Vb, [[($) => $.Vb, 'That is the energy left over. The work function is what was paid.']], { tol: 0.03 }),
  ],
  hints: ['Write hc/λ = φ + eV for each run, and subtract. φ drops out.', 'Put hc back into either line to get φ.'],
  steps: ($) => { const k = ($.Vb - $.Va) / (1 / $.b - 1 / $.a); return [String.raw`$hc\left(\frac1{${$.b}}-\frac1{${$.a}}\right) = ${$.Vb}-${$.Va} = ${n3($.Vb - $.Va)}$ eV`, String.raw`$hc = ${n3(k)}$ eV nm`, String.raw`$\phi = ${n3(k)}/${$.a}-${$.Va} = ${n3(k / $.a - $.Va)}$ eV`, 'Millikan did this with great care in 1914. He did not believe in photons then, and his numbers supported them.']; },
  // A straight line through two points, in frequency.
  second: ($) => { const [f1, f2] = [CL / $.a, CL / $.b]; const h = ($.Vb - $.Va) / (f2 - f1); return { hc: h * CL, phi: h * f1 - $.Va }; },
  cases: [['405 and 266 nm with φ = 2', { pair: 'l', phi: 2 }, { hc: 1240, phi: 2 }]],
});
q('11', '3.2', 'photon', 2, {
  title: 'Count the photons', lab: 'photoelectric', varies: 'the metal',
  vars: { m: metal('cesium', 'potassium'), nm: range(300, 480, 20, 'nm'), mW: range(0.5, 5, 0.5, 'mW') },
  text: (T) => `A beam of ${T.mW} mW at ${T.nm} nm falls on a ${T.m} plate. One photon in a thousand frees an electron that reaches the collector. How many photons arrive each second? What current flows, in µA? Use hc = 1240 eV nm and 1 eV = 1.602 × 10⁻¹⁹ J.`,
  parts: [
    val('n', 'photons each second', '', ($) => ($.mW * 1e-3 * $.nm) / (P.HC * P.QE), [[($) => ($.mW * $.nm) / (P.HC * P.QE), 'The power is in milliwatts.'], [($) => ($.mW * 1e-3 * $.nm) / P.HC, 'Turn eV into joules.']]),
    val('I', 'current', 'µA', ($) => (1e6 * $.mW * 1e-6 * $.nm) / P.HC, [[($) => (1e6 * $.mW * 1e-3 * $.nm) / P.HC, 'Only one photon in a thousand counts.']]),
  ],
  hints: ['Photons each second = power over the energy of one.', 'Current is electrons each second times 1.602 × 10⁻¹⁹ C.'],
  steps: ($) => { const E = P.HC / $.nm; const n = ($.mW * 1e-3) / (E * P.QE); return [String.raw`One photon: $1240/${$.nm} = ${n3(E)}$ eV $= ${n3(E * P.QE)}$ J`, String.raw`$\frac{${n3($.mW * 1e-3)}}{${n3(E * P.QE)}} = ${n3(n)}$ each second`, String.raw`$I = ${n3(n / 1000)}\times1.602\times10^{-19} = ${n3((n / 1000) * P.QE)}$ A`]; },
  second: ($) => { const n = ($.mW * 1e-3) / (H * (CL / ($.nm * 1e-9))); return { n, I: n * QE * 1e3 }; },
  sim: { scenario: 'base', setup(s, $) { s.metal = $.m; s.nm = $.nm; s.mW = $.mW; s.V = 0; }, read: (x) => ({ n: x.rate, I: x.uA }) },
  cases: [['1 mW at 400 nm', { m: 'potassium', nm: 400, mW: 1 }, { n: 2.013e15, I: 0.3226 }]],
});
q('12', '3.2', 'photoelectric', 1, {
  title: 'Strong red, weak ultraviolet', kind: 'conceptual', varies: 'the lamps',
  vars: { a: choice(['heat', 'A powerful red heat lamp'], ['las', 'A strong red laser']), b: choice(['uv', 'a weak ultraviolet lamp'], ['arc', 'the faint ultraviolet light of a distant spark']) },
  text: (T) => `${T.a} shines on a zinc plate for an hour and frees no electrons. Then ${T.b} shines on it, and electrons leave at once. How can that be?`,
  parts: [pick('a', 'the reason', [
    ['one', 'An electron gets its energy from one photon, and a red photon has too little', 'A red photon has under 2 eV, and zinc asks about 4 eV. The energy of many photons does not add up on one electron.'],
    ['time', 'The red light needed more time to warm the electrons', 'In an hour it brings far more energy than the weak lamp. Time is not what is missing.'],
    ['refl', 'The plate reflects all red light', 'It reflects much of it, and not all. What goes in still frees nothing.'],
    ['amp', 'Ultraviolet waves are taller, so they shake harder', 'Height goes with brightness, and here the ultraviolet is the weak one.'],
  ], 'one')],
  hints: ['How much energy does one photon of each color have?', 'Can an electron save up?'],
  steps: () => ['Red light at 650 nm: 1240/650 = 1.9 eV. Below the work function, whatever the brightness.', 'Ultraviolet at 250 nm: 5 eV. One photon is enough.'],
  cases: [['a heat lamp', { a: 'heat', b: 'uv' }, { a: 'one' }]],
});
q('13', '3.2', 'photoelectric', 2, {
  title: 'Will this cell see it?', varies: 'the metal and the light',
  vars: { m: metal('cesium', 'potassium', 'calcium', 'tungsten'), l: choice([589, 'the yellow light of a street lamp, 589 nm'], [450, 'the light of a blue diode, 450 nm'], [254, 'the light of a germ-killing lamp, 254 nm']) },
  derive: ($) => ({ phi: METALS[$.m] }),
  text: (T, $) => `A light detector has a plate of ${T.m}, with a work function of ${$.phi} eV. What is the longest wavelength that frees electrons? Does ${T.l}, free any? Use hc = 1240 eV nm.`,
  parts: [
    val('edge', 'longest wavelength', 'nm', ($) => P.HC / $.phi, [[($) => P.HC * $.phi, 'Divide 1240 by the work function.'], [($) => $.phi / P.HC, 'Turn the fraction over.']]),
    pick('on', 'does it work?', [
      ['yes', 'Yes', 'Its wavelength is below the limit, so each photon has more than φ.'],
      ['no', 'No', 'Its wavelength is above the limit, so each photon has less than φ.'],
    ], ($) => (P.HC / $.l > $.phi ? 'yes' : 'no')),
  ],
  hints: ['At the limit the photon has φ and nothing more.', 'Shorter waves than the limit work. Longer ones do not.'],
  steps: ($) => [String.raw`$\lambda_0 = 1240/${$.phi} = ${n3(P.HC / $.phi)}$ nm`, `The light is at ${$.l} nm, which is ${P.HC / $.l > $.phi ? 'shorter. It works.' : 'longer. It does not work.'}`],
  second: ($) => ({ edge: (CL / (($.phi * QE) / H)) * 1e9 }),
  cases: [['cesium and yellow light', { m: 'cesium', l: 589 }, { edge: 635.8, on: 'yes' }]],
});
q('14', '3.3', 'compton', 1, {
  title: 'After the bounce', lab: 'compton', varies: 'the target',
  vars: { t: choice(['c', 'a block of carbon'], ['w', 'a tank of water'], ['p', 'a sheet of plastic']), keV: range(20, 120, 5, 'keV'), deg: range(40, 175, 5, 'degrees') },
  text: (T) => `X-ray photons of ${T.keV} keV strike ${T.t}. Some bounce off electrons. A detector sits at ${T.deg} degrees from the beam. Find the wavelength of the photons before and after, and their energy after. Use hc = 1240 keV pm and h/mc = 2.426 pm.`,
  parts: [
    val('l0', 'wavelength before', 'pm', ($) => P.HC / $.keV, [[($) => $.keV / P.HC, 'Divide 1240 by the energy.']]),
    val('l1', 'wavelength after', 'pm', ($) => P.HC / $.keV + P.LC * (1 - cos(($.deg * PI) / 180)), [[($) => P.HC / $.keV + P.LC, 'Multiply 2.426 by 1 − cos θ.'], [($) => P.HC / $.keV - P.LC * (1 - cos(($.deg * PI) / 180)), 'The photon loses energy, so its wave gets longer.']], { tol: 0.005 }),
    val('E', 'energy after', 'keV', ($) => compton($).E1, [[($) => $.keV, 'It gave some of its energy to the electron.']], { tol: 0.005 }),
  ],
  hints: ['Turn energy into wavelength first. 1 keV pm is the same as 1 eV nm.', 'λ′ = λ + 2.426 pm × (1 − cos θ). For an angle above 90° the cosine is below zero.'],
  steps: ($) => { const d = P.LC * (1 - cos(($.deg * PI) / 180)); return [String.raw`$\lambda = 1240/${$.keV} = ${n3(P.HC / $.keV)}$ pm`, String.raw`Shift: $2.426\,(1-\cos ${$.deg}^\circ) = ${n3(d)}$ pm`, String.raw`$\lambda' = ${n3(P.HC / $.keV + d)}$ pm, so $E' = 1240/${n3(P.HC / $.keV + d)} = ${n3(compton($).E1)}$ keV`]; },
  // Straight from energy and momentum.
  second: ($) => { const m = MEC2 / 1000; const E = ($.keV * m) / (m + $.keV * (1 - cos(($.deg * PI) / 180))); return { l0: (H * CL) / ($.keV * 1e3 * QE) * 1e12, l1: HC / E, E }; },
  sim: { scenario: 'moly', setup(s, $) { s.logE = log10($.keV); s.deg = $.deg; }, read: (x) => ({ l0: x.pm, l1: x.pm1, E: x.E1 }) },
  cases: [['50 keV at 90 degrees', { t: 'c', keV: 50, deg: 90 }, { l0: 24.8, l1: 27.22, E: 45.54 }]],
});
q('15', '3.3', 'compton', 3, {
  title: 'Where does the electron go?', varies: 'the source',
  vars: { src: choice(['cs', 'Gamma rays of 662 keV from cesium-137', 662], ['x', 'Photons of 300 keV from an X-ray machine', 300], ['co', 'Gamma rays of 1253 keV, near those of cobalt-60,', 1253]), deg: range(30, 150, 10, 'degrees') },
  derive: ($) => ({ keV: { cs: 662, x: 300, co: 1253 }[$.src] }),
  text: (T) => `${T.src} strike electrons at rest. One photon leaves at ${T.deg} degrees from the beam. Find its energy, the energy of the electron, and the angle between the beam and the electron’s path. Use mc² = 511 keV.`,
  parts: [
    val('E', 'photon’s energy after', 'keV', ($) => compton($).E1, [[($) => $.keV / (1 + (511 / $.keV) * (1 - cos(($.deg * PI) / 180))), 'The ratio is E/mc², not mc²/E.']]),
    val('K', 'electron’s kinetic energy', 'keV', ($) => compton($).K, [[($) => compton($).E1, 'That is the photon. The electron has what is missing.']]),
    val('a', 'electron’s angle', 'degrees', ($) => compton($).phi, [[($) => 90 - $.deg / 2, 'That is the limit for a photon of low energy. Use the momenta.'], [($) => $.deg, 'The two angles are not equal.']], { tol: 0.03 }),
  ],
  hints: ['E′ = E / [1 + (E/mc²)(1 − cos θ)].', 'A photon’s momentum is E/c. Across the beam the two must cancel. Along it they add up to E/c.'],
  steps: ($) => { const r = compton($); const a = ($.deg * PI) / 180; return [String.raw`$E' = \frac{${$.keV}}{1+\frac{${$.keV}}{511}(1-\cos${$.deg}^\circ)} = ${n3(r.E1)}$ keV`, String.raw`$K = ${$.keV}-${n3(r.E1)} = ${n3(r.K)}$ keV`, String.raw`Across: $${n3(r.E1)}\sin${$.deg}^\circ = ${n3(r.E1 * sin(a))}$. Along: $${$.keV}-${n3(r.E1)}\cos${$.deg}^\circ = ${n3($.keV - r.E1 * cos(a))}$.`, String.raw`$\tan\varphi = ${n3((r.E1 * sin(a)) / ($.keV - r.E1 * cos(a)))}$, so $\varphi = ${n3(r.phi)}^\circ$`]; },
  // cot φ = (1 + E/mc²) tan(θ/2), and K from the wavelength shift.
  second: ($) => { const k = ($.keV * 1000) / MEC2; const a = ($.deg * PI) / 180; const E = HC / (HC / $.keV + LC * 2 * sin(a / 2) ** 2); return { E, K: $.keV - E, a: (atan2(1, (1 + k) * Math.tan(a / 2)) * 180) / PI }; },
  cases: [['cesium at 60 degrees', { src: 'cs', deg: 60 }, { E: 401.8, K: 260.2, a: 37.04 }]],
});
q('16', '3.3', 'compton', 1, {
  title: 'Why not with a flashlight?', kind: 'conceptual', varies: 'the light',
  vars: { l: choice(['gr', 'green light'], ['ir', 'infrared light'], ['rad', 'radio waves']) },
  text: (T) => `Compton saw the wavelength of X-rays grow as they bounced off electrons. Why does nobody see this happen to ${T.l}?`,
  parts: [pick('a', 'the reason', [
    ['tiny', 'The shift is the same few picometres, and that is nothing beside the wavelength', 'Green light has 500,000 pm. A change of 2 or 5 cannot be seen.'],
    ['zero', 'Only X-rays are made of photons', 'All light is. The photons of long waves have little energy, so the effect of each is small.'],
    ['elec', 'This light does not meet electrons', 'It does. Electrons are what scatters it.'],
    ['neg', 'For long waves the shift goes the other way', 'The shift does not depend on the wavelength at all. It is never below zero for an electron at rest.'],
  ], 'tiny')],
  hints: ['What is the largest shift, and does it depend on λ?', 'Compare 4.85 pm with the wavelength.'],
  steps: () => [String.raw`The largest shift is $2\times2.426 = 4.85$ pm.`, 'For a wave of 20 pm that is a quarter. For green light it is one part in 100,000.'],
  cases: [['green light', { l: 'gr' }, { a: 'tiny' }]],
});
q('17', '3.3', 'compton', 2, {
  title: 'The line that did not move', kind: 'conceptual', varies: 'the target',
  vars: { t: choice(['c', 'graphite'], ['al', 'aluminum']) },
  text: (T) => `At each angle, X-rays from ${T.t} show two lines. One has the shift of Compton’s formula. The other has no shift that he could see. Where does the second line come from?`,
  parts: [pick('a', 'its origin', [
    ['whole', 'Photons that bounced off an electron held so tightly that the whole atom took the blow', 'Put the atom’s mass in place of the electron’s. It is over 20,000 times larger, so the shift is that much smaller.'],
    ['miss', 'Photons that missed the target', 'Those go straight on. They would not show up at an angle.'],
    ['twice', 'Photons that bounced twice', 'A second bounce would add a second shift.'],
    ['wave', 'The part of the beam that acts as a wave', 'All of the beam is one thing. It does not split into a wave part and a particle part.'],
  ], 'whole')],
  hints: ['The shift is h/mc times (1 − cos θ). Which mass is m?', 'What if the electron cannot leave its atom?'],
  steps: () => ['If the electron stays bound, the thing that recoils is the whole atom.', String.raw`For carbon, $m$ is about 22,000 times that of an electron. The shift is near $10^{-4}$ pm.`],
  cases: [['graphite', { t: 'c' }, { a: 'whole' }]],
});
q('18', '3.4', 'xray', 1, {
  title: 'The edge of an X-ray spectrum', varies: 'the use',
  vars: { u: choice(['d', 'A dentist’s'], ['c', 'A hospital’s'], ['x', 'A crystal laboratory’s']), kV: range(30, 120, 5, 'kV'), I: range(2, 20, 1, 'mA') },
  text: (T) => `${T.u} X-ray tube runs at ${T.kV} kV with a current of ${T.I} mA. What is the shortest wavelength it gives? About 1% of the power becomes X-rays. How many watts of heat must the target get rid of? Use hc = 1240 keV pm.`,
  parts: [
    val('l', 'shortest wavelength', 'pm', ($) => P.HC / $.kV, [[($) => (P.HC * $.kV) / 1000, 'Divide. More voltage gives shorter waves.']]),
    val('h', 'heat in the target', 'W', ($) => 0.99 * $.kV * $.I, [[($) => 0.01 * $.kV * $.I, 'That is the X-ray power. The rest is heat.']]),
  ],
  hints: ['The best an electron can do is to give all its energy to one photon.', 'Electric power is voltage times current. 1 kV times 1 mA is 1 W.'],
  steps: ($) => [String.raw`$\lambda = 1240/${$.kV} = ${n3(P.HC / $.kV)}$ pm`, String.raw`$P = ${$.kV}\times${$.I} = ${$.kV * $.I}$ W, and 99% of it is $${n3(0.99 * $.kV * $.I)}$ W`],
  second: ($) => ({ l: ((H * CL) / (QE * $.kV * 1e3)) * 1e12, h: ($.kV * 1e3 * $.I * 1e-3) * (1 - 0.01) }),
  cases: [['62 kV, near enough, at 10 mA', { u: 'd', kV: 60, I: 10 }, { l: 20.67, h: 594 }]],
});
q('19', '3.4', 'pairs', 2, {
  title: 'Light into matter, and back', varies: 'the source',
  vars: { w: choice(['lead', 'a lead plate'], ['gas', 'the heavy gas of a detector']), M: range(1.5, 8, 0.1, 'MeV') },
  text: (T) => `A gamma ray of ${T.M} MeV passes close to a nucleus in ${T.w} and turns into an electron and a positron. Each has a rest energy of 0.511 MeV. How much kinetic energy do the two share? Suppose that they share it equally. How fast does each go, as a share of c?`,
  parts: [
    val('K', 'kinetic energy to share', 'MeV', ($) => $.M - (2 * P.MEC2) / 1e6, [[($) => $.M - P.MEC2 / 1e6, 'Two particles are made. Pay for both.']]),
    val('v', 'speed of each', 'c', ($) => sqrt(1 - (1.022 / $.M) ** 2), [[($) => sqrt(($.M - 1.022) / 0.511), 'That is Newton’s rule. At this energy use γ.'], [($) => 1 - (1.022 / $.M) ** 2, 'That is β². Take the root.']], { tol: 0.01 }),
  ],
  hints: ['First pay the rest energy of two particles.', 'Each has half of the photon’s energy in all. Unit 2: γ is the total energy over mc², and β = √(1 − 1/γ²).'],
  steps: ($) => [String.raw`$K = ${n3($.M)}-1.022 = ${n3($.M - 1.022)}$ MeV`, String.raw`Each has $${n3($.M)}/2 = ${n3($.M / 2)}$ MeV in all, so $\gamma = ${n3($.M / 2)}/0.511 = ${n3($.M / 1.022)}$`, String.raw`$\beta = \sqrt{1-1/${n3($.M / 1.022)}^2} = ${n3(sqrt(1 - (1.022 / $.M) ** 2))}$`, 'When the positron has stopped, it meets an electron. The two vanish and leave two photons of 511 keV.'],
  second: ($) => ({ K: $.M - 2 * 9.1093837139e-31 * CL ** 2 / QE / 1e6, v: Math.tanh(Math.acosh(($.M * 1e6) / (2 * MEC2))) }),
  cases: [['3 MeV in lead', { w: 'lead', M: 3 }, { K: 1.978, v: 0.9402 }]],
});
q('20', '3.3', 'photon', 3, {
  title: 'The push of a laser', varies: 'the target',
  vars: { t: choice(['m', 'a perfect mirror', 2], ['b', 'a perfectly black card', 1]), P: range(1, 20, 1, 'W'), nm: range(450, 650, 50, 'nm') },
  derive: ($) => ({ k: $.t === 'm' ? 2 : 1 }),
  text: (T) => `A ${T.P} W laser at ${T.nm} nm shines straight on ${T.t}. Find the momentum of one photon and the number of photons each second. Then find the force on the target. Use h = 6.626 × 10⁻³⁴ J s and c = 2.998 × 10⁸ m/s.`.replace('A 8 W', 'An 8 W').replace('A 11 W', 'An 11 W').replace('A 18 W', 'An 18 W'),
  parts: [
    val('p', 'momentum of one photon', 'kg m/s', ($) => P.H / ($.nm * 1e-9), [[($) => P.H * $.nm * 1e-9, 'p = h/λ. Divide.']]),
    val('n', 'photons each second', '', ($) => ($.P * $.nm * 1e-9) / (P.H * P.CL), [[($) => $.P / (P.H / ($.nm * 1e-9)), 'Divide the power by the energy of a photon, hc/λ.']]),
    val('F', 'force', 'N', ($) => ($.k * $.P) / P.CL, [[($) => ((3 - $.k) * $.P) / P.CL, 'A mirror turns the photons round, so each gives 2p. A black card takes in p.']]),
  ],
  hints: ['p = E/c = h/λ.', 'Force is momentum given each second. Is the photon stopped, or sent back?'],
  steps: ($) => { const p = P.H / ($.nm * 1e-9); const n = ($.P * $.nm * 1e-9) / (P.H * P.CL); return [String.raw`$p = \frac{6.626\times10^{-34}}{${n3($.nm * 1e-9)}} = ${n3(p)}$ kg m/s`, String.raw`$N = P\lambda/hc = ${n3(n)}$ each second`, String.raw`$F = ${$.k === 2 ? '2' : ''}Np = ${n3($.k * n * p)}$ N`, 'The wavelength cancels: F is P/c, or twice that. It is the radiation pressure of PHY 2049, one photon at a time.']; },
  second: ($) => { const E = (H * CL) / ($.nm * 1e-9); return { p: E / CL, n: $.P / E, F: $.k * ($.P / E) * (E / CL) }; },
  cases: [['10 W at 500 nm on a mirror', { t: 'm', P: 10, nm: 500 }, { p: 1.325e-27, n: 2.517e19, F: 6.671e-8 }]],
});
q('21', '3.4', 'xray', 1, {
  title: 'Two knobs on an X-ray tube', kind: 'conceptual', varies: 'the knob',
  vars: { k: choice(['V', 'You raise the voltage of an X-ray tube and keep the current'], ['I', 'You raise the current of an X-ray tube and keep the voltage']) },
  text: (T) => `${T.k}. What happens to the shortest wavelength in its light?`,
  parts: [pick('a', 'the shortest wavelength', [
    ['short', 'It gets shorter', 'It would if each electron brought more energy. Only the voltage does that.'],
    ['same', 'It stays the same', 'It would if each electron brought the same energy as before. A larger current sends more electrons, each like the last.'],
    ['long', 'It gets longer', 'That would need less energy in each electron.'],
  ], ($) => ($.k === 'V' ? 'short' : 'same'))],
  hints: ['The shortest wave is one electron’s whole energy in one photon.', 'What does each knob change: the energy of an electron, or the number of them?'],
  steps: ($) => [String.raw`$\lambda_{\text{min}} = hc/eV$. It has the voltage in it, and no current.`, $.k === 'V' ? 'More voltage, shorter waves. They also go through more tissue.' : 'More current gives a brighter beam with the same edge.'],
  cases: [['the voltage', { k: 'V' }, { a: 'short' }], ['the current', { k: 'I' }, { a: 'same' }]],
});
