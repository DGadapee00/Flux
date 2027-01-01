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
import { PRINCIPLES } from '../src/problems/principles.js';
import { courseStore, memoryStorage } from '../src/storage.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b)) || Math.abs(a - b) < 1e-30, `${what}: ${a} against ${b}`);
const labs = Object.keys(LAB_META);
const read = (set) => fs.readFileSync(new URL(`../src/notes/content/${set.file}`, import.meta.url), 'utf8');
const EMPTY = /undefined|NaN|Infinity|\[object|–<\/span>/;

/** A canvas that remembers the words drawn on it. */
function paper(w, h) {
  const said = [];
  const ctx = new Proxy({}, {
    get: (t, k) => (k in t ? t[k] : k === 'measureText' ? (s) => ({ width: String(s).length * 6.2 }) : k.startsWith?.('create') ? () => ({ addColorStop(_, c) { assert.doesNotMatch(String(c), /NaN|undefined/); } }) : k === 'fillText' ? (s, x, y) => { assert.ok(Number.isFinite(x) && Number.isFinite(y), `"${s}" has no place`); said.push(String(s)); } : ['arc', 'lineTo', 'moveTo', 'fillRect'].includes(k) ? (...a) => assert.ok(a.slice(0, 4).every(Number.isFinite), `${k} ${a}`) : () => {}),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  return { canvas: { clientWidth: w, clientHeight: h, width: w, height: h, dataset: {}, getContext: () => ctx }, said };
}
const draw = (lab, s, blind, [w, h] = [580, 700]) => { const p = paper(w, h); lab.draw(p.canvas, s, lab.compute(s), { blind }); return p.said; };

test('the ids that saved progress uses are still here', () => {
  const ids = new Set(PROBLEMS.map((p) => p.id));
  const old = { u1: ['1.gamma', '2.time', '3.contracted', 'concept'], u2: ['1.energy', '2.kinetic', '3.stopping', 'concept'], u3: ['1.wavelength', '2.speed', '3.momentum', 'concept'], u4: ['1.photon', '2.wavelength', '3.upperenergy', 'concept'] };
  const home = { u1: 'relativity', u2: 'photoelectric', u3: 'matter-wave', u4: 'hydrogen' };
  for (const { id } of EXAMS) for (const p of old[id] || []) assert.ok(ids.has(`${id}.${p}`), `${id}.${p}`);
  for (const [u, l] of Object.entries(home)) if (NOTES[u]) assert.equal(LAB_META[l].exam, u);
  assert.equal(courseStore(memoryStorage()).exportJSON().courseId, 'modern');
  assert.equal(ids.size, PROBLEMS.length);
});

test('each lab has a route and agrees with its second method on every scenario and slider', async () => {
  assert.deepEqual(EXAMS.flatMap((e) => e.labs), labs);
  for (const id of labs) {
    assert.equal(parseRoute(courseHash(LAB_META[id].exam, id)).labId, id);
    const lab = await loadLab(id);
    assert.equal(lab.id, id);
    assert.equal(lab.exam, LAB_META[id].exam);
    assert.equal(lab.title, LAB_META[id].title);
    const check = (s, why) => {
      const c = lab.compute(s);
      assert.ok(c.gap < lab.gapLimit, `${id} ${why}: ${c.gap}`);
      assert.doesNotMatch(lab.readout(s, c) + lab.liveRows(s, c) + lab.law(s, c).join(''), EMPTY, `${id} ${why}`);
      const talk = lab.coach(s, c);
      assert.ok(talk.title && talk.body);
      assert.doesNotMatch(talk.body, /undefined|NaN/);
      draw(lab, s, false);
    };
    for (const sc of lab.scenarios) {
      const s = lab.defaultState();
      lab.applyScenario(sc.id, s);
      check(s, sc.id);
      draw(lab, s, false, [370, 250]);
      for (const slide of lab.sliderList) {
        const values = slide.options ? slide.options.map(([v]) => v) : Array.from({ length: 13 }, (_, i) => { const v = slide.min + ((slide.max - slide.min) * i) / 12; return slide.step >= 1 ? Math.round(v) : v; });
        for (const v of values) check({ ...s, [slide.key]: v }, `${sc.id} ${slide.key}=${v}`);
      }
    }
  }
});

test('something can be held in every lab, and with the answers hidden no result is drawn', async () => {
  for (const id of labs) {
    const lab = await loadLab(id);
    for (const sc of lab.scenarios) {
      const s = lab.defaultState();
      lab.applyScenario(sc.id, s);
      for (const size of [[580, 700], [370, 250]]) {
        draw(lab, s, false, size);
        const grips = lab.hand.grips();
        assert.ok(grips.length, `${id}/${sc.id} has nothing to hold`);
        for (const g of grips) {
          assert.ok(g.x > -5 && g.y > -5 && g.x < size[0] + 5 && g.y < size[1] + 5, `${id}/${sc.id} ${g.name} is off the picture: ${g.x}, ${g.y}`);
          for (const [dx, dy] of [[9999, 9999], [-9999, -9999], [30, -30]]) {
            const to = { ...s };
            draw(lab, to, false, size);
            assert.ok(lab.hand.near(to, g.x, g.y));
            lab.hand.move(to, g.x + dx, g.y + dy);
            assert.ok(lab.compute(to).gap < lab.gapLimit, `${id} ${g.name} dragged by ${dx}`);
            draw(lab, to, false, size);
          }
        }
      }
      // Nothing that changes with the hidden result may be written. So numbers on a blind picture must be given ones.
      const shown = draw(lab, s, true);
      const given = new Set(lab.sliderList.map(({ key, log }) => (log ? 10 ** s[key] : s[key])).filter(Number.isFinite).flatMap((v) => [v, Math.abs(v)]).map((v) => Number(v.toPrecision(3))));
      for (const t of shown) for (const m of t.replace(/[\s ]/g, '').matchAll(/=(−?[\d.]+)/g)) assert.ok(given.has(Number(m[1].replace('−', '-'))), `${id}/${sc.id} gives away "${t}"`);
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
      p.prep?.(s);
      const was = JSON.stringify(s);
      const then = structuredClone(s);
      p.apply(then);
      assert.notEqual(JSON.stringify(then), was, `${p.id} changes nothing, so the lab already shows the answer`);
      const r = run(lab, s, p);
      assert.deepEqual(outcomes(p, r.before, r.after), p.expect, p.id);
    }
  }
});

test('the notes hold every section, their TeX parses, and their examples match the labs', async () => {
  for (const { id: unit } of EXAMS) {
    const html = read(NOTES[unit]);
    assert.doesNotMatch(html.replace(/<svg[\s\S]*?<\/svg>/g, ''), /—|\bsimply\b|\bbasically\b|undefined/i, `${unit}`);
    for (const section of NOTES[unit].sections) assert.ok(html.includes(`id="${section.id}"`), section.id);
    for (const box of ['ex', 'key', 'why', 'fix', 'out']) assert.ok(html.includes(`class="box ${box}"`), `${unit} has no ${box} box`);
    for (const fig of html.matchAll(/<svg[\s\S]*?<\/svg>/g)) assert.match(fig[0], /role="img" aria-label="/);
    for (const m of html.matchAll(/\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)/g)) assert.doesNotThrow(() => katex.renderToString(m[1] ?? m[2], { throwOnError: true, strict: 'ignore' }), m[0]);
    const all = Object.values(SETUPS[unit]).flat();
    assert.ok(all.length >= 6, `${unit} has ${all.length} examples in labs`);
    for (const ex of all) {
      assert.ok(html.includes(`Worked example · ${ex.tag}</span>`), ex.tag);
      assert.equal(LAB_META[ex.lab].exam, unit);
      const lab = await loadLab(ex.lab);
      assert.ok(lab.scenarios.some((x) => x.id === ex.scenario), `${ex.tag}: ${ex.scenario}`);
      const s = lab.defaultState();
      lab.applyScenario(ex.scenario, s);
      ex.setup?.(s);
      for (const [key, [got, want]] of Object.entries(ex.read(lab.compute(s)))) near(got, want, 0.004, `${ex.tag} ${key}`);
    }
  }
});

test('each unit has enough practice of each kind', () => {
  for (const { id, labs: unitLabs } of EXAMS) {
    const set = PROBLEMS.filter((p) => p.exam === id);
    const many = (f) => set.filter(f).length;
    assert.ok(set.length >= 18, `${id}: ${set.length}`);
    assert.ok(many((p) => p.parts.every((x) => x.kind === 'choice')) >= set.length / 4, `${id} conceptual`);
    assert.ok(many((p) => p.parts.length > 1) >= set.length / 3, `${id} parts ${many((p) => p.parts.length > 1)}`);
    assert.ok(many((p) => p.level === 3) >= 4, `${id} hardest`);
    assert.ok(unitLabs.length >= 2 && unitLabs.length <= 4);
  }
});

test('the right option has no usual place', () => {
  const at = [];
  for (const p of PROBLEMS) for (const x of p.parts) if (x.kind === 'choice') for (let seed = 0; seed < 4; seed++) at.push(x.options.findIndex((o) => o.value === x.correct(instance(p, seed).$)) / (x.options.length - 1));
  const first = at.filter((v) => v === 0).length / at.length;
  const last = at.filter((v) => v === 1).length / at.length;
  assert.ok(first < 0.42 && last < 0.42, `first ${first}, last ${last}`);
});

test('each answer is found a second way, and right and wrong answers are told apart', async () => {
  for (const p of PROBLEMS) {
    assert.ok(sectionForProblem(p)?.section, p.id);
    assert.ok(p.hints.length >= 2, p.id);
    for (const k of p.principles) assert.ok(PRINCIPLES[k], `${p.id} ${k}`);
    assert.ok(p.cases.length, `${p.id} has no worked case`);
    const numeric = p.parts.filter((x) => x.kind === 'numeric');
    if (numeric.length) assert.ok(numeric.reduce((n, x) => n + x.traps.length, 0) >= 2, `${p.id} traps`);
    // The worked cases were done by hand, apart from the code.
    p.cases.forEach((k, i) => {
      const { $ } = instance(p, 1000000 + i);
      for (const part of p.parts) if (part.kind === 'numeric') near(part.get($), k.want[part.id], 0.003, `${p.id} ${k.src} ${part.id}`); else assert.equal(part.correct($), k.want[part.id], `${p.id} ${k.src}`);
    });
    for (let seed = 0; seed < 30; seed++) {
      const inst = instance(p, seed);
      const shown = render(inst);
      const text = JSON.stringify(shown);
      const said = JSON.stringify(shown.text);
      assert.doesNotMatch([said, ...shown.hints, ...shown.steps].join(' ').replace(/\$[^$]+\$/g, ''), /\\times|\^\{|\\frac|\\text|\$/, `${p.id} has TeX outside dollars`);
      for (const [key, v] of Object.entries(p.vars)) if (v.type === 'range' && v.unit) assert.match(said, new RegExp(`\\d[ -]${v.unit}`), `${p.id} leaves out the unit of ${key}`);
      assert.doesNotMatch(text, /undefined|NaN|Infinity|\[object|—/, p.id);
      assert.doesNotMatch(said, /\d\.\d{7,}/, `${p.id} prints a long number`);
      assert.doesNotMatch(said, /\b1 (Suns|hours|years|metres)\b|\b[Aa] (8|11|18)\b/, `${p.id}: ${said}`);
      for (const tex of [shown.text, ...shown.hints, ...shown.steps].join(' ').matchAll(/\$([^$]+)\$/g)) assert.doesNotThrow(() => katex.renderToString(tex[1], { throwOnError: true }), `${p.id} ${tex[1]}`);
      const other = p.second?.(inst.$);
      for (const part of p.parts) {
        if (part.kind === 'choice') {
          const right = part.correct(inst.$);
          assert.ok(part.options.some((o) => o.value === right), `${p.id} ${right}`);
          for (const o of part.options) {
            assert.ok(o.why, `${p.id} ${o.value}`);
            assert.equal(grade(part, inst.$, o.value).correct, o.value === right, `${p.id} ${o.value}`);
          }
          continue;
        }
        const want = part.get(inst.$);
        assert.ok(other && part.id in other, `${p.id} ${part.id} has no second method`);
        if (Math.abs(want) < (part.abs || 0)) assert.ok(Math.abs(want - other[part.id]) < 1e-6, `${p.id} ${part.id}`);
        // The answer uses the constants as printed, and the second method the full ones.
        else near(want, other[part.id], Math.max(5e-3, part.tol / 4), `${p.id} ${part.id}`);
        assert.equal(grade(part, inst.$, String(want)).correct, true, p.id);
        assert.equal(grade(part, inst.$, String(want * 1.3 + (want === 0 ? 1 : 0))).correct, false, p.id);
        for (const [trap, why] of part.traps) assert.ok(typeof trap(inst.$) === 'number' && why, `${p.id} trap`);
      }
      if (p.sim) {
        const lab = await loadLab(p.lab);
        assert.equal(lab.exam, p.exam);
        const s = lab.defaultState();
        lab.applyScenario(p.sim.scenario, s);
        p.sim.setup(s, inst.$);
        for (const [id, got] of Object.entries(p.sim.read(lab.compute(s)))) near(got, p.parts.find((x) => x.id === id).get(inst.$), 5e-3, `${p.id} in the lab`);
      } else assert.ok(!p.lab, `${p.id} opens a lab without setting it up`);
    }
    // A named slip must be a wrong answer in most versions, and not match by accident.
    for (const part of numeric) for (const [trap] of part.traps) {
      let hit = 0;
      for (let seed = 1; seed <= 20; seed++) { const { $ } = instance(p, seed); if (grade(part, $, String(trap($))).correct) hit++; }
      assert.ok(hit <= 4, `${p.id} ${part.id}: a trap is marked right ${hit} times in 20`);
    }
  }
});

/** The value of a piece of TeX that holds numbers only, or null. */
function sum(tex) {
  const arg = String.raw`\{((?:[^{}]|\{[^{}]*\})*)\}`;
  let s = tex.replace(/\{,\}/g, '').replace(/\\left|\\right|\\,|\\;|\^\\circ|\\text\{[^}]*\}/g, '').replace(/\\[td]?frac1\{/g, '\\frac{1}{').replace(/\\[td]frac/g, '\\frac');
  for (let i = 0; i < 4; i++) s = s.replace(new RegExp(String.raw`\\frac${arg}${arg}`, 'g'), '(($1)/($2))').replace(new RegExp(String.raw`\\sqrt${arg}`, 'g'), 'Math.sqrt($1)');
  s = s.replace(new RegExp(String.raw`\^${arg}`, 'g'), '**($1)').replace(/\^(\d)/g, '**$1').replace(/\\times/g, '*').replace(/\\pi/g, '*Math.PI*').replace(/\\(ln|sin|cos|tan)[\\,]*/g, ' @$1 ').replace(/\*\s*\*(?=Math)/g, '*').replace(/(^|[(/+-])\s*\*Math/g, '$1Math').replace(/PI\*\s*(\*|\)|$)/g, 'PI$1').replace(/(\d|\))\s*\(/g, '$1*(').replace(/Math\.sqrt\*/g, 'Math.sqrt').replace(/\*\*\*\(/g, '**(').replace(/(\d|\))Math/g, '$1*Math').replace(/\*\*\*/g, '**');
  if (!/\d/.test(s) || /[a-zA-Z\\@{}]/.test(s.replace(/Math\.(sqrt|PI)/g, '').replace(/(\d)e(?=-?\d)/g, '$1'))) return null;
  try { const v = Function(`return ${s}`)(); return Number.isFinite(v) ? v : null; } catch { return null; }
}
test('no answer stays the same whatever the numbers are, and a word takes the right article', () => {
  for (const p of PROBLEMS) {
    const seen = {};
    for (let seed = 0; seed < 40; seed++) {
      const inst = instance(p, seed);
      const shown = render(inst);
      assert.doesNotMatch(shown.text, /\\b[Aa] (electron|iron|atom|aluminum|ultraviolet|infrared|x-ray|X-ray|uranium|hour|old|isotope)/, p.id);
      assert.doesNotMatch([shown.text, ...shown.steps, ...shown.hints].join(' '), /<\/?[a-z]+>/, `${p.id} prints a tag`);
      for (const part of p.parts) if (part.get && typeof part.get(inst.$) === 'number') (seen[part.id] ||= new Set()).add(part.get(inst.$).toPrecision(4));
    }
    for (const [id, values] of Object.entries(seen)) assert.ok(values.size > 1, `${p.id} ${id} never varies`);
  }
});

test('the sums printed in the steps are right', () => {
  let checked = 0;
  for (const p of PROBLEMS) for (let seed = 0; seed < 12; seed++) {
    for (const step of render(instance(p, seed)).steps) for (const [, tex] of step.matchAll(/\$([^$]+)\$/g)) {
      const sides = tex.split('=').map((x) => x.trim());
      for (let i = 1; i < sides.length; i++) {
        const [l, r] = [sum(sides[i - 1]), sum(sides[i])];
        if (l === null || r === null) continue;
        checked++;
        // Inputs are rounded to four figures, and a difference or a power makes that larger.
        assert.ok(Math.abs(l - r) <= 0.003 * Math.max(Math.abs(l), Math.abs(r)), `${p.id}: ${tex} gives ${l}`);
      }
    }
  }
  assert.ok(checked > 800, `only ${checked} sums were read`);
});

test('a problem does not ask for a number that its lab shows on a control', async () => {
  for (const p of PROBLEMS) {
    if (!p.sim) continue;
    const lab = await loadLab(p.lab);
    const inst = instance(p, 3);
    const s = lab.defaultState();
    lab.applyScenario(p.sim.scenario, s);
    p.sim.setup(s, inst.$);
    for (const part of p.parts) if (part.kind === 'numeric') for (const { key, log, options } of lab.sliderList) if (!options) assert.ok(Math.abs((log ? 10 ** s[key] : s[key]) - part.get(inst.$)) > 1e-9 || s[key] === 0, `${p.id} ${part.id} sits on the slider ${key}`);
  }
});
