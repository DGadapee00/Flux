/**
 * Shows motion measured by a distance r and an angle θ from one fixed point. A radar gun reads ṙ, the part of
 * the velocity along the line of sight, so it reads low for a car that passes at an angle. A collar sliding out
 * on a turning arm has r̈ = 0 and θ̈ = 0, and still accelerates: in by rθ̇² and sideways by 2ṙθ̇.
 *
 * compute() has r(t) and θ(t) in closed form. verify() differentiates x = r cos θ and y = r sin θ numerically
 * and projects the result on the two directions.
 */
import { polarComponents, polarNumeric, straightPass } from '@flux/subjects/mechanics/polar.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock } from '@flux/shells/scene/clock.js';
import { steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, fatLine, grip, iron, steel, updateFatLine } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total, watchSpeed } from '../scene/lab.js';
import { PURPLE, WHITE, createLink, ladder, take } from '@flux/shells/scene/parts.js';
import { fig } from '../ui/format.js';

const { abs, max, min, round } = Math;
const N = 260;
const V = { v: true, a: false };
const A = { v: false, a: true };
const scenarios = [
  { id: 'radar', short: 'Radar gun', name: 'A car driving past a radar gun', kind: 'radar', d: 20, u: 25, x0: -60, t: 0, show: V },
  { id: 'arm', short: 'Turning arm', name: 'A collar sliding out along a turning arm', kind: 'arm', r0: 0.4, u: 0.3, ad: 0, w: 2, al: 0, t: 0, show: A },
  { id: 'cam', short: 'Cam', name: 'A cam follower, r = R₀ + e cos θ', kind: 'cam', R0: 0.3, e: 0.08, w: 3, t: 0, show: A },
];

/** How long one run lasts. On the arm it stops before the collar reaches the pivot. */
export function runTime(s) {
  if (s.kind === 'cam') return (2 * Math.PI) / max(0.2, abs(s.w));
  if (s.kind === 'radar') return s.tEnd ?? (2 * abs(s.x0)) / max(1, abs(s.u));
  const T = s.tEnd ?? 1.6;
  for (let i = 1; i <= 200; i++) {
    const t = (T * i) / 200;
    if (s.r0 + s.u * t + 0.5 * (s.ad || 0) * t * t < 0.05 && s.u + (s.ad || 0) * t < 0) return (T * (i - 1)) / 200 || T / 200;
  }
  return T;
}

/** r, θ and their first two derivatives at time t, in closed form. */
export function motionAt(s, t) {
  if (s.kind === 'cam') {
    const th = s.w * t;
    return { r: s.R0 + s.e * Math.cos(th), rd: -s.e * s.w * Math.sin(th), rdd: -s.e * s.w * s.w * Math.cos(th), th, thd: s.w, thdd: 0 };
  }
  if (s.kind === 'radar') return straightPass({ d: s.d, u: s.u, x0: s.x0, t });
  const ad = s.ad || 0;
  return { r: s.r0 + s.u * t + 0.5 * ad * t * t, rd: s.u + ad * t, rdd: ad, th: s.w * t + 0.5 * s.al * t * t, thd: s.w + s.al * t, thdd: s.al };
}
const tidy = (x) => (abs(x) < 1e-9 ? 0 : x);

export function polarAt(s, t) {
  const m = motionAt(s, t);
  const c = polarComponents(m);
  return { ...m, ...c, rthd2: m.r * m.thd * m.thd, cor: 2 * m.rd * m.thd, rthdd: m.r * m.thdd };
}

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, { x: { name: 'x', unit: 'm', at: [-5, 5], n: 7 }, y: { name: 'y', unit: 'm', at: [-2.6, 2.6], n: 4 } });
  const body = stage.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.26, 0.26), steel()));
  const gun = stage.add(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.44, 28), iron()));
  gun.geometry.rotateZ(-Math.PI / 2);
  const trace = createTrace(stage, N);
  trace.dot.scale.setScalar(0.01);
  const arrow = (color, css, rank) => stage.force(color, css, rank);
  return {
    stage, win, body, gun, trace,
    pin: stage.bead(0.1, M.white, false),
    grips: { body: grip(body, 0.42), gun: grip(gun, 0.45) },
    arm: stage.add(fatLine([0, 0, 0, 0, 0, 1], { color: M.grey, width: 7 })),
    r: createLink(stage, { color: M.blue, width: 1.8, opacity: 0.7, answer: false }),
    road: createLink(stage, { width: 1.4, opacity: 0.35, answer: false }),
    turn: stage.add(fatLine(new Array(49 * 3).fill(0), { color: M.green, width: 2, opacity: 0.8 }), true),
    v: arrow(M.white, WHITE, 9), vr: arrow(M.blue, CSS.blue, 8), vth: arrow(M.green, CSS.green, 7),
    a: arrow(M.purple, PURPLE, 9), rdd: arrow(M.blue, CSS.blue, 6), cen: arrow(M.blue, CSS.blue, 8), rthdd: arrow(M.green, CSS.green, 6), cor: arrow(M.green, CSS.green, 8),
    tags: {
      r: stage.tag('', { cls: 'part', color: CSS.blue, rank: 5, answer: true }),
      th: stage.tag('', { cls: 'part', color: CSS.green, rank: 4, answer: true }),
      gun: stage.tag('', { cls: 'live', color: CSS.blue, rank: 10, answer: true }),
      zero: stage.tag('', { cls: 'live', color: PURPLE, rank: 9, answer: true }),
      hint: stage.tag('', { cls: 'hint', rank: 11 }),
    },
    offered: true, points: [], i: 0,
  };
}

