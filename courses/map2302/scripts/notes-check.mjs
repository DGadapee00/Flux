#!/usr/bin/env node
/**
 * Notes check: src/notes/index.js against src/notes/content/.
 * Section ids and titles match. Labs, chapters, and topics exist.
 * Every setup matches one worked example, and the lab agrees within 2%.
 * Every \( \) and \[ \] typesets.
 * Every worked example poses its problem, works it in at least three numbered steps and closes with
 * a check or a lesson. Its printed arithmetic is recomputed, and it prints the numbers its lab reads.
 * Every section but the formula sheet has a worked example. The file has PHY 2049's structure:
 * header.top with a legend and a toc, and sections grouped into parts (DECISIONS.md, D32).
 * No word count (D16), and no fixed box recipe (D32).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import katex from 'katex';
import { LAB_META, EXAMS } from '../src/data/catalog.js';
import { loadLab } from '../src/labs/load.js';
import { NOTES, sectionForProblem } from '../src/notes/index.js';
import { SETUPS, applyExample, matchExamples, setupsFor } from '../src/notes/setups.js';
import { CHAPTER_ORDER, PROBLEMS } from '../src/problems/index.js';
import { headlessCtx } from '../src/problems/simbridge.js';
import { arithmetic, chains, texValue } from './tex-arith.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// The registry is one file per unit (src/notes/units/), each loading its own HTML.
const src = (fs.existsSync(path.join(root,'src/notes/units')) ? fs.readdirSync(path.join(root, 'src/notes/units')) : []).map((f) => fs.readFileSync(path.join(root, 'src/notes/units', f), 'utf8')).join('\n');
const onlyAt = process.argv.indexOf('--only');
const ONLY = onlyAt >= 0 ? process.argv[onlyAt + 1] : '';
const topics = new Set(PROBLEMS.flatMap((p) => p.topics || []));
const fails = [];
const fail = (set, msg) => fails.push(`${set}: ${msg}`);

const unescape = (s) => s
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'")
  .replace(/&amp;/g, '&');
const text = (html) => unescape(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

const MATH = /\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g;
const mathIn = (html) => [...html.matchAll(MATH)].map((m) => unescape(m[1] ?? m[2]));
const EXAMPLE = /<div class="box ex"><span class="tag">([\s\S]*?)<\/span>([\s\S]*?)<\/div>/g;
/** Every number an example prints, as a figure or as arithmetic such as 4/3. */
const numbersIn = (html) => [
  ...[...unescape(html).matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0])),
  ...mathIn(html).flatMap((tex) => chains(tex).flat()).map((side) => texValue(side.tex)).filter(Number.isFinite),
];
/** A reading is printed when a number matches it within 1%, in its SI unit or in milli, micro or kilo. */
const prints = (numbers, want) => want === 0 || numbers.some((n) => [1, 1e3, 1e6, 1e-3].some((k) => Math.abs(Math.abs(n) - Math.abs(want * k)) <= 0.01 * Math.abs(want * k)));

/** Units rebuilt to the December 2026 lab and example rules (docs/superpowers/specs/2026-12-21-map2302-refactor-design.md). */
const REBUILT = new Set(['u1', 'u2', 'u3', 'u4']);

