/**
 * Shows that a particle going round a circle at a steady speed is accelerating, that its
 * acceleration points at the center and not along the motion, that it grows as v²/r, and that a
 * change of speed adds a part along the tangent and tips the acceleration off the radius.
 *
 * The particle moves counterclockwise. The closed form is `circularMotion`: a_c = v²/r = ω²r and
 * a_T = dv/dt = αr. The check writes the position x(t), y(t) = r(cos θ, sin θ) with
 * θ = φ + ωt + ½αt², differentiates it twice numerically, and projects the result on the radius and
 * the tangent.
 *
 * The second circle is drawn by the tip of the velocity when every velocity starts from one point. The
 * velocity runs round it once a lap, so its tip moves at vω, and that speed is the acceleration.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { circularMotion } from '@flux/subjects/mechanics/kinematics.js';
import { RAD_S_PER_RPM } from '@flux/subjects/convert.js';
import { arc, createFlashes, createLines } from '@flux/shells/scene/bodies.js';
import { WHITE, createLink, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createBody, paint, v3 } from '../scene/bodies.js';
import { defineScene } from '../scene/lab.js';
import { fmt } from './define.js';

const { abs, cos, min, round, sin } = Math;
const DEG = Math.PI / 180;
const PINK = '#e07ad0';
/** The road, and below it the circle that the velocity draws. */
const ROAD = { x: 0, y: 1.35, r: 2.25 };
const HODO = { x: 0, y: -2.95, r: 1.05 };

const scenarios = [
  { id: 'roundabout', short: 'Roundabout', name: 'A car on a 20 m roundabout at 10 m/s', body: 'car', r: 20, v: 10, aT: 0, phi: 50 },
  { id: 'jet', short: 'Jet', name: 'A jet turning at 1 g: 134.1 m/s', body: 'jet', r: 1833, v: 134.1, aT: 0, phi: 50 },
  { id: 'speeding', short: 'Speeds up', name: 'Speeding up on a 2 m circle', body: 'bead', r: 2, v: 2.5, aT: 1.5, phi: 50 },
];

/**
 * The moment the numbers are for is t = 0. A steady motion goes round and round through it. With a changing
 * speed the run starts a little before and ends there: `lead` is how long before.
 */
const lead = (s) => {
  const w = s.v / s.r;
  // Up to nine tenths of a lap, and never back past a standstill.
  const stop = s.aT > 0 ? (0.96 * s.v) / s.aT : Infinity;
  const turned = 5.6;
  const al = s.aT / s.r;
  const d = w * w - 2 * al * turned;
  const swept = abs(al) < 1e-12 ? turned / w : d > 0 ? (w - Math.sqrt(d)) / al : Infinity;
  return min(stop, swept);
};
const steady = (s) => abs(s.aT) < 1e-9;
const turn = (s, t) => (s.v / s.r) * t + 0.5 * (s.aT / s.r) * t * t;

