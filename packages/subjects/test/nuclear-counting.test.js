import test from 'node:test';
import assert from 'node:assert/strict';
import { SOURCES, deadTime, doseRate, netCount, poissonMoments, repeats } from '../src/physics/nuclear-counting.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${what}: ${a} against ${b}`);

test('the variance of a Poisson count is its mean, added up term by term', () => {
  for (const m of [0.5, 3, 40, 900, 1e5]) { const p = poissonMoments(m); near(p.mean, m, 1e-9, 'mean'); near(p.variance, m, 1e-6, 'variance'); }
});
test('the spread of a net rate matches 4,000 repeats, and the best split is the best', () => {
  for (const q of [{ S: 2, B: 3, T: 600, f: 0.3 }, { S: 0.1, B: 0.5, T: 600, f: 0.5 }, { S: 80, B: 0.5, T: 60, f: 0.5 }]) {
    const c = netCount(q);
    assert.ok(c.gap < 1e-6);
    const list = repeats(q, 4000, 17);
    const mean = list.reduce((a, b) => a + b) / list.length;
    const sd = Math.sqrt(list.reduce((a, b) => a + (b - mean) ** 2, 0) / (list.length - 1));
    assert.ok(Math.abs(mean - q.S) < (4 * c.sigma) / Math.sqrt(4000));
    near(sd, c.sigma, 0.05, 'spread');
    for (const d of [-0.05, 0.05]) assert.ok(c.sigmaAt(c.best) < c.sigmaAt(c.best + d));
  }
});
test('a blind detector counts what the mean wait says, and never passes its ceiling', () => {
  for (const kind of ['hold', 'extend']) for (const n of [10, 3000, 1e5]) { const d = deadTime({ n, tau: 1e-4, kind }); assert.ok(d.gap < 1e-6, `${kind} ${n} ${d.gap}`); assert.ok(d.m <= d.most * (1 + 1e-9)); }
  near(deadTime({ n: 3000, tau: 1e-4 }).naive, 3000, 1e-9, 'put back');
});
test('dose rate agrees by solid angle and by layers, and cesium gives about 0.08 µSv an hour for each MBq at 1 m', () => {
  for (const key of Object.keys(SOURCES)) for (const r of [0.5, 2]) for (const x of [0, 2]) assert.ok(doseRate({ key, A: 50, r, x }).gap < 1e-3);
  near(doseRate({ key: 'Cs-137', A: 1, r: 1, x: 0 }).rate, 0.0845, 0.01, 'cesium');
  near(doseRate({ key: 'Co-60', A: 1, r: 1, x: 0 }).rate, 0.34, 0.01, 'cobalt');
});
