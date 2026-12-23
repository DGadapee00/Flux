import katex from 'katex';
import 'katex/dist/katex.min.css';
import { mountGrid } from './grid.js';
import { LABS, labHref } from './labs.js';
import { SOURCES, STEPS, STUDENT } from './steps.js';

/** The page that follows one flange from requirement to test, with a link to a lab wherever a step needs a number. */
const page = document.querySelector('#page');
const rail = document.querySelector('#rail');

const labLinks = (labs) => (labs.length ? `<ul class="labs">${labs.map(([id, why]) => `<li><a href="${labHref(id)}" data-lab="${id}">${LABS[id][2]}</a><span>${why}</span></li>`).join('')}</ul>` : '');

page.innerHTML = `
  <section class="hero">
    <div class="words">
      <h1>How a rocket part gets built</h1>
      <p>This flange joins the oxygen line of a small rocket to its engine. It is four inches across.</p>
      <p>Follow it through ten steps, from what it must do to the test that proves it. Each step leaves a document, and the next step needs it.</p>
      <p class="fine">The rocket, the part and its numbers are invented for teaching. Do not build from this page.</p>
    </div>
    <figure class="joint" id="joint">
      <canvas aria-label="The joint in 3D: the flange, its seal, the engine’s flange and six bolts. Drag to turn it."></canvas>
      <div class="tags" aria-hidden="true"></div>
      <figcaption><label>Pull it apart <input type="range" id="apart" min="0" max="1" step="0.01" value="0" /></label><button type="button" id="cut" aria-pressed="false">Cut it open</button></figcaption>
    </figure>
  </section>
  ${STEPS.map((s, i) => `<section class="step" id="${s.id}">
    <div class="words"><h2><i>${i + 1}</i>${s.title}</h2>${s.text}
      <p class="skip"><b>Without it</b> ${s.skip}</p></div>
    <div class="doc">${s.doc}</div>
    ${s.wide ? `<div class="wide">${s.wide}</div>` : ''}
    ${labLinks(s.labs)}
  </section>`).join('')}
  <section class="step" id="student">
    <div class="words"><h2>At student scale</h2><p>A small team needs the habits and not the departments. This is the lightest version that still works.</p>
      <p><b>Safety does not scale down.</b> Oxygen cleaning, relief valves, distance and remote control stay full size. Have someone experienced review the plan before any test under pressure.</p></div>
    <div class="doc"><dl class="rows">${STUDENT.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div>
  </section>
  <footer class="end">
    <p>The labs belong to three courses, each with notes and practice: <a href="../design/">Design practice</a>, <a href="../dome/">Tank dome</a> and <a href="../satellite/">Build a satellite</a>.</p>
    <details><summary>Sources</summary><ul>${SOURCES.map(([name, url, why]) => `<li><a href="${url}">${name}</a>: ${why}.</li>`).join('')}</ul></details>
  </footer>`;

mountGrid(page.querySelector('.n2'));
for (const el of page.querySelectorAll('[data-tex]')) katex.render(el.dataset.tex, el, { displayMode: true });

rail.innerHTML = STEPS.map((s, i) => `<a href="#${s.id}"><i>${i + 1}</i> ${s.name}</a>`).join('');
const links = new Map([...rail.children].map((a) => [a.hash.slice(1), a]));
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const link = links.get(e.target.id);
    if (!e.isIntersecting) link.removeAttribute('aria-current');
    else {
      link.setAttribute('aria-current', 'step');
      rail.scrollTo({ left: link.offsetLeft - rail.clientWidth / 2 + link.offsetWidth / 2, behavior: 'smooth' });
    }
  }
}, { rootMargin: '-45% 0px -54% 0px' });
for (const id of links.keys()) seen.observe(document.getElementById(id));

// The sections are written by this script, so a link to one has to be followed again.
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();

import('./joint.js').then(({ mountJoint }) => mountJoint(document.querySelector('#joint'))).catch(() => {
  document.querySelector('#joint').hidden = true;
});
