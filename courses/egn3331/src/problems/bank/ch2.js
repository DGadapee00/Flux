/**
 * Strain and material behaviour. Normal and shear strain, Hooke's law, Poisson's ratio, the shear modulus,
 * constants from a test, yield, permanent set, energy, brace rods in US customary units, creep and fatigue.
 * Each numeric answer is computed again a second way.
 */
import { M_PER_FT, M_PER_IN, N_PER_LBF, PA_PER_PSI } from '@flux/subjects/convert.js';
import {
  axialStress, bilinear, circleArea, hookeStrain, lateralStrain, normalStrain, permanentSet,
  resilience, shearModulus, uniaxialVolumeStrain, volumeChange,
} from '@flux/subjects/mechanics/materials.js';
import { braceStrain } from '../../labs/tension-test.js';
import { choice, cite, kase, mc, num, problem, range } from '../kit.js';

const MM = 1e-3;
const KN = 1e3;
const MPA = 1e6;
const GPA = 1e9;
const UE = 1e-6;
const KIP = 1000 * N_PER_LBF;
const E_STEEL = 200e9;
const SY_STEEL = 250e6;
const ET_STEEL = 10e9;
const E_A36 = 29000 * 1000 * PA_PER_PSI;
const D_BRACE = 0.75 * M_PER_IN;

