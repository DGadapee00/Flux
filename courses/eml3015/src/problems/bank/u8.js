/**
 * Unit 8 bank: open-channel hydraulics, hydraulic jumps, isentropic flow, choking, and normal shocks.
 * 19 brand-new problems covering sections 8.1 and 8.2.
 */
import { channelFlow, hydraulicJump, specificEnergy } from '@flux/subjects/mechanics/eml3015-channel.js';
import { isentropicRatios, normalShock } from '@flux/subjects/mechanics/eml3015-compressible.js';
import { choice, kase, num, problem, range } from '../kit.js';

const G = 9.80665;
const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });

const Q_OPT = { small: 2.0, mid: 2.5, large: 4.0 };
const Y_OPT = { shallow: 0.4, deep: 1.4 };
const QJ_OPT = { mod: 2.5, strong: 3.5 };
const Y1_OPT = { a: 0.4, b: 0.45 };
const S_OPT = { mild: 0.002, steep: 0.005 };
const E_OPT = { low: 1.2, mid: 1.5, high: 1.8 };
const T_OPT = { alt: 220, sea: 300 };
const T0_OPT = { cool: 300, hot: 500 };

export default [
  // --- Section 8.1: Open-channel flow ---
  problem({
    id: 'u8.1.crit-depth',
    title: 'Critical depth and minimum energy',
    exam: 'u8',
    ch: '8.1',
    lab: 'channel',
    src: 'Flux, written for the Open channel lab',
    topics: ['channel'],
    principles: ['channel'],
    vars: { qk: choice(['small', '2.0 m²/s (flume)'], ['mid', '2.5 m²/s (spillway)'], ['large', '4.0 m²/s (canal)']) },
    text: (T) => `A rectangular open channel carries unit discharge q = ${T.qk}. Find critical depth y_c (m) and minimum specific energy E_c (m).`,
    parts: [
      num('yc', ($) => (Q_OPT[$.qk] ** 2 / G) ** (1 / 3), 'm', { label: 'y_c' }),
      num('Ec', ($) => 1.5 * (Q_OPT[$.qk] ** 2 / G) ** (1 / 3), 'm', { label: 'E_c' }),
    ],
    level: 1,
    hints: ['Set dE/dy = 0 to get y_c = (q²/g)^{1/3}.', 'For rectangular channels, E_c = 1.5 y_c.'],
    steps: ($, sig) => {
      const yc = (Q_OPT[$.qk] ** 2 / G) ** (1 / 3);
      return [String.raw`$y_c = ${sig(yc)}$ m, $E_c = 1.5 y_c = ${sig(1.5 * yc)}$ m.`];
    },
    sim: { scenario: 'crit', setup(s, $) { Object.assign(s, { q: Q_OPT[$.qk], y: (Q_OPT[$.qk] ** 2 / G) ** (1 / 3) }); }, read: (c) => ({ yc: c.yc, Ec: c.Ec }) },
    cases: [kase('q = 2.5 m²/s', { qk: 'mid' }, { yc: 0.861, Ec: 1.291 })],
  }),

  problem({
    id: 'u8.2.froude-regime',
    title: 'Channel velocity and Froude number',
    exam: 'u8',
    ch: '8.1',
    lab: 'channel',
    src: 'Flux, written for the Open channel lab',
    topics: ['channel'],
    principles: ['channel'],
    vars: { yk: choice(['shallow', '0.40 m (fast)'], ['deep', '1.40 m (calm)']), q: range(2, 3, 0.5, 'm²/s') },
    text: (T) => `Water flows in a rectangular channel at unit discharge ${T.q} and depth ${T.yk}. Compute velocity V (m/s) and Froude number Fr.`,
    parts: [
      num('V', ($) => $.q / Y_OPT[$.yk], 'm/s', { label: 'V' }),
      num('Fr', ($) => ($.q / Y_OPT[$.yk]) / Math.sqrt(G * Y_OPT[$.yk]), '', { label: 'Fr' }),
    ],
    level: 1,
    hints: ['Velocity is V = q / y.', 'Froude number is Fr = V / √(g y).'],
    steps: ($, sig) => [String.raw`$V = ${sig($.q / Y_OPT[$.yk])}$ m/s, $\mathrm{Fr} = ${sig(($.q / Y_OPT[$.yk]) / Math.sqrt(G * Y_OPT[$.yk]))}$.`],
    sim: { scenario: 'super', setup(s, $) { Object.assign(s, { q: $.q, y: Y_OPT[$.yk] }); }, read: (c) => ({ V: c.V, Fr: c.Fr }) },
    cases: [kase('q = 2.5, y = 0.4 m', { yk: 'shallow', q: 2.5 }, { V: 6.25, Fr: 3.156 })],
  }),

  problem({
    id: 'u8.3.spec-energy',
    title: 'Specific energy above minimum',
    exam: 'u8',
    ch: '8.1',
    lab: 'channel',
    src: 'Flux, written for the Open channel lab',
    topics: ['channel'],
    principles: ['channel'],
    vars: { yk: choice(['shallow', '0.40 m (supercritical)'], ['deep', '1.40 m (subcritical)']), q: range(2, 3, 0.5, 'm²/s') },
    text: (T) => `A rectangular channel carries ${T.q} at depth ${T.yk}. Compute specific energy E (m) and excess energy E − E_c (m) above critical.`,
    parts: [
      num('E', ($) => specificEnergy(Y_OPT[$.yk], $.q), 'm', { label: 'E' }),
      num('excess', ($) => specificEnergy(Y_OPT[$.yk], $.q) - 1.5 * ($.q * $.q / G) ** (1 / 3), 'm', { label: 'E − E_c' }),
    ],
    level: 2,
    hints: ['E = y + q²/(2gy²).', 'Subtract E_c = 1.5 (q²/g)^{1/3}.'],
    steps: ($, sig) => {
      const E = specificEnergy(Y_OPT[$.yk], $.q);
      const Ec = 1.5 * ($.q * $.q / G) ** (1 / 3);
      return [String.raw`$E = ${sig(E)}$ m, $E - E_c = ${sig(E - Ec)}$ m.`];
    },
    sim: { scenario: 'super', setup(s, $) { Object.assign(s, { q: $.q, y: Y_OPT[$.yk] }); }, read: (c) => ({ E: c.E, excess: c.E - c.Ec }) },
    cases: [kase('q = 2.5, y = 1.4 m', { yk: 'deep', q: 2.5 }, { E: 1.563, excess: 0.272 })],
  }),

  problem({
    id: 'u8.4.hydraulic-jump',
    title: 'Sequent depth and energy loss',
    exam: 'u8',
    ch: '8.1',
    lab: 'channel',
    src: 'Flux, written for the Open channel lab',
    topics: ['channel'],
    principles: ['channel'],
    vars: { qk: choice(['mod', '2.5 m²/s'], ['strong', '3.5 m²/s']), yk: choice(['a', '0.40 m'], ['b', '0.45 m']) },
    text: (T) => `Supercritical water flows at q = ${T.qk} and depth y₁ = ${T.yk} into a hydraulic jump. Find downstream depth y₂ (m) and head loss ΔE (m).`,
    parts: [
      num('y2', ($) => hydraulicJump({ q: QJ_OPT[$.qk], y1: Y1_OPT[$.yk] }).y2, 'm', { label: 'y₂' }),
      num('dE', ($) => hydraulicJump({ q: QJ_OPT[$.qk], y1: Y1_OPT[$.yk] }).dE, 'm', { label: 'ΔE' }),
    ],
    level: 3,
    hints: ['Compute Fr₁ = (q/y₁)/√(gy₁), then Belanger: y₂ = ½y₁(√(1+8Fr₁²) − 1).', 'Energy loss is ΔE = E₁ − E₂ = (y₂ − y₁)³ / (4y₁y₂).'],
    steps: ($, sig) => {
      const j = hydraulicJump({ q: QJ_OPT[$.qk], y1: Y1_OPT[$.yk] });
      return [String.raw`$y_2 = ${sig(j.y2)}$ m, $\Delta E = ${sig(j.dE)}$ m.`];
    },
    sim: { scenario: 'super', setup(s, $) { Object.assign(s, { q: QJ_OPT[$.qk], y: Y1_OPT[$.yk] }); }, read: (c) => ({ y2: c.jump.y2, dE: c.jump.dE }) },
    cases: [kase('q = 3.5, y1 = 0.45 m', { qk: 'strong', yk: 'b' }, { y2: 2.142, dE: 1.256 })],
  }),

  problem({
    id: 'u8.5.manning-q',
    title: 'Manning uniform channel flow',
    exam: 'u8',
    ch: '8.1',
    lab: 'channel',
    src: 'Flux, written for the Open channel lab',
    topics: ['channel'],
    principles: ['channel'],
    vars: { sk: choice(['mild', 'S₀ = 0.002 (mild concrete)'], ['steep', 'S₀ = 0.005 (steep concrete)']), y: range(0.8, 1.4, 0.3, 'm') },
    text: (T) => `A concrete rectangular channel (width b = 3 m, Manning n = 0.014, slope ${T.sk}) carries water at uniform depth ${T.y}. Find hydraulic radius R_h (m) and discharge Q (m³/s).`,
    parts: [
      num('Rh', ($) => (3 * $.y) / (3 + 2 * $.y), 'm', { label: 'R_h' }),
      num('Q', ($) => channelFlow({ q: 2.5, y: $.y, b: 3, n: 0.014, slope: S_OPT[$.sk] }).Qmanning, 'm³/s', { label: 'Q' }),
    ],
    level: 2,
    hints: ['Hydraulic radius is A/P = (by)/(b + 2y).', 'Manning in SI: Q = (1/n) A R_h^{2/3} S₀^{1/2}.'],
    steps: ($, sig) => {
      const f = channelFlow({ q: 2.5, y: $.y, b: 3, n: 0.014, slope: S_OPT[$.sk] });
      return [String.raw`$R_h = ${sig(f.Rh)}$ m, $Q = ${sig(f.Qmanning)}$ m³/s.`];
    },
    sim: { scenario: 'sub', setup(s, $) { Object.assign(s, { q: 2.5, y: $.y, slope: S_OPT[$.sk] }); }, read: (c) => ({ Rh: c.Rh, Q: c.Qmanning }) },
    cases: [kase('S₀ = 0.002, y = 1.4 m', { sk: 'mild', y: 1.4 }, { Rh: 0.724, Q: 10.82 })],
  }),

  problem({
    id: 'u8.6.jump-possible',
    title: 'Can a hydraulic jump form?',
    exam: 'u8',
    ch: '8.1',
    kind: 'conceptual',
    lab: 'channel',
    src: 'Flux, written for the Open channel lab',
    topics: ['channel'],
    principles: ['channel'],
    vars: { Fr: choice([0.5, 'Fr = 0.50'], [2.8, 'Fr = 2.80']) },
    text: (T) => `An open-channel stream approaches with Froude number ${T.Fr}. Can it transition through a stationary hydraulic jump?`,
    parts: [
      pick('ans', 'jump possibility', [
        ['yes', 'Yes, jumps upward to subcritical', 'Supercritical flow (Fr > 1) can jump up while dissipating energy.'],
        ['no', 'No, only Fr > 1 can jump', 'A jump from subcritical to supercritical would violate the second law.'],
      ], ($) => ($.Fr > 1 ? 'yes' : 'no')),
    ],
    level: 1,
    hints: ['Check whether the approaching flow is supercritical (Fr > 1) or subcritical (Fr < 1).', 'Energy must decrease across a jump.'],
    steps: ($) => [$.Fr > 1 ? 'Fr > 1: jump possible.' : 'Fr < 1: impossible.'],
    second: ($) => ({ ans: $.Fr > 1 ? 'yes' : 'no' }),
    cases: [kase('Fr = 0.50', { Fr: 0.5 }, { ans: 'no' })],
  }),

  problem({
    id: 'u8.7.wave-speed',
    title: 'Upstream ripples in fast flow',
    exam: 'u8',
    ch: '8.1',
    kind: 'conceptual',
    lab: 'channel',
    src: 'Flux, written for the Open channel lab',
    topics: ['channel'],
    principles: ['channel'],
    vars: { regime: choice(['super', 'supercritical (Fr = 2.5)'], ['sub', 'subcritical (Fr = 0.4)']) },
    text: (T) => `You drop a pebble into a ${T.regime} stream. Do the surface ripples propagate upstream against the current?`,
    parts: [
      pick('up', 'upstream propagation', [
        ['no', 'No, swept downstream', 'Current speed V exceeds wave speed c = √(gy).'],
        ['yes', 'Yes, ripples travel upstream', 'Wave speed c = √(gy) exceeds current speed V.'],
      ], ($) => ($.regime === 'super' ? 'no' : 'yes')),
    ],
    level: 2,
    hints: ['Compare flow speed V with shallow-water wave speed c = √(gy).', 'Fr = V/c.'],
    steps: ($) => [$.regime === 'super' ? 'V > c so all ripples sweep downstream.' : 'c > V so ripples travel upstream.'],
    second: ($) => ({ up: $.regime === 'super' ? 'no' : 'yes' }),
    cases: [kase('Supercritical', { regime: 'super' }, { up: 'no' })],
  }),

  problem({
    id: 'u8.8.jump-conserved',
    title: 'What stays constant across a jump?',
    exam: 'u8',
    ch: '8.1',
    kind: 'conceptual',
    lab: 'channel',
    src: 'Flux, written for the Open channel lab',
    topics: ['channel'],
    principles: ['channel'],
    vars: { ask: choice(['same', 'stays conserved'], ['lost', 'drops irreversibly']) },
    text: (T) => `Across a hydraulic jump in a horizontal frictionless rectangular channel, which quantity ${T.ask}?`,
    parts: [
      pick('qty', 'quantity', [
        ['M', 'Specific force (momentum flux) M', 'No net external horizontal force acts on the control volume.'],
        ['E', 'Specific energy E', 'Turbulent eddies convert mechanical energy into heat.'],
        ['Fr', 'Froude number Fr', 'Fr drops from > 1 down to < 1 across the jump.'],
      ], ($) => ($.ask === 'same' ? 'M' : 'E')),
    ],
    level: 2,
    hints: ['Apply momentum vs energy balance to a horizontal jump control volume.', 'Turbulence dissipates mechanical head.'],
    steps: ($) => [$.ask === 'same' ? 'Momentum flux M is conserved.' : 'Specific energy E drops across the jump.'],
    second: ($) => ({ qty: $.ask === 'same' ? 'M' : 'E' }),
    cases: [kase('Conserved', { ask: 'same' }, { qty: 'M' })],
  }),

  problem({
    id: 'u8.9.jump-power-loss',
    title: 'Power dissipated by a hydraulic jump',
    exam: 'u8',
    ch: '8.1',
    lab: 'channel',
    src: 'Flux, written for the Open channel lab',
    topics: ['channel'],
    principles: ['channel'],
    vars: { qk: choice(['mod', '2.5 m²/s'], ['strong', '3.5 m²/s']), b: range(2, 4, 2, 'm') },
    text: (T) => `A rectangular channel of width ${T.b} carries unit discharge ${T.qk} at y₁ = 0.40 m into a hydraulic jump (ρ = 998 kg/m³). Find energy loss ΔE (m) and total power dissipated (kW).`,
    parts: [
      num('dE', ($) => hydraulicJump({ q: QJ_OPT[$.qk], y1: 0.4 }).dE, 'm', { label: 'ΔE' }),
      num('P', ($) => (998 * G * (QJ_OPT[$.qk] * $.b) * hydraulicJump({ q: QJ_OPT[$.qk], y1: 0.4 }).dE) / 1000, 'kW', { label: 'P_loss' }),
    ],
    level: 3,
    hints: ['Find y₂ from Belanger, then ΔE = E₁ − E₂.', 'Power loss is ρ g Q ΔE with Q = q b (divide by 1000 for kW).'],
    steps: ($, sig) => {
      const dE = hydraulicJump({ q: QJ_OPT[$.qk], y1: 0.4 }).dE;
      return [String.raw`$\Delta E = ${sig(dE)}$ m, $P = ${sig((998 * G * QJ_OPT[$.qk] * $.b * dE) / 1000)}$ kW.`];
    },
    second: ($) => {
      const j = hydraulicJump({ q: QJ_OPT[$.qk], y1: 0.4 });
      const dE = (j.y2 - 0.4) ** 3 / (4 * 0.4 * j.y2);
      return { dE, P: (998 * G * QJ_OPT[$.qk] * $.b * dE) / 1000 };
    },
    cases: [kase('q = 2.5, b = 4 m', { qk: 'mod', b: 4 }, { dE: 0.670, P: 65.58 })],
  }),

  problem({
    id: 'u8.10.weir-q',
    title: 'Flow over a broad-crested weir',
    exam: 'u8',
    ch: '8.1',
    lab: 'channel',
    src: 'Flux, written for the Open channel lab',
    topics: ['channel'],
    principles: ['channel'],
    vars: { ek: choice(['low', '1.20 m'], ['mid', '1.50 m'], ['high', '1.80 m']) },
    text: (T) => `A broad-crested weir runs at critical flow over its crest with specific energy E_c = ${T.ek}. Find critical depth y_c (m) and unit discharge q (m²/s).`,
    parts: [
      num('yc', ($) => (2 / 3) * E_OPT[$.ek], 'm', { label: 'y_c' }),
      num('q', ($) => Math.sqrt(G * ((2 / 3) * E_OPT[$.ek]) ** 3), 'm²/s', { label: 'q' }),
    ],
    level: 2,
    hints: ['Since E_c = 1.5 y_c, we have y_c = (2/3) E_c.', 'From y_c = (q²/g)^{1/3}, solve q = √(g y_c³).'],
    steps: ($, sig) => {
      const yc = (2 / 3) * E_OPT[$.ek];
      return [String.raw`$y_c = ${sig(yc)}$ m, $q = ${sig(Math.sqrt(G * yc ** 3))}$ m²/s.`];
    },
    second: ($) => {
      const yc = (2 / 3) * E_OPT[$.ek];
      const Vc = Math.sqrt(G * yc);
      return { yc, q: Vc * yc };
    },
    cases: [kase('E_c = 1.5 m', { ek: 'mid' }, { yc: 1.0, q: 3.132 })],
  }),

  // --- Section 8.2: Compressible flow ---
  problem({
    id: 'u8.11.mach-speed',
    title: 'Speed of sound and Mach number',
    exam: 'u8',
    ch: '8.2',
    lab: 'choked',
    src: 'Flux, written for the CD nozzle lab',
    topics: ['compressible'],
    principles: ['compressible'],
    vars: { tk: choice(['alt', '220 K (high altitude)'], ['sea', '300 K (sea level)']), V: range(450, 650, 100, 'm/s') },
    text: (T) => `Air (γ = 1.4, R = 287 J/(kg·K)) flows at ${T.V} and static temperature ${T.tk}. Find the speed of sound a (m/s) and Mach number M.`,
    parts: [
      num('a', ($) => Math.sqrt(1.4 * 287 * T_OPT[$.tk]), 'm/s', { label: 'a' }),
      num('M', ($) => $.V / Math.sqrt(1.4 * 287 * T_OPT[$.tk]), '', { label: 'M' }),
    ],
    level: 1,
    hints: ['a = √(γ R T) with T in kelvin.', 'M = V / a.'],
    steps: ($, sig) => {
      const a = Math.sqrt(1.4 * 287 * T_OPT[$.tk]);
      return [String.raw`$a = ${sig(a)}$ m/s, $M = ${sig($.V / a)}$.`];
    },
    second: ($) => {
      const a = Math.sqrt(401.8 * T_OPT[$.tk]);
      return { a, M: $.V / a };
    },
    cases: [kase('300 K, 450 m/s', { tk: 'sea', V: 450 }, { a: 347.2, M: 1.296 })],
  }),

  problem({
    id: 'u8.12.crit-ratios',
    title: 'Critical throat temperature and pressure',
    exam: 'u8',
    ch: '8.2',
    lab: 'choked',
    src: 'Flux, written for the CD nozzle lab',
    topics: ['compressible'],
    principles: ['compressible'],
    vars: { t0k: choice(['cool', '300 K (cold tank)'], ['hot', '500 K (warm tank)']), p0: range(200, 500, 100, 'kPa') },
    text: (T) => `Air (γ = 1.4) expands isentropically from a reservoir at T₀ = ${T.t0k} and p₀ = ${T.p0} to a choked throat (M = 1). Find throat T* (K) and p* (kPa).`,
    parts: [
      num('Ts', ($) => T0_OPT[$.t0k] * isentropicRatios(1, 1.4).TOverT0, 'K', { label: 'T*' }),
      num('ps', ($) => $.p0 * isentropicRatios(1, 1.4).pOverP0, 'kPa', { label: 'p*' }),
    ],
    level: 2,
    hints: ['For air at M = 1, T*/T₀ = 0.8333.', 'p*/p₀ = 0.5283.'],
    steps: ($, sig) => [String.raw`$T^* = ${sig(T0_OPT[$.t0k] * 0.83333)}$ K, $p^* = ${sig($.p0 * 0.52828)}$ kPa.`],
    second: ($) => ({ Ts: T0_OPT[$.t0k] / 1.2, ps: $.p0 * (1 / 1.2) ** 3.5 }),
    cases: [kase('300 K, 400 kPa', { t0k: 'cool', p0: 400 }, { Ts: 250, ps: 211.3 })],
  }),

  problem({
    id: 'u8.13.isentropic-area',
    title: 'Isentropic pressure and area ratio',
    exam: 'u8',
    ch: '8.2',
    lab: 'choked',
    src: 'Flux, written for the CD nozzle lab',
    topics: ['compressible'],
    principles: ['compressible'],
    vars: { M: choice([1.5, 'M = 1.5'], [2.0, 'M = 2.0'], [2.5, 'M = 2.5']) },
    text: (T) => `Air (γ = 1.4) accelerates isentropically to ${T.M}. Find static-to-stagnation pressure ratio p/p₀ and area ratio A/A*.`,
    parts: [
      num('pRatio', ($) => isentropicRatios($.M, 1.4).pOverP0, '', { label: 'p/p₀' }),
      num('areaRatio', ($) => isentropicRatios($.M, 1.4).AoverAstar, '', { label: 'A/A*' }),
    ],
    level: 2,
    hints: ['p/p₀ = (1 + 0.2 M²)^{−3.5}.', 'A/A* = (1/M)[(1 + 0.2 M²)/1.2]³.'],
    steps: ($, sig) => {
      const r = isentropicRatios($.M, 1.4);
      return [String.raw`$p/p_0 = ${sig(r.pOverP0)}$, $A/A^* = ${sig(r.AoverAstar)}$.`];
    },
    second: ($) => {
      const t = 1 + 0.2 * $.M * $.M;
      return { pRatio: t ** -3.5, areaRatio: (1 / $.M) * (t / 1.2) ** 3 };
    },
    cases: [kase('M = 2.0', { M: 2.0 }, { pRatio: 0.1278, areaRatio: 1.6875 })],
  }),

  problem({
    id: 'u8.14.normal-shock',
    title: 'Normal shock Mach and pressure jump',
    exam: 'u8',
    ch: '8.2',
    lab: 'choked',
    src: 'Flux, written for the CD nozzle lab',
    topics: ['compressible'],
    principles: ['compressible'],
    vars: { M1: choice([1.5, 'M₁ = 1.5'], [2.0, 'M₁ = 2.0'], [2.5, 'M₁ = 2.5']) },
    text: (T) => `Air (γ = 1.4) crosses a stationary normal shock at upstream Mach ${T.M1}. Find downstream Mach M₂ and static pressure ratio p₂/p₁.`,
    parts: [
      num('M2', ($) => normalShock($.M1, 1.4).M2, '', { label: 'M₂' }),
      num('pRatio', ($) => normalShock($.M1, 1.4).p2OverP1, '', { label: 'p₂/p₁' }),
    ],
    level: 3,
    hints: ['M₂² = (1 + 0.2 M₁²)/(1.4 M₁² − 0.2).', 'p₂/p₁ = 1 + (2γ/(γ+1))(M₁² − 1).'],
    steps: ($, sig) => {
      const s = normalShock($.M1, 1.4);
      return [String.raw`$M_2 = ${sig(s.M2)}$, $p_2/p_1 = ${sig(s.p2OverP1)}$.`];
    },
    second: ($) => {
      const s = normalShock($.M1, 1.4);
      const pRH = (6 * s.rho2OverRho1 - 1) / (6 - s.rho2OverRho1);
      return { M2: s.M2, pRatio: pRH };
    },
    cases: [kase('M₁ = 2.0', { M1: 2.0 }, { M2: 0.5774, pRatio: 4.5 })],
  }),

  problem({
    id: 'u8.15.shock-loss',
    title: 'Stagnation pressure drop across a shock',
    exam: 'u8',
    ch: '8.2',
    lab: 'choked',
    src: 'Flux, written for the CD nozzle lab',
    topics: ['compressible'],
    principles: ['compressible'],
    vars: { M1: choice([2.0, 'M₁ = 2.0'], [2.5, 'M₁ = 2.5']), p01: range(400, 600, 100, 'kPa') },
    text: (T) => `A normal shock forms in air (γ = 1.4) at ${T.M1} with upstream stagnation pressure p₀₁ = ${T.p01}. Find stagnation ratio p₀₂/p₀₁ and downstream stagnation pressure p₀₂ (kPa).`,
    parts: [
      num('ratio', ($) => normalShock($.M1, 1.4).p02OverP01, '', { label: 'p₀₂/p₀₁' }),
      num('p02', ($) => $.p01 * normalShock($.M1, 1.4).p02OverP01, 'kPa', { label: 'p₀₂' }),
    ],
    level: 3,
    hints: ['Compute M₂, p₂/p₁, and isentropic ratios at M₁ and M₂.', 'p₀₂/p₀₁ = (p₂/p₁) · (p₁/p₀₁) / (p₂/p₀₂).'],
    steps: ($, sig) => {
      const s = normalShock($.M1, 1.4);
      return [String.raw`$p_{02}/p_{01} = ${sig(s.p02OverP01)}$, $p_{02} = ${sig($.p01 * s.p02OverP01)}$ kPa.`];
    },
    second: ($) => {
      const s = normalShock($.M1, 1.4);
      const r1 = isentropicRatios($.M1, 1.4).pOverP0;
      const r2 = isentropicRatios(s.M2, 1.4).pOverP0;
      const ratio = (s.p2OverP1 * r1) / r2;
      return { ratio, p02: $.p01 * ratio };
    },
    cases: [kase('M₁ = 2.0, p₀₁ = 500 kPa', { M1: 2.0, p01: 500 }, { ratio: 0.7209, p02: 360.4 })],
  }),

  problem({
    id: 'u8.16.choked-meaning',
    title: 'Why mass flow freezes at a choked throat',
    exam: 'u8',
    ch: '8.2',
    kind: 'conceptual',
    lab: 'choked',
    src: 'Flux, written for the CD nozzle lab',
    topics: ['compressible'],
    principles: ['compressible'],
    vars: { drop: choice(['half', 'halved'], ['zero', 'dropped to vacuum']) },
    text: (T) => `A converging-diverging nozzle is already choked with M = 1 at the throat. The exhaust back pressure is now ${T.drop}. What happens to the mass flow rate ṁ?`,
    parts: [
      pick('mdot', 'mass flow rate', [
        ['same', 'Stays unchanged', 'Downstream pressure waves travel at sound speed and cannot pass upstream through the sonic throat.'],
        ['up', 'Increases further', 'Only possible before choking, when throat flow is still subsonic.'],
      ], () => 'same'),
    ],
    level: 1,
    hints: ['Compare pressure-wave speed a with throat gas speed V = a.', 'Can information travel upstream at M = 1?'],
    steps: () => ['At M = 1, pressure drops cannot travel upstream, so ṁ stays pinned at ṁ*.'],
    second: () => ({ mdot: 'same' }),
    cases: [kase('Halved back pressure', { drop: 'half' }, { mdot: 'same' })],
  }),

  problem({
    id: 'u8.17.shock-entropy',
    title: 'Direction of normal shocks',
    exam: 'u8',
    ch: '8.2',
    kind: 'conceptual',
    lab: 'choked',
    src: 'Flux, written for the CD nozzle lab',
    topics: ['compressible'],
    principles: ['compressible'],
    vars: { flow: choice(['sub', 'subsonic to supersonic'], ['sup', 'supersonic to subsonic']) },
    text: (T) => `Is a stationary normal shock jumping from ${T.flow} physically possible?`,
    parts: [
      pick('ok', 'possible?', [
        ['yes', 'Yes, entropy rises and p₀ drops', 'Only supersonic-to-subsonic shocks satisfy the second law.'],
        ['no', 'No, entropy would drop', 'A reverse shock (M₁ < 1 to M₂ > 1) violates the second law of thermodynamics.'],
      ], ($) => ($.flow === 'sup' ? 'yes' : 'no')),
    ],
    level: 2,
    hints: ['Normal shocks are adiabatic and irreversible.', 'Entropy must increase across a shock.'],
    steps: ($) => [$.flow === 'sup' ? 'Supersonic → subsonic increases entropy: possible.' : 'Subsonic → supersonic decreases entropy: impossible.'],
    second: ($) => ({ ok: $.flow === 'sup' ? 'yes' : 'no' }),
    cases: [kase('Subsonic to supersonic', { flow: 'sub' }, { ok: 'no' })],
  }),

  problem({
    id: 'u8.18.nozzle-regime',
    title: 'Classify the CD nozzle regime',
    exam: 'u8',
    ch: '8.2',
    kind: 'conceptual',
    lab: 'choked',
    src: 'Flux, written for the CD nozzle lab',
    topics: ['compressible'],
    principles: ['compressible'],
    vars: { pr: choice([0.96, 'p_b/p₀ = 0.96'], [0.72, 'p_b/p₀ = 0.72'], [0.05, 'p_b/p₀ = 0.05']) },
    text: (T) => `For an air CD nozzle (A_e/A_t = 2.0) with p_sub/p₀ = 0.937, p_shock/p₀ = 0.513, and p_design/p₀ = 0.094, classify the flow at ${T.pr}.`,
    parts: [
      pick('reg', 'flow regime', [
        ['subsonic', 'Subsonic unchoked', 'Above 0.937, flow stays subsonic throughout.'],
        ['shock', 'Choked with normal shock inside', 'Between 0.513 and 0.937, a shock stands in the diverging section.'],
        ['under', 'Choked underexpanded supersonic', 'Below 0.094, supersonic flow expands further outside the exit.'],
      ], ($) => ($.pr > 0.937 ? 'subsonic' : $.pr > 0.513 ? 'shock' : 'under')),
    ],
    level: 2,
    hints: ['Compare p_b/p₀ against 0.937, 0.513, and 0.094.', 'Match the regime in the CD nozzle lab.'],
    steps: ($) => [$.pr > 0.937 ? 'Subsonic unchoked.' : $.pr > 0.513 ? 'Shock inside nozzle.' : 'Underexpanded supersonic.'],
    second: ($) => ({ reg: $.pr > 0.937 ? 'subsonic' : $.pr > 0.513 ? 'shock' : 'under' }),
    cases: [kase('0.72 shock inside', { pr: 0.72 }, { reg: 'shock' })],
  }),

  problem({
    id: 'u8.19.stagnation-temp',
    title: 'Recover stagnation properties',
    exam: 'u8',
    ch: '8.2',
    lab: 'choked',
    src: 'Flux, written for the CD nozzle lab',
    topics: ['compressible'],
    principles: ['compressible'],
    vars: { M: choice([0.8, 'M = 0.8'], [1.2, 'M = 1.2']), T: range(250, 300, 50, 'K') },
    text: (T) => `Air (γ = 1.4) flows at ${T.M}, static temperature ${T.T}, and static pressure 100 kPa. Find stagnation temperature T₀ (K) and stagnation pressure p₀ (kPa).`,
    parts: [
      num('T0', ($) => $.T * (1 + 0.2 * $.M * $.M), 'K', { label: 'T₀' }),
      num('p0', ($) => 100 * (1 + 0.2 * $.M * $.M) ** 3.5, 'kPa', { label: 'p₀' }),
    ],
    level: 2,
    hints: ['T₀ = T(1 + 0.2 M²).', 'p₀ = p(1 + 0.2 M²)^{3.5}.'],
    steps: ($, sig) => {
      const f = 1 + 0.2 * $.M * $.M;
      return [String.raw`$T_0 = ${sig($.T * f)}$ K, $p_0 = ${sig(100 * f ** 3.5)}$ kPa.`];
    },
    second: ($) => {
      const r = isentropicRatios($.M, 1.4);
      return { T0: $.T / r.TOverT0, p0: 100 / r.pOverP0 };
    },
    cases: [kase('M = 0.8, 300 K', { M: 0.8, T: 300 }, { T0: 338.4, p0: 152.4 })],
  }),
];
