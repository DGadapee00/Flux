import test from 'node:test';
import assert from 'node:assert/strict';
import { cycle, verifyCycle } from '../src/data/stirling.js';
import { parseRoute } from '../src/engine/router.js';
import { examById } from '../src/data/catalog.js';

test('Stirling route, corners, energy balance, heat recovery and speed', () => {
  assert.ok(examById('u4').labs.includes('stirling'));
  assert.equal(parseRoute('#/eml3100/u4/stirling').labId, 'stirling');
  const s = { hot: 600, cold: 300, ratio: 2, recovery: 100, hz: 5, progress: 0 };
  const points = [0, 25, 50, 75, 100].map(progress => cycle({ ...s, progress }));
  assert.deepEqual(points.map(c => c.T), [600, 600, 300, 300, 600]);
  assert.deepEqual(points.map(c => c.volume), [50, 100, 100, 50, 50]);
  const c = points[0];
  assert.equal(c.efficiency, 0.5);
  assert.equal(cycle({ ...s, hz: 10 }).power, c.power * 2);
  for (const ratio of [1.2, 2, 4]) for (const hot of [370, 900]) for (const cold of [260, 340]) {
    const ideal = cycle({ ...s, ratio, hot, cold });
    for (const recovery of [0, 70, 100]) {
      const state = { ...s, ratio, hot, cold, recovery };
      const result = cycle(state);
      assert.equal(result.work, ideal.work);
      assert.ok(Math.abs(result.heat - result.rejected - result.work) < 1e-9);
      assert.ok(result.efficiency <= result.limit + 1e-10);
      assert.ok(verifyCycle(state, result) < 1e-6);
    }
  }
});
