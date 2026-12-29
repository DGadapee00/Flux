import test from 'node:test';
import assert from 'node:assert/strict';
import { drill, kinds, boundaries, balances } from '../src/data/drills.js';
import { cycle, verifyCycle } from '../src/data/stirling.js';
import { parseRoute } from '../src/engine/router.js';
import { examById } from '../src/data/catalog.js';

test('each drill generates finite SI and English answers and a new problem', () => {
  for (const english of [true, false]) for (const i of kinds.keys()) {
    assert.notEqual(drill(i, english, 0).prompt, drill(i, english, 1).prompt);
    for (let seed = 0; seed < 60; seed++) {
      const d = drill(i, english, seed);
      assert.ok(d.fields.every(f => f.value > 0 && Number.isFinite(f.value)));
      if (!d.table) {
        assert.ok(boundaries[d.boundary] && balances[d.balance]);
        assert.ok(d.flows.length);
      }
    }
  }
});

test('first English cases agree with hand conversions', () => {
  const answers = i => drill(i, true, 0).fields.map(f => f.value);
  assert.deepEqual(answers(0), [38]);
  assert.ok(Math.abs(answers(1)[0] - 30 * 144 * 2 / 778.17) < 0.001);
  assert.ok(Math.abs(answers(2)[0] - 2 * 170 * 778.17 / 550) < 0.01);
  assert.deepEqual(answers(3), [240]);
  assert.ok(Math.abs(answers(4)[2] - 44.7 * 671.67 / 527.67) < 0.001);
  assert.ok(Math.abs(answers(7)[0] - 20 / 550) < 1e-9);
});

test('pressure-first interpolation reproduces both table solutions using displayed cells', () => {
  for (const english of [true, false]) for (const kind of [5, 6]) {
    for (let seed = 0; seed < 60; seed++) {
      const { table, fields, prompt } = drill(kind, english, seed);
      const [p, t] = prompt.match(/[\d.]+/g).slice(0, 2).map(x => parseFloat(x));
      const i = table.pressures.findIndex(value => value > p);
      assert.equal(table.i, i - 1);
      const f = (p - table.pressures[i - 1]) / (table.pressures[i] - table.pressures[i - 1]);
      const row = table.rows[i].map((v, j) => f * v + (1 - f) * table.rows[i - 1][j]);
      const axis = kind === 5 ? [0, 1] : table.headings.map(x => parseFloat(x));
      const j = axis.findIndex(v => v > t);
      const g = (t - axis[j - 1]) / (axis[j] - axis[j - 1]);
      assert.ok(Math.abs(fields.at(-1).value - (g * row[j] + (1 - g) * row[j - 1])) < 1e-8);
    }
  }
});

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
