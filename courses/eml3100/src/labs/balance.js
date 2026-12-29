/**
 * Shows an energy balance that runs for a day: electricity goes into a tank of water, heat leaks out, and
 * the temperature is what the difference makes of it. The tank stands cut open beside its graphs. On the
 * upper graph the height above the room drives the leak, so the shaded area is the heat lost. Below, the
 * gap between energy in and energy lost is what the water holds.
 *
 * C dT/dt = P − UA (T − T_room), with the element switched by a thermostat. The water is one temperature.
 * Its mass and c_p are IAPWS-IF97's, with c_p taken at the middle temperature. The tank's size, power and
 * UA are chosen for the lab, and so are the kettle's. verify() steps every stretch by RK4.
 */
import { fromC, waterTP } from '@flux/subjects/thermo';
import { tankHistory } from '@flux/subjects/thermo/closed.js';
import { integrate } from '@flux/subjects/math/ode.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock } from '@flux/shells/scene/clock.js';
import { CSS, M, THREE, createStage, fatLine, grip, updateFatLine } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { niceStep } from '@flux/shells/scene/run.js';
import { defineScene, term, total } from '../scene/lab.js';
import { num } from '../scene/units.js';
import { createWaterVessels } from '../scene/water-vessels.js';

const { abs, ceil, floor, max, min, round } = Math;
const [HOUR, MIN] = [3600, 60];
const tank = { kind: 'tank', litres: 180, power: 4500, UA: 3, Ta: 20, T0: 15, set: 55, band: 5, off: 0, end: 24 * HOUR, t0: 0, t: 24 * HOUR };
const scenarios = [
  { id: 'day', short: 'One day', name: 'A water heater through a day', ...tank },
  { id: 'off', short: 'Weekend away', name: 'The same tank, switched off for a weekend', ...tank, T0: 55, off: 48 * HOUR, end: 72 * HOUR, t: 72 * HOUR },
  { id: 'kettle', short: 'Kettle', name: 'An electric kettle that switches itself off', ...tank, kind: 'kettle', litres: 1, power: 1500, UA: 1.2, T0: 20, set: 100, band: 200, end: 60 * MIN, t: 60 * MIN },
  { id: 'stir', short: 'Stirred', name: 'Water stirred in a jacket that holds the heat', ...tank, kind: 'stir', litres: 1, power: 100, UA: 0, T0: 20, set: 300, band: 1, end: 30 * MIN, t: 30 * MIN },
];

const cpOf = (s) => waterTP(fromC((s.T0 + min(s.set, 90)) / 2), 101325).cp;
const massOf = (s) => s.litres / 1000 / waterTP(fromC(s.T0), 101325).v;
const params = (s) => ({ C: massOf(s) * cpOf(s), UA: s.UA, Ta: s.Ta, T0: s.T0, set: s.set, band: s.band, power: s.power, off: s.off });
const kept = new Map();
/** The whole run, worked out once for each set of numbers. */
function history(s, more = {}) {
  const p = { ...params(s), ...more };
  const key = JSON.stringify([p, s.end]);
  if (!kept.has(key)) {
    if (kept.size > 8) kept.clear();
    kept.set(key, { p, ...tankHistory(p, s.end) });
  }
  return kept.get(key);
}
const time = clock({ end: (s) => s.end, watch: 11 });

