/**
 * Lever: copper and nickel, which mix in any amount. The learner drags an alloy through the lens. The tie line
 * at its temperature opens up below, wide enough to read, as a balance with the alloy at its pivot, and a section
 * of the metal fills with grains.
 *
 * Shows two different readings: the ends of the tie line give what each phase is made of, and the arm on the far
 * side gives how much of it there is. The lens is ideal-solution equilibrium in closed form. The second method
 * checks that one line touches both Gibbs energy curves at the tie line's ends, and that the drawn section holds
 * each phase in its share (packages/subjects/src/matsci/phasediagram.js).
 */
import { ALPHA, LIQUID, createSection } from '@flux/subjects/matsci/eutectic.js';
import { CU, NI, TOP, boundaries, phaseState } from '@flux/subjects/matsci/phasediagram.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { createFace, ink, patch } from '../scene/section.js';
import { fig } from '../ui/format.js';

const { abs, max, min, round } = Math;
const FLOOR = 1300;
const pct = (x) => `${fig(round(1000 * x) / 10)}%`;
const BOUND = boundaries();
/** Temperature at which a boundary passes a composition. */
const heightAt = (line, x) => {
  const i = max(1, line.findIndex(([a]) => a >= x));
  const [[a, Ta], [b, Tb]] = [line[i - 1], line[i]];
  return Ta + ((x - a) / (b - a)) * (Tb - Ta);
};

const scenarios = [
  { id: 'mid', short: '50% nickel', name: '50% Ni at 1550 K: liquid and solid', x0: 0.5, cool: TOP - 1550, given: '' },
  { id: 'cooler', short: 'Cooler', name: '50% Ni at 1540 K', x0: 0.5, cool: TOP - 1540, given: '' },
  { id: 'nickel', short: '80% nickel', name: '80% Ni at 1660 K', x0: 0.8, cool: TOP - 1660, given: '' },
  { id: 'solid', short: 'All solid', name: '50% Ni at 1450 K: all solid', x0: 0.5, cool: TOP - 1450, given: '' },
];

const CUT = { x: [-2.95, 3.2], y: [-3.35, -1.85], nx: 360, ny: 88 };
const BEAM = { x: [-2.3, 2.55], y: -0.72 };
const FILL = [ink(M.red, 0x000000, 0.3), ink(M.blue, 0x0b1a24, 0.45)];

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: 'nickel', unit: 'atom %', times: 100, at: [-2.75, 3.2], n: 5 }, y: { name: 'temperature', unit: 'K', at: [0.95, 3.12], n: 4 } });
  map.fit({ x: [0, 1], y: [FLOOR, TOP] }, true);
  patch(stage, map, [...BOUND.liq, [1, TOP], [0, TOP]], M.red, 0.13);
  patch(stage, map, [...BOUND.sol, [1, FLOOR], [0, FLOOR]], M.blue, 0.2);
  createLines(stage, { width: 2, opacity: 0.85, color: M.red }).draw(BOUND.liq.map(([x, T]) => [map.X(x), map.Y(T), 0.02]));
  createLines(stage, { width: 2, opacity: 0.85, color: M.blue }).draw(BOUND.sol.map(([x, T]) => [map.X(x), map.Y(T), 0.02]));
  const arm = () => createLines(stage, { width: 9, opacity: 1, answer: true, most: 4 });
  const point = stage.bead(0.12, M.yellow, false);
  const tag = (text, more) => stage.tag(text, { cls: 'part', ...more });
  tag('all liquid', { rank: 4, given: true, x: map.X(0.2), y: map.Y(1640), z: 0.1, color: CSS.red });
  tag('all solid α', { rank: 4, given: true, x: map.X(0.8), y: map.Y(1430), z: 0.1, color: CSS.blue });
  return {
    stage, map, point, hold: grip(point, 0.5), section: createSection(CUT.nx, CUT.ny), metal: createFace(stage, CUT),
    level: createLines(stage, { color: M.yellow, width: 1.6, opacity: 0.45, most: 80 }),
    zoom: createLines(stage, { color: M.white, width: 1.2, opacity: 0.35, most: 4, answer: true }),
    small: createLines(stage, { color: M.white, width: 3, opacity: 0.9, most: 4, answer: true }),
    arms: [arm(), arm()], ends: [M.red, M.blue].map((c) => stage.bead(0.1, c)), pivot: stage.bead(0.12, M.yellow),
    tags: {
      now: tag('', { cls: 'part live', rank: 9, given: true, color: CSS.yellow }),
      wL: tag('', { rank: 8, answer: true, color: CSS.red }), wS: tag('', { rank: 8, answer: true, color: CSS.blue }),
      xL: tag('', { rank: 7, answer: true, color: CSS.red }), xS: tag('', { rank: 7, answer: true, color: CSS.blue }),
      one: tag('', { rank: 7, answer: true }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
    },
    offered: true,
  };
}

