import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { outcomes, run } from '@flux/shells/engineering/predict.js';
import { mathProse } from '@flux/shells/engineering/shared.js';
import { alphaDecay, touching } from '@flux/subjects/physics/qm-approx.js';
import katex from 'katex';
import { CHAPTER_ORDER, EXAMS, LAB_META } from '../src/data/catalog.js';
import { courseHash, parseRoute } from '../src/engine/router.js';
import { loadLab } from '../src/labs/load.js';
import { NOTES, sectionForProblem } from '../src/notes/index.js';
import { SETUPS } from '../src/notes/setups.js';
import { build, grade, instance, render } from '../src/problems/engine.js';
import { PROBLEMS } from '../src/problems/index.js';
import { PRINCIPLES } from '../src/problems/principles.js';
import { courseStore, memoryStorage } from '../src/storage.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b), 1e-300), `${what}: ${a} against ${b}`);
const labs = Object.keys(LAB_META);
const read = (set) => fs.readFileSync(new URL(`../src/notes/content/${set.file}`, import.meta.url), 'utf8');
const gap = (lab, s, c) => Math.max(c.gap ?? 0, lab.verify(s, c));
const FILLER = /\b(simply|just|very|basically|it is important to note)\b/i;
const numeric = (p) => p.parts.filter((x) => x.kind === 'numeric');
const choices = (p) => p.parts.filter((x) => x.kind === 'choice');

test('the ids that saved progress uses are still here', () => {
  for (const [i, id] of ['packet', 'well', 'tunnel', 'spin'].entries()) if (EXAMS[i]) assert.equal(LAB_META[id].exam, `u${i + 1}`);
  const old = ['u1.1.dk', 'u1.2.dp', 'u1.3.meanmomentum', 'u1.concept', 'u2.1.energy', 'u2.2.nodes', 'u2.3.norm', 'u2.concept', 'u3.1.transmission', 'u3.2.reflection', 'u3.3.kappa', 'u3.concept', 'u4.1.plus', 'u4.2.minus', 'u4.3.projection', 'u4.concept'];
  for (const id of old) if (NOTES[id.split('.')[0]]) assert.ok(PROBLEMS.some((p) => p.id === id), id);
  assert.equal(courseStore(memoryStorage()).exportJSON().courseId, 'quantum');
});

test('each lab has a route and agrees with its second method on every scenario and across every slider', async () => {
  assert.deepEqual(EXAMS.flatMap((e) => e.labs), labs);
  for (const id of labs) {
    assert.equal(parseRoute(courseHash(LAB_META[id].exam, id)).labId, id);
    const lab = await loadLab(id);
    assert.equal(lab.title, LAB_META[id].title);
    const check = (s, what) => {
      const c = lab.compute(s);
      const g = gap(lab, s, c);
      assert.ok(g < lab.gapLimit, `${id} ${what}: ${g}`);
      assert.doesNotMatch(lab.readout(s, c) + lab.liveRows(s, c), /undefined|NaN/, `${id} ${what}`);
      const names = [...lab.readout(s, c).matchAll(/class="label"[^>]*>([^<]*)</g)].map((m) => m[1]);
      assert.ok(names.length, `${id} has no readout`);
      for (const n of names) assert.ok(n.length <= 15, `${id}: "${n}" is cut short on a phone`);
      const say = lab.coach(s, c);
      assert.ok(say.body && say.title, `${id} ${what}`);
      assert.doesNotMatch(say.body + say.title, FILLER, id);
    };
    for (const sc of lab.scenarios) {
      const s = lab.defaultState();
      lab.applyScenario(sc.id, s);
      for (const k of lab.sliders) assert.ok(Number.isFinite(s[k.key]) && s[k.key] >= k.min && s[k.key] <= k.max, `${id}/${sc.id} ${k.key}`);
      check(s, sc.id);
      for (const k of lab.sliders) for (const u of lab.slow ? [0, 1] : [0, 0.31, 0.5, 0.83, 1]) {
        const v = k.min + (k.max - k.min) * u;
        check({ ...structuredClone(s), [k.key]: k.step >= 1 ? Math.round(v) : v }, `${sc.id} with ${k.key} ${v}`);
      }
    }
  }
});

