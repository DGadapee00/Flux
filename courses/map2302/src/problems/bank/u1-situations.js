/** Unit 1 practice in real situations: a draining tank, a building, a fishery and a parachute.
 * second() finds each number by another route: an integral, a direct simulation or a search. */
import { integrate } from '@flux/subjects/math/ode.js';
import { simpson } from '@flux/subjects/math/quadrature.js';
import { problem, range, choice, kase, lin, num, par } from '../kit.js';
import { citation } from '../../data/textbook.js';

const { PI, abs, acos, atan2, cos, exp, hypot, sin, sqrt } = Math;
const g = 9.81;
const base = (kind) => (spec) => problem({ exam: 'u1', kind, ...spec, src: citation(spec.topics[0]) });
const nc = base('numeric');
const cc = base('conceptual');
const part = (id, get, label, traps) => num(id, get, '', { label, tol: 0.004, abs: 1e-9, traps });
const pick = (id, label, opts, correct) => ({ id, kind: 'choice', label, multi: false, options: opts.map(([value, name, why]) => ({ value, label: name, why })), correct });
const check = (v, want) => kase('Flux check value: the closed form, checked by a second method', v, want, { note: 'Not from a source. The value is the derived formula, confirmed by an independent calculation.' });
/** Where a function that changes sign once on [lo, hi] is zero. */
const root = (f, lo, hi) => {
  const s = Math.sign(f(lo));
  for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (Math.sign(f(m)) === s) lo = m; else hi = m; }
  return (lo + hi) / 2;
};

/* 1.1: the hole is d mm across and the tank D m across. */
const drain = ($) => { const k = 0.65 * ($.d / 1000 / $.D) ** 2 * sqrt(2 * g), full = (2 * sqrt($.h0)) / k; return { k, full, half: full * (1 - sqrt(0.5)) }; };

/* 1.2: the depth 400 s later, run forward from a chosen start. */
const later = (h0) => integrate((t, h) => (h > 0 ? -0.0046 * sqrt(h) : 0), 0, h0, 400, 4000).end;

/* 1.4 */
const W = (2 * PI) / 24;
/** What a building with loss rate K does to a swing of 1: ∫ K e^(−Kτ) e^(−iωτ) dτ, as a size and an angle. */
const passed = (K) => {
  const re = simpson((t) => K * exp(-K * t) * cos(W * t), 0, 30 / K, 1e-7);
  const im = simpson((t) => K * exp(-K * t) * sin(W * t), 0, 30 / K, 1e-7);
  return { gain: hypot(re, im), angle: atan2(im, re) };
};

