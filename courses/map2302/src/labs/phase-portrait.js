/** Shows a linear system as a flow: eigenvectors are the straight tracks, eigenvalues the rates along
 * them. The matrix exponential gives every motion; verify() steps the system by RK4 and checks each
 * eigenvector against the matrix. */
import { flow2, portrait2 } from '@flux/subjects/math/linear-system2.js';
import { integrate } from '@flux/subjects/math/ode.js';
import { defineScene, term, total } from '../scene/lab.js';
import { CSS, M, createStage, fatLine, updateFatLine } from '../scene/stage.js';
import { clock, holdStart, runOn } from '../scene/clock.js';
import { createRun } from '../scene/window.js';
import { PLANE_VIEWS, createPlane, spread } from '../scene/plane.js';
import { signed } from '../scene/phase.js';
import { niceStep } from '../scene/run.js';

const { abs, hypot, max, min, round, sqrt } = Math;
const DEG = 180 / Math.PI;
/** The robot's fall: gravity over its effective height, a chosen 0.61 m. */
const FALL = 16;
const plain = { about: 'matrix', x0: 1, y0: 1, t: 1, t0: 0, long: 5, box: [2, 2] };
const tanks = { about: 'tanks', A: [-0.05, 0, 0.05, -0.1], x0: 20, y0: 0, t: 14, t0: 0, long: 60, box: [[0, 24], [0, 24]] };
const robot = { about: 'robot', x0: 0.05, y0: 0, t: 0.5, t0: 0, long: 2, box: [0.16, 0.7] };
const scenarios = [
  { id: 'tanks', short: 'Two tanks', name: 'Two rinse tanks as one system', ...tanks },
  { id: 'robot', short: 'Robot, no motor', name: 'A balancing robot with its motor off', ...robot, A: [0, 1, FALL, 0], long: 1 },
  { id: 'held', short: 'Robot, held up', name: 'The robot with its motor on', ...robot, A: [0, 1, FALL - 41, -6] },
  { id: 'spiral', short: 'Any matrix', name: 'Any matrix you like', ...plain, A: [-0.3, -2, 2, -0.3], x0: 1.5, y0: 0, long: 8 },
  { id: 'defective', short: 'One track', name: 'A double root with one eigenvector', ...plain, A: [-1, 1, 0, -1], x0: 0, y0: 1 },
  { id: 'scalar', name: 'A double root with every direction an eigenvector', ...plain, A: [-1, 0, 0, -1], x0: 0, y0: 1 },
  { id: 'sink', name: 'Two decaying tracks', ...plain, A: [-1, 1, 0, -2] },
  { id: 'saddle', name: 'One growing track and one decaying', ...plain, A: [1, 0, 0, -1], long: 3 },
  { id: 'shear', name: 'Both eigenvalues zero', ...plain, A: [0, 1, 0, 0], x0: 0, y0: 1, long: 4, box: [4, 2] },
];
const time = clock({ end: (s) => s.long, watch: 9 });
const NAMES = {
  matrix: { x: { name: 'x', unit: '', times: 1 }, y: { name: 'y', unit: '', times: 1 }, z: { unit: 's' } },
  tanks: { x: { name: 'first tank', unit: 'kg', times: 1 }, y: { name: 'second tank', unit: 'kg', times: 1 }, z: { unit: 'min' } },
  robot: { x: { name: 'lean', unit: '°', times: DEG }, y: { name: 'lean rate', unit: '°/s', times: DEG }, z: { unit: 's' } },
};

/** Each real eigenvalue with a unit eigenvector, larger root first. A multiple of I has no special direction. */
export function eigenlines(A) {
  const [a, b, c, d] = A;
  const { disc, type } = portrait2(A);
  const tiny = 1e-9 * max(1, ...A.map(abs));
  if (type.includes('spiral') || type === 'centre' || (abs(b) < tiny && abs(c) < tiny && abs(a - d) < tiny)) return [];
  const root = sqrt(max(0, disc));
  return (root < 1e-7 ? [(a + d) / 2] : [(a + d + root) / 2, (a + d - root) / 2]).map((r) => {
    const [p, q] = [[b, r - a], [r - d, c]].sort((u, v) => hypot(...v) - hypot(...u))[0];
    const size = hypot(p, q);
    return { r, v: [p / size, q / size] };
  });
}
const boxOf = (s) => s.box.map((b) => (Array.isArray(b) ? b : [-b, b]));
const field = (s) => ([x, y]) => [s.A[0] * x + s.A[1] * y, s.A[2] * x + s.A[3] * y];

