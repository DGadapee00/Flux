/**
 * Application lab: a car braking on a dry and a wet road, with a driver who takes time to react.
 *
 * Shows that stopping distance grows with the square of the speed, while the reaction distance is
 * the part that grows only with the speed, and that a slick road lengthens only the braking part.
 *
 * Numbers: OpenStax University Physics Vol. 1 §3.4, example "How Far Does a Car Go?": 30.0 m/s,
 * deceleration 7.00 m/s² on dry concrete and 5.00 m/s² on wet, reaction time 0.500 s. The book's
 * answers are 64.3 m and 90.0 m braking, plus 15.0 m of reaction, so 79.3 m and 105 m in all.
 * The closed form is d = v t_r + v²/(2a). The check steps the stop in small time steps instead.
 */
import { stoppingDistance } from '@flux/subjects/mechanics/kinematics.js';
import { createFlashes } from '@flux/shells/scene/bodies.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { WHITE, createArea, createLink, createRuler, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createBody, paint, v3 } from '../scene/bodies.js';
import { defineScene } from '../scene/lab.js';
import { fmt } from './define.js';

const { max, min, round } = Math;
const scenarios = [
  { id: 'dry', short: 'Dry', name: 'Dry concrete, 30 m/s', v0: 30, a: 7, tr: 0.5 },
  { id: 'wet', short: 'Wet', name: 'Wet concrete, 30 m/s', v0: 30, a: 5, tr: 0.5 },
  { id: 'slow', short: 'Half speed', name: 'Dry concrete, 15 m/s', v0: 15, a: 7, tr: 0.5 },
];

const ROAD = 2.35;
const ENDS = [-3.6, 3.7];
const N = 121;
const clamp = (x, lo, hi) => min(hi, max(lo, x));
const stop = (s) => stoppingDistance({ v0: s.v0, a: s.a, tReact: s.tr });
/** How far, and how fast, t seconds after the light turns red. */
function at(s, t) {
  const b = clamp(t - s.tr, 0, s.v0 / s.a);
  return { x: s.v0 * min(t, s.tr) + s.v0 * b - 0.5 * s.a * b * b, v: s.v0 - s.a * b };
}
const base = clock({ end: (s) => stop(s).tTotal, watch: 5 });
const time = { ...base, pace(s) { s.run.speed = max(0.7, base.end(s) / 6.5); } };

function build(ctx) {
  const stage = createStage(ctx);
  const ruler = createRuler(stage, { x: ENDS, y: ROAD - 0.1, name: '', unit: 'm' });
  const tar = stage.add(new THREE.Mesh(new THREE.BoxGeometry(ENDS[1] - ENDS[0] + 1.6, 0.1, 1.1), paint(0x3a3d40, { roughness: 0.95 })));
  tar.position.set(0.05, ROAD - 0.05, 0);
  const win = createWindow(stage, { x: { name: 'time', unit: 's', at: [-3.6, 3.7], n: 6 }, y: { name: 'v', unit: 'm/s', at: [-3.3, 0.6], n: 5 } });
  const handle = (color) => {
    const o = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.135, 20, 14), new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true })), true);
    o.renderOrder = 9;
    return Object.assign(o, { hold: grip(o, 0.4) });
  };
  const trace = createTrace(stage, N, M.white);
  const part = (color) => ({
    past: createArea(stage, { n: 60, color, opacity: 0.42 }), ahead: createArea(stage, { n: 60, color, opacity: 0.1 }),
    road: createLink(stage, { color, width: 7, opacity: 0.95 }), rest: createLink(stage, { color, width: 3, opacity: 0.35 }),
    sum: stage.tag('', { cls: 'part', color: color === M.gold ? CSS.gold : CSS.red, rank: 6, answer: true }),
    tag: stage.tag('', { cls: 'part', color: color === M.gold ? CSS.gold : CSS.red, rank: 7, answer: true }),
  });
  return {
    stage, ruler, win, trace, scrub: grip(trace.dot, 0.34),
    car: createBody(stage, 'carSide', 0x4f86a8),
    flashes: createFlashes(stage, { most: 40, color: M.white, r: 0.045 }),
    react: part(M.gold), brake: part(M.red),
    knots: { v0: handle(M.white), tr: handle(M.gold), end: handle(M.red) },
    v: stage.force(M.white, WHITE, 8),
    end: createLink(stage, { color: M.white, width: 2, opacity: 0.7 }),
    total: stage.tag('', { rank: 9, answer: true }),
    hint: stage.tag('Drag a corner', { cls: 'hint', rank: 10 }),
    offered: true,
  };
}

