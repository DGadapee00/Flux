import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { outcomes, run } from '@flux/shells/engineering/predict.js';
import katex from 'katex';
import { CHAPTER_TITLES, EXAMS, LAB_META } from '../src/data/catalog.js';
import { courseHash, parseRoute } from '../src/engine/router.js';
import { loadLab } from '../src/labs/load.js';
import { NOTES, sectionForProblem } from '../src/notes/index.js';
import { SETUPS } from '../src/notes/setups.js';
import { grade, instance, render } from '../src/problems/engine.js';
import { PROBLEMS } from '../src/problems/index.js';
import { PRINCIPLES } from '../src/problems/principles.js';
import { clashes, paint } from '../scripts/paint.mjs';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b)), `${what}: ${a} against ${b}`);
const labs = Object.keys(LAB_META);
const read = (set) => fs.readFileSync(new URL(`../src/notes/content/${set.file}`, import.meta.url), 'utf8');
/** Each problem's worked case, found in a separate program (test/worked.py) from SI units or by counting. */
const WORKED = JSON.parse(fs.readFileSync(new URL('./worked.json', import.meta.url), 'utf8'));

/** A lab's sliders, read from its own controls. */
const slidersOf = (lab) => [...lab.controls({}).matchAll(/id="sky-(\w+)" min="([^"]+)" max="([^"]+)"/g)].map(([, key, lo, hi]) => [key, Number(lo), Number(hi)]);
/** The start, every scenario, and every slider at five places, one at a time and all together. */
function* states(lab) {
  for (const sc of lab.scenarios) { const s = lab.defaultState(); lab.applyScenario(sc.id, s); yield [sc.id, s]; }
  const all = slidersOf(lab);
  for (let i = 0; i <= 4; i++) {
    const at = Object.fromEntries(all.map(([k, lo, hi]) => [k, lo + ((hi - lo) * i) / 4]));
    for (const set of [at, ...Object.entries(at).map(([k, v]) => ({ [k]: v }))]) yield [JSON.stringify(set), { ...lab.defaultState(), ...set }];
  }
}

test('each lab has a route and agrees with its second method on every scenario and slider', async () => {
  assert.deepEqual(EXAMS.flatMap((e) => e.labs), labs);
  for (const e of EXAMS) assert.ok(e.labs.length >= 2 && e.labs.length <= 4, e.id);
  for (const id of labs) {
    assert.equal(parseRoute(courseHash(LAB_META[id].exam, id)).labId, id);
    const lab = await loadLab(id);
    assert.equal(lab.title, LAB_META[id].title);
    assert.equal(lab.exam, LAB_META[id].exam);
    for (const [name, s] of states(lab)) {
      const c = lab.compute(s);
      assert.ok(c.gap < lab.gapLimit, `${id} at ${name}: ${c.gap}`);
      assert.doesNotMatch(lab.readout(s, c) + lab.liveRows(s, c), /undefined|NaN|Infinity|(?<![\d.,])1 Suns/, `${id} at ${name}`);
      assert.ok(lab.coach(s, c).body);
    }
  }
});

