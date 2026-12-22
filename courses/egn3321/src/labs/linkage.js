/**
 * Shows the speed of a falling rod as the energy it has gained. The rod swings on a pin, or slides with its ends in two
 * slots. Under every angle the blue curve is the energy the weight and the spring still hold. The yellow line is the
 * total. The gap between them is ½Iω², with I about the one point of the rod that is at rest: the pin, or the
 * instantaneous centre in the corner of the slots.
 *
 * compute() steps the equation of motion in time. verify() uses T₁ + V₁ = T₂ + V₂ in closed form, and works the kinetic
 * energy out again from the speeds of many small pieces of the rod.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { fallRun } from '@flux/subjects/mechanics/energy-runs.js';
import { pinnedRelease, slotRelease } from '@flux/subjects/mechanics/rigid-energy.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { signed, steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip, iron, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total } from '../scene/lab.js';
import { WHITE, createLink, take } from '@flux/shells/scene/parts.js';
import { arc, createLines, v3 } from '@flux/shells/scene/bodies.js';
import { fig } from '../ui/format.js';

const { PI, abs, asin, atan2, ceil, cos, floor, hypot, max, min, round, sin } = Math;
const DEG = PI / 180;
const N = 200;
const FAR = 30;
const base = { mode: 'bar', mass: 4, length: 2, from: 90, kappa: 0, rest: 0, k: 0, t: 0, asks: '' }; // asks: a slider that is itself the answer to a problem
const scenarios = [
  { id: 'bar', short: 'On a pin', name: 'A bar on a pin, let go level', ...base },
  { id: 'couple', short: 'With a coil', name: 'The same bar with a torsional spring at the pin', ...base, kappa: 15 },
  { id: 'slots', short: 'In two slots', name: 'A rod with its foot in the floor slot and its top in the wall slot', ...base, mode: 'slots', mass: 3, length: 1.5, from: 60 },
  { id: 'spring', short: 'With a spring', name: 'The same rod with a spring from the corner to its foot', ...base, mode: 'slots', mass: 3, length: 1.5, from: 60, k: 40 },
];
const isSlots = (s) => s.mode === 'slots';
const cache = { key: '', run: null };
function runOf(s) {
  const key = [s.mode, s.mass, s.length, s.from, s.kappa, s.rest, s.k].join();
  if (key !== cache.key) Object.assign(cache, { key, run: fallRun({ mode: s.mode, m: s.mass, L: s.length, from: s.from, kappa: s.kappa, rest: s.rest, k: isSlots(s) ? s.k : 0 }) });
  return cache.run;
}
const end = (s) => runOf(s).T;
const time = clock({ end });
const pace = (s) => { s.run.speed = min(1, end(s) / 3.5); };

const PIN = [0, 0.35];
const CORNER = [-2.05, -2];
/** The rod's ends, its middle and its point at rest, in metres. */
function placeOf(s, a) {
  const L = s.length;
  if (!isSlots(s)) return { P: [0, 0], Q: [L * sin(a), -L * cos(a)], G: [(L / 2) * sin(a), (-L / 2) * cos(a)], C: [0, 0] };
  const [x, y] = [L * cos(a), L * sin(a)];
  return { P: [x, 0], Q: [0, y], G: [x / 2, y / 2], C: [x, y] };
}
/** The velocity of a place on the rod: square to its line from the point at rest. */
function speedOf(s, a, w, X) {
  const { C } = placeOf(s, a);
  // Falling in the slots turns the rod the other way round from its angle with the floor.
  const spin = isSlots(s) ? -w : w;
  return [-spin * (X[1] - C[1]), spin * (X[0] - C[0])];
}

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, { x: { name: 'angle', unit: '°', at: [FAR - 4, FAR + 3.4] }, y: { name: 'energy', unit: 'J', at: [-2.4, 2.3] } });
  const line = (color, width, opacity, answer = false, most = 200) => createLines(stage, { color, width, opacity, answer, most });
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  const ball = (r, m) => stage.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m));
  const knob = ball(0.13, new THREE.MeshBasicMaterial({ color: M.yellow }));
  return {
    stage, win, knob, hold: grip(knob, 0.5), rod: stage.add(new THREE.Mesh(new THREE.BoxGeometry(1, 0.17, 0.17), steel())), hub: ball(0.12, iron()), foot: ball(0.11, iron()),
    middle: stage.bead(0.07, M.blue), centre: stage.bead(0.1, M.teal), slots: line(M.white, 3, 0.8), ghost: line(M.white, 1.6, 0.4), coil: line(M.gold, 2.8, 0.95), way: line(M.white, 1.4, 0.32),
    spokes: line(M.teal, 1.8, 0.7, true), round: line(M.teal, 1.5, 0.5, true),
    v: [stage.force(M.white, WHITE, 9), stage.force(M.white, WHITE, 6), stage.force(M.white, WHITE, 6)],
    curve: line(M.blue, 3.2, 0.95, true), hills: line(M.blue, 1.5, 0.5, true), level: line(M.yellow, 3, 0.95, true), gap: createLink(stage, { width: 5, opacity: 0.95 }), under: createLink(stage, { color: M.blue, width: 5, opacity: 0.7 }), trace: createTrace(stage, N + 1, M.white),
    tags: {
      angle: tag(6, { given: true, color: CSS.yellow }), size: tag(5, { given: true }), spring: tag(5, { given: true, color: CSS.gold }), centre: tag(7, { answer: true, color: CSS.teal }), hint: stage.tag('Lift it, and let go', { cls: 'hint', rank: 10 }),
      gap: tag(9, { answer: true, color: WHITE }), curve: tag(6, { answer: true, color: CSS.blue }), level: tag(7, { answer: true, color: CSS.yellow }),
    },
    offered: true,
  };
}
/** Work, with a true minus sign, and nothing at all below a millijoule. */
const done = (U) => (abs(U) < 1e-3 ? '0 J' : `${signed(Number(U.toPrecision(3)))} J`);
const joules = (E) => (abs(E) >= 10000 ? `${fig(E / 1000)} kJ` : `${fig(E)} J`);

