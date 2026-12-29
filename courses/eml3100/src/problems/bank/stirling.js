/**
 * Unit 6: the two statements of the second law, and the Stirling engine of the class project.
 * The engine holds 0.10 g of air, as the lab's does. Sizes, temperatures and readings are chosen.
 */
import { RAD_S_PER_RPM } from '@flux/subjects/convert.js';
import { fromC } from '@flux/subjects/thermo';
import { celsius, choice, cite, kase, mc, num, problem, range } from '../kit.js';

const [KJ, KPA, CM3, PCT] = [1e3, 1e3, 1e-6, 0.01];
const [M, R, CV] = [1e-4, 287, 718];
const V_MIN = 50 * CM3;
const { abs, log, PI } = Math;
const apart = (list, gap = 0.02) => list.every((a, i) => list.slice(i + 1).every((b) => abs(a - b) > gap * Math.max(abs(a), abs(b))));

/** Heat of an expansion at one temperature, summed under P = mRT/V. */
function under(T, ratio, n = 400) {
  const h = (V_MIN * (ratio - 1)) / n;
  let sum = 0;
  for (let i = 0; i <= n; i++) sum += ((i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * M * R * T) / (V_MIN + i * h);
  return (sum * h) / 3;
}

export default [
  problem({
    id: 'u4.6.statements',
    title: 'Two machines that cannot be',
    exam: 'u4', ch: '6', lab: null,
    src: cite('second-law-statements'),
    topics: ['statements', 'second-law'],
    variety: ['configuration'],
    level: 2,
    vars: {
      kind: choice(['fridge', 'a refrigerator that needs no work'], ['engine', 'an engine that rejects no heat']),
      Q: range(300, 900, 50, 'kJ', KJ), eta: range(25, 45, 5, '%', PCT), cop: range(2, 5, 0.5),
    },
    derive: ($) => ({ net: $.kind === 'fridge' ? $.eta * $.Q : $.cop * $.Q }),
    text: (T, $) => ($.kind === 'fridge'
      ? String.raw`An inventor offers a refrigerator that needs no work. You run it beside an ordinary engine that takes ${T.Q} kJ from the hot side and turns ${T.eta}% of it into work. The refrigerator carries all the heat that the engine rejects back to the hot side. Treat the two as one machine. How much heat does it take from the hot side, and what does it do that no cycle can?`
      : String.raw`An inventor offers an engine that rejects no heat. It takes ${T.Q} kJ from the hot side, and all of its work drives an ordinary refrigerator with a COP of ${T.cop}, which works between the same two sides. Treat the two as one machine. How much heat does it move from the cold side to the hot side, and what does it do that no cycle can?`),
    parts: [
      num('net', ($) => $.net, 'kJ', { scale: KJ, label: 'net heat', traps: [
        [($) => ($.kind === 'fridge' ? $.Q : ($.cop + 1) * $.Q), 'That is what one of the machines moves at the hot side by itself. The other undoes part of it.'],
        [($) => ($.kind === 'fridge' ? (1 - $.eta) * $.Q : ($.cop - 1) * $.Q), 'Follow the hot side once: what does the engine take out, and what does the refrigerator put in?'],
      ] }),
      mc('breaks', [
        ['kelvin', 'It turns heat from one place entirely into work', 'This is the engine that the Kelvin–Planck statement forbids. Heat leaves the hot side, nothing reaches the cold side, and work comes out.'],
        ['clausius', 'It moves heat from cold to hot and takes in no work', 'This is the refrigerator that the Clausius statement forbids. No work crosses the boundary of the pair, and heat still goes uphill.'],
        ['first', 'It gives out more energy than it takes in', 'The energy adds up for each machine and for the pair. The first law has nothing against either of them.'],
      ], ($) => ($.kind === 'fridge' ? 'kelvin' : 'clausius'), { label: 'the pair' }),
    ],
    hints: ['Draw one box around both machines. What still crosses it at the hot side, at the cold side, and as work?', String.raw`Balance each machine with $Q_H = Q_L + W$ first. Then add the flows at each side.`],
    steps: ($, sig) => ($.kind === 'fridge' ? [
      String.raw`The engine gives $W = ${sig($.eta)} \times ${sig($.Q / KJ)} = ${sig($.net / KJ)}$ kJ and rejects $${sig(($.Q - $.net) / KJ)}$ kJ.`,
      String.raw`The refrigerator returns that heat, so the hot side loses $${sig($.Q / KJ)} - ${sig(($.Q - $.net) / KJ)} = ${sig($.net / KJ)}$ kJ and the cold side loses nothing.`,
      'All the heat taken becomes work. That breaks the Kelvin–Planck statement, so the refrigerator cannot exist.',
    ] : [
      String.raw`The engine gives $W = ${sig($.Q / KJ)}$ kJ, all of its heat.`,
      String.raw`The refrigerator lifts $Q_L = ${sig($.cop)} \times ${sig($.Q / KJ)} = ${sig($.net / KJ)}$ kJ and delivers $${sig((($.cop + 1) * $.Q) / KJ)}$ kJ to the hot side.`,
      String.raw`The hot side gains $${sig((($.cop + 1) * $.Q) / KJ)} - ${sig($.Q / KJ)} = ${sig($.net / KJ)}$ kJ, and no work crosses the box. That breaks the Clausius statement.`,
    ]),
    // The pair stores nothing, so the hot side's heat follows from the other two flows.
    second: ($) => {
      const cold = $.kind === 'fridge' ? 0 : $.cop * $.Q;
      const work = $.kind === 'fridge' ? $.Q - (1 - $.eta) * $.Q : 0;
      return { net: (cold + work) / KJ, breaks: work > 0 ? 'kelvin' : 'clausius' };
    },
    cases: [
      kase(cite('second-law-statements'), { kind: 'fridge', Q: 500, eta: 40, cop: 3 }, { net: 200, breaks: 'kelvin' }),
      kase(cite('second-law-statements'), { kind: 'engine', Q: 500, eta: 40, cop: 3 }, { net: 1500, breaks: 'clausius' }),
    ],
  }),

  problem({
    id: 'u4.6.stirling-cycle',
    title: 'One lap of a Stirling engine',
    exam: 'u4', ch: '6', lab: 'stirling',
    src: cite('second-law'),
    topics: ['stirling'],
    variety: ['unknown'],
    level: 2,
    vars: { hot: range(450, 850, 25, 'K'), cold: range(290, 330, 10, 'K'), ratio: range(1.5, 3, 0.1), rec: range(40, 90, 5, '%', PCT) },
    derive: ($) => {
      const exp = M * R * $.hot * log($.ratio);
      const W = exp - M * R * $.cold * log($.ratio);
      const load = M * CV * ($.hot - $.cold);
      const QH = exp + (1 - $.rec) * load;
      return { exp, W, load, QH, eta: W / QH, limit: 1 - $.cold / $.hot };
    },
    valid: ($) => apart([$.QH, $.exp, $.exp + $.load, $.exp + $.rec * $.load]),
    text: (T) => String.raw`An ideal Stirling engine holds 0.10 g of air between ${T.hot} K and ${T.cold} K. Its largest volume is ${T.ratio} times its smallest. The regenerator gives back ${T.rec}% of the heat left in it. For air, $R = 287$ and $c_v = 718$ J/(kg·K). Find the net work of a cycle, the heat from the heater, and the efficiency.`,
    parts: [
      num('W', ($) => $.W, 'J', { label: 'net work', traps: [
        [($) => $.exp, 'That is the work of the expansion alone. Take off the work of the compression.'],
        [($) => $.W / Math.LN10, String.raw`Use the natural logarithm, $\ln$. This used $\log_{10}$.`],
      ] }),
      num('QH', ($) => $.QH, 'J', { label: 'heat from the heater', traps: [
        [($) => $.exp, 'That is right for a perfect regenerator. This one loses some heat, and the heater replaces it.'],
        [($) => $.exp + $.load, 'That is an engine with no regenerator. Part of this heat comes back from the mesh.'],
        [($) => $.exp + $.rec * $.load, 'The heater replaces the share that is lost, and not the share that is kept.'],
      ] }),
      num('eta', ($) => $.eta, '', { label: 'efficiency', traps: [[($) => $.limit, 'That is the Carnot limit. With an imperfect regenerator the engine falls short of it.']] }),
    ],
    hints: ['Which two of the four steps have work? Which two use the regenerator?', String.raw`$W = mR(T_H - T_L)\ln r$ and $Q_H = mRT_H\ln r + (1 - e)mc_v(T_H - T_L)$.`],
    steps: ($, sig) => [
      String.raw`$W = 0.0001 \times 287 \times (${sig($.hot)} - ${sig($.cold)}) \times \ln ${sig($.ratio)} = ${sig($.W)}$ J.`,
      String.raw`The expansion takes $0.0001 \times 287 \times ${sig($.hot)} \times \ln ${sig($.ratio)} = ${sig($.exp)}$ J.`,
      String.raw`The mesh handles $0.0001 \times 718 \times ${sig($.hot - $.cold)} = ${sig($.load)}$ J and loses ${sig(100 * (1 - $.rec))}% of it, so $Q_H = ${sig($.exp)} + ${sig((1 - $.rec) * $.load)} = ${sig($.QH)}$ J.`,
      String.raw`$\eta = ${sig($.W)}/${sig($.QH)} = ${sig($.eta)}$, against a limit of ${sig($.limit)}.`,
    ],
    // Sum P dV on the two isotherms, and find the heater's share from what the cooler must take.
    second: ($) => {
      const [out, back] = [under($.hot, $.ratio), under($.cold, $.ratio)];
      const cooler = back + (1 - $.rec) * M * (1005 - R) * ($.hot - $.cold);
      const QH = out - back + cooler;
      return { W: out - back, QH, eta: 1 - cooler / QH };
    },
    sim: {
      scenario: 'bench',
      setup(s, $) { Object.assign(s, { hot: $.hot, cold: $.cold, ratio: $.ratio, recovery: 100 * $.rec }); },
      read: (c) => ({ W: c.work, QH: c.heat, eta: c.efficiency }),
    },
    cases: [kase(cite('second-law'), { hot: 600, cold: 300, ratio: 2, rec: 70 }, { W: 5.968, QH: 18.4, eta: 0.3244 })],
  }),

  problem({
    id: 'u4.6.regenerator',
    title: 'How good must the regenerator be?',
    exam: 'u4', ch: '6', lab: 'stirling',
    src: cite('second-law'),
    topics: ['stirling'],
    variety: ['unknown'],
    level: 3,
    vars: { hot: range(500, 850, 25, 'K'), cold: range(290, 330, 10, 'K'), ratio: range(1.5, 3, 0.1), share: range(50, 85, 5, '%', PCT) },
    derive: ($) => {
      const exp = M * R * $.hot * log($.ratio);
      const W = exp - M * R * $.cold * log($.ratio);
      const load = M * CV * ($.hot - $.cold);
      const need = exp / $.share;
      return { exp, W, load, need, bare: W / (exp + load), rec: 1 - (need - exp) / load, limit: 1 - $.cold / $.hot };
    },
    valid: ($) => $.rec > 0.15 && $.rec < 0.95 && apart([$.rec, 1 - $.rec, $.share]) && $.bare < $.share * $.limit,
    text: (T) => String.raw`An ideal Stirling engine holds 0.10 g of air between ${T.hot} K and ${T.cold} K, and its volume ratio is ${T.ratio}. For air, $R = 287$ and $c_v = 718$ J/(kg·K). Find its efficiency with no regenerator at all. Then find the share of the heat that a regenerator must give back for the engine to reach ${T.share}% of the Carnot limit.`,
    parts: [
      num('bare', ($) => $.bare, '', { label: 'efficiency with none', traps: [
        [($) => $.limit, 'That needs a perfect regenerator. With none, the heater also warms the air from cold to hot.'],
        [($) => $.W / $.load, 'The heater pays for the expansion as well as for warming the air.'],
      ] }),
      num('rec', ($) => $.rec, '%', { scale: PCT, tol: 0.01, label: 'share it must give back', traps: [
        [($) => 1 - $.rec, 'That is the share it may lose.'],
        [($) => $.share, 'The share of the limit and the share of the heat are different numbers. Find the heat that the heater may supply.'],
      ] }),
    ],
    hints: ['The work does not depend on the regenerator. So a target for the efficiency is a target for the heat.', String.raw`With $Q_H = mRT_H\ln r + (1 - e)mc_v(T_H - T_L)$ and $W/Q_H$ set by the target, solve for $e$.`],
    steps: ($, sig) => [
      String.raw`$W = ${sig($.W)}$ J, the expansion takes $${sig($.exp)}$ J, and warming the air takes $mc_v(T_H - T_L) = ${sig($.load)}$ J.`,
      String.raw`With no regenerator, $\eta = ${sig($.W)}/(${sig($.exp)} + ${sig($.load)}) = ${sig($.bare)}$.`,
      String.raw`The target is $${sig($.share)} \times ${sig($.limit)} = ${sig($.share * $.limit)}$, so the heater may give $${sig($.W)}/${sig($.share * $.limit)} = ${sig($.need)}$ J.`,
      String.raw`Of that, $${sig($.need)} - ${sig($.exp)} = ${sig($.need - $.exp)}$ J may replace losses. So $e = 1 - ${sig($.need - $.exp)}/${sig($.load)} = ${sig(100 * $.rec)}\%$.`,
    ],
    // Search for the recovery that gives the target, with the work summed along the isotherms.
    second: ($) => {
      const [out, back] = [under($.hot, $.ratio), under($.cold, $.ratio)];
      const eta = (e) => (out - back) / (out + (1 - e) * M * CV * ($.hot - $.cold));
      const goal = $.share * (1 - $.cold / $.hot);
      let [lo, hi] = [0, 1];
      for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (eta(mid) < goal) lo = mid; else hi = mid; }
      return { bare: eta(0), rec: 100 * lo };
    },
    sim: {
      scenario: 'bench',
      setup(s, $) { Object.assign(s, { hot: $.hot, cold: $.cold, ratio: $.ratio, recovery: 0 }); },
      read: (c) => ({ bare: c.efficiency }),
    },
    cases: [kase(cite('second-law'), { hot: 600, cold: 300, ratio: 2, share: 75 }, { bare: 0.1783, rec: 81.53 })],
  }),

  problem({
    id: 'u4.6.stirling-bench',
    title: 'A Stirling engine on the bench',
    exam: 'u4', ch: '6', lab: null,
    src: cite('second-law'),
    topics: ['bench', 'stirling'],
    variety: ['representation'],
    level: 2,
    vars: {
      V: range(4, 20, 1, 'cm³', CM3), out: range(112, 130, 1, 'kPa', KPA), back: range(94, 104, 1, 'kPa', KPA),
      rpm: range(300, 900, 30, 'rpm', RAD_S_PER_RPM), Q: range(20, 60, 5, 'W'), tH: celsius(120, 260, 10), tL: celsius(25, 50, 5),
    },
    derive: ($) => {
      const W = ($.out - $.back) * $.V;
      const f = $.rpm / (2 * PI);
      const [P, limit] = [W * f, 1 - fromC($.tL) / fromC($.tH)];
      return { W, f, P, eta: P / $.Q, limit, share: P / $.Q / limit, wrong: 1 - $.tL / $.tH };
    },
    valid: ($) => $.share > 0.06 && $.share < 0.45,
    text: (T) => String.raw`A tabletop Stirling engine turns at ${T.rpm} rpm over a ${T.Q} W electric heater. Its piston sweeps ${T.V} cm³. The mean pressure on the piston is ${T.out} kPa while the gas expands and ${T.back} kPa while it is compressed. The hot plate is at ${T.tH} °C and the cold plate at ${T.tL} °C. Find the power from the loop, and the share of the Carnot limit that the engine reaches.`,
    parts: [
      num('P', ($) => $.P, 'W', { label: 'power from the loop', traps: [
        [($) => $.out * $.V * $.f, 'That is the expansion alone. The gas takes work back on the return stroke.'],
        [($) => (($.out + $.back) / 2) * $.V * $.f, 'The average pressure does no net work. Use the difference between the two strokes.'],
        [($) => 60 * $.P, 'That uses turns in a minute. Divide the rpm by 60.'],
        [($) => $.W * $.rpm, 'That uses radians in a second. Each turn is one cycle, so use turns in a second.'],
      ] }),
      num('share', ($) => $.share, '%', { scale: PCT, label: 'share of the Carnot limit', traps: [
        [($) => $.eta, 'That is the efficiency. Divide it by the limit for these two temperatures.'],
        [($) => $.eta / $.wrong, 'The limit needs kelvin. This used °C.'],
      ] }),
    ],
    hints: ['The loop is as wide as the volume swept. How tall is it, on average?', String.raw`$W = (P_\text{out} - P_\text{back})V$ for each turn. Then compare $\dot W/\dot Q$ with $1 - T_L/T_H$.`],
    steps: ($, sig) => [
      String.raw`$W = (${sig($.out / KPA)} - ${sig($.back / KPA)}) \times 10^3 \times ${sig($.V / CM3)} \times 10^{-6} = ${sig($.W)}$ J a turn.`,
      String.raw`At $${sig(60 * $.f)}/60 = ${sig($.f)}$ turns a second, $\dot W = ${sig($.P)}$ W.`,
      String.raw`$\eta = ${sig($.P)}/${sig($.Q)} = ${sig($.eta)}$, and the limit is $1 - ${sig(fromC($.tL))}/${sig(fromC($.tH))} = ${sig($.limit)}$.`,
      String.raw`The engine reaches $${sig($.eta)}/${sig($.limit)} = ${sig(100 * $.share)}\%$ of the limit.`,
    ],
    // The other way round: the least heat a perfect engine would need for this power, against the heat used.
    second: ($) => {
      const turn = (2 * PI) / $.rpm;
      const P = ($.out * $.V - $.back * $.V) / turn;
      const [TH, TL] = [fromC($.tH), fromC($.tL)];
      return { P, share: (100 * ((P * TH) / (TH - TL))) / $.Q };
    },
    cases: [kase(cite('second-law'), { V: 10, out: 118, back: 98, rpm: 600, Q: 40, tH: 200, tL: 40 }, { P: 2, share: 14.79 })],
  }),
];
