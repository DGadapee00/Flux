/**
 * Shows the push of a track at every point of a ride. The green comb stands on the track, toward the centre of the
 * bend, and each tooth is as long as the push there. It is longest at the bottom and thinnest at the top. Let the
 * block go from too low and the comb runs out before the top: the track cannot pull, so the block leaves it and
 * falls. Over a hill the same sum has the centre below, so the push is less than the weight.
 *
 * compute() rides the track on the clock (RK4 along the arc). verify() uses energy for the speed and
 * ΣF = m v²/ρ for the push.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { hillRide, loopRide } from '@flux/subjects/mechanics/track.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip, steel } from '@flux/shells/scene/stage.js';
import { defineScene, term, total, watchSpeed } from '../scene/lab.js';
import { WHITE, createAim, take } from '../scene/parts.js';
import { createFlashes, createLines, flashEvery, put, v3 } from '../scene/bodies.js';
import { fig } from '../ui/format.js';

const { PI, abs, cos, hypot, max, min, round, sin, sqrt } = Math;
const base = { mass: 0.5, radius: 0.4, vb: 5, from: 'crest', t: 0 };
const scenarios = [
  { id: 'loop', short: 'Round the loop', name: 'A block let go high enough', ...base },
  { id: 'low', short: 'Too low', name: 'A block let go from too low', ...base, vb: 4 },
  { id: 'hill', short: 'Over a hill', name: 'A car over a crest and through a dip', ...base, mass: 1200, radius: 50, vb: 18 },
];
const hill = (s) => s.scenarioId === 'hill';
const ride = (s) => (hill(s) ? hillRide({ rho: s.radius, v: s.vb, from: s.from }) : loopRide({ radius: s.radius, vb: s.vb }));
const end = (s) => max(1e-3, ride(s).tEnd);
const time = clock({ end });
const pace = (s) => { s.run.speed = watchSpeed(end(s), 5, 9); };

/** Metres to the scene. The loop keeps one size on the picture, whatever its radius. */
function frame(s) {
  if (!hill(s)) { const K = 1.12 / s.radius; return { K, X: (x) => 1.15 + x * K, Y: (y) => -1.85 + y * K }; }
  const q = ride(s);
  const K = 7.4 / q.track.at(q.track.length).x;
  return { K, X: (x) => -3.7 + x * K, Y: (y) => (s.from === 'dip' ? -1.1 : 0.15) + y * K };
}

function build(ctx) {
  const stage = createStage(ctx);
  const block = stage.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.3), steel()));
  const start = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), new THREE.MeshBasicMaterial({ color: M.yellow })));
  const f = (color, css, rank) => stage.force(color, css, rank);
  return {
    stage, block, start,
    rail: createLines(stage, { width: 4, opacity: 0.9, most: 420 }), marks: createLines(stage, { width: 1.6, opacity: 0.55 }),
    comb: createLines(stage, { color: M.green, width: 2, opacity: 0.8, most: 420, answer: true }), rest: createLines(stage, { color: M.green, width: 1.5, opacity: 0.25, most: 420, answer: true }),
    flight: createLines(stage, { color: M.yellow, width: 3, opacity: 0.9, most: 100, answer: true }),
    flashes: createFlashes(stage, { most: 30, r: 0.045 }),
    let: grip(start, 0.55), hold: grip(block, 0.45),
    aim: createAim(stage, { color: M.white, css: WHITE, rank: 9 }),
    N: f(M.green, CSS.green, 9), W: f(M.blue, CSS.blue, 7), v: f(M.white, WHITE, 6),
    tags: {
      high: stage.tag('', { cls: 'part', color: CSS.yellow, rank: 8, given: true }), need: stage.tag('', { cls: 'part', rank: 6, answer: true }), R: stage.tag('', { cls: 'part', rank: 6, given: true }),
      verdict: stage.tag('', { cls: 'live', rank: 9, answer: true }), hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    offered: true, key: '',
  };
}
const newtons = (F) => (abs(F) >= 1000 ? `${fig(F / 1000)} kN` : `${fig(F)} N`);
const inward = (p) => [-sin(p.psi), cos(p.psi)];

