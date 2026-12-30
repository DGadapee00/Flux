/**
 * Shows that vectors add by components and not by magnitudes, that a·b is a projection (zero at a
 * right angle, largest when they are parallel), and that |a×b| is the area of the parallelogram
 * they span (zero when parallel, largest at a right angle). In 3D the cross product stands up from the
 * plane as an arrow whose length is that area.
 *
 * Both vectors lie in the xy plane, in meters: displacements. The components are the primary
 * computation (`dot`, `cross` and `add` from the mechanics library). The check is trigonometric:
 * the law of cosines for |a+b|, |a||b|cos φ and |a||b| sin φ with φ the signed angle from a to b,
 * and the shoelace area of the parallelogram.
 */
import { add, cross, dot, mag, v } from '@flux/subjects/mechanics/vectors.js';
import { clock } from '@flux/shells/scene/clock.js';
import { createAim, createLink } from '@flux/shells/scene/parts.js';
import { arc, createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, createStage } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createFace, v3 } from '../scene/bodies.js';
import { defineScene } from '../scene/lab.js';
import { fmt } from './define.js';

const { abs, atan2, cos, hypot, max, min, round, sin } = Math;
const LIMIT = 6;
const PINK = '#e07ad0';
const scenarios = [
  { id: 'right', short: '3–4–5', name: 'A 3–4–5 pair, at a right angle', a: { x: 3, y: 0 }, b: { x: 0, y: 4 }, show: { sum: true, proj: false, area: false } },
  { id: 'acute', short: 'Acute', name: 'An acute angle', a: { x: 4, y: 1 }, b: { x: 2, y: 3 }, show: { sum: false, proj: true, area: true } },
  { id: 'obtuse', short: 'Obtuse', name: 'An obtuse angle', a: { x: 3, y: 2 }, b: { x: -4, y: 1 }, show: { sum: false, proj: true, area: true } },
];

