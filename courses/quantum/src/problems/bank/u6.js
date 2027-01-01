/** Unit 6 bank: many particles. `second` finds each number another way. */
import { KE, RYDBERG, bisect, simpson } from '@flux/subjects/physics/qm-core.js';
import { boxEnergyBySlope, boxState } from '@flux/subjects/physics/qm-wells.js';
import { apart, chsh, fermi, fermiByCount, fill, fillByList, match, matchByAmplitudes, pairDensity, sameChance } from '@flux/subjects/physics/qm-many.js';
import { byHand, choice, inUnit, n3, num, pick, range } from '../kit.js';

const base = inUnit('u6');
const { PI, sqrt, sin, cos, abs } = Math;
const R = PI / 180;
const HC = 1239.84;
const UNIT = PI ** 2 * KE;
const BOX = 'For an electron π²ħ²/2m = 0.376 eV·nm².';
const LIGHT = 'Use hc = 1240 eV·nm.';
const METAL = { na: [0.968, 22.99, 1, 'sodium'], ag: [10.5, 107.9, 1, 'silver'], cu: [8.94, 63.55, 1, 'copper'], al: [2.7, 26.98, 3, 'aluminium'] };
const ION = { He: [2, 24.6, 'helium atom'], Li: [3, 75.6, 'lithium ion with two electrons left'], Be: [4, 153.9, 'beryllium ion with two electrons left'], B: [5, 259.4, 'boron ion with two electrons left'], C: [6, 392.1, 'carbon ion with two electrons left'] };

