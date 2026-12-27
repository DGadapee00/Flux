/**
 * Unit 4 bank, chapters 4.1 (the lens) and 4.5 (the quench). u3-structure.js holds 4.2 to 4.4. Original problems
 * with staged hints and named traps (here or in ../coaching/u3.js), each checked against its lab (`sim`) or by a
 * second route. A problem that works backwards has no `sim`, because the lab would show its answer.
 */
import { choice, kase, num, problem, range, sym } from '../kit.js';
import structure from './u3-structure.js';
import { TOP, phaseState } from '@flux/subjects/matsci/phasediagram.js';
import { BAR, U, hardness, jominyClosed } from '@flux/subjects/matsci/jominy.js';

const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });
/** Tie lines read off the lab's diagram, rounded as a student would read them, atom fraction Ni. */
export const TIE = { 1550: { xL: 0.471, xS: 0.541 }, 1540: { xL: 0.444, xS: 0.515 } };
export const share = ($) => {
  const t = TIE[$.T];
  return $.ask === 'L' ? (t.xS - $.x0) / (t.xS - t.xL) : ($.x0 - t.xL) / (t.xS - t.xL);
};
const p3 = (x) => Number(x.toPrecision(3));

/** Cooling rate at 700 °C, x in mm; `unit` converts x and `four` is the 4 in t = x²/4αu². */
export const quenchRate = ($, unit = 1e-3, four = 4) => {
  const x = Number($.x) * unit;
  const t = (x * x) / (four * BAR.alpha * U * U);
  return ((BAR.Ti - BAR.Tq) * U * Math.exp(-U * U)) / (Math.sqrt(Math.PI) * t);
};

