import { backupParts, mountBackup } from './backup.js';
import { lastPractised } from './last.js';
import { PLATES, plateHref } from './plates.js';
import { builtCourses, listed, visibleTracks } from './tracks.js';

/**
 * The hub: every course by subject beside one lab picture, a line back to the last problem, and one
 * backup of the progress the courses keep. The course list is `@flux/tracks`.
 */
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

const root = document.querySelector('#tracks');
const plate = document.querySelector('#plate');
const caption = document.querySelector('#plate-caption');
const from = document.querySelector('#plate-from');
const open = document.querySelector('#plate-open');
/** On a phone the subjects are a list and one is open. */
const narrow = window.matchMedia('(max-width: 860px)');
const subjects = new Map();
let shown = null;

function show(id) {
  if (id === shown) return;
  shown = id;
  for (const [key, s] of subjects) {
    s.section.classList.toggle('on', key === id);
    s.img.classList.toggle('on', key === id);
  }
  const p = PLATES[id];
  loadPicture(id);
  caption.textContent = p.caption;
  from.textContent = builtCourses().find((c) => c.id === p.course).title;
  open.href = plateHref(p);
  markOpen();
}

function loadPicture(id) {
  const { img } = subjects.get(id);
  if (!img.getAttribute('src')) img.src = PLATES[id].src;
}

function markOpen() {
  for (const [key, s] of subjects) {
    if (narrow.matches) s.button.setAttribute('aria-expanded', String(key === shown));
    else s.button.removeAttribute('aria-expanded');
  }
}

/** A code with a number in it is one the college uses. The rest (MOD, ROCKET) say nothing. */
const codeOf = (course) => (/\d/.test(course.code) ? course.code : '');

for (const track of visibleTracks()) {
  const button = el('button', { type: 'button', textContent: track.name });
  const list = el('ul', { id: `list-${track.id}` });
  button.setAttribute('aria-controls', list.id);
  for (const course of listed(track)) {
    const words = [el('span', { textContent: course.title }), el('span', { className: 'code', textContent: codeOf(course) })];
    if (course.href) {
      const link = el('a', { className: 'course-link', href: course.href }, ...words);
      link.dataset.course = course.id;
      list.append(el('li', {}, link));
    } else {
      words[1].textContent = 'not built yet';
      list.append(el('li', { className: 'unbuilt' }, ...words));
    }
  }
  const section = el('section', { className: 'subject' }, el('h2', {}, button), list);
  section.dataset.track = track.id;
  const img = el('img', { alt: '', decoding: 'async', className: PLATES[track.id].whole ? 'whole' : '' });
  subjects.set(track.id, { section, button, img });
  root.append(section);
  plate.prepend(img);

  // A short rest on a subject changes the picture, so crossing one on the way to the picture does not.
  let resting = 0;
  section.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse' || narrow.matches) return;
    resting = setTimeout(() => show(track.id), 120);
  });
  section.addEventListener('pointerleave', () => clearTimeout(resting));
  section.addEventListener('focusin', (event) => {
    if (event.target.matches(':focus-visible') && !narrow.matches) show(track.id);
  });
  button.addEventListener('click', () => show(track.id));
}

const last = lastPractised(backupParts());
if (last) {
  const link = document.querySelector('#continue');
  link.href = last.href;
  link.querySelector('b').textContent = last.course.title;
  link.hidden = false;
}

show(visibleTracks().find((track) => track.courses.some((c) => c.id === last?.course.id))?.id ?? 'physics');
narrow.addEventListener('change', markOpen);
// The other pictures come after the page, so changing subject does not wait for one.
window.addEventListener('load', () => subjects.forEach((s, id) => loadPicture(id)));

mountBackup();

if (typeof __BUILD__ !== 'undefined' && __BUILD__.commit) {
  console.log(`FLUX ${__BUILD__.commit}`);
}