const N = 361;
const FLOOR = { x: -3.75, y: -3.55 };
function build(ctx) {
  const stage = createStage(ctx);
  const x = { name: 'time', unit: 'h', times: 1 / HOUR, n: 5, at: [-1.15, 4.8] };
  const top = createWindow(stage, { x: { ...x, name: '', unit: '', bare: true }, y: { name: 'T', unit: '°C', n: 5, at: [0.15, 3.75] } });
  const low = createWindow(stage, { x, y: { name: 'E', unit: 'MJ', times: 1e-6, n: 4, at: [-3.55, -0.55] } });
  const band = (color, opacity) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    g.setIndex(Array.from({ length: N - 1 }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat());
    const m = stage.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false })), true);
    m.frustumCulled = false;
    return (f) => {
      for (let i = 0; i < N; i++) g.attributes.position.array.set(f(i / (N - 1)), i * 6);
      g.attributes.position.needsUpdate = true;
    };
  };
  const line = (color, width, opacity, answer = false) => stage.add(fatLine([0, 0, 0, 0, 0, 0], { color, width, opacity }), answer);
  const knob = (color) => stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshBasicMaterial({ color })));
  const [setKnob, offKnob] = [knob(M.white), knob(M.white)];
  const T = createTrace(stage, N);
  return {
    vessels: createWaterVessels(stage, [FLOOR.x, FLOOR.y]),
    stage, top, low, T, setKnob, offKnob,
    leak: band(M.red, 0.2), held: band(M.gold, 0.24),
    room: line(M.blue, 2.2, 0.9), setLine: line(M.white, 1.4, 0.55), now: line(M.white, 1.2, 0.35, true),
    other: stage.strand(N, () => 0.55, { width: 2, color: M.white }),
    put: stage.strand(N, () => 1, { width: 3.6, color: M.teal }), lost: stage.strand(N, () => 1, { width: 3.6, color: M.red }),
    putNext: stage.strand(N, () => 0.35, { width: 1.8, color: M.teal }), lostNext: stage.strand(N, () => 0.35, { width: 1.8, color: M.red }),
    grips: { T: grip(T.dot, 0.5), set: grip(setKnob, 0.55), off: grip(offKnob, 0.55) },
    tags: {
      live: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
      room: stage.tag('', { cls: 'part', color: CSS.blue, rank: 5, given: true }),
      set: stage.tag('', { cls: 'part', rank: 6, given: true }),
      off: stage.tag('', { cls: 'part', rank: 6, given: true }),
      other: stage.tag('left on', { cls: 'part', rank: 4, answer: true }),
      put: stage.tag('', { cls: 'part', color: CSS.teal, rank: 7, answer: true }),
      lost: stage.tag('', { cls: 'part', color: CSS.red, rank: 7, answer: true }),
      held: stage.tag('', { cls: 'part', color: CSS.gold, rank: 8, answer: true }),
      power: stage.tag('', { cls: 'part', color: CSS.teal, rank: 6, answer: true }),
      leak: stage.tag('', { cls: 'part', color: CSS.red, rank: 6, answer: true }),
      hint: stage.tag('', { cls: 'hint', rank: 8 }),
    },
    offered: true,
  };
}

const MJ = (J) => (abs(J) < 1 ? '0 kJ' : abs(J) < 1e6 ? `${num(J / 1e3)} kJ` : `${num(J / 1e6)} MJ`);
const clockTime = (s, t) => (s.kind === 'tank' ? `${floor(t / HOUR + 1e-9)} h ${String(floor((t % HOUR) / MIN + 1e-6)).padStart(2, '0')} min` : `${floor(t / MIN + 1e-9)} min ${String(floor((t % MIN) + 1e-6)).padStart(2, '0')} s`);

