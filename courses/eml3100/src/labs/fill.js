/**
 * Shows a tank that fills from an air line, or empties to the room. Nothing here is steady: the mass and
 * the energy inside grow or shrink. The line pushes each kilogram in, that push stays in the tank as
 * internal energy, and the air ends hotter than the line. Letting air out cools what stays.
 *
 * m₂u₂ − m₁u₁ = m h − Q. Air is an ideal gas with NASA's c_p, held constant below 200 K. The valve passes a
 * steady flow and shuts when the pressures meet. Sizes, pressures, flows and leaks are chosen. verify()
 * steps the energy inside through time and finds the temperature from it.
 */
import { fromC, gas, toC } from '@flux/subjects/thermo';
import { coldGas } from '@flux/subjects/thermo/open.js';
import { tankRun } from '@flux/subjects/thermo/tank.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock } from '@flux/shells/scene/clock.js';
import { niceStep } from '@flux/shells/scene/run.js';
import { CSS, M, THREE, createStage, fatLine, grip, updateFatLine } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createGasTank } from '../scene/gas-tank.js';
import { defineScene, term, total } from '../scene/lab.js';
import { num } from '../scene/units.js';

const { PI, abs, ceil, floor, max, min, round } = Math;
const AIR = coldGas(gas('air'));
const KPA = 1e3;
// Litres, kPa, °C, g/s and W/K, as the sliders show them.
const base = { fed: true, V: 200, p0: 0, pl: 500, Tl: 20, to: 150, Tr: 20, flow: 50, UA: 0 };
const scenarios = [
  { id: 'empty', short: 'Empty tank', name: 'An empty tank filled from an air line', ...base },
  { id: 'topup', short: 'Topping up', name: 'A shop tank topped up from 100 to 800 kPa', ...base, p0: 100, pl: 800 },
  { id: 'cools', short: 'Then it cools', name: 'A small tank filled fast, then left to cool', ...base, V: 50, p0: 100, pl: 1000, flow: 20, UA: 2 },
  { id: 'vent', short: 'Letting air out', name: 'A full tank opened to the room', ...base, fed: false, p0: 600 },
];

const kept = new Map();
function run(s) {
  const key = [s.fed, s.V, s.p0, s.pl, s.Tl, s.to, s.Tr, s.flow, s.UA].join();
  if (!kept.has(key)) {
    if (kept.size > 12) kept.clear();
    const p = { g: AIR, V: s.V / 1e3, p0: s.p0 * KPA, T0: fromC(s.Tr), line: s.fed ? { p: s.pl * KPA, T: fromC(s.Tl) } : null, to: s.to * KPA, flow: s.flow / 1e3, UA: s.UA };
    const quick = tankRun(p);
    // Watch it shut for a moment, or until it has cooled, when the wall lets heat through.
    const slow = s.UA ? (5 * quick.at(quick.shut).m * AIR.cv(300)) / s.UA : 0;
    const after = max(1, 0.18 * quick.shut, min(slow, 30 * quick.shut));
    kept.set(key, { p, ...tankRun({ ...p, after }) });
  }
  return kept.get(key);
}
const time = clock({ end: (s) => run(s).end, watch: 10 });
/** Keep the valve something to do. */
function keep(s) {
  if (s.fed) { s.p0 = min(s.p0, 950); s.pl = max(s.pl, s.p0 + 20); } else { s.p0 = max(s.p0, 150); s.to = min(s.to, s.p0 - 20); }
}

const N = 260;
const FLOOR = [-3.5, -3.55];
function build(ctx) {
  const stage = createStage(ctx);
  const x = { name: 'time', unit: 's', n: 5, at: [-0.95, 4.8] };
  const top = createWindow(stage, { x: { ...x, name: '', unit: '', bare: true }, y: { name: 'T', unit: '°C', n: 4, at: [0.4, 3.6] } });
  const low = createWindow(stage, { x, y: { name: 'P', unit: 'kPa', times: 1e-3, n: 4, at: [-3.45, -0.35] } });
  const line = (color, width, opacity, answer = false) => stage.add(fatLine([0, 0, 0, 0, 0, 0], { color, width, opacity }), answer);
  const knob = () => stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })));
  const [T, P] = [createTrace(stage, N), createTrace(stage, N, M.teal)];
  const [Tk, Pk] = [knob(), knob()];
  return {
    tank: createGasTank(stage, FLOOR), stage, top, low, T, P, Tk, Pk,
    feedT: line(M.white, 1.5, 0.6), feedP: line(M.white, 1.5, 0.6), room: line(M.blue, 1.5, 0.6), now: line(M.white, 1.2, 0.35, true),
    grips: { T: grip(T.dot, 0.5), P: grip(P.dot, 0.5), Tk: grip(Tk, 0.5), Pk: grip(Pk, 0.5) },
    tags: {
      T: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
      P: stage.tag('', { cls: 'part', color: CSS.teal, rank: 8, answer: true }),
      m: stage.tag('', { cls: 'live', rank: 8, answer: true }),
      line: stage.tag('', { cls: 'part', rank: 7, given: true }),
      valve: stage.tag('', { cls: 'part', rank: 7, answer: true }),
      leak: stage.tag('', { cls: 'part', color: CSS.red, rank: 6, answer: true }),
      feedT: stage.tag('', { cls: 'part', rank: 6, given: true }),
      feedP: stage.tag('', { cls: 'part', rank: 6, given: true }),
      hint: stage.tag('', { cls: 'hint', rank: 8 }),
    },
    offered: true,
  };
}
const joules = (J) => (abs(J) < 0.5 ? '0 J' : abs(J) < 999.5 ? `${num(J)} J` : `${num(J / 1e3)} kJ`);
const deg = (T) => `${toC(T).toFixed(1).replace('-', '−')} °C`;
const kilos = (m) => (m < 0.9995 ? `${num(m * 1e3)} g` : `${num(m)} kg`);

