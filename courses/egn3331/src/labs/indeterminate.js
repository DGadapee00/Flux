/**
 * Shows that a bar held between two walls shares its load by stiffness, and that the walls decide it: the movement
 * of the slices must come back to zero at the far wall. Heat the same bar and nothing moves, but the walls push. A
 * gap has to close before they do.
 *
 * compute() takes the right wall away, lets the bar go, and finds the push that puts its end back. verify() treats
 * the two sides of the load as springs of stiffness AE/L, and adds the strain of thin slices from wall to wall.
 *
 * The AISC specification takes E = 29,000 ksi and a coefficient of 6.5×10⁻⁶ per °F for structural steel. The 2 m bar,
 * the 20 m rail, its area and the 6 mm gap are assumed.
 */
import { PA_PER_PSI } from '@flux/subjects/convert.js';
import { constrainedThermal, fixedFixedByStiffness } from '@flux/subjects/mechanics/materials.js';
import { createLines, v3 } from '@flux/shells/scene/bodies.js';
import { advance } from '@flux/shells/scene/run.js';
import { steady } from '@flux/shells/scene/number.js';
import { CSS, M, createStage, grip } from '@flux/shells/scene/stage.js';
import { ladder, take } from '@flux/shells/scene/parts.js';
import { createLoad } from '../scene/solid.js';
import { createBar, createStrip } from '../scene/bar.js';
import { defineScene, term, total } from '../scene/lab.js';
import { fig } from '../ui/format.js';

const { abs, max, min, round } = Math;
const KN = 1e3;
const MM = 1e-3;
const KSI = 1e3 * PA_PER_PSI;
export const RAIL = { E: 29000 * KSI, alpha: 6.5e-6 * 1.8, A: 0.007 };

const bar = { key: 'a', L: 2, A: 400e-6, E: 200e9, alpha: RAIL.alpha, a: 0.4, P: 20 * KN, dT: 0, gap: 0, top: 0.4, given: 'Pa' };
const rail = { ...bar, ...RAIL, key: 'dT', L: 20, P: 0, a: 10, dT: 30, top: 30, given: 'T' };
const scenarios = [
  { id: 'left', short: 'Off centre', name: 'The load near the left wall', ...bar },
  { id: 'mid', short: 'Midspan', name: 'The load at midspan', ...bar, a: 1, top: 1 },
  { id: 'summer', short: 'Heated', name: 'A held rail, 30 °C hotter', ...rail },
  { id: 'joint', short: 'With a gap', name: 'A 6 mm gap, 40 °C hotter', ...rail, dT: 40, top: 40, gap: 6 * MM },
  { id: 'right', name: 'The load near the right wall', ...bar, a: 1.6, top: 1.6 },
  { id: 'winter', name: 'A held rail, 30 °C colder', ...rail, dT: -30, top: -30 },
];

const X0 = -2.6;
const WIDE = 4.95;
const Y = 2.2;
const DEEP = 0.4;

function build(ctx) {
  const stage = createStage(ctx);
  const ends = [X0, X0 + WIDE];
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  const line = (width, opacity, answer = true) => createLines(stage, { color: M.white, width, opacity, answer });
  const dot = stage.bead(0.11, M.white, false);
  const wall = () => stage.force(M.yellow, CSS.yellow, 8);
  return {
    stage, bar: createBar(stage, { x0: X0, wide: WIDE, y: Y }),
    stress: createStrip(stage, { x: ends, y: [-0.55, 0.75], name: 'stress', unit: 'MPa' }),
    moved: createStrip(stage, { x: ends, y: [-2.65, -1.35], name: 'how far the slice moves', unit: 'mm', foot: 'distance from the left wall (m)' }),
    load: createLoad(stage, { hold: true }), push: [wall(), wall()],
    curve: line(3.2, 0.95), loose: line(1.6, 0.42), ghost: line(1.5, 0.6), drop: line(1.4, 0.35), top: stage.bead(0.09, M.white), dot, hold: grip(dot, 0.5),
    tags: { s: [tag(8, { answer: true }), tag(8, { answer: true })], w: [tag(9, { answer: true, color: CSS.yellow }), tag(9, { answer: true, color: CSS.yellow })], loose: tag(4, { answer: true }), u: stage.tag('', { cls: 'live', rank: 7, answer: true }), T: tag(9, { given: true }), hint: stage.tag('', { cls: 'hint', rank: 3 }) },
    offered: true,
  };
}
const kn = (x) => `${fig(x / KN)} kN`;
/** A number that moves keeps its decimals, set by the largest it will reach. */
const live = (x, most) => steady(x, most / 3);
const mpa = (x) => `${fig(x / 1e6)} MPa`;
const mm = (x) => `${fig(x / MM)} mm`;
const minus = (x) => fig(x).replace('-', '−');
const plus = (x) => `${x < 0 ? '−' : '+'}${fig(abs(x))}`;
const livePlus = (x, most) => `${x < 0 ? '−' : '+'}${live(abs(x), most)}`;

