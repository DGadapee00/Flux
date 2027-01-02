import assert from 'node:assert/strict';
import test from 'node:test';
import { sectionForProblem } from '../src/notes/index.js';
import { flatLab } from '../src/labs/flat.js';
import { clashes, recorder } from './canvas.js';

test('sectionForProblem scopes strictly to the problem exam', () => {
  const res = sectionForProblem({ id: 'test.missing', exam: 'u99', ch: '5', principles: ['viscosity-law'], topics: ['viscosity'] });
  assert.equal(res, null);
});

test('flatLab registers grips open, clears grips blind, and clamps drag values to slider range', () => {
  const lab = flatLab({
    id: 'test-flat',
    exam: 'u1',
    title: 'Test',
    sliders: [{ key: 'x', label: 'x', min: 0, max: 10, step: 0.5 }],
    scenarios: [{ id: 'a', name: 'A', x: 5 }],
    compute: (s) => ({ y: s.x * 2, gap: 0 }),
    draw(B, s, c, { blind, hold }) {
      const ctx = B.ctx;
      ctx.fillText('open', 40, 40);
      if (!blind) {
        ctx.fillText('answer', 120, 40);
        hold(100, 100, (st, px) => {
          st.x = Math.min(10, Math.max(0, px / 20));
        });
      }
    },
  });
  const s = lab.defaultState();
  const c = lab.compute(s);
  const open = recorder(376, 262);
  lab.draw(open.canvas, s, c, {});
  assert.equal(lab.hand.grips.length, 1);
  assert.equal(lab.hand.near(s, 110, 100), true);
  lab.hand.move(s, 400, 100);
  assert.equal(s.x, 10);
  lab.hand.move(s, -50, 100);
  assert.equal(s.x, 0);

  const blind = recorder(376, 262);
  lab.draw(blind.canvas, s, c, { blind: true });
  assert.equal(lab.hand.grips.length, 0);
  assert.ok(blind.marks() < open.marks());
});

test('clashes reports overlapping words and out-of-bounds words', () => {
  const r = recorder(376, 262);
  const ctx = r.canvas.getContext('2d');
  ctx.font = '12px sans-serif';
  ctx.fillText('alpha', 10, 20);
  ctx.fillText('beta', 12, 20);
  ctx.fillText('edge', 370, 20);
  const found = clashes(r, 376, 262);
  assert.ok(found.some((m) => m.includes('on')));
  assert.ok(found.some((m) => m.includes('leaves')));
});