export default defineScene({
  id: 'fill', exam: 'u3', title: 'Filling a tank', hint: 'Drag the yellow dot through time.', gapLimit: 1e-4, scenarios,
  scene: {
    views: { graph: { label: 'Tank and graphs', flat: true, dir: [0, 0, 1], at: [-0.15, 0, 0], w: 5.5, h: 4.35 } },
    hand: {
      parts: (h) => [{ grip: h.grips.T, axis: 'x', part: 't' }, { grip: h.grips.P, axis: 'x', part: 't' }, ...(h.Tk.visible ? [{ grip: h.grips.Tk, axis: 'y', part: 'Tl' }] : []), { grip: h.grips.Pk, axis: 'y', part: 'p' }],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, v, { part }) {
        if (part === 't') { s.t = min(run(s).end, max(0, h.top.inv('x', v))); return; }
        const share = s.t / run(s).end;
        if (part === 'Tl') s.Tl = round(min(80, max(-10, h.top.inv('y', v))));
        else if (s.fed) s.pl = round(min(1000, max(100, s.p0 + 20, h.low.inv('y', v) / KPA)) / 10) * 10;
        else s.to = round(min(s.p0 - 20, max(105, h.low.inv('y', v) / KPA)) / 5) * 5;
        s.t = share * run(s).end;
      },
      up() {},
    },
  },
  sliders: [
    ['pl', 'Pressure in the line (kPa)', [100, 1000, 10], CSS.teal],
    ['Tl', 'Temperature in the line (°C)', [-10, 80, 1]],
    ['p0', 'Pressure in the tank at the start (kPa)', (s) => (s.fed ? [0, 900, 10] : [200, 900, 10])],
    ['to', 'Shut the valve at (kPa)', [105, 800, 5], CSS.teal],
    ['V', 'Size of the tank (L)', [20, 500, 5]],
    ['flow', 'Flow through the valve (g/s)', [2, 100, 1]],
    ['UA', 'Leak through the wall (W/K)', [0, 5, 0.1], CSS.red],
  ],
  hidden: (s, key) => (s.fed ? key === 'to' : key === 'pl' || key === 'Tl'),
  set(s, key, value) {
    const share = (s.t ?? 0) / run(s).end;
    s[key] = value;
    keep(s);
    s.t = share * run(s).end;
  },
  note: 'Drag the yellow dot through time. Drag a white dot to change the line.',
  ...time,
  sweep: (s) => (s.fed ? { key: 'Tl', lo: -10, hi: 80 } : { key: 'to', lo: 105, hi: s.p0 - 20 }),
  compute(s) {
    const r = run(s);
    const t = s.t ?? r.end;
    const [c, shut, end] = [r.at(t), r.at(r.shut), r.at(r.end)];
    return { t, T: c.T, p: c.p, m: c.m, lost: c.lost, crossed: abs(c.m - r.m0), push: s.fed ? (c.m - r.m0) * AIR.R * fromC(s.Tl) : 0, leak: s.UA * (c.T - fromC(s.Tr)) * (c.m > 0), shut: r.shut, Tshut: shut.T, pshut: shut.p, mend: shut.m, Tend: end.T, pend: end.p };
  },
  verify(s, c) {
    const { p, m0, shut } = run(s);
    const u = (T) => AIR.h(T) - AIR.R * T;
    const from = (e, T) => { for (let k = 0; k < 6; k++) T -= (u(T) - e) / (AIR.cp(T) - AIR.R); return T; };
    const comes = s.fed ? AIR.h(p.line.T) : 0;
    // An empty tank starts with its first ten-thousandth, which has mixed with nothing.
    let t = m0 ? 0 : min(c.t, 1e-4 * shut);
    let m = m0 || p.flow * max(t, 1e-9);
    let T = m0 ? p.T0 : p.line.T;
    if (!m0) for (let k = 0; k < 60; k++) T -= (p.flow * (u(T) - comes) + s.UA * (T - p.T0)) / (p.flow * (AIR.cp(T) - AIR.R) + s.UA);
    let U = m * u(T);
    let lost = 0;
    const march = (to, dm, n) => {
      const d = (to - t) / n;
      const rate = (TT) => dm * (s.fed ? comes : AIR.h(TT)) - s.UA * (TT - p.T0);
      for (let i = 0; i < n; i++) {
        const half = from((U + (d / 2) * rate(T)) / (m + (dm * d) / 2), T);
        U += d * rate(half);
        lost += d * s.UA * (half - p.T0);
        m += dm * d;
        T = from(U / m, half);
      }
      t = to;
    };
    if (min(c.t, shut) > t) march(min(c.t, shut), s.fed ? p.flow : -p.flow, 1500);
    if (c.t > shut) march(c.t, 0, 600);
    return max(abs(T - c.T) / c.T, abs(m - c.m) / max(m, 1e-3), abs((m * AIR.R * T) / p.V - c.p) / (max(s.pl, s.p0) * KPA), abs(lost - c.lost) / (c.mend * 1e5));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, top, low, tags, tank } = h;
    const r = run(s);
    const now = ctx.blind ? { ...c, ...r.at(0), t: 0, leak: 0 } : c;
    const list = [...Array.from({ length: 150 }, (_, i) => (r.shut * i) / 149), ...Array.from({ length: 100 }, (_, i) => r.shut + ((r.end - r.shut) * (i + 1)) / 100)];
    const states = list.map(r.at);
    const Ts = [...states.map((q) => toC(q.T)), s.Tr, ...(s.fed ? [s.Tl] : [])];
    const step = niceStep((max(...Ts) - min(...Ts) || 10) / 4);
    top.fit({ x: [0, r.end], y: [floor((min(...Ts) - 0.6 * step) / step) * step, ceil((max(...Ts) + 0.55 * step) / step) * step] });
    const most = max(s.fed ? s.pl : 0, s.p0) * KPA;
    const pStep = niceStep(most / 4);
    low.fit({ x: [0, r.end], y: [0, ceil((max(most, ...states.map((q) => q.p)) * 1.1) / pStep) * pStep] });
    top.face(ctx);
    low.face(ctx);
    const { X, Y } = top;
    const L = low.Y;
    const [a, b] = top.at.x;

    const i = max(0, list.findLastIndex((t) => t <= now.t));
    const u = i + (i + 1 < list.length ? (now.t - list[i]) / (list[i + 1] - list[i] || 1) : 0);
    const here = h.T.draw(states.map((q, k) => [X(list[k]), Y(toC(q.T)), 0.02]), u);
    const there = h.P.draw(states.map((q, k) => [X(list[k]), L(q.p), 0.02]), u);
    updateFatLine(h.now, [X(now.t), low.at.y[0], 0, X(now.t), here[1], 0]);

    const goal = (s.fed ? s.pl : s.to) * KPA;
    h.Tk.visible = h.grips.Tk.visible = h.feedT.visible = s.fed;
    updateFatLine(h.feedT, [a, Y(s.Tl), 0, b, Y(s.Tl), 0]);
    updateFatLine(h.feedP, [a, L(goal), 0, b, L(goal), 0]);
    updateFatLine(h.room, [a, Y(s.Tr), 0, b, Y(s.Tr), 0]);
    h.room.visible = !s.fed || s.Tl !== s.Tr;
    h.Tk.position.set(b, Y(s.Tl), 0);
    h.Pk.position.set(b, L(goal), 0);
    const below = (y, w) => (y - 0.3 > w.at.y[0] + 0.1 ? y - 0.27 : y + 0.27);
    stage.say(tags.feedT, s.fed ? `line ${s.Tl} °C` : `room ${s.Tr} °C`);
    tags.feedT.position.set(b - 0.95, below(Y(s.fed ? s.Tl : s.Tr), top), 0);
    stage.say(tags.feedP, s.fed ? `line ${s.pl} kPa` : `shut at ${s.to} kPa`);
    // On the left the curve is always on the other side of this line.
    tags.feedP.position.set(a + (s.fed ? 1 : 1.15), L(goal) + 0.26, 0);

    // The tank now. White is the room's temperature, and 160 degrees either way is full colour.
    const shade = (T) => 0.5 + (T - fromC(s.Tr)) / 320;
    const fullest = max(c.mend, r.m0);
    const on = now.t < r.shut;
    const scale = max(1200, 1.2 * most / KPA) * KPA;
    tank.draw({ full: now.m / fullest, f: shade(now.T), lineF: shade(fromC(s.Tl)), fed: s.fed, open: on, run: (now.t / r.end) * 10, turned: on ? 0 : -PI / 2.6, dial: now.p / scale, leak: max(-1, min(1, now.leak / 250)) });
    const { spots } = tank;
    stage.say(tags.T, now.m > 0 ? deg(now.T) : 'empty');
    tags.T.position.set(spots.gas[0], spots.gas[1] + 0.32, 0);
    stage.say(tags.m, now.m > 0 ? kilos(now.m) : '0 g');
    tags.m.position.set(spots.gas[0], spots.gas[1] - 0.25, 0);
    stage.say(tags.P, `${num(now.p / KPA)} kPa`);
    const left = there[0] > (a + b) / 2;
    // A rising curve leaves room below the dot, and a falling one above it.
    if (s.fed) tags.P.position.set(there[0] + (left ? -0.85 : 0.85), min(there[1], L(goal)) - (left ? 0.62 : 0.3), 0);
    else tags.P.position.set(min(there[0] + 0.7, b - 0.55), there[1] + 0.4, 0);
    stage.say(tags.line, s.fed ? `air line, ${s.pl} kPa and ${s.Tl} °C` : 'open to the room');
    tags.line.position.set(spots.line[0] + (s.fed ? 0 : 0.2), spots.line[1] + (s.fed ? 0.5 : 0.85), 0);
    stage.say(tags.valve, on ? 'open' : 'shut');
    tags.valve.position.set(spots.valve[0] + 0.4, spots.valve[1], 0);
    stage.say(tags.leak, `${now.leak > 0 ? 'losing' : 'taking in'} ${num(abs(now.leak))} W`);
    tags.leak.position.set(spots.floor[0], spots.floor[1] - 0.35, 0);
    stage.show(tags.leak, abs(now.leak) > 2);
    stage.say(tags.hint, s.fed ? 'Drag the line\'s temperature' : 'Drag where it shuts');
    const curve = Y(toC(r.at(top.inv('x', b - 1.5)).T));
    tags.hint.position.set(b - 1.5, !s.fed ? L(goal) + 1.45 : curve - Y(s.Tl) > 1 ? (curve + Y(s.Tl)) / 2 : curve + 0.6, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law: (s) => [String.raw`m_2u_2-m_1u_1=m\,h-Q`, s.fed ? (s.p0 ? String.raw`m_{\text{in}}=m_2-m_1` : String.raw`m_1=0,\ Q=0:\quad u_2=h_{\text{line}}`) : String.raw`\dfrac{T_2}{T_1}=\left(\dfrac{P_2}{P_1}\right)^{(k-1)/k}`],
  liveRows(s, c) {
    return term('time', `${num(c.t)} s`) + term('pressure', `${num(c.p / KPA)} kPa`, CSS.teal) + term('mass inside', kilos(c.m))
      + term(s.fed ? 'mass let in' : 'mass let out', kilos(c.crossed)) + (s.fed ? term('push from the line, m Pv', joules(c.push)) : '')
      + (s.UA ? term(c.lost < 0 ? 'heat taken in' : 'heat lost', joules(abs(c.lost)), CSS.red) : '')
      + term('valve shuts at', `${num(c.shut)} s`) + total('temperature inside', c.m > 0 ? deg(c.T) : 'no air yet', CSS.yellow);
  },
  coach(s, c) {
    const up = toC(c.Tshut) - s.Tl;
    if (!s.fed) return { title: 'What stays pushes the rest out', body: `The air left inside expands and does work on the air that leaves, so it cools to ${deg(c.Tshut)}. A can of spray goes cold in your hand for the same reason. With the valve shut, heat from the room warms it and its pressure climbs again.` };
    if (s.UA) return { title: 'Full, until it cools', body: `The valve shuts at ${num(c.pshut / KPA)} kPa with the air at ${deg(c.Tshut)}. No air leaves, yet the gauge falls to ${num(c.pend / KPA)} kPa as the tank cools. A slower fill gives the heat time to get out, and more air goes in.` };
    if (s.p0) return { title: 'Cold air to share it with', body: `The air that comes in brings its push with it, and warms what was there. The tank ends ${num(up)} degrees above the line. An empty tank would end hotter, because it holds no cooler air to share with.` };
    return { title: 'Hotter than the air that fills it', body: `The line does work ${String.raw`$Pv$`} on every kilogram it pushes in. That work stays inside, so u in the tank equals h in the line, and the air ends ${num(up)} degrees hotter. The size of the tank and the pressure of the line do not matter.` };
  },
});
