/**
 * Shows which gives way first when a crate is pushed: its grip on the floor, or its balance. As the push grows,
 * friction grows with it and the floor's push N walks toward the front corner. If N gets there first, the crate
 * tips. If friction reaches its limit first, it slides. The height of the push decides.
 *
 * compute() plays the rigid-body equations with the floor's grip. verify() takes moments about the front corner
 * while the crate rests, then differentiates the mass centre's path and compares work with energy.
 */
import { pushRun } from '@flux/subjects/mechanics/kinetics-runs.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total } from '../scene/lab.js';
import { PURPLE, WHITE, createLink, take } from '@flux/shells/scene/parts.js';
import { createBlock, createLines, put, v3 } from '@flux/shells/scene/bodies.js';
import { createPair, pairView } from '../scene/pair.js';
import { fig } from '../ui/format.js';

const { PI, abs, cos, hypot, max, min, round, sin } = Math;
const RAMP = 0.25; // of the weight, each second
const base = { m: 20, b: 0.5, h: 0.8, hp: 0.3, mu: 0.4, truck: false, asks: '', t: 0 };
const scenarios = [
  { id: 'low', short: 'Pushed low', name: 'A crate pushed near the floor', ...base },
  { id: 'high', short: 'Pushed high', name: 'The same crate pushed near its top', ...base, hp: 0.75 },
  { id: 'both', short: 'In between', name: 'Pushed where the two limits nearly meet', ...base, hp: 0.6 },
  { id: 'truck', short: 'On a truck', name: 'A tall crate on the bed of a truck that brakes', ...base, b: 0.4, mu: 0.6, truck: true },
];
const FLOOR = -0.75;
const FRONT = 0.35; // the front corner, before it moves
const TALL = 2.75;
const scaleOf = (s) => TALL / max(s.h, 1.15 * s.b);
const cache = { key: '', run: null };
function runOf(s) {
  const key = [s.m, s.b, s.h, s.hp, s.mu, s.truck].join();
  if (key !== cache.key) Object.assign(cache, { key, run: pushRun({ ...s, hp: min(s.hp, s.h), ramp: RAMP, slide: 2.4 / scaleOf(s) }) });
  return cache.run;
}
const end = (s) => runOf(s).T;
const time = clock({ end });
const pace = (s) => { s.run.speed = 0.6; };
const G9 = 9.81;
const FAR = 30;
const PAIR = 60;

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: 'push', unit: 'N', at: [FAR - 4.1, FAR + 4.2], n: 5 }, y: { name: 'height of the push', unit: 'm', at: [-2.4, 2.4] } });
  const force = (color, css, rank) => stage.force(color, css, rank);
  const knob = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshBasicMaterial({ color: M.yellow })));
  const line = (color, width, opacity, answer = true) => createLines(stage, { color, width, opacity, answer });
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  const push = force(M.yellow, CSS.yellow, 9);
  const spot = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshBasicMaterial({ color: M.yellow })), true);
  return {
    stage, map, crate: createBlock(stage, { w: 1, h: 1, d: 0.7 }), knob, hold: grip(knob, 0.5), spot, pair: createPair(stage, PAIR),
    floor: createLines(stage, { width: 3, opacity: 0.85 }), road: createLines(stage, { width: 2, opacity: 0.45 }), ghost: line(M.white, 1.4, 0.4), way: line(M.green, 5, 0.35),
    limit: createLink(stage, { color: M.red, width: 11, opacity: 0.26 }), dot: stage.bead(0.07, M.blue),
    W: force(M.blue, CSS.blue, 7), N: force(M.green, CSS.green, 8), f: force(M.red, CSS.red, 8), P: push, ma: force(M.purple, PURPLE, 7), v: force(M.white, WHITE, 5),
    slide: line(M.red, 3, 0.9), tip: line(M.green, 3, 0.9), trail: line(M.yellow, 3, 0.9),
    tags: {
      size: tag(6, { given: true }), high: tag(7, { given: true, color: CSS.yellow }), verdict: stage.tag('', { cls: 'live', rank: 9, answer: true }), brake: tag(8, { given: true }),
      slide: tag(8, { answer: true, color: CSS.red }), tip: tag(8, { answer: true, color: CSS.green }), calm: tag(5, { answer: true }), hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}
const newtons = (F) => (abs(F) >= 1000 ? `${fig(F / 1000)} kN` : `${fig(F)} N`);
const VIEWS = {
  crate: { label: 'The crate', flat: true, dir: [0, 0, 1], at: [0, -0.1, 0], w: 4.55, h: 3.15 },
  map: { label: 'Push against height', flat: true, dir: [0, 0, 1], at: [FAR - 0.2, -0.2, 0], w: 5.3, h: 3.6 },
  pair: pairView(PAIR),
};
const TRUCK = { ...VIEWS, map: { ...VIEWS.map, label: 'Which gives way' } };

export default defineScene({
  id: 'tip-slide', exam: 'u6', title: 'Slide or tip', hint: 'Pull the yellow dot: back to push harder, up or down to push higher or lower.', gapLimit: 5e-3, scenarios,
  scene: {
    views: (s) => (s.truck ? TRUCK : VIEWS),
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'xy' }],
      down(s, h) { take(s, h); },
      move(s, h, at) {
        const q = runOf(s);
        const W = s.m * G9;
        // The dot is the end of the arrow. Its distance from the crate is the push.
        const F = max(0, (h.face[0] - at.x) / h.F);
        s.t = min(q.T, F / (RAMP * W));
        if (!s.truck) { s.hp = min(s.h, max(0.05, round((h.hold0 + at.y - h.face[1]) / h.K * 100) / 100)); s.t = min(s.t, end(s)); }
      },
      up(s, h) { h.held = false; if (s.t < end(s) - 1e-6) s.run.playing = true; else runOn(s); },
    },
  },
  sliders: [
    ['hp', 'Height of the push (m)', (s) => [0.05, s.h, 0.01], CSS.yellow], ['mu', 'Friction μ', [0.05, 0.9, 0.01], CSS.red], ['b', 'Width (m)', [0.2, 1.2, 0.05]], ['h', 'Height (m)', [0.3, 1.4, 0.05]], ['m', 'Mass (kg)', [5, 80, 1], CSS.blue],
  ],
  set(s, key, v) { s[key] = v; s.hp = min(s.hp, s.h); s.t = min(s.t, end(s)); },
  hidden: (s, key) => key === 'hp' && s.truck,
  note: 'The push grows steadily until the crate goes. Watch the green arrow: it is where the floor holds the crate up.',
  ...time,
  pace,
  sweep: () => ({ key: 'mu', lo: 0.1, hi: 0.9 }),
  compute(s) {
    const r = runOf(s);
    const t = min(max(s.t, 0), r.T);
    const q = r.at(t);
    return {
      t, tEnd: r.T, W: r.W, P: q.P, f: q.f, N: q.N, xN: q.xN, arm: s.truck ? s.h / 2 : s.hp, limit: s.mu * q.N, a: q.aG[0], ay: q.aG[1], alpha: q.alpha, tilt: (q.tilt * 180) / PI, x: q.x, v: q.v, phase: q.phase,
      slide: r.Pslide, tip: r.Ptip, mode: r.first, go: min(r.Pslide, r.Ptip), aSlide: s.mu * G9, aTip: (G9 * s.b) / s.h, tie: s.b / (2 * s.mu), tGo: r.tGo,
    };
  },
  verify(s, c) {
    const r = runOf(s);
    if (c.t <= r.tGo) {
      // About the front corner nothing turns: the weight's moment is shared by the push and the floor.
      return max(abs(c.W * (s.b / 2) - c.P * c.arm - c.N * (s.b / 2 - c.xN)) / (c.W * s.b), max(0, c.f - c.limit) / c.W);
    }
    const e = r.energy(c.t);
    const energy = abs(e.kinetic + e.lifted - e.work) / max(0.02 * c.W * s.h, abs(e.work));
    // The path of G, differenced twice, against ΣF. Not across the instant it lets go.
    const d = 4e-3;
    const t = min(r.T - d, max(r.tGo + d, c.t));
    const [a, m, z] = [t - d, t, t + d].map((u) => r.at(u));
    if (a.phase !== z.phase) return energy;
    const acc = [0, 1].map((i) => (a.G[i] - 2 * m.G[i] + z.G[i]) / (d * d));
    return max(energy, abs(s.m * acc[0] - (m.P - m.f)) / c.W / 2, abs(s.m * acc[1] - (m.N - c.W)) / c.W / 2);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, map } = h;
    const r = runOf(s);
    const t = ctx.blind ? 0 : c.t;
    const q = r.at(t);
    if (!h.held) h.K = scaleOf(s);
    const K = h.K;
    const [cx, y0] = [FRONT - (s.truck ? 0.4 : 0) + q.x * K, FLOOR];
    const { r: toG, p: toP } = r.place(q.tilt);
    const at = ([x, y]) => [cx + K * x, y0 + K * y];
    const mid = at(toG);
    h.crate.o.position.set(...mid, 0);
    h.crate.o.rotation.z = -q.tilt;
    h.crate.o.scale.set(s.b * K, s.h * K, 1);
    h.dot.position.set(...mid, 0.5);
    h.floor.draw([[-4.3, y0], [4.3, y0]]);
    // The road runs back under a truck. It is slowing, so the dashes run ever more slowly.
    if (s.truck) {
      const seen = 17 * t - (RAMP * G9 * t ** 3) / 6;
      const step = 1.5;
      const off = ((seen * 0.5) % step + step) % step;
      h.road.draw(...Array.from({ length: 8 }, (_, i) => -4.3 + i * step - off + step).filter((x) => x < 4).map((x) => [[max(-4.3, x), y0 - 0.45], [min(4.3, x + 0.7), y0 - 0.45]]));
    } else h.road.draw();

    // Every force to one scale. N stands under the place where the floor holds the crate up.
    const F = 1.15 / c.W;
    h.F = F;
    put(h.W, v3(...mid, 0.5), -PI / 2, c.W, F, newtons(c.W), v3(0.62, 0.35, 0));
    const xN = cx - (s.b / 2 - min(q.xN, s.b / 2)) * K;
    const nLong = q.N * F;
    if (nLong > 0.1) h.N.set(v3(xN, y0 - nLong, 0.5), v3(0, 1, 0), nLong, `N ${steady(q.N, c.W)} N`, v3(0.78, -0.1 - 0.6 * nLong, 0)); else h.N.hide();
    h.way.draw([[cx - (s.b * K) / 2, y0 - 0.06, 0.4], [xN, y0 - 0.06, 0.4]]);
    h.way.o.visible = q.tilt < 1e-6;
    const fLong = q.f * F;
    const heel = cx - (q.tilt > 1e-6 ? 0 : 0.5 * s.b * K);
    if (abs(fLong) > 0.14) h.f.set(v3(heel, y0 + 0.07, 0.55), v3(-Math.sign(fLong), 0, 0), abs(fLong), `friction ${steady(abs(q.f), c.W)} N`, v3(-0.55 * Math.sign(fLong), q.tilt > 0.05 ? 0.3 : -0.34, 0)); else h.f.hide();
    if (q.phase === 'rest') h.limit.set([heel, y0 + 0.07, 0.52], [heel - s.mu * q.N * F, y0 + 0.07, 0.52]); else h.limit.hide();

    // The push, held by its far end. On a truck it is the braking of the bed.
    const push = at(toP);
    const PL = max(0, q.P * F);
    h.face = [push[0], push[1]];
    h.hold0 = s.hp * K;
    if (s.truck) {
      h.P.hide();
      put(h.ma, v3(...mid, 0.56), PI, max(0, -s.m * (q.aG[0] - q.P / s.m)), F, `ma ${steady(abs(s.m * q.aG[0] - q.P), c.W)} N`, v3(-0.3, 0.34, 0));
      h.knob.position.set(mid[0] - PL, mid[1], 0.6);
    } else {
      if (PL > 0.14) h.P.set(v3(push[0] - PL, push[1], 0.55), v3(1, 0, 0), PL, `${steady(q.P, c.W)} N`, v3(-0.75 * PL, 0.34, 0)); else h.P.hide();
      h.knob.position.set(push[0] - PL - 0.02, push[1], 0.6);
      const ma = s.m * q.aG[0];
      if (q.phase !== 'rest' && ma * F > 0.25) put(h.ma, v3(mid[0], mid[1] + 0.35, 0.56), 0, ma, F, `ma ${steady(ma, c.W)} N`, v3(0.6, 0.3, 0)); else h.ma.hide();
    }
    h.hold.visible = !ctx.blind;
    h.knob.visible = !(ctx.blind && s.truck);
    h.v.hide();
    h.ghost.draw(...(q.phase === 'rest' ? [] : [[[-s.b, 0], [-s.b, s.h], [0, s.h], [0, 0]].map(([x, y]) => [FRONT - (s.truck ? 0.4 : 0) + K * x, y0 + K * y, -0.5])]));

    stage.say(tags.size, `${fig(s.b)} m wide, ${fig(s.h)} m tall, μ ${fig(s.mu)}`);
    tags.size.position.set(0, FLOOR - 2.15, 0);
    stage.say(tags.high, `${fig(s.hp)} m up`);
    tags.high.position.set(push[0] - 0.75, push[1] - 0.3, 0.1);
    stage.show(tags.high, !s.truck && s.asks !== 'hp');
    const slowing = max(0, q.P / s.m);
    stage.say(tags.brake, ctx.blind ? 'the truck brakes, moving right' : `moving right, braking at ${steady(slowing, G9)} m/s²`);
    tags.brake.position.set(1.2, FLOOR + TALL + 0.62, 0);
    stage.show(tags.brake, s.truck);
    stage.say(tags.verdict, { rest: '', slide: 'it slides', tip: 'it tips', both: 'it slides and tips' }[q.phase]);
    tags.verdict.position.set(cx + 1.3, y0 + 0.4 * TALL, 0);
    stage.show(tags.verdict, q.phase !== 'rest');
    stage.say(tags.hint, s.truck ? 'Pull the dot back to brake harder' : 'Pull the dot: back, up or down');
    tags.hint.position.set(-2.3, FLOOR - 1.35, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);

    // Every push and height at once: the crate rests in the corner that both limits leave.
    const top = max(1.05 * s.mu * c.W, min(3 * r.Ptip, 1.15 * c.W), 1.3 * c.go);
    const scale = s.truck ? 1 / s.m : 1;
    map.label({ x: { name: s.truck ? 'braking' : 'push', unit: s.truck ? 'm/s²' : 'N', times: scale }, y: { name: s.truck ? 'mass centre height' : 'height of the push' } });
    if (!h.held) map.fit({ x: [0, top], y: [0, 1.02 * s.h] }, h.was !== s.scenarioId);
    map.face(ctx);
    const spot = (P, y, z = 0.05) => [map.X(P), map.Y(y), z];
    h.slide.draw([spot(r.Pslide, 0), spot(r.Pslide, 1.02 * s.h)]);
    const from = (c.W * s.b) / (2 * top);
    const curve = Array.from({ length: 81 }, (_, i) => from + ((1.02 * s.h - from) * i) / 80);
    h.tip.draw(from < s.h ? curve.map((y) => spot((c.W * s.b) / (2 * y), y)) : []);
    h.trail.draw([spot(0, c.arm, 0.08), spot(min(q.P, top), c.arm, 0.08)]);
    h.spot.position.set(...spot(min(q.P, top), c.arm, 0.1));
    stage.say(tags.slide, 'it slides past here');
    const right = map.X(r.Pslide) < FAR + 1.6;
    tags.slide.position.set(map.X(r.Pslide) + (right ? 1.6 : -1.6), map.Y(0.08 * s.h), 0.1);
    stage.say(tags.tip, 'it tips past here');
    tags.tip.position.set(map.X(0.76 * top), min(2.2, map.Y((c.W * s.b) / (1.52 * top)) + 0.75), 0.1);
    stage.say(tags.calm, 'it stays');
    tags.calm.position.set(map.X(0.4 * min(r.Pslide, (c.W * s.b) / (2 * 0.5 * s.h))), map.Y(0.5 * s.h), 0.1);
    stage.show(tags.calm, abs(c.arm - 0.5 * s.h) > 0.1 * s.h);
    h.was = s.scenarioId;

    // The forces on it, and what they add up to.
    const k2 = 1.7 / max(s.b, s.h);
    const [ct, st] = [cos(q.tilt), sin(q.tilt)];
    const turn = ([x, y]) => [x * ct + y * st, -x * st + y * ct];
    const box = [[-s.b / 2, -s.h / 2], [s.b / 2, -s.h / 2], [s.b / 2, s.h / 2], [-s.b / 2, s.h / 2], [-s.b / 2, -s.h / 2]].map(turn).map((p) => p.map((v) => v * k2));
    const about = (p) => [(p[0] - toG[0]) * k2, (p[1] - toG[1]) * k2];
    const real = s.truck ? { P: undefined, ax: q.aG[0] - q.P / s.m } : { P: { at: about(toP), v: [q.P, 0], text: `P ${newtons(q.P)}`, side: [-0.5, 0.3], into: true }, ax: q.aG[0] };
    const foot = about([-(s.b / 2 - min(q.xN, s.b / 2)), 0]);
    h.pair.draw({
      shape: [box], most: c.W, long: 1.6,
      list: { W: { v: [0, -c.W], text: newtons(c.W), side: [-0.6, -0.1] }, N: { at: foot, v: [0, q.N], text: `N ${newtons(q.N)}`, side: [0.65, -1.35], into: true }, f: { at: foot, v: [-q.f, 0], text: `f ${newtons(abs(q.f))}`, side: [-0.3, -0.3] }, ...(real.P ? { P: real.P } : {}) },
      ma: hypot(real.ax, q.aG[1]) * s.m > 0.05 * c.W ? [{ v: [s.m * real.ax, s.m * q.aG[1]], text: `ma ${newtons(s.m * hypot(real.ax, q.aG[1]))}`, side: [0, 0.32] }] : [],
      spin: q.phase === 'tip' || q.phase === 'both' ? { way: -q.alpha, text: 'Iα' } : null, ring: 1.15,
    });
    return [{ object: h.dot, r: 0.1 }];
  },
  law: (s) => [s.truck ? String.raw`\textcolor{#fc6255}{f}=\textcolor{#b58bc8}{ma}` : String.raw`\textcolor{#f4d345}{P}-\textcolor{#fc6255}{f}=\textcolor{#b58bc8}{ma}`, String.raw`\Sigma M_G=0\ \text{ and }\ \textcolor{#83c167}{N}=\textcolor{#58c4dd}{mg}\ \text{ until it turns}`],
  liveRows: (s, c) => (s.truck ? term('the crate slows at', `${fig(abs(c.a - c.P / s.m))} m/s²`, PURPLE) : term('push', newtons(c.P), CSS.yellow)) + term('friction', newtons(abs(c.f)), CSS.red) + term('most it can be', newtons(c.limit), CSS.red)
    + term('N acts, ahead of the middle', `${fig(c.xN)} m`, CSS.green) + term('the corner is at', `${fig(s.b / 2)} m`) + (s.truck ? term('slides at', `${fig(c.aSlide)} m/s²`) + total('tips at', `${fig(c.aTip)} m/s²`) : term('slides at', newtons(c.slide)) + total('tips at', newtons(c.tip))),
  coach(s, c) {
    if (s.truck) return { title: 'Its mass does not matter', body: `Only friction can slow the crate, and friction acts at the floor, ${fig(s.h / 2)} m below the mass centre. N must move forward to balance that. It runs out of base at ${fig(c.aTip)} m/s², and grip would last to ${fig(c.aSlide)} m/s². ${c.mode === 'tip' ? 'So it tips first, light or heavy.' : 'So it slides first, light or heavy.'}` };
    if (c.mode === 'slide' && c.arm > s.h / 2 && c.tip < 1.6 * c.slide) return { title: 'It slides, and then it tips too', body: `The floor lets go at ${newtons(c.slide)}, just under the ${newtons(c.tip)} that would tip it. The push keeps growing, friction cannot, and N still runs out of base. A push at ${fig(c.tie)} m would reach both limits at once.` };
    if (c.mode === 'slide') return { title: 'The grip gives way first', body: `Friction can hold ${newtons(c.slide)}. So low a push would need ${newtons(c.tip)} to tip it, so the crate slides and stays level. Push above ${fig(c.tie)} m and it tips instead.` };
    return { title: 'The balance gives way first', body: `At ${newtons(c.tip)} the green arrow is at the front corner and can go no further. Friction still had ${newtons(c.slide - c.tip)} to spare. Push below ${fig(c.tie)} m and the crate slides instead.` };
  },
});
