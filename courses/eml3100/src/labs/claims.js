/**
 * Shows what the second law allows. The graph is the efficiency, or the COP, against the temperature
 * of the hot side. The curve is Carnot's limit for the cold side now set. A claim is a dot that can be
 * dragged anywhere: under the curve it can be built, on it nothing is wasted, and over it nobody can.
 * Beside the graph is the machine between its two sides. Its streams of heat and work are as wide as
 * their energy, so a claim that breaks the first law has streams that do not meet.
 *
 * The verdict comes twice, from the Clausius sum and from the efficiency. The stations' measured
 * efficiencies are in Wikipedia's "Endoreversible thermodynamics", read 22 December 2026. The
 * inventor's and the brochure's numbers are made up for the lab.
 */
import { carnotEfficiency, classifyByLimit, classifyClaim, copHeatPump, copRefrigerator, fromC, toC } from '@flux/subjects/thermo';
import { CSS, M, THREE, createStage, fatLine, grip, updateFatLine } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total } from '../scene/lab.js';
import { num } from '../scene/units.js';

const { abs, max, min } = Math;
const KJ = 1e3;
/** Heats and work are in kJ here, because the sliders and the claims are. */
const scenarios = [
  { id: 'inventor', short: 'Inventor', name: 'An engine that runs on hot springs', kind: 'engine', TH: fromC(95), TL: fromC(15), QH: 500, QL: 350, W: 150, tied: true },
  { id: 'coal', short: 'Coal', name: 'West Thurrock, a coal station', kind: 'engine', TH: fromC(565), TL: fromC(25), QH: 1000, QL: 640, W: 360, tied: true },
  { id: 'nuclear', short: 'Nuclear', name: 'A CANDU nuclear station', kind: 'engine', TH: fromC(300), TL: fromC(25), QH: 1000, QL: 700, W: 300, tied: true },
  { id: 'geothermal', short: 'Geothermal', name: 'Larderello, a geothermal station', kind: 'engine', TH: fromC(250), TL: fromC(80), QH: 1000, QL: 840, W: 160, tied: true },
  { id: 'fridge', short: 'Fridge', name: 'A refrigerator that sips power', kind: 'refrigerator', TH: fromC(30), TL: fromC(3), QH: 1000, QL: 900, W: 100, tied: true },
  { id: 'heatpump', short: 'Heater', name: 'A space heater with a COP of 12', kind: 'heatpump', TH: fromC(21), TL: fromC(-10), QH: 12, QL: 11, W: 1, tied: true },
  { id: 'books', short: 'Bad sums', name: 'A claim whose energy does not add up', kind: 'engine', TH: fromC(400), TL: fromC(20), QH: 500, QL: 300, W: 260, tied: false },
];
const engine = (s) => s.kind === 'engine';
const heats = { engine: 'QH', refrigerator: 'QL', heatpump: 'QH' };
/** What the score divides: work by heat for an engine, heat by work for the others. */
const score = (s) => (engine(s) ? s.W / s.QH : s[heats[s.kind]] / s.W);
const limitAt = (s, TH, TL = s.TL) => (s.kind === 'engine' ? carnotEfficiency(TL, TH) : s.kind === 'heatpump' ? copHeatPump(TL, TH) : copRefrigerator(TL, TH));
const MOST = { engine: 0.97, refrigerator: 24, heatpump: 24 };

/** Give the claim a new score and keep the energy balance. A dot dropped next to the line lands on it. */
function claim(s, e) {
  const limit = limitAt(s, s.TH);
  let v = min(MOST[s.kind], max(engine(s) ? 0.01 : 1.05, e));
  if (abs(v / limit - 1) < 0.012) v = limit;
  if (engine(s)) Object.assign(s, { W: v * s.QH, QL: (1 - v) * s.QH });
  else if (s.kind === 'heatpump') Object.assign(s, { W: s.QH / v, QL: s.QH - s.QH / v });
  else Object.assign(s, { W: s.QL / v, QH: s.QL + s.QL / v });
  s.tied = true;
}
const balance = (s) => { if (s.tied) { if (s.kind === 'refrigerator') s.QH = s.QL + s.W; else s.QL = max(0.001 * s.QH, s.QH - s.W); } };

