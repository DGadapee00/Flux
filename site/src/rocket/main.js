import 'katex/dist/katex.min.css';
import katex from 'katex';
import { FLANGE as F, skimmed, turnedFinish } from '@flux/subjects/design/flange.js';
import { finish, groove } from './drawings.js';
import { mountGrid } from './grid.js';
import { LABS, labHref } from './labs.js';
import { PHASES, SOURCES, STEPS, STUDENT, band } from './steps.js';

/** The page that follows one flange from a requirement to a test. */
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

const labs = (list) => (list.length ? `<div class="labs"><h3>Work out the numbers</h3><ul>${list.map(([id, why]) => `<li><a href="${labHref(id)}">${LABS[id][2]}</a><span>${why}</span></li>`).join('')}</ul></div>` : '');
const phases = PHASES.map((p, i) => { const from = PHASES.slice(0, i).reduce((sum, q) => sum + q.steps, 0); return { ...p, from, list: STEPS.slice(from, from + p.steps) }; });
const step = (s, i) => `<section class="step" id="${s.id}">
  <div class="words"><div class="lead"><h2><i>${i + 1}</i>${s.title}</h2>${s.text}<p class="skip"><b>Without it</b> ${s.skip}</p></div>${labs(s.labs)}</div>
  <div class="work"><figure class="stage"${s.scene ? ` data-scene="${s.scene}"` : ''}>${s.figure}</figure>${s.doc ? `<div class="docs">${s.doc}</div>` : ''}</div>
</section>`;

$('#rail').innerHTML = phases.map((p) => `<span class="phase"><em>${p.name}</em>${p.list.map((s, k) => `<a href="#${s.id}"><i>${p.from + k + 1}</i> ${s.name}</a>`).join('')}</span>`).join('');
$('#page').innerHTML = `
  <section class="hero">
    <figure class="stage" data-scene="hero"><div class="view"><canvas role="img" aria-label="Two steel flanges, a seal and six bolts, shown apart and then joined"></canvas><div class="tags" aria-hidden="true"></div></div>
      <div class="hand"><label class="slide" for="apart"><span>Pull it apart</span><input type="range" id="apart" min="0" max="1" step="0.01" value="0"></label><button type="button" aria-pressed="false">Cut it open</button></div></figure>
    <div class="open"><h1>How a rocket part gets built</h1>
      <p>This joint carries liquid oxygen into a small rocket’s engine. The flange on top is ours. It is four inches across.</p>
      <p>Follow it from a sentence on a page to a tested part. Every step leaves something in its file, and the next step needs it.</p>
      <p><a href="../design/?workbook=1#/design/u3/intent">Open the engineering workbook →</a><br><span class="fine">Design, inspect and test a desktop sensor mount.</span></p>
      <p class="fine">The rocket, the part and its numbers are invented for teaching. Do not build from this page.</p></div>
  </section>
  ${phases.map((p) => `${p.list.map((s, k) => step(s, p.from + k)).join('')}<aside class="gate"><b>${p.gate[0]}</b><span>${p.gate[1]}</span></aside>`).join('')}
  <section class="file" id="file"><h2>The file it leaves behind</h2><p>The flange weighs a pound and a half. This is the rest of the work. Years later, someone can start from the serial number and find every answer.</p>
    <ol>${STEPS.map((s) => `<li><a href="#${s.id}"><b>${s.file[1]}</b><span>${s.file[0]}</span></a></li>`).join('')}</ol></section>
  <section class="step plainly" id="student"><div class="words"><div class="lead"><h2>At student scale</h2><p><a href="../design/?workbook=1#/design/u3/intent">Start the sensor mount project →</a></p><p>A small team needs the habits and not the departments. This is the lightest version that still works.</p><p><b>Safety does not scale down.</b> Oxygen cleaning, relief valves, distance and remote control stay full size. Have someone experienced review the plan before any test under pressure.</p></div></div>
    <dl class="rows">${STUDENT.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
  <footer class="end"><p>The labs belong to three courses, each with notes and practice: <a href="../design/">Design practice</a>, <a href="../dome/">Tank dome</a> and <a href="../satellite/">Build a satellite</a>.</p>
    <details id="sources"><summary>Sources</summary><ul>${SOURCES.map(([name, url, why]) => `<li><a href="${url}">${name}</a>: ${why}.</li>`).join('')}</ul></details></footer>`;