function build(ctx) {
  const stage = createStage(ctx);
  const plane = createPlane(stage, { x: { name: 'x' }, y: { name: 'y' } });
  const track = () => stage.add(fatLine([0, 0, 0, 0, 0, 0], { color: M.green, width: 2.6, opacity: 0.9 }), true);
  return {
    stage, plane, tracks: [track(), track()],
    run: createRun(stage),
    shadow: stage.strand(240, () => 0.62, { width: 2.4 }),
    second: { past: stage.strand(240, () => 1, { width: 3, color: M.gold }), ahead: stage.strand(240, () => 0.34, { width: 2, color: M.gold }) },
    tags: {
      now: stage.tag('', { color: CSS.yellow, rank: 8, answer: true }),
      tracks: [stage.tag('', { rank: 7, answer: true }), stage.tag('', { rank: 6, answer: true })],
      second: stage.tag('tank 2', { color: CSS.gold, cls: 'part', rank: 5, answer: true }),
    },
    hint: stage.tag('Drag the start', { cls: 'hint', rank: 9 }),
    offered: true,
  };
}

export default defineScene({
  id: 'phase-portrait', exam: 'u4', title: 'Phase portrait', hint: 'Drag the start. In the flat portrait, press anywhere.', gapLimit: 1e-6, scenarios,
  scene: {
    views: PLANE_VIEWS,
    hand: {
      parts: (h) => h.plane.parts(h),
      down(s, h) {
        h.offered = false;
        holdStart(s);
      },
      move(s, h, p) {
        const [bx, by] = boxOf(s);
        const pin = (v, [lo, hi]) => { const u = niceStep((hi - lo) / 120); return Number((round(min(max(v, lo), hi) / u) * u).toPrecision(6)) + 0; };
        Object.assign(s, { x0: pin(h.plane.win.inv('x', p.x), bx), y0: pin(h.plane.win.inv('y', p.y), by), t: 0 });
      },
      up: runOn,
    },
  },
  sliders: [
    ['V1', 'Tank 1 (L)', [20, 300, 5]],
    ['V2', 'Tank 2 (L)', [20, 300, 5], CSS.gold],
    ['p', 'Push per lean p (1/s²)', [0, 60, 1], CSS.blue],
    ['d', 'Push per lean rate d (1/s)', [0, 16, 0.5], CSS.green],
    ...['a', 'b', 'c', 'd4'].map((k, i) => [k, `Matrix: ${['top left', 'top right', 'bottom left', 'bottom right'][i]}`, [-3, 3, 0.1]]),
  ],
  get: (s, key) => ({ V1: -5 / s.A[0], V2: -5 / s.A[3], p: FALL - s.A[2], d: -s.A[3], a: s.A[0], b: s.A[1], c: s.A[2], d4: s.A[3] })[key] + 0,
  set(s, key, v) {
    if (key === 'V1') { s.A[0] = -5 / v; s.A[2] = 5 / v; }
    if (key === 'V2') s.A[3] = -5 / v;
    if (key === 'p') s.A[2] = FALL - v;
    if (key === 'd') s.A[3] = -v;
    const i = ['a', 'b', 'c', 'd4'].indexOf(key);
    if (i >= 0) s.A[i] = v;
  },
  hidden: (s, key) => ({ V1: 'tanks', V2: 'tanks', p: 'robot', d: 'robot' })[key] !== (s.about === 'matrix' ? undefined : s.about),
  note: 'Green tracks lead in. Red tracks lead out. The blue dots all start at once.',
  ...time,
  compute(s) {
    const [x, y] = flow2(s.A, [s.x0, s.y0], s.t);
    return { t: s.t, x, y, ...portrait2(s.A) };
  },
  verify(s, c) {
    const end = integrate((_, z) => field(s)(z), 0, [s.x0, s.y0], s.t, 4096).end;
    const size = max(hypot(s.x0, s.y0), hypot(c.x, c.y), 1e-9);
    let gap = max(abs(end[0] - c.x), abs(end[1] - c.y)) / size;
    for (const { r, v } of eigenlines(s.A)) { const [p, q] = field(s)(v); gap = max(gap, hypot(p - r * v[0], q - r * v[1]) / max(1, abs(r))); }
    return gap;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, plane, tags } = h;
    const { win } = plane;
    if (s.run.fresh) {
      h.offered = true;
      s.run.fresh = false;
      s.long = max(s.long, 1.2 * s.t);
      // Room for the start and the answer, whatever a problem asks for.
      const far = [[s.x0, c.x], [s.y0, c.y]].map((q) => max(...q.map(abs)));
      s.box = s.box.map((b, i) => (Array.isArray(b) ? [b[0], max(b[1], 1.15 * far[i])] : max(b, 1.15 * far[i])));
      win.label(NAMES[s.about]);
      time.pace(s);
    }
    const [bx, by] = boxOf(s);
    win.fit({ x: bx, y: by, z: [0, s.long] });
    const seen = win.face(ctx);
    h.facing = seen.front;
    const f = field(s);
    plane.portrait([...s.A, ...bx, ...by].join(), f, s.about === 'tanks' ? spread(bx, by, 4).map(([x, y]) => [x, y]) : spread(bx, by, 4), seen);
    const at = (t) => flow2(s.A, [s.x0, s.y0], t);
    // Where the motion leaves the picture, its line stops.
    let last = s.long;
    for (let i = 1; i <= 300; i++) if (!plane.inside(at((i / 300) * s.long), 0.001)) { last = ((i - 1) / 300) * s.long; break; }
    const now = min(ctx.t, last);
    const place = (t) => plane.place(at(t), t);
    h.run.draw(0, now, last, place);
    h.run.dot.visible = ctx.t <= last + 1e-9;
    h.shadow.draw((_, k) => { const [X, Y] = place(k * last); return [X, Y, plane.wall + 0.01]; });
    h.shadow.line.visible = !seen.front && !seen.above;
    h.plane.start.position.set(...place(0));
    plane.start.visible = true;
    // Seen from above, tank 2 has the same scale as tank 1.
    const both = seen.turned && s.about === 'tanks';
    const other = (t) => { const [, y] = at(t); return [win.X(y), 0, win.Z(t)]; };
    h.second.past.draw((_, k) => other(k * now));
    h.second.ahead.draw((_, k) => other(now + k * (last - now)));
    for (const o of [h.second.past, h.second.ahead]) o.line.visible = both;
    tags.second.position.set(...other(min(0.35 * s.long, last)));
    tags.second.position.x -= 0.4;
    stage.show(tags.second, both);

    // Beads that all start together show where the whole plane goes.
    const ring = plane.drift.length;
    plane.drift.forEach((o, i) => {
      const u = (2 * Math.PI * (i + 0.5)) / ring;
      const mid = [(bx[0] + bx[1]) / 2, (by[0] + by[1]) / 2];
      const z = flow2(s.A, [mid[0] + 0.44 * (bx[1] - bx[0]) * Math.cos(u), mid[1] + 0.44 * (by[1] - by[0]) * Math.sin(u)], ctx.t);
      o.visible = plane.inside(z) && !seen.above;
      o.position.set(...plane.place(z, ctx.t));
    });

    // The straight tracks, on the wall.
    const lines = eigenlines(s.A);
    h.tracks.forEach((line, i) => {
      const e = lines[i];
      line.visible = !!e && !seen.above;
      stage.show(tags.tracks[i], line.visible);
      if (!e) return;
      const reach = (way) => { let k = Infinity; e.v.forEach((v, j) => { const [lo, hi] = [bx, by][j]; if (abs(v) > 1e-12) k = min(k, (way * v > 0 ? hi : -lo) / abs(v)); }); return max(0, k) * way; };
      const [p, q] = [reach(-1), reach(1)].map((k) => e.v.map((v) => v * k));
      updateFatLine(line, [win.X(p[0]), win.Y(p[1]), plane.wall, win.X(q[0]), win.Y(q[1]), plane.wall]);
      const hue = e.r > 1e-9 ? 'red' : e.r < -1e-9 ? 'green' : 'white';
      line.material.color.set(M[hue]);
      tags.tracks[i].element.style.color = CSS[hue] || '';
      stage.say(tags.tracks[i], `${s.about === 'matrix' ? 'λ' : 'rate'} ${signed(Number(e.r.toPrecision(3)))}`);
      const tip = q[1] >= p[1] ? q : p;
      tags.tracks[i].position.set(win.X(tip[0]) * 0.8, win.Y(tip[1]) * 0.8 + 0.28, plane.wall);
    });
    const show = { matrix: (v) => signed(Number(v.toPrecision(3))), tanks: (v) => `${Number(v.toPrecision(3))} kg`, robot: (v) => `${signed(Number((v * DEG).toPrecision(3)))}°` }[s.about];
    stage.say(tags.now, s.about === 'robot' ? show(c.x) : `${show(c.x)}, ${show(c.y)}`);
    tags.now.position.copy(h.run.dot.position);
    if (seen.turned) tags.now.position.x += 0.4;
    else tags.now.position.y += 0.36;
    stage.show(tags.now, h.run.dot.visible);
    h.hint.position.copy(plane.start.position);
    if (seen.turned) h.hint.position.x += 0.5;
    else h.hint.position.y += f([s.x0, s.y0])[1] > 0 ? -0.5 : 0.55;
    stage.show(h.hint, h.offered && !ctx.blind);
    return [{ object: plane.start, r: 0.14 }];
  },
  law(s) {
    const n = (v) => String(Number(v.toPrecision(3)));
    const A = String.raw`\begin{pmatrix}${n(s.A[0])}&${n(s.A[1])}\\${n(s.A[2])}&${n(s.A[3])}\end{pmatrix}`;
    return { tanks: [String.raw`\begin{pmatrix}a\\b\end{pmatrix}'=${A}\begin{pmatrix}a\\b\end{pmatrix}`], robot: [String.raw`\theta''=(16-\textcolor{#58c4dd}{p})\,\theta-\textcolor{#83c167}{d}\,\theta'`, String.raw`A=${A}`], matrix: [String.raw`\mathbf z'=${A}\mathbf z`, String.raw`\mathbf z=e^{At}\mathbf z_0`] }[s.about];
  },
  liveRows(s, c) {
    const [k, ux, uy] = { matrix: [1, '', ''], tanks: [1, ' kg', ' kg'], robot: [DEG, '°', '°/s'] }[s.about];
    const [nx, ny] = { matrix: ['x', 'y'], tanks: ['tank 1, a', 'tank 2, b'], robot: ['lean θ', 'lean rate θ′'] }[s.about];
    const f = (v) => String(Number(v.toPrecision(3)) + 0).replace('-', '−');
    const roots = c.lambda1 === null ? `${f(c.re)} ± ${f(c.im)}i` : `${f(c.lambda1)} and ${f(c.lambda2)}`;
    return term(nx, `${f(c.x * k)}${ux}`) + term(ny, `${f(c.y * k)}${uy}`, s.about === 'tanks' ? CSS.gold : '') + total('trace', f(c.tr)) + term('determinant', f(c.det)) + term('eigenvalues', roots) + term('portrait', c.type);
  },
  coach(s, c) {
    if (s.about === 'tanks') return { title: 'One system, two rates', body: 'Along one track both tanks drain together at the slow rate. Along the other, tank 1 is empty and tank 2 clears by itself. Every start is a mix, and the slow track is the one that is left.' };
    if (s.about === 'robot') return c.det < 0
      ? { title: 'One track in, one track out', body: 'A robot placed exactly on the green track would come upright. Any error at all adds some of the red track, and that part grows. Raise p past 16 to change the sign of the determinant.' }
      : c.tr < 0 ? { title: 'The motor makes a sink', body: 'With p above 16 the lean is pushed back, and d takes the energy out. Now every start comes home. A small d rings. A large one does not.' }
        : { title: 'Pushed back, but nothing is lost', body: 'The motor returns the lean but does not slow it. The robot rocks for ever. Raise d.' };
    if (c.type.includes('defective')) return { title: 'Two equal roots, one track', body: 'The matrix is not a multiple of I, so only one direction keeps its line. Every other start bends toward it, and its formula carries a factor t.' };
    if (c.type.includes('scalar')) return { title: 'Every direction is a track', body: 'The matrix is a multiple of I. Each point heads straight for the origin.' };
    if (c.type === 'saddle') return { title: 'A saddle', body: 'The determinant is negative, so one eigenvalue is positive and one is negative. Almost every start leaves along the red track.' };
    if (c.type === 'zero eigenvalue') return { title: 'A zero eigenvalue', body: 'Along that eigenvector nothing moves. What the other states do depends on the whole matrix, not on the eigenvalues alone.' };
    if (c.type === 'centre') return { title: 'A centre', body: 'The trace is zero, so nothing grows or fades. Every start keeps its own closed loop.' };
    return c.type.includes('spiral') ? { title: 'Turning, and shrinking or growing', body: 'A complex pair has no real track. Half the trace sets the rate of growth. The imaginary part sets how fast it turns.' }
      : { title: 'Two tracks', body: 'Each eigenvector is a line the motion never leaves. Off the lines, a start is a mix of both, and the slower rate wins in the end.' };
  },
});
