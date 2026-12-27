/**
 * Chains: a box of tangled polymer chains and a plastic strip with a weight on it, under the plastic's stiffness against
 * temperature. Then a window, and how far its glass sinks in a year.
 *
 * Shows that a plastic has no sharp melting point: it goes soft over a few tens of degrees, sooner when its chains are
 * short. Glass does the same, hundreds of degrees higher, so a window at room temperature does not flow. The averages
 * are checked by summing the chain lengths, the strip by its energy, and the pane by adding up slices
 * (packages/subjects/src/matsci/polymer.js and glass.js).
 */
import { SODA, paneClosed, paneNumeric, sunkAfter, thicker } from '@flux/subjects/matsci/glass.js';
import { PS, chainsClosed, chainsNumeric, droop, loadOf, modulus } from '@flux/subjects/matsci/polymer.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { fig, ten } from '../ui/format.js';

const { PI, abs, cos, exp, log10, max, min, round, sin } = Math;
/** `T` is where the lab rests when nothing moves, and `goal` is where Play stops. */
const scenarios = [
  { id: 'long', short: 'Long chains', name: 'Polystyrene, 1000 units a chain', mat: 'ps', lx: 3, T: 110, goal: 125 },
  { id: 'mid', short: 'Medium', name: 'Polystyrene, 100 units a chain', mat: 'ps', lx: 2, T: 95, goal: 125 },
  { id: 'short', short: 'Short chains', name: 'Polystyrene, 10 units a chain', mat: 'ps', lx: 1, T: 20, goal: 60 },
  { id: 'room', short: 'Window, 20 °C', name: 'A window at room temperature', mat: 'glass', lx: 3, T: 20, goal: 20 },
  { id: 'anneal', short: '500 °C', name: 'A window near its transition', mat: 'glass', lx: 3, T: 500, goal: 500 },
  { id: 'soft', short: '570 °C', name: 'A window just above it', mat: 'glass', lx: 3, T: 570, goal: 570 },
];
const X = [-2.55, 3.15];
const BOX = { x: [-2.95, 0.35], y: [-3.28, -0.82] };
const ARM = { x: 0.98, y: -1.05, L: 2.05 };
const PANE = { x: [-2.35, -0.25], y: [-3.15, -0.9] };
const SIDE = 1.9;
const top = (s) => (s.mat === 'ps' ? 160 : 700);
const least = (s) => (s.mat === 'ps' ? 0 : 20);
const AGE = log10(1.38e10);

/** One long path that wanders round the box. Cutting it makes the chains, so shorter chains are the same picture with more cuts. */
const STEPS = 900;
const PER = 4; // repeat units in each drawn step
const PATH = (() => {
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const [w, h] = [BOX.x[1] - BOX.x[0] - 0.24, BOX.y[1] - BOX.y[0] - 0.24];
  let [x, y, a] = [w / 2, h / 2, 0.4];
  return Array.from({ length: STEPS + 1 }, () => {
    a += 1.5 * (rnd() - 0.5);
    let [u, v] = [x + 0.085 * cos(a), y + 0.085 * sin(a)];
    if (u < 0 || u > w) { a = PI - a; u = min(w, max(0, u)); }
    if (v < 0 || v > h) { a = -a; v = min(h, max(0, v)); }
    [x, y] = [u, v];
    return { x: BOX.x[0] + 0.12 + x, y: BOX.y[0] + 0.12 + y, cut: rnd(), p: 2 * PI * rnd(), w: 0.35 + 0.5 * rnd() };
  });
})();

