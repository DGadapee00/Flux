import assert from 'node:assert/strict';
import test from 'node:test';
import { MANO_LIQUIDS, manometerBalance, multiFluidColumn } from '../src/mechanics/eml3015-manometer.js';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-12, Math.abs(a), Math.abs(b)), `${msg}: ${a} vs ${b}`);

test('manometerBalance matches slice integration for vertical, inclined, and negative gauge pressures', () => {
  const vert = manometerBalance({ pGauge: 15000, rho1: MANO_LIQUIDS.water.rho, h1: 0.25, rho2: MANO_LIQUIDS.mercury.rho, thetaDeg: 90 });
  assert.ok(vert.gap < 1e-6);
  near(vert.h2, (15000 + 998 * 9.81 * 0.25) / (13534 * 9.81), 1e-6, 'U-tube mercury height');
  near(vert.L2, vert.h2, 1e-6, 'vertical L2 equals h2');

  const inc = manometerBalance({ pGauge: 800, rho1: MANO_LIQUIDS.air.rho, h1: 0.1, rho2: MANO_LIQUIDS.oil.rho, thetaDeg: 30 });
  assert.ok(inc.gap < 1e-6);
  near(inc.L2, inc.h2 * 2, 1e-6, '30 degree inclined tube doubles reading length');

  const neg = manometerBalance({ pGauge: -5000, rho1: MANO_LIQUIDS.water.rho, h1: 0.2, rho2: MANO_LIQUIDS.mercury.rho, thetaDeg: 90 });
  assert.ok(neg.h2 < 0, 'negative tank pressure pulls gauge fluid down');
  assert.ok(neg.gap < 1e-6);
});

test('multiFluidColumn agrees with numerical slice integration across stacked layers', () => {
  const res = multiFluidColumn(
    [
      { rho: MANO_LIQUIDS.oil.rho, h: 1.5, name: 'oil' },
      { rho: MANO_LIQUIDS.water.rho, h: 2.0, name: 'water' },
      { rho: MANO_LIQUIDS.mercury.rho, h: 0.4, name: 'mercury' },
    ],
    101325,
  );
  assert.ok(res.gap < 1e-6);
  assert.equal(res.profile.length, 4);
  assert.ok(res.pBottom > res.profile[2].p);
});