const small = createSection(120, 30);
const drawn = (c) => ({ first: c.WS, firstPhase: ALPHA, stripes: 0, done: 0 });

export default defineScene({
  id: 'lever', exam: 'u3', title: 'Lever', hint: 'Drag the yellow dot into the lens. Read two things below: where the line ends, and how long each arm is.', gapLimit: 1e-2, scenarios,
  scene: {
    views: { lens: { label: 'Lens', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 3.62, h: 3.72 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'xy' }],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, at) {
        s.x0 = round(200 * min(0.99, max(0.01, h.map.inv('x', at.x)))) / 200;
        s.cool = TOP - round(min(TOP, max(FLOOR, h.map.inv('y', at.y))));
      },
    },
  },
  sliders: [
    ['x0', 'Nickel in the alloy (atom %)', [1, 99, 0.5], CSS.yellow],
    ['T', 'Temperature (K)', [FLOOR, TOP, 1]],
  ],
  get: (s, key) => (key === 'T' ? round(10 * (TOP - s.cool)) / 10 : round(1000 * s.x0) / 10),
  set(s, key, v) {
    if (key === 'x0') s.x0 = v / 100;
    else {
      s.cool = TOP - v;
      s.run.playing = false;
    }
  },
  note: 'The section is a drawing. Its areas are the computed shares of the atoms. The metals are treated as ideal solutions, so a measured diagram differs a little.',
  // Play cools the alloy through the lens and stops when the last liquid is gone.
  ...mover('cool', { from: (s) => TOP - min(TOP, heightAt(BOUND.liq, s.x0) + 6), to: (s) => TOP - heightAt(BOUND.sol, s.x0) + 5, watch: 11 }),
  sweep: () => ({ key: 'cool', lo: 0, hi: TOP - FLOOR }),
  compute: (s) => ({ ...phaseState({ x0: s.x0, T: TOP - s.cool }), x0: s.x0, T: TOP - s.cool }),
  verify(s, c) {
    let n = 0;
    for (const p of small.draw(drawn(c))) n += p === ALPHA;
    return max(c.gap * 100, abs(n / (120 * 30) - c.WS));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, map, tags } = h;
    map.face(ctx);
    const [X, Y] = [map.X(c.x0), map.Y(c.T)];
    h.point.position.set(X, Y, 0.3);
    h.hold.visible = !ctx.blind;
    if (!ctx.blind) {
      const phase = h.section.draw(drawn(c));
      h.metal.paint(String(c.WS), (k) => FILL[phase[k] === LIQUID ? 0 : 1]);
    }
    // A dashed level at this temperature, so that the diagram can be read by eye with the answers hidden.
    const [a, b] = map.at.x;
    h.level.draw(...Array.from({ length: 40 }, (_, i) => [a + ((b - a) * i) / 40, a + ((b - a) * (i + 0.5)) / 40]).map(([p, q]) => [[p, Y, 0.05], [q, Y, 0.05]]));

    const two = c.region === 'two';
    const [x0, x1] = BEAM.x;
    const y = BEAM.y;
    const at = two ? x0 + ((c.x0 - c.xL) / (c.xS - c.xL)) * (x1 - x0) : 0;
    h.small.draw(...(two ? [[[map.X(c.xL), Y, 0.1], [map.X(c.xS), Y, 0.1]]] : []));
    h.zoom.draw(...(two ? [[[map.X(c.xL), Y, 0.04], [x0, y, 0.04]], [[map.X(c.xS), Y, 0.04], [x1, y, 0.04]]] : []));
    h.arms[0].draw(...(two ? [[[x0, y, 0.1], [at, y, 0.1]]] : []));
    h.arms[1].draw(...(two ? [[[at, y, 0.1], [x1, y, 0.1]]] : []));
    h.arms[0].o.material.color.set(M.blue);
    h.arms[1].o.material.color.set(M.red);
    h.ends.forEach((o, i) => { o.visible = two; o.position.set(i ? x1 : x0, y, 0.2); });
    h.pivot.visible = two;
    h.pivot.position.set(at, y, 0.3);

    stage.say(tags.now, `${round(c.T)} K`);
    tags.now.position.set(X + (c.x0 < 0.8 ? 0.55 : -0.55), Y + 0.27, 0.4);
    stage.show(tags.now, true);
    const put = (o, text, x, up, on) => {
      stage.say(o, text);
      o.position.set(x, y + up, 0.4);
      stage.show(o, on);
    };
    const mid = (p, q) => min(2.3, max(-2.1, (p + q) / 2));
    // Each share stands over the arm that measures it. When the two would meet they move apart.
    let [m0, m1] = [mid(x0, at), mid(at, x1)];
    if (m1 - m0 < 2.4) { const c0 = min(1.1, max(-0.9, (m0 + m1) / 2)); [m0, m1] = [c0 - 1.2, c0 + 1.2]; }
    put(tags.wS, `solid α ${pct(c.WS)}`, m0, 0.34, two);
    put(tags.wL, `liquid ${pct(c.WL)}`, m1, 0.34, two);
    put(tags.xL, `liquid is ${pct(c.xL ?? 0)} Ni`, x0 + 0.65, -0.38, two);
    put(tags.xS, `α is ${pct(c.xS ?? 0)} Ni`, x1 - 0.35, -0.38, two);
    put(tags.one, c.region === 'liquid' ? 'one phase: all liquid' : 'one phase: all solid α', 0.1, 0, !two);
    stage.say(tags.hint, 'Drag the yellow dot');
    tags.hint.position.set(map.X(0.5), map.Y(1745), 0.5);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law: () => [String.raw`\textcolor{#fc6255}{W_L}=\frac{x_\alpha-x_0}{x_\alpha-x_L}`, String.raw`\textcolor{#58c4dd}{W_\alpha}=\frac{x_0-x_L}{x_\alpha-x_L}`],
  liveRows(s, c) {
    return total('alloy', `${pct(c.x0)} Ni at ${round(c.T)} K`)
      + (c.WL > 0 ? term('liquid', `${pct(c.WL)}, ${pct(c.region === 'two' ? c.xL : c.x0)} Ni`, CSS.red) : '')
      + (c.WS > 0 ? term('solid α', `${pct(c.WS)}, ${pct(c.region === 'two' ? c.xS : c.x0)} Ni`, CSS.blue) : '');
  },
  coach(s, c) {
    if (c.region === 'liquid') return { title: 'All liquid', body: `The alloy starts to freeze at ${round(heightAt(BOUND.liq, c.x0))} K. Pure copper freezes at ${round(CU.Tm)} K and pure nickel at ${round(NI.Tm)} K. An alloy between them freezes over a range.` };
    if (c.region === 'solid') return { title: 'All solid', body: `One solid is left, with the alloy’s own ${pct(c.x0)} nickel. A real casting cools too fast for this: the middle of each grain froze first and stays richer in nickel.` };
    return { title: 'Ends for what, arms for how much', body: `The line ends at ${pct(c.xL)} nickel for the liquid and ${pct(c.xS)} for the solid. Any alloy on this line has the same two. How much of each depends on where the alloy sits: the blue arm on the liquid’s side measures the solid.` };
  },
});