const N = 140;
/** Where the machine stands, how wide all of its energy is drawn, and the two sides it works between. */
const MACHINE = { x: 2.15, wide: 1.25, hot: 2.0, cold: -2.35, body: 0.24, bend: 0.22, end: 4.75 };

/** The machine with its streams. The work leaves at the right for an engine, and comes in there for the others. */
function createMachine(stage) {
  const { x, wide, hot, cold, body, bend, end } = MACHINE;
  const flat = (color, opacity, answer = false, z = 0) => {
    const o = stage.add(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false })), answer);
    o.position.z = z;
    return o;
  };
  const shape = (o, pts) => { o.geometry.dispose(); o.geometry = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), 24); };
  const box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  for (const [y, color] of [[hot, M.red], [cold - 0.42, M.blue]]) shape(flat(color, 0.55), box(x - 0.25, x + wide + 0.25, y, y + 0.42));
  const [QH, QL, W] = [M.red, M.blue, M.teal].map((color) => flat(color, 0.6, true));
  const marks = [0, 1, 2].map(() => flat(0x0b0c0f, 0.55, true, 0.02));
  const frame = flat(0x4b4a4c, 1, false, 0.03);
  shape(frame, box(x - 0.18, x + wide + 0.18, -body, body));
  /** An arrowhead inside a stream, `w` wide, pointing along (dx, dy). */
  const head = (o, at, w, [dx, dy]) => {
    const a = 0.3 * w;
    const d = min(0.24, 0.6 * w);
    const put = (along, across) => [at[0] + along * dx - across * dy, at[1] + along * dy + across * dx];
    shape(o, [put(d / 2, 0), put(-d / 2, a), put(-d / 4, 0), put(-d / 2, -a)]);
  };
  return {
    draw({ hot: wH, cold: wC, work: wW, out }) {
      shape(QH, box(x, x + max(wH, 0.01), body, hot));
      shape(QL, box(x, x + max(wC, 0.01), cold, -body));
      // Work goes round a quarter turn, from the right part of the machine to the side.
      const [inner, outer] = [bend, bend + max(wW, 0.01)];
      const cx = x + wC + wW + bend;
      const arc = (r, back) => Array.from({ length: 25 }, (_, i) => { const a = Math.PI * (1 + (back ? 24 - i : i) / 48); return [cx + r * Math.cos(a), -body + r * Math.sin(a)]; });
      shape(W, [...arc(outer), [end, -body - outer], [end, -body - inner], ...arc(inner, true)]);
      const down = out ? -1 : 1;
      head(marks[0], [x + wH / 2, 1.1], wH, [0, down]);
      head(marks[1], [x + wC / 2, -1.75], wC, [0, down]);
      head(marks[2], [end - 0.35, -body - bend - wW / 2], wW, [out ? 1 : -1, 0]);
    },
  };
}

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, { x: { name: 'hot side', unit: '°C', n: 4, at: [-4.25, 1.05] }, y: { name: 'efficiency', unit: '%', times: 100, n: 5, at: [-2.4, 2.5] } });
  const line = (n, color, width, answer) => stage.add(fatLine(new Array(n * 3).fill(0), { color, width }), answer);
  const zone = new THREE.BufferGeometry();
  zone.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
  zone.setIndex(Array.from({ length: N - 1 }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat());
  const over = stage.add(new THREE.Mesh(zone, new THREE.MeshBasicMaterial({ color: M.red, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false })), true);
  over.frustumCulled = false;
  const dot = stage.bead(0.13);
  Object.assign(dot.material, { depthTest: false, transparent: true });
  dot.renderOrder = 7;
  return {
    stage, win, dot, over,
    limit: line(N, M.teal, 3.6, true),
    drop: line(2, M.yellow, 1.8, true),
    mark: line(2, M.red, 1.8, false),
    grip: grip(dot, 0.55),
    machine: createMachine(stage),
    tags: {
      verdict: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
      limit: stage.tag('', { cls: 'part', color: CSS.teal, rank: 6, answer: true }),
      never: stage.tag('cannot exist', { cls: 'part', color: CSS.red, rank: 3, answer: true }),
      can: stage.tag('can be built', { cls: 'part', rank: 3, answer: true }),
      hot: stage.tag('', { cls: 'part', rank: 9, given: true }),
      cold: stage.tag('', { cls: 'part', rank: 9, given: true }),
      machine: stage.tag('', { cls: 'part', rank: 8, given: true }),
      QH: stage.tag('', { cls: 'part', color: CSS.red, rank: 5, answer: true }),
      W: stage.tag('', { cls: 'part', color: CSS.teal, rank: 5, answer: true }),
      QL: stage.tag('', { cls: 'part', color: CSS.blue, rank: 5, answer: true }),
      gap: stage.tag('', { cls: 'part', color: CSS.red, rank: 7, answer: true }),
      hint: stage.tag('Drag the claim', { cls: 'hint', rank: 8 }),
    },
    offered: true,
    kind: '',
  };
}
/** The graph's edges. A COP runs off to the top as the two temperatures meet. */
function frameOf(s) {
  if (engine(s)) return { x: [toC(s.TL), toC(s.TH) > 700 ? 1000 : 700], y: [0, 1] };
  return { x: [toC(s.TL), toC(s.TL) + 60], y: [0, 25] };
}
const deg = (T) => `${String(Number(toC(T).toFixed(1))).replace('-', '−')} °C`;
const say = (c) => (abs(c.balance) > 1e-6 * c.QH ? 'the energy does not add up' : { impossible: 'impossible', reversible: 'reversible: nothing wasted', irreversible: 'possible' }[c.verdict]);
const percent = (s, v) => (engine(s) ? `${num(100 * v)}%` : num(v));

