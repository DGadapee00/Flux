/**
 * Shows whether a shove tips a tall body over. It turns about one foot, so its mass centre G climbs an arc. The shove
 * gives it a kinetic energy, and that energy is a height: the yellow line is as high as it could lift G. Under the top
 * of the arc the body rocks back. Over it, the body goes. The white gap from G to the line is the energy still in the
 * motion.
 *
 * compute() uses T₁ + V₁ = T₂ + V₂. verify() steps the moment of the weight about the foot in time, and tries a shove a
 * little under and a little over the critical one.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { tip, tipRun } from '@flux/subjects/mechanics/energy-runs.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip, iron } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total } from '../scene/lab.js';
import { WHITE, createLink, take } from '@flux/shells/scene/parts.js';
import { arc, createLines, v3 } from '@flux/shells/scene/bodies.js';
import { fig } from '../ui/format.js';

const { PI, abs, atan2, cos, hypot, max, min, round, sin, sqrt } = Math;
const DEG = PI / 180;
const N = 160;
const FAR = 30;
const FLOOR = -2.15;
const base = { uniform: false, t: 0 };
const scenarios = [
  { id: 'squat', short: 'Squat', name: 'A squat machine, shoved', m: 600, h: 1.5, b: 2, kG: 1.5, w0: 1, ...base },
  { id: 'tall', short: 'Tall, narrow', name: 'A tall cabinet on a narrow base', m: 1200, h: 4, b: 1.5, kG: 2.5, w0: 0.5, ...base },
  { id: 'wide', short: 'Tall, wide', name: 'The same cabinet on a wide base', m: 1200, h: 4, b: 3, kG: 2.5, w0: 0.5, ...base },
  { id: 'box', short: 'A full crate', name: 'A crate, as dense at its edges as in its middle', m: 90, h: 0.9, b: 0.4, kG: hypot(0.9, 0.4) / sqrt(3), w0: 1, ...base, uniform: true },
];
const spec = (s) => ({ m: s.m, h: s.h, b: s.b, kG: s.kG, w0: s.w0 });
/** A full box has k² = (w² + H²)/12, which is a third of the square of half its diagonal. */
const fill = (s) => { if (s.uniform) s.kG = hypot(s.b, s.h) / sqrt(3); };
const cache = { key: '', run: null };
function runOf(s) {
  const key = [s.h, s.b, s.kG, s.w0, s.m].join();
  if (key !== cache.key) Object.assign(cache, { key, run: tipRun(spec(s)) });
  return cache.run;
}
const end = (s) => runOf(s).T;
const time = clock({ end });
const pace = (s) => { s.run.speed = min(1, end(s) / 3.5); };
/** The arrow is this long for each rad/s. */
const SHOVE = 1.1;

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, { x: { name: 'tilt', unit: '°', at: [FAR - 4, FAR + 3.4] }, y: { name: 'energy', unit: 'J', at: [-2.4, 2.3] } });
  const line = (color, width, opacity, answer = false, most = 200) => createLines(stage, { color, width, opacity, answer, most });
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  const ball = (r, m, answer = false) => stage.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m), answer);
  const knob = ball(0.12, new THREE.MeshBasicMaterial({ color: M.yellow }));
  const middle = ball(0.11, new THREE.MeshBasicMaterial({ color: M.blue }));
  const skin = stage.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.6), new THREE.MeshBasicMaterial({ color: 0xc9c3bd, transparent: true, opacity: 0.13, depthWrite: false })));
  return {
    stage, win, knob, middle, skin, hold: grip(knob, 0.5), pull: grip(middle, 0.45),
    foot: ball(0.09, iron()), pivot: ball(0.1, new THREE.MeshBasicMaterial({ color: M.teal }), true),
    floor: line(M.white, 3, 0.85), edge: line(M.white, 2.8, 0.9), ghost: line(M.white, 1.5, 0.35), shove: stage.force(M.yellow, CSS.yellow, 9),
    climb: line(M.blue, 3, 0.95, true), ahead: line(M.blue, 1.8, 0.4, true), spoke: line(M.teal, 1.8, 0.7, true), top: line(M.white, 1.4, 0.4, true),
    reach: line(M.yellow, 3, 0.95, true), gap: createLink(stage, { width: 5, opacity: 0.95 }),
    curve: line(M.blue, 3.2, 0.95, true), level: line(M.yellow, 3, 0.95, true), hill: line(M.white, 1.4, 0.4, true), left: createLink(stage, { width: 5, opacity: 0.95 }), under: createLink(stage, { color: M.blue, width: 5, opacity: 0.7 }), dot: stage.bead(0.11, M.white),
    tags: {
      size: tag(5, { given: true }), shove: tag(9, { given: true, color: CSS.yellow }), hint: stage.tag('', { cls: 'hint', rank: 10 }), reach: tag(8, { answer: true, color: CSS.yellow }), top: tag(7, { answer: true, color: WHITE }), tilt: tag(6, { answer: true, color: WHITE }),
      gap: tag(9, { answer: true, color: WHITE }), curve: tag(6, { answer: true, color: CSS.blue }), level: tag(8, { answer: true, color: CSS.yellow }), hill: tag(7, { answer: true, color: WHITE }),
    },
    offered: true,
  };
}
const joules = (E) => (abs(E) >= 10000 ? `${fig(E / 1000)} kJ` : `${fig(E)} J`);

