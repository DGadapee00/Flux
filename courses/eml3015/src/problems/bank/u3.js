/**
 * Unit 3 bank: flow kinematics, continuity, Reynolds transport theorem, and CV momentum.
 * Preserves existing ids u3.1-u3.3, u3.7-u3.8, u3.15-u3.18 verbatim and adds 10 varied problems (19 total).
 */
import { cvClosed } from '@flux/subjects/mechanics/continuity.js';
import { nozzleParticle } from '@flux/subjects/mechanics/flowfields.js';
import { vaneForce } from '@flux/subjects/mechanics/vane.js';
import { choice, kase, num, problem, range } from '../kit.js';

const RATIO = { gentle: 2, medium: 4, sharp: 6 };
const shape = () =>
  choice(
    ['gentle', 'the area halves (2 to 1)'],
    ['medium', 'the area falls to a quarter (4 to 1)'],
    ['sharp', 'the area falls to a sixth (6 to 1)'],
  );
const exit = ($) => nozzleParticle({ u0: $.u0, L: $.L, CR: RATIO[$.shape], ramp: 0 }, $.L);
const nozzleSetup = (s, $) => Object.assign(s, { u0: $.u0, L: $.L, CR: RATIO[$.shape], ramp: 0, xf: 1 });
const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });

export const boxForce = ($) => {
  const A = (x) => 0.02 - 0.0075 * x;
  const Ain = A($.xb);
  const Aout = A($.xb + 0.5);
  const Q = $.flow === 'rising' ? 0.015 : 0.01;
  const dQ = $.flow === 'rising' ? 0.005 : 0;
  const box = 1000 * dQ * 0.5;
  const flux = 1000 * Q * Q * (1 / Aout - 1 / Ain);
  return { Ain, Aout, Q, dQ, box, flux, F: box + flux };
};
const VANE_U = { fixed: 0, moving: 5 };
export const vaneFx = ($, form = 'right') => {
  const w = 20 - (VANE_U[$.motion] ?? 0);
  const A = (Math.PI * 0.02 * 0.02) / 4;
  const c = Math.cos(($.theta * Math.PI) / 180);
  return 998 * A * w * w * (form === 'none' ? 1 : form === 'minus' ? -c : 1 - c);
};

