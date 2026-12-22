#!/usr/bin/env node
/**
 * Each lab, on every scenario: the closed form and the second method agree (`gap`, or `verify` in a scene lab).
 * A scenario gives the same numbers whichever scenario was open before it.
 * Each scenario's slider is swept end to end, and every stop must compute.
 * Each lab has two or three predict-first prompts, and the lab's own numbers give `expect`.
 * draw() stays in the browser (smoke.mjs). This only calls recompute.
 */
import { readFileSync } from 'node:fs';
import { choices, outcomes, run } from '@flux/shells/engineering/predict.js';
import { LAB_META } from '../src/data/catalog.js';
import { loadLab } from '../src/labs/load.js';
import { mathProse } from '../src/ui/shared.js';

const OUT_LABEL = '<b>What the course model leaves out.</b>';
const NAMED = /tesla|rheem|bosch|stiebel|rinnai|navien|ecosmart/i;

const fails = [];
let checks = 0;
let sweeps = 0;
let promptsChecked = 0;

function typeset(id, text) {
  if (mathProse(String(text ?? '')).includes('katex-error')) fails.push(`${id}: KaTeX cannot parse: ${text}`);
}

function finite(id, computed) {
  for (const [key, value] of Object.entries(computed)) {
    if (typeof value === 'number' && !Number.isFinite(value)) fails.push(`${id}: ${key} is ${value}`);
  }
}