let sections = 0;
let examples = 0;
let sums = 0;
let formulas = 0;
let shown = 0;
let readings = 0;
const words = {};
for (const [key, set] of Object.entries(NOTES)) {
  if (ONLY && key !== ONLY) continue;
  const name = `${key} (${set.title})`;
  const exam = EXAMS.find((e) => e.id === set.exam);
  if (key !== set.exam) fail(name, `registered under "${key}" but says exam "${set.exam}"`);
  if (!exam) fail(name, `exam "${set.exam}" is not in the catalog`);
  if (!src.includes(`import('../content/${set.file}?raw')`)) fail(name, `load() does not import ../content/${set.file}`);
  const file = path.join(root, 'src/notes/content', set.file);
  if (!fs.existsSync(file)) {
    fail(name, `missing file src/notes/content/${set.file}`);
    continue;
  }
  const html = fs.readFileSync(file, 'utf8');
  if (html.includes('$')) fail(name, 'a dollar sign is not a math delimiter in the notes');

  const found = [...html.matchAll(/<section class="topic" id="([^"]+)">\s*<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => ({
    id: m[1],
    title: text(m[2].replace(/<span class="n">[^<]*<\/span>/, '')),
  }));
  const ids = set.sections.map((s) => s.id);
  if (found.map((f) => f.id).join() !== ids.join()) fail(name, `sections in the file (${found.map((f) => f.id).join(' ')}) differ from the registry (${ids.join(' ')})`);
  for (const f of found) {
    const reg = set.sections.find((s) => s.id === f.id);
    if (reg && reg.title !== f.title) fail(name, `${f.id} is titled "${f.title}" in the file but "${reg.title}" in the registry`);
  }

  words[key] = text(html.replace(/<head>[\s\S]*?<\/head>/, '')).split(' ').filter(Boolean).length;
  for (const [what, re] of [['header.top', /<header class="top">/], ['a legend', /class="legend"/], ['a toc', /class="toc"/], ['a div.part', /<div class="part">/]]) {
    if (!re.test(html)) fail(name, `no ${what} (PHY 2049's structure, D32)`);
  }
  // The story: each Part says why it comes next, and each section opens with what it adds.
  for (const m of html.matchAll(/<div class="part"><div class="eyebrow">([^<]*)<\/div><h2>([^<]*)<\/h2>(\s*<p>)?/g)) {
    if (m[1] !== 'Reference' && !m[3]) fail(name, `part "${m[2]}": no bridge paragraph`);
  }
  for (const s of set.sections) {
    if (s.title === 'Formula sheet') continue;
    if (!new RegExp(`<section class="topic" id="${s.id}"><h2>[\\s\\S]*?</h2>\\s*<p class="lead-in">`).test(html)) fail(name, `${s.id}: no lead-in paragraph`);
  }
  if (html.includes('—')) fail(name, 'an em dash (Voice rules)');
  for (const s of set.sections) {
    if (s.title === 'Formula sheet') continue;
    const sec = html.match(new RegExp(`<section class="topic" id="${s.id}">([\\s\\S]*?)</section>`))?.[1] || '';
    if (!/<div class="box ex">/.test(sec)) fail(name, `${s.id}: no worked example`);
  }

  for (const [, tagHtml, inner] of html.matchAll(EXAMPLE)) {
    examples++;
    const who = `example "${text(tagHtml).replace(/^Worked example · /, '')}"`;
    const shape = inner.trim().match(/^<p>[\s\S]*?<\/p>\s*<ol>([\s\S]*?)<\/ol>\s*<p>[\s\S]*<\/p>$/);
    if (!shape) fail(name, `${who}: not a problem, numbered steps and a closing line`);
    else if ((shape[1].match(/<li>/g) || []).length < 3) fail(name, `${who}: fewer than three steps`);
    for (const tex of mathIn(inner)) {
      const { compared, wrong } = arithmetic(tex);
      sums += compared;
      for (const w of wrong) fail(name, `${who}: ${w}`);
    }
  }

  // A rebuilt unit says which examples are situations and which are bare methods for the exam.
  if (REBUILT.has(key)) {
    const kinds = { Situation: 0, Method: 0 };
    for (const sec of html.matchAll(/<section class="topic" id="([^"]+)">([\s\S]*?)<\/section>/g)) {
      const tags = [...sec[2].matchAll(EXAMPLE)].map((m) => text(m[1]));
      const hits = matchExamples(set.exam, sec[1], tags);
      tags.forEach((tag, i) => {
        const kind = tag.match(/^Worked example · (Situation|Method) · /)?.[1];
        if (!kind) fail(name, `example "${tag}": its tag says neither Situation nor Method`);
        else kinds[kind]++;
        if (kind === 'Situation' && hits[i] < 0) fail(name, `example "${tag}": a situation has to open in a lab`);
      });
    }
    if (kinds.Situation < kinds.Method) fail(name, `${kinds.Situation} situations against ${kinds.Method} method examples: at least half have to be situations`);
  }

  for (const s of set.sections) {
    sections++;
    if (s.lab && !LAB_META[s.lab]) fail(name, `${s.id}: no lab "${s.lab}"`);
    if (s.lab && exam && !exam.labs.includes(s.lab)) fail(name, `${s.id}: lab "${s.lab}" is not one of ${exam.id}'s labs`);
    for (const ch of s.ch) if (!CHAPTER_ORDER.includes(ch)) fail(name, `${s.id}: no chapter "${ch}"`);
    for (const id of s.problems || []) {
      const p = PROBLEMS.find((x) => x.id === id);
      if (!p) fail(name, `${s.id}: no problem "${id}"`);
      else if (!s.ch.includes(p.ch)) fail(name, `${s.id}: names ${id}, which is in chapter ${p.ch}, not ${s.ch}`);
    }
    for (const t of s.topics || []) if (!topics.has(t)) fail(name, `${s.id}: no problem carries the topic "${t}"`);
  }

  for (const s of set.sections) {
    const list = setupsFor(set.exam, s.id);
    if (!list.length) continue;
    const sec = html.match(new RegExp(`<section class="topic" id="${s.id}">([\\s\\S]*?)</section>`))?.[1] || '';
    const boxes = [...sec.matchAll(EXAMPLE)];
    const tags = boxes.map((m) => text(m[1]));
    const hits = matchExamples(set.exam, s.id, tags);
    list.forEach((ex, i) => {
      const who = `${s.id} example "${ex.tag ?? `#${ex.n}`}"`;
      const n = hits.filter((h) => h === i).length;
      if (n !== 1) fail(name, `${who}: matches ${n} worked examples in the section, not 1`);
      if (!LAB_META[ex.lab]) fail(name, `${who}: no lab "${ex.lab}"`);
      if (typeof ex.read !== 'function') fail(name, `${who}: no read()`);
    });
    for (const ex of list) {
      if (!LAB_META[ex.lab]) continue;
      const who = `${s.id} example "${ex.tag ?? `#${ex.n}`}"`;
      const lab = await loadLab(ex.lab);
      const state = lab.defaultState();
      const computed = {};
      try {
        applyExample(lab, state, ex);
        lab.recompute(state, computed, headlessCtx());
      } catch (error) {
        fail(name, `${who}: the lab throws on this setup: ${error.message}`);
        continue;
      }
      if (ex.scenario && state.scenarioId !== ex.scenario) {
        fail(name, `${who}: the ${ex.lab} lab has no scenario "${ex.scenario}"`);
        continue;
      }
      shown++;
      const printed = numbersIn(boxes[hits.indexOf(list.indexOf(ex))]?.[2] || '');
      for (const [k, [got, want]] of Object.entries(ex.read(computed, state) || {})) {
        readings++;
        const ok = Number.isFinite(got) && (want === 0 ? Math.abs(got) < 1e-6 : Math.abs(got - want) <= 0.02 * Math.abs(want));
        if (!ok) fail(name, `${who}: the lab reads ${k} = ${got}, the notes say ${want}`);
        if (!prints(printed, want)) fail(name, `${who}: the example never prints ${k} = ${want}, which its lab reads`);
      }
    }
  }

  const body = html.replace(/<script[\s\S]*?<\/script>/g, '');
  let rest = body;
  for (const [open, close, display] of [['\\[', '\\]', true], ['\\(', '\\)', false]]) {
    const re = new RegExp(`${open.replace(/[\\[()\]]/g, '\\$&')}([\\s\\S]*?)${close.replace(/[\\[()\]]/g, '\\$&')}`, 'g');
    rest = rest.replace(re, (_, tex) => {
      formulas++;
      if (/<[A-Za-z]/.test(tex)) fail(name, `"<" before a letter in ${open}${tex.slice(0, 40)}${close}`);
      try {
        katex.renderToString(unescape(tex.replace(/<[^>]+>/g, '')), { displayMode: display, throwOnError: true });
      } catch (error) {
        fail(name, `formula does not typeset: ${open}${tex.slice(0, 60)}${close} — ${String(error.message).split('\n')[0]}`);
      }
      return ' ';
    });
  }
  for (const d of ['\\(', '\\)', '\\[', '\\]']) if (rest.includes(d)) fail(name, `unpaired "${d}" left after typesetting`);
}

