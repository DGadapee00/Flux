import test from 'node:test';
import assert from 'node:assert/strict';
import { readable } from '../src/problems/prose.js';
import { PROBLEMS } from '../src/problems/index.js';
import { instance, render } from '../src/problems/engine.js';

test('numbers and symbols read as they would on a page', () => {
  assert.equal(readable('radius 6370000 m and x = -4 m'), 'radius 6.37 × 10⁶ m and x = −4 m');
  assert.equal(readable('viscosity 0.0000181 Pa·s'), 'viscosity 1.81 × 10⁻⁵ Pa·s');
  assert.equal(readable('A(-3, 5), mass 87.6656472987 kg, 100000 kg'), 'A(−3, 5), mass 87.67 kg, 100000 kg');
  assert.equal(readable('5.96 × 10²⁴ kg, 1024 Hz, 0.0123'), '5.96 × 10²⁴ kg, 1024 Hz, 0.0123');
  assert.equal(readable('at the top v_y = 0 and E_th = fs'), 'at the top $v_{y}$ = 0 and $E_{\\mathrm{th}}$ = fs');
  assert.equal(readable('take $a_c = -6370000$'), 'take $a_c = -6370000$');
});

test('no problem shows a raw symbol, a number that runs on, or a hyphen for a minus sign', () => {
  const raw = [/\p{L}_[\p{L}\d]/u, /\^/, /\d{7,}/, /\.0*[1-9]\d{5,}/, /(^|[\s(=,])-\d/];
  const bad = [];
  for (const tpl of PROBLEMS) {
    for (let seed = 0; seed < 8; seed += 1) {
      const r = render(instance(tpl, seed));
      const seen = [r.text, ...r.hints, ...r.steps, ...r.parts.flatMap((p) => [p.label, ...(p.options || []).map((o) => o.label)])];
      for (const s of seen) {
        const words = String(s ?? '').replace(/\$[^$]*\$/g, '¤');
        if (raw.some((re) => re.test(words))) bad.push(`${tpl.id}: ${words}`);
      }
    }
  }
  assert.deepEqual([...new Set(bad)], []);
});
