/**
 * Fatigue: a steel bar with an edge crack, loaded and let go again and again, under the crack's depth against cycles.
 * Below it lies the face the bar breaks along, marked at equal numbers of cycles.
 *
 * Shows that a crack creeps for most of a part's life and then races, so the time to find it is short. The learner
 * drags the cycles along and sets the smallest crack an inspector can see. The life is checked by integrating the
 * growth law, and the depth by taking it in short steps (packages/subjects/src/matsci/fatigue.js).
 */
import { PART, cyclesTo, depthBySteps, parisClosed, parisNumeric } from '@flux/subjects/matsci/fatigue.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { ladder } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { createFace, ink } from '../scene/section.js';
import { fig } from '../ui/format.js';

const { PI, abs, max, min, round, sin, sqrt } = Math;
const scenarios = [
  { id: 'fifth', short: '100 MPa', name: '100 MPa, a 1 mm crack', ds: 100, a0mm: 1, u: 0.9, see: 5 },
  { id: 'double', short: '200 MPa', name: '200 MPa, the same crack', ds: 200, a0mm: 1, u: 0.9, see: 5 },
  { id: 'low', short: '50 MPa', name: '50 MPa, a 0.5 mm crack', ds: 50, a0mm: 0.5, u: 0.9, see: 5 },
  { id: 'high', short: '300 MPa', name: '300 MPa, a 2 mm crack', ds: 300, a0mm: 2, u: 0.8, see: 3 },
];
const X = [-2.6, 3.15];
const BAR = [-1.62, -0.72];
const CUT = { x: X, y: [-3.3, -2.28], nx: 420, ny: 74 };
const MID = (BAR[0] + BAR[1]) / 2;
const [MARKS, FLAPS] = [20, 30];
const [SLOW, MARK, ROUGH, WHOLE] = [ink(M.gold, 0x1a1208, 0.45), ink(M.gold, 0x000000, 0.86), ink(M.white, 0x15161a, 0.3), ink(M.white, 0x15161a, 0.72)];
const count = (n) => (n >= 1e6 ? `${fig(n / 1e6)} million` : n >= 1e4 ? `${fig(n / 1e3)} thousand` : fig(round(n)));

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: 'thousand cycles', unit: '', times: 1e-3, at: X }, y: { name: 'crack depth', unit: 'mm', at: [0.72, 3.1], n: 4 } });
  const line = (o) => createLines(stage, { most: 420, ...o });
  const tag = (text, more) => stage.tag(text, { cls: 'part', ...more });
  const [dot, tip] = [stage.bead(0.13, M.yellow), stage.bead(0.11, M.yellow)];
  const bar = stage.add(new THREE.Mesh(new THREE.PlaneGeometry(X[1] - X[0], BAR[1] - BAR[0]), new THREE.MeshBasicMaterial({ color: 0x4d5a63 })));
  bar.position.set((X[0] + X[1]) / 2, MID, 0);
  const wedge = stage.add(new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), new THREE.MeshBasicMaterial({ color: 0x0b0c0f, side: THREE.DoubleSide })), true);
  wedge.frustumCulled = false;
  const arrows = [1, -1].map((d) => stage.add(new THREE.ArrowHelper(new THREE.Vector3(0, d, 0), new THREE.Vector3(0.9, d > 0 ? BAR[1] + 0.03 : BAR[0] - 0.03, 0.1), 0.3, M.white, 0.12, 0.1)));
  return {
    stage, map, dot, tip, wedge, arrows, pick: grip(dot, 0.42), hold: grip(tip, 0.42), face: createFace(stage, CUT),
    whole: line({ color: M.yellow, width: 1.8, opacity: 0.42, answer: true }), past: line({ color: M.yellow, width: 4, opacity: 1, answer: true }), levels: line({ color: M.red, width: 1.5, opacity: 0.7, answer: true }),
    seen: line({ color: M.green, width: 1.8, opacity: 0.9, answer: true }), span: line({ color: M.green, width: 5, opacity: 0.9, answer: true }), start: line({ color: M.white, width: 3, opacity: 0.9 }),
    tags: {
      now: tag('', { cls: 'part live', rank: 9, answer: true, color: CSS.yellow }), ac: tag('', { rank: 7, answer: true, color: CSS.red }), see: tag('', { rank: 6, answer: true, color: CSS.green }),
      a: tag('', { rank: 8, answer: true, color: CSS.yellow }), pull: tag('', { rank: 7, given: true }), face: tag('', { rank: 5, answer: true }), last: tag('', { rank: 4, answer: true }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'paris', exam: 'u4', title: 'Fatigue', hint: 'Drag the yellow bead along the cycles and watch the crack. Then set the smallest crack an inspector can see.', gapLimit: 1e-4, scenarios,
  scene: {
    views: { bar: { label: 'Bar', flat: true, dir: [0, 0, 1], at: [0, -0.08, 0], w: 3.62, h: 3.72 } },
    hand: {
      parts: (h) => [{ grip: h.pick, axis: 'x' }, { grip: h.hold, axis: 'x', tip: true }],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, at, part) {
        const { N } = parisClosed(s);
        const n = part.tip ? cyclesTo(s, ((at - X[0]) / (X[1] - X[0])) * h.deep) : h.map.inv('x', at);
        s.u = min(1, max(0, n / N));
      },
    },
  },
  sliders: [
    ['ds', 'Pull in each cycle, from 0 to (MPa)', [50, 300, 5]],
    ['a0mm', 'Crack depth at the start (mm)', [0.5, 5, 0.1]],
    ['see', 'Smallest crack an inspector sees (mm)', [1, 10, 0.5], CSS.green],
  ],
  set(s, key, v) {
    s[key] = v;
    s.run.playing = false;
  },
  note: 'The growth constants are round ones for steel: C = 10⁻¹¹ m per cycle and m = 3, with K in MPa√m, and a toughness of 60. The crack opens and shuts 30 times as you watch. Each time stands for thousands. Real steels have a threshold below which cracks stop, which this model leaves out.',
  // Play runs the cycles until the bar breaks.
  ...mover('u', { from: 0, to: 1, watch: 11 }),
  sweep: () => ({ key: 'u', lo: 0, hi: 1 }),
  compute(s) {
    const { aAt, ...p } = parisClosed(s);
    const n = s.u * p.N;
    const a = min(p.ac, aAt(n));
    const { C, m, Y } = PART;
    const dK = Y * s.ds * sqrt(PI * a);
    const first = cyclesTo(s, s.see);
    return { ...p, n, a, dK, rate: C * dK ** m, left: p.N - n, first, window: p.N - first, broken: s.u >= 1 - 1e-9, late: a * 1000 >= s.see };
  },
  verify(s, c) {
    const half = min(s.u, 0.98);
    const depth = parisClosed(s).aAt(half * c.N);
    return max(abs(parisNumeric(s) - c.N) / c.N, abs(depthBySteps(s, half * c.N) - depth) / depth);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, map, tags } = h;
    const deep = ladder(1080 * c.ac);
    const long = ladder(1.02 * c.N);
    const fresh = h.was !== s.scenarioId;
    h.was = s.scenarioId;
    h.deep = deep;
    map.fit({ x: [0, long], y: [0, deep] }, fresh);
    const { still } = map.face(ctx);
    const P = (n, a, z = 0.08) => [map.X(n), map.Y(a), z];
    const { aAt } = parisClosed(s);
    // Points close up toward the end, where the curve is steep.
    const curve = (to, z) => Array.from({ length: 141 }, (_, i) => { const n = to * (1 - (1 - i / 140) ** 2); return P(n, 1000 * min(c.ac, aAt(n)), z); });
    const key = `${s.ds},${s.a0mm}`;
    if (h.key !== key || !still || !h.done) { h.whole.draw(curve(c.N)); h.key = key; h.done = still; }
    h.past.draw(curve(c.n, 0.1));
    const dash = (y, to, z) => Array.from({ length: 24 }, (_, i) => [P((to * i) / 24, y, z), P((to * (i + 0.55)) / 24, y, z)]);
    h.levels.draw(...dash(1000 * c.ac, long, 0.04));
    h.seen.draw(...(c.window > 0 ? [[P(c.first, 0, 0.12), P(c.first, max(s.see, s.a0mm), 0.12)]] : []));
    h.span.draw(...(c.window > 0 ? [[P(c.first, 0, 0.12), P(c.N, 0, 0.12)]] : []));
    h.dot.position.set(...P(c.n, 1000 * c.a, 0.3));

    // The bar from the side. It is cut from the left, and the crack opens with each pull.
    const across = (mm) => X[0] + (mm / deep) * (X[1] - X[0]);
    const flap = c.broken ? 1 : 0.5 - 0.5 * sin(2 * PI * FLAPS * s.u + PI / 2);
    const end = across(c.broken ? deep : 1000 * c.a);
    const open = c.broken ? 0.2 : 0.04 + 0.15 * flap * min(1, 0.35 + c.a / c.ac);
    const q = h.wedge.geometry.attributes.position;
    q.array.set([X[0], MID + open, 0.1, X[0], MID - open, 0.1, end, MID, 0.1]);
    q.needsUpdate = true;
    h.tip.position.set(across(1000 * c.a), MID, 0.25);
    for (const o of h.arrows) o.setLength(c.broken ? 0.13 : 0.13 + 0.24 * flap, 0.11, 0.1);
    h.start.draw(...(ctx.blind ? [[[X[0], MID, 0.2], [across(s.a0mm), MID, 0.2]]] : []));
    h.pick.visible = h.hold.visible = !ctx.blind;

    // The face it breaks along: a mark for each twentieth of the life, then the part torn at the end.
    if (!ctx.blind) {
      const done = 1000 * c.a;
      const marks = Array.from({ length: MARKS }, (_, i) => 1000 * min(c.ac, aAt((i / MARKS) * c.N)));
      const per = deep / CUT.nx;
      h.face.paint(`${key},${deep},${done.toFixed(2)},${c.broken}`, (k) => {
        const [i, j] = [k % CUT.nx, Math.floor(k / CUT.nx)];
        const v = (j / (CUT.ny - 1)) * 2 - 1;
        const x = (i + 0.5) * per * (1 + 0.05 * v * v);
        if (x > done) return c.broken ? ROUGH.map((w) => w - 34 * abs(sin(i * 12.9898 + j * 78.233) * 43758.5453 % 1)) : WHOLE;
        return marks.some((m) => abs(x - m) < 0.75 * per) ? MARK : SLOW;
      });
    }
    const put = (t, words, x, y, on = true) => { stage.say(t, words); t.position.set(x, y, 0.4); stage.show(t, on); };
    const [Xd, Yd] = h.dot.position.toArray();
    put(tags.now, c.broken ? `broke at ${count(c.N)}` : `${count(c.n)} cycles`, max(-1.7, Xd - 0.95), min(2.75, Yd + 0.3));
    put(tags.ac, `runs at ${fig(1000 * c.ac)} mm`, -1.6, map.Y(1000 * c.ac) - 0.18);
    put(tags.see, `time to find it: ${count(c.window)}`, -1.05, 1.62, c.window > 0);
    put(tags.a, c.broken ? 'broken' : `${fig(1000 * c.a)} mm`, min(2.6, max(-2.1, across(1000 * c.a) + 0.1)), MID - 0.3);
    put(tags.pull, `0 to ${fig(s.ds)} MPa`, 2.1, BAR[1] + 0.2);
    put(tags.face, `a mark each ${count(c.N / MARKS)} cycles`, -1.1, CUT.y[1] + 0.2);
    put(tags.last, 'torn at the end', 2.3, CUT.y[1] + 0.2, c.broken && c.ac * 1000 < 0.93 * deep);
    put(tags.hint, 'Drag the yellow bead', 1.75, MID, h.offered && !ctx.blind);
    return [];
  },
  law: () => [String.raw`\frac{da}{dN}=C(\Delta K)^m`, String.raw`\Delta K=1.12\,\Delta\sigma\sqrt{\pi\textcolor{#f4d345}{a}}`],
  liveRows(s, c) {
    return total('whole life', `${count(c.N)} cycles`) + term('cycles so far', count(c.n), CSS.yellow) + term('crack depth', `${fig(1000 * c.a)} mm`, CSS.yellow) + term('runs at a depth of', `${fig(1000 * c.ac)} mm`, CSS.red)
      + term('ΔK now', `${fig(c.dK)} MPa√m`) + term('growth in one cycle', `${fig(1e9 * c.rate)} nm`) + term('time to find it', `${count(c.window)} cycles`, CSS.green);
  },
  coach(s, c) {
    if (c.broken) return { title: 'It breaks in one pull', body: `At ${fig(1000 * c.ac)} mm the largest K reached the toughness, and the rest tore at once. The marks lie close together where the crack was slow and far apart where it was fast. An investigator reads a broken part this way.` };
    if (!c.late) return { title: 'Growing, and out of sight', body: `The crack is ${fig(1000 * c.a)} mm deep and an inspector sees ${fig(s.see)} mm. It will show after ${count(c.first)} cycles, ${fig(100 * c.first / c.N)}% of the life. Until then every inspection finds nothing.` };
    if (c.left / c.N > 0.12) return { title: 'It can be found now', body: `From here to the break there are ${count(c.left)} cycles. Inspect at least twice in the ${count(c.window)} that the crack can be seen, so one miss is not the end.` };
    return { title: 'It races', body: `A longer crack has a larger ΔK, so each cycle moves it further: ${fig(1e9 * c.rate)} nm now, against ${fig(1e9 * c.rate0)} nm at the start. Only ${count(c.left)} cycles are left.` };
  },
});
