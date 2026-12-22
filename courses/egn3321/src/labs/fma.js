/**
 * Shows that friction is not μN until something slides. Tilt the slope: friction grows to match the weight's
 * pull down it, up to a limit, and past the limit it drops and the block goes. The faint bar behind the
 * friction arrow is that limit. A block shoved up the slope slows faster than it speeds up on the way back,
 * because friction changes sides. Tied to a hanging load, block and load are one moving mass.
 *
 * compute() finds the phases of the run in closed form. verify() checks the speed by work and energy over the
 * path, and ΣF = ma in level and upright axes in place of the tilted ones.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { coulombRun } from '@flux/subjects/mechanics/friction-run.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { steady } from '@flux/shells/scene/number.js';
import { niceStep } from '@flux/shells/scene/run.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { defineScene, term, total, watchSpeed } from '../scene/lab.js';
import { PURPLE, WHITE, createAim, createLink, take } from '@flux/shells/scene/parts.js';
import { arc, createBlock, createFlashes, createLines, createRope, createWheel, flashEvery, put, scaleFor, sizeOf, v3 } from '@flux/shells/scene/bodies.js';
import { fig } from '../ui/format.js';

const { abs, cos, max, min, round, sin } = Math;
const DEG = Math.PI / 180;
const base = { block: 3, hang: 0, theta: 30, mus: 0.2, muk: 0.15, v0: 0, hide: '', t: 0 };
const scenarios = [
  { id: 'incline', short: 'Tilt it', name: 'A crate on a loading ramp', ...base, block: 20, theta: 24, mus: 0.4, muk: 0.3 },
  { id: 'launch', short: 'Shoved up', name: 'A crate shoved up the ramp', ...base, block: 20, theta: 24, mus: 0.4, muk: 0.3, v0: -4 },
  { id: 'tow', short: 'Tied to a load', name: 'A crate hauled by a hanging load', ...base, block: 4, hang: 6, mus: 0.3, muk: 0.2 },
];
const tied = (s) => s.scenarioId === 'tow';

/** The forces along the slope, and the run they give. Positive is down the slope, or with the load. */
function solve(s) {
  const th = s.theta * DEG;
  const m = s.block + (tied(s) ? s.hang : 0);
  const N = s.block * G * cos(th);
  const pull = tied(s) ? s.hang * G - s.block * G * sin(th) : s.block * G * sin(th);
  const run = coulombRun({ drive: pull / m, hold: (s.mus * N) / m, slide: (min(s.muk, s.mus) * N) / m, v0: tied(s) ? 0 : s.v0 });
  return { th, m, N, pull, run };
}
/** The length of ramp in the picture, in metres: 3 m, or what the shove needs. */
function lengthOf(s, run = solve(s).run) {
  const up = run.tStop === null ? 0 : abs(run.state(run.tStop).s);
  return max(3, niceStep(up * 1.15));
}
function end(s, { run } = solve(s)) {
  const D = lengthOf(s, run);
  if (run.holds) return 2;
  const last = run.phases.at(-1);
  if (run.rests) return run.tStop + 1;
  if (run.phases[0].v0 && run.tStop === null) return 2; // friction exactly balances the drive
  // Back to where it began, or down the whole ramp.
  const d = run.tStop === null ? D : abs(last.s0);
  return last.t0 + Math.sqrt((2 * d) / abs(last.a));
}

const FOOT = [-3.9, -2.35];
const LONG = 7; // the ramp, in the scene
const TOWED = 5.3;
function build(ctx) {
  const stage = createStage(ctx);
  const body = createBlock(stage);
  const load = createBlock(stage, { w: 0.7, h: 0.7 });
  const force = (color, css, rank) => stage.force(color, css, rank);
  const knob = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })));
  return {
    stage, body, load, knob,
    ramp: createLines(stage, { width: 3, opacity: 0.85 }), marks: createLines(stage, { width: 1.6, opacity: 0.6 }), corner: createLines(stage, { width: 1.8, opacity: 0.6 }),
    rope: createRope(stage), wheel: createWheel(stage), flashes: createFlashes(stage),
    parts: createLines(stage, { color: M.blue, width: 1.6, opacity: 0.6, answer: true }),
    limit: createLink(stage, { color: M.red, width: 11, opacity: 0.26 }),
    tilt: grip(knob, 0.5), hold: grip(body.o, 0.55),
    aim: createAim(stage, { color: M.white, css: WHITE, rank: 9 }),
    W: force(M.blue, CSS.blue, 7), along: force(M.blue, CSS.blue, 8), N: force(M.green, CSS.green, 8), f: force(M.red, CSS.red, 9), T: force(M.gold, CSS.gold, 7), up: force(M.gold, CSS.gold, 5), w: force(M.blue, CSS.blue, 5), ma: force(M.purple, PURPLE, 6), v: force(M.white, WHITE, 5),
    tags: {
      angle: stage.tag('', { cls: 'part', rank: 7, given: true }),
      mass: stage.tag('', { cls: 'part', rank: 6, given: true }), hang: stage.tag('', { cls: 'part', rank: 6, given: true }),
      limit: stage.tag('', { cls: 'part', color: CSS.red, rank: 4, answer: true }),
      verdict: stage.tag('', { cls: 'live', rank: 9, answer: true }),
      every: stage.tag('', { cls: 'part', rank: 2, answer: true }),
      hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    ticks: Array.from({ length: 9 }, () => stage.tag('', { cls: 'tick', rank: 3 })),
    offered: true,
  };
}

