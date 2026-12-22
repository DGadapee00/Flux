#!/usr/bin/env node
/**
 * Every scene lab in a real browser: the shared check in packages/shells/scene/scene-check.mjs.
 *   LAYOUT_URL=http://127.0.0.1:5184/ node scripts/scene-checks.mjs
 */
import assert from 'node:assert/strict';
import { checkScenes } from '@flux/shells/scene/scene-check.mjs';
import { chromium } from './playwright.mjs';
import { EXAMS } from '../src/data/catalog.js';
import { loadLab } from '../src/labs/load.js';
import { problemsForLab } from '../src/problems/index.js';

const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE, args: ['--no-sandbox'] } : {}) });
const { labs, seen, fails } = await checkScenes({ browser, base: process.env.LAYOUT_URL || 'http://127.0.0.1:5184/', course: 'map2302', exams: EXAMS, loadLab, problemsForLab });
await browser.close();
assert.ok(labs, 'no scene labs');
if (fails.length) { console.error(`scenes: ${fails.length} problem(s)\n  ${fails.join('\n  ')}`); process.exit(1); }
console.log(`scenes: ${labs} labs, ${seen} scenario views at two widths; no labels touch, no answers leak, reduced motion is kept`);
