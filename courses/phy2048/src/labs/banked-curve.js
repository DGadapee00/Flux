/**
 * Shows that a banked road lets a car turn with no friction at one speed, the design speed
 * v = √(rg tan θ), and that friction widens that one speed into a band: it points down the bank above
 * the design speed and up the bank below it. On a flat road friction alone supplies mv²/r.
 *
 * The closed form resolves the forces along and across the road (`bankedCurve`). The check writes
 * ΣF = ma in horizontal and vertical components and solves the 2×2 system for N and f by Cramer's
 * rule, then confirms that the residual ΣF − ma is zero.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { bankedCurve } from '@flux/subjects/mechanics/dynamics.js';
import { arc, createLines, put } from '@flux/shells/scene/bodies.js';
import { WHITE, PURPLE, createLink, createRuler, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createBody, paint, v3 } from '../scene/bodies.js';
import { defineScene, markClock } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, atan2, cos, max, min, round, sin } = Math;
const DEG = PI / 180;

const scenarios = [
  { id: 'flat', short: 'Flat', name: 'A 900 kg car on a flat 500 m curve at 25 m/s', m: 900, r: 500, theta: 0, v: 25, mu: 1.0 },
  { id: 'banked', short: 'Banked', name: 'A 31° banked 100 m curve at 24.3 m/s, dry', m: 1000, r: 100, theta: 31, v: 24.3, mu: 1.0 },
  { id: 'fast', short: 'Too fast?', name: 'The same banked curve at 40 m/s', m: 1000, r: 100, theta: 31, v: 40, mu: 1.0 },
];

/** The road's low edge and its length on the picture. The 3D road stands far off to the right. */
const FOOT = [-2.5, -1.0];
const LONG = 5.1;
const FAR = 60;
const RING = 2.6;
const solve = (s, v) => bankedCurve({ mass: s.m, radius: s.r, thetaDeg: s.theta, speed: v, mu: s.mu, g: G });
/** The speed scale: past the car's speed, and past the fast end of the band where that is near. */
function scale(s) {
  const { vMax, vDesign } = solve(s, 0);
  const want = 1.12 * max(s.run?.mark || 0, s.v, vDesign, Number.isFinite(vMax) && vMax < 90 ? vMax : 0, 10);
  return [15, 20, 30, 40, 50, 60, 80, 100].find((x) => x >= want) || 120;
}
const clock = markClock({ key: 'v', end: (s) => min(80, scale(s)), watch: 7 });

