/**
 * Unit 5 bank: Buckingham Pi dimensional analysis and dynamic similitude.
 * Preserves existing ids u3.11.froude and u3.12.both verbatim (19 total).
 */
import { FLUIDS } from '@flux/subjects/mechanics/couette.js';
import { PI_CASES, PI_FLUIDS, collapseData } from '@flux/subjects/mechanics/eml3015-pi.js';
import { modelTest } from '@flux/subjects/mechanics/similitude.js';
import { choice, kase, num, problem, range } from '../kit.js';

export const SCALE = { sixteen: 16, twentyfive: 25, hundred: 100 };
const nu = (id) => FLUIDS[id].mu / FLUIDS[id].rho;
const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });

export default [
  // --- Preserved legacy ids moved cleanly from u3 -> u5 ---
  problem({
    id: 'u3.11.froude',
    title: 'How fast to tow the model',
    exam: 'u5',
    ch: '5.2',
    lab: 'model',
    src: 'Flux, written for the Model lab',
    topics: ['similitude'],
    principles: ['similitude'],
    vars: { scale: choice(['sixteen', '1 : 16'], ['twentyfive', '1 : 25'], ['hundred', '1 : 100']), Vp: range(4, 14, 1, 'm/s') },
    text: (T) => `A ship is to sail at ${T.Vp}. A ${T.scale} model of it is towed in a water tank so that it makes the same wave pattern. How fast should the model go?`,
    parts: [num('Vm', ($) => $.Vp / Math.sqrt(SCALE[$.scale]), 'm/s', { label: 'V_m' })],
    level: 1,
    hints: ['The waves depend on the Froude number V/√(gL). Make it equal for the model and the ship.', 'V_m/√L_m = V_p/√L_p, so V_m = V_p √(L_m/L_p).'],
    steps: ($) => [String.raw`$V_m = V_p\sqrt{\lambda} = ${$.Vp}\sqrt{1/${SCALE[$.scale]}} = ${Number(($.Vp / Math.sqrt(SCALE[$.scale])).toPrecision(3))}$ m/s`],
    sim: {
      scenario: 'tank',
      setup(s, $) {
        Object.assign(s, { mode: 'surface', fluid: 'water', inv: SCALE[$.scale], Vp: $.Vp });
      },
      read: (c) => ({ Vm: c.Vm }),
    },
    cases: [kase('The notes 1/25 model', { scale: 'twentyfive', Vp: 10 }, { Vm: 2 })],
  }),

  problem({
    id: 'u3.12.both',
    title: 'Can the model match both?',
    exam: 'u5',
    ch: '5.2',
    kind: 'conceptual',
    lab: 'model',
    src: 'Flux, written for the Model lab',
    topics: ['similitude'],
    principles: ['similitude'],
    vars: { fluid: choice(['water', 'water'], ['mercury', 'mercury, whose ν is about a ninth of water’s']) },
    text: (T) => `A 1/25 model of a ship is towed in ${T.fluid} at the speed that matches the ship’s Froude number. How does its Reynolds number compare with the ship’s?`,
    parts: [
      pick('re', 'its Reynolds number', [
        ['match', 'it matches too', 'Matching Fr fixes V_m = V_p√λ, and then Re_m/Re_p = λ^{3/2} ν_p/ν_m, which is 1 only for ν_m = λ^{3/2} ν_p.'],
        ['low', 'it is far too low', 'λ^{3/2} = 1/125 here. Even a fluid nine times thinner than water leaves Re about 14 times short.'],
        ['high', 'it is too high', 'The model is smaller and slower: both lower its Reynolds number.'],
      ], () => 'low'),
    ],
    level: 2,
    hints: ['Write Re_m/Re_p = (V_m/V_p)(L_m/L_p)(ν_p/ν_m).', 'With V_m/V_p = √λ, that is λ^{3/2} ν_p/ν_m.'],
    steps: ($) => [$.fluid === 'water' ? 'Re_m/Re_p = (1/25)^{3/2} = 1/125: far too low.' : 'Re_m/Re_p = (1/125)(about 9) ≈ 0.07: still far too low.'],
    sim: {
      scenario: 'tank',
      setup(s, $) {
        Object.assign(s, { mode: 'surface', fluid: $.fluid, inv: 25 });
      },
      read: (c) => ({ re: Math.abs(c.reRatio - 1) < 0.02 ? 'match' : c.reRatio < 1 ? 'low' : 'high' }),
    },
    cases: [kase('In water', { fluid: 'water' }, { re: 'low' })],
  }),

  // --- Section 5.1: Buckingham Pi ---
  problem({
    id: 'u5.1.pi-count',
    title: 'Count the Pi groups',
    exam: 'u5',
    ch: '5.1',
    lab: 'pi-groups',
    src: 'Flux, written for the Buckingham Pi lab',
    topics: ['pi-groups'],
    principles: ['pi-groups'],
    vars: {
      sys: choice(
        ['sphere-drag', 'sphere drag (F_D, ρ, V, D, μ)'],
        ['pipe-drop', 'pipe pressure drop (Δp/L, ρ, V, D, μ, ε)'],
        ['wave-hull', 'ship wave resistance (R, ρ, V, L, μ, g)'],
      ),
    },
    text: (T) => `For ${T.sys} described in 3 base dimensions [M, L, T], how many independent dimensionless Π groups form the relationship?`,
    parts: [num('k', ($) => PI_CASES[$.sys].n - PI_CASES[$.sys].r, '', { label: 'k', exact: true })],
    level: 1,
    hints: ['Count the listed variables n and subtract r = 3 base dimensions.', 'Use Buckingham Pi: k = n − r.'],
    steps: ($) => [String.raw`$k = n - r = ${PI_CASES[$.sys].n} - ${PI_CASES[$.sys].r} = ${PI_CASES[$.sys].n - PI_CASES[$.sys].r}$.`],
    sim: {
      scenario: 'sphere',
      setup(s, $) { Object.assign(s, { caseId: $.sys }); },
      read: (c) => ({ k: c.numGroups }),
    },
    cases: [kase('Pipe drop (6 variables, 3 dimensions)', { sys: 'pipe-drop' }, { k: 3 })],
  }),

  problem({
    id: 'u5.2.re-group',
    title: 'Sphere Re and drag coefficient',
    exam: 'u5',
    ch: '5.1',
    lab: 'pi-groups',
    src: 'Flux, written for the Buckingham Pi lab',
    topics: ['pi-groups'],
    principles: ['pi-groups'],
    vars: {
      fluid: choice(['water', 'water'], ['oil', 'light oil']),
      Dcm: range(2, 8, 2, 'cm'),
      V: range(1, 3, 0.5, 'm/s'),
    },
    text: (T) => `A smooth sphere of diameter ${T.Dcm} moves at ${T.V} in ${T.fluid}. Find its Reynolds number Re and its drag coefficient C_D from the Buckingham Pi master curve.`,
    parts: [
      num('Re', ($) => {
        const fl = PI_FLUIDS[$.fluid];
        return (fl.rho * $.V * ($.Dcm / 100)) / fl.mu;
      }, '', { label: 'Re' }),
      num('Cd', ($) => {
        const fl = PI_FLUIDS[$.fluid];
        const d = collapseData({ caseId: 'sphere-drag', fluid: $.fluid, D: $.Dcm / 100 });
        return d.master((fl.rho * $.V * ($.Dcm / 100)) / fl.mu);
      }, '', { label: 'C_D' }),
    ],
    level: 1,
    hints: ['Convert D from cm to m before computing Re = ρVD/μ.', 'Read C_D at that Re on the sphere correlation.'],
    steps: ($, sig) => {
      const fl = PI_FLUIDS[$.fluid];
      const Re = (fl.rho * $.V * ($.Dcm / 100)) / fl.mu;
      const Cd = collapseData({ caseId: 'sphere-drag', fluid: $.fluid, D: $.Dcm / 100 }).master(Re);
      return [String.raw`$\mathrm{Re} = ${sig(Re)}$, so $C_D = ${sig(Cd)}$.`];
    },
    sim: {
      scenario: 'sphere',
      setup(s, $) { Object.assign(s, { caseId: 'sphere-drag', fluid: $.fluid, Dcm: $.Dcm, logV: Math.log10($.V) }); },
      read: (c) => ({ Re: c.Re, Cd: c.Cd }),
    },
    cases: [kase('6 cm sphere in water at 1 m/s', { fluid: 'water', Dcm: 6, V: 1 }, { Re: 59760, Cd: 0.4521 })],
  }),

  problem({
    id: 'u5.3.dim-residual',
    title: 'Which group is dimensionless?',
    exam: 'u5',
    ch: '5.1',
    kind: 'conceptual',
    lab: 'pi-groups',
    src: 'Flux, written for the Buckingham Pi lab',
    topics: ['pi-groups'],
    principles: ['pi-groups'],
    vars: { ask: choice(['inertia', 'pressure drop Δp in flow'], ['wave', 'free-surface waves with gravity g']) },
    text: (T) => `Which candidate ratio is dimensionless for ${T.ask}?`,
    parts: [
      pick('group', 'dimensionless group', [
        ['good', 'Δp / (½ ρ V²) or V / √(gL)', 'Every base dimension [M, L, T] cancels to zero.'],
        ['bad1', 'Δp / (ρ V L) or V / (g L)', 'Unbalanced powers of length and time remain.'],
        ['bad2', 'ρ V² / (Δp L) or V² / (g L²)', 'An extra factor of m⁻¹ remains.'],
      ], () => 'good'),
    ],
    level: 2,
    hints: ['Check dimensions in [M, L, T]: dynamic pressure ρV² has units of Pa.', 'Compare V with √(gL) for gravity waves.'],
    steps: ($) => [$.ask === 'inertia' ? 'Pressure has units [M L⁻¹ T⁻²], matching ρV².' : '√(gL) has units of m/s, matching V.'],
    second: () => ({ group: 'good' }),
    cases: [kase('Pressure group', { ask: 'inertia' }, { group: 'good' })],
  }),

  problem({
    id: 'u5.4.repeating-vars',
    title: 'Invalid repeating variable trio',
    exam: 'u5',
    ch: '5.1',
    kind: 'conceptual',
    lab: 'pi-groups',
    src: 'Flux, written for the Buckingham Pi lab',
    topics: ['pi-groups'],
    principles: ['pi-groups'],
    vars: { variant: choice(['a', 'sphere drag (F_D, ρ, V, D, μ)'], ['b', 'pipe drop (Δp/L, ρ, V, D, μ, ε)']) },
    text: (T) => `In the method of repeating variables for ${T.variant}, which candidate trio CANNOT be chosen as repeating variables?`,
    parts: [
      pick('trio', 'invalid trio', [
        ['rhoVD', '(ρ, V, D)', 'Contains M, L, and T independently and cannot form a dimensionless ratio.'],
        ['rhoVMu', '(ρ, V, μ)', 'Contains M, L, and T independently and is valid.'],
        ['muRhoNu', '(ρ, μ, ν)', 'Already satisfies νρ/μ = 1, so it is linearly dependent and cannot span M, L, T.'],
      ], () => 'muRhoNu'),
    ],
    level: 2,
    hints: ['Repeating variables must include every base dimension and must not form a Π group among themselves.', 'Recall the definition of kinematic viscosity ν.'],
    steps: () => ['Since ν = μ/ρ, the trio (ρ, μ, ν) forms the dimensionless group ρν/μ = 1 and fails independence.'],
    second: () => ({ trio: 'muRhoNu' }),
    cases: [kase('Sphere drag', { variant: 'a' }, { trio: 'muRhoNu' })],
  }),

  problem({
    id: 'u5.5.collapse-drag',
    title: 'Force from collapsed curve',
    exam: 'u5',
    ch: '5.1',
    lab: 'pi-groups',
    src: 'Flux, written for the Buckingham Pi lab',
    topics: ['pi-groups'],
    principles: ['pi-groups'],
    vars: {
      fluid: choice(['air', 'air (ρ = 1.2 kg/m³, μ = 1.81×10⁻⁵ Pa·s)'], ['water', 'water (ρ = 998 kg/m³, μ = 1.002×10⁻³ Pa·s)']),
      Dcm: range(4, 12, 4, 'cm'),
      V: range(2, 6, 2, 'm/s'),
    },
    text: (T) => `A smooth ball of diameter ${T.Dcm} moves at ${T.V} in ${T.fluid}. Compute its Reynolds number Re and drag force F_D (in N) using the master C_D(Re) curve.`,
    parts: [
      num('Re', ($) => (PI_FLUIDS[$.fluid].rho * $.V * ($.Dcm / 100)) / PI_FLUIDS[$.fluid].mu, '', { label: 'Re' }),
      num('F', ($) => {
        const fl = PI_FLUIDS[$.fluid];
        const D = $.Dcm / 100;
        const Re = (fl.rho * $.V * D) / fl.mu;
        const Cd = collapseData({ caseId: 'sphere-drag', fluid: $.fluid, D }).master(Re);
        return 0.5 * Cd * fl.rho * $.V * $.V * ((Math.PI * D * D) / 4);
      }, 'N', { label: 'F_D' }),
    ],
    level: 2,
    hints: ['Find Re = ρVD/μ with D in metres.', 'Then F_D = ½ C_D ρ V² (πD²/4).'],
    steps: ($, sig) => {
      const fl = PI_FLUIDS[$.fluid];
      const D = $.Dcm / 100;
      const Re = (fl.rho * $.V * D) / fl.mu;
      const Cd = collapseData({ caseId: 'sphere-drag', fluid: $.fluid, D }).master(Re);
      const F = 0.5 * Cd * fl.rho * $.V * $.V * ((Math.PI * D * D) / 4);
      return [String.raw`$\mathrm{Re} = ${sig(Re)}$, $C_D = ${sig(Cd)}$, $F_D = ${sig(F)}$ N.`];
    },
    sim: {
      scenario: 'sphere',
      setup(s, $) { Object.assign(s, { caseId: 'sphere-drag', fluid: $.fluid, Dcm: $.Dcm, logV: Math.log10($.V) }); },
      read: (c) => ({ Re: c.Re, F: c.F }),
    },
    cases: [kase('12 cm ball in air at 6 m/s', { fluid: 'air', Dcm: 12, V: 6 }, { Re: 47735, F: 0.1112 })],
  }),

  problem({
    id: 'u5.6.water-to-air-speed',
    title: 'Matching Re across water and air',
    exam: 'u5',
    ch: '5.1',
    lab: 'pi-groups',
    src: 'Flux, written for the Buckingham Pi lab',
    topics: ['pi-groups'],
    principles: ['pi-groups'],
    vars: {
      pair: choice(['air', 'air (ν = 1.508×10⁻⁵ m²/s)'], ['oil', 'light oil (ν = 3.721×10⁻⁵ m²/s)']),
      Vw: range(0.5, 2, 0.5, 'm/s'),
      scale: range(2, 4, 1, ''),
    },
    text: (T) => `A sphere moves at ${T.Vw} in water (ν_w = 1.004×10⁻⁶ m²/s). A second sphere ${T.scale}× larger is tested in ${T.pair} at the same Reynolds number. Find the required speed V₂ (m/s) and the speed ratio V₂/V_w.`,
    parts: [
      num('Va', ($) => $.Vw * (PI_FLUIDS[$.pair].mu / PI_FLUIDS[$.pair].rho) / (PI_FLUIDS.water.mu / PI_FLUIDS.water.rho) / $.scale, 'm/s', { label: 'V₂' }),
      num('ratio', ($) => (PI_FLUIDS[$.pair].mu / PI_FLUIDS[$.pair].rho) / (PI_FLUIDS.water.mu / PI_FLUIDS.water.rho) / $.scale, '', { label: 'V₂/V_w' }),
    ],
    level: 2,
    hints: ['Set V₂ D₂ / ν₂ = V_w D_w / ν_w.', 'Solve for V₂ / V_w = (ν₂ / ν_w) / (D₂ / D_w).'],
    steps: ($, sig) => {
      const nuW = PI_FLUIDS.water.mu / PI_FLUIDS.water.rho;
      const nu2 = PI_FLUIDS[$.pair].mu / PI_FLUIDS[$.pair].rho;
      const r = nu2 / nuW / $.scale;
      return [String.raw`$V_2/V_w = ${sig(r)}$, $V_2 = ${sig($.Vw * r)}$ m/s.`];
    },
    second: ($) => {
      const nuW = PI_FLUIDS.water.mu / PI_FLUIDS.water.rho;
      const nu2 = PI_FLUIDS[$.pair].mu / PI_FLUIDS[$.pair].rho;
      const ReW = ($.Vw * 1) / nuW;
      const Va = (ReW * nu2) / $.scale;
      return { Va, ratio: Va / $.Vw };
    },
    cases: [kase('1 m/s water, 2x larger in air', { pair: 'air', Vw: 1, scale: 2 }, { Va: 7.51, ratio: 7.51 })],
  }),

  problem({
    id: 'u5.7.pipe-pi-count',
    title: 'Adding roughness to pipe flow',
    exam: 'u5',
    ch: '5.1',
    kind: 'conceptual',
    lab: 'pi-groups',
    src: 'Flux, written for the Buckingham Pi lab',
    topics: ['pi-groups'],
    principles: ['pi-groups'],
    vars: { add: choice(['eps', 'wall roughness ε'], ['both', 'wall roughness ε and gravity g']) },
    text: (T) => `Smooth pipe pressure drop depends on (Δp/L, ρ, V, D, μ), giving two Π groups: f and Re. You now add ${T.add}. How many Π groups govern the flow?`,
    parts: [
      pick('count', 'number of Π groups', [
        ['2', 'Still 2 groups', 'Each new independent variable without a new dimension increases k = n − r by 1.'],
        ['3', '3 groups (adds ε/D)', 'n rises from 5 to 6 while r stays 3, so k = 3.'],
        ['4', '4 groups (adds ε/D and Fr)', 'n rises from 5 to 7 while r stays 3, so k = 4.'],
      ], ($) => ($.add === 'eps' ? '3' : '4')),
    ],
    level: 1,
    hints: ['Count total variables n and base dimensions r.', 'Neither ε nor g introduces a new base dimension beyond M, L, T.'],
    steps: ($) => [$.add === 'eps' ? 'n = 6, r = 3 gives k = 3.' : 'n = 7, r = 3 gives k = 4.'],
    second: ($) => ({ count: $.add === 'eps' ? '3' : '4' }),
    cases: [kase('Add roughness', { add: 'eps' }, { count: '3' })],
  }),

  problem({
    id: 'u5.8.pi-force-scale',
    title: 'Dynamic similarity force scaling',
    exam: 'u5',
    ch: '5.1',
    lab: 'pi-groups',
    src: 'Flux, written for the Buckingham Pi lab',
    topics: ['pi-groups'],
    principles: ['pi-groups'],
    vars: {
      fluid2: choice(['air', 'air (ρ = 1.2 kg/m³, ν = 1.508×10⁻⁵ m²/s)'], ['oil', 'light oil (ρ = 860 kg/m³, ν = 3.721×10⁻⁵ m²/s)']),
      D1: range(4, 8, 2, 'cm'),
      V1: range(1, 3, 1, 'm/s'),
      D2: range(15, 25, 5, 'cm'),
    },
    text: (T) => `A ${T.D1} sphere in water (ρ = 998 kg/m³, ν = 1.004×10⁻⁶ m²/s) runs at ${T.V1}. Find the matching-Re speed V₂ (m/s) and drag force F₂ (N) for a ${T.D2} sphere in ${T.fluid2}.`,
    parts: [
      num('V2', ($) => {
        const nuW = PI_FLUIDS.water.mu / PI_FLUIDS.water.rho;
        const nu2 = PI_FLUIDS[$.fluid2].mu / PI_FLUIDS[$.fluid2].rho;
        return ($.V1 * ($.D1 / $.D2) * nu2) / nuW;
      }, 'm/s', { label: 'V₂' }),
      num('F2', ($) => {
        const fl2 = PI_FLUIDS[$.fluid2];
        const nuW = PI_FLUIDS.water.mu / PI_FLUIDS.water.rho;
        const nu2 = fl2.mu / fl2.rho;
        const D1 = $.D1 / 100;
        const D2 = $.D2 / 100;
        const V2 = ($.V1 * (D1 / D2) * nu2) / nuW;
        const Re = ($.V1 * D1) / nuW;
        const Cd = collapseData({ caseId: 'sphere-drag', fluid: 'water', D: D1 }).master(Re);
        return 0.5 * Cd * fl2.rho * V2 * V2 * ((Math.PI * D2 * D2) / 4);
      }, 'N', { label: 'F₂' }),
    ],
    level: 3,
    hints: ['Match Re: V₂ = V₁ (D₁/D₂)(ν₂/ν_water).', 'Since C_D matches, F₂ = ½ C_D ρ₂ V₂² (πD₂²/4).'],
    steps: ($, sig) => {
      const fl2 = PI_FLUIDS[$.fluid2];
      const nuW = PI_FLUIDS.water.mu / PI_FLUIDS.water.rho;
      const nu2 = fl2.mu / fl2.rho;
      const V2 = ($.V1 * ($.D1 / $.D2) * nu2) / nuW;
      const D1 = $.D1 / 100;
      const D2 = $.D2 / 100;
      const Re = ($.V1 * D1) / nuW;
      const Cd = collapseData({ caseId: 'sphere-drag', fluid: 'water', D: D1 }).master(Re);
      const F2 = 0.5 * Cd * fl2.rho * V2 * V2 * ((Math.PI * D2 * D2) / 4);
      return [String.raw`$V_2 = ${sig(V2)}$ m/s, $C_D = ${sig(Cd)}$, $F_2 = ${sig(F2)}$ N.`];
    },
    second: ($) => {
      const fl1 = PI_FLUIDS.water;
      const fl2 = PI_FLUIDS[$.fluid2];
      const D1 = $.D1 / 100;
      const D2 = $.D2 / 100;
      const Re = (fl1.rho * $.V1 * D1) / fl1.mu;
      const V2 = (Re * fl2.mu) / (fl2.rho * D2);
      const Cd = collapseData({ caseId: 'sphere-drag', fluid: 'water', D: D1 }).master(Re);
      const F1 = 0.5 * Cd * fl1.rho * $.V1 * $.V1 * (Math.PI * D1 * D1 / 4);
      const F2 = F1 * (fl2.rho / fl1.rho) * (V2 / $.V1) ** 2 * (D2 / D1) ** 2;
      return { V2, F2 };
    },
    cases: [kase('6 cm in water at 2 m/s to 20 cm in air', { fluid2: 'air', D1: 6, V1: 2, D2: 20 }, { V2: 9.01, F2: 0.6795 })],
  }),

  problem({
    id: 'u5.9.weber-num',
    title: 'Weber number for a droplet',
    exam: 'u5',
    ch: '5.1',
    lab: 'pi-groups',
    src: 'Flux, written for the Buckingham Pi lab',
    topics: ['pi-groups'],
    principles: ['pi-groups'],
    vars: {
      liq: choice(['water', 'water (ρ = 998 kg/m³, σ = 0.0728 N/m)'], ['ethanol', 'ethanol (ρ = 789 kg/m³, σ = 0.0221 N/m)']),
      Dmm: range(1, 5, 1, 'mm'),
      V: range(2, 10, 2, 'm/s'),
    },
    text: (T) => `A droplet of ${T.liq} with diameter ${T.Dmm} flies at ${T.V}. Calculate its Weber number We = ρV²D/σ.`,
    parts: [num('We', ($) => {
      const p = $.liq === 'water' ? { rho: 998, sig: 0.0728 } : { rho: 789, sig: 0.0221 };
      return (p.rho * $.V * $.V * ($.Dmm / 1000)) / p.sig;
    }, '', { label: 'We' })],
    level: 2,
    hints: ['Convert D from mm to m.', 'Square the velocity before multiplying by ρD/σ.'],
    steps: ($, sig) => {
      const p = $.liq === 'water' ? { rho: 998, sig: 0.0728 } : { rho: 789, sig: 0.0221 };
      return [String.raw`$\mathrm{We} = \frac{${p.rho}(${$.V})^2(${$.Dmm}\times 10^{-3})}{${p.sig}} = ${sig((p.rho * $.V * $.V * ($.Dmm / 1000)) / p.sig)}$.`];
    },
    second: ($) => {
      const p = $.liq === 'water' ? { rho: 998, sig: 0.0728 } : { rho: 789, sig: 0.0221 };
      const q = 0.5 * p.rho * $.V * $.V;
      const cap = (2 * p.sig) / ($.Dmm / 1000);
      return { We: (4 * q) / cap };
    },
    cases: [kase('2 mm water droplet at 4 m/s', { liq: 'water', Dmm: 2, V: 4 }, { We: 439 })],
  }),

  problem({
    id: 'u5.10.strouhal-freq',
    title: 'Vortex shedding frequency',
    exam: 'u5',
    ch: '5.1',
    lab: 'pi-groups',
    src: 'Flux, written for the Buckingham Pi lab',
    topics: ['pi-groups'],
    principles: ['pi-groups'],
    vars: {
      St: choice([0.2, 'St = 0.20 (smooth cylinder)'], [0.16, 'St = 0.16 (rounded pole)']),
      Dcm: range(2, 10, 2, 'cm'),
      V: range(5, 20, 5, 'm/s'),
    },
    text: (T) => `Wind blows at ${T.V} past a pole of diameter ${T.Dcm} with ${T.St}. Find the vortex shedding frequency f (Hz) and period T (ms).`,
    parts: [
      num('f', ($) => ($.St * $.V) / ($.Dcm / 100), 'Hz', { label: 'f' }),
      num('Tms', ($) => (1000 * ($.Dcm / 100)) / ($.St * $.V), 'ms', { label: 'T' }),
    ],
    level: 2,
    hints: ['Rearrange St = fD/V to solve f = St·V/D with D in metres.', 'Period in ms is 1000 / f.'],
    steps: ($, sig) => {
      const f = ($.St * $.V) / ($.Dcm / 100);
      return [String.raw`$f = ${sig(f)}$ Hz, $T = 1000/f = ${sig(1000 / f)}$ ms.`];
    },
    second: ($) => {
      const tConv = ($.Dcm / 100) / $.V;
      const Tms = (1000 * tConv) / $.St;
      return { f: 1000 / Tms, Tms };
    },
    cases: [kase('4 cm pole in 10 m/s wind', { St: 0.2, Dcm: 4, V: 10 }, { f: 50, Tms: 20 })],
  }),

  // --- Section 5.2: Dynamic similitude ---
  problem({
    id: 'u5.11.sub-re-speed',
    title: 'Submarine model speed',
    exam: 'u5',
    ch: '5.2',
    lab: 'model',
    src: 'Flux, written for the Model lab',
    topics: ['similitude'],
    principles: ['similitude'],
    vars: { inv: choice([10, '1:10'], [20, '1:20'], [25, '1:25']), Vp: range(4, 10, 2, 'm/s') },
    text: (T) => `An 80 m submarine sails deeply submerged at ${T.Vp} in water. A ${T.inv} scale model is tested in water to match Re. Find the required model speed V_m (m/s) and prototype Reynolds number Re_p.`,
    parts: [
      num('Vm', ($) => $.Vp * $.inv, 'm/s', { label: 'V_m' }),
      num('ReP', ($) => modelTest({ mode: 'submerged', Lp: 80, Vp: $.Vp, lambda: 1 / $.inv, nuP: nu('water'), nuM: nu('water') }).ReP, '', { label: 'Re_p' }),
    ],
    level: 2,
    hints: ['In the same fluid, matching Re means V_m L_m = V_p L_p.', 'Re_p = V_p L_p / ν with ν_water = 1.002×10⁻⁶ m²/s.'],
    steps: ($, sig) => {
      const r = modelTest({ mode: 'submerged', Lp: 80, Vp: $.Vp, lambda: 1 / $.inv, nuP: nu('water'), nuM: nu('water') });
      return [String.raw`$V_m = ${$.inv} \times ${$.Vp} = ${sig(r.Vm)}$ m/s, $\mathrm{Re}_p = ${sig(r.ReP)}$.`];
    },
    sim: {
      scenario: 'sub',
      setup(s, $) { Object.assign(s, { mode: 'submerged', fluid: 'water', Lp: 80, Vp: $.Vp, inv: $.inv }); },
      read: (c) => ({ Vm: c.Vm, ReP: c.ReP }),
    },
    cases: [kase('1:20 submarine at 8 m/s', { inv: 20, Vp: 8 }, { Vm: 160, ReP: 6.39e8 })],
  }),

  problem({
    id: 'u5.12.nu-needed',
    title: 'Ideal fluid to match both Fr and Re',
    exam: 'u5',
    ch: '5.2',
    lab: 'model',
    src: 'Flux, written for the Model lab',
    topics: ['similitude'],
    principles: ['similitude'],
    vars: { inv: choice([16, '1:16'], [25, '1:25'], [36, '1:36']), Vp: range(6, 12, 2, 'm/s') },
    text: (T) => `A 100 m ship sails at ${T.Vp} in water (ν_p = 1.002×10⁻⁶ m²/s). For a ${T.inv} model, find the Froude-matched speed V_m (m/s) and the kinematic viscosity ν_needed (in 10⁻⁹ m²/s) a test fluid would need to match Re at the same time.`,
    parts: [
      num('Vm', ($) => $.Vp / Math.sqrt($.inv), 'm/s', { label: 'V_m' }),
      num('nuNeeded', ($) => 1e9 * nu('water') * (1 / $.inv) ** 1.5, '×10⁻⁹ m²/s', { label: 'ν_needed' }),
    ],
    level: 3,
    hints: ['Froude matching sets V_m = V_p √λ.', 'Then ν_needed = ν_p λ^{3/2}. Multiply by 10⁹ to express in 10⁻⁹ m²/s.'],
    steps: ($, sig) => {
      const lam = 1 / $.inv;
      return [String.raw`$V_m = ${sig($.Vp * Math.sqrt(lam))}$ m/s, $\nu_{\text{needed}} = \nu_p \lambda^{3/2} = ${sig(1e9 * nu('water') * lam ** 1.5)} \times 10^{-9}$ m²/s.`];
    },
    sim: {
      scenario: 'tank',
      setup(s, $) { Object.assign(s, { mode: 'surface', fluid: 'water', Lp: 100, Vp: $.Vp, inv: $.inv }); },
      read: (c) => ({ Vm: c.Vm, nuNeeded: 1e9 * c.nuNeeded }),
    },
    cases: [kase('1:25 ship at 10 m/s', { inv: 25, Vp: 10 }, { Vm: 2, nuNeeded: 8.01 })],
  }),

  problem({
    id: 'u5.13.ship-wave-force',
    title: 'Scaling wave drag to the full ship',
    exam: 'u5',
    ch: '5.2',
    lab: 'model',
    src: 'Flux, written for the Model lab',
    topics: ['similitude'],
    principles: ['similitude'],
    vars: { inv: choice([16, '1:16'], [25, '1:25']), Fm: range(10, 40, 10, 'N'), Vp: range(8, 12, 2, 'm/s') },
    text: (T) => `A ${T.inv} model of a ship is towed at its Froude speed in fresh water matching a ship moving at ${T.Vp} in the same water. Measured wave drag on the model is ${T.Fm}. Find the model speed V_m (m/s) and predicted full-size wave drag F_p (kN).`,
    parts: [
      num('Vm', ($) => $.Vp / Math.sqrt($.inv), 'm/s', { label: 'V_m' }),
      num('Fp', ($) => ($.Fm * $.inv ** 3) / 1000, 'kN', { label: 'F_p' }),
    ],
    level: 3,
    hints: ['For Froude similarity in the same fluid, (V_p/V_m)² = N and (L_p/L_m)² = N².', 'Therefore F_p/F_m = N³. Divide by 1000 for kN.'],
    steps: ($, sig) => [String.raw`$V_m = ${sig($.Vp / Math.sqrt($.inv))}$ m/s, $F_p = F_m N^3 = ${sig(($.Fm * $.inv ** 3) / 1000)}$ kN.`],
    second: ($) => {
      const Vm = $.Vp / Math.sqrt($.inv);
      const Fp = $.Fm * ($.Vp / Vm) ** 2 * $.inv ** 2 / 1000;
      return { Vm, Fp };
    },
    cases: [kase('1:25 model with 20 N drag', { inv: 25, Fm: 20, Vp: 10 }, { Vm: 2, Fp: 312.5 })],
  }),

  problem({
    id: 'u5.14.power-scaling',
    title: 'Scaling propulsion power',
    exam: 'u5',
    ch: '5.2',
    lab: 'model',
    src: 'Flux, written for the Model lab',
    topics: ['similitude'],
    principles: ['similitude'],
    vars: { inv: choice([9, '1:9'], [16, '1:16'], [25, '1:25']), Fm: range(10, 30, 10, 'N'), Vp: range(6, 12, 3, 'm/s') },
    text: (T) => `A ${T.inv} ship model towed at Froude speed in water experiences ${T.Fm} of wave drag. The full-size ship sails at ${T.Vp} in water. Find the model power P_m (W) and the scaled ship power P_p (MW).`,
    parts: [
      num('Pm', ($) => $.Fm * ($.Vp / Math.sqrt($.inv)), 'W', { label: 'P_m' }),
      num('Pp', ($) => ($.Fm * ($.Vp / Math.sqrt($.inv)) * $.inv ** 3.5) / 1e6, 'MW', { label: 'P_p' }),
    ],
    level: 3,
    hints: ['Power is P = F·V.', 'With F_p/F_m = N³ and V_p/V_m = N^{1/2}, power scales as N^{7/2}.'],
    steps: ($, sig) => {
      const Vm = $.Vp / Math.sqrt($.inv);
      const Pm = $.Fm * Vm;
      return [String.raw`$V_m = ${sig(Vm)}$ m/s, $P_m = ${sig(Pm)}$ W, $P_p = P_m N^{3.5} = ${sig((Pm * $.inv ** 3.5) / 1e6)}$ MW.`];
    },
    second: ($) => {
      const Vm = $.Vp / Math.sqrt($.inv);
      const Fp = $.Fm * $.inv ** 3;
      return { Pm: $.Fm * Vm, Pp: (Fp * $.Vp) / 1e6 };
    },
    cases: [kase('1:16 model, 20 N, 8 m/s ship', { inv: 16, Fm: 20, Vp: 8 }, { Pm: 40, Pp: 0.655 })],
  }),

  problem({
    id: 'u5.15.which-group',
    title: 'Choose the governing group',
    exam: 'u5',
    ch: '5.2',
    kind: 'conceptual',
    lab: 'model',
    src: 'Flux, written for the Model lab',
    topics: ['similitude'],
    principles: ['similitude'],
    vars: { caseId: choice(['ship', 'ocean waves behind a container ship'], ['sub', 'a deeply submerged submarine'], ['jet', 'a supersonic fighter intake']) },
    text: (T) => `You must design a scale model test for ${T.caseId}. Which dimensionless group governs the primary flow pattern?`,
    parts: [
      pick('group', 'governing group', [
        ['Re', 'Reynolds number (Re)', 'Governs viscous vs inertial balance when no free surface or shock waves act.'],
        ['Ma', 'Mach number (Ma)', 'Governs compressibility and shock waves near or above sound speed.'],
        ['Fr', 'Froude number (Fr)', 'Governs gravity-driven free-surface waves.'],
      ], ($) => ({ ship: 'Fr', sub: 'Re', jet: 'Ma' }[$.caseId])),
    ],
    level: 2,
    hints: ['Identify the dominant force resisting inertia: gravity, viscosity, or compressibility.', 'Free-surface waves involve gravity g; shock waves involve sound speed c.'],
    steps: ($) => [{ ship: 'Free-surface waves make Fr dominant.', sub: 'No free surface or shocks: Re dominates.', jet: 'High speed gas flow: Ma dominates.' }[$.caseId]],
    second: ($) => ({ group: { ship: 'Fr', sub: 'Re', jet: 'Ma' }[$.caseId] }),
    cases: [kase('Container ship waves', { caseId: 'ship' }, { group: 'Fr' })],
  }),

  problem({
    id: 'u5.16.scale-drag-ratio',
    title: 'Drag force when Re matches in one fluid',
    exam: 'u5',
    ch: '5.2',
    kind: 'conceptual',
    lab: 'model',
    src: 'Flux, written for the Model lab',
    topics: ['similitude'],
    principles: ['similitude'],
    vars: { scale: choice([2, 'half-scale'], [5, 'one-fifth scale']) },
    text: (T) => `A ${T.scale} submerged model is tested in the SAME fluid at the exact speed that matches the full-size Reynolds number. How does the drag force on the model compare to the drag force on the full-size body?`,
    parts: [
      pick('cmp', 'model drag vs full-size drag', [
        ['smaller', 'Much smaller (scales as λ²)', 'True only if speed stayed constant. To match Re, speed had to climb as 1/λ.'],
        ['bigger', 'Much larger (scales as 1/λ²)', 'Area shrinks as λ² while V² grows as 1/λ², cancelling exactly.'],
        ['same', 'Identical (F_m = F_p)', 'Since VL = const in the same fluid, (V_m L_m)² = (V_p L_p)², so F_D = ½C_D ρ(VL)² stays unchanged.'],
      ], () => 'same'),
    ],
    level: 2,
    hints: ['Rewrite F_D = ½ C_D ρ V² L² as ½ C_D ρ (VL)².', 'What does matching Re in the same fluid force VL to do?'],
    steps: () => ['Matching Re in the same fluid forces V_m L_m = V_p L_p, so F_m = F_p identically.'],
    second: () => ({ cmp: 'same' }),
    cases: [kase('Half-scale matched Re', { scale: 2 }, { cmp: 'same' })],
  }),

  problem({
    id: 'u5.17.re-mismatch',
    title: 'Quantify the Reynolds mismatch',
    exam: 'u5',
    ch: '5.2',
    lab: 'model',
    src: 'Flux, written for the Model lab',
    topics: ['similitude'],
    principles: ['similitude'],
    vars: {
      inv: choice([16, '1:16'], [25, '1:25'], [100, '1:100']),
      fluid: choice(['mercury', 'mercury (ν = 1.127×10⁻⁷ m²/s)'], ['oil', 'oil (ν = 6.109×10⁻⁵ m²/s)']),
    },
    text: (T) => `A ${T.inv} ship model is towed in ${T.fluid} at its Froude-matched speed. Calculate the ratio Re_m / Re_p compared to the full-size ship running in water.`,
    parts: [num('ratio', ($) => (1 / $.inv) ** 1.5 * (nu('water') / nu($.fluid)), '', { label: 'Re_m/Re_p' })],
    level: 2,
    hints: ['Substitute V_m/V_p = √λ into Re_m/Re_p = (V_m/V_p)(L_m/L_p)(ν_p/ν_m).', 'You get λ^{3/2} (ν_p / ν_m).'],
    steps: ($, sig) => [String.raw`$\mathrm{Re}_m/\mathrm{Re}_p = (1/${$.inv})^{3/2} (\nu_p/\nu_m) = ${sig((1 / $.inv) ** 1.5 * (nu('water') / nu($.fluid)))}$.`],
    sim: {
      scenario: 'tank',
      setup(s, $) { Object.assign(s, { mode: 'surface', fluid: $.fluid, inv: $.inv }); },
      read: (c) => ({ ratio: c.reRatio }),
    },
    cases: [kase('1:25 in mercury', { inv: 25, fluid: 'mercury' }, { ratio: 0.0711 })],
  }),
];
