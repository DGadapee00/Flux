import assert from 'node:assert/strict';
import test from 'node:test';
import { CURVE, MASS, bindingOf, has, keyOf, neutronSeparation, nuclide, pretty, protonSeparation, qValue } from '../src/physics/nuclear-masses.js';
import { FIRST_DARK, ballFactor, radius, scatter, shellFactor } from '../src/physics/nuclear-nucleus.js';

const close = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} against ${b}`);

test('the masses reproduce measured decay and reaction energies', () => {
  // Energies in MeV, as commonly tabulated. Each joins two elements of the table.
  const known = [[['Ra-226'], ['Rn-222', 'He-4'], 4.871], [['Po-210'], ['Pb-206', 'He-4'], 5.407], [['Rn-222'], ['Po-218', 'He-4'], 5.59], [['Po-214'], ['Pb-210', 'He-4'], 7.833], [['Po-212'], ['Pb-208', 'He-4'], 8.954], [['Th-232'], ['Ra-228', 'He-4'], 4.082], [['U-238'], ['Th-234', 'He-4'], 4.27],
    [['Cs-137'], ['Ba-137'], 1.176], [['I-131'], ['Xe-131'], 0.971], [['Mo-99'], ['Tc-99'], 1.357], [['K-40'], ['Ar-40'], 1.504], [['Bi-210'], ['Po-210'], 1.161], [['C-14'], ['N-14'], 0.1565], [['Co-60'], ['Ni-60'], 2.823], [['H-2', 'H-3'], ['He-4', 'n-1'], 17.589], [['U-235', 'n-1'], ['Ba-141', 'Kr-92', 'n-1', 'n-1', 'n-1'], 173.3]];
  for (const [from, to, q] of known) close(qValue(from, to), q, 0.06, `${from} to ${to}`);
});

test('binding energies agree by atomic masses and by bare nuclei', () => {
  for (const k of CURVE) { const b = bindingOf(k); assert.ok(b.gap < 1e-5, k); assert.ok(b.per > 1 && b.per < 8.8, k); }
  const best = CURVE.map(bindingOf).sort((a, b) => b.per - a.per)[0];
  assert.equal(best.key, 'Ni-62');
  close(bindingOf('He-4').B, 28.296, 0.002, 'helium-4');
  for (const [e, list] of Object.entries(MASS)) for (const A of Object.keys(list)) if (e !== 'n') close(list[A], Number(A), 0.11, `${e}-${A}`);
});

test('a separation energy is a difference of masses and of bindings', () => {
  for (const k of ['O-16', 'Ca-41', 'Sn-120', 'Pb-208']) assert.ok(neutronSeparation(k).gap < 1e-9, k);
  close(neutronSeparation('H-2').S, 2.2246, 0.001, 'deuteron');
  close(protonSeparation('H-2'), 2.2246, 0.001, 'deuteron, by the proton');
  assert.equal(pretty(keyOf(82, 208)), '²⁰⁸Pb');
  assert.equal(nuclide('U-235').N, 143);
  assert.ok(!has('U-300'));
});

test('a ball of charge: the closed form, its shells and the dark ring', () => {
  for (let x = 0.2; x < 14; x += 0.37) close(ballFactor(x), shellFactor(x), 1e-7, `F(${x})`);
  close(Math.tan(FIRST_DARK), FIRST_DARK, 1e-9, 'tan x = x');
  const c = scatter({ A: 208, E: 250, angle: 30 });
  assert.ok(c.rateAt(c.dark) < 1e-12);
  close(radius(8), 2.4, 1e-12, 'A = 8');
});
