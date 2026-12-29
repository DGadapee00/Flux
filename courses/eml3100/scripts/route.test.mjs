import assert from 'node:assert/strict';
import test from 'node:test';
import { COURSE, courseHash, parseHash, parseRoute } from '../src/engine/router.js';

test('a prefixed hash is the same route as the old one, and the old one is legacy', () => {
  const query = '?p=u1.2.phase&s=0';
  const prefixed = parseRoute(`#/${COURSE}/u1/phase${query}`);
  const legacy = parseRoute(`#/u1/phase${query}`);
  assert.equal(prefixed.legacy, false);
  assert.equal(legacy.legacy, true);
  for (const route of [prefixed, legacy]) {
    assert.equal(route.examId, 'u1');
    assert.equal(route.labId, 'phase');
    assert.equal(route.problemId, 'u1.2.phase');
    assert.equal(route.seed, 0);
  }
  assert.equal(courseHash('u1', 'phase', query), `#/${COURSE}/u1/phase${query}`);
});

test('the retired canner lab opens the surface that took it in', () => {
  const route = parseRoute(`#/${COURSE}/u1/canner`);
  assert.equal(route.examId, 'u1');
  assert.equal(route.labId, 'phase');
});

test('an empty hash opens Unit 1 on the manometer', () => {
  const route = parseRoute('');
  assert.equal(route.legacy, false);
  assert.equal(route.examId, 'intro');
  assert.equal(route.labId, 'manometer');
});

test('Unit 4 opens on boundary work, and a bare lab id finds its unit', () => {
  assert.equal(parseRoute(`#/${COURSE}/u2`).labId, 'piston');
  const bare = parseRoute(`#/${COURSE}/piston`);
  assert.equal(bare.examId, 'u2');
  assert.equal(bare.labId, 'piston');
});

test('a link to the retired kettle opens the hot-water tank', () => {
  const route = parseRoute(`#/${COURSE}/u2/kettle`);
  assert.equal(route.examId, 'energy');
  assert.equal(route.labId, 'balance');
});

test('the page itself follows a retired link, and shows the new address', () => {
  const place = { hash: `#/${COURSE}/u2/kettle?p=u2.4.kettle&s=3` };
  globalThis.location = place;
  globalThis.history = { replaceState: (_, __, next) => { place.hash = next; } };
  try {
    const route = parseHash();
    assert.equal(route.labId, 'balance');
    assert.equal(route.problemId, 'u2.4.kettle');
    assert.equal(place.hash, `#/${COURSE}/u2/balance?p=u2.4.kettle&s=3`);
  } finally {
    delete globalThis.location;
    delete globalThis.history;
  }
});

test('the spring chapters agree across navigation, notes and practice', async () => {
  const { EXAMS } = await import('../src/data/catalog.js');
  const { problemsForExam } = await import('../src/problems/index.js');
  const { NOTES, sectionForProblem } = await import('../src/notes/index.js');
  assert.deepEqual(EXAMS.map(e => e.labs[0]), ['manometer', 'balance', 'phase', 'piston', 'nozzle', 'carnot', 'equilibrium']);
  for (const [i, unit] of EXAMS.entries()) {
    assert.equal(unit.n, i + 1);
    assert.equal(NOTES[unit.id].chapters, String(i + 1));
    const problems = problemsForExam(unit.id);
    assert.ok(problems.length);
    for (const p of problems) {
      assert.equal(p.ch, String(i + 1));
      assert.equal(sectionForProblem(p).set.exam, unit.id);
    }
  }
  assert.equal(parseRoute('#/u1/manometer').examId, 'intro');
  assert.equal(parseRoute('#/u2/balance').examId, 'energy');
});