const ch2 = [
  problem({
    id: 'u2.2.normal-strain',
    title: 'Normal strain from a measured stretch',
    exam: 'u2',
    ch: '2',
    lab: 'tension-test',
    src: cite('strain'),
    topics: ['strain'],
    variety: ['unknown'],
    level: 1,
    vars: {
      L: range(100, 400, 10, 'mm', MM),
      delta: range(0.1, 1.2, 0.05, 'mm', MM),
    },
    valid: ($) => {
      const e = normalStrain($.delta, $.L);
      return e >= 0.0004 && e <= 0.008;
    },
    text: (T) => String.raw`A bar of original length $${T.L}$ mm stretches $${T.delta}$ mm under tension. Find the engineering normal strain, in millistrain.`,
    parts: [
      num('eps', ($) => normalStrain($.delta, $.L), 'millistrain', {
        scale: 1e-3,
        label: 'normal strain',
        traps: [
          [($) => normalStrain($.delta, $.L) * 100 * 1e-3, 'That is the strain written as a percent, not in millistrain.'],
          [($) => normalStrain($.delta, $.L) * 1e-3, 'That is the strain as a decimal. The question asks for millistrain.'],
        ],
      }),
    ],
    hints: [
      'Engineering normal strain is the change of length divided by the original length.',
      'A strain of 0.001 is 1 millistrain. Percent is 100 times the decimal strain.',
    ],
    steps: ($, sig) => [
      String.raw`$\varepsilon = \Delta L/L_0 = ${sig($.delta / MM)}\ \mathrm{mm} / ${sig($.L / MM)}\ \mathrm{mm} = ${sig(normalStrain($.delta, $.L))}$.`,
      String.raw`In millistrain that is ${sig(normalStrain($.delta, $.L) / 1e-3)}.`,
    ],
    second: ($) => ({ eps: ($.delta / MM) / ($.L / MM) / 1e-3 }),
    sim: {
      scenario: 'steel',
      setup(s, $) {
        s.L = $.L;
        s.eps = s.peak = normalStrain($.delta, $.L);
        s.given = 'L';
      },
      read: (c) => ({ eps: c.eps }),
    },
    cases: [kase(cite('strain'), { L: 200, delta: 0.2 }, { eps: 1 })],
  }),

  problem({
    id: 'u2.2.hooke',
    title: 'Stress and strain in a round bar',
    exam: 'u2',
    ch: '2',
    lab: 'tension-test',
    src: cite('hooke'),
    topics: ['hooke'],
    variety: ['unknown'],
    level: 1,
    vars: {
      P: range(5, 40, 1, 'kN', KN),
      d: range(16, 40, 1, 'mm', MM),
    },
    valid: ($) => axialStress($.P, circleArea($.d)) < 200e6,
    text: (T) => String.raw`A round bar of diameter $${T.d}$ mm carries $${T.P}$ kN in tension. The modulus is 200 GPa. Find the axial stress and the axial strain.`,
    parts: [
      num('stress', ($) => axialStress($.P, circleArea($.d)), 'MPa', {
        scale: MPA,
        label: 'axial stress',
        traps: [
          [($) => $.P / ($.d * $.d), 'That uses $d^2$ as the area and leaves out $\\pi/4$.'],
          [($) => $.P / (Math.PI * $.d * $.d), 'That uses $\\pi d^2$ and leaves out the 4.'],
        ],
      }),
      num('strain', ($) => hookeStrain(axialStress($.P, circleArea($.d)), E_STEEL), 'millistrain', {
        scale: 1e-3,
        label: 'axial strain',
        traps: [
          [($) => axialStress($.P, circleArea($.d)) / E_STEEL * 100 * 1e-3, 'That is the strain in percent, not millistrain.'],
          [($) => axialStress($.P, circleArea($.d)) / (E_STEEL / 1000), 'That treats the modulus as if it were in MPa.'],
        ],
      }),
    ],
    hints: [
      'Hooke\'s law in one dimension is stress equals modulus times strain. Find the stress from the load and the area first.',
      String.raw`The area of a round bar is $\pi d^2/4$. Strain in millistrain is $1000\,\sigma/E$.`,
    ],
    steps: ($, sig) => {
      const A = circleArea($.d);
      const stress = axialStress($.P, A);
      return [
        String.raw`$A = \pi d^2/4 = ${sig(A / 1e-6)}\ \mathrm{mm^2}$.`,
        String.raw`$\sigma = P/A = ${sig(stress / MPA)}$ MPa.`,
        String.raw`$\varepsilon = \sigma/E = ${sig(stress / MPA)} / ${sig(E_STEEL / GPA)} = ${sig(hookeStrain(stress, E_STEEL) / 1e-3)}$ millistrain.`,
      ];
    },
    // Newtons and square millimetres: 1 N/mm² is 1 MPa. Millistrain is that stress divided by E in GPa.
    second: ($) => {
      const dmm = $.d / MM;
      const Amm = (Math.PI * dmm * dmm) / 4;
      const stress = $.P / Amm;
      return { stress, strain: stress / (E_STEEL / GPA) };
    },
    sim: {
      scenario: 'steel',
      setup(s, $) {
        s.d = $.d;
        s.eps = s.peak = hookeStrain(axialStress($.P, circleArea($.d)), E_STEEL);
        s.given = 'P';
      },
      read: (c) => ({ stress: c.stress, strain: c.eps }),
    },
    cases: [kase(cite('hooke'), { P: 20, d: 20 }, { stress: 63.661977236758126, strain: 0.31830988618379064 })],
  }),

  problem({
    id: 'u2.3.poisson',
    title: 'Lateral strain and volume change',
    exam: 'u2',
    ch: '3',
    lab: 'poisson',
    src: cite('poisson'),
    topics: ['poisson'],
    variety: ['unknown'],
    level: 2,
    vars: {
      eps: range(0.5, 2, 0.1, 'millistrain', 1e-3),
      nu: range(0.25, 0.35, 0.01, '', 1),
    },
    text: (T) => String.raw`A bar is stretched to an axial strain of $${T.eps}$ millistrain. Poisson's ratio is $${T.nu}$. Find the lateral strain and the linear volume strain.`,
    parts: [
      num('lat', ($) => lateralStrain($.nu, $.eps), 'µε', {
        scale: UE,
        label: 'lateral strain',
        traps: [
          [($) => $.nu * $.eps, 'The lateral strain is negative in tension. The minus sign from Poisson\'s ratio was dropped.'],
          [($) => -$.eps / $.nu, 'That divides by $\\nu$ instead of multiplying.'],
        ],
      }),
      num('vol', ($) => uniaxialVolumeStrain($.eps, $.nu), 'µε', {
        scale: UE,
        label: 'volume strain',
        traps: [
          [($) => $.eps * (1 - $.nu), 'The linear volume change is $\\varepsilon(1-2\\nu)$, with a 2.'],
          [($) => $.eps * (1 + 2 * $.nu), 'The side strains are contractions, so they subtract.'],
        ],
      }),
    ],
    hints: [
      'Poisson\'s ratio turns axial strain into lateral strain, with a minus sign in tension.',
      String.raw`Add the three edge strains. Two of them are $-\nu\varepsilon$, so the volume strain is $\varepsilon(1-2\nu)$.`,
    ],
    steps: ($, sig) => [
      String.raw`$\varepsilon_{lat} = -\nu\varepsilon = -${sig($.nu)}\times ${sig($.eps / 1e-3)}\ \mathrm{millistrain} = ${sig(lateralStrain($.nu, $.eps) / UE)}\ \mu\varepsilon$.`,
      String.raw`$\Delta V/V \approx \varepsilon(1-2\nu) = ${sig(uniaxialVolumeStrain($.eps, $.nu) / UE)}\ \mu\varepsilon$.`,
    ],
    second: ($) => ({
      lat: (-$.nu * $.eps) / UE,
      vol: ($.eps - 2 * $.nu * $.eps) / UE,
    }),
    sim: {
      scenario: 'steel',
      setup(s, $) {
        s.eps = $.eps;
        s.nu = $.nu;
        s.given = 'eps nu';
      },
      read: (c) => ({ lat: c.lateral, vol: c.linear }),
    },
    cases: [kase(cite('poisson'), { eps: 1, nu: 0.3 }, { lat: -300, vol: 400 })],
  }),

  problem({
    id: 'u2.3.shear-modulus',
    title: 'Shear modulus from E and Poisson',
    exam: 'u2',
    ch: '3',
    lab: 'poisson',
    src: cite('poisson'),
    topics: ['shear-modulus'],
    variety: ['representation'],
    level: 2,
    vars: {
      E: range(70, 210, 10, 'GPa', GPA),
      nu: range(0.25, 0.35, 0.01, '', 1),
    },
    text: (T) => String.raw`An isotropic material has modulus $${T.E}$ GPa and Poisson's ratio $${T.nu}$. Find the shear modulus $G$.`,
    parts: [
      num('G', ($) => shearModulus($.E, $.nu), 'GPa', {
        scale: GPA,
        label: 'shear modulus',
        traps: [
          [($) => $.E / (2 * (1 - $.nu)), 'The denominator is $2(1+\\nu)$, not $2(1-\\nu)$.'],
          [($) => $.E / (1 + $.nu), 'The 2 in the denominator was left out.'],
        ],
      }),
    ],
    hints: [
      'For an isotropic linear material the shear modulus is fixed once E and Poisson\'s ratio are known.',
      String.raw`For an isotropic solid only two of $E$, $G$ and $\nu$ are independent. The link between them has $1+\nu$ in it.`,
    ],
    steps: ($, sig) => [
      String.raw`An isotropic material has only two independent constants, so $G = E/2(1+\nu)$.`,
      String.raw`$2(1+\nu) = 2(1 + ${sig($.nu)}) = ${sig(2 * (1 + $.nu))}$.`,
      String.raw`$G = ${sig($.E / GPA)}/${sig(2 * (1 + $.nu))} = ${sig(shearModulus($.E, $.nu) / GPA)}$ GPa.`,
    ],
    second: ($) => ({ G: ($.E / GPA) / (2 * (1 + $.nu)) }),
    sim: {
      scenario: 'shear',
      setup(s, $) { s.nu = $.nu; s.E = $.E; },
      read: (c) => ({ G: c.tau / c.gamma }),
    },
    cases: [kase(cite('poisson'), { E: 200, nu: 0.3 }, { G: 76.92307692307692 })],
  }),

  problem({
    id: 'u2.3.permanent-set',
    title: 'Permanent set after unloading',
    exam: 'u2',
    ch: '3',
    lab: 'tension-test',
    src: cite('stress-strain-curve'),
    topics: ['stress-strain-curve', 'yield'],
    variety: ['unknown'],
    level: 3,
    vars: {
      eps: range(4, 15, 0.2, 'millistrain', 1e-3),
    },
    text: (T) => String.raw`A mild steel is pulled to a strain of $${T.eps}$ millistrain and then unloaded. Take $E = 200$ GPa, a sharp yield at 250 MPa, and a tangent modulus of 10 GPa after yield. Find the permanent set.`,
    parts: [
      num('set', ($) => {
        const b = bilinear($.eps, E_STEEL, SY_STEEL, ET_STEEL);
        return permanentSet($.eps, b.stress, E_STEEL);
      }, 'µε', {
        scale: UE,
        label: 'permanent set',
        traps: [
          [($) => $.eps, 'That is the total strain. Unloading recovers $\\sigma/E$.'],
          [($) => $.eps - SY_STEEL / E_STEEL, 'That subtracts only the strain at yield. The stress at unloading is above 250 MPa, so the recovered strain is larger.'],
        ],
      }),
    ],
    hints: [
      'Unload along the original modulus, not along the tangent modulus.',
      'Find the stress on the bilinear curve at the peak strain. The permanent set is that strain minus stress over E.',
    ],
    steps: ($, sig) => {
      const b = bilinear($.eps, E_STEEL, SY_STEEL, ET_STEEL);
      const set = permanentSet($.eps, b.stress, E_STEEL);
      return [
        String.raw`Yield strain $= \sigma_Y/E = ${sig((SY_STEEL / E_STEEL) / 1e-3)}$ millistrain, so this point is past yield.`,
        String.raw`$\sigma = 250 + 10( ${sig($.eps / 1e-3)} - 1.25 ) = ${sig(b.stress / MPA)}$ MPa.`,
        String.raw`$\varepsilon_p = \varepsilon - \sigma/E = ${sig(set / UE)}\ \mu\varepsilon$.`,
      ];
    },
    second: ($) => {
      const ey = SY_STEEL / E_STEEL;
      const stress = SY_STEEL + ET_STEEL * ($.eps - ey);
      return { set: ($.eps - stress / E_STEEL) / UE };
    },
    sim: {
      scenario: 'yielded',
      setup(s, $) {
        s.eps = s.peak = $.eps;
      },
      read: (c) => ({ set: c.set }),
    },
    cases: [kase(cite('stress-strain-curve'), { eps: 10 }, { set: 8312.5 })],
  }),

  problem({
    id: 'u2.2.brace-english',
    title: 'Elongation of an A36 brace rod',
    exam: 'u2',
    ch: '2',
    lab: 'tension-test',
    src: cite('hooke'),
    topics: ['hooke', 'english'],
    variety: ['configuration'],
    level: 2,
    vars: {
      P: range(2, 12, 0.5, 'kip', KIP),
      L: range(6, 18, 0.5, 'ft', M_PER_FT),
    },
    text: (T) => String.raw`An ASTM A36 brace rod is 3/4 in in diameter and $${T.L}$ ft long. It carries $${T.P}$ kip in tension, below yield. Take $E = 29{,}000$ ksi, the AISC value for structural steel. Find the elongation.`,
    parts: [
      num('delta', ($) => ($.P * $.L) / (circleArea(D_BRACE) * E_A36), 'in', {
        scale: M_PER_IN,
        label: 'elongation',
        traps: [
          [($) => {
            const kip = $.P / KIP;
            const feet = $.L / M_PER_FT;
            const A = (Math.PI * 0.75 * 0.75) / 4;
            return (kip * feet) / (A * 29000) * M_PER_IN;
          }, 'The length was left in feet. $AE$ is in kip and inches, so the length has to be in inches.'],
          [($) => {
            const kip = $.P / KIP;
            const inches = $.L / M_PER_IN;
            return (kip * inches) / (0.75 * 29000) * M_PER_IN;
          }, 'The diameter was used as the area. The area is $\\pi d^2/4$.'],
        ],
      }),
    ],
    hints: [
      'Below yield the elongation is $PL/AE$. Stay in kip and inches, or convert everything to one system.',
      'The area is $\\pi d^2/4$, and 1 ft is 12 in.',
    ],
    steps: ($, sig) => {
      const A = (Math.PI * 0.75 * 0.75) / 4;
      const inches = $.L / M_PER_IN;
      const kip = $.P / KIP;
      return [
        String.raw`$A = \pi(0.75)^2/4 = ${sig(A)}\ \mathrm{in^2}$.`,
        String.raw`$\delta = PL/AE = (${sig(kip)})(${sig(inches)}) / (${sig(A)}\times 29000) = ${sig(kip * inches / (A * 29000))}$ in.`,
      ];
    },
    second: ($) => {
      const A = (Math.PI * 0.75 * 0.75) / 4;
      return { delta: ($.P / KIP) * ($.L / M_PER_IN) / (A * 29000) };
    },
    sim: {
      scenario: 'service',
      setup(s, $) {
        s.L = $.L;
        s.eps = s.peak = braceStrain($.P);
        s.given = 'P L';
      },
      read: (c) => ({ delta: c.delta }),
    },
    cases: [kase(cite('hooke'), { P: 8, L: 10 }, { delta: 0.07493087895452911 })],
  }),

  problem({
    id: 'u2.2.unload',
    title: 'What unloading leaves behind',
    exam: 'u2',
    ch: '2',
    lab: 'tension-test',
    src: cite('stress-strain-curve'),
    kind: 'conceptual',
    topics: ['stress-strain-curve'],
    variety: ['configuration'],
    level: 2,
    vars: {
      eps: range(0.2, 8, 0.1, 'millistrain', 1e-3),
    },
    text: (T) => String.raw`A mild steel bar is pulled to $${T.eps}$ millistrain and then unloaded. Yield is at 1.25 millistrain. What happens to the length?`,
    parts: [
      mc('which', [
        ['origin', 'It returns to its original length.', 'Unloading follows E. From below yield that line runs back to the origin.'],
        ['set', 'It keeps a permanent set.', 'Past yield the unload line is parallel to E and meets zero stress at a strain above zero.'],
        ['stays', 'The stress stays at the yield stress after the load is gone.', 'A removed load means zero stress. Yield is a stress reached while the load was on.'],
        ['grows', 'The bar keeps getting longer after the load is gone.', 'With the load gone there is no force left to stretch it further.'],
      ], ($) => ($.eps > SY_STEEL / E_STEEL ? 'set' : 'origin')),
    ],
    hints: [
      'Unloading follows the elastic modulus, whether or not the bar has yielded.',
      'A permanent set is the strain left at zero stress. It appears only if the peak point was past yield.',
    ],
    steps: ($) => [
      $.eps > SY_STEEL / E_STEEL
        ? 'The peak is past 1.25 millistrain, so the unload line misses the origin. A permanent set remains.'
        : 'The peak is under 1.25 millistrain, so the unload line is the loading line. The length returns.',
    ],
    second: ($) => ({ which: $.eps > SY_STEEL / E_STEEL ? 'set' : 'origin' }),
    sim: {
      scenario: 'steel',
      setup(s, $) {
        // The bar is shown held at its peak. Letting go is the question.
        s.eps = s.peak = $.eps;
      },
      read: (c) => ({ which: c.set > 1e-5 ? 'set' : 'origin' }),
    },
    cases: [
      kase(cite('stress-strain-curve'), { eps: 10 }, { which: 'set' }),
      kase(cite('stress-strain-curve'), { eps: 0.5 }, { which: 'origin' }),
    ],
  }),

  problem({
    id: 'u2.3.incompressible',
    title: 'What a pull does to the volume',
    exam: 'u2',
    ch: '3',
    lab: 'poisson',
    src: cite('poisson'),
    kind: 'conceptual',
    topics: ['poisson'],
    variety: ['representation'],
    level: 1,
    vars: {
      eps: range(0.4, 3, 0.1, 'millistrain', 1e-3),
      nu: choice([0, '0'], [0.3, '0.30'], [0.5, '0.50']),
    },
    text: (T) => String.raw`A bar is stretched to $${T.eps}$ millistrain. Its Poisson's ratio is ${T.nu}. What happens to its volume?`,
    parts: [
      mc('vol', [
        ['zero', 'It stays the same.', 'The volume strain is ε(1−2ν). That is zero only at ν = 1/2.'],
        ['grows', 'It grows, by less than the strain along the bar.', 'That needs sides that draw in, but not enough to cancel the stretch: ν between 0 and 1/2.'],
        ['shrinks', 'It shrinks.', 'A pull shrinks the volume only if ν is above 1/2. Ordinary solids are not like that.'],
        ['same', 'It grows by the full strain along the bar.', 'That needs ν = 0, when the sides do not move at all.'],
      ], ($) => ($.nu === 0.5 ? 'zero' : $.nu === 0 ? 'same' : 'grows')),
    ],
    hints: [
      'Add up what the three sides do: one grows by ε and two shrink by νε.',
      'The sum is ε(1 − 2ν). Put the value of ν in.',
    ],
    steps: ($) => [
      String.raw`$\Delta V/V \approx \varepsilon(1-2\nu)$ with $\nu = ${$.nu}$.`,
      $.nu === 0.5 ? 'The two sides take back all that the length gains.'
        : $.nu === 0 ? 'With ν = 0 the sides do not move, so the volume grows by all of ε.'
          : 'The factor is 0.4, so the volume grows by 0.4 of the strain along the bar.',
    ],
    second: ($) => ({ vol: $.nu === 0.5 ? 'zero' : $.nu === 0 ? 'same' : 'grows' }),
    sim: {
      scenario: 'steel',
      setup(s, $) {
        s.nu = $.nu;
        s.eps = 0.001;
        s.given = 'nu';
      },
      read: (c) => ({ vol: Math.abs(c.linear) < 1e-9 ? 'zero' : Math.abs(c.linear - c.eps) < 1e-9 ? 'same' : 'grows' }),
    },
    cases: [
      kase(cite('poisson'), { eps: 1, nu: 0.5 }, { vol: 'zero' }),
      kase(cite('poisson'), { eps: 1, nu: 0.3 }, { vol: 'grows' }),
    ],
  }),

  problem({
    id: 'u2.3.fatigue',
    title: 'Reading an endurance limit, and creep',
    exam: 'u2',
    ch: '3',
    lab: null,
    src: cite('fatigue'),
    kind: 'conceptual',
    topics: ['fatigue', 'creep'],
    variety: ['configuration'],
    level: 2,
    vars: {
      limit: range(140, 260, 5, 'MPa', MPA),
      side: choice(['below', '40 MPa under that limit'], ['above', '40 MPa over that limit']),
    },
    text: (T, $, sig) => {
      const amp = $.side === 'above' ? $.limit + 40e6 : $.limit - 40e6;
      return String.raw`A steel's fully reversed endurance limit is stated as $${T.limit}$ MPa. The stress amplitude in service is $${sig(amp / MPA)}$ MPa, which is ${T.side}. Separately, a steel bolt at room temperature is held at 60% of yield. What does this course's model say?`;
    },
    parts: [
      mc('life', [
        ['runs', 'It can run for any number of cycles without a fatigue failure.', 'Below the stated endurance limit the S–N model does not predict a finite life.'],
        ['fails', 'A fatigue crack is expected if the cycles go on long enough.', 'Above the endurance limit the S–N curve assigns a finite life.'],
        ['yields', 'It yields on the first half-cycle.', 'Both amplitudes are under a typical mild-steel yield. The question is about repeated stress, not the first peak.'],
        ['creeps', 'The failure would be creep, not fatigue.', 'Creep is time at temperature under a steady load. This part is a fully reversed cycle.'],
      ], ($) => ($.side === 'above' ? 'fails' : 'runs')),
      mc('creep', [
        ['holds', 'The bolt keeps its length. Creep is left out at room temperature.', 'The course model treats steel at room temperature as elastic, or elastic-plastic, with no creep strain.'],
        ['grows', 'The bolt creeps longer at a steady rate.', 'That is the high-temperature behaviour. It is not the room-temperature model.'],
        ['shrinks', 'The bolt creeps shorter because the load is below yield.', 'Creep under a pull only lengthens a bar. Being under yield does not reverse it.'],
        ['relaxes', 'The stress falls to zero while the length is held.', 'Relaxation needs a fixed length and a creeping material. This bolt is free to hold its load, and the model includes no creep.'],
      ], 'holds'),
    ],
    hints: [
      'An endurance limit is a stress amplitude below which the stated S–N model predicts no fatigue failure.',
      'Creep in this course is a high-temperature, long-time strain. Room-temperature steel under a steady load is not given a creep rate.',
    ],
    steps: ($, sig) => [
      $.side === 'above'
        ? `${sig(($.limit + 40e6) / MPA)} MPa is above the stated ${sig($.limit / MPA)} MPa endurance limit, so the model expects a finite fatigue life.`
        : `${sig(($.limit - 40e6) / MPA)} MPa is below the stated ${sig($.limit / MPA)} MPa endurance limit, so the model expects the steel to run.`,
      'At room temperature the model gives the bolt no creep strain. The length stays where the elastic (or plastic) response put it.',
    ],
    second: ($) => ({ life: $.side === 'above' ? 'fails' : 'runs', creep: 'holds' }),
    cases: [
      kase(cite('fatigue'), { limit: 180, side: 'below' }, { life: 'runs', creep: 'holds' }),
      kase(cite('creep'), { limit: 180, side: 'above' }, { life: 'fails', creep: 'holds' }),
    ],
  }),
  problem({
    id: 'u2.2.rigid-bar',
    title: 'A rigid bar hung on a wire',
    exam: 'u2',
    ch: '2',
    lab: null,
    src: cite('hooke'),
    topics: ['hooke'],
    variety: ['configuration'],
    level: 3,
    vars: {
      P: range(2, 10, 0.5, 'kN', KN),
      a: range(0.5, 1.2, 0.1, 'm', 1),
      b: range(1.5, 2.5, 0.25, 'm', 1),
      L: range(1, 2.5, 0.25, 'm', 1),
      dw: range(8, 14, 1, 'mm', MM),
    },
    derive: ($) => {
      const A = circleArea($.dw);
      const T = ($.P * $.b) / $.a;
      const stretch = (T * $.L) / (A * E_STEEL);
      return { A, T, sigma: T / A, stretch, drop: stretch * ($.b / $.a) };
    },
    valid: ($) => $.sigma < 200 * MPA,
    text: (T) => String.raw`A rigid horizontal bar is pinned to a wall at A. A vertical steel wire ($E = 200$ GPa), $${T.L}$ m long and $${T.dw}$ mm in diameter, holds it up at C, $${T.a}$ m from A. A load of $${T.P}$ kN hangs at the bar's end B, $${T.b}$ m from A. Find the stress in the wire, its stretch, and how far B drops.`,
    parts: [
      num('sigma', ($) => $.sigma, 'MPa', {
        scale: MPA,
        label: 'wire stress',
        traps: [
          [($) => $.P / $.A, 'That gives the wire the load itself. The bar is a lever: moments about A set the wire force.'],
        ],
      }),
      num('stretch', ($) => $.stretch, 'mm', { scale: MM, label: 'wire stretch' }),
      num('drop', ($) => $.drop, 'mm', {
        scale: MM,
        label: 'drop at B',
        traps: [
          [($) => $.stretch, 'That is the wire\'s stretch, at C. The bar turns about A, so B, farther out, drops more.'],
        ],
      }),
    ],
    hints: [
      'Three facts: equilibrium of the bar about its pin, Hooke\'s law for the wire, and the geometry of a rigid bar turning about A.',
      'The bar turns through one small angle. Every point drops in proportion to its distance from A.',
    ],
    steps: ($, sig) => [
      String.raw`Moments about A: $T a = P b$, so $T = ${sig($.T / KN)}$ kN and $\sigma = T/A = ${sig($.sigma / MPA)}$ MPa.`,
      String.raw`The wire stretches $\sigma L/E = ${sig($.stretch / MM)}$ mm, so C drops that much.`,
      String.raw`The bar turns about A: B drops $(b/a)$ times as much, $${sig($.drop / MM)}$ mm.`,
    ],
    second: ($) => {
      // Energy: the load's work, P δ_B / 2, equals the wire's stored T²L/(2AE).
      const A = circleArea($.dw);
      const T = ($.P * $.b) / $.a;
      const U = (T * T * $.L) / (2 * A * E_STEEL);
      return { sigma: T / A / MPA, stretch: (T * $.L) / (A * E_STEEL) / MM, drop: (2 * U) / $.P / MM };
    },
    cases: [kase(cite('hooke'), { P: 5, a: 0.8, b: 2, L: 1.5, dw: 10 }, { sigma: 159.15494309189535, stretch: 1.1936620731892151, drop: 2.983155182973038 })],
  }),

  problem({
    id: 'u2.3.squeeze',
    title: 'Pulling a rod thin enough to pass',
    exam: 'u2',
    ch: '3',
    lab: null,
    src: cite('poisson'),
    topics: ['poisson'],
    variety: ['unknown'],
    level: 3,
    vars: {
      mat: choice(['steel', 'steel (E = 200 GPa, ν = 0.30)'], ['al', 'aluminium (E = 70 GPa, ν = 0.33)']),
      d: range(10, 30, 2, 'mm', MM),
      shrink: range(2, 8, 0.5, 'µm', 1e-6),
      L: range(0.5, 2, 0.25, 'm', 1),
    },
    derive: ($) => {
      const [E, nu] = $.mat === 'steel' ? [200e9, 0.3] : [70e9, 0.33];
      const A = circleArea($.d);
      const P = ($.shrink * Math.PI * $.d * E) / (4 * nu);
      return { E, nu, A, P, sigma: P / A, stretch: (P * $.L) / (A * E) };
    },
    valid: ($) => $.sigma < ($.mat === 'steel' ? 220e6 : 200e6) && $.sigma > 30e6,
    text: (T) => String.raw`A round ${T.mat} rod, $${T.d}$ mm in diameter and $${T.L}$ m long, must be pulled until its diameter shrinks by $${T.shrink}\ \mu$m. What axial tension does that take, what is the axial stress, and how much does the rod lengthen?`,
    parts: [
      num('P', ($) => $.P, 'kN', {
        scale: KN,
        label: 'tension',
        traps: [
          [($) => ($.shrink / $.d) * $.E * $.A, 'That treats the diameter change as the axial strain. The axial strain is the lateral one divided by $\\nu$.'],
          [($) => ($.shrink / ($.d / 2) / $.nu) * $.E * $.A, 'That divides the change in diameter by the radius. Strain is the change over the original diameter.'],
        ],
      }),
      num('sigma', ($) => $.sigma, 'MPa', { scale: MPA, label: 'axial stress' }),
      num('stretch', ($) => $.stretch, 'mm', { scale: MM, label: 'lengthening' }),
    ],
    hints: [
      'Turn the diameter change into a lateral strain. Poisson\'s ratio links it to the axial strain that a tension produces.',
      String.raw`$\varepsilon_{\text{lat}} = -\Delta d/d$ and $\varepsilon_{\text{lat}} = -\nu\varepsilon_{\text{ax}}$. Hooke's law then gives the stress, and the area gives the force.`,
    ],
    steps: ($, sig) => [
      String.raw`Lateral strain: $\Delta d/d = ${sig(($.shrink / $.d) / 1e-6)}\times 10^{-6}$. Axial strain: that over $\nu$, $${sig(($.shrink / $.d / $.nu) / 1e-6)}\times 10^{-6}$.`,
      String.raw`$\sigma = E\varepsilon = ${sig($.sigma / MPA)}$ MPa, and $P = \sigma A = ${sig($.P / KN)}$ kN.`,
      String.raw`Lengthening: $\varepsilon L = ${sig($.stretch / MM)}$ mm.`,
    ],
    second: ($) => {
      // Forward check: this tension, through Hooke and Poisson, shrinks the diameter by exactly the target.
      const P = ($.shrink * Math.PI * $.d * $.E) / (4 * $.nu);
      const A = circleArea($.d);
      const epsAx = hookeStrain(P / A, $.E);
      return { P: P / KN, sigma: (P / A) / MPA, stretch: (epsAx * $.L) / MM };
    },
    cases: [kase(cite('poisson'), { mat: 'steel', d: 20, shrink: 6, L: 1 }, { P: 62.83185307179587, sigma: 200, stretch: 1 })],
  }),

  problem({
    id: 'u2.2.corner',
    title: 'A corner that is no longer square',
    exam: 'u2',
    ch: '2',
    lab: 'poisson',
    src: cite('strain'),
    topics: ['strain'],
    variety: ['unknown'],
    level: 1,
    vars: { h: range(100, 600, 20, 'mm', MM), slide: range(0.1, 0.8, 0.05, 'mm', MM) },
    valid: ($) => $.slide / $.h > 0.0004 && $.slide / $.h < 0.0022,
    text: (T) => String.raw`A steel plate stands $${T.h}$ mm tall on a fixed bottom edge. A load along its top edge slides that edge $${T.slide}$ mm sideways. Find the shear strain, in millistrain, and the angle the corner has lost, in degrees.`,
    parts: [
      num('g', ($) => $.slide / $.h, 'millistrain', { scale: 1e-3, label: 'shear strain', traps: [[($) => $.slide / (2 * $.h), 'That is half of it: the strain along a diagonal. The shear strain is the whole angle.']] }),
      num('deg', ($) => Math.atan($.slide / $.h), '°', { scale: Math.PI / 180, abs: 1e-5, label: 'angle lost', traps: [[($) => (($.slide / $.h) * Math.PI) / 180, 'That is the angle in radians. Turn it into degrees with $180/\\pi$.']] }),
    ],
    hints: ['Shear strain is the change of a right angle. The slide is one side of a thin triangle and the height is the other.', String.raw`$\gamma \approx \delta/h$ is in radians. One radian is $180/\pi$ degrees.`],
    steps: ($, sig) => [
      String.raw`$\gamma = \delta/h = ${sig($.slide / MM)}/${sig($.h / MM)} = ${sig($.slide / $.h)}$, or ${sig($.slide / $.h / 1e-3)} millistrain.`,
      String.raw`In degrees that is $${sig($.slide / $.h)}\times 180/\pi = ${sig((($.slide / $.h) * 180) / Math.PI)}°$. You would not see it.`,
    ],
    // The corner angle that is left, from the two edges as vectors.
    second: ($) => {
      const [a, b] = [[1, 0], [$.slide, $.h]];
      const lost = Math.asin((a[0] * b[0] + a[1] * b[1]) / Math.hypot(...b));
      return { g: Math.tan(lost) / 1e-3, deg: (lost * 180) / Math.PI };
    },
    sim: { scenario: 'shear', setup(s, $) { s.tau = ($.slide / $.h) * shearModulus(s.E, s.nu); }, read: (c) => ({ g: c.gamma, deg: Math.atan(c.gamma) }) },
    cases: [kase(cite('strain'), { h: 200, slide: 0.2 }, { g: 1, deg: 0.05729575786 })],
  }),

  problem({
    id: 'u2.2.pad',
    title: 'A rubber pad under a machine',
    exam: 'u2',
    ch: '2',
    lab: null,
    src: cite('shear-stress'),
    topics: ['shear-modulus'],
    variety: ['configuration'],
    level: 2,
    vars: { V: range(100, 600, 20, 'N', 1), a: range(60, 120, 10, 'mm', MM), b: range(40, 80, 10, 'mm', MM), h: range(10, 30, 2, 'mm', MM), G: range(0.6, 1.2, 0.1, 'MPa', MPA) },
    derive: ($) => { const tau = $.V / ($.a * $.b); return { tau, g: tau / $.G, slide: (tau / $.G) * $.h }; },
    valid: ($) => $.g > 0.03 && $.g < 0.15,
    text: (T) => String.raw`A machine foot sits on a rubber pad glued to the floor. The pad is $${T.a}$ mm by $${T.b}$ mm from above and $${T.h}$ mm thick, with a shear modulus of $${T.G}$ MPa. The machine pushes sideways on it with $${T.V}$ N. Find the shear stress in the pad and how far the foot slides.`,
    parts: [
      num('tau', ($) => $.tau, 'kPa', { scale: KN, label: 'shear stress', traps: [[($) => $.V / ($.a * $.h), 'That is the area of the pad seen from the side. The push is spread over the face it is glued by.']] }),
      num('slide', ($) => $.slide, 'mm', { scale: MM, label: 'slide', traps: [[($) => $.g * $.a, 'The strain acts through the thickness of the pad, not along its length.']] }),
    ],
    hints: ['The sideways push lies in the glued face. That face is the area that carries it.', String.raw`$\tau = G\gamma$ gives the angle. The slide is that angle times the thickness.`],
    steps: ($, sig) => [
      String.raw`$\tau = V/A = ${sig($.V)}/(${sig($.a)}\times${sig($.b)}) = ${sig($.tau / KN)}$ kPa.`,
      String.raw`$\gamma = \tau/G = ${sig($.tau / KN)}/${sig($.G / KN)} = ${sig($.g)}$.`,
      String.raw`$\delta = \gamma h = ${sig($.g)}\times ${sig($.h / MM)} = ${sig($.slide / MM)}$ mm.`,
    ],
    // As a spring: stiffness GA/h, and the work done against it gives the stress back.
    second: ($) => { const k = ($.G * $.a * $.b) / $.h; const x = $.V / k; const U = 0.5 * $.V * x; return { slide: x / MM, tau: Math.sqrt((2 * $.G * U) / ($.a * $.b * $.h)) / KN }; },
    cases: [kase(cite('shear-stress'), { V: 400, a: 100, b: 50, h: 20, G: 1 }, { tau: 80, slide: 1.6 })],
  }),

  problem({
    id: 'u2.2.modulus',
    title: 'The modulus from one reading',
    exam: 'u2',
    ch: '2',
    lab: null,
    src: cite('hooke'),
    topics: ['hooke'],
    variety: ['unknown'],
    level: 2,
    vars: { P: range(4, 30, 1, 'kN', KN), d: range(10, 20, 1, 'mm', MM), L: range(50, 250, 25, 'mm', MM), delta: range(0.03, 0.3, 0.01, 'mm', MM) },
    derive: ($) => { const sigma = axialStress($.P, circleArea($.d)); return { sigma, eps: $.delta / $.L, E: (sigma * $.L) / $.delta }; },
    valid: ($) => $.sigma < 200e6 && $.sigma > 40e6 && $.E > 65e9 && $.E < 212e9,
    text: (T) => String.raw`A round test bar is $${T.d}$ mm in diameter. Two marks on it are $${T.L}$ mm apart. Under $${T.P}$ kN, still on the straight part of the curve, the marks have moved $${T.delta}$ mm further apart. Find the stress and the modulus $E$.`,
    parts: [
      num('sigma', ($) => $.sigma, 'MPa', { scale: MPA, label: 'stress' }),
      num('E', ($) => $.E, 'GPa', { scale: GPA, label: 'modulus', traps: [[($) => $.sigma / ($.delta / MM), 'That divides by the stretch in mm. Divide by the strain: the stretch over the length between the marks.'], [($) => $.E / 4, 'The area looks four times too large. Use $\\pi d^2/4$.']] }),
    ],
    hints: ['The modulus is the slope: stress over strain. You need each of them from the reading.', String.raw`$\sigma = P/A$ and $\varepsilon = \Delta L/L_0$, with $L_0$ the length between the marks.`],
    steps: ($, sig) => [
      String.raw`$A = \pi d^2/4 = ${sig(circleArea($.d) / 1e-6)}\ \mathrm{mm^2}$, so $\sigma = P/A = ${sig($.sigma / MPA)}$ MPa.`,
      String.raw`$\varepsilon = ${sig($.delta / MM)}/${sig($.L / MM)}$, which is ${sig($.eps / 1e-3)} millistrain.`,
      String.raw`$E = \sigma/\varepsilon = ${sig($.sigma / MPA)}/${sig($.eps / 1e-3)} = ${sig($.E / GPA)}$ GPa. One MPa for each millistrain is 1 GPa.`,
    ],
    // The bar as a spring: E = kL/A, with k the load over the stretch, in N and mm.
    second: ($) => { const A = Math.PI * ($.d / MM / 2) ** 2; const k = $.P / ($.delta / MM); return { sigma: $.P / A, E: (k * ($.L / MM)) / A / 1e3 }; },
    cases: [kase(cite('hooke'), { P: 10, d: 10, L: 100, delta: 0.1 }, { sigma: 127.3239544735, E: 127.3239544735 })],
  }),

  problem({
    id: 'u2.2.compare',
    title: 'Swap the bar',
    exam: 'u2',
    ch: '2',
    lab: null,
    src: cite('hooke'),
    kind: 'conceptual',
    topics: ['hooke'],
    variety: ['configuration'],
    level: 1,
    vars: {
      swap: choice(['strong', 'a steel with twice the yield strength'], ['al', 'an aluminium alloy, with a third of the modulus'], ['thick', 'the same steel at twice the diameter'], ['long', 'the same steel at twice the length']),
      P: range(5, 20, 1, 'kN', KN),
    },
    text: (T) => String.raw`A mild steel bar holds $${T.P}$ kN, well below yield. It is swapped for ${T.swap}. Nothing else changes. What happens to the stretch?`,
    parts: [mc('d', [
      ['same', 'It stays the same.', 'That is right only if $E$, $L$ and the area all stay as they were.'],
      ['three', 'It is three times as large.', 'That needs a modulus three times smaller.'],
      ['quarter', 'It is a quarter as large.', 'That needs four times the area.'],
      ['twice', 'It is twice as large.', 'That needs twice the length.'],
      ['half', 'It is half as large.', 'Nothing in $PL/AE$ has halved here. Yield strength is not in it, and the area goes with the square of the diameter.'],
    ], ($) => ({ strong: 'same', al: 'three', thick: 'quarter', long: 'twice' })[$.swap])],
    hints: ['Write the stretch below yield as $PL/AE$. Which of those four has changed?', 'Strength says when a bar yields. Stiffness says how far it moves before that.'],
    steps: ($) => [({
      strong: 'Yield strength is not in $PL/AE$. Every steel has nearly the same $E$, so a stronger steel stretches the same amount. It can carry more before it yields.',
      al: 'The stretch is $PL/AE$. A third of the modulus gives three times the stretch.',
      thick: 'Twice the diameter is four times the area, so the stretch is a quarter.',
      long: 'The strain is the same and there is twice the length to stretch.',
    })[$.swap]],
    second: ($) => { const f = { strong: [1, 1, 1], al: [1, 1, 1 / 3], thick: [1, 4, 1], long: [2, 1, 1] }[$.swap]; const x = f[0] / (f[1] * f[2]); return { d: x > 2.5 ? 'three' : x > 1.5 ? 'twice' : x > 0.9 ? 'same' : 'quarter' }; },
    cases: [kase(cite('hooke'), { swap: 'strong', P: 10 }, { d: 'same' }), kase(cite('hooke'), { swap: 'thick', P: 10 }, { d: 'quarter' })],
  }),

  problem({
    id: 'u2.2.stiff-strong',
    title: 'Strong enough and stiff enough',
    exam: 'u2',
    ch: '2',
    lab: null,
    src: cite('hooke'),
    topics: ['hooke'],
    variety: ['configuration'],
    level: 3,
    vars: {
      P: range(10, 60, 2, 'kN', KN), L: range(1, 4, 0.25, 'm', 1), allow: range(120, 180, 10, 'MPa', MPA), most: range(0.8, 3, 0.2, 'mm', MM),
    },
    derive: ($) => { const As = $.P / $.allow; const Ad = ($.P * $.L) / (E_STEEL * $.most); return { As, Ad, A: Math.max(As, Ad), d: Math.sqrt((4 * Math.max(As, Ad)) / Math.PI) }; },
    valid: ($) => $.As / $.Ad > 0.4 && $.As / $.Ad < 2.5 && Math.abs($.As / $.Ad - 1) > 0.08,
    text: (T) => String.raw`A steel hanger rod ($E = 200$ GPa) is $${T.L}$ m long and carries $${T.P}$ kN. Its stress must stay under $${T.allow}$ MPa, and it must not stretch more than $${T.most}$ mm. Find the area each limit needs, and the smallest diameter that meets both.`,
    parts: [
      num('As', ($) => $.As, 'mm²', { scale: 1e-6, label: 'area for the stress' }),
      num('Ad', ($) => $.Ad, 'mm²', { scale: 1e-6, label: 'area for the stretch' }),
      num('d', ($) => $.d, 'mm', { scale: MM, label: 'smallest diameter', traps: [[($) => Math.sqrt((4 * Math.min($.As, $.Ad)) / Math.PI), 'That meets only the easier limit. The larger area meets both.'], [($) => $.d / 2, 'That is the radius.']] }),
    ],
    hints: ['Work out the area each limit asks for on its own. Then ask which one meets both.', String.raw`Stress: $A = P/\sigma$. Stretch: $A = PL/E\delta$.`],
    steps: ($, sig) => [
      String.raw`Stress: $A = P/\sigma = ${sig($.P)}/${sig($.allow / MPA)} = ${sig($.As / 1e-6)}\ \mathrm{mm^2}$.`,
      String.raw`Stretch: $A = PL/E\delta = ${sig($.Ad / 1e-6)}\ \mathrm{mm^2}$.`,
      String.raw`${$.As > $.Ad ? 'The stress' : 'The stretch'} needs the larger area, so it decides. $d = \sqrt{4A/\pi} = ${sig($.d / MM)}$ mm.`,
    ],
    // Grow the diameter from nothing until both limits are met.
    second: ($) => { let [lo, hi] = [0, 0.2]; for (let i = 0; i < 60; i++) { const d = (lo + hi) / 2; const A = circleArea(d); if ($.P / A > $.allow || ($.P * $.L) / (A * E_STEEL) > $.most) lo = d; else hi = d; } return { As: $.P / ($.allow / MPA), Ad: ($.P / ($.most / MM)) * ($.L * 1e3) / 200e3, d: hi / MM }; },
    cases: [kase(cite('hooke'), { P: 30, L: 2, allow: 150, most: 1 }, { As: 200, Ad: 300, d: 19.544100476 })],
  }),

  problem({
    id: 'u2.3.constants',
    title: 'Three constants from one test',
    exam: 'u2',
    ch: '3',
    lab: null,
    src: cite('poisson'),
    topics: ['poisson', 'hooke'],
    variety: ['unknown'],
    level: 3,
    vars: { P: range(8, 60, 2, 'kN', KN), d: range(12, 30, 2, 'mm', MM), eps: range(0.4, 1.4, 0.05, 'millistrain', 1e-3), shrink: range(2, 10, 0.5, 'µm', 1e-6) },
    derive: ($) => { const sigma = axialStress($.P, circleArea($.d)); const E = sigma / $.eps; const nu = $.shrink / $.d / $.eps; return { sigma, E, nu, G: shearModulus(E, nu) }; },
    valid: ($) => $.sigma < 200e6 && $.E > 65e9 && $.E < 212e9 && $.nu > 0.24 && $.nu < 0.38,
    text: (T) => String.raw`A round bar $${T.d}$ mm in diameter is pulled with $${T.P}$ kN, below yield. A gauge along it reads $${T.eps}$ millistrain, and its diameter shrinks by $${T.shrink}\ \mu$m. Find $E$, $\nu$ and $G$.`,
    parts: [
      num('E', ($) => $.E, 'GPa', { scale: GPA, label: 'modulus E' }),
      num('nu', ($) => $.nu, '', { label: "Poisson's ratio", traps: [[($) => 2 * $.nu, 'That divides the change in diameter by the radius. Divide it by the diameter.'], [($) => 1 / $.nu, 'That is upside down. The sideways strain goes on top.']] }),
      num('G', ($) => $.G, 'GPa', { scale: GPA, label: 'shear modulus G', traps: [[($) => $.E / (1 + $.nu), 'The 2 in $2(1+\\nu)$ is missing.']] }),
    ],
    hints: ['Take them in order. $E$ needs the stress and the strain along the bar. $\\nu$ needs the two strains.', String.raw`$\nu = (\Delta d/d)/\varepsilon$, and $G = E/2(1+\nu)$.`],
    steps: ($, sig) => [
      String.raw`$\sigma = P/A = ${sig($.sigma / MPA)}$ MPa, so $E = \sigma/\varepsilon = ${sig($.E / GPA)}$ GPa.`,
      String.raw`Sideways strain: $\Delta d/d = ${sig($.shrink / $.d / 1e-3)}$ millistrain. $\nu = ${sig($.shrink / $.d / 1e-3)}/${sig($.eps / 1e-3)} = ${sig($.nu)}$.`,
      String.raw`$G = E/2(1+\nu) = ${sig($.E / GPA)}/(2\times ${sig(1 + $.nu)}) = ${sig($.G / GPA)}$ GPa.`,
    ],
    // Straight from the readings, without the strains in between. G comes from a sheared square's long diagonal.
    second: ($) => { const E = (4 * $.P) / (Math.PI * $.d ** 2 * $.eps); const nu = $.shrink / ($.d * $.eps); const half = (1 / E) * (1 + nu); return { E: E / GPA, nu, G: 1 / (2 * half) / GPA }; },
    cases: [kase(cite('poisson'), { P: 40, d: 20, eps: 0.6366197723675814, shrink: 3.8197186342054885 }, { E: 200, nu: 0.3, G: 76.92307692 })],
  }),

  problem({
    id: 'u2.3.volume',
    title: 'How much volume a pull adds',
    exam: 'u2',
    ch: '3',
    lab: null,
    src: cite('poisson'),
    topics: ['poisson'],
    variety: ['unknown'],
    level: 3,
    vars: {
      mat: choice(['steel', 'steel ($E = 200$ GPa, $\\nu = 0.30$)'], ['al', 'aluminium ($E = 70$ GPa, $\\nu = 0.33$)']),
      P: range(10, 60, 2, 'kN', KN), d: range(16, 30, 2, 'mm', MM), L: range(0.5, 2, 0.25, 'm', 1),
    },
    derive: ($) => { const [E, nu] = $.mat === 'steel' ? [200e9, 0.3] : [70e9, 0.33]; const eps = $.P / (circleArea($.d) * E); return { E, nu, eps, dV: eps * (1 - 2 * nu) * circleArea($.d) * $.L }; },
    valid: ($) => $.P / circleArea($.d) < 200e6 && $.P / circleArea($.d) > 40e6,
    text: (T) => String.raw`A round bar of ${T.mat} is $${T.d}$ mm in diameter and $${T.L}$ m long. It is pulled with $${T.P}$ kN, below yield. By how much does its volume grow? Then the same pull goes on a bar of twice the diameter: does the volume grow by more, less or the same?`,
    parts: [
      num('dV', ($) => $.dV, 'mm³', { scale: 1e-9, label: 'gain in volume', traps: [[($) => $.dV / (1 - 2 * $.nu), 'That counts only the length. The two sides draw in and take some back.'], [($) => ($.dV / (1 - 2 * $.nu)) * (1 - $.nu), 'That counts one side drawing in. There are two.']] }),
      mc('fat', [
        ['same', 'The same.', 'The strain falls by four and the volume it acts on grows by four.'],
        ['less', 'Less.', 'The strain is smaller, but there is more metal for it to act on.'],
        ['more', 'More.', 'There is more metal, but each part of it is strained less.'],
      ], 'same', { label: 'twice the diameter' }),
    ],
    hints: ['Find the volume strain, then multiply it by the volume.', String.raw`$\Delta V = \varepsilon(1-2\nu)\,AL$ with $\varepsilon = P/AE$. Look at what happens to $A$.`],
    steps: ($, sig) => [
      String.raw`$\varepsilon = P/AE = ${sig($.eps / 1e-3)}$ millistrain, and the volume strain is $\varepsilon(1-2\nu) = ${sig(($.eps * (1 - 2 * $.nu)) / 1e-3)}$ millistrain.`,
      String.raw`The volume is $AL = ${sig((circleArea($.d) * $.L) / 1e-9)}\ \mathrm{mm^3}$, so it grows by ${sig($.dV / 1e-9)} mm³.`,
      String.raw`In letters, $\Delta V = PL(1-2\nu)/E$. The area has cancelled, so the thicker bar gains the same.`,
    ],
    // Multiply the three stretched sides out in full, for a strain so small that only the first power is left.
    second: ($) => { const k = 1e-4; const e = k * $.eps; return { dV: (volumeChange(e, -$.nu * e, -$.nu * e) * circleArea($.d) * $.L) / k / 1e-9, fat: 'same' }; },
    cases: [kase(cite('poisson'), { mat: 'steel', P: 50, d: 20, L: 1 }, { dV: 100, fat: 'same' })],
  }),

  problem({
    id: 'u2.3.diagonal',
    title: 'What shear does to a diagonal',
    exam: 'u2',
    ch: '3',
    lab: 'poisson',
    src: cite('poisson'),
    topics: ['shear-modulus'],
    variety: ['representation'],
    level: 3,
    vars: { tau: range(30, 130, 5, 'MPa', MPA), a: range(50, 200, 10, 'mm', MM), nu: range(0.27, 0.33, 0.01, '', 1) },
    derive: ($) => { const G = shearModulus(E_STEEL, $.nu); return { G, g: $.tau / G, grow: ($.tau / G / 2) * Math.SQRT2 * $.a }; },
    text: (T) => String.raw`A square of steel plate, $${T.a}$ mm on a side, carries a shear stress of $${T.tau}$ MPa on all four edges. Take $E = 200$ GPa and $\nu = ${T.nu}$. Find the shear strain, and how much longer the long diagonal gets.`,
    parts: [
      num('g', ($) => $.g, 'millistrain', { scale: 1e-3, label: 'shear strain', traps: [[($) => $.tau / E_STEEL, 'That divides by $E$. Shear stress goes with $G$.']] }),
      num('grow', ($) => $.grow, 'µm', { scale: 1e-6, label: 'diagonal grows by', traps: [[($) => 2 * $.grow, 'The strain along the diagonal is half of $\\gamma$.'], [($) => $.grow / Math.SQRT2, 'That uses the side of the square. The diagonal is $\\sqrt2$ times longer.']] }),
    ],
    hints: ['Find $G$ first, then the angle. Then ask how much of that angle stretches the diagonal.', String.raw`Along the long diagonal the strain is $\gamma/2$, and the diagonal is $\sqrt2\,a$ long.`],
    steps: ($, sig) => [
      String.raw`$G = E/2(1+\nu) = ${sig($.G / GPA)}$ GPa, so $\gamma = \tau/G = ${sig($.g / 1e-3)}$ millistrain.`,
      String.raw`Along the diagonal the strain is $\gamma/2 = ${sig($.g / 2e-3)}$ millistrain.`,
      String.raw`The diagonal is $\sqrt2\times ${sig($.a / MM)} = ${sig((Math.SQRT2 * $.a) / MM)}$ mm, so it grows by ${sig($.grow / 1e-6)} µm.`,
    ],
    // The diagonal sees a pull τ along it and a push τ across it. Hooke's law in both directions gives its strain.
    second: ($) => { const e = ($.tau + $.nu * $.tau) / E_STEEL; return { g: (2 * e) / 1e-3, grow: (e * Math.hypot($.a, $.a)) / 1e-6 }; },
    sim: { scenario: 'shear', setup(s, $) { s.tau = $.tau; s.nu = $.nu; s.E = E_STEEL; s.given = 'tau'; }, read: (c, s, $) => ({ g: c.gamma, grow: c.diagonal * Math.SQRT2 * $.a }) },
    cases: [kase(cite('poisson'), { tau: 100, a: 100, nu: 0.3 }, { g: 1.3, grow: 91.92388155 })],
  }),

  problem({
    id: 'u2.3.offset',
    title: 'Yield without a corner',
    exam: 'u2',
    ch: '3',
    lab: null,
    src: cite('yield'),
    topics: ['yield', 'stress-strain-curve'],
    variety: ['representation'],
    level: 2,
    vars: { E: range(68, 74, 0.5, 'GPa', GPA), sY: range(140, 480, 10, 'MPa', MPA) },
    text: (T) => String.raw`An aluminium alloy has $E = ${T.E}$ GPa and a 0.2% offset yield of $${T.sY}$ MPa. A bar is pulled to that stress and then let go. Find the strain at the top of the pull, and the strain that stays.`,
    parts: [
      num('top', ($) => $.sY / $.E + 0.002, 'millistrain', { scale: 1e-3, label: 'strain at the top', traps: [[($) => $.sY / $.E, 'That is only the elastic part. At the offset yield the curve is 0.2% to the right of the first slope.']] }),
      num('stays', () => 0.002, 'millistrain', { scale: 1e-3, label: 'strain that stays', traps: [[() => 0.0002, 'That reads 0.2% as 0.0002. It is 0.002, or 2 millistrain.']] }),
    ],
    hints: ['The offset line starts at 0.2% strain and has slope $E$. Where does it meet the curve?', 'Letting go slides back along slope $E$. From the offset yield, that is the offset line itself.'],
    steps: ($, sig) => [
      String.raw`The offset line is $\sigma = E(\varepsilon - 0.002)$. At $\sigma_Y$ it gives $\varepsilon = \sigma_Y/E + 0.002 = ${sig($.sY / $.E / 1e-3)} + 2 = ${sig(($.sY / $.E + 0.002) / 1e-3)}$ millistrain.`,
      'Letting go slides down that same line, so 2 millistrain stays. That is what a 0.2% yield means.',
    ],
    second: ($) => { let [lo, hi] = [0.002, 0.05]; for (let i = 0; i < 60; i++) { const e = (lo + hi) / 2; if ($.E * (e - 0.002) < $.sY) lo = e; else hi = e; } return { top: hi / 1e-3, stays: permanentSet(hi, $.sY, $.E) / 1e-3 }; },
    cases: [kase(cite('yield'), { E: 70, sY: 280 }, { top: 6, stays: 2 })],
  }),

  problem({
    id: 'u2.3.resilience',
    title: 'The energy a bar can give back',
    exam: 'u2',
    ch: '3',
    lab: null,
    src: cite('stress-strain-curve'),
    topics: ['stress-strain-curve', 'yield'],
    variety: ['unknown'],
    level: 2,
    vars: { sY: range(250, 900, 50, 'MPa', MPA), d: range(10, 30, 2, 'mm', MM), L: range(0.5, 2, 0.25, 'm', 1) },
    text: (T) => String.raw`A steel rod ($E = 200$ GPa) yields at $${T.sY}$ MPa. It is $${T.d}$ mm in diameter and $${T.L}$ m long. Find the energy each cubic metre can take and still give back, and the energy the whole rod holds at yield.`,
    parts: [
      num('u', ($) => resilience($.sY, E_STEEL), 'kJ/m³', { scale: KN, label: 'resilience', traps: [[($) => 2 * resilience($.sY, E_STEEL), 'The area under a straight line is a triangle. The half is missing.']] }),
      num('U', ($) => resilience($.sY, E_STEEL) * circleArea($.d) * $.L, 'J', { label: 'energy in the rod' }),
    ],
    hints: ['Energy for each volume is the area under the curve. Up to yield that area is a triangle.', String.raw`$U_r = \sigma_Y^2/2E$. Multiply by the volume $AL$.`],
    steps: ($, sig) => [
      String.raw`$U_r = \sigma_Y^2/2E = ${sig(resilience($.sY, E_STEEL) / KN)}\ \mathrm{kJ/m^3}$.`,
      String.raw`The rod's volume is $AL = ${sig(circleArea($.d) * $.L)}\ \mathrm{m^3}$, so it holds ${sig(resilience($.sY, E_STEEL) * circleArea($.d) * $.L)} J.`,
    ],
    // The work of the load itself, half of load times stretch.
    second: ($) => { const A = circleArea($.d); const P = $.sY * A; const x = (P * $.L) / (A * E_STEEL); const U = 0.5 * P * x; return { U, u: U / (A * $.L) / KN }; },
    cases: [kase(cite('stress-strain-curve'), { sY: 250, d: 20, L: 1 }, { u: 156.25, U: 49.08738521 })],
  }),

  problem({
    id: 'u2.3.reload',
    title: 'The second pull',
    exam: 'u2',
    ch: '3',
    lab: 'tension-test',
    src: cite('stress-strain-curve'),
    topics: ['stress-strain-curve', 'yield'],
    variety: ['configuration'],
    level: 3,
    vars: { eps: range(4, 18, 0.2, 'millistrain', 1e-3) },
    derive: ($) => { const top = bilinear($.eps, E_STEEL, SY_STEEL, ET_STEEL).stress; return { top, back: top / E_STEEL }; },
    text: (T) => String.raw`A mild steel bar is pulled to $${T.eps}$ millistrain, let go, and pulled again. Take $E = 200$ GPa, yield at 250 MPa, and a slope of 10 GPa after it. At what stress does the bar yield on the second pull, and how much strain does the second pull add before that?`,
    parts: [
      num('top', ($) => $.top, 'MPa', { scale: MPA, label: 'yields again at', traps: [[() => SY_STEEL, 'That was the first yield. The bar climbs back to where it left the curve before it yields again.']] }),
      num('back', ($) => $.back, 'millistrain', { scale: 1e-3, label: 'strain added', traps: [[($) => SY_STEEL / E_STEEL, 'That is the strain to the first yield. The bar now stays elastic further than that.'], [($) => $.eps, 'That is the strain from the start of the first pull. Count from where the bar rested after you let go.']] }),
    ],
    hints: ['Letting go slides down a line of slope $E$. The second pull climbs the same line.', 'Find the stress at the top of the first pull. The second pull is elastic all the way there.'],
    steps: ($, sig) => [
      String.raw`At the top of the first pull $\sigma = 250 + 10(${sig($.eps / 1e-3)} - 1.25) = ${sig($.top / MPA)}$ MPa.`,
      String.raw`The bar comes down along $E$ and goes up along $E$, so it yields again at ${sig($.top / MPA)} MPa. Stretching has made it stronger.`,
      String.raw`On the way it adds $\sigma/E = ${sig($.top / MPA)}/200 = ${sig($.back / 1e-3)}$ millistrain.`,
    ],
    second: ($) => { const set = permanentSet($.eps, $.top, E_STEEL); return { back: ($.eps - set) / 1e-3, top: (E_STEEL * ($.eps - set)) / MPA }; },
    sim: { scenario: 'yielded', setup(s, $) { s.eps = s.peak = $.eps; }, read: (c) => ({ top: c.most, back: c.peak - c.set }) },
    cases: [kase(cite('stress-strain-curve'), { eps: 10 }, { top: 337.5, back: 1.6875 })],
  }),

  problem({
    id: 'u2.3.rod-set',
    title: 'A brace rod pulled too far',
    exam: 'u2',
    ch: '3',
    lab: null,
    src: cite('yield'),
    topics: ['yield', 'english'],
    variety: ['configuration'],
    level: 2,
    vars: { L: range(8, 20, 1, 'ft', M_PER_FT), x: range(0.2, 1.2, 0.05, 'in', M_PER_IN) },
    derive: ($) => { const back = ((36 / 29000) * $.L); return { back, stays: $.x - back }; },
    valid: ($) => $.stays > 0.03 * M_PER_IN,
    text: (T) => String.raw`An A36 brace rod is $${T.L}$ ft long. A storm stretches it $${T.x}$ in. Take $E = 29{,}000$ ksi and a yield of 36 ksi, and let the stress stay at 36 ksi after yield. When the wind drops, how much does the rod spring back, and how much longer does it stay?`,
    parts: [
      num('back', ($) => $.back, 'in', { scale: M_PER_IN, label: 'springs back', traps: [[($) => $.back / 12, 'The length was left in feet. The answer is in inches, so use inches.']] }),
      num('stays', ($) => $.stays, 'in', { scale: M_PER_IN, label: 'stays longer by' }),
    ],
    hints: ['However far it was stretched, the rod springs back only by its elastic strain.', String.raw`The stress at the top is 36 ksi, so the elastic strain is $36/29{,}000$. Multiply it by the length in inches.`],
    steps: ($, sig) => [
      String.raw`Elastic strain at the top: $\sigma_Y/E = 36/29000 = ${sig(36 / 29000)}$.`,
      String.raw`Over ${sig($.L / M_PER_FT)} ft, or ${sig($.L / M_PER_IN)} in, it springs back ${sig($.back / M_PER_IN)} in.`,
      String.raw`It stays $${sig($.x / M_PER_IN)} - ${sig($.back / M_PER_IN)} = ${sig($.stays / M_PER_IN)}$ in longer. The rod is slack now, and the frame can sway that far before the rod pulls.`,
    ],
    second: ($) => { const curve = bilinear($.x / $.L, E_A36, 36 * 1000 * PA_PER_PSI, 0); const set = permanentSet($.x / $.L, curve.stress, E_A36) * $.L; return { stays: set / M_PER_IN, back: ($.x - set) / M_PER_IN }; },
    cases: [kase(cite('yield'), { L: 10, x: 0.5 }, { back: 0.14896551724, stays: 0.35103448276 })],
  }),

  problem({
    id: 'u2.3.sn-life',
    title: 'Reading a life off an S–N line',
    exam: 'u2',
    ch: '3',
    lab: null,
    src: cite('fatigue'),
    topics: ['fatigue'],
    variety: ['representation'],
    level: 3,
    vars: { S1: range(360, 500, 20, 'MPa', MPA), S2: range(180, 240, 10, 'MPa', MPA), S: range(200, 400, 10, 'MPa', MPA) },
    derive: ($) => { const b = 3 / Math.log10($.S1 / $.S2); return { b, N: 1e3 * ($.S1 / $.S) ** b }; },
    valid: ($) => $.S > $.S2 + 15e6 && $.S < $.S1 - 40e6,
    text: (T) => String.raw`A steel's S–N curve is a straight line on log–log paper. It passes through $${T.S1}$ MPa at $10^3$ cycles and $${T.S2}$ MPa at $10^6$ cycles, and is flat after that. A part cycles at $${T.S}$ MPa, fully reversed. How many cycles does the line give it?`,
    parts: [
      num('N', ($) => $.N, 'thousand cycles', { scale: 1e3, tol: 0.05, label: 'life', traps: [[($) => 1e3 + ((1e6 - 1e3) * ($.S1 - $.S)) / ($.S1 - $.S2), 'That reads the line on plain paper. It is straight only in the logs of both axes.'], [($) => 10 ** (3 + (3 * ($.S1 - $.S)) / ($.S1 - $.S2)), 'The stress axis is a log scale too.']] }),
    ],
    hints: ['A straight line on log–log paper means equal steps of $\\log S$ give equal steps of $\\log N$.', String.raw`Find how far $\log S$ is along from the first point to the second. $\log N$ is the same fraction of the way from 3 to 6.`],
    steps: ($, sig) => {
      const f = Math.log10($.S1 / $.S) / Math.log10($.S1 / $.S2);
      return [
        String.raw`Fraction of the way down: $\dfrac{\log(${sig($.S1 / MPA)}/${sig($.S / MPA)})}{\log(${sig($.S1 / MPA)}/${sig($.S2 / MPA)})} = ${sig(f)}$.`,
        String.raw`$\log N = 3 + 3\times ${sig(f)} = ${sig(3 + 3 * f)}$, so $N = ${sig($.N / 1e3)}$ thousand cycles.`,
        `At one cycle a second that is ${sig($.N / 3600)} hours. Read a life like this as a rough size: real test bars scatter widely around the line.`,
      ];
    },
    second: ($) => { let [lo, hi] = [1e3, 1e6]; const S = (N) => $.S1 * (N / 1e3) ** (Math.log($.S2 / $.S1) / Math.log(1e3)); for (let i = 0; i < 80; i++) { const m = Math.sqrt(lo * hi); if (S(m) > $.S) lo = m; else hi = m; } return { N: hi / 1e3 }; },
    cases: [kase(cite('fatigue'), { S1: 400, S2: 200, S: 282.842712474619 }, { N: 31.6227766 })],
  }),

];

export default ch2;
