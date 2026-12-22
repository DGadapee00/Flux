/**
 * Unit 6, problems that join two ideas: a motorcycle that brakes hard, a crate on a truck, the loads on a car's
 * axles, a ball that slides and then rolls, a bucket on a drum, a struck bar, a rod with a ball, the grip of a driven
 * axle, a spin-down test, and the least grip that rolls. Then five questions with no sums. Each second method steps
 * the motion, solves the equations as a system, or hunts for the limit without the closed form.
 */
import { slopeRun, pushRun, SHAPES } from '@flux/subjects/mechanics/kinetics-runs.js';
import { G, choice, kase, num, problem, range } from '../kit.js';

const { PI, abs, atan, cos, hypot, min, sin, sqrt, tan } = Math;
const DEG = PI / 180;
const RPM = PI / 30;
const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });
/** The root of f between lo and hi, where f changes sign once. */
const root = (f, lo, hi) => { const up = f(hi) > 0; for (let i = 0; i < 90; i++) { const m = (lo + hi) / 2; if ((f(m) > 0) === up) hi = m; else lo = m; } return (lo + hi) / 2; };
const unit = (extra) => ({ exam: 'u6', ch: '17', ...extra });

const bike = ($) => { const lift = (G * $.b) / $.h; const skid = ($.mu * G * ($.L - $.b)) / ($.L - $.mu * $.h); return { lift, skid, best: min(lift, skid), mode: skid < lift ? 'skid' : 'lift' }; };
const truck = ($) => { const [slide, tip] = [$.mu * G, (G * $.b) / $.h]; const a = min(slide, tip); return { slide, tip, a, d: $.v ** 2 / (2 * a), mode: slide < tip ? 'slide' : 'tip' }; };
const axles = ($) => { const L = $.lf + $.lr; const s = $.way === 'up' ? 1 : -1; return { L, s, move: ($.m * $.a * $.h) / L, front: ($.m * (G * $.lr - s * $.a * $.h)) / L, rear: ($.m * (G * $.lf + s * $.a * $.h)) / L }; };
const thrown = ($) => { const k = SHAPES[$.shape]; const v = $.v0 / (1 + k); return { k, v, t: ($.v0 - v) / ($.mu * G), d: ($.v0 ** 2 - v ** 2) / (2 * $.mu * G) }; };
const drum = ($) => { const a = ($.m * G) / ($.m + $.M / 2); return { a, T: $.m * (G - a), v: sqrt(2 * a * $.h) }; };
const struck = ($) => { const al = (3 * $.P * $.q) / ($.m * $.L ** 2); return { al, O: ($.m * al * $.L) / 2 - $.P }; };
const bob = ($) => {
  const m = $.M + $.mb;
  const far = ($.M * $.L) / 2 + $.mb * $.L;
  const IO = ($.M * $.L ** 2) / 3 + $.mb * (0.4 * $.r ** 2 + $.L ** 2);
  const th = $.theta * DEG;
  const al = (far * G * sin(th)) / IO;
  return { m, far, IO, al, along: m * G * cos(th), across: m * G * sin(th) - far * al, pin: hypot(m * G * cos(th), m * G * sin(th) - far * al) };
};
const drive = ($) => { const L = $.lf + $.lr; const back = $.end === 'rear'; const a = back ? ($.mu * G * $.lf) / (L - $.mu * $.h) : ($.mu * G * $.lr) / (L + $.mu * $.h); return { L, back, a, N: ($.m * a) / $.mu, rest: ($.mu * G * (back ? $.lf : $.lr)) / L }; };
const down = ($) => { const al = (($.n1 - $.n2) * RPM) / $.t; const I = $.M / al; return { al, I, k: sqrt(I / $.m), turns: (0.5 * ($.n1 + $.n2) * RPM * $.t) / (2 * PI) }; };
const least = ($) => { const k = SHAPES[$.shape]; const q = $.find === 'mu' ? (k / (1 + k)) * tan($.theta * DEG) : atan(($.mu * (1 + k)) / k) / DEG; const th = $.find === 'mu' ? $.theta : q; return { k, q, th, a: (G * sin(th * DEG)) / (1 + k) }; };
const SHAPE = choice(['disk', 'solid disk'], ['sphere', 'solid ball']);