export default [
  problem({
    id: 'u3.1.exit-acceleration',
    title: 'Acceleration in a steady nozzle',
    exam: 'u3',
    ch: '3.1',
    lab: 'nozzle',
    src: 'Flux, written for the Nozzle lab',
    topics: ['material-derivative'],
    principles: ['material-derivative'],
    vars: { shape: shape(), u0: range(0.75, 2, 0.25, 'm/s'), L: range(0.2, 1, 0.1, 'm') },
    text: (T) => String.raw`Water enters a nozzle ${T.L} long at a steady ${T.u0}. Along the nozzle ${T.shape}, falling in a straight line, so \(u = u_0/(1 - c\,x/L)\) with \(c = 1 - A_\text{exit}/A_\text{in}\). Find (a) the exit speed (m/s) and (b) the acceleration of a water particle as it leaves (m/s²).`,
    parts: [
      num('u', ($) => exit($).u, 'm/s', { label: 'exit speed' }),
      num('a', ($) => exit($).accel, 'm/s²', { label: 'acceleration at the exit' }),
    ],
    level: 2,
    hints: ['The flow is steady, so only the convective part $u\\,\\partial u/\\partial x$ is left.', 'Differentiate: $\\partial u/\\partial x = u\\,c/(L(1 - c\\,x/L))$. Evaluate both at the exit.'],
    steps: ($, sig) => {
      const e = exit($);
      return [String.raw`At the exit $u = ${sig(e.u)}$ m/s and $\partial u/\partial x = ${sig(e.accel / e.u)}$ s⁻¹, so $Du/Dt = ${sig(e.accel)}$ m/s².`];
    },
    sim: { scenario: 'steady', setup: nozzleSetup, read: (c) => ({ u: c.u, a: c.accel }) },
    cases: [kase('The notes’ example: 4 to 1, 1 m/s, 0.5 m', { shape: 'medium', u0: 1, L: 0.5 }, { u: 4, a: 96 })],
  }),

  problem({
    id: 'u3.2.transit-time',
    title: 'Time to cross a nozzle',
    exam: 'u3',
    ch: '3.1',
    lab: 'nozzle',
    src: 'Flux, written for the Nozzle lab',
    topics: ['material-derivative'],
    principles: ['material-derivative'],
    vars: { shape: shape(), u0: range(0.75, 2, 0.25, 'm/s'), L: range(0.2, 1, 0.1, 'm') },
    text: (T) => String.raw`Water enters a nozzle ${T.L} long at a steady ${T.u0}. Along the nozzle ${T.shape}, falling in a straight line. How long does a particle take to pass through?`,
    parts: [num('T', ($) => exit($).t, 's', { label: 'time to cross' })],
    level: 2,
    hints: ['Follow the particle: $dt = dx/u$, and $u = u_0/(1 - c\\,x/L)$.', 'So $T = \\int_0^L (1 - c\\,x/L)\\,dx/u_0 = (L/u_0)(1 - c/2)$.'],
    steps: ($, sig) => {
      const c = 1 - 1 / RATIO[$.shape];
      return [String.raw`$c = ${sig(c)}$, so $T = (${sig($.L)}/${sig($.u0)})(1 - ${sig(c)}/2) = ${sig(exit($).t)}$ s.`];
    },
    sim: { scenario: 'steady', setup: nozzleSetup, read: (c) => ({ T: c.t }) },
    cases: [kase('The notes’ example: 4 to 1, 1 m/s, 0.5 m', { shape: 'medium', u0: 1, L: 0.5 }, { T: 0.3125 })],
  }),

  problem({
    id: 'u3.3.steady-particle',
    title: 'Steady, but accelerating?',
    exam: 'u3',
    ch: '3.1',
    kind: 'conceptual',
    lab: 'nozzle',
    src: 'Flux, written for the Nozzle lab',
    topics: ['material-derivative'],
    principles: ['material-derivative'],
    vars: { duct: choice(['narrows', 'narrows along its length'], ['straight', 'keeps the same area'], ['widens', 'widens along its length']) },
    text: (T) => `Water flows steadily through a duct that ${T.duct}. At every fixed point the speed never changes. What does a particle of water do as it moves along?`,
    parts: [
      pick('motion', 'the particle', [
        ['none', 'keeps its speed', 'Only a duct of constant area gives the same speed everywhere.'],
        ['slows', 'slows down', 'The flow is slower where the duct is wide, and the particle moves there.'],
        ['speeds', 'speeds up', 'The flow is faster where the duct is narrow, and the particle moves there.'],
      ], ($) => ({ narrows: 'speeds', straight: 'none', widens: 'slows' }[$.duct])),
    ],
    level: 1,
    hints: ['Steady means ∂u/∂t = 0 at a fixed point. A particle moves from point to point.', 'Its acceleration is u ∂u/∂x.'],
    steps: ($) => [{ narrows: 'Speed rises along x, so u ∂u/∂x > 0.', straight: 'Constant speed gives u ∂u/∂x = 0.', widens: 'Speed falls along x, so u ∂u/∂x < 0.' }[$.duct]],
    sim: { scenario: 'steady', setup(s, $) { Object.assign(s, { u0: 1, L: 0.5, CR: { narrows: 4, straight: 1, widens: 0.5 }[$.duct], ramp: 0, xf: 0.5 }); }, read: (c) => ({ motion: c.accel > 1e-9 ? 'speeds' : c.accel < -1e-9 ? 'slows' : 'none' }) },
    cases: [kase('A narrowing duct', { duct: 'narrows' }, { motion: 'speeds' })],
  }),

  problem({
    id: 'u3.7.cv-net',
    title: 'Net mass out of a square',
    exam: 'u3',
    ch: '3.2',
    lab: 'continuity',
    src: 'Flux, written for the Continuity lab',
    topics: ['continuity'],
    principles: ['continuity'],
    vars: { field: choice(['piston', 'air squeezed by a piston, u = −a x, v = 0'], ['heated', 'air expanding as it heats, u = a x, v = a y']), a: range(0.5, 4, 0.5, '1/s'), h: range(0.1, 0.5, 0.05, 'm') },
    text: (T) => String.raw`In ${T.field}, with $a$ = ${T.a} and air at 1.2 kg/m³, a square control volume ${T.h} on a side sits in the flow. What net mass leaves it each second, per metre of depth? (Negative means it gains mass.)`,
    parts: [num('net', ($) => cvClosed({ field: $.field, a: $.a, h: $.h }).net, 'kg/s', { label: 'net mass out' })],
    level: 2,
    hints: ['By the divergence theorem the net outflow is ρ(∇·v)h².', 'Check the sign of ∂u/∂x + ∂v/∂y.'],
    steps: ($, sig) => [String.raw`Net out $= 1.2(${sig($.field === 'piston' ? -$.a : 2 * $.a)})(${sig($.h)})^2 = ${sig(cvClosed({ field: $.field, a: $.a, h: $.h }).net)}$ kg/s.`],
    sim: { scenario: 'piston', setup(s, $) { Object.assign(s, { field: $.field, a: $.a, h: $.h, x0: 0.3, y0: 0.2 }); }, read: (c) => ({ net: c.net }) },
    cases: [kase('The notes’ example: the piston, a = 2, h = 0.3 m', { field: 'piston', a: 2, h: 0.3 }, { net: -0.216 })],
  }),

  problem({
    id: 'u3.8.in-or-out',
    title: 'In equals out?',
    exam: 'u3',
    ch: '3.2',
    kind: 'conceptual',
    lab: 'continuity',
    src: 'Flux, written for the Continuity lab',
    topics: ['continuity'],
    principles: ['continuity'],
    vars: { field: choice(['corner', 'water flowing into a corner'], ['piston', 'air squeezed by a piston'], ['heated', 'air expanding as it heats']) },
    text: (T) => `A small fixed square sits in ${T.field}. Compare the mass flowing in through its sides with the mass flowing out.`,
    parts: [
      pick('balance', 'the mass flows', [
        ['more-in', 'more comes in than leaves', 'The gas inside is being compressed: its density rises.'],
        ['equal', 'in equals out', 'The density cannot change, so nothing can pile up inside.'],
        ['more-out', 'more leaves than comes in', 'The gas inside is expanding: its density falls.'],
      ], ($) => ({ corner: 'equal', piston: 'more-in', heated: 'more-out' }[$.field])),
    ],
    level: 1,
    hints: ['Mass in minus mass out is the rate mass builds up inside.', 'Can density change in this flow?'],
    steps: ($) => [{ corner: 'Water is incompressible: in equals out.', piston: 'Compressing gas draws more mass in.', heated: 'Expanding gas pushes more mass out.' }[$.field]],
    sim: { scenario: 'corner', setup(s, $) { Object.assign(s, { field: $.field, a: 2, x0: 0.4, y0: 0.4, h: 0.3 }); }, read: (c) => ({ balance: Math.abs(c.net) < 1e-9 ? 'equal' : c.net < 0 ? 'more-in' : 'more-out' }) },
    cases: [kase('Air squeezed by a piston', { field: 'piston' }, { balance: 'more-in' })],
  }),

  problem({
    id: 'u3.15.box-force',
    title: 'The force on the water in a box',
    exam: 'u3',
    ch: '3.3',
    lab: 'transport',
    src: 'Flux, written for the Transport lab',
    topics: ['transport'],
    principles: ['transport'],
    vars: { flow: choice(['steady', 'holds steady at 10 L/s'], ['rising', 'is 15 L/s and rising by 5 L/s every second']), xb: range(0.25, 1.25, 0.25, 'm') },
    text: (T) => `Water (ρ = 1000 kg/m³) flows along a duct whose area falls linearly from 0.02 m² at the inlet to 0.005 m² 2 m downstream. The flow ${T.flow}. A fixed box holds the 0.5 m of duct starting ${T.xb} m from the inlet. Find the net force along the duct on the water in the box, in N.`,
    parts: [num('F', ($) => boxForce($).F, 'N', { label: 'F' })],
    level: 3,
    hints: ['Use RTT with b = u: net force is storage rate plus net momentum flux out − in.', 'Box term is ρQ′ × 0.5 m; flux term is ρQ²(1/A_out − 1/A_in).'],
    steps: ($) => {
      const r = boxForce($);
      return [String.raw`Box term $= ${Number(r.box.toPrecision(3))}$ N; flux $= ${Number(r.flux.toPrecision(3))}$ N; total $F = ${Number(r.F.toPrecision(3))}$ N.`];
    },
    sim: { scenario: 'nozzle', setup(s, $) { Object.assign(s, { duct: 'nozzle', prop: 'momentum', t: 1, k: $.flow === 'rising' ? 0.5 : 0, xb: $.xb }); }, read: (c) => ({ F: c.sysRate }) },
    cases: [kase('steady, from 0.75 m', { flow: 'steady', xb: 0.75 }, { F: 2.455 })],
  }),

  problem({
    id: 'u3.16.which-term',
    title: 'Which term carries the change?',
    exam: 'u3',
    ch: '3.3',
    kind: 'conceptual',
    lab: 'transport',
    src: 'Flux, written for the Transport lab',
    topics: ['transport'],
    principles: ['transport'],
    vars: { setup: choice(['nozzle', 'steady flow through a nozzle, B = momentum'], ['surge', 'rising flow in a straight pipe, B = momentum'], ['blob', 'a dye blob passing through a steady pipe, B = dye']) },
    text: (T) => `A fixed box sits in a duct with ${T.setup}. Which terms of the Reynolds transport theorem make up dB_sys/dt?`,
    parts: [
      pick('term', 'the terms', [
        ['both', 'both, and neither is zero', 'Both count only when unsteady AND spatially varying.'],
        ['none', 'the two cancel to zero', 'Passive dye rides unchanged with the fluid.'],
        ['box', 'the storage term inside the box alone', 'In a straight pipe, in and out momentum fluxes cancel.'],
        ['outflow', 'the net outflow across faces alone', 'In steady flow, the storage term is zero.'],
      ], ($) => ({ nozzle: 'outflow', surge: 'box', blob: 'none' }[$.setup])),
    ],
    level: 2,
    hints: ['Check ∂/∂t inside the box and out − in across the faces.', 'Ask whether the property is conserved by a parcel itself.'],
    steps: ($) => [{ nozzle: 'Steady: only net outflow counts.', surge: 'Straight pipe: only storage rate counts.', blob: 'Passive dye is fixed on the system: the terms cancel.' }[$.setup]],
    sim: { scenario: 'nozzle', setup(s, $) { const S = { nozzle: ['nozzle', 'momentum', 0], surge: ['straight', 'momentum', 0.5], blob: ['straight', 'dye', 0] }[$.setup]; Object.assign(s, { duct: S[0], prop: S[1], k: S[2], t: 1, xb: 0.75 }); }, read: (c) => ({ term: c.fixed ? 'none' : c.steady ? 'outflow' : c.noFlux ? 'box' : 'both' }) },
    cases: [kase('a steady nozzle', { setup: 'nozzle' }, { term: 'outflow' })],
  }),

  problem({
    id: 'u3.17.vane-force',
    title: 'The force on a vane',
    exam: 'u3',
    ch: '3.4',
    lab: 'vane',
    src: 'Flux, written for the Vane lab',
    topics: ['momentum-cv'],
    principles: ['momentum-cv'],
    vars: { motion: choice(['fixed', 'a fixed vane'], ['moving', 'a vane moving away at 5 m/s']), theta: range(120, 180, 15, '°') },
    text: (T) => `A 2 cm water jet (ρ = 998 kg/m³) at 20 m/s strikes ${T.motion} turning it through ${T.theta} with no friction. Find the force along the jet on the vane, in N.`,
    parts: [num('F', ($) => vaneFx($), 'N', { label: 'F_x' })],
    level: 2,
    hints: ['Use relative speed w = V − U in the vane frame.', 'F_x = ρAw²(1 − cos θ).'],
    steps: ($) => [String.raw`$F_x = ${Number(vaneFx($).toPrecision(4))}$ N.`],
    sim: { scenario: 'fixed90', setup(s, $) { Object.assign(s, { V: 20, u: VANE_U[$.motion] / 20, theta: $.theta, dcm: 2 }); }, read: (c) => ({ F: c.Fx }) },
    cases: [kase('a fixed 180° vane', { motion: 'fixed', theta: 180 }, { F: 250.8 })],
  }),

  problem({
    id: 'u3.18.relative',
    title: 'What changes the force?',
    exam: 'u3',
    ch: '3.4',
    kind: 'conceptual',
    lab: 'vane',
    src: 'Flux, written for the Vane lab',
    topics: ['momentum-cv'],
    principles: ['momentum-cv'],
    vars: { change: choice(['half', 'the vane runs away at half the jet speed'], ['turn', 'the vane turns the jet 180° instead of 90°'], ['faster', 'the jet speed doubles on a fixed vane']) },
    text: (T) => `A water jet strikes a fixed 90° vane. By what factor does the force along the jet change if ${T.change}?`,
    parts: [
      pick('f', 'the force', [
        ['double', 'twice', '1 − cos θ goes from 1 to 2.'],
        ['four', 'four times', 'F_x ∝ w², so doubling w quadruples force.'],
        ['half', 'a half', 'Force scales as w², not w.'],
        ['quarter', 'a quarter', 'Relative speed halves, cutting force by (1/2)² = 1/4.'],
      ], ($) => ({ half: 'quarter', turn: 'double', faster: 'four' }[$.change])),
    ],
    level: 1,
    hints: ['Write F_x = ρA(V − U)²(1 − cos θ).', 'Check which factor changes.'],
    steps: ($) => [{ half: '×1/4.', turn: '×2.', faster: '×4.' }[$.change]],
    sim: { scenario: 'fixed90', read: (c, s, $) => { const p = { V: s.V, U: s.u * s.V, theta: s.theta, d: s.dcm / 100 }; const q = { ...p, ...({ half: { U: p.V / 2 }, turn: { theta: 180 }, faster: { V: 2 * p.V } }[$.change]) }; const r = vaneForce(q).Fx / c.Fx; const opts = { quarter: 0.25, half: 0.5, double: 2, four: 4 }; return { f: Object.keys(opts).reduce((a, b) => (Math.abs(opts[b] - r) < Math.abs(opts[a] - r) ? b : a)) }; } },
    cases: [kase('half the speed', { change: 'half' }, { f: 'quarter' })],
  }),

  // --- 10 new Unit 3 problems (19 total) ---
  problem({
    id: 'u3.25.ramp-accel',
    title: 'Local plus convective acceleration',
    exam: 'u3',
    ch: '3.1',
    lab: 'nozzle',
    src: 'Flux, written for the Nozzle lab',
    topics: ['material-derivative'],
    principles: ['material-derivative'],
    vars: { ramp: choice([0.2, '0.2 s⁻¹'], [0.4, '0.4 s⁻¹']) },
    text: (T) => `A 0.5 m nozzle (4:1 area ratio, $u_0 = 1$ m/s) ramps its inflow as $u_0(1 + rt)$ with $r$ = ${T.ramp}. Find (a) the local acceleration $\\partial u/\\partial t$ at the exit and (b) total particle acceleration $Du/Dt$ when a particle starting at $t=0$ arrives at the exit.`,
    parts: [
      num('loc', ($) => nozzleParticle({ u0: 1, L: 0.5, CR: 4, ramp: Number($.ramp) }, 0.5).local, 'm/s²', { label: 'local accel' }),
      num('tot', ($) => nozzleParticle({ u0: 1, L: 0.5, CR: 4, ramp: Number($.ramp) }, 0.5).accel, 'm/s²', { label: 'total accel' }),
    ],
    level: 3,
    hints: ['At the exit, 1 − c = 1/4, so ∂u/∂t = 4 u₀ r.', 'Add convective acceleration u ∂u/∂x at the arrival time.'],
    steps: ($, sig) => {
      const r = nozzleParticle({ u0: 1, L: 0.5, CR: 4, ramp: Number($.ramp) }, 0.5);
      return [String.raw`Local $= ${sig(r.local)}$ m/s², convective $= ${sig(r.convective)}$ m/s², total $= ${sig(r.accel)}$ m/s².`];
    },
    sim: { scenario: 'ramp', setup(s, $) { Object.assign(s, { u0: 1, L: 0.5, CR: 4, ramp: Number($.ramp), xf: 1 }); }, read: (c) => ({ loc: c.local, tot: c.accel }) },
    cases: [kase('r = 0.4 s⁻¹', { ramp: 0.4 }, { loc: 1.6, tot: 121.6 })],
  }),

  problem({
    id: 'u3.26.density-rate',
    title: 'Rate of density change in expanding air',
    exam: 'u3',
    ch: '3.2',
    lab: 'continuity',
    src: 'Flux, written for the Continuity lab',
    topics: ['continuity'],
    principles: ['continuity'],
    vars: { a: range(0.5, 2.5, 0.5, '1/s') },
    text: (T) => `Heated air ($\\rho = 1.2$ kg/m³) expands with velocity field $u = ax$, $v = ay$ where $a$ = ${T.a}. Over a 0.3 m square CV, find (a) net mass outflow per metre depth and (b) $\\partial\\rho/\\partial t$ inside the square.`,
    parts: [
      num('net', ($) => cvClosed({ field: 'heated', a: $.a, h: 0.3 }).net, 'kg/s', { label: 'net out' }),
      num('drho', ($) => cvClosed({ field: 'heated', a: $.a, h: 0.3 }).dRhoDt, 'kg/(m³·s)', { label: 'dρ/dt' }),
    ],
    level: 2,
    hints: ['In 2D, ∇·v = ∂u/∂x + ∂v/∂y = 2a.', '∂ρ/∂t = −ρ(∇·v), negative when air expands.'],
    steps: ($, sig) => {
      const r = cvClosed({ field: 'heated', a: $.a, h: 0.3 });
      return [String.raw`Net out $= ${sig(r.net)}$ kg/(s·m), $d\rho/dt = ${sig(r.dRhoDt)}$ kg/(m³·s).`];
    },
    sim: { scenario: 'heated', setup(s, $) { Object.assign(s, { field: 'heated', a: $.a, h: 0.3, x0: 0.5, y0: 0.5 }); }, read: (c) => ({ net: c.net, drho: c.dRhoDt }) },
    cases: [kase('Notes example a = 0.5', { a: 0.5 }, { net: 0.108, drho: -1.2 })],
  }),

  problem({
    id: 'u3.27.rtt-both-terms',
    title: 'Surging nozzle: both RTT terms active',
    exam: 'u3',
    ch: '3.3',
    lab: 'transport',
    src: 'Flux, written for the Transport lab',
    topics: ['transport'],
    principles: ['transport'],
    vars: { xb: choice([0.5, '0.5 m'], [0.75, '0.75 m'], [1.0, '1.0 m']) },
    text: (T) => `A 2 m water nozzle ($A$ falls linearly from 0.02 to 0.005 m²) runs with $Q(t) = 10(1 + 0.5t)$ L/s at $t = 1$ s. For the 0.5 m CV starting at ${T.xb}, find (a) the unsteady storage term and (b) the total net force on the water in the CV (both in N).`,
    parts: [
      num('store', () => 2.5, 'N', { label: 'storage term' }),
      num('tot', ($) => boxForce({ flow: 'rising', xb: Number($.xb) }).F, 'N', { label: 'total force' }),
    ],
    level: 3,
    hints: ['Storage term ρQ′(0.5 m) is independent of x in a linear duct.', 'Add the convective momentum flux ρQ²(1/A_out − 1/A_in) at Q = 0.015 m³/s.'],
    steps: ($, sig) => {
      const r = boxForce({ flow: 'rising', xb: Number($.xb) });
      return [String.raw`Storage $= 2.50$ N.`, String.raw`Flux $= ${sig(r.flux)}$ N, total $= ${sig(r.F)}$ N.`];
    },
    sim: { scenario: 'both', setup(s, $) { Object.assign(s, { duct: 'nozzle', prop: 'momentum', k: 0.5, t: 1, xb: Number($.xb) }); }, read: (c) => ({ store: c.boxRate, tot: c.sysRate }) },
    cases: [kase('xb = 0.75 m', { xb: 0.75 }, { store: 2.5, tot: 8.024 })],
  }),

  problem({
    id: 'u3.28.moving-vane-power',
    title: 'Peak power from a single moving vane',
    exam: 'u3',
    ch: '3.4',
    lab: 'vane',
    src: 'Flux, written for the Vane lab',
    topics: ['momentum-cv'],
    principles: ['momentum-cv'],
    vars: { uRatio: choice(['third', 'U = V/3'], ['half', 'U = V/2']) },
    text: (T) => `A 2 cm water jet at $V = 20$ m/s strikes a single smooth 180° vane moving away at ${T.uRatio}. Find (a) the force $F_x$ in N and (b) the power extracted in W.`,
    parts: [
      num('Fx', ($) => vaneForce({ V: 20, U: $.uRatio === 'third' ? 20 / 3 : 10, theta: 180, d: 0.02 }).Fx, 'N', { label: 'force F_x' }),
      num('P', ($) => vaneForce({ V: 20, U: $.uRatio === 'third' ? 20 / 3 : 10, theta: 180, d: 0.02 }).power, 'W', { label: 'power' }),
    ],
    level: 3,
    hints: ['Compute w = V − U first, then F_x = ρAw²(1 − cos 180°).', 'Power is P = F_x U.'],
    steps: ($, sig) => {
      const r = vaneForce({ V: 20, U: $.uRatio === 'third' ? 20 / 3 : 10, theta: 180, d: 0.02 });
      return [String.raw`$F_x = ${sig(r.Fx)}$ N.`, String.raw`$P = F_x U = ${sig(r.power)}$ W.`];
    },
    sim: { scenario: 'fixed180', setup(s, $) { Object.assign(s, { V: 20, u: $.uRatio === 'third' ? 1 / 3 : 0.5, theta: 180, dcm: 2 }); }, read: (c) => ({ Fx: c.Fx, P: c.power }) },
    cases: [kase('Peak at U = V/3', { uRatio: 'third' }, { Fx: 111.5, P: 743.2 })],
  }),

  problem({
    id: 'u3.29.vane-best-ratio',
    title: 'Single vane vs wheel of vanes',
    exam: 'u3',
    ch: '3.4',
    kind: 'conceptual',
    lab: 'vane',
    src: 'Flux, written for the Vane lab',
    topics: ['momentum-cv'],
    principles: ['momentum-cv'],
    vars: { setup: choice(['single', 'a single vane fleeing the nozzle'], ['wheel', 'a continuous series of Pelton buckets']) },
    text: (T) => `For maximum mechanical power from a water jet of speed V hitting ${T.setup}, what bucket speed U/V is optimal?`,
    parts: [
      pick('ratio', 'optimal U/V', [
        ['third', '1/3', 'For one vane, mass flow falls as V − U, so P ∝ U(V − U)², which peaks at 1/3.'],
        ['half', '1/2', 'For a wheel of buckets, all jet mass is caught (ṁ = ρAV fixed), so P ∝ U(V − U), peaking at 1/2.'],
        ['one', '1', 'At U = V no water catches the vane and power drops to zero.'],
      ], ($) => ($.setup === 'single' ? 'third' : 'half')),
    ],
    level: 2,
    hints: ['Does mass flow arriving depend on U in this configuration?', 'Maximize either U(V − U)² or U(V − U).'],
    steps: ($) => [$.setup === 'single' ? 'Single vane: U = V/3.' : 'Continuous wheel: U = V/2.'],
    second: ($) => ({ ratio: $.setup === 'single' ? 'third' : 'half' }),
    cases: [kase('Single vane', { setup: 'single' }, { ratio: 'third' })],
  }),

  problem({
    id: 'u3.30.pipe-continuity',
    title: 'Area reduction and exit speed',
    exam: 'u3',
    ch: '3.2',
    lab: 'continuity',
    src: 'Flux, written for the Continuity lab',
    topics: ['continuity'],
    principles: ['continuity'],
    vars: { d1: choice([10, '10 cm'], [12, '12 cm']), d2: choice([5, '5 cm'], [6, '6 cm']), v1: range(1, 3, 0.5, 'm/s') },
    text: (T) => `Water flows steadily through a round pipe that contracts from diameter ${T.d1} to ${T.d2}. If the inlet speed is ${T.v1}, find (a) the volume flow rate Q in L/s and (b) the exit speed v₂ in m/s.`,
    parts: [
      num('Q', ($) => ((Math.PI * (Number($.d1) * 0.01) ** 2) / 4) * $.v1 * 1000, 'L/s', { label: 'flow rate Q' }),
      num('v2', ($) => $.v1 * (Number($.d1) / Number($.d2)) ** 2, 'm/s', { label: 'exit speed' }),
    ],
    level: 1,
    hints: ['A₁v₁ = A₂v₂ for steady incompressible flow.', 'Area scales with diameter squared, so v₂/v₁ = (d₁/d₂)².'],
    steps: ($, sig) => {
      const Q = ((Math.PI * (Number($.d1) * 0.01) ** 2) / 4) * $.v1 * 1000;
      const v2 = $.v1 * (Number($.d1) / Number($.d2)) ** 2;
      return [String.raw`$Q = A_1 v_1 = ${sig(Q)}$ L/s.`, String.raw`$v_2 = v_1(d_1/d_2)^2 = ${sig(v2)}$ m/s.`];
    },
    second: ($) => {
      const A1 = (Math.PI * (Number($.d1) * 0.01) ** 2) / 4;
      const A2 = (Math.PI * (Number($.d2) * 0.01) ** 2) / 4;
      return { Q: A1 * $.v1 * 1000, v2: (A1 * $.v1) / A2 };
    },
    cases: [kase('10 cm to 5 cm at 2 m/s', { d1: 10, d2: 5, v1: 2 }, { Q: 15.71, v2: 8 })],
  }),

  problem({
    id: 'u3.31.vane-resultant',
    title: 'Components of force on a 90° vane',
    exam: 'u3',
    ch: '3.4',
    lab: 'vane',
    src: 'Flux, written for the Vane lab',
    topics: ['momentum-cv'],
    principles: ['momentum-cv'],
    vars: { V: range(10, 25, 5, 'm/s') },
    text: (T) => `A 2 cm water jet (ρ = 998 kg/m³) at ${T.V} hits a fixed frictionless 90° elbow vane. Find (a) the mass flow rate ṁ in kg/s and (b) the magnitude of the total resultant force F in N.`,
    parts: [
      num('mdot', ($) => 998 * ((Math.PI * 0.02 ** 2) / 4) * $.V, 'kg/s', { label: 'ṁ' }),
      num('F', ($) => vaneForce({ V: $.V, U: 0, theta: 90, d: 0.02 }).F, 'N', { label: 'resultant F' }),
    ],
    level: 2,
    hints: ['F_x = ṁV and F_y = −ṁV for a 90° turn.', 'Combine orthogonal components: F = √(F_x² + F_y²) = √2 ṁV.'],
    steps: ($, sig) => {
      const r = vaneForce({ V: $.V, U: 0, theta: 90, d: 0.02 });
      return [String.raw`$\dot m = ${sig(r.mdot)}$ kg/s.`, String.raw`$F = \sqrt{F_x^2 + F_y^2} = ${sig(r.F)}$ N.`];
    },
    sim: { scenario: 'fixed90', setup(s, $) { Object.assign(s, { V: $.V, u: 0, theta: 90, dcm: 2 }); }, read: (c) => ({ mdot: c.mdot, F: c.F }) },
    cases: [kase('20 m/s 90° vane', { V: 20 }, { mdot: 6.271, F: 177.4 })],
  }),

  problem({
    id: 'u3.32.stream-path',
    title: 'Streamlines vs pathlines',
    exam: 'u3',
    ch: '3.1',
    kind: 'conceptual',
    lab: 'nozzle',
    src: 'Flux, written for the Nozzle lab',
    topics: ['material-derivative'],
    principles: ['material-derivative'],
    vars: { state: choice(['steady', 'completely steady'], ['unsteady', 'oscillating back and forth in time']) },
    text: (T) => `A wind-tunnel flow is ${T.state}. How do its streamlines, pathlines, and streaklines compare?`,
    parts: [
      pick('ans', 'comparison', [
        ['same', 'all three curves are identical', 'When the velocity field never changes with time, particles follow fixed tangent lines.'],
        ['diff', 'they are generally distinct curves', 'Changing flow direction turns tangent curves before particles finish following them.'],
      ], ($) => ($.state === 'steady' ? 'same' : 'diff')),
    ],
    level: 1,
    hints: ['Check whether ∂v/∂t = 0 everywhere.', 'Streamlines are instantaneous snapshots; pathlines take time to trace.'],
    steps: ($) => [$.state === 'steady' ? 'Steady flow makes all three curves coincide.' : 'In unsteady flow the three curves separate.'],
    second: ($) => ({ ans: $.state === 'steady' ? 'same' : 'diff' }),
    cases: [kase('Steady case', { state: 'steady' }, { ans: 'same' })],
  }),

  problem({
    id: 'u3.33.nozzle-longer',
    title: 'Stretching a nozzle',
    exam: 'u3',
    ch: '3.1',
    kind: 'conceptual',
    lab: 'nozzle',
    src: 'Flux, written for the Nozzle lab',
    topics: ['material-derivative'],
    principles: ['material-derivative'],
    vars: { change: choice(['doubleL', 'double its length L'], ['doubleU', 'double its inlet speed u₀']) },
    text: (T) => `You keep a steady 4:1 nozzle’s area ratio fixed, and ${T.change}. By what factor does the exit acceleration change?`,
    parts: [
      pick('ans', 'acceleration factor', [
        ['half', '0.5×', 'Same exit speed gained over twice the distance halves ∂u/∂x and thus u ∂u/∂x.'],
        ['four', '4×', 'Both u and ∂u/∂x double, multiplying u ∂u/∂x by 4.'],
        ['two', '2×', 'Doubling u₀ multiplies both u and ∂u/∂x, giving 4×, not 2×.'],
      ], ($) => ($.change === 'doubleL' ? 'half' : 'four')),
    ],
    level: 2,
    hints: ['Write a_exit = u ∂u/∂x ∝ u₀² / L.', 'Plug in the factor for u₀ or L.'],
    steps: ($) => [$.change === 'doubleL' ? 'a ∝ 1/L, so doubling L halves a.' : 'a ∝ u₀², so doubling u₀ quadruples a.'],
    second: ($) => ({ ans: $.change === 'doubleL' ? 'half' : 'four' }),
    cases: [kase('Double length', { change: 'doubleL' }, { ans: 'half' })],
  }),

  problem({
    id: 'u3.34.rtt-dye-zero',
    title: 'Conservation of passive dye',
    exam: 'u3',
    ch: '3.3',
    kind: 'conceptual',
    lab: 'transport',
    src: 'Flux, written for the Transport lab',
    topics: ['transport'],
    principles: ['transport'],
    vars: { phase: choice(['enter', 'entering the box so dye inside is rising fast'], ['leave', 'leaving the box so dye inside is falling fast']) },
    text: (T) => `A cloud of non-reacting dye rides along with water through a pipe. Right now the cloud is ${T.phase}. What is the system rate dB_sys/dt?`,
    parts: [
      pick('ans', 'system dye rate', [
        ['zero', 'zero: storage and net outflow cancel exactly', 'No water creates or destroys passive dye, so the system amount never changes.'],
        ['pos', 'positive', 'That is only the box storage term when dye enters, ignoring inflow.'],
        ['neg', 'negative', 'That is only the box storage term when dye leaves, ignoring outflow.'],
      ], () => 'zero'),
    ],
    level: 2,
    hints: ['Follow the exact water molecules currently inside the box.', 'Can passive dye vanish from those molecules?'],
    steps: () => ['dB_sys/dt = 0 identically: boxRate = −outflow at every instant.'],
    second: () => ({ ans: 'zero' }),
    cases: [kase('Entering phase', { phase: 'enter' }, { ans: 'zero' })],
  }),
];