test('every prediction comes out as the lab says', async () => {
  for (const id of labs) {
    const lab = await loadLab(id);
    assert.equal(lab.predictions.length, 2, id);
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
    const plain = html.replace(/<svg[\s\S]*?<\/svg>/g, '');
    assert.doesNotMatch(html, /—|undefined|NaN/, `${unit}`);
    assert.doesNotMatch(plain.replace(/<[^>]+>/g, ' '), FILLER, `${unit}: ${plain.replace(/<[^>]+>/g, ' ').match(FILLER)?.[0]}`);
    const taught = NOTES[unit].sections.flatMap((s) => s.ch);
    assert.deepEqual(taught, CHAPTER_ORDER.filter((c) => c.startsWith(unit.slice(1))), `${unit} chapters`);
    for (const section of NOTES[unit].sections) {
      const body = html.split(`<section class="topic" id="${section.id}">`)[1]?.split('</section>')[0];
      assert.ok(body, `${unit} ${section.id}`);
      if (!section.ch.length) continue;
      for (const need of ['class="lead-in"', 'class="box ex"', 'class="box mistake"', 'class="box key"']) assert.ok(body.includes(need), `${unit} ${section.id} has no ${need}`);
      assert.ok((body.match(/class="box ex"/g) || []).length <= (body.match(/<ol>/g) || []).length, `${unit} ${section.id}: an example without numbered steps`);
    }
    for (const m of html.matchAll(/\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)/g)) assert.doesNotThrow(() => katex.renderToString(m[1] ?? m[2], { throwOnError: true, strict: 'ignore' }), m[0]);
    const list = Object.values(SETUPS[unit]).flat();
    assert.ok(list.length >= 6, `${unit} has ${list.length} examples in the labs`);
    for (const [sec, exs] of Object.entries(SETUPS[unit])) {
      const body = html.split(`<section class="topic" id="${sec}">`)[1].split('</section>')[0];
      for (const ex of exs) {
        assert.ok(body.includes(`Worked example · ${ex.tag}</span>`), `${sec} ${ex.tag}`);
        const lab = await loadLab(ex.lab);
        const s = lab.defaultState();
        lab.applyScenario(ex.scenario, s);
        ex.setup?.(s);
        for (const [key, [got, want]] of Object.entries(ex.read(lab.compute(s), s))) near(got, want, 0.006, `${ex.tag} ${key}`);
      }
    }
  }
});

test('each unit has enough practice of every kind', () => {
  for (const { id } of EXAMS) {
    const mine = PROBLEMS.filter((p) => p.exam === id);
    assert.ok(mine.length >= 18, `${id}: ${mine.length} problems`);
    assert.ok(mine.filter((p) => !numeric(p).length).length >= mine.length / 4, `${id} conceptual`);
    assert.ok(mine.filter((p) => p.parts.length > 1).length >= mine.length / 3, `${id} several parts`);
    assert.ok(mine.filter((p) => p.level === 3).length >= 4, `${id} hardest level`);
    for (const ch of CHAPTER_ORDER.filter((c) => c.startsWith(id.slice(1)))) assert.ok(mine.some((p) => p.ch === ch), `${ch} has no problem`);
  }
  assert.equal(new Set(PROBLEMS.map((p) => p.id)).size, PROBLEMS.length);
});

