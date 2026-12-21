import assert from 'node:assert/strict';
import test from 'node:test';
import { freeOscillator } from '@flux/subjects/math/oscillator.js';
import { advance, at, hold, letGo, newRun, niceStep, openAt, rebase } from '../src/scene/run.js';

const model = { exact: (s, t) => freeOscillator(s.m, s.c, s.k, s.x0, s.v0, t) };
const fresh = (o = {}) => ({ m: 1, c: 0.5, k: 16, x0: 0.25, v0: 0, t: 0, run: newRun(), ...o });
const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);

test('a slider moved mid-motion leaves position and velocity where they were', () => {
  const s = fresh();
  for (let i = 0; i < 60; i++) advance(s, 1 / 60, model);
  near(s.t, 1);
  const now = model.exact(s, s.t);
  const earlier = model.exact(s, 0.4);
  rebase(s, model);
  s.c = 8;
  const after = model.exact(s, s.t);
  near(after.x, now.x);
  near(after.v, now.v);
  near(at(s, model, s.t - 0.6).x, earlier.x, 1e-3); // the past is what happened, not what the new damper would have done
});
test('a run stops at the time it was opened for', () => {
  const s = fresh({ t: 0.8 });
  openAt(s);
  assert.equal(s.t, 0);
  for (let i = 0; i < 600 && s.run.playing; i++) advance(s, 1 / 60, model);
  assert.equal(s.t, 0.8);
  assert.equal(s.run.playing, false);
});
test('a held mass follows the hand and leaves with its speed', () => {
  const s = fresh();
  hold(s, model);
  for (let i = 0; i < 60; i++) { s.run.target = 0.25 + 0.5 * (i / 60) * 0.4; advance(s, 1 / 60, model); }
  assert.ok(Math.abs(s.v0 - 0.2) < 0.03, `speed ${s.v0}`);
  letGo(s);
  assert.equal(s.run.held, false);
  assert.equal(s.t, 0);
  near(at(s, model, -0.5).x, 0.25 + 0.5 * 0.4 * 0.5, 0.03);
});
test('before a release from rest the mass was held still', () => {
  const s = fresh();
  assert.deepEqual(at(s, model, -1), { x: 0.25, v: 0 });
});
test('a thrown start has no earlier motion to show', () => {
  assert.equal(at(fresh({ v0: 1 }), model, -1), null);
});
test('a paused run does not move', () => {
  const s = fresh();
  s.run.playing = false;
  advance(s, 0.5, model);
  assert.equal(s.t, 0);
});
test('scale steps are 1, 2 or 5 times a power of ten, and never too small', () => {
  for (const [x, want] of [[0.13, 0.2], [0.2, 0.2], [3, 5], [7e-6, 1e-5]]) near(niceStep(x), want, want * 1e-9);
});
test('a throw too large for the picture is cut to size, in the same direction', () => {
  const s = fresh({ x0: 0.3, v0: 1.6 });
  letGo(s, 4, 0.25);
  near(Math.hypot(s.x0, s.v0 / 4), 0.25);
  near(s.v0 / s.x0, 1.6 / 0.3);
});
