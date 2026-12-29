import test from 'node:test';
import assert from 'node:assert/strict';
import { crank, crankAt, cycle, idealAt, verifyCrank, verifyCycle } from '../src/data/stirling.js';
import { parseRoute } from '../src/engine/router.js';
import { examById } from '../src/data/catalog.js';

const base = { hot: 600, cold: 300, ratio: 2, recovery: 100, hz: 5 };
const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} is not ${b}`);
function* settings(ratios) {
  for (const ratio of ratios) for (const hot of [370, 900]) for (const cold of [260, 340]) for (const recovery of [0, 70, 100]) yield { ...base, ratio, hot, cold, recovery };
}

test('the route still opens the lab', () => {
  assert.ok(examById('u4').labs.includes('stirling'));
  assert.equal(parseRoute('#/eml3100/u4/stirling').labId, 'stirling');
});

test('ideal cycle: corners, energy balance, heat recovery and speed', () => {
  const points = [0, 0.25, 0.5, 0.75, 1].map((u) => idealAt(base, u));
  assert.deepEqual(points.map((p) => p.T), [600, 600, 300, 300, 600]);
  assert.deepEqual(points.map((p) => p.V), [50, 100, 100, 50, 50]);
  const c = cycle(base);
  assert.equal(c.efficiency, 0.5);
  near(c.work, 5.968, 1e-3);
  assert.equal(cycle({ ...base, hz: 10 }).power, c.power * 2);
  for (const s of settings([1.2, 2, 4])) {
    const r = cycle(s);
    assert.equal(r.work, cycle({ ...s, recovery: 100 }).work);
    near(r.heat - r.rejected, r.work);
    assert.ok(r.efficiency <= r.limit + 1e-12);
    assert.ok(verifyCycle(s, r) < 1e-6);
  }
});

test('ideal strokes: the two cylinders hold the volume, and the pressure is the one gas law for both', () => {
  for (let i = 0; i <= 40; i++) {
    const p = idealAt(base, i / 40);
    near(p.Vh + p.Vc, p.V);
    near(p.p, (0.0001 * 287 * 1000) / (p.Vh / 600 + p.Vc / 300));
    assert.ok(p.Vh >= -1e-9 && p.Vc >= -1e-9);
  }
  // Expansion happens with all of the gas hot, compression with all of it cold.
  assert.equal(idealAt(base, 0.1).Vc, 0);
  assert.equal(idealAt(base, 0.6).Vh, 0);
});

test('crank: same smallest and largest volume, a loop inside the ideal one, and the same limit', () => {
  for (const s of settings([1.2, 2, 2.5])) {
    const c = crank(s);
    const ideal = cycle(s);
    const lap = Array.from({ length: 720 }, (_, i) => crankAt(s, i / 720));
    near(Math.min(...lap.map((p) => p.V)), 50, 1e-4);
    near(Math.max(...lap.map((p) => p.V)), 50 * s.ratio, 1e-4);
    for (const p of lap) assert.ok(p.T > s.cold && p.T < s.hot, 'the gas is never all hot or all cold');
    assert.ok(c.work > 0 && c.work < ideal.work);
    near(c.heat - c.rejected, c.work);
    if (s.recovery === 100) near(c.efficiency, 1 - s.cold / s.hot);
    else assert.ok(c.efficiency < c.limit);
    assert.ok(verifyCrank(s, c) < 1e-6, `gap ${verifyCrank(s, c)}`);
  }
});