function build(ctx) {
  const stage = createStage(ctx);
  const f = (color, css, rank) => stage.force(color, css, rank);
  const knob = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })));
  const car = () => {
    // Seen from behind, driving into the page.
    const o = stage.add(new THREE.Group());
    const box = (w, h, d, color, x, y, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), paint(color)); m.position.set(x, y, z); o.add(m); };
    box(1.1, 0.3, 1.9, 0x4f86a8, 0, 0.32); box(0.86, 0.26, 1, 0x1d2a33, 0, 0.58, -0.1);
    for (const x of [-0.45, 0.45]) { box(0.2, 0.34, 0.36, 0x25282b, x, 0.17, 0.6); box(0.2, 0.34, 0.36, 0x25282b, x, 0.17, -0.6); box(0.16, 0.08, 0.02, 0xff5142, x * 0.9, 0.36, 0.96); }
    return o;
  };
  // A quarter-turn strip of road, bent round a circle and banked.
  const n = 96;
  const pos = new Float32Array((n + 1) * 6);
  const strip = new THREE.BufferGeometry();
  strip.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  strip.setIndex(Array.from({ length: n }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat());
  const road = stage.add(new THREE.Mesh(strip, paint(0x4a4f54, { side: THREE.DoubleSide, roughness: 1 })));
  road.frustumCulled = false;
  const lawn = stage.add(new THREE.Mesh(new THREE.CircleGeometry(1, 64), paint(0x24402c, { side: THREE.DoubleSide })));
  lawn.rotation.x = -PI / 2;
  return {
    stage, knob, tilt: grip(knob, 0.5), car: car(), strip, road, lawn, lines: createLines(stage, { width: 2, opacity: 0.8, most: 260 }),
    small: createBody(stage, 'carTop', 0x4f86a8),
    ground: createLines(stage, { width: 4, opacity: 0.85 }), under: createLines(stage, { width: 1.8, opacity: 0.5 }),
    parts: createLines(stage, { color: M.green, width: 1.6, opacity: 0.65, answer: true }),
    more: createLink(stage, { color: M.red, width: 12, opacity: 0.24 }), less: createLink(stage, { color: M.red, width: 12, opacity: 0.24 }),
    W: f(M.blue, CSS.blue, 7), N: f(M.green, CSS.green, 8), f: f(M.red, CSS.red, 9), ma: f(M.purple, PURPLE, 7),
    W3: f(M.blue, CSS.blue, 7), N3: f(M.green, CSS.green, 8), f3: f(M.red, CSS.red, 9), v3: f(M.white, WHITE, 6),
    ruler: createRuler(stage, { x: [-3.2, 3], y: -2.75, name: 'v', unit: 'm/s' }),
    band: createLink(stage, { color: M.green, width: 9, opacity: 0.6 }), best: stage.bead(0.08, M.white),
    speed: stage.bead(0.13, M.yellow, false),
    tags: {
      angle: stage.tag('', { rank: 7, given: true }), centre: stage.tag('', { cls: 'part', rank: 6, given: true }),
      now: stage.tag('', { color: CSS.yellow, rank: 9, given: true }), level: stage.tag('', { cls: 'part', color: CSS.green, rank: 5, answer: true }),
      best: stage.tag('', { cls: 'part', rank: 6, answer: true }), verdict: stage.tag('', { cls: 'live', rank: 9, answer: true }),
      hint: stage.tag('Lift the road’s edge', { cls: 'hint', rank: 10 }),
    },
    offered: true, phi: 0.4,
  };
}
const newtons = (F) => (abs(F) >= 10000 ? `${fmt(F / 1000, 3)} kN` : `${fmt(F, 3)} N`);
const hold = (s) => Object.assign(s.run, { playing: false, goal: null, mark: null, touched: true });

