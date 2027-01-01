#!/usr/bin/env node
/**
 * Opens every lab in a real browser at 1280×800 and 390×844, on every scenario. Checks that no two
 * labels touch, none leaves the free space, every handle answers a drag, nothing scrolls sideways, no
 * equation in the notes is wider than its panel, and the page throws no error.
 *   node scripts/browser-checks.mjs http://127.0.0.1:5306 [--only lab,lab] [--unit u1] [--shots dir] [--notes] [--problems]
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { EXAMS } from '../src/data/catalog.js';

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i < 0 ? '' : args[i + 1]; };
const base = args[0];
const only = opt('--only').split(',').filter(Boolean);
const shots = opt('--shots');
if (shots) fs.mkdirSync(shots, { recursive: true });
const { chromium } = createRequire(import.meta.url)('playwright');
const bad = [];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

/** Runs in the page: labels that touch or leave the free space. */
const lookAt = () => {
  const t = window.__texts;
  const out = [];
  const box = document.querySelector('#plot').dataset.box.split(',').map(Number);
  t.forEach(([s, x0, y0, x1, y1], i) => {
    if (x0 < box[0] - 9 || x1 > box[2] + 9 || y0 < box[1] - 4 || y1 > box[3] + 6) out.push(`"${s}" leaves the free space`);
    t.slice(0, i).forEach(([q, a0, b0, a1, b1]) => { if (x0 < a1 + 1 && a0 < x1 + 1 && y0 < b1 && b0 < y1) out.push(`"${s}" touches "${q}"`); });
  });
  if (document.documentElement.scrollWidth > innerWidth) out.push('scrolls sideways');
  return out;
};

for (const [w, h] of [[1280, 800], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', hasTouch: w < 500 });
  const page = await ctx.newPage();
  const say = (m) => bad.push(`${w} ${m}`);
  page.on('pageerror', (e) => say(`page error ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') say(`console ${m.text().slice(0, 200)}`); });
  const go = async (hash) => {
    await page.goto('about:blank');
    await page.goto(`${base}/#/quantum/${hash}`);
    await page.waitForFunction(() => window.__gauss?.app?.lab && window.__texts);
    await page.waitForTimeout(500);
  };
  const shot = async (n) => { if (shots) await page.screenshot({ path: `${shots}/${w}-${n}.png` }); };
  const look = async (what) => { for (const x of await page.evaluate(lookAt)) say(`${what}: ${x}`); };
  const choose = async (sc) => { await page.selectOption('#scenario', sc); await page.waitForTimeout(220); };

  for (const exam of EXAMS.filter((e) => !opt('--unit') || e.id === opt('--unit'))) {
    for (const id of exam.labs.filter((l) => !only.length || only.includes(l))) {
      await go(`${exam.id}/${id}`);
      const list = await page.evaluate(() => window.__gauss.app.lab.scenarios.map((s) => s.id));
      for (const sc of list) {
        await choose(sc);
        await look(`${id}/${sc}`);
        await shot(`${id}-${sc}`);
      }
      await choose(list[0]);
      const n = await page.evaluate(() => window.__gauss.app.lab.handles().length);
      if (!n) say(`${id} has nothing to grab`);
      for (let i = 0; i < n; i++) {
        await choose(list[1]);
        await choose(list[0]);
        const at = await page.evaluate((k) => {
          const g = window.__gauss.app.lab.handles()[k];
          const c = document.querySelector('#plot').getBoundingClientRect();
          const before = JSON.stringify(window.__gauss.state);
          return g && { x: c.left + (g.box ? (g.box.x0 + g.box.x1) / 2 : g.x), y: c.top + (g.box ? (g.box.y0 + g.box.y1) / 2 : g.y), before };
        }, i);
        if (!at) continue;
        let moved = false;
        for (const [dx, dy] of [[26, -22], [-26, 22]]) {
          await page.mouse.move(at.x, at.y);
          await page.mouse.down();
          await page.mouse.move(at.x + dx / 2, at.y + dy / 2);
          await page.mouse.move(at.x + dx, at.y + dy);
          await page.mouse.up();
          await page.waitForTimeout(80);
          if (await page.evaluate((b) => JSON.stringify(window.__gauss.state) !== b, at.before)) moved = true;
        }
        if (!moved) say(`${id}: handle ${i} does not answer`);
        await look(`${id} after drag ${i}`);
      }
      await choose(list[0]);
      await page.evaluate(() => document.querySelector('#btn-work-first').click());
      await page.waitForTimeout(250);
      await look(`${id} blind`);
      await shot(`${id}-zblind`);
    }
    if (args.includes('--notes')) {
      await go(`${exam.id}/${exam.labs[0]}`);
      await page.evaluate(() => document.querySelector('#btn-notes').click());
      await page.waitForSelector('#notes section.topic');
      await page.waitForTimeout(500);
      const r = await page.evaluate(() => {
        const n = document.querySelector('#notes');
        const edge = n.querySelector('.nt-doc').getBoundingClientRect().right + 2;
        const wide = [...n.querySelectorAll('.katex-display, svg, table')].filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 2);
        const over = [...n.querySelectorAll('p .katex, li .katex, td .katex')].filter((e) => e.getBoundingClientRect().right > edge);
        return { wide: [...wide, ...over].map((e) => e.textContent.slice(0, 60)), high: n.scrollHeight, page: n.clientHeight, side: n.scrollWidth > n.clientWidth + 1 };
      });
      for (const x of r.wide) say(`${exam.id} notes: too wide: ${x}`);
      if (r.side) say(`${exam.id} notes scroll sideways`);
      if (shots) {
        for (let y = 0, k = 0; y < r.high; y += r.page - 60, k++) {
          await page.evaluate((v) => { document.querySelector('#notes').scrollTop = v; }, y);
          await page.waitForTimeout(80);
          await shot(`n${exam.id}-${String(k).padStart(2, '0')}`);
        }
      }
    }
    if (args.includes('--problems')) {
      const { PROBLEMS } = await import('../src/problems/index.js');
      for (const p of PROBLEMS.filter((x) => x.exam === exam.id)) {
        await go(`${exam.id}/${exam.labs[0]}?p=${p.id}&s=3`);
        const over = await page.evaluate(() => { const b = document.querySelector('#problems'); return b.scrollWidth > b.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth; });
        if (over) say(`${p.id} scrolls sideways`);
        await shot(`p-${p.id}`);
      }
    }
  }
  await ctx.close();
}
await browser.close();
if (bad.length) {
  console.error(bad.join('\n'));
  process.exit(1);
}
console.log('browser checks: clean');
