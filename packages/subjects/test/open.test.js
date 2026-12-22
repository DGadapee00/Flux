import assert from 'node:assert/strict';
import test from 'node:test';
import { fromC, gas, isentropicVdp, integrateVdp, waterP, waterTP, mixP, satP, throttleByJouleThomson } from '../src/thermo/index.js';
import { R134A, WATER } from '../src/thermo/fluids.js';
import { areaRatio } from '../src/thermo/isentropic.js';
import { integrate } from '../src/math/ode.js';
import { AIR_FLOW, coldGas, devicePath, exchange, isenthalp, mostHeat, passage, places, STREAM, transit } from '../src/thermo/open.js';

const AIR = gas('air');
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-12, Math.abs(b)), `${what}: ${a} against ${b}`);

test('below the fitted range a gas keeps its last heat capacity, and nothing jumps', () => {
  const g = coldGas(AIR);
  near(g.h(150), AIR.h(200) - AIR.cp(200) * 50, 1e-12, 'h');
  near(g.s0(150), AIR.s0(200) + AIR.cp(200) * Math.log(150 / 200), 1e-12, 's0');
  assert.equal(g.h(300), AIR.h(300));
  near(g.gamma(120), AIR.gamma(200), 1e-12, 'gamma');
});

test('a passage gains the speed that ∫v dp gives it, for air and for steam that turns wet', () => {
  const air = passage({ fluid: 'air', T1: 400, p1: 600e3, V1: 30 });
  for (const p2 of [500e3, 317e3, 100e3]) near(air.at(p2).V ** 2 - 900, -2 * isentropicVdp(AIR, { T1: 400, p1: 600e3, p2 }), 1e-7, `air at ${p2}`);
  const one = waterTP(fromC(300), 2e6);
  const steam = passage({ fluid: 'steam', T1: fromC(300), p1: 2e6, V1: 40 });
  const edge = 5.8e5; // near where it turns wet
  for (const p2 of [edge, 100e3]) {
    const work = integrateVdp((p) => waterP(p, 's', one.s).v, 2e6, p2, 4000);
    near(steam.at(p2).V ** 2 - 1600, -2 * work, 3e-6, `steam at ${p2}`);
  }
  assert.ok(steam.at(100e3).x < 1);
});

test('the narrowest place is where the stream reaches the speed of sound', () => {
  for (const spec of [{ fluid: 'air', T1: 400, p1: 600e3, V1: 30 }, { fluid: 'steam', T1: fromC(400), p1: 2e6, V1: 40 }]) {
    const run = passage(spec);
    near(run.throat.M, 1, 2e-4, `${spec.fluid} at its throat`);
    near(run.throat.p / spec.p1, spec.fluid === 'air' ? 0.529 : 0.546, 0.01, 'pressure ratio');
  }
  // The perfect-gas area law, close to 400 K where k hardly changes.
  const run = passage({ fluid: 'air', T1: 400, p1: 600e3, V1: 200 });
  near(1 / run.throat.area, areaRatio(200 / Math.sqrt(1.395 * AIR.R * 400), 1.395), 2e-3, 'area ratio');
});

test('a diffuser has no throat, and its pressure stops where the stream does', () => {
  const run = passage({ fluid: 'air', T1: 300, p1: 100e3, V1: 250 });
  near(run.rest, 100e3 * (1 + (0.2 * 250 ** 2) / (1.4 * AIR.R * 300)) ** 3.5, 2e-3, 'stagnation pressure');
  assert.ok(run.at(run.rest * 1.001) === null);
  assert.ok(run.at(125e3).area > 1);
});

test('the place along a passage grows with speed, and is its own inverse', () => {
  const p = places(30);
  assert.equal(p.x(30), 0);
  for (const V of [31, 120, 340, 700, 20, 5]) near(p.V(p.x(V), V < 30), V, 1e-9, `V = ${V}`);
  assert.ok(p.x(400) > p.x(300) && p.x(20) > 0);
});

test('a device path starts and ends at its two states, and entropy never falls on the way', () => {
  const one = { ...waterTP(fromC(400), 3e6), p: 3e6 };
  const path = devicePath(WATER, one, { p: 10e3, h: mixP(10e3, 0.9).h });
  near(path.at(-1).h, mixP(10e3, 0.9).h, 1e-9, 'h at the exit');
  near(path.at(-1).T, satP(10e3).T, 1e-6, 'T at the exit');
  near(path[0].T, fromC(400), 1e-6, 'T at the inlet');
  path.forEach((r, i) => i && assert.ok(r.s >= path[i - 1].s - 0.05 && r.h <= path[i - 1].h, `step ${i}`));
  const air = devicePath(AIR_FLOW, { p: 100e3, h: AIR.h(300) }, { p: 500e3, h: AIR.h(520) });
  near(air.at(-1).T, 520, 1e-9, 'air at the exit');
  // The same small-step efficiency all the way: T grows as a power of p, nearly.
  const n = (a, b) => Math.log(b.T / a.T) / Math.log(b.p / a.p);
  near(n(air[0], air[10]), n(air.at(-11), air.at(-1)), 0.05, 'exponent');
});