const clamp = (x, lo, hi) => min(hi, max(lo, x));
const vec = (p) => v(p.x, p.y, 0);
const time = clock({ end: () => 1, watch: 3.5 });

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, { x: { name: 'x', unit: 'm', at: [-3, 3], n: 7 }, y: { name: 'y', unit: 'm', at: [-3, 3], n: 7 } });
  win.fit({ x: [-7, 7], y: [-7, 7] }, true);
  const aim = (color, css) => createAim(stage, { color, css, rank: 9, reach: 0.42 });
  return {
    stage, win,
    a: aim(M.blue, CSS.blue), b: aim(M.teal, CSS.teal),
    axes: createLines(stage, { width: 1.4, opacity: 0.45 }),
    parts: createLines(stage, { width: 1.6, opacity: 0.55 }),
    turn: createLines(stage, { width: 2, opacity: 0.9, answer: true }),
    second: stage.force(M.teal, CSS.teal, 5), sum: stage.force(M.white, 'var(--text)', 7),
    walk: createLink(stage, { color: M.yellow, width: 5, opacity: 0.95 }), walk2: createLink(stage, { color: M.yellow, width: 5, opacity: 0.95 }),
    walker: stage.bead(0.11),
    shadow: createLink(stage, { color: M.gold, width: 8, opacity: 0.95 }), drop: createLink(stage, { color: M.gold, width: 1.6, opacity: 0.8 }),
    face: createFace(stage, { color: M.pink, opacity: 0.24 }), up: stage.force(M.pink, PINK, 6),
    tags: {
      phi: stage.tag('', { rank: 6, answer: true }),
      shadow: stage.tag('', { cls: 'part', color: CSS.gold, rank: 7, answer: true }),
      area: stage.tag('', { cls: 'part', color: PINK, rank: 5, answer: true }),
      hint: stage.tag('Drag a tip', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'vectors', exam: 'u1', title: 'Vectors', scenarios,
  hint: 'Drag a tip. The sum, the dot product and the cross product follow.',
  scene: {
    views: {
      plane: { label: 'Flat', flat: true, dir: [0, 0, 1], at: [-0.2, -0.1, 0], w: 3.6, h: 3.7 },
      space: { label: '3D', dir: [-0.75, 0.42, 0.9], at: [0, 0, 0.3], w: 4.1, h: 3.7 },
    },
    hand: {
      parts: (h) => [{ grip: h.a.grip, axis: 'xy', key: 'a' }, { grip: h.b.grip, axis: 'xy', key: 'b' }],
      down(s, h) { h.offered = false; h.held = true; Object.assign(s.run, { playing: false, touched: true }); s.t = 1; },
      up(s, h) { h.held = false; },
      move(s, h, at, { key }) {
        const near = (u) => clamp(round(u * 2) / 2, -LIMIT, LIMIT);
        s[key] = { x: near(h.win.inv('x', at.x)), y: near(h.win.inv('y', at.y)) };
      },
    },
  },
  sliders: [
    ['ax', 'a, x component (m)', [-LIMIT, LIMIT, 0.5], CSS.blue], ['ay', 'a, y component (m)', [-LIMIT, LIMIT, 0.5], CSS.blue],
    ['bx', 'b, x component (m)', [-LIMIT, LIMIT, 0.5], CSS.teal], ['by', 'b, y component (m)', [-LIMIT, LIMIT, 0.5], CSS.teal],
  ],
  get: (s, key) => s[key[0]][key[1]],
  set(s, key, x) { s[key[0]][key[1]] = x; },
  switches: [['sum', 'Sum'], ['proj', 'Shadow'], ['area', 'Area']],
  note: 'Sum walks along a, then along b. Shadow is the part of a that lies along b.',
  ...time,
  predictions: [
    {
      id: 'vec-turn',
      scenario: 'right',
      ask: 'Turn $\\vec b$ so it points along $\\vec a$, keeping its length: $\\vec b = (4, 0)$. What happens to $\\vec a\\cdot\\vec b$ and to the area they span?',
      apply(s) { s.b = { x: 4, y: 0 }; },
      watch: [
        { id: 'dot', label: 'the dot product', get: (c) => c.dot },
        { id: 'area', label: 'the area of the parallelogram', get: (c) => c.area },
      ],
      mode: 'dir',
      expect: { dot: 'bigger', area: 'smaller' },
      why: String.raw`The dot product is $ab\cos\varphi$: zero at a right angle and largest when the vectors are parallel. The area is $ab\sin\varphi$: largest at a right angle and zero when they are parallel. The two trade places.`,
    },
    {
      id: 'vec-reverse',
      scenario: 'acute',
      ask: 'Reverse $\\vec b$, so it points the opposite way and keeps its length. What happens to $\\vec a\\cdot\\vec b$ and to the area of the parallelogram?',
      apply(s) { s.b = { x: -s.b.x, y: -s.b.y }; },
      watch: [
        { id: 'dot', label: 'the dot product', get: (c) => c.dot, signed: true },
        { id: 'area', label: 'the area of the parallelogram', get: (c) => c.area },
      ],
      mode: 'dir',
      expect: { dot: 'smaller', area: 'same' },
      why: String.raw`Reversing $\vec b$ turns $\cos\varphi$ into $-\cos\varphi$, so the dot product changes sign (here from $+11$ to $-11$). The parallelogram has the same sides, so the area does not change; only the sign of the cross product would.`,
    },
    {
      id: 'vec-magnitudes',
      scenario: 'right',
      ask: 'Here $|\\vec a| = 3$ m and $|\\vec b| = 4$ m. Is the length of $\\vec a + \\vec b$ equal to $3 + 4 = 7$ m?',
      apply() {},
      watch: [{ id: 'seven', label: 'the sum has length 7 m', get: (c) => Math.abs(c.magSum - 7) < 1e-9, mode: 'bool' }],
      expect: { seven: false },
      why: String.raw`Vectors add by components, not by magnitudes. Here $\vec a + \vec b = (3, 4)$, and its length is $\sqrt{3^2 + 4^2} = 5$ m. Lengths add only when the two vectors point the same way.`,
    },
  ],
  recompute(state, computed) {
    const a = vec(state.a);
    const b = vec(state.b);
    const s = add(a, b);
    const ma = mag(a);
    const mb = mag(b);
    computed.ma = ma;
    computed.mb = mb;
    computed.sum = { x: s.x, y: s.y };
    computed.magSum = mag(s);
    computed.dot = dot(a, b);
    computed.cross = cross(a, b).z;
    computed.area = Math.abs(computed.cross);
    const m = ma * mb;
    computed.phi = m < 1e-12 ? 0 : (Math.acos(clamp(computed.dot / m, -1, 1)) * 180) / Math.PI;
    computed.proj = mb < 1e-12 ? 0 : computed.dot / mb;
  },
  second(state) {
    // By the angles: the signed angle from a to b, the law of cosines, and the shoelace area.
    const { a, b } = state;
    const ma = Math.hypot(a.x, a.y);
    const mb = Math.hypot(b.x, b.y);
    let phi = Math.atan2(b.y, b.x) - Math.atan2(a.y, a.x);
    phi = Math.atan2(Math.sin(phi), Math.cos(phi));
    if (ma < 1e-12 || mb < 1e-12) phi = 0;
    const corners = [[0, 0], [a.x, a.y], [a.x + b.x, a.y + b.y], [b.x, b.y]];
    let shoelace = 0;
    for (let i = 0; i < 4; i += 1) {
      const [x1, y1] = corners[i];
      const [x2, y2] = corners[(i + 1) % 4];
      shoelace += x1 * y2 - x2 * y1;
    }
    return {
      dot: ma * mb * Math.cos(phi),
      cross: ma * mb * Math.sin(phi),
      magSum: Math.sqrt(Math.max(0, ma * ma + mb * mb + 2 * ma * mb * Math.cos(phi))),
      area: Math.abs(shoelace) / 2,
      proj: ma * Math.cos(phi),
      phi: (Math.abs(phi) * 180) / Math.PI,
    };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    const { a, b, show } = s;
    // Lengths and places in the scene. The window opens out when the sum would leave it.
    const reach = max(...[a, b, show.sum || show.area ? c.sum : a].flatMap((p) => [abs(p.x), abs(p.y)]));
    const L = max(h.held ? win.goal.x[1] : 0, [5.25, 7, 10.5, 14].find((x) => x >= reach + 0.7) || 14);
    win.fit({ x: [-L, L], y: [-L, L] });
    const seen = win.face(ctx);
    const P = (p, z = 0) => [win.X(p.x), win.Y(p.y), z];
    const K = win.X(1) - win.X(0);
    const o = { x: 0, y: 0 };
    const O = v3(...P(o));
    const [A, B] = [v3(a.x * K, a.y * K, 0), v3(b.x * K, b.y * K, 0)];
    const side = (p) => [0.12 * Math.sign(p.x || 1), p.y < 0 ? -0.3 : 0.3, 0];
    h.a.set(O, A, `a = (${fmt(a.x, 3)}, ${fmt(a.y, 3)})`, side(a));
    h.b.set(O, B, `b = (${fmt(b.x, 3)}, ${fmt(b.y, 3)})`, side(b));
    h.a.hold(!ctx.blind); h.b.hold(!ctx.blind);
    h.axes.draw([[win.at.x[0], win.Y(0)], [win.at.x[1], win.Y(0)]], [[win.X(0), win.at.y[0]], [win.X(0), win.at.y[1]]]);
    // Each tip drops to the axes: its two components.
    h.parts.draw([P({ x: a.x, y: 0 }), P(a), P({ x: 0, y: a.y })], [P({ x: b.x, y: 0 }), P(b), P({ x: 0, y: b.y })]);

    const [ta, tb] = [atan2(a.y, a.x), atan2(b.y, b.x)];
    const d = atan2(sin(tb - ta), cos(tb - ta));
    const real = c.ma > 0.3 && c.mb > 0.3;
    const r = min(0.75, 0.6 * K * min(c.ma, c.mb));
    h.turn.o.visible = real && abs(d) > 0.02;
    if (h.turn.o.visible) h.turn.draw(arc(O.x, O.y, r, ta, ta + d, 28));
    stage.say(tags.phi, `φ = ${fmt(c.phi, 3)}°`);
    tags.phi.position.set(O.x + (r + 0.42) * cos(ta + d / 2), O.y + (r + 0.22) * sin(ta + d / 2), 0);
    stage.show(tags.phi, real);

    // Tip to tail: walk a, then b. The straight line back to the start is the sum.
    const t = ctx.t ?? 1;
    const on = show.sum;
    const S = v3(...P(c.sum));
    const legs = c.ma + c.mb || 1;
    const gone = t * legs;
    const corner = O.clone().add(A);
    const at1 = O.clone().addScaledVector(A, c.ma ? min(1, gone / c.ma) : 1);
    const at2 = corner.clone().addScaledVector(B, c.mb ? clamp((gone - c.ma) / c.mb, 0, 1) : 1);
    if (on) { h.walk.set(O.toArray(), at1.toArray()); h.walk2.set(corner.toArray(), at2.toArray()); } else { h.walk.hide(); h.walk2.hide(); }
    if (gone <= c.ma) h.walk2.hide();
    h.walker.visible = on;
    h.walker.position.copy(gone <= c.ma ? at1 : at2);
    const home = on && t >= 1 && c.magSum > 0.01;
    if (on) h.second.set(corner, B.clone().normalize(), K * c.mb, '', null); else h.second.hide();
    if (home) {
      const u = S.clone().sub(O);
      h.sum.set(O, u.clone().normalize(), u.length(), `|a + b| = ${fmt(c.magSum)} m`, v3(d >= 0 ? 0.75 : -0.75, d >= 0 ? -0.22 : 0.22, 0));
    } else h.sum.hide();

    // The part of a along b: its shadow with the light square to b.
    const cast = show.proj && c.mb > 0.05;
    if (cast) {
      const foot = O.clone().addScaledVector(B, c.proj / c.mb);
      h.shadow.set(O.toArray(), foot.toArray());
      h.drop.set(O.clone().add(A).toArray(), foot.toArray());
      stage.say(tags.shadow, `part of a along b: ${fmt(c.proj, 3)} m`);
      // Beside the shadow, on the far side of b from a.
      const off = v3(-B.y, B.x, 0).normalize().multiplyScalar(d > 0 ? 1 : -1);
      tags.shadow.position.copy(O).lerp(foot, 0.5).add(v3(off.x * 1.15, off.y * 0.35, 0));
    } else { h.shadow.hide(); h.drop.hide(); }
    stage.show(tags.shadow, cast && abs(c.proj) > 0.05);

    h.face.o.visible = show.area;
    h.face.draw([O.toArray(), corner.toArray(), S.toArray(), O.clone().add(B).toArray()]);
    stage.say(tags.area, `area ${fmt(c.area, 3)} m²`);
    tags.area.position.copy(O).add(S).multiplyScalar(0.5).add(v3(0, 0.12, 0));
    stage.show(tags.area, show.area && c.area > 0.5);
    if (show.area && !seen.front) h.up.set(O, v3(0, 0, Math.sign(c.cross) || 1), 0.7 + 2.4 * c.area / max(24, c.area), `a × b = ${fmt(c.cross, 3)} m²`, v3(0, -0.4, 0)); else h.up.hide();

    tags.hint.position.copy(O).add(A).add(v3(0.3, -0.42, 0));
    stage.show(tags.hint, h.offered && !ctx.blind && seen.front && !s.run.playing);
    return [];
  },
  law: () => [
    String.raw`\vec a\cdot\vec b = a_x b_x + a_y b_y = ab\cos\varphi`,
    String.raw`(\vec a\times\vec b)_z = a_x b_y - a_y b_x = ab\sin\varphi`,
  ],
  readoutCells(state, computed) {
    return [
      ['Length |a + b|', `${fmt(computed.magSum, 4)} m`],
      ['Dot product, a·b', `${fmt(computed.dot, 4)} m²`, computed.dot < 0 ? 'warn' : ''],
      ['Cross product, z part', `${fmt(computed.cross, 4)} m²`],
      ['Angle between them', `${fmt(computed.phi, 4)}°`],
      ['|a| and |b|', `${fmt(computed.ma, 3)} m, ${fmt(computed.mb, 3)} m`],
      ['a + b, by components', `(${fmt(computed.sum.x, 4)}, ${fmt(computed.sum.y, 4)}) m`],
    ];
  },
  coach(state, computed) {
    if (Math.abs(computed.dot) < 1e-9 && computed.ma > 0 && computed.mb > 0) {
      return {
        title: 'At a right angle the dot product is zero',
        body: String.raw`$\vec a\cdot\vec b = ab\cos 90^\circ = 0$. Neither vector has any part along the other. The parallelogram is then a rectangle, and its area $ab = ${fmt(computed.area, 4)}\ \mathrm{m^2}$ is the largest the two lengths can make.`,
      };
    }
    if (computed.dot < 0) {
      return {
        title: 'An obtuse angle makes the dot product negative',
        body: String.raw`Past $90^\circ$ the cosine is negative, so $\vec a\cdot\vec b < 0$: $\vec a$ has a part pointing against $\vec b$. The area is still positive, because it is $ab\,|\sin\varphi|$.`,
      };
    }
    return {
      title: 'Add by components, never by lengths',
      body: String.raw`Each component of $\vec a + \vec b$ is the sum of the two components: $(${fmt(state.a.x, 3)} + ${fmt(state.b.x, 3)},\ ${fmt(state.a.y, 3)} + ${fmt(state.b.y, 3)})$. Its length, $${fmt(computed.magSum, 4)}$ m, is not $|a| + |b| = ${fmt(computed.ma + computed.mb, 4)}$ m unless they point the same way. The dot product $ab\cos\varphi$ is the length of one times the part of the other along it. The cross product's size is the area of the parallelogram.`,
    };
  },
});
