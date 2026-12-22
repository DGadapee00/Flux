import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { applySetup, createLabRouter } from '@flux/core';
import { flangeLabs, flangeNumbers } from '@flux/subjects/design/flange.js';
import { HANDS, PARTS, nSquared, sentences } from '../src/rocket/grid.js';
import { schematic } from '../src/rocket/drawings.js';
import { LABS, labHref } from '../src/rocket/labs.js';
import { STEPS } from '../src/rocket/steps.js';

/** The page that follows one flange: every link opens a real lab, at numbers that lab can show. */
const n = flangeNumbers();
const setups = flangeLabs();
const near = (a, b, share, what) => assert.ok(Math.abs(a - b) <= share * Math.abs(b), `${what}: the lab says ${a}, the page says ${b}`);

/** Opens a link's lab as the course does, without a browser. */
async function open(id) {
  const [course, unit] = LABS[id];
  const { LAB_META } = await import(`../../courses/${course}/src/data/catalog.js`);
  const { loadLab } = await import(`../../courses/${course}/src/labs/load.js`);
  const router = createLabRouter({
    courseId: course, exams: [{ id: unit }], labMeta: LAB_META, examById: () => ({ id: unit, labs: [id] }), emptyRoute: () => ({}),
  });
  const [folder, hash] = labHref(id).split('#');
  const route = router.parseRoute(`#${hash}`);
  const lab = await loadLab(id);
  const state = lab.defaultState();
  const wrote = applySetup(lab, state, route.setup);
  const c = {};
  lab.recompute(state, c, {});
  return { course, unit, folder, route, meta: LAB_META[id], lab, state, wrote, c };
}

/** Each slider's state key and range, found by moving it with a stand-in for the page. */
function sliders(lab) {
  const inputs = new Map();
  for (const [tag] of lab.controls(lab.defaultState()).matchAll(/<input type="range"[^>]*>/g)) {
    const attr = (name) => tag.match(new RegExp(`${name}="([^"]*)"`))[1];
    inputs.set(attr('id'), { min: Number(attr('min')), max: Number(attr('max')), step: Number(attr('step')) });
  }
  const heard = new Map();
  const other = new Proxy(function stub() {}, { get: (t, k) => (k === Symbol.iterator ? [][Symbol.iterator].bind([]) : other), apply: () => other, set: () => true });
  const real = globalThis.document;
  globalThis.document = {
    getElementById: (id) => (inputs.has(id) ? { addEventListener: (type, fn) => type === 'input' && heard.set(id, fn) } : other),
    querySelector: () => other,
    querySelectorAll: () => [],
  };
  const out = {};
  try {
    let state = lab.defaultState();
    lab.bind({ slice: () => state, state: () => state, bump() {}, reframe() {} });
    for (const [id, range] of inputs) {
      const at = (v) => {
        state = lab.defaultState();
        heard.get(id)?.({ target: { value: String(v) } });
        return state;
      };
      const [a, b] = [at(range.min), at(range.max)];
      for (const key of Object.keys(a)) if (typeof a[key] === 'number' && a[key] !== b[key]) out[key] = { ...range, lo: a[key], hi: b[key] };
    }
  } finally {
    globalThis.document = real;
  }
  return out;
}

test('ten steps, and every lab the flange has numbers for is linked once', () => {
  assert.equal(STEPS.length, 10);
  const linked = STEPS.flatMap((s) => s.labs.map(([id]) => id));
  assert.deepEqual([...linked].sort(), Object.keys(LABS).sort());
  assert.deepEqual(Object.keys(setups).sort(), Object.keys(LABS).sort());
});