test('a walk along one enthalpy ends where the Joule–Thomson slope takes it', () => {
  const one = WATER.tp(fromC(300), 2e6);
  const walk = isenthalp(WATER, one.h, 2e6, 100e3);
  near(walk.at(-1).T, throttleByJouleThomson(fromC(300), 2e6, 100e3), 1e-6, 'steam');
  const liquid = R134A.sat(fromC(40)).f;
  const valve = isenthalp(R134A, liquid.h, R134A.psat(fromC(40)), R134A.psat(fromC(-20)));
  const { f, g } = R134A.sat(fromC(-20));
  near(valve.at(-1).x, (liquid.h - f.h) / (g.h - f.h), 1e-6, 'share boiled in the valve');
  near(valve.at(-1).T, fromC(-20), 1e-6, 'temperature after the valve');
});

test('two streams pass the same heat, and a stepped integration finds the same ends', () => {
  const water = STREAM.water(300e3);
  const hot = { m: 1, h1: water.h(fromC(90)), of: water };
  const cold = { m: 1.5, h1: water.h(fromC(15)), of: water };
  const Q = hot.h1 - water.h(fromC(50));
  const run = exchange({ hot, cold, Q });
  near(run.hot(Q), fromC(50), 1e-9, 'hot leaves');
  near(run.cold(Q), fromC(15), 1e-9, 'cold enters at the far end');
  const end = integrate((_, T) => 1 / (1.5 * water.cp(T)), 0, fromC(15), Q, 400).end;
  near(run.cold(0), end, 1e-8, 'cold leaves');
  near(run.gap.dT, Math.min(90 - (end - 273.15), 35), 1e-6, 'closest approach');
});

test('a condensing stream holds its temperature, and mixing ends at one', () => {
  const steam = STREAM.water(10e3);
  const river = STREAM.water(200e3);
  const Q = 2 * (mixP(10e3, 0.9).h - satP(10e3).hf);
  const run = exchange({ hot: { m: 2, h1: mixP(10e3, 0.9).h, of: steam }, cold: { m: 103, h1: river.h(fromC(15)), of: river }, Q });
  near(run.hot(0.1 * Q), run.hot(0.9 * Q), 1e-9, 'flat');
  assert.ok(run.gap.dT > 15 && run.gap.dT < 35);
  const a = { m: 1, h1: river.h(fromC(60)), of: river };
  const b = { m: 2, h1: river.h(fromC(15)), of: river };
  const h3 = (a.h1 + 2 * b.h1) / 3;
  const mix = exchange({ hot: a, cold: b, Q: a.h1 - h3, parallel: true });
  near(mix.hot(a.h1 - h3), mix.cold(a.h1 - h3), 1e-9, 'one temperature');
  near(mix.hot(a.h1 - h3), fromC(29.99), 2e-5, 'the mixed temperature');
});

test('a marker crosses a passage in the time the speeds along it give', () => {
  // V = 1 + u, so the time to u is ln(1 + u).
  const trip = transit((u) => 1 + u, 400);
  near(trip.time, Math.log(2), 1e-5, 'whole trip');
  near(trip.at(Math.log(1.5)), 0.5, 1e-4, 'half way');
  assert.equal(trip.at(99), 1);
});

test('the most heat two streams can pass is where their lines first touch', () => {
  const water = STREAM.water(300e3);
  const air = STREAM.air();
  const hot = { m: 1, h1: water.h(fromC(90)), of: water };
  // Air has the smaller m c_p, so it is the one that reaches the other's inlet temperature.
  const cold = { m: 1.5, h1: air.h(fromC(25)), of: air };
  const most = mostHeat({ hot, cold });
  near(most, 1.5 * (AIR.h(fromC(90)) - AIR.h(fromC(25))), 1e-6, 'air is the limit');
  assert.ok(Math.abs(exchange({ hot, cold, Q: most }).gap.dT) < 1e-3);
  // Side by side they can only meet in the middle, so less heat passes.
  assert.ok(mostHeat({ hot, cold, parallel: true }) < 0.8 * most);
});

test('water just below its boiling point reads as hot liquid, at every pressure', () => {
  for (let p = 5e3; p <= 6e5; p += 5e3) {
    const { hf, T } = satP(p);
    const water = STREAM.water(p);
    for (const below of [1e-9, 1e-6, 1e-3, 1, 100]) near(water.T(hf - below), T - below / 4200, 2e-4, `${p} Pa, ${below} J/kg below`);
  }
});
