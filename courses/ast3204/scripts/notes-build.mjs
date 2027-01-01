#!/usr/bin/env node
/**
 * Turn a unit's notes source into the page the notes panel loads.
 *   node scripts/notes-build.mjs            every source in src/notes/source/
 *
 * The source is plain text. Lines:
 *   = Unit number | Title          the first line
 *   > lede                          the second line
 *   ## Section title                sections s1, s2, … in order; `## {s6} Title` sets the id
 *   ? opening question
 *   ### Heading
 *   [ex Tag]  [key Tag]  [why Tag]  [mistake Tag]   open a box, [/] closes it
 *   1. step      - point            lists
 *   $$ … $$                         a displayed equation, on lines of its own
 *   @fig name | caption             a drawing from notes-figures.mjs
 *   | a | b |                       a table row; the first row is the head
 *   <…>                             passes through
 * Inside a line, $…$ is TeX, *…* is bold and [words](link) is a link.
 */
import fs from 'node:fs';
import { FIGURES } from './notes-figures.mjs';

const dir = new URL('../src/notes/source/', import.meta.url);
const out = new URL('../src/notes/content/', import.meta.url);
const BOX = { ex: 'Worked example', key: 'Key idea', why: 'Derivation', mistake: 'Common mistake' };

export function inline(s) {
  return s.split(/(\$[^$]+\$)/).map((part, i) => (i % 2
    ? `\\(${part.slice(1, -1).replace(/</g, '&lt;').replace(/>/g, '&gt;')}\\)`
    : part.replace(/\[([^\]]+)\]\((https?:[^\s]+?)\)(?=[\s.,:;]|$)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>').replace(/\*([^*]+)\*/g, '<b>$1</b>'))).join('');
}

export function build(text) {
  const lines = text.split('\n');
  const [n, title] = lines[0].replace(/^= /, '').split(' | ');
  const lede = lines[1].replace(/^> /, '');
  const toc = [];
  const body = [];
  let list = null;
  let table = false;
  let open = false;
  let auto = 0;
  const end = () => { if (list) { body.push(`</${list}>`); list = null; } if (table) { body.push('</tbody></table>'); table = false; } };
  for (let i = 2; i < lines.length; i++) {
    const l = lines[i].trim();
    if (!l) continue;
    let m;
    if ((m = l.match(/^## (?:\{(\w+)\} )?(.*)/))) {
      end();
      if (open) body.push('</section>\n');
      auto++;
      const id = m[1] || `s${auto}`;
      toc.push([id, m[2]]);
      body.push(`<section class="topic" id="${id}">`, `<h2><span class="n">${toc.length}</span>${inline(m[2])}</h2>`);
      open = true;
    } else if (l === '$$') {
      end();
      const eq = [];
      while (lines[++i].trim() !== '$$') eq.push(lines[i].replace(/</g, '&lt;').replace(/>/g, '&gt;'));
      body.push('\\[', ...eq, '\\]');
    } else if ((m = l.match(/^1\. (.*)|^- (.*)/))) {
      const kind = m[1] !== undefined ? 'ol' : 'ul';
      if (list !== kind) { end(); body.push(`<${kind}>`); list = kind; }
      body.push(`<li>${inline(m[1] ?? m[2])}</li>`);
    } else if (l.startsWith('| ')) {
      const cells = l.slice(1, -1).split(' | ').map((c) => inline(c.trim()));
      if (!table) { end(); body.push(`<table>\n<thead><tr>${cells.map((c) => `<th>${c}</th>`).join('')}</tr></thead>\n<tbody>`); table = true; } else body.push(`<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`);
    } else {
      end();
      if ((m = l.match(/^\[(ex|key|why|mistake)(?: ([^\]]+))?\]$/))) body.push(`<div class="box ${m[1]}"><span class="tag">${BOX[m[1]]}${m[2] ? ` · ${inline(m[2])}` : ''}</span>`);
      else if (l === '[/]') body.push('</div>');
      else if ((m = l.match(/^### (.*)/))) body.push(`<h3>${inline(m[1])}</h3>`);
      else if ((m = l.match(/^\? (.*)/))) body.push(`<p class="lead-in">${inline(m[1])}</p>`);
      else if ((m = l.match(/^@fig (\S+) \| (.*)/))) { if (!FIGURES[m[1]]) throw Error(`No figure ${m[1]}`); body.push(`<figure class="fig">${FIGURES[m[1]]()}<figcaption>${inline(m[2])}</figcaption></figure>`); }
      else if (l.startsWith('<')) body.push(l);
      else body.push(`<p>${inline(l)}</p>`);
    }
  }
  end();
  body.push('</section>');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
</head>
<body>
<header class="top">
  <div class="eyebrow">AST 3204 · Stellar Astronomy · Unit ${n}</div>
  <h1>${title}</h1>
  <p class="lede">${inline(lede)}</p>
  <div class="legend">
    <span><i style="background:var(--field)"></i>Worked example</span>
    <span><i style="background:var(--field-soft);outline:1px solid var(--field)"></i>Derivation</span>
    <span><i style="background:var(--copper)"></i>Common mistake</span>
    <span><i style="background:var(--ok)"></i>Key idea</span>
  </div>
  <nav class="toc" aria-label="Contents">
${toc.map(([id, t], i) => `    <a href="#${id}"><span>${i + 1}</span>${inline(t)}</a>`).join('\n')}
  </nav>
</header>
<main>

${body.join('\n')}

</main>
</body>
</html>
`;
}

/** A piece of a page, to go inside a section that is already there. */
export const piece = (text) => build(`= 0 | x\n> x\n## {zz} x\n${text}`).match(/<h2>.*<\/h2>\n([\s\S]*)\n<\/section>/)[1];

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.txt'))) {
    fs.writeFileSync(new URL(f.replace('.txt', '.html'), out), build(fs.readFileSync(new URL(f, dir), 'utf8')));
    console.log(`notes: ${f}`);
  }
}
