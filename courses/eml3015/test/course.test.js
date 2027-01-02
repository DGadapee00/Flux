import assert from 'node:assert/strict';
import test from 'node:test';
import { loadLab } from '../src/labs/load.js';
import { sectionForProblem } from '../src/notes/index.js';
import { flatLab } from '../src/labs/flat.js';
import { clashes, recorder } from './canvas.js';

/** Labs upgraded to flatLab with direct dragging, blind mode, and label-clash checks. */
const UPGRADED_LABS = ['viscosity', 'viscometer', 'capillary', 'manometer', 'gate', 'float', 'rigid-tank', 'nozzle', 'continuity', 'transport', 'vane', 'bend', 'bernoulli', 'flowmeter', 'pi-groups', 'model', 'pipe', 'headloss', 'network', 'pump', 'layer', 'drag', 'airfoil', 'channel', 'choked'];
const SCREENS = { phone: [376, 262], laptop: [590, 690] };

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

test('upgraded labs draw without clashes or clips on phone and laptop, open and blind', async () => {
  for (const id of UPGRADED_LABS) {
    const lab = await loadLab(id);
    for (const sc of lab.scenarios) {
      const s = lab.defaultState();
      lab.applyScenario(sc.id, s);
      const c = lab.compute(s);
      assert.ok(c.gap < lab.gapLimit, `${id}/${sc.id}: gap ${c.gap} >= ${lab.gapLimit}`);
      for (const [screen, [w, h]] of Object.entries(SCREENS)) {
        const open = recorder(w, h);
        lab.draw(open.canvas, s, c, {});
        assert.deepEqual(clashes(open, w, h), [], `${id}/${sc.id} on ${screen}`);
        assert.ok(lab.hand.grips.length > 0, `${id}/${sc.id} has drag handle`);
        assert.doesNotMatch(open.texts.map((t) => t.t).join(' '), /undefined|NaN|Infinity/, `${id}/${sc.id}`);

        const blind = recorder(w, h);
        lab.draw(blind.canvas, s, c, { blind: true });
        assert.deepEqual(clashes(blind, w, h), [], `${id}/${sc.id} blind on ${screen}`);
        assert.equal(lab.hand.grips.length, 0, `${id}/${sc.id} blind hides grips`);
        assert.ok(blind.marks() < open.marks(), `${id}/${sc.id} blind draws less`);
      }
    }
  }
});

test('upgraded lab drag handles mutate state inside slider bounds', async () => {
  for (const id of UPGRADED_LABS) {
    const lab = await loadLab(id);
    for (const sc of lab.scenarios) {
      const s = lab.defaultState();
      lab.applyScenario(sc.id, s);
      const rec = recorder(376, 262);
      lab.draw(rec.canvas, s, lab.compute(s), {});
      for (const g of [...lab.hand.grips]) {
        const before = JSON.stringify(s);
        assert.ok(lab.hand.near(s, g.x, g.y), `${id}/${sc.id} grip reachable`);
        let moved = false;
        for (const [dx, dy] of [[24, -18], [-30, 16], [180, -140], [-180, 140]]) {
          lab.hand.move(s, g.x + dx, g.y + dy);
          moved ||= JSON.stringify(s) !== before;
          for (const { key, min, max } of lab.sliders) {
            assert.ok(s[key] >= min - 1e-9 && s[key] <= max + 1e-9, `${id}/${sc.id} ${key}=${s[key]} out of [${min},${max}]`);
          }
          assert.ok(lab.compute(s).gap < lab.gapLimit, `${id}/${sc.id} gap after drag`);
        }
        assert.ok(moved, `${id}/${sc.id}: grip moves state`);
      }
    }
  }
});

test('every unit meets course completeness standards', async () => {
  const { EXAMS } = await import('../src/data/catalog.js');
  const { PROBLEMS } = await import('../src/problems/index.js');
  const ids = new Set();
  for (const p of PROBLEMS) {
    assert.ok(!ids.has(p.id), `duplicate problem id ${p.id}`);
    ids.add(p.id);
    assert.ok(p.level >= 1 && p.level <= 3, `${p.id} invalid level ${p.level}`);
    assert.ok((p.hints || []).length >= 2, `${p.id} needs at least 2 hints`);
  }
  assert.equal(EXAMS.length, 8);
  for (const ex of EXAMS) {
    const tpls = PROBLEMS.filter((p) => p.exam === ex.id);
    const conc = tpls.filter((p) => p.parts.every((pt) => pt.kind === 'choice' || pt.kind === 'self')).length;
    const multi = tpls.filter((p) => p.parts.length >= 2).length;
    const l3 = tpls.filter((p) => p.level === 3).length;
    assert.ok(tpls.length >= 18, `${ex.id}: ${tpls.length} problems < 18`);
    assert.ok(conc / tpls.length >= 0.25, `${ex.id}: conceptual ${conc}/${tpls.length} < 25%`);
    assert.ok(multi / tpls.length >= 1 / 3, `${ex.id}: multi-part ${multi}/${tpls.length} < 1/3`);
    assert.ok(l3 >= 4, `${ex.id}: level 3 count ${l3} < 4`);
  }
});

