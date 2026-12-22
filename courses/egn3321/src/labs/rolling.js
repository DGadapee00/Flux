/**
 * Shows the path of one point of a rolling body. The point on the ground is at rest, so at each instant every
 * velocity is square to the line from there, and as long as that line. A point on the rim stops as it lands. The
 * flange of a train wheel hangs below the rail, so its lowest point moves backward. A planet gear is the same
 * wheel rolling round another.
 *
 * compute() uses v = v_G + ω × r and its derivative. verify() writes the point's place and differentiates it twice.
 */
import { planetRun, rollRun } from '@flux/subjects/mechanics/rigid-runs.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { signed, steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip, iron, steel } from '@flux/shells/scene/stage.js';
import { defineScene, term, total } from '../scene/lab.js';
import { PURPLE, WHITE, createLink, take } from '@flux/shells/scene/parts.js';
import { createLines, v3 } from '@flux/shells/scene/bodies.js';
import { solidGear } from '../scene/gears.js';
import { fig } from '../ui/format.js';

const { PI, abs, atan2, cos, hypot, max, min, round, sin } = Math;
const DEG = PI / 180;
const N = 360;
const base = { kind: 'road', radius: 0.4, speed: 2, accel: 0, mark: 1, start: 0, t: 0 };
const scenarios = [
  { id: 'contact', short: 'On the rim', name: 'A point on the rim of a rolling wheel', ...base },
  { id: 'inside', short: 'On a spoke', name: 'A point half way out along a spoke', ...base, mark: 0.5 },
  { id: 'flange', short: 'A train wheel', name: 'The flange of a train wheel, below the rail', ...base, radius: 0.46, speed: 20, mark: 1.07 },
  { id: 'speedup', short: 'Speeding up', name: 'The wheel speeds up as it rolls', ...base, speed: 1, accel: 2 },
  { id: 'planet', short: 'A planet gear', name: 'A planet gear rolling round a fixed sun gear', ...base, kind: 'planet', sun: 0.2, planet: 0.1, arm: 3 },
];
const isPlanet = (s) => s.kind === 'planet';
const roll = (s) => rollRun({ ...s, mark: s.mark * s.radius });
const round2 = (s) => planetRun({ ...s, mark: s.mark * s.planet });
const LAP = 2 * PI;
/** One turn of the wheel, or one trip of the arm. A wheel that slows stops where it stops. */
const end = (s) => (isPlanet(s) ? round2(s).T : max(1e-3, roll(s).timeAt(LAP * s.radius)));
const time = clock({ end });
const pace = (s) => { s.run.speed = end(s) / (isPlanet(s) ? 10 : 7); };
const at = (s, t) => (isPlanet(s) ? round2(s) : roll(s)).at(t);
/** The point of the body that is at rest. */
const restOf = (s, q) => (isPlanet(s) ? q.touch : [q.hub[0], 0]);

