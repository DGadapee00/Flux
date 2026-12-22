/** Shows salt washing through two tanks: time against the salt in each. Integrating factors give
 * both; verify() steps the pair of balances by RK4 and accounts for all the salt that has left. */
import { integrate } from '@flux/subjects/math/ode.js';
import { twoTanks } from '@flux/subjects/math/ode-methods.js';
import { defineScene, term, total } from '../scene/lab.js';
import { CSS, M, THREE, createStage, fatLine, grip, updateFatLine } from '../scene/stage.js';
import { clock, holdStart, runOn } from '../scene/clock.js';
import { createRun, createWindow } from '../scene/window.js';
import { createVessel } from '../scene/vessel.js';
import { signed } from '../scene/phase.js';
import { niceStep } from '../scene/run.js';

const { abs, ceil, max, min } = Math;
const base = { q: 5, V1: 100, V2: 50, a0: 20, b0: 0, t0: 0, t: 12, long: 60, most: 24 };
const scenarios = [
  { id: 'tanks', short: 'Into a small tank', name: 'Two rinse tanks, the second smaller', ...base },
  { id: 'wide', short: 'Into a large tank', name: 'Two rinse tanks, the second larger', ...base, V2: 200 },
  { id: 'equal', short: 'Two the same', name: 'Two equal rinse tanks', ...base, V2: 100 },
];
const time = clock({ end: (s) => s.long, watch: 10 });
const salt = (s, t) => twoTanks(s.q, s.V1, s.V2, s.a0, s.b0, t);

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'time', unit: 'min', n: 6, at: [-5.5, 5.5] },
    y: { name: 'salt', unit: 'kg', n: 5, at: [-3, 2] },
    z: { name: 'tank 2', unit: 'kg', color: CSS.gold, n: 5, at: [2.5, -2.5] },
  });
  const line = (color, width, opacity) => stage.add(fatLine([0, 0, 0, 0, 0, 0], { color, width, opacity }), true);
  const start = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })));
  return {
    stage, win, start,
    run: createRun(stage, { extras: [{ color: M.blue }, { color: M.gold }] }),
    even: line(M.white, 1.3, 0.45),
    toWall: line(M.blue, 1.4, 0.7), toFloor: line(M.gold, 1.4, 0.7),
    one: createVessel(stage, { w: 1.6, h: 1.25, dots: 80, color: M.blue }),
    two: createVessel(stage, { w: 1.6, h: 1.25, dots: 80, color: M.gold }),
    pipe: stage.add(fatLine([0, 0, 0, 0, 0, 0], { color: 0xd8d2cc, width: 2.2 })),
    startGrip: grip(start, 0.8),
    peak: stage.bead(0.09, M.gold),
    tags: {
      a: stage.tag('', { color: CSS.blue, rank: 8, answer: true }),
      b: stage.tag('', { color: CSS.gold, rank: 7, answer: true }),
      peak: stage.tag('', { color: CSS.gold, cls: 'part', rank: 6, answer: true }),
      one: stage.tag('', { cls: 'part', rank: 5, given: true }),
      two: stage.tag('', { cls: 'part', rank: 5, given: true }),
    },
    hint: stage.tag('Drag the salt', { cls: 'hint', rank: 9 }),
    offered: true,
  };
}

