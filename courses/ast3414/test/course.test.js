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
import { build, choiceOptions, grade, instance, render, sig } from '../src/problems/engine.js';
import { PROBLEMS } from '../src/problems/index.js';
import { PRINCIPLES } from '../src/problems/principles.js';
import { GIVEN, SWEEPS } from './sweeps.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b), 1e-300), `${what}: ${a} against ${b}`);
const labs = Object.keys(LAB_META);
const read = (set) => fs.readFileSync(new URL(`../src/notes/content/${set.file}`, import.meta.url), 'utf8');
const plain = (x) => JSON.stringify(x);

/** A canvas that only remembers the words drawn on it, and where. */
function paper(w, h) {
  const words = [];
  const ctx = new Proxy({ font: '12px', textAlign: 'left', globalAlpha: 1 }, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'measureText') return (s) => ({ width: 6 * String(s).length });
      if (k === 'fillText') return (s, x, y) => { assert.ok(Number.isFinite(x) && Number.isFinite(y), `"${s}" is drawn nowhere`); words.push(String(s)); };
      if (k === 'createRadialGradient' || k === 'createLinearGradient') return (...a) => { assert.ok(a.every(Number.isFinite), 'gradient'); return { addColorStop() {} }; };
      if (k === 'arc') return (...a) => assert.ok(a.slice(0, 3).every(Number.isFinite) && a[2] >= 0, `arc ${a}`);
      if (k === 'createImageData') return (a, b) => ({ data: new Uint8ClampedArray(a * b * 4), width: a, height: b });
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; },
  });
  return { canvas: { clientWidth: w, clientHeight: h, width: 0, height: 0, dataset: {}, getContext: () => ctx }, words };
}
globalThis.devicePixelRatio ??= 1;
globalThis.document ??= undefined;

