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
import { build, grade, instance, render } from '../src/problems/engine.js';
import { PROBLEMS, problemsForExam } from '../src/problems/index.js';
import { PRINCIPLES } from '../src/problems/principles.js';
import { clashes, recorder } from './canvas.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b)), `${what}: ${a} against ${b}`);
const labs = Object.keys(LAB_META);
const read = (set) => fs.readFileSync(new URL(`../src/notes/content/${set.file}`, import.meta.url), 'utf8');
/** The space the panels leave on a phone and on a laptop. */
const SCREENS = { phone: [376, 262], laptop: [590, 690] };

/** Every scenario, and each slider from end to end, alone and together. */
async function* states(id) {
  const lab = await loadLab(id);
  for (const sc of lab.scenarios) {
    const s = lab.defaultState();
    lab.applyScenario(sc.id, s);
    yield [lab, s, sc.id];
  }
  for (const sc of lab.scenarios.slice(0, 2)) {
    for (let i = 0; i <= 10; i++) {
      const at = Object.fromEntries(lab.sliders.map(({ key, min, max }) => [key, min + ((max - min) * i) / 10]));
      for (const set of [at, ...Object.entries(at).map(([key, v]) => ({ [key]: v }))]) {
        const s = lab.defaultState();
        lab.applyScenario(sc.id, s);
        yield [lab, Object.assign(s, set), `${sc.id} with ${JSON.stringify(set)}`];
      }
    }
  }
}

test('each lab has a route and agrees with its second method on every scenario and slider', async () => {
  assert.deepEqual(EXAMS.flatMap((e) => e.labs), labs);
  for (const id of labs) {
    assert.equal(parseRoute(courseHash(LAB_META[id].exam, id)).labId, id);
    for await (const [lab, s, what] of states(id)) {
      const c = lab.compute(s);
      assert.ok(c.gap < lab.gapLimit, `${id}, ${what}: ${c.gap}`);
      assert.doesNotMatch(lab.readout(s, c) + lab.liveRows(s, c) + JSON.stringify(lab.coach(s, c)), /undefined|NaN|Infinity|null/, `${id}, ${what}`);
      assert.ok(lab.coach(s, c).body);
    }
  }
});

test('no words touch or leave the picture, on a phone and on a laptop', async () => {
  for (const id of labs) {
    for await (const [lab, s, what] of states(id)) {
      const c = lab.compute(s);
      for (const [screen, [w, h]] of Object.entries(SCREENS)) {
        const open = recorder(w, h);
        lab.draw(open.canvas, s, c, {});
        assert.deepEqual(clashes(open, w, h), [], `${id} on a ${screen}, ${what}`);
        assert.ok(lab.hand.grips.length, `${id} has something to drag, ${what}`);
        assert.doesNotMatch(open.texts.map((x) => x.t).join(' '), /undefined|NaN|Infinity/, `${id}, ${what}`);
        const blind = recorder(w, h);
        lab.draw(blind.canvas, s, c, { blind: true });
        assert.deepEqual(clashes(blind, w, h), [], `${id} blind on a ${screen}, ${what}`);
        assert.ok(blind.marks() > 3 && blind.marks() < open.marks(), `${id} blind draws less, ${what}`);
        assert.equal(lab.hand.grips.length, 0, `${id} blind cannot be dragged`);
      }
    }
  }
});