const chains = [
  problem({
    id: 'u6.17.brake-bike', title: 'How hard a motorcycle can brake', ...unit({ lab: null, src: 'Hibbeler §17.3', topics: ['crate'], principles: ['rigid-newton'] }),
    vars: { L: range(1.3, 1.5, 0.05, 'm'), b: range(0.6, 0.8, 0.05, 'm'), h: range(0.5, 0.75, 0.05, 'm'), mu: range(0.6, 1.3, 0.1, '') },
    valid: ($) => { const r = bike($); return abs(r.lift - r.skid) > 0.08 * r.lift && abs($.L - 2 * $.b) > 0.04 && $.L - $.mu * $.h > 0.2; },
    text: (T) => String.raw`A motorcycle and its rider have their mass centre ${T.h} m above the road and ${T.b} m behind the front wheel’s contact. The wheels are ${T.L} m apart. The rider uses only the front brake, and the front tyre has $\mu=${T.mu}$. Find the deceleration that would lift the back wheel, and the hardest braking the motorcycle can do. Which limit does it meet?`,
    parts: [
      num('lift', ($) => bike($).lift, 'm/s²', { label: 'the back wheel lifts at', traps: [
        [($) => (G * $.h) / $.b, 'That is upside down. A low, long machine lifts later: a = gb/h.'],
        [($) => (G * ($.L - $.b)) / $.h, 'The weight’s arm is measured from the front contact, where the force and the road’s push act.'],
      ] }),
      num('best', ($) => bike($).best, 'm/s²', { label: 'hardest braking', traps: [
        [($) => ($.mu * G * ($.L - $.b)) / $.L, 'That uses the front tyre’s load at rest. Braking moves load onto the front, so the tyre can give more.'],
        [($) => $.mu * G, 'μg needs the whole weight on the front tyre. Check what the tyre carries, and whether the back wheel is still down.'],
      ] }),
      pick('mode', 'it is limited by', [
        ['skid', 'the front tyre, which skids', 'It skids first when μN reaches ma while the back wheel still carries load.'],
        ['lift', 'the back wheel, which lifts', 'It lifts first when the tyre grips well enough to reach a = gb/h.'],
      ], ($) => bike($).mode),
    ],
    level: 3,
    hints: ['The brake’s force acts at the road, below the mass centre. What balances its moment about G?', 'The back wheel lifts when its load reaches zero. Take moments about the front contact, and include ma at G.', 'For the skid, write the front load with a in it: N = m(g(L − b) + ah)/L. Then set μN = ma.'],
    steps: ($, sig) => {
      const r = bike($);
      return [
        String.raw`At the lift the front tyre holds everything. About its contact the moment of the weight, $mgb$, equals the moment of $ma$ at $G$: $a = gb/h = ${sig(r.lift)}$ m/s².`,
        String.raw`Before that, $N_f = m\,(g(L-b)+ah)/L$. A skid needs $\mu N_f = ma$, so $a = \dfrac{\mu g(L-b)}{L-\mu h} = ${sig(r.skid)}$ m/s².`,
        r.mode === 'skid' ? String.raw`The skid comes first: ${sig(r.best)} m/s².` : String.raw`The lift comes first: ${sig(r.best)} m/s². The tyre never gets to skid.`,
      ];
    },
    // Second: brake harder in small steps, with the two loads from the force and moment equations.
    second($) {
      const loads = (a) => { const rear = (G * $.b - a * $.h) / $.L; return { rear, front: G - rear }; };
      const lift = root((a) => -loads(a).rear, 0, 60);
      let a = 0;
      while (loads(a).rear > 0 && $.mu * loads(a).front > a) a += 1e-4;
      return { lift, best: a, mode: loads(a).rear > 0 ? 'skid' : 'lift' };
    },
    cases: [kase('Hibbeler §17.3', { L: 1.5, b: 0.7, h: 0.7, mu: 1.2 }, { lift: 9.81, best: 9.81, mode: 'lift' })],
  }),

  problem({
    id: 'u6.17.truck-crate', title: 'A stop that keeps the crate standing', ...unit({ lab: 'tip-slide', src: 'Hibbeler §17.3', topics: ['crate'], principles: ['rigid-newton', 'rect-kin'] }),
    vars: { b: range(0.3, 0.8, 0.05, 'm'), h: range(0.8, 1.4, 0.1, 'm'), mu: range(0.3, 0.7, 0.05, ''), m: range(20, 80, 10, 'kg'), v: range(12, 25, 1, 'm/s') },
    valid: ($) => { const r = truck($); return abs(r.slide - r.tip) > 0.06 * r.slide; },
    text: (T) => String.raw`A uniform ${T.m} kg crate stands on the flat bed of a truck, with $\mu=${T.mu}$. It is ${T.h} m tall and ${T.b} m wide along the truck. The truck is moving at ${T.v} m/s. Find the hardest steady braking that leaves the crate where it is, and the shortest distance in which the truck can stop. What would the crate do first if the truck braked harder?`,
    parts: [
      num('a', ($) => truck($).a, 'm/s²', { label: 'hardest braking', traps: [
        [($) => (truck($).mode === 'tip' ? truck($).slide : truck($).tip), 'That is the other limit, and it is higher. The crate has already gone by then.'],
        [($) => (G * $.b) / ($.h / 2), 'The weight acts half a width from the front corner, and G is half a height up. The halves cancel: a = gb/h.'],
      ] }),
      num('d', ($) => truck($).d, 'm', { label: 'stopping distance', traps: [
        [($) => $.v ** 2 / truck($).a, 'v² = 2ad, so there is a 2 below the line.'],
      ] }),
      pick('mode', 'braked harder, the crate first', [
        ['slide', 'slides forward', 'It slides first when μg is below gb/h.'],
        ['tip', 'tips forward', 'It tips first when gb/h is below μg.'],
      ], ($) => truck($).mode),
    ],
    level: 2,
    hints: ['Only friction slows the crate, and friction acts at its base. What does ΣF give, and what does ΣM about G give?', 'The bed’s push N moves forward to balance friction’s moment. It can go no further than the front edge.', 'The smaller deceleration is the limit. Then the stop is constant deceleration.'],
    steps: ($, sig) => {
      const r = truck($);
      return [
        String.raw`Grip: $ma \le \mu mg$, so $a \le ${sig(r.slide)}$ m/s².`,
        String.raw`Balance about $G$: $f\,(h/2) = N\,(b/2)$ at the front edge, so $a \le gb/h = ${sig(r.tip)}$ m/s². The mass cancels in both.`,
        String.raw`The smaller is ${sig(r.a)} m/s². The stop takes $v^2/2a = ${sig(r.d)}$ m.`,
      ];
    },
    // Second: the crate's own run on a bed that brakes harder and harder, and a stepped stop.
    second($) {
      const run = pushRun({ m: $.m, b: $.b, h: $.h, mu: $.mu, truck: true });
      const a = run.pushAt(run.tGo) / $.m;
      let [v, x] = [$.v, 0];
      const dt = 1e-3;
      while (v > 0) { x += v * dt - 0.5 * a * dt * dt; v -= a * dt; }
      return { a, d: x, mode: run.first };
    },
    sim: { scenario: 'truck', setup(s, $) { Object.assign(s, { m: $.m, b: $.b, h: $.h, mu: $.mu }); }, read: (c, s, $) => ({ a: min(c.aSlide, c.aTip), d: $.v ** 2 / (2 * min(c.aSlide, c.aTip)), mode: c.mode }) },
    cases: [kase('Hibbeler §17.3', { b: 0.4, h: 0.8, mu: 0.6, m: 20, v: 20 }, { a: 4.905, d: 400 / 9.81, mode: 'tip' })],
  }),

  problem({
    id: 'u6.17.axles', title: 'The load on each axle', ...unit({ lab: null, src: 'Hibbeler §17.3', topics: ['crate'], principles: ['rigid-newton'] }),
    vars: { m: range(1100, 1900, 100, 'kg'), lf: range(1, 1.5, 0.1, 'm'), lr: range(1, 1.5, 0.1, 'm'), h: range(0.45, 0.7, 0.05, 'm'), a: range(2, 7, 0.5, 'm/s²'), way: choice(['up', 'speeds up at'], ['down', 'brakes at']) },
    text: (T) => `A ${T.m} kg car has its mass centre ${T.h} m above the road, ${T.lf} m behind the front axle and ${T.lr} m ahead of the back axle. On a level road it ${T.way} ${T.a} m/s². Find the load on the front axle and on the back axle.`,
    parts: [
      num('front', ($) => axles($).front, 'N', { label: 'front axle', traps: [
        [($) => ($.m * G * $.lr) / axles($).L, 'That is the load at rest. The road’s force acts below G, and the axles must balance its moment.'],
        [($) => ($.m * (G * $.lr + axles($).s * $.a * $.h)) / axles($).L, 'The load moved the wrong way. Speeding up loads the back. Braking loads the front.'],
      ] }),
      num('rear', ($) => axles($).rear, 'N', { label: 'back axle', traps: [
        [($) => ($.m * G * $.lf) / axles($).L, 'That is the load at rest. The two loads still add up to the weight, but the acceleration shifts some.'],
        [($) => ($.m * (G * $.lf - axles($).s * $.a * $.h)) / axles($).L, 'The load moved the wrong way. Speeding up loads the back. Braking loads the front.'],
      ] }),
    ],
    level: 2,
    hints: ['The car does not turn, so ΣM about G is zero. Three forces have a moment about G: each axle’s load, and the road’s force.', 'Or take moments about one axle’s contact, and put ma at G, h above the road.', 'Check: the two loads add up to the weight.'],
    steps: ($, sig) => {
      const r = axles($);
      return [
        String.raw`At rest the front carries $mg\,\ell_r/L = ${sig(($.m * G * $.lr) / r.L)}$ N and the back $mg\,\ell_f/L = ${sig(($.m * G * $.lf) / r.L)}$ N, with $L = ${sig(r.L)}$ m.`,
        String.raw`The road’s force $ma$ acts $h$ below $G$. To balance its moment, $mah/L = ${sig(r.move)}$ N moves to the ${$.way === 'up' ? 'back' : 'front'} axle.`,
        String.raw`Front: ${sig(r.front)} N. Back: ${sig(r.rear)} N. They add up to $mg = ${sig($.m * G)}$ N.`,
      ];
    },
    // Second: hunt for the front load that leaves no moment about G.
    second($) {
      const F = ($.way === 'up' ? 1 : -1) * $.m * $.a;
      const front = root((N) => N * $.lf + F * $.h - ($.m * G - N) * $.lr, -1e5, 1e5);
      return { front, rear: $.m * G - front };
    },
    cases: [kase('Hibbeler §17.3', { m: 1500, lf: 1.2, lr: 1.4, h: 0.5, a: 3, way: 'up' }, { front: (1500 * (G * 1.4 - 1.5)) / 2.6, rear: (1500 * (G * 1.2 + 1.5)) / 2.6 })],
  }),

  problem({
    id: 'u6.17.thrown', title: 'From sliding to rolling', ...unit({ lab: 'roll-slip', src: 'Hibbeler §17.5', topics: ['roll', 'slip'], principles: ['rigid-newton', 'rolling'] }),
    vars: { shape: choice(['sphere', 'solid ball'], ['disk', 'solid disk, standing on its rim,']), m: range(2, 7, 0.5, 'kg'), R: range(0.08, 0.2, 0.01, 'm'), v0: range(2, 6, 0.5, 'm/s'), mu: range(0.1, 0.35, 0.05, '') },
    text: (T) => String.raw`A ${T.shape} has mass ${T.m} kg and radius ${T.R} m. It is sent along a level floor at ${T.v0} m/s without any spin, so at first it slides. With $\mu=${T.mu}$, find how long it slides, its speed once it rolls, and how far it goes before it rolls.`,
    parts: [
      num('t', ($) => thrown($).t, 's', { label: 'sliding lasts', traps: [
        [($) => $.v0 / ($.mu * G), 'That is the time for a block to stop. Sliding ends sooner, when the rim has caught up with the floor.'],
      ] }),
      num('v', ($) => thrown($).v, 'm/s', { label: 'speed once it rolls', traps: [
        [($) => $.v0 / sqrt(1 + thrown($).k), 'That keeps all of the energy. The skid turns some of it into heat.'],
        [($) => $.v0 / 2, 'That would be right for a hoop, with I = mR². Use this body’s own I.'],
      ] }),
      num('d', ($) => thrown($).d, 'm', { label: 'distance before it rolls', traps: [
        [($) => $.v0 * thrown($).t, 'It slows down on the way. Use the average of its first and last speeds.'],
        [($) => $.v0 ** 2 / (2 * $.mu * G), 'That is where a block would stop. This body starts to roll before then.'],
      ] }),
    ],
    level: 3,
    hints: ['While it slides, friction is μmg, backward. It slows the centre. What does its moment do?', 'Write v(t) and ω(t). Both are straight lines.', 'It rolls from the instant that v = ωR.'],
    steps: ($, sig) => {
      const r = thrown($);
      return [
        String.raw`Forces: $a = -\mu g$, so $v = v_0 - \mu g t$.`,
        String.raw`Moments: $\mu mgR = I\alpha$ with $I = ${sig(r.k)}\,mR^2$, so $\omega R = \mu g t/${sig(r.k)}$.`,
        String.raw`They match when $v_0 = \mu g t\,(1 + 1/${sig(r.k)})$: $t = ${sig(r.t)}$ s.`,
        String.raw`Then $v = v_0/(1+${sig(r.k)}) = ${sig(r.v)}$ m/s, and $d = \tfrac12(v_0+v)t = ${sig(r.d)}$ m. The grip changes the time and not the speed.`,
      ];
    },
    // Second: step the two laws until the contact stops sliding.
    second($) {
      const I = SHAPES[$.shape] * $.m * $.R ** 2;
      const f = $.mu * $.m * G;
      const dt = 2e-6;
      let [v, w, x, t] = [$.v0, 0, 0, 0];
      while (v > w * $.R) { x += v * dt; v -= (f / $.m) * dt; w += ((f * $.R) / I) * dt; t += dt; }
      return { t, v, d: x };
    },
    sim: { scenario: 'thrown', setup(s, $) { Object.assign(s, { shape: $.shape, mass: $.m, radius: $.R, mu: $.mu, v0: $.v0 }); }, read: (c) => ({ t: c.tRoll, v: c.vRoll, d: c.xRoll }) },
    cases: [kase('Hibbeler §17.5', { shape: 'sphere', m: 6, R: 0.11, v0: 3.5, mu: 0.2 }, { t: 1 / (0.2 * G), v: 2.5, d: 3 / (0.2 * G) })],
  }),

  problem({
    id: 'u6.17.drum', title: 'A bucket on a well’s drum', ...unit({ lab: null, src: 'Hibbeler §17.4', topics: ['pin'], principles: ['rigid-newton', 'constraint', 'rect-kin'] }),
    vars: { m: range(5, 20, 1, 'kg'), M: range(10, 50, 5, 'kg'), R: range(0.1, 0.3, 0.05, 'm'), h: range(3, 10, 1, 'm') },
    text: (T) => `A ${T.m} kg bucket hangs from a light rope wound on a solid drum of mass ${T.M} kg and radius ${T.R} m. The drum turns freely on its axle. The bucket is let go from rest. Find its acceleration, the pull of the rope, and its speed after it has fallen ${T.h} m.`,
    parts: [
      num('a', ($) => drum($).a, 'm/s²', { label: 'acceleration', traps: [
        [($) => ($.m * G) / ($.m + $.M), 'A solid drum is ½MR², so at its rim it counts as half its mass.'],
        [() => G, 'That is free fall, with a slack rope. The rope must turn the drum.'],
      ] }),
      num('T', ($) => drum($).T, 'N', { label: 'pull of the rope', traps: [
        [($) => $.m * G, 'The bucket speeds up downward, so the rope pulls with less than its weight.'],
        [($) => $.m * (G + drum($).a), 'Check the sign. The bucket speeds up downward: mg − T = ma.'],
      ] }),
      num('v', ($) => drum($).v, 'm/s', { label: 'speed', traps: [
        [($) => sqrt(2 * G * $.h), 'That is free fall. The drum takes a share of the energy.'],
      ] }),
    ],
    level: 2,
    hints: ['Two bodies, two free-body diagrams: the bucket and the drum.', 'The rope’s pull is what turns the drum: TR = Iα.', 'The rope does not slip, so a = αR.'],
    steps: ($, sig) => {
      const r = drum($);
      return [
        String.raw`Bucket: $mg - T = ma$. Drum: $TR = \tfrac12MR^2\,(a/R)$, so $T = \tfrac12Ma$.`,
        String.raw`Together: $a = \dfrac{mg}{m+M/2} = ${sig(r.a)}$ m/s². The radius cancels.`,
        String.raw`$T = \tfrac12(${$.M})(${sig(r.a)}) = ${sig(r.T)}$ N, and $v = \sqrt{2ah} = ${sig(r.v)}$ m/s.`,
      ];
    },
    // Second: hunt for the pull that gives both bodies one acceleration. Then the energy of the fall.
    second($) {
      const I = 0.5 * $.M * $.R ** 2;
      const T = root((q) => ((q * $.R) / I) * $.R - (G - q / $.m), 0, $.m * G);
      return { T, a: G - T / $.m, v: sqrt(($.m * G * $.h) / (0.5 * $.m + (0.5 * I) / $.R ** 2)) };
    },
    cases: [kase('Hibbeler §17.4', { m: 10, M: 20, R: 0.2, h: 4 }, { a: G / 2, T: 5 * G, v: sqrt(4 * G) })],
  }),

  problem({
    id: 'u6.17.struck', title: 'A bar struck as it hangs', ...unit({ lab: null, src: 'Hibbeler §17.4', topics: ['pin'], principles: ['rigid-newton', 'inertia'] }),
    vars: { m: range(1, 6, 0.5, 'kg'), L: range(0.6, 1.8, 0.2, 'm'), f: choice([0.25, 'a quarter of the way'], [0.5, 'half way'], [0.8, 'four fifths of the way'], [0.9, 'nine tenths of the way']), P: range(40, 200, 20, 'N') },
    derive: ($) => ({ q: Number($.f) * $.L }),
    text: (T, $, sig) => `A uniform bar of mass ${T.m} kg and length ${T.L} m hangs at rest from a pin at its top. A level force of ${T.P} N is applied ${T.f} down the bar, ${sig($.q)} m below the pin. At that instant, find the bar’s angular acceleration, and the level force of the pin on the bar. Take the way the force points as positive.`,
    parts: [
      num('al', ($) => struck($).al, 'rad/s²', { label: 'angular acceleration', traps: [
        [($) => (12 * $.P * $.q) / ($.m * $.L ** 2), 'That uses mL²/12, the inertia about the middle. The bar turns about the pin: mL²/3.'],
        [($) => (3 * $.P * $.L) / ($.m * $.L ** 2), 'The arm is the distance from the pin to the force, not the whole bar.'],
      ] }),
      num('O', ($) => struck($).O, 'N', { label: 'level force of the pin', traps: [
        [($) => -$.P, 'That would hold the mass centre still. It accelerates at αL/2.'],
        [($) => -struck($).O, 'Check the sign: P + O = m(αL/2). The pin supplies what the force does not.'],
      ] }),
    ],
    level: 2,
    hints: ['Take moments about the pin. Its own force has no moment there.', 'The mass centre moves with a_G = αL/2. Which level forces give it that?', 'O can point either way. It is zero when the force acts two thirds of the way down.'],
    steps: ($, sig) => {
      const r = struck($);
      return [
        String.raw`About the pin: $Pq = \tfrac13mL^2\alpha$, so $\alpha = ${sig(r.al)}$ rad/s².`,
        String.raw`The mass centre: $a_G = \alpha L/2 = ${sig((r.al * $.L) / 2)}$ m/s², which takes $ma_G = ${sig(($.m * r.al * $.L) / 2)}$ N.`,
        String.raw`$P + O = ma_G$, so $O = ${sig(r.O)}$ N: ${r.O < 0 ? 'the pin pushes back against the blow' : 'the pin pushes the same way as the blow'}.`,
      ];
    },
    // Second: moments about G and forces, as two equations in α and O.
    second($) {
      const IG = ($.m * $.L ** 2) / 12;
      // IG α + (L/2) O = P (q − L/2), and (m L/2) α − O = P.
      const [a, b, c, d] = [IG, $.L / 2, ($.m * $.L) / 2, -1];
      const [e, f] = [$.P * ($.q - $.L / 2), $.P];
      const D = a * d - b * c;
      return { al: (e * d - b * f) / D, O: (a * f - c * e) / D };
    },
    cases: [kase('Hibbeler §17.4', { m: 2, L: 1.2, f: 0.5, P: 40 }, { al: 25, O: -10 })],
  }),

  problem({
    id: 'u6.17.bob', title: 'A rod with a ball at its end', ...unit({ lab: 'pendulum', src: 'Hibbeler §17.4', topics: ['pin', 'composite'], principles: ['rigid-newton', 'inertia'] }),
    vars: { M: range(1, 6, 0.5, 'kg'), mb: range(1, 6, 0.5, 'kg'), L: range(0.6, 1.6, 0.1, 'm'), r: range(0.05, 0.15, 0.01, 'm'), theta: range(20, 90, 10, 'deg') },
    text: (T) => `A uniform ${T.M} kg rod, ${T.L} m long, is pinned at one end. The centre of a solid ${T.mb} kg ball of radius ${T.r} m is fixed at its other end. The rod is let go from rest at ${T.theta}° from hanging straight down. Find the inertia about the pin, the angular acceleration, and the size of the pin’s force at that instant.`,
    parts: [
      num('IO', ($) => bob($).IO, 'kg·m²', { label: 'inertia about the pin', traps: [
        [($) => ($.M * $.L ** 2) / 12 + $.mb * (0.4 * $.r ** 2 + $.L ** 2), 'The rod turns about its end, so its share is ML²/3.'],
        [($) => ($.M * $.L ** 2) / 3 + 0.4 * $.mb * $.r ** 2, 'That is the ball about its own centre. Move it to the pin: add mL².'],
      ] }),
      num('al', ($) => bob($).al, 'rad/s²', { label: 'angular acceleration', traps: [
        [($) => (($.M + $.mb) * G * sin($.theta * DEG) * $.L) / bob($).IO, 'The rod’s weight acts at its middle, half as far from the pin as the ball’s.'],
      ] }),
      num('pin', ($) => bob($).pin, 'N', { label: 'pin force', tol: 0.02, traps: [
        [($) => bob($).m * G, 'The pin does not carry the whole weight, because the mass centre is accelerating.'],
      ] }),
    ],
    level: 3,
    hints: ['Move each part’s inertia to the pin before you add.', 'Each weight has its own arm about the pin.', 'At rest there is no acceleration toward the pin. Along the rod the pin balances the weight, and across it the pin makes up the difference.'],
    steps: ($, sig) => {
      const r = bob($);
      return [
        String.raw`$I_O = \tfrac13ML^2 + \tfrac25mr^2 + mL^2 = ${sig(r.IO)}\ \mathrm{kg\cdot m^2}$.`,
        String.raw`$(ML/2 + mL)\,g\sin\theta = I_O\alpha$, so $\alpha = ${sig(r.al)}$ rad/s².`,
        String.raw`Along the rod nothing accelerates: $O_n = (M+m)g\cos\theta = ${sig(r.along)}$ N.`,
        String.raw`Across it: $O_t = (M+m)g\sin\theta - (ML/2+mL)\alpha = ${sig(r.across)}$ N. Together, $O = ${sig(r.pin)}$ N.`,
      ];
    },
    // Second: the rod as many small masses and the ball as one body, and the forces that move them all.
    second($) {
      const th = $.theta * DEG;
      const n = 4000;
      let [I, moment, px, py] = [0.4 * $.mb * $.r ** 2, 0, 0, 0];
      const bits = [[$.mb, $.L], ...Array.from({ length: n }, (_, i) => [$.M / n, ((i + 0.5) / n) * $.L])];
      for (const [m, s] of bits) { I += m * s * s; moment += m * G * s * sin(th); }
      const al = moment / I;
      for (const [m, s] of bits) { px -= m * al * s * cos(th); py += m * (G - al * s * sin(th)); }
      return { IO: I, al, pin: hypot(px, py) };
    },
    sim: { scenario: 'bob', setup(s, $) { Object.assign(s, { mass: $.M, bobM: $.mb, length: $.L, bobR: $.r, theta: $.theta, omega: 0 }); }, read: (c) => ({ IO: c.IO, al: c.alpha, pin: c.pin }) },
    cases: [kase('Hibbeler §17.4', { M: 3, mb: 1, L: 1, r: 0.1, theta: 90 }, { IO: 2.004, al: (2.5 * G) / 2.004, pin: 4 * G - (2.5 * 2.5 * G) / 2.004 })],
  }),

  problem({
    id: 'u6.17.drive', title: 'The quickest start a car can make', ...unit({ lab: null, src: 'Hibbeler §17.3', topics: ['crate'], principles: ['rigid-newton'] }),
    vars: { end: choice(['rear', 'back'], ['front', 'front']), m: range(1100, 1900, 100, 'kg'), lf: range(1, 1.5, 0.1, 'm'), lr: range(1, 1.5, 0.1, 'm'), h: range(0.45, 0.7, 0.05, 'm'), mu: range(0.6, 1, 0.05, '') },
    valid: ($) => { const r = drive($); return r.back ? r.a * $.h < 0.95 * G * $.lr : true; },
    text: (T) => String.raw`A ${T.m} kg car has its mass centre ${T.h} m above the road, ${T.lf} m behind the front axle and ${T.lr} m ahead of the back axle. Only its ${T.end} wheels are driven, and the tyres have $\mu=${T.mu}$. The engine is strong enough to spin them. Find the greatest acceleration on a level road, and the load on the driven axle then.`,
    parts: [
      num('a', ($) => drive($).a, 'm/s²', { label: 'greatest acceleration', traps: [
        [($) => $.mu * G, 'That needs the whole weight on the driven wheels. They carry only part of it.'],
        [($) => drive($).rest, 'That uses the load at rest. Speeding up moves load from the front axle to the back.'],
      ] }),
      num('N', ($) => drive($).N, 'N', { label: 'load on the driven axle', traps: [
        [($) => ($.m * drive($).rest) / $.mu, 'That is the load at rest. Speeding up moves load from the front axle to the back.'],
        [($) => $.m * G - drive($).N, 'That is the other axle. The driven one is the one whose μN pushes the car.'],
      ] }),
    ],
    level: 3,
    hints: ['The push at the driven wheels is at most μN. What is N while the car accelerates?', 'The loads come from ΣM about G = 0, with the push acting h below G.', 'N depends on a, and a depends on N. Solve the two together.'],
    steps: ($, sig) => {
      const r = drive($);
      return [
        r.back ? String.raw`Back axle load: $N = m\,(g\ell_f + ah)/L$, with $L = ${sig(r.L)}$ m.` : String.raw`Front axle load: $N = m\,(g\ell_r - ah)/L$, with $L = ${sig(r.L)}$ m.`,
        r.back ? String.raw`At the limit $\mu N = ma$: $a = \dfrac{\mu g\ell_f}{L-\mu h} = ${sig(r.a)}$ m/s².` : String.raw`At the limit $\mu N = ma$: $a = \dfrac{\mu g\ell_r}{L+\mu h} = ${sig(r.a)}$ m/s².`,
        String.raw`$N = ma/\mu = ${sig(r.N)}$ N. At rest that axle carried ${sig(($.m * r.rest) / $.mu)} N, so speeding up ${r.back ? 'helps its grip' : 'takes away some of its grip'}.`,
      ];
    },
    // Second: press harder in rounds. Each round takes the load from the last acceleration, until they agree.
    second($) {
      const L = $.lf + $.lr;
      let a = 0;
      let N = 0;
      for (let i = 0; i < 400; i++) {
        const front = root((q) => q * $.lf + $.m * a * $.h - ($.m * G - q) * $.lr, -1e5, 1e5);
        N = $.end === 'rear' ? $.m * G - front : front;
        a += 0.5 * (($.mu * N) / $.m - a);
      }
      return L > 0 ? { a, N } : null;
    },
    cases: [kase('Hibbeler §17.3', { end: 'rear', m: 1500, lf: 1.2, lr: 1.4, h: 0.5, mu: 0.8 }, { a: (0.8 * G * 1.2) / 2.2, N: (1500 * G * 1.2) / 2.2 })],
  }),

  problem({
    id: 'u6.17.spin-down', title: 'Finding an inertia by letting it run down', ...unit({ lab: null, src: 'Hibbeler §17.4', topics: ['inertia', 'pin'], principles: ['rigid-newton', 'inertia'] }),
    vars: { m: range(20, 120, 10, 'kg'), M: range(1, 6, 0.5, 'N·m'), n1: range(600, 1500, 100, 'rpm'), n2: range(100, 500, 100, 'rpm'), t: range(20, 90, 5, 's') },
    valid: ($) => { const k = down($).k; return k > 0.1 && k < 0.6; },
    text: (T) => `A ${T.m} kg rotor is brought up to speed and its motor is switched off. Friction in the bearings is a steady ${T.M} N·m. The rotor slows from ${T.n1} rpm to ${T.n2} rpm in ${T.t} s. Find its inertia about the shaft, its radius of gyration, and how many turns it made in that time.`,
    parts: [
      num('I', ($) => down($).I, 'kg·m²', { label: 'inertia', traps: [
        [($) => ($.M * $.t) / ($.n1 - $.n2), 'The change of speed must be in rad/s: multiply rpm by 2π/60.'],
        [($) => ($.M * $.t) / ($.n1 * RPM), 'It did not stop. Use the change in speed.'],
      ] }),
      num('k', ($) => down($).k, 'm', { label: 'radius of gyration', traps: [
        [($) => down($).I / $.m, 'I = mk², so take the square root.'],
      ] }),
      num('turns', ($) => down($).turns, 'turns', { label: 'turns made', traps: [
        [($) => ($.n1 * $.t) / 60, 'It was slowing all the while. Use the average of its two speeds.'],
      ] }),
    ],
    level: 2,
    hints: ['A steady torque gives a steady α.', 'α is the change of ω over the time. Then I = M/α.', 'The turns come from the average speed.'],
    steps: ($, sig) => {
      const r = down($);
      return [
        String.raw`$\alpha = (${$.n1}-${$.n2})(2\pi/60)/${$.t} = ${sig(r.al)}$ rad/s², slowing.`,
        String.raw`$I = M/\alpha = ${sig(r.I)}\ \mathrm{kg\cdot m^2}$, and $k = \sqrt{I/m} = ${sig(r.k)}$ m.`,
        String.raw`The average speed is ${sig(($.n1 + $.n2) / 2)} rpm, so it makes ${sig(r.turns)} turns.`,
      ];
    },
    // Second: the work of friction is the energy lost, over the angle found by stepping the speed down.
    second($) {
      const [w1, w2] = [$.n1 * RPM, $.n2 * RPM];
      const n = 20000;
      let angle = 0;
      for (let i = 0; i < n; i++) angle += (w1 + ((w2 - w1) * (i + 0.5)) / n) * ($.t / n);
      const I = (2 * $.M * angle) / (w1 ** 2 - w2 ** 2);
      return { I, k: sqrt(I / $.m), turns: angle / (2 * PI) };
    },
    cases: [kase('Hibbeler §17.4', { m: 50, M: PI, n1: 1000, n2: 400, t: 40 }, { I: 2, k: 0.2, turns: 466.6666666666667 })],
  }),

  problem({
    id: 'u6.17.least-grip', title: 'The least grip that rolls', ...unit({ lab: 'roll-slip', src: 'Hibbeler §17.5', topics: ['roll', 'slip'], principles: ['rigid-newton', 'rolling'] }),
    vars: { shape: SHAPE, find: choice(['mu', 'μ'], ['theta', 'slope']), theta: range(10, 45, 5, 'deg'), mu: range(0.1, 0.45, 0.05, '') },
    text: (T, $) => ($.find === 'mu'
      ? `A ${T.shape} is let go on a ${T.theta}° slope. Find the least coefficient of friction for which it rolls without slipping, and its acceleration then.`
      : String.raw`A ${T.shape} is let go on a slope with $\mu=${T.mu}$. Find the steepest slope on which it rolls without slipping, and its acceleration there.`),
    parts: [
      num('q', ($) => least($).q, ($) => ($.find === 'mu' ? '' : 'deg'), { label: ($) => ($.find === 'mu' ? 'least μ' : 'steepest slope'), traps: [
        [($) => ($.find === 'mu' ? tan($.theta * DEG) : atan($.mu) / DEG), 'That is the limit for a block that must not slide at all. A rolling body moves, so it needs less grip.'],
        [($) => ($.find === 'mu' ? tan($.theta * DEG) / (1 + least($).k) : atan($.mu * (1 + least($).k)) / DEG), 'Friction’s share of the pull down the slope is k/(1 + k). The rest, 1/(1 + k), speeds up the centre.'],
      ] }),
      num('a', ($) => least($).a, 'm/s²', { label: 'acceleration', traps: [
        [($) => G * sin(least($).th * DEG), 'That is a slide with no friction. Divide by 1 + k, because the body must be spun up too.'],
      ] }),
    ],
    level: 2,
    hints: ['Down the slope: mg sin θ − f = ma. About the centre: fR = Iα.', 'It rolls, so α = a/R. Find f.', 'At the limit, f = μmg cos θ. The mass and the radius cancel.'],
    steps: ($, sig) => {
      const r = least($);
      return [
        String.raw`With $k = I/(mR^2) = ${sig(r.k)}$, rolling needs $f = \dfrac{k}{1+k}\,mg\sin\theta$.`,
        String.raw`The ground gives at most $\mu mg\cos\theta$, so $\mu = \dfrac{k}{1+k}\tan\theta$ at the limit.`,
        $.find === 'mu' ? String.raw`$\mu = ${sig(r.q)}$.` : String.raw`$\tan\theta = \mu\,(1+k)/k$, so $\theta = ${sig(r.q)}^\circ$.`,
        String.raw`$a = g\sin\theta/(1+k) = ${sig(r.a)}$ m/s².`,
      ];
    },
    // Second: let it go on one slope after another and see when it starts to slip.
    second($) {
      const slips = (theta, mu) => slopeRun({ m: 1, R: 0.2, k: SHAPES[$.shape], theta, mu, D: 1 }).at(0).mode === 'slip';
      const q = $.find === 'mu' ? root((mu) => (slips($.theta, mu) ? -1 : 1), 0, 3) : root((th) => (slips(th, $.mu) ? 1 : -1), 0, 89);
      const [theta, mu] = $.find === 'mu' ? [$.theta, q + 1e-6] : [q - 1e-6, $.mu];
      const run = slopeRun({ m: 1, R: 0.2, k: SHAPES[$.shape], theta, mu, D: 1 });
      return { q, a: (2 * run.at(0.2).x) / 0.04 };
    },
    sim: { scenario: 'disk', setup(s, $) { Object.assign(s, { shape: $.shape, theta: least($).th, mu: $.find === 'mu' ? least($).q + 1e-9 : $.mu + 1e-9, asks: $.find }); }, read: (c, s, $) => ({ q: $.find === 'mu' ? c.muMin : c.steepest, a: c.a }) },
    cases: [kase('Hibbeler §17.5', { shape: 'disk', find: 'mu', theta: 30, mu: 0.3 }, { q: tan(30 * DEG) / 3, a: G / 3 })],
  }),

  problem({
    id: 'u6.17.stick-ask', title: 'A falling stick and a falling coin', ...unit({ kind: 'conceptual', lab: 'pendulum', src: 'Hibbeler §17.4', topics: ['pin'], principles: ['rigid-newton', 'inertia'] }),
    vars: { at: choice([1, 'at its free end'], [2 / 3, 'two thirds of the way from the pin'], [0.5, 'at its middle'], [0.8, 'four fifths of the way from the pin']) },
    text: (T) => `A uniform stick is pinned at one end and held level. A coin is held touching its underside, ${T.at}. The stick and the coin are let go at the same instant. What happens just after?`,
    parts: [pick('ans', 'just after, the coin', [
      ['left', 'is pushed down by the stick', 'The stick would have to start faster than g there, and a coin falls at only g. The place where the two are equal is two thirds of the way out.'],
      ['same', 'stays touching, with no push', 'That needs xα = g. With α = 3g/2L, it is true only two thirds of the way out.'],
      ['ahead', 'falls away from the stick', 'The stick would have to start slower than g there. That is true nearer the pin than two thirds of the way.'],
    ], ($) => { const x = 1.5 * Number($.at); return abs(x - 1) < 1e-9 ? 'same' : x > 1 ? 'left' : 'ahead'; })],
    level: 2,
    hints: ['Let go level, a pinned stick has α = 3g/(2L).', 'A place x from the pin starts down at xα. Compare that with g.'],
    steps: ($, sig) => [String.raw`About the pin, $mg(L/2) = \tfrac13mL^2\alpha$, so $\alpha = 3g/(2L)$.`, String.raw`At the coin the stick starts down at $x\alpha = ${sig(1.5 * Number($.at))}\,g$. The coin alone falls at $g$.`],
    // Second: the stick as a row of small masses.
    second($) {
      let [I, moment] = [0, 0];
      for (let i = 0; i < 1000; i++) { const s = (i + 0.5) / 1000; I += s * s; moment += s; }
      const x = (Number($.at) * moment) / I;
      return { ans: abs(x - 1) < 1e-3 ? 'same' : x > 1 ? 'left' : 'ahead' };
    },
    sim: { scenario: 'bar', setup(s) { Object.assign(s, { length: 1, mass: 0.2, theta: 90 }); } },
    cases: [kase('Hibbeler §17.4', { at: 1 }, { ans: 'left' })],
  }),

  problem({
    id: 'u6.17.truck-ask', title: 'Making a load safer', ...unit({ kind: 'conceptual', lab: 'tip-slide', src: 'Hibbeler §17.3', topics: ['crate'], principles: ['rigid-newton'] }),
    vars: { change: choice(['mass', 'Heavier goods are packed in it, evenly, until its mass is double.'], ['side', 'It is laid on its side.'], ['grip', 'A rubber mat is put under it, which doubles μ.'], ['tall', 'A second crate, the same, is strapped on top of it.']) },
    text: (T) => `A uniform crate stands on a truck’s bed. It is twice as tall as it is wide. When the truck brakes hard, the crate tips before it slides. ${T.change} What happens to the hardest braking it can take?`,
    parts: [pick('ans', 'the hardest braking is now', [
      ['more', 'more', 'It tips at gb/h. That rises only if the base gets wider or the crate lower.'],
      ['same', 'the same', 'It tips at gb/h. That stays the same only if neither the width nor the height changes.'],
      ['less', 'less', 'It tips at gb/h. That falls only if the crate gets taller or its base narrower.'],
    ], ($) => ({ side: 'more', tall: 'less' })[$.change] || 'same')],
    level: 2,
    hints: ['Which limit does it meet, and what is in the formula for that limit?', 'It tips when N reaches the front edge: a = gb/h.'],
    steps: ($) => ['It tips at a = gb/h. The mass and μ are not in that.', { mass: 'Twice the mass has twice the weight to hold it down and needs twice the friction to slow it. Nothing changes.', side: 'Now it is wider than it is tall, so b/h goes from ½ to 2. It takes much more, until it slides.', grip: 'It never got as far as sliding, so more grip does not help.', tall: 'The height doubles over the same base, so it tips at half the braking.' }[$.change]],
    // Second: run both crates on a bed that brakes harder and harder.
    second($) {
      const hardest = (s) => { const r = pushRun({ truck: true, ...s }); return r.pushAt(r.tGo) / s.m; };
      const was = { m: 20, b: 0.4, h: 0.8, mu: 0.7 };
      const now = { ...was, ...{ mass: { m: 40 }, side: { b: 0.8, h: 0.4 }, grip: { mu: 1.4 }, tall: { m: 40, h: 1.6 } }[$.change] };
      const d = hardest(now) - hardest(was);
      return { ans: abs(d) < 1e-9 ? 'same' : d > 0 ? 'more' : 'less' };
    },
    sim: { scenario: 'truck', setup(s) { Object.assign(s, { b: 0.4, h: 0.8, mu: 0.7 }); } },
    cases: [kase('Hibbeler §17.3', { change: 'mass' }, { ans: 'same' })],
  }),

  problem({
    id: 'u6.17.thrown-ask', title: 'How long the skid lasts', ...unit({ kind: 'conceptual', lab: 'roll-slip', src: 'Hibbeler §17.5', topics: ['slip'], principles: ['rigid-newton', 'rolling'] }),
    vars: { change: choice(['speed', 'It is sent off twice as fast.'], ['grip', 'The floor has twice the μ.'], ['mass', 'The ball has twice the mass and the same size.'], ['size', 'The ball has twice the radius and the same mass.']) },
    text: (T) => `A bowling ball is sent along a level floor without any spin. It skids, and after a while it rolls. Now one thing is changed. ${T.change} The skid lasts:`,
    parts: [pick('ans', 'the skid lasts', [
      ['2', 'twice as long', 'The time is 2v₀/(7μg). It doubles when the ball starts twice as fast.'],
      ['1', 'as long as before', 'The time is 2v₀/(7μg). It is unchanged by anything that is not in that.'],
      ['half', 'half as long', 'The time is 2v₀/(7μg). It halves when the grip doubles.'],
    ], ($) => ({ speed: '2', grip: 'half' })[$.change] || '1')],
    level: 2,
    hints: ['Friction slows the ball at μg. What is missing from that?', 'The rim’s speed grows at μmgR²/I. For a ball that is (5/2)μg.'],
    steps: ($) => ['The centre slows at μg and the rim’s speed grows at (5/2)μg. Neither has the mass or the radius in it.', `They meet after 2v₀/(7μg). ${{ speed: 'Twice the speed takes twice the time.', grip: 'Twice the grip takes half the time.', mass: 'Twice the mass has twice the friction and twice the inertia.', size: 'Twice the radius gives friction twice the arm. The inertia is four times as much, but the rim is twice as far out.' }[$.change]}`],
    // Second: run the two throws.
    second($) {
      const last = (s) => slopeRun({ k: 0.4, theta: 0, D: 40, ...s }).tRoll;
      const was = { m: 6, R: 0.11, mu: 0.1, v0: 4 };
      const x = last({ ...was, ...{ speed: { v0: 8 }, grip: { mu: 0.2 }, mass: { m: 12 }, size: { R: 0.22 } }[$.change] }) / last(was);
      return { ans: abs(x - 2) < 1e-6 ? '2' : abs(x - 1) < 1e-6 ? '1' : 'half' };
    },
    sim: { scenario: 'thrown', setup(s) { Object.assign(s, { mu: 0.1, v0: 4 }); } },
    cases: [kase('Hibbeler §17.5', { change: 'speed' }, { ans: '2' })],
  }),

  problem({
    id: 'u6.17.rope-ask', title: 'A weight on a rope, or a hand', ...unit({ kind: 'conceptual', lab: null, src: 'Hibbeler §17.4', topics: ['pin'], principles: ['rigid-newton'] }),
    vars: { ask: choice(['alpha', 'has the greater angular acceleration'], ['pull', 'has the greater pull in its rope'], ['time', 'takes longer to reach a given speed']) },
    text: (T) => `Two drums are the same, and each has a rope wound on it. A 10 kg weight hangs from the first rope and is let go. A hand pulls the second rope with a steady 98.1 N, which is the weight of 10 kg. Which drum ${T.ask}?`,
    parts: [pick('ans', 'it is the drum with', [
      ['load', 'the hanging weight', 'The weight must speed itself up as well as the drum, so its rope pulls with less than 98.1 N.'],
      ['hand', 'the hand', 'The hand’s whole 98.1 N reaches the drum. Behind the hanging rope there is a mass that must speed up too.'],
      ['same', 'neither: they are alike', 'They would be alike if the hanging rope pulled with the full weight. It does so only while nothing accelerates.'],
    ], ($) => ($.ask === 'time' ? 'load' : 'hand'))],
    level: 1,
    hints: ['Draw the hanging weight by itself. It speeds up downward, so is the rope’s pull equal to its weight?', 'α = TR/I for each drum.'],
    steps: ($) => ['The weight speeds up downward, so mg − T = ma, and T is less than 98.1 N.', $.ask === 'time' ? 'Less pull means less α, so the drum with the weight takes longer.' : 'The hand pulls with all 98.1 N, so its drum has the greater pull and the greater α.'],
    // Second: step both drums from rest.
    second($) {
      const [I, R, m] = [0.4, 0.2, 10];
      const pull = root((T) => (T * R * R) / I - (G - T / m), 0, m * G);
      const [a, b] = [(pull * R) / I, (m * G * R) / I];
      const more = (x, y) => (abs(x - y) < 1e-9 ? 'same' : x > y ? 'load' : 'hand');
      return { ans: { alpha: more(a, b), pull: more(pull, m * G), time: more(1 / a, 1 / b) }[$.ask] };
    },
    cases: [kase('Hibbeler §17.4', { ask: 'alpha' }, { ans: 'hand' })],
  }),

  problem({
    id: 'u6.17.axle-ask', title: 'Which way the load moves', ...unit({ kind: 'conceptual', lab: null, src: 'Hibbeler §17.3', topics: ['crate'], principles: ['rigid-newton'] }),
    vars: { does: choice(['start', 'pulls away from a light'], ['stop', 'brakes for a light'], ['cruise', 'holds a steady 25 m/s on a level road, with air drag left out'], ['back', 'starts to reverse out of a parking space']) },
    text: (T) => `A car ${T.does}. Compare the load on its front axle with the load when it is parked.`,
    parts: [pick('ans', 'the front axle carries', [
      ['more', 'more', 'The front gains load when the car’s acceleration points toward its back: when it brakes, or starts to reverse.'],
      ['same', 'the same', 'The loads are as they were parked only when the car does not accelerate.'],
      ['less', 'less', 'The front loses load when the car’s acceleration points toward its front.'],
    ], ($) => ({ start: 'less', cruise: 'same' })[$.does] || 'more')],
    level: 1,
    hints: ['Which way does the car’s acceleration point? Speed alone does not matter.', 'The road’s force acts below the mass centre. The axles must balance its moment.'],
    steps: ($) => ['The load that moves is mah/L, and it moves away from the way the acceleration points.', { start: 'The acceleration points forward, so load moves to the back.', stop: 'The acceleration points backward, so load moves to the front.', cruise: 'There is no acceleration, so nothing moves, at any speed.', back: 'It speeds up toward its back, so load moves to the front.' }[$.does]],
    // Second: solve the moments about G with the road's force either way.
    second($) {
      const [m, lf, lr, h] = [1500, 1.2, 1.4, 0.5];
      const front = (a) => root((N) => N * lf + m * a * h - (m * G - N) * lr, -1e5, 1e5);
      const d = front({ start: 3, stop: -3, cruise: 0, back: -2 }[$.does]) - front(0);
      return { ans: abs(d) < 1e-6 ? 'same' : d > 0 ? 'more' : 'less' };
    },
    cases: [kase('Hibbeler §17.3', { does: 'stop' }, { ans: 'more' })],
  }),
];

export default chains;
