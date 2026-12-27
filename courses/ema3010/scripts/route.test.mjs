import assert from 'node:assert/strict';
import test from 'node:test';
import { COURSE, courseHash, parseRoute } from '../src/engine/router.js';

test('a prefixed hash is the same route as the old one, and the old one is legacy', () => {
  const query = '?p=u1.1.stiffness&s=0';
  const prefixed = parseRoute(`#/${COURSE}/u1/bond${query}`);
  const legacy = parseRoute(`#/u1/bond${query}`);
  assert.equal(prefixed.legacy, false);
  assert.equal(legacy.legacy, true);
  for (const route of [prefixed, legacy]) {
    assert.equal(route.examId, 'u1');
    assert.equal(route.labId, 'bond');
    assert.equal(route.problemId, 'u1.1.stiffness');
    assert.equal(route.seed, 0);
    assert.equal(route.query, query);
  }
  assert.equal(courseHash('u1', 'bond', query), `#/${COURSE}/u1/bond${query}`);
});

test('a bare lab id resolves to its unit', () => {
  const short = parseRoute(`#/${COURSE}/bond`);
  assert.equal(short.examId, 'u1');
  assert.equal(short.labId, 'bond');
});

test('an empty hash is not legacy and opens Unit 1 on its first lab', () => {
  const route = parseRoute('');
  assert.equal(route.legacy, false);
  assert.equal(route.examId, 'u1');
  assert.equal(route.labId, 'bond');
});

test('a link to a retired lab opens the lab that took it in', () => {
  for (const hash of [`#/${COURSE}/u5/pane`, `#/${COURSE}/pane`, '#/u5/pane?p=u5.4.window&s=0']) {
    const route = parseRoute(hash);
    assert.equal(route.examId, 'u5');
    assert.equal(route.labId, 'chains');
  }
  assert.equal(parseRoute('#/u5/pane?p=u5.4.window&s=0').problemId, 'u5.4.window');
});
