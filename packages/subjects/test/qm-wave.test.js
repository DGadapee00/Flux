import assert from 'node:assert/strict';
import test from 'node:test';
import { HBAR, KE, boundStates, dice, simpson } from '../src/physics/qm-core.js';
import { SHAPES, chance, chanceBySum, detections, erf, gaussian, spectrumBySum, spreading, spreadingByGrid, transformAt } from '../src/physics/qm-wave.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-12, Math.abs(a), Math.abs(b)), `${what}: ${a} against ${b}`);

test('the constants in eV, nm and fs', () => {
  near(HBAR, 0.6582119569, 1e-8, 'hbar');
  near(KE, 0.03809982, 1e-6, 'hbar squared over 2m');
});

test('each shape is normalized, and its closed forms agree with Simpson sums', () => {
  for (const [name, S] of Object.entries(SHAPES)) {
    const f = (g) => simpson((x) => g(x) * S.psi(x) ** 2, name === 'tail' ? -3 : 0, 0.5, 4000) + simpson((x) => g(x) * S.psi(x) ** 2, 0.5, name === 'tail' ? 4 : 1, 4000);
    near(f(() => 1), 1, 1e-8, `${name} norm`);
    near(f((x) => x), S.mean, 1e-8, `${name} mean`);
    near(Math.sqrt(f((x) => (x - S.mean) ** 2)), S.spread, 1e-7, `${name} spread`);
    for (const [a, b] of [[0, 1], [0.1, 0.3], [0.8, 0.2], [0.45, 0.7]]) near(chance({ shape: name, a, b }).P, chanceBySum({ shape: name, a, b }), 1e-7, `${name} ${a} to ${b}`);
  }
});

test('simulated detections settle on the probability', () => {
  for (const shape of Object.keys(SHAPES)) {
    const at = detections(shape, 20000, dice(7));
    const { P } = chance({ shape, a: 0.2, b: 0.5 });
    const S = SHAPES[shape];
    const inside = (at.filter((x) => x > 0.2 && x < 0.5).length / 20000) * (S.upTo(1) - S.upTo(0));
    assert.ok(Math.abs(inside - P) < 0.012, `${shape} ${inside} ${P}`);
  }
});

test('erf agrees with its integral', () => {
  for (const x of [-3, -0.5, 0.2, 1, 2.4, 2.6, 4]) near(erf(x), (2 / Math.sqrt(Math.PI)) * simpson((u) => Math.exp(-u * u), 0, x, 2000), 1e-10, `erf ${x}`);
});

test('the packet in wave number agrees with a Fourier sum', () => {
  for (const s of [{ sigma: 0.1, k: 0 }, { sigma: 0.5, k: 5 }, { sigma: 2, k: 15 }]) {
    const g = gaussian(s);
    for (const u of [-1.5, 0, 0.7]) near(transformAt(s, s.k + u * g.dk), g.weight(s.k + u * g.dk), 1e-8, 'weight');
    const m = spectrumBySum(s);
    near(m.norm, 1, 1e-6, 'norm'); near(m.spread, g.dk, 1e-6, 'spread'); assert.ok(Math.abs(m.mean - s.k) < 1e-6);
  }
});

test('a free packet agrees with a Crank–Nicolson run, and no probability is lost', () => {
  for (const s of [{ sigma: 0.5, k: 5, mass: 1, t: 4 }, { sigma: 0.3, k: 0, mass: 1, t: 3 }, { sigma: 0.5, k: 3, mass: 2, t: 8 }]) {
    const a = spreading(s);
    const b = spreadingByGrid(s);
    assert.ok(b.lost < 1e-9, `lost ${b.lost}`);
    near(b.norm, 1, 1e-8, 'norm'); near(b.spread, a.width, 4e-3, 'width');
    assert.ok(Math.abs(b.mean - a.x) < 0.01 * a.width + 0.01 * Math.abs(a.x), `middle ${b.mean} ${a.x}`);
  }
});

test('the closed wave solves the Schrödinger equation', () => {
  const s = { sigma: 0.4, k: 4, mass: 1 };
  const at = (x, t) => spreading({ ...s, t }).wave(x);
  const [x, t, h, d] = [1.3, 2, 1e-3, 1e-4];
  const [a, b, c] = [at(x - h, t), at(x, t), at(x + h, t)];
  const [u, v] = [at(x, t - d), at(x, t + d)];
  // iħ ψ_t = −(ħ²/2m) ψ_xx: real and imaginary parts.
  near(-HBAR * (v[1] - u[1]) / (2 * d), -KE * (a[0] - 2 * b[0] + c[0]) / h ** 2, 1e-4, 'real part');
  near(HBAR * (v[0] - u[0]) / (2 * d), -KE * (a[1] - 2 * b[1] + c[1]) / h ** 2, 1e-4, 'imaginary part');
});

test('the matrix solver finds the box energies', () => {
  const { levels } = boundStates(() => 0, 0, 1, { n: 1200, count: 3, states: true });
  levels.forEach(({ E }, i) => near(E, KE * (Math.PI * (i + 1)) ** 2, 1e-5, `level ${i + 1}`));
});
