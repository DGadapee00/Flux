/**
 * Unit 4 in use: name the energy that is paid for, find the limit, then compute.
 * Water is IAPWS-IF97 and air is the NASA polynomials. Where a table serves, `alt` accepts the value
 * read from Unit 1's steam rows or this unit's air rows. Powers, flows, prices, heating values and
 * the shares of Carnot's limit are chosen for the practice.
 */
import { J_PER_BTU } from '@flux/subjects/convert.js';
import { classifyByLimit, fromC, fromF, gas, heatByCp, satT } from '@flux/subjects/thermo';
import { readAir } from '../../data/air-table.js';
import { celsius, choice, cite, fahrenheit, kase, mc, num, problem, range } from '../kit.js';

const AIR = gas('air');
const [KJ, MJ, KW, MW, KWH] = [1e3, 1e6, 1e3, 1e6, 3.6e6];
const [CP, K, C_W, RHO] = [1005, 1.4, 4180, 1000];
const [H_ICE, C_ICE] = [334e3, 2100];
const P_ROOM = 101325;
const { abs, log, exp, max, sqrt } = Math;
/** What a pressure ratio does to the temperature of cold air. */
const lift = (rp) => rp ** ((K - 1) / K);
const apart = (list, gap = 0.02) => list.every((a, i) => list.slice(i + 1).every((b) => abs(a - b) > gap * max(abs(a), abs(b))));

/** A saturated-water column read between two rows 5 °C apart. */
function satRow(tC, key) {
  const a = Math.floor(tC / 5) * 5;
  const [lo, hi] = [a, a + 5].map((t) => satT(fromC(t))[key]);
  return lo + ((tC - a) / 5) * (hi - lo);
}
const hAir = (T) => AIR.h(T) - AIR.h(273.15);
const PCT = 0.01;