export default defineScene({
  id: 'loop', exam: 'u2', title: 'Vertical loop', hint: 'Drag the yellow dot up the ramp and let go.', gapLimit: 1e-4, scenarios,
  scene: {
    views: { track: { label: 'The track', flat: true, dir: [0, 0, 1], at: [-0.05, -0.05, 0], w: 4.3, h: 3.1 } },
    hand: {
      parts: (h) => [{ grip: h.aim.grip, axis: 'x', aim: true }, { grip: h.let, axis: 'y', start: true }, { grip: h.hold, track: (o) => o.path && { points: o.path, i: o.now } }],
      down(s, h, { start, aim }) { take(s, h); h.set = start || aim; if (h.set) s.t = 0; },
      move(s, h, at, { start, aim }) {
        if (aim) { s.vb = min(30, max(8, round((at - h.tail) / h.KV * 2) / 2)); return; }
        if (start) {
          const y = min(3.4, max(0.15, (at - frame(s).Y(0)) / (frame(s).K * s.radius))) * s.radius;
          s.vb = round(sqrt(2 * G * y) * 50) / 50;
          return;
        }
        s.t = (at / (h.path.length - 1)) * end(s);
      },
      up(s, h) { h.held = false; if (h.set) { pace(s); runOn(s); } h.set = false; },
    },
  },
  sliders: [
    ['high', 'Let go from (radii above the bottom)', [0.2, 6, 0.05], CSS.yellow],
    ['vb', 'Speed at the start (m/s)', [8, 30, 0.5], CSS.yellow],
    ['radius', 'Radius (m)', (s) => (hill(s) ? [20, 120, 1] : [0.1, 1.5, 0.05])],
    ['mass', 'Mass (kg)', (s) => (hill(s) ? [600, 3000, 50] : [0.1, 5, 0.1]), CSS.blue],
  ],
  get: (s, key) => (key === 'high' ? Number((s.vb ** 2 / (2 * G * s.radius)).toFixed(2)) : s[key]),
  set(s, key, v) {
    if (key === 'high') s.vb = sqrt(2 * G * v * s.radius);
    else if (key === 'radius' && !hill(s)) { s.vb *= sqrt(v / s.radius); s.radius = v; } else s[key] = v;
  },
  hidden: (s, key) => (key === 'high' ? hill(s) : key === 'vb' ? !hill(s) : false),
  note: 'The green teeth are the track’s push at each point. They cannot turn over: a track pushes and never pulls.',
  ...time,
  pace,
  sweep: () => ({ key: 'vb', lo: 2, hi: 9 }),
  compute(s) {
    const q = ride(s);
    const T = end(s);
    const t = min(max(s.t, 0), T);
    const p = q.state(t);
    const v = hypot(p.vx, p.vy);
    const inLoop = !hill(s) && p.on && p.s >= q.sIn && p.s <= q.sIn + 2 * PI * s.radius;
    return {
      t, tEnd: T, how: q.how, x: p.x, y: p.y, speed: v, k: p.on ? p.k : 0, psi: p.on ? p.psi : 0, on: p.on, N: s.mass * p.push, W: s.mass * G, an: p.on ? v * v * p.k : 0,
      phi: inLoop ? (((p.s - q.sIn) / s.radius) * 180) / PI : null, H: s.vb ** 2 / (2 * G), least: 2.5 * s.radius, vTopLeast: sqrt(G * s.radius), vTop2: s.vb ** 2 - 4 * G * s.radius,
      leaves: q.leaves, phiLeaves: q.phiLeaves == null ? null : (q.phiLeaves * 180) / PI, leaveSpeed: hill(s) ? sqrt(G * s.radius) : null,
    };
  },
  verify(s, c) {
    // Energy from where it began, and ΣF across the track with that speed.
    const v2 = s.vb ** 2 - 2 * G * c.y;
    const scale = max(s.vb ** 2, G * s.radius);
    const speed = abs(v2 - c.speed ** 2) / scale;
    const push = c.on ? abs(c.N / s.mass - (v2 * c.k + G * cos(c.psi))) / G : 0;
    // Where it leaves, the weight alone gives the bend.
    const off = c.leaves && c.leaves.t > 0 ? abs(c.leaves.v ** 2 / s.radius + G * cos(ride(s).track.at(c.leaves.s).psi) * (hill(s) ? -1 : 1)) / G : 0;
    return max(speed, push, off);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const q = ride(s);
    const { K, X, Y } = frame(s);
    const T = c.tEnd;
    const t = ctx.blind ? 0 : c.t;
    const p = q.state(t);
    const { track } = q;
    const at = (sv, up = 0) => { const r = track.at(sv); const n = inward(r); return [X(r.x) + up * n[0], Y(r.y) + up * n[1]]; };
    const L = track.length;
    const key = [s.scenarioId, s.radius, s.vb, s.from].join();
    if (key !== h.key) {
      h.key = key;
      h.rail.draw(Array.from({ length: 301 }, (_, i) => at((L * i) / 300)));
      h.path = Array.from({ length: 161 }, (_, i) => { const r = q.state((T * i) / 160); return new THREE.Vector3(X(r.x), Y(r.y), 0.2); });
    }
    h.now = round((t / T) * 160);
    // The comb, to one scale over the ride. It stands where the block has pushed, and ends where it leaves.
    const upTo = q.leaves ? q.leaves.s : q.back ? q.state(q.tTurn).s : L;
    const from = q.s0 || 0;
    const M0 = 90;
    const teeth = Array.from({ length: M0 + 1 }, (_, i) => from + ((upTo - from) * i) / M0).map((sv) => ({ s: sv, push: max(0, q.at(sv).push) }));
    const most = max(...teeth.map((o) => o.push));
    const C = (hill(s) ? 1.35 : 0.72) / most;
    const reached = t > (q.tTurn ?? Infinity) ? upTo : p.on ? p.s : upTo;
    const comb = (list) => [...list.map((o) => [at(o.s), at(o.s, o.push * C)]), list.map((o) => at(o.s, o.push * C))];
    const [past, ahead] = [teeth.filter((o) => o.s <= reached + 1e-9), teeth.filter((o) => o.s >= reached - (upTo - from) / M0)];
    h.comb.draw(...(past.length > 1 ? comb(past) : []));
    h.rest.draw(...(ahead.length > 1 ? comb(ahead) : []));
    h.flight.draw(q.leaves ? Array.from({ length: 41 }, (_, i) => { const r = q.state(q.leaves.t + ((T - q.leaves.t) * i) / 40); return [X(r.x), Y(r.y), 0.1]; }) : [[0, -60], [0, -61]]);

    // The block rides on the inner side, turned with the track. In the air it keeps its last turn.
    const psi = p.on ? p.psi : track.at(q.leaves.s).psi;
    const n = [-sin(psi), cos(psi)];
    const mid = [X(p.x) + 0.13 * n[0], Y(p.y) + 0.13 * n[1]];
    h.block.position.set(...mid, 0.2);
    h.block.rotation.z = psi;
    const dt = flashEvery(T, 16);
    h.flashes.draw((tt) => { const r = q.state(tt); return [X(r.x), Y(r.y), 0.05]; }, T, dt, t);

    const F = C / s.mass;
    const mass = s.mass;
    const w = v3(...mid, 0.45);
    const Nn = p.push * mass;
    if (p.on) put(h.N, w, psi + PI / 2, Nn, F, newtons(Nn), v3(n[0] < -0.3 ? 0.55 : 0.72, 0.12, 0)); else h.N.hide();
    put(h.W, w, -PI / 2, c.W, F, newtons(c.W), v3(-0.55, -0.12, 0));
    const vMax = max(s.vb, 0.1);
    const v = hypot(p.vx, p.vy);
    if (v > 0.12 * vMax && t > 0.01 * T) put(h.v, w, Math.atan2(p.vy, p.vx), v, 1.05 / vMax, `${steady(v, vMax)} m/s`, v3(0.2 * Math.sign(p.vx || 1) + 0.35 * n[0], 0.3 * Math.sign(n[1] || 1), 0)); else h.v.hide();

    // Where it starts.
    const loops = !hill(s);
    h.start.visible = h.let.visible = loops;
    if (loops) {
      const S = at(q.s0);
      h.start.position.set(...S, 0.3);
      h.marks.draw([[S[0] - 0.55, S[1]], [S[0] - 0.12, S[1]]], [at(track.starts[1] - (2.5 * s.radius - track.at(track.starts[1]).y) / sin((50 * PI) / 180)), [X(0) + 0.9, Y(2.5 * s.radius)]], [[X(0), Y(s.radius)], [X(s.radius * sin(1)), Y(s.radius * (1 - cos(1)))]]);
      const above = c.H > 3.4 * s.radius + 1e-9;
      stage.say(tags.high, above ? `from ${fig(c.H)} m up` : `${fig(c.H)} m up`);
      tags.high.position.set(S[0] + 1.02, S[1] + 0.2, 0);
      stage.say(tags.need, `least start to get round: ${fig(c.least)} m`);
      tags.need.position.set(X(0), Y(2.5 * s.radius) + 0.24, 0);
      stage.say(tags.R, `${fig(s.radius)} m`);
      tags.R.position.set(X(0) + 0.1, Y(s.radius) + 0.22, 0);
    } else {
      h.marks.draw([[0, -60], [0, -61]]);
      stage.say(tags.R, `every bend ${fig(s.radius)} m`);
      tags.R.position.set(0, Y(0) - 2.1, 0);
      stage.say(tags.need, `the road is lost at ${fig(c.leaveSpeed)} m/s over the crest`);
      tags.need.position.set(0, Y(0) + 1.75, 0);
    }
    stage.show(tags.high, loops);
    h.KV = 1.7 / 30;
    h.tail = mid[0] + 0.2;
    if (!loops && t < 0.02 * T) { h.aim.set(v3(h.tail, mid[1], 0.45), v3(s.vb * h.KV, 0, 0), `${fig(s.vb)} m/s`, [0.45, 0.25, 0]); h.aim.hold(!ctx.blind); } else h.aim.hide();
    stage.say(tags.verdict, !p.on ? 'it has left the track' : q.back && t > q.tTurn ? 'it rolls back' : '');
    tags.verdict.position.set(loops ? X(0) : 0, Y(0) + (loops ? 3.6 : 2.2), 0);
    stage.show(tags.verdict, !!tags.verdict.element.textContent);
    stage.say(tags.hint, loops ? 'Slide the dot, and let go' : 'Pull the arrow');
    if (loops) tags.hint.position.set(at(q.s0)[0] + 1.15, at(q.s0)[1] + 0.62, 0); else tags.hint.position.set(-2.4, mid[1] + 0.95, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && (loops || t < 0.02 * T));
    return [{ object: h.block, r: 0.16 }];
  },
  law: (s) => (hill(s)
    ? [String.raw`\text{crest: }\ \textcolor{#58c4dd}{mg}-\textcolor{#83c167}{N}=mv^2/\rho`, String.raw`\text{dip: }\ \textcolor{#83c167}{N}-\textcolor{#58c4dd}{mg}=mv^2/\rho`]
    : [String.raw`\textcolor{#83c167}{N}-\textcolor{#58c4dd}{mg\cos\varphi}=mv^2/\rho`, String.raw`v^2=2g\,(H-y)`]),
  liveRows: (s, c) => (c.phi === null ? '' : term('angle from the bottom', `${fig(c.phi)}°`)) + term('speed', `${fig(c.speed)} m/s`) + term('weight', newtons(c.W), CSS.blue)
    + (hill(s) ? term('N over the weight', fig(c.N / c.W)) : term('speed at the top', c.vTop2 > 0 && c.how === 'round' ? `${fig(sqrt(c.vTop2))} m/s` : 'never there') + term('least it needs there', `${fig(c.vTopLeast)} m/s`)) + total('N', newtons(c.N)),
  coach(s, c) {
    if (hill(s)) return c.how === 'leaves'
      ? { title: 'The road drops away faster than it falls', body: `Bending down with the road takes more than the weight can give, so the push reaches zero and the car flies. Over the crest that happens at ${fig(c.leaveSpeed)} m/s, whatever the mass.` }
      : { title: 'Light on the crest, heavy in the dip', body: 'On the crest the centre of the bend is below, so the weight must win and N is less. In the dip the centre is above, so N must win. The teeth swap from short to long where the bend changes side.' };
    if (c.how === 'leaves') return { title: 'The track cannot pull', body: `The push runs out at ${fig(c.phiLeaves)}° from the bottom, before the block stops moving. From there it is a projectile. It needed to start ${fig(c.least)} m up, 2.5 radii.` };
    if (c.how === 'back') return { title: 'Too slow to pass the side', body: 'Below the level of the centre the weight presses the block on to the track, so it never leaves. It stops, and rolls back.' };
    return { title: 'Hardest at the bottom', body: `At the bottom N holds the weight and bends the path up, ${newtons(s.mass * (G + s.vb ** 2 / s.radius))}. At the top the weight points to the centre and helps, so N is least: ${newtons(s.mass * (c.vTop2 / s.radius - G))}. The two differ by six weights at every speed.` };
  },
});