export default defineScene({
  id: 'tipover', exam: 'u7', title: 'Tipping', hint: 'Shove harder by the end of the yellow arrow, or pull the middle along its arc.', gapLimit: 1e-6, scenarios,
  scene: {
    views: { side: { label: 'The machine', flat: true, dir: [0, 0, 1], at: [0, 0, 0], w: 4.4, h: 3.15 }, energy: { label: 'Energy against tilt', flat: true, dir: [0, 0, 1], at: [FAR - 0.2, -0.2, 0], w: 5.1, h: 3.6 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'x', shove: true }, { grip: h.pull, track: () => ({ points: h.way, i: h.now }) }],
      down(s, h, { shove }) { take(s, h); h.shoving = shove; if (shove) s.t = 0; },
      move(s, h, at, { shove }) {
        if (!shove) { s.t = h.when[round(at)] ?? 0; return; }
        s.w0 = min(3, max(0.05, round((100 * (h.corner - (at.x ?? at))) / SHOVE) / 100));
        s.t = 0;
      },
      up(s, h, { shove } = {}) { h.held = false; if (shove ?? h.shoving) { pace(s); runOn(s); } h.shoving = false; },
    },
  },
  sliders: [
    ['w0', 'The shove: ω at the start (rad/s)', [0.05, 3, 0.01], CSS.yellow], ['b', 'Foot to the middle b (m)', [0.3, 4, 0.1]], ['h', 'Height of G h (m)', [0.5, 5, 0.1], CSS.blue], ['kG', 'Radius of gyration k (m)', [0.3, 3, 0.1]], ['m', 'Mass (kg)', [50, 3000, 10]],
  ],
  set(s, key, v) { s[key] = v; fill(s); s.t = min(s.t, end(s)); pace(s); },
  hidden: (s, key) => key === 'kG' && s.uniform,
  note: 'The yellow line is how high the shove could lift the middle. Blue is how high it has climbed. White is the energy it still has in its motion, as a height.',
  ...time,
  pace,
  sweep: () => ({ key: 'w0', lo: 0.05, hi: 3 }),
  compute(s) {
    const run = runOf(s);
    const c = tip(spec(s));
    const t = min(max(s.t, 0), run.T);
    const q = run.at(t);
    const V = s.m * G * q.rise;
    return { ...c, thetaMaxDeg: c.thetaMax / DEG, phi0Deg: c.phi0 / DEG, t, tEnd: run.T, theta: q.theta / DEG, omega: q.omega, rise: q.rise, V, T: c.T0 - V };
  },
  verify(s, c) {
    const run = runOf(s);
    // Where the stepped motion turns back, against how high the energy says it can go.
    const turn = c.tips ? 0 : abs(run.at(run.T / 2).rise - c.lift) / c.dh;
    // Either side of the critical shove, the stepped motion must do what the energy says.
    const sides = [0.99, 1.01].every((f) => tipRun({ ...spec(s), w0: f * c.omegaC }).tips === f > 1) ? 0 : 1;
    const now = run.at(c.t);
    const half = run.at(0.31 * run.T);
    const size = max(c.T0, 1e-6);
    return max(turn, sides, run.tips === c.tips ? 0 : 1, abs(now.K - c.T) / size, abs(half.K + s.m * G * half.rise - c.T0) / size);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const run = runOf(s);
    const q = run.at(ctx.blind ? 0 : c.t);
    const { r, phi0 } = c;
    const K = min(5.2 / (2 * s.b + 2 * s.h), 4.3 / max(2 * s.h, r + 0.6 * s.h));
    if (!h.held) h.x0 = -2.05 + 2 * s.b * K + (5.2 - K * (2 * s.b + 2 * s.h)) / 2;
    const [ox, oy] = [h.x0, FLOOR];
    // A place on the machine: x to the left of the foot, y above it, turned with it.
    const at = (x, y, a = q.theta, z = 0) => [ox + K * (-x * cos(a) + y * sin(a)), oy + K * (x * sin(a) + y * cos(a)), z];
    const shell = (a, z) => [at(0, 0, a, z), at(0, 2 * s.h, a, z), at(2 * s.b, 2 * s.h, a, z), at(2 * s.b, 0, a, z), at(0, 0, a, z)];
    h.floor.draw([[-3.1, oy - 0.03, -0.3], [3.4, oy - 0.03, -0.3]]);
    h.edge.draw(shell(q.theta, 0.05));
    h.ghost.draw(shell(0, -0.2));
    h.ghost.o.visible = !ctx.blind && abs(q.theta) > 0.04;
    const mid = at(s.b, s.h);
    h.skin.position.set(mid[0], mid[1], -0.1);
    h.skin.scale.set(2 * s.b * K, 2 * s.h * K, 1);
    h.skin.rotation.z = -q.theta;
    h.middle.position.set(mid[0], mid[1], 0.4);
    h.pivot.position.set(ox, oy, 0.3);
    h.foot.position.set(...at(2 * s.b, 0, q.theta, 0.1));
    h.spoke.draw([[ox, oy, 0.2], [mid[0], mid[1], 0.2]]);

    // The shove, at the top corner, before it starts. Its length is the turning speed it gives.
    const corner = at(2 * s.b, 1.8 * s.h, 0, 0.5);
    h.corner = corner[0];
    h.shove.set(v3(corner[0] - SHOVE * s.w0, corner[1], 0.5), v3(1, 0, 0), SHOVE * s.w0, '', v3(0, 0, 0));
    h.knob.position.set(corner[0] - SHOVE * s.w0, corner[1], 0.5);
    const early = !ctx.blind && (c.t < 1e-6 || h.shoving);
    h.shove.arrow.visible = h.knob.visible = h.hold.visible = early;
    h.pull.visible = !ctx.blind;
    stage.say(tags.shove, `ω ${fig(s.w0)} rad/s`);
    tags.shove.position.set(corner[0] - 0.75, corner[1] - 0.34, 0.1);
    stage.show(tags.shove, !ctx.blind);

    // The climb of G, the height the shove is worth, and what is left between them.
    const G0 = at(s.b, s.h, 0);
    const lift = (y) => oy + K * (s.h + y);
    const last = c.tips ? PI / 2 : c.thetaMax;
    const path = (a, b) => Array.from({ length: 41 }, (_, i) => at(s.b, s.h, a + ((b - a) * i) / 40, 0.15));
    h.climb.draw(path(0, q.theta));
    h.ahead.draw(path(0, max(last, 1.25 * phi0)));
    h.when = Array.from({ length: N + 1 }, (_, i) => (run.T * i) / N);
    h.way = h.when.map((t) => new THREE.Vector3(...at(s.b, s.h, run.at(t).theta, 0.4)));
    h.now = round((c.t / run.T) * N);
    const yT = min(lift(c.lift), 2.75);
    const right = 3.3;
    h.reach.draw([[G0[0], yT, 0.25], [right, yT, 0.25]]);
    h.top.draw([[G0[0], lift(c.dh), 0.12], [right, lift(c.dh), 0.12]]);
    if (yT - mid[1] > 0.02 && !ctx.blind) h.gap.set([mid[0], mid[1], 0.3], [mid[0], yT, 0.3]); else h.gap.hide();
    const apart = yT - lift(c.dh);
    stage.say(tags.reach, `the shove lifts it ${fig(c.lift)} m`);
    tags.reach.position.set(right - 0.85, yT + (apart >= 0 ? 0.22 : -0.22), 0.1);
    stage.say(tags.top, `the top is ${fig(c.dh)} m up`);
    tags.top.position.set(right - 0.85, lift(c.dh) + (apart >= 0 ? -0.22 : 0.22), 0.1);
    stage.say(tags.tilt, c.tips && c.t > 0.98 * c.tEnd ? 'over it goes' : `tilt ${fig(round(10 * c.theta) / 10)}°`);
    tags.tilt.position.set(ox + 0.6, oy - 0.33, 0);
    stage.say(tags.size, s.uniform ? `${fig(2 * s.b)} m by ${fig(2 * s.h)} m, ${fig(s.m)} kg` : `h ${fig(s.h)} m, b ${fig(s.b)} m, k ${fig(s.kG)} m`);
    tags.size.position.set(-1.7, oy - 0.33, 0);
    stage.say(tags.hint, 'Shove it');
    tags.hint.position.set(corner[0] - 0.7, corner[1] + 0.42, 0);
    stage.show(tags.hint, h.offered && h.hold.visible);
    graph(h, s, c, run, ctx);
    return [{ object: h.middle, r: 0.12 }];
  },
  law: () => [String.raw`\textcolor{#f4d345}{\tfrac12I_O\omega_0^2}\ \text{against}\ \textcolor{#58c4dd}{mg\,(r-h)}`, String.raw`r=\sqrt{b^2+h^2},\quad I_O=m(k^2+r^2)`],
  liveRows: (s, c) => term('the shove gives', joules(c.T0), CSS.yellow) + term('to the top it needs', joules(c.barrier), CSS.blue) + term('I about the foot', `${fig(c.IO)} kg·m²`, CSS.teal) + term('it turns at', `${steady(abs(c.omega), 1)} rad/s`) + term('tips above', `${fig(c.omegaC)} rad/s`) + (c.tips ? term('over the top at', `${fig(c.wTop)} rad/s`) : term('tilts at most', `${fig(c.thetaMaxDeg)}°`)) + total('so it', c.tips ? 'goes over' : 'rocks back'),
  coach(s, c) {
    const how = `G has to climb ${fig(c.dh)} m to stand over the foot, and the shove is worth ${fig(c.lift)} m.`;
    if (c.tips) return { title: 'Past the top, the weight finishes it', body: `${how} It passes the top still turning at ${fig(c.wTop)} rad/s. From there the weight speeds it up.` };
    return { title: 'It has to climb first', body: `${how} So it stops at ${fig(c.thetaMaxDeg)}° and comes back. ${c.dh < 0.12 * s.h ? 'The base is narrow for its height, so the climb is small. A wider base or a lower middle makes the climb longer.' : 'The wide base makes the climb long.'} More mass changes both sides alike, so it does not help.` };
  },
});

