/**
 * Shows a hot part going into a tank of water, and the two coming to one temperature. Beside the tank, each
 * body is a column: its width is its heat capacity mc and its height is its temperature. So an area is an
 * amount of heat, and the area the part loses is the area the water gains, whatever the shapes. Under the
 * columns, the same two temperatures run against time.
 *
 * Specific heats of metals are OpenStax UP2 §1.4's, at 25 °C, held constant. Water is IAPWS-IF97 at one
 * atmosphere. The contact, G in W/K, is chosen: it sets how long it takes and not where it ends. If the
 * water reaches 100 °C, the rest of the heat makes steam, which is counted as part of the system.
 * verify() steps the exchange by RK4 on each side of the moment boiling starts.
 */
import { fromC, satP, waterTP } from '@flux/subjects/thermo';
import { quench } from '@flux/subjects/thermo/closed.js';
import { integrate } from '@flux/subjects/math/ode.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock, holdStart } from '@flux/shells/scene/clock.js';
import { CSS, M, THREE, createStage, fatLine, grip, updateFatLine } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total } from '../scene/lab.js';
import { createQuenchTank } from '../scene/quench-tank.js';
import { num } from '../scene/units.js';

const { abs, ceil, max, min, round } = Math;
const ATM = 101325;
const BOIL = satP(ATM);
const steel = { part: 'steel', m1: 5, c1: 452, T1: 450, m2: 4, T2: 20, G: 100 };
const scenarios = [
  { id: 'steel', short: 'Steel part', name: 'A hot steel part in a tank of water', ...steel },
  { id: 'boils', short: 'Too little water', name: 'A hotter part in too little water', ...steel, T1: 800, m2: 2 },
  { id: 'metal', short: 'Unknown metal', name: 'A block of unknown metal in a cup of water', part: 'block', m1: 0.4, c1: 900, T1: 100, m2: 0.25, T2: 20, G: 12 },
];

/** Water's c_p at the middle of the range it warms through, unless a problem gives its own. */
const cWater = (s) => s.c2 ?? waterTP(fromC(min(95, s.T2 + 15)), ATM).cp;
const params = (s) => ({ C1: s.m1 * s.c1, T1: s.T1, C2: s.m2 * cWater(s), T2: s.T2, G: s.G, Tb: BOIL.T - 273.15, latent: BOIL.hfg });
const settle = (s) => { const p = params(s); return (6 * p.C1 * p.C2) / (p.G * (p.C1 + p.C2)); };
const time = clock({ end: settle, watch: 8 });
const N = 200;
const FLOOR = [-3.45, -3.3];

function build(ctx) {
  const stage = createStage(ctx);
  const temp = (name, unit, at) => createWindow(stage, { x: { name, unit, n: 5, at: [-0.95, 4.8] }, y: { name: 'T', unit: '°C', n: 4, at } });
  const bars = temp('mc', 'kJ/K', [0.95, 3.75]);
  const graph = temp('time', 's', [-3.35, -0.55]);
  const block = (opacity, answer = false) => {
    const m = stage.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false })), answer);
    return m;
  };
  const line = (color, width, opacity, answer = true) => stage.add(fatLine(new Array(15).fill(0), { color, width, opacity }), answer);
  const knob = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })));
  const [hot, cold] = [createTrace(stage, N, M.red), createTrace(stage, N, M.blue)];
  return {
    tank: createQuenchTank(stage, FLOOR), stage, bars, graph, hot, cold, knob,
    body: [block(0.62), block(0.62)], gave: block(0.34, true), got: block(0.45, true),
    start: [line(M.white, 1.4, 0.6, false), line(M.white, 1.4, 0.6, false)],
    end: line(M.yellow, 2.2, 0.9), endLow: line(M.yellow, 1.4, 0.6),
    grips: { knob: grip(knob, 0.55), hot: grip(hot.dot, 0.5), cold: grip(cold.dot, 0.5) },
    tags: {
      hot: stage.tag('', { cls: 'part', color: CSS.red, rank: 7, given: true }),
      cold: stage.tag('', { cls: 'part', color: CSS.blue, rank: 7, given: true }),
      gave: stage.tag('', { cls: 'part', color: CSS.red, rank: 6, answer: true }),
      got: stage.tag('', { cls: 'part', color: CSS.blue, rank: 6, answer: true }),
      steam: stage.tag('', { cls: 'part', rank: 5, answer: true }),
      end: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
      nowHot: stage.tag('', { cls: 'part', color: CSS.red, rank: 8, answer: true }),
      nowCold: stage.tag('', { cls: 'part', color: CSS.blue, rank: 8, answer: true }),
      hint: stage.tag('Drag its temperature', { cls: 'hint', rank: 8 }),
    },
    offered: true,
  };
}

