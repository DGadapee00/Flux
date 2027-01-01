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
const read = (set) => fs.readFileSync(new URL(`../src/notes/content/${set.file}`, import.meta.url), 'utf8');
/** Every slider at its lowest, middle and highest value, one at a time and all together. A lab made with makeLab lists its own. */
const SWEEPS = { color: { T: [2400, 25000] }, size: { T: [2400, 25000] }, lines: { T: [3000, 30000] }, orbit: { logM1: [-0.5, 1.7], logM2: [-3.1, 1.5], logP: [0, 4], tilt: [5, 90] }, balance: { logM: [-0.52, 1.3], logR: [-0.4, 1.3] }, cluster: { logAge: [0.1, 4.7] }, dwarf: { M: [0.2, 1.43] }, squeeze: { logM: [-0.3, 1.5], logR: [0, 6.2] } };
const sweep = (lab) => SWEEPS[lab.id] || Object.fromEntries(lab.sliders.map((x) => [x.key, [x.min, x.max]]));
/** Problems whose answer is a value on a slider of a lab, by the slider. */
const GIVEN = { color: ['T'], size: ['T', 'L'], orbit: ['m1', 'm2'], cluster: ['t'], dwarf: ['M'] };

test('each lab has a route and agrees with its second method on every scenario and slider', async () => {
  assert.deepEqual(EXAMS.flatMap((e) => e.labs), labs);
  for (const id of labs) {
    assert.equal(parseRoute(courseHash(LAB_META[id].exam, id)).labId, id);
    const lab = await loadLab(id);
    for (const sc of lab.scenarios) {
      const s = lab.defaultState();
      lab.applyScenario(sc.id, s);
      assert.ok(lab.compute(s).gap < lab.gapLimit, `${id}/${sc.id}`);
    }
    for (let i = 0; i <= 20; i++) {
      const at = Object.fromEntries(Object.entries(sweep(lab)).map(([key, [lo, hi]]) => [key, lo + ((hi - lo) * i) / 20]));
      for (const set of [at, ...Object.entries(at).map(([key, v]) => ({ [key]: v }))]) {
        const s = { ...lab.defaultState(), ...set };
        const c = lab.compute(s);
        assert.ok(c.gap < lab.gapLimit, `${id} at ${JSON.stringify(set)}: ${c.gap}`);
        assert.doesNotMatch(lab.readout(s, c) + lab.liveRows(s, c), /undefined|NaN|Infinity/, `${id} at ${JSON.stringify(set)}`);
        assert.ok(lab.coach(s, c).body);
      }
    }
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
    for (const section of NOTES[unit].sections) assert.ok(html.includes(`id="${section.id}"`), section.id);
    for (const m of html.matchAll(/\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)/g)) assert.doesNotThrow(() => katex.renderToString(m[1] ?? m[2], { throwOnError: true, strict: 'ignore' }));
    for (const ex of Object.values(SETUPS[unit]).flat()) {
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
      const said = JSON.stringify(render(inst).text ?? text);
      assert.doesNotMatch([said, ...p.steps(inst.$)].join(' ').replace(/\$[^$]+\$/g, ''), /\\times|\^\{|\\frac|\$/, `${p.id} has TeX outside dollars`);
      for (const [key, v] of Object.entries(p.vars)) if (v.type === 'range' && v.unit) assert.match(said, new RegExp(`\\d ${v.unit}`), `${p.id} leaves out the unit of ${key}`);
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
        assert.ok(Number.isFinite(want) && want !== 0, `${p.id} ${part.id}: ${want}`);
        near(want, other[part.id], p.slack ?? 1e-3, `${p.id} ${part.id}`);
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
  for (const p of PROBLEMS) if (p.lab) assert.ok(!p.parts.some((x) => GIVEN[p.lab]?.includes(x.id)), p.id);
});

test('each problem carries one case worked apart from the code', () => {
  for (const p of PROBLEMS) {
    const [k] = p.cases || [];
    assert.ok(k?.src, `${p.id} has no case`);
    const { $ } = instance(p, 0);
    for (const [key, v] of Object.entries(k.v)) assert.equal($[key], v, `${p.id} opens on its case`);
    for (const key of Object.keys(p.vars || {})) assert.ok(key in k.v, `${p.id} leaves ${key} out of its case`);
    for (const part of p.parts) {
      if (part.kind === 'choice') assert.equal(part.correct($), k.want[part.id], `${p.id} ${part.id}`);
      else near(part.get($), k.want[part.id], 2e-3, `${p.id} ${part.id} against its case`);
    }
  }
});

test('each unit has enough practice of every kind', () => {
  for (const { id } of EXAMS) {
    const bank = PROBLEMS.filter((p) => p.exam === id);
    const share = (f) => bank.filter(f).length / bank.length;
    assert.ok(bank.length >= 18, `${id}: ${bank.length} problems`);
    assert.ok(share((p) => p.kind === 'conceptual') >= 0.25, `${id}: conceptual`);
    assert.ok(share((p) => p.parts.length > 1) >= 1 / 3, `${id}: multi-part ${share((p) => p.parts.length > 1)}`);
    assert.ok(bank.filter((p) => p.level === 3).length >= 4, `${id}: level 3`);
    for (const p of bank) {
      const numeric = p.parts.filter((x) => x.kind !== 'choice');
      if (numeric.length) assert.ok(numeric.reduce((n, x) => n + (x.traps?.length || 0), 0) >= 2, `${p.id}: traps`);
    }
    for (const p of bank) for (let seed = 0; seed < 30; seed++) assert.doesNotMatch(JSON.stringify(render(instance(p, seed))), /(^|[^\d.,])1 (Suns|years|steps|times|days)\b/, p.id);
    assert.ok(Object.values(SETUPS[id]).flat().length >= 6, `${id}: examples`);
  }
});

test('a trap is never the right answer', () => {
  const same = new Set();
  for (const p of PROBLEMS) for (let seed = 0; seed < 30; seed++) {
    const { $ } = instance(p, seed);
    for (const part of p.parts) for (const t of part.traps || []) {
      const wrong = typeof (t.get ?? t[0]) === 'function' ? (t.get ?? t[0])($) : null;
      if (wrong !== null && Number.isFinite(wrong) && Math.abs(wrong / part.get($) - 1) <= (part.tol || 0.02)) same.add(`${p.id} ${part.id}: ${t[1] ?? t.why} ${JSON.stringify($)}`);
    }
  }
  assert.deepEqual([...same], []);
});

test('problems that carry saved progress keep their ids', () => {
  const live = { u1: 11, u2: 10, u3: 10, u4: 11 };
  const ids = new Set(PROBLEMS.map((p) => p.id));
  assert.equal(ids.size, PROBLEMS.length, 'an id is used twice');
  for (const [unit, n] of Object.entries(live)) for (let i = 1; i <= n; i++) assert.ok(ids.has(`${unit}.${i}`), `${unit}.${i}`);
  for (const id of ['color', 'size', 'lines', 'orbit', 'balance', 'cluster', 'dwarf', 'squeeze']) assert.ok(LAB_META[id], id);
});

test('a time said again in days or years is the same time', () => {
  const size = { '': 1, 'thousand ': 1e3, 'million ': 1e6, 'billion ': 1e9 };
  const unit = { days: 86400, years: 3.156e7 };
  let seen = 0;
  for (const p of PROBLEMS) for (let seed = 0; seed < 30; seed++) for (const step of p.steps(instance(p, seed).$)) {
    const m = step.match(/([\d.]+)(?:\\times10\^\{(\d+)\})?\$ s, or (?:about )?([\d.,]+) (thousand |million |billion |)(days|years)/);
    if (!m) continue;
    seen++;
    near(m[1] * 10 ** (m[2] || 0), m[3].replace(/,/g, '') * size[m[4]] * unit[m[5]], 0.03, `${p.id}: ${step}`);
  }
  assert.ok(seen > 100, `only ${seen} found`);
});

test('the units point to the next one by its place, and give one limit for a star’s light', () => {
  for (const [i, { id, n }] of EXAMS.entries()) if (EXAMS[i + 1]) assert.ok(read(NOTES[id]).includes(`Next is Unit ${n + 1}:`), `${id} does not lead on to Unit ${n + 1}`);
  for (const id of ['u5', 'u8']) assert.match(read(NOTES[id]), /about 38,000 Suns of light for each Sun of mass/, id);
});

test('the right answer is not always the first one listed', () => {
  let [first, all] = [0, 0];
  for (const p of PROBLEMS) {
    for (const seed of [1, 2, 3, 4]) {
      const inst = instance(p, seed);
      for (const part of p.parts.filter((x) => x.kind === 'choice')) {
        const options = typeof part.options === 'function' ? part.options(inst.$) : part.options;
        if (options.length < 3) continue;
        all += 1;
        first += options[0].value === part.correct(inst.$) ? 1 : 0;
      }
    }
  }
  assert.ok(all > 100 && first / all < 0.45, `${first} of ${all} right answers come first`);
});
