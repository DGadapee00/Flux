/** Shows how much a fishery can take: stock against time for every harvest at once, with the
 * equilibria on the end wall. Closed forms in harvestStock; verify() steps the equation by RK4 and
 * finds the equilibria by watching where the slope changes sign. */
import { harvestEquilibria, harvestStock, integrate } from '@flux/subjects/math/ode.js';
import { defineScene, term, total } from '../scene/lab.js';
import { Arrow, CSS, M, THREE, createStage, fatLine, grip, updateFatLine } from '../scene/stage.js';
import { clock, holdStart, runOn } from '../scene/clock.js';
import { createRun, createWindow } from '../scene/window.js';
import { signed } from '../scene/phase.js';
import { niceStep } from '../scene/run.js';

const { abs, ceil, max, min } = Math;
const base = { r: 1, K: 10, H: 1, y0: 8, t0: 0, t: 3, long: 12, win: [12, 3.5] };
const scenarios = [
  { id: 'harvest', short: 'Below the limit', name: 'A harvest the stock can stand', ...base, y0: 4 },
  { id: 'over', short: 'Above the limit', name: 'A harvest above the limit', ...base, H: 3 },
  { id: 'critical', short: 'At the limit', name: 'The largest harvest that balances', ...base, H: 2.5 },
  { id: 'logistic', short: 'No fishing', name: 'Growth with no harvest', ...base, H: 0, y0: 1 },
];
const rate = (s) => (t, y) => s.r * y * (1 - y / s.K) - s.H;
const stock = (s, t, H = s.H) => harvestStock(s.r, s.K, H, s.y0, t).y;
const limitOf = (s) => (s.r * s.K) / 4;
const end = (s) => s.long;
const time = clock({ end, watch: 8 });

const NT = 60;
const NH = 28;
const LINES = 8;

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'time', unit: 'years', n: 6, at: [-5.5, 5.5] },
    y: { name: 'stock', unit: 'thousand t', color: CSS.yellow, n: 6, at: [-3, 3] },
    z: { name: 'harvest', unit: 'thousand t a year', color: CSS.blue, n: 5, at: [3, -3] },
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NT + 1) * (NH + 1) * 3), 3));
  const index = [];
  for (let i = 0; i < NH; i++) for (let j = 0; j < NT; j++) {
    const p = i * (NT + 1) + j;
    index.push(p, p + 1, p + NT + 2, p, p + NT + 2, p + NT + 1);
  }
  geometry.setIndex(index);
  const line = (n, color, width, opacity = 1) => stage.add(fatLine(new Array(n * 3).fill(0), { color, width, opacity }), true);
  const ball = (color, r = 0.17) => stage.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color })));
  const start = ball(M.white);
  const boat = ball(M.blue);
  const arrow = () => stage.add(new Arrow(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 0.8, M.white, undefined, undefined, 0.035), true);
  return {
    stage, win, start, boat,
    run: createRun(stage),
    skin: stage.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: M.yellow, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false })), true),
    family: Array.from({ length: LINES }, () => line(NT + 1, M.yellow, 1.4, 0.28)),
    holds: line(60, M.green, 4.2),
    tips: line(60, M.red, 3),
    level: line(2, M.green, 1.6, 0.7),
    edge: line(2, M.red, 1.6, 0.7),
    post: stage.add(fatLine([0, 0, 0, 0, 1, 0], { color: M.blue, width: 1.6, opacity: 0.7 })),
    arrows: [arrow(), arrow(), arrow()],
    startGrip: grip(start, 0.8),
    boatGrip: grip(boat, 0.8),
    tags: {
      now: stage.tag('', { color: CSS.yellow, rank: 8, answer: true }),
      upper: stage.tag('', { color: CSS.green, rank: 7, answer: true }),
      lower: stage.tag('', { color: CSS.red, rank: 6, answer: true }),
      take: stage.tag('', { color: CSS.blue, rank: 7, given: true }),
      gone: stage.tag('', { cls: 'part', rank: 5, answer: true }),
    },
    hint: stage.tag('Drag the stock or the harvest', { cls: 'hint', rank: 9 }),
    offered: true,
    key: '',
  };
}

