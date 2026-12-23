/**
 * Shows that each slice of a bar moves by the strain added up from the wall to that slice. The strain at a slice
 * is N/AE with the internal force there, so a load part way along changes only the slices behind it.
 *
 * compute() adds NL/AE piece by piece, and uses the closed form for a taper. verify() adds N dx/AE over thin
 * slices with Simpson's rule, up to the point held and up to the end.
 *
 * E is 200 GPa for steel and 70 GPa for aluminium. The lengths, areas and loads are assumed.
 */
import { circleArea } from '@flux/subjects/mechanics/materials.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { signed, steady } from '@flux/shells/scene/number.js';
import { CSS, M, createStage, grip } from '@flux/shells/scene/stage.js';
import { ladder, take } from '@flux/shells/scene/parts.js';
import { createLoad } from '../scene/solid.js';
import { createBar, createStrip } from '../scene/bar.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { fig } from '../ui/format.js';

const { PI, abs, max, min, round, sign: sgn } = Math;
const KN = 1e3;
const MM = 1e-3;
const MM2 = 1e-6;
const steel = 200e9;
const alum = 70e9;

const base = { kind: 'step', P: 20 * KN, Q: 12 * KN, L1: 0.4, L2: 0.6, A1: 300 * MM2, A2: 150 * MM2, E1: steel, E2: steel, d0: 0.04, d1: 0.02, x: 1, given: 'PQ' };
const scenarios = [
  { id: 'step', short: 'Stepped', name: 'A step, and a load at the step', ...base },
  { id: 'back', short: 'Pushed back', name: 'The step is pushed the other way', ...base, Q: -50 * KN },
  { id: 'metals', short: 'Two metals', name: 'Steel, then aluminium', ...base, Q: 0, L1: 0.5, L2: 0.5, A1: 250 * MM2, A2: 250 * MM2, E2: alum },
  { id: 'taper', short: 'Tapered', name: 'A round bar that tapers', ...base, kind: 'taper', P: 30 * KN, Q: 0, L1: 0.6, L2: 0, x: 0.6 },
  { id: 'uniform', name: 'One area all along', ...base, Q: 0, L1: 0.8, L2: 0.6, A1: 200 * MM2, A2: 200 * MM2, x: 1.4 },
];
const longOf = (s) => (s.kind === 'taper' ? s.L1 : s.L1 + s.L2);

/** The internal force, the area and E at x. A cut on the step belongs to the piece behind it. */
function slice(s, x) {
  if (s.kind === 'taper') return { N: s.P, A: circleArea(s.d0 + ((s.d1 - s.d0) * x) / s.L1), E: s.E1 };
  return x <= s.L1 * (1 + 1e-12) ? { N: s.P + s.Q, A: s.A1, E: s.E1 } : { N: s.P, A: s.A2, E: s.E2 };
}
const strainAt = (s, x) => { const q = slice(s, x); return q.N / (q.A * q.E); };
/** How far the slice at x moves. For a taper, the sum of dx/d² from 0 to x is x/(d₀ d). */
function moveOf(s, x) {
  if (s.kind === 'taper') return (4 * s.P * x) / (PI * s.E1 * s.d0 * (s.d0 + ((s.d1 - s.d0) * x) / s.L1));
  const near = min(x, s.L1);
  return ((s.P + s.Q) * near) / (s.A1 * s.E1) + (s.P * max(0, x - s.L1)) / (s.A2 * s.E2);
}

const X0 = -3.1;
const WIDE = 5.5;
const Y = 2.35;
const REACH = 0.42; // how far the slice that moves most is drawn to move
const FULL = 250e6;

function build(ctx) {
  const stage = createStage(ctx);
  const ends = [X0, X0 + WIDE];
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  const dot = stage.bead(0.11, M.white);
  return {
    stage, bar: createBar(stage, { x0: X0, wide: WIDE, y: Y }),
    strain: createStrip(stage, { x: ends, y: [-0.35, 0.85], name: 'strain N/AE', unit: 'millistrain' }),
    moved: createStrip(stage, { x: ends, y: [-2.65, -1.15], name: 'how far the slice moves', unit: 'mm', foot: 'distance from the wall (m)' }),
    end: createLoad(stage, { hold: true }), step: createLoad(stage, { hold: true }),
    went: createLines(stage, { color: M.white, width: 3.2, opacity: 0.95, answer: true }), ahead: createLines(stage, { color: M.white, width: 1.6, opacity: 0.3, answer: true }),
    cut: createLines(stage, { color: M.white, width: 1.5, opacity: 0.55, answer: true }), dot, hold: grip(dot, 0.5),
    tags: { one: tag(6, { given: true }), two: tag(6, { given: true }), N: tag(8, { answer: true }), u: stage.tag('', { cls: 'live', rank: 9, answer: true }), hint: stage.tag('', { cls: 'hint', rank: 3 }) },
    offered: true,
  };
}
const kn = (x) => `${signed(x / KN)} kN`;
const mm = (x) => `${signed(x / MM)} mm`;

