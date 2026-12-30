/**
 * Shows that a ladder against a smooth wall needs friction at the floor, and that
 * the friction depends on the angle and on where a person stands, not on the length.
 *
 * The closed form is the moment balance about the floor. The check is the same body
 * solved as three unknown reactions.
 */
import { rigidBody2D } from '@flux/subjects/mechanics/statics.js';
import { v } from '@flux/subjects/mechanics/vectors.js';
import { arc, createLines } from '@flux/shells/scene/bodies.js';
import { PURPLE, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createFace, createPerson, paint, v3 } from '../scene/bodies.js';
import { defineScene } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, atan2, cos, hypot, max, min, round, sin } = Math;
const DEG = PI / 180;

const base = { ladderW: 400, personW: 0, frac: 0.5, theta: 53, grip: 0.5 };
const scenarios = [
  { ...base, id: 'book', short: 'Empty', name: 'A 400.0 N ladder at 53° to the floor' },
  { ...base, id: 'person', short: 'Halfway up', name: 'A 700 N person halfway up', personW: 700, frac: 0.5 },
  { ...base, id: 'high', short: 'Near the top', name: 'The same person, most of the way up', personW: 700, frac: 0.85 },
];

function closed(state) {
  const th = state.theta * Math.PI / 180;
  const wall = (state.ladderW * 0.5 + state.personW * state.frac) / Math.tan(th);
  const normal = state.ladderW + state.personW;
  return { normal, wall, friction: wall, mu: wall / normal };
}

function solved(state) {
  const th = state.theta * Math.PI / 180;
  const L = 5;
  const basePt = v(L * Math.cos(th), 0, 0);
  const top = v(0, L * Math.sin(th), 0);
  const along = (frac) => v(L * Math.cos(th) * (1 - frac), L * Math.sin(th) * frac, 0);
  const loads = [{ at: along(0.5), F: v(0, -state.ladderW, 0) }];
  if (state.personW > 0) loads.push({ at: along(state.frac), F: v(0, -state.personW, 0) });
  const body = rigidBody2D({
    about: basePt,
    loads,
    unknowns: [
      { at: basePt, dir: v(0, 1, 0) },
      { at: basePt, dir: v(-1, 0, 0) },
      { at: top, dir: v(1, 0, 0) },
    ],
  });
  const [normal, friction, wall] = body.reactions;
  return { normal, wall, friction, mu: friction / normal };
}

/**
 * With a person on it, the run is a climb from the floor to the top. With nobody on it, the foot slides out from a steep
 * angle to a shallow one. Either way the opening run stops where the setup is.
 */
const sweep = (s) => (s.personW > 0 ? { key: 'frac', from: 0, to: 1 } : { key: 'theta', from: 78, to: 25 });
const time = {
  end: () => 1,
  pace(s) { const { key } = sweep(s); Object.assign(s.run, { key, mark: s[key] }); },
  seek(s) { if (s.run.mark != null) s[s.run.key] = s.run.mark; },
  begin(s) { const { key, from } = sweep(s); s.run.goal = s.run.mark; s[key] = from; },
  tick(dt, s) {
    if (!s.run.playing) return false;
    const { key, from, to } = sweep(s);
    const way = Math.sign(to - from);
    const stop = s.run.goal ?? to;
    s[key] += ((to - from) / 6) * dt * s.run.rate;
    if ((s[key] - stop) * way >= 0) { s[key] = stop; Object.assign(s.run, { playing: false, goal: null }); }
    return true;
  },
  replay(s) { const { key, from, to } = sweep(s); s.run.goal = null; if ((s[key] - to) * Math.sign(to - from) >= -1e-9) s[key] = from; },
};
const settle = (s) => Object.assign(s.run, { playing: false, goal: null, mark: null, touched: true });

const WALL = -2.55;
const FLOOR = -0.35;
const LONG = 4.05;

