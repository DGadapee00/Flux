/**
 * Unit 3 bank (id u6): slip, dislocations, cold work, annealing and grain size. Original problems with staged hints and
 * named traps, each checked by a lab (`sim`) or by a second route (`second`). The first four came over from unit 2 and
 * keep their ids. A problem a lab would answer names no lab.
 */
import { METALS, yieldBySearch } from '@flux/subjects/matsci/hallpetch.js';
import { FCC_SYSTEMS, idealShearNumeric } from '@flux/subjects/matsci/slip.js';
import { COPPER, flow, headStart, strainOf, workedByRates } from '@flux/subjects/matsci/coldwork.js';
import { STRUCTURES } from '@flux/subjects/matsci/crystal.js';
import { sci } from '../../ui/format.js';
import { choice, kase, num, problem, range, sym } from '../kit.js';

const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });
const base = (ch, topics, principles, lab) => ({ exam: 'u6', ch, topics, principles, ...(lab ? { lab, src: 'Flux, written for its lab' } : { src: 'Flux' }) });
const SLIP = ['3.1', ['slip'], ['schmid']];
const LINES = ['3.2', ['dislocations'], ['dislocations']];
const WORK = ['3.3', ['cold-work'], ['cold-work']];
const ANN = ['3.4', ['annealing'], ['annealing']];
const GRAIN = ['3.5', ['hall-petch'], ['hall-petch']];
const { PI, abs, cos, exp, hypot, log, sqrt } = Math;
const three = (x) => Number(x.toPrecision(3));
const root = (f, lo, hi) => { const up = f(hi) > 0; for (let i = 0; i < 90; i++) { const m = (lo + hi) / 2; if ((f(m) > 0) === up) hi = m; else lo = m; } return (lo + hi) / 2; };

/** The slip problem: cos φ cos λ in degrees, and the asked value in MPa. */
export const D2R = PI / 180;
export const schmidM = ($) => cos($.phi * D2R) * cos($.lam * D2R);
const slipAnswer = ($) => ($.ask === 'tau' ? 3 * schmidM($) : 1 / schmidM($));
/** Hall–Petch yield (MPa) for d in µm; `unit` converts d to the length used and `pow` is the power. */
export const hallPetch = ($, unit = 1e-6, pow = 0.5) => METALS[$.metal].s0 + METALS[$.metal].ky * (Number($.d) * unit) ** -pow;

/** Pull directions for a copper crystal, with one of its slip systems. */
const AXES = { a: [[1, 2, 3], [1, -1, 1], [0, 1, 1]], b: [[1, 1, 3], [1, 1, -1], [0, 1, 1]], c: [[0, 1, 3], [1, 1, 1], [-1, 0, 1]], d: [[1, 0, 2], [1, 1, 1], [0, -1, 1]] };
const name = (v) => v.map((x) => (x < 0 ? `−${-x}` : `${x}`)).join(' ');
const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
const cosOf = (u, v) => abs(dot(u, v)) / (hypot(...u) * hypot(...v));
const angles = ($) => { const [p, n, d] = AXES[$.axis]; return [cosOf(p, n), cosOf(p, d)]; };
/** Two slip systems in one crystal: φ and λ of each, in degrees. */
const TWO = { a: [[40, 55], [60, 35]], b: [[50, 45], [25, 70]], c: [[70, 25], [55, 40]], d: [[35, 60], [48, 50]] };
const factorOf = ([f, l]) => cos(f * D2R) * cos(l * D2R);

const SHEAR = { cu: { G: 48, real: 0.5, text: 'Copper has a shear modulus of 48 GPa, and a soft crystal of it slips at 0.5 MPa' }, al: { G: 26, real: 0.8, text: 'Aluminum has a shear modulus of 26 GPa, and a soft crystal of it slips at 0.8 MPa' }, fe: { G: 82, real: 27, text: 'Iron has a shear modulus of 82 GPa, and a soft crystal of it slips at 27 MPa' } };
const CELL = { cu: { a: 0.3615, st: 'fcc', text: 'Copper is FCC with a cell edge of 0.3615 nm' }, al: { a: 0.4049, st: 'fcc', text: 'Aluminum is FCC with a cell edge of 0.4049 nm' }, fe: { a: 0.2866, st: 'bcc', text: 'Iron is BCC with a cell edge of 0.2866 nm' }, w: { a: 0.3165, st: 'bcc', text: 'Tungsten is BCC with a cell edge of 0.3165 nm' } };
const stepOf = ($) => (CELL[$.m].st === 'fcc' ? CELL[$.m].a / sqrt(2) : (CELL[$.m].a * sqrt(3)) / 2);

/** Copper: σ = 325(0.021 + ε)^0.54 MPa, as the problems print it. */
const [K, N, E0] = [COPPER.K, COPPER.n, 0.021];
const sigma = (e) => K * (E0 + e) ** N;
/** The same curve marched from its slope, dσ/dε = nσ/(ε₀ + ε). */
const marched = (e, n = 4000) => { let y = K * E0 ** N; const h = log((E0 + e) / E0) / n; for (let i = 0; i < n; i++) { const k = N * y; const mid = N * (y + (h * k) / 2); y += h * mid; } return y; };
const cutTo = (d0, d1) => 1 - (d1 / d0) ** 2;
const goalStrain = ($) => ($.sy / K) ** (1 / N) - E0;
const LINE = 3 * 0.3 * 48e3 * 2.56e-10; // MPa·m
const forest = ($) => (($.after - 40) / LINE) ** 2;
/** Yield strengths and grain sizes measured on one alloy, rounded. */
const PLOT = [[70, 0.74, 100, 16], [55, 0.31, 80, 20], [80, 0.4, 64, 9], [110, 0.6, 120, 25]].map(([s0, k, d1, d2]) => ({ d1, d2, s1: three(s0 + k / sqrt(d1 * 1e-6)), s2: three(s0 + k / sqrt(d2 * 1e-6)) }));
const fromPlot = ($) => { const p = PLOT[$.m]; const k = (p.s2 - p.s1) / (1 / sqrt(p.d2 * 1e-6) - 1 / sqrt(p.d1 * 1e-6)); return { k, s0: p.s1 - k / sqrt(p.d1 * 1e-6) }; };
/** n and a in σ = K(a + e)ⁿ for the necking problem. */
const NECK = { cu: { n: 0.54, a: 0.021 }, hard: { n: 0.54, a: 0.25 }, steel: { n: 0.21, a: 0.01 } };
const RATE = ($) => exp((120e3 / 8.314) * (1 / ($.to + 273.15) - 1 / 523.15));
const share = ($) => 1 - exp(-log(2) * ($.t / $.half) ** 2);
const METAL = { cu: { hard: 270, soft: 60, text: 'copper wire, which yields at 270 MPa as drawn and at 60 MPa once it is all new grains' }, brass: { hard: 420, soft: 110, text: 'brass strip, which yields at 420 MPa as rolled and at 110 MPa once it is all new grains' }, al: { hard: 150, soft: 35, text: 'aluminum sheet, which yields at 150 MPa as rolled and at 35 MPa once it is all new grains' } };

