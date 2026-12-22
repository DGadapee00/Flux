#!/usr/bin/env node
/**
 * Browser smoke for EGN 3321, against the dev server on 5181 (or SMOKE_URL).
 *
 * At 1280×800 and 380×820, for every flat lab and scenario (and on a phone with the Explain sheet
 * open and shut): no page error, the plot canvas shows and has drawn, and the page does not scroll
 * sideways. A flat lab that plays starts and stops with Space. Then the shared layout check, the notes for each
 * unit (KaTeX, equation width, Escape, a worked example shown in its lab), and a practice problem
 * opening in its lab. `UNITS=u1,u2` limits it to those units, so that parts can run side by side.
 */
import { checkLayout } from '@flux/shells/engineering/layout-check.mjs';
import { EXAMS } from '../src/data/catalog.js';
import { loadLab } from '../src/labs/load.js';
import { COURSE } from '../src/engine/router.js';
import { NOTES } from '../src/notes/index.js';
import { chromium } from './playwright.mjs';

const BASE = process.env.SMOKE_URL || 'http://localhost:5181/';
const ONLY = process.env.UNITS?.split(',');
const UNITS = EXAMS.filter((e) => !ONLY || ONLY.includes(e.id));
const SIZES = [[1280, 800], [380, 820]];
const fails = [];
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});

async function go(hash, lab) {
  await page.goto(`${BASE}${hash}`, { waitUntil: 'networkidle' });
  await page.waitForFunction((id) => window.__flux?.app?.lab?.id === id, lab, { timeout: 10000 });
  await page.waitForTimeout(350);
}

/** What the page shows right now: the plot, how much it drew, and the page width. */
function look() {
  const vis = (el) => {
    if (!el || el.hidden) return null;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden') return null;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1 ? r : null;
  };
  const plot = document.getElementById('plot');
  const shown = !!vis(plot) && document.getElementById('c').hidden;
  let ink = 0;
  if (shown) {
    const ctx = plot.getContext('2d');
    const { data } = ctx.getImageData(0, 0, plot.width, plot.height);
    for (let i = 3; i < data.length; i += 4 * 7) if (data[i] > 0 && data[i - 1] + data[i - 2] + data[i - 3] > 300) ink++;
  }
  return {
    shown,
    ink,
    sideways: document.documentElement.scrollWidth > window.innerWidth + 1,
  };
}

// Scene labs have no plot canvas. scene-checks.mjs drives them.
const scenes = new Set();
for (const id of UNITS.flatMap((e) => e.labs)) if ((await loadLab(id)).scene) scenes.add(id);

let views = 0;
let plays = 0;
for (const [w, h] of SIZES) {
  await page.setViewportSize({ width: w, height: h });
  for (const exam of UNITS) {
    for (const lab of exam.labs.filter((id) => !scenes.has(id))) {
      await go(`#/${COURSE}/${exam.id}/${lab}`, lab);
      const scenarios = await page.evaluate(() => [...document.querySelectorAll('#scenario option')].map((o) => o.value));
      for (const sc of scenarios) {
        await page.selectOption('#scenario', sc);
        for (const sheet of w <= 720 ? [false, true] : [false]) {
          const open = await page.evaluate(() => document.body.classList.contains('sheet-explain'));
          if (open !== sheet) await page.click('#btn-sheet');
          await page.waitForTimeout(450);
          const r = await page.evaluate(look);
          views++;
          const tag = `${lab}/${sc} at ${w}×${h}${sheet ? ', Explain open' : ''}`;
          if (!r.shown) fails.push(`${tag}: the plot canvas is not showing`);
          if (r.ink < 200) fails.push(`${tag}: the plot drew almost nothing (${r.ink} samples)`);
          if (r.sideways) fails.push(`${tag}: the page scrolls sideways`);
        }
        if (w <= 720 && (await page.evaluate(() => document.body.classList.contains('sheet-explain')))) await page.click('#btn-sheet');
      }
      if (w > 720 && (await page.evaluate(() => typeof window.__flux.state.anim?.playing === 'boolean'))) {
        const playing = () => page.evaluate(() => window.__flux.state.anim.playing);
        await page.evaluate(() => document.activeElement?.blur());
        const was = await playing();
        await page.keyboard.press(' ');
        if ((await playing()) === was) fails.push(`${lab}: Space does not start or stop it`);
        plays++;
      }
    }
  }
}

