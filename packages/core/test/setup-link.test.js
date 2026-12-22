import assert from 'node:assert/strict';
import test from 'node:test';
import { applySetup, createLabRouter, setupQuery } from '../src/index.js';

const router = createLabRouter({
  courseId: 'demo',
  exams: [{ id: 'u1' }],
  labMeta: { joint: { exam: 'u1' } },
  examById: () => ({ id: 'u1', labs: ['joint'] }),
  emptyRoute: () => ({ examId: 'u1', labId: 'joint' }),
});
const lab = {
  scenarios: [{ id: 'a', kind: 'round', pull: 1 }, { id: 'b', kind: 'flat', pull: 2 }],
  applyScenario(id, s) { Object.assign(s, this.scenarios.find((x) => x.id === id), { scenarioId: id }); },
};
const fresh = () => ({ scenarioId: 'a', kind: 'round', pull: 1, show: {} });

test('a link carries a setup, and reading it back gives the same numbers', () => {
  const setup = { pull: 8.25, kind: 'flat' };
  const route = router.parseRoute(`#/demo/u1/joint${setupQuery(setup)}`);
  assert.equal(route.labId, 'joint');
  assert.deepEqual({ ...route.setup }, setup);
  assert.equal(router.parseRoute('#/demo/u1/joint').setup, null);
});

test('the setup is written over the lab, starting from a scenario when one is named', () => {
  const s = fresh();
  assert.equal(applySetup(lab, s, { scenario: 'b', pull: 5 }), true);
  assert.equal(s.kind, 'flat');
  assert.equal(s.pull, 5);
  assert.equal(s.scenarioId, 'linked');
});

test('a link cannot add a name, change a type, or write a word the lab does not use', () => {
  const s = fresh();
  const bad = router.parseRoute('#/demo/u1/joint?with=pull:big,extra:3,show:1,kind:%3Cimg%3E,__proto__:1,constructor:2,pull:1e999').setup;
  assert.equal(applySetup(lab, s, bad), false);
  assert.deepEqual(s, fresh());
  assert.equal(applySetup(lab, s, { kind: 'square' }), false);
  assert.equal(applySetup(lab, s, null), false);
});
