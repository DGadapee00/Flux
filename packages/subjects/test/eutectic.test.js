/** Lead and tin (src/matsci/eutectic.js): known points, a mass balance over small steps, and the drawn section counted. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ALPHA, BETA, EUTECTIC, HOLD, LIQUID, cooledTo, createSection, eutecticState, marchedLiquid, startOfFreezing, temperatureAt } from '../src/matsci/eutectic.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} is not ${b}`);
const at = (w0, T, done = T < EUTECTIC.T ? 1 : 0) => eutecticState({ w0, T, done });

test('known points of the diagram', () => {
  near(startOfFreezing(61.9), 183, 1e-9, 'the eutectic alloy freezes at 183 °C');
  near(startOfFreezing(0), 327.46, 1e-9, 'lead melts');
  near(startOfFreezing(100), 231.93, 1e-9, 'tin melts');
  const c = at(40, 183.0001);
  near(c.W[LIQUID], (40 - 19) / (61.9 - 19), 1e-4, 'the lever rule at 183 °C');
});

test('shares add to one and carry the alloy’s tin', () => {
  for (let w0 = 0; w0 <= 100; w0 += 2.5) for (let T = 160; T <= 335; T += 2.5) {
    const c = at(w0, T);
    near(c.W[0] + c.W[1] + c.W[2], 1, 1e-12, `${w0}% at ${T}`);
    near(c.W.reduce((sum, W, i) => sum + W * c.w[i], 0), w0, 1e-9, `tin in ${w0}% at ${T}`);
    assert.ok(c.W.every((W) => W >= -1e-12 && W <= 1 + 1e-12), `${w0}% at ${T}: ${c.W}`);
  }
});

test('the lever rule matches a mass balance taken in small steps of cooling', () => {
  for (const w0 of [5, 15, 25, 40, 55, 61.9, 70, 85, 96, 99]) for (const T of [300, 250, 220, 200, 185]) near(marchedLiquid(w0, T), at(w0, T).W[LIQUID], 2e-4, `${w0}% at ${T}`);
});

test('stripes: all of the eutectic alloy, none of an alloy that freezes before 183 °C', () => {
  near(at(61.9, 180).stripes, 1, 1e-9, 'the eutectic alloy');
  for (const w0 of [0, 10, 19, 97, 100]) near(at(w0, 180).stripes, 0, 1e-12, `${w0}% tin`);
  const c = at(40, 180);
  near(c.stripes, 21 / 42.9, 1e-9, 'the last liquid becomes the stripes');
  near(c.first + c.stripes, 1, 1e-12, 'grains and stripes make the alloy');
  assert.equal(c.firstPhase, ALPHA);
  assert.equal(at(80, 180).firstPhase, BETA);
});

test('the clock holds at 183 °C while the last liquid freezes, and only then', () => {
  assert.deepEqual(temperatureAt(40, cooledTo(40, 250)), { T: 250, done: 0 });
  const mid = temperatureAt(40, cooledTo(40, 183) + HOLD / 2);
  assert.deepEqual([mid.T, mid.done], [183, 0.5]);
  assert.equal(temperatureAt(40, cooledTo(40, 170)).T, 170);
  assert.equal(temperatureAt(40, cooledTo(40, 170)).done, 1);
  near(temperatureAt(10, cooledTo(10, 183) + 5).T, 178, 1e-9, 'an alloy with no liquid left does not wait');
});

test('the drawn section holds each phase in its computed share', () => {
  const section = createSection(180, 66);
  for (const w0 of [0, 10, 30, 40, 55, 61.9, 80, 95, 100]) for (const [T, done] of [[320, 0], [230, 0], [200, 0], [183, 0], [183, 0.5], [170, 1]]) {
    const c = eutecticState({ w0, T, done });
    const count = [0, 0, 0];
    for (const p of section.draw(c)) count[p]++;
    // Part-frozen stripes are cut where the front stands, so there the count is a little looser.
    const tol = done > 0 && done < 1 ? 0.03 : 0.01;
    count.forEach((n, i) => near(n / (180 * 66), c.W[i], tol, `${w0}% at ${T}, phase ${i}`));
  }
});

test('grains only grow as the alloy cools', () => {
  const section = createSection(90, 33);
  let was = section.draw(at(40, 230)).slice();
  for (const T of [220, 210, 200, 190, 184]) {
    const now = section.draw(at(40, T)).slice();
    was.forEach((p, i) => { if (p !== LIQUID) assert.equal(now[i], p); });
    was = now;
  }
});