// The readout bar against the panels, from the engineering shell.
const routes = UNITS.flatMap((e) => e.labs.filter((lab) => !scenes.has(lab)).map((lab) => `#/${COURSE}/${e.id}/${lab}`));
const layout = await checkLayout({ chromium, base: BASE, routes });
fails.push(...layout.fails);

// Notes: each unit at both sizes.
for (const [w, h] of SIZES) {
  await page.setViewportSize({ width: w, height: h });
  for (const exam of UNITS.map((e) => e.id).filter((id) => NOTES[id])) {
    const lab = EXAMS.find((e) => e.id === exam).labs[0];
    await go(`#/${COURSE}/${exam}/${lab}`, lab);
    await page.keyboard.press('n');
    await page.waitForSelector(`#notes:not([hidden]) .nt-doc section.topic[id^="nt-${exam}-"]`, { timeout: 10000 });
    const r = await page.evaluate(() => {
      const panel = document.getElementById('notes');
      const box = panel.getBoundingClientRect();
      return {
        sections: panel.querySelectorAll('.nt-doc section.topic').length,
        katex: panel.querySelectorAll('.katex-error').length,
        wide: [...panel.querySelectorAll('.katex-display')].filter((d) => d.scrollWidth > d.clientWidth + 1).map((d) => d.querySelector('annotation')?.textContent.trim().slice(0, 50)),
        sideways: panel.scrollWidth > panel.clientWidth + 1 || document.documentElement.scrollWidth > window.innerWidth + 1,
        inside: box.left >= 0 && box.right <= window.innerWidth + 1,
      };
    });
    const tag = `notes ${exam} at ${w}×${h}`;
    if (r.sections !== NOTES[exam].sections.length) fails.push(`${tag}: ${r.sections} sections, want ${NOTES[exam].sections.length}`);
    if (r.katex) fails.push(`${tag}: ${r.katex} KaTeX errors`);
    if (r.wide.length) fails.push(`${tag}: equations wider than the column: ${r.wide.join(' | ')}`);
    if (r.sideways || !r.inside) fails.push(`${tag}: scrolls sideways or leaves the screen`);
    if (exam === 'u1') {
      await page.click('#notes .nt-show[data-ex="s7:2"]');
      await page.waitForFunction(() => Math.abs((window.__flux?.computed?.nearD ?? NaN) - 8000) < 1, null, { timeout: 10000 });
    }
    if (await page.evaluate(() => !document.getElementById('notes').hidden)) await page.keyboard.press('Escape');
    if (!(await page.evaluate(() => document.getElementById('notes').hidden))) fails.push(`${tag}: Escape did not close the notes`);
  }
}

// Practice: a problem with a lab opens in that lab with the problem's numbers.
if (UNITS.some((e) => e.id === 'u1')) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await go(`#/${COURSE}/u1/relative?p=u1.12.passing&s=0`, 'relative');
  await page.waitForFunction(() => Math.abs((window.__flux?.computed?.nearT ?? NaN) - 8) < 1e-6, null, { timeout: 10000 }).catch(() => {
    fails.push('practice: u1.12.passing did not set the lab to its 8 s pass');
  });
  if (!(await page.evaluate(() => !document.getElementById('problems').hidden))) fails.push('practice: the problem panel did not open from the link');
}

await browser.close();
for (const e of errors) fails.push(`page error: ${e}`);
if (fails.length) {
  console.error(`smoke: ${fails.length} problem(s)\n  ${fails.join('\n  ')}`);
  process.exit(1);
}
console.log(`smoke: ${views} lab views at 1280×800 and 380×820 · ${plays} play with Space · layout ${layout.views} views · notes for ${UNITS.length} units at both sizes · practice opens a problem in its lab · no page errors`);