// A key written twice in the predictions file drops the first list without a word.
const written = [...readFileSync(new URL('../src/labs/predictions.js', import.meta.url), 'utf8').matchAll(/^  '?([\w-]+)'?: \[/gm)].map((m) => m[1]);
for (const [i, id] of written.entries()) if (written.indexOf(id) !== i) fails.push(`${id}: predictions.js has two lists for this lab`);

for (const id of Object.keys(LAB_META)) {
  const lab = await loadLab(id);
  const limit = lab.gapLimit;
  if (!['plot2d', 'scene3d'].includes(lab.kind)) fails.push(`${id}: kind ${lab.kind}, want plot2d or scene3d`);
  // A scene lab keeps its second method off the page, in verify(). A flat lab puts it in c.gap.
  const gapOf = (s, c) => (lab.verify ? lab.verify(s, c) : c.gap);
  const list = typeof lab.scenarios === 'function' ? lab.scenarios() : lab.scenarios || [];
  if (!list.length) fails.push(`${id}: no scenarios`);
  for (const sc of list) {
    const state = lab.defaultState();
    lab.applyScenario(sc.id, state);
    const computed = {};
    try {
      lab.recompute(state, computed);
    } catch (err) {
      fails.push(`${id}/${sc.id}: ${err.message}`);
      continue;
    }
    checks++;
    for (const before of list) {
      const after = {};
      const moved = lab.defaultState();
      lab.applyScenario(before.id, moved);
      lab.applyScenario(sc.id, moved);
      try {
        lab.recompute(moved, after);
      } catch (err) {
        fails.push(`${id}/${sc.id} opened after ${before.id}: ${err.message}`);
        continue;
      }
      const odd = Object.keys(computed).find((k) => typeof computed[k] === 'number' && !Object.is(computed[k], after[k]));
      if (odd) fails.push(`${id}/${sc.id} opened after ${before.id}: ${odd} is ${after[odd]}, not ${computed[odd]}`);
    }
    if (LAB_META[id].app) {
      // An application lab's explainer ends with what the model leaves out, whichever branch the state picks (D30).
      let body;
      try {
        const k = lab.coach(state, computed);
        body = Array.isArray(k?.body) ? k.body : [k?.body];
      } catch (err) {
        fails.push(`${id}/${sc.id}: coach throws: ${err.message}`);
        body = [];
      }
      const last = body.at(-1);
      if (typeof last !== 'string' || !last.startsWith(OUT_LABEL) || last.length < OUT_LABEL.length + 80) {
        fails.push(`${id}/${sc.id}: the explainer does not end with "What the course model leaves out."`);
      } else {
        typeset(`${id}/${sc.id}`, last);
        if (NAMED.test(body.join(' '))) fails.push(`${id}/${sc.id}: the explainer names a product or brand (D25)`);
      }
    }
    const gap = gapOf(state, computed);
    if (!(gap < limit)) fails.push(`${id}/${sc.id}: gap ${gap} exceeds ${limit}`);
    finite(`${id}/${sc.id}`, computed);

    // The slider, end to end.
    const range = lab.sweep?.(state);
    if (!range) {
      fails.push(`${id}/${sc.id}: no sweep() to say what the slider moves`);
      continue;
    }
    const { key, lo, hi, log } = range;
    for (let i = 0; i <= 40; i++) {
      const k = i / 40;
      const s = structuredClone(state);
      s[key] = log ? lo * (hi / lo) ** k : lo + k * (hi - lo);
      const c = {};
      try {
        lab.recompute(s, c);
      } catch (err) {
        fails.push(`${id}/${sc.id}: ${key} = ${s[key]} throws: ${err.message}`);
        break;
      }
      sweeps++;
      const off = gapOf(s, c);
      if (!(off < limit)) fails.push(`${id}/${sc.id}: ${key} = ${s[key]} gives gap ${off}`);
      finite(`${id}/${sc.id} at ${key} = ${s[key]}`, c);
    }
  }

  const prompts = lab.predictions || [];
  if (prompts.length < 2 || prompts.length > 3) fails.push(`${id}: ${prompts.length} predictions; want 2 or 3`);
  const seen = new Set();
  for (const prompt of prompts) {
    promptsChecked++;
    if (!prompt.id || seen.has(prompt.id)) fails.push(`${id}: prediction id ${prompt.id || '(missing)'} is missing or repeated`);
    seen.add(prompt.id);
    if (!list.some((sc) => sc.id === prompt.scenario)) fails.push(`${prompt.id}: no scenario ${prompt.scenario}`);
    if (!prompt.watch?.length) fails.push(`${prompt.id}: nothing to watch`);
    typeset(prompt.id, prompt.ask);
    typeset(prompt.id, prompt.why);
    for (const w of prompt.watch || []) typeset(prompt.id, w.label);
    const state = lab.defaultState();
    try {
      lab.applyScenario(prompt.scenario, state);
      const { before, after, next } = run(lab, state, prompt);
      const got = outcomes(prompt, before, after);
      for (const w of prompt.watch) {
        if (!(Number.isFinite(before[w.id]) && Number.isFinite(after[w.id]))) {
          fails.push(`${prompt.id}: ${w.id} is not finite (${before[w.id]} → ${after[w.id]})`);
        }
        if (!(w.id in prompt.expect)) fails.push(`${prompt.id}: ${w.id} has no expected outcome`);
        else if (!choices(prompt, w).some(([value]) => value === prompt.expect[w.id])) {
          fails.push(`${prompt.id}: expected ${prompt.expect[w.id]} for ${w.id} is not a choice`);
        }
        if (got[w.id] !== prompt.expect[w.id]) {
          fails.push(`${prompt.id}: ${w.id} lab says ${got[w.id]} (${before[w.id]} → ${after[w.id]}), prompt expects ${prompt.expect[w.id]}`);
        }
      }
      const computed = {};
      lab.recompute(next, computed);
      const gap = gapOf(next, computed);
      if (!(gap < limit)) fails.push(`${prompt.id}: after the change, gap ${gap} exceeds ${limit}`);
    } catch (err) {
      fails.push(`${prompt.id}: ${err.message}`);
    }
  }
}

if (fails.length) {
  console.error(fails.join('\n'));
  process.exit(1);
}
console.log(`labs: ${checks} scenario(s) agree with the second method · ${sweeps} slider stops computed · ${promptsChecked} predictions match`);
