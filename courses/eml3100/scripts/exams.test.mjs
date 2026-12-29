import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK_EXAMS, EXAMS } from '../src/data/catalog.js';
import { PROBLEMS } from '../src/problems/index.js';
import { expected, instance, render } from '../src/problems/engine.js';
import { createProgress, memoryStorage, pickSet } from '../src/problems/progress.js';

test('the exams cover the units taught before them, and the final covers all of them', () => {
  assert.deepEqual(BLOCK_EXAMS.map((b) => [b.id, b.units]), [
    ['exam1', ['intro', 'energy', 'u1']],
    ['exam2', ['u2', 'u3']],
    ['exam3', ['u4', 'u5']],
    ['final', EXAMS.map((e) => e.id)],
    ['fe', EXAMS.map((e) => e.id)],
  ]);
});

test('the gas turbine is practice beyond the syllabus, and no exam asks about it', () => {
  const beyond = PROBLEMS.filter((p) => p.beyond);
  assert.equal(beyond.length, 8);
  assert.ok(beyond.every((p) => p.exam === 'u4' && p.topics.includes('brayton')));
});

test('each practice exam is full and asks about every unit it covers', () => {
  const progress = createProgress(memoryStorage());
  for (const { units, size, id, own } of BLOCK_EXAMS) {
    for (let seed = 1; seed <= 25; seed++) {
      const set = pickSet(PROBLEMS.filter((p) => units.includes(p.exam) && (own ? p.set === id : !p.beyond && !p.set)), progress, { n: size, seed });
      assert.equal(set.length, size, id);
      assert.equal(new Set(set.map((p) => p.id)).size, size, `${id} repeats a problem`);
      assert.deepEqual([...new Set(set.map((p) => p.exam))].sort(), [...units].sort(), id);
    }
  }
});

test('an FE-style question has four different choices in order of size, and the right one moves about', () => {
  const list = PROBLEMS.filter((p) => p.set === 'fe');
  assert.ok(list.length >= 16);
  assert.equal(new Set(list.map((p) => p.exam)).size, EXAMS.length);
  const places = {};
  for (const tpl of list) {
    for (let seed = 1; seed <= 30; seed++) {
      const inst = instance(tpl, seed);
      const { options } = render(inst).parts[0];
      assert.equal(options.length, 4, tpl.id);
      const sizes = options.map((o) => parseFloat(o.label.replace(/−/g, '-').replace(/[\s,]/g, '')));
      assert.ok(sizes.every((v, i) => Number.isFinite(v) && (!i || v > sizes[i - 1])), `${tpl.id}: ${options.map((o) => o.label).join(' | ')}`);
      const right = expected(tpl.parts[0], inst.$);
      places[right] = (places[right] || 0) + 1;
    }
  }
  const most = Math.max(...Object.values(places)) / (list.length * 30);
  assert.ok(Object.keys(places).length === 4 && most < 0.45, JSON.stringify(places));
});
