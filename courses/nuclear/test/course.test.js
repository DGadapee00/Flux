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
import { PRINCIPLES } from '../src/problems/principles.js';
import { expected, grade, instance, render } from '../src/problems/engine.js';
import { PROBLEMS, problemsForExam } from '../src/problems/index.js';
import { courseStore, memoryStorage } from '../src/storage.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b)) + 1e-30, `${what}: ${a} against ${b}`);
const labs = Object.keys(LAB_META);
const read = (set) => fs.readFileSync(new URL(`../src/notes/content/${set.file}`, import.meta.url), 'utf8');
const SEEDS = Array.from({ length: 24 }, (_, i) => i);
const plain = (s) => s.replace(/\$[^$]+\$/g, ' ');
const parses = (tex, where) => assert.doesNotThrow(() => katex.renderToString(tex, { throwOnError: true, strict: 'ignore' }), `${where}: ${tex}`);
const fresh = (lab, scenario) => { const s = lab.defaultState(); if (scenario) lab.applyScenario(scenario, s); return s; };
const noFiller = (text, where) => assert.equal(text.match(FILLER)?.[0], undefined, `${where}: ${text.slice(Math.max(0, text.search(FILLER) - 40), text.search(FILLER) + 30)}`);
const FILLER = /—|\b(simply|basically|very|it is important to note)\b/i;

/** Ids that saved progress already uses. */
const OLD = { labs: { binding: 'u1', decay: 'u2', attenuation: 'u3', counting: 'u4' }, problems: ['u1.1.energy', 'u1.2.pernucleon', 'u1.3.masskg', 'u1.concept', 'u2.1.remaining', 'u2.2.activity', 'u2.3.lambda', 'u2.concept', 'u3.1.fraction', 'u3.2.transmitted', 'u3.3.halfvalue', 'u3.concept', 'u4.1.rate', 'u4.2.sigma', 'u4.concept'] };

test('every id that saved progress uses still opens', () => {
  for (const [id, exam] of Object.entries(OLD.labs)) if (EXAMS.some((e) => e.id === exam)) assert.equal(LAB_META[id]?.exam, exam, id);
  for (const id of OLD.problems) if (EXAMS.some((e) => e.id === id.slice(0, 2))) assert.ok(PROBLEMS.some((p) => p.id === id), id);
  assert.equal(courseStore(memoryStorage()).exportJSON().courseId, 'nuclear');
});

test('each lab has a route and agrees with its second method on every scenario, menu and slider', async () => {
  assert.deepEqual(EXAMS.flatMap((e) => e.labs), labs);
  for (const e of EXAMS) assert.ok(e.labs.length >= 2 && e.labs.length <= 4, e.id);
  for (const id of labs) {
    assert.equal(parseRoute(courseHash(LAB_META[id].exam, id)).labId, id);
    const lab = await loadLab(id);
    assert.equal(lab.title, LAB_META[id].title, id);
    assert.equal(lab.exam, LAB_META[id].exam, id);
    const check = (s, where) => {
      const c = lab.compute(s);
      assert.ok(c.gap < lab.gapLimit, `${id} ${where}: gap ${c.gap}`);
      const words = [lab.readout(s, c), lab.liveRows(s, c), Object.values(lab.coach(s, c)).join(' ')].join(' ');
      assert.doesNotMatch(words, /undefined|NaN|Infinity|null/, `${id} ${where}`);
      noFiller(words, `${id} ${where}`);
    };
    for (const sc of lab.scenarios) check(fresh(lab, sc.id), sc.id);
    for (const sc of lab.scenarios) {
      const grid = Array.from({ length: 11 }, (_, i) => Object.fromEntries(Object.entries(lab.ranges).map(([key, [lo, hi]]) => [key, lo + ((hi - lo) * i) / 10])));
      for (const at of grid) for (const set of [at, ...Object.entries(at).map(([key, v]) => ({ [key]: v }))]) { const s = Object.assign(fresh(lab, sc.id), set); lab.settle?.(s); check(s, `${sc.id} ${JSON.stringify(set)}`); }
      for (const [key, values] of Object.entries(lab.choices)) for (const v of values) { const s = fresh(lab, sc.id); s[key] = v; lab.settle?.(s, key); check(s, `${sc.id} ${key}=${v}`); }
    }
    for (const tex of lab.law({}, {})) parses(tex, id);
    noFiller([lab.hint, lab.note].join(' '), id);
  }
});

test('every prediction comes out as the lab says', async () => {
  for (const id of labs) {
    const lab = await loadLab(id);
    assert.ok(lab.predictions.length >= 2, id);
    for (const p of lab.predictions) {
      const s = fresh(lab, p.scenario);
      const r = run(lab, s, p);
      assert.deepEqual(outcomes(p, r.before, r.after), p.expect, p.id);
    }
  }
});

