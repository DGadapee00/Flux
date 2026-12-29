/**
 * Shows a Stirling engine running beside its P–V loop. The dot on the loop is the gas in the cylinders:
 * the two gas columns add up to its volume, and their colour is their temperature. The regenerator
 * fills with heat on 2 → 3 and gives it back on 4 → 1. The shaded area is the net work of one cycle.
 *
 * On a crank the same air follows a smaller, rounded loop, because part of it is always in the wrong
 * place. The ideal loop stays behind it for comparison.
 *
 * The model and its second method are in src/data/stirling.js. Temperatures, sizes and speeds are chosen.
 */
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { crank, crankAt, cycle, idealAt, minVolume, pressure, verifyCrank, verifyCycle } from '../data/stirling.js';
import { defineScene, term, total } from '../scene/lab.js';
import { createStirlingEngine } from '../scene/stirling-engine.js';
import { num } from '../scene/units.js';

const { PI, abs, ceil, max, min } = Math;
/** Seconds of watching for one cycle. */
const LAP = 10;
const N = 240;
const scenarios = [
  { id: 'ideal', short: 'Ideal', name: 'Ideal strokes with a perfect regenerator', hot: 600, cold: 300, recovery: 100, ratio: 2, hz: 5, crank: false },
  { id: 'bench', short: 'Losing heat', name: 'A regenerator that keeps 70% of the heat', hot: 600, cold: 300, recovery: 70, ratio: 2, hz: 5, crank: false },
  { id: 'mild', short: 'Small gap', name: 'A small temperature gap', hot: 380, cold: 310, recovery: 80, ratio: 1.4, hz: 3, crank: false },
  { id: 'crank', short: 'On a crank', name: 'The same air, with both pistons on a crankshaft', hot: 600, cold: 300, recovery: 70, ratio: 2, hz: 5, crank: true },
];
const LEGS = ['1 → 2: hot gas expands', '2 → 3: cooled in the regenerator', '3 → 4: cold gas is compressed', '4 → 1: warmed in the regenerator'];
const LIM = { hot: [370, 900], cold: [260, 340], ratio: [1.2, 4], turning: [1.2, 2.5] };
const share = (s) => ((((s.t || 0) / LAP) % 1) + 1) % 1;

/** The gas now, the rate of heat at each head in J for a whole cycle, and how full the regenerator is. */
function now(s, c, u) {
  if (!s.crank) {
    const p = idealAt(s, u);
    const lost = [0, 4 * c.makeup, 0, 4 * c.makeup][p.leg];
    return { ...p, qH: p.leg === 0 ? 4 * c.expansion : p.leg === 3 ? lost : 0, qL: p.leg === 2 ? 4 * (c.rejected - c.makeup) : p.leg === 1 ? lost : 0, stored: [0, p.f, 1, 1 - p.f][p.leg] };
  }
  const p = crankAt(s, u);
  const [a, b] = [crankAt(s, u - 5e-4), crankAt(s, u + 5e-4)];
  const rate = (V) => (-V * (b.p - a.p)) / 1000 / 1e-3;
  const swap = ((1 - s.recovery / 100) * (b.given - a.given)) / 1e-3;
  return { ...p, qH: rate(p.Vh) + max(0, swap), qL: -rate(p.Vc) + max(0, -swap), stored: (c.most - p.given) / c.load };
}