export default [
  problem({
    id: 'u3.1.lever',
    title: 'How much of each phase',
    exam: 'u3',
    ch: '4.1',
    lab: 'lever',
    src: 'Flux, written for the Lever lab',
    topics: ['lever'],
    principles: ['lever'],
    vars: { ask: choice(['L', 'liquid'], ['S', 'solid α']), T: choice(['1550', '1550 K, where the tie line runs from 0.471 Ni (liquid) to 0.541 Ni (solid)'], ['1540', '1540 K, where the tie line runs from 0.444 Ni (liquid) to 0.515 Ni (solid)']), x0: range(0.48, 0.53, 0.01, '') },
    valid: ($) => $.x0 > TIE[$.T].xL + 0.005 && $.x0 < TIE[$.T].xS - 0.005,
    text: (T) => `A copper–nickel alloy of ${T.x0} atom fraction nickel is held at ${T.T}. What fraction of the alloy is ${T.ask}?`,
    parts: [num('w', ($) => share($), '', { label: 'W', abs: 1e-6 })],
    level: 2,
    hints: ['Mark the alloy on the tie line between the two ends.', 'A phase’s share is the arm on the far side from it, over the whole tie line.'],
    steps: ($) => {
      const t = TIE[$.T];
      return [$.ask === 'L' ? String.raw`$W_L = (${t.xS} - ${$.x0})/(${t.xS} - ${t.xL}) = ${p3(share($))}$` : String.raw`$W_\alpha = (${$.x0} - ${t.xL})/(${t.xS} - ${t.xL}) = ${p3(share($))}$`];
    },
    // Another route: the mass balance on copper instead of nickel.
    second: ($) => {
      const t = TIE[$.T];
      const cu = { x0: 1 - $.x0, L: 1 - t.xL, S: 1 - t.xS };
      const WL = (cu.x0 - cu.S) / (cu.L - cu.S);
      return { w: $.ask === 'L' ? WL : 1 - WL };
    },
    cases: [kase('the notes’ alloy', { ask: 'L', T: '1550', x0: 0.5 }, { w: 0.586 })],
  }),

  problem({
    id: 'u3.2.which',
    title: 'Composition or amount?',
    exam: 'u3',
    ch: '4.1',
    kind: 'conceptual',
    lab: 'lever',
    src: 'Flux, written for the Lever lab',
    topics: ['tie-line'],
    principles: ['lever'],
    vars: { q: choice(['comp', 'the nickel content of the liquid'], ['amount', 'how much of the alloy is liquid']) },
    text: (T) => `A copper–nickel alloy sits inside the two-phase lens. Where on the diagram do you read ${T.q}?`,
    parts: [
      pick('where', 'read it from', [
        ['end', 'the tie line’s end on the liquidus', 'The liquid’s composition is where the tie line meets the boundary of the liquid region.'],
        ['arm', 'the length of the tie line’s arm on the solid side, over the whole', 'That is the lever rule: each phase’s amount is the arm opposite it.'],
        ['point', 'the alloy’s own point', 'The alloy’s point is the overall composition, shared out between the two phases.'],
      ], ($) => ($.q === 'comp' ? 'end' : 'arm')),
    ],
    level: 1,
    hints: ['Composition: where does the liquid region begin along the tie line?', 'Amount: the lever rule.'],
    steps: ($) => [$.q === 'comp' ? 'At the tie line’s end on the liquidus.' : 'From the arm on the solid side: W_L = (x_α − x₀)/(x_α − x_L).'],
    sim: {
      scenario: 'mid',
      setup() {},
      read: (c, s, $) => ({ where: $.q === 'comp' ? (Math.abs(c.xL - 0.471) < 0.005 ? 'end' : 'point') : (Math.abs(c.WL - (c.xS - s.x0) / (c.xS - c.xL)) < 1e-9 ? 'arm' : 'point') }),
    },
    cases: [kase('the liquid’s nickel', { q: 'comp' }, { where: 'end' })],
  }),

  problem({
    id: 'u3.3.ends',
    title: 'Reading the tie line',
    exam: 'u3',
    ch: '4.1',
    lab: 'lever',
    src: 'Flux, written for the Lever lab',
    topics: ['tie-line'],
    principles: ['lever'],
    vars: { ask: choice(['L', 'the liquid'], ['S', 'the solid α']), T: range(1450, 1650, 50, 'K') },
    text: (T) => `The dashed line on the lab’s copper–nickel diagram is at ${T.T} K. Read the diagram: what atom fraction of nickel does ${T.ask} hold, for any alloy inside the lens there?`,
    parts: [num('x', ($) => (phaseState({ x0: 0.5, T: $.T })[$.ask === 'L' ? 'xL' : 'xS']), '', { label: 'x_Ni', abs: 0.015 })],
    level: 1,
    hints: ['Draw the tie line at that temperature.', 'Its left end, on the liquidus, is the liquid; its right end, on the solidus, is the solid.'],
    steps: ($) => {
      const r = phaseState({ x0: 0.5, T: $.T });
      return [`Liquid ${p3(r.xL)}, solid ${p3(r.xS)} atom fraction nickel.`];
    },
    sim: {
      scenario: 'mid',
      setup(s, $) {
        s.cool = TOP - $.T;
      },
      read: (c, s, $) => ({ x: $.ask === 'L' ? c.xL : c.xS }),
    },
    cases: [kase('the notes’ tie line, its solid end', { ask: 'S', T: 1550 }, { x: 0.541 })],
  }),

  problem({
    id: 'u3.6.alloy',
    title: 'Which alloy was it?',
    exam: 'u3',
    ch: '4.1',
    topics: ['lever'],
    principles: ['lever'],
    vars: { T: choice(['1550', '1550 K, where the tie line runs from 47.1% to 54.1% nickel'], ['1540', '1540 K, where the tie line runs from 44.4% to 51.5% nickel']), p: range(15, 85, 5, '%') },
    valid: ($) => Math.abs($.p - 50) > 9,
    text: (T) => `A copper–nickel sample is held until it settles at ${T.T}. It turns out to be ${T.p}% solid. What percent of the alloy is nickel?`,
    parts: [num('x', ($) => 100 * (TIE[$.T].xL + ($.p / 100) * (TIE[$.T].xS - TIE[$.T].xL)), '%', {
      label: 'x₀', tol: 0.004,
      traps: [
        [($) => 100 * (TIE[$.T].xS - ($.p / 100) * (TIE[$.T].xS - TIE[$.T].xL)), 'You measured from the solid’s end. The solid’s share is the arm on the liquid’s side, so start from the liquid.'],
        [($) => $.p * TIE[$.T].xS, 'That is only the nickel in the solid. The liquid holds nickel too.'],
      ],
    })],
    level: 2,
    hints: ['Write the solid’s share as an arm over the whole tie line.', 'The arm starts at the liquid’s end: x₀ − x_L.'],
    steps: ($, sig) => {
      const t = TIE[$.T];
      return [String.raw`$x_0 = x_L + W_\alpha(x_\alpha - x_L) = ${p3(100 * t.xL)} + ${$.p / 100}\times ${p3(100 * (t.xS - t.xL))} = ${sig(100 * (t.xL + ($.p / 100) * (t.xS - t.xL)))}$ %.`];
    },
    // Count copper in each phase, and take the rest as nickel.
    second: ($) => ({ x: 100 - ($.p * (1 - TIE[$.T].xS) + (100 - $.p) * (1 - TIE[$.T].xL)) }),
    cases: [kase('20% solid at 1550 K', { T: '1550', p: 20 }, { x: 48.5 })],
  }),

  problem({
    id: 'u3.7.melt',
    title: 'Nickel in the solid',
    exam: 'u3',
    ch: '4.1',
    lab: 'lever',
    src: 'Flux, written for the Lever lab',
    topics: ['lever', 'tie-line'],
    principles: ['lever'],
    vars: { x0: range(49, 53, 1, '%'), n: range(200, 900, 100, 'mol') },
    text: (T) => `A crucible holds ${T.n} mol of copper–nickel with ${T.x0}% nickel. At 1550 K the tie line runs from 47.1% nickel in the liquid to 54.1% in the solid. How many moles are solid? How many moles of nickel are in that solid?`,
    parts: [
      num('s', ($) => $.n * (($.x0 - 47.1) / 7), 'mol', { label: 'solid', tol: 0.03, traps: [[($) => $.n * ((54.1 - $.x0) / 7), 'That is the liquid. The solid’s share is the arm on the liquid’s side.'], [($) => 0.541 * $.n, '54.1% is what the solid is made of, not how much of it there is.']] }),
      num('ni', ($) => 0.541 * $.n * (($.x0 - 47.1) / 7), 'mol', { label: 'nickel in the solid', tol: 0.03, traps: [[($) => ($.x0 / 100) * $.n * (($.x0 - 47.1) / 7), 'The solid does not have the alloy’s composition. It has the composition at its own end of the tie line.']] }),
    ],
    level: 2,
    hints: ['First the amount: use the arm on the far side.', 'Then the nickel: multiply the solid by its own composition, 54.1%.'],
    steps: ($, sig) => [String.raw`$W_\alpha = (${$.x0} - 47.1)/7.0 = ${sig(($.x0 - 47.1) / 7)}$, so $${sig($.n * (($.x0 - 47.1) / 7))}$ mol are solid.`, String.raw`Nickel in it: $0.541\times ${sig($.n * (($.x0 - 47.1) / 7))} = ${sig(0.541 * $.n * (($.x0 - 47.1) / 7))}$ mol.`],
    sim: { scenario: 'mid', setup(s, $) { s.x0 = $.x0 / 100; }, read: (c, s, $) => ({ s: c.WS * $.n, ni: c.WS * c.xS * $.n }) },
    cases: [kase('the notes’ alloy', { x0: 50, n: 500 }, { s: 207.1, ni: 112.1 })],
  }),

  problem({
    id: 'u3.8.derive-lever',
    title: 'Derive the lever rule',
    exam: 'u3',
    ch: '4.1',
    topics: ['lever'],
    principles: ['lever'],
    vars: { a: range(10, 30, 5, '%'), b: range(60, 90, 5, '%'), w: range(35, 55, 5, '%') },
    derive: ($) => ({ m: $.w, l: $.a, s: $.b }),
    guided: false, // its example would hold the formula it asks for
    text: (T) => String.raw`An alloy with overall composition $m$ splits into a liquid of composition $l$ and a solid of composition $s$. Balance one element to find the share of solid as a formula in $m$, $l$ and $s$. Then evaluate it, in percent, for $l$ = ${T.a}%, $s$ = ${T.b}% and $m$ = ${T.w}%.`,
    parts: [
      sym('f', '(m - l)/(s - l)', { m: '', l: '', s: '' }, ($) => ($.m - $.l) / ($.s - $.l), { label: 'share of solid, as a formula' }),
      num('v', ($) => (100 * ($.w - $.a)) / ($.b - $.a), '%', { label: 'share of solid', traps: [[($) => (100 * ($.b - $.w)) / ($.b - $.a), 'That is the liquid. Check your balance: the solid is all of the alloy when m = s.'], [($) => (100 * $.w) / $.b, 'This leaves out what the liquid holds. Both phases carry the element.']] }),
    ],
    level: 3,
    hints: [String.raw`Let the solid’s share be $f$. Then the liquid’s is $1 - f$.`, String.raw`All of the element is in one phase or the other: $f s + (1 - f) l = m$.`],
    steps: ($, sig) => [String.raw`$f s + (1 - f) l = m$, so $f(s - l) = m - l$ and $f = (m - l)/(s - l)$.`, String.raw`$f = (${$.w} - ${$.a})/(${$.b} - ${$.a}) = ${sig(($.w - $.a) / ($.b - $.a))}$.`],
    // Balance the other element instead.
    second: ($) => ({ v: 100 * (1 - (100 - $.w - (100 - $.b)) / (100 - $.a - (100 - $.b))) }),
    cases: [kase('20 to 80, at 50', { a: 20, b: 80, w: 50 }, { v: 50 })],
  }),

  ...structure,

  problem({
    id: 'u3.4.jominy',
    title: 'How fast it cools',
    exam: 'u3',
    ch: '4.5',
    lab: 'jominy',
    src: 'Flux, written for the End quench lab',
    topics: ['hardenability'],
    principles: ['hardenability'],
    vars: { x: choice(['3', '3 mm'], ['6', '6 mm'], ['12', '12 mm'], ['24', '24 mm']) },
    text: (T) => `A steel bar at 850 °C has its end held at 20 °C; α = 6 × 10⁻⁶ m²/s. At 700 °C, erf u = 680/830 gives u = 0.9465. How fast, in K/s, is the point ${T.x} from the end cooling as it passes 700 °C?`,
    parts: [num('r', ($) => quenchRate($), 'K/s', { label: 'dT/dt' })],
    level: 3,
    hints: ['It reaches 700 °C at t = x²/(4αu²).', 'dT/dt = (T_i − T_q) u exp(−u²)/(√π t).'],
    steps: ($) => [String.raw`$t = x^2/4\alpha u^2 = ${Number(((Number($.x) / 1000) ** 2 / (4 * BAR.alpha * U * U)).toPrecision(3))}$ s`, String.raw`$\dot T = ${Number(quenchRate($).toPrecision(3))}$ K/s`],
    sim: { scenario: 'end', setup(s, $) { s.xmm = Number($.x); }, read: (c) => ({ r: c.rate }) },
    cases: [kase('6 mm', { x: '6' }, { r: 108.06 })],
  }),

  problem({
    id: 'u3.5.deeper',
    title: 'Which hardens deeper?',
    exam: 'u3',
    ch: '4.5',
    kind: 'conceptual',
    lab: 'jominy',
    src: 'Flux, written for the End quench lab',
    topics: ['hardenability'],
    principles: ['hardenability'],
    vars: { x: choice(['15', '15 mm'], ['25', '25 mm']) },
    text: (T) => `Bars of plain 1045 steel and alloy 4340 are end-quenched the same way. ${T.x} from the end, which is harder?`,
    parts: [
      pick('a', 'the harder one', [
        ['alloy', '4340', 'Its alloying slows the change to pearlite, so a slower cooling rate still makes martensite.'],
        ['plain', '1045', 'It has a little more carbon, but there it has turned to pearlite: too slow for its critical rate.'],
        ['same', 'the same', 'Both cool at the same rate, but they need different rates to harden.'],
      ], () => 'alloy'),
    ],
    level: 1,
    hints: ['Both bars cool alike.', 'Which needs the faster rate to make martensite?'],
    steps: () => ['At the same rate, 4340 is above its low critical rate and 1045 below its high one.'],
    sim: { scenario: 'deep', setup(s, $) { s.xmm = Number($.x); }, read: (c) => ({ a: hardness('s4340', c.rate).H > hardness('s1045', c.rate).H + 1 ? 'alloy' : hardness('s1045', c.rate).H > hardness('s4340', c.rate).H + 1 ? 'plain' : 'same' }) },
    cases: [kase('15 mm', { x: '15' }, { a: 'alloy' })],
  }),

  problem({
    id: 'u3.27.depth',
    title: 'How deep it hardens',
    exam: 'u3',
    ch: '4.5',
    topics: ['hardenability'],
    principles: ['hardenability'],
    vars: { rc: range(5, 120, 5, 'K/s') },
    text: (T) => `On an end-quenched bar the point 10 mm from the end passes 700 °C after 4.65 s, cooling at 38.9 K/s. A steel needs ${T.rc} K/s there to make half martensite. How far from the end is it half martensite? How long after the spray starts does that point pass 700 °C?`,
    parts: [
      num('x', ($) => 10 * Math.sqrt(38.9 / $.rc), 'mm', { label: 'depth', traps: [[($) => (10 * 38.9) / $.rc, 'The rate falls as 1/x², not as 1/x. Take the square root of the ratio.'], [($) => 10 * Math.sqrt($.rc / 38.9), 'Turned over. A steel that needs a faster rate hardens nearer the end.']] }),
      num('t', ($) => (4.65 * 38.9) / $.rc, 's', { label: 'time', traps: [[($) => 4.65 * Math.sqrt(38.9 / $.rc), 'The time grows as x², not as x.']] }),
    ],
    level: 3,
    hints: ['The rate at 700 °C falls as 1/x².', 'The time to reach 700 °C grows as x².'],
    steps: ($, sig) => [String.raw`$x = 10\sqrt{38.9/${$.rc}} = ${sig(10 * Math.sqrt(38.9 / $.rc))}$ mm.`, String.raw`$t = 4.65\,(x/10)^2 = ${sig((4.65 * 38.9) / $.rc)}$ s.`],
    // Straight from the erf solution, not from the scaling.
    second: ($) => {
      const c = ((BAR.Ti - BAR.Tq) * U * Math.exp(-U * U)) / Math.sqrt(Math.PI);
      const k = 38.9 / (c / 4.65); // the printed values are rounded, so carry the same rounding
      const t = (c * k) / $.rc;
      return { t, x: 10 * Math.sqrt(t / 4.65) };
    },
    cases: [kase('a steel that needs 38.9 K/s would sit at 10 mm; 40 is just nearer', { rc: 40 }, { x: 9.862, t: 4.522 })],
  }),

  problem({
    id: 'u3.28.double',
    title: 'Twice as deep',
    exam: 'u3',
    ch: '4.5',
    kind: 'conceptual',
    lab: 'jominy',
    src: 'Flux, written for the End quench lab',
    topics: ['hardenability'],
    principles: ['hardenability'],
    vars: { to: choice(['12', 'twice as far from the end'], ['3', 'half as far from the end']) },
    text: (T) => `One point on an end-quenched bar passes 700 °C at some cooling rate. Another point is ${T.to}. How does its rate at 700 °C compare?`,
    parts: [pick('f', 'its rate is', [
      ['quarter', 'a quarter', 'It takes four times as long to get there, for the same drop. That is the point twice as deep.'],
      ['half', 'half', 'That would be so if the time grew as x. It grows as x².'],
      ['double', 'double', 'The rate goes as 1/x², so halving the distance does more than double it.'],
      ['four', 'four times', 'Half the distance takes a quarter of the time. That is the nearer point.'],
    ], ($) => ($.to === '12' ? 'quarter' : 'four'))],
    level: 1,
    hints: ['Every point passes 700 °C at the same x/√t.', 'So the time goes as x². What does that do to the rate?'],
    steps: ($) => [$.to === '12' ? 'Four times the time for the same drop: a quarter of the rate.' : 'A quarter of the time for the same drop: four times the rate.'],
    sim: { scenario: 'end', setup(s, $) { s.xmm = Number($.to); }, read: (c) => { const k = c.rate / jominyClosed({ steel: 's1045', xmm: 6 }).rate; return { f: k < 0.4 ? 'quarter' : k < 1 ? 'half' : k < 3 ? 'double' : 'four' }; } },
    cases: [kase('from 6 to 12 mm', { to: '12' }, { f: 'quarter' })],
  }),

  problem({
    id: 'u3.29.shaft',
    title: 'Hardness inside a shaft',
    exam: 'u3',
    ch: '4.5',
    lab: 'jominy',
    src: 'Flux, written for the End quench lab',
    topics: ['hardenability', 'time-temperature'],
    principles: ['hardenability'],
    vars: { x: choice(['4', '243 K/s'], ['5', '156 K/s'], ['6', '108 K/s'], ['7', '79.4 K/s']) },
    text: (T) => String.raw`A point inside a 1045 shaft passes 700 °C at ${T.x}. Take the martensite share as $1/[1 + (150/r)^2]$, with $r$ the rate in K/s and the rest pearlite. Martensite is 58 HRC and pearlite 22 HRC, and the hardness is their average by share. What percent is martensite, and how hard is the point?`,
    parts: [
      num('f', ($) => 100 * jominyClosed({ steel: 's1045', xmm: Number($.x) }).f, '%', { label: 'martensite', traps: [[($) => 100 - 100 * jominyClosed({ steel: 's1045', xmm: Number($.x) }).f, 'That is the pearlite. A faster rate gives more martensite.'], [($) => 100 / (1 + 150 / jominyClosed({ steel: 's1045', xmm: Number($.x) }).rate), 'The ratio is squared.']] }),
      num('H', ($) => jominyClosed({ steel: 's1045', xmm: Number($.x) }).H, 'HRC', { label: 'hardness', traps: [[($) => 58 * jominyClosed({ steel: 's1045', xmm: Number($.x) }).f, 'The pearlite is not at zero hardness. Add its 22 HRC, by its share.']] }),
    ],
    level: 2,
    hints: ['Put the rate into the formula for the share.', 'Then average: share × 58 plus the rest × 22.'],
    steps: ($, sig) => { const c = jominyClosed({ steel: 's1045', xmm: Number($.x) }); return [String.raw`$f = 1/[1 + (150/${sig(c.rate)})^2] = ${sig(c.f)}$.`, String.raw`$H = ${sig(c.f)}\times 58 + ${sig(1 - c.f)}\times 22 = ${sig(c.H)}$ HRC.`]; },
    sim: { scenario: 'end', setup(s, $) { s.xmm = Number($.x); }, read: (c) => ({ f: 100 * c.f, H: c.H }) },
    cases: [kase('the notes’ point at 5 mm', { x: '5' }, { f: 51.8, H: 40.7 })],
  }),

  problem({
    id: 'u3.30.derive-time',
    title: 'Derive the time to 700 °C',
    exam: 'u3',
    ch: '4.5',
    topics: ['hardenability'],
    principles: ['hardenability'],
    vars: { x: range(4, 30, 2, 'mm', 1e-3) },
    derive: () => ({ a: BAR.alpha, u: U }),
    guided: false, // its example would hold the formula it asks for
    text: (T) => String.raw`In a long bar quenched at one end, $T = T_q + (T_i - T_q)\,\mathrm{erf}\,u$ with $u = x/(2\sqrt{a t})$. Every point passes 700 °C at the same value of $u$. Write the time $t$ as a formula in $x$, $a$ and $u$. Then evaluate it at $x$ = ${T.x} mm, with $a = 6\times10^{-6}$ m²/s and $u = 0.9465$.`,
    parts: [
      sym('f', 'x^2/(4*a*u^2)', { x: 'm', a: 'm^2/s', u: '' }, ($) => $.x ** 2 / (4 * $.a * $.u ** 2), { unit: 's', label: 't, as a formula' }),
      num('t', ($) => $.x ** 2 / (4 * $.a * $.u ** 2), 's', { label: 't', traps: [[($) => $.x ** 2 / (2 * $.a * $.u ** 2), 'Squaring 2 gives 4.'], [($) => $.x ** 2 / (4 * $.a * $.u), 'u is squared too.']] }),
    ],
    level: 3,
    hints: ['Square both sides of the formula for u.', 'Then solve for t.'],
    steps: ($, sig) => [String.raw`$u^2 = x^2/(4at)$, so $t = x^2/(4au^2)$.`, String.raw`$t = ${sig($.x ** 2 / (4 * $.a * $.u ** 2))}$ s.`],
    second: ($) => ({ t: jominyClosed({ steel: 's1045', xmm: $.x * 1000 }).t }),
    cases: [kase('10 mm', { x: 10 }, { t: 4.651 })],
  }),
];
