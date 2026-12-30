/**
 * Application lab: a car hits a parked truck, and the truck’s skid gives the speeds.
 * Shows that a skid length is a speed, and momentum then gives the car’s speed before the hit.
 *
 * The truck stops under friction, so v = √(2μgd). The book’s reading is that the car stops and the
 * truck takes all the momentum. A second reading is that they stick and skid together. The check
 * steps the skid and searches for the speed whose distance is the measured one, and checks the
 * work of friction against the truck’s kinetic energy.
 * Numbers from OpenStax University Physics Vol. 1 §9.4, "Analyzing a Car Crash": 1200 kg, 3000 kg,
 * 10 m, μ = 0.62. The book rounds √(2μgd) to 11.0 m/s and prints 27.5 m/s for the car.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { WHITE, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createBody, v3 } from '../scene/bodies.js';
import { defineScene, watchSpeed } from '../scene/lab.js';
import { fmt } from './define.js';

const { max, min, round, sqrt } = Math;
const MODELS = [['stop', 'The car stops, the truck skids'], ['stick', 'They stick and skid as one']];

const scenarios = [
  { id: 'book', short: 'Truck', name: '1200 kg into a parked 3000 kg truck, 10 m, μ = 0.62', model: 'stop', mc: 1200, mt: 3000, d: 10, mu: 0.62 },
  { id: 'stick', short: 'Stuck', name: 'The same crash, if they had stuck', model: 'stick', mc: 1200, mt: 3000, d: 10, mu: 0.62 },
  { id: 'long', short: 'Long skid', name: 'A longer skid, 20 m', model: 'stop', mc: 1200, mt: 3000, d: 20, mu: 0.62 },
];

function skidDistance(speed, mu) {
  if (!(speed > 0)) return 0;
  const a = -mu * G;
  const n = 2000;
  const dt = (-speed / a) / n;
  let x = 0;
  let vel = speed;
  for (let i = 0; i < n; i += 1) {
    x += (vel + 0.5 * a * dt) * dt;
    vel += a * dt;
  }
  return x;
}

/** The speed whose stepped skid equals the measured length. */
function speedFromSkid(mu, d) {
  let lo = 0;
  let hi = 1;
  while (skidDistance(hi, mu) < d) hi *= 2;
  for (let i = 0; i < 50; i += 1) {
    const mid = 0.5 * (lo + hi);
    if (skidDistance(mid, mu) < d) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

function fromSpeed(state, vT) {
  const vC = state.model === 'stick' ? ((state.mc + state.mt) / state.mc) * vT : (state.mt / state.mc) * vT;
  const work = state.mu * state.mt * G * state.d;
  const K = 0.5 * state.mt * vT * vT;
  return { vT, vC, work, K };
}

function closed(state) {
  return fromSpeed(state, Math.sqrt(2 * state.mu * G * state.d));
}

function searched(state) {
  return fromSpeed(state, speedFromSkid(state.mu, state.d));
}

/** The road before the hit, as a share of the skid. */
const BEFORE = 0.32;
/** Seconds before the hit and after it, and where things are at time t. x = 0 is the spot of the hit. */
function motion(s) {
  const { vT, vC } = closed(s);
  const a = s.mu * G;
  const lead = (BEFORE * s.d) / vC;
  const T = vT / a;
  return {
    lead, end: lead + T,
    at(t) {
      if (t < lead) return { hit: false, car: vC * (t - lead), truck: 0, v: vC };
      const q = min(T, t - lead);
      const x = vT * q - 0.5 * a * q * q;
      return { hit: true, car: s.model === 'stick' ? x : 0, truck: x, v: max(0, vT - a * q) };
    },
  };
}
const base = clock({ end: (s) => motion(s).end });
const time = { ...base, pace(s) { s.run.speed = watchSpeed(motion(s).end, 3.5, 7); } };

const ROAD = 2.0;
const [CAR, TRUCK] = [1.05, 1.55];
const ZERO = -1.75;
const LOW = -3.2;

function build(ctx) {
  const stage = createStage(ctx);
  const knob = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshBasicMaterial({ color: M.red })));
  return {
    stage, knob, hold: grip(knob, 0.5),
    car: createBody(stage, 'carSide', 0x3f8fb5), truck: createBody(stage, 'truckSide', 0xb98436),
    road: createLines(stage, { width: 4, opacity: 0.8, most: 1 }), skid: createLines(stage, { color: 0x8a8580, width: 7, opacity: 0.9, most: 2 }),
    tape: createLines(stage, { color: M.red, width: 2, opacity: 0.9, most: 4 }), drop: createLines(stage, { width: 1.2, opacity: 0.4, most: 30 }),
    win: createWindow(stage, { x: { name: 'distance from the hit', unit: 'm', at: [ZERO - 1.4, 3.9], n: 6 }, y: { name: 'speed', unit: 'm/s', at: [LOW, 0.15], n: 5 } }),
    carLine: createLines(stage, { color: M.blue, width: 3.4, opacity: 1, answer: true, most: 4 }), truckLine: createLines(stage, { color: M.gold, width: 3.4, opacity: 1, answer: true, most: 90 }),
    dot: stage.bead(0.12, M.white), v: stage.force(M.white, WHITE, 9), f: stage.force(M.red, CSS.red, 8),
    tags: {
      d: stage.tag('', { cls: 'part', color: CSS.red, rank: 8, given: true }),
      vC: stage.tag('', { cls: 'part', color: CSS.blue, rank: 8, answer: true }), vT: stage.tag('', { cls: 'part', color: CSS.gold, rank: 8, answer: true }),
      hit: stage.tag('', { cls: 'live', rank: 9, answer: true }),
      hint: stage.tag('Drag the end of the skid', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'crash-reconstruction', exam: 'u5', title: 'Crash reconstruction', app: true, scenarios,
  hint: 'Read it backward: the skid gives the speed after the hit, and momentum gives the speed before it.',
  scene: {
    views: { side: { label: 'Side', flat: true, dir: [0, 0, 1], at: [0, -0.15, 0], w: 4.1, h: 4.2 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'x', key: 'd' }],
      down(s, h) { take(s, h); s.t = time.end(s); },
      move(s, h, x) { s.d = min(40, max(1, round(((x - ZERO) / h.scale) * 2) / 2)); s.t = time.end(s); },
      up(s, h) { h.held = false; s.t = 0; time.pace(s); s.run.playing = true; },
    },
  },
  choices: [['model', 'How they leave the hit', MODELS]],
  sliders: [
    ['d', 'Skid length (m)', [1, 40, 0.5], CSS.red],
    ['mu', 'Coefficient of friction', [0.1, 1, 0.01], CSS.red],
    ['mc', 'Mass of the car (kg)', [400, 3000, 50], CSS.blue],
    ['mt', 'Mass of the truck (kg)', [500, 6000, 50], CSS.gold],
  ],
  set(s, key, x) { const share = s.t / time.end(s); s[key] = x; s.t = share * time.end(s); time.pace(s); },
  ...time,
  predictions: [
    {
      id: 'crash-length',
      scenario: 'book',
      ask: 'Double the skid length, at the same friction. What happens to the truck’s speed, and to the car’s speed?',
      apply(s) { s.d *= 2; },
      factors: [1.414, 2, 4],
      watch: [
        { id: 'vT', label: 'the truck’s speed', get: (c) => c.vT, mode: 'factor' },
        { id: 'vC', label: 'the car’s speed', get: (c) => c.vC, mode: 'factor' },
      ],
      expect: { vT: 1.414, vC: 1.414 },
      why: String.raw`The skid speed is $\sqrt{2\mu g d}$. Twice the distance multiplies the speed by $\sqrt{2}$, about 1.414, not by 2. The car’s speed is a fixed multiple of the truck’s, so it scales the same way.`,
    },
    {
      id: 'crash-mass',
      scenario: 'book',
      ask: 'Double the truck’s mass. The car still stops dead. What happens to the two speeds?',
      apply(s) { s.mt *= 2; },
      watch: [
        { id: 'vT', label: 'the truck’s speed', get: (c) => c.vT },
        { id: 'vC', label: 'the car’s speed', get: (c) => c.vC, mode: 'factor' },
      ],
      mode: 'dir',
      expect: { vT: 'same', vC: 2 },
      why: String.raw`The skid speed depends on $\mu$, $g$ and the distance. The mass cancels. In this reading the car’s momentum equals the truck’s, so twice the truck’s mass means twice the car’s speed.`,
    },
    {
      id: 'crash-stick',
      scenario: 'book',
      ask: 'Suppose instead that the car stuck to the truck, and the pair skidded 10 m. What happens to the car’s speed before the hit?',
      apply(s) { s.model = 'stick'; },
      watch: [{ id: 'vC', label: 'the car’s speed before the hit', get: (c) => c.vC }],
      mode: 'dir',
      expect: { vC: 'bigger' },
      why: 'The skid is now the shared speed, not the truck’s alone. The car had to be carrying the momentum of both masses, so its speed before the hit comes out higher.',
    },
  ],
  recompute(state, computed) {
    Object.assign(computed, closed(state));
  },
  second(state) {
    return searched(state);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const go = motion(s);
    const now = go.at(ctx.blind ? 0 : min(go.end, max(0, s.t)));
    if (!h.held) h.scale = 3.95 / s.d;
    const X = (x) => ZERO + x * h.scale;
    h.road.draw([[-4.0, ROAD], [4.0, ROAD]]);
    h.car.place(X(now.car) - CAR / 2, ROAD + 0.03, 0, CAR);
    h.car.roll(now.hit && s.model === 'stop' ? 0 : (now.car * h.scale) / 0.09);
    h.truck.place(X(now.truck) + TRUCK / 2, ROAD + 0.03, 0, TRUCK);
    // The rear wheels start at the hit, so their mark is as long as the skid.
    const w = X(0) + 0.25 * TRUCK;
    const far = ctx.blind ? s.d : now.truck;
    h.skid.draw(...(far > 0 ? [[[w, ROAD - 0.03, 0.2], [w + far * h.scale, ROAD - 0.03, 0.2]]] : []));
    const y = ROAD - 0.42;
    h.tape.draw([[w, y], [w + s.d * h.scale, y]], [[w, y - 0.1], [w, y + 0.1]], [[w + s.d * h.scale, y - 0.1], [w + s.d * h.scale, y + 0.1]]);
    h.knob.position.set(w + s.d * h.scale, y, 0.05);
    h.knob.visible = h.hold.visible = !ctx.blind;
    stage.say(tags.d, `skid ${fmt(s.d, 3)} m`);
    tags.d.position.set(w + 0.5 * s.d * h.scale, y - 0.24, 0);
    const lead = now.hit ? X(now.truck) + TRUCK / 2 : X(now.car) - CAR / 2;
    const long = 1.5 / max(c.vC, c.vT);
    h.v.set(v3(lead - 0.3, ROAD + (now.hit ? 0.95 : 0.68), 0.3), v3(1, 0, 0), now.v * long, `${fmt(now.v, 3)} m/s`, v3(0, 0.27, 0));
    const M_ = s.mt + (s.model === 'stick' ? s.mc : 0);
    h.f.set(v3(X(now.truck) + 0.1, ROAD + 0.12, 0.45), v3(-1, 0, 0), now.hit && now.v > 1e-6 ? 0.75 : 0, `μmg ${fmt(s.mu * M_ * G, 3)} N`, v3(-0.55, -0.27, 0));

    // Speed against place, on the same scale as the road above it.
    const top = 1.22 * max(c.vC, c.vT);
    if (!h.held) win.fit({ x: [(win.at.x[0] - ZERO) / h.scale, (win.at.x[1] - ZERO) / h.scale], y: [0, top] }, true);
    win.face(ctx);
    const Y = (v) => min(win.at.y[1], win.Y(v));
    const stuck = s.model === 'stick';
    h.carLine.draw([[win.at.x[0], Y(c.vC), 0.03], [X(0), Y(c.vC), 0.03], [X(0), Y(stuck ? c.vT : 0), 0.03]]);
    h.truckLine.draw([[X(0), LOW, 0.04], ...Array.from({ length: 81 }, (_, i) => { const x = (s.d * i) / 80; return [X(x), Y(sqrt(max(0, c.vT * c.vT - 2 * s.mu * G * x))), 0.04]; })]);
    const spot = now.hit ? [X(now.truck), Y(now.v)] : [X(now.car), Y(c.vC)];
    h.dot.position.set(...spot, 0.06);
    h.dot.visible = spot[0] >= win.at.x[0];
    stage.say(tags.vC, `car ${fmt(c.vC, 3)} m/s`);
    tags.vC.position.set(X(0) - 0.72, Y(c.vC) + 0.22, 0);
    stage.say(tags.vT, `${stuck ? 'both' : 'truck'} ${fmt(c.vT, 3)} m/s`);
    tags.vT.center.set(0, 0.5);
    tags.vT.position.set(X(0) + 0.35, Y(c.vT) + 0.12, 0);
    stage.say(tags.hit, `${fmt(s.mc, 4)} × ${fmt(c.vC, 3)} = ${fmt(stuck ? s.mc + s.mt : s.mt, 4)} × ${fmt(c.vT, 3)} kg·m/s`);
    tags.hit.position.set(1.4, 0.0, 0);
    stage.show(tags.hit, now.hit);
    tags.hint.position.set(2.0, 3.75, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law(state) {
    const share = state.model === 'stick' ? String.raw`m_c v_c = (m_c+m_t)v_t` : String.raw`m_c v_c = m_t v_t`;
    return [String.raw`v_t = \sqrt{2\mu g d}`, share];
  },
  readoutCells(_state, computed) {
    return [
      ['Truck speed after', `${fmt(computed.vT)} m/s`],
      ['Car speed before', `${fmt(computed.vC)} m/s`],
      ['Work by friction', `${fmt(computed.work)} J`],
      ['Truck kinetic energy', `${fmt(computed.K)} J`],
    ];
  },
  coach(state, computed) {
    const reading = state.model === 'stick'
      ? 'This reading locks the car to the truck. The skid speed is the shared speed, so the car was faster before the hit than if it had stopped dead.'
      : 'In this reading the car stops dead, and the truck carries the whole momentum away into the skid.';
    return {
      title: 'A skid is a speed',
      body: [
        String.raw`Friction $\mu = ${fmt(state.mu, 2)}$ over $${fmt(state.d)}$ m means the truck was moving at $${fmt(computed.vT)}$ m/s just after the hit. The car’s speed before it was $${fmt(computed.vC)}$ m/s.`,
        reading,
        String.raw`<b>What the model leaves out.</b> A real skid is not one constant $\mu$, the vehicles can spin, and energy also goes into bending metal.`,
      ],
    };
  },
});