function build(ctx) {
  const stage = createStage(ctx);
  const engine = createStirlingEngine(stage, [-2.35, 0.1, 0]);
  const [first, tagged] = [stage.group.children.length, stage.tags.length];
  const win = createWindow(stage, {
    x: { name: 'V', unit: 'cm³', n: 4, at: [0.75, 4.75] },
    y: { name: 'P', unit: 'kPa', n: 5, at: [-2.55, 2.75] },
  });
  const patch = (color, opacity) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 6), 3));
    g.setIndex(Array.from({ length: N }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat());
    const o = stage.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false })), true);
    o.frustumCulled = false;
    return { o, draw(f) { for (let i = 0; i <= N; i++) g.attributes.position.array.set(f(i / N), i * 6); g.attributes.position.needsUpdate = true; } };
  };
  const over = (o) => { Object.assign(o.line, { renderOrder: 6 }).material.depthTest = false; return o; };
  const bead = (color, r) => { const o = stage.bead(r, color); o.renderOrder = 7; Object.assign(o.material, { depthTest: false, transparent: true }); return o; };
  const dot = bead(M.yellow, 0.14);
  const [hot, cold] = [bead(M.red, 0.11), bead(M.blue, 0.11)];
  const graph = {
    area: patch(M.teal, 0.3),
    legs: [M.red, M.teal, M.blue, M.gold].map((color) => over(stage.strand(61, () => 1, { width: 4, color }))),
    faint: stage.strand(N + 1, () => 0.42, { width: 2, color: M.white }),
    round: over(stage.strand(N + 1, () => 1, { width: 4, color: M.yellow })),
  };
  const tags = {
    work: stage.tag('', { cls: 'part', color: CSS.teal, rank: 8, answer: true }),
    ideal: stage.tag('', { cls: 'part', rank: 5, answer: true }),
    corners: [1, 2, 3, 4].map((n) => stage.tag(String(n), { cls: 'part', rank: 6, answer: true })),
    hint: stage.tag('Drag the dot round', { cls: 'hint', rank: 7 }),
  };
  // The whole graph goes on one board, so that the close-up of the engine can put it away.
  const board = stage.add(new THREE.Group());
  board.add(...stage.group.children.slice(first).filter((o) => !o.isCSS2DObject && o !== board));
  const boardTags = stage.tags.slice(tagged);
  return {
    stage, win, dot, hot, cold, engine, board, boardTags, ...graph,
    grips: { dot: grip(dot, 0.5), hot: grip(hot, 0.42), cold: grip(cold, 0.42) },
    tags: {
      ...tags,
      hot: stage.tag('', { cls: 'part', color: CSS.red, rank: 9, given: true }),
      cold: stage.tag('', { cls: 'part', color: CSS.blue, rank: 9, given: true }),
      qH: stage.tag('', { cls: 'part', color: CSS.red, rank: 6, answer: true }),
      qL: stage.tag('', { cls: 'part', color: CSS.blue, rank: 6, answer: true }),
      mesh: stage.tag('regenerator', { cls: 'part', rank: 5 }),
      leg: stage.tag('', { cls: 'part', rank: 8 }),
    },
    offered: true,
  };
}
const J = (x) => `${num(x)} J`;
const percent = (x) => `${num(100 * x)}%`;

