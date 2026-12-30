import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK_EXAMS, UNITS } from '../src/catalog.js';
import { PROBLEMS } from '../src/problems/index.js';
import { show } from '../src/problems/bank/fe.js';
import { build, expected, instance, render } from '../src/problems/engine.js';
import { createProgress, memoryStorage, pickSet } from '../src/problems/progress.js';

const FE = PROBLEMS.filter((p) => p.set === 'fe');

test('the midterms meet at gravitation, and the final covers every unit', () => {
  const units = Object.fromEntries(BLOCK_EXAMS.map((b) => [b.id, b.units]));
  assert.deepEqual(units, {
    midterm1: ['u1', 'u2', 'u3', 'u4'],
    midterm2: ['u5', 'u6', 'u7', 'u8', 'u9'],
    final: UNITS.map((u) => u.id),
    fe: UNITS.map((u) => u.id),
  });
});

test('each exam is full, repeats nothing and asks about every unit it covers', () => {
  const progress = createProgress(memoryStorage());
  for (const { units, size, id, own } of BLOCK_EXAMS) {
    for (let seed = 1; seed <= 40; seed += 1) {
      const set = pickSet(PROBLEMS.filter((p) => units.includes(p.exam) && (own ? p.set === id : !p.set)), progress, { n: size, seed });
      assert.equal(set.length, size, id);
      assert.equal(new Set(set.map((p) => p.id)).size, size, `${id} repeats a problem`);
      assert.deepEqual(new Set(set.map((p) => p.exam)), new Set(units), id);
    }
  }
});

test('two FE-style questions for each chapter after the first', () => {
  const n = {};
  for (const p of FE) n[p.ch] = (n[p.ch] || 0) + 1;
  assert.deepEqual(n, Object.fromEntries(Array.from({ length: 16 }, (_, i) => [i + 2, 2])));
  const cited = new Set(PROBLEMS.filter((p) => !p.set).map((p) => p.src));
  assert.deepEqual(FE.filter((p) => !cited.has(p.src)).map((p) => p.id), [], 'a section the rest of the bank does not use');
});

test('each FE-style worked case has the number that was worked out away from the bank', () => {
  for (const tpl of FE) {
    const inst = build(tpl, tpl.cases[0].v);
    const { options } = render(inst).parts[0];
    const right = options.find((o) => o.value === expected(tpl.parts[0], inst.$)).label;
    assert.equal(right.split(/ |°/)[0], show(tpl.key), `${tpl.id}: ${options.map((o) => o.label).join(' | ')}`);
  }
});

test('an FE-style question has four different choices in order of size, and the right one moves about', () => {
  const places = {};
  for (const tpl of FE) {
    const own = new Set();
    for (let seed = 1; seed <= 40; seed += 1) {
      const inst = instance(tpl, seed);
      const { options } = render(inst).parts[0];
      assert.equal(options.length, 4, tpl.id);
      const sizes = options.map((o) => Number(o.label.split(/ |°/)[0].replace('−', '-')));
      assert.ok(sizes.every((v, i) => Number.isFinite(v) && (!i || v > sizes[i - 1])), `${tpl.id}: ${options.map((o) => o.label).join(' | ')}`);
      const right = expected(tpl.parts[0], inst.$);
      own.add(right);
      places[right] = (places[right] || 0) + 1;
    }
    assert.ok(own.size > 1, `${tpl.id}: the answer is always choice ${[...own]}`);
  }
  const most = Math.max(...Object.values(places)) / (FE.length * 40);
  assert.ok(Object.keys(places).length === 4 && most < 0.45, JSON.stringify(places));
});
