/**
 * Shows a banked road seen along itself, with the curve's centre off to the left. The car's speed sweeps up from
 * rest. Slow, friction points up the bank. At one speed it is not needed. Fast, it points down. The faint bars are
 * the most it can give, so the ends of the safe band are where the arrow fills a bar. Turned into ground, the
 * friction a turn needs is a height over speed and bank, and the safe speeds are the floor of a valley.
 *
 * compute() resolves ΣF = ma along and across the road. verify() does it in level and upright axes, and finds the
 * band's ends by halving on the friction needed.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { bankedCurve } from '@flux/subjects/mechanics/dynamics.js';
import { MPH, frictionNeed } from '@flux/subjects/mechanics/highway.js';
import { clock } from '@flux/shells/scene/clock.js';
import { createLandscape } from '@flux/shells/scene/landscape.js';
import { steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, fatLine, grip, updateFatLine } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total } from '../scene/lab.js';
import { PURPLE, WHITE, createLink, createRuler, take } from '@flux/shells/scene/parts.js';
import { arc, createBlock, createLines, put, scaleFor, v3 } from '@flux/shells/scene/bodies.js';
import { fig } from '../ui/format.js';

const { PI, abs, atan, atan2, cos, max, min, sin, sqrt, tan } = Math;
const DEG = PI / 180;
const FT = 0.3048;
const base = { mass: 1000, radius: 40, theta: 20, mu: 0.2, hide: '', t: 0 };
const scenarios = [
  { id: 'band', short: 'With friction', name: 'A ramp banked for 12 m/s', ...base },
  { id: 'bank', short: 'On ice', name: 'The same ramp with no friction', ...base, mass: 1200, mu: 0 },
  { id: 'highway', short: 'A highway', name: 'A 60 mph highway curve, 1,200 ft radius', ...base, mass: 1500, radius: 1200 * FT, theta: atan(0.08) / DEG, mu: 0.12 },
];
const wide = (s) => s.scenarioId === 'highway';
const steepest = (s) => (wide(s) ? 10 : 45);
const solve = (s, speed) => bankedCurve({ mass: s.mass, radius: s.radius, thetaDeg: s.theta, mu: s.mu, speed });
/** The picture's top speed: past the fast end of the band at a fairly steep bank, on a round number. */
function fastest(s) {
  const v = sqrt(s.radius * G * tan(min(75 * DEG, 0.62 * steepest(s) * DEG + atan(s.mu))));
  const own = solve(s, 0).vMax;
  const want = 1.08 * max(v, min(own, 1.6 * v), s.top || 0);
  const step = want > 40 ? 10 : want > 16 ? 5 : want > 6 ? 2 : want > 2 ? 1 : 0.5;
  return step * Math.ceil(want / step);
}
const time = clock({ end: fastest });
const need = (s, v, deg) => abs(frictionNeed(v, s.radius, tan(deg * DEG)));
const CAP = 0.8;

