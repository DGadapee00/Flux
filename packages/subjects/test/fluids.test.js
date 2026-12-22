import assert from 'node:assert/strict';
import test from 'node:test';
import { AIR_REAL, R134A, WATER, along, isobar, isochore, isotherm, phaseOf } from '../src/thermo/fluids.js';
import { region3 } from '../src/thermo/region3.js';
import { satT, waterTP } from '../src/thermo/index.js';

const close = (got, want, rel, what) => assert.ok(Math.abs(got - want) <= rel * Math.max(Math.abs(want), 1e-12), `${what}: ${got} is not ${want}`);
const simpson = (f, a, b, n = 400) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return (s * h) / 3; };

test('region 3 gives the release’s own check values (IAPWS R7-97, Table 33)', () => {
  for (const [T, rho, p, h, s] of [[650, 500, 25.5837018, 1863.43019, 4.05427273], [650, 200, 22.2930643, 2375.12401, 4.85438792], [750, 500, 78.3095639, 2258.68845, 4.46971906]]) {
    const r = region3(T, rho);
    close(r.p, p, 1e-8, 'p');
    close(r.h, h, 1e-8, 'h');
    close(r.s, s, 1e-8, 's');
  }
});

test('the whole-range water meets the library where both work', () => {
  for (const [T, p] of [[393.15, 5e5], [573.15, 3e6], [473.15, 1e5]]) {
    const a = WATER.tp(T, p);
    const b = waterTP(T, p);
    for (const k of ['v', 'u', 'h', 's']) close(a[k], b[k], 1e-12, k);
  }
  const s = WATER.sat(423.15);
  const t = satT(423.15);
  close(s.f.v, t.vf, 1e-12, 'vf');
  close(s.g.h, t.hg, 1e-12, 'hg');
});

// From CoolProp 8.1, an independent program for the same equation. h = 0 and s = 0 for saturated liquid at −40 °C.
test('R-134a saturation matches an independent program', () => {
  for (const [T, p, vf, vg, hf, hg, sg] of [
    [253.15, 132734.979, 0.0007362331, 0.1473948985, 25491.698, 238410.2158, 945.71194],
    [298.15, 665380.933, 0.0008286984, 0.0309119427, 86401.7309, 264189.9074, 920.61515],
    [343.15, 2116825.695, 0.0010037659, 0.0086526522, 156138.3512, 280505.7362, 899.99441],
    [373.15, 3972378.80, 0.0015356781, 0.0026808864, 225153.8711, 259539.1791, 815.31454],
  ]) {
    const s = R134A.sat(T);
    [[s.p, p], [s.f.v, vf], [s.g.v, vg], [s.f.h, hf], [s.g.h, hg], [s.g.s, sg]].forEach(([a, b], i) => close(a, b, 2e-7, `T ${T} #${i}`));
    close(R134A.tsat(s.p), T, 1e-9, 'tsat');
  }
});
test('R-134a gas and liquid match an independent program', () => {
  for (const [T, p, v, h, s, u] of [
    [303.15, 2e5, 0.1187373338, 278893.5807, 1059.52729, 255146.114],
    [333.15, 1e6, 0.0230678761, 293385.6899, 984.996259, 270317.8138],
    [423.15, 5e6, 0.0046532364, 349466.2547, 1033.900928, 326200.0725],
    [298.15, 1.2e6, 0.000826499218, 86421.4249, 322.892763, 85429.6258],
  ]) {
    const r = R134A.tp(T, p);
    [[r.v, v], [r.h, h], [r.s, s], [r.u, u]].forEach(([a, b], i) => close(a, b, 1e-7, `${T} ${p} #${i}`));
  }
});
test('air matches an independent program', () => {
  for (const [T, p, Z] of [[298.15, 20e6, 1.03049416], [298.15, 30e6, 1.10730661], [300, 1e5, 0.99969162], [250, 10e6, 0.94115797], [200, 10e6, 0.8134059], [600, 30e6, 1.13341674]]) close((p * AIR_REAL.tp(T, p).v) / (AIR_REAL.R * T), Z, 1e-7, `Z ${T} ${p}`);
});