function build(ctx) {
  const stage = createStage(ctx);
  const lines = (color, width, opacity, answer = false, most = N + 1) => createLines(stage, { color, width, opacity, answer, most });
  const dot = (r, color, answer = false) => { const o = stage.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color })), answer); o.renderOrder = 8; return o; };
  const wheel = stage.add(new THREE.Group());
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 14, 100), steel());
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1, 0.02, 12, 100), iron());
  const spokes = Array.from({ length: 5 }, (_, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(2, 0.025, 0.025), steel()); b.rotation.z = (i * PI) / 5; return b; });
  wheel.add(rim, lip, ...spokes);
  const hub = dot(0.1, 0xd8d2cc);
  const mark = dot(0.13, M.yellow);
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  return {
    stage, wheel, lip, hub, mark, rest: dot(0.1, M.teal, true),
    ground: lines(M.white, 3, 0.8), rail: lines(M.white, 1.4, 0.4), gears: [0x9aa7ad, 0xd8d2cc].map((color) => { const o = stage.add(new THREE.Mesh(new THREE.BufferGeometry(), steel())); o.material.color.set(color); return o; }), arm: lines(0x8b8783, 5, 0.9),
    trace: createTrace(stage, N + 1, M.yellow), ray: createLink(stage, { color: M.teal, width: 1.8, opacity: 0.8 }), reach: lines(M.white, 1.4, 0.4),
    v: stage.force(M.white, WHITE, 9), a: stage.force(M.purple, PURPLE, 9), vHub: stage.force(M.blue, CSS.blue, 7),
    pull: grip(mark, 0.5), push: grip(hub, 0.5),
    tags: {
      rest: tag(8, { answer: true, color: CSS.teal }), hub: tag(7, { given: true, color: CSS.blue }), size: tag(5, { given: true }), away: tag(6, { answer: true, color: CSS.teal }),
      back: tag(8, { answer: true }), hint: stage.tag('Move the yellow dot, or roll the hub', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}
/** Nothing to draw. */
const GONE = [];
const most = (s) => (isPlanet(s) ? 1 : 1.35);

export default defineScene({
  id: 'rolling', exam: 'u5', title: 'Rolling', hint: 'Roll the wheel by its hub, or put the yellow dot anywhere on it.', gapLimit: 1e-4, scenarios,
  scene: {
    views: { side: { label: 'Rolling', flat: true, dir: [0, 0, 1], at: [0, 0, 0], w: 4.7, h: 3.1 } },
    hand: {
      parts: (h) => [{ grip: h.pull, axis: 'xy', mark: true }, { grip: h.push, track: (o) => ({ points: o.way, i: o.now }) }],
      down(s, h, { mark }) { take(s, h); h.set = mark; h.at = at(s, s.t); h.rolled = h.at.phi - s.start; },
      move(s, h, where, { mark }) {
        if (!mark) { s.t = (where / N) * end(s); return; }
        // The dot goes where the hand is, on the body as it stands now.
        const q = h.at;
        const [x, y] = [(where.x - h.zero[0]) / h.K - q.hub[0], (where.y - h.zero[1]) / h.K - q.hub[1]];
        const R = isPlanet(s) ? s.planet : s.radius;
        s.mark = round(min(most(s), hypot(x, y) / R) * 50) / 50;
        const face = isPlanet(s) ? atan2(y, x) / DEG : atan2(-x, -y) / DEG;
        s.start = round((face - h.rolled + 7200) % 360) % 360;
      },
      up(s, h) { h.held = false; if (h.set) runOn(s); h.set = false; },
    },
  },
  sliders: [
    ['mark', 'The dot, in radii from the hub', (s) => [0, most(s), 0.01], CSS.yellow], ['speed', 'The hub moves at (m/s)', [0.2, 30, 0.1], CSS.blue], ['accel', 'and speeds up at (m/s²)', [-3, 6, 0.1]], ['radius', 'Radius (m)', [0.1, 1, 0.01]],
    ['arm', 'The arm turns at (rad/s)', [0.5, 8, 0.1], CSS.blue], ['planet', 'Planet’s radius (m)', [0.05, 0.3, 0.01]], ['sun', 'Sun’s radius (m)', [0.1, 0.4, 0.01]],
  ],
  hidden: (s, key) => (['arm', 'planet', 'sun'].includes(key) ? !isPlanet(s) : key !== 'mark' && isPlanet(s)),
  note: 'Teal is the point at rest, and its line to the dot. White is velocity, always square to that line. Purple is acceleration.',
  ...time,
  pace,
  sweep: () => ({ key: 'mark', lo: 0, hi: 1.3 }),
  compute(s) {
    const T = end(s);
    const t = min(max(s.t, 0), T);
    const q = at(s, t);
    const rest = restOf(s, q);
    const vHub = isPlanet(s) ? q.speed : q.vHub;
    return {
      t, tEnd: T, x: q.P[0], y: q.P[1], vx: q.v[0], vy: q.v[1], speed: hypot(...q.v), aMag: hypot(...q.a), ax: q.a[0], ay: q.a[1], omega: q.omega, alpha: q.alpha ?? 0, vHub, vTop: 2 * vHub,
      away: hypot(q.P[0] - rest[0], q.P[1] - rest[1]), phi: ((q.phi % 360) + 360) % 360, back: isPlanet(s) ? 0 : (1 - s.mark) * vHub,
    };
  },
  verify(s, c) {
    const T = c.tEnd;
    const h = 1e-4 * T;
    const place = (t) => {
      if (isPlanet(s)) { const [th, ph] = [s.arm * t, PI + s.start * DEG + ((s.arm * (s.sun + s.planet)) / s.planet) * t]; return [(s.sun + s.planet) * cos(th) + s.mark * s.planet * cos(ph), (s.sun + s.planet) * sin(th) + s.mark * s.planet * sin(ph)]; }
      const x = s.speed * t + 0.5 * s.accel * t * t;
      const p = s.start * DEG + x / s.radius;
      return [x - s.mark * s.radius * sin(p), s.radius - s.mark * s.radius * cos(p)];
    };
    const [a, m, b] = [c.t - h, c.t, c.t + h].map(place);
    const [v, acc] = [[0, 1].map((i) => (b[i] - a[i]) / (2 * h)), [0, 1].map((i) => (b[i] - 2 * m[i] + a[i]) / (h * h))];
    const w = abs(c.omega) || 1;
    const R = isPlanet(s) ? s.sun + s.planet : s.radius;
    // And the short way: every speed is ω times the distance from the point at rest.
    return max(hypot(v[0] - c.vx, v[1] - c.vy) / (R * w), hypot(acc[0] - c.ax, acc[1] - c.ay) / (R * w * w + abs(s.accel)), abs(w * c.away - c.speed) / (R * w));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const T = end(s);
    const t = ctx.blind ? 0 : c.t;
    const q = at(s, t);
    const rows = Array.from({ length: N + 1 }, (_, i) => at(s, (i / N) * T));
    const now = round((t / T) * N);
    h.now = now;
    const planet = isPlanet(s);
    const R = planet ? s.planet : s.radius;
    const out = max(1, s.mark);
    // One scale, so that wheels are round. It holds still while a hand has the dot.
    if (!h.held || !h.K) {
      h.K = planet ? 2.45 / (s.sun + 2 * s.planet) : 8.2 / ((LAP + 1.5 + 1.1 * most(s)) * s.radius);
      h.zero = planet ? [-0.2, -0.05] : [-4.1 + 1.25 * s.radius * h.K, -0.95];
    }
    const { K } = h;
    const spot = ([x, y], z = 0) => [h.zero[0] + K * x, h.zero[1] + K * y, z];
    const path = rows.map((r) => spot(r.P, 0.12));
    h.trace.draw(path, now);
    h.trace.dot.visible = false;
    h.way = rows.map((r) => v3(...spot(r.hub, 0.2)));
    const [hub, P, rest] = [spot(q.hub), spot(q.P), spot(restOf(s, q))];
    h.hub.position.set(hub[0], hub[1], 0.15);
    h.mark.position.set(P[0], P[1], 0.3);
    h.push.visible = h.pull.visible = !ctx.blind;

    h.wheel.visible = !planet;
    h.wheel.position.set(hub[0], hub[1], 0);
    h.wheel.scale.setScalar(R * K);
    h.wheel.rotation.z = -PI / 2 - q.phi * DEG;
    // A flange is a second rim, as far out as the dot.
    h.lip.visible = s.mark > 1.005;
    h.lip.scale.set(out, out, 1);
    const y0 = h.zero[1];
    h.ground.draw(planet ? GONE : [[-4.4, y0], [4.4, y0]]);
    h.rail.draw(planet || s.mark <= 1.005 ? GONE : [[-4.4, y0 - 0.12], [4.4, y0 - 0.12]]);
    // Planet and sun, with teeth of one size, meshed where they touch.
    if (planet) {
      const teeth = 24;
      const step = (2 * PI * s.planet) / teeth;
      const Ns = max(6, round((2 * PI * s.sun) / step));
      const O = spot([0, 0]);
      [[O, s.sun, Ns, PI / Ns], [hub, s.planet, teeth, (q.phi - s.start) * DEG]].forEach(([at0, r, n, turn], i) => {
        const g = h.gears[i];
        if (g.userData.n !== n) { g.geometry.dispose(); g.geometry = solidGear({ n }); g.userData.n = n; }
        g.position.set(at0[0], at0[1], -0.2);
        g.scale.set(r * K, r * K, 0.12);
        g.rotation.z = turn;
      });
      h.arm.draw([spot([0, 0], 0.1), [hub[0], hub[1], 0.1]]);
    } else h.arm.draw(GONE);
    for (const g of h.gears) g.visible = planet;
    h.reach.draw([[hub[0], hub[1], 0.1], [P[0], P[1], 0.1]]);

    h.rest.position.set(rest[0], rest[1], 0.2);
    if (c.away * K > 0.12) h.ray.set([rest[0], rest[1], 0.12], [P[0], P[1], 0.12]); else h.ray.hide();
    const vMax = max(...rows.filter((_, i) => i % 6 === 0).map((r) => hypot(...r.v)), 1e-9);
    const aMax = max(...rows.filter((_, i) => i % 6 === 0).map((r) => hypot(...r.a)), 1e-9);
    const arrow = (o, from, v, top, long, text, side) => { const L = (long * hypot(...v)) / top; if (L < 0.14) { o.hide(); return; } const d = v3(v[0], v[1], 0).normalize(); o.set(v3(from[0], from[1], 0.34), d, L, text, v3(...side(d))); };
    arrow(h.v, P, q.v, vMax, 1.9, `${steady(c.speed, vMax)} m/s`, (d) => [0.75 * d.x + 0.25 * abs(d.y), 0.28 + 0.25 * d.y, 0]);
    arrow(h.a, P, q.a, aMax, 1.15, `${steady(c.aMag, aMax)} m/s²`, () => [0, 0, 0]);
    // Its number goes on the outside of the wheel, clear of the lines within.
    const aside = P[0] < hub[0] - 0.02 ? -1 : 1;
    h.a.label.position.set(P[0] + 0.78 * aside, P[1] + (aside < 0 ? -0.05 : 0.32), 0);
    arrow(h.vHub, hub, planet ? q.vHub : [q.vHub, 0], vMax, 1.9, '', () => [0, 0, 0]);
    stage.show(h.vHub.label, false);
    h.vHub.arrow.traverse((o) => o.layers.set(0));
    stage.say(tags.hub, `${steady(c.vHub, vMax)} m/s`);
    const u = planet ? q.vHub : [q.vHub, 0];
    tags.hub.position.set(hub[0] + (1.9 * u[0]) / vMax + 0.5, hub[1] + (1.9 * u[1]) / vMax + 0.2, 0);
    stage.show(tags.hub, !planet && hypot(P[0] - hub[0], P[1] - hub[1]) > 0.3);
    stage.say(tags.rest, 'at rest');
    tags.rest.position.set(rest[0] + (planet ? 0 : 0.05), rest[1] - (planet ? 0.3 : 0.36), 0);
    stage.say(tags.away, `${steady(c.away, R)} m`);
    tags.away.position.set((rest[0] + P[0]) / 2 - 0.42, (rest[1] + P[1]) / 2, 0);
    stage.show(tags.away, !planet && c.away * K > 1.1);
    stage.say(tags.size, planet ? `sun ${fig(s.sun)} m, planet ${fig(s.planet)} m, arm at ${fig(s.arm)} rad/s` : `radius ${fig(s.radius)} m`);
    tags.size.position.set(planet ? 0 : -3.2, planet ? -2.95 : y0 - 0.85, 0);
    const lowest = s.mark > 1.005 && !planet && abs(((c.phi + 180) % 360) - 180) < 14;
    stage.say(tags.back, 'moving backward');
    tags.back.position.set(P[0] + (P[0] > 2.5 ? -1.2 : 1.2), P[1] - 0.3, 0);
    stage.show(tags.back, lowest);
    tags.hint.position.set(planet ? 0 : 0, planet ? 2.85 : 2.4, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [{ object: h.mark, r: 0.13 }];
  },
  law: (s) => [isPlanet(s) ? String.raw`\omega\,r_p=\textcolor{#58c4dd}{v_G}=(r_s+r_p)\,\omega_{arm}` : String.raw`\textcolor{#58c4dd}{v_G}=\omega R`, String.raw`v_P=\omega\,\textcolor{#5cd0b3}{r_{P/IC}},\qquad \textcolor{#b58bc8}{\vec a_P}=\vec a_G+\vec\alpha\times\vec r-\omega^2\vec r`],
  liveRows: (s, c) => term('the hub', `${fig(c.vHub)} m/s`, CSS.blue) + term('ω', `${fig(abs(c.omega))} rad/s`) + term('from the point at rest', `${fig(c.away)} m`, CSS.teal) + term('across', `${signed(c.vx)} m/s`) + term('up', `${signed(c.vy)} m/s`) + term('acceleration', `${fig(c.aMag)} m/s²`, PURPLE) + total('the dot’s speed', `${fig(c.speed)} m/s`),
  coach(s, c) {
    if (isPlanet(s)) return { title: 'It spins faster than the arm', body: `The tooth that touches the sun is at rest. The planet’s middle is ${fig(s.planet)} m from it and moves at ${fig(c.vHub)} m/s, so the planet turns at ${fig(c.omega)} rad/s: ${fig(c.omega / s.arm)} times the arm.` };
    if (s.mark > 1.005) return { title: 'Part of a train always goes backward', body: `The rail is where the wheel is at rest. The flange hangs below it, so there the turn points backward and wins: ${fig(abs(c.back))} m/s backward, while the train goes forward at ${fig(c.vHub)} m/s. Pull the dot further out and its loop grows.` };
    if (s.accel) return { title: 'Speeding up adds one part', body: `The rim still stops as it lands, and there its acceleration is only v²/R, straight up. Higher up the wheel, the ${fig(s.accel)} m/s² of the hub and the turn’s own share add.` };
    if (s.mark < 0.995) return { title: 'Inside the rim, it never stops', body: `The dot is ${fig(1 - s.mark)} of a radius above the ground at its lowest, so its least speed is ${fig(abs(c.back))} m/s. Its acceleration is ω² times its distance from the hub.` };
    return { title: 'It stops as it lands', body: `At the ground the dot is at rest for an instant. On top it moves at ${fig(c.vTop)} m/s, twice the hub. Its acceleration has one size all the way round, v²/R = ${fig(c.vHub ** 2 / s.radius)} m/s², and points at the hub, even when the dot is at rest.` };
  },
});
