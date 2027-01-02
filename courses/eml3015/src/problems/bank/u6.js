/**
 * Unit 6 bank: laminar Poiseuille flow, head loss, pipe networks, pumps, and NPSHa.
 * Preserves u3.9.poiseuille, u3.10.radius, u3.19.laminar-loss, u3.20.doubling, u3.21.parallel, u3.22.shower (19 total).
 */
import { FLUIDS } from '@flux/subjects/mechanics/couette.js';
import { operatingPoint } from '@flux/subjects/mechanics/eml3015-pump.js';
import { headLoss } from '@flux/subjects/mechanics/headloss.js';
import { choice, kase, num, problem, range } from '../kit.js';

export const PIPE_D = { two: 0.02, four: 0.04 };
export const pipeQ = ($, R = $.R) => (Math.PI * R ** 4 * $.dp) / (8 * FLUIDS[$.fluid].mu * $.L);
export const laminarLoss = ($, c = 64, div = 2) => {
  const D = PIPE_D[$.D];
  const V = $.Q / ((Math.PI * D * D) / 4);
  const Re = (V * D) / 1e-4;
  return (c / Re) * (10 / D) * ((V * V) / (div * 9.80665));
};
export const parallelQA = ($, mode = 'loss') => {
  const DA = 0.015;
  const DB = Number($.DB) / 1000;
  if (mode === 'area') return ($.Q * DA * DA) / (DA * DA + DB * DB);
  if (mode === 'even') return $.Q / 2;
  const a = Math.sqrt(DA ** 5 / 10);
  const b = Math.sqrt(DB ** 5 / $.LB);
  return ($.Q * a) / (a + b);
};
const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });

export default [
  // --- Preserved legacy ids moved cleanly from u3 -> u6 ---
  problem({
    id: 'u3.9.poiseuille',
    title: 'Flow down a tube',
    exam: 'u6',
    ch: '6.1',
    lab: 'pipe',
    src: 'Flux, written for the Pipe lab',
    topics: ['poiseuille'],
    principles: ['poiseuille'],
    vars: { fluid: choice(['oil', 'olive oil (μ = 0.0562 Pa·s)'], ['glycerol', 'glycerol (μ = 1.412 Pa·s)']), R: range(1, 5, 0.5, 'mm', 1e-3), dp: range(5, 50, 5, 'kPa', 1e3), L: range(0.5, 2, 0.5, 'm') },
    text: (T) => `${T.fluid} flows steadily down a long straight tube of radius ${T.R} and length ${T.L}, driven by a pressure drop of ${T.dp}. Assuming laminar flow, what is the flow rate in mL/s?`,
    parts: [num('Q', ($) => pipeQ($) * 1e6, 'mL/s', { label: 'Q' })],
    level: 2,
    hints: ['Fully developed flow does not accelerate: Δp/L balances viscous shear.', 'Q = πR⁴Δp/(8μL). Use R in metres; 1 m³/s is 10⁶ mL/s.'],
    steps: ($, sig) => [String.raw`$Q = \frac{\pi R^4\Delta p}{8\mu L} = ${sig(pipeQ($) * 1e6)}$ mL/s.`],
    sim: { scenario: 'oil', setup(s, $) { Object.assign(s, { geom: 'pipe', fluid: $.fluid, size: $.R * 1e3, dp: $.dp / 1e3, L: $.L }); }, read: (c) => ({ Q: c.numeric.Q * 1e6 }) },
    cases: [kase('The notes olive oil', { fluid: 'oil', R: 2, dp: 10, L: 1 }, { Q: 1.118 })],
  }),

  problem({
    id: 'u3.10.radius',
    title: 'Twice the radius',
    exam: 'u6',
    ch: '6.1',
    kind: 'conceptual',
    lab: 'pipe',
    src: 'Flux, written for the Pipe lab',
    topics: ['poiseuille'],
    principles: ['poiseuille'],
    vars: { change: choice(['radius', 'the tube’s radius is doubled'], ['dp', 'the pressure drop is doubled'], ['length', 'the tube is made twice as long']) },
    text: (T) => `Oil flows slowly and steadily down a long tube. Everything else stays the same, but ${T.change}. By what factor does the flow rate change?`,
    parts: [
      pick('factor', 'the flow rate', [
        ['half', '×½', 'Twice the length halves the gradient Δp/L that drives the flow.'],
        ['two', '×2', 'Q is proportional to Δp: double the push, double the flow.'],
        ['four', '×4', 'The peak speed does go as R², but the area grows as R² too.'],
        ['sixteen', '×16', 'Q = πR⁴Δp/(8μL): R², twice over, from speed and area.'],
      ], ($) => ({ radius: 'sixteen', dp: 'two', length: 'half' }[$.change])),
    ],
    level: 1,
    hints: ['Write Q = πR⁴Δp/(8μL) and change one variable.', 'Check the exponent on the changed quantity.'],
    steps: ($) => [{ radius: 'Q grows as R⁴: 2⁴ = 16.', dp: 'Q grows as Δp: ×2.', length: 'Q falls as 1/L: ×½.' }[$.change]],
    sim: {
      scenario: 'oil',
      setup() {},
      read: (c, s, $) => {
        const base = { fluid: 'oil', R: s.size * 1e-3, dp: s.dp * 1e3, L: s.L };
        const after = { ...base, R: base.R * ($.change === 'radius' ? 2 : 1), dp: base.dp * ($.change === 'dp' ? 2 : 1), L: base.L * ($.change === 'length' ? 2 : 1) };
        const k = pipeQ(after) / c.Q;
        return { factor: k > 10 ? 'sixteen' : k > 3 ? 'four' : k > 1.5 ? 'two' : 'half' };
      },
    },
    cases: [kase('The radius doubled', { change: 'radius' }, { factor: 'sixteen' })],
  }),

  problem({
    id: 'u3.19.laminar-loss',
    title: 'Head loss in laminar flow',
    exam: 'u6',
    ch: '6.2',
    lab: 'headloss',
    src: 'Flux, written for the Head loss lab',
    topics: ['head-loss'],
    principles: ['head-loss'],
    vars: { D: choice(['two', 'a 2 cm pipe'], ['four', 'a 4 cm pipe']), Q: range(0.1, 0.5, 0.1, 'L/s', 1e-3) },
    text: (T) => `An oil with ν = 1.0 × 10⁻⁴ m²/s flows at ${T.Q} through 10 m of ${T.D}. Check that the flow is laminar, then find the head loss in m.`,
    parts: [num('h', ($) => laminarLoss($), 'm', { label: 'h_L' })],
    level: 2,
    hints: ['V = Q/A and Re = VD/ν. It comes out below 2300.', 'h_L = f(L/D)V²/2g with f = 64/Re.'],
    steps: ($, sig) => [String.raw`$h_L = ${sig(laminarLoss($))}$ m.`],
    sim: { scenario: 'laminar', setup(s, $) { Object.assign(s, { fluid: 'oil', lQ: Math.log10($.Q * 1000), Dcm: PIPE_D[$.D] * 100, emm: 0.045 }); }, read: (c) => ({ h: c.hL }) },
    cases: [kase('4 cm at 0.2 L/s', { D: 'four', Q: 0.2 }, { h: 0.3245 })],
  }),

  problem({
    id: 'u3.20.doubling',
    title: 'Double the flow',
    exam: 'u6',
    ch: '6.2',
    kind: 'conceptual',
    lab: 'headloss',
    src: 'Flux, written for the Head loss lab',
    topics: ['head-loss'],
    principles: ['head-loss'],
    vars: { regime: choice(['laminar', 'a laminar oil flow'], ['rough', 'a turbulent water flow in a rough pipe']) },
    text: (T) => `In ${T.regime}, the flow rate doubles. What happens to the head loss along the pipe?`,
    parts: [
      pick('d', 'the head loss', [
        ['same', 'it does not change', 'More flow always costs more head.'],
        ['two', 'it doubles', 'Laminar: f = 64/Re falls as speed rises, so h_L ∝ fV² ∝ V.'],
        ['four', 'it nearly quadruples', 'Rough turbulent: f hardly changes, so h_L ∝ V².'],
      ], ($) => ($.regime === 'laminar' ? 'two' : 'four')),
    ],
    level: 1,
    hints: ['h_L = f(L/D)V²/2g. How does f depend on V in each regime?', 'Laminar f = 64/Re; rough turbulent f levels off.'],
    steps: ($) => [$.regime === 'laminar' ? 'f ∝ 1/V, so h_L ∝ V: ×2.' : 'f nearly constant, so h_L ∝ V²: ×4.'],
    sim: {
      scenario: 'laminar',
      read: (c, s, $) => {
        const base = $.regime === 'laminar' ? { fluid: 'oil', D: 0.05, eps: 0.045e-3 } : { fluid: 'water', D: 0.05, eps: 1e-3 };
        const r = headLoss({ ...base, Q: 0.004 }).hL / headLoss({ ...base, Q: 0.002 }).hL;
        const opts = { same: 1, two: 2, four: 4 };
        return { d: Object.keys(opts).reduce((a, b) => (Math.abs(opts[b] - r) < Math.abs(opts[a] - r) ? b : a)) };
      },
    },
    cases: [kase('Laminar oil', { regime: 'laminar' }, { d: 'two' })],
  }),

  problem({
    id: 'u3.21.parallel',
    title: 'Two pipes in parallel',
    exam: 'u6',
    ch: '6.3',
    lab: 'network',
    src: 'Flux, written for the Network lab',
    topics: ['pipe-network'],
    principles: ['network'],
    vars: { DB: choice(['10', '10 mm'], ['20', '20 mm']), LB: range(2, 20, 2, 'm'), Q: range(0.5, 2, 0.25, 'L/s') },
    valid: ($) => Math.abs(parallelQA($) - parallelQA($, 'area')) > 0.03 * $.Q && Math.abs(parallelQA($) - $.Q / 2) > 0.03 * $.Q,
    text: (T) => `${T.Q} of water splits between two pipes in parallel: A, 15 mm across and 10 m long, and B, ${T.DB} across and ${T.LB} long. Take one friction factor for both. How much flows through A, in L/s?`,
    parts: [num('qa', ($) => parallelQA($), 'L/s', { label: 'Q_A' })],
    level: 2,
    hints: ['Both pipes lose the same head: f(L/D)V²/2g is equal.', 'So Q ∝ √(D⁵/L). Share Q in that ratio.'],
    steps: ($, sig) => [String.raw`$Q_A = ${sig(parallelQA($))}$ L/s.`],
    second: ($) => {
      const DB = Number($.DB) / 1000;
      const flow = (h, D, L) => Math.sqrt((h * D ** 5) / L);
      let lo = 0;
      let hi = 1;
      while (flow(hi, 0.015, 10) + flow(hi, DB, $.LB) < $.Q) hi *= 2;
      for (let k = 0; k < 200; k++) {
        const h = (lo + hi) / 2;
        if (flow(h, 0.015, 10) + flow(h, DB, $.LB) < $.Q) lo = h;
        else hi = h;
      }
      return { qa: flow((lo + hi) / 2, 0.015, 10) };
    },
    cases: [kase('A short 20 mm bypass', { DB: '20', LB: 2, Q: 1 }, { qa: 0.179 })],
  }),

  problem({
    id: 'u3.22.shower',
    title: 'Who gets the water?',
    exam: 'u6',
    ch: '6.3',
    kind: 'conceptual',
    lab: 'network',
    src: 'Flux, written for the Network lab',
    topics: ['pipe-network'],
    principles: ['network'],
    vars: { act: choice(['tap', 'someone opens a downstairs tap on the same supply'], ['bypass', 'a plumber widens one of the two pipes feeding the shower']) },
    text: (T) => `A pump feeds an upstairs shower through a shared trunk pipe. While the shower runs, ${T.act}. What happens to the shower’s flow?`,
    parts: [
      pick('q', 'the shower', [
        ['less', 'it falls', 'More flow through the shared trunk drops junction head.'],
        ['more', 'it rises', 'A wider branch reduces loss and lets more reach the shower.'],
        ['same', 'it stays the same', 'All branches share the pump and trunk head.'],
      ], ($) => ($.act === 'tap' ? 'less' : 'more')),
    ],
    level: 1,
    hints: ['Check which pipes share the change with the shower.', 'Junction head is pump head minus trunk loss.'],
    steps: ($) => [$.act === 'tap' ? 'Trunk loss rises: shower falls.' : 'Branch loss falls: shower rises.'],
    sim: {
      scenario: 'shower',
      setup(s, $) { if ($.act === 'tap') s.open = 0.5; else s.DB = 25; },
      read: (c) => ({ q: c.Qs > 0.0007844 * 1.01 ? 'more' : c.Qs < 0.0007844 * 0.99 ? 'less' : 'same' }),
    },
    cases: [kase('The tap', { act: 'tap' }, { q: 'less' })],
  }),

  // --- New Unit 6 problems ---
  problem({
    id: 'u6.1.slot-flow',
    title: 'Flow in a narrow slot',
    exam: 'u6',
    ch: '6.1',
    lab: 'pipe',
    src: 'Flux, written for the Pipe lab',
    topics: ['poiseuille'],
    principles: ['poiseuille'],
    vars: { fluid: choice(['glycerol', 'glycerol (μ = 1.412 Pa·s)'], ['oil', 'olive oil (μ = 0.0562 Pa·s)']), hMm: range(1, 3, 1, 'mm'), dpKpa: range(10, 40, 10, 'kPa') },
    text: (T) => `${T.fluid} flows through a 0.1 m long horizontal slot of gap ${T.hMm} under pressure drop ${T.dpKpa}. Find flow rate per metre of width q (in mL/(s·m)) and wall shear stress τ_w (Pa).`,
    parts: [
      num('q', ($) => (((($.dpKpa * 1000) * ($.hMm / 1000) ** 3) / (12 * FLUIDS[$.fluid].mu * 0.1)) * 1e6), 'mL/(s·m)', { label: 'q' }),
      num('tau', ($) => (($.hMm / 1000) * ($.dpKpa * 1000)) / (2 * 0.1), 'Pa', { label: 'τ_w' }),
    ],
    level: 2,
    hints: ['Slot flow rate per unit width is q = Δp h³/(12μL).', 'Force balance gives τ_w = hΔp/(2L).'],
    steps: ($, sig) => [String.raw`$q = ${sig((($.dpKpa * 1000 * ($.hMm / 1000) ** 3) / (12 * FLUIDS[$.fluid].mu * 0.1)) * 1e6)}$ mL/(s·m), $\tau_w = ${sig((($.hMm / 1000) * ($.dpKpa * 1000)) / 0.2)}$ Pa.`],
    sim: { scenario: 'slot', setup(s, $) { Object.assign(s, { geom: 'slot', fluid: $.fluid, size: $.hMm, dp: $.dpKpa, L: 0.1 }); }, read: (c) => ({ q: c.Q * 1e6, tau: c.tauWall }) },
    cases: [kase('1 mm glycerol slot at 10 kPa', { fluid: 'glycerol', hMm: 1, dpKpa: 10 }, { q: 5.902, tau: 50 })],
  }),

  problem({
    id: 'u6.2.re-transition',
    title: 'Pipe speed and transition Re',
    exam: 'u6',
    ch: '6.1',
    lab: 'pipe',
    src: 'Flux, written for the Pipe lab',
    topics: ['poiseuille'],
    principles: ['poiseuille'],
    vars: { fluid: choice(['water', 'water (μ = 1.002 mPa·s, ρ = 998 kg/m³)'], ['oil', 'olive oil (μ = 56.2 mPa·s, ρ = 920 kg/m³)']), Dcm: range(2, 6, 2, 'cm') },
    text: (T) => `For ${T.fluid} in a ${T.Dcm} diameter pipe, find the critical mean speed V_crit (m/s) where Re = 2300 and the corresponding flow rate Q_crit (L/s).`,
    parts: [
      num('V', ($) => (2300 * FLUIDS[$.fluid].mu) / (FLUIDS[$.fluid].rho * ($.Dcm / 100)), 'm/s', { label: 'V_crit' }),
      num('Q', ($) => ((2300 * FLUIDS[$.fluid].mu) / (FLUIDS[$.fluid].rho * ($.Dcm / 100))) * ((Math.PI * ($.Dcm / 100) ** 2) / 4) * 1000, 'L/s', { label: 'Q_crit' }),
    ],
    level: 2,
    hints: ['Solve V_crit = 2300 μ/(ρD).', 'Multiply by area πD²/4 and by 1000 to convert to L/s.'],
    steps: ($, sig) => {
      const V = (2300 * FLUIDS[$.fluid].mu) / (FLUIDS[$.fluid].rho * ($.Dcm / 100));
      return [String.raw`$V = ${sig(V)}$ m/s, $Q = ${sig(V * (Math.PI * ($.Dcm / 100) ** 2 / 4) * 1000)}$ L/s.`];
    },
    second: ($) => {
      const D = $.Dcm / 100;
      const nu = FLUIDS[$.fluid].mu / FLUIDS[$.fluid].rho;
      const Q = (2300 * Math.PI * D * nu) / 4;
      return { V: Q / (Math.PI * D * D / 4), Q: Q * 1000 };
    },
    cases: [kase('Water in 4 cm pipe', { fluid: 'water', Dcm: 4 }, { V: 0.0577, Q: 0.0725 })],
  }),

  problem({
    id: 'u6.3.roughness-effect',
    title: 'When does pipe roughness matter?',
    exam: 'u6',
    ch: '6.2',
    kind: 'conceptual',
    lab: 'headloss',
    src: 'Flux, written for the Head loss lab',
    topics: ['head-loss'],
    principles: ['head-loss'],
    vars: { caseId: choice(['lam', 'laminar oil flow (Re = 400)'], ['turb', 'turbulent water flow (Re = 80,000)']) },
    text: (T) => `A pipe wall corrodes from smooth copper (ε = 1.5 µm) to rough iron (ε = 1 mm) carrying ${T.caseId}. How does the friction factor f respond?`,
    parts: [
      pick('res', 'friction factor f', [
        ['same', 'Unchanged (still 64/Re)', 'Laminar flow ignores roughness completely.'],
        ['lower', 'Drops sharply', 'Roughness adds eddy drag; it never lowers turbulent friction.'],
        ['higher', 'Climbs sharply', 'Turbulent eddies penetrate the viscous sublayer and hit the bumps.'],
      ], ($) => ($.caseId === 'lam' ? 'same' : 'higher')),
    ],
    level: 2,
    hints: ['Check whether Re is laminar or turbulent.', 'Only turbulent flow feels ε/D in Colebrook.'],
    steps: ($) => [$.caseId === 'lam' ? 'f = 64/Re is independent of ε.' : 'Higher ε/D increases turbulent f.'],
    second: ($) => ({ res: $.caseId === 'lam' ? 'same' : 'higher' }),
    cases: [kase('Laminar flow', { caseId: 'lam' }, { res: 'same' })],
  }),

  problem({
    id: 'u6.4.head-loss-turb',
    title: 'Turbulent friction and head loss',
    exam: 'u6',
    ch: '6.2',
    lab: 'headloss',
    src: 'Flux, written for the Head loss lab',
    topics: ['head-loss'],
    principles: ['head-loss'],
    vars: { epsMm: choice([0.045, 'steel (ε = 0.045 mm)'], [1, 'rough (ε = 1 mm)']), QLs: range(2, 6, 2, 'L/s') },
    text: (T) => `Water flows at ${T.QLs} through 10 m of 5 cm pipe that is ${T.epsMm}. Find the Colebrook friction factor f and the major head loss h_L (m).`,
    parts: [
      num('f', ($) => headLoss({ fluid: 'water', Q: $.QLs / 1000, D: 0.05, eps: $.epsMm / 1000, L: 10 }).f, '', { label: 'f' }),
      num('hL', ($) => headLoss({ fluid: 'water', Q: $.QLs / 1000, D: 0.05, eps: $.epsMm / 1000, L: 10 }).hL, 'm', { label: 'h_L' }),
    ],
    level: 3,
    hints: ['Find V = Q/A and Re = VD/ν.', 'Apply Darcy-Weisbach h_L = f(L/D)V²/2g.'],
    steps: ($, sig) => {
      const r = headLoss({ fluid: 'water', Q: $.QLs / 1000, D: 0.05, eps: $.epsMm / 1000, L: 10 });
      return [String.raw`$f = ${sig(r.f)}$, $h_L = ${sig(r.hL)}$ m.`];
    },
    sim: { scenario: 'smooth', setup(s, $) { Object.assign(s, { fluid: 'water', lQ: Math.log10($.QLs), Dcm: 5, emm: $.epsMm }); }, read: (c) => ({ f: c.f, hL: c.hL }) },
    cases: [kase('Rough 5 cm pipe at 2 L/s', { epsMm: 1, QLs: 2 }, { f: 0.0494, hL: 0.522 })],
  }),

  problem({
    id: 'u6.5.minor-loss',
    title: 'Minor losses from fittings',
    exam: 'u6',
    ch: '6.2',
    lab: 'headloss',
    src: 'Flux, written for the Head loss lab',
    topics: ['head-loss'],
    principles: ['head-loss'],
    vars: { KL: choice([2, 'two elbows (ΣK_L = 2)'], [6, 'valve and elbows (ΣK_L = 6)']), V: range(2, 5, 1, 'm/s') },
    text: (T) => `Water moves at ${T.V} through a pipe fitted with ${T.KL}. Find the minor head loss h_minor (m) and corresponding pressure drop Δp (kPa, ρ = 998 kg/m³).`,
    parts: [
      num('h', ($) => $.KL * (($.V * $.V) / (2 * 9.80665)), 'm', { label: 'h_minor' }),
      num('dp', ($) => ($.KL * 0.5 * 998 * $.V * $.V) / 1000, 'kPa', { label: 'Δp' }),
    ],
    level: 2,
    hints: ['Minor head loss is h_m = ΣK_L V²/(2g).', 'Convert to pressure drop via Δp = ρgh_m.'],
    steps: ($, sig) => [String.raw`$h_m = ${sig($.KL * $.V * $.V / (2 * 9.80665))}$ m, $\Delta p = ${sig($.KL * 0.5 * 998 * $.V * $.V / 1000)}$ kPa.`],
    second: ($) => {
      const dp = $.KL * 0.5 * 998 * $.V * $.V;
      return { h: dp / (998 * 9.80665), dp: dp / 1000 };
    },
    cases: [kase('ΣK_L = 6 at 3 m/s', { KL: 6, V: 3 }, { h: 2.753, dp: 26.95 })],
  }),

  problem({
    id: 'u6.6.series-pipes',
    title: 'Two pipes in series',
    exam: 'u6',
    ch: '6.3',
    lab: 'network',
    src: 'Flux, written for the Network lab',
    topics: ['pipe-network'],
    principles: ['network'],
    vars: { QLs: choice([2, '2 L/s'], [4, '4 L/s']), D2cm: range(4, 6, 2, 'cm') },
    text: (T) => `Water at ${T.QLs} flows through two pipes in series (f = 0.025 for both): Pipe 1 is 20 m long, 5 cm wide; Pipe 2 is 30 m long, ${T.D2cm} wide. Find the total head loss h_total (m) and fraction occurring in Pipe 1.`,
    parts: [
      num('hTot', ($) => {
        const Q = $.QLs / 1000;
        const h = (L, D) => 0.025 * (L / D) * ((Q / (Math.PI * D * D / 4)) ** 2 / (2 * 9.80665));
        return h(20, 0.05) + h(30, $.D2cm / 100);
      }, 'm', { label: 'h_total' }),
      num('frac1', ($) => {
        const Q = $.QLs / 1000;
        const h = (L, D) => 0.025 * (L / D) * ((Q / (Math.PI * D * D / 4)) ** 2 / (2 * 9.80665));
        const h1 = h(20, 0.05);
        return h1 / (h1 + h(30, $.D2cm / 100));
      }, '', { label: 'h₁/h_total' }),
    ],
    level: 3,
    hints: ['In series, both pipes carry the exact same Q and losses add.', 'Each loss is f(L/D)V²/2g with V = 4Q/(πD²).'],
    steps: ($, sig) => {
      const Q = $.QLs / 1000;
      const h = (L, D) => 0.025 * (L / D) * ((Q / (Math.PI * D * D / 4)) ** 2 / (2 * 9.80665));
      const h1 = h(20, 0.05);
      const h2 = h(30, $.D2cm / 100);
      return [String.raw`$h_1 = ${sig(h1)}$ m, $h_2 = ${sig(h2)}$ m, total $= ${sig(h1 + h2)}$ m.`];
    },
    second: ($) => {
      const coeff = (L, D) => (8 * 0.025 * L) / (Math.PI * Math.PI * 9.80665 * D ** 5);
      const c1 = coeff(20, 0.05);
      const c2 = coeff(30, $.D2cm / 100);
      const Q = $.QLs / 1000;
      return { hTot: (c1 + c2) * Q * Q, frac1: c1 / (c1 + c2) };
    },
    cases: [kase('2 L/s into 4 cm', { QLs: 2, D2cm: 4 }, { hTot: 2.951, frac1: 0.178 })],
  }),

  problem({
    id: 'u6.7.pump-operating',
    title: 'Pump operating point',
    exam: 'u6',
    ch: '6.4',
    lab: 'pump',
    src: 'Flux, written for the Pump lab',
    topics: ['pump'],
    principles: ['pump'],
    vars: { dz: choice([10, '10 m'], [24, '24 m']), KL: range(4, 10, 3, '') },
    text: (T) => `A pump (H₀ = 36 m, K = 45,000 s²/m⁵) drives water up static lift ${T.dz} through 120 m of 8 cm pipe (ε = 0.15 mm, ΣK_L = ${T.KL}). Find the operating flow Q (L/s) and head H (m).`,
    parts: [
      num('Q', ($) => operatingPoint({ H0: 36, Kpump: 45000, dz: $.dz, L: 120, D: 0.08, eps: 0.00015, KL: $.KL }).Q * 1000, 'L/s', { label: 'Q' }),
      num('H', ($) => operatingPoint({ H0: 36, Kpump: 45000, dz: $.dz, L: 120, D: 0.08, eps: 0.00015, KL: $.KL }).H, 'm', { label: 'H' }),
    ],
    level: 3,
    hints: ['Set H₀ − KQ² = Δz + (fL/D + ΣK_L)V²/2g.', 'Read Q and H directly from the intersection in the Pump lab.'],
    steps: ($, sig) => {
      const r = operatingPoint({ H0: 36, Kpump: 45000, dz: $.dz, L: 120, D: 0.08, eps: 0.00015, KL: $.KL });
      return [String.raw`$Q = ${sig(r.Q * 1000)}$ L/s, $H = ${sig(r.H)}$ m.`];
    },
    sim: { scenario: 'normal', setup(s, $) { Object.assign(s, { H0: 36, dz: $.dz, Dcm: 8, KL: $.KL, zSuction: 2 }); }, read: (c) => ({ Q: c.Q * 1000, H: c.H }) },
    cases: [kase('10 m lift, K_L = 4', { dz: 10, KL: 4 }, { Q: 14.37, H: 26.71 })],
  }),

  problem({
    id: 'u6.8.pump-power',
    title: 'Fluid and shaft brake power',
    exam: 'u6',
    ch: '6.4',
    lab: 'pump',
    src: 'Flux, written for the Pump lab',
    topics: ['pump'],
    principles: ['pump'],
    vars: { eta: choice([0.72, '72%'], [0.8, '80%']), QLs: range(10, 20, 5, 'L/s'), H: range(20, 35, 5, 'm') },
    text: (T) => `A pump delivers ${T.QLs} of water (ρ = 998 kg/m³) at total head ${T.H} with efficiency ${T.eta}. Find fluid power W_f (kW) and shaft brake power W_b (kW).`,
    parts: [
      num('Wf', ($) => (998 * 9.80665 * ($.QLs / 1000) * $.H) / 1000, 'kW', { label: 'W_f' }),
      num('Wb', ($) => (998 * 9.80665 * ($.QLs / 1000) * $.H) / (1000 * $.eta), 'kW', { label: 'W_b' }),
    ],
    level: 2,
    hints: ['Fluid power is W_f = ρgQH in watts.', 'Divide by efficiency η to get required shaft power W_b.'],
    steps: ($, sig) => {
      const wf = (998 * 9.80665 * ($.QLs / 1000) * $.H) / 1000;
      return [String.raw`$W_f = ${sig(wf)}$ kW, $W_b = W_f/${$.eta} = ${sig(wf / $.eta)}$ kW.`];
    },
    second: ($) => {
      const dp = 998 * 9.80665 * $.H;
      const wf = (dp * ($.QLs / 1000)) / 1000;
      return { Wf: wf, Wb: wf / $.eta };
    },
    cases: [kase('15 L/s, 25 m, η = 0.72', { eta: 0.72, QLs: 15, H: 25 }, { Wf: 3.67, Wb: 5.10 })],
  }),

  problem({
    id: 'u6.9.pump-stall',
    title: 'When does a pump stall?',
    exam: 'u6',
    ch: '6.4',
    kind: 'conceptual',
    lab: 'pump',
    src: 'Flux, written for the Pump lab',
    topics: ['pump'],
    principles: ['pump'],
    vars: { lift: choice([24, '24 m static lift'], [10, '10 m static lift']) },
    text: (T) => `A centrifugal pump with shut-off head H₀ = 20 m is connected to a pipe system requiring ${T.lift}. What happens when you turn it on?`,
    parts: [
      pick('state', 'pump behavior', [
        ['stalls', 'Stalls at zero flow', 'The shut-off head cannot overcome static elevation Δz.'],
        ['flows', 'Delivers steady positive flow', 'Because H₀ > Δz, the curves intersect at Q > 0.'],
        ['cav', 'Always cavitates instantly', 'Cavitation depends on suction NPSHa, not discharge static lift.'],
      ], ($) => ($.lift > 20 ? 'stalls' : 'flows')),
    ],
    level: 1,
    hints: ['Compare shut-off head H₀ with static elevation Δz.', 'A pump delivers flow only when H₀ > Δz.'],
    steps: ($) => [$.lift > 20 ? '20 m < 24 m: pump stalls at Q = 0.' : '20 m > 10 m: pump delivers steady flow.'],
    sim: { scenario: 'normal', setup(s, $) { Object.assign(s, { H0: 20, dz: $.lift, Dcm: 8, KL: 6, zSuction: 2 }); }, read: (c) => ({ state: c.stalled ? 'stalls' : 'flows' }) },
    cases: [kase('24 m lift', { lift: 24 }, { state: 'stalls' })],
  }),

  problem({
    id: 'u6.10.npsha',
    title: 'Available NPSH check',
    exam: 'u6',
    ch: '6.4',
    lab: 'pump',
    src: 'Flux, written for the Pump lab',
    topics: ['pump'],
    principles: ['pump'],
    vars: { zS: range(2, 6, 2, 'm'), hLs: range(0.5, 1.5, 0.5, 'm') },
    text: (T) => `A pump draws 20 °C water (p_atm = 101.325 kPa, p_v = 2.34 kPa, ρ = 998 kg/m³) from an open sump ${T.zS} below its eye, with suction friction loss ${T.hLs}. Find NPSHa (m) and margin above NPSHr = 3.0 m.`,
    parts: [
      num('npsh', ($) => (101325 - 2340) / (998 * 9.80665) - $.zS - $.hLs, 'm', { label: 'NPSHa' }),
      num('margin', ($) => (101325 - 2340) / (998 * 9.80665) - $.zS - $.hLs - 3, 'm', { label: 'margin' }),
    ],
    level: 2,
    hints: ['(p_atm − p_v)/(ρg) = 10.11 m for 20 °C water.', 'Subtract suction lift z_s and suction loss h_{L,s}.'],
    steps: ($, sig) => {
      const n = (101325 - 2340) / (998 * 9.80665) - $.zS - $.hLs;
      return [String.raw`$\mathrm{NPSH}_a = 10.11 - ${$.zS} - ${$.hLs} = ${sig(n)}$ m, margin $= ${sig(n - 3)}$ m.`];
    },
    second: ($) => {
      const hAtm = 101325 / (998 * 9.80665);
      const hVap = 2340 / (998 * 9.80665);
      const n = hAtm - hVap - $.zS - $.hLs;
      return { npsh: n, margin: n - 3 };
    },
    cases: [kase('2 m lift, 0.5 m loss', { zS: 2, hLs: 0.5 }, { npsh: 7.61, margin: 4.61 })],
  }),

  problem({
    id: 'u6.11.affinity-law',
    title: 'Pump speed affinity laws',
    exam: 'u6',
    ch: '6.4',
    lab: 'pump',
    src: 'Flux, written for the Pump lab',
    topics: ['pump'],
    principles: ['pump'],
    vars: { ratio: choice([1.5, '1.5× speed'], [2, '2× speed']), Q1: range(10, 20, 5, 'L/s'), H1: range(12, 20, 4, 'm') },
    text: (T) => `A pump running at speed N₁ delivers ${T.Q1} at head ${T.H1}. If you spin the pump at ${T.ratio}, find the scaled flow Q₂ (L/s) and head H₂ (m) from affinity laws.`,
    parts: [
      num('Q2', ($) => $.Q1 * $.ratio, 'L/s', { label: 'Q₂' }),
      num('H2', ($) => $.H1 * $.ratio * $.ratio, 'm', { label: 'H₂' }),
    ],
    level: 3,
    hints: ['Flow scales linearly with shaft speed: Q₂/Q₁ = N₂/N₁.', 'Head scales with speed squared: H₂/H₁ = (N₂/N₁)².'],
    steps: ($, sig) => [String.raw`$Q_2 = ${sig($.Q1 * $.ratio)}$ L/s, $H_2 = ${sig($.H1 * $.ratio ** 2)}$ m.`],
    second: ($) => {
      const r = $.ratio;
      return { Q2: $.Q1 * r, H2: $.H1 * r * r };
    },
    cases: [kase('Double speed from 10 L/s, 16 m', { ratio: 2, Q1: 10, H1: 16 }, { Q2: 20, H2: 64 })],
  }),

  problem({
    id: 'u6.12.cavitation-fix',
    title: 'Preventing pump cavitation',
    exam: 'u6',
    ch: '6.4',
    kind: 'conceptual',
    lab: 'pump',
    src: 'Flux, written for the Pump lab',
    topics: ['pump'],
    principles: ['pump'],
    vars: { fix: choice(['lower', 'lowering the pump closer to the sump'], ['throttle', 'partially closing a valve on the suction line']) },
    text: (T) => `A water pump is rattling with suction cavitation because NPSHa < NPSHr. Will ${T.fix} help or hurt?`,
    parts: [
      pick('eff', 'effect on cavitation', [
        ['hurt', 'Hurts (lowers NPSHa)', 'Adding suction restriction raises h_{L,s} and lowers suction pressure further.'],
        ['help', 'Helps (raises NPSHa)', 'Lower suction elevation z_s raises inlet pressure and boosts NPSHa.'],
        ['none', 'No effect on NPSHa', 'Both z_s and h_{L,s} appear directly in NPSHa.'],
      ], ($) => ($.fix === 'lower' ? 'help' : 'hurt')),
    ],
    level: 2,
    hints: ['Check NPSHa = (p_atm − p_v)/(ρg) − z_s − h_{L,s}.', 'Both higher suction lift z_s and higher suction loss h_{L,s} lower NPSHa.'],
    steps: ($) => [$.fix === 'lower' ? 'Lowering z_s raises NPSHa.' : 'Throttling suction raises h_{L,s}, lowering NPSHa.'],
    second: ($) => ({ eff: $.fix === 'lower' ? 'help' : 'hurt' }),
    cases: [kase('Lower the pump', { fix: 'lower' }, { eff: 'help' })],
  }),

  problem({
    id: 'u6.13.wall-shear-dp',
    title: 'Wall shear from pressure drop',
    exam: 'u6',
    ch: '6.1',
    lab: 'pipe',
    src: 'Flux, written for the Pipe lab',
    topics: ['poiseuille'],
    principles: ['poiseuille'],
    vars: { Rmm: range(2, 6, 2, 'mm'), dpKpa: range(10, 30, 10, 'kPa') },
    text: (T) => `Oil flows steadily through a 1.0 m straight pipe of radius ${T.Rmm} under pressure drop ${T.dpKpa}. Find wall shear stress τ_w (Pa) and axial force on the pipe wall F (N).`,
    parts: [
      num('tau', ($) => (($.Rmm / 1000) * ($.dpKpa * 1000)) / 2, 'Pa', { label: 'τ_w' }),
      num('F', ($) => (Math.PI * ($.Rmm / 1000) ** 2) * ($.dpKpa * 1000), 'N', { label: 'F' }),
    ],
    level: 2,
    hints: ['Force balance: Δp(πR²) = τ_w(2πRL).', 'So τ_w = RΔp/(2L).'],
    steps: ($, sig) => [String.raw`$\tau_w = ${sig((($.Rmm / 1000) * ($.dpKpa * 1000)) / 2)}$ Pa, $F = ${sig(Math.PI * ($.Rmm / 1000) ** 2 * $.dpKpa * 1000)}$ N.`],
    second: ($) => {
      const R = $.Rmm / 1000;
      const dp = $.dpKpa * 1000;
      const tau = (R * dp) / 2;
      return { tau, F: tau * 2 * Math.PI * R * 1 };
    },
    cases: [kase('4 mm radius, 20 kPa', { Rmm: 4, dpKpa: 20 }, { tau: 40, F: 1.005 })],
  }),
];
