import { FLANGE as F } from '@flux/subjects/design/flange.js';

/**
 * The N² grid of step 2. The parts of the rocket stand on the diagonal. Along a part's row is what it gives, down its
 * column is what it needs. An empty square is a pair with nothing to agree. The layout is the one every
 * N² chart uses; the parts and what they hand over are this rocket's own.
 */
export const PARTS = [
  ['helium', 'Helium'],
  ['tanks', 'Tanks'],
  ['feed', 'Feed lines'],
  ['engine', 'Engine'],
  ['computer', 'Computer'],
  ['frame', 'Airframe'],
];

/** From, to, what is handed over. */
export const HANDS = [
  ['helium', 'tanks', `Gas at ${F.operating} psi, to push the propellants out`],
  ['helium', 'computer', 'Its pressure, from PT-01'],
  ['tanks', 'feed', 'Oxygen and methane'],
  ['tanks', 'frame', 'The weight of the propellants'],
  ['feed', 'engine', `${F.flow} kg/s of oxygen, through our flange`],
  ['feed', 'frame', 'Its weight, at each bracket'],
  ['engine', 'feed', 'Shaking, and heat after it stops'],
  ['engine', 'computer', 'Its own pressures, and PT-02'],
  ['engine', 'frame', 'Thrust'],
  ['computer', 'helium', 'When to open SV-01'],
  ['computer', 'feed', 'When to open the main valves'],
  ['computer', 'engine', 'When to light, and when to stop'],
  ['frame', 'tanks', 'A place to stand'],
  ['frame', 'feed', 'Brackets to hang from'],
  ['frame', 'engine', 'A mount to push on'],
];

const NAME = Object.fromEntries(PARTS);
const lit = (pick, from, to) => (pick.length === 2 ? pick[0] === from && pick[1] === to : pick[0] === from || pick[0] === to);

/** What a chosen part gives and needs, or what one chosen square hands over. */
export function sentences(pick) {
  const on = HANDS.filter(([from, to]) => lit(pick, from, to));
  return {
    gives: on.filter(([from]) => from === pick[0]).map(([, to, what]) => [NAME[to], what]),
    needs: on.filter(([from]) => from !== pick[0]).map(([from, , what]) => [NAME[from], what]),
  };
}

const START = ['feed'];
const said = (pick) => {
  const { gives, needs } = sentences(pick);
  const part = (title, list) => (list.length ? `<div><h3>${title}</h3><dl>${list.map(([name, what]) => `<div><dt>${name}</dt><dd>${what}</dd></div>`).join('')}</dl></div>` : '');
  return part(`From the ${NAME[pick[0]].toLowerCase()}`, gives) + part(`To the ${NAME[pick[0]].toLowerCase()}`, needs);
};

export function nSquared() {
  const squares = PARTS.flatMap(([from, name]) => PARTS.map(([to]) => {
    if (from === to) return `<button type="button" class="sq part" data-pick="${from}">${name}</button>`;
    const what = HANDS.find((h) => h[0] === from && h[1] === to)?.[2];
    if (!what) return '<span class="sq"></span>';
    const ours = from === 'feed' && to === 'engine';
    return `<button type="button" class="sq hand${ours ? ' ours' : ''}" data-pick="${from} ${to}" aria-label="${name} to ${NAME[to]}: ${what}"><span>${what}${ours ? '<small>ICD-007</small>' : ''}</span></button>`;
  }));
  const pairs = PARTS.length * (PARTS.length - 1);
  return `<div class="sheet n2"><header><b>Who hands what to whom</b><span>N² chart, Rev A</span></header>
    <p>Choose a part. Its row is what it gives. Its column is what it needs. An empty square means the two have nothing to agree.</p>
    <div class="grid" style="--n:${PARTS.length}">${squares.join('')}</div>
    <div class="said" aria-live="polite">${said(START)}</div>
    <p class="fine">${HANDS.length} of the ${pairs} squares are filled. Each one is an agreement that two teams have to sign. The sheet above, ICD-007, is one of them.</p></div>`;
}

/** Lights the row and column of a chosen part, or one chosen square and its two parts. */
export function mountGrid(root) {
  const buttons = [...root.querySelectorAll('[data-pick]')];
  const choose = (pick) => {
    for (const b of buttons) {
      const own = b.dataset.pick.split(' ');
      b.setAttribute('aria-pressed', String(own.join() === pick.join()));
      b.classList.toggle('on', own.length === 1 ? pick.includes(own[0]) : lit(pick, ...own));
    }
    root.querySelector('.said').innerHTML = said(pick);
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]');
    if (b) choose(b.dataset.pick.split(' '));
  });
  choose(START);
}
