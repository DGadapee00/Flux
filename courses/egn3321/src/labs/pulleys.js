/**
 * Shows that one rope carries one pull, and that its fixed length ties the speeds. A load on n parts of the
 * rope moves 1/n as fast as the block at the rope's end, and feels n pulls. The marks beside the two bodies
 * are their places at equal times, so the ratio can be counted. Two masses over one wheel are the same rope
 * with nothing in its way.
 *
 * compute() is the closed form of the constraint with ΣF = ma. verify() checks the speeds by work and energy,
 * and the pull by ΣF = ma on the other body.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { atwood } from '@flux/subjects/mechanics/dynamics.js';
import { tackle, tackleSpeed } from '@flux/subjects/mechanics/pulley.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { steady } from '@flux/shells/scene/number.js';
import { CSS, M, createStage, grip } from '@flux/shells/scene/stage.js';
import { defineScene, term, total, watchSpeed } from '../scene/lab.js';
import { PURPLE, WHITE, createLink, take } from '@flux/shells/scene/parts.js';
import { arc, createBlock, createFlashes, createLines, createRope, createWheel, flashEvery, put, scaleFor, sizeOf, v3 } from '@flux/shells/scene/bodies.js';
import { fig } from '../ui/format.js';

const { PI, abs, max, min, round, sign } = Math;
const base = { m1: 2, m2: 4, mA: 4, mB: 2, n: 1, mus: 0, muk: 0, lift: null, t: 0 };
const scenarios = [
  { id: 'atwood', short: 'Two loads', name: 'Two loads over one wheel', ...base },
  { id: 'single', short: 'One rope down', name: 'A block on a table and a hanging load', ...base },
  { id: 'movable', short: 'A tackle', name: 'The load on a movable pulley', ...base, mB: 6, n: 2, mus: 0.3, muk: 0.2 },
  { id: 'heavy', name: 'A heavy block that may hold the load', ...base, mA: 10, mB: 6, mus: 0.3, muk: 0.25 },
];
const twin = (s) => s.scenarioId === 'atwood';
/** One shape for both machines: `load` speeds down at a, the other end moves n times as fast. */
function solve(s) {
  if (twin(s)) {
    const q = atwood(s.m1, s.m2, G);
    return { n: 1, a: q.a, aA: q.a, T: q.T, f: 0, holds: abs(q.a) < 1e-9, regime: abs(q.a) < 1e-9 ? 'balanced' : 'free' };
  }
  const n = round(s.n);
  const q = tackle({ mA: s.mA, mB: s.mB, n, mus: s.mus, muk: min(s.muk, s.mus) });
  return { n, a: q.aB, aA: q.aA, T: q.T, f: q.f, holds: q.holds, regime: q.regime, limit: s.mus * s.mA * G };
}
/** Metres of rope the picture has room for, at the fast end. */
const TRAVEL = 1.5;
/** Where the rope waits: metres it has run toward the load. A hand sets it, or the picture leaves room for the trip. */
const waits = (s, q) => s.lift ?? (q.holds ? (twin(s) ? TRAVEL / 2 : 0) : q.aA > 0 ? 0 : TRAVEL);
const end = (s) => {
  const q = solve(s);
  if (q.holds) return 2;
  const from = waits(s, q);
  return Math.sqrt((2 * max(0.1, q.aA > 0 ? TRAVEL - from : from)) / abs(q.aA));
};
const time = clock({ end });
const pace = (s) => { s.run.speed = watchSpeed(end(s), 3, 7); };

const K = 1.95; // scene units for each metre, two loads
const KT = 1.8; // and on the table
const DECK = 1.25; // the table's top
const EDGE = 0.75;
const TOP = 2.35;