export default defineScene({
  id: 'phase-line', exam: 'u1', title: 'Harvested fishery', hint: 'Drag the starting stock, or the blue ball to change the harvest.', gapLimit: 1e-6, scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [0.72, 0.42, 0.7], at: [0.2, -0.2, 0], w: 6.4, h: 4.9 },
      graph: { label: 'Time graph', flat: true, dir: [0, 0, 1], at: [-0.1, -0.2, 0], w: 6.5, h: 4.3 },
      balance: { label: 'Phase line', flat: true, dir: [1, 0, 0], at: [0, -0.2, 0], w: 4.4, h: 4.3 },
    },
    hand: {
      parts: (h) => [{ grip: h.startGrip, axis: 'y' }, { grip: h.boatGrip, axis: 'z', boat: true }],
      down(s, h) {
        h.offered = false;
        holdStart(s);
      },
      move(s, h, value, part) {
        if (part.boat) {
          const H = min(max(h.win.inv('z', value), 0), s.win[1]);
          // It rests on the limit when it comes near, so the one-root case can be found by hand.
          s.H = abs(H - limitOf(s)) < 0.04 * limitOf(s) ? limitOf(s) : Math.round(H * 20) / 20;
          s.t = end(s);
        } else {
          s.y0 = Math.round(min(max(h.win.inv('y', value), 0), s.win[0]) * 20) / 20;
          s.t = s.t0;
        }
      },
      up: runOn,
    },
  },
  sliders: [
    ['y0', 'Starting stock (thousand t)', [0, 14, 0.05]],
    ['H', 'Harvest (thousand t a year)', [0, 4, 0.05], CSS.blue],
    ['r', 'Growth rate r (per year)', [0.2, 2, 0.05]],
    ['K', 'Room for K (thousand t)', [4, 14, 0.5]],
  ],
  note: 'Every yellow curve starts from the same stock. Only the harvest differs.',
  ...time,
  compute(s) {
    const { critical, roots } = harvestEquilibria(s.r, s.K, s.H);
    const { y, gone } = harvestStock(s.r, s.K, s.H, s.y0, s.t);
    const out = { t: s.t, y, critical, roots, count: roots.length === 2 && roots[1] - roots[0] > 1e-9 ? 2 : roots.length ? 1 : 0, rate: y > 0 || s.H === 0 ? rate(s)(0, y) : 0 };
    if (roots.length) Object.assign(out, { lower: roots[0], upper: roots[1] });
    if (Number.isFinite(gone)) out.gone = gone;
    return out;
  },
  verify(s, c) {
    const until = min(s.t, c.gone ?? Infinity);
    let gap = abs(integrate(rate(s), 0, s.y0, until, 8192).end - c.y) / s.K;
    if (c.count < 2) return gap;
    // Between the roots the stock grows. Find where the growth starts and stops, by halving.
    const root = (lo, hi) => { const up = rate(s)(0, hi) > 0; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (rate(s)(0, m) > 0 === up) hi = m; else lo = m; } return (lo + hi) / 2; };
    gap = max(gap, abs(root(0, s.K / 2) - c.lower), abs(root(1.2 * s.K, s.K / 2) - c.upper));
    return gap;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win } = h;
    if (s.run.fresh) {
      h.offered = true;
      s.run.fresh = false;
    }
    if (s.run.sized !== `${s.r}|${s.K}`) {
      s.run.sized = `${s.r}|${s.K}`;
      s.win = [1.2 * max(s.K, s.y0 / 1.2), 1.4 * limitOf(s)];
      s.win[1] = ceil(s.win[1] / niceStep(s.win[1] / 8)) * niceStep(s.win[1] / 8);
      s.long = max(ceil(1.15 * s.t), ceil(12 / s.r));
      win.fit({ x: [0, s.long], y: [0, s.win[0]], z: [0, s.win[1]] });
      time.pace(s);
    }
    const seen = win.face(ctx);
    const { X, Y, Z } = win;
    const [top, most] = s.win;
    const key = [seen.moved, s.r, s.K, s.y0, s.long].join();
    if (key !== h.key || seen.moved) {
      h.key = key;
      const p = h.skin.geometry.attributes.position;
      for (let i = 0; i <= NH; i++) for (let j = 0; j <= NT; j++) {
        const [H, t] = [(i / NH) * most, (j / NT) * s.long];
        p.setXYZ(i * (NT + 1) + j, X(t), Y(min(top, stock(s, t, H))), Z(H));
      }
      p.needsUpdate = true;
      h.skin.geometry.computeBoundingSphere();
      h.family.forEach((o, i) => {
        const H = (i / (LINES - 1)) * most;
        updateFatLine(o, new Float32Array(Array.from({ length: NT + 1 }, (_, j) => { const t = (j / NT) * s.long; return [X(t), Y(min(top, stock(s, t, H))), Z(H)]; }).flat()));
      });
      // The balance r y (1 − y/K) = H, on the wall where time ends.
      const wall = (from, to) => new Float32Array(Array.from({ length: 60 }, (_, i) => { const y = from + (i / 59) * (to - from); return [X(s.long), Y(y), Z(s.r * y * (1 - y / s.K))]; }).flat());
      updateFatLine(h.holds, wall(s.K, s.K / 2));
      updateFatLine(h.tips, wall(0, s.K / 2));
    }
    const z = Z(s.H);
    const now = h.run.draw(0, ctx.t, s.long, (t) => [X(t), Y(min(top, stock(s, t))), z]);
    const y = stock(s, now);
    h.start.position.set(X(0), Y(s.y0), z);
    h.boat.position.set(X(s.long), Y(0), z);
    updateFatLine(h.post, [X(s.long), Y(0), z, X(s.long), Y(top), z]);
    const both = c.count === 2;
    h.level.visible = c.count > 0;
    h.edge.visible = both;
    if (c.count) updateFatLine(h.level, [X(0), Y(c.upper), z, X(s.long), Y(c.upper), z]);
    if (both) updateFatLine(h.edge, [X(0), Y(c.lower), z, X(s.long), Y(c.lower), z]);

    // The phase line itself: which way the stock moves in each stretch between the equilibria.
    const cuts = [0, ...(both ? [c.lower, c.upper] : c.count ? [c.upper] : []), top];
    h.arrows.forEach((a, i) => {
      const [lo, hi] = [cuts[i], cuts[i + 1]];
      a.visible = hi !== undefined && Y(hi) - Y(lo) > 0.45;
      if (!a.visible) return;
      const len = min(0.95, 0.7 * (Y(hi) - Y(lo)));
      const up = rate(s)(0, (lo + hi) / 2) > 0 ? 1 : -1;
      a.position.set(X(s.long) + 0.02, (Y(lo) + Y(hi)) / 2 - (up * len) / 2, z);
      a.setDirection(new THREE.Vector3(0, up, 0));
      a.setLength(len);
    });

    const { now: tn, upper, lower, take, gone } = h.tags;
    const side = seen.right.clone().setY(0);
    const beside = (o, x, yy, k) => o.position.set(x, yy, z).addScaledVector(side, k);
    stage.say(tn, signed(Number(y.toPrecision(3))));
    beside(tn, X(now), Y(min(top, y)) + 0.42, seen.end ? -0.75 : 0);
    stage.show(tn, now > 0.03 * s.long && y > 0);
    stage.say(upper, c.count ? `${both ? 'settles at' : 'balances at'} ${signed(Number((c.upper ?? 0).toPrecision(3)))}` : '');
    beside(upper, X(s.long), Y(c.upper ?? 0) + 0.32, seen.end ? 1.15 : -1.1);
    stage.show(upper, c.count > 0);
    stage.say(lower, both && c.lower > 0 ? `tips at ${signed(Number(c.lower.toPrecision(3)))}` : '');
    beside(lower, X(s.long), Y(c.lower ?? 0) + (seen.end ? 0 : 0.3), seen.end ? 1 : -1.1);
    stage.show(lower, both && c.lower > 0);
    stage.say(take, `take ${signed(s.H)}`);
    beside(take, X(s.long), Y(0) + 0.3, 0.7);
    stage.say(gone, c.gone < s.long ? 'none left' : '');
    beside(gone, X(min(c.gone ?? 0, s.long)), Y(0) + 0.32, 0.5);
    stage.show(gone, c.gone < s.long && !seen.end);
    h.hint.position.copy(h.start.position).add(new THREE.Vector3(0, Y(s.y0) > 1.6 ? -0.8 : 0.75, 0)).addScaledVector(side, 1.1);
    stage.show(h.hint, h.offered && !ctx.blind && !seen.end);
    return [{ object: h.start, r: 0.16 }, { object: h.boat, r: 0.16 }];
  },
  law: () => [String.raw`y'=ry\left(1-\dfrac yK\right)-H`, String.raw`y'=0:\quad y_\pm=\dfrac K2\left[1\pm\sqrt{1-\dfrac{4H}{rK}}\right]`],
  liveRows: (s, c) => term('growth r y (1 − y/K)', `${signed(c.rate + (c.y > 0 ? s.H : 0))}`) + term('harvest H', `−${signed(s.H)}`, CSS.blue) + total('y′', `${signed(c.rate)} a year`) + term('stock y', `${signed(c.y)} thousand t`, CSS.yellow) + term('largest H that balances', signed(c.critical)) + term('equilibria', c.count ? c.roots.slice(2 - c.count).map((v) => signed(Number(v.toPrecision(4)))).join(' and ') : 'none'),
  coach: (s, c) => (c.count === 2 && s.H > 0
    ? { title: 'Two balances, and one is a cliff', body: 'At the green level growth pays for the harvest, and a stock pushed off it comes back. At the red level they balance too, but a stock a little below it keeps falling.' }
    : c.count === 1 ? { title: 'The two balances have met', body: 'This harvest takes the most the stock can grow in a year. From above, the stock settles. One bad season puts it below, and it runs out.' }
      : c.count === 0 ? { title: 'No stock is large enough', body: 'The harvest is above rK/4, so growth never covers it. The stock falls from any start. It is slowest near K/2, where it can look steady for years.' }
        : { title: 'Growth that limits itself', body: 'With no harvest, any stock above zero climbs to K. The growth is fastest at half of K.' }),
});
