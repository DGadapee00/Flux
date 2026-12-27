/** Steel cooled from red heat (src/matsci/steel.js): known limits, short isothermal steps, and the drawn section counted. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { A1, COLD, CRITICAL, MS, NOSE, createSteelSection, endOf, firstTime, sheared, steelAt, steppedSteel, temperatureOn, timeTo } from '../src/matsci/steel.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} is not ${b}`);
const PATHS = {
  quench: { cool: 1.5, hold: COLD, wait: 0 },
  slow: { cool: 700, hold: COLD, wait: 0 },
  'near miss': { cool: 8, hold: COLD, wait: 0 },
  pearlite: { cool: 0.3, hold: 650, wait: 60 },
  'half pearlite': { cool: 0.3, hold: 650, wait: 10 },
  bainite: { cool: 0.8, hold: 320, wait: 600 },
  'half bainite': { cool: 0.8, hold: 320, wait: 60 },
  'below the start of martensite': { cool: 1, hold: 150, wait: 1000 },
  'barely cooled': { cool: 1, hold: 720, wait: 5 },
};

test('the nose is the shortest wait, 1 s at 550 °C', () => {
  near(firstTime(NOSE), 1, 1e-9, 'first 1% at the nose');
  for (let T = MS; T < A1; T += 1) assert.ok(firstTime(T) >= 1 - 1e-9, `${T} °C`);
  near(timeTo(NOSE, 0.99) / timeTo(NOSE, 0.01), 7.71, 0.01, 'from the first 1% to the last');
});

test('about a tenth of the austenite is left after a quench to room temperature', () => {
  near(1 - sheared(COLD), 0.099, 0.001, 'left at 20 °C');
  const c = steelAt(PATHS.quench, 1.5);
  assert.ok(c.pearlite + c.bainite < 0.01);
  near(c.martensite, 0.9, 0.01, 'martensite');
});

test('steady cooling at the critical rate changes 1%', () => {
  const p = { cool: (A1 - COLD) / CRITICAL, hold: COLD, wait: 0 };
  const c = steelAt(p, p.cool);
  near(c.pearlite + c.bainite, 0.01, 1e-9, 'changed');
});

for (const [name, p] of Object.entries(PATHS)) {
  test(`${name}: shares add to one, and many short steps give the same`, () => {
    for (const f of [0.05, 0.3, 0.6, 0.9, 1]) {
      const t = endOf(p) * f;
      const c = steelAt(p, t);
      near(c.austenite + c.pearlite + c.bainite + c.martensite, 1, 1e-12, `at ${t} s`);
      const s = steppedSteel(p, t);
      for (const k of ['austenite', 'pearlite', 'bainite', 'martensite']) near(s[k], c[k], 5e-4, `${k} at ${t} s`);
    }
    near(temperatureOn(p, endOf(p)), COLD, 1e-9, 'ends cold');
  });
}

test('the drawn section holds each part in its computed share', () => {
  const section = createSteelSection(180, 66);
  for (const p of Object.values(PATHS)) for (const f of [0.02, 0.3, 0.7, 1]) {
    const c = steelAt(p, endOf(p) * f);
    const count = [0, 0, 0, 0];
    for (const k of section.draw(c)) count[k]++;
    [c.austenite, c.pearlite, c.bainite, c.martensite].forEach((want, i) => near(count[i] / section.phase.length, want, 0.01, `part ${i}`));
  }
});
