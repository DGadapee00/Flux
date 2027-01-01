import assert from 'node:assert/strict';
import test from 'node:test';
import { burnCNO, burnPP, crossing, furnaces, laneEmden, layer, layers, lift, middle, mu, steepness, steepnessBySlab } from '../src/physics/starcore.js';

const near = (got, want, tol, what) => assert.ok(Math.abs(got - want) <= tol * Math.abs(want), `${what}: ${got}, expected ${want}`);

test('the ball in balance matches the known edges and a weight-by-weight sum', () => {
  near(laneEmden(1).edge, Math.PI, 1e-4, 'n = 1 ends at π');
  near(laneEmden(1.5).edge, 3.65375, 1e-4, 'n = 1.5');
  near(laneEmden(3).edge, 6.89685, 1e-4, 'n = 3');
  for (const n of [1.5, 2, 2.5, 3, 3.25]) for (const x of [0, 0.1, 0.25, 0.6, 0.95]) for (const logM of [-0.7, 0, 1]) assert.ok(layers({ logM, logR: logM * 0.8, n, x }).gap < 0.004, `${n} ${x} ${layers({ logM, logR: 0, n, x }).gap}`);
  const sun = middle({ M: 1, R: 1, n: 3 });
  near(sun.rho / sun.mean, 54.18, 1e-3, 'the middle of an n = 3 ball');
  assert.ok(sun.T > 1.1e7 && sun.T < 1.3e7);
  near(layer({ M: 1, R: 1, n: 3, x: 1 }).inside, 1, 1e-9, 'all of it');
  near(mu(1, 0), 0.5, 1e-9, 'hydrogen');
  near(mu(0, 1), 4 / 3, 1e-9, 'helium');
});
test('fusion answers to heat as the collisions say', () => {
  for (let T = 4; T <= 40; T += 1) assert.ok(furnaces({ T }).gap < 0.01, `${T}: ${furnaces({ T }).gap}`);
  near(furnaces({ T: 15 }).powerPP, 4, 0.05, 'pp near T⁴');
  assert.ok(furnaces({ T: 20 }).powerCNO > 15 && furnaces({ T: 20 }).powerCNO < 19);
  assert.ok(crossing() > 16 && crossing() < 20);
  assert.ok(burnPP(15.7, 1.5e5, 0.34) > 5e-4);
});
test('the front numbers follow from the strength of the slowest step', () => {
  const [k, u, q2, hbar, c, keV] = [1.380649e-23, 1.66054e-27, 1.602177e-19 ** 2 / (4 * Math.PI * 8.8541878e-12), 1.0545718e-34, 2.998e8, 1.602177e-16];
  const meet = (A1, A2, Z, S, T) => { // ⟨σv⟩ in m³/s
    const m = (u * A1 * A2) / (A1 + A2); const kT = k * T; const EG = ((Math.PI * Z * q2) / (hbar * c)) ** 2 * 2 * m * c * c; const E0 = Math.cbrt((EG * kT * kT) / 4); const n = 4000; const h = (E0 * 5) / n; let s = 0;
    for (let i = 1; i <= n; i++) s += Math.exp(-(i * h) / kT - Math.sqrt(EG / (i * h)));
    return Math.sqrt(8 / (Math.PI * m)) * kT ** -1.5 * S * keV * 1e-28 * s * h;
  };
  const mH = 1.6735e-27; const MeV = 1.602177e-13;
  near(burnPP(15, 1, 1), (meet(1.0073, 1.0073, 1, 4.01e-22, 1.5e7) * 13.1 * MeV) / (2 * mH * mH), 0.01, 'protons alone');
  near(burnCNO(15, 1, 1, 1), (meet(1.0073, 14.003, 7, 1.66, 1.5e7) * 25 * MeV) / (14 * mH * mH), 0.01, 'with carbon');
});
test('light in a slab and a lifted blob agree with the closed forms', () => {
  const sun = { kappa: 2, L: 1, P: 5.8e12, m: 0.976, T: 2.2e6 };
  near(steepness(sun), steepnessBySlab(sun), 1e-9, 'steepness');
  assert.ok(steepness(sun) > 0.35 && steepness(sun) < 0.45);
  for (const grad of [0.05, 0.2, 0.4, 0.8]) for (const h of [0.1, 0.5, 1]) assert.ok(lift({ T: 1e6, grad, h }).gap < 1e-4);
});
