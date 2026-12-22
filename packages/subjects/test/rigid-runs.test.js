import test from 'node:test';
import assert from 'node:assert/strict';
import { barRun, beltLoop, centreOf, crankRun, fourBarRun, ladderRun, planetRun, rollRun, tableRun, trainOf, velocityOf, wheelRun } from '../src/mechanics/rigid-runs.js';
import { rotatingAxes } from '../src/mechanics/rotating.js';

const near = (a, b, tol = 1e-6, what = '') => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${what} ${a} is not ${b}`);
const rate = (f, t, h = 1e-5) => { const [a, b] = [f(t - h), f(t + h)]; return b.map((v, i) => (v - a[i]) / (2 * h)); };
const bend = (f, t, h = 1e-3) => { const [a, m, b] = [f(t - h), f(t), f(t + h)]; return b.map((v, i) => (v - 2 * m[i] + a[i]) / (h * h)); };

test('a ladder turns about the corner across from it', () => {
  const run = ladderRun({ length: 4, theta: 60, foot: 2 });
  const b = run.at(0);
  near(b.omega, 1 / Math.sqrt(3));
  const [x, y] = centreOf(b);
  near(x, 2); near(y, 2 * Math.sqrt(3));
  near(velocityOf(b, b.ends[1])[1], -2 / Math.sqrt(3));
  // The foot keeps its speed until the ladder is 20° from the floor.
  near(run.at(run.T).ends[0][0], 4 * Math.cos((20 * Math.PI) / 180));
});

test('every body moves as its own positions say', () => {
  const runs = [
    ladderRun({ length: 4, theta: 60, foot: 2 }), wheelRun({ radius: 0.4, speed: 2 }), barRun({ vx: 1, vy: 0.5, omega: 2, bx: 0.4, by: 0.3 }),
    fourBarRun({ crank: 1, coupler: 2.5, rocker: 2, ground: 3, theta: 60, omega: 2 }),
  ];
  for (const run of runs) for (const f of [0.12, 0.4, 0.77]) {
    const t = f * run.T;
    const b = run.at(t);
    b.ends.forEach((P, i) => {
      const n = rate((u) => run.at(u).ends[i], t);
      const v = velocityOf(b, P);
      near(v[0], n[0], 1e-5, 'vx'); near(v[1], n[1], 1e-5, 'vy');
    });
    const c = centreOf(b);
    if (c) near(Math.hypot(...velocityOf(b, c)), 0, 1e-9, 'centre');
  }
});

test('a body that does not turn has no centre', () => {
  assert.equal(centreOf({ A: [0, 0], vA: [1, 0], omega: 0 }), null);
});

test('the four-bar of the notes', () => {
  const b = fourBarRun({ crank: 1, coupler: 2.5, rocker: 2, ground: 3, theta: 60, omega: 2 }).at(0);
  near(b.omega, -0.516, 2e-3);
  const c = centreOf(b);
  near(c[0], 2.44, 3e-3); near(c[1], 4.22, 3e-3);
  near(Math.hypot(...velocityOf(b, b.ends[1])), 1.166, 1e-3);
});

test('a crank turns once, or stops first', () => {
  const steady = crankRun({ theta: 30, omega: 10, alpha: 0 });
  near(steady.T, (2 * Math.PI) / 10);
  near(steady.at(steady.T).deg, 390);
  const up = crankRun({ theta: 0, omega: 10, alpha: 5 });
  near(up.at(up.T).deg, 360); near(up.at(0.2).omega, 11);
  const down = crankRun({ theta: 0, omega: 5, alpha: -20 });
  near(down.at(down.T).omega, 0); near(down.T, 0.25);
});

test('a rolling point: at rest on the ground, twice the speed on top, and a flange goes backward', () => {
  const run = rollRun({ radius: 0.4, speed: 2, accel: 0, mark: 0.4, start: 0 });
  near(Math.hypot(...run.at(0).v), 0);
  near(Math.hypot(...run.at(0).a), 10);
  near(run.at((Math.PI * 0.4) / 2).v[0], 4);
  const flange = rollRun({ radius: 0.4, speed: 2, accel: 0, mark: 0.45, start: 0 });
  near(flange.at(0).v[0], -0.25);
  for (const spec of [{ radius: 0.4, speed: 2, accel: 1, mark: 0.45, start: 40 }, { radius: 0.3, speed: 1, accel: -0.4, mark: 0.1, start: 200 }]) {
    const r = rollRun(spec);
    for (const t of [0.1, 0.5]) {
      const [v, a] = [rate((u) => r.at(u).P, t), bend((u) => r.at(u).P, t)];
      [0, 1].forEach((i) => { near(r.at(t).v[i], v[i], 1e-5); near(r.at(t).a[i], a[i], 1e-4); });
    }
  }
});

test('a planet gear spins three times as fast as its arm', () => {
  const run = planetRun({ sun: 0.2, planet: 0.1, arm: 3, mark: 0.1, start: 0 });
  near(run.at(0).omega, 9); near(run.at(0).speed, 0.9);
  // The tooth that touches the sun is at rest.
  near(Math.hypot(...run.at(0).v), 0);
  const [v, a] = [rate((u) => run.at(u).P, 0.4), bend((u) => run.at(u).P, 0.4)];
  [0, 1].forEach((i) => { near(run.at(0.4).v[i], v[i], 1e-5); near(run.at(0.4).a[i], a[i], 1e-4); });
});

test('on a turntable, the terms add up to the acceleration seen from the ground', () => {
  for (const kind of ['walk', 'coast', 'round']) {
    const run = tableRun({ kind, r0: kind === 'walk' ? 0.4 : 1.2, u: 1, W: 1 });
    for (const f of [0.2, 0.6, 0.9]) {
      const t = f * run.T;
      const q = run.at(t);
      const n = bend((u) => run.at(u).ground, t);
      near(q.aGround[0], n[0], 1e-4, kind); near(q.aGround[1], n[1], 1e-4, kind);
      const sum = rotatingAxes({ W: 1, r: q.rel, vRel: q.vRel, aRel: q.aRel });
      near(Math.hypot(...sum.a), Math.hypot(...q.aGround), 1e-6, kind);
    }
  }
  const slide = tableRun({ kind: 'coast', r0: 1.2, u: 1, W: 1 });
  near(Math.hypot(...slide.at(0.5).aGround), 0, 1e-9);
  // Walking back round the table as fast as it turns: from the ground, standing still.
  const still = tableRun({ kind: 'round', r0: 1.2, u: 1.2, W: 1 });
  near(still.at(0.9).ground[0], 1.2); near(still.at(0.9).ground[1], 0);
});

test('a belt loop: straight between the wheels, square to each radius where it lands', () => {
  for (const crossed of [false, true]) {
    const spec = { r1: 0.15, r2: 0.3, d: 0.8, crossed };
    const loop = beltLoop(spec);
    // Its length, walked in small steps, is the length it claims, and the walk closes.
    const pts = Array.from({ length: 20001 }, (_, i) => loop.at((i / 20000) * loop.length));
    const walked = pts.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
    near(walked, loop.length, 1e-6); near(pts[0][0], pts.at(-1)[0]); near(pts[0][1], pts.at(-1)[1]);
    // It never cuts into a wheel, and it goes round the first one counterclockwise.
    for (const [x, y] of pts) { assert.ok(Math.hypot(x, y) > 0.15 - 1e-9); assert.ok(Math.hypot(x - 0.8, y) > 0.3 - 1e-9); }
    const [a, b] = [loop.at(0), loop.at(0.01)];
    assert.ok(a[0] * b[1] - a[1] * b[0] > 0);
    // On the second wheel it runs the same way when open, and the other way when crossed.
    const k = pts.findIndex(([x, y]) => x > 0.8 && Math.abs(Math.hypot(x - 0.8, y) - 0.3) < 1e-9);
    const [c, e] = [pts[k], pts[k + 5]];
    assert.equal(Math.sign((c[0] - 0.8) * e[1] - c[1] * (e[0] - 0.8)), crossed ? -1 : 1);
  }
});

test('a train: two stages multiply, an idler cancels', () => {
  const two = trainOf({ N1: 20, N2: 60, N3: 25, N4: 50, rpm: 30000, m: 2, idler: false });
  near(two.w2, -10000); near(two.w4, 5000); near(two.v12, 62.83, 1e-3); near(two.v34, 26.18, 1e-3);
  near(trainOf({ N1: 20, N2: 40, N3: 25, N4: 50, rpm: 30000, m: 2, idler: true }).w4, 12000);
});