export default defineScene({
  id: 'linkage', exam: 'u7', title: 'Falling rod', hint: 'Lift the rod by its yellow end and let go.', gapLimit: 1e-6, scenarios,
  scene: {
    views: { swing: { label: 'The rod', flat: true, dir: [0, 0, 1], at: [0, 0, 0], w: 4.4, h: 3.15 }, energy: { label: 'Energy against angle', flat: true, dir: [0, 0, 1], at: [FAR - 0.2, -0.2, 0], w: 5.1, h: 3.6 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'xy' }],
      down(s, h) { take(s, h); s.t = 0; },
      move(s, h, at) {
        s.t = 0;
        // In the slots the hand has the top end, which can only go up and down.
        if (isSlots(s)) { s.from = min(85, max(5, round(asin(min(1, max(0, (at.y - CORNER[1]) / (h.K * s.length)))) / DEG))); return; }
        const a = round(atan2(at.x - PIN[0], -(at.y - PIN[1])) / DEG);
        // Straight up it would balance for ever, so it stays a little to one side.
        s.from = abs(a) > 175 ? 175 * Math.sign(a || 1) : a;
      },
      up(s, h) { h.held = false; pace(s); runOn(s); },
    },
  },
  sliders: [
    ['from', 'Let go from (°)', (s) => (isSlots(s) ? [5, 85, 1] : [-175, 175, 1]), CSS.yellow], ['kappa', 'Torsional spring κ (N·m/rad)', [0, 40, 0.5], CSS.gold], ['rest', 'The coil is slack at (°)', [-90, 90, 1], CSS.gold], ['k', 'Spring k (N/m)', [0, 100, 1], CSS.gold],
    ['mass', 'Mass (kg)', [1, 10, 0.5], CSS.blue], ['length', 'Length (m)', [0.5, 3, 0.1]],
  ],
  set(s, key, v) { s[key] = v; s.t = min(s.t, end(s)); pace(s); },
  hidden: (s, key) => key === s.asks || (key === 'k' ? !isSlots(s) || s.scenarioId === 'slots' : key === 'kappa' || key === 'rest' ? isSlots(s) || s.scenarioId === 'bar' : false),
  note: 'Teal is the point of the rod that is at rest. Every place on the rod moves square to its line from there, and faster the farther it is.',
  ...time,
  pace,
  sweep: (s) => ({ key: 'from', lo: isSlots(s) ? 5 : -170, hi: isSlots(s) ? 85 : 170 }),
  compute(s) {
    const r = runOf(s);
    const t = min(max(s.t, 0), r.T);
    const q = r.at(t);
    const now = placeOf(s, q.theta);
    const v = (X) => hypot(...speedOf(s, q.theta, q.omega, X));
    const start = r.at(0);
    const low = isSlots(s) ? r.at(r.T) : r.at(r.timeAt(0) ?? r.T / 2);
    return {
      t, tEnd: r.T, theta: q.theta / DEG, omega: abs(q.omega), turning: isSlots(s) ? -q.omega : q.omega, alpha: abs(q.alpha), vG: v(now.G), vP: v(now.P), vQ: v(now.Q), T: q.K, Vg: q.Vg, Vs: q.Vs, E: r.E, I: r.I,
      gravity: start.Vg - q.Vg, work: start.Vs - q.Vs, wLow: abs(low.omega), vEnd: s.length * abs(low.omega), tLow: r.timeAt(0) ?? -1, reaches: r.timeAt(0) !== null, stop: r.stop / DEG, still: r.still,
    };
  },
  verify(s, c) {
    // The energy equation, from the release to here, and the energy of the rod piece by piece.
    const ref = isSlots(s)
      ? slotRelease({ mass: s.mass, length: s.length, theta1Deg: s.from, theta2Deg: c.theta, k: s.k, rest: s.length })
      : pinnedRelease({ mass: s.mass, length: s.length, theta1Deg: s.from, theta2Deg: c.theta, kappa: s.kappa, restDeg: s.rest });
    let sum = 0;
    const now = placeOf(s, c.theta * DEG);
    for (let i = 0; i < 400; i++) { const f = (i + 0.5) / 400; const X = now.P.map((p, j) => p + f * (now.Q[j] - p)); sum += 0.5 * (s.mass / 400) * hypot(...speedOf(s, c.theta * DEG, c.turning, X)) ** 2; }
    const size = max(c.E, 1e-6);
    // Another place on the run too, so that the check bites when the clock stands at the start.
    const r = runOf(s);
    const half = r.at(0.37 * r.T);
    return max(abs(c.T - (ref.reaches ? ref.T : 0)) / size, abs(sum - c.T) / size, abs(half.K + half.Vg + half.Vs - r.E) / size);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const r = runOf(s);
    const slots = isSlots(s);
    const q = r.at(ctx.blind ? 0 : c.t);
    const O = slots ? CORNER : PIN;
    const K = (slots ? 3.95 : 2.15) / s.length;
    if (!h.held) h.K = K;
    const at = ([x, y], z = 0) => [O[0] + K * x, O[1] + K * y, z];
    const now = placeOf(s, q.theta);
    const [P, Q] = [at(now.P), at(now.Q)];
    h.rod.position.set((P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2, 0);
    h.rod.scale.x = K * s.length;
    h.rod.rotation.z = atan2(Q[1] - P[1], Q[0] - P[0]);
    h.hub.position.set(P[0], P[1], 0.1);
    h.foot.visible = slots;
    h.foot.position.set(Q[0], Q[1], 0.1);
    h.knob.position.set(Q[0], Q[1], 0.45);
    h.knob.visible = h.hold.visible = !ctx.blind;
    h.middle.position.set(...at(now.G, 0.3));
    const first = placeOf(s, s.from * DEG);
    h.ghost.draw([at(first.P, -0.3), at(first.Q, -0.3)]);
    h.ghost.o.visible = !ctx.blind && abs(q.theta - s.from * DEG) > 0.1;
    // Two slots: a floor and a wall, each a pair of lines.
    const long = 1.12 * s.length;
    h.slots.draw(...(slots ? [0.11, -0.11].flatMap((e) => [[[O[0] - 0.11, O[1] + e, -0.2], [O[0] + K * long, O[1] + e, -0.2]], [[O[0] + e, O[1] - 0.11, -0.2], [O[0] + e, O[1] + K * long, -0.2]]]) : []));
    h.way.draw(...(slots ? [arc(O[0], O[1], (K * s.length) / 2, 0, PI / 2, 40)] : [arc(O[0], O[1], K * s.length, 0, 2 * PI, 72)]));
    h.way.o.visible = !ctx.blind;
    // The spring: a coil at the pin that winds with the angle, or a zigzag along the floor.
    if (slots && s.k > 0) {
      const X = K * now.P[0] - 0.12;
      h.coil.draw(Array.from({ length: 21 }, (_, i) => [O[0] + (X * i) / 20, O[1] + (i === 0 || i === 20 ? 0 : i % 2 ? 0.17 : -0.17), 0.25]));
    } else if (!slots && s.kappa > 0) {
      const turn = q.theta - s.rest * DEG;
      h.coil.draw(Array.from({ length: 91 }, (_, i) => { const f = i / 90; const a = -PI / 2 + s.rest * DEG + PI + f * (4 * PI + turn - PI); const d = 0.16 + 0.34 * f; return [O[0] + d * cos(a), O[1] + d * sin(a), 0.25]; }));
    } else h.coil.draw();

    // Speeds, square to the spokes from the point at rest.
    const C = at(now.C, 0.35);
    h.centre.position.set(...C);
    h.centre.visible = !ctx.blind;
    const spokes = slots ? [now.P, now.Q, now.G] : [];
    h.spokes.draw(...spokes.map((X) => [C, at(X, 0.3)]));
    const far = s.length;
    const F = 1.55 / max(1e-6, far * max(c.wLow, ...[0.25, 0.5].map((f) => abs(r.at(f * r.T).omega))));
    [[now.G, 'vG'], [now.P, 'vP'], [now.Q, 'vQ']].forEach(([X, key], i) => {
      const u = speedOf(s, q.theta, q.omega, X);
      const l = hypot(...u);
      const o = h.v[i];
      if (l * F < 0.13 || (key === 'vP' && !slots)) { o.hide(); return; }
      const d = [u[0] / l, u[1] / l];
      // The label stands past the tip, on the side away from the rod.
      const beside = slots ? [v3(-0.8, -0.06, 0), v3(0.42, 0.24, 0), v3(-0.62, 0.15, 0)][i] : null;
      o.set(v3(...at(X, 0.5)), v3(d[0], d[1], 0), l * F, `${steady(l, far * c.wLow)} m/s`, beside ?? v3(0.25 * l * F * d[0] + 0.55 * d[0] + (abs(d[0]) < 0.4 ? 0.5 : 0), 0.25 * l * F * d[1] + 0.3 * d[1], 0));
    });

    const deg = q.theta / DEG;
    stage.say(tags.angle, slots ? `${fig(round(deg))}° from the floor` : `${fig(round(abs(deg)))}° from hanging`);
    tags.angle.position.set(slots ? 2.6 : -3, slots ? 1.5 : 2.75, 0);
    stage.say(tags.size, `${fig(s.length)} m, ${fig(s.mass)} kg`);
    tags.size.position.set(slots ? 2.6 : 3, slots ? 1.1 : 2.75, 0);
    stage.say(tags.spring, slots ? `k ${fig(s.k)} N/m, slack at ${fig(s.length)} m` : `${s.asks ? '' : `κ ${fig(s.kappa)} N·m/rad, `}slack at ${fig(s.rest)}°`);
    tags.spring.position.set(slots ? 0 : -2.7, slots ? -2.65 : -2.6, 0);
    stage.show(tags.spring, slots ? s.k > 0 : s.kappa > 0);
    stage.say(tags.centre, slots ? 'at rest: the centre of the turn' : 'at rest: the pin');
    tags.centre.position.set(...(slots ? [C[0] + 0.95, C[1] + 0.36, 0.3] : [O[0], O[1] + (now.Q[1] > 0.2 ? -0.75 : 0.72), 0.3]));
    stage.show(tags.centre, !ctx.blind && (slots ? c.t < 0.35 * c.tEnd : c.t < 0.1 * c.tEnd));
    tags.hint.position.set(slots ? 1.4 : 0, 2.85, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);

    // The energy at every angle.
    const X = (v) => win.X(v);
    const fresh = h.of !== s.mode;
    h.of = s.mode;
    const wide = slots ? [0, 90] : [-180, 180];
    const V = (a) => r.Vg(a * DEG) + r.Vs(a * DEG);
    const reach = slots ? [0, max(s.from, 10)] : [min(s.from, r.stop / DEG), max(s.from, r.stop / DEG)];
    if (!h.held || fresh) win.fit({ x: slots ? [0, 90] : [30 * floor((reach[0] - 25) / 30), 30 * ceil((reach[1] + 25) / 30)], y: [0, 1.25 * max(r.E, 1e-3)] }, fresh);
    const [x0, x1] = win.goal.x;
    const top = win.goal.y[1];
    const path = (f) => { const list = []; let row = []; for (let i = 0; i <= 90; i++) { const a = x0 + ((x1 - x0) * i) / 90; const y = f(a); if (y <= top && a >= wide[0] && a <= wide[1]) row.push([X(a), win.Y(y), 0.05]); else if (row.length) { list.push(row); row = []; } } if (row.length) list.push(row); return list; };
    h.curve.draw(...path(V));
    h.hills.draw(...(s.kappa > 0 || (slots && s.k > 0) ? path((a) => r.Vg(a * DEG)) : []));
    h.level.draw([[X(reach[0]), win.Y(r.E), 0.06], [X(reach[1]), win.Y(r.E), 0.06]]);
    const y = V(deg);
    const [yV, yE] = [win.Y(y), win.Y(r.E)];
    if (yE - yV > 0.03) h.gap.set([X(deg), yV, 0.1], [X(deg), yE, 0.1]); else h.gap.hide();
    h.under.set([X(deg), win.Y(0), 0.08], [X(deg), max(yV, win.Y(0) + 0.001), 0.08]);
    h.trace.draw([[X(deg), yV, 0.12], [X(deg), yV, 0.12]], 0);
    stage.say(tags.gap, `½Iω² = ${steady(q.K, r.E)} J`);
    tags.gap.position.set(X(deg) + (deg > (x0 + x1) / 2 ? -1.15 : 1.15), (yV + yE) / 2, 0.1);
    stage.show(tags.gap, yE - yV > 0.3);
    stage.say(tags.level, `total ${joules(r.E)}`);
    tags.level.position.set(X(slots ? 0.25 * reach[1] : reach[0] + 0.3 * (reach[1] - reach[0])), yE + 0.24, 0.1);
    stage.say(tags.curve, s.kappa > 0 || (slots && s.k > 0) ? 'weight and spring' : 'weight');
    // Its name stands inside the bowl, above the total, where the curve has climbed past it.
    const past = Array.from({ length: 60 }, (_, i) => reach[1] + i).find((a) => a <= x1 && V(a) > 1.1 * r.E);
    tags.curve.position.set(...(past ? [X(past) - 0.8, win.Y(1.14 * r.E)] : [X(0.4 * reach[1]) + 0.9, win.Y(V(0.4 * reach[1])) - 0.3]), 0.1);
    win.face(ctx);
    return [{ object: h.middle, r: 0.1 }];
  },
  law: (s) => [String.raw`\textcolor{#f4d345}{T_1+V_1}=\tfrac12 ${isSlots(s) ? 'I_{IC}' : 'I_O'}\,\omega^2+\textcolor{#58c4dd}{V}`, isSlots(s) ? String.raw`I_{IC}=\tfrac13mL^2\ \text{ at every angle}` : String.raw`I_O=\tfrac13mL^2`],
  liveRows: (s, c) => term('energy at the start', joules(c.E), CSS.yellow) + term('the weight has done', done(c.gravity), CSS.blue) + ((isSlots(s) ? s.k : s.kappa) > 0 ? term('the spring has done', done(c.work), CSS.gold) : '') + term('kinetic energy', joules(c.T)) + term('I about the point at rest', `${fig(c.I)} kg·m²`, CSS.teal) + term('its middle moves at', `${fig(c.vG)} m/s`) + total('ω', `${fig(c.omega)} rad/s`),
  coach(s, c) {
    const slots = isSlots(s);
    if (c.still) return { title: 'Nothing pulls it round', body: 'Here the turning effects balance, so it stays. Lift it and let go.' };
    if (slots && s.k > 0) return { title: 'The spring pushes the foot out', body: `The spring is as long as the rod when slack, so it is squeezed while the rod is steep. By the floor it has given back all it held, on top of the drop. The rod arrives turning at ${fig(c.wLow)} rad/s.` };
    if (slots) return { title: 'One point is at rest', body: `The foot can only slide along and the top only down, so the rod turns about the far corner. That corner is always half the rod from its middle, so I is ${fig(c.I)} kg·m² at every angle. The gap in energy then gives ω in one line.` };
    if (s.kappa > 0) return c.reaches ? { title: 'The coil adds or takes', body: `The coil holds ½κθ², measured from where it is slack. Unwinding, it gives energy to the bar. Winding up, it takes some. The bar passes the bottom at ${fig(c.wLow)} rad/s.` } : { title: 'The coil stops it early', body: `The coil winds up as the bar falls. It has taken all the energy by ${fig(abs(c.stop))}°, so the bar never hangs straight down.` };
    return { title: 'The mass does not matter', body: `The middle drops, and mg times the drop becomes ½Iω². Both have the mass in them, so it cancels. The bar passes the bottom at ${fig(c.wLow)} rad/s. A longer bar turns more slowly there, but its end moves faster.` };
  },
});
