import assert from 'node:assert/strict';
import test from 'node:test';
import { GAMMA, arrowOf, chain, chainByAmplitudes, overlap, precess, rabi, rabiArrow, size2, spinor, splitting, turnBySteps, unpolarized } from '../src/physics/qm-spin.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} against ${b}`);
const R = Math.PI / 180;

test('a spin along any direction is normalized and its arrow points there', () => {
  for (const [t, p] of [[0.3, 1], [2, -2], [Math.PI / 2, 0.5]]) {
    const s = spinor(t, p);
    near(size2(s[0]) + size2(s[1]), 1, 1e-12, 'norm');
    [Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p), Math.cos(t)].forEach((x, i) => near(arrowOf(s)[i], x, 1e-12, 'arrow'));
    near(size2(overlap(spinor(0), s)), Math.cos(t / 2) ** 2, 1e-12, 'overlap');
  }
  near(unpolarized(), 0.5, 1e-9, 'oven');
});
test('magnets in a row: closed forms against amplitudes', () => {
  for (const open of ['none', 'plus', 'both', 'seen']) for (const [theta, middle, analyzer] of [[0, 90, 180], [20, 70, 130], [0, 45, 90]].map((x) => x.map((d) => d * R))) {
    const c = chain({ theta, middle, analyzer, open });
    const a = chainByAmplitudes({ theta, middle, analyzer, open });
    near(c.out, a.out, 1e-12, open); near(c.pass, a.pass, 1e-12, open);
  }
  near(chain({ theta: 0, middle: Math.PI / 2, analyzer: Math.PI, open: 'plus' }).out, 0.25, 1e-12, 'a quarter comes back');
});
test('precession and driving against Runge–Kutta', () => {
  const p = precess({ theta: 1, phi: 0.4, f: 1.3, t: 0.77 });
  const s = arrowOf(turnBySteps(spinor(1, 0.4), [0, 0, 2 * Math.PI * 1.3], 0.77));
  p.arrow.forEach((x, i) => near(x, s[i], 1e-8, 'precession'));
  for (const [f, d, t] of [[1, 0, 0.5], [1, 0.8, 1.3], [0.4, -1, 2]]) {
    const e = turnBySteps([[0, 0], [1, 0]], [2 * Math.PI * f, 0, 2 * Math.PI * d], t);
    near(rabi({ f, d, t }).flip, size2(e[0]), 1e-8, 'flip');
    rabiArrow({ f, d, t }).forEach((x, i) => near(x, arrowOf(e)[i], 1e-8, 'drive arrow'));
  }
  near(splitting(GAMMA.e), 115.9, 0.05, 'µeV per tesla');
});
