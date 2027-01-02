#!/usr/bin/env node
/**
 * Draws the figures in the notes. Each is an SVG computed here from the course's own models, and written
 * between `<!-- fig:name -->` and `<!-- /fig -->`. Run `npm run figures -w @flux/quantum` after a change.
 * With --check it writes nothing and fails if a file is out of date.
 */
import fs from 'node:fs';
import { FIGURES } from './figures/all.mjs';

const dir = new URL('../src/notes/content/', import.meta.url);
const check = process.argv.includes('--check');
let stale = 0;
const used = new Set();
for (const file of fs.readdirSync(dir)) {
  const at = new URL(file, dir);
  const html = fs.readFileSync(at, 'utf8');
  const next = html.replace(/<!-- fig:([\w-]+) -->[\s\S]*?<!-- \/fig -->/g, (_, name) => {
    if (!FIGURES[name]) throw new Error(`${file}: no figure called ${name}`);
    used.add(name);
    return `<!-- fig:${name} -->${FIGURES[name]()}<!-- /fig -->`;
  });
  if (next === html) continue;
  stale++;
  if (!check) fs.writeFileSync(at, next);
}
const idle = Object.keys(FIGURES).filter((n) => !used.has(n));
if (idle.length) { console.error(`figures: never used: ${idle.join(', ')}`); process.exit(1); }
if (check && stale) { console.error(`figures: ${stale} file(s) out of date. Run npm run figures.`); process.exit(1); }
console.log(`figures: ${used.size} drawn`);
