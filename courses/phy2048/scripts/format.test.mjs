import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTex } from '@flux/core';
import { fmt } from '../src/labs/define.js';

const { tex, mathProse } = createTex();

test('a number reads the way a page prints it', () => {
  assert.equal(fmt(1.797e8), '1.797×10⁸');
  assert.equal(fmt(8e-4), '8×10⁻⁴');
  assert.equal(fmt(2e5), '2×10⁵');
  assert.equal(fmt(-3.5), '−3.5');
  assert.equal(fmt(-5.264e5), '−5.264×10⁵');
  assert.equal(fmt(14.7149), '14.71');
  assert.equal(fmt(0), '0');
});

test('what is left of a sum that should be zero prints as zero', () => {
  assert.equal(fmt(-1.11e-16), '0');
  assert.equal(fmt(6.674e-11), '6.674×10⁻¹¹');
});

test('the same text typesets inside a formula', () => {
  for (const x of [1.797e8, -5.264e5, 8e-4, -3.5]) {
    assert.ok(!tex(fmt(x)).includes('katex-error'), fmt(x));
    assert.ok(!mathProse(`It is $${fmt(x)}$ m.`).includes('katex-error'), fmt(x));
  }
});