for (const [exam, bySec] of Object.entries(SETUPS)) {
  for (const sid of Object.keys(bySec)) {
    if (!NOTES[exam]?.sections.some((s) => s.id === sid)) fails.push(`setups: ${exam} ${sid} is not a notes section`);
  }
}

for (const ch of CHAPTER_ORDER) {
  if (!Object.values(NOTES).some((set) => set.sections.some((s) => s.ch.includes(ch)))) fails.push(`chapter ${ch}: no notes section teaches it`);
}
for (const p of PROBLEMS) {
  const hit = sectionForProblem(p);
  if (!hit || hit.set.exam !== p.exam || !hit.section.ch.includes(p.ch)) fails.push(`${p.id}: its notes link leaves chapter ${p.ch}`);
}
for (const exam of EXAMS) {
  const chs = CHAPTER_ORDER.filter((c) => c.startsWith(`${exam.n}.`));
  const span = `${chs[0]}–${chs.at(-1)}`;
  if (exam.chapters !== span || NOTES[exam.id].chapters !== span) fails.push(`${exam.id}: chapters read "${exam.chapters}" and "${NOTES[exam.id].chapters}", not "${span}"`);
}

const covered = PROBLEMS.filter((p) => Object.values(NOTES).some((set) => set.sections.some((s) => s.ch.includes(p.ch))));
const linked = covered.filter((p) => sectionForProblem(p));

if (fails.length) {
  console.error(`notes: ${fails.length} problem(s)\n  ${fails.join('\n  ')}`);
  process.exit(1);
}
console.log(`notes: ${Object.keys(NOTES).length} sets (${Object.entries(words).map(([k, n]) => `${k} ${n}`).join(', ')} words) · ${sections} sections · ${formulas} formulas typeset · ${linked.length}/${covered.length} problems link to a section · ${examples} worked examples (${sums} sums recomputed) · ${shown} shown in a lab (${readings} readings)`);
