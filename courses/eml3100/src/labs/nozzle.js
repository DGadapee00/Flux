/**
 * Shows that speed is paid for with enthalpy, and that the mass balance then sets the shape. The passage
 * is cut in half. Its bore has the area each state needs, and it is as long as the exit pressure asks:
 * pull the exit out and the gas goes on speeding up. The beads have equal mass and move at the real
 * ratio of speeds, so where they are far apart the gas is thin and fast.
 *
 * Steady, reversible and adiabatic, with no work. s₂ = s₁ gives the state, the energy balance the speed
 * and the mass balance the area. The length is drawn, not computed: a balance says nothing about it.
 * verify() finds the exit speed again from ∫v dp, which never uses h.
 */
import { fromC, gas, integrateVdp, isentropicT, waterP, waterTP } from '@flux/subjects/thermo';
import { coldGas, passage, places, transit } from '@flux/subjects/thermo/open.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { CSS, M, THREE, createStage, fatLine, grip, updateFatLine } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { warmth } from '../scene/heat.js';
import { defineScene, term, total } from '../scene/lab.js';
import { createPassage } from '../scene/passage.js';
import { celsius, num, pressure } from '../scene/units.js';

const { PI, abs, cos, exp, log, max, min, sin, sqrt } = Math;
const COLD = coldGas(gas('air'));
const scenarios = [
  { id: 'shop', short: 'Shop air', name: 'Shop air through a nozzle', fluid: 'air', kind: 'nozzle', T1: fromC(20), p1: 700e3, V1: 20, p2: 100e3, A1: 1e-4 },
  { id: 'steam', short: 'Steam', name: 'Steam through a turbine nozzle', fluid: 'steam', kind: 'nozzle', T1: fromC(300), p1: 2e6, V1: 40, p2: 500e3, A1: 0.01 },
  { id: 'intake', short: 'Jet intake', name: 'Air slowing down in a jet engine intake', fluid: 'air', kind: 'diffuser', T1: fromC(-50), p1: 26.5e3, V1: 250, p2: 37e3, A1: 1 },
];

const kept = new Map();
const ROWS = 260;
/** Every state the passage could be pulled out to, with where it sits: `u` runs from 0 to 1. */
function runOf(s) {
  const key = [s.fluid, s.kind, s.T1, s.p1, s.V1].join();
  if (kept.has(key)) return kept.get(key);
  if (kept.size > 12) kept.clear();
  const flow = passage(s);
  const slowing = s.kind === 'diffuser';
  let far = s.p1 * (s.fluid === 'air' ? 0.08 : 0.025);
  if (slowing) {
    // As far as a quarter of the inlet speed. Past that the area runs away.
    let [a, b] = [s.p1, flow.rest];
    for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if ((flow.at(m)?.V ?? 0) > s.V1 / 4) a = m; else b = m; }
    far = a;
  }
  const place = places(s.V1);
  const list = Array.from({ length: ROWS + 1 }, (_, i) => flow.at(s.p1 * (far / s.p1) ** ((i / ROWS) ** 1.6)));
  const long = place.x(list.at(-1).V);
  for (const r of list) r.u = place.x(r.V) / long;
  const find = (k, want) => {
    const up = list.at(-1)[k] > list[0][k];
    let [a, b] = [0, ROWS];
    while (b - a > 1) { const m = (a + b) >> 1; if (list[m][k] <= want === up) a = m; else b = m; }
    const f = min(1, max(0, (want - list[a][k]) / (list[b][k] - list[a][k] || 1)));
    return Object.fromEntries(['u', 'p', 'T', 'h', 'v', 'V', 'a', 'area', 'M'].map((q) => [q, list[a][q] + f * (list[b][q] - list[a][q])]));
  };
  const trip = transit((u) => find('u', u).V / s.V1);
  // Even steps along the passage, for drawing.
  const even = Array.from({ length: 241 }, (_, i) => find('u', i / 240));
  const out = { flow, far, find, trip, even, wet: list.find((r) => r.x != null) || null, widest: max(...even.map((r) => r.area)) };
  kept.set(key, out);
  return out;
}
/** The pressures the exit can be dragged to, low first. */
const limits = (s) => { const { far } = runOf(s); return s.kind === 'nozzle' ? [far, 0.98 * s.p1] : [1.005 * s.p1, far]; };
const clampP2 = (s) => { const [a, b] = limits(s); return min(b, max(a, s.p2)); };