export default [
  problem({
    id: 'u2.5.schmid',
    title: 'Resolved shear on a slip system',
    exam: 'u6',
    ch: '3.1',
    lab: 'slip',
    src: 'Flux, written for the Slip lab',
    topics: ['slip'],
    principles: ['schmid'],
    vars: {
      ask: choice(['tau', 'the shear stress resolved onto the slip system under a 3 MPa pull'], ['yield', 'the pull at which it starts to slip, if slip starts at a shear of 1 MPa']),
      phi: range(40, 60, 5, '°'),
      lam: range(50, 70, 5, '°'),
    },
    text: (T) => `A single crystal is pulled along its axis. One slip plane’s normal is at φ = ${T.phi}° to the axis, and a slip direction in that plane is at λ = ${T.lam}° to it. What is ${T.ask}, in MPa?`,
    parts: [num('s', ($) => slipAnswer($), 'MPa', { label: $ => ($.ask === 'tau' ? 'τ' : 'σ_y') })],
    level: 2,
    hints: ['Only the shear along the slip direction drives slip: τ = σ cos φ cos λ.', 'Slip starts when τ = τ_c, so σ_y = τ_c/(cos φ cos λ).'],
    steps: ($) => [
      String.raw`$m = \cos ${$.phi}^\circ \cos ${$.lam}^\circ = ${Number(schmidM($).toPrecision(4))}$`,
      $.ask === 'tau' ? String.raw`$\tau_R = 3(${Number(schmidM($).toPrecision(4))}) = ${Number(slipAnswer($).toPrecision(3))}$ MPa` : String.raw`$\sigma_y = 1/${Number(schmidM($).toPrecision(4))} = ${Number(slipAnswer($).toPrecision(3))}$ MPa`,
    ],
    sim: {
      scenario: 'fortyfive',
      setup(s, $) {
        const psi = (Math.acos(Math.min(1, Math.cos($.lam * D2R) / Math.sin($.phi * D2R))) * 180) / Math.PI;
        Object.assign(s, { phi: $.phi, psi, sigma: 3, tauC: 1 });
      },
      read: (c, s, $) => ({ s: $.ask === 'tau' ? c.tau : c.sigmaY }),
    },
    cases: [kase('τ at 45° and 60°', { ask: 'tau', phi: 45, lam: 60 }, { s: 1.0607 })],
  }),

  problem({
    id: 'u2.6.never-slips',
    title: 'Can it ever slip?',
    exam: 'u6',
    ch: '3.1',
    kind: 'conceptual',
    lab: 'slip',
    src: 'Flux, written for the Slip lab',
    topics: ['slip'],
    principles: ['schmid'],
    vars: { axis: choice(['normal', 'along the slip plane’s normal'], ['inplane', 'along a line lying in the slip plane, square to the slip direction'], ['diagonal', 'at 45° to both the plane’s normal and the slip direction']) },
    text: (T) => `A single crystal with one slip system is pulled along an axis ${T.axis}. What happens as the pull rises?`,
    parts: [
      pick('d', 'the slip system', [
        ['never', 'it never slips, however hard the pull', 'cos φ cos λ = 0 when the pull is square to the slip direction or along the normal: no shear reaches the system.'],
        ['easiest', 'it slips at the lowest pull of any orientation', 'φ = λ = 45° gives the largest Schmid factor, ½, so slip starts at 2τ_c.'],
        ['tensile', 'it slips when the pull reaches τ_c', 'Slip answers to the resolved shear, not the tensile stress: the pull is at least 2τ_c.'],
      ], ($) => ($.axis === 'diagonal' ? 'easiest' : 'never')),
    ],
    level: 1,
    hints: ['Write τ = σ cos φ cos λ.', 'What are φ and λ in each case?'],
    steps: ($) => [{ normal: 'φ = 0 but λ = 90°: cos λ = 0.', inplane: 'λ = 90° (square to the slip direction): cos λ = 0.', diagonal: 'φ = λ = 45°: m = ½, the most possible.' }[$.axis]],
    sim: {
      scenario: 'fortyfive',
      setup(s, $) {
        Object.assign(s, { normal: { phi: 0, psi: 0 }, inplane: { phi: 90, psi: 90 }, diagonal: { phi: 45, psi: 0 } }[$.axis]);
      },
      read: (c) => ({ d: c.m < 1e-9 ? 'never' : c.m > 0.499 ? 'easiest' : 'tensile' }),
    },
    cases: [kase('along the normal', { axis: 'normal' }, { d: 'never' })],
  }),

  problem({
    id: 'u2.7.hall-petch',
    title: 'Yield from grain size',
    exam: 'u6',
    ch: '3.5',
    lab: 'grain',
    src: 'Flux, written for the Grain size lab',
    topics: ['hall-petch'],
    principles: ['hall-petch'],
    vars: { metal: choice(['steel', 'mild steel (σ₀ = 70 MPa, k = 0.74 MPa√m)'], ['titanium', 'titanium (σ₀ = 80 MPa, k = 0.40 MPa√m)']), d: choice(['5', '5 µm'], ['20', '20 µm'], ['50', '50 µm']) },
    text: (T) => `A sample of ${T.metal} has grains ${T.d} across. What is its yield strength, in MPa?`,
    parts: [num('sy', ($) => hallPetch($), 'MPa', { label: 'σ_y' })],
    level: 1,
    hints: ['σ_y = σ₀ + k/√d.', 'Put d in metres.'],
    steps: ($) => [String.raw`$\sigma_y = ${METALS[$.metal].s0} + ${METALS[$.metal].ky}/\sqrt{${$.d} \times 10^{-6}} = ${Number(hallPetch($).toPrecision(3))}$ MPa`],
    sim: { scenario: 'fine', setup(s, $) { Object.assign(s, { metal: $.metal, fine: 1 / Math.sqrt(Number($.d)) }); }, read: (c) => ({ sy: c.sy }) },
    cases: [kase('steel, 20 µm', { metal: 'steel', d: '20' }, { sy: 235.5 })],
  }),

  problem({
    id: 'u2.8.boundaries',
    title: 'Are boundaries weak spots?',
    exam: 'u6',
    ch: '3.5',
    kind: 'conceptual',
    lab: 'grain',
    src: 'Flux, written for the Grain size lab',
    topics: ['hall-petch'],
    principles: ['hall-petch'],
    vars: { change: choice(['finer', 'refined to half the grain size'], ['coarser', 'annealed until its grains double in size']) },
    text: (T) => `A steel part is ${T.change}. What happens to its yield strength at room temperature?`,
    parts: [
      pick('a', 'the yield strength', [
        ['up', 'it rises', 'More boundary per volume blocks slip more often.'],
        ['down', 'it falls', 'Fewer boundaries, longer pile-ups, less stress needed to pass slip on.'],
        ['same', 'no change', 'Grain size enters σ_y through k/√d.'],
      ], ($) => ($.change === 'finer' ? 'up' : 'down')),
    ],
    level: 1,
    hints: ['Boundaries block slip.', 'σ_y = σ₀ + k/√d.'],
    steps: ($) => [$.change === 'finer' ? 'Smaller d, larger 1/√d: stronger.' : 'Larger d, smaller 1/√d: weaker.'],
    sim: { scenario: 'fine', setup(s, $) { s.fine = 1 / Math.sqrt($.change === 'finer' ? 5 : 20); }, read: (c) => ({ a: c.sy > 305 ? 'up' : c.sy < 303 ? 'down' : 'same' }) },
    cases: [kase('coarser', { change: 'coarser' }, { a: 'down' })],
  }),

  problem({
    id: 'u6.1.copper', title: 'One system in a copper crystal', ...base(...SLIP),
    vars: { axis: choice(...Object.entries(AXES).map(([k, [p, n, d]]) => [k, `along [${name(p)}]. Look at slip on the (${name(n)}) plane in the [${name(d)}] direction`])), tc: range(0.4, 1, 0.1, 'MPa') },
    text: (T) => `A crystal of copper is pulled ${T.axis}. What is the product cos φ cos λ for that system? The system slips when the shear along it reaches ${T.tc} MPa. What pull does that take, in MPa?`,
    parts: [
      num('m', ($) => angles($)[0] * angles($)[1], '', { label: 'cos φ cos λ', traps: [[($) => angles($)[0], 'That is cos φ alone. The slip direction counts as well.'], [($) => angles($)[0] * angles($)[1] * hypot(...AXES[$.axis][0]), 'Divide by the length of the pull direction twice, once in each cosine.']] }),
      num('s', ($) => $.tc / (angles($)[0] * angles($)[1]), 'MPa', { label: 'pull', traps: [[($) => $.tc * angles($)[0] * angles($)[1], 'The pull is larger than the shear it makes. Divide by the product.'], [($) => 2 * $.tc, 'That holds only when both angles are 45°.']] }),
    ],
    level: 3,
    hints: ['In a cube the direction [h k l] is square to the plane (h k l). So φ is the angle between two directions.', 'The cosine of the angle between two directions is their dot product over the two lengths.', 'Then the pull is the critical shear divided by cos φ cos λ.'],
    steps: ($, sig) => { const [p, n, d] = AXES[$.axis]; const [a, b] = angles($); return [String.raw`$\cos\phi = \dfrac{${abs(dot(p, n))}}{\sqrt{${dot(p, p)}}\sqrt3} = ${sig(a)}$ and $\cos\lambda = \dfrac{${abs(dot(p, d))}}{\sqrt{${dot(p, p)}}\sqrt2} = ${sig(b)}$`, `The product is ${sig(a * b)}, so the pull is ${$.tc}/${sig(a * b)} = ${sig($.tc / (a * b))} MPa.`]; },
    // The stress tensor of a unit pull, turned onto the plane and then onto the direction. It lists the twelve systems to find this one.
    second: ($) => { const [p, n, d] = AXES[$.axis]; const u = p.map((x) => x / hypot(...p)); const S = u.map((x) => u.map((y) => x * y)); const sys = FCC_SYSTEMS.find((q) => cosOf(q.n, n) > 0.9999 && cosOf(q.d, d) > 0.9999); const t = S.map((row) => dot(row, sys.n)); const m = abs(dot(t, sys.d)); return { m, s: $.tc / m }; },
    cases: [kase('along [1 1 3]', { axis: 'b', tc: 0.5 }, { m: 0.1485, s: 3.367 })],
  }),

  problem({
    id: 'u6.2.critical', title: 'The shear a crystal can hold', ...base(...SLIP),
    vars: { metal: choice(['zn', 'zinc'], ['mg', 'magnesium'], ['cd', 'cadmium']), phi: range(35, 65, 5, '°'), lam: range(40, 60, 5, '°'), s: range(1.5, 6, 0.5, 'MPa') },
    valid: ($) => $.phi + $.lam >= 90,
    text: (T) => `A ${T.metal} crystal has one set of slip planes. Their normal is ${T.phi}° from the pull, and the slip direction is ${T.lam}° from it. It starts to slip when the pull reaches ${T.s} MPa. A second crystal of the same metal has both angles at 45°. At what pull does the second one slip, in MPa?`,
    parts: [num('s', ($) => 2 * $.s * schmidM($), 'MPa', { label: 'pull on the second crystal', traps: [[($) => $.s * schmidM($), 'That is the critical shear. At 45° a pull puts only half of itself on the system.'], [($) => $.s, 'The shear is what the two crystals have in common, not the pull.']] })],
    level: 2,
    hints: ['Find the shear along the slip direction when the first crystal gave way.', 'The second crystal gives way at the same shear. There cos φ cos λ = ½.'],
    steps: ($, sig) => [`The critical shear is ${$.s} cos ${$.phi}° cos ${$.lam}° = ${sig($.s * schmidM($))} MPa.`, `At 45° the pull is twice that: ${sig(2 * $.s * schmidM($))} MPa.`],
    second: ($) => ({ s: root((p) => p * cos(45 * D2R) ** 2 - $.s * schmidM($), 0, 50) }),
    cases: [kase('60° and 45° at 2 MPa', { metal: 'zn', phi: 60, lam: 45, s: 2 }, { s: 1.414 })],
  }),

  problem({
    id: 'u6.3.first', title: 'Which system goes first?', kind: 'conceptual', ...base(...SLIP),
    vars: { c: choice(...Object.entries(TWO).map(([k, [p, q]]) => [k, `System A has φ = ${p[0]}° and λ = ${p[1]}°. System B has φ = ${q[0]}° and λ = ${q[1]}°`])) },
    text: (T) => `A crystal has two slip systems, and both need the same shear to start. The table on its drawing reads: ${T.c}. The pull rises slowly from zero. What happens first?`,
    parts: [pick('f', 'first', [
      ['a', 'A slips', 'The system with the larger cos φ cos λ carries more shear at every pull, so it gets to the limit first.'],
      ['b', 'B slips', 'The system with the larger cos φ cos λ carries more shear at every pull, so it gets to the limit first.'],
      ['both', 'both slip together', 'They would only if cos φ cos λ were the same for both.'],
    ], ($) => (factorOf(TWO[$.c][0]) > factorOf(TWO[$.c][1]) ? 'a' : 'b'))],
    level: 1,
    hints: ['Which one carries more shear for the same pull?', 'Work out cos φ cos λ for each.'],
    steps: ($, sig) => { const [a, b] = TWO[$.c].map(factorOf); return [`A: ${sig(a)}. B: ${sig(b)}. The larger one slips first.`]; },
    second: ($) => { const at = TWO[$.c].map((q) => root((p) => p * factorOf(q) - 1, 0, 100)); return { f: at[0] < at[1] ? 'a' : 'b' }; },
    cases: [kase('40/55 against 60/35', { c: 'a' }, { f: 'a' })],
  }),

  problem({
    id: 'u6.4.perfect', title: 'How strong would a perfect crystal be?', ...base(...LINES),
    vars: { m: choice(...Object.entries(SHEAR).map(([k, v]) => [k, v.text])) },
    text: (T) => `${T.m}. Suppose a crystal had no dislocations, so that whole planes had to slide at once. Take the planes as far apart as one step. At what shear would it slip, in GPa? How many times the measured value is that?`,
    parts: [
      num('t', ($) => SHEAR[$.m].G / (2 * PI), 'GPa', { label: 'perfect crystal', traps: [[($) => SHEAR[$.m].G, 'That is the modulus, the shear for a strain of 1. The planes let go long before that.'], [($) => SHEAR[$.m].G / PI, 'The sine wave has a slope of 2πτ/b at the start, so divide by 2π.']] }),
      num('r', ($) => (SHEAR[$.m].G * 1e3) / (2 * PI) / SHEAR[$.m].real, '', { label: 'times the measured shear', traps: [[($) => SHEAR[$.m].G / (2 * PI) / SHEAR[$.m].real, 'Put both in MPa: 1 GPa is 1000 MPa.'], [($) => (SHEAR[$.m].G * 1e3) / SHEAR[$.m].real, 'Use the shear you found, not the modulus.']] }),
    ],
    level: 1,
    hints: ['The shear goes up and down as a sine wave when one plane slides over the next.', 'Its top is G/2π when the step and the spacing are equal.'],
    steps: ($, sig) => [`G/2π = ${SHEAR[$.m].G}/6.283 = ${sig(SHEAR[$.m].G / (2 * PI))} GPa.`, `Over ${SHEAR[$.m].real} MPa that is ${sig((SHEAR[$.m].G * 1e3) / (2 * PI) / SHEAR[$.m].real)} times.`],
    second: ($) => { const t = idealShearNumeric(SHEAR[$.m].G); return { t, r: (t * 1e3) / SHEAR[$.m].real }; },
    cases: [kase('copper', { m: 'cu' }, { t: 7.639, r: 15279 })],
  }),

  problem({
    id: 'u6.5.derive-perfect', title: 'Derive the shear of a perfect crystal', guided: false, ...base(...LINES),
    vars: { G: range(25, 85, 5, 'GPa'), r: choice(['f', 'b = 0.256 nm and h = 0.209 nm, as on copper’s most crowded planes'], ['s', 'b = 0.256 nm and h = 0.128 nm, for planes that are less crowded and lie closer']) },
    derive: ($) => ({ b: 0.256, h: { f: 0.209, s: 0.128 }[$.r] }),
    text: (T) => String.raw`One plane of atoms slides over the next. The planes are $h$ apart, and after a step $b$ the atoms fit again. So the shear stress is close to $\tau = \tau_m\sin(2\pi x/b)$, where $x$ is how far the plane has slid. For a small slide the strain is $x/h$ and the stress is $Gx/h$. Find the largest stress $\tau_m$ as a formula in $G$, $b$ and $h$. Then find it in GPa for $G = ${T.G}$ GPa, ${T.r}.`,
    parts: [
      sym('f', 'G*b/(2*pi*h)', { G: '', b: '', h: '' }, ($) => ($.G * 0.256) / (2 * PI * { f: 0.209, s: 0.128 }[$.r]), { label: 'τ_m, as a formula' }),
      num('t', ($) => ($.G * 0.256) / (2 * PI * { f: 0.209, s: 0.128 }[$.r]), 'GPa', { label: 'τ_m', traps: [[($) => ($.G * { f: 0.209, s: 0.128 }[$.r]) / (2 * PI * 0.256), 'The step and the spacing are the wrong way round. Planes far apart slide more easily.'], [($) => ($.G * 0.256) / { f: 0.209, s: 0.128 }[$.r], 'The slope of the sine at the start brings in 2π.']] }),
    ],
    level: 3,
    hints: ['For a small x, sin(2πx/b) is close to 2πx/b.', 'Set the two expressions for the stress at small x equal to each other.'],
    steps: ($, sig) => [String.raw`$\tau_m\dfrac{2\pi x}{b} = \dfrac{Gx}{h}$, so $\tau_m = \dfrac{Gb}{2\pi h}$`, `That is ${sig(($.G * 0.256) / (2 * PI * { f: 0.209, s: 0.128 }[$.r]))} GPa. Crowded planes lie further apart, so they slip more easily.`],
    second: ($) => { const h = { f: 0.209, s: 0.128 }[$.r]; const x = 1e-7; return { t: (($.G * x) / h) / Math.sin((2 * PI * x) / 0.256) }; },
    cases: [kase('G = 50, crowded', { G: 50, r: 'f' }, { t: 9.747 })],
  }),

  problem({
    id: 'u6.6.step', title: 'The size of one step', ...base(...LINES),
    vars: { m: choice(...Object.entries(CELL).map(([k, v]) => [k, v.text])) },
    text: (T) => `${T.m}. When one dislocation crosses a crystal, the part above it moves by the distance between two touching atoms. How long is that step, in nm?`,
    parts: [num('b', stepOf, 'nm', { label: 'b', traps: [[($) => CELL[$.m].a, 'That is the cell edge. Atoms touch along a diagonal, which has an atom part way.'], [($) => 2 * stepOf($), 'That is the whole diagonal, with an atom in its middle. One step goes only to that atom.']] })],
    level: 1,
    hints: ['Along which line do the atoms touch in this cell?', 'FCC: a/√2, half a face diagonal. BCC: √3 a/2, half the body diagonal.'],
    steps: ($, sig) => [CELL[$.m].st === 'fcc' ? `b = a/√2 = ${sig(stepOf($))} nm.` : `b = √3 a/2 = ${sig(stepOf($))} nm.`],
    second: ($) => ({ b: (2 * CELL[$.m].a) / STRUCTURES[CELL[$.m].st].aOfR(1) }),
    cases: [kase('copper', { m: 'cu' }, { b: 0.2556 })],
  }),

  problem({
    id: 'u6.7.whisker', title: 'Fewer defects, more strength?', kind: 'conceptual', ...base(...LINES),
    vars: { piece: choice(['whisker', 'a copper whisker a thousandth of a millimetre thick, grown with no dislocations in it'], ['soft', 'a soft copper crystal with a few long dislocations in it'], ['hard', 'a copper crystal hammered until it is full of tangled dislocations']) },
    text: (T) => `Three copper crystals are pulled: one with no dislocations, one with a few, and one with a dense tangle. Look at ${T.piece}. How does the shear it takes to make this one slip compare with the other two?`,
    parts: [pick('r', 'this one is', [
      ['most', 'the strongest of the three', 'With no line to move, a whole plane must slide at once. That takes thousands of MPa.'],
      ['least', 'the weakest of the three', 'A few free lines are all it takes. Each moves at well under 1 MPa, and nothing stands in its way.'],
      ['middle', 'between the other two', 'The lines block each other, so it takes far more than a soft crystal does. They can still move one at a time, so it takes far less than a perfect crystal.'],
    ], ($) => ({ whisker: 'most', soft: 'least', hard: 'middle' })[$.piece])],
    level: 2,
    hints: ['What has to move in each crystal, one line of atoms or a whole plane?', 'Is anything in the way of the line?'],
    steps: () => ['No lines: about G/2π, thousands of MPa. A few free lines: under 1 MPa. A tangle: some tens to a hundred MPa. Strength goes down with the first dislocations and up again with many.'],
    second: ($) => { const shear = { whisker: 48e3 / (2 * PI), soft: 0.5, hard: 0.3 * 48e3 * 2.56e-10 * sqrt(4e14) }; const order = Object.keys(shear).sort((a, b) => shear[a] - shear[b]); return { r: ['least', 'middle', 'most'][order.indexOf($.piece)] }; },
    cases: [kase('the whisker', { piece: 'whisker' }, { r: 'most' })],
  }),

  problem({
    id: 'u6.8.draw', title: 'Draw a wire', ...base(...WORK),
    vars: { d0: range(2, 4, 0.2, 'mm'), cut: choice(['0.9', '10%'], ['0.85', '15%'], ['0.8', '20%']) },
    derive: ($) => ({ d1: three($.d0 * Number($.cut)) }),
    text: (T) => `Soft copper wire ${T.d0} mm thick goes through a die that takes ${T.cut} off its diameter. Its flow curve is σ = 325(0.021 + ε)^0.54 MPa, with ε the true strain. What true strain does the die put in? What does the wire yield at afterwards, in MPa?`,
    parts: [
      num('e', ($) => -2 * log(Number($.cut)), '', { label: 'ε', traps: [[($) => -log(Number($.cut)), 'The strain is ln(A₀/A), and the area goes as the diameter squared.'], [($) => 1 - Number($.cut) ** 2, 'That is the share of area taken off. The true strain is ln(A₀/A).']] }),
      num('s', ($) => sigma(-2 * log(Number($.cut))), 'MPa', { label: 'yield strength', traps: [[($) => sigma(-log(Number($.cut))), 'Use the strain from the area, not from the diameter.'], [($) => K * (-2 * log(Number($.cut))) ** N, 'The 0.021 belongs in the bracket. It gives soft copper its own yield strength.']] }),
    ],
    level: 2,
    hints: ['Copper keeps its volume, so the length goes up as the area goes down. ε = ln(A₀/A).', 'A₀/A = (d₀/d)².', 'After cold work the wire yields where the curve had got to.'],
    steps: ($, sig) => { const e = -2 * log(Number($.cut)); return [`ε = 2 ln(1/${$.cut}) = ${sig(e)}.`, `σ = 325 × (${sig(E0 + e)})^0.54 = ${sig(sigma(e))} MPa.`]; },
    second: ($) => { const e = strainOf(cutTo(1, Number($.cut))); return { e, s: marched(e) }; },
    cases: [kase('20% off the diameter', { d0: 3, cut: '0.8' }, { e: 0.4463, s: 215.7 })],
  }),

  problem({
    id: 'u6.9.start', title: 'What should the wire start at?', ...base(...WORK),
    vars: { sy: range(150, 260, 10, 'MPa'), d: choice(['1', '1.00 mm'], ['1.5', '1.50 mm'], ['2', '2.00 mm']) },
    text: (T) => `A spring contact needs copper wire ${T.d} thick that yields at ${T.sy} MPa. It is made by drawing soft copper wire, whose flow curve is σ = 325(0.021 + ε)^0.54 MPa. What true strain must the drawing put in? What thickness should the soft wire have, in mm?`,
    parts: [
      num('e', goalStrain, '', { label: 'ε', tol: 0.03, traps: [[($) => ($.sy / K) ** (1 / N), 'Take away the 0.021 that soft copper starts with.'], [($) => ($.sy / K) ** N - E0, 'Undo the power by raising to 1/0.54, not to 0.54.']] }),
      num('d0', ($) => Number($.d) * exp(goalStrain($) / 2), 'mm', { label: 'starting thickness', tol: 0.01, traps: [[($) => Number($.d) * exp(goalStrain($)), 'The strain is ln of the ratio of areas. The diameter goes as the root of the area.'], [($) => Number($.d) * (1 + goalStrain($)), 'That treats the strain as a change in diameter. Use d₀ = d exp(ε/2).']] }),
    ],
    level: 3,
    hints: ['Turn the curve round: 0.021 + ε = (σ/325)^(1/0.54).', 'ε = ln(A₀/A) = 2 ln(d₀/d).'],
    steps: ($, sig) => [`(${$.sy}/325)^1.852 = ${sig(($.sy / K) ** (1 / N))}, so ε = ${sig(goalStrain($))}.`, `d₀ = ${$.d} × exp(${sig(goalStrain($) / 2)}) = ${sig(Number($.d) * exp(goalStrain($) / 2))} mm.`],
    second: ($) => { const e = root((x) => marched(x, 1500) - $.sy, 0.001, 1.5); return { e, d0: root((d0) => strainOf(cutTo(d0, Number($.d))) - e, Number($.d), 10) }; },
    cases: [kase('200 MPa at 1.5 mm', { sy: 200, d: '1.5' }, { e: 0.3859, d0: 1.819 })],
  }),

  problem({
    id: 'u6.10.derive-neck', title: 'Derive where a bar necks', guided: false, ...base(...WORK),
    vars: { m: choice(['cu', 'annealed copper, n = 0.54 and a = 0.021'], ['hard', 'the same copper after some cold work, n = 0.54 and a = 0.25'], ['steel', 'a mild steel, n = 0.21 and a = 0.010']) },
    derive: ($) => NECK[$.m],
    text: (T) => String.raw`A bar follows $\sigma = K(a + e)^n$, with $e$ the true strain. As it stretches, its area shrinks by the factor $\exp(-e)$, so the pull on it is largest where $d\sigma/de = \sigma$. Beyond that one spot thins faster than it hardens, and the bar necks. Find the strain $e$ where it necks, as a formula in $n$ and $a$. Then find by how many percent the bar has grown longer by then, for ${T.m}.`,
    parts: [
      sym('f', 'n - a', { n: '', a: '' }, ($) => NECK[$.m].n - NECK[$.m].a, { label: 'e, as a formula' }),
      num('p', ($) => 100 * (exp(NECK[$.m].n - NECK[$.m].a) - 1), '%', { label: 'longer by', traps: [[($) => 100 * (NECK[$.m].n - NECK[$.m].a), 'That is the true strain. The bar’s length has grown by the factor e to that power.'], [($) => 100 * (exp(NECK[$.m].n) - 1), 'The strain it starts with, a, has been used up already.']] }),
    ],
    level: 3,
    hints: ['The slope of (a + e)ⁿ is n(a + e)ⁿ⁻¹.', 'Set the slope equal to the stress and divide by (a + e)ⁿ⁻¹.', 'Length over starting length is exp(e).'],
    steps: ($, sig) => { const { n, a } = NECK[$.m]; return [String.raw`$nK(a+e)^{n-1} = K(a+e)^n$, so $a + e = n$ and $e = n - a = ${sig(n - a)}$`, `The bar is exp(${sig(n - a)}) = ${sig(exp(n - a))} times as long, so ${sig(100 * (exp(n - a) - 1))}% longer.`]; },
    second: ($) => { const { n, a } = NECK[$.m]; const load = (e) => (a + e) ** n * exp(-e); const e = root((x) => load(x + 1e-5) - load(x - 1e-5), 1e-4, 2); return { p: 100 * (exp(e) - 1) }; },
    cases: [kase('soft copper', { m: 'cu' }, { p: 68.03 })],
  }),

  problem({
    id: 'u6.11.again', title: 'Pull it a second time', kind: 'conceptual', ...base(...WORK),
    vars: { stop: choice(['low', 'only 20 MPa, half of what it takes to make it yield'], ['mid', '150 MPa, well past its yield strength'], ['high', '200 MPa, well past its yield strength']) },
    text: (T) => `Soft copper yields at 40 MPa. A bar of it is pulled to a true stress of ${T.stop}, and let go. Then it is pulled again. At what stress does it yield this time?`,
    parts: [pick('y', 'it yields at', [
      ['40', '40 MPa', 'It would only if the first pull had left nothing behind. Below 40 MPa that is so. Above it the bar has tangled its dislocations.'],
      ['150', '150 MPa', 'A worked metal yields again at the highest true stress it has carried.'],
      ['200', '200 MPa', 'A worked metal yields again at the highest true stress it has carried.'],
      ['sum', 'the first pull plus 40 MPa', 'The curve is not started again on top of the old one. The bar goes back up to the point where it left off.'],
    ], ($) => ({ low: '40', mid: '150', high: '200' })[$.stop])],
    level: 1,
    hints: ['Did the first pull go past the yield strength?', 'Follow the curve: it comes down along a steep line, and goes back up the same line.'],
    steps: ($) => [$.stop === 'low' ? 'The bar never yielded, so nothing in it changed. It still yields at 40 MPa.' : 'The bar goes back up the steep line it came down, and yields where it left the curve.'],
    second: ($) => { const top = { low: 20, mid: 150, high: 200 }[$.stop]; const e = top > flow(0) ? root((x) => flow(x) - top, 0, 1) : 0; return { y: String(Math.round(workedByRates({ e: Math.max(e, 1e-6) }).sy / 10) * 10) }; },
    cases: [kase('past yield', { stop: 'mid' }, { y: '150' })],
  }),

  problem({
    id: 'u6.12.tangle', title: 'Count the tangle', ...base('3.3', ['cold-work', 'dislocations'], ['cold-work', 'dislocations']),
    vars: { how: choice(['roll', 'Rolling'], ['bend', 'Bending'], ['draw', 'Drawing']), after: range(100, 280, 10, 'MPa') },
    text: (T) => `${T.how} raises the yield strength of copper from 40 MPa to ${T.after} MPa. The extra strength follows Δσ = 0.90 Gb√ρ, with G = 48 GPa and b = 0.256 nm. How many metres of dislocation line does each cubic metre hold, in units of 10¹⁴? The lines are about 1/√ρ apart. How far is that, in nm?`,
    parts: [
      num('r', ($) => forest($) / 1e14, '', { label: 'ρ, in 10¹⁴ m in each m³', traps: [[($) => ($.after / LINE) ** 2 / 1e14, 'Only the added strength comes from the new lines. Take away the 40 MPa first.'], [($) => (($.after - 40) / LINE) / 1e7, 'Square it: ρ goes as the added strength squared.']] }),
      num('s', ($) => 1e9 / sqrt(forest($)), 'nm', { label: 'apart', traps: [[($) => 1e9 / sqrt(forest($)) * 2, 'Use 1/√ρ as it stands.'], [($) => (1e9 * LINE) / $.after, 'Only the added strength counts.']] }),
    ],
    level: 2,
    hints: ['√ρ = Δσ/(0.90 Gb), with everything in newtons and metres.', '0.90 Gb = 11.06 N/m, so Δσ in Pa divided by that gives √ρ in 1/m.'],
    steps: ($, sig) => [`Δσ = ${$.after - 40} MPa, so √ρ = ${sci((($.after - 40)) / LINE)} per metre.`, `ρ = ${sci(forest($))} per m², and 1/√ρ = ${sig(1e9 / sqrt(forest($)))} nm.`],
    second: ($) => { const rho = root((x) => 0.9 * 48e9 * 0.256e-9 * sqrt(x) - ($.after - 40) * 1e6, 1e10, 1e16); return { r: rho / 1e14, s: 1e9 / sqrt(rho) }; },
    cases: [kase('to 200 MPa', { how: 'roll', after: 200 }, { r: 2.093, s: 69.1 })],
  }),

  problem({
    id: 'u6.13.passes', title: 'Two passes through the mill', ...base(...WORK),
    vars: { a: choice(['0.2', '20%'], ['0.25', '25%'], ['0.3', '30%']), b: choice(['0.15', '15%'], ['0.2', '20%'], ['0.35', '35%']) },
    text: (T) => `A copper strip is rolled twice. The first pass takes ${T.a} off its thickness. The second takes ${T.b} off what is left. The width stays the same. How much of the first thickness is gone after both, in percent? What true strain has the strip had in all?`,
    parts: [
      num('c', ($) => 100 * (1 - (1 - Number($.a)) * (1 - Number($.b))), '%', { label: 'gone in all', tol: 0.01, traps: [[($) => 100 * (Number($.a) + Number($.b)), 'The second pass takes its share of a thinner strip, so the two do not add.'], [($) => 100 * (1 - Number($.a)) * (1 - Number($.b)), 'That is what is left.']] }),
      num('e', ($) => -log((1 - Number($.a)) * (1 - Number($.b))), '', { label: 'ε', traps: [[($) => 1 - (1 - Number($.a)) * (1 - Number($.b)), 'That is the share taken off. The true strain is the logarithm of the ratio of thicknesses.'], [($) => Number($.a) + Number($.b), 'Shares do not add, but true strains do. Take the logarithm of each pass.']] }),
    ],
    level: 1,
    hints: ['Multiply what each pass leaves.', 'ε = ln(first thickness ÷ last thickness).'],
    steps: ($, sig) => { const left = (1 - Number($.a)) * (1 - Number($.b)); return [`${sig(1 - Number($.a))} × ${sig(1 - Number($.b))} = ${sig(left)} is left, so ${sig(100 * (1 - left))}% is gone.`, `ε = ln(1/${sig(left)}) = ${sig(-log(left))}. That is the sum of the strains of the two passes.`]; },
    second: ($) => { const e = strainOf(Number($.a)) + strainOf(Number($.b)); return { e, c: 100 * (1 - exp(-e)) }; },
    cases: [kase('20% twice', { a: '0.2', b: '0.2' }, { c: 36, e: 0.4463 })],
  }),

  problem({
    id: 'u6.14.half-time', title: 'Will an hour be enough?', ...base('3.4', ['annealing'], ['annealing', 'arrhenius']),
    vars: { to: range(200, 300, 10, '°C'), piece: choice(['wire', 'wire'], ['strip', 'strip'], ['tube', 'tube']) },
    valid: ($) => abs($.to - 250) > 5,
    text: (T) => `Half of a drawn copper ${T.piece} turns into new grains in 60 minutes at 250 °C. The rate has an energy of 120 kJ/mol. How many minutes does half of it take at ${T.to} °C? Is an hour at that temperature enough to turn more than nine tenths of it, if the share is X = 1 − exp(−ln 2 (t/t½)²)? Use R = 8.314 J/(mol K).`,
    parts: [
      num('t', ($) => 60 * RATE($), 'min', { label: 'half turned after', tol: 0.03, traps: [[($) => 60 / RATE($), 'A hotter furnace is quicker, so the time goes the other way: exp(+Q/RT).'], [($) => 60 * exp((120e3 / 8.314) * (1 / $.to - 1 / 250)), 'Put both temperatures in kelvin.']] }),
      pick('ok', 'an hour is', [
        ['yes', 'enough', 'Nine tenths needs (t/t½)² above 3.32, so an hour is enough when the half-time is below 33 minutes.'],
        ['no', 'too short', 'With a half-time above 33 minutes, an hour leaves more than a tenth of the old metal.'],
      ], ($) => (1 - exp(-log(2) / RATE($) ** 2) > 0.9 ? 'yes' : 'no')),
    ],
    level: 2,
    hints: ['Half-times go as exp(Q/RT). Divide the two and the constant goes.', 'For the second part put t = 60 min into X.'],
    steps: ($, sig) => [`t½ = 60 exp((120,000/8.314)(1/${sig($.to + 273.15)} − 1/523.15)) = ${sig(60 * RATE($))} min.`, `After 60 min, X = ${sig(1 - exp(-log(2) / RATE($) ** 2))}.`],
    second: ($) => { const rate = (TC) => exp(-120e3 / (8.314 * (TC + 273.15))); const t = (60 * rate(250)) / rate($.to); return { t, ok: 60 / t > sqrt(log(10) / log(2)) ? 'yes' : 'no' }; },
    cases: [kase('at 280 °C', { to: 280, piece: 'wire' }, { t: 13.44, ok: 'yes' })],
  }),

  problem({
    id: 'u6.15.part-way', title: 'Stop the furnace early', ...base(...ANN),
    vars: { m: choice(...Object.entries(METAL).map(([k, v]) => [k, v.text])), half: range(10, 30, 5, 'min'), t: range(8, 40, 4, 'min') },
    valid: ($) => { const X = share($); return X > 0.15 && X < 0.95 && abs($.t - $.half) > 1; },
    text: (T) => `A furnace holds ${T.m}. Half of it is new after ${T.half} minutes, and the share of new grains is X = 1 − exp(−ln 2 (t/t½)²). It is taken out after ${T.t} minutes. What percent of it is new? What does it yield at, in MPa, if the two parts share the load by volume?`,
    parts: [
      num('x', ($) => 100 * share($), '%', { label: 'new grains', traps: [[($) => 100 * (1 - exp(-log(2) * ($.t / $.half))), 'The time ratio is squared in this law.'], [($) => 100 * (1 - share($)), 'That is what is still old.']] }),
      num('s', ($) => share($) * METAL[$.m].soft + (1 - share($)) * METAL[$.m].hard, 'MPa', { label: 'yield strength', traps: [[($) => share($) * METAL[$.m].hard + (1 - share($)) * METAL[$.m].soft, 'The new grains are the soft part.'], [($) => (METAL[$.m].hard + METAL[$.m].soft) / 2, 'That holds only when half is new.']] }),
    ],
    level: 2,
    hints: ['Put t/t½ in the law.', 'σ = X σ_new + (1 − X) σ_old.'],
    steps: ($, sig) => [`t/t½ = ${sig($.t / $.half)}, so X = ${sig(100 * share($))}%.`, `σ = ${sig(share($))} × ${METAL[$.m].soft} + ${sig(1 - share($))} × ${METAL[$.m].hard} = ${sig(share($) * METAL[$.m].soft + (1 - share($)) * METAL[$.m].hard)} MPa.`],
    // March dX/dt = 2 ln 2 (t/t½²)(1 − X).
    second: ($) => { let X = 0; const n = 4000; const h = $.t / n; const f = (u, x) => ((2 * log(2) * u) / $.half ** 2) * (1 - x); for (let i = 0; i < n; i++) { const u = i * h; X += h * f(u + h / 2, X + (h / 2) * f(u, X)); } return { x: 100 * X, s: METAL[$.m].hard - X * (METAL[$.m].hard - METAL[$.m].soft) }; },
    cases: [kase('copper, 16 of 20 min', { m: 'cu', half: 20, t: 16 }, { x: 35.83, s: 194.8 })],
  }),

  problem({
    id: 'u6.16.stages', title: 'Which stage is this?', kind: 'conceptual', ...base(...ANN),
    vars: { sign: choice(['new', 'most of its strength goes, and under the microscope small even grains have taken the place of long stretched ones'], ['early', 'it conducts electricity better, but it is nearly as strong as before and its grains look the same'], ['late', 'its strength goes down slowly, and its even grains are fewer and larger than an hour ago']) },
    text: (T) => `Drawn copper wire is heated. Over the last hour, ${T.sign}. What is going on in it?`,
    parts: [pick('s', 'the stage', [
      ['recovery', 'recovery: dislocations move and some cancel out', 'The tangle loosens a little. Strain and electrical resistance go down, but the worked grains are still there.'],
      ['recrystallization', 'recrystallization: new grains replace the worked ones', 'New grains without the tangle grow through the old ones. This is where the strength goes.'],
      ['growth', 'grain growth: large grains eat small ones', 'With nothing left to replace, the metal lowers its energy by having less boundary.'],
    ], ($) => ({ new: 'recrystallization', early: 'recovery', late: 'growth' })[$.sign])],
    level: 1,
    hints: ['Have the grains changed? In shape, or only in size?', 'Where does most of the strength go?'],
    steps: ($) => [{ new: 'The stretched grains are gone and the strength with them: recrystallization.', early: 'The grains have not changed, so only the dislocations inside them have: recovery.', late: 'Even grains that get fewer and larger: grain growth.' }[$.sign]],
    second: ($) => ({ s: { new: 'recrystallization', early: 'recovery', late: 'growth' }[$.sign] }),
    cases: [kase('new grains', { sign: 'new' }, { s: 'recrystallization' })],
  }),

  problem({
    id: 'u6.17.harder-worked', title: 'Work it more, then heat it', kind: 'conceptual', ...base(...ANN),
    vars: { ask: choice(['when', 'Which one turns into new grains first'], ['size', 'Which one has the smaller new grains just as the change is complete']) },
    text: (T) => `Two strips of the same copper go into one furnace. One was rolled to half its thickness. The other lost a tenth of its thickness. ${T.ask}?`,
    parts: [pick('w', 'the answer', [
      ['more', 'the one rolled to half', 'A denser tangle holds more energy. New grains start in more places and grow faster, so they are done sooner and are smaller when they meet.'],
      ['less', 'the one that lost a tenth', 'With little tangle there is little to gain by growing new grains. They start in few places, late, and grow large before they meet.'],
      ['same', 'the same for both: the furnace decides', 'The furnace sets how fast atoms move. The cold work sets how much there is to gain.'],
    ], () => 'more')],
    level: 2,
    hints: ['What do the new grains get rid of?', 'If grains start in many places at once, how big are they when they touch?'],
    steps: ($) => [$.ask === 'when' ? 'More stored energy starts the change sooner.' : 'More starting places leave less room for each grain.'],
    second: ($) => { const [a, b] = [strainOf(0.5), strainOf(0.1)].map((e) => workedByRates({ e, TC: 250, t: 3600 })); return { w: ($.ask === 'when' ? a.X > b.X : a.d < b.d) ? 'more' : 'less' }; },
    cases: [kase('which first', { ask: 'when' }, { w: 'more' })],
  }),

  problem({
    id: 'u6.18.growth', title: 'Left in too long', ...base('3.4', ['annealing', 'hall-petch'], ['annealing', 'hall-petch']),
    vars: { d0: range(10, 20, 2, 'µm'), k: choice(['300', '300 µm² each hour'], ['600', '600 µm² each hour'], ['1200', '1200 µm² each hour']), t: range(2, 8, 1, 'h') },
    text: (T) => `Copper has finished turning into new grains ${T.d0} µm across. It stays in the furnace. The grains grow as d² = d₀² + kt, with k = ${T.k}. How large are they after ${T.t} hours, in µm? What does the copper yield at then, in MPa, if σ_y = 25 + 0.11/√d with d in metres?`,
    parts: [
      num('d', ($) => sqrt($.d0 ** 2 + Number($.k) * $.t), 'µm', { label: 'd', traps: [[($) => $.d0 + sqrt(Number($.k) * $.t), 'Add the squares, then take the root.'], [($) => $.d0 ** 2 + Number($.k) * $.t, 'That is d². Take the root.']] }),
      num('s', ($) => 25 + 110 / sqrt(sqrt($.d0 ** 2 + Number($.k) * $.t)), 'MPa', { label: 'yield strength', traps: [[($) => 25 + 110 / sqrt($.d0), 'That is before the grains grew.'], [($) => 25 + 0.11 / sqrt(sqrt($.d0 ** 2 + Number($.k) * $.t)), 'Put d in metres: 0.11 is in MPa√m.']] }),
    ],
    level: 1,
    hints: ['Find d² first.', 'Then use the grain-size law with d in metres.'],
    steps: ($, sig) => { const d = sqrt($.d0 ** 2 + Number($.k) * $.t); return [`d² = ${$.d0}² + ${$.k} × ${$.t} = ${sig(d * d)} µm², so d = ${sig(d)} µm.`, `σ_y = 25 + 0.11/√(${sig(d)} × 10⁻⁶) = ${sig(25 + 110 / sqrt(d))} MPa.`]; },
    second: ($) => { let d = $.d0; const n = 4000; const h = $.t / n; const f = (x) => Number($.k) / (2 * x); for (let i = 0; i < n; i++) d += h * f(d + (h / 2) * f(d)); return { d, s: yieldBySearch({ metal: 'copper', dum: d }) }; },
    cases: [kase('14 µm for 4 h', { d0: 14, k: '600', t: 4 }, { d: 50.95, s: 40.41 })],
  }),

  problem({
    id: 'u6.19.needed', title: 'How fine must the grains be?', ...base(...GRAIN),
    vars: { metal: choice(['steel', 'mild steel, σ₀ = 70 MPa and k = 0.74 MPa√m'], ['titanium', 'titanium, σ₀ = 80 MPa and k = 0.40 MPa√m']), sy: range(160, 280, 10, 'MPa') },
    text: (T) => `A bracket must yield at no less than ${T.sy} MPa. It is made of ${T.metal}. What is the largest grain size that will do, in µm?`,
    parts: [num('d', ($) => 1e6 * (METALS[$.metal].ky / ($.sy - METALS[$.metal].s0)) ** 2, 'µm', { label: 'd', tol: 0.03, traps: [[($) => 1e6 * (METALS[$.metal].ky / $.sy) ** 2, 'Take away σ₀ first. The boundaries only have to add the rest.'], [($) => 1e3 * (METALS[$.metal].ky / ($.sy - METALS[$.metal].s0)), 'Square it: √d = k/(σ_y − σ₀).']] })],
    level: 2,
    hints: ['How much must the boundaries add?', '√d = k/(σ_y − σ₀), with d in metres.'],
    steps: ($, sig) => { const m = METALS[$.metal]; return [`The boundaries must add ${$.sy - m.s0} MPa.`, `√d = ${m.ky}/${$.sy - m.s0} = ${sci(m.ky / ($.sy - m.s0))} √m, so d = ${sig(1e6 * (m.ky / ($.sy - m.s0)) ** 2)} µm.`]; },
    second: ($) => ({ d: root((d) => yieldBySearch({ metal: $.metal, dum: d }) - $.sy, 1, 400) }),
    cases: [kase('steel at 220 MPa', { metal: 'steel', sy: 220 }, { d: 24.34 })],
  }),

  problem({
    id: 'u6.20.two-bars', title: 'Read the line from two bars', ...base(...GRAIN),
    vars: { m: choice(...PLOT.map((p, i) => [String(i), `${p.s1} MPa with grains of ${p.d1} µm, and ${p.s2} MPa with grains of ${p.d2} µm`])) },
    text: (T) => `Two bars of one alloy differ only in grain size. They yield at ${T.m}. Plotted against 1/√d, the points lie on a straight line. What is its slope k, in MPa√m? Where does it meet the axis, σ₀, in MPa?`,
    parts: [
      num('k', ($) => fromPlot($).k, 'MPa√m', { label: 'k', tol: 0.03, traps: [[($) => fromPlot($).k * 1e3, 'Put d in metres before you take the root.'], [($) => { const p = PLOT[$.m]; return (p.s2 - p.s1) * sqrt((p.d1 - p.d2) * 1e-6); }, 'Take the difference of 1/√d, not of d.']] }),
      num('s0', ($) => fromPlot($).s0, 'MPa', { label: 'σ₀', tol: 0.05, traps: [[($) => PLOT[$.m].s1, 'That is a bar with 1/√d above zero. Go back along the line to zero.'], [($) => PLOT[$.m].s1 + fromPlot($).k / sqrt(PLOT[$.m].d1 * 1e-6), 'Take the boundaries’ part away from the measured strength.']] }),
    ],
    level: 3,
    hints: ['Find 1/√d for both bars, with d in metres.', 'k is the difference in strength over the difference in 1/√d.', 'σ₀ = σ_y − k/√d for either bar.'],
    steps: ($, sig) => { const p = PLOT[$.m]; const f = fromPlot($); return [`1/√d is ${sig(1 / sqrt(p.d1 * 1e-6))} and ${sig(1 / sqrt(p.d2 * 1e-6))} per √m.`, `k = ${sig(p.s2 - p.s1)}/${sig(1 / sqrt(p.d2 * 1e-6) - 1 / sqrt(p.d1 * 1e-6))} = ${sig(f.k)} MPa√m.`, `σ₀ = ${p.s1} − ${sig(f.k / sqrt(p.d1 * 1e-6))} = ${sig(f.s0)} MPa.`]; },
    second: ($) => { const p = PLOT[$.m]; const s0 = root((x) => (p.s2 - x) * sqrt(p.d2) - (p.s1 - x) * sqrt(p.d1), -200, p.s1); return { s0, k: (p.s2 - s0) * sqrt(p.d2 * 1e-6) }; },
    cases: [kase('mild steel', { m: '0' }, { k: 0.74, s0: 70 })],
  }),

  problem({
    id: 'u6.21.which-way', title: 'Choose how to make it stronger', kind: 'conceptual', ...base('3.5', ['hall-petch', 'cold-work'], ['hall-petch', 'cold-work']),
    vars: { need: choice(['bend', 'must be stronger, and must still bend a long way without breaking'], ['hot', 'must be stronger, and will then be soldered at 300 °C for an hour'], ['wire', 'must be made much stronger in its finished shape, a thin wire, and will not be bent or heated again']) },
    text: (T) => `A soft copper part ${T.need}. Which treatment fits best?`,
    parts: [pick('t', 'the treatment', [
      ['fine', 'make its grains finer', 'Finer grains add strength and take little stretch away. In copper they add only some tens of MPa.'],
      ['cold', 'work it cold', 'Cold work adds the most strength, up to a few hundred MPa. It uses up the stretch, and heat undoes it.'],
      ['neither', 'neither: choose another alloy', 'An hour at 300 °C turns worked copper into soft new grains, and fine grains in copper add little. Strength that must last in heat has to come from something else.'],
    ], ($) => ({ bend: 'fine', hot: 'neither', wire: 'cold' })[$.need])],
    level: 2,
    hints: ['What does each treatment do to the stretch that is left?', 'What does an hour at 300 °C do to worked copper?'],
    steps: ($) => [{ bend: 'It must keep its stretch, so finer grains.', hot: 'The hour of heat would undo cold work.', wire: 'Drawing it cold gives the most strength, and the lost stretch does not matter.' }[$.need]],
    second: ($) => { const hot = workedByRates({ e: 0.69, TC: 300, t: 3600 }).sy; const cold = workedByRates({ e: 0.69 }).sy; return { t: { bend: 0.54 - headStart(10) > 0.4 ? 'fine' : 'cold', hot: hot < 0.3 * cold ? 'neither' : 'cold', wire: cold > 4 * hallPetch({ metal: 'copper', d: 10 }) ? 'cold' : 'fine' }[$.need] }; },
    cases: [kase('the wire', { need: 'wire' }, { t: 'cold' })],
  }),
];
