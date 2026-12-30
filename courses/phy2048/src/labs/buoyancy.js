/**
 * Shows that the buoyant force is the weight of the fluid displaced, and that a floating
 * body sinks until the submerged fraction equals the density ratio.
 *
 * The closed form is Archimedes. The check integrates the pressure over the top and bottom
 * of a vertical cylinder. The side forces cancel.
 *
 * Numbers: OpenStax University Physics Vol. 1 §14.4, "Calculating Average Density"
 * (60.0 kg, 97.0% submerged in fresh water, density 970 kg/m³).
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { buoyantForce, cylinderBuoyancy, submergedFraction } from '@flux/subjects/mechanics/fluids.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createFace, createPerson, paint, v3 } from '../scene/bodies.js';
import { defineScene, shortUnit } from '../scene/lab.js';
import { fmt } from './define.js';

const { abs, max, min, sqrt } = Math;

const base = { rhoObj: 970, rhoF: 1000, mass: 60, height: 0.5, push: -0.3, t: 0 };
const scenarios = [
  { ...base, id: 'woman', short: 'A person', name: 'A woman floating' },
  { ...base, id: 'wood', short: 'Light block', name: 'A light block', rhoObj: 400, mass: 8, height: 0.3 },
  { ...base, id: 'sink', short: 'It sinks', name: 'A block that sinks', rhoObj: 2700, mass: 2.7, height: 0.2 },
];

function closed(state) {
  const fraction = submergedFraction(state.rhoObj, state.rhoF);
  const V = state.mass / state.rhoObj;
  const displaced = fraction * V;
  const weight = state.mass * G;
  const Fb = buoyantForce(state.rhoF, displaced, G);
  return { fraction, V, displaced, weight, Fb, apparent: weight - Fb };
}

/** The body's height in the picture, the water line, and the floor of the tank. */
const TALL = 1.65;
const SURFACE = 1.95;
const FLOOR = -0.75;
/** How deep the bottom of the body can go, as a share of its height. */
const DEEP = (SURFACE - FLOOR) / TALL;

/**
 * The bob after letting go, as a table of time and draft. `push` is the draft at the start, as a share of the height, so
 * a negative one starts above the water. Water drag is a guess: it only has to calm the motion.
 */
function track(s) {
  const key = [s.rhoObj, s.rhoF, s.height, s.push].join();
  if (track.key === key) return track.last;
  const r = s.rhoF / s.rhoObj;
  const floats = r > 1;
  const w = sqrt((G * min(r, 4)) / s.height);
  const drag = floats ? 0.45 * w : 1.1 * w;
  const wet = (y) => min(1, max(0, y));
  const acc = (y, v) => G / s.height - (r * G * wet(y)) / s.height - drag * wet(y) * v;
  const dt = 0.02 / w;
  const list = [[0, s.push]];
  let [y, v, t] = [s.push, 0, 0];
  for (let i = 1; i <= 2400; i += 1) {
    v += acc(y, v) * dt; y += v * dt; t += dt;
    if (y >= DEEP) { y = DEEP; v = 0; }
    if (i % 4 === 0) list.push([t, y]);
    if (y === DEEP || (abs(v) < 2e-4 * w && abs(acc(y, v)) < 2e-4 * w * w)) break;
  }
  list.push([t + 0.6 / w, floats ? 1 / r : y]);
  track.key = key;
  track.last = { list, T: list[list.length - 1][0] };
  return track.last;
}
function draftAt(path, t) {
  const { list } = path;
  let [lo, hi] = [0, list.length - 1];
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (list[mid][0] <= t) lo = mid; else hi = mid; }
  const [a, b] = [list[lo], list[hi]];
  return a[1] + (b[1] - a[1]) * min(1, max(0, (t - a[0]) / (b[0] - a[0])));
}
const time = clock({ end: (s) => track(s).T, watch: 6 });

const X = -1.9;
const PAIR = 2.35;

