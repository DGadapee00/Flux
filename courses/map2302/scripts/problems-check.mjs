#!/usr/bin/env node
/**
 * Problem-bank check (no browser):
 *   node scripts/problems-check.mjs [--samples N] [--only idPrefix]
 *
 * For every template:
 *   1. worked cases reproduce their expected answers
 *   2. N seeded samples satisfy valid(), give finite answers, and give choice answers that are options
 *   3. text, labels, and steps render without "undefined"/"NaN" and without a KaTeX error
 *   4. symbolic keys equal get($); the grader accepts the key and rejects a perturbed one
 *   5. second() agrees with get() (numeric, 1e-4 relative) or with the choice answer
 *   6. sim agreement: applyProblem, recompute headless, compare sim.read with get()
 *
 * And the course standard (docs/COURSE-STANDARD.md, section 4):
 *   7. every template has one deciding principle from src/problems/principles.js, and one place on
 *      the study path in src/problems/sequence.js, whose chapters hold 3 to 8 problems
 *   8. a `why` on every option of every choice part
 *   9. at least two traps per numeric template, each a value the grader rejects with its own
 *      message in at least 3 of 4 versions (a trap that lands on the answer teaches nothing)
 *  10. the last step of a solution states every numeric answer, as "= value"
 *  11. no broken wording: unit or zero coefficients ("1y", "0s"), a power of one ("t^1"), doubled
 *      signs, or an answer box called only "requested value"
 *  12. a third of each unit conceptual (the standard asks 25%), and 60% of the bank varied by structure
 *  13. a derivation problem in every chapter. It asks for two or more formulas in order. Each formula has
 *      a value from second(), found by another route, and a trap for a wrong formula. Every symbol in it
 *      changes between versions (g apart), so no slip hides behind a fixed number. The solution writes the formula
 *      out, and every symbolic step of the solution holds at the version's numbers
 *  14. in every unit, at least one derivation with an argument to write out and compare with a rubric
 */
import { LAB_META, EXAMS } from '../src/data/catalog.js';
import { loadLab } from '../src/labs/load.js';
import { CHAPTERS, sequenceRank, stageOf } from '../src/problems/sequence.js';
import { CHAPTER_ORDER, CHAPTER_TITLES, PROBLEMS, problemsForExam } from '../src/problems/index.js';
import {
  build,
  evalSymbolic,
  exprToTex,
  expected,
  grade,
  gradeSymbolic,
  instance,
  parseNumber,
  render,
  withinTol,
} from '../src/problems/engine.js';
import { createProgress, memoryStorage, pickSet, INTERVAL_DAYS } from '../src/problems/progress.js';
import { applyProblem, headlessCtx } from '../src/problems/simbridge.js';
import { PRINCIPLES, PRINCIPLE_TAGS } from '../src/problems/principles.js';
import { mathProse } from '../src/ui/shared.js';
import { algebra, chains, texValue } from './tex-arith.mjs';

const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : dflt;
};
const SAMPLES = Number(opt('--samples', 24));
const ONLY = opt('--only', '');

const errors = [];
let simChecks = 0;
let secondChecks = 0;
const err = (id, msg) => errors.push(`${id}: ${msg}`);

