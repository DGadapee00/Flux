/**
 * What the practice list offers, in all three shells: the problems in order come first. There is no
 * review queue, no mixed set and nothing dropped in from an earlier chapter. The practice exam is one
 * small link, and the counts say what was solved.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { memoryStorage } from '@flux/core';
import { createPractice as engineering } from '../engineering/problems.js';
import { createPractice as math } from '../math/problems.js';
import { createPractice as physics } from '../physics/problems.js';
import { renderChrome } from '../physics/chrome.js';
import { primaryOf } from '../practice/principles.js';
import { installDOM } from './dom.js';
import { PRINCIPLES, PROBLEMS, engine, fullBank } from './fixture/bank.js';

const tick = () => new Promise((resolve) => setTimeout(resolve, 20));
const LONG_AGO = Date.now() - 60 * 864e5;
const u1 = PROBLEMS.filter((p) => p.exam === 'u1');

/** The panel, open on unit 1, for a student whose every review would once have been due. */
function open(create, { solved = [], missed = [], exam = 'u1', problems = PROBLEMS, blockExams } = {}) {
  installDOM();
  document.body.innerHTML = '<div id="app"></div>';
  renderChrome(document.getElementById('app'), { code: 'FIX 1000', setupHint: '', unitName: 'Unit' });
  const api = {
    examId: () => exam, labId: () => 'demo', slice: () => ({}), computed: {}, labelLayer: { children: [] },
    openInLab: async () => '', clearQuery() {}, setSceneBlind() {}, setExam() {}, openNotes() {},
  };
  const bank = {
    ...fullBank({ storage: memoryStorage() }), PRINCIPLES, primaryOf, ...engine,
    PROBLEMS: problems, blockExams,
    problemById: (id) => problems.find((p) => p.id === id) || null,
    problemsForExam: (id) => problems.filter((p) => p.exam === id),
  };
  const practice = create(api, bank);
  for (const id of solved) practice.progress.record(id, { correct: true, clean: true, now: LONG_AGO });
  for (const id of missed) practice.progress.record(id, { correct: false, now: LONG_AGO });
  practice.open(exam);
  return { practice, panel: document.getElementById('problems') };
}

for (const [name, create] of Object.entries({ engineering, math, physics })) {
  test(`${name}: the list has no review queue, no mixed set and no spaced-review wording`, () => {
    const { panel } = open(create, { solved: [u1[0].id], missed: [u1[1].id] });
    const html = panel.innerHTML;
    assert.equal(panel.querySelector('[data-act="review"]'), null);
    assert.equal(panel.querySelector('[data-act="mixed"]'), null);
    assert.doesNotMatch(html, /mixed set|review due|due for review|spaced|every fourth|mastered|mastery/i);
    assert.doesNotMatch(document.getElementById('practice-stat').textContent, /due|mastered/);
    assert.equal(document.getElementById('practice-due'), null, 'no badge of reviews on the Practice button');
  });

  test(`${name}: the practice exam is a small link until one is running`, () => {
    const { panel } = open(create);
    const start = panel.querySelector('[data-act="exam-start"]');
    assert.equal(start.className, 'linkish');
    start.click();
    panel.querySelector('[data-act="list"]')?.click();
  });

  test(`${name}: counts and dots say solved or missed, however long ago`, () => {
    const { panel } = open(create, { solved: [u1[0].id], missed: [u1[1].id] });
    assert.match(panel.innerHTML, new RegExp(`1 of ${u1.length} solved`));
    const dot = (id) => panel.querySelector(`[data-open="${id}"]`).innerHTML;
    assert.match(dot(u1[0].id), /s-solved" title="Solved"/);
    assert.match(dot(u1[1].id), /s-missed" title="Missed last time"/);
    assert.match(dot(u1[2].id), /s-new" title="Not tried yet"/);
  });

  test(`${name}: working down the list, the next problem is the next in the list`, async () => {
    // The earlier unit was solved long ago, so the old path dropped one of its problems in here.
    const base = PROBLEMS.find((p) => p.id === 'f.2.impulse');
    const problems = [...PROBLEMS, ...[1, 2, 3, 4].map((n) => ({ ...base, id: `t.2.more${n}`, title: `Another ${n}` }))];
    const { practice, panel } = open(create, { problems, exam: 'u2', solved: PROBLEMS.filter((p) => p.ch === '1').map((p) => p.id) });
    const listed = [...panel.querySelectorAll('[data-open]')].map((el) => el.dataset.open);
    panel.querySelector(`[data-open="${listed[0]}"]`).click();
    assert.equal(listed.length, 6);
    for (const want of listed) {
      await tick();
      assert.equal(practice.current().tpl.id, want);
      panel.querySelector('[data-act="reveal"]').click();
      await tick();
      panel.querySelector('[data-act="next"]')?.click();
    }
  });
}

test('engineering: grouping by principle never hides a problem, and is offered only where a principle is tagged', () => {
  const bare = (p) => ({ ...p, principle: undefined, principles: undefined });
  const some = PROBLEMS.map((p) => (p.id === u1[0].id ? p : bare(p)));
  const { panel } = open(engineering, { problems: some });
  panel.querySelector('[data-filter="group:principle"]').click();
  assert.equal(panel.querySelectorAll('[data-open]').length, u1.length);

  const none = open(engineering, { problems: PROBLEMS.map(bare) }).panel;
  assert.equal(none.querySelector('[data-filter="group:principle"]'), null);
  assert.equal(none.querySelectorAll('[data-open]').length, u1.length);
});

test('engineering: an exam with its own questions asks only those, and no other exam does', () => {
  const mine = new Set(PROBLEMS.slice(0, 3).map((p) => p.id));
  const problems = PROBLEMS.map((p) => (mine.has(p.id) ? { ...p, set: 'quick' } : p));
  const blockExams = [{ id: 'quick', title: 'Quick', units: [...new Set(PROBLEMS.map((p) => p.exam))], size: 3, minutes: 9, own: true }];
  const start = (pick) => {
    const { practice, panel } = open(engineering, { problems, blockExams });
    panel.querySelector(pick).click();
    return practice.progress.loadExam().items.map((x) => x.id);
  };
  assert.deepEqual(new Set(start('[data-block="quick"]')), mine);
  assert.ok(start('[data-act="exam-start"]').every((id) => !mine.has(id)));
});

test('engineering: a problem beyond the syllabus stays in the list and out of every practice exam', () => {
  const problems = PROBLEMS.map((p) => (p.id === u1[0].id ? { ...p, beyond: true } : p));
  for (let i = 0; i < 8; i++) {
    const { practice, panel } = open(engineering, { problems });
    assert.ok(panel.querySelector(`[data-open="${u1[0].id}"]`), 'it is in the list');
    panel.querySelector('[data-act="exam-start"]').click();
    const ids = practice.progress.loadExam().items.map((x) => x.id);
    assert.ok(ids.length && !ids.includes(u1[0].id), ids.join());
  }
});