// The road, in the scene. The valley stands far off to its right, so the two pictures never share a view.
const FOOT = [-2.5, -0.75];
const LONG = 5.2;
const FAR = 60;
const WIN = { x: [FAR - 4.2, FAR + 4.2], y: [-1.9, 1.9], z: [2.8, -2.8] };
const N = 90;

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'speed', unit: 'm/s', n: 6, at: WIN.x },
    y: { name: 'friction needed', color: CSS.red, n: 5, at: WIN.y },
    z: { name: 'bank', unit: '°', n: 5, at: WIN.z },
  });
  const line = (n, color, width, opacity = 1) => {
    const o = stage.add(fatLine(new Array(n * 3).fill(0), { color, width, opacity }), true);
    Object.assign(o, { renderOrder: 6 }).material.depthTest = false;
    return o;
  };
  const bead = (color, r, answer = true) => { const o = stage.bead(r, color, answer); o.renderOrder = 7; Object.assign(o.material, { depthTest: false, transparent: true }); return o; };
  const car = createBlock(stage, { w: 1.05, h: 0.5 });
  const knob = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })));
  const speed = bead(M.yellow, 0.13, false);
  const dot = bead(M.yellow, 0.13);
  const f = (color, css, rank) => stage.force(color, css, rank);
  return {
    stage, win, car, knob, speed, dot,
    road: createLines(stage, { width: 4, opacity: 0.9 }), under: createLines(stage, { width: 1.8, opacity: 0.55 }),
    parts: createLines(stage, { color: M.green, width: 1.6, opacity: 0.6, answer: true }),
    more: createLink(stage, { color: M.red, width: 11, opacity: 0.24 }), less: createLink(stage, { color: M.red, width: 11, opacity: 0.24 }),
    ruler: createRuler(stage, { x: [-3.1, 2.9], y: -2.75, name: 'v', unit: 'm/s' }),
    safe: createLink(stage, { color: M.green, width: 9, opacity: 0.6 }),
    best: bead(M.white, 0.08),
    tilt: grip(knob, 0.5), push: grip(speed, 0.5), hold: grip(dot, 0.55),
    W: f(M.blue, CSS.blue, 7), N: f(M.green, CSS.green, 8), f: f(M.red, CSS.red, 9), ma: f(M.purple, PURPLE, 7),
    land: createLandscape(stage, win, { nx: 60, nz: 30, color: M.red, answer: true }),
    slice: line(N, M.yellow, 4), low: line(40, M.green, 3), high: line(40, M.green, 3), floor: line(40, 0xf2ede8, 2.2, 0.8), level: line(2, M.green, 2, 0.8), post: line(2, M.yellow, 2.2, 0.7),
    tags: {
      angle: stage.tag('', { cls: 'part', rank: 7, given: true }), centre: stage.tag('', { cls: 'part', rank: 6, given: true }), car: stage.tag('', { cls: 'part', rank: 5, given: true }),
      now: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, given: true }),
      lo: stage.tag('', { cls: 'part', color: CSS.green, rank: 7, answer: true }), hi: stage.tag('', { cls: 'part', color: CSS.green, rank: 7, answer: true }), best: stage.tag('', { cls: 'part', rank: 6, answer: true }),
      verdict: stage.tag('', { cls: 'live', rank: 9, answer: true }),
      need: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }), level: stage.tag('', { cls: 'part', color: CSS.green, rank: 7, answer: true }), safe: stage.tag('safe speeds', { cls: 'part', color: CSS.green, rank: 6, answer: true }),
      hint: stage.tag('Lift the road’s edge', { cls: 'hint', rank: 10 }), hint2: stage.tag('Drag the yellow dot', { cls: 'hint', rank: 8 }),
    },
    offered: true, key: '',
  };
}
const newtons = (F) => (abs(F) >= 1000 ? `${fig(F / 1000)} kN` : `${fig(F)} N`);
const speedOf = (s, v, top) => `${steady(v, top)} m/s${wide(s) ? `, ${Math.round(v / MPH)} mph` : ''}`;

