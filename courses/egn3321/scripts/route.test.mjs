import assert from 'node:assert/strict';
import test from 'node:test';
import { COURSE, courseHash, parseRoute } from '../src/engine/router.js';

test('a prefixed hash is the same route as the old one, and the old one is legacy', () => {
  const query = '?p=u1.12.path&s=0';
  const prefixed = parseRoute(`#/${COURSE}/u1/path-nt${query}`);
  const legacy = parseRoute(`#/u1/path-nt${query}`);
  assert.equal(prefixed.legacy, false);
  assert.equal(legacy.legacy, true);
  for (const route of [prefixed, legacy]) {
    assert.equal(route.examId, 'u1');
    assert.equal(route.labId, 'path-nt');
    assert.equal(route.problemId, 'u1.12.path');
    assert.equal(route.seed, 0);
    assert.equal(route.query, query);
  }
  assert.equal(courseHash('u1', 'path-nt', query), `#/${COURSE}/u1/path-nt${query}`);
});

test('a bare lab id still resolves, and the course prefix is stripped once', () => {
  const short = parseRoute('#/relative');
  assert.equal(short.legacy, true);
  assert.equal(short.examId, 'u1');
  assert.equal(short.labId, 'relative');
  const prefixed = parseRoute(`#/${COURSE}/relative`);
  assert.equal(prefixed.legacy, false);
  assert.equal(prefixed.examId, 'u1');
  assert.equal(prefixed.labId, 'relative');
});

test('an empty hash is not legacy and opens Unit 1 on rectilinear motion', () => {
  const route = parseRoute('');
  assert.equal(route.legacy, false);
  assert.equal(route.examId, 'u1');
  assert.equal(route.labId, 'rectilinear');
  assert.equal(courseHash(route.examId, route.labId), `#/${COURSE}/u1/rectilinear`);
});

test('Unit 5 opens on the instant centre, Unit 6 on inertia, Unit 7 on the race, and Unit 8 on spin', () => {
  const u3 = parseRoute(`#/${COURSE}/u3`);
  assert.equal(u3.legacy, false);
  assert.equal(u3.examId, 'u3');
  assert.equal(u3.labId, 'collar');
  const built = parseRoute(`#/${COURSE}/u4`);
  assert.equal(built.legacy, false);
  assert.equal(built.examId, 'u4');
  assert.equal(built.labId, 'impulse');
  const route = parseRoute(`#/${COURSE}/u5`);
  assert.equal(route.legacy, false);
  assert.equal(route.examId, 'u5');
  assert.equal(route.labId, 'ic');
  const later = parseRoute(`#/${COURSE}/u6`);
  assert.equal(later.legacy, false);
  assert.equal(later.examId, 'u6');
  assert.equal(later.labId, 'inertia');
  const last = parseRoute(`#/${COURSE}/u7`);
  assert.equal(last.legacy, false);
  assert.equal(last.examId, 'u7');
  assert.equal(last.labId, 'race');
  const eighth = parseRoute(`#/${COURSE}/u8`);
  assert.equal(eighth.examId, 'u8');
  assert.equal(eighth.labId, 'spin');
  const old = parseRoute('#/u1/rectilinear');
  assert.equal(old.legacy, true);
  assert.equal(old.examId, 'u1');
  assert.equal(old.labId, 'rectilinear');
});

test('momentum comes before energy (D29), and both keep their ids', async () => {
  const { EXAMS, examById } = await import('../src/data/catalog.js');
  assert.deepEqual(EXAMS.map((e) => e.id), ['u1', 'u2', 'u4', 'u3', 'u5', 'u6', 'u7', 'u8']);
  assert.deepEqual(EXAMS.map((e) => e.n), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(examById('u4').title, 'Impulse and momentum');
  assert.equal(examById('u3').title, 'Work and energy');
  assert.equal(parseRoute(`#/${COURSE}/u3`).labId, 'collar');
  assert.equal(parseRoute(`#/${COURSE}/u4`).labId, 'impulse');
  assert.equal(parseRoute(`#/${COURSE}/u3/stopping`).examId, 'u3');
});

test('a link to a retired lab opens the one that took it over', () => {
  for (const hash of [`#/${COURSE}/u1/train`, '#/train']) assert.equal(parseRoute(hash).labId, 'rectilinear');
  // The highway lab is now a case of the banked curve.
  for (const hash of [`#/${COURSE}/u2/highway`, '#/highway']) assert.equal(parseRoute(hash).labId, 'curve');
  // Stopping a car is now two cases of the energy line lab.
  for (const hash of [`#/${COURSE}/u3/stopping`, '#/stopping']) assert.equal(parseRoute(hash).labId, 'collar');
  // The road bike is now a case of the gears lab.
  for (const hash of [`#/${COURSE}/u5/bike`, '#/bike']) assert.equal(parseRoute(hash).labId, 'gearbox');
  // The helmet lab is now two cases of the impulse lab.
  for (const hash of [`#/${COURSE}/u4/helmet`, '#/helmet']) assert.equal(parseRoute(hash).labId, 'impulse');
  // The elevator is a worked example. Its old lab opens the pinned bar.
  for (const hash of [`#/${COURSE}/u6/hoist`, '#/hoist']) assert.equal(parseRoute(hash).labId, 'pendulum');
});