export default defineScene({
  id: 'axial', exam: 'u3', title: 'Axial bar', hint: 'Pull either yellow dot to change a load. Slide the white dot along the bar.', gapLimit: 1e-8, scenarios,
  scene: {
    views: { bar: { label: 'The bar', flat: true, dir: [0, 0, 1], at: [0.15, -0.12, 0], w: 4.05, h: 3.45 } },
    hand: {
      parts: (h) => [{ grip: h.end.grip, axis: 'x', key: 'P' }, { grip: h.step.grip, axis: 'x', key: 'Q' }, { grip: h.hold, axis: 'x', key: 'x' }],
      down(s, h) { take(s, h); h.from = null; },
      move(s, h, at, part) {
        h.from ??= { at, v: s[part.key] };
        const d = at - h.from.at;
        if (part.key === 'x') s.x = min(longOf(s), max(0, round((h.from.v + (d / WIDE) * longOf(s)) * 100) / 100));
        else s[part.key] = min(60 * KN, max(-60 * KN, round((h.from.v + d * h.force) / KN) * KN));
      },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['x', 'Point on the bar (m from the wall)', (s) => [0, longOf(s), 0.01]],
    ['P', 'Load at the end (kN)', [-60, 60, 1], CSS.yellow], ['Q', 'Load at the step (kN)', [-60, 60, 1], CSS.yellow],
    ['L1', 'Length of the first piece (m)', [0.2, 1.2, 0.05]], ['A1', 'Area of the first piece (mm²)', [100, 600, 10]], ['A2', 'Area of the second piece (mm²)', [100, 600, 10]],
    ['d0', 'Diameter at the wall (mm)', [14, 60, 1]], ['d1', 'Diameter at the end (mm)', [14, 60, 1]], ['E2', 'E of the second piece (GPa)', [40, 220, 1]],
  ],
  get: (s, key) => s[key] / { x: 1, P: KN, Q: KN, L1: 1, A1: MM2, A2: MM2, d0: MM, d1: MM, E2: 1e9 }[key],
  set(s, key, v) {
    const far = s.x >= longOf(s) - 1e-9;
    s[key] = v * { x: 1, P: KN, Q: KN, L1: 1, A1: MM2, A2: MM2, d0: MM, d1: MM, E2: 1e9 }[key];
    if (key === 'L1' && far) s.x = longOf(s);
  },
  hidden: (s, key) => (s.kind === 'taper' ? ['Q', 'L1', 'A1', 'A2', 'E2'].includes(key) : key === 'd0' || key === 'd1' || (key === 'E2' && s.scenarioId !== 'metals')),
  note: 'The movement is drawn many times too large. The small marks beside the bar are where the slices began.',
  ...mover('x', { to: longOf, watch: 7 }),
  sweep: (s) => ({ key: 'x', lo: 0, hi: longOf(s) }),
  compute(s) {
    const L = longOf(s);
    const x = min(L, max(0, s.x));
    const q = slice(s, x);
    const stresses = s.kind === 'taper' ? [s.P / circleArea(s.d0), s.P / circleArea(s.d1)] : [(s.P + s.Q) / s.A1, s.P / s.A2];
    const forces = s.kind === 'taper' ? [s.P] : [s.P + s.Q, s.P];
    const at = s.kind === 'taper' ? L : s.L1;
    return {
      L, x, N: q.N, strain: q.N / (q.A * q.E), stress: q.N / q.A, u: moveOf(s, x), delta: moveOf(s, L), first: moveOf(s, at), second: moveOf(s, L) - moveOf(s, at),
      Nmax: max(...forces.map(abs)), N1: forces[0], N2: forces.at(-1), s1: stresses[0], s2: stresses[1], most: max(...stresses.map(abs)),
      // Where a slice has not moved at all, when the bar is pushed back and then pulled out again.
      still: s.kind !== 'taper' && (s.P + s.Q) * s.P < 0 && moveOf(s, L) * s.P > 0 ? s.L1 + (abs(s.P + s.Q) * s.L1 * s.A2 * s.E2) / (s.A1 * s.E1 * abs(s.P)) : 0,
    };
  },
  verify(s, c) {
    const simpson = (a, b, n = 400) => { if (b - a < 1e-12) return 0; const h = (b - a) / n; const f = (x) => strainAt(s, min(b, max(a + 1e-10, x))); let sum = f(a) + f(b); for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * f(a + i * h); return (sum * h) / 3; };
    const upTo = (x) => (s.kind === 'taper' ? simpson(0, x) : simpson(0, min(x, s.L1)) + simpson(s.L1, max(x, s.L1)));
    const size = max(abs(c.first), abs(c.second), 1e-9);
    return max(abs(upTo(c.x) - c.u), abs(upTo(c.L) - c.delta), c.still ? abs(upTo(c.still)) : 0) / size;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const fresh = h.was !== s.scenarioId;
    const tells = (k) => !ctx.blind || s.given.includes(k);
    const taper = s.kind === 'taper';
    const u = (x) => moveOf(s, x);
    // The movement and the loads keep one scale while a hand is on them.
    const big = max(abs(c.delta), abs(c.first), 0.02 * MM);
    if (fresh || !h.held) h.goal = REACH / ladder(big);
    h.gain = fresh || !h.gain ? h.goal : h.gain + (h.goal - h.gain) * min(1, 7 * ctx.dt);
    if (fresh || !h.held) h.force = ladder(max(abs(s.P), 0.6 * abs(s.Q), 5 * KN)) / 0.75;
    const go = (f) => (ctx.blind ? 0 : max(-0.5, min(0.62, h.gain * u(f * c.L))));

    const deep = (a) => 0.16 + 0.4 * (a / (taper ? 0.05 : 500 * MM2));
    const f1 = taper ? 1 : s.L1 / c.L;
    h.bar.draw(taper
      ? [{ a: 0, b: 1, ha: deep(s.d0), hb: deep(s.d1), stress: c.s2 }]
      : [{ a: 0, b: f1, ha: deep(s.A1), hb: deep(s.A1), stress: c.s1 }, { a: f1, b: 1, ha: deep(s.A2), hb: deep(s.A2), stress: c.s2 }], go, FULL);
    h.bar.wall(0, X0, -1, 0.72);

    // A load is an arrow along the bar's middle line. Pushing, its head is on the bar.
    const put = (o, x, F, text, side) => {
      const long = abs(F) / h.force;
      if (F >= 0) o.set([x, Y], [1, 0], long, text, side); else o.set([x + long, Y], [-1, 0], long, text, side, 0);
      o.knob.visible = o.grip.visible = !ctx.blind;
    };
    const tip = X0 + WIDE + go(1);
    put(h.end, tip + 0.03, s.P, tells('P') ? kn(abs(s.P)) : '', [0.1, 0.36]);
    const at = X0 + f1 * WIDE + go(f1);
    if (taper) { h.step.hide(); h.step.grip.visible = false; } else {
      put(h.step, at, s.Q, s.Q && tells('Q') ? kn(abs(s.Q)) : '', [-sgn(s.Q) * 0.3, deep(max(s.A1, s.A2)) + 0.28]);
      if (s.scenarioId === 'metals' || (ctx.blind && !s.Q)) { h.step.knob.visible = h.step.grip.visible = false; }
    }

    // What the question gives, under each piece.
    const word = s.scenarioId === 'metals' ? [`E = ${fig(s.E1 / 1e9)} GPa`, `E = ${fig(s.E2 / 1e9)} GPa`] : [`${fig(s.A1 / MM2)} mm²`, `${fig(s.A2 / MM2)} mm²`];
    stage.say(tags.one, taper ? `${fig(s.d0 / MM)} mm` : word[0]);
    stage.say(tags.two, taper ? `${fig(s.d1 / MM)} mm` : word[1]);
    const under = Y - 0.76;
    tags.one.position.set(taper ? X0 + 0.55 : X0 + (f1 * WIDE) / 2, under, 0.3);
    tags.two.position.set(taper ? X0 + WIDE - 0.3 : X0 + ((1 + f1) * WIDE) / 2, under, 0.3);
    stage.show(tags.two, taper || s.L2 > 0);

    // The strain, and under it the same strain added up from the wall.
    const { strain, moved } = h;
    const e = (x) => strainAt(s, x) * 1e3;
    const ends = [e(0), e(c.L)];
    const span = (list) => { const [lo, hi] = [min(0, ...list), max(0, ...list)]; const w = max(hi - lo, 1e-3); return [lo < 0 ? lo - 0.15 * w : 0, hi + 0.18 * w]; };
    if (!h.held || fresh) {
      strain.map.fit({ x: [0, c.L], y: span(ends) }, fresh);
      moved.map.fit({ x: [0, c.L], y: span([c.first / MM, c.delta / MM]) }, fresh);
    }
    strain.face(ctx);
    moved.face(ctx);
    strain.fill(e, c.x);
    strain.outline(e, c.L);
    const spot = (x) => [moved.map.X(x), moved.map.Y(u(x) / MM), 0.1];
    const run = (a, b) => { const list = Array.from({ length: 41 }, (_, i) => a + ((b - a) * i) / 40); if (!taper && a < s.L1 && b > s.L1) list.push(s.L1); return list.sort((p, q) => p - q).map(spot); };
    h.went.draw(run(0, c.x));
    h.ahead.draw(run(c.x, c.L));
    h.dot.position.set(...spot(c.x).slice(0, 2), 0.3);
    h.hold.visible = !ctx.blind;
    const here = strain.map.X(c.x);
    const on = here + go(c.x / c.L);
    const half = taper ? deep(s.d0 + ((s.d1 - s.d0) * c.x) / c.L) : deep(c.x <= s.L1 ? s.A1 : s.A2);
    h.cut.draw([[on, Y + half + 0.06, 0.4], [on, Y - half - 0.06, 0.4], [here, under + 0.2, 0.2]], [[here, strain.map.at.y[1], 0.1], [here, h.dot.position.y, 0.1]]);
    stage.say(tags.N, `N = ${kn(c.N)}`);
    tags.N.element.style.color = c.N < 0 ? CSS.blue : CSS.red;
    tags.N.position.set(min(X0 + WIDE - 0.6, max(X0 + 3.55, here)), strain.map.at.y[1] + 0.26, 0.3);
    stage.say(tags.u, `${steady(c.u / MM, max(abs(c.first), abs(c.delta)) / MM / 6)} mm`);
    const low = h.dot.position.y > moved.map.at.y[1] - 0.45;
    tags.u.position.set(h.dot.position.x + (c.x > 0.55 * c.L ? -0.75 : 0.75), h.dot.position.y + (low ? 0.05 : 0.3), 0.3);
    stage.say(tags.hint, 'Pull a yellow dot, or slide the white one');
    tags.hint.position.set(0.9, Y + 0.98, 0.5);
    stage.show(tags.hint, h.offered && !ctx.blind);
    h.was = s.scenarioId;
    return [];
  },
  law: (s) => (s?.kind === 'taper' ? [String.raw`\delta=\int_0^L\frac{P\,dx}{AE}=\frac{4PL}{\pi E d_0d_1}`] : [String.raw`\delta=\sum\frac{NL}{AE}`]),
  liveRows: (s, c) => (s.kind === 'taper'
    ? term('N, everywhere', kn(c.N), c.N < 0 ? CSS.blue : CSS.red) + term('stress at this slice', `${fig(c.stress / 1e6)} MPa`) + term('this slice moves', mm(c.u))
    : term('N in the first piece', kn(c.N1), c.N1 < 0 ? CSS.blue : CSS.red) + term('N in the second', kn(c.N2), c.N2 < 0 ? CSS.blue : CSS.red) + term('first piece', mm(c.first)) + term('second piece', mm(c.second))) + total('the end moves', mm(c.delta)),
  coach(s, c) {
    if (c.most > FULL) return { title: 'Past yield', body: `The stress reaches ${fig(c.most / 1e6)} MPa. Mild steel yields at 250 MPa, so NL/AE no longer holds. Lower a load or thicken the bar.` };
    if (s.kind === 'taper') return { title: 'Most of the stretch is at the thin end', body: `The force is ${kn(s.P)} at every slice. The area is not the same, so the strain climbs from ${fig(1e3 * strainAt(s, 0))} millistrain at the wall to ${fig(1e3 * strainAt(s, c.L))} at the end. The lower curve gets steeper as it goes.` };
    if (s.scenarioId === 'metals' && !s.Q) return { title: 'Same force, two slopes', body: `Both pieces carry ${kn(s.P)}. The second metal has an E of ${fig(s.E2 / 1e9)} GPa against 200 for steel, so its piece stretches ${fig(c.second / c.first)} times as much. The stress does not care which metal it is.` };
    if (c.still) return { title: 'In, then out again', body: `The first piece carries ${kn(c.N1)}, so it is pressed and every slice of it moves toward the wall. The second is pulled and moves the other way. The slice ${fig(c.still)} m from the wall has not moved at all.` };
    if (!s.Q) return { title: 'One force all along', body: `With no load between the ends, N is ${kn(s.P)} at every slice. The lower line is straight wherever the area stays the same.` };
    return { title: 'A load is felt only behind it', body: `The load at the step pulls on the first piece and not on the second. So N is ${kn(c.N1)} up to the step and ${kn(c.N2)} after it. The lower curve is the coloured area added up from the wall.` };
  },
});
