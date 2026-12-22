/**
 * Shows the net work of an ideal gas turbine as ground: pressure ratio along X, turbine inlet
 * temperature away from the viewer, and work per kilogram as the height. The ridge is the pressure
 * ratio that gives the most work at each temperature. From the front the efficiency is drawn as well,
 * and it goes on rising after the work has turned down.
 *
 * All four processes are ideal and c_p varies, from the NASA polynomials. Along the ridge the exhaust
 * is as hot as the air that leaves the compressor, T₄ = T₂. That follows from dh = v dP on both
 * isentropes, and it is how the ridge is found. verify() finds the peak again from three heights, and
 * the two heats and the compressor work by Simpson's rule.
 *
 * The machines are chosen for the lab. None is a named engine.
 */
import { brayton, braytonColdAir, fromC, gas, heatByCp, isentropicT, toC } from '@flux/subjects/thermo';
import { CSS, M, THREE, createStage, fatLine, grip, updateFatLine } from '@flux/shells/scene/stage.js';
import { createLandscape } from '@flux/shells/scene/landscape.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total } from '../scene/lab.js';
import { num } from '../scene/units.js';

const { abs, exp, log, max, min } = Math;
const AIR = gas('air');
const P1 = 1e5;
const scenarios = [
  { id: 'station', short: 'Power station', name: 'A gas turbine on a 15 °C day', T1: fromC(15), rp: 12, T3: fromC(1200), p1: P1 },
  { id: 'hot', short: 'Hot day', name: 'The same turbine on a 38 °C afternoon', T1: fromC(38), rp: 12, T3: fromC(1200), p1: P1 },
  { id: 'cool', short: 'Uncooled blades', name: 'Blades that stand 800 °C', T1: fromC(15), rp: 25, T3: fromC(800), p1: P1 },
  { id: 'core', short: 'High ratio', name: 'A pressure ratio of 38', T1: fromC(15), rp: 38, T3: fromC(1500), p1: P1 },
];
const LIM = { rp: [1, 40], T3: [600, 1600], w: [0, 800], T1: [fromC(-30), fromC(50)] };
const WIN = { x: [-4.2, 4.2], y: [-1.7, 3], z: [2.8, -2.8] };
const BAR = { y: -3.1, x: -4.2, per: 8.4 / 1.8e6 };
const N = 90;