for (const [name, fl, temps] of [['water', WATER, [300, 400, 500, 600, 640, 646]], ['R-134a', R134A, [240, 280, 320, 360, 373]]]) {
  test(`${name}: the boiling line obeys Clapeyron and equal areas`, () => {
    for (const T of temps) {
      const { p, f, g } = fl.sat(T);
      const d = 1e-3;
      close((fl.psat(T + d) - fl.psat(T - d)) / (2 * d), (g.h - f.h) / (T * (g.v - f.v)), 4e-3, `dp/dT at ${T}`);
      close(g.h - f.h, T * (g.s - f.s), 2e-3, `hfg at ${T}`);
      assert.ok(p > 0 && g.v > f.v);
    }
  });
  test(`${name}: heat is the area under the T–s path`, () => {
    const [T0, T1] = name === 'water' ? [293.15, 873.15] : [243.15, 400];
    for (const p of name === 'water' ? [1e5, 1e6, 1e7, 25e6, 35e6] : [1e5, 1e6, 3e6, 6e6]) {
      const path = isobar(fl, p, T0, T1, 700);
      let q = 0;
      for (let i = 1; i < path.length; i++) q += ((path[i].T + path[i - 1].T) / 2) * (path[i].s - path[i - 1].s);
      close(q, path.at(-1).q, 4e-4, `isobar ${p}`);
    }
    for (const v of name === 'water' ? [0.0012, 0.002, 1 / 322, 0.05, 1] : [0.001, 0.003, 0.05]) {
      const path = isochore(fl, v, T0, T1, { top: 5e7, n: 1200 });
      let q = 0;
      for (let i = 1; i < path.length; i++) q += ((path[i].T + path[i - 1].T) / 2) * (path[i].s - path[i - 1].s);
      close(q, path.at(-1).q, 3e-3, `tank ${v}`);
    }
  });
  test(`${name}: every way of asking for a state gives the same state`, () => {
    for (const T of [...temps, fl.Tc + 40]) for (const p of [2e4, 3e5, 2e6, 1.1 * fl.pc, 3 * fl.pc]) {
      const r = fl.tp(T, p);
      close(fl.tv(T, r.v).p, p, r.v < fl.vc ? 2e-4 : 1e-6, `tv ${T} ${p}`);
      const back = fl.ph(p, r.h);
      close(back.T, T, 1e-6, `ph ${T} ${p}`);
    }
    const { p, f, g } = fl.sat(temps[2]);
    close(fl.ph(p, f.h + 0.3 * (g.h - f.h)).x, 0.3, 1e-9, 'x from h');
    close(fl.tv(temps[2], f.v + 0.7 * (g.v - f.v)).x, 0.7, 1e-9, 'x from v');
  });
}
test('work and heat on an isotherm close the first law', () => {
  for (const [fl, T] of [[WATER, 473.15], [R134A, 313.15], [WATER, 700]]) {
    const path = isotherm(fl, T, 0.5 * fl.pc / 10, 2 * fl.pc, 900);
    let w = 0;
    for (let i = 1; i < path.length; i++) w += ((path[i].p + path[i - 1].p) / 2) * (path[i].v - path[i - 1].v);
    const [a, b] = [path[0], path.at(-1)];
    close(T * (b.s - a.s) - w, b.u - a.u, 4e-3, `T ${T}`);
  }
});
test('phases and paths', () => {
  assert.equal(phaseOf(WATER, WATER.tp(393.15, 5e5)), 'liquid');
  assert.equal(phaseOf(WATER, WATER.tv(393.15, 0.34)), 'mixture');
  assert.equal(phaseOf(WATER, WATER.tp(473.15, 1e5)), 'vapour');
  assert.equal(phaseOf(WATER, WATER.tp(700, 25e6)), 'supercritical');
  const path = isobar(WATER, 1e5, 293.15, 873.15);
  close(along(path, 'q', path[200].q).T, path[200].T, 1e-12, 'along');
  close(simpson((x) => x * x, 0, 3), 9, 1e-12, 'simpson');
});

// Argon from CoolProp 8.1 (Tegeler, Span and Wagner), T_c 150.687 K, p_c 4.863 MPa.
test('the generalized chart follows argon', async () => {
  const { chartZ, boilingPr } = await import('../src/thermo/lee-kesler.js');
  for (const [t, p, Z] of ARGON) close(chartZ(t, p), Z, 0.02, `Z ${t} ${p}`);
  close(boilingPr(0.8), 0.257097, 0.03, 'boiling');
  close(chartZ(1, 1, 'g'), 0.29, 0.08, 'critical');
});
const ARGON = [[0.85, 0.1, 0.94443], [0.85, 0.4, 0.06699], [0.85, 1.5, 0.23937], [0.85, 4, 0.59858], [0.85, 8, 1.12643], [1.05, 0.1, 0.97066], [1.05, 0.4, 0.87453], [1.05, 1.5, 0.30838], [1.05, 4, 0.58044], [1.05, 8, 1.02628], [1.2, 0.1, 0.98056], [1.2, 0.4, 0.91990], [1.2, 1.5, 0.66433], [1.2, 4, 0.61596], [1.2, 8, 0.99310], [1.6, 0.1, 0.99262], [1.6, 0.4, 0.97078], [1.6, 1.5, 0.89786], [1.6, 4, 0.83233], [1.6, 8, 1.00587], [2.2, 0.1, 0.99834], [2.2, 0.4, 0.99371], [2.2, 1.5, 0.98156], [2.2, 4, 0.98646], [2.2, 8, 1.08074]];

test('the standard atmosphere is hydrostatic', async () => {
  const { ISA, isaPressureAt, isaTemperature } = await import('../src/thermo/atmosphere.js');
  for (const z of [500, 1609.344, 3000, 8848]) close(isaPressureAt(z), ISA.p0 * Math.exp(-simpson((y) => 9.80665 / (ISA.R * isaTemperature(y)), 0, z)), 1e-9, `at ${z} m`);
});

test('a rigid tank leaves the dome exactly where the saturated volume equals its own', () => {
  for (const [fl, v, side] of [[WATER, 0.0015, 'f'], [WATER, 0.3396, 'g'], [R134A, 0.36e-3 / 0.34, 'f']]) {
    const list = isochore(fl, v, 293.15, fl === WATER ? 800 : 380, { top: 1e8 });
    const last = list.filter((r) => r.x !== undefined).at(-1);
    assert.equal(last.x, side === 'g' ? 1 : 0);
    assert.ok(Math.abs(fl.sat(last.T)[side].v / v - 1) < 1e-8, `${fl.id}: v = ${fl.sat(last.T)[side].v}, want ${v}`);
    for (let i = 1; i < list.length; i++) assert.ok(list[i].T > list[i - 1].T && list[i].u >= list[i - 1].u);
  }
});
