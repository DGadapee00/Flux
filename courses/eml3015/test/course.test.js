import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { EXAMS, LAB_META } from '../src/data/catalog.js';
import { NOTES, sectionForProblem } from '../src/notes/index.js';
import { SETUPS } from '../src/notes/setups.js';
import { instance, render } from '../src/problems/engine.js';
import { PROBLEMS } from '../src/problems/index.js';

const BUILT = ['u1', 'u2'];
const DONE = EXAMS.filter((e) => BUILT.includes(e.id));

test('a prompt prints every quantity with its unit, and no TeX outside dollars', () => {
  for (const p of PROBLEMS) {
    for (let seed = 0; seed < 12; seed++) {
      const inst = instance(p, seed);
      const r = render(inst);
      for (const [key, v] of Object.entries(p.vars)) {
        if (v.type !== 'range' || !v.unit || ['°', '%'].includes(v.unit)) continue;
        assert.ok(new RegExp(`\\d ${v.unit.replace(/[/^()*.]/g, '\\$&')}`).test(r.text), `${p.id} leaves out the unit of ${key}: ${r.text}`);
      }
      const plain = [r.text, ...r.hints, ...r.steps, ...r.parts.flatMap((q) => [q.label ?? '', ...(q.options || []).flatMap((o) => [o.label, o.why ?? ''])])].join(' ').replace(/\$[^$]+\$/g, '');
      assert.doesNotMatch(plain, /\\|[_^]\{|\$|undefined|NaN/, `${p.id}: ${plain}`);
      assert.doesNotMatch(plain, /—/, `${p.id} has an em dash`);
      assert.doesNotMatch(plain, /\b1 (seconds|metres|hours|minutes|turns|pumps|blades)\b/, p.id);
    }
  }
});

test('each unit has its share of problems, hard ones, several parts and ideas', () => {
  for (const e of DONE) {
    const set = PROBLEMS.filter((p) => p.exam === e.id);
    const share = (f) => set.filter(f).length / set.length;
    assert.ok(set.length >= 18, `${e.id} has ${set.length} problems`);
    assert.ok(share((p) => p.parts.every((x) => x.kind === 'choice')) >= 0.25, `${e.id} ideas`);
    assert.ok(share((p) => p.parts.length > 1) >= 1 / 3, `${e.id}: ${share((p) => p.parts.length > 1)} with more than one part`);
    assert.ok(set.filter((p) => p.level === 3).length >= 4, `${e.id} hard problems`);
    for (const p of set) assert.ok(sectionForProblem(p).section.topics?.some((t) => p.topics.includes(t)), `${p.id} opens the wrong notes`);
    assert.ok(Object.values(SETUPS[e.id]).flat().length >= 6, `${e.id} examples in a lab`);
    assert.ok(e.labs.length >= 2 && e.labs.every((id) => LAB_META[id].exam === e.id));
  }
});

test('the notes keep the house voice and name their sources', () => {
  for (const e of DONE) {
    const html = fs.readFileSync(new URL(`../src/notes/content/${NOTES[e.id].file}`, import.meta.url), 'utf8');
    const words = html.replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(words, /—|\b(simply|just|very|basically)\b|important to note/i, e.id);
    assert.ok(/What this unit leaves out/.test(html) && /Sources we opened and read/.test(html), `${e.id}: limits and sources`);
    for (const m of html.matchAll(/href="(https?:[^"]+)"/g)) assert.match(m[1], /^https:\/\/(openstax\.org|en\.wikipedia\.org)\//);
  }
});
