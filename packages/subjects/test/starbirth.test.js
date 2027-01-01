import assert from 'node:assert/strict';
import { test } from 'node:test';
import { above, aboveBySum, cloud, downBySteps, dust, fallBySteps, fallTime, jeans, jeansByEnergy, road, young } from '../src/physics/starbirth.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a / b - 1) < tol, `${what}: ${a} against ${b}`);

test('the least mass that falls in, by formula and by energy, and the time of the fall', () => {
  for (const n of [30, 1e4, 1e8]) for (const T of [10, 80]) near(jeans(n, T), jeansByEnergy(n, T), 1e-6, `${n} ${T}`);
  for (const n of [100, 1e6]) near(fallTime(n), fallBySteps(n), 1e-3, `fall ${n}`);
  assert.ok(cloud({ logN: 4.06, T: 10, logM: 1 }).falls, 'a Bok globule of 10 Suns falls in');
});
test('dust, by magnitudes and by slabs', () => {
  for (const nm of [450, 2200]) for (const AV of [1, 20]) assert.ok(dust({ nm, AV }).gap < 2e-3);
});
test('a young star shrinks, by formula and by paying step by step', () => {
  for (const M of [0.4, 1, 3]) { const w = road(M); near(w.down, downBySteps(M, w.corner), 2e-3, `down ${M}`); }
  assert.ok(road(3).total < road(1).total && road(1).total < road(0.4).total, 'heavy stars are quick');
  for (const logT of [5, 6.5, 9]) assert.ok(young({ logM: 0, logT }).gap < 2e-3);
  near(above(10), aboveBySum(10), 3e-3, 'stars above 10 Suns');
});