const AT = [-4.4, 4.2];
const X = (u) => AT[0] + u * (AT[1] - AT[0]);
const BEADS = 520;
const R = 0.98;
const WALL = 0.11;

function build(ctx) {
  const stage = createStage(ctx);
  const own = [stage.group.children.length, stage.tags.length];
  const x = { name: '', bare: true, n: 8, at: AT };
  const fast = createWindow(stage, { x, y: { name: 'speed', unit: 'm/s', n: 4, at: [1.95, 4.75] } });
  const firstParts = stage.group.children.slice(own[0]).filter((o) => !o.isCSS2DObject);
  const seen = stage.group.children.length;
  const energy = createWindow(stage, { x: { ...x, name: 'along the passage' }, y: { name: 'h − h₁', unit: 'kJ/kg', times: 1e-3, n: 4, at: [-4.55, -1.95] } });
  const nextParts = stage.group.children.slice(seen).filter((o) => !o.isCSS2DObject);
  const V = createTrace(stage, 241);
  const E = createTrace(stage, 241, M.gold);
  const line = (color, width, opacity, answer = true) => stage.add(fatLine(new Array(241 * 3).fill(0), { color, width, opacity }), answer);
  const N = 121;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
  g.setIndex(Array.from({ length: N - 1 }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat());
  const kinetic = stage.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: M.teal, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })), true);
  kinetic.frustumCulled = false;
  const graph = {
    sound: line(M.white, 1.8, 0.6), level: line(M.white, 1.6, 0.6), kinetic,
  };
  const tags = {
    V2: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
    sound: stage.tag('speed of sound', { cls: 'part', rank: 4, answer: true }),
    kinetic: stage.tag('', { cls: 'part', color: CSS.teal, rank: 7, answer: true }),
    fall: stage.tag('', { cls: 'part', color: CSS.gold, rank: 7, answer: true }),
  };
  // The speed graph stands over the passage and the energy graph under it. Each has its own view.
  const over = (o) => [fast.names, fast.ticks].some((w) => Object.values(w).flat().includes(o));
  const labels = stage.tags.slice(own[1]);
  const graphs = {
    fast: { parts: [...firstParts, V.dot, V.past.line, V.ahead.line, graph.sound], tags: [...labels.filter(over), tags.V2, tags.sound] },
    energy: { parts: [...nextParts, E.dot, E.past.line, E.ahead.line, graph.level, graph.kinetic], tags: [...labels.filter((o) => !over(o) && o !== tags.V2 && o !== tags.sound)] },
  };

  const body = createPassage(stage);
  const beads = stage.add(new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf4ece2 }), BEADS), true);
  beads.frustumCulled = false;
  // Spread evenly over the cross-section and evenly in time: equal masses of gas.
  const spots = Array.from({ length: BEADS }, (_, i) => { const th = i * 2.399963; const r = sqrt(((i * 0.7548777) % 1)) * 0.88; return [r * sin(th), r * cos(th), (i * 0.5698403) % 1]; });
  const ghost = [1, -1].map(() => stage.add(fatLine(new Array(241 * 3).fill(0), { color: M.white, width: 1.5, opacity: 0.32 }), true));
  const ring = stage.add(new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 10, 60).rotateY(PI / 2), new THREE.MeshBasicMaterial({ color: M.yellow })), true);
  const neck = stage.add(new THREE.Mesh(new THREE.TorusGeometry(1, 0.02, 8, 60).rotateY(PI / 2), new THREE.MeshBasicMaterial({ color: M.white })), true);
  const hold = stage.bead(0.12);
  Object.assign(tags, {
    in: stage.tag('', { cls: 'part', rank: 6, given: true }),
    out: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
    neck: stage.tag('', { cls: 'part', rank: 7, answer: true }),
    wet: stage.tag('droplets form here', { cls: 'part', color: CSS.blue, rank: 5, answer: true }),
    hint: stage.tag('Pull the exit along', { cls: 'hint', rank: 8 }),
  });
  return { stage, fast, energy, V, E, graph, tags, graphs, body, beads, spots, ghost, ring, neck, hold, grip: grip(hold, 0.75), gripV: grip(V.dot, 0.45), offered: true, at: new THREE.Matrix4() };
}

const speed = (v) => `${num(v)} m/s`;
const area = (a) => (a < 0.1 ? `${num(a * 1e4)} cm²` : `${num(a)} m²`);
const perKg = (J) => `${num(J / 1e3)} kJ/kg`;