for (const id of Object.keys(LABS)) {
  test(`${id}: the link opens that lab, with every number on one of its sliders`, async () => {
    const { course, unit, folder, route, meta, lab, state, wrote, c } = await open(id);
    assert.equal(folder, `../${course}/`);
    assert.deepEqual([route.examId, route.labId, meta.exam], [unit, id, unit]);
    assert.equal(LABS[id][2], meta.title);
    assert.ok(wrote);
    const at = sliders(lab);
    for (const [key, value] of Object.entries(setups[id])) {
      if (key === 'scenario') {
        assert.ok(lab.scenarios.some((s) => s.id === value), `${id} has a scenario ${value}`);
        continue;
      }
      assert.equal(state[key], value, `${id}: ${key} reaches the lab`);
      if (typeof value !== 'number') continue;
      assert.ok(at[key], `${id}: ${key} has a slider`);
      assert.ok(value >= at[key].lo && value <= at[key].hi, `${id}: ${key} = ${value} is outside ${at[key].lo} to ${at[key].hi}`);
    }
    if (lab.gapLimit) assert.ok(c.gap < lab.gapLimit, `${id}: its two methods differ by ${c.gap}`);
  });
}

test('the labs give the numbers the page prints', async () => {
  const got = Object.fromEntries(await Promise.all(Object.keys(LABS).map(async (id) => [id, (await open(id)).c])));
  const lbf = 0.0044482216;
  near(got.bolted.Fm, n.joint.clampAtProof * lbf, 0.02, 'clamp left at proof, kN');
  near(got.bolted.Psep, n.joint.partsAt * lbf, 0.02, 'pull that parts the plates, kN');
  near(got.proof.proofKPa * 0.1450377, n.tank.proofPsi, 0.002, 'tank proof, psi');
  near(got.random.grms, n.sensor.rms, 0.006, 'sensor shake, g rms');
  near(got.shake.fn, 200, 3e-3, 'bracket frequency, Hz');
  assert.equal(got.sampling.fa, n.sensor.ghost);
  near(got.capability.cp, n.capability.cp, 0.02, 'groove capability');
  assert.equal(got.orifice.overRange, false, 'the meter can read the flow');
});

test('the N² grid has a square for every pair, and names only what the other sheets name', () => {
  const ids = PARTS.map(([id]) => id);
  const n2 = ids.length ** 2;
  assert.equal(nSquared().match(/class="sq/g).length, n2);
  for (const [from, to, what] of HANDS) {
    assert.ok(ids.includes(from) && ids.includes(to) && from !== to, `${from} to ${to}`);
    assert.ok(what);
  }
  assert.equal(new Set(HANDS.map(([a, b]) => `${a} ${b}`)).size, HANDS.length, 'one line for each pair');
  for (const id of ids) {
    assert.ok(HANDS.some(([from]) => from === id), `${id} gives something`);
    assert.ok(HANDS.some(([, to]) => to === id), `${id} needs something`);
  }
  for (const [tag] of HANDS.map((h) => h[2]).join(' ').matchAll(/[A-Z]{2}-\d\d/g)) assert.ok(schematic().includes(tag), `${tag} is on the schematic`);
  assert.match(nSquared(), new RegExp(`${HANDS.length} of the ${n2 - ids.length}`));
  const said = sentences(['feed']);
  assert.equal(said.gives.length + said.needs.length, HANDS.filter(([a, b]) => a === 'feed' || b === 'feed').length);
  assert.deepEqual(sentences(['feed', 'engine']).gives.map(([name]) => name), ['Engine']);
  assert.equal(sentences(['feed', 'engine']).needs.length, 0);
});

test('the page keeps to the house rules: no em dash, no filler, no step without its document', () => {
  const dir = path.resolve(import.meta.dirname, '../src/rocket');
  const words = fs.readdirSync(dir).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  assert.equal(words.includes('—'), false);
  for (const s of STEPS) {
    assert.ok(s.doc && s.skip && s.text, s.id);
    assert.doesNotMatch(`${s.text} ${s.skip} ${s.labs.join(' ')}`, /\b(simply|just|very|basically)\b/i, s.id);
    assert.doesNotMatch(s.doc + s.text, /NaN|undefined|Infinity/, s.id);
  }
});