export default defineScene({
  id: 'indeterminate', exam: 'u3', title: 'Between walls', hint: 'Slide the load, or heat the bar by pulling its free end.', gapLimit: 1e-9, scenarios,
  scene: {
    views: { bar: { label: 'The bar', flat: true, dir: [0, 0, 1], at: [0, -0.18, 0], w: 4, h: 3.4 } },
    hand: {
      parts: (h) => [{ grip: h.load.grip, axis: 'x', key: 'a' }, { grip: h.hold, axis: 'x', key: 'dT' }],
      down(s, h) { take(s, h); h.from = null; },
      move(s, h, at, part) {
        h.from ??= { at, v: s[part.key] };
        const d = at - h.from.at;
        if (part.key === 'a') s.a = min(0.95 * s.L, max(0.05 * s.L, round((h.from.v + (d / WIDE) * s.L) * 50) / 50));
        else s.dT = min(80, max(-60, round(h.from.v + d / (h.gain * s.alpha * s.L))));
        s.top = s[part.key];
      },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['a', 'Where the load is (m from the left wall)', (s) => [0.05 * s.L, 0.95 * s.L, 0.01]], ['P', 'Load (kN)', [0, 80, 1], CSS.yellow],
    ['dT', 'Temperature change (°C)', [-60, 80, 1]], ['L', 'Length (m)', (s) => (s.key === 'dT' ? [5, 40, 1] : [1, 4, 0.1])], ['gap', 'Gap at the right wall (mm)', [0, 12, 0.5]],
    ['A', 'Area (mm²)', [100, 1000, 10]],
  ],
  get: (s, key) => s[key] / { a: 1, P: KN, dT: 1, L: 1, gap: MM, A: 1e-6 }[key],
  set(s, key, v) {
    const f = s.a / s.L;
    s[key] = v * { a: 1, P: KN, dT: 1, L: 1, gap: MM, A: 1e-6 }[key];
    if (key === 'L') s.a = f * v;
    if (key === s.key) s.top = s[key];
  },
  hidden: (s, key) => (s.key === 'a' ? key === 'gap' : key === 'a' || key === 'P' || key === 'A'),
  note: 'The movement is drawn many times too large. The small marks beside the bar are where the slices began.',
  moves: true,
  // The load slides out from the left wall, or the temperature climbs from nothing. The clock counts the fraction covered.
  pace(s) {
    s.t0 = 0;
    s.top = s[s.key] || s.top;
    s.t = 1;
    s.run.speed = 1 / 6;
  },
  begin(s) { s.t = 0; s[s.key] = this.from(s, 0); },
  from: (s, t) => (s.key === 'a' ? (s.top > 0.12 * s.L ? 0.08 * s.L + t * (s.top - 0.08 * s.L) : t * s.top) : t * s.top),
  seek(s) { if (s.run.stopAt != null) s[s.key] = this.from(s, s.t); },
  replay(s) { if (s.t >= 1 - 1e-9 || s[s.key] === s.top) this.begin(s); },
  tick(dt, s) {
    if (!s.run.playing) return false;
    advance(s, dt);
    if (s.t >= 1) {
      s.t = 1;
      s.run.playing = false;
    }
    s[s.key] = this.from(s, s.t);
    return true;
  },
  sweep: (s) => (s.key === 'a' ? { key: 'a', lo: 0.05 * s.L, hi: 0.95 * s.L } : { key: 'dT', lo: -60, hi: 80 }),
  compute(s) {
    const { L, A, E, P, a, gap } = s;
    const grow = s.alpha * s.dT;
    const free = grow * L;
    // With no right wall: the load stretches the part behind it, and heat lengthens all of it.
    const loose = (P * a) / (A * E) + free;
    const closed = gap <= 0 || loose > gap;
    const right = closed ? ((loose - gap) * A * E) / L : 0;
    const left = P - right;
    const [s1, s2] = [left / A, -right / A];
    const u1 = (s1 / E + grow) * a;
    return { left, right, P, s1, s2, stress: s2, most: max(abs(s1), abs(s2)), free, loose, closed, end: closed ? gap : loose, u: u1, closeAt: s.alpha * L > 0 ? gap / (s.alpha * L) : 0, mechanical: closed ? gap - loose : 0, grow, held: -s.E * grow };
  },
  verify(s, c) {
    const { L, A, E, P, a, gap } = s;
    // The load by stiffness, with no heat and no gap. Heat and gap on their own, from the held bar. Then add the two.
    const k = fixedFixedByStiffness(P, L, a, A, E);
    let push = k.right + (E * A * (c.free - gap)) / L;
    if (gap > 0 && push <= 0) push = 0;
    const heat = P ? null : constrainedThermal(E, s.alpha, s.dT, { L, gap });
    // The strain of thin slices, added from one wall to the other, must end where the wall is.
    let u = 0;
    const n = 2000;
    for (let i = 0; i < n; i++) { const share = min(1, max(0, (a - (i * L) / n) / (L / n))); u += ((share * c.s1 + (1 - share) * c.s2) / E + c.grow) * (L / n); }
    const F = max(abs(P), abs(c.right), 1);
    return max(abs(push - c.right) / F, heat ? abs(heat.stress - c.stress) / max(abs(c.stress), 1e3) : 0, abs(u - c.end) / max(abs(c.free), abs(c.u), 1e-9), abs(c.left + c.right - P) / F);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, stress, moved } = h;
    const fresh = h.was !== s.scenarioId;
    const tells = (k) => !ctx.blind || s.given.includes(k);
    const hot = s.key === 'dT';
    const fa = s.a / s.L;
    const us = !!s.us;
    const per = us ? KSI : 1e6;
    // The top of the scale belongs to the whole slide, so the picture does not breathe as the load goes by.
    const big = hot ? max(abs(c.free), s.gap, abs(s.alpha * s.top * s.L), 0.5 * MM) : max((s.P * s.L) / (4 * s.A * s.E), 1e-6);
    if (fresh || !h.held) h.goal = (hot ? 0.75 : 0.34) / ladder(big);
    h.gain = fresh || !h.gain ? h.goal : h.gain + (h.goal - h.gain) * min(1, 7 * ctx.dt);
    const move = (f) => (f <= fa ? (c.u * f) / fa : c.u + ((c.end - c.u) * (f - fa)) / (1 - fa || 1));
    const go = (f) => (ctx.blind ? 0 : h.gain * move(f));
    const full = 250e6;
    h.bar.draw([{ a: 0, b: fa, ha: DEEP, hb: DEEP, stress: c.s1 }, { a: fa, b: 1, ha: DEEP, hb: DEEP, stress: c.s2 }], go, full);
    h.bar.wall(0, X0, -1);
    const far = X0 + WIDE + (ctx.blind && !s.gap ? 0 : h.gain * s.gap);
    h.bar.wall(1, far, 1);

    // The load on the slice it is fixed to.
    const at = X0 + fa * WIDE + go(fa);
    if (s.P > 0) h.load.set([at, Y], [1, 0], 0.7, tells('P') ? kn(s.P) : '', [-0.3, 0.72]); else h.load.hide();
    h.load.knob.visible = h.load.grip.visible = s.P > 0 && !hot && !ctx.blind;

    // What each wall does to the bar.
    const F = ladder(max(abs(c.left), abs(c.right), abs(s.P), 1)) / 0.75;
    const wall = (i, x, force, way) => {
      // `force` positive pulls the bar toward the wall, `way` is the wall's side.
      const long = abs(force) < 1e-6 * F ? 0 : 0.24 + abs(force) / F;
      const f = h.push[i];
      f.arrow.visible = long > 0;
      if (long) {
        const out = force > 0;
        f.arrow.position.set(out ? x : x + way * long, Y, 0.5);
        f.arrow.setDirection(v3(out ? way : -way, 0, 0));
        f.arrow.setLength(long);
      }
      stage.show(f.label, false);
      stage.say(tags.w[i], !long ? '' : `${force > 0 ? 'pulls' : 'pushes'} ${live(abs(force) / KN, hot ? abs(s.E * s.alpha * s.top * s.A) / KN : s.P / KN)} kN`);
      tags.w[i].position.set(min(3.05, x + way * 0.5), Y - 0.76, 0.4);
      stage.show(tags.w[i], long > 0);
    };
    wall(0, X0, c.left, -1);
    wall(1, far, -c.right, 1);

    // Heated, the bar wants to be this long. Its end can be held.
    const want = X0 + WIDE + h.gain * c.free;
    h.ghost.draw(...(hot && abs(c.free) > 1e-9 && !ctx.blind ? [[[X0 + WIDE, Y + DEEP + 0.16, 0.3], [want, Y + DEEP + 0.16, 0.3]], [[want, Y - DEEP - 0.06, 0.3], [want, Y + DEEP + 0.26, 0.3]]] : []));
    h.dot.position.set(want, Y + DEEP + 0.16, 0.4);
    h.dot.visible = h.hold.visible = hot && !ctx.blind;
    stage.say(tags.loose, `free, ${livePlus(c.free / MM, abs(s.alpha * s.top * s.L) / MM)} mm`);
    tags.loose.position.set(min(2.9, want + 0.1), Y + DEEP + 0.46, 0.4);
    stage.show(tags.loose, hot && !!s.dT);
    stage.say(tags.T, us ? `${plus(round(s.dT * 1.8))} °F` : `${plus(s.run.playing ? round(s.dT) : s.dT)} °C`);
    tags.T.position.set(X0 + WIDE / 2 - 0.2, Y + DEEP + 0.35, 0.4);
    stage.show(tags.T, hot && tells('T'));

    // Stress along the bar, and under it how far each slice has moved.
    const top = hot ? max(20, abs(c.held) / per) : s.P / s.A / per;
    if (!h.held || fresh || h.us !== us) {
      h.us = us;
      const hold = hot ? abs(s.E * s.alpha * s.top) / per : top;
      stress.map.fit({ x: [0, s.L], y: hot ? (s.top < 0 ? [0, 1.15 * hold] : [-1.15 * hold, 0]) : [-1.12 * hold, 1.12 * hold] }, fresh);
      const m = hot ? max(abs(s.alpha * s.top * s.L), s.gap) / MM : ((s.P * s.L) / (2 * s.A * s.E)) / MM;
      moved.map.fit({ x: [0, s.L], y: hot && s.top < 0 ? [-1.15 * m, 0] : [0, 1.15 * m] }, fresh);
    }
    stress.unit(us ? 'ksi' : 'MPa');
    stress.face(ctx);
    moved.face(ctx);
    const sigma = (x) => (x < s.a ? c.s1 : c.s2) / per;
    stress.fill(sigma, s.L);
    [c.s1, c.s2].forEach((v, i) => {
      stage.say(tags.s[i], us ? `${livePlus(v / KSI, 9)} ksi` : `${livePlus(v / 1e6, hot ? 50 : 40)} MPa`);
      tags.s[i].element.style.color = v < 0 ? CSS.blue : CSS.red;
      const mid = hot ? 0.5 : i ? (1 + fa) / 2 : fa / 2;
      const y = stress.map.Y(v / per);
      tags.s[i].position.set(X0 + min(0.86, max(0.16, mid)) * WIDE, hot ? stress.map.Y(0) + (v < 0 ? 0.22 : -0.22) : y + (v < 0 ? -0.2 : 0.2), 0.4);
      stage.show(tags.s[i], abs(v) > 1e4 && !(hot && i));
    });
    const spot = (x, u) => [moved.map.X(x), moved.map.Y(u / MM), 0.1];
    h.curve.draw([spot(0, 0), spot(s.a, c.u), spot(s.L, c.end)]);
    // The same bar with the right wall taken away.
    const loose = hot ? [[0, 0], [s.L, c.free]] : [[0, 0], [s.a, (s.P * s.a) / (s.A * s.E)], [s.L, (s.P * s.a) / (s.A * s.E)]];
    const dash = [];
    for (let i = 1; i < loose.length; i++) for (let k = 0; k < 16; k++) { const f = (v) => loose[i - 1].map((p, j) => p + v * (loose[i][j] - p)); dash.push([spot(...f(k / 16)), spot(...f((k + 0.55) / 16))]); }
    h.loose.draw(...dash.filter((d) => d.every((p) => p[1] <= moved.map.at.y[1] + 0.02)));
    h.top.position.set(...(hot ? spot(s.L, c.end) : spot(s.a, c.u)));
    h.drop.draw(...(hot ? [] : [[[at, Y - DEEP - 0.06, 0.05], [moved.map.X(s.a), stress.map.at.y[1], 0.05]], [[moved.map.X(s.a), stress.map.at.y[0], 0.05], spot(s.a, 0)]]));
    stage.say(tags.u, hot ? (abs(c.end) < 1e-9 ? 'nothing moves' : `the end moves ${live(c.end / MM, abs(s.alpha * s.top * s.L) / MM)} mm`) : `the load moves ${live(c.u / MM, (s.P * s.L) / (4 * s.A * s.E) / MM)} mm`);
    tags.u.position.set(hot ? X0 + WIDE / 2 : X0 + 1.35, hot ? moved.map.Y(0) + (s.top < 0 ? -0.75 : 0.95) : moved.map.at.y[1] - 0.22, 0.4);
    stage.say(tags.hint, hot ? 'Pull the white dot to heat it' : 'Slide the yellow dot along');
    tags.hint.position.set(hot ? -1.1 : 1.35, Y + 1.0, 0.5);
    stage.show(tags.hint, h.offered && !ctx.blind);
    h.was = s.scenarioId;
    return [];
  },
  law: (s) => (s?.key === 'dT' ? [s.gap > 0 ? String.raw`\sigma=-E\,\frac{\alpha\Delta T\,L-\text{gap}}{L}` : String.raw`\sigma=-E\alpha\,\Delta T`] : [String.raw`R_L=P\,\frac{L-a}{L}`, String.raw`\frac{R_La}{AE}=\frac{R_R(L-a)}{AE}`]),
  liveRows: (s, c) => (s.key === 'dT'
    ? term('it would grow', mm(c.free)) + (s.gap > 0 ? term('the gap closes at', `${plus(c.closeAt)} °C`) : '') + term('it does grow', mm(c.end)) + term('each wall pushes', kn(c.right), CSS.yellow) + total('stress', s.us ? `${minus(c.stress / KSI)} ksi` : `${minus(c.stress / 1e6)} MPa`)
    : term('left wall', kn(c.left), CSS.yellow) + term('right wall', kn(c.right), CSS.yellow) + term('left side stretches', mm(c.u)) + term('right side shortens', mm(c.u - c.end)) + total('the walls together', kn(c.left + c.right))),
  coach(s, c) {
    if (c.most > 250e6) return { title: 'Past yield', body: `The stress is ${mpa(c.most)}. Mild steel yields at 250 MPa, so these formulas no longer hold.` };
    if (s.key === 'dT') {
      if (!s.dT) return { title: 'No change yet', body: 'At the temperature it was fitted, the bar pushes on nothing.' };
      if (s.gap > 0 && !c.closed) return { title: 'The gap is still open', body: `The bar has grown ${mm(c.free)} and the gap is ${mm(s.gap)}. It touches nothing, so the stress is zero. The gap closes at ${plus(c.closeAt)} °C.` };
      if (s.gap > 0) return { title: 'Only the extra counts', body: `The first ${mm(s.gap)} of growth was free. The wall holds back the other ${mm(c.free - s.gap)}, and that is the stress.` };
      return { title: s.dT > 0 ? 'Nothing moves, and it is squeezed' : 'Nothing moves, and it is pulled', body: `Free, the bar would ${s.dT > 0 ? 'grow' : 'shrink'} by ${mm(abs(c.free))}. The walls take that back, so each slice stays where it was. A longer bar wants to ${s.dT > 0 ? 'grow' : 'shrink'} more, over more length, so the stress has no L in it.` };
    }
    const ratio = c.left / c.right;
    if (abs(ratio - 1) < 0.02) return { title: 'Equal sides, equal shares', body: `Both sides are ${fig(s.a)} m long, so they are equally stiff. Each wall takes ${kn(c.left)}.` };
    return { title: 'The short side takes more', body: `What one side stretches, the other must shorten, because the walls do not move. The ${ratio > 1 ? 'left' : 'right'} side is the shorter, so it needs more force for that same ${mm(c.u)}. It takes ${kn(max(c.left, c.right))} of the ${kn(s.P)}.` };
  },
});