export default defineScene({
  id: 'nozzle', exam: 'u3', title: 'Nozzle', hint: 'Drag the yellow ring at the exit.', gapLimit: 1e-5, scenarios,
  scene: {
    views: {
      space: { label: 'Shape', dir: [0.3, 0.24, 0.92], at: [-0.1, 0, 0], w: 5, h: 2.6 },
      speed: { label: 'Speed', flat: true, dir: [0, 0, 1], at: [-0.3, 1.95, 0], w: 5.4, h: 3.65 },
      energy: { label: 'Energy', flat: true, dir: [0, 0, 1], at: [-0.3, -2, 0], w: 5.4, h: 3.65 },
    },
    hand: {
      parts: (h) => [{ grip: h.grip, axis: 'x' }, { grip: h.gripV, axis: 'x' }],
      down(s, h) { h.offered = false; s.run.touched = true; },
      move(s, h, x) {
        s.p2 = runOf(s).find('u', min(1, max(0, (x - AT[0]) / (AT[1] - AT[0])))).p;
        s.p2 = clampP2(s);
      },
    },
  },
  sliders: [
    ['p2', 'Pressure at the exit (kPa)', (s) => { const [a, b] = limits(s).map((p) => p / 1e3); return [Number(a.toPrecision(3)), Number(b.toPrecision(3)), b > 500 ? 1 : 0.1]; }, CSS.yellow],
    ['V1', 'Speed in (m/s)', (s) => (s.kind === 'nozzle' ? [5, 120, 1] : [120, 290, 1])],
    ['T1', 'Temperature in (°C)', (s) => (s.fluid === 'steam' ? [220, 600, 1] : [-60, 300, 1]), CSS.red],
    ['p1', 'Pressure in (kPa)', (s) => (s.fluid === 'steam' ? [500, 4000, 10] : s.kind === 'nozzle' ? [200, 1000, 5] : [20, 110, 0.5])],
  ],
  get: (s, key) => (key === 'T1' ? Number((s.T1 - 273.15).toFixed(2)) : key === 'V1' ? s.V1 : Number((s[key] / 1e3).toPrecision(5))),
  set(s, key, value) {
    const share = s.p2 / s.p1;
    s[key] = key === 'T1' ? fromC(value) : key === 'V1' ? value : value * 1e3;
    if (key === 'p1') s.p2 = share * s.p1;
    s.p2 = clampP2(s);
  },
  note: 'Drag the ring at the exit. Drag the empty space to turn the view. The beads have equal mass and keep the true ratio of speeds.',
  pace(s) { s.t = 1; },
  tick(dt, s) {
    s.run.stopAt = null;
    s.run.rate = min(1, s.run.rate);
    if (!s.run.playing) return false;
    s.t += dt * s.run.rate;
    return true;
  },
  sweep(s) { const [lo, hi] = limits(s); return { key: 'p2', lo, hi, log: true }; },
  compute(s) {
    const { flow } = runOf(s);
    const two = flow.at(s.p2);
    const { inlet, throat } = flow;
    const past = throat && s.kind === 'nozzle' && s.p2 < throat.p;
    return {
      mdot: (s.A1 * s.V1) / inlet.v, V2: two.V, T2: two.T, A2: s.A1 * two.area, M2: two.M, x2: two.x, dh: two.h - inlet.h, v2: two.v, sound: two.a, a1: flow.at(s.p1).a,
      neck: past ? s.A1 * throat.area : null, neckP: past ? throat.p : null, neckV: past ? throat.V : null,
    };
  },
  verify(s, c) {
    let of;
    if (s.fluid === 'air') of = (p) => (COLD.R * isentropicT(COLD, s.T1, s.p1, p)) / p;
    else { const one = waterTP(s.T1, s.p1); of = (p) => waterP(p, 's', one.s).v; }
    // The volume bends where steam turns wet, so the sum is cut there.
    const { wet } = runOf(s);
    let edge = null;
    if (wet && s.p2 < wet.p) {
      let [a, b] = [wet.p, s.p1];
      for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (runOf(s).flow.at(m).x != null) a = m; else b = m; }
      edge = a;
    }
    const work = edge ? integrateVdp(of, s.p1, edge, 200) + integrateVdp(of, edge * (1 - 1e-9), s.p2, 200) : integrateVdp(of, s.p1, s.p2, 200);
    return max(abs(sqrt(s.V1 ** 2 - 2 * work) / c.V2 - 1), abs((c.A2 * c.V2) / c.v2 / c.mdot - 1));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, fast, energy, tags, graph } = h;
    const run = runOf(s);
    const { even, find, flow } = run;
    const two = find('p', s.p2);
    const top = max(...even.map((r) => max(r.V, r.a)));
    const [low, high] = [min(...even.map((r) => r.h)) - flow.inlet.h, max(...even.map((r) => r.h)) - flow.inlet.h];
    const kin = (s.V1 * s.V1) / 2;
    const most = max(high, kin, 1);
    fast.fit({ x: [0, 1], y: [0, top * 1.06] });
    energy.fit({ x: [0, 1], y: [low - 0.06 * (most - low), most + 0.1 * (most - low)] });
    const face = fast.face(ctx);
    energy.face(ctx);
    const flat = face.front;
    const look = ctx.controls.target.y;
    for (const [k, on] of [['fast', flat && look > -0.6], ['energy', flat && look < 0.6]]) {
      for (const o of h.graphs[k].parts) o.visible = on;
      if (!on) for (const o of h.graphs[k].tags) stage.show(o, false);
    }
    for (const [o, on] of [[tags.V2, look > 0], [tags.sound, look > 0], [tags.kinetic, look < 0], [tags.fall, look < 0]]) stage.show(o, flat && on);

    // The bore: true areas, on one scale for the whole passage.
    const scale = R / sqrt(run.widest);
    const rad = (r) => scale * sqrt(r.area);
    const u2 = two.u;
    const [cool, hot] = [min(even[0].T, even[240].T), max(even[0].T, even[240].T)];
    const ink = (T) => warmth((T - cool) / (hot - cool || 1));
    const key = [...Object.values(flow.inlet), s.p2, s.kind, ctx.blind].join();
    if (key !== h.key) {
      h.key = key;
      h.body.draw((f) => { const r = find('u', f * u2); return { x: X(f * u2), r: ctx.blind ? scale : rad(r), ink: ink(ctx.blind ? s.T1 : r.T) }; }, WALL);
      h.ghost.forEach((o, k) => updateFatLine(o, Array.from({ length: 241 }, (_, i) => { const r = find('u', u2 + ((1 - u2) * i) / 240); return [X(r.u), (k ? -1 : 1) * rad(r), 0]; }).flat()));
    }
    const { trip } = run;
    // One second of watching carries the fastest gas about six units.
    const pace = (5.5 * s.V1) / (max(...even.map((r) => r.V)) * (AT[1] - AT[0]));
    h.spots.forEach(([y, z, phase], i) => {
      const u = trip.at((phase * trip.time + (s.t || 0) * pace) % trip.time);
      const q = u <= u2 ? even[Math.round(u * 240)] : null;
      const r = q ? rad(q) : 0;
      h.at.makeTranslation(q ? X(u) : 0, q ? r * y : -99, r * z);
      h.beads.setMatrixAt(i, h.at);
    });
    h.beads.instanceMatrix.needsUpdate = true;

    const r2 = rad(two);
    for (const [o, r, x] of [[h.ring, r2, X(u2)], [h.neck, flow.throat ? rad(flow.throat) : 1, 0]]) { o.scale.set(1, r, r); o.position.x = x; }
    h.hold.position.set(X(u2), 0, 0);
    const necked = c.neck !== null;
    const un = necked ? find('p', c.neckP).u : 0;
    h.neck.visible = necked;
    h.neck.position.x = X(un);
    // Labels stand clear of the wall. With a graph over the passage they go under it, and the other way round.
    const [r1, rn] = [scale + WALL, necked ? rad(flow.throat) + WALL : 0];
    const side = !flat || look < 0 ? 1 : -1;
    stage.say(tags.in, `${pressure(s.p1)}, ${celsius(s.T1)}${flat ? '' : `, ${speed(s.V1)}`}`);
    tags.in.position.set(X(0) + (flat ? 1.1 : 1.6), side * (r1 + 0.28), 0);
    stage.say(tags.out, flat ? `${pressure(s.p2)}, ${celsius(c.T2)}` : `${speed(c.V2)}, ${celsius(c.T2)}`);
    tags.out.position.set(min(X(u2) + (s.kind === 'diffuser' ? 0.8 : 0), 3), (flat ? side : -1) * (r2 + WALL + (flat ? 0.62 : 0.45)), 0);
    stage.say(tags.neck, flat ? 'narrowest' : `narrowest: ${speed(c.neckV ?? 0)}, the speed of sound`);
    tags.neck.position.set(X(un), side * (rn + (flat ? 0.24 : 0.7)), 0);
    stage.show(tags.neck, necked);
    const wet = run.wet && run.wet.u < u2 ? run.wet.u : null;
    stage.show(tags.wet, wet !== null && !flat);
    if (wet !== null) tags.wet.position.set(X(wet) - 0.6, -rad(find('u', wet)) - 0.4, 0);
    tags.hint.position.set(min(X(u2), 3.2), -r2 - WALL - 1.05, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !flat);

    if (flat) {
      const u = u2 * 240;
      const vHere = h.V.draw(even.map((r) => [X(r.u), fast.Y(r.V), 0]), u);
      const eHere = h.E.draw(even.map((r) => [X(r.u), energy.Y(r.h - flow.inlet.h), 0]), u);
      h.V.dot.visible = look > -0.6;
      h.E.dot.visible = look < 0.6;
      updateFatLine(graph.sound, even.flatMap((r) => [X(r.u), fast.Y(r.a), 0]));
      updateFatLine(graph.level, even.flatMap((r) => [X(r.u), energy.Y(kin), 0]));
      const buf = graph.kinetic.geometry.attributes.position;
      for (let i = 0; i <= 120; i++) { const r = find('u', (u2 * i) / 120); buf.array.set([X(r.u), energy.Y(r.h - flow.inlet.h), -0.02, X(r.u), energy.Y(kin), -0.02], i * 6); }
      buf.needsUpdate = true;
      const uv = vHere[1] > 3.7 ? -0.4 : 0.36;
      stage.say(tags.V2, speed(c.V2));
      tags.V2.position.set(min(X(u2) - (s.kind === 'nozzle' ? 0.95 : -0.75), 3.2), vHere[1] + (s.kind === 'nozzle' ? 0.2 : uv), 0);
      tags.sound.position.set(X(0.16), fast.Y(even[30].a) + (s.kind === 'nozzle' ? 0.24 : -0.26), 0);
      const roomy = X(u2) > 0;
      const near = roomy ? X(u2) - 1.35 : X(u2) + 1.75;
      const slowing = s.kind === 'diffuser';
      stage.say(tags.kinetic, `speed energy ${perKg((c.V2 * c.V2) / 2)}`);
      tags.kinetic.position.set(near, slowing ? (eHere[1] + energy.Y(kin)) / 2 : energy.Y(kin) + 0.24, 0);
      stage.say(tags.fall, `h ${c.dh < 0 ? 'falls' : 'rises'} ${perKg(abs(c.dh))}`);
      tags.fall.position.set(slowing ? X(u2) + 1.2 : roomy ? X(u2) - 1.55 : X(u2) + 1.4, eHere[1] - (slowing ? 0.42 : 0), 0);
    }
    return [];
  },
  law: () => [String.raw`\dot m=\dfrac{A_1V_1}{v_1}=\dfrac{A_2V_2}{v_2}`, String.raw`h_1+\dfrac{V_1^2}{2}=h_2+\dfrac{V_2^2}{2}`],
  liveRows: (s, c) => term('mass flow', `${num(c.mdot)} kg/s`) + term('temperature out', celsius(c.T2)) + (c.x2 === null ? '' : term('quality out', c.x2.toFixed(3)))
    + term('enthalpy change', perKg(c.dh), CSS.gold) + term('speed energy out', perKg((c.V2 * c.V2) / 2), CSS.teal)
    + (c.neck === null ? '' : term('narrowest area', area(c.neck))) + term('exit area', area(c.A2)) + total('speed out', speed(c.V2)),
  coach(s, c) {
    if (s.kind === 'diffuser') return { title: 'Speed turned back into enthalpy', body: `The air gives up speed, so its enthalpy and temperature rise and its pressure climbs. Slower air needs a wider passage. The engine gets ${pressure(s.p2)} from ${pressure(s.p1)} before the compressor does any work.` };
    if (c.neck !== null) return { title: 'It narrows, then it widens', body: `At first the speed grows faster than the volume, so the passage narrows. Past the speed of sound the gas thins out faster than it speeds up, and the passage has to widen. A nozzle with no flare stops at the narrow place, here at ${pressure(c.neckP)}.` };
    if (s.fluid === 'steam') return { title: 'Read h twice', body: 'For steam the exit speed is two table readings: h going in and h coming out. The drop in enthalpy is the gain in speed energy.' };
    return { title: 'Enthalpy buys speed', body: 'No heat and no work cross the wall, so the energy of the gas stays level. What the enthalpy loses, the speed gains, and the air gets colder. The inlet speed hardly counts, because energy goes with the square.' };
  },
});