export default defineScene({
  id: 'claims', exam: 'u4', title: 'Possible or not', hint: 'Drag the claim across the line.', gapLimit: 1e-9, scenarios,
  scene: {
    views: { graph: { label: 'Claim and machine', flat: true, dir: [0, 0, 1], at: [0.05, -0.1, 0], w: 5.6, h: 4.05 } },
    hand: {
      parts: (h) => [{ grip: h.grip, axis: 'xy' }],
      down(s, h) { h.offered = false; s.run.touched = true; },
      move(s, h, at) {
        const { x, y } = h.win.goal;
        s.TH = fromC(min(x[1], max(toC(s.TL) + (engine(s) ? 10 : 4), h.win.inv('x', at.x))));
        claim(s, min(y[1], h.win.inv('y', at.y)));
      },
    },
  },
  sliders: [
    ['W', 'Work (kJ)', (s) => (s.kind === 'heatpump' ? [0.4, 8, 0.05] : engine(s) ? [5, s.QH, 5] : [20, 600, 5]), CSS.teal],
    ['QL', 'Heat to the cold side (kJ)', [10, 1000, 5], CSS.blue],
    ['TH', 'Hot side (°C)', (s) => (engine(s) ? [40, 700, 1] : [5, 60, 1]), CSS.red],
    ['TL', 'Cold side (°C)', (s) => (engine(s) ? [0, 95, 1] : [-30, 20, 1]), CSS.blue],
  ],
  hidden: (s, key) => key === 'QL' && s.tied,
  get: (s, key) => (key[0] === 'T' ? Number(toC(s[key]).toFixed(1)) : Number(s[key].toPrecision(5))),
  set(s, key, value) {
    if (key[0] === 'T') {
      s[key] = fromC(value);
      if (key === 'TL') s.TL = min(s.TL, s.TH - 4);
      else s.TH = max(s.TH, s.TL + 4);
    } else s[key] = value;
    balance(s);
  },
  note: 'Drag the yellow dot. Near the line it settles on it.',
  moves: false,
  pace(s) { s.t = 1; s.run.playing = false; },
  tick: () => false,
  sweep: (s) => ({ key: 'TH', lo: s.TL + 15, hi: s.TL + (engine(s) ? 600 : 55) }),
  compute(s) {
    const [QH, QL, W] = [max(s.QH, 1e-3) * KJ, max(s.QL, 1e-4) * KJ, max(s.W, 1e-4) * KJ];
    const TH = max(s.TH, s.TL + 1);
    const r = classifyClaim({ kind: s.kind, TH, TL: s.TL, QH, QL, W, tol: 1e-7 });
    return { kind: s.kind, TH, TL: s.TL, QH, QL, W, eta: W / QH, copR: QL / W, copHP: QH / W, carnot: r.carnotEta, carnotCopR: r.carnotCopR, carnotCopHP: r.carnotCopHP, clausius: r.clausius, balance: QH - QL - W, verdict: r.verdict, limit: limitAt(s, TH), score: score(s), most: engine(s) ? r.carnotEta * QH : (s.kind === 'heatpump' ? QH / r.carnotCopHP : QL / r.carnotCopR) };
  },
  verify(s, c) {
    const { TH, TL, QH, QL, W } = c;
    // The score alone, against the limit: the same verdict without the Clausius sum.
    const other = classifyByLimit({ kind: s.kind, TH, TL, QH, QL, W, tol: 1e-7 });
    const byHand = engine(s) ? QH / TH - QL / TL : QL / TL - QH / TH;
    return (other === c.verdict ? 0 : 1) + abs(c.clausius - byHand) / max(abs(byHand), 1);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    if (h.kind !== s.kind) {
      const now = h.kind === '';
      h.kind = s.kind;
      win.label({ y: engine(s) ? { name: 'efficiency', unit: '%', times: 100 } : { name: 'COP', unit: '', times: 1 } });
      win.fit(frameOf(s), true);
      h.fresh = now;
    }
    win.fit(frameOf(s));
    win.face(ctx);
    const { X, Y } = win;
    const { x: [x0, x1], y: [, top] } = win.goal;
    const z = h.over.geometry.attributes.position;
    // A COP's limit comes down into the picture where the two temperatures are far enough apart.
    const from = engine(s) ? x0 + 0.05 : x0 + s.TL / (s.kind === 'heatpump' ? top - 1 : top);
    const curve = Array.from({ length: N }, (_, i) => { const t = from + ((x1 - from) * i ** 1.6) / (N - 1) ** 1.6; return [X(t), Y(min(top, limitAt(s, fromC(t), s.TL))), 0]; });
    updateFatLine(h.limit, curve.flat());
    curve.forEach(([x, y], i) => { z.setXYZ(2 * i, x, y, -0.01); z.setXYZ(2 * i + 1, x, win.at.y[1], -0.01); });
    z.needsUpdate = true;

    const bad = c.verdict === 'impossible';
    const D = [min(win.at.x[1], X(toC(c.TH))), Y(min(top, c.score)), 0];
    h.dot.position.set(...D);
    h.dot.material.color.set(bad ? M.red : M.yellow);
    const L = Y(min(top, c.limit));
    updateFatLine(h.drop, [...D, D[0], L, 0]);
    stage.say(tags.verdict, say(c));
    tags.verdict.element.style.color = bad ? CSS.red : CSS.yellow;
    const up = D[1] >= L;
    const wide = tags.verdict.element.offsetWidth / 90;
    const inside = (x, w) => min(win.at.x[1] - w * 0.3, max(win.at.x[0] + w * 0.62, x));
    tags.verdict.position.set(inside(D[0], wide), D[1] + (up ? 0.4 : -0.4), 0);
    stage.say(tags.limit, `limit ${percent(s, c.limit)}`);
    // The limit's name goes to the side where the curve turns away from it.
    tags.limit.position.set(inside(D[0] + (up === engine(s) ? 0.8 : -0.8), 1.2), L + (up ? -0.32 : 0.32), 0);
    stage.show(tags.limit, c.verdict !== 'reversible');
    tags.never.position.set(...(engine(s) ? [-2.9, win.at.y[1] - 0.35, 0] : [-0.1, win.at.y[1] - 0.4, 0]));
    tags.can.position.set(...(engine(s) ? [0.05, win.at.y[0] + 0.35, 0] : [-3.05, win.at.y[0] + 0.35, 0]));

    // In practice the claim is hidden, and the two temperatures the problem gives stay.
    h.mark.visible = !!ctx.blind;
    updateFatLine(h.mark, [D[0], win.at.y[0], 0, D[0], win.at.y[1], 0]);

    // The machine. Each stream is as wide as its energy. Out of step, the streams do not meet.
    const heatIn = engine(s) ? c.QH : c.W + c.QL;
    const heatOut = engine(s) ? c.W + c.QL : c.QH;
    const per = MACHINE.wide / max(heatIn, heatOut);
    h.machine.draw({ hot: c.QH * per, cold: c.QL * per, work: c.W * per, out: engine(s) });
    const small = ctx.free.right - ctx.free.left < 500;
    const kJ = (word, J) => `${small ? '' : `${word} `}${num(J / KJ)}${small ? '' : ' kJ'}`;
    const side = MACHINE.x + MACHINE.wide + (small ? 0.95 : 0.98);
    stage.say(tags.hot, deg(c.TH));
    stage.say(tags.cold, deg(c.TL));
    tags.hot.position.set(MACHINE.x + MACHINE.wide / 2, MACHINE.hot + 0.21, 0);
    tags.cold.position.set(MACHINE.x + MACHINE.wide / 2, MACHINE.cold - 0.21, 0);
    tags.machine.position.set(MACHINE.x + MACHINE.wide / 2, 0, 0);
    stage.say(tags.machine, { engine: 'engine', refrigerator: 'fridge', heatpump: 'heat pump' }[s.kind]);
    stage.say(tags.QH, kJ('heat', c.QH));
    stage.say(tags.W, kJ('work', c.W));
    stage.say(tags.QL, kJ('heat', c.QL));
    tags.QH.position.set(side, 1.25, 0);
    tags.W.position.set(side + 0.25, 0.12, 0);
    tags.QL.position.set(side, -1.85, 0);
    const off = c.balance / KJ;
    stage.show(tags.gap, abs(c.balance) > 1e-6 * c.QH);
    const lost = (off > 0) === engine(s);
    stage.say(tags.gap, small ? `${lost ? '−' : '+'}${num(abs(off))}` : `${num(abs(off))} kJ ${lost ? 'lost' : 'extra'}`);
    tags.gap.position.set(side + 0.1, 0.66, 0);
    tags.hint.position.set(inside(D[0], 1.4), D[1] + (up ? 0.95 : -0.95), 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law: (s) => [String.raw`Q_H=Q_L+W`, engine(s) ? String.raw`\frac{Q_H}{T_H}-\frac{Q_L}{T_L}\le0` : String.raw`\frac{Q_L}{T_L}-\frac{Q_H}{T_H}\le0`],
  liveRows(s, c) {
    const sum = c.clausius / (engine(s) ? c.QH : c.W);
    const off = abs(c.balance) > 1e-6 * c.QH;
    return term('energy in less energy out', off ? `${num((engine(s) ? 1 : -1) * c.balance / KJ)} kJ` : '0', off ? CSS.red : '')
      + term('heat over temperature, summed', `${abs(sum) < 1e-9 ? '0' : num(c.clausius)} J/K`, sum > 1e-9 ? CSS.red : '')
      + term(engine(s) ? 'claimed efficiency' : 'claimed COP', percent(s, c.score), CSS.yellow) + term('Carnot limit', percent(s, c.limit), CSS.teal) + total('verdict', off ? 'impossible' : c.verdict);
  },
  coach(s, c) {
    if (abs(c.balance) > 1e-6 * c.QH) return { title: 'Check the sums first', body: `${num(c.QH / KJ)} kJ goes in, and ${num((c.QL + c.W) / KJ)} kJ is said to come out. The first law fails, so the second need not be asked. Drag the dot and the balance is put right.` };
    const paid = engine(s) ? `${num(c.most / KJ)} kJ of work` : `${num(c.most / KJ)} kJ to run it`;
    if (c.verdict === 'impossible') return { title: 'Over the line', body: `The energy adds up, and the claim still fails. Between these two temperatures the ${engine(s) ? 'most anyone can get is' : 'least anyone can pay is'} ${paid}. No better material or design changes that. Only the temperatures do.` };
    if (c.verdict === 'reversible') return { title: 'On the line', body: 'No friction, and no heat crossing a gap in temperature. Such a machine would run infinitely slowly. It is a mark to measure real ones against.' };
    return { title: 'Allowed, and how good is it?', body: `It reaches ${num((100 * c.score) / c.limit)}% of Carnot's limit. ${engine(s) ? 'Real stations reach about a half to two thirds' : 'Real machines reach a third or less'}, because heat needs a difference in temperature to flow at all.` };
  },
});
