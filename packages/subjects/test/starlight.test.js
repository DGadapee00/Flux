import assert from 'node:assert/strict';
import test from 'node:test';
import { L_SUN, R_SUN, T_SUN, chromaticity, flux, luminosity, measureStar, peakNm, radius, starColor, starSize, starlight } from '../src/physics/starlight.js';

const near = (got, want, tol, what) => assert.ok(Math.abs(got - want) <= tol * Math.abs(want), `${what}: ${got}, expected ${want}`);

test('the nominal Sun is a 5772 K star of one radius', () => {
  near(T_SUN, 5772, 1e-4, 'T');
  near(starSize({ T: T_SUN, logL: 0 }).R, 1, 1e-12, 'R');
  near(4 * Math.PI * R_SUN ** 2 * flux(T_SUN), L_SUN, 1e-12, 'L');
});

test('both labs agree with their second method over the whole range', () => {
  for (let T = 2400; T <= 25000; T += 565) {
    assert.ok(starlight({ T }).gap < 1e-4, `color at ${T}: ${starlight({ T }).gap}`);
    for (const logL of [-4, 0, 6]) assert.ok(starSize({ T, logL }).gap < 1e-4, `size at ${T}`);
  }
});

test('radii match the ones OpenStax lists for the same temperature and luminosity', () => {
  for (const [name, T, L, R] of [['A0', 10000, 55, 2.5], ['F0', 7500, 5, 1.4], ['G0', 6000, 1.4, 1.1], ['K0', 5000, 0.35, 0.8], ['M0', 3500, 0.05, 0.6], ['40 Eri B', 17200, 0.01349, 0.01308]]) {
    near(radius(T, L), R, 0.08, name);
  }
});

/** Kim et al.'s cubic fit to the black-body locus, from en.wikipedia.org/wiki/Planckian_locus. */
function locus(T) {
  const k = 1000 / T;
  const x = T <= 4000 ? -0.2661239 * k ** 3 - 0.234358 * k ** 2 + 0.8776956 * k + 0.17991 : -3.0258469 * k ** 3 + 2.1070379 * k ** 2 + 0.2226347 * k + 0.24039;
  const y = T <= 4000 ? -0.9549476 * x ** 3 - 1.37418593 * x ** 2 + 2.09137015 * x - 0.16748867 : 3.081758 * x ** 3 - 5.8733867 * x ** 2 + 3.75112997 * x - 0.37001483;
  return [x, y];
}

test('the color lies on the published black-body locus', () => {
  for (const T of [2400, 3000, 3600, 4000, 5772, 8000, 10000, 15000, 25000]) {
    const [got, want] = [chromaticity(T), locus(T)];
    got.forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 0.006, `${T} K: ${got} against ${want}`));
  }
});

test('cool stars are orange, hot stars are blue, and none is green', () => {
  for (let T = 2400; T <= 25000; T += 100) {
    const [r, g, b] = starColor(T);
    assert.ok(!(g > r && g > b), `${T} K is ${r},${g},${b}`);
  }
  const [cool, hot] = [starColor(3600), starColor(25000)];
  assert.ok(cool[0] > cool[2] && hot[2] > hot[0]);
});

test('the whole chain gives back the star it was made from', () => {
  const [T, R, d] = [4200, 25, 6e17];
  const L = luminosity(T, R);
  const got = measureStar({ nm: peakNm(T), b: (L * L_SUN) / (4 * Math.PI * d * d), d });
  near(got.T, T, 1e-9, 'T'); near(got.L, L, 1e-9, 'L'); near(got.R, R, 1e-9, 'R');
});
