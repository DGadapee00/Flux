/**
 * Shows two streams that pass heat, as equipment and as a graph of its temperatures. Along X is the heat passed so far, so both streams are on one scale:
 * what one gives up, the other gains. Each line's slope is 1/(m c_p), and the gap between the lines is
 * what drives the heat. Where they touch, no more can pass, however large the exchanger is.
 *
 * Four cases of one balance. In a radiator the streams run opposite ways. In a condenser the hot line is
 * level, because steam condenses at one temperature. In a mixing tap the lines meet. In a tankless heater
 * the heat comes from an element, and its rating is a wall.
 *
 * Water is IAPWS-IF97 and air is NASA's c_p. The coolant is treated as water. No heat leaks to the room.
 * The flows and temperatures are chosen, except the heater's: energy.gov gives 2.5 gal/min as the most a new
 * showerhead may pass and 120 °F as a common setting. verify() finds the heat again as ∫c_p dT.
 */
import { M3_PER_GAL_US } from '@flux/subjects/convert.js';
import { fromC, gas, mixP, satP, toC, waterTP } from '@flux/subjects/thermo';
import { STREAM, exchange, mostHeat } from '@flux/subjects/thermo/open.js';
import { CSS, M, THREE, createStage, fatLine, fatSegments, grip, updateFatLine } from '@flux/shells/scene/stage.js';
import { setFatSegments } from '@flux/core/scene3d/manim.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { niceStep } from '@flux/shells/scene/run.js';
import { defineScene, term, total } from '../scene/lab.js';
import { createExchangers } from '../scene/exchangers.js';
import { celsius, num } from '../scene/units.js';

const { abs, ceil, floor, max, min } = Math;
const AIR = gas('air');
/** One gallon a minute, m³/s. */
const GPM = M3_PER_GAL_US / 60;
const VOLTS = 240;
const none = { mh: 0, Thi: 0, Tho: 0, mc: 0, Tci: 0, p: 200e3, cold: 'water' };
const scenarios = [
  { id: 'radiator', short: 'Radiator', name: 'A car radiator', kind: 'counter', ...none, mh: 1.2, Thi: fromC(90), Tho: fromC(80), mc: 1.6, Tci: fromC(25), cold: 'air' },
  { id: 'condenser', short: 'Condenser', name: "A power station's condenser", kind: 'condense', ...none, mh: 50, ph: 10e3, xh: 0.9, mc: 2500, Tci: fromC(15) },
  { id: 'mixer', short: 'Mixing tap', name: 'Hot and cold water in a shower tap', kind: 'mix', ...none, mh: 0.08, Thi: fromC(60), mc: 0.08, Tci: fromC(15) },
  { id: 'heater', short: 'Tankless heater', name: 'A tankless water heater in winter', kind: 'electric', ...none, p: 400e3, gpm: 2.5, Tin: fromC(5), Tset: fromC(48.9), rated: 27e3, eta: 0.98 },
];

const streams = (s) => {
  const cold = { m: s.mc, of: s.cold === 'air' ? STREAM.air() : STREAM.water(s.p) };
  cold.h1 = cold.of.h(s.Tci);
  const hot = { m: s.mh, of: STREAM.water(s.kind === 'condense' ? s.ph : s.p) };
  hot.h1 = s.kind === 'condense' ? mixP(s.ph, s.xh).h : hot.of.h(s.Thi);
  return { hot, cold };
};
const kept = new Map();
const keepIn = (key, make) => {
  if (!kept.has(key)) {
    if (kept.size > 40) kept.clear();
    kept.set(key, make());
  }
  return kept.get(key);
};
/** The most heat these two inlets allow. Close to linear, so the chord in enthalpy is all it needs. */
const mostOf = (s) => keepIn(['most', s.mh, s.Thi, s.mc, s.Tci, s.p, s.cold].join(), () => mostHeat(streams(s)));

