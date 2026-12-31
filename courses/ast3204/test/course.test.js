import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { outcomes, run } from '@flux/shells/engineering/predict.js';
import katex from 'katex';
import { EXAMS, LAB_META } from '../src/data/catalog.js';
import { courseHash, parseRoute } from '../src/engine/router.js';
import { loadLab } from '../src/labs/load.js';
import { NOTES, sectionForProblem } from '../src/notes/index.js';
import { SETUPS } from '../src/notes/setups.js';
import { grade, instance, render } from '../src/problems/engine.js';
import { PROBLEMS } from '../src/problems/index.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b)), `${what}: ${a} against ${b}`);
const labs = Object.keys(LAB_META);
const html = fs.readFileSync(new URL(`../src/notes/content/${NOTES.u1.file}`, import.meta.url), 'utf8');

test('each lab has a route and agrees with its second method on every scenario and slider', async () => {
  assert.deepEqual(EXAMS[0].labs, labs);
  for (const id of labs) {
    assert.equal(parseRoute(courseHash('u1', id)).labId, id);
    const lab = await loadLab(id);
    for (const sc of lab.scenarios) {
      const s = lab.defaultState();
      lab.applyScenario(sc.id, s);
      assert.ok(lab.compute(s).gap < lab.gapLimit, `${id}/${sc.id}`);
    }
    for (let T = 2400; T <= 25000; T += 1130) assert.ok(lab.compute({ ...lab.defaultState(), T }).gap < lab.gapLimit, `${id} at ${T}`);
  }
});

test('every prediction comes out as the lab says', async () => {
  for (const id of labs) {
    const lab = await loadLab(id);
    assert.equal(lab.predictions.length, 2);
    for (const p of lab.predictions) {
      const s = lab.defaultState();
      lab.applyScenario(p.scenario, s);
      const r = run(lab, s, p);
      assert.deepEqual(outcomes(p, r.before, r.after), p.expect, p.id);
    }
  }
});

test('the notes hold every section, their TeX parses, and their examples match the labs', async () => {
  for (const section of NOTES.u1.sections) assert.ok(html.includes(`id="${section.id}"`), section.id);
  for (const m of html.matchAll(/\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)/g)) assert.doesNotThrow(() => katex.renderToString(m[1] ?? m[2], { throwOnError: true, strict: 'ignore' }));
  for (const list of Object.values(SETUPS.u1)) {
    for (const ex of list) {
      assert.ok(html.includes(`Worked example · ${ex.tag}</span>`), ex.tag);
      const lab = await loadLab(ex.lab);
      const s = lab.defaultState();
      lab.applyScenario(ex.scenario, s);
      ex.setup?.(s);
      for (const [key, [got, want]] of Object.entries(ex.read(lab.compute(s)))) near(got, want, 0.004, `${ex.tag} ${key}`);
    }
  }
});

test('each answer is found a second way, and right and wrong answers are told apart', async () => {
  for (const p of PROBLEMS) {
    assert.ok(sectionForProblem(p).section, p.id);
    assert.ok(p.hints.length >= 2, p.id);
    for (let seed = 0; seed < 30; seed++) {
      const inst = instance(p, seed);
      const text = JSON.stringify(render(inst));
      assert.doesNotMatch(text, /undefined|NaN|\[object/, p.id);
      for (const tex of p.steps(inst.$).join(' ').matchAll(/\$([^$]+)\$/g)) assert.doesNotThrow(() => katex.renderToString(tex[1], { throwOnError: true }), tex[1]);
      const other = p.second?.(inst.$);
      for (const part of p.parts) {
        if (part.kind === 'choice') {
          const right = part.correct(inst.$);
          for (const o of part.options) {
            assert.ok(o.why, `${p.id} ${o.value}`);
            assert.equal(grade(part, inst.$, o.value).correct, o.value === right, `${p.id} ${o.value}`);
          }
          continue;
        }
        const want = part.get(inst.$);
        near(want, other[part.id], 1e-3, `${p.id} ${part.id}`);
        assert.equal(grade(part, inst.$, String(want)).correct, true, p.id);
        assert.equal(grade(part, inst.$, String(want * 1.3)).correct, false, p.id);
      }
      if (p.sim) {
        const lab = await loadLab(p.lab);
        const s = lab.defaultState();
        lab.applyScenario(p.sim.scenario, s);
        p.sim.setup(s, inst.$);
        for (const [id, got] of Object.entries(p.sim.read(lab.compute(s)))) near(got, p.parts.find((x) => x.id === id).get(inst.$), 1e-3, `${p.id} in the lab`);
      }
    }
  }
});

test('a problem that asks for what a lab shows on a slider opens no lab', () => {
  for (const p of PROBLEMS) if (p.parts.some((x) => ['T', 'L'].includes(x.id))) assert.equal(p.lab, undefined, p.id);
});
