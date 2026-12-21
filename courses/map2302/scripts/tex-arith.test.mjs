import assert from 'node:assert/strict';
import test from 'node:test';
import { arithmetic, texValue } from './tex-arith.mjs';

const close = (tex, want) => assert.ok(Math.abs(texValue(tex) - want) < 1e-9, `${tex} read as ${texValue(tex)}, not ${want}`);

test('reads the arithmetic the notes print', () => {
  close(String.raw`2e^{1/2}`, 2 * Math.exp(0.5));
  close(String.raw`-\tfrac14\cos6+\tfrac12\sin6`, -0.25 * Math.cos(6) + 0.5 * Math.sin(6));
  close(String.raw`\dfrac{8}{\sqrt{1+(1.309)^2}}`, 8 / Math.sqrt(1 + 1.309 ** 2));
  close(String.raw`\ln2/0.05`, Math.log(2) / 0.05);
  close(String.raw`0.9^{20}`, 0.9 ** 20);
  close(String.raw`2^23`, 12);
  close(String.raw`56.03\tanh(1.05)`, 56.03 * Math.tanh(1.05));
  close(String.raw`5\times10^{-5}\,\text{C}`, 5e-5);
  close(String.raw`\left[1-\tfrac13\right](3)`, 2);
  close(String.raw`2\sin^2(\pi/4)`, 1);
});

test('leaves symbols alone', () => {
  for (const tex of ['y(1)', '2x+1', '3i', String.raw`\begin{pmatrix}1\\2\end{pmatrix}`, '(1,2)', '']) assert.equal(texValue(tex), null, tex);
});

test('compares the sides of a chain', () => {
  assert.deepEqual(arithmetic(String.raw`y(1)=-2e^{1/2}\approx-3.29744`), { compared: 1, wrong: [] });
  assert.equal(arithmetic(String.raw`y=2+3=6`).wrong.length, 1);
  assert.equal(arithmetic(String.raw`y=e^2=7.389`).wrong.length, 1, 'a rounded value needs the approximate sign');
  assert.equal(arithmetic(String.raw`y=e^2\approx7.39`).wrong.length, 0);
  assert.equal(arithmetic(String.raw`y=e^2\approx7.49`).wrong.length, 1);
  assert.deepEqual(arithmetic(String.raw`A=1,\qquad B=2`), { compared: 0, wrong: [] });
  assert.equal(arithmetic(String.raw`A=1+1=2,\quad B=2+2=5`).wrong.length, 1);
  assert.equal(arithmetic(String.raw`0.9^{20}\approx0.121577`).wrong.length, 0);
  assert.equal(arithmetic(String.raw`0.9^{20}\approx0.121677`).wrong.length, 1, 'a coarse input does not excuse a wrong result');
  assert.equal(arithmetic(String.raw`0.000106\approx0.02/188.496`).wrong.length, 0, 'the result may come first');
});
