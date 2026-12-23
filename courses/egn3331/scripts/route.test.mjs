import assert from 'node:assert/strict';
import test from 'node:test';
import { EXAMS } from '../src/data/catalog.js';
import { COURSE, courseHash, parseRoute } from '../src/engine/router.js';

test('a prefixed hash is the same route as the old one, and the old one is legacy', () => {
  const query = '?p=u1.1.inclined&s=0';
  const prefixed = parseRoute(`#/${COURSE}/u1/cut${query}`);
  const legacy = parseRoute(`#/u1/cut${query}`);
  assert.equal(prefixed.legacy, false);
  assert.equal(legacy.legacy, true);
  for (const route of [prefixed, legacy]) {
    assert.equal(route.examId, 'u1');
    assert.equal(route.labId, 'cut');
    assert.equal(route.problemId, 'u1.1.inclined');
    assert.equal(route.seed, 0);
  }
  assert.equal(courseHash('u1', 'cut', query), `#/${COURSE}/u1/cut${query}`);
});

test('an empty hash opens Unit 1 on the inclined cut', () => {
  const route = parseRoute('');
  assert.equal(route.legacy, false);
  assert.equal(route.examId, 'u1');
  assert.equal(route.labId, 'cut');
});

test('a bare lab id finds its unit, and every unit opens on its first lab', () => {
  const bare = parseRoute(`#/${COURSE}/pins`);
  assert.equal(bare.examId, 'u1');
  assert.equal(bare.labId, 'pins');
  for (const exam of EXAMS) {
    const route = parseRoute(`#/${COURSE}/${exam.id}`);
    assert.equal(route.examId, exam.id);
    assert.equal(route.labId, exam.labs[0]);
  }
});

test('the shackle is now a case of Pins, and its old links open Pins', () => {
  for (const hash of [`#/${COURSE}/u1/shackle`, '#/u1/shackle?p=u1.1.shackle&s=0', `#/${COURSE}/shackle`]) {
    const route = parseRoute(hash);
    assert.equal(route.examId, 'u1');
    assert.equal(route.labId, 'pins');
  }
});

test('the brace rod is now a case of Tension test, and its old links open it', () => {
  for (const hash of [`#/${COURSE}/u2/brace`, `#/${COURSE}/brace`]) {
    const route = parseRoute(hash);
    assert.equal(route.examId, 'u2');
    assert.equal(route.labId, 'tension-test');
  }
});

test('the welded rail is now a case of Between walls, and its old links open it', () => {
  for (const hash of [`#/${COURSE}/u3/rail`, '#/u3/rail?p=u3.4.gap&s=0', `#/${COURSE}/rail`]) {
    const route = parseRoute(hash);
    assert.equal(route.examId, 'u3');
    assert.equal(route.labId, 'indeterminate');
  }
});
