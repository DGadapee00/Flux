import assert from 'node:assert/strict';
import test from 'node:test';
import { slideByMarch, slideRun, stopRun } from '../src/mechanics/energy-line.js';
import { collarTrip, springStop } from '../src/mechanics/energy.js';
import { stepStop } from '../src/mechanics/stopping.js';
import { boardField, lengthOf, routeRun, workOf } from '../src/mechanics/board.js';

const near = (a, b, e, what) => assert.ok(Math.abs(a - b) <= e, `${what}: ${a} against ${b}`);
const rod = { mass: 2, k: 80, theta: 30, mu: 0, x1: 0.5, v1: 0 };

test('a collar let go passes each stretch at the speed work and energy give', () => {
  for (const mu of [0, 0.2]) {
    const q = slideRun({ ...rod, mu });
    for (const x2 of [0.4, 0.25, 0]) {
      const p = q.at(q.timeAt(x2));
      near(p.x, x2, 1e-9, 'place');
      near(Math.abs(p.v), collarTrip({ mass: 2, k: 80, thetaDeg: 30, x1: 0.5, x2, mu }).speed, 1e-9, 'speed');
      near(p.run, 0.5 - x2, 1e-9, 'distance');
    }
  }
});

test('with no friction it swings evenly about the balance point, and the energy stays', () => {
  const q = slideRun(rod);
  near(q.balance, (2 * 9.81 * 0.5) / 80, 1e-12, 'balance');
  near(q.turns[0].x, 2 * q.balance - 0.5, 1e-12, 'first turn');
  near(q.turns[1].x, 0.5, 1e-12, 'back to the start');
  near(q.T, 4 * Math.PI * Math.sqrt(2 / 80), 1e-9, 'two whole swings');
  assert.equal(q.rests, false);
});

test('with friction the closed form follows the marched motion, and it comes to rest where the spring cannot move it', () => {
  for (const s of [{ ...rod, mu: 0.2 }, { mass: 2, k: 50, theta: 25, mu: 0.2, x1: 0.2, v1: 4 }, { mass: 2, k: 40, theta: 0, mu: 0.1, x1: 0, v1: 3 }]) {
    const q = slideRun(s);
    assert.ok(q.rests);
    const f = s.mu * s.mass * 9.81 * Math.cos((s.theta * Math.PI) / 180);
    const end = q.at(q.T);
    assert.ok(Math.abs(s.k * end.x - s.mass * 9.81 * Math.sin((s.theta * Math.PI) / 180)) <= f + 1e-9, 'friction can hold it there');
    near(end.v, 0, 1e-9, 'at rest');
    for (const share of [0.13, 0.4, 0.77, 1]) {
      const [a, b] = [q.at(share * q.T), slideByMarch(s, share * q.T)];
      near(a.x, b.x, 1e-6, 'x');
      near(a.v, b.v, 1e-5, 'v');
      near(a.run, b.run, 1e-6, 'run');
    }
  }
});

test('a block meeting a spring stops where the energy runs out', () => {
  const q = slideRun({ mass: 2, k: 40, theta: 0, mu: 0.1, x1: 0, v1: 3 });
  near(q.turns[0].x, springStop({ mass: 2, k: 40, v: 3, mu: 0.1 }), 1e-9, 'compression');
});

test('a collar that friction can hold from the start does not move', () => {
  const q = slideRun({ mass: 2, k: 10, theta: 0, mu: 0.6, x1: 0.1, v1: 0 });
  assert.equal(q.turns.length, 0);
  near(q.at(1).x, 0.1, 0, 'still there');
  assert.equal(q.timeAt(0), null);
});

test('a car: the energy line meets the road where stepping the brakes stops it', () => {
  for (const spec of [{ Vmph: 60, grade: 0 }, { Vmph: 60, grade: -0.06 }, { Vmph: 30, grade: 0.05 }]) {
    const q = stopRun({ t: 2.5, a: 11.2, ...spec });
    near(q.at(q.T).x, stepStop(spec).total, 0.05, 'stop');
    near(q.at(q.T).head, 0, 1e-9, 'no speed left');
    near(q.at(1).head, q.at(0).head, 1e-9, 'the driver reacts at a steady speed');
    const [a, b] = [q.at(q.t + 0.4), q.at(q.t + 1.7)];
    near((a.head - b.head) / (b.x - a.x), q.decel / 32.2, 1e-9, 'the line falls evenly with distance');
  }
});

test('on a board the weight and the spring do the same work on every route, and friction does not', () => {
  const s = { mass: 1.2, k: 20, rest: 0.4, tilt: 30, mu: 0.25 };
  const f = boardField(s);
  const [A, B] = [[-0.9, 0.5], [0.8, -0.3]];
  const routes = [[A, B], [A, [0.8, 0.5], B], [A, [-0.2, 0.8], [0.9, 0.6], B]];
  const drop = f.V(...A) - f.V(...B);
  for (const r of routes) {
    near(workOf(f, r).kept, drop, 1e-6, 'conservative work');
    near(workOf(f, r).friction, -f.friction * lengthOf(r), 1e-9, 'friction');
    near(routeRun(f, r).V.at(-1), f.V(...B), 1e-12, 'the end');
  }
  near(f.friction, 0.25 * 1.2 * 9.81 * Math.cos(Math.PI / 6), 1e-12, 'the board pushes with mg cos β');
  near(workOf(f, [A, [0, 0.8], [0.9, 0], A]).kept, 0, 1e-6, 'nothing round a closed loop');
});

test('along a route the marks run at one pace and end at the end', () => {
  const f = boardField({ mass: 1, k: 20, rest: 0.4, tilt: 0, mu: 0 });
  const r = routeRun(f, [[-1, 0], [0, 0.75], [1, 0]]);
  near(r.length, 2.5, 1e-12, 'length');
  assert.deepEqual(r.at(1.25).map((v) => Number(v.toFixed(9))), [0, 0.75]);
  assert.deepEqual(r.at(2.5).map((v) => Number(v.toFixed(9))), [1, 0]);
});