const time = clock({ end });
const pace = (s) => { s.run.speed = watchSpeed(end(s), 2.5, 7); };
const newtons = (F) => `${fig(F)} N`;

export default defineScene({
  id: 'fma', exam: 'u2', title: 'Slope', hint: 'Lift the end of the ramp.', gapLimit: 1e-9, scenarios,
  scene: {
    views: { ramp: { label: 'The ramp', flat: true, dir: [0, 0, 1], at: [-0.35, -0.35, 0], w: 4.75, h: 3.5 } },
    hand: {
      parts: (h) => [{ grip: h.aim.grip, axis: 'xy', shove: true }, { grip: h.tilt, axis: 'xy', tilt: true }, { grip: h.hold, axis: 'xy' }],
      down(s, h, { tilt, shove }) {
        take(s, h);
        h.set = tilt || shove;
        if (h.set) s.t = 0;
      },
      move(s, h, at, { tilt, shove }) {
        if (tilt) s.theta = min(60, max(0, round(Math.atan2(at.y - FOOT[1], at.x - FOOT[0]) / DEG)));
        else if (shove) {
          const d = (at.x - h.from[0]) * cos(h.th) + (at.y - h.from[1]) * sin(h.th);
          s.v0 = -min(8, max(0.5, round((d / h.K) * 2) / 2));
        } else {
          // Along the ramp, to the time the block is nearest the hand.
          const d = (at.x - FOOT[0]) * cos(h.th) + (at.y - FOOT[1]) * sin(h.th);
          let best = [s.t, Infinity];
          for (let i = 0; i <= 200; i++) { const t = (end(s) * i) / 200; const g = abs(h.place(t) - d) + 0.05 * abs(t - s.t); if (g < best[1]) best = [t, g]; }
          s.t = best[0];
        }
      },
      up(s, h) {
        h.held = false;
        if (h.set) { pace(s); runOn(s); }
        h.set = false;
      },
    },
  },
  sliders: [
    ['theta', 'Angle θ (°)', [0, 60, 1]],
    ['mus', 'Static friction μₛ', [0, 0.9, 0.01], CSS.red],
    ['muk', 'Kinetic friction μₖ', [0, 0.9, 0.01], CSS.red],
    ['v0', 'Shove up the ramp (m/s)', [0.5, 8, 0.5]],
    ['block', 'Block (kg)', [0.5, 60, 0.5], CSS.blue],
    ['hang', 'Hanging load (kg)', [0.5, 20, 0.5], CSS.blue],
  ],
  get: (s, key) => (key === 'v0' ? -s.v0 : s[key]),
  set(s, key, v) {
    if (key === 'v0') s.v0 = -v;
    else s[key] = v;
    // A surface never grips less at rest than it does sliding.
    if (key === 'mus') s.muk = min(s.muk, v);
    if (key === 'muk') s.mus = max(s.mus, v);
  },
  hidden: (s, key) => (key === 'v0' ? tied(s) || !s.v0 : key === 'hang' ? !tied(s) : false),
  note: 'Drag the top of the ramp to tilt it. The marks are the block’s places at equal times.',
  ...time,
  pace,
  sweep: () => ({ key: 'theta', lo: 5, hi: 50 }),
  compute(s) {
    const { th, m, N, pull, run } = solve(s);
    const T = end(s, { run });
    const t = min(max(s.t, 0), T);
    const q = run.state(t);
    const f = q.f * m;
    // Along the string the block feels the pull of the string less its own weight and friction.
    const cord = tied(s) ? s.hang * (G - q.a) : 0;
    return {
      t, tEnd: T, s: q.s, v: q.v, a: q.a, N, f: abs(f), push: f, regime: q.regime, T: cord,
      W: s.block * G, along: s.block * G * sin(th), pull, limit: s.mus * N, kin: min(s.muk, s.mus) * N, m,
      repose: Math.atan(s.mus) / DEG, tStop: run.tStop, far: run.tStop === null ? 0 : abs(run.state(run.tStop).s), rests: run.rests, holds: run.holds,
    };
  },
  verify(s, c) {
    const th = s.theta * DEG;
    const v0 = tied(s) ? 0 : s.v0;
    // Work and energy: friction takes μk N over every metre of the path, there and back.
    const turned = c.tStop !== null && c.t > c.tStop;
    const path = turned ? c.far + abs(abs(c.s) - c.far) : abs(c.s);
    const work = c.pull * c.s - c.kin * path;
    const energy = abs(0.5 * c.m * (c.v * c.v - v0 * v0) - work) / max(1, abs(c.pull * c.s), 0.5 * c.m * v0 * v0);
    // ΣF = ma in level and upright axes. Down the slope is (−cos, −sin), and with a load the block goes the other way.
    const way = tied(s) ? 1 : -1;
    const [ux, uy] = [way * cos(th), way * sin(th)];
    const Fx = -c.N * sin(th) + (c.push + c.T) * ux;
    const Fy = c.N * cos(th) + (c.push + c.T) * uy - s.block * G;
    const newton = max(abs(Fx - s.block * c.a * ux), abs(Fy - s.block * c.a * uy)) / c.W;
    return max(energy, newton, c.regime === 'static' ? max(0, c.f - c.limit) / c.W : abs(c.f - c.kin) / c.W);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const { th, run } = solve(s);
    const T = c.tEnd;
    const t = ctx.blind ? 0 : c.t;
    const q = run.state(t);
    const D = lengthOf(s, run);
    const long = tied(s) ? TOWED : LONG;
    const [u, n] = [[cos(th), sin(th)], [-sin(th), cos(th)]];
    const on = (d, up = 0) => [FOOT[0] + d * u[0] + up * n[0], FOOT[1] + d * u[1] + up * n[1]];
    const size = sizeOf(s.block, tied(s) ? 4 : 20);
    const half = (h.body.h * size) / 2;
    // Metres to the scene. The block starts at the top, at the foot, or wherever leaves room for its trip.
    const room = long - 1.5 - (tied(s) ? 0.5 : 0);
    const K = room / D;
    const down = tied(s) ? c.pull < 0 : !s.v0;
    const from = down ? 0.7 + room : 0.7;
    const way = tied(s) ? 1 : -1;
    const place = (tt) => from + way * run.state(tt).s * K;
    Object.assign(h, { th, place });
    const d = place(t);
    const mid = on(d, half);
    const top = on(long);
    const back = top[0] - (tied(s) ? 0.12 : 0);
    h.ramp.draw([[tied(s) ? back : FOOT[0] + long * 1.02, FOOT[1]], FOOT, top], [[back, top[1]], [back, FOOT[1]]]);
    h.corner.draw(arc(...FOOT, 1.1, 0, th));
    h.knob.position.set(...top, 0.02);
    h.body.place(...mid, th, size);
    stage.say(tags.angle, `${fig(s.theta)}°`);
    tags.angle.position.set(FOOT[0] + 1.5 * cos(th / 2), FOOT[1] + 1.5 * sin(th / 2) + (s.theta < 12 ? -0.35 : 0), 0);

    // Metres marked along the underside of the ramp.
    const step = niceStep(D / 4);
    const list = Array.from({ length: h.ticks.length }, (_, i) => i * step).filter((x) => x <= D + 1e-9);
    const spot = (x) => from + (down ? -1 : 1) * x * K;
    h.marks.draw(...list.map((x) => [on(spot(x), 0), on(spot(x), -0.14)]));
    h.ticks.forEach((o, i) => {
      stage.show(o, i < list.length && !tied(s) && !ctx.blind);
      if (i >= list.length) return;
      stage.say(o, i ? fig(list[i]) : '0 m');
      o.position.set(...on(spot(list[i]), -0.36), 0);
    });
    const dt = flashEvery(T, 9);
    h.flashes.draw((tt) => (run.holds ? null : [...on(place(tt), half), -0.6]), T, dt, t);
    stage.say(tags.every, `marks every ${fig(dt)} s`);
    tags.every.position.set(...on(from + (down ? -1 : 1) * room * 0.62, 1.5), 0);
    stage.show(tags.every, !run.holds && !tied(s));

    // The string and its load.
    h.wheel.o.visible = h.load.o.visible = tied(s);
    const r = h.wheel.r;
    if (tied(s)) {
      const hub = on(long + 0.05, half - r);
      const rim = on(long + 0.05, half);
      const drop = place(t) - 0.7;
      const y = hub[1] - 0.75 - drop;
      const nose = on(d + (h.body.w * size) / 2, half);
      h.wheel.place(...hub, -(place(t) - from) / r);
      h.load.place(hub[0] + r, y - 0.35 * sizeOf(s.hang), 0, sizeOf(s.hang));
      h.rope.draw([nose, rim, ...arc(...hub, r, th + Math.PI / 2, 0), [hub[0] + r, y]], place(t) - from);
      stage.say(tags.hang, `${fig(s.hang)} kg`);
      tags.hang.position.set(hub[0] + r + 0.85, y - 0.35, 0);
    } else h.rope.draw([[0, -40], [0.01, -40]]);
    stage.show(tags.hang, tied(s));

    // Forces, all to one scale. The weight's two parts are thin, because they are the weight again.
    const F = scaleFor([c.W, tied(s) ? s.hang * G : 0, c.T], 1.75);
    const at = v3(...mid, 0.35);
    const P = Math.PI;
    put(h.W, at, -P / 2, c.W, F, `weight ${newtons(c.W)}`, v3(-1, -0.3, 0));
    put(h.N, at, th + P / 2, c.N, F, `N ${newtons(c.N)}`, v3(-0.55 * cos(th) - 0.2, 0.15, 0));
    const w = c.W * F;
    const foot = [mid[0], mid[1] - w];
    const corner = [mid[0] - w * sin(th) * u[0], mid[1] - w * sin(th) * u[1]];
    const into = [mid[0] - w * cos(th) * n[0], mid[1] - w * cos(th) * n[1]];
    h.parts.draw([corner, foot, into, mid].map((p) => [...p, 0.3]));
    put(h.along, at, th + P, c.along, F, `${newtons(c.along)} down it`, v3(-0.2, 0.42, 0));
    const f = q.f * c.m; // positive down the slope, or up it when the load leads
    const side = (f * way > 0 ? 1 : -1);
    const edge = on(d + (side * h.body.w * size) / 2, 0.08);
    const lift = side > 0 && tied(s) ? -0.34 : 0.34;
    put(h.f, v3(...edge, 0.4), th + (side > 0 ? 0 : P), abs(f), F, `friction ${newtons(abs(f))}`, tied(s) && side < 0 ? v3(-0.8, 0.22, 0) : v3(-lift * n[0] + 0.25 * side, -0.38, 0));
    if (q.regime === 'static') h.limit.set([...edge, 0.38], [edge[0] + side * c.limit * F * u[0], edge[1] + side * c.limit * F * u[1], 0.38]);
    else h.limit.hide();
    stage.say(tags.limit, `limit ${newtons(c.limit)}`);
    const tip = [edge[0] + side * c.limit * F * u[0], edge[1] + side * c.limit * F * u[1]];
    tags.limit.position.set(tip[0] + side * 0.3 - 0.75 * n[0], tip[1] - 0.72, 0);
    stage.show(tags.limit, q.regime === 'static');
    if (tied(s)) {
      const cord = s.hang * (G - q.a);
      const nose = on(d + (h.body.w * size) / 2, half);
      put(h.T, v3(...nose, 0.4), th, cord, F, `pull ${newtons(cord)}`, v3(-0.5, 0.45, 0));
      const { x, y } = h.load.o.position;
      put(h.up, v3(x, y, 0.5), P / 2, cord, F, '', v3());
      put(h.w, v3(x, y, 0.5), -P / 2, s.hang * G, F, newtons(s.hang * G), v3(0.75, -0.2, 0));
    } else for (const o of [h.T, h.up, h.w]) o.hide();
    const ma = s.block * q.a * way;
    if (abs(ma) > 1e-6) put(h.ma, v3(...on(d + (Math.sign(ma) * h.body.w * size) / 2, 1.7 * half), 0.4), th + (ma > 0 ? 0 : P), abs(ma), F, `ma ${newtons(abs(ma))}`, v3((ma > 0 ? 0.35 : -0.5), 0.32, 0)); else h.ma.hide();
    const v = q.v * way;
    const top0 = max(abs(s.v0), abs(run.state(T).v), 0.1);
    const nose = on(d + ((v > 0 ? 1 : -1) * h.body.w * size) / 2, 2 * half + 0.75);
    if (abs(v) > 0.02 && !tied(s) && t > 0) put(h.v, v3(...nose, 0.4), th + (v > 0 ? 0 : P), abs(v), 1.3 / top0, `${steady(abs(v), top0)} m/s`, v3(0, 0.32, 0)); else h.v.hide();

    // The shove, held by its tip while the block waits.
    const shoving = !tied(s) && s.v0 && t < 0.02 * T;
    h.K = 0.24;
    h.from = on(d + (h.body.w * size) / 2, half);
    if (shoving) {
      h.aim.set(v3(...h.from, 0.45), v3(u[0], u[1], 0).multiplyScalar(-s.v0 * h.K), `${fig(-s.v0)} m/s`, [-0.25, 0.38, 0]);
      h.aim.hold(!ctx.blind);
    } else h.aim.hide();

    stage.say(tags.mass, `${ctx.blind && s.hide.includes('mass') ? '' : `${fig(s.block)} kg, `}μₛ ${fig(s.mus)}, μₖ ${fig(s.muk)}`);
    tags.mass.position.set(FOOT[0] + 2.6, FOOT[1] - 0.42, 0);
    stage.say(tags.verdict, run.holds ? 'it holds' : run.rests && t >= run.tStop ? 'it stops and stays' : run.tStop !== null && abs(t - run.tStop) < 0.04 * T ? 'stops, and slides back' : '');
    tags.verdict.position.set(...on(d + 0.4, 2 * half + 1.75), 0);
    stage.show(tags.verdict, !!tags.verdict.element.textContent);
    stage.say(tags.hint, 'Lift the end');
    tags.hint.position.set(top[0] + (tied(s) ? -1.1 : -0.2), top[1] + 0.75, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [{ object: h.body.o, r: 0.34 * size }];
  },
  law: (s) => (tied(s)
    ? [String.raw`\textcolor{#58c4dd}{Mg}-\textcolor{#58c4dd}{mg\sin\theta}\pm\textcolor{#fc6255}{f}=\textcolor{#b58bc8}{(m+M)a}`, String.raw`\textcolor{#ffd700}{T}=M(g-a)`]
    : [String.raw`\textcolor{#83c167}{N}=mg\cos\theta`, String.raw`\textcolor{#58c4dd}{mg\sin\theta}\pm\textcolor{#fc6255}{f}=\textcolor{#b58bc8}{ma}`]),
  liveRows: (s, c) => term('weight down it', newtons(c.along), CSS.blue) + term('N', newtons(c.N), CSS.green) + term(c.regime === 'static' ? 'friction, holding' : 'friction, sliding', newtons(c.f), CSS.red)
    + term('most it can hold', newtons(c.limit), CSS.red) + (tied(s) ? term('pull of the rope', newtons(c.T), CSS.gold) : term('lets go at', `${fig(c.repose)}°`)) + total('a', `${fig(abs(c.a))} m/s²`),
  coach(s, c) {
    if (tied(s)) return c.holds
      ? { title: 'Friction makes up the difference', body: `The load pulls with its full weight, ${newtons(c.T)}. Friction takes the ${newtons(c.f)} left over, and could take ${newtons(c.limit)}. Nothing moves, so μₖ has no part in this.` }
      : { title: 'The rope pulls with less than the load’s weight', body: `The load weighs ${newtons(s.hang * G)} but the rope carries ${newtons(c.T)}. The difference is what speeds the load up. Block and load share one acceleration, ${fig(abs(c.a))} m/s².` };
    if (c.holds) return { title: 'Friction gives what is needed', body: `The weight pulls ${newtons(c.along)} down the ramp, so friction pushes ${newtons(c.f)} up it. The faint bar is the most it could give, ${newtons(c.limit)}. Lift the end past ${fig(c.repose)}° and the bar is too short.` };
    if (s.v0 < 0) return { title: 'Slower back than out', body: `Going up, friction and the weight both pull down the ramp. ${c.rests ? 'It stops, friction swaps sides, and it is enough to hold.' : 'It stops, friction swaps sides, and now they oppose each other. The marks are wide on the way up and close on the way back.'}` };
    return { title: 'It let go, and friction dropped', body: `At rest friction could give ${newtons(c.limit)}. Sliding it gives ${newtons(c.kin)}, whatever the speed. What is left speeds the block up. The mass cancels: a heavier crate lets go at the same ${fig(c.repose)}°.` };
  },
});