export default defineScene({
  id: 'stirling', exam: 'u4', title: 'Stirling engine', hint: 'Drag the yellow dot round the loop.', gapLimit: 1e-5, scenarios,
  scene: {
    views: {
      both: { label: 'Engine and loop', flat: true, dir: [0, 0, 1], at: [-0.05, -0.05, 0], w: 5.35, h: 4.2 },
      engine: { label: 'Engine', dir: [-0.12, 0.14, 1], at: [-2.3, -0.1, 0], w: 2.75, h: 4.25 },
    },
    hand: {
      parts: (h) => (!h.board.visible ? [] : [
        { grip: h.grips.dot, axis: 'xy', part: 't', track: (x) => x.track },
        ...(h.hot.visible ? [{ grip: h.grips.hot, axis: 'y', part: 'hot' }, { grip: h.grips.cold, axis: 'y', part: 'cold' }] : []),
      ]),
      down(s, h, { part }) {
        h.offered = false;
        s.run.touched = true;
        if (part === 't') s.run.playing = false;
      },
      move(s, h, v, { part }) {
        if (part === 't') { s.t = ((v / N) % 1) * LAP; return; }
        const T = (h.win.inv('y', v) * h.mid) / pressure(1, 1);
        s[part] = Math.round(min(LIM[part][1], max(LIM[part][0], T)));
      },
    },
  },
  sliders: [
    ['hot', 'Hot gas (K)', [...LIM.hot, 1], CSS.red],
    ['cold', 'Cold gas (K)', [...LIM.cold, 1], CSS.blue],
    ['ratio', 'Volume ratio, largest to smallest', (s) => [...(s.crank ? LIM.turning : LIM.ratio), 0.1]],
    ['recovery', 'Heat the regenerator keeps (%)', [0, 100, 1], CSS.gold],
    ['hz', 'Cycles each second', [1, 20, 1]],
  ],
  note: 'Drag the yellow dot round the loop, or the red or blue dot to change a temperature. The picture runs slowly, whatever the speed.',
  pace(s) { s.t = 0.05 * LAP; },
  tick(dt, s) {
    s.run.stopAt = null;
    s.run.rate = min(1, s.run.rate);
    if (!s.run.playing) return false;
    s.t += dt * s.run.rate;
    return true;
  },
  sweep: (s) => ({ key: 'ratio', lo: 1.2, hi: s.crank ? 2.5 : 4 }),
  compute(s) {
    const c = s.crank ? crank(s) : cycle(s);
    const p = now(s, c, share(s));
    return { ...c, ideal: cycle(s).work, volume: p.V, p: p.p, T: p.T, Vh: p.Vh, Vc: p.Vc, stored: p.stored * c.load };
  },
  verify: (s, c) => max(s.crank ? verifyCrank(s, c) : verifyCycle(s, c), abs((c.p * c.volume) / pressure(1, 1) - c.T) / c.T),
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags, engine } = h;
    const u = share(s);
    const p = now(s, c, u);
    const big = minVolume * s.ratio;
    const peakP = pressure(s.hot, minVolume);
    const wide = big - minVolume;
    win.fit({ x: [minVolume - 0.16 * wide, big + 0.12 * wide], y: [0, ceil((peakP * 1.08) / 50) * 50] });
    win.face(ctx);
    const { X, Y } = win;
    const put = (q, z = 0) => [X(q.V), Y(q.p), z];

    // The loop. The ideal one has a colour for each leg. Behind the crank's it is a faint outline.
    const turning = !!s.crank;
    h.legs.forEach((l, k) => { l.line.visible = !turning; l.draw((_, f) => put(idealAt(s, (k + min(f, 0.999999)) / 4))); });
    h.faint.line.visible = h.round.line.visible = turning;
    const lap = turning ? (f) => crankAt(s, f) : (f) => idealAt(s, f % 1);
    if (turning) { h.faint.draw((_, f) => put(idealAt(s, f % 1), -0.01)); h.round.draw((_, f) => put(crankAt(s, f))); }
    const centre = put(crankAt(s, 0.375), -0.02);
    if (turning) {
      const mid = [0, 0.25, 0.5, 0.75].map((f) => put(crankAt(s, f), -0.02));
      for (const i of [0, 1]) centre[i] = mid.reduce((a, q) => a + q[i], 0) / 4;
      h.area.draw((f) => [...centre, ...put(crankAt(s, f), -0.02)]);
    } else h.area.draw((f) => { const V = minVolume + f * wide; return [X(V), Y(pressure(s.hot, V)), -0.02, X(V), Y(pressure(s.cold, V)), -0.02]; });
    const points = Array.from({ length: 3 * N }, (_, i) => put(lap((i % N) / N)));
    h.track = { points, i: N + u * N };
    const here = put(p);
    h.dot.position.set(...here);
    h.mid = minVolume * Math.sqrt(s.ratio);
    for (const k of ['hot', 'cold']) { h[k].visible = h.grips[k].visible = !turning; h[k].position.set(X(h.mid), Y(pressure(s[k], h.mid)), 0.01); }

    // The engine now. Column heights are to scale with the volumes, and colour is temperature.
    const scale = turning ? 0.95 / 35.4 : 2.15 / big;
    // Red and blue say which side a gas is on. The gap between them grows with the temperatures.
    const tint = [0.7 + 0.3 * min(1, (s.hot - 370) / 230), (0.2 * (s.cold - 260)) / 80];
    const thick = (T) => (p.p * 330) / (peakP * T);
    const most = 4 * c.expansion;
    engine.draw({
      tall: [p.Vh * scale + 0.02 * turning, p.Vc * scale + 0.02 * turning], f: tint, dense: [thick(s.hot), thick(s.cold)],
      stored: min(1, max(0, p.stored)), heat: [p.qH / most, p.qL / most],
      crank: turning ? { a: 2 * PI * u, stroke: c.swept * scale } : null,
    });

    const lay = (tag, x, y, z = 0) => tag.position.set(...engine.spot(x, y, z));
    const small = innerWidth <= 720;
    stage.say(tags.hot, `${small ? '' : 'heater '}${s.hot} K`);
    stage.say(tags.cold, `${small ? '' : 'cooler '}${s.cold} K`);
    lay(tags.hot, -2.2, engine.top + 0.95);
    lay(tags.cold, 2.15, engine.top + 0.95);
    lay(tags.mesh, 0, engine.reg + 0.62);
    // The amounts, while they cross. On the ideal cycle each belongs to one leg.
    const amount = turning ? [c.heat, c.rejected] : [p.leg === 3 ? c.makeup : c.expansion, p.leg === 1 ? c.makeup : c.rejected - c.makeup];
    stage.say(tags.qH, `${J(amount[0])}${small ? '' : turning ? ' a turn' : ' in'}`);
    stage.say(tags.qL, `${J(amount[1])}${small ? '' : turning ? ' a turn' : ' out'}`);
    lay(tags.qH, turning ? -2.75 : -2.6, engine.top - 0.25);
    lay(tags.qL, turning ? 2.75 : 2.6, engine.top - 0.25);
    stage.show(tags.qH, p.qH / most > 0.07);
    stage.show(tags.qL, p.qL / most > 0.07);
    stage.say(tags.leg, turning ? 'hot piston leads by a quarter turn' : LEGS[p.leg]);
    tags.leg.position.set(-2.35, -3.75, 0);
    const inside = [X(minVolume + 0.4 * wide), Y((pressure(s.hot, minVolume + 0.4 * wide) + pressure(s.cold, minVolume + 0.4 * wide)) / 2)];
    stage.say(tags.work, `${J(c.work)}${small ? '' : turning ? ' a turn' : ' a cycle'}`);
    // A thin loop has no room inside, so its area is named below it.
    const thin = turning || Y(pressure(s.hot, big)) - Y(pressure(s.cold, big)) < 0.9;
    if (thin) inside.splice(0, 2, X(minVolume + 0.3 * wide), Y(pressure(s.cold, minVolume + 0.3 * wide)) - 0.55);
    tags.work.position.set(inside[0], inside[1], 0);
    stage.say(tags.ideal, `ideal ${J(c.ideal)}`);
    stage.show(tags.ideal, turning);
    tags.ideal.position.set(X(minVolume + 0.68 * wide), Y(pressure(s.hot, minVolume + 0.35 * wide)) + 0.35, 0);
    tags.corners.forEach((o, k) => {
      stage.show(o, !turning);
      const q = put(idealAt(s, k / 4));
      o.position.set(q[0] + (k === 0 || k === 3 ? -0.2 : 0.2), q[1] + (k < 2 ? 0.2 : -0.2), 0);
    });
    tags.hint.position.set(min(here[0] + 0.3, 3.9), here[1] + 0.55, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    // Close up on the engine, half a graph at the edge says nothing.
    h.board.visible = ctx.controls.target.x > -1.5;
    if (!h.board.visible) for (const o of h.boardTags) stage.show(o, false);
    return [];
  },
  law: (s) => [s.crank ? String.raw`W=\oint P\,dV` : String.raw`W=mR(T_H-T_C)\ln r`, String.raw`\eta=\dfrac{W}{Q_H}\le 1-\dfrac{T_C}{T_H}`],
  liveRows(s, c) {
    return term('volume', `${num(c.volume)} cm³`) + term('pressure', `${num(c.p)} kPa`)
      + term('from the heater', J(c.heat), CSS.red) + term('to the cooler', J(c.rejected), CSS.blue) + term('through the regenerator', J(c.load), CSS.gold)
      + (s.crank ? term('dead volume', `${num(c.dead)} cm³`) : '')
      + term(s.crank ? 'work each turn' : 'work each cycle', J(c.work), CSS.teal) + term('power from the loop', `${num(c.power)} W`)
      + total('efficiency', `${percent(c.efficiency)} of ${percent(c.limit)}`);
  },
  coach(s, c) {
    if (s.crank) return { title: 'Why a real loop is small', body: `A crank cannot stop one piston while the other moves. So some gas is always hot when it should be cold, and ${num(c.dead)} cm³ is never swept at all. The pressure swings less, and the loop holds ${percent(c.work / c.ideal)} of the ideal work. At full recovery the limit on the efficiency is still Carnot's. This leaves out friction, leaks, pressure drops and gas that never reaches the metal's temperature.` };
    if (s.recovery >= 99.5) return { title: 'The regenerator does it', body: `On 2 → 3 the gas leaves ${J(c.load)} in the mesh. On 4 → 1 it takes the same heat back. So the heater only pays for the hot expansion, and the engine reaches Carnot's limit. Lower the recovery and watch the loop: it stays the same while the heater has to give more.` };
    return { title: 'Same loop, bigger bill', body: `The mesh hands back ${num(s.recovery)}% of ${J(c.load)}. The heater makes up the other ${J(c.makeup)} on 4 → 1, on top of ${J(c.expansion)} for the expansion. The work is still ${J(c.work)}, so the efficiency drops to ${percent(c.efficiency)}. The limit is ${percent(c.limit)}.` };
  },
});