const v3 = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const time = clock({ end: runTime });
const setPace = (s) => { s.run.speed = watchSpeed(runTime(s), 5, 9); };

export default defineScene({
  id: 'polar', exam: 'u1', title: 'Polar', hint: 'Drag the car, or the radar gun.', gapLimit: 1e-4, scenarios,
  scene: {
    views: { plan: { label: 'From above', flat: true, dir: [0, 0, 1], at: [0, -0.1, 0], w: 5.9, h: 3.7 } },
    hand: {
      parts: (h) => [{ grip: h.grips.gun, axis: 'y', gun: true }, { grip: h.grips.body, track: () => ({ points: h.points, i: h.i }) }],
      down(s, h) { take(s, h); },
      move(s, h, at, { gun }) {
        if (gun) s.d = max(2, min(60, round((h.win.inv('y', h.points[0][1]) - h.win.inv('y', at)) * 2) / 2));
        else s.t = (runTime(s) * at) / (N - 1);
      },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['d', 'Distance from the road (m)', [2, 60, 0.5]],
    ['u', 'Speed of the car (m/s)', (s) => (s.kind === 'radar' ? [5, 40, 0.5] : [-1, 1, 0.05])],
    ['r0', 'Distance out at the start (m)', [0, 1, 0.05]],
    ['ur', 'Sliding out at (m/s)', [-0.8, 0.8, 0.05], CSS.blue],
    ['w', 'Turning at (rad/s)', [-4, 4, 0.1], CSS.green],
    ['al', 'Spinning up at (rad/s²)', [-4, 4, 0.1], CSS.green],
    ['e', 'Lift of the cam, e (m)', [0, 0.25, 0.01], CSS.blue],
  ],
  get: (s, key) => (key === 'ur' ? s.u ?? 0 : s[key] ?? 0),
  set(s, key, v) { s[key === 'ur' ? 'u' : key] = v; setPace(s); s.t = min(s.t, runTime(s)); },
  hidden: (s, key) => !{ radar: ['d', 'u'], arm: ['r0', 'ur', 'w', 'al'], cam: ['w', 'e'] }[s.kind].includes(key),
  switches: [['v', 'Velocity'], ['a', 'Acceleration']],
  note: 'Drag the body along its path. Drag the radar gun nearer the road or further back.',
  ...time,
  pace: setPace,
  sweep: (s) => ({ key: 't', lo: 0, hi: runTime(s) }),
  compute(s) {
    const t = min(max(s.t, 0), runTime(s));
    const q = polarAt(s, t);
    return { t, r: q.r, th: q.th, rd: tidy(q.rd), thd: q.thd, rdd: tidy(q.rdd), thdd: tidy(q.thdd), vr: tidy(q.vr), vth: q.vth, v: q.v, ar: tidy(q.ar), ath: tidy(q.ath), a: tidy(q.a), rthd2: q.rthd2, cor: tidy(q.cor), rthdd: tidy(q.rthdd) };
  },
  verify(s, c) {
    const n = polarNumeric((t) => motionAt(s, t).r, (t) => motionAt(s, t).th, c.t);
    const [V0, A0] = [max(1, c.v), max(1, c.a, c.rthd2, abs(c.rdd))];
    return max(abs(n.vr - c.vr) / V0, abs(n.vth - c.vth) / V0, abs(n.ar - c.ar) / A0, abs(n.ath - c.ath) / A0);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    const T = runTime(s);
    const radar = s.kind === 'radar';
    const run = Array.from({ length: N }, (_, i) => polarAt(s, (T * i) / (N - 1)));
    const place = (q) => [q.r * Math.cos(q.th), q.r * Math.sin(q.th)];
    if (!h.held) {
      const all = [[0, 0], ...run.map(place)];
      const [x0, x1, y0, y1] = [min(...all.map((q) => q[0])), max(...all.map((q) => q[0])), min(...all.map((q) => q[1])), max(...all.map((q) => q[1]))];
      const m = max((x1 - x0) / (radar ? 9.4 : 8), (y1 - y0) / (radar ? 3 : 4.3), 0.02);
      const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
      win.fit({ x: [cx - 5 * m, cx + 5 * m], y: [cy - 2.6 * m, cy + 2.6 * m] });
      const big = (f) => ladder(max(1e-3, ...run.map(f)) / 2);
      h.step = { v: big((q) => q.v), a: big((q) => max(abs(q.rdd), q.rthd2, abs(q.cor), abs(q.rthdd), q.a)) };
    }
    win.face(ctx);
    const { X, Y } = win;
    const now = polarAt(s, ctx.blind ? 0 : c.t);
    h.points = run.map((q) => { const [x, y] = place(q); return [X(x), Y(y), 0.05]; });
    h.i = ((ctx.blind ? 0 : c.t) / T) * (N - 1);
    h.trace.draw(h.points, h.i);
    const O = v3(X(0), Y(0));
    const [px, py] = place(now);
    const P = v3(X(px), Y(py));
    const er = v3(Math.cos(now.th), Math.sin(now.th));
    const eth = v3(-Math.sin(now.th), Math.cos(now.th));
    h.pin.position.copy(O);
    h.gun.visible = radar;
    h.grips.gun.visible = radar;
    h.gun.position.copy(O);
    h.gun.rotation.z = now.th;
    h.body.position.set(P.x, P.y, 0);
    h.body.rotation.z = radar ? 0 : now.th;
    h.body.scale.set(radar ? 1 : 0.8, 1, 1);
    h.arm.visible = !radar;
    if (!radar) {
      const tip = O.clone().addScaledVector(er, 1.12 * max(...run.map((q) => q.r)) * (X(1) - X(0)));
      updateFatLine(h.arm, [O.x, O.y, -0.2, tip.x, tip.y, -0.2]);
      h.r.hide();
      h.road.hide();
    } else {
      h.r.set(O.toArray(), P.toArray());
      h.road.set([win.at.x[0], P.y - 0.3, 0], [win.at.x[1], P.y - 0.3, 0]);
    }

    const show = { v: s.show.v !== false, a: s.show.a !== false };
    const z = v3(0, 0, 0.3);
    const from = P.clone().add(z);
    const put = (f, on, value, dir, step, text, side) => {
      if (on && abs(value) / step > 0.14) f.set(from, value < 0 ? dir.clone().negate() : dir, abs(value) / step, text, side);
      else f.hide();
    };
    const word = (x, step) => steady(abs(x), step * 2);
    const off = (dir, k) => dir.clone().multiplyScalar(k);
    const { v: sv, a: sa } = h.step;
    const vel = off(er, now.vr).add(off(eth, now.vth));
    const both = show.v && show.a;
    put(h.vr, show.v, now.vr, er, sv, `${word(now.vr, sv)} along r`, off(eth, now.vth > 0 ? -0.35 : 0.35));
    put(h.vth, show.v, now.vth, eth, sv, `${word(now.vth, sv)} across`, off(er, now.vr > 0 ? -0.4 : 0.4));
    if (show.v && now.v > 1e-9) h.v.set(from, vel.normalize(), now.v / sv, `${steady(now.v, sv * 2)} m/s`, v3(0, radar ? 0.32 : 0.28)); else h.v.hide();
    const nudge = off(eth, 0.09);
    const lane = off(er, 0.09);
    put(h.cen, show.a, -now.rthd2, er, sa, `turning ${word(now.rthd2, sa)}`, off(eth, now.cor > 0 ? -0.45 : 0.45));
    put(h.rdd, show.a, now.rdd, er, sa, `r̈ ${word(now.rdd, sa)}`, off(eth, now.cor > 0 ? -0.45 : 0.45));
    if (h.rdd.arrow.visible && now.rdd < 0) h.rdd.arrow.position.add(nudge);
    put(h.cor, show.a, now.cor, eth, sa, `sliding ${word(now.cor, sa)}`, off(er, 0.4));
    put(h.rthdd, show.a, now.rthdd, eth, sa, `spinning up ${word(now.rthdd, sa)}`, off(er, now.rthdd * now.cor < 0 ? 0.4 : -0.4));
    if (h.rthdd.arrow.visible && now.rthdd * now.cor > 0) h.rthdd.arrow.position.add(lane);
    const acc = off(er, now.ar).add(off(eth, now.ath));
    const zero = now.a / sa < 0.14;
    if (show.a && !zero) h.a.set(from, acc.normalize(), now.a / sa, `${word(now.a, sa)} m/s²`, off(off(er, now.ar).add(off(eth, now.ath)).normalize(), 0.45)); else h.a.hide();
    stage.say(tags.zero, 'they cancel: a = 0');
    tags.zero.position.set(P.x, P.y - 0.75, 0);
    stage.show(tags.zero, show.a && zero && radar);

    // The angle θ, drawn at the origin from the x direction.
    const R = min(0.75, 0.6 * O.distanceTo(P));
    const sweep = radar ? now.th : ((now.th % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    updateFatLine(h.turn, Array.from({ length: 49 }, (_, i) => { const a = (sweep * i) / 48; return [O.x + R * Math.cos(a), O.y + R * Math.sin(a), 0.02]; }).flat());
    stage.say(tags.th, `turns ${fig(abs(now.thd))} rad/s`);
    tags.th.position.set(O.x + (radar ? 1.35 : 0), O.y - (radar ? 0.05 : 0.35), 0);
    stage.show(tags.th, !both);
    stage.say(tags.r, `r ${steady(now.r, win.goal.x[1] - win.goal.x[0])} m`);
    tags.r.position.copy(O).lerp(P, 0.5).addScaledVector(eth, radar ? 0.5 : -0.35);
    stage.say(tags.gun, `reads ${word(now.vr, sv)} m/s`);
    tags.gun.position.set(O.x, O.y - 0.5, 0);
    stage.show(tags.gun, radar);
    stage.say(tags.hint, radar ? 'Drag the car or the gun' : 'Drag the collar');
    tags.hint.position.set(P.x, P.y + (radar ? 0.95 : 0.7), 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [{ object: h.body, r: 0.18 }, ...(radar ? [{ object: h.gun, r: 0.16 }] : [])];
  },
  law: () => [String.raw`\vec v=\textcolor{#58c4dd}{\dot r\,\vec e_r}+\textcolor{#83c167}{r\dot\theta\,\vec e_\theta}`, String.raw`\vec a=\textcolor{#58c4dd}{(\ddot r-r\dot\theta^2)\vec e_r}+\textcolor{#83c167}{(r\ddot\theta+2\dot r\dot\theta)\vec e_\theta}`],
  liveRows: (s, c) => (s.show.v !== false ? term('along r', `${fig(c.vr)} m/s`, CSS.blue) + term('across r', `${fig(c.vth)} m/s`, CSS.green) + total('speed', `${fig(c.v)} m/s`) : '')
    + (s.show.a !== false ? term('along r', `${fig(c.ar)} m/s²`, CSS.blue) + term('across r', `${fig(c.ath)} m/s²`, CSS.green) + total('acceleration', `${fig(c.a)} m/s²`) : ''),
  coach(s, c) {
    if (s.kind === 'radar' && s.show.a !== false) return { title: 'Two terms that cancel', body: `The car goes straight at a steady speed, so its acceleration is zero. Yet $\\ddot r$ is ${fig(c.rdd)} m/s², because the distance falls more and more slowly and then grows. The term $r\\dot\\theta^2$ is as large the other way. That is why $\\ddot r$ alone is not an acceleration.` };
    if (s.kind === 'radar') return { title: 'A radar gun reads low', body: `The car does ${fig(c.v)} m/s all the way. The gun only sees how fast its own distance to the car changes: ${fig(abs(c.rd))} m/s now. Far down the road the two nearly agree. As the car passes, the gun reads zero. Put the gun nearer the road and it reads true for longer.` };
    if (s.kind === 'cam') return { title: 'The follower is pushed in and out', body: `The arm turns steadily, so $\\ddot\\theta$ is zero. The pin still moves in and out by e each turn, and the push needed changes with every angle. The radial part is ${fig(c.ar)} m/s² now.` };
    return { title: 'Nothing speeds up, and it accelerates', body: `The arm turns steadily and the collar slides out steadily, so $\\ddot r$ and $\\ddot\\theta$ are both zero. It still needs ${fig(c.rthd2)} m/s² inward to keep turning. It also needs ${fig(c.cor)} m/s² sideways, because further out it must go faster. Half of that is from $r$ growing and half from the outward velocity turning.` };
  },
});