function build(ctx) {
  const stage = createStage(ctx);
  const wood = paint(0xa9835a);
  const rails = stage.add(new THREE.Group());
  for (const z of [-0.2, 0.2]) { const r = new THREE.Mesh(new THREE.BoxGeometry(LONG, 0.09, 0.07), wood); r.position.set(LONG / 2, 0, z); rails.add(r); }
  for (let i = 1; i < 12; i += 1) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 12), wood); r.rotation.x = PI / 2; r.position.set((LONG * i) / 12, 0, 0); rails.add(r); }
  const box = (w, h, x, y) => { const m = stage.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, 1), paint(0x2b3238, { roughness: 1 }))); m.position.set(x, y, -0.3); return m; };
  box(0.3, 4.4, WALL - 0.15, FLOOR + 2.2);
  box(6.4, 0.16, 0.35, FLOOR - 0.08);
  const person = createPerson(stage);
  const foot = stage.bead(0.1, M.yellow, false);
  const F = (color, css, rank = 8) => stage.force(color, css, rank);
  const line = (color, o = {}) => createLines(stage, { color, width: 1.5, opacity: 0.5, answer: true, most: 20, ...o });
  return {
    stage, rails, person, foot, climb: grip(person.o, 0.5), slide: grip(foot, 0.45),
    Wl: F(M.blue, CSS.blue, 7), Wp: F(M.blue, CSS.blue, 7), N: F(M.green, CSS.green), f: F(M.red, CSS.red), Fw: F(M.green, CSS.green),
    meet: line(M.white), arc: createLines(stage, { width: 1.6, opacity: 0.6, most: 20 }), at: stage.bead(0.06, M.white),
    win: createWindow(stage, { x: { name: '', at: [-2.6, 3.1], n: 6 }, y: { name: 'μ needed', at: [-3.35, -1.5], n: 4, secret: true } }),
    curve: line(M.red, { width: 3.4, opacity: 1, most: 90 }), limit: line(M.white, { width: 1.8, opacity: 0.8 }), bad: createFace(stage, { color: M.red, opacity: 0.18 }), dot: stage.bead(0.1, M.red),
    tags: {
      th: stage.tag('', { cls: 'part', rank: 8, given: true }), limit: stage.tag('', { cls: 'part', rank: 6, answer: true }), slip: stage.tag('', { cls: 'live', color: CSS.red, rank: 9, answer: true }), mu: stage.tag('', { cls: 'part', color: CSS.red, rank: 8, answer: true }),
      meet: stage.tag('the three lines meet', { cls: 'part', rank: 4, answer: true }), hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'ladder', exam: 'u8', title: 'Ladder', scenarios,
  hint: 'The wall is smooth. The floor’s friction is what keeps the ladder from slipping, and the length cancels.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.1, 0], w: 4, h: 4.15 } },
    hand: {
      parts: (h) => [{ grip: h.climb, axis: 'xy', key: 'frac' }, { grip: h.slide, axis: 'x', key: 'theta' }],
      down(s, h) { take(s, h); settle(s); },
      move(s, h, at, { key }) {
        if (key === 'theta') s.theta = min(80, max(20, round(Math.acos(min(0.95, max(0.17, (at - WALL) / LONG))) / DEG)));
        else {
          const th = s.theta * DEG;
          const x0 = WALL + LONG * cos(th);
          s.frac = min(1, max(0, round((((x0 - at.x) * cos(th) + (at.y - 0.4 - FLOOR) * sin(th)) / LONG) * 50) / 50));
        }
      },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['theta', 'Angle with the floor (°)', [20, 80, 1]],
    ['personW', 'Weight of the person (N)', [0, 1500, 10], CSS.blue],
    ['frac', 'Person, fraction of the way up', [0, 1, 0.01]],
    ['ladderW', 'Weight of the ladder (N)', [50, 2000, 10], CSS.blue],
    ['grip', 'Grip of this floor, μs', [0.1, 1, 0.01], CSS.red],
  ],
  hidden: (s, key) => key === 'frac' && !(s.personW > 0),
  set(s, key, x) { settle(s); s[key] = x; },
  ...time,
  predictions: [
    {
      id: 'lad-high',
      scenario: 'person',
      ask: 'The person climbs from halfway up to 85% of the way up. What happens to the friction coefficient the floor must supply?',
      apply(s) { s.frac = 0.85; },
      watch: [{ id: 'mu', label: 'μ at the floor', get: (c) => c.mu }],
      mode: 'dir',
      expect: { mu: 'bigger' },
      why: 'A person higher up has a longer lever arm about the floor, so the wall has to push harder. Friction matches that push, and the normal force does not change.',
    },
    {
      id: 'lad-steep',
      scenario: 'book',
      ask: 'Raise the ladder from 53° to 70°, with nobody on it. What happens to μ?',
      apply(s) { s.theta = 70; },
      watch: [{ id: 'mu', label: 'μ at the floor', get: (c) => c.mu }],
      mode: 'dir',
      expect: { mu: 'smaller' },
      why: 'A steeper ladder puts the weight closer to the wall’s line. The wall push falls, and so does the friction that matches it.',
    },
    {
      id: 'lad-weight',
      scenario: 'book',
      ask: 'Double the ladder’s weight and keep the angle. What happens to μ?',
      apply(s) { s.ladderW *= 2; },
      watch: [{ id: 'mu', label: 'μ at the floor', get: (c) => c.mu, mode: 'factor' }],
      expect: { mu: 1 },
      why: 'Both the friction and the normal force double. Their ratio, μ, does not care how heavy the ladder is.',
    },
  ],
  recompute(state, computed) {
    Object.assign(computed, closed(state));
  },
  second(state) {
    return solved(state);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const th = s.theta * DEG;
    const foot = [WALL + LONG * cos(th), FLOOR + 0.05];
    const along = (f) => [foot[0] - f * LONG * cos(th), foot[1] + f * LONG * sin(th)];
    const top = along(1);
    h.rails.position.set(...foot, 0);
    h.rails.rotation.z = PI - th;
    const on = s.personW > 0;
    h.person.o.visible = h.climb.visible = on;
    const P = along(s.frac);
    if (on) h.person.place(P[0] + 0.1, P[1] + 0.05, 0.12, 0.92);
    h.climb.position.y = 0.45;
    h.foot.position.set(foot[0], foot[1], 0.4);
    h.foot.visible = h.slide.visible = !ctx.blind;
    h.arc.draw(arc(...foot, 0.6, PI - th, PI, 18));
    stage.say(tags.th, `${fmt(s.theta, 3)}°`);
    tags.th.position.set(foot[0] - 0.92 * cos(th / 2), foot[1] + 0.85 * sin(th / 2) + 0.02, 0);

    const K = 1.45 / c.normal;
    const down = v3(0, -1, 0);
    const slips = c.mu > s.grip;
    const mid = along(0.5);
    const together = on && Math.abs(s.frac - 0.5) < 0.08;
    h.Wl.set(v3(...mid, 0.5), down, s.ladderW * K, `${fmt(s.ladderW, 3)} N`, v3(together ? 0.62 : -0.6, -0.05, 0));
    if (on) h.Wp.set(v3(P[0] + (together ? 0.12 : 0), P[1], 0.6), down, s.personW * K, `${fmt(s.personW, 3)} N`, v3(together ? -0.75 : 0.6, together ? 0.25 : -0.05, 0)); else h.Wp.hide();
    h.N.set(v3(...foot, 0.55), v3(0, 1, 0), c.normal * K, `N ${fmt(c.normal, 3)} N`, v3(0.78, 0.2, 0));
    h.f.set(v3(foot[0], foot[1], 0.6), v3(-1, 0, 0), max(0.16, c.friction * K), `f ${fmt(c.friction, 3)} N`, v3(0, -0.33, 0));
    h.Fw.set(v3(...top, 0.55), v3(1, 0, 0), max(0.16, c.wall * K), `F ${fmt(c.wall, 3)} N`, v3(0.7, 0.24, 0));
    // The two weights together act along one upright line. It meets the wall's push on the line of the floor's whole push.
    const xw = (s.ladderW * mid[0] + s.personW * P[0]) / c.normal;
    const meet = [xw, top[1]];
    const reach = hypot(meet[0] - foot[0], meet[1] - foot[1]);
    const dash = ([x0, y0], [x1, y1], n = 14) => Array.from({ length: n }, (_, i) => [0, 0.55].map((d) => { const q = (i + d) / n; return [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, 0.3]; }));
    h.meet.draw(...dash(foot, meet), ...dash(top, meet, 6));
    h.at.position.set(...meet, 0.35);
    tags.meet.position.set(meet[0] + 1.15, meet[1] - 0.05, 0);
    stage.show(tags.meet, reach > 0.5 && meet[1] > 1.2);

    // The coefficient the floor must have, all the way through the climb or through every angle.
    const { key, from, to } = sweep(s);
    const [a, b] = on ? [0, 1] : [20, 80];
    win.label({ x: on ? { name: 'fraction of the way up', unit: '' } : { name: 'angle with the floor', unit: '°' } });
    const need = (x) => closed({ ...s, [key]: x }).mu;
    const most = on ? max(need(1), 1.15 * s.grip) * 1.12 : 1.45;
    win.fit({ x: [a, b], y: [0, most] });
    win.face(ctx);
    const put = (x, z = 0.05) => [win.X(x), min(win.at.y[1], win.Y(need(x))), z];
    h.curve.draw(Array.from({ length: 61 }, (_, i) => put(a + ((b - a) * i) / 60)));
    h.dot.position.set(...put(s[key], 0.1));
    const cap = win.Y(s.grip);
    h.limit.draw([[win.at.x[0], cap, 0.04], [win.at.x[1], cap, 0.04]]);
    h.bad.draw([[win.at.x[0], cap, 0.01], [win.at.x[1], cap, 0.01], [win.at.x[1], win.at.y[1], 0.01], [win.at.x[0], win.at.y[1], 0.01]]);
    stage.say(tags.limit, `this floor gives up to ${fmt(s.grip, 3)}`);
    tags.limit.position.set(on ? -1.4 : 2.0, cap + 0.17, 0);
    stage.say(tags.mu, `μ = ${fmt(c.mu, 3)}`);
    const D = put(s[key]);
    tags.mu.position.set(D[0] + (D[0] > 2.4 ? -0.55 : 0.5), D[1] - 0.24, 0);
    stage.show(tags.slip, slips && !ctx.blind);
    stage.say(tags.slip, 'the foot slides out');
    tags.slip.position.set(min(2.9, foot[0] + 1.2), FLOOR + 0.18 + (foot[0] > 0.6 ? 1.75 : 0), 0);
    stage.say(tags.hint, on ? 'Drag the person, or the foot' : 'Drag the foot of the ladder');
    tags.hint.position.set(1.9, 3.95, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return on ? [{ object: h.climb, r: 0.34 }] : [];
  },
  law() {
    return [String.raw`N = W_{\mathrm{ladder}} + W_{\mathrm{person}}`, String.raw`f = \left(\tfrac12 W_{\mathrm{ladder}} + f_p W_{\mathrm{person}}\right)\cot\theta`];
  },
  readoutCells(state, computed) {
    return [
      ['Floor normal', `${fmt(computed.normal)} N`],
      ['Friction', `${fmt(computed.friction)} N`],
      ['Wall push', `${fmt(computed.wall)} N`],
      ['μ needed', fmt(computed.mu)],
    ];
  },
  coach(state, computed) {
    return {
      title: 'The length never enters',
      body: [
        String.raw`The floor pushes up with $${fmt(computed.normal)}$ N. The wall pushes sideways with $${fmt(computed.wall)}$ N, and friction matches it. μ must be at least ${fmt(computed.mu)}.`,
        'Both lever arms grow with the length, so the length cancels. A longer ladder at the same angle asks for the same μ. A person higher up does not.',
      ],
    };
  },
});
