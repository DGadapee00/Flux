/**
 * Shows why two bodies come to one temperature. Heat passes from one to the other, and the graph adds up
 * their entropies for every amount that could have passed. The total is a hill. Its top is where the two
 * temperatures are equal, so the bodies climb to it from either side and stop.
 *
 * The bodies are the ones of Unit 2's quench. The metal's specific heat is OpenStax UP2 §1.4's, held
 * constant. Water's is IAPWS-IF97 at one atmosphere. The contact G is chosen: it sets the time and not
 * the end. compute() uses C ln(T/T₀) for each body. verify() steps the heat by RK4 and adds up Q/T.
 */
import { fromC, incompressibleDeltaS, toC, waterTP } from '@flux/subjects/thermo';
import { equilibrate } from '@flux/subjects/thermo/closed.js';
import { integrate } from '@flux/subjects/math/ode.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock, holdStart } from '@flux/shells/scene/clock.js';
import { CSS, M, createStage, fatLine, grip, updateFatLine } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total } from '../scene/lab.js';
import { num } from '../scene/units.js';

const { abs, max, min } = Math;
const ATM = 101325;
const scenarios = [
  { id: 'steel', short: 'Steel part', name: "Unit 2's hot steel part in water", a: 'steel', b: 'water', m1: 5, c1: 452, T1: fromC(450), m2: 4, c2: null, T2: fromC(20), G: 100, q0: 0 },
  { id: 'blocks', short: 'Two copper blocks', name: 'Two equal blocks of copper', a: 'hot block', b: 'cold block', m1: 1, c1: 387, T1: fromC(200), m2: 1, c2: 387, T2: fromC(0), G: 20, q0: 0 },
  { id: 'mix', short: 'Hot and cold water', name: 'Hot water poured into cold', a: 'hot water', b: 'cold water', m1: 2, c1: 4190, T1: fromC(80), m2: 3, c2: 4190, T2: fromC(10), G: 900, q0: 0 },
];
const params = (s) => ({ C1: s.m1 * s.c1, T1: s.T1, C2: s.m2 * (s.c2 ?? waterTP(fromC(min(95, toC(s.T2) + 15)), ATM).cp), T2: s.T2, G: s.G });
const level = (p) => (p.C1 * p.T1 + p.C2 * p.T2) / (p.C1 + p.C2);
/** Heat that has passed in all, when it stops. */
const crossed = (p) => p.C1 * (p.T1 - level(p));
/** Past the top as far as the picture goes. The hot body stays well above absolute zero, and water below 99 °C. */
const reach = (s, p) => min(1.75 * crossed(p), p.C1 * (p.T1 - 0.6 * level(p)), s.b.includes('water') ? p.C2 * (fromC(99) - p.T2) : Infinity);
const parts = (p, Q) => [incompressibleDeltaS(p.C1, p.T1, p.T1 - Q / p.C1), incompressibleDeltaS(p.C2, p.T2, p.T2 + Q / p.C2)];
const settle = (s) => { const p = params(s); return (6 * p.C1 * p.C2) / (p.G * (p.C1 + p.C2)); };
const time = clock({ end: settle, watch: 7 });
const N = 220;

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, { x: { name: 'heat passed', unit: 'kJ', times: 1e-3, n: 5, at: [-4.4, 4.4] }, y: { name: 'entropy change', unit: 'J/K', n: 6, at: [-2.6, 2.9] } });
  const line = (n, color, width, opacity, answer = false) => stage.add(fatLine(new Array(n * 3).fill(0), { color, width, opacity }), answer);
  const hill = createTrace(stage, N);
  hill.dot.scale.setScalar(1.25);
  const start = stage.bead(0.1, M.white, false);
  return {
    stage, win, hill, start, grip: grip(hill.dot, 0.6),
    a: line(N, M.red, 2.6, 0.85), b: line(N, M.blue, 2.6, 0.85), peak: line(2, M.teal, 1.8, 0.7, true), shape: line(N, M.yellow, 2.6, 0.7),
    tags: {
      setup: stage.tag('', { cls: 'part', rank: 8, given: true }),
      now: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
      a: stage.tag('', { cls: 'part', color: CSS.red, rank: 7, answer: true }),
      b: stage.tag('', { cls: 'part', color: CSS.blue, rank: 7, answer: true }),
      peak: stage.tag('', { cls: 'part', color: CSS.teal, rank: 6, answer: true }),
      names: [CSS.red, CSS.blue, CSS.yellow].map((color) => stage.tag('', { cls: 'part', color, rank: 7, given: true })),
      hint: stage.tag('Drag it, then let go', { cls: 'hint', rank: 8 }),
    },
    offered: true,
  };
}
const deg = (T) => `${String(Number(toC(T).toFixed(1))).replace('-', '−')} °C`;
const kJ = (J) => `${num(J / 1e3)} kJ`;
const perK = (v) => `${num(v)} J/K`;