export default [
  problem({
    id: 'u4.6.river',
    title: 'What a power station does to a river',
    exam: 'u4', ch: '6', lab: null,
    src: cite('heat-engines'),
    topics: ['heat-engine'],
    variety: ['unknown'],
    level: 2,
    vars: { P: range(200, 900, 50, 'MW', MW), eta: range(32, 42, 1, '%', PCT), flow: range(20, 90, 5, 'm³/s') },
    derive: ($) => { const QH = $.P / $.eta; return { QH, QL: QH - $.P, dT: (QH - $.P) / (RHO * C_W * $.flow) }; },
    valid: ($) => $.dT > 1.5 && $.dT < 12,
    text: (T) => String.raw`A power station sends out ${T.P} MW of electricity and turns ${T.eta}% of its fuel's heat into work. A river takes the rest. Of the river, ${T.flow} m³/s passes through the station. Water holds 1000 kg/m³ and 4.18 kJ/(kg·K). Find the heat the river takes, and how much warmer the water comes back.`,
    parts: [
      num('QL', ($) => $.QL, 'MW', { scale: MW, label: 'heat to the river', traps: [
        [($) => $.QH, 'That is all the heat from the fuel. Part of it left as electricity.'],
        [($) => $.P * (1 - $.eta), 'The rejected share applies to the heat taken in, and not to the electricity sent out.'],
      ] }),
      num('dT', ($) => $.dT, '°C', { label: 'rise in temperature', traps: [
        [($) => $.P / (RHO * C_W * $.flow), 'That puts the electricity into the river. The river gets the rejected heat.'],
        [($) => $.QH / (RHO * C_W * $.flow), 'That puts all of the fuel’s heat into the river. The electricity went elsewhere.'],
      ] }),
    ],
    hints: ['The electricity is known, and so is the share of the heat it stands for. How much heat went in?', String.raw`$\dot Q_H = \dot W/\eta$ and $\dot Q_L = \dot Q_H - \dot W$. The river's own balance is $\dot Q_L = \dot m c\,\Delta T$.`],
    steps: ($, sig) => [
      String.raw`$\dot Q_H = ${sig($.P / MW)}/${sig($.eta)} = ${sig($.QH / MW)}$ MW.`,
      String.raw`$\dot Q_L = ${sig($.QH / MW)} - ${sig($.P / MW)} = ${sig($.QL / MW)}$ MW.`,
      String.raw`$\Delta T = ${sig($.QL / KW)}/(${sig($.flow * RHO)} \times 4.18) = ${sig($.dT)}$ °C.`,
    ],
    second: ($) => { const QL = $.P * (1 / $.eta - 1); return { QL: QL / MW, dT: QL / $.flow / (RHO * C_W) }; },
    cases: [kase(cite('heat-engines'), { P: 600, eta: 36, flow: 50 }, { QL: 1066.7, dT: 5.104 })],
  }),

  problem({
    id: 'u4.6.cooling-tower',
    title: 'The water a cooling tower drinks',
    exam: 'u4', ch: '6', lab: null,
    src: cite('heat-engines'),
    topics: ['heat-engine', 'tables'],
    variety: ['unknown'],
    level: 2,
    vars: { P: range(200, 900, 50, 'MW', MW), eta: range(32, 46, 1, '%', PCT), tC: celsius(22, 38, 1) },
    derive: ($) => { const QL = $.P * (1 / $.eta - 1); const s = satT(fromC($.tC)); return { QL, s, m: QL / s.hfg }; },
    valid: ($) => $.tC % 5 !== 0,
    text: (T) => String.raw`A power station of ${T.P} MW has an efficiency of ${T.eta}%. It stands far from any river, so its waste heat evaporates water in a cooling tower at ${T.tC} °C. Suppose all of the waste heat goes this way. Find the water that evaporates each second, and the water used for one kilowatt-hour of electricity.`,
    parts: [
      num('m', ($) => $.m, 'kg/s', { label: 'water evaporated', alt: ($) => $.QL / satRow($.tC, 'hfg'), traps: [
        [($) => $.QL / $.s.hg, 'That uses h_g. The water was liquid already, so only h_fg is needed to evaporate it.'],
        [($) => $.P / $.eta / $.s.hfg, 'That evaporates water with all of the fuel’s heat. The electricity takes its share first.'],
      ] }),
      num('use', ($) => ($.m * KWH) / $.P, 'kg/kWh', { label: 'water per kilowatt-hour', alt: ($) => (($.QL / satRow($.tC, 'hfg')) * KWH) / $.P, traps: [
        [($) => ($.m * 1e3) / $.P, 'That is per kilowatt-second. An hour has 3600 seconds.'],
        [($) => ($.m * KWH) / ($.P / $.eta), 'That is per kilowatt-hour of heat from the fuel. Divide by the electricity.'],
      ] }),
    ],
    hints: ['Find the waste heat first. Then ask what one kilogram of water carries away when it evaporates.', String.raw`$\dot Q_L = \dot W(1/\eta - 1)$ and $\dot m = \dot Q_L/h_{fg}$, with $h_{fg}$ between two rows of the saturated table.`],
    steps: ($, sig) => [
      String.raw`$\dot Q_L = ${sig($.P / MW)}\,(1/${sig($.eta)} - 1) = ${sig($.QL / MW)}$ MW.`,
      String.raw`At ${$.tC} °C, $h_{fg} = ${sig($.s.hfg / KJ)}$ kJ/kg.`,
      String.raw`$\dot m = ${sig($.QL / KW)}/${sig($.s.hfg / KJ)} = ${sig($.m)}$ kg/s.`,
      String.raw`In an hour that is ${sig($.m * 3600)} kg for ${sig($.P / KW)} kWh, or $${sig(($.m * KWH) / $.P)}$ kg/kWh.`,
    ],
    second: ($) => { const perKWh = ((1 - $.eta) / $.eta) * (KWH / ($.s.hg - $.s.hf)); return { m: (perKWh * $.P) / KWH, use: perKWh }; },
    cases: [kase(cite('heat-engines'), { P: 500, eta: 38, tC: 28 }, { m: 334.9, use: 2.411 })],
  }),

  problem({
    id: 'u4.6.unavoidable',
    title: 'How much waste heat is the design’s fault?',
    exam: 'u4', ch: '6', lab: 'claims',
    src: cite('carnot'),
    topics: ['carnot', 'heat-engine'],
    variety: ['unknown'],
    level: 2,
    vars: { P: range(300, 900, 50, 'MW', MW), eta: range(28, 42, 1, '%', PCT), tH: celsius(300, 600, 20), tL: celsius(10, 35, 5) },
    derive: ($) => { const QH = $.P / $.eta; const [TH, TL] = [fromC($.tH), fromC($.tL)]; return { QH, TH, TL, QL: QH - $.P, least: (QH * TL) / TH }; },
    valid: ($) => $.eta < 0.8 * (1 - $.TL / $.TH) && apart([$.least, ($.QH * $.tL) / $.tH, $.QH * (1 - $.TL / $.TH), $.QL], 0.03),
    text: (T) => String.raw`A steam station sends out ${T.P} MW at an efficiency of ${T.eta}%. Its steam is at ${T.tH} °C and its river at ${T.tL} °C. Find the heat it rejects now. Then find the least heat that any engine would reject, with the same heat taken in and the same two temperatures.`,
    parts: [
      num('QL', ($) => $.QL, 'MW', { scale: MW, label: 'heat rejected now', traps: [
        [($) => $.QH, 'That is the heat taken in. The work comes off it.'],
        [($) => $.P * (1 - $.eta), 'The rejected share applies to the heat taken in, and not to the electricity.'],
      ] }),
      num('least', ($) => $.least, 'MW', { scale: MW, label: 'least heat rejected', traps: [
        [($) => ($.QH * $.tL) / $.tH, 'The ratio of temperatures needs kelvin.'],
        [($) => $.QH * (1 - $.TL / $.TH), 'That is the most work the engine could give. The question asks for what is left.'],
      ] }),
    ],
    hints: ['One engine throws away the least. What does the second law say about its two heats?', String.raw`For a reversible engine $Q_L/Q_H = T_L/T_H$, in kelvin. Find $\dot Q_H = \dot W/\eta$ first.`],
    steps: ($, sig) => [
      String.raw`$\dot Q_H = ${sig($.P / MW)}/${sig($.eta)} = ${sig($.QH / MW)}$ MW, so $\dot Q_L = ${sig($.QL / MW)}$ MW.`,
      String.raw`At best, $\dot Q_L = ${sig($.QH / MW)} \times ${sig($.TL)}/${sig($.TH)} = ${sig($.least / MW)}$ MW.`,
      String.raw`So ${sig((100 * $.least) / $.QL)}% of the waste heat belongs to the temperatures. A better machine can only save the rest.`,
    ],
    second: ($) => ({ QL: ($.P * (1 - $.eta)) / $.eta / MW, least: ($.QH - $.QH * (1 - $.TL / $.TH)) / MW }),
    sim: {
      scenario: 'coal',
      setup(s, $) { Object.assign(s, { TH: $.TH, TL: $.TL, QH: 1000, W: 1000 * $.eta, QL: 1000 * (1 - $.eta) }); },
      read: (c, s, $) => ({ least: (1 - c.limit) * $.QH }),
    },
    cases: [kase(cite('carnot'), { P: 500, eta: 38, tH: 560, tL: 25 }, { QL: 815.79, least: 470.87 })],
  }),

  problem({
    id: 'u4.6.coal-train',
    title: 'A day’s coal, and what a better station saves',
    exam: 'u4', ch: '6', lab: null,
    src: cite('heat-engines'),
    topics: ['heat-engine'],
    variety: ['unknown'],
    level: 2,
    vars: { P: range(300, 900, 50, 'MW', MW), eta: range(32, 38, 1, '%', PCT), up: range(2, 8, 1, 'points', PCT), q: range(20, 30, 1, 'MJ/kg', MJ) },
    derive: ($) => { const day = (e) => (($.P / e) * 86400) / $.q; return { now: day($.eta), saved: day($.eta) - day($.eta + $.up) }; },
    text: (T, $) => String.raw`A coal station of ${T.P} MW runs all day at an efficiency of ${T.eta}%. Each kilogram of its coal gives ${T.q} MJ of heat. How many tonnes does it burn in a day? How many tonnes a day would a station of the same power save, at an efficiency of ${Math.round(100 * ($.eta + $.up))}%?`,
    parts: [
      num('now', ($) => $.now, 't', { scale: 1e3, label: 'coal in a day', traps: [
        [($) => $.now * $.eta, 'That is enough heat to equal the electricity. The engine needs more, by the efficiency.'],
        [($) => $.now / 24, 'That is one hour of coal. A day has 24.'],
      ] }),
      num('saved', ($) => $.saved, 't', { scale: 1e3, label: 'coal saved in a day', traps: [
        [($) => $.now * $.up, 'The efficiency divides the power, so the points cannot be taken off the coal. Work out both days and subtract.'],
        [($) => $.now - $.saved, 'That is what the better station burns. The question asks for the difference.'],
      ] }),
    ],
    hints: ['Go from electricity to heat, and from heat to coal. Which way does the efficiency go in the first step?', String.raw`$\dot Q_H = \dot W/\eta$. A day has 86 400 s. Do the sum twice and subtract.`],
    steps: ($, sig) => [
      String.raw`$\dot Q_H = ${sig($.P / MW)}/${sig($.eta)} = ${sig($.P / $.eta / MW)}$ MW, which is $${sig($.P / $.eta / $.q)}$ kg of coal a second.`,
      String.raw`In 86 400 s that is $${sig($.now / 1e3)}$ t.`,
      String.raw`At the better efficiency it is $${sig(($.now - $.saved) / 1e3)}$ t, so $${sig($.saved / 1e3)}$ t is saved each day.`,
    ],
    second: ($) => ({ now: ($.P * 86400) / ($.eta * $.q) / 1e3, saved: ((($.P * 86400) / $.q) * $.up) / ($.eta * ($.eta + $.up)) / 1e3 }),
    cases: [kase(cite('heat-engines'), { P: 500, eta: 36, up: 4, q: 24 }, { now: 5000, saved: 500 })],
  }),

  problem({
    id: 'u4.6.heat-rate',
    title: 'Reading a heat rate',
    exam: 'u4', ch: '6', lab: null,
    src: cite('heat-engines'),
    topics: ['heat-engine'],
    variety: ['representation'],
    level: 1,
    vars: { rate: range(8600, 11600, 100, 'kJ/kWh', KJ), P: range(5, 60, 5, 'MW', MW) },
    derive: ($) => ({ eta: KWH / $.rate }),
    text: (T) => String.raw`The data sheet of a gas turbine gives no efficiency. It gives a heat rate of ${T.rate} kJ/kWh: the heat from fuel for each kilowatt-hour of electricity. Find the efficiency, and the heat the fuel must supply when the turbine makes ${T.P} MW.`,
    parts: [
      num('eta', ($) => $.eta, '', { label: 'efficiency', traps: [
        [($) => 1 / $.eta, 'That is heat over work. Turn it over.'],
        [($) => 1000 * KJ / $.rate, 'A kilowatt-hour is 3600 kJ, because an hour has 3600 seconds.'],
      ] }),
      num('Q', ($) => $.P / $.eta, 'MW', { scale: MW, label: 'heat from the fuel', traps: [
        [($) => $.P * $.eta, 'The fuel gives more heat than the engine gives work. Divide by the efficiency.'],
        [($) => ($.P * $.rate) / MJ, 'The heat rate is for each hour. Divide by 3600 to use it with a power.'],
      ] }),
    ],
    hints: ['Efficiency has no units. Put the kilowatt-hour into the same unit as the heat.', String.raw`$1$ kWh $= 3600$ kJ, so $\eta = 3600/\text{heat rate}$.`],
    steps: ($, sig) => [
      String.raw`$\eta = 3600/${sig($.rate / KJ)} = ${sig($.eta)}$.`,
      String.raw`$\dot Q_H = ${sig($.P / MW)}/${sig($.eta)} = ${sig($.P / $.eta / MW)}$ MW.`,
    ],
    second: ($) => { const Q = (($.P / KW) * $.rate) / 3600; return { eta: $.P / Q, Q: Q / MW }; },
    cases: [kase(cite('heat-engines'), { rate: 9700, P: 25 }, { eta: 0.37113, Q: 67.36 })],
  }),

  problem({
    id: 'u4.6.combined',
    title: 'A second engine on the first one’s exhaust',
    exam: 'u4', ch: '6', lab: null,
    src: cite('heat-engines'),
    topics: ['heat-engine', 'brayton'],
    variety: ['configuration'],
    level: 2,
    vars: { P: range(100, 400, 20, 'MW', MW), a: range(32, 43, 1, '%', PCT), b: range(25, 40, 1, '%', PCT) },
    derive: ($) => { const QH = $.P / $.a; const P2 = $.b * (QH - $.P); return { QH, P2, eta: ($.P + P2) / QH }; },
    valid: ($) => abs($.a - $.b) > 0.015,
    text: (T) => String.raw`A gas turbine makes ${T.P} MW at an efficiency of ${T.a}%. A boiler catches all the heat it rejects and drives a steam turbine, which turns ${T.b}% of that heat into work. Find the power of the steam turbine and the efficiency of the two together.`,
    parts: [
      num('P2', ($) => $.P2, 'MW', { scale: MW, label: 'steam turbine power', traps: [
        [($) => $.b * $.P, 'The steam runs on the gas turbine’s rejected heat, and not on its electricity.'],
        [($) => $.b * $.QH, 'The fuel’s heat has already passed one engine. The steam side gets what is left.'],
      ] }),
      num('eta', ($) => $.eta, '', { label: 'efficiency of the two', traps: [
        [($) => $.a + $.b, 'The efficiencies do not add. The second engine works on a smaller heat than the first.'],
        [($) => $.a * $.b, 'That is smaller than either. The second engine adds work. It does not take any away.'],
      ] }),
    ],
    hints: ['Follow one unit of the fuel’s heat. How much passes the first engine unused?', String.raw`$\dot W_2 = \eta_2(\dot Q_H - \dot W_1)$. For the pair, divide all the work by the fuel's heat.`],
    steps: ($, sig) => [
      String.raw`$\dot Q_H = ${sig($.P / MW)}/${sig($.a)} = ${sig($.QH / MW)}$ MW, so ${sig(($.QH - $.P) / MW)} MW is rejected.`,
      String.raw`$\dot W_2 = ${sig($.b)} \times ${sig(($.QH - $.P) / MW)} = ${sig($.P2 / MW)}$ MW.`,
      String.raw`$\eta = (${sig($.P / MW)} + ${sig($.P2 / MW)})/${sig($.QH / MW)} = ${sig($.eta)}$.`,
    ],
    second: ($) => { const eta = 1 - (1 - $.a) * (1 - $.b); return { P2: ($.P * (eta / $.a - 1)) / MW, eta }; },
    cases: [kase(cite('heat-engines'), { P: 280, a: 40, b: 35 }, { P2: 147, eta: 0.61 })],
  }),

  problem({
    id: 'u4.6.heating-bill',
    title: 'A month of heating, two ways',
    exam: 'u4', ch: '6', lab: null,
    src: cite('refrigerators'),
    topics: ['refrigerator'],
    variety: ['unknown'],
    level: 1,
    vars: { Q: range(1000, 3000, 100, 'kWh', KWH), cop: range(2, 4.4, 0.2, ''), cost: range(10, 30, 1, 'cents') },
    derive: ($) => ({ E: $.Q / $.cop, saved: (($.Q - $.Q / $.cop) / KWH) * $.cost }),
    text: (T) => String.raw`A house needs ${T.Q} kWh of heat in a cold month. A heat pump supplies it with an average COP of ${T.cop}. Electricity costs ${T.cost} cents per kWh. How much electricity does the heat pump use? How much money does it save, compared with plain electric heaters?`,
    parts: [
      num('E', ($) => $.E, 'kWh', { scale: KWH, label: 'electricity used', traps: [
        [($) => $.Q * $.cop, 'The heat is COP times the work. So the work is the heat divided by the COP.'],
        [($) => $.Q - $.E, 'That is the heat taken from outdoors. It is free, so it is not on the bill.'],
      ] }),
      num('saved', ($) => $.saved, 'dollars', { scale: 100, label: 'money saved', traps: [
        [($) => ($.E / KWH) * $.cost, 'That is the heat pump’s bill. Subtract it from the bill of the electric heaters.'],
        [($) => $.saved * 100, 'The price is in cents. Divide by 100.'],
      ] }),
    ],
    hints: ['An electric heater gives one unit of heat for each unit of electricity. What does the heat pump give?', String.raw`$W = Q_H/\mathrm{COP_{HP}}$. The saving is $(Q_H - W)$ times the price.`],
    steps: ($, sig) => [
      String.raw`$W = ${sig($.Q / KWH)}/${sig($.cop)} = ${sig($.E / KWH)}$ kWh.`,
      String.raw`Electric heaters need all ${sig($.Q / KWH)} kWh. The difference is ${sig(($.Q - $.E) / KWH)} kWh.`,
      String.raw`At ${sig($.cost)} cents each, that is $${sig($.saved / 100)}$ dollars.`,
    ],
    second: ($) => { const free = $.Q * (1 - 1 / $.cop); return { E: ($.Q - free) / KWH, saved: (free / KWH) * ($.cost / 100) }; },
    cases: [kase(cite('refrigerators'), { Q: 1800, cop: 3, cost: 16 }, { E: 600, saved: 192 })],
  }),

  problem({
    id: 'u4.6.cold-night',
    title: 'When the heat pump cannot keep up',
    exam: 'u4', ch: '6', lab: null,
    src: cite('refrigerators'),
    topics: ['refrigerator'],
    variety: ['configuration'],
    level: 3,
    vars: { U: range(200, 380, 10, 'W/K'), tC: celsius(-20, -6, 1), cap: range(4, 8, 0.5, 'kW', KW), cop: range(1.8, 3, 0.1, '') },
    derive: ($) => { const need = $.U * (21 - $.tC); return { need, strip: need - $.cap, P: $.cap / $.cop + need - $.cap }; },
    valid: ($) => $.strip > 800 && $.strip < 0.6 * $.need,
    text: (T) => String.raw`A house at 21 °C loses ${T.U} W for each degree it is warmer than outdoors. Tonight it is ${T.tC} °C outside. At that temperature the heat pump can deliver ${T.cap} kW, with a COP of ${T.cop}. Plain electric strips make up the rest. Find the heat the house needs and the electric power it draws.`,
    parts: [
      num('need', ($) => $.need, 'kW', { scale: KW, label: 'heat needed', traps: [
        [($) => $.U * (21 + $.tC), 'Mind the sign. Outdoors is below zero, so the difference is larger than 21.'],
        [($) => $.U * abs($.tC), 'The loss goes with the difference between indoors and outdoors.'],
      ] }),
      num('P', ($) => $.P, 'kW', { scale: KW, label: 'electric power', traps: [
        [($) => $.need / $.cop, 'That asks more heat of the pump than it can deliver tonight. Only its own share is divided by the COP.'],
        [($) => $.cap / $.cop, 'That is the heat pump alone. The strips draw one watt for each watt they give.'],
        [($) => $.need, 'That is a house with electric strips alone. The heat pump covers part of it for less.'],
      ] }),
    ],
    hints: ['Split the heat into what the pump delivers and what is left. Each part has its own COP.', String.raw`$\dot W = \dot Q_{pump}/\mathrm{COP} + (\dot Q_{need} - \dot Q_{pump})$. A strip heater's COP is 1.`],
    steps: ($, sig) => [
      String.raw`The house needs $${sig($.U)} \times ${21 - $.tC} = ${sig($.need)}$ W, or ${sig($.need / KW)} kW.`,
      String.raw`The pump draws $${sig($.cap / KW)}/${sig($.cop)} = ${sig($.cap / $.cop / KW)}$ kW.`,
      String.raw`The strips give and draw $${sig($.need / KW)} - ${sig($.cap / KW)} = ${sig($.strip / KW)}$ kW.`,
      String.raw`Together: $${sig($.P / KW)}$ kW.`,
    ],
    second: ($) => { const free = $.cap * (1 - 1 / $.cop); const need = $.U * (fromC(21) - fromC($.tC)); return { need: need / KW, P: (need - free) / KW }; },
    cases: [kase(cite('refrigerators'), { U: 280, tC: -15, cap: 6, cop: 2.5 }, { need: 10.08, P: 6.48 })],
  }),

  problem({
    id: 'u4.6.gas-or-pump',
    title: 'Burn the gas at home, or at the power station?',
    exam: 'u4', ch: '6', lab: null,
    src: cite('refrigerators'),
    topics: ['refrigerator', 'heat-engine'],
    variety: ['configuration'],
    level: 3,
    vars: { f: range(80, 97, 1, '%', PCT), s: range(34, 60, 1, '%', PCT), line: range(4, 8, 1, '%', PCT), cop: range(1.4, 4, 0.2, '') },
    derive: ($) => ({ even: $.f / ($.s * (1 - $.line)) }),
    valid: ($) => abs($.cop / $.even - 1) > 0.05,
    text: (T) => String.raw`One house burns natural gas in a furnace that delivers ${T.f}% of its heat. The house next door has a heat pump with a COP of ${T.cop}. Its electricity comes from a gas-fired station with an efficiency of ${T.s}%, and ${T.line}% of that electricity is lost on the way. Find the COP at which both houses would use the same amount of gas. Which house uses less?`,
    parts: [
      num('even', ($) => $.even, '', { label: 'COP for equal gas', traps: [
        [($) => 1 / ($.s * (1 - $.line)), 'That gives the furnace an efficiency of 100%. It loses some heat up the chimney.'],
        [($) => $.f / $.s, 'The electricity shrinks on the lines before it reaches the house.'],
        [($) => ($.s * (1 - $.line)) / $.f, 'That is upside down. The pump has to make up for what the station throws away.'],
      ] }),
      mc('less', [
        ['pump', 'The house with the heat pump', 'It needs less gas when its COP is above the break-even value. Each unit of heat then costs less than 1/η of the furnace.'],
        ['furnace', 'The house with the furnace', 'It needs less gas when the pump’s COP is below the break-even value. The station’s waste heat is then not made up at the house.'],
      ], ($) => ($.cop > $.even ? 'pump' : 'furnace'), { label: 'uses less gas' }),
    ],
    hints: ['Start with 100 units of heat in the gas. How much heat reaches each house?', String.raw`The furnace gives $\eta_f$. The other way gives $\eta_s(1 - \text{loss})\,\mathrm{COP}$. Set them equal.`],
    steps: ($, sig) => [
      String.raw`From 100 units of gas heat, the furnace delivers ${sig(100 * $.f)}.`,
      String.raw`The station delivers $100 \times ${sig($.s)} \times ${sig(1 - $.line)} = ${sig(100 * $.s * (1 - $.line))}$ units of electricity to the house.`,
      String.raw`Equal gas needs $\mathrm{COP} = ${sig(100 * $.f)}/${sig(100 * $.s * (1 - $.line))} = ${sig($.even)}$.`,
      String.raw`The pump's COP is ${sig($.cop)}, so the ${$.cop > $.even ? 'heat pump' : 'furnace'} uses less gas.`,
    ],
    second: ($) => { const gasFurnace = 1 / $.f; const gasPump = (c) => 1 / (c * $.s * (1 - $.line)); return { even: gasPump(1) / gasFurnace, less: gasPump($.cop) < gasFurnace ? 'pump' : 'furnace' }; },
    cases: [kase(cite('refrigerators'), { f: 95, s: 45, line: 5, cop: 3 }, { even: 2.2222, less: 'pump' })],
  }),

  problem({
    id: 'u4.6.open-door',
    title: 'Cooling the kitchen with the fridge door open',
    exam: 'u4', ch: '6', lab: null,
    src: cite('refrigerators'),
    topics: ['refrigerator'],
    variety: ['configuration'],
    level: 1,
    vars: { P: range(80, 240, 5, 'W'), cop: range(1.2, 3, 0.1, '') },
    derive: ($) => ({ QL: $.P * $.cop }),
    text: (T) => String.raw`On a hot day somebody leaves the refrigerator door open to cool the kitchen. The compressor runs without a break, draws ${T.P} W and has a COP of ${T.cop}. At what rate does the refrigerator take heat out of its cabinet? What is the net rate at which it warms the kitchen?`,
    parts: [
      num('QL', ($) => $.QL, 'W', { label: 'heat taken from the cabinet', traps: [
        [($) => $.P / $.cop, 'The COP is heat over work. Multiply the work by it.'],
        [($) => $.P * ($.cop + 1), 'That is the heat let go at the back. It includes the compressor’s work.'],
      ] }),
      num('net', ($) => $.P, 'W', { label: 'net warming of the kitchen', traps: [
        [($) => $.P * ($.cop + 1), 'That is let go at the back. With the door open, the front takes some of it out of the same room.'],
        [($) => $.QL, 'The front cools the room at this rate, and the back warms it by more. Take the difference.'],
      ] }),
    ],
    hints: ['Draw the boundary around the whole kitchen. What crosses it?', 'The back lets go of the cabinet’s heat and the work together. The front takes the cabinet’s heat back from the same room.'],
    steps: ($, sig) => [
      String.raw`$\dot Q_L = \mathrm{COP_R}\,\dot W = ${sig($.cop)} \times ${sig($.P)} = ${sig($.QL)}$ W.`,
      String.raw`The back lets go of $${sig($.QL)} + ${sig($.P)} = ${sig($.QL + $.P)}$ W.`,
      String.raw`Net: $${sig($.QL + $.P)} - ${sig($.QL)} = ${sig($.P)}$ W. Only the electricity enters the kitchen, and all of it stays there as heat.`,
    ],
    second: ($) => { const QH = $.P * (1 + $.cop); return { QL: QH - $.P, net: QH - $.cop * $.P }; },
    cases: [kase(cite('refrigerators'), { P: 150, cop: 2 }, { QL: 300, net: 150 })],
  }),

  problem({
    id: 'u4.6.ice',
    title: 'Water into ice',
    exam: 'u4', ch: '6', lab: null,
    src: cite('refrigerators'),
    topics: ['refrigerator'],
    variety: ['unknown'],
    level: 2,
    vars: { m: range(0.5, 4, 0.25, 'kg'), t1: celsius(10, 26, 2), t2: celsius(-20, -6, 2), cop: range(1, 2.4, 0.1, ''), P: range(80, 200, 10, 'W') },
    derive: ($) => { const Q = $.m * (C_W * $.t1 + H_ICE - C_ICE * $.t2); return { Q, time: Q / ($.cop * $.P) }; },
    text: (T) => String.raw`An ice maker takes ${T.m} kg of water at ${T.t1} °C and makes ice at ${T.t2} °C. Its compressor draws ${T.P} W, and its COP is ${T.cop}. Water holds 4.18 kJ/(kg·K), ice 2.10 kJ/(kg·K), and freezing gives off 334 kJ/kg. Find the heat to remove and the time it takes.`,
    parts: [
      num('Q', ($) => $.Q, 'kJ', { scale: KJ, label: 'heat to remove', traps: [
        [($) => $.m * (C_W * $.t1 - C_ICE * $.t2), 'The freezing itself is missing. It is the largest part, at 334 kJ for each kilogram.'],
        [($) => $.m * C_W * ($.t1 - $.t2) + $.m * H_ICE, 'Below 0 °C it is ice, which holds about half as much as water.'],
        [($) => $.m * (C_W * $.t1 + H_ICE), 'The ice still has to cool below 0 °C.'],
      ] }),
      num('time', ($) => $.time, 'min', { scale: 60, label: 'time', traps: [
        [($) => $.Q / $.P, 'The compressor’s work moves COP times as much heat. The time is shorter by that factor.'],
        [($) => $.Q / (($.cop + 1) * $.P), 'That is the rate at which heat leaves the back. The water gives up its heat at the rate Q_L.'],
      ] }),
    ],
    hints: ['There are three steps: cool the water, freeze it, cool the ice. Which gives up the most heat?', String.raw`$Q_L = m[c_w t_1 + h_{if} + c_i|t_2|]$, and $\dot Q_L = \mathrm{COP_R}\,\dot W$.`],
    steps: ($, sig) => [
      String.raw`Each kilogram gives up $4.18 \times ${$.t1} + 334 + 2.10 \times ${-$.t2} = ${sig($.Q / $.m / KJ)}$ kJ.`,
      String.raw`$Q_L = ${sig($.m)} \times ${sig($.Q / $.m / KJ)} = ${sig($.Q / KJ)}$ kJ.`,
      String.raw`$\dot Q_L = ${sig($.cop)} \times ${sig($.P)} = ${sig($.cop * $.P)}$ W, so it takes $${sig($.time)}$ s, or $${sig($.time / 60)}$ min.`,
    ],
    second: ($) => { const W = ($.m * C_W * $.t1) / $.cop + ($.m * H_ICE) / $.cop + ($.m * C_ICE * -$.t2) / $.cop; return { Q: (W * $.cop) / KJ, time: W / $.P / 60 }; },
    cases: [kase(cite('refrigerators'), { m: 1, t1: 20, t2: -10, cop: 1.5, P: 100 }, { Q: 438.6, time: 48.73 })],
  }),

  problem({
    id: 'u4.6.hot-water-tank',
    title: 'A heat pump under a hot-water tank',
    exam: 'u4', ch: '6', lab: 'ac',
    src: cite('refrigerators'),
    topics: ['refrigerator', 'carnot'],
    variety: ['unknown'],
    level: 2,
    vars: { V: range(150, 300, 10, 'L', 1e-3), t1: celsius(10, 18, 1), t2: celsius(50, 60, 1), tC: celsius(12, 28, 2), share: range(25, 45, 1, '%', PCT) },
    derive: ($) => {
      const [TH, TL] = [fromC($.t2), fromC($.tC)];
      const cop = ($.share * TH) / (TH - TL);
      const Q = RHO * $.V * C_W * ($.t2 - $.t1);
      return { TH, TL, cop, Q, E: Q / cop };
    },
    valid: ($) => apart([$.cop, ($.share * $.TL) / ($.TH - $.TL), ($.share * $.t2) / ($.t2 - $.tC), 1 / $.share]),
    text: (T) => String.raw`A heat pump warms a tank of ${T.V} L of water from ${T.t1} °C to ${T.t2} °C. It takes its heat from a cellar at ${T.tC} °C, and reaches ${T.share}% of the Carnot limit between the cellar and the hot tank. Take 4.18 kJ/(kg·K). Find its COP and the electricity it uses.`,
    parts: [
      num('cop', ($) => $.cop, '', { label: 'COP', traps: [
        [($) => ($.share * $.TL) / ($.TH - $.TL), 'A heat pump is judged by the heat it delivers, so T_H goes on top.'],
        [($) => ($.share * $.t2) / ($.t2 - $.tC), 'The temperature on top has to be in kelvin.'],
        [($) => $.TH / ($.TH - $.TL), 'That is the limit itself. This machine reaches a share of it.'],
      ] }),
      num('E', ($) => $.E, 'kWh', { scale: KWH, label: 'electricity', traps: [
        [($) => $.Q, 'That is the heat the water needs. Most of it comes from the cellar.'],
        [($) => $.E * 3.6, 'That is in megajoules. A kilowatt-hour is 3.6 MJ.'],
      ] }),
    ],
    hints: ['Two separate questions: how much heat does the water need, and what does each unit of heat cost?', String.raw`$\mathrm{COP} = \text{share} \times T_H/(T_H - T_L)$ and $W = mc\,\Delta T/\mathrm{COP}$. A kilowatt-hour is 3600 kJ.`],
    steps: ($, sig) => [
      String.raw`The limit is $${sig($.TH)}/${sig($.TH - $.TL)} = ${sig($.TH / ($.TH - $.TL))}$, so the COP is $${sig($.cop)}$.`,
      String.raw`$Q = ${sig($.V * RHO)} \times 4.18 \times ${$.t2 - $.t1} = ${sig($.Q / KJ)}$ kJ, or ${sig($.Q / KWH)} kWh.`,
      String.raw`$W = ${sig($.Q / KWH)}/${sig($.cop)} = ${sig($.E / KWH)}$ kWh.`,
    ],
    second: ($) => { const x = $.TL / $.TH; const cop = $.share / (1 - x); return { cop, E: (($.V * 1e3 * 4.18 * ($.t2 - $.t1)) / 3600) * ((1 - x) / $.share) }; },
    sim: {
      scenario: 'water',
      setup(s, $) { s.Tin = $.TH; s.Tout = $.TL; },
      read: (c, s, $) => ({ cop: $.share * c.copK }),
    },
    cases: [kase(cite('refrigerators'), { V: 200, t1: 15, t2: 55, tC: 20, share: 35 }, { cop: 3.2815, E: 2.831 })],
  }),

  problem({
    id: 'u4.6.binary-plant',
    title: 'How much hot water a geothermal plant needs',
    exam: 'u4', ch: '6', lab: 'carnot',
    src: cite('carnot'),
    topics: ['carnot', 'heat-engine', 'tables'],
    variety: ['unknown'],
    level: 3,
    vars: { P: range(1, 20, 0.5, 'MW', MW), tH: celsius(106, 178, 2), out: celsius(65, 85, 5), tL: celsius(8, 28, 2), share: range(35, 55, 1, '%', PCT) },
    derive: ($) => {
      const [TH, TL] = [fromC($.tH), fromC($.tL)];
      const eta = $.share * (1 - TL / TH);
      const [h1, h2] = [satT(TH).hf, satT(fromC($.out)).hf];
      return { TH, TL, eta, h1, h2, m: $.P / eta / (h1 - h2) };
    },
    valid: ($) => $.tH % 10 !== 0 && $.tH % 5 !== 0,
    text: (T) => String.raw`A geothermal well gives liquid water at ${T.tH} °C. A plant cools it to ${T.out} °C and pumps it back into the ground. The plant reaches ${T.share}% of the Carnot limit between the well's temperature and a river at ${T.tL} °C. Read $h_f$ for the water. Find the plant's efficiency, and the flow of well water it needs for ${T.P} MW.`,
    parts: [
      num('eta', ($) => $.eta, '', { label: 'efficiency', traps: [
        [($) => $.share * (1 - $.tL / $.tH), 'The ratio of temperatures needs kelvin.'],
        [($) => 1 - $.TL / $.TH, 'That is the limit. This plant reaches a share of it.'],
      ] }),
      num('m', ($) => $.m, 'kg/s', { label: 'well water', alt: ($) => $.P / $.eta / (satRow($.tH, 'hf') - satRow($.out, 'hf')), traps: [
        [($) => $.P / ($.h1 - $.h2), 'That turns all of the heat into electricity. Divide by the efficiency.'],
        [($) => $.P / $.eta / $.h1, 'The water goes back at a temperature well above zero. Use the change in h_f.'],
      ] }),
    ],
    hints: ['Work backwards from the electricity: the heat it needs, then the water that carries this heat.', String.raw`$\dot Q_H = \dot W/\eta$ and $\dot m = \dot Q_H/(h_{f1} - h_{f2})$.`],
    steps: ($, sig) => [
      String.raw`The limit is $1 - ${sig($.TL)}/${sig($.TH)} = ${sig(1 - $.TL / $.TH)}$, so $\eta = ${sig($.eta)}$.`,
      String.raw`$\dot Q_H = ${sig($.P / MW)}/${sig($.eta)} = ${sig($.P / $.eta / MW)}$ MW.`,
      String.raw`$h_f$ falls from ${sig($.h1 / KJ)} to ${sig($.h2 / KJ)} kJ/kg, so $\dot m = ${sig($.P / $.eta / KW)}/${sig(($.h1 - $.h2) / KJ)} = ${sig($.m)}$ kg/s.`,
    ],
    second: ($) => { const eta = ($.share * ($.tH - $.tL)) / $.TH; const each = eta * ($.h1 - $.h2); return { eta, m: $.P / each }; },
    sim: {
      scenario: 'geothermal',
      setup(s, $) { s.TH = $.TH; s.TL = $.TL; },
      read: (c, s, $) => ({ eta: $.share * c.eta }),
    },
    cases: [kase(cite('carnot'), { P: 5, tH: 152, out: 75, tL: 20, share: 45 }, { eta: 0.13972, m: 109.47 })],
  }),

  problem({
    id: 'u4.6.spring-claim',
    title: 'An investment in a hot spring',
    kind: 'conceptual',
    exam: 'u4', ch: '6', lab: null,
    src: cite('second-law'),
    topics: ['claim', 'second-law'],
    variety: ['configuration'],
    level: 3,
    vars: { kind: choice(['first', '1'], ['second', '2'], ['ok', '3']), k: range(0, 6, 1), flow: range(2, 9, 0.5, 'kg/s'), tH: celsius(65, 95, 2), tL: celsius(8, 20, 2) },
    derive: ($) => {
      const [TH, TL] = [fromC($.tH), fromC($.tL)];
      const Q = $.flow * C_W * (TH - TL);
      const eta = 1 - TL / TH;
      const f = { first: 1.08 + 0.05 * $.k, second: eta + 0.06 + 0.06 * $.k, ok: eta * (0.25 + 0.06 * $.k) }[$.kind];
      return { TH, TL, Q, eta, W: Math.round((f * Q) / 1e4) * 1e4 };
    },
    valid: ($) => { const e = $.W / $.Q; return $.kind === 'first' ? e > 1.05 : $.kind === 'second' ? e > $.eta + 0.03 && e < 0.9 : e < 0.8 * $.eta; },
    text: (T, $, sig) => String.raw`A company asks for money to build an engine on a hot spring. The spring gives ${T.flow} kg/s of water at ${T.tH} °C. The engine will cool the water to ${T.tL} °C, the temperature of the lake beside it, and make ${sig($.W / KW)} kW. Take 4.18 kJ/(kg·K). What do you tell the company?`,
    parts: [mc('call', [
      ['first', 'It breaks the first law', 'Right when the work is more than the heat the water gives up. No talk of efficiency is needed then.'],
      ['second', 'It passes the first law and breaks the second', 'Right when the work is less than the heat, and still more than Carnot’s share of it. Carnot’s limit is generous here, because the water cools as it gives up its heat.'],
      ['ok', 'Neither law forbids it', 'Right when the work is less than Carnot’s share of the heat. It can still be a poor investment.'],
    ], ($) => $.kind, { label: 'your answer' })],
    hints: ['Ask two questions in order. How much heat does the water give up, and how much of it can be work?', String.raw`$\dot Q = \dot m c(T_H - T_L)$. Compare the claim with $\dot Q$, and then with $(1 - T_L/T_H)\dot Q$.`],
    steps: ($, sig) => [
      String.raw`$\dot Q = ${sig($.flow)} \times 4.18 \times ${$.tH - $.tL} = ${sig($.Q / KW)}$ kW.`,
      String.raw`At most $1 - ${sig($.TL)}/${sig($.TH)} = ${sig($.eta)}$ of it can be work: ${sig(($.eta * $.Q) / KW)} kW.`,
      { first: 'The claim is more than all of the heat. The first law forbids it.', second: 'The claim is less than the heat and more than the limit. The second law forbids it.', ok: 'The claim is below the limit. It can be built.' }[$.kind],
    ],
    second: ($) => ({ call: $.W > $.Q ? 'first' : $.Q / $.TH - ($.Q - $.W) / $.TL > 0 ? 'second' : 'ok' }),
    cases: [
      kase(cite('second-law'), { kind: 'second', k: 1, flow: 4, tH: 85, tL: 14 }, { call: 'second' }),
      kase(cite('second-law'), { kind: 'first', k: 2, flow: 4, tH: 85, tL: 14 }, { call: 'first' }),
      kase(cite('second-law'), { kind: 'ok', k: 2, flow: 4, tH: 85, tL: 14 }, { call: 'ok' }),
    ],
  }),

  problem({
    id: 'u4.6.brochure',
    title: 'A brochure in Fahrenheit',
    exam: 'u4', ch: '6', lab: 'claims',
    src: cite('refrigerators'),
    topics: ['claim', 'refrigerator', 'english'],
    variety: ['representation'],
    level: 2,
    vars: { tL: fahrenheit(-10, 40, 2), tH: fahrenheit(68, 74, 1), f: range(0.3, 1.5, 0.1, '') },
    derive: ($) => { const [TH, TL] = [fromF($.tH), fromF($.tL)]; const limit = TH / (TH - TL); return { TH, TL, limit, cop: Number(($.f * limit).toFixed(1)) }; },
    valid: ($) => abs($.f - 1) > 0.05 && $.cop > 2 && apart([$.limit, $.TL / ($.TH - $.TL), $.tH / ($.tH - $.tL)]),
    text: (T, $) => String.raw`A brochure says that a heat pump keeps a house at ${T.tH} °F while it is ${T.tL} °F outside, with a COP of ${$.cop}. Find the best COP that any heat pump could have there. Is the brochure's claim possible?`,
    parts: [
      num('limit', ($) => $.limit, '', { label: 'best possible COP', traps: [
        [($) => $.tH / ($.tH - $.tL), 'The temperature on top has to be absolute. Add 459.67 to get rankine.'],
        [($) => $.TL / ($.TH - $.TL), 'That is the limit for a refrigerator. A heat pump has the hot side on top.'],
      ] }),
      mc('call', [
        ['yes', 'Possible', 'Right when the claimed COP is at or below the limit. Real machines reach a third of the limit or less, so ask for test results all the same.'],
        ['no', 'Impossible', 'Right when the claimed COP is above the limit. Better parts cannot help. Only closer temperatures can.'],
      ], ($) => ($.cop > $.limit ? 'no' : 'yes'), { label: 'the claim' }),
    ],
    hints: ['A difference is the same in °F and in rankine. The temperature on top is not.', String.raw`$\mathrm{COP_{HP}} \le T_H/(T_H - T_L)$ with $T_R = T_F + 459.67$.`],
    steps: ($, sig) => [
      String.raw`$T_H = ${$.tH} + 459.67 = ${sig($.tH + 459.67)}$ R, and the lift is ${$.tH - $.tL} R.`,
      String.raw`The limit is $${sig($.tH + 459.67)}/${$.tH - $.tL} = ${sig($.limit)}$.`,
      `The brochure says ${$.cop}, which is ${$.cop > $.limit ? 'above it, so it is impossible' : 'below it, so no law forbids it'}.`,
    ],
    second: ($) => {
      const c = { kind: 'heatpump', TH: $.TH, TL: $.TL, QH: $.cop, W: 1, QL: $.cop - 1 };
      return { limit: 1 / (1 - $.TL / $.TH), call: classifyByLimit(c) === 'impossible' ? 'no' : 'yes' };
    },
    sim: {
      scenario: 'heatpump',
      setup(s, $) { Object.assign(s, { TH: $.TH, TL: $.TL, QH: 12, W: 12 / $.cop, QL: 12 - 12 / $.cop }); },
      read: (c) => ({ limit: c.limit, call: c.verdict === 'impossible' ? 'no' : 'yes' }),
    },
    cases: [kase(cite('refrigerators'), { tL: 10, tH: 70, f: 1.3 }, { limit: 8.828, call: 'no' })],
  }),

  problem({
    id: 'u4.6.hidden-lift',
    title: 'The lift the refrigerant sees',
    exam: 'u4', ch: '6', lab: 'carnot',
    src: cite('refrigerators'),
    topics: ['refrigerator', 'carnot'],
    variety: ['configuration'],
    level: 2,
    vars: { tL: celsius(-20, 6, 2), tH: celsius(20, 34, 2), a: range(5, 15, 1, '°C'), b: range(8, 18, 1, '°C') },
    derive: ($) => ({ TH: fromC($.tH), TL: fromC($.tL), TH2: fromC($.tH + $.b), TL2: fromC($.tL - $.a) }),
    valid: ($) => $.TL2 > 240,
    text: (T) => String.raw`A refrigerator keeps its cabinet at ${T.tL} °C in a kitchen at ${T.tH} °C. Heat needs a difference in temperature to flow. So the refrigerant boils ${T.a} °C colder than the cabinet, and condenses ${T.b} °C hotter than the kitchen. Find the Carnot COP between the cabinet and the kitchen, and the Carnot COP between the refrigerant's own two temperatures.`,
    parts: [
      num('air', ($) => $.TL / ($.TH - $.TL), '', { label: 'between the two airs', traps: [
        [($) => $.TH / ($.TH - $.TL), 'That is the limit for heating. A refrigerator has the cold side on top.'],
        [($) => abs($.tL) / ($.tH - $.tL), 'The temperature on top has to be in kelvin.'],
      ] }),
      num('inside', ($) => $.TL2 / ($.TH2 - $.TL2), '', { label: 'between the refrigerant’s temperatures', traps: [
        [($) => $.TL / ($.TH2 - $.TL2), 'The top uses the refrigerant’s cold temperature as well, and not the cabinet’s.'],
        [($) => ($.TL + $.a) / ($.TH - $.b - $.TL - $.a), 'The coils are further apart than the airs. The cold one is colder and the hot one is hotter.'],
      ] }),
    ],
    hints: ['Which way must each coil differ from the air around it, so that heat flows the right way?', String.raw`$\mathrm{COP_R} = T_L/(T_H - T_L)$, first with the airs and then with $T_L - a$ and $T_H + b$.`],
    steps: ($, sig) => [
      String.raw`Airs: $${sig($.TL)}/${sig($.TH - $.TL)} = ${sig($.TL / ($.TH - $.TL))}$.`,
      String.raw`The refrigerant works between ${$.tL - $.a} °C and ${$.tH + $.b} °C, a lift of ${sig($.TH2 - $.TL2)} K.`,
      String.raw`Refrigerant: $${sig($.TL2)}/${sig($.TH2 - $.TL2)} = ${sig($.TL2 / ($.TH2 - $.TL2))}$. The coils cost this much before any friction is counted.`,
    ],
    second: ($) => ({ air: 1 / ($.TH / $.TL - 1), inside: 1 / ($.TH2 / $.TL2 - 1) }),
    sim: {
      scenario: 'fridge',
      setup(s, $) { s.TH = $.TH2; s.TL = $.TL2; },
      read: (c) => ({ inside: c.copR }),
    },
    cases: [kase(cite('refrigerators'), { tL: 4, tH: 22, a: 10, b: 12 }, { air: 15.397, inside: 6.679 })],
  }),

  problem({
    id: 'u4.6.which-side',
    title: 'Hotter steam, or a colder river?',
    kind: 'conceptual',
    exam: 'u4', ch: '6', lab: 'carnot',
    src: cite('carnot'),
    topics: ['carnot'],
    variety: ['configuration'],
    level: 2,
    vars: { tH: celsius(250, 600, 25), tL: celsius(15, 40, 5), a: range(10, 80, 5, '°C'), b: range(5, 25, 5, '°C') },
    derive: ($) => { const [TH, TL] = [fromC($.tH), fromC($.tL)]; return { TH, TL, hot: 1 - TL / (TH + $.a), cold: 1 - (TL - $.b) / TH }; },
    valid: ($) => $.tL - $.b >= 0 && abs($.hot - $.cold) > 0.004,
    text: (T) => String.raw`A Carnot engine runs between ${T.tH} °C and ${T.tL} °C. You can make the hot side ${T.a} °C hotter, or the cold side ${T.b} °C colder. Which change gives the higher efficiency?`,
    parts: [mc('side', [
      ['hot', 'The hotter hot side', 'Right when the rise is large enough. A degree on the hot side counts for less than a degree on the cold side, by the factor T_L/T_H.'],
      ['cold', 'The colder cold side', 'Right more often than people expect. A degree on the cold side counts for more, because T_L is the smaller number in the ratio.'],
    ], ($) => ($.hot > $.cold ? 'hot' : 'cold'), { label: 'the better change' })],
    hints: ['Both changes make one ratio smaller. Which ratio?', String.raw`Compare $T_L/(T_H + a)$ with $(T_L - b)/T_H$, in kelvin. The smaller one wins.`],
    steps: ($, sig) => [
      String.raw`Hotter hot side: $\eta = 1 - ${sig($.TL)}/${sig($.TH + $.a)} = ${$.hot.toFixed(4)}$.`,
      String.raw`Colder cold side: $\eta = 1 - ${sig($.TL - $.b)}/${sig($.TH)} = ${$.cold.toFixed(4)}$.`,
      `The ${$.hot > $.cold ? 'hot' : 'cold'} side wins.`,
    ],
    // The two are equal when b/a = T_L/(T_H + a).
    second: ($) => ({ side: $.b / $.a < $.TL / ($.TH + $.a) ? 'hot' : 'cold' }),
    sim: {
      scenario: 'engine',
      setup(s, $) { s.TH = $.TH; s.TL = $.TL; },
      read: () => ({}),
    },
    cases: [
      kase(cite('carnot'), { tH: 500, tL: 25, a: 30, b: 15 }, { side: 'cold' }),
      kase(cite('carnot'), { tH: 500, tL: 25, a: 60, b: 10 }, { side: 'hot' }),
    ],
  }),

  problem({
    id: 'u4.6.two-in-series',
    title: 'Two engines, one after the other',
    exam: 'u4', ch: '6', lab: null,
    src: cite('carnot'),
    topics: ['carnot'],
    variety: ['configuration'],
    level: 3,
    vars: { TH: range(700, 1300, 50, 'K'), TL: range(280, 320, 10, 'K'), Q: range(200, 1000, 50, 'kJ', KJ) },
    derive: ($) => ({ Tm: ($.TH + $.TL) / 2, W: $.Q * (1 - $.TL / $.TH) }),
    text: (T) => String.raw`A Carnot engine takes ${T.Q} kJ from a source at ${T.TH} K. All the heat it rejects goes into a second Carnot engine, which rejects its own heat at ${T.TL} K. The two engines give the same work. Find the temperature between them and the work of the two together.`,
    parts: [
      num('Tm', ($) => $.Tm, 'K', { label: 'temperature between them', traps: [
        [($) => sqrt($.TH * $.TL), 'That makes the two efficiencies equal. The second engine gets less heat, so equal work needs another temperature.'],
        [($) => ($.TH - $.TL) / 2, 'That is half the difference. Count it up from T_L.'],
      ] }),
      num('W', ($) => $.W, 'kJ', { scale: KJ, label: 'work of the two', traps: [
        [($) => $.W / 2, 'That is the work of one engine.'],
        [($) => ($.Q * $.TL) / $.TH, 'That is the heat rejected at the end. The work is the rest.'],
      ] }),
    ],
    hints: ['For a Carnot engine, the heat at each temperature is in proportion to that temperature. What does that make the work?', String.raw`$Q_H/T_H = Q_m/T_m = Q_L/T_L$. So each work is that same ratio times a difference in temperature.`],
    steps: ($, sig) => [
      String.raw`Call the shared ratio $Q/T = ${sig($.Q / KJ)}/${sig($.TH)} = ${sig($.Q / $.TH / KJ)}$ kJ/K.`,
      String.raw`The works are $${sig($.Q / $.TH / KJ)}(T_H - T_m)$ and $${sig($.Q / $.TH / KJ)}(T_m - T_L)$. They are equal when $T_m$ is halfway: ${sig($.Tm)} K.`,
      String.raw`Together: $${sig($.Q / $.TH / KJ)} \times ${sig($.TH - $.TL)} = ${sig($.W / KJ)}$ kJ. One engine between the same two ends would give the same.`,
    ],
    second: ($) => {
      let [lo, hi] = [$.TL, $.TH];
      const works = (Tm) => { const W1 = $.Q * (1 - Tm / $.TH); return [W1, ($.Q - W1) * (1 - $.TL / Tm)]; };
      for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; const [a, b] = works(m); if (a > b) lo = m; else hi = m; }
      const [a, b] = works(lo);
      return { Tm: lo, W: (a + b) / KJ };
    },
    cases: [kase(cite('carnot'), { TH: 900, TL: 300, Q: 600 }, { Tm: 600, W: 400 })],
  }),

  problem({
    id: 'u4.6.four-readings',
    title: 'Four thermometers on a gas turbine',
    exam: 'u4', ch: '6', lab: null,
    src: cite('brayton'),
    topics: ['brayton', 'tables'],
    variety: ['representation'],
    level: 3,
    vars: { T1: range(284, 312, 2, 'K'), T2: range(610, 710, 5, 'K'), T3: range(1310, 1640, 10, 'K'), T4: range(780, 940, 5, 'K'), P: range(5, 60, 5, 'MW', MW) },
    derive: ($) => {
      const [h1, h2, h3, h4] = [$.T1, $.T2, $.T3, $.T4].map(hAir);
      const w = h3 - h4 - (h2 - h1);
      return { h1, h2, h3, h4, w, qin: h3 - h2, eta: w / (h3 - h2), m: $.P / w };
    },
    valid: ($) => $.eta > 0.24 && $.eta < 0.42 && apart([$.w, $.h3 - $.h4, $.qin]) && apart([$.w, CP * ($.T3 - $.T4 - $.T2 + $.T1)], 0.012),
    text: (T) => String.raw`Thermometers on a gas turbine read ${T.T1} K at the compressor's inlet, ${T.T2} K at its exit, ${T.T3} K at the turbine's inlet and ${T.T4} K at its exit. Treat the gas as air, and use the air table in the notes. The machine is real, so do not assume a compression without losses. Find its efficiency, and the air flow for ${T.P} MW.`,
    parts: [
      num('eta', ($) => $.eta, '', {
        label: 'efficiency',
        alt: ($) => { const [a, b, c, d] = [$.T1, $.T2, $.T3, $.T4].map((T) => readAir('T', T, 'h')); return (c - d - b + a) / (c - b); },
        traps: [
          [($) => ($.h3 - $.h4) / $.qin, 'That leaves out the compressor. It takes a large part of the turbine’s work.'],
          [($) => 1 - $.T1 / $.T3, 'That is Carnot’s limit. A gas turbine takes in heat over a range of temperatures, and lets it go hot.'],
        ],
      }),
      num('m', ($) => $.m, 'kg/s', {
        label: 'air flow',
        alt: ($) => { const [a, b, c, d] = [$.T1, $.T2, $.T3, $.T4].map((T) => readAir('T', T, 'h')); return $.P / (c - d - b + a) / KJ; },
        traps: [
          [($) => $.P / ($.h3 - $.h4), 'That counts the turbine alone. The compressor has to be paid out of it.'],
          [($) => $.P / $.qin, 'That divides by the heat. Divide by the net work of a kilogram.'],
        ],
      }),
    ],
    hints: ['Every device here changes h and nothing else. Which change belongs to which device?', String.raw`$w_{net} = (h_3 - h_4) - (h_2 - h_1)$ and $q_{in} = h_3 - h_2$. Interpolate each $h$ at its temperature.`],
    steps: ($, sig) => [
      String.raw`From the table: $h_1 = ${sig($.h1 / KJ)}$, $h_2 = ${sig($.h2 / KJ)}$, $h_3 = ${sig($.h3 / KJ)}$, $h_4 = ${sig($.h4 / KJ)}$ kJ/kg.`,
      String.raw`The turbine gives ${sig(($.h3 - $.h4) / KJ)} and the compressor takes ${sig(($.h2 - $.h1) / KJ)}, so $w_{net} = ${sig($.w / KJ)}$ kJ/kg.`,
      String.raw`$q_{in} = ${sig($.qin / KJ)}$ kJ/kg, so $\eta = ${sig($.eta)}$.`,
      String.raw`$\dot m = ${sig($.P / KW)}/${sig($.w / KJ)} = ${sig($.m)}$ kg/s.`,
    ],
    second: ($) => { const [qin, qout] = [heatByCp(AIR, $.T2, $.T3, 160), heatByCp(AIR, $.T1, $.T4, 160)]; return { eta: 1 - qout / qin, m: $.P / (qin - qout) }; },
    cases: [kase(cite('brayton'), { T1: 290, T2: 660, T3: 1500, T4: 860, P: 25 }, { eta: 0.38033, m: 68.08 })],
  }),

  problem({
    id: 'u4.6.back-work',
    title: 'What the compressor keeps for itself',
    exam: 'u4', ch: '6', lab: null,
    src: cite('brayton'),
    topics: ['brayton'],
    variety: ['unknown'],
    level: 2,
    vars: { T1: range(280, 310, 5, 'K'), rp: range(6, 20, 1, ''), T3: range(1200, 1650, 50, 'K') },
    derive: ($) => { const r = lift($.rp); const wt = CP * $.T3 * (1 - 1 / r); const wc = CP * $.T1 * (r - 1); return { r, wt, wc, w: wt - wc, share: wc / wt }; },
    valid: ($) => apart([$.w, $.wt, $.wc]) && apart([$.share, 1 - $.share, $.T1 / $.T3]),
    text: (T) => String.raw`An ideal gas turbine takes in air at ${T.T1} K, squeezes it by a pressure ratio of ${T.rp} and heats it to ${T.T3} K. Take $c_p = 1.005$ kJ/(kg·K) and $k = 1.4$. Find the net work of a kilogram of air, and the share of the turbine's work that the compressor takes.`,
    parts: [
      num('w', ($) => $.w, 'kJ/kg', { scale: KJ, label: 'net work', traps: [
        [($) => $.wt, 'That is all of the turbine’s work. The compressor sits on the same shaft and takes its part.'],
        [($) => $.wc, 'That is the compressor alone. Take it from the turbine’s work.'],
      ] }),
      num('share', ($) => $.share, '', { label: 'the compressor’s share', traps: [
        [($) => 1 - $.share, 'That is the share that is left over. The question asks for the compressor’s.'],
        [($) => $.T1 / $.T3, 'That leaves out the compression. The share is T₂/T₃.'],
      ] }),
    ],
    hints: ['Both machines work across the same pressure ratio. What does that say about their temperature ratios?', String.raw`$T_2 = T_1 r_p^{0.4/1.4}$ and $T_4 = T_3/r_p^{0.4/1.4}$. Each work is $c_p$ times its change in temperature.`],
    steps: ($, sig) => [
      String.raw`$r_p^{0.2857} = ${sig($.r)}$, so $T_2 = ${sig($.T1 * $.r)}$ K and $T_4 = ${sig($.T3 / $.r)}$ K.`,
      String.raw`Turbine: $1.005 \times ${sig($.T3 - $.T3 / $.r)} = ${sig($.wt / KJ)}$ kJ/kg. Compressor: $1.005 \times ${sig($.T1 * $.r - $.T1)} = ${sig($.wc / KJ)}$ kJ/kg.`,
      String.raw`Net: $${sig($.w / KJ)}$ kJ/kg. The compressor's share is ${sig($.share)}.`,
    ],
    second: ($) => { const T2 = $.T1 * exp(log($.rp) * (1 - 1 / K)); const qin = CP * ($.T3 - T2); return { w: (qin * (1 - $.T1 / T2)) / KJ, share: T2 / $.T3 }; },
    cases: [kase(cite('brayton'), { T1: 300, rp: 10, T3: 1400 }, { w: 397.64, share: 0.4137 })],
  }),

  problem({
    id: 'u4.6.hot-afternoon',
    title: 'Why the station gives less on a hot afternoon',
    exam: 'u4', ch: '6', lab: null,
    src: cite('brayton'),
    topics: ['brayton'],
    variety: ['unknown'],
    level: 3,
    vars: { V: range(100, 500, 20, 'm³/s'), rp: range(10, 18, 1, ''), T3: range(1400, 1700, 50, 'K'), a: celsius(-5, 12, 1), b: celsius(30, 42, 1) },
    derive: ($) => {
      const r = lift($.rp);
      const run = (tC) => { const T = fromC(tC); const m = (P_ROOM * $.V) / (AIR.R * T); const w = CP * ($.T3 * (1 - 1 / r) - T * (r - 1)); return { T, m, w, P: m * w }; };
      return { r, cold: run($.a), hot: run($.b) };
    },
    text: (T) => String.raw`A gas turbine swallows the same volume of air on every day: ${T.V} m³/s at 101.3 kPa. Its pressure ratio is ${T.rp}, and its turbine inlet is held at ${T.T3} K. Take $c_p = 1.005$ kJ/(kg·K) and $k = 1.4$, with no losses. Find its power on a morning of ${T.a} °C and on an afternoon of ${T.b} °C.`,
    parts: [
      num('cold', ($) => $.cold.P, 'MW', { scale: MW, label: 'power in the cold', traps: [
        [($) => $.cold.m * CP * $.T3 * (1 - 1 / $.r), 'That is the turbine alone. Take off the compressor’s work.'],
        [($) => $.cold.w * $.V, 'The volume flow was used as a mass flow. Multiply it by the density.'],
      ] }),
      num('hot', ($) => $.hot.P, 'MW', { scale: MW, label: 'power in the heat', traps: [
        [($) => $.cold.m * $.hot.w, 'Warm air is thinner, so the same volume holds less mass. Work out the flow again.'],
        [($) => $.hot.m * $.cold.w, 'The mass flow is right. Warm air also takes more work to compress.'],
      ] }),
    ],
    hints: ['Two things change with the weather: the mass in each cubic metre, and one of the two machines’ work.', String.raw`$\dot m = P\dot V/(RT_1)$ and $w = c_pT_3(1 - 1/r) - c_pT_1(r - 1)$, with $r = r_p^{0.2857}$.`],
    steps: ($, sig) => [
      String.raw`$r = ${sig($.rp)}^{0.2857} = ${sig($.r)}$, so the turbine gives $${sig((CP * $.T3 * (1 - 1 / $.r)) / KJ)}$ kJ/kg on both days.`,
      String.raw`Cold: $\dot m = ${sig($.cold.m)}$ kg/s and $w = ${sig($.cold.w / KJ)}$ kJ/kg, so ${sig($.cold.P / MW)} MW.`,
      String.raw`Hot: $\dot m = ${sig($.hot.m)}$ kg/s and $w = ${sig($.hot.w / KJ)}$ kJ/kg, so ${sig($.hot.P / MW)} MW.`,
      String.raw`The heat costs ${sig(100 * (1 - $.hot.P / $.cold.P))}% of the power, when the demand for cooling is highest.`,
    ],
    second: ($) => {
      // P = (p V/R) c_p [T3 (1 − 1/r)/T1 − (r − 1)]: the two effects in one line.
      const r = lift($.rp);
      const at = (T1) => (((P_ROOM * $.V) / AIR.R) * CP * (($.T3 / T1) * (1 - 1 / r) - (r - 1))) / MW;
      return { cold: at($.a + 273.15), hot: at($.b + 273.15) };
    },
    cases: [kase(cite('brayton'), { V: 300, rp: 14, T3: 1500, a: 5, b: 35 }, { cold: 184.12, hot: 154.54 })],
  }),

  problem({
    id: 'u4.6.best-ratio',
    title: 'The pressure ratio that gives the most work',
    exam: 'u4', ch: '6', lab: null,
    src: cite('brayton'),
    topics: ['brayton'],
    variety: ['unknown'],
    level: 3,
    vars: { T1: range(280, 310, 5, 'K'), T3: range(1000, 1800, 50, 'K') },
    derive: ($) => ({ T2: sqrt($.T1 * $.T3), rp: ($.T3 / $.T1) ** (K / (2 * (K - 1))) }),
    text: (T) => String.raw`An ideal gas turbine takes in air at ${T.T1} K, and its blades can stand ${T.T3} K. With constant specific heats and $k = 1.4$, the net work of a kilogram is largest when the compressor's exit is as hot as the turbine's exit. Find that temperature and the pressure ratio that gives it.`,
    parts: [
      num('T2', ($) => $.T2, 'K', { label: 'temperature at both exits', traps: [
        [($) => ($.T1 + $.T3) / 2, 'The temperatures share a ratio, and not a difference. Take the square root of their product.'],
        [($) => $.T3 / 2, 'Set T₂ = T₄ in T₂/T₁ = T₃/T₄ and solve.'],
      ] }),
      num('rp', ($) => $.rp, '', { label: 'pressure ratio', traps: [
        [($) => ($.T3 / $.T1) ** (K / (K - 1)), 'That is the ratio at which the compressor alone reaches T₃. No heat could be added, and the net work is zero.'],
        [($) => sqrt($.T3 / $.T1), 'That is the temperature ratio T₂/T₁. Raise it to k/(k − 1) to get a pressure ratio.'],
      ] }),
    ],
    hints: ['Both machines have the same temperature ratio. Write it for each of them.', String.raw`$T_2/T_1 = T_3/T_4$. With $T_2 = T_4$ this gives $T_2^2 = T_1T_3$. Then $r_p = (T_2/T_1)^{3.5}$.`],
    steps: ($, sig) => [
      String.raw`$T_2 = \sqrt{${sig($.T1)} \times ${sig($.T3)}} = ${sig($.T2)}$ K.`,
      String.raw`$r_p = (${sig($.T2)}/${sig($.T1)})^{3.5} = ${sig($.rp)}$.`,
      'Below this ratio the exhaust leaves too hot. Above it the compressor takes too much.',
    ],
    second: ($) => {
      // Climb to the top of the net work itself.
      const w = (x) => $.T3 * (1 - exp(-x)) - $.T1 * (exp(x) - 1);
      let [lo, hi] = [0, log($.T3 / $.T1)];
      for (let i = 0; i < 90; i++) { const [a, b] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3]; if (w(a) < w(b)) lo = a; else hi = b; }
      const x = (lo + hi) / 2;
      return { T2: $.T1 * exp(x), rp: exp((x * K) / (K - 1)) };
    },
    cases: [kase(cite('brayton'), { T1: 300, T3: 1400 }, { T2: 648.1, rp: 14.81 })],
  }),

  problem({
    id: 'u4.6.recuperator',
    title: 'Can the exhaust warm the compressed air?',
    kind: 'conceptual',
    exam: 'u4', ch: '6', lab: null,
    src: cite('brayton'),
    topics: ['brayton'],
    variety: ['configuration'],
    level: 2,
    vars: { T1: range(285, 305, 5, 'K'), rp: range(4, 36, 2, ''), T3: range(1100, 1600, 50, 'K') },
    derive: ($) => { const r = lift($.rp); return { r, T2: $.T1 * r, T4: $.T3 / r }; },
    valid: ($) => abs($.T4 - $.T2) > 30,
    text: (T) => String.raw`A gas turbine takes in air at ${T.T1} K, has a pressure ratio of ${T.rp} and a turbine inlet of ${T.T3} K. Someone proposes a heat exchanger that passes heat from the exhaust to the compressed air, before the fuel is burned. Take $k = 1.4$ and no losses. Would it save fuel?`,
    parts: [mc('call', [
      ['yes', 'Yes, the exhaust is hotter than the compressed air', 'Right at a low pressure ratio. The air is warmed for nothing, and less fuel is needed to reach the turbine’s inlet temperature.'],
      ['no', 'No, the exhaust is colder than the compressed air', 'Right at a high pressure ratio. Heat would flow the wrong way, out of the compressed air and up the chimney.'],
    ], ($) => ($.T4 > $.T2 ? 'yes' : 'no'), { label: 'your answer' })],
    hints: ['Heat flows from hot to cold. Which two temperatures decide this?', String.raw`Compare $T_4 = T_3/r_p^{0.2857}$ with $T_2 = T_1 r_p^{0.2857}$.`],
    steps: ($, sig) => [
      String.raw`$r_p^{0.2857} = ${sig($.r)}$.`,
      String.raw`The compressed air is at $${sig($.T1)} \times ${sig($.r)} = ${sig($.T2)}$ K. The exhaust is at $${sig($.T3)}/${sig($.r)} = ${sig($.T4)}$ K.`,
      $.T4 > $.T2 ? 'The exhaust is hotter, so it can warm the air and save fuel.' : 'The exhaust is colder, so the exchanger would lose heat.',
    ],
    // The two meet at the ratio of most work.
    second: ($) => ({ call: $.rp < ($.T3 / $.T1) ** 1.75 ? 'yes' : 'no' }),
    cases: [
      kase(cite('brayton'), { T1: 300, rp: 6, T3: 1300 }, { call: 'yes' }),
      kase(cite('brayton'), { T1: 300, rp: 30, T3: 1300 }, { call: 'no' }),
    ],
  }),

  problem({
    id: 'u4.6.window-unit',
    title: 'The label on a window air conditioner',
    exam: 'u4', ch: '6', lab: null,
    src: cite('refrigerators'),
    topics: ['refrigerator', 'english'],
    variety: ['representation'],
    level: 1,
    vars: { Q: range(5000, 15000, 500, 'Btu/h', J_PER_BTU / 3600), eer: range(9, 13, 0.5, '') },
    derive: ($) => { const btu = $.Q / (J_PER_BTU / 3600); return { btu, P: btu / $.eer, cop: $.Q / (btu / $.eer) }; },
    text: (T) => String.raw`The label on a window air conditioner says ${T.Q} Btu/h and EER ${T.eer}. The EER is the cooling in Btu/h for each watt of electricity. One watt is 3.412 Btu/h. Find the electric power and the COP.`,
    parts: [
      num('P', ($) => $.P, 'W', { label: 'electric power', traps: [
        [($) => $.Q, 'That is the cooling in watts. The electricity is less, by the COP.'],
        [($) => $.Q / $.eer, 'The EER already mixes Btu/h with watts. Divide the Btu/h by it, without converting first.'],
      ] }),
      num('cop', ($) => $.cop, '', { label: 'COP', traps: [
        [($) => $.eer, 'An EER has units, Btu/h for each watt. Divide by 3.412 to compare like with like.'],
        [($) => $.eer * 3.412, 'That goes the wrong way. A watt is more than one Btu/h, so the COP is the smaller number.'],
      ] }),
    ],
    hints: ['The COP compares watts with watts. What does the EER compare?', String.raw`$\dot W = \dot Q/\mathrm{EER}$ with $\dot Q$ in Btu/h, and $\mathrm{COP} = \mathrm{EER}/3.412$.`],
    steps: ($, sig) => [
      String.raw`$\dot W = ${sig($.btu)}/${sig($.eer)} = ${sig($.P)}$ W.`,
      String.raw`The cooling is $${sig($.btu)}/3.412 = ${sig($.Q)}$ W, so $\mathrm{COP} = ${sig($.Q)}/${sig($.P)} = ${sig($.cop)}$.`,
    ],
    second: ($) => { const cop = ($.eer * J_PER_BTU) / 3600; return { P: $.Q / cop, cop }; },
    cases: [kase(cite('refrigerators'), { Q: 8000, eer: 11 }, { P: 727.3, cop: 3.224 })],
  }),
];