test('labels keep apart, and with the answers hidden no number shows and nothing can be held', async () => {
  for (const id of labs) {
    const lab = await loadLab(id);
    for (const [name, s] of states(lab)) {
      for (const size of ['phone', 'desk']) {
        const p = paint(lab, s, { size });
        assert.deepEqual(clashes(p), [], `${id} at ${name}, ${size}`);
        const words = p.said.map((x) => x.text).join(' | ');
        assert.doesNotMatch(words, /undefined|NaN|Infinity|(?<![\d.,])1 Suns/, `${id} at ${name}`);
        // The hand finds something, and moving it changes the lab.
        const spots = [];
        for (let x = 4; x < p.w; x += 12) for (let y = 4; y < p.h; y += 12) if (lab.hand.near(s, x, y)) spots.push([x, y]);
        assert.ok(spots.length > 3, `${id} at ${name}, ${size}: nothing to hold`);
      }
      const q = paint(lab, s, { size: 'phone', blind: true });
      assert.deepEqual(clashes(q), [], `${id} hidden at ${name}`);
      for (const { text } of q.said) assert.doesNotMatch(text, /\d/, `${id} shows a number while hidden`);
      for (let x = 4; x < q.w; x += 12) for (let y = 4; y < q.h; y += 12) assert.ok(!lab.hand.near(s, x, y), `${id} can be held while hidden`);
    }
    const s = lab.defaultState();
    const before = JSON.stringify(s);
    const p = paint(lab, s);
    let moved = 0;
    for (let x = 4; x < p.w; x += 12) for (let y = 4; y < p.h; y += 12) {
      const t = JSON.parse(before);
      if (!lab.hand.near(t, x, y)) continue;
      lab.hand.move(t, x + 21, y - 17);
      if (JSON.stringify(t) !== before) moved++;
      assert.ok(lab.compute(t).gap < lab.gapLimit, `${id} after a drag`);
    }
    assert.ok(moved > 3, `${id}: dragging changes nothing`);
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
  for (const { id: unit } of EXAMS) {
    const html = read(NOTES[unit]);
    assert.doesNotMatch(html, /—/, `${unit} has an em dash`);
    assert.doesNotMatch(html, /\b(simply|basically|just|very)\b/i, `${unit} has filler`);
    const parts = html.split('<section ').slice(1);
    assert.equal(parts.length, NOTES[unit].sections.length, unit);
    for (const [i, section] of NOTES[unit].sections.entries()) {
      assert.ok(parts[i].includes(`id="${section.id}"`), section.id);
      assert.ok(html.includes(`<a href="#${section.id}"><span>${section.n}</span>${section.title}</a>`), `${unit} ${section.id} in the contents`);
      if (i < parts.length - 1) { assert.match(parts[i], /class="lead-in">[^<]*\?/, `${unit} ${section.id} opens with a question`); assert.match(parts[i], /Worked example ·/, `${unit} ${section.id} has an example`); }
    }
    assert.ok((html.match(/Common mistake/g) || []).length >= 3, `${unit} names mistakes`);
    assert.ok((html.match(/Derivation ·/g) || []).length >= 2, `${unit} derives`);
    assert.match(html, /<figure class="fig">/, unit);
    assert.ok((parts.at(-1).match(/<a href="https/g) || []).length >= 4, `${unit} lists its sources`);
    for (const m of html.matchAll(/\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)/g)) assert.doesNotThrow(() => katex.renderToString(m[1] ?? m[2], { throwOnError: true, strict: 'ignore' }));
    for (const [id, list] of Object.entries(SETUPS[unit])) for (const ex of list) {
      const part = parts[NOTES[unit].sections.findIndex((x) => x.id === id)];
      assert.ok(part.includes(`Worked example · ${ex.tag}</span>`), ex.tag);
      const lab = await loadLab(ex.lab);
      const s = lab.defaultState();
      lab.applyScenario(ex.scenario, s);
      ex.setup?.(s);
      for (const [key, [got, want]] of Object.entries(ex.read(lab.compute(s)))) near(got, want, 0.006, `${ex.tag} ${key}`);
    }
    assert.ok(Object.values(SETUPS[unit]).flat().length >= 6, `${unit} opens six examples in a lab`);
  }
});

test('each unit has enough practice, of enough kinds', () => {
  for (const { id } of EXAMS) {
    const list = PROBLEMS.filter((p) => p.exam === id);
    assert.ok(list.length >= 18, `${id}: ${list.length}`);
    assert.ok(list.filter((p) => p.kind === 'conceptual').length >= list.length / 4, `${id} conceptual`);
    assert.ok(list.filter((p) => p.parts.length > 1).length >= list.length / 3, `${id} several parts`);
    assert.ok(list.filter((p) => p.level === 3).length >= 4, `${id} hard ones`);
    for (const ch of Object.keys(CHAPTER_TITLES).filter((c) => c.startsWith(id.slice(1)))) assert.ok(list.some((p) => p.ch === ch), `${ch} has no problem`);
  }
  assert.equal(new Set(PROBLEMS.map((p) => p.id)).size, PROBLEMS.length);
});

/** What a part offers in this version. */
const choicesOf = (part, $) => (typeof part.options === 'function' ? part.options($) : part.options || []);

test('each answer is found a second way, and right and wrong answers are told apart', async () => {
  for (const p of PROBLEMS) {
    assert.ok(sectionForProblem(p).section, p.id);
    assert.ok(p.hints.length >= 2, p.id);
    for (const k of p.principles) assert.ok(PRINCIPLES[k], `${p.id} ${k}`);
    const numeric = p.parts.filter((x) => x.kind === 'numeric');
    if (numeric.length) assert.ok(numeric.reduce((n, x) => n + (x.traps?.length || 0), 0) >= 2, `${p.id} names two mistakes`);
    for (const x of numeric) assert.ok(x.label && x.unit != null, `${p.id} ${x.id}`);
    const seen = {};
    for (let seed = 0; seed < 30; seed++) {
      const inst = instance(p, seed);
      const view = render(inst);
      const text = JSON.stringify(view);
      const said = [view.text, ...view.hints, ...p.steps(inst.$), ...p.parts.flatMap((x) => choicesOf(x, inst.$).map((o) => `${o.label} ${o.why}`))].join(' ');
      assert.doesNotMatch(said.replace(/\$[^$]+\$/g, ''), /\\times|\\text|\^\{|\\frac|\$/, `${p.id} has TeX outside dollars`);
      assert.doesNotMatch(said, /—|(?<![\d.,])1 (Suns|times|stars|days|years)\b/, `${p.id}: ${said}`);
      assert.doesNotMatch(text + said, /undefined|NaN|\[object|Infinity/, p.id);
      for (const [key, v] of Object.entries(p.vars)) if (v.type === 'range' && v.unit) assert.ok([...view.text.matchAll(new RegExp(`([\\d.,]+) ?${v.unit}`, 'g'))].some((m) => Math.abs(Number(m[1].replaceAll(',', '')) - inst.$[key]) < 1e-9), `${p.id} leaves out the unit of ${key}: ${view.text}`);
      for (const tex of said.matchAll(/\$([^$]+)\$/g)) assert.doesNotThrow(() => katex.renderToString(tex[1], { throwOnError: true }), tex[1]);
      const other = p.second?.(inst.$);
      for (const part of p.parts) {
        if (part.kind === 'choice') {
          const right = part.correct(inst.$);
          assert.ok(choicesOf(part, inst.$).some((o) => o.value === right), `${p.id} ${right}`);
          for (const o of choicesOf(part, inst.$)) {
            assert.ok(o.why, `${p.id} ${o.value}`);
            assert.equal(grade(part, inst.$, o.value).correct, o.value === right, `${p.id} ${o.value}`);
          }
          continue;
        }
        const want = part.get(inst.$);
        near(want, other[part.id], 2e-3, `${p.id} ${part.id}`);
        if (seed === 0) near(want, WORKED[p.id]?.[part.id], 0.01, `${p.id} ${part.id}, worked apart`);
        assert.equal(grade(part, inst.$, String(want)).correct, true, p.id);
        assert.equal(grade(part, inst.$, String(Number(want.toPrecision(3)))).correct, true, `${p.id} takes three figures`);
        assert.equal(grade(part, inst.$, String(want * 1.3)).correct, false, p.id);
        const wrongs = (part.traps || []).map(([wrong]) => Number(wrong(inst.$).toPrecision(6)));
        if (seed === 0) assert.equal(new Set(wrongs).size, wrongs.length, `${p.id} ${part.id} names one mistake twice`);
        (part.traps || []).forEach(([wrong], i) => { const k = `${part.id}${i}`; seen[k] ??= 0; if (!grade(part, inst.$, String(wrong(inst.$))).correct) seen[k]++; });
      }
      if (p.sim) {
        const lab = await loadLab(p.lab);
        const s = lab.defaultState();
        lab.applyScenario(p.sim.scenario, s);
        p.sim.setup(s, inst.$);
        for (const [id, got] of Object.entries(p.sim.read(lab.compute(s)))) near(got, p.parts.find((x) => x.id === id).get(inst.$), 2e-3, `${p.id} in the lab`);
      }
    }
    for (const [k, n] of Object.entries(seen)) assert.ok(n >= 24, `${p.id}: mistake ${k} gives the right answer too often`);
  }
});

test('a problem that opens a lab does not ask for what the lab shows on a slider', async () => {
  for (const p of PROBLEMS) {
    if (!p.lab) { assert.ok(!p.sim, p.id); continue; }
    assert.ok(p.sim, `${p.id} opens a lab and sets nothing in it`);
    const lab = await loadLab(p.lab);
    const inst = instance(p, 3);
    const s = lab.defaultState();
    lab.applyScenario(p.sim.scenario, s);
    p.sim.setup(s, inst.$);
    for (const part of p.parts) if (part.kind === 'numeric') for (const [key] of slidersOf(lab)) for (const v of [s[key], 10 ** Math.min(s[key], 60)]) assert.ok(Math.abs(part.get(inst.$) - v) > 1e-6 * Math.abs(v), `${p.id} ${part.id} is on the ${key} slider`);
  }
});
