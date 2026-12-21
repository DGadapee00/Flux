/**
 * The math practice panel beside the Notes tab, and the optional study order.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createHUD } from '../math/hud.js';
import { createPractice } from '../math/problems.js';
import { installDOM } from './dom.js';
import { EXAMS, LAB_META, PROBLEMS, examById, fullBank } from './fixture/bank.js';

const NOTES_HTML = `<header class="top"><h1>Particles</h1></header>
<main><section class="topic" id="s1"><h2><span class="n">1</span>Force</h2><p>F = ma.</p></section></main>`;
const tick = () => new Promise((resolve) => setTimeout(resolve, 30));

/** The page a math course has: header, Notes tab and practice panel, wired as a course's main.js wires them. */
function course(bankExtra = {}) {
  installDOM();
  document.body.innerHTML = `<div id="app">
    <header id="brand"><h1 id="mark"></h1><p id="brand-sub"></p><select id="exam-select"></select><nav id="lab-tabs"></nav>
      <div class="practice-row"><button id="btn-practice" type="button">Practice</button><span id="practice-stat"></span></div></header>
    <aside id="problems" hidden></aside>
    <div id="law-line"></div><div id="eq-live"></div><div id="insight-title"></div><div id="insight-body"></div>
    <canvas id="mini-plot"></canvas><div id="readout"></div><div id="sheet-switch"></div><div id="toggle-host"></div>
    <button id="btn-reset-cam" type="button"></button><div id="setup-hint"></div><div id="hint-action"></div>
    <span id="hint-orbit"></span><span id="hint-plane"></span><label><select id="scenario"></select></label>
    <div id="lab-controls"></div><div id="legend-host"></div></div>`;
  let practice = null;
  const nothing = () => {};
  const api = {
    setExam: nothing, setLab: nothing, setScenario: nothing, resetCamera: nothing, toggleShow: nothing, escape: nothing,
    shiftExam: nothing, setLabIndex: nothing, handleKey: nothing, explore: nothing, clearQuery: nothing, setSceneBlind: nothing,
    examId: () => 'u1', labId: () => 'demo', slice: () => ({}), computed: {}, labelLayer: { children: [] }, openInLab: async () => '',
    togglePractice: () => practice.toggle(),
  };
  const set = { exam: 'u1', title: 'Particles', chapters: '1', load: async () => NOTES_HTML, sections: [{ id: 's1', n: '1', title: 'Force', lab: 'demo', ch: [] }] };
  const hud = createHUD(api, {
    exams: EXAMS, examById, labMeta: LAB_META, code: 'FIX 1000', title: 'Fixture', courseId: 'fixture', homeId: 'u1',
    notes: {
      notesForExam: () => set, allNotes: () => [set], setupsFor: () => [], matchExamples: () => [], DERIVATIONS: [], LAB_META,
      examById, examLabel: (e) => `Unit ${e.n}`, CHAPTER_TITLES: {}, countFor: () => 0, esc: String, store: { getItem: () => null, setItem() {} },
    },
  });
  practice = createPractice(api, { ...fullBank(), ...bankExtra });
  return { hud, practice, panel: document.getElementById('problems') };
}

const pressP = () => window.dispatchEvent({ type: 'keydown', key: 'p', target: document.body, ctrlKey: false, metaKey: false, altKey: false });

for (const [how, press] of [['the Practice button', () => document.getElementById('btn-practice').click()], ['the P key', pressP]]) {
  test(`${how} brings Practice forward when Notes covers it`, async () => {
    const { hud, practice } = course();
    practice.open();
    hud.notes.open({ examId: 'u1' });
    await tick();
    press();
    assert.equal(hud.notes.isOpen(), false, 'Notes should close');
    assert.equal(practice.isOpen(), true, 'Practice should stay open');
    press();
    assert.equal(practice.isOpen(), false, 'a second press closes Practice as before');
  });

  test(`${how} opens Practice from the Notes tab`, async () => {
    const { hud, practice } = course();
    hud.notes.open({ examId: 'u1' });
    await tick();
    press();
    assert.equal(hud.notes.isOpen(), false);
    assert.equal(practice.isOpen(), true);
  });
}