export default defineScene({
  id: 'stopping-distance', exam: 'u1', title: 'Stopping distance', app: true, scenarios,
  hint: 'A driver sees a red light. Drag the corners of the velocity graph.',
  scene: {
    views: { road: { label: 'Road', flat: true, dir: [0, 0, 1], at: [0, -0.25, 0], w: 4.35, h: 4.25 } },
    hand: {
      parts: (h) => [
        { grip: h.knots.v0.hold, axis: 'y', key: 'v0' }, { grip: h.knots.end.hold, axis: 'x', key: 'a' },
        { grip: h.knots.tr.hold, axis: 'x', key: 'tr' }, { grip: h.scrub, axis: 'x', key: 't' },
      ],
      down(s, h) { take(s, h); },
      move(s, h, u, { key }) {
        if (key === 'v0') s.v0 = clamp(round(h.win.inv('y', u)), 1, 45);
        else {
          const t = h.win.inv('x', u);
          if (key === 't') { s.t = clamp(t, 0, time.end(s)); return; }
          if (key === 'tr') s.tr = clamp(round(t * 20) / 20, 0, 2.5);
          else s.a = clamp(round((s.v0 / max(0.1, t - s.tr)) * 4) / 4, 1, 10);
        }
        s.t = time.end(s);
        h.pulled = true;
      },
      up(s, h) {
        h.held = false;
        if (h.pulled) { time.pace(s); runOn(s); }
        h.pulled = false;
      },
    },
  },
  sliders: [
    ['v0', 'Speed (m/s)', [1, 45, 0.5]],
    ['a', 'Braking (m/s²)', [1, 10, 0.25], CSS.red],
    ['tr', 'Reaction time (s)', [0, 2.5, 0.05], CSS.gold],
  ],
  note: 'White corner: speed. Gold: when the brakes go on. Red: how hard they grip.',
  ...time,
  predictions: [
    {
      id: 'sd-speed',
      scenario: 'slow',
      ask: 'Double the speed, from $15$ to $30\\ \\mathrm{m/s}$, on the same dry road. What happens to the two parts of the stop?',
      apply(s) { s.v0 = 30; },
      watch: [
        { id: 'braking', label: 'the braking distance', get: (c) => c.braking, mode: 'factor' },
        { id: 'reaction', label: 'the distance while the driver reacts', get: (c) => c.reaction, mode: 'factor' },
      ],
      expect: { braking: 4, reaction: 2 },
      why: String.raw`While the driver reacts the car holds its speed, so that distance is $v t_r$ and doubles. Braking removes $\tfrac12 m v^2$ of kinetic energy at a steady rate, so the distance is $v^2/(2a)$ and quadruples.`,
    },
    {
      id: 'sd-wet',
      scenario: 'dry',
      ask: 'It rains. The road changes from dry ($7.00\\ \\mathrm{m/s^2}$) to wet ($5.00\\ \\mathrm{m/s^2}$). What happens to the two parts of the stop?',
      apply(s) { s.a = 5; },
      watch: [
        { id: 'reaction', label: 'the distance while the driver reacts', get: (c) => c.reaction },
        { id: 'braking', label: 'the braking distance', get: (c) => c.braking },
      ],
      mode: 'dir',
      expect: { reaction: 'same', braking: 'bigger' },
      why: String.raw`The driver reacts before the brakes touch the road, so the road cannot change that distance. Braking distance is $v^2/(2a)$, and a smaller $a$ makes it longer.`,
    },
    {
      id: 'sd-react',
      scenario: 'dry',
      ask: 'The driver is distracted, and the reaction time grows from $0.5$ to $1.5\\ \\mathrm{s}$. What happens to the two parts?',
      apply(s) { s.tr = 1.5; },
      watch: [
        { id: 'reaction', label: 'the distance while the driver reacts', get: (c) => c.reaction, mode: 'factor' },
        { id: 'braking', label: 'the braking distance', get: (c) => c.braking, mode: 'factor' },
      ],
      factors: [1, 2, 3, 4],
      expect: { reaction: 3, braking: 1 },
      why: String.raw`The car travels at $30\ \mathrm{m/s}$ for the whole reaction time, so three times the time is three times the distance. Braking starts at the same speed with the same $a$, so its distance does not change at all.`,
    },
  ],
  recompute(state, computed) {
    const r = stoppingDistance({ v0: state.v0, a: state.a, tReact: state.tr });
    computed.reaction = r.reaction;
    computed.braking = r.braking;
    computed.total = r.total;
    computed.tBrake = r.tBrake;
    computed.tTotal = r.tTotal;
    computed.kmh = state.v0 * 3.6;
    // The same stop as the area under the velocity graph.
    computed.area = state.v0 * state.tr + 0.5 * state.v0 * r.tBrake;
  },
  second(state) {
    // A time-stepped stop: constant speed while the driver reacts, then constant deceleration to rest.
    const h = 1e-5;
    let x = 0;
    let v = state.v0;
    let t = 0;
    let xReact = 0;
    while (v > 0) {
      const a = t < state.tr - 1e-12 ? 0 : -state.a;
      const next = Math.max(0, v + a * h);
      x += 0.5 * (v + next) * h;
      if (t < state.tr - 1e-12) xReact = x;
      v = next;
      t += h;
    }
    return { total: x, reaction: xReact, braking: x - xReact };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, ruler, win, react, brake } = h;
    const T = c.tTotal;
    const t = ctx.blind ? 0 : clamp(s.t, 0, T);
    if (!h.held) {
      const span = [40, 60, 90, 120, 180, 250, 400, 600, 1200].find((x) => x >= c.total * 1.04) || c.total * 1.1;
      ruler.fit(0, span);
      win.fit({ x: [0, T * 1.08], y: [0, s.v0 * 1.18] });
    } else {
      // While a corner is held the scales only grow, so a longer stop looks longer.
      if (c.total > ruler.range[1]) ruler.fit(0, c.total * 1.04);
      win.fit({ x: [0, max(win.goal.x[1], T * 1.02)], y: win.goal.y });
    }
    win.face(ctx);
    const S = (x) => ruler.X(x);
    const [X, Y] = [(u) => min(win.X(u), win.at.x[1] + 0.3), win.Y];
    const now = at(s, t);
    // Nose at the distance covered.
    const size = 1.35;
    h.car.place(S(now.x) - 0.5 * size, ROAD, 0, size);
    h.car.roll((S(now.x) - S(0)) / (0.085 * size));
    h.car.brake(t > s.tr && t > 0);
    h.trace.draw(Array.from({ length: N }, (_, i) => { const u = (T * i) / (N - 1); return [X(u), Y(at(s, u).v), 0.03]; }), (t / T) * (N - 1));
    const y = ROAD + 0.95;
    const wash = (g, a, b, x0, x1, name) => {
      const mid = clamp(t, a, b);
      const fill = (area, p, q) => area.draw((f) => { const u = p + f * (q - p); return [X(u), Y(0), Y(at(s, u).v), 0.01]; });
      fill(g.past, a, mid);
      fill(g.ahead, mid, b);
      const gone = at(s, mid).x;
      if (gone > x0 + 1e-6) g.road.set([S(x0), y, 0], [S(gone), y, 0]); else g.road.hide();
      if (gone < x1 - 1e-6) g.rest.set([S(gone), y, 0], [S(x1), y, 0]); else g.rest.hide();
      const text = `${fmt(gone - x0, 3)} m`;
      stage.say(g.tag, `${name} ${text}`);
      g.tag.position.set((S(x0) + S(x1)) / 2 + (name === 'reacting' ? -0.1 : 0), y + (name === 'reacting' ? 0.62 : 0.28), 0);
      stage.show(g.tag, gone - x0 > 0.05);
      stage.say(g.sum, `area ${text}`);
      g.sum.position.set(X(a + (b - a) * (name === 'reacting' ? 0.5 : 0.3)), Y(s.v0 * 0.3), 0);
      stage.show(g.sum, X(mid) - X(a) > 0.9 || (t >= T && X(b) - X(a) > 0.9));
    };
    wash(react, 0, s.tr, 0, c.reaction, 'reacting');
    wash(brake, s.tr, T, c.reaction, c.total, 'braking');
    h.flashes.draw((u) => [S(at(s, u).x), ROAD + 0.72, 0], T, T > 8 ? 1 : 0.5, t);
    h.v.set(v3(S(now.x) + 0.08, ROAD + 0.32, 0), v3(1, 0, 0), 0.045 * now.v, `${fmt(now.v, 2)} m/s`, v3(0.35, 0.25, 0));
    h.end.set([S(c.total), ROAD, 0], [S(c.total), y + 0.2, 0]);
    stage.say(h.total, `stops at ${fmt(c.total, 3)} m`);
    h.total.position.set(clamp(S(c.total), -2.4, 2.9), ROAD - 0.95, 0);
    stage.show(h.total, t >= T);
    h.knots.v0.position.set(X(0), Y(s.v0), 0.06);
    h.knots.tr.position.set(X(s.tr), Y(s.v0), 0.07);
    h.knots.end.position.set(X(T), Y(0), 0.06);
    for (const k of Object.values(h.knots)) k.visible = !ctx.blind;
    h.hint.position.set(X(s.tr) + 1.05, Y(s.v0) + 0.2, 0);
    stage.show(h.hint, h.offered && !ctx.blind && !s.run.playing);
    return [{ object: h.car.o, r: 0.35 }];
  },
  law: () => [
    String.raw`d = v\,t_r + \dfrac{v^2}{2a}`,
    String.raw`0 = v^2 - 2a\,d_{\text{braking}}`,
  ],
  readoutCells(state, computed) {
    return [
      ['Total stopping distance', `${fmt(computed.total, 3)} m`],
      ['Braking distance', `${fmt(computed.braking, 3)} m`],
      ['Distance during the reaction', `${fmt(computed.reaction, 3)} m`],
      ['Time to stop', `${fmt(computed.tTotal, 3)} s`],
      ['Speed', `${fmt(computed.kmh, 3)} km/h`],
    ];
  },
  coach(state, computed) {
    return {
      title: 'A car braking at a red light',
      body: [
        String.raw`For the first $${fmt(state.tr, 3)}$ s the driver has not yet touched the brake, so the car keeps its speed and covers $v t_r = ${fmt(computed.reaction, 3)}$ m. Then the brakes slow it at a steady $a$. Setting the final speed to zero in $v^2 = v_0^2 - 2 a d$ gives the braking distance $v_0^2/(2a) = ${fmt(computed.braking, 3)}$ m. The area under the velocity graph is the whole stop, ${fmt(computed.area, 3)} m.`,
        String.raw`Speed enters the two parts differently. The reaction part grows with the speed. The braking part grows with its square, so a car at twice the speed needs four times the braking distance. That is why the speed limit near a school is low.`,
        String.raw`<b>What the model leaves out.</b> The deceleration here is a constant. On a real road it is set by the friction between tire and road, so it changes with the tires, the surface and the slope, and it fades if the brakes overheat. Air drag helps a little at highway speed. Driver reaction time is not one number: it is about half a second for an alert driver and longer for a tired or distracted one.`,
      ],
    };
  },
});
