import test from 'node:test';
import assert from 'node:assert/strict';
import { P_CRIT, T_13, T_CRIT, V_CRIT, along, atTP, atTv, isobar, isochore, phase, psat, region3, sat } from './physics.js';
import { pB23, region1Raw, region2Raw } from '@flux/subjects/thermo/if97.js';

const near = (a, b, rel, why = '') => assert.ok(Math.abs(a - b) <= rel * Math.max(1e-9, Math.abs(b)), `${why} ${a} against ${b}`);

test('region 3 reproduces the check values printed in IAPWS R7-97, Table 33', () => {
  for (const [T, rho, p, h, u, s] of [
    [650, 500, 25.5837018, 1863.43019, 1812.26279, 4.05427273],
    [650, 200, 22.2930643, 2375.12401, 2263.65868, 4.85438792],
    [750, 500, 78.3095639, 2258.68845, 2102.06932, 4.46971906],
  ]) {
    const r = region3(T, rho);
    near(r.p, p, 1e-8);
    near(r.h, h, 1e-8);
    near(r.u, u, 1e-8);
    near(r.s, s, 1e-8);
  }
});

test('region 3 meets regions 1 and 2 at 350 °C and along the B23 line', () => {
  for (const p of [20, 30, 50]) near(region3(T_13, 1 / region1Raw(T_13, p).v).p, p, 2e-3, 'region 1');
  for (const T of [640, 680, 720]) near(1 / atTv(T, region2Raw(T, pB23(T)).v * 0.9999).v, 1 / region2Raw(T, pB23(T)).v, 2e-3, 'B23');
  near(sat(T_13 + 0.01).f.v, sat(T_13).f.v, 3e-3, 'liquid');
  near(sat(T_13 + 0.01).g.v, sat(T_13).g.v, 3e-3, 'vapour');
  near(region3(T_CRIT, 322).p, P_CRIT, 1e-5, 'critical point');
});

test('boiling near the critical point obeys equal areas and the Clapeyron slope', () => {
  for (const T of [630, 638, 644]) {
    const { p, f, g } = sat(T);
    const n = 4000;
    let area = 0;
    for (let i = 0; i < n; i++) area += (region3(T, 1 / (f.v + ((i + 0.5) / n) * (g.v - f.v))).p * (g.v - f.v)) / n;
    near(area, p * (g.v - f.v), 1e-3, `areas at ${T}`);
    const slope = (psat(T + 0.01) - psat(T - 0.01)) / 0.02;
    near(((g.h - f.h) / (T * (g.v - f.v))) / 1000, slope, 1e-2, `slope at ${T}`);
  }
});

test('the heat along every path is the area under T against s', () => {
  const paths = [0.02, 0.101325, 1, 10, 16, 20, 25, 40].map((p) => [`${p} MPa`, isobar(p, 293.15, 873.15)]);
  for (const fill of [0.01, 0.05, 0.2, 0.32, 0.4, 0.6, 0.9]) paths.push([`tank ${fill}`, isochore(0.0010018 / fill, 293.15, 873.15)]);
  for (const [name, path] of paths) {
    assert.ok(path.length > 20, name);
    let q = 0;
    for (let i = 1; i < path.length; i++) q += ((path[i].T + path[i - 1].T) / 2) * (path[i].s - path[i - 1].s);
    near(q, path.at(-1).q, 3e-3, name);
    for (let i = 1; i < path.length; i++) assert.ok(path[i].q > path[i - 1].q, `${name}: the heat rises at ${i}`);
  }
});

test('the same state comes back from T and v', () => {
  for (const p of [0.05, 5, 21, 30]) for (const r of isobar(p, 300, 870, 12)) {
    if (phase(r) === 'liquid' && r.T < 330) continue; // cold water barely changes volume, so v does not fix p
    near(atTv(r.T, r.v).h, r.h, 2e-3, `${p} MPa, ${r.T} K`);
  }
});

test('a tank over a third full of cold water fills with liquid, and a tank under it dries out', () => {
  const end = (fill) => {
    const v = 0.0010018 / fill;
    const path = isochore(v, 293.15, 873.15);
    const i = path.findIndex((r, k) => k > 0 && path[k - 1].x !== undefined && r.x === undefined);
    return path[i - 1].x;
  };
  assert.ok(end(0.2) > 0.9);
  assert.ok(end(0.5) < 0.1);
  near(0.0010018 / V_CRIT, 0.3226, 1e-3);
});

test('a state between two computed ones keeps its quality', () => {
  const path = isobar(0.101325, 293.15, 773.15);
  const boil = path.filter((r) => r.x !== undefined);
  const mid = along(path, (boil[0].q + boil.at(-1).q) / 2);
  near(mid.x, 0.5, 1e-9);
  assert.equal(phase(atTP(300, 0.1)), 'liquid');
  assert.equal(phase(atTP(700, 25)), 'supercritical');
  assert.equal(phase(atTP(700, 1)), 'vapour');
});