test('the notes are whole: sections, examples, sources, and TeX that parses', async () => {
  for (const { id: unit } of EXAMS) {
    const html = read(NOTES[unit]);
    noFiller(html.replace(/<[^>]+>/g, ' '), unit);
    const parts = html.split('<section class="topic"').slice(1);
    assert.equal(parts.length, NOTES[unit].sections.length, unit);
    NOTES[unit].sections.forEach((s, i) => {
      assert.ok(parts[i].includes(`id="${s.id}"`) && parts[i].includes(`</span>${s.title}</h2>`), `${unit} ${s.id}`);
      if (s.ch.length) { assert.match(parts[i], /class="lead-in"/, `${unit} ${s.id} opens with a question`); assert.match(parts[i], /class="box ex"/, `${unit} ${s.id} works an example`); assert.match(parts[i], /class="box mistake"/, `${unit} ${s.id} names a mistake`); }
    });
    assert.ok(html.match(/class="box why"/g)?.length >= 1, `${unit} derives something`);
    assert.ok(html.match(/<a href="https/g)?.length >= 3, `${unit} cites its sources`);
    for (const m of html.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').matchAll(/\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)/g)) parses(m[1] ?? m[2], unit);
  }
});

test('the notes’ examples match the labs they open', async () => {
  for (const { id: unit } of EXAMS) {
    const html = read(NOTES[unit]);
    const all = Object.entries(SETUPS[unit]).flatMap(([section, list]) => list.map((ex) => ({ section, ...ex })));
    assert.ok(all.length >= 6, `${unit} has ${all.length} examples that open in a lab`);
    for (const ex of all) {
      const part = html.split(`id="${ex.section}"`)[1].split('</section>')[0];
      assert.ok(part.includes(`Worked example · ${ex.tag}</span>`), `${unit} ${ex.section} ${ex.tag}`);
      assert.ok(EXAMS.find((e) => e.id === unit).labs.includes(ex.lab), ex.tag);
      const lab = await loadLab(ex.lab);
      const s = fresh(lab, ex.scenario);
      ex.setup?.(s);
      const got = ex.read(lab.compute(s), s);
      assert.ok(Object.keys(got).length, ex.tag);
      for (const [key, [a, b]] of Object.entries(got)) near(a, b, 0.006, `${ex.tag} ${key}`);
    }
  }
});

test('each unit has enough problems of each kind', () => {
  for (const { id } of EXAMS) {
    const list = problemsForExam(id);
    const share = (f) => list.filter(f).length / list.length;
    assert.ok(list.length >= 18, `${id}: ${list.length}`);
    assert.ok(share((p) => p.kind === 'conceptual') >= 0.25, `${id} conceptual ${share((p) => p.kind === 'conceptual')}`);
    assert.ok(share((p) => p.parts.length > 1) >= 1 / 3, `${id} several parts ${share((p) => p.parts.length > 1)}`);
    assert.ok(list.filter((p) => p.level === 3).length >= 4, `${id} hardest`);
  }
  for (const ch of Object.keys(CHAPTER_TITLES)) assert.ok(PROBLEMS.filter((p) => p.ch === ch).length >= 2, ch);
  assert.equal(new Set(PROBLEMS.map((p) => p.id)).size, PROBLEMS.length);
  const varied = PROBLEMS.filter((p) => p.variety || Object.values(p.vars).some((v) => v.type === 'choice' && v.options.some((o) => typeof o.value !== 'number')));
  assert.ok(varied.length / PROBLEMS.length >= 0.6, `varied ${varied.length} of ${PROBLEMS.length}`);
});

test('the browser check can answer the first problem of a unit, and can reset the first four labs', async () => {
  for (const { id } of EXAMS) { const part = problemsForExam(id)[0].parts[0]; assert.equal(part.id, 'value', id); assert.equal(part.kind, 'numeric', id); }
  for (const id of Object.keys(OLD.labs)) if (LAB_META[id]) { const lab = await loadLab(id); assert.equal(lab.scenarios[0].id, 'base', id); assert.ok(Object.keys(lab.ranges).length, id); }
});

test('the right answer has no favorite place, and no answer is the same in every version', () => {
  const places = [];
  for (const p of PROBLEMS) {
    for (const part of p.parts) if (part.kind === 'choice' && part.options.length > 2) for (const seed of SEEDS.slice(0, 6)) places.push(part.options.findIndex((o) => o.value === part.correct(instance(p, seed).$)));
    if (p.parts.length > 1 && Object.keys(p.vars).length) for (const part of p.parts) if (part.kind === 'numeric') assert.ok(new Set(SEEDS.map((seed) => expected(part, instance(p, seed).$))).size > 1, `${p.id} ${part.id} never varies`);
  }
  const first = places.filter((i) => i === 0).length / places.length;
  assert.ok(first < 0.45, `right answer listed first ${Math.round(100 * first)}% of the time`);
});

test('problems read well in every version', () => {
  for (const p of PROBLEMS) {
    assert.ok(sectionForProblem(p)?.section, p.id);
    assert.ok(p.hints.length >= 2, `${p.id} hints`);
    assert.ok(PRINCIPLES[p.principles[0]], `${p.id} ${p.principles[0]}`);
    assert.equal(p.cases.length, 1, `${p.id} has a version worked by hand`);
    for (const seed of SEEDS) {
      const inst = instance(p, seed);
      const out = render(inst);
      const shown = [out.text, ...out.hints, ...out.steps, ...out.parts.flatMap((x) => [x.label, x.unit, ...(x.options || []).map((o) => o.label)])].filter(Boolean).join(' \n ');
      assert.doesNotMatch(shown, /undefined|NaN|\[object|Infinity/, p.id);
      assert.doesNotMatch(plain(shown), /\\[a-z]+|\^\{|\$/, `${p.id} has TeX outside dollars`);
      noFiller(plain(shown), p.id);
      assert.doesNotMatch(plain(out.text), /\be[-+]\d|(?<![.\d])\d{6,}|\d\.\d{7,}/, `${p.id} prints a raw number: ${out.text}`);
      for (const [key, v] of Object.entries(p.vars)) if (v.type === 'range' && v.unit) assert.ok(out.text.includes(`${inst.T[key]} ${v.unit}`) || out.text.includes(`${inst.T[key]}${v.unit}`), `${p.id} leaves out the unit of ${key}`);
      for (const tex of shown.matchAll(/\$([^$]+)\$/g)) parses(tex[1], p.id);
    }
  }
});

test('each answer is found a second way, and right and wrong answers are told apart', () => {
  for (const p of PROBLEMS) {
    const numeric = p.parts.filter((x) => x.kind === 'numeric');
    if (numeric.length) assert.ok(numeric.reduce((n, x) => n + x.traps.length, 0) >= 2, `${p.id} names two mistakes`);
    for (const seed of SEEDS) {
      const { $ } = instance(p, seed);
      const other = numeric.length ? p.second($) : {};
      for (const part of p.parts) {
        if (part.kind === 'choice') {
          const right = part.correct($);
          assert.ok(part.options.some((o) => o.value === right), `${p.id} ${right}`);
          for (const o of part.options) { assert.ok(o.why, `${p.id} ${o.value}`); assert.equal(grade(part, $, o.value).correct, o.value === right, `${p.id} ${o.value}`); }
          continue;
        }
        const want = expected(part, $);
        near(want, other[part.id], p.secondTol ?? 5e-3, `${p.id} ${part.id} at ${JSON.stringify($)}`);
        assert.equal(grade(part, $, String(want)).correct, true, p.id);
        assert.equal(grade(part, $, String(want * 1.3 + 1e-25)).correct, false, p.id);
        for (const [wrong, why] of part.traps) {
          const v = wrong($);
          assert.ok(Number.isFinite(v), `${p.id} ${part.id}: ${why}`);
          assert.equal(grade(part, $, String(v)).correct, false, `${p.id} ${part.id}: “${why}” is ${v}, and the answer is ${want}`);
        }
      }
    }
  }
});

test('the version worked by hand agrees with the bank', () => {
  for (const p of PROBLEMS) {
    const { $ } = instance(p, 0);
    const { want } = p.cases[0];
    for (const part of p.parts) {
      assert.ok(part.id in want, `${p.id} ${part.id}`);
      if (part.kind === 'choice') assert.equal(part.correct($), want[part.id], p.id);
      else near(expected(part, $), want[part.id], 0.011, `${p.id} ${part.id} by hand`);
    }
  }
});

test('a problem’s lab shows its setup, agrees with it, and leaves the answer off its controls', async () => {
  for (const p of PROBLEMS) {
    if (!p.lab) { assert.equal(p.sim, null, p.id); continue; }
    assert.equal(LAB_META[p.lab].exam, p.exam, p.id);
    const lab = await loadLab(p.lab);
    for (const seed of SEEDS) {
      const { $, ...inst } = instance(p, seed);
      const s = fresh(lab, p.sim.scenario);
      p.sim.setup(s, $);
      for (const [key, [lo, hi]] of Object.entries(lab.ranges)) assert.ok(s[key] >= lo - 1e-9 && s[key] <= hi + 1e-9, `${p.id}: ${key} = ${s[key]} is off the slider`);
      for (const [key, values] of Object.entries(lab.choices)) assert.ok(values.includes(s[key]), `${p.id}: ${key} = ${s[key]} is not on the menu`);
      const got = p.sim.read(lab.compute(s), s, $);
      assert.ok(Object.keys(got).length, p.id);
      for (const [id, v] of Object.entries(got)) near(v, expected(p.parts.find((x) => x.id === id), $), p.labTol ?? 0.01, `${p.id} ${id} in the lab`);
      const text = render({ ...inst, $ }).text;
      for (const part of p.parts) if (part.kind === 'numeric') {
        const want = expected(part, $);
        for (const key of Object.keys(lab.ranges)) for (const v of [s[key], 10 ** s[key]]) if (Math.abs(v - want) < 0.005 * Math.abs(want)) assert.ok(text.includes(String(Number(v.toPrecision(3)))), `${p.id}: the lab’s ${key} gives ${part.id} away`);
      }
    }
  }
});