const u1 = PROBLEMS.filter((p) => p.exam === 'u1').map((p) => p.id);

test('a course with a study order lists each chapter in it, under stage headings', () => {
  const order = [...u1].reverse();
  const { practice, panel } = course({
    sequenceRank: (id) => order.indexOf(id),
    stageOf: (id) => (order.indexOf(id) < 2 ? { name: 'First ideas', index: 0 } : { name: 'Put together', index: 1 }),
  });
  practice.open();
  assert.deepEqual(panel.querySelectorAll('.pb-item').map((b) => b.dataset.open), order);
  assert.deepEqual(panel.querySelectorAll('.pb-stage').map((s) => s.textContent), ['1First ideas', '2Put together']);
});

test('a course without a study order keeps the bank order and has no stage headings', () => {
  const { practice, panel } = course();
  practice.open();
  assert.deepEqual(panel.querySelectorAll('.pb-item').map((b) => b.dataset.open), u1);
  assert.equal(panel.querySelectorAll('.pb-stage').length, 0);
});

test('the notes send a reader to one chapter of a unit, past any filter or open problem', async () => {
  const { practice, panel } = course();
  practice.open();
  panel.querySelector('[data-filter="kind:conceptual"]').click();
  assert.ok(panel.querySelectorAll('.pb-item').length < u1.length, 'the filter is on');
  practice.showChapter('1', 'u1');
  assert.equal(practice.isOpen(), true);
  assert.deepEqual(panel.querySelectorAll('.pb-item').map((b) => b.dataset.open), u1);
  practice.showChapter('2', 'u2');
  assert.ok(panel.querySelector('[data-ch="2"]'));
  assert.equal(panel.querySelector('[data-ch="1"]'), null);
});

/** The fixture's formula problem, open, with the panel options and the formula part changed as asked. */
function formula(bankExtra = {}, partExtra = {}) {
  const was = fullBank();
  const swap = (p) => (p?.id === 'f.1.formula' ? { ...p, parts: p.parts.map((x) => (x.kind === 'symbolic' ? { ...x, ...partExtra } : x)) } : p);
  const { practice, panel } = course({ PROBLEMS: was.PROBLEMS.map(swap), problemsForExam: (id) => was.problemsForExam(id).map(swap), problemById: (id) => swap(was.problemById(id)), ...bankExtra });
  practice.open();
  panel.querySelector('[data-open="f.1.formula"]').click();
  return panel;
}

test('a course can add function keys and its own help line to the formula box', () => {
  const panel = formula({ paletteFns: [['e^', 'e^()'], ['sin', 'sin()']], symbolHelp: 'Type w for omega.' });
  const keys = panel.querySelectorAll('.pb-key.fn');
  assert.deepEqual(keys.map((k) => [k.textContent, k.dataset.ins, k.dataset.back]), [['e^', 'e^()', '1'], ['sin', 'sin()', '1']]);
  assert.equal(panel.querySelector('.pb-symhelp').textContent, 'Type w for omega.');
});

test('a course that adds neither keeps the formula box it had', () => {
  const panel = formula();
  assert.equal(panel.querySelectorAll('.pb-key.fn').length, 0);
  assert.match(panel.querySelector('.pb-symhelp').textContent, /Tap to insert/);
});

test('a typed +C gets the words the part gives it', () => {
  const panel = formula({}, { noPlusC: 'No constant here.' });
  const box = panel.querySelector('[data-input="0"]');
  box.value = 'a*t+C';
  panel.dispatchEvent({ type: 'input', target: box });
  assert.equal(panel.querySelector('[data-parse="0"]').textContent, 'No constant here.');
});