/** The same shove as energy: held by the height of G at each tilt, and left in the motion. */
function graph(h, s, c, run, ctx) {
  const { win, stage, tags } = h;
  const V = (deg) => s.m * G * (c.r * cos(c.phi0 - deg * DEG) - s.h);
  const wide = min(90, max(20, 10 * Math.ceil((2.1 * c.phi0Deg) / 10)));
  const fresh = h.of !== s.scenarioId;
  h.of = s.scenarioId;
  if (!h.held || fresh) win.fit({ x: [0, wide], y: [0, 1.3 * max(min(c.T0, 2.2 * c.barrier), c.barrier)] }, fresh);
  const top = win.goal.y[1];
  const [X, Y] = [(v) => win.X(min(v, win.goal.x[1])), (v) => win.Y(max(0, min(v, top)))];
  h.curve.draw(Array.from({ length: 81 }, (_, i) => (win.goal.x[1] * i) / 80).filter((a) => V(a) >= 0).map((a) => [X(a), Y(V(a)), 0.05]));
  const yE = Y(c.T0);
  const far = c.tips ? win.goal.x[1] : c.thetaMaxDeg;
  h.level.draw([[X(0), yE, 0.06], [X(far), yE, 0.06]]);
  h.hill.draw([[X(0), Y(c.barrier), 0.04], [X(win.goal.x[1]), Y(c.barrier), 0.04]]);
  const inside = c.theta <= win.goal.x[1];
  const yV = Y(c.V);
  h.dot.visible = inside;
  h.dot.position.set(X(c.theta), yV, 0.12);
  if (inside && yE - yV > 0.03) h.left.set([X(c.theta), yV, 0.1], [X(c.theta), yE, 0.1]); else h.left.hide();
  if (inside && yV - Y(0) > 0.02) h.under.set([X(c.theta), Y(0), 0.08], [X(c.theta), yV, 0.08]); else h.under.hide();
  stage.say(tags.gap, `½Iω² = ${joules(max(0, c.T))}`);
  tags.gap.position.set(X(c.theta) + (c.theta > 0.6 * win.goal.x[1] ? -1.15 : 1.15), (yV + yE) / 2, 0.1);
  stage.show(tags.gap, inside && yE - yV > 0.35);
  stage.say(tags.level, `the shove ${joules(c.T0)}`);
  tags.level.position.set((c.tips ? X(0) : X(far) + 0.55) + 0.85, yE + (c.tips ? 0.24 : 0.12), 0.1);
  stage.say(tags.hill, `the top ${joules(c.barrier)}`);
  tags.hill.position.set(X(0.98 * win.goal.x[1]) - 0.7, Y(c.barrier) + (c.tips ? -0.24 : 0.24), 0.1);
  stage.say(tags.curve, 'weight');
  tags.curve.position.set(X(1.8 * c.phi0Deg) + 0.55, Y(V(1.8 * c.phi0Deg)) + 0.12, 0.1);
  win.face(ctx);
}