export default defineScene({
  id: 'balance', exam: 'energy', title: 'Hot-water tank', hint: 'Drag the yellow dot through the day.', gapLimit: 1e-6, scenarios,
  scene: {
    views: { graph: { label: 'Tank and graphs', flat: true, dir: [0, 0, 1], at: [-0.1, 0, 0], w: 5.5, h: 4.35 } },
    hand: {
      parts: (h) => [{ grip: h.grips.T, axis: 'x', part: 't' }, ...(h.setKnob.visible ? [{ grip: h.grips.set, axis: 'y', part: 'set' }] : []), ...(h.offKnob.visible ? [{ grip: h.grips.off, axis: 'x', part: 'off' }] : [])],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, v, { part }) {
        if (part === 'set') s.set = round(min(75, max(s.T0 >= 40 ? 40 : 35, h.top.inv('y', v))));
        else if (part === 'off') s.off = round(min(64, max(0, h.top.inv('x', v) / HOUR))) * HOUR;
        else s.t = min(s.end, max(0, h.top.inv('x', v)));
        if (part === 'set' && s.scenarioId === 'off') s.T0 = s.set;
      },
      up() {},
    },
  },
  sliders: [
    ['set', 'Thermostat (°C)', [35, 75, 1]],
    ['UA', 'Leak through the wall (W/K)', (s) => (s.kind === 'tank' ? [0.5, 10, 0.1] : [0, 5, 0.1]), CSS.red],
    ['power', 'Power in (W)', (s) => (s.kind === 'tank' ? [500, 6000, 100] : s.kind === 'kettle' ? [500, 3000, 50] : [20, 300, 5]), CSS.teal],
    ['litres', 'Water (L)', (s) => (s.kind === 'tank' ? [50, 400, 5] : [0.3, 2, 0.05])],
    ['Ta', 'Room (°C)', [0, 35, 1], CSS.blue],
  ],
  hidden: (s, key) => (key === 'set' ? s.kind !== 'tank' : key === 'Ta' ? s.kind !== 'tank' : false),
  set(s, key, value) {
    s[key] = value;
    if (key === 'set' && s.scenarioId === 'off') s.T0 = value;
  },
  note: 'Drag the yellow dot through time. Drag a white dot to change the setting.',
  ...time,
  sweep: (s) => ({ key: 't', lo: 0, hi: s.end }),
  compute(s) {
    const h = history(s);
    const r = h.at(s.t);
    const first = !s.off && h.list.length > 1 ? { first: h.list[1].t } : {};
    const out = { t: s.t, T: r.T, put: r.put, lost: r.lost, stored: r.put - r.lost, leakNow: s.UA * (r.T - s.Ta), on: r.on, starts: h.list.filter((a, i) => a.P && i > 0 && a.t <= s.t).length, mass: massOf(s), C: h.p.C, ...first };
    if (s.scenarioId === 'off') {
      const other = history(s, { off: 0 }).at(s.t);
      Object.assign(out, { otherLost: other.lost, saved: other.lost - r.lost });
    }
    return out;
  },
  verify(s, c) {
    const h = history(s);
    let [T, lost] = [s.T0, 0];
    let gap = 0;
    h.list.forEach((a, i) => {
      if (a.t >= s.t && i) return;
      const to = min(s.t, h.list[i + 1]?.t ?? Infinity);
      gap = max(gap, abs(T - a.T) / 50);
      if (to <= a.t) return;
      [T, lost] = integrate((_, [y]) => { const q = s.UA * (y - s.Ta); return [(a.P - q) / h.p.C, q]; }, a.t, [T, lost], to, 200).end;
    });
    const size = h.p.C * 50;
    return max(gap, abs(T - c.T) / 50, abs(lost - c.lost) / size, abs(c.stored - h.p.C * (T - s.T0)) / size);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, top, low, tags } = h;
    const run = history(s);
    const other = s.scenarioId === 'off' ? history(s, { off: 0 }) : null;
    const isTank = s.kind === 'tank';
    const end = run.at(s.end);
    const unit = isTank ? 'h' : 'min';
    const most = max(end.put, end.lost, 1);
    const step = niceStep(most / 4);
    const small = most < 1e6;
    const hot = max(...run.list.map((a) => a.T), end.T, isTank ? s.set : 0);
    const cold = min(s.Ta, s.T0);
    const key = [unit, small, s.end].join();
    if (key !== h.key) {
      h.key = key;
      const times = isTank ? 1 / HOUR : 1 / MIN;
      top.label({ x: { times } });
      low.label({ x: { unit, times }, y: { unit: small ? 'kJ' : 'MJ', times: small ? 1e-3 : 1e-6 } });
    }
    top.fit({ x: [0, s.end], y: [floor((cold - 2) / 10) * 10, ceil((hot + 6) / 10) * 10] });
    low.fit({ x: [0, s.end], y: [0, ceil((most * 1.12) / step) * step] });
    top.face(ctx);
    low.face(ctx);
    const night = s.scenarioId === 'off';
    const { X, Y } = top;
    const E = low.Y;
    const now = ctx.blind ? 0 : c.t;
    // The vessel as it is now. Blue is the coldest water of the run and red the hottest.
    const at0 = run.at(now);
    const span = [min(s.T0, s.Ta), max(hot, s.T0 + 1)];
    const stands = h.vessels.draw(s.kind, { litres: s.litres, f: (at0.T - span[0]) / (span[1] - span[0]), on: at0.on, leak: s.UA * (at0.T - s.Ta), turn: (now / s.end) * 60 * Math.PI });
    stage.say(tags.power, at0.on ? `${num(s.power)} W in` : 'power off');
    tags.power.element.style.color = at0.on ? CSS.teal : '';
    tags.power.position.set(FLOOR.x, stands.bottom - 0.42, 0);
    stage.say(tags.leak, `leak ${num(max(0, c.leakNow))} W`);
    tags.leak.position.set(FLOOR.x, stands.top + 0.38, 0);
    stage.show(tags.leak, s.UA > 0);
    // Even steps through the day, with the switchings put in exactly.
    const times = [...Array.from({ length: 300 }, (_, i) => (s.end * i) / 299), ...run.list.map((a) => a.t)].sort((a, b) => a - b);
    const pts = times.map((t) => { const r = run.at(t); return [X(t), Y(r.T), 0.02]; });
    const i = times.findLastIndex((t) => t <= now);
    const u = i + (i + 1 < times.length && times[i + 1] > times[i] ? (now - times[i]) / (times[i + 1] - times[i]) : 0);
    const here = h.T.draw(pts, u);
    const at = (f) => run.at(f * now);
    h.leak((f) => { const r = at(f); return [X(r.t), Y(s.Ta), -0.02, X(r.t), Y(max(r.T, s.Ta)), -0.02]; });
    h.held((f) => { const r = at(f); return [X(r.t), E(r.lost), -0.02, X(r.t), E(r.put), -0.02]; });
    const later = (f) => run.at(now + f * (s.end - now));
    for (const [past, next, k] of [[h.put, h.putNext, 'put'], [h.lost, h.lostNext, 'lost']]) {
      past.draw((_, f) => { const r = at(f); return [X(r.t), E(r[k]), 0]; });
      next.draw((_, f) => { const r = later(f); return [X(r.t), E(r[k]), 0]; });
    }
    h.lost.line.visible = h.lostNext.line.visible = s.UA > 0;
    h.other.line.visible = !!other;
    stage.show(tags.other, !!other);
    if (other) {
      h.other.draw((_, f) => { const r = other.at(f * s.end); return [X(r.t), Y(r.T), 0]; });
      tags.other.position.set(X(s.end * 0.27), Y(s.set) + 0.32, 0);
    }
    const [a, b] = top.at.x;
    updateFatLine(h.room, [a, Y(s.Ta), 0, b, Y(s.Ta), 0]);
    h.room.visible = s.kind !== 'stir';
    stage.show(tags.room, s.kind !== 'stir');
    stage.say(tags.room, `room ${s.Ta} °C`);
    tags.room.position.set(b - 0.95, Y(s.Ta) + 0.24, 0);
    h.setLine.visible = h.setKnob.visible = h.grips.set.visible = isTank;
    stage.show(tags.set, isTank);
    updateFatLine(h.setLine, [a, Y(s.set), 0, b, Y(s.set), 0]);
    h.setKnob.position.set(b, Y(s.set), 0);
    stage.say(tags.set, `thermostat ${s.set} °C`);
    tags.set.position.set(b - 1.3, Y(s.set) + 0.26, 0);
    h.offKnob.visible = h.grips.off.visible = night;
    stage.show(tags.off, night);
    h.offKnob.position.set(X(s.off), Y(top.goal.y[0]), 0);
    stage.say(tags.off, 'back on');
    tags.off.position.set(X(s.off), Y(top.goal.y[0]) + 0.32, 0);
    updateFatLine(h.now, [X(now), E(0), 0, X(now), here[1], 0]);

    stage.say(tags.live, `${num(c.T)} °C`);
    // Beside the dot and clear of the curve: above it where there is room, and below it otherwise.
    const left = here[0] > (a + b) / 2;
    const lx = here[0] + (left ? -0.95 : 0.95);
    const beside = Y(run.at(max(0, min(s.end, top.inv('x', lx)))).T);
    const above = max(beside, here[1]) + 0.42;
    tags.live.position.set(lx, above < 3.95 ? above : min(beside, here[1]) - 0.42, 0);
    const [eIn, eLost] = [E(c.put), E(c.lost)];
    const side = X(now) > (a + b) / 2 ? -1 : 1;
    // Three amounts at one time stand apart, in the order they have on the graph.
    const mid = max((eIn + eLost) / 2, E(0) + 0.72);
    stage.say(tags.put, `in ${MJ(c.put)}`);
    stage.say(tags.held, c.stored < -1 ? `given up ${MJ(-c.stored)}` : `held ${MJ(c.stored)}`);
    stage.say(tags.lost, `lost ${MJ(c.lost)}`);
    if (night) {
      // Nothing goes in at first, so the upper left of the graph is free.
      [tags.put, tags.held, tags.lost].forEach((o, i) => o.position.set(X(0) + 1.45, low.at.y[1] - 0.32 - 0.62 * i, 0));
    } else {
      tags.put.position.set(X(now) + side * 1.05, max(eIn + 0.3, mid + 0.46), 0);
      tags.held.position.set(X(now) + side * 1.1, mid, 0);
      const lostX = X(now) + side * 1.05;
      const under = min(eLost, E(run.at(max(0, min(s.end, low.inv('x', lostX)))).lost)) - 0.42;
      tags.lost.position.set(lostX, under > E(0) + 0.15 ? under : min(eLost + 0.25, mid - 0.42), 0);
    }
    stage.show(tags.lost, s.UA > 0);
    stage.say(tags.hint, night ? 'Drag the time it comes back on' : isTank ? 'Drag the thermostat' : 'Drag the dot');
    if (night) tags.hint.position.set(X(s.off) + 0.4, Y(top.goal.y[0]) + 0.82, 0);
    else if (isTank) tags.hint.position.set(b - 1.6, Y(s.set) - 0.38, 0);
    else tags.hint.position.set(here[0] - 1, here[1] - 0.5, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law: (s) => [String.raw`\Delta U=E_{\text{in}}-E_{\text{lost}}`, s.kind === 'stir' ? String.raw`mc\,\Delta T=W_{\text{in}}` : String.raw`mc\,\dfrac{dT}{dt}=\dot W_{\text{in}}-UA\,(T-T_{\text{room}})`],
  liveRows(s, c) {
    return term('time', clockTime(s, c.t)) + term('temperature T', `${num(c.T)} °C`)
      + term('power in', `${num(c.on ? s.power : 0)} W`) + (s.UA ? term('leaking out', `${num(c.leakNow)} W`) : '')
      + (c.first !== undefined && s.kind !== 'stir' ? term(s.kind === 'kettle' ? 'time to boil' : 'time to warm up', clockTime(s, c.first)) : '')
      + term(s.kind === 'stir' ? 'work in' : 'electricity in', MJ(c.put), CSS.teal) + (s.UA ? term('heat lost', MJ(c.lost), CSS.red) : '')
      + (c.saved === undefined ? '' : term('saved by switching off', MJ(max(0, c.saved))))
      + total('stored ΔU', MJ(c.stored), CSS.gold);
  },
  coach(s, c) {
    if (s.kind === 'stir') return { title: 'Work can warm it too', body: 'No heat crosses the jacket. The paddle does work on the water, and all of it is stored. A heater of the same power gives the same line, so a thermometer cannot tell you which one it was.' };
    if (s.kind === 'kettle') return { title: 'Almost all of it stays', body: `At ${num(s.power)} W the water boils in ${clockTime(s, c.first ?? 0)}. The leak has had little time to act by then. After the switch clicks off, nothing goes in, and the gap to the room shrinks more and more slowly.` };
    if (s.scenarioId === 'off') return { title: 'Switching off does save', body: 'The cooler tank leaks less, because the gap to the room is smaller. When it comes back on it takes in what it lost, and no more. The saving is the difference between the two leaks. A better jacket makes it smaller.' };
    return { title: 'The gap to the room sets the leak', body: `Warming up is quick, because ${num(s.power)} W is far more than the leak. After that the tank only makes good what leaks away: ${num(c.leakNow)} W now. Over a long day the energy that goes in is the energy that leaks out.` };
  },
});
