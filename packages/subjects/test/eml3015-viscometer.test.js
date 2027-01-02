import assert from 'node:assert/strict';
import test from 'node:test';
import { RHEOLOGY_FLUIDS, apparentViscosity, viscometerTorque } from '../src/mechanics/eml3015-viscometer.js';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-12, Math.abs(a), Math.abs(b)), `${msg}: ${a} vs ${b}`);

test('viscometerTorque matches shell integration and narrow-gap converges as gap shrinks', () => {
  const wide = viscometerTorque({ mu: 0.08, omega: 10, R1: 0.04, R2: 0.05, L: 0.12 });
  assert.ok(wide.gap < 1e-4, `expected small gap, got ${wide.gap}`);
  near(wide.torqueExact, wide.torqueIntegral, 1e-4, 'exact vs radial shell check');
  assert.ok(Math.abs(wide.torqueApprox - wide.torqueExact) / wide.torqueExact > 0.05, 'wide gap should differ from narrow-gap approx');

  const thin = viscometerTorque({ mu: 0.08, omega: 10, R1: 0.049, R2: 0.05, L: 0.12 });
  assert.ok(thin.gap < 1e-4);
  near(thin.torqueApprox, thin.torqueExact, 0.032, '2% gap ratio matches narrow-gap within 3.2%');
  const ultrathin = viscometerTorque({ mu: 0.08, omega: 10, R1: 0.0495, R2: 0.05, L: 0.12 });
  near(ultrathin.torqueApprox, ultrathin.torqueExact, 0.016, '1% gap ratio converges within 1.6%');
  assert.ok(thin.ReGap > 0 && Number.isFinite(thin.ReGap));
});

test('apparentViscosity handles Newtonian, shear-thinning, shear-thickening, and Bingham yield stress', () => {
  const nNewt = apparentViscosity({ ...RHEOLOGY_FLUIDS.water, gammaDot: 100 });
  assert.ok(nNewt.gap < 1e-4);
  near(nNewt.muApp, RHEOLOGY_FLUIDS.water.K, 1e-6, 'Newtonian muApp equals K');

  const thinLow = apparentViscosity({ ...RHEOLOGY_FLUIDS.paint, gammaDot: 10 });
  const thinHigh = apparentViscosity({ ...RHEOLOGY_FLUIDS.paint, gammaDot: 1000 });
  assert.ok(thinHigh.muApp < thinLow.muApp, 'shear-thinning viscosity decreases with shear rate');
  assert.ok(thinHigh.gap < 1e-4);

  const thickLow = apparentViscosity({ ...RHEOLOGY_FLUIDS.starch, gammaDot: 10 });
  const thickHigh = apparentViscosity({ ...RHEOLOGY_FLUIDS.starch, gammaDot: 1000 });
  assert.ok(thickHigh.muApp > thickLow.muApp, 'shear-thickening viscosity increases with shear rate');

  const rest = apparentViscosity({ ...RHEOLOGY_FLUIDS.toothpaste, gammaDot: 0 });
  assert.equal(rest.tau, RHEOLOGY_FLUIDS.toothpaste.tau0);
  assert.equal(rest.yielding, false);
  assert.ok(Number.isFinite(rest.tau));
});