const heat = (J) => (abs(J) < 0.5 ? '0 J' : abs(J) < 999.5 ? `${num(J)} J` : abs(J) < 999.5e3 ? `${num(J / 1e3)} kJ` : `${num(J / 1e6)} MJ`);
const deg = (T) => `${T.toFixed(1)} °C`;

export default defineScene({
  id: 'quench', exam: 'u2', title: 'Quench', hint: 'Drag the top of the hot column.', gapLimit: 1e-6, scenarios,
  scene: {
    views: { graph: { label: 'Tank and graphs', flat: true, dir: [0, 0, 1], at: [-0.15, 0, 0], w: 5.5, h: 4.4 } },
    hand: {
      parts: (h) => [{ grip: h.grips.knob, axis: 'y', part: 'T1' }, { grip: h.grips.hot, axis: 'x', part: 't' }, { grip: h.grips.cold, axis: 'x', part: 't' }],
      down(s, h, _p, part = _p) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
        h.held = part;
      },
      move(s, h, v, { part }) {
        if (part === 'T1') {
          const most = s.part === 'steel' ? 900 : 100;
          s.T1 = round(min(most, max(s.T2 + 5, h.bars.inv('y', v))) / (s.part === 'steel' ? 5 : 1)) * (s.part === 'steel' ? 5 : 1);
          holdStart(s);
          h.dropped = true;
        } else s.t = min(settle(s), max(0, h.graph.inv('x', v)));
      },
      up(s, h) {
        if (h.dropped) s.run.playing = true;
        h.dropped = false;
      },
    },
  },
  sliders: [
    ['T1', 'Hot part at the start (°C)', (s) => (s.part === 'steel' ? [100, 900, 5] : [30, 100, 1]), CSS.red],
    ['m1', 'Mass of the part (kg)', (s) => (s.part === 'steel' ? [1, 10, 0.1] : [0.05, 1, 0.01]), CSS.red],
    ['c1', 'Its specific heat (J/kg·K)', [120, 1000, 1], CSS.red],
    ['m2', 'Mass of the water (kg)', (s) => (s.part === 'steel' ? [2, 30, 0.1] : [0.1, 1, 0.01]), CSS.blue],
    ['G', 'Contact with the water (W/K)', (s) => (s.part === 'steel' ? [20, 400, 5] : [2, 60, 1])],
  ],
  hidden: (s, key) => key === 'c1' && s.part === 'steel',
  note: 'Drag the top of the hot column. Drag a dot on the lower graph through time.',
  ...time,
  applyScenario(name, s) {
    const { id: scenarioId, name: _n, short: _s, ...values } = scenarios.find((x) => x.id === name) || scenarios[0];
    delete s.c2;
    Object.assign(s, values, { scenarioId, t0: 0, show: {}, run: { playing: true, rate: 1, speed: 1, span: 10, held: false, stopAt: null, before: [], fresh: true } });
    s.t = settle(s);
  },
  sweep: (s) => (s.part === 'steel' ? { key: 'm2', lo: 2, hi: 30 } : { key: 'c1', lo: 120, hi: 1000 }),
  compute(s) {
    const p = params(s);
    const t = min(s.t, settle(s));
    const r = quench(p, t);
    const ended = quench(p, 1e9);
    return { t, T1: r.T1, T2: r.T2, Tf: r.Tf, Q: r.Q, Qend: p.C1 * (s.T1 - r.Tf), boiled: r.boiled, boiledEnd: ended.boiled, C1: p.C1, C2: p.C2, c2: p.C2 / s.m2, timeConstant: r.time };
  },
  verify(s, c) {
    const p = params(s);
    const at = quench(p, c.t).startsAt;
    const swap = (boiling) => (_, [a, b, q]) => { const f = p.G * (a - b); return [-f / p.C1, boiling ? 0 : f / p.C2, f]; };
    const first = integrate(swap(false), 0, [s.T1, s.T2, 0], min(c.t, at), 400).end;
    const [a, b, q] = c.t > at ? integrate(swap(true), at, first, c.t, 400).end : first;
    const gained = p.C2 * (c.Tf - s.T2) + c.boiledEnd * p.latent;
    return max(abs(a - c.T1) / s.T1, abs(b - c.T2) / s.T1, abs(q - c.Q) / c.Qend, abs(c.Qend / gained - 1));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, bars, graph, tags } = h;
    const p = params(s);
    const long = settle(s);
    const units = s.part === 'steel' ? ['kJ/K', 1e-3] : ['J/K', 1];
    if (h.unit !== units[0]) {
      [h.unit] = units;
      bars.label({ x: { unit: units[0], times: units[1] } });
    }
    const top = ceil((s.T1 * 1.12) / 20) * 20;
    // The hot column stands first, so the two tops face each other across one line.
    bars.fit({ x: [0, p.C1 + p.C2], y: [0, top] });
    graph.fit({ x: [0, long], y: [0, top] });
    bars.face(ctx);
    graph.face(ctx);
    const { X, Y } = bars;
    const now = ctx.blind ? { ...c, T1: s.T1, T2: s.T2, t: 0, Q: 0 } : c;
    const slab = (o, x0, x1, T0, T1, color) => {
      o.position.set(X(x0), Y(T0), 0);
      o.scale.set(max(1e-3, X(x1) - X(x0)), max(1e-3, Y(T1) - Y(T0)), 1);
      o.material.color.copy(color);
    };
    const [wall, all] = [p.C1, p.C1 + p.C2];
    const [RED, BLUE] = [new THREE.Color(M.red), new THREE.Color(M.blue)];
    slab(h.body[0], 0, wall, 0, now.T1, RED);
    slab(h.body[1], wall, all, 0, s.T2, BLUE);
    slab(h.gave, 0, wall, now.T1, s.T1, RED);
    slab(h.got, wall, all, s.T2, now.T2, BLUE);
    h.gave.material.opacity = 0.22;
    updateFatLine(h.start[0], [X(0), Y(0), 0.01, X(0), Y(s.T1), 0.01, X(wall), Y(s.T1), 0.01, X(wall), Y(0), 0.01, X(wall), Y(0), 0.01]);
    updateFatLine(h.start[1], [X(wall), Y(0), 0.01, X(wall), Y(s.T2), 0.01, X(all), Y(s.T2), 0.01, X(all), Y(0), 0.01, X(all), Y(0), 0.01]);
    const flat = (o, x0, x1, y) => updateFatLine(o, [x0, y, 0.02, x1, y, 0.02, x1, y, 0.02, x1, y, 0.02, x1, y, 0.02]);
    const Yt = graph.Y;
    flat(h.end, bars.at.x[0], bars.at.x[1], Y(c.Tf));
    flat(h.endLow, graph.at.x[0], graph.at.x[1], Yt(c.Tf));
    h.knob.position.set(X(wall / 2), Y(s.T1), 0.05);
    const times = Array.from({ length: N }, (_, i) => (long * i) / (N - 1));
    const run = times.map((t) => quench(p, t));
    const u = (now.t / long) * (N - 1);
    const xt = graph.X(now.t);
    h.hot.draw(run.map((r, i) => [graph.X(times[i]), Yt(r.T1), 0.03]), u);
    h.cold.draw(run.map((r, i) => [graph.X(times[i]), Yt(r.T2), 0.03]), u);

    // The part goes in over the first few hundredths of the run, and heat starts to cross when it is under.
    const steel = s.part === 'steel';
    const small = innerWidth <= 720;
    const spot = h.tank.draw({
      kind: s.part, m1: s.m1, m2: s.m2, boiled: now.boiled || 0, T1: now.T1, f: (now.T2 - s.T2) / (steel ? 80 : 60), sunk: THREE.MathUtils.smoothstep(now.t / long, 0, 0.035),
      boil: now.boiled > 1e-6 ? max(0, (now.T1 - 101) / (s.T1 - 100)) ** 0.5 : 0, run: (now.t / long) * 10,
    });
    stage.say(tags.hot, `${small ? '' : steel ? 'steel part, ' : 'block, '}${s.m1} kg at ${s.T1} °C`);
    tags.hot.position.set(FLOOR[0], spot.top + 0.32, 0);
    stage.say(tags.cold, `${small ? '' : 'water, '}${s.m2} kg at ${s.T2} °C`);
    tags.cold.position.set(FLOOR[0], spot.bottom - 0.32, 0);

    stage.say(tags.gave, `gives ${heat(now.Q)}`);
    tags.gave.position.set(X(wall) + 0.85, Y(s.T1) - 0.3, 0);
    stage.say(tags.got, `water takes ${heat(now.Q)}`);
    stage.say(tags.steam, `${num(now.boiled || 0)} kg is steam`);
    stage.show(tags.steam, now.boiled > 1e-6);
    // Above the final level, clear of the line that crosses here.
    const middle = X((wall + all) / 2) + 0.1;
    let over = Y(c.Tf) + 0.3;
    for (const o of now.boiled > 1e-6 ? [tags.steam, tags.got] : [tags.got]) { o.position.set(middle, over, 0); over += 0.45; }
    stage.say(tags.end, `both end at ${deg(c.Tf)}`);
    tags.end.position.set(graph.at.x[1] - 1.3, Yt(c.Tf) + 0.36, 0);
    stage.say(tags.nowHot, deg(now.T1));
    tags.nowHot.position.set(min(xt + 0.65, graph.at.x[1] - 0.4), Yt(now.T1) + 0.28, 0);
    stage.say(tags.nowCold, deg(now.T2));
    tags.nowCold.position.set(min(xt + 0.6, graph.at.x[1] - 0.4), Yt(now.T2) - 0.28, 0);
    const late = abs(Yt(now.T1) - Yt(now.T2)) < 0.5;
    stage.show(tags.nowHot, !late);
    stage.show(tags.nowCold, !late && Yt(c.Tf) - Yt(now.T2) > 0.1 && Yt(now.T2) - 0.42 > graph.at.y[0]);
    tags.hint.position.set(X(wall / 2) + (small ? 2.9 : 1.75), Y(s.T1) + 0.25, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law: () => [String.raw`Q_{\text{given}}=Q_{\text{taken}}`, String.raw`m_1c_1(T_1-T_f)=m_2c_2(T_f-T_2)`],
  liveRows(s, c) {
    return term('time', `${num(c.t)} s`) + term('hot part mc', `${heat(c.C1)}/K`, CSS.red) + term('water mc', `${heat(c.C2)}/K`, CSS.blue)
      + term('hot part now', deg(c.T1), CSS.red) + term('water now', deg(c.T2), CSS.blue)
      + (c.boiled > 0 ? term('steam', `${num(c.boiled)} kg`) : '') + term('heat across', heat(c.Q)) + total('both end at', deg(c.Tf));
  },
  coach(s, c) {
    if (c.boiledEnd > 0) return { title: 'The water runs out of room', body: `The water reaches 100 °C with heat still coming. From there its temperature holds, and the rest of the heat boils ${num(c.boiledEnd)} kg of it away. The two areas no longer match, because the missing part went into steam.` };
    if (s.part === 'block') return { title: 'The final temperature names the metal', body: `Weigh both, read three temperatures, and the only unknown left is the specific heat. This block's is ${num(s.c1)} J/kg·K. Aluminum is 900, steel 452 and copper 387, so each one stops at a different level.` };
    return { title: 'Two equal areas', body: `The steel falls ${num(s.T1 - c.Tf)} degrees and the water rises ${num(c.Tf - s.T2)}. The steel's column is narrow and the water's is wide, so the areas match. Contact changes how long it takes. It does not change where it ends.` };
  },
});