/** Everything the picture and the panel need, for the four cases. */
function solve(s) {
  if (s.kind === 'electric') {
    const water = STREAM.water(s.p);
    const m = (s.gpm * GPM) / waterTP(s.Tin, s.p).v;
    const h1 = water.h(s.Tin);
    const rise = water.h(s.Tset) - h1;
    const Q = m * rise;
    const give = s.rated * s.eta;
    const got = min(Q, give);
    return { Q, give, got, m, cold: (q) => water.T(h1 + q / m), Tout: water.T(h1 + got / m), rise };
  }
  const { hot, cold } = streams(s);
  let Q;
  if (s.kind === 'counter') Q = hot.m * (hot.h1 - hot.of.h(s.Tho));
  else if (s.kind === 'condense') Q = hot.m * (hot.h1 - satP(s.ph).hf);
  else Q = hot.m * (hot.h1 - (hot.m * hot.h1 + cold.m * cold.h1) / (hot.m + cold.m));
  return { Q, ...exchange({ hot, cold, Q, parallel: s.kind === 'mix' }) };
}
const solved = (s) => keepIn(JSON.stringify([s.kind, s.mh, s.Thi, s.Tho, s.mc, s.Tci, s.p, s.cold, s.ph, s.xh, s.gpm, s.Tin, s.Tset, s.rated, s.eta]), () => solve(s));

/** Keep the lines from crossing after a change. */
function keep(s) {
  if (s.kind === 'counter') {
    const { hot } = streams(s);
    const Q = min(0.999 * mostOf(s), max(0.01 * mostOf(s), hot.m * (hot.h1 - hot.of.h(min(s.Tho, s.Thi - 0.1)))));
    s.Tho = hot.of.T(hot.h1 - Q / hot.m);
  } else if (s.kind === 'condense') {
    const { cold } = streams(s);
    s.mc = max(s.mc, solved(s).Q / (cold.of.h(satP(s.ph).T - 0.3) - cold.h1));
  }
}

const N = 120;
const BEADS = 11;
function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, { x: { name: 'heat passed', unit: 'kW', times: 1e-3, n: 5, at: [-0.75, 4.75] }, y: { name: 'T', unit: '°C', n: 5, at: [-2.7, 3.1] } });
  const line = (color, width, opacity, answer = true, n = 2) => stage.add(fatLine(new Array(n * 3).fill(0), { color, width, opacity }), answer);
  const knob = (color, answer = false) => stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16), new THREE.MeshBasicMaterial({ color })), answer);
  const beads = (color) => Array.from({ length: BEADS }, () => stage.bead(0.085, color));
  return {
    stage, win, gear: createExchangers(stage, [-3.4, 0.1]),
    hot: line(M.red, 4, 1, true, N), cold: line(M.blue, 4, 1, true, N),
    between: stage.add(fatSegments(new Array(6 * 24).fill(0), { color: M.white, width: 1.1, opacity: 0.22 }), true),
    tight: line(M.white, 2.2, 0.85), wall: line(M.red, 2.4, 0.9, false), setLine: line(M.white, 1.6, 0.6, false),
    hotBeads: beads(0xffb3a6), coldBeads: beads(0xb6e6f5),
    hotIn: knob(M.red), coldIn: knob(M.blue), end: knob(M.yellow, true), setKnob: knob(M.white),
    grips: {},
    tags: {
      hotIn: stage.tag('', { cls: 'part', color: CSS.red, rank: 7, given: true }), coldIn: stage.tag('', { cls: 'part', color: CSS.blue, rank: 7, given: true }),
      hotOut: stage.tag('', { cls: 'part', color: CSS.red, rank: 8, answer: true }), coldOut: stage.tag('', { cls: 'part', color: CSS.blue, rank: 8, answer: true }),
      gap: stage.tag('', { cls: 'part', rank: 6, answer: true }), Q: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
      wall: stage.tag('', { cls: 'part', color: CSS.red, rank: 5, given: true }), set: stage.tag('', { cls: 'part', rank: 6, given: true }),
      flowHot: stage.tag('', { cls: 'part', color: CSS.red, rank: 7, given: true }), flowCold: stage.tag('', { cls: 'part', color: CSS.blue, rank: 7, given: true }),
      hint: stage.tag('', { cls: 'hint', rank: 8 }),
    },
    offered: true,
  };
}
const power = (W) => (abs(W) < 999.5 ? `${num(W)} W` : abs(W) < 999.5e3 ? `${num(W / 1e3)} kW` : `${num(W / 1e6)} MW`);
const flow = (m) => `${num(m)} kg/s`;

