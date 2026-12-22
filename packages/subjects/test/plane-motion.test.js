/** Second methods for road.js and closestApproach: none repeats the formula it checks. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { closestApproach, projectTimePath, radiusOfCurvature } from '../src/mechanics/path.js';
import { createRoad, drive } from '../src/mechanics/road.js';

const near = (got, want, tol, name) => assert.ok(Math.abs(got - want) <= tol * Math.max(1, Math.abs(want)), `${name}: ${got}, want ${want}`);
const bend = { y: (x) => (x * x) / 200, yp: (x) => x / 100, ypp: () => 0.01, x0: -80, x1: 80 };
const wave = { y: (x) => 1.2 * Math.sin(x), yp: (x) => 1.2 * Math.cos(x), ypp: (x) => -1.2 * Math.sin(x), x0: -3, x1: 3 };

test('arc length along a parabola matches its closed form', () => {
  const road = createRoad(bend);
  // s = (R/2)(u√(1+u²) + asinh u) with u = x/R, on y = x²/2R.
  const exact = (x) => { const u = x / 100; return 50 * (u * Math.sqrt(1 + u * u) + Math.asinh(u)); };
  for (const x of [-80, -31, 0, 12.5, 80]) near(road.sAt(x) - road.sAt(0), exact(x), 1e-8, `s(${x})`);
  for (const x of [-79, -3, 40, 77]) near(road.xAt(road.sAt(x)), x, 1e-7, `x back from s at ${x}`);
});

test('driving a road: speed and both accelerations come back from the path in time', () => {
  for (const [road, x, speed, at] of [[createRoad(bend), 0, 25, -2], [createRoad(wave), 1, 3, 0.4], [createRoad(wave), -1, 3, 0]]) {
    const run = drive(road, { x, speed, at });
    assert.ok(run.t0 < 0 && run.t1 > 0, 'the instant given is inside the run');
    for (const f of [0.15, 0.5, 0.85]) {
      const t = run.t0 + f * (run.t1 - run.t0);
      const now = run.state(t);
      const p = projectTimePath((u) => run.state(u).x, (u) => run.state(u).y, t);
      near(p.speed, now.v, 1e-4, 'speed');
      near(p.at, at, 2e-3, 'a_t');
      near(p.an, (now.v ** 2) / radiusOfCurvature(road.yp(now.x), road.ypp(now.x)), 2e-3, 'a_n');
    }
  }
});

test('a car that brakes hard stops on the road and the run ends there', () => {
  const run = drive(createRoad(bend), { x: 0, speed: 10, at: -2 });
  near(run.t1, 5, 1e-9, 'stops at v/a');
  near(run.state(run.t1).v, 0, 1e-9, 'at rest');
  near(run.state(run.t1).s - run.state(0).s, 25, 1e-6, 'after v²/2a');
  const start = drive(createRoad(bend), { x: 0, speed: 6, at: 3 });
  near(start.t0, -2, 1e-9, 'a car that speeds up began from rest on the road');
});

test('closest approach: the perpendicular for steady courses, a fine search for the rest', () => {
  const ships = closestApproach({ x: 10, y: 0 }, { x: -6, y: 8 }, { x: 0, y: 0 }, 5);
  near(ships.t, 0.6, 1e-9, 'time');
  near(ships.d, 8, 1e-9, 'distance');
  near(closestApproach({ x: 10, y: 0 }, { x: 6, y: 8 }, { x: 0, y: 0 }, 5).t, 0, 1e-12, 'already parting');
  near(closestApproach({ x: 10, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 0 }, 4).t, 4, 1e-9, 'still closing at the end');
  for (const [r, v, a, T] of [[{ x: 40, y: -30 }, { x: -20, y: 15 }, { x: 2, y: 0 }, 6], [{ x: 3, y: 1 }, { x: -3, y: 1 }, { x: 2.5, y: -2 }, 4]]) {
    let best = [0, Infinity];
    for (let i = 0; i <= 4e5; i++) {
      const t = (T * i) / 4e5;
      const d = Math.hypot(r.x + v.x * t + 0.5 * a.x * t * t, r.y + v.y * t + 0.5 * a.y * t * t);
      if (d < best[1]) best = [t, d];
    }
    const c = closestApproach(r, v, a, T);
    near(c.t, best[0], 3e-5, 'time by search');
    near(c.d, best[1], 1e-6, 'distance by search');
  }
});