export default [
  nc({
    id: 'u1.drain-time', title: 'How long a tank takes to drain', topics: ['separation'], lab: 'slope-field', level: 2,
    vars: { D: range(0.8, 1.2, 0.2), d: range(30, 50, 10), h0: range(0.5, 2, 0.5), ask: choice(['empty', 'until it is empty'], ['half', 'until half the depth is left']) },
    derive: drain,
    text: (T, $) => `An upright tank ${T.D} m across holds water ${T.h0} m deep. A round hole ${T.d} mm across is opened in its base. Water leaves at √(2gh) when the depth is h, in a jet with 0.65 of the area of the hole. Use g=9.81 m/s². Choose the equation for the depth. Then find how long it takes ${$.ask === 'empty' ? 'to empty the tank' : 'until half the depth is left'}, in seconds.`,
    parts: [
      pick('eq', 'equation', [
        ['root', String.raw`$h'=-k\sqrt h$`, 'The jet slows as the square root of the depth, so the level does too.'],
        ['linear', String.raw`$h'=-kh$`, 'That needs a jet speed in proportion to the depth. Such a tank would never be empty.'],
        ['steady', String.raw`$h'=-k$`, 'That needs a pump. This jet weakens as the depth falls.'],
      ], () => 'root'),
      part('time', ($) => ($.ask === 'empty' ? $.full : $.half), (T, $) => ($.ask === 'empty' ? 'time to empty (s)' : 'time to half depth (s)'), [
        [($) => ($.ask === 'empty' ? 0.5 : 0.25) * $.full, 'That keeps the first rate the whole time. The jet weakens as the depth falls.'],
        [($) => 0.65 * ($.ask === 'empty' ? $.full : $.half), 'The jet is narrower than the hole. Its area is 0.65 of the hole’s.'],
        [($) => ($.ask === 'empty' ? 2 : 0.5) * $.full, ($) => ($.ask === 'empty' ? 'Integrating h^(−1/2) gives 2√h, once.' : 'The top half drains faster than the bottom half, so this is not half the time.')],
      ]),
    ],
    hints: ['Balance the volume: area of the tank times h′ is minus the flow in the jet.', 'The areas go as the squares of the diameters.', 'Separate: dh/√h=−k dt.'],
    steps: ($, f) => [
      String.raw`The tank loses what the jet carries: $h'=-0.65\left(\frac dD\right)^2\sqrt{2gh}=-k\sqrt h$ with $k=${f($.k)}$.`,
      String.raw`Separate and integrate: $2\sqrt h=2\sqrt{h_0}-kt$, so $t=\dfrac{2(\sqrt{h_0}-\sqrt h)}{k}$.`,
      $.ask === 'empty' ? String.raw`Empty is $h=0$: $t=2(${f(sqrt($.h0))})/${par(f($.k))}=${f($.full)}$ s.`
        : String.raw`Half the depth is $h=${f($.h0 / 2)}$ m: $t=2(${f(sqrt($.h0))}-${f(sqrt($.h0 / 2))})/${par(f($.k))}=${f($.half)}$ s.`,
    ],
    // Tank area over flow, summed over the depth. With h=w² the sum has no infinite end.
    second: ($) => ({ eq: 'root', time: simpson((w) => (2 * w * $.D ** 2) / (0.65 * ($.d / 1000) ** 2 * sqrt(2 * g * w * w)), $.ask === 'empty' ? 1e-9 : sqrt($.h0 / 2), sqrt($.h0), 1e-7) }),
    sim: { scenario: 'drain', setup(s, $) { Object.assign(s, { D: $.D, d: $.d / 1000, t0: 0, y0: $.h0, t: 0 }); }, read: (c, s, $) => ($.ask === 'empty' ? { time: c.empty } : {}) },
    cases: [check({ D: 1, d: 40, h0: 1, ask: 'empty' }, { eq: 'root', time: 434.16 })],
  }),

  cc({
    id: 'u1.empty-tank', title: 'What an empty tank tells you', topics: ['slope-field'], level: 2,
    vars: { found: choice(['empty', 'is empty'], ['some', 'has 0.4 m of water left']) },
    text: (T) => `A tank drains through a hole in its base, with h′=−k√h while it holds water. You look in and it ${T.found}. The hole has been open all morning and k is known. Can you work out how deep the water was 400 s ago?`,
    parts: [pick('past', 'answer', [
      ['one', 'Yes. Exactly one depth fits', 'Above h=0 the rate and its slope in h are continuous, so one solution passes through this depth.'],
      ['many', 'No. Many depths fit', 'At h=0 the rate is continuous but its slope in h is not. The tank may have run dry now, or long ago.'],
      ['none', 'No. No depth fits', 'Every tank that ran dry in the last 400 s leads here, and so does one that was empty already.'],
    ], ($) => ($.found === 'empty' ? 'many' : 'one'))],
    hints: ['Think of two tanks with different depths 400 s ago. Can they look the same now?', 'Check the slope of √h in h at the depth you found.'],
    steps: ($) => [$.found === 'empty'
      ? String.raw`Two tanks that ran dry at different times look the same now. At $h=0$ the slope $-k/(2\sqrt h)$ is unbounded, so the theorem does not promise one solution.`
      : String.raw`While there is water, $\sqrt h$ falls at the steady rate $k/2$. Run it back: $\sqrt{h}$ was larger by $200k$. One depth fits.`],
    second: ($) => ({ past: $.found === 'empty' ? (abs(later(0.2) - later(0.5)) < 1e-6 ? 'many' : 'one') : abs(later(2.4) - later(2.5)) > 1e-3 ? 'one' : 'many' }),
    cases: [check({ found: 'empty' }, { past: 'many' })],
  }),

  nc({
    id: 'u1.day-insulation', title: 'Insulate a store against the day', topics: ['complex-response'], lab: 'first-order-response', level: 3,
    vars: { B: range(6, 10, 2), S: range(1, 3, 1), ask: choice(['K', 'the largest K'], ['lag', 'the delay']) },
    derive: ($) => ({ tan: sqrt(($.B / $.S) ** 2 - 1), K: W / sqrt(($.B / $.S) ** 2 - 1), lag: acos($.S / $.B) / W }),
    text: (T, $) => `The air outside a wine store swings ${T.B} °C either side of its mean, once a day. The store follows T′=K(M−T), where M is the outdoor temperature. Inside, the swing must be no more than ${T.S} °C either side. ${$.ask === 'K' ? 'Find the largest K that will do, per hour.' : 'The store is built with the largest K that will do. How many hours after the hottest time outside is it hottest inside?'}`,
    parts: [part('value', ($) => ($.ask === 'K' ? $.K : $.lag), (T, $) => ($.ask === 'K' ? 'largest K (per hour)' : 'delay (h)'), [
      [($) => ($.ask === 'K' ? (W * $.S) / $.B : 6), ($) => ($.ask === 'K' ? 'That takes the gain as K/ω. The full gain is K/√(K²+ω²).' : 'A quarter of a day is the limit for perfect insulation. This store lets some of the swing in.')],
      [($) => ($.ask === 'K' ? W * $.tan : $.lag * W), ($) => ($.ask === 'K' ? 'That is upside down. A smaller K lets less of the swing in.' : 'That is the lag in radians. Divide by ω for hours.')],
    ])],
    hints: ['One cycle a day is ω=2π/24 per hour.', 'The gain is K/√(K²+ω²). It has to be the indoor swing over the outdoor swing.', 'The lag angle is atan(ω/K).'],
    steps: ($, f) => [
      String.raw`The daily input has $\omega=2\pi/24=${f(W)}$ per hour. The steady indoor swing is the outdoor one times $\dfrac{K}{\sqrt{K^2+\omega^2}}$.`,
      String.raw`Set the gain to $${f($.S)}/${f($.B)}$. Then $\sqrt{1+(\omega/K)^2}=${f($.B / $.S)}$, so $\omega/K=${f($.tan)}$.`,
      $.ask === 'K' ? String.raw`$K=${f(W)}/${f($.tan)}=${f($.K)}$ per hour.`
        : String.raw`The lag is $\operatorname{atan}(${f($.tan)})/${f(W)}=${f($.lag)}$ h.`,
    ],
    second: ($) => {
      const K = root((k) => $.B * passed(k).gain - $.S, 0.005, 2);
      return { value: $.ask === 'K' ? K : passed(K).angle / W };
    },
    sim: { scenario: 'day', setup(s, $) { Object.assign(s, { a: $.ask === 'K' ? 0.2 : $.K, B: $.B, t: 30 }); }, read: (c, s, $) => ($.ask === 'K' ? {} : { value: c.lag }) },
    cases: [check({ B: 10, S: 2, ask: 'K' }, { value: W / sqrt(24) })],
  }),

  nc({
    id: 'u1.fishery-quota', title: 'Set a quota a stock can stand', topics: ['phase-line'], lab: 'phase-line', level: 2,
    vars: { r: range(0.4, 1.2, 0.2), K: range(10, 40, 10), share: choice(['low', 'low'], ['mid', 'middle'], ['high', 'high']) },
    derive: ($) => { const s = { low: 0.6, mid: 0.5, high: 0.4 }[$.share]; return { s, most: ($.r * $.K) / 4, H: (Number((1 - s * s).toFixed(4)) * $.r * $.K) / 4, low: ($.K / 2) * (1 - s), high: ($.K / 2) * (1 + s) }; },
    text: (T, $) => `A fish stock y, in thousands of tonnes, grows by y′=${lin([$.r, `y(1−y/${T.K})`])}−H when the boats take H a year. Find the largest H for which some stock can hold steady. The quota is then set at H=${Number($.H.toPrecision(6))}. Find the stock below which the fishery runs out.`,
    parts: [
      part('most', ($) => $.most, 'largest H (thousand tonnes a year)', [
        [($) => ($.r * $.K) / 2, 'The stock grows fastest at K/2, where the crowding factor is ½ as well.'],
        [($) => $.r * $.K, 'That is r times a full sea. A full sea does not grow.'],
      ]),
      part('low', ($) => $.low, 'stock below which it runs out (thousand tonnes)', [
        [($) => $.high, 'That is the upper steady level. The stock returns to it from both sides.'],
        [($) => $.H / $.r, 'That leaves out crowding. Solve ry(1−y/K)=H in full.'],
        [($) => $.K / 2, 'K/2 is the edge only at the largest quota.'],
      ]),
    ],
    hints: ['Growth without fishing is a parabola in y. Where is its top?', 'With a quota, the steady levels solve ry(1−y/K)=H.', 'Look at the sign of y′ on each side of the two levels.'],
    steps: ($, f) => [
      String.raw`Growth $ry(1-y/K)$ is greatest at $y=K/2=${f($.K / 2)}$. There it is $rK/4=${f($.most)}$. A larger catch makes $y'<0$ everywhere.`,
      String.raw`With $H=${Number($.H.toPrecision(6))}$ the steady levels solve $y^2-${f($.K)}y+${Number((($.K * $.H) / $.r).toPrecision(6))}=0$. They are ${f($.low)} and ${f($.high)}.`,
      String.raw`Below the lower level $y'<0$, so the stock falls away from it. Above it the stock climbs to the upper level.`,
      String.raw`So $H_{\max}=${f($.most)}$, and the stock runs out if it starts below $y=${f($.low)}$.`,
    ],
    second: ($) => {
      const grow = (y) => $.r * y * (1 - y / $.K);
      let most = 0;
      for (let i = 0; i <= 4000; i++) most = Math.max(most, grow((i / 4000) * $.K));
      return { most, low: root((y) => grow(y) - $.H, 0, $.K / 2) };
    },
    sim: { scenario: 'harvest', setup(s, $) { Object.assign(s, { r: $.r, K: $.K, H: $.H, y0: 0.6 * $.K, t: 0 }); }, read: (c) => ({ most: c.critical, low: c.lower }) },
    cases: [check({ r: 1, K: 10, share: 'mid' }, { most: 2.5, low: 2.5 })],
  }),

  nc({
    id: 'u1.parachute', title: 'Choose a parachute and its opening', topics: ['first-order-models'], lab: 'skydiver', level: 3,
    vars: { m: range(60, 100, 20), v: range(5, 6.5, 0.5), u: range(45, 60, 5) },
    text: (T) => `A jumper and gear have a mass of ${T.m} kg. Drag is cv² and g=9.81 m/s². Find the c the parachute needs so that they land at ${T.v} m/s. Suppose it opens in no time while they fall at ${T.u} m/s. How many times their weight is the drag at that moment?`,
    parts: [
      part('c', ($) => ($.m * g) / $.v ** 2, 'drag constant c (kg/m)', [
        [($) => ($.m * g) / $.v, 'That is for drag in proportion to speed. Here mg=cv².'],
        [($) => $.m / $.v ** 2, 'Balance the weight mg, not the mass.'],
      ]),
      part('pull', ($) => ($.u / $.v) ** 2, 'drag at the opening, in weights', [
        [($) => $.u / $.v, 'Drag goes with the square of the speed.'],
        [($) => ($.u / $.v) ** 2 - 1, 'That is the net force. The question asks for the drag alone.'],
      ]),
    ],
    hints: ['They land at the terminal speed, where v′=0.', 'At the terminal speed the drag is one weight. How does it change with speed?'],
    steps: ($, f) => [
      String.raw`At the terminal speed $mg=cv^2$, so $c=\dfrac{${f($.m)}(9.81)}{${f($.v)}^2}=${f(($.m * g) / $.v ** 2)}$ kg/m.`,
      String.raw`At ${f($.v)} m/s the drag is one weight, and it goes with the square of the speed. At ${f($.u)} m/s it is $(${f($.u)}/${f($.v)})^2$ weights.`,
      String.raw`So $c=${f(($.m * g) / $.v ** 2)}$ kg/m and the pull is $\left(\frac{${f($.u)}}{${f($.v)}}\right)^2=${f(($.u / $.v) ** 2)}$ weights. A person cannot stand that, so a canopy is made to fill over seconds.`,
    ],
    second: ($) => {
      // The c whose fall settles at v, found by running the fall. Then the pull from the first loss of speed.
      const fall = (c, from, t, n) => integrate((s, v) => g - (c * v * v) / $.m, 0, from, t, n).end;
      const c = root((k) => fall(k, 10, 12, 1500) - $.v, 5, 80);
      return { c, pull: 1 + ($.u - fall(c, $.u, 1e-6, 1)) / 1e-6 / g };
    },
    sim: { scenario: 'sudden', setup(s, $) { Object.assign(s, { m: $.m, t: 0 }); }, read: () => ({}) },
    cases: [check({ m: 80, v: 6, u: 54 }, { c: 21.8, pull: 81 })],
  }),
];