/** The settings, held inside the picture and the air data. */
function held(s) {
  const T1 = min(max(s.T1, 230), 330);
  return { T1, p1: s.p1 || P1, rp: min(max(s.rp, 1.2), 40), T3: min(max(s.T3, 850), 1900) };
}
const cycle = (T1, rp, T3) => brayton(AIR, { T1, p1: P1, rp, T3 });
/** Net work with the turbine at T3, in J/kg. Nothing to give where the compressor alone gets that hot. */
function work(T1, rp, T3) {
  if (rp < 1.0001) return 0;
  const b = cycle(T1, rp, T3);
  return b.wnet;
}
/** The pressure ratio with the most work: the exhaust is then as hot as the compressed air. */
function bestRatio(T1, T3) {
  let [lo, hi] = [1.01, 60];
  const T2 = (r) => isentropicT(AIR, T1, P1, P1 * r);
  for (let i = 0; i < 40; i++) { const r = (lo + hi) / 2; if (isentropicT(AIR, T3, P1 * r, P1) > T2(r)) lo = r; else hi = r; }
  return (lo + hi) / 2;
}

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'pressure ratio', n: 5, at: WIN.x },
    y: { name: 'net work', unit: 'kJ/kg', n: 5, at: WIN.y },
    z: { name: 'turbine inlet', unit: '°C', n: 5, at: WIN.z },
  });
  win.fit({ x: LIM.rp, y: LIM.w, z: LIM.T3 }, true);
  const line = (n, color, width, opacity = 1, answer = true) => {
    const o = stage.add(fatLine(new Array(n * 3).fill(0), { color, width, opacity }), answer);
    Object.assign(o, { renderOrder: 6 }).material.depthTest = false;
    return o;
  };
  const bead = (color, r, answer = true) => { const o = stage.bead(r, color, answer); o.renderOrder = 7; Object.assign(o.material, { depthTest: false, transparent: true }); return o; };
  const block = (color, opacity = 0.75) => stage.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 0.13).translate(0.5, 0, 0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity })), true);
  const dot = bead(M.yellow, 0.14);
  return {
    stage, win, dot,
    land: createLandscape(stage, win, { nx: 52, nz: 26, color: M.gold, answer: true }),
    slice: line(N, M.yellow, 4),
    ridge: line(28, 0xf2ede8, 2.4, 0.8),
    eta: line(N, M.teal, 3.4),
    post: line(2, M.yellow, 2.4, 0.7),
    top: bead(0xf2ede8, 0.09),
    etaDot: bead(M.teal, 0.1),
    grip: grip(dot, 0.6),
    mark: bead(M.yellow, 0.1, false),
    bars: { comp: block(0x8d8f93), net: block(M.yellow), out: block(M.red, 0.6), net2: block(M.yellow) },
    percent: [20, 40, 60].map((v) => stage.tag(`${v}%`, { cls: 'tick', color: CSS.teal, rank: 3, x: WIN.x[1] + 0.35, z: WIN.z[1] })),
    tags: {
      live: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
      best: stage.tag('', { cls: 'part', rank: 6, answer: true }),
      eta: stage.tag('', { cls: 'part', color: CSS.teal, rank: 8, answer: true }),
      comp: stage.tag('', { cls: 'part', dx: 0.5, rank: 6, answer: true }),
      net: stage.tag('', { cls: 'part', dx: 0.5, color: CSS.yellow, rank: 7, answer: true }),
      net2: stage.tag('', { cls: 'part', dx: 0.5, color: CSS.yellow, rank: 7, answer: true }),
      out: stage.tag('', { cls: 'part', dx: 0.5, color: CSS.red, rank: 6, answer: true }),
      setup: stage.tag('', { cls: 'part', color: CSS.yellow, rank: 9, given: true }),
      hint: stage.tag('Drag the yellow dot', { cls: 'hint', rank: 8 }),
    },
    offered: true,
    key: '',
  };
}
const perKg = (J) => `${num(J / 1e3)} kJ/kg`;
const degrees = (T) => `${num(toC(T), 4)} °C`;

