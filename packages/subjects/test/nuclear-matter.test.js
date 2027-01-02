import assert from 'node:assert/strict';
import test from 'node:test';
import { SHIELDS, beam, compton, comptonMu, depthDose, energyFor, massMu, rangeOf, track } from '../src/physics/nuclear-matter.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${what}: ${a} against ${b}`);

test('ranges agree in energy and in speed, and invert', () => {
  for (const q of [{ E: 70 }, { E: 230 }, { what: 'alpha', mat: 'air', E: 5.486 }, { mat: 'aluminum', E: 10 }, { what: 'alpha', mat: 'silicon', E: 8 }]) { const t = track(q); assert.ok(t.gap < 1e-6, JSON.stringify(q)); near(energyFor({ ...q, R: t.R }), q.E, 1e-6, 'inverse'); }
  // A proton of 150 MeV goes 15.8 cm in water. The rule in the notes is a fit to these ranges.
  near(rangeOf({ E: 150 }), 15.77, 0.005, 'therapy beam');
  for (let E = 70; E <= 230; E += 20) near(0.00235 * E ** 1.757, rangeOf({ E }), 0.01, `rule at ${E}`);
});

test('the dose curve holds all of the beam’s energy', () => {
  const n = 400;
  const pts = depthDose({ what: 'proton', mat: 'water', E: 150, deep: 20, n });
  near(pts.reduce((s, [, d]) => s + (d * 20) / n, 0), 150, 0.01, 'energy');
});

test('Compton’s rule agrees with energy and momentum', () => {
  for (const E of [10, 140.5, 511, 662, 3000]) for (const angle of [1, 45, 90, 180]) assert.ok(compton({ E, angle }).gap < 1e-9, `${E} ${angle}`);
  near(compton({ E: 510.99895, angle: 90 }).Eout, 255.499, 1e-4, 'half');
});

test('attenuation: layers agree with the exponential, and light materials with the Klein–Nishina formula', () => {
  for (const mat of Object.keys(SHIELDS)) for (const [E, x] of [[60, 0.01], [662, 3], [1250, 30]]) assert.ok(beam({ mat, E, x }).gap < 1e-4 || beam({ mat, E, x }).layers > 20, `${mat} ${E}`);
  // Between 0.5 and 1.5 MeV, nearly every photon lost in light matter has bounced off an electron.
  for (const [mat, tol] of [['water', 0.006], ['aluminum', 0.01], ['concrete', 0.025], ['iron', 0.045]]) for (const E of [500, 662, 1000, 1500]) near(massMu(mat, E), comptonMu(mat, E), tol, `${mat} ${E}`);
});