const span = (ly) => (ly > 4 ? `${ten(ly)} years` : ly > 0 ? `${fig(10 ** ly)} years` : ly > -2.6 ? `${fig(365.25 * 10 ** ly)} days` : ly > -3.95 ? `${fig(8766 * 10 ** ly)} hours` : `${fig(525960 * 10 ** ly)} minutes`);
const stiff = (E) => (E >= 1e9 ? `${fig(E / 1e9)} GPa` : E >= 1e6 ? `${fig(E / 1e6)} MPa` : `${fig(E / 1e3)} kPa`);
const length = (m) => (m >= 0.01 ? `${fig(100 * m)} cm` : m >= 1e-4 ? `${fig(1000 * m)} mm` : m >= 1e-9 ? `${fig(1e6 * m)} µm` : 'less than an atom');

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: 'temperature', unit: '°C', at: X }, y: { name: 'stiffness', unit: '', at: [0.72, 3.1], bare: true } });
  const line = (o) => createLines(stage, { most: 260, ...o });
  const tag = (text, more) => stage.tag(text, { cls: 'part', ...more });
  const dot = stage.bead(0.13, M.yellow);
  const plate = (color, answer = true) => stage.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color, transparent: true })), answer);
  const wedge = stage.add(new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3)), new THREE.MeshBasicMaterial({ color: M.blue, side: THREE.DoubleSide })), true);
  wedge.frustumCulled = false;
  const weight = stage.add(new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), new THREE.MeshBasicMaterial({ color: 0xc9c3bd })), true);
  return {
    stage, map, dot, pick: grip(dot, 0.42), glass: plate(M.blue), wedge, weight,
    curve: line({ color: M.gold, width: 3.2, opacity: 1, answer: true }), turn: line({ color: M.red, width: 1.6, opacity: 0.75, answer: true }), age: line({ color: M.white, width: 1.5, opacity: 0.6, answer: true }),
    rim: line({ color: M.white, width: 1.8, opacity: 0.55 }), chains: line({ color: M.blue, width: 1.9, opacity: 0.62, most: STEPS + 10, answer: true }), one: line({ color: M.yellow, width: 3, opacity: 1, most: STEPS + 10, answer: true }),
    ends: line({ color: M.red, width: 4, opacity: 1, most: 2 * STEPS, answer: true }), strip: line({ color: M.gold, width: 7, opacity: 1, answer: true }), clamp: line({ color: M.white, width: 6, opacity: 0.7 }), level: line({ color: M.white, width: 1.3, opacity: 0.35 }),
    marks: Array.from({ length: 4 }, () => stage.tag('', { cls: 'tick', rank: 3 })),
    tags: {
      now: tag('', { cls: 'part live', rank: 9, answer: true, color: CSS.yellow }), Tg: tag('', { rank: 7, answer: true, color: CSS.red }), age: tag('age of the universe', { rank: 6, answer: true }),
      left: tag('', { rank: 6, given: true }), right: tag('', { rank: 7, answer: true }), low: tag('', { rank: 5, answer: true }), hint: stage.tag('', { cls: 'hint', rank: 4 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'chains', exam: 'u5', title: 'Chains', hint: 'Drag the yellow bead to warm the plastic and watch the strip. Then change how long the chains are.', gapLimit: 1e-2, scenarios,
  scene: {
    views: { box: { label: 'Box', flat: true, dir: [0, 0, 1], at: [0, -0.08, 0], w: 3.62, h: 3.72 } },
    hand: {
      parts: (h) => [{ grip: h.pick, axis: 'x' }],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, at) { s.T = round(min(top(s), max(least(s), h.map.inv('x', at)))); },
    },
  },
  sliders: [
    ['T', 'Temperature (°C)', (s) => [least(s), top(s), 1], CSS.yellow],
    ['lx', 'Units in a chain, on average', [1, 4, 0.01], CSS.red, 1],
  ],
  hidden: (s, key) => key === 'lx' && s.mat !== 'ps',
  set(s, key, v) {
    s[key] = v;
    s.run.playing = false;
  },
  note: 'Each drawn step of a chain stands for 4 units, and red marks a chain’s end. The strip is 100 mm long and 3 mm thick, with 10 g on its tip. The stiffness of the rubber and of the melt are model values. Glass far below 550 °C is taken from the line measured above it, so its times are only sizes.',
  ...mover('T', { from: least, to: (s) => s.goal, watch: 9 }),
  sweep: (s) => ({ key: 'T', lo: least(s), hi: top(s) }),
  compute(s) {
    const chain = chainsClosed(s);
    const E = modulus(s.T, chain);
    const bent = droop(loadOf(E));
    return { ...chain, E, sag: 1000 * 0.1 * bent.sag, bent, ...paneClosed({ TC: s.T }), sunk: sunkAfter(s.T), soft: s.mat === 'ps' ? s.T > chain.Tg : s.T > SODA.Ta };
  },
  verify(s, c) {
    if (s.mat === 'glass') return abs(paneNumeric({ TC: s.T }) - c.lt) / max(1, abs(c.lt));
    const sums = chainsNumeric(s);
    const k = loadOf(c.E);
    return max(abs(sums.Mn - c.Mn) / c.Mn, abs(sums.Mw - c.Mw) / c.Mw, abs(c.bent.m0 ** 2 / (2 * k * sin(c.bent.tip)) - 1));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, map, tags } = h;
    const ps = s.mat === 'ps';
    if (h.mat !== s.mat) {
      map.label({ y: ps ? { name: 'stiffness' } : { name: 'years to sink 0.1 mm' } });
      map.fit({ x: [0, top(s)], y: ps ? [2.4, 10.4] : [-8, 54] }, true);
      h.mat = s.mat;
    }
    map.face(ctx);
    const P = (T, v, z = 0.08) => [map.X(T), map.Y(v), z];
    const put = (t, words, x, y, on = true) => { stage.say(t, words); t.position.set(x, y, 0.4); stage.show(t, on); };
    const marks = ps ? [[3, '1 kPa'], [6, '1 MPa'], [9, '1 GPa']] : [[0, '1'], [20, '10²⁰'], [40, '10⁴⁰']];
    h.marks.forEach((t, i) => put(t, marks[i]?.[1] ?? '', X[0] - 0.36, marks[i] ? map.Y(marks[i][0]) : 0, !!marks[i]));

    const at = ps ? (T) => log10(modulus(T, c)) : (T) => paneClosed({ TC: T }).ly;
    h.curve.draw(Array.from({ length: 141 }, (_, i) => { const T = least(s) + ((top(s) - least(s)) * i) / 140; return P(T, at(T)); }));
    const Tg = ps ? c.Tg : SODA.Ta;
    const dash = (a, b) => Array.from({ length: 22 }, (_, i) => [0, 0.55].map((d) => a.map((v, k) => v + ((b[k] - v) * (i + d)) / 22)));
    h.turn.draw(...dash([map.X(Tg), map.at.y[0], 0.05], [map.X(Tg), map.at.y[1], 0.05]));
    h.age.draw(...(ps ? [] : dash([X[0], map.Y(AGE), 0.05], [X[1], map.Y(AGE), 0.05])));
    h.dot.position.set(...P(s.T, at(s.T), 0.3));
    h.pick.visible = !ctx.blind;

    const [, Yd] = h.dot.position.toArray();
    const Xd = map.X(s.T);
    const heat = 1 / (1 + exp(-(s.T - Tg) / (ps ? 6 : 14)));
    h.strip.o.visible = h.weight.visible = h.chains.o.visible = h.one.o.visible = h.ends.o.visible = ps && !ctx.blind;
    h.clamp.o.visible = h.level.o.visible = ps;
    h.glass.visible = h.wedge.visible = !ps && !ctx.blind;
    if (ps) {
      h.rim.draw([[BOX.x[0], BOX.y[0]], [BOX.x[1], BOX.y[0]], [BOX.x[1], BOX.y[1]], [BOX.x[0], BOX.y[1]], [BOX.x[0], BOX.y[0]]]);
      // Frozen chains only tremble. Once they are free each part swings widely.
      const far = 0.012 + 0.012 * (s.T / 100) + 0.07 * heat;
      const Q = PATH.map((q, i) => [q.x + far * sin(q.p + q.w * s.T), q.y + far * sin(1.7 * q.p + 0.8 * q.w * s.T), 0.05 + (i % 3) * 0.01]);
      const gone = 1 - c.p ** PER;
      const chains = [[Q[0]]];
      for (let i = 1; i <= STEPS; i++) {
        const [a, b] = [Q[i - 1], Q[i]];
        if (PATH[i].cut < gone) { const cut = (f) => a.map((v, k) => v + (b[k] - v) * f); chains.at(-1).push(cut(0.28)); chains.push([cut(0.72)]); }
        chains.at(-1).push(b);
      }
      // The chain through the middle of the path is picked out.
      let n = 0;
      const pick = chains.findIndex((l) => (n += l.length) > STEPS / 2);
      h.chains.draw(...chains.filter((_, i) => i !== pick));
      h.one.draw(chains[pick].map(([x, y]) => [x, y, 0.15]));
      h.ends.draw(...chains.flatMap((l) => [l[0], l.at(-1)].map(([x, y]) => [[x - 0.014, y, 0.18], [x + 0.014, y, 0.18]])));
      h.clamp.draw([[ARM.x, ARM.y - 0.2, 0.1], [ARM.x, ARM.y + 0.2, 0.1]]);
      h.level.draw(...dash([ARM.x, ARM.y, 0.02], [ARM.x + ARM.L, ARM.y, 0.02]));
      const bent = c.bent.pts.filter((_, i) => i % 5 === 0).map(([x, y]) => [ARM.x + ARM.L * x, ARM.y - ARM.L * y, 0.12]);
      h.strip.draw(bent);
      h.weight.position.set(bent.at(-1)[0], bent.at(-1)[1] - 0.17, 0.2);
    } else {
      const [x0, x1, y0, y1] = [...PANE.x, ...PANE.y];
      h.rim.draw([[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], [[SIDE - 0.75, y0], [SIDE + 0.75, y0]]);
      const drop = min(0.8, c.sunk);
      const tall = (y1 - y0) * (1 - drop);
      const color = new THREE.Color(M.blue).multiplyScalar(0.55).lerp(new THREE.Color(0xff9a4a), min(1, max(0, (s.T - 420) / 260)));
      h.glass.position.set((x0 + x1) / 2, y0 + tall / 2, 0.02);
      h.glass.scale.set(x1 - x0 - 0.05, tall, 1);
      h.glass.material.color.copy(color);
      h.glass.material.opacity = 0.6;
      const w = (z) => 0.09 * (1 + min(5, thicker(s.T, z)));
      const [a, b] = [w(0), w(1)];
      const q = h.wedge.geometry.attributes.position;
      q.array.set([SIDE - a, y0 + tall, 0.1, SIDE + a, y0 + tall, 0.1, SIDE + b, y0, 0.1, SIDE - a, y0 + tall, 0.1, SIDE + b, y0, 0.1, SIDE - b, y0, 0.1]);
      q.needsUpdate = true;
      h.wedge.material.color.copy(color);
    }
    const flip = Xd > 1.2;
    put(tags.now, ps ? stiff(c.E) : span(c.ly), flip ? Xd - 0.78 : Xd + 0.8, min(2.85, Yd + 0.26));
    put(tags.Tg, ps ? `Tg = ${fig(c.Tg)} °C` : 'glass transition', map.X(Tg) + (map.X(Tg) > 1.6 ? -0.85 : 0.75), ps ? 2.9 : 2.35);
    put(tags.age, 'age of the universe', -1.35, map.Y(AGE) + 0.17, !ps);
    put(tags.left, ps ? 'chains, closer up' : 'the window', ps ? -1.3 : -1.3, ps ? BOX.y[1] + 0.2 : PANE.y[1] + 0.2);
    put(tags.right, ps ? `tip drops ${fig(c.sag)} mm` : 'from the side', ps ? 2.1 : SIDE, ps ? ARM.y + 0.4 : PANE.y[1] + 0.2);
    put(tags.low, ps ? (c.soft ? (c.entangled ? 'a rubber' : 'it runs') : 'a hard glass') : 'after a year', ps ? 2.45 : 0.75, ps ? -3.2 : -2);
    put(tags.hint, 'Drag the yellow bead', min(1.9, max(-1.4, Xd)), Yd > 1.7 ? Yd - 0.55 : Yd + 0.75, h.offered && !ctx.blind);
    return [];
  },
  law: (s) => (s.mat === 'glass'
    ? [String.raw`\eta=\eta_0\,e^{Q/R\textcolor{#f4d345}{T}}`, String.raw`t=\frac{6\eta\,\Delta}{\rho gH^2}`]
    : [String.raw`\bar M_n=\frac{m_0}{1-p}`, String.raw`\textcolor{#fc6255}{T_g}=T_{g,\infty}-\frac{K}{\bar M_n}`]),
  liveRows(s, c) {
    if (s.mat === 'glass') return total('time to sink 0.1 mm', span(c.ly)) + term('temperature', `${fig(s.T)} °C`, CSS.yellow) + term('viscosity', `${ten(c.le)} Pa·s`) + term('sinks in a year', c.sunk > 0.5 ? 'all the way' : length(c.sunk));
    return total('stiffness now', stiff(c.E)) + term('temperature', `${fig(s.T)} °C`, CSS.yellow) + term('softens near', `${fig(c.Tg)} °C`, CSS.red) + term('units in a chain', fig(c.DP)) + term('average mass, by count', `${fig(c.Mn / 1000)} kg/mol`)
      + term('average mass, by weight', `${fig(c.Mw / 1000)} kg/mol`) + term('strip’s tip drops', `${fig(c.sag)} mm`);
  },
  coach(s, c) {
    if (s.mat === 'glass') {
      if (c.ly > 4) return { title: 'It does not flow', body: `The pane needs about ${ten(c.ly)} years to sink by 0.1 mm. Old panes are thick at one edge because they were made that way, and someone set the thick edge down.` };
      if (s.T < SODA.Ta) return { title: 'Slow, but it moves', body: `In ${span(c.ly)} the pane sinks by the thickness of a hair. Makers hold glass near this heat so that its inner stresses fade while it keeps its shape.` };
      return { title: 'It slumps', body: `0.1 mm takes ${span(c.ly)}. The bottom carries the most weight, so it spreads the most. Nothing melted. The same glass grew runnier.` };
    }
    if (!c.soft) return { title: 'Frozen in place', body: `The chains tremble but cannot pass each other. The strip is stiff at ${stiff(c.E)}. ${c.DP < 300 ? 'Chain ends leave loose room around them, and there are many here, so it will soften early.' : 'Its atoms are as disordered as a liquid’s, so there is nothing to melt.'}` };
    if (c.entangled) return { title: 'A rubber', body: `Parts of each chain swing freely now, but the chains are knotted round each other. The tangles hold the strip together at ${stiff(c.E)}.` };
    return { title: 'It runs', body: 'The chains are too short to tangle. Once they can slide, nothing holds them, and the plastic flows like syrup.' };
  },
});