export default [
  base('1', '6.1', 'alike', {
    title: 'The lowest and the next', lab: 'exchange',
    vars: { L: range(0.5, 3, 0.25, 'nm'), who: choice(['same', 'Two electrons with the same spin'], ['free', 'Two electrons, whose spins may point either way,'], ['three', 'Three electrons, whose spins may point either way,']) },
    text: (T) => `${T.who} are in a box ${T.L} nm long. Leave out the push between them. What is the lowest energy they can have together? What is the next energy up? ${BOX}`,
    derive: ($) => { const [lo, up] = { same: [5, 10], free: [2, 5], three: [6, 9] }[$.who]; return { lo, up, e: UNIT / $.L ** 2 }; },
    parts: [
      num('lo', ($) => $.lo * $.e, 'eV', { label: 'lowest', traps: [[($) => ({ same: 2, free: 5, three: 3 })[$.who] * $.e, 'How many electrons of one spin can a level hold?'], [($) => ({ same: 3, free: 1, three: 14 })[$.who] * $.e, 'Add n² for each electron, one by one.']] }),
      num('up', ($) => $.up * $.e, 'eV', { label: 'next', traps: [[($) => ({ same: 13, free: 8, three: 11 })[$.who] * $.e, 'There is a cheaper way. Move one electron, and as little as you can.'], [($) => ($.up - $.lo) * $.e, 'That is the step. The energy of the whole set is asked.']] }),
    ],
    hints: ['Each level has room for one electron of each spin.', 'List the sums of n² in order.'],
    steps: ($) => [String.raw`$0.376/${$.L}^2 = ${n3($.e)}$ eV for each unit of $n^2$`, { same: 'Same spin: levels 1 and 2, sum 5. Next: 1 and 3, sum 10.', free: 'Both in level 1, sum 2. Next: levels 1 and 2, sum 5.', three: 'Levels 1, 1 and 2, sum 6. Next: 1, 2 and 2, sum 9.' }[$.who], String.raw`$${n3($.lo * $.e)}$ eV and $${n3($.up * $.e)}$ eV`],
    // Try every way to seat the electrons in the first levels.
    second: ($) => {
      const e = [1, 2, 3, 4].map((n) => boxEnergyBySlope(n, $.L));
      const seats = [];
      for (let n = 0; n < 4; n++) for (const s of $.who === 'same' ? [0] : [0, 1]) seats.push([n, s]);
      const N = $.who === 'three' ? 3 : 2;
      const sums = new Set();
      const go = (from, left, sum) => { if (!left) { sums.add(Number(sum.toPrecision(9))); return; } for (let i = from; i < seats.length; i++) go(i + 1, left - 1, sum + e[seats[i][0]]); };
      go(0, N, 0);
      const [lo, up] = [...sums].sort((a, b) => a - b);
      return { lo, up };
    },
    cases: byHand({ L: 1, who: 'same' }, { lo: 1.88, up: 3.76 }),
  }),
  base('2', '6.1', 'alike', {
    title: 'Choose the wave', kind: 'conceptual', lab: 'exchange',
    vars: { q: choice(['fermi', 'Two electrons, both with spin up'], ['bose', 'Two identical particles with spin 0'], ['singlet', 'Two electrons in the singlet state of spin'], ['diff', 'An electron and a muon, which are different particles,']) },
    text: (T) => `${T.q} occupy two different states in space, a and b. Number the two places 1 and 2. For two particles of different kinds, 1 is the place of the first kind. Which wave in space can describe them?`,
    parts: [pick('a', 'the wave in space', [
      ['minus', '[ψa(1) ψb(2) − ψb(1) ψa(2)]/√2, and only this', 'The spins are the same either way, so the wave in space must carry the change of sign.'],
      ['plus', '[ψa(1) ψb(2) + ψb(1) ψa(2)]/√2, and only this', 'The wave in space must stay the same. For spin 0 that is the rule. For a singlet the spins carry the change of sign.'],
      ['prod', 'ψa(1) ψb(2) will do', 'No rule links a swap of two different particles. You can tell which one is in a.'],
      ['zero', 'None: two particles never share a region of space', 'They may share a region. Same-spin electrons may not share a state.'],
    ], ($) => ({ fermi: 'minus', bose: 'plus', singlet: 'plus', diff: 'prod' })[$.q])],
    hints: ['Swap 1 and 2. What must happen to the whole wave, spin included?', 'The singlet of spin changes sign by itself.'],
    steps: ($) => [{ fermi: 'Spin part: the same after a swap. Whole wave: must change sign. So the space part changes sign.', bose: 'Spin 0 means bosons. The wave stays the same.', singlet: 'Spin part: changes sign. Whole wave: must change sign. So the space part stays the same.', diff: 'Different particles can be told apart. Nothing has to hold under a swap.' }[$.q]],
  }),
  base('3', '6.1', 'alike', {
    title: 'What kind of atom?', kind: 'conceptual',
    vars: { q: choice(['he4', 'helium-4: two protons, two neutrons and two electrons'], ['he3', 'helium-3: two protons, one neutron and two electrons'], ['h1', 'hydrogen: one proton and one electron'], ['h2', 'deuterium: one proton, one neutron and one electron']) },
    text: (T) => `Take many atoms of ${T.q}. When two of these atoms are swapped as wholes, how do they behave?`,
    parts: [pick('a', 'the atoms are', [
      ['even', 'Bosons, since each atom holds an even number of fermions', 'Each fermion brings one change of sign. An even number of them cancels.'],
      ['odd', 'Fermions, since each atom holds an odd number of fermions', 'An odd number of sign changes leaves one.'],
      ['neutral', 'Bosons, since each atom has no net charge', 'Charge has no say in it. Count the particles.'],
      ['all', 'Fermions, since everything in them is a fermion', 'Two sign changes make no change. Count them.'],
    ], ($) => ($.q === 'he4' || $.q === 'h1' ? 'even' : 'odd'))],
    hints: ['Protons, neutrons and electrons are all fermions.', 'How many changes of sign does one swap of two atoms bring?'],
    steps: ($) => [{ he4: '2 + 2 + 2 = 6: even.', he3: '2 + 1 + 2 = 5: odd.', h1: '1 + 1 = 2: even.', h2: '1 + 1 + 1 = 3: odd.' }[$.q]],
  }),
  base('4', '6.2', 'diagonal', {
    title: 'How far apart?', lab: 'exchange', level: 3,
    vars: { ab: choice(['12', '1 and 2'], ['23', '2 and 3'], ['34', '3 and 4'], ['13', '1 and 3']), sign: choice([-1, 'two electrons with the same spin'], [1, 'two identical bosons']), L: range(0.5, 3, 0.25, 'nm') },
    text: (T, $) => { const [a, b] = [...$.ab].map(Number); return `Levels ${T.ab} of a box ${T.L} nm long hold ${T.sign}, one in each. In this box ⟨x²⟩ is ${n3((1 / 3 - 1 / (2 * a * a * PI ** 2)) * $.L ** 2)} nm² in the lower level and ${n3((1 / 3 - 1 / (2 * b * b * PI ** 2)) * $.L ** 2)} nm² in the upper. The cross term x_ab is ${$.x ? `−${n3(-$.x)}` : '0'} nm. What would the root mean square distance be if the two could be told apart? What is it for this pair?`; },
    derive: ($) => { const [a, b] = [...$.ab].map(Number); const x = (b - a) % 2 ? (-8 * $.L * a * b) / (PI * PI * (b * b - a * a) ** 2) : 0; const q = $.L ** 2 * (2 / 3 - 1 / (2 * a * a * PI ** 2) - 1 / (2 * b * b * PI ** 2) - 0.5); return { a, b, x, q }; },
    parts: [
      num('plain', ($) => sqrt($.q), 'nm', { label: 'if told apart', traps: [[($) => $.q, 'Take the root.'], [($) => sqrt($.q + $.L ** 2 / 2), 'Take away 2⟨x⟩⟨x⟩. Each average is half the length.']] }),
      num('d', ($) => sqrt($.q - 2 * $.sign * $.x ** 2), 'nm', { label: 'this pair', traps: [[($) => sqrt($.q + 2 * $.sign * $.x ** 2), 'Same-spin electrons keep apart. Bosons come closer.'], [($) => sqrt($.q - $.sign * $.x ** 2), 'The term is 2x_ab².']] }),
    ],
    hints: ['⟨(x₁ − x₂)²⟩ = ⟨x²⟩a + ⟨x²⟩b − 2⟨x⟩a⟨x⟩b ∓ 2x_ab², and ⟨x⟩ = L/2 in every level.', 'The minus sign is for bosons.'],
    steps: ($) => [String.raw`Told apart: $${n3($.q + $.L ** 2 / 2)} - ${n3($.L ** 2 / 2)} = ${n3($.q)}$ nm², and the root is $${n3(sqrt($.q))}$ nm`, String.raw`Exchange: $2x_{ab}^2 = ${n3(2 * $.x ** 2)}$ nm²`, String.raw`This pair: $\sqrt{${n3($.q)} ${$.sign > 0 ? '-' : '+'} ${n3(2 * $.x ** 2)}} = ${n3(sqrt($.q - 2 * $.sign * $.x ** 2))}$ nm`],
    second: ($) => { const go = (sign) => sqrt(simpson((s) => s * s * apart({ a: $.a, b: $.b, L: $.L, sign }, s), 0, $.L, 160)); return { plain: go(0), d: go($.sign) }; },
    slow: true,
    cases: byHand({ ab: '12', sign: -1, L: 1 }, { plain: 0.3215, d: 0.4102 }),
  }),
  base('5', '6.2', 'diagonal', {
    title: 'Both in one place', lab: 'exchange', level: 2,
    vars: { u: range(0.1, 0.45, 0.05, 'nm'), ab: choice(['12', '1 and 2'], ['13', '1 and 3'], ['23', '2 and 3']) },
    valid: ($) => { const [a, b] = [...$.ab].map(Number); return abs(sin(a * PI * $.u) * sin(b * PI * $.u)) > 0.1; },
    text: (T) => `Two particles fill levels ${T.ab} of a box 1 nm long, where ψ_n = √2 sin(nπx) with x in nm. Look at the spot where both are ${T.u} nm from the left wall. What is the chance density there, per nm², if the two can be told apart but you ask only for where they are? What is it for two identical bosons?`,
    derive: ($) => { const [a, b] = [...$.ab].map(Number); return { a, b, p: 4 * (sin(a * PI * $.u) * sin(b * PI * $.u)) ** 2 }; },
    parts: [
      num('plain', ($) => $.p, 'per nm²', { label: 'told apart', traps: [[($) => 2 * abs(sin($.a * PI * $.u) * sin($.b * PI * $.u)), 'That is the amplitude. Square it.'], [($) => 2 * $.p, 'Average the two ways of placing them. Here they are equal.']] }),
      num('bose', ($) => 2 * $.p, 'per nm²', { label: 'bosons', traps: [[($) => $.p, 'For bosons add the two amplitudes first, then square.'], [() => 0, 'Zero is for two electrons with the same spin.']] }),
    ],
    hints: ['Told apart: ½[ψa(1)²ψb(2)² + ψb(1)²ψa(2)²].', 'Bosons: ½[ψa(1)ψb(2) + ψb(1)ψa(2)]². With both at one place the two parts are equal.'],
    steps: ($) => [String.raw`$\psi_a\psi_b = 2\sin(${$.a}\pi\times${$.u})\sin(${$.b}\pi\times${$.u}) = ${n3(2 * sin($.a * PI * $.u) * sin($.b * PI * $.u))}$ per nm`, String.raw`Told apart: $(\psi_a\psi_b)^2 = ${n3($.p)}$ per nm²`, String.raw`Bosons: $\tfrac12(2\psi_a\psi_b)^2 = ${n3(2 * $.p)}$ per nm²`],
    second: ($) => { const f = (sign) => pairDensity({ a: $.a, b: $.b, L: 1, sign })($.u, $.u + 1e-9); return { plain: f(0), bose: f(1) }; },
    cases: byHand({ u: 0.25, ab: '12' }, { plain: 2, bose: 4 }),
  }),
  base('6', '6.2', 'diagonal', {
    title: 'Does the kind matter?', kind: 'conceptual', lab: 'exchange', level: 2,
    vars: { q: choice(['near', 'two electrons with the same spin in levels 1 and 2 of one box'], ['bose', 'two identical bosons in levels 1 and 2 of one box'], ['far', 'two electrons with the same spin, one in a box here and one in a box a metre away'], ['free', 'two identical bosons, one in a trap here and one in a trap a metre away']) },
    text: (T) => `Take ${T.q}. They do not push or pull on each other. Compare their root mean square distance with that of two particles in the same levels that you can tell apart.`,
    parts: [pick('a', 'the distance is', [
      ['more', 'Greater, since the wave must be zero where they meet', 'The change of sign empties the diagonal.'],
      ['less', 'Smaller, since the two parts add where they meet', 'The chance on the diagonal is doubled.'],
      ['same', 'The same, since their waves do not overlap', 'The exchange term needs a place where both waves are present.'],
      ['push', 'Greater, since like charges repel', 'The question leaves that push out.'],
    ], ($) => ({ near: 'more', bose: 'less', far: 'same', free: 'same' })[$.q])],
    hints: ['The exchange term is 2(∫ψa x ψb dx)².', 'Is there any x where both waves are present?'],
    steps: ($) => [{ near: 'x_ab is not zero, and the sign for fermions adds 2x_ab².', bose: 'x_ab is not zero, and the sign for bosons takes 2x_ab² away.', far: 'ψa ψb = 0 at every x, so x_ab = 0.', free: 'ψa ψb = 0 at every x, so x_ab = 0.' }[$.q]],
  }),
  base('7', '6.3', 'pauli', {
    title: 'Fill the box', lab: 'filling', level: 2,
    vars: { N: range(3, 20, 1), L: range(0.5, 4, 0.25, 'nm') },
    text: (T) => `${T.N} electrons share a box ${T.L} nm long. Leave out the push between them. What is their lowest total energy? How much energy lifts the top electron to the next empty level? ${BOX}`,
    valid: ($) => $.N / $.L < 13,
    derive: ($) => fill($.N, $.L),
    parts: [
      num('E', ($) => $.total, 'eV', { label: 'total energy', traps: [[($) => $.N * UNIT / $.L ** 2, 'They cannot all sit in level 1.'], [($) => { let s = 0; for (let n = 1; n <= $.N; n++) s += n * n; return (s * UNIT) / $.L ** 2; }, 'Each level holds two, one of each spin.']] }),
      num('up', ($) => $.gap, 'eV', { label: 'first jump', traps: [[($) => 3 * UNIT / $.L ** 2, 'Level 2 is full. The jump starts at the top filled level.'], [($) => ($.top + 1) ** 2 * UNIT / $.L ** 2, 'Subtract the energy of the top filled level.']] }),
    ],
    hints: ['Two electrons to a level. With an odd number the last one sits alone.', 'The jump goes from n to n + 1, where n is the top level with electrons: (2n + 1) × 0.376/L² eV.'],
    steps: ($) => [String.raw`Top level: $n = ${$.top}$${$.N % 2 ? ', with one electron in it' : ', full'}`, String.raw`Sum of $n^2$ over the electrons: $${Math.round($.total / (UNIT / $.L ** 2))}$, so $E = ${n3($.total)}$ eV`, String.raw`Jump: $${2 * $.top + 1}\times0.376/${$.L}^2 = ${n3($.gap)}$ eV`],
    sim: { scenario: 'base', setup(s, $) { s.N = $.N; s.L = $.L; }, read: (c) => ({ E: c.total, up: c.step }) },
    second: ($) => ({ E: fillByList($.N, $.L), up: boxEnergyBySlope($.top + 1, $.L) - boxEnergyBySlope($.top, $.L) }),
    cases: byHand({ N: 6, L: 1 }, { E: 10.53, up: 2.632 }),
  }),
  base('8', '6.3', 'pauli', {
    title: 'How long is the dye?', lab: 'filling', level: 2,
    vars: { N: choice([6, '6'], [8, '8'], [10, '10'], [12, '12']), lam: range(380, 700, 20, 'nm') },
    text: (T) => `A dye molecule has ${T.N} electrons that run freely along a chain. The longest wavelength it takes up is ${T.lam} nm. Treat the chain as a box. How much energy does that jump need? How long is the chain? ${BOX} ${LIGHT}`,
    derive: ($) => { const E = HC / $.lam; return { E, L: sqrt((($.N + 1) * UNIT) / E) }; },
    parts: [
      num('E', ($) => $.E, 'eV', { label: 'jump', traps: [[($) => $.lam / HC, 'E = hc/λ.'], [($) => (2 * HC) / $.lam, 'One photon lifts one electron.']] }),
      num('L', ($) => $.L, 'nm', { label: 'length', traps: [[($) => sqrt((3 * UNIT) / $.E), 'That would be a jump from level 1. The low levels are full.'], [($) => sqrt(((2 * $.N + 1) * UNIT) / $.E), 'The top filled level is N/2, not N.']] }),
    ],
    hints: ['The top filled level is n = N/2.', 'ΔE = (2n + 1) × 0.376/L² = (N + 1) × 0.376/L² eV.'],
    steps: ($) => [String.raw`$\Delta E = 1240/${$.lam} = ${n3($.E)}$ eV`, String.raw`From level ${$.N / 2} to ${$.N / 2 + 1}: $(${$.N}+1)\times0.376/L^2$`, String.raw`$L = \sqrt{${$.N + 1}\times0.376/${n3($.E)}} = ${n3($.L)}$ nm`],
    second: ($) => ({ E: HC / $.lam, L: bisect((L) => fill($.N, L).gap - HC / $.lam, 0.1, 20) }),
    cases: byHand({ N: 6, lam: 500 }, { E: 2.48, L: 1.03 }),
  }),
  base('9', '6.3', 'pauli', {
    title: 'The top of the sea', level: 2,
    vars: { n: range(10, 180, 5), who: choice(['metal', 'A metal'], ['hot', 'A heavily doped crystal layer, treated as free electrons,']) },
    text: (T) => `${T.who} has ${T.n} free electrons in each nm³. What is the energy of the highest filled level at absolute zero? How fast does an electron at the top move? Use ħ²/2m = 0.0381 eV·nm². An electron’s rest energy is 511 000 eV, and c = 3.00 × 10⁸ m/s.`,
    valid: ($) => $.who === 'metal' || $.n <= 20,
    derive: ($) => { const E = fermi($.n); return { E, v: 299792458 * sqrt((2 * E) / 510999) }; },
    parts: [
      num('E', ($) => $.E, 'eV', { label: 'Fermi energy', traps: [[($) => KE * (6 * PI * PI * $.n) ** (2 / 3), 'Each state in space holds two electrons, one of each spin.'], [($) => KE * (3 * PI * PI * $.n) ** (1 / 3), 'The power is 2/3: a length to the minus two.']] }),
      num('v', ($) => $.v, 'm/s', { label: 'speed', traps: [[($) => $.v / sqrt(2), 'E = ½mv². Keep the 2.'], [($) => 299792458 * ((2 * $.E) / 510999), 'Take the root.']] }),
    ],
    hints: ['E = (ħ²/2m)(3π²n)^(2/3).', 'v/c = √(2E/mc²).'],
    steps: ($) => [String.raw`$3\pi^2n = ${n3(3 * PI * PI * $.n)}$ per nm³`, String.raw`$E = 0.0381\times${n3((3 * PI * PI * $.n) ** (2 / 3))} = ${n3($.E)}$ eV`, String.raw`$v = c\sqrt{2\times${n3($.E)}/511000} = ${n3($.v)}$ m/s`],
    // Count the states of a cube that holds 200 000 electrons. The step between shells leaves a little room.
    second: ($) => { const E = fermiByCount($.n, 2000000); return { E, v: sqrt((2 * E * 1.602176634e-19) / 9.1093837139e-31) }; },
    close: 0.03, slow: true,
    cases: byHand({ n: 85, who: 'metal' }, { E: 7.05, v: 1.575e6 }),
  }),
  base('10', '6.3', 'pauli', {
    title: 'From a table to the Fermi energy', level: 3,
    vars: { m: choice(['na', 'Sodium'], ['ag', 'Silver'], ['cu', 'Copper'], ['al', 'Aluminium']), cm: range(1, 4, 1, 'cm³') },
    text: (T, $) => { const [rho, A, z] = METAL[$.m]; return `${T.m} has a density of ${rho} g/cm³ and an atomic weight of ${A} g/mol. Each atom gives ${z === 1 ? 'one free electron' : 'three free electrons'}. How many free electrons are there in each cubic nanometre of a piece of ${T.cm} cm³? What is the Fermi energy? Use 6.022 × 10²³ atoms per mole, 1 cm³ = 10²¹ nm³ and ħ²/2m = 0.0381 eV·nm².`; },
    derive: ($) => { const [rho, A, z] = METAL[$.m]; const n = (rho / A) * 602.214 * z; return { rho, A, z, n, E: fermi(n) }; },
    parts: [
      num('n', ($) => $.n, 'per nm³', { label: 'free electrons', traps: [[($) => $.n * $.cm, 'Each cubic nanometre holds the same number, however large the piece.'], [($) => (602.214 * $.z) / $.rho / $.A, 'Divide the density by the atomic weight. Do not divide by both.']] }),
      num('E', ($) => $.E, 'eV', { label: 'Fermi energy', traps: [[($) => fermi(2 * $.n), 'Two electrons fit in each state in space.'], [($) => fermi($.n * $.cm), 'The Fermi energy does not grow with the size of the piece.']] }),
    ],
    hints: ['Moles per cm³ is the density over the atomic weight.', 'E = 0.0381 (3π²n)^(2/3) eV, with n per nm³.'],
    steps: ($) => [String.raw`$n = \frac{${$.rho}}{${$.A}}\times602.2\times${$.z} = ${n3($.n)}$ per nm³`, String.raw`$E = 0.0381\times(${n3(3 * PI * PI * $.n)})^{2/3} = ${n3($.E)}$ eV`, 'The size of the piece does not enter.'],
    second: ($) => { const n = ((($.rho * 1000) / ($.A * 1e-3)) * 6.02214076e23 * $.z) / 1e27; return { n, E: fermiByCount(n, 2000000) }; },
    close: 0.03, slow: true,
    cases: byHand({ m: 'cu', cm: 1 }, { n: 84.7, E: 7.03 }),
  }),
  base('11', '6.3', 'pauli', {
    title: 'Who can take the photon?', kind: 'conceptual', lab: 'filling', level: 2,
    vars: { q: choice(['43', 'E₄ − E₃'], ['42', 'E₄ − E₂'], ['41', 'E₄ − E₁'], ['32', 'E₃ − E₂']) },
    text: (T) => `Six electrons fill levels 1, 2 and 3 of a box, two in each. A photon arrives with exactly the energy ${T.q}. Which electrons can take it up? Ask only where there is a free place to go.`,
    parts: [pick('a', 'electrons that can take it', [
      ['3', 'Those in level 3', 'Level 4 is empty, and E₄ − E₃ above them.'],
      ['2', 'Those in level 2', 'They would land in level 4, which is empty.'],
      ['1', 'Those in level 1', 'They would land in level 4, which is empty.'],
      ['0', 'None of them', 'The only match is from level 2 to level 3, and level 3 is full.'],
    ], ($) => ({ 43: '3', 42: '2', 41: '1', 32: '0' })[$.q])],
    hints: ['Which pair of levels is that far apart?', 'Is there room in the upper one?'],
    steps: ($) => [{ 43: 'From 3 to 4. Level 4 is empty.', 42: 'From 2 to 4. Level 4 is empty.', 41: 'From 1 to 4. Level 4 is empty.', 32: 'From 2 to 3. Level 3 already holds two.' }[$.q]],
  }),
  base('12', '6.4', 'pairspin', {
    title: 'What the push costs', level: 2,
    vars: { who: choice(...Object.entries(ION).map(([k, v]) => [k, v[2]])) },
    derive: ($) => { const [Z, I] = ION[$.who]; const tot = -(I + RYDBERG * Z * Z); return { Z, I, tot, push: tot + 2 * RYDBERG * Z * Z }; },
    text: (T, $) => `It takes ${$.I} eV to remove one electron from a ${T.who}, in its lowest state. The nucleus has charge Z = ${$.Z}. What is the energy of both electrons together, counted from a bare nucleus? How much of it is the push between them? One electron alone sits at −13.6 Z² eV.`,
    parts: [
      num('tot', ($) => $.tot, 'eV', { label: 'total energy', traps: [[($) => -2 * $.I, 'The second electron costs more: nothing screens it.'], [($) => -2 * RYDBERG * $.Z ** 2, 'That leaves out the push between them.']] }),
      num('push', ($) => $.push, 'eV', { label: 'the push', traps: [[($) => $.tot + RYDBERG * $.Z ** 2, 'With no push there are two electrons at −13.6 Z² each.'], [($) => -$.push, 'A push between like charges raises the energy.']] }),
    ],
    hints: ['Take them off one at a time: first I, then 13.6 Z².', 'Push = total − 2(−13.6 Z²).'],
    steps: ($) => [String.raw`$E = -(${$.I}+13.6\times${$.Z ** 2}) = ${n3($.tot)}$ eV`, String.raw`With no push: $-2\times13.6\times${$.Z ** 2} = ${n3(-2 * RYDBERG * $.Z ** 2)}$ eV`, String.raw`$${n3($.tot)} + ${n3(2 * RYDBERG * $.Z ** 2)} = ${n3($.push)}$ eV`],
    second: ($) => { const one = RYDBERG * $.Z ** 2; const push = one - $.I; return { tot: -2 * one + push, push }; },
    variety: true,
    cases: byHand({ who: 'He' }, { tot: -79.0, push: 29.8 }),
  }),
  base('13', '6.4', 'pairspin', {
    title: 'Two families of levels', lab: 'exchange', level: 2,
    vars: { s: range(-62, -50, 0.5), K: range(0.2, 1.5, 0.05), sum: choice([-68, '−68.0'], [-70, '−70.0']) },
    derive: ($) => { const t = Number(($.s - 2 * $.K).toFixed(2)); const J = ($.s + t) / 2 - $.sum; return { t, J }; },
    text: (T, $) => `An atom has one electron in each of two different levels. Without the push between the electrons the energy would be ${T.sum} eV. Two levels are seen, at −${abs($.s).toFixed(2)} eV and −${abs($.t).toFixed(2)} eV. How large is K, the exchange part of the push? How large is J, the average push? Take K as positive.`,
    parts: [
      num('K', ($) => $.K, 'eV', { label: 'K', traps: [[($) => 2 * $.K, 'The two levels are 2K apart.'], [($) => -$.K, 'K is taken as positive.']] }),
      num('J', ($) => $.J, 'eV', { label: 'J', traps: [[($) => $.s - $.sum, 'That is J + K. Use the middle of the two levels.'], [($) => $.t - $.sum, 'That is J − K. Use the middle of the two levels.']] }),
    ],
    hints: ['E = sum + J ± K.', 'Half the gap is K. The middle of the two lies J above the sum.'],
    steps: ($) => [String.raw`$2K = ${n3($.s - $.t)}$ eV, so $K = ${n3($.K)}$ eV`, String.raw`Middle: $${n3(($.s + $.t) / 2)}$ eV`, String.raw`$J = ${n3(($.s + $.t) / 2)} - (${$.sum}) = ${n3($.J)}$ eV`, 'The lower one is the triplet.'],
    second: ($) => { const J = bisect((j) => 2 * ($.sum + j) - $.s - $.t, 0, 60); return { K: $.s - $.sum - J, J }; },
    cases: byHand({ s: -58, K: 0.5, sum: -68 }, { K: 0.5, J: 9.5 }),
  }),
  base('14', '6.4', 'pairspin', {
    title: 'Count the states of two', level: 3,
    vars: { M: range(2, 7, 1), q: choice(['atom', 'An atom has'], ['dot', 'A quantum dot has']) },
    text: (T) => `${T.q} ${T.M} different states in space open to its electrons. Two electrons go in, and either spin is allowed. How many different states of the pair have total spin 0? How many have total spin 1? Count each of the three directions of a triplet.`,
    derive: ($) => ({ zero: ($.M * ($.M + 1)) / 2, one: (3 * $.M * ($.M - 1)) / 2 }),
    parts: [
      num('zero', ($) => $.zero, 'states', { label: 'spin 0', traps: [[($) => ($.M * ($.M - 1)) / 2, 'A singlet may also have both electrons in one state in space.'], [($) => $.M ** 2, 'Swapping the two gives the same state. Do not count it twice.']] }),
      num('one', ($) => $.one, 'states', { label: 'spin 1', traps: [[($) => $.one / 3, 'Each triplet has three directions.'], [($) => 3 * $.zero, 'A triplet cannot have both electrons in one state in space.']] }),
    ],
    hints: ['Spin 0 goes with ψ₊. Choose two different states, or the same one twice.', 'Spin 1 goes with ψ₋. Choose two different states, then multiply by 3.'],
    steps: ($) => [String.raw`Spin 0: $\frac{${$.M}\times${$.M - 1}}2 + ${$.M} = ${$.zero}$`, String.raw`Spin 1: $3\times\frac{${$.M}\times${$.M - 1}}2 = ${$.one}$`, String.raw`Check: in all $${$.zero + $.one}$, the number of ways to choose 2 from ${2 * $.M} seats.`],
    // Seats: 2M of them. Two up spins belong to triplets alone, one third of all triplets.
    second: ($) => { let [all, upup] = [0, 0]; for (let i = 0; i < 2 * $.M; i++) for (let j = i + 1; j < 2 * $.M; j++) { all++; if (i % 2 && j % 2) upup++; } return { zero: all - 3 * upup, one: 3 * upup }; },
    cases: byHand({ M: 3, q: 'atom' }, { zero: 6, one: 9 }),
  }),
  base('15', '6.4', 'pairspin', {
    title: 'Which total spin?', kind: 'conceptual', lab: 'exchange', level: 2,
    vars: { q: choice(['1s2', 'both are in the same state in space, 1s'], ['1s2s', 'one is in 1s and the other in 2s'], ['upup', 'one is in 1s and the other in 2s, and both are surely up along z'], ['plus', 'one is in 1s and the other in 2s, and their wave in space stays the same when they are swapped']) },
    text: (T) => `An atom has two electrons. You know that ${T.q}. What can their total spin be?`,
    parts: [pick('a', 'total spin', [
      ['0', '0 only', 'The wave in space stays the same under a swap, so the spins must change sign: the singlet.'],
      ['1', '1 only', 'Two ups give ħ along z. Only the triplet has that.'],
      ['01', '0 or 1', 'With two different states in space, both signs are possible. Each goes with its own spin.'],
      ['h', '½ only', 'Two halves add to 0 or 1. A half needs an odd number of electrons.'],
    ], ($) => ({ '1s2': '0', '1s2s': '01', upup: '1', plus: '0' })[$.q])],
    hints: ['The whole wave, space and spin, must change sign.', 'The singlet of spin changes sign. The triplet does not.'],
    steps: ($) => [{ '1s2': 'ψ(1)ψ(2) is the same after a swap. So the spins are the singlet.', '1s2s': 'ψ₊ goes with the singlet and ψ₋ with the triplet. Both exist.', upup: '↑↑ belongs to the triplet.', plus: 'ψ₊ needs the singlet.' }[$.q]],
  }),
  base('16', '6.5', 'entangled', {
    title: 'How often do they agree?', lab: 'bell',
    vars: { th: range(10, 170, 5, '°'), N: range(1000, 9000, 1000) },
    valid: ($) => abs($.th - 90) > 4,
    text: (T) => `Pairs of spins leave a source in the singlet state. The two magnets stand ${T.th}° apart. Write +1 for up and −1 for down. What is the average of the product of the two results? In ${T.N} pairs, about how often do both sides give the same result?`,
    parts: [
      num('E', ($) => -cos($.th * R), '', { label: 'average product', traps: [[($) => cos($.th * R), 'At 0° the two are always opposite, so the average there is −1.'], [($) => -(cos(($.th * R) / 2) ** 2), 'Subtract the chance of opposite results from the chance of equal ones.']] }),
      num('n', ($) => $.N * sin(($.th * R) / 2) ** 2, 'pairs', { label: 'same result', traps: [[($) => $.N * cos(($.th * R) / 2) ** 2, 'Those are opposite.'], [($) => $.N / 2, 'Half is right only at 90°.']] }),
    ],
    hints: ['E = −cos θ.', 'E = P(same) − P(opposite), and the two add to 1.'],
    steps: ($) => [String.raw`$E = -\cos ${$.th}° = ${n3(-cos($.th * R))}$`, String.raw`$P(\text{same}) = (1+E)/2 = \sin^2(${$.th / 2}°) = ${n3(sin(($.th * R) / 2) ** 2)}$`, String.raw`$${$.N}\times${n3(sin(($.th * R) / 2) ** 2)} = ${n3($.N * sin(($.th * R) / 2) ** 2)}$`],
    sim: { scenario: 'base', setup(s, $) { s.a = 0; s.b = $.th; }, read: (c) => ({ E: c.E.ab }) },
    second: ($) => ({ E: matchByAmplitudes(0, $.th * R), n: $.N * sameChance($.th * R) }),
    cases: byHand({ th: 60, N: 1000 }, { E: -0.5, n: 250 }),
  }),
  base('17', '6.5', 'entangled', {
    title: 'Evenly spaced settings', lab: 'bell', level: 3,
    vars: { d: range(10, 80, 2, '°') },
    valid: ($) => $.d !== 30,
    text: (T, $) => `Pairs in the singlet state are measured with a = 0°, b = ${T.d}°, a′ = ${2 * $.d}° and b′ = ${3 * $.d}°. Find E(a, b′), the average product for the two settings farthest apart. Then find S = |E(a, b) − E(a, b′) + E(a′, b) + E(a′, b′)|.`,
    parts: [
      num('far', ($) => -cos(3 * $.d * R), '', { label: 'E(a, b′)', traps: [[($) => cos(3 * $.d * R), 'E = −cos of the angle between them.'], [($) => -cos($.d * R), 'a and b′ are three steps apart.']] }),
      num('S', ($) => abs(3 * cos($.d * R) - cos(3 * $.d * R)), '', { label: 'S', traps: [[($) => abs(3 * cos($.d * R) + cos(3 * $.d * R)), 'E(a, b′) enters with a minus sign.'], [() => 2 * Math.SQRT2, 'That is the most S can be, at steps of 45°.']] }),
    ],
    hints: ['Three of the four pairs are one step apart.', 'S = |−3 cos d + cos 3d|.'],
    steps: ($) => [String.raw`$E(a,b') = -\cos ${3 * $.d}° = ${n3(-cos(3 * $.d * R))}$`, String.raw`The other three: $-\cos ${$.d}° = ${n3(-cos($.d * R))}$`, String.raw`$S = |3\times(${n3(-cos($.d * R))}) - (${n3(-cos(3 * $.d * R))})| = ${n3(abs(3 * cos($.d * R) - cos(3 * $.d * R)))}$`],
    sim: { scenario: 'base', setup(s, $) { s.a = 0; s.b = $.d; s.a2 = 2 * $.d; s.b2 = 3 * $.d; }, read: (c) => ({ far: c.E.ab2, S: c.S }) },
    second: ($) => { const d = $.d * R; return { far: matchByAmplitudes(0, 3 * d), S: chsh(matchByAmplitudes, { a: 0, b: d, a2: 2 * d, b2: 3 * d }) }; },
    variety: true,
    cases: byHand({ d: 40 }, { far: 0.5, S: 2.798 }),
  }),
  base('18', '6.5', 'entangled', {
    title: 'What does the other side see?', kind: 'conceptual', lab: 'bell', level: 2,
    vars: { q: choice(['same', 'The left spin is measured along z and gives up. Now the right one is measured along z'], ['side', 'The left spin is measured along z and gives up. Now the right one is measured along x'], ['quiet', 'The left spin has been measured along z, but nobody tells the right side the result. The right one is measured along z'], ['anti', 'The left spin is measured along z and gives down. Now the right one is measured along z']) },
    text: (T) => `Two spins are in the singlet state, far apart. ${T.q}. What should the right side expect, given what is known there and in this text?`,
    parts: [pick('a', 'the right result', [
      ['down', 'Down, for sure', 'Along one direction the two are always opposite, and the left result is known.'],
      ['up', 'Up, for sure', 'Along one direction the two are always opposite, and the left result is known.'],
      ['half', 'Up or down, half the time each', 'Along x a spin that is sharp along z gives half and half. And without the left result, both answers along z are as likely.'],
      ['faster', 'The result arrives late, once a signal from the left has had time to come', 'The right result does not wait. Nothing that carries a message has to travel.'],
    ], ($) => ({ same: 'down', side: 'half', quiet: 'half', anti: 'up' })[$.q])],
    hints: ['After the left result, which state fits the right spin?', 'Does the right side know the left result?'],
    steps: ($) => [{ same: 'The right spin is now down along z.', side: 'It is down along z, and that is an equal mix of up and down along x.', quiet: 'Half of the left results are up and half are down. So the right sees half and half, as if no one had measured.', anti: 'The right spin is now up along z.' }[$.q]],
  }),
  base('19', '6.5', 'entangled', {
    title: 'A test with noise', lab: 'bell', level: 3,
    vars: { S: range(2.05, 2.8, 0.05), N: range(2000, 20000, 2000) },
    text: (T) => `In a test at the best settings the singlet should give S = 2.828. Some pairs are spoiled on the way and give random results. The test finds S = ${T.S}. What fraction of the pairs is unspoiled? Settings a and b are 45° apart. Of ${T.N} pairs measured there, about how many give the same result on both sides?`,
    derive: ($) => { const V = $.S / (2 * Math.SQRT2); return { V, n: ($.N * (1 - V * Math.SQRT1_2)) / 2 }; },
    parts: [
      num('V', ($) => $.V, '', { label: 'fraction unspoiled', traps: [[($) => 1 - $.V, 'That is the spoiled part.'], [($) => $.S / 4, 'Compare with 2.828, the value for perfect pairs.']] }),
      num('n', ($) => $.n, 'pairs', { label: 'same result', traps: [[($) => $.N * sin(22.5 * R) ** 2, 'That is for perfect pairs. Spoiled ones agree half the time.'], [($) => $.N - $.n, 'Those give opposite results.']] }),
    ],
    hints: ['Random pairs give E = 0. So every average, and S, shrinks by one factor.', 'P(same) = (1 + E)/2, with E = −V cos 45°.'],
    steps: ($) => [String.raw`$V = ${$.S}/2.828 = ${n3($.V)}$`, String.raw`$E(a,b) = -${n3($.V)}\times0.7071 = ${n3(-$.V * Math.SQRT1_2)}$`, String.raw`$${$.N}\times(1-${n3($.V * Math.SQRT1_2)})/2 = ${n3($.n)}$`],
    second: ($) => { const q = { a: 0, a2: PI / 2, b: PI / 4, b2: (3 * PI) / 4 }; const V = bisect((v) => v * chsh(match, q) - $.S, 0, 2); return { V, n: $.N * (V * sameChance(PI / 4) + (1 - V) * 0.5) }; },
    cases: byHand({ S: 2.4, N: 10000 }, { V: 0.8485, n: 2000 }),
  }),
];