test('dragging changes the state, keeps every slider in its range, and never breaks a lab', async () => {
  for (const id of labs) {
    const lab = await loadLab(id);
    const [w, h] = SCREENS.phone;
    for (const sc of lab.scenarios) {
      const s = lab.defaultState();
      lab.applyScenario(sc.id, s);
      lab.draw(recorder(w, h).canvas, s, lab.compute(s), {});
      for (const g of [...lab.hand.grips]) {
        const before = JSON.stringify(s);
        assert.ok(lab.hand.near(s, g.x, g.y), `${id}/${sc.id}`);
        let moved = false;
        for (const [dx, dy] of [[12, 9], [-25, 4], [6, -40], [400, 300], [-400, -300]]) {
          lab.hand.move(s, g.x + dx, g.y + dy);
          moved ||= JSON.stringify(s) !== before;
          for (const { key, min, max } of lab.sliders) assert.ok(s[key] >= min - 1e-9 && s[key] <= max + 1e-9, `${id}/${sc.id} ${key} = ${s[key]}`);
          assert.ok(lab.compute(s).gap < lab.gapLimit, `${id}/${sc.id} after a drag`);
        }
        assert.ok(moved, `${id}/${sc.id}: a handle does nothing`);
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
    assert.doesNotMatch(html.replace(/<[^>]+>/g, ' '), /\b(simply|just|very|basically)\b/i, `${unit} has filler`);
    assert.match(html, /What the model leaves out/);
    assert.ok((html.match(/<figure/g) || []).length >= 2, `${unit} has figures`);
    assert.ok((html.match(/class="box fix"/g) || []).length >= 3, `${unit} names mistakes`);
    assert.doesNotMatch(html, /<!-- fig:\w+ --><!--/, `${unit} has a figure that is not drawn`);
    assert.equal(NOTES[unit].sections.length, (html.match(/<section/g) || []).length, unit);
    for (const section of NOTES[unit].sections) assert.ok(html.includes(`id="${section.id}"`), section.id);
    for (const m of html.matchAll(/\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)/g)) assert.doesNotThrow(() => katex.renderToString((m[1] ?? m[2]).replace(/&lt;/g, '<').replace(/&gt;/g, '>'), { throwOnError: true, strict: 'ignore' }), m[0]);
    const list = Object.values(SETUPS[unit]).flat();
    assert.ok(list.length >= 6, `${unit} has ${list.length} examples that open in a lab`);
    for (const ex of list) {
      assert.ok(html.includes(`Worked example · ${ex.tag}</span>`), ex.tag);
      const lab = await loadLab(ex.lab);
      const s = lab.defaultState();
      lab.applyScenario(ex.scenario, s);
      ex.setup?.(s);
      for (const [key, [got, want]] of Object.entries(ex.read(lab.compute(s)))) near(got, want, 0.01, `${ex.tag} ${key}`);
    }
  }
});

test('each unit has the practice the standard asks for', () => {
  for (const { id } of EXAMS) {
    const list = problemsForExam(id);
    const conceptual = list.filter((p) => p.kind === 'conceptual');
    assert.ok(list.length >= 18, `${id}: ${list.length} problems`);
    assert.ok(conceptual.length >= list.length / 4, `${id}: ${conceptual.length} conceptual`);
    assert.ok(list.filter((p) => p.parts.length > 1).length >= list.length / 3, `${id}: several parts`);
    assert.ok(list.filter((p) => p.level === 3).length >= 4, `${id}: hard ones`);
    for (const p of list) {
      assert.ok(p.hints.length >= 2, p.id);
      assert.ok(p.cases.length, `${p.id} has a cited case`);
      assert.ok(PRINCIPLES[p.principles[0]], p.id);
      if (p.parts.some((x) => x.kind === 'numeric')) assert.ok(p.parts.reduce((n, x) => n + (x.traps?.length || 0), 0) >= 2, `${p.id} names two mistakes`);
    }
  }
  assert.equal(new Set(PROBLEMS.map((p) => p.title)).size, PROBLEMS.length, 'two problems share a title');
});

test('each worked case comes out, by numbers found away from this code', () => {
  for (const p of PROBLEMS) {
    for (const { src, v, want } of p.cases) {
      const { $ } = build(p, v);
      for (const [id, value] of Object.entries(want)) {
        const part = p.parts.find((x) => x.id === id);
        if (part.kind === 'choice') assert.equal(part.correct($), value, `${p.id}, ${src}`);
        else near(part.get($), value, 0.012, `${p.id} ${id}, ${src}`);
      }
    }
  }
});

test('each answer is found a second way, and right and wrong answers are told apart', async () => {
  for (const p of PROBLEMS) {
    assert.ok(sectionForProblem(p).section, p.id);
    const traps = new Map();
    for (let seed = 0; seed < 30; seed++) {
      const inst = instance(p, seed);
      const shown = render(inst);
      const text = JSON.stringify(shown);
      const said = JSON.stringify(shown.text);
      const prose = [said, ...p.steps(inst.$), ...p.hints, ...shown.parts.flatMap((x) => [x.label ?? '', ...(x.options || []).flatMap((o) => [o.label, o.why ?? ''])])].join(' ');
      assert.doesNotMatch(prose.replace(/\$[^$]+\$/g, ''), /\\[a-z]+\{|\^\{|\\times|\$/, `${p.id} has TeX outside dollars`);
      assert.doesNotMatch(prose, /(?<![\d.,])1 (Suns|Earths|times|years|days)\b|\de[+-]\d|—/, p.id);
      for (const [key, v] of Object.entries(p.vars)) if (v.type === 'range' && v.unit) assert.ok(said.includes(`${inst.T[key]} ${v.unit}`) || said.includes(`${inst.T[key]}${v.unit}`), `${p.id} leaves out the unit of ${key}`);
      assert.doesNotMatch(text + p.steps(inst.$).join(), /undefined|NaN|Infinity|\[object/, p.id);
      for (const tex of prose.matchAll(/\$([^$]+)\$/g)) assert.doesNotThrow(() => katex.renderToString(tex[1], { throwOnError: true, strict: 'ignore' }), `${p.id}: ${tex[1]}`);
      const other = p.second?.(inst.$);
      for (const part of p.parts) {
        if (part.kind === 'choice') {
          const right = part.correct(inst.$);
          assert.ok(part.options.some((o) => o.value === right), p.id);
          for (const o of part.options) {
            assert.ok(o.why, `${p.id} ${o.value}`);
            assert.equal(grade(part, inst.$, o.value).correct, o.value === right, `${p.id} ${o.value}`);
          }
          continue;
        }
        const want = part.get(inst.$);
        assert.ok(Number.isFinite(want), p.id);
        near(want, other[part.id], 2e-3, `${p.id} ${part.id}`);
        assert.equal(grade(part, inst.$, String(want)).correct, true, p.id);
        assert.equal(grade(part, inst.$, String(want * 1.3)).correct, false, p.id);
        (part.traps || []).forEach(([f, why], i) => {
          const key = `${part.id} trap ${i + 1}, "${why}"`;
          const wrong = f(inst.$);
          assert.ok(Number.isFinite(wrong), `${p.id} ${key}`);
          const caught = !grade(part, inst.$, String(wrong)).correct;
          const [n, all] = traps.get(key) || [0, 0];
          traps.set(key, [n + caught, all + 1]);
        });
      }
      if (p.sim) {
        const lab = await loadLab(p.lab);
        const s = lab.defaultState();
        lab.applyScenario(p.sim.scenario, s);
        p.sim.setup(s, inst.$);
        for (const [id, got] of Object.entries(p.sim.read(lab.compute(s), s, inst.$))) near(got, p.parts.find((x) => x.id === id).get(inst.$), 3e-3, `${p.id} in the lab`);
      }
    }
    for (const [key, [n, all]] of traps) assert.ok(n >= 0.75 * all, `${p.id} ${key} lands on the answer`);
  }
});

test('a picture drawn for an open problem does not write the answer', async () => {
  for (const p of PROBLEMS.filter((x) => x.sim)) {
    const lab = await loadLab(p.lab);
    for (let seed = 1; seed < 8; seed++) {
      const { $ } = instance(p, seed);
      const s = lab.defaultState();
      lab.applyScenario(p.sim.scenario, s);
      p.sim.setup(s, $);
      const blind = recorder(...SCREENS.laptop);
      lab.draw(blind.canvas, s, lab.compute(s), { blind: true });
      assert.ok(!p.parts.some((x) => x.kind === 'numeric' && lab.sliders.some((q) => q.key === x.id)), `${p.id} asks for a slider`);
      assert.ok(blind.texts.filter((x) => /\d/.test(x.t)).length <= (lab.blindNumbers ?? 0), `${p.id}: ${blind.texts.map((x) => x.t).join(' | ')}`);
    }
  }
});

test('no problem prints its own answer, and the blow that made the Moon cannot give more heat than the fall sets free', () => {
  // A first step at one unit, by name: a quarter share, straight down, and the Earth's own place.
  const plain = new Set(['u3.8 t', 'u6.15 w', 'u7.1 T']);
  for (const p of PROBLEMS) {
    for (let seed = 0; seed < 40; seed++) {
      const inst = instance(p, seed);
      const given = (render(inst).text.replace(/(?<=\d),(?=\d{3})/g, '').match(/\d+(\.\d+)?/g) || []).map(Number);
      for (const part of p.parts.filter((x) => x.kind === 'numeric' && !plain.has(`${p.id} ${x.id}`))) {
        const want = part.get(inst.$);
        assert.ok(!given.some((n) => Math.abs(n - want) <= 1e-9 * Math.abs(want)), `${p.id} ${part.id} = ${want} stands in the question`);
      }
    }
  }
  const blow = PROBLEMS.find((p) => p.id === 'u7.18');
  for (const m of [0.1, 0.16]) {
    const { $ } = build(blow, { m });
    const [v, T] = blow.parts.map((x) => x.get($));
    // In the frame of the centre of mass the energy is half of the reduced mass times the speed squared.
    near(T * 1000, (0.5 * (0.9 * m) * (v * 1000) ** 2) / (0.9 + m) ** 2, 1e-6, 'heat of the blow');
  }
});