export default defineScene({
  id: 'banked-curve', exam: 'u3', title: 'Banked curve', scenarios,
  hint: 'Drag the speed, or lift the edge of the road. Friction points whichever way the turn needs.',
  scene: {
    views: {
      road: { label: 'Along the road', flat: true, dir: [0, 0, 1], at: [0, -0.35, 0], w: 4.1, h: 3.8 },
      space: { label: 'Round the curve', dir: [-0.15, 0.55, 0.9], at: [FAR, 0.35, 0], w: 4.4, h: 3.6 },
    },
    hand: {
      parts: (h) => [{ grip: h.speed.hold ||= grip(h.speed, 0.5), axis: 'x', key: 'v' }, { grip: h.tilt, axis: 'xy', key: 'theta' }],
      down(s, h) { take(s, h); hold(s); },
      move(s, h, at, { key }) {
        if (key === 'theta') s.theta = min(60, max(0, round(atan2(at.y - FOOT[1], at.x - FOOT[0]) / DEG)));
        else s.v = min(80, max(0, round(((at + 3.2) / 6.2) * h.top * 10) / 10));
      },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['v', 'Speed (m/s)', [0, 80, 0.1], CSS.yellow],
    ['theta', 'Bank angle (°)', [0, 60, 1]],
    ['mu', 'Coefficient of static friction', [0, 1.2, 0.01], CSS.red],
    ['r', 'Radius of the curve (m)', [10, 1000, 5]],
    ['m', 'Mass (kg)', [100, 5000, 50], CSS.blue],
  ],
  set(s, key, x) { if (key === 'v') hold(s); s[key] = x; },
  note: 'The center of the curve is to the left. Faint red bars are the most friction the road can give, each way.',
  ...clock,
  predictions: [
    {
      id: 'bank-ice',
      scenario: 'banked',
      ask: String.raw`The car takes the $31^\circ$ bank at its design speed, $24.3\ \mathrm{m/s}$. The road ices over, and $\mu$ drops from 1.0 to 0.05. Does the car still hold its line?`,
      apply(s) { s.mu = 0.05; },
      watch: [{ id: 'holds', label: 'it holds the curve', get: (c) => c.holds, mode: 'bool' }],
      expect: { holds: true },
      why: String.raw`At the design speed the normal force alone supplies $mv^2/r$: its horizontal part turns the car and its vertical part holds up the weight. Friction is not needed, so losing it changes nothing. Any other speed on ice slides.`,
    },
    {
      id: 'bank-speed',
      scenario: 'flat',
      ask: String.raw`On the flat curve the car speeds up from $25$ to $50\ \mathrm{m/s}$. By what factor does the friction it needs change?`,
      apply(s) { s.v *= 2; },
      watch: [{ id: 'f', label: 'the friction needed', get: (c) => Math.abs(c.f), mode: 'factor' }],
      expect: { f: 4 },
      why: String.raw`On a flat road friction is the whole centripetal force, $f = mv^2/r$. Twice the speed needs four times the friction, so the coefficient it needs goes from 0.13 to 0.51.`,
    },
    {
      id: 'bank-mass',
      scenario: 'banked',
      ask: String.raw`A loaded truck twice the car's mass takes the same banked curve. What happens to the highest speed friction can hold?`,
      apply(s) { s.m *= 2; },
      watch: [{ id: 'vMax', label: 'the highest safe speed', get: (c) => c.vMax }],
      mode: 'dir',
      expect: { vMax: 'same' },
      why: String.raw`The force needed, $mv^2/r$, and the grip available, $\mu N$, both grow with the mass. It cancels from $v_{\max}^2 = rg(\sin\theta + \mu\cos\theta)/(\cos\theta - \mu\sin\theta)$. Heavier vehicles do not get a lower limit from this model.`,
    },
  ],
  recompute(state, computed) {
    const b = bankedCurve({ mass: state.m, radius: state.r, thetaDeg: state.theta, speed: state.v, mu: state.mu, g: G });
    computed.N = b.N;
    computed.f = b.f;
    computed.holds = b.holds;
    computed.vDesign = b.vDesign;
    computed.vMin = b.vMin;
    computed.vMax = b.vMax;
    computed.Fc = state.m * b.an;
    computed.muNeeded = b.N > 0 ? Math.abs(b.f) / b.N : Infinity;
    computed.regime = b.regime;
  },
  second(state) {
    // x toward the center, y up. N = N(sin θ, cos θ), friction down the bank f(cos θ, −sin θ) is toward
    // the center and down. ΣFx = m v²/r and ΣFy = 0: two equations in N and f.
    const th = state.theta * DEG;
    const s = Math.sin(th);
    const c = Math.cos(th);
    const Fx = (state.m * state.v * state.v) / state.r;
    const Fy = state.m * G;
    const det = s * -s - c * c;
    const N = (Fx * -s - c * Fy) / det;
    const f = (s * Fy - c * Fx) / det;
    const residual = Math.hypot(N * s + f * c - Fx, N * c - f * s - Fy);
    const holds = Math.abs(f) <= state.mu * N + 1e-8 * Math.max(1, N);
    // A nonzero residual would show up as a disagreement in N, which labs-check compares.
    return { N: N + residual, f, holds, vDesign: Math.sqrt(state.r * G * Math.tan(th)) };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    // Before a problem is solved the car waits at its own speed.
    const v = s.v;
    const b = solve(s, v);
    const W = s.m * G;
    const th = s.theta * DEG;
    const [u, n] = [[cos(th), sin(th)], [-sin(th), cos(th)]];
    const on = (d, up = 0) => [FOOT[0] + d * u[0] + up * n[0], FOOT[1] + d * u[1] + up * n[1]];
    const edge = on(LONG);
    h.ground.draw([FOOT, edge]);
    h.under.draw([FOOT, [edge[0], FOOT[1]], edge], arc(...FOOT, 1.15, 0, th));
    h.knob.position.set(...edge, 0.05);
    h.knob.visible = !ctx.blind;
    const mid = on(LONG * 0.5, 0.36);
    h.car.position.set(...on(LONG * 0.5, 0.03), -0.6);
    h.car.rotation.z = th;
    stage.say(tags.angle, `θ = ${fmt(s.theta, 3)}°`);
    tags.angle.position.set(FOOT[0] + 1.75 * cos(th / 2), FOOT[1] + (s.theta < 12 ? -0.28 : 1.75 * sin(th / 2)), 0);
    stage.say(tags.centre, `← center, ${fmt(s.r, 4)} m`);
    tags.centre.position.set(-2.9, 1.5, 0);

    // The pushes along the road at this speed. A very fast car would need arrows off the picture, so the scale gives way.
    const F = min(1.6 / W, 2.5 / max(b.N, 1e-9), 2.2 / max(abs(b.f), 1e-9));
    const at = v3(...mid, 0.6);
    put(h.W, at, -PI / 2, W, F, `mg ${newtons(W)}`, v3(0.95, -0.05, 0));
    put(h.N, at, th + PI / 2, b.N, F, `N ${newtons(b.N)}`, v3(0.85, 0.12, 0));
    const tip = [mid[0] + b.N * F * n[0], mid[1] + b.N * F * n[1]];
    h.parts.draw(th > 0.02 ? [[...mid, 0.55], [tip[0], mid[1], 0.55], [...tip, 0.55]] : [[...mid, 0.55], [...mid, 0.55]]);
    stage.say(tags.level, `N sin θ ${newtons(b.N * sin(th))}`);
    tags.level.position.set(tip[0] - 0.75, mid[1] + 0.05, 0);
    stage.show(tags.level, th > 0.1);
    const down = b.f > 0;
    const foot = (side) => on(LONG * 0.5 + side * 0.56, 0.06);
    put(h.f, v3(...foot(down ? -1 : 1), 0.65), th + (down ? PI : 0), abs(b.f), F, `friction ${newtons(abs(b.f))}`, v3(down ? -0.35 : 0.3, down ? 0.34 : -0.36, 0));
    const most = min(2.4, s.mu * b.N * F);
    for (const [bar, side] of [[h.more, 1], [h.less, -1]]) {
      const a = foot(side);
      if (most > 0.02) bar.set([...a, 0.5], [a[0] + side * most * u[0], a[1] + side * most * u[1], 0.5]); else bar.hide();
    }
    put(h.ma, v3(mid[0] + 0.2, mid[1] + 2.35, 0.4), PI, s.m * b.an, F, `mv²/r ${newtons(s.m * b.an)}`, v3(0.2, 0.3, 0));
    stage.say(tags.verdict, b.holds ? (abs(b.f) < 0.012 * W ? 'No friction needed' : 'It holds the curve') : `It ${b.regime}`);
    tags.verdict.position.set(2.3, 2.75, 0);

    // The speeds friction can hold.
    const goal = scale(s);
    if (!h.held) h.top = goal;
    const told = ctx.given(v);
    if (told) h.ruler.fit(0, h.top); else h.ruler.hide();
    h.speed.visible = told;
    const X = (q) => h.ruler.X(min(h.top, q));
    h.speed.position.set(X(v), -2.75, 0.1);
    stage.say(tags.now, `${v.toFixed(1)} m/s`);
    tags.now.position.set(X(v), -2.35, 0);
    h.band.set([X(b.vMin), -2.75, 0.04], [X(b.vMax), -2.75, 0.04]);
    h.best.position.set(X(b.vDesign), -2.75, 0.06);
    stage.say(tags.best, `no friction at ${fmt(b.vDesign, 3)}`);
    tags.best.position.set(max(-2.3, min(2.2, X(b.vDesign))), -3.42, 0);
    stage.show(tags.best, s.theta > 0);
    tags.hint.position.set(edge[0] - 0.4, edge[1] + 0.45, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);

    // The same car on the whole curve. The road keeps one size, and a sharper curve goes round sooner.
    const n96 = 96;
    const pos = h.strip.attributes.position;
    const half = 0.62;
    const rim = (q, a, up = 0) => [FAR + (RING + q * cos(th) - up * sin(th)) * cos(a), 0.62 * sin(th) + q * sin(th) + up * cos(th), (RING + q * cos(th) - up * sin(th)) * sin(a)];
    const key = `${s.theta}`;
    if (key !== h.key) {
      h.key = key;
      for (let i = 0; i <= n96; i++) { const a = (2 * PI * i) / n96; pos.setXYZ(2 * i, ...rim(-half, a)); pos.setXYZ(2 * i + 1, ...rim(half, a)); }
      pos.needsUpdate = true;
      h.strip.computeVertexNormals();
      const loop = (q) => Array.from({ length: 65 }, (_, i) => rim(q, (2 * PI * i) / 64, 0.01));
      h.lines.draw(loop(-half), loop(half));
      const inner = RING - half * cos(th);
      h.lawn.scale.setScalar(inner);
      h.lawn.position.set(FAR, 0.62 * sin(th) - half * sin(th) - 0.01, 0);
    }
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !ctx.blind) h.phi = (h.phi - min(0.05, ctx.dt || 0) * (v / 24.3) * 0.8) % (2 * PI);
    const a = PI / 2 + h.phi;
    const [out, tang] = [v3(cos(a), 0, sin(a)), v3(sin(a), 0, -cos(a))];
    const slope = out.clone().multiplyScalar(cos(th)).add(v3(0, sin(th), 0));
    const normal = out.clone().multiplyScalar(-sin(th)).add(v3(0, cos(th), 0));
    const C = v3(...rim(0, a, 0.08));
    h.small.place(C.x, C.y, 0, 0.95, C.z);
    h.small.o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tang, slope.clone().negate(), normal.clone()));
    const f3 = F * 0.75;
    const P = C.clone().addScaledVector(normal, 0.12);
    h.W3.set(P, v3(0, -1, 0), W * f3, 'mg', v3(0.25, 0, 0));
    h.N3.set(P, normal, b.N * f3, 'N', v3(0.2, 0.15, 0));
    h.f3.set(P, slope.clone().multiplyScalar(down ? -1 : 1), abs(b.f) * f3, 'friction', v3(0.55, 0.05, 0));
    h.v3.set(P, tang, 0.035 * v, 'v', v3(0, 0.22, 0));
    return [];
  },
  law: () => [
    String.raw`N\sin\theta + f\cos\theta = \dfrac{mv^2}{r},\qquad N\cos\theta - f\sin\theta = mg`,
    String.raw`v_{\text{design}} = \sqrt{rg\tan\theta}`,
  ],
  readoutCells(state, computed) {
    const fDir = Math.abs(computed.f) < 1e-6 * state.m ? 'none needed' : (computed.f > 0 ? 'down the bank' : 'up the bank');
    return [
      ['Friction needed', `${fmt(Math.abs(computed.f))} N, ${fDir}`],
      ['Status', computed.holds ? 'It holds the curve' : `It ${computed.regime}`, computed.holds ? 'ok' : 'warn'],
      ['μ it needs, |f|/N', fmt(computed.muNeeded, 3)],
      ['Design speed, no friction', `${fmt(computed.vDesign)} m/s`],
      ['Speeds friction can hold', `${fmt(computed.vMin, 3)} to ${Number.isFinite(computed.vMax) ? `${fmt(computed.vMax, 3)} m/s` : 'any speed'}`],
      ['Normal force', `${fmt(computed.N)} N`],
    ];
  },
  coach(state, computed) {
    const body = [
      String.raw`The car goes round a horizontal circle, so it needs a net force $mv^2/r = ${fmt(computed.Fc, 4)}$ N toward the center, and none up or down. The road supplies it. On a bank the normal force leans toward the center and does part of the job.`,
      Math.abs(computed.f) < 1e-6 * state.m
        ? String.raw`This is the design speed: the normal force alone does it, and friction is zero.`
        : String.raw`Here friction makes up the rest, ${computed.f > 0 ? 'pointing down the bank because the car is faster than the design speed' : 'pointing up the bank because the car is slower than the design speed'}. It needs $\mu \ge ${fmt(computed.muNeeded, 3)}$.`,
      String.raw`<b>What the model leaves out.</b> No force pushes the car outward in the road's frame of the ground: there is no centrifugal force on this diagram. The car is a point, so tipping, load transfer between the wheels and tire slip angles are left out.`,
    ];
    return { title: 'Turning needs a force toward the center', body };
  },
});