export default defineScene({
  id: 'curve', exam: 'u2', title: 'Banked curve', hint: 'Drag the speed, or lift the edge of the road.', gapLimit: 1e-6, scenarios,
  scene: {
    views: {
      road: { label: 'The road', flat: true, dir: [0, 0, 1], at: [-0.1, -0.35, 0], w: 4.2, h: 3.4 },
      space: { label: '3D', dir: [-0.42, 0.62, 0.85], at: [FAR, -0.1, 0], w: 6.3, h: 4.4 },
      slice: { label: 'Friction', flat: true, dir: [0, 0, 1], at: [FAR - 0.2, -0.1, 0], w: 5.5, h: 3.3 },
      map: { label: 'Map', flat: true, dir: [0, 1, 0.001], at: [FAR - 0.3, 0, 0.25], w: 5.6, h: 3.9 },
    },
    hand: {
      parts: (h) => [{ grip: h.push, axis: 'x', speed: true }, { grip: h.tilt, axis: 'xy', tilt: true }, { grip: h.hold, axis: h.front ? 'x' : 'xz', land: true }],
      down(s, h) { take(s, h); },
      move(s, h, at, { speed, tilt }) {
        const deg = (v) => { s.theta = min(steepest(s), max(0, wide(s) ? Math.round(v * 10) / 10 : Math.round(v))); };
        if (tilt) return deg(atan2(at.y - FOOT[1], at.x - FOOT[0]) / DEG);
        const top = fastest(s);
        if (speed) { s.t = min(top, max(0, ((at + 3.1) / 6) * top)); return undefined; }
        s.t = min(top, max(0, h.win.inv('x', typeof at === 'object' ? at.x : at)));
        if (typeof at === 'object') deg(h.win.inv('z', at.z));
        return undefined;
      },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['speed', 'Speed (m/s)', (s) => [0, fastest(s), 0.1], CSS.yellow],
    ['theta', 'Bank θ (°)', (s) => [0, steepest(s), wide(s) ? 0.1 : 1]],
    ['mu', 'Static friction μₛ', [0, 0.8, 0.01], CSS.red],
    ['radius', 'Radius of the curve (m)', (s) => (wide(s) ? [150, 900, 5] : [10, 120, 1])],
    ['mass', 'Mass (kg)', [400, 3000, 50], CSS.blue],
  ],
  get: (s, key) => (key === 'speed' ? Number(s.t.toFixed(2)) : key === 'theta' ? Number(s.theta.toFixed(2)) : key === 'radius' ? Number(s.radius.toFixed(1)) : s[key]),
  set(s, key, v) {
    if (key === 'speed') { s.t = v; s.run.playing = false; } else s[key] = v;
  },
  note: 'The road is seen along itself. The curve’s centre is to the left. Friction here is static: nothing slides until the bar is full.',
  ...time,
  pace(s) { s.run.speed = fastest(s) / 9; },
  sweep: () => ({ key: 'theta', lo: 0, hi: 40 }),
  compute(s) {
    const top = fastest(s);
    const v = min(max(s.t, 0), top);
    const q = solve(s, v);
    const nTop = Number.isFinite(q.vMax) ? solve(s, q.vMax).N : Infinity;
    return { ...q, speed: v, tEnd: top, need: q.f / q.N, limit: s.mu * q.N, nTop, W: s.mass * G, ma: s.mass * q.an, e: tan(s.theta * DEG), mph: v / MPH };
  },
  verify(s, c) {
    // Level and upright: no upright acceleration, and v²/R toward the centre.
    const th = s.theta * DEG;
    const level = abs(c.N * sin(th) + c.f * cos(th) - s.mass * c.an) / c.W;
    const upright = abs(c.N * cos(th) - c.f * sin(th) - c.W) / c.W;
    // The band's ends by halving on the friction needed, each side of the speed that needs none.
    const half = (lo, hi, up) => { for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (need(s, m, s.theta) > s.mu === up) hi = m; else lo = m; } return lo; };
    const hi = Number.isFinite(c.vMax) ? half(c.vDesign, 4 * c.vMax + 1, true) : c.vMax;
    const lo = c.vMin > 0 ? half(0, c.vDesign, false) : 0;
    return max(level, upright, hi === c.vMax ? 0 : abs(hi / c.vMax - 1), abs(lo - c.vMin) / max(1, c.vDesign));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const th = s.theta * DEG;
    const top = c.tEnd;
    const v = c.speed;
    const [u, n] = [[cos(th), sin(th)], [-sin(th), cos(th)]];
    const on = (d, up = 0) => [FOOT[0] + d * u[0] + up * n[0], FOOT[1] + d * u[1] + up * n[1]];

    // The road, seen along itself.
    const edge = on(LONG);
    h.road.draw([FOOT, edge]);
    h.under.draw([FOOT, [edge[0], FOOT[1]], edge], arc(...FOOT, 1.2, 0, th));
    h.knob.position.set(...edge, 0.02);
    const mid = on(LONG * 0.52, 0.25);
    h.car.place(...mid, th);
    // A number a problem asks for, or never gives, is not written on the picture.
    const asked = (key) => ctx.blind && s.hide.includes(key);
    stage.say(tags.angle, asked('theta') ? 'θ' : `${fig(s.theta)}°${wide(s) ? `, e = ${fig(c.e)}` : ''}`);
    tags.angle.position.set(FOOT[0] + (wide(s) ? 2.1 : 1.65) * cos(th / 2), FOOT[1] + 1.65 * sin(th / 2) - (s.theta < 14 ? 0.3 : 0), 0);
    stage.say(tags.centre, asked('radius') ? '← centre' : `← centre, ${fig(s.radius)} m`);
    tags.centre.position.set(-3, 1.35, 0);
    stage.say(tags.car, `${asked('mass') ? '' : `${fig(s.mass)} kg, `}μₛ ${fig(s.mu)}`);
    tags.car.position.set(edge[0] - 0.7, FOOT[1] - 0.32, 0);

    const F = scaleFor([c.W, solve(s, min(top, Number.isFinite(c.vMax) ? c.vMax : top)).N], 1.75);
    const at = v3(...mid, 0.35);
    put(h.W, at, -PI / 2, c.W, F, `weight ${newtons(c.W)}`, v3(0.95, -0.1, 0));
    put(h.N, at, th + PI / 2, c.N, F, `N ${newtons(c.N)}`, v3(0.75, 0.25, 0));
    const tip = [mid[0] + c.N * F * n[0], mid[1] + c.N * F * n[1]];
    h.parts.draw([[...mid, 0.3], [tip[0], mid[1], 0.3], [...tip, 0.3]]);
    // Friction acts at the road: up the bank when slow, down it when fast.
    const down = c.f > 0;
    const foot = (side) => on(LONG * 0.52 + side * 0.53, 0.05);
    put(h.f, v3(...foot(down ? -1 : 1), 0.45), th + (down ? PI : 0), abs(c.f), F, `friction ${newtons(abs(c.f))}`, v3(down ? -0.35 : 0.35, down ? 0.35 : -0.36, 0));
    for (const [bar, side] of [[h.more, 1], [h.less, -1]]) {
      const a = foot(side);
      if (s.mu > 0) bar.set([...a, 0.36], [a[0] + side * c.limit * F * u[0], a[1] + side * c.limit * F * u[1], 0.36]); else bar.hide();
    }
    put(h.ma, v3(mid[0] - 0.75, mid[1] + 1.05, 0.4), PI, c.ma, F, `ma ${newtons(c.ma)}`, v3(-0.3, 0.32, 0));
    stage.say(tags.verdict, c.holds ? (abs(c.f) < 0.012 * c.W ? 'no friction needed' : '') : c.regime);
    tags.verdict.position.set(0.6, 1.95, 0);
    stage.show(tags.verdict, !!tags.verdict.element.textContent);

    // The speeds it can hold.
    h.ruler.fit(0, top);
    const { X } = h.ruler;
    h.speed.position.set(X(v), -2.75, 0.1);
    stage.say(tags.now, speedOf(s, v, top));
    tags.now.position.set(max(-2.4, min(2.2, X(v))), -2.33, 0);
    stage.show(tags.now, !ctx.blind || v > 0);
    h.safe.set([X(c.vMin), -2.75, 0.04], [X(min(top, c.vMax)), -2.75, 0.04]);
    h.best.position.set(X(min(top, c.vDesign)), -2.75, 0.06);
    stage.say(tags.lo, fig(c.vMin));
    stage.say(tags.hi, Number.isFinite(c.vMax) ? fig(c.vMax) : 'any speed');
    tags.lo.position.set(X(c.vMin) - (s.mu ? 0.1 : 0), -3.42, 0);
    tags.hi.position.set(X(min(top, c.vMax)) + 0.1, -3.42, 0);
    stage.show(tags.lo, s.mu > 0 && c.vMin > 0);
    stage.show(tags.hi, s.mu > 0);
    stage.say(tags.best, s.mu > 0 && c.vMax - c.vMin < 0.35 * top ? fig(c.vDesign) : `no friction at ${fig(c.vDesign)}`);
    tags.best.position.set(X(min(top, c.vDesign)), -3.42, 0);
    tags.hint.position.set(edge[0] - 0.2, edge[1] + 0.45, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);

    // The friction a turn needs, as ground over speed and bank.
    win.fit({ x: [0, top], y: [0, CAP], z: [0, steepest(s)] });
    const face = win.face(ctx);
    h.front = face.front;
    const spot = (vv, deg, y, up = 0.03) => [win.X(vv), win.Y(min(CAP, y)) + up, win.Z(deg)];
    h.land.draw(`${s.radius}`, (vv, deg) => need(s, vv, deg), [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7], face.moved);
    h.land.skin.material.opacity = face.front ? 0 : face.above ? 0.14 : 0.28;
    h.land.lines.material.opacity = face.front ? 0 : 0.42;
    const vs = Array.from({ length: N }, (_, i) => (top * i) / (N - 1));
    updateFatLine(h.slice, vs.flatMap((x) => spot(x, s.theta, need(s, x, s.theta))));
    const key = [s.radius, s.mu, top, steepest(s)].join();
    if (key !== h.key || face.moved) {
      h.key = key;
      const banks = Array.from({ length: 40 }, (_, i) => (steepest(s) * i) / 39);
      const row = (deg) => bankedCurve({ mass: 1, radius: s.radius, thetaDeg: deg, mu: s.mu });
      updateFatLine(h.high, banks.flatMap((d) => spot(min(top, row(d).vMax), d, s.mu)));
      updateFatLine(h.low, banks.flatMap((d) => spot(row(d).vMin, d, s.mu)));
      updateFatLine(h.floor, banks.flatMap((d) => spot(min(top, row(d).vDesign), d, 0)));
    }
    h.low.visible = h.high.visible = h.floor.visible = !face.front;
    h.level.visible = face.front;
    updateFatLine(h.level, [...spot(0, s.theta, s.mu, 0), ...spot(top, s.theta, s.mu, 0)]);
    const D = spot(v, s.theta, abs(c.need));
    h.dot.position.set(...D);
    updateFatLine(h.post, [D[0], WIN.y[0], D[2], ...D]);
    stage.say(tags.need, `${fig(abs(c.need))} ${c.f > 0 ? 'down the bank' : 'up the bank'}`);
    const aside = face.front ? (c.f > 0 ? -1.1 : 1.1) : 0;
    tags.need.position.set(max(FAR - 3, min(FAR + 3, D[0] + aside)), D[1] + (face.above ? 0 : face.front ? 0.3 : 0.42), D[2] - (face.above ? 0.42 : 0));
    stage.say(tags.level, `the most the road gives, ${fig(s.mu)}`);
    tags.level.position.set(...spot(top * 0.3, s.theta, s.mu, 0.26));
    stage.show(tags.level, face.front && s.mu > 0.06);
    const deg = steepest(s) * 0.78;
    tags.safe.position.set(...spot(min(top * 0.8, solve({ ...s, theta: deg }, 0).vDesign), deg, 0, face.above ? 0 : 0.3));
    stage.show(tags.safe, !face.front && s.mu > 0.06);
    tags.hint2.position.set(FAR, WIN.y[1] + 0.35, WIN.z[1]);
    stage.show(tags.hint2, h.offered && !ctx.blind);
    return [{ object: h.car.o, r: 0.3 }, { object: h.dot, r: 0.12 }];
  },
  law: () => [String.raw`\textcolor{#83c167}{N\sin\theta}+\textcolor{#fc6255}{f\cos\theta}=\textcolor{#b58bc8}{mv^2/\rho}`, String.raw`\textcolor{#83c167}{N\cos\theta}-\textcolor{#fc6255}{f\sin\theta}=\textcolor{#58c4dd}{mg}`],
  liveRows: (s, c) => term('speed', speedOf(s, c.speed, c.tEnd)) + term('N', newtons(c.N), CSS.green) + term(c.f > 0 ? 'friction, down the bank' : 'friction, up the bank', newtons(abs(c.f)), CSS.red) + term('most friction', newtons(c.limit), CSS.red)
    + term('friction needed, f/N', fig(abs(c.need))) + term('needs none at', speedOf(s, c.vDesign, c.tEnd)) + total('safe speeds', Number.isFinite(c.vMax) ? `${fig(c.vMin)} to ${fig(c.vMax)} m/s` : `above ${fig(c.vMin)} m/s`),
  coach(s, c) {
    if (abs(c.f) < 0.012 * c.W) return { title: 'The bank does it all', body: `At ${speedOf(s, c.vDesign, c.tEnd)} the level part of N is all the turn needs. The mass cancels, so the speed suits a truck and a motorbike.` };
    if (!c.holds) return c.f > 0 ? { title: 'Too fast, it slides up and out', body: `The turn needs a friction of ${newtons(abs(c.f))} down the bank and the tyres can give ${newtons(c.limit)}. The car cannot turn that sharply, so it moves out, and up.` }
      : { title: 'Too slow, it slides down and in', body: `At this speed the turn needs less than the level part of N. Friction would have to give ${newtons(abs(c.f))} up the bank, and ${s.mu ? `it can give ${newtons(c.limit)}` : 'ice gives none'}.` };
    if (wide(s)) return { title: 'A highway keeps friction in reserve', body: `The 0.12 here is a comfort limit from the design rules, not what tyres can give. Dry tyres give about 0.7. At ${speedOf(s, c.vMax, c.tEnd)} the turn uses all of the 0.12.` };
    return c.f > 0 ? { title: 'Friction helps it turn', body: `Above ${fig(c.vDesign)} m/s the bank alone turns the car too little. Friction points down the bank and adds to it, up to ${fig(c.vMax)} m/s.` }
      : { title: 'Friction holds it up', body: `Below ${fig(c.vDesign)} m/s the level part of N is more than the turn needs. Friction points up the bank and takes some back.${c.vMin > 0 ? ` Under ${fig(c.vMin)} m/s it cannot, and the car slides in.` : ' It can hold the car even at rest.'}` };
  },
});