function build(ctx) {
  const stage = createStage(ctx);
  const disc = (r, color, z, o = {}) => {
    const m = stage.add(new THREE.Mesh(new THREE.CircleGeometry(r, 96), paint(color, o)));
    m.position.set(ROAD.x, ROAD.y, z);
    return m;
  };
  const road = [disc(ROAD.r + 0.36, 0x33373a, -0.3), disc(ROAD.r - 0.36, 0x24402c, -0.29)];
  const rim = createLines(stage, { width: 1.6, opacity: 0.5, most: 100 });
  const bead = stage.bead(0.17, M.blue, false);
  return {
    stage, road, rim,
    bodies: { car: createBody(stage, 'carTop', 0x4f86a8), jet: createBody(stage, 'planeTop', 0x4f86a8), bead: { o: bead, place: (x, y) => bead.position.set(x, y, 0.1) } },
    hold: grip(stage.bead(0.001, M.white, false), 0.5),
    spoke: createLink(stage, { color: M.white, width: 1.4, opacity: 0.45, answer: false }),
    flashes: createFlashes(stage, { most: 30, color: M.white, r: 0.045 }),
    v: stage.force(M.white, WHITE, 8), a: stage.force(M.pink, PINK, 9),
    ac: stage.force(M.gold, CSS.gold, 6), at: stage.force(M.teal, CSS.teal, 6),
    sweep: createLines(stage, { width: 1.8, opacity: 0.7, answer: true }),
    hodo: createLines(stage, { width: 1.6, opacity: 0.45, answer: true, most: 200 }),
    hv: stage.force(M.white, WHITE, 5), ha: stage.force(M.pink, PINK, 5),
    tags: {
      r: stage.tag('', { rank: 7, given: true }),
      hodo: stage.tag('every velocity, from one point', { cls: 'part', rank: 4, answer: true }),
      hint: stage.tag('Drag it round', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

const log = (key) => ({ get: (s) => Math.log10(s[key]), set: (s, x) => { s[key] = Number((10 ** x).toPrecision(4)); } });
const LOGS = { r: log('r'), v: log('v') };

export default defineScene({
  id: 'circular-motion', exam: 'u2', title: 'Circular motion', scenarios,
  hint: 'The acceleration points at the center. Drag the car round and watch both arrows turn.',
  scene: {
    views: { above: { label: 'From above', flat: true, dir: [0, 0, 1], at: [0, -0.2, 0], w: 3.9, h: 4.3 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'xy' }],
      down(s, h) { take(s, h); s.phi = (((s.phi + turn(s, s.t) / DEG) % 360) + 360) % 360; s.t = 0; },
      move(s, h, at) { s.phi = (round(Math.atan2(at.y - ROAD.y, at.x - ROAD.x) / DEG) + 360) % 360; },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['r', 'Radius (m)', [Math.log10(0.05), Math.log10(3000), 0.001], '', 10],
    ['v', 'Speed at this moment (m/s)', [Math.log10(0.2), Math.log10(300), 0.001], '', 10],
    ['aT', 'Rate the speed changes, dv/dt (m/s²)', [-10, 10, 0.1], CSS.teal],
    ['phi', 'Where on the circle (°)', [0, 360, 1]],
  ],
  get: (s, key) => (LOGS[key] ? LOGS[key].get(s) : s[key]),
  set(s, key, x) {
    if (LOGS[key]) LOGS[key].set(s, x); else s[key] = x;
    if (key === 'phi') Object.assign(s, { t: 0 }).run.playing = false;
    if (!steady(s)) s.t = Math.max(s.t, -lead(s));
  },
  switches: [['parts', 'Parts of a']],
  note: 'The lower circle is the path of the velocity arrow’s tip. The acceleration is how fast that tip moves.',
  end: (s) => (steady(s) ? Infinity : 0),
  pace(s) { s.run.speed = steady(s) ? (2 * Math.PI * s.r) / s.v / 7 : lead(s) / 5; },
  begin(s) { s.t = steady(s) ? 0 : -lead(s); },
  tick(dt, s) {
    if (!s.run.playing) return false;
    this.pace(s);
    s.t += dt * s.run.rate * s.run.speed;
    if (steady(s)) s.t %= (2 * Math.PI * s.r) / s.v;
    else if (s.t >= 0) { s.t = 0; s.run.playing = false; }
    return true;
  },
  replay(s) { if (!steady(s) && s.t >= 0) s.t = -lead(s); },
  predictions: [
    {
      id: 'cm-speed',
      scenario: 'roundabout',
      ask: String.raw`The car goes round the same $20\ \mathrm{m}$ roundabout twice as fast, $20\ \mathrm{m/s}$. What happens to its acceleration and to the time for one lap?`,
      apply(s) { s.v *= 2; },
      watch: [
        { id: 'ac', label: 'the acceleration toward the center', get: (c) => c.ac, mode: 'factor' },
        { id: 'period', label: 'the time for one lap', get: (c) => c.period, mode: 'factor' },
      ],
      expect: { ac: 4, period: 0.5 },
      why: String.raw`Twice the speed turns the velocity twice as fast, and the velocity being turned is twice as long. The two factors multiply: $a_c = v^2/r$ grows four times. The lap is the same $2\pi r$ at twice the speed, so it takes half the time.`,
    },
    {
      id: 'cm-radius',
      scenario: 'roundabout',
      ask: String.raw`Take a roundabout twice as big, $40\ \mathrm{m}$, at the same $10\ \mathrm{m/s}$. What happens to the acceleration?`,
      apply(s) { s.r *= 2; },
      watch: [{ id: 'ac', label: 'the acceleration toward the center', get: (c) => c.ac, mode: 'factor' }],
      expect: { ac: 0.5 },
      why: String.raw`On a wider circle the velocity turns more slowly: $\omega = v/r$ halves. The acceleration is $v\omega$, so it halves too. A gentle curve is easy on the tires for this reason.`,
    },
    {
      id: 'cm-speedup',
      scenario: 'roundabout',
      ask: String.raw`At the moment shown the car still has $10\ \mathrm{m/s}$, but the driver presses the pedal and the speed now grows at $3\ \mathrm{m/s^2}$. What happens to the part of the acceleration that points at the center, and to the angle between $\vec a$ and $\vec v$?`,
      apply(s) { s.aT = 3; },
      watch: [
        { id: 'ac', label: 'the part pointing at the center', get: (c) => c.ac },
        { id: 'angle', label: 'the angle between a and v', get: (c) => c.angleFromV },
      ],
      mode: 'dir',
      expect: { ac: 'same', angle: 'smaller' },
      why: String.raw`The centripetal part depends only on the speed and the radius at this instant, so it stays $v^2/r = 5\ \mathrm{m/s^2}$. Speeding up adds a part along $\vec v$. The total tips forward from the radius, so the angle drops below $90^\circ$: here to $59^\circ$.`,
    },
  ],
  recompute(state, computed) {
    const m = circularMotion({ r: state.r, v: state.v, aT: state.aT });
    computed.omega = m.omega;
    computed.rpm = m.omega / RAD_S_PER_RPM;
    computed.ac = m.ac;
    computed.aT = m.aT;
    computed.a = m.a;
    computed.alpha = m.alpha;
    computed.angleFromV = m.angleFromV;
    computed.period = m.period;
    computed.gs = m.a / G;
  },
  second(state) {
    // Differentiate the position twice, with Richardson's step-halving, and project on the radius
    // and the tangent at the particle.
    const w = state.v / state.r;
    const al = state.aT / state.r;
    const p0 = state.phi * DEG;
    const pos = (t) => {
      const th = p0 + w * t + 0.5 * al * t * t;
      return [state.r * Math.cos(th), state.r * Math.sin(th)];
    };
    // A step near 0.002 of a radian of turn balances truncation (h⁴) against rounding (1/h²).
    const h = 2e-3 / Math.max(1e-6, Math.abs(w), Math.sqrt(Math.abs(al)));
    const d2 = (k) => {
      const f = (n) => (pos(n * h)[k] - 2 * pos(0)[k] + pos(-n * h)[k]) / (n * h) ** 2;
      return (4 * f(1) - f(2)) / 3;
    };
    const ax = d2(0);
    const ay = d2(1);
    const inward = -(ax * Math.cos(p0) + ay * Math.sin(p0));
    const along = -ax * Math.sin(p0) + ay * Math.cos(p0);
    return {
      ac: inward,
      aT: along,
      a: Math.hypot(ax, ay),
      angleFromV: Math.atan2(inward, along) / DEG,
    };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const t = ctx.blind ? 0 : s.t;
    const th = s.phi * DEG + turn(s, t);
    const v = s.v + s.aT * t;
    const now = circularMotion({ r: s.r, v, aT: s.aT });
    const at = (r, u, o = ROAD, z = 0) => v3(o.x + r * cos(u), o.y + r * sin(u), z);
    const [out, along] = [v3(cos(th), sin(th), 0), v3(-sin(th), cos(th), 0)];
    const P = at(ROAD.r, th, ROAD, 0.1);
    const jet = s.body === 'jet';
    for (const m of h.road) m.visible = !jet && s.body !== 'bead';
    h.rim.draw(arc(ROAD.x, ROAD.y, ROAD.r, 0, 2 * Math.PI, 96));
    for (const [k, b] of Object.entries(h.bodies)) {
      b.o.visible = k === (s.body || 'car');
      b.place(P.x, P.y, th + Math.PI / 2, 0.85);
    }
    h.hold.parent.position.copy(P);
    h.spoke.set([ROAD.x, ROAD.y, 0], P.toArray());
    stage.say(tags.r, `r = ${fmt(s.r, 4)} m`);
    tags.r.position.copy(at(ROAD.r * 0.52, th + 0.22));
    // Where it was at equal times. A growing speed spreads them.
    const back = steady(s) ? (2 * Math.PI * s.r) / s.v : lead(s);
    h.flashes.draw((u) => at(ROAD.r + 0.55, s.phi * DEG + turn(s, steady(s) ? u : u - back)).toArray(), back * (steady(s) ? 0.99 : 1), back / 12, steady(s) ? t : t + back);

    // One scale for each kind of arrow, from the moment the numbers are for.
    const vTop = Math.max(s.v, s.v - s.aT * (steady(s) ? 0 : lead(s)));
    const [Kv, Ka] = [1.5 / vTop, 1.35 / Math.max(c.a, 1e-9)];
    const parts = s.show.parts !== false && !steady(s);
    h.v.set(P, along, v * Kv, `${fmt(v, 3)} m/s`, out.clone().multiplyScalar(0.42));
    const a = out.clone().multiplyScalar(-now.ac).addScaledVector(along, s.aT);
    const long = a.length();
    h.a.set(P, a.clone().normalize(), long * Ka, `${fmt(long, 3)} m/s²`, along.clone().multiplyScalar(s.aT < 0 ? -0.55 : 0.55).addScaledVector(out, -0.1));
    if (parts) {
      h.ac.set(P.clone().add(v3(0, 0, 0.02)), out.clone().negate(), now.ac * Ka, `${fmt(now.ac, 3)}`, along.clone().multiplyScalar(-0.35));
      h.at.set(P.clone().add(v3(0, 0, 0.02)), along.clone().multiplyScalar(Math.sign(s.aT)), abs(s.aT) * Ka, `${fmt(abs(s.aT), 3)}`, out.clone().multiplyScalar(-0.3));
    } else { h.ac.hide(); h.at.hide(); }

    // The same velocities drawn from one point. The tip's own velocity is the acceleration.
    const Kh = HODO.r / vTop;
    const tip = (u) => { const [w, q] = [s.v + s.aT * u, s.phi * DEG + turn(s, u) + Math.PI / 2]; return at(w * Kh, q, HODO); };
    const [from, to] = steady(s) ? [0, (2 * Math.PI * s.r) / s.v] : [-lead(s), 0];
    const path = Array.from({ length: 97 }, (_, i) => tip(from + ((to - from) * i) / 96).toArray());
    h.hodo.draw(path);
    const O = v3(HODO.x, HODO.y, 0);
    const Q = tip(t);
    h.hv.set(O, along, v * Kh, '', null);
    h.ha.set(Q, a.clone().normalize(), Math.min(1, long * Ka * 0.65), 'a', along.clone().multiplyScalar(0.25));
    h.sweep.draw(arc(HODO.x, HODO.y, 0.3, th + Math.PI / 2 - 0.5, th + Math.PI / 2, 12));
    tags.hodo.position.set(HODO.x - 2.45, HODO.y + 0.9, 0);
    stage.show(tags.hodo, true);
    tags.hint.position.copy(P).addScaledVector(out, 0.9);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [{ object: h.bodies[s.body || 'car'].o, r: 0.2 }];
  },
  law: () => [
    String.raw`a_c = \dfrac{v^2}{r} = \omega^2 r,\qquad a_T = \dfrac{dv}{dt} = \alpha r`,
    String.raw`|\vec a| = \sqrt{a_c^2 + a_T^2}`,
  ],
  readoutCells(state, computed) {
    return [
      [String.raw`Toward the center, $a_c$`, `${fmt(computed.ac)} m/s²`],
      [String.raw`Total, $|\vec a|$`, `${fmt(computed.a)} m/s²`],
      ['In units of g', `${fmt(computed.gs, 3)} g`],
      [String.raw`Along the motion, $a_T$`, `${fmt(computed.aT)} m/s²`, computed.aT < 0 ? 'warn' : ''],
      [String.raw`Angle between $\vec a$ and $\vec v$`, `${fmt(computed.angleFromV, 4)}°`],
      [String.raw`Angular speed, $\omega$`, `${fmt(computed.omega)} rad/s, ${fmt(computed.rpm)} rpm`],
      ['One lap at this speed', `${fmt(computed.period)} s`],
    ];
  },
  coach(state, computed) {
    const steady = Math.abs(state.aT) < 1e-9;
    const body = [
      String.raw`The speed is $${fmt(state.v, 4)}$ m/s, but the direction of $\vec v$ turns at $\omega = v/r = ${fmt(computed.omega, 4)}$ rad/s. A turning velocity is a changing velocity, so there is an acceleration: $a_c = v\omega = v^2/r = ${fmt(computed.ac, 4)}\ \mathrm{m/s^2}$, toward the center.`,
      steady
        ? String.raw`The speed is steady, so that is all of it. The acceleration is at $90^\circ$ to the velocity, so it turns the motion and never speeds it up.`
        : String.raw`The speed is ${state.aT > 0 ? 'growing' : 'falling'} at $${fmt(Math.abs(state.aT), 3)}\ \mathrm{m/s^2}$, which adds a part along the tangent. The total, $\sqrt{a_c^2 + a_T^2} = ${fmt(computed.a, 4)}\ \mathrm{m/s^2}$, sits $${fmt(computed.angleFromV, 3)}^\circ$ from $\vec v$.`,
      String.raw`<b>What the model leaves out.</b> The particle is a point, and the circle is perfect. A real car on a roundabout follows a path whose radius changes, and the tires have to supply the force for $a_c$. That force is the next unit's work.`,
    ];
    return { title: 'Turning is accelerating', body };
  },
});