function build(ctx) {
  const stage = createStage(ctx);
  const box = (material) => stage.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material));
  const bodies = { woman: createPerson(stage, { color: 0xb8573f }).o, wood: box(paint(0xa9835a)), sink: box(steel()) };
  const hold = new THREE.Group();
  stage.add(hold);
  const line = (color, o = {}) => createLines(stage, { color, width: 3.4, opacity: 1, answer: true, most: 8, ...o });
  return {
    stage, bodies, hold, grip: grip(hold, 0.7), water: createFace(stage, { color: M.blue, opacity: 0.3, answer: false }), glass: createLines(stage, { width: 2.6, opacity: 0.7, most: 8 }), skin: createLines(stage, { color: M.blue, width: 2.6, opacity: 0.95, most: 8 }),
    aside: createFace(stage, { color: M.blue, opacity: 0.55 }), rim: createLines(stage, { width: 1.6, opacity: 0.5, most: 8 }),
    W: stage.force(M.blue, CSS.blue, 8), B: stage.force(M.yellow, CSS.yellow, 9), N: stage.force(M.green, CSS.green, 7),
    win: createWindow(stage, { x: { name: 'how deep its bottom is', unit: 'm', at: [-2.8, 3.4], n: 7 }, y: { name: 'force', unit: 'N', at: [-3.35, -1.75], n: 4, secret: true } }),
    lines: [line(M.yellow), line(M.blue)], now: createLines(stage, { width: 1.4, opacity: 0.5, most: 4 }), dot: stage.bead(0.1, M.yellow),
    tags: {
      aside: stage.tag('', { cls: 'part', color: CSS.blue, rank: 7, answer: true }), title: stage.tag('the water it pushes aside', { cls: 'part', rank: 5, answer: true }), w: stage.tag('weight', { cls: 'part', color: CSS.blue, rank: 6, answer: true }), b: stage.tag('buoyant force', { cls: 'part', color: CSS.yellow, rank: 6, answer: true }),
      part: stage.tag('', { cls: 'live', rank: 8, answer: true }), hint: stage.tag('Push it under and let go', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'buoyancy', exam: 'u10', title: 'Buoyancy', scenarios,
  hint: 'The buoyant force is the weight of the displaced fluid. A floating body sinks until that force equals its weight, so the submerged fraction is the density ratio.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4, h: 4.05 } },
    hand: {
      parts: (h) => [{ grip: h.grip, axis: 'y', key: 'push' }],
      down(s, h) { take(s, h); s.push = draftAt(track(s), s.t); s.t = 0; h.from = h.hold.position.y; h.start = s.push; },
      move(s, h, y) { s.push = min(DEEP, max(-0.35, h.start - (y - h.from) / TALL)); },
      up(s, h) { h.held = false; s.t = 0; time.pace(s); s.run.playing = true; },
    },
  },
  get: (s, key) => (key === 'draft' ? s.push : s[key]),
  sliders: [
    ['rhoObj', 'Density of the body (kg/m³)', [200, 8000, 10]],
    ['rhoF', 'Density of the fluid (kg/m³)', [500, 14000, 10], CSS.blue],
    ['mass', 'Mass (kg)', [0.2, 120, 0.1]],
  ],
  set(s, key, x) { const end = s.t >= time.end(s) - 1e-9; s[key] = x; time.pace(s); s.t = end ? time.end(s) : min(s.t, time.end(s)); },
  ...time,
  predictions: [
    {
      id: 'buoy-fluid',
      scenario: 'woman',
      ask: 'Double the density of the fluid and leave her density alone. What happens to the submerged fraction?',
      apply(s) { s.rhoF *= 2; },
      watch: [{ id: 'fraction', label: 'the submerged fraction', get: (c) => c.fraction }],
      mode: 'factor',
      factors: [2, 1, 0.5, 0.25],
      expect: { fraction: 0.5 },
      why: 'She still has to displace her own weight. A fluid twice as dense supplies that weight in half the volume.',
    },
    {
      id: 'buoy-mass',
      scenario: 'woman',
      ask: 'Double her mass and leave both densities alone. What happens to the submerged fraction, and to the buoyant force?',
      apply(s) { s.mass *= 2; },
      watch: [
        { id: 'fraction', label: 'the submerged fraction', get: (c) => c.fraction },
        { id: 'Fb', label: 'the buoyant force', get: (c) => c.Fb },
      ],
      mode: 'factor',
      factors: [4, 2, 1, 0.5],
      expect: { fraction: 1, Fb: 2 },
      why: 'The fraction is a ratio of densities. Mass is not in it. She still floats, so the buoyant force equals the new weight and it doubles.',
    },
  ],
  recompute(state, computed) {
    state.rhoObj = Math.max(state.rhoObj, 1);
    state.rhoF = Math.max(state.rhoF, 1);
    state.mass = Math.max(state.mass, 0.01);
    state.height = Math.max(state.height, 0.05);
    Object.assign(computed, closed(state));
  },
  second(state) {
    const fraction = Math.min(1, state.rhoObj / state.rhoF);
    const area = (state.mass / state.rhoObj) / state.height;
    const Fb = cylinderBuoyancy(state.rhoF, area, state.height, fraction, G);
    const weight = state.mass * G;
    return {
      fraction,
      V: state.mass / state.rhoObj,
      displaced: fraction * state.mass / state.rhoObj,
      weight,
      Fb,
      apparent: weight - Fb,
    };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const floats = c.fraction < 1;
    const draft = ctx.blind ? -0.3 : h.held ? s.push : draftAt(track(s), s.t);
    const wet = min(1, max(0, draft));
    const bottom = SURFACE - TALL * draft;
    // The body keeps its height in the picture. Its width follows its volume.
    const half = min(1.05, max(0.3, (0.5 * TALL * sqrt(c.V / s.height)) / s.height));
    for (const [id, o] of Object.entries(h.bodies)) o.visible = id === s.scenarioId;
    const body = h.bodies[s.scenarioId];
    if (s.scenarioId === 'woman') { body.position.set(X, bottom, 0); body.scale.setScalar(TALL); } else { body.position.set(X, bottom + TALL / 2, 0); body.scale.set(2 * half, TALL, 0.7); }
    h.hold.position.set(X, bottom + TALL / 2, 0.4);
    const [x0, x1] = [-3.8, -0.05];
    h.water.draw([[x0, FLOOR, 0.6], [x1, FLOOR, 0.6], [x1, SURFACE, 0.6], [x0, SURFACE, 0.6]]);
    h.glass.draw([[x0, SURFACE + 0.6], [x0, FLOOR], [x1, FLOOR], [x1, SURFACE + 0.6]]);
    h.skin.draw([[x0, SURFACE, 0.62], [x1, SURFACE, 0.62]]);

    const Fb = s.rhoF * c.V * wet * G;
    const most = max(c.weight, s.rhoF * c.V * G);
    const K = 1.3 / most;
    const rests = !floats && draft >= DEEP - 1e-6;
    const y = bottom + TALL / 2;
    h.W.set(v3(X - 0.16, y, 1), v3(0, -1, 0), c.weight * K, `W ${fmt(c.weight, 3)} N`, v3(rests ? -0.85 : -0.75, rests ? 0.6 : 0.1, 0));
    h.B.set(v3(X + 0.16, y, 1), v3(0, 1, 0), Fb * K, `B ${fmt(Fb, 3)} N`, v3(0.75, 0, 0));
    if (rests) h.N.set(v3(X + 0.45, FLOOR, 1), v3(0, 1, 0), max(0.2, c.apparent * K), `N ${fmt(c.apparent, 3)} N`, v3(0.72, 0, 0)); else h.N.hide();

    // Beside the tank: a body of water as wide as this one, and as tall as the part that is under.
    const w = s.scenarioId === 'woman' ? 0.3 : half;
    h.aside.o.visible = wet > 0.005;
    h.aside.draw([[PAIR - w, 0.3], [PAIR + w, 0.3], [PAIR + w, 0.3 + TALL * wet], [PAIR - w, 0.3 + TALL * wet]]);
    h.rim.draw([[PAIR - w, 0.3 + TALL], [PAIR - w, 0.3], [PAIR + w, 0.3], [PAIR + w, 0.3 + TALL]]);
    tags.title.position.set(PAIR, 0.3 + TALL + 0.3, 0);
    stage.say(tags.aside, `${fmt(c.V * wet, 3)} m³ weighs ${fmt(Fb, 3)} N`);
    tags.aside.position.set(PAIR, 0.02, 0);
    stage.say(tags.part, wet >= 1 ? 'all of it is under' : `${fmt(100 * wet, 3)}% is under`);
    tags.part.position.set((x0 + x1) / 2, SURFACE + 0.92 + (bottom + TALL > SURFACE + 0.7 ? 1.0 : 0), 0);

    const { unit, times } = shortUnit(most, 'N');
    win.label({ y: { unit, times } });
    const far = DEEP * s.height;
    win.fit({ x: [0, 1.02 * far], y: [0, 1.15 * most] });
    win.face(ctx);
    const at = (x, F) => [win.X(x), win.Y(F), 0.05];
    const full = s.rhoF * c.V * G;
    h.lines[0].draw([at(0, 0), at(s.height, full), at(1.02 * far, full)]);
    h.lines[1].draw([at(0, c.weight), at(1.02 * far, c.weight)]);
    const d = min(far, max(0, draft * s.height));
    h.now.draw([[win.X(d), win.at.y[0], 0.03], [win.X(d), win.at.y[1], 0.03]]);
    h.dot.position.set(win.X(d), win.Y(Fb), 0.1);
    const above = full > c.weight;
    tags.b.position.set(win.X(0.88 * far), win.Y(full) + (above ? 0.22 : -0.22), 0);
    tags.w.position.set(win.X(0.88 * far), win.Y(c.weight) + (above ? -0.22 : 0.22), 0);
    tags.hint.position.set(-1.9, 4.0, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law() {
    return [
      String.raw`F_B = \rho_{\mathrm{f}} V_{\mathrm{sub}} g`,
      String.raw`\dfrac{V_{\mathrm{sub}}}{V} = \dfrac{\rho}{\rho_{\mathrm{f}}}`,
    ];
  },
  readoutCells(state, computed) {
    return [
      ['Submerged fraction', fmt(computed.fraction, 3)],
      ['Buoyant force', `${fmt(computed.Fb)} N`],
      ['Weight', `${fmt(computed.weight)} N`],
      ['Apparent weight', `${fmt(computed.apparent)} N`],
      ['Volume', `${fmt(computed.V)} m³`],
      ['Displaced volume', `${fmt(computed.displaced)} m³`],
    ];
  },
  coach(state, computed) {
    const floating = computed.fraction < 1;
    return {
      title: floating ? 'It sinks until the forces match' : 'The fluid cannot hold it',
      body: [
        floating
          ? String.raw`The density ratio is $${fmt(computed.fraction, 3)}$. The buoyant force is $${fmt(computed.Fb)}$ N, the same as the weight. Apparent weight is zero while it floats. Pushed deeper, it displaces more than its weight, so it comes back up.`
          : String.raw`The object is denser than the fluid, so the displaced volume is the whole of it and it rests on the bottom. The buoyant force is $${fmt(computed.Fb)}$ N and the apparent weight is $${fmt(computed.apparent)}$ N.`,
      ],
    };
  },
});
