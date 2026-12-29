import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gas } from '../src/thermo/index.js';
import { coldGas } from '../src/thermo/open.js';
import { tankRun } from '../src/thermo/tank.js';

const AIR = coldGas(gas('air'));
const T20 = 293.15;
const base = { g: AIR, V: 0.2, p0: 0, T0: T20, line: { p: 500e3, T: T20 }, flow: 0.05, UA: 0, Tw: T20, after: 0 };
const near = (a, b, rel, what) => assert.ok(Math.abs(a - b) <= rel * Math.abs(b), `${what}: ${a} against ${b}`);

test('an empty insulated tank ends where u equals the h of the line', () => {
  const run = tankRun(base);
  const end = run.at(run.shut);
  near(AIR.u(end.T), AIR.h(T20), 1e-7, 'u₂ = h');
  near(end.p, 500e3, 1e-9, 'pressure');
  near(end.m, (500e3 * 0.2) / (AIR.R * end.T), 1e-9, 'mass');
  near(run.shut, end.m / 0.05, 1e-9, 'time');
  // The temperature is the same from the first gram on, and a tank with nothing in it still reads as a number.
  for (const t of [0, 1e-6, run.shut / 2]) near(run.at(t).T, end.T, 1e-7, `T at ${t}`);
  assert.equal(run.at(0).m, 0);
});

test('air already in the tank keeps it cooler', () => {
  const run = tankRun({ ...base, p0: 100e3 });
  const [a, b] = [run.at(0), run.at(run.shut)];
  near(b.m * AIR.u(b.T) - a.m * AIR.u(a.T), (b.m - a.m) * AIR.h(T20), 1e-7, 'energy');
  assert.ok(b.T < tankRun(base).at(1e9).T && b.T > T20);
});

test('the air that stays in a venting tank follows its isentrope', () => {
  const run = tankRun({ ...base, p0: 600e3, line: null, to: 150e3 });
  const end = run.at(run.shut);
  near(end.p, 150e3, 1e-8, 'pressure');
  near(AIR.s0(end.T) - AIR.s0(T20), AIR.R * Math.log(150 / 600), 1e-6, 's° change');
});

test('it can go colder than the fitted range', () => {
  const run = tankRun({ ...base, p0: 800e3, line: null, to: 101e3 });
  const T = run.at(run.shut).T;
  assert.ok(T > 150 && T < 170, String(T));
});

test('with heat leaking, the energy still adds up, and the shut tank settles at the wall', () => {
  for (const more of [{}, { p0: 200e3 }, { p0: 600e3, line: null, to: 150e3 }]) {
    const run = tankRun({ ...base, UA: 3, after: 3000, ...more });
    const [a, b, c] = [run.at(0), run.at(run.shut), run.at(run.end)];
    near(run.end, run.shut + 3000, 1e-12, 'end');
    const stored = (s) => s.m * AIR.u(s.T);
    near(stored(b) + b.lost - (a.m ? stored(a) : 0), b.brought, 1e-6, 'filling');
    near(c.m, b.m, 1e-12, 'mass after it shuts');
    near(stored(c) - stored(b), b.lost - c.lost, 1e-6, 'cooling');
    near(c.T, T20, 1e-4, 'wall');
  }
});

test('a tank already at its pressure has nothing to do', () => {
  for (const more of [{ p0: 500e3 }, { p0: 700e3 }, { p0: 100e3, line: null, to: 150e3 }]) {
    const run = tankRun({ ...base, ...more });
    assert.equal(run.shut, 0);
    near(run.at(5).T, T20, 1e-12, 'T');
    near(run.at(5).p, more.p0, 1e-12, 'p');
  }
});
