import assert from 'node:assert/strict';
import test from 'node:test';
import { givenBy } from '../src/scene/given.js';

test('a label may show only numbers the question gives', () => {
  const golf = givenBy('A golfer wants a low shot to carry 140 m on level ground, launched at 25° above the horizontal.');
  assert.equal(golf.label('42.3 m/s at 25°'), false);
  assert.equal(golf.label('140 m'), true);
  const curve = givenBy('A curve of radius 470 m is banked at 7°. Take g = 9.81 m/s².');
  assert.equal(curve.label('23.8 m/s'), false);
  assert.equal(curve.label('← center, 470 m'), true);
  assert.equal(curve.label('θ = 7°'), true);
});

test('a label with no number, a rounded one and a grouped one are fine', () => {
  const q = givenBy('A 1200 kg car at 24.35 m/s climbs from −3 m to 12 000 m. Its load is 1,500 N.');
  for (const label of ['weight', 'seen from the ground', '24.4 m/s', '12000 m', '1500 N', '−3 m', '1200 kg']) assert.equal(q.label(label), true, label);
  assert.equal(q.label('24.9 m/s'), false);
});

test('a value is judged the same way', () => {
  const q = givenBy('A car at 25 m/s.');
  assert.equal(q.value(25), true);
  assert.equal(q.value(23.8), false);
  assert.equal(givenBy(null).value(23.8), true);
});