for (const el of $$('[data-tex]')) katex.render(el.dataset.tex, el, { displayMode: true, throwOnError: false });
mountGrid($('.n2'));

/** Buttons of which one is down. */
const oneOf = (buttons, act) => buttons.forEach((b) => b.addEventListener('click', () => { for (const o of buttons) o.setAttribute('aria-pressed', String(o === b)); act(b); }));

// Step 3: what the feed system is doing.
oneOf($$('[data-set]'), (b) => { $('.pid').dataset.state = b.dataset.set; });

// Step 7: the groove's floor before and after the change.
const rev = $('#rev');
function showRev(ra) {
  const cut = turnedFinish(ra * 1e-6);
  $('.art', rev).innerHTML = finish(cut);
  $('.fine', rev).textContent = `Finish ${ra}: the tool moves ${cut.feed.toFixed(4).slice(1)} inch each turn and leaves ridges ${Math.round(cut.height * 1e6)} millionths of an inch high. ${ra > 40 ? 'The hollows join up under the seal, and helium creeps through them.' : 'The seal fills almost all of each hollow.'} Heights are drawn about 40 times too tall.`;
}
oneOf($$('[data-rev]'), (b) => showRev(Number(b.dataset.rev)));
showRev(63);

// Step 9: take the face down to meet the groove.
const mend = $('#skim');
const off = $('#off');
function skim() {
  const cut = Number(off.value);
  const now = skimmed(cut);
  const out = Math.abs(now.groove - F.groove.depth) > F.groove.tol + 1e-9;
  $('.art', mend).innerHTML = groove(now, cut);
  $('.bands', mend).innerHTML = band('Groove depth', F.groove.depth, F.groove.tol, now.groove) + band('Thickness', F.thickness, F.thicknessTol, now.thickness) + band('Length', F.length, F.lengthTol, now.length);
  const say = $('output', mend);
  const thin = Math.abs(now.thickness - F.thickness) > F.thicknessTol + 1e-9;
  say.textContent = out ? (now.groove > F.groove.depth ? 'Still too deep. The seal is not squeezed enough.' : `Too far. The groove is now too shallow${thin ? ', and the flange too thin' : ''}.`) : 'Every size is inside the drawing again.';
  say.className = `say ${out ? 'bad' : 'good'}`;
}
off.addEventListener('input', skim);
skim();

// The bar shows the step being read, and what the part is by then.
const rail = $('#rail');
const links = $$('a', rail);
const tag = $('#tag');
const seen = new Map();
const watch = new IntersectionObserver((entries) => {
  for (const e of entries) seen.set(e.target.id, e.isIntersecting);
  const s = STEPS.find(({ id }) => seen.get(id));
  for (const a of links) {
    const on = !!s && a.hash === `#${s.id}`;
    if (on && !a.hasAttribute('aria-current')) rail.scrollTo({ left: rail.scrollLeft + a.getBoundingClientRect().left - rail.getBoundingClientRect().left - 90, behavior: 'smooth' });
    if (on) a.setAttribute('aria-current', 'step');
    else a.removeAttribute('aria-current');
  }
  tag.classList.toggle('none', !s);
  if (s) { tag.textContent = s.state; tag.className = s.bad ? 'bad' : s.good ? 'good' : ''; }
}, { rootMargin: '-45% 0px -54% 0px' });
for (const s of STEPS) watch.observe($(`#${s.id}`));

import('./stage/start.js').then(({ start }) => start()).catch((e) => {
  // Without 3D the words, the documents and the drawings still read.
  console.warn(e);
  for (const f of $$('[data-scene] .view')) f.hidden = true;
});