export default defineScene({
  id: 'heater', exam: 'u3', title: 'Heat exchanger', hint: 'Drag a dot on the lines.', gapLimit: 1e-6, scenarios,
  scene: {
    views: { graph: { label: 'Equipment and graph', flat: true, dir: [0, 0, 1], at: [-0.15, -0.05, 0], w: 5.5, h: 4 } },
    hand: {
      parts(h) {
        const g = h.grips;
        for (const k of ['hotIn', 'coldIn', 'end', 'setKnob']) g[k] ||= grip(h[k], 0.55);
        return [{ grip: g.end, axis: h.kind === 'condense' ? 'y' : 'x', part: 'end' }, { grip: g.hotIn, axis: 'y', part: 'Thi' }, { grip: g.coldIn, axis: 'y', part: 'Tci' }, { grip: g.setKnob, axis: 'y', part: 'Tset' }].filter((p) => p.grip.parent.visible);
      },
      down(s, h) { h.offered = false; s.run.touched = true; },
      move(s, h, v, { part }) {
        if (part === 'end') {
          if (s.kind === 'condense') {
            const { cold } = streams(s);
            const T = fromC(min(toC(satP(s.ph).T) - 0.3, max(toC(s.Tci) + 0.5, h.win.inv('y', v))));
            s.mc = solved(s).Q / (cold.of.h(T) - cold.h1);
          } else if (s.kind === 'counter') {
            const { hot } = streams(s);
            const Q = min(0.999 * mostOf(s), max(0.01 * mostOf(s), h.win.inv('x', v)));
            s.Tho = hot.of.T(hot.h1 - Q / hot.m);
          } else if (s.kind === 'electric') {
            // The end of the line is the flow: more water, less rise for the same heat.
            const Q = max(1e3, h.win.inv('x', v));
            s.gpm = min(6, max(0.5, (s.gpm * Q) / solved(s).Q));
          }
          return;
        }
        const T = fromC(h.win.inv('y', v));
        if (s.kind === 'electric') {
          if (part === 'Tset') s.Tset = min(fromC(60), max(s.Tin + 5, T));
          else s.Tin = min(fromC(30), max(fromC(1), T));
        } else if (part === 'Thi') {
          const drop = s.Thi - s.Tho;
          s.Thi = min(fromC(99), max(s.Tci + 5, T));
          if (s.kind === 'counter') s.Tho = s.Thi - drop;
        } else s.Tci = min((s.kind === 'condense' ? satP(s.ph).T : s.kind === 'counter' ? s.Tho : s.Thi) - 5, max(fromC(1), T));
        keep(s);
      },
    },
  },
  sliders: [
    ['Tho', 'Hot stream leaves at (°C)', [20, 98, 0.1], CSS.red],
    ['mh', 'Hot stream (kg/s)', (s) => (s.kind === 'mix' ? [0.01, 0.3, 0.005] : s.kind === 'condense' ? [10, 100, 1] : [0.2, 4, 0.05]), CSS.red],
    ['mc', 'Cold stream (kg/s)', (s) => (s.kind === 'mix' ? [0.01, 0.3, 0.005] : s.kind === 'condense' ? [800, 6000, 10] : [0.2, 6, 0.05]), CSS.blue],
    ['Thi', 'Hot stream enters at (°C)', [30, 99, 0.5], CSS.red],
    ['Tci', 'Cold stream enters at (°C)', [1, 60, 0.5], CSS.blue],
    ['gpm', 'Water flow (gal/min)', [0.5, 6, 0.1]],
    ['Tin', 'Cold water in (°C)', [1, 30, 0.5], CSS.blue],
    ['Tset', 'Thermostat (°C)', [35, 60, 0.5]],
    ['rated', 'Rating of the element (kW)', [3, 40, 0.5], CSS.red],
  ],
  hidden: (s, key) => !({ counter: ['Tho', 'mh', 'mc', 'Thi', 'Tci'], condense: ['mh', 'mc', 'Tci'], mix: ['mh', 'mc', 'Thi', 'Tci'], electric: ['gpm', 'Tin', 'Tset', 'rated'] }[s.kind].includes(key)),
  get: (s, key) => (key[0] === 'T' ? Number(toC(s[key] || 273.15).toFixed(2)) : key === 'rated' ? (s.rated || 0) / 1e3 : key === 'mc' || key === 'mh' ? Number(s[key].toPrecision(4)) : s[key] ?? 0),
  set(s, key, value) {
    s[key] = key[0] === 'T' ? fromC(value) : key === 'rated' ? value * 1e3 : value;
    if (key === 'Thi') s.Thi = max(s.Thi, s.Tci + 5);
    if (key === 'Tci') s.Tci = min(s.Tci, (s.kind === 'condense' ? satP(s.ph).T : s.Thi) - 5);
    keep(s);
  },
  note: 'Drag the yellow dot, or a stream\'s inlet.',
  pace(s) { s.t = 1; },
  tick(dt, s) {
    s.run.stopAt = null;
    s.run.rate = min(1, s.run.rate);
    if (!s.run.playing) return false;
    s.t += dt * s.run.rate;
    return true;
  },
  sweep(s) {
    if (s.kind === 'electric') return { key: 'gpm', lo: 0.5, hi: 6 };
    if (s.kind === 'counter') { const { hot } = streams(s); return { key: 'Tho', lo: hot.of.T(hot.h1 - (0.995 * mostOf(s)) / hot.m), hi: s.Thi - 0.5 }; }
    return s.kind === 'mix' ? { key: 'mc', lo: 0.01, hi: 0.3 } : { key: 'mc', lo: 1100, hi: 6000 };
  },
  compute(s) {
    const r = solved(s);
    if (s.kind === 'electric') {
      const elec = r.Q / s.eta;
      return { mdot: r.m, Q: r.Q, elec, dh: r.rise, amps: elec / VOLTS, maxGpm: (s.gpm * r.give) / r.Q, serves: r.Q <= r.give, Tout: r.Tout, got: r.got };
    }
    const Tho = r.hot(r.Q);
    const Tco = r.cold(s.kind === 'mix' ? r.Q : 0);
    return { Q: r.Q, Tho, Tco, gap: r.gap.dT, dTh: (s.Thi || Tho) - Tho, dTc: Tco - s.Tci, ...(s.kind === 'counter' ? { most: mostOf(s) } : {}), ...(s.kind === 'mix' ? { T3: Tco, m3: s.mh + s.mc } : {}) };
  },
  verify(s, c) {
    const taken = (cp, a, b) => { const n = 40; const d = (b - a) / n; let sum = cp(a) + cp(b); for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * cp(a + i * d); return (sum * d) / 3; };
    const water = (T) => waterTP(T, s.p).cp;
    if (s.kind === 'electric') return abs((c.mdot * taken(water, s.Tin, c.Tout)) / c.got - 1);
    const got = s.mc * taken(s.cold === 'air' ? AIR.cp : water, s.Tci, c.Tco);
    const { hfg } = satP(s.ph || 1e5);
    const gave = s.kind === 'condense' ? s.mh * s.xh * hfg : s.mh * taken(water, c.Tho, s.Thi);
    return max(abs(got / c.Q - 1), abs(gave / c.Q - 1));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    const r = solved(s);
    const electric = s.kind === 'electric';
    const mixing = s.kind === 'mix';
    const counter = s.kind === 'counter';
    h.kind = s.kind;
    const Tci = electric ? s.Tin : s.Tci;
    const hotIn = electric ? s.Tset : r.hot(0);
    const full = electric ? max(r.Q, r.give) * 1.18 : counter ? c.most * 1.05 : mixing ? r.Q * 1.25 : r.Q * 1.06;
    const unit = full > 5e6 ? 'MW' : 'kW';
    if (unit !== h.unit) { h.unit = unit; win.label({ x: { unit, times: unit === 'MW' ? 1e-6 : 1e-3 } }); }
    const step = niceStep((toC(hotIn) - toC(Tci)) / 6);
    win.fit({ x: [0, full], y: [max(0, floor((toC(Tci) - 0.6 * step) / step) * step), ceil((toC(hotIn) + 0.8 * step) / step) * step] }, s.scenarioId !== h.scenario);
    h.scenario = s.scenarioId;
    win.face(ctx);
    const { X, Y } = win;
    const Q = electric ? r.got : r.Q;
    const at = (f, q) => [X(q), Y(toC(f(q))), 0];
    const cold = (q) => r.cold(q);
    const list = (f) => Array.from({ length: N }, (_, i) => (Q * i) / (N - 1)).map((q) => at(f, q));
    const [coldLine, hotLine] = [list(cold), electric ? null : list(r.hot)];
    updateFatLine(h.cold, coldLine.flat());
    h.hot.visible = !electric;
    if (hotLine) updateFatLine(h.hot, hotLine.flat());
    // Heat goes straight down from one line to the other, or up from the element.
    const rungs = [];
    for (let i = 1; i < 24; i++) { const k = Math.round((i * (N - 1)) / 24); const top = hotLine ? hotLine[k] : [coldLine[k][0], win.at.y[0], 0]; rungs.push(...top, ...coldLine[k]); }
    setFatSegments(h.between, rungs);
    const go = ((s.t || 0) * 0.09) % 1;
    h.hotBeads.forEach((o, i) => { o.visible = !electric; if (!electric) { const u = (go + i / BEADS) % 1; o.position.set(...at(r.hot, u * Q)); } });
    h.coldBeads.forEach((o, i) => { const u = (go + i / BEADS) % 1; o.position.set(...at(cold, (mixing || electric ? u : 1 - u) * Q)); });

    const alongside = mixing || electric;
    // The equipment. In practice each stream keeps the colour it came in with.
    const span = max(1, hotIn - Tci);
    const share = (T) => (T - Tci) / span;
    const along = (f, back) => (u) => share(f((back ? 1 - u : u) * Q));
    const spots = h.gear.draw(s.kind, {
      hot: ctx.blind || electric ? () => 1 : along(r.hot), cold: ctx.blind ? () => 0 : along(cold, !alongside),
      go: (s.t || 0) * 0.09, share: s.mh / (s.mh + s.mc || 1), load: electric ? (ctx.blind ? 0.5 : min(1, r.Q / r.give)) : 0,
    });
    stage.show(tags.flowHot, true);
    stage.say(tags.flowHot, electric ? `element, ${num(s.rated / 1e3)} kW` : `${{ counter: 'coolant', condense: 'steam', mix: 'hot' }[s.kind]}, ${flow(s.mh)}`);
    stage.say(tags.flowCold, electric ? `water, ${num(s.gpm)} gal/min` : `${{ counter: 'air', condense: 'river', mix: 'cold' }[s.kind]}, ${flow(s.mc)}`);
    tags.flowHot.position.set(...spots.hot, 0);
    tags.flowCold.position.set(...spots.cold, 0);
    h.hotIn.visible = !electric && s.kind !== 'condense';
    h.hotIn.position.set(X(0), Y(toC(hotIn)), 0);
    // In practice the length of the lines is the answer, so the cold inlet waits at the end of the graph.
    h.coldIn.position.set(alongside ? X(0) : ctx.blind ? win.at.x[1] : X(Q), Y(toC(Tci)), 0);
    h.end.position.set(...(electric ? at(cold, Q) : s.kind === 'condense' ? at(cold, 0) : at(r.hot, Q)));
    h.setLine.visible = h.setKnob.visible = h.wall.visible = electric;
    if (electric) {
      updateFatLine(h.setLine, [win.at.x[0], Y(toC(s.Tset)), 0, win.at.x[1], Y(toC(s.Tset)), 0]);
      h.setKnob.position.set(win.at.x[1], Y(toC(s.Tset)), 0);
      updateFatLine(h.wall, [X(r.give), win.at.y[0], 0, X(r.give), win.at.y[1], 0]);
      stage.say(tags.wall, `the element gives ${power(r.give)}`);
      tags.wall.position.set(min(X(r.give) + 0.2, 2.9), win.at.y[1] + 0.28, 0);
      stage.say(tags.set, `set to ${celsius(s.Tset)}`);
      tags.set.position.set(X(0) + 1.1, Y(toC(s.Tset)) + 0.27, 0);
    }
    stage.show(tags.wall, electric);
    stage.show(tags.set, electric);
    stage.show(tags.hotIn, !electric);
    stage.say(tags.hotIn, `${s.kind === 'condense' ? 'steam' : mixing ? 'hot' : 'coolant'} in ${celsius(hotIn)}`);
    tags.hotIn.position.set(X(0) + 1.25, Y(toC(hotIn)) + 0.3, 0);
    stage.say(tags.coldIn, `${s.kind === 'condense' ? 'river' : counter && s.cold === 'air' ? 'air' : 'cold'} in ${celsius(Tci)}`);
    tags.coldIn.position.set(alongside ? X(0) + 1.15 : h.coldIn.position.x - 1, Y(toC(Tci)) - 0.3, 0);
    const coldOut = electric ? c.Tout : c.Tco;
    stage.show(tags.hotOut, counter);
    stage.say(tags.hotOut, `out ${celsius(c.Tho ?? 0)}`);
    tags.hotOut.position.set(min(h.end.position.x, 3.5), h.end.position.y + 0.32, 0);
    stage.say(tags.coldOut, `${mixing ? 'mixed' : 'out'} ${celsius(coldOut)}`);
    const out = at(cold, alongside ? Q : 0);
    tags.coldOut.position.set(alongside ? min(out[0] + (mixing ? 0 : -1.05), 4.1) : out[0] + 0.85, out[1] + (alongside ? (mixing ? 0.55 : 0.12) : Y(toC(hotIn)) - out[1] < 1 ? -0.42 : 0.32), 0);
    // The closest the two streams come.
    const close = !alongside;
    h.tight.visible = close;
    stage.show(tags.gap, close);
    if (close) {
      const x = X(r.gap.q);
      updateFatLine(h.tight, [x, Y(toC(r.hot(r.gap.q))), 0, x, Y(toC(r.cold(r.gap.q))), 0]);
      stage.say(tags.gap, `closest: ${num(r.gap.dT)} °C apart`);
      const y = (Y(toC(r.hot(r.gap.q))) + Y(toC(r.cold(r.gap.q)))) / 2;
      tags.gap.position.set(x + (x > win.at.x[1] - 2.4 ? -1.35 : 1.35), y, 0);
    }
    stage.say(tags.Q, power(Q));
    tags.Q.position.set(max(X(0) + 0.8, (X(0) + X(Q)) / 2), (mixing ? Y(toC((hotIn + Tci) / 2)) : electric ? win.at.y[0] + 0.45 : (Y(toC(r.hot(Q / 2))) + Y(toC(r.cold(Q / 2)))) / 2), 0);
    const hint = { counter: 'Drag the end along', condense: 'Drag the river\'s outlet', electric: 'Drag for more flow' }[s.kind];
    stage.say(tags.hint, hint || 'Drag an inlet');
    tags.hint.position.set(...(mixing ? [X(0) + 1.3, Y(toC(Tci)) - 0.62, 0] : s.kind === 'condense' ? [X(0) + 1.75, win.at.y[0] + 0.5, 0] : [min(3.3, h.end.position.x), electric ? win.at.y[0] + 1.35 : h.end.position.y - 0.55, 0]));
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law: (s) => ({
    electric: [String.raw`\dot Q=\dot m\,(h_2-h_1)`, String.raw`\dot W_{\text{el}}=\dot Q/\eta`],
    mix: [String.raw`\dot m_h+\dot m_c=\dot m_3`, String.raw`\dot m_hh_h+\dot m_ch_c=\dot m_3h_3`],
  }[s.kind] || [String.raw`\dot Q=\dot m_h\,(h_1-h_2)`, String.raw`\dot Q=\dot m_c\,(h_4-h_3)`]),
  liveRows(s, c) {
    if (s.kind === 'electric') return term('mass flow', flow(c.mdot)) + term('heat it needs', power(c.Q)) + term('electricity it needs', `${power(c.elec)}, ${num(c.amps)} A at 240 V`) + term('most flow it can heat', `${num(c.maxGpm)} gal/min`) + term('heat it gets', power(c.got), CSS.red) + total('water out', celsius(c.Tout));
    if (s.kind === 'mix') return term('hot stream', flow(s.mh), CSS.red) + term('cold stream', flow(s.mc), CSS.blue) + term('heat passed', power(c.Q)) + term('total flow', flow(c.m3)) + total('mixed at', celsius(c.T3));
    return term('hot stream', flow(s.mh), CSS.red) + term('cold stream', flow(s.mc), CSS.blue) + term('hot leaves', celsius(c.Tho), CSS.red) + term('cold leaves', celsius(c.Tco), CSS.blue) + term('closest', `${num(c.gap)} °C`) + (c.most ? term('most these inlets allow', power(c.most)) : '') + total('heat passed', power(c.Q));
  },
  coach(s, c) {
    if (s.kind === 'electric') return c.serves
      ? { title: 'Flow times rise', body: `The water leaves at the setting, and the element has power to spare. It can heat up to ${num(c.maxGpm)} gal/min from this cold inlet. Colder water or a second tap uses that up.` }
      : { title: 'It runs out of power first', body: `The water needs ${power(c.Q)} and the element gives ${power(c.got)}, so it leaves at ${celsius(c.Tout)}. Two things fix it: less flow, or a warmer inlet. A tank avoids this, because it heats slowly in advance.` };
    if (s.kind === 'mix') return { title: 'Two streams, one outlet', body: 'Mass in is mass out, and enthalpy in is enthalpy out. The mixed temperature is the average of the two inlets, weighted by the flows. The larger stream pulls it its own way.' };
    if (s.kind === 'condense') return { title: 'Level while it condenses', body: `Steam gives up ${power(c.Q)} at one temperature, so its line is level. The river takes it all. With ${num(s.mc / s.mh)} kg of river water for each kg of steam it warms by only ${num(c.dTc)} °C.` };
    const share = c.Q / c.most;
    if (share > 0.93) return { title: 'The lines nearly touch', body: `The two streams come within ${num(c.gap)} °C of each other, and heat needs a difference to cross. No exchanger can pass more than ${power(c.most)} with these inlets, however large it is.` };
    return { title: 'What one loses, the other gains', body: `Both lines cover the same heat. The ${c.dTh < c.dTc ? 'air' : 'coolant'} changes temperature more, because it has the smaller flow times heat capacity. The gap between the lines is what drives the heat across.` };
  },
});