export default defineScene({
  id: 'brayton', exam: 'u4', title: 'Gas turbine', hint: 'Drag the yellow dot over the ground.', gapLimit: 1e-3, scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [0.5, 0.46, 0.8], at: [0.1, 0.1, 0], w: 6.4, h: 4.9 },
      curve: { label: 'Efficiency', flat: true, dir: [0, 0, 1], at: [0.05, -0.45, 0], w: 5.7, h: 4.35 },
      map: { label: 'Map', flat: true, dir: [0, 1, 0.001], at: [-0.3, 0, 0.25], w: 5.6, h: 3.9 },
    },
    hand: {
      parts: (h) => [{ grip: h.grip, axis: h.front ? 'x' : 'xz' }],
      down(s, h) { h.offered = false; s.run.touched = true; },
      move(s, h, at) {
        s.rp = min(40, max(2, h.win.inv('x', typeof at === 'object' ? at.x : at)));
        if (typeof at === 'object') s.T3 = fromC(min(LIM.T3[1], max(LIM.T3[0], h.win.inv('z', at.z))));
      },
    },
  },
  sliders: [
    ['rp', 'Pressure ratio', [2, 40, 0.5], CSS.yellow],
    ['T3', 'Turbine inlet (°C)', [600, 1600, 10], CSS.yellow],
    ['T1', 'Air coming in (°C)', [-30, 50, 1], CSS.blue],
  ],
  get: (s, key) => (key === 'rp' ? Number(s.rp.toFixed(2)) : Number(toC(s[key]).toFixed(1))),
  set(s, key, value) { s[key] = key === 'rp' ? value : fromC(value); },
  note: 'Drag the yellow dot. Drag the empty space to turn the view.',
  moves: false,
  pace(s) { s.t = 1; s.run.playing = false; },
  tick: () => false,
  sweep: () => ({ key: 'rp', lo: 2, hi: 40 }),
  compute(s) {
    const { T1, rp, T3, p1 } = held(s);
    const b = brayton(AIR, { T1, p1, rp, T3 });
    const k = AIR.gamma(T1);
    const best = bestRatio(T1, T3);
    return { T1, T2: b.T2, T3, T4: b.T4, rp, etaB: b.eta, wB: b.wnet, wt: b.wt, wc: b.wc, qin: b.qin, qout: b.qout, bwr: b.bwr, k, cold: braytonColdAir(rp, k), carnot: 1 - T1 / T3, best, wBest: work(T1, best, T3) };
  },
  verify(s, c) {
    // The compressor's work is ∫ v dP along its isentrope.
    const n = 60;
    const f = (u) => { const r = exp(u); return AIR.R * isentropicT(AIR, c.T1, P1, P1 * r); };
    const d = log(c.rp) / n;
    let sum = f(0) + f(log(c.rp));
    for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * f(i * d);
    // The top of a parabola through three heights near the best ratio.
    const e = 0.03;
    const [a, b, g] = [-e, 0, e].map((x) => work(c.T1, c.best * exp(x), c.T3));
    const off = (e * (a - g)) / (2 * (a - 2 * b + g));
    return max(abs((sum * d) / 3 / c.wc - 1), abs(heatByCp(AIR, c.T2, c.T3, 80) / c.qin - 1), abs(heatByCp(AIR, c.T1, c.T4, 80) / c.qout - 1), abs(c.wt - c.wc - (c.qin - c.qout)) / c.qin, abs(off));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags, bars } = h;
    const face = win.face(ctx);
    h.front = face.front;
    const { X, Y, Z } = win;
    const at = (rp, T3, w, up = 0.03) => [X(rp), Y(w / 1e3) + up, Z(toC(T3))];
    h.land.draw(String(c.T1), (rp, t) => work(c.T1, rp, fromC(t)) / 1e3, [100, 200, 300, 400, 500, 600, 700], face.moved);
    h.land.skin.material.opacity = face.front ? 0.08 : face.above ? 0.16 : 0.3;
    h.land.lines.material.opacity = face.front ? 0 : 0.5;
    const rps = Array.from({ length: N }, (_, i) => 1 + (39 * i) / (N - 1));
    updateFatLine(h.slice, rps.flatMap((r) => at(r, c.T3, work(c.T1, r, c.T3))));
    if (h.key !== String(c.T1) || face.moved) {
      h.key = String(c.T1);
      updateFatLine(h.ridge, Array.from({ length: 28 }, (_, i) => fromC(600 + (1000 * i) / 27)).flatMap((T) => { const r = min(40, bestRatio(c.T1, T)); return at(r, T, work(c.T1, r, T)); }));
    }
    h.ridge.visible = !face.front;
    h.eta.visible = h.etaDot.visible = face.front;
    const share = (r) => (r < 1.01 ? 0 : cycle(c.T1, r, c.T3).eta);
    // One scale for both: 10 kJ/kg on the left stands beside 1% on the right.
    if (face.front) updateFatLine(h.eta, rps.flatMap((r) => at(r, c.T3, share(r) * 1e6)));
    h.etaDot.position.set(...at(c.rp, c.T3, c.etaB * 1e6));
    for (const [i, o] of h.percent.entries()) { o.position.y = Y(200 * (i + 1)); stage.show(o, face.front); }
    const D = at(c.rp, c.T3, c.wB);
    h.dot.position.set(...D);
    // In practice the ground is hidden, and the setting the problem gives stays on the floor.
    h.mark.visible = !!ctx.blind;
    h.mark.position.set(D[0], win.at.y[0], D[2]);
    stage.say(tags.setup, `ratio ${num(c.rp)}, ${degrees(c.T3)}`);
    tags.setup.position.set(D[0], win.at.y[0] + 0.4, D[2]);
    stage.show(tags.setup, !!ctx.blind);
    updateFatLine(h.post, [D[0], WIN.y[0], D[2], ...(face.front ? [D[0], max(D[1], h.etaDot.position.y), D[2]] : D)]);
    h.top.position.set(...at(c.best, c.T3, c.wBest));
    stage.say(tags.live, perKg(c.wB));
    // The two dots can sit on top of each other. The efficiency's label then goes up to the left and the work's down to the right.
    const near = face.front && abs(D[1] - h.etaDot.position.y) < 0.75;
    const under = c.etaB * 1e6 > c.wB || near;
    tags.live.position.set(D[0] + (near ? 0.95 : 0), D[1] + (face.above ? 0 : face.front && under ? -0.42 : 0.45), D[2] - (face.above ? 0.42 : 0));
    stage.say(tags.eta, `efficiency ${num(100 * c.etaB)}%`);
    tags.eta.position.set(max(-3, D[0] - (near ? 1 : 0)), h.etaDot.position.y + (under ? 0.42 : -0.42), D[2]);
    stage.show(tags.eta, face.front);
    stage.say(tags.best, `most work: ratio ${num(c.best)}`);
    const B = h.top.position;
    tags.best.position.set(B.x + (face.above ? 1.3 : 0.2), B.y + (face.above ? 0 : face.front ? -0.36 : 0.45), B.z + (face.above ? 0.3 : 0));
    stage.show(tags.best, abs(c.rp / c.best - 1) > 0.06);

    // Two bars to one scale: what the turbine makes, and what the fuel gives.
    const bar = (parts, y) => {
      let x = BAR.x;
      for (const [o, tag, text, J] of parts) {
        const w = J * BAR.per;
        o.visible = face.front;
        o.scale.x = max(1e-3, w);
        o.position.set(x, y, 0);
        stage.say(tag, `${text} ${num(J / 1e3)}`);
        // The first name stands over its part, and the second after the end of the bar.
        tag.position.set(...(x === BAR.x ? [x, y + 0.26, 0] : [x + w + 0.15, y, 0]));
        stage.show(tag, face.front);
        x += w;
      }
    };
    bar([[bars.net, tags.net, 'net work', c.wB], [bars.comp, tags.comp, 'compressor takes', c.wc]], BAR.y);
    bar([[bars.net2, tags.net2, 'net work', c.wB], [bars.out, tags.out, 'exhaust carries off', c.qout]], BAR.y - 0.72);
    tags.hint.position.set(D[0], D[1] - (face.above ? 0 : 0.6), D[2] + (face.above ? 0.6 : 0));
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law: () => [String.raw`q_{in}=h_3-h_2,\quad q_{out}=h_4-h_1`, String.raw`w_{net}=q_{in}-q_{out},\quad\eta=\dfrac{w_{net}}{q_{in}}`],
  liveRows: (s, c) => term('leaves the compressor', degrees(c.T2)) + term('leaves the turbine', degrees(c.T4)) + term('turbine work', perKg(c.wt)) + term('compressor takes', perKg(c.wc))
    + term('net work', perKg(c.wB), CSS.yellow) + term('heat in', perKg(c.qin), CSS.red) + term('with constant c<sub>p</sub>', `${num(100 * c.cold)}%`) + total('efficiency', `${num(100 * c.etaB)}%`),
  coach(s, c) {
    if (c.rp > c.best * 1.12) return { title: 'Past the ridge', body: `More pressure would still raise the efficiency, and it now lowers the work. The compressor takes ${num(100 * c.bwr)}% of what the turbine makes. For this blade temperature the most work comes at a ratio of ${num(c.best)}, where the exhaust is as hot as the compressed air.` };
    if (c.T1 > fromC(30)) return { title: 'Hot air costs more to squeeze', body: `The compressor's work grows with the inlet temperature, and the turbine's does not. Each kilogram gives ${perKg(c.wB)}. Hot air is thinner too, so fewer kilograms go through. Demand peaks on hot afternoons, and that is when a gas turbine gives least.` };
    return { title: 'Two different peaks', body: `Hotter blades raise the work a lot and the efficiency hardly at all. Pressure ratio raises the efficiency all the way, and the work only up to the ridge at ${num(c.best)}. Aircraft engines and power stations pick different places on this ground for that reason.` };
  },
});