export default defineScene({
  id: 'first-order-models', exam: 'u1', title: 'Two tanks', hint: 'Drag the salt that tank 1 starts with.', gapLimit: 1e-6, scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [0.42, 0.4, 0.86], at: [-0.2, 0.45, 0], w: 6.9, h: 5.2 },
      graph: { label: 'Time graph', flat: true, dir: [0, 0, 1], at: [-0.1, 0.4, 0], w: 6.4, h: 4.9 },
      pair: { label: 'Tank 2 against 1', flat: true, dir: [1, 0, 0], at: [0, -0.6, 0], w: 3.8, h: 3.9 },
    },
    hand: {
      parts: (h) => [{ grip: h.startGrip, axis: 'y' }],
      down(s, h) {
        h.offered = false;
        holdStart(s);
      },
      move(s, h, value) {
        s.a0 = Math.round(min(max(h.win.inv('y', value), 0.5), s.most) * 2) / 2;
        s.t = 0;
      },
      up: runOn,
    },
  },
  sliders: [
    ['q', 'Flow q (L/min)', [1, 20, 0.5]],
    ['V1', 'Tank 1 (L)', [20, 300, 5], CSS.blue],
    ['V2', 'Tank 2 (L)', [20, 300, 5], CSS.gold],
    ['b0', 'Salt in tank 2 at the start (kg)', [0, 20, 0.5], CSS.gold],
  ],
  note: 'Each dot is the same amount of salt. Fresh water enters tank 1, and tank 2 drains away.',
  ...time,
  compute(s) {
    const r = salt(s, s.t);
    const out = { t: s.t, a: r.a, b: r.b, y: r.b, k1: r.k1, k2: r.k2, into: r.k1 * r.a, outof: r.k2 * r.b };
    if (r.peak !== null) Object.assign(out, { peak: r.peak, top: salt(s, r.peak).b });
    return out;
  },
  verify(s, c) {
    const rates = (t, [a, b]) => [-c.k1 * a, c.k1 * a - c.k2 * b, c.k2 * b];
    const go = (t) => integrate(rates, 0, [s.a0, s.b0, 0], t, 4096).end;
    const [a, b, gone] = go(s.t);
    // What has left, plus what remains, is what there was.
    let gap = max(abs(a - c.a), abs(b - c.b), abs(gone + c.a + c.b - s.a0 - s.b0));
    if (c.peak !== undefined) { const [p, q] = go(c.peak); gap = max(gap, abs(q - c.top), abs(c.k1 * p - c.k2 * q)); }
    return gap / (s.a0 + s.b0);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    if (s.run.fresh) {
      h.offered = true;
      s.run.fresh = false;
      s.long = max(s.long, 1.1 * s.t, 1.15 * (c.peak ?? 0));
      const u = niceStep(s.a0 / 5);
      s.most = max(ceil((1.15 * max(s.a0, s.b0)) / u) * u, s.b0);
      win.fit({ x: [0, s.long], y: [0, s.most], z: [0, s.most] });
      time.pace(s);
    }
    const seen = win.face(ctx);
    const { X, Y, Z } = win;
    const A = (t) => salt(s, t).a;
    const B = (t) => salt(s, t).b;
    const wall = seen.front ? 0 : win.at.z[1];
    // Head on, both salts share the upright axis. Turned, tank 2 has an axis of its own.
    const now = h.run.draw(0, min(ctx.t, s.long), s.long,
      (t) => (seen.front ? [X(t), Y(A(t)), 0] : [X(t), Y(A(t)), Z(B(t))]),
      (t) => [X(t), Y(A(t)), wall],
      (t) => (seen.front ? [X(t), Y(B(t)), 0.02] : [X(t), Y(0), Z(B(t))]));
    for (const l of [h.run.lines[0].past.line, h.run.lines[0].ahead.line]) l.visible = !seen.front;
    for (const l of [h.run.lines[1].past.line, h.run.lines[1].ahead.line, h.run.lines[2].past.line, h.run.lines[2].ahead.line]) l.visible = !seen.end;
    const [a, b] = [A(now), B(now)];
    const dot = h.run.dot.position;
    h.start.position.set(X(0), Y(s.a0), seen.front ? 0 : Z(s.b0));
    updateFatLine(h.toWall, [dot.x, dot.y, dot.z, dot.x, dot.y, wall]);
    updateFatLine(h.toFloor, seen.front ? [dot.x, dot.y, 0, dot.x, Y(b), 0] : [dot.x, dot.y, dot.z, dot.x, Y(0), dot.z]);
    const hasPeak = c.peak !== undefined && c.peak < s.long;
    h.peak.visible = hasPeak && !seen.end;
    if (hasPeak) h.peak.position.set(X(c.peak), seen.front ? Y(c.top) : Y(0), seen.front ? 0.05 : Z(c.top));

    // Seen end on: above this line tank 1 feeds in more salt than tank 2 lets out.
    h.even.visible = seen.end;
    const slope = c.k2 / c.k1;
    const bEnd = min(s.most, s.most / slope);
    updateFatLine(h.even, [X(s.long), Y(0), Z(0), X(s.long), Y(slope * bEnd), Z(bEnd)]);

    const big = max(s.V1, s.V2);
    const z = seen.front ? 0 : win.at.z[1];
    const most = max(s.a0 + s.b0, 1e-9);
    const spot = [[h.one, -1.9, 2.95, a, s.V1], [h.two, 1.5, 2.55, b, s.V2]];
    for (const [v, x, y, m, V] of spot) {
      v.g.visible = !seen.end && !seen.above;
      v.g.scale.set((V / big) ** 0.5, 1, 1);
      v.g.position.set(x, y, z);
      v.draw({ level: 0.8, salt: m / most, stir: now / 3 });
    }
    h.pipe.visible = h.one.g.visible;
    updateFatLine(h.pipe, [-1.9 + 0.8 * (s.V1 / big) ** 0.5, 3.1, z, 1.5 - 0.8 * (s.V2 / big) ** 0.5 - 0.35, 3.1, z, 1.5 - 0.8 * (s.V2 / big) ** 0.5 - 0.35, 3.95, z, 1.5 - 0.5 * (s.V2 / big) ** 0.5, 3.95, z, 1.5 - 0.5 * (s.V2 / big) ** 0.5, 3.6, z]);
    stage.say(tags.one, `tank 1 · ${signed(s.V1)} L`);
    stage.say(tags.two, `tank 2 · ${signed(s.V2)} L`);
    tags.one.position.set(-1.9, 4.5, z);
    tags.two.position.set(1.5, 4.5, z);
    for (const o of [tags.one, tags.two]) stage.show(o, h.one.g.visible);

    const kg = (v) => `${Number(v.toPrecision(3))} kg`;
    const side = seen.right;
    stage.say(tags.a, seen.end ? `${kg(a)} and ${kg(b)}` : kg(a));
    tags.a.element.style.color = seen.end ? CSS.yellow : CSS.blue;
    tags.a.position.set(dot.x, dot.y + 0.34, seen.front || seen.end ? dot.z : wall).addScaledVector(side, seen.end ? 0.9 : 0.55);
    stage.show(tags.a, true);
    stage.say(tags.b, kg(b));
    tags.b.position.set(dot.x, seen.front ? Y(b) + (b < a ? -0.3 : 0.34) : Y(0) - 0.05, seen.front ? 0 : dot.z).addScaledVector(side, 0.62);
    stage.show(tags.b, !seen.end);
    stage.say(tags.peak, hasPeak ? `most: ${kg(c.top)} at ${Number(c.peak.toPrecision(3))} min` : '');
    tags.peak.position.copy(h.peak.position).add(new THREE.Vector3(0.9, seen.front ? 0.34 : -0.3, 0));
    stage.show(tags.peak, hasPeak && !seen.end && now > c.peak);
    h.hint.position.copy(h.start.position).add(new THREE.Vector3(0, 0.62, 0)).addScaledVector(side, 0.9);
    stage.show(h.hint, h.offered && !ctx.blind && !seen.end);
    return [{ object: h.start, r: 0.16 }];
  },
  law: () => [String.raw`a'=-k_1a,\qquad b'=k_1a-k_2b`, String.raw`k_1=\dfrac q{V_1},\qquad k_2=\dfrac q{V_2}`],
  liveRows: (s, c) => term('tank 1, a', `${signed(c.a)} kg`, CSS.blue) + term('into tank 2, k₁a', `${signed(c.into)} kg/min`) + term('out of tank 2, k₂b', `−${signed(c.outof)} kg/min`) + total('b′', `${signed(c.into - c.outof)} kg/min`) + term('tank 2, b', `${signed(c.b)} kg`, CSS.gold) + (c.peak === undefined ? '' : term('tank 2 is saltiest at', `${signed(c.peak)} min`)),
  coach: (s) => (s.V2 > s.V1 ? { title: 'A large tank holds on', body: 'Tank 2 lets go slowly, so it collects most of the salt before it starts to clear. The peak is higher and later.' }
    : s.V1 === s.V2 ? { title: 'Equal rates need a new form', body: 'When k₁ = k₂ the usual formula divides zero by zero. The integrating factor gives b = k₁a₀ t e^(−kt) instead.' }
      : { title: 'One answer feeds the next equation', body: 'Tank 1 decays by itself. What leaves it is the input to tank 2. Tank 2 is saltiest at the moment the salt coming in equals the salt going out.' }),
});
