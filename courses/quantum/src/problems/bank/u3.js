/** Unit 3 bank: barriers and scattering. `second` finds each number another way. */
import { KE, bisect, rk4 } from '@flux/subjects/physics/qm-core.js';
import { speed, step, thick, transmission, transmissionByShot, waveNumber, workKappa } from '@flux/subjects/physics/qm-scatter.js';
import { GIVE } from '../constants.js';
import { byHand, choice, inUnit, n3, num, pick, range, ticks } from '../kit.js';

const base = inUnit('u3');
const { PI, sqrt, exp, log, sin, sinh } = Math;
/** κ or k from SI constants, as a check on the nanometre formula. */
const si = (eV) => sqrt(2 * 9.1093837139e-31 * eV * 1.602176634e-19) / 1.054571817e-34 / 1e9;
/** e^(−2κw) by walking through the wall in small pieces. */
const walk = (kappa, w) => rk4Walk(-2 * kappa, w);
function rk4Walk(rate, w) { let y = [1]; for (let i = 0; i < 400; i++) y = rk4((_, [a]) => [rate * a], 0, y, w / 400); return y[0]; }

export default [
  base('5', '3.1', 'edge', {
    title: 'Current in a beam',
    vars: { E: range(1, 20, 1, 'eV'), n: range(1, 9, 1), ask: choice(['gun', 'An electron gun'], ['ring', 'A heated wire and a grid']) },
    text: (T) => `${T.ask} sends out a steady beam of electrons of ${T.E} eV. On average there are ${T.n} electrons in each millimetre of the beam. Find their speed, and how many pass a point each second. ${GIVE.ke}, and $\\hbar/m = 0.1158$ nm²/fs.`,
    derive: ($) => ({ v: speed(waveNumber($.E)) }),
    parts: [
      num('v', ($) => $.v, 'nm/fs', { label: 'speed', traps: [[($) => $.v / 2, 'ħk/2m is the speed of the ripples. The electrons move at ħk/m.'], [($) => waveNumber($.E), 'That is the wave number. Multiply by ħ/m.']] }),
      num('j', ($) => $.n * 1000 * $.v * 1e6, 'per second', { label: 'electrons each second', traps: [[($) => ($.n * 1000) / ($.v * 1e6), 'The current is density times speed.'], [($) => $.n * $.v * 1e6, 'Turn the density into a count per metre, or the speed into millimetres per second.']] }),
    ],
    hints: ['k = √(E/(ħ²/2m)), and v = (ħ/m)k.', 'Count per length, times length per second. 1 nm/fs is 10⁶ m/s.'],
    steps: ($) => [String.raw`$k = \sqrt{${$.E}/0.0381} = ${n3(waveNumber($.E))}$ nm⁻¹`, String.raw`$v = 0.1158\times${n3(waveNumber($.E))} = ${n3($.v)}$ nm/fs $= ${n3($.v * 1e6)}$ m/s`, String.raw`$j = ${$.n * 1000}\text{ per m}\times${n3($.v * 1e6)}\text{ m/s} = ${n3($.n * 1e9 * $.v)}$ per second`],
    second: ($) => { const v = sqrt((2 * $.E * 1.602176634e-19) / 9.1093837139e-31); return { v: v / 1e6, j: $.n * 1000 * v }; },
    cases: byHand({ E: 5, n: 2, ask: 'gun' }, { v: 1.326, j: 2.65e9 }),
  }),
  base('6', '3.1', 'edge', {
    title: 'Turned back by a step',
    vars: { E: range(2, 12, 1, 'eV'), d: range(1, 10, 1, 'eV'), way: choice(['up', 'a step up'], ['down', 'a sudden drop']) },
    valid: ($) => $.way === 'down' || $.d < $.E,
    text: (T) => `Electrons of ${T.E} eV meet ${T.way} of ${T.d} eV in their potential energy. Find their wave number after it, and the share that is turned back. ${GIVE.ke}.`,
    derive: ($) => step({ E: $.E, V: $.way === 'up' ? $.d : -$.d }),
    parts: [
      num('q', ($) => $.q, 'nm⁻¹', { label: 'wave number after', traps: [[($) => $.k, 'That is the wave number before. The kinetic energy has changed.'], [($) => waveNumber($.way === 'up' ? $.E + $.d : Math.abs($.E - $.d) + 0.5), 'A step up takes kinetic energy away. A drop adds it.']] }),
      num('R', ($) => $.R, '', { label: 'share turned back', traps: [[($) => sqrt($.R), 'That is the size of the reflected wave. The share is its square.'], [($) => $.T, 'That is the share that goes on.']] }),
    ],
    hints: ['After the edge the kinetic energy is E minus the change in potential energy.', 'R = ((k − q)/(k + q))².'],
    steps: ($) => [String.raw`$k = \sqrt{${$.E}/0.0381} = ${n3($.k)}$ nm⁻¹`, String.raw`$q = \sqrt{${$.way === 'up' ? $.E - $.d : $.E + $.d}/0.0381} = ${n3($.q)}$ nm⁻¹`, String.raw`$R = \left(\frac{${n3($.k - $.q)}}{${n3($.k + $.q)}}\right)^2 = ${n3($.R)}$`],
    // Join value and slope, and solve the pair of equations.
    second: ($) => { const q = si($.way === 'up' ? $.E - $.d : $.E + $.d); const k = si($.E); const r = bisect((x) => k * (1 - x) - q * (1 + x), -0.9999, 0.9999, 60); return { q, R: r * r }; },
    cases: byHand({ E: 5, d: 3, way: 'up' }, { q: 7.245, R: 0.0507 }),
  }),
  base('7', '3.1', 'edge', {
    title: 'A wave taller than the one that came in', kind: 'conceptual', level: 2,
    vars: { q: choice(['tall', 'Past a step up the wave is taller than the incoming one. How can that be, when some electrons were turned back?'], ['below', 'The energy is below a long step. What share is turned back?'], ['cliff', 'At a sudden drop, slow electrons are turned back more often than fast ones. Why?']) },
    text: (T) => `A steady beam of electrons meets one sharp step. ${T.q}`,
    parts: [pick('a', 'the best answer', [
      ['slow', 'The electrons are slower there, so they are closer together. Fewer pass each second', 'The share is a ratio of currents, and a current is density times speed.'],
      ['all', 'All of it, though the wave reaches a little way in', 'Past the edge ψ is a dying exponential. It carries no current.'],
      ['ratio', 'For a slow electron the wave number changes by a larger factor', 'R depends on the ratio of k and q. The drop adds the same energy to all, and that is a big change only for slow ones.'],
      ['gain', 'The step gives the electrons extra energy', 'A step up takes kinetic energy away. The total energy of each electron stays the same.'],
    ], ($) => ({ tall: 'slow', below: 'all', cliff: 'ratio' })[$.q])],
    hints: ['Current is density times speed.', 'R = ((k − q)/(k + q))² depends only on the ratio q/k.'],
    steps: ($) => [{ tall: 'T = (q/k)t². With q smaller than k, t may be above 1 while T stays below 1.', below: 'q becomes iκ, and (k − iκ)/(k + iκ) has size 1.', cliff: 'q/k = √(1 + d/E). It is far from 1 when E is small.' }[$.q]],
  }),
  base('1.transmission', '3.2', 'through', {
    title: 'The chance to tunnel', lab: 'tunnel', level: 2,
    vars: { E: range(1, 8, 0.5, 'eV'), up: range(0.5, 4, 0.5, 'eV'), w: range(0.1, 0.4, 0.02, 'nm'), who: choice(['film', 'a thin insulating film'], ['gap', 'a gap between two wires']) },
    text: (T, $) => `Electrons of ${T.E} eV meet ${T.who}. To them it is a barrier whose top is ${T.up} eV above their energy, so V = ${$.E + $.up} eV. It is ${T.w} nm thick. Find κ inside it and the chance T that an electron gets through. ${GIVE.ke}.`,
    derive: ($) => { const V = $.E + $.up; const kap = waveNumber($.E, V); return { V, kap, T: transmission({ E: $.E, V, w: $.w }) }; },
    parts: [
      num('k', ($) => $.kap, 'nm⁻¹', { label: 'κ', traps: [[($) => waveNumber($.E), 'That uses E alone. κ comes from V − E.'], [($) => $.up / KE, 'Take the root.']] }),
      num('value', ($) => $.T, '', { label: 'T', traps: [[($) => exp(-2 * $.kap * $.w), 'That is the exponential alone. This barrier is thin, so use the full formula.'], [($) => 1 - $.T, 'That is the share turned back.']] }),
    ],
    hints: ['κ = √((V − E)/(ħ²/2m)).', '1/T = 1 + V² sinh²(κw)/(4E(V − E)).'],
    steps: ($) => [String.raw`$\kappa = \sqrt{${$.up}/0.0381} = ${n3($.kap)}$ nm⁻¹, and $\kappa w = ${n3($.kap * $.w)}$`, String.raw`$\sinh^2 ${n3($.kap * $.w)} = ${n3(sinh($.kap * $.w) ** 2)}$`, String.raw`$\frac1T = 1+\frac{${n3($.V ** 2)}\times${n3(sinh($.kap * $.w) ** 2)}}{4\times${$.E}\times${$.up}} = ${n3(1 / $.T)}$, so $T = ${n3($.T)}$`],
    sim: { scenario: 'base', setup(s, $) { Object.assign(s, { energy: $.E, barrier: $.V, width: $.w }); }, read: (c) => ({ value: c.T, k: c.inner }) },
    second: ($) => ({ k: si($.up), value: transmissionByShot({ E: $.E, V: $.V, w: $.w }).T }),
    cases: byHand({ E: 5, up: 1, w: 0.2, who: 'film' }, { k: 5.123, value: 0.274 }),
  }),
  base('3.kappa', '3.2', 'through', {
    title: 'How far into the wall?',
    vars: { d: range(0.5, 9, 0.5, 'eV'), f: choice([2, 'half'], [10, 'a tenth']), how: choice(['wave', 'height of the wave'], ['chance', 'density']) },
    text: (T) => `Inside a long barrier an electron’s wave dies away. The top of the barrier is ${T.d} eV above its energy. Find κ. Then find how deep the ${T.how} has fallen to ${T.f} of its value at the edge. Count only the dying part. ${GIVE.ke}.`,
    derive: ($) => { const k = sqrt($.d / KE); return { k, x: log($.f) / ($.how === 'wave' ? k : 2 * k) }; },
    parts: [
      num('value', ($) => $.k, 'nm⁻¹', { label: 'κ', traps: [[($) => $.d / KE, 'Take the root.'], [($) => 1 / $.k, 'That is the reach 1/κ.']] }),
      num('x', ($) => $.x, 'nm', { label: 'depth', traps: [[($) => ($.how === 'wave' ? $.x / 2 : $.x * 2), 'The density is the wave squared, so it falls with 2κ. The wave falls with κ.'], [($) => 1 / $.k, 'At 1/κ the wave is down to 1/e, which is 37%.']] }),
    ],
    hints: ['κ = √((V − E)/(ħ²/2m)).', 'The wave goes as e^(−κx) and the density as e^(−2κx). Take a logarithm.'],
    steps: ($) => [String.raw`$\kappa = \sqrt{${$.d}/0.0381} = ${n3($.k)}$ nm⁻¹`, String.raw`$e^{-${$.how === 'wave' ? '' : '2'}\kappa x} = 1/${$.f}$, so $x = \frac{\ln ${$.f}}{${n3($.how === 'wave' ? $.k : 2 * $.k)}} = ${n3($.x)}$ nm`],
    second: ($) => ({ value: si($.d), x: bisect((x) => rk4Walk(-(($.how === 'wave' ? 1 : 2) * $.k), x) - 1 / $.f, 0, 3, 50) }),
    cases: byHand({ d: 4, f: 10, how: 'wave' }, { value: 10.25, x: 0.2247 }),
  }),
  base('concept', '3.2', 'through', {
    title: 'The electrons that got through', kind: 'conceptual', lab: 'tunnel',
    vars: { q: choice(['energy', 'How does their energy compare with the energy they came with?'], ['wave', 'How does their wavelength compare with the one before the barrier?'], ['count', 'The beam is made twice as strong. What happens to the chance for each electron?']) },
    text: (T) => `A beam of 4 eV electrons meets a barrier 6 eV high. The potential is the same on both sides of it. A few get through. ${T.q}`,
    parts: [pick('choice', 'choose the true statement', [
      ['0', 'The energy is as before. The barrier lets fewer through and takes nothing from those that pass', 'The state has one energy everywhere. Inside the barrier it is the chance that falls.'],
      ['1', 'The wavelength is as before. It depends only on E − V, and that has not changed', 'Same potential, same kinetic energy, same wavelength. Only the height of the wave is smaller.'],
      ['2', 'The chance stays the same. Each electron meets the barrier by itself', 'Twice as many arrive and twice as many pass. T belongs to one electron.'],
      ['3', 'The energy is lower, since the electrons had to work their way through', 'Nothing rubs on them. An electron that had lost energy would be in another state.'],
    ], ($) => ({ energy: '0', wave: '1', count: '2' })[$.q])],
    hints: ['One stationary state, one energy.', 'Which of E, V and the height of the wave are different on the far side?'],
    steps: ($) => [{ energy: 'The energy is 4 eV on both sides.', wave: 'λ = 2π/k, with k = √(E/(ħ²/2m)) on both sides.', count: 'The number that pass is T times the number that arrive. T has not changed.' }[$.q]],
  }),
  base('2.reflection', '3.2', 'through', {
    title: 'Above the top, and still turned back', lab: 'tunnel', level: 2,
    vars: { V: range(2, 8, 1, 'eV'), up: range(0.5, 4, 0.5, 'eV'), w: range(0.2, 0.8, 0.05, 'nm'), ask: choice(['R', 'How many of a million are turned back?'], ['T', 'How many of a million get past?']) },
    valid: ($) => { const s = sin(waveNumber($.up) * $.w) ** 2; return s > 0.12; },
    text: (T, $) => `Electrons of ${$.V + $.up} eV meet a barrier ${T.V} eV high and ${T.w} nm thick, so they clear the top by ${T.up} eV. Find their wave number above the barrier, and the share R that is turned back. ${T.ask} ${GIVE.ke}.`,
    derive: ($) => { const E = $.V + $.up; return { E, q: waveNumber($.up), T: transmission({ E, V: $.V, w: $.w }) }; },
    parts: [
      num('value', ($) => 1 - $.T, '', { label: 'R', traps: [[($) => $.T, 'That is the share that gets past.'], [($) => step({ E: $.E, V: $.V }).R, 'That is one edge alone. The echo from the second edge adds to it or cancels it.']] }),
      num('q', ($) => $.q, 'nm⁻¹', { label: 'wave number above it', traps: [[($) => waveNumber($.E), 'Above the barrier the kinetic energy is E − V.'], [($) => $.q / (2 * PI), 'That is one over the wavelength. k = 2π/λ.']] }),
      num('N', ($) => 1e6 * ($.ask === 'R' ? 1 - $.T : $.T), 'electrons', { label: 'of a million', traps: [[($) => 1e6 * ($.ask === 'R' ? $.T : 1 - $.T), 'That is the other group.'], [($) => 100 * ($.ask === 'R' ? 1 - $.T : $.T), 'That is a percentage.']] }),
    ],
    hints: ['q = √((E − V)/(ħ²/2m)).', '1/T = 1 + V² sin²(qw)/(4E(E − V)), with qw in radians. Then R = 1 − T.'],
    steps: ($) => [String.raw`$q = \sqrt{${$.up}/0.0381} = ${n3($.q)}$ nm⁻¹, and $qw = ${n3($.q * $.w)}$ rad`, String.raw`$\frac1T = 1+\frac{${$.V ** 2}\times${n3(sin($.q * $.w) ** 2)}}{4\times${$.E}\times${$.up}} = ${n3(1 / $.T)}$`, String.raw`$T = ${n3($.T)}$ and $R = ${n3(1 - $.T)}$`],
    sim: { scenario: 'over', setup(s, $) { Object.assign(s, { energy: $.E, barrier: $.V, width: $.w }); }, read: (c) => ({ value: c.R, q: c.inner }) },
    second: ($) => { const r = transmissionByShot({ E: $.E, V: $.V, w: $.w }); return { value: r.R, q: si($.up), N: 1e6 * ($.ask === 'R' ? r.R : r.T) }; },
    cases: byHand({ V: 6, up: 2, w: 0.5, ask: 'R' }, { value: 0.1075, q: 7.245, N: 107500 }),
  }),
  base('8', '3.3', 'echo', {
    title: 'The energy of clear passage', lab: 'tunnel', level: 2,
    vars: { V: range(1, 7, 1, 'eV'), w: range(0.35, 1, 0.05, 'nm'), n: choice([1, 'first'], [2, 'second']), what: choice(['bar', 'barrier'], ['layer', 'energy hill inside a crystal']) },
    valid: ($) => $.V + KE * ($.n * PI / $.w) ** 2 < 13.5,
    text: (T) => `A square ${T.what} is ${T.V} eV high and ${T.w} nm thick. Find the wave number above it, and the electron energy, for the ${T.n} clear passage, where nothing is turned back. ${GIVE.ke}.`,
    derive: ($) => { const q = ($.n * PI) / $.w; return { q, E: $.V + KE * q * q }; },
    parts: [
      num('q', ($) => $.q, 'nm⁻¹', { label: 'wave number', traps: [[($) => 2 * $.q, 'Whole waves are not needed. Half waves are enough, since each echo travels the width twice.'], [($) => $.n / $.w, 'A half wave is a phase of π.']] }),
      num('E', ($) => $.E, 'eV', { label: 'energy', traps: [[($) => $.E - $.V, 'That is the energy above the top. Add the height.'], [($) => $.V + 4 * ($.E - $.V), 'That fits whole waves, not half waves.']] }),
    ],
    hints: ['Nothing comes back when qw = nπ.', 'The energy above the top is (ħ²/2m)q².'],
    steps: ($) => [String.raw`$q = ${$.n === 1 ? '' : $.n}\pi/${$.w} = ${n3($.q)}$ nm⁻¹`, String.raw`$E - V = 0.0381\times${n3($.q)}^2 = ${n3($.E - $.V)}$ eV`, String.raw`$E = ${$.V} + ${n3($.E - $.V)} = ${n3($.E)}$ eV`],
    sim: { scenario: 'over', setup(s, $) { Object.assign(s, { energy: $.E, barrier: $.V, width: $.w }); }, read: (c) => ({ q: c.inner }) },
    // Search for the peak of T itself.
    second: ($) => { let [lo, hi] = [$.E - 0.3 * ($.E - $.V) / $.n, $.E + 0.3 * ($.E - $.V) / $.n]; const f = (E) => transmissionByShot({ E, V: $.V, w: $.w }, 200).R; for (let i = 0; i < 70; i++) { const [a, b] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3]; if (f(a) < f(b)) hi = b; else lo = a; } const E = (lo + hi) / 2; return { E, q: si(E - $.V) }; },
    close: 3e-3,
    cases: byHand({ V: 6, w: 0.5, n: 1, what: 'bar' }, { q: 6.283, E: 7.504 }),
  }),
  base('9', '3.3', 'echo', {
    title: 'Echoes', kind: 'conceptual', lab: 'tunnel', level: 2,
    vars: { q: choice(['coat', 'Why does nothing come back when one half wave fits across?'], ['sign', 'A thin spike that attracts replaces one of the same strength that repels. What happens to the share turned back?'], ['more', 'At the energy of clear passage you raise the energy a little. What happens to T?']) },
    text: (T) => `Electrons pass over a square barrier, or meet a spike. ${T.q}`,
    parts: [pick('a', 'the best answer', [
      ['cancel', 'The echoes from the two edges arrive opposite in phase and cancel', 'One edge is a step up and the other a step down, so their echoes differ in sign. The round trip is one whole wave.'],
      ['same', 'It stays the same', 'For a spike T = 1/(1 + β²), and β goes as its strength. Squared, the sign is lost.'],
      ['fall', 'It falls a little', 'T was 1, and no chance is above 1. Any change lowers it.'],
      ['fast', 'It rises, because faster electrons pass more easily', 'Not here. T is already 1.'],
    ], ($) => ({ coat: 'cancel', sign: 'same', more: 'fall' })[$.q])],
    hints: ['Think of soap films and coated lenses: two echoes, one path difference.', 'Is the strength of the spike squared in the formula for T?'],
    steps: ($) => [{ coat: 'The second echo has gone across and back: 2w, one wavelength. With the change of sign the two are opposite.', sign: 'β changes sign and β² does not.', more: 'You are at the top of the curve T(E).' }[$.q]],
  }),
  base('10', '3.3', 'echo', {
    title: 'How strong is the spike?', level: 3,
    vars: { E: range(1, 10, 0.5, 'eV'), T: range(10, 90, 5, '%'), who: choice(['grain', 'a boundary between two grains of a metal'], ['layer', 'one foreign layer in a crystal']) },
    text: (T, $) => `Electrons of ${T.E} eV meet ${T.who}. It acts as a spike α δ(x), and ${T.T}% get past. Find α. Then find the share that would get past at ${4 * $.E} eV. ${GIVE.ke}.`,
    derive: ($) => { const k = waveNumber($.E); const beta = sqrt(100 / $.T - 1); return { k, beta, a: 2 * KE * k * beta, T4: 1 / (1 + (beta * beta) / 4) }; },
    parts: [
      num('a', ($) => $.a, 'eV·nm', { label: 'α', traps: [[($) => $.a / 2, 'm/ħ² is 1/(2 × 0.0381). The 2 is missing.'], [($) => 2 * KE * $.k * $.beta ** 2, '1/T − 1 is β². Take the root.']] }),
      num('T4', ($) => $.T4, '', { label: 'share at the higher energy', traps: [[($) => 1 / (1 + ($.beta ** 2) / 16), 'Four times the energy is twice the wave number. β halves, so β² is a quarter.'], [($) => $.T / 100, 'T depends on k, and k has changed.']] }),
    ],
    hints: ['T = 1/(1 + β²), with β = mα/(ħ²k).', 'ħ²/m = 2 × 0.0381 eV·nm².', 'β goes as 1/k, and k as √E.'],
    steps: ($) => [String.raw`$\beta = \sqrt{1/${$.T / 100} - 1} = ${n3($.beta)}$, and $k = ${n3($.k)}$ nm⁻¹`, String.raw`$\alpha = 0.0762\times${n3($.k)}\times${n3($.beta)} = ${n3($.a)}$ eV·nm`, String.raw`At four times the energy $\beta$ is half: $T = 1/(1+${n3($.beta ** 2 / 4)}) = ${n3($.T4)}$`],
    second: ($) => { const f = (a, E) => transmissionByShot({ E, V: a / 2e-5, w: 2e-5 }, 40).T; const a = bisect((x) => f(x, $.E) - $.T / 100, 1e-4, 20, 50); return { a, T4: f(a, 4 * $.E) }; },
    close: 4e-3,
    cases: byHand({ E: 3, T: 50, who: 'layer' }, { a: 0.676, T4: 0.8 }),
  }),
  base('11', '3.4', 'thick', {
    title: 'The thick wall', lab: 'tunnel', level: 2,
    vars: { E: range(1, 6, 0.5, 'eV'), V: range(7, 12, 0.5, 'eV'), w: range(0.4, 1.2, 0.05, 'nm'), q: choice(['one', 'How many must arrive for one to pass, on average?'], ['beam', 'A beam brings a million billion each second. How many pass each second?']) },
    text: (T) => `Electrons of ${T.E} eV meet a barrier ${T.V} eV high and ${T.w} nm thick. Estimate the chance to pass with the rule for thick walls. ${T.q} ${GIVE.ke}.`,
    derive: ($) => { const kap = waveNumber($.E, $.V); const T = thick($); return { kap, T, front: 16 * ($.E / $.V) * (1 - $.E / $.V) }; },
    parts: [
      num('T', ($) => $.T, '', { label: 'chance', tol: 0.05, traps: [[($) => $.front * exp(-$.kap * $.w), 'The wave falls as e^(−κw). The chance is its square, e^(−2κw).'], [($) => exp(-2 * $.kap * $.w), 'The front factor 16(E/V)(1 − E/V) is missing.']] }),
      num('N', ($) => ($.q === 'one' ? 1 / $.T : 1e15 * $.T), 'electrons', { label: 'electrons', tol: 0.05, traps: [[($) => ($.q === 'one' ? 1 / exp(-2 * $.kap * $.w) : 1e15 * exp(-2 * $.kap * $.w)), 'Keep the front factor.'], [($) => ($.q === 'one' ? $.T : 1e15 / $.T), 'Turn the ratio over.']] }),
    ],
    hints: ['κ = √((V − E)/(ħ²/2m)).', 'T ≈ 16(E/V)(1 − E/V)e^(−2κw).'],
    steps: ($) => [String.raw`$\kappa = \sqrt{${$.V - $.E}/0.0381} = ${n3($.kap)}$ nm⁻¹, and $2\kappa w = ${n3(2 * $.kap * $.w)}$`, String.raw`$16\times${n3($.E / $.V)}\times${n3(1 - $.E / $.V)} = ${n3($.front)}$`, String.raw`$T = ${n3($.front)}\times e^{-${n3(2 * $.kap * $.w)}} = ${n3($.T)}$`, $.q === 'one' ? String.raw`One in $${n3(1 / $.T)}$ passes.` : String.raw`$10^{15}\times${n3($.T)} = ${n3(1e15 * $.T)}$ pass each second.`],
    sim: { scenario: 'thick', setup(s, $) { Object.assign(s, { energy: $.E, barrier: $.V, width: $.w }); }, read: (c) => ({ T: c.rough }) },
    // The exact chance. For a thick wall it agrees to a part in a thousand or better.
    second: ($) => { const T = transmissionByShot($, 1500).T; return { T, N: $.q === 'one' ? 1 / T : 1e15 * T }; },
    close: 0.01,
    cases: byHand({ E: 5, V: 9.5, w: 0.5, q: 'one' }, { T: 7.6e-5, N: 13160 }),
  }),
  base('12', '3.4', 'thick', {
    title: 'Read the height from the current', lab: 'stm', level: 2,
    vars: { phi: range(3, 6, 0.1, 'eV'), f: range(2, 50, 1), way: choice(['up', 'falls'], ['down', 'grows']) },
    text: (T) => `The tip of a tunnelling microscope is held at a fixed height while it moves sideways. The work function is ${T.phi} eV. The current ${T.way} by a factor of ${T.f}. Find κ in the gap, and by how much the surface has come closer or moved away, in picometres. ${GIVE.ke}.`,
    parts: [
      num('k', ($) => workKappa($.phi), 'nm⁻¹', { label: 'κ', traps: [[($) => $.phi / KE, 'Take the root.'], [($) => 2 * workKappa($.phi), 'That is 2κ, the rate for the current. The question is for κ of the wave.']] }),
      num('d', ($) => (1000 * log($.f)) / (2 * workKappa($.phi)), 'pm', { label: 'change in distance', traps: [[($) => (1000 * log($.f)) / workKappa($.phi), 'The current goes as the wave squared, e^(−2κd).'], [($) => (1000 * Math.log10($.f)) / (2 * workKappa($.phi)), 'Use the natural logarithm.']] }),
    ],
    hints: ['The gap is a barrier of height φ above the electrons. So κ = √(φ/(ħ²/2m)).', 'e^(2κd) equals the factor. Take its logarithm.'],
    steps: ($) => [String.raw`$\kappa = \sqrt{${$.phi}/0.0381} = ${n3(workKappa($.phi))}$ nm⁻¹`, String.raw`$d = \frac{\ln ${$.f}}{2\times${n3(workKappa($.phi))}} = ${n3(log($.f) / (2 * workKappa($.phi)))}$ nm $= ${n3((1000 * log($.f)) / (2 * workKappa($.phi)))}$ pm`, $.way === 'up' ? 'The current fell, so the surface dropped away.' : 'The current grew, so the surface rose toward the tip.'],
    second: ($) => { const k = si($.phi); return { k, d: 1000 * bisect((x) => 1 / walk(k, x) - $.f, 0, 1, 50) }; },
    cases: byHand({ phi: 4.5, f: 10, way: 'up' }, { k: 10.87, d: 105.9 }),
  }),
  base('13', '3.4', 'thick', {
    title: 'What the tip feels', kind: 'conceptual', lab: 'stm',
    vars: {},
    text: () => 'A tunnelling microscope scans a clean metal. Tick every true statement.',
    parts: [ticks('a', 'true statements', [
      ['exp', 'Halving the gap raises the current far more than twofold', 'True. The gap stands in an exponent.'],
      ['last', 'Nearly all the current runs through the one atom at the end of the tip', 'True. An atom 0.2 nm farther back gives almost a hundred times less.'],
      ['phi', 'A metal with a lower work function gives a slower fall of the current with height', 'True. κ goes as the root of φ.'],
      ['touch', 'The tip must touch the surface for a current to flow', 'False. The electrons cross the empty gap by tunnelling. Touching would spoil the tip.'],
      ['light', 'It sees atoms because its light has a short wavelength', 'False. It uses no light. It feels a current.'],
    ], ['exp', 'last', 'phi'])],
    hints: ['I goes as e^(−2κz), with κ near 11 nm⁻¹ for most metals.', 'Compare an atom at z with one at z + 0.2 nm.'],
    steps: () => ['e^(2 × 10.9 × 0.1) is about 9 for each tenth of a nanometre.', 'For 0.2 nm it is about 80. So the last atom does the work.', 'The gap is vacuum. That is the barrier.'],
  }),
  base('14', '3.4', 'thick', {
    title: 'Which atom carries the current?', lab: 'stm', level: 3,
    vars: { phi: range(4, 6, 0.1, 'eV'), h: range(0.1, 0.25, 0.01, 'nm'), m: range(3, 9, 1), q: choice(['ring', 'atoms set back in a ring around it'], ['row', 'atoms in the next row behind it']) },
    text: (T) => `One atom sticks out at the end of a microscope tip. There are ${T.m} ${T.q}, each ${T.h} nm farther from the surface. The work function is ${T.phi} eV. Find the current through one of those atoms as a share of the current through the front atom. Then find the share of the whole current that the front atom carries. ${GIVE.ke}.`,
    derive: ($) => { const r = exp(-2 * workKappa($.phi) * $.h); return { r, s: 1 / (1 + $.m * r) }; },
    parts: [
      num('r', ($) => $.r, '', { label: 'one of them, against the front atom', tol: 0.03, traps: [[($) => sqrt($.r), 'Use 2κ. The current goes as the wave squared.'], [($) => 1 / $.r, 'Turn it over: the atom farther back carries less.']] }),
      num('s', ($) => $.s, '', { label: 'share of the front atom', traps: [[($) => 1 / (1 + $.m), 'That shares the current evenly. The back atoms carry far less each.'], [($) => 1 / (1 + $.r), 'There are several atoms in the back.']] }),
    ],
    hints: ['κ = √(φ/(ħ²/2m)).', 'The ratio is e^(−2κh).', 'The front atom carries 1 part, and the others carry m times the ratio.'],
    steps: ($) => [String.raw`$\kappa = \sqrt{${$.phi}/0.0381} = ${n3(workKappa($.phi))}$ nm⁻¹`, String.raw`$e^{-2\kappa h} = e^{-${n3(2 * workKappa($.phi) * $.h)}} = ${n3($.r)}$`, String.raw`$\frac{1}{1+${$.m}\times${n3($.r)}} = ${n3($.s)}$`],
    second: ($) => { const r = walk(si($.phi), $.h); let all = 1; for (let i = 0; i < $.m; i++) all += r; return { r, s: 1 / all }; },
    cases: byHand({ phi: 4.5, h: 0.2, m: 6, q: 'ring' }, { r: 0.01294, s: 0.928 }),
  }),
  base('15', '3.5', 'share', {
    title: 'Before and after the collision', lab: 'hit',
    vars: { t: range(1, 99, 1, '%'), N: range(200, 5000, 200), q: choice(['one', 'one at a time'], ['slow', 'with a minute between them']) },
    text: (T) => `Electrons are sent at a barrier ${T.q}. For each, ${T.t}% of the wave ends up past it. You send ${T.N}. About how many clicks do you expect from a detector on the far side, and how large is the usual scatter in that count, √(N p (1 − p))?`,
    parts: [
      num('n', ($) => ($.N * $.t) / 100, 'clicks', { label: 'clicks', traps: [[($) => $.N * (1 - $.t / 100), 'That is the near side.'], [($) => $.N, 'Not every electron passes.']] }),
      num('s', ($) => sqrt(($.N * $.t * (100 - $.t)) / 1e4), 'clicks', { label: 'scatter', traps: [[($) => ($.N * $.t * (100 - $.t)) / 1e4, 'Take the root.'], [($) => sqrt($.N), 'That leaves out p(1 − p).']] }),
    ],
    valid: ($) => $.t !== 50,
    hints: ['Each electron is found whole, on one side or the other. The share is the chance.', 'Use p as a decimal in √(N p (1 − p)).'],
    steps: ($) => [String.raw`$${$.N}\times${$.t / 100} = ${n3(($.N * $.t) / 100)}$ clicks`, String.raw`$\sqrt{${$.N}\times${$.t / 100}\times${n3(1 - $.t / 100)}} = ${n3(sqrt(($.N * $.t * (100 - $.t)) / 1e4))}$`],
    // Mean and spread of the sum from those of one electron.
    second: ($) => { const p = $.t / 100; const mean = 1 * p + 0 * (1 - p); const v = p * (1 - mean) ** 2 + (1 - p) * mean ** 2; return { n: $.N * mean, s: sqrt($.N * v) }; },
    cases: byHand({ t: 20, N: 400, q: 'one' }, { n: 80, s: 8 }),
  }),
  base('16', '3.5', 'share', {
    title: 'The wave has split', kind: 'conceptual', lab: 'hit',
    vars: { q: choice(['click', 'The detector on the far side clicks. What does it record?'], ['near', 'It clicked on the far side. What is now the chance of finding the electron on the near side?'], ['ripple', 'While the packet was at the wall, the density in front of it had ripples. Where did they come from?']) },
    text: (T) => `One electron, sent as a packet, has met a thin barrier. Half of its wave went on and half came back. ${T.q}`,
    parts: [pick('a', 'the best answer', [
      ['whole', 'One whole electron, with its full charge', 'The wave gives chances. The electron is found in one piece.'],
      ['zero', 'Zero', 'There was one electron, and it has been found. The state after the click has nothing on the near side.'],
      ['mix', 'From the part coming back, laid over the part still arriving', 'Two waves running opposite ways add to a pattern with peaks half a wavelength apart.'],
      ['half', 'Half an electron, with half the charge', 'No experiment has found one. Each run gives all or nothing.'],
    ], ($) => ({ click: 'whole', near: 'zero', ripple: 'mix' })[$.q])],
    hints: ['What does |ψ|² give: a charge, or a chance?', 'What do two waves that run opposite ways make together?'],
    steps: ($) => [{ click: 'The chance is one half. The result is one electron or none.', near: 'A result changes the state to one that fits it.', ripple: 'e^(ikx) and re^(−ikx) together give a density that rises and falls with 2k.' }[$.q]],
  }),
  base('17', '3.5', 'share', {
    title: 'A beam of two energies', level: 3,
    vars: { a: range(2, 5, 0.5, 'eV'), d: range(0.5, 1.5, 0.5, 'eV'), f: range(20, 80, 10, '%'), w: range(0.1, 0.3, 0.05, 'nm'), q: choice(['gun', 'An electron source'], ['tip', 'A heated tip']) },
    text: (T, $) => `${T.q} gives each electron a wave that is a mix of two energies: a chance of ${T.f}% for ${T.a} eV and the rest for ${$.a + $.d} eV, which is ${T.d} eV more. It meets a barrier 8 eV high and ${T.w} nm thick. What is the chance to pass? And what fraction of those that pass have the higher energy? ${GIVE.ke}.`,
    derive: ($) => { const [A, B] = [transmission({ E: $.a, V: 8, w: $.w }), transmission({ E: $.a + $.d, V: 8, w: $.w })]; const p = $.f / 100; const P = p * A + (1 - p) * B; return { A, B, p, P }; },
    parts: [
      num('P', ($) => $.P, '', { label: 'chance to pass', traps: [[($) => ($.A + $.B) / 2, 'Weigh each energy by its chance.'], [($) => $.B, 'That is the chance at the higher energy alone.']] }),
      num('h', ($) => ((1 - $.p) * $.B) / $.P, '', { label: 'fraction with the higher energy', traps: [[($) => 1 - $.p, 'That is the fraction that arrives. The barrier lets the faster ones pass more often.'], [($) => $.B / ($.A + $.B), 'Weigh each by how many arrive.']] }),
    ],
    hints: ['Find T for each energy, with κ from 8 eV minus that energy.', 'P = p₁T₁ + p₂T₂.', 'Of those that pass, the faster ones are p₂T₂ out of P.'],
    steps: ($) => [String.raw`$T_1 = ${n3($.A)}$ at ${$.a} eV, and $T_2 = ${n3($.B)}$ at ${$.a + $.d} eV`, String.raw`$P = ${n3($.p)}\times${n3($.A)} + ${n3(1 - $.p)}\times${n3($.B)} = ${n3($.P)}$`, String.raw`$${n3((1 - $.p) * $.B)}/${n3($.P)} = ${n3(((1 - $.p) * $.B) / $.P)}$`],
    second: ($) => { const t = (E) => transmissionByShot({ E, V: 8, w: $.w }).T; const [x, y] = [$.p * t($.a), (1 - $.p) * t($.a + $.d)]; return { P: x + y, h: y / (x + y) }; },
    cases: byHand({ a: 4, d: 1, f: 50, w: 0.2, q: 'gun' }, { P: 0.0834, h: 0.614 }),
  }),
  base('18', '3.4', 'thick', {
    title: 'A heavier particle at the wall', level: 3,
    vars: { V: range(0.3, 0.9, 0.1, 'eV'), w: range(20, 60, 5, 'pm'), iso: choice(['d', 'a deuteron, which is 2.00 times as heavy'], ['t', 'a triton, which is 2.99 times as heavy']) },
    text: (T) => `In some molecules a proton crosses a barrier to reach its other resting place. The top is ${T.V} eV above its energy, and the barrier is ${T.w} pm thick. Find e^(−2κw) for the proton. Then find by what factor e^(−2κw) shrinks for ${T.iso}. For a proton $\\hbar^2/2m = 2.075\\times10^{-5}$ eV·nm².`,
    derive: ($) => { const m = { d: 2, t: 2.99 }[$.iso]; const x = (2 * sqrt($.V / 2.075e-5) * $.w) / 1000; return { m, x, e: exp(-x), f: exp(x * (sqrt(m) - 1)) }; },
    parts: [
      num('e', ($) => $.e, '', { label: 'e^(−2κw) for the proton', tol: 0.05, traps: [[($) => exp(-$.x / 2), 'The chance is the wave squared. Use 2κw.'], [($) => exp(-(2 * sqrt($.V / KE) * $.w) / 1000), 'That is for an electron. The proton’s ħ²/2m is 1836 times smaller.']] }),
      num('f', ($) => $.f, '', { label: 'factor', tol: 0.05, traps: [[($) => $.m, 'The mass stands under a root in an exponent. Its effect is far larger than the ratio of the masses.'], [($) => exp($.x * ($.m - 1)), 'κ goes as the root of the mass.']] }),
    ],
    valid: ($) => $.x < 25,
    hints: ['κ = √((V − E)/(ħ²/2m)). Turn picometres into nanometres.', 'κ goes as √m.', 'The ratio of two exponentials is the exponential of the difference.'],
    steps: ($) => [String.raw`$\kappa = \sqrt{${$.V}/2.075\times10^{-5}} = ${n3(sqrt($.V / 2.075e-5))}$ nm⁻¹`, String.raw`$2\kappa w = ${n3($.x)}$, so $e^{-2\kappa w} = ${n3($.e)}$`, String.raw`For the heavier one $2\kappa w = \sqrt{${$.m}}\times${n3($.x)} = ${n3($.x * sqrt($.m))}$`, String.raw`The factor is $e^{${n3($.x * (sqrt($.m) - 1))}} = ${n3($.f)}$.`],
    second: ($) => { const k = sqrt($.V / 2.075e-5); const [a, b] = [walk(k, $.w / 1000), walk(k * sqrt($.m), $.w / 1000)]; return { e: a, f: a / b }; },
    cases: byHand({ V: 0.5, w: 30, iso: 'd' }, { e: 9.0e-5, f: 47.4 }),
  }),
  base('19', '3.1', 'edge', {
    title: 'Two edges or one', kind: 'conceptual',
    vars: { q: choice(['long', 'The barrier is 2 eV higher than the electrons’ energy and a micrometre thick'], ['thin', 'The barrier is 1 eV higher than the electrons’ energy and 0.1 nm thick'], ['over', 'The barrier is 1 eV lower than the electrons’ energy and 0.3 nm thick']) },
    text: (T) => `A beam of 5 eV electrons meets a barrier. ${T.q}. What becomes of the beam?`,
    parts: [pick('a', 'the beam', [
      ['none', 'All of it comes back, for any practical purpose', 'κ is about 7 nm⁻¹, so 2κw is over ten thousand. e to the minus that is zero on any meter.'],
      ['part', 'A good share passes, though each electron is short of the energy to go over', 'κw is about 0.5. The wave has hardly died down at the far edge.'],
      ['most', 'Most of it passes, and a little is turned back', 'The wave waves everywhere, but its wavelength changes at each edge, and edges reflect.'],
      ['all', 'All of it passes, since nothing stops an electron with enough energy', 'True for a ball. A wave is partly reflected where its wavelength changes.'],
    ], ($) => ({ long: 'none', thin: 'part', over: 'most' })[$.q])],
    hints: ['First: is E above or below the top?', 'If below, estimate κw. κ is 5.1 nm⁻¹ for 1 eV and grows as the root.'],
    steps: ($) => [{ long: 'κ = √(2/0.0381) = 7.2 nm⁻¹, and w = 1000 nm.', thin: 'κ = 5.1 nm⁻¹ and w = 0.1 nm, so κw = 0.51.', over: 'E is above the top. T = 1/(1 + V² sin²(qw)/(4E(E − V))) is close to 1 here, and not equal to it.' }[$.q]],
  }),
];