const TEX = /\\times|\^\{|\\frac|\\text|\\,|\\pi|\\hbar|\$/;
test('each answer is found a second way, and right and wrong answers are told apart', async () => {
  const bad = [];
  for (const p of PROBLEMS) {
    try {
      await checkProblem(p);
    } catch (e) {
      bad.push(e.message.split('\n')[0]);
    }
  }
  assert.deepEqual(bad, []);
});
async function checkProblem(p) {
  assert.ok(sectionForProblem(p)?.section, p.id);
  assert.ok(PRINCIPLES[p.principles[0]], `${p.id} principle`);
  assert.ok(p.hints.length >= 2, p.id);
  for (const part of numeric(p)) assert.ok(part.traps?.length >= 2 || numeric(p).reduce((n, x) => n + (x.traps?.length || 0), 0) >= 2, `${p.id} ${part.id} traps`);
  assert.ok(p.cases.length, `${p.id} has no case worked by hand`);
  for (const k of p.cases) {
    const inst = build(p, k.v);
    for (const part of choices(p)) if (!numeric(p).length) assert.deepEqual([part.correct(inst.$)].flat().map(String).sort(), [k.want[part.id]].flat().map(String).sort(), `${p.id} against the key, ${JSON.stringify(k.v)}`);
    for (const part of numeric(p)) { assert.ok(Number.isFinite(k.want[part.id]), `${p.id} case ${part.id}`); near(part.get(inst.$), k.want[part.id], 0.01, `${p.id} by hand, ${part.id}`); }
  }
  const missed = {};
  const seeds = p.slow ? 8 : 24;
  for (let seed = 0; seed < seeds; seed++) {
    const inst = instance(p, seed);
    const view = render(inst);
    const all = [view.text, ...view.hints, ...view.steps, ...view.parts.flatMap((x) => [x.label ?? '', ...(x.options || []).flatMap((o) => [o.label, o.why ?? ''])])];
    for (const line of all) {
      assert.doesNotMatch(line, /undefined|NaN|\[object|Infinity|—/, `${p.id}: ${line}`);
      assert.doesNotMatch(line.replace(/\$[^$]+\$/g, ''), TEX, `${p.id} has TeX outside dollars: ${line}`);
      assert.doesNotMatch(line, FILLER, `${p.id}: ${line}`);
      assert.doesNotMatch(mathProse(line), /katex-error|#cc0000/, `${p.id}: ${line}`);
    }
    for (const [key, v] of Object.entries(p.vars)) if (v.type === 'range' && v.unit) assert.ok(view.text.replace(/\s/g, ' ').includes(`${inst.T[key]} ${v.unit}`) || view.text.includes(`${inst.T[key]}${v.unit}`), `${p.id} leaves out the unit of ${key}`);
    const other = p.second?.(inst.$);
    for (const part of p.parts) {
      if (part.kind === 'choice') {
        const right = part.correct(inst.$);
        for (const o of part.options) {
          assert.ok(o.why, `${p.id} ${o.value}`);
          if (!part.multi) assert.equal(grade(part, inst.$, o.value).correct, o.value === right, `${p.id} ${o.value}`);
        }
        assert.ok([].concat(right).every((r) => part.options.some((o) => o.value === r)), p.id);
        assert.equal(grade(part, inst.$, right).correct, true, p.id);
        continue;
      }
      const want = part.get(inst.$);
      assert.ok(Number.isFinite(want), `${p.id} ${part.id}`);
      assert.ok(other && part.id in other, `${p.id} ${part.id} has no second method`);
      if (want === 0) assert.ok(Math.abs(other[part.id]) < 1e-9, p.id);
      else near(want, other[part.id], p.close ?? 1e-3, `${p.id} ${part.id} second method`);
      assert.equal(grade(part, inst.$, String(want)).correct, true, `${p.id} ${part.id}`);
      assert.equal(grade(part, inst.$, String(want * 1.3 + (want === 0 ? 1 : 0))).correct, false, `${p.id} ${part.id}`);
      for (const [i, [f]] of (part.traps || []).entries()) {
        const key = `${part.id} trap ${i}`;
        missed[key] ??= 0;
        if (!Number.isFinite(f(inst.$)) || grade(part, inst.$, String(f(inst.$))).correct) missed[key]++;
      }
    }
    if (p.sim) {
      const lab = await loadLab(p.lab);
      const s = lab.defaultState();
      lab.applyScenario(p.sim.scenario, s);
      p.sim.setup(s, inst.$);
      for (const k of lab.sliders) assert.ok(s[k.key] >= k.min - 1e-9 && s[k.key] <= k.max + 1e-9, `${p.id}: ${k.key} = ${s[k.key]} is off the slider`);
      for (const [id, got] of Object.entries(p.sim.read(lab.compute(s), s))) near(got, p.parts.find((x) => x.id === id).get(inst.$), 2e-3, `${p.id} ${id} in the lab`);
    }
  }
  for (const [key, n] of Object.entries(missed)) assert.ok(n <= seeds / 2, `${p.id} ${key} lands on the answer in ${n} of ${seeds} versions`);
}

test('the first problem of a unit is one number, called value, so that a first try is recorded', () => {
  for (const { id } of EXAMS.slice(0, 4)) {
    const chapters = CHAPTER_ORDER.filter((c) => c.startsWith(id.slice(1)));
    const first = PROBLEMS.find((p) => p.exam === id && p.ch === chapters[0]);
    assert.deepEqual(first.parts.map((x) => [x.id, x.kind]), [['value', 'numeric']], first.id);
  }
});

test('no number asked for is always the same, and none is printed in its own question', () => {
  const bad = [];
  for (const p of PROBLEMS) {
    const seen = {};
    for (let seed = 0; seed < 40; seed++) {
      const inst = instance(p, seed);
      const printed = (render(inst).text.replace(/−/g, '-').match(/-?\d+(\.\d+)?%?/g) || []).map((x) => (x.endsWith('%') ? Number(x.slice(0, -1)) / 100 : Number(x)));
      for (const part of numeric(p)) {
        const want = part.get(inst.$);
        const at = (seen[part.id] ??= { all: new Set(), shown: 0 });
        at.all.add(want.toPrecision(4));
        // A count such as 3 levels may match a number in the text by chance.
        if (!(Number.isInteger(want) && Math.abs(want) < 12) && printed.some((x) => Math.abs(x - want) < 1e-3 * Math.abs(want))) at.shown++;
      }
    }
    for (const [id, { all, shown }] of Object.entries(seen)) {
      if (all.size < 2) bad.push(`${p.id} ${id} never varies`);
      if (shown > 8) bad.push(`${p.id} ${id} is printed in ${shown} of 40 versions`);
    }
  }
  assert.deepEqual(bad, []);
});

test('the half-lives in the notes are the ones the model gives', () => {
  const html = read(NOTES.u7);
  const day = 86400;
  for (const [row, Zd, A, Q, said] of [['Uranium-238', 90, 234, 4.27, 4.6e9 * 365.25 * day], ['Uranium-234', 90, 230, 4.86, 155e3 * 365.25 * day], ['Polonium-212', 82, 208, 8.95, 65e-9], ['Polonium-210', 82, 206, 5.41, 3.3 * day]]) {
    assert.ok(html.includes(`<td>${row}, ${Q} MeV</td>`), row);
    near(alphaDecay({ Q, Zd, A, R: touching(A) }).half, said, 0.03, row);
  }
});

test('most problems vary in what is asked, and not only in their numbers', () => {
  const varied = PROBLEMS.filter((p) => p.variety || Object.values(p.vars).some((v) => v.type === 'choice' && v.options.some((o) => typeof o.value !== 'number')));
  assert.ok(varied.length >= 0.6 * PROBLEMS.length, `${varied.length} of ${PROBLEMS.length}`);
});

test('the right choice has no usual place in the list', () => {
  const places = [];
  for (const p of PROBLEMS) for (const part of choices(p).filter((x) => !x.multi)) for (let seed = 0; seed < 6; seed++) places.push(part.options.findIndex((o) => o.value === part.correct(instance(p, seed).$)) / (part.options.length - 1));
  const first = places.filter((x) => x === 0).length / places.length;
  const last = places.filter((x) => x === 1).length / places.length;
  assert.ok(first > 0.12 && first < 0.45 && last > 0.12 && last < 0.45, `first ${first}, last ${last}`);
});
