/**
 * With a problem open, a flat lab must not draw the answer. Each problem with a lab is drawn on a canvas
 * that records its text and its dots, once blind and once not.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { loadLab } from '../src/labs/load.js';
import { PROBLEMS } from '../src/problems/index.js';
import { instance, render } from '../src/problems/engine.js';
import { applyProblem } from '../src/problems/simbridge.js';

/** What a problem asks you to find: a verdict word on the picture answers it. */
const VERDICT = /slips$|holds|breaks|pushed|pulled|at rest|settles|rubber|flows|touching|lowest|average|median/;
/** Its phase diagram stays up, because reading it is the exercise. Its ticks are plain numbers. */
const GIVEN = new Set(['lever']);

function recorder(w = 900, h = 640) {
  const texts = [];
  let marks = 0;
  const ctx = new Proxy({}, {
    get: (o, k) => {
      if (k in o) return o[k];
      if (k === 'fillText') return (t) => texts.push(String(t));
      if (k === 'measureText') return (t) => ({ width: 6 * String(t).length });
      if (k === 'arc' || k === 'lineTo') return () => { marks++; };
      return () => {};
    },
    set: (o, k, v) => { o[k] = v; return true; },
  });
  return { canvas: { clientWidth: w, clientHeight: h, width: w, height: h, getContext: () => ctx, dataset: {} }, texts, marks: () => marks };
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const numbers = (s) => {
  const plain = s.replaceAll('−', '-').replace(/ × 10(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, m, d) => `e${m ? '-' : ''}${[...d].map((c) => SUP.indexOf(c)).join('')}`).replace(/ thousand/g, 'e3').replace(/ million/g, 'e6');
  return (plain.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g) || []).map(Number);
};

for (const tpl of PROBLEMS.filter((p) => p.lab)) {
  test(`${tpl.id} hides its answer on the ${tpl.lab} lab`, async () => {
    const lab = await loadLab(tpl.lab);
    if (lab.kind !== 'plot2d') return;
    for (let seed = 0; seed < 12; seed++) {
      const inst = instance(tpl, seed);
      const s = lab.defaultState();
      applyProblem(lab, s, inst);
      const c = lab.compute(s);
      const open = recorder();
      lab.draw(open.canvas, s, c);
      const blind = recorder();
      lab.draw(blind.canvas, s, c, { blind: true });
      assert.ok(open.marks() > blind.marks(), 'the blind picture draws less');
      const told = new Set(numbers(render(inst).text));
      const shown = blind.texts.filter((t) => !(GIVEN.has(tpl.lab) && numbers(t).length === 1 && /^[\d.]+$/.test(t)));
      for (const p of tpl.parts) {
        if (p.kind !== 'numeric') continue;
        const want = p.get(inst.$) / (p.scale || 1);
        for (const t of shown) for (const n of numbers(t)) {
          if (told.has(n)) continue;
          for (const v of [n, n / 100]) assert.ok(Math.abs(v - want) > 0.02 * Math.abs(want), `seed ${seed}: "${t}" gives ${want}`);
        }
      }
      for (const t of blind.texts) assert.ok(!VERDICT.test(t), `seed ${seed}: "${t}" gives the verdict`);
    }
  });
}
