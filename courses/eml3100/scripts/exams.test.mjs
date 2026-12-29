import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK_EXAMS, EXAMS } from '../src/data/catalog.js';
import { PROBLEMS } from '../src/problems/index.js';
import { createProgress, memoryStorage, pickSet } from '../src/problems/progress.js';

test('the exams cover the units taught before them, and the final covers all of them', () => {
  assert.deepEqual(BLOCK_EXAMS.map((b) => [b.id, b.units]), [
    ['exam1', ['intro', 'energy', 'u1']],
    ['exam2', ['u2', 'u3']],
    ['exam3', ['u4', 'u5']],
    ['final', EXAMS.map((e) => e.id)],
  ]);
});

test('the gas turbine is practice beyond the syllabus, and no exam asks about it', () => {
  const beyond = PROBLEMS.filter((p) => p.beyond);
  assert.equal(beyond.length, 8);
  assert.ok(beyond.every((p) => p.exam === 'u4' && p.topics.includes('brayton')));
});

test('each practice exam is full and asks about every unit it covers', () => {
  const progress = createProgress(memoryStorage());
  for (const { units, size, id } of BLOCK_EXAMS) {
    for (let seed = 1; seed <= 25; seed++) {
      const set = pickSet(PROBLEMS.filter((p) => units.includes(p.exam) && !p.beyond), progress, { n: size, seed });
      assert.equal(set.length, size, id);
      assert.equal(new Set(set.map((p) => p.id)).size, size, `${id} repeats a problem`);
      assert.deepEqual([...new Set(set.map((p) => p.exam))].sort(), [...units].sort(), id);
    }
  }
});