test('each lab has a route and agrees with its second method on every scenario and slider', async () => {
  assert.deepEqual(EXAMS.flatMap((e) => e.labs), labs);
  for (const id of labs) {
    assert.equal(parseRoute(courseHash(LAB_META[id].exam, id)).labId, id);
    const lab = await loadLab(id);
    assert.equal(lab.title, LAB_META[id].title, id);
    for (const sc of lab.scenarios) {
      const s = lab.defaultState();
      lab.applyScenario(sc.id, s);
      const c = lab.compute(s);
      assert.ok(c.gap < lab.gapLimit, `${id}/${sc.id}: ${c.gap}`);
      for (const [w, h] of [[1280, 800], [390, 500]]) for (const blind of [false, true]) lab.draw(paper(w, h).canvas, s, c, { blind });
    }
    for (let i = 0; i <= 12; i++) {
      const at = Object.fromEntries(Object.entries(SWEEPS[id]).map(([key, [lo, hi]]) => [key, lo + ((hi - lo) * i) / 12]));
      for (const set of [at, ...Object.entries(at).map(([key, v]) => ({ [key]: v }))]) {
        const s = lab.defaultState();
        lab.applyScenario(lab.scenarios[0].id, s);
        Object.assign(s, set);
        const c = lab.compute(s);
        assert.ok(c.gap < lab.gapLimit, `${id} at ${plain(set)}: ${c.gap}`);
        assert.doesNotMatch(lab.readout(s, c) + lab.liveRows(s, c), /undefined|NaN|Infinity/, `${id} at ${plain(set)}`);
        assert.ok(lab.coach(s, c).body);
        lab.draw(paper(390, 500).canvas, s, c, {});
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
      assert.deepEqual(outcomes(p, r.before, r.after), p.expect, `${p.id} ${plain(r.before)} ${plain(r.after)}`);
    }
  }
});

test('the notes hold every section, their TeX parses, and their examples match the labs', async () => {
  for (const { id: unit } of EXAMS) {
    const html = read(NOTES[unit]);
    assert.doesNotMatch(html, /—/, `${unit} has an em dash`);
    assert.doesNotMatch(html.replace(/<[^>]+>/g, ' '), /\b(simply|just|very|basically)\b|important to note/i, `${unit} has filler`);
    for (const section of NOTES[unit].sections) {
      assert.ok(html.includes(`id="${section.id}"`), section.id);
      if (section.ch.length) {
        const part = html.split(`id="${section.id}"`)[1].split('</section>')[0];
        assert.match(part, /class="lead-in"/, `${unit} ${section.id} has no opening question`);
        assert.match(part, /Worked example ·[\s\S]*?<ol>/, `${unit} ${section.id} has no worked example in steps`);
        assert.match(part, /Common mistake ·/, `${unit} ${section.id} names no mistake`);
      }
    }
    assert.match(html, /What the model leaves out/, unit);
    for (const m of html.matchAll(/\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)/g)) assert.doesNotThrow(() => katex.renderToString((m[1] ?? m[2]).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'), { throwOnError: true, strict: 'ignore' }), m[0]);
    const list = Object.values(SETUPS[unit]).flat();
    assert.ok(list.length >= 6, `${unit} opens ${list.length} examples in a lab`);
    for (const [section, set] of Object.entries(SETUPS[unit])) for (const ex of set) {
      assert.ok(html.split(`id="${section}"`)[1].split('</section>')[0].includes(`Worked example · ${ex.tag}</span>`), `${unit} ${section} ${ex.tag}`);
      const lab = await loadLab(ex.lab);
      const s = lab.defaultState();
      lab.applyScenario(ex.scenario, s);
      ex.setup?.(s);
      const c = lab.compute(s);
      for (const [key, [got, want]] of Object.entries(ex.read(c, s))) near(got, want, 0.006, `${ex.tag} ${key}`);
      lab.draw(paper(390, 500).canvas, s, c, {});
    }
  }
});

test('each unit has enough practice, of every kind', () => {
  for (const { id } of EXAMS) {
    const set = PROBLEMS.filter((p) => p.exam === id);
    const choiceOnly = set.filter((p) => p.parts.every((x) => x.kind === 'choice'));
    assert.ok(set.length >= 18, `${id}: ${set.length}`);
    assert.ok(choiceOnly.length >= set.length / 4, `${id}: ${choiceOnly.length} conceptual`);
    assert.ok(set.filter((p) => p.parts.length > 1).length >= set.length / 3, `${id}: parts`);
    assert.ok(set.filter((p) => p.level === 3).length >= 4, `${id}: hardest`);
    assert.equal(new Set(set.map((p) => p.title)).size, set.length);
  }
});

// Each answer is found a second way, and right and wrong answers are told apart.
for (const p of PROBLEMS) {
  test(`problem ${p.id}`, async () => {
    assert.ok(sectionForProblem(p)?.section, p.id);
    assert.ok(PRINCIPLES[p.principles[0]], `${p.id} principle`);
    assert.ok(p.hints.length >= 2, p.id);
    const numeric = p.parts.filter((x) => x.kind === 'numeric');
    if (numeric.length) assert.ok(numeric.reduce((n, x) => n + (x.traps?.length || 0), 0) >= 2, `${p.id} names fewer than two slips`);
    assert.ok(p.cases.length, `${p.id} has no version worked by hand`);
    for (const k of p.cases) {
      const { $ } = build(p, k.v);
      assert.ok(p.valid($), `${p.id} hand case is not valid`);
      assert.deepEqual(Object.keys(k.want).sort(), p.parts.map((x) => x.id).sort(), `${p.id} hand case misses a part`);
      for (const part of p.parts) part.kind === 'choice' ? assert.equal(part.correct($), k.want[part.id], p.id) : near(part.get($), k.want[part.id], 0.005, `${p.id} ${part.id} by hand`);
    }
    for (let seed = 0; seed < 25; seed++) {
      const inst = instance(p, seed);
      const shown = render(inst);
      const text = plain(shown);
      const steps = p.steps(inst.$);
      const loose = [plain(shown.text), plain(shown.parts), ...p.hints, ...steps].join(' ').replace(/\$[^$]+\$/g, '');
      assert.doesNotMatch(loose, /\\\\?(times|frac|sqrt|text|lambda)|\^\{|\$/, `${p.id} has TeX outside dollars`);
      assert.doesNotMatch(loose, /\d{9,}|\d\.\d{5,}|\b1 (Suns|years|days|photons)\b|—/, `${p.id} prints an ugly number: ${loose.match(/.{20}(\d{9,}|\d\.\d{5,}|\b1 (Suns|years|days|photons)\b|—).{10}/)?.[0]}`);
      for (const [key, v] of Object.entries(p.vars)) if (v.type === 'range' && v.unit) assert.match(plain(shown.text), new RegExp(`\\d ?${v.unit}`), `${p.id} leaves out the unit of ${key}`);
      assert.doesNotMatch(text + steps.join(' '), /undefined|NaN|Infinity|\[object/, p.id);
      for (const tex of [shown.text, ...steps, ...shown.hints].join(' ').matchAll(/\$([^$]+)\$/g)) assert.doesNotThrow(() => katex.renderToString(tex[1], { throwOnError: true, strict: 'ignore' }), `${p.id} ${tex[1]}`);
      const other = p.second?.(inst.$);
      for (const part of p.parts) {
        if (part.kind === 'choice') {
          const right = part.correct(inst.$);
          const options = choiceOptions(part, inst.$);
          assert.ok(options.some((o) => o.value === right), `${p.id} has no right option`);
          for (const o of options) {
            assert.ok(o.why, `${p.id} ${o.value}`);
            assert.equal(grade(part, inst.$, o.value).correct, o.value === right, `${p.id} ${o.value}`);
          }
          continue;
        }
        const want = part.get(inst.$);
        assert.ok(other && part.id in other, `${p.id} ${part.id} has no second method`);
        near(want, other[part.id], p.loose?.[part.id] ?? 2e-3, `${p.id} ${part.id}`);
        assert.equal(grade(part, inst.$, String(want)).correct, true, `${p.id} ${part.id}`);
        assert.equal(grade(part, inst.$, sig(want)).correct, true, `${p.id} ${part.id} rounded to ${sig(want)}`);
        assert.equal(grade(part, inst.$, String(want * 1.3)).correct, false, p.id);
        for (const [f, says] of part.traps || []) {
          const slip = f(inst.$);
          if (!Number.isFinite(slip)) continue;
          assert.equal(grade(part, inst.$, String(slip)).correct, false, `${p.id} ${part.id} takes a slip for the answer: ${says} (${slip} for ${want})`);
        }
      }
      if (p.sim) {
        const lab = await loadLab(p.lab);
        const s = lab.defaultState();
        lab.applyScenario(p.sim.scenario, s);
        p.sim.setup(s, inst.$);
        const c = lab.compute(s);
        for (const [id, got] of Object.entries(p.sim.read(c, inst.$))) near(got, p.parts.find((x) => x.id === id).get(inst.$), 5e-3, `${p.id} ${id} in the lab`);
        // While the problem is open, no answer is written on the picture.
        const sheet = paper(390, 500);
        lab.draw(sheet.canvas, s, c, { blind: true });
        const said = sheet.words.join(' | ');
        for (const part of numeric) { const a = sig(part.get(inst.$)); if (a.replace(/\D/g, '').length >= 3) assert.ok(!said.includes(a), `${p.id} shows its answer ${a}: ${said}`); }
      }
    }
  });
}

test('a problem that asks for what a lab shows on a slider opens no lab', () => {
  for (const p of PROBLEMS) if (p.lab) assert.ok(!p.parts.some((x) => GIVEN[p.lab]?.includes(x.id)), p.id);
});

test('words that mislead stay out', () => {
  const dir = new URL('../src/', import.meta.url);
  const files = ['notes/content', 'problems', 'labs'].flatMap((d) => fs.readdirSync(new URL(`${d}/`, dir)).map((f) => `${d}/${f}`));
  // Heat is what flows. The thing a thermometer reads is a temperature.
  const heat = /\b(same|such|given|one|this|that|lower|higher|known|end|its) heat\b(?! up)|\bheat (was|had|fell|falls|goes|of your)\b/i;
  for (const f of files) {
    const text = fs.readFileSync(new URL(f, dir), 'utf8');
    const hit = heat.exec(text);
    assert.ok(!hit, `${f}: "${hit?.[0]}" should be a temperature`);
    assert.ok(!/square equation/.test(text), `${f}: say quadratic equation`);
  }
});

test('a lab says things that fit the moment shown', async () => {
  const lab = await loadLab('glow');
  for (const id of lab.scenarios.map((x) => x.id)) {
    const s = lab.defaultState();
    lab.applyScenario(id, s);
    const c = lab.compute(s);
    if (/411/.test(lab.coach(s, c).body)) near(c.cc, 411, 0.1, `glow ${id}: photons in 1 cm³`);
  }
});

test('the number a problem prints is the number it uses', () => {
  const P = PROBLEMS.find((p) => p.title === 'The smallest allowed ball');
  for (let k = 0; k < 12; k++) {
    const q = instance(P, k);
    const shown = Number(/Hubble distance c\/\D+([\d.]+) billion/.exec(render(q).text)[1]);
    near(P.parts[0].get(q.$) * Math.sqrt(q.$.ok), shown, 0.001, 'c/H₀');
  }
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
