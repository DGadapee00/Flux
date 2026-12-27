#!/usr/bin/env node
/**
 * Layout check: every lab and scenario at 1280×800 and 380×820, against the dev server.
 * The readout bar covers no panel and no plot, its values fit, and nothing scrolls sideways.
 * Then the notes at 390 px: no displayed equation is wider than the page.
 * Start `npm run dev` first. LAYOUT_URL points it at another server.
 */
import { checkLayout } from '@flux/shells/engineering/layout-check.mjs';
import { EXAMS } from '../src/data/catalog.js';
import { COURSE } from '../src/engine/router.js';
import { chromium } from './playwright.mjs';

const base = process.env.LAYOUT_URL || 'http://localhost:5199/';
const routes = EXAMS.flatMap((e) => (e.labs || []).map((lab) => `#/${COURSE}/${e.id}/${lab}`));
const { views, plots, fails } = await checkLayout({ chromium, base, routes });

const browser = await chromium.launch();
let equations = 0;
await Promise.all(
  EXAMS.map(async (e) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(`${base}#/${COURSE}/${e.id}/${e.labs[0]}?n=s1`);
    await page.waitForSelector('.nt-doc .katex-display');
    await page.evaluate(() => document.fonts.ready);
    const found = await page.evaluate(() =>
      [...document.querySelectorAll('.nt-doc .katex-display')].map((el) => ({
        over: el.scrollWidth - el.clientWidth,
        tex: el.querySelector('annotation')?.textContent.trim().slice(0, 60),
      })),
    );
    equations += found.length;
    for (const f of found) if (f.over > 1) fails.push(`${e.id} notes at 390: ${f.over}px too wide: ${f.tex}`);
  }),
);
await browser.close();
if (fails.length) {
  console.error(`layout: ${fails.length} problem(s)\n  ${fails.join('\n  ')}`);
  process.exit(1);
}
console.log(`layout: ${views} views (${routes.length} labs, every scenario, 2 sizes) · ${plots} with a plot · no overlap · ${equations} equations fit a phone`);