function build(ctx) {
  const stage = createStage(ctx);
  const [A, B] = [createBlock(stage, { w: 0.86, h: 0.6 }), createBlock(stage, { w: 0.8, h: 0.6 })];
  const f = (color, css, rank) => stage.force(color, css, rank);
  const wheels = Array.from({ length: 5 }, () => createWheel(stage, 0.3));
  return {
    stage, A, B, wheels,
    holdA: grip(A.o, 0.6), holdB: grip(B.o, 0.6),
    rope: createRope(stage), frame: createLines(stage, { width: 3, opacity: 0.8 }),
    marksA: createFlashes(stage), marksB: createFlashes(stage),
    pulls: Array.from({ length: 5 }, (_, i) => f(M.gold, CSS.gold, i ? 5 : 9)),
    wA: f(M.blue, CSS.blue, 6), wB: f(M.blue, CSS.blue, 7), N: f(M.green, CSS.green, 4), fr: f(M.red, CSS.red, 8),
    limit: createLink(stage, { color: M.red, width: 11, opacity: 0.26 }),
    maA: f(M.purple, PURPLE, 3), maB: f(M.purple, PURPLE, 3), vA: f(M.white, WHITE, 6), vB: f(M.white, WHITE, 6),
    tags: {
      A: stage.tag('', { cls: 'part', rank: 7, given: true }), B: stage.tag('', { cls: 'part', rank: 7, given: true }),
      ratio: stage.tag('', { cls: 'live', rank: 8, answer: true }), every: stage.tag('', { cls: 'part', rank: 2, answer: true }),
      hint: stage.tag('Pull a load, and let go', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}
const newtons = (F) => `${fig(F)} N`;
const DOWN = -PI / 2;
const UP = PI / 2;

/** How far each end has moved along the rope since the hand let go, from the two starts. */
const placeOf = (s, tt, q = solve(s)) => waits(s, q) + 0.5 * q.aA * tt * tt;

export default defineScene({
  id: 'pulleys', exam: 'u2', title: 'Pulleys', hint: 'Pull a load up or down, then let go.', gapLimit: 1e-9, scenarios,
  scene: {
    views: { rig: { label: 'The rope', flat: true, dir: [0, 0, 1], at: [0, -0.2, 0], w: 4.3, h: 3.6 } },
    hand: {
      parts: (h) => [{ grip: h.holdB, axis: 'y', load: true }, { grip: h.holdA, axis: h.twin ? 'y' : 'x' }],
      down(s, h, { load }) {
        take(s, h);
        h.pull = { from: h.runNow, at: null };
        s.lift = h.runNow;
        s.t = 0;
        h.load = load;
      },
      move(s, h, at) {
        const p = h.pull;
        p.at ??= at;
        // Down for the load and toward the wheel for the block are both along the rope.
        const step = h.load ? -(at - p.at) * solve(s).n : h.twin ? at - p.at : at - p.at;
        s.lift = min(TRAVEL * 0.9, max(TRAVEL * 0.1, p.from + step / (h.twin ? K : KT)));
      },
      up(s, h) { h.held = false; pace(s); runOn(s); },
    },
  },
  sliders: [
    ['m1', 'Left load (kg)', [0.5, 10, 0.5], CSS.blue],
    ['m2', 'Right load (kg)', [0.5, 10, 0.5], CSS.blue],
    ['mA', 'Block on the table (kg)', [0.5, 20, 0.5], CSS.blue],
    ['mB', 'Load (kg)', [0.5, 20, 0.5], CSS.blue],
    ['n', 'Parts of rope holding the load', [1, 4, 1], CSS.gold],
    ['mus', 'Static friction μₛ', [0, 0.8, 0.05], CSS.red],
    ['muk', 'Kinetic friction μₖ', [0, 0.8, 0.05], CSS.red],
  ],
  set(s, key, v) {
    s[key] = v;
    s.lift = null;
    if (key === 'mus') s.muk = min(s.muk, v);
    if (key === 'muk') s.mus = max(s.mus, v);
  },
  hidden: (s, key) => (key === 'm1' || key === 'm2') !== twin(s),
  note: 'Pull a load to move the rope, and let go from rest. The knots are fixed to the rope.',
  ...time,
  pace,
  sweep: () => ({ key: 'mB', lo: 0.5, hi: 20 }),
  compute(s) {
    const q = solve(s);
    const T = end(s);
    const t = min(max(s.t, 0), T);
    const sB = 0.5 * q.a * t * t;
    return {
      t, tEnd: T, n: q.n, a: abs(q.a), aB: q.a, aA: q.aA, T: q.T, f: q.f, regime: q.regime, holds: q.holds, limit: q.limit || 0,
      sB, sA: q.n * sB, vB: q.a * t, vA: q.aA * t, up: q.n * q.T, W: (twin(s) ? s.m2 : s.mB) * G, mEff: twin(s) ? s.m1 + s.m2 : s.mB + q.n ** 2 * s.mA,
    };
  },
  verify(s, c) {
    // The pull again, from the body the closed form did not use, and the speed from work and energy.
    if (twin(s)) {
      const v2 = (2 * (s.m2 - s.m1) * G * c.sB) / (s.m1 + s.m2);
      return max(abs(s.m1 * (G + c.aB) - c.T) / c.T, abs(s.m2 * (G - c.aB) - c.T) / c.T, abs(v2 - c.vB ** 2) / max(1, v2));
    }
    const load = abs(s.mB * G - c.n * c.T - s.mB * c.aB) / c.W;
    const block = abs(c.T - c.f - s.mA * c.aA) / c.W;
    const e = c.holds ? 0 : abs(tackleSpeed({ mA: s.mA, mB: s.mB, n: c.n, f: c.f, h: c.sB }).vB - c.vB) / max(1e-9, c.vB, 1e-6);
    return max(load, block, e, c.holds ? max(0, c.f - c.limit) / c.W : 0);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, wheels } = h;
    const q = solve(s);
    const both = twin(s);
    h.twin = both;
    const T = c.tEnd;
    const t = ctx.blind ? 0 : c.t;
    const run = placeOf(s, t, q);
    h.runNow = run;
    const { n } = q;
    const [mA, mB] = both ? [s.m1, s.m2] : [s.mA, s.mB];
    const [zA, zB] = [sizeOf(mA), sizeOf(mB)];
    const dt = flashEvery(T, 7);
    const vMax = max(abs(q.aA) * T, 0.1);
    for (const w of wheels) w.o.visible = false;
    const F = scaleFor([mA * G, mB * G, q.T], both ? 1.35 : 1.25);
    let A;
    let B;
    const wheel = (i, x, y, turn) => { wheels[i].o.visible = true; wheels[i].place(x, y, turn); };
    const r = wheels[0].r;
    let points;
    let ends; // where the rope holds the load, and which way each part pulls
    if (both) {
      const R = 0.3;
      const X = 1.25;
      // Two wheels side by side keep the loads apart. The rope runs over both.
      A = (u) => [-X, -1.75 + u * K, 0];
      B = (u) => [X, 1.15 - u * K, 0];
      wheel(0, -X + R, TOP, -(run * K) / R);
      wheel(1, X - R, TOP, -(run * K) / R);
      const [a, b] = [A(run), B(run)];
      points = [[a[0], a[1] + 0.3 * zA], ...arc(-X + R, TOP, R, PI, UP), ...arc(X - R, TOP, R, UP, 0), [b[0], b[1] + 0.3 * zB]];
      h.frame.draw([[-2.2, TOP + 0.62], [2.2, TOP + 0.62]], [[-X + R, TOP], [-X + R, TOP + 0.62]], [[X - R, TOP], [X - R, TOP + 0.62]]);
      ends = [[b[0], b[1] + 0.3 * zB]];
    } else {
      const y0 = DECK + 0.3 * zA;
      const gap = 0.6;
      A = (u) => [-2.75 + (u - 0) * KT, y0, 0];
      // The load's own wheels hang between the parts of rope: n parts, side by side.
      const hx = EDGE + 0.8; // where the first part comes down
      const cx = hx + ((n - 1) * gap) / 2;
      B = (u) => [cx, -0.85 - (u * KT) / n, 0];
      const b = B(run);
      const low = b[1] + 0.3 * zB + (n > 1 ? 0.62 : 0);
      wheel(0, hx - r, y0 - r, -(run * KT) / r);
      const a = A(run);
      points = [[a[0] + 0.43 * zA, y0], [hx - r, y0], ...arc(hx - r, y0 - r, r, UP, 0)];
      const beam = DECK - 0.35;
      ends = [];
      let k = 1;
      for (let i = 0; i < n; i++) {
        const x = hx + i * gap;
        ends.push([x, low]);
        const goingDown = i % 2 === 0;
        if (i === n - 1) points.push([x, goingDown ? low : beam]);
        else if (goingDown) { points.push(...arc(x + gap / 2, low, gap / 2, PI, 2 * PI)); wheel(k++, x + gap / 2, low, (run * KT * (n - 1 - i)) / n / r); }
        else { points.push(...arc(x + gap / 2, beam - 0.32, gap / 2, PI, 0)); wheel(k++, x + gap / 2, beam - 0.32, -(run * KT * (n - 1 - i)) / n / r); }
      }
      h.frame.draw([[-3.9, DECK], [EDGE - 0.1, DECK], [EDGE - 0.1, -2.9]], [[EDGE - 0.1, DECK - 0.1], [hx - r, y0 - r]],
        ...(n > 1 ? [[[hx + 0.35, beam], [hx + (n - 1) * gap + 0.5, beam]], [[hx + 0.05, low], [hx + (n - 1) * gap - 0.05 + (n % 2 ? 0.05 : 0), low]], [[cx, low], [cx, b[1] + 0.3 * zB]]] : []));
    }
    const [a, b] = [A(run), B(run)];
    h.A.place(a[0], a[1], 0, zA);
    h.B.place(b[0], b[1], 0, zB);
    // The knots travel with the rope, so they pass the wheels at the rope's own speed.
    h.rope.draw(points, both ? run * K : run * KT);

    // Places at equal times, beside each body.
    const flash = (body, off) => (tt) => { const p = body(placeOf(s, tt, q)); return [p[0] + off[0], p[1] + off[1], 0.3]; };
    const show = !q.holds;
    h.marksA.draw(show ? flash(A, both ? [-0.8, 0] : [0, DECK - 0.18 - (DECK + 0.3 * zA)]) : () => null, T, dt, t);
    h.marksB.draw(show ? flash(B, [0.8, 0]) : () => null, T, dt, t);
    stage.say(tags.every, `marks every ${fig(dt)} s`);
    tags.every.position.set(both ? 0 : -1.6, both ? -2.9 : DECK - 0.95, 0);
    stage.show(tags.every, show);

    // Forces.
    const N = both ? 0 : mA * G;
    put(h.wB, v3(b[0], b[1], 0.5), DOWN, mB * G, F, newtons(mB * G), v3(-0.72, -0.1, 0));
    put(h.wA, v3(a[0], a[1], 0.5), DOWN, mA * G, F, newtons(mA * G), v3(both ? 0.72 : -0.72, -0.1, 0));
    if (both) h.N.hide(); else put(h.N, v3(a[0], a[1], 0.45), UP, N, F, '', v3());
    const nose = both ? [a[0], a[1] + 0.3 * zA] : [a[0] + 0.43 * zA, a[1]];
    put(h.pulls[0], v3(...nose, 0.5), both ? UP : 0, q.T, F, `pull ${newtons(q.T)}`, both ? v3(0.95, 0.1, 0) : v3(0.3, 0.36, 0));
    for (let i = 0; i < 4; i++) {
      const e = ends[i];
      if (!e) { h.pulls[i + 1].hide(); continue; }
      const last = i === ends.length - 1;
      put(h.pulls[i + 1], v3(e[0], e[1], 0.5), UP, q.T, F, last ? `${n > 1 ? `${n} × ` : ''}${newtons(q.T)}` : '', both ? v3(-0.8, -0.2, 0) : v3(0.8, 0.35, 0));
    }
    if (q.f > 0) put(h.fr, v3(a[0] - 0.43 * zA, DECK + 0.08, 0.5), PI, q.f, F, `friction ${newtons(q.f)}`, v3(-0.6, 0.3, 0)); else h.fr.hide();
    if (q.regime === 'static') h.limit.set([a[0] - 0.43 * zA, DECK + 0.08, 0.4], [a[0] - 0.43 * zA - q.limit * F, DECK + 0.08, 0.4]); else h.limit.hide();
    const aA = q.aA * mA;
    if (!both && aA > 1e-6) put(h.maA, v3(a[0] + 0.43 * zA, a[1] + 0.95, 0.5), 0, aA, F, `ma ${newtons(aA)}`, v3(0.7, 0, 0)); else h.maA.hide();
    h.maB.hide();
    const moving = t > 0.02 * T && show;
    const vel = (o, p, dirn, v, side) => (moving ? put(o, v3(...p, 0.5), dirn, abs(v), 1.15 / vMax, `${steady(abs(v), vMax)} m/s`, side) : o.hide());
    const s1 = sign(q.aA) || 1;
    if (both) vel(h.vA, [a[0] - 1.2, a[1]], s1 > 0 ? UP : DOWN, q.aA * t, v3(-0.62, 0, 0));
    else vel(h.vA, [a[0] + 0.43 * zA, a[1] + 0.62], 0, q.aA * t, v3(0.68, 0, 0));
    vel(h.vB, [b[0] + 1.2, b[1]], s1 > 0 ? DOWN : UP, q.a * t, v3(0.6, 0, 0));

    stage.say(tags.A, `${fig(mA)} kg${!both && s.mus > 0 ? `, μₛ ${fig(s.mus)}, μₖ ${fig(s.muk)}` : ''}`);
    tags.A.position.set(both ? a[0] + 0.85 : -2.6, both ? a[1] : DECK - 0.55, 0);
    stage.say(tags.B, `${fig(mB)} kg`);
    tags.B.position.set(b[0] - 0.85, b[1], 0);
    stage.say(tags.ratio, q.holds ? (both ? 'balanced' : 'friction holds it') : n > 1 ? `the block goes ${n} times as far` : '');
    tags.ratio.position.set(both ? 0 : -2.1, both ? -0.6 : -0.6, 0);
    stage.show(tags.ratio, !!tags.ratio.element.textContent);
    tags.hint.position.set(both ? 0 : -1.9, both ? 0.3 : -1.7, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [{ object: h.A.o, r: 0.34 * zA }, { object: h.B.o, r: 0.34 * zB }];
  },
  law: (s) => (twin(s)
    ? [String.raw`\textcolor{#58c4dd}{m_2g}-\textcolor{#ffd700}{T}=m_2a`, String.raw`\textcolor{#ffd700}{T}-\textcolor{#58c4dd}{m_1g}=m_1a`]
    : [String.raw`v_A=n\,v_B\qquad \textcolor{#ffd700}{T}-\textcolor{#fc6255}{f}=m_A\,n\,a_B`, String.raw`\textcolor{#58c4dd}{m_Bg}-n\,\textcolor{#ffd700}{T}=m_Ba_B`]),
  liveRows: (s, c) => term('pull in the rope', newtons(c.T), CSS.gold) + term('weight of the load', newtons(c.W), CSS.blue) + (c.n > 1 ? term(`${c.n} pulls on the load`, newtons(c.up), CSS.gold) : '') + (c.f ? term('friction', newtons(c.f), CSS.red) : '')
    + term('load', `${fig(abs(c.vB))} m/s`) + (twin(s) ? '' : term('block', `${fig(c.vA)} m/s`)) + total(twin(s) ? 'a of each' : 'a of the load', `${fig(c.a)} m/s²`),
  coach(s, c) {
    if (c.holds) return twin(s) ? { title: 'Equal loads balance', body: `Neither side wins, so the rope carries the full weight, ${newtons(c.T)}. Move the loads and they stay where you leave them.` }
      : { title: 'Friction holds the load', body: `Each part of the rope carries ${newtons(c.T)}. Friction on the block can give ${newtons(c.limit)}. More parts of rope mean less pull on the block, so a load that would fall on one part can hang on three.` };
    if (twin(s)) return { title: 'One rope, one pull', body: `Both loads feel ${newtons(c.T)}, a pull between their two weights. The heavy side falls because its weight beats that pull. The light side rises because the pull beats its weight.` };
    if (c.n === 1) return { title: 'The rope pulls with less than the load’s weight', body: `The load weighs ${newtons(c.W)}. If the rope pulled that hard the load would not speed up. It carries ${newtons(c.T)}, what the block needs to keep pace.` };
    return { title: 'Speed traded for force', body: `Lower the load 1 m and each of the ${c.n} parts gets 1 m longer, so the block gives up ${c.n} m of rope. One pull of ${newtons(c.T)} acts on the load ${c.n} times. To the load, the ${fig(s.mA)} kg block feels like ${fig(c.n ** 2 * s.mA)} kg.` };
  },
});