function checkRender(tpl, inst) {
  const r = render(inst);
  const strings = [
    r.text,
    ...r.parts.map((p) => `${p.label ?? ''} ${(p.options || []).map((o) => o.label).join(' ')} ${p.rubric ?? ''}`),
    ...r.steps,
    ...r.hints,
  ];
  const blob = strings.join('\n');
  if (/undefined|NaN|\[object/.test(blob)) err(tpl.id, `rendered text contains undefined/NaN:\n${blob.slice(0, 300)}`);
  for (const s of strings) {
    // An unknown command such as \\pmi raises no error: KaTeX prints its name in red.
    if (/katex-error|#cc0000/.test(mathProse(s))) err(tpl.id, `KaTeX cannot parse this: ${s}`);
  }
}

/** Every number the text sets equal to something: "y = −1.2 × 10⁻³" gives −0.0012. */
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function statedValues(s) {
  const plain = s.replace(/−/g, '-').replace(/⁻/g, '-').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => SUPERSCRIPT.indexOf(c));
  return [...plain.matchAll(/[=≈]\s*(-?\d+(?:\.\d+)?)(?:\s*×\s*10(-?\d+))?(?!\.\d|[\d(^/*]|\s*[×+\-·]|\s?[A-Za-z]+\()/g)].map((m) => Number(m[1]) * 10 ** Number(m[2] || 0));
}

/** A solution ends on its answer: the last step states each numeric part's value. */
function checkFinish(tpl, inst, label) {
  const steps = render(inst).steps;
  const said = statedValues(steps[steps.length - 1] || '');
  for (const p of tpl.parts.filter((q) => q.kind === 'numeric')) {
    const want = expected(p, inst.$) / (p.scale ?? 1);
    if (!said.some((v) => Math.abs(v - want) <= 0.0051 * Math.abs(want) + 1e-12)) err(tpl.id, `${label}: the last step does not state ${p.id} = ${want.toPrecision(4)}: ${steps[steps.length - 1]}`);
  }
}

const BROKEN = [
  [/(^|[^\d.^\w])1(?:[xytsI](?![a-z\d])| [xyt](?![a-z\d])|\\?(?:cos|sin|exp)|e\^| (?:cos|sin|exp)\()/, 'a coefficient of 1 is printed'],
  [/(^|[^\d.^\w])0(?:[xyts](?![a-z\d])|\\?(?:cos|sin|exp)|e\^| (?:cos|sin|exp)\()/, 'a zero term is printed'],
  [/(?<!\\int_\S*)\^(?:\{1\}|1(?![\d./]))/, 'a power of 1 is printed'],
  [/[+−-]\s*[+−-]/, 'two signs in a row'],
];
const VAGUE = /^(requested\b.*|inferred parameter|state|total state|value|conclusion|constant quantity)$/i;
function checkWording(tpl, inst) {
  const r = render(inst);
  for (const s of [r.text, ...r.steps, ...r.hints, ...r.parts.map((p) => p.label || '')]) {
    for (const [re, why] of BROKEN) if (re.test(s)) err(tpl.id, `${why}: ${s}`);
  }
  for (const p of r.parts) if (p.kind === 'numeric' && (!p.label || VAGUE.test(p.label))) err(tpl.id, `the answer box says only "${p.label}"`);
}

function checkAnswers(tpl, inst, label) {
  for (const p of tpl.parts) {
    const want = expected(p, inst.$);
    if (p.kind === 'numeric' && !Number.isFinite(want)) err(tpl.id, `${label} part ${p.id} not finite (${JSON.stringify(inst.values)})`);
    if (p.kind === 'choice') {
      const options = typeof p.options === 'function' ? p.options(inst.$) : p.options;
      const opts = new Set(options.map((o) => o.value));
      for (const w of [].concat(want)) if (!opts.has(w)) err(tpl.id, `${label} part ${p.id} answer ${w} not among options`);
    }
    if (p.kind === 'symbolic') {
      const a = evalSymbolic(p, inst.$);
      const b = p.get(inst.$);
      if (!(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)))) err(tpl.id, `${label} symbolic ${p.id}: key gives ${a}, get() gives ${b}`);
    }
  }
}

function checkSecond(tpl, inst, label) {
  if (typeof tpl.second !== 'function') {
    if (!tpl.sim) err(tpl.id, 'needs a second method or a lab');
    return;
  }
  let got;
  try {
    got = tpl.second(inst.$);
  } catch (e) {
    err(tpl.id, `${label} second() threw: ${e.message}`);
    return;
  }
  for (const part of tpl.parts) {
    if (part.kind === 'self' || (part.kind === 'symbolic' && tpl.kind !== 'derivation')) continue;
    if (!(part.id in got)) {
      err(tpl.id, `${label} second() has no ${part.id}`);
      continue;
    }
    secondChecks++;
    const want = expected(part, inst.$);
    if (part.kind === 'symbolic') {
      const value = part.get(inst.$);
      if (!(Math.abs(got[part.id] - value) <= 1e-4 * Math.abs(value) + 1e-9)) err(tpl.id, `${label} second ${part.id}: ${got[part.id]} vs ${value}`);
    } else if (part.kind === 'choice') {
      if (got[part.id] !== want) err(tpl.id, `${label} second ${part.id}: ${got[part.id]} vs ${want}`);
    } else if (!Number.isFinite(got[part.id]) || Math.abs(got[part.id] - want) > 1e-4 * Math.max(1, Math.abs(want))) {
      err(tpl.id, `${label} second ${part.id}: ${got[part.id]} vs ${want}`);
    }
  }
}

/** The version's symbols as TeX prints them, with their values, for reading the formulas in a solution. */
const texSymbols = (tpl, $) => Object.fromEntries(tpl.parts.filter((p) => p.kind === 'symbolic').flatMap((p) => p.vars).map((v) => [exprToTex(v, [v]).replace(/_\{(\w)\}/g, '_$1'), $[v]]));

/** The solution writes out every formula it asked for, and its symbolic steps hold. */
function checkFormulas(tpl, inst, label) {
  const values = texSymbols(tpl, inst.$);
  const math = render(inst).steps.flatMap((s) => [...s.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]));
  for (const tex of math) for (const w of algebra(tex, values).wrong) err(tpl.id, `${label} solution: ${w}`);
  const written = math.flatMap(chains).flat().filter((side) => texValue(side.tex) === null).map((side) => texValue(side.tex, values)).filter((v) => v !== null);
  for (const p of tpl.parts.filter((q) => q.kind === 'symbolic')) {
    const want = p.get(inst.$);
    if (!written.some((v) => Math.abs(v - want) <= 1e-9 * Math.max(1, Math.abs(want)))) err(tpl.id, `${label}: no step of the solution writes out ${p.id} = ${exprToTex(expected(p, inst.$), p.vars, p.alias)}`);
  }
}

/** A derivation asks for a chain of formulas, and knows a wrong turn for each one. */
function checkDerivation(tpl) {
  const formulas = tpl.parts.filter((p) => p.kind === 'symbolic');
  if (formulas.length < 2) err(tpl.id, `${formulas.length} formula part(s); a derivation asks for at least 2`);
  for (const p of formulas) if (!p.traps?.length) err(tpl.id, `formula ${p.id} has no trap`);
  for (const p of tpl.parts) if (!p.label) err(tpl.id, `part ${p.id} has no label`);
  for (const p of tpl.parts.filter((q) => q.kind === 'self')) if (!p.rubric) err(tpl.id, `the written part ${p.id} has no rubric`);
  const drawn = Array.from({ length: 12 }, (_, i) => instance(tpl, i + 1).$);
  for (const v of new Set(formulas.flatMap((p) => p.vars))) if (v !== 'g' && new Set(drawn.map(($) => $[v])).size < 2) err(tpl.id, `the symbol ${v} has the same value in every version`);
}

async function checkSim(tpl, inst, label) {
  if (!tpl.sim) return;
  const lab = await loadLab(tpl.lab);
  if (!lab) return err(tpl.id, `unknown lab ${tpl.lab}`);
  const state = lab.defaultState();
  applyProblem(lab, state, inst);
  if (!tpl.sim.read) return;
  const computed = {};
  lab.recompute(state, computed, headlessCtx());
  const got = tpl.sim.read(computed, state, inst.$);
  for (const [key, val] of Object.entries(got)) {
    simChecks++;
    const part = tpl.parts.find((p) => p.id === key);
    if (!part) {
      err(tpl.id, `sim.read returned unknown part ${key}`);
      continue;
    }
    const want = part.kind === 'choice' ? expected(part, inst.$) : part.get(inst.$);
    if (part.kind === 'choice') {
      if (val !== want) err(tpl.id, `${label} sim ${key}: lab says ${val}, problem says ${want}`);
    } else if (!withinTol(val, want, { ...part, abs: (part.abs ?? 0) * (part.scale ?? 1) })) {
      err(tpl.id, `${label} sim ${key}: lab ${val} vs problem ${want}`);
    }
  }
}

/** Every option of every choice part carries a `why`. */
function checkWhy(tpl, inst) {
  for (const p of tpl.parts.filter((q) => q.kind === 'choice')) {
    const opts = typeof p.options === 'function' ? p.options(inst.$) : p.options;
    for (const o of opts) if (!o.why) err(tpl.id, `option "${o.label ?? o.value}" of ${p.id} has no why`);
  }
}

/** Traps: at least two per numeric template, and each one fires with its own message. */
const trapStats = new Map();
function checkTraps(tpl, inst) {
  for (const p of tpl.parts.filter((q) => q.kind === 'numeric')) {
    for (const [fn, msg] of p.traps || []) {
      const key = `${tpl.id}:${p.id}:${msg}`;
      const st = trapStats.get(key) || { tried: 0, fired: 0 };
      st.tried++;
      const v = fn(inst.$) / (p.scale ?? 1);
      if (Number.isFinite(v)) {
        const r = grade(p, inst.$, String(v));
        if (!r.correct && r.feedback === (typeof msg === 'function' ? msg(inst.$) : msg)) st.fired++;
      }
      trapStats.set(key, st);
    }
  }
}

/** Varied by structure: it says what it varies, or a choice picks among configurations. */
const structural = (t) => (Array.isArray(t.variety) ? t.variety.length > 0 : !!t.variety) || Object.values(t.vars || {}).some((v) => v?.type === 'choice' && v.options?.some((o) => typeof o.value !== 'number'));
const conceptual = (t) => t.parts.length > 0 && t.parts.every((p) => p.kind === 'choice' || p.kind === 'self');

const seen = new Set();
for (const tpl of PROBLEMS) {
  if (ONLY && !tpl.id.startsWith(ONLY)) continue;
  if (seen.has(tpl.id)) err(tpl.id, 'duplicate id');
  seen.add(tpl.id);
  if (!EXAMS.some((e) => e.id === tpl.exam)) err(tpl.id, `unknown exam ${tpl.exam}`);
  if (tpl.lab && !LAB_META[tpl.lab]) err(tpl.id, `unknown lab ${tpl.lab}`);
  if (!CHAPTER_ORDER.includes(tpl.ch)) err(tpl.id, `unknown chapter ${tpl.ch}`);
  if (!CHAPTER_TITLES[tpl.ch]) err(tpl.id, `chapter ${tpl.ch} has no title`);
  if (tpl.sim && !tpl.lab) err(tpl.id, 'sim without lab');
  if (typeof tpl.second !== 'function' && !tpl.sim) err(tpl.id, 'no second method and no lab');
  if (!tpl.cases.length) err(tpl.id, 'no worked case');
  if (!tpl.title) err(tpl.id, 'no title for the practice list');
  if (!Array.isArray(tpl.hints) || tpl.hints.length < 2 || tpl.hints.length > 3) {
    err(tpl.id, `${tpl.hints?.length ?? 0} hints; want 2 or 3`);
  }
  if (tpl.level !== 1 && tpl.level !== 2 && tpl.level !== 3) err(tpl.id, `level ${tpl.level} is not 1, 2, or 3`);
  for (const pid of tpl.principles || []) if (!PRINCIPLES[pid]) err(tpl.id, `unknown principle ${pid}`);
  const numericParts = tpl.parts.filter((p) => p.kind === 'numeric');
  if (numericParts.length) {
    const n = numericParts.reduce((k, p) => k + (p.traps?.length || 0), 0);
    if (n < 2) err(tpl.id, `${n} trap(s) on its numeric parts; want at least 2`);
  }

  if (tpl.kind === 'derivation') checkDerivation(tpl);

  for (const c of tpl.cases) {
    let inst;
    try {
      inst = build(tpl, c.v);
    } catch (e) {
      err(tpl.id, `case ${c.src}: ${e.message}`);
      continue;
    }
    if (!tpl.valid(inst.$)) err(tpl.id, `case ${c.src} fails valid()`);
    for (const [pid, want] of Object.entries(c.want)) {
      const part = tpl.parts.find((p) => p.id === pid);
      if (!part) {
        err(tpl.id, `case ${c.src}: no part ${pid}`);
        continue;
      }
      const got = expected(part, inst.$);
      const ok = part.kind === 'numeric'
        ? withinTol(got, want, { tol: 0.01, abs: Math.max(part.abs ?? 0, 1e-9) })
        : JSON.stringify([].concat(got).sort()) === JSON.stringify([].concat(want).sort());
      if (!ok) err(tpl.id, `case ${c.src} part ${pid}: got ${typeof got === 'number' ? got.toPrecision(6) : JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
      if (part.kind === 'numeric' && !grade(part, inst.$, String(want)).correct) err(tpl.id, `case ${c.src} part ${pid}: grader rejects ${want}`);
    }
    checkAnswers(tpl, inst, `case ${c.src}`);
    checkRender(tpl, inst);
    checkSecond(tpl, inst, `case ${c.src}`);
    try {
      await checkSim(tpl, inst, `case ${c.src}`);
    } catch (e) {
      err(tpl.id, `case ${c.src} sim threw: ${e.message}`);
    }
  }

  const n = Object.keys(tpl.vars).length ? SAMPLES : 1;
  for (let seed = 1; seed <= n; seed++) {
    let inst;
    try {
      inst = instance(tpl, seed);
    } catch (e) {
      err(tpl.id, e.message);
      break;
    }
    checkAnswers(tpl, inst, `seed ${seed}`);
    checkFinish(tpl, inst, `seed ${seed}`);
    checkFormulas(tpl, inst, `seed ${seed}`);
    checkWording(tpl, inst);
    checkWhy(tpl, inst);
    checkTraps(tpl, inst);
    try {
      checkRender(tpl, inst);
    } catch (e) {
      err(tpl.id, `render threw: ${e.message}`);
    }
    if (seed <= 3) {
      for (const p of tpl.parts.filter((q) => q.kind === 'symbolic')) {
        const key = expected(p, inst.$);
        if (!gradeSymbolic(p, key, inst.$).correct) err(tpl.id, `grader rejects its own key for ${p.id}`);
        if (gradeSymbolic(p, `(${key})*1.1`, inst.$).correct) err(tpl.id, `grader accepts a wrong answer for ${p.id}`);
        for (const [trap, msg] of p.traps || []) {
          let r;
          try {
            r = gradeSymbolic(p, typeof trap === 'function' ? trap(inst.$) : trap, inst.$);
          } catch (e) {
            err(tpl.id, `trap "${msg}" of ${p.id}: ${e.message}`);
            continue;
          }
          if (r.correct || r.feedback !== msg) err(tpl.id, `the trap "${msg}" of ${p.id} gives ${r.correct ? 'a right answer' : `"${r.feedback}"`}`);
        }
      }
    }
    checkSecond(tpl, inst, `seed ${seed}`);
    try {
      await checkSim(tpl, inst, `seed ${seed}`);
    } catch (e) {
      err(tpl.id, `seed ${seed} sim threw: ${e.message}`);
      break;
    }
  }
}

for (const [key, st] of trapStats) {
  if (st.fired < 0.75 * st.tried) err(key.split(':')[0], `trap "${key.split(':').slice(2).join(':')}" fires in ${st.fired} of ${st.tried} versions`);
}
if (!ONLY) {
  for (const exam of EXAMS) {
    const tpls = problemsForExam(exam.id);
    if(!tpls.length && !exam.labs.length)continue; // Planned units are measured as empty, not asserted built.
    const share = tpls.filter(conceptual).length / Math.max(1, tpls.length);
    if (!tpls.some((t) => t.kind === 'derivation' && t.parts.some((p) => p.kind === 'self'))) err(exam.id, 'no derivation asks for a written argument');
    if (share < 0.25) err(exam.id, `${Math.round(share * 100)}% conceptual; the standard asks at least 25%`);
  }
  const varied = PROBLEMS.filter(structural).length / PROBLEMS.length;
  if (varied < 0.6) err('bank', `${Math.round(varied * 100)}% of templates varied by structure; the standard asks 60%`);
}

for (const [s, v] of [
  ['222', 222],
  ['1.219 m', 1.219],
  ['−4', -4],
  ['1/2', 0.5],
  ['3.61 m/s', 3.61],
]) {
  if (Math.abs(parseNumber(s)-v)>1e-12*Math.max(1,Math.abs(v))) err('engine', `parseNumber(${s}) = ${parseNumber(s)}`);
}

{
  const progress = createProgress(memoryStorage());
  const t0 = Date.parse('2026-09-01T12:00:00Z');
  const DAY = 864e5;
  let it = progress.record('u1.accumulate', { correct: true, clean: true, now: t0 });
  if (it.box !== 1 || it.due !== t0 + INTERVAL_DAYS[1] * DAY) err('progress', 'a clean solve should move to box 1');
  const tpls = problemsForExam('u1');
  const n = Math.min(8, tpls.length);
  const a = pickSet(tpls, progress, { n, seed: 42 });
  const b = pickSet(tpls, progress, { n, seed: 42 });
  if (a.length !== n) err('pickSet', `picked ${a.length} of ${n}`);
  if (new Set(a.map((t) => t.id)).size !== a.length) err('pickSet', 'duplicate problem');
  if (a.map((t) => t.id).join() !== b.map((t) => t.id).join()) err('pickSet', 'same seed gave different sets');
  // The cumulative final is 8 problems from the whole bank. It must reach every unit, whatever the seed.
  for (let seed = 1; seed <= 400; seed++) {
    const final = pickSet(PROBLEMS, progress, { n: 8, seed });
    const units = new Set(final.map((t) => t.exam));
    if (units.size !== EXAMS.length) {
      err('pickSet', `cumulative final with seed ${seed} covers only ${[...units].join(', ')}`);
      break;
    }
    if (final.some((t, i) => i && CHAPTER_ORDER.indexOf(final[i - 1].ch) > CHAPTER_ORDER.indexOf(t.ch))) err('pickSet', `seed ${seed}: the final is not in chapter order`);
  }
  if (new Set(a.map((t) => t.ch)).size < Math.min(n, new Set(tpls.map((t) => t.ch)).size)) err('pickSet', 'Unit 1 set skipped a chapter');
}

/*
 * The study path (src/problems/sequence.js) is the one place that says which chapter a problem is in.
 * Each problem appears once, in a chapter of its own unit. A chapter is one topic: 3 to 8 problems,
 * so that clean solves in it are evidence about that topic when the worked examples fade.
 */
if (!ONLY) {
  const placed = new Map();
  for (const c of CHAPTERS) {
    const ids = c.stages.flatMap(([, list]) => list);
    if (!c.title) err(`chapter ${c.ch}`, 'no title');
    if (ids.length < 3 || ids.length > 8) err(`chapter ${c.ch}`, `${ids.length} problems; want 3 to 8`);
    if (!ids.some((id) => PROBLEMS.find((t) => t.id === id)?.kind === 'derivation')) err(`chapter ${c.ch}`, 'no derivation problem');
    for (const [name, list] of c.stages) if (!name || !list.length) err(`chapter ${c.ch}`, `stage "${name}" is empty or has no name`);
    for (const id of ids) {
      const t = PROBLEMS.find((x) => x.id === id);
      if (!t) err(`chapter ${c.ch}`, `lists ${id}, which does not exist`);
      else if (t.exam !== `u${c.ch.split('.')[0]}`) err(id, `chapter ${c.ch} is not in ${t.exam}`);
      if (placed.has(id)) err(id, `listed twice: ${placed.get(id)} and ${c.ch}`);
      placed.set(id, c.ch);
    }
  }
  for (const t of PROBLEMS) {
    if (!placed.has(t.id)) err(t.id, 'not on the study path');
    else if (t.ch !== placed.get(t.id)) err(t.id, `carries chapter ${t.ch}, but the path has it in ${placed.get(t.id)}`);
    if (!stageOf(t.id) || !Number.isFinite(sequenceRank(t.id))) err(t.id, 'no stage or rank');
  }
  if (CHAPTER_ORDER.join() !== CHAPTERS.map((c) => c.ch).join()) err('chapters', 'CHAPTER_ORDER is not the path order');

  /* Principle tags: a deciding principle on every problem, and every principle decides something. */
  for (const t of PROBLEMS) {
    const tags = PRINCIPLE_TAGS[t.id] || [];
    if (!tags.length) err(t.id, 'no principle tags');
    if (tags.length > 3 || new Set(tags).size !== tags.length) err(t.id, 'want one primary and at most two different secondary principles');
    if (t.principles !== PRINCIPLE_TAGS[t.id]) err(t.id, 'principle tags are not on the template');
    // The worked example for a new chapter prints the formula, which is the same at any numbers.
    if (t.parts.some((p) => p.kind === 'symbolic') && t.guided !== false) err(t.id, 'asks for a formula, so it needs guided: false');
  }
  for (const id of Object.keys(PRINCIPLE_TAGS)) if (!seen.has(id)) err(id, 'principle tags name a problem that does not exist');
  const tagged = Object.values(PRINCIPLE_TAGS);
  for (const [id, x] of Object.entries(PRINCIPLES)) {
    for (const k of ['name', 'statement', 'cue', 'family']) if (!x[k]) err(`principle ${id}`, `no ${k}`);
    if (!tagged.some((t) => t[0] === id)) err(`principle ${id}`, 'decides no problem');
    if (tagged.filter((t) => t.includes(id)).length < 2) err(`principle ${id}`, 'on fewer than 2 problems, so it cannot be practised');
  }
}

console.log(`${seen.size} templates · ${PROBLEMS.reduce((sum, p) => sum + p.cases.length, 0)} worked cases · ${secondChecks} second-method checks · ${simChecks} sim comparisons`);
for (const e of errors) console.log('FAIL ', e);
console.log(errors.length ? `${errors.length} failure(s)` : 'problems: all checks passed');
process.exit(errors.length ? 1 : 0);