export default defineScene({
  id: 'equilibrium', exam: 'u5', title: 'Coming to rest', hint: 'Drag the dot along the hill, and let go.', gapLimit: 1e-5, scenarios,
  scene: {
    views: { graph: { label: 'Entropy and heat', flat: true, dir: [0, 0, 1], at: [-0.2, 0, 0], w: 5.6, h: 3.9 } },
    hand: {
      parts: (h) => [{ grip: h.grip, axis: 'x' }],
      down(s, h) { h.offered = false; Object.assign(s.run, { playing: false, stopAt: null, touched: true }); },
      move(s, h, v) {
        const p = params(s);
        s.q0 = min(reach(s, p), max(0, h.win.inv('x', v)));
        holdStart(s);
        h.moved = true;
      },
      up(s, h) { if (h.moved) s.run.playing = true; h.moved = false; },
    },
  },
  sliders: [
    ['T1', 'Hot body at the start (°C)', (s) => (s.a === 'steel' ? [100, 600, 5] : s.a === 'hot water' ? [30, 95, 1] : [20, 400, 5]), CSS.red],
    ['m1', 'Mass of the hot body (kg)', (s) => (s.a === 'steel' ? [1, 6, 0.1] : [0.2, 6, 0.1]), CSS.red],
    ['m2', 'Mass of the cold body (kg)', (s) => (s.a === 'steel' ? [4, 30, 0.5] : [0.2, 6, 0.1]), CSS.blue],
  ],
  get: (s, key) => Number((key === 'T1' ? toC(s.T1) : s[key]).toFixed(2)),
  set(s, key, value) {
    s[key] = key === 'T1' ? fromC(value) : value;
    s.q0 = 0;
    s.t = settle(s);
    s.run.playing = false;
  },
  note: 'Drag the yellow dot to either side of the top, and let go.',
  ...time,
  sweep: (s) => (s.a === 'steel' ? { key: 'm2', lo: 4, hi: 30 } : { key: 'm2', lo: 0.2, hi: 6 }),
  compute(s) {
    const p = params(s);
    const t = min(s.t ?? Infinity, settle(s));
    const q0 = s.q0 || 0;
    const from = { ...p, T1: p.T1 - q0 / p.C1, T2: p.T2 + q0 / p.C2 };
    const r = equilibrate(from, t);
    const Q = q0 + r.Q;
    const [dsHot, dsCold] = parts(p, Q);
    const Tf = level(p);
    const Qend = crossed(p);
    const [endHot, endCold] = parts(p, Qend);
    // The far end of the picture. parts() throws if a body would pass absolute zero on the way there.
    const far = reach(s, p);
    parts(p, far);
    return { t, T1: r.T1, T2: r.T2, Tf, Q, Qend, far, dsHot, dsCold, sum: dsHot + dsCold, endHot, endCold, sgen: endHot + endCold, C1: p.C1, C2: p.C2 };
  },
  verify(s, c) {
    const p = params(s);
    const q0 = s.q0 || 0;
    const start = parts(p, q0);
    const run = integrate((_, [a, b]) => { const f = p.G * (a - b); return [-f / p.C1, f / p.C2, -f / a, f / b]; }, 0, [p.T1 - q0 / p.C1, p.T2 + q0 / p.C2, ...start], c.t, 500).end;
    // At the top of the hill the slope is zero: the entropy one body gives is the entropy the other takes.
    const e = 1e-3 * c.Qend;
    const S = (Q) => { const [a, b] = parts(p, Q); return a + b; };
    const slope = (S(c.Qend + e) - S(c.Qend - e)) / (2 * e) * c.Tf;
    return max(abs(run[0] - c.T1) / c.Tf, abs(run[1] - c.T2) / c.Tf, abs(run[2] - c.dsHot) / c.endCold, abs(run[3] - c.dsCold) / c.endCold, abs(slope));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    const p = params(s);
    const { far } = c;
    const [a1, b1] = parts(p, far);
    // In practice the shape of the hill stays and its numbers go: the axes would give the answer away.
    if (h.bare !== !!ctx.blind) {
      h.bare = !!ctx.blind;
      win.label({ x: { bare: h.bare }, y: { bare: h.bare } });
    }
    win.fit({ x: [0, far], y: [a1 * 1.12, b1 * 1.12] });
    win.face(ctx);
    const { X, Y } = win;
    const Qs = Array.from({ length: N }, (_, i) => (far * i) / (N - 1));
    const all = Qs.map((Q) => parts(p, Q));
    updateFatLine(h.a, all.flatMap(([a], i) => [X(Qs[i]), Y(a), 0]));
    updateFatLine(h.b, all.flatMap(([, b], i) => [X(Qs[i]), Y(b), 0]));
    updateFatLine(h.shape, all.flatMap(([a, b], i) => [X(Qs[i]), Y(a + b), 0.02]));
    h.shape.visible = h.bare;
    const Q = ctx.blind ? 0 : c.Q;
    h.hill.draw(all.map(([a, b], i) => [X(Qs[i]), Y(a + b), 0.03]), (Q / far) * (N - 1));
    h.start.position.set(X(0), Y(0), 0.04);
    const top = [X(c.Qend), Y(c.sgen)];
    updateFatLine(h.peak, [top[0], win.at.y[0], 0.01, top[0], top[1], 0.01]);
    stage.say(tags.setup, `${s.a} ${deg(s.T1)}, ${s.b} ${deg(s.T2)}`);
    tags.setup.position.set(X(0) + 2.1, win.at.y[1] - 0.25, 0);
    const [xn, yn] = [X(Q), Y(ctx.blind ? 0 : c.sum)];
    stage.say(tags.now, `total ${c.sum >= 0 ? '+' : ''}${perK(c.sum)}`);
    tags.now.position.set(max(X(0) + 1.1, min(win.at.x[1] - 1.1, xn)), yn + 0.42, 0);
    // The two bodies' own curves are named at one place, where they are far apart.
    const k = 0.62 * far;
    const [ak, bk] = parts(p, k);
    stage.say(tags.a, `${s.a} ${deg(c.T1)}, ${perK(c.dsHot)}`);
    tags.a.position.set(X(k) - 1.5, Y(ak) - 0.3, 0);
    stage.say(tags.b, `${s.b} ${deg(c.T2)}, +${perK(c.dsCold)}`);
    tags.b.position.set(X(k) - 1.5, Y(bk) + 0.3, 0);
    const total0 = Y(ak + bk);
    [[s.a, Y(ak) - 0.3, -1.1], [s.b, Y(bk) + 0.3, -1.1], ['both together', total0 + 0.32, 0]].forEach(([name, y, dx], i) => {
      stage.say(tags.names[i], name);
      tags.names[i].position.set(X(k) + dx, y, 0);
      stage.show(tags.names[i], h.bare);
    });
    stage.say(tags.peak, `both at ${deg(c.Tf)}`);
    tags.peak.position.set(top[0] + (top[0] > 2.6 ? -1.1 : 1.1), win.at.y[0] + 0.3, 0);
    tags.hint.position.set(X(0) + 2.4, win.at.y[0] + 0.45, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law: () => [String.raw`\Delta S=mc\ln\dfrac{T_2}{T_1}`, String.raw`S_{\text{gen}}=\Delta S_{\text{hot}}+\Delta S_{\text{cold}}`],
  liveRows: (s, c) => term('time', `${num(c.t)} s`) + term(`${s.a} now`, deg(c.T1), CSS.red) + term(`${s.b} now`, deg(c.T2), CSS.blue) + term('heat passed', kJ(c.Q))
    + term(`ΔS of the ${s.a}`, perK(c.dsHot), CSS.red) + term(`ΔS of the ${s.b}`, perK(c.dsCold), CSS.blue) + total('total change', perK(c.sum)),
  coach(s, c) {
    if (s.q0 > c.Qend * 1.02) return { title: 'Too far, so it comes back', body: `You put it where the ${s.b} is hotter than the ${s.a}. Energy allows that. But the total entropy there is below the top, so heat runs back and both end at ${deg(c.Tf)} again.` };
    if (s.a === 'steel') return { title: 'Why it stops at the top', body: `One more joule moved past the top would take more entropy from the steel than it gives to the water. So nothing pushes it on. On the way, ${perK(c.sgen)} of entropy was made, and no process can take that back.` };
    if (s.a === 'hot block') return { title: 'The middle, but not in the entropies', body: `Equal blocks meet half way, at ${deg(c.Tf)}. The cold one gains more entropy than the hot one loses, because the same heat counts for more at a lower temperature. The difference is ${perK(c.sgen)}.` };
    return { title: 'Easy to mix, hard to unmix', body: `Energy is conserved, and still something is gone. The hot and cold water could have run a small engine, and lukewarm water cannot. The mark it leaves is ${perK(c.sgen)} of new entropy.` };
  },
});
